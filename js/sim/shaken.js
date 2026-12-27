// El miedo del que ha recibido un tiro. A un miliciano herido le pasa lo que al jugador: le duele, no apunta, y lo primero que quiere es salir de
// donde le han dado. ai.sk mide lo tocado que está (0 entero, más de 0,7 hundido): sube con cada impacto, baja despacio, y mientras siga sangrando o
// con una herida seria no baja de un mínimo.
//   tocado: apunta peor, tira ráfagas más cortas y se asoma menos
//   hundido: deja de pelear unos segundos. Se quita de en medio por donde no le vean, se queda agachado del todo tras algo, se venda y, como
//   mucho, saca el arma y dispara a ciegas. Solo planta cara si le tienen encima. Luego vuelve, pero con menos ganas
// Nadie lo anuncia: se le nota.
import { clamp, dist, srnd as rnd, S as RG } from '../core/util.js';
import { sneak } from './drill.js';
const HARD = { recluta: 1.25, veterano: 1, elite: 0.75 };
const mine = (ai) => ai.a.team === 1 && !ai.friendly && !ai.civ && !ai.cmd && !ai.zforce;
const wound = (H) => clamp((4600 - H.blood) / 1500, 0, 0.6) + (H.bleeds.length ? 0.22 : 0) + (H.legFactor() < 0.8 ? 0.15 : 0) + (H.frac.size ? 0.15 : 0);
// lo tocado que está ahora mismo
export const shaken = (ai) => (ai.sk ? Math.max(ai.sk, Math.min(0.65, wound(ai.a.health))) : 0);
export function shock(ai, res) {
  if (!mine(ai)) return; const t = ai.g.time, k = (res.pen ? 0.62 : 0.3) * (HARD[ai.g.diff] || 1) * (ai.role === 'leader' ? 0.8 : 1) * rnd(0.8, 1.25); ai.sk = Math.min(1.5, shaken(ai) + k); ai.burst = 0;
  if (ai.sk > 0.55) { ai.hideT = Math.max(ai.hideT || 0, t + (6 + ai.sk * 9) * rnd(0.8, 1.2)); ai.hidN = t + 0.45; ai.nHid = (ai.nHid || 0) + 1; }
}
export function calmDown(ai, dt) { if (ai.sk) ai.sk = Math.max(0, ai.sk - dt * 0.028 / (HARD[ai.g.diff] || 1)); }
const seen = (ai, k, x = ai.a.x, y = ai.a.y, z = 0.75) => ai.g.world.losHard(k.x, k.y, 1.5, x, y, z);
// ¿está escondiéndose? Con el enemigo encima se defiende como pueda
export const hiding = (ai) => !!ai.hideT && ai.g.time < ai.hideT && !(ai.visible && ai.tgt && dist(ai.a.x, ai.a.y, ai.tgt.x, ai.tgt.y) < 9);
// el combate de quien está hundido. true: ya está decidido lo que hace
export function cower(ai, k) {
  if (!ai.hideT || !mine(ai) || ai.a.mount) return false; const a = ai.a, t = ai.g.time; if (t >= ai.hideT) { ai.hideT = 0; ai.repoT = rnd(3, 6); ai.posBursts = 0; return false; } if (!hiding(ai)) return false;
  if (a.busy || ai.path) return true; if (ai.squad.phase === 'hide') return false;
  if (seen(ai, k)) { // aún le pueden dar: a otro sitio, y corriendo
    if (t < (ai.hidN || 0)) return true; ai.hidN = t + 1.6; const c = ai.findCover(k, 'back', 20) || ai.findCover(k, 'hold', 10); if (c && dist(c.x, c.y, a.x, a.y) > 0.8 && sneak(ai, c.x, c.y, k)) { ai.state = 'reposition'; ai.stateT = 0; ai.runT = t + 6; ai.coverLow = true; ai.way = t + 10; if (ai.cRole === 'flank') ai.cRole = 'hold'; } return true;
  }
  if (a.health.bleeds.length && a.bandages > 0) { a.startBandage(); return true; }
  if (a.gun.reload < 0 && a.gun.mags.length && a.gun.mag < a.gun.w.mag * 0.5 && !a.gun.w.rocket) { a.startReload(); return true; }
  if (ai.coverLow && ai.blindT <= -1.5 && t - k.t < 8 && RG.next() < 0.035) ai.blindT = rnd(0.7, 1.4); // una ráfaga a ciegas, por miedo más que por dar
  return true;
}
// moverse en combate: por donde menos se le vea, y si hay que cruzar un claro, a la carrera
export function dash(ai, c, k) {
  if (!mine(ai) || dist(ai.a.x, ai.a.y, c.x, c.y) < 5) return ai.goto(c.x, c.y); const ok = sneak(ai, c.x, c.y, k); if (ok && c.ex > 0) ai.runT = Math.max(ai.runT || 0, ai.g.time + 3.5); return ok;
}
// estando ya tapado, ¿compensa ir a c? Solo si no hay que cruzar a la vista, o si alguien le cubre mientras
export function worth(ai, c, k) { if (!mine(ai) || !(c.ex > 0) || seen(ai, k)) return true; return c.ex < 2 && ai.squad.members.some((m) => m !== ai && m.a.alive && !m.a.downed && ai.g.time - m.a.lastShot < 2); }
