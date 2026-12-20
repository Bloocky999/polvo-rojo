// Partida en red (cooperativo, 2–4 jugadores). Modelo:
//  · El ANFITRIÓN simula el mundo: IA (milicia y equipo Halcón), balística con daño, explosivos, puertas,
//    cristales y objetos. Es la autoridad sobre el daño a todo el mundo, también a los demás jugadores.
//  · Cada JUGADOR controla su propio operador en su máquina (movimiento, puntería, inventario, menú
//    médico, recargas): no hay retraso al moverse. Envía su estado 30 veces por segundo y sus disparos.
//  · El resto de personajes son MARIONETAS: se colocan interpolando instantáneas (75 ms de colchón).
//  · Las balas que se ven en los invitados son visuales (impactos, agujeros, chasquidos); el daño llega
//    del anfitrión como mensaje («hurt»/«hfx»). Las granadas igual: el anfitrión decide dónde estallan.
import { WEAPONS, makeGun, ammoW } from '../sim/weapons.js';
import { FRAG_W } from '../sim/explosives.js';
import { applyTreat } from '../sim/actors.js';
import { ROLES } from '../sim/items.js';
import { clamp, lerp } from '../core/util.js';

export const ACTS = ['', 'bandage', 'aid', 'door', 'glswap', 'switch', 'smoke', 'chat', 'radio', 'throw', 'drag', 'kick', 'clear', 'barrel', 'treat'];
export const PARTS = ['thorax', 'head', 'stomach', 'armL', 'armR', 'legL', 'legR'];
const WKEYS = Object.keys(WEAPONS).sort();
const ENT = 24, DELAY = 0.075, now = () => performance.now() / 1000;
const F = { alive: 1, crouch: 2, ads: 4, sprint: 8, downed: 16, gl: 32, light: 64, torch: 128, low: 256, blind: 512, empty: 1024 };
const i16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v)));
const wrapA = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
const lerpA = (a, b, t) => { let d = wrapA(b - a); return a + d * t; };
// sonidos de manejo del arma y del equipo que se replican (los demás salen de la simulación local)
const FOLEY_RELAY = /_(out|in|bolt)$|^(switch|selector|dryfire|lastround|bandage|flashlight)$/;

// ---------------------------------------------------------------- formato binario
function stateOf(a) {
  const gun = a.guns[a.gi] || a.gun, f = (a.alive ? F.alive : 0) | (a.crouch ? F.crouch : 0) | (a.ads ? F.ads : 0) | (a.sprint ? F.sprint : 0) | (a.downed ? F.downed : 0) | (a.glMode ? F.gl : 0) | (a.flashlight ? F.light : 0) | (a._torchOn ? F.torch : 0) | (a.low ? F.low : 0) | (a.blind ? F.blind : 0) | (a.gun.empty ? F.empty : 0);
  const A = a.act, ai = A ? Math.max(0, ACTS.indexOf(A.type)) : 0;
  return { id: a.id, x: a.x, y: a.y, aim: a.aim, vx: a.vx, vy: a.vy, f, act: ai, at: A ? clamp(A.t, 0, 1) : 0, ap: A && A.part ? Math.max(0, PARTS.indexOf(A.part)) : 0, lean: a.lean || 0, lt: a.leanT || 0,
    rl: a.gun.reload < 0 ? -1 : a.gun.reload, gc: Math.max(0, WKEYS.indexOf(gun.id)), mt: a.mount ? a.g.emplacements.indexOf(a.mount) + 1 : 0 };
}
function putEnt(v, o, s) {
  v.setUint16(o, s.id); v.setInt16(o + 2, i16(s.x * 100)); v.setInt16(o + 4, i16(s.y * 100)); v.setInt16(o + 6, i16(wrapA(s.aim) * 10000));
  v.setInt16(o + 8, i16(s.vx * 100)); v.setInt16(o + 10, i16(s.vy * 100)); v.setUint16(o + 12, s.f); v.setUint8(o + 14, s.act); v.setUint8(o + 15, Math.round(s.at * 255));
  v.setUint8(o + 16, s.ap); v.setInt8(o + 17, Math.round(clamp(s.lean, -1, 1) * 100)); v.setUint8(o + 18, s.rl < 0 ? 255 : Math.min(254, Math.round(s.rl * 254)));
  v.setUint8(o + 19, s.gc); v.setUint8(o + 20, s.mt); v.setInt8(o + 21, Math.sign(s.lt));
}
function getEnt(v, o) {
  const rl = v.getUint8(o + 18);
  return { id: v.getUint16(o), x: v.getInt16(o + 2) / 100, y: v.getInt16(o + 4) / 100, aim: v.getInt16(o + 6) / 10000, vx: v.getInt16(o + 8) / 100, vy: v.getInt16(o + 10) / 100, f: v.getUint16(o + 12),
    act: v.getUint8(o + 14), at: v.getUint8(o + 15) / 255, ap: v.getUint8(o + 16), lean: v.getInt8(o + 17) / 100, rl: rl === 255 ? -1 : rl / 254, gc: v.getUint8(o + 19), mt: v.getUint8(o + 20), lt: v.getInt8(o + 21) };
}
// [tipo u8][tiempo f32][n u16][n × 24 B][m u8][m × (índice u8, ángulo i16)]
function encode(time, ents, emps) {
  const b = new ArrayBuffer(7 + ents.length * ENT + 1 + emps.length * 3), v = new DataView(b);
  v.setUint8(0, 1); v.setFloat32(1, time); v.setUint16(5, ents.length); let o = 7;
  for (const s of ents) { putEnt(v, o, s); o += ENT; }
  v.setUint8(o++, emps.length); for (const [i, a] of emps) { v.setUint8(o, i); v.setInt16(o + 1, i16(wrapA(a) * 10000)); o += 3; }
  return b;
}
function decode(b) {
  const v = new DataView(b); if (v.getUint8(0) !== 1) return null; const t = v.getFloat32(1), n = v.getUint16(5), ents = []; let o = 7;
  for (let k = 0; k < n; k++) { ents.push(getEnt(v, o)); o += ENT; }
  const emps = []; const m = o < b.byteLength ? v.getUint8(o++) : 0; for (let k = 0; k < m; k++) { emps.push([v.getUint8(o), v.getInt16(o + 1) / 10000]); o += 3; }
  return { t, ents, emps };
}
// salud para el espejo de los demás (panel de equipo, menú médico, decisiones del médico IA)
function packHealth(a) { const H = a.health; return { p: H.p, max: H.max, blood: Math.round(H.blood), bl: H.bleeds.map((b) => [b.part, +b.rate.toFixed(2), b.heavy ? 1 : 0, b.n || 1]), fr: [...H.frac], tq: [...H.tq], pl: Math.round(H.plate), hm: H.helmet, pk: Math.round(H.painkT), pn: +H.pain.toFixed(2), dn: a.downed ? 1 : 0 }; }
function unpackHealth(a, h) { const H = a.health; Object.assign(H.p, h.p); Object.assign(H.max, h.max); H.blood = h.blood; H.bleeds = h.bl.map(([part, rate, hv, n]) => ({ part, rate, heavy: !!hv, n, age: 0 })); H.frac = new Set(h.fr); H.tq = new Set(h.tq); H.plate = h.pl; H.helmet = h.hm; H.painkT = h.pk; H.pain = h.pn; H.dead = false; if (a.remote) a.downed = !!h.dn; }
const ammoStr = (a) => { const g = a.gun; return a.alive ? g.mag + g.chamber + '/' + g.mags.length : '—'; };

export class NetGame {
  // T: Transport ya conectado · roster: [{ name, role }] (índice 0 = anfitrión) · me: mi índice · hooks: funciones de main.js
  constructor(game, T, roster, me, hooks) {
    this.g = game; this.T = T; this.roster = roster; this.me = me; this.isHost = me === 0; this.h = hooks;
    this.byId = new Map(); this.off = {}; this.sendT = 0; this.teamT = 0; this.hpT = 0; this.xseq = 0; this.cseq = 0; this.xmap = new Map(); this.loaded = new Set(); this.started = false; this.stats = { rx: 0, tx: 0 };
    T.started = true;
    T.on.msg = (L, m) => { try { this.onMsg(L, m); } catch (e) { console.error('red: mensaje', m && m.t, e); } };
    T.on.bin = (L, b) => { try { this.onBin(L, b); } catch (e) { console.error('red: instantánea', e); } };
    T.on.drop = (L, why) => this.onDrop(L, why);
  }
  get name() { return this.roster[this.me].name; }
  link(idx) { return this.T.list().find((L) => L.idx === idx); }
  // ---------------------------------------------------------------- envío
  toHost(m) { const L = this.T.list()[0]; if (L) L.send(m); }
  send(m) { if (this.isHost) this.T.broadcast(m); else this.toHost(m); }
  relay(m, from) { if (this.isHost) this.T.broadcast(m, from); }
  ownerLink(a) { return this.isHost && a.owner > 0 ? this.link(a.owner) : null; }
  // ---------------------------------------------------------------- arranque
  // se llama al terminar de construir el mundo y los personajes (mismo orden e ids en todas las máquinas)
  attach() {
    const g = this.g; for (const a of g.actors) this.byId.set(a.id, a);
    g.ballistics.vis = !this.isHost;
    // voces y ruidos de manejo: lo que dice o hace alguien que se simula aquí lo oyen los demás
    const A = g.audio, speak = A.speak.bind(A), foley = A.foley.bind(A), play = A.play.bind(A);
    this.raw = { speak, foley, play };
    A.speak = (lang, sit, x, y, spk = 0, o = {}) => { const d = speak(lang, sit, x, y, spk, o); if (!this.mute) this.send({ t: 'say', lang, sit, x: +x.toFixed(1), y: +y.toFixed(1), spk, o: { headset: o.headset, gain: o.gain } }); return d; };
    A.foley = (k, x, y, gn = 1) => { foley(k, x, y, gn); if (!this.mute && FOLEY_RELAY.test(k)) this.send({ t: 'foley', k, x: +x.toFixed(1), y: +y.toFixed(1), gn }); };
    A.play = (k, x, y, o = {}) => { const r = play(k, x, y, o); if (!this.mute && k === 'gren_pin') this.send({ t: 'foley', k, x: +x.toFixed(1), y: +y.toFixed(1), gn: 0.9 }); return r; };
    // daño y muertes simuladas aquí → al resto
    g.events.on('death', (a, killer, ang) => { if (a._netDie || a.remote) return; this.send({ t: 'death', id: a.id, ang: +(ang ?? a.aim).toFixed(3), k: killer ? killer.id : 0, c: a.health.cause, lh: a.lastHit ? [a.lastHit.part, Math.round(a.lastHit.E), +a.lastHit.dx.toFixed(2), +a.lastHit.dy.toFixed(2), a.lastHit.pen ? 1 : 0] : null }); });
    if (this.isHost) g.events.on('hit', (a, shooter, res, dx, dy) => { if (!res || !dx && !dy) return; const m = { t: 'hfx', id: a.id, part: res.part, prot: res.prot, dx: +dx.toFixed(2), dy: +dy.toFixed(2), s: shooter ? shooter.id : 0 }; const ol = a.owner > 0 ? this.link(a.owner) : null; this.T.broadcast(m, ol); });
  }
  // ---------------------------------------------------------------- por paso de simulación
  update(dt) {
    const g = this.g; this.updatePuppets(dt);
    this.sendT -= dt; this.teamT -= dt; this.hpT -= dt;
    if (this.isHost) {
      if (this.sendT <= 0) { this.sendT = 0.05; this.snapshot(); }
      if (this.teamT <= 0) { this.teamT = 0.5; this.sendTeam(); }
      if (this.hpT <= 0) { this.hpT = 0.5; for (const a of [g.player.a, ...g.squad.map((m) => m.a)]) if (a.alive) this.T.broadcast({ t: 'hp', id: a.id, h: packHealth(a), am: ammoStr(a) }); }
    } else {
      const me = g.player.a;
      if (this.sendT <= 0) { this.sendT = this.T.list()[0]?.relay ? 0.05 : 1 / 30; const emps = me.mount ? [[g.emplacements.indexOf(me.mount), me.mount.aim]] : []; const L = this.T.list()[0]; if (L) L.sendBin(encode(g.time, me.alive ? [stateOf(me)] : [], emps)); }
      if (this.hpT <= 0) { this.hpT = 0.5; if (me.alive) this.toHost({ t: 'hp', id: me.id, h: packHealth(me), am: ammoStr(me) }); }
    }
  }
  snapshot() {
    const g = this.g, ents = [];
    for (const a of g.actors) { if (!a.alive || a.gone) continue; ents.push(a.remote ? a.netLast || stateOf(a) : stateOf(a)); }
    const emps = g.emplacements.map((M, i) => [i, M.aim]);
    this.T.broadcastBin(encode(g.time, ents, emps));
  }
  sendTeam() {
    const g = this.g, M = g.mark;
    const mates = g.squad.map((m) => ({ id: m.a.id, st: m.status || '', roe: m.roe, o: [m.order.type, m.order.x === undefined ? null : +m.order.x.toFixed(1), m.order.y === undefined ? null : +m.order.y.toFixed(1)], v: m.visible ? 1 : 0, tg: m.tgt && m.tgt.alive ? m.tgt.id : 0, am: ammoStr(m.a) }));
    const doors = []; g.doors.list.forEach((d, i) => d.open && doors.push(i));
    this.T.broadcast({ t: 'team', mates, doors, mark: M ? { id: M.actor ? M.actor.id : 0, x: +M.x.toFixed(1), y: +M.y.toFixed(1), age: +(g.time - M.seen).toFixed(1) } : null });
  }
  // ---------------------------------------------------------------- recepción
  onBin(L, b) {
    const S = decode(b); if (!S) return; const tl = now(), o = S.t - tl, src = this.isHost ? L.idx : 0;
    // reloj del emisor: nos quedamos con el desfase de los paquetes que llegan antes (menor latencia)
    const prev = this.off[src]; this.off[src] = prev === undefined || o > prev ? o : prev + (o - prev) * 0.02;
    for (const s of S.ents) { const a = this.byId.get(s.id); if (!a || !a.remote || a.gone) continue; if (this.isHost && a.owner !== L.idx) continue; this.ingest(a, S.t, s); }
    const g = this.g; for (const [i, ang] of S.emps) { const M = g.emplacements[i]; if (!M || M.user === g.player.a) continue; if (this.isHost && !(M.user && M.user.owner === L.idx)) continue; M.aim = ang; }
  }
  ingest(a, t, s) {
    const B = a.nb || (a.nb = []); if (B.length && t <= B[B.length - 1].t) return; s.t = t; B.push(s); if (B.length > 12) B.shift(); a.netLast = s;
  }
  updatePuppets(dt) {
    const g = this.g, tl = now();
    for (const a of g.actors) {
      if (!a.remote || a.gone) continue;
      if (a.gun.recoil > 0) a.gun.recoil = Math.max(0, a.gun.recoil - dt * 9);
      if (a.act && a.act.net) a.act.cyc = (a.act.cyc || 0) + dt;
      const B = a.nb; if (!B || !B.length || !a.alive) continue;
      const off = this.off[this.isHost ? a.owner : 0]; if (off === undefined) continue; const rt = tl + off - DELAY;
      let s0 = B[0], s1 = B[0], k = 0;
      if (rt >= B[B.length - 1].t) { s0 = s1 = B[B.length - 1]; } else if (rt > B[0].t) { for (let i = 0; i + 1 < B.length; i++) if (B[i].t <= rt && B[i + 1].t >= rt) { s0 = B[i]; s1 = B[i + 1]; k = (rt - s0.t) / Math.max(1e-4, s1.t - s0.t); break; } }
      // posición: interpolada; si faltan datos, se prolonga con la velocidad hasta 0,25 s
      let x, y; if (s0 === s1) { const ex = clamp(rt - s1.t, 0, 0.25); x = s1.x + s1.vx * ex; y = s1.y + s1.vy * ex; } else { x = lerp(s0.x, s1.x, k); y = lerp(s0.y, s1.y, k); }
      a.px = a.x; a.py = a.y; a.x = x; a.y = y; a.aim = s0 === s1 ? s1.aim : lerpA(s0.aim, s1.aim, k);
      a.vx = lerp(s0.vx, s1.vx, k); a.vy = lerp(s0.vy, s1.vy, k); a.speed = Math.hypot(a.vx, a.vy);
      this.applyDiscrete(a, s1);
      a.updateLean(dt);
      // pisadas propias de la marioneta (sonido, huellas y, en el anfitrión, ruido para la IA)
      if (a.speed > 0.3 && !a.mount) { a.stepD += a.speed * dt; const stride = a.crouch ? 0.55 : a.sprint ? 0.95 : 0.72; if (a.stepD > stride) { a.stepD = 0; a.onStep(); } }
    }
  }
  applyDiscrete(a, s) {
    const g = this.g, f = s.f;
    a.crouch = !!(f & F.crouch); a.ads = !!(f & F.ads); a.sprint = !!(f & F.sprint); a.downed = !!(f & F.downed); a.glMode = !!(f & F.gl);
    a.flashlight = !!(f & F.light); a._torchOn = !!(f & F.torch); a.low = !!(f & F.low); a.blind = !!(f & F.blind); a.leanT = s.lt;
    const type = ACTS[s.act] || ''; if (!type) a.act = null; else if (!a.act || a.act.type !== type) a.act = { type, t: s.at, part: PARTS[s.ap], net: true, cyc: 0 }; else { a.act.t = s.at; a.act.part = PARTS[s.ap]; }
    const id = WKEYS[s.gc]; if (id && a.guns[a.gi] && a.guns[a.gi].id !== id && !a.mount) { const gun = makeGun(id, 1); a.guns = [gun]; a.gi = 0; a.rig.setGun(gun.w.draw || id); }
    const gun = a.gun; gun.reload = s.rl; gun.empty = !!(f & F.empty);
    const M = s.mt ? g.emplacements[s.mt - 1] : null;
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
    const g = this.g; a.gone = true; if (a.mount) a.mount.dismount(); a.rig.root.visible = false; a.rig.shadow.visible = false; a.rig.root.renderable = false;
    const i = g.actors.indexOf(a); if (i >= 0) g.actors.splice(i, 1); if (g.mates) { const k = g.mates.findIndex((m) => m.a === a); if (k >= 0) g.mates.splice(k, 1); }
  }
  onMsg(L, m) {
    const g = this.g, H = this.isHost, from = H ? L.idx : 0, A = this.raw;
    const actor = (id) => this.byId.get(id);
    switch (m.t) {
      case 'loaded': if (H) { this.loaded.add(from); this.h.loadedChanged(); } return;
      case 'go': if (!H) this.h.go(); return;
      case 'fire': { const a = actor(m.o); if (!a || (H && a.owner !== from)) return; this.remoteFire(a, m); this.relay(m, L); return; }
      case 'xreq': if (H) this.hostProjectile(m, from); return;
      case 'xadd': if (!H) this.clientProjectile(m); return;
      case 'boom': if (!H) { this.g.explosives.remoteBoom(m, this.xmap.get(m.nid)); this.xmap.delete(m.nid); } return;
      case 'dud': if (!H) { const o = this.xmap.get(m.nid); if (o) g.explosives.remove(o); this.xmap.delete(m.nid); A.foley('weapondrop', m.x, m.y, 0.6); } return;
      case 'door': { const d = g.doors.list[m.i]; if (!d) return; g.doors.setState(d, m.open, m.sw, m.kick, H ? actor(m.by) : null); this.relay(m, L); return; }
      case 'glass': if (!H) g.breakGlassCell(m.ci, true); return;
      case 'prop': if (!H) this.h.propBreak(m.k); return;
      case 'hfx': if (!H) this.hitFx(m); return;
      case 'hurt': if (!H) { const me = g.player.a; if (!me.alive) return; me.takeHit(m.part, m.dmg, m.E, m.dx, m.dy, actor(m.s), { pen: !!m.pen, prot: m.prot }); } return;
      case 'blast': if (!H) { const me = g.player.a; if (me.alive) me.blast(m.k, m.x, m.y, actor(m.o)); } return;
      case 'death': { const a = actor(m.id); if (!a || !a.alive) return; if (H && a.owner !== from) return; if (m.lh) a.lastHit = { part: m.lh[0], E: m.lh[1], dx: m.lh[2], dy: m.lh[3], pen: !!m.lh[4] }; a.health.cause = m.c || a.health.cause; a._netDie = true; a.die(m.ang, actor(m.k)); this.relay(m, L); return; }
      case 'say': { this.mute = true; try { const d = A.speak(m.lang, m.sit, m.x, m.y, m.spk, m.o || {}); if (m.name) { if (!d) g.audio?.radio(m.x, m.y); g.hud?.squadMsg(m.name, m.text); } } finally { this.mute = false; } this.relay(m, L); return; }
      case 'foley': { if (m.k === 'gren_pin') A.play('gren_pin', m.x, m.y, { gain: 0.7, wet: 0.2 }); else A.foley(m.k, m.x, m.y, m.gn); this.relay(m, L); return; }
      case 'hp': { const a = actor(m.id); if (!a || !a.remote) return; unpackHealth(a, m.h); a.netAm = m.am; this.relay(m, L); return; }
      case 'treat': { const a = actor(m.id); if (!a) return;
        if (H && a.owner > 0 && a.owner !== from) { this.link(a.owner)?.send(m); return; }
        if (a.remote) return; const msg = applyTreat(a, m.med, m.part), who = this.nameOf(actor(m.by));
        if (a === g.player.a && msg) g.hud?.toast(`${who}: ${msg}`); return; }
      case 'mark': if (H) { const by = actor(m.by); if (by) { if (g.time < (by.markCD || 0)) return; by.markCD = g.time + 0.8; } const a = m.id ? actor(m.id) : null; g.mark = { actor: a && a.alive ? a : null, x: m.x, y: m.y, t: g.time, seen: g.time }; this.h.markAck(actor(m.by), !!a); } return;
      case 'order': if (H) { const by = actor(m.by); if (by && by.alive) this.h.order(m.type, m.x, m.y, by); } return;
      case 'team': if (!H) this.applyTeam(m); return;
      case 'gone': if (!H) { const a = actor(m.id); if (a && !a.gone) { this.removeActor(a); g.hud?.toast(`${this.nameOf(a)} se ha desconectado`); } } return;
      case 'end': if (!H) this.h.end(m.win, m.why); return;
    }
  }
  // ---------------------------------------------------------------- disparos
  localFire(a, d) { this.send(Object.assign({ t: 'fire', o: a.id }, d)); }
  remoteFire(a, m) {
    const g = this.g, base = m.w === 'frag' ? FRAG_W : WEAPONS[m.w]; if (!base) return; const wb = ammoW(base, m.am);
    for (const p of m.p) g.ballistics.fire(a, wb, m.ox, m.oy, m.z, p[0], p[1], p[2]);
    g.fx.muzzle(m.mx, m.my, m.a, m.mf); if (m.mf2) g.fx.muzzle(m.mx, m.my, m.a, m.mf2);
    if (m.mt >= 0 && g.emplacements[m.mt]) g.emplacements[m.mt].recoil = 1;
    g.fx.casing(m.ox, m.oy, m.a, m.st, (x, y, final) => g.audio?.casing(x, y, g.world.groundAt(x, y), final));
    g.audio?.gunshot(m.snd, m.mx, m.my, m.z, false);
    if (this.isHost) g.noise(m.mx, m.my, base.loud, 'shot', a);
    a.lastShot = g.time; a.litT = 0.15; a.gun.recoil = 1;
  }
  hitFx(m) {
    const g = this.g, a = this.byId.get(m.id); if (!a || !a.alive) return;
    if (m.prot === 'plate') { g.audio?.impact('plate', a.x, a.y, 1.2, false); g.fx.impact(a.x - m.dx * 0.2, a.y - m.dy * 0.2, 1.2, 'metal', 0x888888, -m.dx, -m.dy, false); }
    else if (m.prot === 'helmet') { g.audio?.impact('helmet', a.x, a.y, 1.7, false); g.fx.impact(a.x - m.dx * 0.15, a.y - m.dy * 0.15, 1.7, 'metal', 0x888888, -m.dx, -m.dy, true); }
    else { g.fx.blood(a.x, a.y, m.dx, m.dy, m.part === 'head' ? 1.3 : 1); g.audio?.impact('flesh', a.x, a.y, 1.2, false); }
    a.rig.hit(Math.atan2(m.dy, m.dx)); a.hitDirT = 1; a.lastHit = { part: m.part, E: 1000, dx: m.dx, dy: m.dy, pen: !m.prot };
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
  localProjectile(o) { o.vis = true; o.cid = ++this.cseq; this.xmap.set('c' + o.cid, o); this.toHost({ t: 'xreq', cid: o.cid, k: o.kind, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, fuse: o.fuse, o: o.owner.id }); }
  hostProjectile(m, from) {
    const g = this.g, owner = this.byId.get(m.o); if (!owner || owner.owner !== from) return;
    const o = g.explosives.add({ kind: m.k, x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz, fuse: m.fuse, owner, flown: 0 }, { cid: m.cid, by: from });
    g.explosives.launchFx(o, true);
  }
  announceProjectile(o, extra) { o.nid = ++this.xseq; this.T.broadcast(Object.assign({ t: 'xadd', nid: o.nid, k: o.kind, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, fuse: o.fuse, o: o.owner ? o.owner.id : 0 }, extra || {})); }
  clientProjectile(m) {
    const g = this.g;
    if (m.by === this.me && m.cid && this.xmap.has('c' + m.cid)) { const o = this.xmap.get('c' + m.cid); this.xmap.delete('c' + m.cid); o.nid = m.nid; this.xmap.set(m.nid, o); return; }
    const o = g.explosives.add({ kind: m.k, x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz, fuse: m.fuse, owner: this.byId.get(m.o) || null, flown: 0, vis: true, nid: m.nid }, null, true);
    this.xmap.set(m.nid, o); g.explosives.launchFx(o, false);
  }
  // ---------------------------------------------------------------- equipo (invitados)
  applyTeam(m) {
    const g = this.g;
    for (const d of m.mates) { const s = g.squad.find((q) => q.a.id === d.id); if (!s) continue; s.status = d.st; s.roe = d.roe; s.order = { type: d.o[0], x: d.o[1] ?? undefined, y: d.o[2] ?? undefined }; s.visible = !!d.v; s.tgt = d.tg ? this.byId.get(d.tg) || null : null; s.am = d.am; }
    // puertas: si dos jugadores tocan la misma a la vez, el estado del anfitrión manda
    if (m.doors) { const open = new Set(m.doors); g.doors.list.forEach((d, i) => { const want = open.has(i); if (d.open !== want) { d._mis = (d._mis || 0) + 1; if (d._mis >= 2) { d._mis = 0; g.doors.setState(d, want, d.swing, false, null); } } else d._mis = 0; }); }
    if (m.mark) { const a = m.mark.id ? this.byId.get(m.mark.id) : null; g.mark = { actor: a && a.alive ? a : null, x: m.mark.x, y: m.mark.y, t: g.time, seen: g.time - m.mark.age, net: true }; } else if (g.mark && g.mark.net) g.mark = null;
  }
  nameOf(a) { if (!a) return 'Un compañero'; if (a === this.g.player.a) return 'Tú'; if (a.human) return this.roster[a.owner]?.name || 'Jugador'; const s = this.g.squad.find((q) => q.a === a); return s ? s.name : 'Un compañero'; }
  roleName(k) { return ROLES[this.roster[k].role]?.name || ''; }
  destroy() { try { this.T.destroy(); } catch (e) {} }
}
