// Reconquista: la campaña de Karzhán. 50 sectores en manos de la milicia, bases avanzadas que levantan los jugadores, material que hay que
// ganar y transportar, y un enemigo que se va poniendo en guardia. Solo piensa en el anfitrión; a los invitados les llega view().
// La gente, los vehículos y los objetos los ponen las piezas de siempre (Zeus, vehículos, IA): aquí se decide qué, dónde y cuándo.
import { Actor } from '../sim/actors.js';
import { FriendlyAI } from '../sim/ai.js';
import { buildLoadout, SQUAD_MAX } from '../sim/items.js';
import { COMPS } from '../sim/zeusCat.js';
import { POOL } from '../sim/names.js';
import { giveMedic } from '../world/milicia.js';
import { dist, clamp, S, srnd as rnd, RNG } from '../core/util.js';
import { Relay } from './relay.js';
import { setVet, gain, rankIx, rankOf } from '../sim/vet.js';
export const KIT = 50; // unidades de material por caja
export const RES = ['suministros', 'munición', 'combustible'];
const DIF = { recluta: 0.75, veterano: 1, elite: 1.25 }, KIND = { capital: 'capital', pueblo: 'town', fabrica: 'industry', base: 'base', torre: 'comms' }, NAMES = ['Halcón', 'Cobra', 'Lince', 'Tejón', 'Gavilán', 'Zorro'];
// carga: cajas que caben en cada vehículo
export const LOAD = { humvee_cargo: 4, truck: 8, technical: 2, humvee_gun: 1, humvee_armor: 1 };
// catálogo de la base. c: coste · b: bases enemigas tomadas que hacen falta
export const SHOP = {
  veh: [['humvee_cargo', 'Humvee de carga', [40, 0, 20], 0, 'Lleva 4 cajas y levanta bases'], ['truck', 'Camión', [55, 0, 30], 0, 'Lleva 8 cajas y levanta bases'], ['technical', 'Technical', [45, 25, 15], 0, 'Rápido, con ametralladora'], ['humvee_gun', 'Humvee artillado', [70, 40, 25], 0, 'M2 en torreta'], ['humvee_armor', 'Humvee blindado', [110, 60, 35], 1, 'Pide haber tomado 1 base'], ['bmp1', 'BMP-1 capturado', [220, 140, 80], 3, 'Pide haber tomado 3 bases']],
  men: [['mate', 'Operador para Halcón', [15, 5, 0], 0, `Cubre una baja o amplía tu equipo, hasta ${SQUAD_MAX}`], ['g_fire', 'Equipo de fuego', [40, 25, 0], 0, 'Cuatro soldados, uno es médico. Defienden, o te siguen con F'], ['g_squad', 'Escuadra', [75, 45, 0], 0, 'Ocho soldados, uno es médico'], ['g_hmg', 'Humvee con dotación', [115, 60, 30], 1, 'Pide haber tomado 1 base']],
  def: [['e:m2t', 'M2 en trípode', [30, 25, 0], 0, 'Se coloca delante de ti'], ['e:m240', 'M240B en trípode', [20, 15, 0], 0, 'Se coloca delante de ti'], ['t:mort', 'Mortero de 60 mm', [35, 40, 0], 0, 'Con 30 granadas'], ['k_wall', 'Muro de HESCO', [12, 0, 0], 0, 'Nueve cestones'], ['k_check', 'Control de carretera', [20, 0, 0], 0, 'Barreras y sacos']],
};
const COST = { fob: [60, 0, 0], arm: [0, 6, 0], fix: [8, 0, 12], gar: [35, 30, 0], aid: [30, 0, 0], back: [10, 0, 0] };
const TASK = { cache: ['Volar un alijo', 'Hay munición escondida. Destrúyela', 4], hvt: ['Eliminar a un jefe', 'Un mando de la milicia y su escolta', 6], scout: ['Reconocer un sector', 'Obsérvalo desde menos de 260 m durante 20 s', 0], convoy: ['Emboscar un convoy', 'Un camión con escolta entre dos sectores', 5] };
// trazado de una base avanzada, mirando hacia +x: recinto de cestones con dos salidas
export const RAD = [0.4, -9.1]; // la radio de la base: se usa de pie, delante de ella
const FOB = (() => { const L = [], w = 15, d = 11; for (let k = -13; k <= 13; k++) { const u = k * 1.08; if (Math.abs(k) > 0) L.push(['hesco', u, -d, 0], ['hesco', u, d, 0]); } for (let k = -9; k <= 9; k++) { const v = k * 1.08; if (Math.abs(k) > 3) L.push(['hesco', w, v, 0], ['hesco', -w, v, 0]); } L.push(['camo_net', -4, -5.6, 0], ['radio_desk', RAD[0], RAD[1], 0], ['mast', RAD[0] - 1.9, RAD[1] - 0.3, 0], ['table', -2.8, -5.8, 0], ['container', -10, 7, 0], ['container', -3.4, 7.6, 0], ['genset', -11.6, -7.2, 1.57], ['fuel_tank', 8.6, 7.6, 0], ['crate', 3, -8.6, 0.1], ['crate', 4.4, -8.4, 0.3], ['crate', 5.7, -8.7, 0], ['ammo', 7.4, -8.2, 0], ['ammo', 8.8, -8.4, 0.2], ['sandbags', 17.4, -5.4, 1.57], ['sandbags', 17.4, 5.4, 1.57], ['sandbags', -17.4, -5.4, 1.57], ['sandbags', -17.4, 5.4, 1.57]); return L; })();
const PLOT = [-18, -12, -6, 0, 6, 12, 18].flatMap((u) => [-13, -9, -4.5, 0, 4.5, 9, 13].map((v) => [u, v]));
const inbox = (r, m, x, y) => x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m;
const pay = (c) => c.map((v, i) => (v ? `${v} de ${RES[i]}` : '')).filter(Boolean).join(', ');
export const radioAt = (f) => { const c = Math.cos(f.a || 0), s = Math.sin(f.a || 0); return [+(f.x + RAD[0] * c - (RAD[1] + 0.95) * s).toFixed(2), +(f.y + RAD[0] * s + (RAD[1] + 0.95) * c).toFixed(2)]; };
export class Lib {
  constructor(g, st) {
    this.g = g; g.lib = this; this.T = g.terr; this.t = 0; this.t2 = 0; this.waves = []; this.men = new Map(); this.posts = new Map(); this.done = new Set(); this.hold = new Map(); this.cool = new Map(); this.back = new Map(); this.view0 = 0; this.R = () => S.next(); this.killed = g.civil ? g.civil.killed[0] : 0;
    this.s = Object.assign({ v: 1, t: 0, own: {}, str: {}, lock: {}, gone: [], kn: [], fobs: [], res: [160, 120, 110], stock: {}, alert: 8, rep: 0, intel: 6, atk: [], tasks: [], nid: 1, veh: null, gar: [], props: [], msg: [], mn: 0, kills: 0, lost: 0, cap: 0, offers: [], vet: {}, due: {} }, st || {}); // lo que no traiga una partida guardada antes toma su valor de salida
    this.s.op = this.s.op || {}; this.s.why = this.s.why || {}; this.relay = new Relay(this); this.riseT = 0; this.reb = new Map();
    g.events.on('death', (a, k) => this.fell(a, k)); g.extraFocus = () => this.focus();
  }
  get auth() { return !this.g.net || this.g.net.isHost; }
  sec(id) { return this.T.secs[id - 1]; } mine(id) { return !!this.s.own[id]; }
  get humans() { return this.g.humans.filter((h) => h.alive && !h.gone); }
  near(x, y) { let d = 1e9; for (const h of this.humans) d = Math.min(d, dist(h.x, h.y, x, y)); return d; }
  bases() { return this.T.secs.filter((q) => q.t === 'base' && this.mine(q.id)).length; }
  say(t, k = 'info') { const L = this.s.msg; L.push({ t, k }); if (L.length > 6) L.shift(); this.s.mn++; this.g.audio?.radio?.(this.g.player.a.x, this.g.player.a.y); this.push = 1; }
  can(c) { return c.every((v, i) => this.s.res[i] >= v); } take(c) { c.forEach((v, i) => (this.s.res[i] -= v)); this.push = 1; }
  alarm(v) { this.s.alert = clamp(this.s.alert + v, 0, 100); } love(v) { this.s.rep = clamp(this.s.rep + v, -100, 100); }
  pay(c) { return pay(c); }
  where(x, y) { const f = this.fob(x, y, 90); if (f) return ` en ${f.n}`; const q = this.T.secs.reduce((b, S0) => { const d = dist(S0.x, S0.y, x, y); return !b || d < b[0] ? [d, S0] : b; }, null); return q ? `, ${q[0] < 500 ? 'junto a' : `a ${(q[0] / 1000).toFixed(1).replace('.', ',')} km de`} ${q[1].n}` : ''; }
  // ---------------------------------------------------------------- cada pueblo tiene su opinión de nosotros (0 mala, 1 buena): la de partida, lo que
  // haya pasado allí (s.op) y algo de la fama general
  town(S0) { return S0.t === 'pueblo' || S0.t === 'capital'; }
  op(id) { const b = 0.4 + new RNG((id * 7919 + 77) >>> 0).next() * 0.2; return clamp(b + (this.s.op[id] || 0) + this.s.rep / 260, 0, 1); }
  secOf(site) { const m = this.sm || (this.sm = new Map(this.T.sites.map((q) => [q.id, q.sec || 0]))); return m.get(site) || 0; }
  mood(site) { const id = this.secOf(site); return id ? this.op(id) : clamp(0.5 + this.s.rep / 260, 0, 1); }
  swing(site, k, why) { this.sway(this.secOf(site), k, why); }
  sway(id, k, why) { if (!k) return; if (!id) { this.love(k * 12); return; } const v = this.op(id); this.s.op[id] = +clamp((this.s.op[id] || 0) + k, -0.75, 0.75).toFixed(3); if (why) this.s.why[id] = why; this.love(k * 10); this.push = 1; const w = this.op(id), S0 = this.sec(id); if (v >= 0.3 && w < 0.3) this.say(`${S0.n} se ha vuelto contra nosotros. Puede que algunos vecinos cojan las armas`, 'mal'); else if (v < 0.68 && w >= 0.68) this.say(`${S0.n} nos apoya`, 'ok'); }
  // donde nos odian, algún hombre del pueblo saca un fusil y se une a la milicia
  rise(dt) {
    const g = this.g, H = this.humans; this.riseT -= dt; if (this.riseT > 0 || !g.civs || !g.civs.length) return; for (const S0 of this.T.secs) {
      if (!this.town(S0)) continue; const v = this.op(S0.id); if (v >= 0.3 || (this.reb.get(S0.id) || 0) >= 6 || !H.some((h) => inbox(S0.r, 60, h.x, h.y))) continue; if (this.R() > (0.34 - v) * 0.9) continue;
      const L = g.civs.filter((c) => { const a = c.a; if (!a.alive || a.downed || a.remote || c.arm || a.kit.woman || a.kit.old || a.zeus || ['hands', 'hurt', 'down'].includes(c.state) || !inbox(S0.r, 20, a.x, a.y)) return false; const d = this.near(a.x, a.y); return d > 10 && d < 120; }); if (!L.length) continue; const c = L[(this.R() * L.length) | 0], h = H.slice().sort((p, q) => dist(p.x, p.y, c.a.x, c.a.y) - dist(q.x, q.y, c.a.x, c.a.y))[0];
      this.reb.set(S0.id, (this.reb.get(S0.id) || 0) + 1); this.riseT = 14 + this.R() * 20; c.todo = null; c.path = null; c.a.act = null; c.a.startAct('armup', 3.4); c.look = Math.atan2(h.y - c.a.y, h.x - c.a.x); c.arm = g.time + 3.4; c.cryT = -9; c.cry('civ_join'); if ((this.riseN || 0) < g.time) { this.riseN = g.time + 150; this.say(`Hay vecinos de ${S0.n} cogiendo las armas contra nosotros`, 'mal'); } return;
    }
  }
  // el cambio: deja de ser un vecino y pasa a ser un miliciano con su misma ropa
  join(c) {
    const g = this.g, a = c.a, id = this.secOf((g.civil.siteAt(a.x, a.y) || {}).id), x = a.x, y = a.y, dir = a.aim, seed = a.id; c.arm = 0; if (!a.alive || a.downed) return; if (c.h) c.h.dead++; g.zeus.gone(a); const ai = g.spawnHostile({ sq: 'Vecinos ' + (id || 0), x, y, dir, wpn: this.R() < 0.75 ? 'akm' : 'ak74', st: 'idle', reb: seed }); if (!ai) return; ai.a.x = ai.a.px = x; ai.a.y = ai.a.py = y; ai.sec = id; ai.post = -1; if (id && !this.mine(id)) { const M = this.men.get(id) || { L: [], n: 0 }; M.L.push(ai); M.n++; this.men.set(id, M); }
    const h = this.humans.sort((p, q) => dist(p.x, p.y, x, y) - dist(q.x, q.y, x, y))[0]; if (h) { ai.know = { x: h.x + rnd(-3, 3), y: h.y + rnd(-3, 3), t: g.time, seen: false, conf: 0.6 }; ai.set('investigate'); }
  }
  // ---------------------------------------------------------------- arranque
  begin() {
    const g = this.g, s = this.s, Z = g.zeus; Z.free = true; const st = g.D.start;
    if (!s.fobs.length) { const p = this.site(st.x + 58, st.y, 70) || [st.x + 60, st.y - 30]; s.fobs.push({ id: s.nid++, x: p[0], y: p[1], a: 0, n: 'Base ' + NAMES[0] }); }
    for (const f of s.fobs) this.raise(f); for (const p of s.props) Z.put(p[0], p[1], p[2], p[3]);
    if (!s.veh) { const f = s.fobs[0]; for (const [k, dx, dy] of [['humvee_cargo', 6, 2.5], ['humvee_gun', 6, -2.2]]) Z.vehicle(k, f.x + dx, f.y + dy, 0); } else for (const v of s.veh) { const o = g.vehicles.add({ type: v[0], x: v[1], y: v[2], h: v[3], color: 1 }); o.fuel = v[4]; o.crates = v[5]; o.zeus = 1; }
    if (s.mates) for (const [n, r] of s.mates) { if (g.squad.length + g.humans.length >= SQUAD_MAX || g.squad.length >= (s.nsq || 99)) break; const nm = g.squad.some((m) => m.name === n) ? POOL.find((q) => !g.squad.some((m) => m.name === q)) : n, p = Z.spot(st.x - 5 - (g.squad.length % 3), st.y + 1.4 * ((g.squad.length % 4) - 1.5)); if (p) this.enlist(nm, r, p); }
    for (const m of g.squad) setVet(m, s.vet[m.name]); if (!s.offers.length) this.offer(); this.push = 1;
  }
  // una misión cumplida deja experiencia pendiente a quien estaba allí; se asienta al volver con vida a una base
  earn() { for (const m of this.g.squad) if (m.a.alive && this.near(m.a.x, m.a.y) < 900) this.s.due[m.name] = (this.s.due[m.name] || 0) + 1; }
  bank() {
    const s = this.s, up = [], L = []; for (const m of this.g.squad) { const n = s.due[m.name]; if (!n || !m.a.alive || m.a.downed || !this.fob(m.a.x, m.a.y, 60)) continue; const k = (m.a.kc || 0) - (m.kc0 || 0), r = rankIx(m.xp); m.kc0 = m.a.kc || 0; delete s.due[m.name]; setVet(m, (m.xp || 0) + gain('exito', 0) * n + gain('', k) - 1); s.vet[m.name] = m.xp; L.push(m.name); if (rankIx(m.xp) > r) up.push(`${m.name} ya es ${rankOf(m.xp)}`); }
    if (!L.length) return; this.say(`De vuelta en la base. ${up.length ? up.join(', ').replace(/, ([^,]*)$/, ' y $1') : `${L.join(', ').replace(/, ([^,]*)$/, ' y $1')} ${L.length > 1 ? 'ganan' : 'gana'} experiencia`}`, 'ok'); this.save?.();
  }
  // sitio llano y libre cerca de un punto para una base
  site(x, y, r) { const T = this.T; let b = null; for (let k = 0; k < 140; k++) { const a = k * 2.4, q = r * Math.sqrt(k / 140), X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; if (this.bad(X, Y)) continue; const c = q + Math.abs(T.road(X, Y).d - 26) * 0.8; if (!b || c < b[0]) b = [c, X, Y]; } return b && [Math.round(b[1]), Math.round(b[2])]; }
  // por qué no se puede levantar una base en un punto; '' si se puede
  bad(x, y) {
    const T = this.T, h = T.height(x, y); if (x < 24 || y < 24 || x > T.size - 24 || y > T.size - 24) return 'Demasiado cerca del borde'; for (const [u, v] of PLOT) { if (T.road(x + u, y + v).d < 1.5) return 'La base taparía la carretera'; if (T.wadiD(x + u, y + v) < 3) return 'Hay agua'; if (T.rock(x + u, y + v) > 0 || Math.abs(T.height(x + u, y + v) - h) > 3.4) return 'El terreno no es llano'; if (T.siteAt(x + u, y + v)) return 'Hay edificios'; if (T.fields.some((f) => x + u > f.r[0] && x + u < f.r[2] && y + v > f.r[1] && y + v < f.r[3])) return 'Hay una huerta'; } return '';
  }
  raise(f) { const Z = this.g.zeus, c = Math.cos(f.a), s = Math.sin(f.a); f.props = FOB.map(([t, u, v, r]) => Z.put(t, f.x + u * c - v * s, f.y + u * s + v * c, r + f.a)).filter(Boolean).map((q) => q.id); }
  fob(x, y, m = 26) { return this.s.fobs.find((f) => dist(f.x, f.y, x, y) < m) || null; }
  // ---------------------------------------------------------------- milicia: cada trozo que se carga por primera vez trae a los suyos
  populate(k, D) {
    const g = this.g, T = this.T, P = T.posts.find((p) => p.key === k), site = T.siteOfChunk(k % T.C, (k / T.C) | 0), id = P ? P.sec : site ? site.sec : 0, L = D.spawns; D.spawns = null; if (!L.length && !P) return; if (id && this.mine(id)) return; if (P && this.s.gone.includes(P.id)) return; if (!P && !id) return;
    const w = clamp((id ? this.s.str[id] ?? 1 : 1) * DIF[g.diff], 0, 1.2), out = [], add = (ai) => { if (!ai) return; ai.sec = id; ai.post = P ? P.id : -1; out.push(ai); };
    { const C = new Map(); for (const q of L) C.set(q.sq, (C.get(q.sq) || []).concat(q)); for (const G of C.values()) giveMedic(G, 2); }
    for (const q of L) if (q.mount !== undefined || q.role === 'leader' || q.role === 'medic' || this.R() < w) add(g.spawnHostile(q)); if (DIF[g.diff] > 1) for (const q of L) if (q.mount === undefined && !q.route && this.R() < 0.2) add(g.spawnHostile(Object.assign({}, q, { x: q.x + rnd(-1.5, 1.5), y: q.y + rnd(-1.5, 1.5), role: undefined })));
    if (P) { if (P.kind === 'control') { const n = g.hostiles.length; g.stream.crew(P); for (const ai of g.hostiles.slice(n)) add(ai); } else if (P.kind === 'dugin' || (P.kind === 'redoubt' && this.R() < 0.6)) this.dig(P, out, id); const e = this.posts.get(P.id) || []; this.posts.set(P.id, e.concat(out)); }
    if (id) { const M = this.men.get(id) || { L: [], n: 0 }; M.L.push(...out); if (!P) M.n += out.length; this.men.set(id, M); }
  }
  // blindado en su hoyo o technical dentro del reducto
  dig(P, out, id) { const g = this.g, c = Math.cos(P.dir), s = Math.sin(P.dir), dug = P.kind === 'dugin', type = dug ? 'bmp1' : 'technical', v = g.stream.park1(type, (dug ? [[0, 0], [-0.4, 0], [-0.8, 0]] : [[7.4, 0.6], [2, 0], [4, 3]]).map(([u, w]) => [P.x + u * c - w * s, P.y + u * s + w * c]), P.dir); if (!v) return; if (dug) { v.fixed = 1; v.rest = 2; } for (const seat of dug ? [2, 1, 0] : [2]) { const ai = g.spawnHostile({ sq: (dug ? 'Blindado ' : 'Reducto ') + (P.id + 1), x: v.x, y: v.y, dir: v.h, wpn: 'akm', st: 'idle', role: seat === 2 ? 'gunner' : undefined }); if (!ai) continue; ai.sec = id; ai.post = P.id; g.vehicles.sit(v, seat, ai.a); out.push(ai); } }
  alive(id, posts) { const M = this.men.get(id); return M ? M.L.filter((q) => q.a.alive && !q.a.gone && !q.a.downed && (posts || q.post < 0)) : []; }
  // trozos del sector que nadie ha pisado todavía: ahí queda gente sin contar
  unseen(S0) { let n = 0; for (const s of S0.sites) for (let y = s.c[1]; y < s.c[3]; y++) for (let x = s.c[0]; x < s.c[2]; x++) if (!this.g.stream.done.has(y * this.T.C + x)) n++; if (S0.t === 'torre' && S0.posts[0] && !this.g.stream.done.has(S0.posts[0].key)) n++; return n; }
  // ---------------------------------------------------------------- paso
  update(dt) {
    if (!this.auth) return; this.s.t += dt; this.t -= dt; this.t2 -= dt; for (const [a, t] of this.back) if (this.g.time > t) { this.back.delete(a); this.respawn(a); }
    if (this.t <= 0) { this.t = 0.5; this.zones(0.5); this.march(); this.relay.update(0.5); this.hauls(); if (this.push || this.g.time - this.view0 > 2) { this.view0 = this.g.time; this.push = 0; this.g.warView = this.view(); this.g.events.emit('war', this.g.warView); if (this.g.net) this.g.net.sendWar(this.g.warView); } }
    if (this.t2 <= 0) { this.t2 = 5; this.slow(5); }
  }
  // sectores donde hay alguien: contacto, refuerzos y toma
  zones(dt) {
    const g = this.g, H = this.humans; this.act = null; for (const S0 of this.T.secs) {
      const id = S0.id, tw = S0.t === 'torre', d = Math.min(...H.map((h) => Math.max(S0.r[0] - h.x, h.x - S0.r[2], S0.r[1] - h.y, h.y - S0.r[3], 0)), 1e9); if (d > 420) continue; if (d < 240 && !this.s.kn.includes(id)) { this.s.kn.push(id); this.push = 1; } if (this.mine(id)) continue;
      const M = this.alive(id, true), T0 = this.alive(id, tw), inn = H.filter((h) => !h.downed && inbox(S0.r, 22, h.x, h.y)).length, fire = d < 200 && M.some((q) => ['combat', 'reposition'].includes(q.state)); if (fire) this.call(S0);
      if (!inn) { const p = this.hold.get(id); if (p) { p > dt * 2 ? this.hold.set(id, p - dt * 2) : this.hold.delete(id); } continue; }
      const rest = this.unseen(S0), n0 = tw ? Math.max(1, (this.men.get(id) || { L: [] }).L.length) : Math.max(1, (this.men.get(id) || { n: 0 }).n), few = T0.filter((q) => inbox(S0.r, 40, q.a.x, q.a.y)).length + (this.waves.some((w) => w.sec === id && !w.over && w.here) ? 9 : 0), ok = !rest && few <= Math.max(1, Math.floor(n0 * 0.14));
      if (!this.act) this.act = { id, few, rest, n0 }; let p = this.hold.get(id) || 0; p = ok ? p + dt * (1 + (inn - 1) * 0.25) : Math.max(0, p - dt); this.hold.set(id, p); if (this.act.id === id) this.act.p = p / 18; if (p >= 18) this.win(S0);
    }
    // posiciones sueltas vencidas
    for (const [pid, L] of this.posts) if (L.length && !L.some((q) => q.a.alive && !q.a.gone && !q.a.downed)) { this.posts.delete(pid); if (!this.s.gone.includes(pid)) { this.s.gone.push(pid); this.s.intel += 1; this.alarm(1); this.push = 1; } }
  }
  win(S0) {
    const id = S0.id, s = this.s; this.hold.delete(id); s.own[id] = 1; this.earn(); s.cap++; s.atk = s.atk.filter((q) => q.id !== id); for (const q of this.alive(id)) { q.know = null; if (q.set && !q.a.veh && this.R() < 0.7) q.set('flee'); } this.love(this.town(S0) ? 3 : 1); if (this.town(S0)) this.sway(id, 0.08, 'Echamos a la milicia'); for (const m of this.g.squad) if (m.a.alive && !m.a.downed) this.g.later(rnd(0.5, 2.5), () => m.a.alive && !m.visible && m.a.gesture('fist')); this.alarm({ capital: 12, base: 9, fabrica: 6, pueblo: 4, torre: 3 }[S0.t]); s.intel += { capital: 14, base: 9, fabrica: 4, pueblo: 3, torre: 8 }[S0.t];
    const T = { capital: 'La capital es nuestra', base: 'Base tomada', fabrica: 'Fábrica tomada', pueblo: 'Pueblo liberado', torre: 'Torre de radio tomada' }[S0.t]; let ex = ''; if (S0.t === 'capital') { s.stock[id] = [2, 1, 1]; ex = '. Quedan cuatro cajas de material en la plaza'; } if (S0.t === 'base') { s.stock[id] = [1, 3, 1]; ex = '. Hay cinco cajas de material que llevarse'; } if (S0.t === 'fabrica') { s.stock[id] = [1, 0, 1]; ex = '. Empieza a producir para nosotros'; } if (S0.t === 'torre') { for (const q of this.T.secs) if (dist(q.x, q.y, S0.x, S0.y) < 3200 && !s.kn.includes(q.id)) s.kn.push(q.id); ex = '. La milicia pierde aquí las comunicaciones'; }
    this.say(`${T}: ${S0.n}${ex}`, 'ok'); const caps = this.T.secs.filter((q) => q.t === 'capital'); if (caps.every((q) => this.mine(q.id))) { this.over = 1; this.save?.(); this.g.later(5, () => this.g.events.emit('over', true, 'Las seis capitales de Karzhán están en nuestras manos.')); return; } if (this.R() * 100 < 14 + s.alert * 0.55 && S0.t !== 'torre') this.plan(S0, rnd(240, 560)); this.save?.();
  }
  // ---------------------------------------------------------------- respuesta de la milicia
  // piden ayuda por radio: solo si les queda una torre a su alcance, y tarda más cuanto más lejos esté
  call(S0) {
    const g = this.g, t = g.time; if ((this.cool.get(S0.id) ?? -1e9) > t) return; let b = null; for (const q of this.T.secs) if (q.t === 'torre' && q.id !== S0.id && !this.mine(q.id)) { const d = dist(q.x, q.y, S0.x, S0.y); if (d < 5200 && (!b || d < b)) b = d; } this.cool.set(S0.id, t + 540); if (b === null) { this.say(`${S0.n} pide ayuda por radio y nadie contesta: no les queda ninguna torre cerca`); return; }
    const n = this.s.alert, D = 55 + b / 30, eta = Math.round(D * (g.diff === 'elite' ? 0.8 : g.diff === 'recluta' ? 1.3 : 1)); this.say(`${S0.n} pide refuerzos. Llegarán en unos ${Math.max(1, Math.round(eta / 60))} min`, 'mal'); g.later(eta, () => { if (this.mine(S0.id)) return; for (const k of this.force(n, S0.t === 'capital' || S0.t === 'base')) this.launch(k, S0.x, S0.y, { sec: S0.id }); this.say(`Refuerzos enemigos entrando en ${S0.n}`, 'mal'); });
  }
  force(n, big) { const L = [n < 22 ? 'c_tech' : 'c_truck']; if (n > 40) L.push('c_tech'); if (n > 62) L.push(big ? 'c_bmp' : 'c_truck'); if (n > 84) L.push('c_squad'); return L; }
  // un ataque a algo nuestro, con aviso
  plan(q, wait) { const s = this.s; if (s.atk.length >= 2 || s.atk.some((a) => a.id === (q.id || 0) && a.f === (q.props ? 1 : 0))) return; const f = q.props ? 1 : 0; s.atk.push({ id: q.id, f, at: Math.round(s.t + wait), st: 0 }); this.say(`La milicia prepara un ataque contra ${q.n}. Quedan unos ${Math.max(1, Math.round(wait / 60))} min`, 'mal'); }
  target(a) { return a.f ? this.s.fobs.find((f) => f.id === a.id) : this.sec(a.id); }
  assaults() {
    const s = this.s; for (const a of s.atk.slice()) { const Q = this.target(a); if (!Q || (!a.f && !this.mine(a.id))) { s.atk.splice(s.atk.indexOf(a), 1); continue; } if (s.t < a.at) continue; const d = this.near(Q.x, Q.y);
      if (!a.st) { if (d < 420) { a.st = 1; a.t0 = s.t; const L = this.force(s.alert + 18, true); L.push('c_squad'); for (const k of L) this.launch(k, Q.x, Q.y, { atk: a }); this.say(`¡Atacan ${Q.n}!`, 'mal'); } else if (s.t > a.at + 200) { const g = s.gar.includes((a.f ? 'f' : 's') + a.id), p = clamp(0.62 + s.alert / 260 - (g ? 0.5 : 0), 0.05, 0.92); s.atk.splice(s.atk.indexOf(a), 1); if (this.R() < p) this.lose(a, Q); else this.say(`${Q.n} ha resistido el ataque${g ? ' gracias a su guarnición' : ''}`, 'ok'); } continue; }
      const W = this.waves.filter((w) => w.atk === a), up = W.reduce((n, w) => n + (w.G ? w.G.up.length : w.over ? 0 : 6), 0), in0 = this.g.hostiles.filter((h) => h.a.alive && !h.a.downed && !h.a.asleep && dist(h.a.x, h.a.y, Q.x, Q.y) < 60).length, us = this.g.actors.filter((o) => o.team === 0 && o.alive && !o.downed && dist(o.x, o.y, Q.x, Q.y) < 90).length;
      if (up <= 3 && s.t - a.t0 > 40) { s.atk.splice(s.atk.indexOf(a), 1); s.intel += 4; this.earn(); this.love(2); this.alarm(-6); this.say(`Ataque rechazado en ${Q.n}`, 'ok'); this.save?.(); } else if (in0 > 2 && !us) { a.bad = (a.bad || 0) + 5; if (a.bad > 60) { s.atk.splice(s.atk.indexOf(a), 1); this.lose(a, Q); } } else a.bad = 0; if (s.t - a.t0 > 900) s.atk.splice(s.atk.indexOf(a), 1);
    }
  }
  lose(a, Q) { const s = this.s; s.lost++; s.gar = s.gar.filter((k) => k !== (a.f ? 'f' : 's') + a.id); if (a.f) { if (s.fobs.length < 2) { this.say(`${Q.n} ha aguantado por poco. Se han llevado material`, 'mal'); s.res = s.res.map((v) => Math.round(v * 0.6)); return; } for (const id of Q.props || []) this.g.zeus.del({ k: 'p', id }); s.fobs.splice(s.fobs.indexOf(Q), 1); s.res = s.res.map((v) => Math.round(v * 0.7)); this.say(`Hemos perdido ${Q.n}`, 'mal'); } else { delete s.own[a.id]; delete s.stock[a.id]; s.str[a.id] = 0.7; this.men.delete(a.id); for (const S1 of [this.sec(a.id)]) for (const q of S1.sites) for (let y = q.c[1]; y < q.c[3]; y++) for (let x = q.c[0]; x < q.c[2]; x++) this.again(y * this.T.C + x); this.love(-4); this.say(`La milicia ha recuperado ${Q.n}`, 'mal'); } this.save?.(); }
  // un trozo que ya se había vaciado vuelve a tener gente la próxima vez que se cargue
  again(k) { if (!this.g.world.slots.has(k)) this.g.stream.done.delete(k); }
  // ---------------------------------------------------------------- columnas que vienen de lejos
  // k: grupo del catálogo de Zeus. Aparecen en una vía, fuera de la vista, y el terreno a su alrededor se carga mientras llegan
  launch(k, tx, ty, o = {}) { this.waves.push(Object.assign({ k, tx, ty, t: this.g.time, x: 0, y: 0 }, o)); }
  gate(tx, ty, r0, r1) { const L = this.T.V.filter((v) => { if (v.adj.length < 2) return false; const d = dist(v.x, v.y, tx, ty); return d > r0 && d < r1 && this.near(v.x, v.y) > 230 && !this.fob(v.x, v.y, 260); }); return L.length ? L[(this.R() * L.length) | 0] : null; }
  radio(x, y, m = 3.4) { return this.s.fobs.find((f) => { const [a, b] = radioAt(f); return dist(a, b, x, y) < m; }) || null; }
  focus() { const L = this.relay ? this.relay.focus() : []; for (const w of this.waves) if (!w.over && w.x && this.near(w.x, w.y) > 70) L.push([w.x, w.y, 58]); return L; }
  march() {
    const g = this.g, Z = g.zeus; for (const w of this.waves.slice()) {
      if (w.over) { this.waves.splice(this.waves.indexOf(w), 1); continue; }
      if (!w.G) { if (!w.x) { const v = this.gate(w.tx, w.ty, w.r0 || 330, w.r1 || 700); if (!v) { if (g.time - w.t > 60) w.over = 1; continue; } w.x = v.x; w.y = v.y; const R = this.T.route(v.x, v.y, w.tx, w.ty, 'wheels'); w.dir = R && R.length > 1 ? Math.atan2(R[1][1] - v.y, R[1][0] - v.x) : 0; continue; } if (!g.world.loadedAt(w.x, w.y)) { if (g.time - w.t > 90) w.over = 1; continue; }
        const G = Z.squad(w.k, w.x, w.y, w.dir); if (!G || !G.order) { if ((w.try = (w.try || 0) + 1) > 6) w.over = 1; else w.x = 0; continue; } w.G = G; w.t1 = g.time; G.order({ k: w.wp || 'sad', x: w.tx, y: w.ty }); if ((w.wp || 'sad') === 'sad') G.order({ k: 'defend', x: w.tx, y: w.ty }, true); for (const q of G.ais) { q.wave = 1; q.sec = 0; } if (w.made) w.made(w); continue; }
      const L = w.G.up, l = w.G.lead; if (!l) { w.over = 1; if (w.dead) w.dead(w); continue; } w.x = l.a.x; w.y = l.a.y; w.here = dist(w.x, w.y, w.tx, w.ty) < 120; if (this.near(w.x, w.y) > 1100 && g.time - w.t1 > 30 && !w.keep) { this.drop(w); w.over = 1; } else if (L.length && w.here && g.time - w.t1 > 420 && !w.keep) w.over = 1;
    }
  }
  drop(w) { const Z = this.g.zeus; for (const q of w.G.ais.slice()) { const v = q.a.veh; if (!q.a.human) Z.gone(q.a); if (v && !v.seats.some((o) => o && o.alive)) Z.del({ k: 'v', id: v.id }); } }
  // ---------------------------------------------------------------- cada cinco segundos: economía, ánimo, patrullas
  slow(dt) {
    const g = this.g, s = this.s; if (this.over) return; this.assaults(); s.alert = Math.max(4, s.alert - dt / 95); for (const S0 of this.T.secs) if (!this.mine(S0.id) && (s.str[S0.id] ?? 1) < 1 && this.near(S0.x, S0.y) > 900) s.str[S0.id] = Math.min(1, s.str[S0.id] + dt / 2400);
    // las fábricas llenan una caja cada cuatro minutos, hasta seis
    for (const S0 of this.T.secs) if (S0.t === 'fabrica' && this.mine(S0.id)) { const K = s.stock[S0.id] || (s.stock[S0.id] = [0, 0, 0]), f = (this.fab = this.fab || {}); f[S0.id] = (f[S0.id] || 0) + dt; if (f[S0.id] >= 240) { f[S0.id] = 0; if (K[0] + K[1] + K[2] < 6) { const w = (s.make || {})[S0.id] ?? 0; K[w]++; this.push = 1; } } }
    // con buena fama los vecinos hablan; con mala, avisan a la milicia
    for (const q of this.T.secs) if (this.town(q) && this.mine(q.id)) { const v = this.op(q.id); s.intel += dt / 300 * clamp((v - 0.3) * 3.2, 0, 1.6); if (v < 0.5) s.op[q.id] = +((s.op[q.id] || 0) + dt / 7000).toFixed(5); else if (v < 0.24 && this.R() < dt / 900) this.plan(q, rnd(200, 400)); } this.rise(dt); if (s.rep < -30) this.alarm(dt / 60 * 0.5);
    const kc = g.civil ? g.civil.killed[0] : 0; if (kc > this.killed) { const n = kc - this.killed; this.killed = kc; this.love(-9 * n); this.say(n > 1 ? `Hemos matado a ${n} civiles. La gente no lo va a olvidar` : 'Hemos matado a un civil. La gente no lo va a olvidar', 'mal'); }
    // ataques por iniciativa propia
    if (s.alert > 30 && this.R() < dt / 1500 * (s.alert / 50)) { const L = [...this.T.secs.filter((q) => this.mine(q.id) && q.t !== 'torre'), ...s.fobs.slice(1)]; if (L.length) this.plan(L[(this.R() * L.length) | 0], rnd(260, 520)); }
    // patrullas por las carreteras mientras alguien anda por ahí fuera
    const out = this.humans.filter((h) => !this.fob(h.x, h.y, 420)); if (out.length && this.waves.filter((w) => w.pat).length < 1 + (s.alert > 55 ? 1 : 0) && this.R() < dt / (150 - s.alert)) { const h = out[(this.R() * out.length) | 0], v = this.T.V[(this.R() * this.T.V.length) | 0]; void v; const a = this.gate(h.x, h.y, 260, 480), b = a && this.gate(h.x, h.y, 200, 620); if (a && b && dist(a.x, a.y, b.x, b.y) > 180 && !this.owned(a.x, a.y)) this.launch(this.R() < 0.45 + s.alert / 300 ? 'c_tech' : 'c_patrol', b.x, b.y, { x: a.x, y: a.y, pat: 1, wp: 'calm', dir: Math.atan2(b.y - a.y, b.x - a.x) }); }
    this.tasks(dt); this.guards(); this.tidy(); this.bank();
  }
  owned(x, y) { const q = this.T.secs.reduce((b, S0) => { const d = dist(S0.x, S0.y, x, y); return !b || d < b[0] ? [d, S0] : b; }, null); return q && q[0] < 500 && this.mine(q[1].id); }
  // guarniciones pagadas: aparecen al acercarse alguien y se recogen al irse
  guards() { const g = this.g; this.gr = this.gr || new Map(); for (const k of this.s.gar) { const f = k[0] === 'f', Q = this.target({ f, id: +k.slice(1) }); if (!Q) continue; const d = this.near(Q.x, Q.y), G = this.gr.get(k); if (!G && d < 230 && g.world.loadedAt(Q.x, Q.y)) { const q = g.zeus.squad(f ? 'g_fire' : 'g_squad', Q.x, Q.y, 0); if (q && q.order) { q.order({ k: 'defend', x: Q.x, y: Q.y }); this.gr.set(k, q); } } else if (G && (!G.up.length || d > 800)) { if (!G.up.length) { this.s.gar = this.s.gar.filter((z) => z !== k); this.say(`La guarnición de ${Q.n} ha caído`, 'mal'); } else for (const q of G.ais.slice()) g.zeus.gone(q.a); this.gr.delete(k); } } }
  // los muertos y los restos que ya nadie va a ver
  tidy() { const g = this.g; if ((this.tdt = (this.tdt || 0) + 5) < 40) return; this.tdt = 0; for (const L of [g.actors, g.stream.sleeping.map((q) => q.a)]) for (const a of L.slice()) if (!a.alive && !a.human && a.team !== 2 && !g.squad.some((m) => m.a === a) && this.near(a.x, a.y) > 420) g.zeus.gone(a); for (const v of g.vehicles.list.slice()) if ((v.dead || v.over) && this.near(v.x, v.y) > 500 && !v.seats.some((o) => o && o.alive)) g.zeus.del({ k: 'v', id: v.id }); }
  // ---------------------------------------------------------------- encargos
  offer() {
    const s = this.s, T = this.T, foe = T.secs.filter((q) => !this.mine(q.id) && q.t !== 'torre'), pick = (L) => L[(this.R() * L.length) | 0], O = [], c = s.fobs[s.fobs.length - 1] || this.g.D.start, close = foe.slice().sort((a, b) => dist(a.x, a.y, c.x, c.y) - dist(b.x, b.y, c.x, c.y)).slice(0, 10); if (!close.length) return; const F = T.sites.filter((q) => !q.sec).sort((a, b) => dist(a.r[0], a.r[1], c.x, c.y) - dist(b.r[0], b.r[1], c.x, c.y)).slice(0, 6);
    { const f = pick(F); O.push({ k: 'cache', x: (f.r[0] + f.r[2]) / 2, y: f.r[1] + 50, w: f.name }); } { const q = pick(close), v = this.gateAny(q.x, q.y, 260, 700); if (v) O.push({ k: 'hvt', x: Math.round(v.x), y: Math.round(v.y), w: 'cerca de ' + q.n }); } { const L = close.filter((q) => !s.kn.includes(q.id)), q = pick(L.length ? L : close); O.push({ k: 'scout', id: q.id, x: q.x, y: q.y, w: q.n }); } { const a = pick(close), b = pick(close.filter((q) => q !== a)); if (b) O.push({ k: 'convoy', a: a.id, b: b.id, x: b.x, y: b.y, w: `de ${a.n} a ${b.n}` }); }
    s.offers = O.map((o) => Object.assign(o, { id: s.nid++, x: Math.round(o.x), y: Math.round(o.y) })); this.push = 1;
  }
  gateAny(x, y, a, b) { const L = this.T.V.filter((v) => { const d = dist(v.x, v.y, x, y); return d > a && d < b && !this.T.siteAt(v.x, v.y) && !this.T.secAt(v.x, v.y, 160); }); return L.length ? L[(this.R() * L.length) | 0] : null; }
  tasks(dt) {
    const g = this.g, s = this.s, Z = g.zeus, end = (q, ok, t) => { if (ok) this.earn(); s.tasks.splice(s.tasks.indexOf(q), 1); this.say(t, ok ? 'ok' : 'mal'); this.live && delete this.live[q.id]; if (!s.tasks.length) this.offer(); this.save?.(); }; this.live = this.live || {}; for (const q of s.tasks.slice()) { const d = this.near(q.x, q.y), v = this.live[q.id];
      if (q.k === 'cache') { if (!v && d < 200 && g.world.loadedAt(q.x, q.y)) { let p = null; for (let i = 0; i < 12 && !p; i++) { const n = Z.spot(q.x + rnd(-14, 14), q.y + rnd(-10, 10)); if (n) p = Z.put('ammo_dump', n[0], n[1], rnd(0, 3)); } if (!p) continue; const P = Z.props.get(p.id); q.x = Math.round(P.x); q.y = Math.round(P.y); const G = Z.squad('c_cell', q.x + 3, q.y + 3, 0); G && G.order && G.order({ k: 'defend', x: q.x, y: q.y }); this.live[q.id] = { p: p.id }; } else if (v) { const P = Z.props.get(v.p); if (!P || P.broken || g.brokenIds.has(v.p)) { this.alarm(-9); s.intel += 4; s.res[1] += 40; end(q, 1, 'Alijo destruido. La milicia va corta de munición'); } } }
      else if (q.k === 'hvt') { if (!v && d < 230 && g.world.loadedAt(q.x, q.y)) { const G = Z.squad('c_squad', q.x, q.y, 0); if (G && G.order) { G.order({ k: 'defend', x: q.x, y: q.y }); this.live[q.id] = { a: G.ais[0].a }; Z.vehicle('technical', q.x + 5, q.y + 4, 0); } } else if (v && !v.a.alive) { this.alarm(-14); s.intel += 6; end(q, 1, 'El jefe ha caído. Tardarán en reorganizarse'); } else if (v) { q.x = Math.round(v.a.x); q.y = Math.round(v.a.y); } }
      else if (q.k === 'scout') { if (this.humans.some((h) => dist(h.x, h.y, q.x, q.y) < 260 + 60)) q.p = Math.min(100, (q.p || 0) + dt * 5); if (q.p >= 100) { if (!s.kn.includes(q.id0 ?? q.sid)) s.kn.push(q.sid); s.intel += 6; const S0 = this.sec(q.sid); this.s.seen = Object.assign(this.s.seen || {}, { [q.sid]: 1 }); end(q, 1, `Reconocido: ${S0.n}. Ya se ve en el mapa cuántos son`); } }
      else if (q.k === 'convoy') { if (s.t < q.at) continue; if (!q.R) { const A = this.sec(q.a), B = this.sec(q.b); q.R = (this.T.route(A.x, A.y, B.x, B.y, 'wheels') || []).map((p) => [Math.round(p[0]), Math.round(p[1])]); q.u = 0; this.say(`El convoy ha salido de ${A.n}`); if (q.R.length < 3) { end(q, 0, 'El convoy se ha cancelado'); continue; } }
        if (!v) { q.u = Math.min(q.R.length - 1, q.u + dt * 9 / 24); const p = q.R[q.u | 0]; q.x = p[0]; q.y = p[1]; if (q.u >= q.R.length - 1) { this.alarm(5); end(q, 0, 'El convoy ha llegado a su destino'); continue; } if (this.near(p[0], p[1]) < 420) { const e = q.R[q.R.length - 1], n = q.R[Math.min(q.R.length - 1, (q.u | 0) + 1)], W = { n: 0 }; this.live[q.id] = W; for (const [k, b] of [['c_truck', 0], ['c_tech', 1]]) { const r = q.R[Math.max(0, (q.u | 0) - b)]; this.waves.push({ k, tx: e[0], ty: e[1], x: r[0], y: r[1], dir: Math.atan2(n[1] - p[1], n[0] - p[0]), t: g.time, wp: 'calm', keep: 1, made: (w) => { if (!b) W.w = w; } }); } } }
        else if (v.w) { const w = v.w, tr = w.G && w.G.cars[0]; q.x = Math.round(w.x); q.y = Math.round(w.y); if (tr) v.v = tr; if ((v.v && (v.v.dead || v.v.over || !v.v.driver || !v.v.driver.alive)) || w.over) { s.res[2] += 60; s.res[0] += 60; s.intel += 4; this.alarm(3); end(q, 1, 'Convoy destruido. Recuperamos suministros y combustible'); } else if (dist(w.x, w.y, w.tx, w.ty) < 60) { w.keep = 0; end(q, 0, 'El convoy ha llegado a su destino'); } } }
    }
  }
  // ---------------------------------------------------------------- cajas
  // un vehículo parado junto al material de un sector lo carga solo desde el panel; al volver a una base se descarga al parar
  hauls() { const s = this.s; for (const v of this.g.vehicles.list) if (v.crates && v.speed < 0.6 && !v.dead) { const f = this.fob(v.x, v.y, 30); if (!f) continue; const c = v.crates; v.crates = null; c.forEach((n, i) => (s.res[i] += n * KIT)); this.say(`${v.def.name.split(' ')[0]} descarga en ${f.n}: ${c.map((n, i) => (n ? `${n * KIT} de ${RES[i]}` : '')).filter(Boolean).join(', ')}`, 'ok'); } }
  car(a, r = 26) { let b = null, bd = r; for (const v of this.g.vehicles.list) { if (v.asleep || v.dead || v.over || !LOAD[v.type]) continue; const d = dist(v.x, v.y, a.x, a.y); if (d < bd) { bd = d; b = v; } } return b; }
  // ---------------------------------------------------------------- bajas y reaparición
  fell(a, killer) { if (!this.auth) return; const s = this.s; if (a.team === 1) { if (killer && killer.team === 0) { s.kills++; this.alarm(0.12); } return; } if (!a.human) { const m = this.g.squad.find((q) => q.a === a); if (m) { delete s.vet[m.name]; delete s.due[m.name]; } return; } const f = this.s.fobs.slice().sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y))[0]; if (f) { this.back.set(a, this.g.time + 9); if (a === this.g.player.a) this.g.hud?.toast(`Vuelves en ${f.n} en 9 s`); } }
  respawn(a) { const f = this.s.fobs.slice().sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y))[0]; if (!f || a.alive) return; this.s.res[0] = Math.max(0, this.s.res[0] - COST.back[0]); this.g.stream.prime(f.x, f.y, 90); const p = this.g.zeus.spot(f.x + 2, f.y + 1) || [f.x, f.y]; this.g.zeus.revive(a, p[0], p[1]); this.push = 1; }
  // un compañero más para Halcón, hasta SQUAD_MAX. Si ha caído alguno, ocupa su puesto; si no, trae el papel que falte, el de médico primero
  mate(f) {
    const g = this.g, dead = g.squad.find((m) => !m.a.alive), up = g.squad.filter((m) => m.a.alive).length + g.humans.length; if (up >= SQUAD_MAX) return `Halcón está al completo: ${SQUAD_MAX} como mucho`;
    const have = [...g.humans, ...g.squad.filter((m) => m.a.alive).map((m) => m.a)].map((a) => a.role), role = dead ? dead.a.role : ['medic', 'mg', 'gren', 'dmr', 'assault', 'rifle'].find((r) => !have.includes(r)) || 'rifle', nm = dead ? dead.name : POOL.find((n) => !g.squad.some((m) => m.name === n)) || 'Refuerzo', p = g.zeus.spot(f.x + 3, f.y - 2); if (!p) return 'No hay sitio';
    if (dead) { for (const L of [g.squad, g.ai, g.mates || [], g.fsq.members]) { const i = L.indexOf(dead); if (i >= 0) L.splice(i, 1); } if (g.net) g.net.toReady({ t: 'licen', id: dead.a.id }); } this.enlist(nm, role, p, dead ? dead.idx : undefined); return '';
  }
  enlist(nm, role, p, idx) {
    const g = this.g, a = new Actor(g, { team: 0, x: p[0], y: p[1], dir: 0, guns: ['m4'], kit: 'operator', role, armor: { plate: 3, helmet: 1 }, mags: 7, bandages: 3 }), k = idx ?? g.squad.reduce((n, m) => Math.max(n, m.idx ?? 0), -1) + 1; a.setInventory(buildLoadout(role)); a.owner = 0; a.enl = 1; a.sp = { sq: 'Halcón', x: p[0], y: p[1], dir: 0, wpn: 'm4', role }; g.addActor(a); const ai = new FriendlyAI(g, a, { dir: 0, role }, g.fsq, k, nm); setVet(ai, this.s.vet[nm]); g.ai.push(ai); g.squad.push(ai); if (g.mates && g.mates !== g.squad) g.mates.push(ai); ai.leaderA = g.player.a; g.later(0.6, () => { if (!a.alive) return; ai.callout('Listo. Te sigo.', 'ready'); if (g.net) g.net.toReady({ t: 'join', id: a.id, n: nm, r: role, i: k, un: 'Halcón' }); }); return ai;
  }
  // ---------------------------------------------------------------- peticiones de un jugador. Devuelve lo que hay que decirle
  req(by, m) {
    const g = this.g, s = this.s, Z = g.zeus; if (!by || !by.alive) return ''; const f = this.fob(by.x, by.y, 34), S0 = this.T.secAt(by.x, by.y, 70), fx = by.x + Math.cos(by.aim) * 4.5, fy = by.y + Math.sin(by.aim) * 4.5;
    if (m.a === 'buy') { if (!f) return 'Tienes que estar en una base'; const it = Object.values(SHOP).flat().find((q) => q[0] === m.k); if (!it) return ''; if (this.bases() < it[3]) return it[4]; if (!this.can(it[2])) return `Falta material: cuesta ${pay(it[2])}`; let ok = null; if (SHOP.veh.includes(it)) { for (const [u, v] of [[20, 0], [-20, 0], [24, 4], [-24, 4], [24, -4], [-24, -4], [20, 9], [-20, 9], [0, 17], [0, -17], [8, 17], [8, -17]]) if ((ok = Z.vehicle(m.k, f.x + u, f.y + v, 0))) break; if (!ok) return 'No hay sitio para el vehículo: aparta los que hay en la salida'; } else if (m.k === 'mate') { const e = this.mate(f); if (e) return e; } else if (SHOP.men.includes(it)) { const G = Z.squad(m.k, f.x + (m.k === 'g_hmg' ? 21 : 9), f.y, 0); if (!G) return 'No hay sitio'; G.order && G.order({ k: 'defend', x: f.x, y: f.y }); } else { ok = COMPS[m.k] ? Z.compose(m.k, fx, fy, by.aim) : Z.put(m.k, fx, fy, by.aim); if (!ok) return 'Ahí no se puede'; if (!COMPS[m.k]) s.props.push([m.k, +fx.toFixed(1), +fy.toFixed(1), +by.aim.toFixed(2)]); else for (const [t, u, v, r] of COMPS[m.k].L) s.props.push([t, +(fx + u * Math.cos(by.aim) - v * Math.sin(by.aim)).toFixed(1), +(fy + u * Math.sin(by.aim) + v * Math.cos(by.aim)).toFixed(1), +(r + by.aim).toFixed(2)]); } this.take(it[2]); return `${it[1]}: listo`; }
    if (m.a === 'radio') return this.relay.ask(by, m);
    if (m.a === 'arm') { if (!f) return 'Tienes que estar en una base'; if (!this.can(COST.arm)) return 'No queda munición en la base'; this.take(COST.arm); let n = 0; for (const a of g.actors) if (a.team === 0 && a.alive && dist(a.x, a.y, f.x, f.y) < 40) { Z.heal({ k: 'a', id: a.id }); if (a.human || g.squad.some((q) => q.a === a)) Z.supply(a); n++; } return `${n === 1 ? 'Curado y con la munición completa' : `${n} curados y con la munición completa`}`; }
    if (m.a === 'fix') { const v = this.car(by, 12) || g.vehicles.list.find((q) => !q.asleep && dist(q.x, q.y, by.x, by.y) < 12); if (!f) return 'Tienes que estar en una base'; if (!v) return 'Acerca un vehículo'; if (!this.can(COST.fix)) return `Falta material: cuesta ${pay(COST.fix)}`; this.take(COST.fix); const c = v.crates; Z.heal({ k: 'v', id: v.id }); v.crates = c; return 'Vehículo reparado y con el depósito lleno'; }
    if (m.a === 'fob') { const v = g.vehicles.list.find((q) => !q.asleep && !q.dead && (q.type === 'humvee_cargo' || q.type === 'truck') && dist(q.x, q.y, by.x, by.y) < 30); if (!v) return 'Trae un Humvee de carga o un camión: llevan el material'; if (!this.can(COST.fob)) return `Falta material: cuesta ${pay(COST.fob)}`; const e = this.T.secs.find((q) => !this.mine(q.id) && q.t !== 'torre' && dist(q.x, q.y, by.x, by.y) < 520); if (e) return `Demasiado cerca de ${e.n}, que sigue siendo enemigo`; if (s.fobs.some((q) => dist(q.x, q.y, by.x, by.y) < 900)) return 'Ya hay una base a menos de 900 m'; if (s.fobs.length >= NAMES.length) return 'No podemos mantener más bases'; if (by.veh) return 'Baja del vehículo'; const p = this.site(by.x, by.y, 34); if (!p) return this.bad(by.x, by.y) || 'El terreno no es llano'; const n = NAMES.find((q) => !s.fobs.some((o) => o.n === 'Base ' + q)), o = { id: s.nid++, x: p[0], y: p[1], a: 0, n: 'Base ' + n }; for (const a of g.actors) if (!a.veh && Math.abs(a.x - p[0]) < 17 && Math.abs(a.y - p[1]) < 12) a.nb = []; this.take(COST.fob); s.fobs.push(o); this.raise(o); this.say(`${o.n} levantada`, 'ok'); this.save?.(); return `${o.n} levantada`; }
    if (m.a === 'load') { if (!S0 || !this.mine(S0.id)) return 'Aquí no hay material'; const K = s.stock[S0.id]; if (!K || !(K[0] + K[1] + K[2])) return 'No queda ninguna caja'; const v = this.car(by); if (!v) return 'Acerca un vehículo: valen los Humvee, el technical y el camión'; const c = v.crates || [0, 0, 0]; let r = LOAD[v.type] - c[0] - c[1] - c[2], n = 0; for (let i = 0; i < 3; i++) while (r > 0 && K[i] > 0) { K[i]--; c[i]++; r--; n++; } if (!n) return 'El vehículo va lleno'; v.crates = c; this.push = 1; return `${n} ${n === 1 ? 'caja cargada' : 'cajas cargadas'}. Llévalas a una base`; }
    if (m.a === 'make') { if (!this.mine(m.id)) return ''; (s.make = s.make || {})[m.id] = clamp(m.k | 0, 0, 2); this.push = 1; return `${this.sec(m.id).n} produce ${RES[m.k | 0]}`; }
    if (m.a === 'gar') { const k = f && !S0 ? 'f' + f.id : S0 && this.mine(S0.id) ? 's' + S0.id : f ? 'f' + f.id : ''; if (!k) return 'Tienes que estar en un sitio nuestro'; if (s.gar.includes(k)) return 'Ya tiene guarnición'; if (!this.can(COST.gar)) return `Falta material: cuesta ${pay(COST.gar)}`; this.take(COST.gar); s.gar.push(k); this.push = 1; return 'Guarnición en camino'; }
    if (m.a === 'aid') { if (!S0 || !this.mine(S0.id) || (S0.t !== 'pueblo' && S0.t !== 'capital')) return 'Tienes que estar en un pueblo nuestro'; if ((this.aidT || {})[S0.id] > s.t) return 'Ya han recibido ayuda hace poco'; if (!this.can(COST.aid)) return `Falta material: cuesta ${pay(COST.aid)}`; this.take(COST.aid); (this.aidT = this.aidT || {})[S0.id] = s.t + 900; this.sway(S0.id, 0.16, 'Repartimos ayuda'); for (const c of g.civs || []) if (c.a.alive && c.state === 'life' && dist(c.a.x, c.a.y, by.x, by.y) < 40 && this.R() < 0.5) g.later(rnd(0.3, 3), () => { if (!c.a.alive || c.state !== 'life') return; c.path = null; c.todo = { at: g.time, end: g.time + 2.6, dur: 2.6 }; c.look = Math.atan2(by.y - c.a.y, by.x - c.a.x); c.a.startAct('wave', 2.4); }); return `${S0.n} agradece la ayuda`; }
    if (m.a === 'task') { const o = s.offers.find((q) => q.id === m.id); if (!o) return ''; const c = TASK[o.k][2]; if (s.intel < c) return `Hacen falta ${c} puntos de inteligencia`; if (s.tasks.length >= 2) return 'Ya tienes dos encargos en marcha'; s.intel -= c; s.offers = s.offers.filter((q) => q !== o); const q = Object.assign({}, o); if (q.k === 'scout') q.sid = this.offerSec(o); if (q.k === 'convoy') q.at = Math.round(s.t + 240); s.tasks.push(q); this.push = 1; return `${TASK[o.k][0]}: ${o.w}`; }
    if (m.a === 'offer') { if (s.intel < 2) return 'Hacen falta 2 puntos de inteligencia'; s.intel -= 2; this.offer(); return 'Encargos nuevos'; } return '';
  }
  offerSec(o) { return this.T.secs.reduce((b, q) => { const d = dist(q.x, q.y, o.x, o.y); return !b || d < b[0] ? [d, q.id] : b; }, null)[1]; }
  // ---------------------------------------------------------------- lo que ven los jugadores
  view() {
    const s = this.s, T = this.T, A = this.act, near = this.g.player.a, m = [], fb = s.fobs.slice().sort((p, q) => dist(p.x, p.y, near.x, near.y) - dist(q.x, q.y, near.x, near.y))[0], caps = T.secs.filter((q) => q.t === 'capital'), nc = caps.filter((q) => this.mine(q.id)).length;
    if (A) { const S0 = this.sec(A.id); m.push({ k: 'take', t: A.p > 0 ? `Asegurar ${S0.n}` : `${S0.n}: ${A.rest ? 'queda parte por registrar' : A.few > 8 ? 'mucha resistencia' : A.few ? `quedan unos ${A.few}` : 'sin resistencia'}`, s: 0, x: S0.x, y: S0.y, p: Math.round((A.p || 0) * 100) }); }
    for (const a of s.atk) { const Q = this.target(a); if (Q) m.push({ k: 'hold', t: a.st ? `Defender ${Q.n}` : `Ataque a ${Q.n} en ${Math.max(0, Math.ceil((a.at - s.t) / 60))} min`, s: 0, x: Q.x, y: Q.y, p: 0 }); }
    for (const q of s.tasks) m.push({ k: { cache: 'demo', hvt: 'hvt', scout: 'scan', convoy: 'convoy' }[q.k], t: `${TASK[q.k][0]} ${q.k === 'convoy' ? q.w : q.k === 'hvt' ? q.w : `en ${q.w}`}`, s: 0, x: q.x, y: q.y, p: Math.round(q.p || 0), eta: q.at ? Math.max(0, Math.round(q.at - s.t)) : 0 });
    if (!m.length) m.push({ k: 'vivos', t: `Liberar las capitales: ${nc} de 6`, s: 0, x: 0, y: 0, p: Math.round(nc / 6 * 100) });
    const th = new Set(s.atk.filter((a) => !a.f).map((a) => a.id)), i = T.secs.map((q) => ({ id: q.id, k: KIND[q.t], n: q.n, x: q.x, y: q.y, s: this.mine(q.id) ? 0 : 1, op: this.town(q) ? Math.round(this.op(q.id) * 100) : undefined, th: th.has(q.id) ? 1 : 0, g: s.seen && s.seen[q.id] ? this.alive(q.id, true).length || undefined : undefined })); for (const f of s.fobs) i.push({ id: 1000 + f.id, k: 'fob', n: f.n, x: f.x, y: f.y, s: 0, th: s.atk.some((a) => a.f && a.id === f.id) ? 1 : 0 });
    return { lib: 1, rd: 1, o: { n: 'Reconquista de Karzhán', ty: 'libre', m, s: [], a: [], e: fb ? { x: fb.x, y: fb.y, n: fb.n } : { x: near.x, y: near.y, n: '' }, en: fb ? fb.n : '', msg: s.msg.slice(-4), mn: s.mn, c: 0 }, u: [], c: [], i, z: [], res: s.res.map(Math.round), alert: Math.round(s.alert), rep: Math.round(s.rep), intel: Math.floor(s.intel), stock: s.stock, make: s.make || {}, offers: s.offers, tasks: s.tasks.map((q) => q.id), gar: s.gar, why: s.why, rad: this.relay.view(), nb: this.bases(), fobs: s.fobs.map((f) => ({ id: f.id, x: f.x, y: f.y, n: f.n, r: radioAt(f) })), car: this.g.vehicles.list.filter((v) => v.crates).map((v) => [v.id, v.crates]), own: Object.keys(s.own).length, kills: s.kills, cap: s.cap, t: Math.round(s.t), h: +(s.h ?? 7).toFixed(2) };
  }
  // ---------------------------------------------------------------- guardar
  pack() {
    const s = this.s, g = this.g; for (const S0 of this.T.secs) { const M = this.men.get(S0.id); if (M && !this.mine(S0.id) && M.n) s.str[S0.id] = clamp(+(this.alive(S0.id).length / M.n * (s.str[S0.id] ?? 1)).toFixed(2), 0.15, 1); }
    const o = JSON.parse(JSON.stringify(s, (k, v) => (k === 'props' && Array.isArray(v) && typeof v[0] === 'number' ? undefined : v))); for (const q of o.tasks) { delete q.R; if (q.k === 'convoy') { q.at = Math.max(q.at, Math.round(s.t + 30)); q.u = 0; } } for (const a of o.atk) a.st = 0; { const w = this.relay.owed(); o.res = o.res.map((v, i) => v + w[i]); } o.veh = g.vehicles.list.filter((v) => !v.dead && !v.dlv && !v.over && v.zeus && !v.fixed && !v.seats.some((q) => q && q.alive && q.team === 1)).slice(0, 14).map((v) => [v.type, +v.x.toFixed(1), +v.y.toFixed(1), +v.h.toFixed(2), Math.round(v.fuel), v.crates || undefined]); const f = s.fobs.slice().sort((p, q) => dist(p.x, p.y, g.player.a.x, g.player.a.y) - dist(q.x, q.y, g.player.a.x, g.player.a.y))[0]; o.at = f ? f.id : 0; o.mates = g.squad.filter((m) => m.a.alive && (m.a.enl || m.a.rec)).map((m) => [m.name, m.a.role]).slice(0, SQUAD_MAX); o.nsq = g.squad.filter((m) => m.a.alive).length; return o;
  }
}
export const TASKS = TASK, COSTS = COST;
export const costText = pay;
