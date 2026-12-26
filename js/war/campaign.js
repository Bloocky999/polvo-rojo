// Campaña: una guerra que sigue entre operación y operación, el equipo que la juega y lo que cambia cada vez. Es el dueño del
// estado que se guarda; no sabe nada de pantallas ni de la red. El anfitrión (o quien juega solo) es el único que la toca.
import { gain, rankIx, rankOf, xpOf } from '../sim/vet.js';
import { POOL, renamed } from '../sim/names.js';
import { RNG, clamp } from '../core/util.js';
import { War, INST } from './war.js';
import * as Th from './theatre.js';
import { repaired } from './return.js';
import { packInv, unpackInv, topUp, kitCost, buildLoadout, ROLES, squadRoles } from '../sim/items.js';
export const CVER = 1;
const H = 3600, NAMES = POOL;
const MAXP = { head: 35, thorax: 85, stomach: 70, armL: 60, armR: 60, legL: 65, legR: 65 }, clone = (o) => JSON.parse(JSON.stringify(o));
// huella del mapa: si una versión nueva del juego lo generara distinto, las posiciones guardadas dejarían de valer
export const mapSig = (T) => { let h = 2166136261; const s = JSON.stringify([T.size, T.sites.map((q) => [q.id, q.inst || q.kind, q.r.map(Math.round)]), T.posts.filter((p) => !p.nu).map((p) => [p.id, p.kind, Math.round(p.x), Math.round(p.y)])]); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

export const CREW_MAX = 10; // hombres en el equipo de campaña; salen todos los que estén bien, hasta SQUAD_MAX
export class Campaign {
  constructor(T) { this.T = T; }
  hook() { this.w.on.repaired = [(i) => repaired(this.world, i.id)]; return this; }
  static create(T, o = {}) {
    const c = new Campaign(T), R = new RNG((T.seed ^ 0x51f3a9) >>> 0), w = (c.w = War.create(T, { diff: o.diff || 'veterano' })); Th.begin(w); Object.assign(c, { v: CVER, id: o.id || 'c' + T.seed.toString(36) + '-' + (o.stamp || 0).toString(36), name: o.name || T.name, sig: mapSig(T), size: T.size, seed: T.seed, h0: 5 + R.int(0, 9), n: 0, cur: null, res: [], hist: [], seenEv: 0, world: null, over: '', mid: 1, extra: 0, notes: [], guests: {} });
    // la guerra ya llevaba días cuando llega el equipo: cada semilla empieza en una situación distinta
    w.pace = 8; const pre = 6 + R.int(0, 14); for (let k = 0; k < pre * 900; k++) w.tick(4); w.log = w.log.filter((e) => e.k === 'control' || e.k === 'sabotaje').slice(-6); c.absorb();
    const role = ROLES[o.role] && o.role !== 'k9' ? o.role : 'rifle', roles = [role, ...(Array.isArray(o.squad) && o.squad.length ? o.squad : squadRoles(role))], pool = NAMES.slice(); c.team = []; roles.forEach((r, k) => c.team.push(c.soldier(k ? pool.splice(k === 1 ? 0 : R.int(0, pool.length - 1), 1)[0] : o.me || 'Tú', r, k === 0))); for (let k = 0; k < 2; k++) c.team.push(c.soldier(pool.splice(R.int(0, pool.length - 1), 1)[0], R.pick(['rifle', 'medic', 'dmr', 'assault']))); return c.hook();
  }
  soldier(name, role, me) { return { id: 'h' + this.mid++, name, role, me: me ? 1 : 0, st: 'ok', hp: 1, H: null, inv: packInv(buildLoadout(role)), rest: 0, ops: 0, kills: 0 }; }
  // ---------------------------------------------------------------- guardar y cargar (datos sueltos, sin objetos del juego)
  save() { const { v, id, name, sig, size, seed, h0, n, cur, res, hist, seenEv, world, over, mid, extra, notes, team, guests } = this; return clone({ v, id, name, sig, size, seed, h0, n, cur, res, hist, seenEv, world, over, mid, extra, notes, team, guests, w: this.w.save() }); }
  static load(T, d) { if (!d || !d.w || !d.team) throw new Error('no es una campaña'); const c = new Campaign(T); Object.assign(c, clone(d)); c.w = War.load(T, d.w); for (const m of c.team) m.name = renamed(m.name); if (c.cur) { c.notes.push(`La operación ${c.cur.name} se interrumpió. La situación es la de antes de salir.`); c.cur = null; } return c.hook(); }
  // ---------------------------------------------------------------- reloj
  get day() { return Math.floor(this.hours / 24) + 1; } get hours() { return this.h0 + this.w.t / H; } get hour() { return this.hours % 24; } get clock() { const h = this.hour; return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; } get night() { const h = this.hour; return h < 6 || h >= 20; }
  when(t) { const h = this.h0 + t / H; return `Día ${Math.floor(h / 24) + 1}, ${String(Math.floor(h % 24)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; }
  // la guerra sin el equipo. Se puede llamar a trozos: advance(1) ocho veces es lo mismo que ocho horas seguidas
  advance(hours) { const w = this.w; if (this.over) return; w.near = null; w.closest = null; w.presence = null; w.pace = 8; w.live.clear(); for (let k = 0; k < hours * 4; k++) { for (let q = 0; q < 225; q++) w.tick(4); this.recover(0.25); } w.pace = 1; this.absorb(); this.status(); }
  // heridas y descanso: hacen falta tiempo y botiquines
  recover(h) {
    const S = this.base.res; for (const m of [...this.team, ...Object.values(this.guests)]) { if (m.st === 'baja') continue; if (m.st === 'camino') { m.rest -= h; if (m.rest <= 0) { m.st = 'ok'; m.rest = 0; this.notes.push(`${m.name} se incorpora al equipo`); } continue; } if (!m.H) { if (m.hp < 1) m.hp = 1; continue; }
      const med = S.med > 0.05, k = h * (med ? 0.045 : 0.012); let full = true; for (const p in MAXP) { m.H.p[p] = Math.min(MAXP[p], m.H.p[p] + MAXP[p] * k); if (m.H.p[p] < MAXP[p] - 0.01) full = false; } m.H.b = Math.min(5000, m.H.b + 5000 * k * 0.8); if (m.H.b < 4990) full = false; if (med) S.med = Math.max(0, S.med - 0.18 * h); this.fit(m); if (full) { m.H = m.H.pl < 100 ? { p: Object.assign({}, MAXP), b: 5000, pl: m.H.pl } : null; if (m.st === 'herido') { m.st = 'ok'; this.notes.push(`${m.name} está recuperado`); } if (m.H && S.parts > 0.5) { S.parts -= 0.5; m.H = null; } } }
  }
  fit(m) { if (!m.H) { m.hp = 1; return; } let q = 1; for (const p in MAXP) q = Math.min(q, 0.35 + 0.65 * clamp(m.H.p[p] / MAXP[p], 0, 1)); let s = 0; for (const p in MAXP) s += clamp(m.H.p[p] / MAXP[p], 0, 1) / 7; m.hp = +Math.min(s, clamp((m.H.b - 2000) / 3000, 0, 1), q + 0.2).toFixed(3); if (m.st !== 'baja' && m.st !== 'camino') m.st = m.hp < 0.72 ? 'herido' : 'ok'; }
  hoursLeft(m) { if (m.st === 'camino') return Math.ceil(m.rest); if (!m.H) return 0; let k = 0; for (const p in MAXP) k = Math.max(k, 1 - m.H.p[p] / MAXP[p]); k = Math.max(k, (5000 - m.H.b) / 4000); return Math.ceil(k / (this.base.res.med > 1 ? 0.045 : 0.012)); }
  get base() { return this.w.insts.find((i) => i.kind === 'fob'); }
  get me() { return this.team.find((m) => m.me) || null; }
  get ready() { return this.team.filter((m) => m.st === 'ok'); }
  // lo gastado se repone de los almacenes de la base; si no hay, se sale con lo que quede
  restock(m, ammo) { const S = this.base.side === 0 ? this.base.res : { ammo: 0, med: 0 }, inv = unpackInv(m.inv), c = topUp(inv, m.role, ammo, S, m.kit); S.ammo = Math.max(0, S.ammo - c.ammo); S.med = Math.max(0, S.med - c.med); m.inv = packInv(inv); return c; }
  setRole(m, role) { if (!ROLES[role] || m.role === role) return; m.role = role; m.kit = null; const inv = buildLoadout(role); m.inv = packInv(inv); this.base.res.ammo = Math.max(0, this.base.res.ammo - 2); }
  // equipo a gusto del jugador (null: el de su rol). Lo que se añade sale de la base; si no alcanza, no se cambia y se dice qué falta
  setKit(m, inv) { const S = this.base.side === 0 ? this.base.res : { ammo: 0, med: 0 }, N = inv || buildLoadout(m.role), c = kitCost(unpackInv(m.inv), N); if (c.ammo > 0 && c.ammo > S.ammo) return 'En la base no queda munición para eso.'; if (c.med > 0 && c.med > S.med) return 'En la base no queda material médico para eso.'; S.ammo = Math.max(0, S.ammo - c.ammo); S.med = Math.max(0, S.med - c.med); m.inv = packInv(N); m.kit = inv ? m.inv : null; return ''; }
  // sustituto: un hombre de la reserva de la base, que tarda en llegar
  recruit() { const S = this.base.res; if (this.base.side !== 0 || S.men < 1 || this.team.filter((m) => m.st !== 'baja').length >= CREW_MAX) return null; S.men--; const used = new Set(this.team.map((m) => m.name)), L = NAMES.filter((n) => !used.has(n)), R = new RNG((this.seed ^ Math.imul(this.mid, 2654435761)) >>> 0), have = this.team.filter((m) => m.st !== 'baja').map((m) => m.role), r = ['rifle', 'medic', 'mg', 'gren', 'dmr', 'assault'].filter((q) => !have.includes(q)); const m = this.soldier(L.length ? R.pick(L) : 'Recluta ' + this.mid, r.length ? R.pick(r) : 'rifle'); m.st = 'camino'; m.rest = 6; this.team.push(m); return m; }
  // un jugador ha caído en plena operación y otro ocupa su sitio: primero alguien del equipo que se quedó en la base; si no, un hombre de la
  // reserva. base: la de la guerra en marcha, que es de donde sale. El caído queda como baja desde ya; finish lo cuenta con las demás
  relieve(id, kills, role, base) {
    const old = this.find(id), cur = this.cur; if (!old || !cur) return null; const own = this.team.includes(old), use = own && this.ready.find((m) => !cur.crew.includes(m.id)); if (!use && (base.side !== 0 || base.res.men < 1)) return null;
    old.st = 'baja'; old.when = this.when(this.w.t); old.op = cur.name; old.ops++; old.kills += kills || 0; (cur.lost || (cur.lost = [])).push(old.name); const me = old.me; old.me = 0; let m = use;
    if (m) { if (m.role !== role) this.setRole(m, role); } else { base.res.men--; const key = own ? null : Object.keys(this.guests).find((k) => this.guests[k] === old), used = new Set(this.team.map((q) => q.name)); m = this.soldier(own ? NAMES.find((n) => !used.has(n)) || 'Relevo ' + this.mid : old.name, role); if (own) this.team.push(m); else this.guests[key] = m; } m.me = me; cur.crew.push(m.id); return m;
  }
  // ---------------------------------------------------------------- salir y volver
  // plan: { war, op, sel, start } de la planificación · crew: quién sale. Deja anotado que hay una operación en curso
  depart(plan, crew) { this.n++; this.cur = { n: this.n, id: plan.op.id, name: plan.op.name, type: plan.op.type, t: this.w.t, crew: crew.map((m) => m.id), snap: this.snapshot() }; for (const m of crew) this.restock(m); return this.cur; }
  snapshot() { const w = this.w; return { i: Object.fromEntries(w.insts.map((i) => [i.id, [i.side, i.dmg, Math.round(i.res.ammo), Math.round(i.res.fuel), i.gone ? 1 : 0]])), u: Object.fromEntries(w.units.filter((u) => !u.dead).map((u) => [u.id, [u.side, w.able(u).length, u.name]])), v: w.vehs.filter((v) => v.pool && !v.dead).map((v) => v.id), e: w.log.length ? w.log[w.log.length - 1].id : 0 }; }
  // vuelta de una operación. n: número con el que salió. Si ya se aplicó, no hace nada: el resultado cuenta una sola vez
  finish(n, r) {
    if (!this.cur || this.cur.n !== n || this.res.some((q) => q.n === n)) return null; const cur = this.cur; this.w = War.load(this.T, r.war); this.hook(); const w = this.w; this.world = r.world || this.world; for (const v of w.vehs) if (v.pool) { if (v.away) { v.away = 0; continue; } v.live = 0; if (v.dead) continue; const b = this.base, safe = Math.hypot(v.x - b.x, v.y - b.y) < 150 || (r.ext && Math.hypot(v.x - r.ext.x, v.y - r.ext.y) < 70) || w.insts.some((i) => i.side === 0 && v.x > i.r[0] - 10 && v.x < i.r[2] + 10 && v.y > i.r[1] - 10 && v.y < i.r[3] + 10); if (safe) { v.field = 0; v.x = b.gate[0][0]; v.y = b.gate[0][1]; } else { v.field = 1; v.wait = 0; } }
    // el equipo: cada cual vuelve como está
    const lost = (cur.lost || []).slice(), hurt = []; for (const q of r.crew) { const m = this.find(q.id); if (!m) continue; const xp0 = xpOf(m); m.ops++; m.kills += q.kills || 0; m.xp = xp0; if (!q.dead) { m.xp = +(xp0 + gain(r.done.st, q.kills)).toFixed(2); if (rankIx(m.xp) > rankIx(xp0)) this.notes.push(`${m.name} ya es ${rankOf(m.xp)}`); } if (q.dead) { m.st = 'baja'; m.when = this.when(w.t); m.op = cur.name; m.me = 0; lost.push(m.name); continue; } m.H = q.H && (q.H.pl < 100 || q.H.b < 4990 || Object.keys(MAXP).some((p) => q.H.p[p] < MAXP[p] - 0.5)) ? q.H : null; m.inv = q.inv || m.inv; this.fit(m); if (q.down) { m.st = 'herido'; m.hp = Math.min(m.hp, 0.4); } if (m.st === 'herido') hurt.push(m.name); }
    for (const q of r.rec || []) { const u = w.unit(q.u); if (this.team.filter((m) => m.st !== 'baja').length >= CREW_MAX) { if (u && !u.dead) u.men.push(q.m); continue; } const used = this.team.some((m) => m.name === q.name), m = this.soldier(used ? `${q.name} (${q.un})` : q.name, q.role); m.ops = 1; m.kills = q.kills; m.inv = q.inv || m.inv; m.H = q.H; this.fit(m); this.team.push(m); this.notes.push(`${m.name}, de ${q.un}, se queda con el equipo`); }
    if (!this.me) { const nx = this.ready[0] || this.team.find((m) => m.st === 'herido'); if (nx) { nx.me = 1; this.notes.push(`${nx.name} toma el mando del equipo`); } }
    for (const q of r.rec || []) { const s = cur.snap.u[q.u]; if (s && s[1] > 0) s[1]--; } const fx = this.effects(cur.snap, r.done, lost, hurt), civ = r.done.civ || 0, out = { n, t: w.t, name: cur.name, type: cur.type, st: r.done.st, main: r.done.main, sec: r.done.sec, dur: r.done.t, kills: r.done.kills, lost, hurt, fx }; if (civ) { // cada civil muerto por nuestro fuego cuesta la confianza de la gente y le da hombres a la milicia
      out.fx.push(`${civ === 1 ? 'Ha muerto un civil' : `Han muerto ${civ} civiles`} por nuestro fuego: la gente nos cuenta menos y la milicia recluta a los suyos`); const T = w.insts.filter((i) => i.side === 1 && ['town', 'village'].includes(i.kind) && !i.gone); if (T.length) { const i = T[n % T.length]; i.res.men = (i.res.men || 0) + civ * 2; } }
    this.res.push(out); this.cur = null; this.after(r.done, cur); this.absorb(); this.status(); return out;
  }
  find(id) { return this.team.find((m) => m.id === id) || Object.values(this.guests).find((m) => m.id === id) || null; }
  // qué ha cambiado de verdad, comparando el antes y el después
  effects(a, done, lost, hurt) {
    const w = this.w, L = []; for (const i of w.insts) { const b = a.i[i.id]; if (!b) continue; if (b[0] !== i.side) L.push(i.side === 0 ? `${i.name} pasa a nuestras manos: servirá de entrada y de apoyo` : `Se pierde ${i.name}`); else if (b[0] === 1 && !b[4] && i.gone) L.push(`${i.name} se queda sin guarnición`); if (b[1] < 1 && i.dmg >= 1) L.push(i.kind === 'comms' ? `La milicia pierde la radio: sus avisos tardarán ${i.kind === 'comms' ? 'minutos' : ''} y sus refuerzos llegarán tarde` : i.kind === 'industry' ? `${i.name} deja de funcionar` : `Arden las reservas de ${i.name}: ${Math.max(0, b[2] - Math.round(i.res.ammo))} cajas de munición y ${Math.max(0, b[3] - Math.round(i.res.fuel))} litros menos`); }
    let men = 0, own = 0; const gone = []; for (const id in a.u) { const u = w.unit(+id), [s, n, name] = a.u[id], k = u && !u.dead ? w.able(u).length : 0; if (s) { men += Math.max(0, n - k); if (!k && n) gone.push(name); } else own += Math.max(0, n - k); } if (men) L.push(`La milicia tiene ${men} ${men === 1 ? 'hombre' : 'hombres'} menos en pie${gone.length ? `. Deshechas: ${gone.slice(0, 3).join(', ')}${gone.length > 3 ? ' y otras' : ''}` : ''}`); if (own) L.push(`Otras unidades propias pierden ${own} ${own === 1 ? 'hombre' : 'hombres'}`);
    for (const id of a.v) { const v = w.veh(id); if (!v || v.dead) L.push(`Se pierde el ${Th.VNAME[v ? v.type : 'humvee_gun']}`); else if (v.field) L.push(`El ${Th.VNAME[v.type]} se queda en el campo: habrá que recogerlo`); } if (lost.length) L.push(`${lost.length > 1 ? 'Caen' : 'Cae'} ${lost.join(', ')}`); if (hurt.length) L.push(`${hurt.length > 1 ? 'Heridos' : 'Herido'}: ${hurt.join(', ')}`); if (!L.length) L.push('Nada cambia sobre el terreno'); return L;
  }
  // lo que hace cada bando al saber cómo ha ido
  after(done, cur) {
    const w = this.w, op = cur; if (done.st === 'exito' && op.type === 'rescate' && this.team.filter((m) => m.st !== 'baja').length < 7) { const who = done.main[0][0].replace(/^Liberar a (el |la )?/, ''), m = this.soldier(who.split(' ').slice(-1)[0], /doctor/.test(who) ? 'medic' : 'rifle'); m.st = 'camino'; m.rest = 12; this.team.push(m); this.notes.push(`${m.name}, liberado en ${op.name}, pide quedarse con el equipo`); }
    // un ataque fallido pone sobre aviso: la milicia refuerza el sitio con quien tenga libre
    if (done.st === 'fracaso' && done.inst) { const i = w.inst(done.inst); if (i && i.side === 1) { const p = w.pick(1, i.gate[0][0], i.gate[0][1], ['sec', 'inf', 'asalto'], 2); if (p) { w.order(p.u, { k: 'take', x: i.x, y: i.y, inst: i.id }, 60); w.event('refuerzo', i.x, i.y, `${p.u.name} refuerza ${i.name} después del ataque`, { side: 1, i: i.id, u: [p.u.id], see: 1 }); } i.dig = (i.dig || 0) + 10; } }
  }
  // ---------------------------------------------------------------- historial: solo lo que el jugador ha podido saber
  absorb() { const w = this.w; for (const e of w.log) { if (e.id <= this.seenEv) continue; if (e.rel && !(e.k === 'convoy' && e.side === 0 && this.hist.filter((q) => q.k === 'convoy').length > 30)) this.hist.push({ id: e.id, t: Math.round(e.t), z: e.z || 0, k: e.k, x: e.x, y: e.y, u: e.u || [], txt: e.txt, rel: e.rel, side: e.side, res: e.res || '', fx: CONS[e.k] || '' }); } if (w.log.length) this.seenEv = Math.max(this.seenEv, w.log[w.log.length - 1].id); if (this.hist.length > 600) this.hist.splice(0, this.hist.length - 600); }
  status() {
    if (this.over) return; const w = this.w, foe = w.insts.filter((i) => i.side === 1 && !i.gone), val = foe.reduce((s, i) => s + INST[i.kind].val, 0), all = w.insts.filter((i) => i.kind !== 'fob').reduce((s, i) => s + INST[i.kind].val, 0); if (!foe.some((i) => i.kind === 'base' || i.kind === 'depot') && val < all * 0.45) this.over = 'ganada'; else if (this.base.side !== 0) this.over = 'perdida'; else if (!this.team.some((m) => m.st !== 'baja') && this.base.res.men < 1) this.over = 'perdida';
  }
  control() { const w = this.w; let a = 0, t = 0; for (const i of w.insts) { if (i.kind === 'fob') continue; const v = INST[i.kind].val; t += v; if (i.side === 0) a += v; } return a / t; }
}
const CONS = { control: 'Cambia el control de la zona', sabotaje: 'La instalación deja de cumplir su función', cortada: 'Los almacenes no se reponen', abandono: 'La zona queda sin guarnición', reparacion: 'La instalación vuelve a funcionar', vehiculo: 'Un vehículo menos', baja: 'La unidad desaparece', nueva: 'Hay una unidad más', fortifica: 'Será más difícil de tomar', sinrefuerzos: 'Nadie acude' };
