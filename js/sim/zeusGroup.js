// Un grupo a las órdenes de Zeus: su gente, su lista de puntos de ruta y cómo cumple cada uno. No sustituye a la IA: le dice a dónde ir y con
// qué ánimo; ver, disparar, cubrirse o retirarse sigue siendo cosa de sim/ai.js. think() es el mismo gancho que usan las unidades de la guerra.
import { dist, clamp, S, srnd as rnd } from '../core/util.js';
import { roomsOf, bidAt } from './rooms.js';
import { F_WIN } from '../world/grid.js';
import { WPS } from './zeusCat.js';
import { clearThink } from './drillmate.js';
import { staging, stormFor, skirt } from '../war/assault.js';
import { Take, stage, posts, man, onRoad, gunCar } from '../war/staff.js';
const GUNNER = (v, s) => v.def.seats[s].gun !== undefined;
export class Group {
  constructor(Z, id, name, side) { this.Z = Z; this.g = Z.g; this.id = id; this.name = name; this.side = side; this.ais = []; this.wps = []; this.i = 0; this.t = 0; this.roe = 'free'; this.hold = null; this.seats = new Map(); }
  get up() { return this.ais.filter((q) => q.a.alive && !q.a.downed); }
  get lead() { const L = this.up; return L.find((q) => q.sp.pl === 0) || L[0] || null; }
  get wp() { return this.wps[this.i] || null; }
  get cars() { const s = new Set(); for (const q of this.up) if (q.a.veh) s.add(q.a.veh); return [...s]; }
  add(ai) { ai.sp = Object.assign({}, ai.sp, { pl: this.ais.length }); ai.cmd = this; ai.zg = this; ai.route = null; this.ais.push(ai); }
  drop(ai) { const i = this.ais.indexOf(ai); if (i >= 0) this.ais.splice(i, 1); if (ai.cmd === this) ai.cmd = null; ai.zg = null; ai.zforce = 0; this.ais.forEach((q, k) => (q.sp.pl = k)); }
  // ---------------------------------------------------------------- órdenes
  // add: detrás de los que ya hay; si no, sustituye a todos
  order(w, add) { w = Object.assign({}, w); if (!add) { this.wps = []; this.i = 0; } this.wps.push(w); if (!add || this.wps.length - 1 <= this.i || !this.run) { if (!add) this.start(); else if (!this.run) { this.i = this.wps.length - 1; this.start(); } } return w; }
  loop(on) { this.cyc = on ? 1 : 0; if (on && !this.run && this.wps.length > 1) { this.i = 0; this.start(); } }
  cut(k) { this.wps.splice(k, 1); if (k < this.i) this.i--; else if (k === this.i) { if (this.wp) this.start(); else this.rest(); } if (!this.wps.length) this.rest(); }
  clear() { this.wps = []; this.i = 0; this.rest(); }
  // se quedan donde están
  rest() { this.run = 0; for (const q of this.ais) { q.zforce = 0; q.hurry = 0; q.route = null; if (!q.a.veh) q.home = { x: q.a.x, y: q.a.y, dir: q.a.aim }; if (q.state === 'patrol') q.set('idle'); } for (const v of this.cars) v.pilot = null; }
  next() { const w = this.wp; if (w) w.done = 1; if (this.i + 1 < this.wps.length) { this.i++; this.start(); } else if (this.cyc && this.wps.length > 1) { this.i = 0; for (const q of this.wps) q.done = 0; this.start(); } else { const stay = w && (w.k === 'defend' || w.k === 'house') && w.arr; this.i = 0; this.wps = stay ? [w] : []; if (stay) this.run = 0; else this.rest(); } }
  start() {
    const w = this.wp; if (!w) { this.rest(); return; } this.run = 1; w.t0 = this.g.time; w.done = 0; w.arr = 0; w.go = 0; this.key = ''; for (const q of this.ais) { q.zforce = w.k === 'force' ? 1 : 0; q.hurry = w.k === 'calm' ? 0 : 1; q.push = null; q.nook = null; q.sneak = 0; q.order = null; q.cq = null; if (q.a.act && ['smoke', 'chat', 'radio'].includes(q.a.act.type)) q.a.act = null; q.out = 0; if (w.k !== 'getin') q.seat = q.a.veh ? [q.a.veh, q.a.seat] : null; if (q.a.mount && !q.a.veh && w.k !== 'defend') q.a.mount.dismount(); q.goMount = null; }
    w.cx = undefined; if (w.k === 'take') { const l = this.lead; w.S = null; if (l) { const a = Math.atan2(l.a.y - w.Y, l.a.x - w.X) + (w.sd || 0), R = w.r || 20; [w.x, w.y] = (this.g.world.loadedAt(w.X, w.Y) && stage(this.g.world, w.X, w.Y, R, a)) || staging(this.g.world, [w.X - R, w.Y - R, w.X + R, w.Y + R], w.X + Math.cos(a) * 200, w.Y + Math.sin(a) * 200, 44); } }
    if (w.k === 'storm' && w.r) { const l = this.lead; w.S = null; if (l) [w.x, w.y] = w.from || staging(this.g.world, w.r, l.a.x, l.a.y, 42, w.foes); } if (w.k === 'getin') this.assign(w); if (w.k === 'out') this.unload(w.gun ? 2 : true); if (w.k === 'gun') { const M = this.g.emp(w.e), l = this.up.filter((q) => !q.a.veh).sort((a, b) => dist(a.a.x, a.a.y, w.x, w.y) - dist(b.a.x, b.a.y, w.x, w.y))[0]; if (M && l) { l.goMount = M; l.route = null; l.set('idle'); } this.next(); }
  }
  // a quién le toca cada plaza: primero conductor y ametralladora
  // con varios vehículos (w.vs), antes todos los conductores, luego los tiradores y después se llenan de uno en uno
  assignAll(w) {
    const Z = this.Z, V = w.vs.map((id) => this.g.vehicles.get(id)).filter((v) => v && !v.dead && !v.over), in0 = (q) => q.a.veh && V.includes(q.a.veh), P = []; V.forEach((v, i) => Z.seatsOf(v).forEach((s) => { const o = v.seats[s]; if (!o || !o.alive) P.push([s === 0 ? 0 : GUNNER(v, s) ? 1 : 2, i, P.length, v, s]); })); P.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    const L = this.up.filter((q) => !in0(q)); for (const q of this.up) if (in0(q)) q.seat = [q.a.veh, q.a.seat]; for (const q of L) q.seat = null;
    for (const p of P) { const q = L.sort((a, b) => dist(a.a.x, a.a.y, p[3].x, p[3].y) - dist(b.a.x, b.a.y, p[3].x, p[3].y)).shift(); if (!q) break; q.seat = [p[3], p[4]]; q.ap = null; q.route = null; if (q.state === 'patrol') q.set('idle'); }
    // un coche con gente y sin conductor (cayó, o no quedan más): uno de los de dentro pasa al volante
    for (const v of V) { if (this.up.some((q) => q.seat && q.seat[0] === v && q.seat[1] === 0) || (v.driver && v.driver.alive)) continue; const q = this.up.filter((o) => o.a.veh === v).sort((a, b) => (GUNNER(v, a.a.seat) ? 1 : 0) - (GUNNER(v, b.a.seat) ? 1 : 0))[0]; if (q) { q.seat = [v, 0]; q.out = 1; q.ap = null; } }
  }
  assign(w) { if (w.vs) { this.assignAll(w); return; } const v = this.g.vehicles.get(w.v), Z = this.Z; if (!v) return; const L = this.up.filter((q) => q.a.veh !== v), free = Z.seatsOf(v).filter((s) => { const o = v.seats[s]; return !o || !o.alive; }); L.sort((a, b) => dist(a.a.x, a.a.y, v.x, v.y) - dist(b.a.x, b.a.y, v.x, v.y)); L.forEach((q, k) => { if (free[k] === undefined) { q.seat = null; return; } q.seat = [v, free[k]]; q.ap = null; q.route = null; if (q.state === 'patrol') q.set('idle'); }); }
  // bajan los que no hacen falta a bordo; all: true, todos; 2, también el conductor
  unload(all) { for (const q of this.up) { const v = q.a.veh; if (!v) continue; if (all !== true && ((!all && q.a.seat === 0) || GUNNER(v, q.a.seat)) && !v.dead && !v.over) continue; q.seat = null; q.out = 1; } for (const v of this.cars) v.pilot = null; }
  // ---------------------------------------------------------------- cada cuarto de segundo
  update(dt) {
    this.t -= dt; if (this.t > 0) return; this.t = 0.25; if (this.held) return; const g = this.g; if (g.stream) for (const q of this.ais) if (q.a.asleep && q.a.alive && !q.held) { if (q.route) g.stream.travel(q); if (g.world.loadedAt(q.a.x, q.a.y)) g.stream.rouse(q); }
    if (this.due && this.up.some((q) => !q.a.asleep)) { const w = this.due; this.due = null; this.order(w); } // held: guardado entero (war/roll.js) · due: lo que harán en cuanto haya terreno
    { // el jefe no puede ser quien se ha quedado en la ametralladora del coche: el asalto lo lleva uno de los que van a pie
      const w = this.wp, l = this.lead, f = w && this.run && w.k === 'storm' && l && l.a.veh && !(l.a.veh.driver && l.a.veh.driver.alive) && this.up.find((q) => !q.a.veh && !q.a.asleep); if (f) { const k = f.sp.pl; f.sp.pl = l.sp.pl; l.sp.pl = k; } }
    if (g.lib && this.side === 1) for (const v of this.cars) if (v.def.guns.length && (this.wp ? this.wp.arr || !this.run : true)) gunCar(g, v, this.up, 0.25);
    const L = this.up, l = this.lead; if (!l) return; if (l.sp.pl !== 0) { const p = this.ais.find((q) => q.sp.pl === 0); if (p) p.sp.pl = l.sp.pl; l.sp.pl = 0; } const w = this.wp; if (!w || !this.run) return;
    if (w.k === 'attack') { const T = w.v ? g.vehicles.get(w.v) : g.actors.find((a) => a.id === w.a) || null, dead = !T || (w.v ? T.dead || !T.seats.some((o) => o && o.alive) : !T.alive); if (dead) { this.next(); return; } if (dist(T.x, T.y, w.x, w.y) > 9) { w.x = T.x; w.y = T.y; w.go = 0; } if (g.time - (w.kn || -9) > 6) { w.kn = g.time; for (const q of L) if (!q.know || !q.know.seen) q.know = { x: T.x + rnd(-4, 4), y: T.y + rnd(-4, 4), t: g.time, seen: false, conf: 0.5 }; } }
    if (w.k === 'getin' && w.vs) { if (!L.some((q) => q.seat && (q.a.veh !== q.seat[0] || q.out)) || g.time - w.t0 > (L.some((q) => q.seat && q.a.veh !== q.seat[0] && dist(q.a.x, q.a.y, q.seat[0].x, q.seat[0].y) < 70) ? 80 : 45)) this.next(); return; }
    if (w.k === 'getin') { const v = g.vehicles.get(w.v), miss = L.filter((q) => q.seat && q.seat[0] === v && q.a.veh !== v); if (!v || v.dead || !miss.length || g.time - w.t0 > 60) this.next(); return; }
    if (w.k === 'out') { if (!L.some((q) => q.a.veh && (!w.gun || q.out)) || (w.gun && g.time - w.t0 > 20)) this.next(); return; } // gun: los tiradores se quedan en su arma
    if (w.k === 'force') for (const q of L) if (q.state !== 'patrol' && q.state !== 'idle' && !q.a.veh) { q.know = null; q.tgt = null; q.set(q.route ? 'patrol' : 'idle'); }
    if (w.k === 'storm' && w.r) { const l0 = l.a, d = Math.hypot(Math.max(w.r[0] - l0.x, 0, l0.x - w.r[2]), Math.max(w.r[1] - l0.y, 0, l0.y - w.r[3])); if (L.some((q) => q.visible)) this.hotT = g.time; const s = g.time - (this.hotT ?? -99) < 5 ? 0 : d < 130 ? 2 : d < 240 ? 1 : 0; for (const q of L) q.sneak = s; }
    const cars = this.cars.filter((v) => v.driver && v.driver.alive && this.ais.some((q) => q.a === v.driver)), foot = L.filter((q) => !q.a.veh);
    if (!w.arr) { if (cars.length) this.wheels(w, cars); if (foot.length && !(cars.length && w.k === 'attack')) this.march(w, foot, l); const p = cars[0] || l.a, tx = cars.length && w.cx !== undefined ? w.cx : w.x, ty = cars.length && w.cx !== undefined ? w.cy : w.y, R = cars.length ? (w.k === 'take' ? 16 : w.k === 'attack' || w.k === 'sad' || w.k === 'defend' || w.k === 'house' || w.k === 'storm' ? 38 : 10) : w.k === 'attack' ? 0 : w.k === 'storm' ? 9 : w.k === 'take' ? 7 : 2.6; if (dist(p.x, p.y, tx, ty) < R || (w.k === 'take' && !cars.length && dist(l.a.x, l.a.y, w.X, w.Y) < 44) || (w.k === 'storm' && !cars.length && g.time - w.t0 > 75 && Math.hypot(Math.max(w.r[0] - l.a.x, 0, l.a.x - w.r[2]), Math.max(w.r[1] - l.a.y, 0, l.a.y - w.r[3])) < 120)) this.arrive(w, L, cars); else if (cars.length && w.go === 1 && !cars[0].pilot && dist(p.x, p.y, tx, ty) < 26) this.arrive(w, L, cars); return; }
    if (w.k === 'take') { const S = w.S || (w.S = new Take(this, w)); S.step(); if (S.over) this.next(); return; }
    if (w.k === 'storm') { const S = stormFor(this, w); S.step(); if (S.over) this.next(); return; } if (w.k === 'sad') this.sweep(w, foot); if (w.k === 'defend' || w.k === 'house') { if (this.wps.length > this.i + 1 && g.time - w.arr > 30) this.next(); }
  }
  arrive(w, L, cars) {
    w.arr = this.g.time; for (const v of cars) v.pilot = null; for (const q of L) { q.route = null; q.path = q.a.veh ? null : q.path; q.zforce = 0; if (q.state === 'patrol') q.set('idle'); } if (cars.length && ['sad', 'defend', 'house', 'attack', 'storm', 'take'].includes(w.k)) this.unload(w.off ? 2 : 0);
    if (w.k === 'defend') this.guard(w, L); else if (w.k === 'house') this.garrison(w, L); else if (w.k === 'sad') { w.end = this.g.time + 75; } else if (w.k === 'storm' || w.k === 'take') { for (const q of L) if (!q.a.veh) q.home = { x: q.a.x, y: q.a.y, dir: q.a.aim }; } else if (w.k === 'attack') { w.arr = 0; w.x += 0.01; for (const q of L) if (!q.a.veh) q.route = null; w.go = 0; w.foot = 1; } else this.next();
  }
  // a pie: la ruta es del jefe y los demás le siguen en fila
  march(w, L, l) {
    if (!w.go || (w.go !== 1 && this.g.time - w.go > 0) || L.some((q) => q.route !== this.rt && q.state !== 'combat')) { if (!w.go || !this.rt || w.rx !== w.x || w.ry !== w.y) { this.rt = (w.k === 'storm' && w.foes && w.foes.length && skirt(l.a.x, l.a.y, w.x, w.y, w.foes)) || this.path(l.a, w.x, w.y); w.rx = w.x; w.ry = w.y; w.go = 1; if (!this.rt) { w.bad = 1; this.g.events.emit('zmsg', `${this.name}: no hay camino a pie hasta ahí`); this.next(); return; } for (const q of this.ais) q.ri = 0; } for (const q of L) { if (q.route !== this.rt) { q.route = this.rt; q.ri = Math.min(q.ri || 0, this.rt.length - 1); } } }
    for (const q of L) if (q.route && (q.state === 'idle' || (q.state === 'alert' && q.stateT > (w.k === 'storm' ? 2.5 : 6) && !q.visible))) q.set('patrol');
  }
  path(a, x, y) { const g = this.g, W = g.world, far = dist(a.x, a.y, x, y) > 90 || !W.loadedAt(x, y); if (g.terr && far) { const R = g.terr.route(a.x, a.y, x, y, 'foot'); return R && R.length ? R.concat([[x, y]]) : null; } const n = W.nearestNav(x, y, 14), s = W.nearestNav(a.x, a.y, 10); if (n < 0 || s < 0) return null; const e = W.navXY(n), P = W.findPath(...W.navXY(s), e[0], e[1], 400000); if (!P || !P.length) return dist(a.x, a.y, e[0], e[1]) < 1.5 ? [e] : null; return P.map((q) => [q[0], q[1]]); }
  // en vehículo: por la red de caminos en el territorio; en ciudad, por el paso más ancho que haya
  wheels(w, cars) { const V = this.g.vehicles, g = this.g; { const near = w.cx !== undefined && w.cx0 === w.x && w.cy0 === w.y; if (!near) { const r = g.terr && w.k !== 'calm' && !w.way ? onRoad(g.terr, w.x, w.y) : null; w.cx = r ? r[0] : w.x; w.cy = r ? r[1] : w.y; w.cx0 = w.x; w.cy0 = w.y; } } /* un vehículo se queda en la calle más cercana: no se mete entre las casas */ if (w.go === 1 && w.vx === w.x && w.vy === w.y && cars.every((v) => v.pilot || v.speed > 0.3 || g.time - (w.rT || 0) < 4)) return; w.go = 1; w.vx = w.x; w.vy = w.y; w.rT = g.time; if ((w.tries = (w.tries || 0) + 1) > 12) { this.g.events.emit('zmsg', `${this.name}: el vehículo no puede llegar`); this.next(); return; } const v0 = cars[0]; let L = w.way ? w.way(v0.x, v0.y) : g.terr ? g.terr.route(v0.x, v0.y, w.cx, w.cy, 'wheels') : null; if (!L) { const P = this.path(v0, w.cx, w.cy); if (P) { L = P.filter((q, k) => k === P.length - 1 || k % 6 === 0); } } if (!L) { this.g.events.emit('zmsg', `${this.name}: no hay camino para el vehículo`); this.next(); return; } let prev = null; for (const v of cars) { V.driveTo(v, w.cx, w.cy, { L, max: w.k === 'calm' ? 6 : 15, after: prev }); prev = v; } }
  // cada uno cubre un sector, mirando hacia fuera
guard(w, L) { const g = this.g, F = L.filter((q) => (!q.a.veh || q.out) && !q.a.mount), n = F.length; if (!n) return; let k = null; for (const q of F) if (q.know && g.time - q.know.t < 40 && (!k || q.know.t > k.t)) k = q.know; const th = w.dir !== undefined ? { x: w.x + Math.cos(w.dir) * 60, y: w.y + Math.sin(w.dir) * 60 } : k, P = posts(g.world, w.x, w.y, w.r > 6 ? w.r : clamp(5 + n * 1.7, 7, 20), n, th); man(F, P, g.time, null); }
  // reparte a la gente por las habitaciones, primero junto a las ventanas
  garrison(w, L) {
    const g = this.g, W = g.world, F = L.filter((q) => !q.a.veh || q.out); let b = bidAt(W, w.x, w.y); if (!b) { let bd = 30; for (let k = 1; k < W.bld.length; k++) { const B = W.bld[k]; if (!B) continue; for (const r of B.rects) { const d = Math.hypot(Math.max(r[0] - w.x, 0, w.x - r[2]), Math.max(r[1] - w.y, 0, w.y - r[3])); if (d < bd) { bd = d; b = k; } } } } const R = b && roomsOf(g, b); if (!R || !R.in.length) { g.events.emit('zmsg', `${this.name}: no hay un edificio donde entrar`); this.guard(w, L); return; }
    const P = []; for (const r of R.in) for (let i = 0; i < r.c.length; i += 3) { const [x, y] = r.c[i]; if (!W.nav[W.navCell(x, y)]) continue; let s = 0, dir = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; for (let d = 0.4; d < 1.6; d += 0.13) { const q = W.idx(x + Math.cos(a) * d, y + Math.sin(a) * d); if (q < 0) break; if (W.flag[q] & F_WIN || (W.lo[q] > 0.6 && W.hi[q] > W.lo[q])) { if (2 - d > s) { s = 2 - d; dir = a; } break; } if (W.block[q]) break; } } P.push([s + S.next() * 0.2, x, y, dir, r.id]); }
    P.sort((p, q) => q[0] - p[0]); const used = []; for (const q of F) { const p = P.find((c) => used.every((u) => dist(u[1], u[2], c[1], c[2]) > 2.2)) || P[0]; if (!p) break; used.push(p); q.home = { x: p[1], y: p[2], dir: p[3] }; q.lookAng = p[3]; q.hurry = 1; }
  }
  // registran los alrededores durante algo más de un minuto
  sweep(w, L) { const g = this.g, W = g.world, t = g.time; if (t > w.end) { this.next(); return; } for (const q of L) { if (q.state !== 'idle' && q.state !== 'alert') continue; if (q.path || (q.swT || 0) > t) continue; q.swT = t + rnd(3, 7); const a = rnd(0, 6.283), r = rnd(5, 24), n = W.nearestNav(w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, 8); if (n < 0) continue; const p = W.navXY(n); q.home = { x: p[0], y: p[1], dir: a }; q.hurry = 1; q.goto(p[0], p[1]); } }
  // ---------------------------------------------------------------- de cada hombre: true si ya está todo decidido
  think(ai, t) {
    const a = ai.a, V = this.g.vehicles, v = a.veh; if (a.downed) return false; if (ai.order && !v && clearThink(ai, t)) return true;
    if (v) { ai.hurry = 0; const calm = t - ai.lastSeen; if (ai.state === 'combat' && calm > 12) { ai.set('alert'); ai.alertT = 12; } else if ((ai.state === 'alert' && ai.stateT > (ai.alertT || 15)) || (ai.state === 'suspicious' && ai.stateT > 3) || ['investigate', 'search', 'reposition', 'patrol', 'reinforce', 'withdraw', 'flee'].includes(ai.state)) ai.set(calm < 12 && ai.know ? 'combat' : 'idle'); ai.path = null;
      if (v.dead || v.over || v.fire > 0.25) { ai.out = 1; ai.seat = null; } if (ai.out) { if (v.speed < 1.4 && V.leave(a)) ai.home = { x: a.x, y: a.y, dir: a.aim }; return true; } if (a.mount && ai.state !== 'combat' && ai.state !== 'alert') { ai.lookT -= 0.12; if (ai.lookT <= 0) { ai.lookT = rnd(2, 5); ai.gunA = rnd(-1.3, 1.3); } } return true; }
    ai.out = 0; const s = ai.seat; if (!s) return false; const c = s[0]; if (c.dead || c.over || !V.list.includes(c) || (c.seats[s[1]] && c.seats[s[1]].alive && c.seats[s[1]] !== a)) { ai.seat = null; return false; } if ((ai.state === 'combat' || ai.state === 'reposition') && ai.visible) return false;
    if (c.speed > 1.4) return false; if (ai.state !== 'idle') { ai.state = 'idle'; ai.stateT = 0; } ai.hurry = 1; if (ai.apT === undefined || ai.apT < t || !ai.ap) { ai.apT = t + 2; ai.ap = V.approach(a, c, s[1]); } const p = ai.ap; if (!p) return true; if (dist(a.x, a.y, ...c.toWorld(...c.def.access[p.k].out)) < 1.45) { ai.path = null; if (!V.board(a, c, p.k, s[1])) ai.ap = null; } else if (!ai.path && (ai.pT || 0) < t) { ai.pT = t + 0.8; ai.goto(p.x, p.y); } return true;
  }
  pack() { return { n: this.name, w: this.wps.map((q) => [q.k, Math.round(q.x), Math.round(q.y)]) }; }
}
export const wpName = (k) => WPS[k] || { storm: 'Asaltar', take: 'Tomar' }[k] || k;
