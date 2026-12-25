// Evacuación en helicóptero. Se pide desde la rueda de órdenes sobre un claro: se marca con humo, el Black Hawk viene, se posa, espera y se va con quien
// haya subido. A los heridos graves se los sube a pulso. En Karzhán lleva a la base más cercana y baja allí a todo el mundo, curado; en una misión de
// barrio, si suben todos es la extracción, y si solo van heridos, vuelven curados por la avenida.
// Manda el anfitrión. El vuelo sale del reloj, como en la llegada (arrive.js): los demás reciben en qué fase está y quién va dentro.
//   ph 0 de camino, aún no se ve · 1 llega · 2 posado · 3 se va          leg 1 os recoge · 2 os deja en la base
import { dist, clamp } from '../core/util.js';
import { HSEAT, FLY, heliNew, heliIn, heliSit, heliOut } from './arrive.js';
import { Escorted } from './escort.js';
const SEATS = 11, STAY = 45, CUT = 8.5, LATE = 0.36, COST = [0, 0, 20];
const door = (S, i) => { const q = HSEAT[i % 8], c = Math.cos(S.dir), s = Math.sin(S.dir), ly = q[2] * 2.1; return [S.x + c * q[0] - s * ly, S.y + s * q[0] + c * ly]; };
export class Evac {
  constructor(g) { this.g = g; g.evac = this; this.pre = 'evac'; this.k = 'helo'; this.scene = false; this.S = null; this.H = null; this.L = []; this.dust = 0; this.used = 0; this.next = 0; this.syncT = 0; Object.defineProperty(g, 'fly', { configurable: true, get() { return g.evac.H ? g.evac : g.arr; } }); }
  get host() { return !this.g.net || this.g.net.isHost; } get e() { return this.S; }
  get sw() { const S = this.S, W = this.g.world; return Math.abs(Math.sin(S.dir)) > 0.5 ? (S.x > W.wm / 2 ? 1 : -1) * (Math.sign(Math.sin(S.dir)) || 1) : (S.y > W.hm / 2 ? -1 : 1) * (Math.sign(Math.cos(S.dir)) || 1); }
  say(t, k = 'info') { const g = this.g, N = g.net; g.audio?.radio?.(g.player.a.x, g.player.a.y); g.hud?.squadMsg?.('Dustoff', t); if (N && N.isHost) N.T.broadcast({ t: 'rad', n: 'Dustoff', x: t }); void k; }
  // ---------------------------------------------------------------- dónde se puede posar: nada alto a menos de 8,5 m (el rotor) ni bultos debajo
  clear(x, y) {
    const W = this.g.world; if (!W.loadedAt || W.loadedAt(x, y) === false) return false; if (!this.g.terr && (x < 9 || y < 9 || x > W.wm - 9 || y > W.hm - 9)) return false; let ok = true; W.rect(x - 8.6, y - 8.6, x + 8.6, y + 8.6, (i) => { if (!ok) return; const d = Math.hypot(W.cellX(i) / 8 - x, W.cellY(i) / 8 - y); if (d > 8.6) return; const t = Math.max(W.top[i], W.hi[i] > W.lo[i] ? W.hi[i] : 0); if (W.bid[i] || t > 1.5 || (d < 3.4 && t > 0.35)) ok = false; }); if (!ok) return false;
    if (this.g.terr && this.g.terr.wadiD && this.g.terr.wadiD(x, y) < 5) return false; const c = W.nearestNav(x + 2.4, y, 2); return c >= 0 && !this.g.vehicles.list.some((v) => !v.asleep && dist(v.x, v.y, x, y) < 7 + v.def.L / 2);
  }
  find(x, y, R = 16) { if (this.clear(x, y)) return [x, y]; for (let r = 1.5; r <= R; r += 1.5) for (let k = 0, n = Math.ceil(r * 3); k < n; k++) { const a = k / n * 6.283, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (this.clear(X, Y)) return [X, Y]; } return null; }
  // por qué no se puede pedir; '' si se puede
  no(by, x, y) {
    const g = this.g, L = g.lib; if (g.arr && !g.arr.over) return 'Aún estáis llegando'; if (this.S) return 'El helicóptero ya está de camino'; if (g.time < this.next) return `La tripulación está repostando: ${Math.ceil((this.next - g.time) / 60)} min`; if (!L && this.used >= 2) return 'Ya no quedan salidas para esta misión'; if (dist(by.x, by.y, x, y) > 70) return 'Marca un sitio más cerca: hay que señalarlo con humo'; if (!g.storm.flyable(x, y, 95)) return 'Con la tormenta de arena no pueden volar';
    if (L) { const q = L.T.secs.find((z) => !L.mine(z.id) && ['capital', 'base'].includes(z.t) && x > z.r[0] - 30 && x < z.r[2] + 30 && y > z.r[1] - 30 && y < z.r[3] + 30); if (q) return `Dentro de ${q.n} lo derribarían: sacad a la gente fuera`; if (!L.can(COST)) return `Falta combustible: cuesta ${COST[2]}`; } return '';
  }
  call(by, x, y) {
    const g = this.g, L = g.lib; if (!this.host || !by || !by.alive) return ''; const n = this.no(by, x, y); if (n) return n; const p = this.find(x, y); if (!p) return 'Ahí no cabe: hace falta un claro de unos 17 m'; let eta = 32, base = null; if (L) { base = L.s.fobs.slice().sort((a, b) => dist(a.x, a.y, p[0], p[1]) - dist(b.x, b.y, p[0], p[1]))[0]; eta = clamp(dist(base.x, base.y, p[0], p[1]) / 45, 24, 80); L.take(COST); }
    // entra por donde haya menos casas altas; en mapas pequeños, desde el borde más cercano
    const W = g.world, dir = L ? Math.atan2(p[1] - base.y, p[0] - base.x) : (() => { const E = [[W.wm - p[0], Math.PI], [p[0], 0], [p[1], Math.PI / 2], [W.hm - p[1], -Math.PI / 2]].sort((a, b) => a[0] - b[0]); return E[0][1]; })();
    this.S = { x: +p[0].toFixed(2), y: +p[1].toFixed(2), dir: +dir.toFixed(3), ph: 0, t: 0, eta: Math.round(eta), leg: 1, by: by.id, b: base ? base.id : 0 }; this.L = []; this.H = null; this.used++; g.audio?.foley?.('gren_pin', by.x, by.y, 1); this.send(); this.say(`Recibido. Vemos el humo: ${Math.round(eta + FLY)} segundos. Asegurad la zona.`); return 'Helicóptero de camino';
  }
  // ---------------------------------------------------------------- red
  send() { const g = this.g, S = this.S; this.syncT = 1; if (g.net && g.net.isHost) g.net.toReady({ t: 'evac', s: this.pack() }); void S; }
  pack() { const S = this.S; return S ? Object.assign({}, S, { t: +S.t.toFixed(2), L: this.L.map((a) => [a.id, a.ride ? a.ride.i : 0]) }) : null; }
  apply(q) {
    const g = this.g; if (!q) { for (const a of this.L.slice()) this.off(a); this.S = this.H = null; this.dust = 0; return; } const S = this.S, nu = !S || S.leg !== q.leg; if (nu) { if (q.leg === 2 && g.stream && this.L.includes(g.player.a)) g.stream.prime(q.x, q.y, 90); this.H = null; } const t0 = S && !nu && S.ph === q.ph && Math.abs(S.t - q.t) < 0.45 ? S.t + (q.t - S.t) * 0.2 : q.t; const L = q.L; this.S = Object.assign({}, q, { t: t0 }); delete this.S.L; if (nu && q.leg === 2) this.cut(); if (!S || S.ph !== q.ph) if (this.H) this.H.h0 = undefined;
    for (const a of this.L.slice()) if (!L.some((k) => k[0] === a.id)) this.off(a); for (const [id, i] of L) { const a = g.net.byId.get(id); if (a && !this.L.includes(a)) this.on(a, i); }
  }
  cut() { if (this.g.player.a.ride) this.g.events.emit('cut'); }
  // ---------------------------------------------------------------- subir y bajar
  free0() { for (let i = 0; i < SEATS; i++) if (!this.L.some((a) => a.ride && a.ride.i === i)) return i; return -1; }
  on(a, i) { const g = this.g; if (a.veh || a.trans) g.vehicles.remove(a); if (a.mount) a.mount.dismount(); if (a.mort) g.fires.leave(a); if (g.drag.on(a)) { const d = g.drag.L.find((p) => p.o === a); if (d) g.drag.drop(d.a); } a.act = null; a.ride = { i, z: this.H ? this.H.z : 0, st: 1, hide: 1, ev: 1 }; a.ghost = true; a.vx = a.vy = a.speed = 0; if (a.ai) { a.ai.path = null; } this.L.push(a); if (a === g.player.a) g.hud?.toast('Dentro. Cuando estéis todos, se va solo'); }
  off(a, x, y, face) { const g = this.g, W = g.world, k = this.L.indexOf(a); if (k >= 0) this.L.splice(k, 1); a.ride = null; g.later(1, () => { if (!a.ride) a.ghost = false; }); if (x === undefined) return; if (!a.remote || !g.net) { const n = W.nearestNav(x, y, 8); if (n >= 0) [x, y] = W.navXY(n); a.x = a.px = x; a.y = a.py = y; a.vx = a.vy = 0; if (face !== undefined) a.aim = face; } a.zs = null; a.indoor = W.indoor(a.x, a.y); if (a.ai) { a.ai.path = null; a.ai.home = { x: a.x, y: a.y, dir: a.aim }; } if (a === g.player.a) g.events.emit('landed', this); }
  // baja a alguien en un sitio. A quien juega en otra máquina se lo coloca ella, un momento después de saber que ya no va dentro
  drop(a, x, y, face) { const g = this.g; if (!a.remote) { this.off(a, x, y, face); return; } this.off(a, x, y, face); g.later(0.15, () => { const p = g.zeus.spot(x, y); if (p && a.alive && !a.ride) g.zeus.place(a, p[0], p[1]); }); }
  board(a) { const i = this.free0(); if (i < 0) return false; this.on(a, i); this.send(); return true; }
  get people() { return this.g.humans.filter((h) => h.alive && !h.gone && !h.left); }
  acts(a) {
    const S = this.S; if (!S || S.ph !== 2 || S.leg !== 1 || a.veh || a.ride) return []; const g = this.g, out = []; let b = null; for (const o of g.actors) if (o !== a && o.team === 0 && o.alive && o.downed && !o.ride && !o.gone && !o.veh && dist(o.x, o.y, a.x, a.y) < 1.9 && dist(o.x, o.y, S.x, S.y) < 8.5) { const d = dist(o.x, o.y, a.x, a.y); if (!b || d < b.d) b = { o, d }; } if (b) out.push({ id: 'evacher' + b.o.id, x: b.o.x, y: b.o.y, r: 1.9, l: `Subir a ${g.hud ? g.hud.mateName(b.o) : 'un herido'}`, d: 2.2 });
    if (this.L.length < SEATS && !(a.carry)) for (const i of [2, 3]) { const [x, y] = door(S, i); if (dist(x, y, a.x, a.y) < 4.2) { if (out.some((q) => q.id === 'evacsube')) continue; out.push({ id: 'evacsube', x, y, r: 4.2, l: this.g.lib || (this.g.warView && this.g.warView.lib) ? 'Subir: vuelta a la base' : 'Subir al helicóptero', d: 0.7 }); } } return out;
  }
  act(id, by) {
    const g = this.g, S = this.S; if (!S || !by.alive) return ''; if (id === 'evacya') { if (by.ride && S.ph === 2) { S.now = 1; } return ''; } if (id === 'evacbaja') { if (by.ride && S.ph === 2 && S.leg === 1) { const [x, y] = door(S, by.ride.i); this.drop(by, x, y); this.send(); } return ''; } if (S.ph !== 2 || S.leg !== 1 || by.downed || by.ride) return '';
    if (id === 'evacsube') { if (dist(by.x, by.y, S.x, S.y) > 6) return ''; if (!this.board(by)) return 'Va lleno'; return ''; } if (id.startsWith('evacher')) { const o = g.actors.find((q) => 'evacher' + q.id === id); if (!o || !o.downed || dist(o.x, o.y, S.x, S.y) > 9.5 || dist(o.x, o.y, by.x, by.y) > 3.4) return ''; if (!this.board(o)) return 'Va lleno'; g.audio?.foley?.('rl_cloth', o.x, o.y, 2); return ''; } return '';
  }
  // teclas de quien va dentro mientras está posado
  keys(a, inp) { const S = this.S; if (!S || S.ph !== 2 || S.leg !== 1 || inp.locked) return; const go = inp.pressed('KeyF') ? 'evacya' : inp.pressed('KeyE') ? 'evacbaja' : ''; if (!go) return; const g = this.g; if (g.net && !g.net.isHost) g.net.toHost({ t: 'opact', id: go, by: a.id }); else this.act(go, a); }
  // ---------------------------------------------------------------- cada paso
  update(dt) {
    const g = this.g, S = this.S; if (!S) return; S.t += dt; if (this.host && (this.syncT -= dt) <= 0) this.send();
    if (S.ph === 0) { if (this.host && S.t >= S.eta) { const hot = g.hostiles.filter((h) => h.a.alive && !h.a.downed && !h.a.asleep && h.state === 'combat' && dist(h.a.x, h.a.y, S.x, S.y) < 32).length; if (hot > 2 && S.t < S.eta + 30) { if (!S.hot) { S.hot = 1; this.say('Zona caliente, damos una vuelta. Limpiadla.', 'mal'); } } else { S.ph = 1; S.t = 0; this.send(); } } return; }
    const H = this.H || (this.H = heliNew(S)); if (S.ph === 1) { const T = S.t; heliIn(H, S, T, dt, this.sw); if (T >= FLY) { if (this.host) { S.ph = 2; S.t = 0; this.send(); } g.audio?.foley?.('bodyfall', S.x, S.y, 1.4); if (this.host && S.leg === 1) this.say('En tierra. Heridos primero.'); } }
    else if (S.ph === 2) { heliSit(H, S, S.t, dt); H.h0 = undefined; if (this.host) S.leg === 1 ? this.load(dt) : this.unload(); } else { heliOut(H, S.t, dt, this.sw); if (this.host) this.away(); if (!this.S || !this.H) return; }
    this.dust = H.z < 16 ? Math.pow(1 - H.z / 16, 1.4) : 0; if (this.host && (this.nT = (this.nT || 0) - dt) <= 0 && H.z < 45) { this.nT = 1.6; g.noise(H.x, H.y, 150, 'engine', g.humans[0]); }
    const c = Math.cos(H.h), s = Math.sin(H.h); for (const a of this.L) { const R = a.ride; if (!R) continue; const q = HSEAT[R.i % 8]; R.z = H.z; const x = H.x + c * q[0] - s * q[1], y = H.y + s * q[0] + c * q[1]; a.vx = a.vy = a.speed = 0; a.px = a.x === undefined ? x : a.x; a.py = a.y; if (Math.hypot(x - a.x, y - a.y) > 6) { a.px = x; a.py = y; } a.x = x; a.y = y; a.crouch = true; if (!a.isPlayer && !a.human) a.aim = H.h + q[2] * 1.57; }
  }
  // ---------------------------------------------------------------- posado: suben, y cuándo se va
  load(dt) {
    const g = this.g, S = this.S; if ((this.lt = (this.lt || 0) - dt) > 0) return; const q = 0.3; this.lt = q; const P = this.people, IN = P.filter((h) => h.ride && h.ride.ev), up = IN.some((h) => !h.downed), left = P.filter((h) => !h.ride), all = P.length && !left.length;
    // la tripulación mete a quien esté tirado al pie de la puerta
    for (const o of g.actors) if (o.team === 0 && o.alive && o.downed && !o.gone && !o.ride && !o.veh && !o.captive && dist(o.x, o.y, S.x, S.y) < 4.6) { o._ev = (o._ev || 0) + q; if (o._ev > 2.2) { o._ev = 0; this.board(o); } }
    // con quien manda dentro, los suyos suben solos
    if (up) for (const m of g.ai) { const a = m.a; if (a.team || !a.alive || a.downed || a.ride || a.human || a.veh || a.trans || a.captive || !(g.squad.includes(m) || m instanceof Escorted)) continue; const d = dist(a.x, a.y, S.x, S.y); if (d > 60) continue; if (d < 4.2) { if (this.board(a)) m._ev = 0; continue; } if (!(m._ev > g.time)) { m._ev = g.time + 2.5; const [x, y] = door(S, (a.id % 2) + 2); if (m.command) m.command('move', x, y); } }
    const wait = up && g.ai.some((m) => (g.squad.includes(m) || m instanceof Escorted) && m.a.alive && !m.a.ride && !m.a.captive && !m.a.downed && !m.a.veh && dist(m.a.x, m.a.y, S.x, S.y) < 60) && this.L.length < SEATS; S.al = all ? (S.al || 0) + q : 0; const near = g.actors.some((o) => o.team === 0 && o.alive && !o.gone && !o.ride && !o.captive && dist(o.x, o.y, S.x, S.y) < 22 && (o.downed || o.human)); S.id = this.L.length && !near ? (S.id || 0) + q : 0;
    if (S.t > 3 && (S.now || S.t > STAY || (S.al > 1.4 && (!wait || S.al > 16)) || (!all && !up && S.id > 5) || (!this.L.length && S.t > 24 && !near))) { if (S.t > STAY && !this.L.length) this.say('No podemos esperar más. Nos vamos.', 'mal'); else this.say('Todos a bordo. Despegamos.'); S.ph = 3; S.t = 0; this.send(); }
  }
  // en el aire: a los pocos segundos, quien va dentro ya está llegando
  away() {
    const g = this.g, S = this.S, L = g.lib; if (S.leg === 1 && this.L.length && S.t > CUT) { if (L) { this.home(); return; } const M = g.mission, P = this.people, all = P.length && P.every((h) => h.ride); if (M && !M.done && all) { const keep = this.L.slice(); void keep; M.foot = M.foot || 0; M.end('fuera'); return; } this.back(); } if (S.t > 15) this.done();
  }
  done() { this.S = null; this.H = null; this.dust = 0; this.next = this.g.time + (this.g.lib ? 300 : 150); this.send(); }
  // Karzhán: un claro junto a la base
  home() {
    const g = this.g, L = g.lib, S = this.S, f = L.s.fobs.find((q) => q.id === S.b) || L.s.fobs[0]; g.stream.prime(f.x, f.y, 95); let p = null; for (let r = 24; r < 80 && !p; r += 5) for (let k = 0; k < 16 && !p; k++) { const a = k / 16 * 6.283 + r, x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r; if (this.clear(x, y)) p = [x, y]; } if (!p) { for (const a of this.L.slice()) { const q = g.zeus.spot(f.x + 3 + (a.id % 4), f.y + 1 + (a.id % 3)); this.drop(a, ...(q || [f.x, f.y])); this.fresh(a); } this.done(); return; }
    Object.assign(S, { x: +p[0].toFixed(2), y: +p[1].toFixed(2), dir: +Math.atan2(f.y - p[1], f.x - p[0]).toFixed(3), leg: 2, ph: 1, t: FLY * LATE, n: f.n }); this.H = null; const H = (this.H = heliNew(S)); heliIn(H, S, S.t, 1 / 60, this.sw); for (const a of this.L) { a.x = a.px = H.x; a.y = a.py = H.y; if (a.remote) a.nb = []; } this.cut(); this.send();
  }
  fresh(a) { const g = this.g; if (a.downed || a.health.blood < 4800 || a.health.bleeds.length) { g.zeus.heal({ k: 'a', id: a.id }); if (!a.remote) a.downed = false; } }
  unload() {
    const g = this.g, S = this.S, L = g.lib; for (const a of this.L.slice()) if (S.t > 0.7 + (a.ride.i >> 1) * 0.6) { const i = a.ride.i, c = Math.cos(S.dir), s = Math.sin(S.dir), q = HSEAT[i % 8], ly = q[2] * (3 + (i >> 1) * 0.35), x = S.x + c * (q[0] + 0.4) - s * ly, y = S.y + s * (q[0] + 0.4) + c * ly; this.drop(a, x, y, S.dir + q[2] * 1.4); this.fresh(a); if (a.ai && a.ai.command && !(a.ai instanceof Escorted)) a.ai.command('follow'); if (a.ai instanceof Escorted) a.ai.order = { type: 'follow' }; this.send(); }
    if (!this.L.length && S.t > 6) { S.ph = 3; S.t = 0; this.send(); if (L) { L.say(`El helicóptero os ha dejado en ${S.n}`, 'ok'); L.save?.(); } }
  }
  // en un barrio, los heridos vuelven curados por la entrada
  back() { const g = this.g, st = g.D.gate || g.D.road || g.D.start, L = this.L.slice(); this.cut(); L.forEach((a, i) => { const p = g.zeus.spot(st.x - 2 - (i >> 1) * 1.5, st.y + (i % 2 ? 1 : -1)) || [st.x, st.y]; this.drop(a, p[0], p[1], Math.PI); this.fresh(a); if (a.ai && a.ai.command) a.ai.command('follow'); }); this.send(); this.say(L.length === 1 ? 'El herido está atendido. Vuelve por la avenida.' : 'Los heridos están atendidos. Vuelven por la avenida.'); }
}
