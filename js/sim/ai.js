// Inteligencia artificial.
//
// Percepción: cada combatiente solo sabe lo que ve u oye. La vista exige línea de visión real a la
// cabeza o al tronco y acumula detección con un ritmo que cae con el cuadrado de la distancia y
// depende de la luz, la postura, el movimiento, el campo visual y la atención del observador (un
// guardia que fuma o charla se entera tarde). El oído se atenúa con los muros y da posiciones
// aproximadas; los avisos por radio llegan con retraso y con error. Nadie recibe la posición exacta
// de un enemigo que no ha visto.
//
// Milicia (rebeldes): células de 2–6 con un jefe que lleva radio. Defienden su sector y solo la
// célula más cercana acude como refuerzo; montan emboscadas desde dentro de los edificios y
// aguantan el fuego hasta tener al enemigo cerca; disparan y cambian de posición; disparan a ciegas
// por encima de la cobertura cuando están suprimidos; tiradores con SVD a distancia; se retiran
// cuando caen la mitad o el jefe; rescatan a sus heridos arrastrándolos a cubierto y los vendan.
//
// FriendlyAI (equipo Falcon) hereda la percepción y obedece las órdenes del jugador.
import { leak, deafNow } from '../world/room.js';
import { dustAt } from './storm.js';
import { shock, calmDown, cower, dash, worth, hiding, shaken } from './shaken.js';
import { ducks, ducked } from './duck.js';
import { tryHop, hopStep } from './hop.js';
import { vaultStep } from './vault.js';
import { canStand } from './actors.js';
import { sight, reach, eyes, zero, zeroK } from './ranges.js';
import { clamp, angDiff, srnd as rnd, S as RG, dist } from '../core/util.js';
import { lowAmmo, canSupply, supply, suits } from './items.js';
import { restless } from './gestures.js';
import { ROCK } from './explosives.js';
import { seatSpot, backSpot, talkSpots } from './spots.js';
import { crewSees, exposed } from './turret.js';
import { near, nearSeg } from './spatial.js';
import { ClearOp } from './clear.js';
import { cellThink, retreat, pincer } from './cell.js';
import { track, lost, reloading, topUp, giveGround } from './drill.js';
import { followPost, LEASH } from './post.js';
import { bare } from './bare.js';
import { stunned } from './stun.js';
import { CAN, RAIL, isPistol, goma } from './weapons.js';
import { carry } from './resupply.js';
import { medic, taken, fallen } from './medic.js';
import { give, canToss, lift, mine, claim, kneels } from './care.js';
import { gunName } from './emplacements.js';

const CALM = { idle: 1, patrol: 1, suspicious: 1, investigate: 1 };
// Dificultad (presión de la milicia):
//  · reacción: multiplica el tiempo que tardan en abrir fuego al ver a alguien (y al volver a verlo)
//  · tiradores: cuántos milicianos pueden estar disparando a la vez contra la misma persona (los demás esperan su turno);
//    equipo: cuántos a la vez contra todo el bando contrario
//  · pausa: multiplica el descanso entre ráfagas · oído: hasta qué distancia un disparo atrae a una célula tranquila
//    (más lejos, defiende su zona) · refuerzos: células de reacción que manda la radio en toda la partida y espera
//    mínima entre ellas · puntería: multiplica el error de puntería
// distancia máxima a la que la milicia dispara a un jugador: lo que alcanza a ver apuntando con la vista más abierta
// (en el territorio depende del arma y de si él puede contestar: fair())
const FAIR_MAX = 72, FAIR_TERR = 94;
// ruta para limpiar un edificio: puntos transitables bajo su techo, uno cada ~2,5 m, en el orden en que se recorren
// desde quien da la orden (siempre al más cercano de los que faltan). null si en el punto no hay edificio.
export function clearRoute(g, x, y, fx, fy) {
  const W = g.world, i0 = W.idx(x, y); if (i0 < 0) return null; const bid = W.bid[i0]; if (!bid || !W.bld[bid]) return null;
  const B = W.bld[bid]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of B.rects) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[2]); y1 = Math.max(y1, r[3]); }
  const cells = new Map();
  for (let yy = y0 + 0.125; yy < y1; yy += 0.25) for (let xx = x0 + 0.125; xx < x1; xx += 0.25) { const i = W.idx(xx, yy); if (i < 0 || W.bid[i] !== bid || !(W.hi[i] > W.lo[i])) continue; const n = W.navCell(xx, yy); if (!W.nav[n]) continue;
    const k = Math.floor(xx / 2.5) + ',' + Math.floor(yy / 2.5), c = (Math.floor(xx / 2.5) + 0.5) * 2.5, cy = (Math.floor(yy / 2.5) + 0.5) * 2.5, d = Math.hypot(xx - c, yy - cy), o = cells.get(k); if (!o || d < o.d) cells.set(k, { x: xx, y: yy, d }); }
  let pts = [...cells.values()]; if (!pts.length) return null; const out = []; let px = fx, py = fy;
  while (pts.length) { let bi = 0, bd = 1e9; pts.forEach((p, i) => { const d = Math.hypot(p.x - px, p.y - py); if (d < bd) { bd = d; bi = i; } }); const p = pts.splice(bi, 1)[0]; out.push([p.x, p.y]); px = p.x; py = p.y; }
  return { bid, pts: out };
}
export const DIFF = {
  recluta: { react: 1.6, shooters: 2, team: 3, pause: 2.0, hear: 16, qrf: 1, qrfGap: 120, aim: 1.7, supp: 1.4 },
  veterano: { react: 1.35, shooters: 3, team: 5, pause: 1.6, hear: 24, qrf: 2, qrfGap: 70, aim: 1.4, supp: 1.25 },
  elite: { react: 1.0, shooters: 6, team: 14, pause: 1.0, hear: 50, qrf: 2, qrfGap: 0, aim: 1.0, supp: 1.0 },
};
const D = (g) => DIFF[g.diff] || DIFF.veterano;
let pathBudget = 0; export const resetPathBudget = () => { pathBudget = 4; }; export const pathsLeft = () => pathBudget;
// un civil (bando 2) no es enemigo de nadie
// con el cañón contra algo no se puede tirar: un paso atrás y, si no hay sitio, a un lado
function unwall(ai, dt) { const a = ai.a; if (ai.path) return; ai.wlk = (ai.wlk || 0) + dt; if (ai.wlk < 0.5) return; ai.wlk = -0.6; const W = ai.g.world; for (const q of [Math.PI, 2.2, -2.2, 1.5, -1.5]) { const x = a.x + Math.cos(a.aim + q) * 0.75, y = a.y + Math.sin(a.aim + q) * 0.75, i = W.idx(x, y); if (i >= 0 && !W.block[i]) { ai.goto(x, y); return; } } }
const isEnemy = (a, b) => !!b && b.team !== undefined && a.team !== undefined && a.team !== b.team && a.team < 2 && b.team < 2;

// iluminación aparente de un objetivo (0..1.2)
export const litFor = (g, T) => litOf(g, T);
function litOf(g, T) {
  const dk = g.env && g.env.dark !== undefined ? g.env.dark : g.night ? 1 : 0, day = dk < 1 ? (T.indoor ? 0.55 : 0.72 + 0.28 * (T.sunlit ?? 1)) : 0; if (!dk) return day; // al amanecer y al anochecer, entre lo uno y lo otro
  const n = clamp(0.18 + (g.fires && g.fires.flares.length && !T.indoor ? g.fires.lit(T.x, T.y) * 0.95 : 0) + (T.flashlight || T._torchOn ? 0.95 : 0) + (T.litT > 0 ? 1 : 0) + (T.lampLight || 0) + (T.beamL || 0), 0, 1.2);
  return dk >= 1 ? n : day + (n - day) * dk;
}

// De noche y sin visor. A oscuras solo se distingue a alguien que está al lado; más lejos hace falta que algo lo ilumine (una farola, una bengala, unos
// faros o la linterna de cualquiera de ellos), que lleve la suya encendida o el fogonazo de su arma. Devuelve [hasta qué distancia, cuánta luz]
export function darkSee(ai, T, x = ai.a.x, y = ai.a.y) {
  const g = ai.g, a = ai.a, L = (g.fires && g.fires.flares.length && !T.indoor ? g.fires.lit(T.x, T.y) * 0.95 : 0) + (T.lampLight || 0) + (T.beamL || 0);
  // a oscuras: 11 m andando de pie, 17 si corre, unos 5 agachado y quieto. Quien lleva la linterna encendida o acaba de disparar tiene el ojo hecho a la luz
  let R = Math.max(4.5, 11 * (T.downed ? 0.5 : T.crouch ? 0.65 : 1) * (T.speed > 3 ? 1.5 : T.speed > 0.5 ? 1 : 0.75) * (a._torchOn || g.time - (a.lastShot ?? -99) < 4 ? 0.7 : 1)), l = 0.26;
  if (T.veh) R = Math.max(R, 16 + 16 * clamp(T.veh.speed / 8, 0, 1));
  if (L > 0.1) { R = Math.max(R, 12 + 60 * Math.min(1, L)); l = Math.max(l, Math.min(1.2, L)); }
  if (T.flashlight || T._torchOn) { const front = Math.abs(angDiff(Math.atan2(y - T.y, x - T.x), T.aim)) < 0.9; R = Math.max(R, front ? 82 : 42); l = Math.max(l, front ? 0.95 : 0.5); } // de cara deslumbra; por detrás solo se ve el haz
  if (T.litT > 0) { R = 82; l = Math.max(l, 1); }
  return [R, l];
}
// la linterna de la milicia: cuánto ilumina a T la que mejor le da de lleno. Alcanza 32 m y pierde fuerza hacia los bordes del haz
export function beamOn(g, T) {
  let b = 0; for (const h of g.hostiles) { const a = h.a; if (!a._torchOn || a.asleep || a.team === T.team) continue; const d = dist(a.x, a.y, T.x, T.y); if (d > 32) continue; const o = Math.abs(angDiff(Math.atan2(T.y - a.y, T.x - a.x), a.aim)); if (o > 0.42 && d > 1.5) continue; const l = (1.1 - d / 34) * (o < 0.16 ? 1 : 0.55); if (l > b && g.world.los(a.lx, a.ly, a.muzzleZ || 1.3, T.x, T.y, T.torsoZ)) b = l; } return b;
}
// ======================================================================================
// Célula: miembros, jefe, contacto, bajas, retirada y peticiones de refuerzo
export class Squad {
  constructor(g, name) { this.g = g; this.name = name; this.members = []; this.pending = []; this.roleN = 0; this.leader = null; this.engaged = false; this.ambush = false; this.losses = 0; this.withdrawn = false; this.contact = null; this.tick = 0; this.qrfFor = null; }
  get alive() { return this.members.filter((m) => m.a.alive); }
  // aviso a la célula: llega con retraso (voz o radio) y con error; nunca como «visto»
  share(from, know, delay = [0.7, 1.8]) {
    if (!know || !Number.isFinite(know.x)) return; const err = know.seen ? rnd(1.5, 4) : rnd(3, 7);
    for (const m of this.members) if (m !== from && m.a.alive && !m.a.downed) {
      const a = rnd(0, 6.283), e = rnd(0.3, 1) * err;
      this.pending.push({ m, know: { x: know.x + Math.cos(a) * e, y: know.y + Math.sin(a) * e, t: know.t, seen: false, conf: 0.45 }, t: this.g.time + rnd(delay[0], delay[1]), from });
    }
    this.contact = { x: know.x, y: know.y, t: know.t };
  }
  update(dt) {
    const t = this.g.time;
    for (let i = this.pending.length - 1; i >= 0; i--) { const p = this.pending[i]; if (t >= p.t) { this.pending.splice(i, 1); if (p.m.a.alive) p.m.receive(p.know, p.from); } }
    this.tick -= dt; if (this.tick > 0) return; this.tick = 0.5;
    if (!this.members.length || this.members[0].friendly) return;
    // retirada: la mitad de la célula caída, o el jefe muerto con la moral rota
    const al = this.alive, n = this.members.length, lead = this.leader;
    const moral = al.length ? al.reduce((s, m) => s + m.morale, 0) / al.length : 0;
    if (!this.withdrawn && this.engaged && al.length && (n - al.length >= Math.ceil(n / 2) || (lead && !lead.a.alive && moral < 0.62))) {
      this.withdrawn = true; const k = this.contact; if (!k) return;
      const shout = (lead && lead.a.alive && !lead.a.downed ? lead : null) || al.find((m) => !m.a.downed); if (shout) { shout.voiceT = 0; shout.say('retreat', 1); }
      if (retreat(this)) return; for (const m of al) if (!m.a.downed && !m.a.mount) m.withdraw(k);
    } else cellThink(this);
  }
}

// Mando de la milicia: decide qué célula acude como refuerzo a un contacto
export class Command {
  constructor(g) { this.g = g; this.active = 0; }
  requestQRF(cell, k) {
    const dd = D(this.g); if (this.active >= dd.qrf || cell.qrfAsked || this.g.time - (this.lastT ?? -999) < dd.qrfGap) return; cell.qrfAsked = true;
    const cands = [];
    for (const name in this.g.squads) { const c = this.g.squads[name]; if (c === cell || !c.members[0] || c.members[0].a.team !== cell.members[0].a.team || c.members[0].cmd || c.engaged || c.qrfFor || c.withdrawn) continue;
      const al = c.alive.filter((m) => !m.a.mount && !m.a.asleep && !m.a.downed && m.role !== 'gunner'); if (al.length < 2) continue;
      const cx = al.reduce((s, m) => s + m.home.x, 0) / al.length, cy = al.reduce((s, m) => s + m.home.y, 0) / al.length, d = dist(cx, cy, k.x, k.y);
      if (d < 85 && d > 15) cands.push({ c, d, al }); }
    cands.sort((p, q) => p.d - q.d); const pick = cands[0]; if (!pick) return;
    this.active++; this.lastT = this.g.time; pick.c.qrfFor = cell; const lead = pick.al[0], gather = dd.qrfGap ? rnd(8, 14) : 0; // se reúnen antes de salir
    this.g.later(0.9, () => { if (lead.a.alive) lead.g.audio?.speak('qaliri', 'radio', lead.a.x, lead.a.y, lead.a.id % 8); });
    pick.al.forEach((m, i) => this.g.later(gather + 1.5 + i * rnd(0.4, 0.9), () => m.a.alive && m.reinforce(k, i)));
  }
}

// siguiente tratamiento que necesita un herido, con el objeto disponible en el inventario
// o.down: está caído, y hay que curar también lo que le impide levantarse (pecho, piernas). o.field: lo cura un médico, que sin material aún puede
// estabilizarle a mano, más despacio
const FIELD = { def: { med: 'field', time: 9 } };
export function treatPlan(H, inv, o = {}) {
  const meds = inv ? inv.meds() : {}, has = (m) => meds[m] && meds[m].n > 0, item = (m) => meds[m].items[0];
  const order = [];
  for (const b of H.bleeds.slice().sort((p, q) => q.rate - p.rate)) {
    const limb = /arm|leg/.test(b.part);
    if (b.heavy) { if (limb && has('tourniquet')) order.push(['tourniquet', b.part]); else if (has('hemostatic')) order.push(['hemostatic', b.part]); else if (has('bandage')) order.push(['bandage', b.part]); }
    else { if (has('bandage')) order.push(['bandage', b.part]); else if (has('ifak')) order.push(['ifak', b.part]); else if (has('hemostatic')) order.push(['hemostatic', b.part]); }
  }
  // el pecho hundido tumba y mata al siguiente impacto: va justo detrás de las hemorragias
  if (H.p.thorax < (o.down ? 34 : 40) && has('ifak')) order.push(['ifak', 'thorax']);
  if (H.blood < 3900 && has('plasma')) order.push(['plasma', 'thorax']);
  for (const p of ['legL', 'legR', 'armL', 'armR']) if (H.destroyed(p) && has('surgical')) order.push(['surgical', p]);
  for (const p of H.frac) if (has('splint')) order.push(['splint', p]);
  if (o.down && H.legFactor() <= 0.68 && has('ifak')) for (const p of ['legL', 'legR'].sort((a, b) => H.p[a] / H.max[a] - H.p[b] / H.max[b])) order.push(['ifak', p]);
  if (H.pain > 0.5 && H.painkT <= 0 && has('painkiller')) order.push(['painkiller', 'head']);
  for (const [m, part] of order) if (H.canTreat(m, part).ok) return { med: m, part, item: item(m) };
  if (o.down && o.field && !canStand(H)) return { med: 'field', part: H.p.thorax <= 26 ? 'thorax' : H.legFactor() <= 0.68 ? (H.p.legL / H.max.legL < H.p.legR / H.max.legR ? 'legL' : 'legR') : 'thorax', item: FIELD };
  return null;
}

export class AI {
  constructor(game, actor, sp, squad) {
    this.g = game; this.a = actor; this.sp = sp; this.squad = squad; squad.members.push(this);
    this.role = sp.role || (sp.wpn === 'pkm' ? 'gunner' : sp.wpn === 'svd' ? 'dm' : 'rifle');
    this.heavyW = /^(pkm|rpk|m249)$/.test(sp.wpn || (actor.guns[0] && actor.guns[0].id)); if (this.role === 'leader') squad.leader = this;
    this.state = sp.st === 'patrol' ? 'patrol' : 'idle'; this.prevCalm = this.state;
    this.home = { x: actor.x, y: actor.y, dir: sp.dir }; this.route = sp.route; this.ri = 1;
    this.det = 0; this.dets = new Map(); this.tgt = null; this.know = null; this.stim = null; this.path = null; this.pi = 0; this.waitT = rnd(0, 2); this.lookAng = sp.dir; this.lookT = rnd(1, 4);
    this.skill = this.role === 'dm' ? rnd(1.15, 1.35) : this.role === 'leader' ? rnd(0.95, 1.1) : rnd(0.6, 0.95);
    this.aimErr = 0.3; this.burst = 0; this.burstCD = 0; this.reactT = 0; this.morale = this.role === 'leader' ? 1.2 : rnd(0.85, 1.05); this.stateT = 0; this.thinkT = rnd(0, 0.15);
    this.mg = !!sp.mg; this.voiceT = rnd(0, 2); this.visible = false; this.lastSeen = -99; this.stuckT = 0; this.cRole = 'hold'; this.coverLow = false; this.peek = 0; this.fled = false;
    this.nightEyes = 1; this.goMount = null; this.posBursts = 0; this.posLimit = RG.int(1, 3); this.blindT = 0; this.actT = rnd(2, 12); this.defend = null; this.assist = null;
    actor.ai = this; actor.aim = sp.dir; actor.crouch = !!sp.crouch;
    actor.onHit = (res, shooter) => this.onHit(res, shooter);
    actor.onNearMiss = (b, d) => this.onNearMiss(b, d);
  }
  get P() { return this.tgt || this.g.player.a; }
  // sospechoso de una operación: ni se venda ni atiende a los suyos; aguanta hasta que no puede más
  get crim() { return !!(this.g.case && this.a.sp && this.a.sp.crim); }
  enemies() { const a = this.a, X = this.g.index; return X ? X.foes[a.team] : this.g.actors.filter((o) => o.alive && isEnemy(a, o)); }
  set(st) { if (this.state === st) return; if (CALM[this.state] && !CALM[st]) { this.prevCalm = this.prevCalm || 'idle'; this.stopActivity(); } this.state = st; this.stateT = 0; this.path = null; }
  stopActivity() { this.nook = null; const A = this.a.act; if (A && (A.type === 'smoke' || A.type === 'chat' || A.type === 'radio' || A.soft)) this.a.act = null; }
  // voz (qaliri): cada miliciano tiene su timbre; los gritos se oyen lejos y delatan su posición
  say(kind, p = 1) { if (this.voiceT > 0 || RG.next() > p || !this.a.alive) return 0; const d = this.g.audio?.speak('qaliri', kind, this.a.x, this.a.y, this.a.id % 8) || 1.2; this.voiceT = d + rnd(1.2, 3.2);
    const L = { s: 26, n: 10, w: 2.5, p: 14, r: 8 }[{ go_left: 's', go_right: 's', go_in: 's', go_back: 's', covering: 's', flank_set: 's', rpg_out: 's', spot: 's', alarm: 's', underfire: 's', attack: 's', reload: 's', grenade_out: 's', grenade_in: 's', man_down: 's', retreat: 's', flee: 's', flank: 's', cover: 's', mount: 's', rescue: 's', command: 's', ambush_go: 's', taunt: 's', ambush_wait: 'w', pain: 'p', downed: 'p', radio: 'r' }[kind] || 'n'];
    this.g.noise(this.a.x, this.a.y, L, 'voice', this.a); return d; }
  // atención del observador según lo que esté haciendo
  attention() {
    const st = this.state, A = this.a.act;
    if (A && (A.type === 'smoke' || A.type === 'chat')) return 0.4;
    if (A && (A.type === 'bandage' || A.type === 'aid')) return 0.5;
    return st === 'idle' ? 0.7 : st === 'patrol' ? 0.85 : st === 'suspicious' || st === 'investigate' ? 1.3 : st === 'combat' || st === 'reposition' ? 2.4 : 1.6;
  }
  // ------------------------------------------------ percepción de todos los enemigos
  perceive(dt) {
    const a = this.a, g = this.g, W = g.world;
    const saw = this.visible; this.visible = false; let best = null, bestD = 1e9, glimpse = null, maxDet = 0;
    const att = this.attention(), ez = a.mount ? a.mount.z + 0.35 : a.eyeZ, pv = a.pv && a.veh, ex = pv || a.leanS ? a.lx : a.x, ey = pv || a.leanS ? a.ly : a.y, night = g.env && g.env.dark !== undefined ? g.env.dark : g.night ? 1 : 0, cab = !!(a.veh && a.veh.def.body.ifv && !a.trans);
    for (const T of this.enemies()) {
      if (!T.alive || T.captive || T.hostage || T.ghost || (T.k9 && T.downed) || (this.friendly && T.downed && g.time - T.lastShot > 3) || (this.friendly && T.vip && !(g.time - T.lastShot < 1.2))) continue; /* a quien se busca vivo solo se le tira si dispara */ // caído en este mismo paso, o un rehén
      if (g.floors && !g.floors.sees(a, T)) continue; let det = this.dets.get(T) || 0;
      const d = dist(a.x, a.y, T.x, T.y), dk = night > 0 && a.team === 1 && !a.nvg ? darkSee(this, T, ex, ey) : null, lit = dk ? clamp(litOf(g, T) * (1 - night) + dk[1] * night, 0, 1.3) : clamp(litOf(g, T) * (night ? 1 + (this.nightEyes - 1) * night : 1), 0, 1.3), rn = dk ? dk[0] : 12 + 70 * clamp(lit - 0.15, 0, 1), rd = night < 1 ? eyes(this, T) : 0;
      const maxR = (night >= 1 ? rn : rd + (rn - rd) * night) * (1 - 0.74 * (g.storm && g.storm.S ? Math.max(dustAt(g, a.x, a.y), dustAt(g, T.x, T.y)) : g.dust || 0));
      let seenNow = false;
      if (d <= maxR) {
        const off = Math.abs(angDiff(Math.atan2(T.y - a.y, T.x - a.x), a.aim));
        // campo visual: centro nítido, periferia que solo capta movimiento, nada a la espalda
        const moving = T.speed > 0.5, fov = d < 1.8 ? 1 : off < 0.6 ? 1 : off < 1.15 ? 0.45 : off < 1.75 ? (moving ? 0.15 : 0.03) : 0;
        const fv = cab ? crewSees(a, T.x, T.y, d, T.height) : fov; // tras el blindaje, lo que dejen ver escotillas y periscopios
        if (fv > 0 && (cab || fov > 0)) {
          // quien se asoma solo enseña la cabeza y un hombro por el lado: se mira a su posición asomada
          const head = W.los(ex, ey, ez, T.lx, T.ly, T.height - 0.12), torso = Math.abs(T.lean || 0) > 0.4 ? false : W.los(ex, ey, ez, T.x, T.y, T.torsoZ);
          if ((head || torso) && T.k9 && a.team === 1 && g.k9.decoy.stray(T) && g.k9.decoy.seen(this, T, d, lit, dt)) { this.dets.delete(T); continue; } // para él, un perro cualquiera
          if (head || torso) {
            seenNow = true;
            const expo = head && torso ? 1 : 0.45; // solo asoma la cabeza o solo el tronco
            const motion = T.speed > 3 ? 1.8 : moving ? 1 : 0.5 + 0.5 * clamp((13 - d) / 8, 0, 1), stance = T.k9 ? 0.28 : T.downed ? 0.4 : T.crouch ? 0.6 : 1;
            const fire = g.time - T.lastShot < 1.0 ? (T.shotQ ? 1.8 : 4) : 1, conceal = W.solidAt(W.idx(T.x, T.y), 0.6) === 13 ? 0.45 : 1;
            // ritmo base: ~0,4 s a 10 m, ~1,2 s a 30 m, ~4 s a 60 m, ~10 s a 100 m (de pie, andando, a plena luz, mirando)
            const rate = (3.3 / (1 + (d / (cab ? 32 : a.mount || this.role === 'dm' || this.role === 'dmr' ? 28 : 18)) ** 2)) * fv * expo * lit * motion * stance * conceal * att * fire;
            det = Math.min(1.35, det + rate * dt);
            // el equipo prioriza el objetivo marcado por el jugador (cuenta como si estuviera más cerca)
            const dm = this.friendly && g.mark && g.mark.actor === T ? d * 0.25 : T.k9 ? d * 2.5 : d;
            if (det >= 1 && dm < bestD) { best = T; bestD = dm; }
            else if (det > 0.3 && det > maxDet) { glimpse = T; maxDet = det; }
          }
        }
      }
      if (!seenNow) det = Math.max(0, det - dt * (dk && dk[1] < 0.4 ? 0.45 * night : 0) - dt * (this.state === 'combat' ? 0.08 : 0.25)); // a oscuras se le pierde enseguida
      if (det > 0) this.dets.set(T, det); else this.dets.delete(T);
    }
    for (const T of this.dets.keys()) if (!T.alive) this.dets.delete(T);
    this.det = best ? 1 : maxDet;
    if (best) { this.visible = true; this.tgt = best; this.spot(best); return; }
    if (saw && !this.friendly && a.team === 1) lost(this); if (this.tgt && !this.tgt.alive) this.tgt = null;
    if (glimpse && CALM[this.state] && this.state !== 'investigate') {
      // algo se ha movido ahí: no sabe qué es ni dónde exactamente
      const e = rnd(0.5, 2.5), an = rnd(0, 6.283); this.stim = { x: glimpse.x + Math.cos(an) * e, y: glimpse.y + Math.sin(an) * e, t: g.time, type: 'glimpse' };
      this.set('suspicious'); this.say('suspicious', 0.6); if (this.role === 'leader') this.a.gesture('shold');
    }
  }
  spot(T) {
    const first = !this.know || !this.know.seen || this.g.time - this.know.t > 6, gap = this.g.time - (this.lastSeen ?? -99);
    // a bocajarro se dispara por instinto; de lejos hay que identificar y encarar
    const dT = dist(this.a.x, this.a.y, T.x, T.y), near = this.friendly ? 1 : clamp(0.42 + dT / 60, 0.42, 1), rk = (this.friendly ? 0.7 : D(this.g).react) * near;
    this.know = { x: T.x, y: T.y, vx: T.vx, vy: T.vy, t: this.g.time, seen: true, conf: 1, who: T }; this.lastSeen = this.g.time;
    // volver a ver a alguien que se había cubierto: hay que encontrarle y encarar el arma de nuevo
    if (gap > 1.2 && (this.state === 'combat' || this.state === 'reposition')) this.reactT = Math.max(this.reactT, rnd(0.35, 0.75) * rk + dT / 120);
    if (this.state !== 'combat' && this.state !== 'reposition' && this.state !== 'flee' && this.state !== 'wounded' && this.state !== 'assist' && this.state !== 'withdraw') {
      // sorpresa: más lenta cuanto más tranquilo y más lejos (identificar a alguien a 80 m cuesta)
      this.reactT = ((this.friendly ? 0.5 : CALM[this.state] ? 0.75 : 0.35) * (1.5 - this.skill * 0.5) + rnd(0, 0.45)) * rk + dT / 90;
      if (!this.friendly && !this.squad.engaged && CALM[this.state] && (T.speed ?? 0) < 2.2) this.reactT += (T.crouch ? 0.8 : 0.5) * (T.litT > 0 ? 0.6 : 1) * clamp((dT - 6) / 24, 0, 1);
      this.enterCombat(); if (!(this.squad.ambush && !this.squad.engaged)) this.say('spot', 0.9); else this.say('ambush_wait', 0.5);
    }
    if (first) { this.squad.share(this, this.know); this.callQRF(); } if (!this.friendly && this.a.team === 1) track(this, T);
  }
  callQRF() { const sq = this.squad, lead = sq.leader && sq.leader.a.alive ? sq.leader : this; if (sq.engaged || this.state === 'combat') { this.g.later(rnd(1.5, 3.5), () => { if (lead.a.alive && this.g.command) { if (!lead.rind) lead.a.startAct?.('radio', 2.2); lead.voiceT = 0; lead.say('radio', 1); this.g.command.requestQRF(sq, this.know || sq.contact); } }); } }
  enterCombat() {
    if (this.state === 'wounded') return; this.set('combat'); const sq = this.squad;
    this.cRole = this.role === 'gunner' || this.heavyW || this.a.mount ? 'base' : this.role === 'dm' ? 'dm' : this.role === 'leader' ? 'lead' : (sq.roleN++ % 3 === 1 ? 'flank' : 'hold');
    this.burstCD = 0.2; this.repoT = rnd(2, 5); this.posBursts = 0;
  }
  receive(know, from) {
    if (!this.a.alive || this.a.downed) return;
    if (!this.know || this.know.t < know.t - 0.5 || !this.know.seen) this.know = know;
    if (CALM[this.state]) { this.set('alert'); this.alertGoal = know; this.prepareAmbush(); }
  }
  // célula alertada sin contacto: si está dentro de edificios, prepara una emboscada (fuego retenido)
  prepareAmbush() { const sq = this.squad; if (sq.engaged || sq.ambush) return; const al = sq.alive; if (al.filter((m) => m.a.indoor).length >= Math.max(1, al.length / 2)) { sq.ambush = true; sq.ambushT = this.g.time; } }
  hear(x, y, r, type, src, b) {
    const a = this.a, g = this.g; if (!a.alive || a.downed) return;
    const d = dist(a.x, a.y, x, y); if (d > r) return;
    // recién ensordecido por un tiro en un cuarto, los ruidos flojos no se oyen
    if (a.deaf && type !== 'shot' && type !== 'impact') { r *= 1 - 0.85 * deafNow(a, g.time); if (d > r) return; }
    if (type === 'shot' && this.state === 'combat' && this.know && this.know.seen && g.time - this.know.t < 1.5) return; // ya sabe dónde está el enemigo
    // en una ráfaga, el que dispara y el que oye no se mueven: el muro de por medio es el mismo
    let H = this.trC; if (!H || g.time > H.t || Math.abs(H.x - x) + Math.abs(H.y - y) > 0.6 || Math.abs(H.u - a.x) + Math.abs(H.v - a.y) > 0.6) H = this.trC = { x, y, u: a.x, v: a.y, t: g.time + 0.8, tr: g.world.transmission(x, y, a.x, a.y).tr }; const tr = H.tr, eff = r * (0.22 + 0.78 * Math.sqrt(tr)), foe = isEnemy(a, src), muffled = tr < 0.5; let gap = null;
    // lo que no llega por la pared puede llegar por la puerta. Y entonces parece venir de la puerta: es ahí donde va a mirar
    if (muffled && foe && type !== 'engine' && type !== 'impact' && d < 45 && !(this.know && this.know.seen && g.time - this.know.t < 3)) { const q = leak(g.world, x, y).to(a.x, a.y); if (q && q.len < r * 0.95 && q.len < d * 4 + 6 && (q.len < d * 2 + 3 || d > eff)) gap = q; }
    if (d > eff && !gap) return; if (src && src.k9 && a.team === 1 && g.k9.decoy.heard(this, src, x, y, type)) return; // un perro del pueblo
    if (type === 'engine') { if (!foe) return; // un motor enemigo: se sabe por dónde viene; de lejos, se le espera
      const e = d * (muffled ? 0.35 : 0.2), an = rnd(0, 6.283), k = { x: x + Math.cos(an) * e, y: y + Math.sin(an) * e, t: g.time, seen: false, conf: 0.35 }; if (!this.know || (!this.know.seen && g.time - this.know.t > 2) || g.time - this.know.t > 8) this.know = k; if (!CALM[this.state]) return;
      this.set('alert'); if (d > 45 || a.mount || a.veh) { this.defend = k; this.alertGoal = null; this.alertT = rnd(30, 60); } else { this.alertGoal = k; this.defend = null; } this.say('alarm', 0.5); this.prepareAmbush(); return; }
    if (type === 'shot') {
      // un disparo da una dirección y una distancia aproximadas, peor si llega a través de muros
      const err = gap ? 1 : d * (muffled ? 0.3 : 0.14), an = rnd(0, 6.283), e = rnd(0, err);
      const k = { x: (gap || { x }).x + Math.cos(an) * e, y: (gap || { y }).y + Math.sin(an) * e, t: g.time, seen: false, conf: 0.4 };
      if (!foe) { if (CALM[this.state] && src !== a) { this.set('alert'); this.alertGoal = { x: src ? src.x : x, y: src ? src.y : y }; this.prepareAmbush(); } return; }
      if (!this.know || (!this.know.seen && this.know.t < g.time - 1.5) || g.time - this.know.t > 8) this.know = k;
      if (CALM[this.state] || this.state === 'alert') {
        if (d > D(g).hear && this.state !== 'alert') { this.set('alert'); this.defend = k; this.alertGoal = null; this.alertT = rnd(40, 70); }
        else if (CALM[this.state]) { this.set('alert'); this.alertGoal = k; this.defend = null; this.say('alarm', 0.6); }
        this.prepareAmbush();
      }
    } else if (type === 'impact' && foe && d < 5) {
      // impacto cercano: sabe de qué lado viene, no desde dónde exactamente
      let k;
      if (b) { const back = rnd(8, 40), e = back * 0.35, an = rnd(0, 6.283); k = { x: x - b.dx * back + Math.cos(an) * e, y: y - b.dy * back + Math.sin(an) * e, t: g.time, seen: false, conf: 0.3 }; }
      else k = { x, y, t: g.time, seen: false, conf: 0.2 };
      if (!this.know || !this.know.seen || g.time - this.know.t > 4) this.know = k;
      a.supp = Math.min(1, a.supp + 0.15);
      if (this.state !== 'combat' && this.state !== 'assist' && this.state !== 'withdraw') { this.enterCombat(); this.say('spot', 0.7); this.squad.engaged = true; }
    } else if (type === 'voice' && src && src !== a && CALM[this.state]) { if (!foe) { this.set('alert'); this.alertGoal = { x: src.x, y: src.y }; } else { this.stim = { x: gap ? gap.x : x, y: gap ? gap.y : y, t: g.time, type }; this.set('suspicious'); } }
    else if ((type === 'step' || type === 'door' || type === 'glass' || type === 'impact') && CALM[this.state] && (foe || !src)) {
      const e = gap ? 0.4 : muffled ? rnd(1, 4) : rnd(0, 1.5), an = rnd(0, 6.283);
      this.stim = { x: (gap || { x }).x + Math.cos(an) * e, y: (gap || { y }).y + Math.sin(an) * e, t: g.time, type }; if (this.state !== 'investigate') this.set('suspicious');
    }
  }
  onNearMiss(b, d) {
    if (!isEnemy(this.a, b.owner)) return; const S = b.owner, a = this.a;
    const truth = dist(a.x, a.y, S.x, S.y), guess = truth * rnd(0.6, 1.4), e = guess * 0.25, an = rnd(0, 6.283);
    if (!this.know || !this.know.seen || this.g.time - this.know.t > 3) this.know = { x: a.x - b.dx * guess + Math.cos(an) * e, y: a.y - b.dy * guess + Math.sin(an) * e, t: this.g.time, seen: false, conf: 0.4 };
    this.squad.engaged = true;
    if (this.state !== 'combat' && this.state !== 'reposition' && this.state !== 'wounded' && this.state !== 'flee' && this.state !== 'assist' && this.state !== 'withdraw') { this.enterCombat(); this.say('alert', 0.6); }
    if (d < 2 && !this.coverLow && !a.mount) this.repoT = Math.min(this.repoT || 9, 0.6); this.morale -= 0.025;
  }
  onHit(res, shooter) {
    if (!this.a.alive) return; this.morale -= res.pen ? 0.3 : 0.12; this.voiceT = Math.min(this.voiceT, 0); this.say(res.pen ? 'pain' : 'underfire', 0.85); this.squad.engaged = true;
    if (shooter && isEnemy(this.a, shooter) && (!this.know || !this.know.seen)) { const d = dist(this.a.x, this.a.y, shooter.x, shooter.y), e = Math.max(1.5, d * 0.18), an = rnd(0, 6.283); this.know = { x: shooter.x + Math.cos(an) * e, y: shooter.y + Math.sin(an) * e, t: this.g.time, seen: false, conf: 0.6 }; }
    if (this.state === 'assist') this.endAssist();
    if (this.state !== 'wounded' && this.state !== 'flee' && this.state !== 'withdraw') { if (this.state !== 'combat') this.enterCombat(); this.repoT = Math.min(this.repoT || 9, 0.8); }
    this.aimErr += 0.15; shock(this, res); if (!this.friendly && this.a.team === 1) this.g.later(rnd(0.1, 0.35), () => giveGround(this, 'hit'));
  }
  // granada viva cerca: buscar cobertura lejos de ella
  // sirve un mortero de la milicia mientras no tenga al enemigo encima
  tubeThink(t) {
    const a = this.a, F = this.g.fires, M = this.tube; if (M.dead || M.over || a.downed || this.state === 'wounded' || this.state === 'flee' || this.state === 'withdraw') { if (a.mort) F.leave(a); this.tube = M.dead || M.over ? null : M; return false; } if (this.visible && this.tgt && dist(a.x, a.y, this.tgt.x, this.tgt.y) < 42) { if (a.mort) F.leave(a); this.tubeN = t + 12; return false; } if (a.mort) return true; if (t < (this.tubeN || 0) || a.busy) return false; if (a.act) a.act = null;
    const [sx, sy] = M.seat; if (dist(a.x, a.y, sx, sy) < 1.1) { this.path = null; if (!F.take(a, M)) this.tubeN = t + 5; return true; } if (!this.path) { if (!this.goto(sx, sy)) this.tubeN = t + 6; } return true;
  }
  // ---- bajo fuego de mortero. Ha caído una cerca y vendrán más: deja lo que hace, sale corriendo de la zona y se mete bajo techo o tras
  // algo sólido, separado de los demás. Si ya está a cubierto se queda agachado; si le caen encima, cambia de sitio. air: aún está cayendo
  shelled(x, y, air) {
    const a = this.a, t = this.g.time; if (this.friendly || !a.alive || a.downed || a.captive || a.veh || a.trans || this.state === 'wounded') return; const d = dist(a.x, a.y, x, y); let B = this.brg;
    if (!B) B = this.brg = { x, y, n: 0, at: t + rnd(0.2, 0.9), go: 1, in: 0 }; if (!air) { B.n++; const k = 1 / Math.min(B.n, 4); B.x += (x - B.x) * k; B.y += (y - B.y) * k; B.end = t + rnd(17, 27); this.morale -= 0.05 * clamp(1 - d / 40, 0, 1); a.supp = Math.min(1, a.supp + 0.5 * clamp(1 - d / 30, 0, 1)); } else B.end = Math.max(B.end || 0, t + 6);
    if (B.in && d < (B.roof ? 5 : 15)) { B.go = 1; B.at = t + rnd(0.1, 0.5); }
  }
  shelter(B) {
    const a = this.a, W = this.g.world, L = []; for (let k = 0; k < 46; k++) {
      const an = rnd(0, 6.283), r = rnd(3, 36), n = W.nearestNav(a.x + Math.cos(an) * r, a.y + Math.sin(an) * r, 3); if (n < 0) continue; const [x, y] = W.navXY(n), d0 = dist(a.x, a.y, x, y), dB = dist(B.x, B.y, x, y), roof = W.indoor(x, y); if (!roof && dB < 15) continue;
      let s = Math.min(dB, 42) * 0.13 + (roof ? 5 : 0) - d0 * 0.11; for (const m of this.squad.members) if (m !== this && m.a.alive) { const q = m.brg && m.brg.to || [m.a.x, m.a.y]; if (dist(q[0], q[1], x, y) < 2.6) s -= 2.2; } if (this.know && this.know.seen && dist(this.know.x, this.know.y, x, y) < 14) s -= 4; L.push([s, x, y, roof]); }
    L.sort((p, q) => q[0] - p[0]); for (const q of L.slice(0, 8)) if (!W.los(B.x, B.y, 0.6, q[1], q[2], 0.6)) q[0] += 2.6; L.sort((p, q) => q[0] - p[0]); return L.slice(0, 3);
  }
  barrage(t) {
    const B = this.brg, a = this.a; if (!B) return false; if (a.downed || a.veh || a.trans || this.state === 'wounded') { this.brg = null; return false; }
    // con el enemigo encima, la prioridad es él
    if (this.visible && this.tgt && B.in && dist(a.x, a.y, this.tgt.x, this.tgt.y) < 26) { this.brg = null; this.set('combat'); return false; }
    if (B.end && t > B.end) { this.brg = null; this.path = null; if (this.know && t - this.know.t < 40) { this.set('combat'); this.repoT = rnd(1, 4); } else { this.set('alert'); this.alertT = rnd(20, 35); this.stateT = 1; this.defend = null; this.alertGoal = null; } return false; }
    if (t < B.at) return false;
    if (B.go) { B.go = B.in = 0; if (this.state === 'assist') this.endAssist(); if (a.mort) this.g.fires.leave(a); if (a.mount) a.mount.dismount(); this.goMount = null; this.mg = false; if (a.act && a.act.type !== 'reload') a.act = null; this.rpgShot = null; this.push = null; this.set('flee'); if (B.n < 2) { this.voiceT = 0; this.say('grenade_in', 0.7); }
      for (const q of this.shelter(B)) if (this.goto(q[1], q[2])) { B.to = [q[1], q[2]]; B.roof = q[3]; return true; } B.roof = this.g.world.indoor(a.x, a.y); B.in = 1; return true; }
    if (!this.path && this.state === 'flee') { B.in = 1; this.coverLow = true; } else if (this.state !== 'flee') { this.state = 'flee'; this.stateT = 0; } return true;
  }
  grenadeAlert(o) {
    const a = this.a; if (!a.alive || a.downed || a.mount || a.busy) return;
    const c = this.findCover({ x: o.x, y: o.y }, 'flee', 9); if (!c) return;
    this.evadeT = this.g.time + 3.5; this.goto(c.x, c.y); if (!this.friendly) { this.state = 'reposition'; this.stateT = 0; this.voiceT = 0; this.say('grenade_in', 1); } else this.callout('¡Granada!', 'grenade_in');
  }
  // ¿lanzar una granada de mano al punto conocido? (enemigo a cubierto a 7–25 m, sin aliados cerca del punto)
  wantGrenade(k, since) {
    const a = this.a, g = this.g; if (!k || a.grenadeCount <= 0 || a.busy || a.mount || a.downed || g.time - (this.grenT || -99) < 18) return false;
    const d = dist(a.x, a.y, k.x, k.y); if (d < 7 || d > 25 || since < 1.5 || this.visible) return false;
    if (!g.world.los(a.x, a.y, 2.0, k.x, k.y, 1.1)) return false; // el arco tiene que poder pasar (ventana, puerta, por encima de un muro bajo)
    for (const o of g.actors) if (o.alive && !isEnemy(a, o) && dist(o.x, o.y, k.x, k.y) < 7) return false;
    const e = 1.2, an = rnd(0, 6.283), X = k.x + Math.cos(an) * e, Y = k.y + Math.sin(an) * e; if (!g.explosives.lands(a, X, Y, 'frag', 2.5)) return false; /* contra una pared volvería a sus pies */ if (a.throwGrenade(X, Y)) { this.grenT = g.time; return true; }
    return false;
  }
  // ------------------------------------------------ órdenes de célula
  withdraw(k) {
    const c = this.findCover(k, 'flee', 30); this.set('withdraw'); this.burst = 0;
    if (c) this.goto(c.x, c.y); this.morale = Math.max(this.morale, 0.5);
  }
  reinforce(k, i) {
    if (!this.a.alive || this.a.downed || this.state === 'combat' || this.state === 'wounded') return;
    // se acerca hasta 20–30 m del contacto, a cubierto, por el lado de su sector
    const hx = this.home.x, hy = this.home.y, d = dist(hx, hy, k.x, k.y), f = clamp((d - rnd(20, 30)) / d, 0, 1);
    const [px, py] = pincer(this, k, hx + (k.x - hx) * f + rnd(-4, 4), hy + (k.y - hy) * f + rnd(-4, 4));
    const c = this.findCover(k, 'hold', 8, [px, py]); this.set('reinforce'); this.alertGoal = k;
    if (c) this.goto(c.x, c.y); else this.goto(px, py);
  }
  // ------------------------------------------------ decisión
  update(dt) {
    const a = this.a, g = this.g;
    if (!a.alive) return; if (a.silBy && this.g.takedown.held(this, dt)) return; if (a.sit) a.updateSit(dt); if (a.stunT && !a.remote) { if (stunned(this, dt)) { a.health.update(dt, 1); if (a.health.dead) a.die(a.aim, null); a.updateGun(dt); return; } a.stunT = 0; }
    a.health.update(dt, a.sprint && a.speed > 2 ? 1.25 : a.speed < 0.3 || a.crouch || a.downed ? 0.85 : 1);
    if (a.health.dead) { a.die(a.lastHitFrom ? Math.atan2(a.y - a.lastHitFrom[1], a.x - a.lastHitFrom[0]) : a.aim, null); return; }
    const cr = this.g.case && a.sp && a.sp.crim; if (!a.downed && (a.health.blood < (cr ? 3900 : 3500) || a.health.legFactor() < (cr ? 0.72 : 0.66) || a.health.p.thorax < (cr ? 34 : 22))) { a.downed = true; a.crouch = true; if (a.mount) a.mount.dismount(); if (this.state === 'assist') this.endAssist(); this.set('wounded'); this.voiceT = 0; this.say('downed', 1); this.squad.share(this, this.know || { x: a.x, y: a.y, t: g.time }); }
    if (this.rind && !a.downed) { // se está rindiendo (sim/yield.js): ni se mueve ni dispara
      const o = this.rind.o; this.visible = false; a.ads = a.sprint = false; a.low = true; if (o) this.aimTurn(dt, Math.atan2(o.y - a.y, o.x - a.x), false); a.move(dt, 0, 0, 10, 16); a.updateGun(dt); return; }
    if (this.chatWith && a.act && a.act.type === 'chat' && !this.friendly) { this.chatT = (this.chatT ?? rnd(0.5, 3)) - dt; if (this.chatT <= 0) { const d = this.say('chat', 1) || 2; this.chatT = d + rnd(2.5, 7); const m = this.chatWith; if (m && m.a.alive) m.chatT = Math.max(m.chatT ?? 0, d + rnd(0.25, 0.9)); } }
    this.stateT += dt; this.voiceT -= dt; this.reactT -= dt; this.burstCD -= dt; this.blindT -= dt; a.supp = Math.max(0, a.supp - dt * (this.friendly ? 0.3 / D(g).supp : 0.11 / D(g).supp)); this.morale = Math.min(1.2, this.morale + dt * 0.008); if (this.sk) calmDown(this, dt);
    this.thinkT -= dt; if (this.thinkT <= 0) { { const T = g.load ? 0.12 + 0.05 * g.load : 0.12; this.thinkT = T + Math.max(-0.05, this.thinkT); this.perceive(T); } if (!this.dragged) this.think(); }
    if (this.dragged || a.mort) { a.updateGun(dt); return; }
    this.act(dt); a.updateGun(dt);
  }
  // actividades de guardia: fumar, charlar con un compañero, hablar por radio (el jefe)
  // malherido en el suelo: se arrastra hasta una pared cercana y se sienta contra ella. Sin pared a mano, se queda tendido
  propUp() {
    const a = this.a, g = this.g, S = this.sitAt; if (a.sit) { this.path = null; return; } if (!a.downed || a.veh || a.trans || a.pull || this.dragged || g.drag.on(a)) { this.sitAt = null; return; }
    if (S) { if (dist(a.x, a.y, S.x, S.y) < 0.55) { this.path = null; this.sitAt = null; a.sit = { x: S.x, y: S.y, look: S.look, t: 0 }; } else if (!this.path) { S.n = (S.n || 0) + 1; if (S.n > 5) { this.sitAt = null; this.sitN = g.time + 15; } else this.goto(S.x, S.y); } return; }
    if (this.path || a.busy || this.stateT < 1.2 || g.time < (this.sitN || 0) || a.health.blood < 1900) return; this.sitN = g.time + 5; const P = seatSpot(g, a, a.x, a.y); if (P) { this.sitAt = P; if (dist(a.x, a.y, P.x, P.y) > 0.5) this.goto(P.x, P.y); }
  }
  // va a su sitio de descanso (this.nook: { x, y, look, type, cycle }) y, ya colocado, empieza; si no consigue llegar, lo deja
  toSpot() {
    const a = this.a, S = this.nook; if (S.type === 'chat') { const q = this.chatWith; if (!q || !q.a.alive || q.state !== 'idle' || !q.nook || q.nook.type !== 'chat') { this.nook = null; a.act = null; this.actT = rnd(3, 9); return; } } if (S.on || this.path) return; const d = dist(a.x, a.y, S.x, S.y), M = this.chatWith;
    if (d >= 0.7) { S.n = (S.n || 0) + 1; if (S.n > 6) { this.nook = null; this.actT = 3; } else this.goto(S.x, S.y); return; } S.w = (S.w || 0) + 0.12; if (d > 0.12 && S.w < 1.6) return;
    if (S.type === 'chat' && !(!M.path && dist(M.a.x, M.a.y, M.nook.x, M.nook.y) < 0.35)) { if (S.w > 24) { this.nook = null; this.actT = 3; } return; }
    S.on = 1; a.act = null; a.startAct(S.type, 99, { cycle: S.cycle });
  }
  // el último medio metro, sin rejilla: se coloca justo contra la pared o frente al otro
  settle(dt) { const S = this.nook, a = this.a; if (!S || this.path || this.state !== 'idle' || a.busy || a.mount) return false; const dx = S.x - a.x, dy = S.y - a.y, d = Math.hypot(dx, dy); if (d < 0.05 || d >= 0.7) return false; const v = Math.min(0.7, d * 4); a.sprint = false; a.move(dt, dx / d * v, dy / d * v, 8, 12); return true; }
  idleActivity() {
    const a = this.a; this.actT -= 0.12; if (this.actT > 0 || a.mount) return; this.nook = null;
    if (a.act) { if (a.act.type === 'smoke' || a.act.type === 'chat' || a.act.type === 'radio') { a.act = null; this.actT = rnd(14, 40); } return; } // vuelve a su puesto y vigila un rato
    const g = this.g, r = RG.next();
    if (this.role === 'leader' && r < 0.25) { a.startAct('radio', rnd(3, 6)); this.actT = rnd(4, 7); if (RG.next() < 0.7) this.g.later(rnd(0.3, 1), () => this.a.alive && this.say('radio_idle', 1)); return; }
    const mate = this.squad.members.find((m) => m !== this && m.a.alive && m.state === 'idle' && !m.a.mount && dist(m.a.x, m.a.y, a.x, a.y) < (r < 0.4 ? 10 : 3.6));
    if (mate && r < 0.6 && !(mate.nook && mate.nook.type === 'chat') && !mate.path) { const P = talkSpots(g, a, mate.a); if (P) { this.actT = mate.actT = rnd(16, 34) + dist(a.x, a.y, mate.a.x, mate.a.y) * 1.3; mate.a.act = null; this.chatWith = mate; mate.chatWith = this; this.nook = Object.assign(P[0], { type: 'chat', cycle: 2.4 }); mate.nook = Object.assign(P[1], { type: 'chat', cycle: 2.9 }); if (RG.next() < 0.5) this.say('callout', 0.3); return; } }
    if (r < 0.75) { this.actT = rnd(20, 48); const S = backSpot(g, a, a.x, a.y), cycle = rnd(4.5, 7); if (S) this.nook = Object.assign(S, { type: 'smoke', cycle }); else a.startAct('smoke', 99, { cycle }); return; }
    this.actT = rnd(5, 15); if (r > 0.8) { a.gesture(this.role === 'leader' && !a.indoor && r > 0.9 ? 'binos' : ['drink', 'check', 'stretch', 'wipe', 'lace', 'watch', 'roll', 'dust'][Math.floor(r * 997) % 8]); }
  }
  think() {
    const a = this.a, g = this.g, t = g.time; if (a.trans) return; if (a.bare9 && bare(this, t)) return; if (this.brg && this.barrage(t)) return; if (this.tube && this.tubeThink(t)) return; if (!this.crim && (this.role === 'medic' || (a.team === 0 && !this.civ)) && medic(this, t)) return; if ((a.ammoBag !== undefined || this.supT) && !this.friendly && carry(this, t)) return; if (this.cmd && this.cmd.think(this, t)) return; if (a.veh && (this.state === 'flee' || this.state === 'withdraw' || a.veh.dead || a.veh.over || a.veh.fire > 0.2)) { g.vehicles.leave(a); this.path = null; }
    // cadáver de un compañero a la vista: lo anuncia y se pone en guardia
    if (!a.downed && this.state !== 'combat' && RG.next() < 0.15) for (const o of g.actors) { if (o.alive || o.team !== a.team || o._reported || dist(o.x, o.y, a.x, a.y) > 6) continue; if (!g.world.los(a.x, a.y, a.eyeZ, o.x, o.y, 0.4)) continue; o._reported = true; this.voiceT = 0; this.say('found_body', 1); if (CALM[this.state]) { this.set('alert'); this.alertGoal = { x: o.x, y: o.y, t }; } break; }
    if (this.morale < 0.2 && !this.fled && !this.mg && this.state !== 'wounded' && this.state !== 'withdraw' && this.know && this.role !== 'leader') { this.fled = true; if (a.mount) a.mount.dismount(); this.set('flee'); this.voiceT = 0; this.say('flee', 1); const c = this.findCover(this.know, 'flee'); if (c) this.goto(c.x, c.y); }
    // llegar al puesto de un arma fija
    if (this.goMount && !a.mount) { const M = this.goMount, [sx, sy] = M.seatRest; if (!M.free()) this.goMount = null; else if (dist(a.x, a.y, sx, sy) < 0.7) { if (M.mount(a)) { this.say('mount', 0.5); this.state = 'combat'; } this.goMount = null; } else if (!this.path) this.goto(sx, sy); }
    if (this.lure && g.k9.decoy.step(this)) return; if (g.spoor && g.spoor.follow(this)) return;
    switch (this.state) {
      case 'idle':
        this.lookT -= 0.12; if (this.lookT <= 0) { this.lookT = rnd(2.5, 6); this.lookAng = this.home.dir + rnd(-1.2, 1.2); }
        if (this.nook) this.toSpot(); else if (!a.mount && dist(a.x, a.y, this.home.x, this.home.y) > 1 && !this.path) this.goto(this.home.x, this.home.y);
        this.idleActivity(); break;
      case 'patrol':
        if (!this.route) { this.set('idle'); break; }
        // en una patrulla móvil, cada uno lleva su puesto en la formación; si el jefe cae o deja de patrullar, siguen ellos la ruta
        if (this.sp.pl > 0) { const L = this.squad.members.find((m) => m.sp.pl === 0 && m.a.alive && !m.a.downed && m.state === 'patrol');
          if (L) { const [bx, by] = this.rank(L), d = dist(a.x, a.y, bx, by); this.rankD = d; if (d > 1.1 && (!this.path || (this.repathT || 0) <= this.g.time)) { this.goto(bx, by); this.repathT = this.g.time + 0.6; } else if (d <= 1.1) this.path = null; this.lookAng = (L.mh ?? L.a.aim) + (this.sp.pl % 2 ? 0.8 : -0.8); this.ri = L.ri; break; } }
        this.rankD = 0;
        // de camino a algún sitio no hace falta pisar cada punto: vale pasar cerca, o tener ya más a mano el siguiente
        if (this.cmd) for (let q = this.route[this.ri], n = this.route[this.ri + 1]; q && n && (dist(a.x, a.y, q[0], q[1]) < 3 || dist(a.x, a.y, n[0], n[1]) < dist(q[0], q[1], n[0], n[1])); q = n, n = this.route[this.ri + 1]) { this.ri++; this.path = null; this.waitT = 0; }
        if (!this.path && this.waitT <= 0) { const p = this.route[this.ri]; if (dist(a.x, a.y, p[0], p[1]) < 0.7) { this.ri = (this.ri + 1) % this.route.length; this.waitT = this.sp.pl === 0 ? (RG.next() < 0.12 ? rnd(2, 5) : 0) : rnd(1.5, 4); this.lookAng = a.aim + rnd(-1, 1); } else this.goto(p[0], p[1]); }
        this.waitT -= 0.12; break;
      case 'suspicious': if (this.stateT > rnd(2.2, 3.5)) { if (!a.mount && (this.det > 0.45 || (this.stim && this.stim.type !== 'step'))) { this.set('investigate'); if (this.stim) this.goto(this.stim.x, this.stim.y); const mate = this.squad.members.find((m) => m !== this && m.a.alive && CALM[m.state] && !m.a.mount && dist(m.a.x, m.a.y, a.x, a.y) < 10); if (mate) { mate.set('alert'); mate.alertGoal = this.stim; mate.alertT = 20; } } else this.set(this.prevCalm || 'idle'); } break;
      case 'investigate': if (!this.path && this.stateT > 1) { if (this.stateT > 7) { this.set('alert'); this.alertT = rnd(18, 30); } else if (this.stim && this.stateT < 1.5) this.goto(this.stim.x, this.stim.y); } break;
      case 'alert':
        if (this.post) { if (g.time > this.post.t || this.squad.engaged) this.post = null; else if (!this.path && dist(a.x, a.y, this.post.x, this.post.y) > 0.9) this.goto(this.post.x, this.post.y); }
        else if (!a.mount && this.stateT < 1 && !this.path) {
          if (this.defend) { const c = this.findCover(this.defend, 'hold', 7, [this.home.x, this.home.y]); if (c) this.goto(c.x, c.y); } // defiende su sector
          else if (this.alertGoal) { const c = this.findCover(this.alertGoal, 'hold', 10); if (c) this.goto(c.x, c.y); else this.goto(this.alertGoal.x, this.alertGoal.y); }
        }
        if (this.stateT > (this.alertT || 35)) { this.set(this.route ? 'patrol' : 'idle'); this.alertGoal = null; this.defend = null; } break;
      case 'reinforce': if (!this.path && this.stateT > 1) { this.set('alert'); this.alertT = rnd(40, 70); this.defend = null; } break;
      case 'withdraw': if (!this.path && this.stateT > 1) { this.set('alert'); this.defend = this.know; this.alertGoal = null; this.alertT = 90; this.morale = Math.min(1, this.morale + 0.25); } break;
      case 'combat': this.thinkCombat(); break;
      case 'reposition': if (!this.path) { this.set('combat'); this.repoT = rnd(3, 6); this.posBursts = 0; } break;
      case 'search': if (!this.path && this.stateT > 1.2) { if (this.stateT > 12) { this.set('alert'); this.alertT = rnd(25, 40); } else { this.lookAng = a.aim + rnd(-1.6, 1.6); } } break;
      case 'flee': if (!this.path && this.stateT > 1) { this.set('combat'); this.cRole = 'hold'; this.repoT = 99; } break;
      case 'assist': this.thinkAssist(); break;
      case 'wounded':
        if (!a.downed) { this.state = 'alert'; this.stateT = 0; this.alertT = 20; break; } // le han levantado
        if (this.crim) this.path = null; else this.propUp(); // el sospechoso malherido se queda donde ha caído
        if (!this.crim && !this.visible && !this.path && a.health.bleedRate() > 2 && g.time - this.lastSeen > 2 && !a.busy && !this.dragged) a.startBandage();
        if (this.stateT > 5 && RG.next() < 0.02) this.say(RG.next() < 0.6 ? 'downed' : 'pain', 0.5); break;
    }
  }
  thinkCombat() {
    const a = this.a, g = this.g, t = g.time, k = this.know; if (!k) { this.set('alert'); return; }
    this.repoT = (this.repoT ?? 5) - 0.12;
    const since = t - (this.visible ? t : this.lastSeen); if (this.way && (t > this.way || !this.path)) this.way = 0;
    // en un arma fija: aguanta mientras el enemigo esté en el sector; si le flanquean, la abandona
    if (a.mount) { const M = a.mount; if (!M.covers(k.x, k.y) && (dist(a.x, a.y, k.x, k.y) < 18 || since > 6) && this.repoT < 0) { M.dismount(); this.mg = false; const c = this.findCover(k, 'hold', 8); if (c) { this.goto(c.x, c.y); this.state = 'reposition'; } this.repoT = 6; } return; }
    if (this.hideT && cower(this, k)) return;
    if (a.busy) return; if (!this.friendly && topUp(this, since)) return;
    // emboscada: nadie se mueve hasta que se abre fuego
    if (this.squad.ambush && !this.squad.engaged) return;
    // vendarse si sangra y nadie le ve
    if (!this.crim && a.health.bleedRate() > 3 && !this.visible && since > 2 && a.bandages > 0 && !this.path) { a.startBandage(); return; }
    // lanzacohetes: contra el enemigo conocido entre 15 y 180 m, mejor si está parapetado o en grupo
    if (this.role === 'rpg' && !this.rpgShot && t - (this.rpgT || -99) > 12 && since < 5) { const ri = a.guns.findIndex((q) => q.w.rocket && (q.id !== 'at4' || q.ammo === 'at4hedp' || q.ammo === 'at4cs' || (this.tgt && this.tgt.veh))) /* el tubo de carga hueca se guarda para los vehículos */, d = dist(a.x, a.y, k.x, k.y);
      if (ri >= 0 && (a.guns[ri].mag + a.guns[ri].chamber + a.guns[ri].mags.length) > 0 && d > 15 && d < 180 && !g.actors.some((o) => o.alive && o.team === a.team && o !== a && dist(o.x, o.y, k.x, k.y) < 10)
        && g.world.los(a.x, a.y, 1.5, k.x, k.y, this.tgt && this.tgt.veh ? 1.6 : 1.0)) { this.rpgShot = { x: k.x, y: k.y, gi: ri, t0: t }; this.rpgT = t; this.voiceT = 0; this.say('rpg_out', 1); return; } }
    // rescate: un compañero herido cerca y sin enemigo a la vista. Con el tiroteo encima primero se gana el tiroteo: solo se va a por él si
    // está donde no le ven, o si hace rato que nadie les tira, y siempre que quede quien cubra
    if (!this.visible && since > 1.5 && this.cRole !== 'base' && t > (this.covT || 0) && !(this.squad.mv && this.squad.mv.who.includes(this)) && RG.next() < 0.35) {
      const cas = this.crim ? null : this.squad.members.find((m) => m !== this && m.a.alive && m.a.downed && !m.rescuer && !claim(g, m.a, this) && dist(m.a.x, m.a.y, a.x, a.y) < 15 && (this.friendly || t - k.t > 12 || (a.supp < 0.3 && this.squad.members.filter((o) => o !== this && o !== m && o.a.alive && !o.a.downed && (o.state === 'combat' || o.state === 'reposition' || o.state === 'alert')).length > 1 && !g.world.losHard(k.x, k.y, 1.5, m.a.x, m.a.y, 0.6))));
      if (cas) { cas.rescuer = this; this.assist = { cas, phase: 'go' }; this.set('assist'); this.goto(cas.a.x, cas.a.y); this.say('rescue', 0.8); return; }
    }
    // ¿hay un arma fija libre cerca que cubra al enemigo?
    if (!this.goMount && g.emplacements && this.repoT < 2 && RG.next() < 0.25 && this.cRole !== 'dm') {
      for (const M of g.emplacements) { if (M.off || !M.free() || M.claimT > t) continue; const [sx, sy] = M.seatRest; const d = dist(a.x, a.y, sx, sy);
        if (d < 14 && M.covers(k.x, k.y) && dist(M.x, M.y, k.x, k.y) > 8) { this.goMount = M; M.claimT = t + 8; this.goto(sx, sy); this.state = 'reposition'; this.stateT = 0; this.say('callout', 0.6); return; } }
    }
    if (this.mg) { const ang = Math.atan2(k.y - a.y, k.x - a.x); const inArc = !this.sp.arc || (ang > this.sp.arc[0] && ang < this.sp.arc[1]); if (!inArc && this.repoT < 0 && !this.path) { const c = this.findCover(k, 'hold', 8); if (c) { this.goto(c.x, c.y); this.state = 'reposition'; } this.repoT = 8; } return; }
    const dK = dist(a.x, a.y, k.x, k.y);
    // tirador: se mantiene lejos; si el enemigo se acerca, se va
    if (this.cRole === 'dm') { if ((dK < 16 || this.posBursts >= 2) && !this.path && this.repoT < 0) { const c = this.findCover(k, dK < 16 ? 'flee' : 'hold', dK < 16 ? 18 : 24); if (c) { this.goto(c.x, c.y); this.state = 'reposition'; this.stateT = 0; } this.repoT = 6; this.posBursts = 0; } return; }
    if (RG.next() < 0.06 && this.wantGrenade(k, since)) { this.voiceT = 0; this.say('grenade_out', 1); return; }
    // suprimido tras cobertura baja: dispara a ciegas por encima o se agacha
    if (a.supp > 0.55 && this.coverLow && this.blindT <= -1 && RG.next() < 0.35) this.blindT = rnd(1.2, 2.6);
    if (a.supp > 0.65 && !this.coverLow && !this.path && t - (this.suppMoveT || -9) > 4) { this.suppMoveT = t; const c = this.findCover(k, 'hold', 7); if (c && dist(c.x, c.y, a.x, a.y) > 1.5) { dash(this, c, k); this.state = 'reposition'; this.stateT = 0; this.say('cover', 0.4); return; } }
    // quien fija no se mueve mientras los suyos rodean, salvo que le estén clavando a él
    if (this.sup && this.supL && t < (this.squad.supUntil || 0) && a.supp < 0.6 && !this.path) return; if (t < (this.covT || 0) && a.supp < 0.6 && !this.path) return;
    // la ametralladora, con tiro sobre donde se ha escondido, se queda a batirlo; cambia de sitio tras unas cuantas ráfagas largas
    if (this.heavyW && !this.path && a.supp < 0.6 && t - k.t < 15 && this.posBursts < 6) { const f = Math.max(0.3, (dK - 2.4) / dK); if (g.world.los(a.x, a.y, 1.42, a.x + (k.x - a.x) * f, a.y + (k.y - a.y) * f, 1.25)) return; }
    // disparar y moverse: tras unas ráfagas desde el mismo sitio, cambia de posición
    if (this.posBursts >= this.posLimit * (this.heavyW ? 2 : 1) && !this.path && this.repoT < 1.5) {
      const c = this.findCover(k, this.cRole === 'flank' ? 'flank' : 'hold', 10);
      if (c && dist(c.x, c.y, a.x, a.y) > 2.5 && worth(this, c, k)) { dash(this, c, k); this.state = 'reposition'; this.stateT = 0; this.say('move', 0.3); }
      this.posBursts = 0; this.posLimit = RG.int(1, 3); this.repoT = rnd(2.5, 5);
    }
    if (this.repoT <= 0 && !this.path) {
      const mode = this.cRole === 'flank' && since > 2.5 ? 'flank' : 'hold'; const c = this.findCover(k, mode, this.cRole === 'flank' ? 16 : 12);
      if (c && worth(this, c, k)) { dash(this, c, k); this.state = 'reposition'; this.stateT = 0; this.say('cover', 0.3); }
      this.repoT = rnd(3.5, 6.5) * (this.coverLow ? 1.2 : 0.8);
    }
    // contacto perdido: los de flanco buscan; el resto cubre la zona
    if (!this.visible && (this.friendly ? since : Math.min(since, t - k.t)) > 15 + rnd(0, 8)) {
      if ((this.cRole === 'flank' || this.cRole === 'lead') && t - (this.squad.seekT ?? -99) > 20 && !this.squad.phase) { this.squad.seekT = t; const o = this.squad.members.find((m) => m !== this && m.a.alive && !m.a.downed && !m.a.mount && !m.visible && (m.state === 'combat' || m.state === 'alert') && dist(m.a.x, m.a.y, a.x, a.y) < 25); if (o) { const c = o.findCover(k, 'hold', 9, [a.x, a.y]); o.set('alert'); o.stateT = 1.1; o.alertT = 30; o.alertGoal = null; o.defend = k; if (c) o.goto(c.x, c.y); } this.set('search'); dash(this, { x: k.x, y: k.y, ex: 0 }, k); this.say(RG.next() < 0.5 ? 'flank' : 'search', 0.4); }
      else { this.set('alert'); this.alertGoal = null; this.defend = k; this.alertT = rnd(30, 50); }
    }
    if (this.cRole === 'lead' && this.voiceT <= 0 && RG.next() < 0.08) this.say(RG.next() < 0.5 ? 'command' : 'attack', 1);
  }
  // rescate de un herido: ir, arrastrarlo a cubierto, vendarlo
  thinkAssist() {
    const a = this.a, A = this.assist; if (!A) { this.set('combat'); return; }
    const C = A.cas; if (!C.a.alive || !C.a.downed) { this.endAssist(); return; }
    if (this.visible && dist(a.x, a.y, this.tgt.x, this.tgt.y) < 20) { this.endAssist(); return; }
    if (A.phase === 'go') {
      if (dist(a.x, a.y, C.a.x, C.a.y) < 1.1) { A.phase = 'drag'; C.dragged = this; const c = this.findCover(this.know || { x: a.x + 10, y: a.y }, 'hold', 7, [C.a.x, C.a.y]); if (c) this.goto(c.x, c.y); else A.phase = 'aid'; }
      else if (!this.path) this.goto(C.a.x, C.a.y);
    } else if (A.phase === 'drag') {
      if (!this.path) { A.phase = 'aid'; C.dragged = null; if (!a.startBandage(C.a)) A.phase = 'done'; }
    } else if (A.phase === 'aid') { if (!a.act) A.phase = 'done'; }
    else this.endAssist();
  }
  endAssist() { const A = this.assist; if (A) { if (A.cas.dragged === this) A.cas.dragged = null; if (A.cas.rescuer === this) A.cas.rescuer = null; } this.assist = null; if (this.a.act && this.a.act.type === 'drag') this.a.act = null; if (this.state === 'assist') { this.set('combat'); this.repoT = 0.5; } }
  // turnos de tiro contra un mismo objetivo: cada tirador mantiene su turno mientras siga disparando (2 s de margen)
  takeTurn(T) {
    const t = this.g.time, S = T._shooters || (T._shooters = new Map());
    for (const [ai, tt] of S) if (t - tt > 2 || !ai.a.alive || ai.tgt !== T) S.delete(ai);
    if (!S.has(this) && S.size >= D(this.g).shooters) return false;
    // tope para todo el bando contrario (jugadores y equipo IA juntos)
    const TS = this.g._teamShooters || (this.g._teamShooters = new Map());
    for (const [ai, tt] of TS) if (t - tt > 2 || !ai.a.alive) TS.delete(ai);
    if (!TS.has(this) && TS.size >= D(this.g).team) return false;
    S.set(this, t); TS.set(this, t); return true;
  }
  // ------------------------------------------------ acción
  goto(x, y, maxExp = 14000) {
    if (pathBudget <= 0) { this.path = null; this.thinkT = 0.05; return false; }
    if (this.g.terr && dist(this.a.x, this.a.y, x, y) > 75) [x, y] = this.leg(x, y); const N = this.noWay; if (N && this.g.time < N.t && Math.abs(N.x - x) < 1.5 && Math.abs(N.y - y) < 1.5) { this.path = null; return false; } pathBudget--; const W = this.g.world; W.maxExp = this.g.terr ? 9000 : 0; const p = W.findPath(this.a.x, this.a.y, x, y, maxExp); W.maxExp = 0;
    this.path = p && p.length ? p : null; this.pi = 0; this.stuckT = 0; if (!p) { this.noWay = { x, y, t: this.g.time + 3 }; if (this.g.terr) this.unpen(); } return !!this.path;
  }
  // metido en un recinto sin salida (así nació, o se le cerró el paso): cuando nadie lo ve, sale al sitio abierto más cercano
  unpen() { const a = this.a, g = this.g, W = g.world, t = g.time; if (a._vis || a.veh || a.mount || a.busy || a.captive || a.hostage || t < (this.penT || 0)) return; this.penT = t + 4; if (!W.shut(W.nearestNav(a.x, a.y, 6)) || g.humans.some((h) => h.alive && !h.gone && dist(h.x, h.y, a.x, a.y) < 25)) return; const p = g.zeus.spot(a.x, a.y); if (p && dist(p[0], p[1], a.x, a.y) < 22) { a.x = a.px = p[0]; a.y = a.py = p[1]; this.home && dist(this.home.x, this.home.y, a.x, a.y) < 22 && !this.goMount && (this.home.x = p[0], this.home.y = p[1]); this.noWay = null; } }
  // territorio: un destino lejano se alcanza por etapas. La red de caminos da la ruta larga y la rejilla táctica solo busca
  // paso hasta el siguiente punto, a unos 50 m, que siempre está dentro de lo cargado
  leg(x, y) {
    const a = this.a, g = this.g, W = g.world; let F = this.legs; if (!F || dist(F.x, F.y, x, y) > 25 || g.time > F.t) { F = this.legs = { x, y, t: g.time + 15, L: g.terr.route(a.x, a.y, x, y) || [[x, y]], i: 0 }; }
    let k = F.i, best = F.i, bd = 1e9; for (; k < Math.min(F.L.length, F.i + 8); k++) { const d = dist(a.x, a.y, F.L[k][0], F.L[k][1]); if (d < bd) { bd = d; best = k; } } F.i = best; let r = F.L[best]; for (k = best; k < F.L.length; k++) { const q = F.L[k]; if (dist(a.x, a.y, q[0], q[1]) > 55 || !W.loadedAt(q[0], q[1])) break; r = q; } return r;
  }
  // la puerta cerrada que corta el camino en el próximo metro y medio. Pasar por delante de una no es motivo para abrirla
  doorAhead() {
    const a = this.a, D = this.g.doors; let x = a.x, y = a.y, left = 1.3; for (let k = this.pi; k < this.path.length && left > 0; k++) {
      let [nx, ny] = this.path[k]; const l = Math.hypot(nx - x, ny - y); if (l > left) { nx = x + (nx - x) * left / l; ny = y + (ny - y) * left / l; } left -= l;
      const d = D.nearest((x + nx) / 2, (y + ny) / 2, 1.5); if (d && !d.open) { const m = 0.1, [x0, y0, x1, y1] = d.rect, n = Math.max(1, Math.ceil(l / 0.12)); for (let i = 0; i <= n; i++) { const px = x + (nx - x) * i / n, py = y + (ny - y) * i / n; if (px > x0 - m && px < x1 + m && py > y0 - m && py < y1 + m) return d; } }
      x = nx; y = ny; } return null;
  }
  // sigue el camino; devuelve la orientación del movimiento o null
  followPath(dt, sp) {
    const a = this.a, g = this.g, st = this.state;
    if (!this.path || a.mount || a.busy) { a.sprint = false; a.move(dt, 0, 0, 10, 14); return null; }
    const wp = this.path[this.pi]; const dx = wp[0] - a.x, dy = wp[1] - a.y, d = Math.hypot(dx, dy);
    if (d < 0.32) { this.pi++; if (this.pi >= this.path.length) { this.path = null; a.move(dt, 0, 0, 10, 14); return null; } }
    sp *= a.health.legFactor();
    const door = this.doorAhead();
    if (door && !door.open && !door.busy && !(door === this.shutD && g.time < this.shutT) && !(this.cq && this.order.op && this.order.op.own(door))) { g.doors.toggle(door, a, (this.friendly ? g.time - (this.engageT ?? -99) < 4 : st === 'combat' || st === 'reposition') || (door.locked && a.team === 0)); this.waitT = door.locked ? 0.7 : 0.35; }
    if (this.waitT > 0 && (st === 'combat' || st === 'reposition' || st === 'investigate' || st === 'search' || st === 'reinforce' || st === 'assist' || this.friendly)) { this.waitT -= dt; sp = 0; }
    const vx = (dx / (d || 1)) * sp, vy = (dy / (d || 1)) * sp; a.sprint = sp > 3; a.move(dt, vx, vy, 10, 14);
    // una hoja abierta le corta el paso y no hay por dónde rodearla: la aparta cerrándola
    if (this.stuckT > 0.4 && a.leafD && g.time - a.leafT < 0.1 && a.leafD.open && !g.doors.moving.has(a.leafD)) { const D = a.leafD; g.doors.toggle(D, a); if (!D.open) D.by = a; this.stuckT = 0; this.shutD = D; this.shutT = g.time + 0.8; }
    if (a.speed < 0.15 && sp > 0) { this.stuckT += dt; if (this.stuckT > 1.2) { this.stuckT = 0; const last = this.path[this.path.length - 1]; this.goto(last[0], last[1]); if (!this.path) this.pi = 0; } } else this.stuckT = 0;
    return Math.atan2(vy, vx);
  }
  // cohete: quieto, saca el lanzador, apunta un momento y dispara
  rocketShot(dt) {
    const a = this.a, g = this.g, S = this.rpgShot; a.move(dt, 0, 0, 10, 14); a.crouch = false;
      if (!a.alive || a.downed || g.time - S.t0 > 14) { this.rpgShot = null; if (a.gi !== 0) a.switchGun(0); return; }
      if (a.gi !== S.gi) { if (a.gun.reload < 0) a.switchGun(S.gi); return; }
      if (S.v) { const t = dist(a.x, a.y, S.v.x, S.v.y) / a.w.v0; S.x = S.v.x + S.v.vx * t; S.y = S.v.y + S.v.vy * t; } else if (this.visible && this.tgt) { S.x = this.tgt.x; S.y = this.tgt.y; }
      const ang = Math.atan2(S.y - a.y, S.x - a.x); this.aimTurn(dt, ang, true);
      if (a.gun.mag + a.gun.chamber === 0) { if (a.gun.reload < 0 && !a.startReload()) { a.switchGun(0); this.rpgShot = null; } return; }
      if (Math.abs(angDiff(ang, a.aim)) < 0.03 && g.time - S.t0 > 1.6 && a.canFire()) { if (a.fire(a.w.ads * 1.5 + this.aimErr * 0.4, 1.0, dist(a.x, a.y, S.x, S.y))) { this.rpgShot = null; if (a.gun.id === 'at4') { if (!this.friendly) this.g.later(1.2, () => a.alive && a.gun.id === 'at4' && a.switchGun(0)); } else this.g.later(1.2, () => { if (a.alive && a.gun.w.rocket) { if (!a.startReload()) a.switchGun(0); this.g.later(6, () => a.alive && a.gun.w.rocket && a.gun.reload < 0 && a.switchGun(0)); } }); } }
  }
  // puesto de marcha: de paseo, columna abierta a los dos lados del camino; si van a buscar a alguien, cuña. Donde no cabe, se cierra
  rank(L) {
    const W = this.g.world, k = this.sp.pl, r = (k + 1) >> 1, sd = k % 2 ? 1 : -1, h = L.mh ?? L.a.aim, c = Math.cos(h), s = Math.sin(h), [bk, lt] = this.hurry ? [3.1 * r, 3.8 * r * sd] : [3.2 * k, 2.2 * sd], o = W.nearestNav(L.a.x, L.a.y, 2);
    for (const f of [1, 0.6, 0.3, 0]) { const x = L.a.x - c * bk - s * lt * f, y = L.a.y - s * bk + c * lt * f, n = W.navCell(x, y); if (n >= 0 && W.nav[n] && (o < 0 || W.navLine(o, n))) return [x, y]; } return [L.a.x - c * 1.5 * k, L.a.y - s * 1.5 * k];
  }
  act(dt) {
    const a = this.a, g = this.g, P = this.P, k = this.know, st = this.state; if (a.speed > 0.5 && this.sp.pl === 0) { const q = Math.atan2(a.vy, a.vx); this.mh = (this.mh ?? q) + angDiff(q, this.mh ?? q) * Math.min(1, dt * 2.5); }
    const hid = this.hideT ? hiding(this) : false, drag = st === 'assist' && this.assist && this.assist.phase === 'drag';
    const sp = drag ? 1.0 : st === 'reposition' && this.g.time < (this.runT || 0) ? 4.3 : st === 'reposition' || st === 'withdraw' ? 3.6 : st === 'reinforce' ? 3.0 : st === 'flee' ? 4.2 : st === 'assist' ? 3.4 : st === 'wounded' ? 0.45 : st === 'alert' && this.push ? 3 : this.lure ? 1.9 : st === 'patrol' || st === 'idle' ? (this.hurry ? (this.sp.pl ? 2.9 : 2.5) : 1.2) * (this.rankD > 5 ? 1.5 : this.rankD > 2.2 ? 1.2 : 1) : st === 'combat' ? 1.6 : 1.8;
    // disparo de RPG: quieto, cambia al lanzacohetes, apunta un momento, dispara, recarga o vuelve al fusil
    if (this.rpgShot) { this.rocketShot(dt); return; }
    let face = this.settle(dt) ? null : this.followPath(dt, sp);
    // arrastre: camina de espaldas tirando del chaleco del herido
    if (drag) { const C = this.assist.cas.a; if (face !== null) { const bx = a.x - Math.cos(face) * 0.85, by = a.y - Math.sin(face) * 0.85; C.px = C.x; C.py = C.y; C.x += (bx - C.x) * Math.min(1, dt * 8); C.y += (by - C.y) * Math.min(1, dt * 8); C.vx = a.vx; C.vy = a.vy; a.aim = face + Math.PI; }
      if (!a.act || a.act.type !== 'drag') a.startAct('drag', 99, { loop: true }); a.crouch = true; a.low = false; a.blind = false; a.ads = false; return; }
    if (a.act && a.act.type === 'drag') a.act = null;
    const tgtVisible = this.visible && P && P.alive;
    if (st === 'reposition' && this.path && face !== null && g.time < (this.runT || 0)) { this.aimTurn(dt, face, true); face = null; }
    else if ((st === 'combat' || st === 'reposition' || st === 'flee' || st === 'wounded' || st === 'withdraw') && k && !a.busy) {
      let tx = k.x, ty = k.y;
      if (tgtVisible) { const d = dist(a.x, a.y, P.x, P.y), lead = (d / a.w.v0) * 0.6; tx = P.x + P.vx * lead; ty = P.y + P.vy * lead; }
      face = (st === 'reposition' || st === 'withdraw' || this.brg) && !tgtVisible && face !== null ? face : Math.atan2(ty - a.ly, tx - a.lx);
      this.aimTurn(dt, face, true); if (st !== 'withdraw' || tgtVisible) this.fireLogic(dt, tx, ty, tgtVisible); face = null;
    } else if (st === 'suspicious' && this.stim) face = Math.atan2(this.stim.y - a.y, this.stim.x - a.x);
    else if (st === 'alert' && !this.path) { const gl = this.alertGoal || this.defend; if (gl) face = Math.atan2(gl.y - a.y, gl.x - a.x) + Math.sin(this.stateT * 0.7) * 0.5; }
    else if (st === 'alert' && this.alertGoal && tgtVisible) face = Math.atan2(P.y - a.y, P.x - a.x);
    else if (!this.path && (st === 'idle' || st === 'patrol' || st === 'search' || st === 'investigate')) {
      face = a.mount ? a.mount.dir + Math.sin(this.stateT * 0.4) * 0.5 : this.chatWith && (this.nook ? this.nook.type === 'chat' : a.act && a.act.type === 'chat') && this.chatWith.a.alive ? Math.atan2(this.chatWith.a.y - a.y, this.chatWith.a.x - a.x) : this.nook && this.nook.look !== undefined ? this.nook.look : this.lookAng;
    }
    // emboscada: con el enemigo a la vista pero aún lejos, apunta y espera
    if (st === 'alert' && tgtVisible && !a.busy) { this.aimTurn(dt, Math.atan2(P.y - a.y, P.x - a.x), true); this.fireLogic(dt, P.x, P.y, true); face = null; }
    if ((this.lure || this.gazeT > g.time) && CALM[st]) { const q = g.k9.decoy.look(this); if (q !== null && !(this.lure && this.path)) face = q; }
    if (a._torchOn && !a.mount && !a.busy && !tgtVisible) face = this.sweep(face);
    if (face !== null && !a.busy) this.aimTurn(dt, face, false);
    // postura
    a.low = !!CALM[st] && !a.mount;
    a.blind = this.blindT > 0 && this.coverLow && !a.mount && st === 'combat';
    const dk = (st === 'combat' || st === 'alert') && !a.busy && ducks(this, k);
    if (a.mount) a.crouch = a.mount.low; else if ((hid || dk) && !this.path) a.crouch = true;
    else if (a.busy || (this.brg && this.brg.in)) a.crouch = !a.busy || a.act.type !== 'aid' || !!kneels(a.act);
    else if (st === 'combat' && !this.path && !this.friendly && a.gun.reload >= 0) a.crouch = true; // recarga agachado
    else if (st === 'combat' && !this.path) { a.crouch = this.coverLow ? !(this.burst > 0 || this.peek > 0) || a.blind || a.supp > 0.6 : a.supp > 0.5 || this.sp.crouch === 1 || this.cRole === 'dm'; }
    else if (st === 'wounded') a.crouch = true;
    else if (st === 'alert' && !this.path) a.crouch = this.coverLow || this.squad.ambush || !!this.push;
    else if (st !== 'combat') a.crouch = !!this.sp.crouch && !this.path;
    // tras algo bajo, cada poco asoma a mirar aunque no tenga a quién tirar: esconderse no es quedarse ahí para siempre
    if (a.crouch && st === 'combat' && !this.path && !a.mount && !a.busy && !dk && !hid && a.gun.reload < 0 && this.dkL === 1 && a.supp < 0.6) { if ((this.dnA = (this.dnA || 0) + dt) > (this.dnM || 1.8)) { this.dnA = 0; this.dnM = rnd(1.4, 3) + a.supp * 2; this.peek = rnd(0.9, 1.7); } } else this.dnA = 0;
    this.peek -= dt;
    a.ads = (st === 'combat' || st === 'alert' || a.seated) && tgtVisible && !a.blind;
  }
  // con la linterna encendida, alumbra hacia donde cree que está el enemigo (por lo que ha visto, oído o le han dicho, no por dónde está de verdad) y
  // barre a los lados. Andando no aparta la luz del camino más de lo que da el cuello
  sweep(face) {
    const a = this.a, st = this.state, t = this.g.time; if (st !== 'suspicious' && st !== 'investigate' && st !== 'search' && st !== 'alert' && st !== 'reinforce') return face; const k = this.know && t - this.know.t < 45 ? this.know : null, q = st === 'suspicious' || st === 'investigate' ? this.stim || k : k || this.alertGoal || this.defend || this.stim; if (!q || !Number.isFinite(q.x)) return face;
    const d = dist(a.x, a.y, q.x, q.y), w = d < 5 ? 1.3 : 0.45, s = Math.sin(t * 1.1 + a.id * 1.7) * w + Math.sin(t * 0.43 + a.id) * w * 0.5, h = d < 1.5 ? this.lookAng : Math.atan2(q.y - a.y, q.x - a.x); if (this.path && face !== null) return face + clamp(angDiff(h, face), -1, 1) + s * 0.5; return h + s;
  }
  aimTurn(dt, face, fast) {
    const a = this.a;
    if (a.mount) { a.aim = a.mount.traverse(face, dt); return; }
    if (a.sit) face = a.sit.look + clamp(angDiff(face, a.sit.look), -1.2, 1.2); // sentado contra la pared, gira de cintura y no más
    if (a.pv && a.veh) face = this.g.vehicles.portAim(a, face); // por la tronera, solo su sector
    const turn = (fast ? 5.0 : 2.2) * dt; a.aim += clamp(angDiff(face, a.aim), -turn, turn);
  }
  // ¿hay un aliado en la línea de tiro antes del objetivo?
  allyInLine(tx, ty) {
    const a = this.a, dx = Math.cos(a.aim), dy = Math.sin(a.aim), dT = dist(a.x, a.y, tx, ty), m0 = (this.cmd && a.team === 0 ? 0.85 : 0.55) + (a.mount ? 0.7 : 0), m1 = m0 > 0.6 ? 0.035 : 0.02; // las compañías van más juntas: más margen
    for (const o of nearSeg(this.g, a.x, a.y, a.x + dx * (dT + 1), a.y + dy * (dT + 1), m0 + 0.05 + (dT + 1) * m1)) { if (o === a || !o.alive || isEnemy(a, o) || (o.team === 2 && a.team === 1 && o.id % 3 === 0) || (a.veh && o.veh === a.veh)) continue; const rx = o.x - a.x, ry = o.y - a.y, along = rx * dx + ry * dy; if (along < 0.3 || along > dT + 1) continue; if (Math.abs(rx * dy - ry * dx) < m0 + along * m1) return true; }
    return false;
  }
  get reach() { return reach(this); }
  // ¿se le puede tirar a un jugador a esta distancia? 0: no · 1: sí, porque él también alcanza a ver hasta aquí · 2: solo de aviso, muy abierto y
  // poco rato: para que sepa que le tienen a tiro y se cubra. A menos de 94 m, siempre
  fair(T, d) { const g = this.g; if (!g.terr) return d > FAIR_MAX ? 0 : 1; if (d <= FAIR_TERR) return 1; if (d > this.reach) return 0; if (d <= sight(g, T) + 5) return 1; return g.time - (T.lastShot ?? -99) < 25 || this.squad.engaged ? 2 : 0; }
  fireLogic(dt, tx, ty, vis) {
    const a = this.a; if (a.bare9 || (a.downed && !a.seated)) return; /* tendido o sin arma no se dispara */ if (a.mount && a.mount.list && !a.mount.main.chamber && a.mount.sel === 0) a.mount.select(1); const gun = a.gun, g = this.g, mounted = !!a.mount, heavy = this.mg || mounted || this.cRole === 'base' || this.heavyW, sq = this.squad;
    if (gun.reload >= 0 || a.busy || (this.hideT && !a.blind && !mounted && hiding(this)) || (!a.blind && !mounted && ducked(this))) return; // hundido: solo saca el arma a ciegas
    if (a.wall > 0.35 && !a.mount && !a.veh && gun.mag + gun.chamber > 0) { unwall(this, dt); return; } this.wlk = 0;
    if (gun.mag === 0 && gun.chamber === 0) { if (a.startReload()) reloading(this); return; }
    const d = dist(a.x, a.y, tx, ty), since = g.time - this.lastSeen;
    // juego limpio contra jugadores: ningún disparo desde más allá de lo que el jugador puede llegar a ver
    // (vista más abierta + apuntando), y desde fuera de su pantalla, menos fuego y menos fino
    const TG = this.tgt, human = TG && (TG.isPlayer || TG.human); let unseen = false, tease = false;
    if (human) {
      const F = this.fair(TG, d); if (!F) return; tease = F > 1;
      // TG.field: rectángulo del mundo que ese jugador abarca con la vista [x0, y0, x1, y1]. Es un dato de entrada, como el
      // ratón: lo pone quien maneja la cámara. Sin él (jugador remoto, prueba sin pantalla) se supone una vista normal
      const v = TG.field, m = 1.5;
      unseen = v ? a.x < v[0] - m || a.x > v[2] + m || a.y < v[1] - m || a.y > v[3] + m : Math.abs(a.x - TG.x) > 32 || Math.abs(a.y - TG.y) > 19;
      unseen = unseen && d > 22;
    }
    if (!human && g.terr && d > this.reach) return;
    // emboscada: retienen el fuego hasta tener al enemigo cerca, o hasta que les descubran
    if (sq.ambush && !sq.engaged) {
      const spotted = sq.alive.some((m) => m.a._vis || m.a.supp > 0.25);
      if (d > 22 && !spotted && g.time - sq.ambushT < 25) return;
    }
    const blind = a.blind;
    // contra un blindado, las balas de fusil no sirven: ni se delatan ni gastan munición, salvo que alguien asome
    if (vis && TG && TG.veh && TG.veh.def.body.armor && !(mounted && a.mount.kind !== 'pkm') && !exposed(TG)) return;
    // supresión: sin verle, se machaca donde estaba. Quien fija, un buen rato y con ráfagas largas; los demás, solo para tapar a los que se
    // mueven. Basta con ver el sitio, aunque él esté detrás de algo: las balas le pasan rozando. Se guarda siempre munición para después
    let area = false; if (!vis && !blind) {
      const cover = g.time < (sq.supUntil || 0) || g.time < (this.covT || 0), last = Math.min(since, this.know ? g.time - this.know.t : 99); if (!heavy && !cover) return; if (last > (heavy ? 16 : 9) || d > (g.terr ? Math.max(95, this.reach * 0.85) : 95) || (sq.ambush && !sq.engaged)) return;
      if (!mounted && gun.mags.length < 1 && gun.mag < gun.w.mag * (heavy ? 0.3 : 0.5)) return; const cz = mounted ? a.mount.z + 0.2 : 1.42, f = Math.max(0.3, (d - 2.4) / d), W = g.world;
      if (!W.los(a.lx, a.ly, cz, tx, ty, this.tgt && this.tgt.veh ? this.tgt.height - 0.2 : 1.0) && !W.los(a.lx, a.ly, cz, a.x + (tx - a.x) * f, a.y + (ty - a.y) * f, 1.25)) return;
      if (a.crouch && !mounted && this.coverLow) { if (a.supp < 0.6) this.peek = 0.9; return; } // antes de tirar, se incorpora
      area = true; if (gun.heat > 0.72 && this.burst <= 0) return;
    }
    if (this.reactT > 0) return;
    const tAng = Math.atan2(ty - a.ly, tx - a.lx); if (Math.abs(angDiff(tAng, a.aim)) > (mounted ? 0.06 : blind ? 0.4 : 0.12)) return;
    if (this.allyInLine(tx, ty)) return;
    const semi = gun.w.modes[0] === 'SEMI' && gun.w.modes.length === 1;
    if (mounted && a.mount.pick && a.mount.pick(this, dt, tx, ty, vis)) return;
    if (this.burst <= 0) {
      if (this.burstCD > 0) return;
      // muy suprimido: casi siempre se queda agachado en vez de asomarse a disparar
      if (a.supp > 0.4 && !blind && !mounted && RG.next() < Math.min(0.9, (a.supp - 0.3) * 1.5)) { this.burstCD = rnd(0.8, 1.6) * (0.6 + a.supp); return; }
      // fuera de la pantalla del jugador: la mayoría de las veces espera a acercarse o a que le vea
      if (unseen && RG.next() < (area ? 0.2 : 0.6)) { this.burstCD = rnd(1.2, 2.6); return; }
      // turno de tiro: si ya hay bastantes disparando a esa persona, espera
      const T = this.tgt; if (tease) { if (g.time < (this.tsN || 0)) return; this.tsK = (this.tsK || 0) + 1; if (this.tsK > 3) { this.tsK = 0; this.tsN = g.time + rnd(14, 26) * D(g).pause; return; } } // tres ráfagas de aviso y se calla un rato
      if (g.terr && d > 85 && (T || this.know)) zero(this, T || this.know.who || 0, tx, ty);
      if (!area && T && T.alive && !this.takeTurn(T)) { this.burstCD = rnd(0.5, 1.2); return; }
      if (area) { let n = 0; for (const m of sq.members) if (m !== this && m.a.alive && g.time - (m.supT ?? -9) < 0.5 && m.burst > 0) n++; if (n && g.time > (this.covT || 0) && RG.next() < 0.75) { this.burstCD = rnd(0.2, 0.6); return; } } // se turnan: mientras uno tira, el otro refresca
      // volver a encarar tras la pausa: la primera bala de cada ráfaga va menos fina; un objetivo nuevo, peor aún
      if (this.cRole === 'dm' && g.terr && d > 90) this.aimErr = 0.012 * D(g).aim; /* el tirador, de lejos, apunta con calma antes de cada disparo */ else this.aimErr = Math.max(this.aimErr, (T && T !== this._aimT ? 0.16 : 0.06) * D(g).aim); this._aimT = T;
      this.burst = semi ? 1 : area ? (heavy ? (gun.w.id === 'rpk' ? RG.int(5, 10) : RG.int(8, 18)) : RG.int(2, 4)) : heavy ? RG.int(mounted ? 9 : 6, mounted ? 22 : 14) : blind ? RG.int(4, 9) : a.downed ? 1 : this.role === 'leader' ? RG.int(2, 4) : RG.int(3, 7); if (this.sk > 0.3 && !mounted) this.burst = Math.max(1, Math.round(this.burst * (1 - 0.45 * Math.min(1, shaken(this)))));
      this.peek = 0.8; this.burstCD = 0;
    }
    if (gun.cd > 0) return;
    if (a.speed > 0.5) this.aimErr = Math.max(this.aimErr, 0.1);
    this.aimErr = Math.max((0.012 / this.skill + a.supp * 0.13) * D(g).aim, this.aimErr - dt * 0.35 * this.skill);
    let spread = mounted ? a.w.hip * 1.2 + this.aimErr * 0.5 : this.cRole === 'dm' ? a.w.ads * 2 + this.aimErr * 0.35 : a.w.hip * 0.5 + this.aimErr + d * 0.0005 + (a.speed > 0.5 ? 0.045 : 0);
    spread += (vis ? 0 : 0.035) + (a.downed ? 0.06 : 0) + gun.bloom * 0.7;
    // a distancia: el blanco es pequeño, se mueve y el error crece mucho (no hay mira telescópica salvo el SVD)
    // Más allá de 90 m ya no crece el ángulo: lo que manda es lo centrado que esté el tiro, que mejora ráfaga a ráfaga si el blanco no se mueve
    { const c0 = (this.cRole === 'dm' ? 0.022 : mounted ? 0.035 : 0.05) * D(g).aim, far = !g.terr || d <= 90 ? (d / 100) ** 2 * c0 : 0.81 * (this.cRole === 'dm' ? c0 * 0.55 : c0) * (90 / d) * 1.2 * zeroK(this) * (tease ? 2.2 : 1), V = this.tgt;
      const latV = V && vis ? Math.abs(-V.vx * Math.sin(tAng) + V.vy * Math.cos(tAng)) : 0; spread += far + latV * 0.008 * Math.min(1, d / 25); }
    if (unseen) spread += 0.025; if (this.sk && !mounted) spread += 0.03 * Math.min(1.2, shaken(this)) + (a.health.armFactor() - 1) * 0.012; // el dolor y un brazo tocado
    if (blind) spread = 0.13 + RG.next() * 0.05; if (area) { spread = Math.min(spread, (0.028 + 0.5 / Math.max(12, d)) * (g.terr && d > 85 ? 1.9 * zeroK(this) * (tease ? 1.8 : 1) : 1)); this.supT = g.time; }
    const T = this.P;
    if (a.fire(spread, vis && T ? T.aimZFrom(a) : 1.1, d, !(vis && T))) {
      if (sq.ambush && !sq.engaged) { this.voiceT = 0; this.say('ambush_go', 1); }
      this.burst--; sq.engaged = true; sq.ambush = false; if (T && T._shooters && T._shooters.has(this)) { T._shooters.set(this, g.time); g._teamShooters?.set(this, g.time); }
      if (this.burst <= 0) { this.posBursts++; this.burstCD = ((semi ? rnd(1.3, 2.6) : area ? (heavy ? rnd(0.35, 0.9) : rnd(0.9, 1.8)) : heavy ? rnd(0.25, 0.6) : rnd(0.5, 1.3)) + a.supp * 1.0 + (a.downed ? 2.5 : 0) + (this.sk ? shaken(this) * 1.1 : 0)) * D(g).pause; }
    }
  }
  // ------------------------------------------------ coberturas por línea de visión
  findCover(thr, mode = 'hold', rmax = 14, around = null) {
    const a = this.a, W = this.g.world, ox = around ? around[0] : a.x, oy = around ? around[1] : a.y, flee = mode === 'flee', flank = mode === 'flank', back = mode === 'back', d0 = back ? dist(ox, oy, thr.x, thr.y) : 0;
    const tx = thr.x, ty = thr.y, base = Math.atan2(a.y - ty, a.x - tx), P = this.friendly ? this.L || this.g.player.a : null; let best = null;
    // detrás de un vehículo parado, sobre todo tras el motor
    const VC = this.g.vehicles.list.length ? this.g.vehicles.covers(ox, oy, tx, ty, rmax) : null; if (VC) for (const [x, y, eng] of VC) { const n = W.nearestNav(x, y, 0.6); if (n < 0) continue; const [cx, cy] = W.navXY(n); if (W.los(tx, ty, 1.5, cx, cy, 0.75) || this.squad.members.some((m) => m !== this && m.a.alive && dist(m.a.x, m.a.y, cx, cy) < 1.4)) continue; const s = 3.6 + (eng ? 1 : 0) - dist(ox, oy, cx, cy) * 0.12; if (!best || s > best.s) best = { x: cx, y: cy, s, low: true }; }
    const vet = this.vet || 0; for (let i = 0, I = 30 + Math.round(vet * 26); i < I; i++) { // con experiencia se miran más sitios
      const ang = rnd(0, Math.PI * 2), r = rnd(around ? 0.5 : 2.5, rmax), x = ox + Math.cos(ang) * r, y = oy + Math.sin(ang) * r;
      const n = W.nearestNav(x, y, 3); if (n < 0) continue;
      const [cx, cy] = W.navXY(n);
      const dT = dist(cx, cy, tx, ty); if (dT < 5) continue;
      const score = (low, shoot) => { let s = (low ? 3 : 2) + (shoot ? 1.2 + vet * 0.8 : 0) - dO * 0.12 - (dT > 45 ? 1.5 : 0) + (indoor ? 0.8 : 0); if (flank) s += fl; if (flee) s += dT * 0.12 - (low ? 1.5 : 0); if (back) s += clamp((dT - d0) * 0.14, -4, 1) - (dT - d0 > 11 ? 1.6 : 0); for (let k = 0; k < crowd; k++) s -= 2 + vet; return s; };
      const dO = dist(ox, oy, cx, cy); if (back && dO < 6) continue; const indoor = !this.friendly && W.indoor(cx, cy), fl = flank ? Math.abs(angDiff(Math.atan2(cy - ty, cx - tx), base)) / Math.PI * 4 : 0; let crowd = 0;
      for (const m of this.squad.members) if (m !== this && m.a.alive && dist(m.a.x, m.a.y, cx, cy) < 1.6) crowd++;
      if (P && dist(P.x, P.y, cx, cy) < 1.4) crowd++;
      // lo caro son las líneas de visión: solo se trazan si este punto, en el mejor de los casos, superaría al mejor hasta
      // ahora. El punto elegido es el mismo que comprobándolos todos
      if (best && Math.max(score(true, true), score(false, false)) <= best.s) continue;
      if (W.los(tx, ty, 1.5, cx, cy, 0.75)) continue; // ni agachado queda cubierto
      const low = W.los(tx, ty, 1.5, cx, cy, 1.45); if (best && score(low, low) <= best.s) continue;
      const sh = low && W.los(cx, cy, 1.55, tx, ty, 1.3); let s = score(low, sh); if (this.heavyW && !flee && !sh) s -= 2.2; let ex = 0; if (!this.friendly && dO > 4) for (const f of [0.2, 0.45, 0.75]) if (W.los(tx, ty, 1.5, ox + (cx - ox) * f, oy + (cy - oy) * f, 1.2)) { s -= 1.1; ex++; } if (!best || s > best.s) best = { x: cx, y: cy, s, low, ex }; // cruzar un claro a la vista del enemigo se paga caro
    }
    if (best) this.coverLow = best.low; return best;
  }
}

// ======================================================================================
// Escuadra aliada: obedece órdenes del operador (seguir en formación, mantener, moverse a un
// punto, suprimir una zona, reglas de enfrentamiento) y combate por su cuenta según esas reglas.
export const ORDERS = { clear: 'Limpiad el edificio', follow: 'Seguidme', hold: 'Mantened posición', move: 'Moveos', suppress: 'Fuego de supresión', regroup: 'Reagrupad', defend: 'Defended esa posición', mount: 'Subid al vehículo', dismount: 'Bajad', drive: 'Conducid hasta ahí', convoy: 'Seguidme con el vehículo', route: 'Recorred la ruta', patrol: 'Patrullad la ruta' };
// órdenes que se cumplen a bordo sin que el jefe suba: O.v es el vehículo
const CAR = new Set(['mount', 'drive', 'convoy']);
// ¿trabaja por su cuenta, lejos del jefe? (el detalle del mundo le acompaña)
export const alone = (m) => { const O = m.order; if (O && O.type === 'follow') return !!m.a.veh && m.L.veh !== m.a.veh; return !!O && O.type !== 'suppress' && (O.type !== 'hold' || !!O.def || !!O.far); };
const SLOTS = [[-2.0, 1.7], [-2.0, -1.7], [-3.9, 0.3], [-3.6, 2.9], [-3.6, -2.9], [-5.6, 1.1], [-5.6, -1.6], [-7.2, 0.2], [-7.0, 2.6]]; // cuña tras el operador (x atrás, y lateral)

const a0 = (W, a) => { const i = W.idx(a.x, a.y); return i >= 0 && W.bid[i]; };
const SHARED_CALL = new Set(['grenade_in', 'contact', 'man_down', 'target_down', 'rpg_in', 'bound']);
const R_CALM = ['Aquí estoy, tápame.', 'Rápido, por favor.', 'Gracias, aguanto.'];
export class FriendlyAI extends AI {
  constructor(game, actor, sp, squad, idx, name) {
    super(game, actor, Object.assign({ st: 'idle', dir: sp.dir || 0 }, sp), squad);
    this.friendly = true; this.idx = idx; this.name = name; this.order = { type: 'follow' }; this.roe = 'free';
    this.skill = rnd(1.0, 1.15); this.nightEyes = 1.7; // visión nocturna (NVG)
    this.state = 'follow'; this.goal = null; this.repathT = 0; this.engageT = -99; this.status = 'Siguiendo'; this.lastCall = -99;
  }
  // no se mete por puertas cerradas para colocarse: solo si se lo mandan, si el jefe está dentro o para salir de donde está
  goto(x, y, n) {
    const W = this.g.world, H = this.hop; if (H && this.path && dist(H.tx, H.ty, x, y) < 2.5 && this.g.time < H.t) return true; this.hop = null; W.doorCost = 16; let ok = super.goto(x, y, n); W.doorCost = 0; if (this.canHop && tryHop(this, x, y)) return true; if (!ok || ['move', 'clear', 'route', 'gun', 'mortar'].includes(this.order.type) || this.medTarget || this.supT || this.pullO || a0(W, this.a) || a0(W, this.L)) return ok;
    const D = this.g.doors; let px = this.a.x, py = this.a.y; for (const [qx, qy] of this.path) { const l = Math.hypot(qx - px, qy - py), k = Math.max(1, Math.ceil(l / 0.5)); for (let i = 1; i <= k; i++) { const u = px + (qx - px) * i / k, v = py + (qy - py) * i / k, d = D.nearest(u, v, 0.6); if (d && !d.open && d.kind === 'door' && u > d.rect[0] - 0.3 && u < d.rect[2] + 0.3 && v > d.rect[1] - 0.3 && v < d.rect[3] + 0.3) { this.path = null; return false; } } px = qx; py = qy; } return ok;
  }
  // por la ventana solo quien puede con ello, y nunca mientras limpia una casa en fila (eso va por la puerta)
  get canHop() { const a = this.a; return !a.downed && !a.hostage && !a.veh && !a.indoorOnly && this.order.type !== 'clear' && this.order.type !== 'gun' && this.order.type !== 'mortar' && a.health.legFactor() > 0.7 && !this.g.drag.of(a) && a.gun.reload < 0; }
  // los aliados no gritan en voz alta (van por radio) y no rompen su orden al entrar en combate
  say(kind, p = 1) { if (RG.next() > p || !this.a.alive) return 0; if (kind === 'pain') { if (this.voiceT > 0) return 0; this.voiceT = 1.5; return this.g.audio?.speak('varan', 'pain', this.a.x, this.a.y, this.idx + 1) || 0; } if (kind === 'downed') { this.callout('¡Estoy caído! ¡Médico!', 'downed'); } return 0; }
  set(st) { if (st === 'wounded') { this.state = st; this.stateT = 0; this.path = null; } }
  enterCombat() { this.engageT = this.g.time; }
  receive(know) { if (!this.know || !this.know.seen) this.know = know; }
  attention() { return this.state === 'combat' || this.cov ? 3.2 : 1.9; }
  // jefe al que se sigue: el jugador que dio la última orden (si sigue vivo) o, si no, el primero en pie
  get L() { const q = this.g.lead && this.g.lead.a, l = q && q !== this.a ? q : this.leaderA; if (l && l.alive && !l.gone) return l; const H = this.g.humans; return (H && (H.find((h) => h.alive && !h.gone && !h.k9) || H.find((h) => h.alive && !h.gone))) || this.g.player.a; }
  // o: { v: vehículo, pts: ruta, loop: ida y vuelta, k y n: qué puesto le toca y entre cuántos se reparten }
  command(type, x, y, by, o = {}) {
    if (by && type !== 'roe' && type !== 'suppress' && type !== 'clear') this.leaderA = by; const far = x !== undefined && !this.g.world.loadedAt(x, y) ? 1 : 0;
    const P = by || this.L;
    if (type === 'roe') { this.roe = this.roe === 'free' ? 'hold' : 'free'; return; }
    { const M = this.a.mount; if (M && !M.v && type !== 'gun' && type !== 'suppress') { if (type === 'hold' && this.order.type === 'gun') return; M.dismount(); } } // «mantened» no saca de su arma a quien la está sirviendo
    if (type === 'gun') { this.order = { type, id: o.id, x, y }; this.path = null; this.pick = null; this.repathT = 0; this.gunN = 0; if (this.a.mort) this.g.fires.leave(this.a); return; }
    if (type !== 'mortar' && this.a.mort) this.g.fires.leave(this.a); if (type === 'mortar') { this.order = { type, id: o.id, x, y }; this.path = null; this.repathT = 0; return; }
    if (type === 'suppress') { this.order = { type, x, y, t: this.g.time + 9, prev: this.order.type === 'suppress' ? this.order.prev : this.order }; this.path = null; return; }
    if (CAR.has(type)) { this.order = { type, v: o.v, x, y, pts: o.pts, loop: o.loop, back: o.back, t0: this.g.time }; this.path = null; this.pick = null; this.repathT = 0; return; }
    if (type === 'dismount') { if (this.a.veh || this.a.trans || CAR.has(this.order.type)) { this.order = { type: 'out' }; this.path = null; } return; }
    if (type === 'route') { this.order = { type, pts: o.pts.map((p) => p.slice()), i: 0, loop: o.loop }; this.path = null; this.repathT = 0; return; }
    if (type === 'defend') { const ang = P.aim + (o.k || 0) * Math.PI * 2 / (o.n || 1); this.order = { type: 'move', def: 1, far, x, y, dir: ang, cx: x, cy: y }; if (!far) this.guard(); this.path = null; this.repathT = 0; return; }
    if (type === 'move') { const off = [[0, 0], [1.4, 0.9], [-1.4, 0.9], [0, 1.8], [1.5, 2.7], [-1.5, 2.7]][this.idx % 6]; const ang = Math.atan2(y - P.y, x - P.x), c = Math.cos(ang), s = Math.sin(ang);
      const gx = x - c * off[1] - s * off[0], gy = y - s * off[1] + c * off[0]; const nn = this.g.world.nearestNav(gx, gy, 6); const pt = nn >= 0 ? this.g.world.navXY(nn) : [x, y];
      this.order = { type: 'move', x: pt[0], y: pt[1], dir: ang, far }; this.path = null; this.repathT = 0; return; }
    if (type === 'hold') { this.order = { type: 'hold', far: dist(this.a.x, this.a.y, P.x, P.y) > 90 ? 1 : 0, x: this.a.x, y: this.a.y, dir: P.aim }; this.path = null; return; }
    this.post = null; this.cq = null; if (type === 'clear') { const op = ClearOp.make(this.g, x, y, by); if (op) { this.order = { type: 'clear', op, t0: this.g.time }; op.join(this); this.path = null; this.repathT = 0; this.leaderA = by || this.leaderA; return; } const R = clearRoute(this.g, x, y, P.x, P.y); if (!R) return; this.order = { type: 'clear', pts: R.pts, i: 0, t0: this.g.time + this.idx * 1.1, pt: this.g.time }; this.path = null; this.repathT = 0; this.leaderA = by || this.leaderA; return; }
    this.order = { type: type === 'regroup' ? 'follow' : type, fast: type === 'regroup' }; this.path = null; this.repathT = 0;
  }
  // puesto de defensa: a cubierto, a pocos metros del centro y mirando hacia fuera en la dirección que le toca
  guard() {
    const O = this.order, W = this.g.world, c = Math.cos(O.dir), s = Math.sin(O.dir), ex = O.cx + c * 30, ey = O.cy + s * 30; let b = null;
    for (let r = 1.5; r <= 7; r += 1.1) for (const q of [0, 0.35, -0.35, 0.7, -0.7]) { const x = O.cx + Math.cos(O.dir + q) * r, y = O.cy + Math.sin(O.dir + q) * r, n = W.nearestNav(x, y, 0.8); if (n < 0) continue; const [px, py] = W.navXY(n), k = (W.los(ex, ey, 1.5, px, py, 0.75) ? 0 : 3) + (W.los(ex, ey, 1.5, px, py, 1.5) ? 2 : 0) - Math.abs(r - 4) * 0.25 - Math.abs(q) * 0.4 - (W.los(O.cx, O.cy, 1.4, px, py, 1.4) ? 0 : 2); if (!b || k > b.k) b = { x: px, y: py, k }; }
    if (!b) { const n = W.nearestNav(O.cx, O.cy, 12); if (n >= 0) { const [x, y] = W.navXY(n); b = { x, y }; } } if (b) { O.x = b.x; O.y = b.y; }
  }
  // puesto en la formación alcanzable EN LÍNEA RECTA desde el operador (misma estancia): si la cuña
  // cae al otro lado de una pared, se acorta o se prueba otro lado; nunca un punto que obligue a rodear el edificio
  slot() {
    const P = this.L, W = this.g.world, mv = Math.hypot(P.vx, P.vy) > 0.6 ? Math.atan2(P.vy, P.vx) : P.aim, c = Math.cos(mv), s = Math.sin(mv), o0 = SLOTS[this.idx % SLOTS.length], wide = this.freed || a0(W, P) || a0(W, this.a) ? 1 : 1.75, o = [o0[0] * wide, o0[1] * wide];
    const pc = W.nearestNav(P.x, P.y, 3); if (pc < 0) return [this.a.x, this.a.y];
    const reach = (ox, oy) => { for (const f of [1, 0.72, 0.48, 0.3]) { const x = P.x + (ox * c - oy * s) * f, y = P.y + (ox * s + oy * c) * f, n = W.navCell(x, y);
      if (W.nav[n] && W.navLine(pc, n) && W.los(P.x, P.y, 0.7, x, y, 0.7)) return [x, y]; } return null; };
    for (const [ox, oy] of [[o[0], o[1]], [o[0], -o[1]], [o[0] * 0.8, 0], [0.4, o[1] * 0.8], [0.4, -o[1] * 0.8], [-0.9, 0.9 * (this.idx % 2 ? 1 : -1)]]) { const r = reach(ox, oy); if (r) return r; }
    return [this.a.x, this.a.y];
  }
  pathLen(p) { let L = 0, x = this.a.x, y = this.a.y; for (const q of p) { L += Math.hypot(q[0] - x, q[1] - y); x = q[0]; y = q[1]; } return L; }
  // ¿ruta absurda? (dar la vuelta a la casa para avanzar dos metros)
  sane(tx, ty) { if (!this.path) return true; const d = dist(this.a.x, this.a.y, tx, ty), L = this.pathLen(this.path); return L < Math.max(9, d * 2.6); }
  plan(o) { return treatPlan(o.health, this.a.inv, { down: o.downed, field: 1 }); }
  canHelp(o) { return !!this.plan(o) || (o.downed && canStand(o.health)); }
  // paciente más urgente del equipo (médico)
  findPatient() {
    const a = this.a, g = this.g, lay = this.role !== 'medic'; let best = null, bs = 0; if (lay) fallen(g);
    const own = [...(g.humans || [this.L]), ...g.squad.map((m) => m.a)], n = own.length; // y, si están cerca, los heridos de otras unidades propias
    for (const [k, o] of own.concat((g.troops || []).map((q) => q.a)).entries()) {
      if (o === a || !o.alive || o.gone || o.asleep || (k >= n && !o.downed)) continue; const H = o.health, d = dist(a.x, a.y, o.x, o.y); if (d > (k < n ? 40 : 24)) continue; if (lay && (!o.downed || d > 26 || taken(g, o, this, 1))) continue; // sin ser médico, solo a los caídos de los que no se ocupa nadie
      let sc = (o.downed ? 100 : 0) + (H.bleeds.some((b) => b.heavy) ? 80 : 0) + (H.bleeds.length ? 40 : 0) + (H.blood < 3900 ? 30 : 0) + (H.frac.size ? 15 : 0) + (['legL', 'legR', 'armL', 'armR'].some((p) => H.destroyed(p)) ? 20 : 0) + (H.p.thorax < 40 ? 25 : 0) - (k >= n ? 35 : 0);
      if (sc <= 0 || !this.canHelp(o) || (!lay && !mine(g, o, this, 1))) continue; /* si ya va otro médico, este se ocupa de otro herido o sigue a lo suyo */ sc -= d * 0.8; if (sc > bs) { bs = sc; best = o; }
    }
    return best;
  }
  nameOf(o) { if (o === this.g.player.a) return 'ti'; if (o.human && this.g.net) return this.g.net.nameOf(o); const m = this.g.squad.find((q) => q.a === o); return m ? m.name : 'un compañero'; }
  // le disparan: aunque no vea a nadie, sabe por dónde vienen las balas (con más error cuanto más lejos)
  firedOn(o) {
    const t = this.g.time, k = this.know; this.fireT = t; if (k && k.seen && t - k.t < 3) return; if (k && !k.seen && t - k.t < 8 && dist(k.x, k.y, o.x, o.y) < 12) { k.t = t; return; } const a = this.a, d = dist(a.x, a.y, o.x, o.y), e = Math.min(9, 1 + d * 0.1), an = rnd(0, 6.283);
    this.know = { x: o.x + Math.cos(an) * e, y: o.y + Math.sin(an) * e, vx: 0, vy: 0, t, seen: false, conf: 0.6 }; for (const m of this.g.squad) if (m !== this && m.a.alive && m.friendly && (!m.know || t - m.know.t > 6)) m.know = this.know;
  }
  // ¿cubierto de k? (agachado, con el tronco tapado)
  covered(k, x = this.a.x, y = this.a.y) { return !this.g.world.los(k.x, k.y, 1.5, x, y, 0.75); }
  // sitio con tiro a k cerca de donde está: mejor uno donde al agacharse quede tapado
  firePost(k, r, cx, cy) {
    const W = this.g.world, a = this.a; let b = null; for (let i = 0, I = 18 + Math.round((this.vet || 0) * 16); i < I; i++) { const an = rnd(0, 6.283), q = rnd(0.6, r), n = W.nearestNav(cx + Math.cos(an) * q, cy + Math.sin(an) * q, 1); if (n < 0) continue; const [x, y] = W.navXY(n); if (!W.los(x, y, 1.5, k.x, k.y, 1.2) || this.g.squad.some((m) => m !== this && m.a.alive && dist(m.a.x, m.a.y, x, y) < 1.3)) continue; const low = this.covered(k, x, y), s = (low ? 3 : 0) - dist(a.x, a.y, x, y) * 0.35; if (!b || s > b.s) b = { x, y, s, low }; }
    if (b) this.coverLow = b.low; return b;
  }
  // combate: a cubierto cerca del puesto que le toca, asomarse a tirar, agacharse a recargar y cambiar de sitio. Devuelve true si se encarga
  tactics(t) {
    const a = this.a, g = this.g, O = this.order, k = this.know, P = this.L, hot = t - (this.fireT ?? -99) < 3.5 || a.supp > 0.3, sees = this.visible && this.tgt && this.tgt.alive; if (sees && this.roe === 'free') this.engageT = t;
    if (O.type === 'suppress' || O.type === 'clear' || O.type === 'out' || !k || !(hot || t - this.engageT < 4) || (t - k.t > 9 && !hot)) { this.cov = null; this.peekT = 0; return false; }
    // hasta dónde puede apartarse: del jefe si le sigue, del puesto si lo tiene; en marcha, de donde esté
    const go = O.type === 'move' && dist(a.x, a.y, O.x, O.y) > 1.5, [cx, cy, R] = O.type === 'follow' ? [P.x, P.y, g.cmd ? 4.5 : a0(g.world, P) ? 9 : 16] : go || O.type === 'route' || O.type === 'mount' || O.x === undefined ? [a.x, a.y, 7] : [O.x, O.y, O.def ? 4.5 : 7];
    if (O.type === 'follow' && (O.fast || dist(a.x, a.y, P.x, P.y) > LEASH || (dist(a.x, a.y, P.x, P.y) > (this.freed ? 6 : P.speed > 2 ? 11 : 17) && !hot))) { this.cov = null; return false; }
    // con un sitio al que ir, se avanza a saltos: mientras unos corren, otros tiran
    if (g.lead && g.lead.a === a && t < g.lead.push && O.type === 'move' && !O.def) { this.cov = null; return false; } // al mando y rompiendo el contacto: corre, no se queda clavado
    if ((go || O.type === 'route') && a.supp < 0.6 && (((t / 3.5) | 0) + this.idx) % 2 === 0) { this.cov = null; const b = (t / 3.5) | 0; if (this.bndT !== b) { this.bndT = b; if (sees && RG.next() < 0.35) this.callout('¡Me muevo, cubridme!', 'bound'); } return false; }
    const C = this.cov, safe = this.covered(k), at = !C || dist(a.x, a.y, C.x, C.y) < 0.9; if (C && at && this.path) this.path = null;
    if (this.path && C) { this.state = 'reposition'; this.status = 'A cubierto'; return true; }
    // sin cobertura, o la que tiene ya no le tapa, o le tienen fijado en ella: buscar otra
    const hurt = t - (this.hurtT ?? -99) < 1, pinned = safe && hurt; if ((!safe && (!C || hurt || t - C.t > (C.open ? 4 : 6) * (1 - 0.4 * (this.vet || 0)))) || pinned) { if (t - (this.covT ?? -9) > (hurt ? 1 : 2.5) * (1 - 0.5 * (this.vet || 0))) { this.covT = t; const nr = Math.min(R, 5), near = dist(a.x, a.y, cx, cy) < R ? this.findCover(k, 'hold', nr, [a.x, a.y]) : null, c = near && dist(near.x, near.y, cx, cy) < R + 1 ? near : this.findCover(k, 'hold', R, [cx, cy]); if (c && dist(c.x, c.y, a.x, a.y) > 0.8 && !(g.cmd && !g.cmd.ok(c.x, c.y, this)) && this.goto(c.x, c.y)) { this.cov = { x: c.x, y: c.y, low: c.low, t }; this.peekT = 0; this.state = 'reposition'; this.status = 'A cubierto'; if (hot && RG.next() < 0.3) this.callout('¡Me cubro!', 'moving'); return true; }
        // nada que tape cerca: al menos, no quedarse plantado en la línea de tiro
        if (hot) { const an = Math.atan2(a.y - k.y, a.x - k.x), s = RG.next() < 0.5 ? 1 : -1, n = g.world.nearestNav(a.x + Math.cos(an + s * 1.35) * 4.5, a.y + Math.sin(an + s * 1.35) * 4.5, 2); if (n >= 0) { const [x, y] = g.world.navXY(n); if (dist(x, y, cx, cy) < R + 3 && !(g.cmd && !g.cmd.ok(x, y, this)) && this.goto(x, y)) { this.cov = { x, y, open: 1, t }; this.state = 'reposition'; this.status = 'Buscando cobertura'; return true; } } } } }
    this.state = 'combat'; this.status = sees ? 'En contacto' : hot ? 'Bajo fuego' : 'Cubriendo'; const gun = a.gun, left = gun.mag + gun.chamber;
    // recargar antes de quedarse seco, a cubierto y con un momento de calma
    if (!sees && left < gun.w.mag * 0.4 && gun.reload < 0 && !gun.w.pellets && gun.mags.length && t - this.lastSeen > 1.2 && a.startReload()) this.callout('¡Recargando!', 'reload');
    // desde donde está no hay tiro (muro alto, esquina): asomarse a un sitio que sí lo tenga
    if (safe && !sees && a.supp < 0.45 && gun.reload < 0 && t - Math.max(this.lastSeen ?? -9, this.postT ?? -9) > 1.6 && !g.world.los(a.x, a.y, 1.5, k.x, k.y, 1.2)) { this.postT = t; const c = this.firePost(k, Math.min(R, 6), a.x, a.y); if (c && dist(c.x, c.y, cx, cy) < R + 3 && !(g.cmd && !g.cmd.ok(c.x, c.y, this)) && this.goto(c.x, c.y)) { this.cov = { x: c.x, y: c.y, low: c.low, open: !c.low, t }; this.state = 'reposition'; this.status = 'Tomando posición'; } }
    return true;
  }
  // médico: va hasta el herido y le aplica lo que necesite, por orden de urgencia
  // municionero: busca a quien va corto de munición (compañeros y jugadores de esta máquina) y se la lleva
  // va corto y hay un vehículo propio parado cerca con lo suyo en el maletero: se acerca, lo abre y coge
  trunkThink(t) {
    const a = this.a, C = this.g.cargo, stop = (n) => { const T = this.tkT; this.tkT = null; this.tkN = t + n; if (T && T.go) C.open(a, T.v, false); if (a.act && a.act.type === 'trunk') a.act = null; return false; }; let T = this.tkT;
    if (!T) { if (t < (this.tkN || 0)) return false; this.tkN = t + 3; const b = C.forAmmo(a); if (!b) return false; T = this.tkT = { v: b.v, B: b.B, t }; this.callout('Cojo munición del vehículo.'); }
    if (!C.can(T.v, a) || t - T.t > 25 || !T.B.grid.items.some((it) => suits(it, a))) return stop(12); const [x, y] = C.stand(T.v), [fx, fy] = C.at(T.v); this.state = 'follow';
    if (T.go) { this.status = 'Cogiendo munición'; a.aim = Math.atan2(fy - a.y, fx - a.x); if (!a.act) a.gesture('trunk'); if (t - T.go > 3) { const n = C.take(a, T.B); stop(20); if (n) this.callout('Munición repuesta.'); } return true; }
    this.status = 'Al vehículo'; if (dist(a.x, a.y, x, y) < 0.75) { this.path = null; T.go = t; C.open(a, T.v, true); } else if (!this.path || this.repathT <= t) { this.goto(x, y); this.repathT = t + 1.5; } return true;
  }
  supplyThink(t) {
    const a = this.a, g = this.g;
    const asked = this.supAsk > t; if (!this.supT || !this.supT.alive || this.supT.veh || (!asked && !lowAmmo(this.supT)) || !canSupply(a, this.supT, asked)) { this.supT = null; this.supAsk = 0; if (a.role !== 'ammo') return false;
      if (t - (this.supScanT || -9) > 1.5) { this.supScanT = t; let best = null, bd = 30; for (const o of [...(g.humans || [g.player.a]), ...g.squad.map((m) => m.a)]) { if (!o || o === a || o.gone || !o.alive || !lowAmmo(o) || !canSupply(a, o) || g.ai.some((q) => q !== this && q.supT === o && q.a.alive)) continue; const d = dist(a.x, a.y, o.x, o.y); if (d < bd) { bd = d; best = o; } }
        if (best) { this.supT = best; this.callout(best === g.player.a ? 'Voy, te llevo munición.' : `Le llevo munición a ${this.nameOf(best)}.`); } } }
    const M = this.supT; if (!M) return false;
    const d = dist(a.x, a.y, M.x, M.y);
    if (d > 1.4 && !canToss(g, a, M)) { this.state = 'reposition'; this.status = 'Munición a ' + this.nameOf(M); if (!this.path || this.repathT <= t) { this.goto(M.x, M.y); this.repathT = t + 1; } return true; }
    if (M.human && M.speed > 0.6) { this.status = 'Quédate quieto'; this.path = null; if (t - this.lastCall > 6) { this.lastCall = t; this.callout('Quieto, que te paso munición.'); } return true; }
    if (a.busy) return true;
    this.path = null; this.status = 'Pasando munición'; a.aim = Math.atan2(M.y - a.y, M.x - a.x);
    give(g, a, M, () => { if (!M.alive || !a.alive) return; const n = supply(g, a, M); if (n) { this.callout(M === g.player.a ? 'Toma, munición.' : `${this.nameOf(M)}, munición.`); if (M === g.player.a) g.hud?.toast(`${this.name} te ha pasado ${n} ${n > 1 ? 'cargadores o cajas' : 'cargador o caja'}`); } this.supT = null; this.supAsk = 0; });
    return true;
  }
  pullThink(t) {
    const a = this.a, g = this.g, V = g.vehicles; if (!V || !V.list.length) return false; if (t < (this.pullN || 0) && !this.pullO) return false; this.pullN = t + 0.7; const ok = (o) => o && o.alive && o.downed && o.veh && !o.pull && o.veh.speed < 1 && !o.veh.asleep; let o = this.pullO; if (!ok(o)) { o = this.pullO = null;
      for (const q of [...(g.humans || [this.L]), ...g.squad.map((m) => m.a)]) { if (!ok(q) || q === a) continue; const d = dist(a.x, a.y, q.x, q.y); if (d > 40) continue; const M = g.squad.filter((m) => m.a.alive && !m.a.downed && !m.a.veh).sort((p, r) => dist(p.a.x, p.a.y, q.x, q.y) - dist(r.a.x, r.a.y, q.x, q.y))[0]; if (M === this) { o = this.pullO = q; this.callout(`Saco a ${this.nameOf(q)} del vehículo.`, 'medic_go'); break; } } } if (!o) return false;
    const C = V.casualty(a); if (C && C.o === o) { this.path = null; this.state = 'reposition'; this.status = 'Sacando a ' + this.nameOf(o); if (V.askPull(a, C)) this.pullO = null; return true; } const v = o.veh, p = v.over ? null : V.approach(a, v, o.seat), x = p ? p.x : v.x, y = p ? p.y : v.y; this.state = 'reposition'; this.status = 'Hacia ' + this.nameOf(o); if (!this.path || this.repathT <= t) { this.goto(x, y); this.repathT = t + 1; } return !!this.path;
  }
  // a una ametralladora en trípode, o a la de un vehículo: va, se pone detrás y ahí sigue hasta que le manden otra cosa. En un trípode, si le
  // llegan de cerca por donde el arma no gira, la suelta, se defiende con la suya y luego vuelve
  gunThink(t) {
    const a = this.a, g = this.g, V = g.vehicles, M = g.emp(this.order.id), v = M && M.v, quit = (msg) => { if (a.mount && !a.mount.v) a.mount.dismount(); this.order = { type: 'follow' }; this.path = null; if (msg) this.callout(msg); return false; };
    if (!M || M.off || (v && (v.dead || v.over || v.away || v.fire > 0.2))) return quit('Esa arma ya no se puede usar.'); if (a.trans) { this.path = null; this.status = a.trans.d < 0 ? 'Bajando' : 'Subiendo'; return true; }
    const on = a.mount === M; if (!on && M.user && M.user.alive) return quit('Ya hay alguien en esa arma.');
    if (on) {
      this.path = null; const T = this.visible && this.tgt; if (T && this.roe === 'free') this.engageT = t; this.state = T || (this.know && t - this.engageT < 3) ? 'combat' : 'hold'; this.status = T ? 'En contacto' : `En ${gunName(M)}`;
      if (!v && T && !M.covers(T.x, T.y) && dist(a.x, a.y, T.x, T.y) < 22) { M.dismount(); this.gunN = t + 9; return false; }
      if (T && this.voiceT <= 0 && t - this.lastCall > 8) { this.lastCall = t; this.callout('¡Contacto!', 'contact'); } return true;
    }
    if (t < (this.gunN || 0) || (!v && this.visible && this.tgt && dist(a.x, a.y, this.tgt.x, this.tgt.y) < 14)) { this.path = null; this.status = 'En contacto'; return false; } if (a.mount && !a.mount.v) a.mount.dismount(); this.state = 'reposition'; this.status = `Hacia ${gunName(M)}`;
    if (v) {
      const s = v.def.seats.findIndex((q) => q.gun === M.k); if (a.veh === v) { this.path = null; if (v.def.seats[a.seat].to.includes(s)) V.shift(a, s); else if (v.speed < 1.2) V.leave(a); return true; } if (a.veh) { if (a.seat === 0) a.veh.pilot = null; if (a.veh.speed < 1.2) V.leave(a); return true; }
      if (v.speed > 3) { this.path = null; this.status = 'Esperando el vehículo'; return true; } const p = V.approach(a, v, s); if (!p) { this.gunX = this.gunX || t; if (t - this.gunX > 8) { this.gunX = 0; return quit('No puedo subir a ese vehículo.'); } return true; } this.gunX = 0;
      if (dist(a.x, a.y, ...v.toWorld(...v.def.access[p.k].out)) < 1.5) { this.path = null; V.board(a, v, p.k, s); } else if (!this.path || this.repathT <= t) { this.goto(p.x, p.y, 60000); this.repathT = t + 1; } return true;
    }
    if (a.veh) { if (a.seat === 0) a.veh.pilot = null; if (a.veh.speed < 1.2) V.leave(a); this.path = null; return true; }
    const [sx, sy] = M.seatRest; if (dist(a.x, a.y, sx, sy) < 0.8) { this.path = null; a.act = a.act && a.act.soft ? null : a.act; if (!a.busy && M.mount(a)) this.callout(`En posición con ${gunName(M)}.`, 'ack_hold'); } else if (!this.path || this.repathT <= t) { this.goto(sx, sy, 60000); this.repathT = t + 2; if (!this.path && dist(a.x, a.y, sx, sy) > 1.6 && (this.gunX = (this.gunX || 0) + 1) > 4) { this.gunX = 0; return quit('No veo cómo llegar a esa arma.'); } } return true;
  }
  // al mortero: va, lo sirve y espera peticiones. Solo lo deja si le mandan otra cosa o si tiene al enemigo encima
  mortarThink(t) {
    const a = this.a, F = this.g.fires, M = F.get(this.order.id); if (!M || M.dead || (M.user && M.user !== a)) { this.order = { type: 'follow' }; return false; } if (a.mort) { this.path = null; if (this.visible && this.tgt && dist(a.x, a.y, this.tgt.x, this.tgt.y) < 30 && !M.tg) { F.leave(a); this.mortN = t + 8; return false; } this.state = 'hold'; this.status = M.tg || M.q.length ? 'Disparando el mortero' : `En el mortero, ${M.left} granadas`; return true; }
    if (t < (this.mortN || 0) && t - this.engageT < 4) return false; const [sx, sy] = M.seat, d = dist(a.x, a.y, sx, sy); this.state = 'reposition'; this.status = 'Hacia el mortero'; if (d < 1.1) { this.path = null; F.take(a, M); } else if (!this.path || this.repathT <= t) { this.goto(sx, sy, 60000); this.repathT = t + 2; } return true;
  }
  medicThink(t) {
    const a = this.a, P = this.L;
    if (!this.medTarget || !this.medTarget.alive || this.medTarget.gone || !this.canHelp(this.medTarget)) { this.medTarget = t - (this.medScanT || -9) > 1 ? (this.medScanT = t, this.findPatient()) : null; if (this.medTarget) this.callout(`Voy a por ${this.nameOf(this.medTarget)}.`, 'medic_go'); }
    const M = this.medTarget; if (!M) return false; if (!a.busy && !mine(this.g, M, this)) { this.medTarget = null; this.path = null; return false; } this.medLive = t;
    const d = dist(a.x, a.y, M.x, M.y);
    if (M.veh && M.downed && !M.pull) { const V = this.g.vehicles, C = V.casualty(a); if (C && C.o === M) { this.path = null; this.status = 'Sacando a ' + this.nameOf(M); V.askPull(a, C); return true; } }
    if (M.pull) { this.path = null; return true; }
    if (d > 1.25) { this.state = 'reposition'; this.status = 'Hacia ' + this.nameOf(M); if (!this.path || this.repathT <= t) { this.goto(M.x, M.y); this.repathT = t + 1; } return true; }
    if (M.human && M.speed > 0.6) { this.status = 'Quédate quieto'; this.path = null; if (t - this.lastCall > 6) { this.lastCall = t; this.callout('Quédate quieto, te curo.', 'medic_still'); } return true; }
    const pl = this.plan(M), up = () => { if (M.revived) { M.revived = false; this.callout(`${this.nameOf(M) === 'ti' ? 'Estás' : this.nameOf(M) + ' está'} en pie.`, 'revived'); } }; if (!pl) { if (!M.downed || a.busy) { this.medTarget = null; return false; } this.path = null; this.status = 'Levantando a ' + this.nameOf(M); a.aim = Math.atan2(M.y - a.y, M.x - a.x); lift(a, M, () => { if (M.alive && M.downed && canStand(M.health)) { M.downed = false; M.revived = true; up(); } }); return true; }
    this.path = null; this.status = 'Tratando a ' + this.nameOf(M);
    a.aim = Math.atan2(M.y - a.y, M.x - a.x);
    a.startTreat(M, pl.item, pl.part, (msg) => { if (msg) this.callout(`${this.nameOf(M) === "ti" ? "A ti" : this.nameOf(M)}: ${msg.charAt(0).toLowerCase() + msg.slice(1)}.`, 'treated'); up(); });
    return true;
  }
  think() {
    const a = this.a, g = this.g, P = this.L, t = g.time;
    if (this.state === 'wounded' && !a.downed) { this.state = 'follow'; this.callout('Estoy en pie.', 'up'); }
    if (this.state === 'wounded' || a.downed) { this.status = 'Caído'; this.propUp(); if (a.downed && !a.busy && this.stateT > 8 && canStand(a.health)) { a.downed = false; return; }
      if (!a.busy && a.health.bleeds.length && !this.visible) { const pl = treatPlan(a.health, a.inv); if (pl && (pl.med === 'tourniquet' || pl.med === 'bandage' || pl.med === 'hemostatic')) a.startTreat(a, pl.item, pl.part); } return; }
    if (a.busy) { if (a.act.type === 'bandage') this.status = 'Tratándose'; else if (a.act.type === 'aid') this.status = (a.act.supply ? 'Munición a ' : 'Tratando a ') + this.nameOf(a.act.target); return; }
    if (this.evadeT > t) { this.status = '¡Granada!'; this.state = 'reposition'; return; }
    // autotratamiento cuando nadie le dispara
    if ((a.health.bleeds.length || a.health.frac.size) && !this.visible && t - this.engageT > 2) { const pl = treatPlan(a.health, a.inv); if (pl && pl.med !== 'plasma') { this.path = null; if (a.startTreat(a, pl.item, pl.part)) { if (a.health.bleeds.length) this.callout('Me estoy tratando una herida.', 'self_treat'); return; } } }
    if (a.veh && this.order.type === 'suppress' && t > this.order.t) this.order = this.order.prev || { type: 'follow' };
    if (this.order.type === 'gun' && this.gunThink(t)) return;
    if (g.vehicles.list.length && this.ride(t)) return;
    if (this.order.type === 'mortar' && this.mortarThink(t)) return;
    if (a.tubes > 0 && !a.veh && this.atThink(t)) return;
    // el supresor del fusil, como el del jefe. Cuenta el que lleva puesto su fusil, no el arma que tenga en la mano: sacar la pistola no es una orden
    { const G = a.guns[0], Q = P.guns[0]; if (G && Q && !isPistol(G.id) && !isPistol(Q.id) && CAN.has(G.id) && CAN.has(Q.id) && !!G.sil !== !!Q.sil && !this.visible && t - this.engageT > 6 && !this.path && !a.mount && a.gun === G && t > 2 + this.idx * 0.7) a.startCan(); }
    if (g.night && !a.nvg && a.goggles && !a.act && t > 1.5 + this.idx * 0.8) a.toggleNvg(true); else if (!g.night && a.nvg && !a.act && g.clock) a.toggleNvg(false);
    // el láser infrarrojo, cuando lo lleva encendido el jefe o en cuanto hay algo a lo que apuntar
    { const G = a.primary; if (a.nvg && G && RAIL.has(G.id)) { if (G.las === undefined) G.las = 1; a.ir = this.visible || (P.irOn & 1) || t - this.engageT < 5 ? 1 : 0; } else a.ir = 0; }
    // un herido grave del equipo pasa por delante del combate si nadie apunta al médico. También lo busca en pleno tiroteo
    if (this.role === 'medic' && !this.medTarget && !this.visible && a.supp < 0.4 && !a.veh && t - (this.medScanT || -9) > 1) { this.medScanT = t; const o = this.findPatient(); if (o && (o.downed || o.health.bleeds.some((b) => b.heavy))) { this.medTarget = o; this.medLive = t; this.callout(`Voy a por ${this.nameOf(o)}.`, 'medic_go'); } }
    if (!(this.role === 'medic' && this.medTarget && !this.visible && a.supp < 0.4) && this.tactics(t)) { if (this.roe === 'free' && this.know && this.lob(t)) return; if (this.roe === 'hold' && this.status === 'En contacto') this.status = 'Alto el fuego'; if (this.visible && this.voiceT <= 0 && t - this.lastCall > 8) { this.lastCall = t; this.callout(this.tgt && this.tgt.veh && this.tgt.veh.def.body.ifv ? '¡Blindado enemigo, un BMP!' : '¡Contacto!', 'contact'); } return; }
    // compañero caído dentro de un vehículo parado: lo saca quien esté más cerca, y luego el médico lo atiende
    if (!this.visible && !a.veh && t - this.engageT > 1.5 && this.order.type !== 'suppress' && this.pullThink(t)) return;
    if (this.role === 'medic' && !this.visible && t - this.engageT > 1.5 && this.order.type !== 'suppress' && this.medicThink(t)) return;
    if (this.role !== 'medic' && !this.visible && !a.veh && a.supp < 0.4 && t - this.engageT > 3 && !['suppress', 'clear', 'mortar', 'gun', 'route'].includes(this.order.type) && this.medicThink(t)) return;
    if ((this.a.role === 'ammo' || this.supAsk > t) && !this.visible && t - this.engageT > 1.5 && this.order.type !== 'suppress' && this.order.type !== 'clear' && this.supplyThink(t)) return;
    if (!this.visible && !a.veh && t - this.engageT > 8 && (this.order.type === 'follow' || this.order.type === 'hold') && a.inv && this.trunkThink(t)) return; if (this.tkT) { this.tkT = null; this.tkN = t + 10; }
    if (this.go9 && g.k9.signal.heed(this, t)) return; // el perro ha encontrado algo y va con él
    // un rato sin novedad y el jefe parado: bebe, comprueba el arma, mira el plano o los prismáticos
    if (!this.visible && !this.path && !a.veh && t - this.engageT > 14 && a.speed < 0.1 && P.speed < 0.3 && a.supp < 0.05 && this.order.type !== 'clear') restless(this, a, t, a.indoor ? ['check', 'drink', 'wipe', 'stretch', 'watch', 'roll', 'dust'] : this.role === 'dmr' ? ['binos', 'check', 'drink', 'binos'] : this.idx === 0 ? ['map', 'binos', 'drink', 'check', 'watch', 'roll'] : ['check', 'drink', 'wipe', 'stretch', 'binos', 'lace', 'watch', 'roll', 'dust'], 18);
    // granadas: de mano a quien está a cubierto cerca; de 40 mm a posiciones lejanas (granadero)
    if (this.roe === 'free' && this.know && this.lob(t)) return;
    if (this.order.type === 'suppress' && t > this.order.t) { this.order = this.order.prev || { type: 'follow' }; }
    const contact = this.visible && this.tgt && this.roe === 'free';
    if (contact) this.engageT = t;
    const engaged = t - this.engageT < 2.5 && this.know;
    const O = this.order;
    if (O.type === 'follow' && g.cmd && !a.veh) g.cmd.follow(this, t, engaged);
    else if (O.type === 'follow') {
      let [sx, sy] = this.slot(), inLine = false; const dP = dist(a.x, a.y, P.x, P.y);
      // nunca delante del cañón del jefe: si está en su línea de tiro y apunta o dispara, se aparta a un lado
      { const c = Math.cos(P.aim), s = Math.sin(P.aim), rx = a.x - P.x, ry = a.y - P.y, along = rx * c + ry * s, perp = -rx * s + ry * c;
        if (along > 0.4 && along < 24 && Math.abs(perp) < 1.1 && (P.ads || t - (P.lastShot ?? -9) < 2.5)) { const sd = perp >= 0 ? 1 : -1, n = g.world.nearestNav(a.x - s * sd * 1.8, a.y + c * sd * 1.8, 3);
          if (n >= 0) { inLine = true; [sx, sy] = g.world.navXY(n); if (!this.fireLineT || t - this.fireLineT > 4) { this.fireLineT = t; this.repathT = 0; } } } }
      const dS = dist(a.x, a.y, sx, sy); this.slotD = dS;
      const Q = !this.freed && !O.fast && !engaged && !inLine ? followPost(this, t) : null;
      if (Q) { const d = dist(a.x, a.y, Q.x, Q.y); this.slotD = d; this.coverOK = false; if (d > 0.7 && !Q.ok) { this.state = 'reposition'; this.status = 'Tomando posición'; if (!this.path || this.repathT <= t) { if (!this.goto(Q.x, Q.y) || !this.sane(Q.x, Q.y)) { this.path = null; Q.x = a.x; Q.y = a.y; Q.ok = 1; Q.low = false; } this.repathT = t + 2; } } else { Q.ok = 1; this.path = null; this.state = 'follow'; this.status = 'Cubriendo'; } }
      else if (engaged && dP < 16) { this.state = 'combat'; this.status = 'En contacto'; if (this.path && dist(this.path[this.path.length - 1][0], this.path[this.path.length - 1][1], sx, sy) > 3) this.path = null;
        // en contacto se cubre enseguida (no espera a estar suprimido): la cobertura más cercana a su puesto
        if (!this.path && (a.supp > 0.2 || !this.coverOK) && this.repathT <= t) { this.coverOK = true; const c = this.findCover(this.know, 'hold', 3.5, [sx, sy]); if (c && dist(c.x, c.y, a.x, a.y) > 1) this.goto(c.x, c.y); this.repathT = t + 3; } }
      else { this.coverOK = false; this.state = dP > 12 || O.fast ? 'reposition' : 'follow'; this.status = O.fast ? 'Reagrupando' : 'Siguiendo'; const wide = !this.freed && !a0(g.world, P) && !O.fast;
        // cerca del operador y en la misma estancia: no se mueve por un cambio pequeño de la cuña
        const near = !inLine && dP < (wide ? 9 : 4.5) && dP > 1.1 && g.world.los(a.x, a.y, 0.7, P.x, P.y, 0.7) && P.speed < 0.6;
        if ((dS > (wide ? 3 : 1.6) || (inLine && dS > 0.4)) && !near && (this.repathT <= t || !this.path)) { this.goto(sx, sy); this.repathT = t + (dS > 6 ? 0.8 : wide ? 1.6 : 1.1); if (!this.sane(sx, sy) && dP < 10 && g.world.los(a.x, a.y, 0.7, P.x, P.y, 0.7)) { this.goto(P.x, P.y); if (!this.sane(P.x, P.y)) this.path = null; } }
        else if (dS < 0.9 || near) this.path = null;
        if (O.fast && dP < 3) this.order = { type: 'follow' }; }
    } else if (O.type === 'route') {
      const p = O.pts[O.i], [px, py] = [p[0] + (this.idx % 3 - 1) * 1.3, p[1] + (this.idx % 2) * 1.3], d = dist(a.x, a.y, px, py), n = O.pts.length; this.state = engaged ? 'combat' : 'reposition'; this.status = engaged ? 'En contacto' : O.loop ? 'Patrullando' : 'Siguiendo la ruta';
      if (d < 2.6 || (d < 9 && this.repathT <= t && !this.path && O.try > 2)) { O.try = 0; this.path = null; if (++O.i >= n) { if (O.loop) { O.pts.reverse(); O.i = 1; } else this.order = { type: 'hold', far: 1, x: a.x, y: a.y, dir: a.aim }; } }
      else if (engaged) this.path = null; else if (!this.path || this.repathT <= t) { if (!this.goto(px, py, 60000)) O.try = (O.try || 0) + 1; this.repathT = t + 2.5; }
    } else if (O.type === 'move' || O.type === 'hold') {
      // destino que no estaba cargado al dar la orden: al acercarse se elige el sitio exacto
      if (O.far && !O.set && g.world.loadedAt(O.x, O.y)) { O.set = 1; if (O.def) this.guard(); else { const n = g.world.nearestNav(O.x, O.y, 12); if (n >= 0) [O.x, O.y] = g.world.navXY(n); } this.path = null; }
      const d = dist(a.x, a.y, O.x, O.y);
      if (d > 0.8) { this.state = O.type === 'move' ? 'reposition' : 'follow'; this.status = 'Moviéndose'; if (!this.path || this.repathT <= t) { this.goto(O.x, O.y, 60000); this.repathT = t + 2.5; } }
      else { this.path = null; this.state = engaged ? 'combat' : 'hold'; this.status = engaged ? 'En contacto' : O.def ? 'Defendiendo' : O.type === 'move' ? 'En posición' : 'Manteniendo'; if (O.type === 'move') { O.type = 'hold'; } }
    } else if (O.type === 'suppress') { this.state = 'combat'; this.status = 'Suprimiendo'; this.path = null; }
    else if (O.type === 'clear' && O.op) { // en equipo (sim/clear.js)
      const q = O.op.think(this, t); this.cq = q; if (!q) { this.path = null; return; } const d = dist(a.x, a.y, q.x, q.y), far = !this.path || !this.path.length || dist(this.path[this.path.length - 1][0], this.path[this.path.length - 1][1], q.x, q.y) > 0.4;
      this.status = engaged && contact ? 'En contacto' : q.st || 'Limpiando'; if (d > 0.35) { this.state = 'reposition'; if (far || this.repathT <= t) { if (!this.goto(q.x, q.y, 60000)) this.repathT = t + 0.2; else this.repathT = t + 2; } } else { this.path = null; this.state = 'combat'; } }
    else if (O.type === 'clear') {
      // limpiar: en fila (uno detrás de otro, con un segundo de separación), estancia a estancia; si hay contacto, se combate
      if (t < O.t0) { this.path = null; this.state = engaged ? 'combat' : 'hold'; this.status = 'En fila'; }
      else if (O.i >= O.pts.length) { this.order = { type: 'hold', x: a.x, y: a.y, dir: a.aim }; this.status = 'Edificio despejado'; if (!this.g.squad.some((m) => m !== this && m.a.alive && m.order.type === 'clear')) { if (!this.g._clearSaid || t - this.g._clearSaid > 4) { this.g._clearSaid = t; this.callout('¡Edificio despejado!'); } } }
      else { const [px, py] = O.pts[O.i], d = dist(a.x, a.y, px, py);
        if (d > 6) O.pt = Math.max(O.pt, t - 3); if (d < 1.1 || t - O.pt > 7) { O.i++; O.pt = t; this.path = null; }
        else { this.state = engaged ? 'combat' : 'reposition'; this.status = engaged ? 'En contacto' : 'Limpiando ' + (O.i + 1) + '/' + O.pts.length; if (!this.path || this.repathT <= t) { this.goto(px, py, 60000); this.repathT = t + 1.5; } } }
    }
    if (this.roe === 'hold' && this.status === 'En contacto') this.status = 'Alto el fuego';
    if (this.visible && this.voiceT <= 0 && t - this.lastCall > 8) { this.lastCall = t; this.callout(this.tgt && this.tgt.veh && this.tgt.veh.def.body.ifv ? '¡Blindado enemigo, un BMP!' : '¡Contacto!', 'contact'); }
  }
  // ¿merece una granada? Solo un enemigo visto de verdad y en pleno combate, que lleve un rato en el mismo sitio donde las balas no
  // le llegan (o varios juntos), y sin nadie propio ni rehenes cerca. Devuelve cuántos hay ahí, o 0
  nadeSpot(k, t, safe) {
    const g = this.g, a = this.a, w = k.who; if (!k.seen || !w || !w.alive || w.downed || t - k.t > 6 || (w.ai && CALM[w.ai.state])) { this.nk = null; return 0; }
    if (!this.nk || dist(this.nk.x, this.nk.y, k.x, k.y) > 3) this.nk = { x: k.x, y: k.y, t }; const n = g.hostiles.reduce((q, h) => q + (h.a.alive && !h.a.downed && dist(h.a.x, h.a.y, k.x, k.y) < 5 && (h.a === w || g.squad.some((m) => m.dets && m.dets.has(h.a))) ? 1 : 0), 0);
    const dug = !g.world.los(a.x, a.y, 1.5, k.x, k.y, 0.9) || (w.mount && !w.veh); if (t - this.nk.t < (n > 1 ? 2.5 : 5) || !(dug || n > 1)) return 0; if (this.engageStart === undefined || t - this.engageStart < 5) return 0;
    for (const o of g.actors) if (o.alive && !isEnemy(a, o) && (dist(o.x, o.y, k.x, k.y) < safe || dist(o.x + (o.vx || 0) * 2, o.y + (o.vy || 0) * 2, k.x, k.y) < safe)) return 0; for (const m of g.squad) if (m.path && m.path.length && dist(m.path[m.path.length - 1][0], m.path[m.path.length - 1][1], k.x, k.y) < safe) return 0; return n;
  }
  // antitanque: vehículos con enemigos dentro (o el que le hayan señalado) y, con munición para ello, armas fijas y grupos atrincherados.
  // No dispara con nadie propio en el rebufo ni cerca del blanco. Devuelve true si se encarga
  atThink(t) {
    const a = this.a, g = this.g, W = g.world, X = g.explosives; if (this.rpgShot) { this.status = 'AT4'; this.state = 'combat'; this.path = null; return true; } let V = this.atV ? g.vehicles.get(this.atV) : null; if (this.atV && (!V || V.dead || V.fire > 0.5 || t > this.atT)) { if (V && (V.dead || V.fire > 0.5)) this.callout('Vehículo destruido.', 'target_down'); this.atV = 0; V = null; }
    const G = a.guns[a.tube]; if (!G || G.reload >= 0 || (this.roe === 'hold' && !V) || a.supp > 0.7 || t - (this.atL ?? -99) < (V ? 5 : 9) || t < (this.atN || 0)) return false; this.atN = t + 0.4;
    const sees = (v) => { const d = dist(a.x, a.y, v.x, v.y); if (d < 15 || d > 260) return false; const h = v.def.H * 0.6; for (const [l, s] of [[0, 0], [v.def.L * 0.4, 0], [-v.def.L * 0.4, 0]]) { const [x, y] = v.toWorld(l, s), k = (d - 2.6) / d; if (W.los(a.x, a.y, 1.5, a.x + (x - a.x) * k, a.y + (y - a.y) * k, h)) return true; } return false; }, foes = (v) => v.seats.some((o) => o && o.alive && isEnemy(a, o));
    let tg = null, want = null; if (V) { if (!sees(V)) { if (!this.path || t > (this.atG || 0)) { this.atG = t + 3; let b = null; for (let i = 0; i < 26; i++) { const an = rnd(0, 6.283), r = rnd(4, 38), n = W.nearestNav(a.x + Math.cos(an) * r, a.y + Math.sin(an) * r, 1.5); if (n < 0) continue; const [x, y] = W.navXY(n), d = dist(x, y, V.x, V.y); if (d < 18 || d > 230) continue; const k = (d - V.rad - 0.4) / d; if (!W.los(x, y, 1.5, x + (V.x - x) * k, y + (V.y - y) * k, V.def.H * 0.7)) continue; const s = r + (d < 30 ? 15 : 0); if (!b || s < b.s) b = { x, y, s }; } if (b) this.goto(b.x, b.y); else if (dist(a.x, a.y, V.x, V.y) > 60) this.goto(V.x, V.y); } this.state = 'reposition'; this.status = 'Buscando tiro'; return !!this.path; } tg = V; }
    else { let bs = 0; for (const v of g.vehicles.list) { if (v.asleep || v.dead || v.over || v.fire > 0.4 || !foes(v)) continue; const d = dist(a.x, a.y, v.x, v.y), known = v.seats.some((o) => o && g.squad.some((m) => m.dets && (m.dets.get(o) || 0) > 0.5)) || (d < 110 && (v.speed > 1 || t - (v.gunShot ?? -9) < 6)); if (!known || !sees(v)) continue; const s = 200 - d + (v.guns.some((M) => M.user) ? 120 : 0) + (v.def.body.armor ? 40 : 0); if (s > bs) { bs = s; tg = v; } } }
    let k = null; if (!tg) { k = this.know; if (!k || !k.who || t - this.engageT > 6 || dist(a.x, a.y, k.x, k.y) < 24 || dist(a.x, a.y, k.x, k.y) > 190 || !(this.nadeSpot(k, t, 12) >= 3 || (k.who.mount && !k.who.veh && t - k.t < 5))) return false; }
    // qué tubo: contra blindaje, HEAT; contra gente a cubierto, HEDP; y si detrás hay pared, el que no tiene rebufo
    const L = new Set(a.inv.ammoTypes(G.w)); if (G.chamber) L.add(G.ammo); const T = tg || k, ang = Math.atan2(T.y - a.y, T.x - a.x), back = X.wallBehind(a, ang) < 4 || W.indoor(a.x, a.y), O = tg ? (tg.def.body.armor ? ['at4heat', 'at4hedp'] : back ? ['at4cs', 'at4heat', 'at4hedp'] : ['at4heat', 'at4hedp', 'at4cs']) : ['at4hedp', 'at4cs']; want = O.find((q) => L.has(q) && !(back && ROCK[q].back)); if (!want) { if (O.some((q) => L.has(q))) this.atMove(t, ang, T); return !!this.path && this.status === 'Buscando sitio'; }
    if (g.actors.some((o) => o.alive && o !== a && !isEnemy(a, o) && dist(o.x, o.y, T.x, T.y) < 8) || this.allyInLine(T.x, T.y)) return false; if (ROCK[want].back && X.behind(a, ang, 7).some(([o]) => !isEnemy(a, o))) { if (t - (this.atC ?? -9) > 5) { this.atC = t; this.callout('¡Despejad detrás, rebufo!'); } this.atMove(t, ang, T); return this.status === 'Buscando sitio' && !!this.path; }
    if ((G.ammo !== want || !G.chamber) && !a.swapTube(want)) return false; this.atL = t; this.path = null; this.rpgShot = { x: T.x, y: T.y, gi: a.tube, t0: t, v: tg || null }; this.callout(want === 'at4cs' ? '¡AT4 fuera!' : '¡AT4, cuidado con el rebufo!', 'gl_out'); this.state = 'combat'; this.status = 'AT4'; return true;
  }
  // apartarse unos metros a un lado para tener detrás despejado
  atMove(t, ang, T) { const W = this.g.world, a = this.a; if (this.path && this.status === 'Buscando sitio') return; for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, r = 2.5 + i * 0.5, an = ang + s * (1.2 + rnd(0, 0.8)), n = W.nearestNav(a.x + Math.cos(an) * r, a.y + Math.sin(an) * r, 1); if (n < 0) continue; const [x, y] = W.navXY(n); if (W.indoor(x, y) || this.g.explosives.wallBehind({ x, y }, Math.atan2(T.y - y, T.x - x)) < 4.5 || this.g.explosives.behind({ x, y }, Math.atan2(T.y - y, T.x - x), 7).some(([o]) => o !== a)) continue; if (this.goto(x, y)) { this.state = 'reposition'; this.status = 'Buscando sitio'; return; } } }
  // granadas: devuelve true si acaba de lanzar una de mano. Entre todo el equipo, una cada 25 s como mucho
  lob(t) {
    const a = this.a, g = this.g, k = this.know; if (t - this.engageT > 6) this.engageStart = undefined; else if (this.engageStart === undefined) this.engageStart = t; if (t - (this.lobT ?? -9) < 0.5 || t - (g.sqNadeT ?? -99) < 25) return false; this.lobT = t; const d = dist(a.x, a.y, k.x, k.y);
    if (d > 10 && d < 26 && !this.visible && a.grenadeCount > 0 && !a.busy && !this.path && a.supp < 0.6 && g.world.los(a.x, a.y, 2.0, k.x, k.y, 1.1) && this.nadeSpot(k, t, 10)) { const an = rnd(0, 6.283), X = k.x + Math.cos(an) * 0.6, Y = k.y + Math.sin(an) * 0.6; if (g.explosives.lands(a, X, Y, 'frag', 2.5) && a.throwGrenade(X, Y, a.inv ? 'frag' : undefined)) { g.sqNadeT = this.grenT = t; this.callout('¡Granada fuera!', 'grenade_out'); return true; } }
    if (this.role === 'gren' && !this.glShot && d > 30 && d < 170 && !a.busy) { const G = a.primary && a.primary.gl; if (G && G.mag + G.chamber + G.mags.length > 0 && this.nadeSpot(k, t, 14) && g.world.los(a.x, a.y, 1.5, a.x + (k.x - a.x) * 0.85, a.y + (k.y - a.y) * 0.85, 1.2)) { this.glShot = { x: k.x, y: k.y }; this.glT = g.sqNadeT = t; } }
    return false;
  }
  // vehículos: sube cuando sube el jefe, baja cuando baja. Si le toca el volante y se le ordena moverse, conduce él
  ride(t) {
    const g = this.g, a = this.a, V = g.vehicles, P = this.L, O = this.order.type === 'suppress' && a.veh ? this.order.prev || { type: 'follow' } : this.order; if (a.trans) { this.path = null; this.status = a.trans.d < 0 ? 'Bajando' : 'Subiendo'; return true; }
    if (a.veh) {
      const v = a.veh, con = P.veh === v || (P.trans && P.trans.v === v), chofer = v.driver && v.driver.ai; this.path = null; this.state = this.know && t - this.engageT < 3 ? 'combat' : 'follow'; if (this.visible && this.tgt && this.roe === 'free') this.engageT = t;
      const own = CAR.has(O.type); if (v.dead || v.over || v.fire > 0.2 || (O.type === 'follow' && !con) || O.type === 'clear' || O.type === 'mortar' || O.type === 'out' || O.type === 'route' || (O.type === 'move' && (!chofer || O.def)) || (own && O.v !== v.id && V.get(O.v))) { this.status = 'Bajando'; if (a.seat === 0) v.pilot = null; if (v.speed < 1.2 || v.fire > 0.2) V.leave(a); return true; }
      if (own && this.crew(v, O, t)) return true;
      if (a.seat === 0) { if (own) { if (this.order === O) this.wheel(v, O, t); } else if (O.type === 'move') { if (!O.drv) { O.drv = 1; if (!V.driveTo(v, O.x, O.y)) this.callout('No veo camino hasta ahí.'); } this.status = v.pilot ? 'Conduciendo' : 'Al volante'; } else { if (O.type !== 'hold' || v.pilot) v.pilot = null; this.status = 'Al volante'; } } else { this.status = this.visible && this.tgt ? 'En contacto' : v.def.seats[a.seat].name; if (O.type === 'move' && O.drv === undefined && !v.driver && v.def.seats[a.seat].to.includes(0) && V.empty(v, 0)) V.shift(a, 0); }
      if (this.visible && this.voiceT <= 0 && t - this.lastCall > 8) { this.lastCall = t; this.callout(this.tgt && this.tgt.veh && this.tgt.veh.def.body.ifv ? '¡Blindado enemigo, un BMP!' : '¡Contacto!', 'contact'); } return true;
    }
    if (O.type === 'out') { this.order = { type: 'hold', far: 1, x: a.x, y: a.y, dir: a.aim }; this.pick = null; return false; }
    const own = CAR.has(O.type), v = own ? V.get(O.v) : P.veh; if (own && (!v || v.dead || v.over || v.fire > 0.2 || v.away)) { this.order = { type: 'hold', far: 1, x: a.x, y: a.y, dir: a.aim }; this.pick = null; if (O.t0 !== undefined) this.callout('Hemos perdido el vehículo.'); return false; }
    if (own) { if (v.speed > 3) { this.state = 'hold'; this.status = 'Esperando el vehículo'; this.path = null; return true; } } else if (O.type !== 'follow' || !v || v.dead || v.over || v.fire > 0 || v.speed > 3 || dist(a.x, a.y, v.x, v.y) > 40) { this.pick = null; return false; }
    let K = this.pick; if (!K || K.v !== v || !V.empty(v, K.s) || t > K.t) { K = null; v.def.access.forEach((A, k) => { if (A.door !== undefined && v.doors[A.door].jam) return; const [x, y] = v.toWorld(...A.out); for (const s of A.seats) { if (!V.empty(v, s) || (a.k9 && (s === 0 || v.def.seats[s].gun !== undefined)) || g.squad.some((m) => m !== this && m.pick && m.pick.v === v && m.pick.s === s && m.a.alive)) continue; const q = dist(a.x, a.y, x, y) + (s === 0 ? (own ? -25 : 5) : v.def.seats[s].gun !== undefined ? -6 : 0) + (A.climb ? 1.5 : 0); if (!K || q < K.q) K = { v, k, s, q, t: t + 9 }; } }); this.pick = K; if (!K) { if (!own) return O.type === 'follow' && this.second(v, t); O.no = O.no || t; if (t - O.no > 5) { this.callout('No queda sitio en el vehículo. Me quedo aquí.'); this.order = { type: 'hold', x: a.x, y: a.y, dir: a.aim }; } return false; } O.no = 0; }
    const p = V.spot(v, K.k); if (!p) { this.pick = null; return false; } this.state = 'reposition'; this.status = 'Al vehículo'; if (dist(a.x, a.y, ...v.toWorld(...v.def.access[K.k].out)) < 1.5) { this.path = null; V.board(a, v, K.k, K.s); } else if (!this.path || this.repathT <= t) { this.goto(p[0], p[1]); this.repathT = t + 1; } return true;
  }
  // el del jefe va lleno: quien se queda fuera coge otro vehículo propio que haya al lado y va detrás hasta que el jefe se baje
  second(v, t) {
    if (t < (this.secN || 0)) return false; this.secN = t + 1.5; const g = this.g, a = this.a, V = g.vehicles, ours = (o) => !o || !o.alive || o.human || g.squad.some((m) => m.a === o); let b = null; for (const q of V.list) { if (q === v || q.asleep || q.dead || q.over || q.fixed || q.away || q.dlv || q.co || q.fire > 0.05 || q.fuel <= 0.5 || q.speed > 1 || !q.seats.every(ours) || q.seats.some((o) => o && o.human)) continue; const d = dist(a.x, a.y, q.x, q.y), n = g.squad.filter((m) => m.a.alive && m.a.veh !== q && m.order && m.order.v === q.id).length; if (d > 38 || q.def.seats.filter((_, s) => V.empty(q, s)).length <= n) continue; if (!b || d < b.d) b = { q, d }; }
    if (!b) return false; if (!g.squad.some((m) => m.order && m.order.auto && m.order.v === b.q.id)) this.callout('No cabemos todos. Vamos detrás en el otro vehículo.', 'ack_follow'); this.order = { type: 'convoy', v: b.q.id, t0: t, rt: 0, back: 1, auto: 1 }; this.pick = null; return false;
  }
  // con orden de conducir y nadie al volante: pasa delante quien pueda; si ninguna plaza comunica, baja uno y vuelve a subir de conductor
  crew(v, O, t) {
    if (O.type === 'mount' || !this.g.vehicles.empty(v, 0) || v.speed > 1) return false; const a = this.a, V = this.g.vehicles, L = this.g.squad.filter((m) => m.a.alive && !m.a.downed && m.order && m.order.type === O.type && m.order.v === v.id); if (L.some((m) => m.a.trans || (!m.a.veh && m.pick && m.pick.s === 0))) return false;
    const up = L.filter((m) => m.a.veh === v), can = up.filter((m) => v.def.seats[m.a.seat].to.includes(0)), who = can[0] || up.find((m) => v.def.seats[m.a.seat].gun === undefined) || up[0]; if (who !== this) return false; if (can.length) return V.shift(a, 0); this.pick = null; return V.leave(a);
  }
  // al volante, por orden: esperar a que suban, ir al destino (o por la ruta), o ir detrás del jefe
  wheel(v, O, t) {
    const g = this.g, V = g.vehicles, P = this.L, stay = (msg, sit) => { v.pilot = null; for (const m of g.squad) if (m.order && m.order.v === v.id && CAR.has(m.order.type)) m.order = O.back ? { type: 'follow' } : { type: 'mount', v: v.id, t0: t }; if (msg) this.callout(msg, sit); };
    if (O.type === 'mount') { v.pilot = null; this.status = 'Al volante'; return; }
    // paso cortado: se busca otro camino que no pase por ahí, dos veces; si tampoco, se para y lo dice
    if (v.pilot && v.pilot.jams >= 3 && (O.alt || 0) < 2 && g.terr && dist(v.x, v.y, v.pilot.x, v.pilot.y) >= 25) { O.alt = (O.alt || 0) + 1; (O.bad = O.bad || []).push([v.x + Math.cos(v.h) * 10, v.y + Math.sin(v.h) * 10, 22]); const p = v.pilot, R = g.terr.route(v.x, v.y, p.x, p.y, 'wheels', O.bad); if (R) { V.driveTo(v, p.x, p.y, { L: R, max: p.max, after: p.after }); this.callout('Por aquí no se pasa. Damos la vuelta.'); return; } }
    if (v.pilot && v.pilot.jams >= 4) return stay('No podemos seguir por aquí, el paso está cortado.'); if (!v.engine && O.go && t - O.go > 14) return stay('El vehículo no responde.');
    if (O.type === 'convoy') {
      const u = P.veh === v ? null : P.veh, T = u || P, d = dist(v.x, v.y, T.x, T.y); this.status = 'Siguiéndote con el vehículo'; if (P.veh === v) { v.pilot = null; this.status = 'Al volante'; return; }
      if (d < (u ? 13 : 14)) { v.pilot = null; if (O.back && !u) stay(); return; } if (d < 22 && !v.pilot) return; if (v.pilot && dist(v.pilot.x, v.pilot.y, T.x, T.y) < 16) return; if (O.rt > t) return; O.rt = t + 2.5;
      if (V.driveTo(v, T.x, T.y, { max: u ? 15 : 9, after: u })) O.go = O.go || t; else if (!O.lost || t - O.lost > 15) { O.lost = t; this.callout('No veo camino hasta ahí.'); } return;
    }
    if (!O.go) { const w = g.squad.some((m) => m.a.alive && !m.a.downed && m.order && m.order.type === 'drive' && m.order.v === v.id && m.a.veh !== v) || g.squad.some((m) => m.a.veh === v && m.a.trans) || (P.trans && P.trans.v === v) || (g.lead && g.lead.boarding(v)); if (w && t - O.t0 < (g.lead && g.lead.car === v.id ? 150 : 40)) { this.status = 'Esperando a que suban'; return; }
      let L; if (O.pts) { L = []; let q = [v.x, v.y]; for (const p of O.pts) { const R = g.terr && g.terr.route(q[0], q[1], p[0], p[1], 'wheels'); if (!R) { L = null; break; } L.push(...R); q = p; } if (!L) return stay('No veo camino para esa ruta.'); }
      const e = O.pts ? O.pts[O.pts.length - 1] : [O.x, O.y]; if (!V.driveTo(v, e[0], e[1], { L })) return stay('No veo camino hasta ahí.'); O.go = t; }
    // el último tramo puede acabar en rocas o zanjas: si está al lado y no entra, ahí se queda
    if (v.pilot && v.pilot.jams >= 2 && dist(v.x, v.y, v.pilot.x, v.pilot.y) < 25) { v.pilot = null; O.near = 1; } this.status = O.loop ? 'Patrullando en vehículo' : 'Conduciendo'; if (v.pilot) return;
    if (O.loop) { O.pts = O.pts.slice().reverse(); O.go = 0; O.t0 = -99; return; } stay(O.near ? 'Con el vehículo no llegamos más cerca.' : 'Hemos llegado.');
  }
  callout(text, sit) { const g = this.g;
    // el mismo aviso de varios compañeros a la vez se dice una sola vez (granada, contacto…); los personales, por persona
    if (sit && !/^(ack_|roe_|ready)/.test(sit)) { const c = g.calloutT || (g.calloutT = {}), key = SHARED_CALL.has(sit) ? sit : sit + this.idx; if (g.time - (c[key] ?? -9) < (SHARED_CALL.has(sit) ? 2.5 : 1.5)) return; c[key] = g.time; }
    this.voiceT = 3; const N = g.net; if (N) N.mute = true; let d = 0; try { d = sit ? g.audio?.speak('varan', sit, this.a.x, this.a.y, this.idx + 1, { headset: true }) : 0; } finally { if (N) N.mute = false; }
    if (!d) g.audio?.radio(this.a.x, this.a.y); else this.voiceT = d + 0.6; g.hud?.squadMsg(this.name, text);
    if (N && N.isHost) N.T.broadcast({ t: 'say', lang: 'varan', sit: sit || 'none', x: +this.a.x.toFixed(1), y: +this.a.y.toFixed(1), spk: this.idx + 1, o: { headset: true }, name: this.name, text }); }
  act(dt) {
    const a = this.a, g = this.g, P = this.L, O = this.order, st = this.state;
    if (a.gun.jam && !this.jamCalled) { this.jamCalled = true; this.callout('¡Encasquillada!', 'jam'); } else if (!a.gun.jam) this.jamCalled = false;
    a.low = false; a.blind = false; a.leanT = 0;
    if (a.act && a.act.type === 'vault') { vaultStep(a, dt); a.ads = false; return; } if (this.hop && hopStep(this, dt)) return;
    if (a.busy) { a.move(dt, 0, 0, 10, 14); a.crouch = a.act.type !== 'aid' || !!kneels(a.act); a.ads = false; return; }
    if (this.rpgShot) { this.rocketShot(dt); return; }
    // alguien le está curando: se queda quieto y agachado, vigilando su sector, hasta que termine
    { const med = g.actors.find((o) => o.alive && o !== a && o.act && o.act.type === 'aid' && o.act.target === a); if (med && med.act.supply) { a.move(dt, 0, 0, 10, 14); a.ads = false; if (!this.visible) a.aim += clamp(angDiff(Math.atan2(med.y - a.y, med.x - a.x), a.aim), -dt * 6, dt * 6); return; } if (med) { a.move(dt, 0, 0, 10, 14); a.crouch = true; a.ads = false; if (!this.beingT) { this.beingT = 1; if (med === g.player.a) this.callout(R_CALM[(RG.next() * R_CALM.length) | 0], 'ack_hold'); } return; } this.beingT = 0; }
    // disparo de 40 mm: mano al M203, apuntar, disparar, recargar y volver al fusil
    if (!this.glShot && a.glMode && a.gun.reload < 0 && !a.busy && !a.act) { if (a.gun.mag + a.gun.chamber === 0 && a.gun.mags.length) a.startReload(); else a.toggleGL(false); }
    if (this.glShot) { const S = this.glShot; a.move(dt, 0, 0, 10, 14); a.crouch = true;
      if (!a.glMode) { if (!a.act && a.gun.reload < 0 && !a.toggleGL(true) && !(a.primary && a.primary.gl)) this.glShot = null; return; }
      const ang = Math.atan2(S.y - a.y, S.x - a.x); this.aimTurn(dt, ang, true);
      if (a.gun.mag + a.gun.chamber === 0) { if (a.gun.reload < 0 && !a.startReload()) { a.toggleGL(false); this.glShot = null; } return; }
      if (Math.abs(angDiff(ang, a.aim)) < 0.04 && a.canFire()) { if (a.fire(a.w.hip * 0.5, 1.0, dist(a.x, a.y, S.x, S.y))) { this.callout('¡Cuarenta fuera!', 'gl_out'); this.glShot = null; } }
      return; }
    // al ritmo del jefe: si camina despacio, ellos también; si corre, corren; solo aceleran para recuperar su puesto
    this.lsp = (this.lsp ?? 0) + ((P.speed || 0) - (this.lsp ?? 0)) * Math.min(1, dt * 3);
    let sp;
    if (O.type === 'follow' && !O.fast && (st === 'follow' || st === 'reposition')) {
      const dS = this.slotD ?? 0, lead = this.lsp > 0.35 ? clamp(this.lsp, 1.1, 5.1) : (P.crouch ? 1.3 : 1.7);
      sp = this.post ? (this.g.cmd ? clamp(1.4 + dS * 0.9, 2.2, 4.8) : 2.4) : lead * (1 + clamp((dS - 1.5) / 3.5, 0, 1.1)); if (P.crouch && dS < 9) sp = Math.min(sp, 2.7); if (dS > 9) sp = Math.max(sp, 4.4); sp = Math.min(sp, 5.1);
    } else if (this.cq) sp = this.cq.sp;
    else if (O.type === 'clear' && st === 'reposition') { const W = this.g.world, i = W.idx(a.x, a.y); sp = i >= 0 && W.bid[i] ? 1.9 : 3.6; // dentro del edificio, paso de limpieza
    } else if (this.cov && st === 'reposition') sp = 4.9; // a la cobertura, corriendo
    else if (O.type === 'route') sp = st === 'reposition' ? (O.loop ? 1.7 : 2.9) : 1.3;
    else if (g.lead && g.lead.a === a && O.type === 'move' && !O.def && st === 'reposition') sp = g.lead.pace; // al mando: marca el paso del equipo
    else sp = st === 'reposition' ? (O.fast || dist(a.x, a.y, P.x, P.y) > 9 ? 4.4 : 3.2) : st === 'combat' ? 1.3 : st === 'wounded' ? 0.45 : P.crouch ? 1.4 : 2.5;
    let face = this.followPath(dt, sp);
    const tgt = this.tgt, vis = this.visible && tgt && tgt.alive;
    if (O.type === 'suppress') { face = Math.atan2(O.y - a.ly, O.x - a.lx); this.aimTurn(dt, face, true); this.lastSeen = g.time; this.fireLogic(dt, O.x, O.y, true, true); a.crouch = true; a.ads = true; return; }
    if (vis && this.roe === 'free') {
      const d = dist(a.x, a.y, tgt.x, tgt.y), lead = (d / a.w.v0) * 0.6, tx = tgt.x + tgt.vx * lead, ty = tgt.y + tgt.vy * lead;
      this.aimTurn(dt, Math.atan2(ty - a.ly, tx - a.lx), true); if (!this.path || a.speed < 1.5 || d < 14) this.fireLogic(dt, tx, ty, true); a.ads = true;
    } else if (this.cq && O.type === 'clear') { a.ads = !this.path; this.aimTurn(dt, this.cq.face, true); a.crouch = false; if (this.cq.ln && dist(a.x, a.y, this.cq.x, this.cq.y) < 0.9) a.leanT = this.leanTo(...this.cq.ln); return; // limpiando: el arma, a su sector
    } else if (this.know && g.time - this.know.t < 6 && st === 'combat') { const K = this.know; this.aimTurn(dt, Math.atan2(K.y - a.y, K.x - a.x), true); a.ads = false;
      // quien lleva ametralladora no espera a ver: castiga el sitio de donde vienen los tiros. Los demás, solo para cubrir a quien se mueve
      if (this.roe === 'free' && g.time - K.t < 5 && !(K.who && K.who.downed) && !a.crouch && (this.role === 'mg' || g.time - (this.fireT ?? -9) < 2.5 || g.squad.some((m) => m !== this && m.cov && m.path && m.a.alive)) && (a.gun.mag > 12 || a.gun.mags.length > 1) && dist(a.x, a.y, K.x, K.y) < 90 && g.world.los(a.x, a.y, 1.45, K.x, K.y, 1.1)) this.fireLogic(dt, K.x, K.y, false, true); }
    else {
      a.ads = false;
      // en marcha al paso, el arma vigila su sector en vez de apuntar al suelo del camino (corriendo, mira al frente)
      if (face !== null && O.type === 'follow' && sp <= 2.8 && !P.sprint) face = null;
      if (this.heed && (face === null || sp <= 2.8)) { const q = g.k9.signal.gaze(this, g.time); if (q !== null) face = q; } // el perro señala algo
      if (a.mount && !a.mount.v) face = a.mount.dir + Math.sin(g.time * 0.35 + this.idx) * 0.45; // en un trípode, barre su sector
      if (face === null) { // vigilancia: cada uno cubre un sector distinto
        const base = this.post && O.type === 'follow' ? this.post.dir : O.type === 'hold' && O.dir !== undefined ? O.dir : P.aim, sect = [0.9, -0.9, Math.PI, 0.3, 2.2, -2.2][this.idx % 6];
        this.lookT -= dt; if (this.lookT <= 0) { this.lookT = rnd(1.5, 3.5); this.lookAng = base + (O.def || (this.post && O.type === 'follow') ? 0 : sect) + rnd(-0.5, 0.5); }
        face = this.lookAng;
      }
      this.aimTurn(dt, face, false);
    }
    // tras algo bajo: de pie lo justo para tirar y abajo entre ráfagas, al recargar o si le están clavando
    if (st === 'combat' && !this.path && this.know && !this.a.veh && this.peekable(g.time)) {
      this.peekT = (this.peekT || 0) - dt; if (this.peekT <= 0) { this.up = !this.up; this.peekT = this.up ? rnd(2.2, 3.8) : rnd(0.4, 0.8) + a.supp * 1.1; } const dk = ducks(this, this.know); a.crouch = !this.up || dk || a.gun.reload >= 0 || a.supp > 0.85; return;
    }
    if (this.cq) { a.crouch = false; if (this.cq.ln && dist(a.x, a.y, this.cq.x, this.cq.y) < 0.9) a.leanT = this.leanTo(...this.cq.ln); return; }
    if (st === 'combat' && !this.path && !a.veh && !a.mount && (this.know || this.cor) && this.corner(g.time)) return; if (this.post && this.post.ok && this.post.low && O.type === 'follow' && st === 'follow') { a.crouch = true; return; } a.crouch = st === 'wounded' || ((st === 'combat' || st === 'hold' || a.supp > 0.25 || (a.gun.reload >= 0 && this.know)) && !this.path) || (P.crouch && (st === 'follow' || (st === 'reposition' && sp < 3)));
  }
  // hacia qué lado del cuerpo cae esa dirección del mundo (la misma cuenta que Actor.updateLean)
  leanTo(dx, dy) { const a = this.a, s = a.leanS || (Math.abs(Math.sin(a.aim)) > 0.7 ? (Math.sin(a.aim) < 0 ? 1 : -1) : 1); return (-Math.sin(a.aim) * dx + Math.cos(a.aim) * dy) * s >= 0 ? 1 : -1; }
  // en una esquina: recto no ve al enemigo e inclinándose sí. Se asoma, tira, vuelve a esconderse y repite. Devuelve true si está en ello
  corner(t) {
    const a = this.a, W = this.g.world, k = this.visible && this.tgt ? this.tgt : this.know; let C = this.cor; if (C && (!k || dist(a.x, a.y, C.x, C.y) > 0.4 || t - C.t > 9)) C = this.cor = null;
    if (!C) { if (!k || t < (this.corN || 0)) return false; this.corN = t + 0.6; if (W.los(a.x, a.y, 1.4, k.x, k.y, 1.2)) return false; const an = Math.atan2(k.y - a.y, k.x - a.x); for (const s of [1, -1]) { const ux = -Math.sin(an) * s, uy = Math.cos(an) * s, x = a.x + ux * 0.42, y = a.y + uy * 0.42; if (W.losHard(a.x, a.y, 1.4, a.x + ux * 0.6, a.y + uy * 0.6, 1.4) && W.los(x, y, 1.4, k.x, k.y, 1.2)) { C = this.cor = { x: a.x, y: a.y, ux, uy, t, out: 1, n: t + rnd(1.6, 3) }; break; } } if (!C) return false; }
    if (t > C.n) { C.out = !C.out; C.n = t + (C.out ? rnd(1.6, 3) : rnd(0.5, 1) + a.supp); } a.crouch = !C.out && (a.gun.reload >= 0 || a.supp > 0.5); if (C.out && a.gun.reload < 0 && a.supp < 0.9) a.leanT = this.leanTo(C.ux, C.uy); return true;
  }
  // ¿lo que tiene delante le tapa agachado y le deja tirar de pie?
  peekable(t) { if (t - (this.pkT ?? -9) > 0.4) { this.pkT = t; const k = this.know, a = this.a, W = this.g.world; this.pk = this.covered(k) && W.los(a.x, a.y, 1.5, k.x, k.y, 1.2); } return this.pk; }
  fireLogic(dt, tx, ty, vis, area) {
    if (this.roe === 'hold' && !area) return;
    const a = this.a, gun = a.gun; if (a.downed && !a.seated) return; if (this.g.terr && dist(a.x, a.y, tx, ty) > this.reach + (area ? 25 : 0)) return;
    // escopeta: si hay blanco a tiro con cartuchos dentro, corta la carga; fuera de 45 m no gasta perdigones
    if (gun.tubeLoad && vis && gun.mag + gun.chamber >= 2) { gun.reload = -1; gun.tubeLoad = false; }
    if (gun.reload >= 0 || a.busy) return;
    if (a.wall > 0.35 && !a.mount && !a.veh && gun.mag + gun.chamber > 0) { unwall(this, dt); return; } this.wlk = 0;
    if (gun.w.pellets && gun.ammo !== 'slug' && dist(a.x, a.y, tx, ty) > 45) { if (gun.mag + gun.chamber < gun.w.mag && !vis) a.startReload(); return; }
    if (gun.mag === 0 && gun.chamber === 0) { if (a.startReload()) this.callout('¡Recargando!', 'reload'); return; }
    if (area) { // supresión: ráfagas cortas y continuas sobre la zona
      const tAng = Math.atan2(ty - a.ly, tx - a.lx); if (Math.abs(angDiff(tAng, a.aim)) > 0.15 || this.allyInLine(tx, ty)) return;
      if (gun.w.launcher) return;
      if (this.burst <= 0) { if (this.burstCD > 0) return; this.burst = this.role === 'mg' ? RG.int(8, 16) : RG.int(3, 6); }
      if (gun.cd > 0) return; const d = dist(a.x, a.y, tx, ty);
      if (a.fire(a.w.hip * 0.6 + 0.03, 1.0, d)) { this.burst--; if (this.burst <= 0) this.burstCD = rnd(0.35, 0.9); }
      return;
    }
    // el equipo dispara con precisión de profesional: sin el error de distancia de la milicia
    const gunAim = a.gun.w;
    if (gun.cd > 0 || this.reactT > 0) return;
    if (goma(gun) && this.P && this.P.stunT > this.g.time + 0.5) return; // ya está doblado: se le deja rendirse
    const tAng = Math.atan2(ty - a.ly, tx - a.lx); if (Math.abs(angDiff(tAng, a.aim)) > 0.1 || this.allyInLine(tx, ty)) return;
    if (gun.w.launcher) return;
    if (this.burst <= 0) { if (this.burstCD > 0) return; this.burst = this.role === 'mg' ? RG.int(6, 14) : gun.w.modes.length === 1 && gun.w.modes[0] === 'SEMI' ? 1 : dist(a.x, a.y, tx, ty) > 45 ? RG.int(1, 2) : RG.int(2, 4); }
    const d = dist(a.x, a.y, tx, ty), vet = this.vet || 0; this.aimErr = Math.max(0.003 + a.supp * 0.016 * (1 - 0.5 * vet), this.aimErr - dt * (0.7 + 0.7 * vet));
    const spread = (gunAim.ads * 1.3 + this.aimErr + gun.bloom * 0.5 + (a.speed > 0.5 ? 0.025 : 0)) * (1 - 0.45 * vet); // la experiencia: apunta antes, le afecta menos el fuego enemigo y junta más los tiros
    if (a.fire(spread, this.P ? this.P.aimZFrom(a) : 1.1, d, !this.P)) { this.burst--; if (this.burst <= 0) this.burstCD = (this.role === 'dmr' ? rnd(0.5, 0.9) : this.role === 'mg' ? rnd(0.15, 0.35) : rnd(0.2, 0.45)) + a.supp * 0.5; }
  }
  onHit(res, shooter) { super.onHit(res, shooter); this.hurtT = this.g.time; if (shooter && isEnemy(this.a, shooter)) this.firedOn(shooter); if (this.a.alive) this.callout(res.pen ? '¡Me han dado!' : '¡Impacto en la placa!', res.pen ? 'hit' : 'plate'); }
}
