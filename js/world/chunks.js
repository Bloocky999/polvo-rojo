// Mundo por trozos: el mismo World, con otra forma de guardar las celdas. El mapa se divide en trozos de 64 × 64 m
// (512 × 512 celdas de 12,5 cm) y solo los cargados ocupan memoria, cada uno en un hueco de unas tablas comunes:
//   índice de celda = hueco × 262144 + fila × 512 + columna        (trozo + índice local, en un solo entero)
//   índice de navegación = hueco × 65536 + fila × 256 + columna
// Las coordenadas siguen siendo globales, en metros. Un índice vale mientras su trozo esté cargado: lo que tenga que
// sobrevivir a la descarga o viajar por la red usa gid(), el número de celda en el mapa entero.
// Balística, visión, rutas, colisiones y sonido son los de grid.js, sin copiar: solo preguntan por at(), nat() y bat().
import { World, F_CLOSED } from './grid.js';
export const CH_M = 64, CH_C = 512, CH_N = 256, CELLS = CH_C * CH_C, NAVS = CH_N * CH_N, BLKS = 64 * 64;
const F32 = ['top', 'lo', 'hi'], U8 = ['smat', 'lmat', 'flag', 'gmat', 'gvar', 'dust', 'block', 'debris'], N8 = ['walk', 'nav', 'air', 'navDoor'];
const WIN = 768, STEP = 128; // ventana del campo acústico: 192 m (cubre 95 m a cada lado); se desplaza de 32 en 32

// el plano grueso de rutas (grid.js, coarse) de un trozo suelto. Lo hace el hilo que lo genera; al instalarlo solo queda por mirar el borde
export function label(p) {
  const W = new World(0, 0); W.nw = W.nh = CH_N; W.nav = p.nav; W.navDoor = p.navDoor; W.allocRoute = () => {}; W.coarse(); return { lab: W.lab, cD: W.cD, cF: W.cF };
}
export class ChunkWorld extends World {
  constructor(size, cap = 34) {
    super(0, 0); this.wm = this.hm = size; this.gw = this.gh = size * 8; this.nw = this.nh = size * 4; this.C = size / CH_M; this.chunked = true;
    this.tab = new Int16Array(this.C * this.C).fill(-1); this.cap = 0; this.free = []; this.slotKey = []; this.slots = new Map(); this.bldRef = new Map(); this.bldFree = []; this.grow(cap); this.airVersion = 1; this.cw = this.ch = size;
  }
  // más sitio: solo ocurre si los jugadores se separan más de lo previsto; copia lo que hay
  grow(cap) {
    const old = this.cap; const mk = (T, k, n) => { const a = new T(cap * n); if (old) a.set(this[k]); this[k] = a; };
    for (const k of F32) mk(Float32Array, k, CELLS); for (const k of U8) mk(Uint8Array, k, CELLS); mk(Uint16Array, 'bid', CELLS); mk(Uint16Array, 'cprop', CELLS); for (const k of N8) mk(Uint8Array, k, NAVS); mk(Uint8Array, 'lab', NAVS); mk(Uint8Array, 'cD', BLKS); mk(Uint8Array, 'cF', BLKS); this._cq = this._cq || []; this.allocRoute(cap * BLKS);
    for (let s = cap - 1; s >= old; s--) this.free.push(s); this.cap = cap; this.texHgt = this.texMat = null; this.grown = (this.grown || 0) + 1;
  }
  get bytes() { let n = 0; for (const k in this) if (ArrayBuffer.isView(this[k])) n += this[k].byteLength; return n; }
  // ---------- direcciones
  at(cx, cy) { if (cx < 0 || cy < 0 || cx >= this.gw || cy >= this.gh) return -1; const s = this.tab[(cy >> 9) * this.C + (cx >> 9)]; return s < 0 ? -1 : s * CELLS + ((cy & 511) << 9 | (cx & 511)); }
  cellX(i) { return (this.slotKey[(i / CELLS) | 0] % this.C) * CH_C + (i & 511); } cellY(i) { return ((this.slotKey[(i / CELLS) | 0] / this.C) | 0) * CH_C + ((i >> 9) & 511); }
  gid(i) { return this.cellY(i) * this.gw + this.cellX(i); } fromGid(g) { return this.at(g % this.gw, Math.floor(g / this.gw)); }
  get cs() { return CH_C; } get ns() { return CH_N; }
  nat(x, y) { if (x < 0 || y < 0 || x >= this.nw || y >= this.nh) return -1; const s = this.tab[(y >> 8) * this.C + (x >> 8)]; return s < 0 ? -1 : s * NAVS + ((y & 255) << 8 | (x & 255)); }
  nx(n) { return (this.slotKey[n >> 16] % this.C) * CH_N + (n & 255); } ny(n) { return ((this.slotKey[n >> 16] / this.C) | 0) * CH_N + ((n >> 8) & 255); }
  blk(n) { return (n >> 16) * BLKS + (((n >> 10) & 63) << 6 | ((n >> 2) & 63)); }
  bat(X, Y) { if (X < 0 || Y < 0 || X >= this.wm || Y >= this.hm) return -1; const s = this.tab[(Y >> 6) * this.C + (X >> 6)]; return s < 0 ? -1 : s * BLKS + ((Y & 63) << 6 | (X & 63)); }
  blkX(b) { return (this.slotKey[b >> 12] % this.C) * 64 + (b & 63); } blkY(b) { return ((this.slotKey[b >> 12] / this.C) | 0) * 64 + ((b >> 6) & 63); }
  get nBlk() { return this.cap * BLKS; }
  keyAt(x, y) { const X = Math.floor(x / CH_M), Y = Math.floor(y / CH_M); return X < 0 || Y < 0 || X >= this.C || Y >= this.C ? -1 : Y * this.C + X; }
  loadedAt(x, y) { const k = this.keyAt(x, y); return k >= 0 && this.tab[k] >= 0; }
  inMap(cx, cy) { return cx >= 0 && cy >= 0 && cx < this.gw && cy < this.gh; }
  rect(x0, y0, x1, y1, fn) {
    const a = Math.max(0, Math.round(Math.min(x0, x1) * 8)), b = Math.min(this.gw, Math.round(Math.max(x0, x1) * 8)), c = Math.max(0, Math.round(Math.min(y0, y1) * 8)), d = Math.min(this.gh, Math.round(Math.max(y0, y1) * 8));
    for (let y = c; y < d; y++) for (let x = a; x < b;) { const e = Math.min(b, (x | 511) + 1), i0 = this.at(x, y); if (i0 >= 0) for (let i = i0; x < e; x++, i++) fn(i, x, y); else x = e; }
  }
  pack(x0, y0, x1, y1) { this.markDirty(x0, y0, x1, y1); } // las texturas se componen al subirlas
  markDirty(x0, y0, x1, y1) { if (this.headless) return; super.markDirty(x0, y0, x1, y1); }
  // n celdas seguidas en el formato de las texturas
  texels(i0, n, H, M) {
    const { top, lo, hi, smat, lmat, flag, gmat, gvar, bid, dust } = this, q = (h) => (h <= 0 ? 0 : h >= 7.96875 ? 255 : (h * 32 + 0.5) | 0);
    for (let k = 0, i = i0, o = 0; k < n; k++, i++, o += 4) { const f = flag[i], c = f & F_CLOSED, b = bid[i]; H[o] = q(top[i]); H[o + 1] = c ? 0 : q(lo[i]); H[o + 2] = c ? 0 : q(hi[i]); H[o + 3] = ((c ? lmat[i] : smat[i]) & 31) | (f & 7) << 5; M[o] = gmat[i]; M[o + 1] = (gvar[i] & 127) | (f & 16) << 3; M[o + 2] = b > 255 ? 0 : b; M[o + 3] = dust[i]; }
  }
  // ---------- sonido: una ventana de 192 m alrededor del oyente
  org(v) { return Math.round((v * 4 - WIN / 2) / STEP) * STEP; }
  sameWindow(q, x, y) { return q.x0 === this.org(x) && q.y0 === this.org(y); }
  airWindow(lx, ly) {
    const x0 = this.org(lx), y0 = this.org(ly), v = this.airMods.length, W = this._aw; if (W && W.x0 === x0 && W.y0 === y0 && W.v === v) return arguments[2] ? Object.assign({}, W, { air: W.air.slice() }) : W;
    const air = new Uint8Array(WIN * WIN); for (let y = 0; y < WIN; y++) for (let x = 0; x < WIN;) { const gx = x0 + x, n = this.nat(gx, y0 + y), len = Math.min(WIN - x, CH_N - (((gx % CH_N) + CH_N) % CH_N)); if (n >= 0) air.set(this.air.subarray(n, n + len), y * WIN + x); x += len; }
    this._aw = { air, nw: WIN, nh: WIN, x0, y0, v }; return arguments[2] ? Object.assign({}, this._aw, { air: air.slice() }) : this._aw;
  }
  // ---------- edificios: los trozos de un mismo edificio comparten número mientras alguno esté cargado
  bldGet(b) { let q = this.bldRef.get(b.key); if (!q) { const id = this.bldFree.length ? this.bldFree.pop() : this.bld.length; q = { id, n: 0 }; this.bld[id] = Object.assign({ roof: 0, tint: 0, h: 3.2, inside: false }, b, { alpha: 1 }); this.bldRef.set(b.key, q); } q.n++; return q.id; }
  bldPut(key) { const q = this.bldRef.get(key); if (q && --q.n === 0) { this.bldRef.delete(key); this.bld[q.id] = null; this.bldFree.push(q.id); this.bldFree.sort((a, b) => b - a); } }
  // ---------- cargar y descargar. p: lo que produce territory.genChunk
  install(p) {
    if (this.slots.has(p.key)) return; if (!this.free.length) this.grow(Math.ceil(this.cap * 1.4)); const s = this.free.pop(), o = s * CELLS, n = s * NAVS;
    for (const k of F32) this[k].set(p[k], o); for (const k of U8) p[k] ? this[k].set(p[k], o) : this[k].fill(0, o, o + CELLS); for (const k of N8) this[k].set(p[k], n); const Z = p.lab ? p : label(p); this.lab.set(Z.lab, n); this.cD.set(Z.cD, s * BLKS); this.cF.set(Z.cF, s * BLKS);
    const map = new Uint16Array(256); for (const b of p.bld) map[b.local] = this.bldGet(b); const bid = this.bid, src = p.bid; if (src && p.bld.length) for (let i = 0; i < CELLS; i++) bid[o + i] = map[src[i]]; else bid.fill(0, o, o + CELLS);
    if (p.cprop) this.cprop.set(p.cprop, o); else this.cprop.fill(0, o, o + CELLS);
    this.slotKey[s] = p.key; this.slots.set(p.key, { s, bld: p.bld.map((b) => b.key), refs: p.refs || [] }); this.tab[p.key] = s; this.edges(p.key);
  }
  uninstall(key) { const q = this.slots.get(key); if (!q) return; this.slots.delete(key); this.tab[key] = -1; for (const b of q.bld) this.bldPut(b); this.free.push(q.s); this.edges(key); }
  // la navegación del borde depende del vecino: se rehace una casilla a cada lado
  edges(key) {
    const X = (key % this.C) * CH_N, Y = ((key / this.C) | 0) * CH_N, e = X + CH_N, d = Y + CH_N; this.erode(X - 1, Y - 1, e + 1, Y + 1); this.erode(X - 1, d - 1, e + 1, d + 1); this.erode(X - 1, Y, X + 1, d); this.erode(e - 1, Y, e + 1, d);
    this._cq.push([X - 1, Y - 1, e, Y], [X - 1, d - 1, e, d], [X - 1, Y, X, d], [e - 1, Y, e, d]); this.airMods.push([X / 4, Y / 4, e / 4, d / 4]); this.airVersion++;
  }
  buildNavEdge() {} // (la hace edges)
  refAt(i) { const c = this.cprop[i]; return c ? this.slots.get(this.slotKey[(i / CELLS) | 0]).refs[c - 1] : null; }
}
