// Fondo de la portada: el terreno de la próxima partida visto desde un dron que lo sobrevuela despacio. Pasan sombras de nubes y polvo,
// convoyes con las luces puestas por sus carreteras, un helicóptero y, a lo lejos, algún impacto con su humo. Solo dibuja con la portada a
// la vista (en las demás pantallas se queda quieto) y, con «Reducir animaciones», pinta una sola imagen. Sin WebGL 2 devuelve false.
import { ui, onUi } from './kit.js';
const N = 10, F = 3, VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', FS = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D uM;uniform vec2 uR,uC,uS,uW;uniform float uV,uA,uT,uK,uI,uG;uniform vec4 uL[${N}],uF[${F}],uH;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
void main(){
  vec2 q=(gl_FragCoord.xy-.5*uR)/uR.y;q.y=-q.y;float cs=cos(uA),sn=sin(uA);vec2 w=uC+mat2(cs,sn,-sn,cs)*q*uV,uv=w/uS;float px=uV/uR.y*uK;
  vec3 c=texture(uM,uv).rgb;float e=uV/900.,k=70./uV;
  // relieve: el del propio mapa y, más fino, ondas de arena, para que de cerca no se vea borroso
  float l=dot(c,vec3(.33)),lx=dot(texture(uM,(w+vec2(e*2.,-e*2.))/uS).rgb,vec3(.33));float n0=fb(w*k),n1=fb((w+vec2(e,-e)*1.6)*k),g=ns(vec2(dot(w,vec2(.8,.6)),dot(w,vec2(-.6,.8))*4.)*k*3.);
  c=pow(c,vec3(.8))*1.75;c*=1.+(n0-n1)*2.4+(l-lx)*1.3;c*=.9+.2*g;c+=(n0-.5)*.05;
  // la luz va del atardecer a la noche clara y vuelve
  float nt=uI;c=mix(c*vec3(1.22,1.02,.78),c*vec3(.55,.68,.86),nt);
  vec2 win=vec2(.83,.55)*uT;float cl=smoothstep(.47,.7,fb(w*2.3/uV+win*.012));c*=1.-.5*cl*(1.-.45*nt);
  for(int i=0;i<${F};i++){vec4 f=uF[i];if(f.w<=0.)continue;vec2 v=(w-f.xy)/px;float t=f.z,r=length(v);c+=vec3(1.,.72,.38)*f.w*exp(-t*7.)*(1.6*exp(-r*r/60.)+.55*exp(-r/38.));vec2 d=v-win.yx*0.-vec2(10.,-5.)*t*.35;float R=7.+13.*sqrt(t)*f.w,s=smoothstep(R,R*.25,length(d)+(fb(d*.09+t*.12)-.5)*R*1.1)*exp(-t*.13)*smoothstep(0.,.25,t);c*=1.-.35*smoothstep(R*1.1,R*.3,length(d-vec2(R*.9,-R*.6)))*exp(-t*.13);c=mix(c,mix(vec3(.34,.29,.24),vec3(.13,.14,.16),nt),s*.78);}
  for(int i=0;i<${N};i++){vec4 L=uL[i];if(L.w<=0.)continue;vec2 v=(w-L.xy)/px;float r=length(v);if(r>150.)continue;vec2 d=vec2(cos(L.z),sin(L.z));float a=dot(v,d),b=abs(dot(v,vec2(-d.y,d.x)));
    float du=smoothstep(0.,-6.,a)*exp(a/46.)*exp(-pow(b/(2.5-a*.1),2.));c=mix(c,mix(vec3(.62,.52,.39),vec3(.2,.21,.23),nt),du*.42*L.w*(.6+.6*ns(v*.16+uT)));
    c*=1.-.75*L.w*smoothstep(4.6,3.,max(abs(a)*.62,b*1.25));float fr=a-2.;c+=vec3(1.,.86,.6)*L.w*(.35+.9*nt)*step(0.,fr)*exp(-fr/30.)*smoothstep(fr*.42+2.4,fr*.12,b)*.75;c+=vec3(1.,.9,.7)*L.w*(.5+.6*nt)*exp(-dot(v-d*3.2,v-d*3.2)/3.);c+=vec3(.9,.12,.05)*L.w*(.25+.4*nt)*exp(-dot(v+d*4.,v+d*4.)/2.4);}
  if(uH.w>0.){vec2 d=vec2(cos(uH.z),sin(uH.z)),sd=vec2(-d.y,d.x);for(int j=0;j<2;j++){vec2 v=(w-uH.xy)/px+(j==0?vec2(-34.,24.):vec2(0.));vec2 b=vec2(dot(v,d),dot(v,sd));float m=smoothstep(4.6,3.2,length(b*vec2(.42,1.)))+smoothstep(1.3,.5,seg(b,vec2(-6.,0.),vec2(-25.,0.)))+smoothstep(1.3,.5,seg(b,vec2(-25.,-4.),vec2(-25.,4.)));float ro=0.;for(int z=0;z<2;z++){float an=uT*23.+float(z)*1.5708;vec2 u=vec2(cos(an),sin(an))*21.;ro+=smoothstep(1.5,.4,seg(b,-u,u));}ro=max(ro*.75,.13*smoothstep(22.,20.,length(b)));m=clamp(max(m,ro),0.,1.);c=j==0?c*(1.-.5*m*uH.w*(1.-.5*nt)):mix(c,vec3(.055,.06,.055),m*uH.w);}}
  // polvo entre el dron y el suelo: va más deprisa que el terreno
  vec2 dp=q*1.7+uC/uV*1.5;float du=fb(vec2(dot(dp,vec2(.83,.55)),dot(dp,vec2(-.55,.83))*2.6)*1.6-vec2(uT*.055,0.));c=mix(c,mix(vec3(.72,.58,.41),vec3(.24,.27,.32),nt),smoothstep(.5,.86,du)*.34);
  vec2 ed=smoothstep(vec2(-.03),vec2(.05),uv)*smoothstep(vec2(1.03),vec2(.95),uv);c*=mix(.25,1.,ed.x*ed.y);float r=length(q*vec2(.62,1.));c*=1.-.5*smoothstep(.4,1.05,r);c+=(h1(gl_FragCoord.xy+fract(uT)*91.)-.5)*.035;o=vec4(c*uG,1.);
}`;
const R = (a, b) => a + Math.random() * (b - a), still = () => ui.mov || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
export class Backdrop {
  // on(): ¿se ve la portada? · land(): { T } con las carreteras, si el mapa las tiene
  constructor(cv, on, land) {
    this.cv = cv; this.on = on; this.land = land; this.t = R(0, 60); this.mx = this.my = this.sx = this.sy = 0; this.cars = []; this.fl = []; this.heli = null; this.nF = 4; this.nH = 9; this.nC = 0; this.fade = 0; const g = (this.g = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' })); if (!g) { this.dead = true; return; }
    const sh = (t, s) => { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw new Error('fondo: ' + g.getShaderInfoLog(q)); return q; }; try { const P = (this.P = g.createProgram()); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error('fondo: ' + g.getProgramInfoLog(P)); g.useProgram(P); } catch (e) { console.error(e); this.dead = true; return; }
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(this.P, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(this.P, 'p'), 2, g.FLOAT, false, 0, 0); this.u = {}; for (const k of ['uM', 'uR', 'uC', 'uS', 'uW', 'uV', 'uA', 'uT', 'uK', 'uI', 'uG', 'uL', 'uF', 'uH']) this.u[k] = g.getUniformLocation(this.P, k);
    this.tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.tex); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    addEventListener('pointermove', (e) => { this.mx = e.clientX / innerWidth - 0.5; this.my = e.clientY / innerHeight - 0.5; }, { passive: true }); cv.addEventListener('webglcontextlost', () => { this.lost = true; }); onUi(() => this.wake()); document.addEventListener('visibilitychange', () => this.wake());
  }
  // terreno nuevo. B: { c: lienzo, w, h en metros }
  set(B) {
    if (this.dead || this.lost || !B) return; if (this.B !== B) { this.B = B; const g = this.g, max = g.getParameter(g.MAX_TEXTURE_SIZE); let c = B.c; if (Math.max(c.width, c.height) > max) { const k = max / Math.max(c.width, c.height), d = document.createElement('canvas'); d.width = c.width * k; d.height = c.height * k; d.getContext('2d').drawImage(c, 0, 0, d.width, d.height); c = d; } g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D);
      this.V = B.w > 4000 ? 3000 : B.w > 600 ? 270 : Math.min(B.h * 0.8, 105); this.cars = []; this.fl = []; this.heli = null; this.fade = 0; this.nC = 0; } this.wake();
  }
  wake() { if (this.dead || this.lost || !this.B) return; if (still()) { this.fade = 1; this.frame(0); return; } if (!this.raf && !this.frozen) { this.last = 0; this.raf = requestAnimationFrame((t) => this.tick(t)); } }
  tick(ts) { this.raf = 0; if (this.lost || still()) return; if (!this.on() || document.hidden) return; this.raf = requestAnimationFrame((t) => this.tick(t)); if (ts - this.last < 30 || !this.ready(ts)) return; if (this.frozen) { cancelAnimationFrame(this.raf); this.raf = 0; return; } const dt = this.last ? Math.min(0.1, (ts - this.last) / 1000) : 0.033; this.last = ts; this.frame(dt); this.sync = this.g.fenceSync(this.g.SYNC_GPU_COMMANDS_COMPLETE, 0); this.sent = ts; this.g.flush(); }
  // convoy: una ruta de verdad por la red de carreteras, entre dos sitios al azar, que pase por lo que se ve
  convoy(cx, cy) {
    const T = this.land(); this.nC = this.t + R(5, 12); if (!T || !T.route || this.cars.length > 1) return; const S = (T.secs || T.sites || []).map((q) => [q.x ?? (q.r[0] + q.r[2]) / 2, q.y ?? (q.r[1] + q.r[3]) / 2]); if (S.length < 2) return;
    for (let k = 0; k < 6; k++) { const a = S[(Math.random() * S.length) | 0], b = S[(Math.random() * S.length) | 0]; if (a === b) continue; let L = null; try { L = T.route(a[0], a[1], b[0], b[1], 'wheels'); } catch (e) { /* sin camino */ } if (!L || L.length < 3) continue; let i0 = -1; for (let i = 0; i < L.length; i++) if (Math.hypot(L[i][0] - cx, L[i][1] - cy) < this.V * 0.62) { i0 = i; break; } if (i0 < 0) continue; const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); this.cars.push({ L, D, s: Math.max(0, D[Math.max(0, i0 - 2)] - this.V * 0.1), n: 2 + ((Math.random() * 3) | 0), v: this.V * 0.026, a: 0 }); return; }
  }
  at(q, s) { if (s < 0 || s > q.D[q.D.length - 1]) return null; let i = 1; while (i < q.D.length - 1 && q.D[i] < s) i++; const k = (s - q.D[i - 1]) / (q.D[i] - q.D[i - 1] || 1), a = q.L[i - 1], b = q.L[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
  // por dónde vuela: de pueblo en pueblo por una curva suave, o un vaivén sobre el barrio. Lo que mira cae a la derecha del menú
  path(t, rx, ry) {
    const B = this.B; if (this.pB !== B) { this.pB = B; const T = this.land(), S = T && (T.secs || T.sites); this.way = null; if (S && S.length > 4 && B.w > 600) { const P = S.filter((q) => T.secs || q.kind !== 'obs').map((q) => [(q.r[0] + q.r[2]) / 2, (q.r[1] + q.r[3]) / 2]); if (P.length > 3) { let c = P.splice((Math.random() * P.length) | 0, 1)[0]; const W = [c]; while (P.length && W.length < 14) { P.sort((a, b) => Math.hypot(a[0] - c[0], a[1] - c[1]) - Math.hypot(b[0] - c[0], b[1] - c[1])); c = P.splice(0, 1)[0]; W.push(c); } this.way = W; this.way0 = t; } } }
    const W = this.way; if (!W) return [B.w / 2 + rx * 0.72 * Math.sin(t * 0.0068 + 0.7), B.h / 2 + ry * 0.72 * Math.sin(t * 0.0091 + 2.1)]; const s = (t - this.way0) / 38 + 0.02, i = Math.floor(s), u = s - i, n = W.length, g = (k) => W[((k % n) + n) % n], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), cr = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u), cl = (v, m, M) => Math.max(m, Math.min(M, v)); return [cl(cr(0) - this.V * 0.22, this.V * 0.8, B.w - this.V * 0.8), cl(cr(1), this.V * 0.45, B.h - this.V * 0.45)];
  }
  frame(dt) {
    const g = this.g, u = this.u, B = this.B, cv = this.cv, k = Math.min(1.25, devicePixelRatio || 1) * (innerWidth > 2000 ? 0.75 : 1) * (this.res || 1), W = Math.max(2, Math.round(cv.clientWidth * k)), H = Math.max(2, Math.round(cv.clientHeight * k)); if (W < 8) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    this.t += dt; this.fade = Math.min(1, this.fade + dt * 1.4); const t = this.t, V = this.V * (1 + 0.1 * Math.sin(t * 0.021)), rx = Math.max(0, B.w / 2 - V * 0.8), ry = Math.max(0, B.h / 2 - V * 0.45); this.sx += (this.mx - this.sx) * Math.min(1, dt * 2.2); this.sy += (this.my - this.sy) * Math.min(1, dt * 2.2);
    const [fx, fy] = this.path(t, rx, ry), cx = fx + this.sx * V * 0.05, cy = fy + this.sy * V * 0.05, A = -0.19 + 0.07 * Math.sin(t * 0.013), night = 0.5 - 0.5 * Math.cos(t * 0.045), out = (x, y, m) => Math.hypot(x - cx, y - cy) > V * m;
    if (t > this.nC) this.convoy(cx, cy); const L = new Float32Array(N * 4); let n = 0; for (const q of this.cars) { q.s += q.v * dt; q.a = Math.min(1, q.a + dt); let any = false; for (let i = 0; i < q.n; i++) { const p = this.at(q, q.s - i * V * 0.034); if (!p) { any = any || q.s - i * V * 0.034 < 0; continue; } if (!out(p[0], p[1], 1.25)) any = true; const o = q.h && q.h[i] !== undefined ? q.h[i] : p[2], d = Math.atan2(Math.sin(p[2] - o), Math.cos(p[2] - o)), a = o + d * Math.min(1, dt * 5); (q.h = q.h || [])[i] = a; if (n < N) { L.set([p[0], p[1], a, q.a], n * 4); n++; } } q.seen = q.seen || any; if (!any) q.off = (q.off || 0) + dt; } this.cars = this.cars.filter((q) => !(q.off > 4));
    if (t > this.nF) { this.nF = t + R(6, 17); const m = 1 + ((Math.random() * 3) | 0), a = R(0, 6.28), d = R(0.2, 0.62) * V, x = cx + Math.cos(a) * d * 1.3 + V * 0.15, y = cy + Math.sin(a) * d * 0.7; for (let i = 0; i < m; i++) this.fl.push({ x: x + R(-1, 1) * V * 0.06, y: y + R(-1, 1) * V * 0.06, t: -i * R(0.5, 1.1), s: R(0.55, 1) }); if (this.fl.length > F) this.fl.splice(0, this.fl.length - F); }
    const Q = new Float32Array(F * 4); this.fl.forEach((f, i) => { f.t += dt; if (f.t > 0) Q.set([f.x, f.y, f.t, f.s], i * 4); }); this.fl = this.fl.filter((f) => f.t < 26);
    if (!this.heli && t > this.nH) { const a = R(0, 6.28), s = R(-0.25, 0.25) * V; this.heli = { a, x: cx - Math.cos(a) * V * 1.15 - Math.sin(a) * s, y: cy - Math.sin(a) * V * 1.15 + Math.cos(a) * s }; } const h = this.heli; if (h) { h.x += Math.cos(h.a) * V * 0.085 * dt; h.y += Math.sin(h.a) * V * 0.085 * dt; if (out(h.x, h.y, 1.4)) { this.heli = null; this.nH = t + R(20, 45); } }
    g.viewport(0, 0, W, H); g.uniform1i(u.uM, 0); g.uniform2f(u.uR, W, H); g.uniform2f(u.uC, cx, cy); g.uniform2f(u.uS, B.w, B.h); g.uniform1f(u.uV, V); g.uniform1f(u.uA, A); g.uniform1f(u.uT, t); g.uniform1f(u.uK, k * Math.max(1.15, innerHeight / 560)); g.uniform1f(u.uI, night); g.uniform1f(u.uG, this.fade); g.uniform4fv(u.uL, L); g.uniform4fv(u.uF, Q); g.uniform4f(u.uH, h ? h.x : 0, h ? h.y : 0, h ? h.a : 0, h ? 1 : 0); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  // ¿ha terminado la gráfica el fotograma anterior? Si no, no se le manda otro: con una gráfica floja se amontonarían, y al entrar en la partida
  // el juego se quedaría parado hasta acabarlos. Si va siempre tarde, se dibuja más pequeño y, si ni así, se queda quieto
  ready(ts) {
    const g = this.g; if (!this.sync) return true; const s = g.clientWaitSync(this.sync, 0, 0); if (s === g.TIMEOUT_EXPIRED) return false; g.deleteSync(this.sync); this.sync = null; const ms = ts - this.sent; this.slow = (this.slow || 0) + (ms > 70 ? 1 : -0.5); if (this.slow < 0) this.slow = 0; if (this.slow > 6) { this.slow = 0; if ((this.res = (this.res || 1) * 0.6) < 0.3) this.frozen = true; } return true;
  }
  // al salir a la partida solo se para. Soltar ahora la textura o el contexto obliga a esperar a que la gráfica acabe todo lo que tiene en cola, también lo
  // de la partida que se está preparando; se suelta bastante después, con la gráfica ya libre
  drop() { if (this.dead || this.lost) return; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.lost = true; this.cv.style.display = 'none'; setTimeout(() => { this.g.deleteTexture(this.tex); this.B = null; }, 60000); }
}
