// La escena del camino: lo que va de la base al barrio, visto desde arriba como el resto del juego. Va dentro del vehículo el equipo de verdad, con
// su ropa y sus armas, y cada jugador mira hacia donde apunta. El terreno que pasa por debajo es un desierto calculado en la gráfica. Encima solo hay
// dos líneas: dónde y qué, y lo que se dice por radio. Se salta manteniendo Espacio (en red, cuando lo piden todos).
import { rigFor } from './dogRig.js';
import { Rig, GUNS } from './rig.js';
import { Heli, pose, gunLook } from './heliView.js';
import { art } from './heliArt.js';
import { stage } from './portrait.js';
import { VehicleView } from './vehicles.js';
import { drawDShK } from './views.js';
import { bodyShadow } from './shade.js';
import { Vehicle } from '../sim/vehicle.js';
import { VehicleGun } from '../sim/turret.js';
import { makeKit } from '../sim/kit.js';
import { clamp, angDiff } from '../core/util.js';
const PX = window.PIXI, S = Math.sin, C = Math.cos, $ = (id) => document.getElementById(id), ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const VS = `#version 300 es
precision highp float;in vec2 aVertexPosition;uniform mat3 projectionMatrix;uniform mat3 translationMatrix;out vec2 vP;
void main(){vP=aVertexPosition;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.)).xy,0.,1.);}`;
// uC: por dónde va la cámara (m) · uM: metros por píxel · uA: rumbo · uK: cuánto se aleja el suelo · uRoad: hay pista · uHz: calima · uSun: hacia dónde caen las sombras
const FS = `#version 300 es
precision highp float;in vec2 vP;out vec4 o;uniform vec2 uC,uR,uSun;uniform float uM,uA,uK,uRoad,uHz,uT,uCl;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
// tapias con una casa dentro, sueltas por el campo
vec3 yard(vec2 w,vec3 c,vec2 sun){vec2 g=floor(w/72.),k=h2(g+3.);float ct=(g.y+.5)*72.;if(k.x>.42||(uRoad>.5&&abs(ct)<40.))return c;vec2 p=w-(g+.5)*72.-(k-.5)*22.;float a=k.y*3.;p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;vec2 s=mat2(cos(a),sin(a),-sin(a),cos(a))*sun;vec2 B=vec2(11.+k.x*9.,9.+k.y*5.),hp=vec2(B.x-5.,-B.y+4.2);
  float wl=abs(box(p,B))-.22,ws=abs(box(p-s*1.6,B))-.22,hs=box(p-hp-s*2.6,vec2(4.4,3.6)),ho=box(p-hp,vec2(4.4,3.6));float in_=box(p,B);c=mix(c,c*vec3(.93,.9,.86),smoothstep(.3,-.3,in_));
  c*=1.-.5*max(smoothstep(.15,-.15,ws),smoothstep(.2,-.2,hs));c=mix(c,vec3(.74,.63,.47)*(.92+.16*ns(p*3.)),smoothstep(.06,-.06,wl));vec3 rf=vec3(.70,.60,.46)*(.86+.22*fb(p*1.3));rf=mix(rf,rf*.6,smoothstep(.18,.0,abs(ho+.16)));return mix(c,rf,smoothstep(.06,-.06,ho));}
void main(){
  vec2 q=(vP-.5*uR)*uM;float cs=cos(uA),sn=sin(uA);vec2 w=(uC+vec2(cs*q.x+sn*q.y,-sn*q.x+cs*q.y))*uK,sun=vec2(cs*uSun.x+sn*uSun.y,-sn*uSun.x+cs*uSun.y);
  float big=fb(w*.017),n=fb(w*.21),n1=fb((w+sun*.5)*.21),rp=ns(vec2(dot(w,vec2(.86,.5))*1.7+n*2.,dot(w,vec2(-.5,.86))*.25));
  vec3 c=mix(vec3(.735,.63,.465),vec3(.64,.54,.40),smoothstep(.35,.66,big));c=mix(c,vec3(.55,.475,.375),smoothstep(.55,.72,fb(w*.05+9.))*.75);c*=1.+(n-n1)*1.7;c*=.95+.09*rp;c*=.955+.09*ns(w*13.);
  c=yard(w,c,sun);
  if(uRoad>.5){float y=w.y+ (ns(vec2(w.x*.02,3.))-.5)*3.,e=3.3+.6*ns(vec2(w.x*.35,sign(y))),r=smoothstep(e+.5,e-.5,abs(y));vec3 p=vec3(.665,.555,.415)*(.93+.14*fb(w*vec2(.5,2.)));for(int i=-1;i<2;i+=2)p*=1.-.16*smoothstep(.42,.12,abs(abs(y-float(i)*.0)-.92-.1*ns(vec2(w.x*.3,float(i)))));p*=1.-.07*smoothstep(.1,.0,abs(fract(w.x*2.2+.2*sin(y*9.))-.5)-.32)*smoothstep(.45,.15,abs(abs(y)-.92));c=mix(c,p,r*.9);c*=1.+.12*smoothstep(.5,.0,abs(abs(y)-e-.2))*(n-.3);}
  // matas y piedras con su sombra
  for(int L=0;L<2;L++){float z=L==0?3.7:1.55;vec2 g=floor(w/z);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 k=g+vec2(i,j),r=h2(k+float(L)*31.);float ok=h1(k*1.7+float(L)*7.);if(ok>(L==0?.3:.2)*(.5+big))continue;vec2 p=(k+.15+.7*r)*z;if(uRoad>.5&&abs(p.y)<4.6)continue;vec2 d=w-p;float R=L==0?.3+.45*r.x:.06+.12*r.y;
    float sh=length(d-sun*R*.9)/R;c*=1.-.42*smoothstep(1.15,.55,sh);if(L==0){float a=atan(d.y,d.x),ed=R*(.8+.28*sin(a*5.+r.x*9.)+.16*sin(a*11.+r.y*20.)),m=smoothstep(ed,ed*.72,length(d));vec3 v=mix(vec3(.30,.31,.19),vec3(.47,.44,.28),r.y)*(.62+.75*ns(d*9.+r*20.));v*=1.-.35*dot(normalize(d+1e-4),normalize(sun))*smoothstep(0.,R,length(d));c=mix(c,v,m);}else c=mix(c,vec3(.55,.49,.41)*(1.-.35*dot(d,normalize(sun))/R),smoothstep(R,R*.75,length(d)));}}
  c*=1.-.3*smoothstep(.5,.72,fb(w*.009+uT*.012));
  float cl=smoothstep(.52,.86,fb(q*.045+uC*.11*uCl+vec2(uT*.05,0.)))*uCl;c=mix(c,vec3(.80,.74,.64),uHz);c=mix(c,vec3(.93,.90,.84),cl*.55);
  o=vec4(c,1.);}`;
const hull = (I) => { I = I.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && X(o[o.length - 2], o[o.length - 1], p) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return half(I).concat(half(I.slice().reverse())).flat(); };
const DUSK = [1.09, 0, 0, 0, 0.014, 0, 1.0, 0, 0, 0.008, 0, 0, 0.84, 0, 0.002, 0, 0, 0, 1, 0], NIGHT = [0.20, 0.07, 0.03, 0, 0.004, 0.05, 0.25, 0.07, 0, 0.008, 0.05, 0.11, 0.33, 0, 0.022, 0, 0, 0, 1, 0];
const green = (c, k) => [0.42 * c[0] * k, 1.05 * c[0] * k, 0.16 * c[0] * k, 0, c[0] * 0.05, 0.42 * c[1] * k, 1.05 * c[1] * k, 0.16 * c[1] * k, 0, c[1] * 0.05, 0.42 * c[2] * k, 1.05 * c[2] * k, 0.16 * c[2] * k, 0, c[2] * 0.05, 0, 0, 0, 1, 0];
export class Approach {
  // o: { title, place, lines: [frase, frase], nv: color del visor }
  constructor(g, o) {
    this.g = g; this.o = o; this.A = g.arr; this.k = g.arr.k; this.t = 0; this.x = 0; this.look = 0; this.hold = 0; this.P = []; const R = (this.R = g.renderer.R); this.root = new PX.Container(); this.all = new PX.Container(); this.root.addChild(this.all); this.geo = new PX.Geometry().addAttribute('aVertexPosition', new PX.Buffer(new Float32Array(8)), 2).addIndex([0, 1, 2, 0, 2, 3]); this.sh = PX.Shader.from(VS, FS, { uC: [0, 0], uR: [1, 1], uSun: [0.6, -0.4], uM: 0.03, uA: 0, uK: 1, uRoad: this.k === 'hum' || this.k === 'pie' ? 1 : 0, uHz: 0, uT: 0, uCl: 0 }); this.ground = new PX.Mesh(this.geo, this.sh); this.all.addChild(this.ground);
    this.cam = new PX.Container(); this.all.addChild(this.cam); this.under = new PX.Container(); this.cast = new PX.Graphics(); this.cam.addChild(this.under, this.cast); this.cast.filters = [new PX.BlurFilter(g.night ? 12 : 3, 4)]; this.cm = new PX.ColorMatrixFilter(); this.all.filters = [this.cm]; this.h = this.A.e.dir; this.dusts = new PX.Container(); this[this.k + '0'](); this.dom();
  }
  // ---------------------------------------------------------------- lo que se lee
  dom() { const o = this.o, e = $('arr'); e.hidden = false; e.classList.remove('land'); $('arrT').textContent = o.title; $('arrP').textContent = o.place; $('arrS').textContent = ''; $('arrK').hidden = false; $('arrCut').style.opacity = 1; const S0 = this.A.S; this.lines = { helo: [[2.6, 6.2, 'Mando', o.lines[0]], [6.3, 9, 'Mando', o.lines[1]], [S0 - 5.4, S0 - 2.2, 'Piloto', '¡Treinta segundos! ¡Atentos a las puertas!']], hum: [[2.6, 5.8, 'Mando', o.lines[0]], [5.9, 8.3, 'Mando', o.lines[1]], [S0 - 5, S0 - 1.6, 'Conductor', 'Un minuto. Comprobad las armas.']], par: [[1.6, 4.9, 'Mando', o.lines[0]], [S0 - 7.4, S0 - 4.4, 'Jefe de salto', '¡En pie! ¡Enganchad!'], [S0 - 2.6, S0, 'Jefe de salto', '¡Luz verde! ¡Fuera, fuera!']], pie: [[2.4, 6, 'Mando', o.lines[0]], [6.1, 9.4, 'Mando', o.lines[1]]] }[this.k]; }
  // ---------------------------------------------------------------- cada fotograma. Devuelve true si tapa la partida
  render(dt, inp) {
    const g = this.g, A = this.A, w = innerWidth, h = innerHeight, me = g.player.a; this.t += dt; const t = A.t, cut = $('arrCut');
    if (!A.scene) { if (!this.off) { this.off = 1; this.outT = 0; $('arr').classList.add('land'); this.tx = null; $('arrT').parentNode.style.opacity = 0; $('arrK').hidden = true; this.root.visible = false; } this.outT += dt; { const r = me.ride, x = r && this.k === 'par' ? `${Math.max(0, Math.round(r.z))} m${this.outT < 9 ? '. Dirige la caída con W A S D' : ''}` : ''; if (x !== this.tx) { this.tx = x; $('arrS').textContent = x; } } cut.style.opacity = clamp(1 - (this.outT - 0.12) / 0.7, 0, 1); return false; }
    cut.style.opacity = Math.max(1 - ease((t - 0.25) / 1.3), ease((t - A.S + 0.62) / 0.55)); const L = this.lines.find((q) => t >= q[0] && t < q[1]), tx = L ? L[3] : ''; if (tx !== this.tx) { this.tx = tx; const e = $('arrS'); e.textContent = ''; if (L) { const b = document.createElement('b'); b.textContent = L[2]; e.append(b, L[3]); } }
    $('arrT').parentNode.style.opacity = ease((t - 0.7) / 0.9) * (1 - ease((t - A.S + 3.2) / 1));
    // Espacio, mantenido
    const on = inp.held('Space') || inp.held('Enter') || inp.touchSkip; this.hold = clamp(this.hold + (on ? dt : -dt * 2) / 0.55, 0, 1); if (this.hold >= 1 && !this.asked) { this.asked = 1; A.skip(me); } const n = g.net ? g.humans.filter((q) => q.alive && !q.gone).length : 1; $('arrK').style.setProperty('--k', this.asked ? 1 : this.hold); $('arrK').lastChild.textContent = this.asked && n > 1 ? `Esperando a los demás (${Math.max(1, A.asks || A.skips.size)} de ${n})` : 'Saltar'; 
    // hacia dónde mira cada uno, en ejes del vehículo
    A.look = Math.atan2(inp.sy - h / 2, inp.sx - w / 2); const night = g.night, nv = me.nvg && this.o.nv; this.cm.matrix = nv ? green(this.o.nv, 0.56) : night ? NIGHT : DUSK;
    const V = this[this.k](dt, t), ppm = V.ppm, u = this.sh.uniforms, q = this.geo.getBuffer('aVertexPosition'); if (this.gw !== w || this.gh !== h) { this.gw = w; this.gh = h; q.data.set([0, 0, w, 0, w, h, 0, h]); q.update(); } u.uR = [w, h]; u.uM = 1 / (ppm * (V.gk || 1)); u.uA = this.h; u.uC = [this.x + (V.cx || 0), V.cy || 0]; u.uT = t; u.uHz = V.hz || 0; u.uK = V.K || 1; u.uCl = V.cl || 0; const sd = g.sunShadow || [0.5, -0.2], m = Math.hypot(...sd) || 1; this.sun = [sd[0] / m, sd[1] / m]; u.uSun = this.sun;
    const sk = V.shake || 0; this.cam.position.set(w / 2 + (Math.random() - 0.5) * sk * ppm, h / 2 + (Math.random() - 0.5) * sk * ppm); this.cam.rotation = this.h; this.cam.scale.set(ppm); this.cam.pivot.set(V.px || 0, V.py || 0); this.drift(dt, V.v || 0); this.R.render(this.root, { clear: true }); return true;
  }
  // píxeles por metro para que quepan L metros a lo largo del rumbo
  fit(L) { const w = innerWidth, h = innerHeight * 0.82, c = Math.abs(C(this.h)), s = Math.abs(S(this.h)); return Math.min(w / (L * c + 0.01), h / (L * s + 0.01), h / 8); }
  // sombra en ejes de la escena (el lienzo está girado con el rumbo)
  loc(k) { const [x, y] = this.sun || [0.6, -0.4], c = C(this.h), s = S(this.h); return [(c * x + s * y) * k, (-s * x + c * y) * k]; }
  lk(a) { const h = this.h; return (p, base) => (p.isPlayer ? this.A.look - h : p.human ? p.aim - h : base + 0.35 * S(this.t * 0.45 + p.id * 1.7)); }
  // polvo suelto: se queda atrás con el suelo
  puff(x, y, o) { const T = this.g.fx.T.puff, s = new PX.Sprite(T[(Math.random() * 3) | 0]); s.anchor.set(0.5); s.tint = o.c ?? 0xe8d6b4; s.rotation = Math.random() * 6.3; this.dusts.addChild(s); this.P.push({ s, x, y, vy: o.vy || 0, vx: o.vx || 0, t: 0, T: o.T || 1.6, a: o.a || 0.3, s0: o.s0 || 0.5, s1: o.s1 || 3 }); if (this.P.length > 260) this.P.shift().s.destroy(); }
  drift(dt, v) { this.P = this.P.filter((p) => { p.t += dt; const u = p.t / p.T; if (u >= 1) { p.s.destroy(); return false; } p.x += (p.vx - v) * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.2; p.vy *= 1 - dt * 0.9; const z = p.s0 + (p.s1 - p.s0) * Math.sqrt(u); p.s.position.set(p.x, p.y); p.s.scale.set(z / 128); p.s.alpha = p.a * (1 - u) * Math.min(1, u * 9); return true; }); }
  // ---------------------------------------------------------------- Black Hawk: dos en formación, muy bajos
  helo0() { this.a = new Heli(this.A.L, 5); this.b = new Heli([], 9); this.b.root.scale.set(0.97); this.cam.addChild(this.b.root, this.a.root); this.v = 46; this.shs = [this.a, this.b].map((q) => { const c = new PX.Container(), s = new PX.Sprite(art.cast(1)), r = new PX.Sprite(art.castRotor()); s.anchor.set(12.9 / 21, 0.5); r.anchor.set(0.5); s.scale.set(18.4 / s.texture.width); r.scale.set(15 / r.texture.width); s.tint = r.tint = 0x1a120a; s.alpha = 0.5; r.alpha = 0.6; c.addChild(s, r); this.under.addChild(c); return { q, c, r }; }); }
  helo(dt, t) {
    // se llevan a mano: van y vienen a los lados, y cada vez que tuercen se inclinan primero; el segundo copia al primero con algo de retraso
    const S0 = this.A.S, near = ease((t - 1.5) / (S0 - 6)), end = ease((t - S0 + 4.6) / 3.4), fly = (H, u, x0, y0, w, e, rolE) => { const f = 0.46, Y = (k) => 1.5 * S(k * f) + 0.5 * S(k * 1.07 + 1), dt1 = 0.05, y = Y(u), vy = (Y(u + dt1) - Y(u - dt1)) / (2 * dt1), ay = (Y(u + dt1) - 2 * y + Y(u - dt1)) / (dt1 * dt1); H.root.position.set(x0 + 0.5 * S(u * 0.37) + 0.06 * S(u * 7.3), y0 + y * w); H.root.rotation = vy * w * 0.055 + rolE * 0.16; H.root.scale.set(1 + 0.022 * S(u * 0.71) + 0.004 * S(u * 6.1)); H.tilt(-0.1 + 0.03 * S(u * 0.5) + e * 0.24, ay * w * 0.42 + rolE * 0.3 + 0.012 * S(u * 5.2)); return y * w; };
    this.x += this.v * (1 - 0.3 * end) * dt; const y = fly(this.a, t, 0, 0, 1, end, 0), e2 = ease((t - S0 + 5) / 4); fly(this.b, t - 0.9, -11.5 - 9 * e2, -14.6 - 16 * e2 * e2, 1.15, 0, -e2); this.a.update(dt, true, this.lk()); this.b.update(dt, false); this.a.rot.alpha = this.a.disc.alpha = 0.62;
    const [sx, sy] = this.loc(8.5 - 2 * end); for (const { q, c, r } of this.shs) { c.position.set(q.root.x + sx, q.root.y + sy); c.rotation = q.root.rotation; r.rotation = q.t * 27; }
    this.g.audio.air?.set('rotor', 0.6, 3400, 0, 1); const p0 = Math.min(this.fit(42), innerHeight / 25), p1 = this.fit(22), ppm = p0 + (p1 - p0) * near; return { ppm, gk: 0.62, px: -4.4 * (1 - near) + 0.5 * S(t * 0.2), py: y * 0.6 - 6.4 * (1 - near), cx: 0, shake: 0.006 };
  }
  // ---------------------------------------------------------------- Humvee: tres vehículos en fila por una pista
  hum0() {
    const g = this.g, Q = (this.Q = stage(g)); this.cam.addChild(this.dusts, Q.root); const col = [[this.A.car.def.id, 0, 0], ['humvee_gun', 10.6, 0.5], ['humvee_armor', -11, -0.4]]; Q.f.player = { a: this.g.player.a }; Q.f.viewer = null; Q.R.actorShadow.filters = null; Q.R.lowShadow.filters = [new PX.BlurFilter(g.night ? 10 : 3, 3)]; /* de noche, sin bordes */
    this.cars = col.map(([type, x, y], i) => { const v = new Vehicle(Q.f, { type, x: 0, y: 0, h: 0, color: 1, id: 40 + i }); v.guns = v.def.guns.map((_, k) => { const M = new VehicleGun(Q.f, v, k); return M; }); const w = new VehicleView(Q.f, v, drawDShK), men = []; const who = i ? v.def.seats.map((s, k) => (k === 0 || s.gun !== undefined || (k === 1) ? { kit: makeKit('operator', 31 * i + k, null), gun: 'm4' } : null)) : this.A.car.seats.map((a, k) => (a ? { a, kit: a.kit, gun: gunLook(a) } : k === 0 ? { kit: makeKit('operator', 12, null), gun: 'm4' } : null)); who.forEach((p, k) => { if (!p) return; const R = new Rig(p.kit, p.gun), s = v.def.seats[k]; Q.R.lowActors.addChild(R.root); R.root.zIndex = s.gun !== undefined ? 28 : s.open ? 24 : 12; men.push({ R, s, a: p.a || null, k }); }); const ao = new PX.Sprite(g.fx.T.soft); ao.anchor.set(0.5); ao.tint = 0x1a120a; ao.alpha = 0.75; ao.width = v.def.L * 1.55; ao.height = v.def.W * 1.75; this.under.addChild(ao); if (!i) v.seats = this.A.car.seats.slice(); v.engine = 1; v.rpm = 1700; v.gear = 3; return { v, w, men, x, y, i, ao }; }); this.v = 14;
  }
  hum(dt, t) {
    const S0 = this.A.S, br = ease((t - S0 + 2) / 2), v = 15 - 5 * br, G0 = this.cast.clear(); this.x += v * dt; for (const c of this.cars) {
      const V = c.v, x = c.x + S(t * 0.37 + c.i * 2) * (c.i ? 1.1 : 0.15), y = c.y + S(t * 0.6 + c.i * 1.9) * 0.28, h = C(t * 0.6 + c.i * 1.9) * 0.012, b = S(this.x * 1.3 + c.i) * 0.5 + S(this.x * 2.9) * 0.5; V.px = V.x = x; V.py = V.y = y; V.h = V.ph = h; V.vx = v; V.vy = 0; V.lean = b * 0.016; V.st = S(t * 0.6 + c.i) * 0.03; for (const M of V.guns) { M.sync(true); M.aim = M.aim0 = M.aim1 = c.i === 1 ? 0.5 * S(t * 0.35) : Math.PI + 0.4 * S(t * 0.3); } c.w.repT = 9; c.w.render(dt, 1); c.w.sh.visible = false; c.ao.position.set(x, y); c.ao.rotation = h; { const L = V.def.L / 2, W = V.def.W / 2, H = V.def.H * 0.8, [a, b2] = this.loc(H * Math.min(1.7, Math.hypot(...(this.g.sunShadow || [0.5, -0.2])))), Q = [[-L, -W], [L, -W], [L, W], [-L, W]].flatMap(([p, q]) => [[x + p, y + q], [x + p * 0.86 + a, y + q * 0.86 + b2]]); G0.beginFill(0x1a120a, 0.42).drawPolygon(hull(Q)).endFill(); } if (c.i === 0) c.w.roof.alpha = 0.2;
      for (const m of c.men) { const s = m.s, G = s.gun !== undefined ? V.guns[s.gun] : null, dir = G ? G.aim : s.dir, l = m.a ? this.lk()(m.a, dir) : dir + 0.4 * S(t * 0.5 + m.k * 2 + c.i), gx = G ? G.o.x - C(dir) * G.seatD : s.x, gy = G ? G.o.y - S(dir) * G.seatD : s.y, j = b * 0.012; pose(m.R, x + gx, y + gy + j, h + dir, dt, { crouch: !G, stow: !G, look: G ? 0 : clamp(angDiff(l, dir), -1.25, 1.25), nvg: m.a ? m.a.nvg : this.g.night ? 1 : 0, mountHands: G ? G.hands() : null }); }
      this.dA = (this.dA || 0) + dt * 13; while (this.dA > 1) { this.dA--; const q = this.cars[(Math.random() * 3) | 0], D = q.v.def; this.puff(q.v.x - D.L * 0.42, q.v.y + (Math.random() < 0.5 ? -1 : 1) * D.W * 0.4, { vx: v * 0.35, vy: (Math.random() - 0.5) * 1.6, a: 0.42, s0: 0.8, s1: 5, T: 2.4 }); } }
    this.g.audio.air?.set('prop', 0.0, 200); this.eng(0.5, v); const p0 = this.fit(35), p1 = this.fit(15.5), near = ease((t - 1.8) / (S0 - 7)); return { ppm: p0 + (p1 - p0) * near, px: 0.4 * near, py: 0, v, shake: 0.004 + 0.004 * Math.abs(S(this.x * 1.3)) };
  }
  // el motor de verdad: el mismo sintetizador que en la partida, con el vehículo parado fuera del mapa
  eng(g, v) { const c = this.A.car; if (c) { c.engine = 1; c.rpm = 900 + v * 90; } }
  // ---------------------------------------------------------------- transporte: dos filas de pie, luz roja, luz verde y por la rampa
  par0() { this.pl = new PX.Sprite(art.plane()); this.pl.anchor.set(0.5); this.pl.scale.set(36 / this.pl.texture.width); this.cam.addChild(this.pl); this.men = this.A.L.map((a, i) => { const R = rigFor(a, () => new Rig(a.kit, gunLook(a))), b = new PX.Container(); b.addChild(R.root); this.cam.addChild(b); const s = i % 2 ? 1 : -1; return { a, R, b, i, s, sx: -3.4 + (i >> 1) * 1.15, sy: s * 1.3, lx: -5.2 + (i >> 1) * 1.25, ly: s * 0.55, x: 0, y: 0, z: 1 }; }); this.jm = new Rig(makeKit('operator', 77, null), 'm4'); this.cam.addChild(this.jm.root); this.lamps = [-1.62, 1.62].map((y) => [3.6, 0.42].map((w, i) => { const s = new PX.Sprite(this.g.fx.T[i ? 'drop' : 'soft']); s.anchor.set(0.5); s.width = s.height = w; s.position.set(-7.45, y); s.blendMode = PX.BLEND_MODES.ADD; s.alpha = i ? 1 : 0.42; this.cam.addChild(s); return s; })).flat(); this.fans = [5.05, 10.15, -5.05, -10.15].map((y) => { const s = new PX.Sprite(art.prop()); s.anchor.set(0.5); s.scale.set(4.3 / s.texture.height); s.position.set(7.35, y); this.cam.addChild(s); return s; }); }
  par(dt, t) {
    const S0 = this.A.S, up = S0 - 7, go = S0 - 2.4, green = t >= S0 - 2.6; this.x += 26 * dt; const me = this.g.player.a; let P = null;
    for (const m of this.men) { const st = ease((t - up - m.i * 0.08) / 1.1), tj = go + m.i * 0.24, run = t - tj; let x = m.sx + (m.lx - m.sx) * st, y = m.sy + (m.ly - m.sy) * st, dir = st < 0.5 ? -m.s * 1.57 : Math.PI, vx = 0, z = 1, al = 1; if (run > 0) { x = m.lx - 3.6 * run - 0.6 * run * run; vx = -3.6; y = m.ly * (1 - ease(run / 1.2) * 0.5); if (x < -9.9) { if (!m.f) this.under.addChild(m.b); /* cae por debajo de la cola */ const f = (m.f = (m.f || 0) + dt); x = -9.9 - 7 * f - 9 * f * f; z = Math.max(0.3, 1 - f * 0.55); al = clamp(1.25 - f * 1.1, 0, 1); vx = 0; } } const sway = S(t * 1.7 + m.i) * 0.025; m.x = x; m.y = y + sway; if (m.a === me) P = m; const l = this.lk()(m.a, dir); pose(m.R, 0, 0, dir, dt, { crouch: st < 0.4, vx, look: clamp(angDiff(l, dir), -1.1, 1.1), nvg: m.a.nvg, act: null }); m.b.position.set(m.x, m.y); m.b.scale.set(z); m.b.alpha = al; }
    pose(this.jm, -7.0, 1.28, t > up ? -1.9 : 0.4, dt, { stow: true, look: 0.4 * S(t) }); for (const s of this.lamps) s.tint = green ? 0x46ff5a : t > up ? 0xff2a1a : 0x2a0805;
    for (const f of this.fans) f.alpha = 0.65 + 0.35 * Math.random(); this.g.audio.air?.set('prop', 0.55, 2600 + 5000 * ease((t - up) / 1.5), 0, 1); if (green) this.g.audio.air?.set('wind', 0.5 * ease((t - S0 + 2.6) / 1.5), 4000);
    const f = P ? ease((t - go + 0.6) / 1.2) : 0; const p0 = this.fit(30), p1 = this.fit(17); return { ppm: (p0 + (p1 - p0) * ease((t - 1) / (up - 1))) * (1 + 0.15 * f), gk: 0.5, K: 5, hz: 0.24, cl: 1, px: -2.5 - 1.5 * ease(t / up) + (Math.max(-14, P ? P.x : -8) + 3.4) * f * 0.8, py: (P ? P.y : 0) * f * 0.5, shake: 0.008 };
  }
  // ---------------------------------------------------------------- a pie: en dos filas, junto a la pista
  pie0() { this.cam.addChild(this.dusts); this.shd = new PX.Container(); this.shd.filters = [new PX.BlurFilter(2, 2), new PX.AlphaFilter(0.44)]; /* todo junto: las piernas y el arma no se oscurecen entre sí */ this.cam.addChild(this.shd); this.men = this.A.L.map((a, i) => { const R = rigFor(a, () => new Rig(a.kit, gunLook(a))); this.cam.addChild(R.root); this.shd.addChild(R.shadow); R.shadow.tint = 0; const s = i % 2 ? 1 : -1; return { a, R, i, x: 3.4 - i * 2.1, y: s * (2.9 + (i % 3) * 0.3), s, st: 0 }; }); }
  pie(dt, t) {
    const v = 1.75, S0 = this.A.S; this.x += v * dt; const sd = this.loc(Math.min(0.9, Math.hypot(...(this.g.sunShadow || [0.5, -0.2])))); for (const m of this.men) { const l = this.lk()(m.a, 0), w = clamp(angDiff(l, 0), -1.2, 1.2), x = m.x + 0.25 * S(t * 0.4 + m.i * 2.3), y = m.y + 0.12 * S(t * 0.55 + m.i); pose(m.R, x, y, w * 0.45 + 0.1 * m.s * S(t * 0.5 + m.i), dt, { stow: false, vx: v, vy: 0, look: w * 0.6, nvg: m.a.nvg, low: true }); m.R.shadow.position.set(x, y); bodyShadow(m.R.shadow, m.R, sd, 1, GUNS[gunLook(m.a)] || null); m.st += dt * v; if (m.st > 0.78) { m.st = 0; this.puff(x - 0.2, y, { a: 0.16, s0: 0.2, s1: 0.8, T: 0.9 }); if (m.i < 4) this.g.audio.step?.(this.g.player.a.x + m.x * 0.6, this.g.player.a.y + m.y * 0.5, 1, 0.5, false); } }
    const p1 = Math.min(this.fit(14), innerHeight * 0.82 / 9.8), p0 = Math.min(this.fit(22), p1 * 0.72); return { ppm: p0 + (p1 - p0) * ease(t / S0), px: -0.8, py: 0, v, shake: 0 };
  }
  destroy() { if (this.dead) return; this.dead = 1; for (const c of this.cars || []) c.w.destroy(); this.root.destroy({ children: true }); this.ground = null; $('arr').hidden = true; if (this.A.car && this.A.scene === false) { /* el vehículo de verdad sigue */ } }
}
