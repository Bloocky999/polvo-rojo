// Las operaciones de unidad por dentro. cast() reparte a la gente por el edificio (sale de la semilla: igual en todas las máquinas) y Raid lleva la
// misión: quién obedece al grito de «¡policía!», quién finge, qué hacen los rehenes, cuánto tarda en estallar lo que haya, las pruebas, la huida del que se
// busca y la nota final. Solo existe en el anfitrión, que manda lo que se ve (warView), como las demás misiones (job.js).
//   Sospechoso: sp.crim, con will (0 se entrega, 1 nunca), hvt si es a quien se busca y name si se sabe quién es. Rendido pasa a yield.js (pr 0, 1).
//   Civil: Bystander. st: tied atado · calm a lo suyo · hide escondido · run corre · comply manos arriba · safe asegurado
import { RNG, S as RG, srnd as rnd, clamp, dist, angDiff } from '../core/util.js';
import { Actor } from './actors.js';
import { AI, Squad } from './ai.js';
import { stunned } from './stun.js';
import { lookType } from './kit.js';
import { WHAT } from './zeusOps.js';
import { UNITS } from './units.js';
import { near } from './spatial.js';
import { OneOp } from './cmd.js';
import { freeSide, wrest } from './bare.js';
const h9 = (s) => { s.h.reactT = Math.max(s.h.reactT || 0, 1); s.h.visible = false; };
const s9 = (q) => !!q.out;
const LV = { recluta: 0, veterano: 1, elite: 2 }, MONO = { cut: 'chandal', cloth: '#46505a', cloth2: '#46505a', head: 'beanie', hat: 'balaclava' };
export { MONO };
export const SHOUT = 13, TASER = 7.5;
// ---------------------------------------------------------------- reparto
export function cast(g, C, D, players = 1) {
  const r = new RNG((g.seed ^ 0x51d7) >>> 0), L = LV[g.diff] ?? 1, O = D.op, R = new Map(O.rooms.map((q) => [q.id, q])), used = new Set(), st = D.start, many = players > 3 ? 1 : 0, pocos = players === 2; /* dos personas sin IA: algún sospechoso menos */ D.spawns = []; D.civs = []; D.real = {};
  const seat = (ids, far = 9) => { // una casilla libre de una de esas habitaciones, que no esté ocupada ni a la puerta por donde se entra
    const Q = ids.map((i) => R.get(i)).filter((q) => q && q.free.length); for (let k = 0; k < 60; k++) { const q = r.pick(Q.length ? Q : O.rooms.filter((z) => z.free.length)), c = r.pick(q.free), key = Math.round(c[0] / 0.9) + ',' + Math.round(c[1] / 0.9); if (used.has(key) || dist(c[0], c[1], st.x, st.y) < (k < 40 ? far : 5)) continue; used.add(key); return { q, x: c[0], y: c[1] }; }
    const q = Q[0] || O.rooms[0], c = q.free[0] || [(q.r[0] + q.r[2]) / 2, (q.r[1] + q.r[3]) / 2]; return { q, x: c[0], y: c[1] }; };
  const face = (p) => { const d = p.q.doors && p.q.doors.length ? r.pick(p.q.doors) : null; return d && r.chance(0.65) ? Math.atan2(d[1] - p.y, d[0] - p.x) : r.range(-3.1, 3.1); }, who = (n) => C.people.find((p) => p.n === n);
  let n = 0; for (const G of C.crims) { const N = (pocos ? Math.floor((G.n[0] + G.n[L]) / 2) : G.n[L]) + (many && !G.hvt && G.n[L] ? 1 : 0), same = []; for (let i = 0; i < N; i++) {
    const P = G.name && who(G.name), p = seat(same.length && r.chance(0.6) ? same : G.en), look = Object.assign({}, C.style === 'mono' ? MONO : {}, G.look || {}, (P && P.look) || {}); if (!same.length) same.push(p.q.id); const pat = G.pat && i === 0, vest = L && !G.hvt && r.chance(C.style === 'escolta' ? 0.5 : C.style === 'merc' ? 0.45 : L > 1 ? 0.3 : 0.14); if (vest) look.vest = 1;
    const s = { crim: 1, kt: lookType(1, look), sq: G.sq, x: p.x, y: p.y, dir: face(p), wpn: r.pick(G.w), st: 'idle', look: (g.seed % 4093) + n * 17, will: clamp(G.will + (L - 1) * 0.1 + r.range(-0.14, 0.14), 0.02, 0.97), rm: p.q.id, vest: vest ? 1 : 0 }; if (G.hvt) Object.assign(s, { hvt: 1, name: G.name || '', flee: G.flee ? 1 : 0 });
    if (pat) { const H = O.rooms.filter((q) => q.fl === p.q.fl && q.free.length && /pasillo|recep|salon|lobby|patio|vest/.test(q.ty + q.k)), T = [[p.x, p.y]]; for (let k = 0; k < 3; k++) { const q = r.pick(H.length ? H : [p.q]); if (q.free.length) T.push(r.pick(q.free).slice(0, 2)); } s.st = 'patrol'; s.route = T; } D.spawns.push(s); n++; if (G.hvt) D.real.hvt = p.q.id; } }
  let m = 0; for (const G of C.civs) { const N = r.int(G.n[0], G.n[1]), P = who(G.who); for (let i = 0; i < N; i++) { const p = seat(G.en, 5), look = Object.assign({}, G.mono ? MONO : {}, G.look || {}, (P && P.look) || {}); if (!G.look && !P && !G.mono && r.chance(0.45)) look.woman = 1;
    D.civs.push({ civ: 1, op: 1, kt: lookType(0, look), x: p.x, y: p.y, dir: face(p), sd: (g.seed % 3571) + m * 13, who: G.who, named: !!P, tied: G.tied && (!P || r.chance(0.9)) ? 1 : 0, key: G.key ? 1 : 0, hurt: G.hurt ? 1 : 0, rm: p.q.id }); m++; if (G.key) D.real.key = p.q.id; } }
  D.evid = []; for (const [t, id, what] of C.ev) { const p = seat([id], 3); D.evid.push({ t, x: p.x, y: p.y, rot: r.range(-0.6, 0.6), what, rm: p.q.id }); }
  D.bombs = []; if (C.bombs) { const Q = C.bombs.at.slice(); for (let i = 0; i < C.bombs.n && Q.length; i++) { const id = Q.splice(r.int(0, Q.length - 1), 1)[0], p = seat([id], 3); D.bombs.push({ x: p.x, y: p.y, rot: r.range(-3, 3), rm: id }); } }
  // puertas con trampa: nunca por donde se entra
  const T = D.doors.filter((d) => d.op && d.kind === 'door' && !d.startOpen && !/^[nsew]$/.test(d.to || '') && dist(d.cx, d.cy, st.x, st.y) > 8); D.armed = []; for (let i = 0; i < (C.traps ? C.traps + (L > 1 ? 1 : 0) : 0) && T.length; i++) { const d = T.splice(r.int(0, T.length - 1), 1)[0]; D.armed.push({ id: d.id, k: L && r.chance(0.55) ? 'bomba' : 'alarma' }); }
  // de lo que dice el informe, hay algo que es mentira (salvo en recluta)
  D.lie = L && !C.honest ? r.int(0, C.intel.length - 1) : -1; return D;
}
// ---------------------------------------------------------------- civiles
export class Bystander extends AI {
  constructor(g, a, s, sq) { super(g, a, { dir: a.aim, st: 'idle', wpn: '' }, sq); this.civ = true; this.sp = s; this.op = 1; this.role = 'civil'; this.look = undefined; this.nerve = RG.next(); this.runT = 0; this.set(s.tied ? 'tied' : 'calm'); }
  set(st) { if (this.state === st) return; this.state = st; this.stateT = 0; this.path = null; const a = this.a; if (a.act && a.act.loop) a.act = null; if (a.sp) a.sp.cs = st; }
  receive() {} enterCombat() {} grenadeAlert() { this.scare(); } shelled() { this.scare(); } onNearMiss() { this.scare(1); } onHit() { this.scare(1); this.cry('pain'); }
  cry(k) { const t = this.g.time; if (t - (this.cryT ?? -9) < 3.5) return; this.cryT = t; this.g.audio?.speak('qaliri', k, this.a.x, this.a.y, (this.a.id * 3) % 8, { woman: this.a.kit.lady ? 1 : 0 }); }
  scare(hard) { if (/tied|safe|comply/.test(this.state) || !this.a.alive) return; if (this.state === 'run') return; this.cry('miedo'); this.set(this.nerve < (hard ? 0.5 : 0.28) && this.stateT > 1 ? 'run' : 'hide'); }
  hear(x, y, r, type) { if (r > 40 && (type === 'shot' || type === 'impact') && dist(x, y, this.a.x, this.a.y) < 30) this.scare(); }
  // le gritan: casi todos hacen caso; quien está aterrado a veces se queda donde está
  told(by) { if (/tied|safe/.test(this.state)) return 0; if (this.state === 'comply') return 0; if (this.state === 'hide' && RG.next() < 0.25) return 0; this.look = Math.atan2(by.y - this.a.y, by.x - this.a.x); this.g.later(rnd(0.25, 0.9), () => this.a.alive && !/safe|tied/.test(this.state) && this.set('comply')); return 1; }
  update(dt) {
    const a = this.a, g = this.g; if (!a.alive) return; a.health.update(dt, 0.9); if (a.health.dead) { a.die(a.lastHitFrom ? Math.atan2(a.y - a.lastHitFrom[1], a.x - a.lastHitFrom[0]) : a.aim, a.lastBy || null); return; }
    if (!a.downed && (a.health.blood < 3500 || a.health.legFactor() < 0.6 || a.health.p.thorax < 24)) { a.downed = true; a.crouch = true; this.path = null; a.act = null; } if (a.downed) { a.updateAct(dt); a.move(dt, 0, 0); if (RG.next() < dt * 0.1) this.cry('pain'); return; }
    if (a.stunT && !a.remote) { if (stunned(this, dt)) { a.updateAct(dt); return; } a.stunT = 0; if (this.state === 'calm') this.set('hide'); } this.stateT += dt; a.supp = 0; a.updateAct(dt); const st = this.state;
    if (st === 'go') { const F = this.fol, T = F ? [F.x, F.y] : this.to, d = T ? dist(a.x, a.y, T[0], T[1]) : 0; a.crouch = false; if (a.act && a.act.loop) a.act = null; if (!T || (!F && d < (this.exit ? 2.4 : 0.8)) || (F && !F.alive)) { const e = this.end9 || 'comply'; this.fol = null; if (this.exit && g.raid) g.raid.secure(this); else this.set(e); return; } if (F && d < 1.8) { this.path = null; a.move(dt, 0, 0, 10, 16); return; } if ((!this.path || this.stateT > (this.goT || 0)) && !(this.goT > this.stateT)) { this.goT = this.stateT + 1; if (!this.goto(T[0], T[1]) && !F && (this.goN = (this.goN || 0) + 1) > 4) { this.goN = 0; this.set(this.end9 || 'comply'); return; } } const f = this.followPath(dt, d > 5 ? 3 : 2.1); if (f !== null && f !== undefined) this.aimTurn(dt, f, true); return; }
    if (st === 'run') { if (!this.path && this.stateT < 1.2) { const O = g.D.op, L = O.rooms.filter((q) => q.fl === g.floors.lv(a) && q.free.length), q = L[RG.int(0, L.length - 1)], c = q && q.free[RG.int(0, q.free.length - 1)]; if (!c || !this.goto(c[0], c[1])) { this.set('hide'); return; } } const f = this.followPath(dt, 4.1); if (f !== null && f !== undefined) this.aimTurn(dt, f, true); if (!this.path || this.stateT > 7) this.set('hide'); return; }
    a.sprint = false; a.move(dt, 0, 0, 10, 16); if (this.look !== undefined) this.aimTurn(dt, this.look, false); a.crouch = st === 'tied' || st === 'hide' || st === 'safe'; if (a.act) return; if (st === 'comply') a.startAct('hands', 99, { loop: true }); else if (st !== 'calm') a.startAct('cower', 99, { loop: true }); else if (this.stateT > (this.tw ?? 3)) { this.tw = this.stateT + rnd(3, 9); this.look = this.a.aim + rnd(-1.2, 1.2); }
  }
}
// pone en el mapa a los civiles. En un invitado son marionetas
export function seatCivs(g, client) { const sq = client ? null : new Squad(g, 'Civiles'); g.bys = []; for (const s of g.D.civs) { if (client) { g.civil.puppet(s); continue; } const a = g.civil.make(Object.assign({}, s, { seed: s.sd })); a.sp = s; if (s.hurt) a.health.blood = 4100; const b = new Bystander(g, a, s, sq); a.ai = b; g.addActor(a); g.ai.push(b); g.bys.push(b); } }
// ---------------------------------------------------------------- la misión
export class Raid {
  constructor(g, players, type) {
    this.g = g; g.mission = this; g.raid = this; this.type = type; this.C = g.case; this.U = UNITS[this.C.unit]; this.players = players; this.t = 0; this.tk = 0; this.ph = 0; this.msgs = []; this.n = 0; this.done = null; this.loud = 0; this.carry = []; this.homes = []; this.charges = []; this.lvl = LV[g.diff] ?? 1; this.told = new Map(); this.bad = []; this.ends = g.D.start; this.S = { arrest: 0, kill: 0, bad: 0, civ: 0, off: 0, traps: 0 };
    this.sus = g.hostiles.filter((h) => h.a.sp && h.a.sp.crim).map((h) => ({ id: h.a.id, h, a: h.a, hvt: h.a.sp.hvt || 0, name: h.a.sp.name || '', will: h.a.sp.will, s: 0 })); for (const q of this.sus) q.a.vip = 1;
    g.events.on('death', (a, k) => this.fell(a, k)); g.events.on('yield', (a) => this.gave(a)); g.events.on('downed', (a) => { if (a.team === 0 && !a.captive) this.S.off++; }); g.events.on('impact', (x, y) => this.spark(x, y)); g.events.on('blast', (x, y) => this.spark(x, y, 1)); this.stageIt(); const Y = g.yields; Y.odds = () => 0; this.exec = this.C.exec ? this.C.exec[this.lvl] : 0;
  }
  get H() { return this.g.humans.filter((h) => h.alive && !h.gone); }
  get team() { return [...this.H, ...this.g.squad.map((m) => m.a).filter((a) => a.alive), ...this.refs.map((q) => q.a)]; }
  // los policías que ha puesto Zeus
  get refs() { return (this.g.troops || []).filter((q) => q.a.alive && q.a.zeus && !q.a.captive && !q.a.hostage && !q.a.human); }
  get busy() { return false; }
  get title() { return this.C.n; }
  say(t, k = 'info') { this.msgs.push({ t, k, at: Math.round(this.t) }); if (this.msgs.length > 12) this.msgs.shift(); this.n++; this.g.events.emit('opmsg', t, k); }
  stageIt() {
    const g = this.g, D = g.D, Z = g.zeus; Z.free = 1; this.ev = D.evid.map((e, i) => { const p = Z.put(e.t, e.x, e.y, e.rot); return Object.assign({ i, s: 0, id: p && p.id }, e); }); Z.free = 1; this.b = D.bombs.map((b, i) => { Z.free = 1; const p = Z.put('bomba', b.x, b.y, b.rot); return Object.assign({ i, s: 0, id: p && p.id }, b); }); if (this.b.length) this.clk = this.C.bombs.clk[this.lvl]; this.fire = this.C.fire ? D.op.rooms.filter((q) => (Array.isArray(this.C.fire) ? this.C.fire : [this.C.fire]).includes(q.id) || q.ty === 'labor') : []; this.nE = this.ev.length; this.nB = this.b.length; this.vivo = 1;
  }
  // ---------------------------------------------------------------- lo que pone y quita Zeus en mitad del caso: entra en los objetivos y en la nota final
  // ropa y aguante de un sospechoso del repertorio de Zeus (zeusOps.js)
  dress(sp, U) { const n = (this.nZ = (this.nZ || 0) + 1), look = Object.assign({}, this.C.style === 'mono' ? MONO : {}, U.lo || {}); if (U.vest) look.vest = 1; Object.assign(sp, { crim: 1, kt: lookType(1, look), look: sp.look ?? 5003 + n * 17, will: clamp(U.will + (this.lvl - 1) * 0.1 + rnd(-0.08, 0.08), 0.02, 0.97), vest: U.vest ? 1 : 0 }); const q = this.room(sp.x, sp.y); if (q) sp.rm = q.id; }
  suma(h) { const a = h.a; this.sus.push({ id: a.id, h, a, hvt: 0, name: '', will: a.sp.will, s: 0 }); a.vip = 1; this.reabre(); }
  civ(U, x, y, dir) {
    const g = this.g, n = (this.nZ = (this.nZ || 0) + 1), look = Object.assign({}, U.mono ? MONO : {}, U.lo || {}), q = this.room(x, y), s = { civ: 1, op: 1, kt: lookType(0, look), x, y, dir, sd: 4001 + n * 13, who: U.who, named: false, tied: U.tied ? 1 : 0, key: 0, hurt: U.hurt ? 1 : 0, rm: q ? q.id : '' }, a = g.civil.make(Object.assign({}, s, { seed: s.sd })); a.sp = s; if (s.hurt) a.health.blood = 4100;
    const b = new Bystander(g, a, s, this.sqC || (this.sqC = new Squad(g, 'Civiles'))); a.ai = b; g.addActor(a); g.ai.push(b); g.bys.push(b); if (s.tied) this.reabre(); return b;
  }
  // una prueba o un explosivo puesto a mano. Z: los invitados no lo tienen en su reparto y hay que decirles dónde está
  pon(p) {
    if (!this.vivo) return; if (WHAT[p.type]) { const q = this.room(p.x, p.y); this.ev.push({ i: this.nE++, s: 0, id: p.id, t: p.type, x: p.x, y: p.y, rot: p.rot, what: WHAT[p.type], rm: q ? q.id : '', z: 1 }); this.key = ''; }
    else if (p.type === 'bomba') { this.b.push({ i: this.nB++, s: 0, id: p.id, x: p.x, y: p.y, rot: p.rot }); if (!(this.clk > 0)) { this.clk = 300; this.warn = 0; } this.reabre(); }
  }
  cosa(id) { return this.ev.find((e) => e.id === id && !e.s) || this.b.find((b) => b.id === id && !b.s) || null; }
  hereda(F, id) { const q = this.cosa(id); if (q) { if (F.what) q.what = F.what; if (F.bad) q.bad = F.bad; } }
  quita(id) { if (!this.vivo) return; this.ev = this.ev.filter((e) => e.id !== id || e.s); this.b = this.b.filter((b) => b.id !== id || b.s); this.key = ''; }
  saca(a) { this.sus = this.sus.filter((s) => s.a !== a || s.s >= 2); this.key = ''; }
  // con el edificio controlado, algo nuevo por hacer lo deja otra vez sin controlar
  reabre() { this.key = ''; if (!this.clear || this.done) return; this.clear = 0; for (const m of this.g.squad) m.roe = 'free'; }
  zeusTool(k, x, y) {
    const g = this.g; if (k === 'o_stun') g.explosives.explode(x, y, 0.1, null, 'stun'); else if (k === 'o_cs') g.explosives.explode(x, y, 0.1, null, 'cs'); else if (k === 'o_humo') { g.fires.smoke(x, y, 0.1); if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'raid', k: 'humo', x: +x.toFixed(1), y: +y.toFixed(1) }); }
    else if (k === 'o_tbom' || k === 'o_tala') { const d = g.doors.list.filter((q) => dist(q.cx, q.cy, x, y) < 2).sort((p, q) => dist(p.cx, p.cy, x, y) - dist(q.cx, q.cy, x, y))[0]; if (!d) return 'Ahí no hay ninguna puerta'; if (d.open) return 'Esa puerta está abierta: la trampa solo va en una cerrada'; g.dkit.set(d, { tp: k === 'o_tbom' ? 'bomba' : 'alarma' }); return k === 'o_tbom' ? 'Puerta con explosivo' : 'Puerta con alarma'; }
    else if (k === 'o_luz') { if (this.dark) return 'Ya no hay luz'; this.dark = 1; this.cutLight(); return 'Sin luz en el edificio'; } else if (k === 'o_alar') { if (this.loud) return 'Ya lo sabían'; this.alarm(); return ''; }
    else if (k === 'o_rin') { let n = 0; for (const s of this.sus) if (!s.s && s.a.alive && !s.a.downed && !s.a.veh && !s.h.rind && dist(s.a.x, s.a.y, x, y) < 5) { this.yieldUp(s.h, false); n++; } return n ? `${n === 1 ? 'Se entrega uno' : `Se entregan ${n}`}` : 'No hay ningún sospechoso en pie ahí'; } return '';
  }
  room(x, y) { return this.g.D.op.rooms.find((q) => x > q.r[0] && x < q.r[2] && y > q.r[1] && y < q.r[3]) || null; }
  sees(o, x, y, r, z = 0.7) { return dist(o.x, o.y, x, y) < r && this.g.world.los(o.x, o.y, 1.5, x, y, z); }
  // ---------------------------------------------------------------- «¡Policía!»
  shout(by) { const F = this.g.floors; return F && by ? F.with(by, () => this.shout1(by)) : this.shout1(by); }
  shout1(by) {
    const g = this.g, t = g.time; if (!by || !by.alive || by.downed || t - (by.shoutT ?? -9) < 1.1) return ''; by.shoutT = t; g.audio?.speak?.('varan', 'police', by.x, by.y, by.id % 4, { loud: 1 }); g.net?.isHost && g.net.T.broadcast({ t: 'raid', k: 'shout', id: by.id }); let n = 0; const W = g.world;
    for (const o of near(g, by.x, by.y, SHOUT)) { if (!o.alive || o.downed || o === by) continue; const d = dist(o.x, o.y, by.x, by.y), los = W.los(by.x, by.y, 1.5, o.x, o.y, 1.1); if (o.ai && o.ai.op && o.ai.told) { if (los || d < 5) n += o.ai.told(by); continue; } if (o.team !== 1 || !o.sp || !o.sp.crim) continue; if (!los) { if (d < 9) g.noise(by.x, by.y, 9, 'voice', by); continue; } this.press(o, by, d); n++; }
    g.noise(by.x, by.y, 11, 'voice', by); return n ? '' : '';
  }
  // ¿se entrega? Cuenta lo que aguanta él, si lo han pillado por sorpresa, si lo apuntan, cuántos sois, si está herido o aturdido y si le quedan los suyos al lado
  press(o, by, d) {
    const g = this.g, h = o.ai, t = g.time, q = this.sus.find((z) => z.a === o), K = this.told.get(o.id) || { n: 0, t: -9 }; if (!q || o.veh || t - K.t < 0.8) return; K.t = t; K.n++; this.told.set(o.id, K); const T = this.team.filter((z) => !z.downed && dist(z.x, z.y, o.x, o.y) < 14 && g.world.los(z.x, z.y, 1.5, o.x, o.y, 1.1)), aim = T.filter((z) => Math.abs(angDiff(z.aim, Math.atan2(o.y - z.y, o.x - z.x))) < 0.2).length, mates = g.hostiles.filter((z) => z.a !== o && z.a.alive && !z.a.downed && dist(z.a.x, z.a.y, o.x, o.y) < 7).length, calm = h.state === 'idle' || h.state === 'patrol', stun = o.stunT > t, hurt = clamp((4700 - o.health.blood) / 1100, 0, 1);
    let p = 0.92 - q.will + (calm && K.n === 1 ? 0.1 : 0) - (K.n === 1 && !stun ? 0.1 : 0) + Math.min(0.3, aim * 0.13) + (T.length > 2 ? 0.1 : 0) + (stun ? 0.55 : 0) + hurt * 0.35 + (o.tasT > t - 9 ? 0.7 : 0) + (o.beanT > t - 6 ? 0.12 : 0) + (o.pepT > t - 8 ? 0.25 : 0) + (o.gun.empty ? 0.25 : 0) - mates * 0.07 - (h.state === 'combat' && !stun ? 0.24 : 0) - (K.n > 2 ? 0.1 : 0) - (this.lvl - 1) * 0.06; if (d > 9) p -= 0.1;
    if (h.rind) return; const z9 = RG.next(); if (z9 < p) { const fake = !stun && RG.next() < 0.05 + q.will * 0.16 + (this.lvl - 1) * 0.04; this.yieldUp(h, fake, (stun ? 0.3 : 0.6) + RG.next() * (0.7 + q.will)); }
    // se queda en el sitio sin saber qué hacer: con otro grito, o si se le apunta, puede que ceda
    else if (z9 < p + 0.28 && !stun && h.state !== 'flee') { const w = 1.1 + RG.next() * 1.3; h.hold9 = t + w; h.path = null; if (!o.act && o.gun.reload < 0) o.startAct('duda', w); } else if (calm) { h.hear?.(by.x, by.y, 60, 'shot', by); o.vip = 0; }
  }
  // empieza a rendirse: duda un momento, deja el arma en el suelo y levanta las manos (sim/yield.js)
  yieldUp(h, fake, wait = 0.5 + RG.next() * 1.1) { this.g.yields.soon(h, fake, wait, (k, f) => { this.giving = this.sus.find((z) => z.a === k.a); this.g.yields.give(k, f, 0.56); this.giving = null; }); }
  // ya es un detenido (otra persona para el motor): la ficha sigue siendo la misma
  gave(a) { const q = this.giving; if (!q) return; q.a = a; q.s = 1; q.fake = this.g.yields.L.find((p) => p.a === a)?.fake; a.sp.crim = 1; a.sp.rid = q.id; }
  fell(a, k) {
    const mine = k && k.team === 0 && !k.captive, q = this.sus.find((z) => z.a === a || (a.sp && a.sp.rid === z.id)); if (this.done) return;
    if (q && q.s < 2) { const gave = q.s === 1 || (q.h && q.h.rind && q.h.rind.ph) || (a.sp && a.sp.cap >= 3); q.s = 3; if (s9(q) && mine) { this.S.bad++; this.S.kill++; this.say('Han rematado a un hombre desarmado en el suelo.', 'mal'); } else if (gave && mine) { this.S.bad++; this.say('Han disparado a un hombre que se había entregado.', 'mal'); } else { this.S.kill++; if (mine && !q.threat && a.sp && !a.sp.cap) { this.S.bad++; q.un = 1; } } if (q.hvt && !gave) this.say(`${q.name || 'El cabecilla'} ha muerto.`, this.C.kind === 'objetivo' ? 'mal' : 'info'); return; }
    if (a.sp && a.sp.op && a.sp.civ) { this.S.civ++; a.sp.cs = 'dead'; this.say(`${a.sp.named ? a.sp.who : 'Un civil'} ha muerto${mine ? ' por nuestro fuego' : ''}.`, 'mal'); if (mine) this.S.civUs = 1; return; } if (a.team === 0 && !a.captive) { this.S.lost = (this.S.lost || 0) + 1; this.say('Oficial caído.', 'mal'); }
  }
  // disolventes: un tiro o una explosión donde se cocina puede prenderlo todo
  spark(x, y, big) { if (this.burning || !this.fire.length || this.done) return; const q = this.fire.find((z) => x > z.r[0] && x < z.r[2] && y > z.r[1] && y < z.r[3]); if (!q || RG.next() > (big ? 0.9 : 0.05)) return; this.burning = 1; this.say('¡El laboratorio arde! ¡Fuera de ahí!', 'mal'); const c = [(q.r[0] + q.r[2]) / 2, (q.r[1] + q.r[3]) / 2]; for (let i = 0; i < 5; i++) this.g.later(0.4 + i * 0.9, () => this.g.explosives.explode(c[0] + rnd(-1.6, 1.6), c[1] + rnd(-1.4, 1.4), 0.5, null, 'frag')); this.g.events.emit('fire', c[0], c[1], q.r); for (const e of this.ev) if (e.rm === q.id && !e.s) { e.s = 2; if (e.id) this.g.zeus.del({ k: 'p', id: e.id }); } }
  // ---------------------------------------------------------------- cada fotograma
  update(dt) {
    if (this.done) return; this.t += dt; if (this.clk > 0 && (this.loud || this.C.kind !== 'bomba' || this.t > 20)) this.clk -= dt; if (this.exT > 0) this.exT -= dt; this.cuffing(dt); if ((this.tk += dt) < 0.5) return; const q = this.tk; this.tk = 0; if (!this.on) { this.on = 1; this.begin(); } this.think(q); if (!this.done) this.sync();
  }
  begin() { const C = this.C; this.say(`${this.U.call}: ${C.kind === 'bomba' ? 'hay explosivos a bordo y el tiempo corre.' : C.kind === 'rehenes' ? 'hay rehenes dentro. Si os oyen llegar, los matarán.' : C.kind === 'objetivo' ? 'lo queremos vivo. Tiene por dónde escapar.' : 'entrad cuando queráis.'}`); this.g.later(7, () => !this.done && this.say('Identificaos antes de disparar: F grita «¡Policía!». Solo es legítimo tirar contra quien os amenaza.')); }
  think(q) {
    const g = this.g, H = this.H, T = this.team; if (!H.length) { this.end('caidos'); return; }
    for (const s of this.sus) { if (s.s >= 2) continue; const a = s.a; if (s.s === 1) { const p = g.yields.L.find((z) => z.a === a); if (p && p.st >= 1) { s.s = 2; this.S.arrest++; if (s.hvt) this.say(`${s.name || 'Cabecilla'} detenido.`, 'bien'); continue; } if (!p && !a.gone && a.alive) continue; if (!p) { const h = g.hostiles.find((z) => z.a.sp && z.a.sp.rid === s.id && z.a.alive); if (h) { s.h = h; s.a = h.a; s.s = 0; s.threat = 1; s.will = 1; h.a.vip = 0; } } continue; }
      if (!a.alive) continue; if (s.out) { h9(s, g); continue; } const h = s.h, hot = h.state === 'combat'; if (hot && !(h.hold9 > g.time)) { s.threat = 1; a.vip = 0; } else if (!hot && g.time - (a.lastShot ?? -9) > 6) a.vip = 1; if (s.hid && h.state === 'combat') h.state = 'alert'; if (h.hold9 > g.time) { h.reactT = Math.max(h.reactT || 0, 0.5); a.stunG = 0; } }
    if (!this.loud) { this.hot = g.hostiles.some((h) => h.a.alive && !h.a.downed && h.state === 'combat') ? (this.hot || 0) + q : 0; if (this.hot > 1 || g.raidNoise) this.alarm(); }
    this.flee(q); this.hostages(q); this.bombs(q); this.nerve(q); this.mates(q);
    // objetivos cumplidos: se acaba solo si no queda nada que hacer; si no, desde la entrada
    const left = this.open(); if (!left.main && !this.clear) { this.clear = this.t; this.say(left.all ? 'Edificio controlado. Recoged las pruebas y asegurad a quien falte, o salid por donde entrasteis.' : 'Edificio controlado.', 'bien'); for (const m of g.squad) m.roe = 'hold'; } if (this.clear && !left.all && this.t - this.clear > 4) this.end('fuera');
    void T;
  }
  alarm(why) { if (this.loud) return; this.loud = Math.max(0.1, this.t); this.say(why || 'Saben que estáis dentro.', 'mal'); if (this.exec) { this.exT = this.exec; this.say(`${this.C.goals.key ? 'Van a por ella' : 'Van a por los rehenes'}. Calculad ${Math.round(this.exec / 10) * 10} segundos.`, 'mal'); } if (this.clk && this.C.kind === 'bomba') this.clk = Math.min(this.clk, this.C.bombs.clk[this.lvl] * 0.72); for (const h of this.g.hostiles) if (h.a.alive && (h.state === 'idle' || h.state === 'patrol')) h.alert9 = 1; }
  // quién falta: main, lo que decide si se puede dar por hecha; all, contando pruebas y civiles
  open() {
    const sus = this.sus.filter((s) => s.s < 2 && !(s.a.downed && s.s === 0 && !s.a.alive)), civ = this.civs().filter((b) => b.a.alive && b.state !== 'safe'), bomb = this.b.filter((b) => !b.s), ev = this.ev.filter((e) => !e.s); return { main: sus.length + bomb.length + civ.filter((b) => b.sp.key || b.state === 'tied').length, sus: sus.length, civ: civ.length, bomb: bomb.length, ev: ev.length, all: sus.length + civ.length + bomb.length + ev.length };
  }
  civs() { return this.g.bys || []; }
  // el que se busca, cuando hay jaleo, se va por el túnel
  flee(q) {
    const s = this.sus.find((z) => z.hvt && z.a.sp.flee); if (!s || s.s || !this.loud || !s.a.alive || s.a.downed || this.gone9) return; const g = this.g, tn = g.D.op.tunel || g.D.op.tunnel; if (!tn) return; const c = tn.free && tn.free.length ? tn.free[tn.free.length >> 1] : [(tn.r[0] + tn.r[2]) / 2, (tn.r[1] + tn.r[3]) / 2]; this.fl = (this.fl ?? [34, 22, 12][this.lvl]) - q; if (this.fl > 0) return;
    if (!this.runs) { this.runs = 1; const Z = g.zeus; this.G = Z.adopt ? Z.adopt([s.h]) : null; if (this.G) this.G.order({ k: 'force', x: c[0], y: c[1] }); this.say(`${s.name} se mueve. Busca la salida del sótano.`, 'mal'); } if (dist(s.a.x, s.a.y, c[0], c[1]) < 2.2 && !this.team.some((o) => this.sees(o, s.a.x, s.a.y, 14))) { this.exitT = (this.exitT || 0) + q; if (this.exitT > 3) { this.gone9 = 1; s.s = 4; this.g.zeus.gone(s.a); this.say(`${s.name} ha escapado por el túnel.`, 'mal'); } }
  }
  // pasado el plazo desde la alarma, quien los vigila los mata, si sigue vivo y nadie se lo impide
  hostages(q) {
    if (!this.exec || !this.loud || this.exT > 0 || this.exT === undefined) return; const g = this.g; if (!this.exW) { this.exW = 1; this.say('Se ha acabado el plazo. Están matando a los rehenes.', 'mal'); } if ((this.exN = (this.exN ?? 0) - q) > 0) return; const L = this.civs().filter((b) => b.a.alive && b.state === 'tied').sort((a, b) => (b.sp.key || 0) - (a.sp.key || 0));
    for (const b of L) { const k = g.hostiles.find((h) => h.a.alive && !h.a.downed && !(h.a.stunT > g.time) && dist(h.a.x, h.a.y, b.a.x, b.a.y) < 11 && g.world.los(h.a.x, h.a.y, 1.5, b.a.x, b.a.y, 0.8)); if (!k || this.team.some((o) => this.sees(o, k.a.x, k.a.y, 15) && o.human)) continue; this.exN = 7; const an = Math.atan2(b.a.y - k.a.y, b.a.x - k.a.x); k.a.aim = an; g.noise(k.a.x, k.a.y, 90, 'shot', k.a); g.events.emit('exec', k.a, b.a); b.a.lastHitFrom = [k.a.x, k.a.y]; b.a.die(an, k.a); return; }
    // nadie los vigilaba: alguno va a por ellos
    if (L.length && !this.sent) { this.sent = 1; const b = L[0], h = g.hostiles.filter((z) => z.a.alive && !z.a.downed).sort((p, r) => g.floors.far(p.a, b.a) - g.floors.far(r.a, b.a))[0]; if (h && g.zeus.adopt) { const G = g.zeus.adopt([h]); G && G.order({ k: 'force', x: b.a.x, y: b.a.y }); } this.exN = 4; }
  }
  bombs() {
    const g = this.g; for (const b of this.b) if (!b.s && !b.seen && this.team.some((o) => this.sees(o, b.x, b.y, 8, 0.4))) { b.seen = 1; this.say('Artefacto a la vista. Cortad el cable que sale del reloj.', 'bien'); } if (!this.clk || !this.b.some((b) => !b.s)) return; if (this.clk <= 60 && !this.warn) { this.warn = 1; this.say('Un minuto para que estalle.', 'mal'); }
    if (this.clk <= 0) { for (const b of this.b) if (!b.s) { b.s = 2; if (b.id) g.zeus.del({ k: 'p', id: b.id }); for (const [dx, dy] of [[0, 0], [1.1, 0.7], [-1, -0.8], [0.6, -1.3], [-1.3, 0.9], [1.9, -0.4]]) g.explosives.explode(b.x + dx, b.y + dy, 0.6, null, 'rpg', undefined, 'c4'); g.noise(b.x, b.y, 400, 'shot', null); g.events.emit('blast', b.x, b.y); } this.boomed = 1; this.say('Ha estallado.', 'mal'); }
  }
  // a quién hay que esposar, asegurar o qué hay que recoger: lo mismo para el equipo que para quien lo manda
  tasks() {
    const g = this.g, L = []; for (const p of g.yields.L) if (p.st === 0 && p.a.alive) L.push({ k: 'pris', o: p.a, d: 2.3, g: 'cuff', st: 'Esposando', ok: () => p.st === 0 && p.a.alive && g.yields.L.includes(p), go: (by) => g.yields.act('pres' + p.a.id, by) });
    for (const b of this.civs()) { const a = b.a; if (!a.alive || b.state === 'safe' && !a.downed || b.state === 'go') continue; if (a.downed) L.push({ k: 'civ', o: a, d: 3.4, g: 'mend', st: 'Curando a un civil', ok: () => a.alive && a.downed, go: (by) => { g.civil.heal(b, by); a.downed = false; b.set('safe'); } }); else if (/tied|comply|hide/.test(b.state)) L.push({ k: 'civ', o: a, d: b.state === 'tied' ? 2.2 : 1.6, g: b.state === 'tied' ? 'untie' : 'cuff', st: 'Asegurando', ok: () => a.alive && /tied|comply|hide/.test(b.state), go: () => this.secure(b) }); }
    for (const s of this.sus) if (s.s === 0 && s.a.alive && s.a.downed && (s.out || g.time - (s.a.lastShot ?? -9) > 4)) L.push({ k: 'caido', o: s.a, d: 3, g: 'cuff', st: 'Esposando', ok: () => s.s === 0 && s.a.alive && s.a.downed, go: (by) => this.cuffDown(s, by) });
    for (const e of this.ev) if (!e.s) L.push({ k: 'ev', o: e, d: 1, g: 'grab', st: 'Recogiendo una prueba', ok: () => !e.s, go: () => this.pick(e) }); return L;
  }
  pick(e) { e.s = 1; if (e.id) this.g.zeus.del({ k: 'p', id: e.id }); this.sync(); return e.what; }
  // malherido en el suelo: se le corta la hemorragia y se le esposa donde está
  cuffDown(s, by) { const g = this.g, a = s.a; a.health.bleeds.length = 0; a.health.blood = Math.max(a.health.blood, 3700); this.S.arrest++; this.giving = s; s.s = 1; const sit = a.sit; g.yields.give(s.h, false); this.giving = null; const p = g.yields.L.find((z) => z.a === s.a); if (p) { p.a.downed = false; p.a.lastHit = a.lastHit; p.a.aim = a.aim; if (!sit) { p.a.fallT = 1e9; } /* se queda tendido, como estaba */ g.yields.act('pres' + p.a.id, by); } s.s = 2; if (s.hvt) this.say(`${s.name || 'Cabecilla'} detenido.`, 'bien'); }
  // los compañeros gritan, esposan y aseguran a quien tengan al lado, sin que haya que pedírselo. Con «Alto» no hacen nada de eso
  mates(q) {
    const g = this.g, t = g.time, hot = g.hostiles.filter((h) => h.a.alive && !h.a.downed && h.state === 'combat' && !(h.hold9 > t)); let T = null; for (const m of g.squad) { const a = m.a; if (!a.alive || a.downed || a.stunT > t || m.order.halt) continue; const L = near(g, a.x, a.y, 11);
      this.manda(m, L);
      if (m.visible || !['follow', 'hold'].includes(m.order.type) || a.act && !a.act.soft || hot.some((h) => dist(h.a.x, h.a.y, a.x, a.y) < 14 && g.world.los(a.x, a.y, 1.5, h.a.x, h.a.y, 1.2))) continue; T = T || this.tasks().filter((z) => z.k !== 'ev'); const mine = m.order.type === 'follow' ? 6.5 : 9, used = (o) => g.squad.some((z) => z.order && z.order.op && z.order.op.q && z.order.op.q.o === o) || this.H.some((h) => dist(h.x, h.y, o.x, o.y) < 2 && h.act && /cuff|untie|mend/.test(h.act.type));
      const c = T.filter((z) => (z.k !== 'civ' || t - (this.seenT(z.o)) > 1.5) && dist(z.o.x, z.o.y, a.x, a.y) < mine && g.world.los(a.x, a.y, 1.5, z.o.x, z.o.y, 0.6) && !used(z.o) && (!g.cmd || g.cmd.same(m, z.o))).sort((p, r) => dist(p.o.x, p.o.y, a.x, a.y) - dist(r.o.x, r.o.y, a.x, a.y))[0]; if (!c) continue;
      // lo hace el que está más cerca; los demás lo cubren
      if (g.squad.some((z) => z !== m && z.a.alive && !z.a.downed && ['follow', 'hold'].includes(z.order.type) && !z.order.halt && !z.visible && dist(z.a.x, z.a.y, c.o.x, c.o.y) < dist(a.x, a.y, c.o.x, c.o.y) - 0.3 && g.world.los(z.a.x, z.a.y, 1.5, c.o.x, c.o.y, 0.6))) continue; new OneOp(g, m, { o: c.o, r: c.g === 'cuff' ? 1.15 : 1.5, d: c.d, g: c.g, st: c.st, ok: c.ok, go: c.go, max: 14 }); m.callout(c.k === 'pris' ? 'Lo esposo.' : c.k === 'caido' ? 'Este está en el suelo. Lo esposo.' : 'Aseguro a este.', 'ack_move'); }
    // los que ha puesto Zeus también mandan identificarse, y esposan o aseguran a quien tengan al alcance de la mano
    for (const m of this.refs) { const a = m.a; if (a.k9 || a.downed || a.stunT > t || a.veh) continue; this.manda(m, near(g, a.x, a.y, 11)); if (m.visible || (a.act && !a.act.soft)) continue; const J = m.job8; if (J) { if (!J.ok() || dist(J.o.x, J.o.y, a.x, a.y) > 2.4) { m.job8 = null; if (a.act && a.act.soft) a.act = null; } else if (t > J.end) { m.job8 = null; if (a.act && a.act.soft) a.act = null; J.go(a); } continue; } const c = this.tasks().find((z) => z.k !== 'ev' && dist(z.o.x, z.o.y, a.x, a.y) < 2 && g.world.los(a.x, a.y, 1.5, z.o.x, z.o.y, 0.6)); if (c) { m.job8 = Object.assign({ end: t + c.d }, c); a.aim = Math.atan2(c.o.y - a.y, c.o.x - a.x); a.gesture?.(c.g, { dur: c.d, target: c.o }); } }
    void q;
  }
  manda(m, L) { const g = this.g, t = g.time, a = m.a; if (t - (m.shT ?? -9) > 2.2) for (const o of L) if (o.alive && o.ai && o.ai.op && /calm|run/.test(o.ai.state) && dist(o.x, o.y, a.x, a.y) < 9 && g.world.los(a.x, a.y, 1.5, o.x, o.y, 1)) { m.shT = t; this.shout(a); break; } else if (o.team === 1 && o.alive && !o.downed && o.sp && o.sp.crim && dist(o.x, o.y, a.x, a.y) < 11 && g.world.los(a.x, a.y, 1.5, o.x, o.y, 1.1)) { m.shT = t; this.shout(a); break; } }
  seenT(o) { const M = this.seenM || (this.seenM = new Map()); if (!M.has(o)) M.set(o, this.g.time); return M.get(o); }
  // ---------------------------------------------------------------- cómo se lo toman
  // ver a la policía encima no es lo mismo para todos: unos tiran el arma, otros dudan, otros corren a esconderse y otros pelean. Lo decide su aguante,
  // cuántos sois, si lo apuntan, si está solo y cómo está de herido
  nerve(dt) {
    const g = this.g, t = g.time, W = g.world; for (const s of this.sus) { const a = s.a, h = s.h; if (s.s || !a.alive || a.veh || !g.hostiles.includes(h)) continue;
      if (a.downed) { if (!s.dn9) { s.dn9 = t; s.outN = t + 1 + RG.next() * 2.2; } if (!s.out && !s.let && t > (s.outN || 0)) { s.outN = t + 3; if (a.bare9 || a.stunT > t || RG.next() < 1.05 - s.will * 0.45 - (s.outK || 0) * -0.25) this.letGo(s); else s.outK = (s.outK || 0) + 1; } continue; } s.dn9 = 0; if (s.out) { s.out = 0; h.hold9 = 0; if (!a.bare9) a.vip = 0; }
      if (h.hold9 > t || a.stunT > t) continue; const N = this.team.filter((o) => !o.downed && !o.k9 && dist(o.x, o.y, a.x, a.y) < 15 && W.los(o.x, o.y, 1.5, a.x, a.y, 1.1)); const k = this.cool(s, N, t);
      if (h.state === 'combat' && N.length && !s.met) { s.met = t; // el primer segundo
        const r = RG.next(); if (r < 0.56 - s.will * 0.5 + k * 0.5) { s.dude = t + 0.35 + RG.next() * 0.9; h.hold9 = s.dude + 0.1; continue; } if (r < 0.95 - s.will * 0.6) { this.bolt(s, N[0]); continue; } }
      if (s.dude && t > s.dude) { s.dude = 0; if (RG.next() < 0.78 - s.will * 0.55 + k) { this.yieldUp(h, RG.next() < s.will * 0.14); continue; } if (RG.next() < 0.5) { this.bolt(s, N[0]); continue; } }
      if (h.state === 'combat' && N.length && RG.next() < dt * Math.max(0, (1 - s.will) * 0.1 + k * 0.45 - 0.04)) { if (RG.next() < 0.75) this.yieldUp(h, RG.next() < s.will * 0.12); else this.bolt(s, N[0]); continue; }
      // acorralado: el que se escondió no aguanta a que lo encuentren
      if (s.hid && N.length && N.some((o) => dist(o.x, o.y, a.x, a.y) < 7) && !s.hidR) { s.hidR = 1; if (RG.next() < 0.9 - s.will * 0.7 + k * 0.4) this.yieldUp(h, RG.next() < s.will * 0.18); else { s.hid = 0; h.set('combat'); } } }
  }
  // lo que pesa en contra de seguir peleando, de 0 a algo más de 1
  cool(s, N, t) { const g = this.g, a = s.a, aim = N.filter((z) => Math.abs(angDiff(z.aim, Math.atan2(a.y - z.y, a.x - z.x))) < 0.16).length, mates = g.hostiles.filter((z) => z.a !== a && z.a.alive && !z.a.downed && dist(z.a.x, z.a.y, a.x, a.y) < 8).length, hurt = clamp((4800 - a.health.blood) / 900, 0, 1); return clamp(Math.min(0.3, aim * 0.12) + (N.length > 2 ? 0.1 : 0) + hurt * 0.5 + (a.gun.empty ? 0.3 : 0) + (a.health.armFactor() < 0.7 ? 0.25 : 0) + (a.tasT > t - 9 ? 0.5 : 0) + (mates ? -0.08 * mates : 0.08) - this.lvl * 0.05, -0.2, 1.1); }
  // echa a correr hacia otra habitación y se esconde
  bolt(s, o) { const g = this.g, a = s.a, h = s.h, O = g.D.op, lv = g.floors.lv(a), C = O.rooms.filter((q) => q.fl === lv && q.free.length).map((q) => { const c = q.free[RG.int(0, q.free.length - 1)], d = dist(c[0], c[1], a.x, a.y), e = o ? dist(c[0], c[1], o.x, o.y) : 9; return { c, v: Math.abs(d - 9) - e * 0.9 }; }).sort((p, q) => p.v - q.v)[0]; if (!C || !h.goto(C.c[0], C.c[1])) return false; h.state = 'flee'; h.stateT = 0; h.fled = true; s.hid = g.time; s.hidR = 0; a.vip = 1; h.voiceT = 0; h.say && h.say('flee', 1); return true; }
  // no puede más: aparta el arma con la mano que le queda libre y se queda en el suelo, con la palma abierta
  letGo(s) {
    const g = this.g, a = s.a; if (a.bare9 || !a.guns[a.gi] || a.guns[a.gi].void) { this.drop(s); return; } s.let = 1; s.h.hold9 = g.time + 3; if (a.gun.reload >= 0) a.gun.reload = -1; a.act = null; a.startAct('suelta', 1.5, { two: 1 }); g.audio?.foley?.('gear', a.x, a.y, 0.6);
    g.later(0.85, () => { s.let = 0; if (a.alive && a.downed && !s.out && !s.s && g.hostiles.includes(s.h)) this.drop(s); });
  }
  drop(s) { const g = this.g, a = s.a, h = s.h; if (!a.bare9 && a.guns[a.gi] && !a.guns[a.gi].void) { if (a.gun.reload >= 0) a.gun.reload = -1; const f = freeSide(a), F = a.sit ? a.sit.look + Math.PI / 2 : a.aim + Math.PI + 1.52 * f; wrest(g, a, { x: a.x + Math.cos(F), y: a.y + Math.sin(F) }, 0.82); g.k9 && g.k9.bare && g.k9.bare(a); } for (const q of a.guns) { q.mag = q.chamber = 0; q.mags = []; } s.out = 1; for (const b of a.health.bleeds) b.rate *= 0.45; /* se aprieta la herida */ s.threat = 0; h.hold9 = 1e9; h.visible = false; h.tgt = null; a.vip = 1; a.lastShot = -99; g.audio?.speak('qaliri', 'rend', a.x, a.y, a.id % 8, { woman: a.kit.lady ? 1 : 0 }); }
  // órdenes de viva voz a un civil o a un detenido: ven, ahí, quieto, media vuelta, a la salida
  tell1(c, o, by) {
    const g = this.g, b = this.civs().find((q) => q.a === o), p = g.yields.L.find((q) => q.a === o), E = this.ends; g.audio?.speak?.('varan', c.k === 'stay' ? 'order_hold' : c.k === 'me' ? 'order_follow' : 'order_move', by.x, by.y, by.id % 4, { headset: false }); if (p) { if (c.k === 'turn') { if (p.st) return 'Ya está esposado'; p.back = Math.atan2(o.y - by.y, o.x - by.x); return ''; } return 'Primero hay que esposarlo'; }
    if (!b) return ''; if (b.state === 'tied') return 'Está atado: hay que soltarlo'; if (b.state === 'run' || b.state === 'calm') { b.told(by); return ''; } if (c.k === 'turn') { b.look = Math.atan2(o.y - by.y, o.x - by.x); return ''; } if (c.k === 'stay') { b.fol = null; if (b.state === 'go') b.set(b.end9 || 'comply'); return ''; } b.end9 = b.state === 'safe' || b.end9 === 'safe' ? 'safe' : 'comply'; b.fol = c.k === 'me' ? by : null; const d = c.k === 'exit' ? [E.x, E.y] : c.k === 'me' ? [by.x, by.y] : [c.x, c.y]; if (c.k === 'exit') b.end9 = 'safe'; b.to = d; b.exit = c.k === 'exit'; b.set('go'); return '';
  }
  // al malherido que están esposando se le llevan las manos atrás donde está tendido
  cuffing() { for (const s of this.sus) { const a = s.a; if (s.s || !a.alive || !a.downed) continue; const c = this.team.find((o) => o.act && o.act.type === 'cuff' && dist(o.x, o.y, a.x, a.y) < 2 && Math.abs(angDiff(o.aim, Math.atan2(a.y - o.y, a.x - o.x))) < 0.6), A = a.act; if (c) { if (!A || A.type !== 'presa') { a.act = null; a.startAct('presa', 99, { two: 1 }); } a.act.t = Math.min(0.99, c.act.t); } else if (A && A.type === 'presa') a.act = null; } }
  secure(b) { b.set('safe'); if (b.sp.key) this.say(`${b.sp.who} está a salvo.`, 'bien'); else if (b.sp.named) this.say(`${b.sp.who}, asegurado.`, 'bien'); }
  // ---------------------------------------------------------------- acciones (mantener F)
  acts() {
    if (this.done) return []; const L = [], T = this.H; for (const e of this.ev) if (!e.s && this.by3(T, e)) L.push({ id: 'prueba' + e.i, x: e.x, y: e.y, r: 1.5, l: 'Recoger prueba', d: 0.9 }); for (const b of this.civs()) { const a = b.a; if (!a.alive || b.state === 'safe' && !a.downed) continue; if (!this.by3(T, a)) continue; if (a.downed) L.push({ id: 'civsan' + a.id, x: a.x, y: a.y, r: 1.7, l: 'Cortar la hemorragia', d: 3.4 }); else if (/tied|comply|hide/.test(b.state)) L.push({ id: 'asegura' + a.id, x: a.x, y: a.y, r: 1.7, l: b.state === 'tied' ? 'Soltar y asegurar' : 'Asegurar', d: 1.8 }); }
    for (const s of this.sus) if (s.s === 0 && s.a.alive && s.a.downed && this.by3(T, s.a)) L.push({ id: 'esposa' + s.id, x: s.a.x, y: s.a.y, r: 1.8, l: 'Esposar y cortar la hemorragia', d: 3 }); for (const b of this.b) if (!b.s && b.seen) L.push({ id: 'bomba' + b.i, x: b.x, y: b.y, r: 1.8, l: 'Desactivar', d: 0.5, ui: 'cables', sd: this.g.seed % 9973 + b.i * 31 + (b.bad || 0) * 7 });
    const c = this.g.D.op.cuadro; if (c && !this.dark && T.some((o) => dist(o.x, o.y, c.x, c.y) < 3)) L.push({ id: 'cuadro', x: c.x, y: c.y, r: 1.6, l: 'Cortar la luz', d: 1.4 }); if (this.clear || this.fail || this.t > 8) { const e = this.ends; L.push({ id: 'salir', x: e.x, y: e.y, r: 2.2, l: this.clear ? 'Entregar el edificio' : 'Abandonar la operación', d: this.clear ? 1.2 : 3.5 }); } return L;
  }
  // alguien del equipo a menos de tres metros, contando a quien está al otro lado del descansillo
  by3(T, q) { return T.some((o) => this.away(o, q) < 3); }
  away(o, q) { const F = this.g.floors; return dist(o.x, o.y, q.x + (F ? F.gap(o.x, o.y, q) : 0), q.y); }
  can(id, by) { if (this.done || !by.alive || by.downed) return null; const q = this.acts().find((k) => k.id === id); return !q || this.away(by, q) > q.r + 1.2 ? null : q; }
  act(id, by) {
    const bad = id.endsWith('!'); if (bad) id = id.slice(0, -1); if (!this.can(id, by)) return ''; const g = this.g, Z = g.zeus; let out = '';
    if (id.startsWith('prueba')) out = this.pick(this.ev.find((e) => e.i === +id.slice(6))); else if (id.startsWith('asegura')) { const b = this.civs().find((q) => q.a.id === +id.slice(7)); if (b) this.secure(b); } else if (id.startsWith('civsan')) { const b = this.civs().find((q) => q.a.id === +id.slice(6)); if (b) { g.civil.heal(b, by); b.a.downed = false; b.set('safe'); } }
    else if (id.startsWith('esposa')) { const s = this.sus.find((q) => q.id === +id.slice(6)); if (s && s.a) this.cuffDown(s, by); }
    else if (id.startsWith('bomba')) { const b = this.b.find((q) => q.i === +id.slice(5)); if (bad) { b.bad = (b.bad || 0) + 1; this.clk = Math.max(5, this.clk - 60); g.audio?.play?.('gren_pin', b.x, b.y, { gain: 1, wet: 0.2 }); this.say('Ese no era. Un minuto menos.', 'mal'); } else { b.s = 1; if (b.id) { Z.del({ k: 'p', id: b.id }); Z.free = 1; Z.put('bomba_no', b.x, b.y, 0.4); } const n = this.b.filter((q) => !q.s).length; this.say(n ? `Artefacto desactivado. ${n === 1 ? 'Queda uno' : `Quedan ${n}`}.` : 'Explosivos desactivados.', 'bien'); } }
    else if (id === 'cuadro') { this.dark = 1; this.cutLight(); this.say('Sin luz en todo el edificio. Visores abajo.', 'bien'); } else if (id === 'salir') this.end('fuera'); this.sync(); return out;
  }
  cutLight() { const g = this.g; g.events.emit('dark', 1); if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'raid', k: 'dark' }); }
  // ---------------------------------------------------------------- lo que se ve
  goals() {
    const C = this.C, o = this.open(), L = [], key = this.civs().find((b) => b.sp.key), hv = this.sus.find((s) => s.hvt); if (C.goals.key) L.push({ id: 'key', k: 'rescate', t: C.goals.key, s: !key ? 0 : !key.a.alive ? 2 : key.state === 'safe' ? 1 : 0, cd: this.exT > 0 ? Math.ceil(this.exT) : undefined }); else if (this.exec) { const H = this.civs().filter((b) => b.sp.tied), d = H.filter((b) => !b.a.alive).length, k = H.filter((b) => b.state === 'safe').length; L.push({ id: 'reh', k: 'rescate', t: `Liberar a los rehenes: ${k} de ${H.length}`, s: d ? 2 : k === H.length ? 1 : 0, cd: this.exT > 0 ? Math.ceil(this.exT) : undefined }); }
    if (this.b.length) { const k = this.b.filter((b) => b.s === 1).length; L.push({ id: 'bom', k: 'demo', t: this.b.length > 1 ? `Desactivar los explosivos: ${k} de ${this.b.length}` : C.bombs ? 'Desactivar los explosivos de la cámara' : 'Desactivar el explosivo', s: this.boomed ? 2 : k === this.b.length ? 1 : 0, cd: this.clk > 0 && k < this.b.length && !this.boomed ? Math.ceil(this.clk) : undefined }); }
    if (C.goals.hvt) hv && L.push({ id: 'hvt', k: 'hvt', t: C.goals.hvt, s: !hv ? 0 : hv.s === 2 ? 1 : hv.s > 2 ? 2 : 0 }); L.push({ id: 'sus', k: 'caza', t: o.sus || !this.clear ? 'Detener o neutralizar a todos los sospechosos' : 'Todos los sospechosos, controlados', s: this.clear && !o.sus ? 1 : 0 }); return L;
  }
  // con el edificio controlado se dice en qué plantas queda algo; en qué habitación, lo averigua quien entra (ui/pisos.js)
  donde() { if (!this.clear || this.done) return ''; const O = this.g.D.op, L = new Set(this.ev.filter((e) => !e.s).map((e) => (O.rooms.find((r) => r.id === e.rm) || {}).fl)), N = O.floors.filter((f) => L.has(f.lv)).map((f) => f.n.toLowerCase()); return N.length && O.floors.length > 1 ? `. Quedan en ${N.join(' y ')}` : ''; }
  extra() { const o = this.open(), N = this.civs().length, k = this.civs().filter((b) => b.state === 'safe').length, e = this.ev.filter((q) => q.s === 1).length; return [{ id: 'civ', k: 'vivos', t: this.clear || this.done ? `Civiles asegurados: ${k} de ${N}` : `Asegurar a los civiles: ${k}`, s: this.S.civ ? 2 : this.clear && !o.civ ? 1 : 0 }, { id: 'ev', k: 'grab', t: `Recoger pruebas: ${e} de ${this.ev.length}` + this.donde(), s: e === this.ev.length ? 1 : this.ev.some((q) => q.s === 2) ? 2 : 0 }, { id: 'roe', k: 'vivos', t: 'No disparar a quien no amenaza', s: this.S.bad || this.S.civUs ? 2 : this.done ? 1 : 0 }, { id: 'eq', k: 'vivos', t: 'Que salga todo el equipo', s: this.S.lost ? 2 : this.done ? 1 : 0 }]; }
  view() {
    const r = (v) => (v === undefined || v === null ? undefined : Math.round(v * 10) / 10), f = (o) => ({ id: o.id, k: o.k, t: o.t, s: o.s, x: r(o.x), y: r(o.y), cd: o.cd, p: 0, at: 0, n: o.n }), e = this.ends; return { city: 1, raid: 1, u: [], i: [], c: [], z: [], o: { n: this.title, ty: this.type, m: this.goals().map(f), s: this.extra().map(f), e: { n: 'salida', x: r(e.x), y: r(e.y) }, a: this.acts().map((q) => Object.assign({}, q, { x: r(q.x), y: r(q.y) })), z: null, c: 0, path: null, pv: this.ev.filter((q) => !q.s).map((q) => q.i), px: this.ev.some((q) => q.z && !q.s) ? this.ev.filter((q) => q.z && !q.s).map((q) => [q.i, r(q.x), r(q.y), q.rm]) : undefined, cm: this.g.cmd && this.g.cmd.view(), rv: null, msg: this.msgs.slice(-4), mn: this.n } };
  }
  sync() { const g = this.g, v = this.view(), k = JSON.stringify(v); if (k === this.key) return; this.key = k; g.warView = v; if (g.net && g.net.isHost) g.net.sendWar(v); }
  // ---------------------------------------------------------------- nota
  grade() {
    const S = this.S, G = this.goals(), lost = G.filter((m) => m.s === 2).length, o = this.open(), N = this.sus.length, L = [], put = (t, v) => { if (v) L.push([t, v]); }; put(`Detenidos: ${S.arrest} de ${N}`, Math.round(30 * S.arrest / Math.max(1, N))); put('Objetivos', Math.round(40 * G.filter((m) => m.s === 1).length / G.length)); put(`Pruebas: ${this.ev.filter((e) => e.s === 1).length} de ${this.ev.length}`, Math.round(15 * this.ev.filter((e) => e.s === 1).length / Math.max(1, this.ev.length))); { const C = this.civs(); put(`Civiles asegurados: ${C.filter((b) => b.state === 'safe').length} de ${C.length}`, Math.round(15 * C.filter((b) => b.state === 'safe').length / Math.max(1, C.length))); }
    put('Disparos no autorizados', -14 * S.bad); put('Civiles muertos', -18 * S.civ); put('Objetivos perdidos', -12 * lost); put('Oficiales caídos', -4 * S.off - 8 * (S.lost || 0)); void o; const p = clamp(L.reduce((s, q) => s + q[1], 0), 0, 100), n = p >= 97 && !S.kill ? 'S' : p >= 86 ? 'A' : p >= 74 ? 'B' : p >= 60 ? 'C' : p >= 42 ? 'D' : 'F'; return { p, n, L };
  }
  people() { return [...this.sus.map((s) => ({ n: s.name || 'Sin identificar', s: s.s === 2 ? 'Detenido' : s.s === 3 ? 'Muerto' : s.s === 4 ? 'Huido' : 'Sin localizar', k: s.s === 2 ? 1 : s.s === 3 ? 2 : 3, kt: (s.h.a.sp || {}).kt || 'crim', sd: (s.h.a.sp || {}).look || s.id, hvt: s.hvt })), ...this.civs().map((b) => ({ n: b.sp.named ? b.sp.who : b.sp.who, s: !b.a.alive ? 'Muerto' : b.state === 'safe' ? 'A salvo' : 'Sin asegurar', k: !b.a.alive ? 2 : b.state === 'safe' ? 1 : 3, kt: b.sp.kt, sd: b.sp.sd, civ: 1 }))]; }
  end(how) {
    if (this.done) return; const g = this.g, out = how === 'fuera', o = this.open(), M = this.goals(), fail = !out || M.some((m) => m.s === 2 && /key|bom|hvt|reh/.test(m.id)) || (!this.clear && out), N = this.grade(); this.done = 1; if (!out || !this.clear) for (const m of M) if (!m.s) m.s = 2; const X = this.extra(), st = !out ? 'fracaso' : fail ? (this.clear ? 'parcial' : 'fracaso') : 'exito'; if (!out) { N.n = 'F'; N.p = Math.min(N.p, 20); } void o;
    const txt = !out ? 'Todo el equipo ha caído. El segundo equipo entra ahora.' : !this.clear ? 'La operación se ha abandonado con gente dentro.' : st === 'parcial' ? 'El edificio es nuestro, pero no es lo que se pedía.' : N.n === 'S' ? 'Nadie muerto y todo en su sitio. No se puede hacer mejor.' : this.S.kill ? 'Edificio asegurado.' : 'Edificio asegurado sin una sola muerte.';
    this.done = { st, id: this.type, type: this.type, name: this.title, main: M.map((m) => [m.t, m.s]), sec: X.map((m) => [m.t, m.s]), t: Math.round(this.t), kills: this.S.kill, civ: this.S.civ, txt, again: 1, raid: { unit: this.C.unit, grade: N.n, pts: N.p, why: N.L, people: this.people(), ev: this.ev.map((e) => [e.what, e.s]), lie: g.D.lie } }; g.overT = true; this.sync(); g.events.emit('over', st === 'exito', '', this.done);
  }
}
