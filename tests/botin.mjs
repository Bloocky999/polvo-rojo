// Inventario, botín y munición: nada se duplica ni se pierde.
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { packItem, unpackItem, mkItem, buildLoadout, supply, spareAmmo, lootOf, ROLES } from '../js/sim/items.js';
export default function () {
  const R = informe('Botín y munición');
  { let mal = 0, n = 0; for (const r of Object.keys(ROLES)) { const I = buildLoadout(r); for (const it of [...I.all(), ...Object.values(I.slots).filter(Boolean)]) { n++; const p = JSON.stringify(packItem(it)); if (JSON.stringify(packItem(unpackItem(JSON.parse(p)))) !== p) mal++; } } R.si(mal === 0, 'enviar y recibir un objeto lo deja igual (todos los equipos, con lo que llevan dentro)', n + ' objetos'); }
  { const g = partida({ seed: 4242 }), h = g.hostiles[0].a; h.die(0, null); const a = g.loot.body(h), L = a.grid.items.map((i) => i.id + i.count).join(), b = g.loot.body(h); R.si(a === b && a.grid.items.length > 0, 'el contenido de un cuerpo se genera una vez', a.grid.items.length + ' objetos'); const g2 = partida({ seed: 4242 }), h2 = g2.hostiles[0].a; h2.die(0, null); R.igual(g2.loot.body(h2).grid.items.map((i) => i.id + i.count).join(), L, 'y con la misma semilla lleva lo mismo'); }
  { const g = partida({ seed: 4242, role: 'ammo' }), a = g.player.a, m = g.squad[0].a, es = (i) => i.def.magType === 'm249_200' || i.def.magType === 'stanag30'; m.setInventory(buildLoadout('rifle')); for (const it of m.inv.all()) if (es(it)) it.parent.remove(it); m.syncMags(); const t0 = a.inv.all().filter(es).length, n = supply(g, a, m); R.si(spareAmmo(m) === n && n > 0 && a.inv.all().filter(es).length === t0 - n, 'el municionero pasa munición: lo que sale es lo que llega', n + ' cargadores'); }
  { const g = partida({ seed: 4242 }), a = g.player.a, tot = () => a.inv.all().length + g.loot.list.reduce((s, b) => s + b.grid.items.length, 0), n0 = tot(); for (let k = 0; k < 6; k++) { const it = a.inv.all()[0]; it.parent.remove(it); g.loot.drop(a.x + k, a.y, it); } R.si(tot() === n0 && g.loot.list.length >= 2, 'tirar al suelo: no se pierde nada y los cercanos se juntan', g.loot.list.length + ' montones'); const b = g.loot.near(a), it = b.grid.items[0]; b.grid.remove(it); a.inv.add(it); g.loot.commit(b); R.igual(tot(), n0, 'recoger: tampoco se duplica'); }
  // cerraduras en solitario
  { const g = partida({ seed: 4242 }), a = g.player.a, d = g.doors.list.find((q) => q.locked && !q.open), n = g.doors.lockLeft(d); g.doors.toggle(d, a, false); const abre = d.open; for (let k = 0; k < n; k++) { a.act = null; g.doors.toggle(d, a, true); if (k < n - 1 && d.open) break; } R.igual([abre, d.open, d.locked], [false, true, false], `puerta cerrada con llave: no se abre con la mano y cede a las ${n} patadas`); }
  return R.fin();
}
