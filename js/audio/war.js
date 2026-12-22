// Sonido de la guerra que no se ve: columnas que se acercan, combates lejanos, sirenas de una instalación alertada y el
// zumbido de las plantas. Suena lo que está ocurriendo de verdad (warView.q), desde donde ocurre: no hay ruido inventado.
import { clamp, rnd, R, dist } from '../core/util.js';
const FAR = { convoy: [520, 1.25, 3], siren: [430, 0.9, 2], plant: [150, 0.5, 2], hum: [60, 0.6, 2] }; // alcance (m), nivel, cuántas a la vez
// nivel, filtro y lado de algo lejano al aire libre: el aire se come los agudos y al final solo queda el grave
export function farProp(d, dx, reach) { return { g: clamp((1 - d / reach) * 1.15, 0, 1) / (1 + (d / 55) ** 1.35), lp: clamp(7500 * Math.exp(-d / 120), 170, 7500), pan: clamp(dx / Math.max(18, d), -0.85, 0.85) }; }
export class WarSound {
  constructor(e) { this.e = e; this.on = new Map(); this.fireT = new Map(); this.T = 0; }
  update(dt) {
    const V = this.e.g.warView, L = this.e.lis; if (!V || !V.q || !L) return; this.T -= dt; if (this.T > 0) return; const step = 0.15 - Math.min(0, this.T); this.T = 0.15; const want = new Map(), C = this.e.ctx, t = C.currentTime;
    const list = (k, A) => A.map((q) => [dist(q[1], q[2], L.x, L.y), q]).filter((q) => q[0] < FAR[k][0]).sort((a, b) => a[0] - b[0]).slice(0, FAR[k][2]).forEach(([d, q]) => want.set(k + q[0], { k, d, x: q[1], y: q[2], n: q[3] || 1 }));
    list('convoy', V.q.m); list('siren', V.q.s); list('plant', V.q.p); list('hum', V.q.h);
    for (const [id, w] of want) { let n = this.on.get(id); if (!n) { n = this.open(w.k); if (!n) continue; this.on.set(id, n); } const P = farProp(w.d, w.x - L.x, FAR[w.k][0]), sh = w.d < 70 ? this.e.prop(w.x, w.y, 1) : null; const g = sh && w.k !== 'siren' ? Math.max(P.g * 0.35, Math.min(P.g, sh.g * 1.4)) : P.g; n.g.gain.setTargetAtTime(g * FAR[w.k][1] * Math.min(1.5, 0.75 + w.n * 0.13), t, 0.35); n.f.frequency.setTargetAtTime(sh ? Math.min(P.lp, sh.lp * 1.2) : P.lp, t, 0.35); n.pn.pan.setTargetAtTime(P.pan, t, 0.3); }
    for (const [id, n] of this.on) if (!want.has(id)) { this.on.delete(id); n.g.gain.setTargetAtTime(0, t, 0.8); setTimeout(() => { try { n.s.stop(); } catch (x) {} for (const q of [n.s, n.g, n.f, n.pn]) q.disconnect(); }, 4500); }
    // combates lejanos: ráfagas sueltas de las armas que llevan, con la dirección y la distancia reales
    for (const f of V.q.f) { const d = dist(f[1], f[2], L.x, L.y); if (d < 90 || d > 950) continue; const k = f[0]; let T = (this.fireT.get(k) ?? rnd(0, 1.5)) - step; if (T <= 0) { T = rnd(0.7, 3.6); this.burst(d, f[1] - L.x, f[3]); } this.fireT.set(k, T); } for (const k of this.fireT.keys()) if (!V.q.f.some((f) => f[0] === k)) this.fireT.delete(k);
  }
  burst(d, dx, big) { const w = R.pick(big ? ['akm', 'pkm', 'akm', 'dshk', 'm4'] : ['akm', 'ak74', 'm4', 'akm']), n = R.int(1, w === 'pkm' || w === 'dshk' ? 9 : 5), gap = 60 / (w === 'pkm' ? 680 : 600), P = farProp(d, dx, 1000); for (let i = 0; i < n; i++) this.e.play('gund_' + w, this.e.lis.x, this.e.lis.y, { pr: { g: P.g * 1.9 * rnd(0.8, 1.1), lp: Math.max(420, P.lp), pan: P.pan, d, delay: 0, tr: 1 }, at: d / 343 + i * gap * rnd(0.92, 1.2), wet: 0.25, bus: this.e.ambBus }); }
  open(k) { const E = this.e, C = E.ctx, b = E.buf.get('loop_' + k); if (!b) return null; const s = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(), pn = C.createStereoPanner(); s.buffer = b[0]; s.loop = true; s.playbackRate.value = rnd(0.97, 1.03); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 300; s.connect(g); g.connect(f); f.connect(pn); pn.connect(k === 'siren' || k === 'convoy' ? E.sfx : E.ambBus); s.start(C.currentTime, rnd(0, b[0].duration)); return { s, g, f, pn }; }
}
