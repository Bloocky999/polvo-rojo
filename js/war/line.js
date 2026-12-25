// El frente: quién manda en cada punto de Karzhán. No hay cuadrícula de casillas: cada sitio (sectores, barrios, bases, posiciones sueltas y el
// terreno que alguien está pisando) tira hacia los suyos, más cuanto más cerca, y la línea pasa por donde se igualan. Sale de lo mismo que ya ven
// todos (Lib.view), así que cada máquina lo calcula por su cuenta. Lo usan el anfitrión, para decidir, y el mapa, para dibujarlo.
const D = Math.hypot, boxd = (r, x, y) => D(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
// peso y radio blando de cada cosa: con radio pequeño manda mucho de cerca y casi nada de lejos
const W = { capital: [2.2, 110], base: [1.5, 100], fabrica: [1, 90], pueblo: [1.1, 90], torre: [0.55, 80], fob: [1.5, 110], head: [0.9, 130], post: [0.1, 70], bar: [0.55, 34], gnd: [0.42, 60] };
export const GND = 240; // lado del trozo de terreno que se gana al pisarlo
// lo que Zeus ha pintado a mano: una rejilla de 200 m que manda sobre lo demás. Se guarda y se envía como texto, contando casillas iguales seguidas
export const ZC = 200, ZN = 64;
const PC = { s: null, F: null }, SG = { '+': 1, '-': -1, '.': 0 };
export function paintOf(t) { t = t || ''; if (PC.s === t) return PC.F; const F = new Int8Array(ZN * ZN); let k = 0; for (const m of t.matchAll(/(\d+)([+.-])/g)) { const n = +m[1], v = SG[m[2]]; if (v) F.fill(v, k, k + n); k += n; } PC.s = t; return (PC.F = F); }
export function packPaint(F) { let t = '', i = 0; while (i < F.length) { let j = i; while (j < F.length && F[j] === F[i]) j++; if (j < F.length || F[i]) t += (j - i) + (F[i] > 0 ? '+' : F[i] < 0 ? '-' : '.'); i = j; } return t; }
function tint(F, x, y) { const u = x / ZC - 0.5, v = y / ZC - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, i0 = i < 0 ? 0 : i, j0 = j < 0 ? 0 : j, i1 = i + 1 > ZN - 1 ? ZN - 1 : i + 1, j1 = j + 1 > ZN - 1 ? ZN - 1 : j + 1; return (F[j0 * ZN + i0] * (1 - a) + F[j0 * ZN + i1] * a) * (1 - b) + (F[j1 * ZN + i0] * (1 - a) + F[j1 * ZN + i1] * a) * b; }
// fuentes: [x, y, x1, y1, peso con signo (+ nuestro), radio²…] como números sueltos, para que el cálculo sea rápido
export function sources(V, T) {
  const L = [], add = (r, k, s, w = 1) => { if (s) L.push([r[0], r[1], r[2], r[3], W[k][0] * w * s, W[k][1]]); }, pt = (x, y) => [x, y, x, y], act = V.act || 0, C = V.fr && V.fr.bar && V.fr.bar.length ? V.fr : null;
  for (const p of rear(T)) add(pt(p[0], p[1]), 'head', 1); for (const q of V.i) { if (q.id > 1000) { add(pt(q.x, q.y), 'fob', 1); continue; } const S = T.secs[q.id - 1]; if (C && C.id === q.id && q.s) { for (const b of C.bar) add(b.r, 'bar', b.own ? 1 : -1, b.own ? 1 : 1 - 0.7 * (b.p || 0)); add(S.r, 'capital', -1, 1 - C.bar.filter((b) => b.own).length / C.bar.length * 1.25); continue; } add(S.r, S.t, q.s ? -1 : 1, q.s && act && act[0] === q.id ? 1 - 1.2 * act[1] : 1); }
  const G = new Set(V.gone || []); for (const p of T.posts) if (!p.sec && !G.has(p.id)) add(pt(p.x, p.y), 'post', -1); for (const [x, y, v] of V.gnd || []) add(pt((x + 0.5) * GND, (y + 0.5) * GND), 'gnd', v);
  if (V.zt) L.P = paintOf(V.zt); return L;
}
// la retaguardia: la carretera por la que se entró, del borde oeste a la primera base
function rear(T) { if (T.rear) return T.rear; const R = T.route(T.exits.w.x, T.exits.w.y, T.start.x, T.start.y, 'wheels') || [], L = [[20, T.exits.w.y]]; let d = 0; for (let i = 1; i < R.length; i++) { d += D(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); if (d > 420) { d = 0; L.push(R[i]); } } return (T.rear = L); }
// de -1 (suyo) a 1 (nuestro)
export function ctrl(L, x, y) { let a = 0, b = 0; for (const q of L) { const dx = x < q[0] ? q[0] - x : x > q[2] ? x - q[2] : 0, dy = y < q[1] ? q[1] - y : y > q[3] ? y - q[3] : 0, d = Math.sqrt(dx * dx + dy * dy) + q[5], k = d * d, w = q[4] / (k * k); if (w > 0) a += w; else b -= w; } const v = (a - b) / (a + b || 1), p = L.P ? tint(L.P, x, y) : 0; return p ? v * (1 - Math.abs(p)) + p : v; }
// una rejilla del campo sobre un cuadrado del mapa. Se calcula por filas, para no dar tirones, y se mueve poco a poco hacia lo nuevo
export class Field {
  constructor(x, y, size, n) { this.x = x; this.y = y; this.size = size; this.n = n; this.h = size / (n - 1); this.F = new Float32Array(n * n); this.G = new Float32Array(n * n); this.row = n; this.live = 0; this.L = null; this.ver = 0; }
  set(L) { this.next = L; if (this.row >= this.n) { this.L = L; this.row = 0; this.next = null; } }
  // rows: filas por llamada · k: cuánto se acerca lo dibujado a lo calculado
  step(rows, k) {
    const n = this.n, L = this.L; if (L && this.row < n) { for (let e = Math.min(n, this.row + rows), j = this.row; j < e; j++) for (let i = 0; i < n; i++) this.G[j * n + i] = ctrl(L, this.x + i * this.h, this.y + j * this.h); this.row = Math.min(n, this.row + rows); if (this.row >= n) { this.full = 1; if (this.next) { this.L = this.next; this.next = null; this.row = 0; } } }
    if (!this.full) return false; if (!this.live) { this.F.set(this.G); this.live = 1; this.ver++; return true; } let m = 0; const F = this.F, G = this.G; for (let i = 0; i < F.length; i++) { const d = G[i] - F[i]; if (d > 0.002 || d < -0.002) { F[i] += d * k; m = 1; } } if (m) this.ver++; return !!m;
  }
  // la línea del frente (campo = 0) en tramos seguidos: listas de [x, y] con lo nuestro siempre a la izquierda. skip: cuadro que dibuja otra rejilla
  lines(skip) {
    const n = this.n, F = this.F, h = this.h, P = new Map(), N = new Map(), out = [], pt = (e) => { let q = P.get(e); if (q) return q; const v = e & 1, c = e >> 1, i = c % n, j = (c / n) | 0, a = F[c], b = F[v ? c + n : c + 1], t = a / (a - b || 1e-9); q = [this.x + (i + (v ? 0 : t)) * h, this.y + (j + (v ? t : 0)) * h]; P.set(e, q); return q; }, seg = (a, b) => N.set(a, b);
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const c = j * n + i, a = F[c] > 0, b = F[c + 1] > 0, d = F[c + n + 1] > 0, e = F[c + n] > 0, m = (a ? 1 : 0) | (b ? 2 : 0) | (d ? 4 : 0) | (e ? 8 : 0); if (!m || m === 15) continue; if (skip) { const X = this.x + (i + 0.5) * h, Y = this.y + (j + 0.5) * h; if (X > skip[0] && X < skip[2] && Y > skip[1] && Y < skip[3]) continue; }
      const T = c * 2, R = (c + 1) * 2 + 1, B = (c + n) * 2, Q = c * 2 + 1; switch (m) { case 1: seg(T, Q); break; case 2: seg(R, T); break; case 3: seg(R, Q); break; case 4: seg(B, R); break; case 5: seg(T, Q); seg(B, R); break; case 6: seg(B, T); break; case 7: seg(B, Q); break; case 8: seg(Q, B); break; case 9: seg(T, B); break; case 10: seg(R, T); seg(Q, B); break; case 11: seg(R, B); break; case 12: seg(Q, R); break; case 13: seg(T, R); break; case 14: seg(Q, T); break; } }
    const head = new Set(N.values()), go = (s) => { const L = [pt(s)]; let e = s, k = 0; while (N.has(e) && k++ < 60000) { const q = N.get(e); N.delete(e); L.push(pt(q)); e = q; if (e === s) { L.loop = 1; break; } } if (L.length > 2) out.push(soft(L)); }; for (const s of [...N.keys()]) if (N.has(s) && !head.has(s)) go(s); for (const s of [...N.keys()]) if (N.has(s)) go(s); return out;
  }
}
// dos pasadas de recorte de esquinas
function soft(L) { const loop = L.loop; for (let k = 0; k < 2; k++) { const Q = loop ? [] : [L[0]], n = L.length; for (let i = 0; i < n - 1; i++) { const a = L[i], b = L[i + 1]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } if (loop) Q.push(Q[0]); else Q.push(L[n - 1]); L = Q; } L.loop = loop; return L; }
export const pct = (F) => { let n = 0; for (const v of F.F) if (v > 0) n++; return n / F.F.length; };
