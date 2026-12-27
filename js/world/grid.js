// Mundo físico: rejilla de 12,5 cm con columnas verticales que admiten un hueco
// (ventanas, puertas, espacio bajo techos y toldos). Todas las consultas físicas
// (colisión, visión, balística, sonido) y las texturas de la GPU salen de aquí.
import { SM, SMP, GM, trackOf } from './materials.js';
import { clamp } from '../core/util.js';
import { fieldKernel } from './field.js';

export const CELL = 0.125, INV = 8;
export const F_WIN = 1, F_GLASS = 2, F_DOOR = 4, F_CLOSED = 8, F_PROP = 16; // F_PROP: celda ocupada por un objeto con dibujo propio (no estructura)
const q32 = (h) => Math.min(255, Math.max(0, Math.round(h * 32)));

const RX = [-1, 0, 1, -1, 1, -1, 0, 1], RY = [-1, -1, -1, 0, 0, 1, 1, 1];
export class World {
  constructor(wm, hm) {
    this.wm = wm; this.hm = hm; this.gw = Math.round(wm * INV); this.gh = Math.round(hm * INV);
    const n = (this.n = this.gw * this.gh);
    this.top = new Float32Array(n); this.lo = new Float32Array(n); this.hi = new Float32Array(n);
    this.smat = new Uint8Array(n); this.lmat = new Uint8Array(n); this.flag = new Uint8Array(n);
    this.gmat = new Uint8Array(n); this.gvar = new Uint8Array(n); this.bid = new Uint8Array(n); this.dust = new Uint8Array(n);
    this.block = new Uint8Array(n); this.debris = new Uint8Array(n);
    this.texHgt = new Uint8Array(n * 4); this.texMat = new Uint8Array(n * 4);
    this.bld = [null];
    this.dirty = null; this.bakeDirty = []; // dirty: rectángulos de textura pendientes de subir a la GPU
    this.airMods = []; // zonas donde ha cambiado de verdad el paso del aire (para el campo acústico)
    this.nw = this.gw >> 1; this.nh = this.gh >> 1;
  }
  // ---------- índices ----------
  // Toda la aritmética de direcciones está aquí: el resto del código pide un índice por coordenadas y nunca lo calcula.
  // Este mundo guarda el mapa entero en una sola rejilla; world/chunks.js cambia solo estas funciones para guardarlo por
  // trozos. -1: fuera del mapa o (allí) terreno sin cargar; no se puede ver, atravesar ni pisar.
  at(cx, cy) { return cx < 0 || cy < 0 || cx >= this.gw || cy >= this.gh ? -1 : cy * this.gw + cx; }
  idx(x, y) { return this.at(Math.floor(x * INV), Math.floor(y * INV)); }
  cellX(i) { return i % this.gw; } cellY(i) { return (i / this.gw) | 0; }
  // número de celda válido en cualquier máquina y aunque el terreno se descargue
  gid(i) { return i; } fromGid(g) { return g; }
  // casillas de navegación (25 cm): cs y ns son los saltos de fila dentro de una zona contigua
  get cs() { return this.gw; } get ns() { return this.nw; }
  nat(x, y) { return x < 0 || y < 0 || x >= this.nw || y >= this.nh ? -1 : y * this.nw + x; }
  nx(n) { return n % this.nw; } ny(n) { return (n / this.nw) | 0; }
  navXY(n) { return [(this.nx(n) + 0.5) * 0.25, (this.ny(n) + 0.5) * 0.25]; }
  // bloques de 1 m del plano grueso
  blk(n) { return (((n / this.nw) | 0) >> 2) * this.cw + ((n % this.nw) >> 2); }
  bat(X, Y) { return X < 0 || Y < 0 || X >= this.cw || Y >= this.ch ? -1 : Y * this.cw + X; }
  blkX(b) { return b % this.cw; } blkY(b) { return (b / this.cw) | 0; }
  get nBlk() { return this.cw * this.ch; }
  loadedAt() { return true; }
  inMap(cx, cy) { return false; } // ¿celda del mapa que existe pero no está cargada?
  rect(x0, y0, x1, y1, fn) {
    const a = Math.max(0, Math.round(Math.min(x0, x1) * INV)), b = Math.min(this.gw, Math.round(Math.max(x0, x1) * INV));
    const c = Math.max(0, Math.round(Math.min(y0, y1) * INV)), d = Math.min(this.gh, Math.round(Math.max(y0, y1) * INV));
    for (let y = c; y < d; y++) for (let x = a; x < b; x++) fn(y * this.gw + x, x, y);
  }
  obb(cx, cy, w, d, rot, fn) {
    const c = Math.cos(rot), s = Math.sin(rot), hw = w / 2, hd = d / 2, r = Math.hypot(hw, hd);
    this.rect(cx - r, cy - r, cx + r, cy + r, (i, x, y) => {
      const px = (x + 0.5) * CELL - cx, py = (y + 0.5) * CELL - cy, lx = px * c + py * s, ly = -px * s + py * c;
      if (Math.abs(lx) <= hw && Math.abs(ly) <= hd) fn(i, x, y);
    });
  }
  circle(cx, cy, r, fn) { this.rect(cx - r, cy - r, cx + r, cy + r, (i, x, y) => { const px = (x + 0.5) * CELL - cx, py = (y + 0.5) * CELL - cy; if (px * px + py * py <= r * r) fn(i, x, y); }); }

  // ---------- construcción ----------
  ground(x0, y0, x1, y1, gm, gv = 0) { this.rect(x0, y0, x1, y1, (i) => { this.gmat[i] = gm; this.gvar[i] = gv; }); }
  solid(x0, y0, x1, y1, h, mat, gv) { this.rect(x0, y0, x1, y1, (i) => this._solid(i, h, mat, gv)); }
  // las calles de un barrio, de tierra: fuera el asfalto, la pintura del suelo, las rejillas y los bordillos a rayas. marks: marcas del mapa
  dirtRoads(marks) {
    const up = trackOf(Math.PI / 2), along = trackOf(0); for (let i = 0; i < this.n; i++) { const g = this.gmat[i]; if (g !== GM.ASPHALT && g !== GM.CURB) continue; const free = this.top[i] <= 0.2 || (this.flag[i] & F_PROP); if (g === GM.CURB) { if (free) this.gvar[i] = 0; continue; } this.gmat[i] = GM.DIRT; if (free) { const v = this.gvar[i]; this.gvar[i] = v === 0 ? along : v === 2 ? up : 1; } }
    const out = { dash: 1, line: 1, zebra: 1, stop: 1, drain: 1, manhole: 1, bay: 1 }; for (let k = marks.length - 1; k >= 0; k--) if (out[marks[k].type]) marks.splice(k, 1);
  }
  _solid(i, h, mat, gv) { this.top[i] = h; this.lo[i] = 0; this.hi[i] = 0; this.smat[i] = mat; this.lmat[i] = mat; this.flag[i] = 0; if (gv !== undefined) this.gvar[i] = gv; }
  _prop(i, h, mat) {
    if (this.hi[i] > this.lo[i]) { if (h > this.lo[i] && !(this.flag[i] & (F_DOOR | F_WIN))) { this.lo[i] = Math.min(h, this.hi[i] - 0.05); this.lmat[i] = mat; } }
    else if (this.top[i] < h) { this.top[i] = h; this.smat[i] = mat; this.lmat[i] = mat; }
  }
  prop(x0, y0, x1, y1, h, mat) { this.rect(x0, y0, x1, y1, (i) => this._prop(i, h, mat)); }
  propOBB(cx, cy, w, d, rot, h, mat) { this.obb(cx, cy, w, d, rot, (i) => this._prop(i, h, mat)); }
  propCircle(cx, cy, r, h, mat) { this.circle(cx, cy, r, (i) => this._prop(i, h, mat)); }
  _over(i, zLo, zHi, mat) {
    if (this.hi[i] > this.lo[i] || this.top[i] >= zLo) return;
    this.lo[i] = this.top[i]; this.lmat[i] = this.smat[i]; this.hi[i] = zLo; this.top[i] = zHi; this.smat[i] = mat;
  }
  overhead(x0, y0, x1, y1, zLo, zHi, mat) { this.rect(x0, y0, x1, y1, (i) => this._over(i, zLo, zHi, mat)); }
  overheadCircle(cx, cy, r, zLo, zHi, mat) { this.circle(cx, cy, r, (i) => this._over(i, zLo, zHi, mat)); }
  window(x0, y0, x1, y1, sill = 1.0, head = 2.1) {
    this.rect(x0, y0, x1, y1, (i) => { if (this.top[i] > head) { this.lo[i] = sill; this.hi[i] = head; this.lmat[i] = this.smat[i]; this.flag[i] |= F_WIN | F_GLASS; } });
  }
  opening(x0, y0, x1, y1, head = 2.2, gm = GM.THRESH) {
    this.rect(x0, y0, x1, y1, (i) => { this.lo[i] = 0; this.hi[i] = head; this.flag[i] = 0; if (gm !== null) this.gmat[i] = gm; if (this.top[i] < head + 0.2) this.top[i] = 0; });
  }
  doorCells(x0, y0, x1, y1, id, dmat, head = 2.15) {
    this.rect(x0, y0, x1, y1, (i) => { this.lo[i] = 0; this.hi[i] = head; this.lmat[i] = dmat; this.flag[i] = F_DOOR | F_CLOSED; this.gmat[i] = GM.THRESH; });
  }
  addBuilding(o) { this.bld.push(Object.assign({ roof: 0, tint: 0, h: 3.2, alpha: 1, rects: [], inside: false }, o)); return this.bld.length - 1; }
  roof(bid, x0, y0, x1, y1, h = 3.2, parapet = 0.35) {
    const B = this.bld[bid]; B.rects.push([x0, y0, x1, y1]); B.h = h;
    this.rect(x0, y0, x1, y1, (i, x, y) => {
      this.bid[i] = bid;
      const floorGap = this.hi[i] > this.lo[i] && this.lo[i] < 0.05 && !(this.flag[i] & F_DOOR);
      if (this.top[i] >= 2.4 && !floorGap) { this.top[i] = Math.max(this.top[i], h); }
      else if (!(this.flag[i] & F_DOOR)) {
        const t = this.top[i], m = this.smat[i];
        if (this.hi[i] > this.lo[i]) { this.hi[i] = h - 0.2; }
        else { this.lo[i] = t; this.lmat[i] = m; this.hi[i] = h - 0.2; }
        this.top[i] = h; this.smat[i] = SM.ROOF;
      } else this.top[i] = h;
    });
    if (parapet > 0) {
      const ring = 2;
      this.rect(x0, y0, x1, y1, (i, x, y) => {
        const ax = Math.round(x0 * INV), bx = Math.round(x1 * INV) - 1, ay = Math.round(y0 * INV), by = Math.round(y1 * INV) - 1;
        const edge = x - ax < ring || bx - x < ring || y - ay < ring || by - y < ring;
        if (edge && this.top[i] >= h && !(this.hi[i] > this.lo[i] && this.lo[i] < 0.05)) this.top[i] = h + parapet;
      });
    }
  }
  // ---------- consultas ----------
  solidAt(i, z) {
    const t = this.top[i]; if (z >= t || z < 0) return 0;
    const lo = this.lo[i], hi = this.hi[i];
    if (hi > lo) {
      if (z >= lo && z < hi) { const f = this.flag[i]; if (f & F_CLOSED) return this.lmat[i]; if (f & F_WIN && f & F_GLASS) return SM.GLASS; return 0; }
      if (z < lo) return this.lmat[i];
    }
    return this.smat[i];
  }
  // ¿El tramo vertical [z0,z1] de la celda i choca con algo opaco?
  opaqueSeg(i, z0, z1) {
    const zmin = z0 < z1 ? z0 : z1, zmax = z0 < z1 ? z1 : z0, t = this.top[i];
    if (zmin >= t) return false;
    const lo = this.lo[i], hi = this.hi[i], f = this.flag[i];
    if (hi > lo) {
      if (f & F_CLOSED && zmin < hi) return true;
      if (lo > 0 && zmin < lo && SMP[this.lmat[i]].opq) return true;
      if (zmax > hi && SMP[this.smat[i]].opq) return true;
      return false;
    }
    return SMP[this.smat[i]].opq === 1;
  }
  // Recorrido DDA en planta: cb(i, t0, t1) con t ∈ [0,1]; i=-1 fuera del mapa. Devolver true detiene.
  trace(ax, ay, bx, by, cb) {
    const dx = bx - ax, dy = by - ay;
    let cx = Math.floor(ax * INV), cy = Math.floor(ay * INV);
    const ex = Math.floor(bx * INV), ey = Math.floor(by * INV), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(CELL / dx) : 1e9, tdy = dy !== 0 ? Math.abs(CELL / dy) : 1e9;
    let tmx = dx !== 0 ? (sx > 0 ? (cx + 1) * CELL - ax : ax - cx * CELL) / Math.abs(dx) : 1e9;
    let tmy = dy !== 0 ? (sy > 0 ? (cy + 1) * CELL - ay : ay - cy * CELL) / Math.abs(dy) : 1e9;
    let t0 = 0; const n = Math.abs(ex - cx) + Math.abs(ey - cy) + 2;
    for (let k = 0; k < n; k++) {
      const t1 = Math.min(tmx, tmy, 1);
      const i = this.at(cx, cy); if (i < 0) { cb(-1, t0, t1); return; }
      if (cb(i, t0, t1)) return;
      if (t1 >= 1) return;
      if (tmx < tmy) { cx += sx; t0 = tmx; tmx += tdx; } else { cy += sy; t0 = tmy; tmy += tdy; }
    }
  }
  // vista entre dos puntos: lo que tapan los muros (losHard) y, además, el humo (haze lo pone sim/fires.js)
  los(ax, ay, az, bx, by, bz) { return (!this.haze || !this.haze(ax, ay, bx, by)) && this.losHard(ax, ay, az, bx, by, bz); }
  // Es lo que más se pregunta en un combate grande (cada cual mira a cada uno), así que lleva su propio recorrido: el de trace(), pero sin llamar
  // a nadie por celda y saltando de una a la vecina sin volver a buscar el trozo. Da lo mismo que trace() con opaqueSeg().
  losHard(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, ex = Math.floor(bx * INV), ey = Math.floor(by * INV), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, tdx = dx !== 0 ? Math.abs(CELL / dx) : 1e9, tdy = dy !== 0 ? Math.abs(CELL / dy) : 1e9, top = this.top, zl = az < bz ? az : bz, ch = !!this.tab, gw = this.gw, gh = this.gh, w = ch ? 512 : gw;
    let cx = Math.floor(ax * INV), cy = Math.floor(ay * INV), tx = dx !== 0 ? (sx > 0 ? (cx + 1) * CELL - ax : ax - cx * CELL) / Math.abs(dx) : 1e9, ty = dy !== 0 ? (sy > 0 ? (cy + 1) * CELL - ay : ay - cy * CELL) / Math.abs(dy) : 1e9, t0 = 0, i = this.at(cx, cy); const si = i, ei = this.at(ex, ey), n = Math.abs(ex - cx) + Math.abs(ey - cy) + 2;
    for (let k = 0; k < n; k++) {
      if (i < 0) return false; const t1 = tx < ty ? (tx < 1 ? tx : 1) : ty < 1 ? ty : 1; if (top[i] > zl && i !== si && i !== ei && this.opaqueSeg(i, az + dz * t0, az + dz * t1)) return false; if (t1 >= 1) break;
      if (tx < ty) { const c = cx + sx; i = (ch ? (c ^ cx) >> 9 : c < 0 || c >= gw) ? this.at(c, cy) : i + sx; cx = c; t0 = tx; tx += tdx; } else { const c = cy + sy; i = (ch ? (c ^ cy) >> 9 : c < 0 || c >= gh) ? this.at(cx, c) : i + sy * w; cy = c; t0 = ty; ty += tdy; }
    }
    // hojas de puerta abiertas (las pone el juego): tapan la vista igual que una pared fina
    return !(this.leafBlock && this.leafBlock(ax, ay, az, bx, by, bz));
  }
  // Número de obstáculos acústicos entre dos puntos y transmisión resultante (a altura de oído)
  transmission(ax, ay, bx, by, z = 1.5) {
    let tr = 1, walls = 0, last = 0; const dx = bx - ax, dy = by - ay, ex = Math.floor(bx * INV), ey = Math.floor(by * INV), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, tdx = dx !== 0 ? Math.abs(CELL / dx) : 1e9, tdy = dy !== 0 ? Math.abs(CELL / dy) : 1e9, top = this.top, ch = !!this.tab, gw = this.gw, gh = this.gh, w = ch ? 512 : gw;
    let cx = Math.floor(ax * INV), cy = Math.floor(ay * INV), tx = dx !== 0 ? (sx > 0 ? (cx + 1) * CELL - ax : ax - cx * CELL) / Math.abs(dx) : 1e9, ty = dy !== 0 ? (sy > 0 ? (cy + 1) * CELL - ay : ay - cy * CELL) / Math.abs(dy) : 1e9, i = this.at(cx, cy); const si = i, ei = this.at(ex, ey), n = Math.abs(ex - cx) + Math.abs(ey - cy) + 2;
    for (let k = 0; k < n && i >= 0; k++) {
      if (i !== si && i !== ei) { const m = top[i] > z ? this.solidAt(i, z) : 0; if (m && m !== last) { tr *= SMP[m].tl; walls++; } last = m; if (tr < 0.002) break; } if ((tx < ty ? tx : ty) >= 1) break;
      if (tx < ty) { const c = cx + sx; i = (ch ? (c ^ cx) >> 9 : c < 0 || c >= gw) ? this.at(c, cy) : i + sx; cx = c; tx += tdx; } else { const c = cy + sy; i = (ch ? (c ^ cy) >> 9 : c < 0 || c >= gh) ? this.at(cx, c) : i + sy * w; cy = c; ty += tdy; }
    }
    return { tr, walls };
  }
  groundAt(x, y) { const i = this.idx(x, y); return i < 0 ? GM.SAND : this.gmat[i]; }
  indoor(x, y) { const i = this.idx(x, y); return i >= 0 && this.bid[i] > 0 && this.hi[i] > this.lo[i] && this.lo[i] < 1.2 && this.top[i] > 2.4; }
  // Altura del techo encima (para el sonido y la luz)
  roofed(x, y) { const i = this.idx(x, y); return i >= 0 && this.hi[i] > this.lo[i] && this.hi[i] > 1.8 && this.top[i] > this.hi[i]; }

  // ---------- derivados ----------
  computeBlock(x0 = 0, y0 = 0, x1 = this.wm, y1 = this.hm) {
    this.rect(x0, y0, x1, y1, (i) => {
      let b = 0;
      for (const z of [0.25, 0.9, 1.5]) { const m = this.solidAt(i, z); if (m && SMP[m].block) { b = 1; break; } }
      this.block[i] = b;
    });
  }
  computeDust(fbm) {
    const gw = this.gw, gh = this.gh, n = this.n, S = new Float32Array(n);
    for (let i = 0; i < n; i++) { const g = this.gmat[i]; S[i] = g === GM.SAND ? 1 : g === GM.DIRT || g === GM.RUBBLE || g === GM.GRASS ? 0.55 : 0; if (this.block[i]) S[i] *= 0.3; }
    // desenfoque separable (aprox. 1,6 m) para saber cuánto "sopla" la arena sobre cada celda
    const tmp = new Float32Array(n), R = 13;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < gh; y++) { let acc = 0; for (let x = -R; x < gw + R; x++) { const xa = x + R, xr = x - R - 1; if (xa < gw && xa >= 0) acc += S[y * gw + xa]; if (xr >= 0 && xr < gw) acc -= S[y * gw + xr]; if (x >= 0 && x < gw) tmp[y * gw + x] = acc / (2 * R + 1); } }
      for (let x = 0; x < gw; x++) { let acc = 0; for (let y = -R; y < gh + R; y++) { const ya = y + R, yr = y - R - 1; if (ya < gh && ya >= 0) acc += tmp[ya * gw + x]; if (yr >= 0 && yr < gh) acc -= tmp[yr * gw + x]; if (y >= 0 && y < gh) S[y * gw + x] = acc / (2 * R + 1); } }
    }
    const base = [0, 0, 0, 0.22, 0.3, 0.25, 0.2, 0.06, 0.05, 0, 0, 0.15, 0.06, 0.15];
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = y * gw + x, g = this.gmat[i], nz = fbm(x * 0.03, y * 0.03, 4, 7), nz2 = fbm(x * 0.11, y * 0.11, 3, 3);
      let d = (base[g] || 0) * (0.4 + nz * 1.2) + S[i] * 0.9 * (0.35 + nz2);
      if (this.bid[i] && this.hi[i] > this.lo[i]) d *= 0.35; if (g === GM.DIRT && this.gvar[i] >= 8) d *= 0.35; /* por donde pasan los coches no se posa */
      this.dust[i] = clamp(Math.round(d * 255), 0, 255);
    }
  }
  // una celda en el formato de las dos texturas del dibujo (columna y materiales), 4 bytes en cada una
  texel(i, H, M, o) {
    const f = this.flag[i], closed = f & F_CLOSED; H[o] = q32(this.top[i]); H[o + 1] = closed ? 0 : q32(this.lo[i]); H[o + 2] = closed ? 0 : q32(this.hi[i]);
    let a = (closed ? this.lmat[i] : this.smat[i]) & 31; if (f & F_WIN) a |= 32; if (f & F_GLASS) a |= 64; if (f & F_DOOR) a |= 128; H[o + 3] = a;
    M[o] = this.gmat[i]; M[o + 1] = (this.gvar[i] & 127) | (f & F_PROP ? 128 : 0); M[o + 2] = this.bid[i] > 255 ? 0 : this.bid[i]; M[o + 3] = this.dust[i];
  }
  pack(x0 = 0, y0 = 0, x1 = this.wm, y1 = this.hm) {
    const H = this.texHgt, M = this.texMat; this.rect(x0, y0, x1, y1, (i) => this.texel(i, H, M, i * 4));
    this.markDirty(x0, y0, x1, y1);
  }
  markDirty(x0, y0, x1, y1) {
    (this.dirty || (this.dirty = [])).push([x0, y0, x1, y1]);
    this.bakeDirty.push([x0 - 14, y0 - 14, x1 + 14, y1 + 14]);
  }
  // Cambio local (puerta, cristal, destrucción): actualiza bloqueo, navegación, aire y GPU
  changed(x0, y0, x1, y1) {
    this.computeBlock(x0 - 0.25, y0 - 0.25, x1 + 0.25, y1 + 0.25);
    this.pack(x0 - 0.25, y0 - 0.25, x1 + 0.25, y1 + 0.25);
    this.buildNav(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
    this.airVersion = (this.airVersion || 0) + 1;
  }

  // ---------- navegación (rejilla de 25 cm) ----------
  buildNav(x0 = 0, y0 = 0, x1 = this.wm, y1 = this.hm) {
    const nw = this.nw, nh = this.nh, cs = this.cs; if (!this.walk) this.allocNav();
    const a = Math.max(0, Math.floor(x0 * 4) - 1), b = Math.min(nw, Math.ceil(x1 * 4) + 1), c = Math.max(0, Math.floor(y0 * 4) - 1), d = Math.min(nh, Math.ceil(y1 * 4) + 1);
    let airOld = false; for (let y = c; y < d; y++) for (let x = a; x < b; x++) {
      const n = this.nat(x, y); if (n < 0) continue; const i0 = this.at(x * 2, y * 2); let w = 1, door = 0, air = 1;
      for (let k = 0; k < 4; k++) {
        const i = i0 + (k >> 1) * cs + (k & 1);
        if (this.flag[i] & F_DOOR) { door = 1; if (this.flag[i] & F_CLOSED) air = 0; continue; }
        if (this.block[i]) w = 0;
        const m = this.solidAt(i, 1.5); if (m) air = 0;
      }
      this.walk[n] = w; this.navDoor[n] = door; if (this.air[n] !== air) { this.air[n] = air; airOld = true; }
    }
    if (airOld) this.airMods.push([a / 4, c / 4, b / 4, d / 4]); (this._cq || (this._cq = [])).push([a - 1, c - 1, b + 1, d + 1]);
    this.erode(Math.max(1, a - 1), Math.max(1, c - 1), Math.min(nw - 1, b + 1), Math.min(nh - 1, d + 1));
  }
  allocNav() { const N = this.nw * this.nh; for (const k of ['walk', 'nav', 'air', 'navDoor']) this[k] = new Uint8Array(N); }
  // transitable de verdad: la casilla y las ocho de alrededor están libres (medio cuerpo de margen)
  erode(a, c, b, d) {
    const walk = this.walk, nav = this.nav; for (let y = c; y < d; y++) for (let x = a; x < b; x++) {
      const n = this.nat(x, y); if (n < 0) continue; let ok = walk[n];
      if (ok) for (let k = 0; k < 8 && ok; k++) { const m = this.nat(x + RX[k], y + RY[k]); if (m < 0 || !walk[m]) ok = 0; }
      nav[n] = ok;
    }
  }
  navCell(x, y) { return this.nat(clamp(Math.floor(x * 4), 0, this.nw - 1), clamp(Math.floor(y * 4), 0, this.nh - 1)); }
  nearestNav(x, y, maxR = 10) {
    const cx = clamp(Math.floor(x * 4), 0, this.nw - 1), cy = clamp(Math.floor(y * 4), 0, this.nh - 1), n0 = this.nat(cx, cy); if (n0 >= 0 && this.nav[n0]) return n0;
    for (let r = 1; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
      const n = this.nat(cx + dx, cy + dy); if (n >= 0 && this.nav[n]) return n;
    }
    return -1;
  }
  navLine(a, b) {
    const LF = this.leafN, ok = (x, y) => { const n = this.nat(x, y); return n >= 0 && this.nav[n] && !(LF && LF[n]); }; let x0 = this.nx(a), y0 = this.ny(a); const x1 = this.nx(b), y1 = this.ny(b);
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx - dy;
    for (let k = 0; k < 400; k++) {
      if (!ok(x0, y0)) return false;
      if (x0 === x1 && y0 === y1) return true;
      const e2 = 2 * err;
      if (e2 > -dy && e2 < dx) { if (!ok(x0 + sx, y0) || !ok(x0, y0 + sy)) return false; }
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
    return false;
  }
  allocRoute(B) { const n = B * 8, k = n * 2; this._cg = new Float32Array(n); this._cp = new Int32Array(n); this._cs = new Uint32Array(n); this._cc = new Uint32Array(n); this._cor = new Uint32Array(B); this._num = new Uint32Array(B); this._rem = new Float32Array(B); this._chp = new Int32Array(k); this._chf = new Float32Array(k); }
  // ---- plano grueso para las rutas: bloques de 1 m, partidos en las zonas que de verdad se comunican por dentro (hasta 8
  // por bloque). Las uniones entre zonas son exactas: si por aquí no hay camino, no lo hay. Se rehace solo donde cambia
  coarse() {
    const nw = this.nw, nh = this.nh, ns = this.ns; this.cw = Math.ceil(nw / 4); this.ch = Math.ceil(nh / 4); const nav = this.nav, B = this.nBlk;
    if (!this.lab || this.lab.length !== nav.length) { this.lab = new Uint8Array(nav.length); this.cD = new Uint8Array(B); this.cF = new Uint8Array(B); this._cq = [[0, 0, nw, nh]]; this.allocRoute(B); }
    const lab = this.lab, q = [];
    for (const [x0, y0, x1, y1] of this._cq) for (let Y = Math.max(0, y0 >> 2); Y < Math.min(this.ch, (y1 >> 2) + 1); Y++) for (let X = Math.max(0, x0 >> 2); X < Math.min(this.cw, (x1 >> 2) + 1); X++) {
      const bl = this.bat(X, Y); if (bl < 0) continue; const o = this.nat(X * 4, Y * 4), w = Math.min(4, nw - X * 4), h = Math.min(4, nh - Y * 4); let k = 0, d = 0, f = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = o + y * ns + x; lab[m] = 0; if (this.navDoor[m]) d = 1; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = o + y * ns + x; if (nav[m]) f++; if (!nav[m] || lab[m]) continue; lab[m] = ++k; q.push(x, y);
        while (q.length) { const cy = q.pop(), cx = q.pop(), c = o + cy * ns + cx; if (cx > 0 && nav[c - 1] && !lab[c - 1]) { lab[c - 1] = k; q.push(cx - 1, cy); } if (cx < w - 1 && nav[c + 1] && !lab[c + 1]) { lab[c + 1] = k; q.push(cx + 1, cy); } if (cy > 0 && nav[c - ns] && !lab[c - ns]) { lab[c - ns] = k; q.push(cx, cy - 1); } if (cy < h - 1 && nav[c + ns] && !lab[c + ns]) { lab[c + ns] = k; q.push(cx, cy + 1); } } }
      this.cD[bl] = d; this.cF[bl] = f === 16 ? 1 : 0; }
    this._cq.length = 0;
  }
  // zonas a las que se llega desde una, hasta max. to: se busca esa. Devuelve 1 si la encuentra, 0 si el recinto se acaba antes (está cerrado) y -1 si es grande
  flood(c0, to, max) {
    if (!this._fs || this._fs.length !== this.nBlk * 8) { this._fs = new Uint32Array(this.nBlk * 8); this._fn = 0; this._fq = new Int32Array(4096); } const V = this._fs, m = ++this._fn, Q = this._fq, lab = this.lab, ns = this.ns; let h = 0, e = 0; Q[e++] = c0; V[c0] = m; const put = (n) => { const c = this.blk(n) * 8 + lab[n] - 1; if (V[c] !== m) { V[c] = m; Q[e++] = c; } };
    while (h < e) { if (h >= max || e > 4080) return -1; const c = Q[h++]; if (c === to) return 1; const l = (c & 7) + 1, x0 = this.blkX(c >> 3) * 4, y0 = this.blkY(c >> 3) * 4, i0 = this.nat(x0, y0), w = this.nat(x0 - 1, y0), d = this.nat(x0 + 4, y0), u = this.nat(x0, y0 - 1), o = this.nat(x0, y0 + 4); for (let k = 0; k < 4; k++) { const r = k * ns; if (w >= 0 && lab[i0 + r] === l && lab[w + r]) put(w + r); if (d >= 0 && lab[i0 + r + 3] === l && lab[d + r]) put(d + r); if (u >= 0 && lab[i0 + k] === l && lab[u + k]) put(u + k); if (o >= 0 && lab[i0 + 3 * ns + k] === l && lab[o + k]) put(o + k); } } return 0;
  }
  // ¿es un recinto del que no se puede salir andando? (menos de unos 150 m²)
  shut(n) { if (n < 0) return true; if (!this.lab || this._cq.length || this.lab.length !== this.nav.length) this.coarse(); return this.flood(this.blk(n) * 8 + this.lab[n] - 1, -1, 150) === 0; }
  // ruta gruesa de t a s: marca un pasillo de ±2 m a su alrededor, numera sus bloques y apunta lo que falta desde cada uno.
  // false: no se puede llegar (por lo que hay cargado)
  corridor(s, t) {
    if (!this.lab || this._cq.length || this.lab.length !== this.nav.length) this.coarse();
    const ns = this.ns, lab = this.lab, F = this.cF, g = this._cg, par = this._cp, st = this._cs, cl = this._cc, hp = this._chp, hf = this._chf, stamp = this._stamp, C = (n) => this.blk(n) * 8 + lab[n] - 1, a = C(t), b = C(s), bx = this.blkX(b >> 3), by = this.blkY(b >> 3);
    // origen o destino en un recinto cerrado: se sabe enseguida, sin recorrer la ciudad entera para nada
    if (this.flood(b, a, 150) === 0 || this.flood(a, b, 150) === 0) return false; let hs = 0, ok = false, left = this.maxExp || 1e9;
    const push = (n, f) => { let k = hs++; while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hp[k] = hp[p]; hf[k] = hf[p]; k = p; } hp[k] = n; hf[k] = f; };
    const go = (c, m, cost) => link(c, C(m), cost), link = (c, n, cost) => { if (cl[n] === stamp) return; const ng = g[c] + cost + (this.cD[n >> 3] ? 0.4 : 0); if (st[n] === stamp && ng >= g[n]) return; st[n] = stamp; g[n] = ng; par[n] = c; const dx = Math.abs(this.blkX(n >> 3) - bx), dy = Math.abs(this.blkY(n >> 3) - by); push(n, ng + (dx + dy - 0.5858 * Math.min(dx, dy)) * 1.1); };
    g[a] = 0; st[a] = stamp; par[a] = -1; push(a, 0);
    while (hs > 0) {
      const c = hp[0], ln = hp[--hs], lf = hf[hs]; { let k = 0; for (;;) { let q = 2 * k + 1; if (q >= hs) break; if (q + 1 < hs && hf[q + 1] < hf[q]) q++; if (hf[q] >= lf) break; hp[k] = hp[q]; hf[k] = hf[q]; k = q; } hp[k] = ln; hf[k] = lf; }
      if (cl[c] === stamp) continue; cl[c] = stamp; if (c === b) { ok = true; break; } if (--left < 0) break;
      const l = (c & 7) + 1, X = this.blkX(c >> 3), Y = this.blkY(c >> 3), x0 = X * 4, y0 = Y * 4, i0 = this.nat(x0, y0);
      // bloque despejado rodeado de bloques despejados (lo normal en la calle): sin mirar casilla a casilla
      if (F[c >> 3]) { const w = this.bat(X - 1, Y), e = this.bat(X + 1, Y), n = this.bat(X, Y - 1), o = this.bat(X, Y + 1), nw = this.bat(X - 1, Y - 1), ne = this.bat(X + 1, Y - 1), sw = this.bat(X - 1, Y + 1), se = this.bat(X + 1, Y + 1);
        if (w >= 0 && e >= 0 && n >= 0 && o >= 0 && nw >= 0 && ne >= 0 && sw >= 0 && se >= 0 && F[w] && F[e] && F[n] && F[o] && F[nw] && F[ne] && F[sw] && F[se]) { link(c, w * 8, 1); link(c, e * 8, 1); link(c, n * 8, 1); link(c, o * 8, 1); link(c, nw * 8, 1.4142); link(c, ne * 8, 1.4142); link(c, sw * 8, 1.4142); link(c, se * 8, 1.4142); continue; } }
      const w = this.nat(x0 - 1, y0), e = this.nat(x0 + 4, y0), u = this.nat(x0, y0 - 1), o = this.nat(x0, y0 + 4);
      for (let k = 0; k < 4; k++) {
        if (w >= 0 && lab[i0 + k * ns] === l && lab[w + k * ns]) go(c, w + k * ns, 1); if (e >= 0 && lab[i0 + k * ns + 3] === l && lab[e + k * ns]) go(c, e + k * ns, 1);
        if (u >= 0 && lab[i0 + k] === l && lab[u + k]) go(c, u + k, 1); if (o >= 0 && lab[i0 + 3 * ns + k] === l && lab[o + k]) go(c, o + k, 1); }
      const dg = (m, h, v, x, y) => { if (lab[m] === l && lab[h] && lab[v]) { const q = this.nat(x, y); if (q >= 0 && lab[q]) go(c, q, 1.4142); } };
      if (w >= 0 && u >= 0) dg(i0, w, u, x0 - 1, y0 - 1); if (e >= 0 && u >= 0) dg(i0 + 3, e, u + 3, x0 + 4, y0 - 1); if (w >= 0 && o >= 0) dg(i0 + 3 * ns, w + 3 * ns, o, x0 - 1, y0 + 4); if (e >= 0 && o >= 0) dg(i0 + 3 * ns + 3, e + 3 * ns, o + 3, x0 + 4, y0 + 4);
    }
    if (!ok) return false; const cor = this._cor, rem = this._rem, num = this._num; let K = 0; this._bn = this._bn || []; const L = this._bn;
    for (let c = b; c !== -1; c = par[c]) { const x = this.blkX(c >> 3), y = this.blkY(c >> 3), r = g[c]; for (let Y = y - 2; Y <= y + 2; Y++) for (let X = x - 2; X <= x + 2; X++) { const n = this.bat(X, Y); if (n < 0) continue; if (cor[n] !== stamp) { cor[n] = stamp; rem[n] = r; num[n] = K; L[K++] = n; } else if (r < rem[n]) rem[n] = r; } }
    this._bk = K; return true;
  }
  findPath(sx, sy, tx, ty) {
    this._stamp = (this._stamp || 0) + 1; const s = this.nearestNav(sx, sy, 6), t = this.nearestNav(tx, ty, 10); if (s < 0 || t < 0) return null;
    // el plano grueso dice si se puede llegar y por dónde; la búsqueda fina recorre solo ese pasillo
    if (!this.corridor(s, t)) return null; const raw = this.search(s, t); if (!raw) return null;
    // tirado de cuerda: se queda con los puntos imprescindibles
    const out = []; let i = 0;
    while (i < raw.length - 1) {
      let j = raw.length - 1; while (j > i + 1 && !this.navLine(raw[i], raw[j])) j = Math.max(i + 1, j - Math.max(1, (j - i) >> 2));
      out.push(raw[j]); i = j;
    }
    return out.map((n) => this.navXY(n));
  }
  // A* en la rejilla fina, dentro del pasillo. Las tablas de trabajo van numeradas por bloque del pasillo: miden lo que la
  // ruta, no lo que el mapa
  search(s, t) {
    const K = this._bk, need = K * 16; if (!this._g || this._g.length < need) { const N = Math.max(65536, Math.ceil(need * 1.5)); this._g = new Float32Array(N); this._p = new Int32Array(N); this._st = new Uint32Array(N); this._cl = new Uint32Array(N); this._hp = new Int32Array(N * 2); this._hf = new Float32Array(N * 2); this._bx = new Int32Array(N / 16 + 1); this._by = new Int32Array(N / 16 + 1); }
    const dk = this.doorCost || 1.5, nav = this.nav, LF = this.leafN, door = this.navDoor, cor = this._cor, num = this._num, rem = this._rem, g = this._g, par = this._p, st = this._st, cl = this._cl, hp = this._hp, hf = this._hf, stamp = this._stamp, L = this._bn, BX = this._bx, BY = this._by;
    for (let k = 0; k < K; k++) { BX[k] = this.blkX(L[k]) * 4; BY[k] = this.blkY(L[k]) * 4; }
    const loc = (n, x, y) => num[this.blk(n)] * 16 + (y & 3) * 4 + (x & 3), txc = this.nx(t), tyc = this.ny(t);
    const H = (x, y, b) => { const dx = Math.abs(x - txc), dy = Math.abs(y - tyc); return Math.max((dx + dy + (1.4142 - 2) * Math.min(dx, dy)) * 1.15, rem[b] * 4.6); };
    let hs = 0;
    const push = (n, f) => { let k = hs++; while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hp[k] = hp[p]; hf[k] = hf[p]; k = p; } hp[k] = n; hf[k] = f; };
    const pop = () => { const r = hp[0], ln = hp[--hs], lf = hf[hs]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= hs) break; if (c + 1 < hs && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hp[k] = hp[c]; hf[k] = hf[c]; k = c; } hp[k] = ln; hf[k] = lf; return r; };
    const sx = this.nx(s), sy = this.ny(s), ls = loc(s, sx, sy), lt = loc(t, txc, tyc); g[ls] = 0; st[ls] = stamp; par[ls] = -1; push(ls, H(sx, sy, this.blk(s)));
    const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DC = [1, 1, 1, 1, 1.4142, 1.4142, 1.4142, 1.4142]; let found = false;
    while (hs > 0) {
      const c = pop(); if (cl[c] === stamp) continue; cl[c] = stamp;
      if (c === lt) { found = true; break; }
      const cx = BX[c >> 4] + (c & 3), cy = BY[c >> 4] + ((c >> 2) & 3);
      for (let k = 0; k < 8; k++) {
        const x = cx + DX[k], y = cy + DY[k], n = this.nat(x, y); if (n < 0 || !nav[n]) continue; const b = this.blk(n); if (cor[b] !== stamp) continue;
        const q = num[b] * 16 + (y & 3) * 4 + (x & 3); if (cl[q] === stamp) continue;
        if (k >= 4) { const h = this.nat(x, cy), v = this.nat(cx, y); if (h < 0 || v < 0 || !nav[h] || !nav[v]) continue; }
        const ng = g[c] + DC[k] + (door[n] ? dk : 0) + (LF && LF[n] ? 10 : 0);
        if (st[q] !== stamp || ng < g[q]) { st[q] = stamp; g[q] = ng; par[q] = c; push(q, ng + H(x, y, b)); }
      }
    }
    if (!found) return null; const raw = []; for (let c = lt; c !== -1; c = par[c]) raw.push(this.nat(BX[c >> 4] + (c & 3), BY[c >> 4] + ((c >> 2) & 3))); return raw.reverse();
  }

  // ---------- campo acústico: distancias por el aire desde el oyente ----------
  // zona de aire que hace falta para un oyente: aquí, el mapa entero. fresh: copia que se puede ceder a otro hilo
  airWindow(lx, ly, fresh) { return { air: fresh ? this.air.slice() : this.air, nw: this.nw, nh: this.nh, x0: 0, y0: 0, v: this.airMods.length }; }
  sameWindow() { return true; }
  soundField(lx, ly) {
    const V = this.airWindow(lx, ly), N = V.nw * V.nh; if (!this.sDist || this.sDist.length !== N) { this.sDist = new Float32Array(N); this.sPar = new Int32Array(N); }
    if (!this._sh || this._sh.length !== N * 2) { this._sh = new Int32Array(N * 2); this._shf = new Float32Array(N * 2); }
    fieldKernel(V.air, V.nw, V.nh, lx - V.x0 / 4, ly - V.y0 / 4, this.sDist, this.sPar, this._sh, this._shf); this.sWin = V; this.sfOrigin = [lx, ly];
  }
  // Camino del sonido desde una fuente: longitud por el aire y punto aparente (último hueco visible)
  soundPath(sx, sy) {
    if (!this.sDist) return null;
    const V = this.sWin, nw = V.nw, S = this.sDist, X = Math.floor(sx * 4) - V.x0, Y = Math.floor(sy * 4) - V.y0; if (X < -8 || Y < -8 || X > nw + 8 || Y > V.nh + 8) return null; let n = clamp(Y, 0, V.nh - 1) * nw + clamp(X, 0, nw - 1);
    // si la fuente está pegada a un muro, buscar la celda de aire más cercana
    if (S[n] > 1e8) { let best = -1, bd = 1e9; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const m = n + dy * nw + dx; if (m >= 0 && m < S.length && S[m] < bd) { bd = S[m]; best = m; } } if (best < 0 || bd > 1e8) return null; n = best; }
    const len = S[n]; const [lx, ly] = this.sfOrigin; let px = sx, py = sy, steps = 0;
    for (let m = n; m !== -1 && steps < 600; m = this.sPar[m], steps++) {
      const x = (m % nw + V.x0 + 0.5) * 0.25, y = (((m / nw) | 0) + V.y0 + 0.5) * 0.25;
      if (steps % 3 === 0 && this.losHard(lx, ly, 1.5, x, y, 1.5)) { px = x; py = y; break; }
      px = x; py = y;
    }
    return { len, x: px, y: py };
  }
  // Sondeo de la geometría alrededor de un punto para elegir la reverberación
  probe(x, y) {
    const k = ((x / 2) | 0) + ',' + ((y / 2) | 0);
    if (!this._probe) this._probe = new Map();
    const c = this._probe.get(k); if (c && c.v === this.airVersion) return c;
    const N = 16, ds = []; let encl = 0;
    for (let a = 0; a < N; a++) {
      const ang = (a / N) * Math.PI * 2, dx = Math.cos(ang), dy = Math.sin(ang); let d = 40;
      this.trace(x, y, x + dx * 40, y + dy * 40, (i, t0) => { if (i < 0 || this.solidAt(i, 1.6)) { d = t0 * 40; return true; } return false; });
      ds.push(d); if (d < 30) encl++;
    }
    ds.sort((a, b) => a - b);
    const r = { v: this.airVersion, roof: this.roofed(x, y), mean: ds.reduce((s, v) => s + v, 0) / N, med: ds[N >> 1], min: ds[0], encl: encl / N, max: ds[N - 1] };
    this._probe.set(k, r); return r;
  }
}
