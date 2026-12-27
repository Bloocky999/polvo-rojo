// El parque móvil de la milicia. Cada vehículo suyo existe desde el principio en un sitio concreto: aparcado en un pueblo, una fábrica, una base o
// una capital. Cuando mandan ayuda, atacan o patrullan, sale uno de esos, con gente de allí, y hace todo el camino por carretera.
//   parado     se ve aparcado al acercarse, siempre en el mismo sitio. Si se destruye o alguien se lo lleva, ya no lo tienen
//   de camino  lejos de los jugadores se calcula por la carretera; al alcance de la vista (`vis`, 300 m como mucho) es un vehículo de verdad que sigue por donde iba
//   salir      si hay alguien cerca, son los propios hombres del sitio los que corren hasta el vehículo, suben y arrancan
//   volver     terminado lo suyo, vuelven a casa y lo aparcan. Si su sitio ha caído, van al más cercano que les quede
// Sin vehículos vienen a pie, y solo desde cerca. Las bases y capitales reponen uno de vez en cuando, nunca con jugadores alrededor.
// Solo piensa en el anfitrión; se guarda en L.s.pool: { id, t: tipo, s: sector, x, y, h, o: 1 si está fuera }
import { dist, clamp, srnd as rnd, RNG } from '../core/util.js';
import { SIZE } from './capital.js';
import { packCar, dressCar } from './roll.js';
const REAL = 300, FAR = 90, SEE = 1900, HOMEFOOT = 1700, REACH = 6500, REST = 420, PACE = { technical: 13, truck: 12, bmp1: 9, pie: 3.4 };
const STOCK = { capital: ['technical', 'truck', 'technical', 'bmp1'], base: ['truck', 'technical', 'bmp1'], fabrica: ['truck'], pueblo: ['technical'] };
const CAR = { c_tech: 'technical', c_truck: 'truck', c_bmp: 'bmp1' }, KIND = { technical: 'c_tech', truck: 'c_truck', bmp1: 'c_bmp' }, NEXT = { bmp1: ['bmp1', 'technical', 'truck'], truck: ['truck', 'technical'], technical: ['technical', 'truck'] };
const len = (R) => R.reduce((s, p, i) => (i ? s + dist(p[0], p[1], R[i - 1][0], R[i - 1][1]) : 0), 0);
const along = (R, d) => { for (let i = 1; i < R.length; i++) { const L = dist(R[i][0], R[i][1], R[i - 1][0], R[i - 1][1]); if (d <= L || i === R.length - 1) { const u = clamp(d / (L || 1), 0, 1); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * u, Math.atan2(R[i][1] - R[i - 1][1], R[i][0] - R[i - 1][0])]; } d -= L; } return [R[0][0], R[0][1], 0]; };
const side = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'este' : 'oeste') : dy > 0 ? 'sur' : 'norte');
export class Pool {
  constructor(L) { this.L = L; this.g = L.g; this.T = L.T; this.live = new Map(); this.C = new Map(); this.rt = REST; }
  get all() { return this.L.s.pool || []; } get(id) { return this.all.find((q) => q.id === id) || null; }
  begin() {
    const s = this.L.s; if (!s.pool) { s.pool = []; let id = 1; for (const S of this.T.secs) if (!this.L.mine(S.id)) for (const t of this.stock(S)) s.pool.push({ id: id++, t, s: S.id, o: 0 }); return; }
    for (const q of s.pool) { q.o = 0; if (this.L.mine(q.s)) this.move(q, null); }
  }
  stock(S) { const L = STOCK[S.t]; if (!L) return []; if (S.t === 'pueblo') return new RNG(S.id * 77 + 3).next() < 0.6 ? L : ['truck']; return S.t === 'base' && /blindados/i.test(S.n) ? [...L, 'bmp1'] : L; }
  // pasa a otro sector: el que se diga o el más cercano que les quede
  move(q, S) { const o = this.L.sec(q.s); S = S || this.T.secs.filter((k) => STOCK[k.t] && !this.L.mine(k.id)).sort((a, b) => dist(a.x, a.y, o.x, o.y) - dist(b.x, b.y, o.x, o.y))[0]; if (!S) { this.lost(q); return; } q.s = S.id; delete q.x; }
  lost(q) { const A = this.all, i = A.indexOf(q), v = this.live.get(q.id); if (i >= 0) A.splice(i, 1); if (v) v.pool = 0; this.live.delete(q.id); }
  // sitios donde aparcar: al borde de las calles y carreteras del sector
  spots(S) {
    let C = this.C.get(S.id); if (C) return C; C = []; const T = this.T, r = S.r, inr = (x, y, m) => x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m, seen = new Set();
    for (const v of T.V) for (const { v: w } of v.adj) { const k = Math.min(v.id, w.id) + '-' + Math.max(v.id, w.id); if (seen.has(k) || (!inr(v.x, v.y, 40) && !inr(w.x, w.y, 40))) continue; seen.add(k); const D = dist(v.x, v.y, w.x, w.y), a = Math.atan2(w.y - v.y, w.x - v.x); for (let d = 6; d < D - 4; d += 8) for (const z of [5.4, -5.4, 7.5, -7.5]) { const x = v.x + Math.cos(a) * d - Math.sin(a) * z, y = v.y + Math.sin(a) * d + Math.cos(a) * z; if (inr(x, y, 34) && T.road(x, y).d > 1.6 && !S.posts.some((p) => dist(p.x, p.y, x, y) < 14)) C.push([x, y, a]); } }
    const R = new RNG(S.id * 313 + 11); for (let i = C.length - 1; i > 0; i--) { const j = (R.next() * (i + 1)) | 0; [C[i], C[j]] = [C[j], C[i]]; } this.C.set(S.id, C); return C;
  }
  // ---------------------------------------------------------------- cada medio segundo
  update(dt) {
    const L = this.L, g = this.g, W = g.world, Z = g.zeus;
    for (const q of this.all.slice()) {
      const v = this.live.get(q.id); if (v) {
        const o = v.driver; if (!g.vehicles.list.includes(v) || v.dead || v.over || (o && o.alive && o.team !== 1)) { this.lost(q); continue; } if (q.o) continue;
        if (L.mine(q.s)) { this.lost(q); continue; } if (L.near(v.x, v.y) > 420 && !W.loadedAt(v.x, v.y) && !v.seats.some((k) => k && k.alive)) { q.car = packCar(v); this.live.delete(q.id); Z.del({ k: 'v', id: v.id }); } continue;
      }
      if (q.o) continue; const S = L.sec(q.s); if (L.mine(q.s)) { if (L.near(S.x, S.y) > 700) this.move(q, null); else this.lost(q); continue; } if (L.near(S.x, S.y) > 700) continue;
      if (q.x !== undefined) { if (W.loadedAt(q.x, q.y)) { const n = Z.vehicle(q.t, q.x, q.y, q.h); if (n) { dressCar(n, q.car); this.own(q, n); } else if ((q.bad = (q.bad || 0) + 1) > 4) { delete q.x; q.bad = 0; } } continue; }
      const used = this.all.filter((k) => k !== q && k.s === q.s && k.x !== undefined); let n = 0; for (const [x, y, a] of this.spots(S)) { if (!W.loadedAt(x, y) || L.near(x, y) < 48 || used.some((k) => dist(k.x, k.y, x, y) < 11)) continue; if (++n > 5) break; const v2 = Z.vehicle(q.t, x, y, a); if (!v2) continue; q.x = +v2.x.toFixed(1); q.y = +v2.y.toFixed(1); q.h = +a.toFixed(2); dressCar(v2, q.car); this.own(q, v2); break; }
    }
    // de tarde en tarde reponen uno, lejos de todos
    if ((this.rt -= dt) < 0) { this.rt = REST; const P = this.T.secs.filter((S) => ['capital', 'base'].includes(S.t) && !L.mine(S.id) && L.near(S.x, S.y) > 1500).map((S) => { const have = this.all.filter((q) => q.s === S.id).map((q) => q.t); return [S, this.stock(S).find((t) => { const i = have.indexOf(t); if (i < 0) return true; have.splice(i, 1); return false; })]; }).filter((p) => p[1]); if (P.length) { const [S, t] = P[(L.R() * P.length) | 0]; this.all.push({ id: 1 + this.all.reduce((m, q) => Math.max(m, q.id), 0), t, s: S.id, o: 0 }); } }
  }
  own(q, v) { v.pool = q.id; this.live.set(q.id, v); }
  // ---------------------------------------------------------------- mandar gente. Devuelve la columna o null si no tienen con qué
  // o: { from: solo de ese sector, not: menos de ese, foot: a pie, max: distancia, wp: orden al llegar, ... lo demás se queda en la columna }
  send(k, tx, ty, o = {}) {
    const L = this.L, { from, not, foot, max = REACH, only, ...rest } = o, roll = L.roll, men = (S, n) => (rest.rein ? roll.stow(roll.muster(roll.kinds('c_squad'), n, S.x, S.y)) : roll.draft(S, n)), base = Object.assign({ k, tx, ty, t: this.g.time, x: 0, y: 0, men: SIZE[k] || 4, col: 1, src: 0, q: 0, d: 0 }, rest);
    const T = foot ? [] : NEXT[CAR[k] || 'truck'], C = []; for (const q of this.all) { const S = L.sec(q.s), n = T.indexOf(q.t); if (q.o || n < 0 || L.mine(q.s) || (from ? q.s !== from : q.s === not) || (only && !only(S))) continue; const D = dist(S.x, S.y, tx, ty); if (!from && (D > max || D < 200)) continue; C.push([D + n * 700, q, S]); } C.sort((a, b) => a[0] - b[0]);
    for (const [, q, S] of C.slice(0, 8)) {
      const v = this.live.get(q.id), near = L.near(S.x, S.y) < REAL + 60; if (v) { if (!CAR[k] && !near) base.men = Math.min(base.men, SIZE[KIND[q.t]]); const w = this.crew(q, v, S, base); if (w) return this.out(w); if (near) continue; } else if (near) continue;
      const a = v ? [v.x, v.y] : q.x !== undefined ? [q.x, q.y] : [S.x, S.y], w = this.trip(Object.assign({}, base, { k: KIND[q.t], q: q.id, src: S.id, men: Math.min(SIZE[KIND[q.t]], CAR[k] ? 9 : base.men, rest.men ?? 9) }), a, q.t); if (!w) continue; const H = men(S, w.men); if (!H) continue; w.H = H; w.men = H.up.length; w.rein = rest.rein; if (v) { q.car = packCar(v); this.live.delete(q.id); v.pool = 0; this.g.zeus.del({ k: 'v', id: v.id }); } q.o = 1; return this.out(w);
    }
    // a pie: solo desde cerca
    if ((CAR[k] && !foot) || rest.rein) return null; const F = this.T.secs.filter((S) => !L.mine(S.id) && (from ? S.id === from : S.id !== not) && dist(S.x, S.y, tx, ty) < HOMEFOOT).sort((a, b) => dist(a.x, a.y, tx, ty) - dist(b.x, b.y, tx, ty)); for (const S of F) { if (L.near(S.x, S.y) < REAL) { const w = this.crew(null, null, S, base); if (w) return this.out(w); continue; } const w = this.trip(Object.assign({}, base, { src: S.id }), [S.x, S.y], 'pie'); if (w) { const H = men(S, w.men); if (!H) continue; w.H = H; w.men = H.up.length; return this.out(w); } } return null;
  }
  out(w) { this.L.waves.push(w); return w; }
  trip(w, a, pace) { const R = this.T.route(a[0], a[1], w.tx, w.ty, pace === 'pie' ? 'foot' : 'wheels'); if (!R || R.length < 2) return null; w.R = [[a[0], a[1]], ...R.map((p) => [p[0], p[1]]), [w.tx, w.ty]]; w.l = len(w.R); w.d = 0; w.pace = pace; [w.x, w.y] = w.R[0]; return w; }
  // con jugadores cerca: los hombres que haya allí mismo, los que no estén ya pegando tiros con alguien delante
  crew(q, v, S, base) {
    const L = this.L, X = v ? v.x : S.x, Y = v ? v.y : S.y, n = Math.min(base.men || 4, v ? this.g.zeus.seatsOf(v).length : 8), H = L.alive(S.id, true).filter((m) => !m.a.asleep && !m.a.veh && !m.a.mount && !m.visible && !m.wave && dist(m.a.x, m.a.y, X, Y) < (v ? 130 : 260)).sort((a, b) => dist(a.a.x, a.a.y, X, Y) - dist(b.a.x, b.a.y, X, Y)).slice(0, n); if (H.length < (v ? 2 : 3)) return null;
    const M = L.men.get(S.id), G = this.g.zeus.adopt(H); if (!G) return null; if (M) M.L = M.L.filter((m) => !H.includes(m)); for (const m of H) { m.wave = 1; m.sec = 0; } const w = Object.assign({}, base, { src: S.id, G, t1: this.g.time, x: X, y: Y, men: H.length, k: q ? KIND[q.t] : base.k, pace: q ? q.t : 'pie' }); if (q) { q.o = 1; w.q = q.id; } this.orders(w); w.made?.(w); return w;
  }
  car(w) { const v = w.q && this.live.get(w.q); return v && !v.dead && !v.over ? v : null; }
  // subir si hay vehículo a mano, ir, y al llegar pelear o quedarse
  orders(w) {
    const G = w.G, v = this.car(w), l = G.lead, k = w.wp || 'sad'; if (!l) return; const ride = v && dist(v.x, v.y, l.a.x, l.a.y) < 160 && G.up.some((m) => m.a.veh !== v); if (ride) G.order({ k: 'getin', vs: [v.id], x: v.x, y: v.y }); // a tomar un sitio se va por saltos y cada grupo por un lado; a una persona o de patrulla, como siempre
    const take = k === 'sad' && (w.atk || w.sec || w.cap || w.pl) && dist(l.a.x, l.a.y, w.tx, w.ty) > 40, same = (o) => o !== w && !o.over && !o.back && o.G && Math.abs(o.tx - w.tx) + Math.abs(o.ty - w.ty) < 60; if (take && w.sd === undefined) { const N = this.L.waves.filter((o) => o !== w && same(o)).map((o) => o.sd); w.sd = [0, 1.45, -1.45, 2.6].find((s) => !N.includes(s)) ?? rnd(-2.6, 2.6); }
    G.order(take ? { k: 'take', x: w.tx, y: w.ty, X: w.tx, Y: w.ty, r: 24, sd: w.sd, mates: () => this.L.waves.filter((o) => o === w || same(o)).map((o) => o.G) } : { k, x: w.tx, y: w.ty }, !!ride); if (k === 'sad') G.order({ k: 'defend', x: w.tx, y: w.ty, r: 24 }, true);
  }
  // ---------------------------------------------------------------- una columna, cada medio segundo
  step(w) {
    const L = this.L, g = this.g, q = w.q ? this.get(w.q) : null; if (w.q && !q) w.q = 0; if (!w.back && this.done(w)) { this.turn(w); if (w.over) return; }
    if (!w.G) { if (w.H && w.H.up.length > w.men) L.roll.trim(w.H, w.men);
      if (!w.arr) { w.d += (PACE[w.pace] || 10) * 0.5; const p = along(w.R, w.d), n = L.near(p[0], p[1]); if (n < 130 && n < L.near(w.x, w.y)) w.d = Math.max(0, w.d - PACE[w.pace] * 0.5); else { w.x = p[0]; w.y = p[1]; w.dir = p[2]; } if (w.d >= w.l) { if (w.back) { this.home(w); return; } w.arr = g.time; } }
      L.roll.carry(w.H, w.x, w.y); this.spot(w, w.l - w.d); const n = L.near(w.x, w.y); if (L.vis(w.x, w.y) < 0 && n >= 110 && g.world.loadedAt(w.x, w.y)) this.show(w); return;
    }
    const G = w.G, l = G.lead, v = this.car(w); if (!l) { if (q) { if (v) this.lost(q); else { const i = this.all.indexOf(q); if (i >= 0) this.all.splice(i, 1); } } w.over = 1; w.dead?.(w); return; }
    w.x = l.a.x; w.y = l.a.y; w.men = G.up.length; const D = dist(w.x, w.y, w.tx, w.ty); w.here = D < 120; if (w.here && !w.arr) w.arr = g.time; this.spot(w, D); this.seen(w);
    if (w.back && D < 26) { this.home(w); return; }
    // si se atascan se les vuelve a mandar; a la cuarta, se quedan donde están
    if (!G.run && !w.here) { w.idle = (w.idle || 0) + 0.5; if (w.idle > 12) { w.idle = 0; if ((w.tries = (w.tries || 0) + 1) > 3) { for (const m of G.ais) m.home = { x: m.a.x, y: m.a.y, dir: m.a.aim }; if (q && v) this.lost(q); w.over = 1; w.G.tag = undefined; return; } this.orders(w); } } else w.idle = 0;
    if (L.vis(w.x, w.y) > FAR && (!v || L.vis(v.x, v.y) > 0)) this.fold(w, q, v);
  }
  // lo suyo ha terminado: el ataque se ha resuelto, el sitio es nuestro, o llevan un buen rato allí
  done(w) { const L = this.L, t = this.g.time; if (w.gone) return false; if (w.atk) return !L.s.atk.includes(w.atk); if (w.cap) { const S = L.sec(w.cap); return L.mine(w.cap) || (w.pl && L.cap.st(w.cap).ph !== 3 && L.cap.st(w.cap).ph !== 2 && t - w.t > 60) || !S; } if (w.sec && L.mine(w.sec)) return true; return !!w.arr && t - w.arr > (w.pat ? 25 : w.sec ? 200 : 260) && !(w.G && w.G.up.some((m) => m.visible)); }
  turn(w) {
    const L = this.L; w.back = 1; w.arr = 0; w.here = false; let S = L.sec(w.src); if (w.sec && !L.mine(w.sec) && STOCK[L.sec(w.sec).t]) S = L.sec(w.sec); if (!S || L.mine(S.id)) S = this.T.secs.filter((k) => (w.q ? STOCK[k.t] : 1) && !L.mine(k.id)).sort((a, b) => dist(a.x, a.y, w.x, w.y) - dist(b.x, b.y, w.x, w.y))[0]; if (!S) { w.over = 1; if (w.H) L.roll.ground(w.H, w.x, w.y); return; }
    const q = w.q && this.get(w.q); if (q && q.s !== S.id) { q.s = S.id; delete q.x; } w.src = S.id; w.tx = q && q.x !== undefined ? q.x : S.x; w.ty = q && q.y !== undefined ? q.y : S.y; w.wp = 'move'; if (w.G) { w.tries = 0; this.orders(w); } else { const n = this.trip(w, [w.x, w.y], w.pace); if (!n) this.home(w); }
  }
  // en casa: el vehículo queda aparcado y la gente pasa a ser de allí
  home(w) { const L = this.L, q = w.q && this.get(w.q), v = this.car(w), S = L.sec(w.src); w.over = 1; if (w.G) { L.roll.join(S, w.G.up); w.G.order({ k: 'out', x: w.x, y: w.y }); w.G.order({ k: 'defend', x: w.x, y: w.y }, true); } else L.roll.settle(S, w.H); w.H = null; if (q) { q.o = 0; if (v) { v.pilot = null; q.x = +v.x.toFixed(1); q.y = +v.y.toFixed(1); q.h = +v.h.toFixed(2); } } }
  // a la vista de alguien: los mismos hombres, en su vehículo tal como estaba
  show(w) {
    const g = this.g, L = this.L, q = w.q && this.get(w.q); if (!w.H || !w.H.up.length) { w.over = 1; if (q) this.lost(q); return; } let v = null; if (q) { v = g.zeus.vehicle(q.t, w.x, w.y, w.dir || 0); if (!v) return; dressCar(v, q.car); } const G = (w.G = L.roll.bring(w.H, w.x, w.y, w.dir || 0, v ? [v] : [])); w.H = null; w.t1 = g.time; for (const m of G.ais) { m.wave = 1; m.sec = 0; } if (v) this.own(q, v); this.orders(w); w.made?.(w);
  }
  fold(w, q, v) {
    const Z = this.g.zeus, L = this.L, H = L.roll.stow(w.G); w.H = H; w.G = null; w.men = H.up.length; if (v) { q.car = packCar(v); this.live.delete(w.q); Z.del({ k: 'v', id: v.id }); } if (w.gone) { if (q) this.lost(q); w.over = 1; const S = L.roll.close(w.x, w.y, w.cap); if (S) L.roll.settle(S, H); else L.roll.ground(H, w.x, w.y); return; }
    if (w.q && !v) { const i = this.all.indexOf(q); if (i >= 0) this.all.splice(i, 1); w.q = 0; w.pace = 'pie'; } if (dist(w.x, w.y, w.tx, w.ty) < 130) { w.arr = w.arr || this.g.time; w.R = w.R || [[w.x, w.y], [w.tx, w.ty]]; w.l = w.l || 1; w.d = w.l; return; } w.arr = 0; if (!this.trip(w, [w.x, w.y], w.pace)) { w.over = 1; L.roll.ground(H, w.x, w.y); }
  }
  // ---------------------------------------------------------------- lo que saben los nuestros: solo lo que alguien ha visto
  seen(w) { if (w.seen) return; const g = this.g, a = (w.G.lead || {}).a; if (!a) return; const v = this.car(w), x = v ? v.x : a.x, y = v ? v.y : a.y; for (const h of [...this.L.humans, ...g.squad.map((m) => m.a)]) if (h.alive && !h.downed && dist(h.x, h.y, x, y) < 190 && g.world.loadedAt(x, y) && g.world.los(h.x, h.y, h.eyeZ || 1.6, x, y, 1.4)) { w.seen = 1; this.L.push = 1; return; } }
  // la gente de un sitio nuestro ve venir una columna y avisa
  spot(w, D) { const L = this.L, a = w.atk; if (w.back || w.told) return; if (a && a.st < 2 && D < SEE) { const Q = L.target(a); w.told = 1; if (!Q) return; a.st = 2; L.push = 1; L.say(`${Q.n}: se acerca milicia por el ${side(w.x - Q.x, w.y - Q.y)}`, 'mal'); } else if (w.pl && D < 380) { w.told = 1; const C = L.waves.filter((k) => k.pl === w.pl); if (!C.some((k) => k !== w && k.told)) L.say(`Vienen por el ${side(w.x - w.tx, w.y - w.ty)}`, 'mal'); } }
  // ---------------------------------------------------------------- consultas
  has(id, T) { return this.all.some((q) => !q.o && q.s === id && T.includes(q.t)); }
  pack() { return this.all.map((q) => { const o = { id: q.id, t: q.t, s: q.s, o: 0 }; if (q.x !== undefined) { o.x = q.x; o.y = q.y; o.h = q.h; } const v = this.live.get(q.id); if (v && !v.dead) o.car = packCar(v); else if (q.car) o.car = q.car; return o; }); }
}
