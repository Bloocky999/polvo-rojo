// Ceder el mando del equipo a un compañero de la IA o a otro jugador, y recuperarlo. Sin navegador.
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { inmortal } from './andar.mjs';
import { red } from './enlace.mjs';
import { issueOrder } from '../js/sim/game.js';
import { plan, Ops } from '../js/war/ops.js';
const D = Math.hypot, callados = (g) => { const Q = g.ai.filter((q) => q.friendly); g.ai.length = g.hostiles.length = 0; g.ai.push(...Q); };
// el jugador va detrás del jefe
const detras = (g, s, hasta) => { const a = g.player.a; for (let k = 0; k < s; k++) { pasos(g, 60); const l = g.lead.a; if (hasta && hasta()) return true; if (!l) return false; const d = D(l.x - a.x, l.y - a.y); if (d > 8 && !a.veh) { const n = g.world.nearestNav(l.x - (l.x - a.x) / d * 5, l.y - (l.y - a.y) / d * 5, 4); if (n >= 0) { const p = g.world.navXY(n); a.x = a.px = p[0]; a.y = a.py = p[1]; } } } return !hasta; };
export default function () {
  const R = informe('Mando del equipo');
  { const g = partida({ map: 'proc' }), P = g.player.a, L = g.lead, S = g.squad; inmortal(P); for (const m of S) inmortal(m.a);
    R.si(L.can(P) && L.options(P).length === S.length, 'al empezar manda el jugador y se puede ceder a cualquiera'); const m = S[0], x0 = m.a.x, y0 = m.a.y; R.si(!L.req(m.a.id, P) && L.npc === m && !L.can(P), `se cede a ${m.name}`); R.si(S.slice(1).every((q) => q.L === m.a) && m.L === P, 'los demás siguen al nuevo jefe');
    pasos(g, 60 * 20); R.si(D(m.a.x - x0, m.a.y - y0) > 0 && L.txt, 'espera o avanza por su cuenta', L.txt); detras(g, 45); R.si(D(m.a.x - x0, m.a.y - y0) > 25, 'dirige: avanza hacia el enemigo', `${D(m.a.x - x0, m.a.y - y0).toFixed(0)} m, ${L.txt}`);
    R.si(detras(g, 150, () => S.some((q) => q.order.type === 'clear')), 'y manda limpiar edificios', L.txt); L.req(P.id, P); R.si(L.can(P) && !L.a && S.every((q) => q.L === P && q.order.type === 'follow'), 'el jugador recupera el mando y todos le siguen');
    L.req(m.a.id, P); m.a.takeHit = Object.getPrototypeOf(m.a).takeHit; m.a.alive = false; pasos(g, 60); R.si(!L.a && L.can(P), 'si cae el jefe, el mando vuelve al jugador'); R.si(L.req(m.a.id, P) !== '', 'a un caído no se le puede dar'); }
  // lejos del jugador, no se va solo
  { const g = partida({ map: 'proc' }), P = g.player.a, L = g.lead; inmortal(P); for (const m of g.squad) inmortal(m.a); const x = P.x, y = P.y; callados(g); g.hostiles.push({ a: g.actors.find((a) => a.team === 1), state: 'idle' }); L.req(g.squad[0].a.id, P); let max = 0; for (let k = 0; k < 60; k++) { pasos(g, 60); P.x = P.px = x; P.y = P.py = y; max = Math.max(max, D(L.a.x - x, L.a.y - y)); } R.si(max > 25 && max < 60, 'si el jugador se queda atrás, el jefe le espera', `${max.toFixed(0)} m`); }
  // lo que solo puede hacer un jugador, se lo pide
  { const g = partida({ map: 'terr', war: true }), P = g.player.a, w = g.war; inmortal(P); for (const m of g.squad) inmortal(m.a); let op = null; for (let k = 0; k < 60 && !op; k++) op = plan(w, 6, k).find((q) => q.type === 'destruir'); const O = new Ops(g, op), o = op.main[0], i = w.inst(o.inst); for (const u of w.units) if (u.side) { const c = g.front.cmds.get(u.id); if (c) c.sleep(); u.dead = true; } callados(g);
    const n0 = [i.gate[0][0], i.gate[0][1]]; for (const a of [P, ...g.squad.map((m) => m.a)]) { a.x = a.px = n0[0] + g.squad.length - a.id; a.y = a.py = n0[1] + 1; } pasos(g, 120); callados(g); g.lead.req(g.squad[0].a.id, P); R.si(detras(g, 200, () => { callados(g); return /^Te toca/.test(g.lead.txt); }), 'llega al objetivo y le pide al jugador que ponga la carga', g.lead.txt); }
  // en red
  { const N = red(2, { map: 'proc' }); try { const [h, c] = N.G, A = h.player.a, B = c.player.a, b = h.actors.find((q) => q.id === B.id), id = h.squad[0].a.id; for (const q of [A, b, ...h.squad.map((m) => m.a)]) inmortal(q); const pide = (q) => c.net.toHost({ t: 'lead', by: B.id, id: q });
    pide(id); N.pasos(90); R.si(h.lead.npc && c.lead.a && c.lead.a.id === id && c.lead.name() === h.squad[0].name && !c.lead.can(B), 'red: el invitado se lo cede a un compañero y los dos lo ven', c.lead.txt); pide(B.id); N.pasos(90); R.si(h.lead.a === b && c.lead.can(B) && !h.lead.can(A), 'red: el invitado lo toma'); R.si(h.squad.every((m) => m.L === b), 'red: el equipo sigue al invitado');
    const t0 = h.squad[0].order.type; R.si(/solo él/.test(h.lead.req(A.id, A)) && h.lead.a === b, 'red: el otro no se lo puede quitar'); pide(A.id); N.pasos(90); R.si(h.lead.a === A && c.lead.a && c.lead.a.id === A.id && !c.lead.can(B), 'red: y se lo pasa al anfitrión'); c.net.toHost({ t: 'order', type: 'hold', x: B.x, y: B.y, by: B.id }); N.pasos(60); R.si(h.squad.every((m) => m.order.type === 'follow'), 'red: quien no manda no puede dar órdenes', t0); R.si(!N.errores.length, 'red: sin errores', String(N.errores[0] || '')); } finally { N.fin && N.fin(); } }
  return R.fin();
}
