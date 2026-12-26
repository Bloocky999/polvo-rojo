// Lo que hace falta para que un soldado que no es del equipo del jugador (las compañías, los refuerzos) limpie casas con el mismo método que él
// (sim/clear.js) y se acerque a un sitio como debe: despacio, agachado, cada uno mirando a un lado, sin doblar una esquina ni cruzar un hueco
// sin asomarse antes, tenga puerta o no.
import { dist, angDiff, clamp } from '../core/util.js';
// hacia qué lado del cuerpo cae esa dirección del mundo (la misma cuenta que Actor.updateLean)
export function leanSide(a, dx, dy) { const s = a.leanS || (Math.abs(Math.sin(a.aim)) > 0.7 ? (Math.sin(a.aim) < 0 ? 1 : -1) : 1); return (-Math.sin(a.aim) * dx + Math.cos(a.aim) * dy) * s >= 0 ? 1 : -1; }
// piensa: true mientras esté limpiando
export function clearThink(ai, t) {
  const O = ai.order, a = ai.a; if (!O || !O.op) { ai.cq = null; return false; } if (ai.evadeT > t || ai.brg || a.downed) return false; const q = O.op.think(ai, t); ai.cq = q; if (!q) { ai.order = null; ai.path = null; ai.set('idle'); return false; }
  if (ai.visible) ai.engageT = t; const L = ai.path && ai.path[ai.path.length - 1], far = !L || dist(L[0], L[1], q.x, q.y) > 0.4; if (dist(a.x, a.y, q.x, q.y) > 0.35) { if (far || (ai.repathT || 0) <= t) { ai.goto(q.x, q.y, 60000); ai.repathT = t + 2; } } else ai.path = null; if (ai.state !== 'combat') ai.state = 'combat'; ai.stateT = 0; ai.nook = null; return true; // en combate: al ver a alguien no pierde el camino
}
export function clearAct(ai, dt) {
  const a = ai.a, q = ai.cq, T = ai.tgt; a.low = a.blind = false; a.leanT = 0; a.crouch = false; if (a.busy) { a.move(dt, 0, 0, 10, 14); a.crouch = true; a.ads = false; return; } ai.followPath(dt, q.sp);
  if (ai.visible && T && T.alive) { const d = dist(a.x, a.y, T.x, T.y), k = d / a.w.v0 * 0.6, x = T.x + T.vx * k, y = T.y + T.vy * k; ai.aimTurn(dt, Math.atan2(y - a.ly, x - a.lx), true); if (!ai.path || a.speed < 1.5 || d < 14) ai.fireLogic(dt, x, y, true); a.ads = true; } else { a.ads = !ai.path; ai.aimTurn(dt, q.face, true); }
  if (q.ln && dist(a.x, a.y, q.x, q.y) < 0.9) a.leanT = leanSide(a, ...q.ln);
}
// ---------------------------------------------------------------- moverse sin que los oigan
// lo que viene en el camino, a menos de tres metros: una esquina (hacia dónde dobla) o un hueco entre dos paredes
function ahead(ai) {
  const a = ai.a, W = ai.g.world, P = ai.path; let x = a.x, y = a.y, left = 3, h0 = null, run = 0; for (let k = ai.pi; k < P.length && left > 0; k++) {
    const dx = P[k][0] - x, dy = P[k][1] - y, l = Math.hypot(dx, dy); if (l < 0.05) continue; const h = Math.atan2(dy, dx); if (h0 === null) h0 = h; const nx = -dy / l, ny = dx / l, mx = x + dx / l * Math.min(l, 0.5), my = y + dy / l * Math.min(l, 0.5);
    const wall = (s) => { for (const r of [0.7, 1.05, 1.4]) if (!W.losHard(mx, my, 1.3, mx + nx * r * s, my + ny * r * s, 1.3)) return true; return false; }, L = wall(1), R = wall(-1); if (run > 0.7 && L && R) { const id = Math.round(mx) + ',' + Math.round(my); return { id, d: run, h, x: mx, y: my, gap: 1 }; }
    const b = angDiff(h, h0); if (run > 0.4 && Math.abs(b) > 0.75 && !W.losHard(a.x, a.y, 1.3, x + Math.cos(h) * 4, y + Math.sin(h) * 4, 1.3)) return { id: Math.round(x) + ',' + Math.round(y), d: run, h, x, y, side: Math.sign(b) }; run += l; left -= l; x = P[k][0]; y = P[k][1]; } return null;
}
// paso, postura y hacia dónde mira. Devuelve false si no va con sigilo
export function sneakAct(ai, dt) {
  const a = ai.a, t = ai.g.time; if (!ai.sneak || a.mount || a.veh || a.busy || ai.rpgShot || ai.visible || a.supp > 0.25 || (ai.state !== 'patrol' && ai.state !== 'idle')) return false; const k = ai.sp.pl || 0; a.low = a.blind = false; a.leanT = 0; a.ads = false;
  if (!ai.path) { a.move(dt, 0, 0, 10, 14); a.crouch = true; const f = ai.lookAng + Math.sin(t * 0.45 + a.id) * 0.4; ai.aimTurn(dt, f, false); return true; }
  if (t > (ai.ahT || 0)) { ai.ahT = t + 0.2; ai.ah = ahead(ai); const q = ai.ah; if (q && q.id !== ai.ahId && q.d < 1.5) { ai.ahId = q.id; const C = ai.g.peeked || (ai.g.peeked = new Map()), was = C.get(q.id); if (!was || t - was > 12) { C.set(q.id, t); if (C.size > 60) C.delete(C.keys().next().value); ai.pkT = t + (q.gap ? 1 : 0.8); ai.pk = q; } } } // el primero que llega se asoma; a los demás les vale
  const q = ai.pk; if (q && t < ai.pkT) { a.move(dt, 0, 0, 10, 14); a.crouch = false; a.ads = true; const u = 1 - (ai.pkT - t), to = Math.atan2(q.y + Math.sin(q.h) * 3 - a.y, q.x + Math.cos(q.h) * 3 - a.x), f = to + (q.gap ? Math.sin(u * 6.28) * 0.55 : 0); ai.aimTurn(dt, f, true); const s = q.side || (Math.sin(u * 6.28) > 0 ? 1 : -1); a.leanT = leanSide(a, -Math.sin(to) * s, Math.cos(to) * s); return true; } ai.pk = null;
  const sp = (ai.sneak > 1 ? 1.75 : 2.3) * (ai.rankD > 6 ? 1.45 : 1), f = ai.followPath(dt, sp), S = [0, 0.75, -0.75, 1.5, -1.5, 2.6, 0.4, -0.4][k % 8]; a.crouch = ai.sneak > 1; if (f !== null) { const q2 = ai.ah, near = q2 && q2.d < 2.4 && Math.abs(S) < 1 ? q2.h : f + S; ai.aimTurn(dt, f + clamp(angDiff(near, f), -2.7, 2.7) + Math.sin(t * 0.7 + a.id * 1.3) * 0.25, true); } return true;
}
