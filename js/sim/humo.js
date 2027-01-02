// Humo y gas de verdad: un volumen repartido en celdas de medio metro que empuja, se reparte y se cuela. Donde hay mucho se expande deprisa y donde queda
// poco se para, así que en un cuarto cerrado se vuelve espeso, y si se abre la puerta sale por ella al pasillo. Lo paran paredes, puertas y cristales; fuera
// lo lleva el viento, que lo hace rodear las casas. Quien pasa corriendo lo arrastra, una bala abre un hilo por el que se ve un momento y una explosión hace
// un hueco. Cada máquina calcula el suyo con los mismos datos. La vista (hides, en fires.js) y el ahogo (gas.js) salen de aquí.
//   kinds: humo tapa la vista · cs hace llorar · polvo lo que levanta una explosión, solo se ve
import { clamp } from '../core/util.js';
export const N = 64, E = 0.5, F = 128, STEP = 1 / 15; // celdas por lado, metros por celda, celdas del dibujo por lado, segundos por paso
const NN = N * N, MAXV = 3.4, DUST = 3;
export const KINDS = { humo: { T: 58, out: 14 }, cs: { T: 42, out: 14 }, polvo: { T: 9, out: 7 } };
const vec = (x, y, t) => [Math.sin(y * 0.55 + t * 0.31) + 0.6 * Math.sin(y * 1.27 - t * 0.47 + x * 0.4), Math.sin(x * 0.61 - t * 0.27) + 0.6 * Math.sin(x * 1.13 + t * 0.39 + y * 0.5)];
class Vol {
  constructor(H, x, y, kind) {
    this.H = H; this.kind = kind; this.K = KINDS[kind]; this.x0 = Math.round(x / E) * E - N * E / 2; this.y0 = Math.round(y / E) * E - N * E / 2; this.D = new Float32Array(NN); this.B = new Float32Array(NN); this.U = new Float32Array(NN); this.V = new Float32Array(NN); this.free = new Uint8Array(NN); this.R = new Uint8Array(NN); this.L = new Uint8Array(NN); this.roof = new Uint8Array(NN);
    this.src = []; this.t = 0; this.end = 0; this.mass = 0; this.n = 0; this.tm = -9; this.box = [N, N, 0, 0]; this.seen = [1e9, 1e9, -1e9, -1e9]; this.wall = new Uint8Array(NN); this.at0 = [this.x0, this.y0];
  }
  cell(x, y) { const i = Math.floor((x - this.x0) / E), j = Math.floor((y - this.y0) / E); return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? -1 : j * N + i; }
  // lo que entra de un sitio: casi todo de golpe y el resto poco a poco
  add(x, y, mass, dur, T) { let c = this.cell(x, y); this.walls(true, x, y); if (c >= 0 && !this.free[c]) for (const d of [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1]) if (this.free[c + d]) { c += d; break; } this.src.push({ x: this.x0 + (c % N + 0.5) * E, y: this.y0 + (Math.floor(c / N) + 0.5) * E, m: mass, t: 0, d: dur }); this.end = Math.max(this.end, this.t + (T ?? this.K.T)); }
  // qué celdas están libres y cuáles se comunican. Se vuelve a mirar cada poco, por si abren una puerta o se rompe algo
  walls(all, x, y) {
    const W = this.H.g.world, b = this.box, m = 5; let i0 = Math.max(0, b[0] - m), j0 = Math.max(0, b[1] - m), i1 = Math.min(N - 1, b[2] + m), j1 = Math.min(N - 1, b[3] + m); if (all) { const i = Math.floor((x - this.x0) / E), j = Math.floor((y - this.y0) / E), r = 8; i0 = Math.max(0, Math.min(i0, i - r)); j0 = Math.max(0, Math.min(j0, j - r)); i1 = Math.min(N - 1, Math.max(i1, i + r)); j1 = Math.min(N - 1, Math.max(j1, j + r)); } this.tm = this.t;
    const ok = (X, Y) => { const n = W.idx(X, Y); return n < 0 || !W.solidAt(n, 2); } /* pasa por encima de los muebles */, x0 = this.x0, y0 = this.y0, fr = this.free; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = x0 + (i + 0.5) * E, Y = y0 + (j + 0.5) * E, c = j * N + i, n = W.idx(X, Y); fr[c] = ok(X, Y) ? 1 : 0; this.roof[c] = n >= 0 && W.roofed(X, Y) ? 1 : 0; }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = x0 + (i + 0.5) * E, Y = y0 + (j + 0.5) * E, c = j * N + i, f = fr[c]; this.R[c] = f && i < N - 1 && fr[c + 1] && ok(X + 0.125, Y) && ok(X + 0.25, Y) && ok(X + 0.375, Y) ? 1 : 0; this.L[c] = f && j < N - 1 && fr[c + N] && ok(X, Y + 0.125) && ok(X, Y + 0.25) && ok(X, Y + 0.375) ? 1 : 0; } this.nw = (this.nw || 0) + 1;
  }
  // si el viento se lo lleva, la ventana va detrás
  follow() {
    const b = this.box, cx = (b[0] + b[2]) / 2 - N / 2, cy = (b[1] + b[3]) / 2 - N / 2, dx = Math.abs(cx) > 9 ? Math.round(cx) : 0, dy = Math.abs(cy) > 9 ? Math.round(cy) : 0; if (!dx && !dy) return; for (const k of ['D', 'U', 'V']) { const A = this[k], Z = new Float32Array(NN); for (let j = 0; j < N; j++) { const J = j + dy; if (J < 0 || J >= N) continue; for (let i = 0; i < N; i++) { const I = i + dx; if (I >= 0 && I < N) Z[j * N + i] = A[J * N + I]; } } this[k] = Z; }
    this.x0 += dx * E; this.y0 += dy * E; this.box = [Math.max(0, b[0] - dx), Math.max(0, b[1] - dy), Math.min(N - 1, b[2] - dx), Math.min(N - 1, b[3] - dy)]; this.walls();
  }
  step(dt) {
    this.t += dt; const g = this.H.g, D = this.D, B = this.B, U = this.U, V = this.V, fr = this.free, R = this.R, L = this.L, w = g.wind || [0.5, 0.2];
    for (const s of this.src) { const c = this.cell(s.x, s.y), a = s.t; s.t += dt; const q = (u) => { const k = Math.min(1, u / s.d); return 1 - (1 - k) ** 3; }, m = s.m * (q(s.t) - q(a)) / (E * E); if (c < 0) continue; const C = [c, c + 1, c - 1, c + N, c - N].filter((z) => fr[z]); for (const z of C) D[z] += m / C.length; const i = c % N, j = (c / N) | 0; this.box = [Math.min(this.box[0], i - 1), Math.min(this.box[1], j - 1), Math.max(this.box[2], i + 1), Math.max(this.box[3], j + 1)]; } this.src = this.src.filter((s) => s.t < s.d);
    if (this.t - this.tm > 0.7) this.walls(); let [i0, j0, i1, j1] = this.box; i0 = Math.max(1, i0 - 2); j0 = Math.max(1, j0 - 2); i1 = Math.min(N - 2, i1 + 2); j1 = Math.min(N - 2, j1 + 2); if (i1 < i0) return;
    // la presión: cuanto más hay, más empuja. Varias pasadas cortas para que no se desboque
    const P = 6, k0 = dt / P / (E * E), hv = this.hv || (this.hv = new Float32Array(NN)); for (let p = 0; p < P; p++) {
      for (let j = j0 - 1; j <= j1 + 1; j++) for (let c = j * N + i0 - 1, e = j * N + i1 + 1; c <= e; c++) { const d = D[c], u = clamp((d - 0.42) / 0.8, 0, 1); hv[c] = 0.07 + 4.6 * u * u * (3 - 2 * u); }
      for (let j = j0; j <= j1; j++) for (let c = j * N + i0, e = j * N + i1; c <= e; c++) { if (!fr[c]) { B[c] = 0; continue; } const d = D[c], h = hv[c]; let q = 0; if (R[c]) q += (D[c + 1] - d) * Math.max(h, hv[c + 1]); if (R[c - 1]) q += (D[c - 1] - d) * Math.max(h, hv[c - 1]); if (L[c]) q += (D[c + N] - d) * Math.max(h, hv[c + N]); if (L[c - N]) q += (D[c - N] - d) * Math.max(h, hv[c - N]); B[c] = d + q * k0; }
      for (let j = j0; j <= j1; j++) D.set(B.subarray(j * N + i0, j * N + i1 + 1), j * N + i0); }
    // las corrientes: el viento fuera, remolinos en todas partes y lo que remueve la gente
    const wx = w[0] * 0.34, wy = w[1] * 0.34, rel = Math.min(1, dt * 1.5), t = this.t; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * N + i; if (!fr[c]) { U[c] = V[c] = 0; continue; } const o = this.roof[c] ? 0 : 1, [a, b] = vec(this.x0 + i * E, this.y0 + j * E, t), z = 0.13 + 0.1 * o; U[c] += (wx * o + a * z - U[c]) * rel; V[c] += (wy * o + b * z - V[c]) * rel; }
    for (const a of g.actors) { if (!a.alive || a.gone || a.veh || a.asleep) continue; const sp = Math.hypot(a.vx, a.vy); if (sp > 0.5) this.drag(a.x, a.y, a.vx * 0.85, a.vy * 0.85, 0.75); } for (const v of (g.vehicles && g.vehicles.list) || []) if (!v.asleep && v.speed > 1) this.drag(v.x, v.y, v.vx * 0.8, v.vy * 0.8, v.def.W * 0.75);
    // y el humo, con ellas: lo que sale de una celda entra en la de al lado
    const q = dt / E; B.set(D); for (let j = j0 - 1; j <= j1; j++) for (let i = i0 - 1; i <= i1; i++) { const c = j * N + i; if (R[c]) { const u = (U[c] + U[c + 1]) * 0.5, f = (u > 0 ? D[c] : D[c + 1]) * u * q; B[c] -= f; B[c + 1] += f; } if (L[c]) { const u = (V[c] + V[c + N]) * 0.5, f = (u > 0 ? D[c] : D[c + N]) * u * q; B[c] -= f; B[c + N] += f; } } const left = this.end - this.t, out = left < this.K.out ? clamp(1.7 / Math.max(0.6, left), 0, 2) * 0.55 : 0.004, k1 = Math.exp(-dt * out), k2 = Math.exp(-dt * (out + 0.006));
    let m = 0, a0 = N, b0 = N, a1 = -1, b1 = -1; for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) { const c = j * N + i; let d = B[c] * (this.roof[c] ? k1 : k2); if (d < 0.004 || i < 1 || j < 1 || i > N - 2 || j > N - 2) d = 0; D[c] = d; if (d > 0) { m += d; if (i < a0) a0 = i; if (i > a1) a1 = i; if (j < b0) b0 = j; if (j > b1) b1 = j; } } this.mass = m * E * E; this.box = [a0, b0, a1, b1]; this.n++; if (a1 >= 0) this.follow();
  }
  each(x, y, r, f) { const i0 = Math.max(1, Math.floor((x - r - this.x0) / E)), i1 = Math.min(N - 2, Math.floor((x + r - this.x0) / E)), j0 = Math.max(1, Math.floor((y - r - this.y0) / E)), j1 = Math.min(N - 2, Math.floor((y + r - this.y0) / E)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * N + i; if (!this.free[c]) continue; const X = this.x0 + (i + 0.5) * E - x, Y = this.y0 + (j + 0.5) * E - y, d = Math.hypot(X, Y); if (d < r) f(c, X, Y, d); } }
  drag(x, y, vx, vy, r) { const s = Math.hypot(vx, vy), k = s > MAXV ? MAXV / s : 1; this.each(x, y, r, (c, X, Y, d) => { const q = 1 - d / r * 0.5; this.U[c] += (vx * k + X / (d + 0.1) * 0.35 - this.U[c]) * q; this.V[c] += (vy * k + Y / (d + 0.1) * 0.35 - this.V[c]) * q; }); }
  blast(x, y, r) { this.each(x, y, r, (c, X, Y, d) => { const q = 1 - d / r; this.D[c] *= Math.min(1, (d / r) ** 1.3 + 0.04); this.U[c] = X / (d + 0.1) * MAXV * q; this.V[c] = Y / (d + 0.1) * MAXV * q; }); }
  // el hilo que deja una bala
  shot(x, y, dx, dy) { const b = this.box, W = this.H.g.world; if (b[2] < 0) return; let was = -1; for (let s = 0.3; s < 34; s += 0.3) { const X = x + dx * s, Y = y + dy * s, n = W.idx(X, Y); if (n >= 0 && W.solidAt(n, 1.3)) break; const c = this.cell(X, Y); if (c < 0 || c === was) continue; was = c; if (!this.D[c]) continue; this.D[c] *= 0.5; const e = ((X - this.x0) / E % 1 - 0.5) * -dy + ((Y - this.y0) / E % 1 - 0.5) * dx > 0 ? -1 : 1; this.U[c] = -dy * e * 1.5 + dx * 0.9; this.V[c] = dx * e * 1.5 + dy * 0.9; } }
  val(x, y) { const u = (x - this.x0) / E - 0.5, v = (y - this.y0) / E - 0.5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 0; const c = this.cell(x, y), a = u - i, b = v - j, D = this.D, o = j * N + i; if (c < 0) return 0; if (!this.free[c]) return Math.max(D[o], D[o + 1], D[o + N], D[o + N + 1]); return Math.max(D[c] * 0.6, (D[o] * (1 - a) + D[o + 1] * a) * (1 - b) + (D[o + N] * (1 - a) + D[o + N + 1] * a) * b); }
  // humo que hay entre dos puntos: metros de humo de espesor normal
  depth(ax, ay, bx, by, lim) {
    const b = this.box; if (b[2] < 0) return 0; const X0 = this.x0 + b[0] * E, Y0 = this.y0 + b[1] * E, X1 = this.x0 + (b[2] + 1) * E, Y1 = this.y0 + (b[3] + 1) * E, dx = bx - ax, dy = by - ay; let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[ax, dx, X0, X1], [ay, dy, Y0, Y1]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return 0; continue; } let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return 0; }
    const l = Math.hypot(dx, dy) * (t1 - t0), n = Math.max(1, Math.ceil(l / 0.5)), h = l / n; let q = 0; for (let k = 0; k < n; k++) { const t = t0 + (t1 - t0) * (k + 0.5) / n; const c = this.cell(ax + dx * t, ay + dy * t); if (c >= 0) { q += Math.min(1.5, this.D[c]) * h; if (q > lim) return q; } } return q;
  }
}
export class Humo {
  constructor(g) { this.g = g; g.humo = this; this.L = []; this.acc = 0; }
  // echa humo en un sitio. Si ya hay una nube del mismo tipo al lado, se suma a ella. m: metros cuadrados que llena
  add(kind, x, y, m, dur = 9, T) { let v = this.L.find((q) => q.kind === kind && Math.abs(x - q.x0 - N * E / 2) < 7.5 && Math.abs(y - q.y0 - N * E / 2) < 7.5); if (!v) { v = new Vol(this, x, y, kind); this.L.push(v); } v.add(x, y, m, dur, T); return v; }
  // el polvo de una explosión. No cambia nada del juego, así que de lejos o con mucho en marcha se ahorra
  dust(x, y, m) { const g = this.g, V = g.viewer || (g.player && g.player.a); if (!V || Math.hypot(V.x - x, V.y - y) > 45 || this.L.filter((v) => v.kind === 'polvo').length >= DUST) return; this.add('polvo', x, y, m, 1.1); }
  update(dt) { if (!this.L.length) { this.acc = 0; return; } this.acc += dt; let n = 0; while (this.acc >= STEP && n++ < 4) { this.acc -= STEP; for (const v of this.L) v.step(STEP); const k = this.L.length; this.L = this.L.filter((v) => v.src.length || (v.mass > 1.2 && v.t < v.end + 5)); if (k !== this.L.length && !this.L.some((v) => v.kind === 'humo')) this.g.fires.haze(); } if (this.acc > STEP) this.acc = 0; }
  at(x, y, kind) { let m = 0; for (const v of this.L) if (v.kind === kind) m = Math.max(m, v.val(x, y)); return m; }
  depth(ax, ay, bx, by, kind, lim = 9) { let q = 0; for (const v of this.L) if (v.kind === kind) { q += v.depth(ax, ay, bx, by, lim); if (q > lim) break; } return q; }
  has(kind) { return this.L.some((v) => v.kind === kind); }
  blast(x, y, r) { for (const v of this.L) v.blast(x, y, r); }
  shot(x, y, ang) { if (this.L.length) for (const v of this.L) v.shot(x, y, Math.cos(ang), Math.sin(ang)); }
}
