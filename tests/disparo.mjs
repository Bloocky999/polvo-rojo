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
  // ---- explosivos y cristales: ventanas a una habitación, con cinco metros despejados por fuera
  const libre = (cx, cy, nx, ny) => { let ok = true; for (const z of [0.9, 1.5, 1.8]) W.trace(cx + nx * 17, cy + ny * 17, cx + nx * 0.3, cy + ny * 0.3, (i) => { if (i < 0 || W.solidAt(i, z)) ok = false; return !ok; }); return ok; };
  const V = [], seen = new Set(), wa = (x, y) => { const i = W.idx(x, y); return i >= 0 ? i : 0; }; for (let i = 0; i < W.n; i++) { if (!(W.flag[i] & 1) || !(W.flag[i] & 2) || seen.has(i)) continue; const q = [i], c = []; seen.add(i); while (q.length) { const k = q.pop(); c.push(k); for (const j of [k - 1, k + 1, k - W.gw, k + W.gw]) if (W.flag[j] & 1 && !seen.has(j)) { seen.add(j); q.push(j); } }
    const cx = c.reduce((s, k) => s + (W.cellX(k) + 0.5) / 8, 0) / c.length, cy = c.reduce((s, k) => s + (W.cellY(k) + 0.5) / 8, 0) / c.length; for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!W.indoor(cx + nx, cy + ny) && W.indoor(cx - nx * 0.8, cy - ny * 0.8) && libre(cx, cy, nx, ny) && !W.solidAt(wa(cx - nx * 0.8, cy - ny * 0.8), 1.5)) { V.push({ i, cx, cy, nx, ny }); break; } }
  const roto = (v) => !(W.flag[v.i] & 2), X = g.explosives, lanza = (v, f) => { let at = null; const e0 = X.explode.bind(X); X.explode = (x, y, ...r) => { at = [x, y]; return e0(x, y, ...r); }; p.x = p.px = v.cx + v.nx * 17; p.y = p.py = v.cy + v.ny * 17; p.god = 1; f(v); for (let k = 0; k < 120 && !at; k++) X.update(1 / 60); X.explode = e0; return at; };
  const dentro = (v, q) => !!q && (q[0] - v.cx) * v.nx + (q[1] - v.cy) * v.ny < 0; let n1 = 0, d1 = 0, n2 = 0, d2 = 0, n3 = 0; const U = V.slice(0, 30);
  for (const v of U.slice(0, 10)) { const q = lanza(v, () => X.add({ kind: 'gl', x: p.x, y: p.y, z: 1.5, vx: -v.nx * 76, vy: -v.ny * 76, vz: 1.1, owner: p, flown: 0 })); if (roto(v)) n1++; if (dentro(v, q)) d1++; }
  for (const v of U.slice(10, 20)) { const q = lanza(v, () => X.rocket(p, Math.atan2(-v.ny, -v.nx), 17, 1.5, 1.5, 'pg7v')); if (roto(v)) n2++; if (dentro(v, q)) d2++; }
  for (const v of U.slice(20, 30)) { X.explode(v.cx + v.nx * 0.28 + v.ny * 1.4, v.cy + v.ny * 0.28 + v.nx * 1.4, 0.4, p, 'gl'); if (roto(v)) n3++; }
  R.si(U.length === 30 && n1 === 10 && d1 >= 9, 'una granada de 40 mm rompe la ventana en la que da y estalla dentro', `${n1} rotas, ${d1} dentro, de 10`); R.si(n2 === 10 && d2 >= 9, 'un cohete, igual', `${n2} rotas, ${d2} dentro, de 10`); R.si(n3 === 10, 'y pegada al muro, revienta la de al lado', `${n3} de 10`);
  return R.fin();
}
