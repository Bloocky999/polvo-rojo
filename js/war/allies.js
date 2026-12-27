// Aliados que no son de Falcon: reclutar a uno de sus hombres y mandar a la unidad entera (que os siga, que vaya, que asalte, que
// vuelva a lo suyo). Nadie sale de la nada: el reclutado deja de estar en su unidad, y la unidad que os sigue es la de siempre, con su
// gente, sus vehículos y su munición. Solo decide el anfitrión; los invitados piden y él valida.
import { FriendlyAI, Squad } from '../sim/ai.js';
import { TroopAI } from './front.js';
import { CO_ID } from './coal.js';
import { buildLoadout } from '../sim/items.js';
import { POOL } from '../sim/names.js';
import { dist } from '../core/util.js';
export const TEAM_MAX = 10, REACH = 2.1, CALL = 16; // CALL: desde el menú de órdenes se le puede llamar a unos pasos
const ROLE = { m249: 'mg', mk14: 'dmr', m4gl: 'gren' }, squadOf = (g) => g.humans.filter((h) => h.alive && !h.gone).length + g.squad.filter((m) => m.a.alive).length;
// cada soldado tiene un apellido fijo, distinto de los del equipo
export function manName(g, a) { if (a.pn) return a.pn; const used = new Set([...g.squad.map((m) => m.name), ...(g.troops || []).map((t) => t.a.pn).filter(Boolean)]); for (let k = 0; k < POOL.length; k++) { const n = POOL[(a.id * 7 + k) % POOL.length]; if (!used.has(n)) return (a.pn = n); } return (a.pn = 'Soldado ' + a.id); }
export const unitName = (s) => (/^Guarnición/.test(s || '') ? 'la guarnición' : s || 'otra unidad');

export class Allies {
  constructor(g) { this.g = g; g.allies = this; g.manName = (a) => manName(g, a); this.t = 0; this.lead = new Map(); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  // ---------------------------------------------------------------- reclutar
  // hombres de otras unidades al alcance de la mano (también en un invitado: la validación es del anfitrión)
  acts(a) { const g = this.g; if (!g.troops || a.veh || squadOf(g) >= TEAM_MAX) return []; let b = null; for (const t of g.troops) { const o = t.a; if (!o.alive || o.k9 || o.downed || o.gone || o.asleep || o.captive || o.hostage || o.noRec || o.trans || (o.veh && o.veh.speed > 1)) continue; const d = dist(o.x, o.y, a.x, a.y); if (d < REACH && (!b || d < b.d)) b = { o, d }; } return b ? [{ id: 'rec' + b.o.id, x: b.o.x, y: b.o.y, r: REACH, l: `Reclutar a ${manName(g, b.o)}${b.o.kit && b.o.kit.medpack ? ', médico' : b.o.kit && b.o.kit.role === 'ammo' ? ', municionero' : ''}, de ${unitName(b.o.sp && b.o.sp.sq)}`, d: 1.4 }] : []; }
  why(t) { const g = this.g, u = t && t.wu, w = g.war; if (t && t.a.noRec) return 'Es quien conduce: se vuelve con el vehículo'; if (t && t.zg && t.a.alive && !t.a.downed) return squadOf(g) >= TEAM_MAX ? `El equipo está completo: ${TEAM_MAX} como mucho` : t.visible && t.tgt ? 'Ahora no: está en combate' : t.a.veh && t.a.veh.speed > 1 ? 'Va en un vehículo en marcha' : ''; if (!t || !u || !t.a.alive || t.a.downed) return 'No puede venir'; if (squadOf(g) >= TEAM_MAX) return `El equipo está completo: ${TEAM_MAX} como mucho`; if (u.fight || (t.visible && t.tgt)) return 'Ahora no: están en combate'; if (t.a.veh && t.a.veh.speed > 1) return 'Va en un vehículo en marcha'; if (w.able(u).length < 3) return `${u.name} no puede perder a nadie más`; if (t.sp.role === 'leader' || (t.man && t.man.r === 'leader')) return 'Es el jefe de su unidad: no la va a dejar'; return ''; }
  recruit(id, by) {
    const g = this.g, F = g.front, t = (g.troops || []).find((q) => q.a.id === id); if (!t || !by.alive || dist(t.a.x, t.a.y, by.x, by.y) > CALL) return 'Está demasiado lejos'; const no = this.why(t); if (no) return no; const a = t.a, m = t.man || null, u = t.wu || { id: 0, name: 'su unidad', men: [] }, name = manName(g, a), role = t.role === 'medic' ? 'medic' : t.role === 'ammo' ? 'ammo' : ROLE[a.guns[0].id] || 'rifle';
    if (t.zg) { t.zg.drop(t); } this.detach(t); if (a.veh && a.seat === 0) a.veh.pilot = null; u.men = u.men.filter((q) => q !== m); if (m && F) F.men.delete(m.id); a.act = null; a.low = false; a.role = role; a.ammoBag = undefined; a.setInventory(buildLoadout(role)); a.rec = { u: u.id, un: u.name, m, role }; const ai = this.join(a, name, role, by); g.net && g.net.toReady({ t: 'join', id: a.id, n: name, r: role, i: ai.idx, un: u.name }); g.later(0.5, () => a.alive && ai.callout('Voy con vosotros.', 'ack_follow')); if (g.war && u.id) g.war.event('recluta', a.x, a.y, `${name} deja ${u.name} y se une a Falcon`, { side: 0, u: [u.id] }); return `${name} se une al equipo`;
  }
  detach(t) { const g = this.g, c = t.cmd; for (const L of [g.ai, g.troops, t.squad.members, c ? c.ais : []]) { const k = L.indexOf(t); if (k >= 0) L.splice(k, 1); } if (t.squad.leader === t) t.squad.leader = null; if (c) c.l0 = null; t.cmd = null; }
  join(a, name, role, by) { const g = this.g; a.role = role; a.kit.role = role; a.pn = name; const idx = g.squad.reduce((n, m) => Math.max(n, m.idx ?? 0), -1) + 1; let ai; if (this.auth) { ai = new FriendlyAI(g, a, { dir: a.aim, role }, g.fsq, idx, name); ai.leaderA = by || null; ai.roe = g.squad.find((m) => m.a.alive)?.roe || 'free'; g.ai.push(ai); } else { const k = (g.troops || []).findIndex((t) => t.a === a); if (k >= 0) g.troops.splice(k, 1); ai = { a, name, idx, status: '', roe: 'free', order: { type: 'follow' }, visible: false, tgt: null, callout() {}, command() {} }; } g.squad.push(ai); if (g.mates) g.mates.splice(g.squad.length - 1, 0, ai); return ai; }
  // devolver a un reclutado a su unidad, si todavía existe
  dismiss(id) {
    const g = this.g, F = g.front, ai = g.squad.find((q) => q.a.id === id), R = ai && ai.a.rec; if (!R || !ai.a.alive || ai.a.downed) return 'No puede irse ahora'; const u = g.war && R.u && g.war.unit(R.u); if (!u || u.dead) return `${R.un} ya no existe: se queda`; const a = ai.a; if (a.veh || a.trans) return 'Tiene que bajar antes del vehículo'; if (a.mort) g.fires.leave(a);
    for (const L of [g.ai, g.squad, g.mates || [], g.fsq.members]) { const k = L.indexOf(ai); if (k >= 0) L.splice(k, 1); } const sq = g.squads[u.name] || (g.squads[u.name] = new Squad(g, u.name)), t = new TroopAI(g, a, Object.assign({}, a.sp, { st: 'idle', sq: u.name, x: a.x, y: a.y, role: undefined }), sq); t.man = R.m; t.wu = u; u.men.push(R.m); F.men.set(R.m.id, t); g.ai.push(t); (g.troops || (g.troops = [])).push(t); a.rec = null; const c = F.cmds.get(u.id); if (c) { t.cmd = c; t.sp.pl = c.ais.length; c.ais.push(t); c.l0 = null; } else { const h = g.war.inst(u.home); t.home = { x: h ? h.gate[0][0] : u.x, y: h ? h.gate[0][1] : u.y, dir: 0 }; } g.net && g.net.toReady({ t: 'licen', id }); return `${ai.name} vuelve con ${u.name}`;
  }
  // ---------------------------------------------------------------- unidades
  busy(u) { const O = this.g.front.ops; return !!(O && O.op.main.some((o) => !o.s && o.u === u.id)); }
  // t: 'seguir', 'ir', 'asaltar', 'libre'
  order(id, t, x, y, by) {
    const g = this.g; if (id >= CO_ID && g.lib && g.lib.co) return g.lib.co.radio(id - CO_ID, t, x, y, by); const w = g.war, u = w && w.unit(id); if (!u || u.side || u.type === 'gar' || u.dead || !w.able(u).length) return 'Esa unidad no puede recibir órdenes'; if (this.busy(u)) return `${u.name} es parte de la operación: ya tiene su tarea`; if (u.broke) return `${u.name} se está retirando`; if (t === 'libre') { this.free(u); w.back(u); this.say(u, 'Recibido, volvemos a lo nuestro.'); return ''; }
    if (t === 'seguir') { if (!u.fol && [...this.lead.keys()].length >= 2) return 'Ya os siguen dos unidades'; u.fol = 1; u.hold = undefined; this.lead.set(u.id, by); u.st = 'halt'; u.route = null; u.wait = 1e9; u.gT = -99; w.orders = w.orders.filter((o) => o.u !== u.id); const e = dist(u.x, u.y, by.x, by.y) / w.speed(u); this.say(u, e < 20 ? 'Recibido, os seguimos.' : `Vamos hacia vosotros: ${e < 90 ? 'un minuto' : Math.round(e / 60) + ' minutos'}.`); this.step(u); return ''; }
    this.free(u); const G = t === 'asaltar' ? { k: 'help', x, y, tx: x, ty: y } : { k: 'hold', x, y }; w.orders = w.orders.filter((o) => o.u !== u.id); u.sent = 1; if (!w.go(u, G)) { const r = !w.motor(u) && w.T.route(u.x, u.y, x, y); if (!r) return `${u.name} no tiene camino hasta ahí`; } u.hur = t === 'asaltar' ? 1 : 0; this.say(u, t === 'asaltar' ? 'Recibido, vamos al asalto.' : 'Recibido, en camino.'); return '';
  }
  free(u) { u.fol = 0; this.lead.delete(u.id); if (u.wait > 1e8) u.wait = 5; }
  say(u, t) { const g = this.g; g.audio?.radio(g.player.a.x, g.player.a.y); g.hud?.squadMsg(u.name, t); if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'rad', n: u.name, x: t }); }
  update(dt) { if (!this.auth || !this.lead.size) return; this.t -= dt; if (this.t > 0) return; this.t = 0.5; for (const id of [...this.lead.keys()]) { const u = this.g.war.unit(id); if (!u || u.dead) { this.lead.delete(id); continue; } if (u.broke) { this.free(u); this.say(u, 'No podemos más, nos retiramos.'); continue; } this.step(u); } }
  // a pie van detrás a pocos metros; motorizados avanzan a saltos: si vais andando, esperan y os alcanzan; si vais en vehículo, van en columna
  step(u) {
    const g = this.g, w = g.war; let h = this.lead.get(u.id); if (!h || !h.alive || h.gone) { h = g.humans.find((q) => q.alive && !q.gone); if (!h) { this.free(u); return; } this.lead.set(u.id, h); }
    const mot = w.motor(u), c = g.front.cmds.get(u.id), l = c && (mot ? c.first && c.first.driver ? c.first : c.lead && c.lead.a : c.lead && c.lead.a), ux = l ? l.x : u.x, uy = l ? l.y : u.y, d = dist(h.x, h.y, ux, uy), hv = h.veh && h.veh.speed > 1.5, far = mot ? (h.veh ? 26 : 62) : 13, near = mot ? (hv ? 14 : 24) : 6.5, go = u.goal && u.st === 'move' ? dist(u.goal.x, u.goal.y, h.x, h.y) : 99;
    if (d > far && (u.st !== 'move' || (w.t - u.gT > (mot ? 3 : 1.6) && go > (mot ? 9 : 5)))) { let R = d > 60 || mot ? w.T.route(ux, uy, h.x, h.y, mot ? 'wheels' : 'foot') : null; if (mot && R) { const cut = h.veh ? 12 : 20; while (R.length > 1 && dist(R[R.length - 1][0], R[R.length - 1][1], h.x, h.y) < cut) R.pop(); if (dist(R[R.length - 1][0], R[R.length - 1][1], ux, uy) < 8) R = null; } if (!R && mot) return; const a = Math.atan2(uy - h.y, ux - h.x); u.route = R || [[h.x + Math.cos(a) * 5, h.y + Math.sin(a) * 5]]; u.goal = { k: 'hold', x: h.x, y: h.y }; u.ri = 0; u.st = 'move'; u.wait = 0; u.gT = w.t; u.hur = d > 22 || h.sprint ? 1 : 0; }
    else if (d < near && u.st === 'move' && !hv) { u.route = null; u.st = 'halt'; u.wait = 1e9; } else if (u.st !== 'move') u.wait = 1e9;
  }
  // petición de un invitado
  onReq(m, by) { if (m.k === 'rec') return this.recruit(m.id, by); if (m.k === 'fuera') return this.dismiss(m.id); return this.order(m.id, m.o, m.x, m.y, by); }
  state() { return this.g.squad.filter((m) => m.a.rec || m.a.enl).map((m) => [m.a.id, m.name, m.a.role, m.idx, m.a.rec ? m.a.rec.un : 'Falcon']); }
  apply(q) { const g = this.g, a = g.net.byId.get(q[0]); if (!a || g.squad.some((m) => m.a === a)) return; a.rec = { un: q[4] }; a.setInventory(buildLoadout(q[2])); const m = this.join(a, q[1], q[2]); m.idx = q[3]; g.hud?.toast(`${q[1]} se une al equipo`); }
  gone(id) { const g = this.g, m = g.squad.find((q) => q.a.id === id); if (!m) return; for (const L of [g.squad, g.mates || []]) { const k = L.indexOf(m); if (k >= 0) L.splice(k, 1); } m.a.rec = null; (g.troops || (g.troops = [])).push({ a: m.a, sp: m.a.sp, state: 'idle', say() {} }); }
}
// pedirlo desde la interfaz, sea quien sea quien lleva la partida
export function ask(g, m) { const by = g.player.a; if (!by.alive) return; if (g.net && !g.net.isHost) { g.net.toHost(Object.assign({ t: 'aliado', by: by.id }, m)); return; } const e = g.allies && g.allies.onReq(m, by); if (e) g.hud?.toast(e); }
