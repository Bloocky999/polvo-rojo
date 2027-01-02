// Partida en red (cooperativo, 2–4 jugadores). Modelo:
//  · El ANFITRIÓN simula el mundo: IA (milicia y equipo Falcon), balística con daño, explosivos, puertas,
//    cristales y objetos. Es la autoridad sobre el daño a todo el mundo, también a los demás jugadores.
//  · Cada JUGADOR controla su propio operador en su máquina (movimiento, puntería, inventario, menú
//    médico, recargas): no hay retraso al moverse. Envía su estado 30 veces por segundo y sus disparos.
//  · El resto de personajes son MARIONETAS: se colocan interpolando instantáneas, con un colchón que se ajusta a la conexión (clock.js).
//    Las balas de un invitado se comprueban contra donde él veía a cada enemigo al disparar (past).
//  · Las balas que se ven en los invitados son visuales (impactos, agujeros, chasquidos); el daño llega
//    del anfitrión como mensaje («hurt»/«hfx»). Las granadas igual: el anfitrión decide dónde estallan.
//  · Lo compartido (cerraduras, botín, munición que cambia de manos) lo decide el anfitrión: el invitado pide y él valida.
//  · Una vez por segundo manda un resumen del mundo; si no coincide, el invitado pide el estado entero (net/state.js).
// Formatos y mensajes: docs/PROTOCOLO.md
import { extra } from '../sim/ranges.js';
import { seatLook } from '../sim/spots.js';
import { playCues } from '../sim/reloadCues.js'; import { slipCues } from '../sim/mags.js';
import { WEAPONS, makeGun, ammoW, loudOf, hotOf } from '../sim/weapons.js';
import { FRAG_W } from '../sim/explosives.js';
import { applyTreat, strideOf } from '../sim/actors.js';
import { uidSpace, ROLES, ammoState, packItem, unpackItem, suits, receiveItems } from '../sim/items.js';
import { clamp, lerp } from '../core/util.js';
import { packAct, openAct, careCues } from '../sim/care.js';
import { Play, around, pace, coast, glide } from './clock.js';
import { encode, decode, encodeVeh, decodeVeh, wrapA } from './codec.js';
import { healthOf } from '../war/return.js';
import { packInv } from '../sim/items.js';
import { digest, sameDigest, fullState, applyState, sendBig, joinPart } from './state.js';

export const ACTS = ['', 'bandage', 'aid', 'door', 'glswap', 'switch', 'smoke', 'chat', 'radio', 'throw', 'drag', 'kick', 'clear', 'barrel', 'treat', 'extract', 'mortar', 'nvg', 'hands', 'cower', 'sit', 'sweep', 'carry',
  'search', 'trunk', 'pouch', 'disarm', 'plant', 'grab', 'untie', 'cuff', 'mend', 'trylock', 'check', 'throwlow', 'talk', 'shake', 'stap', 'sfollow', 'shold', 'smove', 'srally', 'sdown', 'drink', 'binos', 'map', 'stretch', 'wipe', 'runcover', 'point', 'mourn', 'phone', 'tea', 'lace', 'watch', 'roll', 'dust', 'salute', 'fist', 'chute', 'wave', 'shoo', 'armup', 'vault', 'daze', 'flung', 'canon', 'canoff', 'bitten', 'bite', 'bitehold', 'bark', 'sniff', 'scratch', 'dogshake', 'magchk', 'take', 'kchoke', 'kknife', 'kfloor', 'kheld', 'kstab', 'kdrop', 'duda', 'rinde', 'rindef', 'suelta', 'presa', 'preso'];
export const PARTS = ['thorax', 'head', 'stomach', 'armL', 'armR', 'legL', 'legR'];
const WKEYS = Object.keys(WEAPONS).sort();
const now = () => performance.now() / 1000;
const F = { alive: 1, crouch: 2, ads: 4, sprint: 8, downed: 16, gl: 32, light: 64, torch: 128, low: 256, blind: 512, empty: 1024, supply: 2048, nvg: 4096, fall: 8192, over: 16384, sit: 32768 };
// quien está a más de esto de un invitado no se ve ni se oye con detalle desde allí (más lo que alcance de más hacia donde mira: ranges.js):
// su posición va una de cada FAR_N instantáneas en vez de en todas
const NEAR = 130, FAR_N = 8, REACH = 4;
const lerpA = (a, b, t) => { let d = wrapA(b - a); return a + d * t; };
// sonidos de manejo del arma y del equipo que se replican (los demás salen de la simulación local)
const FOLEY_RELAY = /_(out|in|bolt)$|^(switch|selector|dry_\w+|lock_\w+|bandage|flashlight|can_\w+|clip_\w+|ir_click|dog_\w+)$/;

// ---------------------------------------------------------------- formato binario
function stateOf(a) {
  const gun = a.guns[a.gi] || a.gun, f = (a.alive ? F.alive : 0) | (a.crouch ? F.crouch : 0) | (a.ads ? F.ads : 0) | (a.sprint ? F.sprint : 0) | (a.downed ? F.downed : 0) | (a.glMode ? F.gl : 0) | (a.flashlight ? F.light : 0) | (a._torchOn ? F.torch : 0) | (a.low ? F.low : 0) | (a.blind ? F.blind : 0) | (a.overT ? F.over : 0) | (a.gun.empty || (!a.gun.chamber && !a.gun.mag) ? F.empty : 0) | (a.act && a.act.supply ? F.supply : 0) | (a.nvg ? F.nvg : 0) | (a.alive && !a.downed && a.lying ? F.fall : 0) | (a.sit ? F.sit : 0);
  const A = a.act, ai = A ? Math.max(0, ACTS.indexOf(A.type)) : 0;
  return { id: a.id, x: a.x, y: a.y, aim: a.aim, vx: a.vx, vy: a.vy, f, act: ai, at: A ? clamp(A.t, 0, 1) : a.gun.fum && a.gun.reload >= 0 ? clamp(a.gun.fum.u, 0, 1) : 0, ap: A ? packAct(A) : a.gun.reload >= 0 ? (a.gun.fast ? 1 : 0) | (a.gun.fum ? a.gun.fum.k << 1 : 0) : 0, lean: a.lean || 0, lt: a.leanT || 0, ir: a.irOn, ht: hotOf(a.gun),
    rl: a.gun.reload < 0 ? -1 : a.gun.reload, gc: Math.max(0, WKEYS.indexOf(gun.id)) + (gun.sil ? 128 : 0), mt: a.mount ? a.mount.id + 1 : 0, tg: A && (A.type === 'aid' || A.type === 'take') && A.target ? A.target.id : 0 };
}
// salud para el espejo de los demás (panel de equipo, menú médico, decisiones del médico IA)
function packHealth(a) { const H = a.health; return { p: H.p, max: H.max, blood: Math.round(H.blood), bl: H.bleeds.map((b) => [b.part, +b.rate.toFixed(2), b.heavy ? 1 : 0, b.n || 1]), fr: [...H.frac], tq: [...H.tq], pl: Math.round(H.plate), pc: H.plateClass, hm: H.helmet, pk: Math.round(H.painkT), pn: +H.pain.toFixed(2), dn: a.downed ? 1 : 0 }; }
function unpackHealth(a, h) { const H = a.health; Object.assign(H.p, h.p); Object.assign(H.max, h.max); H.blood = h.blood; H.bleeds = h.bl.map(([part, rate, hv, n]) => ({ part, rate, heavy: !!hv, n, age: 0 })); H.frac = new Set(h.fr); H.tq = new Set(h.tq); H.plate = h.pl; if (h.pc !== undefined) H.plateClass = h.pc; H.helmet = h.hm; H.painkT = h.pk; H.pain = h.pn; H.dead = false; if (a.remote) a.downed = !!h.dn; }
const ammoStr = (a) => { const g = a.gun; return a.alive ? g.mag + g.chamber + '/' + g.mags.length : '—'; };

export class NetGame {
  // T: Transport ya conectado · roster: [{ name, role }] (índice 0 = anfitrión) · me: mi índice · hooks: funciones de main.js
  constructor(game, T, roster, me, hooks) {
    this.g = game; this.T = T; this.roster = roster; this.me = me; this.isHost = me === 0; this.h = hooks;
    this.byId = new Map(); this.play = {}; this.sendT = 0; this.teamT = 0; this.hpT = 0; this.xseq = 0; this.cseq = 0; this.xmap = new Map(); this.loaded = new Set(); this.cgs = new Map(); this.cgP = -1; this.started = false; this.stats = { rx: 0, tx: 0 };
    this.snapN = 0; this.digT = 1; this.mis = 0; this.acks = {}; this.no = {}; this.parts = {}; this.hold = null; this.syncs = 0; uidSpace(me);
    T.started = true; T.grace = Infinity;
    T.on.msg = (L, m) => { try { this.onMsg(L, m); } catch (e) { console.error('red: mensaje', m && m.t, e); } };
    T.on.bin = (L, b) => { try { this.onBin(L, b); } catch (e) { console.error('red: instantánea', e); } };
    T.on.drop = (L, why) => this.onDrop(L, why);
  }
  // hora de esta máquina para los demás: la de la partida más lo que se haya perdido en tirones. Así un atasco aquí no descuadra el reloj de nadie
  get clk() { return this.g.time + (this.g.lost || 0); }
  // dónde estaba un enemigo hace `lag` segundos, tal como se mandó
  past(a, lag) { const H = a.hs; if (!H || !H.length || a.team === 0 || a.veh) return a; const t = this.clk - lag, n = H.length; if (t >= H[n - 1][0]) { const q = H[n - 1], k = clamp((t - q[0]) / Math.max(1e-3, this.clk - q[0]), 0, 1); return { x: lerp(q[1], a.x, k), y: lerp(q[2], a.y, k) }; } for (let i = n - 2; i >= 0; i--) if (H[i][0] <= t) { const p = H[i], q = H[i + 1], k = (t - p[0]) / Math.max(1e-3, q[0] - p[0]); return { x: lerp(p[1], q[1], k), y: lerp(p[2], q[2], k) }; } return { x: H[0][1], y: H[0][2] }; }
  get name() { return this.roster[this.me].name; }
  link(idx) { return this.T.list().find((L) => L.idx === idx); }
  // ---------------------------------------------------------------- envío
  toHost(m) { const L = this.T.list()[0]; if (L) L.send(m); }
  send(m) { if (this.isHost) this.T.broadcast(m); else this.toHost(m); }
  relay(m, from) { if (this.isHost) this.T.broadcast(m, from); }
  ownerLink(a) { return this.isHost && a.owner > 0 ? this.link(a.owner) : null; }
  // ---------------------------------------------------------------- arranque
  // se llama al terminar de construir el mundo y los personajes (mismo orden e ids en todas las máquinas)
  // ruta y marcadores del mapa: los comparte todo el equipo
  shareTac(t) { this.send({ t: 'tac', mk: t.mk, rt: t.rt }); }
  attach() {
    const g = this.g; for (const a of g.actors) this.byId.set(a.id, a); g.events.on('spawn', (a) => this.byId.set(a.id, a));
    // territorio: la milicia de cada trozo la crea el anfitrión al cargarlo, y avisa; los invitados no la calculan
    // (en los mapas de una pieza solo aparece gente nueva si la pone Zeus)
    if (this.isHost) { g.events.on('spawn', (a) => this.toReady(Object.assign({ t: 'spawn' }, this.describe(a)))); g.events.on('sleep', (a) => this.toReady({ t: 'zz', id: a.id, z: 1 })); g.events.on('wake', (a) => this.toReady({ t: 'zz', id: a.id, z: 0, x: +a.x.toFixed(2), y: +a.y.toFixed(2) })); }
    g.ballistics.vis = !this.isHost;
    // voces y ruidos de manejo: lo que dice o hace alguien que se simula aquí lo oyen los demás
    const A = g.audio, speak = A.speak.bind(A), foley = A.foley.bind(A), play = A.play.bind(A);
    this.raw = { speak, foley, play };
    A.speak = (lang, sit, x, y, spk = 0, o = {}) => { const d = speak(lang, sit, x, y, spk, o); if (!this.mute) this.send({ t: 'say', lang, sit, x: +x.toFixed(1), y: +y.toFixed(1), spk, o: { headset: o.headset, woman: o.woman, gain: o.gain } }); return d; };
    A.foley = (k, x, y, gn = 1) => { foley(k, x, y, gn); if (!this.mute && FOLEY_RELAY.test(k)) this.send({ t: 'foley', k, x: +x.toFixed(1), y: +y.toFixed(1), gn }); };
    A.play = (k, x, y, o = {}) => { const r = play(k, x, y, o); if (!this.mute && k === 'gren_pin') this.send({ t: 'foley', k, x: +x.toFixed(1), y: +y.toFixed(1), gn: 0.9 }); return r; };
    // daño y muertes simuladas aquí → al resto
    g.events.on('death', (a, killer, ang) => { if (a._netDie || a.remote) return; this.send({ t: 'death', id: a.id, ang: +(ang ?? a.aim).toFixed(3), k: killer ? killer.id : 0, c: a.health.cause, lh: a.lastHit ? [a.lastHit.part, Math.round(a.lastHit.E), +a.lastHit.dx.toFixed(2), +a.lastHit.dy.toFixed(2), a.lastHit.pen ? 1 : 0] : null }); });
    if (this.isHost) g.events.on('hit', (a, shooter, res, dx, dy) => { if (!res || !dx && !dy) return; const m = { t: 'hfx', id: a.id, part: res.part, prot: res.prot, dx: +dx.toFixed(2), dy: +dy.toFixed(2), s: shooter ? shooter.id : 0 }; const ol = a.owner > 0 ? this.link(a.owner) : null; this.T.broadcast(m, ol); });
  }
  // ---------------------------------------------------------------- vehículos
  // el movimiento lo manda quien conduce; el estado (piezas, puertas, plazas, fuego), el anfitrión, cuando cambia
  sendVehicles(dt) { this.vehT = (this.vehT || 0) - dt; if (this.vehT > 0) return; this.vehT = 0.1; const V = this.g.vehicles; for (const v of V.list) if (v.dirty) { v.dirty = false; v.rev++; this.toReady(Object.assign({ t: 'veh' }, V.state(v))); } }
  moveVehicle(v, dt) {
    const B = v.nb || (v.nb = []), d = v.seats[0], src = this.isHost ? (d ? d.owner : 0) : 0, P = this.play[src]; if (!B.length || !P || P.t === null) { v.vx *= 0.9; v.vy *= 0.9; v.w *= 0.9; return; } const rt = P.t, [s0, s1, k] = around(B, rt), ext = s0 === s1; let x, y;
    if (ext) { const e = coast(rt - s1.t); x = s1.x + s1.vx * e; y = s1.y + s1.vy * e; v.h = s1.h + s1.w * e; } else { x = lerp(s0.x, s1.x, k); y = lerp(s0.y, s1.y, k); v.h = lerpA(s0.h, s1.h, k); } const V = pace(s0, s1), q = glide(v, x, y, V[0], V[1], ext && rt > s1.t, P.snap, dt, 6); v.x = x + q.ex; v.y = y + q.ey;
    if (Math.abs(v.h - v.ph) > Math.PI) v.ph += Math.sign(v.h - v.ph) * Math.PI * 2; const fin = rt - s1.t > 0.3 ? 0 : 1; v.vx = lerp(s0.vx, s1.vx, k) * fin; v.vy = lerp(s0.vy, s1.vy, k) * fin; v.w = lerp(s0.w, s1.w, k) * fin; v.st = s1.st; v.thr = s1.thr; v.rpm += (s1.rpm - v.rpm) * Math.min(1, dt * 12); v.skid = s1.skid; v.slip = s1.slip; if (!v.over) v.roll = s1.roll; }
  onVeh(L, S) {
    const g = this.g, src = this.isHost ? L.idx : 0; for (const s of S.list) { const v = g.vehicles.get(s.id); if (!v || !(Number.isFinite(s.x) && Number.isFinite(s.y))) continue; if (g.vehicles.mine(v)) continue; const d = v.seats[0]; if (this.isHost && !(d && d.owner === src)) continue; const B = v.nb || (v.nb = []), p = B[B.length - 1]; if (p && S.t <= p.t) continue;
      // el anfitrión no acepta saltos ni atravesar paredes: devuelve el vehículo a donde estaba
      if (this.isHost && p) { const e = Math.hypot(s.x - p.x, s.y - p.y), i = g.world.idx(s.x, s.y); if (e > v.def.drive.vmax * 1.4 * Math.min(1, S.t - p.t) + 1.5 || (i >= 0 && g.vehicles.solid(g.world, i, v.def))) { v.bad = (v.bad || 0) + 1; if (g.time - (v.fixT ?? -9) > 0.5) { v.fixT = g.time; L.send(Object.assign({ t: 'veh', fix: 1 }, g.vehicles.state(v))); } continue; } }
      s.t = S.t; B.push(s); if (B.length > 12) B.shift(); }
  }
  onVreq(L, m, from) {
    const g = this.g, V = g.vehicles, v = V.get(m.v), a = this.byId.get(m.by); if (!v || !a || a.owner !== from || !a.human || !a.alive) return; let ok = false, cerca = a.veh === v || Math.hypot(a.x - v.x, a.y - v.y) < v.rad + 2.2;
    if (m.a === 'in') { ok = V.can(a, v, m.k, m.s); if (ok) V.begin(a, { v: v.id, k: m.k, s: m.s, d: 1 }); } else if (m.a === 'pull') { ok = cerca && v.speed < 1 && !!v.seats[m.s] && V.beginPull(a, { v: v.id, k: m.k, s: m.s }); } else if (m.a === 'out') ok = a.veh === v && V.leave(a, m.k); else if (m.a === 'seat') ok = a.veh === v && V.shift(a, m.s); else if (m.a === 'door') ok = cerca && v.doors[m.k] && V.toggleDoor(v, m.k, a); else if (m.a === 'eng') { ok = a.veh === v && a.seat === 0; if (ok) m.k ? v.startEngine() : v.stopEngine(); } else if (m.a === 'luz') { ok = a.veh === v && a.seat === 0; if (ok) { v.lit = v.lit ? 0 : 1; v.dirty = true; } } else if (m.a === 'esc') { ok = a.veh === v && (a.seat === m.k || !v.seats[m.k]) && V.setHatch(v, m.k, !!m.o, a); } else if (m.a === 'humo') { ok = a.veh === v && a.seat === 0 && V.smokeOn(v); } else if (m.a === 'am') { const M = a.mount; ok = !!(M && M.v === v && M.unpack && Array.isArray(m.g)); if (ok) { M.unpack(m.g); v.dirty = true; } }
    if (!ok) L.send(Object.assign({ t: 'veh' }, V.state(v)));
  }
  // ---------------------------------------------------------------- por paso de simulación
  update(dt) {
    if (this.camp && !this.isHost) { this.bagT = (this.bagT ?? 3) - dt; if (this.bagT <= 0) { this.bagT = 5; this.sendBag(); } }
    const g = this.g, tn = now(); for (const k in this.play) this.play[k].step(dt, tn); this.updatePuppets(dt);
    this.sendT -= dt; this.teamT -= dt; this.hpT -= dt;
    if (this.isHost) {
      this.sendVehicles(dt); if (this.sendT <= 0) { this.sendT = 0.05; this.snapshot(); }
      if (this.teamT <= 0) { this.teamT = 0.5; this.sendTeam(); }
      this.digT -= dt; if (this.digT <= 0) { this.digT = 1; this.T.broadcast({ t: 'dig', h: digest(g, this) }); }
      if (this.hpT <= 0) { this.hpT = 0.5; for (const a of [g.player.a, ...g.squad.map((m) => m.a)]) if (a.alive) this.T.broadcast({ t: 'hp', id: a.id, h: packHealth(a), am: ammoStr(a), w: ammoState(a) }); }
    } else {
      const me = g.player.a;
      if (this.sendT <= 0) { this.sendT = this.T.list()[0]?.relay ? 0.05 : 1 / 30; const emps = me.mount ? [[me.mount.id, me.mount.aim]] : []; const L = this.T.list()[0]; if (L) for (const b of encode(this.clk, me.alive ? [stateOf(me)] : [], emps)) L.sendBin(b); if (L && me.veh && me.seat === 0 && me.alive) for (const b of encodeVeh(this.clk, [me.veh])) L.sendBin(b); }
      if (this.hpT <= 0) { this.hpT = 0.5; if (me.alive) this.toHost({ t: 'hp', id: me.id, h: packHealth(me), am: ammoStr(me), w: ammoState(me) }); }
    }
  }
  // cada invitado recibe a todos los suyos, a quien tiene cerca, y al resto con menos frecuencia
  snapshot() {
    const g = this.g, all = (g.stream ? g.actors.concat(g.stream.sleeping.filter((q) => q.friendly).map((q) => q.a)) : g.actors).filter((a) => a.alive && !a.gone), st = new Map(), far = this.snapN++ % FAR_N === 0, guns = g.emplacements.filter((M) => !M.off);
    const state = (a) => { let s = st.get(a); if (!s) st.set(a, (s = a.remote && !a.veh && a.netLast ? Object.assign({}, a.netLast, { x: a.x, y: a.y, vx: a.vx, vy: a.vy, aim: a.aim }) : stateOf(a))); return s; };
    const close = (m, x, y) => { const n = NEAR + extra(g, m, x, y); return Math.abs(m.x - x) < n && Math.abs(m.y - y) < n; };
    { const t = this.clk; for (const a of all) if (a.team !== 0) { const H = a.hs || (a.hs = []); H.push([t, a.x, a.y]); if (H.length > 14) H.shift(); } }
    for (const G of this.T.binGroups()) {
      const me = G.links.map((L) => g.humans.find((h) => h.owner === L.idx)), full = far || me.some((a) => !a || !a.alive); // un caído observa a otro: lo recibe todo
      const own = me.length === 1 ? me[0] : null, ents = [];
      for (const a of all) if (a !== own && (full || a.team === 0 || me.some((m) => close(m, a.x, a.y)))) ents.push(state(a));
      const emps = guns.filter((M) => full || me.some((m) => close(m, M.x, M.y))).map((M) => [M.id, M.aim]); for (const b of encode(this.clk, ents, emps)) { G.send(b); this.stats.tx += b.byteLength; }
      const vs = g.vehicles.list.filter((v) => !v.asleep && (far || v.rest < 0.5) && !(own && own.veh === v && own.seat === 0) && (far || me.some((m) => !m || Math.abs(m.x - v.x) < NEAR * 1.6 + extra(g, m, v.x, v.y) && Math.abs(m.y - v.y) < NEAR * 1.6 + extra(g, m, v.x, v.y)))); if (vs.length) for (const b of encodeVeh(this.clk, vs)) { G.send(b); this.stats.tx += b.byteLength; }
    }
  }
  sendTeam() {
    const g = this.g, M = g.mark;
    const mates = g.squad.map((m) => ({ id: m.a.id, st: m.status || '', roe: m.roe, o: [m.order.type, m.order.x === undefined ? null : +m.order.x.toFixed(1), m.order.y === undefined ? null : +m.order.y.toFixed(1)], v: m.visible ? 1 : 0, tg: m.tgt && m.tgt.alive ? m.tgt.id : 0, am: ammoStr(m.a), x: m.xp || undefined }));
    this.T.broadcast({ t: 'team', mates, ld: g.lead.pack(), mark: M ? { id: M.actor ? M.actor.id : 0, x: +M.x.toFixed(1), y: +M.y.toFixed(1), age: +(g.time - M.seen).toFixed(1) } : null });
  }
  // ---------------------------------------------------------------- recepción
  onBin(L, b) {
    const VS = b.byteLength && new Uint8Array(b, 0, 1)[0] === 3 ? decodeVeh(b) : null, S = VS || decode(b); if (!S) return; this.stats.rx += b.byteLength; const src = this.isHost ? L.idx : 0; (this.play[src] || (this.play[src] = new Play())).recv(S.t, now());
    if (VS) { this.onVeh(L, VS); return; } for (const s of S.ents) { const a = this.byId.get(s.id); if (!a || !a.remote || a.gone) continue; if (this.isHost && a.owner !== L.idx) continue; if (!(Number.isFinite(s.x) && Number.isFinite(s.y))) continue; this.ingest(a, S.t, s); }
    const g = this.g; for (const [i, ang] of S.emps) { const M = g.emp(i); if (!M || M.user === g.player.a) continue; if (this.isHost && !(M.user && M.user.owner === L.idx)) continue; M.aim = ang; }
  }
  // territorio: un miliciano, tal como lo describe el anfitrión, y su marioneta
  carga(p) { if (p < 1 && p - this.cgP < 0.06) return; if (p === this.cgP) return; this.cgP = p; if (this.isHost) { this.cgs.set(0, Math.min(p, 1)); this.reparte(); } else this.toHost({ t: 'carga', p: +p.toFixed(2) }); }
  reparte() { const L = [...this.cgs]; this.T.broadcast({ t: 'carga', L }); this.h.carga?.(L); }
  toReady(m) { for (const L of this.T.list()) if (this.loaded.has(L.idx)) L.send(m); }
  describe(a) { const s = a.sp || {}; return { id: a.id, sq: s.sq, x: +a.x.toFixed(2), y: +a.y.toFixed(2), dir: +a.aim.toFixed(2), wpn: a.guns[0].id, extra: a.guns[1] ? a.guns[1].id : undefined, role: s.role, crouch: a.crouch ? 1 : undefined, z: a.asleep ? 1 : 0, tm: a.team ? undefined : 0, civ: a.team === 2 ? 1 : undefined, sd: a.team === 2 ? s.sd : undefined, reb: s.reb, look: s.look, kt: s.kt, crim: s.crim, op: s.op, vest: s.vest, cap: a.captive || s.cap >= 3 ? s.cap || 1 : undefined, pr: s.pr, k9: a.k9, ba: a.bare9 ? 1 : undefined, v: a.veh ? [a.veh.id, a.seat] : undefined }; }
  // campaña: el invitado manda cada pocos segundos lo que lleva y cómo está, para que el anfitrión pueda guardarlo aunque se vaya
  sendBag() { const a = this.g.player && this.g.player.a; if (!this.isHost && this.camp && a && a.alive && a.inv && this.T.list()[0]) sendBig(this.T.list()[0], { t: 'bag', by: a.id, inv: packInv(a.inv), H: healthOf(a) }); }
  sendWar(v) { for (const L of this.T.list()) if (this.loaded.has(L.idx)) sendBig(L, { t: 'war', v }); }
  spawn(d) { const g = this.g; if (this.byId.has(d.id)) { this.byId.get(d.id).nz = !!d.z; return; } g.spawnHostile(d); this.byId.get(d.id).nz = !!d.z; }
  // una marioneta fuera del terreno cargado aquí (o dormida en el anfitrión) no se dibuja ni suena
  zone(a) { const g = this.g, z = !!a.nz || !g.world.loadedAt(a.x, a.y); if (z === !!a.asleep) return; a.asleep = z; if (z) a._vis = false; g.events.emit(z ? 'sleep' : 'wake', a); }
  ingest(a, t, s) {
    const B = a.nb || (a.nb = []); if (B.length && t <= B[B.length - 1].t) return; s.t = t; B.push(s); if (B.length > 12) B.shift(); a.netLast = s;
  }
  updatePuppets(dt) {
    const g = this.g;
    for (const a of g.actors) {
      if (!a.remote || a.gone) continue;
      if (a.gun.recoil > 0) a.gun.recoil = Math.max(0, a.gun.recoil - dt * 9);
      if (a.ride && g.fly && g.fly.k !== 'par' && !a.veh) { const q = a.nb && a.nb[a.nb.length - 1]; if (q && a.human) a.aim = lerpA(a.aim, q.aim, Math.min(1, dt * 14)); continue; } // de camino: lo coloca la llegada, igual en todas las máquinas
      if (a.veh || a.trans) { const q = a.nb && a.nb[a.nb.length - 1]; if (q && a.alive) { if (!a.mount) a.aim = lerpA(a.aim, q.aim, Math.min(1, dt * 14)); this.applyDiscrete(a, q); a.crouch = false; } continue; }
      if (a.act && a.act.net) a.act.cyc = (a.act.cyc || 0) + dt;
      const B = a.nb; if (!B || !B.length || !a.alive) { if (g.stream) this.zone(a); continue; }
      const P = this.play[this.isHost ? a.owner : 0]; if (!P || P.t === null) continue; const rt = P.t, [s0, s1, k] = around(B, rt), ext = s0 === s1;
      // posición: interpolada; si faltan datos, se prolonga cada vez más despacio, y al volver se corrige sin salto
      let x, y; if (g.floors && Math.abs(s1.x - s0.x) > 20) { const q = k < 0.5 ? s0 : s1; x = q.x; y = q.y; } else if (ext) { const e = coast(rt - s1.t); x = s1.x + s1.vx * e; y = s1.y + s1.vy * e; } else { x = lerp(s0.x, s1.x, k); y = lerp(s0.y, s1.y, k); }
      { const V = pace(s0, s1), q = glide(a, x, y, V[0], V[1], ext && rt > s1.t, P.snap, dt); x += q.ex; y += q.ey; }
      a.px = a.x; a.py = a.y; a.x = x; a.y = y; a.aim = s0 === s1 ? s1.aim : lerpA(s0.aim, s1.aim, k);
      a.vx = lerp(s0.vx, s1.vx, k); a.vy = lerp(s0.vy, s1.vy, k); a.speed = Math.hypot(a.vx, a.vy);
      if (g.stream) this.zone(a); this.applyDiscrete(a, s1); if (a.asleep) continue;
      a.updateLean(dt); a.updateOver(dt); a.updateWall(dt); if (a.sit) a.updateSit(dt);
      // pisadas propias de la marioneta (sonido, huellas y, en el anfitrión, ruido para la IA)
      if (a.speed > 0.3 && !a.mount) { a.stepD += a.speed * dt; const stride = (a.strd = a.k9 ? a.gait : strideOf(a)); if (a.stepD > stride) { a.stepD = 0; a.onStep(); } }
    }
  }
  applyDiscrete(a, s) {
    const g = this.g, f = s.f;
    a.crouch = !!(f & F.crouch); a.ads = !!(f & F.ads); a.sprint = !!(f & F.sprint); a.downed = !!(f & F.downed); a.glMode = !!(f & F.gl);
    a.flashlight = !!(f & F.light); a._torchOn = !!(f & F.torch); a.low = !!(f & F.low); a.blind = !!(f & F.blind); a.overT = !!(f & F.over); a.leanT = s.lt; a.nvg = !!(f & F.nvg); a.fallT = f & F.fall ? this.g.time + 0.3 : 0; if (!(f & F.sit)) a.sit = null; else if (!a.sit) a.sit = { x: a.x, y: a.y, look: seatLook(g, a), t: 0, net: 1 };
    const type = ACTS[s.act] || ''; if (!type) { if (!a.act || a.act.type !== 'extract') a.act = null; } else if (type === 'extract') { if (!a.act || a.act.type !== 'extract') a.act = null; } else if (!a.act || a.act.type !== type) a.act = { type, t: s.at, net: true, cyc: 0 }; else { a.act.t0 = a.act.t; a.act.t = s.at; }
    if (a.act) { a.act.target = s.tg ? this.byId.get(s.tg) || null : null; a.act.supply = !!(f & F.supply); openAct(a.act, s.ap, a.act.supply); if (type === 'aid' || type === 'bandage') { const u = a.act.t0 ?? -1; careCues(g, a, a.act, u > s.at ? -1 : u, s.at); } } // a quién atiende: esa persona se queda quieta
    const id = WKEYS[s.gc & 127]; if (id && a.guns[a.gi] && a.guns[a.gi].id !== id && !a.mount) { const gun = makeGun(id, 1); a.guns = [gun]; a.gi = 0; } if (!a.mount && a.guns[a.gi]) a.guns[a.gi].sil = s.gc & 128 ? 1 : 0; a.ir = s.ir; { const q = a.primary; if (q && s.ir) { if (s.ir & 1) q.las = 1; if (s.ir & 2) q.ilu = 1; } if (!a.mount) a.gun.heat = a.gun.ch = s.ht; }
    const gun = a.gun, r0 = gun.reload; gun.reload = s.rl; gun.empty = !!(f & F.empty); if (!type && s.rl >= 0) { gun.fast = s.ap & 1; const k = s.ap >> 1, u0 = gun.fum && gun.fum.k === k ? gun.fum.u : 0; if (k) { gun.fum = { k, u: s.at }; if (s.at > u0) slipCues(g, a, gun, k, u0, s.at); } else gun.fum = null; } else gun.fum = null; if (s.rl > 0 && s.rl > r0) playCues(g.audio, gun, r0 < 0 ? 0 : r0, s.rl, a.x, a.y); // la recarga de los demás también se oye
    if (a.veh || a.trans) return; const M = s.mt && s.mt <= 50000 ? g.emp(s.mt - 1) : null;
    if (M !== (a.mount || null)) { if (a.mount) a.mount.dismount(); if (M) { if (M.user && M.user !== a) M.dismount(); M.mount(a); } }
  }
  onDrop(L, why) {
    const g = this.g;
    if (!this.isHost) { this.h.lost('Se ha perdido la conexión con el anfitrión (' + why + ').'); return; }
    if (!g.humans) { this.h.loadedChanged(); return; } const a = g.humans.find((h) => h.owner === L.idx); if (!a) { this.h.loadedChanged(); return; }
    this.removeActor(a); this.T.broadcast({ t: 'gone', id: a.id }); g.hud?.toast(`${this.roster[L.idx].name} se ha desconectado`);
    this.h.checkEnd();
  }
  removeActor(a) {
    const g = this.g; a.gone = true; g.vehicles.remove(a); if (a.mount) a.mount.dismount(); g.events.emit('leave', a);
    const i = g.actors.indexOf(a); if (i >= 0) g.actors.splice(i, 1); if (!a.human) for (const L of [g.hostiles, g.troops || [], g.civs || [], g.squad]) { const k = L.findIndex((q) => q.a === a); if (k >= 0) L.splice(k, 1); } if (g.mates) { const k = g.mates.findIndex((m) => m.a === a); if (k >= 0) g.mates.splice(k, 1); }
  }
  // ¿puede ese invitado hacer algo ahí? Su personaje, vivo y al alcance
  reach(id, from, x, y, r = REACH) { const a = this.byId.get(id); return a && a.owner === from && a.human && a.alive && Math.hypot(a.x - x, a.y - y) <= r ? a : null; }
  packBox(b, L) { return { t: 'box', id: b.id, k: b.kind, ti: b.title, x: +b.x.toFixed(2), y: +b.y.toFixed(2), w: b.grid.w, h: b.grid.h, rev: b.rev, ack: (this.acks[L.idx] || {})[b.id] || 0, items: b.grid.items.map(packItem) }; }
  sendBox(b) { if (!this.isHost || b.tmp) return; if (this.hold) { this.hold.add(b); return; } for (const L of this.T.list()) sendBig(L, this.packBox(b, L)); }
  // munición que pasa a alguien de otra máquina: desde el anfitrión llega directa; un invitado la manda y él la valida
  sendSupply(giver, recv, items) {
    const m = { by: giver.id, to: recv.id, items: items.map(packItem) }; if (this.isHost) this.link(recv.owner)?.send(Object.assign({ t: 'give' }, m)); else this.toHost(Object.assign({ t: 'supply' }, m));
  }
  onSupply(L, m, from) {
    const g = this.g, to = this.byId.get(m.to), giver = to && this.reach(m.by, from, to.x, to.y), ok = giver && to !== giver && to.alive && !to.gone && giver.role === 'ammo', back = (items) => { if (items.length) L.send({ t: 'give', by: m.to, to: m.by, back: 1, items }); };
    if (!ok) { back(m.items); return; }
    const good = [], bad = []; for (const o of m.items) { const it = unpackItem(o); if (it && suits(it, to)) good.push(it); else bad.push(o); }
    if (to.remote) { const T = this.link(to.owner); if (T) T.send({ t: 'give', by: m.by, to: m.to, items: good.map(packItem) }); else bad.push(...good.map(packItem)); back(bad); return; }
    const left = receiveItems(to, good), n = good.length - left.length; back(bad.concat(left.map(packItem)));
    if (n && to === g.player.a) g.hud?.toast(`${this.nameOf(giver)} te ha pasado ${n} ${n > 1 ? 'cargadores o cajas' : 'cargador o caja'}`);
    else if (n) { const q = g.squad.find((p) => p.a === to); if (q) g.later(0.4, () => q.a.alive && q.callout('¡Gracias, munición!')); }
  }
  onGive(m) {
    const g = this.g, a = g.player.a; if (m.to !== a.id || !a.inv) return; const items = m.items.map(unpackItem).filter(Boolean), left = receiveItems(a, items), n = items.length - left.length; if (a.alive) for (const it of left) g.loot.drop(a.x, a.y, it);
    g.hud?.invChanged?.(); g.hud?.toast(m.back ? 'No le cabía todo: lo que sobra vuelve contigo' : `${this.nameOf(this.byId.get(m.by))} te ha pasado ${n} ${n > 1 ? 'cargadores o cajas' : 'cargador o caja'}${left.length ? ' · el resto, al suelo' : ''}`);
  }
  // resumen del anfitrión distinto del nuestro dos veces seguidas (una sola puede ser un aviso en camino): estado entero
  onDigest(h) { if (sameDigest(h, digest(this.g, this))) { this.mis = 0; return; } if (++this.mis >= 2) { this.mis = -1; this.toHost({ t: 'sync' }); } }
  onMsg(L, m) {
    const g = this.g, H = this.isHost, from = H ? L.idx : 0, A = this.raw;
    const actor = (id) => this.byId.get(id);
    switch (m.t) {
      // cuánto lleva cargado cada uno: cada máquina dice lo suyo y el anfitrión lo reparte
      case 'carga': if (H) { const v = Math.max(0, Math.min(1, +m.p || 0)); this.cgs.set(from, v); this.reparte(); } else if (Array.isArray(m.L)) this.h.carga?.(m.L); return;
      case 'loaded': if (H) { this.cgs.set(from, 1); this.reparte(); this.loaded.add(from); if ((g.stream || g.running) && g.player) sendBig(L, fullState(g, this, L)); if (g.running) L.send({ t: 'go' }); /* ha tardado más que los demás: entra ahora */ this.h.loadedChanged(); } return;
      case 'go': if (!H) this.h.go(); return;
      case 'veh': if (!H) g.vehicles.apply(m); return;
      case 'vb': { if (H) return; const a = actor(m.a); const v = g.vehicles.get(m.v); if (a && a.alive && v) { if (a.trans) g.vehicles.cut(a); if (m.d <= 0 && a.veh !== v) { if (m.d === 0) g.vehicles.sit(v, m.s, a); } else g.vehicles.begin(a, m); } return; }
      case 'vp': { if (H) return; const a = actor(m.a); if (a) g.vehicles.beginPull(a, m); return; }
      case 'vreq': if (H) this.onVreq(L, m, from); return;
      case 'vhit': case 'vtip': case 'vram': case 'vprop': { if (!H) return; const V = g.vehicles, v = V.get(m.v), d = V.get(m.by ?? m.v)?.seats[0]; if (!v || !d || d.owner !== from) return;
        if (m.t === 'vhit') { V.damageHit(v, m.x, m.y, clamp(m.dv, 0, 40)); g.noise(m.x, m.y, clamp(12 + m.dv * 6, 12, 80), 'impact', d); } else if (m.t === 'vtip') { v.over = m.k > 0 ? 1 : -1; v.stopEngine(); V.tipped(v); } else if (m.t === 'vram') { const l = Math.hypot(m.jx, m.jy), k = l > 0 ? Math.min(1, 40000 * 3 / l) : 0; if (V.mine(v)) V.push(v, m.jx * k, m.jy * k, m.x, m.y); V.damageHit(v, m.x, m.y, l * k / v.def.mass); } else { const p = g.prop(m.k); if (p && Math.hypot(p.x - v.x, p.y - v.y) < v.rad + 3 && !g.brokenIds.has(m.k)) { g.breakProp(m.k); this.T.broadcast({ t: 'prop', k: m.k }); } } return; }
      case 'blunt': if (!H) { const me = g.player.a; if (me.alive) g.vehicles.hurt(me, m.part, m.dmg, me.veh, actor(m.s), m.c); if (m.c === 'atropello' && m.dmg > 8 && !me.veh) me.fallT = Math.max(me.fallT || 0, g.time + 1.6); } return;
      case 'spawn': if (!H) this.spawn(m); return;
      case 'war': if (!H) { g.warView = m.v; g.events.emit('war', m.v); } return;
      case 'opact': { const by = H && actor(m.by); if (!by || by.owner !== from) return; if (String(m.id).startsWith('mina')) g.mines.disarm(m.id, by); else if (String(m.id).startsWith('civ')) { const t = g.civil.act(+String(m.id).slice(3), by); if (t) L.send({ t: 'optoast', x: t }); } else if (g.field.some((q) => String(m.id).startsWith(q.pre))) { const t = g.field.find((q) => String(m.id).startsWith(q.pre)).act(String(m.id), by); if (t) L.send({ t: 'optoast', x: t }); } else if (g.mission) { const t = g.mission.act(String(m.id), by); if (t) L.send({ t: 'optoast', x: t }); } else if (g.front && g.front.ops) g.front.ops.act(m.id, by); return; }
      // morteros, granadas en vuelo, minas y peticiones de fuego
      case 'mort': if (!H) g.fires.apply(m); return;
      case 'trip': if (!H) g.trips.apply(m); return;
      case 'knock': if (!H) g.knock.apply(m.L); return;
      case 'kreq': { const by = H && actor(m.by), M = by && typeof m.k === 'string' && g.knock.find(m.k); if (M && by.owner === from && g.knock.can(by, M)) g.knock.righted(M, by); return; }
      case 'treq': { const by = H && actor(m.by); if (by && by.owner === from && by.human && by.alive && [m.x, m.y].every((v) => v === undefined || Number.isFinite(v))) g.trips.onReq(m, by); return; }
      case 'shell': if (!H) g.fires.fly(Object.assign({}, m.o)); return;
      case 'mecha': if (!H) g.demo.apply(m); return;
      case 'mine': if (!H) g.mines.apply(m.m); return;
      case 'clay': g.clays.onNet(m, from); return;
      case 'gas': if (!H) g.gas?.onNet(m); return;
      case 'dk': if (!H) g.dkit?.onNet(m); return;
      case 'raid': if (!H) { if (m.k === 'esc') { const a = g.player.a, s = g.floors && g.floors.E[m.i]; if (m.id === a.id && s) g.floors.climb(a, s, m.up); } else if (m.k === 'humo') g.fires.smoke(m.x, m.y, 0.1); else if (m.k === 'dark') g.events.emit('dark', 1); else if (m.k === 'ojo') g.cmd?.spot((m.L || []).slice(0, 12).filter((q) => Array.isArray(q) && q.every(Number.isFinite))); else if (m.k === 'shout') { const a = actor(m.id); if (a) g.audio?.speak?.('varan', 'police', a.x, a.y, a.id % 4, { loud: 1 }); } } return;
      case 'sil': if (!H) g.takedown.apply(m); return;
      case 'pris': if (!H) g.yields.apply(m); return;
      case 'evac': if (H) { const by = actor(m.by); if (by && by.owner === from && by.alive && Number.isFinite(m.x) && Number.isFinite(m.y)) { const t = g.evac.call(by, m.x, m.y); if (t) L.send({ t: 'optoast', x: t }); } } else g.evac.apply(m.s); return;
      case 'rad': if (!H) { g.audio?.radio(g.player.a.x, g.player.a.y); g.hud?.squadMsg(m.n || 'Mando', m.x); } return;
      case 'join': if (!H) g.allies.apply([m.id, m.n, m.r, m.i, m.un]); return;
      case 'licen': if (!H) g.allies.gone(m.id); return;
      case 'lead': { const by = H && actor(m.by); if (by && by.owner === from) { const t = g.lead.req(+m.id, by); if (t) L.send({ t: 'optoast', x: t }); } return; }
      case 'aliado': { const by = H && actor(m.by); if (by && by.owner === from && by.alive && (g.front || g.lib || m.k !== 'u')) { const t = g.allies.onReq(m, by); if (t) L.send({ t: 'optoast', x: t }); } return; }
      case 'k9': if (!H) g.k9.apply(m); return;
      case 'gota': if (!H) g.spoor.apply(m); return;
      case 'z': if (!H && g.zeus) g.zeus.apply(m); return;
      case 'zping': { const by = H && actor(m.by); if (by && by.owner === from && by.human && Number.isFinite(m.x) && Number.isFinite(m.y)) g.zeus.ping(by, m.x, m.y); return; }
      case 'dreq': { const by = H && actor(m.by); if (by && by.owner === from && by.human && by.alive) g.drag.onReq(by, m.o | 0); return; }
      case 'drag': if (!H && Array.isArray(m.L)) g.drag.apply(m.L); return;
      case 'mreq': { const by = H && actor(m.by); if (by && by.owner === from && by.human && by.alive && [m.x, m.y].every((v) => v === undefined || Number.isFinite(v))) g.fires.onReq(m, by); return; }
      case 'fuego': { const by = H && actor(m.by); if (by && by.owner === from && by.alive && Number.isFinite(m.x) && Number.isFinite(m.y)) { const t = g.fires.request(by, m.x, m.y, m.sh); if (t) L.send({ t: 'optoast', x: t }); } return; }
      case 'bag': if (H) { const by = actor(m.by); if (by && by.owner === from && m.inv && m.inv.s) by.bag = { inv: m.inv, H: m.H }; } return;
      case 'opsup': if (H && g.front && g.front.ops) { const by = actor(m.by); if (by && by.owner === from) L.send({ t: 'optoast', x: Number.isFinite(m.x) && Number.isFinite(m.y) ? g.front.ops.support(by, m.x, m.y) : g.front.ops.support(by) }); } return;
      case 'arr': if (H) { const by = actor(m.by); if (by && by.owner === from && g.arr) g.arr.skip(by); } else if (g.arr) g.arr.apply(m); return;
      case 'sky': if (!H && g.sky) g.sky.add(m.o, g.time); return;
      case 'lib': { const by = H && g.lib && actor(m.by); if (by && by.owner === from && by.human && m.o && typeof m.o.a === 'string') { const t = g.lib.req(by, m.o); if (t) L.send({ t: 'optoast', x: t }); } return; }
      case 'civpin': if (!H && Array.isArray(m.p)) (g.civil.pins = g.civil.pins || []).push(m.p); return;
      case 'optoast': if (!H) g.hud?.toast(m.x); return;
      case 'zz': { const a = !H && actor(m.id); if (!a) return; a.nz = !!m.z; if (!m.z) { a.nb = []; a.x = a.px = m.x; a.y = a.py = m.y; } return; }
      case 'fire': { const a = actor(m.o); if (!a || (H && a.owner !== from)) return; this.remoteFire(a, m); this.relay(m, L); return; }
      case 'xreq': if (H) this.hostProjectile(m, from); return;
      case 'xadd': if (!H) this.clientProjectile(m); return;
      case 'boom': if (!H) { this.g.explosives.remoteBoom(m, this.xmap.get(m.nid)); this.xmap.delete(m.nid); } return;
      case 'dud': if (!H) { const o = this.xmap.get(m.nid); if (o) g.explosives.remove(o); this.xmap.delete(m.nid); A.foley('weapondrop', m.x, m.y, 0.6); } return;
      case 'part': { const src = H ? L.idx : 0, st = this.parts[src] || (this.parts[src] = new Map()), w = joinPart(st, m); if (w) this.onMsg(L, w); return; }
      case 'door': { const d = g.doors.get(m.i); if (!d) { if (H) L.send({ t: 'door', i: m.i, open: false, kick: false, by: 0 }); else g.doors.restore(m.i, [m.open ? 1 : 0, m.locked ? 1 : 0, -1, m.sw ?? 1]); return; }
        if (H && (!this.reach(m.by, from, d.cx, d.cy, REACH + d.w) || (m.open && d.locked))) { L.send({ t: 'door', i: m.i, open: d.open, sw: d.swing, kick: false, by: 0, locked: d.locked }); return; } // no vale: que vuelva a como está
        g.doors.setState(d, m.open, m.sw, m.kick, H ? actor(m.by) : null); if (m.locked !== undefined) { d.locked = m.locked; g.doors.touch(d); } this.relay(m, L); return; }
      case 'kick': { if (!H) return; const d = g.doors.get(m.i), by = d && this.reach(m.by, from, d.cx, d.cy, REACH + d.w); if (!by || d.open) return; g.doors.toggle(d, by, !!m.k); return; }
      case 'lock': { if (H) return; const d = g.doors.get(m.i); if (!d) { g.doors.log.set(m.i, [0, 1, m.hp, 1]); return; } d.lockHP = m.hp; g.doors.touch(d); if (m.by === g.player.a.id) g.hud?.toast('La puerta aguanta'); else A.foley('kick', d.cx, d.cy, 1); return; }
      case 'hueco': if (!H && Array.isArray(m.b)) g.breach(+m.b[0], +m.b[1], Math.min(1.5, +m.b[2]), true); return;
      case 'glass': if (!H) g.breakGlassCell(m.ci, true); return;
      case 'prop': if (!H) g.breakProp(m.k); return;
      case 'box': if (!H) g.loot.receive(m); return;
      case 'loot': { if (!H) return; const by = actor(m.by); if (!by || by.owner !== from) return; (this.acks[from] || (this.acks[from] = {}))[m.box] = m.seq; const r = g.loot.apply(by, m, this.no[from] || (this.no[from] = new Set())); if (r.no.length || r.back.length) L.send({ t: 'lootno', box: m.box, no: r.no, back: r.back }); return; }
      case 'lootno': if (!H) g.loot.denied(m); return;
      case 'drop': { if (!H) return; const by = actor(m.by), it = unpackItem(m.it); if (!by || by.owner !== from || !it) return; const no = this.no[from]; if (no && no.has(it.uid)) return;
        const ok = Math.hypot(by.x - m.x, by.y - m.y) <= REACH; this.hold = new Set(); const b = g.loot.drop(ok ? m.x : by.x, ok ? m.y : by.y, it), Q = this.hold; this.hold = null; L.send({ t: 'bound', tid: m.tid, id: b.id }); for (const q of Q) this.sendBox(q); return; }
      case 'bound': if (!H) g.loot.bind(m.tid, m.id); return;
      case 'supply': if (H) this.onSupply(L, m, from); return;
      case 'give': if (!H) this.onGive(m); return;
      case 'dig': if (!H) this.onDigest(m.h); return;
      case 'sync': if (H && g.time - (L.syncT ?? -9) > 2) { L.syncT = g.time; sendBig(L, fullState(g, this, L)); } return;
      case 'state': if (!H) { this.syncs++; applyState(g, this, m); } return;
      case 'hfx': if (!H) this.hitFx(m); return;
      case 'hurt': if (!H) { const me = g.player.a; if (!me.alive) return; me.takeHit(m.part, m.dmg, m.E, m.dx, m.dy, actor(m.s), { pen: !!m.pen, prot: m.prot }); } return;
      case 'blast': if (!H) { const me = g.player.a; if (me.alive) me.blast(m.k, m.x, m.y, actor(m.o)); } return;
      case 'death': { const a = actor(m.id); if (!a || !a.alive) return; if (H && a.owner !== from) return; if (m.lh) a.lastHit = { part: m.lh[0], E: m.lh[1], dx: m.lh[2], dy: m.lh[3], pen: !!m.lh[4] }; a.health.cause = m.c || a.health.cause; a._netDie = true; a.die(m.ang, actor(m.k)); this.relay(m, L); return; }
      case 'say': { this.mute = true; try { const d = A.speak(m.lang, m.sit, m.x, m.y, m.spk, m.o || {}); if (m.name) { if (!d) g.audio?.radio(m.x, m.y); g.hud?.squadMsg(m.name, m.text); } } finally { this.mute = false; } this.relay(m, L); return; }
      case 'foley': { if (m.k === 'gren_pin') A.play('gren_pin', m.x, m.y, { gain: 0.7, wet: 0.2 }); else A.foley(m.k, m.x, m.y, m.gn); this.relay(m, L); return; }
      case 'hp': { const a = actor(m.id); if (!a || !a.remote) return; if (H && a.owner !== from) return; unpackHealth(a, m.h); a.netAm = m.am; a.netAmmo = m.w || null; this.relay(m, L); return; }
      case 'treat': { const a = actor(m.id); if (!a) return;
        if (H && a.owner > 0 && a.owner !== from) { this.link(a.owner)?.send(m); return; }
        if (a.remote) return; const msg = applyTreat(a, m.med, m.part), who = this.nameOf(actor(m.by));
        if (a === g.player.a && msg) g.hud?.toast(`${who}: ${msg}`); return; }
      case 'mark': if (H) { const by = actor(m.by); if (by) { if (g.time < (by.markCD || 0)) return; by.markCD = g.time + 0.8; } const a = m.id ? actor(m.id) : null; g.mark = { actor: a && a.alive ? a : null, x: m.x, y: m.y, t: g.time, seen: g.time }; this.h.markAck(actor(m.by), !!a); } return;
      case 'tac': g.hud?.field.got(m); this.relay(m, L); return;
      case 'order': if (H) { const by = actor(m.by); if (by && by.alive) this.h.order(String(m.type), +m.x || 0, +m.y || 0, by, { v: m.v ? +m.v : undefined, who: Array.isArray(m.who) ? m.who.slice(0, 10).map(Number) : undefined }); } return;
      case 'team': if (!H) this.applyTeam(m); return;
      case 'gone': if (!H) { const a = actor(m.id); if (a && !a.gone) { this.removeActor(a); if (!m.q) g.hud?.toast(`${this.nameOf(a)} se ha desconectado`); } } return;
      case 'end': if (!H) this.h.end(m.win, m.why, m.d); return;
    }
  }
  // ---------------------------------------------------------------- disparos
  localFire(a, d) { const P = !this.isHost && this.play[0]; this.send(Object.assign({ t: 'fire', o: a.id, vt: P && P.t !== null ? +P.t.toFixed(3) : undefined }, d)); }
  remoteFire(a, m) {
    const g = this.g, base = m.w === 'frag' ? FRAG_W : WEAPONS[m.w]; if (!base) return; const wb = ammoW(base, m.am);
    const lag = this.isHost && Number.isFinite(m.vt) ? clamp(this.clk - m.vt, 0, 0.45) : 0; for (const p of m.p) { g.ballistics.fire(a, wb, m.ox, m.oy, m.z, p[0], p[1], p[2]); if (lag > 0.02) g.ballistics.list[g.ballistics.list.length - 1].lag = lag; }
    g.fx.muzzle(m.mx, m.my, m.a, m.mf, m.sl, a); if (m.mf2) g.fx.muzzle(m.mx, m.my, m.a, m.mf2, 0, a);
    { const M = m.mt >= 0 && g.emp(m.mt); if (M) { if (m.w !== 'pkt') M.recoil = 1; if ((M.v || M.port) && this.isHost) { const q = M.list ? (m.w === 'pkt' ? M.coax : M.main) : M.gun; if (q.mag > 0) q.mag--; else if (q.mags.length) { q.mag = q.mags.pop() - 1; } if (M.v) M.v.gunT = (M.v.gunT || 0) + 1; if (M.v && M.v.gunT % 25 === 0) M.v.dirty = true; } } }
    if (!base.launcher && !base.rocket) g.fx.casing(m.ox, m.oy, m.a, m.w, (x, y, ...q) => g.audio?.casing(x, y, g.world.groundAt(x, y), ...q));
    g.audio?.gunshot(m.snd, m.mx, m.my, m.z, false, m.sl);
    if (this.isHost) g.noise(m.mx, m.my, m.sl ? loudOf({ id: m.w, w: base, sil: 1 }) : base.loud, 'shot', a);
    a.lastShot = g.time; a.litT = m.sl ? 0 : 0.15; a.shotQ = m.sl ? 1 : 0; a.gun.recoil = 1;
  }
  hitFx(m) {
    const g = this.g, a = this.byId.get(m.id); if (!a || !a.alive) return;
    if (m.prot === 'plate') { g.audio?.impact('plate', a.x, a.y, 1.2, false); g.fx.impact(a.x - m.dx * 0.2, a.y - m.dy * 0.2, 1.2, 'metal', 0x888888, -m.dx, -m.dy, false); }
    else if (m.prot === 'helmet') { g.audio?.impact('helmet', a.x, a.y, 1.7, false); g.fx.impact(a.x - m.dx * 0.15, a.y - m.dy * 0.15, 1.7, 'metal', 0x888888, -m.dx, -m.dy, true); }
    else { g.fx.blood(a.x, a.y, m.dx, m.dy, m.part === 'head' ? 1.3 : 1); g.audio?.impact('flesh', a.x, a.y, 1.2, false); }
    g.events.emit('flinch', a, Math.atan2(m.dy, m.dx), !m.prot); a.hitDirT = 1; a.lastHit = { part: m.part, E: 1000, dx: m.dx, dy: m.dy, pen: !m.prot };
    if (m.s && m.s === g.player.a.id) g.stats.hits++;
  }
  // el anfitrión hiere a un jugador remoto: efectos aquí, y el daño se aplica en su máquina (su chaleco, su sangre)
  remoteHit(a, part, dmg, E, dx, dy, shooter, res) {
    const L = this.link(a.owner); if (L) L.send({ t: 'hurt', part, dmg: +dmg.toFixed(2), E: Math.round(E), dx: +dx.toFixed(3), dy: +dy.toFixed(3), s: shooter ? shooter.id : 0, pen: res.pen ? 1 : 0, prot: res.prot });
  }
  remoteBlast(a, k, sx, sy, owner) { const L = this.link(a.owner); if (L) L.send({ t: 'blast', k: +k.toFixed(3), x: +sx.toFixed(2), y: +sy.toFixed(2), o: owner ? owner.id : 0 }); }
  sendTreat(target, med, part, by) { const m = { t: 'treat', id: target.id, med, part, by: by ? by.id : 0 }; if (this.isHost) this.link(target.owner)?.send(m); else this.toHost(m); }
  // ---------------------------------------------------------------- explosivos
  // invitado: su propia granada se ve al momento; el anfitrión crea la de verdad y le devuelve el número
  localProjectile(o) { o.vis = true; o.cid = ++this.cseq; this.xmap.set('c' + o.cid, o); this.toHost({ t: 'xreq', cid: o.cid, k: o.kind, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, fuse: o.fuse, am: o.am, o: o.owner.id }); }
  hostProjectile(m, from) {
    const g = this.g, owner = this.byId.get(m.o); if (!owner || owner.owner !== from) return;
    const o = g.explosives.add({ kind: m.k, x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz, fuse: m.fuse, owner, flown: 0, am: m.am }, { cid: m.cid, by: from });
    g.explosives.launchFx(o, true);
  }
  announceProjectile(o, extra) { o.nid = ++this.xseq; this.T.broadcast(Object.assign({ t: 'xadd', nid: o.nid, k: o.kind, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, fuse: o.fuse, am: o.am, o: o.owner ? o.owner.id : 0 }, extra || {})); }
  clientProjectile(m) {
    const g = this.g;
    if (m.by === this.me && m.cid && this.xmap.has('c' + m.cid)) { const o = this.xmap.get('c' + m.cid); this.xmap.delete('c' + m.cid); o.nid = m.nid; this.xmap.set(m.nid, o); return; }
    const o = g.explosives.add({ kind: m.k, x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz, fuse: m.fuse, owner: this.byId.get(m.o) || null, flown: 0, vis: true, nid: m.nid, am: m.am }, null, true);
    this.xmap.set(m.nid, o); g.explosives.launchFx(o, false);
  }
  // ---------------------------------------------------------------- equipo (invitados)
  applyTeam(m) {
    const g = this.g;
    g.lead.apply(m.ld); for (const d of m.mates) { const s = g.squad.find((q) => q.a.id === d.id); if (!s) continue; s.status = d.st; s.roe = d.roe; s.order = { type: d.o[0], x: d.o[1] ?? undefined, y: d.o[2] ?? undefined }; s.visible = !!d.v; s.tgt = d.tg ? this.byId.get(d.tg) || null : null; s.am = d.am; s.xp = d.x || 0; }
    if (m.mark) { const a = m.mark.id ? this.byId.get(m.mark.id) : null; g.mark = { actor: a && a.alive ? a : null, x: m.mark.x, y: m.mark.y, t: g.time, seen: g.time - m.mark.age, net: true }; } else if (g.mark && g.mark.net) g.mark = null;
  }
  nameOf(a) { if (!a) return 'Un compañero'; if (a === this.g.player.a) return 'Tú'; if (a.human) return this.roster[a.owner]?.name || 'Jugador'; const s = this.g.squad.find((q) => q.a === a); return s ? s.name : 'Un compañero'; }
  roleName(k) { return ROLES[this.roster[k].role]?.name || ''; }
  destroy() { try { this.T.destroy(); } catch (e) {} }
}
