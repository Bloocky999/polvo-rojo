// Puesta al día completa del mundo. Los cambios viajan como sucesos sueltos (puerta, cristal, objeto roto, baja, botín);
// si alguno se pierde o dos se cruzan, el resumen que el anfitrión manda cada segundo no coincide con el del invitado y
// este pide el estado entero, que se aplica tantas veces como haga falta sin repetir efectos.
const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const mix = (n) => { n = Math.imul(n ^ (n >>> 15), 2246822507); return (n ^ (n >>> 13)) >>> 0; };
const sum = (it, f) => { let h = 0; for (const q of it) h = (h + mix(f(q))) >>> 0; return h; };
const doorKey = (d) => (d.open ? 'a' : d.locked ? 'l' + (d.lockHP ?? '') : 'c');
// en el territorio solo cuentan las puertas que alguien ha tocado: el resto sale igual de la semilla en todas las máquinas
const doors = (g) => (g.stream ? sum(g.doors.log, ([i, s]) => h32(i + ':' + s[0] + s[1] + (s[1] ? s[2] : ''))) : h32(g.doors.list.map(doorKey).join()));
const state = (d) => [d.open ? 1 : 0, d.locked ? 1 : 0, d.lockHP ?? -1, d.swing];
const gone = (N) => { const L = []; for (const a of N.byId.values()) if (a.gone) L.push(a.id); return L; };
export function digest(g, N) {
  return { d: doors(g), g: (sum(g.brokenGlass, (c) => c) + sum(g.breaches, (b) => h32('b' + b.join()))) >>> 0, p: sum(g.brokenProps, (k) => k), a: sum(N.byId.values(), (a) => (a.gone ? a.id + 7e5 : a.alive ? a.id : a.id + 3e5)),
    v: sum(g.vehicles.list, (v) => h32(v.id + ':' + v.rev)), b: sum(g.loot.list.filter((b) => !b.tmp), (b) => h32(b.id + ':' + b.rev)) };
}
export const sameDigest = (p, q) => p.d === q.d && p.g === q.g && p.p === q.p && p.a === q.a && p.b === q.b && p.v === q.v;
// van todos los personajes: quien ya los tiene los salta, y así no falta nadie de los que aparecieron mientras el invitado cargaba
export function fullState(g, N, L) {
  return { t: 'state', doors: g.stream ? [...g.doors.log] : g.doors.list.map((d) => [d.idx, state(d)]),
    actors: [...N.byId.values()].filter((a) => !a.human && (a.team || (g.troops || []).some((t) => t.a === a) || a.captive) && !a.gone).map((a) => N.describe(a)), zeus: g.zeus ? g.zeus.state() : null, glass: [...g.brokenGlass], huecos: g.breaches, props: g.brokenProps.slice(), gone: gone(N), vehs: g.vehicles.list.map((v) => g.vehicles.state(v)),
    dead: [...N.byId.values()].filter((a) => !a.alive && !a.gone).map((a) => [a.id, +(a.fall ? a.fall.ang : a.aim).toFixed(2), a.health.cause || '', +a.x.toFixed(2), +a.y.toFixed(2)]), boxes: g.loot.list.map((b) => N.packBox(b, L)), mort: g.fires ? g.fires.state() : null, trip: g.trips ? g.trips.state() : null, knock: g.knock ? g.knock.state() : [], evac: g.evac.pack(), mines: g.mines ? g.mines.state() : [], clay: g.clays.pack(), gas: g.gas ? g.gas.pack() : undefined, masc: g.gas ? g.actors.filter((a) => a.mask).map((a) => a.id) : undefined, rec: g.allies ? g.allies.state() : [] };
}
export function applyState(g, N, m) {
  if (m.zeus) g.zeus.restore(m.zeus); { const V = new Set(m.vehs.map((v) => v.id)); for (const v of g.vehicles.list.slice()) if (!V.has(v.id)) g.zeus.apply({ k: 'vdel', id: v.id }); }
  for (const d of m.actors) N.spawn(d); for (const [i, s] of m.doors) g.doors.restore(i, s);
  for (const c of m.glass) if (!g.brokenGlass.has(c)) g.breakGlassCell(c, true, true);
  for (const b of m.huecos || []) g.breach(b[0], b[1], b[2], true, true);
  for (const k of m.props) g.breakProp(k, true);
  for (const id of m.gone) { const a = N.byId.get(id); if (a && !a.gone && a !== g.player.a) N.removeActor(a); }
  for (const [id, ang, cause, x, y] of m.dead) { const a = N.byId.get(id); if (!a || !a.alive || a === g.player.a) continue; a.x = a.px = x; a.y = a.py = y; a.health.cause = cause; a._netDie = true; a.die(ang, null); }
  if (g.gas) { g.gas.load(m.gas); for (const id of m.masc || []) { const a = N.byId.get(id); if (a && a !== g.player.a) a.mask = 1; } }
  for (const q of m.rec || []) g.allies.apply(q); if (m.mort) g.fires.apply(m.mort); if (m.trip) g.trips.apply(m.trip); if (m.knock && m.knock.length) g.knock.apply(m.knock, 1); if (m.evac !== undefined) g.evac.apply(m.evac); for (const q of m.mines || []) g.mines.apply(q); if (m.clay) g.clays.load(m.clay); for (const v of m.vehs) g.vehicles.apply(v); const ids = new Set(m.boxes.map((b) => b.id)); for (const b of g.loot.list) if (!b.tmp && !ids.has(b.id)) g.loot.remove(b); for (const b of m.boxes) g.loot.receive(b);
}
// Los mensajes JSON de PeerJS no pueden pasar de 16 300 bytes: los grandes van en trozos por el canal fiable y ordenado
export const PART = 12000;
let nPart = 0;
export function sendBig(L, m) {
  const s = JSON.stringify(m).replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); if (s.length <= PART) { L.send(m); return 1; }
  const id = ++nPart, n = Math.ceil(s.length / PART); for (let i = 0; i < n; i++) L.send({ t: 'part', id, i, n, s: s.slice(i * PART, (i + 1) * PART) }); return n;
}
// devuelve el mensaje entero cuando llega el último trozo
export function joinPart(store, m) { let P = store.get(m.id); if (!P) store.set(m.id, (P = [])); P[m.i] = m.s; if (P.filter((x) => x !== undefined).length < m.n) return null; store.delete(m.id); return JSON.parse(P.join('')); }
