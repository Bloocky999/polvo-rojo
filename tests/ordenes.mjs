// Órdenes al equipo sin que el jugador haga nada más: vehículos, puestos de defensa, patrullas, órdenes a una sola persona, volver
// con el jefe desde lejos, y las mismas órdenes pedidas por un invitado.
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { inmortal } from './andar.mjs';
import { red } from './enlace.mjs';
import { issueOrder } from '../js/sim/game.js';
import { TEAM, POOL, renamed, renamedUnit } from '../js/sim/names.js';
const D = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), f0 = (v) => v.toFixed(0);
export default function () {
  const R = informe('Órdenes al equipo');
  R.si(new Set(POOL).size === 28 && renamed('Vega') === TEAM[0] && renamed('Ana') === 'Ana' && renamedUnit('Convoy Dardo 2') === 'Convoy Dagger 2', 'nombres en inglés, y los guardados de antes se cambian');
  const g = partida({ map: 'terr', seed: 4242 }), a = g.player.a, x0 = a.x, y0 = a.y, sq = g.squad; for (const p of [a, ...sq.map((m) => m.a)]) inmortal(p); R.igual(sq.map((m) => m.name), TEAM, 'el equipo de una partida suelta');
  const quien = (n) => ({ who: [sq[n].a.id] }), v = g.vehicles.list.slice().sort((p, q) => D(p, a) - D(q, a))[0], calla = () => { for (const h of g.hostiles) h.update = () => {}; }; calla();
  // conducir lejos sin el jugador
  const K = g.terr.V.filter((q) => { const d = D(q, v); return d > 180 && d < 330 && !g.terr.siteAt(q.x, q.y); }).sort((p, q) => q.x - p.x)[0]; let dorm = 0; issueOrder(g, 'drive', K.x, K.y, a); for (let i = 0; i < 60; i++) { pasos(g, 60); calla(); dorm += sq.filter((m) => m.a.asleep).length; }
  R.si(sq.every((m) => m.a.veh === v && !m.a.asleep) && D(v, K) < 12 && !v.pilot && v.speed < 0.2 && !dorm && a.x === x0 && a.y === y0, '«conducid hasta ahí»: suben solos, uno conduce, llegan y esperan a bordo, con el jugador sin moverse', `a ${f0(D(v, a))} m del jugador y ${f0(D(v, K))} m del punto`);
  // bajar y defender
  issueOrder(g, 'dismount', 0, 0, a); pasos(g, 60 * 7); R.si(sq.every((m) => !m.a.veh && m.order.type === 'hold' && !m.a.asleep), '«bajad»: se quedan alrededor'); const P = { x: v.x + 16, y: v.y + 4 }; issueOrder(g, 'defend', P.x, P.y, a); pasos(g, 60 * 14); const dir = sq.map((m) => m.order.dir), sep = Math.min(...[[0, 1], [0, 2], [1, 2]].map(([i, j]) => Math.abs(Math.atan2(Math.sin(dir[i] - dir[j]), Math.cos(dir[i] - dir[j]))))); R.si(sq.every((m) => D(m.a, P) < 10 && (m.status === 'Defendiendo' || m.visible)) && sep > 1.9, '«defended»: cada uno en su puesto y mirando a un lado distinto', sq.map((m) => f0(D(m.a, P)) + ' m').join(', '));
  // solo a uno: patrulla a pie por la ruta del mapa
  g.tac = { mk: [], rt: [[P.x, P.y], [P.x + 26, P.y], [P.x + 26, P.y + 18]] }; const q0 = sq.slice(1).map((m) => [m.a.x, m.a.y]); let giros = 0, i0 = 0; issueOrder(g, 'patrol', 0, 0, a, quien(0)); for (let i = 0; i < 70; i++) { pasos(g, 60); calla(); const O = sq[0].order; if (O.i < i0) giros++; i0 = O.i; } R.si(sq[0].order.type === 'route' && giros >= 1 && sq.slice(1).every((m, i) => Math.hypot(m.a.x - q0[i][0], m.a.y - q0[i][1]) < 3 && m.order.type === 'hold'), 'una orden a uno solo: patrulla ida y vuelta, y los demás no se mueven', `${giros} media vuelta`);
  // ruta en vehículo y vuelta con el jefe
  g.tac.rt = [[v.x, v.y], [(v.x + x0) / 2, (v.y + y0) / 2 - 20]]; issueOrder(g, 'route', 0, 0, a, { v: v.id }); pasos(g, 60 * 60); const e = g.tac.rt[1]; R.si(sq.every((m) => m.a.veh === v) && Math.hypot(v.x - e[0], v.y - e[1]) < 25 && !v.pilot, 'la ruta trazada en el mapa se recorre en vehículo', `${f0(Math.hypot(v.x - e[0], v.y - e[1]))} m del final`);
  issueOrder(g, 'follow', 0, 0, a); pasos(g, 60 * 45); R.si(sq.every((m) => !m.a.veh && D(m.a, a) < 12 && m.order.type === 'follow') && D(v, a) < 25, '«seguidme» desde lejos: vuelven con el vehículo y se bajan al llegar', `a ${f0(D(v, a))} m`);
  // con el jugador al volante no conduce nadie más
  g.vehicles.sit(v, 0, a); let dicho = ''; for (const m of sq) { const c = m.callout; m.callout = function (t, s) { dicho += t; return c.call(this, t, s); }; } issueOrder(g, 'drive', K.x, K.y, a, { v: v.id }); pasos(g, 90); R.si(/Conduces tú/.test(dicho) && !v.pilot, 'si conduce el jugador, lo dicen y no se pelean por el volante');
  // un invitado manda conducir
  const C = red(2), [H, A] = C.G; try { for (const h of H.hostiles) h.update = () => {}; H.stream.populate = () => {}; C.pasos(60); const by = A.player.a, w = A.vehicles.list.slice().sort((p, q) => D(p, by) - D(q, by))[0], hw = H.vehicles.get(w.id), k = H.terr.route(w.x, w.y, K.x, K.y, 'wheels')[3]; A.net.toHost({ t: 'order', type: 'drive', x: k[0], y: k[1], by: by.id, v: w.id, who: [H.squad[0].a.id] }); C.pasos(60 * 30); R.si(hw.driver === H.squad[0].a && Math.hypot(hw.x - k[0], hw.y - k[1]) < 14 && D(w, hw) < 1 && !H.squad[1].a.veh && A.squad[0].status === H.squad[0].status, 'un invitado manda conducir a uno del equipo: el anfitrión lo hace y las dos máquinas lo ven', `${A.squad[0].name}: ${A.squad[0].status}`);
    A.net.toHost({ t: 'order', type: 'borrar', x: 'a', y: null, by: by.id, who: 'x' }); C.pasos(90); } finally { C.fin(); } R.igual(C.errores.slice(0, 3), [], 'una orden que no existe se ignora');
  return R.fin();
}
