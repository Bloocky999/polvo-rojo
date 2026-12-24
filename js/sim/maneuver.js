// Maniobras de un conductor de la IA: dar la vuelta o salir de un sitio estrecho con las marchas que haga falta (adelante, atrás, adelante…). Busca
// sobre posturas (sitio y rumbo) con los giros que el vehículo puede hacer de verdad y el contorno entero comprobado contra muros, trastos y otros
// vehículos, hasta enganchar la ruta mirando hacia donde sigue. Se usa al arrancar de espaldas a la ruta y cuando no se puede pasar.
import { angDiff, clamp, dist } from '../core/util.js';
import { near } from './spatial.js';
const S = 0.5, N = 104, STEP = 1.1, HN = 24, TAU = Math.PI * 2; // celda (m), lado de la rejilla en celdas, paso (m) y rumbos
const wrap = (h) => ((h % TAU) + TAU) % TAU;
// puntos de la ruta donde se puede enganchar, con el rumbo que lleva allí: [x, y, rumbo, tramo]
function hooks(v, P, from = 5, to = 25) { const G = []; let acc = 0, [px, py] = [v.x, v.y]; for (let k = P.i; k < P.L.length && acc < to; k++) { const [qx, qy] = P.L[k], l = dist(px, py, qx, qy); if (l < 0.05) continue; const h = Math.atan2(qy - py, qx - px); for (let d = 1; d <= l; d += 1.5) if (acc + d > from && acc + d < to) G.push([px + (qx - px) * d / l, py + (qy - py) * d / l, h, k]); acc += l; px = qx; py = qy; }
  if (!G.length && P.L.length) { const e = P.L[P.L.length - 1]; G.push([e[0], e[1], null, P.L.length - 1]); } return G; }
// distancia rodeando obstáculos desde cada celda hasta el enganche más cercano; pegado a los muros cuesta el doble, porque el vehículo no cabe
function field(B, G, x0, y0, w) {
  const F = new Float32Array(N * N).fill(1e4), near = new Uint8Array(N * N), r = Math.ceil(w / S), Qs = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (B[j * N + i]) for (let b = Math.max(0, j - r); b <= Math.min(N - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(N - 1, i + r); a++) near[b * N + a] = 1;
  const put = (d, k) => { const q = Math.round(d * 2); (Qs[q] || (Qs[q] = [])).push(k); }; for (const g of G) { const i = Math.floor((g[0] - x0) / S), j = Math.floor((g[1] - y0) / S); if (i >= 0 && j >= 0 && i < N && j < N && !B[j * N + i]) { F[j * N + i] = 0; put(0, j * N + i); } }
  for (let q = 0; q < Qs.length; q++) { const L = Qs[q]; if (L) for (let n = 0; n < L.length; n++) { const k = L[n], d = F[k]; if (Math.round(d * 2) < q) continue; const i = k % N, j = (k / N) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const u = i + a, w2 = j + b; if (u < 0 || w2 < 0 || u >= N || w2 >= N) continue; const m = w2 * N + u; if (B[m]) continue; const e = d + (a && b ? 0.707 : 0.5) * (near[m] ? 2 : 1); if (e < F[m] - 1e-4) { F[m] = e; put(e, m); } } } } return F;
}
// Devuelve una función: cada llamada avanza un trozo de la búsqueda (para no dar tirones) y da undefined hasta acabar; luego, la maniobra o null.
export function plan(V, v) {
  const P = v.pilot, W = V.g.world, D = v.def, G = hooks(v, P); if (!G.length || D.drive.kind === 'tracks') return null; const x0 = v.x - N * S / 2, y0 = v.y - N * S / 2, B = new Uint8Array(N * N), cars = V.list.filter((u) => u !== v && !u.asleep && !u.away && dist(u.x, u.y, v.x, v.y) < N * S * 0.75);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let b = 0; for (const [a, c] of [[0.12, 0.12], [0.38, 0.12], [0.25, 0.25], [0.12, 0.38], [0.38, 0.38]]) { const k = W.idx(x0 + i * S + a, y0 + j * S + c); if (k < 0 ? !v.edge : V.solid(W, k, D)) { b = 1; break; } } if (!b) for (const u of cars) { const [lx, ly] = u.toLocal(x0 + (i + 0.5) * S, y0 + (j + 0.5) * S); if (Math.abs(lx) < u.def.L / 2 + 0.2 && Math.abs(ly) < u.def.W / 2 + 0.2) { b = 1; break; } } B[j * N + i] = b; }
  if (V.g.mines && !(v.driver && v.driver.team)) for (const m of V.g.mines.list) if (m.st === 1) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = Math.floor((m.x - x0) / S) + i, b = Math.floor((m.y - y0) / S) + j; if (a >= 0 && b >= 0 && a < N && b < N) B[b * N + a] = 1; }
  // contorno del vehículo, cada medio metro
  const O = [], l2 = D.L / 2 + 0.12, w2 = D.W / 2 + 0.12; for (let u = -l2; u <= l2 + 0.01; u += (2 * l2) / Math.ceil((2 * l2) / 0.5)) O.push([u, -w2], [u, w2]); for (let u = -w2 + 0.5; u < w2; u += 0.5) O.push([-l2, u], [l2, u]);
  const hits = (x, y, h) => { const c = Math.cos(h), s = Math.sin(h); let n = 0; for (const z of [1, 0.85, 0.7]) { for (const [a, b] of O) { const i = Math.floor((x + z * (c * a - s * b) - x0) / S), j = Math.floor((y + z * (s * a + c * b) - y0) / S); if (i < 0 || j < 0 || i >= N || j >= N) return 999; n += B[j * N + i]; } if (!n) return 0; } return n; }, n0 = hits(v.x, v.y, v.h); // pegado a algo desde el principio: vale mientras no vaya a más
  const kMax = Math.tan(D.drive.steer || 0.55) / D.wb * 0.8, seen = new Map(), key = (x, y, h, d) => (Math.floor((x - x0) / 0.8) * 256 + Math.floor((y - y0) / 0.8)) * HN * 2 + (Math.round(wrap(h) / TAU * HN) % HN) * 2 + (d > 0 ? 1 : 0), FD = field(B, G, x0, y0, D.W / 2), H = (x, y, h) => { const i = Math.floor((x - x0) / S), j = Math.floor((y - y0) / S), fd = i < 0 || j < 0 || i >= N || j >= N ? 1e4 : FD[j * N + i]; let b = 1e9; for (const g of G) { const d = dist(x, y, g[0], g[1]) + (g[2] === null ? 0 : Math.abs(angDiff(g[2], h)) * 1.7); if (d < b) b = d; } return Math.max(b, fd < 1e4 ? fd * 0.98 : b + 20); };
  const Q = [], push = (n) => { let k = Q.length; Q.push(n); while (k > 0) { const p = (k - 1) >> 1; if (Q[p].f <= n.f) break; Q[k] = Q[p]; k = p; } Q[k] = n; }, pop = () => { const r = Q[0], n = Q.pop(); if (Q.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= Q.length) break; if (c + 1 < Q.length && Q[c + 1].f < Q[c].f) c++; if (Q[c].f >= n.f) break; Q[k] = Q[c]; k = c; } Q[k] = n; } return r; };
  push({ x: v.x, y: v.y, h: v.h, g: 0, f: H(v.x, v.y, v.h), d: 0, s: 0, c: n0, p: null }); let end = null, it = 0; const step = (max) => { let c0 = 0;
  while (Q.length && it < 8000) { if (c0++ >= max) return undefined; it++;
    const n = pop(), k0 = key(n.x, n.y, n.h, n.d); if (n.p && seen.get(k0) < n.g - 1e-6) continue; if (n.d > 0) { const g = G.find((q) => dist(n.x, n.y, q[0], q[1]) < 1.7 && (q[2] === null || Math.abs(angDiff(q[2], n.h)) < 0.42)); if (g) { end = n; end.k = g[3]; break; } }
    for (const d of [1, -1]) for (const s of [0, -1, 1, -0.5, 0.5]) { const k = s * kMax, hm = n.h + k * STEP * d / 2, x = n.x + Math.cos(hm) * STEP * d, y = n.y + Math.sin(hm) * STEP * d, h = n.h + k * STEP * d, c = hits(x, y, h); if (c && (c >= 999 || c > n.c || (c === n.c && n.p) || dist(x, y, v.x, v.y) > 4)) continue;
      const g = n.g + STEP * (d < 0 ? 1.45 : 1) + (n.d && n.d !== d ? 3.2 : 0) + Math.abs(s - n.s) * 0.18, K = key(x, y, h, d), o = seen.get(K); if (o !== undefined && o <= g) continue; seen.set(K, g); push({ x, y, h, g, f: g + H(x, y, h) * 1.5, d, s, c, p: n }); } }
  return finish(); }, finish = () => {
  if (!end) return null; const L = []; for (let n = end; n; n = n.p) L.push(n); L.reverse(); const T = []; for (const n of L.slice(1)) { const t = T[T.length - 1]; if (!t || t.d !== n.d) T.push({ d: n.d, p: [[(n.p || n).x, (n.p || n).y], [n.x, n.y]] }); else t.p.push([n.x, n.y]); } return { T, k: end.k, i: 0, j: 0, t: 0, slow: 0 }; }; return step;
}
// sigue la maniobra. Devuelve true mientras dure
export function follow(V, v, dt) {
  const P = v.pilot, M = P.man, C = v.ctl, T = M.T[M.i]; C.hand = 0; C.brake = 0; if (!T) { P.i = Math.max(P.i, M.k); P.man = null; P.blk = 0; P.stuck = 0; P.st = undefined; P.dn = 0; return false; } M.t += dt; if (M.t > 45) { P.man = null; return false; }
  const e = T.p[T.p.length - 1], last = M.i === M.T.length - 1; { const at = (k) => dist(T.p[k][0], T.p[k][1], v.x, v.y); let n = M.n || 0; for (let k = n; k < Math.min(T.p.length, n + 5); k++) if (at(k) < at(n)) n = k; M.n = n; const see = 1.5 + Math.abs(v.vf) * 0.35; M.j = Math.max(M.j, n); while (M.j < T.p.length - 1 && at(M.j) < see) M.j++; if (at(n) > 1.8) { P.man = null; P.need = 1; P.manN = V.g.time; return false; } } // se ha salido de lo previsto: lo piensa otra vez
  const [tx, ty] = T.p[M.j], [lx, ly] = v.toLocal(tx, ty), l2 = lx * lx + ly * ly, past = M.j === T.p.length - 1 && (dist(e[0], e[1], v.x, v.y) < 0.55 || lx * T.d < 0.12), left = dist(e[0], e[1], v.x, v.y);
  if (past) { if (last) { M.i++; return true; } C.thr = 0; C.brake = 1; if (Math.abs(v.vf) < 0.25) { M.i++; M.j = 0; M.n = 0; M.set = 0; } return true; }
  C.steer = clamp(Math.atan((2 * ly / Math.max(0.6, l2)) * v.def.wb) / (v.def.drive.steer || 0.55), -1, 1);
  // gente nuestra o vecinos por donde va a pasar: espera a que se aparten
  { const q = T.d * (v.def.L / 2 + 0.9), c = v.cos, s = v.sin; for (const o of [-0.8, 0, 0.8]) for (const a of near(V.g, v.x + c * q - s * o, v.y + s * q + c * o, 0.9)) if (a.alive && a.veh !== v && !a.trans && (a.team === v.driver.team || a.team === 2)) { C.thr = 0; C.brake = 1; return true; } }
  if ((M.set = (M.set || 0) + dt) < 0.35 && Math.abs(v.vf) < 0.4) { C.thr = 0; C.brake = 0.6; return true; } // primero gira el volante
  const want = clamp(0.9 + left * 0.5, last ? 2.2 : 0.9, T.d > 0 ? 5 - 2.9 * Math.abs(C.steer) : 2.4), sp = v.vf * T.d; C.thr = sp < want ? clamp((want - sp) * 0.5, 0.2, 0.75) * T.d : 0; if (sp > want + 0.5) C.brake = 0.4;
  M.rub = Math.max(0, (M.rub || 0) + (v.hitWall ? 0.05 : -dt * 0.25)); if (M.rub > 0.13 && (P.rubs = (P.rubs || 0) + 1) < 7) { P.man = null; P.need = 1; P.manN = V.g.time; C.thr = 0; C.brake = 1; return true; } // roza: otra marcha
  M.slow = Math.abs(v.vf) < 0.18 ? M.slow + dt : 0; if (M.slow > 1.8) { P.man = null; P.jams += 0.5; P.manN = V.g.time + 0.5; } return true;
}
