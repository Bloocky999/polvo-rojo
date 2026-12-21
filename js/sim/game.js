// La partida sin pantalla: construye el mundo, despliega a todos, aplica las reglas y avanza paso a paso (60 por segundo).
// No importa nada de render/, ui/ ni del navegador. main.js la conecta con el dibujo, el sonido y los mandos; las pruebas
// la usan tal cual. Con la misma semilla, el mismo despliegue y las mismas órdenes, el resultado es idéntico.
import { World, F_GLASS, F_WIN } from '../world/grid.js';
import { buildDistrict } from '../world/district.js';
import { buildProcedural } from '../world/procgen.js';
import { removeProp } from '../world/props.js';
import { SMP } from '../world/materials.js';
import { Emitter, clamp, dist, fbm, seedSim, srnd, S } from '../core/util.js';
import { NullFX, NullAudio } from './ports.js';
import { Actor } from './actors.js';
import { Ballistics } from './ballistics.js';
import { Explosives } from './explosives.js';
import { Doors } from './doors.js';
import { Emplacement } from './emplacements.js';
import { PlayerCtl } from './player.js';
import { AI, Squad, Command, FriendlyAI, resetPathBudget, clearRoute } from './ai.js';
import { buildLoadout, ROLES, uidSpace } from './items.js';
import { ActorIndex, near } from './spatial.js';
import { Loot } from './loot.js';
export { clearRoute };
export const MAP_W = 200, MAP_H = 128;
const DIFF_N = { recluta: 1, veterano: 2, elite: 3 };

export function newGame(o = {}) {
  const g = Object.assign({ time: 0, timers: [], events: new Emitter(), actors: [], ai: [], hostiles: [], squad: [], emplacements: [], squads: {}, humans: [], running: false, paused: false, stats: { hits: 0 }, wind: [0.55, 0.18], fx: new NullFX(), audio: new NullAudio(), hud: null, net: null, diff: 'veterano', night: false }, o);
  // acciones diferidas en tiempo de juego (se detienen con la pausa)
  g.later = (d, f) => g.timers.push({ t: g.time + d, f });
  // un ruido llega solo a la IA que está a su alcance (hear() descarta lo que esté más lejos de r)
  g.noise = (x, y, r, type, src, b) => { for (const a of near(g, x, y, r)) if (a.ai) a.ai.hear(x, y, r, type, src, b); };
  g.addActor = (a) => { g.actors.push(a); g.events.emit('spawn', a); return a; };
  g.loot = new Loot(g); g.brokenGlass = new Set(); g.brokenProps = [];
  g.breakGlassCell = (ci, fromNet, quiet) => breakGlass(g, ci, fromNet, quiet);
  g.breakProp = (k, quiet) => breakProp(g, k, quiet);
  return g;
}

// ---------------------------------------------------------------- mundo
export function buildWorld(g, { map, seed, env }) {
  if (!g.net) uidSpace(0); g.seed = seed >>> 0; seedSim(Math.imul(g.seed ^ 0x9e3779b9, 1597334677) + (DIFF_N[g.diff] || 2)); g.env = env; g.night = !!(env && env.night);
  const W = (g.world = new World(MAP_W, MAP_H)), D = (g.D = map === 'bravo' ? buildDistrict(W) : buildProcedural(W, g.seed)); D.name = D.name || 'Sector Bravo';
  // algunas puertas están cerradas con llave (las mismas en todas las máquinas): solo ceden a patadas
  for (const d of D.doors) { if (d.kind !== 'door' || d.startOpen) continue; const h = Math.imul((g.seed + 7) ^ Math.imul(d.id + 1, 2654435761), 1597334677) >>> 0; if (h % 100 < 16) d.locked = true; }
  g.cellProp = new Int32Array(W.n).fill(-1); D.props.forEach((p, k) => { if (p.hp > 0) for (const i of p.cells) g.cellProp[i] = k; });
  W.computeBlock(); W.computeDust(fbm); W.buildNav();
  g.doors = new Doors(g, D.doors); W.leafBlock = (ax, ay, az, bx, by, bz) => !!g.doors.leafHit(ax, ay, az, bx, by, bz, null);
  W.computeBlock(); W.pack(); W.buildNav(); W.airVersion = 1;
  g.lights = D.lights.filter((l) => l.fire || (l.night ? g.night : false));
  g.ballistics = new Ballistics(g); g.explosives = new Explosives(g); g.index = new ActorIndex();
  return W;
}

// ---------------------------------------------------------------- despliegue
// roster: jugadores [{ name, role, ammo }] en orden (0 = anfitrión) · me: cuál es el de esta máquina · client: invitado (no
// simula IA) · squadRoles: roles del equipo Halcón. El orden de creación, y con él los números, es igual en todas las máquinas
export function deploy(g, { roster, me = 0, client = false, squadRoles }) {
  const W = g.world, D = g.D, st = D.start, SLOTS = [[0, 0], [-2.2, 1.6], [-2.2, -1.6], [-4.0, 0.2]];
  const snap = (x0, y0) => { const n = W.nearestNav(x0, y0, 8); return n >= 0 ? [(n % W.nw + 0.5) * 0.25, (((n / W.nw) | 0) + 0.5) * 0.25] : [x0, y0]; };
  const spot = (k) => { if (!k) return [st.x, st.y]; const o = SLOTS[k], c = Math.cos(st.dir), sn = Math.sin(st.dir); return snap(st.x + o[0] * c - o[1] * sn, st.y + o[0] * sn + o[1] * c); };
  roster.forEach((p, k) => {
    const [x, y] = spot(k), a = new Actor(g, { team: 0, player: k === me, x, y, dir: st.dir, guns: ['m4', 'g19'], kit: 'operator', role: p.role, armor: { plate: 3, helmet: 1 } });
    a.setInventory(buildLoadout(p.role, p.ammo)); a.human = true; a.owner = k; a.remote = k !== me; a.pname = p.name;
    g.humans.push(a); if (k === me) g.player = new PlayerCtl(g, a); g.addActor(a);
  });
  for (const e of D.emplacements || []) g.emplacements.push(new Emplacement(g, e));
  // equipo Halcón: la IA ocupa los puestos que no llevan jugadores (en un invitado son marionetas)
  const fsq = client ? null : (g.fsq = new Squad(g, 'Halcón')); if (!client) g.command = new Command(g);
  ['Vega', 'Ruiz', 'Moreno'].slice(0, Math.max(0, 4 - roster.length)).forEach((nm, k) => {
    const [x, y] = spot(roster.length + k), role = squadRoles[k], a = new Actor(g, { team: 0, x, y, dir: st.dir, guns: ['m4'], kit: 'operator', role, armor: { plate: 3, helmet: 1 }, mags: 7, bandages: 3 });
    a.setInventory(buildLoadout(role)); a.owner = 0; a.remote = client; g.addActor(a);
    if (client) g.squad.push({ a, name: nm, idx: k, status: '', roe: 'free', order: { type: 'follow' }, visible: false, tgt: null, callout() {}, command() {} });
    else { const ai = new FriendlyAI(g, a, { dir: st.dir, role }, fsq, k, nm); g.ai.push(ai); g.squad.push(ai); }
  });
  planHostiles(g);
  for (const s of D.spawns) {
    const [x, y] = s.mount !== undefined ? [s.x, s.y] : snap(s.x, s.y);
    const a = new Actor(g, { team: 1, x, y, dir: s.dir, guns: s.extra ? [s.wpn, s.extra] : [s.wpn], kit: 'militia', role: s.role || (s.wpn === 'svd' ? 'dm' : null), armor: { helmet: 0 }, mags: s.wpn === 'pkm' ? 3 : s.wpn === 'svd' ? 4 : 4, crouch: s.crouch, bandages: s.role === 'leader' ? 3 : 2 });
    a.indoor = W.indoor(a.x, a.y); if (a.kit.head === 'helmet') a.health.helmet = 1; a.owner = 0; a.remote = client; g.addActor(a);
    if (client) g.hostiles.push({ a, state: 'idle', squad: { name: s.sq }, say() {} });
    else { const sq = g.squads[s.sq] || (g.squads[s.sq] = new Squad(g, s.sq)); const ai = new AI(g, a, s, sq); g.ai.push(ai); g.hostiles.push(ai); }
    if (s.mount !== undefined) { const M = g.emplacements.find((m) => m.id === s.mount); if (M) { const [sx, sy] = M.seatRest; a.x = a.px = sx; a.y = a.py = sy; M.mount(a); a.aim = M.dir; } }
    a.torch = g.night && S.next() < 0.6;
    // munición: los jefes llevan a veces perforante; las ametralladoras, una trazadora de cada cuatro (ya en el arma)
    if (s.role === 'leader' && a.guns[0].id === 'akm' && S.next() < 0.45) a.guns[0].ammo = 'bp';
    for (const q of a.guns) if (q.w.rocket) { q.mag = 0; q.chamber = 1; q.mags = [1, 1]; }
    a.grenades = s.role === 'leader' ? 2 : s.mount === undefined && s.wpn !== 'pkm' && S.next() < 0.35 ? 1 : 0;
  }
  // comprobación del despliegue: ningún hostil a menos de 50 m de la entrada ni con línea de visión hacia ella
  g.startCheck = g.hostiles.map((h) => ({ sq: h.squad.name, x: +h.a.x.toFixed(1), y: +h.a.y.toFixed(1), d: +dist(h.a.x, h.a.y, st.x, st.y).toFixed(1), los: W.los(h.a.x, h.a.y, 1.5, st.x, st.y, 1.5) })).filter((c) => c.d < 50 || (c.los && c.d < 110));
  if (g.net) g.mates = [...g.squad, ...g.humans.filter((h) => h.owner !== me).map((h) => ({ a: h, name: roster[h.owner].name, status: ROLES[roster[h.owner].role]?.name || 'Jugador', order: { type: 'none' }, human: true, roe: 'free' }))];
  g.events.on('hit', (a, shooter) => { if (shooter === g.player.a) g.stats.hits++; });
  g.events.on('death', (a, killer) => (client ? onDeathClient : onDeath)(g, a, killer)); if (!client) g.events.on('impact', (x, y, m, b) => propHit(g, x, y, b));
  g.index.rebuild(g.actors);
}

// reparto de la milicia: cuántos quedan según la dificultad, patrullas móviles y armas de apoyo
function planHostiles(g) {
  const W = g.world, D = g.D;
  // cada célula tiene un jefe (con radio): el indicado en el plano o el primer fusilero
  // efectivos según la dificultad: cada célula conserva una parte (el jefe primero, al menos uno); en Élite, todas
  // completas. Es determinista: en red sale igual en todas las máquinas con la dificultad del anfitrión
  { const keep = { recluta: 0.3, veterano: 0.45, elite: 1 }[g.diff] ?? 0.45;
    if (keep < 1) { const cells = {}; for (const s of D.spawns) (cells[s.sq] = cells[s.sq] || []).push(s); const out = [];
      for (const k in cells) { const L = cells[k], n = Math.max(1, Math.round(L.length * keep)); const ord = L.filter((s) => s.role === 'leader').concat(L.filter((s) => s.role !== 'leader')); out.push(...ord.slice(0, n)); }
      D.spawns = D.spawns.filter((s) => out.includes(s)); } }
  // patrullas móviles: pocos grupos pequeños que recorren el mapa por la calle; más en dificultades altas.
  // Deterministas (semilla y dificultad del anfitrión): en red salen iguales en todas las máquinas
  { const NP = { recluta: 2, veterano: 3, elite: 4 }[g.diff] ?? 3, SZ = g.diff === 'elite' ? [3, 3] : g.diff === 'recluta' ? [2, 2] : [2, 3];
    let h = ((g.seed || 1) * 2654435761 + (g.diff || '').length * 97) >>> 0; const rr = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296);
    const st0 = D.start, ok = (x, y) => { const i = W.idx(x, y); return i >= 0 && !W.bid[i] && W.nav[W.navCell(x, y)] && Math.hypot(x - st0.x, y - st0.y) > 60 && !(Math.hypot(x - st0.x, y - st0.y) < 115 && W.los(x, y, 1.5, st0.x, st0.y, 1.5)); };
    const pick = (fx, fy, r0, r1) => { for (let t = 0; t < 300; t++) { const x = fx === null ? 6 + rr() * (W.wm - 12) : fx + Math.cos(rr() * 6.283) * (r0 + rr() * (r1 - r0)), y = fx === null ? 6 + rr() * (W.hm - 12) : fy + Math.sin(rr() * 6.283) * (r0 + rr() * (r1 - r0)); if (ok(x, y)) return [x, y]; } return null; };
    const used = [];
    for (let p = 0; p < NP; p++) { let s0 = null; for (let t = 0; t < 20 && !s0; t++) { const c = pick(null); if (c && used.every((u) => Math.hypot(u[0] - c[0], u[1] - c[1]) > 40)) s0 = c; } if (!s0) continue; used.push(s0);
      const wp = [s0]; for (let k = 0; k < 4; k++) { const n = pick(wp[wp.length - 1][0], wp[wp.length - 1][1], 22, 42); if (n) wp.push(n); }
      if (wp.length < 3) continue; const route = [];
      for (let k = 0; k < wp.length; k++) { const A = wp[k], B = wp[(k + 1) % wp.length], P = W.findPath(A[0], A[1], B[0], B[1], 400000); if (!P) continue; for (const q of P) { const qx = q[0] ?? q.x, qy = q[1] ?? q.y; const L = route[route.length - 1]; if (!L || Math.hypot(L[0] - qx, L[1] - qy) > 4) route.push([qx, qy]); } }
      if (route.length < 4) continue; const n = SZ[0] + Math.floor(rr() * (SZ[1] - SZ[0] + 1)), sq = 'Patrulla ' + (p + 1);
      for (let m = 0; m < n; m++) D.spawns.push({ sq, x: route[0][0] - m * 1.3, y: route[0][1] + (m % 2 ? 0.6 : -0.6), dir: 0, wpn: rr() < 0.65 ? 'akm' : 'ak74', st: 'patrol', route, pl: m, role: m === 0 ? 'leader' : undefined }); } }
  const bySq = {}; for (const s of D.spawns) (bySq[s.sq] = bySq[s.sq] || []).push(s);
  for (const k in bySq) { const L = bySq[k]; if (!L.some((s) => s.role === 'leader')) { const c = L.find((s) => s.mount === undefined && s.wpn !== 'pkm' && s.wpn !== 'svd'); if (c) c.role = 'leader'; } }
  // armas de apoyo de la milicia: en las células de 4 o más, un fusilero pasa a RPK; en las de 5 o más, otro lleva un RPG-7
  for (const k in bySq) { const L = bySq[k].filter((s) => s.mount === undefined && !s.role && (s.wpn === 'akm' || s.wpn === 'ak74'));
    if (bySq[k].length >= 4 && L[0]) { L[0].wpn = 'rpk'; L[0].role = 'gunner'; }
    if (bySq[k].length >= 5 && L[1]) { L[1].role = 'rpg'; L[1].wpn = 'akm'; L[1].extra = 'rpg7'; } }
}

// ---------------------------------------------------------------- objetos y cristales que se rompen
function propHit(g, x, y, b) {
  const W = g.world, i = W.idx(x + b.dx * 0.08, y + b.dy * 0.08); if (i < 0) return; const k = g.cellProp[i]; if (k < 0) return;
  const p = g.D.props[k]; if (p.hp <= 0) return; p.hp--; if (p.hp > 0) return;
  breakProp(g, k); g.noise(p.x, p.y, 14, 'impact', b.owner, b); g.net?.send({ t: 'prop', k });
}
// quiet: puesta al día de un invitado, sin efectos ni sonido
function breakProp(g, k, quiet) {
  const W = g.world, p = g.D.props[k]; if (!p || p.broken) return; p.broken = true; p.hp = 0; g.brokenProps.push(k);
  removeProp(W, p); for (const c of p.cells) g.cellProp[c] = -1;
  const r = Math.max(p.def.w, p.def.d); W.changed(p.x - r, p.y - r, p.x + r, p.y + r); g.events.emit('propBroken', p); if (quiet) return;
  for (let n = 0; n < 2; n++) g.fx.impact(p.x, p.y, 0.4, 'wood', 0x8a6440, 0, 0, false); g.audio.foley('crate_break', p.x, p.y, 1);
}
function breakGlass(g, ci, fromNet, quiet) {
  const W = g.world, gw = W.gw; if (!(W.flag[ci] & F_GLASS)) return;
  if (g.net) { if (!g.net.isHost && !fromNet) return; if (g.net.isHost) g.net.send({ t: 'glass', ci }); }
  g.brokenGlass.add(ci); const q = [ci], seen = new Set([ci]); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  while (q.length && seen.size < 260) { const c = q.pop(), cx = c % gw, cy = (c / gw) | 0; W.flag[c] &= ~F_GLASS; x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy);
    for (const n of [c - 1, c + 1, c - gw, c + gw]) if (n >= 0 && n < W.n && !seen.has(n) && (W.flag[n] & F_WIN) && (W.flag[n] & F_GLASS)) { seen.add(n); q.push(n); } }
  const bx0 = x0 / 8, by0 = y0 / 8, bx1 = (x1 + 1) / 8, by1 = (y1 + 1) / 8;
  W.rect(bx0 - 0.9, by0 - 0.9, bx1 + 0.9, by1 + 0.9, (i) => { if (!W.block[i]) W.debris[i] = 1; });
  W.changed(bx0, by0, bx1, by1); if (quiet) return; g.fx.glassBreak(bx0, by0, bx1, by1);
  g.audio.foley('glass_break', (bx0 + bx1) / 2, (by0 + by1) / 2, 1.2); g.noise((bx0 + bx1) / 2, (by0 + by1) / 2, 28, 'glass', null);
}

// ---------------------------------------------------------------- bajas y final
// el final se anuncia con el evento 'over' (ganada, motivo): quién lo muestra no es cosa de la simulación
function over(g, delay, win, why) { if (g.overT) return; g.overT = true; g.later(delay, () => g.events.emit('over', win, why)); }
export function checkEnd(g) { if (g.net && g.net.isHost && g.humans.every((h) => !h.alive || h.gone)) over(g, 3.2, false, 'Han caído todos los operadores.'); }
function onDeath(g, a, killer) {
  g.loot.body(a); // su equipo queda disponible para registrarlo: una sola vez y para todos
  const alive = g.squad.filter((q) => q.a.alive), name = a.human && g.net ? g.net.nameOf(a) : '';
  if (a === g.player.a) { a.deathT = g.time; if (!g.net) { over(g, 3.2, false); return; } g.hud?.toast('Has caído. Sigues la operación con tus compañeros.'); checkEnd(g); return; }
  if (a.human) { g.hud?.toast(`${name} ha caído`); if (alive.length) alive[0].callout(`¡${name} ha caído!`, 'man_down'); checkEnd(g); return; }
  if (a.team === 0) { const m = g.squad.find((q) => q.a === a); if (m && alive.length) alive[0].callout(`¡${m.name} ha caído!`, 'man_down'); if (killer && killer.team === 1) { const k = g.hostiles.find((h) => h.a === killer); if (k) g.later(srnd(0.6, 1.4), () => k.say('taunt', 0.7)); } else if (m) g.hud?.toast(`${m.name} ha caído`); return; }
  if (killer === g.player.a) g.player.kills++;
  // grito de muerte (no en impactos a la cabeza), compañero caído y confirmación de baja del equipo
  if (!(a.lastHit && a.lastHit.part === 'head') && S.next() < 0.75) g.audio?.speak('qaliri', 'death', a.x, a.y, a.id % 8);
  { const by = g.hostiles.filter((h) => h.a.alive && h.a !== a && !h.a.downed && dist(h.a.x, h.a.y, a.x, a.y) < 18 && g.world.los(h.a.x, h.a.y, 1.5, a.x, a.y, 0.6)); const w = by[(S.next() * by.length) | 0]; if (w) g.later(srnd(0.4, 1.2), () => { if (w.a.alive) { w.voiceT = 0; w.say('man_down', 0.75); } }); }
  { const sm = g.squad.find((q) => q.a === killer); if (sm && S.next() < 0.55) { const txt = ['¡Abatido!', 'Uno menos.', 'Lo tengo.'][(S.next() * 3) | 0]; g.later(srnd(0.5, 1.2), () => sm.a.alive && sm.callout(txt, 'target_down')); } }
  for (const ai of g.hostiles) if (ai.a.alive && dist(ai.a.x, ai.a.y, a.x, a.y) < 22) { ai.morale -= 0.18; if (ai.state === 'idle' || ai.state === 'patrol') { ai.set('alert'); ai.alertGoal = { x: a.x, y: a.y }; } }
  if (g.hostiles.every((x) => !x.a.alive)) over(g, 2.6, true);
}
// en un invitado solo se anotan las bajas propias y el aviso de compañero caído
function onDeathClient(g, a, killer) {
  const me = g.player.a; if (a === me) { a.deathT = g.time; g.hud?.toast('Has caído. Sigues la operación con tus compañeros.'); return; }
  if (a.team === 1 && killer === me) g.player.kills++;
  if (a.human) g.hud?.toast(`${g.net.nameOf(a)} ha caído`);
}

// ---------------------------------------------------------------- órdenes al equipo IA (en el anfitrión)
const ORDER_ACK = { clear: 'Entramos a limpiarlo.', follow: '¡Recibido, te seguimos!', hold: 'Mantenemos posición.', move: 'Moviendo a la posición.', suppress: '¡Fuego de supresión!', regroup: '¡Reagrupando contigo!' };
export function issueOrder(g, type, wx, wy, by) {
  const sq = g.squad.filter((m) => m.a.alive); if (!sq.length) return; const lead = sq.find((m) => !m.a.downed) || sq[0];
  const say = (txt, sit) => { g.later(0.75, () => lead.a.alive && lead.callout(txt, sit)); };
  for (const m of sq) m.command(type, wx, wy, by);
  if (type === 'roe') say(sq[0].roe === 'free' ? 'Fuego libre.' : 'Alto el fuego, solo si nos disparan.', sq[0].roe === 'free' ? 'roe_free' : 'roe_hold'); else say(ORDER_ACK[type] || '', type === 'clear' ? 'ack_move' : 'ack_' + type);
}
export function updateMark(g) {
  const M = g.mark; if (!M || (g.net && !g.net.isHost)) return;
  if (M.actor) { const a = M.actor; if (!a.alive) { g.mark = null; return; }
    if (a._vis || g.squad.some((m) => m.a.alive && m.tgt === a && m.visible)) { M.x = a.x; M.y = a.y; M.seen = g.time; } }
  if (g.time - M.seen > 30) g.mark = null;
}

// ---------------------------------------------------------------- lo que se ve y la luz que recibe cada uno
export function sunVis(g, x, y, z) {
  const s = g.env.sun, h = Math.hypot(s[0], s[1]), dx = s[0] / h, dy = s[1] / h, tE = s[2] / h, W = g.world;
  for (let t = 0.2; t < 16; t += 0.12) { const zz = z + t * tE; if (zz > 7.5) return 1; const i = W.idx(x + dx * t, y + dy * t); if (i < 0) return 1; const m = W.solidAt(i, zz); if (m && SMP[m].opq) return 0; }
  return 1;
}
function light(g, a, z) {
  a.indoor = g.world.indoor(a.x, a.y); a.sunlit = g.night || (a === g.player.a && a.indoor) ? 0 : sunVis(g, a.x, a.y, z);
  let l = 0; if (g.night) for (const L of g.lights) { const d = dist(L.x, L.y, a.x, a.y); if (d < L.r) l += (1 - d / L.r) ** 2 * L.int * 0.8; } a.lampLight = l;
}
function perceive(g, dt) {
  // hostiles a la vista desde los ojos de quien mira (tu operador, o el compañero al que observas si has caído)
  const V = g.viewer && !g.viewer.gone ? g.viewer : g.player.a, W = g.world; g.visT = (g.visT || 0) - dt;
  if (g.visT <= 0) { g.visT = 0.05; for (const h of g.hostiles) { const a = h.a; a._vis = V.alive && dist(a.x, a.y, V.x, V.y) < 62 && (W.los(V.lx, V.ly, V.eyeZ, a.lx, a.ly, a.height - 0.15) || W.los(V.lx, V.ly, V.eyeZ, a.x, a.y, Math.max(0.3, a.torsoZ))); if (a._vis && !a.alive) a._seenDead = true; } }
  g.lightT = (g.lightT || 0) - dt; if (g.lightT <= 0) { g.lightT = 0.22; const me = g.player.a; light(g, me, 1.2); for (const a of g.actors) if (a !== me && S.next() < 0.3) light(g, a, 1.0); }
  const client = g.net && !g.net.isHost; if (!client) for (const h of g.hostiles) h.a._torchOn = h.a.alive && h.a.torch && h.state !== 'idle' && h.state !== 'patrol'; else for (const h of g.hostiles) if (!h.a.alive) h.a._torchOn = false;
}

// ---------------------------------------------------------------- un paso (1/60 s)
// inp: mandos del operador, ya en coordenadas del mundo (wx, wy). g.onInput(): órdenes de la interfaz, tras mover al jugador
export function stepWorld(g, dt, inp) {
  g.time += dt; resetPathBudget(); g.index?.rebuild(g.actors);
  g.player.update(dt, inp);
  if (g.net) { g.net.update(dt); g.index?.rebuild(g.actors); }
  g.onInput?.(); updateMark(g);
  for (const ai of g.ai) ai.update(dt);
  for (const k in g.squads) g.squads[k].update(dt); g.fsq?.update(dt);
  for (let i = g.timers.length - 1; i >= 0; i--) if (g.time >= g.timers[i].t) { const T = g.timers[i]; g.timers.splice(i, 1); T.f(); }
  g.ballistics.update(dt); g.explosives.update(dt); g.doors.update(dt); g.flashT = Math.max(0, (g.flashT || 0) - dt);
  for (const M of g.emplacements) M.update(dt);
  for (const a of g.actors) { a.litT = Math.max(0, a.litT - dt); a.hitDirT = Math.max(0, a.hitDirT - dt); }
  perceive(g, dt);
}
