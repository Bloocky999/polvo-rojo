// Piloto de las pruebas: lleva al operador por el territorio con los mandos normales (WASD), siguiendo la red de caminos y
// buscando paso con la rejilla táctica, como haría la IA. No toca su posición.
export function piloto(g, a = g.player.a, inp = g.inp) {
  const P = { L: [], i: 0, path: null, k: 0, t: 0, quieto: 0, atascos: 0, lx: a.x, ly: a.y, m: 0 };
  P.ir = (x, y) => { P.L = g.terr.route(a.x, a.y, x, y, 'foot') || [[x, y]]; P.i = 0; P.path = null; P.fin = false; return P; };
  P.paso = () => {
    const I = inp; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) I.keys.delete(k); I.keys.add('ShiftLeft'); P.m += Math.hypot(a.x - P.lx, a.y - P.ly); P.lx = a.x; P.ly = a.y; if (P.fin) return; P.t -= 1 / 60;
    while (P.i < P.L.length && Math.hypot(P.L[P.i][0] - a.x, P.L[P.i][1] - a.y) < (P.i === P.L.length - 1 ? 1.2 : 7)) { P.i++; P.path = null; } if (P.i >= P.L.length) { P.fin = true; return; }
    if (!P.path || P.t <= 0) { P.t = 1.2; const W = g.world, q = P.L[P.i]; let n = W.nearestNav(q[0], q[1], 10); const [tx, ty] = n >= 0 ? W.navXY(n) : q; P.path = W.findPath(a.x, a.y, tx, ty) || [[tx, ty]]; P.k = 0; if (Math.hypot(a.x - (P.sx ?? -9), a.y - (P.sy ?? -9)) < 0.4) { if (++P.quieto > 3) { P.atascos++; P.quieto = 0; P.i++; P.path = null; return; } } else P.quieto = 0; P.sx = a.x; P.sy = a.y; const d = g.doors.nearest(a.x, a.y, 1.6); if (d && !d.open && P.quieto) g.doors.toggle(d, a, true); }
    while (P.k < P.path.length - 1 && Math.hypot((P.path[P.k][0] ?? P.path[P.k].x) - a.x, (P.path[P.k][1] ?? P.path[P.k].y) - a.y) < 0.45) P.k++;
    const p = P.path[P.k], dx = (p[0] ?? p.x) - a.x, dy = (p[1] ?? p.y) - a.y, d = Math.hypot(dx, dy) || 1; if (dx / d > 0.35) I.keys.add('KeyD'); if (dx / d < -0.35) I.keys.add('KeyA'); if (dy / d > 0.35) I.keys.add('KeyS'); if (dy / d < -0.35) I.keys.add('KeyW'); I.wx = a.x + dx / d * 8; I.wy = a.y + dy / d * 8;
  };
  return P;
}
// nadie muere: sirve para medir y recorrer sin que la partida se acabe
export const inmortal = (a) => { a.health.hit = () => ({ pen: false, prot: '', part: 'thorax', dmg: 0 }); a.blast = () => {}; };
