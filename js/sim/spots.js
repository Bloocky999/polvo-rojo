// Dónde se apoya de espaldas quien descansa: el costado de un vehículo parado, un poste, una pared, un muro de sacos… { x, y, look }, o null.
// look es hacia donde queda mirando, con la espalda contra lo que lo sostiene.
import { dist } from '../core/util.js';
import { near } from './spatial.js';
const TAU = Math.PI * 2, GAP = 0.29, LOW = 1.0;
// ¿cabe alguien de pie ahí? (la rejilla de rutas deja más margen a las paredes que el que hace falta para apoyarse en una)
const clear = (W, x, y, r = 0.26) => { for (let k = 0; k < 9; k++) { const t = k * 0.785, q = k < 8 ? r : 0, i = W.idx(x + Math.cos(t) * q, y + Math.sin(t) * q); if (i < 0 || W.block[i]) return false; } return true; };
export function backSpot(g, a, x, y, r = 4.5) {
  const W = g.world, L = [], at = W.navCell(x, y), free = (px, py) => { if (!clear(W, px, py) || W.nearestNav(px, py, 2) < 0) return false; for (const o of near(g, px, py, 0.8)) if (o !== a && o.alive && dist(o.x, o.y, px, py) < 0.75) return false; for (const o of g.actors) if (o !== a && o.ai && o.ai.nook && dist(o.ai.nook.x, o.ai.nook.y, px, py) < 0.8) return false; return !g.doors.nearest(px, py, 1.1); };
  for (const v of g.vehicles.list) { if (v.asleep || v.over || v.dead || v.fire > 0 || v.speed > 0.05 || v.engine || dist(v.x, v.y, x, y) > r + v.rad) continue; const D = v.def;
    for (const s of [-1, 1]) for (const k of [-0.3, 0, 0.3]) { const [px, py] = v.toWorld(k * D.L, s * (D.W / 2 + GAP)), d = dist(px, py, x, y); if (d < r && free(px, py)) L.push({ x: px, y: py, look: v.h + s * Math.PI / 2, q: d - 2.5 }); } }
  const full = (px, py) => { const i = W.idx(px, py); return i >= 0 && W.block[i] ? W.solidAt(i, LOW) ? 2 : 1 : 0; };
  for (let k = 0; k < 16; k++) { const n = k / 16 * TAU, c = Math.cos(n), s = Math.sin(n);
    for (let d = 0.3; d < r; d += 0.12) { const px = x + c * d, py = y + s * d, h = full(px, py); if (!h) continue; if (h < 2) break;
      let nx = 0, ny = 0, w = 0; for (let j = 0; j < 24; j++) { const t = j / 24 * TAU, ex = Math.cos(t), ey = Math.sin(t); if (full(px + ex * 0.4, py + ey * 0.4)) w++; else { nx += ex; ny += ey; } } const m = Math.hypot(nx, ny); if (m < 1) break; nx /= m; ny /= m;
      let e = 0; while (e < 0.6 && full(px + nx * e, py + ny * e)) e += 0.04; const qx = px + nx * (e + GAP), qy = py + ny * (e + GAP); if (!full(px, py) || !free(qx, qy)) break; L.push({ x: qx, y: qy, look: Math.atan2(ny, nx), q: d - (w < 9 ? 1.5 : 0) }); break; } }
  L.sort((p, q) => p.q - q.q); for (const p of L.slice(0, 6)) { const c = W.nearestNav(p.x, p.y, 2); if (at < 0 || !W.nav[at] || W.navLine(at, c)) return p; } return null;
}
// Dónde se sienta un malherido: una pared o un muro recto e inmóvil (ningún vehículo), con sitio para las piernas. look: hacia donde mira
const FLAT = [-0.2, 0, 0.2], solid = (W, x, y, z) => { const i = W.idx(x, y); return i >= 0 && !!W.solidAt(i, z); };
export const flatWall = (W, x, y, look) => { const c = Math.cos(look), s = Math.sin(look); return FLAT.every((k) => solid(W, x - c * (GAP + 0.14) - s * k, y - s * (GAP + 0.14) + c * k, 0.35) && solid(W, x - c * (GAP + 0.14) - s * k, y - s * (GAP + 0.14) + c * k, 0.65)); };
export function seatSpot(g, a, x, y, r = 5) {
  const W = g.world, L = [], at = W.nearestNav(x, y, 2); if (at < 0) return null;
  for (let k = 0; k < 24; k++) { const n = k / 24 * TAU, c = Math.cos(n), s = Math.sin(n); for (let d = 0.2; d < r; d += 0.1) { const px = x + c * d, py = y + s * d; if (!solid(W, px, py, 0.5)) continue;
    let nx = 0, ny = 0; for (let j = 0; j < 24; j++) { const t = j / 24 * TAU, ex = Math.cos(t), ey = Math.sin(t); if (!solid(W, px + ex * 0.4, py + ey * 0.4, 0.5)) { nx += ex; ny += ey; } } if (Math.hypot(nx, ny) < 1) break; const look = Math.atan2(ny, nx), lc = Math.cos(look), ls = Math.sin(look);
    let e = 0; while (e < 0.6 && solid(W, px + lc * e, py + ls * e, 0.5)) e += 0.03; const qx = px + lc * (e + GAP), qy = py + ls * (e + GAP); if (!clear(W, qx, qy) || !clear(W, qx + lc * 0.55, qy + ls * 0.55, 0.16) || !flatWall(W, qx, qy, look) || g.doors.nearest(qx, qy, 1.1)) break; if (near(g, qx, qy, 0.9).some((o) => o !== a && o.alive && dist(o.x, o.y, qx, qy) < 0.8)) break; L.push({ x: qx, y: qy, look, q: dist(x, y, qx, qy) }); break; } }
  L.sort((p, q) => p.q - q.q); for (const p of L.slice(0, 6)) { const c = W.nearestNav(p.x, p.y, 2); if (c >= 0 && (p.q < 0.7 || W.navLine(at, c))) return p; } return null;
}
// en un invitado solo llega que está sentado: hacia dónde mira sale de la pared que tiene más cerca
export function seatLook(g, a) { const W = g.world; for (let k = 0; k < 48; k++) { const t = a.aim + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * TAU / 48; if (flatWall(W, a.x, a.y, t)) return t; } return a.aim; }
// ¿tiene algo sólido justo detrás? Lo usa el dibujo para recostar a quien fuma, también en un invitado
export function backed(g, a) {
  const c = Math.cos(a.aim), s = Math.sin(a.aim), W = g.world, i = W.idx(a.x - c * 0.42, a.y - s * 0.42); if (i >= 0 && W.solidAt(i, LOW)) return true;
  for (const v of g.vehicles.list) { if (v.asleep || Math.abs(v.x - a.x) > v.rad + 1 || Math.abs(v.y - a.y) > v.rad + 1) continue; const [x, y] = v.toLocal(a.x - c * 0.42, a.y - s * 0.42); if (Math.abs(x) < v.def.L / 2 && Math.abs(y) < v.def.W / 2) return true; } return false;
}
// dos que se paran a charlar: cada uno a medio metro escaso del punto medio, cara a cara
export function talkSpots(g, a, b, gap = 0.94) {
  const W = g.world, d = dist(a.x, a.y, b.x, b.y) || 1, near = d < 3.6, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, c0 = W.nearestNav(a.x, a.y, 2), c1 = W.nearestNav(b.x, b.y, 2), ok = (x, y) => clear(W, x, y) && W.nearestNav(x, y, 1) >= 0; if (c0 < 0 || c1 < 0) return null;
  // lejos o con paredes por medio: va uno al sitio del otro
  if (!near || !W.navLine(c0, c1)) { const n = Math.atan2(-uy, -ux); for (let k = 0; k < 8; k++) { const t = n + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.75, x = b.x + Math.cos(t) * gap, y = b.y + Math.sin(t) * gap; if (ok(x, y) && W.navLine(W.nearestNav(x, y, 1), c1)) return [{ x, y }, { x: b.x, y: b.y }]; } return null; }
  for (const t of [0.5, 0.3, 0.7, 0.12, 0.88]) { const mx = a.x + ux * d * t, my = a.y + uy * d * t, h = gap / 2, P = [{ x: mx - ux * h, y: my - uy * h }, { x: mx + ux * h, y: my + uy * h }]; if (P.every((q) => ok(q.x, q.y))) return P; } return null;
}
