// El arma sobre la mesa, a tamaño real, montándose y desmontándose: cada pieza se arrastra hasta su sitio, encaja con un clic y se ve cuánto
// cambia el ruido, el retroceso y el peso. La usan el equipo del menú y el inventario de la partida; las piezas y sus efectos son los de la
// simulación (sim/weapons.js: CAN, GRIP). En la partida se monta con las manos, así que tarda lo que tarda el operador.
import { ART, PAL } from './gunArt.js';
import { drawGunVector } from './guns.js';
import { WEAPONS, CAN, GRIP, loudOf } from '../sim/weapons.js';
import { h } from './kit.js';
// en medios milímetros, sobre el dibujo de cada arma: boca del cañón, raíl de debajo y hueco del cargador
const S = {
  m4: { muz: [1681, 211], rail: [1075, 282], mag: [[655, 388], [806, 360], [838, 360], [890, 640], [660, 640]] }, m4gl: { muz: [1681, 191], mag: [[742, 366], [884, 338], [934, 590], [742, 590]], gl: [[868, 262], [1500, 262], [1500, 252], [1660, 252], [1660, 352], [1385, 380], [1030, 384], [1000, 420], [870, 420]] },
  mk14: { muz: [2084, 222], rail: [1430, 303], mag: [[838, 302], [1002, 302], [1002, 490], [838, 490]] }, g19: { muz: [374, 34] },
};
const NM = { sil: 'Supresor', grip: 'Empuñadura', gl: 'Lanzagranadas M203', mag: 'Cargador' }, TIP = { sil: 'Se te oye mucho menos y no hay fogonazo; el cañón se calienta antes', grip: 'El arma se va menos al disparar', gl: 'Añade el M203 de 40 mm. Ocupa el sitio de la empuñadura' };
const PTH = new Map(), paths = (id) => { let L = PTH.get(id); if (!L) PTH.set(id, (L = ART[id].L.map(([c, d]) => [typeof c === 'number' ? PAL[c] : c, new Path2D(d)]))); return L; };
const poly = (x, P) => { x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); }, grad = (x, y0, y1, L) => { const g = x.createLinearGradient(0, y0, 0, y1); L.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
// supresor: 165 mm de largo y 38 de grueso; origen en la boca del arma
export function drawCan(x, small) { const L = small ? 250 : 330, r = small ? 32 : 38, a = -34; x.fillStyle = grad(x, -r, r, [[0, '#8b9290'], [0.28, '#5d6463'], [0.7, '#33393a'], [1, '#202526']]); x.beginPath(); x.roundRect(a, -r, L, r * 2, 9); x.fill(); x.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 7; k++) x.fillRect(a + 16 + k * 11, -r, 5, r * 2); x.fillStyle = '#22282a'; x.fillRect(a + L - 14, -r + 6, 14, r * 2 - 12); x.fillStyle = 'rgba(232,240,236,.34)'; x.fillRect(a + 96, -r + 11, L - 126, 5); }
// empuñadura vertical de 95 mm; origen en el raíl
export function drawGrip(x) { x.fillStyle = '#23292a'; x.beginPath(); x.roundRect(-62, -8, 124, 30, 6); x.fill(); x.fillStyle = grad(x, 0, 190, [[0, '#5b6261'], [1, '#3a4041']]); x.beginPath(); x.moveTo(-38, 20); x.lineTo(38, 20); x.lineTo(32, 178); x.quadraticCurveTo(0, 200, -32, 178); x.closePath(); x.fill(); x.strokeStyle = 'rgba(0,0,0,.42)'; x.lineWidth = 7; for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(-34, 44 + k * 19); x.lineTo(34, 44 + k * 19); x.stroke(); } x.fillStyle = 'rgba(232,240,236,.2)'; x.fillRect(-28, 30, 7, 140); }
// el arma con sus piezas puestas, sin mesa: para el rótulo de la partida y los iconos
export function drawBuilt(x, id, gun, W, H, pad = 0.03) {
  const A = ART[id], s = S[id], sil = gun && gun.sil && CAN.has(id) && s, grip = gun && gun.grip && GRIP.has(id) && s; if (!A || !(sil || grip)) { drawGunVector(x, id, W, H, pad); return; } const w = A.w + (sil ? (id === 'g19' ? 216 : 296) : 0), k = Math.min(W * (1 - pad * 2) / w, H * (1 - pad * 2) / A.h); x.save(); x.translate((W - w * k) / 2, (H - A.h * k) / 2); x.scale(k, k); for (const [c, d] of paths(id)) { x.fillStyle = c; x.fill(d, 'evenodd'); }
  if (sil) { x.save(); x.translate(...s.muz); drawCan(x, id === 'g19'); x.restore(); } if (grip) { x.save(); x.translate(...s.rail); drawGrip(x); x.restore(); } x.restore();
}
const ease = (t) => 1 - (1 - t) ** 3;
export class Bench {
  // o: { w, h, get(): { id, gun }, set(pieza, 0|1), gl: se puede cambiar el M203, can(pieza): '' o por qué no, snd(), load(it): arrastrar un cargador }
  constructor(o) {
    this.o = o; this.a = {}; this.drag = null; this.cv = h('canvas'); this.cv.width = o.w * 2; this.cv.height = o.h * 2; this.cv.style.width = o.w + 'px'; this.cv.style.height = o.h + 'px'; this.bits = h('div.bnP'); this.met = h('div.bnM'); this.nm = h('div.bnN'); this.el = h('div.bn', this.nm, this.cv, this.bits, this.met); this.cv.addEventListener('pointerdown', (e) => this.down(e)); this.cv.addEventListener('pointermove', (e) => this.over(e)); this.cv.addEventListener('pointerleave', () => { this.hot = null; this.draw(); }); this.sync(true);
  }
  parts(id) { return ['sil', 'grip', 'gl'].filter((p) => (p === 'sil' ? CAN.has(id) : p === 'grip' ? GRIP.has(id) : this.o.gl && (id === 'm4' || id === 'm4gl'))); }
  on(p, G = this.o.get()) { return !G ? 0 : p === 'sil' ? (G.gun.sil ? 1 : 0) : p === 'grip' ? (G.gun.grip && G.id !== 'm4gl' ? 1 : 0) : p === 'gl' ? (G.id === 'm4gl' ? 1 : 0) : 1; }
  // pone el dibujo de acuerdo con el arma de verdad; first: sin animar
  sync(first) {
    const G = this.o.get(), id = G ? G.id : ''; if (id !== this.id) { const swap = (this.id === 'm4' && id === 'm4gl') || (this.id === 'm4gl' && id === 'm4'); if (!swap) { this.a = {}; first = true; } this.id = id; } if (!G) { this.nm.textContent = 'Sin arma'; this.draw(); return; }
    for (const p of ['sil', 'grip', 'gl']) { const v = this.on(p, G), q = this.a[p] || (this.a[p] = { v, t: v }); if (q.t !== v) { q.t = v; if (first) q.v = v; else this.go(); } else if (first) q.v = v; }
    const K = JSON.stringify([id, this.parts(id).map((p) => this.on(p, G)), this.o.can && this.o.can('sil')]); if (K !== this.K) { this.K = K; this.nm.textContent = WEAPONS[id] ? WEAPONS[id].name.split(/ · | \+ /)[0] : ''; this.bits.replaceChildren(...this.parts(id).filter((p) => !this.on(p, G)).map((p) => this.chip(p))); this.bits.hidden = !this.bits.children.length; this.meters(G); } this.draw();
  }
  // progreso de lo que el operador está haciendo con las manos
  work(p, t) { const q = this.a[p]; if (!q) return; this.wk = p; q.v = this.on(p) ? 1 - t : t; this.draw(); }
  chip(p) { const c = h('canvas'); c.width = 132; c.height = 60; const x = c.getContext('2d'); x.translate(p === 'sil' ? 12 : p === 'grip' ? 66 : 4, p === 'grip' ? 6 : 30); if (p === 'sil') { x.scale(0.36, 0.36); x.translate(34, 0); drawCan(x, this.id === 'g19'); } else if (p === 'grip') { x.scale(0.26, 0.26); drawGrip(x); } else { x.translate(-6, -24); x.scale(0.17, 0.17); x.translate(-868, -190); poly(x, S.m4gl.gl); x.clip(); for (const [k, d] of paths('m4gl')) { x.fillStyle = k; x.fill(d, 'evenodd'); } }
    const e = h('button.bnC', { type: 'button', data: { tip: `${NM[p]}. ${TIP[p]}` }, ariaLabel: 'Montar ' + NM[p] }, c, h('span', NM[p])); e.addEventListener('pointerdown', (ev) => this.lift(ev, p, 0)); e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this.put(p, 1); } }); return e; }
  // ruido, retroceso y peso, con lo que cambia al montar
  meters(G) { const w = G.gun.w, loud = loudOf(G.gun), k = w.kick * (G.gun.grip && G.id !== 'm4gl' ? 0.78 : 1), L = [['Se oye a', `${loud} m`, loud / 230, loud < 70 ? 'ok' : ''], ['Retroceso', `${Math.round(k * 1000)}`, k / 0.045, ''], ['Cadencia', `${w.rpm}`, w.rpm / 900, '']]; this.met.replaceChildren(...L.map(([t, v, f, c]) => h('div', h('span', t), h('b', v), `<i class="bar ${c}"><u style="width:${Math.min(100, f * 100).toFixed(0)}%"></u></i>`))); }
  put(p, v) { const no = this.o.can ? this.o.can(p, v) : ''; if (no) { this.o.no && this.o.no(no); this.sync(); return; } this.o.set(p, v); this.o.snd && this.o.snd(v); this.sync(); }
  // ---------------------------------------------------------------- geometría
  fit() { const A = ART[this.id] || ART.m4, W = this.cv.width, H = this.cv.height, s = S[this.id], ex = s && s.muz && CAN.has(this.id) ? (this.id === 'g19' ? 230 : 300) : 0, k = Math.min((W * 0.94) / (A.w + ex), (H * 0.9) / (A.h + 6)); return { A, k, x: (W - (A.w + ex) * k) / 2, y: (H - A.h * k) / 2 }; }
  sock(p) { const s = S[this.id]; if (!s) return null; return p === 'sil' ? s.muz : p === 'grip' ? s.rail : p === 'gl' ? (this.id === 'm4gl' ? [1260, 320] : [1180, 330]) : null; }
  scr(e) { const r = this.cv.getBoundingClientRect(), F = this.fit(), d = this.cv.width / r.width; return [((e.clientX - r.left) * d - F.x) / F.k, ((e.clientY - r.top) * d - F.y) / F.k]; }
  hit(e) { const [x, y] = this.scr(e); for (const p of this.parts(this.id)) { if (!this.on(p)) continue; const q = this.sock(p); if (!q) continue; if (p === 'sil' ? x > q[0] - 60 && Math.abs(y - q[1]) < 80 : p === 'grip' ? Math.abs(x - q[0]) < 90 && y > q[1] - 20 && y < q[1] + 230 : x > 880 && y > 255 && y < 430) return p; } return null; }
  over(e) { if (this.drag) return; const p = this.hit(e); if (p !== this.hot) { this.hot = p; this.cv.style.cursor = p ? 'grab' : ''; this.cv.dataset.tip = p ? `Arrástralo fuera para quitar: ${NM[p].toLowerCase()}` : ''; if (!p) delete this.cv.dataset.tip; this.draw(); } }
  down(e) { if (e.button) return; const p = this.hit(e); if (p) this.lift(e, p, 1); }
  // coger una pieza: suelta (was 0) o montada (was 1)
  lift(e, p, was) {
    e.preventDefault(); const x0 = e.clientX, y0 = e.clientY; let mv = 0; const D = { p, was, x: 0, y: 0, near: was }; const move = (q) => { if (!mv && Math.hypot(q.clientX - x0, q.clientY - y0) < 5) return; if (!mv) { mv = 1; this.drag = D; document.body.classList.add('kDrag'); this.ghost(p); } const [x, y] = this.scr(q), s = this.sock(p), r = this.cv.getBoundingClientRect(), F = this.fit(), d = r.width / this.cv.width; D.near = Math.hypot(x - s[0], y - s[1]) < 300 ? 1 : 0; this.gh.style.transform = D.near ? `translate(${r.left + (F.x + s[0] * F.k) * d}px,${r.top + (F.y + s[1] * F.k) * d}px)` : `translate(${q.clientX}px,${q.clientY}px)`; this.gh.classList.toggle('in', !!D.near); this.draw(); };
    const end = (q) => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); document.body.classList.remove('kDrag'); this.drag = null; this.gh && this.gh.remove(); this.gh = null; const v = mv ? D.near : was ? 0 : 1; if (q.type === 'pointerup' && v !== was) { if (mv && this.a[p]) this.a[p].v = v; this.put(p, v); } else this.draw(); }; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }
  // la pieza en la mano: su punto de enganche queda bajo el ratón
  ghost(p) { const F = this.fit(), r = this.cv.getBoundingClientRect(), k = F.k * r.width / this.cv.width, o = p === 'sil' ? [60, 60] : p === 'grip' ? [90, 30] : [400, 80], c = h('canvas'); c.width = 900; c.height = 500; const x = c.getContext('2d'); x.scale(k * 2, k * 2); x.translate(...o); if (p === 'gl') { x.translate(-1260, -320); poly(x, S.m4gl.gl); x.clip(); for (const [q, d] of paths('m4gl')) { x.fillStyle = q; x.fill(d, 'evenodd'); } } else if (p === 'sil') drawCan(x, this.id === 'g19'); else drawGrip(x); c.style.cssText = `width:450px;height:250px;position:absolute;left:${-o[0] * k}px;top:${-o[1] * k}px`; this.gh = h('div.bnG', c); document.body.append(this.gh); }
  // ---------------------------------------------------------------- dibujo
  go() { if (this.raf) return; let t0 = performance.now(); const f = () => { const t = performance.now(), dt = Math.min(0.05, (t - t0) / 1000); t0 = t; let mv = 0; for (const p in this.a) { const q = this.a[p]; if (q.v !== q.t) { const s = Math.sign(q.t - q.v); q.v += s * dt * 3.6; if ((q.t - q.v) * s <= 0) q.v = q.t; else mv = 1; } } this.draw(); this.raf = mv ? requestAnimationFrame(f) : 0; }; this.raf = requestAnimationFrame(f); }
  draw() {
    const x = this.cv.getContext('2d'), id = this.id; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.cv.width, this.cv.height); if (!id) return; if (!S[id] || !ART[id]) { drawGunVector(x, id, this.cv.width, this.cv.height, 0.03, { px: 1.5 * 2 }); return; }
    const F = this.fit(), s = S[id], D = this.drag, L = paths(id), body = () => { for (const [c, d] of L) { x.fillStyle = c; x.fill(d, 'evenodd'); } }, v = (p) => (D && D.p === p ? 0 : this.a[p] ? this.a[p].v : 0), cut = (P) => { x.beginPath(); x.rect(-400, -400, 4000, 2000); for (const q of P) { q.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); } x.clip('evenodd'); };
    x.translate(F.x, F.y); x.scale(F.k, F.k); const gl = id === 'm4gl', off = gl && (D && D.p === 'gl');
    x.save(); cut([s.mag, gl && s.gl].filter(Boolean)); body(); x.restore(); if (s.mag) { const m = this.mg === undefined ? 0 : this.mg; x.save(); x.translate(-m * 30, m * 260); x.globalAlpha = 1 - m * 0.75; poly(x, s.mag); x.clip(); body(); x.restore(); }
    if (gl && !off) { const e = 1 - ease(v('gl')); x.save(); x.translate(e * 90, e * 210); x.globalAlpha = 1 - e * 0.6; poly(x, s.gl); x.clip(); body(); x.restore(); }
    for (const p of ['sil', 'grip']) { const q = this.sock(p); if (!q || (p === 'grip' && gl)) continue; const e = v(p); if (e > 0.01) { const k = 1 - ease(e); x.save(); x.translate(q[0] + (p === 'sil' ? k * 260 : 0), q[1] + (p === 'grip' ? k * 190 : 0)); x.globalAlpha = Math.min(1, 0.25 + e); p === 'sil' ? drawCan(x, id === 'g19') : drawGrip(x); x.restore(); } }
    // dónde va lo que se lleva en la mano, y qué se puede quitar
    if (D) { const q = this.sock(D.p); x.setLineDash([16, 12]); x.lineWidth = 5; x.strokeStyle = D.near ? '#8fb07c' : '#cdb98c'; x.beginPath(); D.p === 'sil' ? x.roundRect(q[0] - 34, q[1] - 44, 330, 88, 12) : D.p === 'grip' ? x.roundRect(q[0] - 46, q[1] - 10, 92, 214, 12) : x.roundRect(880, 262, 770, 130, 14); x.stroke(); x.setLineDash([]); } else if (this.hot) { const q = this.sock(this.hot); x.lineWidth = 4; x.strokeStyle = 'rgba(205,185,140,.8)'; x.beginPath(); this.hot === 'sil' ? x.roundRect(q[0] - 40, q[1] - 48, 342, 96, 12) : this.hot === 'grip' ? x.roundRect(q[0] - 68, q[1] - 14, 136, 220, 12) : x.roundRect(876, 246, 790, 150, 14); x.stroke(); }
  }
  // el cargador sale y entra
  swapMag() { if (this.mT) return; const t0 = performance.now(), f = () => { const t = (performance.now() - t0) / 520; this.mg = t < 0.5 ? ease(t * 2) : 1 - ease(Math.min(1, t * 2 - 1)); this.draw(); if (t < 1) this.mT = requestAnimationFrame(f); else { this.mg = 0; this.mT = 0; this.draw(); } }; this.mT = requestAnimationFrame(f); }
}
