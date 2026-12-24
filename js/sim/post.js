// Dónde se coloca cada compañero cuando el jefe se para, y cuándo se mueve. No le siguen paso a paso: mientras él se mueve poco, cada uno se queda
// en su puesto; cuando de verdad cambia de sitio, van por saltos, abiertos, y al parar buscan cobertura y se reparten los sectores.
import { srnd as rnd, dist, angDiff } from '../core/util.js';
import { bidAt } from './rooms.js';
export const STAY = 9, OUT = 13, LEASH = 24; // m: lo que puede moverse el jefe sin que cambien de puesto, lo más lejos que se ponen de él y hasta dónde combaten
const SECT = [0.75, -0.75, 2.4, -2.4, 1.6, -1.6, 0.1, 3.1, 0.4, -0.4];
// qué parte del círculo le toca, según cuántos quedan en pie
const sector = (ai) => { const L = ai.g.squad.filter((m) => m.a.alive && !m.a.downed && m.order && m.order.type === 'follow'), k = Math.max(0, L.indexOf(ai)); return SECT[k % SECT.length]; };
// hasta dónde ve de pie en una dirección (m)
function reach(W, x, y, a, max) { let lo = 0; for (let d = 3; d <= max; d += 3) { if (!W.los(x, y, 1.5, x + Math.cos(a) * d, y + Math.sin(a) * d, 1.4)) return lo; lo = d; } return lo; }
// el mejor sitio cerca de P para vigilar su sector: con algo bajo delante o una esquina al lado, buena vista, separado de los demás, sin taparle el
// tiro al jefe ni plantarse en una puerta. Nunca dentro de una casa en la que el jefe no está
export function pickPost(ai) {
  const g = ai.g, W = g.world, P = ai.L, a = ai.a, in0 = bidAt(W, P.x, P.y), base = P.aim + sector(ai), near = ai.role === 'medic' ? 4 : in0 ? 3 : 7, far = ai.role === 'medic' ? 7 : in0 ? 7 : OUT, others = g.squad.filter((m) => m !== ai && m.a.alive).map((m) => (m.post ? [m.post.x, m.post.y] : [m.a.x, m.a.y])).concat(g.humans.map((h) => [h.x, h.y])); let b = null;
  for (let k = 0; k < 34; k++) {
    const an = base + (k < 22 ? rnd(-0.75, 0.75) : rnd(-2.4, 2.4)), r = rnd(near * 0.6, far), n = W.nearestNav(P.x + Math.cos(an) * r, P.y + Math.sin(an) * r, 1); if (n < 0) continue; const [x, y] = W.navXY(n), bid = bidAt(W, x, y); if (bid !== in0) continue;
    const look = Math.atan2(y - P.y, x - P.x) * 1, dir = base + angDiff(look, base) * 0.5, c = Math.cos(dir), s = Math.sin(dir); let q = 0, low = false;
    const see = reach(W, x, y, dir, ai.role === 'mg' || ai.role === 'dmr' ? 42 : 30); q += see * (ai.role === 'mg' || ai.role === 'dmr' ? 0.13 : 0.09); if (see < 6 && !in0) q -= 2.5;
    if (see >= 9 && !W.los(x + c * 9, y + s * 9, 1.5, x, y, 0.7)) { low = true; q += 3.2; } // agachado queda tapado y de pie tira
    { let wall = 0; for (const o of [1.57, -1.57, 2.6, -2.6]) if (!W.los(x, y, 1.2, x + Math.cos(dir + o) * 1.1, y + Math.sin(dir + o) * 1.1, 1.2)) wall++; q += Math.min(2, wall) * 0.9; if (!wall && !low) q -= 1.2; }
    for (const [ox, oy] of others) { const d = dist(x, y, ox, oy); if (d < (in0 ? 1.6 : 4)) q -= (in0 ? 3 : 4) - d * 0.6; }
    { const rx = x - P.x, ry = y - P.y, al = rx * Math.cos(P.aim) + ry * Math.sin(P.aim), pe = Math.abs(-rx * Math.sin(P.aim) + ry * Math.cos(P.aim)); if (al > 0.4 && pe < 1.5) q -= 4; }
    if (g.doors.nearest(x, y, 1.2)) q -= 3; if (!W.los(P.x, P.y, 1.5, x, y, 1.5)) q -= 1.4; q -= dist(a.x, a.y, x, y) * 0.1;
    if (!b || q > b.q) b = { x, y, q, low, dir, px: P.x, py: P.y, t: g.time };
  }
  return b;
}
// qué le toca ahora a quien sigue al jefe: { post } si tiene que ir a su puesto o quedarse en él, o null si va de camino con él
export function followPost(ai, t) {
  const P = ai.L, a = ai.a, still = P.speed < 0.5; if (!still) P.stillT = undefined; else if (P.stillT === undefined) P.stillT = t;
  const Q = ai.post; if (Q) {
    const gone = dist(P.x, P.y, Q.px, Q.py), max = Q.in ? 3.5 : P.sprint ? 5 : STAY; // si sale corriendo, reaccionan antes
    if (gone > max || dist(P.x, P.y, Q.x, Q.y) > OUT + 5 || (bidAt(ai.g.world, P.x, P.y) !== (Q.bid || 0) && gone > 2.5)) { ai.post = null; ai.postN = t + 0.6; return null; }
    // estorba al tiro del jefe: que elija otro sitio
    const rx = a.x - P.x, ry = a.y - P.y, al = rx * Math.cos(P.aim) + ry * Math.sin(P.aim), pe = Math.abs(-rx * Math.sin(P.aim) + ry * Math.cos(P.aim)); if (al > 0.4 && al < 24 && pe < 1 && (P.ads || t - (P.lastShot ?? -9) < 2.5)) { ai.post = null; ai.postN = 0; } else return Q;
  }
  if (!still || t < (ai.postN || 0) || t - P.stillT < 1.1 + (ai.idx % 4) * 0.45 || dist(a.x, a.y, P.x, P.y) > 20) return null;
  const n = pickPost(ai); if (!n) { ai.postN = t + 2; return null; } n.bid = bidAt(ai.g.world, P.x, P.y) || 0; n.in = !!n.bid; ai.post = n; return n;
}
