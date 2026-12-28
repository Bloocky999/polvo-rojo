// Tráfico de vecinos en Karzhán y controles de carretera.
//   Coches. Cada pueblo tiene los suyos, siempre los mismos, con el mismo dueño al volante. Uno sale de donde está aparcado, hace todo el camino por carretera
//   hasta otro sitio, se queda allí un rato y vuelve. Lejos se calcula por la carretera; donde hay terreno cargado es un coche de verdad, que entra en escena
//   por el borde, nunca delante de nadie. Si hay jugadores donde está aparcado, el dueño sale andando de una casa, sube y arranca; y al llegar se mete en
//   otra. Coche destruido o dueño muerto es un coche menos para siempre. De noche casi no circulan, y con las luces puestas.
//   Al volante. Paran si se les encañona o se les pone alguien delante; con tiros cerca dan la vuelta o pisan a fondo.
//   Controles. Se montan desde el mapa sobre una carretera, con un vehículo nuestro al lado (el material va en él). Quien llega se para antes de la barrera. Se
//   registra con F por el maletero y se le deja seguir por la ventanilla. Si solo hay soldados, lo hacen ellos y avisan; si no hay nadie, esperan un poco y pasan.
//   Unos pocos llevan algo a la milicia: armas, cohetes o dinero. Esos a veces dan la vuelta al ver el control, y alguno se lo salta. Pillarlos le quita gente y
//   munición al sitio adonde iban. Tener a la gente parada mucho rato molesta en su pueblo; ir ligeros, se agradece.
// Solo piensa en el anfitrión; se guarda en L.s.tr (coches) y L.s.ctl (controles). A los demás les llega con el estado de la guerra (warView.ctl).
import { dist, clamp, angDiff, srnd as rnd, S as RG, RNG } from '../core/util.js';
import { CivilAI, civName } from './civil.js';
import { near } from './spatial.js';
import { packCar, dressCar } from '../war/roll.js';
const FLEET = { pueblo: 2, capital: 8, fabrica: 1 }, PACE = 11.5, MAX = 9, OUT = 250, LINE = 11, FAR = 2600, WHAT = { armas: ['Dos fusiles y cargadores debajo de los asientos', 1, 26], cohetes: ['Cohetes de RPG envueltos en una manta', 1, 34], dinero: ['Un fajo de billetes cosido al asiento: paga de la milicia', 0, 30] };
const len = (R) => R.reduce((s, p, i) => (i ? s + dist(p[0], p[1], R[i - 1][0], R[i - 1][1]) : 0), 0);
const along = (R, d) => { for (let i = 1; i < R.length; i++) { const L = dist(R[i][0], R[i][1], R[i - 1][0], R[i - 1][1]); if (d <= L || i === R.length - 1) { const u = clamp(d / (L || 1), 0, 1); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * u, Math.atan2(R[i][1] - R[i - 1][1], R[i][0] - R[i - 1][0]), i]; } d -= L; } return [R[0][0], R[0][1], 0, 1]; };
const project = (R, x, y) => { let b = 0, bd = 1e9, s = 0; for (let i = 1; i < R.length; i++) { const dx = R[i][0] - R[i - 1][0], dy = R[i][1] - R[i - 1][1], l = Math.hypot(dx, dy), u = l ? clamp(((x - R[i - 1][0]) * dx + (y - R[i - 1][1]) * dy) / (l * l), 0, 1) : 0, d = dist(x, y, R[i - 1][0] + dx * u, R[i - 1][1] + dy * u); if (d < bd) { bd = d; b = s + l * u; } s += l; } return b; };

// el dueño del coche: un vecino como los demás, que además conduce
export class DriverAI extends CivilAI {
  constructor(T, a, h, q, seat) { super(T.g, a, h, T.g.civil.sq); this.T = T; this.q = q; this.seat = seat; this.mode = ''; this.zeus = 1; this.wt = 0; }
  scare(f, o, pin) { const a = this.a; if (!a.veh && !a.trans) { super.scare(f, o, pin); return; } if (!a.alive) return; this.fear = Math.max(this.fear, clamp(f / this.brave, 0, 1)); this.bad = this.g.time; if (o && Number.isFinite(o.x)) this.src = { x: o.x, y: o.y }; if (pin) this.fear = 1; }
  onHit(res, by) { this.scare(1, by, true); if (this.a.health.bleeds.length) this.cry('pain'); }
  update(dt) {
    const a = this.a; if (!a.veh && !a.trans) { super.update(dt); return; } if (!a.alive) return; a.health.update(dt, 0.9); if (a.health.dead) { a.die(a.aim, a.lastBy || null); return; } if (!a.downed && (a.health.blood < 3400 || a.health.p.thorax < 22)) a.downed = true; this.fear = Math.max(0, this.fear - dt * 0.03); a.updateAct(dt); if (a.downed || a.trans) return;
    if ((this.wt -= dt) <= 0) { this.wt = 0.2; if (a.seat === 0) this.T.wheel(this, a.veh); else if (this.mode === 'fuera' && a.veh.speed < 0.5) this.g.vehicles.leave(a); }
  }
  think() { if (this.mode === 'preso') { this.path = null; if (!this.a.act) this.a.startAct('hands', 99, { loop: true }); return; } super.think(); }
  live(t) {
    const a = this.a, g = this.g, V = g.vehicles, v = this.T.live.get(this.q.id); if (this.mode === 'coche') { if (!v || v.dead) { this.mode = 'fuera'; return; } const p = V.approach(a, v, this.seat); if (!p) return; if (dist(a.x, a.y, ...v.toWorld(...v.def.access[p.k].out)) < 1.4) { this.path = null; V.board(a, v, p.k, this.seat); } else if (!this.path || (this.rp || 0) < t) { this.rp = t + 2; this.go(p.x, p.y); } return; }
    if (this.mode === 'fuera') { const seen = g.humans.some((h) => h.alive && dist(h.x, h.y, a.x, a.y) < 90 && g.world.losHard(h.x, h.y, 1.6, a.x, a.y, 1.2)); if (a.indoor && !seen && this.stateT > 1) { this.T.bye(this); return; } if (!this.path && (this.rp || 0) < t) { this.rp = t + 1.5; const c = this.h.cell(); if (!a.indoor || this.h.bid < 0) this.go(c[0], c[1]); } return; } super.live(t);
  }
}
export class Traffic {
  constructor(g) { this.g = g; g.traffic = this; this.pre = 'ctl'; this.live = new Map(); this.t = 0; this.A = null; this.n = { trips: 0, shown: 0, stop: 0, ok: 0, found: 0, run: 0 }; g.events.on('death', (a) => this.fell(a)); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  get C() { const L = this.g.lib; return L ? L.s.ctl || (L.s.ctl = []) : ((this.g.warView && this.g.warView.ctl) || { C: [] }).C; }
  // ---------------------------------------------------------------- los coches que hay
  begin() {
    const L = this.g.lib, s = L.s; if (s.tr) { this.A = s.tr; } else { const R = new RNG(((this.g.seed || 1) ^ 0x51ab3c7) >>> 0); this.A = []; let id = 1; for (const S of L.T.secs) for (let k = 0; k < (FLEET[S.t] || 0); k++) this.A.push({ id: id++, t: R.next() < 0.62 ? 'coche' : 'camioneta', c: R.int(0, 6), s: S.id, at: S.id, z: R.int(1, 1e8), n: R.next() < 0.3 ? 2 : R.next() < 0.1 ? 3 : 1, w: Math.round(s.t + R.next() * 420) }); } delete s.tr;
    for (const C of this.C) this.raise(C);
  }
  pack() { return (this.A || []).map((q) => { const v = this.live.get(q.id), o = { id: q.id, t: q.t, c: q.c, s: q.s, at: q.at, z: q.z, n: q.n, w: Math.round(q.w) }; if (q.R) { o.at = q.to; } else if (q.x !== undefined) { o.x = q.x; o.y = q.y; o.h = q.h; } if (v && !v.dead) o.car = packCar(v); else if (q.car) o.car = q.car; return o; }); }
  update(dt) { if (!this.auth || !this.g.lib || this.g.lib.over) return; if (!this.A) { if (!this.g.lib.pool || !this.g.lib.pool.all.length) return; this.begin(); } if ((this.t -= dt) > 0) return; this.t = 0.5; for (const q of this.A.slice()) if (q.R) this.road(q); else this.park(q); }
  lost(q) { const i = this.A.indexOf(q), v = this.live.get(q.id); if (i >= 0) this.A.splice(i, 1); this.live.delete(q.id); if (v) { v.civ = null; this.push(); } }
  push() { this.g.lib.push = 1; }
  spot(S, q) { const P = this.g.lib.pool, T = this.g.terr, C = P.spots(S), k = (q.z + q.id * 7) % Math.max(1, C.length); for (let i = 0; i < Math.min(60, C.length); i++) { const p = C[(k + i * 3) % C.length]; if (T.siteAt(p[0], p[1]) && !this.A.some((o) => o !== q && ((o.x !== undefined && dist(o.x, o.y, p[0], p[1]) < 9) || (o.p && dist(o.p[0], o.p[1], p[0], p[1]) < 9))) && !P.all.some((o) => o.x !== undefined && dist(o.x, o.y, p[0], p[1]) < 9)) return p; } return C[k] || [S.x, S.y, 0]; }
  car(q, x, y, h) { const g = this.g, v = g.zeus.vehicle(q.t, x, y, h, undefined, q.c); if (!v) return null; v.civ = q; dressCar(v, q.car); if (!q.car) v.fuel = v.def.fuel * 0.6; this.live.set(q.id, v); return v; }
  // ---------------------------------------------------------------- aparcado
  park(q) {
    const g = this.g, L = g.lib, W = g.world, S = L.sec(q.at), v = this.live.get(q.id); if (!S) return; if (q.x === undefined) { if (L.near(S.x, S.y) > 700 && L.s.t < q.w) return; const p = this.spot(S, q); q.x = +p[0].toFixed(1); q.y = +p[1].toFixed(1); q.h = +p[2].toFixed(2); }
    const d = L.near(q.x, q.y); if (v) { const o = v.seats.find((a) => a && a.human); if (v.dead || v.over || !g.vehicles.list.includes(v)) { this.lost(q); return; } if (o && v.speed > 1) { L.sway(q.s, -0.04, 'Nos hemos llevado un coche'); this.lost(q); return; } if (d > OUT + 60 && !W.loadedAt(v.x, v.y) && !v.seats.some((a) => a)) { q.car = packCar(v); this.live.delete(q.id); g.zeus.del({ k: 'v', id: v.id }); return; } }
    else if (d < OUT && W.loadedAt(q.x, q.y) && (d > 40 || !this.seen(q.x, q.y))) { if (!this.car(q, q.x, q.y, q.h) && (q.bad = (q.bad || 0) + 1) > 4) { q.bad = 0; q.x = undefined; q.z += 13; } return; }
    if (L.s.t < q.w || q.drv) { if (q.drv && L.s.t > q.drv + 100) { const K = this.crew(q); if (K.some((k) => k.a.veh || k.a.trans || this.seen(k.a.x, k.a.y))) return; for (const k of K) this.bye(k); q.drv = 0; q.R0 = null; q.w = L.s.t + 120; } return; } if (g.night && RG.next() > 0.004) { q.w = L.s.t + 30; return; } this.leave(q, v, d);
  }
  seen(x, y) { return this.g.humans.some((h) => h.alive && !h.gone && dist(h.x, h.y, x, y) < 130 && this.g.world.losHard(h.x, h.y, 1.6, x, y, 1.2)); }
  // a dónde va: casi siempre a un sitio cercano, y si está de visita, a casa. Entre varios, se tiran más los que pasan cerca de donde hay jugadores
  goal(q) {
    const L = this.g.lib, A = L.sec(q.at); if (q.at !== q.s && RG.next() < 0.75) return L.sec(q.s); const O = L.T.secs.filter((S) => FLEET[S.t] && S.id !== q.at).map((S) => [dist(S.x, S.y, A.x, A.y), S]).filter((p) => p[0] < 5200).sort((a, b) => a[0] - b[0]).slice(0, 7); if (!O.length) return null;
    const H = L.humans, w = O.map(([d, S]) => { let k = 1 / (600 + d); for (const h of H) { const dx = S.x - A.x, dy = S.y - A.y, u = clamp(((h.x - A.x) * dx + (h.y - A.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (dist(h.x, h.y, A.x + dx * u, A.y + dy * u) < 700) { k *= 4; break; } } return S.t === 'fabrica' ? k * 0.35 : k; }); let r = RG.next() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return O[i][1]; return O[0][1];
  }
  plan(q, x, y, S, p) { const T = this.g.lib.T, R = T.route(x, y, p[0], p[1], 'wheels'); if (!R || R.length < 2) return false; q.R = [[x, y], ...R.map((k) => [k[0], k[1]]), [p[0], p[1]]].filter((k, i, A) => !i || dist(k[0], k[1], A[i - 1][0], A[i - 1][1]) > 0.5); q.l = len(q.R); q.d = 0; q.to = S.id; q.p = p; q.ok = 0; q.ck = null; q.dec = 0; q.fast = 0; q.tr = 0; return true; }
  leave(q, v, d) {
    const g = this.g, L = g.lib, S = this.goal(q); if (!S) { q.w = L.s.t + 300; return; } const p = this.spot(S, q); if (!v && d < OUT) { q.w = L.s.t + 20; return; }
    if (v) { // con gente cerca: sale de una casa
      const H = [...g.civil.houses.values()].filter((h) => h.on && h.door && dist(h.x, h.y, v.x, v.y) < 75).sort((a, b) => dist(a.x, a.y, v.x, v.y) - dist(b.x, b.y, v.x, v.y)); let c = null, h = null; for (const o of H.slice(0, 5)) { for (let i = 0; i < 6 && !c; i++) { const k = o.cell(); if (!this.seen(k[0], k[1])) c = k; } if (c) { h = o; break; } } if (!c || this.count() >= MAX) { q.w = L.s.t + 40; return; } if (!this.plan(q, v.x, v.y, S, p)) { q.w = L.s.t + 300; return; }
      const R = q.R; q.R = null; q.R0 = R; this.stash(q, v); for (let i = 0; i < q.n; i++) { const a = this.man(q, i, c[0] + rnd(-0.3, 0.3), c[1] + rnd(-0.3, 0.3), 0, { x: h.x, y: h.y, bid: h.bid, door: h.door, cell: () => h.cell(), front: () => h.front() }); a.ai.mode = 'coche'; } q.drv = L.s.t; return; }
    if (this.plan(q, q.x, q.y, S, p)) { q.x = undefined; this.stash(q); this.n.trips++; } else q.w = L.s.t + 300;
  }
  // ¿lleva algo a la milicia? Más, si allí mandan ellos y en su pueblo no nos quieren
  stash(q) { const L = this.g.lib, foe = !L.mine(q.to), p = foe ? 0.07 + 0.16 * clamp(0.75 - L.op(q.s), 0, 0.7) + L.s.alert / 900 : 0.02; q.k = RG.next() < p ? ['armas', 'cohetes', 'dinero'][(RG.next() * 3) | 0] : ''; if (q.k) q.n = 1; q.sr = 0; }
  count() { let n = 0; for (const q of this.A) if ((q.R || q.drv) && this.live.has(q.id)) n++; return n; }
  man(q, i, x, y, dir, h) { const g = this.g, a = g.civil.make({ x, y, dir, seed: q.z + i * 977 }); h = Object.assign({ L: [], n: 0, dead: 0, on: true, in: 1 }, h); const c = new DriverAI(this, a, h, q, i); a.ai = c; h.L.push(c); g.civs.push(c); g.addActor(a); g.ai.push(c); g.civil.sq.members.length = 0; return a; }
  bye(c) { const g = this.g, a = c.a; if (a.veh || a.trans) g.vehicles.remove(a); g.civil.leave(c); }
  crew(q) { return this.g.civs.filter((c) => c.q === q && c.a.alive); }
  // ---------------------------------------------------------------- de camino, cada medio segundo
  road(q) {
    const g = this.g, L = g.lib, W = g.world, v = this.live.get(q.id); if (!v) {
      const d1 = q.d + PACE * 0.5, p = along(q.R, d1), n = L.near(p[0], p[1]); if (W.loadedAt(p[0], p[1])) { if (n < 85 || this.count() >= MAX || (n < 135 && this.seen(p[0], p[1]))) { if ((q.hold = (q.hold || 0) + 0.5) > 60 && n > 85) q.hold = 0; return; } this.show(q, d1, p); return; } q.hold = 0; q.d = d1; if (q.d >= q.l) this.arrive(q); return;
    }
    const c = v.driver && v.driver.ai; if (v.dead || v.over || !g.vehicles.list.includes(v)) { this.lost(q); return; } if (q.ck && q.ck.found) { if (!W.loadedAt(v.x, v.y) || L.near(v.x, v.y) > OUT || !this.crew(q).length) { for (const k of this.crew(q)) this.bye(k); this.lost(q); } return; } if (!c || c.q !== q || !v.driver.alive) { if (!this.crew(q).some((k) => k.mode === 'coche')) this.lost(q); return; }
    q.d = project(q.R, v.x, v.y); if (!W.loadedAt(v.x, v.y) || L.near(v.x, v.y) > OUT) { for (const k of g.civs.filter((o) => o.q === q)) this.bye(k); q.car = packCar(v); this.live.delete(q.id); g.zeus.del({ k: 'v', id: v.id }); if (q.ck) { q.ck = null; this.push(); } }
  }
  show(q, d, p) {
    const g = this.g, v = this.car(q, p[0], p[1], p[2]); if (!v) { q.d = d; return; } q.d = d; this.n.shown++; for (let i = 0; i < Math.min(q.n, v.def.seats.length); i++) { const a = this.man(q, i, v.x, v.y, p[2], this.nohouse(v.x, v.y)); g.vehicles.sit(v, i, a); } v.engine = 1; v.vx = Math.cos(p[2]) * 8; v.vy = Math.sin(p[2]) * 8; v.dirty = true; this.go(q, v, p[3]);
  }
  nohouse(x, y) { const W = this.g.world; return { x, y, bid: -1, door: null, cell: () => { for (let k = 0; k < 12; k++) { const n = W.nearestNav(x + rnd(-9, 9), y + rnd(-9, 9), 4); if (n >= 0) return W.navXY(n); } return [x, y]; }, front: () => [x, y] }; }
  go(q, v, i) { const R = q.R; if (i === undefined) i = along(R, q.d)[3]; return this.g.vehicles.driveTo(v, R[R.length - 1][0], R[R.length - 1][1], { L: R.slice(i), whole: 1, max: 12 }); }
  arrive(q, v) { const L = this.g.lib, S = L.sec(q.to); q.at = q.to; q.w = Math.round(L.s.t + (q.at === q.s ? rnd(140, 620) : rnd(90, 380)) * (S && L.near(S.x, S.y) < FAR ? 0.6 : 1)); q.R = null; q.k = ''; q.ck = null; q.drv = 0; if (v) { q.x = +v.x.toFixed(1); q.y = +v.y.toFixed(1); q.h = +v.h.toFixed(2); } else { q.x = +q.p[0].toFixed(1); q.y = +q.p[1].toFixed(1); q.h = +q.p[2].toFixed(2); } q.p = null; }
  // ---------------------------------------------------------------- al volante, cinco veces por segundo
  wheel(c, v) {
    const g = this.g, L = g.lib, q = c.q, t = g.time, a = c.a; if (c.mode === 'coche') { if (this.crew(q).some((k) => k !== c && !k.a.veh)) { if (!c.w0) c.w0 = t; if (t - c.w0 < 25) return; for (const k of this.crew(q)) if (k !== c && !k.a.veh && !k.a.trans) k.mode = 'fuera'; } for (const k of this.crew(q)) if (k.a.veh) k.mode = ''; q.R = q.R || q.R0; q.R0 = null; q.drv = 0; q.x = undefined; q.d = 0; this.n.trips++; if (!q.R) return; this.go(q, v, 1); }
    if (!q.R) { if (c.mode !== 'fuera') { c.mode = 'fuera'; v.pilot = null; } if (v.speed < 0.4) { if (v.engine) v.stopEngine(); this.out(q, v); } return; } if (v.lit !== (g.night ? 1 : 0) && v.hp.battery > 0) { v.lit = g.night ? 1 : 0; v.dirty = true; }
    const end = q.R[q.R.length - 1]; if (!v.pilot && !(v.speed > 0.6)) { if (dist(v.x, v.y, end[0], end[1]) < 14 || (q.tr = (q.tr || 0) + 0.2) > 14) { if (g.terr.siteAt(v.x, v.y) || q.tr > 14) { this.arrive(q, v); return; } } if (!q.ck && (q.rt || 0) < t) { q.rt = t + 3; q.d = project(q.R, v.x, v.y); this.go(q, v); } } const P = v.pilot; if (!P) return;
    let max = q.fast ? 17 : g.terr.siteAt(v.x, v.y) ? 7.5 : 12.5; const hx = v.cos, hy = v.sin, ahead = (x, y) => [(x - v.x) * hx + (y - v.y) * hy, -(x - v.x) * hy + (y - v.y) * hx];
    // tiros: si vienen de delante, da la vuelta; si no, pisa a fondo
    if (c.fear > 0.5 && !q.fast) { q.fast = 1; this.n.run++; if (c.src && ahead(c.src.x, c.src.y)[0] > 0 && dist(c.src.x, c.src.y, v.x, v.y) < 160 && !q.back) this.turn(q, v); if (q.ck) { q.ck = null; q.ok = -1; this.push(); } } else if (q.fast && c.fear < 0.12 && !q.dec) q.fast = 0;
    if (!q.fast) max = Math.min(max, this.stops(c, v, q, ahead)); P.max = max; if (max < 0.3 && v.speed < 0.6) { P.stuck = 0; P.blk = 0; } void L; void a;
  }
  turn(q, v) { const L = this.g.lib, S = L.sec(q.at) || L.sec(q.s), p = this.spot(S, q); if (!this.plan(q, v.x, v.y, S, p)) return false; q.back = 1; q.fast = 1; this.go(q, v, 1); return true; }
  // hasta qué velocidad puede ir por lo que tiene delante: alguien que lo encañona, un coche parado en la cola o un control
  stops(c, v, q, ahead) {
    const g = this.g, t = g.time; let max = 99, halt = null; for (const o of near(g, v.x, v.y, 26)) { if (o.team !== 0 || !o.alive || o.downed || o.captive || o.veh || o.k9) continue; const d = dist(o.x, o.y, v.x, v.y), [s] = ahead(o.x, o.y); if (s < -1 || d > 26) continue; if ((o.ads || (o.human && s > 0 && d < 9)) && Math.abs(angDiff(Math.atan2(v.y - o.y, v.x - o.x), o.aim)) < 0.1 + 0.9 / Math.max(3, d)) { halt = o; break; } } if (halt) c.halt = t + 2.5; if (c.halt > t && !q.ck) { max = 0; if (v.speed < 0.5) this.wait(q, v, 0); }
    for (const u of g.vehicles.list) { if (u === v || u.asleep || u.away || u.speed > 1.4 || Math.abs(u.x - v.x) > 24 || Math.abs(u.y - v.y) > 24 || !u.civ || !u.civ.R) continue; const [s, l] = ahead(u.x, u.y); if (s > 0 && Math.abs(l) < 2.6 && Math.cos(u.h - v.h) > 0.5) max = Math.min(max, Math.max(0, (s - (u.def.L + v.def.L) / 2 - 2.2) * 0.8)); }
    const K = q.ck; if (K && K.id === 0 && !(c.halt > t) && t - K.t > 3 && !K.sr) { q.ck = null; this.push(); }
    for (const C of this.C) { if (q.ok === C.id || Math.abs(C.x - v.x) > 80 || Math.abs(C.y - v.y) > 80) continue; const [s, l] = ahead(C.x, C.y), gap = s - v.def.L / 2; if (s < -2 || s > 75 || Math.abs(l) > (s > 25 ? 26 : 7)) continue; const M = this.guard(C);
      if (q.k && !q.dec && M && s < 58 && s > 22) { q.dec = 1; const r = RG.next(); if (r < 0.28 && this.turn(q, v)) { this.n.run++; this.tell(C, 'Un coche ha dado la vuelta al ver el control'); return 12; } if (r < 0.42) { q.ok = C.id; q.fast = 1; this.n.run++; this.tell(C, '¡Un coche se salta el control!'); return 17; } }
      if (gap < LINE - 5 && !K) { q.ok = C.id; continue; } max = Math.min(max, clamp((gap - LINE + 4.6) * 0.75, 0, 12.5)); if (max < 0.9 && v.speed < 0.6) { max = 0; this.wait(q, v, C.id); } }
    if (q.ck) { max = 0; this.queue(q, v, c); } return max;
  }
  guard(C) { let b = null; for (const o of near(this.g, C.x, C.y, 26)) { if (o.team !== 0 || !o.alive || o.downed || o.captive || o.k9 || o.gone || o.asleep || (o.hostage && !o.human)) continue; const d = dist(o.x, o.y, C.x, C.y); if (d < 26 && (!b || (o.human && !b.human) || (o.human === b.human && d < b.d9))) { b = o; b.d9 = d; } } return b; }
  tell(C, x) { const g = this.g, m = g.squad.find((k) => k.a.alive && !k.a.downed && dist(k.a.x, k.a.y, C.x, C.y) < 40); if (m) m.callout(x, 'contact'); this.toast(C, x); }
  toast(C, x) { const g = this.g; for (const h of g.humans) if (h.alive && dist(h.x, h.y, C.x, C.y) < 120) { if (h === g.player.a) g.hud?.toast(x); else g.net?.link(h.owner)?.send({ t: 'optoast', x }); } }
  wait(q, v, id) { if (q.ck) return; q.ck = { id, t: this.g.time, st: 1 }; this.n.stop++; this.push(); }
  pass(q, v, quick) { const L = this.g.lib, K = q.ck; q.ok = K ? K.id || -1 : q.ok; q.ck = null; this.n.ok++; const h = this.g.time - (K ? K.t : 0); if (K && K.id && L) L.sway(q.s, h < 40 ? 0.004 : h > 75 ? -0.008 : 0, h > 75 ? 'Los tenemos parados en los controles' : ''); if (v.pilot) v.pilot.stuck = 0; void quick; this.push(); }
  // parado en el control: si hay un jugador al lado manda él; si no, los soldados que haya
  queue(q, v, c) {
    const g = this.g, K = q.ck, t = g.time - K.t; if (!K.id) return; const C = this.C.find((o) => o.id === K.id); if (!C) { this.pass(q, v); return; } const M = this.guard(C), H = g.humans.some((h) => h.alive && !h.downed && !h.veh && !h.k9 && dist(h.x, h.y, v.x, v.y) < 22);
    if (K.found) return; if (!M) { if (t > 7) this.pass(q, v); return; } if (H && t < 70) return; const m = g.squad.concat(g.troops || []).filter((k) => k.a.alive && !k.a.downed && !k.a.veh && !k.a.mount && dist(k.a.x, k.a.y, v.x, v.y) < 34 && k.state !== 'combat').sort((p, o) => dist(p.a.x, p.a.y, v.x, v.y) - dist(o.a.x, o.a.y, v.x, v.y))[0]; if (!m) { if (t > (H ? 110 : 25)) this.pass(q, v); return; }
    if (!K.by) { K.by = m; K.bt = g.time; } if (K.by === m) { const p = v.toWorld(-v.def.L / 2 - 0.5, 0); if (dist(m.a.x, m.a.y, p[0], p[1]) > 1.6 && g.time - K.bt < 9) { if (!m.path || (K.rp || 0) < g.time) { K.rp = g.time + 1.5; m.goto?.(p[0], p[1]); } return; } if (!K.s0) { K.s0 = g.time; m.path = null; m.a.aim = v.h; m.a.gesture?.('trunk', { dur: 5, loop: false }); return; } if (g.time - K.s0 > 5) { K.sr = 1; if (q.k) { m.callout?.('¡Este lleva algo!', 'contact'); this.catch(q, v); } else { if (RG.next() < 0.4) m.callout?.('Limpio. Que pase.', 'ack_move'); this.pass(q, v); } } } else K.by = null; void c;
  }
  // ha aparecido lo que llevaba: el conductor baja con las manos en alto
  catch(q, v) { const g = this.g, K = q.ck, W = WHAT[q.k], L = g.lib; K.found = 1; K.sr = 1; this.n.found++; v.pilot = null; v.stopEngine(); for (const c of this.crew(q)) { c.mode = 'preso'; if (c.a.veh) g.vehicles.leave(c.a); } L.alarm(-3); L.s.res[W[1]] += W[2]; const S = L.sec(q.to); if (S && !L.mine(S.id)) L.s.str[S.id] = clamp((L.s.str[S.id] ?? 1) - 0.07, 0.05, 1.5); L.s.intel += 1; L.say(`Control de carretera: ${W[0].charAt(0).toLowerCase() + W[0].slice(1)}, camino de ${S ? S.n : 'la milicia'}`, 'ok'); this.toast(v, W[0]); this.push(); }
  out(q, v) { const g = this.g; for (const c of this.crew(q)) { if (c.a.veh && !c.a.trans) { c.mode = 'fuera'; const H = [...g.civil.houses.values()].filter((h) => h.on && h.door).sort((a, b) => dist(a.x, a.y, v.x, v.y) - dist(b.x, b.y, v.x, v.y))[0]; if (H && dist(H.x, H.y, v.x, v.y) < 90) Object.assign(c.h, { x: H.x, y: H.y, bid: H.bid, door: H.door, cell: () => H.cell(), front: () => H.front() }); g.vehicles.leave(c.a); } } }
  fell(a) { const c = a.ai; if (!this.A || !c || !c.q || a.team !== 2) return; const q = c.q; if (c.seat === 0) { const v = this.live.get(q.id); if (v) v.pilot = null; this.lost(q); for (const k of this.g.civs) if (k.q === q && k.a.alive) { k.mode = 'fuera'; if (k.a.veh) this.g.vehicles.leave(k.a); } } }
  // ---------------------------------------------------------------- montar y quitar un control
  lay(C) { const w = C.hw, L = [['sandbags', 0.7, -w - 1.5, 1.57], ['sandbags', 0.1, -w - 2.2, 0], ['sandbags', -0.7, w + 1.5, 1.57], ['sandbags', -0.1, w + 2.2, 0], ['barrel', 1.6, w + 1.1, 0], ['barrel', -1.6, -w - 1.1, 0]]; for (const s of [-1, 1]) L.push(['jersey', s * 7, -w - 0.7, s * 0.14], ['jersey', s * 7, w + 0.7, -s * 0.14], ['hedgehog', s * 12, -w - 1.4, 0.4], ['hedgehog', s * 12, w + 1.4, 1.1]); return L; }
  raise(C) { const Z = this.g.zeus, c = Math.cos(C.a), s = Math.sin(C.a); (this.pr = this.pr || new Map()).set(C.id, this.lay(C).map(([k, u, v, r]) => Z.put(k, C.x + u * c - v * s, C.y + u * s + v * c, r + C.a)).filter(Boolean).map((p) => p.id)); }
  where(x, y) { const T = this.g.terr, R = T && T.road ? T.road(x, y) : null; if (!R || !R.seg || R.d > 4) return null; const s = R.seg, dx = s.bx - s.ax, dy = s.by - s.ay, l = Math.hypot(dx, dy) || 1, u = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (l * l), 0, 1); return { x: +(s.ax + dx * u).toFixed(2), y: +(s.ay + dy * u).toFixed(2), a: +Math.atan2(dy, dx).toFixed(3), hw: s.hw }; }
  build(by, cost) {
    const g = this.g, L = g.lib, p = this.where(by.x, by.y); if (by.veh) return 'Baja del vehículo'; if (!p) return 'Tienes que estar en una carretera, fuera del pueblo'; if (!g.vehicles.list.some((v) => !v.asleep && !v.dead && !v.over && !v.def.civ && dist(v.x, v.y, by.x, by.y) < 45)) return 'Trae un vehículo: el material va en él'; if (this.C.some((C) => dist(C.x, C.y, p.x, p.y) < 220)) return 'Ya hay un control cerca'; if (this.C.length >= 8) return 'No podemos mantener más controles'; if (g.hostiles.some((h) => h.a.alive && !h.a.downed && !h.a.asleep && dist(h.a.x, h.a.y, p.x, p.y) < 110)) return 'Hay milicia demasiado cerca'; if (!L.can(cost)) return `Falta material: cuesta ${L.pay(cost)}`;
    const c = Math.cos(p.a), s = Math.sin(p.a); if (g.vehicles.list.some((v) => { if (v.asleep) return false; const dx = v.x - p.x, dy = v.y - p.y, u = dx * c + dy * s, w = -dx * s + dy * c; return Math.abs(u) < 14 && Math.abs(w) < p.hw + 3.4 && Math.abs(w) > p.hw - 1.2; })) return 'Aparta los vehículos del arcén'; p.id = 1 + this.C.reduce((m, C) => Math.max(m, C.id), 0); L.take(cost); this.C.push(p); this.raise(p); L.say(`Control montado${L.where(p.x, p.y)}`, 'ok'); L.save?.(); return 'Control montado. Deja a alguien aquí y pararán a los coches';
  }
  strike(id) { const C = this.C.find((q) => q.id === id), Z = this.g.zeus; if (!C) return ''; for (const k of (this.pr && this.pr.get(id)) || []) Z.del({ k: 'p', id: k }); this.pr && this.pr.delete(id); this.C.splice(this.C.indexOf(C), 1); for (const q of this.A || []) if (q.ck && q.ck.id === id) this.pass(q, this.live.get(q.id)); this.push(); return 'Control desmontado'; }
  // ---------------------------------------------------------------- lo que ven y hacen los jugadores
  view() { const W = []; for (const q of this.A || []) { const v = q.ck && this.live.get(q.id); if (!v) continue; const o = this.crew(q)[0]; W.push([v.id, q.ck.found ? 2 : q.ck.sr ? 1 : 0, o ? o.a.id : 0]); } const at = {}; for (const [id] of W) { const v = this.g.vehicles.get(id); at[id] = [Math.round(v.x), Math.round(v.y)]; } return { C: this.C, W, at }; }
  acts(a) {
    const g = this.g, V = g.warView && g.warView.ctl; if (!V || a.veh || a.k9 || a.carry) return []; const out = []; for (const [id, st, who] of V.W) { const v = g.vehicles.get(id); if (!v || dist(v.x, v.y, a.x, a.y) > 5) continue; const D = v.def, d = g.actors.find((o) => o.id === who);
      if (st === 2) { if (d && d.alive && !d.veh && dist(d.x, d.y, a.x, a.y) < 3) out.push({ id: 'ctld' + id, x: d.x, y: d.y, r: 2, l: `Detener a ${civName(d)}`, d: 2.2 }); continue; } const [wx, wy] = v.toWorld(D.seats[0].x, -D.W / 2 - 0.45), [tx, ty] = v.toWorld(-D.L / 2 - 0.45, 0); out.push({ id: 'ctlp' + id, x: wx, y: wy, r: 1.7, l: 'Que pase', d: 0.4 }); if (!st) out.push({ id: 'ctlr' + id, x: tx, y: ty, r: 1.7, l: 'Registrar el coche', d: 3.2 }); for (const s of [-1, 1]) if (!st) { const [x, y] = v.toWorld(-0.8, s * (D.W / 2 + 0.45)); out.push({ id: 'ctlr' + id, x, y, r: 1.2, l: 'Registrar el coche', d: 3.2 }); } }
    for (const C of V.C) if (Math.abs(C.x - a.x) < 9 && Math.abs(C.y - a.y) < 9) { const s = Math.sin(C.a), c = Math.cos(C.a), x = C.x + s * (C.hw + 1.5), y = C.y - c * (C.hw + 1.5); if (dist(a.x, a.y, x, y) < 2.2) out.push({ id: 'ctlx' + C.id, x, y, r: 2, l: 'Desmontar el control', d: 4 }); } return out;
  }
  act(id, by) {
    const g = this.g, k = id[3], n = +id.slice(4); if (!g.lib || !by.alive || by.downed) return ''; if (k === 'x') { const C = this.C.find((q) => q.id === n); return C && dist(C.x, C.y, by.x, by.y) < 12 ? this.strike(n) : ''; } const v = g.vehicles.get(n), q = v && v.civ; if (!q || !q.ck || dist(v.x, v.y, by.x, by.y) > 7) return '';
    if (k === 'p') { const c = v.driver && v.driver.ai; if (c) c.halt = 0; this.pass(q, v, 1); return ''; } if (k === 'r') { if (q.ck.sr) return ''; q.ck.sr = 1; this.push(); if (q.k) { this.catch(q, v); return ''; } return ['No lleva nada raro', 'Limpio: ropa y herramientas', 'Nada. Fruta y sacos de harina'][q.id % 3]; }
    if (k === 'd') { const c = this.crew(q)[0]; if (!c || c.a.veh || c.a.trans || dist(c.a.x, c.a.y, by.x, by.y) > 3.6) return ''; const o = c.a; c.q = null; const h = { a: o, sec: 0 }, p = g.yields.give(h, false); this.lost(q); this.push(); return g.yields.act('pres' + p.a.id, by); } return '';
  }
}
