// Mundo físico: rejilla de 12,5 cm con columnas verticales que admiten un hueco
// (ventanas, puertas, espacio bajo techos y toldos). Todas las consultas físicas
// (colisión, visión, balística, sonido) y las texturas de la GPU salen de aquí.
import { SM, SMP, GM } from './materials.js';
import { clamp } from '../core/util.js';

export const CELL = 0.125, INV = 8;
export const F_WIN = 1, F_GLASS = 2, F_DOOR = 4, F_CLOSED = 8, F_PROP = 16; // F_PROP: celda ocupada por un objeto con dibujo propio (no estructura)
const q32 = (h) => Math.min(255, Math.max(0, Math.round(h * 32)));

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
    this.dirty = null; this.bakeDirty = [];
    this.doorAt = new Int16Array(n).fill(-1);
    this.nw = this.gw >> 1; this.nh = this.gh >> 1;
  }
  // ---------- índices ----------
  idx(x, y) { const cx = Math.floor(x * INV), cy = Math.floor(y * INV); return cx < 0 || cy < 0 || cx >= this.gw || cy >= this.gh ? -1 : cy * this.gw + cx; }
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
    this.rect(x0, y0, x1, y1, (i) => { this.lo[i] = 0; this.hi[i] = head; this.lmat[i] = dmat; this.flag[i] = F_DOOR | F_CLOSED; this.gmat[i] = GM.THRESH; this.doorAt[i] = id; });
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
    const gw = this.gw, gh = this.gh, dx = bx - ax, dy = by - ay;
    let cx = Math.floor(ax * INV), cy = Math.floor(ay * INV);
    const ex = Math.floor(bx * INV), ey = Math.floor(by * INV), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(CELL / dx) : 1e9, tdy = dy !== 0 ? Math.abs(CELL / dy) : 1e9;
    let tmx = dx !== 0 ? (sx > 0 ? (cx + 1) * CELL - ax : ax - cx * CELL) / Math.abs(dx) : 1e9;
    let tmy = dy !== 0 ? (sy > 0 ? (cy + 1) * CELL - ay : ay - cy * CELL) / Math.abs(dy) : 1e9;
    let t0 = 0; const n = Math.abs(ex - cx) + Math.abs(ey - cy) + 2;
    for (let k = 0; k < n; k++) {
      const t1 = Math.min(tmx, tmy, 1);
      if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) { cb(-1, t0, t1); return; }
      if (cb(cy * gw + cx, t0, t1)) return;
      if (t1 >= 1) return;
      if (tmx < tmy) { cx += sx; t0 = tmx; tmx += tdx; } else { cy += sy; t0 = tmy; tmy += tdy; }
    }
  }
  los(ax, ay, az, bx, by, bz) {
    const si = this.idx(ax, ay), ei = this.idx(bx, by); let ok = true;
    this.trace(ax, ay, bx, by, (i, t0, t1) => {
      if (i < 0) { ok = false; return true; }
      if (i === si || i === ei) return false;
      if (this.opaqueSeg(i, az + (bz - az) * t0, az + (bz - az) * t1)) { ok = false; return true; }
      return false;
    });
    // hojas de puerta abiertas (las pone el juego): tapan la vista igual que una pared fina
    if (ok && this.leafBlock && this.leafBlock(ax, ay, az, bx, by, bz)) ok = false;
    return ok;
  }
  // Número de obstáculos acústicos entre dos puntos y transmisión resultante (a altura de oído)
  transmission(ax, ay, bx, by, z = 1.5) {
    let tr = 1, walls = 0, last = -1, lastMat = 0;
    const si = this.idx(ax, ay), ei = this.idx(bx, by);
    this.trace(ax, ay, bx, by, (i) => {
      if (i < 0) return true;
      if (i === si || i === ei) { last = 0; return false; }
      const m = this.solidAt(i, z);
      if (m && m !== lastMat) { tr *= SMP[m].tl; walls++; }
      lastMat = m;
      return tr < 0.002;
    });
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
      if (this.bid[i] && this.hi[i] > this.lo[i]) d *= 0.35;
      this.dust[i] = clamp(Math.round(d * 255), 0, 255);
    }
  }
  pack(x0 = 0, y0 = 0, x1 = this.wm, y1 = this.hm) {
    const H = this.texHgt, M = this.texMat;
    this.rect(x0, y0, x1, y1, (i) => {
      const f = this.flag[i], closed = f & F_CLOSED, o = i * 4;
      H[o] = q32(this.top[i]); H[o + 1] = closed ? 0 : q32(this.lo[i]); H[o + 2] = closed ? 0 : q32(this.hi[i]);
      let a = (closed ? this.lmat[i] : this.smat[i]) & 31;
      if (f & F_WIN) a |= 32; if (f & F_GLASS) a |= 64; if (f & F_DOOR) a |= 128;
      H[o + 3] = a;
      M[o] = this.gmat[i]; M[o + 1] = (this.gvar[i] & 127) | (f & F_PROP ? 128 : 0); M[o + 2] = this.bid[i]; M[o + 3] = this.dust[i];
    });
    this.markDirty(x0, y0, x1, y1);
  }
  markDirty(x0, y0, x1, y1) {
    const d = this.dirty; if (!d) this.dirty = { x0, y0, x1, y1 };
    else { d.x0 = Math.min(d.x0, x0); d.y0 = Math.min(d.y0, y0); d.x1 = Math.max(d.x1, x1); d.y1 = Math.max(d.y1, y1); }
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
    const nw = this.nw, nh = this.nh, gw = this.gw;
    if (!this.walk) { this.walk = new Uint8Array(nw * nh); this.nav = new Uint8Array(nw * nh); this.air = new Uint8Array(nw * nh); this.navDoor = new Uint8Array(nw * nh); }
    const a = Math.max(0, Math.floor(x0 * 4) - 1), b = Math.min(nw, Math.ceil(x1 * 4) + 1), c = Math.max(0, Math.floor(y0 * 4) - 1), d = Math.min(nh, Math.ceil(y1 * 4) + 1);
    for (let y = c; y < d; y++) for (let x = a; x < b; x++) {
      let w = 1, door = 0, air = 1;
      for (let k = 0; k < 4; k++) {
        const i = (y * 2 + (k >> 1)) * gw + x * 2 + (k & 1);
        if (this.flag[i] & F_DOOR) { door = 1; if (this.flag[i] & F_CLOSED) air = 0; continue; }
        if (this.block[i]) w = 0;
        const m = this.solidAt(i, 1.5); if (m) air = 0;
      }
      const n = y * nw + x; this.walk[n] = w; this.navDoor[n] = door; this.air[n] = air;
    }
    for (let y = Math.max(1, c - 1); y < Math.min(nh - 1, d + 1); y++) for (let x = Math.max(1, a - 1); x < Math.min(nw - 1, b + 1); x++) {
      const n = y * nw + x; let ok = this.walk[n];
      if (ok) for (let k = 0; k < 8 && ok; k++) { const dx = [-1, 0, 1, -1, 1, -1, 0, 1][k], dy = [-1, -1, -1, 0, 0, 1, 1, 1][k]; if (!this.walk[n + dy * nw + dx]) ok = 0; }
      this.nav[n] = ok;
    }
  }
  navCell(x, y) { return clamp(Math.floor(y * 4), 0, this.nh - 1) * this.nw + clamp(Math.floor(x * 4), 0, this.nw - 1); }
  nearestNav(x, y, maxR = 10) {
    const nw = this.nw, cx = clamp(Math.floor(x * 4), 0, nw - 1), cy = clamp(Math.floor(y * 4), 0, this.nh - 1);
    if (this.nav[cy * nw + cx]) return cy * nw + cx;
    for (let r = 1; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
      const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= nw || Y >= this.nh) continue;
      if (this.nav[Y * nw + X]) return Y * nw + X;
    }
    return -1;
  }
  navLine(a, b) {
    const nw = this.nw; let x0 = a % nw, y0 = (a / nw) | 0; const x1 = b % nw, y1 = (b / nw) | 0;
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx - dy;
    for (let k = 0; k < 400; k++) {
      if (!this.nav[y0 * nw + x0]) return false;
      if (x0 === x1 && y0 === y1) return true;
      const e2 = 2 * err;
      if (e2 > -dy && e2 < dx) { if (!this.nav[y0 * nw + x0 + sx] || !this.nav[(y0 + sy) * nw + x0]) return false; }
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
    return false;
  }
  findPath(sx, sy, tx, ty, maxExp = 22000) {
    const nw = this.nw, nh = this.nh, N = nw * nh;
    if (!this._g) { this._g = new Float32Array(N); this._p = new Int32Array(N); this._st = new Uint32Array(N); this._cl = new Uint32Array(N); this._hp = new Int32Array(N); this._hf = new Float32Array(N); this._stamp = 0; }
    const s = this.nearestNav(sx, sy, 6), t = this.nearestNav(tx, ty, 10); if (s < 0 || t < 0) return null;
    const g = this._g, par = this._p, st = this._st, cl = this._cl, hp = this._hp, hf = this._hf; const stamp = ++this._stamp;
    const txc = t % nw, tyc = (t / nw) | 0, H = (n) => { const dx = Math.abs(n % nw - txc), dy = Math.abs(((n / nw) | 0) - tyc); return (dx + dy + (1.4142 - 2) * Math.min(dx, dy)) * 1.15; };
    let hs = 0;
    const push = (n, f) => { let k = hs++; while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hp[k] = hp[p]; hf[k] = hf[p]; k = p; } hp[k] = n; hf[k] = f; };
    const pop = () => { const r = hp[0], ln = hp[--hs], lf = hf[hs]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= hs) break; if (c + 1 < hs && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hp[k] = hp[c]; hf[k] = hf[c]; k = c; } hp[k] = ln; hf[k] = lf; return r; };
    g[s] = 0; st[s] = stamp; par[s] = -1; push(s, H(s));
    const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DC = [1, 1, 1, 1, 1.4142, 1.4142, 1.4142, 1.4142];
    let exp = 0, found = false;
    while (hs > 0 && exp++ < maxExp) {
      const c = pop(); if (cl[c] === stamp) continue; cl[c] = stamp;
      if (c === t) { found = true; break; }
      const cx = c % nw, cy = (c / nw) | 0;
      for (let k = 0; k < 8; k++) {
        const x = cx + DX[k], y = cy + DY[k]; if (x < 0 || y < 0 || x >= nw || y >= nh) continue;
        const n = y * nw + x; if (!this.nav[n] || cl[n] === stamp) continue;
        if (k >= 4 && (!this.nav[cy * nw + x] || !this.nav[y * nw + cx])) continue;
        const ng = g[c] + DC[k] + (this.navDoor[n] ? 1.5 : 0);
        if (st[n] !== stamp || ng < g[n]) { st[n] = stamp; g[n] = ng; par[n] = c; push(n, ng + H(n)); }
      }
    }
    if (!found) return null;
    const raw = []; for (let n = t; n !== -1; n = par[n]) raw.push(n); raw.reverse();
    // tirado de cuerda: se queda con los puntos imprescindibles
    const out = []; let i = 0;
    while (i < raw.length - 1) {
      let j = raw.length - 1; while (j > i + 1 && !this.navLine(raw[i], raw[j])) j = Math.max(i + 1, j - Math.max(1, (j - i) >> 2));
      out.push(raw[j]); i = j;
    }
    return out.map((n) => [(n % nw + 0.5) * 0.25, (((n / nw) | 0) + 0.5) * 0.25]);
  }

  // ---------- campo acústico: distancias por el aire desde el oyente ----------
  soundField(lx, ly) {
    const nw = this.nw, nh = this.nh, N = nw * nh;
    if (!this.sDist) { this.sDist = new Float32Array(N); this.sPar = new Int32Array(N); this._sh = new Int32Array(N * 2); this._shf = new Float32Array(N * 2); }
    const D = this.sDist, Pp = this.sPar, air = this.air; D.fill(1e9);
    let s = clamp(Math.floor(ly * 4), 0, nh - 1) * nw + clamp(Math.floor(lx * 4), 0, nw - 1);
    const hp = this._sh, hf = this._shf; let hs = 0;
    const push = (n, f) => { let k = hs++; while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hp[k] = hp[p]; hf[k] = hf[p]; k = p; } hp[k] = n; hf[k] = f; };
    const pop = () => { const r = hp[0], ln = hp[--hs], lf = hf[hs]; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= hs) break; if (c + 1 < hs && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hp[k] = hp[c]; hf[k] = hf[c]; k = c; } hp[k] = ln; hf[k] = lf; return r; };
    D[s] = 0; Pp[s] = -1; push(s, 0);
    const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DC = [0.25, 0.25, 0.25, 0.25, 0.3536, 0.3536, 0.3536, 0.3536];
    while (hs > 0) {
      const c = pop(); const dc = D[c]; if (dc > 95) break;
      const cx = c % nw, cy = (c / nw) | 0;
      for (let k = 0; k < 8; k++) {
        const x = cx + DX[k], y = cy + DY[k]; if (x < 0 || y < 0 || x >= nw || y >= nh) continue;
        const n = y * nw + x; if (!air[n] && n !== s) continue;
        if (k >= 4 && (!air[cy * nw + x] || !air[y * nw + cx])) continue;
        const nd = dc + DC[k]; if (nd < D[n]) { D[n] = nd; Pp[n] = c; push(n, nd); }
      }
    }
    this.sfOrigin = [lx, ly];
  }
  // Camino del sonido desde una fuente: longitud por el aire y punto aparente (último hueco visible)
  soundPath(sx, sy) {
    if (!this.sDist) return null;
    const nw = this.nw; let n = clamp(Math.floor(sy * 4), 0, this.nh - 1) * nw + clamp(Math.floor(sx * 4), 0, nw - 1);
    // si la fuente está pegada a un muro, buscar la celda de aire más cercana
    if (this.sDist[n] > 1e8) { let best = -1, bd = 1e9; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const m = n + dy * nw + dx; if (m >= 0 && m < this.sDist.length && this.sDist[m] < bd) { bd = this.sDist[m]; best = m; } } if (best < 0 || bd > 1e8) return null; n = best; }
    const len = this.sDist[n]; const [lx, ly] = this.sfOrigin; let px = sx, py = sy, steps = 0;
    for (let m = n; m !== -1 && steps < 600; m = this.sPar[m], steps++) {
      const x = (m % nw + 0.5) * 0.25, y = (((m / nw) | 0) + 0.5) * 0.25;
      if (steps % 3 === 0 && this.los(lx, ly, 1.5, x, y, 1.5)) { px = x; py = y; break; }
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
