// Lo que se nota al disparar: cada arma tira de una manera, y a quien le dan pierde el paso y el disparo. Y las calles de un barrio, de tierra.
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { WEAPONS, pullOf } from '../js/sim/weapons.js';
import { World } from '../js/world/grid.js';
import { GM } from '../js/world/materials.js';
export default async function () {
  const R = informe('disparo'), raf = (id) => { let v = 0, r = 0; const w = WEAPONS[id]; for (let n = 0; n < 12; n++) { v += pullOf(w, n, 0.5) * w.kick * 30; for (let k = 0; k < 6; k++) { v -= r * 38 / 60; v *= Math.exp(-11 / 60); r += v / 60; } } return r * 180 / Math.PI; }, a = raf('m4'), b = raf('akm');
  R.si(a > 0 && b > a * 2 && b < 8, 'en ráfaga el AKM se va bastante más que el M4', `${a.toFixed(2)}° y ${b.toFixed(2)}°`);
  R.si(new Set(['m4', 'akm', 'pkm', 'mk14', 'svd', 'm1014', 'g19'].map((k) => WEAPONS[k].cam)).size >= 6, 'cada arma empuja la vista a su manera');
  const g = partida({ map: 'proc' }); pasos(g, 10); const h = g.hostiles.find((q) => q.a.alive && !q.a.mount && !q.a.veh); h.a.health.hit = () => ({ pen: true, prot: '', dmg: 1 }); const v0 = h.a.vx; h.a.takeHit('thorax', 1, 1500, 1, 0, g.player.a); const no = !h.a.canFire(); const vx = h.a.vx - v0; pasos(g, 50); R.si(no && vx > 0.4, 'un impacto lo descoloca y no puede disparar durante medio segundo', vx.toFixed(2)); R.si(!(h.a.stagT > g.time), 'y luego se recupera');
  const p = g.player.a, x0 = p.vx; p.takeHit('thorax', 0.01, 1, 1, 0, null); R.si(p.vx === x0 && !(p.stagT > g.time), 'al jugador no se le quita el arma de las manos');
  const W = g.world; let as = 0, cal = 0; for (let i = 0; i < W.n; i++) { if (W.gmat[i] === GM.ASPHALT) as++; if (W.gmat[i] === GM.DIRT && W.gvar[i] >= 8 && W.gvar[i] < 72) cal++; } R.si(!as && cal > 20000, 'las calles del barrio son de tierra, sin asfalto', `${cal} celdas`); R.si(!g.D || !g.D.marks || !g.D.marks.some((m) => /dash|zebra|line|stop/.test(m.type)), 'y sin pintura en el suelo');
  return R.fin();
}
