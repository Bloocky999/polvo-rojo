// La partida sin pantalla: construye el mundo, despliega a todos, aplica las reglas y avanza paso a paso (60 por segundo).
// No importa nada de render/, ui/ ni del navegador. main.js la conecta con el dibujo, el sonido y los mandos; las pruebas
// la usan tal cual. Con la misma semilla, el mismo despliegue y las mismas órdenes, el resultado es idéntico.
import { Demo } from './demo.js';
import { Spoor } from './spoor.js';
import { Storm, dustAt } from './storm.js';
import { Diary } from './diary.js';
import { Evac } from './evac.js';
import { Cmd } from './cmd.js';
import { Traps } from './traps.js';
import { Yields, captiveLook } from './yield.js';
import { mateDown } from './drill.js';
import { Traffic } from './traffic.js';
import { Power } from './power.js';
import { Claymore } from './claymore.js';
import { Takedown } from './takedown.js';
import { sight } from './ranges.js';
import { POOL } from './names.js';
import { World, F_GLASS, F_WIN, F_PROP } from '../world/grid.js';
import { buildDistrict } from '../world/district.js';
import { buildBarrio, OUT_W, OUT_H } from '../world/outskirts.js';
import { ChunkWorld } from '../world/chunks.js';
import { Territory } from '../world/territory.js';
import { Karzhan, KZ_SEED } from '../world/karzhan.js';
import { thin, arm } from '../world/milicia.js';
import { Stream, SyncGen } from './stream.js';
import { removeProp, CAT } from '../world/props.js';
import { SMP } from '../world/materials.js';
import { angDiff, Emitter, clamp, dist, fbm, seedSim, srnd, S } from '../core/util.js';
import { NullFX, NullAudio } from './ports.js';
import { Actor } from './actors.js';
import { Ballistics } from './ballistics.js';
import { Explosives } from './explosives.js';
import { Doors } from './doors.js';
import { Emplacement } from './emplacements.js';
import { setBare } from './bare.js';
import { Dog, K9, ctlFor, dogLook } from './dog.js';
import { AI, Squad, Command, FriendlyAI, resetPathBudget, clearRoute, beamOn } from './ai.js';
import { guests } from './vault.js';
import { requestAmmo, BAG } from './resupply.js';
import { mkItem, buildLoadout, ROLES, uidSpace, SQUAD_MAX, squadRoles as roles0 } from './items.js';
import { ActorIndex, near } from './spatial.js';
import { Loot } from './loot.js';
import { Cargo } from './cargo.js';
import { Vehicles } from './vehicles.js';
import { Fires } from './fires.js';
import { Mines } from './mines.js';
import { Allies } from '../war/allies.js';
import { Lead } from './lead.js';
import { DayClock } from './clock.js';
import { setVet } from './vet.js';
import { Drag } from './drag.js';
import { Sky } from './sky.js';
import { Zeus } from './zeus.js';
import { Tripods } from './tripods.js';
import { Knock } from './knock.js';
import { Civil } from './civil.js';
import { War } from '../war/war.js';
import { Front } from '../war/front.js';
import { Lib } from '../war/lib.js';
import { shape } from './jobShape.js';
import { newJob, JOBS, missionOf } from './jobs.js';
import { caseOf } from './cases.js';
import { PLANOS } from '../world/opsMaps.js';
import { layout, buildInterior } from '../world/interior.js';
import { Floors } from './floors.js';
import { DoorKit } from './doorkit.js';
import { Gas } from './gas.js';
import { Humo } from './humo.js';
import { cast, seatCivs } from './raid.js';
import { unitGear, UNITS, teamOf } from './units.js';
// las operaciones de interior: su plano, con las medidas del mapa
export const opPlan = (mode) => { const c = caseOf(mode); return c ? PLANOS[c.id] : null; };
import { Arrival } from './arrive.js';
import { entries, pickEntry } from '../world/entries.js';
import { worldLoad, wear } from '../war/return.js';
export { clearRoute };
export const MAP_W = 200, MAP_H = 128;
const DIFF_N = { recluta: 1, veterano: 2, elite: 3 };

// into: la misma partida, vuelta a empezar (main.js conserva el objeto y lo que cuelga de él)
export function newGame(o = {}, into = {}) {
  const g = Object.assign(into, { time: 0, timers: [], events: new Emitter(), actors: [], ai: [], hostiles: [], troops: [], squad: [], emplacements: [], squads: {}, humans: [], running: false, paused: false, stats: { hits: 0 }, wind: [0.55, 0.18], fx: new NullFX(), audio: new NullAudio(), hud: null, net: null, diff: 'veterano', night: false }, o);
  // acciones diferidas en tiempo de juego (se detienen con la pausa)
  g.mkItem = mkItem; g.later = (d, f) => g.timers.push({ t: g.time + d, f });
  // un ruido llega solo a la IA que está a su alcance (hear() descarta lo que esté más lejos de r)
  g.noise = (x, y, r, type, src, b) => { if (g.storm && g.storm.S && r > 12) r *= 1 - 0.5 * dustAt(g, x, y); for (const a of near(g, x, y, r)) if (a.ai) a.ai.hear(x, y, r, type, src, b); if (g.k9 && src && src.team === 1) g.k9.ear(x, y, r, type, src); };
  g.addActor = (a) => { g.actors.push(a); a.announced = true; g.events.emit('spawn', a); return a; };
  g.emp = (id) => g.emplacements.find((M) => M.id === id) || null; g.spawnHostile = (s, asleep) => spawnHostile(g, s, asleep);
  g.vehicles = new Vehicles(g); g.drag = new Drag(g); g.loot = new Loot(g); g.cargo = new Cargo(g); g.brokenGlass = new Set(); g.brokenProps = []; g.brokenIds = new Set(); g.refs = new Map(); g.propHp = new Map();
  g.breaches = []; g.breach = (x, y, r, fromNet, quiet) => breach(g, x, y, r, fromNet, quiet); g.openBreach = (b) => openBreach(g, b);
  g.breakGlassCell = (ci, fromNet, quiet) => breakGlass(g, ci, fromNet, quiet);
  g.breakProp = (k, quiet) => breakProp(g, k, quiet); g.clearProp = (p) => clearProp(g, p); g.shatter = (gid) => shatter(g, gid, true);
  return g;
}

// ---------------------------------------------------------------- mundo
// map: 'proc' (barrio generado) · 'bravo' · 'terr' (territorio por trozos: size en metros, gen = quien genera los trozos)
// war: guerra ya empezada (objeto War), o true para crear la situación inicial de esta semilla. Solo en el anfitrión
export function buildWorld(g, { map, seed, env, size = 1024, gen, cap, rIn, war, start, changes }) {
  if (!g.net) uidSpace(0); g.seed = seed >>> 0; seedSim(Math.imul(g.seed ^ 0x9e3779b9, 1597334677) + (DIFF_N[g.diff] || 2)); g.env = env; g.night = !!(env && env.night);
  if (map === 'karz') { g.seed = KZ_SEED; const W = buildTerritory(g, 0, gen, cap, rIn, true); if (start) g.D.start = start; if (!g.net || g.net.isHost) new Lib(g, war && war.v ? war : null); new DayClock(g, g.lib ? g.lib.s.h : undefined); g.stream && g.stream.lights(); return W; }
  if (map === 'terr') { const W = buildTerritory(g, size, gen, cap, rIn); if (start) g.D.start = start; if (changes) { g.worldOld = changes; worldLoad(g, changes); } if (war && (!g.net || g.net.isHost)) new Front(g, war === true ? War.create(g.terr, { diff: g.diff }) : war.tick ? war : War.load(g.terr, war)); return W; }
  const op = map === 'proc' ? opPlan(g.mode) : null; g.case = op ? caseOf(g.mode) : null;
  const W = (g.world = op ? new World(layout(op).wm, layout(op).hm) : map === 'bravo' ? new World(MAP_W, MAP_H) : new World(OUT_W, OUT_H)), D = (g.D = op ? buildInterior(W, op, g.seed) : map === 'bravo' ? buildDistrict(W) : buildBarrio(W, g.seed)); D.name = op ? g.case.place : D.name || 'Sector Bravo'; if (op) { D.ent = D.start; g.entry = ''; } else if (map !== 'bravo') { D.road = Object.assign({}, D.start); if (g.entry) { const e = (D.ent = pickEntry(entries(W, D), g.entry)); if (e.k !== 'pie') D.start = { x: e.x, y: e.y, dir: e.dir, n: e.n }; } }
  // algunas puertas están cerradas con llave (las mismas en todas las máquinas): solo ceden a patadas
  if (!op) for (const d of D.doors) { if (d.kind !== 'door' || d.startOpen) continue; const h = Math.imul((g.seed + 7) ^ Math.imul(d.id + 1, 2654435761), 1597334677) >>> 0; if (h % 100 < 16) d.locked = true; }
  g.cellProp = new Int32Array(W.n).fill(-1); D.props.forEach((p, k) => { if (p.hp > 0) for (const i of p.cells) g.cellProp[i] = k; });
  g.propAt = (i) => g.cellProp[i]; g.prop = (k) => D.props[k];
  W.computeBlock(); W.computeDust(fbm); W.buildNav();
  g.doors = new Doors(g, D.doors); W.leafBlock = (ax, ay, az, bx, by, bz) => !!g.doors.leafHit(ax, ay, az, bx, by, bz, null) || (g.vehicles.list.length > 0 && g.vehicles.blocks(ax, ay, az, bx, by, bz));
  W.computeBlock(); W.pack(); W.buildNav(); W.airVersion = 1;
  g.lights = D.lights.filter((l) => l.fire || l.on || (l.night ? g.night : false));
  g.ballistics = new Ballistics(g); g.explosives = new Explosives(g); g.index = new ActorIndex();
  return W;
}
function buildTerritory(g, size, gen, cap, rIn, kz) {
  const T = (g.terr = kz ? new Karzhan() : new Territory(g.seed, size)),  W = (g.world = new ChunkWorld(T.size, cap || (kz ? 64 : 34))); W.headless = !g.drawn; g.D = { start: T.start, name: T.name, props: [], doors: [], spawns: [], emitters: [], marks: [], labels: T.sites.map((s) => [s.name.toUpperCase(), s.r[0], s.r[1] - 6]) };
  g.propAt = (i) => { const r = W.refAt(i); return r ? r.id : -1; }; g.prop = (id) => g.refs.get(id) || null;
  g.doors = new Doors(g, []); W.leafBlock = (ax, ay, az, bx, by, bz) => !!g.doors.leafHit(ax, ay, az, bx, by, bz, null) || (g.vehicles.list.length > 0 && g.vehicles.blocks(ax, ay, az, bx, by, bz)); g.lights = [];
  g.stream = new Stream(g, T, W, gen || new SyncGen(T, g.diff), { rIn }); if (!g.drawn) g.stream.kept = null; g.ballistics = new Ballistics(g); g.explosives = new Explosives(g); g.index = new ActorIndex(); return W;
}

// ---------------------------------------------------------------- despliegue
// roster: jugadores [{ name, role, ammo }] en orden (0 = anfitrión) · me: cuál es el de esta máquina · client: invitado (no
// simula IA) · squadRoles: roles del equipo Falcon. El orden de creación, y con él los números, es igual en todas las máquinas
// crew: fichas de campaña de los compañeros [{ id, name, role, inv, H }]; en el roster, la de cada jugador va en .char
// vets: experiencia de cada compañero por su nombre, fuera de la campaña
export function deploy(g, { roster, me = 0, client = false, squadRoles = roles0(roster[0].role), crew = null, vets = null }) {
  let T9 = null; // en una operación, el equipo de IA con su arma
  new Humo(g); new Fires(g); new Sky(g); new Mines(g); new Allies(g); new Lead(g); new Civil(g); new Zeus(g); new Tripods(g); new Knock(g); new Storm(g); g.field = [new Yields(g), new Traps(g), new Evac(g), new Diary(g), new K9(g), new Spoor(g), new Demo(g), new Takedown(g), new Claymore(g), new Power(g), new Traffic(g)]; if (g.D.op) { g.floorsM = new Floors(g); g.field.push(g.floorsM, new DoorKit(g), new Gas(g), new Cmd(g)); cast(g, g.case, g.D, roster.length); T9 = squadRoles.length ? teamOf(g.case.unit, roster.map((p) => p.role), roster[0].team) : []; squadRoles = T9.map((m) => m.role); }
  const W = g.world, D = g.D, st = D.start, SLOTS = [[0, 0], [-2.2, 1.6], [-2.2, -1.6], [-4.0, 0.2], [-4.2, 2.6], [-4.2, -2.4], [-6.0, 1.4], [-6.0, -1.2], [-7.6, 0.2], [-7.8, 2.6]];
  const snap = (x0, y0) => { return snapTo(W, x0, y0); };
  const spot = (k) => { if (!k) return [st.x, st.y]; const o = g.case ? [-1.3 * Math.ceil(k / 2), k % 2 ? 0.65 : -0.65] : SLOTS[k], c = Math.cos(st.dir), sn = Math.sin(st.dir); return snap(st.x + o[0] * c - o[1] * sn, st.y + o[0] * sn + o[1] * c); };
  const kit0 = g.case ? g.case.unit : 'operator', gear0 = (role, gun) => { if (!g.case) return null; const G = unitGear(g.case.unit, role); return gun && !G.shield ? withGun(G, gun) : G; };
  roster.forEach((p, k) => {
    const [x, y] = spot(k), dog = p.role === 'k9', a = dog ? new Dog(g, { player: k === me, x, y, dir: st.dir, k9: dogLook(p.dog, k) }) : new Actor(g, { team: 0, player: k === me, x, y, dir: st.dir, guns: ['m4', 'g19'], kit: kit0, role: p.role, armor: { plate: 3, helmet: 1 } });
    if (dog) a.cid = p.char && p.char.id; else { a.setInventory(buildLoadout(p.role, p.ammo, (a.gear9 = gear0(p.role, p.gun)))); if (!g.case) wear(a, p.char); } a.human = true; a.owner = k; a.remote = k !== me; a.pname = p.name;
    g.humans.push(a); if (k === me) g.player = ctlFor(g, a); g.addActor(a);
  });
  const bare = !!missionOf(g.mode); if (!bare) for (const e of D.emplacements || []) g.emplacements.push(new Emplacement(g, e));
  // equipo Falcon: la IA ocupa los puestos que no llevan jugadores (en un invitado son marionetas)
  const fsq = client ? null : (g.fsq = new Squad(g, 'Falcon')); if (!client) g.command = new Command(g);
  // los jugadores ocupan los primeros puestos del equipo: con uno solo salen todos los compañeros; con más, los que falten hasta el total
  (crew ? crew.map((m) => m.name) : squadRoles.slice(0, Math.max(0, g.case ? squadRoles.length : Math.min(SQUAD_MAX, squadRoles.length + 1) - roster.length)).map((_, k) => (g.case ? UNITS[g.case.unit].team[k] : POOL[k]))).forEach((nm, k) => {
    const [x, y] = spot(roster.length + k), role = crew ? crew[k].role : squadRoles[k], a = new Actor(g, { team: 0, x, y, dir: st.dir, guns: ['m4'], kit: kit0, role, armor: { plate: 3, helmet: 1 }, mags: 7, bandages: 3 });
    a.setInventory(buildLoadout(role, null, (a.gear9 = gear0(role, T9 && T9[k].gun)))); if (crew) wear(a, crew[k]); a.owner = 0; a.remote = client; g.addActor(a);
    if (client) g.squad.push({ a, name: nm, idx: k, status: '', roe: 'free', order: { type: 'follow' }, visible: false, tgt: null, callout() {}, command() {} });
    else { const ai = new FriendlyAI(g, a, { dir: st.dir, role }, fsq, k, nm); setVet(ai, crew ? crew[k].xp : vets ? vets[nm] : 0); g.ai.push(ai); g.squad.push(ai); }
  });
  if (g.stream) g.stream.begin(); else if (g.D.op) { for (const s of D.spawns) spawnHostile(g, s); seatCivs(g, client); } else { planHostiles(g); if (JOBS[g.mode] && !shape(g, roster.length, g.mode)) g.mode = ''; for (const s of D.spawns) spawnHostile(g, s); }
  // comprobación del despliegue: ningún hostil a menos de 50 m de la entrada ni con línea de visión hacia ella
  if (g.D.op) g.startCheck = []; else g.startCheck = g.hostiles.filter((h) => !h.a.asleep).map((h) => ({ sq: h.squad.name, x: +h.a.x.toFixed(1), y: +h.a.y.toFixed(1), d: +dist(h.a.x, h.a.y, st.x, st.y).toFixed(1), los: W.los(h.a.x, h.a.y, 1.5, st.x, st.y, 1.5) })).filter((c) => c.d < 50 || (c.los && c.d < 110));
  if (g.net) g.mates = [...g.squad, ...g.humans.filter((h) => h.owner !== me).map((h) => ({ a: h, name: roster[h.owner].name, status: ROLES[roster[h.owner].role]?.name || 'Jugador', order: { type: 'none' }, human: true, roe: 'free' }))];
  g.events.on('hit', (a, shooter) => { if (shooter === g.player.a) g.stats.hits++; });
  g.events.on('death', (a, killer) => (client ? onDeathClient : onDeath)(g, a, killer)); if (!client) g.events.on('impact', (x, y, m, b) => propHit(g, x, y, b));
  if (missionOf(g.mode) && !client && !g.stream) newJob(g, roster.length);
  g.index.rebuild(g.actors); if (!bare) { g.fires.setup(); g.trips.setup(); } /* en las misiones no hay armas fijas nuestras; las de la milicia las coloca la misión */
  if (!client && g.humans.every((h) => h.k9)) { const m = g.squad.find((q) => q.role === 'leader') || g.squad[0]; if (m) g.lead.set(m.a, null, true); } // solo va el perro: dirige un compañero
  if (g.entry && D.ent) new Arrival(g, D.ent);
}

// el arma larga que ha elegido, con sus cargadores en lugar de los del puesto
// a quién hay que ver para que se dibuje: los hostiles, los vecinos y los civiles de una operación
export const hidden = (g) => g.hostiles.concat(g.civs || [], g.bys || []);
const FEED = { w_hk416: 'mag_stanag', w_m4: 'mag_stanag', w_g36c: 'mag_g36', w_mp5: 'mag_mp5', w_mp7: 'mag_mp7', w_m1014: 'ammo_buck', w_m870: 'ammo_buck', w_bean: 'ammo_bean', w_fn303: 'mag_303' };
function withGun(G, id) { const t = FEED[id], old = FEED[G.primary]; if (!t || id === G.primary) return G; const box = t.startsWith('ammo'), f = (L) => L.filter((q) => t === 'ammo_buck' || q[0] !== 'ammo_slug').map((q) => (q[0] === old ? [t, box ? Math.min(3, q[1]) : old.startsWith('ammo') ? q[1] + 1 : q[1]] : q)); return Object.assign({}, G, { primary: id, rig: f(G.rig), packItems: f(G.packItems) }); }
const snapTo = (W, x, y) => { const n = W.nearestNav(x, y, 8); return n >= 0 ? W.navXY(n) : [x, y]; };
// un miliciano a partir de su puesto. asleep: nace fuera de la zona de detalle (territorio)
function spawnHostile(g, s, asleep) {
  if (s.civ) return g.civil.puppet(s); if (s.tm === 0) return spawnAlly(g, s); const W = g.world, client = !!g.net && !g.net.isHost, [x, y] = s.mount !== undefined || asleep || s.id ? [s.x, s.y] : snapTo(W, s.x, s.y);
  const a = new Actor(g, { id: s.id, team: 1, x, y, dir: s.dir, guns: s.extra ? [s.wpn, s.extra] : [s.wpn], kit: s.kt || (s.reb ? 'rebel' : 'militia'), seed: s.reb ?? s.look, role: s.role || (s.wpn === 'svd' ? 'dm' : null), armor: { helmet: 0 }, mags: s.wpn === 'pkm' ? 3 : 4, crouch: s.crouch, bandages: s.role === 'leader' ? 3 : 2 }); a.sp = s; if (s.ba) setBare(a, 1);
  a.indoor = W.indoor(a.x, a.y); if (a.kit.head === 'helmet') a.health.helmet = 1; a.owner = 0; a.remote = client; let ai = null;
  if (client) g.hostiles.push({ a, state: 'idle', squad: { name: s.sq }, say() {} });
  else { const sq = g.squads[s.sq] || (g.squads[s.sq] = new Squad(g, s.sq)); ai = new AI(g, a, s, sq); g.hostiles.push(ai); }
  if (s.vest) { a.health.plateClass = 2; a.health.plate = 60; } if (s.crim) { a.grenades = 0; a.torch = false; }
  if (asleep) { a.asleep = true; ai.slept = 0; g.stream.sleeping.push(ai); } else { g.addActor(a); if (ai) g.ai.push(ai); }
  if (s.mount !== undefined && !client) { const M = g.emp(s.mount); if (M) { const [sx, sy] = M.seatRest; a.x = a.px = sx; a.y = a.py = sy; M.mount(a); a.aim = M.dir; } }
  a.torch = g.night && !s.crim && S.next() < 0.6;
  // munición: los jefes llevan a veces perforante; las ametralladoras, una trazadora de cada cuatro (ya en el arma)
  if (s.role === 'leader' && a.guns[0].id === 'akm' && S.next() < 0.45) a.guns[0].ammo = 'bp';
  for (const q of a.guns) if (q.w.rocket) { q.mag = 0; q.chamber = 1; q.mags = [1, 1]; }
  if (s.role === 'ammo' && !client) a.ammoBag = BAG;
  a.grenades = s.role === 'leader' ? 2 : s.mount === undefined && s.wpn !== 'pkm' && S.next() < 0.35 ? 1 : 0; return ai;
}
// un invitado crea la marioneta de un soldado propio que no es del equipo, o del rehén
function spawnAlly(g, s) { const a = s.k9 ? new Dog(g, { id: s.id, x: s.x, y: s.y, dir: s.dir, k9: s.k9 }) : new Actor(g, { id: s.id, team: 0, x: s.x, y: s.y, dir: s.dir, guns: [s.wpn], kit: s.kt ? s.kt : s.cap === 2 ? 'civil' : s.cap === 3 ? 'militia' : s.cap === 4 ? 'rebel' : g.case ? g.case.unit : 'operator', seed: s.reb ?? s.look, role: s.role || null, armor: { plate: s.cap ? 0 : 2, helmet: s.cap ? 0 : 1 } }); a.sp = s; a.owner = 0; a.remote = true; a.captive = !!s.cap && s.pr !== 2; a.hostage = s.cap >= 2 ? 1 : 0; if (s.cap >= 3) { captiveLook(a); a.pr = s.pr || 0; } g.addActor(a); g.troops.push({ a, sp: s, state: 'idle', say() {} }); return null; }
// reparto de la milicia: cuántos quedan según la dificultad, patrullas móviles y armas de apoyo
function planHostiles(g) {
  const W = g.world, D = g.D;
  D.spawns = thin(D.spawns, g.diff);
  // si no se entra por la avenida, los grupos que harían guardia encima de la entrada están en otra parte
  if (D.ent && D.ent.k !== 'pie') { const S = D.start, bad = new Set(D.spawns.filter((s) => { const d = dist(s.x, s.y, S.x, S.y); return d < 46 + (D.ent.r || 0) * 0.5 || (d < 90 && W.los(s.x, s.y, 1.5, S.x, S.y, 1.5)); }).map((s) => s.sq)); D.spawns = D.spawns.filter((s) => !bad.has(s.sq)); }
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
  arm(D.spawns);
}

// ---------------------------------------------------------------- objetos y cristales que se rompen
function propHit(g, x, y, b) {
  const W = g.world, i = W.idx(x + b.dx * 0.08, y + b.dy * 0.08); if (i < 0) return; const k = g.propAt(i); if (k < 0) return; const p = g.prop(k); if (!p || p.hp <= 0) return;
  if (p.hp0 === undefined) p.hp0 = p.hp; p.hp--; if (p.hp > 0) return;
  breakProp(g, k); g.noise(p.x, p.y, 14, 'impact', b.owner, b); g.net?.send({ t: 'prop', k });
}
// quita sus celdas del mundo (las que estén cargadas)
function clearProp(g, p) {
  const W = g.world, d = CAT[p.type], r = Math.max(d.w, d.d) * (p.scale || 1); if (p.cells) { removeProp(W, p); for (const c of p.cells) g.cellProp[c] = -1; }
  else { const L = []; W.rect(p.x - r, p.y - r, p.x + r, p.y + r, (i) => { const q = W.refAt(i); if (q && q.id === p.id) { L.push(i); W.cprop[i] = 0; } }); removeProp(W, { cells: L }); }
  W.changed(p.x - r, p.y - r, p.x + r, p.y + r);
}
// quiet: puesta al día de un invitado, sin efectos ni sonido
function breakProp(g, k, quiet) {
  if (g.brokenIds.has(k)) return; g.brokenIds.add(k); g.brokenProps.push(k); const p = g.prop(k); if (!p) return; p.broken = true; p.hp = 0; clearProp(g, p); g.events.emit('propBroken', p.view || p); if (quiet) return;
  for (let n = 0; n < 2; n++) g.fx.impact(p.x, p.y, 0.4, 'wood', 0x8a6440, 0, 0, false); g.audio.foley('crate_break', p.x, p.y, 1);
}
// rompe el paño de cristal al que pertenece una celda (todas las de ventana unidas a ella). Devuelve su caja, en metros
function shatter(g, gid) {
  const W = g.world, ci = W.fromGid(gid); if (ci < 0) return null; const x = W.cellX(ci), y = W.cellY(ci), q = [[x, y]], seen = new Set([gid]); let x0 = x, y0 = y, x1 = x, y1 = y, n = 0;
  while (q.length && seen.size < 260) { const [cx, cy] = q.pop(), c = W.at(cx, cy); if (W.flag[c] & F_GLASS) { W.flag[c] &= ~F_GLASS; n++; } x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy);
    for (const [ax, ay] of [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]]) { const i = W.at(ax, ay); if (i < 0 || !(W.flag[i] & F_WIN)) continue; const k = W.gid(i); if (!seen.has(k)) { seen.add(k); q.push([ax, ay]); } } }
  if (!n) return null; const bx0 = x0 / 8, by0 = y0 / 8, bx1 = (x1 + 1) / 8, by1 = (y1 + 1) / 8; W.rect(bx0 - 0.9, by0 - 0.9, bx1 + 0.9, by1 + 0.9, (i) => { if (!W.block[i]) W.debris[i] = 1; }); W.changed(bx0, by0, bx1, by1); return [bx0, by0, bx1, by1];
}
// hueco abierto en un muro por una carga: se quitan sus celdas y queda escombro que se puede pisar. b: [x, y, radio]
function openBreach(g, [x, y, r]) {
  const W = g.world; if (!W.loadedAt || !W.loadedAt(x, y)) { if (W.loadedAt) return 0; } let n = 0; W.rect(x - r - 0.4, y - r - 0.4, x + r + 0.4, y + r + 0.4, (i) => { const cx = (W.cellX(i) + 0.5) / 8, cy = (W.cellY(i) + 0.5) / 8, d = Math.hypot(cx - x, cy - y), e = r + (((W.cellX(i) * 7 + W.cellY(i) * 13) % 5) - 2) * 0.045; if (d > e) { if (!W.block[i] && d < r + 0.4) W.debris[i] = 1; return; } if (W.flag[i] & F_PROP || !(W.top[i] > 0.05 || W.hi[i] > W.lo[i])) { if (!W.block[i]) W.debris[i] = 1; return; } W.top[i] = W.lo[i] = W.hi[i] = 0; W.smat[i] = 0; W.block[i] = 0; W.flag[i] &= ~(F_WIN | F_GLASS); W.gmat[i] = 10; W.debris[i] = 1; n++; });
  if (n) W.changed(x - r - 0.5, y - r - 0.5, x + r + 0.5, y + r + 0.5); return n;
}
function breach(g, x, y, r, fromNet, quiet) {
  if (g.net && !g.net.isHost && !fromNet) return; const b = [+x.toFixed(2), +y.toFixed(2), r]; if (g.breaches.some((q) => q[0] === b[0] && q[1] === b[1])) return; g.breaches.push(b); if (g.net && !fromNet) g.net.send({ t: 'hueco', b }); openBreach(g, b); if (quiet) return;
  for (let k = 0; k < 5; k++) g.fx.impact(x + (k - 2) * 0.2, y + ((k * 7) % 5 - 2) * 0.2, 0.8, 'concrete', 0xb0a48c, 0, 0, false); g.audio.foley('kick', x, y, 1.6);
}
// ci: índice de una celda de cristal; desde la red llega su número de celda en el mapa (gid)
function breakGlass(g, ci, fromNet, quiet) {
  const W = g.world; let gid = ci; if (!fromNet) { if (!(W.flag[ci] & F_GLASS)) return; gid = W.gid(ci); if (g.net) { if (!g.net.isHost) return; g.net.send({ t: 'glass', ci: gid }); } }
  if (g.brokenGlass.has(gid)) return; g.brokenGlass.add(gid); if (g.stream) { const cx = gid % W.gw, cy = Math.floor(gid / W.gw), k = (cy >> 9) * W.C + (cx >> 9), L = g.stream.glass.get(k); L ? L.push(gid) : g.stream.glass.set(k, [gid]); }
  const r = shatter(g, gid); if (!r || quiet) return; const [bx0, by0, bx1, by1] = r; g.fx.glassBreak(bx0, by0, bx1, by1);
  g.audio.foley('glass_break', (bx0 + bx1) / 2, (by0 + by1) / 2, 1.2); g.noise((bx0 + bx1) / 2, (by0 + by1) / 2, 28, 'glass', null);
}

// ---------------------------------------------------------------- bajas y final
// el final se anuncia con el evento 'over' (ganada, motivo): quién lo muestra no es cosa de la simulación
function over(g, delay, win, why) { if (g.overT || (g.zeus && g.zeus.noEnd)) return; g.overT = true; g.later(delay, () => g.events.emit('over', win, why)); }
const fallen = (g, why) => { if ((g.zeus && g.zeus.noEnd) || g.lib || (g.warView && g.warView.lib)) return; if (g.front && g.front.ops) { g.overT = true; if (g.front.ops.relieve()) return; g.later(3.2, () => g.front.ops.end('caidos')); } else if (g.mission) { g.overT = true; g.later(3.2, () => g.mission.end('caidos')); } else over(g, 3.2, false, why); };
export function checkEnd(g) { if (g.net && g.net.isHost && !g.overT && g.humans.every((h) => !h.alive || h.gone || (h.k9 && (g.humans.some((o) => !o.k9) || !g.squad.some((m) => m.a.alive))))) fallen(g, 'Han caído todos los operadores.'); }
// cae un jugador: los que iban con él se quedan donde estaban, a cubierto, hasta que alguien los llame. Si hay otro jugador cerca, siguen con él
function stay(g, a) {
  const L = g.ai.filter((m) => m.friendly && m.command && m.a.alive && m.order && ['follow', 'regroup', 'convoy', 'mount'].includes(m.order.type) && (m.canine ? dist(m.a.x, m.a.y, a.x, a.y) < 60 : (g.lead && g.lead.a && g.lead.a !== m.a ? g.lead.a : m.leaderA || g.humans[0]) === a)); if (!L.length) return; const near1 = g.humans.filter((h) => h !== a && h.alive && !h.gone && !h.downed && !h.k9 && dist(h.x, h.y, a.x, a.y) < 90).sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y))[0]; if (near1) { for (const m of L) m.leaderA = near1; return; }
  const N = L.filter((m) => !m.a.veh), cx = N.reduce((s, m) => s + m.a.x, 0) / (N.length || 1), cy = N.reduce((s, m) => s + m.a.y, 0) / (N.length || 1); L.forEach((m, k) => { const far = !N.length || m.a.veh || dist(m.a.x, m.a.y, cx, cy) > 45; m.leaderA = a; if (m.canine || m.freed || far) m.order = { type: 'hold', far: 1, x: m.a.x, y: m.a.y, dir: m.a.aim }; else m.command('defend', cx, cy, null, { k, n: N.length }); m.path = null; m.waitFor = a.id; });
  const s = L.find((m) => !m.canine && !m.pris && g.squad.includes(m)); if (s) g.later(2.6, () => s.a.alive && !s.a.downed && s.callout('Nos quedamos aquí. Avisa cuando quieras que vayamos.', 'wait_here'));
}
// ha caído sin un ruido (takedown.js): solo se entera quien lo esté mirando
function hushed(g, a) { for (const h of g.hostiles) { const o = h.a; if (!o.alive || o === a || o.downed || o.asleep || dist(o.x, o.y, a.x, a.y) > (g.night ? 9 : 32) || Math.abs(angDiff(Math.atan2(a.y - o.y, a.x - o.x), o.aim)) > 1.1 || !g.world.los(o.x, o.y, 1.5, a.x, a.y, 0.9)) continue; if (h.state === 'idle' || h.state === 'patrol' || h.state === 'suspicious') { h.set('alert'); h.alertGoal = { x: a.x, y: a.y }; h.voiceT = 0; h.say('man_down', 1); } } }
function onDeath(g, a, killer) {
  if (a.team === 2) { g.civil.onDeath(a, killer); return; }
  const Z = g.zeus, me = Z && Z.body ? Z.body.a : g.player.a; // con Zeus dentro de otro soldado, el operador sigue siendo el de siempre
  if (a.human) stay(g, a); g.loot.body(a); // su equipo queda disponible para registrarlo: una sola vez y para todos
  const alive = g.squad.filter((q) => q.a.alive), name = a.human && g.net ? g.net.nameOf(a) : '';
  if (a === me) { a.deathT = g.time; if (!g.net) { if (!g.overT) fallen(g); return; } g.hud?.toast('Has caído. Sigues la operación con tus compañeros.'); checkEnd(g); return; }
  if (a.human) { g.hud?.toast(`${name} ha caído`); if (alive.length) alive[0].callout(`¡${name} ha caído!`, 'man_down'); checkEnd(g); return; }
  if (a.team === 0) { const m = g.squad.find((q) => q.a === a); if (m && alive.length) alive[0].callout(`¡${m.name} ha caído!`, 'man_down'); if (killer && killer.team === 1) { const k = g.hostiles.find((h) => h.a === killer); if (k) g.later(srnd(0.6, 1.4), () => k.say('taunt', 0.7)); } else if (m) g.hud?.toast(`${m.name} ha caído`); return; }
  if (killer === g.player.a) g.player.kills++; if (killer && killer.team === 0 && !(a.ai && a.ai.man)) killer.kc = (killer.kc || 0) + 1; // las de la guerra las cuenta war/front.js
  // grito de muerte (no en impactos a la cabeza), compañero caído y confirmación de baja del equipo
  if (a.hush) { hushed(g, a); return; }
  if (!(a.lastHit && a.lastHit.part === 'head') && S.next() < 0.75) g.audio?.speak('qaliri', 'death', a.x, a.y, a.id % 8);
  mateDown(g, a); { const by = g.hostiles.filter((h) => h.a.alive && h.a !== a && !h.a.downed && dist(h.a.x, h.a.y, a.x, a.y) < 18 && g.world.los(h.a.x, h.a.y, 1.5, a.x, a.y, 0.6)); const w = by[(S.next() * by.length) | 0]; if (w) g.later(srnd(0.4, 1.2), () => { if (w.a.alive) { w.voiceT = 0; w.say('man_down', 0.75); } }); }
  { const sm = g.squad.find((q) => q.a === killer); if (sm && S.next() < 0.55) { const txt = ['¡Abatido!', 'Uno menos.', 'Lo tengo.'][(S.next() * 3) | 0]; g.later(srnd(0.5, 1.2), () => sm.a.alive && sm.callout(txt, 'target_down')); } }
  for (const ai of g.hostiles) if (ai.a.alive && dist(ai.a.x, ai.a.y, a.x, a.y) < 22) { ai.morale -= 0.18; if (ai.state === 'idle' || ai.state === 'patrol') { ai.set('alert'); ai.alertGoal = { x: a.x, y: a.y }; } }
  if (!g.front && !g.lib && !g.mission && g.hostiles.every((x) => !x.a.alive) && !(g.stream && g.stream.left())) over(g, 2.6, true);
}
// en un invitado solo se anotan las bajas propias y el aviso de compañero caído
function onDeathClient(g, a, killer) {
  const me = g.player.a; if (a === me) { a.deathT = g.time; g.hud?.toast('Has caído. Sigues la operación con tus compañeros.'); return; }
  if (a.team === 1 && killer === me) g.player.kills++;
  if (a.human) g.hud?.toast(`${g.net.nameOf(a)} ha caído`);
}

// ---------------------------------------------------------------- órdenes al equipo IA (en el anfitrión)
const ORDER_ACK = { defend: 'Defendemos esa posición.', mount: 'Subimos.', dismount: 'Abajo. Cubrimos alrededor.', drive: 'En marcha.', convoy: 'Vamos detrás de ti.', route: 'Seguimos la ruta.', patrol: 'Empezamos la patrulla.', clear: 'Entramos a limpiarlo.', at: 'Voy a por él con el AT4.', follow: '¡Recibido, te seguimos!', hold: 'Mantenemos posición.', move: 'Moviendo a la posición.', suppress: '¡Fuego de supresión!', mortar: 'Voy al mortero.', gun: 'Voy a la ametralladora.', regroup: '¡Reagrupando contigo!' };
const ACK_VOICE = { clear: 'move', mount: 'move', drive: 'move', route: 'move', patrol: 'move', dismount: 'hold', defend: 'hold', convoy: 'follow' };
// ¿puede usarlo el equipo? Entero, sin gente de otros dentro y, si hace falta, sin un jugador al volante
export function carOK(g, v, drive) { return !!v && !v.dead && !v.over && !v.away && v.fire <= 0.2 && !v.def.test && !v.seats.some((a) => a && a.alive && !a.human && !g.squad.some((m) => m.a === a)) && !(drive && v.driver && v.driver.alive && v.driver.human); }
// vehículo para una orden que no dice cuál: donde ya va la mayoría; si no, el útil más cercano al punto o al grupo
export function carFor(g, sq, x, y, drive) { const n = new Map(); for (const m of sq) if (m.a.veh) n.set(m.a.veh, (n.get(m.a.veh) || 0) + 1); const U = [...n].filter(([v]) => carOK(g, v, drive)).sort((a, b) => b[1] - a[1] || a[0].id - b[0].id); if (U.length) return U[0][0]; let b = null, bd = 130; for (const v of g.vehicles.list) { if (v.asleep || !carOK(g, v, drive) || v.hp.engine <= 0.12 || !v.def.seats.some((s, i) => g.vehicles.empty(v, i))) continue; const d = dist(v.x, v.y, x, y); if (d < bd) { bd = d; b = v; } } return b; }
// ¿se le puede mandar a alguien a esa arma? Sin nadie detrás, cargada en el mapa y, si es de un vehículo, en uno que podamos usar
export const gunFree = (g, M) => !M.off && !(M.user && M.user.alive) && (M.v ? !M.v.asleep && carOK(g, M.v) && !M.v.def.test : true);
// ametralladoras libres para la orden: la señalada (here) y las dos más cercanas a quien manda (near)
export function gunsFor(g, x, y, car, sq) { const P = g.player.a, L = sq.some((m) => !m.a.downed) ? g.emplacements.filter((M) => gunFree(g, M)).map((M) => ({ M, d: dist(M.x, M.y, P.x, P.y), at: M.v ? M.v === car : dist(M.x, M.y, x, y) < 2.4 })) : []; return { here: L.filter((q) => q.at), near: L.filter((q) => !q.at && q.d < 90).sort((a, b) => a.d - b.d).slice(0, 2) }; }
// o: { who: ids de quienes la reciben (todos si falta), v: id del vehículo }
export function issueOrder(g, type, wx, wy, by, o = {}) {
  if (type === 'ammo') { if (by) requestAmmo(g, by, o.v ? g.actors.find((a) => a.id === o.v) : by); return; } // pedir munición puede cualquiera
  if (by && by.human && ((g.lead && !g.lead.can(by)) || by.k9)) return; // el mando lo tiene otro, o es el perro
  // destruir un vehículo: solo quien lleve tubos; los demás siguen con lo suyo
  if (type === 'at') { const v = g.vehicles.get(o.v), L = g.squad.filter((m) => m.a.alive && !m.a.downed && (!o.who || o.who.includes(m.a.id))), m = L.filter((q) => q.a.tubes > 0).sort((p, q) => (v ? dist(p.a.x, p.a.y, v.x, v.y) - dist(q.a.x, q.a.y, v.x, v.y) : 0))[0], q = m || L[0]; if (q) { if (m && v && !v.dead) { m.atV = v.id; m.atT = g.time + 75; } g.later(0.75, () => q.a.alive && q.callout(m ? (v && !v.dead ? ORDER_ACK.at : 'Ya está destruido.') : 'Nadie lleva un AT4.', m ? 'ack_move' : undefined)); } return; }
  // servir un mortero: uno solo, el más cercano de los que reciben la orden; los demás siguen con lo suyo
  if (type === 'mortar') { const M = g.fires.get(o.v), L = g.squad.filter((m) => m.a.alive && !m.a.downed && (!o.who || o.who.includes(m.a.id))), m = M && !M.dead && L.sort((p, q) => dist(p.a.x, p.a.y, M.x, M.y) - dist(q.a.x, q.a.y, M.x, M.y))[0]; if (m) { m.command('mortar', M.x, M.y, by, { id: M.id }); g.later(0.75, () => m.a.alive && m.callout(ORDER_ACK.mortar, 'ack_move')); } return; }
  // ponerse a una ametralladora, en trípode o de un vehículo: también uno solo. Se prefiere a quien no esté ya sirviendo otra
  if (type === 'gun') {
    const M = g.emp(o.v), can = M && gunFree(g, M), L = g.squad.filter((m) => m.a.alive && !m.a.downed && (!o.who || o.who.includes(m.a.id))), cost = (m) => (M.v && m.a.veh === M.v ? 0 : dist(m.a.x, m.a.y, M.x, M.y)) + (m.a.mount || m.a.mort ? 60 : 0) + (m.role === 'medic' ? 15 : 0), m = can && L.sort((p, q) => cost(p) - cost(q))[0];
    if (m) { m.command('gun', M.x, M.y, by, { id: M.id }); g.later(0.75, () => m.a.alive && m.callout(ORDER_ACK.gun, 'ack_move')); } else if (L[0]) g.later(0.75, () => L[0].a.alive && L[0].callout('Esa arma no está libre.')); return;
  }
  const sq = g.squad.filter((m) => m.a.alive && (!o.who || o.who.includes(m.a.id))); if (!sq.length || !(type === 'roe' || ORDER_ACK[type])) return; const lead = sq.find((m) => !m.a.downed) || sq[0];
  const say = (txt, sit) => { g.later(0.75, () => lead.a.alive && lead.callout(txt, sit)); };
  if (type === 'mount' || type === 'drive' || type === 'convoy' || type === 'route' || type === 'patrol') {
    const path = type === 'route' || type === 'patrol', rt = path && g.tac && g.tac.rt; if (path && (!rt || rt.length < 2)) return say('No tenemos ninguna ruta en el mapa.');
    const aboard = sq.some((m) => m.a.veh || (m.order && m.order.v)), P = sq.find((m) => !m.a.downed) || sq[0], v = path && !o.v && !aboard ? null : o.v ? g.vehicles.get(o.v) : carFor(g, sq, type === 'mount' && wx !== undefined ? wx : P.a.x, type === 'mount' && wy !== undefined ? wy : P.a.y, type !== 'mount');
    if (!(path && !v && !aboard)) { if (v && type !== 'mount' && v.driver && v.driver.alive && v.driver.human) return say('Conduces tú.'); if (!carOK(g, v, type !== 'mount')) return say('No hay ningún vehículo cerca que podamos usar.'); }
    const pts = path ? rt.map((p) => p.slice()) : undefined, loop = type === 'patrol' ? 1 : 0; for (const m of sq) m.command(path ? (v ? 'drive' : 'route') : type, wx, wy, by, { v: v && v.id, pts, loop }); return say(ORDER_ACK[type], 'ack_' + ACK_VOICE[type]);
  }
  // «seguidme» a quien está lejos y a bordo: viene con el vehículo, y al llegar se baja
  const back = (m) => (type === 'follow' || type === 'regroup') && m.a.veh && by && by.veh !== m.a.veh && dist(m.a.x, m.a.y, by.x, by.y) > 60 && carOK(g, m.a.veh, true) && m.a.veh.hp.engine > 0.12;
  sq.forEach((m, k) => back(m) ? m.command('convoy', wx, wy, by, { v: m.a.veh.id, back: 1 }) : m.command(type, wx, wy, by, { k, n: sq.length }));
  if (type === 'roe') say(sq[0].roe === 'free' ? 'Fuego libre.' : 'Alto el fuego, solo si nos disparan.', sq[0].roe === 'free' ? 'roe_free' : 'roe_hold'); else say(ORDER_ACK[type] || '', 'ack_' + (ACK_VOICE[type] || type));
}
// hasta dónde ve alguien (m). En el territorio, campo abierto, bastante más que entre casas; desde un vehículo, más alto; y tras su ametralladora, más
export { sight };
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
  let l = 0; if (g.night) for (const L of g.lights) { const d = dist(L.x, L.y, a.x, a.y); if (d < L.r) l += (1 - d / L.r) ** 2 * L.int * 0.8; } if (g.night && g.vehicles.list.length) l += g.vehicles.beam(a); a.lampLight = l;
}
function perceive(g, dt) {
  // hostiles a la vista desde los ojos de quien mira (tu operador, o el compañero al que observas si has caído)
  const V = g.viewer && !g.viewer.gone ? g.viewer : g.player.a, W = g.world; g.visT = (g.visT || 0) - dt;
  const up9 = g.visT <= 0 && g.floors && g.floors.lift(V); if (g.visT <= 0) { g.visT = 0.05; g.visN = (g.visN | 0) + 1; for (const h of hidden(g)) { const a = h.a; if (a.asleep || (!a._vis && (a.id + g.visN) & 1 && Math.abs(a.x - V.x) + Math.abs(a.y - V.y) > 24)) continue; a._vis = g.floors && V.alive && !g.floors.sees(V, a) ? false : V.alive && V.team === 1 ? a.team === 1 || g.seeAll : V.alive && dist(a.x, a.y, V.x, V.y) < sight(g, V) && (W.los(V.lx, V.ly, V.eyeZ, a.lx, a.ly, a.height - 0.15) || W.los(V.lx, V.ly, V.eyeZ, a.x, a.y, Math.max(0.3, a.torsoZ))); if (a._vis && !a.alive) a._seenDead = true; } }
  if (up9) g.floors.drop(); if (g.vehicles.list.length && g.visT === 0.05) for (const v of g.vehicles.list) { if (v.asleep) { v._vis = false; continue; } const d = dist(v.x, v.y, V.x, V.y); v._vis = d < Math.max(90, sight(g, V) + 14) && (d < 5 || [[0, 0], [v.def.L * 0.42, 0], [-v.def.L * 0.42, 0]].some(([a, b]) => { const [x, y] = v.toWorld(a, b); return W.los(V.lx, V.ly, V.eyeZ, x, y, v.def.H + 0.05); })); }
  if (V.team === 1 && g.visT === 0.05) for (const a of g.actors) if (a.team === 0) a._visM = dist(a.x, a.y, V.x, V.y) < sight(g, V) && W.los(V.lx, V.ly, V.eyeZ, a.x, a.y, Math.max(0.3, a.height - 0.15));
  g.lightT = (g.lightT || 0) - dt; if (g.lightT <= 0) { g.lightT = 0.22; const me = g.player.a; light(g, me, 1.2); for (const a of g.actors) if (a !== me && S.next() < 0.3) light(g, a, 1.0); for (const a of g.actors) if (a.team === 0) a.beamL = g.night && a.alive ? beamOn(g, a) : 0; }
  const client = g.net && !g.net.isHost; if (!client) for (const h of g.hostiles) h.a._torchOn = h.a.alive && h.a.torch && (h.a.watch ? g.night : h.state !== 'idle' && h.state !== 'patrol'); else for (const h of g.hostiles) if (!h.a.alive) h.a._torchOn = false;
}

// ---------------------------------------------------------------- un paso (1/60 s)
// inp: mandos del operador, ya en coordenadas del mundo (wx, wy). g.onInput(): órdenes de la interfaz, tras mover al jugador
// a quien nadie ve y está lejos de todos los jugadores se le hace pensar y moverse la mitad o un tercio de las veces, con pasos más largos. Si el ordenador va
// ahogado (g.load, lo pone main.js), también a los demás, a turnos: en un fotograma caben entonces dos o tres pasos y no se nota
// por una escalera de operación, cada uno piensa viendo a los de medio piso más arriba o más abajo donde están (sim/floors.js)
const mind = (g, ai, dt) => { const F = g.floors; if (F && F.lift(ai.a)) { ai.update(dt); F.drop(); } else ai.update(dt); };
function minds(g, dt) {
  if (!g.stream && !g.load) { for (const ai of g.ai) if (!ai.a.ride) mind(g, ai, dt); return; }
  const H = g.humans.filter((h) => h.alive && !h.gone), L = g.load | 0, eye = g.zeus && g.zeus.eye; for (const ai of g.ai) {
    const a = ai.a; if (a.ride) continue; if ((ai.lkT = (ai.lkT ?? (a.id % 16) / 32) - dt) <= 0) { ai.lkT = 0.5; let d = 1e9; for (const h of H) d = Math.min(d, Math.abs(h.x - a.x) + Math.abs(h.y - a.y) - (h.remote ? 25 : 0)); if (eye) d = Math.min(d, Math.abs(eye.x - a.x) + Math.abs(eye.y - a.y)); ai.lk = !g.stream || a.human || (a.veh && a.seat === 0) || a.act || d < 70 || a._vis ? 1 : d < 130 ? 2 : 3; }
    const k = a.veh && a.seat === 0 ? 1 : Math.max(ai.lk || 1, 1 + L); if (k === 1) { mind(g, ai, ai.ldt ? dt + ai.ldt : dt); ai.ldt = 0; continue; }
    ai.ldt = (ai.ldt || 0) + dt; ai.ln = ((ai.ln ?? a.id) + 1) % k; if (ai.ln) { a.px = a.x; a.py = a.y; continue; } const t = Math.min(0.06, ai.ldt); ai.ldt = 0; mind(g, ai, t);
  }
}
export function stepWorld(g, dt, inp) {
  g.time += dt; resetPathBudget(); g.index?.rebuild(g.actors);
  if (g.stream) g.stream.update(dt); if (g.front) g.front.update(dt); if (g.lib) g.lib.update(dt); if (g.mission) g.mission.update(dt); if (g.clock) g.clock.update(dt);
  if (g.arr) { g.arr.inp = inp; g.arr.update(dt); } g.player.update(dt, inp); g.vehicles.update(dt);
  if (g.net) { g.net.update(dt); if (g.net.isHost) guests(g); g.index?.rebuild(g.actors); }
  g.onInput?.(); updateMark(g);
  minds(g, dt);
  for (const k in g.squads) g.squads[k].update(dt); g.fsq?.update(dt);
  for (let i = g.timers.length - 1; i >= 0; i--) if (g.time >= g.timers[i].t) { const T = g.timers[i]; g.timers.splice(i, 1); T.f(); }
  g.ballistics.update(dt); g.explosives.update(dt); g.humo.update(dt); g.fires.update(dt); g.sky.update(dt); g.mines.update(dt); g.allies.update(dt); g.lead.update(dt); g.civil.update(dt); g.cargo.update(dt); g.drag.update(dt); g.zeus.update(dt); g.storm.update(dt); for (const m of g.field) m.update(dt); g.trips.update(); g.knock.update(dt); g.doors.update(dt); g.flashT = Math.max(0, (g.flashT || 0) - dt);
  for (const M of g.emplacements) if (!M.off) M.update(dt);
  for (const a of g.actors) { a.litT = Math.max(0, a.litT - dt); a.hitDirT = Math.max(0, a.hitDirT - dt); }
  perceive(g, dt);
}
