// Escala de campaña: lo que pasa en horas y no en segundos. Trabaja sobre War y solo si la guerra es de una campaña (w.camp).
// Consumo de las instalaciones, columnas que traen suministros de fuera, obras, unidades nuevas con hombres y vehículos que
// existen, y ofensivas. Nada sale de la nada: cada cosa se paga con lo que hay en un almacén y tarda lo que tarda.
import { clamp } from '../core/util.js';
import { INST } from './war.js';
import { TARGET } from '../world/territory.js';
const hyp = Math.hypot, H = 3600;
const BURN = { base: 10, depot: 8, comms: 6, industry: 9, town: 5, village: 2, control: 1.2, fort: 1, obs: 0, trench: 0.4, nest: 0, dugin: 1.5, pit: 0, redoubt: 3, block: 0.6, fob: 9 }; // litros por hora
const RHYTHM = { recluta: { ship: 11, att: 13, own: 7 }, veterano: { ship: 9, att: 9, own: 8 }, elite: { ship: 7.5, att: 6.5, own: 9 } }; // horas entre columnas y ofensivas
const LOAD = [{ ammo: 70, fuel: 1200, med: 22, men: 7, parts: 8, build: 6 }, { ammo: 90, fuel: 2100, med: 26, men: 9, parts: 8, build: 9 }];
export const CAPX = { parts: 30, build: 30, men: 24 };
export const capOf = (i, k) => INST[i.kind].cap[k] ?? (['base', 'depot', 'fob'].includes(i.kind) ? CAPX[k] : k === 'men' ? 6 : 8);

export function begin(w) {
  const c = (w.camp = { ship: [4 * H, 3 * H], att: [10 * H, 6 * H], raise: [2 * H, 2 * H], n: [0, 0], tpl: [{}, {}], acc: 0 }); for (const u of w.units) if (u.type !== 'gar') c.tpl[u.side][u.type] = (c.tpl[u.side][u.type] || 0) + 1;
  const fob = w.inst(w.hq[0]); fob.fall = 1; w.garrison(fob, 14, 0); w.unit(fob.gar).pw = 2.4; fob.fort = 3; // con ametralladoras pesadas en puestos hechos
  for (const i of w.insts) if (i.side === 1) { i.res.parts = Math.max(i.res.parts, ['base', 'depot', 'industry'].includes(i.kind) ? 6 : 1); i.res.build = Math.max(i.res.build, i.kind === 'depot' ? 16 : ['base', 'fort'].includes(i.kind) ? 6 : 2); }
}
// zonas vecinas: hay camino entre las dos y no pasa por una tercera
export function links(w) {
  if (w._links) return w._links; const L = [], I = w.insts, thru = (P, a, b) => I.some((i) => i !== a && i !== b && P.some((p) => p[0] > i.r[0] && p[0] < i.r[2] && p[1] > i.r[1] && p[1] < i.r[3]));
  for (let a = 0; a < I.length; a++) for (let b = a + 1; b < I.length; b++) { let P = null, bd = 1e9; for (const g of I[a].gate) for (const h of I[b].gate) { const q = w.T.route(g[0], g[1], h[0], h[1], 'wheels'); if (!q) continue; const d = w.len(q, g[0], g[1]); if (d < bd) { bd = d; P = [[g[0], g[1]], ...q]; } } if (P && !thru(P, I[a], I[b])) L.push({ a: I[a].id, b: I[b].id, d: Math.round(bd), path: P.map((p) => [Math.round(p[0]), Math.round(p[1])]) }); }
  return (w._links = L);
}
export const neighbours = (w, i) => links(w).filter((l) => l.a === i.id || l.b === i.id).map((l) => w.inst(l.a === i.id ? l.b : l.a));
// ¿llega una carretera libre hasta esta instalación desde el almacén de su bando?
export function supplied(w, i) { const src = depotOf(w, i.side); if (!src) return false; if (src === i) return true; const P = w.T.route(src.gate[0][0], src.gate[0][1], i.gate[0][0], i.gate[0][1], 'wheels', w.danger(i.side, i.x, i.y)); return !!P && !w.cut(i.side, P, i); }
export function depotOf(w, s) { if (s === 0) { const f = w.insts.find((i) => i.kind === 'fob'); if (f.side === 0) return f; } const L = w.insts.filter((i) => i.side === s && !i.gone && ['depot', 'base'].includes(i.kind)); return L.find((i) => i.kind === 'depot') || L[0] || (w.inst(w.hq[s])?.side === s ? w.inst(w.hq[s]) : null); }

// dt: segundos de guerra. Se hace por minutos: a esta escala basta
export function campaignTick(w, dt) {
  const c = w.camp; c.acc += dt; if (c.acc < 60) return; const q = c.acc, h = q / H; c.acc = 0; upkeep(w, h); for (const s of [0, 1]) { c.ship[s] -= q; if (c.ship[s] <= 0) ship(w, s); c.raise[s] -= q; if (c.raise[s] <= 0) { c.raise[s] = 1.5 * H; recruit(w, s); } c.att[s] -= q; if (c.att[s] <= 0) { c.att[s] = (RHYTHM[w.diff] || RHYTHM.veterano)[s ? 'att' : 'own'] * H * w.R.range(0.7, 1.4); offensive(w, s); } } motorPool(w, h);
  // unidades deshechas: a los dos días dejan de ocupar sitio; el historial las recuerda
  if (w.units.length > 60) w.units = w.units.filter((u) => !u.dead || w.t - (u.end ?? (u.end = w.t)) < 48 * H); if (w.vehs.length > 60) w.vehs = w.vehs.filter((v) => !v.dead || v.pool || w.t - (v.end ?? (v.end = w.t)) < 72 * H);
}
function upkeep(w, h) {
  for (const i of w.insts) { const G = w.unit(i.gar), S = i.res; if (!G && i.kind !== 'fob') continue; S.fuel = Math.max(0, S.fuel - BURN[i.kind] * h);
    const dry = S.ammo < 1 && S.fuel < 1 && !['obs', 'nest', 'pit'].includes(i.kind); i.dry = dry ? (i.dry || 0) + h : 0; if (G && dry) { G.moral = Math.max(0.2, G.moral - 0.025 * h); if (i.dry > 30 && i.side === 1 && !['base', 'town'].includes(i.kind) && !w.live.has(G.id)) { w.event('abandono', i.x, i.y, `Sin suministros desde hace más de un día, la guarnición abandona ${i.name}`, { side: i.side, i: i.id, u: [G.id] }); i.dry = 0; w.rout(G); continue; } }
    if (w.t - i.sec < 600 && i.sec > 0) continue; // bajo ataque no hay obras
    if (i.dmg >= 1) { if (S.build >= 4 && S.parts >= 2) { i.fix = (i.fix || 0) + h; if (i.fix > 11) { i.fix = 0; i.dmg = 0; S.build -= 4; S.parts -= 2; w.event('reparacion', i.x, i.y, `${i.name}: ${i.kind === 'comms' ? 'vuelve a levantarse el mástil' : i.kind === 'industry' ? 'la planta recupera la energía' : 'el depósito vuelve a estar en servicio'}`, { side: i.side, i: i.id }); w.emit('repaired', i); } } }
    else if ((i.fort || 0) < 3 && S.build >= 3 && G && w.able(G).length > 2) { i.dig = (i.dig || 0) + h; if (i.dig > 16) { i.dig = 0; i.fort = (i.fort || 0) + 1; S.build -= 3; if (i.fort > 1) w.event('fortifica', i.x, i.y, `Se refuerzan las defensas de ${i.name}`, { side: i.side, i: i.id }); } } }
}
// columna de suministros de fuera del territorio: la propia entra por el este hasta la base; la enemiga cruza el mapa desde el oeste
function ship(w, s) {
  const c = w.camp, D = RHYTHM[w.diff] || RHYTHM.veterano, dst = depotOf(w, s), again = (h) => { c.ship[s] = h * H; }; if (!dst) { again(6); return; } c.ship[s] = (s ? D.ship : 9) * H * w.R.range(0.85, 1.25);
  if (s === 0) { if (dst.kind !== 'fob' || w.units.some((u) => u.side === 1 && !u.dead && w.able(u).length && w.gap(u, { type: 'x', x: w.T.exits.e.x, y: w.T.exits.e.y }) < 140)) { again(3); w.event('cortada', w.T.exits.e.x, w.T.exits.e.y, 'La columna de suministros no puede entrar por el este', { side: 0 }); return; } const got = []; for (const k in LOAD[0]) { const q = Math.max(0, Math.min(LOAD[0][k], capOf(dst, k) - dst.res[k])); dst.res[k] += q; if (q >= 1) got.push([k, Math.round(q)]); } c.n[0]++; if (c.n[0] % 4 === 0) spare(w, 0, dst); w.event('columna', dst.x, dst.y, `Llega la columna a ${dst.name}: ${goods(got)}`, { side: 0, i: dst.id }); return; }
  const e = w.T.exits.w; if (w.closest && w.closest(e.x, e.y) < 380) { again(0.25); return; } const g = dst.gate.slice().sort((a, b) => hyp(a[0] - e.x, a[1] - e.y) - hyp(b[0] - e.x, b[1] - e.y))[0], P = w.T.route(e.x + 4, e.y, g[0], g[1], 'wheels', w.danger(1, dst.x, dst.y));
  if (!P || w.cut(1, P, dst)) { again(3); w.event('cortada', e.x, e.y, `La columna del oeste no puede llegar a ${dst.name}: la carretera está cortada`, { side: 1 }); return; }
  c.n[1]++; const u = w.raise('convoy', 1, dst, 7, ['technical', 'truck', 'truck']); u.name = 'Columna del oeste ' + c.n[1]; u.x = e.x + 4; u.y = e.y; u.ext = 1; u.extra = c.n[1] % 3 === 0 ? 1 : 0; for (const id of u.vehs) { const v = w.veh(id); v.x = u.x; v.y = u.y; v.fuel = 0.95; } const T = u.vehs.map((id) => w.veh(id)).filter((v) => v.type === 'truck'); for (const v of T) { v.load = {}; for (const k in LOAD[1]) v.load[k] = Math.round(LOAD[1][k] / T.length); }
  u.rep = { t: w.t, x: u.x, y: u.y }; w.go(u, { k: 'supply', x: g[0], y: g[1], inst: dst.id }); w.event('columna', u.x, u.y, `${u.name} entra por el oeste hacia ${dst.name}`, { side: 1, u: [u.id], i: dst.id });
}
export const GOODS = { ammo: 'cajas de munición', fuel: 'l de combustible', med: 'botiquines', men: 'hombres', parts: 'repuestos', build: 'cargas de material de obra' };
const goods = (L) => L.map(([k, q]) => `${q} ${GOODS[k]}`).join(', ') || 'los almacenes ya estaban llenos';
// una columna de fuera que ha descargado se vuelve por donde vino; a veces deja un vehículo de repuesto
export function leaving(w, u) { const e = w.T.exits.w; if (u.extra) { const v = w.wheels(u).find((q) => q.type === (w.R.chance(0.6) ? 'technical' : 'truck')); if (v && w.wheels(u).length > 1) { u.vehs = u.vehs.filter((id) => id !== v.id); v.u = 0; v.home = depotOf(w, 1)?.id || 0; } u.extra = 0; } if (!w.go(u, { k: 'leave', x: e.x + 4, y: e.y })) { u.ext = 0; w.back(u); } }
export function gone(w, u) { const ids = new Set(u.vehs); w.vehs = w.vehs.filter((v) => !ids.has(v.id)); u.vehs = []; u.men = []; u.dead = true; u.seen = 1; u.st = 'dead'; u.out = 1; }
function spare(w, s, i) { const lost = w.vehs.filter((v) => v.pool && v.dead && !v.repl)[0]; if (!lost) return; lost.repl = 1; const v = w.addVeh(lost.type, 0, i, { pool: 1 }); w.event('vehiculo', i.x, i.y, `Llega un ${VNAME[v.type]} para reponer el perdido`, { side: 0, i: i.id }); }
export const VNAME = { humvee_gun: 'Humvee artillado', humvee_cargo: 'Humvee de carga', humvee_armor: 'Humvee blindado', technical: 'Technical', truck: 'camión', bmp1: 'BMP-1' };
// unidades nuevas: solo si faltan, con hombres del almacén y vehículos que ya estén allí sin dueño
const NEED = { mec: 7, inf: 4, recon: 2, apoyo: 4, sec: 4, mot: 4, convoy: 4, qrf: 6, asalto: 7 }, WANT = { mec: ['bmp1'], mot: ['technical', 'humvee_gun'], convoy: ['truck'], qrf: ['truck', 'technical', 'humvee_cargo', 'humvee_gun'] };
function recruit(w, s) {
  const c = w.camp, i = [w.inst(w.hq[s]), depotOf(w, s)].filter((q) => q && q.side === s && (!q.gone || q.kind === 'fob')).sort((a, b) => b.res.men - a.res.men)[0]; if (!i || w.t - i.sec < 900) return;
  // restos de unidades que ya no lo son: esos hombres pasan a la reserva
  for (const u of w.units) if (u.side === s && !u.dead && u.type !== 'gar' && !u.ext && u.st === 'home' && !w.live.has(u.id) && w.t - (u.broke || 0) > 900) { const L = w.alive(u), j = w.inst(u.home); if (!j || j.side !== s || L.length > 2 || (NEED[u.type] || 4) < 3 || L.some((m) => m.st || m.r === 'vip')) continue; j.res.men += L.length; for (const id of u.vehs) { const v = w.veh(id); if (v) v.u = 0; } u.vehs = []; u.men = []; u.dead = true; u.seen = 1; u.st = 'dead'; }
  // primero, cubrir guarniciones agotadas desde el almacén de la propia instalación
  for (const j of w.insts) { const G = w.unit(j.gar); if (j.side !== s || !G || w.live.has(G.id)) continue; while (j.res.men >= 1 && w.alive(G).length < G.n0) { j.res.men--; G.men = G.men.filter((m) => m.st < 2); G.men.push(w.man(s ? 'akm' : 'm4', G.men.some((m) => m.r === 'leader') ? undefined : 'leader')); } }
  const have = {}; for (const u of w.units) if (u.side === s && !u.dead && u.type !== 'gar' && !u.ext) have[u.type] = (have[u.type] || 0) + 1; const lack = Object.keys(c.tpl[s]).filter((t) => (have[t] || 0) < c.tpl[s][t]).sort((a, b) => ['convoy', 'inf', 'qrf', 'asalto', 'mot', 'sec', 'recon', 'apoyo', 'mec'].indexOf(a) - ['convoy', 'inf', 'qrf', 'asalto', 'mot', 'sec', 'recon', 'apoyo', 'mec'].indexOf(b));
  if (s === 0 && i.kind === 'fob' && !i.gar && i.res.men >= 3) { const n = Math.min(14, i.res.men); i.res.men -= n; w.garrison(i, n, 0); w.unit(i.gar).pw = 2.4; i.gone = false; w.event('ocupa', i.x, i.y, `${n} hombres cubren de nuevo ${i.name}`, { side: 0, i: i.id }); return; }
  for (const t of lack) { const n = NEED[t]; if (i.res.men < n || i.res.ammo < n) continue; let V = []; if (WANT[t]) { V = w.vehs.filter((v) => !v.dead && !v.u && !v.pool && v.side === s && !v.live && hyp(v.x - i.x, v.y - i.y) < 200 && WANT[t].includes(v.type)).slice(0, t === 'convoy' ? 2 : 1); if (!V.length) continue; } i.res.men -= n; i.res.ammo -= Math.round(n * 0.5); const u = w.raise(t, s, i, n, []); for (const v of V) { v.u = u.id; u.vehs.push(v.id); } u.wait = 1200; u.moral = 0.75; w.event('nueva', i.x, i.y, `Se forma ${u.name} en ${i.name}, con ${n} hombres`, { side: s, u: [u.id], i: i.id }); return; }
}
// ofensiva: una zona vecina que se pueda tomar con lo que hay libre. Sin fuerza suficiente, no se ataca
function offensive(w, s) {
  const mine = w.insts.filter((i) => i.side === s && !i.gone), front = new Set(mine.flatMap((i) => neighbours(w, i)).filter((i) => i.side !== s || i.gone)), free = w.units.filter((u) => u.side === s && w.ready(u) && u.st === 'home' && ['asalto', 'qrf', 'mot', 'inf', 'apoyo', 'mec'].includes(u.type) && u.ammo > 0.6 && !w.orders.some((o) => o.u === u.id)); if (!free.length) return;
  const known = (i) => { const e = w.intel[s].get('i' + i.id); if (i.gone && e && e.n === 0) return 0; if (e && w.conf(e) > 0.25 && e.n !== undefined && e.st !== 'pos') return e.n * 1.15; return s ? INST[i.kind].men * 0.25 + 3 : 1e9; };
  let best = null; for (const i of front) { const n = known(i); if (n > 90) continue; const cov = 1.5 + (i.fort || 0) * 0.3, L = free.map((u) => [w.eta(u, i.gate[0][0], i.gate[0][1]), u]).filter((q) => q[0] < 2400).sort((a, b) => w.power(b[1]) - w.power(a[1])), team = []; let p = 0; for (const [, u] of L) { if (team.length > 2) break; team.push(u); p += w.power(u); if (p > n * cov * (s ? 1.15 : 1.5)) break; } if (!team.length || p < n * cov * (s ? 1.15 : 1.5)) continue; const v = INST[i.kind].val * (i.kind === 'fob' ? 0.25 : 1) / (1 + n * 0.08) * w.R.range(0.7, 1.3); if (!best || v > best.v) best = { v, i, team, n }; }
  if (!best) return; const { i, team } = best; for (const u of team) { w.order(u, { k: 'take', x: i.gate[0][0], y: i.gate[0][1], inst: i.id, tx: i.x, ty: i.y }, w.R.range(20, 240)); } i.help = 0; w.event('ofensiva', i.x, i.y, `${team.map((u) => u.name).join(' y ')} ${team.length > 1 ? 'salen' : 'sale'} a por ${i.name}`, { side: s, u: team.map((u) => u.id), i: i.id });
}
// vehículos del equipo: en la base se llenan y se reparan con lo que hay; los que se quedaron en el campo se recogen, o se pierden
function motorPool(w, h) {
  const f = w.insts.find((i) => i.kind === 'fob'), S = f.res; for (const v of w.vehs) { if (!v.pool || v.dead || v.live) continue;
    if (v.field) { v.wait = (v.wait || 0) + h; if (v.wait < 1.5) continue; const foe = w.units.find((u) => u.side === 1 && !u.dead && w.able(u).length && w.gap(u, { type: 'x', x: v.x, y: v.y }) < 110), P = w.T.route(f.gate[0][0], f.gate[0][1], v.x, v.y, 'wheels'); if (foe) { v.dead = true; v.field = 0; w.event('vehiculo', v.x, v.y, `La milicia inutiliza el ${VNAME[v.type]} que se quedó en el campo`, { side: 0, see: 1 }); } else if (P && !w.cut(0, P, null) && v.wait > 2 + hyp(v.x - f.x, v.y - f.y) / 400) { v.field = 0; v.wait = 0; v.x = f.gate[0][0]; v.y = f.gate[0][1]; w.event('vehiculo', f.x, f.y, `Se recupera el ${VNAME[v.type]} y se remolca a la base`, { side: 0 }); } else if (v.wait > 60) v.wait = 2; continue; }
    if (v.fuel < 0.95 && S.fuel > 0) { const q = Math.min((0.95 - v.fuel) * 95, h * 400, S.fuel); S.fuel -= q; v.fuel += q / 95; } if (f.side) continue; if (v.cargo && v.cargo.length < 8 && !v.refill && !v.live && S.ammo > 6) { S.ammo -= 4; v.refill = 1; } // un maletero casi vacío se repone, y sale del almacén
    if ((v.hp < 1 || worn(v)) && S.parts > 0.2) { const k = Math.min(0.12 * h, S.parts / 7); S.parts = Math.max(0, S.parts - k * 7); v.hp = Math.min(1, v.hp + k); if (v.c) { let left = 0; for (const q in v.c) { v.c[q] = Math.min(1, v.c[q] + k); if (v.c[q] < 1) left++; } if (!left) { v.c = null; v.hp = 1; v.wear = v.dents = v.holes = null; } } } }
}
const worn = (v) => v.c && Object.values(v.c).some((q) => q < 1);

// ---------------------------------------------------------------- lo que el jugador puede saber de cada zona
export function zones(w) {
  const I = w.intel[0]; return w.insts.map((i) => { const e = I.get('i' + i.id), own = i.side === 0, G = w.unit(i.gar), n = i.n || [0, 0]; let st, thr = 0; const near = [...I.values()].filter((q) => 'unvs'.includes(q.k[0]) && w.conf(q) > 0.3 && hyp(q.x - i.x, q.y - i.y) < 230 + (i.r[2] - i.r[0]) / 2); if (own) { thr = clamp(near.reduce((s, q) => s + (q.n || 3) * w.conf(q), 0) / Math.max(3, G ? w.able(G).length * 1.5 : 3), 0, 1); st = n[1] > 0 && (n[0] > 0) ? 'disputado' : w.t - i.sec < 600 && i.sec > 0 || thr > 0.4 ? 'amenazado' : 'aliado'; } else if (!e) st = 'desconocido'; else { const own2 = w.units.some((u) => u.side === 0 && !u.dead && w.able(u).length && w.gap(u, { type: 'x', x: i.x, y: i.y }) < 90 && u.fight); st = (e.n === 0 && w.conf(e) > 0.35) ? 'abandonado' : own2 || (n[0] > 0 && w.conf(e) > 0.5) ? 'disputado' : 'enemigo'; }
    return { id: i.id, k: st === 'desconocido' ? '' : i.kind, n: st === 'desconocido' ? 'Zona sin reconocer' : i.name, x: Math.round(i.x), y: Math.round(i.y), st, val: st === 'desconocido' ? 0 : INST[i.kind].val, thr: +thr.toFixed(2), sup: own ? (supplied(w, i) ? 1 : 0) : -1, fort: own ? i.fort || 0 : -1, dmg: own || (e && e.st === 'vis') ? i.dmg : 0, res: own ? Object.fromEntries(Object.entries(i.res).map(([k, v]) => [k, Math.round(v)])) : null }; });
}
// tramos por los que se abastece cada posición propia
export function supplyLines(w) { const f = depotOf(w, 0); if (!f) return []; return w.insts.filter((i) => i.side === 0 && i !== f && !i.gone).map((i) => { const P = w.T.route(f.gate[0][0], f.gate[0][1], i.gate[0][0], i.gate[0][1], 'wheels'); return P && { p: [[f.gate[0][0], f.gate[0][1]], ...P].map((q) => [Math.round(q[0]), Math.round(q[1])]), ok: w.cut(0, P, i) ? 0 : 1 }; }).filter(Boolean); }
// lo que rompe una avería reparada: el objeto vuelve a estar en pie
export const targetType = (i) => TARGET[i.kind];
