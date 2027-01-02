// Zeus: quien dirige la partida crea, mueve, edita y borra lo que quiera mientras los demás juegan, como en Arma. Aquí está lo que hace, sin nada de
// interfaz (ui/zeus.js): todo pasa por el anfitrión, que lo aplica con las piezas de siempre (personajes, vehículos, rejilla, morteros) y avisa a
// los invitados con mensajes «z». Lo creado así no es de ninguna unidad de la guerra: en una campaña no se guarda.
import { Actor, Health } from './actors.js';
import { Squad } from './ai.js';
import { TroopAI } from '../war/front.js';
import { Emplacement } from './emplacements.js';
import { Group } from './zeusGroup.js';
import { BAG } from './resupply.js';
import { UNITS, GROUPS, VEHS, SEATS, PROPS, COMPS, LIMITS, TASKS, catalog } from './zeusCat.js';
import { CAT, placeProp } from '../world/props.js';
import { ENV } from '../world/env.js';
import { buildLoadout, ROLES, fieldKit } from './items.js';
import { makeGun } from './weapons.js';
import { clamp, dist, S, srnd as rnd } from '../core/util.js';
import { near } from './spatial.js';
import { Dog, DogAI, ctlFor } from './dog.js';
const PID = 1.9e9, EID = 40000, MID = 9e6, TAU = Math.PI * 2, PN = Object.fromEntries(PROPS.flatMap(([, L]) => L));
const r2 = (v) => +v.toFixed(2);
export class Zeus {
  constructor(g) {
    this.g = g; g.zeus = this; this.groups = []; this.props = new Map(); this.emps = new Map(); this.tasks = []; this.marks = []; this.nid = 1; this.gid = 1; this.on = false; this.used = false; this.shield = true; this.autoEnd = false; this.free = false; this.dust = 0; this.env = null; this.body = null; this.pings = []; this.pt = new Map();
    g.events.on('chunk', (p) => this.redo(p.key)); g.events.on('death', (a) => { if (a === (this.body && g.player.a)) this.lostT = g.time + 1.4; });
  }
  get cat() { return catalog(this.g); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  send(m) { const N = this.g.net; if (N && N.isHost) N.toReady(Object.assign({ t: 'z' }, m)); }
  toOwner(a, m) { const L = this.g.net && this.g.net.link(a.owner); if (L) L.send(Object.assign({ t: 'z' }, m)); }
  use() { this.used = true; } // desde que se abre, la partida no se acaba sola (salvo que se pida)
  get noEnd() { return this.used && !this.autoEnd; }
  // ---------------------------------------------------------------- cuánto hay y cuánto cabe
  count() { const g = this.g; return { ai: g.ai.filter((q) => q.a.alive).length, veh: g.vehicles.list.filter((v) => !v.away && !v.def.test).length, obj: this.props.size, sys: this.emps.size + this.tasks.length + this.marks.length + (g.mines ? (g.mines.extra || []).filter((m) => m.st < 2).length : 0) + g.fires.tubes.length }; }
  room(k, n = 1) { return this.free || this.count()[k] + n <= LIMITS[k]; }
  // ---------------------------------------------------------------- gente
  ai(a) { return a && a.ai ? a.ai : null; }
  // sitio que se pueda pisar y del que se pueda salir: nadie nace encerrado en un patio sin puerta
  spot(x, y) { const W = this.g.world, n = W.nearestNav(x, y, 12); if (n < 0) return null; if (!W.tab || !W.shut(n)) return W.navXY(n); for (let r = 3; r <= 24; r += 3) for (let k = 0; k < 10; k++) { const m = W.nearestNav(x + Math.cos(k * 0.628 + r) * r, y + Math.sin(k * 0.628 + r) * r, 2); if (m >= 0 && !W.shut(m)) return W.navXY(m); } return W.navXY(n); }
  // asleep: lejos de todos, sin terreno debajo (war/roll.js). look: la cara y la ropa que ya tenía
  unit(k, x, y, dir = 0, G = null, asleep = false, look) {
    const g = this.g, U = UNITS[k]; if (!U || !this.room('ai')) return null; const p = asleep ? [x, y] : this.spot(x, y); if (!p) return null; let ai;
    if (U.by && g.raid) { ai = g.raid.civ(U, p[0], p[1], dir); ai.a.zk = k; ai.a.zeus = 1; return ai; }
    if (U.side === 2) { ai = g.civil.spawn(p[0], p[1], dir); if (ai) ai.a.zeus = 1; return ai; }
    if (U.dog) return this.dog(p[0], p[1], dir);
    if (!G) G = this.group(U.side); const sp = { sq: G.name, x: p[0], y: p[1], dir, wpn: U.w, extra: U.x, role: U.r, st: 'idle', tm: U.side, look }; if (U.crim && g.raid) g.raid.dress(sp, U);
    if (U.side) ai = g.spawnHostile(sp, asleep); else { const a = new Actor(g, { team: 0, x: p[0], y: p[1], dir, guns: U.x ? [U.w, U.x] : [U.w], kit: g.case ? g.case.unit : 'operator', seed: look, role: U.r || null, armor: { plate: 2, helmet: 1 }, mags: 6, bandages: 2 }); a.sp = sp; a.indoor = g.world.indoor(p[0], p[1]); a.owner = 0; a.grenades = g.case ? 0 : 1; ai = new TroopAI(g, a, sp, g.squads[G.name]); (g.troops || (g.troops = [])).push(ai); if (asleep) { a.asleep = true; ai.slept = g.time; g.stream.sleeping.push(ai); } else { g.addActor(a); g.ai.push(ai); } }
    { const a = ai.a; a.zk = k; if (U.r === 'ammo') a.ammoBag = BAG; if (U.am) for (const q of a.guns) if (q.id === U.w) q.ammo = U.am; if (U.gr) a.grenades = U.gr; if (U.sk) ai.skill = U.sk; if (U.lamp) a.torch = a.watch = true; if (!U.side && U.x) for (const q of a.guns) if (q.w.rocket) { q.mag = 0; q.chamber = 1; q.mags = []; if (U.xa) q.ammo = U.xa; } }
    ai.a.zeus = 1; G.add(ai); if (U.crim && g.raid) g.raid.suma(ai); return ai;
  }
  // un perro: sigue al equipo por su cuenta hasta que se le manda algo o se le lleva a mano
  dog(x, y, dir, look) { const g = this.g, a = new Dog(g, { x, y, dir, k9: look }); a.sp = { sq: 'Perros', tm: 0, x, y, dir }; a.zk = 's_dog'; a.owner = 0; a.zeus = 1; a.noRec = 1; a.indoor = g.world.indoor(x, y); const sq = g.squads.Perros || (g.squads.Perros = new Squad(g, 'Perros')), ai = new DogAI(g, a, sq, g.actors.filter((o) => o.k9).length); (g.troops || (g.troops = [])).push(ai); g.addActor(a); g.ai.push(ai); return ai; }
  group(side, name) { const g = this.g, id = this.gid++, base = name || (side ? (g.case ? 'Grupo Z' : 'Célula Z') : 'Equipo Z'), n = g.squads[base] || !name ? `${base}-${id}` : base; g.squads[n] = new Squad(g, n); const G = new Group(this, id, n, side); this.groups.push(G); return G; }
  // un grupo del catálogo, a pie o en su vehículo
  squad(k, x, y, dir = 0) {
    const C = GROUPS[k]; if (!C || !this.room('ai', C.u.length) || (C.e && !this.room('sys', C.e.length))) return null; if (C.side === 2) return C.u.map((u, i) => this.unit(u, x + Math.cos(i * 2.1) * 1.2, y + Math.sin(i * 2.1) * 1.2, i * 2.1)); let v = null; if (C.v) { v = this.vehicle(C.v, x, y, dir); if (!v) return null; }
    const G = this.group(C.side), c = Math.cos(dir), s = Math.sin(dir); C.u.forEach((u, i) => { const bk = ((i + 1) >> 1) * 1.5, sd = (i % 2 ? 1 : -1) * ((i + 1) >> 1) * 1.1, ai = this.unit(u, x - c * bk - s * sd, y - s * bk + c * sd, dir, G); if (ai && v) { const q = SEATS[C.v][i]; if (q !== undefined && !v.seats[q]) { this.g.vehicles.sit(v, q, ai.a); ai.seat = [v, q]; } } }); if (v) v.dirty = true;
    // las armas fijas, donde haya sitio, y cada una con su tirador
    if (C.e) { const g = this.g; G.kit = []; C.e.forEach(([t, f, l, a], i) => { const p = this.spot(x + c * f - s * l, y + s * f + c * l), e = p && this.put('e:' + t, p[0], p[1], dir + a); if (!e) return; G.kit.push(e); const M = g.emp(e.id), q = G.ais[i]; if (!q) return; const [sx, sy] = M.seatRest; q.a.x = q.a.px = sx; q.a.y = q.a.py = sy; if (M.mount(q.a)) q.a.aim = M.dir; q.home = { x: sx, y: sy, dir: M.dir }; }); }
    return G;
  }
  // convierte en grupo de Zeus a gente que ya estaba (una célula de la milicia, una unidad de la guerra…)
  adopt(list) { const L = list.filter((q) => q && q.a.alive && !q.friendly && !q.civ); if (!L.length) return null; const G0 = L[0].zg; if (G0 && G0.ais.length === L.length && L.every((q) => q.zg === G0)) return G0; const side = L[0].a.team, G = this.group(side); for (const q of L) { if (q.a.team !== side) continue; this.detach(q); const sq = this.g.squads[G.name]; q.squad = sq; sq.members.push(q); q.sp = Object.assign({}, q.sp, { sq: G.name }); if (q.role === 'leader' && !sq.leader) sq.leader = q; G.add(q); q.home = { x: q.a.x, y: q.a.y, dir: q.a.aim }; if (q.a.veh) q.seat = [q.a.veh, q.a.seat]; } this.tidy(); return G; }
  detach(q) { const c = q.cmd; if (q.zg) q.zg.drop(q); else if (c && c.ais) { const i = c.ais.indexOf(q); if (i >= 0) c.ais.splice(i, 1); c.l0 = null; } q.cmd = null; q.push = null; const M = q.squad && q.squad.members, k = M ? M.indexOf(q) : -1; if (k >= 0) M.splice(k, 1); if (q.squad && q.squad.leader === q) q.squad.leader = null; }
  tidy() { this.groups = this.groups.filter((G) => G.ais.length); }
  // el grupo de alguien: el suyo de Zeus o, si nunca se le ha mandado nada, toda su célula
  groupOf(ai, make) { if (!ai || ai.friendly || ai.civ) return null; if (ai.zg) return ai.zg; if (!make) return null; const mates = (ai.cmd && ai.cmd.ais ? ai.cmd.ais : ai.squad ? ai.squad.members : [ai]).filter((q) => q.a.alive && !q.zg); return this.adopt(mates.length ? mates.slice() : [ai]); }
  rename(G, n) { n = String(n || '').trim().slice(0, 28); if (!n) return; const g = this.g; if (g.squads[n] && n !== G.name) n += ' ' + G.id; const S0 = g.squads[G.name]; delete g.squads[G.name]; if (S0) { S0.name = n; g.squads[n] = S0; } G.name = n; for (const q of G.ais) q.sp.sq = n; }
  // Falcon obedece a sus propias órdenes: se le mandan las equivalentes
  orders(ais, w, add) {
    const g = this.g, mine = ais.filter((q) => q.friendly), rest = ais.filter((q) => !q.friendly && !q.civ), done = new Set(), out = []; for (const q of rest) { const G = this.groupOf(q, true); if (!G || done.has(G)) continue; done.add(G); out.push(G.order(w, add)); }
    if (mine.length) { const T = { move: 'move', calm: 'move', force: 'move', sad: 'move', attack: 'suppress', defend: 'defend', house: 'clear', getin: 'mount', out: 'dismount' }[w.k]; if (T) mine.forEach((m, k) => m.command(T, w.x, w.y, null, { k, n: mine.length, v: w.v })); }
    for (const q of ais) if (q.civ) { q.set('life'); q.todo = null; q.goto(w.x, w.y); } return out;
  }
  // ---------------------------------------------------------------- vehículos
  vehicle(k, x, y, h = 0, crew, col) {
    const g = this.g, V = g.vehicles; if (!VEHS[k] || !this.room('veh')) return null; let v = V.add({ type: k, x, y, h, color: col ?? this.nid++ % 3 }), ok = false; for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [2.5, 2.5], [-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5]]) { if (this.fits(v, x + dx, y + dy, h)) { v.x = v.px = x + dx; v.y = v.py = y + dy; ok = true; break; } }
    if (!ok) { V.drop(v); return null; } v.zeus = 1; v.fuel = v.def.fuel; v.dirty = true; if (crew !== undefined && crew !== null) this.crew(v, crew); return v;
  }
  fits(v, x, y, h) { const V = this.g.vehicles, W = this.g.world; if (!W.loadedAt(x, y)) return false; if (v.stamp) V.unstamp(v); { const c = Math.cos(h), s = Math.sin(h), D = v.def; /* un poste que quede debajo no toca el contorno, pero lo deja clavado */ for (let l = -D.L / 2 + 0.1; l < D.L / 2; l += 0.18) for (let w = -D.W / 2 + 0.1; w < D.W / 2; w += 0.18) { const i = W.idx(x + c * l - s * w, y + s * l + c * w); if (i < 0 || V.solid(W, i, D)) return false; } } return !V.probe(v, x, y, h).n && !V.list.some((o) => o !== v && !o.away && dist(o.x, o.y, x, y) < Math.max(o.def.W, v.def.W) + 1.2); }
  seatsOf(v) { return SEATS[v.type] || v.def.seats.map((q, i) => i); }
  // dotación mínima: conductor, y artillero si lleva arma
  crew(v, side) { const G = this.group(side), L = this.seatsOf(v).filter((s) => !(v.seats[s] && v.seats[s].alive)), n = v.def.guns.length ? (v.def.body.ifv ? 3 : 2) : 1; for (const s of L.slice(0, n)) { const ai = this.unit(this.cat.crew[side], v.x, v.y, v.h, G); if (!ai) break; this.g.vehicles.sit(v, s, ai.a); ai.seat = [v, s]; } this.tidy(); v.dirty = true; return G; }
  // ---------------------------------------------------------------- objetos, armas fijas, morteros y minas
  put(k, x, y, rot = 0) {
    const g = this.g; if (k.startsWith('e:')) { if (!this.room('sys')) return null; let id = EID; while (g.emp(id)) id++; const e = { id, kind: k.slice(2), x: r2(x), y: r2(y), dir: r2(rot), arc: [-1.1, 1.1] }; this.addEmp(e); this.send({ k: 'emp', e }); return { k: 'e', id }; }
    if (k === 't:mort') { if (!this.room('sys')) return null; const M = g.fires.add({ side: 0, x: r2(x), y: r2(y), aim: rot, stock: { he: 16, smk: 8, ill: 6 } }); return { k: 't', id: M.id }; }
    if (k === 'n:trip') { const o = g.traps.across(x, y), q = o && g.traps.string(o.x, o.y, o.nx, o.ny, o.hw); return q && { k: 'n', id: q.m.id }; }
    if (k === 'n:trap') { if (!this.room('ai')) return null; const T = g.traps, p = T.spot(x, y, 0); if (!p) return null; const q = T.lay(x, y, p[0], p[1]); return q && { k: 'n', id: q.m.id }; }
    if (k === 'n:mine') { if (!this.room('sys')) return null; const m = { id: MID + this.nid++, x: r2(x), y: r2(y), st: 0, z: 1 }; g.mines.extra.push(m); g.mines.send(m); return { k: 'n', id: m.id }; }
    if (!CAT[k] || !this.room('obj')) return null; const p = { id: PID + this.nid++, type: k, x: r2(x), y: r2(y), rot: r2(rot), v: (this.nid * 37) % 997 }; if (g.case && (k === 'patrulla' || k === 'bearcat')) p.pais = g.case.unit; this.addProp(p); this.send({ k: 'prop', p }); g.raid?.pon?.(p); return { k: 'p', id: p.id };
  }
  compose(k, x, y, rot = 0) { const C = COMPS[k]; if (!C) return null; const c = Math.cos(rot), s = Math.sin(rot), n = C.L.filter((q) => !/:/.test(q[0])).length; if (!this.room('obj', n)) return null; return C.L.map(([t, dx, dy, a]) => this.put(t, x + dx * c - dy * s, y + dx * s + dy * c, rot + a)).filter(Boolean); }
  addProp(p) { p = Object.assign({}, p); this.props.set(p.id, p); if (p.broken) return p; this.write(p); this.g.events.emit('zprop', p); return p; }
  // escribe el objeto en la rejilla y apunta cómo estaba cada celda, para poder quitarlo sin dejar rastro
  box(p) { const d = CAT[p.type], r = Math.max(d.w, d.d, d.over ? (d.over[3] || 1) * (d.circle ? 2 : Math.max(d.w, d.d)) : 0) * 0.75 + 0.3; return [p.x - r, p.y - r, p.x + r, p.y + r]; }
  write(p) {
    const g = this.g, W = g.world, B = this.box(p), F = ['top', 'lo', 'hi', 'smat', 'lmat', 'flag'], old = new Map(); W.rect(...B, (i) => old.set(i, F.map((f) => W[f][i]))); const t = Object.assign({}, p); placeProp(W, t); p.def = t.def; p.hp = t.hp; p.log = []; for (const [i, o] of old) if (F.some((f, q) => W[f][i] !== o[q])) p.log.push([i, o, F.map((f) => W[f][i])]);
    if (p.hp > 0) { if (g.cellProp) { if (p.k === undefined) { p.k = g.D.props.length; g.D.props.push(p); } p.cells = t.cells; for (const i of t.cells) g.cellProp[i] = p.k; } else { g.refs.set(p.id, p); const at = new Map(); for (const i of t.cells) { const key = W.slotKey[(i / 262144) | 0], q = W.slots.get(key); if (!q) continue; let c = at.get(key); if (!c) { q.refs.push(p); at.set(key, (c = q.refs.length)); } W.cprop[i] = c; } } }
    W.changed(...B);
  }
  wipe(p) { const g = this.g, W = g.world, F = ['top', 'lo', 'hi', 'smat', 'lmat', 'flag']; for (const [i, o, n] of p.log || []) { if (F.some((f, q) => W[f][i] !== n[q])) continue; F.forEach((f, q) => (W[f][i] = o[q])); if (g.cellProp) g.cellProp[i] = g.cellProp[i] === p.k ? -1 : g.cellProp[i]; else if (W.cprop) W.cprop[i] = 0; } p.log = []; W.changed(...this.box(p)); }
  delProp(id) { const p = this.props.get(id); if (!p) return; this.props.delete(id); if (!p.broken) this.wipe(p); if (this.g.refs) this.g.refs.delete(id); this.g.events.emit('zpropGone', p); }
  // un trozo del territorio que vuelve a cargarse llega sin lo que se puso en él
  redo(key) { const W = this.g.world; if (!W.C || !this.props.size) return; const X = (key % W.C) * 64, Y = ((key / W.C) | 0) * 64; for (const p of this.props.values()) { if (p.broken || p.type === undefined) continue; const B = this.box(p); if (B[2] < X || B[0] > X + 64 || B[3] < Y || B[1] > Y + 64) continue; const keep = (p.log || []).filter(([i]) => { const k = W.slotKey[(i / 262144) | 0]; return k !== key && W.slots.has(k); }); p.log = keep; this.wipe(p); this.write(p); } }
  addEmp(e) { const g = this.g; if (g.emp(e.id)) return; const M = new Emplacement(g, e); M.zeus = 1; M.def0 = e; M.off = !g.world.loadedAt(M.x, M.y); g.emplacements.push(M); this.emps.set(e.id, e); g.events.emit('emplacement', M); }
  delEmp(id) { const g = this.g, M = g.emp(id); this.emps.delete(id); if (!M) return; if (M.user) M.dismount(); g.emplacements.splice(g.emplacements.indexOf(M), 1); g.events.emit('emplacementGone', M); }
  // ---------------------------------------------------------------- editar lo que hay. e: { k: 'a' persona, 'v' vehículo, 'p' objeto, 'e' arma fija, 't' mortero, 'n' mina, 'o' objetivo, 'm' marca, id }
  get(e) { const g = this.g; switch (e && e.k) { case 'a': return g.actors.find((a) => a.id === e.id) || (g.stream && (g.stream.sleeping.find((q) => q.a.id === e.id) || {}).a) || null; case 'v': return g.vehicles.get(e.id) || null; case 'p': return this.props.get(e.id) || null; case 'e': return g.emp(e.id); case 't': return g.fires.get(e.id); case 'n': return g.mines.list.find((m) => m.id === e.id) || null; case 'o': return this.tasks.find((q) => q.id === e.id) || null; case 'm': return this.marks.find((q) => q.id === e.id) || null; } return null; }
  move(e, x, y, rot) {
    const g = this.g, q = this.get(e), V = g.vehicles; if (!q) return false; switch (e.k) {
      case 'a': { if (!q.alive && !q.human) return false; const c = V.list.find((v) => !v.away && !v.dead && Math.abs(v.toLocal(x, y)[0]) < v.def.L / 2 && Math.abs(v.toLocal(x, y)[1]) < v.def.W / 2); if (c && c !== q.veh && this.board(q, c)) return true; if (c && c === q.veh) return true; const p = this.spot(x, y); if (!p) return false; this.place(q, p[0], p[1], rot); return true; }
      case 'v': { const h = rot ?? q.h; if (!this.fits(q, x, y, h)) return false; q.x = q.px = x; q.y = q.py = y; q.h = q.ph = h; q.vx = q.vy = q.w = 0; q.pilot = null; q.nb = []; if (q.over) { q.over = 0; q.roll = 0; } q.rest = 0; q.dirty = true; for (const a of q.seats) if (a) V.place(q, a); this.send({ k: 'vfix', s: V.state(q) }); return true; }
      case 'p': { const t = q.type, r = rot ?? q.rot, F = g.raid && g.raid.cosa(e.id); this.del(e); const n = this.put(t, x, y, r); if (n) { e.id = n.id; if (F) g.raid.hereda(F, n.id); } return !!n; }
      case 'e': { const d = q.def0; if (!d) return false; const u = q.user, k = q.kind; this.del(e); const n = this.put('e:' + k, x, y, rot ?? d.dir); if (n) { e.id = n.id; if (u && u.alive) { const M = g.emp(n.id); [u.x, u.y] = M.seatRest; M.mount(u); } } return !!n; }
      case 't': q.x = r2(x); q.y = r2(y); if (rot !== undefined) q.aim = q.face = rot; if (q.user) g.fires.leave(q.user); g.fires.sync(); return true;
      case 'n': if (!q.z) return false; this.del(e); { const n = this.put('n:mine', x, y); if (n) e.id = n.id; } return true;
      case 'o': case 'm': q.x = r2(x); q.y = r2(y); this.share(); return true; } return false;
  }
  // pone a una persona en un sitio, esté donde esté
  place(a, x, y, rot) { const g = this.g; if (a.remote) { this.toOwner(a, { k: 'tp', x: r2(x), y: r2(y) }); a.nb = []; } if (a.veh || a.trans) g.vehicles.remove(a); if (a.mount) a.mount.dismount(); if (a.mort) g.fires.leave(a); a.x = a.px = x; a.y = a.py = y; a.vx = a.vy = 0; a.zs = null; if (rot !== undefined && !a.human) a.aim = rot; const q = a.ai; if (q) { q.path = null; q.seat = null; q.home = { x, y, dir: rot ?? a.aim }; q.lookAng = rot ?? a.aim; } a.indoor = g.world.indoor(x, y); }
  board(a, v) { const g = this.g, s = this.seatsOf(v).find((k) => !v.seats[k]); if (s === undefined || a.downed || !a.alive || a.remote) return false; if (a.veh || a.trans) g.vehicles.remove(a); if (a.mount) a.mount.dismount(); g.vehicles.sit(v, s, a); if (a.ai) { a.ai.path = null; a.ai.seat = [v, s]; a.ai.out = 0; a.ai.route = null; } v.dirty = true; return true; }
  turn(e, rot) { const q = this.get(e); if (!q) return; if (e.k === 'a') { if (q.human) return; q.aim = rot; if (q.ai) { q.ai.lookAng = rot; if (q.ai.home) q.ai.home.dir = rot; } } else if (e.k !== 'o' && e.k !== 'm' && e.k !== 'n') this.move(e, q.x, q.y, rot); }
  del(e) {
    const g = this.g, q = this.get(e); if (!q) return false; switch (e.k) {
      case 'a': if (q.human) return false; this.gone(q); g.raid?.saca(q); return true;
      case 'v': for (const a of q.seats.slice()) if (a) { if (a.human) g.vehicles.remove(a), a.collide?.(true); else this.gone(a); } if (q.stamp) g.vehicles.unstamp(q); g.vehicles.drop(q); this.send({ k: 'vdel', id: q.id }); return true;
      case 'p': this.delProp(e.id); this.send({ k: 'pdel', id: e.id }); g.raid?.quita(e.id); return true; case 'e': if (!q.zeus) return false; this.delEmp(e.id); this.send({ k: 'edel', id: e.id }); return true;
      case 't': { const i = g.fires.tubes.indexOf(q); if (q.user) g.fires.leave(q.user); if (i >= 0) g.fires.tubes.splice(i, 1); g.fires.sync(); g.events.emit('tubeGone', q); return true; } case 'n': q.st = 2; q.off = 1; g.mines.send(q); return true;
      case 'o': this.tasks = this.tasks.filter((k) => k !== q); this.share(); return true; case 'm': this.marks = this.marks.filter((k) => k !== q); this.share(); return true; } return false;
  }
  gone(a) { const g = this.g, q = a.ai; g.vehicles.remove(a); if (a.mount) a.mount.dismount(); if (a.mort) g.fires.leave(a); if (q) { if (q.zg || q.cmd) this.detach(q); else if (q.squad) { const k = q.squad.members.indexOf(q); if (k >= 0) q.squad.members.splice(k, 1); } if (q.civ && q.h && q.h.L) { const k = q.h.L.indexOf(q); if (k >= 0) q.h.L.splice(k, 1); } if (q.man && g.front) { q.man.st = 2; q.man.hp = 0; g.front.men.delete(q.man.id); } for (const L of [g.ai, g.hostiles, g.troops || [], g.civs || [], g.bys || [], g.squad, g.mates || [], g.stream ? g.stream.sleeping : []]) { const k = L.indexOf(q); if (k >= 0) L.splice(k, 1); } } const k = g.actors.indexOf(a); if (k >= 0) g.actors.splice(k, 1); for (const b of g.loot.list.slice()) if (b.actor === a || b.a === a) g.loot.remove(b); a.alive = false; a.gone = true; g.events.emit('leave', a); if (g.net) g.net.T.broadcast({ t: 'gone', id: a.id, q: 1 }); this.tidy(); }
  // destruir: mata, vuela el vehículo o revienta el objeto
  kill(e) {
    const g = this.g, q = this.get(e); if (!q) return; if (e.k === 'a') { if (!q.alive) return; if (q.remote) { this.toOwner(q, { k: 'kill' }); return; } q.god = 0; q.health.cause = 'Zeus'; q.health.dead = true; q.die(q.aim + Math.PI, null); } else if (e.k === 'v') { if (q.dead) return; const x = q.x, y = q.y; q.god = 0; if (q.def.body.ifv) g.vehicles.cookoff(q, null); else { q.dead = true; q.fire = 1; q.stopEngine(); for (const id of ['engine', 'battery']) if (id in q.hp) q.hp[id] = 0; q.dirty = true; } g.explosives.explode(x, y, 0.9, null, 'rpg'); } else if (e.k === 'n') { if (q.st < 2) g.mines.blow(q, null); } else if (e.k === 't') g.fires.wreck(q); else if (e.k === 'p') { const x = q.x, y = q.y; g.explosives.explode(x, y, 0.4, null, 'frag'); this.del(e); } else if (e.k === 'e') { g.explosives.explode(q.x, q.y, 0.6, null, 'frag'); this.del(e); }
  }
  fresh(a) { const H0 = a.health, H = new Health({}); H.plate = H0.plateClass ? Math.max(H0.plate || 0, a.team === 0 ? 100 : H0.plate || 0) : H0.plate; H.plateClass = H0.plateClass; H.helmet = H0.helmet; a.health = H; a.downed = false; a.supp = 0; a.bandages = Math.max(a.bandages || 0, 2); }
  heal(e) { const q = this.get(e); if (!q) return; if (e.k === 'a') { if (!q.alive) return; if (q.remote) { this.toOwner(q, { k: 'heal' }); return; } this.fresh(q); const a = q.ai; if (a && (a.state === 'wounded' || a.state === 'hurt')) { a.state = a.friendly ? 'follow' : a.civ ? 'life' : 'idle'; a.stateT = 0; } } else if (e.k === 'v') { const v = q; for (const k in v.hp) v.hp[k] = 1; v.wear = v.wear.map(() => 0); v.dents = []; v.holes = []; v.leak = 0; v.fire = 0; v.dead = false; v.blown = 0; v.toss = null; if (v.over) { v.over = 0; v.roll = 0; } v.fuel = v.def.fuel; v.dirty = true; this.send({ k: 'vnew', id: v.id }); this.g.events.emit('vehicleFixed', v); } }
  // munición y material
  supply(a) { if (!a.alive) return; if (a.remote) { this.toOwner(a, { k: 'sup' }); return; } if (a.inv && a.role && ROLES[a.role]) { a.setInventory(buildLoadout(a.role, null, a.gear9)); } else for (const G of a.guns) { const n = makeGun(G.id, 6); G.mag = n.mag; G.chamber = n.chamber; G.mags = n.mags; G.heat = G.ch = G.cw = 0; G.jam = false; } if (a.ammoBag !== undefined) a.ammoBag = BAG; a.grenades = Math.max(a.grenades || 0, 1); if (a === this.g.player.a) this.g.hud?.invChanged?.(); }
  // un jugador caído vuelve a la partida, entero y con su equipo
  revive(a, x, y, net) {
    const g = this.g; if (a.alive) return; g.vehicles.remove(a); if (a.mount) a.mount.dismount(); if (a.mort) g.fires.leave(a); for (const v of g.vehicles.list) v.seats.forEach((o, i) => { if (o === a) v.seats[i] = null; }); a.trans = a.pull = null; for (const b of g.loot.list.slice()) if (b.actor === a || b.a === a) g.loot.remove(b); g.events.emit('leave', a); a.view = a.rig = null; a.alive = true; a.gone = false; a.fall = null; a.lastHit = null; a.lastHitFrom = null; a._netDie = false; if (a.k9) { a.falls = a.end9 = 0; if (!g.net || g.net.isHost) g.net?.toReady({ t: 'k9', k: 'falls', id: a.id, n: 0 }); } a.act = null; a.downed = false; a._bc = null; a.deathT = undefined; a.health = new Health({ plate: 3, helmet: 1 }); if (a.role) a.setInventory(buildLoadout(a.role, null, a.gear9)); a.x = a.px = x; a.y = a.py = y; a.vx = a.vy = 0; a.nb = []; a.veh = null; a.zs = null; a.mount = null; a.crouch = false; g.events.emit('back', a); if (!g.actors.includes(a)) g.actors.push(a); g.overT = false; if (!net) this.send({ k: 'rev', id: a.id, x: r2(x), y: r2(y) }); if (a === g.player.a) { g.player.trigLatch = true; g.hud?.toast('Vuelves a estar en pie'); }
  }
  god(a, v) { a.god = v ? 1 : 0; if (a.remote && a.human) this.toOwner(a, { k: 'god', v: a.god }); }
  // ---------------------------------------------------------------- herramientas sobre un punto
  tool(k, x, y) {
    const g = this.g, F = g.fires, from = (r) => { const a = rnd(0, TAU); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }, sh = (s, px, py, r = 620) => { const [x0, y0] = from(r); F.shoot({ x0, y0, x: px, y: py, sh: s, by: 0, side: 2, tube: 0, far: 1 }); };
    if (k === 'f_he') for (let i = 0; i < 6; i++) g.later(i * 1.5, () => sh('he', x + rnd(-11, 11), y + rnd(-11, 11))); else if (k === 'f_one') sh('he', x, y, 240); else if (k === 'f_smk') { const a = rnd(0, TAU); for (const i of [-1, 0, 1]) g.later((i + 1) * 0.8, () => sh('smk', x + Math.cos(a) * i * 9, y + Math.sin(a) * i * 9, 200)); } else if (k === 'f_ill') sh('ill', x, y, 260);
    else if (k[1] === '_' && k[0] === 'o') return g.raid ? g.raid.zeusTool(k, x, y) : '';
    else if (k === 'bolt') { this.bolt(x, y); this.send({ k: 'bolt', x: r2(x), y: r2(y) }); for (const a of near(g, x, y, 4).slice()) if (a.alive && dist(a.x, a.y, x, y) < 1.1) this.kill({ k: 'a', id: a.id }); g.explosives.explode(x, y, 0.2, null, 'gl'); } else if (k === 'boom') g.explosives.explode(x, y, 0.4, null, 'mort');
    else if (k === 'heal') { let n = 0; for (const a of g.actors) if (a.alive && dist(a.x, a.y, x, y) < 8) { this.heal({ k: 'a', id: a.id }); n++; } return `${n} ${n === 1 ? 'persona curada' : 'personas curadas'}`; } else if (k === 'supply') { let n = 0; for (const a of g.actors) if (a.alive && a.team === 0 && dist(a.x, a.y, x, y) < 12) { this.supply(a); n++; } return `${n} con munición y material completos`; }
    else if (k === 'revive') { const L = g.humans.filter((h) => !h.alive && !h.left); L.forEach((a, i) => { const p = this.spot(x + (i % 2), y + (i >> 1)); if (p) this.revive(a, p[0], p[1]); }); return L.length ? `${L.length === 1 ? 'Vuelve un jugador' : `Vuelven ${L.length} jugadores`}` : 'No hay jugadores caídos'; }
    else if (k === 'tp') { g.humans.filter((h) => h.alive).forEach((a, i) => { const p = this.spot(x + (i % 2) * 1.2, y + (i >> 1) * 1.2); if (p) this.place(a, p[0], p[1]); }); } return '';
  }
  bolt(x, y) { const g = this.g; g.flashT = Math.max(g.flashT || 0, dist(g.player.a.x, g.player.a.y, x, y) < 40 ? 0.5 : 0.2); g.events.emit('bolt', x, y); g.audio?.explosion?.(x, y, 1, 2.6, 'bolt'); }
  // ---------------------------------------------------------------- escenario
  setEnv(k, quiet) { const g = this.g, E = ENV[k]; if (!E) return; if (g.clock) { g.clock.set({ dawn: 6.8, noon: 12.5, dusk: 17.6, night: 1 }[k]); if (!quiet) this.send({ k: 'env', e: k }); return; } this.env = k; g.env = E; const was = g.night; g.night = E.night; if (g.stream) g.stream.lights(); else if (g.D.lights) g.lights = g.D.lights.filter((l) => l.fire || (l.night ? g.night : false)); if (g.civil) g.civil.out = !g.night; if (g.night && !was && this.auth) for (const h of g.hostiles) h.a.torch = h.a.torch || S.next() < 0.6; g.events.emit('env', E); if (!quiet) this.send({ k: 'env', e: k }); }
  setDust(v, quiet) { this.dust = clamp(v, 0, 1); this.g.dust = this.dust; if (!quiet) this.send({ k: 'dust', v: this.dust }); }
  setWind(sp, dir, quiet) { this.g.wind[0] = Math.cos(dir) * sp; this.g.wind[1] = Math.sin(dir) * sp; this.wind = [sp, dir]; if (!quiet) this.send({ k: 'wind', v: this.wind }); }
  task(o) { if (o.id) { const q = this.tasks.find((t) => t.id === o.id); if (!q) return null; const s0 = q.s; Object.assign(q, o); this.share(); if (q.s !== s0) this.say(q.s === 1 ? `Objetivo cumplido: ${q.n}` : q.s === 2 ? `Objetivo fallido: ${q.n}` : `Objetivo pendiente: ${q.n}`); return q; } if (!this.room('sys')) return null; const q = { id: this.nid++, k: TASKS.includes(o.k) ? o.k : TASKS[0], n: String(o.n || o.k || TASKS[0]).slice(0, 60), x: r2(o.x), y: r2(o.y), s: 0 }; this.tasks.push(q); this.share(); this.say(`Nuevo objetivo: ${q.n}`); return q; }
  mark(o) { if (o.id) { const q = this.marks.find((t) => t.id === o.id); if (q) Object.assign(q, o); this.share(); return q; } if (!this.room('sys')) return null; const q = { id: this.nid++, n: String(o.n || 'Marca').slice(0, 40), c: o.c || 'ac', x: r2(o.x), y: r2(o.y) }; this.marks.push(q); this.share(); return q; }
  share() { this.send({ k: 'tasks', o: this.tasks, m: this.marks }); this.ver = (this.ver || 0) + 1; }
  say(t) { t = String(t).slice(0, 160); const g = this.g; g.audio?.radio(g.player.a.x, g.player.a.y); g.hud?.squadMsg('Mando', esc(t)); g.hud?.toast(t); this.send({ k: 'say', x: t }); }
  clean() { const g = this.g; let n = 0; for (const a of g.actors.slice()) if (!a.alive && !a.human) { this.gone(a); n++; } for (const v of g.vehicles.list.slice()) if ((v.dead || v.over) && !v.seats.some((o) => o && o.alive)) { this.del({ k: 'v', id: v.id }); n++; } return n; }
  empty() { const g = this.g; let n = 0; for (const L of [g.actors.slice(), g.stream ? g.stream.sleeping.map((q) => q.a) : []]) for (const a of L) if (a.team === 1) { this.gone(a); this.g.raid?.saca(a); n++; } return n; }
  end(win) { const g = this.g; g.overT = true; const O = g.front && g.front.ops; if (O) { for (const o of O.op.main) if (!o.s) o.s = win ? 1 : 2; O.end(win ? 'zeus' : 'caidos'); } else g.events.emit('over', win, win ? '' : 'Zeus ha dado la operación por perdida.'); }
  // ---------------------------------------------------------------- control directo: el jugador pasa a mover a otro soldado y su operador espera, a salvo
  whyNot(a) { return !a || !a.alive ? 'Está muerto' : a.human ? 'Ese es un jugador' : a.team === 2 ? 'A un vecino no se le puede llevar' : a.downed ? 'Está en el suelo' : a.asleep ? 'Está demasiado lejos para llevarlo' : a.trans ? 'Espera a que termine de subir o bajar' : ''; }
  possess(a) {
    const g = this.g, why = this.whyNot(a); if (why || !this.auth) return why || 'Solo el anfitrión'; if (this.body) this.release(); const q = a.ai, B = g.player; this.body = { a: B.a, pc: B, q, a2: a, hit: a.onHit, near: a.onNearMiss }; const k = g.ai.indexOf(q); if (k >= 0) g.ai.splice(k, 1); q.path = null; q.route = null; q.led = 1; if (a.act && a.act.soft) a.act = null;
    g.player = ctlFor(g, a); g.player.trigLatch = true; B.a.isPlayer = false; a.isPlayer = true; a.crouch = a.low = a.blind = false; a.leanT = 0; if (a.act && !a.busy) a.act = null; if (!a.inv && !a.k9) { const gi = a.gi; a.setInventory(fieldKit(a)); a.gi = Math.min(gi, a.guns.length - 1); } for (const m of g.squad) if (!m.leaderA || m.leaderA === a) m.leaderA = B.a; g.viewer = a; g.events.emit('zbody', a); return '';
  }
  release() {
    const g = this.g, B = this.body; if (!B) return; const a = B.a2, q = B.q; this.body = null; g.player = B.pc; a.isPlayer = false; B.a.isPlayer = true; a.onHit = B.hit; a.onNearMiss = B.near; a.field = null; a.sprint = a.ads = a.walk = false; a.flashlight = false; q.led = 0; if (q.back) { a.bit = null; q.back(); } if (a.alive && !a.gone) { q.home = { x: a.x, y: a.y, dir: a.aim }; q.seat = a.veh ? [a.veh, a.seat] : null; q.path = null; if (!g.ai.includes(q)) g.ai.push(q); } g.viewer = B.a; g.player.trigLatch = true; g.events.emit('zbody', null);
  }
  // ---------------------------------------------------------------- aviso de un invitado
  ping(a, x, y) { const t = this.g.time; if (t - (this.pt.get(a) ?? -9) < 1) return; this.pt.set(a, t); this.pings.push({ a, x, y, t }); if (this.pings.length > 5) this.pings.shift(); this.g.events.emit('zping', a, x, y); }
  // ---------------------------------------------------------------- paso
  update(dt) {
    const g = this.g; if (!this.auth) return; for (const G of this.groups) G.update(dt); if ((this.tt = (this.tt || 0) - dt) <= 0) { this.tt = 2; for (const G of this.groups) for (const q of G.ais.slice()) if (q.a.gone || !q.a.alive) G.drop(q); this.tidy(); }
    if (this.body) { const o = this.body.a; if (o.alive) { if (!o.ghost) o.health.update(dt, 1); if (o.health.dead) o.die(o.aim, null); else if (!o.veh && !o.mount) o.move(dt, 0, 0); } } const B = this.body ? this.body.a : g.player.a, safe = this.shield && (this.on || !!this.body), air = !!B.ride || (g.arr && g.time - (g.arr.me ?? -9) < 1.5); if (!air && B.ghost !== safe) { B.ghost = safe; if (safe) { B.supp = 0; } } if (this.lostT && g.time > this.lostT) { this.lostT = 0; g.events.emit('zlost'); }
  }
  // ---------------------------------------------------------------- red: lo que recibe un invitado
  apply(m) {
    const g = this.g, me = g.player.a; switch (m.k) {
      case 'prop': if (!this.props.has(m.p.id)) this.addProp(m.p); return; case 'pdel': this.delProp(m.id); return; case 'emp': this.addEmp(m.e); return; case 'edel': this.delEmp(m.id); return;
      case 'vdel': { const v = g.vehicles.get(m.id); if (!v) return; for (const a of v.seats.slice()) if (a) g.vehicles.remove(a); if (v.stamp) g.vehicles.unstamp(v); g.vehicles.drop(v); return; }
      case 'vfix': { const v = g.vehicles.get(m.s.id); if (v) v.nb = []; g.vehicles.apply(Object.assign({ fix: 1 }, m.s)); return; } case 'vnew': { const v = g.vehicles.get(m.id); if (v) { v.dents = []; v.holes = []; v.dead = false; v.blown = 0; v.toss = null; g.events.emit('vehicleFixed', v); } return; }
      case 'env': this.setEnv(m.e, true); return; case 'dust': this.setDust(m.v, true); return; case 'storm': g.storm.set(m.v); return; case 'wind': this.setWind(m.v[0], m.v[1], true); return; case 'tasks': this.tasks = m.o; this.marks = m.m; this.ver = (this.ver || 0) + 1; return; case 'say': g.audio?.radio(me.x, me.y); g.hud?.squadMsg('Mando', esc(m.x)); g.hud?.toast(m.x); return; case 'bolt': this.bolt(m.x, m.y); return;
      case 'tp': if (me.veh || me.trans) g.vehicles.remove(me); if (me.mount) me.mount.dismount(); me.x = me.px = m.x; me.y = me.py = m.y; me.vx = me.vy = 0; me.zs = null; return; case 'kill': if (me.alive) { me.god = 0; me.health.cause = 'Zeus'; me.health.dead = true; me.die(me.aim + Math.PI, null); } return; case 'heal': if (me.alive) this.fresh(me); return; case 'sup': this.supply(me); g.hud?.toast('Te han reabastecido'); return; case 'god': me.god = m.v; return;
      case 'rev': { const a = g.net.byId.get(m.id); if (a) this.revive(a, m.x, m.y, true); return; } }
  }
  state() { return { p: [...this.props.values()].map((p) => ({ id: p.id, type: p.type, x: p.x, y: p.y, rot: p.rot, v: p.v, pais: p.pais, broken: p.broken ? 1 : undefined })), e: [...this.emps.values()], env: this.env, dust: this.dust, storm: this.g.storm ? this.g.storm.pack() : null, wind: this.wind, o: this.tasks, m: this.marks }; }
  restore(s) { if (!s) return; const P = new Set(s.p.map((p) => p.id)), E = new Set(s.e.map((e) => e.id)); for (const id of [...this.props.keys()]) if (!P.has(id)) this.delProp(id); for (const p of s.p) if (!this.props.has(p.id)) this.addProp(p); for (const id of [...this.emps.keys()]) if (!E.has(id)) this.delEmp(id); for (const e of s.e) this.addEmp(e); if (s.env && s.env !== this.env) this.setEnv(s.env, true); if (s.dust !== this.dust) this.setDust(s.dust || 0, true); if (this.g.storm && !this.g.storm.auth) this.g.storm.set(s.storm); if (s.wind) this.setWind(s.wind[0], s.wind[1], true); this.tasks = s.o; this.marks = s.m; this.ver = (this.ver || 0) + 1; }
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const propName = (t) => PN[t] || t;
