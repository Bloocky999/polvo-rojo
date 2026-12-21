// genera varias semillas y comprueba reglas del generador
import { World } from '../uc2/js/world/grid.js';
import { buildProcedural } from '../uc2/js/world/procgen.js';
import { buildDistrict } from '../uc2/js/world/district.js';
import { fbm } from '../uc2/js/core/util.js';
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const seeds = process.argv[2] ? process.argv[2].split(',').map(Number) : Array.from({ length: 30 }, (_, i) => 1000 + i * 7919);
{ const W = new World(200, 128); const D = buildDistrict(W); console.log('bravo', 'props', D.props.length, 'spawns', D.spawns.length, 'lights', D.lights.length, 'bld', W.bld.length, 'doors', D.doors.length); }
for (const seed of seeds) {
  const t0 = Date.now(); const W = new World(200, 128); let D;
  try { D = buildProcedural(W, seed); } catch (e) { console.log(seed, 'ERROR', e.stack.split('\n').slice(0, 3).join(' | ')); continue; }
  const t1 = Date.now();
  W.computeBlock(); W.buildNav();
  // muebles contra zonas de puertas/ventanas
  let overlap = 0, notok = 0; for (const r of D.dbg.rooms) { if (!r.ok) notok++; for (const f of r.furn) for (const k of r.keep) if (hit(f, k)) overlap++; }
  // alcanzabilidad: desde el inicio, inundación por la navegación tratando puertas como pasables
  const nw = W.nw, nh = W.nh, seen = new Uint8Array(nw * nh); const s = W.nearestNav(D.start.x, D.start.y, 8); const q = [s]; seen[s] = 1;
  while (q.length) { const c = q.pop(), x = c % nw, y = (c / nw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= nw || Y >= nh) continue; const k = Y * nw + X; if (!seen[k] && W.nav[k]) { seen[k] = 1; q.push(k); } } }
  const reach = (x, y) => { const n = W.nearestNav(x, y, 6); return n >= 0 && seen[n]; };
  const badRooms = []; for (const pl of D.plans) for (const rm of pl.rooms) { if (!rm.free) continue; let any = 0, ok = 0; for (let y = rm.r[1] + 0.25; y < rm.r[3] - 0.2; y += 0.25) for (let x = rm.r[0] + 0.25; x < rm.r[2] - 0.2; x += 0.25) { const n = W.navCell(x, y); if (W.nav[n]) { any++; if (seen[n]) ok++; } } if (!any || !ok) badRooms.push((any ? '' : 'LLENA ') + rm.type + '@' + rm.r.map((v) => v.toFixed(1)).join(',')); } const unreachRooms = badRooms.length; if (badRooms.length) console.log(seed, 'sin acceso:', badRooms.slice(0, 6).join(' '));
  const unreachDoors = D.doors.filter((d) => !reach(d.cx ?? (d.rect[0] + d.rect[2]) / 2 + (d.o === 'h' ? 0 : 0.7), (d.rect[1] + d.rect[3]) / 2 + (d.o === 'h' ? 0.7 : 0)) && !reach((d.rect[0] + d.rect[2]) / 2 - (d.o === 'h' ? 0 : 0.7), (d.rect[1] + d.rect[3]) / 2 - (d.o === 'h' ? 0.7 : 0))).length;
  const unreachSp = D.spawns.filter((sp) => sp.mount === undefined && !(W.nearestNav(sp.x, sp.y, 8) >= 0 && seen[W.nearestNav(sp.x, sp.y, 8)])).length;
  const cells = {}; for (const sp of D.spawns) cells[sp.sq] = (cells[sp.sq] || 0) + 1;
  const th = {}; for (const b of D.blocks) th[b.theme] = (th[b.theme] || 0) + 1;
  console.log(JSON.stringify({ rep: D.repaired, furn: D.dbg.rooms.reduce((s, r) => s + r.furn.length, 0), seed, name: D.name, ms: t1 - t0, props: D.props.length, doors: D.doors.length, rooms: D.dbg.rooms.length, bld: W.bld.length, lights: D.lights.length, spawns: D.spawns.length, cells: Object.keys(cells).length, emp: D.emplacements.length, overlap, notok, unreachRooms, unreachDoors, unreachSp, th }));
}
