// Lo que huele el perro. Solo existe en la pantalla de quien lo lleva: al olfatear, el mundo se apaga y quedan los olores en el aire. Cada fuente suelta
// una estela que el viento se lleva y ensancha, así que se la encuentra lejos a favor del viento y se sigue hacia atrás hasta su origen; en contra, casi
// no se nota. Además quedan los pasos de la milicia en el suelo un rato. Con una tormenta de arena apenas se huele nada.
import { dustAt } from '../sim/storm.js';
import { onWire } from '../sim/traps.js';
import { clamp, dist } from '../core/util.js';
const COL = [[242, 176, 72], [174, 128, 255], [232, 62, 52]], NEAR = 27, OLD = 55, H = Math.hypot; // milicia, explosivos, sangre · m a los que se percibe · s que dura un paso
export class Scent {
  constructor(g) { this.g = g; this.tr = new Map(); this.L = []; this.t = 0; this.k = 0; this.cv = document.createElement('canvas'); this.c2 = this.cv.getContext('2d'); this.puff = COL.map((c) => { const q = document.createElement('canvas'); q.width = q.height = 64; const x = q.getContext('2d'), G = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 8; i++) G.addColorStop(i / 8, `rgba(${c[0]},${c[1]},${c[2]},${(Math.exp(-((i / 8) ** 2) * 4.2) - 0.015 * (i / 8)).toFixed(3)})`); x.fillStyle = G; x.fillRect(0, 0, 64, 64); return q; }); }
  update(dt, a) {
    if ((this.t -= dt) > 0) return; this.t = 0.25; const g = this.g, L = (this.L = []), w = g.wind || [0, 0], s = H(w[0], w[1]), len = clamp(9 + s * 11, 14, 62), wx = s > 0.05 ? w[0] / s : 1, wy = s > 0.05 ? w[1] / s : 0; this.w = [wx, wy, s, len];
    // a qué distancia queda el perro de la estela, no de quien la suelta
    const add = (x, y, c, p, id) => { const u = clamp((a.x - x) * wx + (a.y - y) * wy, 0, len), d = H(a.x - x - wx * u, a.y - y - wy * u); if (d < NEAR) L.push({ x, y, c, p, id, d: d + u * 0.15 }); };
    for (const o of g.actors) {
      if (o === a || o.gone || o.asleep || Math.abs(o.x - a.x) > 95 || Math.abs(o.y - a.y) > 95) continue; const foe = o.team === 1 && o.alive; if (foe) { add(o.x, o.y, 0, 1, o.id); const T = this.tr.get(o.id) || []; if (!T.length) this.tr.set(o.id, T); const q = T[T.length - 1]; if (!o.veh && (!q || dist(q[0], q[1], o.x, o.y) > 0.9)) { T.push([o.x, o.y, g.time]); if (T.length > 70) T.shift(); } }
      const H0 = o.health; if (o.alive ? o.downed || (H0 && H0.bleeds && H0.bleeds.length) : (o.smT ?? (o.smT = g.time)) > g.time - 90) add(o._bc ? o._bc[0] : o.x, o._bc ? o._bc[1] : o.y, 2, o.alive ? 1 : 0.55, o.id + 0.5); if (o.alive) o.smT = undefined;
    }
    for (const m of g.mines.list) if (m.st < 2) { add(m.x, m.y, 1, 1.15, 'm' + m.id); if (m.w && dist(m.x, m.y, m.w[0], m.w[1]) > 1) { const [x, y] = onWire(m, a.x, a.y); if (dist(x, y, a.x, a.y) < 13) L.push({ wire: m, c: 1, p: 1, d: 0 }); } }
    L.sort((p, q) => p.d - q.d); if (L.length > 16) L.length = 16; for (const [id, T] of this.tr) { while (T.length && g.time - T[0][2] > OLD) T.shift(); if (!T.length) this.tr.delete(id); }
  }
  draw(x, R, a, k, dt) {
    this.k = k; if (k < 0.01) return; const g = this.g, W = innerWidth, Hh = innerHeight, [px, py] = R.toScreen(a._dx ?? a.x, a._dy ?? a.y), ppm = R.view0.ppm, t = g.time, sand = 1 - 0.93 * clamp(dustAt(g, a.x, a.y), 0, 1);
    x.save(); const bg = x.createRadialGradient(px, py, 20, px, py, Math.max(W, Hh) * 0.7); bg.addColorStop(0, `rgba(10,12,20,${0.34 * k})`); bg.addColorStop(0.35, `rgba(8,10,18,${0.66 * k})`); bg.addColorStop(1, `rgba(4,5,10,${0.86 * k})`); x.fillStyle = bg; x.fillRect(0, 0, W, Hh);
    if (!this.w) { x.restore(); return; }
    // los olores se pintan a un tercio del tamaño y se amplían: salen difusos, como humo, y cuestan una novena parte
    const X0 = x, q3 = 1 / 3, cw = Math.ceil(W * q3), ch = Math.ceil(Hh * q3); if (this.cv.width !== cw || this.cv.height !== ch) { this.cv.width = cw; this.cv.height = ch; } x = this.c2; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cw, ch); x.setTransform(q3, 0, 0, q3, 0, 0); x.globalCompositeOperation = 'lighter'; x.lineCap = 'butt'; const [wx, wy, s, len] = this.w, fade = (X, Y) => clamp((NEAR - H(X - a.x, Y - a.y)) / 9, 0, 1), seg = (P, c, w, al) => { if (al < 0.012) return; x.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${al.toFixed(3)})`; x.lineWidth = w * ppm; x.beginPath(); x.moveTo(...R.toScreen(P[0], P[1])); x.quadraticCurveTo(...R.toScreen(P[2], P[3]), ...R.toScreen(P[4], P[5])); x.stroke(); };
    // pasos en el suelo
    for (const T of this.tr.values()) for (let i = 1; i < T.length; i++) { const p = T[i - 1], q = T[i]; if (dist(p[0], p[1], q[0], q[1]) > 4) continue; const al = (1 - (t - q[2]) / OLD) * fade(q[0], q[1]) * 0.26 * k * sand; seg([p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, q[0], q[1]], COL[0], 0.34, al); }
    for (const S of this.L) {
      const c = COL[S.c]; if (S.wire) { const m = S.wire, D = dist(m.x, m.y, m.w[0], m.w[1]), n = Math.ceil(D / 0.8); for (let i = 0; i < n; i++) { const f = (u) => [m.x + (m.w[0] - m.x) * u, m.y + (m.w[1] - m.y) * u], p = f(i / n), q = f((i + 1) / n), al = fade(...q) * clamp((14 - H(q[0] - a.x, q[1] - a.y)) / 6, 0, 1) * (0.3 + 0.25 * Math.sin(i * 0.9 - t * 5)) * k * sand; seg([p[0], p[1], ...p, ...q], c, 0.12, al); } continue; }
      const h = (typeof S.id === 'string' ? S.id.length * 37 + +S.id.slice(1) : S.id * 7) % 97, calm = clamp(1.2 - s, 0, 1);
      // jirones que salen de la fuente y viajan con el aire: cada uno sigue la misma corriente que los de al lado, así que juntos se enroscan como humo
      const v = 0.8 + s * 0.55, side = (d, b) => { const wd = 0.22 + d / len * (3 + calm * 3); return (b + Math.sin(d * 0.27 - t * 0.7 + h + b * 1.3) * 0.75 + Math.sin(d * 0.63 - t * 1.3 + b * 2.7) * 0.4) * wd; };
      for (let i = 0; i < 110; i++) { const u = (t * v / len + i * 0.61803 + h * 0.013) % 1, d = u * len, b = Math.sin(i * 78.233 + h) * 0.75, l = 1.3 + (i % 5) * 0.4 + u * 2.2, P = []; for (const e of [d, d + l * 0.5, d + l]) { const o = side(e, b); P.push(S.x + wx * e - wy * o, S.y + wy * e + wx * o); } const al = Math.min(1, u * 14 + 0.25) * Math.pow(1 - u, 1.15) * fade(P[2], P[3]) * S.p * k * sand; if (al < 0.01) continue; const [q, z] = R.toScreen(P[2], P[3]), an = Math.atan2(P[5] - P[1], P[4] - P[0]), ln = Math.hypot(P[4] - P[0], P[5] - P[1]) * ppm * 1.25, ca = Math.cos(an) / 3, sa = Math.sin(an) / 3; for (const [w, m] of [[0.9 + u * 2, 0.2], [0.2 + u * 0.42, 0.26 + 0.3 * ((i * 7) % 3)]]) { const hh = w * ppm; x.setTransform(ca, sa, -sa, ca, q / 3, z / 3); x.globalAlpha = Math.min(1, al * m); x.drawImage(this.puff[S.c], -ln / 2, -hh / 2, ln, hh); } } x.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0); x.globalAlpha = 1;
      for (let i = 0; i < 16; i++) { const u = (t * (0.5 + s * 0.8) / len + i / 16 + h * 0.013) % 1, d = u * len, o = Math.sin(i * 12.99 + h) * (0.3 + u * (3.4 + calm * 4)) + Math.sin(d * 0.3 - t + i) * 0.4, X = S.x + wx * d - wy * o, Y = S.y + wy * d + wx * o, al = Math.pow(1 - u, 1.1) * fade(X, Y) * S.p * k * sand * 0.17; if (al < 0.012) continue; const [q, z] = R.toScreen(X, Y), rr = (0.6 + u * 2.4) * ppm, G = x.createRadialGradient(q, z, 0, q, z, rr); G.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${al})`); G.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`); x.fillStyle = G; x.fillRect(q - rr, z - rr, rr * 2, rr * 2); }
      // la fuente, cuando ya se está encima
      const n = H(S.x - a.x, S.y - a.y); if (n < 12) { const [q, z] = R.toScreen(S.x, S.y), rr = (0.7 + 0.12 * Math.sin(t * 3 + h)) * ppm, al = 0.75 * k * sand * clamp((12 - n) / 5, 0, 1), G = x.createRadialGradient(q, z, 0, q, z, rr); G.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${al})`); G.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`); x.fillStyle = G; x.fillRect(q - rr, z - rr, rr * 2, rr * 2); }
    }
    X0.globalCompositeOperation = 'lighter'; X0.imageSmoothingQuality = 'high'; X0.drawImage(this.cv, 0, 0, W, Hh); X0.restore();
  }
}
