// Fondo de la portada: una escena en tres dimensiones (hecha con tools/escena) a la que aquí se le da vida: la bruma pasa entre lo cercano y lo
// lejano, se mecen la hierba, la red de camuflaje y los abetos, tiemblan las lámparas, flota el polvo a contraluz y de vez en cuando cruzan
// un helicóptero o unos pájaros por detrás del horizonte. Al mover el ratón, lo cercano se desplaza más que lo lejano. Cada escena son tres
// imágenes: la foto, la luz de sus lámparas y un mapa (rojo, cuánta bruma hay; verde, lo cerca que está; azul, 1 el cielo y 0,5 la hierba).
// Solo dibuja con la portada a la vista y, con «Reducir animaciones», pinta una sola imagen. Sin WebGL 2 queda la foto quieta.
import { ui, onUi } from './kit.js';
import { store } from '../core/util.js';
export const img = (n) => (window.__img && window.__img[n]) || 'img/menu/' + n + '.webp';
// sol: dónde está en la imagen · hor: altura del horizonte · farol: lámpara que parpadea · vuela: qué cruza el cielo
const ESC = [{ k: 'desierto', sol: [0.27, 0.33], hor: 0.36, farol: [-9, -9], tono: [1, 0.72, 0.42], vuela: 'heli' }, { k: 'bosque', sol: [0.5, 0.3], hor: 0.45, farol: [0.565, 0.232], tono: [1, 0.86, 0.62], vuela: 'aves' }];
const VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', FS = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D uA,uL,uM;uniform vec2 uR,uC,uP,uS,uF;uniform float uT,uG,uK,uH;uniform vec3 uN;uniform vec4 uV;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
vec3 lin(vec3 c){return c*c*(c*.305+.695);}
void main(){
  vec2 f=gl_FragCoord.xy/uR;f.y=1.-f.y;vec2 a=vec2(1.7778,1.),s0=(f-.5)*uC+.5,s=s0;for(int i=0;i<3;i++)s=s0+uP*(texture(uM,s).g-.2);
  vec4 m=texture(uM,s);float sk=smoothstep(.72,.95,m.b);
  // viento: rachas que recorren la imagen de izquierda a derecha
  float r=ns(vec2(s.x*3.-uT*.55,uT*.13)),g=smoothstep(.62,.7,s.y)*smoothstep(.12,.42,m.b);vec2 d=vec2(sin(uT*2.1+s.x*61.+s.y*23.)*.6+r*1.6-.8,0.)*g*.0013;
  if(uK<.5){float w=smoothstep(.655,.74,s.x)*smoothstep(.47,.36,s.y);d+=w*vec2(sin(uT*.9+s.x*14.)*.0009,sin(uT*1.25+s.x*21.+s.y*9.)*.0021*(.4+r));}
  else{float w=smoothstep(.5,.0,s.y)*smoothstep(.1,.3,abs(s.x-.49));d+=w*vec2(sin(uT*.42+s.x*7.)*.0022+sin(uT*1.1+s.x*31.)*.0005,0.)*(.5+r);}
  vec3 c=lin(texture(uA,s+d).rgb),l=texture(uL,s+d).rgb;l*=l;
  // lámparas: un temblor casi imperceptible y, si hay farol, algún fallo de corriente
  float q=length((s-uF)*a),fa=step(.93,ns(vec2(uT*.31,3.)))*step(.45,ns(vec2(uT*17.,9.)));l*=1.+.05*(ns(vec2(uT*7.,s.x*3.))-.5);l*=1.-.62*fa*smoothstep(.42,.05,q)*step(-1.,uF.x);
  vec3 hz=lin(textureLod(uA,vec2(mix(s.x,uS.x,.25),uH-.015),5.5).rgb);
  if(sk>.01){float n=fb(vec2(s.x*2.6-uT*.006,s.y*8.-uT*.002)),n2=fb(vec2(s.x*5.-uT*.011+4.,s.y*19.));c*=mix(1.,.80+.34*n+.16*n2,sk*smoothstep(uH,uH-.2,s.y+.04));}
  // lo que cruza el cielo pasa por detrás de las montañas, la torre y los árboles
  if(uV.z>0.&&sk>.01){vec2 v=(s-uV.xy)*a/uV.z;v.x*=uV.w;float k=0.;
    if(uK<.5){k=smoothstep(1.,.86,length(v*vec2(1.,2.3)-vec2(.1,0.)))+smoothstep(.13,.07,seg(v,vec2(-.6,-.1),vec2(-2.3,-.22)))+smoothstep(.13,.06,seg(v,vec2(-2.25,-.2),vec2(-2.5,-.72)))+smoothstep(.09,.03,abs(length(v-vec2(-2.45,-.62))-.34*step(.3,fract(uT*9.))))*.5+smoothstep(.12,.05,seg(v,vec2(.1,-.4),vec2(.1,-.66)))+smoothstep(.07,.02,seg(v,vec2(.1-2.5*abs(cos(uT*21.)),-.68),vec2(.1+2.5*abs(cos(uT*21.)),-.70)))*.8+smoothstep(.07,.02,seg(v,vec2(-.4,.62),vec2(.9,.62)))*.0;c=mix(c,hz*.16,clamp(k,0.,1.)*sk*.9);c+=vec3(1.,.08,.03)*sk*step(.86,fract(uT*.9))*exp(-dot(v-vec2(-.2,.45),v-vec2(-.2,.45))*18.)*2.5;}
    else for(int i=0;i<7;i++){float j=float(i);vec2 b=v-vec2(j*2.3-6.+sin(uT*.6+j*2.)*.5,sin(j*4.1)*2.3+cos(uT*.5+j)*.4);float al=sin(uT*(6.5+j*.35)+j*2.4)*step(.25,fract(uT*.21+j*.37));k=smoothstep(.17,.06,abs(b.y+al*.55*abs(b.x)-abs(b.x)*.12))*smoothstep(.95,.6,abs(b.x));c=mix(c,hz*.08,k*sk*.85);}}
  c+=l;
  // bruma en dos capas a distinta velocidad: cuanto más lejos, más se nota
  float n=fb(vec2(s.x*2.4-uT*.018,s.y*6.5))*.6+fb(vec2(s.x*5.2-uT*.041+7.,s.y*13.+uT*.004))*.4,bk=mix(.55,1.05,uK)*smoothstep(.10,.62,m.r)*(1.-sk)*smoothstep(uH-.22,uH+.05,s.y);c=mix(c,hz*mix(.85,.62,uK),clamp((n-.42)*1.7*bk,0.,.5));
  // arena que corre a ras de suelo, a rachas
  if(uK<.5){float z=1./max(.05,s.y-uH),e=fb(vec2(s.x*2.2*z*.35-uT*(.5+.4*z*.1),z*3.1))*ns(vec2(s.x*1.3-uT*.22,uT*.07));c=mix(c,hz*.9,smoothstep(.27,.55,e)*.30*smoothstep(uH+.2,uH+.36,s.y)*(1.-.9*smoothstep(.72,.86,m.g)));}
  // sol entre la bruma
  vec2 u=(s-uS)*a;float R=length(u);vec2 D=u/max(R,1e-3);float ry=ns(D*3.2+vec2(uT*.03,4.))*ns(D*7.5+vec2(9.,uT*.045));c+=uN*ry*smoothstep(.02,.34,R)*exp(-R*2.3)*mix(.17,.24,uK)*(1.-.75*sk);
  // polvo suspendido
  for(int i=0;i<3;i++){float j=float(i),z=9.+j*7.;vec2 p=(s+uP*(.9-j*.3))*a*z+vec2(-uT*(.16+j*.05),uT*(.05-j*.02)+sin(uT*.2+j)*.2),I=floor(p),v=fract(p)-.5;float k=h1(I+j*37.);if(k>.55){vec2 e=vec2(sin(uT*.5+k*40.),cos(uT*.4+k*70.))*.28;float t=.5+.5*sin(uT*(.6+k)+k*90.);c+=uN*smoothstep(.055-.01*j,.0,length(v-e))*t*(.04+.55*exp(-R*2.4))*mix(.55,.7,uK);}}
  float vi=length((f-.5)*vec2(1.05,1.));c*=1.-.28*smoothstep(.45,.88,vi);c=sqrt(max(c,0.));c+=(h1(gl_FragCoord.xy+fract(uT)*91.)-.5)*.022;o=vec4(c*uG,1.);
}`;
const R = (a, b) => a + Math.random() * (b - a), still = () => ui.mov || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const pic = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = () => no(new Error('no se ha podido cargar la imagen ' + n)); i.src = img(n); });
export class Backdrop {
  // on(): ¿se ve la portada? Cada vez que se abre el juego toca una escena distinta; el botón de la portada las cambia
  constructor(cv, on) {
    this.cv = cv; this.on = on; this.t = R(0, 200); this.mx = this.my = this.sx = this.sy = 0; this.fade = 0; this.goal = 1; this.nV = this.t + R(7, 14); this.k = (store.get('uiEsc', 1) + 1) % ESC.length; store.set('uiEsc', this.k); const g = (this.g = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' })); if (!g) { this.dead = true; this.flat(); return; }
    const sh = (t, s) => { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw new Error('fondo: ' + g.getShaderInfoLog(q)); return q; }; try { const P = (this.P = g.createProgram()); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error('fondo: ' + g.getProgramInfoLog(P)); g.useProgram(P); } catch (e) { console.error(e); this.dead = true; this.flat(); return; }
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(this.P, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0); this.u = {}; for (const k of ['uA', 'uL', 'uM', 'uR', 'uC', 'uP', 'uS', 'uF', 'uT', 'uG', 'uK', 'uH', 'uN', 'uV']) this.u[k] = g.getUniformLocation(this.P, k);
    this.tex = [0, 1, 2].map((i) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, i ? g.LINEAR : g.LINEAR_MIPMAP_LINEAR); return t; });
    addEventListener('pointermove', (e) => { this.mx = e.clientX / innerWidth - 0.5; this.my = e.clientY / innerHeight - 0.5; }, { passive: true }); cv.addEventListener('webglcontextlost', () => { this.lost = true; this.flat(); }); onUi(() => this.wake()); document.addEventListener('visibilitychange', () => this.wake()); this.load();
  }
  // sin WebGL 2: la foto de la escena, quieta
  flat() { const d = this.cv.parentNode; if (!d || this.gone) return; this.cv.style.display = 'none'; d.style.setProperty('--foto', `url("${img(ESC[this.k].k)}")`); d.classList.add('foto'); }
  async load() {
    const k = this.k, E = ESC[k]; let L; try { L = await Promise.all([pic(E.k), pic(E.k + '-luces'), pic(E.k + '-mapa')]); } catch (e) { console.error(e); return; } if (this.lost || this.gone || k !== this.k) return; const g = this.g;
    L.forEach((i, n) => { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, this.tex[n]); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, i); if (!n) g.generateMipmap(g.TEXTURE_2D); }); this.E = E; this.v = null; this.goal = 1; this.wake();
  }
  // la otra escena: se apaga la que hay, se cambia y se enciende
  next() { this.k = (this.k + 1) % ESC.length; store.set('uiEsc', this.k); if (this.dead || this.lost) { this.flat(); return; } if (still() || !this.E || !this.raf) { this.load(); return; } this.goal = 0; clearTimeout(this.tn); this.tn = setTimeout(() => this.load(), 380); }
  wake() { if (this.dead || this.lost || this.gone || !this.E) return; if (still()) { this.fade = 1; this.frame(0); return; } if (!this.raf && !this.frozen) { this.last = 0; this.raf = requestAnimationFrame((t) => this.tick(t)); } else if (this.frozen) this.frame(0); }
  tick(ts) { this.raf = 0; if (this.lost || still()) return; if (!this.on() || document.hidden) return; this.raf = requestAnimationFrame((t) => this.tick(t)); if (ts - this.last < 14 || !this.ready(ts)) return; if (this.frozen) { cancelAnimationFrame(this.raf); this.raf = 0; return; } const dt = this.last ? Math.min(0.1, (ts - this.last) / 1000) : 0.016; this.last = ts; this.frame(dt); this.sync = this.g.fenceSync(this.g.SYNC_GPU_COMMANDS_COMPLETE, 0); this.sent = ts; this.g.flush(); }
  frame(dt) {
    const g = this.g, u = this.u, E = this.E, cv = this.cv, k = Math.min(1.25, devicePixelRatio || 1) * (innerWidth > 2000 ? 0.75 : 1) * (this.res || 1), W = Math.max(2, Math.round(cv.clientWidth * k)), H = Math.max(2, Math.round(cv.clientHeight * k)); if (W < 8) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    this.t += dt; this.fade += Math.max(-dt * 3, Math.min(dt * 1.5, this.goal - this.fade)); const t = this.t, e = Math.min(1, dt * 2.4); this.sx += (this.mx - this.sx) * e; this.sy += (this.my - this.sy) * e; if (!this.v && t > this.nV) { const s = Math.random() < 0.5 ? 1 : -1; this.v = { s, x: s > 0 ? -0.1 : 1.1, y: R(0.1, E.hor - 0.12), z: E.vuela === 'heli' ? R(0.007, 0.011) : R(0.006, 0.009), v: E.vuela === 'heli' ? R(0.028, 0.04) : R(0.02, 0.03) }; } const v = this.v; if (v) { v.x += v.s * v.v * dt; if (v.x < -0.15 || v.x > 1.15) { this.v = null; this.nV = t + R(18, 40); } }
    // llena la pantalla sin deformar la imagen y deja un margen para el movimiento; en vertical se queda con la parte de las figuras
    const A = W / H / (16 / 9), z = 0.955, cx = Math.min(1, A) * z, cy = Math.min(1, 1 / A) * z, px = (this.sx + 0.32 * Math.sin(t * 0.11)) * 0.015, py = (this.sy + 0.2 * Math.sin(t * 0.083 + 1)) * 0.012;
    g.viewport(0, 0, W, H); g.uniform1i(u.uA, 0); g.uniform1i(u.uL, 1); g.uniform1i(u.uM, 2); g.uniform2f(u.uR, W, H); g.uniform2f(u.uC, cx, cy); g.uniform2f(u.uP, px, py); g.uniform2f(u.uS, E.sol[0], E.sol[1]); g.uniform2f(u.uF, E.farol[0], E.farol[1]); g.uniform1f(u.uT, t); const f = Math.max(0, Math.min(1, this.fade)); g.uniform1f(u.uG, f * f * (3 - 2 * f)); g.uniform1f(u.uK, ESC.indexOf(E)); g.uniform1f(u.uH, E.hor); g.uniform3f(u.uN, ...E.tono); g.uniform4f(u.uV, v ? v.x : 0, v ? v.y + 0.006 * Math.sin(t * 0.5) : 0, v ? v.z : 0, v ? v.s : 1); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  // ¿ha terminado la gráfica el fotograma anterior? Si no, no se le manda otro: con una gráfica floja se amontonarían, y al entrar en la partida
  // el juego se quedaría parado hasta acabarlos. Si va siempre tarde, se dibuja más pequeño y, si ni así, se queda quieto
  ready(ts) {
    const g = this.g; if (!this.sync) return true; const s = g.clientWaitSync(this.sync, 0, 0); if (s === g.TIMEOUT_EXPIRED) return false; g.deleteSync(this.sync); this.sync = null; const ms = ts - this.sent; this.slow = (this.slow || 0) + (ms > 70 ? 1 : -0.5); if (this.slow < 0) this.slow = 0; if (this.slow > 6 && this.fade > 0.99) { this.slow = 0; if ((this.res = (this.res || 1) * 0.6) < 0.3) this.frozen = true; } return true;
  }
  // al salir a la partida solo se para. Soltar ahora las texturas obliga a esperar a que la gráfica acabe todo lo que tiene en cola, también lo de la
  // partida que se está preparando; se sueltan bastante después, con la gráfica ya libre. Al volver a la portada se cargan otra vez
  drop() { this.gone = true; if (this.dead || this.lost) return; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; clearTimeout(this.ft); this.ft = setTimeout(() => { const g = this.g; this.tex.forEach((t, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array(3)); }); this.E = null; }, 60000); }
  back() { if (!this.gone) return; this.gone = false; clearTimeout(this.ft); if (this.dead || this.lost) return; this.sync = null; this.fade = 0; if (this.E) this.wake(); else this.load(); }
}
