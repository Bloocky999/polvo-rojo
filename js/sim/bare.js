// Quien se queda sin el arma porque el perro se la ha arrancado. No se da por vencido: el arma está en el suelo, con lo que tuviera puesto, y él lleva
// encima los cargadores. En cuanto lo sueltan hace lo que haría cualquiera:
//   · si la tiene cerca y no lo están encañonando, va a por ella y vuelve a pelear;
//   · si ya no está (se la ha llevado el perro, la ha cogido alguien) o hay gente delante, corre con los suyos, y si no quedan, a esconderse;
//   · rendirse, solo ante personas (sim/yield.js): a un perro no se le rinde nadie.
// Lo decide el anfitrión. bare9 viaja por red para que los demás lo vean con las manos vacías.
import { makeGun } from './weapons.js';
import { mkItem } from './items.js';
import { dist, srnd as rnd } from '../core/util.js';
import { near } from './spatial.js';
const FAR = 15, CALM = { idle: 1, patrol: 1, suspicious: 1, investigate: 1 };
export function setBare(a, v) { a.bare9 = v ? 1 : 0; a.unarmed = !!v; a.slip9 = 0; if (a.kit) a.kit.pris = v ? 1 : 0; }
// tendido, qué brazo le queda libre (1 izquierdo, -1 derecho): el que no aprieta la herida. Junto a esa mano está el arma
export const freeSide = (a) => { const p = (a.lastHit && a.lastHit.part) || ''; return /L$/.test(p) ? 1 : /R$/.test(p) ? -1 : a.id & 1 ? 1 : -1; };
// suelta lo que tiene en las manos hacia el lado del perro, hasta donde no haya un muro. soft: la deja él, a esa distancia y sin tirón
export function wrest(g, o, dog, soft = 0) {
  const q = o.guns[o.gi], id = 'w_' + q.id, an = Math.atan2(dog.y - o.y, dog.x - o.x) + (soft ? 0 : rnd(-0.8, 0.8)), W = g.world; let it; try { it = mkItem(id, { gun: q }); } catch (e) { return null; } if (!it.def) return null; let r = soft || rnd(1.5, 2.6), x = o.x, y = o.y; for (; r > 0.3; r -= 0.2) { x = o.x + Math.cos(an) * r; y = o.y + Math.sin(an) * r; const i = W.idx(x, y); if (i >= 0 && !W.block[i] && W.los(o.x, o.y, 1, x, y, 0.3)) break; }
  if (q.reload >= 0) q.reload = -1; const mags = q.mags; q.mags = []; const e = makeGun(q.id, 1); e.mag = e.chamber = 0; e.mags = []; e.void = 1; o.guns[o.gi] = e; const b = g.loot.drop(x, y, it); o.out9 = { b, it, gi: o.gi, gun: q, mags }; setBare(o, 1); g.audio?.foley('weapondrop', x, y, soft ? 0.7 : 1.2); if (!soft) g.fx.dustStep?.(x, y, 0xc8b08a); return b;
}
const lies = (g, O) => (O && g.loot.boxes.get(O.b.id) === O.b && O.b.grid.items.includes(O.it) ? O.b : null);
function rearm(ai) {
  const a = ai.a, g = ai.g, O = a.out9, b = lies(g, O); if (!b || dist(b.x, b.y, a.x, a.y) > 1.7 || a.bitBy || a.downed) return; b.grid.remove(O.it); g.loot.commit(b); a.guns[O.gi] = O.gun; O.gun.mags = O.mags; O.gun.reload = -1; a.out9 = null; setBare(a, 0); g.k9.bare(a); g.audio?.foley('gear', a.x, a.y, 1);
  ai.set('combat'); ai.reactT = rnd(0.5, 0.9); ai.morale = Math.min(1, (ai.morale ?? 1) + 0.2); ai.path = null;
}
// true: ya ha decidido qué hace y no tiene que pensar nada más
export function bare(ai, t) {
  const a = ai.a, g = ai.g; if (!a.bare9 || a.downed || a.veh || a.trans || a.bitBy || a.human) return false; if (a.act && a.act.type === 'grab') { ai.path = null; return true; }
  if (CALM[ai.state]) ai.set('alert'); const b = lies(g, a.out9), S = ai.un9 || (ai.un9 = { n: 0, k: '' }); let hot = false; for (const o of near(g, a.x, a.y, 24)) if (o.team === 0 && !o.k9 && o.alive && !o.downed && !o.captive && !o.hostage && g.world.los(o.x, o.y, 1.5, a.x, a.y, 1)) { hot = true; break; }
  const run = (x, y) => { ai.state = 'reposition'; ai.stateT = 0; ai.runT = t + 1; a.crouch = false; if (!ai.path || !S.to || dist(S.to[0], S.to[1], x, y) > 1.5) { S.to = [x, y]; return ai.goto(x, y); } return true; };
  if (b && dist(b.x, b.y, a.x, a.y) < (hot ? 3 : FAR)) { S.k = 'arma'; if (dist(b.x, b.y, a.x, a.y) < 1) { ai.path = null; a.crouch = true; a.aim = Math.atan2(b.y - a.y, b.x - a.x); a.act = null; a.startAct('grab', 0.75, { two: 1, done: () => rearm(ai) }); } else if (!run(b.x, b.y)) S.k = ''; if (S.k) return true; }
  // con los suyos
  if (t > S.n) { S.n = t + 1.5; S.m = null; let bd = 70; for (const h of g.hostiles) { const o = h.a, d = dist(o.x, o.y, a.x, a.y); if (h === ai || !o.alive || o.downed || o.bare9 || o.veh || o.asleep || o.bitBy || d > bd) continue; bd = d; S.m = h; } }
  if (S.m && S.m.a.alive) { const m = S.m.a; if (dist(m.x, m.y, a.x, a.y) > 3.5) { S.k = 'suyos'; if (run(m.x, m.y)) return true; } else { if (!S.told) { S.told = 1; ai.voiceT = 0; ai.say('alert', 1); if (ai.know) S.m.squad.share(ai, ai.know); } ai.path = null; ai.state = 'alert'; a.crouch = true; return true; } }
  // solo: lejos y a cubierto
  if (!S.hid || (hot && !ai.path && t > S.hid + 3)) { S.hid = t; const k = ai.know || { x: g.player.a.x, y: g.player.a.y }, c = ai.findCover(k, 'flee', 30); if (c) run(c.x, c.y); } if (ai.path) { ai.state = 'reposition'; ai.runT = t + 1; } else { ai.state = 'alert'; a.crouch = true; } S.k = 'huye'; return true;
}
