// Lo que huele el perro. Solo existe en la pantalla de quien lo lleva: al olfatear, el mundo se apaga un poco y quedan los olores. En el aire, cada
// fuente suelta un hilo fino, como el humo de una varilla, que el viento se lleva: se lo encuentra lejos a favor del viento y se sigue hacia atrás hasta
// su origen. En el suelo quedan huellas: las de la milicia un rato, y las del rehén desde que se huele su pañuelo. Con tormenta de arena, casi nada.
// Quienes van juntos sueltan un solo hilo. ears(): de dónde viene lo que oye, que es siempre y no depende de olfatear.
import { dustAt } from '../sim/storm.js';
import { onWire } from '../sim/traps.js';
import { DRY } from '../sim/spoor.js';
import { clamp, dist } from '../core/util.js';
const COL = [[242, 176, 72], [174, 128, 255], [232, 62, 52], [104, 206, 184]], NEAR = 27, OLD = 55, H = Math.hypot; // milicia, explosivos, sangre, rehén · m a los que se percibe · s que dura un paso
export class Scent {
  constructor(g) { this.g = g; this.tr = new Map(); this.L = []; this.t = 0; this.k = 0; }
  update(dt, a) {
    if ((this.t -= dt) > 0) return; this.t = 0.25; const g = this.g, L = (this.L = []), w = g.wind || [0, 0], s = H(w[0], w[1]), len = clamp(9 + s * 11, 14, 62), wx = s > 0.05 ? w[0] / s : 1, wy = s > 0.05 ? w[1] / s : 0; this.w = [wx, wy, s, len];
    // a qué distancia queda el perro de la estela, no de quien la suelta
    const near9 = NEAR * (a.br ? a.br.nose : 1), add = (x, y, c, p, id) => { const u = clamp((a.x - x) * wx + (a.y - y) * wy, 0, len), d = H(a.x - x - wx * u, a.y - y - wy * u); if (d < near9) L.push({ x, y, c, p, id, d: d + u * 0.15 }); };
    for (const o of g.actors) {
      if (o === a || o.gone || o.asleep || Math.abs(o.x - a.x) > 95 || Math.abs(o.y - a.y) > 95) continue; const foe = o.team === 1 && o.alive; if (foe) { add(o.x, o.y, 0, 1, o.id); const T = this.tr.get(o.id) || []; if (!T.length) this.tr.set(o.id, T); const q = T[T.length - 1]; if (!o.veh && (!q || dist(q[0], q[1], o.x, o.y) > 0.9)) { T.push([o.x, o.y, g.time]); if (T.length > 70) T.shift(); } }
      const H0 = o.health; if (o.alive ? o.downed || (H0 && H0.bleeds && H0.bleeds.length) : (o.smT ?? (o.smT = g.time)) > g.time - 90) add(o._bc ? o._bc[0] : o.x, o._bc ? o._bc[1] : o.y, 2, o.alive ? 1 : 0.55, o.id + 0.5); if (o.alive) o.smT = undefined;
    }
    for (const m of g.mines.list) if (m.st < 2) { add(m.x, m.y, 1, 1.15, 'm' + m.id); if (m.w && dist(m.x, m.y, m.w[0], m.w[1]) > 1) { const [x, y] = onWire(m, a.x, a.y); if (dist(x, y, a.x, a.y) < 13) L.push({ wire: m, c: 1, p: 1, d: 0 }); } }
    // un grupo huele a grupo: los que están a menos de 3,5 m se juntan en una sola fuente, algo más fuerte
    const G = []; for (const q of L) { const o = q.wire || q.c === 1 ? null : G.find((p) => !p.wire && p.c === q.c && H(p.x - q.x, p.y - q.y) < 3.5); if (o) { o.n++; o.x += (q.x - o.x) / o.n; o.y += (q.y - o.y) / o.n; o.d = Math.min(o.d, q.d); o.p = Math.min(1.35, Math.max(o.p, q.p) + 0.06); } else { q.n = 1; G.push(q); } }
    this.L = G; G.sort((p, q) => p.d - q.d); if (G.length > 9) G.length = 9; for (const [id, T] of this.tr) { while (T.length && g.time - T[0][2] > OLD) T.shift(); if (!T.length) this.tr.delete(id); }
  }
  draw(x, R, a, k) {
    this.k = k; if (k < 0.01) return; const g = this.g, W = innerWidth, Hh = innerHeight, [px, py] = R.toScreen(a._dx ?? a.x, a._dy ?? a.y), ppm = R.view0.ppm, t = g.time, sand = 1 - 0.93 * clamp(dustAt(g, a.x, a.y), 0, 1);
    x.save(); const bg = x.createRadialGradient(px, py, 40, px, py, Math.max(W, Hh) * 0.72); bg.addColorStop(0, `rgba(10,13,20,${0.2 * k})`); bg.addColorStop(0.4, `rgba(9,11,18,${0.46 * k})`); bg.addColorStop(1, `rgba(5,6,11,${0.74 * k})`); x.fillStyle = bg; x.fillRect(0, 0, W, Hh); if (!this.w) { x.restore(); return; }
    const [wx, wy, s, len] = this.w, K = k * sand, fade = (X, Y) => clamp((NEAR * (a.br ? a.br.nose : 1) - H(X - a.x, Y - a.y)) / 10, 0, 1), M = x.getTransform(), D9 = M.a, css = (c, al) => `rgba(${c[0]},${c[1]},${c[2]},${al.toFixed(3)})`; x.lineJoin = 'round';
    // una huella: suela y tacón. sd: pie · al: lo reciente que es
    const print = (X, Y, an, sd, c, al) => { if (al < 0.02) return; const [q, z] = R.toScreen(X - Math.sin(an) * sd * 0.11, Y + Math.cos(an) * sd * 0.11), n = Math.cos(an + sd * 0.1) * ppm, m = Math.sin(an + sd * 0.1) * ppm; x.setTransform(n * D9, m * D9, -m * D9, n * D9, q * D9, z * D9); x.fillStyle = css(c, al); x.beginPath(); x.ellipse(0.045, 0, 0.082, 0.042, 0, 0, 6.3); x.ellipse(-0.085, 0, 0.038, 0.034, 0, 0, 6.3); x.fill(); };
    for (const T of this.tr.values()) for (let i = 1; i < T.length; i++) { const p = T[i - 1], q = T[i]; if (dist(p[0], p[1], q[0], q[1]) > 4) continue; print(q[0], q[1], Math.atan2(q[1] - p[1], q[0] - p[0]), i % 2 ? 1 : -1, COL[0], Math.pow(1 - (t - q[2]) / OLD, 0.8) * fade(q[0], q[1]) * 0.75 * K); }
    // sangre de un herido: gotas, más vivas cuanto más frescas. La propia y la de los suyos no la sigue
    if (g.spoor) for (const [id, T] of g.spoor.T) { const o = g.actors.find((q) => q.id === id); if (!o || o.team === a.team) continue; for (const q of T) { const f = fade(q[0], q[1]), al = Math.pow(Math.max(0, 1 - (t - q[2]) / DRY), 0.7) * f * 0.9 * K; if (al < 0.03) continue; const [X, Y] = R.toScreen(q[0], q[1]), r = (0.05 + 0.045 * q[3]) * ppm; x.fillStyle = css(COL[2], al * 0.28); x.beginPath(); x.arc(X, Y, r * 2.3, 0, 6.3); x.fill(); x.fillStyle = css(COL[2], al); x.beginPath(); x.arc(X, Y, r, 0, 6.3); x.fill(); } }
    // las del rehén: a cada paso, y una claridad que las recorre hacia donde se lo llevaron. Donde faltan, hay que buscar por dónde siguen
    const Q = g.trail && g.trail.L; if (Q) for (let i = 1; i < Q.length; i++) { const p = Q[i - 1], q = Q[i]; if (!p[2] || !q[2]) continue; const f = fade(q[0], q[1]); if (f <= 0) continue; const an = Math.atan2(q[1] - p[1], q[0] - p[0]), u = i / Q.length; for (const e of [0, 0.5]) { const n = i + e, w = Math.sin(n * 0.7) * 0.07, run = Math.pow(0.5 + 0.5 * Math.cos(n * 0.32 - t * 3.4), 6); print(p[0] + (q[0] - p[0]) * e - Math.sin(an) * w, p[1] + (q[1] - p[1]) * e + Math.cos(an) * w, an, e ? 1 : -1, COL[3], f * K * (0.38 + 0.27 * u + 0.35 * run)); } }
    x.setTransform(M); x.globalCompositeOperation = 'lighter'; x.lineCap = 'butt';
    // un hilo: tramos cortos agrupados por intensidad, para trazarlos de una vez
    const N = 7, B = Array.from({ length: N }, () => []), flush = (c, w) => { for (let i = 0; i < N; i++) { const L = B[i]; if (!L.length) continue; for (const [lw, m] of w) { x.strokeStyle = css(c, (i + 0.5) / N * m); x.lineWidth = Math.max(0.8, lw * ppm); x.beginPath(); for (const q of L) { x.moveTo(q[0], q[1]); x.lineTo(q[2], q[3]); } x.stroke(); } L.length = 0; } }, bit = (P, q, al) => { const i = Math.min(N - 1, Math.floor(al * N)); if (al > 0.05) B[i].push([P[0], P[1], q[0], q[1]]); };
    for (const S of this.L) {
      const c = COL[S.c]; if (S.wire) { const m = S.wire, D = dist(m.x, m.y, m.w[0], m.w[1]), n = Math.ceil(D / 0.4); let P = null; for (let i = 0; i <= n; i++) { const X = m.x + (m.w[0] - m.x) * i / n, Y = m.y + (m.w[1] - m.y) * i / n, q = R.toScreen(X, Y); if (P) bit(P, q, fade(X, Y) * clamp((14 - H(X - a.x, Y - a.y)) / 6, 0, 1) * (0.55 + 0.35 * Math.sin(i * 0.5 - t * 5)) * K); P = q; } flush(c, [[0.028, 0.8]]); continue; }
      const h = (typeof S.id === 'string' ? S.id.length * 37 + +S.id.slice(1) : S.id * 7) % 97, v = 1.1 + s * 0.6, end = len * (S.c === 2 ? 0.7 : 1);
      // el hilo y dos hebras más tenues que se separan de él y vuelven. La ondulación viaja con el aire: no se mueve en el sitio, se va
      for (let j = 0; j < 3; j++) { let P = null; for (let e = 0.15; e < end; e += e < 8 ? 0.4 : 0.6) { const u = e / end, ph = e - t * v, am = Math.min(0.62, 0.03 + e * 0.028), o = (Math.sin(ph * 0.42 + h) * 0.62 + Math.sin(ph * 0.93 + h * 1.7) * 0.3 + Math.sin(ph * 2.1 + h * 0.6) * 0.12) * am + (j ? (j === 1 ? 1 : -1) * Math.sin(e * 0.21 + h + j - t * 0.25) * am * 0.55 : 0), X = S.x + wx * e - wy * o, Y = S.y + wy * e + wx * o, f = fade(X, Y); if (f <= 0) { P = null; continue; } const q = R.toScreen(X, Y);
          if (P) { const lull = clamp(0.62 + 0.55 * Math.sin(ph * 0.5 + h * 2.3 + j * 1.9) + 0.25 * Math.sin(ph * 1.27 + j), 0.04, 1); bit(P, q, Math.min(1, e * 1.6) * Math.pow(1 - u, 0.85) * f * S.p * K * lull * (j ? 0.5 : 0.95)); } P = q; } flush(c, j ? [[0.022, 0.6]] : [[0.17, 0.11], [0.036, 0.85]]); }
      // la fuente, cuando ya se está encima: un punto que late, no una mancha
      const n = H(S.x - a.x, S.y - a.y); if (n < 11) { const [q, z] = R.toScreen(S.x, S.y), rr = (0.34 + 0.05 * Math.sin(t * 3 + h)) * ppm, al = 0.6 * K * clamp((11 - n) / 5, 0, 1), G = x.createRadialGradient(q, z, 0, q, z, rr); G.addColorStop(0, css(c, al)); G.addColorStop(0.5, css(c, al * 0.3)); G.addColorStop(1, css(c, 0)); x.fillStyle = G; x.fillRect(q - rr, z - rr, rr * 2, rr * 2); }
    }
    x.restore();
  }
  // el oído: un arco corto junto al perro, hacia donde suena, que se apaga enseguida. Más cerrado cuanto más cerca; doble si es un motor
  // cómo va el forcejeo, en el suelo alrededor de los dos: un arco fino que se llena según lo domina (enrojece si está a punto de quitárselo de encima) y,
  // si lo tiene del brazo, otro por dentro con lo agarrada que tiene el arma, que se va vaciando. Cuando el hombre cede, detrás del perro se abre una
  // flecha hacia donde hay que tirar, y se cierra con el momento
  duel(x, R, a, dt) {
    const B = a.bit, t = this.g.time, cl = clamp; this.dK = cl((this.dK || 0) + (B ? dt * 6 : -dt * 4), 0, 1); if (B) { const e = Math.min(1, dt * 10); this.dS = (this.dS ?? 0.55) + ((B.s ?? 0.55) - (this.dS ?? 0.55)) * e; const g9 = B.g >= 0 ? B.g : 0; this.dG = this.dGo === B ? this.dG + (g9 - this.dG) * e : g9; this.dGo = B; this.dA = B.g >= 0 ? 1 : Math.max(0, (this.dA || 0) - dt * 1.5); this.dP = [B.o._dx ?? B.o.x, B.o._dy ?? B.o.y, B.w ? 1 : 0]; } if (!this.dK || !this.dP) { this.dS = undefined; this.dA = 0; return; }
    const s = this.dS ?? 0.5, dx = a._dx ?? a.x, dy = a._dy ?? a.y, ppm = R.view0.ppm, [px, py] = R.toScreen((this.dP[0] + dx) / 2, (this.dP[1] + dy) / 2), r = 0.92 * ppm, u = Math.atan2(dy - this.dP[1], dx - this.dP[0]), side = Math.sin(u) > 0.3 ? 1 : -1, A0 = side * Math.PI * 0.5 - 0.95, A1 = A0 + 1.9, bad = cl((0.36 - s) / 0.24, 0, 1), k = this.dK, win = this.dP[2];
    const arc = (R9, w, v, c, al) => { x.lineWidth = w + 2.4; x.strokeStyle = `rgba(12,14,12,${(al * 0.42).toFixed(3)})`; x.beginPath(); x.arc(px, py, R9, A0, A1); x.stroke(); if (v <= 0.01) return; x.lineWidth = w; x.strokeStyle = `rgba(${c},${al.toFixed(3)})`; x.beginPath(); x.arc(px, py, R9, A0, A0 + (A1 - A0) * v); x.stroke(); };
    x.save(); x.lineCap = 'round'; const h9 = B && B.hit ? cl(1 - (t - B.hit.t) / 0.3, 0, 1) : 0; arc(r, 2.4 + bad * Math.abs(Math.sin(t * 9)), s, win ? '150,214,140' : `244,${Math.round(247 - 150 * bad)},${Math.round(240 - 170 * bad)}`, k * 0.9); if (this.dA > 0.02) arc(r - 6.5, 2, this.dG, h9 && B.hit.q ? '255,244,214' : '214,178,110', k * this.dA * 0.95);
    // el momento: la flecha se abre de golpe y se va cerrando; al tirar bien, sale disparada hacia fuera; a destiempo, tiembla en rojo
    const f = B && B.cT ? (t - B.c0) / B.cT : 9, op = f < 1 && B.c0 !== B.cU ? Math.min(1, f * 9) * (1 - 0.65 * f) : 0, al = Math.max(op, h9), bz = h9 && !B.hit.q; if (al > 0.02) { const [qx, qy] = R.toScreen(dx, dy), D = (0.72 + (h9 && !bz ? (1 - h9) * 0.5 : 0.1 * op)) * ppm, w = (0.2 + 0.12 * (op || h9)) * ppm, jt = bz ? Math.sin(t * 60) * 2.5 : 0; x.translate(qx, qy); x.rotate(u); x.translate(D, jt); x.lineJoin = 'round'; for (const [lw, c] of [[5.4, `rgba(12,14,12,${(al * 0.5).toFixed(3)})`], [2.8, bz ? `rgba(226,92,70,${al.toFixed(3)})` : `rgba(255,232,170,${al.toFixed(3)})`]]) { x.lineWidth = lw; x.strokeStyle = c; x.beginPath(); x.moveTo(-w * 0.5, -w); x.lineTo(w * 0.35, 0); x.lineTo(-w * 0.5, w); x.stroke(); } } x.restore();
  }
  ears(x, R, a, L) {
    if (!L || !L.length) return; const t = this.g.time, [px, py] = R.toScreen(a._dx ?? a.x, a._dy ?? a.y), ppm = R.view0.ppm; x.save(); x.lineCap = 'round';
    for (let i = L.length - 1; i >= 0; i--) { const e = L[i], w = t - e.t; if (w > 1.1) { L.splice(i, 1); continue; } const al = Math.min(1, (t - e.t0) * 7 + 0.15) * Math.pow(1 - w / 1.1, 1.3) * (0.55 + 0.45 * e.k), r = (1.05 + w * 0.18) * ppm, d = 0.16 + 0.12 * e.k; for (let j = 0; j < (e.big ? 2 : 1); j++) { x.beginPath(); x.arc(px, py, r + j * 0.13 * ppm, e.an - d, e.an + d); x.strokeStyle = `rgba(12,14,12,${(al * 0.5).toFixed(3)})`; x.lineWidth = 4; x.stroke(); x.strokeStyle = `rgba(244,247,240,${(al * (j ? 0.65 : 1)).toFixed(3)})`; x.lineWidth = 1.8; x.stroke(); } } x.restore();
  }
}
