// Dibuja los volúmenes de humo.js: sube a la gráfica cuánto hay en cada sitio y hacia dónde va, y VOL_FS le da bulto. Cada pared corta el humo justo por
// donde está (las celdas del dibujo son de un cuarto de metro y solo toman de las que se comunican con ellas).
import { VOL_VS, VOL_FS } from './shaders.js';
import { N, E, F, STEP } from '../sim/humo.js';
const PX = window.PIXI, LOOK = { humo: [0, 3.3, 2.7], cs: [0.5, 1.35, 2.2], polvo: [1, 1.7, 1.9] }, TALL = N * E; // tinte, lo que tapa, altura
let NOISE = null; // ruido que se repite sin costura: cuatro juegos de bultos, calculado una vez
function noise() {
  if (NOISE) return NOISE; const S = 256, A = new Uint8Array(S * S * 4); let sd = 77; const r = () => ((sd = Math.imul(sd, 1664525) + 1013904223 >>> 0) / 4294967296);
  for (let ch = 0; ch < 4; ch++) { const O = new Float32Array(S * S); let am = 1, tot = 0; for (let g = ch === 0 ? 5 : ch === 1 ? 9 : 14, o = 0; o < 4; o++, g *= 2) { const X = [], Y = []; for (let i = 0; i < g * g; i++) { X.push(r()); Y.push(r()); } const c = S / g; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const cx = Math.floor(x / c), cy = Math.floor(y / c), fx = x / c, fy = y / c; let m = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = cx + i, b = cy + j, k = ((b + g) % g) * g + ((a + g) % g), dx = a + X[k] - fx, dy = b + Y[k] - fy, d = dx * dx + dy * dy; if (d < m) m = d; } O[y * S + x] += am * Math.max(0, 1 - m * 0.95); } tot += am; am *= 0.5; } let lo = 9, hi = -9; for (const v of O) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < S * S; i++) A[i * 4 + ch] = Math.round((O[i] - lo) / (hi - lo) * 255); }
  NOISE = PX.Texture.fromBuffer(A, S, S, { format: PX.FORMATS.RGBA, type: PX.TYPES.UNSIGNED_BYTE, scaleMode: PX.SCALE_MODES.LINEAR, mipmap: PX.MIPMAP_MODES.POW2, wrapMode: PX.WRAP_MODES.REPEAT, alphaMode: PX.ALPHA_MODES.NPM }); return NOISE;
}
const tex = (A) => PX.Texture.fromBuffer(A, F, F, { format: PX.FORMATS.RGBA, type: PX.TYPES.UNSIGNED_BYTE, scaleMode: PX.SCALE_MODES.LINEAR, mipmap: PX.MIPMAP_MODES.OFF, alphaMode: PX.ALPHA_MODES.NPM });
class Cloud {
  constructor(v, R) {
    this.v = v; this.A = [new Uint8Array(F * F * 4), new Uint8Array(F * F * 4)]; for (const a of this.A) for (let i = 0; i < a.length; i += 4) a[i + 1] = a[i + 2] = 128; this.T = this.A.map(tex); this.rect = [[v.x0, v.y0, TALL, 0], [v.x0, v.y0, TALL, 0]]; this.cur = 0; this.n = -1; this.I = new Int32Array(F * F * 4); this.Wt = new Float32Array(F * F * 4); const [ti, sg, h] = LOOK[v.kind];
    this.sh = PX.Shader.from(VOL_VS, VOL_FS, { uA: this.T[0], uB: this.T[1], uN: noise(), uRA: this.rect[0], uRB: this.rect[1], uK: 0, uT: 0, uTint: ti, uSig: sg, uTall: h, uCc: [0, 0], uSn: [0, 0, 1], uS: 4 }); this.g = new PX.Geometry().addAttribute('aVertexPosition', new Float32Array(8), 2).addAttribute('aUv', new Float32Array(8), 2).addIndex([0, 1, 2, 0, 2, 3]); this.m = new PX.Mesh(this.g, this.sh); R.vol.addChild(this.m);
  }
  // de qué celdas toma cada punto del dibujo, sin mezclar lo que hay a los dos lados de una pared
  weights() {
    const v = this.v, W = v.H.g.world, fr = v.free, R = v.R, L = v.L, I = this.I, P = this.Wt, b = v.box, i0 = Math.max(0, (b[0] - 3) * 2), j0 = Math.max(0, (b[1] - 3) * 2), i1 = Math.min(F - 1, (b[2] + 4) * 2), j1 = Math.min(F - 1, (b[3] + 4) * 2); this.wb = [i0, j0, i1, j1];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = (j * F + i) * 4, ci = i >> 1, cj = j >> 1, c = cj * N + ci, sx = i & 1 ? 1 : -1, sy = j & 1 ? N : -N; P[o] = P[o + 1] = P[o + 2] = P[o + 3] = 0; I[o] = c; if (ci < 1 || cj < 1 || ci > N - 2 || cj > N - 2) continue; const n = W.idx(v.x0 + (i + 0.5) * E / 2, v.y0 + (j + 0.5) * E / 2), wall = n >= 0 && W.solidAt(n, 2); if (!fr[c]) { if (wall) continue; let t = 0; for (const [k, d] of [[1, 1], [2, -1], [3, N]]) if (fr[c + d]) { I[o + k] = c + d; P[o + k] = 1; t++; } if (fr[c - N]) { I[o] = c - N; P[o] = 1; t++; } if (t) for (let k = 0; k < 4; k++) P[o + k] /= t; continue; }
      const ax = sx > 0 ? R[c] : R[c - 1], ay = sy > 0 ? L[c] : L[c - N], X = c + sx, Y = c + sy, Z = X + sy, xy = (ax && (sy > 0 ? L[X] : L[X - N])) || (ay && (sx > 0 ? R[Y] : R[Y - 1])); I[o + 1] = X; I[o + 2] = Y; I[o + 3] = Z; P[o] = 0.5625; P[o + 1] = ax ? 0.1875 : 0; P[o + 2] = ay ? 0.1875 : 0; P[o + 3] = xy ? 0.0625 : 0; const t = P[o] + P[o + 1] + P[o + 2] + P[o + 3]; for (let k = 0; k < 4; k++) P[o + k] /= t; }
  }
  push() {
    const v = this.v; if (v.n === this.n && v.nw === this.nw) return; if (v.nw !== this.nw || v.x0 !== this.ox || v.y0 !== this.oy || !this.wb || this.grow !== v.box.join()) { this.nw = v.nw; this.ox = v.x0; this.oy = v.y0; this.grow = v.box.join(); this.weights(); } this.n = v.n; this.cur ^= 1; const A = this.A[this.cur], D = v.D, U = v.U, V = v.V, I = this.I, P = this.Wt, old = (this.ob = this.ob || [0, 0])[this.cur]; if (old) for (let j = old[1]; j <= old[3]; j++) for (let o = (j * F + old[0]) * 4, e = (j * F + old[2]) * 4; o <= e; o += 4) A[o] = 0; const [i0, j0, i1, j1] = this.wb; this.ob[this.cur] = this.wb;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = (j * F + i) * 4; let d = 0; for (let k = 0; k < 4; k++) { const w = P[o + k]; if (w) d += D[I[o + k]] * w; } const c = (j >> 1) * N + (i >> 1); A[o] = Math.min(255, Math.sqrt(d / 4) * 255); A[o + 1] = Math.max(0, Math.min(255, 128 + U[c] * 32)); A[o + 2] = Math.max(0, Math.min(255, 128 + V[c] * 32)); A[o + 3] = 255; }
    this.T[this.cur].baseTexture.update(); this.rect[this.cur] = [v.x0, v.y0, TALL, 0];
  }
  render(g, acc, S) {
    this.push(); const v = this.v, u = this.sh.uniforms, a = this.cur ^ 1, b = v.box, V = g.renderer.view0; if (b[2] < 0 || !V) { this.m.visible = false; return; } const m = 1.6, x0 = Math.max(V.x0, v.x0 + b[0] * E - m), y0 = Math.max(V.y0, v.y0 + b[1] * E - m), x1 = Math.min(V.x0 + V.vw, v.x0 + (b[2] + 1) * E + m), y1 = Math.min(V.y0 + V.vh, v.y0 + (b[3] + 1) * E + m); this.m.visible = x1 > x0 && y1 > y0; if (!this.m.visible) return;
    const Q = [x0, y0, x1, y0, x1, y1, x0, y1]; for (const k of ['aVertexPosition', 'aUv']) { const B = this.g.getBuffer(k); B.data.set(Q); B.update(); } u.uA = this.T[a]; u.uB = this.T[this.cur]; u.uRA = this.rect[a]; u.uRB = this.rect[this.cur]; u.uK = Math.min(1, acc / STEP); u.uT = g.time; u.uCc = [V.x0 + V.vw / 2, V.y0 + V.vh / 2]; const s = (g.env && g.env.sun) || [0.4, -0.3, 0.8]; u.uSn = [s[0], s[1], s[2]]; u.uS = S;
  }
  destroy() { this.m.destroy(); this.g.destroy(); for (const t of this.T) t.destroy(true); }
}
export class HumoView {
  constructor(g) { this.g = g; this.M = new Map(); this.can = new Map(); }
  render() {
    const g = this.g, H = g.humo, R = g.renderer; if (!H || !R.vol) return; if (!H.L.length && !this.M.size) { R.volOn = false; return; } for (const [v, c] of this.M) if (!H.L.includes(v)) { c.destroy(); this.M.delete(v); } const S = { baja: 2, media: 3, alta: 5, ultra: 7 }[R.qName] || 4; for (const v of H.L) { let c = this.M.get(v); if (!c) this.M.set(v, (c = new Cloud(v, R))); c.render(g, H.acc, S); } R.volOn = [...this.M.values()].some((c) => c.m.visible);
  }
}
