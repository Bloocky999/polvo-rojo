// El mando local de la milicia en la Reconquista: lo que hay por encima de cada célula (sim/cell.js) y de cada hombre (sim/ai.js).
//   defender   al haber contacto en un sector no acuden todos ni se quedan mirando: los más cercanos fijan, una o dos células rodean, el resto se aposta entre
//              el enemigo y el centro (ventanas, esquinas, muros bajos), separados y mirando hacia él; alguien se queda guardando el otro lado
//   tomar      los que vienen a por un sitio se paran a las afueras, cada grupo por un lado, y avanzan por saltos: media célula cubre y la otra corre de
//              cobertura en cobertura. Al llegar no se amontonan: se reparten por el sitio mirando hacia fuera
//   vehículos  los armados buscan en la calle un sitio desde el que se vea al enemigo, tiran un rato y cambian; si les dan, se quitan de en medio
// Solo lo ejecuta el anfitrión. Nadie sabe más de lo que ha visto u oído alguno de los suyos.
import { dist, clamp, srnd as rnd, S as RG } from '../core/util.js';
const CALM = { idle: 1, patrol: 1, suspicious: 1, investigate: 1, alert: 1, search: 1 };
const able = (m) => m.a.alive && !m.a.downed && !m.a.asleep && !m.a.gone && !m.a.mount && !m.a.veh && !m.a.trans && !m.a.mort && !m.a.captive && !m.brg && !m.tube && !m.goMount;
// ---------------------------------------------------------------- puestos
// n sitios alrededor de (x, y) desde los que defender. th: de dónde viene el enemigo; sin él, cada uno mira hacia fuera
export function posts(W, x, y, R, n, th, inn = 0) {
  const C = [], a0 = th ? Math.atan2(th.y - y, th.x - x) : 0; for (let i = 0; i < 40 + n * 8; i++) {
    const an = i * 2.4 + rnd(0, 0.6), r = R * Math.sqrt((i + 0.5) / (40 + n * 8)), c = W.nearestNav(x + Math.cos(an) * r, y + Math.sin(an) * r, 2); if (c < 0) continue; const [X, Y] = W.navXY(c); if (C.some((q) => dist(q.x, q.y, X, Y) < 1.6)) continue;
    // dos de cada tres miran al enemigo; los demás, a los lados y atrás
    const k = C.length % 6, dir = th ? (k < 4 ? Math.atan2(th.y - Y, th.x - X) : a0 + (k === 4 ? 1.5 : -1.5)) : Math.atan2(Y - y, X - x) + rnd(-0.3, 0.3), c1 = Math.cos(dir), s1 = Math.sin(dir), roof = W.indoor(X, Y); let look = 0; for (const e of [7, 16, 30]) { if (!W.losHard(X, Y, 1.45, X + c1 * e, Y + s1 * e, 1.2)) break; look++; }
    const low = !W.losHard(X + c1 * 9, Y + s1 * 9, 1.5, X, Y, 0.7), s = look * 1.3 + (low && look ? 2.6 : 0) + (roof ? (look > 1 ? 1.6 : -2.5) + inn : 0) + rnd(0, 0.6); C.push({ x: X, y: Y, dir, s, look, low });
  }
  C.sort((p, q) => q.s - p.s); const O = []; for (const g of [5, 3, 1.6]) for (const c of C) { if (O.length >= n) return O; if (!O.includes(c) && O.every((q) => dist(q.x, q.y, c.x, c.y) >= g)) O.push(c); } return O;
}
// los reparte: las armas pesadas, donde más se ve; los demás, el más cercano
export function man(L, P, t, k) {
  P = P.slice(); for (const m of L.slice().sort((a, b) => (b.heavyW ? 1 : 0) - (a.heavyW ? 1 : 0))) { if (!P.length) break; let b = 0, bs = -1e9; P.forEach((p, i) => { const s = (m.heavyW ? p.look * 4 : 0) - dist(p.x, p.y, m.a.x, m.a.y) * 0.25; if (s > bs) { bs = s; b = i; } }); const p = P.splice(b, 1)[0];
    m.home = { x: p.x, y: p.y, dir: p.dir }; m.lookAng = p.dir; m.hurry = 1; m.nook = null; if (m.a.act && ['smoke', 'chat', 'radio'].includes(m.a.act.type)) m.a.act = null; if (k && !m.friendly) { m.post = { x: p.x, y: p.y, t: t + rnd(70, 110) }; if (m.state !== 'alert') m.set('alert'); m.alertT = rnd(60, 95); m.alertGoal = null; m.defend = { x: k.x, y: k.y }; m.stateT = 1.1; m.coverLow = p.low; m.path = null; } }
}
// dónde prepararse antes de entrar: por ese lado, a 30–90 m del borde y donde desde dentro no se les vea; si puede ser, tras una casa o un desnivel
export function stage(W, X, Y, r, an) {
  let b = null; for (let i = 0; i < 46; i++) { const a = an + rnd(-0.55, 0.55), d = r + rnd(28, 88), n = W.nearestNav(X + Math.cos(a) * d, Y + Math.sin(a) * d, 5); if (n < 0) continue; const [x, y] = W.navXY(n); let see = 0; for (const [u, v] of [[0, 0], [r * 0.7, 0], [-r * 0.7, 0], [0, r * 0.7], [0, -r * 0.7]]) if (W.losHard(X + u, Y + v, 1.6, x, y, 1.1)) see++; const s = -see * 1.6 - Math.abs(d - r - 50) * 0.02 - (W.indoor(x, y) ? 3 : 0); if (!b || s > b[0]) b = [s, x, y]; } return b && [b[1], b[2]];
}
// ---------------------------------------------------------------- calles
export function onRoad(T, x, y, far = 80) {
  let b = null; for (const v of (T && T.V) || []) { if (Math.abs(v.x - x) > 260 || Math.abs(v.y - y) > 260) continue; for (const { v: w } of v.adj) { const dx = w.x - v.x, dy = w.y - v.y, u = clamp(((x - v.x) * dx + (y - v.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), X = v.x + dx * u, Y = v.y + dy * u, d = dist(X, Y, x, y); if (d < far && (!b || d < b[0])) b = [d, X, Y]; } } return b && [b[1], b[2]];
}
function street(T, x, y, R) { const L = []; for (const v of T.V) { if (Math.abs(v.x - x) > R + 90 || Math.abs(v.y - y) > R + 90) continue; for (const { v: w } of v.adj) { if (w.id < v.id && Math.abs(w.x - x) <= R + 90 && Math.abs(w.y - y) <= R + 90) continue; const D = dist(v.x, v.y, w.x, w.y), n = Math.max(1, Math.floor(D / 9)); for (let i = 0; i <= n; i++) { const X = v.x + (w.x - v.x) * i / n, Y = v.y + (w.y - v.y) * i / n; if (dist(X, Y, x, y) < R) L.push([X, Y]); } } } return L; }
// un vehículo armado con su gente: dónde ponerse. Se decide cada segundo y pico
export function gunCar(g, v, crew, dt) {
  const T = g.terr, V = g.vehicles, t = g.time, o = v.driver, S = v.tac || (v.tac = { t: 0, at: t, blind: 0, hp: 0, st: 'tira' }); if (!T || !o || !o.alive || o.human || (S.t -= dt) > 0) return; S.t = 1.3; let k = null; for (const m of crew) { const q = m.know; if (q && t - q.t < 30 && (!k || q.t > k.t)) k = q; } const hp = Object.values(v.hp).reduce((s, q) => s + Math.max(0, q), 0), hit = S.hp - hp > 0.06; S.hp = hp; if (v.pilot) { if (hit) S.hurt = t; return; } if (!k) return;
  const W = g.world, D = dist(v.x, v.y, k.x, k.y), sees = W.los(v.x, v.y, 2.1, k.x, k.y, 1.2); S.blind = sees ? 0 : S.blind + 1.3; if (hit) S.hurt = t; const go = (f, max) => { let b = null; for (const [x, y] of street(T, v.x, v.y, 85)) { const d = dist(x, y, v.x, v.y), e = dist(x, y, k.x, k.y); if (d < 12 || e < 24 || !W.loadedAt(x, y) || V.list.some((u) => u !== v && !u.asleep && dist(u.x, u.y, x, y) < 9)) continue; const s = f(x, y, d, e); if (s !== null && (!b || s > b[0])) b = [s, x, y]; } if (!b || !V.driveTo(v, b[1], b[2], { max })) return false; S.at = t; S.n = (S.n || 0) + 1; return true; };
  const eye = (x, y) => W.los(x, y, 2.1, k.x, k.y, 1.2);
  // les están dando: a donde no les vean
  if (S.hurt && t - S.hurt < 4 && t - S.at > 4 && S.st !== 'tapa') { S.hurt = 0; if (go((x, y, d, e) => (eye(x, y) ? null : 3 - d * 0.05 + Math.min(2, (e - D) * 0.04)), 12)) { S.st = 'tapa'; S.wait = t + rnd(9, 16); } return; }
  if (S.st === 'tapa' && t < S.wait) return; if (sees && t - S.at < (S.for || (S.for = rnd(15, 26)))) return; if (!sees && S.blind < 5 && S.st !== 'tapa') return;
  // sitio con tiro, ni encima ni en la otra punta, y que no sea el mismo de antes
  if (t - (S.no || 0) > 7) { if (go((x, y, d, e) => (e > 95 || !eye(x, y) ? null : 3 - Math.abs(e - (v.def.body.ifv ? 55 : 48)) * 0.05 - d * 0.03 + rnd(0, 0.8)), 10)) { S.st = 'tira'; S.for = rnd(15, 26); } else S.no = t; }
}
// ---------------------------------------------------------------- tomar un sitio por saltos. Punto de ruta «take» de sim/zeusGroup.js
export class Take {
  constructor(G, w) { this.G = G; this.g = G.g; this.w = w; this.t0 = this.g.time; this.ph = 'forma'; this.saw = -99; this.k = 0; this.over = 0; }
  get foot() { return this.G.up.filter((q) => !q.a.veh && !q.a.asleep); }
  free(q, t) { if (q.a.busy || q.a.trans || q.a.mount || q.brg || q.state === 'wounded' || q.state === 'assist' || q.rpgShot) return false; if (q.visible || t - (q.lastSeen ?? -99) < 3.5) return false; if (['combat', 'flee', 'withdraw', 'reposition'].includes(q.state)) { if (q.a.supp > 0.6 || (q.path && q.state !== 'combat')) return false; q.set('idle'); } else if (q.state !== 'idle') q.set('idle'); return true; }
  go(q, t) { const h = q.home; q.hurry = 1; q.route = null; q.post = null; if (!this.free(q, t)) return; if (dist(q.a.x, q.a.y, h.x, h.y) < 1) { q.lookAng = h.dir + Math.sin(t * 0.5 + q.a.id) * 0.3; return; } if (!q.path && t > (q.stT || 0)) { q.stT = t + 0.8; if (!q.goto(h.x, h.y)) q.home = { x: q.a.x, y: q.a.y, dir: h.dir }; } }
  mid(L) { return [L.reduce((s, q) => s + q.a.x, 0) / L.length, L.reduce((s, q) => s + q.a.y, 0) / L.length]; }
  step() {
    const g = this.g, t = g.time, W = g.world, w = this.w, L = this.foot; if (!L.length || t - this.t0 > 420) { this.over = 1; return; } if (L.some((q) => q.visible)) this.saw = t; const [x, y] = this.mid(L), D = dist(x, y, w.X, w.Y), a = Math.atan2(w.Y - y, w.X - x);
    if (this.ph === 'forma') { // se abren y esperan a los otros grupos
      if (!this.f0) { this.f0 = t; L.forEach((q, i) => { const o = (i - (L.length - 1) / 2) * 4.5, n = W.nearestNav(x - Math.sin(a) * o, y + Math.cos(a) * o, 4), p = n >= 0 ? W.navXY(n) : [q.a.x, q.a.y]; q.home = { x: p[0], y: p[1], dir: a + (i % 3 - 1) * 0.3 }; }); } for (const q of L) this.go(q, t); const M = (w.mates ? w.mates() : []).filter((G) => G !== this.G), late = M.some((G) => G.up.length && G.wp && G.wp.k === 'take' && !G.wp.arr); if (t - this.f0 < 6 || (late && t - this.f0 < 50 && t - this.saw > 5)) return; this.ph = 'salto'; }
    if (D < Math.max(9, (w.r || 20) * 0.45) || (t - this.saw > 60 && D < (w.r || 20) + 6)) { this.over = 1; return; }
    // con el enemigo delante manda la célula (fijar, rodear); en cuanto afloja se sigue
    if (t - this.saw < 4 || L.filter((q) => ['combat', 'reposition'].includes(q.state) && (q.visible || q.a.supp > 0.5)).length > L.length / 2) { this.mv = null; return; }
    if (this.mv) { const M = this.mv.filter((q) => L.includes(q)); if (M.some((q) => dist(q.a.x, q.a.y, q.home.x, q.home.y) > 2.5) && t - this.mt < 13) { for (const q of L) this.go(q, t); return; } }
    // le toca al otro equipo: 16–26 m más adelante, cada uno a su cobertura
    const S = L.slice().sort((p, q) => (q.heavyW ? 1 : 0) - (p.heavyW ? 1 : 0) || p.a.id - q.a.id), n = S.length < 3 ? S.length : S.length >> 1, A = this.k++ % 2 ? S.slice(0, S.length < 3 ? n : S.length - n) : S.slice(S.length < 3 ? 0 : S.length - n), [mx, my] = this.mid(A), f = Math.min(dist(mx, my, w.X, w.Y), rnd(16, 26) + 7), an = Math.atan2(w.Y - my, w.X - mx) + rnd(-0.3, 0.3), P = [];
    for (const q of A) { let b = null; for (let i = 0; i < 18; i++) { const c = W.nearestNav(mx + Math.cos(an) * f + rnd(-9, 9), my + Math.sin(an) * f + rnd(-9, 9), 3); if (c < 0) continue; const [X, Y] = W.navXY(c); if (P.some((p) => dist(p[0], p[1], X, Y) < 3)) continue; const low = !W.losHard(X + Math.cos(an) * 9, Y + Math.sin(an) * 9, 1.5, X, Y, 0.7), s = (low ? 3 : 0) + (W.losHard(X, Y, 1.45, X + Math.cos(an) * 15, Y + Math.sin(an) * 15, 1.2) ? 1.2 : 0) - dist(X, Y, w.X, w.Y) * 0.06 - dist(X, Y, q.a.x, q.a.y) * 0.02; if (!b || s > b[0]) b = [s, X, Y, low]; } if (!b) continue; P.push([b[1], b[2]]); q.home = { x: b[1], y: b[2], dir: an + rnd(-0.4, 0.4) }; q.coverLow = b[3]; q.path = null; }
    for (const q of L) if (!A.includes(q)) { q.home = { x: q.a.x, y: q.a.y, dir: Math.atan2(w.Y - q.a.y, w.X - q.a.x) + rnd(-0.5, 0.5) }; q.path = null; } this.mv = A; this.mt = t; for (const q of L) this.go(q, t); if (A[0] && RG.next() < 0.6) A[0].say('move', 0.6);
  }
}
// ---------------------------------------------------------------- defender un sector
const DELAY = { recluta: 14, veterano: 7, elite: 4 };
export class Staff {
  constructor(L) { this.L = L; this.g = L.g; this.S = new Map(); }
  // M: los del sector que siguen en pie. C: el centro que hay que conservar
  defend(S, M, C, dt) {
    const g = this.g, t = g.time, W = g.world; let q = this.S.get(S.id); if (!q) this.S.set(S.id, (q = { t: 0, n0: 0, k: null, on: 0, sq: new Map(), rf: -99 })); if ((q.t -= dt) > 0) return; q.t = 2; q.n0 = Math.max(q.n0, M.length);
    let k = null; for (const m of M) { const c = m.know; if (c && t - c.t < 14 && (c.seen || c.conf >= 0.3) && (!k || c.t + (c.seen ? 6 : 0) > k.t + (k.seen ? 6 : 0))) k = c; } if (!k) { if (q.on && t - q.last > 60) { q.on = 0; q.sq.clear(); } return; } if (!q.on) { q.on = 1; q.go = t + (DELAY[g.diff] || 7); } q.last = t; if (t < q.go) return;
    const G = new Map(); for (const m of M) if (able(m)) { const s = G.get(m.squad) || []; s.push(m); G.set(m.squad, s); } const calm = [...G].filter(([s, L]) => !s.engaged && s.phase !== 'hide' && L.every((m) => CALM[m.state] && !m.visible)).map(([s, L]) => ({ s, L, d: Math.min(...L.map((m) => dist(m.a.x, m.a.y, k.x, k.y))) })).sort((a, b) => a.d - b.d); if (!calm.length) return;
    const weak = M.length < q.n0 * 0.4, hot = [...G.keys()].filter((s) => s.engaged);
    // rodear: una célula cada tanto, nunca más de dos a la vez, y solo si queda gente detrás
    if (!weak && calm.length > 1 && hot.length && t - q.rf > 14) { const c = calm.find((o) => o.d > 22 && o.d < 190 && o.L.length > 1 && !(q.sq.get(o.s) || {}).rf), act = [...q.sq.values()].filter((o) => o.rf && t - o.t < 50).length; if (c && act < 2) { q.rf = t; q.sq.set(c.s, { t, rf: 1, x: k.x, y: k.y }); c.s.qrfFor = hot[0]; c.s.qrfS = act ? -(q.sd || 1) : (q.sd = RG.next() < 0.5 ? 1 : -1); for (const m of c.L) { m.post = null; m.reinforce({ x: k.x, y: k.y, t: k.t, seen: false, conf: 0.5 }, 0); } c.L[0].say('move', 0.8); return; } }
    // apostarse: una célula por vuelta (elegir sitios cuesta). La más lejana se queda donde está, por si vienen por detrás
    const keep = calm.length > 3 ? calm[calm.length - 1].s : null; for (const o of calm) { if (o.s === keep) continue; const e = q.sq.get(o.s); if (e && t - e.t < 45 && dist(e.x, e.y, k.x, k.y) < 32) continue; const D = dist(k.x, k.y, C.x, C.y), f = weak ? 1 : clamp(clamp(D * 0.45, 24, 52) / (D || 1), 0, 1), i = e ? e.i : q.i = (q.i || 0) + 1, an = Math.atan2(C.y - k.y, C.x - k.x), sd = weak ? 0 : [0, 22, -22, 11, -11][i % 5], cx = k.x + (C.x - k.x) * f - Math.sin(an) * sd, cy = k.y + (C.y - k.y) * f + Math.cos(an) * sd; if (!W.loadedAt(cx, cy)) continue;
      const P = posts(W, cx, cy, weak ? 16 : 18, o.L.length, k, weak ? 2 : 0); q.sq.set(o.s, { t, x: k.x, y: k.y, i }); if (P.length) man(o.L, P, t, k); return; }
  }
}
