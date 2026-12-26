// Asalto a un pueblo, a un barrio o a una base por una compañía aliada. Se paran a las afueras, por el lado por el que llegan, y se parten en
// dos: unos cubren desde un sitio con tiro y los otros entran casa por casa, por parejas y habitación por habitación. Cuando los de dentro
// aseguran un edificio, los que cubren avanzan hasta él y se repite. Con todo revisado, van a por quien quede. Es un punto de ruta más de
// sim/zeusGroup.js (k: 'storm', r: el recuadro); ver, disparar y cubrirse sigue siendo cosa de cada soldado.
import { dist, srnd as rnd } from '../core/util.js';
import { roomsOf, bestCell } from '../sim/rooms.js';
const box = (r, x, y) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
const LOOSE = new Set(['alert', 'search', 'investigate', 'suspicious', 'reinforce', 'patrol', 'reposition']);
// dónde se paran antes de entrar: a unos cuarenta metros del borde, por donde vienen
// foes: posiciones enemigas que conviene no tener al lado mientras se preparan. Si las hay por ese lado, se rodea
export function staging(W, r, x, y, off = 42, foes = []) {
  const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, d = box(r, x, y); if (d < off + 12) return [x, y]; let a = Math.atan2(y - cy, x - cx); if (foes.length) { const R = Math.hypot(r[2] - r[0], r[3] - r[1]) / 2 + off; let b = 1e9; const a0 = a; for (const e of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) { const X = cx + Math.cos(a0 + e) * R, Y = cy + Math.sin(a0 + e) * R, s = Math.abs(e) * 40 + foes.reduce((n, p) => n + Math.max(0, 130 - dist(p[0], p[1], X, Y)), 0); if (s < b) { b = s; a = a0 + e; } } } const c = Math.cos(a), s = Math.sin(a), k = Math.min((r[2] - r[0]) / 2 / (Math.abs(c) || 1e-6), (r[3] - r[1]) / 2 / (Math.abs(s) || 1e-6)) + off, X = cx + c * k, Y = cy + s * k; if (W.loadedAt(X, Y)) { const n = W.nearestNav(X, Y, 14); if (n >= 0) return W.navXY(n); } return [X, Y];
}
export class Storm {
  constructor(G, w) { this.G = G; this.g = G.g; this.w = w; this.r = w.r; this.done = new Set(); this.B = null; this.t0 = this.g.time; this.nB = 0; this.ph = 'forma'; this.hunt = 0; this.saw = -99; }
  get foot() { return this.G.up.filter((q) => !q.a.veh && !q.a.asleep); }
  // ---------------------------------------------------------------- mandar a uno a un sitio: si está en pleno tiroteo no se le toca
  free(q, t) { if (q.a.busy || q.a.trans || q.a.mount || q.brg || q.evadeT > t || q.state === 'wounded' || q.state === 'assist' || q.medTarget) return false; const calm = !q.visible && t - (q.lastSeen ?? -99) > (this.pair(q) ? 2.5 : 4); if (q.state === 'combat' || q.state === 'flee' || q.state === 'withdraw') { if (!calm || q.a.supp > 0.6) return false; q.set('idle'); } else if (LOOSE.has(q.state) && !q.visible) { if (q.state === 'reposition' && q.path) return !!calm; q.set('idle'); } return !q.visible; }
  go(q, x, y, dir, t) { q.home = { x, y, dir }; q.hurry = 1; q.route = null; if (!this.free(q, t)) return false; if (dist(q.a.x, q.a.y, x, y) < 0.9) { q.lookAng = dir; return true; } if (!q.path && t > (q.stT || 0)) { q.stT = t + 0.7; q.goto(x, y); } return false; }
  pair(q) { return this.A && this.A.includes(q); }
  // ---------------------------------------------------------------- reparto: la ametralladora y el tirador cubren; si queda poca gente, todos van juntos
  teams() { const L = this.foot, n = L.length, key = L.map((q) => q.a.id).join(); if (key === this.key) return; this.key = key; const rank = (q) => ({ mg: 0, dmr: 1, medic: 2 }[q.role] ?? (q.a.w && q.a.w.belt ? 0 : 5)), S = L.slice().sort((a, b) => rank(a) - rank(b)), k = n < 4 ? 0 : n >> 1; this.O = S.slice(0, k); this.A = S.slice(k); }
  mid(L) { return [L.reduce((s, q) => s + q.a.x, 0) / (L.length || 1), L.reduce((s, q) => s + q.a.y, 0) / (L.length || 1)]; }
  // ---------------------------------------------------------------- qué casa toca: la que tenga dentro a alguien visto; si no, la más cercana
  next() {
    const g = this.g, W = g.world, [x, y] = this.mid(this.A), K = this.foot.map((q) => q.know).filter((k) => k && g.time - k.t < 25); let b = null; W.bld.forEach((B, id) => { if (!B || !B.rects || !B.rects.length || this.done.has(id)) return; const q = B.rects[0], cx = (q[0] + q[2]) / 2, cy = (q[1] + q[3]) / 2; if (box(this.r, cx, cy) > 3) return; const s = dist(cx, cy, x, y) - (K.some((k) => box(q, k.x, k.y) < 2) ? 40 : 0); if (!b || s < b.s) b = { s, id, x: cx, y: cy, q }; });
    if (!b) return null; const R = roomsOf(g, b.id); this.done.add(b.id); if (!R || !R.in.length) return this.next(); const T = [], seen = new Set(), Q = [-1]; while (Q.length) { const c = Q.shift(), D = R.doors.filter((d) => d.a === c || d.b === c).sort((p, q) => (c < 0 ? dist(p.x, p.y, x, y) - dist(q.x, q.y, x, y) : 0)); for (const d of D) { const o = d.a === c ? d.b : d.a; if (o < 0 || seen.has(o)) continue; seen.add(o); T.push({ id: o, d }); Q.push(o); if (c < 0) break; } } if (!T.length) return this.next(); return Object.assign(b, { R, T, i: 0, t: g.time, in: 0, J: new Map() });
  }
  // el trozo más cercano que aún no está cargado (los jugadores están lejos de él): se avanza hacia allí y, si no se puede, se espera
  dark() { const W = this.g.world, [x, y] = this.mid(this.foot), r = this.r; let b = null; for (let Y = r[1] + 2; Y < r[3]; Y += 16) for (let X = r[0] + 2; X < r[2]; X += 16) { if (W.loadedAt(X, Y)) continue; const d = dist(X, Y, x, y); if (!b || d < b[2]) b = [X, Y, d]; } return b; }
  wait(p, L, t) { if (t < (this.wT || 0)) { for (const q of L) this.go(q, q.home.x, q.home.y, q.home.dir, t); return; } this.wT = t + 5; const W = this.g.world, [x, y] = this.mid(L), a = Math.atan2(p[1] - y, p[0] - x), k = Math.min(p[2], 22); L.forEach((q, i) => { const o = (i - (L.length - 1) / 2) * 3, n = W.nearestNav(x + Math.cos(a) * k - Math.sin(a) * o, y + Math.sin(a) * k + Math.cos(a) * o, 6), s = n >= 0 ? W.navXY(n) : [q.a.x, q.a.y]; if (q.path) q.path = null; this.go(q, s[0], s[1], a + (i % 3 - 1) * 0.5, t); }); }
  // sitios con tiro a la casa, del lado desde el que vienen, separados y a ser posible a cubierto
  cover(B) {
    const g = this.g, W = g.world, [x, y] = this.mid(this.O), a0 = Math.atan2(y - B.y, x - B.x), P = [], e = B.T[0].d; for (let k = 0; k < 40; k++) { const a = a0 + rnd(-1.25, 1.25), r = rnd(13, 34), n = W.nearestNav(B.x + Math.cos(a) * r, B.y + Math.sin(a) * r, 3); if (n < 0) continue; const [X, Y] = W.navXY(n); if (!W.los(X, Y, 1.5, e.x + (X - e.x) * 0.08, e.y + (Y - e.y) * 0.08, 1.4)) continue; P.push([(W.los(B.x, B.y, 1.5, X, Y, 0.7) ? 0 : 2.5) - dist(X, Y, x, y) * 0.07 - Math.abs(r - 20) * 0.05, X, Y]); }
    P.sort((p, q) => q[0] - p[0]); this.OP = new Map(); const used = []; for (const q of this.O) { const p = P.find((c) => used.every((u) => dist(u[1], u[2], c[1], c[2]) > 3.5)) || P[0]; if (p) used.push(p); this.OP.set(q, p ? [p[1], p[2], Math.atan2(e.y - p[2], e.x - p[1])] : [q.a.x, q.a.y, Math.atan2(e.y - q.a.y, e.x - q.a.x)]); }
  }
  // ---------------------------------------------------------------- cada cuarto de segundo
  step() {
    const g = this.g, t = g.time, W = g.world, L = this.foot; if (!L.length) return; this.teams(); if (L.some((q) => q.visible)) this.saw = t; if (t - this.t0 > 900) { this.end(); return; } const cx = (this.r[0] + this.r[2]) / 2, cy = (this.r[1] + this.r[3]) / 2;
    if (this.ph === 'forma') { // un momento en las afueras: se abren en línea mirando al sitio
      if (!this.fT) { this.fT = t; const [x, y] = this.mid(L), a = Math.atan2(cy - y, cx - x); L.forEach((q, i) => { const o = (i - (L.length - 1) / 2) * 4.2, n = W.nearestNav(x - Math.sin(a) * o, y + Math.cos(a) * o, 4), p = n >= 0 ? W.navXY(n) : [q.a.x, q.a.y]; q.home = { x: p[0], y: p[1], dir: a + (i % 3 - 1) * 0.35 }; }); } for (const q of L) this.go(q, q.home.x, q.home.y, q.home.dir, t); if (t - this.fT > 7) this.ph = 'casas'; return; }
    if (this.ph === 'casas') {
      let B = this.B; if (!B || B.i >= B.T.length || t - B.t > 100) { if (B) this.nB++; B = this.B = this.next(); if (!B) { const p = this.dark(); if (p) this.wait(p, L, t); else this.ph = 'caza'; return; } this.cover(B); }
      for (const q of this.O) { const p = this.OP.get(q); if (p) this.go(q, p[0], p[1], p[2] + Math.sin(t * 0.5 + q.a.id) * 0.25, t); }
      const A = this.A; if (!B.in) { // se juntan junto a la puerta, a los lados, y esperan a que los otros estén cubriendo
        const d = B.T[0].d, s = d.a < 0 ? -1 : 1; let near = 0; A.forEach((q, i) => { const u = (i % 2 ? 1 : -1) * (d.w / 2 + 0.6 + (i >> 1) * 0.9), n = W.nearestNav(d.x + d.n[0] * s * 0.9 + d.n[1] * u, d.y + d.n[1] * s * 0.9 + d.n[0] * u, 3), p = n >= 0 ? W.navXY(n) : [d.x, d.y]; this.go(q, p[0], p[1], Math.atan2(d.y - p[1], d.x - p[0]), t); if (dist(q.a.x, q.a.y, d.x, d.y) < 4.5) near++; });
        const set = this.O.filter((q) => { const p = this.OP.get(q); return !p || q.state === 'combat' || dist(q.a.x, q.a.y, p[0], p[1]) < 3; }).length; if ((near >= Math.min(2, A.length) && (set >= this.O.length * 0.5 || t - B.t > 16)) || t - B.t > 38) { B.in = 1; B.rt = t; } return; }
      this.rooms(B, A, t); return;
    }
    // caza: lo que quede dentro del recuadro. Van dos grupos, cada uno a por el que tenga más cerca
    const F = g.hostiles.filter((h) => h.a.alive && !h.a.downed && !h.a.gone && !h.surr && box(this.r, h.a.x, h.a.y) < 14).map((h) => h.a); if (!F.length || (this.hunt = this.hunt || t, t - this.hunt > 150)) { this.end(); return; } [this.O, this.A].forEach((T, k) => { if (!T.length) return; const [x, y] = this.mid(T), o = F.slice().sort((p, q) => dist(p.x, p.y, x, y) - dist(q.x, q.y, x, y))[Math.min(k, F.length - 1)]; T.forEach((q, i) => { const a = Math.atan2(y - o.y, x - o.x) + (i - (T.length - 1) / 2) * 0.5, n = W.nearestNav(o.x + Math.cos(a) * 4, o.y + Math.sin(a) * 4, 4); if (n < 0) return; const p = W.navXY(n); if (q.path && dist(q.home.x, q.home.y, p[0], p[1]) > 5) q.path = null; this.go(q, p[0], p[1], Math.atan2(o.y - p[1], o.x - p[0]), t); }); });
  }
  // dentro: cada pareja a una habitación, uno a cada lado, y a la siguiente cuando no se ve a nadie
  rooms(B, A, t) {
    const W = this.g.world, P = []; for (let i = 0; i < A.length; i += 2) P.push(A.slice(i, i + 2)); if (P.length > 1 && P[P.length - 1].length < 2) P[P.length - 2].push(...P.pop());
    P.forEach((T, k) => { let j = B.J.get(k); if (!j || j.ok) { const q = B.T.find((r) => !r.st); if (!q) { if (!j) return; if (!B.T.some((r) => r.st === 1)) B.i = B.T.length; return; } q.st = 1; const R = B.R.rooms[q.id], d = q.d, u = []; for (let i = 0; i < T.length; i++) { const c = bestCell(W, R, (x, y) => Math.min(3.2, dist(x, y, d.x, d.y)) + u.reduce((s, p) => s + Math.min(3, dist(x, y, p[0], p[1])), 0) * 0.8 - (Math.abs((x - d.x) * d.n[1] + (y - d.y) * d.n[0]) < d.w * 0.5 ? 1.5 : 0)); u.push(c || [R.cx, R.cy]); } j = { q, R, u, t, at: 0 }; B.J.set(k, j); }
      let at = 0; T.forEach((q, i) => { const p = j.u[i] || j.u[0]; if (this.go(q, p[0], p[1], Math.atan2(j.R.cy - p[1], j.R.cx - p[0]) + (i ? 0.4 : -0.4), t) || dist(q.a.x, q.a.y, p[0], p[1]) < 1.2) at++; }); const see = T.some((q) => q.visible); if (at >= Math.min(T.length, 2) && !see) j.at = j.at || t; else if (see) j.at = 0; if ((j.at && t - j.at > 0.7) || (t - j.t > 14 && !see) || t - j.t > 40) { j.ok = 1; j.q.st = 2; } });
    if (B.T.every((r) => r.st === 2)) B.i = B.T.length;
  }
  end() { this.over = 1; }
  // para el mapa y para la radio
  get txt() { return this.ph === 'casas' ? 'casa por casa' : this.ph === 'caza' ? 'a por los que quedan' : 'preparando el asalto'; }
}
export const stormFor = (G, w) => w.S || (w.S = new Storm(G, w));
