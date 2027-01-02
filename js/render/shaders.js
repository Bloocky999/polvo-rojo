// Shaders GLSL ES 3.0. El suelo, los muros y los techos se generan por píxel en
// coordenadas de mundo (sin repetición), y se iluminan con: sol/luna horneado en 3D
// (sombras, huecos de ventanas, techos), cielo, luces dinámicas con mapas de sombra polares,
// niebla de visión desde los ojos del operador, nubes y post-proceso.

export const VS = `#version 300 es
precision highp float;
in vec2 aVertexPosition; in vec2 aUv;
uniform mat3 projectionMatrix; uniform mat3 translationMatrix;
out vec2 vUv;
void main(){ vUv=aUv; gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0); }`;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;

// ---------------------------------------------------------------- utilidades comunes
const COMMON = `
uniform sampler2D uHgt; uniform vec2 uGS;
const float HQ = 7.96875;
uniform vec4 uWin; // terreno que hay en las texturas, en metros
#ifdef CHUNKED
// territorio: las texturas son una ventana de 2048 × 2048 celdas que da la vuelta sobre sí misma. El azar usa los bits exactos
// de la coordenada: con fract() salía una trama de puntos y, lejos del origen, franjas
#define WR(c) ((c)&ivec2(2047))
#else
#define WR(c) (c)
#endif
float h21(vec2 p){ uvec2 q=floatBitsToUint(p+vec2(0.)); uint h=q.x*0x9E3779B1u^(q.y*0x85EBCA77u+0x165667B1u); h^=h>>15; h*=0x2C1B3C6Du; h^=h>>12; h*=0x297A2D39u; h^=h>>15; return float(h>>8)/16777216.; }
vec2 h22(vec2 p){ float n=h21(p); return vec2(n,h21(p+n+17.31)); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x),u.y); }
float fbm(vec2 p,int o){ float s=0.,a=.5,t=0.; for(int i=0;i<7;i++){ if(i>=o)break; s+=a*vn(p); t+=a; p=p*2.03+vec2(17.1,9.7); a*=.5;} return s/t; }
vec3 voro(vec2 p){ vec2 i=floor(p), f=fract(p); float d1=8., d2=8.; vec2 id=vec2(0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 r=g+h22(i+g)-f; float d=dot(r,r);
    if(d<d1){ d2=d1; d1=d; id=i+g; } else if(d<d2) d2=d; }
  return vec3(sqrt(d1), sqrt(d2)-sqrt(d1), h21(id)); }
ivec2 cellOf(vec2 w){ return clamp(ivec2(floor(w*8.)), ivec2(uWin.xy*8.), ivec2(uWin.zw*8.)-1); }
bool inW(vec2 w){ return w.x>=uWin.x && w.y>=uWin.y && w.x<uWin.z && w.y<uWin.w; }
struct Col{ float top, lo, hi; int sm; bool win, glass, door; };
Col col(ivec2 c){ vec4 h=texelFetch(uHgt,WR(c),0); Col o; o.top=h.r*HQ; o.lo=h.g*HQ; o.hi=h.b*HQ; int a=int(h.a*255.+.5); o.sm=a&31; o.win=(a&32)!=0; o.glass=(a&64)!=0; o.door=(a&128)!=0; return o; }
// transmisión de luz de una columna a la altura z
float colTrans(Col k, float z){
  if(z>=k.top) return 1.;
  bool hasGap = k.hi>k.lo;
  if(hasGap && z>=k.lo && z<k.hi) return (k.win&&k.glass) ? 0.86 : 1.;
  if(hasGap && z<k.lo) return 0.;
  if(k.sm==13) return 0.42; if(k.sm==12) return 0.9; if(k.sm==15) return 0.28;
  return 0.;
}
bool opaq(Col k, float z){
  if(z>=k.top) return false;
  bool hasGap = k.hi>k.lo;
  if(hasGap && z>=k.lo && z<k.hi) return false;
  if(hasGap && z<k.lo) return true;
  return !(k.sm==13 || k.sm==12 || k.sm==15);
}
vec3 toLin(vec3 c){ return pow(clamp(c,0.,1.),vec3(2.2)); }
vec3 unpm(vec4 c){ return clamp(c.rgb/max(c.a,1e-3),0.,1.); }
`;

// ---------------------------------------------------------------- horneado de sol y cielo
export const BAKE_VS = `#version 300 es
precision highp float;
in vec2 aVertexPosition; in vec2 aUv;
uniform mat3 projectionMatrix; uniform mat3 translationMatrix;
out vec2 vW;
void main(){ vW=aUv; gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0); }`;

export const BAKE_FS = HEAD + COMMON + `
in vec2 vW; out vec4 O;
uniform vec3 uSun; uniform int uQ; uniform float uTx, uSoft; // uTx: lado de un téxel, en metros · uSoft: lo ancha que es la luz (0: el sol; de noche, la luna entre bruma, con sombras de borde difuso)
// cuánto sol llega, repartido por el téxel: varias muestras en sitios fijos dentro de él, así que el borde de una sombra guarda por dónde pasa. Antes
// era una sola al azar por téxel, y los bordes salían a mordiscos
float sunVis(vec3 p0){
  int J = uSoft>0. ? (uQ>=1?14:9) : 4; float acc=0.;
  for(int j=0;j<14;j++){ if(j>=J) break;
    vec2 o= j==0 ? vec2(-.25,-.25) : j==1 ? vec2(.25,.25) : j==2 ? vec2(.25,-.25) : vec2(-.25,.25); vec3 p=vec3(p0.xy+o*uTx,p0.z);
    vec3 d; if(uSoft>0.){ float r=sqrt((float(j)+.5)/float(J)), a=float(j)*2.39996; vec2 e=vec2(cos(a),sin(a))*r; p.xy=p0.xy+e.yx*uTx*.5; d=normalize(uSun+vec3(e*uSoft,0.)); } else d=normalize(uSun+vec3(o.yx*0.036,0.)); float hz=max(length(d.xy),1e-3); float tanE=d.z/hz; vec2 dir=d.xy/hz;
    float t=0.05, tr=1.;
    for(int i=0;i<260;i++){
      vec2 q=p.xy+dir*t; float z=p.z+t*tanE; if(z>7.2 || !inW(q)) break;
      tr*=colTrans(col(cellOf(q)),z); if(tr<0.02) break;
      t+=(uQ>=1?0.055:0.075)+t*0.009;
    }
    acc+=tr;
  }
  return acc/float(J);
}
float skyVis(vec3 p){
  float acc=0.;
  for(int a=0;a<8;a++){ float an=float(a)*0.7853982+0.39; vec2 dir=vec2(cos(an),sin(an));
    for(int e=0;e<2;e++){ float tanE= e==0 ? 0.5 : 1.6; float t=0.09, tr=1.;
      for(int i=0;i<15;i++){ vec2 q=p.xy+dir*t; float z=p.z+t*tanE; if(z>7.2 || !inW(q)) break; tr*=colTrans(col(cellOf(q)),z); if(tr<0.04) break; t*=1.36; }
      acc+=tr*(e==0 ? 0.42 : 0.58); } }
  return acc/8.;
}
void main(){
  ivec2 c=cellOf(vW); Col k=col(c);
  bool gap=k.hi>k.lo+0.01;
  float zt=k.top+0.02, zl= gap ? k.lo+0.02 : zt;
  float st=sunVis(vec3(vW,zt)), sl= gap ? sunVis(vec3(vW,zl)) : st;
  float kt=skyVis(vec3(vW,zt)), kl= gap ? skyVis(vec3(vW,zl)) : kt;
  O=vec4(st,sl,kt,kl);
}`;

// ---------------------------------------------------------------- farolas (render/lamps.js): cuánta luz llega a lo alto y a lo bajo de cada celda
export const LAMP_FS = HEAD + COMMON + `
in vec2 vW; out vec4 O; uniform vec4 uLm[32]; uniform vec4 uLc[32]; uniform int uNLm; uniform int uQ; // uLc: reparto de color (rojo y azul sobre el total), alcance y si es de interior
float seen(vec3 p, vec3 l){ vec2 d=l.xy-p.xy; float h=length(d), tz=(l.z-p.z)/max(h,.01); vec2 dir=d/max(h,.01); float t=.06, tr=1.;
  for(int i=0;i<110;i++){ if(t>=h-.2) break; float z=p.z+t*tz; if(z>7.) break; vec2 q=p.xy+dir*t; if(!inW(q)) break; tr*=colTrans(col(cellOf(q)),z); if(tr<.03) return 0.; t+=.075+t*.022; }
  return tr; }
// de interior (uLc.w): es una pantalla ancha y no un punto, así que lo que está alto no se quema; y las paredes y el techo devuelven parte de la luz
vec3 lit(vec3 p){ vec3 s=vec3(0.); int J= uQ>=1 ? 5 : 3;
  for(int i=0;i<32;i++){ if(i>=uNLm) break; vec4 l=uLm[i], k=uLc[i]; float h=distance(l.xy,p.xy), dz=l.z-p.z; if(h>k.z) continue; if(k.w>.5){ if(p.z>l.z) continue; /* el tejado no lo alumbra la lámpara de dentro */ float b=l.w*.20*exp(-h/2.4)*(1.-smoothstep(k.z*.6,k.z,h)); if(b>.004 && p.z<2.2){ b*=seen(vec3(p.xy,2.24),vec3(l.xy,2.3)); s+=b*vec3(1.,mix(k.xy,vec2(.34,.30),.35)); } dz=l.z-p.z*(l.z>2.?.38:.75); }
    if(dz<.12 || (k.w<.5 && dz<.3)) continue; float D=h*h+dz*dz, w=1.-pow(h/k.z,4.), e=l.w*(l.z*l.z/D)*(dz/sqrt(D))*w*w; if(e<.003) continue;
    float v=0.; for(int j=0;j<5;j++){ if(j>=J) break; float a=float(j)*2.39996, r=sqrt((float(j)+.3)/float(J)); vec2 o=vec2(cos(a),sin(a))*r; v+=seen(vec3(p.xy+o.yx*.05,p.z),vec3(l.xy+o*(k.w>.5?(l.z>2.?.34:.10):.26),l.z)); } s+=e*v/float(J)*vec3(1.,k.xy); }
  return s; }
void main(){ if(uNLm==0){ O=vec4(0.,0.,0.,1.); return; } ivec2 c=cellOf(vW); Col k=col(c); bool gap=k.hi>k.lo+0.01; vec3 a=lit(vec3(vW,k.top+.03)), b= gap ? lit(vec3(vW,k.lo+.03)) : a; vec3 t= b.x>.001 ? b : a; O=vec4(sqrt(clamp(vec2(a.x,b.x)/3.,0.,1.)), t.x>.0008 ? t.yz/t.x : vec2(.34,.33)); }`;

// ---------------------------------------------------------------- mapas de sombra polares
export const POLAR_FS = HEAD + COMMON + `
in vec2 vUv; out vec4 O;
uniform sampler2D uNear; uniform float uNearOn; // lo que tapa al operador fuera de la ventana de texturas, cuando mira lejos: lo calcula la CPU (renderer.nearFog)
uniform vec4 uOrg[24]; uniform float uRows; uniform float uAng; uniform vec4 uLeaf[32]; uniform float uLeafH[32]; uniform int uNLf; uniform vec4 uMen[24]; uniform int uNMen; // personas (x, y, radio, altura): tapan linternas, faros y todo lo que alumbra a su altura
// hojas de puerta abiertas: bisagra y canto, y su altura
void main(){
  int row=int(floor(vUv.y*uRows)); float ai=floor(vUv.x*uAng); float a=(ai+.5)/uAng*6.2831853;
  vec4 o=uOrg[row]; if(o.w<=0.){ O=vec4(1.,0.,0.,1.); return; }
  vec2 d=vec2(cos(a),sin(a)); float R=o.w, dist=R, stp=max(0.045,R/1480.); int n=int(R/stp);
  for(int i=3;i<1500;i++){ if(i>n) break; float t=float(i)*stp; vec2 q=o.xy+d*t;
    if(inW(q) && opaq(col(cellOf(q)),o.z)){ dist=t; break; } }
  if(row==0 && uNearOn>.5){ vec4 nq=texelFetch(uNear,ivec2(int(ai),0),0); float nd=(nq.r*255.*256.+nq.g*255.)/65535.*512.; if(nd<dist) dist=nd; }
  for(int i=0;i<32;i++){ if(i>=uNLf) break; bool bulk=uLeafH[i]>50.; if(bulk && row>0) continue; if(o.z>=(bulk?uLeafH[i]-100.:uLeafH[i])) continue; vec2 s=uLeaf[i].zw-uLeaf[i].xy, q=uLeaf[i].xy-o.xy; float den=d.x*s.y-d.y*s.x; if(abs(den)<1e-5 || (bulk && den<0.)) continue;
    float t=(q.x*s.y-q.y*s.x)/den, k=(q.x*d.y-q.y*d.x)/den; if(t>0.02 && t<dist && k>=0. && k<=1.) dist=t; }
  if(row>0) for(int i=0;i<24;i++){ if(i>=uNMen) break; vec4 m=uMen[i]; if(o.z>=m.w) continue; vec2 q=m.xy-o.xy; float t=dot(q,d); if(t<.75 || t>dist) continue; float e=abs(q.x*d.y-q.y*d.x); if(e<m.z) dist=t+.12; }
  float v=clamp(dist/R,0.,1.); float hi=floor(v*255.)/255.; O=vec4(hi,fract(v*255.),0.,1.);
}`;

// ---------------------------------------------------------------- materiales procedurales
const MATS = `
uniform sampler2D uMat; uniform sampler2D uBld; uniform float uT;
float AA=0.01;
// distancia en metros al borde de una celda de Voronói deformada: grietas que serpentean, no polígonos de regla. s: tamaño de la celda
float creek(vec2 p,float s,float k){ vec2 q=p+(vec2(vn(p*2.6/s),vn(p*2.6/s+31.))-.5)*s*.55+(vec2(vn(p*9./s),vn(p*9./s+13.))-.5)*s*.16; return voro(q/s+k).y*s*.5; }
vec3 sandCol(vec2 p){ float lf=fbm(p*0.06,4), mf=fbm(p*0.7,3);
  vec3 c=mix(vec3(0.555,0.485,0.39),vec3(0.655,0.585,0.48),lf); c=mix(c,vec3(0.72,0.655,0.55),smoothstep(.55,.85,mf)*.4); return c; }
// lo que hay encima de la tierra suelta: cantos con su sombra, en corros, y zonas pisadas más oscuras y lisas
void loose(vec2 p,inout vec3 c,inout float h){ float z=fbm(p*.33+50.,3), tr=smoothstep(.50,.60,fbm(p*.17+80.,3)); c*=1.-.17*tr;
  vec2 q=p*4.3; vec3 v=voro(q); float on=step(1.-.20*smoothstep(.48,.72,z),v.z), r=.07+.17*fract(v.z*37.)*(.7+.6*vn(p*19.)), st=(1.-smoothstep(r-.05,r,v.x))*on, sh=(1.-smoothstep(r,r+.09,v.x))*on; c*=1.-.16*sh; c=mix(c,mix(vec3(.43,.40,.36),vec3(.66,.62,.55),fract(v.z*91.))*(.8+.3*vn(p*34.)),st); h+=st*1.1; }
void gSand(vec2 p,out vec3 c,out float h){
  c=sandCol(p); vec2 wd=vec2(0.857,0.515);
  float warp=fbm(p*0.55,3)*7.+vn(p*1.7)*1.6; float rip=sin(dot(p,wd)*8.5+warp); float rA=smoothstep(.38,.72,fbm(p*0.13+3.,3));
  float g=vn(p*60.)*.5+vn(p*140.)*.5; c*=0.9+0.17*g; c*=1.-0.07*rip*rA;
  vec3 v=voro(p*5.5); float peb=(1.-smoothstep(.07,.13,v.x))*step(.86,v.z);
  c=mix(c,vec3(0.52,0.45,0.37)*(0.75+0.5*h21(v.zz)),peb);
  vec3 tv=voro(p*1.3+9.); float tuft=(1.-smoothstep(0.,.3,tv.x))*step(.93,tv.z); c=mix(c,vec3(0.55,0.52,0.3),tuft*0.6*vn(p*40.));
  h=rip*rA*0.45+g*0.25+peb*0.8; loose(p,c,h);
}
void gDirt(vec2 p,int v,out vec3 c,out float h){
  c=mix(vec3(0.47,0.395,0.31),vec3(0.60,0.52,0.42),fbm(p*0.11,4)); float g=vn(p*28.)*vn(p*70.); c*=0.84+0.45*g;
  vec3 vo=voro(p*8.); float st=(1.-smoothstep(.06,.12,vo.x))*step(.66,vo.z); c=mix(c,vec3(0.47,0.42,0.36)*(0.75+0.5*vo.z),st*0.85);
  float cr=(1.-smoothstep(.002,.009+AA*.5,creek(p,.42,3.)))*smoothstep(.62,.80,fbm(p*0.25,2)); c*=1.-0.2*cr;
  h=st*0.7-cr*0.6+g*0.4;
  if(v>=8){ // calle apisonada: pares de rodadas que siguen la calle y se cruzan, con la tierra suelta echada a los lados y en medio
    float an=float(v-8)*.04908739; vec2 e=vec2(cos(an),sin(an)); float al=dot(p,e), t=dot(p,vec2(-e.y,e.x)), rut=0., lip=0.;
    for(int k=0;k<3;k++){ float fk=float(k), w=t+fk*1.37+(fbm(vec2(al*.045+fk*9.,fk*3.+1.),2)-.5)*3.4, y=abs(abs(fract(w/3.7)-.5)*3.7-.74), m=smoothstep(.40,.58,fbm(vec2(al*.06+fk*17.,floor(w/3.7)*5.+fk),2)); y+=(vn(p*7.)-.5)*.035; rut=max(rut,(1.-smoothstep(.10,.15,y))*m); lip=max(lip,(smoothstep(.12,.16,y)-smoothstep(.18,.32,y))*m); }
    c=mix(c,vec3(.585,.52,.43)*(.9+.2*fbm(p*.5,3))*(.92+.16*g),.62); vec3 c2=c; float h2=h; loose(p+7.,c2,h2); c=mix(c2,c,max(rut,.35)); h=mix(h2,h*.5,rut);
    c*=1.-.17*rut*(.7+.3*step(.5,fract(al*5.5+t*2.)))+.0; c*=1.+.10*lip; h+=lip*.55-rut*.75; }
  else loose(p+7.,c,h);
}
void gGravel(vec2 p,out vec3 c,out float h){ // zahorra: piedra suelta de varios tamaños medio hundida en tierra
  vec2 q=p+(vec2(vn(p*3.),vn(p*3.+9.))-.5)*.12; vec3 v=voro(q*9.), v2=voro(q*21.+4.); float n=fbm(p*.7,3); vec3 e=mix(vec3(.47,.41,.33),vec3(.585,.52,.43),n)*(.86+.2*vn(p*45.));
  float r=.16+.22*fract(v.z*53.), a=(1.-smoothstep(r-.07,r,v.x))*step(.42,v.z), a2=(1.-smoothstep(.20,.30,v2.x))*step(.30,v2.z), s=(1.-smoothstep(r,r+.12,v.x))*step(.42,v.z);
  c=mix(e,mix(vec3(.45,.42,.37),vec3(.64,.60,.53),fract(v2.z*17.)),a2*.7); c*=1.-.2*s; c=mix(c,mix(vec3(.43,.405,.365),vec3(.66,.625,.56),fract(v.z*29.))*(.86+.2*vn(p*60.)),a); h=max(a*(1.-v.x)*1.1,a2*.45); }
void gAsphalt(vec2 p,int v,out vec3 c,out float h){
  float lf=fbm(p*0.05,3), mf=fbm(p*0.6,3);
  vec3 base= v==1 ? vec3(0.225,0.225,0.228) : vec3(0.315,0.308,0.295); base*=.88+.16*lf+.1*mf;
  // árido: piedra clara y oscura del tamaño que se ve a esta distancia, y huecos donde ha saltado
  float ag=vn(p*41.), ag2=vn(p*23.+7.), ag3=vn(p*78.+3.); c=base*(.86+.17*ag+.12*ag3); c=mix(c,vec3(.50,.485,.455),smoothstep(.80,.93,ag)*.5); c*=1.-.22*smoothstep(.76,.92,ag2);
  float zone=fbm(p*.13+2.,3), w=.004+.011*vn(p*1.9), aw=AA*.55;
  float cr=(1.-smoothstep(w,w+.007+aw,creek(p,2.7,0.)))*smoothstep(.40,.52,zone)*step(.22,vn(p*1.1+9.))*min(1.,(w+.005)/max(aw,.001)*1.4);
  // piel de cocodrilo: solo donde el firme está vencido
  float al=smoothstep(.70,.76,fbm(p*.24+40.,3)); if(al>0.) cr=max(cr,al*.5*(1.-smoothstep(.002,.007+aw,creek(p,.21,5.))));
  // cordones de sellado: finos y curvos
  float seal=(1.-smoothstep(.022,.030+aw,creek(p+31.,7.5,2.)))*smoothstep(.50,.55,fbm(p*.11+60.,2)); c=mix(c,vec3(.105)*(.9+.2*ag),seal*.55); cr*=1.-seal;
  // remiendos de zanja: rectos, con la junta sellada
  vec2 ps=vec2(11.3,8.7), pc=floor(p/ps); float ph=h21(pc+31.+float(v)*7.);
  if(ph>0.76){ float r1=h21(pc+5.), r2=h21(pc+17.); vec2 q2=abs((fract(p/ps)-.5-vec2(r1-.5,r2-.5)*.4)*ps)-vec2(.45+r1*1.3,.4+r2*.5); float e=-max(q2.x,q2.y)+(vn(p*6.)-.5)*.03, in2=smoothstep(0.,.02,e); c=mix(c,vec3(.235,.23,.222)*(.86+.24*ag),in2*.8); cr*=1.-in2; c*=1.-.45*(1.-smoothstep(.012,.03,abs(e))); }
  c=mix(c,vec3(0.075,.07,.062),cr*0.68);
  h=ag*0.3+ag3*.16-cr*0.9-seal*0.15;
}
void gPaver(vec2 p,int v,out vec3 c,out float h){
  vec2 s= v==1 ? vec2(0.22,0.11) : vec2(0.4,0.4); vec2 g=p/s; if(v==1) g.x+=step(1.,mod(floor(g.y),2.))*0.5;
  vec2 id=floor(g), f=fract(g); float e=min(min(f.x,1.-f.x)*s.x,min(f.y,1.-f.y)*s.y);
  float joint=(1.-smoothstep(.004,max(.011,.004+AA*1.6),e))*clamp(.007/AA,.3,1.), t=h21(id);
  vec3 col= v==1 ? mix(vec3(0.6,0.49,0.39),vec3(0.73,0.64,0.55),t) : mix(vec3(0.64,0.61,0.56),vec3(0.76,0.73,0.67),t);
  float gr=vn(p*75.); col*=0.87+0.22*gr; col*=0.88+0.16*fbm(p*0.45,3);
  if(h21(id+9.)>0.92){ vec3 vo=voro(p*13.); col*=0.82+0.18*smoothstep(0.,.04,vo.y); }
  float miss=step(.985,h21(id+3.)); col=mix(col,vec3(0.55,0.45,0.33)*(0.8+0.3*vn(p*40.)),miss); joint*=1.-miss;
  c=mix(col,vec3(0.36,0.32,0.28),joint); h=(1.-joint)*0.55+gr*0.2+(t-.5)*0.2-(1.-smoothstep(.011,.028,e))*0.35-miss*0.6;
}
void gCurb(vec2 p,int v,out vec3 c,out float h){
  vec3 col=vec3(0.70,0.68,0.63)*(0.84+0.22*vn(p*32.))*(0.9+0.12*fbm(p*0.8,3));
  if(v>0){ float st=step(.5,fract((p.x+p.y)*0.9)); vec3 pc= v==1 ? mix(vec3(0.07),vec3(0.86,0.85,0.8),st) : mix(vec3(0.62,0.12,0.09),vec3(0.86,0.85,0.8),st);
    col=mix(col,pc,0.86*smoothstep(.36,.44,fbm(p*6.5,4))); }
  c=col; h=0.4+0.25*vn(p*32.);
}
void gSlab(vec2 p,int v,out vec3 c,out float h){
  float S= v==2 ? 2.0 : 3.0; vec2 g=p/S, id=floor(g), f=fract(g); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*S;
  float joint=(1.-smoothstep(.005,max(.013,.005+AA*1.6),e))*clamp(.008/AA,.35,1.), t=h21(id);
  vec3 col=mix(vec3(0.58,0.57,0.54),vec3(0.69,0.68,0.65),t); col*=0.84+0.26*fbm(p*0.33,4); col*=0.92+0.12*vn(p*62.);
  col*=1.-0.16*smoothstep(.6,.86,fbm(p*0.55+7.,4));
  if(v==2){ col=mix(col,vec3(0.55,0.53,0.5),0.35); col*=1.-0.1*smoothstep(.5,.8,fbm(p*1.4+2.,3)); }
  c=mix(col,vec3(0.24,0.23,0.22),joint); h=-joint*0.8+0.18*vn(p*62.);
}
void gGarage(vec2 p,int v,out vec3 c,out float h){ gSlab(p,0,c,h);
  // manchas de aceite: pequeñas, de borde definido y concentradas, no un camuflaje
  vec3 vo=voro(p*0.55+float(v)*3.); float sp=step(.72,vo.z)*(1.-smoothstep(.12,.32,vo.x+0.12*fbm(p*3.,3)));
  float drip=step(.9,h21(floor(p*1.3)))*(1.-smoothstep(.05,.2,length(fract(p*1.3)-.5)));
  c*=1.-0.32*max(sp,drip*0.7); c=mix(c,c*vec3(0.92,0.9,0.86),smoothstep(.5,.8,fbm(p*0.9,3))*0.6); }
void gTile(vec2 p,int v,out vec3 c,out float h){
  // 4: teselas hexagonales de baño · 5: damero · 6: gres grande · 7: baldosa roja de cocina
  if(v>=4){ vec3 cc; float e,t; if(v==4){ vec2 q=p/.062, r=vec2(1.,1.7320508), a=mod(q,r)-r*.5, b=mod(q-r*.5,r)-r*.5, g= dot(a,a)<dot(b,b)?a:b, id=floor((q-g)*2.+.5); g=abs(g); e=(.5-max(g.x,dot(g,vec2(.5,.8660254))))*.062; t=h21(id); cc=mix(vec3(.70,.72,.72),vec3(.80,.81,.79),t); cc=mix(cc,vec3(.40,.50,.54),step(.95,t)*.7); }
    else { float s= v==5?.30:v==6?.60:.15; vec2 g=p/s, id=floor(g), f=fract(g); e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*s; t=h21(id); cc= v==5 ? (mod(id.x+id.y,2.)<1.?vec3(.70,.69,.64):vec3(.20,.23,.24)) : v==6 ? mix(vec3(.66,.65,.62),vec3(.72,.71,.68),t)*(.93+.10*fbm(p*3.+t*9.,3)) : mix(vec3(.47,.25,.18),vec3(.55,.31,.23),t); cc*=.95+.06*t; }
    float gr=(1.-smoothstep(.0012,max(.0045,.0012+AA*1.5),e))*clamp(.0045/AA,.22,1.); cc*=1.-.12*smoothstep(.52,.85,fbm(p*.9+3.,3)); cc*=.96+.06*vn(p*50.); c=mix(cc, v==5?vec3(.42):v==7?vec3(.30,.26,.23):vec3(.52,.52,.50),gr*(v==4?.55:.85)); h=(1.-gr)*.35; return; }
  float s= v==3 ? 0.33 : 0.3; vec2 g=p/s, id=floor(g), f=fract(g); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*s;
  float grout=(1.-smoothstep(.0025,max(.0065,.0025+AA*1.6),e))*clamp(.005/AA,.3,1.), t=h21(id); vec3 a,b;
  if(v==0){ a=vec3(0.70,0.635,0.535); b=vec3(0.575,0.485,0.39); } else if(v==1){ a=vec3(0.76,0.72,0.635); b=vec3(0.36,0.47,0.475); } else if(v==2){ a=vec3(0.86,0.86,0.84); b=vec3(0.6,0.61,0.62); } else { a=vec3(0.6,0.41,0.32); b=vec3(0.53,0.35,0.27); }
  vec3 cc;
  if(v==1){ vec2 q=abs(f-.5); float d=q.x+q.y; float m=step(d,0.33)-step(d,0.21); float r=length(f-vec2(step(.5,f.x),step(.5,f.y))); float m2=step(abs(r-0.5),0.055); float dot2=step(length(f-.5),0.07); cc=mix(a,b,clamp(m+m2+dot2,0.,1.)); }
  else if(v==0) cc= mod(id.x+id.y,2.)<1. ? a : b;
  else cc=mix(a,b,t*0.4);
  cc*=0.92+0.1*t; cc*=0.9+0.12*fbm(p*0.6,3); cc*=1.-0.17*smoothstep(.55,.85,fbm(p*1.3+3.,3));
  if(h21(id+5.)>0.94){ vec3 vo=voro(p*21.); cc*=0.8+0.2*smoothstep(0.,.03,vo.y); }
  cc=mix(cc,sandCol(p)*0.95,smoothstep(.5,.95,fbm(p*0.45+11.,3))*0.45);
  c=mix(cc,vec3(0.40,0.38,0.34),grout); h=(1.-grout)*0.45;
}
void gTerrazzo(vec2 p,int v,out vec3 c,out float h){ vec3 base= v==1 ? vec3(0.74,0.72,0.68) : vec3(0.66,0.64,0.6); vec3 vo=voro(p*55.);
  float chip=1.-smoothstep(.12,.22,vo.x); vec3 cc=mix(base,mix(vec3(0.35,0.3,0.28),vec3(0.9,0.88,0.82),vo.z),chip*0.8);
  vec2 g=p/0.6; vec2 f=fract(g); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*0.6; float j=1.-smoothstep(.002,.005,e); cc*=0.92+0.12*fbm(p*0.5,3);
  c=mix(cc,vec3(0.3),j*0.6); h=chip*0.2-j*0.4; }
// espiga: cada tabla mide cinco veces su ancho. Devuelve la tabla (x, y), a lo largo y a lo ancho
vec4 espiga(vec2 q,float n){ vec2 i=floor(q), f=q-i; float m=mod(i.x-i.y,2.*n); return m<n ? vec4(i.x-m,i.y,(m+f.x)/n,f.y) : vec4(i.x+91.,i.y-(2.*n-1.-m),(2.*n-1.-m+f.y)/n,f.x); }
void gWood(vec2 p,int v,out vec3 c,out float h){
  if(v>=1){ bool es=v!=2; float w= es?.085:.19, t, al, ac, ll; if(es){ vec4 e=espiga(vec2(p.x+p.y,p.y-p.x)*.70711/w,6.); t=h21(e.xy); al=e.z; ac=e.w; ll=6.*w; } else { float row=floor(p.y/w); ll=1.9; float px=p.x/ll+h21(vec2(row,3.)); t=h21(vec2(floor(px),row)); al=fract(px); ac=fract(p.y/w); }
    vec3 a= v==1?vec3(.56,.40,.25):v==2?vec3(.66,.54,.40):vec3(.34,.22,.145), b= v==1?vec3(.68,.51,.34):v==2?vec3(.75,.64,.50):vec3(.45,.30,.20); vec3 cc=mix(a,b,t); float gr=vn(vec2(al*ll*5.+t*40.,ac*9.+t*7.)), g2=vn(vec2(al*ll*3.,ac*34.+t*30.)); cc*=.86+.17*gr+.11*g2; cc*=1.-.10*smoothstep(.5,.85,fbm(p*.7,3));
    float e=min(min(ac,1.-ac)*w,min(al,1.-al)*ll), gp=(1.-smoothstep(.0015,max(.005,.0015+AA*1.5),e))*clamp(.004/AA,.25,1.); c=mix(cc,a*.34,gp*.8); h=(1.-gp)*.4+gr*.05; return; }
  float w=0.14, row=floor(p.y/w), off=h21(vec2(row,3.))*3., len=1.1+h21(vec2(row,9.))*1.3;
  float px=(p.x+off)/len, pid=floor(px), fx=fract(px), fy=fract(p.y/w), t=h21(vec2(pid,row));
  vec3 cc=mix(vec3(0.40,0.26,0.15),vec3(0.60,0.42,0.25),t); float gr=sin((p.y*85.+fbm(vec2(p.x*2.2,p.y*13.)+t*10.,3)*6.)*3.1416);
  cc*=0.88+0.1*gr; cc*=0.9+0.13*vn(p*vec2(4.,42.)); cc*=1.-0.15*smoothstep(.5,.85,fbm(p*0.9,3));
  float gap=max(1.-smoothstep(.003,max(.009,.003+AA*1.5),min(fy,1.-fy)*w),1.-smoothstep(.003,max(.008,.003+AA*1.5),min(fx,1.-fx)*len))*clamp(.006/AA,.3,1.);
  c=mix(cc,vec3(0.11,0.07,0.04),gap); h=(1.-gap)*0.5+gr*0.06;
}
void gGrass(vec2 p,out vec3 c,out float h){ gDirt(p,0,c,h); vec3 v=voro(p*4.2); float tuft=(1.-smoothstep(.08,.4,v.x))*step(.35,v.z);
  float bl=vn(vec2(atan(p.y-floor(p.y*4.2)/4.2,p.x)*9.,length(fract(p*4.2)-.5)*30.)); vec3 g=mix(vec3(0.66,0.6,0.33),vec3(0.42,0.46,0.22),v.z);
  c=mix(c,g*(0.75+0.45*vn(p*85.))*(0.8+0.3*bl),tuft*0.92); h+=tuft*0.7*(0.5+bl); }
void gRubble(vec2 p,out vec3 c,out float h){ vec3 v=voro(p*4.6), v2=voro(p*13.+3.);
  vec3 cc=mix(vec3(0.6,0.58,0.54),vec3(0.76,0.71,0.63),v.z); cc=mix(cc,vec3(0.55,0.35,0.25),step(.82,v.z)*0.8);
  float ed=smoothstep(0.,.09,v.y); c=cc*(0.55+0.45*ed)*(0.85+0.2*vn(p*52.)); c=mix(c,vec3(0.68,0.62,0.52),smoothstep(.55,.9,v2.x)*0.5); h=ed*(1.-v.x)*1.2+(1.-v2.x)*0.3; }
// interiores de ciudad: moqueta, linóleo, chapa de barco y mármol
void gCarpet(vec2 p,int v,out vec3 c,out float h){ float f=vn(p*120.)*.6+vn(p*67.)*.4; vec3 b= v==0?vec3(.42,.37,.33):v==1?vec3(.46,.50,.54):v==2?vec3(.42,.44,.41):v==4?vec3(.31,.345,.385):v==5?vec3(.56,.53,.47):vec3(.50,.46,.40);
  if(v==1){ vec2 t=fract(p/.5); float s=mod(floor(p.x/.5)+floor(p.y/.5),2.); b*=.97+.06*step(.5,fract((s>.5?p.x:p.y)*24.)); b*=1.-.14*(1.-smoothstep(.0,.012,min(min(t.x,1.-t.x),min(t.y,1.-t.y))*.5)); }
  c=b*(.78+.36*f)*(.92+.14*fbm(p*.7,3)); h=f*.5; }
void gLino(vec2 p,int v,out vec3 c,out float h){ vec3 b= v==0?vec3(.68,.70,.68):v==1?vec3(.52,.57,.60):vec3(.66,.63,.56); float f=vn(p*34.)*.5+vn(p*9.)*.5; c=b*(.93+.11*f); c=mix(c,c*.72,step(.965,vn(p*55.))*.6);
  if(v==2){ vec2 g=fract(p/.6); float e=min(min(g.x,1.-g.x),min(g.y,1.-g.y))*.6; c*=.96+.08*mod(floor(p.x/.6)+floor(p.y/.6),2.); c*=1.-.35*(1.-smoothstep(.002,max(.007,AA*1.4),e)); } c*=1.-.10*smoothstep(.55,.8,fbm(p*.55+4.,3)); h=.3; }
void gPlate(vec2 p,int v,out vec3 c,out float h){ vec3 b=vec3(.34,.40,.41); vec2 g=p/vec2(2.4,1.2), f=fract(g); float e=min(min(f.x,1.-f.x)*2.4,min(f.y,1.-f.y)*1.2), w=1.-smoothstep(.006,max(.016,AA*1.6),e); vec2 q=p/.11; float o=mod(floor(q.x)+floor(q.y),2.); vec2 k=fract(q)-.5; if(o>.5) k=k.yx; float d=1.-smoothstep(.10,.16,abs(k.x*.9+k.y*.9)+abs(k.x-k.y)*.28);
  c=b*(.86+.2*fbm(p*.5,3))*(1.+.16*d); c=mix(c,vec3(.36,.22,.13),smoothstep(.64,.84,fbm(p*1.1+6.,4))*.6); c*=1.-.45*w; h=d*.5-w*.6; }
// mármol: 0 crema · 1 oscuro · 2 damero de los dos en diagonal con taco · 3 blanco de Macael
float veta(vec2 q){ vec2 w=q+vec2(fbm(q*.9,3),fbm(q*.9+19.,3))*1.6; float a=abs(fbm(w*.8+3.,4)-.5), b=abs(fbm(w*2.1+40.,3)-.5); return (1.-smoothstep(0.,.022,a))*.75*smoothstep(.35,.6,fbm(q*.6+8.,2))+(1.-smoothstep(0.,.014,b))*.3; }
void gMarble(vec2 p,int v,out vec3 c,out float h){ float S= v==2?.60:.90; vec2 pp= v==2 ? vec2(p.x+p.y,p.y-p.x)*.70711 : p; vec2 g=pp/S, f=fract(g), id=floor(g); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*S, t=h21(id+3.); vec2 q=(t>.5?p:p.yx)*1.1+t*23.; bool ink= v==1 || (v==2 && mod(id.x+id.y,2.)>.5);
  vec3 b= ink?vec3(.215,.215,.225): v==3?vec3(.76,.765,.76):vec3(.70,.665,.60), vc= ink?vec3(.66,.64,.60): v==3?vec3(.56,.58,.61):vec3(.60,.52,.43); c=b*(.95+.08*t)*(.93+.12*fbm(q*.7,3)); c=mix(c,vc,veta(q)*(ink?.45:.38)); if(v==2){ vec2 k=abs(fract(g+.5)-.5)*S; if(k.x+k.y<.085) c=vec3(.42,.24,.17)*(.9+.2*vn(p*30.)); }
  c*=1.-.34*(1.-smoothstep(.0012,max(.0042,AA*1.3),e))*clamp(.0042/AA,.3,1.); h=.3; }
void gThresh(vec2 p,out vec3 c,out float h){ c=vec3(0.62,0.6,0.55)*(0.85+0.2*vn(p*40.)); h=0.3+0.2*vn(p*40.); }

// relieve de Karzhán: v es la luz de la ladera (64 = llano)
void gRock(vec2 p,int v,out vec3 c,out float h){ float s=float(v)/127.; vec2 q=p+vec2(fbm(p*.35,3),fbm(p*.35+7.,3))*1.9; float st=vn(vec2(q.x*.22+q.y*.9,q.y*.16-q.x*.3)*1.5);
  c=mix(vec3(.43,.36,.29),vec3(.65,.56,.45),fbm(p*.16,4)); c=mix(c,vec3(.55,.44,.33),smoothstep(.35,.8,st)*.55); vec3 a=voro(q*.95), b=voro(q*3.3+5.); float cr=1.-smoothstep(0.,.07,a.y), c2=1.-smoothstep(0.,.05,b.y);
  c*=1.-.55*cr-.2*c2; c*=.8+.3*vn(p*22.)*vn(p*61.)+.12*a.z; c=mix(c,vec3(.74,.68,.56),smoothstep(.62,.9,fbm(p*.5+3.,3))*.3); c*=mix(.5,1.32,s); h=st*.6-cr*1.3-c2*.4+vn(p*40.)*.35+a.z*.5; }
void gSlope(vec2 p,int v,out vec3 c,out float h){ float s=float(v)/127.; gDirt(p,0,c,h); vec3 g; float h2; gGravel(p*.8,g,h2); float k=smoothstep(.42,.66,fbm(p*.19+2.,4)); c=mix(c,g*vec3(.9,.82,.7),k*.8); h=mix(h,h2,k);
  vec3 vo=voro(p*2.1); float bo=(1.-smoothstep(.1,.24,vo.x))*step(.8,vo.z); c=mix(c,vec3(.56,.48,.38)*(.7+.5*vn(p*30.)),bo); h+=bo*1.1; vec3 t=voro(p*.9+4.); float tu=(1.-smoothstep(.02,.24,t.x+.1*vn(p*14.)))*step(.72,t.z); c=mix(c,vec3(.46,.44,.26)*(.7+.5*vn(p*60.)),tu*.75); h+=tu*.6; c*=mix(.52,1.4,s); }
void gWater(vec2 p,int v,out vec3 c,out float h){ float d=float(v)/127.; vec2 q=p*1.2+vec2(uT*.16,uT*.31); float w=fbm(q+vec2(0.,fbm(q*.6-uT*.1,3)*1.7),4), w2=vn(p*5.+vec2(-uT*.5,uT*.9)); vec3 bed; float hb; gGravel(p*.7,bed,hb);
  c=mix(bed*vec3(.62,.6,.46),mix(vec3(.27,.25,.18),vec3(.13,.155,.125),smoothstep(.15,1.,d)),smoothstep(.0,.4,d)); c+=vec3(.045,.05,.045)*smoothstep(.5,.85,w); float foam=smoothstep(.10,.0,d)*smoothstep(.55,.8,w2); c=mix(c,vec3(.66,.62,.52),foam*.35); h=w*1.3+w2*.35; }
// suelos naturales: sus fronteras se deshacen en vez de seguir la cuadrícula
bool softG(int g){ return g<=3 || g==9 || g==15 || g==16; }
void groundMat(vec2 p,int m,int v,out vec3 c,out float h,out float rough){
  rough=0.9;
  if(m==0) gSand(p,c,h); else if(m==1) gDirt(p,v,c,h); else if(m==2) gGravel(p,c,h); else if(m==3) gAsphalt(p,v,c,h);
  else if(m==4) gPaver(p,v,c,h); else if(m==5) gCurb(p,v,c,h); else if(m==6) gSlab(p,v,c,h); else if(m==7){ gTile(p,v,c,h); rough=0.35; }
  else if(m==8){ gWood(p,v,c,h); rough=0.6; } else if(m==9) gGrass(p,c,h); else if(m==10) gRubble(p,c,h); else if(m==11) gGarage(p,v,c,h);
  else if(m==12){ gTerrazzo(p,v,c,h); rough=0.4; } else if(m==14) gRock(p,v,c,h); else if(m==15) gSlope(p,v,c,h); else if(m==16){ gWater(p,v,c,h); rough=0.2; } else if(m==17) gCarpet(p,v,c,h); else if(m==18){ gLino(p,v,c,h); rough=.4; } else if(m==19){ gPlate(p,v,c,h); rough=.5; } else if(m==20){ gMarble(p,v,c,h); rough=.25; } else gThresh(p,c,h);
}
vec3 wallPal(int v){
  if(v==0) return vec3(0.82,0.74,0.60); if(v==1) return vec3(0.79,0.62,0.43); if(v==2) return vec3(0.80,0.66,0.60); if(v==3) return vec3(0.87,0.86,0.81);
  if(v==4) return vec3(0.62,0.66,0.68); if(v==5) return vec3(0.67,0.74,0.66); if(v==6) return vec3(0.76,0.68,0.54); if(v==8) return vec3(.035); if(v==9) return vec3(.90,.87,.80); if(v==10) return vec3(.44,.47,.50); return vec3(0.64,0.63,0.60); }
void wallTop(vec2 p,int sm,int v,out vec3 c,out float h){
  float n=fbm(p*0.7,3), g=vn(p*70.);
  if(sm==2){ c=vec3(0.66,0.52,0.38)*(0.85+0.25*n)*(0.9+0.15*g); float straw=step(.8,vn(vec2(p.x*90.,p.y*20.))); c*=1.-0.12*straw; h=g*0.4; return; }
  if(sm==3 || (sm==1 && v==7)){ vec2 b=p/vec2(0.4,0.2); b.x+=step(1.,mod(floor(b.y),2.))*.5; vec2 f=fract(b); float e=min(min(f.x,1.-f.x)*0.4,min(f.y,1.-f.y)*0.2); float j=1.-smoothstep(.004,.01,e);
    c=mix(vec3(0.6,0.59,0.56)*(0.85+0.2*h21(floor(b)))*(0.9+0.15*g),vec3(0.45,0.44,0.41),j); h=-j*0.6+g*0.3; return; }
  if(sm==4){ c=vec3(0.66,0.65,0.62)*(0.85+0.2*n)*(0.92+0.12*g); float fl=1.-smoothstep(0.,.01,abs(fract(p.x*0.83)-.5)*1.2); c*=1.-0.1*fl; h=g*0.3; return; }
  if(sm==5){ vec2 b=p/vec2(0.23,0.075); b.x+=step(1.,mod(floor(b.y),2.))*.5; vec2 f=fract(b); float j=1.-smoothstep(.006,.015,min(min(f.x,1.-f.x)*0.23,min(f.y,1.-f.y)*0.075));
    c=mix(vec3(0.62,0.33,0.22)*(0.8+0.35*h21(floor(b))),vec3(0.62,0.58,0.52),j); h=-j*0.5; return; }
  if(sm==6){ float r=sin(p.x*82.); c=vec3(0.6,0.62,0.63)*(0.88+0.12*r)*(0.9+0.12*n); c=mix(c,vec3(0.45,0.28,0.15),smoothstep(.6,.85,fbm(p*0.8+3.,3))*0.6); h=r*0.5; return; }
  vec3 b=wallPal(v); c=b*(0.86+0.2*n)*(0.93+0.1*g); float cr=(1.-smoothstep(0.,.02,voro(p*3.+n).y))*step(.55,fbm(p*0.4,2)); c*=1.-0.25*cr;
  c*=1.-0.18*smoothstep(.55,.85,fbm(p*1.6+4.,3)); h=g*0.35-cr*0.5;
}
void roofMat(vec2 p,int type,int tint,out vec3 c,out float h,out float spec){
  spec=0.;
  if(type==1){ float r=sin(p.y/0.0762*6.2832);
    vec3 b= tint==0 ? vec3(0.6,0.62,0.63) : tint==1 ? vec3(0.5,0.4,0.34) : vec3(0.42,0.49,0.5);
    float rust=smoothstep(.55,.82,fbm(p*vec2(0.32,1.3)+5.+float(tint),4)); b=mix(b,vec3(0.43,0.24,0.11),rust*0.75);
    float seam=1.-smoothstep(0.,.025,abs(fract(p.x/1.8)-.5)*1.8-0.87); float bolts=step(.86,vn(vec2(p.x*12.,p.y/0.0762)))*seam;
    c=b*(0.84+0.16*r)*(0.9+0.1*vn(p*40.)); c*=1.-0.12*seam; c*=1.-0.3*bolts; h=r*0.6; spec=0.35*(1.-rust); return; }
  if(type==2){ float w=sin(p.x*3.)*0.5+0.5; c=vec3(0.52,0.5,0.38)*(0.88+0.12*fbm(p*1.2,3)); c*=0.9+0.12*w; float seam=1.-smoothstep(0.,.02,abs(fract(p.y*0.5)-.5)*2.-0.97); c*=1.-0.2*seam; h=w*0.6; return; }
  if(type==3){ vec2 g=p/vec2(1.2,0.6); vec2 f=fract(g); float e=min(min(f.x,1.-f.x)*1.2,min(f.y,1.-f.y)*0.6); float j=1.-smoothstep(.006,.014,e);
    c=vec3(0.86,0.86,0.83)*(0.92+0.08*vn(p*30.)); c*=1.-0.15*smoothstep(.5,.85,fbm(p*0.6,3)); c=mix(c,vec3(0.55),j*0.5); h=-j*0.5; spec=0.25; return; }
  vec3 b= tint==1 ? vec3(0.73,0.71,0.66) : tint==2 ? vec3(0.66,0.6,0.5) : tint==3 ? vec3(0.6,0.59,0.57) : vec3(0.71,0.67,0.6);
  vec3 cc=mix(b,b*0.86,fbm(p*0.28,4)); cc*=0.9+0.13*vn(p*55.);
  // cordones de tela asfáltica sobre las fisuras
  float cord=(1.-smoothstep(.014,.022+AA*.5,creek(p+float(tint)*5.,4.6,1.)))*smoothstep(.47,.54,fbm(p*0.2+2.,2));
  float bit=cord*0.6; cc=mix(cc,vec3(0.25,0.24,0.23)*(0.88+0.2*vn(p*30.)),bit*0.5);
  float seam=(1.-smoothstep(0.,.02+AA,abs(fract(p.x*0.25+float(tint)*0.3)-.5)*4.-1.9))*0.0; cc*=1.-seam;
  cc*=1.-0.08*smoothstep(.5,.9,fbm(p*1.6+9.,3)); float dust=smoothstep(.55,.9,fbm(p*0.35+3.,3)); cc=mix(cc,sandCol(p),dust*0.35);
  c=cc; h=bit*0.4+vn(p*55.)*0.25; spec=bit*0.15;
}
`;

// ---------------------------------------------------------------- composición e iluminación
// Humo en volumen (humoView.js). Se mira desde arriba en varias capas, de la más alta a la del suelo, y cada una se corre un poco con la altura, como todo lo
// que tiene bulto. Lo espeso llega más arriba que lo fino. El detalle viaja con la corriente de cada punto. Salida: r, cuánto sol le llega de lado a través
// del propio humo; g, cuánto cielo; b, tinte (0 blanco, 0,5 gas, 1 polvo); a, cuánto tapa. La luz de verdad se la pone la composición
export const VOL_VS = `#version 300 es
in vec2 aVertexPosition; in vec2 aUv; uniform mat3 translationMatrix, projectionMatrix; out vec2 vP; void main(){ vP=aUv; gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.)).xy,0.,1.); }`;
export const VOL_FS = HEAD + `
in vec2 vP; out vec4 oC; uniform sampler2D uA,uB,uN; uniform vec4 uRA,uRB; uniform float uK,uT,uTint,uSig,uTall; uniform vec2 uCc; uniform vec3 uSn; uniform int uS;
vec4 field(vec2 p){ vec2 a=(p-uRA.xy)/uRA.z, b=(p-uRB.xy)/uRB.z; vec4 x=texture(uA,a), y=texture(uB,b); if(any(lessThan(a,vec2(.01)))||any(greaterThan(a,vec2(.99)))) x=vec4(0.,.502,.502,0.); if(any(lessThan(b,vec2(.01)))||any(greaterThan(b,vec2(.99)))) y=vec4(0.,.502,.502,0.); vec4 f=mix(x,y,uK); return vec4(4.*f.r*f.r,(f.gb-.502)*8.,f.a); }
float noi(vec2 p,float z){ vec2 q=p*.118+vec2(z*.10,-z*.07), r=p*.34+vec2(-z*.16,z*.11)+uT*vec2(.011,-.008); vec4 a=texture(uN,q), b=texture(uN,r+(a.gb-.5)*.16); return a.r*.58+b.g*.30+texture(uN,r*2.3+vec2(.3,z)).b*.12; }
void main(){
  vec4 f0=field(vP); float A=0.; vec3 C=vec3(0.); float n=float(uS), sl=max(length(uSn.xy),.001); vec2 L=uSn.xy/sl; float st=clamp(sl/max(uSn.z,.25),.25,2.4);
  float h0=fract(uT*.23), h1=fract(h0+.5), w1=abs(h0*2.-1.); // dos copias del detalle que se relevan, para que la corriente lo arrastre sin estirarlo
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<uS;i++){
    float z=1.-(float(i)+.3+.4*j)/n, H=z*uTall; vec2 p=uCc+(vP-uCc)/(1.+H*.034); vec4 f=i==0?f0:field(p); f=field(p); if(f.x<.012) continue; vec2 v=f.yz*.62;
    float nn=mix(noi(p-v*(h0-.5)*2.2,z*.6),noi(p-v*(h1-.5)*2.2+7.3,z*.6),w1); nn=clamp((nn-.34)*2.5,0.,1.);
    float top=clamp(.30+.85*smoothstep(.05,1.05,f.x)+(nn-.5)*.55,0.,1.15); // hasta dónde sube aquí
    float d=f.x*smoothstep(top,top-.34,z); d=max(0.,d*(.22+1.5*nn)-(1.-nn)*.42*exp(-f.x*1.2)); if(d<=.003) continue;
    float a=1.-exp(-d*uSig/n), q=0.; for(int k=1;k<=3;k++){ float s=float(k)*.55*st; vec4 g=field(p+L*s); float zz=z+float(k)*.16; float m=.5; if(k==1){ m=noi(p+L*s-v*(h0-.5)*2.2,z*.6); m=clamp((m-.28)*2.1,0.,1.); } q+=g.x*(.35+1.1*m)*smoothstep(1.15,.45,zz-.25*g.x); }
    float nb=mix(noi(p-v*(h0-.5)*2.2-vec2(.30,.34),z*.6),noi(p-v*(h1-.5)*2.2+7.3-vec2(.30,.34),z*.6),w1); nb=clamp((nb-.34)*2.5,0.,1.); float rel=clamp(.5+(nn-nb)*1.15,0.,1.); // relieve: la cara de cada bulto que mira a la luz
    float sun=exp(-q*.62)*mix(.55,1.,z), sky=mix(.50,1.,smoothstep(0.,.9,z/max(top,.3)))*mix(.66,1.02,nn)*mix(.62,1.22,rel); C+=(1.-A)*a*vec3(sun,sky,uTint); A+=(1.-A)*a; if(A>.985) break; }
  oC=vec4(C,A)*smoothstep(0.,.05,A); }
`;
export const COMP_FS = HEAD + COMMON + MATS + `
const ivec2 D8[8]=ivec2[8](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1),ivec2(1,1),ivec2(-1,1),ivec2(1,-1),ivec2(-1,-1));
in vec2 vUv; out vec4 O;
uniform sampler2D uVol; uniform float uVolK; uniform sampler2D uLow, uAct, uShd, uHigh, uFx, uLight, uDecal, uPolar, uLamp; uniform vec2 uSd; uniform float uLampK; uniform vec3 uLampC; uniform float uOp; vec3 gLC=vec3(1.); float gLamp=0.; /* uOp: luz mínima dentro de un edificio de operación (0: no es una operación) · gLC: color de la luz de ahí */ // gLamp: luz de farola en el punto que se está pintando
uniform vec4 uCam; uniform vec2 uRes;
uniform vec3 uSun, uSunC, uSkyC, uBnc; uniform float uCloud, uExpo, uFogDark, uNight;
uniform vec4 uEye; // x, y, z, radio de visión
uniform vec4 uSt; uniform float uStL; // frente de la tormenta: hacia dónde va, dónde está y con qué fuerza · metros de banda
uniform vec4 uFlo; uniform float uAll, uDust, uFar; // uFar: se llega volando, y fuera del mapa se ve igual
 // uAll: se ve todo (Zeus) · uDust: polvo en suspensión, 0 a 1
uniform int uNL; uniform vec4 uLP[16]; uniform vec4 uLC[16]; uniform vec4 uLD[16];
uniform int uQ;
uniform vec4 uFl[3]; // bengalas: x, y, altura, intensidad
uniform vec4 uNV;    // visor nocturno: cuánto está bajado, hacia dónde mira (x, y) y ganancia

// luz horneada al nivel de una superficie, sin mezclar celdas de otra altura: el filtrado bilineal y el
// pequeño desenfoque cruzaban la frontera coche/suelo o copa/suelo y dejaban un contorno claro alrededor
vec2 litTap(vec2 p, float lvl, vec2 ts, float bs, inout float wsum){
  ivec2 cc=cellOf(p); Col q=col(cc); bool gp=q.hi>q.lo+0.01; float lb= gp ? (q.lo<0.05 ? 0. : q.lo) : q.top;
  vec2 t=clamp(p*8.*bs, vec2(cc)*bs+0.5, vec2(cc+1)*bs-0.5); vec4 L=texture(uLight,t/ts);
  if(abs(q.top-lvl)<0.3){ wsum+=1.; return L.rb; }
  if(gp && abs(lb-lvl)<0.3){ wsum+=1.; return L.ga; }
  return vec2(0.);
}
vec2 litAt(vec2 wp, float lvl, vec2 fb){
  vec2 ts=vec2(textureSize(uLight,0)); float bs=ts.x/uGS.x, w=0.; vec2 acc=vec2(0.);
  float w0=0.; vec2 c0=litTap(wp,lvl,ts,bs,w0); acc+=c0*2.; w+=w0*2.;
  float w1=0.; acc+=litTap(wp+vec2(.07,.02),lvl,ts,bs,w1); w+=w1;
  float w2=0.; acc+=litTap(wp+vec2(-.02,.07),lvl,ts,bs,w2); w+=w2;
  float w3=0.; acc+=litTap(wp-vec2(.07,.02),lvl,ts,bs,w3); w+=w3;
  float w4=0.; acc+=litTap(wp-vec2(-.02,.07),lvl,ts,bs,w4); w+=w4;
  return w>0. ? acc/w : fb;
}
// lo mismo con el borde de la sombra reconstruido: curva suave (B-spline de 3 × 3 téxeles de la misma altura) y luego afilada entre el más claro y el
// más oscuro de los que toca. Así una sombra en diagonal es una línea, no una escalera. Donde el cambio es suave (penumbra) no se afila
vec2 litSm(vec2 wp, float lvl, vec2 fb){
  vec2 ts=vec2(textureSize(uLight,0)); float bs=ts.x/uGS.x; vec2 g=wp*8.*bs, b=floor(g), f=g-b-.5; vec2 acc=vec2(0.); float w=0., lo=1., hi=0.; ivec2 its=ivec2(ts);
  vec3 wx=vec3(.5*(.5-f.x)*(.5-f.x),.75-f.x*f.x,.5*(.5+f.x)*(.5+f.x)), wy=vec3(.5*(.5-f.y)*(.5-f.y),.75-f.y*f.y,.5*(.5+f.y)*(.5+f.y));
  for(int j=0;j<3;j++) for(int i=0;i<3;i++){ vec2 t=b+vec2(float(i)-1.,float(j)-1.); if(!inW((t+.5)/(8.*bs))) continue; Col q=col(cellOf((t+.5)/(8.*bs))); bool gp=q.hi>q.lo+0.01; float lb= gp ? (q.lo<0.05 ? 0. : q.lo) : q.top; ivec2 it=ivec2(t); it=(it%its+its)%its;
    vec2 v; if(abs(q.top-lvl)<0.3) v=texelFetch(uLight,it,0).rb; else if(gp && abs(lb-lvl)<0.3) v=texelFetch(uLight,it,0).ga; else continue; float k=wx[i]*wy[j]; acc+=v*k; w+=k; lo=min(lo,v.x); hi=max(hi,v.x); }
  if(w<.02) return litAt(wp,lvl,fb); acc/=w; float r=hi-lo; if(r>.02){ float n=(acc.x-lo)/r; acc.x=mix(acc.x,lo+r*smoothstep(.2,.8,n),smoothstep(.3,.75,r)); } return acc;
}
// luz de las farolas al nivel de una superficie: mezcla las cuatro celdas de alrededor, sin contar las de otra altura
float lampAt(vec2 wp, float lvl){
  if(uLampK<=0. || !inW(wp)) return 0.; vec2 q=wp*8.-.5, f=fract(q); ivec2 b=ivec2(floor(q)); float s=0., w=0.; vec3 cc=vec3(0.);
  for(int j=0;j<2;j++) for(int i=0;i<2;i++){ ivec2 c=clamp(b+ivec2(i,j),ivec2(uWin.xy*8.),ivec2(uWin.zw*8.)-1); Col k=col(c); bool gp=k.hi>k.lo+.01; vec4 t=texelFetch(uLamp,WR(c),0); float g=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)+.001, v; if(abs(k.top-lvl)<.3) v=t.r; else if(gp && abs(k.lo-lvl)<.3) v=t.g; else continue; s+=v*v*g; w+=g; cc+=vec3(t.b,1.-t.b-t.a,t.a)*(v*v*g+1e-5); }
  if(uOp>0. && cc.r+cc.g+cc.b>0.) gLC=mix(vec3(1.),max(vec3(.02),cc*3./(cc.r+cc.g+cc.b)),.76);
  if(w<=0.){ ivec2 c=cellOf(wp); Col k=col(c); vec4 t=texelFetch(uLamp,WR(c),0); float v= (k.hi>k.lo+.01 && lvl<k.hi) ? t.g : t.r; if(uOp>0.) gLC=mix(vec3(1.),max(vec3(.02),vec3(t.b,1.-t.b-t.a,t.a)*3.),.76); return v*v*3.*uLampK; }
  return s/w*3.*uLampK;
}
float surfH(ivec2 c){ Col k=col(c); bool fg = k.hi>k.lo && k.lo<0.05; return fg ? 0. : (k.hi>k.lo ? k.lo : k.top); }
float roofH(ivec2 c, int bid){ vec4 m=texelFetch(uMat,WR(c),0); int b=int(m.b*255.+.5); if(b!=bid) return 0.; return col(c).top; }
// bisel en los cantos superiores: normal inclinada cerca de los bordes con un vecino más bajo
vec3 bevel(vec2 p, float h0, float hl, float hr, float hu, float hd){
  vec2 f=fract(p*8.)*0.125; vec3 n=vec3(0,0,1); float bw=0.045;
  if(hl<h0-0.25 && f.x<bw){ n.x-=1.-f.x/bw; } if(hr<h0-0.25 && 0.125-f.x<bw){ n.x+=1.-(0.125-f.x)/bw; }
  if(hu<h0-0.25 && f.y<bw){ n.y-=1.-f.y/bw; } if(hd<h0-0.25 && 0.125-f.y<bw){ n.y+=1.-(0.125-f.y)/bw; }
  return normalize(n);
}
float polar(int row, vec2 o, float R, vec2 p, float bias){
  vec2 d=p-o; float dist=length(d); if(dist>=R) return 0.;
  float a=atan(d.y,d.x); if(a<0.) a+=6.2831853;
  float fx=a/6.2831853*1024.-.5, f0=floor(fx), w=fx-f0, s=0., soft=max(0.07,dist*0.017);
  for(int k=-1;k<=2;k++){ int ix=int(mod(f0+float(k)+1024.,1024.)); vec4 t=texelFetch(uPolar,ivec2(ix,row),0); float od=(t.r+t.g/255.)*R;
    float wt= k==-1 ? (1.-w)*0.25 : k==0 ? (1.-w)*0.75+w*0.25 : k==1 ? w*0.75+(1.-w)*0.25 : w*0.25;
    s+=wt*clamp((od+bias-dist)/soft+0.5,0.,1.); }
  return s;
}
vec3 dynLights(vec3 P, vec3 n, vec3 alb){
  vec3 acc=vec3(0);
  for(int i=0;i<16;i++){ if(i>=uNL) break; vec4 lp=uLP[i]; vec3 d=lp.xyz-P; float dist=length(d); if(dist>lp.w) continue;
    vec3 l=d/max(dist,1e-3); float ndl=max(dot(n,l),0.); if(ndl<=0.) continue;
    float att=pow(clamp(1.-dist/lp.w,0.,1.),2.)/(1.+dist*dist*0.35), pw=uLC[i].a;
    // faros (potencia negativa): un haz concentrado que apenas pierde con la distancia y que da de lleno aunque salga casi a ras de suelo
    if(pw<0.){ pw=-pw; ndl=mix(ndl,1.,.6); att=pow(clamp(1.-dist/lp.w,0.,1.),1.1)*(.35+.65*smoothstep(1.,16.,dist)); }
    vec4 sd=uLD[i]; if(sd.w>0.){ float cs=dot(normalize(-d.xy),sd.xy); att*=smoothstep(sd.w,sd.z,cs); }
    float sh=polar(i+1,lp.xy,lp.w,P.xy,0.18);
    if(P.z>lp.z+0.3) sh*=0.;
    acc+=alb*uLC[i].rgb*pw*att*ndl*sh;
  }
  return acc;
}
// bengala en paracaídas: una luz alta que se balancea; las sombras largas se buscan andando hacia ella por encima del terreno
vec3 flareLight(vec3 P, vec3 n, vec3 alb, float skyV){
  vec3 acc=vec3(0);
  for(int i=0;i<3;i++){ vec4 f=uFl[i]; if(f.w<=0.) continue; vec3 d=f.xyz-P; float h=length(d.xy); if(h>150.) continue; vec3 l=normalize(d); float ndl=max(dot(n,l),0.); if(ndl<=0.) continue;
    float att=pow(1.-h/150.,1.5), sh=1.;
    if(uQ>0 && h>4.){ vec2 q=d.xy/h; float tz=d.z/h; for(int k=1;k<=11;k++){ float t=float(k)*float(k)*.045+.12; float z=P.z+t*tz; if(z>7.) break; vec2 p=P.xy+q*t; if(!inW(p)) break; Col c=col(cellOf(p)); if(c.hi>c.lo+.01 ? (z<c.lo || (z>c.hi && z<c.top)) : z<c.top-.06){ sh=.12; break; } } }
    acc+=alb*vec3(1.,.87,.62)*f.w*att*ndl*sh*(.06+.94*skyV); }
  return acc;
}
vec3 shade(vec3 alb, vec3 n, vec3 P, float sunV, float skyV, float cl, float spec){
  float ndl=max(dot(n,uSun),0.); float sv=sunV*(1.-cl);
  float sl=dot(uSkyC,vec3(.3,.5,.2)); vec3 skc=mix(mix(uSkyC,vec3(1.12,1.,.84)*sl,.8),uSkyC,smoothstep(.25,.8,skyV)); vec3 c=alb*(uSunC*ndl*sv + skc*(0.24+0.76*skyV)*(0.55+0.45*n.z) + uBnc*(0.25+0.75*skyV)*0.6 + vec3(0.012,0.012,0.016));
  if(spec>0.){ vec3 hv=normalize(uSun+vec3(0,0,1)); c+=uSunC*pow(max(dot(n,hv),0.),80.)*spec*sv; }
  if(gLamp>0.) c+=alb*uLampC*gLC*gLamp*(.35+.65*max(n.z,0.));
  if(uOp>0.) c+=alb*vec3(.80,.94,1.2)*uOp*(1.-smoothstep(.15,.5,skyV));
  c+=dynLights(P,n,alb); if(uFl[0].w>0.) c+=flareLight(P,n,alb,skyV);
  return c;
}
// luz de focos, linternas y fogonazos dentro del humo: no hay superficie, así que le da por todas partes, y un poco más cuando viene de frente
vec3 volLights(vec2 p, float a){ vec3 s=vec3(0.); for(int i=0;i<16;i++){ if(i>=uNL) break; vec4 lp=uLP[i]; vec2 d=lp.xy-p; float r=length(d); if(r>lp.w) continue; float att=pow(clamp(1.-r/lp.w,0.,1.),1.8)/(1.+r*r*.16), pw=uLC[i].a; if(pw<0.){ pw=-pw; att=pow(clamp(1.-r/lp.w,0.,1.),1.3)*.6; } vec4 sd=uLD[i]; if(sd.w>0.) att*=smoothstep(sd.w,sd.z,dot(normalize(-d+1e-4),sd.xy)); s+=uLC[i].rgb*pw*att*polar(i+1,lp.xy,lp.w,p,.1); } return s*.075*(.5+.5*a); }
// altura con las celdas mezcladas, para que la roca no salga a escalones
float topAt(vec2 p){ vec2 q=p*8.-.5, f=fract(q); ivec2 b=ivec2(floor(q)); return mix(mix(col(b).top,col(b+ivec2(1,0)).top,f.x),mix(col(b+ivec2(0,1)).top,col(b+ivec2(1,1)).top,f.x),f.y); }
// sombra de personajes y vehículos sobre algo que está a la altura h (un murete, un cajón, una roca). El rayo que llega ahí es el mismo que acabaría en
// el suelo un poco más allá, a uSd × h: se mira esa sombra y se queda solo si quien la hace llega más alto que h (verde). s0: la que caería a ras de suelo
float shOn(float h,float s0,float vis){ if(h<.12) return s0; if(uNight>.5) return s0*(1.-smoothstep(.25,.7,h)); vec4 s=texture(uShd,vUv+uSd*h/uCam.zw)*smoothstep(.2,.6,vis); float car=max(0.,s.a-max(max(s.r,s.b),s.g))*2.4; return min(1.,max(s.r*smoothstep(h-.03,h+.05,s.g*2.5),min(car,s0)*(1.-smoothstep(1.1,1.7,h)))); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
void main(){
  vec2 wp=uCam.xy+vUv*uCam.zw; float mpp=uCam.z/uRes.x;
  vec4 low=texture(uLow,vUv), act=texture(uAct,vUv), sh4=texture(uShd,vUv), high=texture(uHigh,vUv), fx=texture(uFx,vUv);
  // volumen y contacto de personajes y vehículos: con la silueta de alrededor se saca hacia dónde cae cada borde (la luz lo modela) y
  // cuánto tapa el cielo al suelo de al lado, que es lo que los separa del terreno
  vec2 aG=vec2(0.); float aO=0.; { vec2 r1=.055/uCam.zw, r2=.13/uCam.zw; for(int i=0;i<8;i++){ float an=float(i)*.7853982+.39; vec2 d=vec2(cos(an),sin(an)); aG+=d*smoothstep(.6,.97,texture(uAct,vUv+d*r1).a); if(uQ>0) aO+=smoothstep(.6,.97,texture(uAct,vUv+d*r2).a); } aG*=.125; aO=uQ>0 ? aO*.125 : min(1.,length(aG)*2.); }
  // lo que alcanza a ver el operador. La sombra de alguien a quien aún no ve se dibuja, pero solo en el trozo de suelo que tiene a la vista
  float vis = polar(0,uEye.xy,uEye.w,wp,0.28)*(1.-smoothstep(uEye.w*0.93,uEye.w,distance(wp,uEye.xy))); vis=max(vis,uAll); sh4*=smoothstep(.2,.6,vis);
  low=act+low*(1.-act.a); // los personajes van por encima de los objetos y no se oscurecen con su propia sombra
  // sombras que se mueven: quitan sol, no pintan negro. Donde ya no llega el sol no queda nada que quitar, y se funden con las del mapa
  float shS=min(1.,max(sh4.r,max(0.,sh4.a-max(max(sh4.r,sh4.b),sh4.g))*2.4)), shC=sh4.b;
  bool inside=inW(wp);
  ivec2 c=cellOf(wp); Col k=col(c); vec4 mt=texelFetch(uMat,WR(c),0);
  int gm=int(mt.r*255.+.5), gv=int(mt.g*255.+.5), bid=int(mt.b*255.+.5); float dust=mt.a;
  // celda ocupada por un objeto con dibujo propio: fuera de su silueta se ve el suelo, no un bloque
  bool propC=gv>=128; if(propC) gv-=128;
  AA=mpp;
  float outD = inside ? 0. : length(max(max(uWin.xy-wp, wp-uWin.zw),0.));
  if(!inside){ gm=0; bid=0; k.top=0.; k.lo=0.; k.hi=0.; k.sm=0; k.win=false; k.door=false; dust=0.;
    // más allá del borde sigue el mismo terreno (y la carretera): el límite del mapa no se ve como un corte
    vec4 me=texelFetch(uMat,WR(cellOf(clamp(wp+(vec2(vn(wp*2.3),vn(wp*2.3+17.))-.5)*.6,uWin.xy+.2,uWin.zw-.2))),0); int ge=int(me.r*255.+.5); float far=outD*.16+(fbm(wp*.7,3)-.5)*1.1; if((ge<=3 || (ge<=6 && far<.55)) && int(me.b*255.+.5)==0 && far<1.5){ gm=ge; gv=int(me.g*255.+.5)&127; dust=max(me.a,smoothstep(-.1,1.3,far)); } else { gm=0; gv=0; }
  }
  vec4 bl= bid>0 ? texelFetch(uBld,ivec2(bid,0),0) : vec4(0);
  float roofA=bl.r; int rtype=int(bl.g*255.+.5), rtint=int(bl.b*255.+.5);
  vec4 Lb=vec4(1.);
  if(inside){ vec2 lu=wp/(uGS*.125), o=vec2(.07)/(uGS*.125); Lb=texture(uLight,lu)*0.36+(texture(uLight,lu+vec2(o.x,o.y*0.3))+texture(uLight,lu+vec2(-o.x*0.3,o.y))+texture(uLight,lu-vec2(o.x,o.y*0.3))+texture(uLight,lu-vec2(-o.x*0.3,o.y)))*0.16; }
  float cl= uCloud>0. ? smoothstep(.42,.78,fbm(wp*0.016+vec2(uT*0.011,uT*0.005),4))*uCloud*0.6 : 0.;
  bool hasGap=k.hi>k.lo+0.01, floorGap=hasGap && k.lo<0.05;
  bool structTop= k.top>0.3 && k.sm>=1 && k.sm<=6 && !k.door && !floorGap && !k.win && !propC;
  float opCap=0.;
  // ---- superficie inferior (suelo, coronación de muros, ventanas)
  vec3 albL; float hL, rough=0.9, specL=0.; float zL;
  ivec2 cl1=c+ivec2(-1,0), cr1=c+ivec2(1,0), cu1=c+ivec2(0,-1), cd1=c+ivec2(0,1);
  vec3 nMac=vec3(0,0,1);
  if(k.win){
    float hl=surfH(cl1), hr=surfH(cr1), hu=surfH(cu1), hd=surfH(cd1);
    bool horiz = (hl>2. || hr>2.) || (col(cl1).win || col(cr1).win);
    vec2 f=fract(wp*8.); bool wl=col(cl1).win, wr=col(cr1).win, wu=col(cu1).win, wd=col(cd1).win;
    float across = horiz ? f.y : f.x; float along0 = horiz ? (wl?1.:f.x) : (wu?1.:f.y); float along1 = horiz ? (wr?1.:1.-f.x) : (wd?1.:1.-f.y);
    float frame = step(min(along0,along1),0.22) + step(abs(across-0.5),0.5)*step(0.42,abs(across-0.5));
    vec3 glass=mix(vec3(0.09,0.14,0.16),vec3(0.42,0.55,0.62),0.35+0.5*fbm(wp*vec2(3.,0.5),3));
    if(!k.glass){ float sh=step(fbm(wp*36.,3),0.32+0.35*(1.-min(along0,along1))); glass=mix(vec3(0.035,0.035,0.04),vec3(0.55,0.68,0.72),sh*0.7); }
    albL=mix(glass,vec3(0.24,0.22,0.2),clamp(frame,0.,1.)); hL=frame*0.6; zL=k.top; specL= k.glass ? 0.9*(1.-clamp(frame,0.,1.)) : 0.;
    nMac=vec3(0,0,1);
  } else if(structTop){
    wallTop(wp,k.sm,gv,albL,hL); zL=k.top; if(uOp>0. && bid>0){ opCap=1.; albL=mix(albL*.55,vec3(.20,.205,.215),.45); }
    nMac=bevel(wp,k.top,col(cl1).top,col(cr1).top,col(cu1).top,col(cd1).top);
    albL*=1.-0.35*(1.-nMac.z);
  } else {
    // campo abierto: el borde de la carretera y las manchas de tierra no siguen la cuadrícula
    if(inside && bid==0 && !propC && gm!=4 && softG(gm)){ vec2 wq=wp+(vec2(vn(wp*2.3),vn(wp*2.3+17.))-.5)*.62+(vec2(vn(wp*8.),vn(wp*8.+5.))-.5)*.24; ivec2 c3=cellOf(wq); vec4 m3=texelFetch(uMat,WR(c3),0); int g3=int(m3.r*255.+.5), v3=int(m3.g*255.+.5); if(inW(wq) && softG(g3) && v3<128 && int(m3.b*255.+.5)==0 && col(c3).top<0.1){ gm=g3; gv=v3; vec2 fq=wq*8.-.5, ff=fract(fq); ivec2 b0=ivec2(floor(fq)); dust=mix(mix(texelFetch(uMat,WR(b0),0).a,texelFetch(uMat,WR(b0+ivec2(1,0)),0).a,ff.x),mix(texelFetch(uMat,WR(b0+ivec2(0,1)),0).a,texelFetch(uMat,WR(b0+ivec2(1,1)),0).a,ff.x),ff.y); } }
    groundMat(wp,gm,gv,albL,hL,rough);
    // dentro de un edificio de operación: rodapié y sombra de rincón junto a los muros
    if(uOp>0. && bid>0 && !propC){ vec2 f8=fract(wp*8.); float dw=9.; for(int i=0;i<4;i++){ ivec2 dd=ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0); float w0= i==0?1.-f8.x:i==1?f8.x:i==2?1.-f8.y:f8.y; for(int q=1;q<=4;q++){ if(uQ<1 && q>1) break; Col o=col(c+dd*q); if(o.door) break; if(o.top>2.9 && !(o.hi>o.lo+.01 && o.lo<2.) && o.sm>0 && o.sm<=6){ dw=min(dw,(float(q-1)+w0)*.125); break; } } }
      if(dw<.5){ albL*=mix(.60,1.,smoothstep(.02,.48,dw)); bool rod= gm!=6 && gm!=14 && gm!=11 && gm!=19; if(rod){ float a=1.-smoothstep(.034,.034+mpp*.9,dw); vec3 rc= gm==8 ? vec3(.34,.22,.13) : gm==17 ? vec3(.62,.58,.52) : vec3(.58,.58,.56); albL=mix(albL,rc,a); albL*=1.-.45*(smoothstep(.030,.040,dw)-smoothstep(.040,.075,dw)); } } }
    if(dust>0.){ vec2 wd=vec2(wp.x*.857+wp.y*.515,wp.y*.857-wp.x*.515); float tr=fbm(vec2(wd.x*.35,wd.y*1.5),3), gr=vn(wp*37.)*.6+vn(wp*71.)*.4; float dm=clamp(dust*.62*(.55+.9*tr)+smoothstep(.56,.80,tr*.62+gr*.38+dust*.16)*dust*.75,0.,.92)*(.74+.26*gr); if(dm>.01){ vec3 sc=sandCol(wp)*(.88+.2*gr); albL=mix(albL,sc*.95,dm); hL=mix(hL,gr*.3,dm); } }
    zL= floorGap ? 0. : (hasGap ? k.lo : k.top);
    if(propC) zL=0.;
    if(gm==5) zL=0.15;
    if(gm==16) specL=0.5;
    // la roca toma el volumen de las alturas de alrededor
    if(gm==14 && k.top>0.25){ float a1=topAt(wp-vec2(.34,0.)), a2=topAt(wp+vec2(.34,0.)), a3=topAt(wp-vec2(0.,.34)), a4=topAt(wp+vec2(0.,.34)); nMac=normalize(vec3(clamp(a1-a2,-2.4,2.4),clamp(a3-a4,-2.4,2.4),1.7)); }
  }
  // calcos del mundo (marcas viales, sangre, impactos, casquillos)
  if(inside){ vec4 dc=texture(uDecal,wp/(uGS*.125)); if(dc.a>0.003) { albL=mix(albL,unpm(dc),dc.a); hL*=1.-dc.a*0.7; } }
  albL=toLin(albL);
  vec2 gm2=vec2(dFdx(hL),dFdy(hL))/max(mpp,1e-5)*0.0035; vec3 nL=normalize(vec3(-gm2+nMac.xy*1.5,1.)*vec3(1,1,1));
  if(!structTop) nL= (gm==14 && !k.win) ? normalize(vec3(nMac.xy*1.1-gm2,nMac.z)) : normalize(vec3(-gm2,1.));
  float lvl = (structTop || k.win) ? k.top : (hasGap ? (floorGap ? 0. : k.lo) : k.top);
  vec2 SL = inside ? litSm(wp, lvl, (structTop || k.win || !hasGap) ? Lb.rb : Lb.ga) : vec2(1.);
  float sunL=SL.x, skyL=SL.y;
  // el suelo bajo el borde de un objeto toma la luz de la celda libre más cercana (si no, el contorno escalonado
  // de la celda brillaría como la parte de arriba del objeto); el propio objeto sigue con la luz de su altura
  vec2 SG=SL;
  if(propC && inside){
    bool found=false;
    for(int r=1;r<=3;r++){ if(found) break;
      for(int q=0;q<8;q++){ ivec2 cc=c+D8[q]*r; Col kk=col(cc); bool hg=kk.hi>kk.lo+0.01, fg=hg && kk.lo<0.05; if(!(fg || (!hg && kk.top<0.2))) continue;
        vec2 wq=(vec2(cc)+0.5)*0.125; vec4 Lq=texture(uLight,wq/(uGS*.125)); SG=litAt(wq,0.,fg ? Lq.ga : Lq.rb); found=true; break; } }
  }
  { float hg=propC?0.:lvl, k1=1.-smoothstep(.1,.4,hg); SG.x*=(1.-shOn(hg,shS,vis))*(1.-.5*shC*k1); SG.y*=1.-.6*shC*k1; }
  float gL0=lampAt(wp, propC ? 0. : lvl); if(opCap>0.){ float m=0.; vec3 cc=gLC; for(int i=0;i<4;i++){ vec2 o=vec2(i==0?.24:i==1?-.24:0.,i==2?.24:i==3?-.24:0.); float v=lampAt(wp+o,0.); if(v>m){ m=v; cc=gLC; } } gLC=cc; gL0=m*.62; } gLamp=gL0*(1.-sh4.g*step(.5,uNight)*(1.-smoothstep(.25,.7,lvl)));
  vec3 PL=vec3(wp,zL+0.02);
  vec3 colL=shade(albL,nL,PL,SG.x,SG.y,cl,specL);
  // ---- capa baja (objetos, personajes, partículas): iluminada con la luz de esa celda
  gLamp=gL0*1.3;
  if(low.a>0.01){ if(propC) gLamp=max(gL0,lampAt(wp,k.top));
    // la parte del dibujo de un objeto que sobresale de sus celdas se ilumina como el objeto (no como el suelo de
    // debajo, que está a su sombra): así el borde no sale en escalera
    vec2 SO=vec2(sunL,skyL); float hO=propC?k.top:0.;
    if(!propC && inside){ bool f2=false;
      for(int r=1;r<=2;r++){ if(f2) break;
        for(int q=0;q<8;q++){ ivec2 cc=c+D8[q]*r; vec4 mq=texelFetch(uMat,WR(cc),0); if(int(mq.g*255.+.5)<128) continue; Col kk=col(cc); bool hg=kk.hi>kk.lo+0.01;
          vec2 wq=(vec2(cc)+0.5)*0.125; vec4 Lq=texture(uLight,wq/(uGS*.125)); hO=hg ? kk.lo : kk.top; SO=litAt(wq, hO, hg ? Lq.ga : Lq.rb); f2=true; break; } } }
    SO.x*=1.-shOn(hO,shS,vis)*(1.-act.a);
    vec3 a=toLin(unpm(low)); vec3 Pp=vec3(wp, max(zL,0.6)); float wa=act.a/max(low.a,.01); vec3 nA=normalize(vec3(-aG*2.3*wa,1.)); if(wa<.5) a*=.90+.20*fbm(wp*5.,3)-.10*step(.80,vn(wp*31.));
    vec3 cs=shade(a,nA,Pp,SO.x,max(SO.y,0.12),cl,0.)+a*uSkyC*.22*wa; colL=mix(colL,cs,low.a); }
  colL*=1.-.62*aO*(1.-act.a);
  // ---- humo: por encima de la gente y del suelo y por debajo de los techos. Dentro de una casa solo se ve el de donde se está mirando
  if(uVolK>0.){ vec2 vt=.8/vec2(textureSize(uVol,0)); vec4 vo=(texture(uVol,vUv+vt*vec2(1.,.35))+texture(uVol,vUv+vt*vec2(-.35,1.))+texture(uVol,vUv-vt*vec2(1.,.35))+texture(uVol,vUv-vt*vec2(-.35,1.)))*.25; if(vo.a>.004){ vec3 vq=vo.rgb/vo.a; float ti=vq.b; vec3 al=ti<.5?mix(vec3(.58,.59,.59),vec3(.55,.54,.43),ti*2.):mix(vec3(.55,.54,.43),vec3(.36,.30,.23),ti*2.-1.); vq.g=vq.g*vq.g*1.05; gLC=vec3(1.); float gl=inside?lampAt(wp,bid>0?k.lo:0.):0.; vec2 LL=hasGap?Lb.ga:Lb.rb; float sv=LL.x*(1.-cl), sk=max(LL.y,.06);
      float sm=dot(uSkyC,vec3(.3,.5,.2)); vec3 c=al*(uSunC*(.30+.55*max(uSun.z,0.))*sv*vq.r+mix(vec3(1.05,1.,.92)*sm,uSkyC,smoothstep(.2,.8,sk))*(.20+.85*sk)*vq.g+uBnc*.3*sk*vq.g+vec3(.012,.012,.016)); c+=al*uLampC*gLC*(gl/(1.+gl*.55))*(.10+.52*vq.g); if(uOp>0.) c+=al*vec3(.80,.94,1.2)*uOp*(1.-smoothstep(.15,.5,sk))*vq.g; c+=al*volLights(wp,vq.g); if(uFl[0].w>0.) c+=flareLight(vec3(wp,1.6),vec3(0.,0.,1.),al,sk)*(.5+.5*vq.g);
      float ve=smoothstep(.15,.6,vis); colL=mix(colL,c,vo.a*(bid>0?ve:max(ve,.7))*(uAll>.5?1.:mix(.26,1.,smoothstep(.5,2.7,distance(wp,uEye.xy))))); /* lo que se tiene al lado se distingue siempre */ } }
  // ---- niebla de visión (lo que el operador no puede ver queda oscuro y desaturado)
  
  float lum=dot(colL,vec3(0.3,0.59,0.11));
  colL=mix(mix(vec3(lum),colL,0.3)*uFogDark*vec3(0.9,0.96,1.1),colL,vis);
  vec3 outc=colL;
  // ---- techo: donde el operador ve de verdad el interior (por una ventana o una puerta abierta), el techo se aparta;
  // lo que no está en su línea de vista sigue tapado. Las paredes de fachada no cuentan (sesgo negativo)
  float seen=0.;
  if(uAll<.5 && roofA>0.003 && !(k.win||k.door) && !structTop){ float vin=polar(0,uEye.xy,uEye.w,wp,-0.3); seen=smoothstep(0.2,0.75,vin); roofA*=1.-seen; }
  // ---- techo
  if(roofA>0.003){
    vec3 ra; float rh, rs; roofMat(wp,rtype,rtint,ra,rh,rs); if(rtype==0){ float hb=h21(vec2(float(bid),3.)), hc2=h21(vec2(float(bid),9.)); ra*=mix(vec3(.74,.70,.64),vec3(1.0,.985,.955),hb); ra=mix(ra,ra*vec3(1.04,.90,.76),hc2*.7); ra*=.84+.24*fbm(wp*.5+float(bid)*7.,4); ra=mix(ra,ra*.72,smoothstep(.56,.74,fbm(wp*vec2(1.3,.5)+float(bid),4))*.55); float ed=1.; vec2 fe=fract(wp*8.); for(int i=0;i<4;i++){ ivec2 dd=ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0); float w0= i==0?1.-fe.x:i==1?fe.x:i==2?1.-fe.y:fe.y; for(int q=1;q<=4;q++) if(col(c+dd*q).top>k.top+.12){ ed=min(ed,mix(.62,1.,smoothstep(0.,.42,(float(q-1)+w0)*.125))); break; } } ra*=ed; }
    float hc=k.top; vec3 nr=bevel(wp,hc,roofH(cl1,bid),roofH(cr1,bid),roofH(cu1,bid),roofH(cd1,bid));
    vec2 g2=vec2(dFdx(rh),dFdy(rh))/max(mpp,1e-5)*0.003; nr=normalize(vec3(nr.xy*1.4-g2,1.));
    // huecos de fachada, para leerlos desde fuera. Ventana: alféizar de piedra, carpintería gastada y cristal oscuro que refleja el cielo, hundido en el
    // muro. Puerta: hoja vieja de tablas o de chapa pintada, umbral de piedra y un remate fino alrededor; abierta, el hueco en sombra
    { bool dr=k.door; float ld=9.; if(!k.win&&!dr){ vec2 fe=fract(wp*8.)*.125; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) if((x!=0||y!=0) && col(c+ivec2(x,y)).door){ vec2 q=vec2(x<0?fe.x:x>0?.125-fe.x:0., y<0?fe.y:y>0?.125-fe.y:0.); ld=min(ld,length(q)); } }
      bool lip=ld<.12;
      if(k.win||dr||lip){ int ext=0; for(int i=0;i<4;i++){ ivec2 d=ivec2(i==0?5:i==1?-5:0, i==2?5:i==3?-5:0); if(int(texelFetch(uMat,WR(c+d),0).b*255.+.5)==0) ext=1; }
        float hb=h21(vec2(float(bid),21.)), hg=h21(vec2(float(bid),33.)), aw=mpp*.8, gr=.84+.2*vn(wp*46.)+.12*fbm(wp*5.,3); vec3 stone=vec3(.66,.61,.52)*gr;
        if(ext==1 && lip){ float t=1.-smoothstep(.065,.065+aw,ld); ra=mix(ra*(1.-.34*(1.-smoothstep(.065,.12,ld))),stone*(1.-.22*smoothstep(.045,.065,ld)),t); rh*=1.-t; }
        else if(ext==1){ ivec4 n=ivec4(0); for(int q=0;q<4;q++){ ivec2 d=ivec2(q==0?-1:q==1?1:0, q==2?-1:q==3?1:0); for(int i=1;i<=24;i++){ Col w=col(c+d*i); if(!(dr?w.door:w.win)) break; n[q]=i; } }
          vec2 ff=fract(wp*8.); bool hz=n.x+n.y>=n.z+n.w; vec2 e0=vec2(float(n.x)+ff.x,float(n.z)+ff.y)*.125, e1=vec2(float(n.y)+1.-ff.x,float(n.w)+1.-ff.y)*.125; float a0= hz?e0.x:e0.y, a1= hz?e1.x:e1.y, b0= hz?e0.y:e0.x, b1= hz?e1.y:e1.x, LL=a0+a1, TT=b0+b1, en=min(a0,a1);
          bool far=int(texelFetch(uMat,WR(c+(hz?ivec2(0,n.w+3):ivec2(n.y+3,0))),0).b*255.+.5)==0; float o=(far?b1:b0)/max(TT,.01); // 0 en la cara de la calle, 1 en la de dentro
          #define BAND(a,b) (smoothstep((a)-aw/TT,(a)+aw/TT,o)*(1.-smoothstep((b)-aw/TT,(b)+aw/TT,o)))
          float deep=1.-.42*smoothstep(.16,.0,en)*smoothstep(.1,.5,o); // sombra de las jambas
          if(dr){ bool op=k.hi>k.lo+.1, me=k.sm==9; vec3 paint= hb<.3?vec3(.34,.42,.43):hb<.55?vec3(.40,.43,.35):hb<.8?vec3(.47,.37,.29):vec3(.44,.42,.38), wood=mix(vec3(.45,.34,.23),vec3(.36,.27,.19),hg);
            float st= me ? .48 : .125, sq=abs(fract(a0/st+.5)-.5)*st; vec3 lf=(me?paint:wood)*(.80+.3*vn(vec2(a0*(me?7.:26.),o*(me?9.:3.)+hb*40.)))*(.9+.16*vn(wp*52.)); lf*=1.-(me?.3:.42)*(1.-smoothstep(.006,.012+aw,sq)); if(me) lf=mix(lf,vec3(.40,.27,.18)*gr,smoothstep(.58,.78,fbm(wp*6.+hb*9.,3))*.55);
            vec3 inr=vec3(.055,.048,.040); ra=mix(stone*.96,op?inr:lf*.86,smoothstep(.20,.26,o)); if(!op){ ra=mix(ra,vec3(.10,.085,.07),smoothstep(.84,.90,o)); ra*=1.-.38*BAND(.22,.36); ra=mix(ra,vec3(.52,.47,.36),1.-smoothstep(.018,.018+aw,length(vec2(a1-.13,(o-.55)*TT)))); }
            else ra=mix(ra,inr*.5,smoothstep(.45,1.,o)); ra=mix(ra,stone*.82,1.-smoothstep(.05,.05+aw,en)); ra*=deep; rs=0.; }
          else { vec3 fc= hg<.4?vec3(.60,.56,.48):hg<.7?vec3(.38,.46,.45):vec3(.45,.35,.25); fc*=gr; float nn=max(1.,floor(LL/.7+.5)), mu=abs(fract(a0/LL*nn+.5)-.5)*LL/nn;
            float sky=fbm(vec2(a0*1.6+float(bid)*3.1,o*.7+a0*.5),3); vec3 gl=mix(vec3(.115,.150,.160),vec3(.40,.475,.50),smoothstep(.40,.72,sky)*.8); gl*=.72+.4*smoothstep(.34,.85,o); rs=0.;
            if(k.glass) rs=.10; else { float sh=step(.70,fbm(wp*30.,2)); gl=mix(vec3(.045,.042,.040),vec3(.42,.48,.49),sh*.7); }
            float pane=BAND(.38,.86), fr=max(max(1.-smoothstep(.030,.030+aw,en-.02),1.-smoothstep(.014,.014+aw,mu)),max(BAND(.33,.42),BAND(.82,.92))); ra=mix(vec3(.13,.115,.095),stone*1.06,BAND(-1.,.31)); ra=mix(ra,gl,pane*(1.-BAND(-1.,.35))); if(!k.glass) fr*=.85; ra=mix(ra,fc,fr*smoothstep(.29,.35,o)); ra*=1.-.4*BAND(.30,.38); ra*=deep; rs*=pane*(1.-fr); }
          rh=0.; nr=vec3(0,0,1); } } }
    ra*=1.-0.3*(1.-nr.z); ra=toLin(ra);
    gLamp=lampAt(wp,hc); vec3 cr=shade(ra,nr,vec3(wp,hc+0.02),Lb.r,Lb.b,cl,rs);
    cr=mix(cr*mix(uFogDark,1.,0.55),cr,max(vis,0.55));
    outc=mix(outc,cr,roofA);
  }
  // ---- capa alta (copas, toldos, cables, equipos de azotea)
  if(high.a>0.01){ vec3 a=toLin(unpm(high)); gLamp=max(gL0,inside?lampAt(wp,k.top):0.)*.8; vec3 ch=shade(a,vec3(0,0,1),vec3(wp,5.5),1.,0.9,cl,0.); ch=mix(ch*mix(uFogDark,1.,0.6),ch,max(vis,0.6)); outc=mix(outc,ch,high.a*(1.-seen)); }
  // ---- emisivos (fogonazos, trazadoras, fuego, chispas)
  outc+=toLin(fx.rgb)*2.2;
  if(!inside) outc*=mix(1.,0.45,smoothstep(0.,30.,outD)*(1.-uFar));
  if(uFlo.z>0.){ vec2 q=max(uFlo.xy-wp,wp-uFlo.zw); outc*=1.-smoothstep(-2.2,-.2,max(q.x,q.y)); } // solo la planta en la que se está
  outc*=uExpo;
  // visor nocturno: amplifica la luz que hay, pero solo hacia donde se mira; de reojo se sigue a oscuras
  if(uNV.x>0.){ vec2 dv=wp-uEye.xy; float dd=length(dv), cs=dot(dv/max(dd,.01),uNV.yz), cone=max(smoothstep(.18,.56,cs),smoothstep(6.,2.,dd)); float gn=mix(.16,uNV.w,cone), gl=dot(outc,vec3(.36,.5,.14))*gn; gn*=1.3/(1.+gl/.6); outc*=mix(1.,gn,uNV.x); }
  // polvo: un velo que corre con el viento y se cierra con la distancia
  float duK=uDust, stE=0., stB=0., n2s=0.;
  if(uSt.w>0.){ float al=dot(wp,vec2(-uSt.y,uSt.x)), n=fbm(vec2(al*.045,uT*.16+dot(wp,uSt.xy)*.02),3), n2=fbm(wp*.13-uSt.xy*uT*.9,3), dl=uSt.z-dot(wp,uSt.xy)+(n-.5)*34.+(n2-.5)*9.; float w=smoothstep(0.,20.,dl)*smoothstep(0.,220.,uStL-dl); duK=max(duK,uSt.w*w); stB=.26*w; outc*=1.-.42*uSt.w*w; n2s=n2; stE=uSt.w*smoothstep(-2.,7.,dl)*(1.-smoothstep(8.,26.,dl))*(.55+.8*n2); }
  if(duK>0.||stE>0.){ float q=uSt.w>0.?fbm(wp*.07-uSt.xy*uT*1.1,3):fbm(wp*.07+vec2(uT*.42,uT*.11),3), dd=distance(wp,uEye.xy)/max(uEye.w,1.); vec3 dc=mix(vec3(.60,.44,.27),vec3(.40,.245,.12),uSt.w>0.?clamp(max(stB*4.,stE*1.4),0.,1.):0.)*(uSunC*.22+uSkyC*.5)*uExpo*(uSt.w>0.?.72+.5*q:1.); outc=mix(outc,dc*(1.+.45*stE*n2s),clamp(max(duK*mix(.16+stB+(.72-stB)*smoothstep(.12,1.,dd*(1.+stB*2.6)),.34+stB*.6,uAll)*mix(.72+.62*q,.42+1.25*q,clamp(stB*4.,0.,1.)),stE*.86),0.,.94)); }
  outc=clamp(outc,0.,64.);
  outc=aces(outc);
  O=vec4(pow(outc,vec3(1./2.2)),1.);
}`;

// ---------------------------------------------------------------- brillo para bloom
export const BRIGHT_FS = HEAD + `
in vec2 vUv; out vec4 O; uniform sampler2D uSrc; uniform float uTh;
void main(){ vec3 c=texture(uSrc,vUv).rgb; float l=max(c.r,max(c.g,c.b)); O=vec4(c*smoothstep(uTh,1.,l)*1.4,1.); }`;

// ---------------------------------------------------------------- post-proceso final
export const POST_FS = HEAD + `
in vec2 vUv; out vec4 O;
uniform sampler2D uLit, uBloom; uniform vec4 uFX; uniform vec4 uFX2; uniform vec2 uRes; uniform float uT, uNight, uGrain, uNV; uniform vec3 uNVC[4]; uniform vec2 uNVN; uniform vec4 uHz; uniform float uHzK, uHzR;
void main(){
  vec2 uv=vUv;
  // el aire caliente sobre el cañón hace temblar lo que hay detrás
  if(uHzK>0.){ vec2 px=(uv-uHz.xy)*uRes, ba=(uHz.zw-uHz.xy)*uRes; float h=clamp(dot(px,ba)/max(dot(ba,ba),1e-4),0.,1.), d=length(px-ba*h)/uHzR, w=exp(-d*d)*uHzK; if(w>.01){ vec2 q=uv*uRes; uv+=w*vec2(sin(q.y*.13-uT*11.)+.6*sin(q.x*.09+q.y*.06+uT*7.3), .7*sin(q.x*.12-uT*9.1)+.5*sin(q.y*.1-uT*13.))*.85/uRes; } }
  vec2 dc=uv-.5; float r2=dot(dc,dc);
  float ca=(uFX.x*0.5+uFX.y*0.8+uFX2.x)*0.006;
  vec3 c; c.r=texture(uLit,uv+dc*ca).r; c.g=texture(uLit,uv).g; c.b=texture(uLit,uv-dc*ca).b;
  if(uFX2.y>0.){ vec3 bl=(texture(uLit,uv+vec2(0.003,0.)).rgb+texture(uLit,uv-vec2(0.003,0.)).rgb+texture(uLit,uv+vec2(0.,0.004)).rgb+texture(uLit,uv-vec2(0.,0.004)).rgb)*.25; c=mix(c,bl,uFX2.y*smoothstep(0.02,0.25,r2)); }
  c+=texture(uBloom,uv).rgb*0.45;
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,1.06-uFX.z*0.85-uFX.x*0.2);
  // con poca luz trabajan los bastones: no distinguen colores y todo tira a azul; el color vuelve donde hay una lámpara o una linterna
  if(uNight>0. && uNV<1.){ float dkl=(1.-smoothstep(.05,.34,l))*uNight*(1.-uNV); c=mix(c,l*vec3(.80,.94,1.16),dkl*.9); }
  vec3 sh=mix(vec3(0.95,1.0,1.05),vec3(0.88,0.96,1.14),uNight); vec3 hl=mix(vec3(1.03,1.0,0.955),vec3(1.0,0.99,0.97),uNight);
  c*=mix(sh,hl,smoothstep(.15,.8,l));
  c=mix(c,smoothstep(0.,1.,c),0.25);
  // imagen del visor: el color del fósforo elegido, halo en las luces, centelleo de los tubos y el borde redondo de las dos lentes
  if(uNV>0.){ vec3 hb=texture(uBloom,uv).rgb; float m=dot(c,vec3(.36,.5,.14))+dot(hb,vec3(.22)); vec2 q=dc*vec2(uRes.x/uRes.y,1.); float tl=min(length(q-vec2(.3,0.)),length(q+vec2(.3,0.))), n1=fract(sin(dot(floor(uv*uRes*.5)+fract(uT*7.3)*317.,vec2(12.9898,78.233)))*43758.5453), n2=fract(sin(dot(floor(uv*uRes*.5)+fract(uT*3.1)*911.,vec2(39.346,11.135)))*24634.6345);
    m=clamp(m,0.,1.4); tl*=uNVN.y; vec3 g=mix(uNVC[0],uNVC[1],pow(m,.92)); g=mix(g,uNVC[2],smoothstep(.78,1.25,m)); g+=uNVC[3]*uNVN.x*((n1-.5)*.085+step(.9985,n2)*.4*(1.-m)); g*=1.-.93*smoothstep(.56,.74,tl)-.18*smoothstep(.3,.56,tl); c=mix(c,g,uNV); }
  c*=clamp(1.-r2*(0.62+uFX.x*1.6+uFX.y*0.9),0.,1.);
  c=mix(c,c*vec3(1.35,0.62,0.58),uFX.w*clamp(r2*2.4,0.,1.)); c=mix(c,vec3(1.,.99,.96),clamp(uFX2.z*(1.35-r2*.35),0.,1.));
  float g=fract(sin(dot(uv*uRes+fract(uT)*91.7,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*uGrain;
  O=vec4(c,1.);
}`;
