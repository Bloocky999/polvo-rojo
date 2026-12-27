// Repartir munición. Tres clases de gente pueden dar: el municionero de Falcon (jugador o PNJ), que lleva los cargadores de verdad en la mochila;
// los municioneros de las demás unidades, de los dos bandos, que llevan un número contado de cargadores o cintas (ammoBag) y dan del tipo que use el
// otro; y, si se pide y no hay municionero, cualquier compañero al que le sobren del mismo tipo. Todo lo decide el anfitrión.
import { canSupply, lowAmmo, supply } from './items.js';
import { dist } from '../core/util.js';
import { give, canToss } from './care.js';
export const BAG = 16; // cargadores, cintas o cajas con las que sale un municionero que no es de Falcon
const OWN = 45, NEAR = 28, ASK = 45; // m: hasta dónde va a por uno de su unidad, y a por otro · s: cuánto dura una petición
const say = (g, n, x) => { g.audio?.radio(g.player.a.x, g.player.a.y); g.hud?.squadMsg(n, x); if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'rad', n, x }); };
const nameOf = (g, o) => { if (o.human) return g.net ? g.net.roster[o.owner]?.name || 'Un jugador' : 'Tú'; const m = g.squad.find((q) => q.a === o); return m ? m.name : o.pn || 'un compañero'; };
const ok = (o) => o && o.alive && !o.gone && !o.asleep && !o.captive && !o.downed && !o.trans && !o.veh;
export const pieces = (n) => `${n} ${n > 1 ? 'cargadores o cajas' : 'cargador o caja'}`;
// ---------------------------------------------------------------- pedirla
// by: quien la pide · M: para quién. Devuelve quién va, o null
export function requestAmmo(g, by, M = by) {
  const t = g.time; if (!by.alive || !M || !M.alive || M.team !== by.team) return null; if (M.veh) { say(g, 'Equipo', M === by ? 'Baja del vehículo y te la pasamos.' : 'Que baje del vehículo y se la pasamos.'); return null; }
  const me = nameOf(g, M), H = g.humans.filter((h) => h !== M && h.role === 'ammo' && ok(h) && canSupply(h, M) && dist(h.x, h.y, M.x, M.y) < 120), L = [];
  for (const m of g.squad) { if (m.a === M || !ok(m.a) || m.a.mount || m.a.mort) continue; const d = dist(m.a.x, m.a.y, M.x, M.y); if (m.a.role === 'ammo' ? d < 120 && canSupply(m.a, M) : d < 60 && canSupply(m.a, M, true)) L.push([d + (m.a.role === 'ammo' ? 0 : 60) + (m.visible ? 40 : 0), m]); }
  for (const q of g.troops || []) if (q.a !== M && q.a.ammoBag > 0 && ok(q.a) && !q.a.mount && canSupply(q.a, M)) { const d = dist(q.a.x, q.a.y, M.x, M.y); if (d < 90) L.push([d + 15 + (q.visible ? 60 : 0), q]); }
  L.sort((p, q) => p[0] - q[0]); const w = L.length && (!H.length || L[0][1].a.role === 'ammo' || L[0][1].a.ammoBag) ? L[0][1] : null;
  if (H.length) say(g, me, M === g.player.a || M.human ? 'Necesito munición.' : 'Voy corto de munición.'); if (w) { w.supT = M; w.supAsk = w.supE = t + ASK; if (w.callout) w.callout(M === by && !g.net ? 'Voy, te llevo munición.' : `Voy, le llevo munición a ${me}.`); else say(g, g.manName ? g.manName(w.a) : w.a.pn || 'Municionero', `Voy para allá con munición${M === by && !g.net ? '' : ` para ${me}`}.`); return w; }
  if (!H.length) { const q = g.squad.find((m) => m.a.alive && !m.a.downed && m.a !== M); if (q) q.callout('A nadie nos sobra munición para esa arma.'); else say(g, 'Equipo', 'Nadie cerca lleva munición para esa arma.'); } return null;
}
// desde la interfaz o la tecla, sea quien sea quien lleva la partida
export function askAmmo(g, id) {
  const P = g.player.a; if (!P.alive || P.downed) return false; if (g.time - (g.askAT ?? -99) < 4) { g.hud?.toast('Ya la has pedido: espera un momento'); return false; } g.askAT = g.time; P.gesture?.('shold');
  if (g.net && !g.net.isHost) g.net.toHost({ t: 'order', type: 'ammo', x: 0, y: 0, by: P.id, v: id }); else requestAmmo(g, P, id ? g.actors.find((a) => a.id === id) : P); return true;
}
// ---------------------------------------------------------------- el municionero de otra unidad
function find(ai) {
  const a = ai.a, g = ai.g, mine = new Set(ai.squad.members.map((m) => m.a)); let b = null, bs = 1e9;
  for (const o of g.actors) { if (o === a || o.team !== a.team || !ok(o) || !lowAmmo(o, a) || !canSupply(a, o)) continue; const d = dist(a.x, a.y, o.x, o.y); if (d > (mine.has(o) ? OWN : NEAR) || g.ai.some((q) => q !== ai && q.supT === o && q.a.alive)) continue; const s = d - (mine.has(o) ? 12 : 0) - (o.mount ? 8 : 0); if (s < bs) { bs = s; b = o; } } return b;
}
const end = (ai) => { const p = ai.supP; ai.supT = null; ai.supAsk = 0; ai.path = null; ai.supN = ai.g.time + 2; if (ai.state === 'assist') { ai.set(p === 'idle' || p === 'patrol' ? p : ai.know ? 'combat' : 'alert'); ai.alertT = 10; } return false; };
// true: ya está decidido lo que hace este instante
export function carry(ai, t) {
  const a = ai.a, g = ai.g; if (!(a.ammoBag > 0)) { if (ai.supT) end(ai); return false; }
  if (a.downed || a.veh || a.trans || a.mount || a.mort || a.captive || ai.assist || ['wounded', 'flee', 'withdraw'].includes(ai.state)) { if (ai.supT) end(ai); return false; }
  const hot = (ai.visible && ai.tgt && dist(a.x, a.y, ai.tgt.x, ai.tgt.y) < 45) || a.supp > 0.7, M = ai.supT, asked = ai.supAsk > t;
  if (M) {
    if (a.busy) return true; if (!ok(M) || !canSupply(a, M) || (!asked && !lowAmmo(M, a)) || t > ai.supE) return end(ai); if (hot) { ai.path = null; return false; } if (ai.state !== 'assist') { ai.supP = ai.supP || ai.state; ai.state = 'assist'; ai.stateT = 0; ai.nook = null; }
    const d = dist(a.x, a.y, M.x, M.y); if (d > 1.5 && !canToss(g, a, M)) { if (!ai.path || t > (ai.supR || 0)) { ai.supR = t + 1.1; if (ai.goto(M.x, M.y) === false) return end(ai); } return true; }
    ai.path = null; a.aim = Math.atan2(M.y - a.y, M.x - a.x); if (M.human && M.speed > 0.6) return true;
    give(g, a, M, () => { if (M.alive && a.alive) { const n = supply(g, a, M); if (n && M === g.player.a) { g.hud?.invChanged?.(); g.hud?.toast(`Te han pasado ${pieces(n)}`); } if (!a.ammoBag && a.team === 0) say(g, a.pn || 'Municionero', 'Era lo último que me quedaba.'); } end(ai); }); return true;
  }
  if (hot || a.busy || t < (ai.supN || 0)) return false; ai.supN = t + 1.2; const o = find(ai); if (!o) return false; ai.supT = o; ai.supP = ai.state; ai.supE = t + 40; a.act = null; ai.path = null; ai.nook = null; ai.state = 'assist'; ai.stateT = 0; ai.say('reload', 0.4); return true;
}
