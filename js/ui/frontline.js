// El frente en el mapa: el territorio de cada bando, teñido, y la línea que los separa, que se mueve sola según va la guerra (war/line.js). Una
// rejilla para toda la región y otra fina sobre la capital que se está disputando, donde la línea entra calle a calle.
import { sources, Field, pct } from '../war/line.js';
import { col, ui } from './kit.js';
const rgb = (c) => { const m = /^#?([0-9a-f]{6})/i.exec(c.trim()); if (!m) return [220, 90, 64]; const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
// lo que mueve la línea, resumido: mientras no cambie, no hay nada que calcular
const keyOf = (V) => JSON.stringify([V.i.map((q) => q.s), V.i.length, V.act && [V.act[0], Math.round(V.act[1] * 8)], V.fr && [V.fr.id, V.fr.bar.map((b) => [b.own, Math.round(b.p * 6)])], (V.gone || []).join(), V.zt || '', (V.gnd || []).map((q) => [q[0], q[1], Math.round(q[2] * 5)])]);
export class Frontline {
  constructor(T) { this.T = T; this.big = new Field(0, 0, T.size, 200); this.fine = null; this.key = ''; this.t = 0; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 200; this.cf = document.createElement('canvas'); this.cf.width = this.cf.height = 128; this.vb = this.vf = -1; this.LB = []; this.LF = []; }
  // V: lo que se sabe. now: segundos de reloj real
  update(V, now) {
    if (this.big.live && now - this.t < 0.09) return; const dt = Math.min(0.5, Math.max(0, now - (this.t || now))); this.t = now; const k = V === this.V ? this.key : keyOf(V);
    this.V = V; if (k !== this.key) { this.key = k; const L = sources(V, this.T); this.big.set(L); const F = V.fr, S = F && this.T.secs[F.id - 1]; if (S) { const n = 128, s = Math.max(S.r[2] - S.r[0], S.r[3] - S.r[1]) + 420, x = S.x - s / 2, y = S.y - s / 2; if (!this.fine || this.fine.id !== F.id) { this.fine = new Field(x, y, s, n); this.fine.id = F.id; this.vf = this.vb = -1; } this.fine.set(L); } else this.fine = null; }
    const a = ui.mov ? 1 : 1 - Math.exp(-dt / 0.7); this.big.step(this.big.live ? 34 : 200, a); if (this.fine) this.fine.step(this.fine.live ? 32 : 128, a);
    if (this.big.live && this.vb !== this.big.ver) { this.vb = this.big.ver; const f = this.fine; this.LB = this.big.lines(f && f.live ? [f.x, f.y, f.x + f.size, f.y + f.size] : null); this.tint(this.big, this.cv); this.own = pct(this.big); } if (this.fine && this.fine.live && this.vf !== this.fine.ver) { if (this.vf < 0) this.vb = -1; this.vf = this.fine.ver; this.LF = this.fine.lines(); this.tint(this.fine, this.cf); }
  }
  // más color junto al frente y poco lejos, para que el terreno se siga leyendo
  tint(f, c) { const Q = this.fine, S = Q && (Q.live || f === Q) ? Q : null, n = f.n, x = c.getContext('2d'), im = x.createImageData(n, n), p = im.data, A = rgb(col('own') || '#6fb1dd'), B = rgb(col('foe') || '#dc5a40'); for (let i = 0; i < n * n; i++) { const v = f.F[i], q = v > 0 ? A : B, a = Math.abs(v), o = i * 4; p[o] = q[0]; p[o + 1] = q[1]; p[o + 2] = q[2]; p[o + 3] = 255 * (0.085 + 0.2 * Math.exp(-a * a * 7)) * Math.min(1, a * 14); if (S) { const X = f.x + (i % n) * f.h, Y = f.y + ((i / n) | 0) * f.h, e = Math.min(X - S.x, S.x + S.size - X, Y - S.y, S.y + S.size - Y) / 95, m = Math.max(0, Math.min(1, e)); p[o + 3] *= f === S ? m : 1 - m; } } x.putImageData(im, 0, 0); }
  // x: contexto · s, ox, oy: escala y origen del mapa · u: tamaño de un punto
  draw(x, s, ox, oy, u, o = {}) {
    if (!this.big.live) return; const f = this.fine, half = (q) => q.h / 2; x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; const put = (q, c) => x.drawImage(c, ox + (q.x - half(q)) * s, oy + (q.y - half(q)) * s, (q.size + q.h) * s, (q.size + q.h) * s);
    put(this.big, this.cv); if (f && f.live) put(f, this.cf);
    x.lineJoin = x.lineCap = 'round'; const L = this.LB.concat(f && f.live ? this.LF : []), path = (P, d) => { x.beginPath(); for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, X = ox + P[i][0] * s + dy / l * d, Y = oy + P[i][1] * s - dx / l * d; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke(); }, w = o.thin ? 1.2 * u : 2.1 * u;
    x.strokeStyle = 'rgba(8,9,9,.62)'; x.lineWidth = w * 3.1; for (const P of L) path(P, 0); x.lineWidth = w; x.strokeStyle = col('own'); for (const P of L) path(P, w * 0.62); x.strokeStyle = col('foe'); for (const P of L) path(P, -w * 0.62); x.restore();
  }
}
// lo mismo para el minimapa: solo un cuadro alrededor de quien juega, de pocas celdas y calculado a trozos, para no gastar en cada fotograma
export class MiniFront {
  constructor(T) { this.T = T; this.f = null; this.nx = null; this.key = ''; }
  update(V, cx, cy, r) {
    const size = r > 170 ? 3200 : 960, st = size / 4, gx = Math.round(cx / st) * st - size / 2, gy = Math.round(cy / st) * st - size / 2; if (V !== this.V) { this.V = V; const k = keyOf(V); if (k !== this.k0) { this.k0 = k; this.L = sources(V, this.T); } } const key = `${this.k0}|${gx}|${gy}|${size}`; if (key !== this.key) { this.key = key; this.nx = new Field(gx, gy, size, 72); this.nx.set(this.L); }
    if (this.nx) { this.nx.step(18, 1); if (this.nx.live) { this.f = this.nx; this.nx = null; this.P = this.f.lines(); } }
  }
  draw(x, s, cx, cy) { if (!this.f) return; x.save(); x.lineJoin = x.lineCap = 'round'; const go = (d, c, w) => { x.strokeStyle = c; x.lineWidth = w; for (const P of this.P) { x.beginPath(); for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, X = (P[i][0] - cx) * s + dy / l * d, Y = (P[i][1] - cy) * s - dx / l * d; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); } x.stroke(); } }; go(0, 'rgba(8,9,9,.55)', 4); go(0.8, col('own'), 1.4); go(-0.8, col('foe'), 1.4); x.restore(); }
}
// flecha de avance: se afina hacia atrás y late si está en marcha
export function arrow(x, X, Y, a, u, now) {
  const [x0, y0, x1, y1, side, on] = a, A = X(x0), B = Y(y0); let C = X(x1), E = Y(y1); const l = Math.hypot(C - A, E - B); if (l < 26 * u) return; const cut = Math.min(l * 0.25, 20 * u); C -= (C - A) / l * cut; E -= (E - B) / l * cut; const dx = (C - A) / l, dy = (E - B) / l, bend = l * 0.12 * (side ? 1 : -1), mx = (A + C) / 2 - dy * bend, my = (B + E) / 2 + dx * bend, N = 18, P = []; for (let i = 0; i <= N; i++) { const t = i / N, k = 1 - t; P.push([k * k * A + 2 * k * t * mx + t * t * C, k * k * B + 2 * k * t * my + t * t * E]); }
  const c = rgb(col(side ? 'foe' : 'own')), al = on ? 0.62 + 0.25 * Math.sin(now * 3.2) : 0.4, W = Math.min(9 * u, l * 0.09), L = [], R = []; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = W * (0.18 + 0.5 * (i / N)); L.push([p[0] - (q[1] - p[1]) / n * e, p[1] + (q[0] - p[0]) / n * e]); R.push([p[0] + (q[1] - p[1]) / n * e, p[1] - (q[0] - p[0]) / n * e]); }
  const e = P[N], b = P[N - 2], n = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, ux = (e[0] - b[0]) / n, uy = (e[1] - b[1]) / n; x.save(); x.beginPath(); L.slice(0, N - 1).forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.lineTo(b[0] - uy * W * 1.25, b[1] + ux * W * 1.25); x.lineTo(e[0] + ux * W * 0.4, e[1] + uy * W * 0.4); x.lineTo(b[0] + uy * W * 1.25, b[1] - ux * W * 1.25); R.slice(0, N - 1).reverse().forEach((p) => x.lineTo(...p)); x.closePath(); x.lineJoin = 'round'; x.strokeStyle = 'rgba(8,9,9,.75)'; x.lineWidth = 2.4 * u; x.stroke(); x.fillStyle = `rgba(${c},${al})`; x.fill(); if (!on) { x.setLineDash([4 * u, 3 * u]); x.lineWidth = 1.2 * u; x.strokeStyle = `rgb(${c})`; x.stroke(); } x.restore();
}
