(() => {
  // js/world/materials.js
  var GM = { SAND: 0, DIRT: 1, GRAVEL: 2, ASPHALT: 3, PAVER: 4, CURB: 5, SLAB: 6, TILE: 7, WOODF: 8, GRASS: 9, RUBBLE: 10, GARAGE: 11, TERRAZZO: 12, THRESH: 13 };
  var STEP = ["sand", "dirt", "gravel", "asphalt", "concrete", "concrete", "concrete", "tile", "wood", "dirt", "gravel", "concrete", "tile", "concrete"];
  var GROUND_HIT = ["sand", "dirt", "dirt", "asphalt", "concrete", "concrete", "concrete", "tile", "wood", "dirt", "dirt", "concrete", "tile", "concrete"];
  var SM = {
    NONE: 0,
    PLASTER: 1,
    ADOBE: 2,
    BLOCK: 3,
    CONCRETE: 4,
    BRICK: 5,
    SHEET: 6,
    ROOF: 7,
    DOOR_WOOD: 8,
    DOOR_METAL: 9,
    SANDBAG: 10,
    HESCO: 11,
    FENCE: 12,
    FOLIAGE: 13,
    TRUNK: 14,
    AWNING: 15,
    WOOD: 16,
    VEHICLE: 17,
    ENGINE: 18,
    STEEL: 19,
    FABRIC: 20,
    PLASTIC: 21,
    STONE: 22,
    APPLIANCE: 23,
    TIRE: 24,
    CARDBOARD: 25,
    GLASS: 26
  };
  var T = (res, hard, snd, fx, opq, tl, block, chip) => ({ res, hard, snd, fx, opq, tl, block, chip });
  var SMP = [];
  SMP[SM.NONE] = T(0, 0, "none", "none", 0, 1, 0, 0);
  SMP[SM.PLASTER] = T(5600, 0.55, "plaster", "plaster", 1, 0.07, 1, 14208180);
  SMP[SM.ADOBE] = T(3e3, 0.15, "adobe", "adobe", 1, 0.05, 1, 11900528);
  SMP[SM.BLOCK] = T(6500, 0.6, "concrete", "concrete", 1, 0.06, 1, 10263188);
  SMP[SM.CONCRETE] = T(15e3, 0.9, "concrete", "concrete", 1, 0.03, 1, 11973288);
  SMP[SM.BRICK] = T(7200, 0.7, "brick", "brick", 1, 0.06, 1, 11035455);
  SMP[SM.SHEET] = T(1500, 0.85, "metal", "metal", 1, 0.3, 1, 9080722);
  SMP[SM.ROOF] = T(15e3, 0.8, "concrete", "concrete", 1, 0.04, 1, 11578530);
  SMP[SM.DOOR_WOOD] = T(2400, 0.1, "wood", "wood", 1, 0.35, 1, 8016948);
  SMP[SM.DOOR_METAL] = T(5e3, 0.8, "metalDoor", "metal", 1, 0.2, 1, 6975346);
  SMP[SM.SANDBAG] = T(9500, 0.05, "sandbag", "sand", 1, 0.04, 1, 11048052);
  SMP[SM.HESCO] = T(12e3, 0.05, "sandbag", "sand", 1, 0.03, 1, 11048052);
  SMP[SM.FENCE] = T(60, 0.3, "fence", "metal", 0, 0.95, 1, 8947848);
  SMP[SM.FOLIAGE] = T(40, 0, "foliage", "foliage", 0, 0.9, 0, 6978106);
  SMP[SM.TRUNK] = T(4200, 0.15, "wood", "wood", 1, 0.3, 1, 6967352);
  SMP[SM.AWNING] = T(30, 0, "fabric", "fabric", 1, 0.9, 0, 11575424);
  SMP[SM.WOOD] = T(2600, 0.1, "wood", "wood", 1, 0.4, 1, 9069632);
  SMP[SM.VEHICLE] = T(1150, 0.7, "vehicle", "metal", 1, 0.25, 1, 8026746);
  SMP[SM.ENGINE] = T(9e3, 0.9, "metal", "metal", 1, 0.1, 1, 5592405);
  SMP[SM.STEEL] = T(5200, 0.85, "metal", "metal", 1, 0.15, 1, 7369848);
  SMP[SM.FABRIC] = T(650, 0, "fabric", "fabric", 1, 0.5, 1, 9075306);
  SMP[SM.PLASTIC] = T(900, 0.1, "plastic", "plastic", 1, 0.6, 1, 3828362);
  SMP[SM.STONE] = T(9e3, 0.85, "concrete", "concrete", 1, 0.05, 1, 10525328);
  SMP[SM.APPLIANCE] = T(2600, 0.7, "metal", "metal", 1, 0.2, 1, 13684940);
  SMP[SM.TIRE] = T(3500, 0.05, "rubber", "rubber", 1, 0.2, 1, 2236962);
  SMP[SM.CARDBOARD] = T(250, 0, "cardboard", "paper", 1, 0.7, 1, 11045466);
  SMP[SM.GLASS] = T(60, 0, "glass", "glass", 0, 0.5, 1, 13624554);

  // js/core/util.js
  var TAU = Math.PI * 2;
  var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  var lerp = (a, b, t) => a + (b - a) * t;
  var angDiff = (a, b) => {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  };
  var dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  var RNG = class {
    constructor(seed = 1) {
      this.s = seed >>> 0 || 1;
    }
    next() {
      let t = (this.s += 1831565813) | 0;
      t = Math.imul(t ^ t >>> 15, 1 | t);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    range(a, b) {
      return a + (b - a) * this.next();
    }
    int(a, b) {
      return Math.floor(this.range(a, b + 1));
    }
    pick(arr) {
      return arr[Math.floor(this.next() * arr.length) % arr.length];
    }
    chance(p) {
      return this.next() < p;
    }
    gauss() {
      return (this.next() + this.next() + this.next() + this.next() - 2) / 1.15;
    }
    sign() {
      return this.next() < 0.5 ? -1 : 1;
    }
  };
  var R = new RNG(Date.now() & 16777215);
  var rnd = (a = 1, b) => b === void 0 ? R.next() * a : R.range(a, b);
  var S = new RNG(1);
  var srnd = (a = 1, b) => b === void 0 ? S.next() * a : S.range(a, b);
  var seedSim = (seed) => {
    S.s = seed >>> 0 || 1;
  };
  function hash2(x, y, s = 0) {
    let h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263 + s * 2147483647, 1274126177);
    h ^= h >>> 13;
    h = Math.imul(h, 1103515245);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, y, s = 0) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct = 4, s = 0) {
    let sum2 = 0, amp = 0.5, tot = 0;
    for (let i = 0; i < oct; i++) {
      sum2 += amp * vnoise(x, y, s + i * 13);
      tot += amp;
      x = x * 2.03 + 17.1;
      y = y * 2.03 + 9.7;
      amp *= 0.5;
    }
    return sum2 / tot;
  }
  function noise1(t, s = 0) {
    const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
    return lerp(hash2(i, s), hash2(i + 1, s), u) * 2 - 1;
  }
  var Emitter = class {
    constructor() {
      this.h = {};
    }
    on(ev, fn) {
      (this.h[ev] || (this.h[ev] = [])).push(fn);
      return () => this.off(ev, fn);
    }
    off(ev, fn) {
      const a = this.h[ev];
      if (a) {
        const i = a.indexOf(fn);
        if (i >= 0) a.splice(i, 1);
      }
    }
    emit(ev, ...args) {
      const l = this.h[ev];
      if (l) for (let i = 0; i < l.length; i++) l[i](...args);
    }
  };
  var store = {
    get(k, d) {
      try {
        const v = localStorage.getItem("uc2." + k);
        return v === null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("uc2." + k, JSON.stringify(v));
      } catch {
      }
    }
  };

  // js/world/field.js
  var FIELD_R = 95;
  function fieldKernel(air, nw, nh, lx, ly, D2, P, hp, hf) {
    D2.fill(1e9);
    const cl = (v, a, b) => v < a ? a : v > b ? b : v, s = cl(Math.floor(ly * 4), 0, nh - 1) * nw + cl(Math.floor(lx * 4), 0, nw - 1);
    let hs = 0;
    const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DC = [0.25, 0.25, 0.25, 0.25, 0.3536, 0.3536, 0.3536, 0.3536];
    const push = (n, f) => {
      let k = hs++;
      while (k > 0) {
        const p = k - 1 >> 1;
        if (hf[p] <= f) break;
        hp[k] = hp[p];
        hf[k] = hf[p];
        k = p;
      }
      hp[k] = n;
      hf[k] = f;
    };
    D2[s] = 0;
    P[s] = -1;
    push(s, 0);
    while (hs > 0) {
      const c = hp[0], ln = hp[--hs], lf = hf[hs];
      {
        let k = 0;
        for (; ; ) {
          let q = 2 * k + 1;
          if (q >= hs) break;
          if (q + 1 < hs && hf[q + 1] < hf[q]) q++;
          if (hf[q] >= lf) break;
          hp[k] = hp[q];
          hf[k] = hf[q];
          k = q;
        }
        hp[k] = ln;
        hf[k] = lf;
      }
      const dc = D2[c];
      if (dc > 95) break;
      const cx = c % nw, cy = c / nw | 0;
      for (let k = 0; k < 8; k++) {
        const x = cx + DX[k], y = cy + DY[k];
        if (x < 0 || y < 0 || x >= nw || y >= nh) continue;
        const n = y * nw + x;
        if (!air[n] && n !== s) continue;
        if (k >= 4 && (!air[cy * nw + x] || !air[y * nw + cx])) continue;
        const nd = dc + DC[k];
        if (nd < D2[n]) {
          D2[n] = nd;
          P[n] = c;
          push(n, nd);
        }
      }
    }
  }

  // js/world/grid.js
  var CELL = 0.125;
  var INV = 8;
  var F_WIN = 1;
  var F_GLASS = 2;
  var F_DOOR = 4;
  var F_CLOSED = 8;
  var F_PROP = 16;
  var q32 = (h) => Math.min(255, Math.max(0, Math.round(h * 32)));
  var World = class {
    constructor(wm, hm) {
      this.wm = wm;
      this.hm = hm;
      this.gw = Math.round(wm * INV);
      this.gh = Math.round(hm * INV);
      const n = this.n = this.gw * this.gh;
      this.top = new Float32Array(n);
      this.lo = new Float32Array(n);
      this.hi = new Float32Array(n);
      this.smat = new Uint8Array(n);
      this.lmat = new Uint8Array(n);
      this.flag = new Uint8Array(n);
      this.gmat = new Uint8Array(n);
      this.gvar = new Uint8Array(n);
      this.bid = new Uint8Array(n);
      this.dust = new Uint8Array(n);
      this.block = new Uint8Array(n);
      this.debris = new Uint8Array(n);
      this.texHgt = new Uint8Array(n * 4);
      this.texMat = new Uint8Array(n * 4);
      this.bld = [null];
      this.dirty = null;
      this.bakeDirty = [];
      this.airMods = [];
      this.doorAt = new Int16Array(n).fill(-1);
      this.nw = this.gw >> 1;
      this.nh = this.gh >> 1;
    }
    // ---------- índices ----------
    idx(x, y) {
      const cx = Math.floor(x * INV), cy = Math.floor(y * INV);
      return cx < 0 || cy < 0 || cx >= this.gw || cy >= this.gh ? -1 : cy * this.gw + cx;
    }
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
    circle(cx, cy, r, fn) {
      this.rect(cx - r, cy - r, cx + r, cy + r, (i, x, y) => {
        const px = (x + 0.5) * CELL - cx, py = (y + 0.5) * CELL - cy;
        if (px * px + py * py <= r * r) fn(i, x, y);
      });
    }
    // ---------- construcción ----------
    ground(x0, y0, x1, y1, gm, gv = 0) {
      this.rect(x0, y0, x1, y1, (i) => {
        this.gmat[i] = gm;
        this.gvar[i] = gv;
      });
    }
    solid(x0, y0, x1, y1, h, mat, gv) {
      this.rect(x0, y0, x1, y1, (i) => this._solid(i, h, mat, gv));
    }
    _solid(i, h, mat, gv) {
      this.top[i] = h;
      this.lo[i] = 0;
      this.hi[i] = 0;
      this.smat[i] = mat;
      this.lmat[i] = mat;
      this.flag[i] = 0;
      if (gv !== void 0) this.gvar[i] = gv;
    }
    _prop(i, h, mat) {
      if (this.hi[i] > this.lo[i]) {
        if (h > this.lo[i] && !(this.flag[i] & (F_DOOR | F_WIN))) {
          this.lo[i] = Math.min(h, this.hi[i] - 0.05);
          this.lmat[i] = mat;
        }
      } else if (this.top[i] < h) {
        this.top[i] = h;
        this.smat[i] = mat;
        this.lmat[i] = mat;
      }
    }
    prop(x0, y0, x1, y1, h, mat) {
      this.rect(x0, y0, x1, y1, (i) => this._prop(i, h, mat));
    }
    propOBB(cx, cy, w, d, rot, h, mat) {
      this.obb(cx, cy, w, d, rot, (i) => this._prop(i, h, mat));
    }
    propCircle(cx, cy, r, h, mat) {
      this.circle(cx, cy, r, (i) => this._prop(i, h, mat));
    }
    _over(i, zLo, zHi, mat) {
      if (this.hi[i] > this.lo[i] || this.top[i] >= zLo) return;
      this.lo[i] = this.top[i];
      this.lmat[i] = this.smat[i];
      this.hi[i] = zLo;
      this.top[i] = zHi;
      this.smat[i] = mat;
    }
    overhead(x0, y0, x1, y1, zLo, zHi, mat) {
      this.rect(x0, y0, x1, y1, (i) => this._over(i, zLo, zHi, mat));
    }
    overheadCircle(cx, cy, r, zLo, zHi, mat) {
      this.circle(cx, cy, r, (i) => this._over(i, zLo, zHi, mat));
    }
    window(x0, y0, x1, y1, sill = 1, head = 2.1) {
      this.rect(x0, y0, x1, y1, (i) => {
        if (this.top[i] > head) {
          this.lo[i] = sill;
          this.hi[i] = head;
          this.lmat[i] = this.smat[i];
          this.flag[i] |= F_WIN | F_GLASS;
        }
      });
    }
    opening(x0, y0, x1, y1, head = 2.2, gm = GM.THRESH) {
      this.rect(x0, y0, x1, y1, (i) => {
        this.lo[i] = 0;
        this.hi[i] = head;
        this.flag[i] = 0;
        if (gm !== null) this.gmat[i] = gm;
        if (this.top[i] < head + 0.2) this.top[i] = 0;
      });
    }
    doorCells(x0, y0, x1, y1, id, dmat, head = 2.15) {
      this.rect(x0, y0, x1, y1, (i) => {
        this.lo[i] = 0;
        this.hi[i] = head;
        this.lmat[i] = dmat;
        this.flag[i] = F_DOOR | F_CLOSED;
        this.gmat[i] = GM.THRESH;
        this.doorAt[i] = id;
      });
    }
    addBuilding(o) {
      this.bld.push(Object.assign({ roof: 0, tint: 0, h: 3.2, alpha: 1, rects: [], inside: false }, o));
      return this.bld.length - 1;
    }
    roof(bid, x0, y0, x1, y1, h = 3.2, parapet = 0.35) {
      const B = this.bld[bid];
      B.rects.push([x0, y0, x1, y1]);
      B.h = h;
      this.rect(x0, y0, x1, y1, (i, x, y) => {
        this.bid[i] = bid;
        const floorGap = this.hi[i] > this.lo[i] && this.lo[i] < 0.05 && !(this.flag[i] & F_DOOR);
        if (this.top[i] >= 2.4 && !floorGap) {
          this.top[i] = Math.max(this.top[i], h);
        } else if (!(this.flag[i] & F_DOOR)) {
          const t = this.top[i], m = this.smat[i];
          if (this.hi[i] > this.lo[i]) {
            this.hi[i] = h - 0.2;
          } else {
            this.lo[i] = t;
            this.lmat[i] = m;
            this.hi[i] = h - 0.2;
          }
          this.top[i] = h;
          this.smat[i] = SM.ROOF;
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
      const t = this.top[i];
      if (z >= t || z < 0) return 0;
      const lo = this.lo[i], hi = this.hi[i];
      if (hi > lo) {
        if (z >= lo && z < hi) {
          const f = this.flag[i];
          if (f & F_CLOSED) return this.lmat[i];
          if (f & F_WIN && f & F_GLASS) return SM.GLASS;
          return 0;
        }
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
      let t0 = 0;
      const n = Math.abs(ex - cx) + Math.abs(ey - cy) + 2;
      for (let k = 0; k < n; k++) {
        const t1 = Math.min(tmx, tmy, 1);
        if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) {
          cb(-1, t0, t1);
          return;
        }
        if (cb(cy * gw + cx, t0, t1)) return;
        if (t1 >= 1) return;
        if (tmx < tmy) {
          cx += sx;
          t0 = tmx;
          tmx += tdx;
        } else {
          cy += sy;
          t0 = tmy;
          tmy += tdy;
        }
      }
    }
    los(ax, ay, az, bx, by, bz) {
      const si = this.idx(ax, ay), ei = this.idx(bx, by);
      let ok = true;
      this.trace(ax, ay, bx, by, (i, t0, t1) => {
        if (i < 0) {
          ok = false;
          return true;
        }
        if (i === si || i === ei) return false;
        if (this.opaqueSeg(i, az + (bz - az) * t0, az + (bz - az) * t1)) {
          ok = false;
          return true;
        }
        return false;
      });
      if (ok && this.leafBlock && this.leafBlock(ax, ay, az, bx, by, bz)) ok = false;
      return ok;
    }
    // Número de obstáculos acústicos entre dos puntos y transmisión resultante (a altura de oído)
    transmission(ax, ay, bx, by, z = 1.5) {
      let tr = 1, walls = 0, last2 = -1, lastMat = 0;
      const si = this.idx(ax, ay), ei = this.idx(bx, by);
      this.trace(ax, ay, bx, by, (i) => {
        if (i < 0) return true;
        if (i === si || i === ei) {
          last2 = 0;
          return false;
        }
        const m = this.solidAt(i, z);
        if (m && m !== lastMat) {
          tr *= SMP[m].tl;
          walls++;
        }
        lastMat = m;
        return tr < 2e-3;
      });
      return { tr, walls };
    }
    groundAt(x, y) {
      const i = this.idx(x, y);
      return i < 0 ? GM.SAND : this.gmat[i];
    }
    indoor(x, y) {
      const i = this.idx(x, y);
      return i >= 0 && this.bid[i] > 0 && this.hi[i] > this.lo[i] && this.lo[i] < 1.2 && this.top[i] > 2.4;
    }
    // Altura del techo encima (para el sonido y la luz)
    roofed(x, y) {
      const i = this.idx(x, y);
      return i >= 0 && this.hi[i] > this.lo[i] && this.hi[i] > 1.8 && this.top[i] > this.hi[i];
    }
    // ---------- derivados ----------
    computeBlock(x0 = 0, y0 = 0, x1 = this.wm, y1 = this.hm) {
      this.rect(x0, y0, x1, y1, (i) => {
        let b = 0;
        for (const z of [0.25, 0.9, 1.5]) {
          const m = this.solidAt(i, z);
          if (m && SMP[m].block) {
            b = 1;
            break;
          }
        }
        this.block[i] = b;
      });
    }
    computeDust(fbm2) {
      const gw = this.gw, gh = this.gh, n = this.n, S2 = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const g = this.gmat[i];
        S2[i] = g === GM.SAND ? 1 : g === GM.DIRT || g === GM.RUBBLE || g === GM.GRASS ? 0.55 : 0;
        if (this.block[i]) S2[i] *= 0.3;
      }
      const tmp = new Float32Array(n), R2 = 13;
      for (let pass = 0; pass < 2; pass++) {
        for (let y = 0; y < gh; y++) {
          let acc2 = 0;
          for (let x = -R2; x < gw + R2; x++) {
            const xa = x + R2, xr = x - R2 - 1;
            if (xa < gw && xa >= 0) acc2 += S2[y * gw + xa];
            if (xr >= 0 && xr < gw) acc2 -= S2[y * gw + xr];
            if (x >= 0 && x < gw) tmp[y * gw + x] = acc2 / (2 * R2 + 1);
          }
        }
        for (let x = 0; x < gw; x++) {
          let acc2 = 0;
          for (let y = -R2; y < gh + R2; y++) {
            const ya = y + R2, yr = y - R2 - 1;
            if (ya < gh && ya >= 0) acc2 += tmp[ya * gw + x];
            if (yr >= 0 && yr < gh) acc2 -= tmp[yr * gw + x];
            if (y >= 0 && y < gh) S2[y * gw + x] = acc2 / (2 * R2 + 1);
          }
        }
      }
      const base = [0, 0, 0, 0.22, 0.3, 0.25, 0.2, 0.06, 0.05, 0, 0, 0.15, 0.06, 0.15];
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const i = y * gw + x, g = this.gmat[i], nz = fbm2(x * 0.03, y * 0.03, 4, 7), nz2 = fbm2(x * 0.11, y * 0.11, 3, 3);
        let d = (base[g] || 0) * (0.4 + nz * 1.2) + S2[i] * 0.9 * (0.35 + nz2);
        if (this.bid[i] && this.hi[i] > this.lo[i]) d *= 0.35;
        this.dust[i] = clamp(Math.round(d * 255), 0, 255);
      }
    }
    pack(x0 = 0, y0 = 0, x1 = this.wm, y1 = this.hm) {
      const H = this.texHgt, M = this.texMat;
      this.rect(x0, y0, x1, y1, (i) => {
        const f = this.flag[i], closed = f & F_CLOSED, o = i * 4;
        H[o] = q32(this.top[i]);
        H[o + 1] = closed ? 0 : q32(this.lo[i]);
        H[o + 2] = closed ? 0 : q32(this.hi[i]);
        let a = (closed ? this.lmat[i] : this.smat[i]) & 31;
        if (f & F_WIN) a |= 32;
        if (f & F_GLASS) a |= 64;
        if (f & F_DOOR) a |= 128;
        H[o + 3] = a;
        M[o] = this.gmat[i];
        M[o + 1] = this.gvar[i] & 127 | (f & F_PROP ? 128 : 0);
        M[o + 2] = this.bid[i];
        M[o + 3] = this.dust[i];
      });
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
      const nw = this.nw, nh = this.nh, gw = this.gw;
      if (!this.walk) {
        this.walk = new Uint8Array(nw * nh);
        this.nav = new Uint8Array(nw * nh);
        this.air = new Uint8Array(nw * nh);
        this.navDoor = new Uint8Array(nw * nh);
      }
      const a = Math.max(0, Math.floor(x0 * 4) - 1), b = Math.min(nw, Math.ceil(x1 * 4) + 1), c = Math.max(0, Math.floor(y0 * 4) - 1), d = Math.min(nh, Math.ceil(y1 * 4) + 1);
      let airOld = false;
      for (let y = c; y < d; y++) for (let x = a; x < b; x++) {
        let w = 1, door = 0, air = 1;
        for (let k = 0; k < 4; k++) {
          const i = (y * 2 + (k >> 1)) * gw + x * 2 + (k & 1);
          if (this.flag[i] & F_DOOR) {
            door = 1;
            if (this.flag[i] & F_CLOSED) air = 0;
            continue;
          }
          if (this.block[i]) w = 0;
          const m = this.solidAt(i, 1.5);
          if (m) air = 0;
        }
        const n = y * nw + x;
        this.walk[n] = w;
        this.navDoor[n] = door;
        if (this.air[n] !== air) {
          this.air[n] = air;
          airOld = true;
        }
      }
      if (airOld) this.airMods.push([a / 4, c / 4, b / 4, d / 4]);
      (this._cq || (this._cq = [])).push([a - 1, c - 1, b + 1, d + 1]);
      for (let y = Math.max(1, c - 1); y < Math.min(nh - 1, d + 1); y++) for (let x = Math.max(1, a - 1); x < Math.min(nw - 1, b + 1); x++) {
        const n = y * nw + x;
        let ok = this.walk[n];
        if (ok) for (let k = 0; k < 8 && ok; k++) {
          const dx = [-1, 0, 1, -1, 1, -1, 0, 1][k], dy = [-1, -1, -1, 0, 0, 1, 1, 1][k];
          if (!this.walk[n + dy * nw + dx]) ok = 0;
        }
        this.nav[n] = ok;
      }
    }
    navCell(x, y) {
      return clamp(Math.floor(y * 4), 0, this.nh - 1) * this.nw + clamp(Math.floor(x * 4), 0, this.nw - 1);
    }
    nearestNav(x, y, maxR = 10) {
      const nw = this.nw, cx = clamp(Math.floor(x * 4), 0, nw - 1), cy = clamp(Math.floor(y * 4), 0, this.nh - 1);
      if (this.nav[cy * nw + cx]) return cy * nw + cx;
      for (let r = 1; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const X = cx + dx, Y = cy + dy;
        if (X < 0 || Y < 0 || X >= nw || Y >= this.nh) continue;
        if (this.nav[Y * nw + X]) return Y * nw + X;
      }
      return -1;
    }
    navLine(a, b) {
      const nw = this.nw;
      let x0 = a % nw, y0 = a / nw | 0;
      const x1 = b % nw, y1 = b / nw | 0;
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      for (let k = 0; k < 400; k++) {
        if (!this.nav[y0 * nw + x0]) return false;
        if (x0 === x1 && y0 === y1) return true;
        const e2 = 2 * err;
        if (e2 > -dy && e2 < dx) {
          if (!this.nav[y0 * nw + x0 + sx] || !this.nav[(y0 + sy) * nw + x0]) return false;
        }
        if (e2 > -dy) {
          err -= dy;
          x0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          y0 += sy;
        }
      }
      return false;
    }
    // ---- plano grueso para las rutas: bloques de 1 m, partidos en las zonas que de verdad se comunican por dentro (hasta 8
    // por bloque). Las uniones entre zonas son exactas: si por aquí no hay camino, no lo hay. Se rehace solo donde cambia
    coarse() {
      const nw = this.nw, nh = this.nh, cw = this.cw = Math.ceil(nw / 4), ch = this.ch = Math.ceil(nh / 4), nav = this.nav, n = cw * ch * 8;
      if (!this.lab) {
        this.lab = new Uint8Array(nw * nh);
        this.cD = new Uint8Array(cw * ch);
        this.cF = new Uint8Array(cw * ch);
        this._cq = [[0, 0, nw, nh]];
        this._cg = new Float32Array(n);
        this._cp = new Int32Array(n);
        this._cs = new Uint32Array(n);
        this._cc = new Uint32Array(n);
        this._cor = new Uint32Array(cw * ch);
        this._rem = new Float32Array(cw * ch);
        this._chp = new Int32Array(n * 2);
        this._chf = new Float32Array(n * 2);
      }
      const lab = this.lab, q = [];
      for (const [x0, y0, x1, y1] of this._cq) for (let Y = Math.max(0, y0 >> 2); Y < Math.min(ch, (y1 >> 2) + 1); Y++) for (let X = Math.max(0, x0 >> 2); X < Math.min(cw, (x1 >> 2) + 1); X++) {
        const ax = X * 4, ay = Y * 4, bx = Math.min(nw, ax + 4), by = Math.min(nh, ay + 4);
        let k = 0, d = 0, f = 0;
        for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
          lab[y * nw + x] = 0;
          if (this.navDoor[y * nw + x]) d = 1;
        }
        for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
          const m = y * nw + x;
          if (nav[m]) f++;
          if (!nav[m] || lab[m]) continue;
          lab[m] = ++k;
          q.push(m);
          while (q.length) {
            const c = q.pop(), cx = c % nw, cy = c / nw | 0;
            if (cx > ax && nav[c - 1] && !lab[c - 1]) {
              lab[c - 1] = k;
              q.push(c - 1);
            }
            if (cx < bx - 1 && nav[c + 1] && !lab[c + 1]) {
              lab[c + 1] = k;
              q.push(c + 1);
            }
            if (cy > ay && nav[c - nw] && !lab[c - nw]) {
              lab[c - nw] = k;
              q.push(c - nw);
            }
            if (cy < by - 1 && nav[c + nw] && !lab[c + nw]) {
              lab[c + nw] = k;
              q.push(c + nw);
            }
          }
        }
        this.cD[Y * cw + X] = d;
        this.cF[Y * cw + X] = f === 16 ? 1 : 0;
      }
      this._cq.length = 0;
    }
    // ruta gruesa de t a s: marca un pasillo de ±2 m a su alrededor y lo que falta desde cada bloque. false: no se puede llegar
    corridor(s, t) {
      if (!this.lab || this._cq.length) this.coarse();
      const nw = this.nw, nh = this.nh, cw = this.cw, ch = this.ch, lab = this.lab, g = this._cg, par = this._cp, st = this._cs, cl = this._cc, hp = this._chp, hf = this._chf, stamp = this._stamp, C3 = (n) => (((n / nw | 0) >> 2) * cw + (n % nw >> 2)) * 8 + lab[n] - 1, a = C3(t), b = C3(s), bx = (b >> 3) % cw, by = (b >> 3) / cw | 0;
      let hs = 0, ok = false;
      const push = (n, f) => {
        let k = hs++;
        while (k > 0) {
          const p = k - 1 >> 1;
          if (hf[p] <= f) break;
          hp[k] = hp[p];
          hf[k] = hf[p];
          k = p;
        }
        hp[k] = n;
        hf[k] = f;
      };
      const F2 = this.cF, go = (c, m, cost) => link(c, C3(m), cost), link = (c, n, cost) => {
        if (cl[n] === stamp) return;
        const ng = g[c] + cost + (this.cD[n >> 3] ? 0.4 : 0);
        if (st[n] === stamp && ng >= g[n]) return;
        st[n] = stamp;
        g[n] = ng;
        par[n] = c;
        const dx = Math.abs((n >> 3) % cw - bx), dy = Math.abs(((n >> 3) / cw | 0) - by);
        push(n, ng + (dx + dy - 0.5858 * Math.min(dx, dy)) * 1.1);
      };
      g[a] = 0;
      st[a] = stamp;
      par[a] = -1;
      push(a, 0);
      while (hs > 0) {
        const c = hp[0], ln = hp[--hs], lf = hf[hs];
        {
          let k = 0;
          for (; ; ) {
            let q = 2 * k + 1;
            if (q >= hs) break;
            if (q + 1 < hs && hf[q + 1] < hf[q]) q++;
            if (hf[q] >= lf) break;
            hp[k] = hp[q];
            hf[k] = hf[q];
            k = q;
          }
          hp[k] = ln;
          hf[k] = lf;
        }
        if (cl[c] === stamp) continue;
        cl[c] = stamp;
        if (c === b) {
          ok = true;
          break;
        }
        const l = (c & 7) + 1, x0 = (c >> 3) % cw * 4, y0 = ((c >> 3) / cw | 0) * 4, w = x0 > 0, e = x0 + 4 < nw, u = y0 > 0, o = y0 + 4 < nh, i0 = y0 * nw + x0, B = c >> 3;
        if (F2[B] && w && e && u && o && F2[B - 1] && F2[B + 1] && F2[B - cw] && F2[B + cw] && F2[B - cw - 1] && F2[B - cw + 1] && F2[B + cw - 1] && F2[B + cw + 1]) {
          link(c, c - 8, 1);
          link(c, c + 8, 1);
          link(c, c - cw * 8, 1);
          link(c, c + cw * 8, 1);
          link(c, c - cw * 8 - 8, 1.4142);
          link(c, c - cw * 8 + 8, 1.4142);
          link(c, c + cw * 8 - 8, 1.4142);
          link(c, c + cw * 8 + 8, 1.4142);
          continue;
        }
        for (let k = 0; k < 4; k++) {
          let m;
          if (w && lab[m = i0 + k * nw] === l && lab[m - 1]) go(c, m - 1, 1);
          if (e && lab[m = i0 + k * nw + 3] === l && lab[m + 1]) go(c, m + 1, 1);
          if (u && lab[m = i0 + k] === l && lab[m - nw]) go(c, m - nw, 1);
          if (o && lab[m = i0 + 3 * nw + k] === l && lab[m + nw]) go(c, m + nw, 1);
        }
        const dg = (m, dx, dy) => {
          if (lab[m] === l && lab[m + dx] && lab[m + dy] && lab[m + dx + dy]) go(c, m + dx + dy, 1.4142);
        };
        if (w && u) dg(i0, -1, -nw);
        if (e && u) dg(i0 + 3, 1, -nw);
        if (w && o) dg(i0 + 3 * nw, -1, nw);
        if (e && o) dg(i0 + 3 * nw + 3, 1, nw);
      }
      if (!ok) return false;
      const cor = this._cor, rem = this._rem;
      for (let c = b; c !== -1; c = par[c]) {
        const x = (c >> 3) % cw, y = (c >> 3) / cw | 0;
        for (let Y = Math.max(0, y - 2); Y <= Math.min(ch - 1, y + 2); Y++) for (let X = Math.max(0, x - 2); X <= Math.min(cw - 1, x + 2); X++) {
          const n = Y * cw + X;
          const r = g[c];
          if (cor[n] !== stamp || r < rem[n]) {
            cor[n] = stamp;
            rem[n] = r;
          }
        }
      }
      return true;
    }
    findPath(sx, sy, tx, ty, maxExp = 22e3) {
      const nw = this.nw, nh = this.nh, N = nw * nh;
      if (!this._g) {
        this._g = new Float32Array(N);
        this._p = new Int32Array(N);
        this._st = new Uint32Array(N);
        this._cl = new Uint32Array(N);
        this._hp = new Int32Array(N);
        this._hf = new Float32Array(N);
        this._stamp = 0;
      }
      const s = this.nearestNav(sx, sy, 6), t = this.nearestNav(tx, ty, 10);
      if (s < 0 || t < 0) return null;
      this._stamp++;
      if (!this.corridor(s, t)) return null;
      if (!this.search(s, t, 6e4, true)) {
        this._stamp++;
        if (!this.search(s, t, maxExp, false)) return null;
      }
      const par = this._p;
      const raw = [];
      for (let n = t; n !== -1; n = par[n]) raw.push(n);
      raw.reverse();
      const out = [];
      let i = 0;
      while (i < raw.length - 1) {
        let j = raw.length - 1;
        while (j > i + 1 && !this.navLine(raw[i], raw[j])) j = Math.max(i + 1, j - Math.max(1, j - i >> 2));
        out.push(raw[j]);
        i = j;
      }
      return out.map((n) => [(n % nw + 0.5) * 0.25, ((n / nw | 0) + 0.5) * 0.25]);
    }
    // búsqueda A* en la rejilla fina; boxed: solo por el pasillo marcado
    search(s, t, maxExp, boxed) {
      const nw = this.nw, nh = this.nh, nav = this.nav, door = this.navDoor, cor = this._cor, rem = this._rem, cw = this.cw, g = this._g, par = this._p, st = this._st, cl = this._cl, hp = this._hp, hf = this._hf, stamp = this._stamp;
      const KR = 4.6, txc = t % nw, tyc = t / nw | 0, H = (n) => {
        const dx = Math.abs(n % nw - txc), dy = Math.abs((n / nw | 0) - tyc);
        const o = (dx + dy + (1.4142 - 2) * Math.min(dx, dy)) * 1.15;
        return boxed ? Math.max(o, rem[((n / nw | 0) >> 2) * cw + (n % nw >> 2)] * KR) : o;
      };
      let hs = 0;
      const push = (n, f) => {
        let k = hs++;
        while (k > 0) {
          const p = k - 1 >> 1;
          if (hf[p] <= f) break;
          hp[k] = hp[p];
          hf[k] = hf[p];
          k = p;
        }
        hp[k] = n;
        hf[k] = f;
      };
      const pop = () => {
        const r = hp[0], ln = hp[--hs], lf = hf[hs];
        let k = 0;
        for (; ; ) {
          let c = 2 * k + 1;
          if (c >= hs) break;
          if (c + 1 < hs && hf[c + 1] < hf[c]) c++;
          if (hf[c] >= lf) break;
          hp[k] = hp[c];
          hf[k] = hf[c];
          k = c;
        }
        hp[k] = ln;
        hf[k] = lf;
        return r;
      };
      g[s] = 0;
      st[s] = stamp;
      par[s] = -1;
      push(s, H(s));
      const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DC = [1, 1, 1, 1, 1.4142, 1.4142, 1.4142, 1.4142];
      let exp = 0;
      while (hs > 0 && exp++ < maxExp) {
        const c = pop();
        if (cl[c] === stamp) continue;
        cl[c] = stamp;
        if (c === t) return true;
        const cx = c % nw, cy = c / nw | 0;
        for (let k = 0; k < 8; k++) {
          const x = cx + DX[k], y = cy + DY[k];
          if (x < 0 || y < 0 || x >= nw || y >= nh) continue;
          const n = y * nw + x;
          if (!nav[n] || cl[n] === stamp || boxed && cor[(y >> 2) * cw + (x >> 2)] !== stamp) continue;
          if (k >= 4 && (!nav[cy * nw + x] || !nav[y * nw + cx])) continue;
          const ng = g[c] + DC[k] + (door[n] ? 1.5 : 0);
          if (st[n] !== stamp || ng < g[n]) {
            st[n] = stamp;
            g[n] = ng;
            par[n] = c;
            push(n, ng + H(n));
          }
        }
      }
      return false;
    }
    // ---------- campo acústico: distancias por el aire desde el oyente ----------
    soundField(lx, ly) {
      const N = this.nw * this.nh;
      if (!this.sDist) {
        this.sDist = new Float32Array(N);
        this.sPar = new Int32Array(N);
      }
      if (!this._sh) {
        this._sh = new Int32Array(N * 2);
        this._shf = new Float32Array(N * 2);
      }
      fieldKernel(this.air, this.nw, this.nh, lx, ly, this.sDist, this.sPar, this._sh, this._shf);
      this.sfOrigin = [lx, ly];
    }
    // Camino del sonido desde una fuente: longitud por el aire y punto aparente (último hueco visible)
    soundPath(sx, sy) {
      if (!this.sDist) return null;
      const nw = this.nw;
      let n = clamp(Math.floor(sy * 4), 0, this.nh - 1) * nw + clamp(Math.floor(sx * 4), 0, nw - 1);
      if (this.sDist[n] > 1e8) {
        let best = -1, bd = 1e9;
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
          const m = n + dy * nw + dx;
          if (m >= 0 && m < this.sDist.length && this.sDist[m] < bd) {
            bd = this.sDist[m];
            best = m;
          }
        }
        if (best < 0 || bd > 1e8) return null;
        n = best;
      }
      const len = this.sDist[n];
      const [lx, ly] = this.sfOrigin;
      let px = sx, py = sy, steps = 0;
      for (let m = n; m !== -1 && steps < 600; m = this.sPar[m], steps++) {
        const x = (m % nw + 0.5) * 0.25, y = ((m / nw | 0) + 0.5) * 0.25;
        if (steps % 3 === 0 && this.los(lx, ly, 1.5, x, y, 1.5)) {
          px = x;
          py = y;
          break;
        }
        px = x;
        py = y;
      }
      return { len, x: px, y: py };
    }
    // Sondeo de la geometría alrededor de un punto para elegir la reverberación
    probe(x, y) {
      const k = (x / 2 | 0) + "," + (y / 2 | 0);
      if (!this._probe) this._probe = /* @__PURE__ */ new Map();
      const c = this._probe.get(k);
      if (c && c.v === this.airVersion) return c;
      const N = 16, ds = [];
      let encl = 0;
      for (let a = 0; a < N; a++) {
        const ang = a / N * Math.PI * 2, dx = Math.cos(ang), dy = Math.sin(ang);
        let d = 40;
        this.trace(x, y, x + dx * 40, y + dy * 40, (i, t0) => {
          if (i < 0 || this.solidAt(i, 1.6)) {
            d = t0 * 40;
            return true;
          }
          return false;
        });
        ds.push(d);
        if (d < 30) encl++;
      }
      ds.sort((a, b) => a - b);
      const r = { v: this.airVersion, roof: this.roofed(x, y), mean: ds.reduce((s, v) => s + v, 0) / N, med: ds[N >> 1], min: ds[0], encl: encl / N, max: ds[N - 1] };
      this._probe.set(k, r);
      return r;
    }
  };

  // js/world/props.js
  var CAT = {
    car_sedan: { w: 4.5, d: 1.8, h: 1.45, mat: SM.VEHICLE, engine: 1 },
    car_suv: { w: 4.8, d: 1.95, h: 1.8, mat: SM.VEHICLE, engine: 1 },
    car_pickup: { w: 5.25, d: 1.9, h: 1.8, mat: SM.VEHICLE, engine: 1.1 },
    car_van: { w: 5, d: 2, h: 2.1, mat: SM.VEHICLE, engine: 0.9 },
    car_wreck: { w: 4.4, d: 1.8, h: 1.25, mat: SM.VEHICLE, engine: 1 },
    bus_wreck: { w: 11, d: 2.55, h: 3, mat: SM.VEHICLE, engine: 1.4 },
    motorbike: { w: 1.95, d: 0.7, h: 1.1, mat: SM.VEHICLE },
    container: { w: 6.06, d: 2.44, h: 2.6, mat: SM.SHEET },
    jersey: { w: 3, d: 0.62, h: 0.82, mat: SM.STONE },
    twall: { w: 1.5, d: 0.62, h: 3.6, mat: SM.STONE },
    sandbags: { w: 1.25, d: 0.6, h: 1.05, mat: SM.SANDBAG },
    hesco: { w: 1.05, d: 1.05, h: 2.2, mat: SM.HESCO },
    barrel: { w: 0.6, d: 0.6, h: 0.9, mat: SM.STEEL, circle: 1 },
    crate: { w: 1, d: 0.8, h: 0.8, mat: SM.WOOD, hp: 9 },
    crate_s: { w: 0.62, d: 0.42, h: 0.42, mat: SM.WOOD, hp: 5 },
    ammo: { w: 0.9, d: 0.45, h: 0.45, mat: SM.WOOD, hp: 6 },
    pallet: { w: 1.2, d: 1, h: 0.15, mat: SM.WOOD },
    boxes: { w: 1.2, d: 1, h: 1.15, mat: SM.CARDBOARD, hp: 5 },
    tires: { w: 0.74, d: 0.74, h: 0.8, mat: SM.TIRE, circle: 1 },
    gascyl: { w: 0.32, d: 0.32, h: 1.2, mat: SM.STEEL, circle: 1 },
    generator: { w: 1.6, d: 0.9, h: 1.2, mat: SM.STEEL, emitter: "generator" },
    ac_unit: { w: 0.85, d: 0.42, h: 0.6, mat: SM.APPLIANCE, emitter: "ac" },
    water_tank: { w: 1.1, d: 1.1, h: 1.3, mat: SM.PLASTIC, circle: 1 },
    dish: { w: 0.8, d: 0.8, h: 0.6, mat: SM.STEEL },
    palm: { w: 0.45, d: 0.45, h: 5.6, mat: SM.TRUNK, circle: 1, over: [4.3, 6.2, SM.FOLIAGE, 3.1] },
    olive: { w: 0.4, d: 0.4, h: 2.2, mat: SM.TRUNK, circle: 1, over: [1.9, 4, SM.FOLIAGE, 2.4] },
    shrub: { w: 1.3, d: 1.3, h: 0.9, mat: SM.FOLIAGE, circle: 1 },
    lamp: { w: 0.24, d: 0.24, h: 7, mat: SM.STEEL, circle: 1 },
    pole: { w: 0.3, d: 0.3, h: 8, mat: SM.TRUNK, circle: 1 },
    stall: { w: 2, d: 1.1, h: 0.9, mat: SM.WOOD, over: [2.3, 2.45, SM.AWNING, 1.2] },
    awning: { w: 7, d: 1.8, h: 0, mat: SM.AWNING, over: [2.5, 2.6, SM.AWNING, 1] },
    chair_p: { w: 0.5, d: 0.5, h: 0.8, mat: SM.PLASTIC, hp: 2 },
    table_p: { w: 0.9, d: 0.9, h: 0.72, mat: SM.PLASTIC, circle: 1, hp: 3 },
    bench: { w: 1.8, d: 0.45, h: 0.45, mat: SM.STONE },
    trash: { w: 1.4, d: 1, h: 0.22, mat: SM.CARDBOARD },
    rubble: { w: 2.4, d: 1.8, h: 0.7, mat: SM.STONE },
    bed: { w: 2, d: 1, h: 0.55, mat: SM.FABRIC },
    mattress: { w: 1.9, d: 0.9, h: 0.18, mat: SM.FABRIC },
    rug: { w: 3, d: 2, h: 0, mat: 0 },
    cushions: { w: 3, d: 0.62, h: 0.35, mat: SM.FABRIC },
    low_table: { w: 1, d: 0.6, h: 0.38, mat: SM.WOOD },
    table: { w: 1.6, d: 0.9, h: 0.76, mat: SM.WOOD },
    chair: { w: 0.45, d: 0.45, h: 0.9, mat: SM.WOOD, hp: 3 },
    sofa: { w: 2, d: 0.86, h: 0.85, mat: SM.FABRIC },
    armchair: { w: 0.86, d: 0.86, h: 0.85, mat: SM.FABRIC },
    tv: { w: 1.2, d: 0.45, h: 0.6, mat: SM.WOOD },
    wardrobe: { w: 1.2, d: 0.6, h: 2, mat: SM.WOOD },
    shelf: { w: 1, d: 0.4, h: 1.8, mat: SM.WOOD },
    counter: { w: 3, d: 0.62, h: 0.9, mat: SM.WOOD },
    fridge: { w: 0.72, d: 0.7, h: 1.8, mat: SM.APPLIANCE },
    desk: { w: 1.4, d: 0.7, h: 0.76, mat: SM.WOOD },
    office_chair: { w: 0.62, d: 0.62, h: 1, mat: SM.PLASTIC, hp: 3 },
    cabinet: { w: 0.5, d: 0.62, h: 1.3, mat: SM.STEEL },
    workbench: { w: 2, d: 0.72, h: 0.92, mat: SM.WOOD },
    toolchest: { w: 0.72, d: 0.5, h: 1, mat: SM.STEEL },
    rack: { w: 2.7, d: 1.05, h: 4, mat: SM.STEEL },
    forklift: { w: 2.45, d: 1.15, h: 2.1, mat: SM.ENGINE },
    shop_counter: { w: 3, d: 0.62, h: 1, mat: SM.WOOD },
    shop_shelf: { w: 3, d: 0.45, h: 1.9, mat: SM.STEEL },
    bunk: { w: 2, d: 0.9, h: 1.7, mat: SM.STEEL },
    radio_desk: { w: 1.4, d: 0.7, h: 0.8, mat: SM.WOOD },
    cot: { w: 1.9, d: 0.72, h: 0.45, mat: SM.FABRIC },
    pump: { w: 0.9, d: 0.52, h: 1.9, mat: SM.STEEL },
    scaffold: { w: 6, d: 1, h: 0.15, mat: SM.STEEL, over: [2, 2.12, SM.WOOD, 1] },
    bags: { w: 1.2, d: 0.8, h: 0.55, mat: SM.SANDBAG },
    sandpile: { w: 3, d: 2.4, h: 1, mat: SM.STONE },
    gravel: { w: 2.6, d: 2.2, h: 0.8, mat: SM.STONE },
    wheelbarrow: { w: 1.4, d: 0.62, h: 0.6, mat: SM.STEEL },
    mixer: { w: 1.8, d: 1.2, h: 1.4, mat: SM.STEEL },
    planks: { w: 3, d: 0.9, h: 0.35, mat: SM.WOOD },
    lift: { w: 4.6, d: 2.6, h: 1.9, mat: SM.STEEL, engine: 1 },
    engine_block: { w: 0.9, d: 0.7, h: 0.75, mat: SM.ENGINE },
    sign: { w: 0.3, d: 0.3, h: 4, mat: SM.STEEL, circle: 1 },
    technical: { w: 5.25, d: 1.9, h: 2.2, mat: SM.VEHICLE, engine: 1.1 },
    tentwalls: { w: 6, d: 8, h: 0, mat: 0 },
    lantern: { w: 0.2, d: 0.2, h: 0, mat: 0 },
    laundry: { w: 5, d: 0.2, h: 0, mat: 0 },
    dumpster: { w: 1.9, d: 1.1, h: 1.3, mat: SM.STEEL },
    fuel_tank: { w: 6.2, d: 6.2, h: 5.6, mat: SM.STEEL, circle: 1 },
    haybale: { w: 1.2, d: 0.9, h: 0.9, mat: SM.FABRIC },
    rocks: { w: 1.6, d: 1.2, h: 0.6, mat: SM.STONE }
  };
  function placeProp(world, inst) {
    const d = CAT[inst.type];
    if (!d) throw new Error("Prop desconocido " + inst.type);
    const s = inst.scale || 1, w = (inst.w || d.w) * s, dd = (inst.d || d.d) * s, h = inst.h !== void 0 ? inst.h : d.h;
    const cells = [];
    const rec = (i) => {
      cells.push(i);
      world.flag[i] |= F_PROP;
    };
    if (d.mat && h > 0) {
      if (d.engine) {
        const off = w / 2 - d.engine / 2, ex = inst.x + Math.cos(inst.rot) * off, ey = inst.y + Math.sin(inst.rot) * off;
        world.obb(ex, ey, d.engine, dd * 0.9, inst.rot, (i) => {
          world._prop(i, h, SM.ENGINE);
          rec(i);
        });
      }
      if (d.circle) world.circle(inst.x, inst.y, w / 2, (i) => {
        world._prop(i, h, d.mat);
        rec(i);
      });
      else world.obb(inst.x, inst.y, w, dd, inst.rot, (i) => {
        world._prop(i, h, d.mat);
        rec(i);
      });
    }
    if (d.over) {
      const [zl, zh, m, r] = d.over;
      if (d.circle) world.circle(inst.x, inst.y, r * s, (i) => world._over(i, zl, zh, m));
      else world.obb(inst.x, inst.y, inst.ow || w * r, inst.od || (inst.type === "stall" ? 2.2 : dd * r), inst.rot, (i) => world._over(i, zl, zh, m));
    }
    inst.cells = cells;
    inst.def = d;
    inst.hp = d.hp || 0;
    return inst;
  }
  function removeProp(world, inst) {
    for (const i of inst.cells) {
      if (world.hi[i] > world.lo[i]) {
        world.lo[i] = 0;
      } else {
        world.top[i] = 0;
        world.smat[i] = 0;
        world.lmat[i] = 0;
      }
    }
  }

  // js/world/district.js
  function buildDistrict(world) {
    const W = world, R2 = new RNG(1337);
    const out = { props: [], doors: [], lights: [], emitters: [], spawns: [], marks: [], emplacements: [], labels: [], start: { x: 195.4, y: 44.6, dir: Math.PI } };
    const P = (type, x, y, rot = 0, o = {}) => {
      const inst = placeProp(W, Object.assign({ type, x, y, rot, v: R2.int(0, 999) }, o));
      out.props.push(inst);
      return inst;
    };
    const L = (x, y, z, r, color, int, o = {}) => out.lights.push(Object.assign({ x, y, z, r, color, int }, o));
    const E = (key, x, y, gain2 = 1) => out.emitters.push({ key, x, y, gain: gain2 });
    const M = (type, x, y, w = 1, h = 1, rot = 0, o = {}) => out.marks.push(Object.assign({ type, x, y, w, h, rot }, o));
    const EMP = (id, kind, x, y, dir, arc, ring = 1.55) => {
      out.emplacements.push({ id, kind, x, y, dir, arc });
      const n = 7;
      for (let k = 0; k < n; k++) {
        const a = dir - Math.PI * 0.62 + k * (Math.PI * 1.24 / (n - 1));
        P("sandbags", x + Math.cos(a) * ring, y + Math.sin(a) * ring, a + Math.PI / 2, { w: 1 });
      }
      P("ammo", x - Math.cos(dir) * 1.1 + Math.cos(dir + 1.6) * 0.7, y - Math.sin(dir) * 1.1 + Math.sin(dir + 1.6) * 0.7, dir);
    };
    function door(x, y, o, w, mat = SM.DOOR_WOOD, swing = 1, kind = "door", open = false, t = 0.25) {
      const id = out.doors.length;
      const r = o === "h" ? [x - w / 2, y - t / 2, x + w / 2, y + t / 2] : [x - t / 2, y - w / 2, x + t / 2, y + w / 2];
      W.doorCells(r[0], r[1], r[2], r[3], id, mat);
      const hinge = o === "h" ? [x - w / 2, y] : [x, y - w / 2];
      out.doors.push({ id, rect: r, o, w, mat, swing, kind, hinge, open: false, ang: 0, target: 0, startOpen: open, hp: mat === SM.DOOR_WOOD ? 3 : 99 });
    }
    function building(o) {
      const t = o.t || 0.25, wh = o.wallH || 3, mat = o.mat || SM.PLASTER, pal = o.pal || 0;
      for (const r of o.rooms) W.ground(r[0], r[1], r[2], r[3], r[4] ?? GM.TILE, r[5] ?? 0);
      for (const r of o.rooms) {
        W.solid(r[0] - t / 2, r[1] - t / 2, r[2] + t / 2, r[1] + t / 2, wh, mat, pal);
        W.solid(r[0] - t / 2, r[3] - t / 2, r[2] + t / 2, r[3] + t / 2, wh, mat, pal);
        W.solid(r[0] - t / 2, r[1] - t / 2, r[0] + t / 2, r[3] + t / 2, wh, mat, pal);
        W.solid(r[2] - t / 2, r[1] - t / 2, r[2] + t / 2, r[3] + t / 2, wh, mat, pal);
      }
      for (const w of o.windows || []) {
        const [x, y, or, ww = 1.2] = w;
        if (or === "h") W.window(x - ww / 2, y - t / 2, x + ww / 2, y + t / 2, w[4] || 1, w[5] || 2.1);
        else W.window(x - t / 2, y - ww / 2, x + t / 2, y + ww / 2, w[4] || 1, w[5] || 2.1);
      }
      for (const op of o.openings || []) {
        const [x, y, or, ww] = op;
        if (or === "h") W.opening(x - ww / 2, y - t / 2, x + ww / 2, y + t / 2, op[4] || 2.4);
        else W.opening(x - t / 2, y - ww / 2, x + t / 2, y + ww / 2, op[4] || 2.4);
      }
      for (const d of o.doors || []) door(d[0], d[1], d[2], d[3] || 1, d[4] || SM.DOOR_WOOD, d[5] || 1, d[6] || "door", d[7] || false, t);
      if (o.noRoof) return 0;
      const bid = W.addBuilding({ roof: o.roof || 0, tint: o.tint || 0, name: o.name });
      for (const r of o.rooms) W.roof(bid, r[0] - t / 2, r[1] - t / 2, r[2] + t / 2, r[3] + t / 2, o.h || 3.2, 0);
      for (const r of o.extraRoof || []) W.roof(bid, r[0], r[1], r[2], r[3], o.h || 3.2, 0);
      parapets(bid, o.h || 3.2, o.parapet ?? 0.35);
      return bid;
    }
    function parapets(bid, h, p) {
      if (p <= 0) return;
      const B = W.bld[bid];
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const r of B.rects) {
        x0 = Math.min(x0, r[0]);
        y0 = Math.min(y0, r[1]);
        x1 = Math.max(x1, r[2]);
        y1 = Math.max(y1, r[3]);
      }
      const gw = W.gw, ring = [];
      W.rect(x0, y0, x1, y1, (i, x, y) => {
        if (W.bid[i] !== bid) return;
        let edge = false;
        for (let dy = -2; dy <= 2 && !edge; dy++) for (let dx = -2; dx <= 2; dx++) {
          const X = x + dx, Y = y + dy;
          if (X < 0 || Y < 0 || X >= gw || Y >= W.gh || W.bid[Y * gw + X] !== bid) {
            edge = true;
            break;
          }
        }
        if (edge && W.top[i] >= h && !(W.hi[i] > W.lo[i] && W.lo[i] < 0.05)) ring.push(i);
      });
      for (const i of ring) W.top[i] = h + p;
    }
    const wallSeg = (x0, y0, x1, y1, h, mat, pal) => W.solid(x0, y0, x1, y1, h, mat, pal);
    W.ground(0, 36.5, 112, 51.5, GM.PAVER, 0);
    W.ground(52, 0, 65, 84, GM.PAVER, 1);
    W.ground(0, 39.5, 112, 48.5, GM.ASPHALT, 0);
    W.ground(55, 0, 62, 84, GM.ASPHALT, 2);
    W.ground(0, 39.3, 55, 39.5, GM.CURB, 1);
    W.ground(62, 39.3, 112, 39.5, GM.CURB, 1);
    W.ground(0, 48.5, 55, 48.7, GM.CURB, 1);
    W.ground(62, 48.5, 112, 48.7, GM.CURB, 1);
    W.ground(54.8, 0, 55, 39.3, GM.CURB, 2);
    W.ground(62, 0, 62.2, 39.3, GM.CURB, 2);
    W.ground(54.8, 48.7, 55, 84, GM.CURB, 0);
    W.ground(62, 48.7, 62.2, 84, GM.CURB, 0);
    for (const r of [[0, 39.3, 55, 39.5], [62, 39.3, 112, 39.5], [0, 48.5, 55, 48.7], [62, 48.5, 112, 48.7], [54.8, 0, 55, 39.3], [62, 0, 62.2, 39.3], [54.8, 48.7, 55, 84], [62, 48.7, 62.2, 84]]) W.prop(r[0], r[1], r[2], r[3], 0.15, SM.STONE);
    for (let x = 1; x < 111; x += 6) if (x < 50 || x > 66) M("dash", x + 1.5, 44, 3, 0.15);
    M("line", 27, 40, 54, 0.12);
    M("line", 87, 40, 50, 0.12);
    M("line", 27, 48, 54, 0.12);
    M("line", 87, 48, 50, 0.12);
    for (let y = 2; y < 82; y += 6) if (y < 36 || y > 51) M("dash", 58.5, y + 1.5, 0.15, 3);
    for (let i = 0; i < 8; i++) {
      M("zebra", 53.4, 40.2 + i * 1.05, 2.4, 0.5);
      M("zebra", 63.6, 40.2 + i * 1.05, 2.4, 0.5);
      M("zebra", 55.6 + i * 0.85, 38.1, 0.45, 2.2);
      M("zebra", 55.6 + i * 0.85, 49.9, 0.45, 2.2);
    }
    M("stop", 52.6, 44, 0.3, 8);
    M("stop", 64.4, 44, 0.3, 8);
    for (const [x, y] of [[20, 44.8], [46, 42.5], [74, 45.6], [90, 42.2], [58, 22], [59.5, 66]]) M("manhole", x, y, 0.7, 0.7);
    for (const x of [10, 30, 70, 100]) {
      M("drain", x, 39.85, 0.9, 0.35);
      M("drain", x + 8, 48.15, 0.9, 0.35);
    }
    for (let k = 0; k < 26; k++) M("oil", R2.range(2, 110), R2.range(40.5, 47.5), R2.range(0.5, 1.6), R2.range(0.4, 1), R2.range(0, 3));
    for (let k = 0; k < 10; k++) M("tire", R2.range(5, 105), R2.range(41, 47), R2.range(4, 9), 0.25, R2.range(-0.08, 0.08));
    W.ground(0, 16.5, 52, 20.5, GM.DIRT, 0);
    W.ground(0, 17.6, 52, 19.4, GM.PAVER, 1);
    W.ground(24, 0, 27, 16.5, GM.DIRT, 1);
    W.ground(24, 20.5, 27, 36.5, GM.DIRT, 1);
    for (let k = 0; k < 14; k++) M("stain", R2.range(1, 51), R2.range(16.8, 20.2), R2.range(0.6, 2), R2.range(0.5, 1.4), R2.range(0, 3));
    const bA = building({
      name: "Casa A",
      pal: 1,
      roof: 0,
      tint: 0,
      rooms: [
        [2, 2, 8.5, 7, GM.TILE, 0],
        [8.5, 2, 14.5, 7, GM.TILE, 1],
        [14.5, 2, 22, 7, GM.TILE, 2],
        [2, 7, 7.5, 11.5, GM.WOODF, 0],
        [2, 11.5, 7.5, 15.5, GM.TILE, 2]
      ],
      doors: [[8, 7, "h", 0.95, SM.DOOR_WOOD, 1], [11.5, 7, "h", 1, SM.DOOR_WOOD, 1], [18.5, 7, "h", 1, SM.DOOR_WOOD, -1], [8.5, 4.5, "v", 0.95], [7.5, 9, "v", 0.95, SM.DOOR_WOOD, 1], [7.5, 13.5, "v", 0.95, SM.DOOR_WOOD, -1]],
      windows: [[5.2, 2, "h", 1.2], [11.5, 2, "h", 1.4], [18.2, 2, "h", 1.2], [2, 9.2, "v", 1], [2, 13.5, "v", 1], [13.6, 7, "h", 1.2], [20.6, 7, "h", 1], [22, 4.5, "v", 1], [7.5, 10.8, "v", 0.7]]
    });
    W.ground(7.5, 7, 22, 15.5, GM.TILE, 3);
    wallSeg(7.5, 15.32, 22.18, 15.68, 2.6, SM.ADOBE, 0);
    wallSeg(21.82, 7, 22.18, 15.68, 2.6, SM.ADOBE, 0);
    door(13.2, 15.5, "h", 2.4, SM.DOOR_METAL, -1, "gate", false, 0.36);
    door(22, 11.6, "v", 0.95, SM.DOOR_WOOD, 1, "door", false, 0.36);
    P("bed", 4, 3.2, Math.PI / 2);
    P("wardrobe", 8.05, 3.4, Math.PI / 2);
    P("rug", 4.6, 5.3, 0, { w: 2.4, d: 1.6 });
    P("cushions", 11.5, 2.48, 0, { w: 5.4 });
    P("cushions", 14.05, 4.6, Math.PI / 2, { w: 3 });
    P("rug", 11.3, 4.6, 0, { w: 4, d: 2.5 });
    P("low_table", 11.3, 4.6);
    P("tv", 9.3, 6.5, 0);
    P("counter", 18, 2.46, 0, { w: 4.6, kitchen: 1 });
    P("fridge", 21.45, 2.5);
    P("table", 17.6, 5.2, 0, { w: 1.4, d: 0.8 });
    P("chair", 17, 5.95, Math.PI / 2);
    P("chair", 18.2, 4.45, -Math.PI / 2);
    P("gascyl", 14.95, 2.55);
    P("mattress", 3.3, 8.2);
    P("mattress", 3.3, 9.5);
    P("shelf", 7.1, 10.6, Math.PI / 2);
    P("rug", 4.4, 9, 0, { w: 2.4, d: 2.2 });
    P("crate", 3, 12.4);
    P("crate_s", 3, 13.4);
    P("bags", 4.5, 14.9, 0);
    P("shelf", 6.9, 12.6, Math.PI / 2, { w: 1.6 });
    P("barrel", 2.75, 14.8);
    P("olive", 16.5, 11.8, 0);
    P("water_tank", 20.9, 14.3);
    P("chair_p", 11.8, 10.3, 0.4);
    P("chair_p", 13.2, 10.1, 2.6);
    P("table_p", 12.5, 9.4);
    P("motorbike", 19.2, 9.4, 0.3);
    P("laundry", 13, 13.6, 0, { w: 6 });
    L(12.5, 11, 2.5, 7, [1, 0.72, 0.42], 1.1, { night: 1, kind: "bulb" });
    building({
      name: "Bloque B",
      pal: 3,
      roof: 0,
      tint: 1,
      rooms: [
        [29, 3, 35, 8, GM.TILE, 0],
        [35, 3, 43, 8, GM.TILE, 1],
        [29, 8, 43, 10, GM.TERRAZZO, 0],
        [29, 10, 34, 14, GM.TILE, 2],
        [34, 10, 39, 14, GM.TILE, 2],
        [39, 10, 43, 14, GM.TILE, 3]
      ],
      doors: [[29, 9, "v", 1.1, SM.DOOR_WOOD, 1], [43, 9, "v", 1, SM.DOOR_METAL, -1], [32, 8, "h", 1], [39.5, 8, "h", 1, SM.DOOR_WOOD, -1], [31.5, 10, "h", 1], [36.5, 10, "h", 1, SM.DOOR_WOOD, -1], [41, 10, "h", 1]],
      windows: [[32, 3, "h", 1.2], [37.5, 3, "h", 1.2], [40.6, 3, "h", 1.2], [31.5, 14, "h", 1.2], [36.5, 14, "h", 1.2], [41, 14, "h", 1.2], [29, 5.5, "v", 1], [29, 12, "v", 1], [43, 5.5, "v", 1], [43, 12, "v", 1]]
    });
    P("table", 31.6, 5.4, 0, { w: 1.8, d: 0.9, maps: 1 });
    P("chair", 30.8, 6.3, Math.PI / 2);
    P("chair", 32.4, 4.5, -Math.PI / 2);
    P("ammo", 34.2, 3.55, 0);
    P("ammo", 33.2, 3.55, 0);
    P("radio_desk", 29.9, 7.2, Math.PI / 2, { w: 1.2 });
    P("mattress", 36.8, 3.9);
    P("mattress", 39.1, 3.9);
    P("mattress", 41.5, 4.1, Math.PI / 2);
    P("rug", 38.5, 6.2, 0, { w: 3.6, d: 1.6 });
    P("bed", 30, 12, 0);
    P("wardrobe", 33.4, 11, Math.PI / 2);
    P("counter", 36.5, 13.45, Math.PI, { w: 4.4, kitchen: 1 });
    P("fridge", 34.5, 10.6);
    P("table", 37, 11.6, 0, { w: 1.2, d: 0.7 });
    P("crate", 40, 13.3);
    P("crate", 42.2, 13.3, Math.PI / 2);
    P("gascyl", 39.6, 10.6);
    P("gascyl", 40, 10.55);
    P("boxes", 42.1, 11.3);
    W.ground(43, 3, 52, 14, GM.DIRT, 0);
    P("car_pickup", 47.6, 6.8, Math.PI / 2 + 0.06, { color: 0 });
    P("generator", 50.2, 12.6, 0);
    P("water_tank", 44.5, 4);
    P("water_tank", 45.7, 4);
    P("tires", 50.8, 4.2);
    P("tires", 50.8, 5);
    P("barrel", 44.3, 13);
    E("generator", 50.2, 12.6, 0.9);
    L(50.2, 12, 1.4, 4, [1, 0.85, 0.6], 0.6, { night: 1, kind: "bulb" });
    building({
      name: "Tienda",
      pal: 6,
      roof: 0,
      tint: 2,
      rooms: [[2, 29, 14, 35, GM.TILE, 2], [2, 23, 8, 29, GM.TILE, 0], [8, 23, 14, 29, GM.TILE, 3]],
      doors: [[8, 35, "h", 2, SM.DOOR_METAL, 1, "shutter", true], [5, 29, "h", 1], [11, 29, "h", 1, SM.DOOR_WOOD, -1], [5, 23, "h", 1, SM.DOOR_METAL, 1], [8, 26, "v", 0.95]],
      windows: [[11.6, 35, "h", 2, 0.6, 2.2], [4.2, 35, "h", 1.8, 0.6, 2.2], [2, 26, "v", 1], [14, 26, "v", 1], [14, 32, "v", 1.2]]
    });
    P("shop_counter", 8.6, 31.4, 0, { w: 3.4 });
    P("shop_shelf", 2.4, 32, Math.PI / 2, { w: 4.6 });
    P("shop_shelf", 13.6, 32.6, -Math.PI / 2, { w: 3.6 });
    P("fridge", 13.45, 29.7);
    P("boxes", 6, 29.8);
    P("crate_s", 10.5, 33.9);
    P("crate", 3.1, 24);
    P("crate", 3.1, 25);
    P("boxes", 6.8, 24.1);
    P("shelf", 7.6, 27.6, Math.PI / 2);
    P("desk", 11, 24, 0);
    P("office_chair", 11, 24.9);
    P("mattress", 12.6, 27.3, Math.PI / 2);
    P("ac_unit", 14.35, 30.5, Math.PI / 2);
    E("ac", 14.35, 30.5, 0.6);
    L(8, 32, 2.6, 7, [0.85, 0.95, 1], 1, { night: 1, kind: "tube" });
    W.ground(15, 22.5, 23, 35, GM.TILE, 0);
    for (const r of [[15.2, 26, 18.5, 28.5], [19.5, 30, 22.5, 34.5], [16, 31, 18, 33.5]]) W.ground(r[0], r[1], r[2], r[3], GM.RUBBLE, 0);
    wallSeg(15, 22.4, 19.2, 22.65, 3, SM.BLOCK, 7);
    wallSeg(15, 22.5, 15.25, 27.8, 2.2, SM.BLOCK, 7);
    wallSeg(15, 31.2, 15.25, 35.1, 1.3, SM.BLOCK, 7);
    wallSeg(15, 34.9, 17.6, 35.15, 1.1, SM.BLOCK, 7);
    wallSeg(20.4, 34.9, 23.1, 35.15, 1.6, SM.BLOCK, 7);
    wallSeg(22.85, 26, 23.1, 35.1, 2.6, SM.BLOCK, 7);
    wallSeg(18.9, 22.5, 19.15, 26.6, 1.2, SM.BLOCK, 7);
    P("rubble", 17.2, 27.4, 0.3);
    P("rubble", 21, 32.3, -0.4, { scale: 0.9 });
    P("rubble", 20.5, 24.4, 1.2, { scale: 0.7 });
    P("trash", 16.6, 33.4, 0.7);
    P("sofa", 20.6, 28.6, 1.4, { burned: 1 });
    building({
      name: "Tiendas",
      pal: 0,
      roof: 0,
      tint: 0,
      rooms: [[29, 29.5, 36, 35, GM.TERRAZZO, 1], [36, 29.5, 43, 35, GM.TILE, 2], [43, 29.5, 50, 35, GM.TERRAZZO, 2], [29, 23, 36, 29.5, GM.TILE, 0], [36, 23, 43, 29.5, GM.TILE, 0], [43, 23, 50, 29.5, GM.TILE, 0]],
      doors: [[32.5, 35, "h", 1.8, SM.DOOR_METAL, 1, "shutter", true], [39.5, 35, "h", 1.8, SM.DOOR_METAL, 1, "shutter"], [46.5, 35, "h", 1.8, SM.DOOR_METAL, 1, "shutter", true], [31, 29.5, "h", 1], [38, 29.5, "h", 1, SM.DOOR_WOOD, -1], [45, 29.5, "h", 1], [34, 23, "h", 1, SM.DOOR_METAL], [41, 23, "h", 1, SM.DOOR_METAL, -1], [48, 23, "h", 1, SM.DOOR_METAL]],
      windows: [[30.3, 35, "h", 1.4, 0.7, 2.2], [34.9, 35, "h", 1.6, 0.7, 2.2], [37.3, 35, "h", 1.4, 0.7, 2.2], [41.9, 35, "h", 1.6, 0.7, 2.2], [44.3, 35, "h", 1.4, 0.7, 2.2], [48.7, 35, "h", 1.6, 0.7, 2.2], [29, 26, "v", 1], [50, 26, "v", 1], [50, 32.3, "v", 1.2]]
    });
    for (const [x, y] of [[30.4, 31], [33.6, 31.2], [30.6, 33.5], [34.4, 33.6]]) {
      P("table_p", x, y);
      P("chair_p", x - 0.65, y + 0.1, 0.3);
      P("chair_p", x + 0.62, y - 0.2, 3.3);
    }
    P("shop_counter", 32.4, 29.95, 0, { w: 3 });
    P("fridge", 35.5, 30);
    P("shop_shelf", 36.4, 32.2, Math.PI / 2, { w: 4 });
    P("shop_shelf", 42.6, 32.2, -Math.PI / 2, { w: 4 });
    P("shop_counter", 39.6, 30.1, 0, { w: 2.6 });
    P("boxes", 39, 33);
    P("table", 46.5, 31.4, 0, { w: 2.2, d: 1, fabric: 1 });
    P("shelf", 49.6, 32, -Math.PI / 2, { w: 2.4 });
    P("chair", 45.4, 32.5, 0);
    P("crate_s", 43.6, 34.3);
    P("crate", 30.2, 24);
    P("boxes", 34.8, 24.2);
    P("crate", 37.2, 24, Math.PI / 2);
    P("crate_s", 42, 25);
    P("boxes", 44.2, 24.2);
    P("crate", 48.8, 27.8);
    P("ammo", 46, 24);
    P("awning", 32.5, 35.95, 0, { w: 7, d: 1.75, col: 0 });
    P("awning", 39.5, 35.95, 0, { w: 7, d: 1.75, col: 1 });
    P("awning", 46.5, 35.95, 0, { w: 7, d: 1.75, col: 2 });
    P("ac_unit", 29 - 0.35, 31.5, -Math.PI / 2);
    E("ac", 28.6, 31.5, 0.5);
    L(32.5, 32, 2.6, 7, [1, 0.8, 0.5], 1, { night: 1, kind: "bulb" });
    L(46.5, 32, 2.6, 6, [0.85, 0.95, 1], 0.8, { night: 1, kind: "tube" });
    const stallCols = [0, 1, 2, 3];
    for (const x of [4.5, 8.3, 16.5, 20.2, 31, 35, 39, 44.5, 48]) P("stall", x, 17.05, 0, { col: R2.pick(stallCols), goods: R2.int(0, 3) });
    for (const x of [6.4, 12, 18.5, 30, 36.5, 42, 47]) P("stall", x, 19.95, Math.PI, { col: R2.pick(stallCols), goods: R2.int(0, 3) });
    P("crate_s", 10.4, 17);
    P("crate_s", 10.6, 17.5);
    P("boxes", 26, 16.9);
    P("barrel", 22.6, 20.1);
    P("trash", 27.5, 20, 0.5);
    P("chair_p", 14.2, 17.2, 1);
    E("flap", 20, 18.5, 0.7);
    E("flap", 40, 18.5, 0.7);
    W.ground(66, 2, 111, 35, GM.SLAB, 0);
    for (const r of [[95.5, 3, 110.8, 34.5], [66.5, 27, 80, 34.5]]) W.ground(r[0], r[1], r[2], r[3], GM.DIRT, 1);
    const iw2 = 0.3, ih2 = 2.8, ip = 7;
    wallSeg(66, 2 - iw2 / 2, 111, 2 + iw2 / 2, ih2, SM.BLOCK, ip);
    wallSeg(111 - iw2 / 2, 2, 111 + iw2 / 2, 35, ih2, SM.BLOCK, ip);
    wallSeg(66, 35 - iw2 / 2, 85, 35 + iw2 / 2, ih2, SM.BLOCK, ip);
    wallSeg(91, 35 - iw2 / 2, 111, 35 + iw2 / 2, ih2, SM.BLOCK, ip);
    wallSeg(66 - iw2 / 2, 2, 66 + iw2 / 2, 10, ih2, SM.BLOCK, ip);
    wallSeg(66 - iw2 / 2, 14, 66 + iw2 / 2, 35, ih2, SM.BLOCK, ip);
    building({
      name: "Nave",
      mat: SM.SHEET,
      pal: 0,
      roof: 1,
      tint: 0,
      wallH: 6,
      h: 6.4,
      parapet: 0.2,
      rooms: [[70, 6, 94, 26, GM.GARAGE, 0]],
      doors: [[70, 20, "v", 1, SM.DOOR_METAL, 1]],
      openings: [[82, 26, "h", 4.2, 4.6]],
      windows: [[76, 6, "h", 2, 3.2, 4.4], [86, 6, "h", 2, 3.2, 4.4], [94, 18, "v", 2, 3.2, 4.4]]
    });
    const nave = W.bld.length - 1;
    wallSeg(87.875, 6, 88.125, 12.125, 3, SM.BLOCK, 4);
    wallSeg(87.875, 11.875, 94, 12.125, 3, SM.BLOCK, 4);
    W.ground(88.1, 6.1, 94, 12, GM.TILE, 2);
    door(88, 9.6, "v", 1, SM.DOOR_WOOD, -1);
    W.window(90.3, 11.875, 92.3, 12.125, 1, 2.1);
    P("desk", 91.6, 7, 0);
    P("office_chair", 91.6, 7.8, 0.4);
    P("cabinet", 93.5, 9, -Math.PI / 2);
    P("cabinet", 93.5, 9.6, -Math.PI / 2);
    P("table", 90, 10.4, 0, { w: 1.2, d: 0.7 });
    P("shelf", 88.6, 7, Math.PI / 2);
    for (const y of [9.2, 13.2, 17.2, 21.2]) for (const x of [73.6, 76.45, 79.3]) P("rack", x, y, 0, { goods: R2.int(0, 3) });
    P("forklift", 86, 18.5, Math.PI + 0.2);
    P("pallet", 84.2, 22.8);
    P("boxes", 84.2, 22.8, 0.1);
    P("pallet", 86, 23.6);
    P("boxes", 86, 23.6, -0.1);
    P("crate", 90.5, 15);
    P("crate", 90.5, 16, 0.1);
    P("barrel", 92.8, 23.8);
    P("barrel", 93.4, 24.4);
    P("barrel", 92.6, 24.7);
    P("workbench", 82.5, 6.55, 0);
    P("car_van", 89.5, 20.5, Math.PI / 2 - 0.05, { color: 3 });
    for (const [x, y] of [[76, 11], [76, 19], [86, 11], [86, 19]]) L(x, y, 5.6, 11, [0.82, 0.92, 1], 1.15, { night: 1, kind: "tube", bid: nave });
    E("hum", 82, 16, 0.5);
    const cont = [[97.6, 7.4, 1, 0], [102.6, 7.4, 1, 1], [107.6, 8, 1, 2], [97.6, 15.2, 1, 3], [107.6, 16, 1, 1], [102.6, 19.8, 1, 0], [97.6, 25, 1, 2], [107.6, 26.6, 1, 3], [103, 30.6, 0, 1]];
    cont.forEach(([x, y, v, c], k) => P("container", x, y, v ? Math.PI / 2 : 0, { col: c, h: k === 1 || k === 4 ? 5.2 : 2.6, stacked: k === 1 || k === 4 }));
    building({ name: "Garita", pal: 7, mat: SM.BLOCK, roof: 0, tint: 1, h: 2.9, wallH: 2.6, rooms: [[91.5, 31, 94.2, 33.8, GM.TILE, 2]], doors: [[92.9, 31, "h", 0.9]], windows: [[91.5, 32.4, "v", 1.2], [94.2, 32.4, "v", 1.2], [92.85, 33.8, "h", 1.2]] });
    P("desk", 93.6, 32.4, Math.PI / 2, { w: 1, d: 0.5 });
    P("jersey", 84.2, 36.6, 0.06);
    P("jersey", 92.2, 37, -0.04);
    P("pallet", 69, 31.5);
    P("boxes", 69, 31.5);
    P("crate", 71, 32.6);
    P("dumpster", 68.4, 4);
    for (const [x, y] of [[80, 30], [95.5, 33.5], [68, 16]]) L(x, y, 6.5, 14, [1, 0.75, 0.42], 1.3, { night: 1, kind: "lamp" });
    W.ground(65, 51.5, 85, 67, GM.SLAB, 1);
    W.ground(70.5, 56.8, 77.5, 58.2, GM.CURB, 2);
    W.prop(70.5, 56.8, 77.5, 58.2, 0.15, SM.STONE);
    for (const [x, y] of [[68.8, 54.8], [79.2, 54.8], [68.8, 60.7], [79.2, 60.7]]) W.solid(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 4.8, SM.CONCRETE, 3);
    const canopy = W.addBuilding({ roof: 3, tint: 0, name: "Marquesina" });
    W.roof(canopy, 68, 54, 80, 61.5, 4.8, 0);
    P("pump", 72.5, 57.5, 0);
    P("pump", 75.5, 57.5, 0);
    P("sign", 66.5, 52.6, 0);
    P("car_sedan", 74, 59.6, 0.02, { color: 5 });
    building({
      name: "Quiosco",
      pal: 3,
      roof: 0,
      tint: 0,
      rooms: [[70, 62, 77, 66.5, GM.TILE, 2], [77, 62, 80, 66.5, GM.TILE, 0]],
      doors: [[73.5, 62, "h", 1.2, SM.DOOR_METAL, 1], [77, 64, "v", 0.95], [78.6, 66.5, "h", 0.95, SM.DOOR_METAL, -1]],
      windows: [[71.6, 62, "h", 1.8, 0.6, 2.2], [75.6, 62, "h", 1.8, 0.6, 2.2], [70, 64.2, "v", 1.2]]
    });
    P("shop_shelf", 72, 64.5, 0, { w: 2.4 });
    P("shop_shelf", 72, 66.15, 0, { w: 3.2 });
    P("shop_counter", 75.9, 63.7, Math.PI / 2, { w: 1.8 });
    P("fridge", 70.45, 62.6);
    P("fridge", 71.2, 62.6);
    P("boxes", 78.4, 65.4);
    P("crate", 78.6, 62.8);
    for (const [x, y] of [[71, 55.5], [77, 55.5], [71, 60], [77, 60]]) L(x, y, 4.6, 10, [0.9, 0.97, 1], 1.2, { night: 1, kind: "tube", bid: canopy });
    L(73.5, 64.2, 2.7, 6, [0.9, 0.97, 1], 0.9, { night: 1, kind: "tube" });
    building({
      name: "Taller",
      pal: 7,
      mat: SM.BLOCK,
      roof: 1,
      tint: 1,
      wallH: 4,
      h: 4.4,
      rooms: [[86, 54, 100, 68, GM.GARAGE, 1], [100, 54, 104, 60, GM.TILE, 2], [100, 60, 104, 68, GM.GARAGE, 0]],
      doors: [[89.5, 54, "h", 3.6, SM.DOOR_METAL, 1, "shutter", true], [96.2, 54, "h", 3.6, SM.DOOR_METAL, 1, "shutter"], [100, 57, "v", 0.95], [100, 64.5, "v", 0.95, SM.DOOR_WOOD, -1], [95, 68, "h", 1, SM.DOOR_METAL]],
      windows: [[102, 54, "h", 1.2], [104, 57, "v", 1.2], [90, 68, "h", 1.8, 2, 3.2], [104, 64, "v", 1.4, 2, 3]]
    });
    P("lift", 90.6, 61.4, Math.PI / 2, { color: 2 });
    P("car_sedan", 96.8, 62.4, -Math.PI / 2 + 0.04, { color: 1, hood: 1 });
    P("workbench", 92.6, 67.4, 0, { w: 3 });
    P("toolchest", 88, 67.5, 0);
    P("toolchest", 86.6, 64, Math.PI / 2);
    P("tires", 98.9, 55.2);
    P("tires", 98.9, 56);
    P("tires", 98.1, 55.2);
    P("barrel", 86.7, 55);
    P("barrel", 86.7, 55.7);
    P("engine_block", 94.2, 65.8, 0.4);
    P("pallet", 94.2, 65.8, 0.4);
    P("desk", 102.3, 55.6, 0);
    P("office_chair", 102.3, 56.4);
    P("cabinet", 103.5, 58.8, -Math.PI / 2);
    P("shelf", 100.6, 66, Math.PI / 2, { w: 2.4 });
    P("tires", 103.2, 66.9);
    P("boxes", 102.8, 61.2);
    L(91, 61, 3.9, 9, [0.9, 0.96, 1], 1, { night: 1, kind: "tube" });
    E("ac", 104.4, 56, 0.4);
    W.ground(65, 69, 111, 83.5, GM.ASPHALT, 1);
    wallSeg(65, 83.35, 111, 83.65, 0.95, SM.BLOCK, 7);
    wallSeg(110.85, 69, 111.15, 83.65, 0.95, SM.BLOCK, 7);
    for (let x = 67; x < 109; x += 2.6) {
      M("bay", x, 73, 0.12, 5);
      M("bay", x, 80.6, 0.12, 5);
    }
    M("line", 88, 75.6, 42, 0.12);
    M("line", 88, 78, 42, 0.12);
    const carCols = [0, 1, 2, 3, 4, 5, 6];
    for (const [x, y, r, t] of [[68.3, 73.2, 1.55, "car_sedan"], [73.5, 73, 1.6, "car_suv"], [78.7, 73.3, 1.52, "car_sedan"], [86.5, 73.1, 1.6, "car_pickup"], [99.5, 73, 1.57, "car_sedan"], [70.9, 80.7, -1.58, "car_suv"], [81.3, 80.5, -1.5, "car_sedan"], [94.3, 80.8, -1.6, "car_van"], [104.7, 80.6, -1.57, "car_sedan"]]) P(t, x, y, r, { color: R2.pick(carCols) });
    P("car_wreck", 89.2, 77, 0.3, { fire: 1 });
    L(89.2, 77, 1.2, 8, [1, 0.55, 0.18], 1.6, { fire: 1 });
    E("fire", 89.2, 77, 1);
    P("lamp", 76, 77);
    P("lamp", 100, 77);
    L(76, 77, 6.8, 15, [1, 0.72, 0.38], 1.3, { night: 1, kind: "lamp" });
    L(100, 77, 6.8, 15, [1, 0.72, 0.38], 1.3, { night: 1, kind: "lamp" });
    W.ground(4, 54, 30, 80, GM.DIRT, 0);
    W.ground(0, 51.5, 34, 54, GM.SAND, 0);
    const hx2 = (x0, y0, x1, y1) => {
      const horiz = x1 - x0 > y1 - y0;
      const n = Math.round((horiz ? x1 - x0 : y1 - y0) / 1.05);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        P("hesco", horiz ? x0 + (x1 - x0) * t : (x0 + x1) / 2, horiz ? (y0 + y1) / 2 : y0 + (y1 - y0) * t, 0);
      }
    };
    hx2(4, 54, 14, 55.05);
    hx2(18, 54, 30, 55.05);
    hx2(4, 55, 5.05, 79);
    hx2(4, 79, 30, 80.05);
    hx2(28.95, 55, 30, 79);
    P("jersey", 12.6, 52.7, 0);
    P("jersey", 17.6, 53.1, 0.05);
    P("jersey", 9, 50.4, 0.12, {});
    P("twall", 31.5, 53.5, Math.PI / 2);
    P("twall", 31.5, 55, Math.PI / 2);
    EMP(0, "pkm", 22, 52.5, -1.25, [-1.15, 1.15]);
    building({
      name: "Cuartel",
      pal: 7,
      mat: SM.BLOCK,
      roof: 0,
      tint: 1,
      rooms: [[8, 66, 14, 76, GM.TILE, 0], [14, 66, 20, 71, GM.TILE, 2], [14, 71, 20, 76, GM.TILE, 0]],
      doors: [[11, 66, "h", 1, SM.DOOR_METAL, 1], [14, 68.5, "v", 0.95], [17, 71, "h", 0.95], [20, 73.5, "v", 1, SM.DOOR_METAL, -1]],
      windows: [[16.5, 66, "h", 1.2], [8, 69, "v", 1], [8, 73, "v", 1], [20, 68.5, "v", 1]]
    });
    P("bunk", 9, 68, Math.PI / 2);
    P("bunk", 9, 71.2, Math.PI / 2);
    P("bunk", 9, 74.4, Math.PI / 2);
    P("cabinet", 13.6, 74.8, -Math.PI / 2);
    P("cabinet", 13.6, 74.2, -Math.PI / 2);
    P("radio_desk", 19.5, 67.5, -Math.PI / 2, { w: 1.6 });
    P("table", 16.6, 69.1, 0, { w: 1.6, d: 0.9, maps: 1 });
    P("chair", 15.8, 70, Math.PI / 2);
    P("chair", 17.4, 68.2, -Math.PI / 2);
    P("ammo", 15, 75.4);
    P("ammo", 15, 74.9);
    P("ammo", 16, 75.4);
    P("barrel", 19.4, 75.4);
    P("bags", 18.6, 72);
    P("crate", 15.3, 72.2);
    L(17, 69, 2.6, 6, [1, 0.82, 0.55], 1, { night: 1, kind: "bulb" });
    W.ground(22, 63, 28, 71, GM.DIRT, 1);
    const tent = W.addBuilding({ roof: 2, tint: 0, name: "Tienda campa\xF1a" });
    for (const r of [[22, 63, 28, 63.12], [22, 70.88, 28, 71], [22, 63, 22.12, 71], [27.88, 63, 28, 66.2], [27.88, 67.8, 28, 71]]) W.solid(r[0], r[1], r[2], r[3], 2.2, SM.FABRIC);
    W.roof(tent, 22, 63, 28, 71, 2.7, 0);
    P("tentwalls", 25, 67, 0, { w: 6, d: 8 });
    P("cot", 23.1, 64.6, Math.PI / 2);
    P("cot", 23.1, 67.4, Math.PI / 2);
    P("cot", 26.9, 64.4, Math.PI / 2);
    P("table", 25, 69.6, 0, { w: 1.2, d: 0.7, maps: 1 });
    P("lantern", 25, 69.6);
    L(25, 69.4, 1, 5, [1, 0.75, 0.45], 0.9, { night: 1, kind: "lantern" });
    P("technical", 20.8, 60.2, 0.08, { color: 6 });
    P("generator", 6.6, 63, Math.PI / 2);
    P("barrel", 6, 57.6);
    P("barrel", 6.7, 57.9);
    P("barrel", 6.2, 58.4);
    P("sandbags", 11.5, 60.3, 0);
    P("sandbags", 12.75, 60.3, 0);
    P("ammo", 25.8, 75.5);
    P("ammo", 26.8, 75.5);
    P("crate", 27.2, 77.6);
    P("jersey", 16, 62, Math.PI / 2);
    P("barrel", 12.2, 62.4, 0, { fire: 1 });
    L(12.2, 62.4, 1.3, 6, [1, 0.55, 0.2], 1.2, { fire: 1 });
    E("fire", 12.2, 62.4, 0.6);
    E("generator", 6.6, 63, 0.9);
    E("radio", 19.3, 67.5, 0.7);
    L(16, 56.5, 4.5, 16, [0.95, 0.97, 1], 1.6, { night: 1, kind: "flood", spot: [0, -1, 0.6] });
    W.ground(33, 53, 51, 82, GM.DIRT, 0);
    W.ground(35, 58, 49, 77, GM.SLAB, 2);
    for (const r of [[33, 52.9, 40, 53.03], [44, 52.9, 51, 53.03], [32.94, 53, 33.06, 64], [32.94, 67, 33.06, 82], [50.94, 53, 51.06, 82], [33, 81.94, 51, 82.06]]) W.solid(r[0], r[1], r[2], r[3], 2, SM.FENCE);
    for (const x of [35, 39.7, 44.3, 49]) for (const y of [58, 62.75, 67.5, 72.25, 77]) W.solid(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 3.4, SM.CONCRETE, 3);
    wallSeg(35, 57.875, 39.5, 58.125, 3, SM.BLOCK, 7);
    wallSeg(44.5, 57.875, 49, 58.125, 1.4, SM.BLOCK, 7);
    wallSeg(34.875, 62.8, 35.125, 67.4, 3, SM.BLOCK, 7);
    wallSeg(34.875, 72.3, 35.125, 77, 1, SM.BLOCK, 7);
    wallSeg(48.875, 58, 49.125, 66, 2.2, SM.BLOCK, 7);
    wallSeg(39.7, 67.375, 44.3, 67.625, 1.2, SM.BLOCK, 7);
    wallSeg(44.2, 72.125, 49, 72.375, 3, SM.BLOCK, 7);
    const slab = W.addBuilding({ roof: 0, tint: 3, name: "Forjado" });
    W.roof(slab, 34.8, 57.8, 44.5, 67.7, 3.4, 0);
    P("scaffold", 42, 77.9, 0);
    P("bags", 37.6, 70.2, 0.2);
    P("bags", 38.4, 70.9, 0.1);
    P("bags", 46, 61, 1.4);
    P("sandpile", 40, 79.6, 0.2);
    P("gravel", 46.4, 80, -0.3);
    P("wheelbarrow", 43, 74.5, 0.8);
    P("mixer", 37.8, 79.8, 0.1);
    P("planks", 46.8, 69.6, 0.05);
    P("rubble", 42, 64, 0.6, { scale: 0.7 });
    P("pallet", 47, 75);
    P("bags", 47, 75);
    W.ground(0, 51.5, 4, 84, GM.SAND, 0);
    W.ground(0, 80, 33, 84, GM.SAND, 0);
    for (let k = 0; k < 18; k++) {
      const x = R2.range(1, 33), y = R2.range(80.6, 83.6);
      if (fbm(x * 0.4, y * 0.4, 2, 4) > 0.45) W.ground(x - 0.8, y - 0.6, x + 0.8, y + 0.6, GM.GRASS, 0);
    }
    for (const x of [6, 18, 32, 44]) P("palm", x, 37.7, R2.range(0, 6));
    for (const x of [38, 49.5, 70, 82, 96]) P("palm", x, 50.4, R2.range(0, 6));
    for (const [x, y] of [[54, 12], [63.5, 26], [53.5, 70], [63.6, 60], [49, 1.6], [22.5, 21.4], [26.2, 12.4], [3.2, 18.8]]) P(y < 3 || x < 30 && y > 20 ? "shrub" : "palm", x, y, R2.range(0, 6));
    for (const [x, y] of [[23, 1.4], [0.9, 21], [27.6, 36], [1.5, 50.8], [51.2, 21.2], [33.8, 52], [52.5, 52.5], [64.2, 20], [110.4, 50.5], [86, 50.8], [64.5, 82.5], [44, 82.8]]) P("shrub", x, y, R2.range(0, 6), { scale: R2.range(0.7, 1.2) });
    const lampsN = [12, 26, 40, 68, 82, 96, 108], lampsS = [6, 33, 75, 89, 103];
    for (const x of lampsN) {
      P("lamp", x, 38.95, Math.PI / 2);
      L(x, 39.9, 6.8, 15, [1, 0.68, 0.33], 1.25, { night: 1, kind: "lamp" });
    }
    for (const x of lampsS) {
      P("lamp", x, 49.05, -Math.PI / 2);
      L(x, 48.1, 6.8, 15, [1, 0.68, 0.33], 1.25, { night: 1, kind: "lamp" });
    }
    for (const y of [8, 28, 62, 76]) {
      P("lamp", 54.5, y, 0);
      L(55.4, y, 6.8, 14, [1, 0.68, 0.33], 1.15, { night: 1, kind: "lamp" });
    }
    const poles = [3, 15, 27, 39, 51, 67, 79, 91, 103];
    for (const x of poles) P("pole", x, 36.9, 0, { cable: 12 });
    P("car_sedan", 39.4, 41.6, 0.32, { color: 2, crashed: 1 });
    P("car_wreck", 60.4, 43.6, 1.15, { fire: 1 });
    L(60.4, 43.6, 1.2, 8, [1, 0.55, 0.18], 1.5, { fire: 1 });
    E("fire", 60.4, 43.6, 1);
    P("car_suv", 8.5, 47, 0, { color: 4 });
    P("car_sedan", 47.5, 41, Math.PI + 0.03, { color: 6 });
    P("car_pickup", 72, 41.1, Math.PI - 0.02, { color: 1 });
    P("bus_wreck", 101, 44.4, 0.05);
    P("jersey", 85, 43, Math.PI / 2 + 0.1);
    P("jersey", 85.3, 46, Math.PI / 2 - 0.2);
    P("jersey", 28, 45.5, 0.4);
    P("car_sedan", 56.3, 19.5, Math.PI / 2, { color: 3 });
    P("car_van", 60.9, 28.5, -Math.PI / 2, { color: 0 });
    P("car_wreck", 56.4, 62.5, Math.PI / 2 + 0.1);
    P("car_sedan", 61, 73, Math.PI / 2 + 0.04, { color: 5 });
    P("jersey", 58.6, 33.4, 0.04);
    for (const [x, y, r] of [[52.6, 35.6, 0.4], [64.2, 51.9, 1.2], [1.2, 37.4, 0.1], [111, 37.1, 2], [65.7, 36.9, 0.6], [28.6, 50.9, 2.4]]) P("trash", x, y, r);
    P("rubble", 46, 45.6, 0.4, { scale: 0.6 });
    P("tires", 23.8, 37.2);
    P("dumpster", 51.2, 33, Math.PI / 2);
    P("bench", 70, 37.1, 0);
    P("bench", 92, 50.9, Math.PI);
    P("motorbike", 51.6, 49.8, 2.2);
    P("crate", 110, 37.3, 0.2);
    P("barrel", 110.6, 51);
    P("twall", 105, 37.2, 0);
    P("twall", 106.55, 37.2, 0);
    W.ground(112, 36.5, 176, 51.5, GM.PAVER, 0);
    W.ground(112, 39.5, 176, 48.5, GM.ASPHALT, 0);
    W.ground(112, 39.3, 176, 39.5, GM.CURB, 1);
    W.ground(112, 48.5, 176, 48.7, GM.CURB, 1);
    W.prop(112, 39.3, 176, 39.5, 0.15, SM.STONE);
    W.prop(112, 48.5, 176, 48.7, 0.15, SM.STONE);
    for (let x = 113; x < 175; x += 6) M("dash", x + 1.5, 44, 3, 0.15);
    M("line", 144, 40, 64, 0.12);
    M("line", 144, 48, 64, 0.12);
    for (let k = 0; k < 16; k++) M("oil", R2.range(113, 175), R2.range(40.5, 47.5), R2.range(0.5, 1.6), R2.range(0.4, 1), R2.range(0, 3));
    for (const x of [118, 142, 166]) {
      P("lamp", x, 38.95, Math.PI / 2);
      L(x, 39.9, 6.8, 15, [1, 0.68, 0.33], 1.25, { night: 1, kind: "lamp" });
      P("lamp", x + 12, 49.05, -Math.PI / 2);
      L(x + 12, 48.1, 6.8, 15, [1, 0.68, 0.33], 1.25, { night: 1, kind: "lamp" });
    }
    for (const x of [115, 127, 139, 151, 163, 175]) P("pole", x, 36.9, 0, { cable: 12 });
    for (const x of [121, 147, 159]) P("palm", x, 50.4, R2.range(0, 6));
    P("car_sedan", 141.5, 46.4, 0.05, { color: 1 });
    P("car_wreck", 157, 41.6, -0.4);
    P("car_suv", 168, 41.5, Math.PI + 0.06, { color: 3 });
    P("trash", 160, 37.2, 1);
    P("tires", 152.4, 50.8);
    for (const [x0, x1] of [[114, 118.5], [123, 126]]) {
      for (let x = x0; x < x1; x += 1.05) P("hesco", x + 0.52, 37.4, 0);
    }
    P("jersey", 117.5, 42, 0.1);
    P("jersey", 122, 46.2, -0.08);
    P("jersey", 119.8, 44, Math.PI / 2);
    P("twall", 126.6, 49.6, 0);
    P("twall", 128.2, 49.6, 0);
    EMP(1, "pkm", 121, 38.2, 0.15, [-0.35, 1.15], 1.45);
    W.ground(114, 49, 128, 51.5, GM.SAND, 0);
    P("sandbags", 116, 50.8, 0);
    P("sandbags", 117.3, 50.8, 0);
    P("sandbags", 123.6, 50.9, 0);
    P("crate", 124.6, 49.6);
    P("barrel", 115, 49.6, 0, { fire: 1 });
    L(115, 49.6, 1.3, 6, [1, 0.55, 0.2], 1.2, { fire: 1 });
    E("fire", 115, 49.6, 0.5);
    P("sign", 127.8, 38, 0);
    L(121, 41, 4.5, 14, [0.95, 0.97, 1], 1.4, { night: 1, kind: "flood", spot: [1, 0.3, 0.55] });
    out.labels.push(["PUESTO ESTE", 112, 35.6]);
    W.ground(116, 3, 172, 34, GM.DIRT, 1);
    const cw = 0.35, ch = 2.8;
    wallSeg(116, 3, 172, 3 + cw, ch, SM.CONCRETE, 1);
    wallSeg(116, 34 - cw, 137.6, 34, ch, SM.CONCRETE, 1);
    wallSeg(142.4, 34 - cw, 172, 34, ch, SM.CONCRETE, 1);
    wallSeg(116, 3, 116 + cw, 18, ch, SM.CONCRETE, 1);
    wallSeg(116, 19.2, 116 + cw, 34, ch, SM.CONCRETE, 1);
    wallSeg(172 - cw, 3, 172, 34, ch, SM.CONCRETE, 1);
    door(140, 33.82, "h", 4.8, SM.DOOR_METAL, 1, "gate", true, 0.36);
    door(116.18, 18.6, "v", 1.2, SM.DOOR_METAL, -1, "door", false, 0.36);
    W.ground(126, 8, 152, 26, GM.TILE, 1);
    building({
      name: "Villa",
      pal: 3,
      roof: 0,
      tint: 1,
      h: 3.4,
      wallH: 3.2,
      rooms: [
        [127, 8, 135, 15, GM.TERRAZZO, 0],
        [135, 8, 144, 15, GM.TERRAZZO, 1],
        [144, 8, 151, 15, GM.TILE, 0],
        [127, 15, 133, 21, GM.TILE, 2],
        [133, 15, 139, 21, GM.TERRAZZO, 0],
        [144, 15, 151, 21, GM.TILE, 3],
        [139, 15, 144, 21, GM.TERRAZZO, 2]
      ],
      doors: [[131, 15, "h", 1], [139, 15, "h", 1.6, SM.DOOR_WOOD, 1], [147.5, 15, "h", 1, SM.DOOR_WOOD, -1], [135, 11.5, "v", 1], [144, 11.5, "v", 1, SM.DOOR_WOOD, -1], [133, 18, "v", 1], [144, 18, "v", 1], [141.5, 21, "h", 1.4, SM.DOOR_WOOD, 1], [127, 18, "v", 1, SM.DOOR_METAL, -1]],
      windows: [[131, 8, "h", 1.4], [139.5, 8, "h", 1.6], [147.5, 8, "h", 1.4], [127, 11.5, "v", 1.2], [151, 11.5, "v", 1.2], [151, 18, "v", 1.2], [130, 21, "h", 1.2], [136, 21, "h", 1.2], [147.5, 21, "h", 1.2]]
    });
    P("cushions", 139.5, 8.5, 0, { w: 7.2 });
    P("cushions", 135.5, 11.5, Math.PI / 2, { w: 5 });
    P("rug", 139.5, 11.6, 0, { w: 6, d: 4 });
    P("low_table", 139.5, 11.6);
    P("tv", 143.4, 11.6, -Math.PI / 2);
    P("table", 131, 11.2, 0, { w: 2.4, d: 1.1, maps: 1 });
    P("chair", 129.8, 12.2, Math.PI / 2);
    P("chair", 132.2, 10.2, -Math.PI / 2);
    P("radio_desk", 127.6, 9.6, Math.PI / 2, { w: 1.4 });
    P("ammo", 134.4, 8.6);
    P("ammo", 133.4, 8.6);
    P("cabinet", 128, 14.2, Math.PI / 2);
    P("bed", 147.5, 9.4, 0);
    P("wardrobe", 150.4, 13.5, -Math.PI / 2);
    P("rug", 147.5, 12.4, 0, { w: 2.6, d: 1.6 });
    P("counter", 130, 20.5, Math.PI, { w: 5, kitchen: 1 });
    P("fridge", 127.5, 15.6);
    P("table", 130.2, 17.6, 0, { w: 1.4, d: 0.8 });
    P("gascyl", 132.6, 15.5);
    P("mattress", 134.2, 16.4);
    P("mattress", 134.2, 19.6);
    P("mattress", 137.4, 16.4, Math.PI / 2);
    P("bags", 137.5, 20.2);
    P("bed", 149.6, 17.6, Math.PI / 2);
    P("crate", 145.2, 20.1);
    P("crate", 145.2, 19.1);
    P("ac_unit", 151.35, 16, Math.PI / 2);
    E("ac", 151.4, 16, 0.5);
    L(139.5, 11.6, 3, 8, [1, 0.82, 0.55], 1, { night: 1, kind: "bulb" });
    L(131, 11.2, 3, 7, [0.9, 0.97, 1], 0.9, { night: 1, kind: "tube" });
    for (const [x, y] of [[124, 6.5], [154.5, 6.5], [124, 29.5], [161, 13], [167, 24]]) P("palm", x, y, R2.range(0, 6));
    P("olive", 157.5, 22.5, 0);
    P("water_tank", 153.8, 9);
    P("water_tank", 155, 9);
    P("generator", 162.5, 6, 0);
    E("generator", 162.5, 6, 0.8);
    P("barrel", 164.4, 5.6);
    P("barrel", 165, 6.2);
    P("car_suv", 160, 29.2, 0.02, { color: 0 });
    P("technical", 166.5, 17.5, Math.PI / 2 + 0.05, { color: 6 });
    P("car_pickup", 121, 22, -Math.PI / 2, { color: 4 });
    building({ name: "Guardia", pal: 7, mat: SM.BLOCK, roof: 0, tint: 1, h: 2.9, wallH: 2.6, rooms: [[145, 27, 150, 32, GM.TILE, 2]], doors: [[147.5, 27, "h", 0.9]], windows: [[145, 29.5, "v", 1.1], [150, 29.5, "v", 1.1], [147.5, 32, "h", 1.2]] });
    P("bunk", 148.8, 29.4, Math.PI / 2);
    P("desk", 146, 30.8, Math.PI / 2, { w: 1, d: 0.5 });
    L(147.5, 29.5, 2.4, 5, [1, 0.82, 0.55], 0.9, { night: 1, kind: "bulb" });
    EMP(2, "dshk", 140, 30.4, Math.PI / 2, [-0.75, 0.75], 1.6);
    for (const [x, y] of [[125, 31], [168, 6], [168, 31]]) L(x, y, 6.5, 14, [1, 0.75, 0.42], 1.3, { night: 1, kind: "lamp" });
    out.labels.push(["COMPLEJO", 127, 6]);
    W.ground(113, 53, 176, 85, GM.DIRT, 2);
    for (let y = 56; y < 84; y += 6) W.ground(113, y - 0.35, 176, y + 0.35, GM.GRASS, 0);
    for (const [x0, y0, x1, y1] of [[113, 52.8, 140, 53.15], [146, 52.8, 176, 53.15], [113, 52.8, 113.35, 84], [138.5, 60, 138.85, 70], [113, 71.8, 128, 72.15], [134, 71.8, 146, 72.15]]) wallSeg(x0, y0, x1, y1, 1.15, SM.ADOBE, 0);
    let pk = 0;
    for (let y = 58.5; y < 84; y += 6) for (let x = 117; x < 148; x += 6) {
      if (x > 136 && x < 141 || R2.next() < 0.18) continue;
      P("palm", x + R2.range(-0.8, 0.8), y + R2.range(-0.8, 0.8), R2.range(0, 6));
      pk++;
    }
    for (let k = 0; k < 10; k++) P("shrub", R2.range(115, 150), R2.range(55, 83), R2.range(0, 6), { scale: R2.range(0.6, 1.1) });
    building({
      name: "Granja",
      pal: 1,
      mat: SM.ADOBE,
      roof: 0,
      tint: 2,
      h: 3,
      wallH: 2.8,
      rooms: [[154, 60, 162, 66, GM.DIRT, 1], [162, 60, 168, 66, GM.TILE, 0], [154, 66, 160, 71, GM.DIRT, 1]],
      doors: [[158, 60, "h", 1.1, SM.DOOR_WOOD, 1], [162, 63, "v", 0.95], [157, 66, "h", 0.95, SM.DOOR_WOOD, -1], [165, 66, "h", 1, SM.DOOR_WOOD, 1]],
      windows: [[154, 63, "v", 0.9], [168, 63, "v", 0.9], [165, 60, "h", 1], [160, 68.5, "v", 0.9]]
    });
    P("mattress", 166.4, 61.2);
    P("mattress", 166.4, 64.6);
    P("rug", 165, 62.9, 0, { w: 2.2, d: 2 });
    P("crate", 155, 61);
    P("bags", 156.4, 64.8);
    P("bags", 155.2, 70);
    P("haybale", 158.6, 70);
    P("gascyl", 159.5, 66.6);
    W.ground(150, 71, 172, 80, GM.DIRT, 0);
    for (const [x, y, r] of [[163, 74, 0], [164.4, 74.2, 0.1], [163.6, 75.2, 1.5], [152.4, 73.5, 0.3], [153.8, 73.4, 0.2]]) P("haybale", x, y, r);
    P("car_pickup", 168, 75.5, 2.8, { color: 5 });
    P("water_tank", 152, 64);
    P("pallet", 160.5, 77.6);
    P("bags", 160.5, 77.6);
    building({ name: "Bombeo", pal: 7, mat: SM.BLOCK, roof: 1, tint: 1, h: 2.6, wallH: 2.4, rooms: [[140, 76, 144, 80, GM.SLAB, 0]], doors: [[142, 76, "h", 0.9, SM.DOOR_METAL]], windows: [[144, 78, "v", 0.8]] });
    P("engine_block", 142, 78.6, 0);
    E("hum", 142, 78, 0.35);
    L(158, 63, 2.6, 6, [1, 0.75, 0.45], 0.9, { night: 1, kind: "lantern" });
    out.labels.push(["PALMERAL", 120, 57]);
    out.labels.push(["GRANJA", 154, 58.5]);
    W.ground(0, 85, 176, 99, GM.SAND, 0);
    for (let k = 0; k < 60; k++) {
      const x = R2.range(1, 175), y = R2.range(87, 97);
      W.ground(x - R2.range(0.8, 2.5), y - R2.range(0.4, 1.2), x + R2.range(0.8, 2.5), y + R2.range(0.4, 1.2), GM.GRAVEL, R2.int(0, 2));
    }
    for (const yb of [85.2, 98.6]) for (let x = 0; x < 176; x += 9) {
      if (R2.next() < 0.3 || x > 46 && x < 66) continue;
      wallSeg(x, yb, x + R2.range(4.5, 8), yb + 0.35, R2.range(0.6, 1.1), SM.STONE, 0);
    }
    W.ground(52, 84, 65, 128, GM.PAVER, 1);
    W.ground(55, 84, 62, 128, GM.ASPHALT, 2);
    for (let y = 86; y < 126; y += 6) M("dash", 58.5, y + 1.5, 0.15, 3);
    wallSeg(54.6, 85, 54.95, 99, 1.05, SM.CONCRETE, 3);
    wallSeg(62.05, 85, 62.4, 99, 1.05, SM.CONCRETE, 3);
    for (let k = 0; k < 22; k++) P("rocks", R2.range(2, 174), R2.range(87, 97), R2.range(0, 6), { scale: R2.range(0.6, 1.4) });
    for (let k = 0; k < 14; k++) P("shrub", R2.range(2, 174), R2.range(86, 98), R2.range(0, 6), { scale: R2.range(0.5, 0.9) });
    P("car_wreck", 30, 91.5, 0.9);
    P("car_wreck", 118, 93.4, -0.3);
    P("tires", 82, 90);
    P("trash", 98, 95, 0.4);
    P("trash", 12, 88.4, 2);
    out.labels.push(["WADI", 80, 92]);
    W.ground(0, 99, 52, 128, GM.DIRT, 0);
    building({
      name: "Bloque C",
      pal: 2,
      mat: SM.BLOCK,
      roof: 0,
      tint: 3,
      h: 3.3,
      wallH: 3.1,
      rooms: [
        [6, 104, 11.5, 112.5, GM.TILE, 0],
        [11.5, 104, 17, 112.5, GM.TILE, 2],
        [17, 104, 22.5, 112.5, GM.TILE, 0],
        [22.5, 104, 28, 112.5, GM.TILE, 2],
        [6, 112.5, 28, 114.5, GM.TERRAZZO, 2],
        [6, 114.5, 11.5, 123, GM.TILE, 2],
        [11.5, 114.5, 17, 123, GM.TILE, 0],
        [17, 114.5, 22.5, 123, GM.TILE, 2],
        [22.5, 114.5, 28, 123, GM.TILE, 0]
      ],
      doors: [
        [6, 113.5, "v", 1.2, SM.DOOR_METAL, 1],
        [28, 113.5, "v", 1.2, SM.DOOR_METAL, -1],
        [8.8, 112.5, "h", 0.95],
        [14.2, 112.5, "h", 0.95, SM.DOOR_WOOD, -1],
        [19.8, 112.5, "h", 0.95],
        [25.2, 112.5, "h", 0.95, SM.DOOR_WOOD, -1],
        [8.8, 114.5, "h", 0.95, SM.DOOR_WOOD, -1],
        [14.2, 114.5, "h", 0.95],
        [19.8, 114.5, "h", 0.95, SM.DOOR_WOOD, -1],
        [25.2, 114.5, "h", 0.95]
      ],
      windows: [[8.8, 104, "h", 1.2], [14.2, 104, "h", 1.2], [19.8, 104, "h", 1.2], [25.2, 104, "h", 1.2], [8.8, 123, "h", 1.2], [14.2, 123, "h", 1.2], [19.8, 123, "h", 1.2], [25.2, 123, "h", 1.2], [6, 108, "v", 1], [6, 119, "v", 1], [28, 108, "v", 1], [28, 119, "v", 1]]
    });
    for (const [x, y] of [[8.8, 106], [19.8, 106], [14.2, 121], [25.2, 121]]) {
      P("mattress", x - 1.3, y, Math.PI / 2);
      P("rug", x + 0.5, y + 1, 0, { w: 2, d: 1.6 });
    }
    P("table", 14.2, 108.4, 0, { w: 1.4, d: 0.8 });
    P("chair", 13.4, 109.2, Math.PI / 2);
    P("sofa", 25.2, 105, 0);
    P("tv", 25.2, 111.9, Math.PI);
    P("counter", 8.8, 122.5, Math.PI, { w: 3.6, kitchen: 1 });
    P("fridge", 6.6, 115.2);
    P("crate", 20.2, 116);
    P("ammo", 21.4, 115.2);
    P("bags", 18, 121.8);
    P("wardrobe", 16.4, 105, Math.PI / 2);
    P("bed", 25, 117, 0);
    P("shelf", 11.9, 118, Math.PI / 2);
    L(17, 113.5, 2.9, 9, [0.9, 0.97, 1], 0.8, { night: 1, kind: "tube" });
    building({
      name: "Bloque D",
      pal: 0,
      roof: 0,
      tint: 0,
      h: 3.3,
      wallH: 3.1,
      rooms: [
        [33, 104, 41, 110, GM.TILE, 1],
        [41, 104, 49, 110, GM.TILE, 0],
        [33, 110, 37, 118, GM.TERRAZZO, 0],
        [45, 110, 49, 118, GM.TILE, 2],
        [37, 114, 45, 118, GM.TILE, 3]
      ],
      doors: [[37, 110, "h", 1], [45, 110, "h", 1, SM.DOOR_WOOD, -1], [41, 107, "v", 0.95], [37, 116, "v", 0.95, SM.DOOR_WOOD, -1], [45, 116, "v", 0.95], [41, 114, "h", 1.2], [33, 114, "v", 1.1, SM.DOOR_METAL, 1], [49, 107, "v", 1.1, SM.DOOR_METAL, -1]],
      windows: [[37, 104, "h", 1.4], [45, 104, "h", 1.4], [33, 107, "v", 1.2], [49, 113, "v", 1.2], [35, 118, "h", 1.2], [47, 118, "h", 1.2], [41, 118, "h", 1.4]],
      openings: [[41, 110, "h", 2.4, 2.4]]
    });
    W.ground(37, 110, 45, 114, GM.TILE, 3);
    P("olive", 41, 112, 0, { scale: 0.7 });
    P("chair_p", 39, 111.4, 0.3);
    P("table_p", 39.8, 112.4);
    P("table", 37, 106.8, 0, { w: 1.8, d: 0.9, maps: 1 });
    P("radio_desk", 33.6, 105, Math.PI / 2);
    P("ammo", 40.2, 104.6);
    P("mattress", 46, 105.4);
    P("mattress", 46, 108.2);
    P("cot", 35, 115.5, Math.PI / 2);
    P("cushions", 41, 117.4, 0, { w: 6 });
    for (const [x, y] of [[3, 101], [30.5, 101.5], [50.5, 120], [3, 126]]) P("palm", x, y, R2.range(0, 6));
    P("car_sedan", 30.5, 124, Math.PI / 2, { color: 2 });
    P("dumpster", 50.2, 102, Math.PI / 2);
    P("trash", 29, 103.2, 0.4);
    out.labels.push(["BLOQUES C \xB7 D", 10, 102]);
    W.ground(66, 101, 106, 127, GM.DIRT, 1);
    for (const r of [[66, 101, 106, 101.12], [66, 126.88, 106, 127], [66, 101, 66.12, 110], [66, 114.2, 66.12, 127], [105.88, 101, 106, 127]]) W.solid(r[0], r[1], r[2], r[3], 2, SM.FENCE);
    for (let k = 0; k < 14; k++) {
      const x = 70 + k % 7 * 4.6 + R2.range(-0.5, 0.5), y = k < 7 ? 105 : 122.6;
      P("car_wreck", x, y, Math.PI / 2 + R2.range(-0.25, 0.25));
    }
    for (const [x, y, r, c] of [[92, 112, 0.05, 2], [98.5, 116, Math.PI / 2, 0], [80, 114.6, 0.3, 3]]) P("container", x, y, r, { col: c });
    P("bus_wreck", 84, 110, -0.2);
    for (const [x, y] of [[73, 112], [73.8, 112], [73.4, 112.8], [101, 109], [101.8, 109.4]]) P("tires", x, y);
    P("engine_block", 76.5, 116.8, 0.6);
    P("engine_block", 77.8, 117.4, -0.2);
    building({ name: "Caseta", pal: 7, mat: SM.SHEET, roof: 1, tint: 1, h: 2.8, wallH: 2.6, rooms: [[98, 120, 104, 125, GM.SLAB, 0]], doors: [[98, 122.5, "v", 0.95, SM.DOOR_METAL, 1]], windows: [[101, 120, "h", 1.2]] });
    P("desk", 102.4, 123.8, 0);
    P("toolchest", 99, 124.4, 0);
    P("generator", 95.5, 124.6, 0);
    E("generator", 95.5, 124.6, 0.7);
    out.labels.push(["DESGUACE", 70, 102.6]);
    W.ground(62.5, 99.4, 66, 103, GM.SAND, 0);
    EMP(3, "pkm", 64.2, 101, -Math.PI / 2 - 0.35, [-0.6, 0.55], 1.4);
    W.ground(110, 101, 174, 127, GM.SLAB, 0);
    wallSeg(110, 101, 137.6, 101.35, 2.8, SM.BLOCK, 7);
    wallSeg(142.4, 101, 174, 101.35, 2.8, SM.BLOCK, 7);
    wallSeg(110, 126.65, 174, 127, 2.8, SM.BLOCK, 7);
    wallSeg(110, 101, 110.35, 111.6, 2.8, SM.BLOCK, 7);
    wallSeg(110, 114.4, 110.35, 127, 2.8, SM.BLOCK, 7);
    wallSeg(173.65, 101, 174, 127, 2.8, SM.BLOCK, 7);
    door(140, 101.18, "h", 4.8, SM.DOOR_METAL, -1, "gate", true, 0.36);
    door(110.18, 113, "v", 2.8, SM.DOOR_METAL, 1, "gate", false, 0.36);
    for (const [x, y] of [[118, 108], [126.5, 108], [118, 118.5]]) {
      P("fuel_tank", x, y, 0);
      W.ground(x - 4, y - 4, x + 4, y + 4, GM.GRAVEL, 1);
    }
    for (const [x0, y0, x1, y1] of [[113.6, 103.6, 130.8, 103.9], [113.6, 103.6, 113.9, 123], [113.6, 122.8, 122.6, 123.1], [130.6, 103.6, 130.9, 113]]) wallSeg(x0, y0, x1, y1, 0.9, SM.CONCRETE, 3);
    building({
      name: "Almac\xE9n",
      mat: SM.SHEET,
      pal: 0,
      roof: 1,
      tint: 2,
      wallH: 5,
      h: 5.4,
      parapet: 0.2,
      rooms: [[150, 106, 170, 121, GM.GARAGE, 0]],
      doors: [[150, 117, "v", 1, SM.DOOR_METAL, 1]],
      openings: [[160, 121, "h", 4.6, 4.2]],
      windows: [[156, 106, "h", 2, 2.8, 4], [164, 106, "h", 2, 2.8, 4]]
    });
    for (const y of [109, 113]) for (const x of [153.6, 156.5, 159.4]) P("rack", x, y, 0, { goods: R2.int(0, 3) });
    P("forklift", 165.5, 115.5, 0.3);
    P("pallet", 166, 109);
    P("barrel", 165.6, 108.6);
    P("barrel", 166.4, 109.2);
    P("barrel", 165.8, 109.6);
    P("ammo", 168.4, 118.8);
    P("ammo", 168.4, 118.2);
    P("crate", 167, 119.6);
    building({ name: "Oficina", pal: 3, roof: 0, tint: 1, h: 3, wallH: 2.8, rooms: [[134, 115, 142, 121, GM.TILE, 2]], doors: [[138, 115, "h", 1, SM.DOOR_METAL, 1]], windows: [[134, 118, "v", 1.2], [142, 118, "v", 1.2], [138, 121, "h", 1.4]] });
    P("desk", 139.6, 119.8, 0);
    P("office_chair", 139.6, 119);
    P("cabinet", 134.6, 116, Math.PI / 2);
    P("table", 136.2, 118, 0, { w: 1.2, d: 0.7 });
    P("car_van", 146, 124.4, 0.05, { color: 0 });
    P("technical", 128.5, 124, Math.PI - 0.08, { color: 6 });
    P("generator", 171.4, 103.6, Math.PI / 2);
    E("generator", 171.4, 103.6, 0.8);
    P("barrel", 144, 106);
    P("barrel", 144.7, 106.3);
    P("barrel", 144.2, 106.9);
    P("jersey", 140, 104.6, 0.05);
    EMP(4, "pkm", 140, 103.6, -Math.PI / 2, [-0.85, 0.85], 1.4);
    for (const [x, y] of [[112.5, 104], [172, 104], [112.5, 125], [148, 124]]) L(x, y, 6.5, 14, [1, 0.75, 0.42], 1.3, { night: 1, kind: "lamp" });
    for (const [x, y] of [[155, 113.5], [165, 113.5]]) L(x, y, 4.6, 10, [0.82, 0.92, 1], 1.1, { night: 1, kind: "tube" });
    out.labels.push(["DEP\xD3SITO", 150, 103.6]);
    out.labels.push(["AVENIDA", 20, 45], ["MERCADO", 14, 18.9], ["ZONA INDUSTRIAL", 80, 30], ["GASOLINERA", 68, 53], ["TALLER", 90, 53], ["APARCAMIENTO", 80, 69.6], ["PUESTO DE CONTROL", 8, 57], ["OBRA", 39, 56]);
    P("bus_wreck", 151, 47.4, Math.PI / 2 - 0.12);
    P("container", 156.4, 40.4, Math.PI / 2 + 0.05, { col: 1 });
    P("jersey", 153.6, 37.4, 0.2);
    P("jersey", 158.6, 44.6, Math.PI / 2 + 0.1);
    P("tires", 154, 44.2);
    P("tires", 154.8, 44.8);
    P("rubble", 149, 41, 0.4);
    M("stain", 151, 47.4, 5, 10, 0.1);
    W.ground(176, 30, 200, 60, GM.DIRT, 1);
    W.ground(176, 36.5, 200, 51.5, GM.PAVER, 0);
    W.ground(176, 39.5, 200, 48.5, GM.ASPHALT, 0);
    W.ground(176, 39.3, 200, 39.5, GM.CURB, 1);
    W.ground(176, 48.5, 200, 48.7, GM.CURB, 1);
    W.prop(176, 39.3, 200, 39.5, 0.15, SM.STONE);
    W.prop(176, 48.5, 200, 48.7, 0.15, SM.STONE);
    for (let x = 177; x < 199; x += 6) M("dash", x + 1.5, 44, 3, 0.15);
    for (let y = 30.5; y < 37; y += 1.05) P("hesco", 181.5, y + 0.52, Math.PI / 2);
    for (let y = 51; y < 58; y += 1.05) P("hesco", 181.5, y + 0.52, Math.PI / 2);
    for (let x = 182; x < 199; x += 1.05) {
      P("hesco", x + 0.52, 30.3, 0);
      P("hesco", x + 0.52, 58.4, 0);
    }
    for (let y = 45.6; y < 51.4; y += 1.05) P("hesco", 186, y + 0.52, Math.PI / 2);
    P("car_suv", 189, 41.4, Math.PI, { color: 7 });
    P("car_suv", 192.6, 47.8, Math.PI + 0.05, { color: 7 });
    P("car_pickup", 195, 54, -Math.PI / 2, { color: 7 });
    P("sandbags", 183, 42, Math.PI / 2);
    P("sandbags", 183, 43.2, Math.PI / 2);
    P("sandbags", 183, 46.4, Math.PI / 2);
    P("crate", 196.5, 35);
    P("ammo", 197.4, 35.6);
    P("ammo", 196.2, 36.2);
    P("generator", 197.5, 56, 0);
    for (const [x, y] of [[186, 33], [196, 33], [186, 56]]) P("palm", x, y, R2.range(0, 6));
    out.labels.push(["DESPLIEGUE", 184, 29]);
    const S2 = (sq, x, y, dir, wpn, st, route, o = {}) => out.spawns.push(Object.assign({ sq, x, y, dir, wpn, st, route }, o));
    S2("A", 22, 53.2, -1.25, "akm", "idle", null, { mount: 0, crouch: 1 });
    S2("A", 16, 56.2, -Math.PI / 2, "akm", "idle", null);
    S2("A", 17, 68.6, Math.PI / 2, "akm", "idle", null);
    S2("A", 25, 66.8, 0, "ak74", "idle", null);
    S2("A", 7, 57.5, 0, "akm", "patrol", [[7, 57.5], [26.5, 61.5], [24.5, 77.2], [7.5, 77]]);
    S2("B", 42, 64.5, 0, "ak74", "patrol", [[42, 64.5], [46.5, 70.5], [38.2, 74.8], [37.5, 60.6]]);
    S2("B", 37.6, 60.6, -Math.PI / 2, "akm", "idle", null);
    S2("C", 32.2, 31.8, Math.PI / 2, "akm", "idle", null);
    S2("C", 39.4, 26.2, Math.PI / 2, "ak74", "idle", null);
    S2("C", 46.6, 32.6, Math.PI / 2, "akm", "patrol", [[46.6, 32.6], [45, 26.5], [47.6, 25]]);
    S2("D", 8.6, 32.6, Math.PI / 2, "akm", "idle", null);
    S2("D", 19.6, 29.6, Math.PI / 2, "ak74", "idle", null, { crouch: 1 });
    S2("E", 6, 18.5, 0, "akm", "patrol", [[6, 18.5], [46, 18.5]]);
    S2("E", 7.2, 18.9, 0, "akm", "patrol", [[7.2, 18.9], [47.2, 18.9]], { follow: 1 });
    S2("F", 15, 10.6, Math.PI / 2, "akm", "idle", null);
    S2("F", 11.6, 4.6, Math.PI / 2, "ak74", "idle", null);
    S2("G", 36, 9, 0, "akm", "patrol", [[30.2, 9], [42.2, 9]]);
    S2("G", 31.6, 6.6, 0, "akm", "idle", null);
    S2("H", 92.8, 32.4, Math.PI / 2, "akm", "idle", null);
    S2("H", 78, 15.2, 0, "ak74", "patrol", [[72, 15.2], [83, 15.2], [83, 11.2], [72, 11.2]]);
    S2("H", 91.2, 8.6, Math.PI, "akm", "idle", null);
    S2("H", 100.2, 12, Math.PI / 2, "akm", "patrol", [[100.2, 11.6], [105.1, 22], [100.1, 30.2]]);
    S2("I", 73, 64.6, -Math.PI / 2, "ak74", "idle", null);
    S2("I", 93.2, 59.2, -Math.PI / 2, "akm", "idle", null);
    S2("J", 120.4, 38.9, 0.15, "akm", "idle", null, { mount: 1, crouch: 1 });
    S2("J", 117, 50.2, 0, "akm", "idle", null);
    S2("J", 125, 41, 0, "ak74", "patrol", [[125, 41], [125, 47.5], [116, 47.5], [116, 41]]);
    S2("J", 124.2, 50.2, -0.1, "svd", "idle", null, { crouch: 1 });
    S2("J", 118.6, 50.6, 0.3, "akm", "idle", null);
    S2("K", 139.6, 31, Math.PI / 2, "akm", "idle", null, { mount: 2 });
    S2("K", 147.5, 29.6, Math.PI / 2, "akm", "idle", null, { role: "leader" });
    S2("K", 131, 12.6, 0, "ak74", "idle", null);
    S2("K", 140, 18, Math.PI / 2, "akm", "patrol", [[140, 18], [148, 18], [148, 23.5], [129, 23.5]]);
    S2("K", 155, 12, Math.PI, "akm", "patrol", [[155, 12], [155, 26], [124, 27], [124, 8]]);
    S2("K", 147.6, 11, Math.PI / 2, "pkm", "idle", null, { crouch: 1 });
    S2("L", 130, 66, 0, "akm", "patrol", [[130, 66], [148, 66], [148, 80], [118, 80], [118, 60]]);
    S2("L", 131, 66.6, 0, "akm", "patrol", [[131, 66.6], [149, 66.6], [149, 80.6], [119, 80.6], [119, 60.6]]);
    S2("L", 142.4, 79, Math.PI, "ak74", "idle", null);
    S2("L", 127, 62, 0, "akm", "idle", null);
    S2("L", 128.4, 61.4, Math.PI, "akm", "idle", null);
    S2("N", 63.8, 101.8, -Math.PI / 2, "akm", "idle", null, { mount: 3 });
    S2("N", 52, 100.5, -Math.PI / 2, "akm", "idle", null);
    S2("N", 100, 92, Math.PI, "ak74", "patrol", [[100, 92], [70, 93], [70, 89], [120, 89]]);
    S2("O", 14.2, 108, -Math.PI / 2, "akm", "idle", null);
    S2("O", 25, 119, Math.PI, "ak74", "idle", null);
    S2("O", 17, 113.5, 0, "akm", "patrol", [[8, 113.5], [26, 113.5]]);
    S2("O", 37.5, 106.5, 0, "svd", "idle", null);
    S2("O", 46.5, 114, Math.PI / 2, "pkm", "idle", null, { crouch: 1 });
    S2("P", 88, 116, -Math.PI / 2, "akm", "patrol", [[88, 116], [96, 108], [72, 108], [72, 119]]);
    S2("P", 101, 122.6, Math.PI, "akm", "idle", null);
    S2("Q", 140, 104.6, -Math.PI / 2, "akm", "idle", null, { mount: 4 });
    S2("Q", 138, 118, -Math.PI / 2, "svd", "idle", null);
    S2("Q", 160, 117.5, Math.PI / 2, "akm", "patrol", [[160, 117.5], [168, 110], [152, 110]]);
    S2("Q", 124, 114, 0, "akm", "patrol", [[124, 114], [134, 124], [146, 112], [130, 106]]);
    S2("Q", 166, 104.5, Math.PI / 2, "akm", "idle", null);
    S2("Q", 112.5, 113, 0, "ak74", "idle", null, { crouch: 1 });
    return out;
  }

  // js/world/procgen.js
  var T2 = 0.25;
  var sn = (v, s = 0.5) => Math.round(v / s) * s;
  var NRM = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
  var ANG = { n: -Math.PI / 2, s: Math.PI / 2, e: 0, w: Math.PI };
  var OPP = { n: "s", s: "n", e: "w", w: "e" };
  var SIDES = ["n", "s", "e", "w"];
  var hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  var inside = (a, b) => a[0] >= b[0] - 1e-6 && a[1] >= b[1] - 1e-6 && a[2] <= b[2] + 1e-6 && a[3] <= b[3] + 1e-6;
  var grow = (r, g) => [r[0] - g, r[1] - g, r[2] + g, r[3] + g];
  var onSide = (rr2, r, s) => Math.abs(s === "n" ? rr2[1] - r[1] : s === "s" ? rr2[3] - r[3] : s === "w" ? rr2[0] - r[0] : rr2[2] - r[2]) < 0.01;
  var seg = (r, s) => s === "n" ? { o: "h", c: r[1], a: r[0], b: r[2] } : s === "s" ? { o: "h", c: r[3], a: r[0], b: r[2] } : s === "w" ? { o: "v", c: r[0], a: r[1], b: r[3] } : { o: "v", c: r[2], a: r[1], b: r[3] };
  var rotWall = (s) => {
    const [nx, ny] = NRM[OPP[s]];
    return Math.atan2(-nx, ny);
  };
  var rotHead = (s) => {
    const [nx, ny] = NRM[OPP[s]];
    return Math.atan2(-ny, -nx);
  };
  var SECTORS = ["Alfa", "Charlie", "Delta", "Eco", "Foxtrot", "Golf", "Hotel", "India", "Kilo", "Lima", "Mike", "\xD3scar", "Sierra", "Tango", "V\xEDctor", "Zul\xFA"];
  var sectorName = (seed) => "Sector " + SECTORS[(seed >>> 0) % SECTORS.length];
  function buildProcedural(world, seed) {
    seed = seed >>> 0;
    const W = world, R2 = new RNG((seed ^ 1540483477) >>> 0 || 7);
    const out = { props: [], doors: [], lights: [], emitters: [], spawns: [], marks: [], emplacements: [], labels: [], start: null, seed, name: sectorName(seed), zones: [], dbg: { rooms: [] } };
    const KEEP = [];
    const P = (type, x, y, rot = 0, o = {}) => {
      const inst = placeProp(W, Object.assign({ type, x, y, rot, v: R2.int(0, 999) }, o));
      out.props.push(inst);
      return inst;
    };
    const L = (x, y, z, r, color, int, o = {}) => out.lights.push(Object.assign({ x, y, z, r, color, int }, o));
    const E = (key, x, y, gain2 = 1) => out.emitters.push({ key, x, y, gain: gain2 });
    const M = (type, x, y, w = 1, h = 1, rot = 0, o = {}) => out.marks.push(Object.assign({ type, x, y, w, h, rot }, o));
    const wallSeg = (x0, y0, x1, y1, h, mat, pal) => W.solid(x0, y0, x1, y1, h, mat, pal);
    const foot = (type, x, y, rot, o = {}) => {
      const d = CAT[type], s = o.scale || 1, w = (o.w || d.w) * s, dd = (o.d || d.d) * s;
      const c = Math.abs(Math.cos(rot)), si = Math.abs(Math.sin(rot));
      const hx3 = (w * c + dd * si) / 2, hy = (w * si + dd * c) / 2;
      return [x - hx3, y - hy, x + hx3, y + hy];
    };
    const areaFree = (r) => {
      if (r[0] < 0.3 || r[1] < 0.3 || r[2] > W.wm - 0.3 || r[3] > W.hm - 0.3) return false;
      for (const k of KEEP) if (hit(r, k)) return false;
      let ok = true;
      W.rect(r[0], r[1], r[2], r[3], (i) => {
        if (ok && (W.flag[i] & 4 || W.top[i] > 0.05 && !(W.hi[i] > W.lo[i] && W.lo[i] < 0.05))) ok = false;
      });
      return ok;
    };
    const tryP = (type, x, y, rot = 0, o = {}) => {
      const d = CAT[type];
      if (d.h > 0 && !areaFree(grow(foot(type, x, y, rot, o), 0.05))) return null;
      return P(type, x, y, rot, o);
    };
    const scatter = (r, type, n, o = {}, rotF) => {
      let k = 0;
      for (let t = 0; t < n * 12 && k < n; t++) {
        const rot = rotF ? rotF() : R2.pick([0, Math.PI / 2, R2.range(0, 6.28)]);
        const f = foot(type, 0, 0, rot, o), hx3 = f[2], hy = f[3];
        if (r[2] - r[0] < 2 * hx3 + 0.2 || r[3] - r[1] < 2 * hy + 0.2) return k;
        if (tryP(type, R2.range(r[0] + hx3 + 0.1, r[2] - hx3 - 0.1), R2.range(r[1] + hy + 0.1, r[3] - hy - 0.1), rot, typeof o === "function" ? o() : o)) k++;
      }
      return k;
    };
    function door(x, y, o, w, mat = SM.DOOR_WOOD, swing = 1, kind = "door", open = false, t = T2) {
      const id = out.doors.length;
      const r = o === "h" ? [x - w / 2, y - t / 2, x + w / 2, y + t / 2] : [x - t / 2, y - w / 2, x + t / 2, y + w / 2];
      W.doorCells(r[0], r[1], r[2], r[3], id, mat);
      const hinge = o === "h" ? [x - w / 2, y] : [x, y - w / 2];
      out.doors.push({ id, rect: r, o, w, mat, swing, kind, hinge, open: false, ang: 0, target: 0, startOpen: open, hp: mat === SM.DOOR_WOOD ? 3 : 99 });
      keepDoor(x, y, o, w);
    }
    const keepDoor = (x, y, o, w) => {
      const a = w / 2 + 0.3, p = w + 0.3;
      KEEP.push(o === "h" ? [x - a, y - p, x + a, y + p] : [x - p, y - a, x + p, y + a]);
    };
    const keepWin = (x, y, o, w) => {
      const a = w / 2 + 0.25, p = 0.95;
      KEEP.push(o === "h" ? [x - a, y - p, x + a, y + p] : [x - p, y - a, x + p, y + a]);
    };
    function parapets(bid, h, p) {
      if (p <= 0) return;
      const B = W.bld[bid];
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const r of B.rects) {
        x0 = Math.min(x0, r[0]);
        y0 = Math.min(y0, r[1]);
        x1 = Math.max(x1, r[2]);
        y1 = Math.max(y1, r[3]);
      }
      const gw = W.gw, ring = [];
      W.rect(x0, y0, x1, y1, (i, x, y) => {
        if (W.bid[i] !== bid) return;
        let edge = false;
        for (let dy = -2; dy <= 2 && !edge; dy++) for (let dx = -2; dx <= 2; dx++) {
          const X = x + dx, Y = y + dy;
          if (X < 0 || Y < 0 || X >= gw || Y >= W.gh || W.bid[Y * gw + X] !== bid) {
            edge = true;
            break;
          }
        }
        if (edge && W.top[i] >= h && !(W.hi[i] > W.lo[i] && W.lo[i] < 0.05)) ring.push(i);
      });
      for (const i of ring) W.top[i] = h + p;
    }
    const EMP = (kind, x, y, dir, arc, ring = 1.55) => {
      const id = out.emplacements.length;
      out.emplacements.push({ id, kind, x, y, dir, arc });
      const n = 7;
      for (let k = 0; k < n; k++) {
        const a = dir - Math.PI * 0.62 + k * (Math.PI * 1.24 / (n - 1));
        P("sandbags", x + Math.cos(a) * ring, y + Math.sin(a) * ring, a + Math.PI / 2, { w: 1 });
      }
      P("ammo", x - Math.cos(dir) * 1.1 + Math.cos(dir + 1.6) * 0.7, y - Math.sin(dir) * 1.1 + Math.sin(dir + 1.6) * 0.7, dir);
      KEEP.push([x - ring - 0.6, y - ring - 0.6, x + ring + 0.6, y + ring + 0.6]);
      return id;
    };
    const hx2 = (x0, y0, x1, y1) => {
      const horiz = x1 - x0 > y1 - y0;
      const n = Math.max(1, Math.round((horiz ? x1 - x0 : y1 - y0) / 1.05));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        P("hesco", horiz ? x0 + (x1 - x0) * t : (x0 + x1) / 2, horiz ? (y0 + y1) / 2 : y0 + (y1 - y0) * t, 0);
      }
    };
    let cellN = 0;
    const cellName = () => String.fromCharCode(65 + cellN++ % 26) + (cellN > 26 ? cellN : "");
    const S2 = (sq, x, y, dir, wpn, st, route, o = {}) => out.spawns.push(Object.assign({ sq, x, y, dir, wpn, st, route }, o));
    const rifle = () => R2.chance(0.65) ? "akm" : "ak74";
    function bsp(r, minS, maxS, outR) {
      const w = r[2] - r[0], h = r[3] - r[1];
      if (w <= maxS && h <= maxS || Math.max(w, h) < minS * 2) {
        outR.push(r);
        return;
      }
      const vert = w > h ? true : w < h ? false : R2.chance(0.5), a = vert ? r[0] : r[1], Ln = vert ? w : h;
      let c = sn(a + R2.range(minS, Ln - minS));
      c = Math.min(Math.max(c, Math.ceil((a + minS) * 2) / 2), Math.floor((a + Ln - minS) * 2) / 2);
      if (vert) {
        bsp([r[0], r[1], c, r[3]], minS, maxS, outR);
        bsp([c, r[1], r[2], r[3]], minS, maxS, outR);
      } else {
        bsp([r[0], r[1], r[2], c], minS, maxS, outR);
        bsp([r[0], c, r[2], r[3]], minS, maxS, outR);
      }
    }
    function strip(r, alongX, minS, maxS) {
      const res = [], a0 = alongX ? r[0] : r[1], a1 = alongX ? r[2] : r[3];
      let a = a0;
      while (a1 - a > maxS) {
        let b = sn(a + R2.range(minS, maxS));
        if (a1 - b < minS) b = sn((a + a1) / 2);
        res.push(alongX ? [a, r[1], b, r[3]] : [r[0], a, r[2], b]);
        a = b;
      }
      res.push(alongX ? [a, r[1], a1, r[3]] : [r[0], a, r[2], a1]);
      return res;
    }
    function shared(a, b) {
      if (Math.abs(a[2] - b[0]) < 0.01 || Math.abs(b[2] - a[0]) < 0.01) {
        const c = Math.abs(a[2] - b[0]) < 0.01 ? a[2] : a[0], lo = Math.max(a[1], b[1]), hi = Math.min(a[3], b[3]);
        return hi - lo > 0 ? { o: "v", c, lo, hi } : null;
      }
      if (Math.abs(a[3] - b[1]) < 0.01 || Math.abs(b[3] - a[1]) < 0.01) {
        const c = Math.abs(a[3] - b[1]) < 0.01 ? a[3] : a[1], lo = Math.max(a[0], b[0]), hi = Math.min(a[2], b[2]);
        return hi - lo > 0 ? { o: "h", c, lo, hi } : null;
      }
      return null;
    }
    const doorOn = (sh, w, ext) => {
      const m = 0.6 + w / 2;
      if (sh.hi - sh.lo < 2 * m) return null;
      const p = sn(R2.range(sh.lo + m, sh.hi - m), 0.25);
      return sh.o === "v" ? { x: sh.c, y: p, o: "v", w, ext } : { x: p, y: sh.c, o: "h", w, ext };
    };
    function plan(r, front, kind, blind = []) {
      const back = OPP[front], vertF = front === "n" || front === "s", rooms = [];
      const D2 = vertF ? r[3] - r[1] : r[2] - r[0], Lw = vertF ? r[2] - r[0] : r[3] - r[1];
      let ent = -1, hall = -1;
      if (kind === "apt" && D2 >= 9 && Lw >= 9) {
        const cw = 2, mid = sn((vertF ? r[0] + r[2] : r[1] + r[3]) / 2 - cw / 2);
        const C3 = vertF ? [mid, r[1], mid + cw, r[3]] : [r[0], mid, r[2], mid + cw];
        rooms.push({ r: C3, type: "hall" });
        hall = ent = 0;
        const A = vertF ? [r[0], r[1], mid, r[3]] : [r[0], r[1], r[2], mid], B = vertF ? [mid + cw, r[1], r[2], r[3]] : [r[0], mid + cw, r[2], r[3]];
        for (const side of [A, B]) for (const q of strip(side, !vertF, 3.2, 5.6)) rooms.push({ r: q });
      } else if ((kind === "shop" || kind === "garage") && D2 >= 7.5) {
        const sd = sn(Math.min(D2 - 3, kind === "garage" ? R2.range(7, 9) : R2.range(5, 6.5)));
        const F2 = front === "s" ? [r[0], r[3] - sd, r[2], r[3]] : front === "n" ? [r[0], r[1], r[2], r[1] + sd] : front === "w" ? [r[0], r[1], r[0] + sd, r[3]] : [r[2] - sd, r[1], r[2], r[3]];
        const Bk = front === "s" ? [r[0], r[1], r[2], r[3] - sd] : front === "n" ? [r[0], r[1] + sd, r[2], r[3]] : front === "w" ? [r[0] + sd, r[1], r[2], r[3]] : [r[0], r[1], r[2] - sd, r[3]];
        rooms.push({ r: F2, type: kind });
        ent = 0;
        const q = [];
        bsp(Bk, 2.8, 5.2, q);
        for (const x of q) rooms.push({ r: x });
      } else {
        const q = [];
        bsp(r, kind === "guard" ? 9 : 2.9, kind === "villa" ? 7 : kind === "barracks" ? 6.5 : 5.8, q);
        for (const x of q) rooms.push({ r: x });
      }
      const area = (rm) => (rm.r[2] - rm.r[0]) * (rm.r[3] - rm.r[1]);
      if (ent < 0) {
        let best = -1;
        rooms.forEach((rm, i) => {
          if (onSide(rm.r, r, front) && area(rm) > best) {
            best = area(rm);
            ent = i;
          }
        });
      }
      const doors = [], adj = [];
      for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
        const sh = shared(rooms[i].r, rooms[j].r);
        if (sh && sh.hi - sh.lo >= 2.2) adj.push([i, j, sh]);
      }
      const seen2 = /* @__PURE__ */ new Set([ent]), used2 = /* @__PURE__ */ new Set();
      if (hall >= 0) {
        for (const e of adj) if (e[0] === hall || e[1] === hall) {
          const d = doorOn(e[2], 0.95);
          if (d) {
            doors.push(d);
            seen2.add(e[0]);
            seen2.add(e[1]);
            used2.add(e);
          }
        }
      }
      for (let guard = 0; seen2.size < rooms.length && guard < 200; guard++) {
        const cand = adj.filter((e2) => !used2.has(e2) && seen2.has(e2[0]) !== seen2.has(e2[1]));
        if (!cand.length) break;
        const e = R2.pick(cand), d = doorOn(e[2], 0.95);
        used2.add(e);
        if (!d) continue;
        doors.push(d);
        seen2.add(e[0]);
        seen2.add(e[1]);
      }
      let extra = 0;
      for (const e of adj) if (!used2.has(e) && extra < 2 && R2.chance(kind === "villa" ? 0.4 : 0.2)) {
        const d = doorOn(e[2], 0.95);
        if (d) {
          doors.push(d);
          extra++;
        }
      }
      const rest = rooms.map((rm, i) => i).filter((i) => i !== ent && i !== hall).sort((a, b) => area(rooms[b]) - area(rooms[a]));
      if (rooms[ent] && !rooms[ent].type) rooms[ent].type = kind === "shop" ? "shop" : kind === "garage" ? "garage" : kind === "barracks" ? "bunk" : kind === "farm" ? "stable" : kind === "office" || kind === "guard" ? "office" : "living";
      const order = { house: ["kitchen", "bedroom", "bedroom", "storage", "bedroom"], apt: ["living", "kitchen", "bedroom", "bedroom", "storage", "living", "bedroom", "kitchen"], shop: ["storage", "office", "bedroom"], villa: ["command", "bedroom", "kitchen", "militia", "bedroom", "storage"], barracks: ["command", "storage", "bunk"], farm: ["living", "bedroom", "storage"], office: ["storage", "office"], garage: ["office", "storage"], guard: ["office"] }[kind] || ["storage"];
      rest.forEach((i, k) => {
        const a = area(rooms[i]);
        let t = order[k % order.length];
        if (a < 7.5 && t !== "kitchen") t = "storage";
        if (t === "kitchen" && a < 6) t = "storage";
        rooms[i].type = t;
      });
      const ext = (side, w) => {
        const cands = rooms.map((rm, i) => i).filter((i) => onSide(rooms[i].r, r, side));
        if (!cands.length) return null;
        const pref = side === front ? cands.includes(ent) ? [ent] : [] : hall >= 0 && cands.includes(hall) ? [hall] : [];
        for (const i of pref.concat(shuffle(cands.filter((c) => !pref.includes(c))))) {
          const s = seg(rooms[i].r, side);
          if (i === hall) return { x: s.o === "h" ? (s.a + s.b) / 2 : s.c, y: s.o === "h" ? s.c : (s.a + s.b) / 2, o: s.o, w: Math.min(w, 1.2), ext: side, room: i };
          for (const ww of [w, Math.min(w, 1.8), 1, 0.95]) {
            const d = doorOn({ o: s.o, c: s.c, lo: s.a, hi: s.b }, ww, side);
            if (d) {
              d.room = i;
              return d;
            }
          }
        }
        return null;
      };
      let fd = ext(front, kind === "shop" ? R2.pick([1.8, 2, 2.4]) : kind === "garage" ? 3.2 : kind === "villa" ? 1.6 : R2.pick([1, 1, 1.1, 1.2]));
      if (!fd) {
        for (const s2 of SIDES) if (s2 !== front && !blind.includes(s2) && !fd) fd = ext(s2, 1);
      }
      if (fd) {
        if ((kind === "shop" || kind === "garage") && fd.w >= 1.8) {
          fd.kind = "shutter";
          fd.mat = SM.DOOR_METAL;
          fd.open = R2.chance(kind === "garage" ? 0.7 : 0.45);
        } else fd.mat = R2.chance(0.45) ? SM.DOOR_METAL : SM.DOOR_WOOD;
        doors.push(fd);
      }
      let bd = null;
      if (!blind.includes(back) && (kind === "apt" || kind === "barracks" || R2.chance(kind === "shop" ? 0.8 : 0.6))) {
        bd = ext(back, 1);
        if (bd) {
          bd.mat = SM.DOOR_METAL;
          doors.push(bd);
        }
      }
      const wins = [];
      for (const rm of rooms) for (const s of SIDES) {
        if (!onSide(rm.r, r, s) || blind.includes(s)) continue;
        const g = seg(rm.r, s), Ls = g.b - g.a, shopF = rm.type === "shop" && s === front;
        const n = Ls < 2.6 ? 0 : Ls < 5.6 ? 1 : 2;
        if (!n || rm.type === "hall" && s !== front && s !== back) continue;
        for (let k = 0; k < n; k++) {
          const p = sn(g.a + Ls * (k + 0.5) / n, 0.25), ww = shopF ? R2.pick([1.4, 1.6, 1.8]) : kind === "barracks" || kind === "guard" ? 1 : R2.pick([1, 1.2, 1.2, 1.4]);
          if (doors.some((d) => d.o === g.o && Math.abs((d.o === "h" ? d.y : d.x) - g.c) < 0.01 && Math.abs((d.o === "h" ? d.x : d.y) - p) < (d.w + ww) / 2 + 0.35)) continue;
          if (p - ww / 2 < g.a + 0.45 || p + ww / 2 > g.b - 0.45) continue;
          wins.push(g.o === "h" ? { x: p, y: g.c, o: "h", w: ww, sill: shopF ? 0.6 : 1, head: shopF ? 2.2 : 2.1, side: s } : { x: g.c, y: p, o: "v", w: ww, sill: shopF ? 0.6 : 1, head: shopF ? 2.2 : 2.1, side: s });
        }
      }
      return { r, front, kind, rooms, doors, wins };
    }
    const FLOOR = { garage: [GM.GARAGE], living: [GM.TERRAZZO, GM.TILE], bedroom: [GM.TILE, GM.WOODF], kitchen: [GM.TILE], storage: [GM.TILE, GM.SLAB], hall: [GM.TERRAZZO], shop: [GM.TERRAZZO, GM.TILE], command: [GM.TILE, GM.TERRAZZO], militia: [GM.TILE], bunk: [GM.TILE], office: [GM.TILE], stable: [GM.DIRT] };
    let bCount = 0;
    const PLANS2 = [];
    function raise(pl, st = {}) {
      const wh = st.wallH || 3, mat = st.mat || SM.PLASTER, pal = st.pal ?? 0;
      for (const rm of pl.rooms) {
        const f = FLOOR[rm.type] || [GM.TILE];
        rm.gm = st.floor ?? R2.pick(f);
        W.ground(rm.r[0], rm.r[1], rm.r[2], rm.r[3], rm.gm, R2.int(0, 3));
      }
      for (const rm of pl.rooms) {
        const r = rm.r;
        wallSeg(r[0] - T2 / 2, r[1] - T2 / 2, r[2] + T2 / 2, r[1] + T2 / 2, wh, mat, pal);
        wallSeg(r[0] - T2 / 2, r[3] - T2 / 2, r[2] + T2 / 2, r[3] + T2 / 2, wh, mat, pal);
        wallSeg(r[0] - T2 / 2, r[1] - T2 / 2, r[0] + T2 / 2, r[3] + T2 / 2, wh, mat, pal);
        wallSeg(r[2] - T2 / 2, r[1] - T2 / 2, r[2] + T2 / 2, r[3] + T2 / 2, wh, mat, pal);
      }
      for (const w of pl.wins) {
        if (w.o === "h") W.window(w.x - w.w / 2, w.y - T2 / 2, w.x + w.w / 2, w.y + T2 / 2, w.sill, w.head);
        else W.window(w.x - T2 / 2, w.y - w.w / 2, w.x + T2 / 2, w.y + w.w / 2, w.sill, w.head);
        keepWin(w.x, w.y, w.o, w.w);
      }
      for (const d of pl.doors) {
        if (st.ruin) {
          if (d.o === "h") W.opening(d.x - d.w / 2, d.y - T2 / 2, d.x + d.w / 2, d.y + T2 / 2, 2.3);
          else W.opening(d.x - T2 / 2, d.y - d.w / 2, d.x + T2 / 2, d.y + d.w / 2, 2.3);
          keepDoor(d.x, d.y, d.o, d.w);
        } else door(d.x, d.y, d.o, d.w, d.mat || SM.DOOR_WOOD, R2.chance(0.5) ? 1 : -1, d.kind || "door", d.open || !d.ext && R2.chance(0.3));
      }
      let bid = 0;
      if (!st.noRoof && bCount < 230) {
        bid = W.addBuilding({ roof: st.roof ?? 0, tint: st.tint ?? R2.int(0, 2), name: st.name || "Edificio" });
        bCount++;
        for (const rm of pl.rooms) W.roof(bid, rm.r[0] - T2 / 2, rm.r[1] - T2 / 2, rm.r[2] + T2 / 2, rm.r[3] + T2 / 2, st.h || 3.2, 0);
        parapets(bid, st.h || 3.2, st.parapet ?? 0.35);
      }
      pl.bid = bid;
      pl.posts = [];
      PLANS2.push(pl);
      for (const rm of pl.rooms) furnish(pl, rm, st);
      return pl;
    }
    function furnish(pl, rm, st) {
      const r = rm.r, I = [r[0] + 0.13, r[1] + 0.13, r[2] - 0.13, r[3] - 0.13], w = I[2] - I[0], h = I[3] - I[1];
      const keep = [], doorPts = [], winPosts = [];
      for (const d of pl.doors) {
        const onWall = d.o === "h" ? Math.abs(d.y - r[1]) < 0.01 || Math.abs(d.y - r[3]) < 0.01 : Math.abs(d.x - r[0]) < 0.01 || Math.abs(d.x - r[2]) < 0.01;
        const along = d.o === "h" ? d.x > r[0] && d.x < r[2] : d.y > r[1] && d.y < r[3];
        if (!onWall || !along) continue;
        const a = d.w / 2 + 0.3, p = d.w + 0.3;
        keep.push(d.o === "h" ? [d.x - a, d.y - p, d.x + a, d.y + p] : [d.x - p, d.y - a, d.x + p, d.y + a]);
        const into = d.o === "h" ? Math.abs(d.y - r[1]) < 0.01 ? 1 : -1 : Math.abs(d.x - r[0]) < 0.01 ? 1 : -1;
        doorPts.push(d.o === "h" ? [d.x, d.y + into * 0.5, d] : [d.x + into * 0.5, d.y, d]);
      }
      for (const wn of pl.wins) {
        const onWall = wn.o === "h" ? Math.abs(wn.y - r[1]) < 0.01 || Math.abs(wn.y - r[3]) < 0.01 : Math.abs(wn.x - r[0]) < 0.01 || Math.abs(wn.x - r[2]) < 0.01;
        const along = wn.o === "h" ? wn.x > r[0] && wn.x < r[2] : wn.y > r[1] && wn.y < r[3];
        if (!onWall || !along) continue;
        const a = wn.w / 2 + 0.25, p = 0.95;
        keep.push(wn.o === "h" ? [wn.x - a, wn.y - p, wn.x + a, wn.y + p] : [wn.x - p, wn.y - a, wn.x + p, wn.y + a]);
        const [nx, ny] = NRM[wn.side];
        winPosts.push({ x: wn.x - nx * 0.6, y: wn.y - ny * 0.6, dir: ANG[wn.side], kind: "window", side: wn.side, sill: wn.sill });
      }
      const items = [];
      const blocked = (rc, soft = true) => {
        if (!inside(rc, I)) return true;
        for (const k of keep) if (hit(rc, k)) return true;
        for (const it of items) if (it.solid && hit(rc, grow(it.rect, 0.06))) return true;
        if (soft) {
          for (const it of items) if (it.clear && hit(rc, it.clear)) return true;
        }
        return false;
      };
      const add2 = (type, x, y, rot, o, rect, extra = {}) => {
        const it = Object.assign({ type, x, y, rot, o, rect, solid: CAT[type].h > 0 }, extra);
        items.push(it);
        return it;
      };
      function wall(type, o = {}, mode = "wall", clear = 0, sides = null, fit2 = null) {
        const d = CAT[type];
        for (const s of shuffle(sides || SIDES)) {
          const g = s === "n" || s === "s" ? [I[0], I[2]] : [I[1], I[3]], wallLen = g[1] - g[0];
          const lens = fit2 ? [] : [o.w || d.w];
          if (fit2) for (let Lx = Math.min(fit2[1], wallLen - 0.4); Lx >= fit2[0]; Lx -= 0.4) lens.push(sn(Lx, 0.1));
          for (const len of lens) {
            const oo = fit2 ? Object.assign({}, o, { w: len }) : o, ww = oo.w || d.w, dd = oo.d || d.d;
            const La = mode === "wall" ? ww : dd, Dp = mode === "wall" ? dd : ww;
            if (La > wallLen) continue;
            const cands = [];
            for (let c = g[0] + La / 2 + 0.02; c <= g[1] - La / 2 - 0.02 + 1e-6; c += 0.25) cands.push(c);
            for (const c of shuffle(cands)) {
              let rc, cl = null;
              if (s === "n") {
                rc = [c - La / 2, I[1], c + La / 2, I[1] + Dp];
                if (clear) cl = [rc[0], rc[3], rc[2], rc[3] + clear];
              } else if (s === "s") {
                rc = [c - La / 2, I[3] - Dp, c + La / 2, I[3]];
                if (clear) cl = [rc[0], rc[1] - clear, rc[2], rc[1]];
              } else if (s === "w") {
                rc = [I[0], c - La / 2, I[0] + Dp, c + La / 2];
                if (clear) cl = [rc[2], rc[1], rc[2] + clear, rc[3]];
              } else {
                rc = [I[2] - Dp, c - La / 2, I[2], c + La / 2];
                if (clear) cl = [rc[0] - clear, rc[1], rc[0], rc[3]];
              }
              if (blocked(rc) || cl && blocked(cl, false)) continue;
              const x = (rc[0] + rc[2]) / 2, y = (rc[1] + rc[3]) / 2;
              return add2(type, x, y, mode === "wall" ? rotWall(s) : rotHead(s), oo, rc, { clear: cl, side: s });
            }
          }
        }
        return null;
      }
      function center(type, o = {}, rot = null, jit = 0.6) {
        const d = CAT[type];
        const r0 = rot ?? (w >= h ? 0 : Math.PI / 2);
        for (let k = 0; k < 14; k++) {
          const x = (I[0] + I[2]) / 2 + (k ? R2.range(-jit, jit) * w * 0.3 : 0), y = (I[1] + I[3]) / 2 + (k ? R2.range(-jit, jit) * h * 0.3 : 0);
          const rc = foot(type, x, y, r0, o);
          if (d.h === 0) {
            if (!inside(rc, I) || keep.some((q, i) => i < doorPts.length && hit(rc, q))) continue;
            return add2(type, x, y, r0, o, rc);
          }
          if (blocked(grow(rc, 0.45))) continue;
          return add2(type, x, y, r0, o, rc);
        }
        return null;
      }
      function loose(type, n, o = {}) {
        let c = 0;
        for (let k = 0; k < n * 10 && c < n; k++) {
          const rot = R2.pick([0, Math.PI / 2, R2.range(-0.3, 0.3)]);
          const f = foot(type, 0, 0, rot, o);
          if (w < 2 * f[2] + 0.2 || h < 2 * f[3] + 0.2) continue;
          const x = R2.range(I[0] + f[2] + 0.05, I[2] - f[2] - 0.05), y = R2.range(I[1] + f[3] + 0.05, I[3] - f[3] - 0.05);
          const rc = foot(type, x, y, rot, o);
          if (blocked(grow(rc, 0.08))) continue;
          add2(type, x, y, rot, o, rc);
          c++;
        }
        return c;
      }
      function table2(tw, td, extra = {}) {
        const t = center("table", Object.assign({ w: tw, d: td }, extra));
        if (!t) return null;
        const horiz = Math.abs(Math.cos(t.rot)) > 0.5;
        const spots = horiz ? [[-tw / 4, td / 2 + 0.3, -Math.PI / 2], [tw / 4, -td / 2 - 0.3, Math.PI / 2], [tw / 4, td / 2 + 0.3, -Math.PI / 2]] : [[td / 2 + 0.3, -tw / 4, Math.PI], [-td / 2 - 0.3, tw / 4, 0]];
        for (const [dx, dy, a] of spots) {
          const x = t.x + dx, y = t.y + dy, rc = foot("chair", x, y, 0);
          if (!blocked(rc)) add2("chair", x, y, a + Math.PI / 2, {}, rc);
        }
        return t;
      }
      const mil = st.mil || rm.type === "militia" || rm.type === "command";
      const rug2 = () => {
        if (w > 2.6 && h > 2.2) center("rug", { w: sn(Math.min(3.6, w - 1.2), 0.2), d: sn(Math.min(2.6, h - 1.2), 0.2) }, w >= h ? 0 : Math.PI / 2, 0.2);
      };
      switch (rm.type) {
        case "living":
          rug2();
          wall("cushions", {}, "wall", 0, null, [1.8, 4.2]);
          if (R2.chance(0.6)) wall("cushions", {}, "wall", 0, null, [1.6, 3.2]);
          else wall("sofa", {}, "wall", 0.4);
          center("low_table", {}, null, 0.1);
          wall("tv", {}, "wall", 0.5);
          if (R2.chance(0.4)) wall("armchair");
          if (R2.chance(0.3)) wall("shelf", {}, "wall", 0.4);
          break;
        case "bedroom":
          wall("bed", {}, "head", 0.3);
          if (R2.chance(0.5)) wall(R2.pick(["bed", "mattress"]), {}, "head", 0.2);
          wall("wardrobe", {}, "wall", 0.6);
          if (R2.chance(0.5)) rug2();
          if (R2.chance(0.4)) loose("bags", 1);
          break;
        case "kitchen":
          wall("counter", { kitchen: 1 }, "wall", 0.7, null, [1.8, 3.6]);
          wall("fridge", {}, "wall", 0.6);
          if (w > 2.8 && h > 2.8) table2(sn(Math.min(1.6, w - 1.8), 0.2), 0.8);
          if (R2.chance(0.7)) wall("gascyl");
          if (R2.chance(0.4)) wall("shelf", {}, "wall", 0.4);
          break;
        case "storage": {
          const n = Math.min(6, Math.round(w * h / 4));
          wall("shelf", {}, "wall", 0.4);
          for (let k = 0; k < n; k++) wall(R2.pick(["crate", "crate_s", "boxes", "barrel", "bags", "crate", "tires"]), {}, "wall");
          if (mil) {
            wall("ammo");
            wall("ammo");
          }
          break;
        }
        case "hall":
          if (R2.chance(0.4)) wall("shelf", { w: 0.8 }, "wall", 0.5);
          if (R2.chance(0.3)) wall("crate_s");
          break;
        case "shop": {
          const s0 = OPP[pl.front];
          wall("shop_counter", {}, "wall", 0.8, [s0], [1.6, 3]) || wall("shop_counter", {}, "wall", 0.8, null, [1.6, 3]);
          wall("shop_shelf", {}, "wall", 0.9, null, [1.8, 4.2]);
          wall("shop_shelf", {}, "wall", 0.9, null, [1.6, 3.6]);
          wall("fridge", {}, "wall", 0.6);
          loose(R2.pick(["boxes", "crate_s"]), 2);
          if (R2.chance(0.4)) {
            const t = center("table_p", {}, 0, 0.5);
            if (t) for (const a of [0.3, 3.3]) loose("chair_p", 1);
          }
          break;
        }
        case "command":
          table2(sn(Math.min(2.2, w - 1.8), 0.2), 1, { maps: 1 });
          wall("radio_desk", { w: 1.4 }, "wall", 0.6);
          wall("ammo");
          wall("ammo");
          wall("cabinet", {}, "wall", 0.5);
          E("radio", (I[0] + I[2]) / 2, (I[1] + I[3]) / 2, 0.5);
          break;
        case "militia":
          for (let k = 0; k < 4; k++) wall("mattress", {}, "head", 0.15);
          wall("ammo");
          if (R2.chance(0.6)) wall("ammo");
          rug2();
          loose("bags", 1);
          break;
        case "bunk":
          for (let k = 0; k < 4; k++) wall("bunk", {}, "head", 0.4);
          wall("cabinet", {}, "wall", 0.5);
          wall("cabinet", {}, "wall", 0.5);
          break;
        case "office":
          wall("desk", {}, "wall", 0.8);
          {
            const dk = items[items.length - 1];
            if (dk && dk.type === "desk") {
              const [nx, ny] = NRM[OPP[dk.side]];
              const x = dk.x + nx * 0.75, y = dk.y + ny * 0.75, rc = foot("office_chair", x, y, 0);
              if (!blocked(rc)) add2("office_chair", x, y, 0, {}, rc);
            }
          }
          wall("cabinet", {}, "wall", 0.5);
          wall("shelf", {}, "wall", 0.4);
          if (mil) wall("ammo");
          break;
        case "garage":
          if (w > 5.4 && h > 4) center(R2.chance(0.5) ? "car_sedan" : "lift", { color: R2.int(0, 6), hood: 1 }, w >= h ? 0 : Math.PI / 2, 0.15);
          wall("workbench", {}, "wall", 0.7, null, [1.4, 3]);
          wall("toolchest", {}, "wall", 0.5);
          wall("tires");
          wall("tires");
          wall("barrel");
          loose("engine_block", 1);
          break;
        case "stable":
          loose("haybale", 3);
          wall("crate");
          wall("bags");
          wall("gascyl");
          break;
      }
      const ok = () => {
        if (doorPts.length < 1) return true;
        const J = grow(I, -0.45), jw = J[2] - J[0], jh = J[3] - J[1];
        if (jw <= 0.1 || jh <= 0.1) return true;
        const cs = 0.125, nx = Math.max(1, Math.floor(jw / cs)), ny = Math.max(1, Math.floor(jh / cs)), g = new Uint8Array(nx * ny);
        for (const it of items) if (it.solid) {
          const e = grow(it.rect, 0.55);
          for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
            const px = J[0] + (x + 0.5) * cs, py = J[1] + (y + 0.5) * cs;
            if (px > e[0] && px < e[2] && py > e[1] && py < e[3]) g[y * nx + x] = 1;
          }
        }
        const cell = (p) => [Math.min(nx - 1, Math.max(0, Math.floor((p[0] - J[0]) / cs))), Math.min(ny - 1, Math.max(0, Math.floor((p[1] - J[1]) / cs)))];
        const [sx, sy] = cell(doorPts[0]);
        if (g[sy * nx + sx]) return false;
        const q = [sy * nx + sx], seen2 = new Uint8Array(nx * ny);
        seen2[q[0]] = 1;
        while (q.length) {
          const c = q.pop(), x = c % nx, y = c / nx | 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const X = x + dx, Y = y + dy;
            if (X < 0 || Y < 0 || X >= nx || Y >= ny) continue;
            const k = Y * nx + X;
            if (!seen2[k] && !g[k]) {
              seen2[k] = 1;
              q.push(k);
            }
          }
        }
        rm.free = [];
        for (let k = 0; k < nx * ny; k += 2) if (seen2[k]) rm.free.push([J[0] + (k % nx + 0.5) * cs, J[1] + ((k / nx | 0) + 0.5) * cs]);
        return doorPts.every((p) => {
          const [x, y] = cell(p);
          return seen2[y * nx + x];
        });
      };
      let guard = 0;
      while (!ok() && guard++ < 30) {
        let k = items.length - 1;
        while (k >= 0 && !items[k].solid) k--;
        if (k < 0) break;
        items.splice(k, 1);
      }
      rm.ok = ok();
      for (const it of items) P(it.type, it.x, it.y, it.rot, it.o);
      out.dbg.rooms.push({ r: I, keep, furn: items.filter((it) => it.solid).map((it) => it.rect), ok: rm.ok, doors: doorPts.length, type: rm.type });
      for (const p of winPosts) pl.posts.push(Object.assign(p, { room: rm }));
      if (rm.free && rm.free.length) for (let k = 0; k < 2; k++) {
        const f = R2.pick(rm.free);
        const tgt = doorPts.length ? R2.pick(doorPts) : null;
        pl.posts.push({ x: f[0], y: f[1], dir: tgt ? Math.atan2(tgt[1] - f[1], tgt[0] - f[0]) : R2.range(-3, 3), kind: "room", room: rm });
      }
      if (R2.chance(rm.type === "living" || rm.type === "command" || rm.type === "shop" || rm.type === "hall" ? 0.45 : 0.12)) L((I[0] + I[2]) / 2, (I[1] + I[3]) / 2, 2.6, Math.max(5, Math.min(9, Math.max(w, h) + 1)), rm.type === "shop" || rm.type === "hall" ? [0.85, 0.95, 1] : [1, 0.8, 0.52], 0.95, { night: 1, kind: rm.type === "shop" || rm.type === "hall" ? "tube" : "bulb" });
    }
    function shuffle(a) {
      a = a.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(R2.next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    function ruinate(pl) {
      for (const rm of pl.rooms) {
        const r = rm.r;
        W.ground(r[0] + 0.2, r[1] + 0.2, r[2] - 0.2, r[3] - 0.2, R2.chance(0.5) ? GM.RUBBLE : GM.TILE, R2.int(0, 3));
        for (const s of SIDES) {
          const g = seg(r, s);
          let a = g.a;
          while (a < g.b - 0.6) {
            const b = Math.min(g.b, a + R2.range(0.8, 3));
            const h = R2.chance(0.45) ? R2.range(0.7, 2.2) : 3;
            const rc = g.o === "h" ? [a, g.c - T2 / 2, b, g.c + T2 / 2] : [g.c - T2 / 2, a, g.c + T2 / 2, b];
            const holes = pl.doors.concat(pl.wins).some((d) => hit(rc, d.o === "h" ? [d.x - d.w / 2 - 0.1, d.y - 0.3, d.x + d.w / 2 + 0.1, d.y + 0.3] : [d.x - 0.3, d.y - d.w / 2 - 0.1, d.x + 0.3, d.y + d.w / 2 + 0.1]));
            if (!holes && h < 3) W.rect(rc[0], rc[1], rc[2], rc[3], (i) => {
              if (W.top[i] > h) W.top[i] = h;
            });
            a = b;
          }
        }
        if (R2.chance(0.6)) {
          const rc = rm.free && rm.free.length ? R2.pick(rm.free) : null;
          if (rc) tryP("rubble", rc[0], rc[1], R2.range(0, 3), { scale: R2.range(0.5, 0.8) });
        }
      }
    }
    const AY = sn(R2.range(40, 86));
    const av0 = AY - 7.5, av1 = AY + 7.5, X_DEP = 176;
    const xs = [];
    {
      const want2 = R2.int(2, 3);
      for (let t = 0; t < 200 && xs.length < want2; t++) {
        const x = sn(R2.range(22, 156));
        if (xs.every((o) => Math.abs(o.x - x) >= 38)) xs.push({ x, n: true, s: true });
      }
      xs.sort((a, b) => a.x - b.x);
      xs.forEach((c, i) => {
        if (i && R2.chance(0.35)) {
          if (R2.chance(0.5)) c.n = false;
          else c.s = false;
        }
      });
    }
    const halfN = { y0: 0, y1: av0 }, halfS = { y0: av1, y1: W.hm };
    for (const H of [halfN, halfS]) {
      const hh = H.y1 - H.y0;
      if (hh >= 44) {
        const wadi = H === halfS ? R2.chance(0.4) : R2.chance(0.15);
        const c = sn(H.y0 + hh * R2.range(0.4, 0.6));
        H.lane = { y: c, w: wadi ? 12 : 6, wadi, market: !wadi && R2.chance(0.6) };
      }
    }
    W.ground(0, 0, W.wm, W.hm, GM.DIRT, 0);
    for (const H of [halfN, halfS]) if (H.lane) {
      const ln = H.lane, y0 = ln.y - ln.w / 2, y1 = ln.y + ln.w / 2;
      if (ln.wadi) {
        W.ground(0, y0, X_DEP, y1, GM.SAND, 0);
        for (let k = 0; k < 40; k++) {
          const x = R2.range(1, X_DEP - 1), y = R2.range(y0 + 1, y1 - 1);
          W.ground(x - R2.range(0.8, 2.5), y - R2.range(0.4, 1.2), x + R2.range(0.8, 2.5), y + R2.range(0.4, 1.2), GM.GRAVEL, R2.int(0, 2));
        }
        for (const yb of [y0 + 0.2, y1 - 0.55]) for (let x = 0; x < X_DEP - 4; x += 9) {
          if (R2.next() < 0.3 || xs.some((c) => Math.abs(c.x - x - 3) < 12)) continue;
          wallSeg(x, yb, x + R2.range(4.5, 8), yb + 0.35, R2.range(0.6, 1.1), SM.STONE, 0);
        }
        for (let k = 0; k < 14; k++) tryP("rocks", R2.range(2, X_DEP - 2), R2.range(y0 + 1.5, y1 - 1.5), R2.range(0, 6), { scale: R2.range(0.6, 1.3) });
        for (let k = 0; k < 8; k++) tryP("shrub", R2.range(2, X_DEP - 2), R2.range(y0 + 1, y1 - 1), R2.range(0, 6), { scale: R2.range(0.5, 0.9) });
        if (R2.chance(0.7)) tryP("car_wreck", R2.range(10, 150), ln.y + R2.range(-2, 2), R2.range(0, 3));
        out.labels.push(["WADI", R2.range(30, 120), ln.y]);
      } else {
        W.ground(0, y0, X_DEP, y1, GM.DIRT, 0);
        W.ground(0, ln.y - 0.9, X_DEP, ln.y + 0.9, GM.PAVER, 1);
        for (let k = 0; k < 12; k++) M("stain", R2.range(1, X_DEP - 1), ln.y + R2.range(-2.5, 2.5), R2.range(0.6, 2), R2.range(0.5, 1.4), R2.range(0, 3));
      }
    }
    W.ground(0, av0, W.wm, av1, GM.PAVER, 0);
    W.ground(0, AY - 4.5, W.wm, AY + 4.5, GM.ASPHALT, 0);
    const gapX = (x) => xs.some((c) => Math.abs(c.x - x) < 6.6);
    const mouth = (x, north) => xs.some((c) => (north ? c.n : c.s) && Math.abs(c.x - x) < 3.7);
    for (let x = 0; x < W.wm; x += 0.25) for (const [y0, y1, north] of [[AY - 4.7, AY - 4.5, true], [AY + 4.5, AY + 4.7, false]]) {
      if (mouth(x + 0.125, north)) continue;
      W.ground(x, y0, x + 0.25, y1, GM.CURB, 1);
      W.prop(x, y0, x + 0.25, y1, 0.15, SM.STONE);
    }
    for (let x = 1; x < W.wm - 1; x += 6) if (!gapX(x + 1.5)) M("dash", x + 1.5, AY, 3, 0.15);
    for (let k = 0; k < 30; k++) M("oil", R2.range(2, W.wm - 2), AY + R2.range(-3.6, 3.6), R2.range(0.5, 1.6), R2.range(0.4, 1), R2.range(0, 3));
    for (let k = 0; k < 10; k++) M("tire", R2.range(5, W.wm - 5), AY + R2.range(-3, 3), R2.range(4, 9), 0.25, R2.range(-0.08, 0.08));
    for (const c of xs) {
      const spans = [];
      if (c.n) spans.push([0, av0, true]);
      if (c.s) spans.push([av1, W.hm, false]);
      for (const [y0, y1, north] of spans) {
        W.ground(c.x - 6.5, y0, c.x + 6.5, y1, GM.PAVER, 1);
        const a0 = north ? y0 : AY + 4.5, a1 = north ? AY - 4.5 : y1;
        W.ground(c.x - 3.5, a0, c.x + 3.5, a1, GM.ASPHALT, 2);
        const k0 = north ? y0 : AY + 4.5, k1 = north ? AY - 4.5 : y1;
        for (const lx of [c.x - 3.7, c.x + 3.5]) {
          W.ground(lx, k0, lx + 0.2, k1, GM.CURB, 2);
          W.prop(lx, k0, lx + 0.2, k1, 0.15, SM.STONE);
        }
        for (let y = y0 + 2; y < y1 - 3; y += 6) M("dash", c.x, y + 1.5, 0.15, 3);
        const lanes = [halfN.lane, halfS.lane].filter((l) => l && l.y > y0 && l.y < y1);
        for (const l of lanes) if (l.wadi) {
          const y0b = l.y - l.w / 2 + 2, y1b = l.y + l.w / 2 - 2;
          wallSeg(c.x - 6.9, y0b, c.x - 6.55, y1b, 1.05, SM.CONCRETE, 3);
          wallSeg(c.x + 6.55, y0b, c.x + 6.9, y1b, 1.05, SM.CONCRETE, 3);
        }
      }
      for (let i = 0; i < 8; i++) {
        M("zebra", c.x - 8.4, AY - 3.8 + i * 1.05, 2.4, 0.5);
        M("zebra", c.x + 8.4, AY - 3.8 + i * 1.05, 2.4, 0.5);
        if (c.n) M("zebra", c.x - 2.9 + i * 0.85, av0 - 1.4, 0.45, 2.2);
        if (c.s) M("zebra", c.x - 2.9 + i * 0.85, av1 + 1.4, 0.45, 2.2);
      }
      M("manhole", c.x + R2.range(-2, 2), AY + R2.range(-2, 2), 0.7, 0.7);
    }
    for (let x = 10; x < X_DEP; x += 22) if (!gapX(x)) {
      M("drain", x, AY - 4.15, 0.9, 0.35);
      M("drain", x + 8, AY + 4.15, 0.9, 0.35);
    }
    const blocks = [];
    for (const H of [halfN, halfS]) {
      const ys = [];
      const yA = H === halfN ? 0.6 : av1 + 0.5, yB = H === halfN ? av0 - 0.5 : W.hm - 0.6;
      if (H.lane) {
        ys.push([yA, H.lane.y - H.lane.w / 2 - 0.5, H === halfN ? "edge" : "av", "lane"]);
        ys.push([H.lane.y + H.lane.w / 2 + 0.5, yB, "lane", H === halfN ? "av" : "edge"]);
      } else ys.push([yA, yB, H === halfN ? "edge" : "av", H === halfN ? "av" : "edge"]);
      const cuts = xs.filter((c) => H === halfN ? c.n : c.s).map((c) => c.x);
      const xr = [];
      let x0 = 0.6;
      for (const cx of cuts) {
        xr.push([x0, cx - 7, x0 < 1 ? "edge" : "st", "st"]);
        x0 = cx + 7;
      }
      xr.push([x0, X_DEP - 1, x0 < 1 ? "edge" : "st", "dep"]);
      for (const [y0, y1, tn, ts] of ys) for (const [a, b, tw, te] of xr) if (b - a > 6 && y1 - y0 > 6) blocks.push({ r: [sn(a, 0.5), sn(y0, 0.5), sn(b, 0.5), sn(y1, 0.5)], sides: { n: tn, s: ts, w: tw, e: te }, half: H === halfN ? "N" : "S", lane: H.lane });
    }
    for (const B of blocks) {
      B.w = B.r[2] - B.r[0];
      B.h = B.r[3] - B.r[1];
      B.cx = (B.r[0] + B.r[2]) / 2;
      B.cy = (B.r[1] + B.r[3]) / 2;
      B.av = SIDES.find((s) => B.sides[s] === "av") || null;
      B.min = Math.min(B.w, B.h);
    }
    const free = () => blocks.filter((b) => !b.theme);
    const CAP = { checkpoint: [38, 26], gas: [44, 30], industrial: [62, 40], construction: [36, 30] };
    const mkBlock = (r, sides, lane, half) => {
      const B = { r: r.map((v) => sn(v)), sides, lane, half };
      B.w = B.r[2] - B.r[0];
      B.h = B.r[3] - B.r[1];
      B.cx = (B.r[0] + B.r[2]) / 2;
      B.cy = (B.r[1] + B.r[3]) / 2;
      B.av = SIDES.find((s) => sides[s] === "av") || null;
      B.min = Math.min(B.w, B.h);
      return B;
    };
    function carve(b, t) {
      const cap = CAP[t];
      if (!cap) return;
      const [cw, ch] = cap, r = b.r, ys = b.av || (b.sides.s === "st" || b.sides.s === "lane" ? "s" : "n"), xe = t === "checkpoint" ? "e" : b.sides.e === "st" ? "e" : b.sides.w === "st" ? "w" : R2.pick(["e", "w"]);
      const cutX = b.w > cw + 12, cutY = b.h > ch + 12;
      if (!cutX && !cutY) return;
      const S3 = r.slice();
      if (cutX) {
        if (xe === "e") S3[0] = r[2] - cw;
        else S3[2] = r[0] + cw;
      }
      if (cutY) {
        if (ys === "s") S3[1] = r[3] - ch;
        else S3[3] = r[1] + ch;
      }
      const sides = (rc, cut) => {
        const o = {};
        for (const s2 of SIDES) o[s2] = cut.includes(s2) ? "cut" : onSide(rc, r, s2) ? b.sides[s2] : "cut";
        return o;
      };
      if (cutX) {
        const A = xe === "e" ? [r[0], S3[1], S3[0] - 1, S3[3]] : [S3[2] + 1, S3[1], r[2], S3[3]];
        blocks.push(mkBlock(A, sides(A, [xe === "e" ? "e" : "w"]), b.lane, b.half));
      }
      if (cutY) {
        const Bk = ys === "s" ? [r[0], r[1], r[2], S3[1] - 1] : [r[0], S3[3] + 1, r[2], r[3]];
        blocks.push(mkBlock(Bk, sides(Bk, [ys === "s" ? "s" : "n"]), b.lane, b.half));
      }
      b.r = S3.map((v) => sn(v));
      b.w = b.r[2] - b.r[0];
      b.h = b.r[3] - b.r[1];
      b.cx = (b.r[0] + b.r[2]) / 2;
      b.cy = (b.r[1] + b.r[3]) / 2;
      b.min = Math.min(b.w, b.h);
      for (const s2 of SIDES) if (!onSide(b.r, r, s2)) b.sides[s2] = "cut";
    }
    const take = (b, t) => {
      if (b) {
        b.theme = t;
        carve(b, t);
      }
      return b;
    };
    for (const b of blocks) if (b.min < 11) b.theme = "park";
    take(free().filter((b) => b.av && b.cx > 70 && b.min >= 14 && b.w >= 18).sort((a, b) => Math.abs(a.cx - 120) - Math.abs(b.cx - 120))[0], "checkpoint");
    take(shuffle(free().filter((b) => b.min >= 24 && b.cx < 80).sort((a, b) => a.cx - b.cx).slice(0, 2))[0] || free().filter((b) => b.min >= 22).sort((a, b) => a.cx - b.cx)[0], "compound");
    take(shuffle(free().filter((b) => b.min >= 22 && !b.av))[0] || shuffle(free().filter((b) => b.min >= 22))[0], "industrial");
    if (R2.chance(0.85)) take(shuffle(free().filter((b) => b.av && b.min >= 20 && b.cx > 50))[0], "gas");
    for (const b of free()) if (b.cx > 132 && !b.av && b.min >= 11) b.theme = "farm";
    for (const b of free()) if (b.min < 11) b.theme = "park";
    if (R2.chance(0.75)) take(shuffle(free().filter((b) => b.min >= 16 && b.min < 40))[0], "construction");
    for (const b of free()) b.theme = b.av ? "commercial" : "residential";
    function frame2(rc, f) {
      const [x0, y0, x1, y1] = rc;
      if (f === "s") return { L: x1 - x0, D: y1 - y0, rect: (u0, v0, u1, v1) => [x0 + u0, y1 - v1, x0 + u1, y1 - v0], pt: (u, v) => [x0 + u, y1 - v], F: "s", B: "n", l: "w", r: "e" };
      if (f === "n") return { L: x1 - x0, D: y1 - y0, rect: (u0, v0, u1, v1) => [x0 + u0, y0 + v0, x0 + u1, y0 + v1], pt: (u, v) => [x0 + u, y0 + v], F: "n", B: "s", l: "w", r: "e" };
      if (f === "w") return { L: y1 - y0, D: x1 - x0, rect: (u0, v0, u1, v1) => [x0 + v0, y0 + u0, x0 + v1, y0 + u1], pt: (u, v) => [x0 + v, y0 + u], F: "w", B: "e", l: "n", r: "s" };
      return { L: y1 - y0, D: x1 - x0, rect: (u0, v0, u1, v1) => [x1 - v1, y0 + u0, x1 - v0, y0 + u1], pt: (u, v) => [x1 - v, y0 + u], F: "e", B: "w", l: "n", r: "s" };
    }
    const WT = { av: 3, st: 2, lane: 1.6 };
    const frontOf = (B) => {
      let best = null, bs = -1;
      for (const s of SIDES) {
        const t = WT[B.sides[s]];
        if (!t) continue;
        const len = s === "n" || s === "s" ? B.w : B.h, sc = len * (1 + t * 0.15) + (B.sides[s] === "av" ? 25 : 0);
        if (sc > bs) {
          bs = sc;
          best = s;
        }
      }
      return best || "s";
    };
    const STYLE = () => R2.pick([{ mat: SM.PLASTER, pal: R2.pick([0, 1, 2, 3, 6]) }, { mat: SM.PLASTER, pal: R2.pick([0, 3]) }, { mat: SM.BLOCK, pal: 7 }, { mat: SM.ADOBE, pal: R2.pick([0, 1]) }]);
    function courtyard(rc, gateSide, wallMat = SM.ADOBE, open = []) {
      W.ground(rc[0], rc[1], rc[2], rc[3], R2.pick([GM.TILE, GM.DIRT, GM.DIRT]), 3);
      const ht = R2.range(2.2, 2.6), t = 0.36;
      PLANS2.push({ r: rc, rooms: [{ r: rc, yard: true }], posts: [], t });
      for (const s of SIDES) {
        if (open.includes(s)) continue;
        const g = seg(rc, s);
        if (g.o === "h") wallSeg(g.a - t / 2, g.c - t / 2, g.b + t / 2, g.c + t / 2, ht, wallMat, 0);
        else wallSeg(g.c - t / 2, g.a - t / 2, g.c + t / 2, g.b + t / 2, ht, wallMat, 0);
      }
      if (gateSide) {
        const g = seg(rc, gateSide), Ls = g.b - g.a;
        if (Ls > 3.4) {
          const wd = Ls > 5 ? R2.pick([1, 2.4]) : 1, p = sn(R2.range(g.a + 0.7 + wd / 2, g.b - 0.7 - wd / 2), 0.25);
          door(g.o === "h" ? p : g.c, g.o === "h" ? g.c : p, g.o, wd, wd > 2 ? SM.DOOR_METAL : SM.DOOR_WOOD, R2.chance(0.5) ? 1 : -1, wd > 2 ? "gate" : "door", false, t);
        }
      }
      const inr = grow(rc, -0.3);
      if (R2.chance(0.6)) tryP(R2.pick(["olive", "palm"]), (inr[0] + inr[2]) / 2 + R2.range(-1, 1), (inr[1] + inr[3]) / 2 + R2.range(-1, 1), R2.range(0, 6));
      for (const t2 of shuffle(["water_tank", "table_p", "motorbike", "barrel", "generator", "crate", "chair_p", "gascyl"]).slice(0, R2.int(2, 4))) {
        const p = scatter(inr, t2, 1);
        if (p && t2 === "generator" && R2.chance(0.5)) E("generator", (inr[0] + inr[2]) / 2, (inr[1] + inr[3]) / 2, 0.6);
      }
      if (R2.chance(0.35) && inr[2] - inr[0] > 5) P("laundry", (inr[0] + inr[2]) / 2, (inr[1] + inr[3]) / 2, inr[2] - inr[0] > inr[3] - inr[1] ? 0 : Math.PI / 2, { w: Math.min(6, Math.max(inr[2] - inr[0], inr[3] - inr[1]) - 1) });
    }
    function lotRow(fr0, v0, v1, kinds, opt = {}) {
      const fr = opt.frontAt ? Object.assign({}, fr0, { rect: (u0, a, u1, b) => fr0.rect(u0, v1 - b, u1, v1 - a), pt: (u2, v) => fr0.pt(u2, v1 - v), F: fr0.B, B: fr0.F }) : fr0;
      const res = [];
      let u = 0.5, prevAbut = false;
      const Lr = fr.L - 0.5;
      while (Lr - u >= 6) {
        let lw = sn(R2.range(opt.minW || 8, opt.maxW || 13));
        if (Lr - u - lw < 6) lw = sn(Lr - u, 0.5);
        if (lw < 6) break;
        const alley = Lr - u - lw > 9 && R2.chance(opt.alley ?? 0.35) ? 2.5 : 0, rowD = v1 - v0;
        const blind = [];
        if (prevAbut) blind.push(fr.l);
        if (!alley && Lr - u - lw >= 6) blind.push(fr.r);
        const kind = R2.pick(kinds), vacant = !opt.noVacant && R2.chance(0.08);
        if (vacant) {
          const rc = fr.rect(u, v0, u + lw, v1);
          W.ground(rc[0], rc[1], rc[2], rc[3], GM.SAND, 0);
          scatter(grow(rc, -0.5), R2.pick(["rubble", "trash", "car_wreck", "tires"]), R2.int(1, 3));
          prevAbut = false;
          u += lw + alley;
          continue;
        }
        const bd = sn(Math.min(rowD - 0.5, kind === "shop" ? R2.range(8.5, 11) : R2.range(7.5, 11.5))), setb = sn(Math.min(R2.range(0.5, 1.5), rowD - bd - 0.5 > 0 ? rowD - bd : 0.5));
        const yard = rowD - setb - bd >= 4;
        const brc = fr.rect(u, v0 + setb, u + lw, v0 + setb + bd);
        const pl = plan(brc, fr.F, kind, blind.map((s) => s));
        const ruin = kind === "house" && R2.chance(opt.ruin ?? 0.1);
        if (yard && !pl.doors.some((d) => d.ext === fr.B)) {
          const bd2 = (() => {
            const cands = pl.rooms.filter((rm) => onSide(rm.r, brc, fr.B));
            for (const rm of shuffle(cands)) {
              const g = seg(rm.r, fr.B), d = doorOn({ o: g.o, c: g.c, lo: g.a, hi: g.b }, 1, fr.B);
              if (d) {
                d.mat = SM.DOOR_WOOD;
                return d;
              }
            }
            return null;
          })();
          if (bd2) {
            pl.doors.push(bd2);
            pl.wins = pl.wins.filter((wn) => !(wn.o === bd2.o && Math.abs((wn.o === "h" ? wn.y : wn.x) - (bd2.o === "h" ? bd2.y : bd2.x)) < 0.01 && Math.abs((wn.o === "h" ? wn.x : wn.y) - (bd2.o === "h" ? bd2.x : bd2.y)) < (wn.w + bd2.w) / 2 + 0.35));
          }
        }
        const st = Object.assign(STYLE(), { name: opt.name || "Casa", ruin, noRoof: ruin, mil: opt.mil && R2.chance(0.5) });
        raise(pl, st);
        if (ruin) ruinate(pl);
        if (yard) {
          const crc = fr.rect(u, v0 + setb + bd, u + lw, v1);
          const gate = alley && R2.chance(0.6) ? fr.r : opt.backStreet ? fr.B : prevAbut === false && u > 1 && R2.chance(0.5) ? fr.l : null;
          courtyard(crc, gate, st.mat === SM.BLOCK ? SM.BLOCK : SM.ADOBE, [fr.F]);
        } else if (rowD - setb - bd > 0.6) {
          const crc = fr.rect(u, v0 + setb + bd, u + lw, v1);
          W.ground(crc[0], crc[1], crc[2], crc[3], GM.DIRT, 2);
        }
        if (!ruin && R2.chance(0.3)) {
          const s = R2.pick([fr.l, fr.r].filter((s2) => !blind.includes(s2)));
          if (s) {
            const g = seg(brc, s), [nx, ny] = NRM[s], p = R2.range(g.a + 1, g.b - 1);
            tryP("ac_unit", g.o === "h" ? p : g.c + nx * 0.36, g.o === "h" ? g.c + ny * 0.36 : p, rotWall(OPP[s]));
          }
        }
        res.push(pl);
        prevAbut = !alley;
        u += lw + alley;
      }
      return res;
    }
    const cells = [];
    const postSort = (posts, side) => posts.filter((p) => p.kind === "window").sort((a, b) => (b.side === side ? 1 : 0) - (a.side === side ? 1 : 0) + R2.range(-0.3, 0.3));
    const garrison = (sq, bl, n, side, o = {}) => {
      const posts = shuffle(bl.flatMap((pl) => pl.posts));
      const win = postSort(posts, side);
      const rest = posts.filter((p) => p.kind === "room");
      let k = 0;
      for (const p of win.concat(rest)) {
        if (k >= n) break;
        if (out.spawns.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 1.4)) continue;
        S2(sq, p.x, p.y, p.dir, o.wpn && k === 0 ? o.wpn : rifle(), "idle", null, p.kind === "window" && p.sill < 0.8 ? { crouch: 1 } : {});
        k++;
      }
      return k;
    };
    const zone = (b, name) => {
      out.labels.push([name, b.r[0] + 1, b.r[1] + 2.4]);
      out.zones.push(name);
    };
    function residential(b) {
      const f = frontOf(b), fr = frame2(b.r, f), sq = cellName();
      const backT = b.sides[OPP[f]], backOK = backT === "st" || backT === "av" || backT === "lane", two = fr.D >= (backOK ? 27 : 31);
      const d1 = two ? sn(backOK ? fr.D / 2 : Math.min(15, (fr.D - 4) / 2)) : fr.D;
      const row1 = lotRow(fr, 0, d1, ["house", "house", "house", "apt"], { backStreet: !two && backOK, mil: true });
      let row2 = [];
      if (two && backOK) {
        const fb = frame2(b.r, OPP[f]);
        row2 = lotRow(fb, 0, fr.D - d1, ["house", "house", "apt"], { mil: true });
      } else if (two) {
        const a = fr.rect(0, d1, fr.L, d1 + 4);
        W.ground(a[0], a[1], a[2], a[3], GM.DIRT, 1);
        KEEP.push(a);
        for (let k = 0; k < 4; k++) M("stain", R2.range(a[0], a[2]), R2.range(a[1], a[3]), R2.range(0.6, 1.6), R2.range(0.5, 1.2), R2.range(0, 3));
        const fa = Object.assign({}, fr, { rect: (u0, v0, u1, v1) => fr.rect(u0, d1 + 4 + v0, u1, d1 + 4 + v1), pt: (u, v) => fr.pt(u, d1 + 4 + v), F: fr.B, B: fr.F });
        const fb = frame2(b.r, OPP[f]);
        row2 = lotRow(Object.assign({}, fb, { rect: (u0, v0, u1, v1) => fb.rect(u0, v0, u1, v1), pt: fb.pt }), 0, fr.D - d1 - 4, ["house", "house", "apt"], { mil: true, frontAt: f });
      }
      const all = row1.concat(row2);
      const ls = SIDES.find((s) => b.sides[s] === "lane");
      if (ls && b.lane && b.lane.market) {
        const g = seg(b.r, ls), [nx, ny] = NRM[ls];
        for (let p = g.a + 3; p < g.b - 3; p += R2.range(3.2, 5.5)) tryP("stall", g.o === "h" ? p : g.c + nx * 1.4, g.o === "h" ? g.c + ny * 1.4 : p, ls === "n" ? Math.PI : ls === "s" ? 0 : ls === "w" ? Math.PI / 2 : -Math.PI / 2, { col: R2.int(0, 3), goods: R2.int(0, 3) });
        E("flap", g.o === "h" ? (g.a + g.b) / 2 : g.c, g.o === "h" ? g.c : (g.a + g.b) / 2, 0.6);
      }
      zone(b, ls && b.lane && b.lane.market ? "MERCADO" : "VIVIENDAS");
      cells.push({ pri: 2, n: Math.min(6, 3 + Math.floor(all.length / 3)), fill: (n) => garrison(sq, shuffle(all).slice(0, 4), n, f) });
    }
    function commercial(b) {
      const f = b.av, fr = frame2(b.r, f), sq = cellName();
      const sd = sn(Math.min(fr.D - 1, R2.range(9.5, 12)));
      const shops = lotRow(fr, 0, sd, ["shop"], { minW: 6.5, maxW: 8.5, alley: 0.12, noVacant: true, name: "Tienda" });
      for (const pl of shops) {
        const g = seg(pl.r, f), [nx, ny] = NRM[f];
        const wd = g.b - g.a - 0.4;
        P("awning", g.o === "h" ? (g.a + g.b) / 2 : g.c + nx * 0.95, g.o === "h" ? g.c + ny * 0.95 : (g.a + g.b) / 2, f === "s" || f === "n" ? 0 : Math.PI / 2, { w: wd, d: 1.75, col: R2.int(0, 2) });
      }
      let back = [];
      if (fr.D - sd >= 12) {
        const fb = frame2(b.r, OPP[f]);
        back = lotRow(fb, 0, fr.D - sd - 0.5, ["house", "house", "apt"], { mil: true });
      } else if (fr.D - sd > 1) {
        const rc = fr.rect(0, sd, fr.L, fr.D);
        W.ground(rc[0], rc[1], rc[2], rc[3], GM.DIRT, 1);
        scatter(grow(rc, -0.6), R2.pick(["crate", "pallet", "barrel", "dumpster"]), 3);
      }
      zone(b, "TIENDAS");
      cells.push({ pri: 2, n: 5, fill: (n) => {
        let k = garrison(sq, shuffle(shops).slice(0, 4), n - 1, f);
        if (k < n) {
          const g = seg(b.r, f), [nx, ny] = NRM[f], a = [g.o === "h" ? g.a + 2 : g.c + nx * 2.2, g.o === "h" ? g.c + ny * 2.2 : g.a + 2], c = [g.o === "h" ? g.b - 2 : g.c + nx * 2.2, g.o === "h" ? g.c + ny * 2.2 : g.b - 2];
          S2(sq, a[0], a[1], 0, rifle(), "patrol", [a, c]);
          k++;
        }
        return k + garrison(sq, back.slice(0, 2), Math.max(0, n - k), OPP[f]);
      } });
    }
    function checkpoint(b) {
      const f = b.av, r = grow(b.r, -1), sq = cellName(), [nx, ny] = NRM[f], east = 0;
      W.ground(r[0], r[1], r[2], r[3], GM.DIRT, 0);
      const g = seg(r, f), gap0 = sn(g.b - 9), gap1 = gap0 + 5;
      for (const s of SIDES) {
        const q = seg(r, s);
        if (s === f) {
          if (q.o === "h") {
            hx2(q.a, q.c - 0.5, gap0, q.c + 0.5);
            hx2(gap1, q.c - 0.5, q.b, q.c + 0.5);
          } else {
            hx2(q.c - 0.5, q.a, q.c + 0.5, gap0);
            hx2(q.c - 0.5, gap1, q.c + 0.5, q.b);
          }
        } else if (q.o === "h") hx2(q.a, q.c - 0.5, q.b, q.c + 0.5);
        else hx2(q.c - 0.5, q.a, q.c + 0.5, q.b);
      }
      KEEP.push(g.o === "h" ? [gap0, g.c - 3, gap1, g.c + 3] : [g.c - 3, gap0, g.c + 3, gap1]);
      const ey = f === "s" ? b.r[3] + 2 : b.r[1] - 2, ex = b.r[2] - 3.2;
      const emp = EMP("pkm", ex, ey, east, f === "s" ? [-0.5, 1.15] : [-1.15, 0.5], 1.45);
      for (const [dx, dy, a] of [[-10, f === "s" ? 2.5 : -2.5, 0.1], [-4, f === "s" ? 7 : -7, -0.08], [-7, f === "s" ? 5 : -5, Math.PI / 2]]) P("jersey", ex + dx, ey + dy, a);
      const inr = grow(r, -1.6), bw = Math.min(14, inr[2] - inr[0] - 1), bh = Math.min(9, inr[3] - inr[1] - 1);
      const bx0 = sn(f === "s" || f === "n" ? inr[0] + 0.5 : inr[0] + 0.5), by0 = sn(f === "s" ? inr[1] + 0.5 : f === "n" ? inr[3] - bh - 0.5 : inr[1] + 0.5);
      const pl = raise(plan([bx0, by0, sn(bx0 + bw), sn(by0 + bh)], f, "barracks"), { mat: SM.BLOCK, pal: 7, tint: 1, name: "Cuartel", mil: true });
      const yard = f === "s" ? [inr[0], by0 + bh + 1, inr[2], inr[3]] : f === "n" ? [inr[0], inr[1], inr[2], by0 - 1] : [bx0 + bw + 1, inr[1], inr[2], inr[3]];
      tryP("technical", yard[2] - 4, (yard[1] + yard[3]) / 2, R2.range(-0.1, 0.1), { color: 6 });
      const gx = yard[0] + 2, gy = yard[1] + 1.5;
      if (tryP("generator", gx, gy, 0)) E("generator", gx, gy, 0.9);
      scatter(yard, "barrel", 3);
      scatter(yard, "crate", 2);
      scatter(yard, "ammo", 2);
      const fx = (yard[0] + yard[2]) / 2, fy = (yard[1] + yard[3]) / 2;
      if (tryP("barrel", fx, fy, 0, { fire: 1 })) {
        L(fx, fy, 1.3, 6, [1, 0.55, 0.2], 1.2, { fire: 1 });
        E("fire", fx, fy, 0.6);
      }
      L(ex - 3, ey - ny * 3, 4.5, 16, [0.95, 0.97, 1], 1.5, { night: 1, kind: "flood", spot: [1, 0.2, 0.55] });
      P("sign", b.r[2] - 0.6, f === "s" ? b.r[3] + 0.5 : b.r[1] - 0.5, 0);
      zone(b, "PUESTO DE CONTROL");
      cells.push({ pri: 0, n: 6, fill: (n) => {
        S2(sq, ex - 0.6, ey, east, "akm", "idle", null, { mount: emp, crouch: 1 });
        let k = 1;
        if (k < n) {
          S2(sq, gap0 + 1, g.c - ny * 1.6, east, "akm", "idle", null, { crouch: 1 });
          k++;
        }
        if (k < n) {
          S2(sq, ex - 8, ey + (f === "s" ? 2.5 : -2.5) - ny * 0.9, east, "svd", "idle", null, { crouch: 1 });
          k++;
        }
        k += garrison(sq, [pl], Math.min(2, n - k), f);
        if (k < n) {
          const a = [yard[0] + 1, yard[1] + 1], c = [yard[2] - 1, yard[3] - 1];
          S2(sq, a[0], a[1], 0, rifle(), "patrol", [a, [c[0], a[1]], c, [a[0], c[1]]]);
          k++;
        }
        return k;
      } });
    }
    function compound(b) {
      const f = frontOf(b), r = grow(b.r, -1), sq = cellName(), cw = 0.35, ch = 2.8;
      W.ground(r[0], r[1], r[2], r[3], GM.DIRT, 1);
      const g = seg(r, f), gp = sn((g.a + g.b) / 2 + R2.range(-3, 3)), gw = 4.8;
      for (const s of SIDES) {
        const q = seg(r, s);
        const pieces = s === f ? [[q.a, gp - gw / 2], [gp + gw / 2, q.b]] : [[q.a, q.b]];
        for (const [a, c] of pieces) if (q.o === "h") wallSeg(a, q.c - cw / 2, c, q.c + cw / 2, ch, SM.CONCRETE, 1);
        else wallSeg(q.c - cw / 2, a, q.c + cw / 2, c, ch, SM.CONCRETE, 1);
      }
      door(g.o === "h" ? gp : g.c, g.o === "h" ? g.c : gp, g.o, gw, SM.DOOR_METAL, 1, "gate", true, 0.36);
      {
        const q = seg(r, OPP[f]), p = sn((q.a + q.b) / 2 + R2.range(-4, 4));
        door(q.o === "h" ? p : q.c, q.o === "h" ? q.c : p, q.o, 1.2, SM.DOOR_METAL, -1, "door", false, 0.36);
      }
      const fr = frame2(r, f), vw = sn(Math.min(26, fr.L - 12)), vd = sn(Math.min(14, fr.D - 16)), u0 = sn((fr.L - vw) / 2), v0 = sn(fr.D - vd - 4);
      const vrc = fr.rect(u0, v0, u0 + vw, v0 + vd);
      W.ground(...grow(vrc, 1.2), GM.TILE, 1);
      const villa = raise(plan(vrc, f, "villa"), { mat: SM.PLASTER, pal: 3, tint: 1, h: 3.4, wallH: 3.2, name: "Villa", mil: true });
      const ug = gp - (f === "w" || f === "e" ? r[1] : r[0]), gu0 = ug + 4.5 + 5 < fr.L - 0.5 ? ug + 4.5 : ug - 9.5;
      const grc = fr.rect(sn(gu0), 1.5, sn(gu0) + 5, 6.5);
      const guard = raise(plan(grc, fr.B, "guard"), { mat: SM.BLOCK, pal: 7, tint: 1, h: 2.9, wallH: 2.6, name: "Guardia", mil: true });
      const [ex, ey] = fr.pt(ug, 7.5), toGate = ANG[f];
      const emp = EMP("dshk", ex, ey, toGate, [-0.75, 0.75], 1.6);
      const yard = grow(r, -0.8);
      for (const t2 of ["palm", "palm", "palm", "olive", "water_tank", "water_tank", "generator", "barrel", "barrel"]) scatter(yard, t2, 1);
      scatter(yard, "car_suv", 1, { color: 0 }, () => R2.pick([0, Math.PI / 2]));
      scatter(yard, "technical", 1, { color: 6 }, () => R2.pick([0, Math.PI / 2]));
      E("generator", (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 0.5);
      for (const [cx, cy] of [[r[0] + 2, r[1] + 2], [r[2] - 2, r[1] + 2], [r[0] + 2, r[3] - 2], [r[2] - 2, r[3] - 2]]) L(cx, cy, 6.5, 14, [1, 0.75, 0.42], 1.3, { night: 1, kind: "lamp" });
      zone(b, "COMPLEJO");
      cells.push({ pri: 0, n: 7, fill: (n) => {
        S2(sq, ex, ey, toGate, "akm", "idle", null, { mount: emp });
        let k = 1;
        const gp2 = guard.posts.find((p) => p.kind === "room");
        if (gp2 && k < n) {
          S2(sq, gp2.x, gp2.y, gp2.dir, "akm", "idle", null, { role: "leader" });
          k++;
        }
        if (k < n) {
          const p = villa.posts.find((q) => q.kind === "room");
          if (p) {
            S2(sq, p.x, p.y, p.dir, "pkm", "idle", null, { crouch: 1 });
            k++;
          }
        }
        k += garrison(sq, [villa], Math.min(2, n - k), f);
        if (k < n) {
          const a = [yard[0] + 1.5, yard[1] + 1.5], c = [yard[2] - 1.5, yard[3] - 1.5];
          S2(sq, a[0], a[1], 0, rifle(), "patrol", [a, [c[0], a[1]], c, [a[0], c[1]]]);
          k++;
        }
        return k;
      } });
    }
    function industrial(b) {
      const f = frontOf(b), r = grow(b.r, -1), sq = cellName(), iw2 = 0.3, ih2 = 2.8;
      W.ground(r[0], r[1], r[2], r[3], GM.SLAB, 0);
      const g = seg(r, f), gp = sn(g.a + (g.b - g.a) * R2.range(0.25, 0.75)), gw = 6;
      for (const s of SIDES) {
        const q = seg(r, s);
        const pieces = s === f ? [[q.a, gp - gw / 2], [gp + gw / 2, q.b]] : [[q.a, q.b]];
        for (const [a, c] of pieces) if (q.o === "h") wallSeg(a, q.c - iw2 / 2, c, q.c + iw2 / 2, ih2, SM.BLOCK, 7);
        else wallSeg(q.c - iw2 / 2, a, q.c + iw2 / 2, c, ih2, SM.BLOCK, 7);
      }
      KEEP.push(g.o === "h" ? [gp - gw / 2, g.c - 4, gp + gw / 2, g.c + 4] : [g.c - 4, gp - gw / 2, g.c + 4, gp + gw / 2]);
      const fr = frame2(r, f), nw2 = sn(Math.min(26, fr.L * 0.6)), nd = sn(Math.min(20, fr.D - 9)), u0 = sn(fr.L - nw2 - 1.5 > gp - (f === "w" || f === "e" ? r[1] : r[0]) ? fr.L - nw2 - 1.5 : 1.5), v0 = sn(fr.D - nd - 1.5);
      const N = fr.rect(u0, v0, u0 + nw2, v0 + nd);
      const ow = 6, od = 5.5, ofs = f;
      const Orc = ofs === "n" || ofs === "w" ? [N[0], N[1], N[0] + ow, N[1] + od] : ofs === "s" ? [N[0], N[3] - od, N[0] + ow, N[3]] : [N[2] - ow, N[1], N[2], N[1] + od];
      const off = { r: Orc, type: "office" };
      const pg = seg(N, f), op = sn(Math.min(pg.b - 2.8, pg.a + Math.max(9.6, (pg.b - pg.a) * 0.62)));
      W.ground(N[0], N[1], N[2], N[3], GM.GARAGE, 0);
      for (const s of SIDES) {
        const q = seg(N, s);
        if (q.o === "h") wallSeg(q.a - T2 / 2, q.c - T2 / 2, q.b + T2 / 2, q.c + T2 / 2, 6, SM.SHEET, 0);
        else wallSeg(q.c - T2 / 2, q.a - T2 / 2, q.c + T2 / 2, q.b + T2 / 2, 6, SM.SHEET, 0);
      }
      const doorsN = [], winsN = [];
      const opn = pg.o === "h" ? [op, pg.c] : [pg.c, op];
      if (pg.o === "h") W.opening(op - 2.1, pg.c - T2 / 2, op + 2.1, pg.c + T2 / 2, 4.6);
      else W.opening(pg.c - T2 / 2, op - 2.1, pg.c + T2 / 2, op + 2.1, 4.6);
      keepDoor(opn[0], opn[1], pg.o, 4.2);
      doorsN.push({ x: opn[0], y: opn[1], o: pg.o, w: 4.2 });
      const side2 = fr.l === ofs ? fr.r : fr.r === ofs ? fr.l : fr.r;
      {
        const q = seg(N, side2), p = sn((q.a + q.b) / 2);
        const d = { x: q.o === "h" ? p : q.c, y: q.o === "h" ? q.c : p, o: q.o, w: 1 };
        door(d.x, d.y, d.o, 1, SM.DOOR_METAL, 1);
        doorsN.push(d);
      }
      for (const s of [fr.B, side2]) {
        const q = seg(N, s);
        for (const t2 of [0.3, 0.7]) {
          const p = sn(q.a + (q.b - q.a) * t2);
          if (doorsN.some((d) => Math.hypot(d.x - (q.o === "h" ? p : q.c), d.y - (q.o === "h" ? q.c : p)) < 2.5)) continue;
          if (q.o === "h") W.window(p - 1, q.c - T2 / 2, p + 1, q.c + T2 / 2, 3.2, 4.4);
          else W.window(q.c - T2 / 2, p - 1, q.c + T2 / 2, p + 1, 3.2, 4.4);
          winsN.push({ x: q.o === "h" ? p : q.c, y: q.o === "h" ? q.c : p, o: q.o, w: 2, sill: 3.2, head: 4.4, side: s });
        }
      }
      W.ground(Orc[0], Orc[1], Orc[2], Orc[3], GM.TILE, 2);
      for (const s of SIDES.filter((s2) => !onSide(Orc, N, s2))) {
        const q = seg(Orc, s);
        if (q.o === "h") wallSeg(q.a - T2 / 2, q.c - T2 / 2, q.b + T2 / 2, q.c + T2 / 2, 3, SM.BLOCK, 4);
        else wallSeg(q.c - T2 / 2, q.a - T2 / 2, q.c + T2 / 2, q.b + T2 / 2, 3, SM.BLOCK, 4);
      }
      const inSides = SIDES.filter((s) => !onSide(Orc, N, s));
      const ds = inSides[0], ws = inSides[1] || inSides[0];
      {
        const q = seg(Orc, ds), p = sn((q.a + q.b) / 2);
        const d = { x: q.o === "h" ? p : q.c, y: q.o === "h" ? q.c : p, o: q.o, w: 1 };
        door(d.x, d.y, d.o, 1, SM.DOOR_WOOD, -1);
        doorsN.push(d);
      }
      {
        const q = seg(Orc, ws), p = sn(q.a + (q.b - q.a) * (ws === ds ? 0.2 : 0.5));
        if (q.o === "h") W.window(p - 0.9, q.c - T2 / 2, p + 0.9, q.c + T2 / 2, 1, 2.1);
        else W.window(q.c - T2 / 2, p - 0.9, q.c + T2 / 2, p + 0.9, 1, 2.1);
        winsN.push({ x: q.o === "h" ? p : q.c, y: q.o === "h" ? q.c : p, o: q.o, w: 1.8, sill: 1, head: 2.1, side: ws });
        keepWin(q.o === "h" ? p : q.c, q.o === "h" ? q.c : p, q.o, 1.8);
      }
      const bid = W.addBuilding({ roof: 1, tint: 0, name: "Nave" });
      bCount++;
      W.roof(bid, N[0] - T2 / 2, N[1] - T2 / 2, N[2] + T2 / 2, N[3] + T2 / 2, 6.4, 0);
      parapets(bid, 6.4, 0.2);
      for (const wn of winsN) keepWin(wn.x, wn.y, wn.o, wn.w);
      const npl = { r: N, front: f, rooms: [off], doors: doorsN, wins: winsN, posts: [] };
      PLANS2.push({ r: N, rooms: [{ r: N }], posts: [] });
      furnish(npl, off, { mil: true });
      const hall = grow(N, -0.13), rack2 = CAT.rack, horiz = hall[2] - hall[0] >= hall[3] - hall[1];
      const okR = (rc) => !hit(rc, grow(Orc, 1)) && !KEEP.some((k) => hit(rc, k)) && inside(rc, hall);
      const mainAisle = pg.o === "h" ? [op - 2.6, hall[1], op + 2.6, hall[3]] : [hall[0], op - 2.6, hall[2], op + 2.6];
      for (let a = (horiz ? hall[1] : hall[0]) + 2.6; a < (horiz ? hall[3] : hall[2]) - 2.2; a += 3.6) for (let c = (horiz ? hall[0] : hall[1]) + 2.4; c < (horiz ? hall[2] : hall[3]) - 2.4; c += rack2.w + 0.15) {
        const x = horiz ? c : a, y = horiz ? a : c, rc = foot("rack", x, y, horiz ? 0 : Math.PI / 2);
        if (!okR(grow(rc, 0.4)) || hit(rc, mainAisle)) continue;
        P("rack", x, y, horiz ? 0 : Math.PI / 2, { goods: R2.int(0, 3) });
        KEEP.push(rc);
      }
      KEEP.push(mainAisle);
      if (horiz) {
        KEEP.push([hall[0] + 0.7, hall[1], hall[0] + 2.35, hall[3]], [hall[2] - 2.35, hall[1], hall[2] - 0.7, hall[3]]);
      } else {
        KEEP.push([hall[0], hall[1] + 0.7, hall[2], hall[1] + 2.35], [hall[0], hall[3] - 2.35, hall[2], hall[3] - 0.7]);
      }
      const nfree = [];
      for (let k = 0; k < 60; k++) {
        const x = R2.range(hall[0] + 1, hall[2] - 1), y = R2.range(hall[1] + 1, hall[3] - 1);
        if (areaFree([x - 0.6, y - 0.6, x + 0.6, y + 0.6]) && !hit([x, y, x, y], Orc)) nfree.push([x, y]);
      }
      for (const t2 of ["forklift", "pallet", "boxes", "barrel", "barrel", "crate", "crate"]) scatter(hall, t2, 1);
      for (let k = 0; k < 4; k++) {
        const [x, y] = [hall[0] + (hall[2] - hall[0]) * (k % 2 ? 0.3 : 0.7), hall[1] + (hall[3] - hall[1]) * (k < 2 ? 0.3 : 0.7)];
        L(x, y, 5.6, 11, [0.82, 0.92, 1], 1.1, { night: 1, kind: "tube", bid });
      }
      E("hum", (N[0] + N[2]) / 2, (N[1] + N[3]) / 2, 0.5);
      const gu = gp - (f === "w" || f === "e" ? r[1] : r[0]) + (gp - (f === "w" || f === "e" ? r[1] : r[0]) < fr.L / 2 ? 4 : -7.2);
      const grc = fr.rect(sn(gu), 1.2, sn(gu) + 3, 4);
      const gpl = raise(plan(grc, f, "guard"), { mat: SM.BLOCK, pal: 7, tint: 1, h: 2.9, wallH: 2.6, name: "Garita", mil: true });
      const ygate = fr.pt(gp - (f === "w" || f === "e" ? r[1] : r[0]), 0);
      for (let k = 0; k < 7; k++) {
        const vert = R2.chance(0.5);
        scatter(grow(r, -1), "container", 1, { col: R2.int(0, 3), h: k < 2 ? 5.2 : 2.6, stacked: k < 2 }, () => vert ? Math.PI / 2 : 0);
      }
      scatter(grow(r, -1), "dumpster", 1);
      scatter(grow(r, -1), "pallet", 2);
      scatter(grow(r, -1), "barrel", 3);
      for (const [cx, cy] of [fr.pt(4, fr.D - 3), fr.pt(fr.L - 4, 3), fr.pt(gp - (f === "w" || f === "e" ? r[1] : r[0]), 6)]) L(cx, cy, 6.5, 14, [1, 0.75, 0.42], 1.3, { night: 1, kind: "lamp" });
      zone(b, "ZONA INDUSTRIAL");
      cells.push({ pri: 1, n: 5, fill: (n) => {
        let k = garrison(sq, [gpl], 1, f);
        for (let i = 0; i < 2 && k < n; i++) {
          const p = R2.pick(nfree.length ? nfree : [[(N[0] + N[2]) / 2, (N[1] + N[3]) / 2]]);
          S2(sq, p[0], p[1], R2.range(-3, 3), i ? "pkm" : rifle(), "idle", null, i ? { crouch: 1 } : {});
          k++;
        }
        k += garrison(sq, [npl], Math.min(1, n - k), f);
        if (k < n) {
          const a = [r[0] + 2, r[1] + 2], c = [r[2] - 2, r[3] - 2];
          S2(sq, a[0], a[1], 0, rifle(), "patrol", [a, [c[0], a[1]], c, [a[0], c[1]]]);
          k++;
        }
        return k;
      } });
    }
    function gas(b) {
      const f = b.av, fr = frame2(b.r, f), sq = cellName();
      W.ground(b.r[0], b.r[1], b.r[2], b.r[3], GM.SLAB, 1);
      const cu = sn(R2.range(2, Math.max(2.5, fr.L - 16))), C3 = fr.rect(cu, 2, cu + 12, 9.5), cx = (C3[0] + C3[2]) / 2, cy = (C3[1] + C3[3]) / 2;
      for (const [x, y] of [[C3[0] + 0.8, C3[1] + 0.8], [C3[2] - 0.8, C3[1] + 0.8], [C3[0] + 0.8, C3[3] - 0.8], [C3[2] - 0.8, C3[3] - 0.8]]) W.solid(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 4.8, SM.CONCRETE, 3);
      const isl = f === "s" || f === "n" ? [cx - 3.5, cy - 0.7, cx + 3.5, cy + 0.7] : [cx - 0.7, cy - 3.5, cx + 0.7, cy + 3.5];
      W.ground(...isl, GM.CURB, 2);
      W.prop(...isl, 0.15, SM.STONE);
      const canopy = W.addBuilding({ roof: 3, tint: 0, name: "Marquesina" });
      bCount++;
      W.roof(canopy, C3[0], C3[1], C3[2], C3[3], 4.8, 0);
      for (const k of [-1.5, 1.5]) P("pump", f === "s" || f === "n" ? cx + k : cx, f === "s" || f === "n" ? cy : cy + k, f === "s" || f === "n" ? 0 : Math.PI / 2);
      for (const [x, y] of [[C3[0] + 3, C3[1] + 2], [C3[2] - 3, C3[3] - 2]]) L(x, y, 4.6, 10, [0.9, 0.97, 1], 1.2, { night: 1, kind: "tube", bid: canopy });
      const [sx, sy] = fr.pt(cu + 13.5, 0.6);
      P("sign", sx, sy, 0);
      const k0 = fr.rect(cu + 1, 11, cu + 10, Math.min(16, fr.D - 1));
      const kio = raise(plan(k0, f, "shop"), { mat: SM.PLASTER, pal: 3, name: "Quiosco" });
      let shop = null;
      if (fr.L - cu - 13 > 12) {
        const tw = sn(Math.min(16, fr.L - cu - 14)), td = sn(Math.min(13, fr.D - 4));
        const t0 = fr.rect(cu + 13.5, 2, cu + 13.5 + tw, 2 + td);
        shop = raise(plan(t0, f, "garage"), { mat: SM.BLOCK, pal: 7, tint: 1, wallH: 4, h: 4.4, name: "Taller", floor: GM.GARAGE });
      }
      if (R2.chance(0.6)) scatter(grow(C3, -0.8), "car_sedan", 1, { color: R2.int(0, 6) }, () => f === "s" || f === "n" ? 0 : Math.PI / 2);
      const rest = cu > 14 ? fr.rect(0.5, 2, cu - 1, fr.D - 1) : null;
      if (rest) {
        W.ground(rest[0], rest[1], rest[2], rest[3], GM.ASPHALT, 1);
        for (let k = 0; k < 6; k++) scatter(grow(rest, -0.5), R2.pick(["car_sedan", "car_suv", "car_pickup", "car_van"]), 1, { color: R2.int(0, 6) }, () => (f === "s" || f === "n" ? Math.PI / 2 : 0) + R2.range(-0.05, 0.05));
        if (R2.chance(0.6)) {
          const p = scatter(grow(rest, -1), "car_wreck", 1, { fire: 1 });
          if (p) {
            const pp = out.props[out.props.length - 1];
            L(pp.x, pp.y, 1.2, 8, [1, 0.55, 0.18], 1.6, { fire: 1 });
            E("fire", pp.x, pp.y, 1);
          }
        }
      }
      scatter(grow(b.r, -1), "tires", 3);
      scatter(grow(b.r, -1), "barrel", 2);
      zone(b, "GASOLINERA");
      cells.push({ pri: 1, n: 4, fill: (n) => garrison(sq, [kio].concat(shop ? [shop] : []), n, f) });
    }
    function farm(b) {
      const sq = cellName(), r = b.r;
      W.ground(r[0], r[1], r[2], r[3], GM.DIRT, 2);
      for (let y = r[1] + 4; y < r[3] - 2; y += 6) W.ground(r[0], y - 0.35, r[2], y + 0.35, GM.GRASS, 0);
      for (const s of SIDES) {
        const q = seg(r, s);
        let a = q.a + R2.range(0, 2);
        while (a < q.b - 2) {
          const c = Math.min(q.b - 0.5, a + R2.range(4, 8));
          if (q.o === "h") wallSeg(a, q.c - 0.17, c, q.c + 0.17, 1.15, SM.ADOBE, 0);
          else wallSeg(q.c - 0.17, a, q.c + 0.17, c, 1.15, SM.ADOBE, 0);
          a = c + R2.range(2.6, 4.5);
        }
      }
      const fw = Math.min(14, b.w - 4), fd = Math.min(11, b.h - 4), corner = R2.pick([[r[0] + 2, r[1] + 2], [r[2] - 2 - fw, r[3] - 2 - fd]]);
      const frc = [sn(corner[0]), sn(corner[1]), sn(corner[0] + fw), sn(corner[1] + fd)];
      const fside = frc[0] < b.cx ? "e" : "w";
      const fh = raise(plan(frc, fside, "farm"), { mat: SM.ADOBE, pal: 1, tint: 2, h: 3, wallH: 2.8, name: "Granja" });
      for (let y = r[1] + 3; y < r[3] - 2; y += 6) for (let x = r[0] + 3; x < r[2] - 2; x += 6) {
        if (R2.next() < 0.2) continue;
        tryP("palm", x + R2.range(-0.8, 0.8), y + R2.range(-0.8, 0.8), R2.range(0, 6));
      }
      for (let k = 0; k < 5; k++) scatter(grow(r, -1), "haybale", 1, {}, () => R2.range(0, 3));
      scatter(grow(r, -1), "car_pickup", 1, { color: 5 });
      scatter(grow(r, -1), "water_tank", 1);
      scatter(grow(r, -1), "shrub", 4, () => ({ scale: R2.range(0.6, 1.1) }));
      L((frc[0] + frc[2]) / 2, (frc[1] + frc[3]) / 2, 2.6, 6, [1, 0.75, 0.45], 0.9, { night: 1, kind: "lantern" });
      zone(b, "PALMERAL");
      cells.push({ pri: 3, n: 4, fill: (n) => {
        const pts = [[r[0] + 2.5, r[1] + 2.5], [r[2] - 2.5, r[1] + 2.5], [r[2] - 2.5, r[3] - 2.5], [r[0] + 2.5, r[3] - 2.5]];
        let k = 0;
        S2(sq, pts[0][0], pts[0][1], 0, rifle(), "patrol", pts);
        k++;
        if (k < n) {
          S2(sq, pts[0][0] + 1, pts[0][1] + 0.6, 0, rifle(), "patrol", pts.map(([x, y]) => [x + 1, y + 0.6]), { follow: 1 });
          k++;
        }
        return k + garrison(sq, [fh], n - k, fside);
      } });
    }
    function construction(b) {
      const sq = cellName(), r = grow(b.r, -0.5), f = frontOf(b);
      W.ground(r[0], r[1], r[2], r[3], GM.DIRT, 0);
      const g = seg(r, f), gp = sn((g.a + g.b) / 2), gw = 4;
      for (const s of SIDES) {
        const q = seg(r, s);
        const pieces = s === f ? [[q.a, gp - gw / 2], [gp + gw / 2, q.b]] : [[q.a, q.b]];
        for (const [a, c] of pieces) if (q.o === "h") W.solid(a, q.c - 0.06, c, q.c + 0.06, 2, SM.FENCE);
        else W.solid(q.c - 0.06, a, q.c + 0.06, c, 2, SM.FENCE);
      }
      KEEP.push(g.o === "h" ? [gp - gw / 2, g.c - 3, gp + gw / 2, g.c + 3] : [g.c - 3, gp - gw / 2, g.c + 3, gp + gw / 2]);
      const S0 = grow(r, -2.5), sw = Math.min(S0[2] - S0[0], 20), shh = Math.min(S0[3] - S0[1], 20), s0 = [S0[0], S0[1], S0[0] + sw, S0[1] + shh];
      W.ground(s0[0], s0[1], s0[2], s0[3], GM.SLAB, 2);
      const nxC = Math.max(2, Math.round(sw / 4.6)), nyC = Math.max(2, Math.round(shh / 4.6));
      for (let i = 0; i <= nxC; i++) for (let j = 0; j <= nyC; j++) {
        const x = s0[0] + sw * i / nxC, y = s0[1] + shh * j / nyC;
        W.solid(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 3.4, SM.CONCRETE, 3);
      }
      for (let k = 0; k < 5; k++) {
        const i = R2.int(0, nxC - 1), j = R2.int(0, nyC), x0 = s0[0] + sw * i / nxC, x1 = s0[0] + sw * (i + 1) / nxC, y = s0[1] + shh * j / nyC;
        const hh = R2.pick([1, 1.4, 2.2, 3]);
        if (R2.chance(0.5)) wallSeg(x0 + 0.2, y - 0.125, x1 - 0.2, y + 0.125, hh, SM.BLOCK, 7);
        else {
          const yy0 = s0[1] + shh * Math.min(j, nyC - 1) / nyC, yy1 = yy0 + shh / nyC;
          wallSeg(x0 - 0.125, yy0 + 0.2, x0 + 0.125, yy1 - 0.2, hh, SM.BLOCK, 7);
        }
      }
      const slab = W.addBuilding({ roof: 0, tint: 3, name: "Forjado" });
      bCount++;
      W.roof(slab, s0[0] - 0.2, s0[1] - 0.2, s0[0] + sw * 0.55, s0[1] + shh * 0.55, 3.4, 0);
      for (const t2 of ["scaffold", "mixer", "sandpile", "gravel", "bags", "bags", "planks", "wheelbarrow", "pallet", "rubble"]) scatter(grow(r, -1), t2, 1, t2 === "rubble" ? { scale: 0.7 } : {});
      zone(b, "OBRA");
      cells.push({ pri: 3, n: 3, fill: (n) => {
        const a = [s0[0] + 1, s0[1] + 1], c = [s0[2] - 1, s0[3] - 1];
        S2(sq, a[0], a[1], 0, rifle(), "patrol", [a, [c[0], a[1]], c, [a[0], c[1]]]);
        if (n > 1) S2(sq, (s0[0] + s0[2]) / 2, (s0[1] + s0[3]) / 2, ANG[f], R2.chance(0.4) ? "svd" : rifle(), "idle", null, { crouch: 1 });
        if (n > 2) S2(sq, s0[2] - 1, s0[1] + 1, ANG[f], rifle(), "idle", null);
        return Math.min(n, 3);
      } });
    }
    function park(b) {
      const r = grow(b.r, -0.5);
      W.ground(r[0], r[1], r[2], r[3], R2.chance(0.5) ? GM.SAND : GM.DIRT, 1);
      for (let k = 0; k < Math.round(b.w * b.h / 60); k++) scatter(r, R2.pick(["palm", "shrub", "shrub", "olive"]), 1);
      scatter(r, "bench", 1);
      if (R2.chance(0.5)) scatter(r, R2.pick(["car_wreck", "trash", "rubble"]), 1);
      for (let k = 0; k < 10; k++) {
        const x = R2.range(r[0], r[2]), y = R2.range(r[1], r[3]);
        if (fbm(x * 0.4, y * 0.4, 2, 4) > 0.5) W.ground(x - 0.8, y - 0.6, x + 0.8, y + 0.6, GM.GRASS, 0);
      }
    }
    const TH = { residential, commercial, checkpoint, compound, industrial, gas, farm, construction, park };
    for (const b of blocks.sort((a, c) => ["checkpoint", "compound", "industrial", "gas", "construction", "commercial", "residential", "farm", "park"].indexOf(a.theme) - ["checkpoint", "compound", "industrial", "gas", "construction", "commercial", "residential", "farm", "park"].indexOf(c.theme))) TH[b.theme](b);
    for (let x = 6; x < X_DEP; x += 14) if (!gapX(x)) {
      tryP("lamp", x, AY - 5.55, Math.PI / 2);
      L(x, AY - 4.6, 6.8, 15, [1, 0.68, 0.33], 1.25, { night: 1, kind: "lamp" });
    }
    for (let x = 13; x < X_DEP; x += 14) if (!gapX(x)) {
      tryP("lamp", x, AY + 5.55, -Math.PI / 2);
      L(x, AY + 4.6, 6.8, 15, [1, 0.68, 0.33], 1.25, { night: 1, kind: "lamp" });
    }
    for (let x = 3; x < W.wm; x += 12) if (!gapX(x)) tryP("pole", x, AY - 7.1, 0, { cable: 12 });
    for (let x = 9; x < X_DEP; x += R2.range(9, 16)) if (!gapX(x)) tryP("palm", x, AY + 6.6, R2.range(0, 6));
    for (const c of xs) for (const [y0, y1] of [c.n ? [2, av0 - 2] : null, c.s ? [av1 + 2, W.hm - 2] : null].filter(Boolean)) for (let y = y0 + 4; y < y1; y += 18) {
      tryP("lamp", c.x - 5, y, 0);
      L(c.x - 4.1, y, 6.8, 14, [1, 0.68, 0.33], 1.15, { night: 1, kind: "lamp" });
    }
    for (let k = 0; k < 9; k++) {
      const x = R2.range(4, 148), lane = R2.pick([-2.4, 2.4]);
      if (gapX(x)) continue;
      const t2 = R2.pick(["car_sedan", "car_sedan", "car_suv", "car_pickup", "car_wreck", "car_van"]);
      tryP(t2, x, AY + lane + R2.range(-0.4, 0.4), (lane < 0 ? Math.PI : 0) + R2.range(-0.15, 0.15), { color: R2.int(0, 6), crashed: R2.chance(0.2) ? 1 : 0 });
    }
    for (const c of xs) for (let k = 0; k < 3; k++) {
      const y = R2.chance(0.5) && c.n ? R2.range(4, av0 - 10) : c.s ? R2.range(av1 + 10, W.hm - 4) : null;
      if (y === null) continue;
      tryP(R2.pick(["car_sedan", "car_wreck", "car_van"]), c.x + R2.pick([-1.9, 1.9]), y, Math.PI / 2 + R2.range(-0.08, 0.08), { color: R2.int(0, 6) });
    }
    for (let k = 0; k < 8; k++) tryP(R2.pick(["trash", "trash", "tires", "jersey", "dumpster"]), R2.range(3, X_DEP - 3), R2.pick([AY - 6.4, AY + 6.4]), R2.range(0, 3));
    {
      const bx = 152;
      P("bus_wreck", bx, AY + 1.6, 0.33);
      P("container", bx + 6.4, AY - 2.5, -0.28, { col: 1 });
      P("jersey", bx - 6.2, AY - 2.6, 0.5);
      P("jersey", bx + 10.5, AY + 2.4, -0.4);
      P("tires", bx + 3.6, AY - 1.6);
      P("tires", bx + 4.3, AY - 1);
      M("stain", bx, AY + 1.6, 10, 4, 0.33);
    }
    {
      const dy = AY - 44;
      W.ground(X_DEP, 30 + dy, 200, 60 + dy, GM.DIRT, 1);
      W.ground(X_DEP, av0, 200, av1, GM.PAVER, 0);
      W.ground(X_DEP, AY - 4.5, 200, AY + 4.5, GM.ASPHALT, 0);
      for (let y = 30.5; y < 37; y += 1.05) P("hesco", 181.5, y + 0.52 + dy, Math.PI / 2);
      for (let y = 51; y < 58; y += 1.05) P("hesco", 181.5, y + 0.52 + dy, Math.PI / 2);
      for (let x = 182; x < 199; x += 1.05) {
        P("hesco", x + 0.52, 30.3 + dy, 0);
        P("hesco", x + 0.52, 58.4 + dy, 0);
      }
      for (let y = 45.6; y < 51.4; y += 1.05) P("hesco", 186, y + 0.52 + dy, Math.PI / 2);
      P("car_suv", 189, 41.4 + dy, Math.PI, { color: 7 });
      P("car_suv", 192.6, 47.8 + dy, Math.PI + 0.05, { color: 7 });
      P("car_pickup", 195, 54 + dy, -Math.PI / 2, { color: 7 });
      P("sandbags", 183, 42 + dy, Math.PI / 2);
      P("sandbags", 183, 43.2 + dy, Math.PI / 2);
      P("sandbags", 183, 46.4 + dy, Math.PI / 2);
      P("crate", 196.5, 35 + dy);
      P("ammo", 197.4, 35.6 + dy);
      P("ammo", 196.2, 36.2 + dy);
      P("generator", 197.5, 56 + dy, 0);
      for (const [x, y] of [[186, 33], [196, 33], [186, 56]]) P("palm", x, y + dy, R2.range(0, 6));
      out.labels.push(["DESPLIEGUE", 184, 29 + dy]);
      out.labels.push(["AVENIDA", 20, AY + 1]);
      out.start = { x: 195.4, y: AY + 0.6, dir: Math.PI };
    }
    const BUDGET = 56;
    let used = 0;
    cells.sort((a, b) => a.pri - b.pri);
    const want = cells.reduce((s, c) => s + c.n, 0), scale = Math.min(1, BUDGET / Math.max(1, want));
    for (const c of cells) {
      const n = Math.max(2, Math.round(c.n * scale));
      if (used + 2 > BUDGET + 2) break;
      used += c.fill(Math.min(n, BUDGET + 2 - used));
    }
    for (const c of xs) {
      if (used >= BUDGET) break;
      const sq = cellName(), ys = c.n ? [4, av0 - 3] : [av1 + 3, W.hm - 4];
      const a = [c.x - 5.3, ys[0]], b2 = [c.x - 5.3, ys[1]];
      S2(sq, a[0], a[1], Math.PI / 2, rifle(), "patrol", [a, b2]);
      S2(sq, a[0] + 0.9, a[1] - 0.5, Math.PI / 2, rifle(), "patrol", [[a[0] + 0.9, a[1] - 0.5], [b2[0] + 0.9, b2[1] - 0.5]], { follow: 1 });
      used += 2;
    }
    W.computeBlock();
    W.buildNav();
    const nw = W.nw, nh = W.nh;
    let seen = null;
    const flood = () => {
      seen = new Uint8Array(nw * nh);
      const s0 = W.nearestNav(out.start.x, out.start.y, 8);
      if (s0 < 0) return;
      const q = [s0];
      seen[s0] = 1;
      while (q.length) {
        const c = q.pop(), x = c % nw, y = c / nw | 0;
        if (x > 0 && !seen[c - 1] && W.nav[c - 1]) {
          seen[c - 1] = 1;
          q.push(c - 1);
        }
        if (x < nw - 1 && !seen[c + 1] && W.nav[c + 1]) {
          seen[c + 1] = 1;
          q.push(c + 1);
        }
        if (y > 0 && !seen[c - nw] && W.nav[c - nw]) {
          seen[c - nw] = 1;
          q.push(c - nw);
        }
        if (y < nh - 1 && !seen[c + nw] && W.nav[c + nw]) {
          seen[c + nw] = 1;
          q.push(c + nw);
        }
      }
    };
    const reach = (x, y, r = 4) => {
      const n = W.nearestNav(x, y, r);
      return n >= 0 && seen[n] === 1;
    };
    flood();
    out.repaired = 0;
    for (const pl of PLANS2) {
      const inReach = (rm) => {
        if (rm.yard) {
          for (let y = rm.r[1] + 0.6; y < rm.r[3] - 0.5; y += 0.75) for (let x = rm.r[0] + 0.6; x < rm.r[2] - 0.5; x += 0.75) if (W.nav[W.navCell(x, y)] && seen[W.navCell(x, y)] === 1) return true;
          return false;
        }
        let any = false;
        for (let y = rm.r[1] + 0.25; y < rm.r[3] - 0.2; y += 0.25) for (let x = rm.r[0] + 0.25; x < rm.r[2] - 0.2; x += 0.25) {
          const n = W.navCell(x, y);
          if (W.nav[n]) {
            any = true;
            if (seen[n] === 1) return true;
          }
        }
        return !any;
      };
      const sealed = () => pl.rooms.some((rm) => !inReach(rm));
      if (!sealed()) continue;
      (out.repairLog = out.repairLog || []).push((pl.kind || (pl.t ? "patio" : "nave")) + ":" + pl.rooms.filter((rm) => !inReach(rm)).length + "/" + pl.rooms.length);
      let done = false;
      for (const rm of shuffle(pl.rooms).sort((p2, q2) => (inReach(p2) ? 1 : 0) - (inReach(q2) ? 1 : 0))) {
        if (done) break;
        for (const s of shuffle(SIDES)) {
          if (done || !onSide(rm.r, pl.r, s)) continue;
          const g = seg(rm.r, s), [nx, ny] = NRM[s];
          for (let p = g.a + 1.1; p <= g.b - 1.1 && !done; p += 0.5) {
            const x = g.o === "h" ? p : g.c, y = g.o === "h" ? g.c : p, wr = g.o === "h" ? [p - 0.6, g.c - 0.2, p + 0.6, g.c + 0.2] : [g.c - 0.2, p - 0.6, g.c + 0.2, p + 0.6];
            if (pl.t) {
              let wall = true;
              W.rect(x - 0.05, y - 0.05, x + 0.05, y + 0.05, (i) => {
                if (W.top[i] < 2) wall = false;
              });
              if (!wall) continue;
            }
            let bad = false;
            W.rect(wr[0], wr[1], wr[2], wr[3], (i) => {
              if (W.flag[i] & 4) bad = true;
            });
            if (bad) continue;
            const o = [x + nx * 0.9, y + ny * 0.9], ii = [x - nx * 0.9, y - ny * 0.9];
            if (!reach(o[0], o[1], 2)) continue;
            const zone2 = (c) => g.o === "h" ? [c[0] - 0.8, c[1] - 0.55, c[0] + 0.8, c[1] + 0.55] : [c[0] - 0.55, c[1] - 0.8, c[0] + 0.55, c[1] + 0.8], inr = zone2(ii), outr = zone2(o);
            const clearOf = (r2) => {
              let ok = true;
              W.rect(r2[0], r2[1], r2[2], r2[3], (i) => {
                if (W.flag[i] & 4 || (W.hi[i] > W.lo[i] ? W.lo[i] > 0.05 : W.top[i] > 0.05)) ok = false;
              });
              return ok;
            };
            if (!clearOf(inr) || !clearOf(outr)) continue;
            door(x, y, g.o, 0.95, pl.t ? SM.DOOR_WOOD : SM.DOOR_METAL, 1, "door", false, pl.t || T2);
            const a = [Math.min(x, ii[0], o[0]) - 2, Math.min(y, ii[1], o[1]) - 2, Math.max(x, ii[0], o[0]) + 2, Math.max(y, ii[1], o[1]) + 2];
            W.computeBlock(a[0], a[1], a[2], a[3]);
            W.buildNav(a[0], a[1], a[2], a[3]);
            flood();
            out.repaired++;
            done = !sealed();
          }
        }
      }
    }
    for (const H of [halfN, halfS]) if (H.lane && !H.lane.wadi && used < BUDGET) {
      const sq = cellName(), a = [R2.range(8, 40), H.lane.y + 1.6], b2 = [R2.range(90, 140), H.lane.y + 1.6];
      S2(sq, a[0], a[1], 0, rifle(), "patrol", [a, b2]);
      S2(sq, a[0] - 0.9, a[1] - 0.5, 0, rifle(), "patrol", [[a[0] - 0.9, a[1] - 0.5], [b2[0] - 0.9, b2[1] - 0.5]], { follow: 1 });
      used += 2;
    }
    const st0 = out.start;
    out.spawns = out.spawns.filter((s) => {
      const d = Math.hypot(s.x - st0.x, s.y - st0.y);
      return d >= 55 && !(d < 115 && W.los(s.x, s.y, 1.5, st0.x, st0.y, 1.5)) && (s.mount !== void 0 || reach(s.x, s.y, 8));
    });
    out.blocks = blocks.map((b) => ({ r: b.r, theme: b.theme }));
    out.plans = PLANS2;
    out.keep = KEEP;
    return out;
  }

  // js/ui/mapview.js
  var GCOL = [];
  GCOL[GM.SAND] = [196, 176, 136];
  GCOL[GM.DIRT] = [168, 144, 108];
  GCOL[GM.GRAVEL] = [150, 140, 124];
  GCOL[GM.ASPHALT] = [58, 55, 52];
  GCOL[GM.PAVER] = [138, 130, 118];
  GCOL[GM.CURB] = [160, 154, 144];
  GCOL[GM.SLAB] = [150, 146, 138];
  GCOL[GM.TILE] = [214, 200, 174];
  GCOL[GM.WOODF] = [176, 140, 98];
  GCOL[GM.GRASS] = [112, 122, 70];
  GCOL[GM.RUBBLE] = [140, 126, 106];
  GCOL[GM.GARAGE] = [140, 138, 130];
  GCOL[GM.TERRAZZO] = [222, 210, 186];
  GCOL[GM.THRESH] = [200, 190, 170];
  function drawPlan(cv, W, D2) {
    const w = cv.width, h = cv.height, x = cv.getContext("2d"), img = x.createImageData(w, h), px = img.data;
    const sx = W.wm / w, sy = W.hm / h;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = W.idx((i + 0.5) * sx, (j + 0.5) * sy);
      let c = [20, 14, 11];
      if (k >= 0) {
        const top = W.top[k], gap = W.hi[k] > W.lo[k], lo = W.lo[k], f = W.flag[k];
        c = GCOL[W.gmat[k]] || [160, 140, 110];
        if (f & 4) c = [181, 65, 42];
        else if (f & 1) c = [150, 196, 204];
        else if (!gap && top > 2.3) c = [34, 25, 21];
        else if ((gap ? lo : top) > 0.05) {
          const m = 0.62;
          c = [c[0] * m, c[1] * m, c[2] * m];
        } else if (W.bid[k] && gap) {
          c = [c[0] * 0.98, c[1] * 0.96, c[2] * 0.93];
        }
      }
      const o = (j * w + i) * 4;
      px[o] = c[0];
      px[o + 1] = c[1];
      px[o + 2] = c[2];
      px[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const s = w / W.wm;
    x.save();
    x.font = `600 ${Math.round(4 * s + 1)}px 'Barlow Condensed', sans-serif`;
    x.textBaseline = "middle";
    const placed = [];
    for (const [t, X, Y] of D2.labels || []) {
      if (t === "DESPLIEGUE") continue;
      const tw = x.measureText(t).width, r = [X * s - 3, Y * s - 8, X * s + tw + 3, Y * s + 8];
      if (placed.some((q) => r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3])) continue;
      placed.push(r);
      x.fillStyle = "rgba(18,12,10,.66)";
      x.fillRect(r[0], r[1], r[2] - r[0], 16);
      x.fillStyle = "#ecdfc8";
      x.fillText(t, X * s, Y * s);
    }
    const st = D2.start;
    x.translate(st.x * s, st.y * s);
    x.fillStyle = "#b5412a";
    x.beginPath();
    x.moveTo(-9, 0);
    x.lineTo(5, -7);
    x.lineTo(5, 7);
    x.closePath();
    x.fill();
    x.strokeStyle = "#ecdfc8";
    x.lineWidth = 1.5;
    x.stroke();
    x.restore();
  }

  // js/render/shaders.js
  var VS = `#version 300 es
precision highp float;
in vec2 aVertexPosition; in vec2 aUv;
uniform mat3 projectionMatrix; uniform mat3 translationMatrix;
out vec2 vUv;
void main(){ vUv=aUv; gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0); }`;
  var HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
  var COMMON = `
uniform sampler2D uHgt; uniform vec2 uGS;
const float HQ = 7.96875;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n=h21(p); return vec2(n,h21(p+n+17.31)); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),u.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x),u.y); }
float fbm(vec2 p,int o){ float s=0.,a=.5,t=0.; for(int i=0;i<7;i++){ if(i>=o)break; s+=a*vn(p); t+=a; p=p*2.03+vec2(17.1,9.7); a*=.5;} return s/t; }
vec3 voro(vec2 p){ vec2 i=floor(p), f=fract(p); float d1=8., d2=8.; vec2 id=vec2(0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 r=g+h22(i+g)-f; float d=dot(r,r);
    if(d<d1){ d2=d1; d1=d; id=i+g; } else if(d<d2) d2=d; }
  return vec3(sqrt(d1), sqrt(d2)-sqrt(d1), h21(id)); }
ivec2 cellOf(vec2 w){ return clamp(ivec2(floor(w*8.)), ivec2(0), ivec2(uGS)-1); }
bool inW(vec2 w){ return w.x>=0. && w.y>=0. && w.x<uGS.x*.125 && w.y<uGS.y*.125; }
struct Col{ float top, lo, hi; int sm; bool win, glass, door; };
Col col(ivec2 c){ vec4 h=texelFetch(uHgt,c,0); Col o; o.top=h.r*HQ; o.lo=h.g*HQ; o.hi=h.b*HQ; int a=int(h.a*255.+.5); o.sm=a&31; o.win=(a&32)!=0; o.glass=(a&64)!=0; o.door=(a&128)!=0; return o; }
// transmisi\xF3n de luz de una columna a la altura z
float colTrans(Col k, float z){
  if(z>=k.top) return 1.;
  bool hasGap = k.hi>k.lo;
  if(hasGap && z>=k.lo && z<k.hi) return (k.win&&k.glass) ? 0.86 : 1.;
  if(hasGap && z<k.lo) return 0.;
  if(k.sm==13) return 0.42; if(k.sm==12) return 0.9; if(k.sm==15) return 0.28;
  return 0.;
}
bool opaq(Col k, float z){
  if(z>=k.top) return false;
  bool hasGap = k.hi>k.lo;
  if(hasGap && z>=k.lo && z<k.hi) return false;
  if(hasGap && z<k.lo) return true;
  return !(k.sm==13 || k.sm==12 || k.sm==15);
}
vec3 toLin(vec3 c){ return pow(clamp(c,0.,1.),vec3(2.2)); }
vec3 unpm(vec4 c){ return clamp(c.rgb/max(c.a,1e-3),0.,1.); }
`;
  var BAKE_VS = `#version 300 es
precision highp float;
in vec2 aVertexPosition; in vec2 aUv;
uniform mat3 projectionMatrix; uniform mat3 translationMatrix;
out vec2 vW;
void main(){ vW=aUv; gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0); }`;
  var BAKE_FS = HEAD + COMMON + `
in vec2 vW; out vec4 O;
uniform vec3 uSun; uniform int uQ;
float sunVis(vec3 p){
  int J = uQ>=2 ? 4 : (uQ==1 ? 2 : 1); float acc=0.;
  for(int j=0;j<4;j++){ if(j>=J) break;
    vec2 jit=(vec2(h21(p.xy*97.3+float(j)*1.7),h21(p.xy*61.1+float(j)*3.1))-.5)*0.09;
    vec3 d=normalize(uSun+vec3(jit,0.)); float hz=max(length(d.xy),1e-3); float tanE=d.z/hz; vec2 dir=d.xy/hz;
    float t=0.05+h21(p.xy*13.7+float(j))*0.05, tr=1.;
    for(int i=0;i<260;i++){
      vec2 q=p.xy+dir*t; float z=p.z+t*tanE; if(z>7.2 || !inW(q)) break;
      tr*=colTrans(col(cellOf(q)),z); if(tr<0.02) break;
      t+=(uQ>=1?0.055:0.09)+t*0.011;
    }
    acc+=tr;
  }
  return acc/float(J);
}
float skyVis(vec3 p){
  float acc=0.;
  for(int a=0;a<8;a++){ float an=float(a)*0.7853982+0.39; vec2 dir=vec2(cos(an),sin(an));
    for(int e=0;e<2;e++){ float tanE= e==0 ? 0.5 : 1.6; float t=0.09, tr=1.;
      for(int i=0;i<15;i++){ vec2 q=p.xy+dir*t; float z=p.z+t*tanE; if(z>7.2 || !inW(q)) break; tr*=colTrans(col(cellOf(q)),z); if(tr<0.04) break; t*=1.36; }
      acc+=tr*(e==0 ? 0.42 : 0.58); } }
  return acc/8.;
}
void main(){
  ivec2 c=cellOf(vW); Col k=col(c);
  bool gap=k.hi>k.lo+0.01;
  float zt=k.top+0.02, zl= gap ? k.lo+0.02 : zt;
  float st=sunVis(vec3(vW,zt)), sl= gap ? sunVis(vec3(vW,zl)) : st;
  float kt=skyVis(vec3(vW,zt)), kl= gap ? skyVis(vec3(vW,zl)) : kt;
  O=vec4(st,sl,kt,kl);
}`;
  var POLAR_FS = HEAD + COMMON + `
in vec2 vUv; out vec4 O;
uniform vec4 uOrg[24]; uniform float uRows; uniform float uAng;
void main(){
  int row=int(floor(vUv.y*uRows)); float ai=floor(vUv.x*uAng); float a=(ai+.5)/uAng*6.2831853;
  vec4 o=uOrg[row]; if(o.w<=0.){ O=vec4(1.,0.,0.,1.); return; }
  vec2 d=vec2(cos(a),sin(a)); float R=o.w, dist=R, stp=0.045; int n=int(R/stp);
  for(int i=3;i<1500;i++){ if(i>n) break; float t=float(i)*stp; vec2 q=o.xy+d*t;
    if(inW(q) && opaq(col(cellOf(q)),o.z)){ dist=t; break; } }
  float v=clamp(dist/R,0.,1.); float hi=floor(v*255.)/255.; O=vec4(hi,fract(v*255.),0.,1.);
}`;
  var MATS = `
uniform sampler2D uMat; uniform sampler2D uBld;
float AA=0.01;
vec3 sandCol(vec2 p){ float lf=fbm(p*0.06,4), mf=fbm(p*0.7,3);
  vec3 c=mix(vec3(0.70,0.55,0.37),vec3(0.80,0.66,0.47),lf); c=mix(c,vec3(0.86,0.75,0.57),smoothstep(.55,.85,mf)*.45); return c; }
void gSand(vec2 p,out vec3 c,out float h){
  c=sandCol(p); vec2 wd=vec2(0.857,0.515);
  float warp=fbm(p*0.55,3)*7.+vn(p*1.7)*1.6; float rip=sin(dot(p,wd)*8.5+warp); float rA=smoothstep(.38,.72,fbm(p*0.13+3.,3));
  float g=vn(p*60.)*.5+vn(p*140.)*.5; c*=0.9+0.17*g; c*=1.-0.07*rip*rA;
  vec3 v=voro(p*5.5); float peb=(1.-smoothstep(.07,.13,v.x))*step(.86,v.z);
  c=mix(c,vec3(0.52,0.45,0.37)*(0.75+0.5*h21(v.zz)),peb);
  float tuft=(1.-smoothstep(0.,.3,voro(p*1.3+9.).x))*step(.93,voro(p*1.3+9.).z); c=mix(c,vec3(0.55,0.52,0.3),tuft*0.6*vn(p*40.));
  h=rip*rA*0.45+g*0.25+peb*0.8;
}
void gDirt(vec2 p,int v,out vec3 c,out float h){
  c=mix(vec3(0.53,0.42,0.30),vec3(0.66,0.53,0.39),fbm(p*0.11,4)); float g=vn(p*28.)*vn(p*70.); c*=0.84+0.45*g;
  vec3 vo=voro(p*8.); float st=(1.-smoothstep(.06,.12,vo.x))*step(.66,vo.z); c=mix(c,vec3(0.47,0.42,0.36)*(0.75+0.5*vo.z),st*0.85);
  float cr=(1.-smoothstep(0.,.028,voro(p*1.5+vec2(fbm(p*2.,2))*0.6).y))*smoothstep(.48,.7,fbm(p*0.25,2)); c*=1.-0.38*cr;
  if(v==1){ float rut=smoothstep(0.35,0.05,abs(abs(fract(p.x*0.42)-0.5)-0.22)); c*=1.-0.08*rut; }
  h=st*0.7-cr*0.6+g*0.4;
}
void gGravel(vec2 p,out vec3 c,out float h){ vec3 v=voro(p*14.), v2=voro(p*31.+4.);
  vec3 s=mix(vec3(0.5,0.47,0.42),vec3(0.72,0.68,0.6),v.z); c=s*(0.55+0.45*smoothstep(0.,.25,v.y))*(0.9+0.15*vn(p*90.)); c=mix(c,vec3(0.45,0.38,0.3),smoothstep(.6,1.,v2.x)*0.4); h=(1.-v.x)*0.8+v2.y*0.3; }
void gAsphalt(vec2 p,int v,out vec3 c,out float h){
  float lf=fbm(p*0.045,3), mf=fbm(p*0.38,3);
  vec3 base= v==1 ? mix(vec3(0.17,0.17,0.175),vec3(0.24,0.235,0.23),lf*0.8+mf*0.3) : mix(vec3(0.20,0.195,0.19),vec3(0.31,0.30,0.285),lf*0.8+mf*0.3);
  float ag=vn(p*95.), ag2=vn(p*47.+7.); c=base*(0.82+0.34*ag); c=mix(c,vec3(0.52,0.5,0.46),smoothstep(.8,.94,ag2)*0.55);
  vec2 q=p*0.5+vec2(fbm(p*0.65,3),fbm(p*0.65+5.,3))*1.3; vec3 vo=voro(q); float crack=(1.-smoothstep(0.,.03,vo.y))*smoothstep(.42,.68,fbm(p*0.11+2.,3));
  vec2 pc=floor(p/vec2(2.7,1.8)); float ph=h21(pc+31.+float(v)*7.);
  if(ph>0.87){ vec2 f=fract(p/vec2(2.7,1.8)); float e=min(min(f.x,1.-f.x)*2.7,min(f.y,1.-f.y)*1.8); if(e>0.12){ c=mix(c,vec3(0.13,0.13,0.135)*(0.88+0.25*ag),0.92); crack=0.; } else if(e>0.08){ c*=0.55; } }
  float oil=smoothstep(.6,.82,fbm(p*0.55+11.,4))*step(.52,fbm(p*0.07+4.,2)); c*=1.-0.32*oil;
  float tar=(1.-smoothstep(0.,.05,voro(p*0.32+40.).y))*step(.62,fbm(p*0.19,2)); c=mix(c,vec3(0.07),tar*0.75);
  c=mix(c,vec3(0.045),crack*0.85);
  float wear=smoothstep(0.3,0.0,abs(fract(p.y*0.2222+0.3)-0.5)-0.3)*0.0; c*=1.+wear;
  h=ag*0.35+ag2*0.2-crack*0.9-tar*0.2;
}
void gPaver(vec2 p,int v,out vec3 c,out float h){
  vec2 s= v==1 ? vec2(0.22,0.11) : vec2(0.4,0.4); vec2 g=p/s; if(v==1) g.x+=step(1.,mod(floor(g.y),2.))*0.5;
  vec2 id=floor(g), f=fract(g); float e=min(min(f.x,1.-f.x)*s.x,min(f.y,1.-f.y)*s.y);
  float joint=(1.-smoothstep(.004,max(.011,.004+AA*1.6),e))*clamp(.007/AA,.3,1.), t=h21(id);
  vec3 col= v==1 ? mix(vec3(0.6,0.49,0.39),vec3(0.73,0.64,0.55),t) : mix(vec3(0.64,0.61,0.56),vec3(0.76,0.73,0.67),t);
  float gr=vn(p*75.); col*=0.87+0.22*gr; col*=0.88+0.16*fbm(p*0.45,3);
  if(h21(id+9.)>0.92){ vec3 vo=voro(p*13.); col*=0.82+0.18*smoothstep(0.,.04,vo.y); }
  float miss=step(.985,h21(id+3.)); col=mix(col,vec3(0.55,0.45,0.33)*(0.8+0.3*vn(p*40.)),miss); joint*=1.-miss;
  c=mix(col,vec3(0.36,0.32,0.28),joint); h=(1.-joint)*0.55+gr*0.2+(t-.5)*0.2-(1.-smoothstep(.011,.028,e))*0.35-miss*0.6;
}
void gCurb(vec2 p,int v,out vec3 c,out float h){
  vec3 col=vec3(0.70,0.68,0.63)*(0.84+0.22*vn(p*32.))*(0.9+0.12*fbm(p*0.8,3));
  if(v>0){ float st=step(.5,fract((p.x+p.y)*0.9)); vec3 pc= v==1 ? mix(vec3(0.07),vec3(0.86,0.85,0.8),st) : mix(vec3(0.62,0.12,0.09),vec3(0.86,0.85,0.8),st);
    col=mix(col,pc,0.88*smoothstep(.3,.6,fbm(p*3.1,3))); }
  c=col; h=0.4+0.25*vn(p*32.);
}
void gSlab(vec2 p,int v,out vec3 c,out float h){
  float S= v==2 ? 2.0 : 3.0; vec2 g=p/S, id=floor(g), f=fract(g); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*S;
  float joint=(1.-smoothstep(.005,max(.013,.005+AA*1.6),e))*clamp(.008/AA,.35,1.), t=h21(id);
  vec3 col=mix(vec3(0.58,0.57,0.54),vec3(0.69,0.68,0.65),t); col*=0.84+0.26*fbm(p*0.33,4); col*=0.92+0.12*vn(p*62.);
  col*=1.-0.16*smoothstep(.6,.86,fbm(p*0.55+7.,4));
  if(v==2){ col=mix(col,vec3(0.55,0.53,0.5),0.35); col*=1.-0.1*smoothstep(.5,.8,fbm(p*1.4+2.,3)); }
  c=mix(col,vec3(0.24,0.23,0.22),joint); h=-joint*0.8+0.18*vn(p*62.);
}
void gGarage(vec2 p,int v,out vec3 c,out float h){ gSlab(p,0,c,h);
  // manchas de aceite: peque\xF1as, de borde definido y concentradas, no un camuflaje
  vec3 vo=voro(p*0.55+float(v)*3.); float sp=step(.72,vo.z)*(1.-smoothstep(.12,.32,vo.x+0.12*fbm(p*3.,3)));
  float drip=step(.9,h21(floor(p*1.3)))*(1.-smoothstep(.05,.2,length(fract(p*1.3)-.5)));
  c*=1.-0.32*max(sp,drip*0.7); c=mix(c,c*vec3(0.92,0.9,0.86),smoothstep(.5,.8,fbm(p*0.9,3))*0.6); }
void gTile(vec2 p,int v,out vec3 c,out float h){
  float s= v==3 ? 0.33 : 0.3; vec2 g=p/s, id=floor(g), f=fract(g); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*s;
  float grout=(1.-smoothstep(.0025,max(.0065,.0025+AA*1.6),e))*clamp(.005/AA,.3,1.), t=h21(id); vec3 a,b;
  if(v==0){ a=vec3(0.76,0.69,0.57); b=vec3(0.58,0.46,0.35); } else if(v==1){ a=vec3(0.84,0.80,0.70); b=vec3(0.18,0.38,0.41); } else if(v==2){ a=vec3(0.86,0.86,0.84); b=vec3(0.6,0.61,0.62); } else { a=vec3(0.6,0.41,0.32); b=vec3(0.53,0.35,0.27); }
  vec3 cc;
  if(v==1){ vec2 q=abs(f-.5); float d=q.x+q.y; float m=step(d,0.33)-step(d,0.21); float r=length(f-vec2(step(.5,f.x),step(.5,f.y))); float m2=step(abs(r-0.5),0.055); float dot2=step(length(f-.5),0.07); cc=mix(a,b,clamp(m+m2+dot2,0.,1.)); }
  else if(v==0) cc= mod(id.x+id.y,2.)<1. ? a : b;
  else cc=mix(a,b,t*0.4);
  cc*=0.92+0.1*t; cc*=0.9+0.12*fbm(p*0.6,3); cc*=1.-0.17*smoothstep(.55,.85,fbm(p*1.3+3.,3));
  if(h21(id+5.)>0.94){ vec3 vo=voro(p*21.); cc*=0.8+0.2*smoothstep(0.,.03,vo.y); }
  cc=mix(cc,sandCol(p)*0.95,smoothstep(.5,.95,fbm(p*0.45+11.,3))*0.45);
  c=mix(cc,vec3(0.40,0.38,0.34),grout); h=(1.-grout)*0.45;
}
void gTerrazzo(vec2 p,int v,out vec3 c,out float h){ vec3 base= v==1 ? vec3(0.74,0.72,0.68) : vec3(0.66,0.64,0.6); vec3 vo=voro(p*55.);
  float chip=1.-smoothstep(.12,.22,vo.x); vec3 cc=mix(base,mix(vec3(0.35,0.3,0.28),vec3(0.9,0.88,0.82),vo.z),chip*0.8);
  vec2 g=p/0.6; vec2 f=fract(g); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*0.6; float j=1.-smoothstep(.002,.005,e); cc*=0.92+0.12*fbm(p*0.5,3);
  c=mix(cc,vec3(0.3),j*0.6); h=chip*0.2-j*0.4; }
void gWood(vec2 p,int v,out vec3 c,out float h){
  float w=0.14, row=floor(p.y/w), off=h21(vec2(row,3.))*3., len=1.1+h21(vec2(row,9.))*1.3;
  float px=(p.x+off)/len, pid=floor(px), fx=fract(px), fy=fract(p.y/w), t=h21(vec2(pid,row));
  vec3 cc=mix(vec3(0.40,0.26,0.15),vec3(0.60,0.42,0.25),t); float gr=sin((p.y*85.+fbm(vec2(p.x*2.2,p.y*13.)+t*10.,3)*6.)*3.1416);
  cc*=0.88+0.1*gr; cc*=0.9+0.13*vn(p*vec2(4.,42.)); cc*=1.-0.15*smoothstep(.5,.85,fbm(p*0.9,3));
  float gap=max(1.-smoothstep(.003,max(.009,.003+AA*1.5),min(fy,1.-fy)*w),1.-smoothstep(.003,max(.008,.003+AA*1.5),min(fx,1.-fx)*len))*clamp(.006/AA,.3,1.);
  c=mix(cc,vec3(0.11,0.07,0.04),gap); h=(1.-gap)*0.5+gr*0.06;
}
void gGrass(vec2 p,out vec3 c,out float h){ gDirt(p,0,c,h); vec3 v=voro(p*4.2); float tuft=(1.-smoothstep(.08,.4,v.x))*step(.35,v.z);
  float bl=vn(vec2(atan(p.y-floor(p.y*4.2)/4.2,p.x)*9.,length(fract(p*4.2)-.5)*30.)); vec3 g=mix(vec3(0.66,0.6,0.33),vec3(0.42,0.46,0.22),v.z);
  c=mix(c,g*(0.75+0.45*vn(p*85.))*(0.8+0.3*bl),tuft*0.92); h+=tuft*0.7*(0.5+bl); }
void gRubble(vec2 p,out vec3 c,out float h){ vec3 v=voro(p*4.6), v2=voro(p*13.+3.);
  vec3 cc=mix(vec3(0.6,0.58,0.54),vec3(0.76,0.71,0.63),v.z); cc=mix(cc,vec3(0.55,0.35,0.25),step(.82,v.z)*0.8);
  float ed=smoothstep(0.,.09,v.y); c=cc*(0.55+0.45*ed)*(0.85+0.2*vn(p*52.)); c=mix(c,vec3(0.68,0.62,0.52),smoothstep(.55,.9,v2.x)*0.5); h=ed*(1.-v.x)*1.2+(1.-v2.x)*0.3; }
void gThresh(vec2 p,out vec3 c,out float h){ c=vec3(0.62,0.6,0.55)*(0.85+0.2*vn(p*40.)); h=0.3+0.2*vn(p*40.); }

void groundMat(vec2 p,int m,int v,out vec3 c,out float h,out float rough){
  rough=0.9;
  if(m==0) gSand(p,c,h); else if(m==1) gDirt(p,v,c,h); else if(m==2) gGravel(p,c,h); else if(m==3) gAsphalt(p,v,c,h);
  else if(m==4) gPaver(p,v,c,h); else if(m==5) gCurb(p,v,c,h); else if(m==6) gSlab(p,v,c,h); else if(m==7){ gTile(p,v,c,h); rough=0.35; }
  else if(m==8){ gWood(p,v,c,h); rough=0.6; } else if(m==9) gGrass(p,c,h); else if(m==10) gRubble(p,c,h); else if(m==11) gGarage(p,v,c,h);
  else if(m==12){ gTerrazzo(p,v,c,h); rough=0.4; } else gThresh(p,c,h);
}
vec3 wallPal(int v){
  if(v==0) return vec3(0.82,0.74,0.60); if(v==1) return vec3(0.79,0.62,0.43); if(v==2) return vec3(0.80,0.66,0.60); if(v==3) return vec3(0.87,0.86,0.81);
  if(v==4) return vec3(0.62,0.66,0.68); if(v==5) return vec3(0.67,0.74,0.66); if(v==6) return vec3(0.76,0.68,0.54); return vec3(0.64,0.63,0.60); }
void wallTop(vec2 p,int sm,int v,out vec3 c,out float h){
  float n=fbm(p*0.7,3), g=vn(p*70.);
  if(sm==2){ c=vec3(0.66,0.52,0.38)*(0.85+0.25*n)*(0.9+0.15*g); float straw=step(.8,vn(vec2(p.x*90.,p.y*20.))); c*=1.-0.12*straw; h=g*0.4; return; }
  if(sm==3 || (sm==1 && v==7)){ vec2 b=p/vec2(0.4,0.2); b.x+=step(1.,mod(floor(b.y),2.))*.5; vec2 f=fract(b); float e=min(min(f.x,1.-f.x)*0.4,min(f.y,1.-f.y)*0.2); float j=1.-smoothstep(.004,.01,e);
    c=mix(vec3(0.6,0.59,0.56)*(0.85+0.2*h21(floor(b)))*(0.9+0.15*g),vec3(0.45,0.44,0.41),j); h=-j*0.6+g*0.3; return; }
  if(sm==4){ c=vec3(0.66,0.65,0.62)*(0.85+0.2*n)*(0.92+0.12*g); float fl=1.-smoothstep(0.,.01,abs(fract(p.x*0.83)-.5)*1.2); c*=1.-0.1*fl; h=g*0.3; return; }
  if(sm==5){ vec2 b=p/vec2(0.23,0.075); b.x+=step(1.,mod(floor(b.y),2.))*.5; vec2 f=fract(b); float j=1.-smoothstep(.006,.015,min(min(f.x,1.-f.x)*0.23,min(f.y,1.-f.y)*0.075));
    c=mix(vec3(0.62,0.33,0.22)*(0.8+0.35*h21(floor(b))),vec3(0.62,0.58,0.52),j); h=-j*0.5; return; }
  if(sm==6){ float r=sin(p.x*82.); c=vec3(0.6,0.62,0.63)*(0.88+0.12*r)*(0.9+0.12*n); c=mix(c,vec3(0.45,0.28,0.15),smoothstep(.6,.85,fbm(p*0.8+3.,3))*0.6); h=r*0.5; return; }
  vec3 b=wallPal(v); c=b*(0.86+0.2*n)*(0.93+0.1*g); float cr=(1.-smoothstep(0.,.02,voro(p*3.+n).y))*step(.55,fbm(p*0.4,2)); c*=1.-0.25*cr;
  c*=1.-0.18*smoothstep(.55,.85,fbm(p*1.6+4.,3)); h=g*0.35-cr*0.5;
}
void roofMat(vec2 p,int type,int tint,out vec3 c,out float h,out float spec){
  spec=0.;
  if(type==1){ float r=sin(p.y/0.0762*6.2832);
    vec3 b= tint==0 ? vec3(0.6,0.62,0.63) : tint==1 ? vec3(0.5,0.4,0.34) : vec3(0.42,0.49,0.5);
    float rust=smoothstep(.55,.82,fbm(p*vec2(0.32,1.3)+5.+float(tint),4)); b=mix(b,vec3(0.43,0.24,0.11),rust*0.75);
    float seam=1.-smoothstep(0.,.025,abs(fract(p.x/1.8)-.5)*1.8-0.87); float bolts=step(.86,vn(vec2(p.x*12.,p.y/0.0762)))*seam;
    c=b*(0.84+0.16*r)*(0.9+0.1*vn(p*40.)); c*=1.-0.12*seam; c*=1.-0.3*bolts; h=r*0.6; spec=0.35*(1.-rust); return; }
  if(type==2){ float w=sin(p.x*3.)*0.5+0.5; c=vec3(0.52,0.5,0.38)*(0.88+0.12*fbm(p*1.2,3)); c*=0.9+0.12*w; float seam=1.-smoothstep(0.,.02,abs(fract(p.y*0.5)-.5)*2.-0.97); c*=1.-0.2*seam; h=w*0.6; return; }
  if(type==3){ vec2 g=p/vec2(1.2,0.6); vec2 f=fract(g); float e=min(min(f.x,1.-f.x)*1.2,min(f.y,1.-f.y)*0.6); float j=1.-smoothstep(.006,.014,e);
    c=vec3(0.86,0.86,0.83)*(0.92+0.08*vn(p*30.)); c*=1.-0.15*smoothstep(.5,.85,fbm(p*0.6,3)); c=mix(c,vec3(0.55),j*0.5); h=-j*0.5; spec=0.25; return; }
  vec3 b= tint==1 ? vec3(0.73,0.71,0.66) : tint==2 ? vec3(0.66,0.6,0.5) : tint==3 ? vec3(0.6,0.59,0.57) : vec3(0.71,0.67,0.6);
  vec3 cc=mix(b,b*0.86,fbm(p*0.28,4)); cc*=0.9+0.13*vn(p*55.);
  // reparaciones de tela asf\xE1ltica: parches rectangulares y cordones sobre fisuras
  vec2 pg=p/vec2(2.6,2.1); vec2 pid=floor(pg), pf=fract(pg); float ph=h21(pid+float(tint)*7.);
  vec2 ps=vec2(0.18+0.25*h21(pid+3.),0.18+0.25*h21(pid+9.)); vec2 pq=abs(pf-.5-0.2*(vec2(h21(pid+1.),h21(pid+2.))-.5))-ps;
  float rpatch=step(0.84,ph)*(1.-smoothstep(-0.01,0.01+AA,max(pq.x,pq.y)));
  float crack=abs(fbm(p*0.55+float(tint)*5.,3)-0.5); float cord=(1.-smoothstep(.006,.012+AA,crack))*smoothstep(.45,.7,fbm(p*0.2+2.,2));
  float bit=max(rpatch,cord*0.9); cc=mix(cc,vec3(0.25,0.24,0.23)*(0.88+0.2*vn(p*30.)),bit*0.85);
  float seam=(1.-smoothstep(0.,.02+AA,abs(fract(p.x*0.25+float(tint)*0.3)-.5)*4.-1.9))*0.0; cc*=1.-seam;
  cc*=1.-0.08*smoothstep(.5,.9,fbm(p*1.6+9.,3)); float dust=smoothstep(.55,.9,fbm(p*0.35+3.,3)); cc=mix(cc,sandCol(p),dust*0.35);
  c=cc; h=bit*0.4+vn(p*55.)*0.25; spec=bit*0.15;
}
`;
  var COMP_FS = HEAD + COMMON + MATS + `
const ivec2 D8[8]=ivec2[8](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1),ivec2(1,1),ivec2(-1,1),ivec2(1,-1),ivec2(-1,-1));
in vec2 vUv; out vec4 O;
uniform sampler2D uLow, uHigh, uFx, uLight, uDecal, uPolar;
uniform vec4 uCam; uniform vec2 uRes; uniform float uT;
uniform vec3 uSun, uSunC, uSkyC, uBnc; uniform float uCloud, uExpo, uFogDark, uNight;
uniform vec4 uEye; // x, y, z, radio de visi\xF3n
uniform int uNL; uniform vec4 uLP[16]; uniform vec4 uLC[16]; uniform vec4 uLD[16];
uniform int uQ;

// luz horneada al nivel de una superficie, sin mezclar celdas de otra altura: el filtrado bilineal y el
// peque\xF1o desenfoque cruzaban la frontera coche/suelo o copa/suelo y dejaban un contorno claro alrededor
vec2 litTap(vec2 p, float lvl, vec2 ts, float bs, inout float wsum){
  ivec2 cc=cellOf(p); Col q=col(cc); bool gp=q.hi>q.lo+0.01; float lb= gp ? (q.lo<0.05 ? 0. : q.lo) : q.top;
  vec2 t=clamp(p*8.*bs, vec2(cc)*bs+0.5, vec2(cc+1)*bs-0.5); vec4 L=texture(uLight,t/ts);
  if(abs(q.top-lvl)<0.3){ wsum+=1.; return L.rb; }
  if(gp && abs(lb-lvl)<0.3){ wsum+=1.; return L.ga; }
  return vec2(0.);
}
vec2 litAt(vec2 wp, float lvl, vec2 fb){
  vec2 ts=vec2(textureSize(uLight,0)); float bs=ts.x/uGS.x, w=0.; vec2 acc=vec2(0.);
  float w0=0.; vec2 c0=litTap(wp,lvl,ts,bs,w0); acc+=c0*2.; w+=w0*2.;
  float w1=0.; acc+=litTap(wp+vec2(.07,.02),lvl,ts,bs,w1); w+=w1;
  float w2=0.; acc+=litTap(wp+vec2(-.02,.07),lvl,ts,bs,w2); w+=w2;
  float w3=0.; acc+=litTap(wp-vec2(.07,.02),lvl,ts,bs,w3); w+=w3;
  float w4=0.; acc+=litTap(wp-vec2(-.02,.07),lvl,ts,bs,w4); w+=w4;
  return w>0. ? acc/w : fb;
}
float surfH(ivec2 c){ Col k=col(c); bool fg = k.hi>k.lo && k.lo<0.05; return fg ? 0. : (k.hi>k.lo ? k.lo : k.top); }
float roofH(ivec2 c, int bid){ vec4 m=texelFetch(uMat,c,0); int b=int(m.b*255.+.5); if(b!=bid) return 0.; return col(c).top; }
// bisel en los cantos superiores: normal inclinada cerca de los bordes con un vecino m\xE1s bajo
vec3 bevel(vec2 p, float h0, float hl, float hr, float hu, float hd){
  vec2 f=fract(p*8.)*0.125; vec3 n=vec3(0,0,1); float bw=0.045;
  if(hl<h0-0.25 && f.x<bw){ n.x-=1.-f.x/bw; } if(hr<h0-0.25 && 0.125-f.x<bw){ n.x+=1.-(0.125-f.x)/bw; }
  if(hu<h0-0.25 && f.y<bw){ n.y-=1.-f.y/bw; } if(hd<h0-0.25 && 0.125-f.y<bw){ n.y+=1.-(0.125-f.y)/bw; }
  return normalize(n);
}
float polar(int row, vec2 o, float R, vec2 p, float bias){
  vec2 d=p-o; float dist=length(d); if(dist>=R) return 0.;
  float a=atan(d.y,d.x); if(a<0.) a+=6.2831853;
  float fx=a/6.2831853*1024.-.5, f0=floor(fx), w=fx-f0, s=0., soft=max(0.12,dist*0.03);
  for(int k=-1;k<=2;k++){ int ix=int(mod(f0+float(k)+1024.,1024.)); vec4 t=texelFetch(uPolar,ivec2(ix,row),0); float od=(t.r+t.g/255.)*R;
    float wt= k==-1 ? (1.-w)*0.25 : k==0 ? (1.-w)*0.75+w*0.25 : k==1 ? w*0.75+(1.-w)*0.25 : w*0.25;
    s+=wt*clamp((od+bias-dist)/soft+0.5,0.,1.); }
  return s;
}
vec3 dynLights(vec3 P, vec3 n, vec3 alb){
  vec3 acc=vec3(0);
  for(int i=0;i<16;i++){ if(i>=uNL) break; vec4 lp=uLP[i]; vec3 d=lp.xyz-P; float dist=length(d); if(dist>lp.w) continue;
    vec3 l=d/max(dist,1e-3); float ndl=max(dot(n,l),0.); if(ndl<=0.) continue;
    float att=pow(clamp(1.-dist/lp.w,0.,1.),2.)/(1.+dist*dist*0.35);
    vec4 sd=uLD[i]; if(sd.w>0.){ float cs=dot(normalize(-d.xy),sd.xy); att*=smoothstep(sd.w,sd.z,cs); }
    float sh=polar(i+1,lp.xy,lp.w,P.xy,0.18);
    if(P.z>lp.z+0.3) sh*=0.;
    acc+=alb*uLC[i].rgb*uLC[i].a*att*ndl*sh;
  }
  return acc;
}
vec3 shade(vec3 alb, vec3 n, vec3 P, float sunV, float skyV, float cl, float spec){
  float ndl=max(dot(n,uSun),0.); float sv=sunV*(1.-cl);
  vec3 c=alb*(uSunC*ndl*sv + uSkyC*(0.18+0.82*skyV)*(0.55+0.45*n.z) + uBnc*(0.25+0.75*skyV)*0.6 + vec3(0.012,0.012,0.016));
  if(spec>0.){ vec3 hv=normalize(uSun+vec3(0,0,1)); c+=uSunC*pow(max(dot(n,hv),0.),80.)*spec*sv; }
  c+=dynLights(P,n,alb);
  return c;
}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
void main(){
  vec2 wp=uCam.xy+vUv*uCam.zw; float mpp=uCam.z/uRes.x;
  vec4 low=texture(uLow,vUv), high=texture(uHigh,vUv), fx=texture(uFx,vUv);
  bool inside=inW(wp);
  ivec2 c=cellOf(wp); Col k=col(c); vec4 mt=texelFetch(uMat,c,0);
  int gm=int(mt.r*255.+.5), gv=int(mt.g*255.+.5), bid=int(mt.b*255.+.5); float dust=mt.a;
  // celda ocupada por un objeto con dibujo propio: fuera de su silueta se ve el suelo, no un bloque
  bool propC=gv>=128; if(propC) gv-=128;
  AA=mpp;
  float outD = inside ? 0. : length(max(max(-wp, wp-uGS*.125),0.));
  if(!inside){ gm=0; bid=0; k.top=0.; k.lo=0.; k.hi=0.; k.sm=0; k.win=false; k.door=false; dust=0.; }
  vec4 bl= bid>0 ? texelFetch(uBld,ivec2(bid,0),0) : vec4(0);
  float roofA=bl.r; int rtype=int(bl.g*255.+.5), rtint=int(bl.b*255.+.5);
  vec4 Lb=vec4(1.);
  if(inside){ vec2 lu=wp/(uGS*.125), o=vec2(.07)/(uGS*.125); Lb=texture(uLight,lu)*0.36+(texture(uLight,lu+vec2(o.x,o.y*0.3))+texture(uLight,lu+vec2(-o.x*0.3,o.y))+texture(uLight,lu-vec2(o.x,o.y*0.3))+texture(uLight,lu-vec2(-o.x*0.3,o.y)))*0.16; }
  float cl= uCloud>0. ? smoothstep(.42,.78,fbm(wp*0.016+vec2(uT*0.011,uT*0.005),4))*uCloud*0.6 : 0.;
  bool hasGap=k.hi>k.lo+0.01, floorGap=hasGap && k.lo<0.05;
  bool structTop= k.top>0.3 && k.sm>=1 && k.sm<=6 && !k.door && !floorGap && !k.win && !propC;
  // ---- superficie inferior (suelo, coronaci\xF3n de muros, ventanas)
  vec3 albL; float hL, rough=0.9, specL=0.; float zL;
  ivec2 cl1=c+ivec2(-1,0), cr1=c+ivec2(1,0), cu1=c+ivec2(0,-1), cd1=c+ivec2(0,1);
  vec3 nMac=vec3(0,0,1);
  if(k.win){
    float hl=surfH(cl1), hr=surfH(cr1), hu=surfH(cu1), hd=surfH(cd1);
    bool horiz = (hl>2. || hr>2.) || (col(cl1).win || col(cr1).win);
    vec2 f=fract(wp*8.); bool wl=col(cl1).win, wr=col(cr1).win, wu=col(cu1).win, wd=col(cd1).win;
    float across = horiz ? f.y : f.x; float along0 = horiz ? (wl?1.:f.x) : (wu?1.:f.y); float along1 = horiz ? (wr?1.:1.-f.x) : (wd?1.:1.-f.y);
    float frame = step(min(along0,along1),0.22) + step(abs(across-0.5),0.5)*step(0.42,abs(across-0.5));
    vec3 glass=mix(vec3(0.09,0.14,0.16),vec3(0.42,0.55,0.62),0.35+0.5*fbm(wp*vec2(3.,0.5),3));
    if(!k.glass){ float sh=step(fbm(wp*36.,3),0.32+0.35*(1.-min(along0,along1))); glass=mix(vec3(0.035,0.035,0.04),vec3(0.55,0.68,0.72),sh*0.7); }
    albL=mix(glass,vec3(0.24,0.22,0.2),clamp(frame,0.,1.)); hL=frame*0.6; zL=k.top; specL= k.glass ? 0.9*(1.-clamp(frame,0.,1.)) : 0.;
    nMac=vec3(0,0,1);
  } else if(structTop){
    wallTop(wp,k.sm,gv,albL,hL); zL=k.top;
    nMac=bevel(wp,k.top,col(cl1).top,col(cr1).top,col(cu1).top,col(cd1).top);
    albL*=1.-0.35*(1.-nMac.z);
  } else {
    groundMat(wp,gm,gv,albL,hL,rough);
    if(dust>0.){ float dm=clamp(dust*1.6*smoothstep(.25,.75,fbm(wp*1.1,3)+dust*0.6),0.,1.); vec3 sc; float sh2; gSand(wp,sc,sh2); albL=mix(albL,sc,dm); hL=mix(hL,sh2,dm); }
    zL= floorGap ? 0. : (hasGap ? k.lo : k.top);
    if(propC) zL=0.;
    if(gm==5) zL=0.15;
  }
  // calcos del mundo (marcas viales, sangre, impactos, casquillos)
  if(inside){ vec4 dc=texture(uDecal,wp/(uGS*.125)); if(dc.a>0.003) { albL=mix(albL,unpm(dc),dc.a); hL*=1.-dc.a*0.7; } }
  albL=toLin(albL);
  vec2 gm2=vec2(dFdx(hL),dFdy(hL))/max(mpp,1e-5)*0.0035; vec3 nL=normalize(vec3(-gm2+nMac.xy*1.5,1.)*vec3(1,1,1));
  if(!structTop) nL=normalize(vec3(-gm2,1.));
  float lvl = (structTop || k.win) ? k.top : (hasGap ? (floorGap ? 0. : k.lo) : k.top);
  vec2 SL = inside ? litAt(wp, lvl, (structTop || k.win || !hasGap) ? Lb.rb : Lb.ga) : vec2(1.);
  float sunL=SL.x, skyL=SL.y;
  // el suelo bajo el borde de un objeto toma la luz de la celda libre m\xE1s cercana (si no, el contorno escalonado
  // de la celda brillar\xEDa como la parte de arriba del objeto); el propio objeto sigue con la luz de su altura
  vec2 SG=SL;
  if(propC && inside){
    bool found=false;
    for(int r=1;r<=3;r++){ if(found) break;
      for(int q=0;q<8;q++){ ivec2 cc=c+D8[q]*r; Col kk=col(cc); bool hg=kk.hi>kk.lo+0.01, fg=hg && kk.lo<0.05; if(!(fg || (!hg && kk.top<0.2))) continue;
        vec2 wq=(vec2(cc)+0.5)*0.125; vec4 Lq=texture(uLight,wq/(uGS*.125)); SG=litAt(wq,0.,fg ? Lq.ga : Lq.rb); found=true; break; } }
  }
  vec3 PL=vec3(wp,zL+0.02);
  vec3 colL=shade(albL,nL,PL,SG.x,SG.y,cl,specL);
  // ---- capa baja (objetos, personajes, part\xEDculas): iluminada con la luz de esa celda
  if(low.a>0.01){
    // la parte del dibujo de un objeto que sobresale de sus celdas se ilumina como el objeto (no como el suelo de
    // debajo, que est\xE1 a su sombra): as\xED el borde no sale en escalera
    vec2 SO=vec2(sunL,skyL);
    if(!propC && inside){ bool f2=false;
      for(int r=1;r<=2;r++){ if(f2) break;
        for(int q=0;q<8;q++){ ivec2 cc=c+D8[q]*r; vec4 mq=texelFetch(uMat,cc,0); if(int(mq.g*255.+.5)<128) continue; Col kk=col(cc); bool hg=kk.hi>kk.lo+0.01;
          vec2 wq=(vec2(cc)+0.5)*0.125; vec4 Lq=texture(uLight,wq/(uGS*.125)); SO=litAt(wq, hg ? kk.lo : kk.top, hg ? Lq.ga : Lq.rb); f2=true; break; } } }
    vec3 a=toLin(unpm(low)); vec3 Pp=vec3(wp, max(zL,0.6)); vec3 cs=shade(a,vec3(0.,0.,1.),Pp,SO.x,max(SO.y,0.12),cl,0.); colL=mix(colL,cs,low.a); }
  // ---- niebla de visi\xF3n (lo que el operador no puede ver queda oscuro y desaturado)
  float vis = polar(0,uEye.xy,uEye.w,wp,0.28);
  float lum=dot(colL,vec3(0.3,0.59,0.11));
  colL=mix(mix(vec3(lum),colL,0.3)*uFogDark*vec3(0.9,0.96,1.1),colL,vis);
  vec3 outc=colL;
  // ---- techo: donde el operador ve de verdad el interior (por una ventana o una puerta abierta), el techo se aparta;
  // lo que no est\xE1 en su l\xEDnea de vista sigue tapado. Las paredes de fachada no cuentan (sesgo negativo)
  if(roofA>0.003 && !(k.win||k.door) && !structTop){ float vin=polar(0,uEye.xy,uEye.w,wp,-0.3); roofA*=1.-smoothstep(0.2,0.75,vin); }
  // ---- techo
  if(roofA>0.003){
    vec3 ra; float rh, rs; roofMat(wp,rtype,rtint,ra,rh,rs);
    float hc=k.top; vec3 nr=bevel(wp,hc,roofH(cl1,bid),roofH(cr1,bid),roofH(cu1,bid),roofH(cd1,bid));
    vec2 g2=vec2(dFdx(rh),dFdy(rh))/max(mpp,1e-5)*0.003; nr=normalize(vec3(nr.xy*1.4-g2,1.));
    // ventanas y puertas de fachada marcadas en el borde del techo, para leerlas desde fuera
    { int ow=0; // 1 ventana con cristal, 2 puerta cerrada, 3 ventana sin cristal (rota), 4 puerta abierta
      for(int i=-2;i<=2;i++){ Col q1=col(c+ivec2(i,0)), q2=col(c+ivec2(0,i));
        if(q1.door||q2.door){ bool op = q1.door ? q1.hi>q1.lo+0.1 : q2.hi>q2.lo+0.1; ow = op ? 4 : 2; }
        else if(ow!=2 && ow!=4 && (q1.win||q2.win)){ bool gl = q1.win ? q1.glass : q2.glass; if(!gl) ow=3; else if(ow==0) ow=1; } }
      if(ow>0){ int ext=0; for(int i=0;i<4;i++){ ivec2 d=ivec2(i==0?5:i==1?-5:0, i==2?5:i==3?-5:0); if(int(texelFetch(uMat,c+d,0).b*255.+.5)!=bid) ext=1; }
        if(ext==1){ vec3 mk= ow==1 ? vec3(0.50,0.66,0.74) : ow==2 ? vec3(0.30,0.18,0.09) : ow==3 ? vec3(0.07,0.075,0.085) : vec3(0.03,0.025,0.02);
          // cristal roto: hueco oscuro con esquirlas claras; puerta abierta: hueco negro con el marco de madera
          if(ow==3){ float sh=step(0.72,fbm(wp*30.,2)); mk=mix(mk,vec3(0.62,0.74,0.8),sh*0.8); }
          float edge = (k.win||k.door) ? 1. : 0.7; ra=mix(ra,mk,0.88*edge); rh=0.; } } }
    ra*=1.-0.3*(1.-nr.z); ra=toLin(ra);
    vec3 cr=shade(ra,nr,vec3(wp,hc+0.02),Lb.r,Lb.b,cl,rs);
    cr=mix(cr*mix(uFogDark,1.,0.55),cr,max(vis,0.55));
    outc=mix(outc,cr,roofA);
  }
  // ---- capa alta (copas, toldos, cables, equipos de azotea)
  if(high.a>0.01){ vec3 a=toLin(unpm(high)); vec3 ch=shade(a,vec3(0,0,1),vec3(wp,5.5),1.,0.9,cl,0.); ch=mix(ch*mix(uFogDark,1.,0.6),ch,max(vis,0.6)); outc=mix(outc,ch,high.a); }
  // ---- emisivos (fogonazos, trazadoras, fuego, chispas)
  outc+=toLin(fx.rgb)*2.2;
  if(!inside) outc*=mix(1.,0.45,smoothstep(0.,30.,outD));
  outc*=uExpo;
  outc=clamp(outc,0.,64.);
  outc=aces(outc);
  O=vec4(pow(outc,vec3(1./2.2)),1.);
}`;
  var BRIGHT_FS = HEAD + `
in vec2 vUv; out vec4 O; uniform sampler2D uSrc; uniform float uTh;
void main(){ vec3 c=texture(uSrc,vUv).rgb; float l=max(c.r,max(c.g,c.b)); O=vec4(c*smoothstep(uTh,1.,l)*1.4,1.); }`;
  var POST_FS = HEAD + `
in vec2 vUv; out vec4 O;
uniform sampler2D uLit, uBloom; uniform vec4 uFX; uniform vec4 uFX2; uniform vec2 uRes; uniform float uT, uNight, uGrain;
void main(){
  vec2 uv=vUv, dc=uv-.5; float r2=dot(dc,dc);
  float ca=(uFX.x*0.5+uFX.y*0.8+uFX2.x)*0.006;
  vec3 c; c.r=texture(uLit,uv+dc*ca).r; c.g=texture(uLit,uv).g; c.b=texture(uLit,uv-dc*ca).b;
  if(uFX2.y>0.){ vec3 bl=(texture(uLit,uv+vec2(0.003,0.)).rgb+texture(uLit,uv-vec2(0.003,0.)).rgb+texture(uLit,uv+vec2(0.,0.004)).rgb+texture(uLit,uv-vec2(0.,0.004)).rgb)*.25; c=mix(c,bl,uFX2.y*smoothstep(0.02,0.25,r2)); }
  c+=texture(uBloom,uv).rgb*0.45;
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,1.06-uFX.z*0.85-uFX.x*0.2);
  vec3 sh= uNight>.5 ? vec3(0.88,0.96,1.14) : vec3(0.95,1.0,1.05); vec3 hl= uNight>.5 ? vec3(1.0,0.99,0.97) : vec3(1.05,1.0,0.93);
  c*=mix(sh,hl,smoothstep(.15,.8,l));
  c=mix(c,smoothstep(0.,1.,c),0.25);
  c*=clamp(1.-r2*(0.62+uFX.x*1.6+uFX.y*0.9),0.,1.);
  c=mix(c,c*vec3(1.35,0.62,0.58),uFX.w*clamp(r2*2.4,0.,1.));
  float g=fract(sin(dot(uv*uRes+fract(uT)*91.7,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*uGrain;
  O=vec4(c,1.);
}`;

  // js/render/renderer.js
  var PX = window.PIXI;
  var QUALITY = {
    baja: { rs: 0.7, max: 1366, bake: 0, bloom: 0.25, bs: 1 },
    media: { rs: 0.9, max: 1920, bake: 1, bloom: 0.25, bs: 1 },
    alta: { rs: 1, max: 2560, bake: 1, bloom: 0.5, bs: 2 },
    ultra: { rs: Math.min(1.5, window.devicePixelRatio || 1), max: 3200, bake: 2, bloom: 0.5, bs: 2 }
  };
  function quad(w, h, shader, uv) {
    const g = new PX.Geometry().addAttribute("aVertexPosition", [0, 0, w, 0, w, h, 0, h], 2).addAttribute("aUv", uv || [0, 0, 1, 0, 1, 1, 0, 1], 2).addIndex([0, 1, 2, 0, 2, 3]);
    const m = new PX.Mesh(g, shader);
    m.blendMode = PX.BLEND_MODES.NONE;
    return m;
  }
  var dataTex = (arr, w, h, linear = false) => PX.Texture.fromBuffer(arr, w, h, { format: PX.FORMATS.RGBA, type: PX.TYPES.UNSIGNED_BYTE, scaleMode: linear ? PX.SCALE_MODES.LINEAR : PX.SCALE_MODES.NEAREST, mipmap: PX.MIPMAP_MODES.OFF, alphaMode: PX.ALPHA_MODES.NPM });
  var rt = (w, h, linear = true) => PX.RenderTexture.create({ width: Math.max(1, w | 0), height: Math.max(1, h | 0), resolution: 1, scaleMode: linear ? PX.SCALE_MODES.LINEAR : PX.SCALE_MODES.NEAREST });
  var Renderer = class {
    constructor(game2, quality = "alta") {
      this.g = game2;
      const W = game2.world;
      this.app = new PX.Application({ width: innerWidth, height: innerHeight, antialias: false, autoDensity: true, resolution: 1, backgroundColor: 0, powerPreference: "high-performance", autoStart: false, hello: false });
      this.app.ticker.stop();
      this.R = this.app.renderer;
      this.view = this.app.view;
      document.getElementById("stage").appendChild(this.view);
      this.low = new PX.Container();
      this.high = new PX.Container();
      this.fx = new PX.Container();
      this.lowProps = new PX.Container();
      this.lowShadow = new PX.Container();
      this.lowActors = new PX.Container();
      this.lowPart = new PX.Container();
      this.lowTop = new PX.Container();
      this.lowActors.sortableChildren = true;
      this.low.addChild(this.lowProps, this.lowShadow, this.lowActors, this.lowPart, this.lowTop);
      this.highStatic = new PX.Container();
      this.highPart = new PX.Container();
      this.high.addChild(this.highStatic, this.highPart);
      this.fxPart = new PX.Container();
      this.tracers = new PX.Graphics();
      this.fx.addChild(this.tracers, this.fxPart);
      this.texHgt = dataTex(W.texHgt, W.gw, W.gh);
      this.texMat = dataTex(W.texMat, W.gw, W.gh);
      this.bldArr = new Uint8Array(256 * 4);
      this.texBld = dataTex(this.bldArr, 256, 1);
      this.bs = (QUALITY[quality] || QUALITY.alta).bs;
      this.rtLight = rt(W.gw * this.bs, W.gh * this.bs, true);
      this.decalPPM = Math.min(24, Math.floor(4096 / Math.max(W.wm, W.hm)));
      this.rtDecal = rt(W.wm * this.decalPPM, W.hm * this.decalPPM, true);
      this.polarRows = 17;
      this.rtPolar = rt(1024, this.polarRows, false);
      const common = { uHgt: this.texHgt, uGS: [W.gw, W.gh] };
      this.bakeShader = PX.Shader.from(BAKE_VS, BAKE_FS, Object.assign({ uSun: [0, 0, 1], uQ: 2 }, common));
      this.polarShader = PX.Shader.from(VS, POLAR_FS, Object.assign({ uOrg: new Float32Array(24 * 4), uRows: this.polarRows, uAng: 1024 }, common));
      this.polarMesh = quad(1024, this.polarRows, this.polarShader);
      this.compShader = PX.Shader.from(VS, COMP_FS, Object.assign({
        uMat: this.texMat,
        uBld: this.texBld,
        uLight: this.rtLight,
        uDecal: this.rtDecal,
        uPolar: this.rtPolar,
        uLow: PX.Texture.EMPTY,
        uHigh: PX.Texture.EMPTY,
        uFx: PX.Texture.EMPTY,
        uCam: [0, 0, 1, 1],
        uRes: [1, 1],
        uT: 0,
        uSun: [0, 0, 1],
        uSunC: [1, 1, 1],
        uSkyC: [0.3, 0.4, 0.6],
        uBnc: [0.3, 0.25, 0.2],
        uCloud: 0,
        uExpo: 1,
        uFogDark: 0.3,
        uNight: 0,
        uEye: [0, 0, 1.55, 60],
        uNL: 0,
        uLP: new Float32Array(64),
        uLC: new Float32Array(64),
        uLD: new Float32Array(64),
        uQ: 2
      }, common));
      this.brightShader = PX.Shader.from(VS, BRIGHT_FS, { uSrc: PX.Texture.EMPTY, uTh: 0.8 });
      this.postShader = PX.Shader.from(VS, POST_FS, { uLit: PX.Texture.EMPTY, uBloom: PX.Texture.EMPTY, uFX: [0, 0, 0, 0], uFX2: [0, 0, 0, 0], uRes: [1, 1], uT: 0, uNight: 0, uGrain: 0.03 });
      this.blur = new PX.BlurFilter(10, 4);
      this.blur.padding = 0;
      this.cam = { x: 50, y: 40, zoom: 1, shake: 0, kx: 0, ky: 0 };
      this.bldRoofHidden = [];
      this.frameMs = 16;
      this.adapt = 1;
      this.setQuality(quality);
      addEventListener("resize", () => this.resize());
    }
    setQuality(q) {
      this.q = QUALITY[q] || QUALITY.alta;
      this.qName = q;
      this.compShader.uniforms.uQ = this.q.bake;
      this.resize();
    }
    resize() {
      const sw = innerWidth, sh = innerHeight;
      this.R.resize(sw, sh);
      this.sw = sw;
      this.sh = sh;
      let rs = this.q.rs * this.adapt;
      if (sw * rs > this.q.max) rs = this.q.max / sw;
      this.rs = rs;
      const iw2 = Math.round(sw * rs), ih2 = Math.round(sh * rs);
      this.iw = iw2;
      this.ih = ih2;
      for (const k of ["rtLow", "rtHigh", "rtFx", "rtLit", "rtB1", "rtB2"]) if (this[k]) this[k].destroy(true);
      this.rtLow = rt(iw2, ih2);
      this.rtHigh = rt(iw2, ih2);
      this.rtFx = rt(iw2, ih2);
      this.rtLit = rt(iw2, ih2);
      const bw = Math.max(64, Math.round(iw2 * this.q.bloom)), bh = Math.max(64, Math.round(ih2 * this.q.bloom));
      this.rtB1 = rt(bw, bh);
      this.rtB2 = rt(bw, bh);
      this.compMesh = quad(iw2, ih2, this.compShader);
      this.brightMesh = quad(bw, bh, this.brightShader);
      this.postMesh = quad(sw, sh, this.postShader);
      this.bloomSprite = new PX.Sprite(this.rtB1);
      this.bloomSprite.filters = [this.blur];
      this.blur.resolution = 1;
      this.postStage = new PX.Container();
      this.postStage.addChild(this.postMesh);
    }
    // ------------------------------------------------ iluminación del escenario
    setEnvironment(env2) {
      this.env = env2;
      const u = this.compShader.uniforms;
      u.uSun = env2.sun;
      u.uSunC = env2.sunC;
      u.uSkyC = env2.sky;
      u.uBnc = env2.bounce;
      u.uCloud = env2.cloud;
      u.uExpo = env2.expo;
      u.uFogDark = env2.fog;
      u.uNight = env2.night ? 1 : 0;
      this.postShader.uniforms.uNight = env2.night ? 1 : 0;
      this.bakeShader.uniforms.uSun = env2.sun;
    }
    bakeRegion(x0, y0, x1, y1) {
      const W = this.g.world;
      x0 = clamp(Math.floor(x0 * 8), 0, W.gw);
      x1 = clamp(Math.ceil(x1 * 8), 0, W.gw);
      y0 = clamp(Math.floor(y0 * 8), 0, W.gh);
      y1 = clamp(Math.ceil(y1 * 8), 0, W.gh);
      if (x1 <= x0 || y1 <= y0) return;
      const bs = this.bs, m = quad((x1 - x0) * bs, (y1 - y0) * bs, this.bakeShader, [x0 / 8, y0 / 8, x1 / 8, y0 / 8, x1 / 8, y1 / 8, x0 / 8, y1 / 8]);
      m.position.set(x0 * bs, y0 * bs);
      this.R.render(m, { renderTexture: this.rtLight, clear: false });
      m.geometry.destroy();
      m.destroy();
    }
    bakeAll(q) {
      const W = this.g.world;
      this.bakeShader.uniforms.uQ = q ?? this.q.bake;
      const strips = 24 * this.bs;
      for (let s = 0; s < strips; s++) this.bakeRegion(0, W.hm * s / strips, W.wm, W.hm * (s + 1) / strips);
      this.bakeShader.uniforms.uQ = this.q.bake;
    }
    stampDecal(obj) {
      this.R.render(obj, { renderTexture: this.rtDecal, clear: false, transform: new PX.Matrix(this.decalPPM, 0, 0, this.decalPPM, 0, 0) });
    }
    // ------------------------------------------------ fotograma
    // sube solo los rectángulos cambiados (una puerta son ~3 KB, no los 13 MB de las dos texturas). Si la textura aún no
    // está en la GPU, o el navegador solo tiene WebGL 1, se sube entera
    upload(bt, data, rects) {
      const R2 = this.R, gl = R2.gl, W = this.g.world, T3 = bt._glTextures[R2.CONTEXT_UID];
      this.up = this.up || { bytes: 0, enteras: 0 };
      if (!T3 || T3.dirtyId !== bt.dirtyId || R2.context.webGLVersion !== 2 || rects.length > 64) {
        bt.update();
        this.up.enteras++;
        this.up.bytes += data.length;
        return;
      }
      R2.texture.bind(bt, 0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W.gw);
      for (const r of rects) {
        const x0 = clamp(Math.floor(r[0] * 8) - 1, 0, W.gw), y0 = clamp(Math.floor(r[1] * 8) - 1, 0, W.gh), x1 = clamp(Math.ceil(r[2] * 8) + 1, 0, W.gw), y1 = clamp(Math.ceil(r[3] * 8) + 1, 0, W.gh);
        if (x1 <= x0 || y1 <= y0) continue;
        gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0);
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0, y1 - y0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        this.up.bytes += (x1 - x0) * (y1 - y0) * 4;
      }
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    }
    // sprites fijos (objetos, copas, sombras): solo se dibujan los que tocan la pantalla. r: alcance del dibujo desde su centro
    addStatic(s, x, y, r) {
      (this.statics || (this.statics = [])).push({ s, x, y, r });
    }
    cull(x0, y0, x1, y1) {
      const c = this._cull;
      if (c && Math.abs(c[0] - x0) < 1 && Math.abs(c[1] - y0) < 1 && Math.abs(c[2] - x1) < 1 && Math.abs(c[3] - y1) < 1 && this._culN === (this.statics || []).length) return;
      this._cull = [x0, y0, x1, y1];
      this._culN = (this.statics || []).length;
      let n = 0;
      for (const q of this.statics || []) {
        const v = q.x + q.r > x0 - 1.5 && q.x - q.r < x1 + 1.5 && q.y + q.r > y0 - 1.5 && q.y - q.r < y1 + 1.5;
        q.s.renderable = v;
        if (v) n++;
      }
      this.nDrawn = n;
    }
    syncWorld() {
      const W = this.g.world;
      if (W.dirty) {
        this.upload(this.texHgt.baseTexture, W.texHgt, W.dirty);
        this.upload(this.texMat.baseTexture, W.texMat, W.dirty);
        W.dirty = null;
      }
      if (W.bakeDirty.length) {
        let n = 0;
        while (W.bakeDirty.length && n < 2) {
          const r = W.bakeDirty.shift();
          this.bakeRegion(r[0], r[1], r[2], r[3]);
          n++;
        }
      }
      const A = this.bldArr;
      for (let b = 1; b < W.bld.length && b < 256; b++) {
        const B = W.bld[b];
        A[b * 4] = Math.round(clamp(B.alpha, 0, 1) * 255);
        A[b * 4 + 1] = B.roof;
        A[b * 4 + 2] = B.tint;
        A[b * 4 + 3] = 255;
      }
      this.texBld.baseTexture.update();
    }
    pickLights(list, cx, cy, viewR) {
      const sel = [];
      for (const L of list) {
        if (L.off) continue;
        const d = Math.hypot(L.x - cx, L.y - cy);
        if (d > viewR + L.r) continue;
        L._s = (L.prio || 0) * 100 + L.int * L.r / (1 + d * 0.05);
        sel.push(L);
      }
      sel.sort((a, b) => b._s - a._s);
      return sel.slice(0, 16);
    }
    frame(st) {
      const g = this.g, R2 = this.R, cam = this.cam, t = st.time;
      const ppm = this.sw / 27 * cam.zoom, ppmA = ppm * this.rs;
      const vw = this.sw / ppm, vh = this.sh / ppm;
      const sx = cam.shake > 0 ? noise1(t * 37, 1) * cam.shake : 0, sy = cam.shake > 0 ? noise1(t * 41, 2) * cam.shake : 0;
      const x0 = cam.x - vw / 2 + sx + cam.kx, y0 = cam.y - vh / 2 + sy + cam.ky;
      this.view0 = { x0, y0, vw, vh, ppm };
      this.cull(x0, y0, x0 + vw, y0 + vh);
      for (const L of [this.low, this.high, this.fx]) {
        L.scale.set(ppmA);
        L.position.set(-x0 * ppmA, -y0 * ppmA);
      }
      this.syncWorld();
      R2.render(this.low, { renderTexture: this.rtLow, clear: true });
      R2.render(this.high, { renderTexture: this.rtHigh, clear: true });
      R2.render(this.fx, { renderTexture: this.rtFx, clear: true });
      const lights = this.pickLights(st.lights, cam.x, cam.y, Math.hypot(vw, vh) / 2 + 2);
      const u = this.compShader.uniforms, LP = u.uLP, LC = u.uLC, LD = u.uLD, org = this.polarShader.uniforms.uOrg;
      LP.fill(0);
      LC.fill(0);
      LD.fill(0);
      org.fill(0);
      const eye = st.eye;
      org[0] = eye.x;
      org[1] = eye.y;
      org[2] = eye.z;
      org[3] = eye.r;
      lights.forEach((L, i) => {
        const fl = L.fire ? 0.72 + 0.28 * noise1(t * 9 + i * 7, 3) * noise1(t * 3.1 + i, 4) * 1.4 : 1;
        LP.set([L.x, L.y, L.z, L.r], i * 4);
        LC.set([L.color[0], L.color[1], L.color[2], L.int * fl * (L.mul ?? 1)], i * 4);
        if (L.spot) LD.set([L.spot[0], L.spot[1], L.spot[2] ?? 0.95, L.spot[3] ?? 0.8], i * 4);
        org.set([L.x, L.y, L.z, L.r], (i + 1) * 4);
      });
      u.uNL = lights.length;
      R2.render(this.polarMesh, { renderTexture: this.rtPolar, clear: true });
      u.uLow = this.rtLow;
      u.uHigh = this.rtHigh;
      u.uFx = this.rtFx;
      u.uCam = [x0, y0, vw, vh];
      u.uRes = [this.iw, this.ih];
      u.uT = t;
      u.uEye = [eye.x, eye.y, eye.z, eye.r];
      R2.render(this.compMesh, { renderTexture: this.rtLit, clear: false });
      this.brightShader.uniforms.uSrc = this.rtLit;
      R2.render(this.brightMesh, { renderTexture: this.rtB1, clear: false });
      R2.render(this.bloomSprite, { renderTexture: this.rtB2, clear: true });
      const p = this.postShader.uniforms;
      p.uLit = this.rtLit;
      p.uBloom = this.rtB2;
      p.uRes = [this.sw, this.sh];
      p.uT = t;
      p.uFX = st.post.fx;
      p.uFX2 = st.post.fx2;
      p.uGrain = st.post.grain ?? 0.028;
      R2.render(this.postStage, { clear: true });
    }
    // conversiones pantalla ↔ mundo (píxeles CSS)
    toWorld(px, py) {
      const v = this.view0;
      if (!v) return [0, 0];
      return [v.x0 + px / v.ppm, v.y0 + py / v.ppm];
    }
    toScreen(wx, wy) {
      const v = this.view0;
      if (!v) return [0, 0];
      return [(wx - v.x0) * v.ppm, (wy - v.y0) * v.ppm];
    }
    adaptive(dtMs) {
      this.frameMs = lerp(this.frameMs, dtMs, 0.05);
      this._adT = (this._adT || 0) + dtMs;
      if (this._adT > 2500) {
        this._adT = 0;
        if (this.frameMs > 24 && this.adapt > 0.55) {
          this.adapt = Math.max(0.55, this.adapt - 0.12);
          this.resize();
        } else if (this.frameMs < 13 && this.adapt < 1) {
          this.adapt = Math.min(1, this.adapt + 0.08);
          this.resize();
        }
      }
    }
  };

  // js/render/paint.js
  var TPPM = 100;
  var hx = (c) => {
    const n = parseInt(c.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  var tone = (c, f, a = 1) => {
    const [r, g, b] = hx(c);
    const k = (v) => Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f)));
    return `rgba(${k(r)},${k(g)},${k(b)},${a})`;
  };
  var mixc = (c1, c2, t) => {
    const a = hx(c1), b = hx(c2);
    return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
  };
  function rr(x, cx, cy, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    x.beginPath();
    x.moveTo(cx - w / 2 + r, cy - h / 2);
    x.arcTo(cx + w / 2, cy - h / 2, cx + w / 2, cy + h / 2, r);
    x.arcTo(cx + w / 2, cy + h / 2, cx - w / 2, cy + h / 2, r);
    x.arcTo(cx - w / 2, cy + h / 2, cx - w / 2, cy - h / 2, r);
    x.arcTo(cx - w / 2, cy - h / 2, cx + w / 2, cy - h / 2, r);
    x.closePath();
  }
  function lg(x, x0, y0, x1, y1, stops) {
    const g = x.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(s[0], s[1]));
    return g;
  }
  function rg(x, cx, cy, r0, r1, stops) {
    const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    return g;
  }
  function box(x, cx, cy, w, h, r, col, o = {}) {
    rr(x, cx, cy, w, h, r);
    x.fillStyle = col;
    x.fill();
    x.save();
    rr(x, cx, cy, w, h, r);
    x.clip();
    x.fillStyle = lg(x, cx, cy - h / 2, cx, cy + h / 2, [[0, "rgba(255,255,255,0.10)"], [0.5, "rgba(255,255,255,0)"], [1, "rgba(0,0,0,0.16)"]]);
    x.fillRect(cx - w / 2, cy - h / 2, w, h);
    const e = o.edge ?? Math.min(w, h) * 0.12;
    x.lineWidth = e;
    x.strokeStyle = `rgba(0,0,0,${o.ao ?? 0.22})`;
    rr(x, cx, cy, w, h, r);
    x.stroke();
    x.restore();
    if (o.line !== 0) {
      x.lineWidth = o.line ?? 0.012;
      x.strokeStyle = `rgba(0,0,0,${o.la ?? 0.45})`;
      rr(x, cx, cy, w, h, r);
      x.stroke();
    }
  }
  function grit(x, w, h, rng2, n, a, col = "0,0,0", s = 0.012) {
    for (let i = 0; i < n; i++) {
      x.fillStyle = `rgba(${col},${a * rng2.next()})`;
      const r = s * (0.4 + rng2.next());
      x.fillRect(rng2.range(-w / 2, w / 2), rng2.range(-h / 2, h / 2), r, r);
    }
  }
  function blotch(x, w, h, rng2, n, col, a, rmax) {
    for (let i = 0; i < n; i++) {
      const cx = rng2.range(-w / 2, w / 2), cy = rng2.range(-h / 2, h / 2), r = rng2.range(rmax * 0.3, rmax);
      x.fillStyle = rg(x, cx, cy, 0, r, [[0, `rgba(${col},${a})`], [1, `rgba(${col},0)`]]);
      x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  }
  function clipBox(x, cx, cy, w, h, r, fn) {
    x.save();
    rr(x, cx, cy, w, h, r);
    x.clip();
    fn();
    x.restore();
  }
  function mk(wm, dm, pad = 0.12) {
    const w = Math.ceil((wm + pad * 2) * TPPM), h = Math.ceil((dm + pad * 2) * TPPM);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d");
    x.translate(w / 2, h / 2);
    x.scale(TPPM, TPPM);
    x.lineJoin = "round";
    x.lineCap = "round";
    return { c, x };
  }
  var CAR_COLS = ["#d9d6cf", "#8c2a22", "#2c3e57", "#b8b2a2", "#1d1f22", "#6f7a80", "#4a5a3e", "#9a8c68"];
  var FAB = ["#8a2b2b", "#2e4a6b", "#b48a3a", "#3f5e3a", "#6b3a5e", "#a85a2a"];
  function tires(x, w, d, f = 0.31, tw = 0.66, th = 0.24, rim = false) {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const cx = sx * w * f, cy = sy * (d / 2 - th * 0.35);
      box(x, cx, cy, tw, th, 0.06, rim ? "#3a3633" : "#151515", { edge: 0.03 });
      if (!rim) {
        x.strokeStyle = "rgba(255,255,255,0.06)";
        x.lineWidth = 0.02;
        for (let k = -3; k <= 3; k++) {
          x.beginPath();
          x.moveTo(cx + k * 0.08, cy - th / 2);
          x.lineTo(cx + k * 0.08, cy + th / 2);
          x.stroke();
        }
      }
    }
  }
  function glassPane(x, pts, broken, rng2) {
    x.beginPath();
    pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]));
    x.closePath();
    if (broken) {
      x.fillStyle = "#0c0c0d";
      x.fill();
      return;
    }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    x.fillStyle = lg(x, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), [[0, "#1a2a30"], [0.45, "#3f5862"], [0.55, "#6f8a94"], [1, "#14222a"]]);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,0.6)";
    x.lineWidth = 0.02;
    x.stroke();
  }
  function car(x, o, rng2) {
    const { w, d } = o, col = o.col, wreck = o.wreck;
    tires(x, w, d, 0.3, 0.68, 0.25, wreck);
    const body = wreck ? "#2b2826" : col;
    box(x, 0, 0, w, d - 0.08, 0.42, body, { edge: 0.12, ao: 0.32 });
    clipBox(x, 0, 0, w, d - 0.08, 0.42, () => {
      x.fillStyle = lg(x, 0, -d / 2, 0, d / 2, [[0, "rgba(0,0,0,0.25)"], [0.18, "rgba(255,255,255,0.08)"], [0.5, "rgba(255,255,255,0.16)"], [0.82, "rgba(255,255,255,0.05)"], [1, "rgba(0,0,0,0.3)"]]);
      x.fillRect(-w / 2, -d / 2, w, d);
      if (wreck) {
        blotch(x, w, d, rng2, 26, "120,60,30", 0.55, 0.5);
        blotch(x, w, d, rng2, 20, "10,10,10", 0.7, 0.6);
        grit(x, w, d, rng2, 900, 0.5, "0,0,0", 0.03);
      } else {
        blotch(x, w, d, rng2, 10, "170,140,100", 0.22, 0.6);
        grit(x, w, d, rng2, 500, 0.25, "120,100,70", 0.02);
      }
    });
    const hs = o.cab ?? 0.13;
    x.strokeStyle = "rgba(0,0,0,0.35)";
    x.lineWidth = 0.015;
    x.beginPath();
    x.moveTo(w * 0.47, -d * 0.36);
    x.lineTo(w * 0.47, d * 0.36);
    x.stroke();
    x.beginPath();
    x.moveTo(w * (hs + 0.03), -d * 0.38);
    x.quadraticCurveTo(w * 0.36, 0, w * (hs + 0.03), d * 0.38);
    x.stroke();
    if (o.hood) {
      box(x, w * 0.33, 0, w * 0.26, d * 0.78, 0.08, tone(col, 0.8), {});
    }
    if (!wreck) {
      x.fillStyle = "#e8e4d8";
      for (const sy of [-1, 1]) {
        rr(x, w * 0.485, sy * d * 0.33, 0.06, 0.26, 0.03);
        x.fill();
      }
      x.fillStyle = "#7a1612";
      for (const sy of [-1, 1]) {
        rr(x, -w * 0.49, sy * d * 0.34, 0.05, 0.24, 0.02);
        x.fill();
      }
    }
    const rb = o.roofBack ?? -0.24, rf = hs - 0.08, rw = d * 0.8;
    if (o.bed) {
      const bx0 = -w / 2 + 0.12, bx1 = rb * w - 0.05;
      box(x, (bx0 + bx1) / 2, 0, bx1 - bx0, d - 0.22, 0.05, tone(body, 0.7), { edge: 0.06 });
      clipBox(x, (bx0 + bx1) / 2, 0, bx1 - bx0 - 0.1, d - 0.32, 0.03, () => {
        x.fillStyle = wreck ? "#1a1817" : tone(body, 0.5);
        x.fillRect(bx0, -d / 2, bx1 - bx0, d);
        x.strokeStyle = "rgba(0,0,0,0.3)";
        for (let k = 0; k < 6; k++) {
          const yy = -d * 0.35 + k * d * 0.14;
          x.beginPath();
          x.moveTo(bx0, yy);
          x.lineTo(bx1, yy);
          x.stroke();
        }
      });
      if (o.mg) {
        x.fillStyle = "#26282a";
        rr(x, (bx0 + bx1) / 2, 0, 0.32, 0.32, 0.05);
        x.fill();
        x.fillStyle = "#17191b";
        rr(x, (bx0 + bx1) / 2 + 0.55, -0.05, 1.1, 0.08, 0.02);
        x.fill();
        rr(x, (bx0 + bx1) / 2 + 0.1, 0.12, 0.28, 0.16, 0.02);
        x.fill();
      }
      if (o.cargo) {
        box(x, (bx0 + bx1) / 2 - 0.2, -0.2, 0.6, 0.5, 0.03, "#7a6448", {});
        box(x, (bx0 + bx1) / 2 + 0.35, 0.25, 0.5, 0.45, 0.03, "#2e3a5a", {});
      }
    }
    glassPane(x, [[w * hs, -rw * 0.5], [w * (hs - 0.1), -rw * 0.47], [w * (hs - 0.1), rw * 0.47], [w * hs, rw * 0.5]].map((p) => [p[0], p[1]]), wreck, rng2);
    const rx0 = w * rb, rx1 = w * (hs - 0.1);
    box(x, (rx0 + rx1) / 2, 0, rx1 - rx0, rw * 0.92, 0.12, wreck ? "#232120" : tone(col, 1.06), { edge: 0.05, ao: 0.18 });
    if (!wreck) {
      x.fillStyle = "rgba(15,22,26,0.85)";
      for (const sy of [-1, 1]) {
        rr(x, (rx0 + rx1) / 2, sy * rw * 0.47, rx1 - rx0 - 0.1, 0.06, 0.02);
        x.fill();
      }
    }
    if (!o.bed) glassPane(x, [[rx0, -rw * 0.44], [rx0 - w * 0.07, -rw * 0.4], [rx0 - w * 0.07, rw * 0.4], [rx0, rw * 0.44]], wreck, rng2);
    if (o.rack) {
      x.strokeStyle = "#1a1a1a";
      x.lineWidth = 0.03;
      for (const sy of [-1, 1]) {
        x.beginPath();
        x.moveTo(rx0 + 0.1, sy * rw * 0.36);
        x.lineTo(rx1 - 0.1, sy * rw * 0.36);
        x.stroke();
      }
    }
    x.fillStyle = wreck ? "#1d1b1a" : tone(col, 0.7);
    for (const sy of [-1, 1]) {
      rr(x, w * (hs - 0.04), sy * (d / 2 + 0.04), 0.1, 0.1, 0.03);
      x.fill();
    }
    if (o.crashed) {
      x.fillStyle = "rgba(30,25,20,0.5)";
      x.beginPath();
      x.ellipse(w * 0.45, -d * 0.2, 0.45, 0.35, 0.4, 0, 6.3);
      x.fill();
      x.strokeStyle = "rgba(0,0,0,0.5)";
      x.lineWidth = 0.02;
      for (let k = 0; k < 5; k++) {
        x.beginPath();
        x.moveTo(w * 0.4, -d * 0.2);
        x.lineTo(w * 0.4 + rng2.range(-0.5, 0.2), -d * 0.2 + rng2.range(-0.5, 0.5));
        x.stroke();
      }
    }
  }
  function bus(x, o, rng2) {
    const { w, d } = o;
    tires(x, w, d, 0.36, 1, 0.3, true);
    box(x, 0, 0, w, d - 0.05, 0.25, "#3b3733", { edge: 0.15, ao: 0.35 });
    clipBox(x, 0, 0, w, d, 0.25, () => {
      blotch(x, w, d, rng2, 50, "140,70,35", 0.5, 0.9);
      blotch(x, w, d, rng2, 40, "8,8,8", 0.7, 1);
      grit(x, w, d, rng2, 2500, 0.5, "0,0,0", 0.04);
      x.strokeStyle = "rgba(0,0,0,0.5)";
      x.lineWidth = 0.03;
      for (let k = -5; k <= 5; k++) {
        x.beginPath();
        x.moveTo(k * 0.95, -d / 2);
        x.lineTo(k * 0.95, d / 2);
        x.stroke();
      }
      for (let k = -4; k <= 4; k += 2) {
        x.fillStyle = "rgba(10,10,10,0.85)";
        rr(x, k * 1.1, 0, 0.7, 0.7, 0.05);
        x.fill();
      }
    });
    x.fillStyle = "#0b0b0b";
    rr(x, w / 2 - 0.15, 0, 0.18, d * 0.8, 0.04);
    x.fill();
  }
  function bike(x, o, rng2) {
    const col = rng2.pick(["#8a1a1a", "#1f1f1f", "#2a4a7a"]);
    x.fillStyle = "#111";
    rr(x, 0.72, 0, 0.5, 0.12, 0.05);
    x.fill();
    rr(x, -0.72, 0, 0.5, 0.14, 0.05);
    x.fill();
    box(x, 0.05, 0, 1.05, 0.32, 0.12, col, {});
    box(x, -0.32, 0, 0.6, 0.26, 0.1, "#1a1a1a", {});
    x.strokeStyle = "#2a2a2a";
    x.lineWidth = 0.04;
    x.beginPath();
    x.moveTo(0.55, -0.36);
    x.lineTo(0.55, 0.36);
    x.stroke();
  }
  var CONT = ["#7e3426", "#2c5878", "#3e6648", "#a89270"];
  function container(x, o, rng2) {
    const { w, d } = o, col = CONT[o.col % 4];
    box(x, 0, 0, w, d, 0.03, col, { edge: 0.07, ao: 0.3 });
    clipBox(x, 0, 0, w, d, 0.03, () => {
      for (let px = -w / 2 + 0.15; px < w / 2 - 0.1; px += 0.28) {
        x.fillStyle = "rgba(255,255,255,0.08)";
        x.fillRect(px, -d / 2, 0.1, d);
        x.fillStyle = "rgba(0,0,0,0.14)";
        x.fillRect(px + 0.14, -d / 2, 0.08, d);
      }
      blotch(x, w, d, rng2, 18, "110,55,25", 0.45, 0.5);
      for (let k = 0; k < 14; k++) {
        const xx = rng2.range(-w / 2, w / 2);
        x.fillStyle = lg(x, xx, -d / 2, xx, d / 2, [[0, "rgba(90,40,15,0.5)"], [0.4, "rgba(90,40,15,0)"]]);
        x.fillRect(xx, -d / 2, rng2.range(0.03, 0.12), d);
      }
      blotch(x, w, d, rng2, 6, "200,180,140", 0.25, 1.2);
      grit(x, w, d, rng2, 900, 0.3, "0,0,0", 0.025);
    });
    x.fillStyle = tone(col, 0.6);
    x.fillRect(-w / 2, -d / 2, w, 0.07);
    x.fillRect(-w / 2, d / 2 - 0.07, w, 0.07);
    x.fillStyle = "#2a2826";
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) x.fillRect(sx * (w / 2 - 0.09) - 0.09, sy * (d / 2 - 0.09) - 0.09, 0.18, 0.18);
    if (o.stacked) {
      x.fillStyle = "rgba(0,0,0,0.25)";
      x.fillRect(-w / 2, -0.02, w, 0.04);
    }
  }
  function concrete(x, w, d, rng2, col = "#b2aea4") {
    box(x, 0, 0, w, d, 0.04, col, { edge: d * 0.25, ao: 0.28 });
    clipBox(x, 0, 0, w, d, 0.04, () => {
      blotch(x, w, d, rng2, 10, "90,85,75", 0.25, 0.4);
      grit(x, w, d, rng2, Math.round(w * d * 900), 0.35, "0,0,0", 0.015);
      grit(x, w, d, rng2, Math.round(w * d * 300), 0.3, "255,255,255", 0.012);
    });
  }
  function jersey(x, o, rng2) {
    const { w, d } = o;
    concrete(x, w, d, rng2);
    x.fillStyle = "rgba(255,255,255,0.18)";
    x.fillRect(-w / 2 + 0.05, -0.08, w - 0.1, 0.16);
    x.fillStyle = "rgba(0,0,0,0.35)";
    for (const sx of [-0.8, 0.8]) {
      x.beginPath();
      x.arc(sx, 0, 0.05, 0, 6.3);
      x.fill();
    }
  }
  function twall(x, o, rng2) {
    const { w, d } = o;
    concrete(x, w, d, rng2, "#a9a59a");
    x.strokeStyle = "#3a3a3a";
    x.lineWidth = 0.03;
    x.beginPath();
    x.arc(0, 0, 0.08, 0, 6.3);
    x.stroke();
    x.fillStyle = "rgba(60,60,60,0.6)";
    x.font = "0.16px monospace";
    x.fillText("T" + (o.v % 90 + 10), -0.6, 0.06);
  }
  function sandbags(x, o, rng2) {
    const { w, d } = o;
    const rows = 2, bw = 0.52, bh = d / rows;
    for (let r = 0; r < rows; r++) for (let k = -1; k * bw < w / 2 + bw; k++) {
      const cx = -w / 2 + k * bw + r % 2 * bw * 0.5 + bw / 2, cy = -d / 2 + bh * (r + 0.5);
      if (cx < -w / 2 - 0.1 || cx > w / 2 + 0.1) continue;
      const col = mixc("#a8946e", "#7d7a58", rng2.next() * 0.6);
      x.save();
      x.translate(cx, cy);
      x.rotate(rng2.range(-0.06, 0.06));
      box(x, 0, 0, bw * 0.98, bh * 0.95, 0.09, col, { edge: 0.05, ao: 0.3 });
      x.strokeStyle = "rgba(0,0,0,0.3)";
      x.lineWidth = 0.01;
      x.beginPath();
      x.moveTo(bw * 0.38, -bh * 0.4);
      x.lineTo(bw * 0.38, bh * 0.4);
      x.stroke();
      grit(x, bw, bh, rng2, 60, 0.25, "0,0,0", 0.015);
      x.restore();
    }
  }
  function hesco(x, o, rng2) {
    const { w, d } = o;
    x.fillStyle = "#b8a27c";
    x.fillRect(-w / 2, -d / 2, w, d);
    blotch(x, w, d, rng2, 14, "150,125,90", 0.45, 0.25);
    blotch(x, w, d, rng2, 8, "220,200,160", 0.3, 0.25);
    grit(x, w, d, rng2, 600, 0.4, "60,50,35", 0.02);
    x.strokeStyle = "rgba(80,80,72,0.9)";
    x.lineWidth = 0.012;
    for (let k = -w / 2; k <= w / 2 + 0.01; k += 0.075) {
      x.beginPath();
      x.moveTo(k, -d / 2);
      x.lineTo(k, d / 2);
      x.stroke();
      x.beginPath();
      x.moveTo(-w / 2, k);
      x.lineTo(w / 2, k);
      x.stroke();
    }
    x.lineWidth = 0.05;
    x.strokeStyle = "rgba(110,105,85,1)";
    x.strokeRect(-w / 2 + 0.025, -d / 2 + 0.025, w - 0.05, d - 0.05);
  }
  function barrel(x, o, rng2) {
    const r = 0.29, col = o.fire ? "#2a2420" : rng2.pick(["#2c4f7a", "#7a2e22", "#4a5a3a", "#6a6a66", "#8a6a20"]);
    x.fillStyle = rg(x, -0.05, -0.05, 0, r, [[0, tone(col, 1.15)], [0.8, col], [1, tone(col, 0.55)]]);
    x.beginPath();
    x.arc(0, 0, r, 0, 6.3);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,0.45)";
    x.lineWidth = 0.02;
    for (const rr2 of [r * 0.93, r * 0.62]) {
      x.beginPath();
      x.arc(0, 0, rr2, 0, 6.3);
      x.stroke();
    }
    if (o.fire) {
      x.fillStyle = rg(x, 0, 0, 0, r * 0.85, [[0, "#120c08"], [1, "#2a1e16"]]);
      x.beginPath();
      x.arc(0, 0, r * 0.85, 0, 6.3);
      x.fill();
    } else {
      x.fillStyle = "rgba(0,0,0,0.5)";
      x.beginPath();
      x.arc(r * 0.45, 0, 0.04, 0, 6.3);
      x.fill();
      x.beginPath();
      x.arc(-r * 0.5, r * 0.2, 0.025, 0, 6.3);
      x.fill();
      blotch(x, r * 2, r * 2, rng2, 5, "110,60,25", 0.4, 0.12);
    }
  }
  function planksTop(x, w, d, rng2, col = "#9a7448", n = 4) {
    const pw = d / n;
    for (let k = 0; k < n; k++) {
      const cy = -d / 2 + pw * (k + 0.5), c = mixc(col, "#6a4a2a", rng2.next() * 0.5);
      box(x, 0, cy, w, pw * 0.92, 0.01, c, { edge: 0.02, ao: 0.25, la: 0.6 });
      x.strokeStyle = "rgba(40,25,10,0.25)";
      x.lineWidth = 6e-3;
      for (let g = 0; g < 4; g++) {
        const yy = cy + rng2.range(-pw * 0.35, pw * 0.35);
        x.beginPath();
        x.moveTo(-w / 2, yy);
        x.bezierCurveTo(-w / 6, yy + rng2.range(-0.02, 0.02), w / 6, yy + rng2.range(-0.02, 0.02), w / 2, yy);
        x.stroke();
      }
      x.fillStyle = "rgba(30,30,30,0.7)";
      for (const sx of [-w / 2 + 0.05, w / 2 - 0.05]) {
        x.beginPath();
        x.arc(sx, cy, 8e-3, 0, 6.3);
        x.fill();
      }
    }
  }
  function crate(x, o, rng2) {
    const { w, d } = o;
    planksTop(x, w, d, rng2, o.ammo ? "#4f5a36" : "#a07a4c", o.ammo ? 2 : 4);
    x.strokeStyle = o.ammo ? "#3a4228" : "#7a5632";
    x.lineWidth = 0.06;
    x.strokeRect(-w / 2 + 0.03, -d / 2 + 0.03, w - 0.06, d - 0.06);
    if (o.ammo) {
      x.fillStyle = "rgba(230,200,80,0.85)";
      x.font = "bold 0.08px monospace";
      x.fillText("7.62\xD739  " + (o.v % 9 + 1) + "40", -w * 0.35, 0.03);
      x.strokeStyle = "#2a2a1a";
      x.lineWidth = 0.02;
      for (const sx of [-1, 1]) {
        x.beginPath();
        x.arc(sx * w * 0.42, 0, 0.05, -1.4, 1.4);
        x.stroke();
      }
    } else {
      x.fillStyle = "rgba(40,30,20,0.6)";
      x.font = "0.07px monospace";
      x.fillText("FRAGILE \u27C2", -w * 0.25, d * 0.1);
    }
  }
  function pallet(x, o, rng2) {
    const { w, d } = o;
    for (let k = 0; k < 7; k++) {
      const cy = -d / 2 + d * (k + 0.5) / 7;
      box(x, 0, cy, w, d / 11, 5e-3, mixc("#a88a60", "#7a6040", rng2.next() * 0.5), { edge: 0.01, ao: 0.3 });
    }
    x.fillStyle = "#7a6040";
    for (const sx of [-w / 2 + 0.05, 0, w / 2 - 0.05]) x.fillRect(sx - 0.04, -d / 2, 0.08, d * 0.04);
  }
  function boxes(x, o, rng2) {
    const { w, d } = o;
    pallet(x, o, rng2);
    const nx = 2, ny = 2;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const bw = w / nx * 0.94, bh = d / ny * 0.94, cx = -w / 2 + (i + 0.5) * w / nx + rng2.range(-0.02, 0.02), cy = -d / 2 + (j + 0.5) * d / ny + rng2.range(-0.02, 0.02);
      box(x, cx, cy, bw, bh, 0.01, mixc("#b8945e", "#a07a48", rng2.next()), { edge: 0.02 });
      x.fillStyle = "rgba(210,190,150,0.8)";
      x.fillRect(cx - bw / 2, cy - 0.03, bw, 0.06);
    }
    x.fillStyle = "rgba(255,255,255,0.08)";
    x.fillRect(-w / 2, -d / 2, w, d);
  }
  function tires2(x, o, rng2) {
    const r = 0.36;
    x.fillStyle = "#141414";
    x.beginPath();
    x.arc(0, 0, r, 0, 6.3);
    x.fill();
    x.strokeStyle = "rgba(255,255,255,0.07)";
    x.lineWidth = 0.012;
    for (let a = 0; a < 6.28; a += 0.13) {
      x.beginPath();
      x.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
      x.lineTo(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97);
      x.stroke();
    }
    x.fillStyle = "#2a2826";
    x.beginPath();
    x.arc(0, 0, r * 0.6, 0, 6.3);
    x.fill();
    x.fillStyle = "#080808";
    x.beginPath();
    x.arc(0, 0, r * 0.42, 0, 6.3);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,0.6)";
    x.lineWidth = 0.02;
    x.beginPath();
    x.arc(0, 0, r * 0.8, 0, 6.3);
    x.stroke();
  }
  function gascyl(x, o, rng2) {
    const col = rng2.pick(["#2e5aa0", "#c8641e", "#8a8a8a"]);
    const r = 0.16;
    x.fillStyle = rg(x, -0.04, -0.04, 0, r, [[0, tone(col, 1.2)], [1, tone(col, 0.6)]]);
    x.beginPath();
    x.arc(0, 0, r, 0, 6.3);
    x.fill();
    x.fillStyle = "#9a9a92";
    x.beginPath();
    x.arc(0, 0, 0.05, 0, 6.3);
    x.fill();
    x.fillStyle = "#222";
    x.fillRect(-0.015, -0.08, 0.03, 0.06);
  }
  function generator(x, o, rng2) {
    const { w, d } = o;
    box(x, 0, 0, w, d, 0.05, "#c79a2a", { edge: 0.06 });
    x.strokeStyle = "#2a2a2a";
    x.lineWidth = 0.04;
    x.strokeRect(-w / 2 + 0.02, -d / 2 + 0.02, w - 0.04, d - 0.04);
    for (let k = 0; k < 9; k++) {
      x.fillStyle = "rgba(0,0,0,0.45)";
      x.fillRect(-w * 0.35 + k * 0.07, -d * 0.3, 0.035, d * 0.6);
    }
    x.fillStyle = "#333";
    x.beginPath();
    x.arc(w * 0.32, -d * 0.2, 0.06, 0, 6.3);
    x.fill();
    x.fillStyle = "#1a1a1a";
    rr(x, w * 0.3, d * 0.2, 0.18, 0.12, 0.02);
    x.fill();
    blotch(x, w, d, rng2, 4, "30,25,20", 0.4, 0.3);
  }
  function acUnit(x, o, rng2) {
    const { w, d } = o;
    box(x, 0, 0, w, d, 0.03, "#d4d2cb", { edge: 0.03 });
    x.fillStyle = "#1e1e1e";
    x.beginPath();
    x.arc(-w * 0.12, 0, d * 0.38, 0, 6.3);
    x.fill();
    x.strokeStyle = "#6a6a66";
    x.lineWidth = 8e-3;
    for (let k = 1; k < 5; k++) {
      x.beginPath();
      x.arc(-w * 0.12, 0, d * 0.38 * k / 5, 0, 6.3);
      x.stroke();
    }
    for (let k = 0; k < 8; k++) {
      x.fillStyle = "rgba(0,0,0,0.3)";
      x.fillRect(w * 0.15 + k * 0.03, -d * 0.35, 0.012, d * 0.7);
    }
    blotch(x, w, d, rng2, 3, "120,90,50", 0.3, 0.2);
  }
  function waterTank(x, o, rng2) {
    const r = 0.55, col = rng2.pick(["#1a1a1c", "#2b4b6b", "#d0c8b0"]);
    x.fillStyle = rg(x, -0.12, -0.12, 0, r, [[0, tone(col, 1.4)], [0.7, col], [1, tone(col, 0.6)]]);
    x.beginPath();
    x.arc(0, 0, r, 0, 6.3);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,0.35)";
    x.lineWidth = 0.015;
    for (const k of [0.92, 0.75, 0.55]) {
      x.beginPath();
      x.arc(0, 0, r * k, 0, 6.3);
      x.stroke();
    }
    x.fillStyle = tone(col, 0.7);
    x.beginPath();
    x.arc(0, 0, 0.17, 0, 6.3);
    x.fill();
    blotch(x, 1.1, 1.1, rng2, 4, "190,170,130", 0.35, 0.3);
  }
  function dish(x, o, rng2) {
    x.fillStyle = rg(x, -0.1, -0.1, 0, 0.4, [[0, "#f2f0ea"], [1, "#a9a7a0"]]);
    x.beginPath();
    x.ellipse(0, 0, 0.4, 0.36, 0, 0, 6.3);
    x.fill();
    x.strokeStyle = "#555";
    x.lineWidth = 0.02;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(0.35, 0);
    x.stroke();
    x.fillStyle = "#333";
    x.fillRect(0.32, -0.04, 0.08, 0.08);
  }
  function fuelTank(x, o, rng2) {
    const r = o.w / 2 - 0.02;
    x.fillStyle = rg(x, -r * 0.35, -r * 0.35, r * 0.1, r * 1.05, [[0, "#d9d6cc"], [0.6, "#b9b5aa"], [1, "#7a766c"]]);
    x.beginPath();
    x.arc(0, 0, r, 0, 6.3);
    x.fill();
    x.strokeStyle = "rgba(40,36,30,0.35)";
    x.lineWidth = 0.02;
    for (const k of [0.82, 0.62, 0.42, 0.2]) {
      x.beginPath();
      x.arc(0, 0, r * k, 0, 6.3);
      x.stroke();
    }
    for (let a = 0; a < 6.28; a += 0.5) {
      x.beginPath();
      x.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
      x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      x.stroke();
    }
    x.fillStyle = "#6e6a60";
    x.beginPath();
    x.arc(r * 0.3, -r * 0.25, 0.32, 0, 6.3);
    x.fill();
    x.fillStyle = "#4a4740";
    x.beginPath();
    x.arc(r * 0.3, -r * 0.25, 0.22, 0, 6.3);
    x.fill();
    x.fillStyle = "#5a5850";
    x.beginPath();
    x.arc(0, 0, 0.18, 0, 6.3);
    x.fill();
    x.strokeStyle = "#3a3832";
    x.lineWidth = 0.05;
    x.beginPath();
    x.arc(0, 0, r - 0.05, 2.2, 3);
    x.stroke();
    x.lineWidth = 0.04;
    x.beginPath();
    x.moveTo(Math.cos(2.6) * r, Math.sin(2.6) * r);
    x.lineTo(Math.cos(2.6) * (r + 0.1), Math.sin(2.6) * (r + 0.1));
    x.stroke();
    blotch(x, o.w, o.w, rng2, 9, "120,64,30", 0.45, r * 0.35);
    blotch(x, o.w, o.w, rng2, 5, "40,36,30", 0.25, r * 0.3);
    x.fillStyle = "rgba(30,26,20,0.75)";
    x.font = "bold 0.55px sans-serif";
    x.textAlign = "center";
    x.fillText("DI\xC9SEL", 0, r * 0.62);
  }
  function haybale(x, o, rng2) {
    box(x, 0, 0, o.w, o.d, 0.12, "#c8aa62", { edge: 0.05 });
    x.strokeStyle = "rgba(90,70,30,0.5)";
    x.lineWidth = 0.012;
    for (let k = 0; k < 40; k++) {
      const px = rng2.range(-o.w / 2, o.w / 2), py = rng2.range(-o.d / 2, o.d / 2);
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + rng2.range(-0.15, 0.15), py + rng2.range(-0.05, 0.05));
      x.stroke();
    }
    x.strokeStyle = "#6a4a2a";
    x.lineWidth = 0.02;
    for (const t of [-0.3, 0.3]) {
      x.beginPath();
      x.moveTo(t * o.w, -o.d / 2);
      x.lineTo(t * o.w, o.d / 2);
      x.stroke();
    }
  }
  function rocks(x, o, rng2) {
    for (let k = 0; k < 7; k++) {
      const px = rng2.range(-o.w * 0.35, o.w * 0.35), py = rng2.range(-o.d * 0.35, o.d * 0.35), r = rng2.range(0.12, 0.38);
      x.fillStyle = rg(x, px - r * 0.3, py - r * 0.3, 0, r, [[0, "#b4a890"], [0.7, "#8a7e68"], [1, "#5e5444"]]);
      x.beginPath();
      for (let a = 0; a <= 6.3; a += 0.8) {
        const rr2 = r * rng2.range(0.75, 1.1);
        a ? x.lineTo(px + Math.cos(a) * rr2, py + Math.sin(a) * rr2) : x.moveTo(px + rr2, py);
      }
      x.closePath();
      x.fill();
    }
  }
  function palmCanopy(x, o, rng2) {
    const R2 = 3.1 * (o.scale || 1), n = 17;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + rng2.range(-0.15, 0.15), L = R2 * rng2.range(0.78, 1), dry = i % 5 === 0;
      const cx = Math.cos(a), cy = Math.sin(a), sag = rng2.range(-0.25, 0.25);
      const spine = (t) => [cx * L * t - cy * sag * Math.sin(t * 3.1) * 0.6, cy * L * t + cx * sag * Math.sin(t * 3.1) * 0.6];
      for (let t = 0.12; t < 1; t += 0.035) {
        const [px, py] = spine(t), wl = 0.62 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (dry ? 0.8 : 1);
        const col = dry ? mixc("#7a6640", "#544630", rng2.next()) : mixc("#4e5e30", "#2f3e24", rng2.next() * 0.9);
        x.strokeStyle = col;
        x.lineWidth = 0.035;
        for (const s of [-1, 1]) {
          const ex = px + (-cy * s * 0.9 + cx * 0.45) * wl, ey = py + (cx * s * 0.9 + cy * 0.45) * wl;
          x.beginPath();
          x.moveTo(px, py);
          x.quadraticCurveTo(px + -cy * s * wl * 0.5, py + cx * s * wl * 0.5, ex, ey);
          x.stroke();
        }
      }
      x.strokeStyle = dry ? "#5e4c2e" : "#3a4624";
      x.lineWidth = 0.05;
      x.beginPath();
      for (let t = 0; t <= 1; t += 0.1) {
        const [px, py] = spine(t);
        t ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.stroke();
    }
    x.fillStyle = rg(x, 0, 0, 0, 0.45, [[0, "#5a4a32"], [1, "rgba(70,58,40,0)"]]);
    x.beginPath();
    x.arc(0, 0, 0.45, 0, 6.3);
    x.fill();
  }
  function leafCloud(x, R2, rng2, cols, n, sz) {
    for (let i = 0; i < n; i++) {
      const a = rng2.next() * 6.283, r = Math.sqrt(rng2.next()) * R2;
      const cx = Math.cos(a) * r, cy = Math.sin(a) * r, s = sz * rng2.range(0.6, 1.2);
      x.fillStyle = rng2.pick(cols);
      x.beginPath();
      x.ellipse(cx, cy, s, s * 0.6, rng2.next() * 3, 0, 6.3);
      x.fill();
    }
  }
  function oliveCanopy(x, o, rng2) {
    const R2 = 2.4 * (o.scale || 1), Lx = -0.83, Ly = 0.29;
    x.strokeStyle = "#3e3226";
    x.lineCap = "round";
    for (let k = 0; k < 7; k++) {
      const a = rng2.next() * 6.28, l = R2 * rng2.range(0.55, 0.9);
      x.lineWidth = rng2.range(0.05, 0.11);
      x.beginPath();
      x.moveTo(0, 0);
      x.quadraticCurveTo(Math.cos(a + 0.5) * l * 0.5, Math.sin(a + 0.5) * l * 0.5, Math.cos(a) * l, Math.sin(a) * l);
      x.stroke();
    }
    const lumps = [];
    const nl = 11;
    for (let i = 0; i < nl; i++) {
      const a = rng2.next() * 6.283, r = Math.sqrt(rng2.next()) * R2 * 0.62;
      lumps.push([Math.cos(a) * r, Math.sin(a) * r, R2 * rng2.range(0.32, 0.48)]);
    }
    lumps.sort((p, q) => p[0] * Lx + p[1] * Ly - (q[0] * Lx + q[1] * Ly));
    const shade3 = ["#2f3826", "#353f2b", "#2a3222"], mid = ["#4d5940", "#55604a", "#47523a", "#5c654c"], lit = ["#77806a", "#848b74", "#6e7860", "#929883"], silver = ["#a3a99a", "#b1b5a6"];
    for (const [cx, cy, r] of lumps) {
      for (let i = 0; i < 260; i++) {
        const a = rng2.next() * 6.283, d = Math.sqrt(rng2.next()) * r;
        const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
        const dl = ((px - cx) * Lx + (py - cy) * Ly) / r;
        const edge = d / r;
        const t = dl * 0.75 + rng2.range(-0.35, 0.35);
        let col = t > 0.35 ? rng2.pick(lit) : t > -0.25 ? rng2.pick(mid) : rng2.pick(shade3);
        if (rng2.next() < 0.05 && t > 0) col = rng2.pick(silver);
        if (edge < 0.25 && rng2.next() < 0.3) continue;
        const s = 0.075 * rng2.range(0.7, 1.25), ang = Math.atan2(py - cy, px - cx) + rng2.range(-0.9, 0.9);
        x.fillStyle = col;
        x.beginPath();
        x.ellipse(px, py, s, s * 0.32, ang, 0, 6.3);
        x.fill();
      }
    }
    for (let i = 0; i < 220; i++) {
      const a = rng2.next() * 6.283, d = R2 * rng2.range(0.82, 1);
      const px = Math.cos(a) * d, py = Math.sin(a) * d;
      const t = Math.cos(a) * Lx + Math.sin(a) * Ly;
      x.fillStyle = t > 0.2 ? rng2.pick(lit) : rng2.pick(mid);
      x.beginPath();
      x.ellipse(px, py, 0.07, 0.022, a + rng2.range(-0.6, 0.6), 0, 6.3);
      x.fill();
    }
  }
  function shrub(x, o, rng2) {
    const R2 = 0.65 * (o.scale || 1);
    leafCloud(x, R2, rng2, ["#6a6a3e", "#828052", "#5a5a34", "#9a8e5e", "#7a7448"], 420, 0.06);
    x.strokeStyle = "rgba(70,55,35,0.6)";
    x.lineWidth = 0.015;
    for (let k = 0; k < 9; k++) {
      const a = rng2.next() * 6.28;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(Math.cos(a) * R2 * 0.9, Math.sin(a) * R2 * 0.9);
      x.stroke();
    }
  }
  function trunk(x, r) {
    x.fillStyle = rg(x, -r * 0.3, -r * 0.3, 0, r, [[0, "#8a7458"], [1, "#4a3a2a"]]);
    x.beginPath();
    x.arc(0, 0, r, 0, 6.3);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,0.35)";
    x.lineWidth = 0.015;
    x.beginPath();
    x.arc(0, 0, r * 0.7, 0, 6.3);
    x.stroke();
  }
  function lampHead(x, o) {
    x.fillStyle = "#3a3c3e";
    rr(x, 0.75, 0, 1.5, 0.08, 0.03);
    x.fill();
    box(x, 1.45, 0, 0.55, 0.24, 0.08, "#4a4c4e", { edge: 0.03 });
    x.fillStyle = "rgba(255,240,200,0.5)";
    rr(x, 1.48, 0, 0.36, 0.12, 0.04);
    x.fill();
    x.fillStyle = "#2a2c2e";
    x.beginPath();
    x.arc(0, 0, 0.12, 0, 6.3);
    x.fill();
  }
  function poleTop(x, o) {
    x.fillStyle = "#5a4630";
    rr(x, 0, 0, 0.12, 1.8, 0.03);
    x.fill();
    x.fillStyle = "#d8d0c0";
    for (const k of [-0.75, -0.25, 0.25, 0.75]) {
      x.beginPath();
      x.arc(0, k, 0.05, 0, 6.3);
      x.fill();
    }
    trunk(x, 0.15);
  }
  function stall(x, o, rng2) {
    const { w, d } = o;
    planksTop(x, w, d, rng2, "#8a6a44", 3);
    const goods = [["#e07a1e", "#c4561a"], ["#c0281e", "#8a1a14"], ["#6a8a2a", "#4a6a1a"], ["#d8b870", "#b89448"]][o.goods % 4];
    for (let k = 0; k < 4; k++) {
      const cx = -w / 2 + 0.3 + k * 0.48, cy = rng2.range(-0.15, 0.15);
      box(x, cx, cy, 0.42, 0.34, 0.02, "#7a5a3a", { edge: 0.02 });
      for (let j = 0; j < 14; j++) {
        x.fillStyle = rg(x, cx + rng2.range(-0.15, 0.15), cy + rng2.range(-0.11, 0.11), 0, 0.05, [[0, goods[0]], [1, goods[1]]]);
        x.beginPath();
        x.arc(cx + rng2.range(-0.15, 0.15), cy + rng2.range(-0.11, 0.11), 0.045, 0, 6.3);
        x.fill();
      }
    }
  }
  var AWN = [["#86493a", "#c6bca9"], ["#4a6450", "#c2baa6"], ["#485c72", "#c6bdac"], ["#94784a", "#c2b698"]];
  function awning(x, o, rng2) {
    const w = o.ow || o.w, d = o.od || o.d, cols = AWN[o.col % 4];
    for (let k = 0; k * 0.4 < w; k++) {
      x.fillStyle = k % 2 ? cols[1] : cols[0];
      x.fillRect(-w / 2 + k * 0.4, -d / 2, 0.41, d);
    }
    x.fillStyle = lg(x, 0, -d / 2, 0, d / 2, [[0, "rgba(0,0,0,0.25)"], [0.3, "rgba(255,255,255,0.08)"], [0.7, "rgba(0,0,0,0.05)"], [1, "rgba(0,0,0,0.3)"]]);
    x.fillRect(-w / 2, -d / 2, w, d);
    blotch(x, w, d, rng2, 12, "120,100,70", 0.25, 0.6);
    grit(x, w, d, rng2, 400, 0.2, "0,0,0", 0.03);
    x.fillStyle = cols[0];
    for (let k = 0; k * 0.2 < w; k++) {
      x.beginPath();
      x.moveTo(-w / 2 + k * 0.2, d / 2);
      x.lineTo(-w / 2 + k * 0.2 + 0.1, d / 2 + 0.08);
      x.lineTo(-w / 2 + k * 0.2 + 0.2, d / 2);
      x.fill();
    }
  }
  function chairP(x, o, rng2) {
    const col = rng2.pick(["#e8e6e0", "#3e6a3a", "#2e4a7a"]);
    box(x, 0, 0, 0.44, 0.44, 0.08, col, { edge: 0.03 });
    x.fillStyle = tone(col, 0.85);
    rr(x, -0.2, 0, 0.1, 0.46, 0.05);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,0.2)";
    x.lineWidth = 0.01;
    for (let k = -2; k <= 2; k++) {
      x.beginPath();
      x.moveTo(-0.12, k * 0.06);
      x.lineTo(0.15, k * 0.06);
      x.stroke();
    }
  }
  function tableP(x, o, rng2) {
    x.fillStyle = rg(x, -0.1, -0.1, 0, 0.45, [[0, "#f0eee8"], [1, "#c8c6be"]]);
    x.beginPath();
    x.arc(0, 0, 0.45, 0, 6.3);
    x.fill();
    x.strokeStyle = "rgba(0,0,0,0.25)";
    x.lineWidth = 0.015;
    x.beginPath();
    x.arc(0, 0, 0.43, 0, 6.3);
    x.stroke();
    x.fillStyle = "#d8c8a0";
    x.beginPath();
    x.arc(0.1, -0.08, 0.05, 0, 6.3);
    x.fill();
    x.fillStyle = "rgba(160,60,30,0.7)";
    x.beginPath();
    x.arc(-0.12, 0.1, 0.035, 0, 6.3);
    x.fill();
  }
  function trash(x, o, rng2) {
    const { w, d } = o;
    for (let k = 0; k < 9; k++) {
      const col = rng2.pick(["#1a1a1a", "#2a3a5a", "#d8d4c8", "#6a5a3a", "#3a5a3a"]);
      x.fillStyle = col;
      x.beginPath();
      x.ellipse(rng2.range(-w / 2, w / 2) * 0.8, rng2.range(-d / 2, d / 2) * 0.8, rng2.range(0.1, 0.3), rng2.range(0.08, 0.2), rng2.next() * 3, 0, 6.3);
      x.fill();
    }
    grit(x, w, d, rng2, 120, 0.8, "220,215,200", 0.05);
    grit(x, w, d, rng2, 60, 0.7, "120,90,40", 0.06);
  }
  function rubble(x, o, rng2) {
    const { w, d } = o;
    for (let k = 0; k < 60; k++) {
      const cx = rng2.gauss() * w * 0.25, cy = rng2.gauss() * d * 0.25, s = rng2.range(0.06, 0.28);
      const col = rng2.chance(0.2) ? "#9a5a3e" : mixc("#a8a296", "#7a766c", rng2.next());
      x.save();
      x.translate(cx, cy);
      x.rotate(rng2.next() * 3);
      box(x, 0, 0, s, s * rng2.range(0.5, 1), 0.02, col, { edge: 0.02, ao: 0.35 });
      x.restore();
    }
    x.strokeStyle = "#4a3a2a";
    x.lineWidth = 0.015;
    for (let k = 0; k < 4; k++) {
      const a = rng2.next() * 6;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(Math.cos(a) * w * 0.4, Math.sin(a) * d * 0.4);
      x.stroke();
    }
  }
  function bench(x, o, rng2) {
    concrete(x, o.w, o.d, rng2, "#b8b2a6");
  }
  function dumpster(x, o, rng2) {
    const { w, d } = o;
    box(x, 0, 0, w, d, 0.04, "#3e5a3e", { edge: 0.05 });
    x.strokeStyle = "rgba(0,0,0,0.4)";
    x.lineWidth = 0.015;
    x.beginPath();
    x.moveTo(0, -d / 2);
    x.lineTo(0, d / 2);
    x.stroke();
    blotch(x, w, d, rng2, 8, "100,60,30", 0.45, 0.3);
  }
  function fabricPattern(x, w, d, rng2, base, acc2) {
    x.fillStyle = base;
    x.fillRect(-w / 2, -d / 2, w, d);
    x.strokeStyle = acc2;
    x.lineWidth = 0.02;
    const s = 0.18;
    for (let k = -w; k < w; k += s) {
      x.beginPath();
      x.moveTo(k, -d / 2);
      x.lineTo(k + d, d / 2);
      x.stroke();
      x.beginPath();
      x.moveTo(k + d, -d / 2);
      x.lineTo(k, d / 2);
      x.stroke();
    }
  }
  function bed(x, o, rng2) {
    const { w, d } = o;
    box(x, 0, 0, w, d, 0.04, "#5a3e26", { edge: 0.04 });
    clipBox(x, 0.06, 0, w - 0.16, d - 0.1, 0.06, () => fabricPattern(x, w, d, rng2, rng2.pick(FAB), "rgba(255,240,200,0.25)"));
    x.fillStyle = "rgba(0,0,0,0.12)";
    for (let k = 0; k < 5; k++) {
      x.beginPath();
      x.ellipse(rng2.range(-w * 0.3, w * 0.3), rng2.range(-d * 0.3, d * 0.3), 0.3, 0.05, rng2.next() * 3, 0, 6.3);
      x.fill();
    }
    box(x, w / 2 - 0.3, 0, 0.32, d * 0.75, 0.1, "#e8e2d4", { edge: 0.04 });
  }
  function mattress(x, o, rng2) {
    const { w, d } = o;
    box(x, 0, 0, w, d, 0.08, "#d8d0bc", { edge: 0.06 });
    clipBox(x, -0.2, 0, w * 0.75, d, 0.08, () => fabricPattern(x, w, d, rng2, rng2.pick(FAB), "rgba(0,0,0,0.25)"));
    box(x, w / 2 - 0.22, 0, 0.3, d * 0.6, 0.08, "#efe8d8", { edge: 0.03 });
  }
  function rug(x, o, rng2) {
    const w = o.w, d = o.d, base = rng2.pick(["#7a1e1e", "#1e2e4e", "#6a3a1a"]), acc2 = rng2.pick(["#d8c8a0", "#c8a04a"]), mid = rng2.pick(["#2a3a5a", "#8a2a2a", "#3a2a1a"]);
    x.fillStyle = base;
    x.fillRect(-w / 2, -d / 2, w, d);
    x.strokeStyle = acc2;
    x.lineWidth = 0.05;
    x.strokeRect(-w / 2 + 0.1, -d / 2 + 0.1, w - 0.2, d - 0.2);
    x.strokeStyle = mid;
    x.lineWidth = 0.08;
    x.strokeRect(-w / 2 + 0.2, -d / 2 + 0.2, w - 0.4, d - 0.4);
    x.fillStyle = mid;
    x.beginPath();
    x.moveTo(0, -d * 0.32);
    x.lineTo(w * 0.22, 0);
    x.lineTo(0, d * 0.32);
    x.lineTo(-w * 0.22, 0);
    x.closePath();
    x.fill();
    x.strokeStyle = acc2;
    x.lineWidth = 0.025;
    x.stroke();
    x.fillStyle = acc2;
    x.beginPath();
    x.moveTo(0, -d * 0.14);
    x.lineTo(w * 0.09, 0);
    x.lineTo(0, d * 0.14);
    x.lineTo(-w * 0.09, 0);
    x.closePath();
    x.fill();
    for (let k = -w / 2 + 0.3; k < w / 2 - 0.2; k += 0.22) {
      x.fillStyle = acc2;
      x.beginPath();
      x.moveTo(k, -d / 2 + 0.15);
      x.lineTo(k + 0.06, -d / 2 + 0.22);
      x.lineTo(k, -d / 2 + 0.29);
      x.lineTo(k - 0.06, -d / 2 + 0.22);
      x.fill();
      x.beginPath();
      x.moveTo(k, d / 2 - 0.15);
      x.lineTo(k + 0.06, d / 2 - 0.22);
      x.lineTo(k, d / 2 - 0.29);
      x.lineTo(k - 0.06, d / 2 - 0.22);
      x.fill();
    }
    x.strokeStyle = "#e8e0cc";
    x.lineWidth = 0.01;
    for (let k = -d / 2; k < d / 2; k += 0.025) {
      for (const s of [-1, 1]) {
        x.beginPath();
        x.moveTo(s * w / 2, k);
        x.lineTo(s * (w / 2 + 0.06), k);
        x.stroke();
      }
    }
    grit(x, w, d, rng2, 900, 0.18, "0,0,0", 0.02);
    x.fillStyle = "rgba(160,140,100,0.12)";
    x.fillRect(-w / 2, -d / 2, w, d);
  }
  function cushions(x, o, rng2) {
    const { w, d } = o, col = rng2.pick(FAB);
    box(x, 0, 0.08, w, d - 0.16, 0.06, tone(col, 0.9), { edge: 0.04 });
    for (let k = -w / 2 + 0.35; k < w / 2; k += 0.7) {
      box(x, k, -d / 2 + 0.11, 0.66, 0.2, 0.06, tone(col, 1.1), { edge: 0.04 });
      x.fillStyle = "rgba(220,190,90,0.6)";
      x.fillRect(k - 0.3, -d / 2 + 0.1, 0.6, 0.02);
    }
    x.strokeStyle = "rgba(230,200,110,0.5)";
    x.lineWidth = 0.02;
    x.strokeRect(-w / 2 + 0.05, -0.05, w - 0.1, d * 0.5);
  }
  function lowTable(x, o, rng2) {
    const { w, d } = o;
    box(x, 0, 0, w, d, 0.03, "#6a4a2a", {});
    x.fillStyle = rg(x, 0, 0, 0, 0.3, [[0, "#d8c080"], [1, "#9a7a40"]]);
    x.beginPath();
    x.ellipse(0, 0, 0.32, 0.22, 0, 0, 6.3);
    x.fill();
    x.fillStyle = "#b8b0a0";
    x.beginPath();
    x.arc(-0.08, 0, 0.07, 0, 6.3);
    x.fill();
    x.fillStyle = "#e8e0d0";
    for (const [cx, cy] of [[0.12, -0.08], [0.15, 0.06], [0.04, 0.12]]) {
      x.beginPath();
      x.arc(cx, cy, 0.03, 0, 6.3);
      x.fill();
      x.fillStyle = "rgba(120,50,20,0.8)";
      x.beginPath();
      x.arc(cx, cy, 0.02, 0, 6.3);
      x.fill();
      x.fillStyle = "#e8e0d0";
    }
  }
  function woodTop(x, w, d, rng2, col = "#7a5434") {
    box(x, 0, 0, w, d, 0.02, col, { edge: 0.03 });
    x.strokeStyle = "rgba(40,20,5,0.18)";
    x.lineWidth = 6e-3;
    for (let k = 0; k < 14; k++) {
      const yy = rng2.range(-d / 2, d / 2);
      x.beginPath();
      x.moveTo(-w / 2, yy);
      x.bezierCurveTo(-w / 4, yy + rng2.range(-0.03, 0.03), w / 4, yy + rng2.range(-0.03, 0.03), w / 2, yy);
      x.stroke();
    }
  }
  function table(x, o, rng2) {
    const { w, d } = o;
    woodTop(x, w, d, rng2, "#7a5636");
    if (o.maps) {
      x.save();
      x.rotate(0.08);
      x.fillStyle = "#d8ceb0";
      x.fillRect(-w * 0.3, -d * 0.32, w * 0.5, d * 0.6);
      x.strokeStyle = "rgba(80,90,60,0.6)";
      x.lineWidth = 8e-3;
      for (let k = 0; k < 8; k++) {
        x.beginPath();
        x.moveTo(-w * 0.3, -d * 0.3 + k * 0.07);
        x.bezierCurveTo(-w * 0.1, -d * 0.25 + k * 0.08, 0, -d * 0.3 + k * 0.06, w * 0.2, -d * 0.28 + k * 0.07);
        x.stroke();
      }
      x.strokeStyle = "rgba(160,30,20,0.8)";
      x.lineWidth = 0.012;
      x.beginPath();
      x.arc(-0.05, 0, 0.06, 0, 6.3);
      x.stroke();
      x.restore();
      box(x, w * 0.33, -d * 0.15, 0.28, 0.18, 0.02, "#3a4230", {});
      x.fillStyle = "#e8e4da";
      x.fillRect(w * 0.25, d * 0.1, 0.2, 0.28);
    } else if (o.fabric) {
      for (let k = 0; k < 4; k++) {
        box(x, -w * 0.3 + k * w * 0.2, 0, w * 0.17, d * 0.85, 0.05, FAB[(o.v + k) % 6], { edge: 0.03 });
      }
    } else {
      x.fillStyle = "rgba(220,210,190,0.9)";
      x.beginPath();
      x.arc(-w * 0.2, 0, 0.12, 0, 6.3);
      x.fill();
      x.fillStyle = "rgba(200,120,40,0.8)";
      x.beginPath();
      x.arc(-w * 0.2, 0, 0.08, 0, 6.3);
      x.fill();
    }
  }
  function chair(x, o, rng2) {
    box(x, 0, 0, 0.42, 0.42, 0.03, "#6a4a2c", {});
    x.fillStyle = "#4a321e";
    rr(x, -0.19, 0, 0.06, 0.44, 0.02);
    x.fill();
  }
  function sofa(x, o, rng2) {
    const { w, d } = o, col = o.burned ? "#2a2420" : rng2.pick(["#5a3a2a", "#3a4a5a", "#6a5a3a", "#4a2a2a"]);
    box(x, 0, 0, w, d, 0.1, tone(col, 0.85), { edge: 0.06 });
    box(x, 0, -d / 2 + 0.13, w - 0.1, 0.22, 0.08, tone(col, 0.75), {});
    for (const sx of [-1, 1]) box(x, sx * (w / 2 - 0.1), 0.05, 0.18, d - 0.12, 0.06, tone(col, 0.75), {});
    const n = Math.max(1, Math.round((w - 0.4) / 0.55));
    for (let k = 0; k < n; k++) box(x, -w / 2 + 0.2 + (k + 0.5) * (w - 0.4) / n, 0.1, (w - 0.4) / n - 0.02, d - 0.36, 0.08, tone(col, 1.05), {});
    if (o.burned) {
      blotch(x, w, d, rng2, 16, "0,0,0", 0.7, 0.4);
      grit(x, w, d, rng2, 400, 0.6, "0,0,0", 0.03);
    }
  }
  function tv(x, o, rng2) {
    woodTop(x, o.w, o.d, rng2, "#4a3424");
    x.fillStyle = "#0c0c0e";
    rr(x, 0, -0.02, o.w * 0.8, 0.07, 0.02);
    x.fill();
    x.fillStyle = "#222";
    rr(x, 0, 0.06, 0.25, 0.1, 0.02);
    x.fill();
  }
  function wardrobe(x, o, rng2) {
    woodTop(x, o.w, o.d, rng2, "#5e4028");
    if (rng2.chance(0.6)) box(x, rng2.range(-0.2, 0.2), 0, 0.55, 0.38, 0.03, rng2.pick(["#3a3a3a", "#5a2a1a", "#2a3a5a"]), {});
  }
  function shelf(x, o, rng2) {
    const { w, d } = o;
    woodTop(x, w, d, rng2, "#6a4a2e");
    for (let k = -w / 2 + 0.08; k < w / 2 - 0.05; k += rng2.range(0.07, 0.16)) {
      const col = rng2.pick(["#c8b890", "#8a3a2a", "#3a5a7a", "#d8d0c0", "#4a6a3a", "#b88a3a"]);
      x.fillStyle = col;
      if (rng2.chance(0.5)) {
        x.beginPath();
        x.arc(k, rng2.range(-d * 0.2, d * 0.2), 0.035, 0, 6.3);
        x.fill();
      } else x.fillRect(k - 0.03, -d * 0.3, 0.06, d * 0.6);
    }
  }
  function counter(x, o, rng2) {
    const { w, d } = o;
    box(x, 0, 0, w, d, 0.02, "#c8c0b0", { edge: 0.03 });
    grit(x, w, d, rng2, 400, 0.2, "0,0,0", 0.01);
    if (o.kitchen) {
      box(x, -w * 0.25, 0.02, 0.55, 0.4, 0.05, "#9aa0a4", { edge: 0.04 });
      x.fillStyle = "#5a6064";
      rr(x, -w * 0.25, 0.02, 0.45, 0.3, 0.04);
      x.fill();
      x.fillStyle = "#222";
      x.beginPath();
      x.arc(-w * 0.25, 0.02, 0.02, 0, 6.3);
      x.fill();
      box(x, w * 0.22, 0, 0.6, 0.52, 0.02, "#1c1c1e", {});
      x.strokeStyle = "#555";
      x.lineWidth = 0.015;
      for (const [cx, cy] of [[-0.14, -0.12], [0.14, -0.12], [-0.14, 0.12], [0.14, 0.12]]) {
        x.beginPath();
        x.arc(w * 0.22 + cx, cy, 0.07, 0, 6.3);
        x.stroke();
      }
      x.fillStyle = "#8a8a86";
      x.beginPath();
      x.arc(w * 0.22 + 0.14, -0.12, 0.09, 0, 6.3);
      x.fill();
      x.fillStyle = "#b8b0a0";
      x.fillRect(w * 0.42, -0.15, 0.2, 0.28);
    }
  }
  function fridge(x, o, rng2) {
    box(x, 0, 0, o.w, o.d, 0.04, "#dedcd6", { edge: 0.04 });
    blotch(x, o.w, o.d, rng2, 3, "150,130,100", 0.25, 0.2);
  }
  function desk(x, o, rng2) {
    const { w, d } = o;
    woodTop(x, w, d, rng2, "#7a6248");
    x.fillStyle = "#1a1a1c";
    rr(x, 0, -d * 0.3, 0.55, 0.05, 0.01);
    x.fill();
    x.fillStyle = "#2a2a2c";
    rr(x, 0, -d * 0.18, 0.2, 0.1, 0.02);
    x.fill();
    x.fillStyle = "#3a3a3c";
    rr(x, 0, 0.05, 0.42, 0.14, 0.01);
    x.fill();
    x.save();
    x.rotate(-0.15);
    x.fillStyle = "#efece4";
    x.fillRect(w * 0.15, -0.05, 0.21, 0.29);
    x.fillRect(w * 0.18, -0.02, 0.21, 0.29);
    x.restore();
    x.fillStyle = "#7a2a1a";
    x.beginPath();
    x.arc(-w * 0.35, 0.1, 0.045, 0, 6.3);
    x.fill();
  }
  function officeChair(x, o, rng2) {
    x.strokeStyle = "#222";
    x.lineWidth = 0.035;
    for (let k = 0; k < 5; k++) {
      const a = k * 1.2566;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(Math.cos(a) * 0.3, Math.sin(a) * 0.3);
      x.stroke();
    }
    box(x, 0.02, 0, 0.46, 0.46, 0.12, "#2a2c30", {});
    box(x, -0.22, 0, 0.1, 0.46, 0.04, "#1e2024", {});
  }
  function cabinet(x, o, rng2) {
    box(x, 0, 0, o.w, o.d, 0.02, "#8a8e90", { edge: 0.03 });
    blotch(x, o.w, o.d, rng2, 2, "60,40,20", 0.3, 0.15);
  }
  function workbench(x, o, rng2) {
    const { w, d } = o;
    woodTop(x, w, d, rng2, "#6a5034");
    blotch(x, w, d, rng2, 6, "20,15,10", 0.4, 0.2);
    x.fillStyle = "#3a4a6a";
    rr(x, -w * 0.4, 0, 0.18, 0.22, 0.02);
    x.fill();
    x.strokeStyle = "#9a9a96";
    x.lineWidth = 0.025;
    for (let k = 0; k < 4; k++) {
      const cx = rng2.range(-w * 0.2, w * 0.4), cy = rng2.range(-d * 0.3, d * 0.3), a = rng2.next() * 3;
      x.beginPath();
      x.moveTo(cx, cy);
      x.lineTo(cx + Math.cos(a) * 0.22, cy + Math.sin(a) * 0.22);
      x.stroke();
    }
    x.fillStyle = "#a02a1a";
    rr(x, w * 0.1, 0.08, 0.3, 0.07, 0.02);
    x.fill();
  }
  function toolchest(x, o, rng2) {
    box(x, 0, 0, o.w, o.d, 0.03, "#a8281e", { edge: 0.04 });
    x.fillStyle = "#c8c8c8";
    rr(x, 0, -o.d * 0.35, o.w * 0.6, 0.03, 0.01);
    x.fill();
  }
  function rack(x, o, rng2) {
    const { w, d } = o;
    x.fillStyle = "#2a3a5a";
    for (const sx of [-1, 0, 1]) for (const sy of [-1, 1]) x.fillRect(sx * (w / 2 - 0.05) - 0.05, sy * (d / 2 - 0.05) - 0.05, 0.1, 0.1);
    x.fillStyle = "#d87a1e";
    x.fillRect(-w / 2, -d / 2, w, 0.07);
    x.fillRect(-w / 2, d / 2 - 0.07, w, 0.07);
    for (let k = 0; k < 2; k++) {
      const cx = -w / 4 + k * w / 2;
      x.save();
      x.translate(cx, 0);
      pallet(x, { w: 1.2, d: 0.9 }, rng2);
      const g = (o.goods + k) % 3;
      if (g === 0) {
        box(x, 0, 0, 1.1, 0.85, 0.02, "#b8945e", { edge: 0.03 });
        x.fillStyle = "rgba(255,255,255,0.12)";
        x.fillRect(-0.55, -0.42, 1.1, 0.85);
        x.fillStyle = "rgba(210,190,150,0.8)";
        x.fillRect(-0.55, -0.03, 1.1, 0.06);
      } else if (g === 1) {
        for (const [ox, oy] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) {
          x.save();
          x.translate(ox, oy);
          x.scale(0.7, 0.7);
          barrel(x, { v: o.v + k }, rng2);
          x.restore();
        }
      } else {
        box(x, 0, 0, 1, 0.8, 0.02, "#4a5a6a", { edge: 0.03 });
        x.strokeStyle = "rgba(255,255,255,0.15)";
        x.lineWidth = 0.01;
        x.strokeRect(-0.45, -0.35, 0.9, 0.7);
      }
      x.restore();
    }
  }
  function forklift(x, o, rng2) {
    const { w, d } = o;
    tires(x, w, d, 0.3, 0.5, 0.22);
    box(x, -0.15, 0, w - 0.5, d - 0.1, 0.1, "#d8a020", { edge: 0.06 });
    box(x, -w / 2 + 0.35, 0, 0.6, d - 0.15, 0.08, "#3a3a36", {});
    x.strokeStyle = "#1e1e1e";
    x.lineWidth = 0.04;
    x.strokeRect(-0.6, -d * 0.4, 0.95, d * 0.8);
    for (let k = 1; k < 4; k++) {
      x.beginPath();
      x.moveTo(-0.6 + k * 0.24, -d * 0.4);
      x.lineTo(-0.6 + k * 0.24, d * 0.4);
      x.stroke();
    }
    x.fillStyle = "#2a2a2a";
    x.fillRect(w / 2 - 0.42, -d * 0.42, 0.12, d * 0.84);
    x.fillStyle = "#5a5a5a";
    x.fillRect(w / 2 - 0.3, -0.35, 0.6, 0.1);
    x.fillRect(w / 2 - 0.3, 0.25, 0.6, 0.1);
  }
  function shopShelf(x, o, rng2) {
    const { w, d } = o;
    box(x, 0, 0, w, d, 0.02, "#9aa0a2", { edge: 0.02 });
    for (let k = -w / 2 + 0.05; k < w / 2 - 0.05; k += 0.09) {
      x.fillStyle = rng2.pick(["#c82a1e", "#2a6ac8", "#e8c83a", "#3a8a3a", "#e8e4d8", "#e87a1e"]);
      x.fillRect(k, -d * 0.35, 0.075, d * 0.7);
      x.fillStyle = "rgba(255,255,255,0.25)";
      x.fillRect(k, -d * 0.35, 0.075, 0.04);
    }
  }
  function shopCounter(x, o, rng2) {
    const { w, d } = o;
    box(x, 0, 0, w, d, 0.02, "#8a6a4a", { edge: 0.03 });
    box(x, w * 0.3, 0, 0.36, 0.3, 0.03, "#2a2a2c", {});
    x.fillStyle = "#3a8a4a";
    x.fillRect(w * 0.25, -0.05, 0.1, 0.05);
    for (let k = 0; k < 10; k++) {
      x.fillStyle = rng2.pick(["#e8c83a", "#c82a1e", "#e8e4d8", "#2a6ac8"]);
      x.fillRect(rng2.range(-w * 0.4, 0), rng2.range(-d * 0.3, d * 0.2), 0.08, 0.06);
    }
  }
  function bunk(x, o, rng2) {
    const { w, d } = o;
    x.strokeStyle = "#3a4a3a";
    x.lineWidth = 0.05;
    x.strokeRect(-w / 2 + 0.02, -d / 2 + 0.02, w - 0.04, d - 0.04);
    box(x, 0, 0, w - 0.1, d - 0.1, 0.05, "#4a5236", { edge: 0.04 });
    box(x, w / 2 - 0.25, 0, 0.3, d * 0.7, 0.06, "#c8c0a8", {});
    x.fillStyle = "rgba(0,0,0,0.15)";
    for (let k = 0; k < 4; k++) {
      x.beginPath();
      x.ellipse(rng2.range(-0.6, 0.4), rng2.range(-0.25, 0.25), 0.3, 0.04, rng2.next(), 0, 6.3);
      x.fill();
    }
  }
  function radioDesk(x, o, rng2) {
    const { w, d } = o;
    woodTop(x, w, d, rng2, "#5a4a36");
    box(x, -w * 0.2, -0.05, 0.4, 0.3, 0.02, "#3a4230", {});
    x.fillStyle = "#111";
    for (let k = 0; k < 4; k++) {
      x.beginPath();
      x.arc(-w * 0.32 + k * 0.08, -0.05, 0.025, 0, 6.3);
      x.fill();
    }
    box(x, w * 0.15, 0.05, 0.3, 0.22, 0.02, "#2a3022", {});
    x.strokeStyle = "#111";
    x.lineWidth = 0.02;
    x.beginPath();
    x.arc(w * 0.35, -0.1, 0.08, 0.2, 3);
    x.stroke();
  }
  function cot(x, o, rng2) {
    const { w, d } = o;
    x.strokeStyle = "#3a3a30";
    x.lineWidth = 0.03;
    x.strokeRect(-w / 2, -d / 2, w, d);
    box(x, 0, 0, w - 0.06, d - 0.08, 0.03, "#5a6040", {});
    if (rng2.chance(0.7)) box(x, rng2.range(-0.3, 0.3), 0, 0.9, d * 0.8, 0.08, "#3e4a34", {});
  }
  function pump(x, o, rng2) {
    const { w, d } = o;
    box(x, 0, 0, w, d, 0.04, "#e8e4dc", { edge: 0.05 });
    x.fillStyle = "#8e3a2e";
    x.fillRect(-w / 2, -d / 2, w, 0.08);
    x.fillStyle = "#1a1a1a";
    rr(x, -w * 0.25, 0.05, 0.12, 0.2, 0.02);
    x.fill();
    rr(x, w * 0.25, 0.05, 0.12, 0.2, 0.02);
    x.fill();
    x.strokeStyle = "#111";
    x.lineWidth = 0.025;
    x.beginPath();
    x.moveTo(w * 0.25, 0.15);
    x.bezierCurveTo(w * 0.5, 0.5, -w * 0.1, 0.55, -w * 0.25, 0.15);
    x.stroke();
  }
  function scaffold(x, o, rng2) {
    const { w, d } = o;
    for (let k = 0; k < 6; k++) {
      box(x, -w / 2 + (k + 0.5) * w / 6, 0, w / 6 - 0.04, d * 0.9, 0.01, mixc("#a07a48", "#7a5a34", rng2.next()), { edge: 0.02 });
    }
    x.strokeStyle = "#7a7e80";
    x.lineWidth = 0.05;
    for (let k = 0; k <= 3; k++) {
      const xx = -w / 2 + k * w / 3;
      x.beginPath();
      x.moveTo(xx, -d / 2);
      x.lineTo(xx, d / 2);
      x.stroke();
    }
    x.beginPath();
    x.moveTo(-w / 2, -d / 2);
    x.lineTo(w / 2, -d / 2);
    x.moveTo(-w / 2, d / 2);
    x.lineTo(w / 2, d / 2);
    x.moveTo(-w / 2, -d / 2);
    x.lineTo(-w / 6, d / 2);
    x.stroke();
  }
  function bags(x, o, rng2) {
    const { w, d } = o;
    for (let k = 0; k < 6; k++) {
      const cx = -w / 2 + 0.22 + k % 3 * 0.38, cy = -d / 2 + 0.22 + Math.floor(k / 3) * 0.38;
      x.save();
      x.translate(cx, cy);
      x.rotate(rng2.range(-0.15, 0.15));
      box(x, 0, 0, 0.42, 0.36, 0.06, mixc("#d8d2c4", "#b8b0a0", rng2.next()), { edge: 0.03 });
      x.fillStyle = "rgba(60,80,140,0.5)";
      x.fillRect(-0.1, -0.06, 0.2, 0.08);
      x.restore();
    }
  }
  function heap(x, o, rng2, cols) {
    const { w, d } = o;
    for (let k = 0; k < 7; k++) {
      const t = k / 7;
      x.fillStyle = mixc(cols[0], cols[1], t);
      x.beginPath();
      x.ellipse(-w * 0.04 * t, -d * 0.04 * t, w / 2 * (1 - t * 0.85), d / 2 * (1 - t * 0.85), 0, 0, 6.3);
      x.fill();
    }
    grit(x, w, d, rng2, Math.round(w * d * 1200), 0.4, "60,50,35", 0.02);
    grit(x, w, d, rng2, Math.round(w * d * 500), 0.4, "255,250,235", 0.015);
  }
  function wheelbarrow(x, o, rng2) {
    x.fillStyle = "#111";
    rr(x, 0.6, 0, 0.3, 0.1, 0.04);
    x.fill();
    x.strokeStyle = "#555";
    x.lineWidth = 0.03;
    x.beginPath();
    x.moveTo(-0.7, -0.25);
    x.lineTo(0.5, -0.1);
    x.moveTo(-0.7, 0.25);
    x.lineTo(0.5, 0.1);
    x.stroke();
    box(x, 0.05, 0, 0.75, 0.55, 0.15, "#3a6a3a", {});
    x.fillStyle = "#9a9488";
    x.beginPath();
    x.ellipse(0.05, 0, 0.28, 0.2, 0, 0, 6.3);
    x.fill();
  }
  function mixer(x, o, rng2) {
    box(x, 0, 0, o.w * 0.9, o.d * 0.9, 0.05, "#4a4a46", {});
    x.fillStyle = rg(x, 0.1, -0.1, 0, 0.6, [[0, "#e8902a"], [1, "#9a5a14"]]);
    x.beginPath();
    x.ellipse(0.1, 0, 0.62, 0.5, 0.3, 0, 6.3);
    x.fill();
    x.fillStyle = "#2a2a2a";
    x.beginPath();
    x.arc(0.45, -0.15, 0.15, 0, 6.3);
    x.fill();
  }
  function planks(x, o, rng2) {
    planksTop(x, o.w, o.d, rng2, "#a8885a", 5);
  }
  function engineBlock(x, o, rng2) {
    box(x, 0, 0, o.w, o.d, 0.05, "#4a4c4e", {});
    x.fillStyle = "#2a2c2e";
    for (let k = 0; k < 4; k++) {
      x.beginPath();
      x.arc(-0.3 + k * 0.2, 0, 0.07, 0, 6.3);
      x.fill();
    }
    blotch(x, o.w, o.d, rng2, 4, "10,10,10", 0.5, 0.2);
  }
  function sign(x, o, rng2) {
    trunk(x, 0.12);
  }
  function signBoard(x, o, rng2) {
    box(x, 0, 0, 1.6, 0.25, 0.03, "#d8d4c8", {});
    x.fillStyle = "#b8281e";
    x.fillRect(-0.8, -0.125, 1.6, 0.06);
    x.fillStyle = "#222";
    x.font = "bold 0.1px monospace";
    x.fillText("\u0664\u0665\u0660  \u0666\u0662\u0660", -0.5, 0.08);
  }
  function tentwalls(x, o, rng2) {
    const w = o.w, d = o.d;
    x.strokeStyle = "#5a5a40";
    x.lineWidth = 0.14;
    x.strokeRect(-w / 2 + 0.07, -d / 2 + 0.07, w - 0.14, d - 0.14);
    x.strokeStyle = "rgba(0,0,0,0.25)";
    x.lineWidth = 0.02;
    for (let k = -d / 2; k < d / 2; k += 1) {
      x.beginPath();
      x.moveTo(-w / 2, k);
      x.lineTo(-w / 2 + 0.14, k);
      x.moveTo(w / 2, k);
      x.lineTo(w / 2 - 0.14, k);
      x.stroke();
    }
    x.fillStyle = "#3a2a1a";
    for (const [cx, cy] of [[-w / 2 + 0.07, -d / 2 + 0.07], [w / 2 - 0.07, -d / 2 + 0.07], [-w / 2 + 0.07, d / 2 - 0.07], [w / 2 - 0.07, d / 2 - 0.07], [0, 0]]) {
      x.beginPath();
      x.arc(cx, cy, 0.06, 0, 6.3);
      x.fill();
    }
    x.clearRect(w / 2 - 0.2, -0.75, 0.25, 1.5);
  }
  function tentRoof(x, o, rng2) {
    const w = o.w, d = o.d;
    x.fillStyle = "#6a6a48";
    x.fillRect(-w / 2, -d / 2, w, d);
    x.fillStyle = lg(x, -w / 2, 0, w / 2, 0, [[0, "rgba(0,0,0,0.2)"], [0.5, "rgba(255,255,255,0.12)"], [1, "rgba(0,0,0,0.25)"]]);
    x.fillRect(-w / 2, -d / 2, w, d);
    x.strokeStyle = "rgba(0,0,0,0.3)";
    x.lineWidth = 0.03;
    x.beginPath();
    x.moveTo(0, -d / 2);
    x.lineTo(0, d / 2);
    x.stroke();
    blotch(x, w, d, rng2, 10, "150,130,90", 0.3, 0.8);
  }
  function laundry(x, o, rng2) {
    const w = o.w;
    x.strokeStyle = "#ddd";
    x.lineWidth = 0.012;
    x.beginPath();
    x.moveTo(-w / 2, 0);
    x.lineTo(w / 2, 0);
    x.stroke();
    for (let k = -w / 2 + 0.3; k < w / 2 - 0.3; k += rng2.range(0.4, 0.75)) {
      x.fillStyle = rng2.pick(["#c8c4b8", "#3a5a8a", "#a83a2a", "#e8e4d8", "#4a6a3a", "#d8a83a"]);
      x.save();
      x.translate(k, 0.02);
      x.rotate(rng2.range(-0.1, 0.1));
      x.fillRect(-0.18, 0, rng2.range(0.25, 0.42), rng2.range(0.08, 0.14));
      x.restore();
    }
  }
  function lift(x, o, rng2) {
    x.fillStyle = "#3a4a6a";
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) x.fillRect(sx * 1.4 - 0.12, sy * 1.25 - 0.12, 0.24, 0.24);
    x.strokeStyle = "#d8a020";
    x.lineWidth = 0.06;
    x.beginPath();
    x.moveTo(-1.4, -1.2);
    x.lineTo(-0.4, -0.5);
    x.moveTo(1.4, -1.2);
    x.lineTo(0.4, -0.5);
    x.moveTo(-1.4, 1.2);
    x.lineTo(-0.4, 0.5);
    x.moveTo(1.4, 1.2);
    x.lineTo(0.4, 0.5);
    x.stroke();
    car(x, { w: 4.3, d: 1.75, col: CAR_COLS[(o.color ?? 0) % 7] }, rng2);
  }
  function paintDoor(kind, mat, w) {
    const { c, x } = mk(w, 0.12, 0.04), rng2 = new RNG(w * 1e3 | 0);
    if (kind === "shutter") {
      box(x, 0, 0, w, 0.1, 0.01, "#7a8084", { edge: 0.02 });
      for (let k = -w / 2; k < w / 2; k += 0.06) {
        x.fillStyle = "rgba(0,0,0,0.3)";
        x.fillRect(k, -0.05, 0.02, 0.1);
      }
      blotch(x, w, 0.1, rng2, 6, "120,60,25", 0.5, 0.2);
    } else if (mat === 9) {
      box(x, 0, 0, w, 0.07, 0.01, kind === "gate" ? "#3e6a7a" : "#6a7074", { edge: 0.015 });
      x.fillStyle = "rgba(0,0,0,0.3)";
      for (let k = -w / 2 + 0.1; k < w / 2; k += 0.15) x.fillRect(k, -0.035, 0.02, 0.07);
      blotch(x, w, 0.07, rng2, 5, "110,55,25", 0.5, 0.15);
    } else {
      box(x, 0, 0, w, 0.055, 0.01, "#7a5434", { edge: 0.012 });
      x.strokeStyle = "rgba(30,15,5,0.3)";
      x.lineWidth = 4e-3;
      for (let k = 0; k < 4; k++) {
        x.beginPath();
        x.moveTo(-w / 2, -0.02 + k * 0.012);
        x.lineTo(w / 2, -0.02 + k * 0.012);
        x.stroke();
      }
      x.fillStyle = "#c8b070";
      x.beginPath();
      x.arc(w / 2 - 0.08, 0.035, 0.02, 0, 6.3);
      x.fill();
    }
    return c;
  }
  var VEH = { car_sedan: {}, car_suv: { roofBack: -0.38, cab: 0.17, rack: 1 }, car_pickup: { bed: 1, roofBack: -0.06, cab: 0.2, cargo: 1 }, car_van: { roofBack: -0.47, cab: 0.4 }, car_wreck: { wreck: 1 }, technical: { bed: 1, roofBack: -0.06, cab: 0.2, mg: 1 } };
  function paintProp(inst) {
    const d = inst.def, type = inst.type, rng2 = new RNG((inst.v || 1) * 7919 + type.length * 131);
    const s = inst.scale || 1, w = (inst.w || d.w) * s, dd = (inst.d || d.d) * s;
    const o = Object.assign({}, inst, { w, d: dd });
    const res = { low: null, high: null };
    const L = (fn, ww = w, hh = dd, pad) => {
      const m = mk(ww, hh, pad);
      fn(m.x);
      res.low = m.c;
    };
    const H = (fn, ww, hh, pad) => {
      const m = mk(ww, hh, pad);
      fn(m.x);
      res.high = m.c;
    };
    if (VEH[type]) {
      const col = CAR_COLS[(inst.color ?? rng2.int(0, 6)) % 8];
      L((x) => car(x, Object.assign({ w, d: dd, col }, VEH[type], inst), rng2));
      return res;
    }
    switch (type) {
      case "bus_wreck":
        L((x) => bus(x, o, rng2));
        break;
      case "motorbike":
        L((x) => bike(x, o, rng2));
        break;
      case "container":
        L((x) => container(x, o, rng2));
        break;
      case "jersey":
        L((x) => jersey(x, o, rng2));
        break;
      case "twall":
        L((x) => twall(x, o, rng2));
        break;
      case "sandbags":
        L((x) => sandbags(x, o, rng2));
        break;
      case "hesco":
        L((x) => hesco(x, o, rng2), w, dd, 0.03);
        break;
      case "barrel":
        L((x) => barrel(x, o, rng2));
        break;
      case "crate":
      case "crate_s":
        L((x) => crate(x, o, rng2));
        break;
      case "ammo":
        L((x) => crate(x, Object.assign(o, { ammo: 1 }), rng2));
        break;
      case "pallet":
        L((x) => pallet(x, o, rng2));
        break;
      case "boxes":
        L((x) => boxes(x, o, rng2));
        break;
      case "tires":
        L((x) => tires2(x, o, rng2));
        break;
      case "gascyl":
        L((x) => gascyl(x, o, rng2));
        break;
      case "generator":
        L((x) => generator(x, o, rng2));
        break;
      case "ac_unit":
        L((x) => acUnit(x, o, rng2));
        break;
      case "water_tank":
        L((x) => waterTank(x, o, rng2));
        break;
      case "dish":
        L((x) => dish(x, o, rng2));
        break;
      case "palm":
        L((x) => trunk(x, 0.22), 0.5, 0.5);
        H((x) => palmCanopy(x, o, rng2), 6.6 * s, 6.6 * s, 0.1);
        break;
      case "olive":
        L((x) => trunk(x, 0.2), 0.5, 0.5);
        H((x) => oliveCanopy(x, o, rng2), 5 * s, 5 * s, 0.1);
        break;
      case "shrub":
        L((x) => shrub(x, o, rng2), 1.5 * s, 1.5 * s);
        break;
      case "lamp":
        L((x) => trunk(x, 0.11), 0.3, 0.3);
        H((x) => lampHead(x, o), 4, 0.5, 0);
        res.highOffset = 0;
        break;
      case "pole":
        L((x) => trunk(x, 0.15), 0.4, 0.4);
        H((x) => poleTop(x, o), 0.4, 2, 0.05);
        break;
      case "stall":
        L((x) => stall(x, o, rng2));
        H((x) => awning(x, Object.assign({}, o, { ow: 2.4, od: 2.2 }), rng2), 2.4, 2.4);
        break;
      case "awning":
        H((x) => awning(x, o, rng2), w, dd + 0.2);
        break;
      case "chair_p":
        L((x) => chairP(x, o, rng2));
        break;
      case "table_p":
        L((x) => tableP(x, o, rng2));
        break;
      case "bench":
        L((x) => bench(x, o, rng2));
        break;
      case "trash":
        L((x) => trash(x, o, rng2));
        break;
      case "rubble":
        L((x) => rubble(x, o, rng2));
        break;
      case "dumpster":
        L((x) => dumpster(x, o, rng2));
        break;
      case "bed":
        L((x) => bed(x, o, rng2));
        break;
      case "mattress":
        L((x) => mattress(x, o, rng2));
        break;
      case "rug":
        L((x) => rug(x, o, rng2), w + 0.2, dd);
        break;
      case "cushions":
        L((x) => cushions(x, o, rng2));
        break;
      case "low_table":
        L((x) => lowTable(x, o, rng2));
        break;
      case "table":
        L((x) => table(x, o, rng2));
        break;
      case "chair":
        L((x) => chair(x, o, rng2));
        break;
      case "sofa":
      case "armchair":
        L((x) => sofa(x, o, rng2));
        break;
      case "tv":
        L((x) => tv(x, o, rng2));
        break;
      case "wardrobe":
        L((x) => wardrobe(x, o, rng2));
        break;
      case "shelf":
        L((x) => shelf(x, o, rng2));
        break;
      case "counter":
        L((x) => counter(x, o, rng2));
        break;
      case "fridge":
        L((x) => fridge(x, o, rng2));
        break;
      case "desk":
        L((x) => desk(x, o, rng2));
        break;
      case "office_chair":
        L((x) => officeChair(x, o, rng2));
        break;
      case "cabinet":
        L((x) => cabinet(x, o, rng2));
        break;
      case "workbench":
        L((x) => workbench(x, o, rng2));
        break;
      case "toolchest":
        L((x) => toolchest(x, o, rng2));
        break;
      case "rack":
        L((x) => rack(x, o, rng2));
        break;
      case "forklift":
        L((x) => forklift(x, o, rng2));
        break;
      case "shop_counter":
        L((x) => shopCounter(x, o, rng2));
        break;
      case "shop_shelf":
        L((x) => shopShelf(x, o, rng2));
        break;
      case "bunk":
        L((x) => bunk(x, o, rng2));
        break;
      case "radio_desk":
        L((x) => radioDesk(x, o, rng2));
        break;
      case "cot":
        L((x) => cot(x, o, rng2));
        break;
      case "pump":
        L((x) => pump(x, o, rng2));
        break;
      case "scaffold":
        H((x) => scaffold(x, o, rng2), w, dd);
        break;
      case "bags":
        L((x) => bags(x, o, rng2));
        break;
      case "sandpile":
        L((x) => heap(x, o, rng2, ["#a88c62", "#d8c094"]));
        break;
      case "gravel":
        L((x) => heap(x, o, rng2, ["#7a766c", "#b0aa9c"]));
        break;
      case "wheelbarrow":
        L((x) => wheelbarrow(x, o, rng2));
        break;
      case "mixer":
        L((x) => mixer(x, o, rng2));
        break;
      case "planks":
        L((x) => planks(x, o, rng2));
        break;
      case "lift":
        L((x) => lift(x, o, rng2));
        break;
      case "engine_block":
        L((x) => engineBlock(x, o, rng2));
        break;
      case "sign":
        L((x) => sign(x, o, rng2), 0.3, 0.3);
        H((x) => signBoard(x, o, rng2), 1.7, 0.3);
        break;
      case "tentwalls":
        L((x) => tentwalls(x, o, rng2), w, dd, 0.02);
        H((x) => tentRoof(x, o, rng2), w + 0.3, dd + 0.3, 0.02);
        res.highRoof = true;
        break;
      case "laundry":
        H((x) => laundry(x, o, rng2), w, 0.3);
        break;
      case "lantern":
        break;
      case "fuel_tank":
        L((x) => fuelTank(x, o, rng2), w, dd, 0.05);
        break;
      case "haybale":
        L((x) => haybale(x, o, rng2));
        break;
      case "rocks":
        L((x) => rocks(x, o, rng2));
        break;
      default:
        L((x) => box(x, 0, 0, w, dd, 0.03, "#888", {}));
    }
    return res;
  }

  // js/render/fx.js
  var PX2 = window.PIXI;
  function canvasTex(w, h, fn) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d");
    fn(x, w, h);
    return PX2.Texture.from(c);
  }
  function puffTex(seed) {
    const r = new RNG(seed);
    return canvasTex(128, 128, (x) => {
      for (let i = 0; i < 26; i++) {
        const cx = 64 + r.gauss() * 16, cy = 64 + r.gauss() * 16, rr2 = r.range(14, 34);
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr2);
        g.addColorStop(0, "rgba(255,255,255,0.22)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
      }
    });
  }
  var radial = (stops) => canvasTex(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 31);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  });
  var FX = class {
    constructor(game2) {
      this.g = game2;
      const R2 = game2.renderer;
      this.R = R2;
      this.T = {
        puff: [puffTex(1), puffTex(2), puffTex(3)],
        soft: radial([[0, "rgba(255,255,255,1)"], [0.4, "rgba(255,255,255,0.5)"], [1, "rgba(255,255,255,0)"]]),
        spark: canvasTex(32, 8, (x) => {
          const g = x.createLinearGradient(0, 0, 32, 0);
          g.addColorStop(0, "rgba(255,200,120,0)");
          g.addColorStop(0.7, "rgba(255,230,170,0.9)");
          g.addColorStop(1, "rgba(255,255,230,1)");
          x.fillStyle = g;
          x.fillRect(0, 2, 32, 4);
        }),
        chip: canvasTex(16, 16, (x) => {
          x.fillStyle = "#fff";
          x.beginPath();
          x.moveTo(2, 5);
          x.lineTo(9, 1);
          x.lineTo(15, 7);
          x.lineTo(11, 15);
          x.lineTo(3, 12);
          x.closePath();
          x.fill();
          x.fillStyle = "rgba(0,0,0,0.3)";
          x.fillRect(8, 8, 7, 7);
        }),
        shard: canvasTex(16, 16, (x) => {
          x.fillStyle = "rgba(220,240,245,0.85)";
          x.beginPath();
          x.moveTo(1, 14);
          x.lineTo(8, 1);
          x.lineTo(15, 12);
          x.closePath();
          x.fill();
          x.strokeStyle = "rgba(255,255,255,0.9)";
          x.stroke();
        }),
        drop: radial([[0, "rgba(255,255,255,1)"], [0.6, "rgba(255,255,255,0.9)"], [1, "rgba(255,255,255,0)"]]),
        casing: canvasTex(24, 8, (x) => {
          const g = x.createLinearGradient(0, 0, 0, 8);
          g.addColorStop(0, "#f8dc8a");
          g.addColorStop(0.5, "#c8963a");
          g.addColorStop(1, "#6a4a18");
          x.fillStyle = g;
          x.fillRect(0, 1, 22, 6);
          x.fillStyle = "#5a3a10";
          x.fillRect(0, 1, 3, 6);
        }),
        steelcase: canvasTex(24, 8, (x) => {
          const g = x.createLinearGradient(0, 0, 0, 8);
          g.addColorStop(0, "#b8b088");
          g.addColorStop(0.5, "#6e6a50");
          g.addColorStop(1, "#3a3826");
          x.fillStyle = g;
          x.fillRect(0, 1, 22, 6);
        }),
        mag: canvasTex(48, 18, (x) => {
          x.fillStyle = "#1a1b1d";
          x.fillRect(0, 2, 46, 14);
          x.fillStyle = "#2e3033";
          x.fillRect(2, 4, 42, 4);
        }),
        flash: [0, 1, 2].map((s) => canvasTex(128, 64, (x) => {
          const r = new RNG(s + 9);
          x.translate(10, 32);
          for (let k = 0; k < 7; k++) {
            const a = r.range(-0.55, 0.55), L = r.range(40, 112);
            const g = x.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L);
            g.addColorStop(0, "rgba(255,250,220,1)");
            g.addColorStop(0.35, "rgba(255,190,90,0.85)");
            g.addColorStop(1, "rgba(255,120,30,0)");
            x.strokeStyle = g;
            x.lineWidth = r.range(5, 12);
            x.beginPath();
            x.moveTo(0, 0);
            x.lineTo(Math.cos(a) * L, Math.sin(a) * L);
            x.stroke();
          }
          const g2 = x.createRadialGradient(8, 0, 0, 8, 0, 26);
          g2.addColorStop(0, "rgba(255,255,240,1)");
          g2.addColorStop(1, "rgba(255,200,100,0)");
          x.fillStyle = g2;
          x.fillRect(-20, -32, 80, 64);
        })),
        flame: canvasTex(64, 96, (x) => {
          const g = x.createRadialGradient(32, 64, 2, 32, 56, 40);
          g.addColorStop(0, "rgba(255,250,210,1)");
          g.addColorStop(0.3, "rgba(255,190,70,0.9)");
          g.addColorStop(0.7, "rgba(230,80,20,0.5)");
          g.addColorStop(1, "rgba(120,20,0,0)");
          x.fillStyle = g;
          x.beginPath();
          x.moveTo(32, 4);
          x.bezierCurveTo(58, 40, 60, 80, 32, 94);
          x.bezierCurveTo(4, 80, 6, 40, 32, 4);
          x.fill();
        }),
        foot: canvasTex(24, 48, (x) => {
          x.fillStyle = "rgba(255,255,255,1)";
          x.beginPath();
          x.ellipse(12, 14, 8, 12, 0, 0, TAU);
          x.fill();
          x.beginPath();
          x.ellipse(12, 38, 6.5, 8, 0, 0, TAU);
          x.fill();
          x.fillStyle = "rgba(0,0,0,1)";
          x.globalCompositeOperation = "destination-out";
          for (let k = 0; k < 6; k++) x.fillRect(4, 6 + k * 3.6, 16, 1.4);
          x.fillRect(5, 33, 14, 1.4);
          x.fillRect(5, 37, 14, 1.4);
        }),
        spall: canvasTex(64, 64, (x) => {
          x.fillStyle = "#fff";
          x.beginPath();
          for (let k = 0; k < 22; k++) {
            const a = k / 22 * Math.PI * 2, r = (k % 2 ? 0.55 : 1) * (18 + Math.random() * 13);
            x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
          }
          x.closePath();
          x.globalAlpha = 0.85;
          x.fill();
          x.globalAlpha = 1;
          x.strokeStyle = "rgba(0,0,0,0.35)";
          x.lineWidth = 1.5;
          for (let k = 0; k < 5; k++) {
            const a = Math.random() * 6.28;
            x.beginPath();
            x.moveTo(32, 32);
            x.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28);
            x.stroke();
          }
        }),
        hole: radial([[0, "rgba(10,8,6,1)"], [0.3, "rgba(22,18,14,0.95)"], [0.45, "rgba(60,52,44,0.6)"], [0.6, "rgba(0,0,0,0.15)"], [1, "rgba(0,0,0,0)"]]),
        splat: canvasTex(128, 128, (x) => {
          const r = new RNG(77);
          x.fillStyle = "#fff";
          for (let k = 0; k < 40; k++) {
            const a = r.next() * TAU, d = Math.abs(r.gauss()) * 30, s = r.range(3, 12) * (1 - d / 70);
            x.beginPath();
            x.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, Math.max(1, s), 0, TAU);
            x.fill();
          }
        }),
        pool: canvasTex(128, 128, (x) => {
          const r = new RNG(31);
          x.fillStyle = "#fff";
          x.beginPath();
          for (let k = 0; k <= 24; k++) {
            const a = k / 24 * TAU, d = 44 + r.range(-10, 14);
            k ? x.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d) : x.moveTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d);
          }
          x.fill();
          const g = x.createRadialGradient(54, 54, 0, 64, 64, 60);
          g.addColorStop(0, "rgba(255,255,255,0.35)");
          g.addColorStop(1, "rgba(255,255,255,0)");
          x.globalCompositeOperation = "source-atop";
          x.fillStyle = g;
          x.fillRect(0, 0, 128, 128);
        }),
        scorch: radial([[0, "rgba(10,8,6,0.9)"], [0.6, "rgba(20,16,12,0.5)"], [1, "rgba(20,16,12,0)"]])
      };
      this.pool = [];
      this.live = [];
      this.lights = [];
      this.decalQ = [];
      this.dyn = [];
      this.emitters = [];
      this.drops = [];
      this.decalStage = new PX2.Container();
    }
    // ---------------------------------------------------------- partículas
    spawn(layer, tex2, o) {
      let p = this.pool.pop();
      if (!p) {
        p = { sp: new PX2.Sprite() };
        p.sp.anchor.set(0.5);
      }
      p.sp.texture = tex2;
      p.sp.tint = o.tint ?? 16777215;
      p.sp.blendMode = o.add ? PX2.BLEND_MODES.ADD : PX2.BLEND_MODES.NORMAL;
      p.sp.visible = true;
      Object.assign(p, { x: o.x, y: o.y, z: o.z ?? 0, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life: o.life, max: o.life, s0: o.s0 ?? 0.1, s1: o.s1 ?? o.s0 ?? 0.1, a0: o.a0 ?? 1, a1: o.a1 ?? 0, rot: o.rot ?? rnd(TAU), vr: o.vr ?? 0, drag: o.drag ?? 1, grav: o.grav ?? 0, bounce: o.bounce ?? 0, land: o.land || null, stretch: o.stretch || 0, layer, sx: o.sx ?? 1, sy: o.sy ?? 1, rise: o.rise || 0, wind: o.wind || 0 });
      (layer === "fx" ? this.R.fxPart : layer === "high" ? this.R.highPart : this.R.lowPart).addChild(p.sp);
      this._apply(p);
      this.live.push(p);
      if (this.live.length > 900) this.kill(0);
      return p;
    }
    // transforma el sprite a partir del estado de la partícula (también al nacer: si no, el primer fotograma
    // se dibujaría con la escala por defecto = 1 px de textura por metro)
    _apply(p) {
      const t = 1 - p.life / p.max, s = lerp(p.s0, p.s1, t) * (1 + p.z * 0.05), sp = p.sp, tw = sp.texture.width;
      sp.position.set(p.x, p.y);
      sp.rotation = p.stretch ? Math.atan2(p.vy, p.vx) : p.rot;
      if (p.stretch) {
        const v = Math.hypot(p.vx, p.vy);
        sp.scale.set(Math.max(s, v * p.stretch) / tw, s / sp.texture.height * 2);
      } else sp.scale.set(s / tw * p.sx, s / tw * p.sy);
      sp.alpha = lerp(p.a0, p.a1, t);
      const V2 = this.R.view0, m = 3 + s;
      sp.renderable = !V2 || p.x > V2.x0 - m && p.x < V2.x0 + V2.vw + m && p.y > V2.y0 - m && p.y < V2.y0 + V2.vh + m;
    }
    kill(i) {
      const p = this.live[i];
      p.sp.parent && p.sp.parent.removeChild(p.sp);
      this.live[i] = this.live[this.live.length - 1];
      this.live.pop();
      this.pool.push(p);
    }
    update(dt, time) {
      const wind = this.g.wind || [0.6, 0.15];
      for (let i = this.live.length - 1; i >= 0; i--) {
        const p = this.live[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.kill(i);
          continue;
        }
        const k = Math.pow(p.drag, dt);
        p.vx *= k;
        p.vy *= k;
        p.vx += wind[0] * p.wind * dt;
        p.vy += wind[1] * p.wind * dt;
        p.vz += (p.rise - p.grav) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rot += p.vr * dt;
        if (p.grav && p.z <= 0) {
          p.z = 0;
          if (p.bounce > 0 && Math.abs(p.vz) > 0.6) {
            p.vz = -p.vz * p.bounce;
            p.vx *= 0.55;
            p.vy *= 0.55;
            p.vr *= 0.6;
            if (p.land) p.land(p, false);
          } else {
            if (p.land) p.land(p, true);
            this.kill(i);
            continue;
          }
        }
        this._apply(p);
      }
      for (let i = this.lights.length - 1; i >= 0; i--) {
        const L = this.lights[i];
        L.life -= dt;
        L.mul = clamp(L.life / L.max, 0, 1);
        if (L.life <= 0) this.lights.splice(i, 1);
      }
      for (let i = this.dyn.length - 1; i >= 0; i--) {
        const d = this.dyn[i];
        if (d.update(dt)) {
          this.dyn.splice(i, 1);
        }
      }
      for (const e of this.emitters) e.update(dt, time);
      this.flushDecals();
    }
    light(x, y, z, r, color, int, life, prio = 2) {
      this.lights.push({ x, y, z, r, color, int, life, max: life, prio, mul: 1 });
    }
    // ---------------------------------------------------------- calcos
    decal(tex2, x, y, size, rot, tint, alpha, sx = 1, blend) {
      this.decalQ.push({ tex: tex2, x, y, size, rot, tint, alpha, sx, blend });
    }
    flushDecals() {
      if (!this.decalQ.length) return;
      const st = this.decalStage;
      st.removeChildren();
      for (const d of this.decalQ) {
        const s = new PX2.Sprite(d.tex);
        s.anchor.set(0.5);
        s.position.set(d.x, d.y);
        s.rotation = d.rot;
        s.tint = d.tint;
        s.alpha = d.alpha;
        const k = d.size / d.tex.width;
        s.scale.set(k * d.sx, k);
        if (d.blend) s.blendMode = d.blend;
        st.addChild(s);
      }
      this.R.stampDecal(st);
      for (const c of st.children) c.destroy();
      st.removeChildren();
      this.decalQ.length = 0;
    }
    // ---------------------------------------------------------- disparos
    muzzle(x, y, ang, kind) {
      const tex2 = this.T.flash[Math.random() * 3 | 0], L = kind === "pkm" ? 1 : kind === "g19" ? 0.45 : 0.8;
      const p = this.spawn("fx", tex2, { x: x + Math.cos(ang) * L * 0.42, y: y + Math.sin(ang) * L * 0.42, s0: L, s1: L * 1.1, a0: 1, a1: 0.4, life: 0.045, rot: ang });
      p.sy = 0.6;
      this._apply(p);
      this.spawn("fx", this.T.soft, { x, y, s0: 0.5, s1: 0.8, a0: 0.8, a1: 0, life: 0.05, tint: 16760944 });
      const nt = this.g.night;
      this.light(x, y, 1.35, (kind === "g19" ? 5 : 7) * (nt ? 1.4 : 1), [1, 0.72, 0.38], (kind === "g19" ? 1.6 : 2.2) * (nt ? 2.6 : 1), 0.05, 5);
      for (let k = 0; k < 2; k++) this.spawn("low", this.T.puff[k % 3], { x: x + Math.cos(ang) * 0.4, y: y + Math.sin(ang) * 0.4, vx: Math.cos(ang) * rnd(0.6, 2.2) + rnd(-0.3, 0.3), vy: Math.sin(ang) * rnd(0.6, 2.2) + rnd(-0.3, 0.3), s0: 0.25, s1: rnd(0.9, 1.5), a0: 0.22, a1: 0, life: rnd(0.8, 1.6), drag: 0.25, tint: 14210252, wind: 1.2, vr: rnd(-1, 1) });
    }
    casing(x, y, ang, steel, onLand) {
      const a = ang + Math.PI / 2 + rnd(-0.35, 0.25), sp = rnd(2.2, 3.6);
      this.spawn("low", steel ? this.T.steelcase : this.T.casing, {
        x: x + Math.cos(ang) * 0.12,
        y: y + Math.sin(ang) * 0.12,
        z: 1.25,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        vz: rnd(1.2, 2.4),
        grav: 9.8,
        bounce: 0.35,
        s0: 0.026,
        s1: 0.026,
        life: 3,
        vr: rnd(-30, 30),
        drag: 0.6,
        land: (p, final) => {
          if (onLand) onLand(p.x, p.y, final);
          if (final) this.decal(steel ? this.T.steelcase : this.T.casing, p.x, p.y, 0.026, p.rot, 16777215, 0.95);
        }
      });
    }
    magDrop(x, y, ang) {
      this.spawn("low", this.T.mag, { x, y, z: 1, vx: Math.cos(ang) * 0.6 + rnd(-0.3, 0.3), vy: Math.sin(ang) * 0.6 + rnd(-0.3, 0.3), vz: 0.2, grav: 9.8, bounce: 0.2, s0: 0.2, life: 3, vr: rnd(-6, 6), drag: 0.4, land: (p, f) => {
        if (f) {
          this.decal(this.T.mag, p.x, p.y, 0.2, p.rot, 16777215, 1);
          this.g.audio?.oneShot("magdrop", p.x, p.y, 0.8);
        }
      } });
    }
    smokeTrail(x, y) {
      if (Math.random() > 0.3) return;
      this.spawn("low", this.T.puff[Math.random() * 3 | 0], { x, y, s0: 0.15, s1: 0.6, a0: 0.12, a1: 0, life: 1.2, drag: 0.3, tint: 13617858, wind: 1 });
    }
    // ---------------------------------------------------------- impactos
    impact(x, y, z, style, chip, nx, ny, rico) {
      const col = chip || 11577488, back = Math.atan2(ny, nx), hasN = nx || ny;
      const puff = (n, size, a, life, tint, sp = 2.2) => {
        const dk = darken(tint, 0.42);
        for (let k = 0; k < n; k++) {
          const vx = nx * rnd(0.5, sp) + rnd(-0.6, 0.6), vy = ny * rnd(0.5, sp) + rnd(-0.6, 0.6), L = life * rnd(0.7, 1.25);
          if (k < Math.ceil(n / 2)) this.spawn("low", this.T.puff[Math.random() * 3 | 0], { x: x + rnd(-0.03, 0.03), y: y + rnd(-0.03, 0.03), z, vx: vx * 0.8, vy: vy * 0.8, s0: size * 0.3, s1: size * rnd(0.7, 1.1), a0: a * 0.7, a1: 0, life: L * 0.7, drag: 0.15, tint: dk, wind: 0.8, vr: rnd(-1.5, 1.5) });
          this.spawn("low", this.T.puff[Math.random() * 3 | 0], { x: x + rnd(-0.03, 0.03), y: y + rnd(-0.03, 0.03), z, vx, vy, s0: size * 0.3, s1: size * rnd(0.9, 1.5), a0: a, a1: 0, life: L, drag: 0.15, tint, wind: 0.8, vr: rnd(-1.5, 1.5) });
        }
      };
      const darken = (c, k) => ((c >> 16 & 255) * (1 - k) << 16 | (c >> 8 & 255) * (1 - k) << 8 | (c & 255) * (1 - k)) >>> 0;
      const bits = (n, tex2, tint, sp, size, life = 0.8, cone = 1.1) => {
        for (let k = 0; k < n; k++) {
          const a = (hasN ? back : rnd(0, TAU)) + rnd(-cone, cone), v = rnd(sp * 0.3, sp);
          this.spawn("low", tex2, { x, y, z: Math.max(0.05, z), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(0.5, 3), grav: 9.8, bounce: 0.25, s0: size * rnd(0.5, 1.3), life: life + 1.5, vr: rnd(-20, 20), tint, drag: 0.5, land: tex2 === this.T.chip && k % 2 === 0 ? (p, f) => {
            if (f) this.decal(this.T.chip, p.x, p.y, p.s0 * 1.6, p.rot, tint, 0.85);
          } : null });
        }
      };
      const spray = (n, tint, sp, size, a0 = 0.9) => {
        for (let k = 0; k < n; k++) {
          const a = (hasN ? back : rnd(0, TAU)) + rnd(-0.75, 0.75), v = rnd(sp * 0.35, sp);
          this.spawn("low", this.T.drop, { x, y, z: Math.max(0.05, z), vx: Math.cos(a) * v, vy: Math.sin(a) * v, s0: size, s1: size * 0.4, a0, a1: 0, life: rnd(0.12, 0.3), stretch: 0.012, drag: 0.02, tint });
        }
      };
      const flash = (tint, size, a = 0.85) => {
        this.spawn("low", this.T.soft, { x, y, z, s0: size * 0.5, s1: size * 1.5, a0: 0.45, a1: 0, life: 0.5, tint: darken(tint, 0.6), drag: 1 });
        this.spawn("low", this.T.soft, { x, y, z, s0: size * 0.3, s1: size, a0: a, a1: 0, life: 0.3, tint, drag: 1 });
      };
      const sparks = (n) => {
        for (let k = 0; k < n; k++) {
          const a = back + rnd(-1, 1), v = rnd(4, 14);
          this.spawn("fx", this.T.spark, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s0: 0.03, life: rnd(0.06, 0.25), stretch: 0.02, a0: 1, a1: 0, drag: 0.05 });
        }
        this.light(x, y, Math.max(0.3, z), 3, [1, 0.8, 0.5], 2, 0.05, 1);
      };
      const lighten = (c, k) => {
        const r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255, f = (v) => Math.min(255, Math.round(v + (255 - v) * k));
        return f(r) << 16 | f(g) << 8 | f(b);
      };
      switch (style) {
        case "metal":
          sparks(rico ? 12 : 7);
          puff(1, 0.35, 0.18, 0.6, 6974054);
          break;
        case "wood":
          flash(13150328, 0.35, 0.5);
          bits(9, this.T.chip, 10121284, 3.2, 0.06);
          spray(6, 12095592, 5, 0.04);
          puff(1, 0.45, 0.25, 0.9, 10521194);
          break;
        case "glass":
          bits(10, this.T.shard, 14216946, 3, 0.05, 1.2);
          break;
        case "fabric":
          puff(2, 0.35, 0.3, 0.9, 13156528);
          break;
        case "foliage":
          bits(7, this.T.chip, 6978106, 1.5, 0.05, 1.4);
          break;
        case "sand":
          flash(14206106, 0.55, 0.7);
          puff(4, 0.8, 0.5, 1.6, 13152394);
          bits(14, this.T.drop, 12098676, 3.5, 0.035, 0.7);
          spray(12, 13678732, 6, 0.05);
          break;
        case "dirt":
          flash(12099712, 0.5, 0.6);
          puff(4, 0.7, 0.48, 1.4, 10521194);
          bits(10, this.T.chip, 8022608, 3, 0.035, 0.6);
          spray(10, 10126438, 5.5, 0.045);
          break;
        case "paper":
          puff(1, 0.3, 0.2, 0.6, 14209216);
          bits(5, this.T.chip, 13154448, 2, 0.04, 1.2);
          break;
        case "rubber":
          puff(1, 0.25, 0.25, 0.5, 3355443);
          break;
        case "plastic":
          bits(4, this.T.chip, col, 2, 0.03);
          break;
        case "plaster":
          flash(15920868, 0.55, 0.9);
          puff(4, 0.75, 0.6, 1.8, lighten(col, 0.45));
          spray(14, 16052454, 7, 0.05);
          bits(8, this.T.chip, lighten(col, 0.2), 4, 0.045);
          if (rico) sparks(4);
          break;
        case "brick":
          flash(14192752, 0.45, 0.75);
          puff(3, 0.65, 0.55, 1.5, lighten(col, 0.25));
          spray(12, lighten(col, 0.3), 6.5, 0.05);
          bits(11, this.T.chip, col, 4.5, 0.05);
          if (rico) sparks(5);
          break;
        case "adobe":
          flash(14731420, 0.6, 0.85);
          puff(5, 0.85, 0.6, 2.2, lighten(col, 0.3));
          spray(14, lighten(col, 0.35), 6.5, 0.05);
          bits(10, this.T.chip, col, 4, 0.045);
          break;
        case "concrete":
        default:
          flash(lighten(col, 0.55), 0.5, 0.9);
          puff(4, 0.7, 0.55, 1.6, lighten(col, 0.35));
          spray(14, lighten(col, 0.5), 7.5, 0.05);
          bits(12, this.T.chip, col, 4.5, 0.05);
          if (rico || Math.random() < 0.2) sparks(rico ? 6 : 3);
          break;
      }
    }
    // agujero de bala: cráter oscuro con el desconchado de material fresco alrededor (algo exagerado de tamaño
    // para que se lea a la resolución del mapa de calcos, ~24 px/m)
    holeDecal(x, y, style, dx = 0, dy = 0, chip = 11577488) {
      const px = x + dx * 0.035, py = y + dy * 0.035, r = rnd(TAU);
      if (style === "sand" || style === "dirt") {
        this.decal(this.T.soft, px, py, 0.22, 0, 5917236, 0.35);
        this.decal(this.T.hole, px, py, 0.09, r, 8415824, 0.6);
        return;
      }
      if (style === "glass" || style === "foliage" || style === "fabric") return;
      if (style === "metal") {
        this.decal(this.T.hole, px, py, 0.11, r, 10132118, 0.95);
        return;
      }
      const lt = (c, k) => {
        const R2 = c >> 16 & 255, G2 = c >> 8 & 255, B = c & 255, f = (v) => Math.min(255, Math.round(v + (255 - v) * k));
        return f(R2) << 16 | f(G2) << 8 | f(B);
      };
      this.decal(this.T.spall, px, py, rnd(0.2, 0.3), r, lt(chip, style === "wood" ? 0.15 : 0.4), style === "wood" ? 0.55 : 0.8);
      if (dx || dy) this.decal(this.T.spall, x - dx * 0.14 + rnd(-0.05, 0.05), y - dy * 0.14 + rnd(-0.05, 0.05), rnd(0.22, 0.34), rnd(TAU), lt(chip, 0.25), 0.45);
      this.decal(this.T.hole, px, py, rnd(0.11, 0.14), r, 16777215, 0.95);
    }
    blood(x, y, dx, dy, amount = 1) {
      for (let k = 0; k < 10 * amount; k++) {
        const a = Math.atan2(dy, dx) + rnd(-0.5, 0.5), v = rnd(1, 4.5);
        this.spawn("low", this.T.drop, { x, y, z: 1.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(-0.5, 1.5), grav: 9.8, s0: rnd(0.025, 0.05), life: 1, tint: 7997962, land: (p, f) => {
          if (f) this.decal(this.T.drop, p.x, p.y, rnd(0.03, 0.07), 0, 5899782, 0.9);
        } });
      }
      this.spawn("low", this.T.puff[0], { x, y, z: 1.2, vx: dx * 1.2, vy: dy * 1.2, s0: 0.15, s1: 0.5, a0: 0.4, a1: 0, life: 0.35, tint: 9048080, drag: 0.2 });
      const d = rnd(0.4, 1.3);
      this.decal(this.T.splat, x + dx * d, y + dy * d, rnd(0.4, 0.8) * amount, Math.atan2(dy, dx), 5900296, 0.75, 1.6);
    }
    bloodPool(x, y, size = 1.1) {
      const sp = new PX2.Sprite(this.T.pool);
      sp.anchor.set(0.5);
      sp.position.set(x, y);
      sp.tint = 4851206;
      sp.alpha = 0.88;
      sp.rotation = rnd(TAU);
      sp.scale.set(6e-4, 5e-4);
      this.R.lowProps.addChild(sp);
      let t = 0;
      const T3 = 14;
      this.dyn.push({ update: (dt) => {
        t += dt;
        const s = size * Math.min(1, Math.sqrt(t / T3)) / 128 + 5e-4;
        sp.scale.set(s * 1.2, s);
        if (t >= T3) {
          this.decal(this.T.pool, x, y, size, sp.rotation, 4851206, 0.88, 1.2);
          sp.destroy();
          return true;
        }
        return false;
      } });
      this.pools = this.pools || [];
      this.pools.push({ x, y, r: size * 0.5 });
    }
    footprint(x, y, ang, side, bloody) {
      const ox = Math.cos(ang + Math.PI / 2) * 0.1 * side, oy = Math.sin(ang + Math.PI / 2) * 0.1 * side;
      this.decal(this.T.foot, x + ox, y + oy, 0.13, ang + Math.PI / 2, bloody ? 4851720 : 4864550, bloody ? 0.45 * bloody : 0.16);
    }
    glassBreak(x0, y0, x1, y1) {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = Math.max(x1 - x0, y1 - y0);
      for (let k = 0; k < 26; k++) {
        const a = rnd(TAU), v = rnd(0.5, 3.5);
        this.spawn("low", this.T.shard, { x: cx + rnd(-w / 2, w / 2) * (x1 - x0 > y1 - y0 ? 1 : 0.1), y: cy + rnd(-w / 2, w / 2) * (x1 - x0 > y1 - y0 ? 0.1 : 1), z: rnd(1, 2), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(0, 1), grav: 9.8, bounce: 0.15, s0: rnd(0.03, 0.08), life: 2, vr: rnd(-15, 15), tint: 14216946, land: (p, f) => {
          if (f) this.decal(this.T.shard, p.x, p.y, rnd(0.03, 0.07), p.rot, 14216946, 0.8);
        } });
      }
    }
    dustStep(x, y, tint) {
      this.spawn("low", this.T.puff[Math.random() * 3 | 0], { x, y, s0: 0.15, s1: 0.5, a0: 0.18, a1: 0, life: 0.9, drag: 0.4, tint, wind: 0.8 });
    }
    // ---------------------------------------------------------- avisos de la simulación (ver sim/ports.js)
    shake(v) {
      const c = this.R.cam;
      c.shake = Math.max(c.shake, v);
    }
    kick(v) {
      this.R.cam.kick = v;
    }
    // humo del cañón caliente
    barrelSmoke(a, heat, dt) {
      const M = a.mount, L = M ? M.len : 0.85, ox = M ? M.x : a.x, oy = M ? M.y : a.y;
      if (Math.random() >= (heat - 0.45) * dt * 9) return;
      this.spawn("high", this.T.puff[Math.random() * 3 | 0], { x: ox + Math.cos(a.aim) * L * rnd(0.65, 1), y: oy + Math.sin(a.aim) * L * rnd(0.65, 1), z: 1.3, vx: rnd(-0.1, 0.1), vy: rnd(-0.1, 0.1), s0: 0.05, s1: rnd(0.3, 0.55), a0: 0.12 + heat * 0.22, a1: 0, life: rnd(1, 1.8), drag: 0.5, wind: 1.2, tint: 13947596, vr: rnd(-1, 1) });
    }
    // salida de una granada de 40 mm o de un cohete (con su chorro trasero)
    launch(kind, ox, oy, ang) {
      if (kind === "gl") {
        this.dustStep(ox + Math.cos(ang) * 0.8, oy + Math.sin(ang) * 0.8, 10130568);
        return;
      }
      const bx = ox - Math.cos(ang) * 1.2, by = oy - Math.sin(ang) * 1.2;
      for (let k = 0; k < 14; k++) {
        const a = ang + Math.PI + rnd(-0.5, 0.5), sp = rnd(3, 11);
        this.spawn("low", this.T.puff[k % 3], { x: bx, y: by, z: 1.2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.04, s0: 0.4, s1: rnd(1.6, 2.8), a0: 0.6, a1: 0, life: rnd(1.4, 2.6), tint: 12102804, wind: 0.6 });
      }
      this.light(ox, oy, 1.3, 10, [1, 0.7, 0.4], 3, 0.12, 6);
    }
    rocketSmoke(o) {
      this.spawn("high", this.T.puff[Math.random() * 3 | 0], { x: o.x - o.vx * 6e-3, y: o.y - o.vy * 6e-3, z: o.z, s0: 0.15, s1: rnd(0.6, 1.1), a0: 0.45, a1: 0, life: rnd(1, 2), drag: 0.3, tint: 13617856, wind: 1.2 });
      this.light(o.x, o.y, o.z, 5, [1, 0.6, 0.3], 1.5, 0.03, 3);
    }
    // luz, fuego, humo, cascotes y quemado de una explosión
    blast(x, y, z, kind) {
      const fx = this;
      fx.light(x, y, Math.max(0.6, z), 16, [1, 0.72, 0.42], 7, 0.16, 9);
      fx.light(x, y, 1.2, 9, [1, 0.55, 0.25], 2, 0.6, 8);
      for (let k = 0; k < 14; k++) {
        const a = rnd(0, 6.28), v = rnd(1, 6);
        fx.spawn("fx", fx.T.flame, { x: x + rnd(-0.3, 0.3), y: y + rnd(-0.3, 0.3), vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 4e-3, s0: rnd(0.8, 1.6), s1: 0.3, a0: 1, a1: 0, life: rnd(0.12, 0.3), add: true, rot: a });
      }
      for (let k = 0; k < 36; k++) {
        const a = rnd(0, 6.28), v = rnd(12, 30);
        fx.spawn("fx", fx.T.spark, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.05, s0: 0.05, life: rnd(0.1, 0.35), stretch: 0.025, a0: 1, a1: 0, add: true, tint: 16765072 });
      }
      const gm = this.g.world.groundAt(x, y), dust = gm === 0 || gm === 1 || gm === 12 ? 12099706 : 9077880;
      for (let k = 0; k < 20; k++) {
        const a = rnd(0, 6.28), v = rnd(4, 11);
        fx.spawn("low", fx.T.puff[k % 3], { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.03, s0: 0.6, s1: rnd(2.2, 3.6), a0: 0.75, a1: 0, life: rnd(1.5, 3), tint: dust, wind: 0.6, vr: rnd(-1, 1) });
      }
      for (let k = 0; k < 16; k++) fx.spawn("high", fx.T.puff[k % 3], { x: x + rnd(-1, 1), y: y + rnd(-1, 1), vx: rnd(-0.8, 0.8), vy: rnd(-0.8, 0.8), drag: 0.6, s0: 1.2, s1: rnd(4.5, 7), a0: 0.7, a1: 0, life: rnd(5, 9), tint: k < 6 ? 2894375 : 7235420, wind: 1.5, vr: rnd(-0.4, 0.4) });
      for (let k = 0; k < 24; k++) {
        const a = rnd(0, 6.28), v = rnd(2, 9);
        fx.spawn("low", fx.T.chip, { x, y, z: 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(2, 7), grav: 9.8, bounce: 0.2, drag: 0.4, s0: rnd(0.04, 0.1), life: rnd(2, 5), a0: 1, a1: 0.9, tint: 6971992, vr: rnd(-12, 12) });
      }
      fx.decal(fx.T.scorch, x, y, kind === "gl" ? 2.6 : 3.2, rnd(0, 6.28), 0, 0.85);
    }
    // ---------------------------------------------------------- fuego persistente
    fire(x, y, scale = 1) {
      let acc2 = 0, accS = 0;
      this.emitters.push({ update: (dt, t) => {
        acc2 += dt * 26 * scale;
        accS += dt * 5 * scale;
        while (acc2 > 1) {
          acc2--;
          this.spawn("fx", this.T.flame, { x: x + rnd(-0.6, 0.6) * scale, y: y + rnd(-0.4, 0.4) * scale, vx: rnd(-0.2, 0.2), vy: rnd(-0.2, 0.2), s0: rnd(0.35, 0.7) * scale, s1: 0.1, a0: 0.9, a1: 0, life: rnd(0.3, 0.7), rise: 0, wind: 0.6, rot: rnd(TAU), vr: rnd(-2, 2) });
        }
        while (accS > 1) {
          accS--;
          this.spawn("high", this.T.puff[Math.random() * 3 | 0], { x: x + rnd(-0.4, 0.4), y: y + rnd(-0.3, 0.3), vx: rnd(-0.2, 0.2), vy: rnd(-0.2, 0.2), s0: 0.6 * scale, s1: rnd(3, 5.5) * scale, a0: 0.55, a1: 0, life: rnd(5, 8), drag: 0.8, tint: 2762532, wind: 1.6, vr: rnd(-0.4, 0.4) });
        }
        if (Math.random() < dt * 4) this.spawn("fx", this.T.drop, { x: x + rnd(-0.5, 0.5), y, vx: rnd(-1, 1), vy: rnd(-1, 1), s0: 0.03, life: rnd(0.6, 1.4), tint: 16752704, wind: 1.5, a0: 1, a1: 0 });
      } });
    }
  };

  // js/render/rig.js
  var PX3 = window.PIXI;
  var shade = (c, f) => {
    let r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
    r = Math.min(255, r * f) | 0;
    g = Math.min(255, g * f) | 0;
    b = Math.min(255, b * f) | 0;
    return r << 16 | g << 8 | b;
  };
  var GUNS = {
    m4: { len: 84, grip: [17, 3.5], sup: [50, -0.5], mag: [33, 4], col: 1908513, furn: 2763822, optic: [27, 37], light: 1 },
    akm: { len: 88, grip: [22, 3.5], sup: [55, -0.5], mag: [40, 5], col: 2303014, furn: 7029798, curved: 1 },
    ak74: { len: 94, grip: [22, 3.5], sup: [57, -0.5], mag: [41, 5], col: 1974049, furn: 2892838, curved: 1 },
    pkm: { len: 118, grip: [24, 3.5], sup: [52, -1], mag: [40, 9], col: 2237478, furn: 2762276, box: 1 },
    m4gl: { len: 84, grip: [17, 3.5], sup: [60, -0.5], mag: [33, 4], col: 1908513, furn: 2763822, optic: [27, 37], light: 1, gl: 1 },
    m249: { len: 104, grip: [22, 3.5], sup: [58, -1], mag: [36, 8], col: 2105892, furn: 2829615, box: 1 },
    mk14: { len: 92, grip: [24, 3.5], sup: [56, -0.5], mag: [40, 4.5], col: 2763564, furn: 6052430, scope: 1 },
    svd: { len: 122, grip: [25, 3.5], sup: [56, -0.5], mag: [44, 5], col: 2039841, furn: 5913122, scope: 1 },
    rpk: { len: 104, grip: [22, 3.5], sup: [60, -0.5], mag: [40, 6], col: 2303014, furn: 7029798, curved: 1 },
    m1014: { len: 100, grip: [22, 3.5], sup: [58, -0.5], mag: [40, 3], col: 1842463, furn: 2237221 },
    rpg: { len: 120, grip: [40, 3.5], sup: [56, -0.5], mag: [44, 3], col: 3817002, furn: 7029798 },
    g19: { len: 19, grip: [30, 1.5], sup: [31, -1.5], pistol: 1, col: 1776670 }
  };
  function drawGun(g, id, keep) {
    const G2 = GUNS[id];
    if (!keep) g.clear();
    if (G2.pistol) {
      g.beginFill(1118740).drawRoundedRect(22, -1.7, 19, 3.4, 1).endFill();
      g.beginFill(2829616).drawRect(23, -1, 16, 2).endFill();
      g.beginFill(9079430, 0.5).drawRect(39.5, -0.5, 1.2, 1).endFill();
      return;
    }
    const L = G2.len, fu = G2.furn, bc = G2.col;
    if (id === "rpg") {
      g.beginFill(3027492).drawRoundedRect(0, -2.4, 92, 4.8, 1.2).endFill();
      g.beginFill(3817260).drawRect(2, -1.2, 88, 1.4).endFill();
      g.beginFill(G2.furn).drawRoundedRect(30, -3.2, 26, 6.4, 1.4).endFill();
      g.beginFill(1710618).drawRect(40, 2.4, 4, 4).endFill();
      g.beginFill(1710618).drawRect(24, 2.4, 4, 3.5).endFill();
      g.beginFill(2105376).drawRoundedRect(46, -5.8, 10, 3, 0.8).endFill();
      g.beginFill(789516).drawRect(0, -2.8, 3, 5.6).endFill();
      g.beginFill(4870710).drawRect(92, -1.6, 10, 3.2).endFill();
      g.beginFill(4014896).moveTo(101, -4.2).lineTo(114, -3).lineTo(120, 0).lineTo(114, 3).lineTo(101, 4.2).closePath().endFill();
      return;
    }
    if (id === "m1014") {
      g.beginFill(G2.furn).drawRoundedRect(0, -3, 20, 6, 1.6).endFill();
      g.beginFill(921360).drawRect(17, -1.5, 6, 3).endFill();
      g.beginFill(G2.col).drawRoundedRect(21, -2.8, 28, 5.6, 1.2).endFill();
      g.beginFill(657930).drawRect(30, -2.8, 9, 1.2).endFill();
      g.beginFill(2303271).drawRoundedRect(48, -2.6, 18, 5.2, 1.2).endFill();
      g.beginFill(1381911).drawRect(48, 0.4, 46, 2).endFill();
      g.beginFill(273).drawRect(50, -1.4, 50, 1.9).endFill();
      g.beginFill(2763306).drawRect(97, -1.6, 3, 2.4).endFill();
      g.beginFill(1710618).drawRect(38, -3.8, 4, 1.3).endFill();
      return;
    }
    if (id === "m4gl") {
      drawGun(g, "m4", true);
      g.beginFill(2369066).drawRoundedRect(40, 1.4, 30, 5.2, 1.2).endFill();
      g.beginFill(273).drawRect(69, 2.2, 1.6, 3.6).endFill();
      g.beginFill(3816512).drawRect(42, 1.6, 3, 4.8).endFill();
      return;
    }
    if (id === "m249") {
      g.beginFill(fu).drawRoundedRect(0, -3.2, 22, 6.4, 1.8).endFill();
      g.beginFill(bc).drawRoundedRect(22, -3.4, 30, 6.8, 1).endFill();
      g.beginFill(3027252).drawRect(30, -4, 14, 1.2).endFill();
      g.beginFill(2829873).drawRoundedRect(50, -3, 22, 6, 1.4).endFill();
      g.beginFill(273).drawRect(72, -1.1, 28, 2.2).endFill();
      g.beginFill(657930).drawRoundedRect(99, -1.6, 6, 3.2, 0.8).endFill();
      g.lineStyle(1.4, 546).moveTo(74, -1).lineTo(92, -3).moveTo(74, 1).lineTo(92, 3).lineStyle(0);
      g.lineStyle(1.6, 1710618).moveTo(40, -5).quadraticCurveTo(46, -9, 52, -5).lineStyle(0);
      g.beginFill(4870200).drawRoundedRect(31, 3.6, 13, 10, 1.6).endFill();
      g.beginFill(5922886).drawRect(32.5, 5, 10, 1.8).endFill();
      g.lineStyle(1.1, 11899968, 0.9);
      for (let k = 0; k < 4; k++) g.moveTo(34 + k * 2, 3.6).lineTo(34.5 + k * 2, 1);
      g.lineStyle(0);
      return;
    }
    if (id === "mk14") {
      g.beginFill(fu).drawRoundedRect(0, -3.3, 24, 6.6, 1.8).endFill();
      g.beginFill(0, 0.35).drawRect(5, -2, 14, 4).endFill();
      g.beginFill(bc).drawRoundedRect(24, -2.8, 30, 5.6, 1).endFill();
      g.beginFill(3816246).drawRoundedRect(52, -3, 22, 6, 1.4).endFill();
      for (let x = 54; x < 72; x += 3) g.beginFill(2434593).drawRect(x, -3, 1.1, 6).endFill();
      g.beginFill(273).drawRect(74, -1, 14, 2).endFill();
      g.beginFill(657930).drawRoundedRect(87, -1.6, 6, 3.2, 0.8).endFill();
      g.beginFill(1710876).drawRoundedRect(28, -3.8, 22, 7.6, 3).endFill();
      g.beginFill(3824234, 0.85).drawCircle(49.5, 0, 2.2).endFill();
      g.beginFill(1381914).drawRect(G2.mag[0], 2.4, 6, 4).endFill();
      return;
    }
    if (id === "m4") {
      g.beginFill(fu).drawRoundedRect(0, -3, 17, 6, 1.6).endFill();
      g.beginFill(921360).drawRect(14, -1.5, 6, 3).endFill();
      g.beginFill(bc).drawRoundedRect(18, -2.6, 25, 5.2, 1).endFill();
      g.beginFill(3027252).drawRoundedRect(42, -2.9, 25, 5.8, 1.4).endFill();
      for (let x = 44; x < 66; x += 3) g.beginFill(1382170).drawRect(x, -2.9, 1.2, 5.8).endFill();
      g.beginFill(273).drawRect(66, -1, 14, 2).endFill();
      g.beginFill(657930).drawRoundedRect(79, -1.6, 6, 3.2, 0.8).endFill();
      g.beginFill(2764080).drawRoundedRect(G2.optic[0], -3.1, G2.optic[1] - G2.optic[0], 6.2, 1.5).endFill();
      g.beginFill(3889770, 0.9).drawRoundedRect(G2.optic[1] - 2.5, -2, 1.6, 4, 0.6).endFill();
      g.beginFill(2105892).drawRoundedRect(57, -5.2, 7, 2.6, 1).endFill();
      g.beginFill(14213352, 0.8).drawRect(63.4, -4.8, 0.8, 1.8).endFill();
      g.beginFill(1381914).drawRect(G2.mag[0], 2.4, 6, 3).endFill();
    } else if (id === "pkm") {
      g.lineStyle(2.2, 2762790).moveTo(0, -3).lineTo(20, -2).moveTo(0, 3).lineTo(20, 2).lineStyle(0);
      g.beginFill(bc).drawRoundedRect(20, -3.6, 42, 7.2, 1.2).endFill();
      g.beginFill(3815992).drawRect(36, -4.2, 10, 1.2).endFill();
      g.beginFill(1447446).drawRect(62, -1.3, 52, 2.6).endFill();
      for (let x = 64; x < 80; x += 2.2) g.beginFill(2894892).drawRect(x, -1.6, 1, 3.2).endFill();
      g.beginFill(657930).drawRoundedRect(112, -1.9, 7, 3.8, 0.8).endFill();
      g.lineStyle(1.4, 2500134).moveTo(84, -1).lineTo(108, -3).moveTo(84, 1).lineTo(108, 3).lineStyle(0);
      g.beginFill(4081200).drawRoundedRect(31, 4.2, 14, 10, 1.5).endFill();
      g.lineStyle(1.2, 11570492, 0.9).moveTo(38, 4).lineTo(38, 1).lineStyle(0);
    } else if (id === "svd") {
      g.beginFill(fu).drawPolygon([0, -3.2, 24, -2.2, 24, 2.2, 0, 3.4]).endFill();
      g.beginFill(0, 0.45).drawRoundedRect(4, -1.6, 12, 3.2, 1.2).endFill();
      g.beginFill(bc).drawRoundedRect(24, -2.5, 30, 5, 0.8).endFill();
      g.beginFill(fu).drawRoundedRect(54, -2.7, 24, 5.4, 1.6).endFill();
      g.beginFill(1184274).drawRect(78, -0.9, 38, 1.8).endFill();
      g.beginFill(657930).drawRoundedRect(114, -1.4, 8, 2.8, 0.6).endFill();
      g.beginFill(1710876).drawRoundedRect(30, -6.6, 22, 3.6, 1.4).endFill();
      g.beginFill(3824234, 0.8).drawRect(50.6, -6, 1.2, 2.4).endFill();
      g.beginFill(1710876).drawRect(36, -3.4, 4, 1.2).endFill();
      g.beginFill(1776411).drawRect(G2.mag[0], 2.4, 7, 4.4).endFill();
    } else {
      g.beginFill(fu).drawPolygon([0, -3.2, 22, -2.2, 22, 2.2, 0, 3.4]).endFill();
      g.beginFill(921360, 0.5).drawRect(2, -2.6, 2, 5.4).endFill();
      g.beginFill(bc).drawRoundedRect(22, -2.6, 27, 5.2, 0.8).endFill();
      g.beginFill(fu).drawRoundedRect(48, -2.8, 18, 5.6, 1.6).endFill();
      g.beginFill(1184274).drawRect(66, -1, L - 70, 2).endFill();
      g.beginFill(1579290).drawRect(L - 8, -1.6, 4, 3.2).endFill();
      g.beginFill(657930).drawRect(L - 4, -1.3, 4.5, 2.6).endFill();
      g.beginFill(1776411).drawPolygon([G2.mag[0], 2.4, G2.mag[0] + 7, 2.4, G2.mag[0] + 9, 7.8, G2.mag[0] + 2, 7.2]).endFill();
      g.beginFill(3815994, 0.7).drawRect(30, -3, 6, 1).endFill();
    }
  }
  function drawHead(g, k) {
    g.clear();
    const t = k.head;
    if (t === "helmet") {
      g.beginFill(shade(k.helm, 0.75)).drawCircle(0, 0, 13.2).endFill();
      g.beginFill(k.helm).drawCircle(-0.8, -0.6, 12.2).endFill();
      if (k.camo) {
        const r = new RNG(5);
        for (let i = 0; i < 18; i++) g.beginFill(r.pick([6181952, 9996902, 4867124]), 0.55).drawEllipse(r.range(-9, 9), r.range(-9, 9), r.range(1.5, 3.5), r.range(1, 2.2)).endFill();
      }
      g.beginFill(16777215, 0.12).drawEllipse(-3, -4, 6, 4).endFill();
      g.lineStyle(1.2, 2762274, 0.7).moveTo(-10, -6).lineTo(10, -6).moveTo(-10, 6).lineTo(10, 6).lineStyle(0);
      g.beginFill(1447446).drawRoundedRect(10, -3.2, 4.5, 6.4, 1.2).endFill();
      if (k.headset) {
        g.beginFill(2434341).drawEllipse(1, -12.6, 4.6, 3.4).drawEllipse(1, 12.6, 4.6, 3.4).endFill();
        g.beginFill(1710618).drawRect(-1, 12, 2, 7).endFill();
      }
    } else if (t === "cap") {
      g.beginFill(k.skin).drawCircle(0, 0, 11).endFill();
      g.beginFill(k.scarfAcc || 2763306).drawCircle(-1, 0, 10.5).endFill();
      g.beginFill(shade(k.scarfAcc || 2763306, 0.7)).drawRoundedRect(7, -6.5, 8, 13, 4).endFill();
    } else if (t === "beanie") {
      g.beginFill(2763306).drawCircle(0, 0, 11.4).endFill();
      g.lineStyle(0.8, 273, 0.6);
      for (let a = 0; a < 6.28; a += 0.5) g.moveTo(0, 0).lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
      g.lineStyle(0);
    } else if (t === "bare") {
      g.beginFill(k.skin).drawCircle(0, 0, 11).endFill();
      g.beginFill(1380878).drawEllipse(-2.5, 0, 9, 10.5).endFill();
    } else {
      const sc = k.scarf, ac = k.scarfAcc;
      g.beginFill(shade(sc, 0.8)).drawPolygon([-6, -4, -19, -2, -20, 3, -6, 5]).endFill();
      g.beginFill(sc).drawCircle(0, 0, 12.6).endFill();
      g.lineStyle(1, ac, t === "shemagh2" ? 0.9 : 0.6);
      for (let i = -10; i <= 10; i += 3.3) {
        g.moveTo(i, -Math.sqrt(150 - i * i)).lineTo(i, Math.sqrt(150 - i * i));
        g.moveTo(-Math.sqrt(150 - i * i), i).lineTo(Math.sqrt(150 - i * i), i);
      }
      g.lineStyle(0);
      g.beginFill(16777215, 0.1).drawEllipse(-3, -4, 6, 4).endFill();
      g.beginFill(shade(sc, 0.7)).drawEllipse(-2, 9, 6, 3).endFill();
    }
  }
  function drawTorso(g, k, gunId) {
    g.clear();
    if (k.medpack) {
      g.beginFill(shade(k.pack, 0.8)).drawRoundedRect(-27, -16, 20, 32, 5).endFill();
      g.beginFill(k.pack).drawRoundedRect(-26, -14.5, 17, 29, 4).endFill();
      g.beginFill(14210248, 0.9).drawRect(-22, -14.5, 3, 29).endFill();
      g.lineStyle(1.3, shade(k.pack, 0.6)).moveTo(-14, -12).lineTo(-14, 12).lineStyle(0);
    }
    if (k.ammopack) {
      g.beginFill(shade(k.pack, 0.8)).drawRoundedRect(-26, -15, 18, 30, 4).endFill();
      g.beginFill(k.pack).drawRoundedRect(-25, -13.5, 15, 27, 3).endFill();
      for (const y of [-9, 0, 9]) g.beginFill(shade(k.pack, 0.7)).drawRect(-24, y - 3, 13, 5).endFill();
    }
    if (k.pack && !k.medpack && !k.ammopack) {
      g.beginFill(shade(k.pack, 0.8)).drawRoundedRect(-24, -14, 16, 28, 5).endFill();
      g.beginFill(k.pack).drawRoundedRect(-23, -12.5, 13, 25, 4).endFill();
      g.lineStyle(1.3, shade(k.pack, 0.6)).moveTo(-20, -11).lineTo(-20, 11).moveTo(-14, -11).lineTo(-14, 11).lineStyle(0);
    }
    g.beginFill(shade(k.uni, 0.78)).drawEllipse(0, 0, 14.5, 24).endFill();
    g.beginFill(k.uni).drawEllipse(0.5, 0, 13, 22.5).endFill();
    if (k.chestRig) {
      g.lineStyle(2.6, shade(k.vest, 0.7)).moveTo(-11, -12).lineTo(4, 12).moveTo(-11, 12).lineTo(4, -12).lineStyle(0);
      g.beginFill(shade(k.vest, 0.72)).drawRoundedRect(3, -15, 11, 30, 3).endFill();
      g.beginFill(k.vest).drawRoundedRect(3.6, -14.2, 9.6, 28.4, 2.6).endFill();
      for (const y of [-13, -6.4, 0.2, 6.8]) {
        g.beginFill(shade(k.pouch, 0.7)).drawRoundedRect(6.4, y, 7.4, 6, 1.3).endFill();
        g.beginFill(shade(k.pouch, 1.05)).drawRect(7.2, y + 0.6, 5.8, 1.6).endFill();
      }
      if (k.radio) {
        g.beginFill(1973790).drawRoundedRect(-6, -21, 7, 6, 1.5).endFill();
        g.lineStyle(1, 273).moveTo(-3, -21).lineTo(-9, -33).lineStyle(0);
        g.beginFill(2763306).drawCircle(-9, -33, 1).endFill();
      }
    } else if (k.thobe) {
      g.lineStyle(1.2, shade(k.uni, 0.8)).moveTo(8, -3).lineTo(13, 0).lineTo(8, 3).lineStyle(0);
    } else {
      g.beginFill(shade(k.vest, 0.75)).drawRoundedRect(-12, -15.5, 26, 31, 6).endFill();
      g.beginFill(k.vest).drawRoundedRect(-11, -14.5, 24, 29, 5).endFill();
      g.lineStyle(2.4, shade(k.vest, 0.7)).moveTo(-3, -15).lineTo(3, -20).moveTo(-3, 15).lineTo(3, 20).lineStyle(0);
      for (const y of [-10, -3.4, 3.2]) {
        g.beginFill(shade(k.pouch, 0.75)).drawRoundedRect(6.5, y - 0.4, 7.2, 6.4, 1.4).endFill();
        g.beginFill(k.pouch).drawRoundedRect(7, y, 6.2, 5.6, 1.2).endFill();
      }
      g.beginFill(1973790).drawRoundedRect(-8, -21, 8, 6, 1.5).endFill();
      g.lineStyle(1, 273).moveTo(-4, -21).lineTo(-6, -27).lineStyle(0);
      g.beginFill(shade(k.vest, 0.6)).drawRoundedRect(-9, 9, 7, 5, 1).endFill();
      if (k.bando) {
        for (let i = 0; i < 6; i++) {
          const y = -12 + i * 4.6;
          g.beginFill(10255670).drawCircle(-2, y, 1.9).endFill();
          g.beginFill(4870200).drawCircle(-2, y, 1.1).endFill();
        }
      }
    }
  }
  function hull(P) {
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), H = [];
    for (const pass of [P, P.slice().reverse()]) {
      const s = H.length;
      for (const p of pass) {
        while (H.length >= s + 2 && X(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop();
        H.push(p);
      }
      H.pop();
    }
    return H;
  }
  function drawLegs(g, k, ph, amp, crouch, kick = 0, ln = null) {
    if (ln && Math.abs(ln[0]) + Math.abs(ln[1]) > 0.02) {
      g.clear();
      const s2 = Math.sin(ph) * amp, kx2 = crouch ? 9 : 0, sp2 = crouch ? 13 : 11.5, hx2 = ln[0] * 5.9, hy = ln[1] * 5.9;
      for (const sd of [-1, 1]) {
        const w = clamp(sd * ln[1] - sd * ln[0] * 0.8, -1, 1), o = w * 7 + 1, q = Math.hypot(ln[0], ln[1]), fx = 5 + sd * -s2 + kx2 + ln[0] * o, fy = sd * (sp2 + 2.5 * q) + ln[1] * o;
        g.lineStyle({ width: 13, color: shade(k.pants, 0.72), cap: "round" }).moveTo(hx2 - 2, hy + sd * 7).lineTo(fx - 7, fy).lineStyle({ width: 10.5, color: shade(k.pants, 0.88), cap: "round" }).moveTo(hx2 - 2, hy + sd * 7).lineTo(fx - 7, fy).lineStyle(0);
        g.beginFill(k.boot).drawEllipse(fx, fy, 12.5, 5.6).endFill();
        g.beginFill(16777215, 0.07).drawEllipse(fx + 3, fy - 1.5, 6, 2).endFill();
      }
      return;
    }
    g.clear();
    const s = Math.sin(ph) * amp, kx = crouch ? 9 : 0, sp = crouch ? 13 : 11, kk = Math.sin(Math.min(1, kick) * Math.PI) * 34;
    g.beginFill(shade(k.pants, 0.85)).drawEllipse(-2 + s * 0.55 + kx * 0.5, -sp, 11, 7.2).drawEllipse(-2 - s * 0.55 + kx * 0.5 + kk * 0.5, sp, 11 + kk * 0.2, 7.2).endFill();
    g.beginFill(k.boot).drawEllipse(6 + s + kx, -sp, 13.5, 5.8).drawEllipse(6 - s + kx + kk, sp, 13.5, 5.8).endFill();
    g.beginFill(16777215, 0.07).drawEllipse(9 + s + kx, -sp - 1.5, 6, 2).drawEllipse(9 - s + kx + kk, sp - 1.5, 6, 2).endFill();
    if (k.thobe) {
      g.beginFill(shade(k.uni, 0.88)).drawEllipse(-2 + kx * 0.3, 0, 15 + Math.abs(s) * 0.2, 19).endFill();
      g.lineStyle(1, shade(k.uni, 0.75), 0.7).moveTo(-2, -12).lineTo(-2, 12).lineStyle(0);
    } else g.beginFill(shade(k.pants, 0.95)).drawEllipse(-3, 0, 12, 17).endFill();
  }
  var shadowTex = null;
  function getShadowTex() {
    if (shadowTex) return shadowTex;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d");
    const gr = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, "rgba(0,0,0,0.75)");
    gr.addColorStop(0.55, "rgba(0,0,0,0.4)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 128, 128);
    shadowTex = PX3.Texture.from(c);
    return shadowTex;
  }
  var WOUND = { armL: [14, -25], armR: [14, 25], legL: [24, -12], legR: [24, 12], thorax: [7, -3], stomach: [2, 5], head: [8, 0] };
  var Rig = class {
    constructor(kit, gunId) {
      this.lowT = 0;
      this.emberT = 0;
      this.k = kit;
      this.gunId = gunId;
      this.root = new PX3.Container();
      this.root.scale.set(0.01);
      this.shadow = new PX3.Sprite(getShadowTex());
      this.shadow.anchor.set(0.5);
      this.shadow.scale.set(0.95, 0.75);
      this.legs = new PX3.Graphics();
      this.waist = new PX3.Graphics();
      this.upper = new PX3.Container();
      this.torso = new PX3.Graphics();
      this.arms = new PX3.Graphics();
      this.gun = new PX3.Container();
      this.gunG = new PX3.Graphics();
      this.gun.addChild(this.gunG);
      this.head = new PX3.Graphics();
      this.magHand = new PX3.Graphics();
      this.magHand.beginFill(1447446).drawRoundedRect(-3, -1.6, 7, 3.2, 1).endFill();
      this.magHand.visible = false;
      this.fxG = new PX3.Graphics();
      this.upper.addChild(this.torso, this.gun, this.arms, this.magHand, this.head, this.fxG);
      this.root.addChild(this.legs, this.waist, this.upper);
      drawTorso(this.torso, kit, gunId);
      drawHead(this.head, kit);
      drawGun(this.gunG, gunId);
      this.legAng = 0;
      this.ph = 0;
      this.flinch = 0;
      this.deadT = -1;
      this.ads = 0;
      this.sprint = 0;
      this.crouch = 0;
    }
    setGun(id) {
      if (id !== this.gunId) {
        this.gunId = id;
        drawGun(this.gunG, id);
      }
    }
    // a: { x, y, aim, vx, vy, crouch, ads, sprint, reload (0..1 o -1), empty, recoil, dead, dt,
    //      act: { type, t (0..1), part, ... } | null, low (arma en bajo/patrulla), blind (fuego a ciegas), hurt (zona herida) }
    update(a) {
      const dt = a.dt, k = this.k, G2 = GUNS[this.gunId], act = a.act;
      this.root.position.set(a.x, a.y);
      if (a.dead) return this.updateDead(a);
      const sp = Math.hypot(a.vx, a.vy);
      this.ads = lerp(this.ads, a.ads ? 1 : 0, Math.min(1, dt * 10));
      this.sprint = lerp(this.sprint, a.sprint ? 1 : 0, Math.min(1, dt * 8));
      this.crouch = lerp(this.crouch, a.crouch ? 1 : 0, Math.min(1, dt * 10));
      const wantLow = (a.low || act && (act.type === "smoke" || act.type === "chat" || act.type === "radio" || act.type === "drag")) && !a.ads ? 1 : 0;
      this.lowT = lerp(this.lowT, wantLow, Math.min(1, dt * 6));
      const moveAng = sp > 0.15 ? Math.atan2(a.vy, a.vx) : a.aim;
      let la = moveAng;
      if (Math.abs(angDiff(moveAng, a.aim)) > 2) la = moveAng + Math.PI;
      const lnx = (a.leanX || 0) * 100, lny = (a.leanY || 0) * 100, ln = Math.hypot(lnx, lny);
      let step3 = 0;
      if (ln > 3 && sp < 0.15) {
        const df = Math.abs(angDiff(a.aim, this.legAng));
        if (df > 0.95) this.turnT = true;
        else if (df < 0.2) this.turnT = false;
        if (this.turnT) {
          this.legAng += clamp(angDiff(a.aim, this.legAng), -dt * 5.5, dt * 5.5);
          this.ph += dt * 11;
          step3 = 5;
        }
      } else {
        this.turnT = false;
        this.legAng += angDiff(la, this.legAng) * Math.min(1, dt * 10);
      }
      const lc = Math.cos(this.legAng), ls = Math.sin(this.legAng), lnl = [(lnx * lc + lny * ls) / 42, (-lnx * ls + lny * lc) / 42];
      this.ph += sp * dt * (this.crouch > 0.5 ? 5.5 : 3.9);
      const kick = act && act.type === "kick" ? act.t : 0;
      this.legs.rotation = this.legAng;
      drawLegs(this.legs, k, this.ph, Math.max(step3, clamp(sp / 2.2, 0, 1) * (this.crouch > 0.5 ? 9 : 13)), this.crouch > 0.5, kick, lnl);
      this.flinch *= Math.max(0, 1 - dt * 7);
      const sway = Math.sin(this.ph) * 0.05 * clamp(sp / 3, 0, 1);
      this.upper.rotation = a.aim + sway * (1 - this.ads) + this.sprint * Math.sin(this.ph) * 0.07 + this.flinch * 0.6 + (kick ? -Math.sin(kick * Math.PI) * 0.15 : 0);
      this.upper.scale.set(1 - this.crouch * 0.07);
      this.upper.position.set(this.crouch * 5 - (kick ? Math.sin(kick * Math.PI) * 5 : 0), 0);
      const wg = this.waist;
      wg.clear();
      let hlx = 0, hly = 0, glx = 0, gly = 0;
      if (ln > 0.5) {
        const ca = Math.cos(a.aim), sa = Math.sin(a.aim), fw = lnx * ca + lny * sa, sd = -lnx * sa + lny * ca, q = Math.min(1, ln / 42), sc = 1 - this.crouch * 0.07;
        const px = lnx * 0.14, py = lny * 0.14, ux = this.upper.x + lnx * 0.56, uy = this.upper.y + lny * 0.56;
        this.upper.position.set(ux, uy);
        this.upper.scale.set(sc * (1 - 0.12 * Math.abs(fw) / 42), sc * (1 - 0.2 * Math.abs(sd) / 42));
        hlx = fw * 0.36;
        hly = sd * 0.36;
        glx = fw * 0.2;
        gly = sd * 0.2;
        const el = (x, y, rx, ry, r) => {
          const o = [], c = Math.cos(r), s = Math.sin(r);
          for (let i = 0; i < 20; i++) {
            const t = i / 20 * 6.28318, ex = Math.cos(t) * rx, ey = Math.sin(t) * ry;
            o.push([x + ex * c - ey * s, y + ex * s + ey * c]);
          }
          return o;
        };
        const at = (t, d) => {
          const r = this.legAng + angDiff(a.aim, this.legAng) * t;
          return el(px + (ux - px) * t, py + (uy - py) * t, 10.5 + t * 1.5 - d, 14.5 + t * 4.5 - d, r);
        };
        const shape = (t0, t1, d, col, al = 1) => wg.beginFill(col, al).drawPolygon(hull(at(t0, d).concat(at(t1, d))).flat()).endFill();
        const ves = k.vest ?? k.uni;
        shape(0, 1, -1, shade(k.uni, 0.6));
        shape(0, 1, 0.6, shade(k.uni, 0.86));
        shape(0, 0.1, 0, shade(k.pants, 0.55));
        shape(0, 0.02, 1.2, shade(k.pants, 0.9));
        shape(0.5, 1, -0.6, shade(ves, 0.55));
        shape(0.56, 1, 0.8, shade(ves, 0.84));
        shape(0.1, 0.95, 7.5, 16777215, 0.06 * q);
      }
      const fx = this.fxG;
      fx.clear();
      this.gun.scale.set(1, 1);
      this.upperTwist = 0;
      let gx = 2 - this.ads * 1 + this.sprint * 1, gy = 5 - this.ads * 3.5 + this.sprint * 6, gr = -this.sprint * 0.85, rec = a.recoil || 0;
      if (G2.pistol) {
        gx = 0;
        gy = 0;
        gr = -this.sprint * 0.6;
      }
      this.gun.scale.x = 1 - this.sprint * 0.2;
      const lw = this.lowT;
      gr += lw * 0.62;
      gx -= lw * 3;
      gy += lw * 4;
      if (a.blind) {
        gx += 9;
        gy -= 2;
        gr += (Math.random() - 0.5) * 0.2;
      }
      gx -= rec * 4.5;
      gr += (Math.random() - 0.5) * rec * 0.06;
      let sup = [G2.sup[0], G2.sup[1]], grip = [G2.grip[0], G2.grip[1]];
      this.magHand.visible = false;
      if (a.gl) sup = [50, 4.5];
      const head = [2 + this.ads * 1.5, this.ads * 2.2];
      let headRot = this.ads * 0.12;
      let freeL = null, freeR = null;
      if (a.reload >= 0) {
        const t = a.reload;
        gr += Math.sin(Math.min(1, t * 3) * Math.PI / 2) * 0.35 * (t < 0.9 ? 1 : (1 - t) * 10);
        gy += 2;
        const mw = [G2.mag[0] + 3, G2.mag[1] + 2], pouch = [6 - gx, -10 - gy];
        if (t < 0.18) sup = lerp2(G2.sup, mw, t / 0.18);
        else if (t < 0.45) {
          const u = (t - 0.18) / 0.27;
          sup = lerp2(mw, pouch, Math.sin(u * Math.PI / 2));
        } else if (t < 0.7) {
          const u = (t - 0.45) / 0.25;
          sup = lerp2(pouch, mw, u);
          this.magHand.visible = true;
        } else if (t < 0.82 || !a.empty) {
          const u = clamp((t - 0.7) / 0.12, 0, 1);
          sup = lerp2(mw, G2.sup, a.empty ? 0 : u);
        } else {
          const u = (t - 0.82) / 0.18;
          const ch = G2.pistol ? [26, 0] : [this.gunId === "m4" ? 16 : 40, -4];
          sup = lerp2(mw, ch, Math.sin(Math.min(1, u * 2) * Math.PI / 2));
          if (u > 0.5) sup = lerp2(ch, G2.sup, (u - 0.5) * 2);
        }
        if (this.magHand.visible) {
          this.magHand.position.set(gx + sup[0], gy + sup[1] + 2);
          this.magHand.rotation = gr;
        }
      }
      const sling = () => {
        gx = 3;
        gy = 9;
        gr = 0.32;
        this.gun.scale.set(0.42, 1);
      };
      if (act) {
        const t = act.t;
        if (act.type === "bandage") {
          sling();
          const W = WOUND[act.part] || WOUND.thorax, om = t * 14, r = 6.5 * (t < 0.85 ? 1 : (1 - t) / 0.15);
          const wrap = [W[0] + Math.cos(om) * r, W[1] + Math.sin(om) * r * 0.7], hold = [W[0] - 3, W[1] + (W[1] > 0 ? -5 : 5)];
          if (act.part === "armL") {
            freeL = [26, -27];
            freeR = wrap;
          } else if (act.part === "armR") {
            freeR = [26, 27];
            freeL = wrap;
          } else {
            freeL = hold;
            freeR = wrap;
          }
          head[0] += W[0] * 0.12;
          head[1] += W[1] * 0.12;
          headRot = Math.atan2(W[1], W[0] + 20) * 0.4;
          const band = clamp(t * 1.2, 0, 1);
          fx.beginFill(15262938, 0.35 + band * 0.6).drawRoundedRect(W[0] - 6, W[1] - 4.5, 12 * band + 1, 9, 3).endFill();
          fx.beginFill(11549226, 0.25 * (1 - band)).drawCircle(W[0], W[1], 3).endFill();
          if (t < 0.85) fx.beginFill(15921128).drawRoundedRect(wrap[0] - 3, wrap[1] - 2.5, 6, 5, 2).endFill();
        } else if (act.type === "aid") {
          sling();
          const W = [34, 0], om = t * 13, r = 7 * (t < 0.85 ? 1 : (1 - t) / 0.15);
          freeR = [W[0] + Math.cos(om) * r, W[1] + Math.sin(om) * r];
          freeL = [W[0] - 2, W[1] - 7];
          head[0] += 4;
          if (t < 0.85) fx.beginFill(15921128).drawRoundedRect(freeR[0] - 3, freeR[1] - 2.5, 6, 5, 2).endFill();
        } else if (act.type === "door") {
          const u = Math.sin(Math.min(1, t * 1.6) * Math.PI);
          freeL = lerp2(G2.sup, [50, -6], u);
          gr += u * 0.25;
          gy += u * 3;
        } else if (act.type === "glswap") {
          const u = Math.sin(t * Math.PI);
          gr += u * 0.12;
          gy += u * 2.5;
        } else if (act.type === "switch") {
          const u = Math.sin(t * Math.PI);
          gr += u * 1.1;
          gx -= u * 8;
          gy += u * 10;
          this.gun.scale.set(1 - u * 0.45, 1);
        } else if (act.type === "smoke") {
          const c = (act.cyc || 0) % 1, up = c < 0.22 ? Math.sin(c / 0.22 * Math.PI) : 0;
          freeL = lerp2([8, -27], [13, -3], up);
          this.emberT += dt;
          const glow = 0.55 + up * 0.45 + Math.sin(this.emberT * 9) * 0.05;
          fx.beginFill(15921128).drawRect(freeL[0] + 3, freeL[1] - 0.6, 4, 1.2).endFill();
          fx.beginFill(16742954, glow).drawCircle(freeL[0] + 7.4, freeL[1], 1.3 + up * 0.5).endFill();
          fx.beginFill(16751162, glow * 0.25).drawCircle(freeL[0] + 7.4, freeL[1], 3.2).endFill();
          headRot = up * 0.25;
        } else if (act.type === "chat") {
          const c = (act.cyc || 0) * 6.28;
          freeL = [24 + Math.sin(c * 1.7) * 6, -16 + Math.cos(c * 1.3) * 7];
          headRot = Math.sin(c * 0.9) * 0.2;
        } else if (act.type === "radio") {
          freeL = [10, -9];
          fx.beginFill(1842204).drawRoundedRect(8, -13, 6, 8, 1.5).endFill();
          headRot = -0.15;
        } else if (act.type === "throw") {
          gr += 0.55;
          gy += 4;
          const back = [-10, 24], up = [6, 30], fwd = [44, 8];
          freeR = t < 0.42 ? lerp2([G2.grip[0], G2.grip[1] + 2], back, t / 0.42) : t < 0.6 ? lerp2(back, fwd, (t - 0.42) / 0.18) : lerp2(fwd, [G2.grip[0], G2.grip[1]], (t - 0.6) / 0.4);
          freeL = null;
          headRot = t < 0.5 ? 0.12 : -0.1;
          this.upperTwist = t < 0.45 ? -0.35 * (t / 0.45) : -0.35 * Math.max(0, 1 - (t - 0.45) / 0.2);
          if (t < 0.55) {
            fx.beginFill(4080944).drawCircle(freeR[0] + 2, freeR[1], 4).endFill();
            fx.beginFill(10132108).drawRect(freeR[0] + 3, freeR[1] - 3.5, 3.5, 2).endFill();
          }
          if (t < 0.12) fx.beginFill(12105904).drawCircle(G2.sup[0] * 0.4, G2.sup[1] - 6, 1.6).endFill();
        } else if (act.type === "drag") {
          sling();
          freeL = [38, -9];
          freeR = [38, 9];
          head[0] += 3;
        }
      } else if (a.hurt && !a.ads) {
        const W = WOUND[a.hurt] || WOUND.stomach;
        freeL = [W[0] + 1, W[1] - 2];
        gr += 0.35;
        gy += 3;
        fx.beginFill(8002068, 0.6).drawCircle(W[0], W[1], 4).endFill();
      }
      this.gun.visible = !a.mountHands;
      if (a.mountHands) {
        const ur = this.upper.rotation, c0 = Math.cos(-ur), s0 = Math.sin(-ur), L = (p) => {
          const dx = (p[0] - a.x) * 100 - this.upper.x, dy = (p[1] - a.y) * 100;
          return [dx * c0 - dy * s0, dx * s0 + dy * c0];
        };
        const [h1, h2] = a.mountHands;
        this.head.position.set(2, 0);
        this.drawArms([4, 18], L(h2), 1, [4, -18], L(h1), -1);
        return;
      }
      if (this.upperTwist) this.upper.rotation += this.upperTwist;
      gx += glx;
      gy += gly;
      this.gun.position.set(gx, gy);
      this.gun.rotation = gr;
      const sx = this.gun.scale.x, cs = Math.cos(gr), sn2 = Math.sin(gr), T3 = (p) => [gx + p[0] * sx * cs - p[1] * sn2, gy + p[0] * sx * sn2 + p[1] * cs];
      let hr = T3(grip), hl = T3(sup);
      if (act && (act.type === "bandage" || act.type === "aid")) {
        hr = freeR;
        hl = freeL;
      } else {
        if (freeL) hl = freeL;
        if (freeR) hr = freeR;
      }
      this.head.position.set(head[0] + hlx, head[1] + hly);
      this.head.rotation = headRot - this.sprint * angDiff(this.upper.rotation, a.aim);
      this.drawArms([4, 18], hr, 1, [4, -18], hl, -1);
    }
    drawArms(sR, hR, sideR, sL, hL, sideL) {
      const g = this.arms, k = this.k;
      g.clear();
      for (const [s, h, side] of [[sL, hL, sideL], [sR, hR, sideR]]) {
        const dx = h[0] - s[0], dy = h[1] - s[1], d = Math.max(1, Math.hypot(dx, dy)), ux = dx / d, uy = dy / d;
        const slack = Math.sqrt(Math.max(0, 26.5 * 26.5 - d / 2 * (d / 2))), out = Math.min(9, slack * 0.32) * side;
        const e = [s[0] + dx * 0.48 - uy * out, s[1] + dy * 0.48 + ux * out];
        g.lineStyle(10, shade(k.uni, 0.8)).moveTo(s[0], s[1]).lineTo(e[0], e[1]);
        g.lineStyle(8.5, k.uni).moveTo(s[0], s[1]).lineTo(e[0], e[1]).lineTo(h[0], h[1]);
        g.lineStyle(0).beginFill(k.glove).drawCircle(h[0], h[1], 4.3).endFill();
        g.beginFill(shade(k.uni, 1.1), 0.5).drawCircle(e[0], e[1], 3).endFill();
      }
    }
    hit(dir) {
      this.flinch = (Math.random() < 0.5 ? -1 : 1) * 0.5;
    }
    // ---------------------------------------------------------------- muerte: ragdoll procedural
    // o = { ang (dirección de la bala), aim, part, E, vx, vy, crouch, world, x, y }
    die(o) {
      this.deadT = 0;
      this.rag = new Ragdoll(o);
      this.ragG = new PX3.Graphics();
      this.root.addChild(this.ragG);
      this.legs.visible = false;
      this.upper.visible = false;
      this.root.scale.set(0.01);
    }
    updateDead(a) {
      this.waist.clear();
      this.deadT += a.dt;
      const R2 = this.rag;
      if (!R2) return;
      if (!R2.asleep) {
        R2.update(a.dt, (ev) => this.onRagEvent && this.onRagEvent(ev, R2));
        R2.draw(this.ragG, this.k, this.head);
        const c = R2.center();
        this.shadow.alpha = 0.35;
        this.shadow.position.set(this.root.x + c[0], this.root.y + c[1]);
      }
    }
    bodyCenter() {
      if (!this.rag) return [this.root.x, this.root.y];
      const c = this.rag.center();
      return [this.root.x + c[0], this.root.y + c[1]];
    }
  };
  var PT = ["head", "neck", "pelvis", "shL", "shR", "elL", "elR", "hL", "hR", "hipL", "hipR", "knL", "knR", "ftL", "ftR"];
  var IX = Object.fromEntries(PT.map((n, i) => [n, i]));
  var RAD = [0.11, 0.12, 0.13, 0.08, 0.08, 0.05, 0.05, 0.05, 0.05, 0.08, 0.08, 0.06, 0.06, 0.06, 0.06];
  var BONES = [
    ["head", "neck"],
    ["neck", "pelvis"],
    ["neck", "shL"],
    ["neck", "shR"],
    ["shL", "shR"],
    ["shL", "elL"],
    ["elL", "hL"],
    ["shR", "elR"],
    ["elR", "hR"],
    ["pelvis", "hipL"],
    ["pelvis", "hipR"],
    ["hipL", "hipR"],
    ["hipL", "knL"],
    ["knL", "ftL"],
    ["hipR", "knR"],
    ["knR", "ftR"],
    ["shL", "pelvis"],
    ["shR", "pelvis"],
    ["shL", "hipL"],
    ["shR", "hipR"],
    ["shL", "hipR"],
    ["shR", "hipL"]
  ];
  var MINS = [
    ["head", "shL", 0.2],
    ["head", "shR", 0.2],
    ["hipL", "ftL", 0.46],
    ["hipR", "ftR", 0.46],
    ["shL", "hL", 0.22],
    ["shR", "hR", 0.22],
    ["head", "pelvis", 0.62],
    ["ftL", "ftR", 0.14],
    ["knL", "knR", 0.12],
    ["neck", "knL", 0.62],
    ["neck", "knR", 0.62],
    ["head", "knL", 0.8],
    ["head", "knR", 0.8],
    ["neck", "ftL", 0.75],
    ["neck", "ftR", 0.75],
    ["head", "ftL", 0.95],
    ["head", "ftR", 0.95]
  ];
  var MAXS = [["knL", "knR", 0.62], ["ftL", "ftR", 0.86], ["hL", "hR", 1.25]];
  var GROUP = { head: "t", neck: "t", shL: "t", shR: "t", elL: "a", elR: "a", hL: "a", hR: "a", pelvis: "p", hipL: "l", hipR: "l", knL: "l", knR: "l", ftL: "l", ftR: "l" };
  var Ragdoll = class {
    constructor(o) {
      this.W = o.world;
      this.ox = o.x;
      this.oy = o.y;
      this.t = 0;
      this.asleep = false;
      this.still = 0;
      this.events = /* @__PURE__ */ new Set();
      const f = o.aim, cf = Math.cos(f), sf = Math.sin(f), crouch = !!o.crouch;
      const L = crouch ? { head: [0.08, 0, 1.08], neck: [0.04, 0, 0.92], pelvis: [-0.05, 0, 0.55], shL: [0.04, 0.19, 0.9], shR: [0.04, -0.19, 0.9], elL: [0.24, 0.24, 0.72], elR: [0.18, -0.2, 0.78], hL: [0.5, 0.05, 0.85], hR: [0.28, -0.04, 0.82], hipL: [-0.05, 0.1, 0.55], hipR: [-0.05, -0.1, 0.55], knL: [0.35, 0.12, 0.5], knR: [0.3, -0.12, 0.12], ftL: [0.32, 0.13, 0.06], ftR: [-0.12, -0.13, 0.06] } : { head: [0.03, 0, 1.64], neck: [0, 0, 1.44], pelvis: [0, 0, 0.95], shL: [0, 0.19, 1.42], shR: [0, -0.19, 1.42], elL: [0.24, 0.24, 1.22], elR: [0.16, -0.22, 1.2], hL: [0.5, 0.05, 1.32], hR: [0.27, -0.05, 1.28], hipL: [0, 0.1, 0.93], hipR: [0, -0.1, 0.93], knL: [0.04, 0.11, 0.5], knR: [0.04, -0.11, 0.5], ftL: [0.05, 0.12, 0.07], ftR: [0, -0.12, 0.07] };
      if (Math.random() < 0.5) for (const n2 of PT) L[n2] = [L[n2][0], -L[n2][1], L[n2][2]];
      this.rest = PT.map((n2) => L[n2]);
      this.P = PT.map((n2, i) => {
        const l = L[n2];
        const x = l[0] * cf - l[1] * sf, y = l[0] * sf + l[1] * cf;
        return { x, y, z: l[2], px: x, py: y, pz: l[2], r: RAD[i] };
      });
      this.C = BONES.map(([a, b]) => {
        const A = this.P[IX[a]], B = this.P[IX[b]];
        return { a: IX[a], b: IX[b], len: Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) };
      });
      this.M = MINS.map(([a, b, m]) => {
        const A = this.P[IX[a]], B = this.P[IX[b]];
        return { a: IX[a], b: IX[b], min: Math.min(m, Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) * 0.97) };
      });
      this.X = MAXS.map(([a, b, m]) => {
        const A = this.P[IX[a]], B = this.P[IX[b]];
        return { a: IX[a], b: IX[b], max: Math.max(m, Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) * 1.03) };
      });
      this.fa = f;
      this.fa0 = f;
      this.restPelvis = L.pelvis;
      const n = this.normal();
      this.sgn = Math.sign(n[0] * cf + n[1] * sf) || 1;
      const part2 = o.part || "thorax", E = o.E || 0, r = Math.random(), d = [Math.cos(o.ang), Math.sin(o.ang)], fw = [cf, sf], side = [-sf, cf];
      let type;
      if (o.bleed) type = r < 0.6 ? "kneel" : "collapse";
      else if (part2 === "head") type = r < 0.78 ? "collapse" : "thrown";
      else if (part2 === "thorax" || part2 === "stomach") type = E > 2400 ? r < 0.5 ? "thrown" : r < 0.78 ? "stagger" : "collapse" : r < 0.42 ? "stagger" : r < 0.7 ? "kneel" : r < 0.85 ? "thrown" : "collapse";
      else if (part2.startsWith("arm")) type = r < 0.6 ? "spin" : "stagger";
      else type = r < 0.7 ? "kneel" : "spin";
      if (crouch && (type === "stagger" || type === "spin")) type = "collapse";
      this.type = type;
      const run = [o.vx || 0, o.vy || 0], runS = Math.hypot(run[0], run[1]);
      const kick = (name, v, vz = 0) => {
        const p = this.P[IX[name]];
        p.px -= v[0] / 120;
        p.py -= v[1] / 120;
        p.pz -= vz / 120;
      };
      const all = (v, k = 1) => {
        for (const n2 of PT) kick(n2, [v[0] * k, v[1] * k]);
      };
      const mul = (v, k) => [v[0] * k, v[1] * k], add2 = (a, b) => [a[0] + b[0], a[1] + b[1]];
      if (runS > 0.3) all(run, 0.85);
      {
        const ja = Math.random() * 6.283, jm = 0.15 + Math.random() * 0.35;
        for (const n2 of ["head", "neck", "shL", "shR"]) kick(n2, [Math.cos(ja) * jm, Math.sin(ja) * jm]);
      }
      const lin = (t0, t1) => (t) => t < t0 ? 1 : t > t1 ? 0 : 1 - (t - t0) / (t1 - t0);
      const zero = () => 0;
      this.agonal = Math.random() < 0.45;
      this.twT = 0.6 + Math.random();
      switch (type) {
        case "collapse": {
          this.mus = { t: lin(0, 0.18), l: zero, a: zero, p: zero };
          const ra = Math.random() * 6.283, tip = [d[0] * 0.75 + Math.cos(ra) * 0.45, d[1] * 0.75 + Math.sin(ra) * 0.45], tl = Math.hypot(tip[0], tip[1]) || 1;
          tip[0] /= tl;
          tip[1] /= tl;
          kick("head", mul(tip, 1.9), 0.2);
          kick("neck", mul(tip, 1.4));
          kick("shL", mul(tip, 1.15));
          kick("shR", mul(tip, 1.15));
          kick("hL", mul(tip, 1.4));
          kick("hR", mul(tip, 1.4));
          kick("knL", mul(fw, 1.1), -0.7);
          kick("knR", mul(fw, 0.8), -0.7);
          kick("pelvis", mul(tip, -0.35), -0.4);
          break;
        }
        case "thrown": {
          this.mus = { t: lin(0.2, 0.55), l: lin(0.2, 0.5), a: lin(0, 0.06), p: lin(0.05, 0.35) };
          const k = 1.7 + Math.min(1.4, E / 2500);
          for (const n2 of ["head", "neck", "shL", "shR"]) kick(n2, mul(d, k), 0.25);
          kick("pelvis", mul(d, k * 0.45));
          kick("hL", mul(d, k * 1.2));
          kick("hR", mul(d, k * 1.2));
          break;
        }
        case "stagger": {
          this.stag = { v: mul(d, 0.9 + Math.random() * 0.6), T: 0.35 + Math.random() * 0.4 };
          const T3 = this.stag.T;
          this.mus = { t: lin(T3, T3 + 0.22), l: lin(T3, T3 + 0.12), a: lin(T3 * 0.5, T3), p: lin(T3, T3 + 0.1) };
          this.release = () => {
            const b = Math.random() < 0.6 ? d : fw, ra = (Math.random() - 0.5) * 1, dir = [b[0] * Math.cos(ra) - b[1] * Math.sin(ra), b[0] * Math.sin(ra) + b[1] * Math.cos(ra)];
            for (const n2 of ["head", "neck", "shL", "shR"]) kick(n2, mul(dir, 1.5));
            kick("knL", mul(dir, -0.3), -0.3);
          };
          break;
        }
        case "spin": {
          this.spin = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 4);
          this.mus = { t: lin(0.15, 0.45), l: lin(0.1, 0.35), a: lin(0, 0.1), p: lin(0.1, 0.3) };
          const sd = Math.sign(this.spin);
          for (const n2 of ["head", "neck", "shL", "shR"]) kick(n2, add2(mul(side, sd * 0.9), mul(d, 0.5)));
          break;
        }
        case "kneel": {
          this.mus = { t: lin(0.55, 0.8), l: zero, a: lin(0, 0.2), p: zero };
          kick("knL", mul(fw, 0.7 + Math.random() * 0.6), -0.5);
          kick("knR", mul(fw, 0.7 + Math.random() * 0.6), -0.5);
          kick("ftL", mul(fw, -0.4));
          kick("ftR", mul(fw, -0.4));
          this.release = () => {
            const ra = (Math.random() - 0.5) * 1.4, dir = [Math.cos(f + ra) * 0.8 + d[0] * 0.3, Math.sin(f + ra) * 0.8 + d[1] * 0.3];
            for (const n2 of ["head", "neck", "shL", "shR"]) kick(n2, mul(dir, 1.7));
          };
          this.relT = 0.62;
          break;
        }
      }
    }
    // límites de las articulaciones respecto al frente del tronco: rodillas y codos solo se doblan hacia su lado,
    // el muslo no va muy atrás, el brazo no se mete detrás de la espalda y el cuello no se dobla más de ~70°
    limits() {
      const P = this.P, n = this.normal(), nl = Math.hypot(n[0], n[1], n[2]) || 1, f = [n[0] * this.sgn / nl, n[1] * this.sgn / nl, n[2] * this.sgn / nl];
      const push = (p, k) => {
        const dx = f[0] * k, dy = f[1] * k, dz = p.z + f[2] * k < p.r + 4e-3 ? 0 : f[2] * k;
        p.x += dx;
        p.y += dy;
        p.z += dz;
        p.px += dx;
        p.py += dy;
        p.pz += dz;
      };
      const dot2 = (a, b) => (a.x - b.x) * f[0] + (a.y - b.y) * f[1] + (a.z - b.z) * f[2];
      for (const sd of ["L", "R"]) {
        const H = P[IX["hip" + sd]], K = P[IX["kn" + sd]], F2 = P[IX["ft" + sd]], S2 = P[IX["sh" + sd]], E = P[IX["el" + sd]], W = P[IX["h" + sd]];
        const kk = dot2(K, { x: (H.x + F2.x) / 2, y: (H.y + F2.y) / 2, z: (H.z + F2.z) / 2 });
        if (kk < -0.045) push(K, -0.045 - kk);
        const ee = dot2(E, { x: (S2.x + W.x) / 2, y: (S2.y + W.y) / 2, z: (S2.z + W.z) / 2 });
        if (ee > 0.06) push(E, 0.06 - ee);
        const tl = Math.hypot(K.x - H.x, K.y - H.y, K.z - H.z) || 1, th = dot2(K, H);
        if (th < -0.57 * tl) push(K, -0.57 * tl - th);
        const al = Math.hypot(W.x - S2.x, W.y - S2.y, W.z - S2.z) || 1, ah = dot2(W, S2);
        if (ah < -0.45 * al) push(W, -0.45 * al - ah);
      }
      const hd = P[IX.head], nk = P[IX.neck], pv = P[IX.pelvis];
      let ux = nk.x - pv.x, uy = nk.y - pv.y, uz = nk.z - pv.z;
      const ul = Math.hypot(ux, uy, uz) || 1;
      ux /= ul;
      uy /= ul;
      uz /= ul;
      const vx = hd.x - nk.x, vy = hd.y - nk.y, vz = hd.z - nk.z, vl = Math.hypot(vx, vy, vz) || 1, cosA = (vx * ux + vy * uy + vz * uz) / vl;
      if (cosA < 0.34) {
        const k = (0.34 - cosA) * vl;
        hd.x += ux * k;
        hd.y += uy * k;
        hd.z += uz * k;
        hd.px += ux * k;
        hd.py += uy * k;
        hd.pz += uz * k;
      }
    }
    normal() {
      const P = this.P, a = P[IX.shL], b = P[IX.shR], c = P[IX.neck], p = P[IX.pelvis];
      const u = [b.x - a.x, b.y - a.y, b.z - a.z], v = [c.x - p.x, c.y - p.y, c.z - p.z];
      return [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]];
    }
    center() {
      const a = this.P[IX.neck], b = this.P[IX.pelvis];
      return [(a.x + b.x) / 2, (a.y + b.y) / 2];
    }
    update(dt, emit) {
      const h = 1 / 120;
      this.acc = (this.acc || 0) + Math.min(dt, 0.1);
      let n = 0;
      while (this.acc >= h && n < 12) {
        this.step(h, emit);
        this.t += h;
        this.acc -= h;
        n++;
      }
      if (this.agonal && this.t > this.twT && this.t < this.twT + 2.2 && Math.random() < 0.06) {
        const n2 = ["hL", "hR", "ftL", "ftR", "head"][Math.random() * 5 | 0], p = this.P[IX[n2]], k = n2 === "head" ? 0.012 : 0.03;
        p.px += (Math.random() - 0.5) * k * 0.5;
        p.py += (Math.random() - 0.5) * k * 0.5;
        p.pz -= Math.random() * k * 0.3;
        this.still = 0;
      }
      let mv = 0;
      for (const p of this.P) mv = Math.max(mv, Math.abs(p.x - p.px) + Math.abs(p.y - p.py) + Math.abs(p.z - p.pz));
      if (this.t > 1.4 && mv < 8e-4) {
        if (++this.still > 30 && !(this.agonal && this.t < this.twT + 2.2)) {
          this.asleep = true;
          emit("settle");
        }
      } else this.still = 0;
    }
    step(h, emit) {
      const P = this.P, t = this.t, W = this.W, mus = this.mus;
      const sT = mus.t(t), sL = mus.l(t), sA = mus.a(t), sP = mus.p(t);
      if (this.release && !this.released && t > (this.relT ?? (this.stag ? this.stag.T : 99))) {
        this.released = true;
        this.release();
      }
      if (this.spin) {
        this.fa += this.spin * h;
        this.spin *= Math.exp(-h * 3);
      }
      for (const p of P) {
        const onG = p.z <= p.r + 2e-3, fr = onG ? 0.86 : 0.998;
        const vx = (p.x - p.px) * fr, vy = (p.y - p.py) * fr, vz = (p.z - p.pz) * 0.995;
        p.px = p.x;
        p.py = p.y;
        p.pz = p.z;
        p.x += vx;
        p.y += vy;
        p.z += vz - 9.8 * h * h;
      }
      if (this.stag && t < this.stag.T) {
        const k = 1 - t / this.stag.T, dx = this.stag.v[0] * h * k, dy = this.stag.v[1] * h * k;
        for (const p of P) {
          if (PT[P.indexOf(p)].startsWith("ft") && t * 3.2 % 1 < 0.5 === (P.indexOf(p) === IX.ftL)) continue;
          p.x += dx;
          p.y += dy;
          p.px += dx;
          p.py += dy;
        }
      }
      if (sT + sL + sA + sP > 1e-3) {
        const pe = P[IX.pelvis], c = Math.cos(this.fa), s = Math.sin(this.fa), rp = this.restPelvis;
        if (sP > 0) {
          const dz = (rp[2] - pe.z) * sP * 0.35;
          pe.z += dz;
          pe.pz += dz * 0.85;
        }
        for (let i = 0; i < P.length; i++) {
          const g = GROUP[PT[i]], k = g === "t" ? sT : g === "l" ? sL : g === "a" ? sA : 0;
          if (k <= 0) continue;
          const l = this.rest[i], lx = l[0] - rp[0], ly = l[1] - rp[1], lz = l[2] - rp[2];
          const tx = pe.x + lx * c - ly * s, ty = pe.y + lx * s + ly * c, tz = pe.z + lz, p = P[i], kk = k * (g === "l" ? 0.3 : 0.22);
          const ddx = (tx - p.x) * kk, ddy = (ty - p.y) * kk;
          p.x += ddx;
          p.y += ddy;
          p.px += ddx * 0.85;
          p.py += ddy * 0.85;
          if (g !== "l" || PT[i].startsWith("kn")) {
            const ddz = (tz - p.z) * kk;
            p.z += ddz;
            p.pz += ddz * 0.85;
          }
        }
      }
      {
        const jd = 0.05 + 0.16 * Math.exp(-t / 1.6);
        for (const c of this.C) {
          const a = P[c.a], b = P[c.b];
          const rx = b.x - b.px - (a.x - a.px), ry = b.y - b.py - (a.y - a.py), rz = b.z - b.pz - (a.z - a.pz), k = jd * 0.5;
          a.px -= rx * k;
          a.py -= ry * k;
          a.pz -= rz * k;
          b.px += rx * k;
          b.py += ry * k;
          b.pz += rz * k;
        }
      }
      for (let it = 0; it < 8; it++) {
        for (const c of this.C) {
          const a = P[c.a], b = P[c.b];
          const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6, k = (d - c.len) / d * 0.5;
          a.x += dx * k;
          a.y += dy * k;
          a.z += dz * k;
          b.x -= dx * k;
          b.y -= dy * k;
          b.z -= dz * k;
        }
        for (const c of this.M) {
          const a = P[c.a], b = P[c.b];
          const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6;
          if (d >= c.min) continue;
          const k = (d - c.min) / d * 0.5;
          a.x += dx * k;
          a.y += dy * k;
          a.z += dz * k;
          b.x -= dx * k;
          b.y -= dy * k;
          b.z -= dz * k;
        }
        for (const c of this.X) {
          const a = P[c.a], b = P[c.b];
          const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6;
          if (d <= c.max) continue;
          const k = (d - c.max) / d * 0.5;
          a.x += dx * k;
          a.y += dy * k;
          a.z += dz * k;
          b.x -= dx * k;
          b.y -= dy * k;
          b.z -= dz * k;
        }
        if (it % 2 === 1) this.limits();
        for (let i = 0; i < P.length; i++) {
          const p = P[i];
          if (p.z < p.r) {
            if (!this.events.has(i) && p.pz - p.z > 0.01) {
              if (i === IX.neck || i === IX.pelvis) {
                this.events.add(i);
                emit(i === IX.pelvis ? "pelvis" : "chest");
              } else if (i === IX.head) {
                this.events.add(i);
                emit("head");
              }
            }
            p.z = p.r;
          }
          if (W) {
            const ci = W.idx(this.ox + p.x, this.oy + p.y);
            if (ci >= 0 && W.block[ci] && p.z < Math.max(0.9, W.top[ci])) {
              p.x = p.px;
              p.y = p.py;
            }
          }
        }
      }
    }
    // dibujo cenital en cm: piernas, tronco, brazos y cabeza ordenados por altura
    draw(g, k, headG) {
      const P = this.P, S2 = 100, q = (n2) => P[IX[n2]];
      const n = this.normal(), up = n[2] * this.sgn / (Math.hypot(n[0], n[1], n[2]) || 1);
      const items = [];
      const seg3 = (a, b, w, col, zAdd = 0) => items.push({ z: (q(a).z + q(b).z) / 2 + zAdd, f: () => {
        const A = q(a), B = q(b);
        g.lineStyle(w * (1 + A.z * 0.06), col, 1).moveTo(A.x * S2, A.y * S2).lineTo(B.x * S2, B.y * S2);
      } });
      const pants = k.pants, pantsD = shade(k.pants, 0.82), uni = k.uni, uniD = shade(k.uni, 0.8);
      for (const sd of ["L", "R"]) {
        seg3("hip" + sd, "kn" + sd, 13.5, sd === "L" ? pantsD : pants);
        seg3("kn" + sd, "ft" + sd, 11, sd === "L" ? pantsD : pants);
        items.push({ z: q("ft" + sd).z + 0.01, f: () => {
          const K = q("kn" + sd), F2 = q("ft" + sd);
          const a = Math.atan2(F2.y - K.y, F2.x - K.x), len = Math.hypot(F2.x - K.x, F2.y - K.y);
          const bl = 8 + 6 * clamp(1 - len / 0.45, 0, 1);
          g.lineStyle(0).beginFill(k.boot).drawEllipse(F2.x * S2, F2.y * S2, 6.5, 6).endFill();
          g.beginFill(k.boot).drawCircle(F2.x * S2 + Math.cos(a) * bl * 0.4, F2.y * S2 + Math.sin(a) * bl * 0.4, 5.6).endFill();
        } });
        seg3("sh" + sd, "el" + sd, 9.5, sd === "L" ? uniD : uni, 0.02);
        seg3("el" + sd, "h" + sd, 8.5, sd === "L" ? uniD : uni, 0.02);
        items.push({ z: q("h" + sd).z + 0.03, f: () => {
          const H2 = q("h" + sd);
          g.lineStyle(0).beginFill(k.glove).drawCircle(H2.x * S2, H2.y * S2, 4.4).endFill();
        } });
      }
      items.push({ z: (q("neck").z + q("pelvis").z) / 2, f: () => {
        const a = q("shL"), b = q("shR"), ne = q("neck"), pe = q("pelvis"), hl = q("hipL"), hr = q("hipR");
        let sx = ne.x - pe.x, sy = ne.y - pe.y;
        const Ls = Math.hypot(sx, sy);
        if (Ls < 1e-3) {
          sx = Math.cos(this.fa);
          sy = Math.sin(this.fa);
        } else {
          sx /= Ls;
          sy /= Ls;
        }
        const sang = Math.atan2(sy, sx), Wsh = Math.hypot(b.x - a.x, b.y - a.y), Whp = Math.hypot(hr.x - hl.x, hr.y - hl.y);
        const P2 = (t) => [(ne.x + (pe.x - ne.x) * t) * S2, (ne.y + (pe.y - ne.y) * t) * S2];
        const ell = (c, rs, ru, col) => {
          const pts = [];
          for (let k2 = 0; k2 < 18; k2++) {
            const t = k2 / 18 * 6.2832, ls = Math.cos(t) * rs, lu = Math.sin(t) * ru;
            pts.push(c[0] + ls * sx - lu * sy, c[1] + ls * sy + lu * sx);
          }
          g.beginFill(col).drawPolygon(pts).endFill();
        };
        const rect = (c, rs, ru, col, rr2 = 0.25) => {
          const pts = [];
          for (let k2 = 0; k2 < 20; k2++) {
            const t = k2 / 20 * 6.2832, cs = Math.cos(t), sn2 = Math.sin(t);
            const e = 1 - rr2, ls = Math.sign(cs) * Math.pow(Math.abs(cs), e) * rs, lu = Math.sign(sn2) * Math.pow(Math.abs(sn2), e) * ru;
            pts.push(c[0] + ls * sx - lu * sy, c[1] + ls * sy + lu * sx);
          }
          g.beginFill(col).drawPolygon(pts).endFill();
        };
        const C3 = P2(0.28), A = P2(0.72), half = Math.max(8, Wsh * S2 / 2 + 6), halfH = Math.max(7, Whp * S2 / 2 + 6);
        g.lineStyle(0);
        ell(P2(1), 10, halfH, pantsD);
        ell(A, 15, halfH * 0.95 + 1.5, uniD);
        ell(C3, 17, half + 1.5, uniD);
        ell(A, 13.5, halfH * 0.95, uni);
        ell(C3, 15.5, half, uni);
        const V2 = P2(0.45);
        rect(V2, 17.5, half * 0.82, shade(k.vest, 0.72));
        rect(V2, 16, half * 0.76, k.vest);
        if (up > 0) {
          for (const t of [-0.55, 0, 0.55]) {
            const cx = V2[0] - sx * 7 - sy * t * half * 0.9, cy = V2[1] - sy * 7 + sx * t * half * 0.9;
            g.beginFill(shade(k.pouch, 0.78)).drawCircle(cx, cy, 3.8).endFill();
            g.beginFill(k.pouch).drawCircle(cx - 0.6, cy - 0.6, 3).endFill();
          }
        } else if (k.pack) {
          rect(P2(0.42), 13, half * 0.62, shade(k.pack, 0.75));
          rect(P2(0.42), 11.5, half * 0.55, k.pack);
        } else {
          g.lineStyle(2, shade(k.vest, 0.6), 0.9).moveTo(V2[0] + sx * 8 - sy * half * 0.4, V2[1] + sy * 8 + sx * half * 0.4).lineTo(V2[0] + sx * 8 + sy * half * 0.4, V2[1] + sy * 8 - sx * half * 0.4).lineStyle(0);
        }
        const Bt = P2(0.84);
        g.lineStyle(3, 1973272, 0.9).moveTo(Bt[0] - sy * halfH, Bt[1] + sx * halfH).lineTo(Bt[0] + sy * halfH, Bt[1] - sx * halfH).lineStyle(0);
      } });
      items.sort((p, r) => p.z - r.z);
      g.clear();
      for (const it of items) it.f();
      g.lineStyle(0);
      const H = q("head"), N = q("neck");
      headG.visible = true;
      if (headG.parent !== g.parent) g.parent.addChild(headG);
      headG.position.set(H.x * S2, H.y * S2);
      headG.rotation = Math.atan2(H.y - N.y, H.x - N.x);
      headG.scale.set(1 + H.z * 0.05);
      if (up < 0 && !this.flipped) {
        this.flipped = true;
      }
      headG.alpha = 1;
    }
  };
  function lerp2(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  function droppedGun(id) {
    const g = new PX3.Graphics();
    drawGun(g, id);
    const c = new PX3.Container();
    c.addChild(g);
    g.position.set(-(GUNS[id].len || 20) / 2, 0);
    c.scale.set(0.01);
    return c;
  }

  // js/render/views.js
  var PX4 = window.PIXI;
  var gunLook = (a) => {
    const q = a.guns[a.gi];
    return q.w.draw || q.id;
  };
  var ActorView = class {
    constructor(game2, a) {
      this.g = game2;
      this.a = a;
      const R2 = game2.renderer;
      this.rig = new Rig(a.kit, gunLook(a));
      R2.lowActors.addChild(this.rig.root);
      R2.lowShadow.addChild(this.rig.shadow);
      this.rig.shadow.scale.set(85e-4, 68e-4);
      if (a.team === 1) this.rig.root.alpha = 0;
    }
    // muerte: el cuerpo cae (ragdoll), el arma sale despedida y se forma el charco
    fall() {
      const g = this.g, a = this.a, R2 = this.rig, F2 = a.fall;
      if (R2.root.alpha > 0.5) a._seenDead = true;
      R2.root.position.set(a.x, a.y);
      R2.setGun(gunLook(a));
      R2.onRagEvent = (ev, rag) => {
        const [bx, by] = R2.bodyCenter();
        if (ev === "chest") {
          g.audio?.foley("bodyfall", bx, by, 1);
          const gm = g.world.groundAt(bx, by);
          if (gm === GM.SAND || gm === GM.DIRT || gm === GM.RUBBLE) for (let k = 0; k < 3; k++) g.fx.dustStep(bx + rnd(-0.4, 0.4), by + rnd(-0.4, 0.4), 13152394);
        } else if (ev === "pelvis" && rag.type === "kneel") g.audio?.foley("bodyfall", bx, by, 0.45);
        else if (ev === "settle" && !this._pool) {
          this._pool = true;
          g.fx.bloodPool(bx, by, rnd(0.9, 1.5));
        }
      };
      R2.die(Object.assign({ world: g.world, x: a.x, y: a.y }, F2));
      const dg = droppedGun(gunLook(a)), ha = a.aim, fallAng = F2.ang;
      dg.position.set(a.x + Math.cos(ha) * 0.35, a.y + Math.sin(ha) * 0.35);
      dg.rotation = ha + rnd(-0.6, 0.6);
      g.renderer.lowProps.addChild(dg);
      const v = [Math.cos(fallAng) * rnd(0.6, 1.8) + rnd(-0.6, 0.6), Math.sin(fallAng) * rnd(0.6, 1.8) + rnd(-0.6, 0.6)], vr = rnd(-7, 7);
      g.fx.dyn.push({ t: 0, update(dt) {
        this.t += dt;
        const k = Math.max(0, 1 - this.t * 2.2);
        dg.x += v[0] * dt * k;
        dg.y += v[1] * dt * k;
        dg.rotation += vr * dt * k;
        return this.t > 0.6;
      } });
      setTimeout(() => g.audio?.foley("weapondrop", dg.x, dg.y, 0.8), 220);
      setTimeout(() => {
        if (!this._pool) {
          this._pool = true;
          const [bx, by] = R2.bodyCenter();
          g.fx.bloodPool(bx, by, rnd(0.9, 1.5));
        }
      }, 5e3);
    }
    // fuera de la pantalla (con 4 m de margen) no se dibuja ni se anima; un cuerpo cayendo sí se sigue calculando
    render(dt, alpha, V2) {
      const a = this.a, off = V2 && (a.x < V2.x0 - 4 || a.x > V2.x0 + V2.vw + 4 || a.y < V2.y0 - 4 || a.y > V2.y0 + V2.vh + 4);
      this.rig.root.renderable = this.rig.shadow.renderable = !off;
      if (off) {
        this.offT = a.alive ? 1 : (this.offT || 0) + dt;
        if (a.alive || this.offT > 6) return;
      }
      const look = gunLook(a);
      if (look !== this.rig.gunId) this.rig.setGun(look);
      const x = lerp(a.px, a.x, alpha), y = lerp(a.py, a.y, alpha);
      const gun = a.gun;
      this.rig.update({ act: a.act, low: a.low && !a.ads, blind: a.blind, hurt: a.downed && a.lastHit ? a.lastHit.part : null, mountHands: a.mount && a.alive ? a.mount.hands() : null, x, y, leanX: a.leanX || 0, leanY: a.leanY || 0, gl: !!a.glMode, aim: a.aim, vx: a.vx, vy: a.vy, crouch: a.crouch || a.downed, ads: a.ads, sprint: a.sprint && a.speed > 2.5, reload: gun.reload, empty: gun.empty, recoil: gun.recoil, dead: !a.alive, dt });
      this.rig.root.zIndex = a.alive ? 10 + y * 1e-3 : 0;
      const sd = this.g.sunShadow || [0.5, -0.2];
      const sh = this.rig.shadow;
      const h = a.alive ? a.height : 0.25;
      const bc = a.alive ? null : this.rig.bodyCenter();
      sh.position.set((bc ? bc[0] : x) + sd[0] * h * 0.45, (bc ? bc[1] : y) + sd[1] * h * 0.45);
      if (bc) sh.scale.set(0.012, 9e-3);
      sh.alpha = (a.alive ? 0.5 : 0.25) * a.sunlit + 0.12;
      sh.visible = this.rig.root.visible && this.rig.root.alpha > 0.05;
      sh.alpha *= this.rig.root.alpha;
    }
  };
  var tex = (draw, w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"));
    return PX4.Texture.from(c);
  };
  var PROJ_K = { gl: 0.11 / 34, rpg: 0.95 / 48, frag: 0.085 / 32 };
  function drawPKMt(g) {
    g.clear();
    g.lineStyle(2.2, 2499615).moveTo(-26, -3).lineTo(-8, -2).moveTo(-26, 3).lineTo(-8, 2).lineStyle(0);
    g.beginFill(2763564).drawRoundedRect(-30, -4, 6, 8, 1.5).endFill();
    g.beginFill(2303013).drawRoundedRect(-8, -3.8, 42, 7.6, 1.2).endFill();
    g.beginFill(3487546).drawRect(4, -4.4, 12, 1.4).endFill();
    g.beginFill(1513239).drawRect(34, -1.3, 54, 2.6).endFill();
    for (let x = 36; x < 54; x += 2.3) g.beginFill(2894892).drawRect(x, -1.7, 1, 3.4).endFill();
    g.beginFill(723723).drawRoundedRect(86, -1.9, 7.5, 3.8, 0.8).endFill();
    g.lineStyle(1.6, 2763306).moveTo(18, -4).quadraticCurveTo(24, -9, 30, -4).lineStyle(0);
    g.beginFill(4015407).drawRoundedRect(2, 4.4, 16, 12, 1.5).endFill();
    g.beginFill(4871224).drawRect(3.5, 6, 13, 2).endFill();
    g.lineStyle(1.3, 11570492, 0.95);
    for (let k = 0; k < 6; k++) {
      g.moveTo(5 + k * 2, 4.4).lineTo(6 + k * 2, 1);
    }
    g.lineStyle(0);
    g.lineStyle(2.4, 1973790).moveTo(-30, -5).lineTo(-36, -9).moveTo(-30, 5).lineTo(-36, 9).lineStyle(0);
  }
  function drawDShK(g) {
    g.clear();
    g.beginFill(2040352).drawRoundedRect(-24, -5.5, 48, 11, 2).endFill();
    g.beginFill(2895917).drawRect(-20, -6.2, 30, 1.6).endFill();
    g.beginFill(1579545).drawRect(24, -2.2, 92, 4.4).endFill();
    for (let x = 26; x < 62; x += 3.2) g.beginFill(2764075).drawRect(x, -3.2, 1.6, 6.4).endFill();
    g.beginFill(789516).drawRoundedRect(112, -3.6, 11, 7.2, 1.2).endFill();
    g.beginFill(2763306).drawRect(114, -4.2, 2, 8.4).endFill();
    g.lineStyle(1.2, 3815992).drawCircle(70, 0, 6).lineStyle(0);
    g.beginFill(4015407).drawRoundedRect(-6, 5.8, 20, 13, 2).endFill();
    g.beginFill(5002808).drawRect(-4, 7.5, 16, 2).endFill();
    g.lineStyle(1.6, 11899968, 0.95);
    for (let k = 0; k < 6; k++) g.moveTo(-3 + k * 3, 5.8).lineTo(-2 + k * 3, 2);
    g.lineStyle(0);
    g.lineStyle(3, 1710618).moveTo(-24, -5).lineTo(-32, -10).moveTo(-24, 5).lineTo(-32, 10).lineStyle(0);
    g.beginFill(273).drawCircle(-32, -10, 2.4).drawCircle(-32, 10, 2.4).endFill();
    g.beginFill(3817270).drawRoundedRect(14, -26, 5, 52, 1.5).endFill();
    g.beginFill(4870212).drawRect(15, -25, 2, 50).endFill();
    g.beginFill(273).drawRect(14, -2.5, 5, 5).endFill();
  }
  function drawTripod(g, kind) {
    g.clear();
    const L = kind === "dshk" ? 70 : 58, col = 2828838;
    g.lineStyle(kind === "dshk" ? 4 : 3, col);
    for (const a of [Math.PI * 0.62, -Math.PI * 0.62, 0]) g.moveTo(0, 0).lineTo(Math.cos(a) * L * (a === 0 ? 0.8 : 1), Math.sin(a) * L * (a === 0 ? 0.8 : 1));
    g.lineStyle(0);
    g.beginFill(1842202).drawCircle(0, 0, kind === "dshk" ? 7 : 5).endFill();
    if (kind === "dshk") {
      g.beginFill(3092010).drawCircle(-56, 0, 9).endFill();
      g.beginFill(3947318).drawCircle(-56, 0, 6).endFill();
    }
  }
  var EmplacementView = class {
    constructor(game2, M) {
      const R2 = game2.renderer;
      this.M = M;
      this.base = new PX4.Graphics();
      drawTripod(this.base, M.kind);
      this.base.scale.set(0.01);
      this.base.position.set(M.x, M.y);
      this.base.rotation = M.dir;
      R2.lowProps.addChild(this.base);
      this.body = new PX4.Container();
      this.gfx = new PX4.Graphics();
      (M.kind === "dshk" ? drawDShK : drawPKMt)(this.gfx);
      this.body.addChild(this.gfx);
      this.body.scale.set(0.01);
      this.body.position.set(M.x, M.y);
      this.body.zIndex = 30;
      R2.lowActors.addChild(this.body);
    }
    render() {
      const M = this.M, k = M.recoil;
      this.body.rotation = M.aim + (Math.random() - 0.5) * k * 0.015;
      this.body.position.set(M.x - Math.cos(M.aim) * k * 0.02, M.y - Math.sin(M.aim) * k * 0.02);
    }
  };
  var DoorView = class {
    constructor(game2, d) {
      this.d = d;
      const tex2 = PX4.Texture.from(paintDoor(d.kind, d.mat, d.w));
      const sp = new PX4.Sprite(tex2);
      sp.scale.set(1 / TPPM);
      if (d.kind === "shutter") {
        sp.anchor.set(0, 0.5);
        sp.position.set(d.hinge[0], d.hinge[1]);
        sp.rotation = d.base;
      } else {
        sp.anchor.set(0.04 / (d.w + 0.08), 0.5);
        sp.position.set(d.hinge[0], d.hinge[1]);
        sp.rotation = d.base;
      }
      this.sp = sp;
      game2.renderer.lowTop.addChild(sp);
      this.render(true);
    }
    render(force) {
      const d = this.d, sp = this.sp;
      if (!force && d.ang === this.ang) return;
      this.ang = d.ang;
      if (d.kind === "shutter") {
        sp.scale.x = 1 / TPPM * (1 - d.ang * 0.96);
        sp.alpha = 1 - d.ang * 0.5;
      } else sp.rotation = d.base + d.swing * d.ang * (d.kind === "gate" ? 1.65 : 1.6);
    }
  };
  var Views = class {
    constructor(game2) {
      this.g = game2;
      this.actors = [];
      this.doors = [];
      this.emps = [];
      this.proj = /* @__PURE__ */ new Map();
      this.piles = /* @__PURE__ */ new Map();
      this.T = {
        frag: tex((x) => {
          const gr = x.createRadialGradient(13, 13, 2, 16, 16, 15);
          gr.addColorStop(0, "#7d8560");
          gr.addColorStop(1, "#2e3322");
          x.fillStyle = gr;
          x.beginPath();
          x.arc(16, 16, 13, 0, 6.3);
          x.fill();
          x.fillStyle = "#9a9a8c";
          x.fillRect(22, 10, 8, 4);
        }, 32, 32),
        rpg: tex((x) => {
          x.fillStyle = "#4a5236";
          x.fillRect(0, 9, 26, 6);
          x.fillStyle = "#3a3f2a";
          x.beginPath();
          x.moveTo(26, 4);
          x.lineTo(40, 9);
          x.lineTo(46, 12);
          x.lineTo(40, 15);
          x.lineTo(26, 20);
          x.fill();
          x.fillStyle = "#2a2a2a";
          x.fillRect(0, 6, 4, 12);
        }, 48, 24),
        gl: tex((x) => {
          x.fillStyle = "#c9a24a";
          x.fillRect(0, 6, 20, 12);
          x.fillStyle = "#4a4e3a";
          x.beginPath();
          x.ellipse(22, 12, 10, 6, 0, 0, 6.3);
          x.fill();
        }, 34, 24)
      };
      game2.events.on("spawn", (a) => this.addActor(a));
      game2.events.on("flinch", (a, ang) => a.rig && a.rig.hit(ang));
      game2.events.on("fall", (a) => a.view && a.view.fall());
      game2.events.on("box", (b) => this.pile(b));
      game2.events.on("boxGone", (b) => {
        const s = this.piles.get(b);
        if (s) {
          s.destroy();
          this.piles.delete(b);
        }
      });
      game2.events.on("leave", (a) => {
        if (!a.rig) return;
        a.rig.root.visible = false;
        a.rig.shadow.visible = false;
        a.rig.root.renderable = false;
      });
    }
    // a.rig queda a mano de la interfaz (transparencia al verlo o perderlo de vista); la simulación no lo usa
    addActor(a) {
      if (a.view) return;
      a.view = new ActorView(this.g, a);
      a.rig = a.view.rig;
      this.actors.push(a.view);
    }
    addDoors(list) {
      for (const d of list) this.doors.push(new DoorView(this.g, d));
    }
    addEmplacement(M) {
      this.emps.push(new EmplacementView(this.g, M));
    }
    render(dt, alpha) {
      const V2 = this.g.renderer.view0;
      for (const v of this.actors) if (!v.a.gone) v.render(dt, alpha, V2);
      for (const v of this.doors) v.render();
      for (const v of this.emps) v.render();
      this.renderProjectiles();
    }
    // montones de objetos en el suelo
    pile(b) {
      if (b.kind !== "pile") return;
      if (!this.T.pile) this.T.pile = tex((k) => {
        k.fillStyle = "rgba(0,0,0,0.35)";
        k.beginPath();
        k.ellipse(25, 27, 18, 12, 0, 0, 7);
        k.fill();
        k.fillStyle = "#5d5640";
        k.beginPath();
        k.ellipse(24, 24, 15, 10, 0.3, 0, 7);
        k.fill();
        k.fillStyle = "#4a4434";
        k.fillRect(14, 18, 18, 6);
        k.fillStyle = "#2a2a28";
        k.fillRect(20, 26, 16, 5);
      }, 48, 48);
      const s = new PX4.Sprite(this.T.pile);
      s.anchor.set(0.5);
      s.scale.set(0.9 / 48);
      s.position.set(b.x, b.y);
      s.rotation = rnd(0, 6);
      this.g.renderer.lowProps.addChild(s);
      this.piles.set(b, s);
    }
    renderProjectiles() {
      const g = this.g, R2 = g.renderer, sd = g.sunShadow || [0.5, -0.2], soft = g.fx.T.soft;
      for (const [o, v] of this.proj) if (o.gone) {
        v.sp.destroy();
        v.sh.destroy();
        this.proj.delete(o);
      }
      for (const o of g.explosives.list) {
        let v = this.proj.get(o);
        if (!v) {
          v = { sp: new PX4.Sprite(this.T[o.kind] || this.T.frag), sh: new PX4.Sprite(soft) };
          v.sp.anchor.set(0.5);
          v.sh.anchor.set(0.5);
          v.sh.tint = 0;
          v.sh.scale.set(0.12 / soft.width);
          R2.fxPart.addChild(v.sp);
          R2.lowShadow.addChild(v.sh);
          this.proj.set(o, v);
        }
        const flat = o.kind === "gl" || o.kind === "rpg";
        v.sp.position.set(o.x, o.y);
        v.sp.rotation = flat ? Math.atan2(o.vy, o.vx) : o.t * 9;
        v.sp.scale.set((PROJ_K[o.kind] || PROJ_K.frag) * (1 + o.z * 0.08));
        v.sh.position.set(o.x + sd[0] * o.z, o.y + sd[1] * o.z);
        v.sh.alpha = 0.35 / (1 + o.z * 0.3);
      }
    }
  };

  // js/audio/speech.js
  var VSR = 22050;
  var TAU2 = Math.PI * 2;
  function rng(seed) {
    let s = seed >>> 0 || 1;
    const f = () => {
      s ^= s << 13;
      s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5;
      s >>>= 0;
      return s / 4294967296;
    };
    f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    f.w = (o) => {
      let t = 0;
      for (const k in o) t += o[k];
      let x = f() * t;
      for (const k in o) {
        x -= o[k];
        if (x <= 0) return k;
      }
      return Object.keys(o)[0];
    };
    return f;
  }
  var hash = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  var V = {
    a: [740, 1240, 2550, 3500],
    aa: [700, 1480, 2560, 3550],
    A: [700, 1050, 2500, 3400],
    e: [480, 1850, 2550, 3500],
    i: [290, 2250, 3e3, 3700],
    ii: [280, 2300, 3050, 3700],
    o: [500, 880, 2450, 3400],
    u: [330, 860, 2300, 3300],
    uu: [310, 800, 2250, 3300],
    "@": [520, 1450, 2500, 3500],
    I: [410, 1950, 2550, 3600],
    U: [440, 1050, 2350, 3350],
    E: [600, 1750, 2500, 3500],
    ae: [660, 1720, 2420, 3450],
    O: [580, 900, 2450, 3400],
    V: [620, 1220, 2500, 3450]
  };
  var DIPH = { ai: ["a", "i"], ei: ["e", "I"], ou: ["o", "U"], au: ["a", "U"] };
  var C = {
    p: { t: "stop", b: [900, 0.7, 0.5], loc: 800 },
    b: { t: "stop", v: 1, b: [900, 0.7, 0.35], loc: 800 },
    t: { t: "stop", b: [4200, 0.8, 0.7], loc: 1800 },
    d: { t: "stop", v: 1, b: [3800, 0.8, 0.45], loc: 1700 },
    k: { t: "stop", b: [2200, 1.4, 0.7], loc: 1700 },
    g: { t: "stop", v: 1, b: [2e3, 1.4, 0.45], loc: 1600 },
    q: { t: "stop", b: [1150, 1.6, 0.85], loc: 1e3, low: 1 },
    "'": { t: "glot" },
    f: { t: "fric", n: [6500, 0.6, 0.18] },
    v: { t: "fric", v: 1, n: [6e3, 0.6, 0.12] },
    T: { t: "fric", n: [7e3, 0.5, 0.12] },
    s: { t: "fric", n: [5600, 1.4, 0.55] },
    z: { t: "fric", v: 1, n: [5200, 1.4, 0.35] },
    S: { t: "fric", n: [2900, 1.5, 0.55] },
    Z: { t: "fric", v: 1, n: [2700, 1.5, 0.35] },
    x: { t: "fric", n: [1350, 1.8, 0.5], rasp: 1, loc: 1100, low: 1 },
    H: { t: "fric", n: [1150, 1.1, 0.4], asp: 0.6, loc: 1e3, low: 1 },
    h: { t: "asp" },
    9: { t: "son", f: [720, 1150, 2450, 3400], amp: 0.75, creak: 1 },
    // faríngea sonora
    m: { t: "son", f: [260, 1100, 2300, 3300], amp: 0.32, nas: 1 },
    n: { t: "son", f: [260, 1650, 2550, 3400], amp: 0.32, nas: 1 },
    N: { t: "son", f: [260, 1900, 2600, 3400], amp: 0.3, nas: 1 },
    l: { t: "son", f: [360, 1300, 2750, 3500], amp: 0.6 },
    L: { t: "son", f: [420, 920, 2600, 3400], amp: 0.55 },
    r: { t: "son", f: [450, 1300, 2300, 3400], amp: 0.55, trill: 1 },
    R: { t: "son", f: [420, 1150, 1650, 3200], amp: 0.6 },
    // vibrante / aproximante
    w: { t: "son", f: [300, 700, 2200, 3300], amp: 0.55 },
    y: { t: "son", f: [280, 2200, 2950, 3600], amp: 0.55 },
    j: { t: "affr", v: 1, b: [3200, 1, 0.4], n: [2700, 1.5, 0.35], loc: 1900 },
    c: { t: "affr", b: [3600, 1, 0.6], n: [2900, 1.5, 0.5], loc: 1900 }
  };
  var isV = (p) => V[p] || DIPH[p];
  var LANG = {
    qaliri: {
      onset: { q: 7, x: 6, H: 5, 9: 4, "'": 3, h: 3, k: 4, t: 5, d: 5, b: 5, s: 5, S: 4, z: 3, m: 5, n: 5, l: 5, r: 6, j: 3, f: 3, w: 3, y: 3 },
      nuc: { a: 10, aa: 6, i: 6, ii: 3, u: 5, uu: 3, A: 3, ai: 1 },
      coda: { n: 4, m: 3, l: 3, r: 4, s: 2, H: 2, q: 2, x: 2, t: 2, d: 2, b: 1, "'": 1, S: 1 },
      codaP: 0.45,
      gem: 0.16,
      syl: [0, 2, 5, 3],
      art: "ar",
      artP: 0.5,
      stress: "penult",
      rate: 1
    },
    varan: {
      onset: { p: 4, t: 6, k: 5, b: 3, d: 4, g: 3, s: 5, f: 3, v: 2, T: 2, h: 3, m: 4, n: 4, l: 4, R: 4, w: 3, y: 1, S: 2, c: 1, st: 3, tR: 3, kl: 2, bR: 2, pl: 1, sk: 2, dR: 2, gR: 1 },
      nuc: { ae: 5, I: 6, E: 5, V: 4, O: 4, U: 2, i: 3, u: 2, ei: 2, ou: 2, "@": 2 },
      coda: { t: 5, k: 4, p: 2, n: 5, N: 3, s: 4, ts: 2, nd: 2, st: 2, l: 3, R: 3, ks: 2, m: 2, d: 2, ft: 1, nt: 2 },
      codaP: 0.7,
      gem: 0,
      syl: [0, 6, 4, 1],
      art: null,
      stress: "first",
      rate: 1.12,
      aspirate: 1
    }
  };
  var LEX = /* @__PURE__ */ new Map();
  function word(lang, tok) {
    const key = lang + ":" + tok;
    if (LEX.has(key)) return LEX.get(key);
    const L = LANG[lang], r = rng(hash(key) * 2654435761);
    const nS = 1 + Number(r.w({ 0: L.syl[1], 1: L.syl[2], 2: L.syl[3] }));
    const ph = [];
    let stressIdx = 0;
    const split = (s) => s.length > 1 && !V[s] && !DIPH[s] ? s.split("") : [s];
    for (let k = 0; k < nS; k++) {
      const syl = [];
      if (k > 0 || r() < 0.85) syl.push(...split(r.w(L.onset)));
      else if (lang === "qaliri") syl.push("'");
      syl.push(r.w(L.nuc));
      if (r() < L.codaP * (k === nS - 1 ? 1.2 : 0.6)) syl.push(...split(r.w(L.coda)));
      if (k < nS - 1 && L.gem && r() < L.gem && !isV(syl[syl.length - 1])) syl.push(":");
      ph.push({ syl, heavy: syl.some((p) => p === "aa" || p === "ii" || p === "uu") || !isV(syl[syl.length - 1]) });
    }
    if (L.stress === "first") stressIdx = 0;
    else {
      stressIdx = nS >= 2 && (ph[nS - 2].heavy || nS === 2) ? nS - 2 : nS - 1;
      if (nS >= 3 && !ph[nS - 2].heavy) stressIdx = nS - 3;
    }
    const w = { syl: ph.map((s) => s.syl), stress: stressIdx };
    const plain = w.syl.flat().join("").toLowerCase().replace(/[^a-z]/g, "");
    if ((REAL.has(plain) || plain.length < 3) && tok.length < 40) {
      const alt = word(lang, tok + "~");
      LEX.set(key, alt);
      return alt;
    }
    LEX.set(key, w);
    return w;
  }
  var REAL = new Set("plus tin tan ten set sets get gets bit but got sit pin den bus fin con sin son sol mal mar par pan van dos tres mas las los les sus sun run gun man men dog cat hit kit kill lol bin bad bed big bob dad did dim dot fan fat fit for fun gas god hat him his hot let lit lot mad mat mud net not nut pat pet pit pot put rat red rib rid rod rot rub sad sat tab tag tap tip top tub vet wet win yes no si ya la le lo el al en un una uno por que pero casa vida mano agua luz paz mes dia ama amo tu te me mi se su ti".split(" "));
  function art(lang) {
    const L = LANG[lang];
    return L.art ? { syl: [L.art.split("")], stress: -1, clitic: 1 } : null;
  }
  var LINES = {
    qaliri: {
      spot: ["s", ["*ENEMY", "THERE", "!"], ["LOOK", ",", "*SOLDIERS", "!"], ["THEY", "COME", ",", "THEY", "COME", "!"], ["*ENEMY", ",", "*ENEMY", "STREET", "!"], ["UP", "UP", ",", "*AMERICANS", "!"]],
      suspicious: ["n", ["WHO", "THERE", "?"], ["WAIT", ",", "YOU", "HEAR", "?"], ["SOUND", "THERE", ",", "LOOK", "."], ["#EH", ",", "WHAT", "THAT", "?"]],
      alarm: ["s", ["SHOOTING", ",", "*EAST", "!"], ["YOU", "HEAR", "?", "GET", "*GUNS", "!"], ["ATTACK", ",", "MOVE", "!"]],
      underfire: ["s", ["THEY", "SHOOT", "US", "!"], ["DOWN", ",", "DOWN", "!"], ["WHERE", "FROM", "?", "WHERE", "!"], ["*SNIPER", "!"]],
      attack: ["s", ["KILL", "THEM", "!"], ["FIRE", ",", "FIRE", "!"], ["BROTHERS", ",", "ATTACK", "!"], ["NOW", "FIRE", "!"]],
      reload: ["s", ["*MAGAZINE", "!"], ["COVER", "ME", ",", "EMPTY", "!"], ["EMPTY", "!"]],
      grenade_out: ["s", ["*GRENADE", "!"], ["TAKE", "THIS", "!"], ["*BOMB", ",", "THROW", "!"]],
      grenade_in: ["s", ["*GRENADE", ",", "RUN", "!"], ["DOWN", ",", "*BOMB", "!"], ["RUN", "RUN", "!"]],
      downed: ["p", ["HELP", "ME", "!"], ["BROTHER", ",", "I", "HIT", "!"], ["MY", "*LEG", ",", "HELP", "!"], ["#EH", ",", "HELP", ",", "BROTHER", "!"]],
      man_down: ["s", ["*BROTHER", "DOWN", "!"], ["THEY", "KILL", "HIM", "!"], ["NO", ",", "NO", "!"]],
      retreat: ["s", ["BACK", ",", "BACK", "!"], ["GO", "BACK", "NOW", "!"], ["LEAVE", ",", "TO", "*HOUSE", "!"]],
      flee: ["s", ["RUN", "!", "RUN", "!"], ["I", "NOT", "STAY", "!"], ["#EH", ",", "NO", "NO", "!"]],
      move: ["n", ["GO", "THERE", "."], ["MOVE", ",", "MOVE", "!"], ["TO", "*WALL", "!"]],
      flank: ["s", ["GO", "*SIDE", "!"], ["AROUND", ",", "BEHIND", "THEM", "!"], ["YOU", ",", "WITH", "ME", "!"]],
      cover: ["s", ["COVER", "ME", "!"], ["I", "MOVE", ",", "COVER", "!"], ["FIRE", "THERE", "!"]],
      mount: ["s", ["TAKE", "*MACHINE", "!"], ["I", "ON", "*GUN", "!"], ["*MACHINE", ",", "NOW", "!"]],
      rescue: ["s", ["I", "COME", ",", "BROTHER", "!"], ["HOLD", ",", "I", "COME", "!"], ["COVER", ",", "I", "TAKE", "HIM", "!"]],
      command: ["s", ["YOU", ",", "THERE", "!"], ["HOLD", "*LINE", "!"], ["WATCH", "*STREET", "!"], ["NOBODY", "RUN", "!"]],
      ambush_go: ["s", ["NOW", "!"], ["NOW", ",", "FIRE", "!"], ["GOD", "WITH", "US", ",", "NOW", "!"]],
      ambush_wait: ["w", ["WAIT", "."], ["QUIET", ",", "WAIT", "."], ["NOT", "YET", "."]],
      found_body: ["n", ["*BROTHER", "?", "NO", "."], ["HE", "DEAD", ",", "HERE", "!"], ["LOOK", ",", "BLOOD", "."]],
      search: ["n", ["WHERE", "THEY", "?"], ["LOOK", "THERE", "."], ["CAREFUL", ",", "SLOW", "."]],
      taunt: ["s", ["I", "GOT", "HIM", "!", "#RISA"], ["DEAD", "!", "DEAD", "!"], ["COME", ",", "*DOG", "!"]],
      radio: ["r", ["*BASE", ",", "*BASE", ",", "ENEMY", "IN", "*STREET", ".", "SEND", "*MEN", "."], ["HERE", "*FALCON", ",", "WE", "NEED", "*MEN", ",", "NOW", "."], ["*BASE", ",", "YOU", "HEAR", "?", "ENEMY", "COME", "."]],
      radio_idle: ["r", ["*BASE", ",", "ALL", "QUIET", "."], ["HERE", "*POST", ",", "NOTHING", ".", "OVER", "."], ["YES", ",", "YES", ".", "WE", "WATCH", "."]],
      chat: ["n", ["YOU", "SEE", "*MATCH", "?"], ["MY", "*BROTHER", "SAY", ",", "TOMORROW", "*BREAD", "."], ["#EH", ",", "NO", ",", "NO", ".", "YOU", "WRONG", "#RISA"], ["WHEN", "*FOOD", "COME", "?"], ["THIS", "*TEA", ",", "COLD", "AGAIN", "."], ["MY", "*MOTHER", "CALL", ",", "SAY", "COME", "*HOME", "."], ["YES", ".", "YES", ",", "I", "KNOW", "."], ["HA", ",", "YOU", "CRAZY", "#RISA"], ["WHO", "HAVE", "*CIGARETTE", "?"], ["TOO", "HOT", "TODAY", ",", "TOO", "HOT", "."]],
      pain: ["p", ["#AY"], ["#AGH"], ["#AAH"], ["#UGH"]],
      death: ["p", ["#GASP"], ["#AGH2"], ["#CHOKE"]],
      rpg_out: ["s", ["*ROCKET", "!"], ["BACK", ",", "*ROCKET", "!"], ["CLEAR", "BEHIND", ",", "FIRE", "!"]]
    },
    varan: {
      ready: ["n", ["FALCON", "READY", "."], ["TEAM", "SET", ",", "ON", "YOU", "."]],
      ack_follow: ["n", ["COPY", ",", "ON", "YOU", "."], ["ROGER", ",", "FOLLOWING", "."], ["MOVING", "WITH", "YOU", "."]],
      ack_hold: ["n", ["HOLDING", "."], ["COPY", ",", "HOLD", "HERE", "."], ["ROGER", ",", "STAYING", "."]],
      ack_move: ["n", ["MOVING", "."], ["COPY", ",", "ON", "THE", "WAY", "."], ["ROGER", ",", "MOVING", "UP", "."]],
      ack_suppress: ["s", ["SUPPRESSING", "!"], ["LAYING", "FIRE", "!"], ["COPY", ",", "FIRE", "ON", "IT", "!"]],
      ack_regroup: ["n", ["REGROUPING", "."], ["COMING", "TO", "YOU", "."]],
      roe_free: ["n", ["WEAPONS", "FREE", "."], ["COPY", ",", "FREE", "."]],
      roe_hold: ["n", ["HOLDING", "FIRE", "."], ["COPY", ",", "WEAPONS", "TIGHT", "."]],
      contact: ["s", ["CONTACT", "!"], ["CONTACT", ",", "FRONT", "!"], ["TANGO", ",", "THERE", "!"], ["CONTACT", ",", "CONTACT", "!"]],
      grenade_in: ["s", ["GRENADE", "!"], ["FRAG", ",", "DOWN", "!"], ["GRENADE", ",", "MOVE", "!"]],
      grenade_out: ["s", ["FRAG", "OUT", "!"], ["THROWING", "!"]],
      rpg_in: ["s", ["RPG", "!"], ["RPG", ",", "GET", "DOWN", "!"], ["ROCKET", ",", "TAKE", "COVER", "!"]],
      gl_out: ["s", ["FORTY", "OUT", "!"], ["ROUND", "OUT", "!"]],
      reload: ["s", ["RELOADING", "!"], ["CHANGING", ",", "COVER", "!"], ["MAG", "!"]],
      hit: ["p", ["I", "AM", "HIT", "!"], ["#AGH", ",", "HIT", "!"], ["DAMN", ",", "HIT", "!"]],
      plate: ["s", ["PLATE", "HIT", ",", "GOOD", "!"], ["TOOK", "ONE", ",", "OKAY", "!"]],
      downed: ["p", ["MEDIC", "!"], ["I", "AM", "DOWN", ",", "MEDIC", "!"], ["NEED", "HELP", "!"]],
      man_down: ["s", ["MAN", "DOWN", "!"], ["WE", "LOST", "ONE", "!"], ["FALCON", "DOWN", "!"]],
      medic_go: ["n", ["MOVING", "TO", "HIM", "."], ["ON", "MY", "WAY", ",", "HOLD", "."]],
      medic_still: ["n", ["STAY", "STILL", "."], ["HOLD", "ON", ",", "TREATING", "."]],
      treated: ["n", ["DONE", "."], ["PATCHED", ",", "GOOD", "TO", "GO", "."], ["BLEED", "STOPPED", "."]],
      revived: ["n", ["UP", ",", "YOU", "ARE", "GOOD", "."], ["ON", "YOUR", "FEET", "."]],
      up: ["n", ["I", "AM", "UP", "."], ["GOOD", "TO", "GO", "."]],
      self_treat: ["n", ["TREATING", ",", "COVER", "ME", "."], ["PATCHING", "UP", "."]],
      target_down: ["n", ["TANGO", "DOWN", "."], ["GOT", "HIM", "."], ["ONE", "DOWN", "."]],
      jam: ["s", ["JAMMED", "!"], ["MALFUNCTION", ",", "COVER", "!"]],
      order_mark: ["s", ["THERE", "!"], ["TANGO", ",", "MARKED", "!"], ["LOOK", "THERE", "!"]],
      ack_mark: ["n", ["EYES", "ON", "."], ["SEEN", "."], ["COPY", ",", "MARKED", "."]],
      order_follow: ["n", ["ON", "ME", "."], ["FOLLOW", "ME", "."]],
      order_hold: ["n", ["HOLD", "HERE", "."], ["HOLD", "POSITION", "."]],
      order_move: ["n", ["MOVE", "THERE", "."], ["GO", ",", "THAT", "POSITION", "."]],
      order_suppress: ["s", ["SUPPRESS", "THAT", "!"], ["FIRE", "ON", "THAT", "!"]],
      order_regroup: ["n", ["REGROUP", "ON", "ME", "."], ["ON", "ME", ",", "NOW", "."]],
      order_roe_free: ["n", ["WEAPONS", "FREE", "."]],
      order_roe_hold: ["n", ["HOLD", "FIRE", "."]],
      pain: ["p", ["#AGH"], ["#UGH"], ["#AY"]],
      death: ["p", ["#GASP"], ["#AGH2"]]
    }
  };
  function tokens2segs(lang, toks, rate) {
    const L = LANG[lang], segs = [];
    let wi = 0;
    const VOC = {
      "#AY": [["a", 0.38], ["i", 0.2]],
      "#AGH": [["'", 0.03], ["a", 0.3], ["x", 0.12]],
      "#AAH": [["a", 0.7], ["h", 0.15]],
      "#UGH": [["@", 0.18], ["U", 0.25], ["h", 0.1]],
      "#GASP": [["h", 0.12], ["a", 0.14], ["'", 0.05], ["@", 0.2], ["h", 0.2]],
      "#AGH2": [["a", 0.25], ["x", 0.18], ["@", 0.3]],
      "#CHOKE": [["@", 0.1], ["'", 0.06], ["@", 0.1], ["'", 0.06], ["a", 0.35], ["h", 0.2]],
      "#RISA": [["h", 0.07], ["a", 0.09], ["h", 0.06], ["a", 0.08], ["h", 0.06], ["a", 0.08], ["h", 0.08], ["a", 0.1]],
      "#EH": [["E", 0.28]]
    };
    for (const tk of toks) {
      if (tk === "," || tk === "." || tk === "!" || tk === "?") {
        segs.push({ p: "_", d: tk === "," ? 0.12 : tk === "." ? 0.22 : 0.08, punct: tk });
        continue;
      }
      if (tk[0] === "#") {
        for (const [p, d] of VOC[tk]) segs.push({ p, d: d / rate, st: p === "a" || p === "E", w: wi, voc: tk });
        wi++;
        continue;
      }
      const noun = tk[0] === "*", W = word(lang, noun ? tk.slice(1) : tk);
      if (noun && L.art) {
        const a = art(lang);
        for (const p of a.syl[0]) segs.push({ p, w: wi, clitic: 1 });
      }
      W.syl.forEach((syl, si) => {
        for (const p of syl) {
          if (p === ":") {
            const last2 = segs[segs.length - 1];
            if (last2) last2.gem = 1;
            continue;
          }
          segs.push({ p, st: si === W.stress, w: wi });
        }
      });
      segs[segs.length - 1].end = 1;
      wi++;
    }
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (s.d) continue;
      const p = s.p, c = C[p];
      if (isV(p)) s.d = (p.length === 2 && V[p] ? 0.15 : DIPH[p] ? 0.16 : 0.085) * (s.st ? 1.35 : 0.9) * (s.end || segs[i + 1]?.end ? 1.25 : 1);
      else if (c.t === "stop") s.d = 0.065;
      else if (c.t === "affr") s.d = 0.1;
      else if (c.t === "fric") s.d = 0.09;
      else if (c.t === "glot") s.d = 0.055;
      else if (c.t === "asp") s.d = 0.06;
      else s.d = 0.065;
      if (s.gem) s.d *= 1.9;
      s.d /= rate * L.rate;
    }
    return segs;
  }
  var Res = class {
    constructor() {
      this.y1 = 0;
      this.y2 = 0;
      this.a = 1;
      this.b = 0;
      this.c = 0;
    }
    set(f, bw, sr) {
      const T3 = 1 / sr;
      this.c = -Math.exp(-TAU2 * bw * T3);
      this.b = 2 * Math.exp(-Math.PI * bw * T3) * Math.cos(TAU2 * f * T3);
      this.a = 1 - this.b - this.c;
    }
    p(x) {
      const y = this.a * x + this.b * this.y1 + this.c * this.y2;
      this.y2 = this.y1;
      this.y1 = y;
      return y;
    }
  };
  var BQ = class {
    constructor(type, f, q, sr) {
      const w = TAU2 * f / sr, al = Math.sin(w) / (2 * q), cw = Math.cos(w);
      let b0, b1, b2;
      if (type === "bp") {
        b0 = al;
        b1 = 0;
        b2 = -al;
      } else if (type === "hp") {
        b0 = (1 + cw) / 2;
        b1 = -(1 + cw);
        b2 = (1 + cw) / 2;
      } else {
        b0 = (1 - cw) / 2;
        b1 = 1 - cw;
        b2 = (1 - cw) / 2;
      }
      const a0 = 1 + al;
      this.b0 = b0 / a0;
      this.b1 = b1 / a0;
      this.b2 = b2 / a0;
      this.a1 = -2 * cw / a0;
      this.a2 = (1 - al) / a0;
      this.x1 = this.x2 = this.y1 = this.y2 = 0;
    }
    p(x) {
      const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
      this.x2 = this.x1;
      this.x1 = x;
      this.y2 = this.y1;
      this.y1 = y;
      return y;
    }
  };
  function speaker(lang, id) {
    const r = rng(hash(lang + "#" + id) + 99);
    if (lang === "qaliri") return { f0: 98 + r() * 52, vtl: 0.93 + r() * 0.14, rate: 0.92 + r() * 0.2, breath: 0.08 + r() * 0.25, rough: 0.2 + r() * 0.6, nasal: r() * 0.3 };
    return { f0: 92 + r() * 40, vtl: 0.94 + r() * 0.1, rate: 1 + r() * 0.15, breath: 0.05 + r() * 0.15, rough: 0.1 + r() * 0.3, nasal: 0 };
  }
  function synth(lang, toks, mode, spk, seed = 1) {
    const sr = VSR, rnd2 = rng(seed * 7919 + 13), shout = mode === "s", whisper = mode === "w", pain = mode === "p";
    const rate = spk.rate * (shout ? 1.08 : whisper ? 0.92 : 1);
    const segs = tokens2segs(lang, toks, rate);
    let T3 = 0.04;
    for (const s of segs) {
      s.t0 = T3;
      T3 += s.d;
      s.t1 = T3;
    }
    const total = T3 + 0.12, n = Math.ceil(total * sr);
    const out = new Float32Array(n), K = spk.vtl * (shout ? 1.03 : 1);
    const BL = 32, nb = Math.ceil(n / BL) + 1;
    const F2 = [0, 1, 2, 3].map(() => new Float32Array(nb)), AV = new Float32Array(nb), AH = new Float32Array(nb), P0 = new Float32Array(nb), TR = new Float32Array(nb);
    const keys = [];
    const vf = (p) => V[p] ? V[p] : V[DIPH[p][0]];
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i], p = s.p;
      if (p === "_") continue;
      if (DIPH[p]) {
        const [a, b] = DIPH[p];
        keys.push([s.t0 + s.d * 0.2, V[a]]);
        keys.push([s.t1 - s.d * 0.15, V[b]]);
        continue;
      }
      if (V[p]) {
        let f = V[p];
        const prev = segs[i - 1], nx = segs[i + 1];
        if (prev && C[prev.p]?.low || nx && C[nx.p]?.low) f = [f[0] * 1.08, f[1] * 0.86, f[2], f[3]];
        keys.push([s.t0 + s.d * 0.25, f]);
        keys.push([s.t1 - s.d * 0.25, f]);
        continue;
      }
      const c = C[p];
      if (c.f) {
        keys.push([(s.t0 + s.t1) / 2, c.f]);
        continue;
      }
      if (c.loc) {
        const nb2 = segs.slice(i + 1).find((q) => isV(q.p)) || segs.slice(0, i).reverse().find((q) => isV(q.p));
        const fv = nb2 ? vf(nb2.p) : V["@"];
        keys.push([(s.t0 + s.t1) / 2, [fv[0] * 0.6, c.loc * 0.6 + fv[1] * 0.4, fv[2], fv[3]]]);
      }
    }
    if (!keys.length) keys.push([0, V["@"]]);
    keys.sort((a, b) => a[0] - b[0]);
    const ramp = 0.012;
    const envAt = (t) => {
      let av = 0, ah = 0, tr = 0;
      for (const s of segs) {
        if (t < s.t0 - ramp || t > s.t1 + ramp) continue;
        const w = Math.min(1, (t - s.t0 + ramp) / (2 * ramp), (s.t1 + ramp - t) / (2 * ramp));
        if (w <= 0) continue;
        const p = s.p;
        let v = 0, h = 0;
        if (isV(p)) v = s.st ? 1 : 0.72;
        else if (p !== "_") {
          const c = C[p];
          if (c.t === "son") {
            v = c.amp;
            if (c.trill) tr = Math.max(tr, w);
          } else if (c.t === "stop") {
            v = c.v ? 0.12 : 0;
          } else if (c.t === "fric" || c.t === "affr") {
            v = c.v ? 0.35 : 0;
            h = c.asp || 0;
          } else if (c.t === "asp") h = 0.9;
          else if (c.t === "glot") v = 0;
        }
        av = Math.max(av, v * w);
        ah = Math.max(ah, h * w);
      }
      return [av, ah, tr];
    };
    const stressT = segs.filter((s) => s.st && isV(s.p)).map((s) => (s.t0 + s.t1) / 2);
    const lastPunct = [...segs].reverse().find((s) => s.punct)?.punct || ".";
    const f0b = spk.f0 * (shout ? 1.5 : pain ? 1.35 : 1) * (whisper ? 1 : 1);
    let ki = 0;
    for (let b = 0; b < nb; b++) {
      const t = b * BL / sr;
      while (ki < keys.length - 2 && keys[ki + 1][0] < t) ki++;
      const k0 = keys[ki], k1 = keys[Math.min(keys.length - 1, ki + 1)], u = k1[0] > k0[0] ? Math.min(1, Math.max(0, (t - k0[0]) / (k1[0] - k0[0]))) : 0, su = u * u * (3 - 2 * u);
      for (let f = 0; f < 4; f++) F2[f][b] = (k0[1][f] + (k1[1][f] - k0[1][f]) * su) * K * (shout && f === 0 ? 1.12 : 1);
      const [av, ah, tr] = envAt(t);
      AV[b] = av;
      AH[b] = ah;
      TR[b] = tr;
      let acc2 = 0;
      for (const st of stressT) {
        const d = (t - st) / 0.09;
        acc2 += Math.exp(-d * d) * (shout ? 0.22 : 0.13);
      }
      const dec2 = 1 - 0.14 * (t / total), tail = Math.max(0, (t - (total - 0.38)) / 0.3);
      const fin = lastPunct === "?" ? 1 + 0.3 * tail * tail : lastPunct === "!" ? 1 - 0.1 * tail : 1 - 0.2 * tail;
      P0[b] = f0b * dec2 * (1 + acc2) * fin * (pain ? 1 + 0.25 * Math.sin(t * 9) * Math.exp(-t * 1.5) : 1);
    }
    const R2 = [new Res(), new Res(), new Res(), new Res(), new Res()], BW = shout ? [70, 90, 140, 220] : [85, 100, 150, 220];
    R2[4].set(4300 * K, 300, sr);
    const Tp = shout ? 0.32 : pain ? 0.36 : 0.42, Tn = shout ? 0.09 : 0.16, tilt = shout ? 0.42 : whisper ? 0.5 : pain ? 0.5 : 0.6;
    let ph = 0, gPrev = 0, lp = 0, jit = 0, sh = 0, nasLp = 0;
    for (let i = 0; i < n; i++) {
      const b = i / BL | 0, fr = i % BL / BL;
      if (i % BL === 0) for (let f = 0; f < 4; f++) R2[f].set(F2[f][b], BW[f] * (1 + (AH[b] > 0.3 ? 0.6 : 0)), sr);
      const av = AV[b] + (AV[b + 1] - AV[b]) * fr, ah = AH[b] + (AH[b + 1] - AH[b]) * fr, tr = TR[b];
      jit += ((rnd2() - 0.5) * 0.02 - jit * 0.02) * (1 + spk.rough);
      sh += (rnd2() - 0.5) * 0.04 - sh * 0.05;
      let f0 = (P0[b] + (P0[b + 1] - P0[b]) * fr) * (1 + jit * 0.4);
      ph += f0 / sr;
      if (ph >= 1) ph -= 1;
      const g2 = ph < Tp ? 0.5 * (1 - Math.cos(Math.PI * ph / Tp)) : ph < Tp + Tn ? Math.cos(Math.PI * (ph - Tp) / (2 * Tn)) : 0;
      let src = (g2 - gPrev) * 18 * (1 + sh);
      gPrev = g2;
      lp += (src - lp) * (1 - tilt);
      src = lp;
      const noise = rnd2() * 2 - 1;
      let voice2 = whisper ? 0 : av * src, asp = (whisper ? av * 0.9 + ah : ah) * noise * 0.55 + (whisper ? 0 : av * noise * spk.breath * 0.12);
      if (tr > 0) voice2 *= 1 - tr * 0.7 * (0.5 + 0.5 * Math.cos(TAU2 * 27 * i / sr));
      let y = voice2 + asp;
      for (let f = 0; f < 4; f++) y = R2[f].p(y);
      y = y * 0.85 + R2[4].p(y) * 0.25;
      out[i] = y;
    }
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i], c = C[s.p];
      if (!c) continue;
      const addNoise = (t0, dur, band, type, gain2, att = 4e-3, rel = 0.02, rasp = 0) => {
        const a = Math.floor(t0 * sr), m = Math.floor(dur * sr), f = new BQ(type, band[0] * (type === "bp" ? K : 1), band[1], sr), f2 = new BQ(type, band[0] * (type === "bp" ? K : 1), band[1], sr);
        for (let j = 0; j < m && a + j < n; j++) {
          if (a + j < 0) continue;
          const tt = j / sr, e = Math.min(1, tt / att) * Math.min(1, (dur - tt) / rel);
          let v = f2.p(f.p(rnd2() * 2 - 1)) * gain2 * e;
          if (rasp) v *= 0.55 + 0.45 * Math.sin(TAU2 * 70 * tt + Math.sin(TAU2 * 13 * tt) * 3);
          out[a + j] += v;
        }
      };
      const loud = shout ? 1.5 : whisper ? 0.8 : 1;
      if (c.t === "stop" || c.t === "affr") {
        addNoise(s.t1 - 0.012, 0.018, c.b, "bp", c.b[2] * 3.2 * loud, 1e-3, 0.012);
        if (LANG[lang].aspirate && !c.v && c.t === "stop") {
          const nx = segs[i + 1];
          if (nx && isV(nx.p)) addNoise(s.t1, 0.045, [1600, 0.5], "bp", 0.5 * loud, 3e-3, 0.03);
        }
      }
      if (c.t === "affr") addNoise(s.t1 - 4e-3, 0.07, c.n, c.n[0] > 4e3 ? "hp" : "bp", c.n[2] * 2.2 * loud, 0.01, 0.03);
      if (c.t === "fric") addNoise(s.t0, s.d, c.n, c.n[0] > 4500 ? "hp" : "bp", c.n[2] * 2.4 * loud, 0.015, 0.025, c.rasp);
    }
    const hp = new BQ("hp", whisper ? 300 : 90, 0.7, sr), lpo = new BQ("lp", shout ? 5200 : 4600, 0.6, sr);
    let peak = 1e-6;
    for (let i = 0; i < n; i++) {
      const v = lpo.p(hp.p(out[i]));
      out[i] = v;
      peak = Math.max(peak, Math.abs(v));
    }
    if (shout) {
      for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] / peak * 1.4) * peak;
    }
    const g = (whisper ? 0.35 : shout ? 0.95 : 0.75) / peak;
    for (let i = 0; i < n; i++) out[i] *= g * Math.min(1, i / (4e-3 * sr)) * Math.min(1, (n - i) / (0.03 * sr));
    return out;
  }
  function radioize(a, seed = 3) {
    const sr = VSR, rnd2 = rng(seed), pre = 0.09 * sr | 0, post = 0.16 * sr | 0, n = a.length + pre + post, o = new Float32Array(n);
    const hp = new BQ("hp", 420, 0.7, sr), lp = new BQ("lp", 2900, 0.8, sr), lp2 = new BQ("lp", 3200, 0.7, sr);
    for (let i = 0; i < a.length; i++) {
      let v = lp.p(hp.p(a[i]));
      v = Math.tanh(v * 3.2) * 0.55;
      o[pre + i] = lp2.p(v);
    }
    const hs = new BQ("bp", 2400, 0.6, sr);
    for (let i = 0; i < n; i++) o[i] += hs.p(rnd2() * 2 - 1) * (i < pre || i > n - post ? 0.1 : 0.022);
    for (let i = 0; i < 160; i++) o[i] += (rnd2() - 0.5) * (1 - i / 160) * 0.9;
    const bs = n - post + (0.02 * sr | 0);
    for (let i = 0; i < 0.07 * sr | 0; i++) o[bs + i] += Math.sin(TAU2 * 1250 * i / sr) * 0.18 * Math.min(1, i / 60) * Math.min(1, (0.07 * sr - i) / 60);
    for (let i = 0; i < 200; i++) o[n - post + (0.1 * sr | 0) + i] += (rnd2() - 0.5) * (1 - i / 200) * 0.6;
    return o;
  }
  function speechDur(lang, sit) {
    const L = LINES[lang] && LINES[lang][sit];
    if (!L) return 0;
    let n = 0;
    for (let v = 1; v < L.length; v++) n += L[v].length;
    return 0.35 + n / (L.length - 1) * 0.3;
  }

  // js/sim/ports.js
  var nop = () => {
  };
  var FX_EVENTS = ["muzzle", "casing", "magDrop", "impact", "holeDecal", "blood", "bloodPool", "footprint", "dustStep", "glassBreak", "smokeTrail", "light", "decal", "barrelSmoke", "launch", "rocketSmoke", "blast", "shake", "kick", "fire"];
  var NullFX = class {
    constructor() {
      for (const k of FX_EVENTS) this[k] = nop;
    }
  };
  var NullAudio = class {
    constructor() {
      for (const k of ["foley", "play", "impact", "crack", "gunshot", "explosion", "step", "casing", "radio", "hurt", "ring", "oneShot", "voice", "resume", "prewarm", "addEmitter", "setVolumes", "update"]) this[k] = nop;
    }
    speak(lang, sit) {
      return speechDur(lang, sit);
    }
  };

  // js/sim/weapons.js
  var WEAPONS = {
    m4: { name: "M4A1", cal: "5.56\xD745 mm", rpm: 800, modes: ["SEMI", "AUTO"], mag: 30, mags: 6, v0: 910, E0: 1750, k: 11e-4, dmg: 40, hip: 0.032, ads: 55e-4, kick: 0.01, bloom: 45e-4, tac: 2.3, empty: 2.85, loud: 190, sup: true, steel: false, adsT: 0.22, move: 1 },
    g19: { name: "Glock 19", cal: "9\xD719 mm", rpm: 500, modes: ["SEMI"], mag: 15, mags: 3, v0: 375, E0: 500, k: 22e-4, dmg: 30, hip: 0.034, ads: 0.011, kick: 0.028, bloom: 9e-3, tac: 1.65, empty: 2.05, loud: 130, sup: false, steel: false, adsT: 0.14, move: 1.06 },
    akm: { name: "AKM", cal: "7.62\xD739 mm", rpm: 600, modes: ["AUTO"], mag: 30, mags: 4, v0: 715, E0: 2050, k: 16e-4, dmg: 48, hip: 0.04, ads: 0.012, kick: 0.017, bloom: 7e-3, tac: 2.7, empty: 3.3, loud: 200, sup: true, steel: true, adsT: 0.3, move: 1 },
    ak74: { name: "AK-74", cal: "5.45\xD739 mm", rpm: 650, modes: ["AUTO"], mag: 30, mags: 4, v0: 880, E0: 1400, k: 12e-4, dmg: 38, hip: 0.036, ads: 0.01, kick: 0.012, bloom: 5e-3, tac: 2.6, empty: 3.2, loud: 190, sup: true, steel: true, adsT: 0.28, move: 1 },
    pkm: { name: "PKM", cal: "7.62\xD754R", rpm: 680, modes: ["AUTO"], mag: 100, mags: 2, v0: 825, E0: 3500, k: 1e-3, dmg: 58, hip: 0.05, ads: 0.016, kick: 0.02, bloom: 6e-3, tac: 6.5, empty: 7, loud: 230, sup: true, steel: true, adsT: 0.4, move: 0.8, tracer: 4 },
    svd: { scope: 1, name: "SVD Dragunov", cal: "7.62\xD754R", rpm: 300, modes: ["SEMI"], mag: 10, mags: 5, v0: 830, E0: 3900, k: 85e-5, dmg: 72, hip: 0.05, ads: 11e-4, kick: 0.034, bloom: 6e-3, tac: 3, empty: 3.6, loud: 215, sup: true, steel: true, adsT: 0.34, move: 0.6, snd: "pkm" },
    m4gl: { name: "M4A1 \xB7 M203", cal: "5.56\xD745 mm", rpm: 800, modes: ["SEMI", "AUTO"], mag: 30, mags: 6, v0: 910, E0: 1750, k: 11e-4, dmg: 40, hip: 0.034, ads: 6e-3, kick: 0.01, bloom: 45e-4, tac: 2.4, empty: 2.95, loud: 190, sup: true, steel: false, adsT: 0.25, move: 0.95, snd: "m4", draw: "m4gl" },
    m203: { name: "M203 \xB7 40 mm", cal: "40\xD746 mm HE", rpm: 30, modes: ["SEMI"], mag: 1, mags: 10, v0: 76, E0: 0, k: 0, dmg: 0, hip: 0.03, ads: 0.012, kick: 0.05, bloom: 0, tac: 2.6, empty: 2.6, loud: 60, sup: false, steel: false, adsT: 0.25, move: 0.95, launcher: 1, draw: "m4gl" },
    m249: { name: "M249 SAW", cal: "5.56\xD745 mm", rpm: 800, modes: ["AUTO"], mag: 200, mags: 3, v0: 915, E0: 1750, k: 11e-4, dmg: 40, hip: 0.045, ads: 95e-4, kick: 0.011, bloom: 38e-4, tac: 6.2, empty: 7, loud: 195, sup: true, steel: false, adsT: 0.4, move: 0.84, tracer: 4, snd: "m4" },
    mk14: { name: "Mk 14 EBR", cal: "7.62\xD751 mm", rpm: 650, modes: ["SEMI"], mag: 20, mags: 6, v0: 850, E0: 3300, k: 9e-4, dmg: 62, hip: 0.042, ads: 14e-4, kick: 0.03, bloom: 6e-3, tac: 2.6, empty: 3.1, loud: 210, sup: true, steel: false, adsT: 0.32, move: 0.93, snd: "pkm", scope: 1 },
    // escopeta semiautomática de tubo: se carga cartucho a cartucho; 00 Buck = 9 perdigones
    m1014: { name: "M1014", cal: "12/70", rpm: 300, modes: ["SEMI"], mag: 7, mags: 0, v0: 400, E0: 420, k: 45e-4, dmg: 15, pellets: 9, choke: 0.045, hip: 0.03, ads: 0.012, kick: 0.045, bloom: 0.01, tac: 0.5, empty: 0.5, loud: 215, sup: true, steel: false, adsT: 0.25, move: 0.97, tube: 1, shellT: 0.48 },
    // ametralladora ligera de la milicia: acepta cargadores de AK (30) y los suyos de 45
    rpk: { name: "RPK", cal: "7.62\xD739 mm", rpm: 600, modes: ["AUTO"], mag: 45, mags: 4, v0: 745, E0: 2150, k: 15e-4, dmg: 48, hip: 0.045, ads: 0.0105, kick: 0.015, bloom: 45e-4, tac: 3.2, empty: 3.8, loud: 205, sup: true, steel: true, adsT: 0.35, move: 0.88, snd: "akm" },
    // lanzacohetes RPG-7 con PG-7V: el cohete sale a 115 m/s y se arma a los 5 m
    rpg7: { name: "RPG-7", cal: "PG-7V 85 mm", rpm: 20, modes: ["SEMI"], mag: 1, mags: 3, v0: 115, E0: 0, k: 0, dmg: 0, hip: 0.035, ads: 0.012, kick: 0.07, bloom: 0, tac: 5.5, empty: 5.5, loud: 120, sup: false, steel: false, adsT: 0.45, move: 0.85, launcher: 1, rocket: 1, draw: "rpg" },
    // armas montadas en emplazamiento (trípode): sin balanceo del tirador, retroceso absorbido por el montaje
    pkm_t: { name: "PKM \xB7 tr\xEDpode", cal: "7.62\xD754R", rpm: 680, modes: ["AUTO"], mag: 200, mags: 3, v0: 825, E0: 3500, k: 1e-3, dmg: 58, hip: 75e-4, ads: 45e-4, kick: 6e-3, bloom: 18e-4, tac: 7.5, empty: 8, loud: 230, sup: true, steel: true, adsT: 0.3, move: 0, tracer: 4, snd: "pkm", mounted: 1, traverse: 2.6 },
    dshk: { name: "DShKM 12,7", cal: "12.7\xD7108 mm", rpm: 580, modes: ["AUTO"], mag: 50, mags: 4, v0: 850, E0: 18e3, k: 6e-4, dmg: 160, hip: 85e-4, ads: 5e-3, kick: 0.012, bloom: 26e-4, tac: 9, empty: 9.5, loud: 270, sup: true, steel: true, adsT: 0.35, move: 0, tracer: 3, snd: "dshk", mounted: 1, traverse: 1.5 }
  };
  var HEAT = { m1014: 1 / 70, rpk: 1 / 200, rpg7: 0, m4: 1 / 150, m4gl: 1 / 150, g19: 1 / 120, akm: 1 / 135, ak74: 1 / 140, pkm: 1 / 300, svd: 1 / 85, m203: 0, m249: 1 / 280, mk14: 1 / 95, pkm_t: 1 / 320, dshk: 1 / 220 };
  function coolGun(gun, dt) {
    if (gun.heat > 0) gun.heat = Math.max(0, gun.heat - dt * (6e-3 + 0.03 * gun.heat));
    if (gun.hot && gun.heat < 0.8) gun.hot = false;
  }
  var MT = { m1014: "12g", rpk: "akm30", rpg7: "pg7", m4: "stanag30", m4gl: "stanag30", m249: "m249_200", mk14: "m14_20", g19: "glock15", akm: "akm30", ak74: "ak74_30", pkm: "pkm100", svd: "svd10", m203: "40mm" };
  for (const k in WEAPONS) {
    WEAPONS[k].id = k;
    WEAPONS[k].magType = MT[k] || null;
    WEAPONS[k].heat = HEAT[k] ?? 1 / 150;
    WEAPONS[k].barrel = k === "m249" || k === "pkm" || k === "pkm_t";
  }
  function makeGun(id, magsOverride) {
    const w = WEAPONS[id], n = magsOverride ?? w.mags;
    if (w.launcher) return { ammo: ammoOf(w), w, id, mag: 0, chamber: 1, mags: Array(Math.max(0, n - 1)).fill(1), mode: 0, cd: 0, reload: -1, reloadDur: 0, empty: false, bloom: 0, recoil: 0, trig: false, heat: 0, jam: false, hot: false };
    return { ammo: ammoOf(w), w, id, mag: w.mag, chamber: 1, mags: Array(Math.max(0, n - 1)).fill(w.mag), mode: w.modes.length - 1, cd: 0, reload: -1, reloadDur: 0, empty: false, bloom: 0, recoil: 0, trig: false, heat: 0, jam: false, hot: false };
  }
  var ammoIn = (gun) => gun.mag + gun.chamber;
  var CAL = { stanag30: "556", m249_200: "556", m14_20: "762n", akm30: "762s", ak74_30: "545", pkm100: "762r", svd10: "762r", glock15: "9", "12g": "12g", "40mm": "40", pg7: "pg7" };
  var AMMO = {
    m855: { cal: "556", name: "M855 FMJ", short: "FMJ", d: "Bala est\xE1ndar con n\xFAcleo de acero parcial." },
    m995: { cal: "556", name: "M995 AP", short: "AP", pen: 0.5, plate: 2.3, dmg: 0.9, d: "Perforante de wolframio: atraviesa muros finos, chapa y placas de nivel III." },
    m856: { cal: "556", name: "M856 trazadora", short: "TRZ", tracer: 1, dmg: 0.97, d: "Deja estela visible: corrige el tiro, pero delata la posici\xF3n." },
    m80: { cal: "762n", name: "M80 FMJ", short: "FMJ", d: "Bala est\xE1ndar 7,62 OTAN." },
    m993: { cal: "762n", name: "M993 AP", short: "AP", pen: 0.45, plate: 1.7, dmg: 0.92, d: "N\xFAcleo de wolframio: atraviesa placas de nivel III y bloque fino." },
    m62: { cal: "762n", name: "M62 trazadora", short: "TRZ", tracer: 1, d: "Trazadora 7,62 OTAN." },
    ps: { cal: "762s", name: "57-N-231 PS", short: "PS", d: "Bala de n\xFAcleo de acero dulce, la est\xE1ndar del AK." },
    bp: { cal: "762s", name: "7N23 BP", short: "BP", pen: 0.55, plate: 1.9, dmg: 0.92, d: "Perforante de acero templado." },
    t45: { cal: "762s", name: "T-45M trazadora", short: "TRZ", tracer: 1, d: "Trazadora 7,62\xD739." },
    n7n6: { cal: "545", name: "7N6 PS", short: "PS", d: "Est\xE1ndar 5,45: cavidad de aire en la punta, voltea dentro del cuerpo.", dmg: 1.05 },
    n7n22: { cal: "545", name: "7N22 BP", short: "BP", pen: 0.55, plate: 2, dmg: 0.9, d: "Perforante 5,45." },
    lps: { cal: "762r", name: "57-N-323S LPS", short: "LPS", d: "Est\xE1ndar 7,62\xD754R." },
    b32: { cal: "762r", name: "B-32 API", short: "B-32", pen: 0.5, plate: 1.6, d: "Perforante incendiaria." },
    t46: { cal: "762r", name: "T-46 trazadora", short: "TRZ", tracer: 1, d: "Trazadora 7,62\xD754R." },
    fmj9: { cal: "9", name: "9 mm FMJ", short: "FMJ", d: "Encamisada est\xE1ndar." },
    jhp9: { cal: "9", name: "9 mm JHP", short: "JHP", pen: 1.8, plate: 0.6, dmg: 1.4, d: "Expansiva: mucho m\xE1s da\xF1o en carne, casi nada contra protecci\xF3n." },
    buck: { cal: "12g", name: "12/70 00 Buck", short: "BUCK", d: "Nueve perdigones de 8,4 mm. Devastador de cerca, se dispersa con la distancia." },
    slug: { cal: "12g", name: "12/70 Slug", short: "SLUG", pellets: 1, E: 7.2, dmg: 4.8, k: 0.55, pen: 0.8, plate: 0.8, d: "Bala \xFAnica de 28 g: alcance y penetraci\xF3n en puertas y chapa." },
    he40: { cal: "40", name: "M433 HEDP", short: "HEDP", d: "Doble prop\xF3sito: fragmentaci\xF3n y carga hueca ligera." },
    pg7v: { cal: "pg7", name: "PG-7V", short: "PG-7V", d: "Cohete de carga hueca." }
  };
  for (const k in AMMO) AMMO[k].id = k;
  var AMMO_DEF = { "556": "m855", "762n": "m80", "762s": "ps", "545": "n7n6", "762r": "lps", "9": "fmj9", "12g": "buck", "40": "he40", pg7: "pg7v" };
  var ammoOf = (w) => AMMO_DEF[CAL[w.magType]] || null;
  var AW = /* @__PURE__ */ new Map();
  function ammoW(w, ammo) {
    const A = AMMO[ammo];
    if (!A || ammo === AMMO_DEF[CAL[w.magType]]) return w;
    const key = w.id + "|" + ammo;
    let r = AW.get(key);
    if (r) return r;
    r = Object.assign(Object.create(w), { ammo, E0: w.E0 * (A.E || 1), dmg: w.dmg * (A.dmg || 1), pen: A.pen || 1, plate: A.plate || 1, k: w.k * (A.k || 1) });
    if (A.tracer) r.tracer = 1;
    if (A.pellets) r.pellets = A.pellets;
    AW.set(key, r);
    return r;
  }

  // js/sim/items.js
  var ITEMS = {
    // ---- cargadores y munición
    mag_stanag: { name: "Cargador STANAG", short: "STANAG", w: 1, h: 2, kind: "mag", magType: "stanag30", cap: 30, kg: 0.48, desc: "Cargador de 30 cartuchos 5.56\xD745 mm para M4A1." },
    box_m249: { name: "Caja de cinta M249", short: "Cinta 200", w: 2, h: 2, kind: "mag", magType: "m249_200", cap: 200, kg: 3.2, desc: "Caja de 200 cartuchos 5.56\xD745 mm en cinta para la M249." },
    mag_m14: { name: "Cargador M14", short: "M14 \xB7 20", w: 1, h: 2, kind: "mag", magType: "m14_20", cap: 20, kg: 0.65, desc: "Cargador de 20 cartuchos 7.62\xD751 mm para el Mk 14 EBR." },
    mag_glock: { name: "Cargador Glock", short: "Glock", w: 1, h: 1, kind: "mag", magType: "glock15", cap: 15, kg: 0.24, desc: "Cargador de 15 cartuchos 9\xD719 mm." },
    mag_akm: { name: "Cargador AKM", short: "AKM", w: 1, h: 2, kind: "mag", magType: "akm30", cap: 30, kg: 0.83, desc: "Cargador de 30 cartuchos 7.62\xD739 mm." },
    mag_ak74: { name: "Cargador AK-74", short: "AK-74", w: 1, h: 2, kind: "mag", magType: "ak74_30", cap: 30, kg: 0.55, desc: "Cargador de 30 cartuchos 5.45\xD739 mm." },
    box_pkm: { name: "Caja de cinta PKM", short: "Cinta 100", w: 2, h: 2, kind: "mag", magType: "pkm100", cap: 100, kg: 3.9, desc: "Caja de 100 cartuchos 7.62\xD754R en cinta." },
    mag_svd: { name: "Cargador SVD", short: "SVD", w: 1, h: 1, kind: "mag", magType: "svd10", cap: 10, kg: 0.33, desc: "Cargador de 10 cartuchos 7.62\xD754R." },
    mag_rpk45: { name: "Cargador RPK 45", short: "RPK 45", w: 1, h: 3, kind: "mag", magType: "akm30", cap: 45, kg: 1.1, desc: "Cargador largo de 45 cartuchos 7.62\xD739 mm. Encaja en el RPK y en cualquier AK de ese calibre." },
    pg7v: { name: "Cohete PG-7V", short: "PG-7V", w: 1, h: 3, kind: "mag", magType: "pg7", cap: 1, kg: 2.2, desc: "Cohete de carga hueca para el RPG-7. Se arma a los 5 m." },
    gl40: { name: "Granada 40 mm HE", short: "40 mm", w: 1, h: 1, kind: "mag", magType: "40mm", cap: 1, kg: 0.23, desc: "Granada de alto explosivo para el lanzagranadas M203. Se arma a los 14 m." },
    // ---- explosivos de mano
    frag: { name: "Granada M67", short: "M67", w: 1, h: 1, kind: "grenade", kg: 0.4, desc: "Granada de fragmentaci\xF3n. Espoleta de 4 s. Radio letal unos 5 m; la metralla hiere hasta 15 m. Lanzar con G." },
    // ---- médico
    bandage: { name: "Venda", short: "Venda", w: 1, h: 1, kind: "med", med: "bandage", uses: 1, time: 2.8, kg: 0.05, desc: "Cierra una hemorragia leve. Sobre una grave hace de vendaje compresivo: la frena a la mitad." },
    tourniquet: { name: "Torniquete CAT", short: "Torniq.", w: 1, h: 1, kind: "med", med: "tourniquet", uses: 1, time: 3.6, kg: 0.08, desc: "Corta toda hemorragia de un brazo o una pierna, tambi\xE9n las graves." },
    hemostatic: { name: "Vendaje hemost\xE1tico", short: "Hemost.", w: 1, h: 1, kind: "med", med: "hemostatic", uses: 1, time: 4, kg: 0.1, desc: "Gasa con agente coagulante: cierra una hemorragia grave en cualquier zona, tronco incluido." },
    splint: { name: "F\xE9rula", short: "F\xE9rula", w: 1, h: 2, kind: "med", med: "splint", uses: 1, time: 5, kg: 0.12, desc: "Inmoviliza una fractura de brazo o pierna." },
    painkiller: { name: "Analg\xE9sicos", short: "Analg.", w: 1, h: 1, kind: "med", med: "painkiller", uses: 4, time: 2, kg: 0.05, desc: "Anulan los efectos del dolor durante 3 minutos." },
    ifak: { name: "Botiqu\xEDn IFAK", short: "IFAK", w: 1, h: 1, kind: "med", med: "ifak", uses: 3, time: 2.6, kg: 0.3, desc: "Botiqu\xEDn individual: cierra una hemorragia leve y recupera 20 puntos de la zona." },
    surgical: { name: "Kit quir\xFArgico", short: "Cirug\xEDa", w: 2, h: 1, kind: "med", med: "surgical", uses: 2, time: 12, kg: 0.9, desc: "Recupera una extremidad destruida (pierde un 25 % de su m\xE1ximo)." },
    plasma: { name: "Expansor de plasma", short: "Plasma", w: 1, h: 2, kind: "med", med: "plasma", uses: 1, time: 7, kg: 0.55, desc: "+600 ml de volumen sangu\xEDneo. Con las hemorragias cerradas, pone en pie a un compa\xF1ero ca\xEDdo." },
    // ---- armas
    w_m4: { name: "M4A1", short: "M4A1", w: 4, h: 2, kind: "weapon", gun: "m4", slot: "primary", kg: 3.2 },
    w_m4gl: { name: "M4A1 + M203", short: "M4 \xB7 M203", w: 4, h: 2, kind: "weapon", gun: "m4gl", slot: "primary", kg: 4.6 },
    w_m249: { name: "M249 SAW", short: "M249", w: 5, h: 2, kind: "weapon", gun: "m249", slot: "primary", kg: 7.5 },
    w_mk14: { name: "Mk 14 EBR", short: "Mk 14", w: 4, h: 2, kind: "weapon", gun: "mk14", slot: "primary", kg: 5.1 },
    w_akm: { name: "AKM", short: "AKM", w: 4, h: 2, kind: "weapon", gun: "akm", slot: "primary", kg: 3.6 },
    w_ak74: { name: "AK-74", short: "AK-74", w: 4, h: 2, kind: "weapon", gun: "ak74", slot: "primary", kg: 3.4 },
    w_pkm: { name: "PKM", short: "PKM", w: 5, h: 2, kind: "weapon", gun: "pkm", slot: "primary", kg: 7.5 },
    w_svd: { name: "SVD Dragunov", short: "SVD", w: 5, h: 2, kind: "weapon", gun: "svd", slot: "primary", kg: 4.3 },
    w_m1014: { name: "Benelli M1014", short: "M1014", w: 4, h: 2, kind: "weapon", gun: "m1014", slot: "primary", kg: 3.8 },
    w_rpk: { name: "RPK", short: "RPK", w: 5, h: 2, kind: "weapon", gun: "rpk", slot: "primary", kg: 4.8 },
    w_rpg7: { name: "RPG-7", short: "RPG-7", w: 5, h: 2, kind: "weapon", gun: "rpg7", slot: "primary", kg: 6.3 },
    w_g19: { name: "Glock 19", short: "Glock", w: 2, h: 1, kind: "weapon", gun: "g19", slot: "sidearm", kg: 0.8 },
    // ---- equipo
    helmet: { name: "Casco bal\xEDstico", short: "Casco", w: 2, h: 2, kind: "helmet", slot: "helmet", kg: 1.4, desc: "Detiene metralla y pistola; a veces desv\xEDa un fusil." },
    armor: { name: "Portaplacas (nivel IV)", short: "Placas", w: 3, h: 3, kind: "armor", slot: "armor", kg: 7.2, desc: "Placas cer\xE1micas en pecho y espalda: paran fusil. El abdomen y las extremidades quedan al aire." },
    pack_assault: { name: "Mochila de asalto", short: "Mochila", w: 3, h: 3, kind: "pack", slot: "pack", grid: [5, 4], kg: 1.2 },
    pack_med: { name: "Mochila m\xE9dica", short: "M\xE9dica", w: 3, h: 3, kind: "pack", slot: "pack", grid: [6, 5], kg: 1.6 },
    pack_mg: { name: "Mochila de munici\xF3n", short: "Munici\xF3n", w: 3, h: 3, kind: "pack", slot: "pack", grid: [5, 5], kg: 1.5 },
    pack_ammo: { name: "Mochila de municionero", short: "Munic.", w: 3, h: 4, kind: "pack", slot: "pack", grid: [7, 6], kg: 1.9 }
  };
  var BOXN = { "556": 60, "762n": 40, "762s": 60, "545": 60, "762r": 40, "9": 50, "12g": 25 };
  for (const a in AMMO) {
    const A = AMMO[a], n = BOXN[A.cal];
    if (!n) continue;
    ITEMS["ammo_" + a] = { name: "Cartuchos " + A.name, short: A.short, w: 1, h: 1, kind: "ammo", ammo: a, cal: A.cal, cap: n, kg: A.cal === "12g" ? 0.045 * n : A.cal === "9" ? 0.012 * n : 0.02 * n, desc: A.d };
  }
  for (const k in ITEMS) ITEMS[k].id = k;
  var MAGTYPE = { m1014: "12g", rpk: "akm30", rpg7: "pg7", m4: "stanag30", m4gl: "stanag30", m249: "m249_200", mk14: "m14_20", g19: "glock15", akm: "akm30", ak74: "ak74_30", pkm: "pkm100", svd: "svd10", m203: "40mm" };
  var MAGITEM = { stanag30: "mag_stanag", m249_200: "box_m249", m14_20: "mag_m14", glock15: "mag_glock", akm30: "mag_akm", ak74_30: "mag_ak74", pkm100: "box_pkm", svd10: "mag_svd", "40mm": "gl40", pg7: "pg7v" };
  var UID = 1;
  var uidSpace = (k) => {
    UID = k * 1e9 + 1;
  };
  function mkItem(id, data = {}) {
    const d = ITEMS[id];
    const it = { uid: UID++, id, def: d, rot: false, x: 0, y: 0 };
    if (d.kind === "mag") {
      it.count = data.count ?? d.cap;
      it.ammo = data.ammo || AMMO_DEF[CAL[d.magType]] || null;
    }
    if (d.kind === "ammo") it.count = data.count ?? d.cap;
    if (d.kind === "med") it.uses = data.uses ?? d.uses;
    if (d.kind === "weapon") it.gun = data.gun || makeGun(d.gun, 1);
    if (d.kind === "pack") it.grid = new Grid(d.grid[0], d.grid[1], d.name);
    return it;
  }
  var GUN_KEYS = ["id", "mag", "chamber", "ammo", "mags", "mode", "heat", "hot", "jam", "magDef", "prefAmmo", "empty"];
  var packGun = (g) => {
    const o = {};
    for (const k of GUN_KEYS) if (g[k] !== void 0 && g[k] !== null) o[k] = k === "heat" ? +g[k].toFixed(2) : k === "mags" ? g[k].slice() : g[k];
    return o;
  };
  var unpackGun = (o) => {
    const g = makeGun(o.id, 1);
    for (const k of GUN_KEYS) if (o[k] !== void 0) g[k] = o[k];
    return g;
  };
  function packItem(it) {
    const o = { u: it.uid, i: it.id, x: it.x, y: it.y, r: it.rot ? 1 : 0 };
    if (it.count !== void 0) o.c = it.count;
    if (it.ammo) o.a = it.ammo;
    if (it.uses !== void 0) o.n = it.uses;
    if (it.gun) o.g = packGun(it.gun);
    if (it.gl) o.gl = packGun(it.gl);
    if (it.grid) o.in = it.grid.items.map(packItem);
    return o;
  }
  function unpackItem(o) {
    const d = o && ITEMS[o.i];
    if (!d) return null;
    const it = mkItem(o.i, { count: o.c === void 0 ? void 0 : Math.max(0, Math.min(d.cap ?? 1, o.c | 0)), ammo: AMMO[o.a] ? o.a : void 0, uses: o.n, gun: o.g && WEAPONS[o.g.id] ? unpackGun(o.g) : void 0 });
    if (o.a && AMMO[o.a]) it.ammo = o.a;
    if (o.gl) it.gl = unpackGun(o.gl);
    it.uid = o.u;
    it.x = o.x | 0;
    it.y = o.y | 0;
    it.rot = !!o.r;
    if (o.in && it.grid) for (const q of o.in) {
      const c = unpackItem(q);
      if (c) it.grid.place(c, c.x, c.y, c.rot) || it.grid.add(c);
    }
    return it;
  }
  var iw = (it) => it.rot ? it.def.h : it.def.w;
  var ih = (it) => it.rot ? it.def.w : it.def.h;
  var Grid = class {
    constructor(w, h, name) {
      this.w = w;
      this.h = h;
      this.name = name;
      this.items = [];
    }
    occ(ignore) {
      const o = new Uint8Array(this.w * this.h);
      for (const it of this.items) {
        if (it === ignore) continue;
        for (let y = 0; y < ih(it); y++) for (let x = 0; x < iw(it); x++) o[(it.y + y) * this.w + it.x + x] = 1;
      }
      return o;
    }
    fits(it, x, y, rot = it.rot, ignore = it) {
      const w = rot ? it.def.h : it.def.w, h = rot ? it.def.w : it.def.h;
      if (x < 0 || y < 0 || x + w > this.w || y + h > this.h) return false;
      const o = this.occ(ignore);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (o[(y + j) * this.w + x + i]) return false;
      return true;
    }
    place(it, x, y, rot = it.rot) {
      if (!this.fits(it, x, y, rot)) return false;
      it.rot = rot;
      it.x = x;
      it.y = y;
      if (!this.items.includes(it)) this.items.push(it);
      it.parent = this;
      return true;
    }
    // busca hueco: primero sin girar, luego girado
    add(it) {
      for (const rot of [it.rot, !it.rot]) for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.fits(it, x, y, rot)) return this.place(it, x, y, rot);
      return false;
    }
    remove(it) {
      const i = this.items.indexOf(it);
      if (i >= 0) this.items.splice(i, 1);
      if (it.parent === this) it.parent = null;
    }
    weight() {
      return this.items.reduce((s, it) => s + itemKg(it), 0);
    }
  };
  function itemKg(it) {
    let k = it.def.kg || 0.1;
    if (it.grid) k += it.grid.weight();
    if (it.def.kind === "mag") k *= 0.35 + 0.65 * (it.count / it.def.cap);
    return k;
  }
  var Inventory = class {
    constructor() {
      this.slots = { primary: null, sidearm: null, helmet: null, armor: null, pack: null };
      this.rig = new Grid(5, 3, "Portaplacas");
      this.pockets = new Grid(4, 1, "Bolsillos");
      this.quick = ["bandage", "tourniquet", "frag", "ifak"];
    }
    get pack() {
      return this.slots.pack ? this.slots.pack.grid : null;
    }
    // contenedores de acceso rápido primero (recarga rápida), mochila después
    grids() {
      return [this.rig, this.pockets, this.pack].filter(Boolean);
    }
    all() {
      const out = [];
      for (const g of this.grids()) for (const it of g.items) out.push(it);
      return out;
    }
    add(it, prefer) {
      if (prefer && prefer.add(it)) return true;
      for (const g of this.grids()) if (g.add(it)) return true;
      return false;
    }
    // mejor cargador compatible (más balas), con su contenedor
    // el cargador elegido a mano tiene prioridad; si no, el del mismo tipo de munición con más balas (chaleco antes que mochila)
    bestMag(magType, pref) {
      if (this.nextMag && this.nextMag.parent && this.nextMag.count > 0 && this.nextMag.def.magType === magType && this.grids().includes(this.nextMag.parent)) {
        const m = this.nextMag;
        this.nextMag = null;
        return m;
      }
      let best = null, bs = -1;
      for (const g of this.grids()) for (const it of g.items) if (it.def.magType === magType && it.count > 0) {
        const sc = it.count + (it.ammo === pref ? 1e3 : 0) - (g === this.pack ? 3 : 0);
        if (sc > bs) {
          bs = sc;
          best = it;
        }
      }
      return best;
    }
    // cartuchos sueltos de un calibre (cajas), con preferencia de tipo
    shells(cal, pref) {
      const am2 = (it) => it.ammo || it.def.ammo;
      let best = null;
      for (const it of this.all()) if (it.def.kind === "ammo" && it.def.cal === cal && it.count > 0 && (!best || (am2(it) === pref) > (am2(best) === pref))) best = it;
      return best;
    }
    // tipos de munición que llevas para un arma (cargadores de su tipo o cartuchos de su calibre)
    ammoTypes(w) {
      const out = [];
      for (const it of this.all()) {
        const t = w.tube ? it.def.kind === "ammo" && it.def.cal === "12g" && it.count > 0 ? it.ammo || it.def.ammo : null : it.def.magType === w.magType && it.count > 0 ? it.ammo : null;
        if (t && !out.includes(t)) out.push(t);
      }
      return out;
    }
    shellCount(cal) {
      let n = 0;
      for (const it of this.all()) if (it.def.kind === "ammo" && it.def.cal === cal) n += it.count;
      return n;
    }
    mags(magType) {
      const out = [];
      for (const g of this.grids()) for (const it of g.items) if (it.def.magType === magType && it.count > 0) out.push(it.count);
      return out;
    }
    count(pred) {
      let n = 0;
      for (const it of this.all()) if (pred(it)) n += it.def.kind === "med" ? it.uses : it.def.kind === "ammo" ? it.count : 1;
      return n;
    }
    find(pred) {
      for (const g of this.grids()) for (const it of g.items) if (pred(it)) return it;
      return null;
    }
    meds() {
      const m = {};
      for (const it of this.all()) if (it.def.kind === "med") {
        m[it.def.med] = m[it.def.med] || { n: 0, items: [], def: it.def };
        m[it.def.med].n += it.uses;
        m[it.def.med].items.push(it);
      }
      return m;
    }
    consume(it, n = 1) {
      if (it.def.kind === "ammo") {
        it.count -= n;
        if (it.count <= 0 && it.parent) it.parent.remove(it);
        return;
      }
      if (it.def.kind === "med") {
        it.uses -= n;
        if (it.uses <= 0 && it.parent) it.parent.remove(it);
      } else if (it.parent) it.parent.remove(it);
    }
    weight() {
      let k = 0;
      for (const s in this.slots) if (this.slots[s]) k += itemKg(this.slots[s]);
      return k + this.rig.weight() + this.pockets.weight();
    }
  };
  var ROLES = {
    rifle: {
      name: "Fusilero",
      tag: "FUS",
      desc: "Vers\xE1til y ligero. M\xE1s cargadores y granadas de mano; el que entra primero en las habitaciones.",
      stats: { fuego: 3, movilidad: 4, alcance: 3, apoyo: 2 },
      gear: { primary: "w_m4", pack: "pack_assault", rig: [["mag_stanag", 4], ["mag_stanag", 2, "m995"], ["frag", 2]], pockets: [["bandage", 1], ["tourniquet", 1], ["frag", 1], ["mag_glock", 1]], packItems: [["mag_stanag", 2], ["mag_stanag", 1, "m856"], ["ammo_m995", 1], ["ifak", 1], ["bandage", 2], ["painkiller", 1], ["mag_glock", 1], ["frag", 1]] }
    },
    mg: {
      name: "Ametrallador",
      tag: "AMT",
      desc: "M249 con cinta de 200. Fuego de supresi\xF3n continuo; pesado y lento al recargar.",
      stats: { fuego: 5, movilidad: 2, alcance: 4, apoyo: 3 },
      gear: { primary: "w_m249", pack: "pack_mg", rig: [["frag", 1], ["mag_glock", 2]], pockets: [["bandage", 1], ["tourniquet", 1]], packItems: [["box_m249", 3], ["box_m249", 1, "m995"], ["ifak", 1], ["bandage", 1]] }
    },
    gren: {
      name: "Granadero",
      tag: "GRA",
      desc: "M4 con lanzagranadas M203: revienta posiciones tras cobertura de 30 a 150 m. Se usa con 3 o con V sin cambiar de arma.",
      stats: { fuego: 4, movilidad: 3, alcance: 4, apoyo: 3 },
      gear: { primary: "w_m4gl", pack: "pack_assault", rig: [["mag_stanag", 4], ["gl40", 4]], pockets: [["bandage", 1], ["tourniquet", 1], ["frag", 1], ["mag_glock", 1]], packItems: [["gl40", 8], ["mag_stanag", 2], ["ifak", 1], ["bandage", 1]] }
    },
    medic: {
      name: "M\xE9dico",
      tag: "MED",
      desc: "Trata un 40 % m\xE1s r\xE1pido y lleva material para todos: plasma, cirug\xEDa, f\xE9rulas. Puede levantar a un compa\xF1ero ca\xEDdo.",
      stats: { fuego: 2, movilidad: 4, alcance: 2, apoyo: 5 },
      gear: { primary: "w_m4", pack: "pack_med", rig: [["mag_stanag", 5], ["frag", 1]], pockets: [["tourniquet", 2], ["hemostatic", 2]], packItems: [["bandage", 6], ["tourniquet", 3], ["hemostatic", 4], ["splint", 3], ["painkiller", 2], ["ifak", 2], ["plasma", 3], ["surgical", 1], ["mag_stanag", 1]] }
    },
    dmr: {
      name: "Tirador",
      tag: "TIR",
      desc: "Mk 14 EBR con visor: disparos precisos a larga distancia. Cadencia lenta, mal en espacios cerrados.",
      stats: { fuego: 3, movilidad: 3, alcance: 5, apoyo: 2 },
      gear: { primary: "w_mk14", pack: "pack_assault", rig: [["mag_m14", 4], ["mag_m14", 2, "m993"]], pockets: [["bandage", 1], ["tourniquet", 1], ["frag", 1], ["mag_glock", 1]], packItems: [["mag_m14", 2], ["ammo_m993", 1], ["ifak", 1], ["bandage", 1], ["painkiller", 1], ["mag_glock", 1]] }
    },
    ammo: {
      name: "Municionero",
      tag: "MUN",
      desc: "Lleva munici\xF3n para todo el equipo: cargadores de fusil, cintas, cartuchos y 40 mm. Se la pasa a quien va corto (K al lado de un compa\xF1ero).",
      stats: { fuego: 3, movilidad: 2, alcance: 3, apoyo: 5 },
      gear: { primary: "w_m4", pack: "pack_ammo", rig: [["mag_stanag", 4], ["frag", 1]], pockets: [["bandage", 1], ["tourniquet", 1], ["mag_glock", 1]], packItems: [["mag_stanag", 6], ["box_m249", 1], ["mag_m14", 3], ["ammo_buck", 2], ["ammo_slug", 1], ["gl40", 4], ["mag_glock", 2], ["ifak", 1]] }
    },
    assault: {
      name: "Asalto",
      tag: "ASL",
      desc: "Benelli M1014 para entrar en habitaciones: perdigones 00 a corta distancia y slugs para puertas y chapa. Se recarga cartucho a cartucho (R).",
      stats: { fuego: 5, movilidad: 4, alcance: 1, apoyo: 2 },
      gear: { primary: "w_m1014", pack: "pack_assault", rig: [["ammo_buck", 2], ["ammo_slug", 1], ["frag", 2]], pockets: [["bandage", 1], ["tourniquet", 1], ["frag", 1], ["mag_glock", 1]], packItems: [["ammo_buck", 2], ["ammo_slug", 1], ["ifak", 1], ["bandage", 2], ["mag_glock", 2], ["ammo_jhp9", 1], ["frag", 1]] }
    }
  };
  var ROLE_ORDER = ["rifle", "mg", "gren", "medic", "dmr", "assault", "ammo"];
  var needsOf = (a) => {
    if (a.remote) return a.netAmmo && WEAPONS[a.netAmmo.w] ? { w: WEAPONS[a.netAmmo.w], gl: !!a.netAmmo.gl, n: a.netAmmo.n } : null;
    const g = a.primary || a.guns && a.guns[0];
    if (!g || !a.inv) return null;
    const w = g.w;
    return { w, gl: !!g.gl, n: w.tube ? Math.floor(a.inv.shellCount("12g") / 8) : a.inv.mags(w.magType).length };
  };
  var ammoState = (a) => {
    const q = needsOf(a);
    return q && { w: q.w.id, gl: q.gl ? 1 : 0, n: q.n };
  };
  function spareAmmo(a) {
    const q = needsOf(a);
    return q ? q.n : 99;
  }
  function lowAmmo(a) {
    return a.alive && spareAmmo(a) <= 1;
  }
  var isMain = (it, w) => w.tube ? it.def.kind === "ammo" && it.def.cal === "12g" : it.def.magType === w.magType && it.count > 0;
  function suits(it, recv) {
    const q = needsOf(recv);
    return !!q && (isMain(it, q.w) || q.gl && it.def.magType === "40mm");
  }
  function suppliesFor(giver, recv) {
    const q = needsOf(recv);
    if (!q || !giver.inv) return [];
    const all = giver.inv.all();
    return all.filter((it) => isMain(it, q.w)).slice(0, 3).concat(q.gl ? all.filter((it) => it.def.magType === "40mm").slice(0, 2) : []);
  }
  function canSupply(giver, recv) {
    return giver !== recv && giver.role === "ammo" && suppliesFor(giver, recv).length > 0;
  }
  function receiveItems(recv, items) {
    const left = items.filter((it) => !recv.inv.add(it));
    recv.syncMags?.();
    return left;
  }
  function supply(g, giver, recv) {
    const items = suppliesFor(giver, recv).filter((it) => it.parent);
    if (!items.length) return 0;
    for (const it of items) it.parent.remove(it);
    if (recv.remote) {
      recv.netAmmo.n += items.length;
      g.net.sendSupply(giver, recv, items);
      giver.syncMags?.();
      return items.length;
    }
    const left = receiveItems(recv, items);
    for (const it of left) giver.inv.add(it);
    giver.syncMags?.();
    return items.length - left.length;
  }
  function squadRoles(playerRole) {
    return ["mg", "medic", "gren", "rifle", "assault", "dmr"].filter((r) => r !== playerRole).slice(0, 3);
  }
  function ammoChoices(role) {
    const it = mkItem(ROLES[role].gear.primary), w = it.gun?.w;
    if (!w) return [];
    const cal = w.tube ? "12g" : CAL[w.magType];
    if (!cal) return [];
    return Object.values(AMMO).filter((A) => A.cal === cal && ITEMS["ammo_" + A.id]).map((A) => A.id);
  }
  function buildLoadout(role, ammo) {
    const inv = buildLoadout0(role);
    if (ammo && ammo !== "mix") setLoadAmmo(inv, ammo);
    return inv;
  }
  function setLoadAmmo(inv, ammo) {
    const P = inv.slots.primary, w = P?.gun?.w, A = AMMO[ammo];
    if (!w || !A) return;
    const cal = w.tube ? "12g" : CAL[w.magType];
    if (A.cal !== cal) return;
    for (const it of inv.all()) {
      if (w.tube) {
        if (it.def.kind === "ammo" && it.def.cal === "12g" && it.def.ammo !== ammo) {
          const par = it.parent, x = it.x, y = it.y, rot = it.rot, n = mkItem("ammo_" + ammo);
          par.remove(it);
          if (!(par.fits(n, x, y, rot) && par.place(n, x, y, rot))) par.add(n) || inv.add(n);
        }
      } else if (it.def.kind === "mag" && it.def.magType === w.magType) it.ammo = ammo;
    }
    P.gun.ammo = ammo;
  }
  function buildLoadout0(role) {
    const R2 = ROLES[role].gear, inv = new Inventory();
    inv.slots.primary = mkItem(R2.primary);
    inv.slots.sidearm = mkItem("w_g19");
    inv.slots.helmet = mkItem("helmet");
    inv.slots.armor = mkItem("armor");
    inv.slots.pack = mkItem(R2.pack);
    const mk2 = (id, am2) => mkItem(id, am2 ? { ammo: am2 } : {});
    for (const [id, n, am2] of R2.rig) for (let k = 0; k < n; k++) inv.rig.add(mk2(id, am2)) || inv.pack.add(mk2(id, am2));
    for (const [id, n, am2] of R2.pockets) for (let k = 0; k < n; k++) inv.pockets.add(mk2(id, am2)) || inv.pack.add(mk2(id, am2));
    for (const [id, n, am2] of R2.packItems) for (let k = 0; k < n; k++) inv.pack.add(mk2(id, am2));
    if (R2.loaded) inv.slots.primary.gun.ammo = R2.loaded;
    if (role === "medic") inv.quick = ["bandage", "tourniquet", "hemostatic", "plasma"];
    return inv;
  }
  function lootOf(actor, rng2) {
    const g = new Grid(8, 6, "Cuerpo");
    for (const gun of actor.guns) {
      if (ITEMS["w_" + gun.id]) g.add(mkItem("w_" + gun.id, { gun }));
      for (const n of gun.mags) {
        const mi = gun.id === "rpk" ? "mag_rpk45" : MAGITEM[MAGTYPE[gun.id]];
        if (mi) g.add(mkItem(mi, { count: Math.min(n, ITEMS[mi].cap), ammo: gun.ammo }));
      }
    }
    if (actor.grenades > 0) for (let k = 0; k < actor.grenades; k++) g.add(mkItem("frag"));
    if (actor.bandages > 0 && rng2() < 0.6) g.add(mkItem("bandage"));
    if (rng2() < 0.15) g.add(mkItem("painkiller", { uses: 1 + (rng2() * 3 | 0) }));
    return g;
  }

  // js/sim/kit.js
  var C2 = (s) => parseInt(s.slice(1), 16);
  var shade2 = (c, f) => {
    let r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
    r = Math.min(255, r * f) | 0;
    g = Math.min(255, g * f) | 0;
    b = Math.min(255, b * f) | 0;
    return r << 16 | g << 8 | b;
  };
  function makeKit(type, seed, role) {
    if (type === "operator") return Object.assign({ role }, { uni: C2("#857a5c"), vest: C2("#6f6448"), pouch: C2("#5e5440"), pack: C2("#685e44"), helm: C2("#77694e"), head: "helmet", headset: 1, glove: C2("#35302a"), pants: C2("#7a7054"), boot: C2("#4a3c2c"), skin: C2("#a37c5c"), camo: 1 }, role === "medic" ? { pack: C2("#5d634a"), medpack: 1 } : role === "mg" ? { pack: C2("#5a5240"), ammopack: 1 } : role === "gren" ? { bando: 1 } : {});
    const r = new RNG(seed * 977 + 13);
    const shirts = ["#5a5a3e", "#2b2b2b", "#857655", "#4e5640", "#2c3a56", "#6a4a34", "#3e4a3a"];
    const vests = ["#4a4a32", "#262626", "#7a6a4c", "#3a3e2c"];
    const pants = ["#3a4a5e", "#7a6e52", "#262626", "#4e5640", "#5a4c3a"];
    const heads = ["shemagh", "shemagh", "helmet", "cap", "bare", "shemagh2", "beanie"];
    const thobe = r.chance(0.24), tcol = r.pick(["#d9d3c4", "#bdb5a2", "#8e8778", "#5d5a52", "#e4e0d6"]);
    const k = { uni: C2(r.pick(shirts)), vest: C2(r.pick(vests)), pouch: C2(r.pick(vests)), pack: r.chance(0.4) ? C2(r.pick(vests)) : 0, helm: C2(r.pick(["#4a5236", "#5a5a46", "#2e3228"])), head: r.pick(heads), headset: 0, glove: r.chance(0.5) ? C2("#2a2622") : C2(r.pick(["#8a6448", "#6e4e38", "#a37c5c"])), pants: C2(r.pick(pants)), boot: C2(r.pick(["#2a221a", "#3a3028", "#d8d4cc", "#1a1a1a"])), skin: C2(r.pick(["#8a6448", "#6e4e38", "#a37c5c", "#7a5a40"])), scarf: C2(r.pick(["#c8bfae", "#d8d4cc", "#2a2a2a"])), scarfAcc: C2(r.pick(["#8a2420", "#2a2a2a", "#3a4a6a"])), chestRig: r.chance(0.8) ? 1 : 0 };
    if (thobe) {
      k.thobe = 1;
      k.uni = C2(tcol);
      k.pants = shade2(C2(tcol), 0.92);
    }
    if (role === "leader") {
      k.radio = 1;
      k.chestRig = 1;
      k.head = r.pick(["shemagh2", "cap", "shemagh"]);
    }
    if (role === "dm") {
      k.head = r.pick(["shemagh", "beanie", "bare"]);
    }
    return k;
  }

  // js/sim/spatial.js
  var CELL2 = 6;
  var SLACK = 0.6;
  var EMPTY = [];
  var ActorIndex = class {
    constructor() {
      this.cells = /* @__PURE__ */ new Map();
      this.foes = [[], []];
    }
    rebuild(actors) {
      for (const c of this.cells.values()) c.length = 0;
      this.foes[0].length = this.foes[1].length = 0;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        a._ix = i;
        if (!a.alive) continue;
        const k = Math.floor(a.x / CELL2) * 4096 + Math.floor(a.y / CELL2);
        let c = this.cells.get(k);
        if (!c) this.cells.set(k, c = []);
        c.push(a);
        if (a.team === 0) this.foes[1].push(a);
        else if (a.team === 1) this.foes[0].push(a);
      }
    }
    // vivos dentro del rectángulo (con holgura): el que llama sigue comprobando la distancia exacta y que sigan vivos
    box(x0, y0, x1, y1) {
      const cx0 = Math.floor((x0 - SLACK) / CELL2), cx1 = Math.floor((x1 + SLACK) / CELL2), cy0 = Math.floor((y0 - SLACK) / CELL2), cy1 = Math.floor((y1 + SLACK) / CELL2);
      let out = null;
      if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > this.cells.size) {
        for (const [k, c] of this.cells) {
          if (!c.length) continue;
          const cx = Math.floor(k / 4096), cy = k - cx * 4096;
          if (cx >= cx0 && cx <= cx1 && cy >= cy0 && cy <= cy1) out = out ? out.concat(c) : c.slice();
        }
      } else for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
        const c = this.cells.get(cx * 4096 + cy);
        if (c && c.length) out = out ? out.concat(c) : c.slice();
      }
      return out ? out.length > 1 ? out.sort(byIx) : out : EMPTY;
    }
  };
  var byIx = (a, b) => a._ix - b._ix;
  var near = (g, x, y, r) => g.index ? g.index.box(x - r, y - r, x + r, y + r) : g.actors;
  var nearSeg = (g, ax, ay, bx, by, r) => g.index ? g.index.box(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r) : g.actors;

  // js/sim/actors.js
  var PARTS = { head: 35, thorax: 85, stomach: 70, armL: 60, armR: 60, legL: 65, legR: 65 };
  var Health = class {
    constructor(o = {}) {
      this.p = {};
      for (const k in PARTS) this.p[k] = PARTS[k] * (o.hp || 1);
      this.max = Object.assign({}, this.p);
      this.blood = 5e3;
      this.bleeds = [];
      this.pain = 0;
      this.dead = false;
      this.cause = "";
      this.plate = o.plate ? 100 : 0;
      this.helmet = o.helmet || 0;
      this.plateClass = o.plate || 0;
      this.frac = /* @__PURE__ */ new Set();
      this.tq = /* @__PURE__ */ new Set();
      this.painkT = 0;
    }
    get painEff() {
      return this.painkT > 0 ? 0 : this.pain;
    }
    heavy(part2) {
      return this.bleeds.some((b) => b.part === part2 && b.heavy);
    }
    light(part2) {
      return this.bleeds.some((b) => b.part === part2 && !b.heavy);
    }
    destroyed(part2) {
      return this.p[part2] <= 0;
    }
    // ¿se puede aplicar este tratamiento a esta zona? { ok, why }
    canTreat(med, part2) {
      const limb = /arm|leg/.test(part2), hb = this.heavy(part2), lb = this.light(part2), anyB = hb || lb;
      switch (med) {
        case "bandage":
          return lb ? { ok: true } : hb ? { ok: true, why: "Frena una hemorragia grave a la mitad (dos vendas la dejan en leve)" } : { ok: false, why: "Sin hemorragia en esta zona" };
        case "tourniquet":
          return !limb ? { ok: false, why: "Solo en brazos o piernas" } : anyB ? { ok: true } : { ok: false, why: "Sin hemorragia en esta zona" };
        case "hemostatic":
          return anyB ? { ok: true } : { ok: false, why: "Sin hemorragia en esta zona" };
        case "splint":
          return !limb ? { ok: false, why: "Solo en brazos o piernas" } : this.frac.has(part2) ? { ok: true } : { ok: false, why: "No hay fractura" };
        case "painkiller":
          return { ok: true };
        case "ifak":
          return lb || this.p[part2] < this.max[part2] ? this.destroyed(part2) ? { ok: false, why: "Zona destruida: hace falta cirug\xEDa" } : { ok: true } : { ok: false, why: "Zona sin da\xF1os" };
        case "surgical":
          return limb && this.destroyed(part2) ? { ok: true } : { ok: false, why: limb ? "La extremidad no est\xE1 destruida" : "Solo en extremidades destruidas" };
        case "plasma":
          return this.blood < 4900 ? { ok: true } : { ok: false, why: "Volumen sangu\xEDneo completo" };
      }
      return { ok: false, why: "" };
    }
    // aplica un tratamiento; devuelve una frase de resultado
    treat(med, part2) {
      const i = (pred) => this.bleeds.findIndex(pred);
      switch (med) {
        case "bandage": {
          const k = i((b) => b.part === part2 && !b.heavy);
          if (k >= 0) {
            this.bleeds.splice(k, 1);
            return "Hemorragia leve cerrada";
          }
          const h = this.bleeds.find((b) => b.part === part2 && b.heavy);
          if (h) {
            h.rate *= 0.55;
            if (h.rate < 6) {
              h.heavy = false;
              return "Vendaje compresivo: la hemorragia grave queda en leve";
            }
            return "Vendaje compresivo: frena la hemorragia, pero sigue siendo grave";
          }
          return "";
        }
        case "tourniquet": {
          this.bleeds = this.bleeds.filter((b) => b.part !== part2);
          this.tq.add(part2);
          return "Torniquete puesto: hemorragia cortada";
        }
        case "hemostatic": {
          let k = i((b) => b.part === part2 && b.heavy);
          if (k < 0) k = i((b) => b.part === part2);
          if (k >= 0) this.bleeds.splice(k, 1);
          return "Hemorragia cerrada con hemost\xE1tico";
        }
        case "splint":
          this.frac.delete(part2);
          return "Fractura inmovilizada";
        case "painkiller":
          this.painkT = 180;
          return "Analg\xE9sicos: sin dolor durante 3 min";
        case "ifak": {
          const k = i((b) => b.part === part2 && !b.heavy);
          if (k >= 0) this.bleeds.splice(k, 1);
          this.p[part2] = Math.min(this.max[part2], this.p[part2] + 20);
          return "Zona tratada (+20)";
        }
        case "surgical":
          this.max[part2] *= 0.75;
          this.p[part2] = Math.max(1, this.max[part2] * 0.3);
          return "Extremidad recuperada";
        case "plasma":
          this.blood = Math.min(5e3, this.blood + 600);
          return "+600 ml de sangre";
      }
      return "";
    }
    // devuelve { pen, blunt, part, dmg }
    // force: { pen, prot } cuando el resultado lo decide otro (el anfitrión en red)
    hit(part2, dmg, E, force) {
      let pen = true, prot = "";
      if (force) {
        pen = force.pen;
        prot = force.prot || "";
        if (prot === "plate") this.plate = Math.max(0, this.plate - E / 45);
      } else {
        if (part2 === "thorax" && this.plate > 0 && E < 3300) {
          pen = false;
          prot = "plate";
          this.plate -= E / 45;
        }
        if (part2 === "head" && this.helmet) {
          if (E < 750) {
            pen = false;
            prot = "helmet";
          } else if (E < 1600 && S.next() < 0.3) {
            pen = false;
            prot = "helmet";
          }
        }
      }
      let d = pen ? dmg : dmg * 0.09;
      if (/arm|leg/.test(part2) && this.p[part2] <= 0 && pen) {
        this.p.thorax -= d * 0.3;
        this.p.stomach -= d * 0.2;
      }
      this.p[part2] -= d;
      this.pain = Math.min(1, this.pain + (pen ? 0.45 : 0.3));
      if (pen) {
        const heavy = (part2 === "thorax" || part2 === "stomach" ? 0.45 : part2.startsWith("leg") ? 0.3 : 0.18) * (E > 2500 ? 1.2 : 1), hv = S.next() < heavy, rate = hv ? srnd(8, 14) : srnd(2.2, 5);
        const ex = this.bleeds.find((b) => b.part === part2);
        if (ex) {
          ex.rate = Math.max(ex.rate, rate) + Math.min(ex.rate, rate) * 0.4;
          ex.heavy = ex.heavy || hv;
          ex.n = (ex.n || 1) + 1;
          ex.age = 0;
        } else this.bleeds.push({ part: part2, rate, heavy: hv, n: 1, age: 0 });
        if (/arm|leg/.test(part2) && S.next() < (E > 1200 ? 0.4 : 0.18)) this.frac.add(part2);
      }
      if (this.p.head <= 0) {
        this.dead = true;
        this.cause = "cabeza";
      }
      if (this.p.thorax <= 0) {
        this.dead = true;
        this.cause = "t\xF3rax";
      }
      return { pen, prot, part: part2, dmg: d };
    }
    // act: multiplicador por actividad (correr bombea más sangre; quieto o agachado, menos)
    update(dt, act = 1) {
      for (let k = this.bleeds.length - 1; k >= 0; k--) {
        const b = this.bleeds[k];
        b.age = (b.age || 0) + dt;
        b.rate *= Math.exp(-dt / (b.heavy ? 1200 : 120));
        if (!b.heavy && b.rate < 0.6) this.bleeds.splice(k, 1);
      }
      const press = clamp((this.blood - 1500) / 3500, 0.65, 1);
      let r = 0;
      for (const b of this.bleeds) r += b.rate;
      this.blood -= r * dt * press * act;
      if (!this.bleeds.length && this.blood < 4400) this.blood += 0.5 * dt;
      this.pain = Math.max(0, this.pain - dt * 0.12);
      this.painkT -= dt;
      if (this.frac.size && this.painkT <= 0) this.pain = Math.max(this.pain, 0.35);
      for (const k of ["armL", "armR", "legL", "legR", "stomach"]) this.p[k] = Math.max(-20, this.p[k]);
      if (this.blood < 2700 && !this.dead) {
        this.dead = true;
        this.cause = "hemorragia";
      }
    }
    bleedRate() {
      return this.bleeds.reduce((s, b) => s + b.rate, 0) * clamp((this.blood - 1500) / 3500, 0.65, 1);
    }
    bandage() {
      if (!this.bleeds.length) return false;
      this.bleeds.sort((a, b2) => b2.rate - a.rate);
      const b = this.bleeds[0];
      if (b.heavy && b.rate > 9) {
        b.rate *= 0.45;
        b.heavy = false;
      } else this.bleeds.shift();
      this.pain = Math.max(0, this.pain - 0.15);
      return true;
    }
    legFactor() {
      const l = (clamp(this.p.legL / this.max.legL, 0, 1) + clamp(this.p.legR / this.max.legR, 0, 1)) / 2;
      let f = 0.55 + 0.45 * l;
      for (const k of ["legL", "legR"]) if (this.frac.has(k) && this.painkT <= 0) f *= 0.72;
      return f;
    }
    armFactor() {
      const a = (clamp(this.p.armL / this.max.armL, 0, 1) + clamp(this.p.armR / this.max.armR, 0, 1)) / 2;
      let f = 1 + (1 - a) * 1.8;
      for (const k of ["armL", "armR"]) if (this.frac.has(k)) f += this.painkT > 0 ? 0.35 : 0.9;
      return f;
    }
  };
  function applyTreat(target, med, part2) {
    const msg = target.health.treat(med, part2);
    if (target.downed && target.health.blood > 3700 && !target.health.bleeds.some((b) => b.heavy) && target.health.legFactor() > 0.5 && target.health.p.thorax > 20) {
      target.downed = false;
      target.revived = true;
    }
    return msg;
  }
  var Actor = class {
    constructor(game2, o) {
      this.g = game2;
      this.id = game2.nextId = (game2.nextId || 0) + 1;
      this.team = o.team;
      this.isPlayer = !!o.player;
      this.x = o.x;
      this.y = o.y;
      this.px = o.x;
      this.py = o.y;
      this.vx = 0;
      this.vy = 0;
      this.r = 0.27;
      this.aim = o.dir || 0;
      this.aimP = this.aim;
      this.crouch = !!o.crouch;
      this.sprint = false;
      this.ads = false;
      this.alive = true;
      this.downed = false;
      this.health = new Health(o.armor || {});
      this.guns = (o.guns || ["akm"]).map((id) => makeGun(id, o.mags));
      this.gi = 0;
      this.kit = makeKit(o.kit || "militia", this.id, o.role);
      this.role = o.role || null;
      this.grenades = o.grenades || 0;
      this.act = null;
      this.bandages = o.bandages ?? 2;
      this.indoor = false;
      this.low = false;
      this.blind = false;
      this.dragged = null;
      this.stepD = 0;
      this.foot = 1;
      this.bloody = 0;
      this.lastShot = -99;
      this.supp = 0;
      this.litT = 0;
      this.flashlight = false;
      this.speed = 0;
      this.recoilV = 0;
      this.hitDirT = 0;
      this.sunlit = 1;
      this._sunT = 0;
    }
    // el lanzagranadas bajo el cañón va unido al fusil: «gun» es el M203 mientras se usa (modo GL)
    get gun() {
      if (this.mount) return this.mount.gun;
      const p = this.guns[this.gi];
      return this.glMode && p && p.gl ? p.gl : p;
    }
    get primary() {
      return this.guns[this.gi];
    }
    // pasar la mano al gatillo del M203 o volver al del fusil: sin cambiar de arma
    toggleGL(on = !this.glMode) {
      const p = this.guns[this.gi];
      if (!p || !p.gl || on === !!this.glMode) return false;
      if (this.gun.reload >= 0 || this.busy || this.act && (this.act.type === "switch" || this.act.type === "glswap")) return false;
      this.g.audio?.foley("selector", this.x, this.y, 0.9);
      this.act = { type: "glswap", t: 0, dur: 0.3, mid: () => {
        this.glMode = on;
        this.gun.cd = Math.max(this.gun.cd, 0.12);
      } };
      return true;
    }
    get w() {
      return this.gun.w;
    }
    get eyeZ() {
      return this.downed ? 0.35 : this.crouch ? 1.02 : 1.58;
    }
    get muzzleZ() {
      return this.downed ? 0.3 : this.blind ? 1.22 : this.crouch ? 0.98 : 1.42;
    }
    get height() {
      return !this.alive || this.downed ? 0.35 : this.crouch ? 1.18 : 1.8;
    }
    // altura a la que apunta un tirador situado en (sx,sy,sz): el pecho si se ve; si no, la parte que asoma
    // (la cabeza tras un parapeto bajo). Se cachea un momento por tirador
    aimZFrom(s) {
      const g = this.g, c = this._az || (this._az = /* @__PURE__ */ new Map()), e = c.get(s);
      if (e && g.time - e.t < 0.3 && e.h === this.height) return e.z;
      const W = g.world, ez = s.eyeZ || 1.5;
      let z = this.torsoZ;
      if (!W.los(s.x, s.y, ez, this.x, this.y, z)) {
        const hz = this.height - 0.12;
        if (W.los(s.x, s.y, ez, this.x, this.y, hz)) z = hz;
      }
      c.set(s, { t: g.time, z, h: this.height });
      return z;
    }
    // inclinarse: los pies no se mueven; de cintura para arriba el cuerpo va a la izquierda o derecha DE LA PANTALLA,
    // se mire a donde se mire (ojos, arma, cabeza y tronco; sin atravesar muros)
    get lx() {
      return this.x + (this.leanX || 0);
    }
    get ly() {
      return this.y + (this.leanY || 0);
    }
    updateLean(dt) {
      const tgt = this.alive && !this.mount && !this.downed && !this.sprint ? this.leanT || 0 : 0;
      let L = this.lean || 0, V2 = this.leanV || 0;
      const n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n;
      for (let i = 0; i < n; i++) {
        V2 += ((tgt - L) * 170 - V2 * 25) * h;
        L += V2 * h;
      }
      this.lean = L;
      this.leanV = V2;
      if (Math.abs(L) < 0.01 && !tgt) {
        this.lean = this.leanV = this.leanX = this.leanY = 0;
        return;
      }
      const sg = Math.sign(L), back = Math.max(0, -Math.cos(this.aim) * sg), W = this.g.world, want = Math.min(1, Math.abs(L)) * 0.42 * (1 - 0.35 * back * back), z = this.crouch ? 0.95 : 1.4;
      let lim = want;
      for (let s = 0.05; s <= want + 0.14; s += 0.05) {
        const i = W.idx(this.x + sg * s, this.y);
        if (i < 0 || W.solidAt(i, z)) {
          lim = Math.max(0, s - 0.16);
          break;
        }
      }
      this.leanX = sg * Math.min(want, lim);
      this.leanY = 0;
    }
    get torsoZ() {
      return this.downed ? 0.25 : this.crouch ? 0.78 : 1.28;
    }
    // ---------------- movimiento con inercia y colisión con la rejilla
    move(dt, tvx, tvy, acc2 = 14, dec2 = 18) {
      if (this.mount) {
        this.speed = 0;
        this.vx = this.vy = 0;
        return;
      }
      this.px = this.x;
      this.py = this.y;
      const ax = tvx - this.vx, ay = tvy - this.vy, al = Math.hypot(ax, ay), maxA = (tvx || tvy ? acc2 : dec2) * dt;
      if (al > maxA) {
        this.vx += ax / al * maxA;
        this.vy += ay / al * maxA;
      } else {
        this.vx = tvx;
        this.vy = tvy;
      }
      const sub = 2;
      for (let s = 0; s < sub; s++) {
        this.x += this.vx * dt / sub;
        this.y += this.vy * dt / sub;
        this.collide();
      }
      this.speed = Math.hypot(this.x - this.px, this.y - this.py) / dt;
      const W = this.g.world;
      this.x = clamp(this.x, 0.4, W.wm - 0.4);
      this.y = clamp(this.y, 0.4, W.hm - 0.4);
      if (this.speed > 0.3) {
        this.stepD += this.speed * dt;
        const stride = this.crouch ? 0.55 : this.sprint ? 0.95 : this.speed < 1.3 ? 0.6 : 0.72;
        if (this.stepD > stride) {
          this.stepD = 0;
          this.onStep();
        }
      }
    }
    collide() {
      const W = this.g.world, r = this.r, inv = 8;
      for (let it = 0; it < 2; it++) {
        const x0 = Math.floor((this.x - r) * inv), x1 = Math.floor((this.x + r) * inv), y0 = Math.floor((this.y - r) * inv), y1 = Math.floor((this.y + r) * inv);
        for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
          if (cx < 0 || cy < 0 || cx >= W.gw || cy >= W.gh) continue;
          if (!W.block[cy * W.gw + cx]) continue;
          const bx = clamp(this.x, cx / inv, (cx + 1) / inv), by = clamp(this.y, cy / inv, (cy + 1) / inv);
          let dx = this.x - bx, dy = this.y - by, d = Math.hypot(dx, dy);
          if (d < r) {
            if (d < 1e-5) {
              dx = this.x - (cx + 0.5) / inv;
              dy = this.y - (cy + 0.5) / inv;
              d = Math.hypot(dx, dy) || 1;
            }
            const push = r - d;
            this.x += dx / d * push;
            this.y += dy / d * push;
          }
        }
      }
      for (const o of near(this.g, this.x, this.y, 0.5)) {
        if (o === this || !o.alive) continue;
        const dx = this.x - o.x, dy = this.y - o.y, d = Math.hypot(dx, dy);
        if (d < 0.5 && d > 1e-4) {
          const p = (0.5 - d) * 0.5;
          this.x += dx / d * p;
          this.y += dy / d * p;
        }
      }
    }
    onStep() {
      const g = this.g, W = g.world, i = W.idx(this.x, this.y);
      if (i < 0) return;
      const gm = W.gmat[i];
      let surf = STEP[gm];
      if (W.debris[i]) surf = "glass";
      const slow = !this.sprint && this.speed < 1.3, loud = this.crouch ? slow ? 0.22 : 0.32 : this.sprint ? 1 : slow ? 0.34 : 0.62;
      g.audio?.step(surf, this.x, this.y, loud, this.isPlayer, this.sprint);
      g.noise(this.x, this.y, this.crouch ? slow ? 2 : 3 : this.sprint ? 16 : slow ? 3.5 : 7, "step", this);
      this.foot = -this.foot;
      const ang = Math.atan2(this.vy, this.vx);
      if (gm === GM.SAND || gm === GM.DIRT || gm === GM.GRASS) {
        g.fx.footprint(this.x, this.y, ang, this.foot, this.bloody);
        if (this.sprint && gm === GM.SAND) g.fx.dustStep(this.x, this.y, 13152394);
      } else if (this.bloody > 0.05) g.fx.footprint(this.x, this.y, ang, this.foot, this.bloody);
      this.bloody *= 0.8;
      if (g.fx.pools) {
        for (const p of g.fx.pools) if ((p.x - this.x) ** 2 + (p.y - this.y) ** 2 < p.r * p.r) this.bloody = 1;
      }
    }
    // ---------------- arma
    // ---------------- acciones animadas (vendar, cambiar de arma, abrir puertas...)
    startAct(type, dur, o = {}) {
      if (this.act && (this.act.type === "bandage" || this.act.type === "aid") && type !== "bandage" && type !== "aid") return false;
      this.act = Object.assign({ type, t: 0, dur }, o);
      return true;
    }
    updateAct(dt) {
      const A = this.act;
      if (!A) return;
      A.t += dt / A.dur;
      if (A.cycle) A.cyc = (A.cyc || 0) + dt / A.cycle;
      if (A.mid && A.t >= 0.5) {
        const f = A.mid;
        A.mid = null;
        f();
      }
      if (A.t >= 1) {
        if (A.loop) {
          A.t = 0;
          return;
        }
        this.act = null;
        A.done && A.done();
      }
    }
    get busy() {
      return !!this.act && (this.act.type === "bandage" || this.act.type === "aid" || this.act.type === "switch");
    }
    // vendaje propio o de un compañero tendido; tapona la hemorragia más grave
    startBandage(target = this) {
      if (!this.alive || !target.alive || !target.health.bleeds.length || this.bandages <= 0 || this.busy) return false;
      const worst = target.health.bleeds.slice().sort((p, q) => q.rate - p.rate)[0], self = target === this;
      if (this.gun.reload >= 0) this.gun.reload = -1;
      this.g.audio?.foley("bandage", this.x, this.y, self ? 1 : 0.9);
      this.act = {
        type: self ? "bandage" : "aid",
        t: 0,
        dur: self ? 3.4 : 4.2,
        part: worst.part,
        target,
        mid: () => this.g.audio?.foley("bandage", this.x, this.y, 0.6),
        done: () => {
          if (target.alive && this.alive) {
            this.bandages--;
            target.health.bandage();
            this.onBandaged && this.onBandaged(target);
          }
        }
      };
      return true;
    }
    // tratar una zona (propia o de un compañero) con un objeto del inventario
    startTreat(target, item, part2, onDone) {
      if (!this.alive || !target.alive || this.busy || !item || item.uses !== void 0 && item.uses <= 0) return false;
      const chk = target.health.canTreat(item.def.med, part2);
      if (!chk.ok) return false;
      if (this.gun.reload >= 0) this.gun.reload = -1;
      const self = target === this, k = this.role === "medic" ? 0.6 : 1;
      this.g.audio?.foley("bandage", this.x, this.y, 0.9);
      this.act = {
        type: self ? "bandage" : "aid",
        t: 0,
        dur: item.def.time * k * (self ? 1 : 1.15),
        part: part2,
        target,
        med: item.def.med,
        mid: () => item.def.time > 3 && this.g.audio?.foley("bandage", this.x, this.y, 0.6),
        done: () => {
          if (!target.alive || !this.alive) return;
          const msg = applyTreat(target, item.def.med, part2);
          this.medUsed = (this.medUsed || 0) + 1;
          if (this.inv) this.inv.consume(item);
          else if (item.uses !== void 0) item.uses--;
          if (target.remote) this.g.net?.sendTreat(target, item.def.med, part2, this);
          onDone && onDone(msg);
        }
      };
      return true;
    }
    // granada de mano: sacar la anilla, echar el brazo atrás y soltar a mitad del gesto
    throwGrenade(tx, ty) {
      if (!this.alive || this.busy || this.downed || this.mount) return false;
      let it = null;
      if (this.inv) {
        it = this.inv.find((i) => i.def.kind === "grenade");
        if (!it) return false;
      } else if (!(this.grenades > 0)) return false;
      if (this.gun.reload >= 0) this.gun.reload = -1;
      this.g.audio?.play("gren_pin", this.x, this.y, { gain: 0.7, wet: 0.2 });
      this.act = { type: "throw", t: 0, dur: 0.85, mid: () => {
        if (!this.alive) return;
        if (it) this.inv.consume(it);
        else this.grenades--;
        this.g.explosives.throwGrenade(this, tx, ty);
      } };
      return true;
    }
    // onda expansiva: daño repartido por todo el cuerpo, más fracturas y hemorragias cerca
    blast(k, sx, sy, owner) {
      if (!this.alive) return;
      if (this.remote) {
        if (this.g.net?.isHost) this.g.net.remoteBlast(this, k, sx, sy, owner);
        return;
      }
      const H = this.health, dx = this.x - sx, dy = this.y - sy, d = Math.hypot(dx, dy) || 1;
      const T3 = { head: 30, thorax: 75, stomach: 60, armL: 40, armR: 40, legL: 55, legR: 55 };
      for (const p in T3) H.p[p] -= T3[p] * k * (this.downed ? 0.7 : 1);
      if (k > 0.25) {
        const pt = S.next() < 0.5 ? "stomach" : S.next() < 0.5 ? "legL" : "legR", rate = 5 + 10 * k, ex = H.bleeds.find((b) => b.part === pt);
        if (ex) {
          ex.rate = Math.max(ex.rate, rate) + Math.min(ex.rate, rate) * 0.4;
          ex.heavy = ex.heavy || k > 0.45;
        } else H.bleeds.push({ part: pt, rate, heavy: k > 0.45, n: 1, age: 0 });
        if (S.next() < k) H.frac.add(S.next() < 0.5 ? "legL" : "legR");
      }
      H.pain = Math.min(1, H.pain + k);
      this.supp = 1;
      this.lastHit = { part: "thorax", E: 3e3 * k, dx: dx / d, dy: dy / d, pen: true };
      this.lastHitFrom = [sx, sy];
      if (H.p.head <= 0 || H.p.thorax <= 0) {
        H.dead = true;
        H.cause = "explosi\xF3n";
      }
      if (this.act) this.act = null;
      this.onHit && this.onHit({ pen: true, prot: "", part: "thorax", dmg: 60 * k }, owner);
      if (H.dead) this.die(Math.atan2(dy, dx), owner);
    }
    switchGun(i) {
      if (i === this.gi || i >= this.guns.length || this.gun.reload >= 0 || this.busy) return;
      this.glMode = false;
      this.g.audio?.foley("switch", this.x, this.y, 0.8);
      this.gun.cd = 0.6;
      const same = (this.guns[i].w.draw || this.guns[i].id) === (this.gun.w.draw || this.gun.id);
      this.act = { type: "switch", t: 0, dur: same ? 0.3 : 0.55, mid: () => {
        this.gi = i;
        this.gun.cd = 0.3;
      } };
    }
    // ---------------- inventario: armas desde las ranuras, cargadores reales
    setInventory(inv) {
      this.inv = inv;
      this.gunsFromInv();
      this.syncMags();
    }
    gunsFromInv() {
      const S2 = this.inv.slots, list = [];
      if (S2.primary) {
        list.push(S2.primary.gun);
      }
      if (S2.sidearm) list.push(S2.sidearm.gun);
      if (S2.primary && S2.primary.def.gun === "m4gl") {
        S2.primary.gl = S2.primary.gl || makeGun("m203", 1);
        S2.primary.gun.gl = S2.primary.gl;
      }
      if (!S2.primary || !S2.primary.gun.gl) this.glMode = false;
      const cur = this.guns && this.guns[this.gi];
      this.guns = list.length ? list : [makeGun("g19", 1)];
      this.gi = Math.max(0, this.guns.indexOf(cur));
      this.health.helmet = S2.helmet ? 1 : 0;
      if (!S2.armor) this.health.plate = 0;
      else if (!this.health.plate && !this._plateGone) this.health.plate = 100;
    }
    syncMags() {
      if (!this.inv) return;
      for (const gun of this.guns.concat(this.guns.filter((q) => q.gl).map((q) => q.gl))) {
        if (gun.w.tube) {
          const n = this.inv.shellCount("12g");
          gun.mags = n ? [n] : [];
        } else if (gun.w.magType) gun.mags = this.inv.mags(gun.w.magType);
      }
    }
    get grenadeCount() {
      return this.inv ? this.inv.count((it) => it.def.kind === "grenade") : this.grenades || 0;
    }
    startReload() {
      const gun = this.gun;
      if (this.inv && !gun.w.mounted) this.syncMags();
      if (gun.reload >= 0 || !gun.mags.length || this.busy) return false;
      if (gun.w.tube) {
        if (gun.mag + gun.chamber >= gun.w.mag + 1) return false;
        gun.empty = gun.chamber === 0;
        gun.reload = 0;
        gun.reloadDur = gun.w.shellT * (gun.empty ? 1.6 : 1);
        gun._stage = 9;
        gun.tubeLoad = true;
        return true;
      }
      if (gun.mag >= gun.w.mag) return false;
      gun.empty = gun.chamber === 0;
      gun.reload = 0;
      gun.reloadDur = gun.empty ? gun.w.empty : gun.w.tac;
      gun._stage = 0;
      return true;
    }
    updateGun(dt) {
      this.updateAct(dt);
      this.updateLean(dt);
      for (const q of this.guns) {
        coolGun(q, dt);
        if (q.gl) coolGun(q.gl, dt);
      }
      if (this.mount) coolGun(this.mount.gun, dt);
      if (this.gun.heat > 0.5 && this.alive) this.g.fx.barrelSmoke(this, this.gun.heat, dt);
      const gun = this.gun, w = gun.w;
      gun.cd -= dt;
      gun.bloom = Math.max(0, gun.bloom - dt * 0.05 - gun.bloom * dt * 3);
      gun.recoil = Math.max(0, gun.recoil - dt * 9);
      if (gun.reload >= 0) {
        gun.reload += dt / gun.reloadDur;
        const t = gun.reload, A = this.g.audio, fam = gun.id === "g19" ? "g19" : gun.id === "m4" ? "m4" : gun.id === "pkm" || gun.w.mounted ? "pkm" : "ak";
        if (gun._stage === 0 && t > 0.12) {
          gun._stage = 1;
          A?.foley(fam + "_out", this.x, this.y, 1);
          if ((gun.empty || this.isPlayer === false) && !gun.w.mounted) this.g.fx.magDrop(this.x + Math.cos(this.aim) * 0.3, this.y + Math.sin(this.aim) * 0.3, this.aim);
        }
        if (gun._stage === 1 && t > 0.6) {
          gun._stage = 2;
          A?.foley(fam + "_in", this.x, this.y, 1);
        }
        if (gun._stage === 2 && gun.empty && t > 0.86) {
          gun._stage = 3;
          A?.foley(fam + "_bolt", this.x, this.y, 1);
        }
        if (gun.tubeLoad) {
          if (t >= 1) {
            gun.reload = -1;
            const box2 = this.inv && this.inv.shells("12g", gun.prefAmmo || gun.ammo);
            if (box2) {
              const first = gun.mag + gun.chamber === 0;
              this.inv.consume(box2, 1);
              const bt = box2.ammo || box2.def.ammo;
              if (first || gun.chamber === 0) {
                gun.chamber = 1;
                gun.ammo = bt;
              } else gun.mag++;
              if (first) gun.ammo = bt;
              A?.foley("g19_in", this.x, this.y, 0.9);
              if (gun.empty) A?.foley("m4_bolt", this.x, this.y, 0.8);
            }
            this.syncMags();
            if (box2 && gun.mag + gun.chamber < gun.w.mag + 1 && gun.mags.length) {
              gun.empty = false;
              gun.reload = 0;
              gun.reloadDur = gun.w.shellT;
            } else gun.tubeLoad = false;
          }
        } else if (t >= 1) {
          gun.reload = -1;
          if (this.inv && !gun.w.mounted) {
            const it = this.inv.bestMag(gun.w.magType, gun.prefAmmo || gun.ammo);
            if (it) {
              const parent = it.parent, px = it.x, py = it.y, pr = it.rot;
              parent.remove(it);
              const nm = it.count;
              if (!gun.empty && gun.mag > 0 && !gun.w.launcher) {
                const old = mkItem(gun.magDef || MAGITEM[gun.w.magType], { count: gun.mag, ammo: gun.ammo });
                if (!parent.place(old, px, py, pr)) this.inv.add(old);
              }
              gun.mag = nm;
              gun.magDef = it.def.id;
              if (it.ammo) gun.ammo = it.ammo;
              if (gun.chamber === 0 && gun.mag > 0) {
                gun.mag--;
                gun.chamber = 1;
              }
            }
            this.syncMags();
          } else {
            let best = 0;
            for (let k = 1; k < gun.mags.length; k++) if (gun.mags[k] > gun.mags[best]) best = k;
            const nm = gun.mags.splice(best, 1)[0];
            if (!gun.empty && gun.mag > 0 && !gun.w.launcher) gun.mags.push(gun.mag);
            gun.mag = nm;
            if (gun.chamber === 0 && gun.mag > 0) {
              gun.mag--;
              gun.chamber = 1;
            }
          }
        }
      }
    }
    canFire() {
      const gun = this.gun;
      return this.alive && !this.downed && gun.reload < 0 && gun.cd <= 0 && !this.sprint && !(this.act && (this.act.type === "clear" || this.act.type === "barrel" || this.act.type === "glswap"));
    }
    // encasquillamiento: tirar del cerrojo, sacar el cartucho atascado y volver a alimentar
    startClear() {
      const gun = this.gun;
      if (!gun.jam || this.act && (this.act.type === "clear" || this.act.type === "barrel") || this.busy) return false;
      if (gun.reload >= 0) gun.reload = -1;
      const fam = gun.id === "g19" ? "g19" : gun.id === "m4" || gun.id === "m4gl" || gun.id === "m249" || gun.id === "mk14" ? "m4" : gun.w.mounted || gun.id === "pkm" ? "pkm" : "ak";
      this.g.audio?.foley(fam + "_bolt", this.x, this.y, 0.9);
      this.act = {
        type: "clear",
        t: 0,
        dur: (gun.w.barrel ? 2.4 : 1.5) * (this.isPlayer ? 1 : 1.2),
        mid: () => this.g.audio?.foley(fam + "_bolt", this.x, this.y, 0.8),
        done: () => {
          gun.jam = false;
          gun.chamber = 0;
          if (gun.mag > 0) {
            gun.mag--;
            gun.chamber = 1;
          }
          this.g.fx.casing(this.x, this.y, this.aim, gun.w.steel, null);
        }
      };
      return true;
    }
    // cambio de cañón (ametralladoras de cinta): el de repuesto entra frío
    startBarrel() {
      const gun = this.gun;
      if (!gun.w.barrel || gun.w.mounted && !this.mount || gun.heat < 0.3 || this.busy || this.act && (this.act.type === "clear" || this.act.type === "barrel")) return false;
      if (gun.reload >= 0) gun.reload = -1;
      this.g.audio?.foley("switch", this.x, this.y, 0.9);
      this.act = { type: "barrel", t: 0, dur: 5.2, mid: () => this.g.audio?.foley("pkm_in", this.x, this.y, 0.8), done: () => {
        gun.heat = 0.08;
        gun.hot = false;
        gun.jam = false;
      } };
      return true;
    }
    // dispara una bala; spread en radianes; aimZ = altura objetivo; aimDist = distancia al punto apuntado
    fire(spread, aimZ, aimDist) {
      const gun = this.gun, w = gun.w, g = this.g;
      if (gun.jam || gun.hot) {
        if (gun.cd <= 0) {
          g.audio?.foley("dryfire", this.x, this.y, 0.7);
          gun.cd = 0.35;
        }
        if (!this.isPlayer) {
          if (gun.jam) this.startClear();
          else if (w.barrel && gun.heat > 0.85) this.startBarrel();
        }
        return false;
      }
      if (gun.chamber === 0) {
        g.audio?.foley("dryfire", this.x, this.y, 0.8);
        gun.cd = 0.25;
        return false;
      }
      gun.chamber = 0;
      if (gun.mag > 0) {
        gun.mag--;
        gun.chamber = 1;
      }
      gun.cd = 60 / w.rpm;
      gun.heat = Math.min(1, (gun.heat || 0) + w.heat);
      spread *= 1 + Math.max(0, gun.heat - 0.4) * 1.5;
      if (gun.heat >= 1 && !w.mounted) gun.hot = true;
      if (gun.heat > 0.65 && S.next() < (gun.heat - 0.65) * (w.barrel ? 0.025 : 0.05)) gun.jam = true;
      if (!w.launcher) aimZ += S.gauss() * (0.05 + Math.min(aimDist, 150) * 42e-4) * (this.mount ? 0.45 : this.ads ? 0.8 : 1);
      if (w.rocket) {
        const a0 = this.aim + S.gauss() * spread * 0.6;
        g.explosives.rocket(this, a0, aimDist, this.muzzleZ + 0.1, aimZ);
        gun.recoil = 1;
        this.lastShot = g.time;
        return true;
      }
      if (w.launcher) {
        const a0 = this.aim + S.gauss() * spread * 0.6;
        g.explosives.launch(this, a0, aimDist * (1 + S.gauss() * 0.04), this.muzzleZ);
        g.fx.dustStep(this.x + Math.cos(this.aim) * 0.9, this.y + Math.sin(this.aim) * 0.9, 11578532);
        gun.recoil = 1;
        this.lastShot = g.time;
        return true;
      }
      const a = this.aim + S.gauss() * 0.75 * spread, M = this.mount;
      const mz = M ? M.z : this.muzzleZ, L = M ? M.len : gun.id === "pkm" ? 1.2 : gun.id === "g19" ? 0.45 : 0.9;
      const ox = M ? M.x : this.lx, oy = M ? M.y : this.ly;
      const mx = ox + Math.cos(this.aim) * L, my = oy + Math.sin(this.aim) * L;
      let slope = clamp((aimZ - mz) / Math.max(aimDist - 0.35, 0.3), aimDist < 4 ? -1.6 : -0.3, aimDist < 4 ? 0.6 : 0.2) + S.gauss() * spread * 0.35;
      const wb = ammoW(w, gun.ammo), np = wb.pellets || 1;
      gun._n = (gun._n || 0) + 1;
      const pel = [], bx = ox + Math.cos(this.aim) * (M ? 0.5 : 0.35), by = oy + Math.sin(this.aim) * (M ? 0.5 : 0.35);
      for (let k = 0; k < np; k++) {
        const pa = np > 1 ? a + S.gauss() * (w.choke || 0.04) : a, ps = np > 1 ? slope + S.gauss() * (w.choke || 0.04) * 0.5 : slope, n = np > 1 ? 1 + k : gun._n;
        g.ballistics.fire(this, wb, bx, by, mz, pa, ps, n);
        pel.push([+pa.toFixed(5), +ps.toFixed(5), n]);
      }
      const mf = w.snd === "dshk" ? "pkm" : gun.id === "pkm_t" ? "pkm" : gun.id;
      g.fx.muzzle(mx, my, this.aim, mf);
      if (g.net) g.net.localFire(this, { w: gun.id, am: gun.ammo, ox: +bx.toFixed(3), oy: +by.toFixed(3), z: +mz.toFixed(3), mx: +mx.toFixed(2), my: +my.toFixed(2), a: +this.aim.toFixed(4), p: pel, mf, mf2: M && w.snd === "dshk" ? "pkm" : 0, mt: M ? g.emplacements.indexOf(M) : -1, st: !!w.steel, snd: w.snd || gun.id });
      if (M) {
        M.recoil = 1;
        if (w.snd === "dshk") {
          g.fx.muzzle(mx, my, this.aim, "pkm");
          if (this.isPlayer) g.fx.shake(0.06);
        }
      }
      g.fx.casing(ox, oy, this.aim, w.steel, (x, y, final) => g.audio?.casing(x, y, g.world.groundAt(x, y), final));
      g.audio?.gunshot(w.snd || gun.id, mx, my, mz, this.isPlayer);
      g.noise(mx, my, w.loud, "shot", this);
      gun.bloom += w.bloom;
      gun.recoil = 1;
      this.lastShot = g.time;
      this.litT = 0.15;
      if (gun.chamber === 0 && gun.mag === 0) g.audio?.foley("lastround", this.x, this.y, 0.6);
      return true;
    }
    // ---------------- daño
    takeHit(part2, dmg, E, dx, dy, shooter, force) {
      if (!this.alive) return null;
      const res = this.health.hit(part2, dmg, E, force);
      const g = this.g;
      if (res.pen && this.act && this.act.type !== "switch") this.act = null;
      if (res.prot === "plate") {
        g.audio?.impact("plate", this.x, this.y, 1.2, false);
        g.fx.impact(this.x - dx * 0.2, this.y - dy * 0.2, 1.2, "metal", 8947848, -dx, -dy, false);
      } else if (res.prot === "helmet") {
        g.audio?.impact("helmet", this.x, this.y, 1.7, false);
        g.fx.impact(this.x - dx * 0.15, this.y - dy * 0.15, 1.7, "metal", 8947848, -dx, -dy, true);
      } else {
        g.fx.blood(this.x, this.y, dx, dy, part2 === "head" ? 1.3 : 1);
        g.audio?.impact("flesh", this.x, this.y, 1.2, false);
      }
      g.events.emit("flinch", this, Math.atan2(dy, dx));
      this.hitDirT = 1;
      this.lastHitFrom = shooter ? [shooter.x, shooter.y] : null;
      this.lastHit = { part: part2, E, dx, dy, pen: res.pen };
      if (this.remote) {
        this.health.dead = false;
        if (g.net?.isHost) g.net.remoteHit(this, part2, dmg, E, dx, dy, shooter, res);
        return res;
      }
      if (this.health.dead) this.die(Math.atan2(dy, dx), shooter);
      this.onHit && this.onHit(res, shooter);
      return res;
    }
    die(fallAng, killer) {
      if (!this.alive) return;
      this.alive = false;
      const wasDowned = this.downed;
      this.downed = false;
      const g = this.g;
      if (this.mount) this.mount.dismount();
      const lh = this.lastHit, bleed = !lh || this.health.cause === "hemorragia";
      this.fall = { ang: fallAng, aim: this.aim, part: lh ? lh.part : "thorax", E: lh ? lh.E : 0, bleed, vx: this.vx, vy: this.vy, crouch: this.crouch || wasDowned };
      this.vx = this.vy = 0;
      g.events.emit("fall", this);
      g.events.emit("death", this, killer, fallAng);
    }
  };

  // js/sim/ballistics.js
  var LEAN_PARTS = [[0.7, 0.24, 0.5, 0.88], [1, 0.15, 0.84, 1]];
  var Ballistics = class {
    // vis: en un invitado las balas son solo visuales (no hieren ni rompen nada; eso lo decide el anfitrión)
    constructor(game2) {
      this.g = game2;
      this.list = [];
      this.vis = false;
    }
    fire(owner, w, x, y, z, ang, slope, n) {
      const c = Math.cos(ang), s = Math.sin(ang), norm2 = Math.hypot(1, slope);
      this.list.push({ owner, w, x, y, z, px: x, py: y, dx: c / norm2, dy: s / norm2, dz: slope / norm2, v: w.v0, E: w.E0, dist: 0, tracer: w.tracer ? n % w.tracer === 0 : false, cracked: /* @__PURE__ */ new Set(), inSolid: 0, life: 0 });
    }
    update(dt) {
      const L = this.list;
      for (let i = L.length - 1; i >= 0; i--) {
        const b = L[i];
        if (!this.step(b, dt)) {
          L[i] = L[L.length - 1];
          L.pop();
        }
      }
    }
    step(b, dt) {
      const g = this.g, W = g.world;
      b.px = b.x;
      b.py = b.y;
      b.life += dt;
      let rem = b.v * dt;
      let guard = 0;
      while (rem > 1e-4 && guard++ < 6) {
        const ax = b.x, ay = b.y, az = b.z, len = rem;
        const bx = ax + b.dx * len, by = ay + b.dy * len, bz = az + b.dz * len;
        let hitA = null, hitT = 2, hitZ = 0;
        const around = this.vis ? [] : nearSeg(g, ax, ay, bx, by, 1.1);
        if (!this.vis) for (const a of around) {
          if (!a.alive || a === b.owner && b.dist < 2 && !b.w.frag || b.hitIds && b.hitIds.has(a.id)) continue;
          const rr2 = a.downed ? 0.55 : a.r, top = Math.abs(a.leanX || 0) + Math.abs(a.leanY || 0) > 0.1 ? a.height * 0.55 : a.height;
          const ex = bx - ax, ey = by - ay, fx = ax - a.x, fy = ay - a.y, A = ex * ex + ey * ey, B = 2 * (fx * ex + fy * ey), Cc = fx * fx + fy * fy - rr2 * rr2;
          const disc = B * B - 4 * A * Cc;
          if (disc < 0 || A < 1e-9) continue;
          let t = (-B - Math.sqrt(disc)) / (2 * A);
          const inside2 = Cc <= 0;
          if (inside2) t = 0;
          if (t < 0 || t > 1 || t >= hitT) continue;
          let z = az + (bz - az) * t;
          if (inside2 && b.dist < 2) z = clamp(z, 0.3, top * 0.72);
          if (z > top && bz < az) {
            const tc = (top - 0.01 - az) / (bz - az), t2 = (-B + Math.sqrt(disc)) / (2 * A);
            if (tc >= t && tc <= Math.min(1, t2) && tc < hitT) {
              t = tc;
              z = top - 0.01;
            }
          }
          if (z < 0 || z > top) continue;
          hitA = a;
          hitT = t;
          hitZ = z;
        }
        if (!this.vis) for (const a of around) {
          if (!a.alive || Math.abs(a.leanX || 0) + Math.abs(a.leanY || 0) <= 0.1 || a === b.owner && b.dist < 2 && !b.w.frag || b.hitIds && b.hitIds.has(a.id)) continue;
          for (const [k, rr2, z0, z1] of LEAN_PARTS) {
            const cx = a.x + a.leanX * k, cy = a.y + a.leanY * k;
            const ex = bx - ax, ey = by - ay, fx = ax - cx, fy = ay - cy, A = ex * ex + ey * ey, B = 2 * (fx * ex + fy * ey), Cc = fx * fx + fy * fy - rr2 * rr2;
            const disc = B * B - 4 * A * Cc;
            if (disc < 0 || A < 1e-9) continue;
            let t = (-B - Math.sqrt(disc)) / (2 * A);
            if (Cc <= 0) t = 0;
            if (t < 0 || t > 1 || t >= hitT) continue;
            let z = az + (bz - az) * t;
            if (Cc <= 0 && b.dist < 2) z = clamp(z, a.height * z0, a.height * z1);
            if (z > a.height * z1 && bz < az) {
              const tc = (a.height * z1 - 0.01 - az) / (bz - az), t2 = (-B + Math.sqrt(disc)) / (2 * A);
              if (tc >= t && tc <= Math.min(1, t2) && tc < hitT) {
                t = tc;
                z = a.height * z1 - 0.01;
              }
            }
            if (z < a.height * z0 || z > a.height * z1) continue;
            hitA = a;
            hitT = t;
            hitZ = z;
          }
        }
        let dHit = g.doors ? g.doors.leafHit(ax, ay, az, bx, by, bz, b.doorIds) : null;
        if (dHit && hitA && dHit.t >= hitT) dHit = null;
        let stopT = Math.min(hitA ? hitT : 1, dHit ? dHit.t : 1), ended = false, rico = null, enterPt = null;
        let lastI = W.idx(ax, ay);
        W.trace(ax, ay, bx, by, (ci, t0, t1) => {
          if (t0 > stopT) return true;
          if (ci < 0) {
            ended = true;
            stopT = t0;
            return true;
          }
          const tm = (t0 + Math.min(t1, stopT)) / 2, z = az + (bz - az) * tm, segLen = (Math.min(t1, stopT) - t0) * len;
          const zEnd = az + (bz - az) * Math.min(t1, stopT);
          if (zEnd <= 0.01 && b.dz < 0) {
            const tg = clamp((az - 0.01) / Math.max(1e-6, az - bz), t0, t1);
            this.groundHit(b, ax + (bx - ax) * tg, ay + (by - ay) * tg, ci);
            stopT = tg;
            ended = true;
            return true;
          }
          const m = W.solidAt(ci, z);
          if (m === SM.GLASS) {
            if (!this.vis) this.glass(ci);
            b.E -= 60;
            lastI = ci;
            return false;
          }
          if (!m) {
            if (b.inSolid) {
              b.inSolid = 0;
              const ex = ax + (bx - ax) * t0, ey = ay + (by - ay) * t0;
              g.fx.impact(ex, ey, z, SMP[b.lastMat].fx, SMP[b.lastMat].chip, b.dx, b.dy, false);
              g.fx.holeDecal(ex, ey, SMP[b.lastMat].fx, -b.dx, -b.dy, SMP[b.lastMat].chip);
            }
            lastI = ci;
            return false;
          }
          const P = SMP[m];
          if (!b.inSolid) {
            const ex = ax + (bx - ax) * t0, ey = ay + (by - ay) * t0;
            enterPt = [ex, ey, z];
            const pcx = lastI % W.gw, pcy = lastI / W.gw | 0, ccx = ci % W.gw, ccy = ci / W.gw | 0;
            const nx2 = ccx !== pcx ? -Math.sign(b.dx) : 0, ny2 = ccy !== pcy && ccx === pcx ? -Math.sign(b.dy) : 0;
            const cosI = Math.abs(b.dx * nx2 + b.dy * ny2);
            if (P.hard > 0.3 && cosI < 0.26 && S.next() < P.hard * 0.85 && (nx2 || ny2)) {
              rico = { x: ex - b.dx * 0.02, y: ey - b.dy * 0.02, z, nx: nx2, ny: ny2, m };
              stopT = t0;
              return true;
            }
            this.hitSurface(b, ex, ey, z, m, nx2 || -b.dx, ny2 || -b.dy);
            b.inSolid = 1;
            b.lastMat = m;
          }
          b.E -= P.res * segLen * (b.w.pen || 1);
          if (b.E <= 0) {
            stopT = t0 + (Math.min(t1, stopT) - t0) * 0.5;
            ended = true;
            return true;
          }
          lastI = ci;
          return false;
        });
        const tEnd = Math.min(stopT, 1);
        const nx = ax + (bx - ax) * tEnd, ny = ay + (by - ay) * tEnd, nz = az + (bz - az) * tEnd;
        if (!b.w.frag) this.crack(b, ax, ay, az, nx, ny, nz);
        b.dist += len * tEnd;
        b.x = nx;
        b.y = ny;
        b.z = nz;
        rem -= len * tEnd;
        if (rico) {
          this.ricochet(b, rico);
          continue;
        }
        if (dHit && !ended && tEnd >= dHit.t - 1e-6) {
          (b.doorIds || (b.doorIds = /* @__PURE__ */ new Set())).add(dHit.id);
          this.hitSurface(b, dHit.x, dHit.y, dHit.z, dHit.m, dHit.nx, dHit.ny);
          b.E -= SMP[dHit.m].res * 0.12 * (b.w.pen || 1);
          if (b.E <= 0) return false;
          continue;
        }
        if (hitA && !ended && tEnd >= hitT - 1e-6) {
          if (!this.hitActor(b, hitA, hitZ)) return false;
          continue;
        }
        if (ended) return false;
      }
      b.v *= Math.exp(-b.w.k * b.v * dt);
      b.E = Math.min(b.E, b.w.E0 * (b.v / b.w.v0) ** 2);
      return b.E > 25 && b.dist < 1100 && b.z > -0.1;
    }
    hitSurface(b, x, y, z, m, nx, ny) {
      const g = this.g, P = SMP[m];
      const fr = b.w.frag;
      if (!fr || R.next() < 0.35) {
        g.fx.impact(x, y, z, P.fx, P.chip, nx, ny, false);
        g.fx.holeDecal(x, y, P.fx, b.dx, b.dy, P.chip);
      }
      if (!fr || R.next() < 0.1) g.audio?.impact(P.snd, x, y, z, false);
      if (!fr && !this.vis) g.noise(x, y, 7, "impact", b.owner, b);
      if (!this.vis) g.events.emit("impact", x, y, m, b);
    }
    groundHit(b, x, y, ci) {
      const g = this.g, W = g.world, gm = W.gmat[ci], st = GROUND_HIT[gm];
      const hardG = st === "asphalt" || st === "concrete" || st === "tile";
      if (hardG && Math.abs(b.dz) < 0.12 && S.next() < 0.55) {
        b.dz = Math.abs(b.dz) * 0.6;
        b.E *= 0.5;
        b.z = 0.02;
        g.fx.impact(x, y, 0.02, "concrete", 10065032, 0, 0, true);
        g.audio?.impact("ricochet", x, y, 0.1, true);
        return;
      }
      g.fx.impact(x, y, 0.02, st === "sand" ? "sand" : st === "dirt" ? "dirt" : st === "wood" ? "wood" : "concrete", st === "asphalt" ? 5591886 : 11051668, b.dx * -0.3, b.dy * -0.3, false);
      g.fx.holeDecal(x, y, st === "sand" || st === "dirt" ? st : "concrete", 0, 0, st === "asphalt" ? 5591886 : 11051668);
      if (!b.w.frag || S.next() < 0.08) {
        g.audio?.impact(st, x, y, 0, false);
        g.noise(x, y, 6, "impact", b.owner, b);
      }
    }
    glass(ci) {
      this.g.breakGlassCell(ci);
    }
    ricochet(b, r) {
      const g = this.g;
      if (r.nx) b.dx = -b.dx;
      if (r.ny) b.dy = -b.dy;
      b.dx += srnd(-0.12, 0.12);
      b.dy += srnd(-0.12, 0.12);
      b.dz += srnd(-0.05, 0.08);
      const n = Math.hypot(b.dx, b.dy, b.dz);
      b.dx /= n;
      b.dy /= n;
      b.dz /= n;
      b.E *= 0.45;
      b.v *= 0.7;
      b.x = r.x;
      b.y = r.y;
      b.z = r.z;
      b.inSolid = 0;
      b.ricos = (b.ricos || 0) + 1;
      const P = SMP[r.m];
      g.fx.impact(r.x, r.y, r.z, P.fx === "metal" ? "metal" : P.fx, P.chip, r.nx, r.ny, true);
      g.fx.holeDecal(r.x, r.y, P.fx, -r.nx, -r.ny, P.chip);
      if (!b.w.frag || S.next() < 0.1) {
        g.audio?.impact(P.snd, r.x, r.y, r.z, true);
        g.noise(r.x, r.y, 9, "impact", b.owner, b);
      }
      if (b.ricos > 2) b.E = 0;
    }
    hitActor(b, a, z) {
      (b.hitIds || (b.hitIds = /* @__PURE__ */ new Set())).add(a.id);
      const h = a.height, rel = z / h;
      const lk = rel > 0.86 ? 1 : rel > 0.5 ? 0.7 : 0, lat = (b.x - a.x - (a.leanX || 0) * lk) * Math.sin(a.aim) - (b.y - a.y - (a.leanY || 0) * lk) * Math.cos(a.aim);
      let part2 = rel > 0.86 ? "head" : rel > 0.6 ? "thorax" : rel > 0.45 ? "stomach" : lat > 0 ? "legR" : "legL";
      if ((part2 === "thorax" || part2 === "stomach") && Math.abs(lat) > 0.17) part2 = lat > 0 ? "armR" : "armL";
      if (a.downed) part2 = S.next() < 0.5 ? "thorax" : S.next() < 0.5 ? "stomach" : "legL";
      const E = b.E, dmgK = a.isPlayer || a.human ? 0.85 : 1, dmgOf = (e) => b.w.dmg * Math.pow(clamp(e / b.w.E0, 0, 1.2), 0.75) * dmgK;
      const side = Math.abs(b.dx * Math.cos(a.aim) + b.dy * Math.sin(a.aim)) < 0.72;
      if ((part2 === "armL" || part2 === "armR") && side && !a.downed) {
        const r1 = a.takeHit(part2, dmgOf(E) * 0.55, E * (b.w.plate || 1), b.dx, b.dy, b.owner);
        this.g.events.emit("hit", a, b.owner, r1, b.dx, b.dy);
        if (!r1 || !r1.pen || !a.alive) return false;
        const E2 = E - 380 - b.w.E0 * 0.12;
        if (E2 < 120) return false;
        const torso = rel > 0.6 ? "thorax" : "stomach";
        const r2 = a.takeHit(torso, dmgOf(E2), E2 * (b.w.plate || 1), b.dx, b.dy, b.owner);
        this.g.events.emit("hit", a, b.owner, r2, b.dx, b.dy);
        b.E = E2;
        if (!r2 || !r2.pen) return false;
        b.E -= 900;
        b.inSolid = 0;
        b.x += b.dx * a.r * 2.1;
        b.y += b.dy * a.r * 2.1;
        return b.E > 60;
      }
      const res = a.takeHit(part2, dmgOf(E), E * (b.w.plate || 1), b.dx, b.dy, b.owner);
      this.g.events.emit("hit", a, b.owner, res, b.dx, b.dy);
      if (!res || !res.pen) return false;
      b.E -= 900;
      b.inSolid = 0;
      b.x += b.dx * a.r * 2.1;
      b.y += b.dy * a.r * 2.1;
      return b.E > 60;
    }
    // chasquido supersónico / zumbido y supresión para quien está cerca de la trayectoria
    crack(b, ax, ay, az, bx, by, bz) {
      const g = this.g, ex = bx - ax, ey = by - ay, L2 = ex * ex + ey * ey;
      if (L2 < 1e-6) return;
      for (const a of nearSeg(g, ax, ay, bx, by, 7)) {
        if (!a.alive || a === b.owner || b.cracked.has(a.id)) continue;
        const t = clamp(((a.x - ax) * ex + (a.y - ay) * ey) / L2, 0, 1), cx = ax + ex * t, cy = ay + ey * t, d = Math.hypot(a.x - cx, a.y - cy);
        if (t <= 0 || t >= 1) continue;
        if (d < 7) {
          b.cracked.add(a.id);
          a.supp = Math.min(1, a.supp + (d < 1.2 ? 0.6 : d < 3 ? 0.4 : d < 5 ? 0.2 : 0.08) * (b.owner && b.owner.team === a.team ? 0.25 : 1));
          if (a.isPlayer) g.audio?.crack(cx, cy, d, b.v > 360, b.owner ? b.owner.x : ax, b.owner ? b.owner.y : ay);
          a.onNearMiss && a.onNearMiss(b, d);
        }
      }
    }
  };

  // js/sim/explosives.js
  var G = 9.81;
  var FRAG_W = { id: "frag", name: "Metralla", v0: 1250, E0: 300, k: 0.053, dmg: 32, frag: 1, steel: true, loud: 0 };
  var Explosives = class {
    constructor(g) {
      this.g = g;
      this.list = [];
    }
    // ------------------------------------------------ lanzamientos
    throwGrenade(owner, tx, ty) {
      const a = owner, d = clamp(dist(a.x, a.y, tx, ty), 2, 32), ang = Math.atan2(ty - a.y, tx - a.x);
      const z0 = a.crouch ? 1.15 : 1.65, T3 = 0.42 + d / 17, vh = d / T3, vz = (0.5 * G * T3 * T3 - z0) / T3;
      this.add({ kind: "frag", x: a.x + Math.cos(ang) * 0.35, y: a.y + Math.sin(ang) * 0.35, z: z0, vx: Math.cos(ang) * vh, vy: Math.sin(ang) * vh, vz, fuse: 3.9 + srnd(0, 0.5), owner });
      this.g.noise(a.x, a.y, 10, "step", a);
    }
    launch(owner, ang, distT, z0) {
      const v = 76, d = clamp(distT, 5, 350), dz = 0.15 - z0, v2 = v * v, disc = v2 * v2 - G * (G * d * d + 2 * dz * v2);
      const el = disc > 0 ? Math.atan((v2 - Math.sqrt(disc)) / (G * d)) : Math.PI / 4;
      const vh = v * Math.cos(el), vz = v * Math.sin(el);
      const o = this.add({ kind: "gl", x: owner.x + Math.cos(ang) * 0.7, y: owner.y + Math.sin(ang) * 0.7, z: z0, vx: Math.cos(ang) * vh, vy: Math.sin(ang) * vh, vz, owner, flown: 0 });
      this.launchFx(o, true);
    }
    // fogonazo, sonido y ruido del disparo de un proyectil (también para los que llegan por red)
    launchFx(o, auth) {
      const g = this.g, owner = o.owner, ang = Math.atan2(o.vy, o.vx), ox = o.x - Math.cos(ang) * (o.kind === "rpg" ? 0.8 : 0.7), oy = o.y - Math.sin(ang) * (o.kind === "rpg" ? 0.8 : 0.7);
      if (o.kind === "gl") {
        g.audio?.play("gl_launch", ox, oy, { gain: owner && owner.isPlayer ? 1.1 : 1.6, wet: 0.4 });
        g.fx.launch("gl", ox, oy, ang);
        if (auth) g.noise(ox, oy, 45, "shot", owner);
      } else if (o.kind === "rpg") {
        g.audio?.play("gl_launch", ox, oy, { gain: 2.6, wet: 0.6, rate: 0.55 });
        g.audio?.play("expl_far", ox, oy, { gain: 0.9, wet: 0.5, rate: 1.4 });
        g.fx.launch("rpg", ox, oy, ang);
        if (auth) {
          g.noise(ox, oy, 160, "shot", owner);
          if (owner && owner.team === 1 && g.squad.some((m) => m.callout)) {
            const sq = g.squad.filter((m) => m.a.alive && dist(m.a.x, m.a.y, ox, oy) < 140 && g.world.los(m.a.x, m.a.y, 1.5, ox, oy, 1.4));
            if (sq[0]) sq[0].callout("\xA1RPG!", "rpg_in");
          }
        }
      }
    }
    // RPG-7: cohete de 115 m/s casi recto (el motor compensa buena parte de la caída), chorro trasero
    rocket(owner, ang, distT, z0, aimZ = 1) {
      const v = 115, d = clamp(distT, 6, 600), t = d / v, gEff = G * 0.3, vz = (aimZ - z0 + 0.5 * gEff * t * t) / t;
      const o = this.add({ kind: "rpg", x: owner.x + Math.cos(ang) * 0.8, y: owner.y + Math.sin(ang) * 0.8, z: z0, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, vz, owner, flown: 0 });
      this.launchFx(o, true);
    }
    add(o, extra, fromNet) {
      o.t = 0;
      o.warned = /* @__PURE__ */ new Set();
      this.list.push(o);
      const N = this.g.net;
      if (N && !fromNet) {
        if (N.isHost) N.announceProjectile(o, extra);
        else N.localProjectile(o);
      }
      return o;
    }
    remove(o) {
      const i = this.list.indexOf(o);
      if (i >= 0) this.list.splice(i, 1);
      o.gone = true;
    }
    // ------------------------------------------------ física
    update(dt) {
      const W = this.g.world;
      for (const o of this.list.slice()) {
        o.t += dt;
        if (o.kind === "gl" || o.kind === "rpg") {
          this.stepGL(o, dt);
          continue;
        }
        const sub = 3, h = dt / sub;
        for (let s = 0; s < sub; s++) {
          o.vz -= G * h;
          const nx = o.x + o.vx * h, ny = o.y + o.vy * h, nz = o.z + o.vz * h;
          const solid = (x, y, z) => {
            const i = W.idx(x, y);
            return i < 0 || !!W.solidAt(i, Math.max(0.05, z));
          };
          let hit2 = false;
          if (solid(nx, o.y, nz)) {
            o.vx = -o.vx * 0.35;
            o.vy *= 0.7;
            hit2 = true;
          } else o.x = nx;
          if (solid(o.x, ny, nz)) {
            o.vy = -o.vy * 0.35;
            o.vx *= 0.7;
            hit2 = true;
          } else o.y = ny;
          const gz = 0.04;
          if (nz <= gz) {
            if (o.vz < -1.2) {
              hit2 = true;
            }
            o.z = gz;
            o.vz = Math.abs(o.vz) > 1.2 ? -o.vz * 0.28 : 0;
            const f = Math.exp(-h * (o.vz === 0 ? 4.5 : 18));
            o.vx *= f;
            o.vy *= f;
          } else o.z = nz;
          if (hit2 && Math.hypot(o.vx, o.vy, o.vz) > 1.4 && o.t - (o.lastB || 0) > 0.08) {
            o.lastB = o.t;
            this.g.audio?.play("gren_bounce", o.x, o.y, { gain: 0.7, wet: 0.3, z: o.z });
            this.g.noise(o.x, o.y, 9, "impact", null);
          }
        }
        o.fuse -= dt;
        if (o.fuse <= 0) {
          if (o.vis) {
            if (o.fuse < -3) this.remove(o);
            continue;
          }
          this.remove(o);
          this.explode(o.x, o.y, Math.max(0.1, o.z), o.owner, "frag", o.nid);
        }
      }
      this.warn();
    }
    stepGL(o, dt) {
      const W = this.g.world, x0 = o.x, y0 = o.y, z0 = o.z;
      o.vz -= G * (o.kind === "rpg" ? 0.3 : 1) * dt;
      if (o.kind === "rpg") {
        this.g.fx.rocketSmoke(o);
        if (o.flown > 900) {
          this.remove(o);
          this.explode(o.x, o.y, o.z, o.owner, "rpg");
          return;
        }
      }
      const x1 = x0 + o.vx * dt, y1 = y0 + o.vy * dt, z1 = z0 + o.vz * dt;
      o.flown += Math.hypot(x1 - x0, y1 - y0);
      let hit2 = null;
      W.trace(x0, y0, x1, y1, (i, t0, t1) => {
        if (i < 0) {
          hit2 = { t: t0, out: true };
          return true;
        }
        const z = z0 + (z1 - z0) * t0;
        if (z <= 0.02) {
          hit2 = { t: t0 };
          return true;
        }
        if (W.solidAt(i, z)) {
          hit2 = { t: Math.max(0, t0 - 0.02) };
          return true;
        }
        return false;
      });
      if (!hit2) for (const a of this.g.actors) {
        if (!a.alive || a === o.owner) continue;
        const d = dist(a.x, a.y, x1, y1), z = z1;
        if (d < 0.4 && z < a.height) {
          hit2 = { t: 1, actor: a };
          break;
        }
      }
      if (!hit2 && z1 <= 0.02) hit2 = { t: clamp(z0 / Math.max(1e-4, z0 - z1), 0, 1) };
      if (!hit2) {
        o.x = x1;
        o.y = y1;
        o.z = z1;
        this.g.fx.smokeTrail(o.x, o.y);
        return;
      }
      const hx2 = x0 + (x1 - x0) * hit2.t, hy = y0 + (y1 - y0) * hit2.t, hz = Math.max(0.05, z0 + (z1 - z0) * hit2.t);
      this.remove(o);
      if (hit2.out || o.vis) return;
      if (o.flown < (o.kind === "rpg" ? 5 : 14)) {
        this.g.audio?.impact("metal", hx2, hy, hz, false);
        if (hit2.actor) hit2.actor.takeHit("thorax", 25, 600, o.vx / 76, o.vy / 76, o.owner);
        if (this.g.net?.isHost) this.g.net.T.broadcast({ t: "dud", nid: o.nid, x: +hx2.toFixed(2), y: +hy.toFixed(2) });
        return;
      }
      const vv = Math.hypot(o.vx, o.vy) || 1;
      this.explode(hx2 - o.vx / vv * 0.15, hy - o.vy / vv * 0.15, hz, o.owner, o.kind, o.nid);
    }
    // aviso de granada: la IA corre y el jugador ve el indicador
    warn() {
      const g = this.g;
      for (const o of this.list) {
        if (o.kind !== "frag" || o.t < 0.5) continue;
        for (const ai of g.ai) {
          const a = ai.a;
          if (!a.alive || a.downed || a.mount || o.warned.has(a)) continue;
          const d = dist(a.x, a.y, o.x, o.y);
          if (d < 7 && g.world.los(a.x, a.y, a.eyeZ, o.x, o.y, 0.2)) {
            o.warned.add(a);
            ai.grenadeAlert?.(o);
          }
        }
      }
    }
    // ------------------------------------------------ explosión
    // explosión que llega del anfitrión: se quita el proyectil visual y se reproducen los efectos
    remoteBoom(m, o) {
      if (o) this.remove(o);
      this.blastFx(m.x, m.y, m.z, this.g.net.byId.get(m.o) || null, m.k, true);
    }
    explode(x, y, z, owner, kind, nid) {
      const g = this.g, W = g.world, big = kind === "gl" ? 0.85 : kind === "rpg" ? 1.3 : 1;
      if (g.net?.isHost) g.net.T.broadcast({ t: "boom", nid, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), k: kind, o: owner ? owner.id : 0 });
      this.blastFx(x, y, z, owner, kind, false);
      g.noise(x, y, 320, "shot", owner);
      for (const a of g.actors) {
        if (!a.alive) continue;
        const d = Math.hypot(a.x - x, a.y - y, (a.torsoZ - z) * 0.6);
        if (d > 6) continue;
        if (!W.los(x, y, Math.max(0.3, z + 0.2), a.x, a.y, a.torsoZ)) {
          if (d < 2.2) a.supp = 1;
          continue;
        }
        const k = clamp(1 - d / (kind === "rpg" ? 5.2 : 4.2), 0, 1) ** 2 * big;
        a.supp = 1;
        if (k > 0) a.blast(k, x, y, owner);
        if (a.isPlayer) {
          g.fx.shake(0.4 * (1 - d / 6));
          g.flashT = Math.max(g.flashT || 0, 0.5 * (1 - d / 6));
        }
      }
      for (let yy = -5; yy <= 5; yy += 0.5) for (let xx = -5; xx <= 5; xx += 0.5) {
        if (xx * xx + yy * yy > 25) continue;
        const ci = W.idx(x + xx, y + yy);
        if (ci >= 0 && W.flag[ci] & F_WIN && W.flag[ci] & F_GLASS && W.los(x, y, Math.max(z, 0.5), x + xx, y + yy, 1.4)) g.breakGlassCell?.(ci);
      }
      for (const d of g.doors.list) if (!d.open && d.kind === "door" && dist(d.cx, d.cy, x, y) < 3) g.doors.toggle(d, null, true);
    }
    // sonido, metralla, luz, fuego, humo, cascotes y quemado; en un invitado (vis), sacudida y destello del jugador local
    blastFx(x, y, z, owner, kind, vis) {
      const g = this.g, W = g.world, big = kind === "gl" ? 0.85 : kind === "rpg" ? 1.3 : 1;
      g.audio?.explosion(x, y, z, big);
      const n = kind === "gl" ? 120 : kind === "rpg" ? 150 : 160;
      for (let k = 0; k < n; k++) {
        const ang = srnd(0, Math.PI * 2), slope = srnd(-0.18, 0.5) + (z > 0.6 ? srnd(-0.4, 0) : 0);
        g.ballistics.fire(owner, FRAG_W, x, y, Math.max(0.15, z), ang, slope, k);
      }
      const P = g.player?.a;
      if (P) {
        const dp = dist(P.x, P.y, x, y);
        g.fx.shake(clamp(0.5 - dp / 60, 0, 0.5));
        if (vis && P.alive && dp < 6 && W.los(x, y, Math.max(0.3, z + 0.2), P.x, P.y, P.torsoZ)) {
          P.supp = 1;
          g.fx.shake(0.4 * (1 - dp / 6));
          g.flashT = Math.max(g.flashT || 0, 0.5 * (1 - dp / 6));
        }
      }
      g.fx.blast(x, y, z, kind);
    }
  };

  // js/sim/doors.js
  var CELL3 = 4;
  var Doors = class {
    constructor(game2, list) {
      this.g = game2;
      this.list = list;
      this.cells = /* @__PURE__ */ new Map();
      this.maxW = 0;
      this.moving = /* @__PURE__ */ new Set();
      this.L = [];
      list.forEach((d, i) => {
        d.idx = i;
        d.base = d.o === "h" ? 0 : Math.PI / 2;
        d.cells = [];
        game2.world.rect(d.rect[0], d.rect[1], d.rect[2], d.rect[3], (c) => d.cells.push(c));
        d.cx = (d.rect[0] + d.rect[2]) / 2;
        d.cy = (d.rect[1] + d.rect[3]) / 2;
        d.speed = d.kind === "shutter" ? 0.8 : d.kind === "gate" ? 1.4 : 2.6;
        if (d.startOpen) {
          d.open = true;
          d.ang = d.target = 1;
          this.applyWorld(d, true);
        }
        d._phys = d.ang > 0.25;
        if (d._phys) this.setLeaf(d);
        const k = Math.floor(d.cx / CELL3) * 4096 + Math.floor(d.cy / CELL3);
        if (!this.cells.has(k)) this.cells.set(k, []);
        this.cells.get(k).push(d);
        this.maxW = Math.max(this.maxW, d.w);
      });
    }
    // hojas abiertas (o entreabiertas) como paneles: cubren de balas y de la vista
    leaves() {
      return this.L;
    }
    setLeaf(d) {
      if (d.kind === "shutter") return;
      let l = d.leaf;
      if (!d._phys) {
        if (l) {
          this.L.splice(this.L.indexOf(l), 1);
          d.leaf = null;
        }
        return;
      }
      if (!l) {
        l = d.leaf = { d, h: d.kind === "gate" ? 2.2 : 2.05 };
        let k = this.L.length;
        while (k > 0 && this.L[k - 1].d.idx > d.idx) k--;
        this.L.splice(k, 0, l);
      }
      const r = d.base + d.swing * d.ang * (d.kind === "gate" ? 1.65 : 1.6);
      l.hx = d.hinge[0];
      l.hy = d.hinge[1];
      l.ex = l.hx + Math.cos(r) * d.w;
      l.ey = l.hy + Math.sin(r) * d.w;
      l.x0 = Math.min(l.hx, l.ex);
      l.x1 = Math.max(l.hx, l.ex);
      l.y0 = Math.min(l.hy, l.ey);
      l.y1 = Math.max(l.hy, l.ey);
    }
    // primer panel que corta el tramo a-b (por debajo de su altura); null si ninguno
    leafHit(ax, ay, az, bx, by, bz, skip) {
      let best = null;
      const rx = bx - ax, ry = by - ay, mx0 = Math.min(ax, bx), mx1 = Math.max(ax, bx), my0 = Math.min(ay, by), my1 = Math.max(ay, by);
      for (const l of this.L) {
        if (l.x1 < mx0 || l.x0 > mx1 || l.y1 < my0 || l.y0 > my1 || skip && skip.has(l.d.id)) continue;
        const sx = l.ex - l.hx, sy = l.ey - l.hy, den = rx * sy - ry * sx;
        if (Math.abs(den) < 1e-9) continue;
        const qx = l.hx - ax, qy = l.hy - ay, t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den;
        if (t < 0 || t > 1 || u < 0 || u > 1 || best && t >= best.t) continue;
        const z = az + (bz - az) * t;
        if (z <= 0 || z > l.h) continue;
        const n = Math.hypot(sx, sy);
        let nx = -sy / n, ny = sx / n;
        if (nx * rx + ny * ry > 0) {
          nx = -nx;
          ny = -ny;
        }
        best = { t, x: ax + rx * t, y: ay + ry * t, z, m: l.d.mat, id: l.d.id, nx, ny };
      }
      return best;
    }
    // la más cercana, mirando solo las celdas a su alcance (antes se recorrían todas las del mapa)
    nearest(x, y, maxD = 1.6) {
      const r = maxD + this.maxW * 0.3, x0 = Math.floor((x - r) / CELL3), x1 = Math.floor((x + r) / CELL3), y0 = Math.floor((y - r) / CELL3), y1 = Math.floor((y + r) / CELL3);
      let best = null, bd = maxD;
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
        const c = this.cells.get(cx * 4096 + cy);
        if (!c) continue;
        for (const d of c) {
          const dd = Math.hypot(d.cx - x, d.cy - y) - d.w * 0.3;
          if (dd < bd || dd === bd && best && d.idx < best.idx) {
            bd = dd;
            best = d;
          }
        }
      }
      return best;
    }
    toggle(d, by, kick = false) {
      if (d.busy) return;
      const g = this.g, N = g.net, client = !!N && !N.isHost, me = !!(by && by.isPlayer);
      if (!d.open && d.locked) {
        if (by && by.team === 1 && !kick) d.locked = false;
        else if (!kick) {
          if (by && by.startAct && !by.busy) by.startAct("door", 0.3);
          g.audio?.foley("dryfire", d.cx, d.cy, 0.9);
          g.noise(d.cx, d.cy, 6, "door", by);
          if (me) g.hud?.toast("Cerrada con llave \xB7 mant\xE9n F para darle una patada");
          if (client) N.toHost({ t: "kick", i: d.idx, by: by.id, k: 0 });
          return;
        } else if (client) {
          if (by && by.startAct && !by.busy) by.startAct("kick", 0.5);
          g.audio?.foley("kick", d.cx, d.cy, 1);
          if (me) g.fx.shake(0.1);
          N.toHost({ t: "kick", i: d.idx, by: by.id, k: 1 });
          return;
        } else {
          d.lockHP = this.lockLeft(d) - 1;
          if (d.lockHP > 0) {
            if (by && by.startAct && !by.busy) by.startAct("kick", 0.5);
            g.audio?.foley("kick", d.cx, d.cy, 1);
            g.noise(d.cx, d.cy, 28, "door", by);
            if (me) {
              g.fx.shake(0.1);
              g.hud?.toast("La puerta aguanta");
            }
            N?.send({ t: "lock", i: d.idx, hp: d.lockHP, by: by ? by.id : 0 });
            return;
          }
          d.locked = false;
        }
      }
      const open = !d.open;
      let sw = d.swing;
      if (open && d.kind !== "shutter" && by) {
        const nx = d.o === "h" ? 0 : 1, ny = d.o === "h" ? 1 : 0, side = (by.x - d.cx) * nx + (by.y - d.cy) * ny;
        sw = d.o === "h" ? side > 0 ? -1 : 1 : side > 0 ? 1 : -1;
      }
      if (by && by.startAct && !by.busy) by.startAct(kick ? "kick" : "door", kick ? 0.5 : 0.45);
      this.setState(d, open, sw, kick, by);
      if (N) N.send({ t: "door", i: d.idx, open, sw: d.swing, kick: !!kick, by: by ? by.id : 0 });
    }
    // golpes que le quedan a la cerradura: 2 la madera, 3 la chapa
    lockLeft(d) {
      return d.lockHP ?? (d.mat === SM.DOOR_METAL ? 3 : 2);
    }
    // estado aplicado (local o recibido por red): giro, sonido y ruido para la IA. quiet: puesta al día sin efectos
    setState(d, open, sw, kick, by, quiet) {
      if (open) {
        d.locked = false;
        delete d.lockHP;
      }
      if (d.open === open) return;
      d.open = open;
      d.target = open ? 1 : 0;
      d.kick = !!kick && open;
      if (sw !== void 0) d.swing = sw;
      this.moving.add(d);
      if (quiet) {
        d.kick = false;
        d.ang = d.target;
        return;
      }
      const A = this.g.audio, k = d.kind === "shutter" ? "shutter" : d.kind === "gate" ? "gate" : d.mat === SM.DOOR_METAL ? "mdoor" : "door";
      A?.foley(kick ? "kick" : d.open ? k + "_open" : k + "_close", d.cx, d.cy, 1);
      this.g.noise(d.cx, d.cy, kick ? 28 : d.kind === "shutter" ? 22 : 10, "door", by);
    }
    applyWorld(d, open) {
      const W = this.g.world;
      for (const i of d.cells) {
        if (open) W.flag[i] &= ~F_CLOSED;
        else W.flag[i] |= F_CLOSED;
      }
      W.changed(d.rect[0], d.rect[1], d.rect[2], d.rect[3]);
    }
    update(dt) {
      if (!this.moving.size) return;
      for (const d of [...this.moving].sort((a, b) => a.idx - b.idx)) {
        const sp = d.kick ? 9 : d.speed;
        const prev = d.ang;
        d.ang += clamp(d.target - d.ang, -dt * sp, dt * sp);
        if (d.kick && d.ang >= 1) {
          d.kick = false;
          d.ang = 0.92;
        }
        const openPhys = d.ang > 0.25;
        if (openPhys !== d._phys) {
          d._phys = openPhys;
          this.applyWorld(d, openPhys);
          if (!openPhys && prev > d.ang) this.g.audio?.foley(d.kind === "shutter" ? "shutter_end" : "latch", d.cx, d.cy, 0.9);
        }
        this.setLeaf(d);
        if (d.ang === d.target && !d.kick) this.moving.delete(d);
      }
    }
  };

  // js/sim/emplacements.js
  var Emplacement = class {
    // o: { x, y, dir, arc: [desde, hasta] relativos a dir (rad), kind: 'pkm' | 'dshk', id }
    constructor(game2, o) {
      this.g = game2;
      this.id = o.id;
      this.kind = o.kind;
      this.x = o.x;
      this.y = o.y;
      this.dir = o.dir;
      this.arc = o.arc || [-1, 1];
      this.aim = o.dir;
      this.user = null;
      this.gun = makeGun(o.kind === "dshk" ? "dshk" : "pkm_t");
      this.w = this.gun.w;
      this.z = o.kind === "dshk" ? 1.05 : 0.82;
      this.len = o.kind === "dshk" ? 1.25 : 0.95;
      this.seatD = o.kind === "dshk" ? 0.62 : 0.66;
      this.recoil = 0;
    }
    get seat() {
      return [this.x - Math.cos(this.aim) * this.seatD, this.y - Math.sin(this.aim) * this.seatD];
    }
    get seatRest() {
      return [this.x - Math.cos(this.dir) * this.seatD, this.y - Math.sin(this.dir) * this.seatD];
    }
    // límites del sector, en absoluto
    clampAng(a) {
      const r = clamp(angDiff(a, this.dir), this.arc[0], this.arc[1]);
      return this.dir + r;
    }
    covers(x, y) {
      const r = angDiff(Math.atan2(y - this.y, x - this.x), this.dir);
      return r >= this.arc[0] - 0.05 && r <= this.arc[1] + 0.05;
    }
    free() {
      return !this.user || !this.user.alive;
    }
    mount(actor) {
      if (!this.free() || actor.mount) return false;
      this.user = actor;
      actor.mount = this;
      actor.vx = actor.vy = 0;
      actor.sprint = false;
      actor.crouch = this.kind !== "dshk";
      this.g.audio?.foley(this.kind === "dshk" ? "pkm_bolt" : "pkm_in", this.x, this.y, 0.9);
      return true;
    }
    dismount() {
      const a = this.user;
      if (!a) return;
      a.mount = null;
      this.user = null;
    }
    // giro hacia el ángulo deseado con velocidad limitada; devuelve el ángulo resultante
    traverse(want, dt) {
      const t = this.clampAng(want), d = angDiff(t, this.aim), m = this.w.traverse * dt;
      this.aim += clamp(d, -m, m);
      return this.aim;
    }
    update(dt) {
      const u = this.user;
      if (u && (!u.alive || u.mount !== this)) {
        this.user = null;
      }
      if (this.user) {
        const [sx, sy] = this.seat;
        u.px = u.x;
        u.py = u.y;
        u.x += (sx - u.x) * Math.min(1, dt * 14);
        u.y += (sy - u.y) * Math.min(1, dt * 14);
        u.aim = this.aim;
      }
      this.recoil = Math.max(0, this.recoil - dt * 12);
      if (!this.user) coolGun(this.gun, dt);
    }
    // empuñaduras en el mundo (para las manos del tirador)
    hands() {
      const a = this.aim, c = Math.cos(a), s = Math.sin(a), back = this.kind === "dshk" ? 0.32 : 0.34, sp = this.kind === "dshk" ? 0.1 : 0.07;
      return [[this.x - c * back - s * sp, this.y - s * back + c * sp], [this.x - c * back + s * sp, this.y - s * back - c * sp]];
    }
  };

  // js/sim/player.js
  var DIRS = ["al este", "al sureste", "al sur", "al suroeste", "al oeste", "al noroeste", "al norte", "al noreste"];
  var PlayerCtl = class {
    constructor(game2, actor) {
      this.g = game2;
      this.a = actor;
      this.stamina = 1;
      this.bandages = 4;
      this.bandT = -1;
      this.crouchT = false;
      this.recoil = 0;
      this.recoilV = 0;
      this.eHold = -1;
      this.shots = 0;
      this.hits = 0;
      this.kills = 0;
      this.dmgTaken = 0;
      this.spread = 0.03;
      this.hitDirs = [];
      this.breath = 0;
      this.trigLatch = false;
      this.rHold = -1;
      this.rest = null;
      this.restT = 0;
      actor.flashlight = false;
      this.threats = [];
      actor.onHit = (res, shooter) => {
        if (shooter) {
          const ang = Math.atan2(shooter.y - actor.y, shooter.x - actor.x);
          this.hitDirs.push({ ang, t: 1.6 });
          this.threat(shooter, true);
        }
        this.dmgTaken += res.dmg;
        game2.audio?.hurt(res.pen ? 1 : 0.5);
      };
      actor.onNearMiss = (b, d) => {
        if (d < 1.5) game2.fx.shake(0.05);
        if (b.owner) this.threat(b.owner, false, d);
      };
    }
    update(dt, inp2) {
      const a = this.a, g = this.g, gun = a.gun, w = gun.w;
      a.health.update(dt, a.sprint && a.speed > 2 ? 1.25 : a.speed < 0.3 || a.crouch ? 0.85 : 1);
      if (a.alive && a.health.dead) a.die(this.lastHitAng ?? a.aim, null);
      if (!a.alive) {
        if (a.mount) a.mount.dismount();
        a.move(dt, 0, 0);
        return;
      }
      if (a.mount) {
        const M = a.mount, w2 = M.w, gun2 = M.gun;
        const moving = inp2.held("KeyW") || inp2.held("KeyA") || inp2.held("KeyS") || inp2.held("KeyD") || Math.hypot(inp2.ax || 0, inp2.ay || 0) > 0.5;
        if (inp2.pressed("KeyF") || moving) {
          M.dismount();
          a.crouch = false;
          g.audio?.foley("switch", a.x, a.y, 0.6);
          this.eHold = -1;
          this.dismountT = g.time;
          a.updateGun(dt);
          return;
        } else {
          a.ads = inp2.mouseR;
          a.sprint = false;
          a.move(dt, 0, 0);
          const want = Math.atan2(inp2.wy - M.y, inp2.wx - M.x);
          M.traverse(want, dt);
          this.recoilV -= this.recoil * 38 * dt;
          this.recoilV *= Math.exp(-dt * 13);
          this.recoil += this.recoilV * dt;
          a.aim = M.aim + this.recoil;
          this.breath = lerp(this.breath, a.health.painEff * 0.5, dt * 2);
          this.spread = (a.ads ? w2.ads : w2.hip) + gun2.bloom + a.supp * 6e-3 + (a.health.armFactor() - 1) * 6e-3;
          if (inp2.mouseL && a.canFire()) {
            const dist2 = Math.hypot(inp2.wx - M.x, inp2.wy - M.y), tgtA = this.targetUnder(inp2.wx, inp2.wy);
            if (a.fire(this.spread, tgtA ? tgtA.torsoZ : 1.1, dist2)) {
              this.shots++;
              this.recoilV += (S.next() - 0.5) * w2.kick * 30;
              g.fx.shake(w2.kick * 3);
              g.fx.kick(w2.kick * 4);
            }
          }
          if (inp2.pressed("KeyR")) {
            if (gun2.jam) a.startClear();
            else if (gun2.heat > 0.3 && gun2.w.barrel) {
              if (a.startBarrel()) g.hud?.toast("Cambiando el ca\xF1\xF3n");
            } else if (!a.startReload() && !gun2.mags.length) g.hud?.toast("Sin cintas");
          }
          this.warnGun(gun2, inp2);
          a.updateGun(dt);
          a.supp = Math.max(0, a.supp - dt * 0.33);
          for (const h of this.hitDirs) h.t -= dt;
          this.hitDirs = this.hitDirs.filter((h) => h.t > 0);
          this.decayThreats(dt);
          this.door = null;
          this.emp = null;
          return;
        }
      }
      if (inp2.pressed("KeyC")) this.crouchT = !this.crouchT;
      a.crouch = inp2.held("ControlLeft") || inp2.held("ControlRight") || this.crouchT;
      let mx = (inp2.held("KeyD") ? 1 : 0) - (inp2.held("KeyA") ? 1 : 0), my = (inp2.held("KeyS") ? 1 : 0) - (inp2.held("KeyW") ? 1 : 0), mag = 1;
      if (inp2.ax || inp2.ay) {
        mx = inp2.ax;
        my = inp2.ay;
        mag = Math.hypot(mx, my) < 0.55 ? 0.5 : 1;
      }
      const ml = Math.hypot(mx, my);
      if (ml) {
        mx /= ml;
        my /= ml;
      }
      const bandaging = !!a.act && (a.act.type === "bandage" || a.act.type === "aid");
      this.bandT = bandaging ? a.act.t : -1;
      if (inp2.locked) {
        mx = my = 0;
      }
      this.treated = g.actors.some((o) => o !== a && o.alive && !o.gone && o.act && o.act.type === "aid" && o.act.target === a);
      if (this.treated) {
        mx = my = 0;
        a.sprint = false;
      }
      a.ads = inp2.mouseR && !bandaging && gun.reload < 0.95;
      const walk = inp2.held("AltLeft") || inp2.held("AltRight");
      a.walk = walk && ml > 0;
      const wantSprint = (inp2.held("ShiftLeft") || inp2.sprint) && !walk && !this.treated && ml > 0 && this.stamina > 0.08 && !a.ads && !bandaging;
      if (wantSprint && a.crouch && this.crouchT) this.crouchT = false;
      a.sprint = wantSprint && !a.crouch;
      a.leanT = inp2.locked ? 0 : (inp2.held("KeyE") ? 1 : 0) - (inp2.held("KeyQ") ? 1 : 0);
      if (a.leanT) a.sprint = false;
      this.restT -= dt;
      if (this.restT <= 0) {
        this.restT = 0.1;
        const r = inp2.locked || bandaging ? null : this.findRest();
        if (r && !this.rest) g.audio?.foley("gear", a.x, a.y, 0.3);
        this.rest = r;
      }
      const bip = !!(w.barrel || gun.id === "rpk"), restK = this.rest ? bip ? 0.18 : 0.3 : 1;
      let sp = a.sprint ? 5.1 : a.crouch ? 1.35 : 2.55;
      if (walk && !a.sprint) sp *= a.crouch ? 0.65 : 0.45;
      if (Math.abs(a.lean || 0) > 0.2) sp *= 0.55;
      if (a.ads) sp *= 0.58;
      if (bandaging) sp *= 0.45;
      sp *= a.health.legFactor() * (w.move || 1) * this.weightFactor() * (0.75 + 0.25 * Math.min(1, this.stamina * 2));
      a.move(dt, mx * sp * mag, my * sp * mag, a.sprint ? 11 : 15, 19);
      if (a.sprint && a.speed > 2) this.stamina = Math.max(0, this.stamina - dt * 0.12 * (2 - this.weightFactor()));
      else this.stamina = Math.min(1, this.stamina + dt * (a.speed < 0.2 ? 0.14 : 0.075));
      this.breath = lerp(this.breath, (1 - this.stamina) * 1.1 + a.health.painEff * 0.5, dt * 2);
      if (inp2.locked) {
        a.ads = false;
        a.sprint = false;
      }
      const t = g.time, tgt = inp2.locked ? a.aim - this.recoil : Math.atan2(inp2.wy - a.ly, inp2.wx - a.lx);
      const swayAmp = (a.ads ? 35e-4 : 9e-3) * (1 + this.breath * 1.8) * a.health.armFactor() * (1 + a.supp * 1.5) * (a.crouch ? 0.7 : 1) * restK;
      const sway = (noise1(t * 0.55, 3) + noise1(t * 1.7, 7) * 0.4) * swayAmp + Math.sin(t * (1.2 + this.breath * 2.2)) * swayAmp * 0.5 * this.breath;
      this.recoilV -= this.recoil * 38 * dt;
      this.recoilV *= Math.exp(-dt * 11);
      this.recoil += this.recoilV * dt;
      a.aim = tgt + sway + this.recoil;
      a.supp = Math.max(0, a.supp - dt * 0.33);
      const moveSpread = clamp(a.speed / 3.5, 0, 1.4) * (a.ads ? 0.012 : 0.03);
      this.spread = (a.ads ? w.ads : w.hip) * (a.crouch ? 0.8 : 1) * (this.rest ? 0.65 : 1) + moveSpread + gun.bloom + (a.health.armFactor() - 1) * 0.012 + a.supp * 0.012 + this.breath * 3e-3;
      const auto = w.modes[gun.mode] === "AUTO";
      if (!inp2.mouseL) this.trigLatch = false;
      if (inp2.mouseL && gun.tubeLoad && gun.reload >= 0 && gun.mag + gun.chamber > 0) {
        gun.reload = -1;
        gun.tubeLoad = false;
      }
      if (inp2.mouseL && !inp2.locked && !bandaging && !this.gHold && a.canFire() && (auto || !this.trigLatch)) {
        this.trigLatch = true;
        let sol = w.launcher ? { z: 0.2, d: Math.hypot(inp2.wx - a.x, inp2.wy - a.y) } : this.aimSolution(inp2.wx, inp2.wy);
        if (!w.launcher && !a.mount) {
          const cq = this.closeTarget();
          if (cq) {
            a.aim = cq.ang;
            sol = { z: cq.o.aimZFrom(a), d: Math.max(1, cq.d) };
          }
        }
        if (a.fire(this.spread, sol.z, sol.d)) {
          this.shots++;
          this.recoilV += (S.next() - 0.45) * w.kick * (a.ads ? 30 : 46) * (a.crouch ? 0.75 : 1) * a.health.armFactor() * (this.rest ? bip ? 0.35 : 0.55 : 1);
          g.fx.shake(w.kick * 4.5);
          g.fx.kick(w.kick * 6);
        } else this.trigLatch = true;
      }
      if (inp2.mouseL && a.sprint) a.sprint = false;
      const doReload = () => {
        if (a.startReload()) {
        } else if (gun.mag < w.mag && !(a.inv ? a.inv.bestMag(w.magType) : gun.mags.length)) g.hud?.toast(w.launcher ? "Sin granadas de 40 mm" : "Sin cargadores");
      };
      if (inp2.pressed("KeyR") && !bandaging) {
        if (gun.jam) {
          if (a.startClear()) g.hud?.toast("Desencasquillando");
        } else if (w.barrel && gun.heat > 0.3) this.rHold = 0;
        else doReload();
      }
      if (this.rHold >= 0) {
        this.rHold += dt;
        if (!inp2.held("KeyR")) {
          this.rHold = -1;
          doReload();
        } else if (this.rHold > 0.45) {
          this.rHold = -1;
          if (a.startBarrel()) g.hud?.toast("Cambiando el ca\xF1\xF3n");
        }
      }
      this.warnGun(gun, inp2);
      if (inp2.pressed("Digit1")) a.switchGun(0);
      if (inp2.pressed("Digit2")) {
        const k = a.guns.findIndex((q) => q.id === "g19");
        if (k >= 0) a.switchGun(k);
      }
      if (inp2.pressed("Digit3")) {
        if (a.primary && a.primary.gl) a.toggleGL();
        else g.hud?.toast("Tu arma no lleva lanzagranadas");
      }
      if (inp2.pressed("KeyJ") && a.inv && !a.mount && !a.gun.w.launcher) {
        const G2 = a.gun, L = a.inv.ammoTypes(G2.w);
        const cur = G2.prefAmmo || G2.ammo;
        if (L.length < 2) g.hud?.toast(L.length ? "Solo llevas " + (AMMO[L[0]]?.name || L[0]) : "No llevas munici\xF3n de recambio para esta arma");
        else {
          const nx = L[(L.indexOf(cur) + 1) % L.length];
          G2.prefAmmo = nx;
          g.audio?.foley("switch", a.x, a.y, 0.4);
          g.hud?.toast((G2.w.tube ? "Pr\xF3ximos cartuchos: " : "Pr\xF3xima recarga: ") + (AMMO[nx]?.name || nx));
        }
      }
      if (inp2.pressed("KeyK") && a.role === "ammo" && !a.busy && !a.mount) {
        const T3 = this.supplyTarget();
        if (!T3) g.hud?.toast("Nadie a tu lado necesita munici\xF3n que lleves");
        else {
          const nm = g.hud?.mateName(T3.o) || "compa\xF1ero";
          a.act = { type: "aid", supply: true, t: 0, dur: 1.6, target: T3.o, done: () => {
            if (!T3.o.alive || !a.alive) return;
            const n = supply(g, a, T3.o);
            g.audio?.foley("m4_in", a.x, a.y, 0.6);
            g.hud?.toast(n ? `Has pasado ${n} ${n > 1 ? "cargadores o cajas" : "cargador o caja"} a ${nm}` : `A ${nm} no le cabe nada m\xE1s`);
            const m = !T3.o.remote && g.squad.find((q) => q.a === T3.o);
            if (n && m) g.later(0.4, () => m.a.alive && m.callout("\xA1Gracias, munici\xF3n!"));
          } };
          g.audio?.foley("gear", a.x, a.y, 0.6);
        }
      }
      if (inp2.pressed("KeyV")) {
        const P = a.primary;
        if (a.glMode) {
          if (a.toggleGL(false)) P.mode = 0;
        } else if (P && P.gl && P.mode >= P.w.modes.length - 1) a.toggleGL(true);
        else if (P && P.w.modes.length > 1) {
          P.mode = (P.mode + 1) % P.w.modes.length;
          g.audio?.foley("selector", a.x, a.y, 0.8);
        }
      }
      if (inp2.pressed("KeyL")) {
        a.flashlight = !a.flashlight;
        g.audio?.foley("flashlight", a.x, a.y, 0.7);
      }
      for (let k = 0; k < 4; k++) if (inp2.pressed("Digit" + (4 + k)) && !inp2.locked) this.useQuick(k, inp2);
      if (inp2.pressed("KeyG") && !inp2.locked) {
        if (a.grenadeCount > 0) this.gHold = true;
        else g.hud?.toast("Sin granadas");
      }
      if (this.gHold) {
        const d = Math.min(32, Math.hypot(inp2.wx - a.x, inp2.wy - a.y)), ang = Math.atan2(inp2.wy - a.y, inp2.wx - a.x);
        this.gAim = { x: a.x + Math.cos(ang) * d, y: a.y + Math.sin(ang) * d };
        if (inp2.mouseR && inp2.mouseL) {
          this.gHold = false;
          this.gAim = null;
        } else if (!inp2.held("KeyG")) {
          this.gHold = false;
          if (a.throwGrenade(this.gAim.x, this.gAim.y)) {
            a.aim = ang;
          }
          this.gAim = null;
        }
      }
      const door = g.doors.nearest(a.x, a.y, 1.5);
      this.door = door;
      let emp = null;
      for (const M of g.emplacements || []) {
        if (!M.free()) continue;
        const [sx, sy] = M.seatRest;
        const d = Math.min(Math.hypot(a.x - sx, a.y - sy), Math.hypot(a.x - M.x, a.y - M.y) - 0.3);
        if (d < 1.1 && (!emp || d < emp.d)) emp = { M, d };
      }
      this.emp = emp ? emp.M : null;
      if (emp && inp2.pressed("KeyF") && g.time - (this.dismountT ?? -9) > 0.4 && (!door || Math.hypot(door.cx - a.x, door.cy - a.y) > emp.d + 0.2) && gun.reload < 0 && !bandaging) {
        emp.M.mount(a);
        this.door = null;
        a.updateGun(dt);
        return;
      }
      if (inp2.pressed("KeyF")) this.eHold = 0;
      if (this.eHold >= 0) {
        this.eHold += dt;
        if (door && !door.open && door.kind === "door" && this.eHold > 0.38) {
          g.doors.toggle(door, a, true);
          this.eHold = -1;
          g.fx.shake(0.08);
        } else if (!inp2.held("KeyF")) {
          if (door) g.doors.toggle(door, a, false);
          this.eHold = -1;
        }
      }
      a.updateGun(dt);
      for (const h of this.hitDirs) h.t -= dt;
      this.hitDirs = this.hitDirs.filter((h) => h.t > 0);
      this.decayThreats(dt);
    }
    // quién te está disparando: cada bala que te roza o te alcanza marca al tirador (aunque esté bajo techo) unos segundos
    threat(o, hit2, d = 0) {
      const g = this.g, a = this.a;
      if (!o || o.team === a.team || o === a) return;
      let T3 = this.threats.find((q) => q.o === o);
      const fresh = !T3;
      if (!T3) {
        T3 = { o, x: o.x, y: o.y, t: 0, n: 0 };
        this.threats.push(T3);
      }
      T3.x = o.x;
      T3.y = o.y;
      T3.t = 3.2;
      T3.n++;
      T3.hit = hit2 || T3.hit;
      T3.flash = 0.35;
      const W = g.world, i = W.idx(o.x, o.y), inside2 = i >= 0 && W.bid[i] && W.hi[i] > W.lo[i];
      if (fresh && (inside2 || !o._vis) && g.time - (g.threatCallT ?? -9) > 6) {
        g.threatCallT = g.time;
        const ang = Math.atan2(o.y - a.y, o.x - a.x), k = (Math.round(ang / (Math.PI / 4)) % 8 + 8) % 8, dm = Math.round(Math.hypot(o.x - a.x, o.y - a.y) / 5) * 5;
        const txt = `\xA1Te disparan desde ${inside2 ? "el edificio " : ""}${DIRS[k]}, a unos ${dm} metros!`;
        const m = g.squad && g.squad.find((q) => q.a.alive && !q.a.downed);
        if (m) g.later(0.4, () => m.a.alive && m.callout(txt));
        else g.hud?.toast(txt);
      }
    }
    decayThreats(dt) {
      for (const T3 of this.threats) {
        T3.t -= dt;
        T3.flash = Math.max(0, (T3.flash || 0) - dt);
        if (T3.o.alive) {
          T3.x = T3.o.x;
          T3.y = T3.o.y;
        }
      }
      this.threats = this.threats.filter((T3) => T3.t > 0 && T3.o.alive);
    }
    // usa el objeto asignado a un atajo: material médico sobre la herida que más lo necesita, granada al cursor
    useQuick(k, inp2) {
      const a = this.a, g = this.g, inv = a.inv, id = inv && inv.quick[k];
      if (!id) {
        g.hud?.toast(`Atajo ${k + 4} sin asignar (en el inventario)`);
        return;
      }
      const it = inv.find((i) => i.def.id === id);
      if (!it) {
        g.hud?.toast(`No te quedan: ${ITEMS[id].name}`);
        return;
      }
      if (it.def.kind === "grenade") {
        if (a.throwGrenade(inp2.wx, inp2.wy)) a.aim = Math.atan2(inp2.wy - a.y, inp2.wx - a.x);
        return;
      }
      if (it.def.kind !== "med") return;
      if (a.busy) {
        g.hud?.toast("Ya est\xE1s con otra cosa");
        return;
      }
      const H = a.health, med = it.def.med, PARTS3 = ["head", "thorax", "stomach", "armL", "armR", "legL", "legR"];
      const score = (p) => (H.heavy(p) ? 100 : 0) + (H.light(p) ? 50 : 0) + (H.frac.has(p) ? 20 : 0) + (1 - Math.max(0, H.p[p]) / H.max[p]) * 10;
      const ok = PARTS3.filter((p) => H.canTreat(med, p).ok).sort((p, q) => score(q) - score(p));
      if (!ok.length || score(ok[0]) <= 0 && med !== "painkiller" && med !== "plasma") {
        g.hud?.toast(`${it.def.name}: nada que tratar`);
        return;
      }
      a.startTreat(a, it, ok[0], (msg) => g.hud?.toast(msg));
    }
    // avisos al apretar el gatillo con el arma encasquillada o el cañón al límite
    warnGun(gun, inp2) {
      if (!inp2.mouseL || inp2.locked) return;
      const t = this.g.time;
      if (t - (this.gunWarnT || -9) < 2.5) return;
      if (gun.jam) {
        this.gunWarnT = t;
        this.g.hud?.toast("\xA1Encasquillada! R para desencasquillar");
      } else if (gun.hot) {
        this.gunWarnT = t;
        this.g.hud?.toast(gun.w.barrel ? "Ca\xF1\xF3n al rojo: mant\xE9n R para cambiarlo o espera" : "Ca\xF1\xF3n sobrecalentado: deja que se enfr\xEDe");
      }
    }
    // altura y distancia de tiro: en vista cenital la altura no se apunta con el ratón. Si hay alguien a la vista en la
    // línea de tiro se le dispara a la altura del pecho; si no, el tiro sale casi horizontal (a la altura del pecho de
    // quien pueda haber detrás), de modo que cualquier bala que cruce a una persona puede herirla
    // compañero a menos de 2,4 m al que se le puede pasar munición (antes el que va corto)
    supplyTarget() {
      const a = this.a, g = this.g;
      let best = null;
      for (const m of g.mates || g.squad) {
        const o = m.a;
        if (!o.alive || o.gone || !canSupply(a, o)) continue;
        const d = Math.hypot(o.x - a.x, o.y - a.y);
        if (d > 2.4) continue;
        const sc = d - (lowAmmo(o) ? 10 : 0);
        if (!best || sc < best.sc) best = { o, sc, low: lowAmmo(o) };
      }
      return best;
    }
    closeTarget() {
      const a = this.a, g = this.g;
      let best = null;
      for (const o of near(g, a.x, a.y, 5)) {
        if (o === a || !o.alive || o.team === a.team || o.gone) continue;
        const d = Math.hypot(o.x - a.x, o.y - a.y);
        if (d > 5 || best && d >= best.d) continue;
        const ang = Math.atan2(o.y - a.y, o.x - a.x);
        let df = ang - a.aim;
        df = Math.atan2(Math.sin(df), Math.cos(df));
        if (Math.abs(df) > 0.45) continue;
        if (d > 1.2 && !g.world.los(a.x, a.y, 1.3, o.x, o.y, 1.2)) continue;
        best = { o, d, ang };
      }
      return best;
    }
    aimSolution(wx, wy) {
      const a = this.a, g = this.g, W = g.world, t = this.targetUnder(wx, wy);
      if (t) return { z: t.aimZFrom(a), d: Math.max(1, Math.hypot(t.x - a.x, t.y - a.y)) };
      const c = Math.cos(a.aim), s = Math.sin(a.aim);
      let best = null;
      for (const o of g.actors) {
        if (o === a || !o.alive || o.team === a.team) continue;
        const dx = o.x - a.x, dy = o.y - a.y, along = dx * c + dy * s;
        if (along < 1 || along > 160 || best && along >= best.d) continue;
        if (Math.abs(-dx * s + dy * c) > 0.7 + along * 8e-3) continue;
        if (!o._vis) continue;
        best = { z: o.aimZFrom(a), d: along };
      }
      return best || { z: 1.1, d: Math.max(60, Math.hypot(wx - a.x, wy - a.y)) };
    }
    // busca un apoyo delante, en la dirección de tiro: la boca del arma queda libre y, justo debajo (hasta medio metro),
    // hay algo sólido. De pie sirve un alféizar o los sacos terreros; agachado, un muro bajo, una barrera o una caja
    findRest() {
      const a = this.a, W = this.g.world, w = a.gun.w;
      if (!a.alive || a.mount || a.downed || a.sprint || a.speed > 0.45 || Math.abs(a.lean || 0) > 0.15 || a.busy || w.launcher || w.rocket) return null;
      const mz = a.muzzleZ, c = Math.cos(a.aim), s = Math.sin(a.aim);
      for (let d = 0.3; d <= 0.86; d += 0.08) {
        const x = a.x + c * d, y = a.y + s * d, i = W.idx(x, y);
        if (i < 0) return null;
        const at = W.solidAt(i, mz);
        if (at && at !== SM.GLASS) return null;
        for (let z = mz - 0.04; z >= mz - 0.5; z -= 0.04) {
          const m = W.solidAt(i, z);
          if (m && m !== SM.GLASS) return { x, y, z, d };
        }
      }
      return null;
    }
    // el peso del equipo frena: sin penalización hasta 20 kg, −1 % por kilo extra (máx. −25 %)
    weightFactor() {
      const kg = this.a.inv ? this.a.inv.weight() : 18;
      return clamp(1 - Math.max(0, kg - 20) * 0.01, 0.75, 1);
    }
    targetUnder(wx, wy) {
      for (const o of near(this.g, wx, wy, 1)) if (o !== this.a && o.alive && Math.hypot(o.x - wx, o.y - wy) < (o.downed ? 1 : 0.6)) return o;
      return null;
    }
  };

  // js/sim/ai.js
  var CALM = { idle: 1, patrol: 1, suspicious: 1, investigate: 1 };
  var FAIR_MAX = 72;
  function clearRoute(g, x, y, fx, fy) {
    const W = g.world, i0 = W.idx(x, y);
    if (i0 < 0) return null;
    const bid = W.bid[i0];
    if (!bid || !W.bld[bid]) return null;
    const B = W.bld[bid];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const r of B.rects) {
      x0 = Math.min(x0, r[0]);
      y0 = Math.min(y0, r[1]);
      x1 = Math.max(x1, r[2]);
      y1 = Math.max(y1, r[3]);
    }
    const cells = /* @__PURE__ */ new Map();
    for (let yy = y0 + 0.125; yy < y1; yy += 0.25) for (let xx = x0 + 0.125; xx < x1; xx += 0.25) {
      const i = W.idx(xx, yy);
      if (i < 0 || W.bid[i] !== bid || !(W.hi[i] > W.lo[i])) continue;
      const n = W.navCell(xx, yy);
      if (!W.nav[n]) continue;
      const k = Math.floor(xx / 2.5) + "," + Math.floor(yy / 2.5), c = (Math.floor(xx / 2.5) + 0.5) * 2.5, cy = (Math.floor(yy / 2.5) + 0.5) * 2.5, d = Math.hypot(xx - c, yy - cy), o = cells.get(k);
      if (!o || d < o.d) cells.set(k, { x: xx, y: yy, d });
    }
    let pts = [...cells.values()];
    if (!pts.length) return null;
    const out = [];
    let px = fx, py = fy;
    while (pts.length) {
      let bi = 0, bd = 1e9;
      pts.forEach((p2, i) => {
        const d = Math.hypot(p2.x - px, p2.y - py);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      });
      const p = pts.splice(bi, 1)[0];
      out.push([p.x, p.y]);
      px = p.x;
      py = p.y;
    }
    return { bid, pts: out };
  }
  var DIFF = {
    recluta: { react: 1.6, shooters: 2, team: 3, pause: 2, hear: 16, qrf: 1, qrfGap: 120, aim: 1.7, supp: 1.4 },
    veterano: { react: 1.35, shooters: 3, team: 5, pause: 1.6, hear: 24, qrf: 2, qrfGap: 70, aim: 1.4, supp: 1.25 },
    elite: { react: 1, shooters: 6, team: 14, pause: 1, hear: 50, qrf: 2, qrfGap: 0, aim: 1, supp: 1 }
  };
  var D = (g) => DIFF[g.diff] || DIFF.veterano;
  var pathBudget = 0;
  var resetPathBudget = () => {
    pathBudget = 4;
  };
  var isEnemy = (a, b) => !!b && b.team !== void 0 && a.team !== void 0 && a.team !== b.team;
  function litOf(g, T3) {
    if (g.night) return clamp(0.18 + (T3.flashlight || T3._torchOn ? 0.95 : 0) + (T3.litT > 0 ? 1 : 0) + (T3.lampLight || 0), 0, 1.2);
    return T3.indoor ? 0.55 : 0.72 + 0.28 * (T3.sunlit ?? 1);
  }
  var Squad = class {
    constructor(g, name) {
      this.g = g;
      this.name = name;
      this.members = [];
      this.pending = [];
      this.roleN = 0;
      this.leader = null;
      this.engaged = false;
      this.ambush = false;
      this.losses = 0;
      this.withdrawn = false;
      this.contact = null;
      this.tick = 0;
      this.qrfFor = null;
    }
    get alive() {
      return this.members.filter((m) => m.a.alive);
    }
    // aviso a la célula: llega con retraso (voz o radio) y con error; nunca como «visto»
    share(from, know, delay = [0.7, 1.8]) {
      if (!know) return;
      const err = know.seen ? srnd(1.5, 4) : srnd(3, 7);
      for (const m of this.members) if (m !== from && m.a.alive && !m.a.downed) {
        const a = srnd(0, 6.283), e = srnd(0.3, 1) * err;
        this.pending.push({ m, know: { x: know.x + Math.cos(a) * e, y: know.y + Math.sin(a) * e, t: know.t, seen: false, conf: 0.45 }, t: this.g.time + srnd(delay[0], delay[1]), from });
      }
      this.contact = { x: know.x, y: know.y, t: know.t };
    }
    update(dt) {
      const t = this.g.time;
      for (let i = this.pending.length - 1; i >= 0; i--) {
        const p = this.pending[i];
        if (t >= p.t) {
          this.pending.splice(i, 1);
          if (p.m.a.alive) p.m.receive(p.know, p.from);
        }
      }
      this.tick -= dt;
      if (this.tick > 0) return;
      this.tick = 0.5;
      if (!this.members.length || this.members[0].friendly) return;
      const al = this.alive, n = this.members.length, lead = this.leader;
      const moral = al.length ? al.reduce((s, m) => s + m.morale, 0) / al.length : 0;
      if (!this.withdrawn && this.engaged && al.length && (n - al.length >= Math.ceil(n / 2) || lead && !lead.a.alive && moral < 0.62)) {
        this.withdrawn = true;
        const k = this.contact;
        if (!k) return;
        const shout = (lead && lead.a.alive && !lead.a.downed ? lead : null) || al.find((m) => !m.a.downed);
        if (shout) {
          shout.voiceT = 0;
          shout.say("retreat", 1);
        }
        for (const m of al) if (!m.a.downed && !m.a.mount) m.withdraw(k);
      }
    }
  };
  var Command = class {
    constructor(g) {
      this.g = g;
      this.active = 0;
    }
    requestQRF(cell, k) {
      const dd = D(this.g);
      if (this.active >= dd.qrf || cell.qrfAsked || this.g.time - (this.lastT ?? -999) < dd.qrfGap) return;
      cell.qrfAsked = true;
      const cands = [];
      for (const name in this.g.squads) {
        const c = this.g.squads[name];
        if (c === cell || c.engaged || c.qrfFor || c.withdrawn) continue;
        const al = c.alive.filter((m) => !m.a.mount && !m.a.downed && m.role !== "gunner");
        if (al.length < 2) continue;
        const cx = al.reduce((s, m) => s + m.home.x, 0) / al.length, cy = al.reduce((s, m) => s + m.home.y, 0) / al.length, d = dist(cx, cy, k.x, k.y);
        if (d < 85 && d > 15) cands.push({ c, d, al });
      }
      cands.sort((p, q) => p.d - q.d);
      const pick = cands[0];
      if (!pick) return;
      this.active++;
      this.lastT = this.g.time;
      pick.c.qrfFor = cell;
      const lead = pick.al[0], gather = dd.qrfGap ? srnd(8, 14) : 0;
      this.g.later(0.9, () => {
        if (lead.a.alive) lead.g.audio?.speak("qaliri", "radio", lead.a.x, lead.a.y, lead.a.id % 8);
      });
      pick.al.forEach((m, i) => this.g.later(gather + 1.5 + i * srnd(0.4, 0.9), () => m.a.alive && m.reinforce(k, i)));
    }
  };
  function treatPlan(H, inv) {
    const meds = inv ? inv.meds() : {}, has = (m) => meds[m] && meds[m].n > 0, item = (m) => meds[m].items[0];
    const order = [];
    for (const b of H.bleeds.slice().sort((p, q) => q.rate - p.rate)) {
      const limb = /arm|leg/.test(b.part);
      if (b.heavy) {
        if (limb && has("tourniquet")) order.push(["tourniquet", b.part]);
        else if (has("hemostatic")) order.push(["hemostatic", b.part]);
        else if (has("bandage")) order.push(["bandage", b.part]);
      } else {
        if (has("bandage")) order.push(["bandage", b.part]);
        else if (has("ifak")) order.push(["ifak", b.part]);
        else if (has("hemostatic")) order.push(["hemostatic", b.part]);
      }
    }
    if (H.blood < 3900 && has("plasma")) order.push(["plasma", "thorax"]);
    for (const p of ["legL", "legR", "armL", "armR"]) if (H.destroyed(p) && has("surgical")) order.push(["surgical", p]);
    for (const p of H.frac) if (has("splint")) order.push(["splint", p]);
    if (H.pain > 0.5 && H.painkT <= 0 && has("painkiller")) order.push(["painkiller", "head"]);
    for (const [m, part2] of order) if (H.canTreat(m, part2).ok) return { med: m, part: part2, item: item(m) };
    return null;
  }
  var AI = class {
    constructor(game2, actor, sp, squad) {
      this.g = game2;
      this.a = actor;
      this.sp = sp;
      this.squad = squad;
      squad.members.push(this);
      this.role = sp.role || (sp.wpn === "pkm" ? "gunner" : sp.wpn === "svd" ? "dm" : "rifle");
      if (this.role === "leader") squad.leader = this;
      this.state = sp.st === "patrol" ? "patrol" : "idle";
      this.prevCalm = this.state;
      this.home = { x: actor.x, y: actor.y, dir: sp.dir };
      this.route = sp.route;
      this.ri = 1;
      this.det = 0;
      this.dets = /* @__PURE__ */ new Map();
      this.tgt = null;
      this.know = null;
      this.stim = null;
      this.path = null;
      this.pi = 0;
      this.waitT = srnd(0, 2);
      this.lookAng = sp.dir;
      this.lookT = srnd(1, 4);
      this.skill = this.role === "dm" ? srnd(1.15, 1.35) : this.role === "leader" ? srnd(0.95, 1.1) : srnd(0.6, 0.95);
      this.aimErr = 0.3;
      this.burst = 0;
      this.burstCD = 0;
      this.reactT = 0;
      this.morale = this.role === "leader" ? 1.2 : srnd(0.85, 1.05);
      this.stateT = 0;
      this.thinkT = srnd(0, 0.15);
      this.mg = !!sp.mg;
      this.voiceT = srnd(0, 2);
      this.visible = false;
      this.lastSeen = -99;
      this.stuckT = 0;
      this.cRole = "hold";
      this.coverLow = false;
      this.peek = 0;
      this.fled = false;
      this.nightEyes = 1;
      this.goMount = null;
      this.posBursts = 0;
      this.posLimit = S.int(1, 3);
      this.blindT = 0;
      this.actT = srnd(2, 12);
      this.defend = null;
      this.assist = null;
      actor.ai = this;
      actor.aim = sp.dir;
      actor.crouch = !!sp.crouch;
      actor.onHit = (res, shooter) => this.onHit(res, shooter);
      actor.onNearMiss = (b, d) => this.onNearMiss(b, d);
    }
    get P() {
      return this.tgt || this.g.player.a;
    }
    enemies() {
      const a = this.a, X = this.g.index;
      return X ? X.foes[a.team] : this.g.actors.filter((o) => o.alive && isEnemy(a, o));
    }
    set(st) {
      if (this.state === st) return;
      if (CALM[this.state] && !CALM[st]) {
        this.prevCalm = this.prevCalm || "idle";
        this.stopActivity();
      }
      this.state = st;
      this.stateT = 0;
      this.path = null;
    }
    stopActivity() {
      const A = this.a.act;
      if (A && (A.type === "smoke" || A.type === "chat" || A.type === "radio")) this.a.act = null;
    }
    // voz (qaliri): cada miliciano tiene su timbre; los gritos se oyen lejos y delatan su posición
    say(kind, p = 1) {
      if (this.voiceT > 0 || S.next() > p || !this.a.alive) return 0;
      const d = this.g.audio?.speak("qaliri", kind, this.a.x, this.a.y, this.a.id % 8) || 1.2;
      this.voiceT = d + srnd(1.2, 3.2);
      const L = { s: 26, n: 10, w: 2.5, p: 14, r: 8 }[{ rpg_out: "s", spot: "s", alarm: "s", underfire: "s", attack: "s", reload: "s", grenade_out: "s", grenade_in: "s", man_down: "s", retreat: "s", flee: "s", flank: "s", cover: "s", mount: "s", rescue: "s", command: "s", ambush_go: "s", taunt: "s", ambush_wait: "w", pain: "p", downed: "p", radio: "r" }[kind] || "n"];
      this.g.noise(this.a.x, this.a.y, L, "voice", this.a);
      return d;
    }
    // atención del observador según lo que esté haciendo
    attention() {
      const st = this.state, A = this.a.act;
      if (A && (A.type === "smoke" || A.type === "chat")) return 0.4;
      if (A && (A.type === "bandage" || A.type === "aid")) return 0.5;
      return st === "idle" ? 0.7 : st === "patrol" ? 0.85 : st === "suspicious" || st === "investigate" ? 1.3 : st === "combat" || st === "reposition" ? 2.4 : 1.6;
    }
    // ------------------------------------------------ percepción de todos los enemigos
    perceive(dt) {
      const a = this.a, g = this.g, W = g.world;
      this.visible = false;
      let best = null, bestD = 1e9, glimpse = null, maxDet = 0;
      const att = this.attention(), ez = a.mount ? a.mount.z + 0.35 : a.eyeZ, night = g.night;
      for (const T3 of this.enemies()) {
        if (!T3.alive) continue;
        let det = this.dets.get(T3) || 0;
        const d = dist(a.x, a.y, T3.x, T3.y), lit = clamp(litOf(g, T3) * (night ? this.nightEyes : 1), 0, 1.3);
        const maxR = night ? 12 + 70 * clamp(lit - 0.15, 0, 1) : 120;
        let seenNow = false;
        if (d <= maxR) {
          const off = Math.abs(angDiff(Math.atan2(T3.y - a.y, T3.x - a.x), a.aim));
          const moving = T3.speed > 0.5, fov = d < 1.8 ? 1 : off < 0.6 ? 1 : off < 1.15 ? 0.45 : off < 1.75 ? moving ? 0.15 : 0.03 : 0;
          if (fov > 0) {
            const head = W.los(a.x, a.y, ez, T3.lx, T3.ly, T3.height - 0.12), torso = Math.abs(T3.lean || 0) > 0.4 ? false : W.los(a.x, a.y, ez, T3.x, T3.y, T3.torsoZ);
            if (head || torso) {
              seenNow = true;
              const expo = head && torso ? 1 : 0.45;
              const motion = T3.speed > 3 ? 1.8 : moving ? 1 : 0.38, stance = T3.downed ? 0.4 : T3.crouch ? 0.6 : 1;
              const fire = g.time - T3.lastShot < 1 ? 4 : 1, conceal = W.solidAt(W.idx(T3.x, T3.y), 0.6) === 13 ? 0.45 : 1;
              const rate = 3.3 / (1 + (d / 18) ** 2) * fov * expo * lit * motion * stance * conceal * att * fire;
              det = Math.min(1.35, det + rate * dt);
              const dm = this.friendly && g.mark && g.mark.actor === T3 ? d * 0.25 : d;
              if (det >= 1 && dm < bestD) {
                best = T3;
                bestD = dm;
              } else if (det > 0.3 && det > maxDet) {
                glimpse = T3;
                maxDet = det;
              }
            }
          }
        }
        if (!seenNow) det = Math.max(0, det - dt * (this.state === "combat" ? 0.08 : 0.25));
        if (det > 0) this.dets.set(T3, det);
        else this.dets.delete(T3);
      }
      for (const T3 of this.dets.keys()) if (!T3.alive) this.dets.delete(T3);
      this.det = best ? 1 : maxDet;
      if (best) {
        this.visible = true;
        this.tgt = best;
        this.spot(best);
        return;
      }
      if (this.tgt && !this.tgt.alive) this.tgt = null;
      if (glimpse && CALM[this.state] && this.state !== "investigate") {
        const e = srnd(0.5, 2.5), an = srnd(0, 6.283);
        this.stim = { x: glimpse.x + Math.cos(an) * e, y: glimpse.y + Math.sin(an) * e, t: g.time, type: "glimpse" };
        this.set("suspicious");
        this.say("suspicious", 0.6);
      }
    }
    spot(T3) {
      const first = !this.know || !this.know.seen || this.g.time - this.know.t > 6, gap = this.g.time - (this.lastSeen ?? -99);
      const rk = this.friendly ? 1 : D(this.g).react, dT = dist(this.a.x, this.a.y, T3.x, T3.y);
      this.know = { x: T3.x, y: T3.y, vx: T3.vx, vy: T3.vy, t: this.g.time, seen: true, conf: 1, who: T3 };
      this.lastSeen = this.g.time;
      if (gap > 1.2 && (this.state === "combat" || this.state === "reposition")) this.reactT = Math.max(this.reactT, srnd(0.35, 0.75) * rk + dT / 120);
      if (this.state !== "combat" && this.state !== "reposition" && this.state !== "flee" && this.state !== "wounded" && this.state !== "assist" && this.state !== "withdraw") {
        this.reactT = ((CALM[this.state] ? 1.2 : 0.5) * (1.5 - this.skill * 0.5) + srnd(0, 0.45)) * rk + dT / 90;
        if (!this.friendly && !this.squad.engaged && CALM[this.state] && (T3.speed ?? 0) < 2.2) this.reactT += (T3.crouch ? 0.8 : 0.5) * (T3.litT > 0 ? 0.6 : 1);
        this.enterCombat();
        if (!(this.squad.ambush && !this.squad.engaged)) this.say("spot", 0.9);
        else this.say("ambush_wait", 0.5);
      }
      if (first) {
        this.squad.share(this, this.know);
        this.callQRF();
      }
    }
    callQRF() {
      const sq = this.squad, lead = sq.leader && sq.leader.a.alive ? sq.leader : this;
      if (sq.engaged || this.state === "combat") {
        this.g.later(srnd(1.5, 3.5), () => {
          if (lead.a.alive && this.g.command) {
            lead.a.startAct?.("radio", 2.2);
            lead.voiceT = 0;
            lead.say("radio", 1);
            this.g.command.requestQRF(sq, this.know || sq.contact);
          }
        });
      }
    }
    enterCombat() {
      if (this.state === "wounded") return;
      this.set("combat");
      const sq = this.squad;
      this.cRole = this.role === "gunner" || this.a.mount ? "base" : this.role === "dm" ? "dm" : this.role === "leader" ? "lead" : sq.roleN++ % 3 === 1 ? "flank" : "hold";
      this.burstCD = 0.2;
      this.repoT = srnd(2, 5);
      this.posBursts = 0;
    }
    receive(know, from) {
      if (!this.a.alive || this.a.downed) return;
      if (!this.know || this.know.t < know.t - 0.5 || !this.know.seen) this.know = know;
      if (CALM[this.state]) {
        this.set("alert");
        this.alertGoal = know;
        this.prepareAmbush();
      }
    }
    // célula alertada sin contacto: si está dentro de edificios, prepara una emboscada (fuego retenido)
    prepareAmbush() {
      const sq = this.squad;
      if (sq.engaged || sq.ambush) return;
      const al = sq.alive;
      if (al.filter((m) => m.a.indoor).length >= Math.max(1, al.length / 2)) {
        sq.ambush = true;
        sq.ambushT = this.g.time;
      }
    }
    hear(x, y, r, type, src, b) {
      const a = this.a, g = this.g;
      if (!a.alive || a.downed) return;
      const d = dist(a.x, a.y, x, y);
      if (d > r) return;
      const tr = g.world.transmission(x, y, a.x, a.y).tr, eff = r * (0.22 + 0.78 * Math.sqrt(tr));
      if (d > eff) return;
      const foe = isEnemy(a, src), muffled = tr < 0.5;
      if (type === "shot") {
        const err = d * (muffled ? 0.3 : 0.14), an = srnd(0, 6.283), e = srnd(0, err);
        const k = { x: x + Math.cos(an) * e, y: y + Math.sin(an) * e, t: g.time, seen: false, conf: 0.4 };
        if (!foe) {
          if (CALM[this.state] && src !== a) {
            this.set("alert");
            this.alertGoal = { x: src ? src.x : x, y: src ? src.y : y };
            this.prepareAmbush();
          }
          return;
        }
        if (!this.know || !this.know.seen && this.know.t < g.time - 1.5 || g.time - this.know.t > 8) this.know = k;
        if (CALM[this.state] || this.state === "alert") {
          if (d > D(g).hear && this.state !== "alert") {
            this.set("alert");
            this.defend = k;
            this.alertGoal = null;
            this.alertT = srnd(40, 70);
          } else if (CALM[this.state]) {
            this.set("alert");
            this.alertGoal = k;
            this.defend = null;
            this.say("alarm", 0.6);
          }
          this.prepareAmbush();
        }
      } else if (type === "impact" && foe && d < 5) {
        let k;
        if (b) {
          const back = srnd(8, 40), e = back * 0.35, an = srnd(0, 6.283);
          k = { x: x - b.dx * back + Math.cos(an) * e, y: y - b.dy * back + Math.sin(an) * e, t: g.time, seen: false, conf: 0.3 };
        } else k = { x, y, t: g.time, seen: false, conf: 0.2 };
        if (!this.know || !this.know.seen || g.time - this.know.t > 4) this.know = k;
        a.supp = Math.min(1, a.supp + 0.15);
        if (this.state !== "combat" && this.state !== "assist" && this.state !== "withdraw") {
          this.enterCombat();
          this.say("spot", 0.7);
          this.squad.engaged = true;
        }
      } else if (type === "voice" && src && src !== a && CALM[this.state]) {
        if (!foe) {
          this.set("alert");
          this.alertGoal = { x: src.x, y: src.y };
        } else {
          this.stim = { x, y, t: g.time, type };
          this.set("suspicious");
        }
      } else if ((type === "step" || type === "door" || type === "glass" || type === "impact") && CALM[this.state] && (foe || !src)) {
        const e = muffled ? srnd(1, 4) : srnd(0, 1.5), an = srnd(0, 6.283);
        this.stim = { x: x + Math.cos(an) * e, y: y + Math.sin(an) * e, t: g.time, type };
        if (this.state !== "investigate") this.set("suspicious");
      }
    }
    onNearMiss(b, d) {
      if (!isEnemy(this.a, b.owner)) return;
      const S2 = b.owner, a = this.a;
      const truth = dist(a.x, a.y, S2.x, S2.y), guess = truth * srnd(0.6, 1.4), e = guess * 0.25, an = srnd(0, 6.283);
      if (!this.know || !this.know.seen || this.g.time - this.know.t > 3) this.know = { x: a.x - b.dx * guess + Math.cos(an) * e, y: a.y - b.dy * guess + Math.sin(an) * e, t: this.g.time, seen: false, conf: 0.4 };
      this.squad.engaged = true;
      if (this.state !== "combat" && this.state !== "reposition" && this.state !== "wounded" && this.state !== "flee" && this.state !== "assist" && this.state !== "withdraw") {
        this.enterCombat();
        this.say("alert", 0.6);
      }
      if (d < 2 && !this.coverLow && !a.mount) this.repoT = Math.min(this.repoT || 9, 0.6);
      this.morale -= 0.025;
    }
    onHit(res, shooter) {
      if (!this.a.alive) return;
      this.morale -= res.pen ? 0.3 : 0.12;
      this.voiceT = Math.min(this.voiceT, 0);
      this.say(res.pen ? "pain" : "underfire", 0.85);
      this.squad.engaged = true;
      if (shooter && isEnemy(this.a, shooter) && (!this.know || !this.know.seen)) {
        const d = dist(this.a.x, this.a.y, shooter.x, shooter.y), e = Math.max(1.5, d * 0.18), an = srnd(0, 6.283);
        this.know = { x: shooter.x + Math.cos(an) * e, y: shooter.y + Math.sin(an) * e, t: this.g.time, seen: false, conf: 0.6 };
      }
      if (this.state === "assist") this.endAssist();
      if (this.state !== "wounded" && this.state !== "flee" && this.state !== "withdraw") {
        if (this.state !== "combat") this.enterCombat();
        this.repoT = Math.min(this.repoT || 9, 0.8);
      }
      this.aimErr += 0.15;
    }
    // granada viva cerca: buscar cobertura lejos de ella
    grenadeAlert(o) {
      const a = this.a;
      if (!a.alive || a.downed || a.mount || a.busy) return;
      const c = this.findCover({ x: o.x, y: o.y }, "flee", 9);
      if (!c) return;
      this.evadeT = this.g.time + 3.5;
      this.goto(c.x, c.y);
      if (!this.friendly) {
        this.state = "reposition";
        this.stateT = 0;
        this.voiceT = 0;
        this.say("grenade_in", 1);
      } else this.callout("\xA1Granada!", "grenade_in");
    }
    // ¿lanzar una granada de mano al punto conocido? (enemigo a cubierto a 7–25 m, sin aliados cerca del punto)
    wantGrenade(k, since) {
      const a = this.a, g = this.g;
      if (!k || a.grenadeCount <= 0 || a.busy || a.mount || a.downed || g.time - (this.grenT || -99) < 18) return false;
      const d = dist(a.x, a.y, k.x, k.y);
      if (d < 7 || d > 25 || since < 1.5 || this.visible) return false;
      if (!g.world.los(a.x, a.y, 2, k.x, k.y, 1.1)) return false;
      for (const o of g.actors) if (o.alive && !isEnemy(a, o) && dist(o.x, o.y, k.x, k.y) < 7) return false;
      const e = 1.2, an = srnd(0, 6.283);
      if (a.throwGrenade(k.x + Math.cos(an) * e, k.y + Math.sin(an) * e)) {
        this.grenT = g.time;
        return true;
      }
      return false;
    }
    // ------------------------------------------------ órdenes de célula
    withdraw(k) {
      const c = this.findCover(k, "flee", 30);
      this.set("withdraw");
      this.burst = 0;
      if (c) this.goto(c.x, c.y);
      this.morale = Math.max(this.morale, 0.5);
    }
    reinforce(k, i) {
      if (!this.a.alive || this.a.downed || this.state === "combat" || this.state === "wounded") return;
      const hx2 = this.home.x, hy = this.home.y, d = dist(hx2, hy, k.x, k.y), f = clamp((d - srnd(20, 30)) / d, 0, 1);
      const px = hx2 + (k.x - hx2) * f + srnd(-4, 4), py = hy + (k.y - hy) * f + srnd(-4, 4);
      const c = this.findCover(k, "hold", 8, [px, py]);
      this.set("reinforce");
      this.alertGoal = k;
      if (c) this.goto(c.x, c.y);
      else this.goto(px, py);
    }
    // ------------------------------------------------ decisión
    update(dt) {
      const a = this.a, g = this.g;
      if (!a.alive) return;
      a.health.update(dt, a.sprint && a.speed > 2 ? 1.25 : a.speed < 0.3 || a.crouch || a.downed ? 0.85 : 1);
      if (a.health.dead) {
        a.die(a.lastHitFrom ? Math.atan2(a.y - a.lastHitFrom[1], a.x - a.lastHitFrom[0]) : a.aim, null);
        return;
      }
      if (!a.downed && (a.health.blood < 3500 || a.health.legFactor() < 0.66 || a.health.p.thorax < 22)) {
        a.downed = true;
        a.crouch = true;
        if (a.mount) a.mount.dismount();
        if (this.state === "assist") this.endAssist();
        this.set("wounded");
        this.voiceT = 0;
        this.say("downed", 1);
        this.squad.share(this, this.know || { x: a.x, y: a.y, t: g.time });
      }
      if (this.chatWith && a.act && a.act.type === "chat" && !this.friendly) {
        this.chatT = (this.chatT ?? srnd(0.5, 3)) - dt;
        if (this.chatT <= 0) {
          const d = this.say("chat", 1) || 2;
          this.chatT = d + srnd(2.5, 7);
          const m = this.chatWith;
          if (m && m.a.alive) m.chatT = Math.max(m.chatT ?? 0, d + srnd(0.25, 0.9));
        }
      }
      this.stateT += dt;
      this.voiceT -= dt;
      this.reactT -= dt;
      this.burstCD -= dt;
      this.blindT -= dt;
      a.supp = Math.max(0, a.supp - dt * (this.friendly ? 0.2 : 0.11) / D(g).supp);
      this.morale = Math.min(1.2, this.morale + dt * 8e-3);
      this.thinkT -= dt;
      if (this.thinkT <= 0) {
        this.thinkT = 0.12;
        this.perceive(0.12);
        if (!this.dragged) this.think();
      }
      if (this.dragged) {
        a.updateGun(dt);
        return;
      }
      this.act(dt);
      a.updateGun(dt);
    }
    // actividades de guardia: fumar, charlar con un compañero, hablar por radio (el jefe)
    idleActivity() {
      const a = this.a;
      this.actT -= 0.12;
      if (this.actT > 0 || a.mount) return;
      if (a.act) {
        if (a.act.type === "smoke" || a.act.type === "chat" || a.act.type === "radio") {
          a.act = null;
          this.actT = srnd(6, 20);
        }
        return;
      }
      const g = this.g, r = S.next();
      if (this.role === "leader" && r < 0.25) {
        a.startAct("radio", srnd(3, 6));
        this.actT = srnd(4, 7);
        if (S.next() < 0.7) this.g.later(srnd(0.3, 1), () => this.a.alive && this.say("radio_idle", 1));
        return;
      }
      const mate = this.squad.members.find((m) => m !== this && m.a.alive && m.state === "idle" && !m.a.mount && dist(m.a.x, m.a.y, a.x, a.y) < 3.6);
      if (mate && r < 0.6) {
        a.startAct("chat", 99, { loop: false, cycle: 2.4 });
        this.chatWith = mate;
        this.actT = srnd(12, 30);
        if (!mate.a.act) {
          mate.a.startAct("chat", 99, { cycle: 2.9 });
          mate.chatWith = this;
          mate.actT = this.actT;
        }
        if (S.next() < 0.5) this.say("callout", 0.3);
        return;
      }
      if (r < 0.75) {
        a.startAct("smoke", 99, { cycle: srnd(4.5, 7) });
        this.actT = srnd(18, 45);
        return;
      }
      this.actT = srnd(5, 15);
    }
    think() {
      const a = this.a, g = this.g, t = g.time;
      if (!a.downed && this.state !== "combat" && S.next() < 0.15) for (const o of g.actors) {
        if (o.alive || o.team !== a.team || o._reported || dist(o.x, o.y, a.x, a.y) > 6) continue;
        if (!g.world.los(a.x, a.y, a.eyeZ, o.x, o.y, 0.4)) continue;
        o._reported = true;
        this.voiceT = 0;
        this.say("found_body", 1);
        if (CALM[this.state]) {
          this.set("alert");
          this.alertGoal = { x: o.x, y: o.y, t };
        }
        break;
      }
      if (this.morale < 0.2 && !this.fled && !this.mg && this.state !== "wounded" && this.state !== "withdraw" && this.know && this.role !== "leader") {
        this.fled = true;
        if (a.mount) a.mount.dismount();
        this.set("flee");
        this.voiceT = 0;
        this.say("flee", 1);
        const c = this.findCover(this.know, "flee");
        if (c) this.goto(c.x, c.y);
      }
      if (this.goMount && !a.mount) {
        const M = this.goMount, [sx, sy] = M.seatRest;
        if (!M.free()) this.goMount = null;
        else if (dist(a.x, a.y, sx, sy) < 0.7) {
          if (M.mount(a)) {
            this.say("mount", 0.5);
            this.state = "combat";
          }
          this.goMount = null;
        } else if (!this.path) this.goto(sx, sy);
      }
      switch (this.state) {
        case "idle":
          this.lookT -= 0.12;
          if (this.lookT <= 0) {
            this.lookT = srnd(2.5, 6);
            this.lookAng = this.home.dir + srnd(-1.2, 1.2);
          }
          if (!a.mount && dist(a.x, a.y, this.home.x, this.home.y) > 1 && !this.path) this.goto(this.home.x, this.home.y);
          this.idleActivity();
          break;
        case "patrol":
          if (!this.route) {
            this.set("idle");
            break;
          }
          if (this.sp.pl > 0) {
            const L = this.squad.members.find((m) => m.sp.pl === 0 && m.a.alive && !m.a.downed && m.state === "patrol");
            if (L) {
              const bx = L.a.x - Math.cos(L.a.aim) * 1.5 * this.sp.pl, by = L.a.y - Math.sin(L.a.aim) * 1.5 * this.sp.pl;
              if (dist(a.x, a.y, bx, by) > 1.4 && (!this.path || (this.repathT || 0) <= this.g.time)) {
                this.goto(bx, by);
                this.repathT = this.g.time + 0.8;
              } else if (dist(a.x, a.y, bx, by) <= 1.4) this.path = null;
              this.lookAng = L.a.aim + (this.sp.pl % 2 ? 0.9 : -0.9);
              this.ri = L.ri;
              break;
            }
          }
          if (!this.path && this.waitT <= 0) {
            const p = this.route[this.ri];
            if (dist(a.x, a.y, p[0], p[1]) < 0.7) {
              this.ri = (this.ri + 1) % this.route.length;
              this.waitT = this.sp.pl === 0 ? S.next() < 0.12 ? srnd(2, 5) : 0 : srnd(1.5, 4);
              this.lookAng = a.aim + srnd(-1, 1);
            } else this.goto(p[0], p[1]);
          }
          this.waitT -= 0.12;
          break;
        case "suspicious":
          if (this.stateT > srnd(2.2, 3.5)) {
            if (!a.mount && (this.det > 0.45 || this.stim && this.stim.type !== "step")) {
              this.set("investigate");
              if (this.stim) this.goto(this.stim.x, this.stim.y);
              const mate = this.squad.members.find((m) => m !== this && m.a.alive && CALM[m.state] && !m.a.mount && dist(m.a.x, m.a.y, a.x, a.y) < 10);
              if (mate) {
                mate.set("alert");
                mate.alertGoal = this.stim;
                mate.alertT = 20;
              }
            } else this.set(this.prevCalm || "idle");
          }
          break;
        case "investigate":
          if (!this.path && this.stateT > 1) {
            if (this.stateT > 7) {
              this.set("alert");
              this.alertT = srnd(18, 30);
            } else if (this.stim && this.stateT < 1.5) this.goto(this.stim.x, this.stim.y);
          }
          break;
        case "alert":
          if (!a.mount && this.stateT < 1 && !this.path) {
            if (this.defend) {
              const c = this.findCover(this.defend, "hold", 7, [this.home.x, this.home.y]);
              if (c) this.goto(c.x, c.y);
            } else if (this.alertGoal) {
              const c = this.findCover(this.alertGoal, "hold", 10);
              if (c) this.goto(c.x, c.y);
              else this.goto(this.alertGoal.x, this.alertGoal.y);
            }
          }
          if (this.stateT > (this.alertT || 35)) {
            this.set(this.route ? "patrol" : "idle");
            this.alertGoal = null;
            this.defend = null;
          }
          break;
        case "reinforce":
          if (!this.path && this.stateT > 1) {
            this.set("alert");
            this.alertT = srnd(40, 70);
            this.defend = null;
          }
          break;
        case "withdraw":
          if (!this.path && this.stateT > 1) {
            this.set("alert");
            this.defend = this.know;
            this.alertGoal = null;
            this.alertT = 90;
            this.morale = Math.min(1, this.morale + 0.25);
          }
          break;
        case "combat":
          this.thinkCombat();
          break;
        case "reposition":
          if (!this.path) {
            this.set("combat");
            this.repoT = srnd(3, 6);
            this.posBursts = 0;
          }
          break;
        case "search":
          if (!this.path && this.stateT > 1.2) {
            if (this.stateT > 12) {
              this.set("alert");
              this.alertT = srnd(25, 40);
            } else {
              this.lookAng = a.aim + srnd(-1.6, 1.6);
            }
          }
          break;
        case "flee":
          if (!this.path && this.stateT > 1) {
            this.set("combat");
            this.cRole = "hold";
            this.repoT = 99;
          }
          break;
        case "assist":
          this.thinkAssist();
          break;
        case "wounded":
          if (!this.path && this.stateT < 0.5 && this.know) {
            const c = this.findCover(this.know, "hold", 4);
            if (c) this.goto(c.x, c.y);
          }
          if (!this.visible && !this.path && a.health.bleedRate() > 2 && g.time - this.lastSeen > 2 && !a.busy && !this.dragged) a.startBandage();
          if (this.stateT > 5 && S.next() < 0.02) this.say(S.next() < 0.6 ? "downed" : "pain", 0.5);
          break;
      }
    }
    thinkCombat() {
      const a = this.a, g = this.g, t = g.time, k = this.know;
      if (!k) {
        this.set("alert");
        return;
      }
      this.repoT = (this.repoT ?? 5) - 0.12;
      const since = t - (this.visible ? t : this.lastSeen);
      if (a.mount) {
        const M = a.mount;
        if (!M.covers(k.x, k.y) && (dist(a.x, a.y, k.x, k.y) < 18 || since > 6) && this.repoT < 0) {
          M.dismount();
          this.mg = false;
          const c = this.findCover(k, "hold", 8);
          if (c) {
            this.goto(c.x, c.y);
            this.state = "reposition";
          }
          this.repoT = 6;
        }
        return;
      }
      if (a.busy) return;
      if (this.squad.ambush && !this.squad.engaged) return;
      if (a.health.bleedRate() > 3 && !this.visible && since > 2 && a.bandages > 0 && !this.path) {
        a.startBandage();
        return;
      }
      if (this.role === "rpg" && !this.rpgShot && t - (this.rpgT || -99) > 12 && since < 5) {
        const ri = a.guns.findIndex((q) => q.w.rocket), d = dist(a.x, a.y, k.x, k.y);
        if (ri >= 0 && a.guns[ri].mag + a.guns[ri].chamber + a.guns[ri].mags.length > 0 && d > 15 && d < 180 && !g.actors.some((o) => o.alive && o.team === a.team && o !== a && dist(o.x, o.y, k.x, k.y) < 10) && g.world.los(a.x, a.y, 1.5, k.x, k.y, 1)) {
          this.rpgShot = { x: k.x, y: k.y, gi: ri, t0: t };
          this.rpgT = t;
          this.voiceT = 0;
          this.say("rpg_out", 1);
          return;
        }
      }
      if (!this.visible && since > 1.5 && this.cRole !== "base" && S.next() < 0.35) {
        const cas = this.squad.members.find((m) => m !== this && m.a.alive && m.a.downed && !m.rescuer && dist(m.a.x, m.a.y, a.x, a.y) < 15);
        if (cas) {
          cas.rescuer = this;
          this.assist = { cas, phase: "go" };
          this.set("assist");
          this.goto(cas.a.x, cas.a.y);
          this.say("rescue", 0.8);
          return;
        }
      }
      if (!this.goMount && g.emplacements && this.repoT < 2 && S.next() < 0.25 && this.cRole !== "dm") {
        for (const M of g.emplacements) {
          if (!M.free() || M.claimT > t) continue;
          const [sx, sy] = M.seatRest;
          const d = dist(a.x, a.y, sx, sy);
          if (d < 14 && M.covers(k.x, k.y) && dist(M.x, M.y, k.x, k.y) > 8) {
            this.goMount = M;
            M.claimT = t + 8;
            this.goto(sx, sy);
            this.state = "reposition";
            this.stateT = 0;
            this.say("callout", 0.6);
            return;
          }
        }
      }
      if (this.mg) {
        const ang = Math.atan2(k.y - a.y, k.x - a.x);
        const inArc = !this.sp.arc || ang > this.sp.arc[0] && ang < this.sp.arc[1];
        if (!inArc && this.repoT < 0 && !this.path) {
          const c = this.findCover(k, "hold", 8);
          if (c) {
            this.goto(c.x, c.y);
            this.state = "reposition";
          }
          this.repoT = 8;
        }
        return;
      }
      const dK = dist(a.x, a.y, k.x, k.y);
      if (this.cRole === "dm") {
        if ((dK < 16 || this.posBursts >= 3) && !this.path && this.repoT < 0) {
          const c = this.findCover(k, "flee", 18);
          if (c) {
            this.goto(c.x, c.y);
            this.state = "reposition";
            this.stateT = 0;
          }
          this.repoT = 6;
          this.posBursts = 0;
        }
        return;
      }
      if (S.next() < 0.06 && this.wantGrenade(k, since)) {
        this.voiceT = 0;
        this.say("grenade_out", 1);
        return;
      }
      if (a.supp > 0.55 && this.coverLow && this.blindT <= -1 && S.next() < 0.35) this.blindT = srnd(1.2, 2.6);
      if (a.supp > 0.65 && !this.coverLow && !this.path && t - (this.suppMoveT || -9) > 4) {
        this.suppMoveT = t;
        const c = this.findCover(k, "hold", 7);
        if (c && dist(c.x, c.y, a.x, a.y) > 1.5) {
          this.goto(c.x, c.y);
          this.state = "reposition";
          this.stateT = 0;
          this.say("cover", 0.4);
          return;
        }
      }
      {
        const sq = this.squad;
        if (!sq.stillK || dist(sq.stillK.x, sq.stillK.y, k.x, k.y) > 4) sq.stillK = { x: k.x, y: k.y, t };
        if (t - sq.stillK.t > 9 && t - (sq.flankT || -99) > 18 && a.supp < 0.4 && !this.path && this.cRole !== "dm" && this.cRole !== "base" && !a.mount && !this.mg && sq.alive.length >= 2 && dK > 7) {
          const c = this.findCover(k, "flank", 28);
          if (c && dist(c.x, c.y, a.x, a.y) > 6) {
            sq.flankT = t;
            this.cRole = "flank";
            this.goto(c.x, c.y);
            this.state = "reposition";
            this.stateT = 0;
            this.say("flank", 0.8);
            return;
          }
        }
      }
      if (this.posBursts >= this.posLimit && !this.path && this.repoT < 1.5) {
        const c = this.findCover(k, this.cRole === "flank" ? "flank" : "hold", 10);
        if (c && dist(c.x, c.y, a.x, a.y) > 2.5) {
          this.goto(c.x, c.y);
          this.state = "reposition";
          this.stateT = 0;
          this.say("move", 0.3);
        }
        this.posBursts = 0;
        this.posLimit = S.int(1, 3);
        this.repoT = srnd(2.5, 5);
      }
      if (this.repoT <= 0 && !this.path) {
        const mode = this.cRole === "flank" && since > 2.5 ? "flank" : "hold";
        const c = this.findCover(k, mode, this.cRole === "flank" ? 16 : 12);
        if (c) {
          this.goto(c.x, c.y);
          this.state = "reposition";
          this.stateT = 0;
          this.say("cover", 0.3);
        }
        this.repoT = srnd(3.5, 6.5) * (this.coverLow ? 1.2 : 0.8);
      }
      if (!this.visible && since > 15 + srnd(0, 8)) {
        if (this.cRole === "flank" || this.cRole === "lead") {
          this.set("search");
          this.goto(k.x, k.y);
          this.say(S.next() < 0.5 ? "flank" : "search", 0.4);
        } else {
          this.set("alert");
          this.alertGoal = null;
          this.defend = k;
          this.alertT = srnd(30, 50);
        }
      }
      if (this.cRole === "lead" && this.voiceT <= 0 && S.next() < 0.08) this.say(S.next() < 0.5 ? "command" : "attack", 1);
    }
    // rescate de un herido: ir, arrastrarlo a cubierto, vendarlo
    thinkAssist() {
      const a = this.a, A = this.assist;
      if (!A) {
        this.set("combat");
        return;
      }
      const C3 = A.cas;
      if (!C3.a.alive || !C3.a.downed) {
        this.endAssist();
        return;
      }
      if (this.visible && dist(a.x, a.y, this.tgt.x, this.tgt.y) < 20) {
        this.endAssist();
        return;
      }
      if (A.phase === "go") {
        if (dist(a.x, a.y, C3.a.x, C3.a.y) < 1.1) {
          A.phase = "drag";
          C3.dragged = this;
          const c = this.findCover(this.know || { x: a.x + 10, y: a.y }, "hold", 7, [C3.a.x, C3.a.y]);
          if (c) this.goto(c.x, c.y);
          else A.phase = "aid";
        } else if (!this.path) this.goto(C3.a.x, C3.a.y);
      } else if (A.phase === "drag") {
        if (!this.path) {
          A.phase = "aid";
          C3.dragged = null;
          if (!a.startBandage(C3.a)) A.phase = "done";
        }
      } else if (A.phase === "aid") {
        if (!a.act) A.phase = "done";
      } else this.endAssist();
    }
    endAssist() {
      const A = this.assist;
      if (A) {
        if (A.cas.dragged === this) A.cas.dragged = null;
        if (A.cas.rescuer === this) A.cas.rescuer = null;
      }
      this.assist = null;
      if (this.a.act && this.a.act.type === "drag") this.a.act = null;
      if (this.state === "assist") {
        this.set("combat");
        this.repoT = 0.5;
      }
    }
    // turnos de tiro contra un mismo objetivo: cada tirador mantiene su turno mientras siga disparando (2 s de margen)
    takeTurn(T3) {
      const t = this.g.time, S2 = T3._shooters || (T3._shooters = /* @__PURE__ */ new Map());
      for (const [ai, tt] of S2) if (t - tt > 2 || !ai.a.alive || ai.tgt !== T3) S2.delete(ai);
      if (!S2.has(this) && S2.size >= D(this.g).shooters) return false;
      const TS = this.g._teamShooters || (this.g._teamShooters = /* @__PURE__ */ new Map());
      for (const [ai, tt] of TS) if (t - tt > 2 || !ai.a.alive) TS.delete(ai);
      if (!TS.has(this) && TS.size >= D(this.g).team) return false;
      S2.set(this, t);
      TS.set(this, t);
      return true;
    }
    // ------------------------------------------------ acción
    goto(x, y, maxExp = 14e3) {
      if (pathBudget <= 0) {
        this.path = null;
        this.thinkT = 0.05;
        return false;
      }
      pathBudget--;
      const p = this.g.world.findPath(this.a.x, this.a.y, x, y, maxExp);
      this.path = p && p.length ? p : null;
      this.pi = 0;
      this.stuckT = 0;
      return !!this.path;
    }
    // sigue el camino; devuelve la orientación del movimiento o null
    followPath(dt, sp) {
      const a = this.a, g = this.g, st = this.state;
      if (!this.path || a.mount || a.busy) {
        a.sprint = false;
        a.move(dt, 0, 0, 10, 14);
        return null;
      }
      const wp = this.path[this.pi];
      const dx = wp[0] - a.x, dy = wp[1] - a.y, d = Math.hypot(dx, dy);
      if (d < 0.32) {
        this.pi++;
        if (this.pi >= this.path.length) {
          this.path = null;
          a.move(dt, 0, 0, 10, 14);
          return null;
        }
      }
      sp *= a.health.legFactor();
      const door = g.doors.nearest(a.x + dx / (d || 1) * 0.6, a.y + dy / (d || 1) * 0.6, 0.9);
      if (door && !door.open && !door.busy) {
        g.doors.toggle(door, a, st === "combat" || st === "reposition" || door.locked && a.team === 0);
        this.waitT = door.locked ? 0.7 : 0.35;
      }
      if (this.waitT > 0 && (st === "combat" || st === "reposition" || st === "investigate" || st === "search" || st === "reinforce" || st === "assist" || this.friendly)) {
        this.waitT -= dt;
        sp = 0;
      }
      const vx = dx / (d || 1) * sp, vy = dy / (d || 1) * sp;
      a.sprint = sp > 3;
      a.move(dt, vx, vy, 10, 14);
      if (a.speed < 0.15 && sp > 0) {
        this.stuckT += dt;
        if (this.stuckT > 1.2) {
          this.stuckT = 0;
          const last2 = this.path[this.path.length - 1];
          this.goto(last2[0], last2[1]);
          if (!this.path) this.pi = 0;
        }
      } else this.stuckT = 0;
      return Math.atan2(vy, vx);
    }
    act(dt) {
      const a = this.a, g = this.g, P = this.P, k = this.know, st = this.state;
      const drag = st === "assist" && this.assist && this.assist.phase === "drag";
      const sp = drag ? 1 : st === "reposition" || st === "withdraw" ? 3.6 : st === "reinforce" ? 3 : st === "flee" ? 4.2 : st === "assist" ? 3.4 : st === "wounded" ? 0.35 : st === "patrol" || st === "idle" ? 1.2 : st === "combat" ? 1.6 : 1.8;
      if (this.rpgShot) {
        const S2 = this.rpgShot;
        a.move(dt, 0, 0, 10, 14);
        a.crouch = false;
        if (!a.alive || a.downed || g.time - S2.t0 > 14) {
          this.rpgShot = null;
          if (a.gi !== 0) a.switchGun(0);
          return;
        }
        if (a.gi !== S2.gi) {
          if (a.gun.reload < 0) a.switchGun(S2.gi);
          return;
        }
        if (this.visible && this.tgt) {
          S2.x = this.tgt.x;
          S2.y = this.tgt.y;
        }
        const ang = Math.atan2(S2.y - a.y, S2.x - a.x);
        this.aimTurn(dt, ang, true);
        if (a.gun.mag + a.gun.chamber === 0) {
          if (a.gun.reload < 0 && !a.startReload()) {
            a.switchGun(0);
            this.rpgShot = null;
          }
          return;
        }
        if (Math.abs(angDiff(ang, a.aim)) < 0.03 && g.time - S2.t0 > 1.6 && a.canFire()) {
          if (a.fire(a.w.ads * 1.5 + this.aimErr * 0.4, 1, dist(a.x, a.y, S2.x, S2.y))) {
            this.rpgShot = null;
            this.g.later(1.2, () => {
              if (a.alive && a.gun.w.rocket) {
                if (!a.startReload()) a.switchGun(0);
                this.g.later(6, () => a.alive && a.gun.w.rocket && a.gun.reload < 0 && a.switchGun(0));
              }
            });
          }
        }
        return;
      }
      let face = this.followPath(dt, sp);
      if (drag) {
        const C3 = this.assist.cas.a;
        if (face !== null) {
          const bx = a.x - Math.cos(face) * 0.85, by = a.y - Math.sin(face) * 0.85;
          C3.px = C3.x;
          C3.py = C3.y;
          C3.x += (bx - C3.x) * Math.min(1, dt * 8);
          C3.y += (by - C3.y) * Math.min(1, dt * 8);
          C3.vx = a.vx;
          C3.vy = a.vy;
          a.aim = face + Math.PI;
        }
        if (!a.act || a.act.type !== "drag") a.startAct("drag", 99, { loop: true });
        a.crouch = true;
        a.low = false;
        a.blind = false;
        a.ads = false;
        return;
      }
      if (a.act && a.act.type === "drag") a.act = null;
      const tgtVisible = this.visible && P && P.alive;
      if ((st === "combat" || st === "reposition" || st === "flee" || st === "wounded" || st === "withdraw") && k && !a.busy) {
        let tx = k.x, ty = k.y;
        if (tgtVisible) {
          const d = dist(a.x, a.y, P.x, P.y), lead = d / a.w.v0 * 0.6;
          tx = P.x + P.vx * lead;
          ty = P.y + P.vy * lead;
        }
        face = (st === "reposition" || st === "withdraw") && !tgtVisible && face !== null ? face : Math.atan2(ty - a.y, tx - a.x);
        this.aimTurn(dt, face, true);
        if (st !== "withdraw" || tgtVisible) this.fireLogic(dt, tx, ty, tgtVisible);
        face = null;
      } else if (st === "suspicious" && this.stim) face = Math.atan2(this.stim.y - a.y, this.stim.x - a.x);
      else if (st === "alert" && !this.path) {
        const gl = this.alertGoal || this.defend;
        if (gl) face = Math.atan2(gl.y - a.y, gl.x - a.x) + Math.sin(this.stateT * 0.7) * 0.5;
      } else if (st === "alert" && this.alertGoal && tgtVisible) face = Math.atan2(P.y - a.y, P.x - a.x);
      else if (!this.path && (st === "idle" || st === "patrol" || st === "search" || st === "investigate")) {
        face = a.mount ? a.mount.dir + Math.sin(this.stateT * 0.4) * 0.5 : this.chatWith && a.act && a.act.type === "chat" && this.chatWith.a.alive ? Math.atan2(this.chatWith.a.y - a.y, this.chatWith.a.x - a.x) : this.lookAng;
      }
      if (st === "alert" && tgtVisible && !a.busy) {
        this.aimTurn(dt, Math.atan2(P.y - a.y, P.x - a.x), true);
        this.fireLogic(dt, P.x, P.y, true);
        face = null;
      }
      if (face !== null && !a.busy) this.aimTurn(dt, face, false);
      a.low = !!CALM[st] && !a.mount;
      a.blind = this.blindT > 0 && this.coverLow && !a.mount && st === "combat";
      if (a.mount) a.crouch = a.mount.kind !== "dshk";
      else if (a.busy) a.crouch = true;
      else if (st === "combat" && !this.path) {
        a.crouch = this.coverLow ? !(this.burst > 0 || this.peek > 0) || a.blind || a.supp > 0.6 : a.supp > 0.5 || this.sp.crouch === 1 || this.cRole === "dm";
      } else if (st === "wounded") a.crouch = true;
      else if (st === "alert" && !this.path) a.crouch = this.coverLow || this.squad.ambush;
      else if (st !== "combat") a.crouch = !!this.sp.crouch && !this.path;
      this.peek -= dt;
      a.ads = (st === "combat" || st === "alert") && tgtVisible && !a.blind;
    }
    aimTurn(dt, face, fast) {
      const a = this.a;
      if (a.mount) {
        a.aim = a.mount.traverse(face, dt);
        return;
      }
      const turn = (fast ? 5 : 2.2) * dt;
      a.aim += clamp(angDiff(face, a.aim), -turn, turn);
    }
    // ¿hay un aliado en la línea de tiro antes del objetivo?
    allyInLine(tx, ty) {
      const a = this.a, dx = Math.cos(a.aim), dy = Math.sin(a.aim), dT = dist(a.x, a.y, tx, ty);
      for (const o of nearSeg(this.g, a.x, a.y, a.x + dx * (dT + 1), a.y + dy * (dT + 1), 0.6 + (dT + 1) * 0.02)) {
        if (o === a || !o.alive || isEnemy(a, o)) continue;
        const rx = o.x - a.x, ry = o.y - a.y, along = rx * dx + ry * dy;
        if (along < 0.3 || along > dT + 1) continue;
        if (Math.abs(rx * dy - ry * dx) < 0.55 + along * 0.02) return true;
      }
      return false;
    }
    fireLogic(dt, tx, ty, vis) {
      const a = this.a, gun = a.gun, g = this.g, mounted = !!a.mount, heavy = this.mg || mounted || this.cRole === "base", sq = this.squad;
      if (gun.reload >= 0 || a.busy) return;
      if (gun.mag === 0 && gun.chamber === 0) {
        if (a.startReload()) this.say("reload", 0.6);
        return;
      }
      const d = dist(a.x, a.y, tx, ty), since = g.time - this.lastSeen;
      const TG = this.tgt, human = TG && (TG.isPlayer || TG.human);
      let unseen = false;
      if (human) {
        if (d > FAIR_MAX) return;
        const v = TG.field, m = 1.5;
        unseen = v ? a.x < v[0] - m || a.x > v[2] + m || a.y < v[1] - m || a.y > v[3] + m : Math.abs(a.x - TG.x) > 32 || Math.abs(a.y - TG.y) > 19;
        unseen = unseen && d > 22;
      }
      if (sq.ambush && !sq.engaged) {
        const spotted = sq.alive.some((m) => m.a._vis || m.a.supp > 0.25);
        if (d > 22 && !spotted && g.time - sq.ambushT < 25) return;
      }
      const blind = a.blind;
      if (!vis && !blind) {
        if (!heavy) return;
        if (since > 5) return;
        if (!g.world.los(a.x, a.y, mounted ? a.mount.z + 0.2 : a.muzzleZ, tx, ty, 1)) return;
      }
      if (this.reactT > 0) return;
      const tAng = Math.atan2(ty - a.y, tx - a.x);
      if (Math.abs(angDiff(tAng, a.aim)) > (mounted ? 0.06 : blind ? 0.4 : 0.12)) return;
      if (this.allyInLine(tx, ty)) return;
      const semi = gun.w.modes[0] === "SEMI" && gun.w.modes.length === 1;
      if (this.burst <= 0) {
        if (this.burstCD > 0) return;
        if (a.supp > 0.4 && !blind && !mounted && S.next() < Math.min(0.9, (a.supp - 0.3) * 1.5)) {
          this.burstCD = srnd(0.8, 1.6) * (0.6 + a.supp);
          return;
        }
        if (unseen && S.next() < 0.6) {
          this.burstCD = srnd(1.2, 2.6);
          return;
        }
        const T4 = this.tgt;
        if (T4 && T4.alive && !this.takeTurn(T4)) {
          this.burstCD = srnd(0.5, 1.2);
          return;
        }
        this.aimErr = Math.max(this.aimErr, (T4 && T4 !== this._aimT ? 0.16 : 0.06) * D(g).aim);
        this._aimT = T4;
        this.burst = semi ? 1 : heavy ? S.int(mounted ? 9 : 6, mounted ? 22 : 14) : blind ? S.int(4, 9) : a.downed ? 1 : this.role === "leader" ? S.int(2, 4) : S.int(3, 7);
        this.peek = 0.8;
        this.burstCD = 0;
      }
      if (gun.cd > 0) return;
      if (a.speed > 0.5) this.aimErr = Math.max(this.aimErr, 0.1);
      this.aimErr = Math.max((0.012 / this.skill + a.supp * 0.13) * D(g).aim, this.aimErr - dt * 0.35 * this.skill);
      let spread = mounted ? a.w.hip * 1.2 + this.aimErr * 0.5 : this.cRole === "dm" ? a.w.ads * 2 + this.aimErr * 0.35 : a.w.hip * 0.5 + this.aimErr + d * 5e-4 + (a.speed > 0.5 ? 0.045 : 0);
      spread += (vis ? 0 : 0.035) + (a.downed ? 0.06 : 0) + gun.bloom * 0.7;
      {
        const far = (d / 100) ** 2 * (this.cRole === "dm" ? 0.022 : mounted ? 0.035 : 0.05) * D(g).aim, V2 = this.tgt;
        const latV = V2 && vis ? Math.abs(-V2.vx * Math.sin(tAng) + V2.vy * Math.cos(tAng)) : 0;
        spread += far + latV * 8e-3 * Math.min(1, d / 25);
      }
      if (unseen) spread += 0.025;
      if (blind) spread = 0.13 + S.next() * 0.05;
      const T3 = this.P;
      if (a.fire(spread, vis && T3 ? T3.aimZFrom(a) : 1.1, d)) {
        if (sq.ambush && !sq.engaged) {
          this.voiceT = 0;
          this.say("ambush_go", 1);
        }
        this.burst--;
        sq.engaged = true;
        sq.ambush = false;
        if (T3 && T3._shooters && T3._shooters.has(this)) {
          T3._shooters.set(this, g.time);
          g._teamShooters?.set(this, g.time);
        }
        if (this.burst <= 0) {
          this.posBursts++;
          this.burstCD = ((semi ? srnd(1.3, 2.6) : heavy ? srnd(0.25, 0.6) : srnd(0.5, 1.3)) + a.supp * 1 + (a.downed ? 2.5 : 0)) * D(g).pause;
        }
      }
    }
    // ------------------------------------------------ coberturas por línea de visión
    findCover(thr, mode = "hold", rmax = 14, around = null) {
      const a = this.a, W = this.g.world, ox = around ? around[0] : a.x, oy = around ? around[1] : a.y, flee = mode === "flee", flank = mode === "flank";
      const tx = thr.x, ty = thr.y, base = Math.atan2(a.y - ty, a.x - tx), P = this.friendly ? this.L || this.g.player.a : null;
      let best = null;
      for (let i = 0; i < 30; i++) {
        const ang = srnd(0, Math.PI * 2), r = srnd(around ? 0.5 : 2.5, rmax), x = ox + Math.cos(ang) * r, y = oy + Math.sin(ang) * r;
        const n = W.nearestNav(x, y, 3);
        if (n < 0) continue;
        const cx = (n % W.nw + 0.5) * 0.25, cy = ((n / W.nw | 0) + 0.5) * 0.25;
        const dT = dist(cx, cy, tx, ty);
        if (dT < 5) continue;
        const score = (low2, shoot) => {
          let s2 = (low2 ? 3 : 2) + (shoot ? 1.2 : 0) - dO * 0.12 - (dT > 45 ? 1.5 : 0) + (indoor ? 0.8 : 0);
          if (flank) s2 += fl;
          if (flee) s2 += dT * 0.12 - (low2 ? 1.5 : 0);
          for (let k = 0; k < crowd; k++) s2 -= 2;
          return s2;
        };
        const dO = dist(ox, oy, cx, cy), indoor = !this.friendly && W.indoor(cx, cy), fl = flank ? Math.abs(angDiff(Math.atan2(cy - ty, cx - tx), base)) / Math.PI * 4 : 0;
        let crowd = 0;
        for (const m of this.squad.members) if (m !== this && m.a.alive && dist(m.a.x, m.a.y, cx, cy) < 1.6) crowd++;
        if (P && dist(P.x, P.y, cx, cy) < 1.4) crowd++;
        if (best && Math.max(score(true, true), score(false, false)) <= best.s) continue;
        if (W.los(tx, ty, 1.5, cx, cy, 0.75)) continue;
        const low = W.los(tx, ty, 1.5, cx, cy, 1.45);
        if (best && score(low, low) <= best.s) continue;
        const s = score(low, low && W.los(cx, cy, 1.55, tx, ty, 1.3));
        if (!best || s > best.s) best = { x: cx, y: cy, s, low };
      }
      if (best) this.coverLow = best.low;
      return best;
    }
  };
  var SLOTS = [[-2, 1.7], [-2, -1.7], [-3.9, 0.3], [-3.6, 2.9]];
  var SHARED_CALL = /* @__PURE__ */ new Set(["grenade_in", "contact", "man_down", "target_down", "rpg_in"]);
  var R_CALM = ["Aqu\xED estoy, t\xE1pame.", "R\xE1pido, por favor.", "Gracias, aguanto."];
  var FriendlyAI = class extends AI {
    constructor(game2, actor, sp, squad, idx, name) {
      super(game2, actor, Object.assign({ st: "idle", dir: sp.dir || 0 }, sp), squad);
      this.friendly = true;
      this.idx = idx;
      this.name = name;
      this.order = { type: "follow" };
      this.roe = "free";
      this.skill = srnd(1, 1.15);
      this.nightEyes = 1.7;
      this.state = "follow";
      this.goal = null;
      this.repathT = 0;
      this.engageT = -99;
      this.status = "Siguiendo";
      this.lastCall = -99;
    }
    // los aliados no gritan en voz alta (van por radio) y no rompen su orden al entrar en combate
    say(kind, p = 1) {
      if (S.next() > p || !this.a.alive) return 0;
      if (kind === "pain") {
        if (this.voiceT > 0) return 0;
        this.voiceT = 1.5;
        return this.g.audio?.speak("varan", "pain", this.a.x, this.a.y, this.idx + 1) || 0;
      }
      if (kind === "downed") {
        this.callout("\xA1Estoy ca\xEDdo! \xA1M\xE9dico!", "downed");
      }
      return 0;
    }
    set(st) {
      if (st === "wounded") {
        this.state = st;
        this.stateT = 0;
        this.path = null;
      }
    }
    enterCombat() {
      this.engageT = this.g.time;
    }
    receive(know) {
      if (!this.know || !this.know.seen) this.know = know;
    }
    attention() {
      return this.state === "combat" ? 2.4 : 1.7;
    }
    // jefe al que se sigue: el jugador que dio la última orden (si sigue vivo) o, si no, el primero en pie
    get L() {
      const l = this.leaderA;
      if (l && l.alive && !l.gone) return l;
      const H = this.g.humans;
      return H && H.find((h) => h.alive && !h.gone) || this.g.player.a;
    }
    command(type, x, y, by) {
      if (by && (type === "follow" || type === "regroup" || type === "hold" || type === "move")) this.leaderA = by;
      const P = by || this.L;
      if (type === "roe") {
        this.roe = this.roe === "free" ? "hold" : "free";
        return;
      }
      if (type === "suppress") {
        this.order = { type, x, y, t: this.g.time + 9, prev: this.order.type === "suppress" ? this.order.prev : this.order };
        this.path = null;
        return;
      }
      if (type === "move") {
        const off = [[0, 0], [1.4, 0.9], [-1.4, 0.9], [0, 1.8]][this.idx % 4];
        const ang = Math.atan2(y - P.y, x - P.x), c = Math.cos(ang), s = Math.sin(ang);
        const gx = x - c * off[1] - s * off[0], gy = y - s * off[1] + c * off[0];
        const nn = this.g.world.nearestNav(gx, gy, 6);
        const pt = nn >= 0 ? [(nn % this.g.world.nw + 0.5) * 0.25, ((nn / this.g.world.nw | 0) + 0.5) * 0.25] : [x, y];
        this.order = { type: "move", x: pt[0], y: pt[1], dir: ang };
        this.path = null;
        this.repathT = 0;
        return;
      }
      if (type === "hold") {
        this.order = { type: "hold", x: this.a.x, y: this.a.y, dir: P.aim };
        this.path = null;
        return;
      }
      if (type === "clear") {
        const R2 = clearRoute(this.g, x, y, P.x, P.y);
        if (!R2) return;
        this.order = { type: "clear", pts: R2.pts, i: 0, t0: this.g.time + this.idx * 1.1, pt: this.g.time };
        this.path = null;
        this.repathT = 0;
        this.leaderA = by || this.leaderA;
        return;
      }
      this.order = { type: type === "regroup" ? "follow" : type, fast: type === "regroup" };
      this.path = null;
      this.repathT = 0;
    }
    // puesto en la formación alcanzable EN LÍNEA RECTA desde el operador (misma estancia): si la cuña
    // cae al otro lado de una pared, se acorta o se prueba otro lado; nunca un punto que obligue a rodear el edificio
    slot() {
      const P = this.L, W = this.g.world, mv = Math.hypot(P.vx, P.vy) > 0.6 ? Math.atan2(P.vy, P.vx) : P.aim, c = Math.cos(mv), s = Math.sin(mv), o = SLOTS[this.idx % SLOTS.length];
      const pc = W.nearestNav(P.x, P.y, 3);
      if (pc < 0) return [this.a.x, this.a.y];
      const reach = (ox, oy) => {
        for (const f of [1, 0.72, 0.48, 0.3]) {
          const x = P.x + (ox * c - oy * s) * f, y = P.y + (ox * s + oy * c) * f, n = W.navCell(x, y);
          if (W.nav[n] && W.navLine(pc, n) && W.los(P.x, P.y, 0.7, x, y, 0.7)) return [x, y];
        }
        return null;
      };
      for (const [ox, oy] of [[o[0], o[1]], [o[0], -o[1]], [o[0] * 0.8, 0], [0.4, o[1] * 0.8], [0.4, -o[1] * 0.8], [-0.9, 0.9 * (this.idx % 2 ? 1 : -1)]]) {
        const r = reach(ox, oy);
        if (r) return r;
      }
      return [this.a.x, this.a.y];
    }
    pathLen(p) {
      let L = 0, x = this.a.x, y = this.a.y;
      for (const q of p) {
        L += Math.hypot(q[0] - x, q[1] - y);
        x = q[0];
        y = q[1];
      }
      return L;
    }
    // ¿ruta absurda? (dar la vuelta a la casa para avanzar dos metros)
    sane(tx, ty) {
      if (!this.path) return true;
      const d = dist(this.a.x, this.a.y, tx, ty), L = this.pathLen(this.path);
      return L < Math.max(9, d * 2.6);
    }
    // paciente más urgente del equipo (médico)
    findPatient() {
      const a = this.a, g = this.g;
      let best = null, bs = 0;
      for (const o of [...g.humans || [this.L], ...g.squad.map((m) => m.a)]) {
        if (o === a || !o.alive) continue;
        const H = o.health, d = dist(a.x, a.y, o.x, o.y);
        if (d > 35) continue;
        let sc = (o.downed ? 100 : 0) + (H.bleeds.some((b) => b.heavy) ? 80 : 0) + (H.bleeds.length ? 40 : 0) + (H.blood < 3900 ? 30 : 0) + (H.frac.size ? 15 : 0) + (["legL", "legR", "armL", "armR"].some((p) => H.destroyed(p)) ? 20 : 0);
        if (sc <= 0 || !treatPlan(H, a.inv)) continue;
        sc -= d * 0.8;
        if (sc > bs) {
          bs = sc;
          best = o;
        }
      }
      return best;
    }
    nameOf(o) {
      if (o === this.g.player.a) return "ti";
      if (o.human && this.g.net) return this.g.net.nameOf(o);
      const m = this.g.squad.find((q) => q.a === o);
      return m ? m.name : "un compa\xF1ero";
    }
    // médico: va hasta el herido y le aplica lo que necesite, por orden de urgencia
    // municionero: busca a quien va corto de munición (compañeros y jugadores de esta máquina) y se la lleva
    supplyThink(t) {
      const a = this.a, g = this.g;
      if (!this.supT || !this.supT.alive || !lowAmmo(this.supT) || !canSupply(a, this.supT)) {
        this.supT = null;
        if (t - (this.supScanT || -9) > 1.5) {
          this.supScanT = t;
          let best = null, bd = 30;
          for (const o of [...g.humans || [g.player.a], ...g.squad.map((m) => m.a)]) {
            if (!o || o === a || o.gone || !o.alive || !lowAmmo(o) || !canSupply(a, o)) continue;
            const d2 = dist(a.x, a.y, o.x, o.y);
            if (d2 < bd) {
              bd = d2;
              best = o;
            }
          }
          if (best) {
            this.supT = best;
            this.callout(best === g.player.a ? "Voy, te llevo munici\xF3n." : `Le llevo munici\xF3n a ${this.nameOf(best)}.`);
          }
        }
      }
      const M = this.supT;
      if (!M) return false;
      const d = dist(a.x, a.y, M.x, M.y);
      if (d > 1.4) {
        this.state = "reposition";
        this.status = "Munici\xF3n a " + this.nameOf(M);
        if (!this.path || this.repathT <= t) {
          this.goto(M.x, M.y);
          this.repathT = t + 1;
        }
        return true;
      }
      if (M.human && M.speed > 0.6) {
        this.status = "Qu\xE9date quieto";
        this.path = null;
        if (t - this.lastCall > 6) {
          this.lastCall = t;
          this.callout("Quieto, que te paso munici\xF3n.");
        }
        return true;
      }
      if (a.busy) return true;
      this.path = null;
      this.status = "Pasando munici\xF3n";
      a.aim = Math.atan2(M.y - a.y, M.x - a.x);
      a.act = { type: "aid", supply: true, t: 0, dur: 1.6, target: M, done: () => {
        if (!M.alive || !a.alive) return;
        const n = supply(g, a, M);
        if (n) {
          this.callout(M === g.player.a ? "Toma, munici\xF3n." : `${this.nameOf(M)}, munici\xF3n.`);
          if (M === g.player.a) g.hud?.toast(`${this.name} te ha pasado ${n} ${n > 1 ? "cargadores o cajas" : "cargador o caja"}`);
        }
        this.supT = null;
      } };
      return true;
    }
    medicThink(t) {
      const a = this.a, P = this.L;
      if (!this.medTarget || !this.medTarget.alive || !treatPlan(this.medTarget.health, a.inv)) {
        this.medTarget = t - (this.medScanT || -9) > 1 ? (this.medScanT = t, this.findPatient()) : null;
        if (this.medTarget) this.callout(`Voy a por ${this.nameOf(this.medTarget)}.`, "medic_go");
      }
      const M = this.medTarget;
      if (!M) return false;
      const d = dist(a.x, a.y, M.x, M.y);
      if (d > 1.25) {
        this.state = "reposition";
        this.status = "Hacia " + this.nameOf(M);
        if (!this.path || this.repathT <= t) {
          this.goto(M.x, M.y);
          this.repathT = t + 1;
        }
        return true;
      }
      if (M.human && M.speed > 0.6) {
        this.status = "Qu\xE9date quieto";
        this.path = null;
        if (t - this.lastCall > 6) {
          this.lastCall = t;
          this.callout("Qu\xE9date quieto, te curo.", "medic_still");
        }
        return true;
      }
      const pl = treatPlan(M.health, a.inv);
      if (!pl) {
        this.medTarget = null;
        return false;
      }
      this.path = null;
      this.status = "Tratando a " + this.nameOf(M);
      a.aim = Math.atan2(M.y - a.y, M.x - a.x);
      a.startTreat(M, pl.item, pl.part, (msg) => {
        if (msg) this.callout(`${this.nameOf(M) === "ti" ? "A ti" : this.nameOf(M)}: ${msg.charAt(0).toLowerCase() + msg.slice(1)}.`, "treated");
        if (M.revived) {
          M.revived = false;
          this.callout(`${this.nameOf(M) === "ti" ? "Est\xE1s" : this.nameOf(M) + " est\xE1"} en pie.`, "revived");
        }
      });
      return true;
    }
    think() {
      const a = this.a, g = this.g, P = this.L, t = g.time;
      if (this.state === "wounded" && !a.downed) {
        this.state = "follow";
        this.callout("Estoy en pie.", "up");
      }
      if (this.state === "wounded" || a.downed) {
        this.status = "Ca\xEDdo";
        if (!this.path && this.stateT < 0.5 && this.know) {
          const c = this.findCover(this.know, "hold", 4);
          if (c) this.goto(c.x, c.y);
        }
        if (!a.busy && a.health.bleeds.length && !this.visible) {
          const pl = treatPlan(a.health, a.inv);
          if (pl && (pl.med === "tourniquet" || pl.med === "bandage" || pl.med === "hemostatic")) a.startTreat(a, pl.item, pl.part);
        }
        return;
      }
      if (a.busy) {
        if (a.act.type === "bandage") this.status = "Trat\xE1ndose";
        else if (a.act.type === "aid") this.status = "Tratando a " + this.nameOf(a.act.target);
        return;
      }
      if (this.evadeT > t) {
        this.status = "\xA1Granada!";
        this.state = "reposition";
        return;
      }
      if ((a.health.bleeds.length || a.health.frac.size) && !this.visible && t - this.engageT > 2) {
        const pl = treatPlan(a.health, a.inv);
        if (pl && pl.med !== "plasma") {
          this.path = null;
          if (a.startTreat(a, pl.item, pl.part)) {
            if (a.health.bleeds.length) this.callout("Me estoy tratando una herida.", "self_treat");
            return;
          }
        }
      }
      if (this.role === "medic" && !this.visible && t - this.engageT > 1.5 && this.order.type !== "suppress" && this.medicThink(t)) return;
      if (this.a.role === "ammo" && !this.visible && t - this.engageT > 1.5 && this.order.type !== "suppress" && this.order.type !== "clear" && this.supplyThink(t)) return;
      if (this.roe === "free" && this.know && t - this.know.t < 8) {
        const since = t - this.lastSeen;
        if (S.next() < 0.05 && this.wantGrenade(this.know, since)) {
          this.callout("\xA1Granada fuera!", "grenade_out");
          return;
        }
        if (this.role === "gren" && !this.glShot && t - (this.glT || -99) > 8) {
          const k = this.know, d = dist(a.x, a.y, k.x, k.y), G2 = a.primary && a.primary.gl;
          if (G2 && G2.mag + G2.chamber + G2.mags.length > 0 && d > 28 && d < 170 && (!this.visible || d > 50) && !g.actors.some((o) => o.alive && !isEnemy(a, o) && dist(o.x, o.y, k.x, k.y) < 12) && g.world.los(a.x, a.y, 1.5, a.x + (k.x - a.x) * 0.85, a.y + (k.y - a.y) * 0.85, 1.2)) {
            this.glShot = { x: k.x, y: k.y };
            this.glT = t;
          }
        }
      }
      if (this.order.type === "suppress" && t > this.order.t) {
        this.order = this.order.prev || { type: "follow" };
      }
      const contact = this.visible && this.tgt && this.roe === "free";
      if (contact) this.engageT = t;
      const engaged = t - this.engageT < 2.5 && this.know;
      const O = this.order;
      if (O.type === "follow") {
        let [sx, sy] = this.slot(), inLine = false;
        const dP = dist(a.x, a.y, P.x, P.y);
        {
          const c = Math.cos(P.aim), s = Math.sin(P.aim), rx = a.x - P.x, ry = a.y - P.y, along = rx * c + ry * s, perp = -rx * s + ry * c;
          if (along > 0.4 && along < 24 && Math.abs(perp) < 1.1 && (P.ads || t - (P.lastShot ?? -9) < 2.5)) {
            const sd = perp >= 0 ? 1 : -1, n = g.world.nearestNav(a.x - s * sd * 1.8, a.y + c * sd * 1.8, 3);
            if (n >= 0) {
              inLine = true;
              sx = (n % g.world.nw + 0.5) * 0.25;
              sy = ((n / g.world.nw | 0) + 0.5) * 0.25;
              if (!this.fireLineT || t - this.fireLineT > 4) {
                this.fireLineT = t;
                this.repathT = 0;
              }
            }
          }
        }
        const dS = dist(a.x, a.y, sx, sy);
        this.slotD = dS;
        if (engaged && dP < 7) {
          this.state = "combat";
          this.status = "En contacto";
          if (this.path && dist(this.path[this.path.length - 1][0], this.path[this.path.length - 1][1], sx, sy) > 3) this.path = null;
          if (!this.path && (a.supp > 0.2 || !this.coverOK) && this.repathT <= t) {
            this.coverOK = true;
            const c = this.findCover(this.know, "hold", 3.5, [sx, sy]);
            if (c && dist(c.x, c.y, a.x, a.y) > 1) this.goto(c.x, c.y);
            this.repathT = t + 3;
          }
        } else {
          this.coverOK = false;
          this.state = dP > 7 || O.fast ? "reposition" : "follow";
          this.status = O.fast ? "Reagrupando" : "Siguiendo";
          const near2 = !inLine && dP < 3.6 && g.world.los(a.x, a.y, 0.7, P.x, P.y, 0.7) && P.speed < 0.6;
          if ((dS > 1.6 || inLine && dS > 0.4) && !near2 && (this.repathT <= t || !this.path)) {
            this.goto(sx, sy);
            this.repathT = t + (dS > 6 ? 0.6 : 1.1);
            if (!this.sane(sx, sy) && dP < 10 && g.world.los(a.x, a.y, 0.7, P.x, P.y, 0.7)) {
              this.goto(P.x, P.y);
              if (!this.sane(P.x, P.y)) this.path = null;
            }
          } else if (dS < 0.9 || near2) this.path = null;
          if (O.fast && dP < 3) this.order = { type: "follow" };
        }
      } else if (O.type === "move" || O.type === "hold") {
        const d = dist(a.x, a.y, O.x, O.y);
        if (d > 0.8) {
          this.state = O.type === "move" ? "reposition" : "follow";
          this.status = "Movi\xE9ndose";
          if (!this.path || this.repathT <= t) {
            this.goto(O.x, O.y, 6e4);
            this.repathT = t + 2.5;
          }
        } else {
          this.path = null;
          this.state = engaged ? "combat" : "hold";
          this.status = engaged ? "En contacto" : O.type === "move" ? "En posici\xF3n" : "Manteniendo";
          if (O.type === "move") {
            O.type = "hold";
          }
        }
      } else if (O.type === "suppress") {
        this.state = "combat";
        this.status = "Suprimiendo";
        this.path = null;
      } else if (O.type === "clear") {
        if (t < O.t0) {
          this.path = null;
          this.state = engaged ? "combat" : "hold";
          this.status = "En fila";
        } else if (O.i >= O.pts.length) {
          this.order = { type: "hold", x: a.x, y: a.y, dir: a.aim };
          this.status = "Edificio despejado";
          if (!this.g.squad.some((m) => m !== this && m.a.alive && m.order.type === "clear")) {
            if (!this.g._clearSaid || t - this.g._clearSaid > 4) {
              this.g._clearSaid = t;
              this.callout("\xA1Edificio despejado!");
            }
          }
        } else {
          const [px, py] = O.pts[O.i], d = dist(a.x, a.y, px, py);
          if (d > 6) O.pt = Math.max(O.pt, t - 3);
          if (d < 1.1 || t - O.pt > 7) {
            O.i++;
            O.pt = t;
            this.path = null;
          } else {
            this.state = engaged ? "combat" : "reposition";
            this.status = engaged ? "En contacto" : "Limpiando " + (O.i + 1) + "/" + O.pts.length;
            if (!this.path || this.repathT <= t) {
              this.goto(px, py, 6e4);
              this.repathT = t + 1.5;
            }
          }
        }
      }
      if (this.roe === "hold" && this.status === "En contacto") this.status = "Alto el fuego";
      if (this.visible && this.voiceT <= 0 && t - this.lastCall > 8) {
        this.lastCall = t;
        this.callout("\xA1Contacto!", "contact");
      }
    }
    callout(text, sit) {
      const g = this.g;
      if (sit && !/^(ack_|roe_|ready)/.test(sit)) {
        const c = g.calloutT || (g.calloutT = {}), key = SHARED_CALL.has(sit) ? sit : sit + this.idx;
        if (g.time - (c[key] ?? -9) < (SHARED_CALL.has(sit) ? 2.5 : 1.5)) return;
        c[key] = g.time;
      }
      this.voiceT = 3;
      const N = g.net;
      if (N) N.mute = true;
      let d = 0;
      try {
        d = sit ? g.audio?.speak("varan", sit, this.a.x, this.a.y, this.idx + 1, { headset: true }) : 0;
      } finally {
        if (N) N.mute = false;
      }
      if (!d) g.audio?.radio(this.a.x, this.a.y);
      else this.voiceT = d + 0.6;
      g.hud?.squadMsg(this.name, text);
      if (N && N.isHost) N.T.broadcast({ t: "say", lang: "varan", sit: sit || "none", x: +this.a.x.toFixed(1), y: +this.a.y.toFixed(1), spk: this.idx + 1, o: { headset: true }, name: this.name, text });
    }
    act(dt) {
      const a = this.a, g = this.g, P = this.L, O = this.order, st = this.state;
      if (a.gun.jam && !this.jamCalled) {
        this.jamCalled = true;
        this.callout("\xA1Encasquillada!", "jam");
      } else if (!a.gun.jam) this.jamCalled = false;
      a.low = false;
      a.blind = false;
      if (a.busy) {
        a.move(dt, 0, 0, 10, 14);
        a.crouch = true;
        a.ads = false;
        return;
      }
      {
        const med = g.actors.find((o) => o.alive && o !== a && o.act && o.act.type === "aid" && o.act.target === a);
        if (med) {
          a.move(dt, 0, 0, 10, 14);
          a.crouch = true;
          a.ads = false;
          if (!this.beingT) {
            this.beingT = 1;
            if (med === g.player.a) this.callout(R_CALM[S.next() * R_CALM.length | 0], "ack_hold");
          }
          return;
        }
        this.beingT = 0;
      }
      if (!this.glShot && a.glMode && a.gun.reload < 0 && !a.busy && !a.act) {
        if (a.gun.mag + a.gun.chamber === 0 && a.gun.mags.length) a.startReload();
        else a.toggleGL(false);
      }
      if (this.glShot) {
        const S2 = this.glShot;
        a.move(dt, 0, 0, 10, 14);
        a.crouch = true;
        if (!a.glMode) {
          if (!a.act && a.gun.reload < 0 && !a.toggleGL(true) && !(a.primary && a.primary.gl)) this.glShot = null;
          return;
        }
        const ang = Math.atan2(S2.y - a.y, S2.x - a.x);
        this.aimTurn(dt, ang, true);
        if (a.gun.mag + a.gun.chamber === 0) {
          if (a.gun.reload < 0 && !a.startReload()) {
            a.toggleGL(false);
            this.glShot = null;
          }
          return;
        }
        if (Math.abs(angDiff(ang, a.aim)) < 0.04 && a.canFire()) {
          if (a.fire(a.w.hip * 0.5, 1, dist(a.x, a.y, S2.x, S2.y))) {
            this.callout("\xA1Cuarenta fuera!", "gl_out");
            this.glShot = null;
          }
        }
        return;
      }
      this.lsp = (this.lsp ?? 0) + ((P.speed || 0) - (this.lsp ?? 0)) * Math.min(1, dt * 3);
      let sp;
      if (O.type === "follow" && !O.fast && (st === "follow" || st === "reposition")) {
        const dS = this.slotD ?? 0, lead = this.lsp > 0.35 ? clamp(this.lsp, 1.1, 5.1) : P.crouch ? 1.3 : 1.7;
        sp = lead * (1 + clamp((dS - 1.5) / 3.5, 0, 1.1));
        if (P.crouch && dS < 9) sp = Math.min(sp, 2.7);
        if (dS > 9) sp = Math.max(sp, 4.4);
        sp = Math.min(sp, 5.1);
      } else if (O.type === "clear" && st === "reposition") {
        const W = this.g.world, i = W.idx(a.x, a.y);
        sp = i >= 0 && W.bid[i] ? 1.9 : 3.6;
      } else sp = st === "reposition" ? O.fast || dist(a.x, a.y, P.x, P.y) > 9 ? 4.4 : 3.2 : st === "combat" ? 1.3 : st === "wounded" ? 0.35 : P.crouch ? 1.4 : 2.5;
      let face = this.followPath(dt, sp);
      const tgt = this.tgt, vis = this.visible && tgt && tgt.alive;
      if (O.type === "suppress") {
        face = Math.atan2(O.y - a.y, O.x - a.x);
        this.aimTurn(dt, face, true);
        this.lastSeen = g.time;
        this.fireLogic(dt, O.x, O.y, true, true);
        a.crouch = true;
        a.ads = true;
        return;
      }
      if (vis && this.roe === "free") {
        const d = dist(a.x, a.y, tgt.x, tgt.y), lead = d / a.w.v0 * 0.6, tx = tgt.x + tgt.vx * lead, ty = tgt.y + tgt.vy * lead;
        this.aimTurn(dt, Math.atan2(ty - a.y, tx - a.x), true);
        if (!this.path || a.speed < 1.5) this.fireLogic(dt, tx, ty, true);
        a.ads = true;
      } else if (this.know && g.time - this.know.t < 5 && st === "combat") {
        this.aimTurn(dt, Math.atan2(this.know.y - a.y, this.know.x - a.x), true);
        a.ads = false;
      } else {
        a.ads = false;
        if (face !== null && O.type === "follow" && sp <= 2.8 && !P.sprint) face = null;
        if (face === null) {
          const base = O.type === "hold" && O.dir !== void 0 ? O.dir : P.aim, sect = [0.9, -0.9, Math.PI, 0.3][this.idx % 4];
          this.lookT -= dt;
          if (this.lookT <= 0) {
            this.lookT = srnd(1.5, 3.5);
            this.lookAng = base + sect + srnd(-0.5, 0.5);
          }
          face = this.lookAng;
        }
        this.aimTurn(dt, face, false);
      }
      a.crouch = st === "wounded" || (st === "combat" || st === "hold") && !this.path || P.crouch && (st === "follow" || st === "reposition" && sp < 3);
    }
    fireLogic(dt, tx, ty, vis, area) {
      if (this.roe === "hold" && !area) return;
      const a = this.a, gun = a.gun;
      if (gun.tubeLoad && vis && gun.mag + gun.chamber >= 2) {
        gun.reload = -1;
        gun.tubeLoad = false;
      }
      if (gun.reload >= 0 || a.busy) return;
      if (gun.w.pellets && gun.ammo !== "slug" && dist(a.x, a.y, tx, ty) > 45) {
        if (gun.mag + gun.chamber < gun.w.mag && !vis) a.startReload();
        return;
      }
      if (gun.mag === 0 && gun.chamber === 0) {
        if (a.startReload()) this.callout("\xA1Recargando!", "reload");
        return;
      }
      if (area) {
        const tAng2 = Math.atan2(ty - a.y, tx - a.x);
        if (Math.abs(angDiff(tAng2, a.aim)) > 0.15 || this.allyInLine(tx, ty)) return;
        if (gun.w.launcher) return;
        if (this.burst <= 0) {
          if (this.burstCD > 0) return;
          this.burst = this.role === "mg" ? S.int(8, 16) : S.int(3, 6);
        }
        if (gun.cd > 0) return;
        const d2 = dist(a.x, a.y, tx, ty);
        if (a.fire(a.w.hip * 0.6 + 0.03, 1, d2)) {
          this.burst--;
          if (this.burst <= 0) this.burstCD = srnd(0.35, 0.9);
        }
        return;
      }
      const gunAim = a.gun.w;
      if (gun.cd > 0 || this.reactT > 0) return;
      const tAng = Math.atan2(ty - a.y, tx - a.x);
      if (Math.abs(angDiff(tAng, a.aim)) > 0.1 || this.allyInLine(tx, ty)) return;
      if (gun.w.launcher) return;
      if (this.burst <= 0) {
        if (this.burstCD > 0) return;
        this.burst = this.role === "mg" ? S.int(6, 14) : gun.w.modes.length === 1 && gun.w.modes[0] === "SEMI" ? 1 : S.int(2, 4);
      }
      const d = dist(a.x, a.y, tx, ty);
      this.aimErr = Math.max(8e-3 + a.supp * 0.03, this.aimErr - dt * 0.5);
      const spread = gunAim.ads * 2.2 + this.aimErr + gun.bloom * 0.6 + (a.speed > 0.5 ? 0.03 : 0);
      if (a.fire(spread, this.P ? this.P.aimZFrom(a) : 1.1, d)) {
        this.burst--;
        if (this.burst <= 0) this.burstCD = (this.role === "dmr" ? srnd(0.5, 0.9) : this.role === "mg" ? srnd(0.15, 0.35) : srnd(0.25, 0.6)) + a.supp * 0.8;
      }
    }
    onHit(res, shooter) {
      super.onHit(res, shooter);
      if (this.a.alive) this.callout(res.pen ? "\xA1Me han dado!" : "\xA1Impacto en la placa!", res.pen ? "hit" : "plate");
    }
  };

  // js/sim/loot.js
  var REACH = 4;
  var sig = (it) => JSON.stringify(packItem(it));
  var Loot = class {
    constructor(g) {
      this.g = g;
      this.boxes = /* @__PURE__ */ new Map();
      this.nPile = 0;
      this.seq = 0;
      this.nTmp = 0;
    }
    get auth() {
      return !this.g.net || this.g.net.isHost;
    }
    get list() {
      return [...this.boxes.values()];
    }
    make(id, o) {
      const b = Object.assign({ id, rev: 1, sent: 0, base: /* @__PURE__ */ new Map(), x: 0, y: 0, title: "Suelo", kind: "pile" }, o);
      this.boxes.set(id, b);
      this.g.events.emit("box", b);
      return b;
    }
    remove(b) {
      this.boxes.delete(b.id);
      this.g.events.emit("boxGone", b);
    }
    stamp(b) {
      b.base = new Map(b.grid.items.map((it) => [it.uid, sig(it)]));
    }
    // caja de un cuerpo (milicianos y equipo IA; el equipo de un jugador caído sigue siendo suyo)
    body(a) {
      const id = "a" + a.id;
      let b = this.boxes.get(id);
      if (b || a.alive || a.human) return b || null;
      if (!this.auth) return null;
      const m = this.g.squad.find((q) => q.a === a), rg2 = new RNG((this.g.seed >>> 0 ^ Math.imul(a.id, 2654435761)) >>> 0);
      b = this.make(id, { kind: "body", actor: a, x: a.x, y: a.y, title: m ? "Equipo de " + m.name : "Cuerpo \xB7 miliciano", grid: a.inv ? invToGrid(a.inv) : lootOf(a, () => rg2.next()) });
      this.stamp(b);
      this.publish(b);
      return b;
    }
    // lo que hay para registrar junto a un punto: primero el cuerpo más cercano, si no, un montón con algo dentro
    near(me) {
      let best = null, bd = 1.7;
      for (const a of this.g.actors) {
        if (a === me || a.alive || a.human) continue;
        const d = Math.hypot(a.x - me.x, a.y - me.y);
        if (d < bd && this.body(a)) {
          bd = d;
          best = a;
        }
      }
      return best ? this.body(best) : this.pileAt(me.x, me.y);
    }
    pileAt(x, y, r = 1.4) {
      for (const b of this.boxes.values()) if (b.kind === "pile" && b.grid.items.length && Math.hypot(b.x - x, b.y - y) < r) return b;
      return null;
    }
    // ---------- soltar al suelo
    drop(x, y, it) {
      for (const b2 of this.boxes.values()) if (b2.kind === "pile" && Math.hypot(b2.x - x, b2.y - y) < 1.2 && b2.grid.add(it)) {
        this.commit(b2);
        this.sound(x, y);
        return b2;
      }
      this.sound(x, y);
      if (this.auth) {
        const b2 = this.make("p" + ++this.nPile, { x, y, grid: new Grid(8, 8, "Suelo") });
        b2.grid.add(it);
        this.stamp(b2);
        this.publish(b2);
        return b2;
      }
      const tid = "t" + this.g.net.me + "_" + ++this.nTmp, b = this.make(tid, { x, y, tmp: true, grid: new Grid(8, 8, "Suelo") });
      b.grid.add(it);
      this.stamp(b);
      this.g.net.toHost({ t: "drop", tid, x: +x.toFixed(2), y: +y.toFixed(2), it: packItem(it), by: this.g.player.a.id });
      return b;
    }
    sound(x, y) {
      this.g.audio?.foley("gear", x, y, 0.5);
    }
    // ---------- tras mover objetos: se compara con lo último acordado y se comunica la diferencia
    commit(b) {
      if (!b) return;
      while (b.merged) b = b.merged;
      const ops = [], cur = new Map(b.grid.items.map((it) => [it.uid, it]));
      for (const uid of b.base.keys()) if (!cur.has(uid)) ops.push({ o: "take", uid });
      for (const [uid, it] of cur) {
        const s = b.base.get(uid);
        if (s === void 0) ops.push({ o: "put", it: packItem(it) });
        else if (s !== sig(it)) ops.push({ o: "set", it: packItem(it) });
      }
      if (!ops.length || b.tmp) return;
      this.stamp(b);
      if (this.auth) {
        b.rev++;
        this.publish(b);
      } else this.request(b, ops);
    }
    request(b, ops) {
      b.sent = ++this.seq;
      this.g.net.toHost({ t: "loot", box: b.id, seq: b.sent, by: this.g.player.a.id, ops });
    }
    publish(b) {
      this.g.net?.sendBox(b);
      this.g.events.emit("boxChanged", b);
    }
    // ---------- anfitrión: petición de un invitado. Devuelve los números de lo que no ha podido coger y los objetos que se
    // le devuelven. denied: lo que se le ha negado y aún no puede dejar en otro sitio (sería una copia)
    apply(by, m, denied) {
      const b = this.boxes.get(m.box), no = [], back = [], ok = b && by && by.alive && Math.hypot(b.x - by.x, b.y - by.y) <= REACH;
      for (const op of m.ops) {
        if (op.o === "take") {
          const it = ok && b.grid.items.find((q) => q.uid === op.uid);
          if (it) {
            b.grid.remove(it);
            denied.delete(op.uid);
          } else {
            no.push(op.uid);
            denied.add(op.uid);
          }
        } else if (op.o === "put") {
          const it = unpackItem(op.it);
          if (!it || denied.has(it.uid) || this.has(it.uid)) continue;
          if (!ok) back.push(op.it);
          else if (!b.grid.place(it, it.x, it.y, it.rot) && !b.grid.add(it)) this.drop(b.x, b.y, it);
        } else if (op.o === "set" && ok) {
          const it = b.grid.items.find((q) => q.uid === op.it.u), n = it && unpackItem(op.it);
          if (n && n.def.id === it.def.id) {
            b.grid.remove(it);
            if (!b.grid.place(n, n.x, n.y, n.rot)) b.grid.place(it, it.x, it.y, it.rot);
          }
        }
      }
      if (b) {
        b.rev++;
        this.stamp(b);
        this.publish(b);
      }
      return { no, back };
    }
    has(uid) {
      for (const b of this.boxes.values()) if (b.grid.items.some((q) => q.uid === uid)) return true;
      return false;
    }
    // ---------- invitado: lo que el anfitrión no ha aceptado sale de su inventario; lo que no pudo dejar, vuelve
    denied(m) {
      const a = this.g.player.a, inv = a.inv;
      if (!inv) return;
      for (const uid of m.no) {
        for (const k in inv.slots) if (inv.slots[k] && inv.slots[k].uid === uid) inv.slots[k] = null;
        const it = inv.all().find((q) => q.uid === uid);
        if (it && it.parent) it.parent.remove(it);
      }
      for (const o of m.back) {
        const it = unpackItem(o);
        if (it && !inv.add(it)) this.drop(a.x, a.y, it);
      }
      a.gunsFromInv();
      a.syncMags();
      if (m.no.length) this.g.hud?.toast("Otro jugador se lo ha llevado antes");
      this.g.events.emit("boxChanged", this.boxes.get(m.box));
    }
    // ---------- invitado: contenido que manda el anfitrión
    receive(m) {
      let b = this.boxes.get(m.id);
      if (!b) {
        b = this.make(m.id, { kind: m.k, title: m.ti, x: m.x, y: m.y, grid: new Grid(m.w, m.h, m.ti) });
        if (m.k === "body") b.actor = this.g.net.byId.get(+m.id.slice(1));
      }
      if (m.ack !== void 0 && b.sent > m.ack) return;
      const old = new Map(b.grid.items.map((it) => [it.uid, it]));
      b.grid.items = [];
      for (const o of m.items) {
        const p = old.get(o.u), it = p && sig(p) === JSON.stringify(o) ? p : unpackItem(o);
        if (!it) continue;
        b.grid.items.push(it);
        it.parent = b.grid;
      }
      b.rev = m.rev;
      this.stamp(b);
      this.g.events.emit("boxChanged", b);
    }
    // el montón provisional recibe su número (o resulta que cayó en uno que ya existía)
    bind(tid, id) {
      const t = this.boxes.get(tid);
      if (!t) return;
      this.boxes.delete(tid);
      const b = this.boxes.get(id);
      if (!b) {
        t.id = id;
        t.tmp = false;
        this.boxes.set(id, t);
        this.commit(t);
        return;
      }
      const ops = [];
      const cur = new Set(t.grid.items.map((i) => i.uid));
      for (const uid of t.base.keys()) if (!cur.has(uid)) ops.push({ o: "take", uid });
      for (const it of t.grid.items) if (!t.base.has(it.uid)) ops.push({ o: "put", it: packItem(it) });
      t.merged = b;
      if (ops.length) this.request(b, ops);
      this.g.events.emit("boxGone", t);
    }
  };
  function invToGrid(inv) {
    const g = new Grid(10, 10, "Equipo");
    for (const k in inv.slots) if (inv.slots[k] && k !== "helmet" && k !== "armor") {
      const it = inv.slots[k];
      it.rot = false;
      g.add(it);
    }
    for (const gr of [inv.rig, inv.pockets]) for (const it of gr.items.slice()) {
      gr.remove(it);
      g.add(it);
    }
    return g;
  }

  // js/sim/game.js
  var MAP_W = 200;
  var MAP_H = 128;
  var DIFF_N = { recluta: 1, veterano: 2, elite: 3 };
  function newGame(o = {}) {
    const g = Object.assign({ time: 0, timers: [], events: new Emitter(), actors: [], ai: [], hostiles: [], squad: [], emplacements: [], squads: {}, humans: [], running: false, paused: false, stats: { hits: 0 }, wind: [0.55, 0.18], fx: new NullFX(), audio: new NullAudio(), hud: null, net: null, diff: "veterano", night: false }, o);
    g.later = (d, f) => g.timers.push({ t: g.time + d, f });
    g.noise = (x, y, r, type, src, b) => {
      for (const a of near(g, x, y, r)) if (a.ai) a.ai.hear(x, y, r, type, src, b);
    };
    g.addActor = (a) => {
      g.actors.push(a);
      g.events.emit("spawn", a);
      return a;
    };
    g.loot = new Loot(g);
    g.brokenGlass = /* @__PURE__ */ new Set();
    g.brokenProps = [];
    g.breakGlassCell = (ci, fromNet, quiet) => breakGlass(g, ci, fromNet, quiet);
    g.breakProp = (k, quiet) => breakProp(g, k, quiet);
    return g;
  }
  function buildWorld(g, { map, seed, env: env2 }) {
    if (!g.net) uidSpace(0);
    g.seed = seed >>> 0;
    seedSim(Math.imul(g.seed ^ 2654435769, 1597334677) + (DIFF_N[g.diff] || 2));
    g.env = env2;
    g.night = !!(env2 && env2.night);
    const W = g.world = new World(MAP_W, MAP_H), D2 = g.D = map === "bravo" ? buildDistrict(W) : buildProcedural(W, g.seed);
    D2.name = D2.name || "Sector Bravo";
    for (const d of D2.doors) {
      if (d.kind !== "door" || d.startOpen) continue;
      const h = Math.imul(g.seed + 7 ^ Math.imul(d.id + 1, 2654435761), 1597334677) >>> 0;
      if (h % 100 < 16) d.locked = true;
    }
    g.cellProp = new Int32Array(W.n).fill(-1);
    D2.props.forEach((p, k) => {
      if (p.hp > 0) for (const i of p.cells) g.cellProp[i] = k;
    });
    W.computeBlock();
    W.computeDust(fbm);
    W.buildNav();
    g.doors = new Doors(g, D2.doors);
    W.leafBlock = (ax, ay, az, bx, by, bz) => !!g.doors.leafHit(ax, ay, az, bx, by, bz, null);
    W.computeBlock();
    W.pack();
    W.buildNav();
    W.airVersion = 1;
    g.lights = D2.lights.filter((l) => l.fire || (l.night ? g.night : false));
    g.ballistics = new Ballistics(g);
    g.explosives = new Explosives(g);
    g.index = new ActorIndex();
    return W;
  }
  function deploy(g, { roster, me = 0, client = false, squadRoles: squadRoles2 }) {
    const W = g.world, D2 = g.D, st = D2.start, SLOTS2 = [[0, 0], [-2.2, 1.6], [-2.2, -1.6], [-4, 0.2]];
    const snap = (x0, y0) => {
      const n = W.nearestNav(x0, y0, 8);
      return n >= 0 ? [(n % W.nw + 0.5) * 0.25, ((n / W.nw | 0) + 0.5) * 0.25] : [x0, y0];
    };
    const spot = (k) => {
      if (!k) return [st.x, st.y];
      const o = SLOTS2[k], c = Math.cos(st.dir), sn2 = Math.sin(st.dir);
      return snap(st.x + o[0] * c - o[1] * sn2, st.y + o[0] * sn2 + o[1] * c);
    };
    roster.forEach((p, k) => {
      const [x, y] = spot(k), a = new Actor(g, { team: 0, player: k === me, x, y, dir: st.dir, guns: ["m4", "g19"], kit: "operator", role: p.role, armor: { plate: 3, helmet: 1 } });
      a.setInventory(buildLoadout(p.role, p.ammo));
      a.human = true;
      a.owner = k;
      a.remote = k !== me;
      a.pname = p.name;
      g.humans.push(a);
      if (k === me) g.player = new PlayerCtl(g, a);
      g.addActor(a);
    });
    for (const e of D2.emplacements || []) g.emplacements.push(new Emplacement(g, e));
    const fsq = client ? null : g.fsq = new Squad(g, "Halc\xF3n");
    if (!client) g.command = new Command(g);
    ["Vega", "Ruiz", "Moreno"].slice(0, Math.max(0, 4 - roster.length)).forEach((nm, k) => {
      const [x, y] = spot(roster.length + k), role = squadRoles2[k], a = new Actor(g, { team: 0, x, y, dir: st.dir, guns: ["m4"], kit: "operator", role, armor: { plate: 3, helmet: 1 }, mags: 7, bandages: 3 });
      a.setInventory(buildLoadout(role));
      a.owner = 0;
      a.remote = client;
      g.addActor(a);
      if (client) g.squad.push({ a, name: nm, idx: k, status: "", roe: "free", order: { type: "follow" }, visible: false, tgt: null, callout() {
      }, command() {
      } });
      else {
        const ai = new FriendlyAI(g, a, { dir: st.dir, role }, fsq, k, nm);
        g.ai.push(ai);
        g.squad.push(ai);
      }
    });
    planHostiles(g);
    for (const s of D2.spawns) {
      const [x, y] = s.mount !== void 0 ? [s.x, s.y] : snap(s.x, s.y);
      const a = new Actor(g, { team: 1, x, y, dir: s.dir, guns: s.extra ? [s.wpn, s.extra] : [s.wpn], kit: "militia", role: s.role || (s.wpn === "svd" ? "dm" : null), armor: { helmet: 0 }, mags: s.wpn === "pkm" ? 3 : s.wpn === "svd" ? 4 : 4, crouch: s.crouch, bandages: s.role === "leader" ? 3 : 2 });
      a.indoor = W.indoor(a.x, a.y);
      if (a.kit.head === "helmet") a.health.helmet = 1;
      a.owner = 0;
      a.remote = client;
      g.addActor(a);
      if (client) g.hostiles.push({ a, state: "idle", squad: { name: s.sq }, say() {
      } });
      else {
        const sq = g.squads[s.sq] || (g.squads[s.sq] = new Squad(g, s.sq));
        const ai = new AI(g, a, s, sq);
        g.ai.push(ai);
        g.hostiles.push(ai);
      }
      if (s.mount !== void 0) {
        const M = g.emplacements.find((m) => m.id === s.mount);
        if (M) {
          const [sx, sy] = M.seatRest;
          a.x = a.px = sx;
          a.y = a.py = sy;
          M.mount(a);
          a.aim = M.dir;
        }
      }
      a.torch = g.night && S.next() < 0.6;
      if (s.role === "leader" && a.guns[0].id === "akm" && S.next() < 0.45) a.guns[0].ammo = "bp";
      for (const q of a.guns) if (q.w.rocket) {
        q.mag = 0;
        q.chamber = 1;
        q.mags = [1, 1];
      }
      a.grenades = s.role === "leader" ? 2 : s.mount === void 0 && s.wpn !== "pkm" && S.next() < 0.35 ? 1 : 0;
    }
    g.startCheck = g.hostiles.map((h) => ({ sq: h.squad.name, x: +h.a.x.toFixed(1), y: +h.a.y.toFixed(1), d: +dist(h.a.x, h.a.y, st.x, st.y).toFixed(1), los: W.los(h.a.x, h.a.y, 1.5, st.x, st.y, 1.5) })).filter((c) => c.d < 50 || c.los && c.d < 110);
    if (g.net) g.mates = [...g.squad, ...g.humans.filter((h) => h.owner !== me).map((h) => ({ a: h, name: roster[h.owner].name, status: ROLES[roster[h.owner].role]?.name || "Jugador", order: { type: "none" }, human: true, roe: "free" }))];
    g.events.on("hit", (a, shooter) => {
      if (shooter === g.player.a) g.stats.hits++;
    });
    g.events.on("death", (a, killer) => (client ? onDeathClient : onDeath)(g, a, killer));
    if (!client) g.events.on("impact", (x, y, m, b) => propHit(g, x, y, b));
    g.index.rebuild(g.actors);
  }
  function planHostiles(g) {
    const W = g.world, D2 = g.D;
    {
      const keep = { recluta: 0.3, veterano: 0.45, elite: 1 }[g.diff] ?? 0.45;
      if (keep < 1) {
        const cells = {};
        for (const s of D2.spawns) (cells[s.sq] = cells[s.sq] || []).push(s);
        const out = [];
        for (const k in cells) {
          const L = cells[k], n = Math.max(1, Math.round(L.length * keep));
          const ord = L.filter((s) => s.role === "leader").concat(L.filter((s) => s.role !== "leader"));
          out.push(...ord.slice(0, n));
        }
        D2.spawns = D2.spawns.filter((s) => out.includes(s));
      }
    }
    {
      const NP = { recluta: 2, veterano: 3, elite: 4 }[g.diff] ?? 3, SZ = g.diff === "elite" ? [3, 3] : g.diff === "recluta" ? [2, 2] : [2, 3];
      let h = (g.seed || 1) * 2654435761 + (g.diff || "").length * 97 >>> 0;
      const rr2 = () => (h = Math.imul(h ^ h >>> 15, 2246822507) + 2654435769 >>> 0) / 4294967296;
      const st0 = D2.start, ok = (x, y) => {
        const i = W.idx(x, y);
        return i >= 0 && !W.bid[i] && W.nav[W.navCell(x, y)] && Math.hypot(x - st0.x, y - st0.y) > 60 && !(Math.hypot(x - st0.x, y - st0.y) < 115 && W.los(x, y, 1.5, st0.x, st0.y, 1.5));
      };
      const pick = (fx, fy, r0, r1) => {
        for (let t = 0; t < 300; t++) {
          const x = fx === null ? 6 + rr2() * (W.wm - 12) : fx + Math.cos(rr2() * 6.283) * (r0 + rr2() * (r1 - r0)), y = fx === null ? 6 + rr2() * (W.hm - 12) : fy + Math.sin(rr2() * 6.283) * (r0 + rr2() * (r1 - r0));
          if (ok(x, y)) return [x, y];
        }
        return null;
      };
      const used = [];
      for (let p = 0; p < NP; p++) {
        let s0 = null;
        for (let t = 0; t < 20 && !s0; t++) {
          const c = pick(null);
          if (c && used.every((u) => Math.hypot(u[0] - c[0], u[1] - c[1]) > 40)) s0 = c;
        }
        if (!s0) continue;
        used.push(s0);
        const wp = [s0];
        for (let k = 0; k < 4; k++) {
          const n2 = pick(wp[wp.length - 1][0], wp[wp.length - 1][1], 22, 42);
          if (n2) wp.push(n2);
        }
        if (wp.length < 3) continue;
        const route = [];
        for (let k = 0; k < wp.length; k++) {
          const A = wp[k], B = wp[(k + 1) % wp.length], P = W.findPath(A[0], A[1], B[0], B[1], 4e5);
          if (!P) continue;
          for (const q of P) {
            const qx = q[0] ?? q.x, qy = q[1] ?? q.y;
            const L = route[route.length - 1];
            if (!L || Math.hypot(L[0] - qx, L[1] - qy) > 4) route.push([qx, qy]);
          }
        }
        if (route.length < 4) continue;
        const n = SZ[0] + Math.floor(rr2() * (SZ[1] - SZ[0] + 1)), sq = "Patrulla " + (p + 1);
        for (let m = 0; m < n; m++) D2.spawns.push({ sq, x: route[0][0] - m * 1.3, y: route[0][1] + (m % 2 ? 0.6 : -0.6), dir: 0, wpn: rr2() < 0.65 ? "akm" : "ak74", st: "patrol", route, pl: m, role: m === 0 ? "leader" : void 0 });
      }
    }
    const bySq = {};
    for (const s of D2.spawns) (bySq[s.sq] = bySq[s.sq] || []).push(s);
    for (const k in bySq) {
      const L = bySq[k];
      if (!L.some((s) => s.role === "leader")) {
        const c = L.find((s) => s.mount === void 0 && s.wpn !== "pkm" && s.wpn !== "svd");
        if (c) c.role = "leader";
      }
    }
    for (const k in bySq) {
      const L = bySq[k].filter((s) => s.mount === void 0 && !s.role && (s.wpn === "akm" || s.wpn === "ak74"));
      if (bySq[k].length >= 4 && L[0]) {
        L[0].wpn = "rpk";
        L[0].role = "gunner";
      }
      if (bySq[k].length >= 5 && L[1]) {
        L[1].role = "rpg";
        L[1].wpn = "akm";
        L[1].extra = "rpg7";
      }
    }
  }
  function propHit(g, x, y, b) {
    const W = g.world, i = W.idx(x + b.dx * 0.08, y + b.dy * 0.08);
    if (i < 0) return;
    const k = g.cellProp[i];
    if (k < 0) return;
    const p = g.D.props[k];
    if (p.hp <= 0) return;
    p.hp--;
    if (p.hp > 0) return;
    breakProp(g, k);
    g.noise(p.x, p.y, 14, "impact", b.owner, b);
    g.net?.send({ t: "prop", k });
  }
  function breakProp(g, k, quiet) {
    const W = g.world, p = g.D.props[k];
    if (!p || p.broken) return;
    p.broken = true;
    p.hp = 0;
    g.brokenProps.push(k);
    removeProp(W, p);
    for (const c of p.cells) g.cellProp[c] = -1;
    const r = Math.max(p.def.w, p.def.d);
    W.changed(p.x - r, p.y - r, p.x + r, p.y + r);
    g.events.emit("propBroken", p);
    if (quiet) return;
    for (let n = 0; n < 2; n++) g.fx.impact(p.x, p.y, 0.4, "wood", 9069632, 0, 0, false);
    g.audio.foley("crate_break", p.x, p.y, 1);
  }
  function breakGlass(g, ci, fromNet, quiet) {
    const W = g.world, gw = W.gw;
    if (!(W.flag[ci] & F_GLASS)) return;
    if (g.net) {
      if (!g.net.isHost && !fromNet) return;
      if (g.net.isHost) g.net.send({ t: "glass", ci });
    }
    g.brokenGlass.add(ci);
    const q = [ci], seen = /* @__PURE__ */ new Set([ci]);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    while (q.length && seen.size < 260) {
      const c = q.pop(), cx = c % gw, cy = c / gw | 0;
      W.flag[c] &= ~F_GLASS;
      x0 = Math.min(x0, cx);
      y0 = Math.min(y0, cy);
      x1 = Math.max(x1, cx);
      y1 = Math.max(y1, cy);
      for (const n of [c - 1, c + 1, c - gw, c + gw]) if (n >= 0 && n < W.n && !seen.has(n) && W.flag[n] & F_WIN && W.flag[n] & F_GLASS) {
        seen.add(n);
        q.push(n);
      }
    }
    const bx0 = x0 / 8, by0 = y0 / 8, bx1 = (x1 + 1) / 8, by1 = (y1 + 1) / 8;
    W.rect(bx0 - 0.9, by0 - 0.9, bx1 + 0.9, by1 + 0.9, (i) => {
      if (!W.block[i]) W.debris[i] = 1;
    });
    W.changed(bx0, by0, bx1, by1);
    if (quiet) return;
    g.fx.glassBreak(bx0, by0, bx1, by1);
    g.audio.foley("glass_break", (bx0 + bx1) / 2, (by0 + by1) / 2, 1.2);
    g.noise((bx0 + bx1) / 2, (by0 + by1) / 2, 28, "glass", null);
  }
  function over(g, delay, win, why) {
    if (g.overT) return;
    g.overT = true;
    g.later(delay, () => g.events.emit("over", win, why));
  }
  function checkEnd(g) {
    if (g.net && g.net.isHost && g.humans.every((h) => !h.alive || h.gone)) over(g, 3.2, false, "Han ca\xEDdo todos los operadores.");
  }
  function onDeath(g, a, killer) {
    g.loot.body(a);
    const alive = g.squad.filter((q) => q.a.alive), name = a.human && g.net ? g.net.nameOf(a) : "";
    if (a === g.player.a) {
      a.deathT = g.time;
      if (!g.net) {
        over(g, 3.2, false);
        return;
      }
      g.hud?.toast("Has ca\xEDdo. Sigues la operaci\xF3n con tus compa\xF1eros.");
      checkEnd(g);
      return;
    }
    if (a.human) {
      g.hud?.toast(`${name} ha ca\xEDdo`);
      if (alive.length) alive[0].callout(`\xA1${name} ha ca\xEDdo!`, "man_down");
      checkEnd(g);
      return;
    }
    if (a.team === 0) {
      const m = g.squad.find((q) => q.a === a);
      if (m && alive.length) alive[0].callout(`\xA1${m.name} ha ca\xEDdo!`, "man_down");
      if (killer && killer.team === 1) {
        const k = g.hostiles.find((h) => h.a === killer);
        if (k) g.later(srnd(0.6, 1.4), () => k.say("taunt", 0.7));
      } else if (m) g.hud?.toast(`${m.name} ha ca\xEDdo`);
      return;
    }
    if (killer === g.player.a) g.player.kills++;
    if (!(a.lastHit && a.lastHit.part === "head") && S.next() < 0.75) g.audio?.speak("qaliri", "death", a.x, a.y, a.id % 8);
    {
      const by = g.hostiles.filter((h) => h.a.alive && h.a !== a && !h.a.downed && dist(h.a.x, h.a.y, a.x, a.y) < 18 && g.world.los(h.a.x, h.a.y, 1.5, a.x, a.y, 0.6));
      const w = by[S.next() * by.length | 0];
      if (w) g.later(srnd(0.4, 1.2), () => {
        if (w.a.alive) {
          w.voiceT = 0;
          w.say("man_down", 0.75);
        }
      });
    }
    {
      const sm = g.squad.find((q) => q.a === killer);
      if (sm && S.next() < 0.55) {
        const txt = ["\xA1Abatido!", "Uno menos.", "Lo tengo."][S.next() * 3 | 0];
        g.later(srnd(0.5, 1.2), () => sm.a.alive && sm.callout(txt, "target_down"));
      }
    }
    for (const ai of g.hostiles) if (ai.a.alive && dist(ai.a.x, ai.a.y, a.x, a.y) < 22) {
      ai.morale -= 0.18;
      if (ai.state === "idle" || ai.state === "patrol") {
        ai.set("alert");
        ai.alertGoal = { x: a.x, y: a.y };
      }
    }
    if (g.hostiles.every((x) => !x.a.alive)) over(g, 2.6, true);
  }
  function onDeathClient(g, a, killer) {
    const me = g.player.a;
    if (a === me) {
      a.deathT = g.time;
      g.hud?.toast("Has ca\xEDdo. Sigues la operaci\xF3n con tus compa\xF1eros.");
      return;
    }
    if (a.team === 1 && killer === me) g.player.kills++;
    if (a.human) g.hud?.toast(`${g.net.nameOf(a)} ha ca\xEDdo`);
  }
  var ORDER_ACK = { clear: "Entramos a limpiarlo.", follow: "\xA1Recibido, te seguimos!", hold: "Mantenemos posici\xF3n.", move: "Moviendo a la posici\xF3n.", suppress: "\xA1Fuego de supresi\xF3n!", regroup: "\xA1Reagrupando contigo!" };
  function issueOrder(g, type, wx, wy, by) {
    const sq = g.squad.filter((m) => m.a.alive);
    if (!sq.length) return;
    const lead = sq.find((m) => !m.a.downed) || sq[0];
    const say = (txt, sit) => {
      g.later(0.75, () => lead.a.alive && lead.callout(txt, sit));
    };
    for (const m of sq) m.command(type, wx, wy, by);
    if (type === "roe") say(sq[0].roe === "free" ? "Fuego libre." : "Alto el fuego, solo si nos disparan.", sq[0].roe === "free" ? "roe_free" : "roe_hold");
    else say(ORDER_ACK[type] || "", type === "clear" ? "ack_move" : "ack_" + type);
  }
  function updateMark(g) {
    const M = g.mark;
    if (!M || g.net && !g.net.isHost) return;
    if (M.actor) {
      const a = M.actor;
      if (!a.alive) {
        g.mark = null;
        return;
      }
      if (a._vis || g.squad.some((m) => m.a.alive && m.tgt === a && m.visible)) {
        M.x = a.x;
        M.y = a.y;
        M.seen = g.time;
      }
    }
    if (g.time - M.seen > 30) g.mark = null;
  }
  function sunVis(g, x, y, z) {
    const s = g.env.sun, h = Math.hypot(s[0], s[1]), dx = s[0] / h, dy = s[1] / h, tE = s[2] / h, W = g.world;
    for (let t = 0.2; t < 16; t += 0.12) {
      const zz = z + t * tE;
      if (zz > 7.5) return 1;
      const i = W.idx(x + dx * t, y + dy * t);
      if (i < 0) return 1;
      const m = W.solidAt(i, zz);
      if (m && SMP[m].opq) return 0;
    }
    return 1;
  }
  function light(g, a, z) {
    a.indoor = g.world.indoor(a.x, a.y);
    a.sunlit = g.night || a === g.player.a && a.indoor ? 0 : sunVis(g, a.x, a.y, z);
    let l = 0;
    if (g.night) for (const L of g.lights) {
      const d = dist(L.x, L.y, a.x, a.y);
      if (d < L.r) l += (1 - d / L.r) ** 2 * L.int * 0.8;
    }
    a.lampLight = l;
  }
  function perceive(g, dt) {
    const V2 = g.viewer && !g.viewer.gone ? g.viewer : g.player.a, W = g.world;
    g.visT = (g.visT || 0) - dt;
    if (g.visT <= 0) {
      g.visT = 0.05;
      for (const h of g.hostiles) {
        const a = h.a;
        a._vis = V2.alive && dist(a.x, a.y, V2.x, V2.y) < 62 && (W.los(V2.lx, V2.ly, V2.eyeZ, a.lx, a.ly, a.height - 0.15) || W.los(V2.lx, V2.ly, V2.eyeZ, a.x, a.y, Math.max(0.3, a.torsoZ)));
        if (a._vis && !a.alive) a._seenDead = true;
      }
    }
    g.lightT = (g.lightT || 0) - dt;
    if (g.lightT <= 0) {
      g.lightT = 0.22;
      const me = g.player.a;
      light(g, me, 1.2);
      for (const a of g.actors) if (a !== me && S.next() < 0.3) light(g, a, 1);
    }
    const client = g.net && !g.net.isHost;
    if (!client) for (const h of g.hostiles) h.a._torchOn = h.a.alive && h.a.torch && h.state !== "idle" && h.state !== "patrol";
    else for (const h of g.hostiles) if (!h.a.alive) h.a._torchOn = false;
  }
  function stepWorld(g, dt, inp2) {
    g.time += dt;
    resetPathBudget();
    g.index?.rebuild(g.actors);
    g.player.update(dt, inp2);
    if (g.net) {
      g.net.update(dt);
      g.index?.rebuild(g.actors);
    }
    g.onInput?.();
    updateMark(g);
    for (const ai of g.ai) ai.update(dt);
    for (const k in g.squads) g.squads[k].update(dt);
    g.fsq?.update(dt);
    for (let i = g.timers.length - 1; i >= 0; i--) if (g.time >= g.timers[i].t) {
      const T3 = g.timers[i];
      g.timers.splice(i, 1);
      T3.f();
    }
    g.ballistics.update(dt);
    g.explosives.update(dt);
    g.doors.update(dt);
    g.flashT = Math.max(0, (g.flashT || 0) - dt);
    for (const M of g.emplacements) M.update(dt);
    for (const a of g.actors) {
      a.litT = Math.max(0, a.litT - dt);
      a.hitDirT = Math.max(0, a.hitDirT - dt);
    }
    perceive(g, dt);
  }

  // js/audio/field.js
  var SRC = `const K = ${fieldKernel.toString()}; let air, nw, nh, hp, hf;
onmessage = (e) => { const m = e.data; if (m.air) { air = m.air; nw = m.nw; nh = m.nh; if (!hp) { hp = new Int32Array(nw * nh * 2); hf = new Float32Array(nw * nh * 2); } }
  const D = m.D || new Float32Array(nw * nh), P = m.P || new Int32Array(nw * nh); K(air, nw, nh, m.x, m.y, D, P, hp, hf); postMessage({ D, P, x: m.x, y: m.y }, [D.buffer, P.buffer]); };`;
  var FieldRunner = class {
    constructor(W, usaHilo = true) {
      this.W = W;
      this.busy = false;
      this.v = -1;
      this.spare = null;
      this.n = { hilo: 0, aqui: 0, evitados: 0 };
      this.w = null;
      if (usaHilo) try {
        const u = URL.createObjectURL(new Blob([SRC], { type: "text/javascript" }));
        this.w = new Worker(u);
        URL.revokeObjectURL(u);
        this.w.onmessage = (e) => this.got(e.data);
        this.w.onerror = (e) => {
          e.preventDefault?.();
          this.drop("no disponible");
        };
      } catch (e) {
        this.w = null;
      }
    }
    drop(why) {
      if (!this.w) return;
      console.info("Campo ac\xFAstico en el hilo principal: hilo " + why);
      this.w.terminate();
      this.w = null;
      this.busy = false;
    }
    got(m) {
      const W = this.W;
      this.busy = false;
      this.n.hilo++;
      this.spare = W.sDist ? { D: W.sDist, P: W.sPar } : null;
      W.sDist = m.D;
      W.sPar = m.P;
      W.sfOrigin = [m.x, m.y];
      W._sh = W._shf = null;
    }
    // las pilas de trabajo del cálculo directo ya no hacen falta (6,5 MB)
    // ¿hace falta recalcular? Si el oyente se ha movido, o si ha cambiado el aire en algún sitio que le llegue
    stale(x, y) {
      const W = this.W, o = this.asked;
      if (!o || Math.hypot(x - o.x, y - o.y) > 0.6) return true;
      if (o.v === W.airMods.length) return false;
      for (let i = o.v; i < W.airMods.length; i++) {
        const r = W.airMods[i], dx = Math.max(r[0] - o.x, 0, o.x - r[2]), dy = Math.max(r[1] - o.y, 0, o.y - r[3]);
        if (dx * dx + dy * dy < FIELD_R * FIELD_R) return true;
      }
      o.v = W.airMods.length;
      this.n.evitados++;
      return false;
    }
    run(x, y) {
      const W = this.W, now2 = performance.now();
      if (this.busy) {
        if (now2 - this.t0 < 3e3) return;
        this.drop("sin respuesta");
      }
      this.asked = { x, y, v: W.airMods.length };
      if (!this.w || !W.sDist) {
        W.soundField(x, y);
        this.n.aqui++;
        return;
      }
      const m = { x, y }, tr = [];
      if (this.v !== W.airMods.length) {
        this.v = W.airMods.length;
        m.air = W.air.slice();
        m.nw = W.nw;
        m.nh = W.nh;
        tr.push(m.air.buffer);
      }
      if (this.spare) {
        m.D = this.spare.D;
        m.P = this.spare.P;
        tr.push(m.D.buffer, m.P.buffer);
        this.spare = null;
      }
      this.busy = true;
      this.t0 = now2;
      this.w.postMessage(m, tr);
    }
  };

  // js/audio/dsp.js
  var Biquad = class {
    constructor(type, f, q, sr, gdb = 0) {
      this.z1 = this.z2 = this.x1 = this.x2 = 0;
      this.set(type, f, q, sr, gdb);
    }
    set(type, f, q, sr, gdb = 0) {
      f = Math.min(Math.max(f, 10), sr * 0.49);
      const w = 2 * Math.PI * f / sr, cs = Math.cos(w), sn2 = Math.sin(w), al = sn2 / (2 * q), A = Math.pow(10, gdb / 40);
      let b0, b1, b2, a0, a1, a2;
      switch (type) {
        case "lp":
          b0 = (1 - cs) / 2;
          b1 = 1 - cs;
          b2 = b0;
          a0 = 1 + al;
          a1 = -2 * cs;
          a2 = 1 - al;
          break;
        case "hp":
          b0 = (1 + cs) / 2;
          b1 = -(1 + cs);
          b2 = b0;
          a0 = 1 + al;
          a1 = -2 * cs;
          a2 = 1 - al;
          break;
        case "bp":
          b0 = al;
          b1 = 0;
          b2 = -al;
          a0 = 1 + al;
          a1 = -2 * cs;
          a2 = 1 - al;
          break;
        case "peak":
          b0 = 1 + al * A;
          b1 = -2 * cs;
          b2 = 1 - al * A;
          a0 = 1 + al / A;
          a1 = -2 * cs;
          a2 = 1 - al / A;
          break;
        case "ls": {
          const s = 2 * Math.sqrt(A) * al;
          b0 = A * (A + 1 - (A - 1) * cs + s);
          b1 = 2 * A * (A - 1 - (A + 1) * cs);
          b2 = A * (A + 1 - (A - 1) * cs - s);
          a0 = A + 1 + (A - 1) * cs + s;
          a1 = -2 * (A - 1 + (A + 1) * cs);
          a2 = A + 1 + (A - 1) * cs - s;
          break;
        }
        default: {
          const s = 2 * Math.sqrt(A) * al;
          b0 = A * (A + 1 + (A - 1) * cs + s);
          b1 = -2 * A * (A - 1 + (A + 1) * cs);
          b2 = A * (A + 1 + (A - 1) * cs - s);
          a0 = A + 1 - (A - 1) * cs + s;
          a1 = 2 * (A - 1 - (A + 1) * cs);
          a2 = A + 1 - (A - 1) * cs - s;
        }
      }
      this.b0 = b0 / a0;
      this.b1 = b1 / a0;
      this.b2 = b2 / a0;
      this.a1 = a1 / a0;
      this.a2 = a2 / a0;
    }
    p(x) {
      const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.z1 - this.a2 * this.z2;
      this.x2 = this.x1;
      this.x1 = x;
      this.z2 = this.z1;
      this.z1 = y;
      return y;
    }
    run(a, s = 0, e = a.length) {
      for (let i = s; i < e; i++) a[i] = this.p(a[i]);
      return a;
    }
  };
  var filt = (a, type, f, q, sr, g) => new Biquad(type, f, q, sr, g).run(a);
  var f32 = (n) => new Float32Array(Math.max(1, n | 0));
  function white(n, r) {
    const a = f32(n);
    for (let i = 0; i < n; i++) a[i] = r.next() * 2 - 1;
    return a;
  }
  function pink(n, r) {
    const a = f32(n);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = r.next() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      a[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    return a;
  }
  function brown(n, r) {
    const a = f32(n);
    let l = 0;
    for (let i = 0; i < n; i++) {
      l = (l + 0.02 * (r.next() * 2 - 1)) / 1.02;
      a[i] = l * 3.5;
    }
    return a;
  }
  function env(a, sr, att, tau, start = 0, hold = 0) {
    const s = start * sr | 0, at = Math.max(1, att * sr), h = hold * sr;
    for (let i = 0; i < a.length; i++) {
      const k = i - s;
      let e = 0;
      if (k >= 0) e = k < at ? k / at : k < at + h ? 1 : Math.exp(-(k - at - h) / (tau * sr));
      a[i] *= e;
    }
    return a;
  }
  function sat(a, drive) {
    const n = Math.tanh(drive);
    for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * drive) / n;
    return a;
  }
  function add(dst, src, off = 0, g = 1) {
    const o = off | 0;
    for (let i = 0; i < src.length; i++) {
      const j = i + o;
      if (j >= 0 && j < dst.length) dst[j] += src[i] * g;
    }
    return dst;
  }
  function gain(a, g) {
    for (let i = 0; i < a.length; i++) a[i] *= g;
    return a;
  }
  function norm(a, pk = 0.95) {
    let m = 0;
    for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i]));
    if (m > 0) gain(a, pk / m);
    return a;
  }
  function normPair(L, R2, pk = 0.95) {
    let m = 0;
    for (let i = 0; i < L.length; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R2[i]));
    if (m > 0) {
      gain(L, pk / m);
      gain(R2, pk / m);
    }
  }
  function fade(a, sr, inS = 1e-3, outS = 0.01) {
    const fi = inS * sr, fo = outS * sr, n = a.length;
    for (let i = 0; i < fi && i < n; i++) a[i] *= i / fi;
    for (let i = 0; i < fo && i < n; i++) a[n - 1 - i] *= i / fo;
    return a;
  }
  function modal(n, sr, modes, r, start = 0) {
    if (typeof n !== "number") n = n.length;
    const a = f32(n), s = start * sr | 0;
    for (const m of modes) {
      const w = 2 * Math.PI * m.f / sr, d = Math.exp(-1 / (m.d * sr));
      let amp = m.a, ph = r.next() * 6.28;
      for (let i = s; i < n; i++) {
        a[i] += Math.sin(ph) * amp;
        ph += w;
        amp *= d;
        if (amp < 1e-5) break;
      }
    }
    return a;
  }
  var rndModes = (r, k, f0, f1, d0, d1, a0 = 0.3, a1 = 1) => Array.from({ length: k }, () => ({ f: r.range(f0, f1), d: r.range(d0, d1), a: r.range(a0, a1) / k }));
  function grains(n, sr, r, count, t0, t1, shape, fn) {
    if (typeof n !== "number") n = n.length;
    const a = f32(n);
    for (let k = 0; k < count; k++) {
      const u = r.next(), t = t0 + (t1 - t0) * (shape === "exp" ? -Math.log(1 - u * 0.97) / 3.5 : u);
      const g = fn(k), s = t * sr | 0;
      for (let i = 0; i < g.length; i++) if (s + i < n) a[s + i] += g[i];
    }
    return a;
  }
  function grain(sr, r, dur, f, q, amp) {
    const n = Math.max(8, dur * sr | 0), g = white(n, r);
    filt(g, "bp", f, q, sr);
    for (let i = 0; i < n; i++) g[i] *= amp * Math.sin(Math.PI * i / n) ** 2;
    return g;
  }
  function sweep(n, sr, f0, f1, tau, amp, start = 0, shape = "exp") {
    if (typeof n !== "number") n = n.length;
    const a = f32(n), s = start * sr | 0;
    let ph = 0;
    for (let i = s; i < n; i++) {
      const t = (i - s) / sr, f = shape === "exp" ? f1 + (f0 - f1) * Math.exp(-t / (tau * 0.6)) : f0 + (f1 - f0) * Math.min(1, t / tau);
      ph += 2 * Math.PI * f / sr;
      a[i] += Math.sin(ph) * amp * Math.exp(-t / tau);
    }
    return a;
  }
  function nwave(n, sr, durMs, amp, start = 0) {
    if (typeof n !== "number") n = n.length;
    const a = f32(n), s = start * sr | 0, d = Math.max(2, durMs / 1e3 * sr);
    for (let i = 0; i < d + 6 && s + i < n; i++) {
      const k = i / d;
      a[s + i] += amp * (i < 2 ? i / 2 : k <= 1 ? 1 - 2 * k : -Math.exp(-(i - d) / 2));
    }
    return a;
  }
  function am(a, sr, f, depth, r, jitter = 0) {
    let ph = r.next() * 6.28;
    for (let i = 0; i < a.length; i++) {
      ph += 2 * Math.PI * f * (1 + jitter * Math.sin(i / sr * 1.7)) / sr;
      a[i] *= 1 - depth * (0.5 + 0.5 * Math.sin(ph));
    }
    return a;
  }

  // js/audio/bank.js
  var MANIFEST = {};
  var GP = {
    m4: { nw: 0.9, crack: 3200, body: [[640, 1.2, 1], [1450, 1.1, 0.75], [3e3, 0.9, 0.45]], tau: 0.03, drive: 2.6, th: [150, 52], thT: 0.07, thG: 0.85, sz: 0.55, mech: [2150, 3650, 5300, 7600], mdel: 0.024, mg: 0.05, tail: 0.32, len: 1, dl: 950 },
    akm: { nw: 1.2, crack: 2300, body: [[430, 1.3, 1], [1050, 1.1, 0.8], [2300, 0.9, 0.5]], tau: 0.044, drive: 3.2, th: [118, 40], thT: 0.09, thG: 1.15, sz: 0.4, mech: [1500, 2750, 4150, 6300], mdel: 0.03, mg: 0.07, tail: 0.42, len: 1.15, dl: 750 },
    ak74: { nw: 1, crack: 2900, body: [[560, 1.2, 1], [1300, 1.1, 0.78], [2750, 0.9, 0.5]], tau: 0.037, drive: 2.9, th: [130, 46], thT: 0.08, thG: 1, sz: 0.5, mech: [1650, 2900, 4300, 6600], mdel: 0.029, mg: 0.065, tail: 0.38, len: 1.1, dl: 850 },
    pkm: { nw: 1.3, crack: 1900, body: [[370, 1.3, 1], [900, 1.1, 0.85], [2050, 0.9, 0.5]], tau: 0.055, drive: 3.6, th: [100, 36], thT: 0.11, thG: 1.3, sz: 0.4, mech: [1250, 2350, 3850], mdel: 0.035, mg: 0.08, tail: 0.5, len: 1.25, dl: 650 },
    dshk: { nw: 1.9, crack: 1250, body: [[260, 1.4, 1], [640, 1.15, 0.9], [1500, 0.9, 0.55]], tau: 0.085, drive: 4.4, th: [68, 27], thT: 0.17, thG: 1.9, sz: 0.3, mech: [880, 1650, 2850], mdel: 0.05, mg: 0.11, tail: 0.8, len: 1.55, dl: 430 },
    // escopeta del 12: estampido grave y largo, sin chasquido supersónico (perdigones subsónicos a distancia)
    m1014: { nw: 1.5, crack: 1500, body: [[300, 1.3, 1], [800, 1.1, 0.85], [1800, 0.9, 0.5]], tau: 0.06, drive: 3.8, th: [90, 32], thT: 0.12, thG: 1.5, sz: 0.35, mech: [1300, 2400, 3900], mdel: 0.06, mg: 0.09, tail: 0.55, len: 1.25, dl: 600 },
    g19: { nw: 0.6, crack: 3700, body: [[820, 1.2, 1], [1950, 1.1, 0.7], [3900, 0.9, 0.4]], tau: 0.021, drive: 2.2, th: [185, 70], thT: 0.05, thG: 0.55, sz: 0.4, mech: [2850, 4650, 6950], mdel: 0.012, mg: 0.09, tail: 0.24, len: 0.85, dl: 1300 }
  };
  function gunCore(sr, r, p, n) {
    const a = f32(n);
    add(a, nwave(n, sr, p.nw, 1, 5e-4));
    const ck = white(4e-3 * sr | 0, r);
    filt(ck, "hp", p.crack, 0.7, sr);
    env(ck, sr, 1e-4, 7e-4);
    add(a, ck, 5e-4 * sr, 0.85);
    add(a, sweep(n, sr, p.th[0] * r.range(0.95, 1.05), p.th[1], p.thT, p.thG, 8e-4));
    const lo = brown(0.32 * sr | 0, r);
    filt(lo, "lp", 230, 0.7, sr);
    env(lo, sr, 1e-3, p.thT * 1.2);
    add(a, lo, 0, p.thG * 0.9);
    add(a, modal(n, sr, p.mech.map((f) => ({ f: f * r.range(0.96, 1.04), d: r.range(0.015, 0.05), a: p.mg })), r, p.mdel + r.range(0, 4e-3)));
    const th = white(0.03 * sr | 0, r);
    filt(th, "bp", 380, 1.4, sr);
    env(th, sr, 1e-3, 8e-3);
    add(a, th, (p.mdel + 4e-3) * sr, p.mg * 1.6);
    return a;
  }
  function gunBody(sr, r, p, n) {
    const a = f32(n), bn = pink(0.4 * sr | 0, r), body = f32(bn.length);
    for (const [f, q, g] of p.body) {
      const t = Float32Array.from(bn);
      filt(t, "bp", f * r.range(0.94, 1.06), q, sr);
      add(body, t, 0, g * 3.2);
    }
    env(body, sr, 4e-4, p.tau * r.range(0.9, 1.15));
    sat(body, p.drive);
    add(a, body, 6e-4 * sr, 0.95);
    const sz = white(0.12 * sr | 0, r);
    filt(sz, "hp", 4200, 0.7, sr);
    env(sz, sr, 3e-4, 0.018);
    add(a, sz, 8e-4 * sr, p.sz);
    const tl = pink(n, r);
    filt(tl, "lp", 1700, 0.6, sr);
    filt(tl, "hp", 90, 0.6, sr);
    env(tl, sr, 8e-3, p.tail);
    add(a, tl, 4e-3 * sr, 0.2);
    return a;
  }
  function gunClose(sr, r, p) {
    const n = p.len * sr | 0, core = gunCore(sr, r, p, n);
    const L = gunBody(sr, r, p, n), R2 = gunBody(sr, r, p, n);
    add(L, core);
    add(R2, core);
    for (const ch of [L, R2]) {
      const e = Float32Array.from(ch.subarray(0, 0.07 * sr | 0));
      filt(e, "lp", 2800, 0.7, sr);
      add(ch, e, (5e-3 + r.next() * 4e-3) * sr, 0.22);
      add(ch, e, (0.03 + r.next() * 0.03) * sr, 0.1);
    }
    normPair(L, R2, 0.97);
    fade(L, sr, 0, 0.06);
    fade(R2, sr, 0, 0.06);
    return [L, R2];
  }
  function gunDistant(sr, r, p) {
    const n = 3.2 * sr | 0, a = f32(n);
    const b = pink(0.5 * sr | 0, r);
    filt(b, "bp", p.body[0][0] * 0.9, 0.9, sr);
    env(b, sr, 2e-3, p.tau * 2.4);
    sat(b, 2);
    filt(b, "lp", p.dl, 0.7, sr);
    add(a, b, 0, 1);
    add(a, sweep(n, sr, p.th[0] * 0.8, p.th[1] * 0.85, p.thT * 2.2, p.thG * 0.9, 2e-3));
    const rum = brown(n, r);
    filt(rum, "lp", 320, 0.7, sr);
    env(rum, sr, 0.03, 0.85);
    am(rum, sr, 3.2, 0.5, r, 0.4);
    add(a, rum, 0, 0.55);
    const L = Float32Array.from(a), R2 = Float32Array.from(a);
    let g = 0.55, t = 0.1;
    for (let k = 0; k < 6; k++) {
      t += r.range(0.07, 0.25);
      const e = Float32Array.from(a.subarray(0, 0.6 * sr | 0));
      filt(e, "lp", p.dl * 0.8 / (1 + k * 0.4), 0.7, sr);
      const side = r.next();
      add(L, e, t * sr, g * (0.4 + side * 0.6));
      add(R2, e, (t + r.range(0, 0.012)) * sr, g * (1 - side * 0.6));
      g *= 0.68;
    }
    normPair(L, R2, 0.9);
    fade(L, sr, 0, 0.3);
    fade(R2, sr, 0, 0.3);
    return [L, R2];
  }
  function crack(sr, r) {
    const n = 0.4 * sr | 0, a = nwave(n, sr, r.range(0.22, 0.38), 1, 1e-3);
    filt(a, "hp", 800, 0.7, sr);
    const s = white(4e-3 * sr | 0, r);
    filt(s, "hp", 2600, 0.8, sr);
    env(s, sr, 1e-4, 6e-4);
    add(a, s, 1e-3 * sr, 0.7);
    const z = white(0.12 * sr | 0, r);
    filt(z, "bp", r.range(1800, 2600), 1.1, sr);
    env(z, sr, 4e-3, 0.03);
    add(a, z, 2e-3 * sr, 0.22);
    const sl = Float32Array.from(a.subarray(0, 0.03 * sr | 0));
    filt(sl, "lp", 2400, 0.7, sr);
    add(a, sl, r.range(0.012, 0.03) * sr, 0.35);
    add(a, sl, r.range(0.05, 0.11) * sr, 0.15);
    norm(a, 0.97);
    return fade(a, sr, 0, 0.05);
  }
  function whiz(sr, r) {
    const n = 0.32 * sr | 0, a = white(n, r), bq = new Biquad("bp", 1600, 4, sr);
    for (let i = 0; i < n; i++) {
      if (i % 64 === 0) bq.set("bp", 1700 * Math.exp(-i / sr * 5) + 450, 4, sr);
      a[i] = bq.p(a[i]);
      const t = i / n;
      a[i] *= Math.sin(Math.PI * Math.min(1, t * 1.6)) ** 2;
    }
    return norm(a, 0.8);
  }
  function ricochet(sr, r) {
    const dur = r.range(0.45, 0.95), n = dur * sr | 0, a = f32(n);
    const f0 = r.range(2200, 4800), f1 = f0 * r.range(0.28, 0.45), vib = r.range(6, 16), tum = r.range(25, 70), td = r.range(0.2, 0.45);
    let ph = 0;
    const bq = new Biquad("bp", f0, 6, sr), nz = white(n, r);
    for (let i = 0; i < n; i++) {
      const t = i / sr, f = (f1 + (f0 - f1) * Math.exp(-t / (dur * 0.45))) * (1 + 0.015 * Math.sin(2 * Math.PI * vib * t));
      ph += 2 * Math.PI * f / sr;
      const e = Math.min(1, t / 8e-3) * Math.exp(-t / (dur * 0.42)) * (1 - td * (0.5 + 0.5 * Math.sin(2 * Math.PI * tum * t)));
      if (i % 64 === 0) bq.set("bp", f, 6, sr);
      a[i] = (Math.sin(ph) + 0.25 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph)) * e * 0.55 + bq.p(nz[i]) * e * 1.6;
    }
    const c = white(4e-3 * sr | 0, r);
    filt(c, "hp", 3e3, 0.7, sr);
    env(c, sr, 1e-4, 1e-3);
    add(a, c, 0, 1.2);
    add(a, modal(n, sr, rndModes(r, 5, 2500, 7e3, 0.01, 0.04, 0.5, 1), r));
    return fade(norm(a, 0.9), sr, 5e-4, 0.08);
  }
  function burst(sr, r, n, type, f, q, att, tau, g, at = 0) {
    const b = white(n, r);
    filt(b, type, f, q, sr);
    env(b, sr, att, tau);
    return [b, at * sr, g];
  }
  function mixAll(n, parts) {
    const a = f32(n);
    for (const [b, o, g] of parts) add(a, b, o, g);
    return a;
  }
  var DEB = (sr, r, n, cnt, t1, f0, f1, amp = 1) => grains(n, sr, r, cnt, 6e-3, t1, "exp", () => grain(sr, r, r.range(15e-4, 5e-3), r.range(f0, f1), r.range(1, 3), r.range(0.06, 0.45) * amp));
  function impact(kind, sr, r) {
    const n = 0.9 * sr | 0;
    let a;
    const crackP = (f, g) => burst(sr, r, 6e-3 * sr | 0, "hp", f, 0.8, 1e-4, 12e-4, g);
    switch (kind) {
      case "concrete":
      case "plaster":
      case "brick":
      case "asphalt": {
        const P = { concrete: [2600, 1150, 260, 55, 0.45, 2200, 7e3, 0.08], plaster: [2200, 950, 230, 60, 0.55, 1800, 6e3, 0.16], brick: [2300, 900, 220, 45, 0.4, 1600, 5500, 0.1], asphalt: [3e3, 1500, 240, 30, 0.3, 2500, 7500, 0.05] }[kind];
        a = mixAll(n, [[nwave(n, sr, 0.25, 0.6), 0, 1], crackP(P[0], 1), burst(sr, r, 0.05 * sr | 0, "bp", P[1] * r.range(0.9, 1.1), 1.1, 5e-4, 0.012, 1.1), burst(sr, r, 0.09 * sr | 0, "lp", P[2], 0.8, 1e-3, 0.025, 1.2), [DEB(sr, r, n, P[3], P[4], P[5], P[6]), 0, 1], burst(sr, r, 0.5 * sr | 0, "hp", 3500, 0.7, 0.01, 0.12, P[7], 4e-3)]);
        break;
      }
      case "adobe":
      case "sandbag":
        a = mixAll(n, [crackP(1800, kind === "adobe" ? 0.5 : 0.25), burst(sr, r, 0.12 * sr | 0, "lp", 300, 0.8, 1e-3, 0.035, 1.6), burst(sr, r, 0.05 * sr | 0, "bp", 700, 1, 5e-4, 0.015, 0.7), [DEB(sr, r, n, 70, 0.6, 700, 3200, 0.8), 0, 1], burst(sr, r, 0.6 * sr | 0, "hp", 2800, 0.7, 0.01, 0.18, 0.22)]);
        break;
      case "metal":
      case "metalDoor":
      case "vehicle":
      case "fence": {
        const k = kind === "fence" ? rndModes(r, 30, 1500, 6e3, 0.05, 0.2, 0.3, 1) : rndModes(r, kind === "vehicle" ? 16 : 22, kind === "metalDoor" ? 200 : 320, kind === "vehicle" ? 3200 : 4500, 0.05, kind === "metalDoor" ? 0.5 : 0.35, 0.3, 1);
        if (kind === "metal") k.push(...rndModes(r, 3, 85, 170, 0.25, 0.6, 0.3, 0.7));
        const m = modal(n, sr, k, r);
        norm(m, 0.9);
        a = mixAll(n, [[nwave(n, sr, 0.2, 0.7), 0, 1], crackP(3500, 0.9), [m, 0, kind === "fence" ? 0.6 : 0.85], burst(sr, r, 0.04 * sr | 0, "lp", 400, 0.8, 5e-4, 0.01, 0.6)]);
        if (kind === "fence") am(a, sr, 38, 0.6, r);
        if (kind === "vehicle") add(a, burst(sr, r, 0.05 * sr | 0, "bp", 1800, 3, 5e-4, 0.012, 0.6)[0], 0, 0.6);
        break;
      }
      case "wood":
        a = mixAll(n, [crackP(2e3, 0.8), [modal(n, sr, rndModes(r, 7, 160, 900, 0.02, 0.07, 0.5, 1), r), 0, 2.2], [DEB(sr, r, n, 30, 0.12, 1e3, 3500, 0.7), 0, 1], burst(sr, r, 0.06 * sr | 0, "bp", 420, 1.6, 5e-4, 0.02, 0.9)]);
        break;
      case "sand":
        a = mixAll(n, [burst(sr, r, 0.12 * sr | 0, "lp", 520, 0.8, 1e-3, 0.04, 1.4), [am(burst(sr, r, 0.4 * sr | 0, "hp", 3200, 0.7, 5e-3, 0.12, 1)[0], sr, 63, 0.7, r, 0.5), 0, 0.55], [DEB(sr, r, n, 10, 0.15, 1500, 4e3, 0.7), 0, 1]]);
        break;
      case "dirt":
        a = mixAll(n, [burst(sr, r, 0.12 * sr | 0, "lp", 400, 0.8, 1e-3, 0.035, 1.5), crackP(2500, 0.25), [DEB(sr, r, n, 16, 0.22, 800, 2600, 0.9), 0, 1], burst(sr, r, 0.3 * sr | 0, "hp", 2600, 0.7, 5e-3, 0.08, 0.2)]);
        break;
      case "tile":
        a = mixAll(n, [crackP(4e3, 1.1), burst(sr, r, 0.03 * sr | 0, "bp", 3600, 2, 2e-4, 6e-3, 0.8), [modal(n, sr, rndModes(r, 10, 1500, 6e3, 0.01, 0.04, 0.4, 1), r), 0, 1.2], [DEB(sr, r, n, 25, 0.3, 3e3, 9e3, 0.8), 0, 1]]);
        break;
      case "flesh":
        a = mixAll(n, [burst(sr, r, 0.12 * sr | 0, "lp", 520, 0.8, 1e-3, 0.045, 1.6), [am(burst(sr, r, 0.15 * sr | 0, "bp", 900, 2, 3e-3, 0.05, 1)[0], sr, 70, 0.8, r), 0, 0.6], [sweep(n, sr, 85, 55, 0.06, 0.8), 0, 1]]);
        break;
      case "plate":
        a = mixAll(n, [[modal(n, sr, rndModes(r, 10, 800, 4200, 0.05, 0.25, 0.4, 1), r), 0, 3], crackP(4500, 1), burst(sr, r, 0.15 * sr | 0, "lp", 220, 0.8, 1e-3, 0.06, 2.2)]);
        break;
      case "helmet":
        a = mixAll(n, [[modal(n, sr, rndModes(r, 8, 1200, 5200, 0.08, 0.4, 0.4, 1), r), 0, 3], crackP(5e3, 1), burst(sr, r, 0.08 * sr | 0, "lp", 300, 0.8, 1e-3, 0.03, 1.2)]);
        break;
      case "fabric":
        a = mixAll(n, [burst(sr, r, 0.08 * sr | 0, "lp", 420, 0.8, 1e-3, 0.02, 1.3), burst(sr, r, 0.2 * sr | 0, "bp", 2500, 0.7, 2e-3, 0.05, 0.3)]);
        break;
      case "foliage":
        a = mixAll(n, [[am(burst(sr, r, 0.4 * sr | 0, "bp", 3200, 0.7, 0.01, 0.12, 1)[0], sr, 23, 0.8, r, 0.8), 0, 0.9], burst(sr, r, 0.05 * sr | 0, "lp", 600, 0.8, 1e-3, 0.015, 0.4)]);
        break;
      case "plastic":
        a = mixAll(n, [burst(sr, r, 0.05 * sr | 0, "bp", 1800, 3, 3e-4, 0.015, 1.5), [modal(n, sr, rndModes(r, 6, 600, 2200, 0.01, 0.04, 0.5, 1), r), 0, 1]]);
        break;
      case "rubber":
        a = mixAll(n, [[sweep(n, sr, 130, 80, 0.05, 1), 0, 1], burst(sr, r, 0.06 * sr | 0, "lp", 300, 0.8, 1e-3, 0.02, 1)]);
        break;
      case "cardboard":
      case "paper":
        a = mixAll(n, [burst(sr, r, 0.06 * sr | 0, "bp", 700, 0.8, 5e-4, 0.03, 1.4), [DEB(sr, r, n, 12, 0.15, 2e3, 6e3, 0.6), 0, 1]]);
        break;
      case "glass":
        a = glassBreak(sr, r, 0.4);
        break;
      default:
        a = mixAll(n, [crackP(2500, 1), burst(sr, r, 0.05 * sr | 0, "bp", 1100, 1, 5e-4, 0.015, 1)]);
    }
    return fade(norm(a, 0.95), sr, 0, 0.06);
  }
  function glassBreak(sr, r, scale = 1) {
    const n = (0.5 + scale * 0.7) * sr | 0, a = f32(n);
    add(a, burst(sr, r, 8e-3 * sr | 0, "hp", 2200, 0.7, 1e-4, 3e-3, 1)[0]);
    add(a, burst(sr, r, 0.15 * sr | 0, "lp", 220, 0.8, 1e-3, 0.05, 0.9 * scale)[0]);
    const cnt = 40 + 80 * scale | 0;
    for (let k = 0; k < cnt; k++) {
      const t = Math.pow(r.next(), 1.6) * (0.25 + 0.6 * scale), g = (1 - t) * r.range(0.05, 0.35);
      add(a, modal(0.12 * sr | 0, sr, rndModes(r, 3, 2500, 9500, 0.01, 0.06, 0.5, 1), r), t * sr, g * 3);
    }
    add(a, DEB(sr, r, n, 60, 0.6 * scale, 3e3, 9e3, 0.6));
    return a;
  }
  function step(surf, sr, r) {
    const n = 0.38 * sr | 0, toe = r.range(0.06, 0.11);
    let a;
    const click = (f, q, tau, g, at = 0) => burst(sr, r, 0.03 * sr | 0, "bp", f * r.range(0.9, 1.1), q, 2e-4, tau, g, at);
    const thump = (f, tau, g, at = 0) => burst(sr, r, 0.09 * sr | 0, "lp", f * r.range(0.9, 1.1), 0.8, 2e-3, tau, g, at);
    const gr = (cnt, t1, f0, f1, amp, at = 0) => {
      const x = grains(n, sr, r, cnt, at, at + t1, "u", () => grain(sr, r, r.range(1e-3, 35e-4), r.range(f0, f1), r.range(1, 3), r.range(0.04, 0.3) * amp));
      return [x, 0, 1];
    };
    switch (surf) {
      case "sand":
        a = mixAll(n, [thump(650, 0.03, 0.7), gr(45, 0.1, 1500, 5e3, 0.8), burst(sr, r, 0.12 * sr | 0, "hp", 2500, 0.7, 0.01, 0.04, 0.18, toe), gr(16, 0.06, 1800, 6e3, 0.5, toe)]);
        break;
      case "dirt":
        a = mixAll(n, [thump(320, 0.025, 1), gr(22, 0.08, 1e3, 4e3, 0.8), thump(500, 0.02, 0.45, toe), gr(10, 0.05, 1500, 4500, 0.5, toe)]);
        break;
      case "gravel":
        a = mixAll(n, [thump(260, 0.025, 0.8), gr(90, 0.14, 800, 6e3, 1.4), gr(30, 0.08, 1e3, 5e3, 1, toe)]);
        break;
      case "asphalt":
        a = mixAll(n, [click(2e3, 1.3, 6e-3, 0.7), thump(190, 0.02, 0.9), gr(8, 0.03, 3500, 7e3, 0.5), click(2300, 1.3, 5e-3, 0.35, toe), burst(sr, r, 0.05 * sr | 0, "hp", 3e3, 0.7, 3e-3, 0.012, 0.1, toe)]);
        break;
      case "tile":
        a = mixAll(n, [click(3500, 2, 4e-3, 0.9), [modal(n, sr, rndModes(r, 3, 1800, 3e3, 0.02, 0.05, 0.5, 1), r), 0, 0.5], thump(210, 0.018, 0.7), click(3800, 2, 3e-3, 0.45, toe)]);
        break;
      case "wood": {
        const parts = [burst(sr, r, 0.1 * sr | 0, "bp", r.range(200, 300), 4, 2e-3, 0.05, 2.2), click(1500, 1.2, 4e-3, 0.4), burst(sr, r, 0.08 * sr | 0, "bp", r.range(250, 330), 4, 2e-3, 0.04, 1.1, toe)];
        if (r.chance(0.3)) {
          const c = f32(0.3 * sr | 0);
          let ph = 0;
          const f = r.range(140, 260);
          for (let i = 0; i < c.length; i++) {
            ph += f / sr;
            c[i] = (ph % 1 * 2 - 1) * (0.5 + 0.5 * Math.sin(i / sr * 2 * Math.PI * 35));
          }
          filt(c, "bp", 900, 2, sr);
          env(c, sr, 0.05, 0.12);
          parts.push([c, 0.08 * sr, 0.25]);
        }
        a = mixAll(n, parts);
        break;
      }
      case "glass":
        a = mixAll(n, [thump(260, 0.02, 0.7), gr(40, 0.1, 3e3, 8e3, 1), [modal(n, sr, rndModes(r, 8, 4e3, 1e4, 8e-3, 0.03, 0.4, 1), r), 0, 0.8]]);
        break;
      default:
        a = mixAll(n, [click(2800, 1.6, 5e-3, 0.8), thump(200, 0.02, 0.9), [modal(n, sr, rndModes(r, 2, 1100, 1600, 0.02, 0.04, 0.5, 1), r), 0, 0.15], click(3e3, 1.6, 4e-3, 0.4, toe)]);
    }
    return fade(norm(a, 0.9), sr, 0, 0.04);
  }
  function gear(sr, r) {
    const n = 0.45 * sr | 0, a = f32(n);
    const ru = white(n, r);
    filt(ru, "bp", r.range(1800, 3200), 0.8, sr);
    env(ru, sr, 0.04, 0.12);
    am(ru, sr, r.range(7, 12), 0.7, r);
    add(a, ru, 0, 0.5);
    for (let k = 0; k < r.int(0, 3); k++) add(a, modal(0.08 * sr | 0, sr, rndModes(r, 2, 3e3, 7e3, 0.01, 0.025, 0.5, 1), r), r.range(0.02, 0.3) * sr, 0.6);
    return fade(norm(a, 0.8), sr, 0.01, 0.05);
  }
  function friction(sr, r, dur, f0, f1, q, g = 1) {
    const n = dur * sr | 0, a = white(n, r), bq = new Biquad("bp", f0, q, sr);
    for (let i = 0; i < n; i++) {
      if (i % 64 === 0) bq.set("bp", f0 + (f1 - f0) * i / n, q, sr);
      a[i] = bq.p(a[i]) * Math.sin(Math.PI * i / n) * g;
    }
    return a;
  }
  function clk(sr, r, f, d = 0.02, g = 1) {
    const n = 0.1 * sr | 0, a = modal(n, sr, [{ f: f * r.range(0.95, 1.05), d, a: g }, { f: f * 1.63 * r.range(0.95, 1.05), d: d * 0.7, a: g * 0.6 }, { f: f * 2.4, d: d * 0.5, a: g * 0.3 }], r);
    add(a, burst(sr, r, 4e-3 * sr | 0, "hp", f, 0.7, 1e-4, 8e-4, g * 0.8)[0]);
    return a;
  }
  function creak(sr, r, dur, f0, f1, g = 1) {
    const n = dur * sr | 0, c = f32(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n, f = f0 + (f1 - f0) * t;
      ph += f / sr;
      c[i] = (ph % 1 * 2 - 1) * (0.4 + 0.6 * Math.max(0, Math.sin(i / sr * 2 * Math.PI * r.range(18, 30))));
    }
    filt(c, "bp", (f0 + f1) * 2, 2.5, sr);
    filt(c, "peak", 1200, 1, sr, 6);
    env(c, sr, 0.05, dur * 0.5, 0, dur * 0.3);
    return gain(c, g);
  }
  function seq(sr, len, list) {
    const a = f32(len * sr | 0);
    for (const [b, t, g] of list) add(a, b, t * sr, g);
    return fade(norm(a, 0.92), sr, 1e-3, 0.03);
  }
  function foley(key, sr, r) {
    const T3 = (d) => f32(d * sr | 0), thud = (f, tau, g) => burst(sr, r, 0.15 * sr | 0, "lp", f, 0.8, 1e-3, tau, g)[0];
    switch (key) {
      case "m4_out":
        return seq(sr, 0.35, [[clk(sr, r, 3600, 0.012), 0, 0.8], [friction(sr, r, 0.12, 1400, 2300, 2), 0.02, 0.7]]);
      case "m4_in":
        return seq(sr, 0.35, [[friction(sr, r, 0.08, 1800, 2100, 2), 0, 0.5], [clk(sr, r, 1500, 0.03), 0.08, 1], [thud(350, 0.015, 0.8), 0.08, 1]]);
      case "m4_bolt":
        return seq(sr, 0.45, [[clk(sr, r, 1800, 0.06), 0, 1], [burst(sr, r, 0.03 * sr | 0, "bp", 1200, 1, 2e-4, 8e-3, 1)[0], 0, 1], [sweep(T3(0.25), sr, 4800, 4700, 0.12, 0.15), 0, 1]]);
      case "ak_out":
        return seq(sr, 0.4, [[clk(sr, r, 1100, 0.04), 0, 1], [friction(sr, r, 0.15, 900, 1500, 1.5), 0.03, 0.8]]);
      case "ak_in":
        return seq(sr, 0.4, [[friction(sr, r, 0.1, 1e3, 1300, 1.5), 0, 0.6], [clk(sr, r, 1300, 0.05), 0.1, 1], [thud(300, 0.02, 1), 0.1, 1]]);
      case "ak_bolt":
        return seq(sr, 0.55, [[friction(sr, r, 0.12, 1e3, 1600, 2), 0, 0.7], [clk(sr, r, 1100, 0.07), 0.16, 1], [thud(300, 0.03, 1), 0.16, 1], [sweep(T3(0.3), sr, 3800, 3700, 0.14, 0.12), 0.16, 1]]);
      case "g19_out":
        return seq(sr, 0.3, [[clk(sr, r, 4200, 0.01), 0, 0.7], [friction(sr, r, 0.07, 2e3, 2600, 2), 0.02, 0.5]]);
      case "g19_in":
        return seq(sr, 0.3, [[clk(sr, r, 2600, 0.025), 0.04, 1], [thud(500, 0.01, 0.6), 0.04, 1]]);
      case "g19_bolt":
        return seq(sr, 0.35, [[friction(sr, r, 0.07, 1800, 2600, 2), 0, 0.6], [clk(sr, r, 2400, 0.04), 0.09, 1]]);
      case "pkm_out":
        return seq(sr, 0.8, [[clk(sr, r, 900, 0.06), 0, 1], [DEB(sr, r, 0.6 * sr | 0, 40, 0.5, 2e3, 5e3, 1), 0.1, 1]]);
      case "pkm_in":
        return seq(sr, 0.8, [[DEB(sr, r, 0.5 * sr | 0, 30, 0.3, 2e3, 5e3, 1), 0, 1], [clk(sr, r, 800, 0.08), 0.4, 1.2], [thud(250, 0.04, 1.2), 0.4, 1]]);
      case "pkm_bolt":
        return seq(sr, 0.6, [[friction(sr, r, 0.18, 700, 1200, 2), 0, 0.8], [clk(sr, r, 900, 0.09), 0.22, 1.2], [thud(250, 0.04, 1), 0.22, 1]]);
      case "dryfire":
        return seq(sr, 0.15, [[clk(sr, r, 3e3, 0.012), 0, 1]]);
      case "lastround":
        return seq(sr, 0.2, [[clk(sr, r, 2400, 0.03), 0.01, 0.8]]);
      case "selector":
        return seq(sr, 0.2, [[clk(sr, r, 3200, 0.01), 0, 1], [clk(sr, r, 3400, 0.01), 0.06, 0.7]]);
      case "switch":
        return seq(sr, 0.45, [[friction(sr, r, 0.25, 1500, 2600, 0.8), 0, 0.6], [clk(sr, r, 1600, 0.03), 0.28, 0.8]]);
      case "flashlight":
        return seq(sr, 0.12, [[burst(sr, r, 0.02 * sr | 0, "bp", 2200, 3, 1e-4, 3e-3, 1)[0], 0, 1]]);
      case "bandage": {
        const rip = white(0.55 * sr | 0, r);
        filt(rip, "bp", 2500, 0.9, sr);
        for (let i = 0; i < rip.length; i++) rip[i] *= r.next() < 0.3 ? 1 : 0.15;
        env(rip, sr, 0.01, 0.2, 0, 0.2);
        return seq(sr, 1.4, [[rip, 0, 1], [friction(sr, r, 0.7, 1500, 2500, 0.8), 0.6, 0.5]]);
      }
      case "door_open":
        return seq(sr, 0.9, [[clk(sr, r, 1800, 0.02), 0, 0.8], [creak(sr, r, 0.6, 180, 420), 0.06, 0.6], [friction(sr, r, 0.4, 300, 500, 0.7), 0.1, 0.3]]);
      case "door_close":
        return seq(sr, 0.7, [[friction(sr, r, 0.25, 300, 600, 0.7), 0, 0.3], [thud(300, 0.06, 1.2), 0.22, 1], [burst(sr, r, 0.05 * sr | 0, "bp", 900, 1.5, 5e-4, 0.02, 0.8)[0], 0.22, 1], [clk(sr, r, 2e3, 0.02), 0.24, 0.7]]);
      case "kick":
        return seq(sr, 1.1, [[thud(180, 0.08, 2), 0, 1], [burst(sr, r, 0.06 * sr | 0, "bp", 1200, 1, 2e-4, 0.02, 1.2)[0], 0, 1], [thud(260, 0.08, 1.6), 0.18, 1], [DEB(sr, r, 0.5 * sr | 0, 25, 0.3, 1e3, 4e3, 1), 0.02, 1]]);
      case "mdoor_open":
        return seq(sr, 1, [[clk(sr, r, 900, 0.12), 0, 1], [creak(sr, r, 0.7, 380, 820, 0.8), 0.1, 0.5]]);
      case "mdoor_close":
        return seq(sr, 0.9, [[modal(f32(0.8 * sr | 0), sr, rndModes(r, 12, 150, 1800, 0.1, 0.5, 0.4, 1), r), 0.18, 1.8], [thud(200, 0.06, 1), 0.18, 1], [creak(sr, r, 0.25, 500, 700, 0.6), 0, 0.4]]);
      case "gate_open":
      case "gate_close":
        return seq(sr, 1.4, [[creak(sr, r, 1, 300, 700, 1), 0, 0.7], [modal(f32(0.8 * sr | 0), sr, rndModes(r, 10, 200, 2200, 0.1, 0.4, 0.4, 1), r), key === "gate_close" ? 0.9 : 0.05, 1.5]]);
      case "shutter_open":
      case "shutter_close": {
        const n = 1.6 * sr | 0, a = f32(n);
        for (let t = 0.02; t < 1.35; t += 1 / r.range(20, 30)) add(a, clk(sr, r, r.range(900, 2200), 0.02, r.range(0.3, 1)), t * sr, 0.6);
        add(a, friction(sr, r, 1.3, 600, 900, 0.6, 0.5));
        return fade(norm(a, 0.9), sr, 0.01, 0.05);
      }
      case "shutter_end":
        return seq(sr, 0.8, [[modal(f32(0.7 * sr | 0), sr, rndModes(r, 10, 250, 1500, 0.1, 0.35, 0.4, 1), r), 0, 1.5], [thud(220, 0.04, 1), 0, 1]]);
      case "latch":
        return seq(sr, 0.2, [[clk(sr, r, 1900, 0.02), 0, 1]]);
      case "glass_break":
        return fade(norm(glassBreak(sr, r, 1), 0.95), sr, 0, 0.1);
      case "crate_break":
        return seq(sr, 0.9, [[burst(sr, r, 0.05 * sr | 0, "bp", 1200, 1, 2e-4, 0.02, 1.5)[0], 0, 1], [modal(f32(0.4 * sr | 0), sr, rndModes(r, 8, 150, 900, 0.03, 0.08, 0.5, 1), r), 0, 2], [DEB(sr, r, 0.8 * sr | 0, 50, 0.6, 900, 3500, 1), 0, 1]]);
      case "magdrop":
        return seq(sr, 0.5, [[clk(sr, r, 1200, 0.04), 0, 1], [thud(400, 0.02, 0.8), 0, 1], [clk(sr, r, 1500, 0.03), 0.09, 0.5], [clk(sr, r, 1800, 0.02), 0.15, 0.25]]);
      case "casing_hard": {
        const list = [];
        let t = 0, g = 1;
        for (let k = 0; k < 4; k++) {
          list.push([modal(f32(0.2 * sr | 0), sr, [{ f: r.range(3800, 4700), d: r.range(0.05, 0.12), a: g }, { f: r.range(7e3, 8600), d: r.range(0.04, 0.08), a: g * 0.6 }, { f: r.range(10500, 12500), d: 0.03, a: g * 0.3 }], r), t, 1]);
          t += r.range(0.05, 0.12) * (1 - k * 0.2);
          g *= r.range(0.35, 0.6);
        }
        return seq(sr, 0.6, list);
      }
      case "casing_soft":
        return seq(sr, 0.2, [[burst(sr, r, 0.03 * sr | 0, "lp", 1500, 0.8, 5e-4, 8e-3, 1)[0], 0, 1], [modal(f32(0.08 * sr | 0), sr, [{ f: r.range(3800, 4600), d: 0.01, a: 0.2 }], r), 0, 1]]);
      case "bodyfall":
        return seq(sr, 1, [[thud(150, 0.12, 2), 0, 1], [sweep(f32(0.3 * sr | 0), sr, 70, 45, 0.1, 1), 0, 1], [DEB(sr, r, 0.7 * sr | 0, 25, 0.4, 1500, 5e3, 1), 0.04, 1], [thud(220, 0.05, 0.8), 0.22, 1]]);
      case "weapondrop":
        return seq(sr, 0.8, [[modal(f32(0.5 * sr | 0), sr, rndModes(r, 10, 700, 3200, 0.03, 0.12, 0.4, 1), r), 0, 1.5], [thud(300, 0.02, 0.8), 0, 1], [modal(f32(0.4 * sr | 0), sr, rndModes(r, 6, 900, 3e3, 0.02, 0.08, 0.4, 1), r), 0.12, 0.8]]);
      case "hurt":
        return seq(sr, 0.6, [[thud(120, 0.1, 2.2), 0, 1], [sweep(f32(0.4 * sr | 0), sr, 60, 40, 0.15, 1.2), 0, 1]]);
      case "heartbeat":
        return seq(sr, 0.6, [[sweep(f32(0.25 * sr | 0), sr, 58, 40, 0.06, 1), 0, 1], [sweep(f32(0.25 * sr | 0), sr, 50, 36, 0.05, 0.6), 0.18, 1]]);
      case "breath_in":
      case "breath_out": {
        const n = (0.5 + r.next() * 0.3) * sr | 0, a = white(n, r), bq = new Biquad("bp", 1200, 1.2, sr);
        for (let i = 0; i < n; i++) {
          if (i % 64 === 0) bq.set("bp", key === "breath_in" ? 900 + 1400 * i / n : 1500 - 800 * i / n, 1.2, sr);
          a[i] = bq.p(a[i]) * Math.sin(Math.PI * i / n) ** 1.5;
        }
        filt(a, "lp", 3500, 0.7, sr);
        return fade(norm(a, 0.7), sr, 0.02, 0.05);
      }
    }
    return f32(16);
  }
  var VOW = { a: [730, 1090, 2440], e: [530, 1840, 2480], i: [300, 2200, 2900], o: [570, 840, 2410], u: [440, 1020, 2240], ae: [660, 1700, 2400] };
  var PLANS = {
    alert: [["kh", "a", 0.13, [1, 1.2]], ["t", "ae", 0.24, [1.3, 1.05]], [null, "a", 0.18, [1.1, 0.9]]],
    callout: [["h", "a", 0.12, [1, 1.08]], ["n", "e", 0.1, [1.05, 1]], ["s", "a", 0.16, [1.1, 0.92]], [null, "o", 0.12, [0.95, 0.85]]],
    pain: [[null, "a", 0.55, [1.25, 0.75]], ["h", "o", 0.35, [0.85, 0.7]]],
    death: [[null, "ae", 0.22, [1.45, 1]], ["h", "u", 0.25, [0.9, 0.6]]],
    reload: [["kh", "a", 0.1, [1, 1.1]], ["t", "i", 0.12, [1.1, 0.95]], ["r", "a", 0.16, [1, 0.85]]]
  };
  function voice(kind, sr, r, pitch) {
    const plan = PLANS[kind].map((s) => [s[0], s[1], s[2] * r.range(0.85, 1.2), s[3]]), shout = kind === "alert" || kind === "callout" || kind === "reload";
    const total = plan.reduce((t2, s) => t2 + s[2] + (s[0] ? 0.05 : 0), 0) + 0.25, n = total * sr | 0, a = f32(n);
    const F2 = [new Biquad("bp", 700, 7, sr), new Biquad("bp", 1100, 9, sr), new Biquad("bp", 2400, 12, sr)];
    let t = 0.03, ph = 0, prevV = VOW[plan[0][1]];
    for (const [c, v, dur, fc] of plan) {
      if (c) {
        const cn = 0.06 * sr | 0, nb = white(cn, r);
        const cf = { kh: ["bp", 1800, 1], t: ["hp", 3200, 0.7], s: ["hp", 5e3, 0.7], h: ["bp", 1300, 0.8], n: ["lp", 400, 0.7], r: ["bp", 1500, 1] }[c];
        filt(nb, cf[0], cf[1], cf[2], sr);
        env(nb, sr, 5e-3, c === "t" ? 6e-3 : 0.025);
        add(a, nb, t * sr, c === "s" ? 0.35 : 0.5);
        t += c === "t" ? 0.02 : 0.05;
      }
      const s = t * sr | 0, m = dur * sr | 0, V2 = VOW[v];
      for (let i = 0; i < m && s + i < n; i++) {
        const u = i / m, f0 = pitch * (fc[0] + (fc[1] - fc[0]) * u) * (1 + 0.012 * Math.sin(i / sr * 31) + (r.next() - 0.5) * 0.01);
        ph += f0 / sr;
        let src = 0;
        const K = Math.min(28, Math.floor(sr * 0.45 / f0));
        const p2 = ph * 2 * Math.PI;
        for (let k = 1; k <= K; k += 1) src += Math.sin(p2 * k) / Math.pow(k, shout ? 1.05 : 1.3);
        src += (r.next() * 2 - 1) * (shout ? 0.25 : 0.55);
        if (i % 64 === 0) {
          const w = Math.min(1, u * 3);
          for (let k = 0; k < 3; k++) F2[k].set("bp", prevV[k] + (V2[k] - prevV[k]) * w, [7, 9, 12][k], sr);
        }
        const e = Math.min(1, i / (0.015 * sr)) * Math.min(1, (m - i) / (0.035 * sr));
        a[s + i] += (F2[0].p(src) * 1 + F2[1].p(src) * 0.7 + F2[2].p(src) * 0.45) * e * (c === "r" && u < 0.3 ? 0.6 + 0.4 * Math.sin(i / sr * 2 * Math.PI * 26) : 1);
      }
      prevV = V2;
      t += dur;
    }
    if (shout) sat(a, 1.8);
    filt(a, "hp", 140, 0.7, sr);
    filt(a, "peak", 2800, 1, sr, 4);
    return fade(norm(a, 0.9), sr, 5e-3, 0.05);
  }
  function radio(sr, r) {
    const v = voice("callout", sr, r, r.range(110, 150));
    filt(v, "bp", 1500, 0.6, sr);
    sat(v, 3);
    const n = v.length + (0.3 * sr | 0), a = f32(n);
    const sq = white(0.07 * sr | 0, r);
    filt(sq, "bp", 1800, 0.8, sr);
    env(sq, sr, 2e-3, 0.03);
    add(a, sq, 0, 0.6);
    add(a, v, 0.06 * sr, 0.8);
    add(a, sq, (v.length / sr + 0.08) * sr, 0.7);
    const hiss = white(n, r);
    filt(hiss, "bp", 2500, 0.8, sr);
    add(a, hiss, 0, 0.04);
    return fade(norm(a, 0.85), sr, 2e-3, 0.05);
  }
  function loopify(a, sr, xf = 0.25) {
    const x = xf * sr | 0, n = a.length - x, o = f32(n);
    for (let i = 0; i < n; i++) o[i] = a[i];
    for (let i = 0; i < x; i++) {
      const t = i / x;
      o[i] = a[n + i] * (1 - t) + a[i] * t;
    }
    return o;
  }
  function loopSound(key, sr, r) {
    const len = 3.2, n = len * sr | 0;
    let a = f32(n);
    if (key === "generator") {
      const f = 24.5;
      for (let i = 0; i < n; i++) {
        const t = i / sr, ph = t * f % 1;
        a[i] = Math.exp(-ph * 9) * (Math.sin(2 * Math.PI * 49 * t) * 0.6 + Math.sin(2 * Math.PI * 98 * t) * 0.3);
      }
      const nz = white(n, r);
      filt(nz, "bp", 1800, 0.8, sr);
      am(nz, sr, 24.5, 0.8, r);
      add(a, nz, 0, 0.12);
      const ex = pink(n, r);
      filt(ex, "lp", 600, 0.7, sr);
      add(a, ex, 0, 0.35);
    } else if (key === "ac") {
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        a[i] = Math.sin(2 * Math.PI * 100 * t) * 0.15 + Math.sin(2 * Math.PI * 41 * t) * 0.2;
      }
      const nz = pink(n, r);
      filt(nz, "lp", 2600, 0.7, sr);
      am(nz, sr, 41, 0.25, r);
      add(a, nz, 0, 0.8);
    } else if (key === "hum") {
      for (let i = 0; i < n; i++) {
        const t = i / sr, s = Math.sin(2 * Math.PI * 100 * t);
        a[i] = Math.tanh(s * 3) * 0.3 + Math.sin(2 * Math.PI * 200 * t) * 0.1;
      }
      const nz = white(n, r);
      filt(nz, "bp", 3e3, 1, sr);
      add(a, nz, 0, 0.03);
    } else if (key === "fire") {
      const rr2 = brown(n, r);
      filt(rr2, "lp", 350, 0.7, sr);
      am(rr2, sr, 0.7, 0.5, r, 0.6);
      add(a, rr2, 0, 1);
      for (let k = 0; k < 140; k++) add(a, grain(sr, r, r.range(1e-3, 6e-3), r.range(800, 5e3), 1.5, r.range(0.1, 0.9)), r.next() * n, 1);
      const hs = white(n, r);
      filt(hs, "hp", 2500, 0.7, sr);
      am(hs, sr, 1.3, 0.6, r, 0.5);
      add(a, hs, 0, 0.06);
    } else if (key === "flap") {
      const nz = white(n, r);
      filt(nz, "bp", 900, 0.7, sr);
      let g = 0;
      for (let i = 0; i < n; i++) {
        if (r.next() < 6 / sr) g = 1;
        g *= 0.9993;
        nz[i] *= g * (0.5 + 0.5 * Math.sin(i / sr * 2 * Math.PI * 7));
      }
      add(a, nz, 0, 1);
    } else if (key === "radio") {
      const hs = white(n, r);
      filt(hs, "bp", 1800, 0.7, sr);
      add(a, hs, 0, 0.15);
      let t = 0.3;
      while (t < len - 1) {
        const v = voice(r.pick(["callout", "reload"]), sr, r, r.range(100, 150));
        filt(v, "bp", 1500, 0.6, sr);
        sat(v, 3);
        add(a, v, t * sr, 0.6);
        t += v.length / sr + r.range(0.4, 1.2);
      }
    }
    a = loopify(a, sr);
    return norm(a, 0.7);
  }
  function birds(sr, r) {
    const notes = r.int(3, 9), n = (notes * 0.12 + 0.3) * sr | 0, a = f32(n);
    let t = 0.02;
    const base = r.range(2600, 5200);
    for (let k = 0; k < notes; k++) {
      const d = r.range(0.03, 0.09), m = d * sr | 0, f0 = base * r.range(0.8, 1.3), f1 = f0 * r.range(0.7, 1.5);
      let ph = 0;
      for (let i = 0; i < m; i++) {
        const u = i / m, f = f0 + (f1 - f0) * u + Math.sin(i / sr * 2 * Math.PI * 60) * 180;
        ph += f / sr;
        a[(t * sr | 0) + i] += Math.sin(2 * Math.PI * ph) * Math.sin(Math.PI * u);
      }
      t += d + r.range(0.02, 0.08);
    }
    return fade(norm(a, 0.6), sr, 5e-3, 0.02);
  }
  function cricket(sr, r) {
    const n = 3 * sr | 0, a = f32(n), f = r.range(4200, 4800);
    let t = 0.05;
    while (t < 2.8) {
      for (let p = 0; p < r.int(3, 5); p++) {
        const s = (t + p * 0.03) * sr | 0, m = 0.012 * sr | 0;
        for (let i = 0; i < m && s + i < n; i++) a[s + i] += Math.sin(2 * Math.PI * f * i / sr) * Math.sin(Math.PI * i / m);
      }
      t += r.range(0.32, 0.5);
    }
    return norm(a, 0.4);
  }
  function dog(sr, r) {
    const n = 1.4 * sr | 0, a = f32(n);
    let t = 0.02;
    for (let k = 0; k < r.int(2, 3); k++) {
      const v = voice("death", sr, r, r.range(330, 480));
      filt(v, "lp", 1800, 0.7, sr);
      add(a, v.subarray(0, Math.min(v.length, 0.2 * sr | 0)), t * sr, 1);
      t += r.range(0.25, 0.45);
    }
    filt(a, "lp", 1100, 0.7, sr);
    return norm(a, 0.6);
  }
  function boom(sr, r) {
    const n = 5 * sr | 0, a = sweep(n, sr, 55, 28, 0.6, 1);
    const rb = brown(n, r);
    filt(rb, "lp", 160, 0.7, sr);
    env(rb, sr, 0.02, 1.4);
    am(rb, sr, 2.5, 0.5, r, 0.6);
    add(a, rb, 0, 1.5);
    for (const [t, g] of [[0.5, 0.4], [1.1, 0.25], [1.9, 0.15]]) add(a, Float32Array.from(a.subarray(0, 1 * sr | 0)), t * sr, g);
    filt(a, "lp", 400, 0.7, sr);
    return fade(norm(a, 0.9), sr, 0.01, 1);
  }
  function explClose(sr, r) {
    const n = 3.6 * sr | 0, ch = [];
    for (let c = 0; c < 2; c++) {
      const a = f32(n);
      add(a, nwave(n, sr, 2.6 + r.range(0, 0.6), 1, 0));
      add(a, sweep(n, sr, 95, 26, 0.42, 1.25, 1e-3));
      const b = white(0.6 * sr | 0, r);
      filt(b, "lp", 5200, 0.6, sr);
      env(b, sr, 5e-4, 0.11);
      sat(b, 3.5);
      add(a, b, 0, 0.9);
      const mid = pink(1.2 * sr | 0, r);
      filt(mid, "bp", 420, 0.7, sr);
      env(mid, sr, 4e-3, 0.32);
      add(a, mid, 0, 0.8);
      const rum = brown(n, r);
      filt(rum, "lp", 180, 0.7, sr);
      env(rum, sr, 0.03, 1.5);
      am(rum, sr, 2.2, 0.45, r, 0.5);
      add(a, rum, 0, 0.9);
      add(a, DEB(sr, r, n, 70, 1.6, 1800, 7e3, 0.7), (0.25 + r.range(0, 0.1)) * sr, 1);
      add(a, DEB(sr, r, n, 22, 2.2, 400, 1400, 1.1), (0.45 + r.range(0, 0.1)) * sr, 1);
      filt(a, "hp", 18, 0.7, sr);
      ch.push(a);
    }
    normPair(ch[0], ch[1], 0.98);
    fade(ch[0], sr, 0, 0.4);
    fade(ch[1], sr, 0, 0.4);
    return ch;
  }
  function explFar(sr, r) {
    const n = 4.5 * sr | 0, a = f32(n);
    add(a, sweep(n, sr, 62, 24, 0.7, 1.2, 2e-3));
    const b = pink(0.9 * sr | 0, r);
    filt(b, "lp", 900, 0.7, sr);
    env(b, sr, 4e-3, 0.25);
    sat(b, 2);
    add(a, b, 0, 0.8);
    const rum = brown(n, r);
    filt(rum, "lp", 140, 0.7, sr);
    env(rum, sr, 0.05, 1.6);
    am(rum, sr, 1.8, 0.5, r, 0.5);
    add(a, rum, 0, 1.1);
    const L = Float32Array.from(a), R2 = Float32Array.from(a);
    let t = 0.15, g = 0.5;
    for (let k = 0; k < 6; k++) {
      t += r.range(0.12, 0.35);
      const e = Float32Array.from(a.subarray(0, 0.9 * sr | 0));
      filt(e, "lp", 600 / (1 + k * 0.3), 0.7, sr);
      const side = r.next();
      add(L, e, t * sr, g * (0.4 + side * 0.6));
      add(R2, e, (t + r.range(-0.02, 0.02)) * sr, g * (1 - side * 0.6));
      g *= 0.72;
    }
    normPair(L, R2, 0.9);
    fade(L, sr, 0, 0.5);
    fade(R2, sr, 0, 0.5);
    return [L, R2];
  }
  function glLaunch(sr, r) {
    const n = 0.6 * sr | 0, a = f32(n);
    add(a, sweep(n, sr, 210, 70, 0.06, 1, 0));
    const b = burst(sr, r, 0.08 * sr | 0, "bp", 900, 1.2, 3e-4, 0.012, 0.6)[0];
    add(a, b);
    add(a, clk(sr, r, 1600, 0.03, 0.5), 4e-3 * sr);
    const tube = modal(n, sr, [{ f: 320 * r.range(0.95, 1.05), d: 0.09, a: 0.4 }, { f: 760, d: 0.05, a: 0.2 }], r);
    add(a, tube);
    return fade(norm(a, 0.95), sr, 5e-4, 0.08);
  }
  function grenBounce(sr, r) {
    const n = 0.35 * sr | 0, a = modal(n, sr, rndModes(r, 5, 1900, 6200, 0.01, 0.06, 0.2, 0.8), r);
    add(a, burst(sr, r, 0.05 * sr | 0, "lp", 600, 0.8, 5e-4, 0.012, 0.9)[0]);
    return fade(norm(a, 0.9), sr, 5e-4, 0.04);
  }
  function grenPin(sr, r) {
    const n = 0.7 * sr | 0, a = f32(n);
    add(a, clk(sr, r, 3400, 0.015, 0.7));
    add(a, friction(sr, r, 0.08, 2500, 3600, 2, 0.4), 0.02 * sr);
    add(a, modal(n, sr, [{ f: 2900 * r.range(0.95, 1.05), d: 0.12, a: 0.8 }, { f: 5300, d: 0.06, a: 0.4 }], r), 0.38 * sr);
    return fade(norm(a, 0.85), sr, 5e-4, 0.05);
  }
  function heli(sr, r) {
    const len = 14, n = len * sr | 0, a = f32(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, u = t / len, bpf = 19 - 3.5 * u, prox = Math.exp(-((u - 0.45) ** 2) / 0.06);
      ph += bpf / sr;
      const p = ph % 1;
      a[i] = Math.exp(-p * 14) * Math.sin(2 * Math.PI * 85 * p / bpf * 6) * 0.8 * prox;
    }
    const bb = pink(n, r);
    filt(bb, "lp", 1400, 0.7, sr);
    for (let i = 0; i < n; i++) bb[i] *= Math.exp(-((i / n - 0.45) ** 2) / 0.05) * 0.5;
    add(a, bb);
    const tw = f32(n);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      tw[i] = Math.sin(2 * Math.PI * (5900 - 900 * u) * i / sr) * 0.02 * Math.exp(-((u - 0.42) ** 2) / 0.02);
    }
    add(a, tw);
    filt(a, "lp", 2500, 0.7, sr);
    return fade(norm(a, 0.85), sr, 0.5, 1);
  }
  var IRT = { small: [0.38, 6e3, 4e-3, 0.018, 10], medium: [0.7, 5e3, 6e-3, 0.03, 12], hall: [2.3, 4200, 0.02, 0.09, 14], alley: [1.15, 4500, 8e-3, 0.05, 18], street: [1.5, 3800, 0.03, 0.25, 8], open: [0.85, 2200, 0.05, 0.45, 5] };
  function ir(type, sr, r) {
    const [rt2, bright, e0, e1, taps] = IRT[type], n = (rt2 * 1.3 + 0.1) * sr | 0, out = [f32(n), f32(n)];
    for (let ch = 0; ch < 2; ch++) {
      const a = out[ch];
      for (let k = 0; k < taps; k++) {
        const t = type === "alley" ? e0 + k * r.range(0.016, 0.022) : r.range(e0, e1), g = (type === "alley" ? Math.pow(0.82, k) : r.range(0.3, 0.9)) * 0.6;
        a[t * sr | 0] += g * (r.next() < 0.5 ? -1 : 1);
      }
      const late = white(n, r);
      let lp = 0;
      const ls = e1 * 0.8 * sr | 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, d = Math.exp(-6.9 * t / rt2), c = Math.exp(-2 * Math.PI * (bright * Math.exp(-t / rt2 * 1.6) + 300) / sr);
        lp = late[i] * (1 - c) + lp * c;
        a[i] += lp * d * Math.min(1, i / Math.max(1, ls)) * 0.9;
      }
      filt(a, "lp", bright * 1.5, 0.7, sr);
      filt(a, "hp", type === "open" ? 120 : 60, 0.7, sr);
    }
    normPair(out[0], out[1], 0.6);
    return out;
  }
  async function buildBank(sr, onProgress) {
    const bank = /* @__PURE__ */ new Map(), jobs = [];
    const J = (key, n, fn) => jobs.push([key, n, fn]);
    for (const w in GP) {
      J("gun_" + w, 5, (r) => gunClose(sr, r, GP[w]));
      J("gund_" + w, 3, (r) => gunDistant(sr, r, GP[w]));
    }
    J("crack", 6, (r) => crack(sr, r));
    J("whiz", 4, (r) => whiz(sr, r));
    J("ric", 6, (r) => ricochet(sr, r));
    for (const k of ["concrete", "plaster", "brick", "asphalt", "adobe", "sandbag", "metal", "metalDoor", "vehicle", "fence", "wood", "sand", "dirt", "tile", "flesh", "plate", "helmet", "fabric", "foliage", "plastic", "rubber", "cardboard", "glass"]) J("imp_" + k, 4, (r) => impact(k, sr, r));
    for (const s of ["sand", "dirt", "gravel", "asphalt", "concrete", "tile", "wood", "glass"]) J("step_" + s, 6, (r) => step(s, sr, r));
    J("gear", 8, (r) => gear(sr, r));
    for (const k of ["m4_out", "m4_in", "m4_bolt", "ak_out", "ak_in", "ak_bolt", "g19_out", "g19_in", "g19_bolt", "pkm_out", "pkm_in", "pkm_bolt", "dryfire", "lastround", "selector", "switch", "flashlight", "bandage", "door_open", "door_close", "kick", "mdoor_open", "mdoor_close", "gate_open", "gate_close", "shutter_open", "shutter_close", "shutter_end", "latch", "glass_break", "crate_break", "magdrop", "bodyfall", "weapondrop", "hurt", "heartbeat"]) J(k, k === "glass_break" ? 3 : 2, (r) => foley(k, sr, r));
    J("casing_hard", 6, (r) => foley("casing_hard", sr, r));
    J("casing_soft", 4, (r) => foley("casing_soft", sr, r));
    J("breath_in", 4, (r) => foley("breath_in", sr, r));
    J("breath_out", 4, (r) => foley("breath_out", sr, r));
    J("radio", 5, (r) => radio(sr, r));
    for (const k of ["generator", "ac", "hum", "fire", "flap", "radio"]) J("loop_" + k, 1, (r) => loopSound(k, sr, r));
    J("expl_close", 3, (r) => explClose(sr, r));
    J("expl_far", 2, (r) => explFar(sr, r));
    J("gl_launch", 3, (r) => glLaunch(sr, r));
    J("gren_bounce", 5, (r) => grenBounce(sr, r));
    J("gren_pin", 2, (r) => grenPin(sr, r));
    J("birds", 8, (r) => birds(sr, r));
    J("cricket", 4, (r) => cricket(sr, r));
    J("dog", 3, (r) => dog(sr, r));
    J("boom", 3, (r) => boom(sr, r));
    J("heli", 1, (r) => heli(sr, r));
    for (const t in IRT) J("ir_" + t, 1, (r) => ir(t, sr, r));
    let done = 0;
    const total = jobs.reduce((s, j) => s + j[1], 0);
    for (const [key, n, fn] of jobs) {
      const arr = [];
      for (let v = 0; v < n; v++) {
        arr.push(fn(new RNG(key.length * 7919 + v * 104729 + 17)));
        done++;
      }
      bank.set(key, arr);
      if (onProgress) onProgress(done / total, key);
      await new Promise((res) => setTimeout(res, 0));
    }
    return bank;
  }

  // js/audio/engine.js
  var import_meta = {};
  var WIND = `class W extends AudioWorkletProcessor{static get parameterDescriptors(){return[{name:'amount',defaultValue:0.5,minValue:0,maxValue:1}]}
constructor(){super();this.s=[{l:0,lo:0,bd:0,hp:0},{l:0,lo:0,bd:0,hp:0}];this.g=0.3;this.tg=0.3;this.t=0;this.nt=0}
process(i,o,p){const out=o[0],amt=p.amount[0],n=out[0].length;for(let k=0;k<n;k++){this.t+=1/sampleRate;if(this.t>this.nt){this.nt=this.t+1+Math.random()*4;this.tg=0.12+Math.random()*0.88}this.g+=(this.tg-this.g)*0.00003;const gu=this.g*amt;
for(let c=0;c<out.length;c++){const s=this.s[c],w=Math.random()*2-1;s.l=(s.l+0.02*w)/1.02;const f=2*Math.sin(Math.PI*(360+gu*720+c*70)/sampleRate),h=w-s.lo-0.06*s.bd;s.bd+=f*h;s.lo+=f*s.bd;const hi=w-s.hp;s.hp=w*0.55+s.hp*0.45;
out[c][k]=s.l*2.4*(0.22+gu)+s.bd*0.03*gu*gu+hi*0.028*gu*gu}}return true}}registerProcessor('uc-wind',W);`;
  var STEP_DB = { sand: -11.7, dirt: -12.8, gravel: -16.9, asphalt: -18.3, concrete: -19.8, tile: -15.6, wood: -11.2, glass: -17.4 };
  var STEP_REL = { sand: -7, dirt: -5, gravel: -1, asphalt: -1, concrete: 0, tile: 1, wood: 1, glass: 2 };
  var STEP_GAIN = Object.fromEntries(Object.keys(STEP_DB).map((k) => [k, Math.pow(10, (-18 - STEP_DB[k] + STEP_REL[k]) / 20)]));
  var AudioEngine = class {
    constructor(game2) {
      this.g = game2;
      this.ready = false;
      this.vol = { master: 0.85, sfx: 1, amb: 0.8 };
      this.active = 0;
      this.last = {};
      this.lis = null;
      this.env = /* @__PURE__ */ new Map();
      this.emit = [];
      this.timers = { birds: 4, crick: 2, battle: 8, boom: 45, heli: 80, dog: 20 };
      this.breathT = 0;
      this.heartT = 0;
      this.breathIn = true;
    }
    async init(onProgress) {
      const C3 = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
      this.sfx = C3.createGain();
      this.ambBus = C3.createGain();
      this.ambBus.gain.value = this.vol.amb;
      this.sfx.gain.value = this.vol.sfx;
      const comp = C3.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 2.5;
      comp.attack.value = 4e-3;
      comp.release.value = 0.25;
      this.muffle = C3.createBiquadFilter();
      this.muffle.type = "lowpass";
      this.muffle.frequency.value = 2e4;
      this.muffle.Q.value = 0.5;
      this.master = C3.createGain();
      this.master.gain.value = this.vol.master;
      const lim = C3.createDynamicsCompressor();
      lim.threshold.value = -3;
      lim.knee.value = 0;
      lim.ratio.value = 20;
      lim.attack.value = 1e-3;
      lim.release.value = 0.08;
      this.sfx.connect(comp);
      this.ambBus.connect(comp);
      comp.connect(this.muffle);
      this.muffle.connect(this.master);
      this.master.connect(lim);
      lim.connect(C3.destination);
      this.tin = C3.createOscillator();
      this.tin.frequency.value = 6100;
      this.tinG = C3.createGain();
      this.tinG.gain.value = 0;
      this.tin.connect(this.tinG);
      this.tinG.connect(this.master);
      this.tin.start();
      const bank = await buildBank(C3.sampleRate, onProgress);
      this.buf = /* @__PURE__ */ new Map();
      for (const [k, arr] of bank) this.buf.set(k, arr.map((v) => {
        const ch = v instanceof Float32Array ? [v] : v;
        const b = C3.createBuffer(ch.length, ch[0].length, C3.sampleRate);
        ch.forEach((d, i) => b.copyToChannel(d, i));
        return b;
      }));
      await this.loadManifest();
      this.rev = {};
      for (const t of ["small", "medium", "hall", "alley", "street", "open"]) {
        const cv = C3.createConvolver();
        cv.normalize = false;
        cv.buffer = this.buf.get("ir_" + t)[0];
        const g = C3.createGain();
        g.gain.value = 0.85;
        cv.connect(g);
        g.connect(comp);
        this.rev[t] = cv;
      }
      this.windG = C3.createGain();
      this.windG.gain.value = 0.25;
      this.windLP = C3.createBiquadFilter();
      this.windLP.type = "lowpass";
      this.windLP.frequency.value = 7e3;
      this.windLP.connect(this.windG);
      this.windG.connect(this.ambBus);
      try {
        await C3.audioWorklet.addModule(URL.createObjectURL(new Blob([WIND], { type: "application/javascript" })));
        this.wind = new AudioWorkletNode(C3, "uc-wind", { numberOfInputs: 0, outputChannelCount: [2] });
        this.wind.connect(this.windLP);
      } catch (e) {
        const s = C3.createBufferSource();
        s.buffer = this.buf.get("loop_flap")[0];
        s.loop = true;
        s.playbackRate.value = 0.3;
        s.connect(this.windLP);
        s.start();
      }
      this.ready = true;
      this.initSpeech();
    }
    async loadManifest() {
      for (const k in MANIFEST) {
        try {
          const list = [];
          for (const url of MANIFEST[k]) {
            const ab = await (await fetch(url)).arrayBuffer();
            list.push(await this.ctx.decodeAudioData(ab));
          }
          if (list.length) this.buf.set(k, list);
        } catch (e) {
        }
      }
    }
    setVolumes(v) {
      Object.assign(this.vol, v);
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(this.vol.master, t, 0.05);
      this.sfx.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
      this.ambBus.gain.setTargetAtTime(this.vol.amb, t, 0.05);
    }
    resume() {
      if (this.ctx && this.ctx.state !== "running") this.ctx.resume();
    }
    // ------------------------------------------------ propagación
    prop(x, y, z = 1.2) {
      const L = this.lis;
      if (!L) return { g: 0, lp: 2e4, pan: 0, d: 0, delay: 0, tr: 1 };
      const W = this.g.world, d = Math.hypot(x - L.x, y - L.y);
      let tr = 1;
      if (d > 0.5) tr = W.transmission(x, y, L.x, L.y, clamp(z, 0.5, 2)).tr;
      let px = x, py = y, de = d, lp = 2e4, gd = tr;
      if (tr < 0.7) {
        lp = 350 + 19e3 * Math.pow(tr, 0.45);
        const sp = W.soundPath(x, y);
        if (sp && sp.len < 150) {
          const det = Math.max(0, sp.len - d), gdf = 0.85 * Math.pow(0.93, det);
          if (gdf > gd) {
            gd = gdf;
            px = sp.x;
            py = sp.y;
            de = Math.max(d, sp.len);
            lp = 15e3 / (1 + det * 0.22);
          }
        }
      }
      lp = Math.min(lp, 2e4 / (1 + de / 55));
      const att = Math.min(1.5, 2.6 / (de + 1.2));
      const pd = Math.hypot(px - L.x, py - L.y), pan = clamp((px - L.x) / Math.max(2.5, pd), -1, 1) * 0.85;
      return { g: att * gd, lp, pan, d: de, delay: de / 343, tr: gd };
    }
    envAt(x, y) {
      const k = (x / 2 | 0) * 1e3 + (y / 2 | 0), c = this.env.get(k);
      if (c && c.v === this.g.world.airVersion) return c.w;
      const p = this.g.world.probe(x, y);
      let w;
      if (p.roof) {
        const m = p.mean, s = clamp((6 - m) / 3, 0, 1), h = clamp((m - 8) / 6, 0, 1);
        w = [["small", s], ["medium", clamp(1 - s - h, 0, 1)], ["hall", h]];
      } else {
        const a = clamp((p.encl - 0.55) / 0.3, 0, 1) * clamp((8 - p.med) / 5, 0, 1), st = clamp((p.encl - 0.22) / 0.3, 0, 1) * (1 - a);
        w = [["alley", a], ["street", st], ["open", clamp(1 - a - st, 0, 1)]];
      }
      this.env.set(k, { v: this.g.world.airVersion, w });
      return w;
    }
    pick(key) {
      const v = this.buf.get(key);
      if (!v) return null;
      let i = R.int(0, v.length - 1);
      if (v.length > 1 && i === this.last[key]) i = (i + 1) % v.length;
      this.last[key] = i;
      return v[i];
    }
    play(key, x, y, o = {}) {
      if (!this.ready) return null;
      const b = o.buf || this.pick(key);
      if (!b) return null;
      const P = o.pr || this.prop(x, y, o.z ?? 1.2), lvl = (o.gain ?? 1) * P.g;
      if (lvl < 15e-4) return null;
      if (this.active > 72 && lvl < 0.06) return null;
      const C3 = this.ctx, t = C3.currentTime + (o.noDelay ? 0 : P.delay) + (o.at || 0);
      const s = C3.createBufferSource();
      s.buffer = b;
      s.playbackRate.value = o.rate ?? 1 + rnd(-0.035, 0.035);
      const g = C3.createGain();
      g.gain.value = lvl;
      const f = C3.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = P.lp;
      f.Q.value = 0.5;
      const pn = C3.createStereoPanner();
      pn.pan.value = P.pan;
      s.connect(g);
      g.connect(f);
      f.connect(pn);
      pn.connect(o.bus || this.sfx);
      const wet = o.wet ?? 0.25;
      const nodes = [s, g, f, pn];
      if (wet > 0) for (const [type, w] of this.envAt(x, y)) {
        if (w < 0.06) continue;
        const sg = C3.createGain();
        sg.gain.value = (o.gain ?? 1) * wet * w * Math.sqrt(P.g) * Math.sqrt(P.tr) * 0.6;
        f.connect(sg);
        sg.connect(this.rev[type]);
        nodes.push(sg);
      }
      s.start(t);
      this.active++;
      s.onended = () => {
        this.active--;
        for (const n of nodes) try {
          n.disconnect();
        } catch (e) {
        }
      };
      return s;
    }
    // ------------------------------------------------ eventos del juego
    gunshot(w, x, y, z, isPlayer) {
      if (!this.ready) return;
      const P = this.prop(x, y, z), d = P.d;
      const near2 = clamp(1 - (d - 35) / 75, 0, 1), far = clamp((d - 12) / 55, 0, 1);
      if (near2 > 0.01) this.play("gun_" + w, x, y, { pr: P, gain: (isPlayer ? 0.85 : 1.5) * near2, wet: isPlayer ? 0.7 : 0.6 });
      if (far > 0.01) this.play("gund_" + w, x, y, { pr: Object.assign({}, P, { lp: Math.min(P.lp, 5e3) }), gain: 3.2 * far, wet: 0.3 });
      if (isPlayer) {
        const e = this.envAt(x, y);
        if (e[0][0] === "small" && e[0][1] > 0.6) this.ring(0.06);
      }
    }
    crack(x, y, miss, sup, sx, sy) {
      if (!this.ready) return;
      const P = this.prop(x, y, 1.5);
      P.delay = 0;
      if (sup) this.play("crack", x, y, { pr: P, gain: clamp(2.2 / (miss + 0.7), 0.25, 2.4), wet: 0.35, noDelay: true });
      else this.play("whiz", x, y, { pr: P, gain: clamp(1.2 / (miss + 0.5), 0.2, 1.5), wet: 0.1, noDelay: true });
      if (miss < 1.2) this.ring(0.04);
    }
    impact(snd, x, y, z, rico) {
      if (!this.ready || snd === "none") return;
      if (snd === "ricochet") {
        this.play("ric", x, y, { gain: 0.9, wet: 0.3, z });
        return;
      }
      const key = this.buf.has("imp_" + snd) ? "imp_" + snd : "imp_concrete";
      this.play(key, x, y, { gain: snd === "flesh" ? 1 : snd === "plate" || snd === "helmet" ? 1.4 : 0.85, wet: 0.35, z });
      if (rico) this.play("ric", x, y, { gain: 0.95, wet: 0.35, z, rate: rnd(0.88, 1.12) });
    }
    // pasos: cada superficie igualada a la misma energía (medida en el banco) y después a su sonoridad real:
    // arena y tierra amortiguan, la baldosa y la madera suenan más. Muy por debajo de un disparo y, los ajenos,
    // se apagan antes con la distancia que un ruido fuerte.
    step(surf, x, y, loud, isPlayer, sprint) {
      if (!this.ready) return;
      const sf = this.buf.has("step_" + surf) ? surf : "concrete", k = "step_" + sf;
      const sg = STEP_GAIN[sf] ?? 1, d = this.lis ? Math.hypot(x - this.lis.x, y - this.lis.y) : 0, fall = isPlayer ? 1 : 1 / (1 + d / 10);
      this.play(k, x, y, { gain: loud * sg * fall * (isPlayer ? 0.17 : 0.55), wet: 0.12, z: 0.1 });
      if (loud > 0.5) this.play("gear", x, y, { gain: loud * fall * (isPlayer ? 0.07 : 0.15), wet: 0.06 });
    }
    // explosión: cercana y lejana mezcladas por distancia, con zumbido de oídos si es muy cerca
    explosion(x, y, z = 0.5, size = 1) {
      if (!this.ready) return;
      const P = this.prop(x, y, z), d = P.d;
      const near2 = clamp(1 - (d - 45) / 110, 0, 1), far = clamp((d - 15) / 70, 0, 1);
      if (near2 > 0.01) this.play("expl_close", x, y, { pr: P, gain: 3.2 * near2 * size, wet: 0.75 });
      if (far > 0.01) this.play("expl_far", x, y, { pr: Object.assign({}, P, { lp: Math.min(P.lp, 3e3) }), gain: 5 * far * size, wet: 0.35 });
      if (d < 14) this.ring(clamp(1.2 - d / 12, 0.15, 1));
    }
    foley(key, x, y, gn = 1) {
      if (this.ready && this.buf.has(key)) this.play(key, x, y, { gain: gn * 0.32, wet: 0.25 });
    }
    oneShot(key, x, y, gn = 1) {
      this.foley(key, x, y, gn);
    }
    casing(x, y, gm, final) {
      if (!this.ready) return;
      const soft = gm === GM.SAND || gm === GM.DIRT || gm === GM.GRASS;
      this.play(soft ? "casing_soft" : "casing_hard", x, y, { gain: (soft ? 0.09 : 0.15) * (final ? 0.6 : 1), wet: 0.12, z: 0 });
    }
    voice(kind, x, y, id) {
      if (!this.ready) return;
      const v = this.buf.get("voice_" + kind);
      if (!v) return;
      this.play("voice_" + kind, x, y, { buf: v[(id * 3 + R.int(0, 2)) % v.length], rate: 0.88 + id % 6 * 0.045, gain: kind === "pain" ? 0.9 : 1.15, wet: 0.4 });
    }
    // habla sintética. Las frases se generan en un hilo aparte (speechWorker) y se guardan: la primera vez una
    // frase sale con unos milisegundos de retraso en lugar de congelar el juego. Si el navegador no admite
    // workers de módulo, se sintetiza aquí mismo.
    initSpeech() {
      this.vcache = /* @__PURE__ */ new Map();
      this.vreq = /* @__PURE__ */ new Map();
      this.vseq = 0;
      this.lastVar = {};
      try {
        this.vw = window.__speechWorkerURL ? new Worker(window.__speechWorkerURL) : new Worker(new URL("./speechWorker.js", import_meta.url), { type: "module" });
        this.vw.onmessage = (e) => this.onVoice(e.data);
        this.vw.onerror = (e) => {
          console.warn("Voces: worker no disponible, s\xEDntesis en el hilo principal", e.message || "");
          this.vw = null;
          const pend = [...this.vreq.values()];
          this.vreq.clear();
          for (const q of pend) {
            const [lang, sit, v, spk, radio2] = q.key.split("|");
            for (const p of q.plays.length ? q.plays : [null]) this.requestVoice(lang, sit, +v, +spk, radio2 === "1", p);
          }
        };
      } catch (e) {
        this.vw = null;
      }
    }
    voiceKey(lang, sit, v, spk, radio2) {
      return lang + "|" + sit + "|" + v + "|" + spk + "|" + (radio2 ? 1 : 0);
    }
    storeVoice(key, a) {
      const b = this.ctx.createBuffer(1, a.length, VSR);
      b.copyToChannel(a, 0);
      this.vcache.set(key, b);
      while (this.vcache.size > 260) this.vcache.delete(this.vcache.keys().next().value);
      return b;
    }
    onVoice({ id, a }) {
      const q = this.vreq.get(id);
      if (!q) return;
      this.vreq.delete(id);
      const b = this.storeVoice(q.key, a);
      for (const p of q.plays) if (this.ctx.currentTime - p.t < 1.2) this.playVoice(b, p);
    }
    requestVoice(lang, sit, v, spk, radio2, play) {
      const key = this.voiceKey(lang, sit, v, spk, radio2);
      for (const q of this.vreq.values()) if (q.key === key) {
        if (play) q.plays.push(play);
        return;
      }
      if (!this.vw) {
        const L = LINES[lang][sit], mode = L[0];
        let a = synth(lang, L[v + 1], mode === "r" ? "n" : mode, speaker(lang, spk), v + 1 + spk * 31);
        if (radio2) a = radioize(a, v * 7 + spk);
        const b = this.storeVoice(key, a);
        if (play) this.playVoice(b, play);
        return;
      }
      const id = ++this.vseq;
      this.vreq.set(id, { key, plays: play ? [play] : [] });
      this.vw.postMessage({ id, lang, sit, v, spk, radio: radio2 });
    }
    // precalienta en segundo plano las frases más frecuentes
    prewarm(list) {
      for (const [lang, sit, spk, radio2] of list) {
        const L = LINES[lang][sit];
        if (!L) continue;
        for (let v = 0; v < L.length - 1; v++) {
          const key = this.voiceKey(lang, sit, v, spk, radio2 || L[0] === "r");
          if (!this.vcache.has(key)) this.requestVoice(lang, sit, v, spk, radio2 || L[0] === "r", null);
        }
      }
    }
    playVoice(b, p) {
      if (p.headset) this.play(null, this.lis ? this.lis.x : p.x, this.lis ? this.lis.y : p.y, { buf: b, gain: 0.5 * p.gain, wet: 0, noDelay: true, rate: 1, z: 1.6 });
      else this.play(null, p.x, p.y, { buf: b, gain: 1.25 * p.g * p.gain, wet: 0.4, rate: 1, z: 1.6 });
    }
    speak(lang, sit, x, y, spk = 0, o = {}) {
      if (!this.ready) return 0;
      const L = LINES[lang] && LINES[lang][sit];
      if (!L) return 0;
      if (!this.vcache) this.initSpeech();
      const mode = L[0], nv = L.length - 1, lk = lang + sit + spk;
      let v = o.variant ?? R.int(0, nv - 1);
      if (nv > 1 && this.lastVar[lk] === v) v = (v + 1) % nv;
      this.lastVar[lk] = v;
      const radio2 = mode === "r" || !!o.headset, key = this.voiceKey(lang, sit, v, spk, radio2);
      const play = { x, y, headset: !!o.headset, gain: o.gain ?? 1, g: mode === "s" ? 1.55 : mode === "w" ? 0.32 : mode === "p" ? 1.2 : mode === "r" ? 0.8 : 1, t: this.ctx.currentTime };
      const b = this.vcache.get(key);
      if (b) {
        this.vcache.delete(key);
        this.vcache.set(key, b);
        this.playVoice(b, play);
        return speechDur(lang, sit);
      }
      this.requestVoice(lang, sit, v, spk, radio2, play);
      return speechDur(lang, sit);
    }
    radio(x, y) {
      this.play("radio", x, y, { gain: 0.4, wet: 0.1 });
    }
    hurt(k) {
      if (!this.ready) return;
      this.play("hurt", this.lis.x, this.lis.y, { gain: 0.8 * k, wet: 0, noDelay: true });
      this.ring(0.35 * k);
    }
    ring(a) {
      if (!this.ready) return;
      const t = this.ctx.currentTime, cur = this.tinG.gain.value;
      this.tinG.gain.cancelScheduledValues(t);
      this.tinG.gain.setValueAtTime(Math.max(cur, 0), t);
      this.tinG.gain.linearRampToValueAtTime(Math.min(0.06, cur + a * 0.12), t + 0.05);
      this.tinG.gain.setTargetAtTime(0, t + 0.3, 1.2 + a * 3);
      this.muffle.frequency.cancelScheduledValues(t);
      this.muffle.frequency.setValueAtTime(this.muffle.frequency.value, t);
      this.muffle.frequency.linearRampToValueAtTime(Math.max(700, 2e4 - a * 5e4), t + 0.04);
      this.muffle.frequency.setTargetAtTime(2e4, t + 0.2, 0.6 + a * 2.5);
    }
    // ------------------------------------------------ emisores en bucle y ambiente
    addEmitter(key, x, y, gain2) {
      const C3 = this.ctx, b = this.buf.get("loop_" + key);
      if (!b) return;
      const s = C3.createBufferSource();
      s.buffer = b[0];
      s.loop = true;
      s.playbackRate.value = rnd(0.96, 1.04);
      const g = C3.createGain();
      g.gain.value = 0;
      const f = C3.createBiquadFilter();
      f.type = "lowpass";
      const pn = C3.createStereoPanner();
      s.connect(g);
      g.connect(f);
      f.connect(pn);
      pn.connect(this.sfx);
      const sd = C3.createGain();
      sd.gain.value = 0;
      f.connect(sd);
      const e = this.envAt(x, y);
      sd.connect(this.rev[e.reduce((a, b2) => b2[1] > a[1] ? b2 : a)[0]]);
      s.start(C3.currentTime + rnd(0, 1));
      this.emit.push({ key, x, y, gain: gain2, g, f, pn, sd });
    }
    update(dt, st) {
      if (!this.ready) return;
      const C3 = this.ctx, t = C3.currentTime, L = st.listener, W = this.g.world;
      this.lis = { x: L.x, y: L.y };
      this._sfT = (this._sfT || 0) - dt;
      if (this._sfT <= 0) {
        const F2 = this.field || (this.field = new FieldRunner(W));
        if (F2.stale(L.x, L.y)) {
          F2.run(L.x, L.y);
          this._sfT = 0.25;
        }
      }
      this._emT = (this._emT || 0) - dt;
      if (this._emT <= 0) {
        this._emT = 0.12;
        for (const e of this.emit) {
          const d = dist(e.x, e.y, L.x, L.y);
          if (d > 75) {
            e.g.gain.setTargetAtTime(0, t, 0.3);
            continue;
          }
          const P2 = this.prop(e.x, e.y, 1);
          e.g.gain.setTargetAtTime(P2.g * e.gain * 0.55, t, 0.12);
          e.f.frequency.setTargetAtTime(P2.lp, t, 0.12);
          e.pn.pan.setTargetAtTime(P2.pan, t, 0.12);
          e.sd.gain.setTargetAtTime(Math.sqrt(P2.g) * e.gain * 0.12, t, 0.2);
        }
      }
      const inside2 = st.indoor;
      this.windG.gain.setTargetAtTime(inside2 ? 0.05 : st.night ? 0.16 : 0.26, t, 0.6);
      this.windLP.frequency.setTargetAtTime(inside2 ? 700 : 7e3, t, 0.6);
      if (this.wind) this.wind.parameters.get("amount").setTargetAtTime(st.night ? 0.35 : 0.6, t, 2);
      const P = st.player;
      if (P) {
        this.breathT -= dt;
        if (P.breath > 0.32 && this.breathT <= 0) {
          this.play(this.breathIn ? "breath_in" : "breath_out", L.x, L.y, { gain: clamp(P.breath, 0, 1) * 0.32, wet: 0.05, noDelay: true });
          this.breathIn = !this.breathIn;
          this.breathT = (this.breathIn ? 1 : 0.75) * (1.6 - P.breath * 0.8);
        }
        this.heartT -= dt;
        if (P.heart > 0 && this.heartT <= 0) {
          this.play("heartbeat", L.x, L.y, { gain: P.heart * 0.5, wet: 0, noDelay: true });
          this.heartT = 1.05 - P.heart * 0.45;
        }
      }
      const T3 = this.timers;
      for (const k in T3) T3[k] -= dt;
      if (!st.night && T3.birds <= 0) {
        T3.birds = rnd(2.5, 8);
        const trees = st.trees;
        if (trees.length) {
          const tr = trees[R.int(0, trees.length - 1)];
          if (dist(tr.x, tr.y, L.x, L.y) < 45) this.play("birds", tr.x, tr.y, { gain: 0.55, wet: 0.3, z: 5 });
        }
      }
      if (st.night && T3.crick <= 0) {
        T3.crick = rnd(0.8, 2.5);
        const a = rnd(0, 6.28), r = rnd(6, 25);
        this.play("cricket", L.x + Math.cos(a) * r, L.y + Math.sin(a) * r, { gain: 0.35, wet: 0.2, z: 0 });
      }
      if (st.night && T3.dog <= 0) {
        T3.dog = rnd(14, 35);
        this.far("dog", rnd(0, 6.28), 0.12, 900);
      }
      if (T3.battle <= 0) {
        T3.battle = rnd(7, 22);
        const a = rnd(0, 6.28), w = R.pick(["akm", "akm", "pkm", "ak74", "m4"]), n = R.int(2, 9), gap = 60 / (w === "pkm" ? 680 : 600), g = rnd(0.05, 0.16);
        for (let k = 0; k < n; k++) this.far("gund_" + w, a, g * rnd(0.8, 1.1), rnd(700, 1500), k * gap * rnd(0.9, 1.3));
      }
      if (T3.boom <= 0) {
        T3.boom = rnd(40, 100);
        this.far("boom", rnd(0, 6.28), rnd(0.12, 0.3), 600);
      }
      if (T3.heli <= 0) {
        T3.heli = rnd(80, 160);
        this.heli();
      }
    }
    far(key, ang, g, lp, at = 0) {
      this.play(key, this.lis.x, this.lis.y, { pr: { g, lp, pan: Math.cos(ang) * 0.8, d: 500, delay: 0, tr: 1 }, at, wet: 0.2, bus: this.ambBus });
    }
    heli() {
      const C3 = this.ctx, b = this.pick("heli");
      if (!b) return;
      const s = C3.createBufferSource();
      s.buffer = b;
      const g = C3.createGain();
      g.gain.value = 0.32;
      const pn = C3.createStereoPanner();
      const t = C3.currentTime, dir = R.next() < 0.5 ? -1 : 1;
      pn.pan.setValueAtTime(-0.9 * dir, t);
      pn.pan.linearRampToValueAtTime(0.9 * dir, t + 13);
      s.connect(g);
      g.connect(pn);
      pn.connect(this.ambBus);
      s.start(t);
    }
  };

  // js/ui/icons.js
  var NOISE = null;
  function noisePat(x) {
    if (!NOISE) {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const k = c.getContext("2d"), im = k.createImageData(128, 128);
      let s = 1234567;
      for (let i = 0; i < im.data.length; i += 4) {
        s = s * 1103515245 + 12345 & 2147483647;
        const v = 128 + (s >> 8) % 120 - 60;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
        im.data[i + 3] = 255;
      }
      k.putImageData(im, 0, 0);
      NOISE = c;
    }
    return x.createPattern(NOISE, "repeat");
  }
  var PXS = 1;
  function trace(x, s) {
    x.beginPath();
    if (s.r) {
      const [a, b, w, h, r = 0] = s.r;
      x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h);
      return [a, b, a + w, b + h];
    }
    if (s.e) {
      const [cx, cy, rx, ry] = s.e;
      x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      return [cx - rx, cy - ry, cx + rx, cy + ry];
    }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const bb = (X, Y) => {
      x0 = Math.min(x0, X);
      y0 = Math.min(y0, Y);
      x1 = Math.max(x1, X);
      y1 = Math.max(y1, Y);
    };
    s.p.forEach((q, i) => {
      if (q[0] === "q") {
        x.quadraticCurveTo(q[1], q[2], q[3], q[4]);
        bb(q[3], q[4]);
        bb(q[1], q[2]);
      } else if (q[0] === "c") {
        x.bezierCurveTo(q[1], q[2], q[3], q[4], q[5], q[6]);
        bb(q[5], q[6]);
      } else {
        i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]);
        bb(q[0], q[1]);
      }
    });
    x.closePath();
    return [x0, y0, x1, y1];
  }
  function part(x, s) {
    const b = trace(x, s);
    x.save();
    x.fillStyle = s.c;
    x.fill();
    x.clip();
    const h = b[3] - b[1] || 1, hl = s.hl ?? 0.16, sh = s.sh ?? 0.38;
    const g = x.createLinearGradient(0, b[1], 0, b[3]);
    g.addColorStop(0, `rgba(255,255,255,${hl})`);
    g.addColorStop(0.35, "rgba(255,255,255,0)");
    g.addColorStop(0.7, "rgba(0,0,0,0)");
    g.addColorStop(1, `rgba(0,0,0,${sh})`);
    x.fillStyle = g;
    x.fillRect(b[0], b[1], b[2] - b[0], h);
    if (s.wood) {
      x.globalAlpha = 0.22;
      x.strokeStyle = "#2a160a";
      x.lineWidth = PXS * 0.9;
      for (let k = 0; k < 9; k++) {
        const yy = b[1] + (k + 0.5) * h / 9;
        x.beginPath();
        x.moveTo(b[0], yy);
        for (let X = b[0]; X <= b[2]; X += (b[2] - b[0]) / 8) x.lineTo(X, yy + Math.sin(X * 0.05 + k * 1.7) * h * 0.05);
        x.stroke();
      }
      x.globalAlpha = 1;
    }
    if (s.metal) {
      const y = b[1] + h * 0.22;
      const g2 = x.createLinearGradient(0, y - h * 0.12, 0, y + h * 0.12);
      g2.addColorStop(0, "rgba(255,255,255,0)");
      g2.addColorStop(0.5, `rgba(255,255,255,${s.metal})`);
      g2.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g2;
      x.fillRect(b[0], y - h * 0.12, b[2] - b[0], h * 0.24);
    }
    if (s.grain !== 0) {
      x.globalCompositeOperation = "overlay";
      x.globalAlpha = s.grain ?? 0.16;
      x.fillStyle = noisePat(x);
      x.save();
      x.scale(PXS, PXS);
      x.fillRect(b[0] / PXS, b[1] / PXS, (b[2] - b[0]) / PXS, h / PXS);
      x.restore();
      x.globalAlpha = 1;
      x.globalCompositeOperation = "source-over";
    }
    if (s.bevel !== 0 && s.c !== "transparent") {
      const o = PXS * 1.3;
      x.lineWidth = PXS * 1.6;
      x.save();
      x.translate(0, o);
      trace(x, s);
      x.restore();
      x.strokeStyle = `rgba(255,255,255,${s.bev ?? 0.22})`;
      x.stroke();
      x.save();
      x.translate(0, -o);
      trace(x, s);
      x.restore();
      x.strokeStyle = "rgba(0,0,0,0.35)";
      x.stroke();
    }
    x.restore();
    if (s.edge !== 0) {
      trace(x, s);
      x.lineWidth = PXS * (s.lw || 1);
      x.strokeStyle = s.edge || "rgba(0,0,0,0.6)";
      x.stroke();
    }
    return b;
  }
  var line = (x, pts, c, w, cap = "round") => {
    x.beginPath();
    pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]));
    x.strokeStyle = c;
    x.lineWidth = w;
    x.lineCap = cap;
    x.stroke();
  };
  var dot = (x, cx, cy, r, c) => {
    x.beginPath();
    x.arc(cx, cy, r, 0, 7);
    x.fillStyle = c;
    x.fill();
  };
  function rail(x, x0, y0, len, h, c = "#1d1e20", down = false) {
    part(x, { r: [x0, y0, len, h, 1], c, metal: 0.08 });
    x.fillStyle = "rgba(0,0,0,0.55)";
    for (let X = x0 + 4; X < x0 + len - 3; X += 10) x.fillRect(X, down ? y0 + h * 0.45 : y0, 4.5, h * 0.55);
    x.fillStyle = "rgba(255,255,255,0.09)";
    for (let X = x0 + 8.5; X < x0 + len - 3; X += 10) x.fillRect(X, down ? y0 + h - 1.5 : y0, 5, 1.2);
  }
  function fit(x, box2, W, H, pad = 0.06) {
    const bw = box2[2] - box2[0], bh = box2[3] - box2[1], s = Math.min(W * (1 - pad * 2) / bw, H * (1 - pad * 2) / bh);
    x.translate(W / 2, H / 2);
    x.scale(s, s);
    x.translate(-(box2[0] + bw / 2), -(box2[1] + bh / 2));
    PXS = 1 / s;
    x.lineJoin = "round";
  }
  function softShadow(x, fn) {
    const cv = x.canvas, c = document.createElement("canvas");
    c.width = cv.width;
    c.height = cv.height;
    const k = c.getContext("2d");
    k.setTransform(x.getTransform());
    k.lineJoin = "round";
    fn(k);
    x.save();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.shadowColor = "rgba(205,215,200,0.22)";
    x.shadowBlur = Math.max(2, cv.width / 90);
    x.drawImage(c, 0, 0);
    x.shadowColor = "rgba(0,0,0,0.65)";
    x.shadowBlur = Math.max(2, cv.width / 60);
    x.shadowOffsetY = Math.max(1, cv.height / 80);
    x.drawImage(c, 0, 0);
    x.shadowColor = "transparent";
    x.globalCompositeOperation = "lighter";
    x.globalAlpha = LIFT;
    x.drawImage(c, 0, 0);
    x.restore();
  }
  var LIFT = 0.1;
  var BLK = "#1e1f21";
  var BLK2 = "#2a2b2e";
  var PARK = "#2c2d2b";
  var OD = "#4e5338";
  var WOOD = "#7a4726";
  var WOOD2 = "#8a5530";
  var PLUM = "#5a2e26";
  var BRASS = "#c9a04a";
  var COPPER = "#b8683a";
  var STANAG = (x, X, Y, k = 1) => {
    part(x, { p: [[X, Y], [X + 56, Y], [X + 60, Y + 90 * k], [X + 66, Y + 172 * k], [X + 10, Y + 180 * k], [X + 4, Y + 92 * k]], c: "#34373a", metal: 0.1, hl: 0.12 });
    line(x, [[X + 6, Y + 30], [X + 9, Y + 168 * k]], "rgba(255,255,255,0.07)", 3);
    part(x, { r: [X + 7, Y + 170 * k, 62, 14, 3], c: "#26282a" });
  };
  function gunM4(x, gl) {
    part(x, { r: [150, 22, 96, 22, 4], c: BLK2, metal: 0.25 });
    part(x, { p: [[10, 12], [36, 8], [168, 16], [176, 24], [176, 48], [150, 54], [40, 84], [10, 88]], c: BLK, hl: 0.14 });
    part(x, { p: [[56, 30], [150, 24], [150, 42], [56, 62]], c: "#151618", edge: 0, grain: 0, bevel: 0 });
    part(x, { r: [96, 20, 50, 7, 3], c: "#18191b" });
    part(x, { r: [0, 8, 14, 84, 3], c: "#101112" });
    for (let k = 0; k < 6; k++) line(x, [[2, 18 + k * 12], [12, 18 + k * 12]], "rgba(255,255,255,0.07)", 2);
    part(x, { p: [[266, 62], [308, 62], [302, 76], [292, 146], [282, 154], [248, 150], [246, 138]], c: BLK, hl: 0.14 });
    for (let k = 0; k < 4; k++) line(x, [[262 + k * 2, 84 + k * 14], [292 - k * 1.5, 86 + k * 14]], "rgba(255,255,255,0.05)", 2);
    line(x, [[306, 64], [312, 82], [360, 84], [362, 64]], BLK2, 4);
    line(x, [[322, 62], [326, 76], [330, 78]], "#111", 3);
    part(x, { p: [[232, 36], [430, 36], [430, 64], [418, 72], [404, 72], [400, 66], [306, 66], [262, 66], [240, 58]], c: "#2c2e30", metal: 0.14 });
    STANAG(x, 344, 60, 1);
    part(x, { r: [342, 58, 64, 14, 2], c: "#2c2e30", metal: 0.1 });
    part(x, { p: [[236, 2], [432, 2], [432, 38], [236, 38]], c: "#303234", metal: 0.22 });
    part(x, { r: [296, 15, 52, 12, 1], c: "#0d0d0e", grain: 0 });
    line(x, [[298, 17], [346, 17]], "rgba(255,255,255,0.15)", 1.5);
    dot(x, 380, 24, 6, "#202123");
    dot(x, 379, 23, 2.5, "rgba(255,255,255,0.12)");
    part(x, { r: [232, 4, 22, 8, 2], c: "#202123" });
    rail(x, 240, -4, 192, 10);
    part(x, { r: [318, -16, 52, 14, 2], c: "#202123" });
    part(x, { r: [300, -46, 96, 32, 9], c: "#1a1b1d", metal: 0.22 });
    part(x, { r: [290, -48, 14, 36, 4], c: "#131415" });
    part(x, { r: [392, -48, 14, 36, 4], c: "#131415" });
    dot(x, 340, -48, 6, "#242528");
    line(x, [[300, -40], [392, -40]], "rgba(255,255,255,0.1)", 2);
    const hgEnd = gl ? 600 : 632;
    part(x, { p: [[432, 0], [hgEnd, 0], [hgEnd, 48], [432, 48]], c: "#26282a", hl: 0.12 });
    rail(x, 434, -6, hgEnd - 438, 9);
    if (!gl) rail(x, 434, 44, hgEnd - 438, 9, "#1d1e20", true);
    for (let X = 452; X < hgEnd - 20; X += 34) part(x, { r: [X, 16, 22, 12, 6], c: "#0f1011", grain: 0, edge: "rgba(255,255,255,0.08)" });
    part(x, { r: [hgEnd, 14, 860 - hgEnd - 52, 12, 3], c: PARK, metal: 0.22 });
    part(x, { p: [[640, 4], [676, 4], [676, 34], [664, 40], [640, 34]], c: BLK2, metal: 0.12 });
    part(x, { p: [[646, 4], [670, 4], [664, -26], [652, -26]], c: BLK2 });
    part(x, { r: [806, 9, 50, 22, 3], c: "#202123", metal: 0.2 });
    for (let k = 0; k < 3; k++) part(x, { r: [818 + k * 11, 12, 6, 6, 1], c: "#090909", grain: 0, edge: 0 });
    if (gl) {
      part(x, { r: [450, 50, 270, 28, 6], c: "#2a2c2e", metal: 0.25 });
      part(x, { r: [446, 48, 64, 34, 5], c: "#232527", metal: 0.12 });
      line(x, [[474, 82], [478, 98], [500, 98], [502, 84]], BLK2, 3.5);
      part(x, { r: [714, 48, 10, 32, 2], c: "#151617" });
      for (let X = 540; X < 700; X += 26) line(x, [[X, 54], [X, 74]], "rgba(0,0,0,0.35)", 2);
    }
    dot(x, 300, 48, 5, "#121314");
    line(x, [[300, 48], [316, 44]], "#121314", 3);
    dot(x, 252, 48, 2.6, "#121314");
    dot(x, 412, 48, 2.6, "#121314");
  }
  function gunM249(x) {
    part(x, { p: [[0, 14], [20, 8], [196, 26], [196, 70], [20, 104], [0, 108]], c: "#232426", hl: 0.12 });
    part(x, { r: [0, 10, 14, 100, 3], c: "#121314" });
    part(x, { p: [[60, 40], [170, 34], [170, 56], [60, 74]], c: "#17181a", grain: 0, edge: 0 });
    part(x, { p: [[190, 10], [520, 10], [520, 74], [430, 74], [420, 66], [190, 66]], c: "#2c2e30", metal: 0.16 });
    part(x, { p: [[300, -6], [468, -6], [474, 10], [296, 10]], c: "#26282a", metal: 0.18 });
    rail(x, 312, -16, 150, 10);
    part(x, { r: [392, 10, 34, 8, 1], c: "#111" });
    line(x, [[200, 40], [520, 40]], "rgba(0,0,0,0.35)", 2);
    part(x, { p: [[262, 64], [300, 64], [292, 82], [282, 150], [250, 148], [254, 90]], c: BLK });
    line(x, [[300, 68], [306, 86], [356, 86], [360, 66]], BLK2, 4);
    part(x, { p: [[360, 70], [470, 70], [478, 76], [478, 170], [470, 178], [366, 178], [358, 170], [358, 76]], c: OD, hl: 0.2, sh: 0.45 });
    part(x, { r: [374, 92, 88, 46, 6], c: "#444930" });
    line(x, [[376, 104], [460, 104]], "rgba(0,0,0,0.3)", 2);
    for (let k = 0; k < 6; k++) {
      part(x, { r: [430 + k * 12, 50, 8, 22, 2], c: BRASS, metal: 0.4, edge: "rgba(60,40,10,0.6)" });
      dot(x, 434 + k * 12, 50, 3.4, COPPER);
    }
    part(x, { p: [[520, 14], [640, 14], [640, 62], [520, 62]], c: "#25272a" });
    part(x, { r: [640, 46, 240, 12, 3], c: "#262626", metal: 0.15 });
    part(x, { r: [640, 22, 340, 14, 3], c: PARK, metal: 0.22 });
    part(x, { r: [640, 14, 180, 8, 2], c: "#1c1c1c" });
    for (let X = 650; X < 815; X += 16) part(x, { r: [X, 15, 8, 5, 1], c: "#080808", grain: 0, edge: 0 });
    part(x, { p: [[600, 10], [616, -26], [700, -26], [716, 10]], c: "transparent", edge: "#1a1a1a", lw: 6, grain: 0, hl: 0, sh: 0 });
    part(x, { r: [880, 34, 120, 8, 3], c: "#1d1d1d", metal: 0.15 });
    part(x, { r: [880, 44, 120, 8, 3], c: "#1d1d1d", metal: 0.15 });
    part(x, { r: [976, 16, 42, 26, 3], c: "#202020", metal: 0.2 });
    part(x, { p: [[990, 16], [1006, 16], [1002, -10], [994, -10]], c: "#202020" });
  }
  function gunPKM(x) {
    part(x, { p: [[0, 18], [22, 10], [250, 28], [250, 66], [22, 116], [0, 120]], c: "#4a2c1c", wood: 1 });
    part(x, { p: [[60, 44], [200, 34], [200, 54], [60, 84]], c: "#0b0b0b", grain: 0, edge: "rgba(0,0,0,0.6)" });
    part(x, { r: [0, 14, 12, 108, 2], c: "#1a1a1a" });
    part(x, { p: [[244, 16], [600, 16], [600, 70], [244, 70]], c: "#2b2b2a", metal: 0.14 });
    part(x, { p: [[330, 0], [560, 0], [566, 16], [326, 16]], c: "#303030", metal: 0.22 });
    for (let X = 260; X < 590; X += 30) dot(x, X, 58, 2.6, "#121212");
    part(x, { p: [[290, 68], [328, 68], [320, 84], [310, 148], [280, 146], [284, 100]], c: "#4a2c1c", wood: 1 });
    line(x, [[328, 72], [334, 92], [380, 92], [384, 72]], "#232323", 4);
    part(x, { p: [[400, 70], [530, 70], [530, 180], [400, 180]], c: "#4c5236", hl: 0.18, sh: 0.45 });
    part(x, { r: [410, 84, 110, 6, 2], c: "#3c4128" });
    part(x, { r: [410, 160, 110, 6, 2], c: "#3c4128" });
    part(x, { r: [450, 60, 30, 12, 3], c: "#2e3220" });
    part(x, { r: [600, 30, 470, 16, 4], c: PARK, metal: 0.22 });
    for (let X = 620; X < 760; X += 12) line(x, [[X, 33], [X, 43]], "rgba(0,0,0,0.4)", 3);
    part(x, { r: [600, 52, 300, 10, 3], c: "#262626" });
    part(x, { r: [880, 10, 30, 36, 3], c: "#262626", metal: 0.15 });
    part(x, { p: [[640, 30], [660, -18], [740, -18], [756, 30]], c: "transparent", edge: "#2a2a2a", lw: 6, grain: 0, hl: 0, sh: 0 });
    part(x, { r: [910, 46, 150, 7, 2], c: "#1e1e1e" });
    part(x, { r: [910, 55, 150, 7, 2], c: "#1e1e1e" });
    part(x, { r: [1066, 26, 46, 24, 3], c: "#202020", metal: 0.2 });
    for (let k = 0; k < 3; k++) part(x, { r: [1074 + k * 12, 30, 6, 16, 1], c: "#070707", grain: 0, edge: 0 });
    part(x, { p: [[1040, 30], [1052, 30], [1050, 6], [1042, 6]], c: "#202020" });
  }
  function gunMk14(x) {
    part(x, { p: [[0, 6], [20, 2], [180, 14], [180, 70], [20, 98], [0, 102]], c: "#2a2b2d", hl: 0.12 });
    part(x, { r: [0, 4, 14, 100, 3], c: "#121314" });
    part(x, { r: [40, -6, 120, 16, 6], c: "#202123" });
    part(x, { r: [170, 26, 120, 22, 4], c: "#1e1f21", metal: 0.18 });
    part(x, { p: [[284, 6], [760, 6], [760, 66], [470, 70], [440, 78], [284, 78]], c: "#2c2d2f", hl: 0.14 });
    rail(x, 290, -4, 466, 10);
    for (let X = 500; X < 740; X += 40) part(x, { r: [X, 26, 26, 14, 7], c: "#0f1011", grain: 0, edge: "rgba(255,255,255,0.08)" });
    part(x, { r: [380, 18, 120, 26, 3], c: "#3a3d3a", metal: 0.25 });
    line(x, [[384, 32], [496, 32]], "rgba(0,0,0,0.4)", 2);
    part(x, { p: [[326, 76], [362, 76], [354, 92], [346, 158], [316, 156], [318, 104]], c: BLK });
    line(x, [[362, 80], [368, 98], [414, 98], [418, 78]], BLK2, 4);
    part(x, { p: [[430, 74], [486, 74], [490, 186], [434, 190]], c: "#26282a", metal: 0.12 });
    for (let k = 0; k < 3; k++) line(x, [[440, 100 + k * 26], [482, 100 + k * 26]], "rgba(255,255,255,0.06)", 3);
    part(x, { r: [344, -28, 30, 26, 3], c: "#1a1b1c" });
    part(x, { r: [520, -28, 30, 26, 3], c: "#1a1b1c" });
    part(x, { p: [[300, -58], [350, -50], [520, -50], [580, -60], [580, -18], [520, -30], [350, -30], [300, -20]], c: "#1b1c1e", metal: 0.3 });
    part(x, { e: [440, -58, 14, 8], c: "#202124" });
    part(x, { r: [576, -60, 8, 42, 2], c: "#253a48", grain: 0 });
    part(x, { r: [760, 24, 230, 14, 3], c: PARK, metal: 0.25 });
    part(x, { r: [986, 16, 52, 30, 4], c: "#202123", metal: 0.2 });
    for (let k = 0; k < 3; k++) part(x, { r: [994 + k * 13, 20, 7, 22, 1], c: "#080808", grain: 0, edge: 0 });
  }
  function gunSVD(x) {
    part(x, { p: [[0, 10], [24, 2], [120, 16], [250, 28], [250, 70], [214, 74], [150, 120], [24, 128], [0, 130]], c: WOOD, wood: 1 });
    part(x, { p: [[110, 48], [208, 42], [180, 80], [130, 100], [104, 96]], c: "#0b0b0b", grain: 0 });
    part(x, { r: [0, 6, 12, 126, 2], c: "#1a1a1a" });
    part(x, { r: [40, -6, 90, 18, 6], c: "#6a3c20", wood: 1 });
    part(x, { p: [[246, 20], [520, 20], [528, 30], [528, 62], [246, 62]], c: "#2b2b2a", metal: 0.16 });
    part(x, { p: [[250, 12], [500, 12], [516, 20], [246, 22]], c: "#323232", metal: 0.22 });
    line(x, [[240, 60], [246, 78], [296, 78], [300, 62]], "#232323", 4);
    part(x, { p: [[380, 60], [436, 60], [442, 126], [386, 130]], c: "#272726", metal: 0.1 });
    for (let k = 0; k < 4; k++) line(x, [[388, 74 + k * 13], [436, 74 + k * 13]], "rgba(255,255,255,0.07)", 2.5);
    part(x, { r: [300, -16, 160, 30, 3], c: "#1c1c1c" });
    part(x, { p: [[290, -52], [330, -46], [480, -46], [530, -54], [530, -14], [480, -24], [330, -24], [290, -18]], c: "#1a1a1b", metal: 0.28 });
    part(x, { r: [376, -66, 26, 20, 3], c: "#202021" });
    part(x, { r: [528, -56, 34, 44, 5], c: "#1a1a1b" });
    part(x, { p: [[528, 18], [760, 22], [760, 58], [528, 62]], c: WOOD2, wood: 1 });
    for (let X = 560; X < 740; X += 36) part(x, { r: [X, 30, 22, 9, 4], c: "#2a160a", grain: 0, edge: 0 });
    part(x, { r: [760, 32, 400, 12, 3], c: PARK, metal: 0.22 });
    part(x, { r: [1100, 26, 22, 22, 2], c: "#262626" });
    part(x, { r: [1150, 26, 78, 22, 4], c: "#232323", metal: 0.2 });
    for (let k = 0; k < 4; k++) part(x, { r: [1160 + k * 16, 30, 9, 14, 1], c: "#060606", grain: 0, edge: 0 });
  }
  function gunG19(x) {
    part(x, { p: [[24, 38], [182, 38], [182, 52], [96, 56], [86, 64], [72, 128], [26, 128], [18, 118], [24, 66]], c: "#232426", hl: 0.1 });
    for (let k = 0; k < 5; k++) line(x, [[30 + k * 2, 76 + k * 10], [74 - k * 1, 76 + k * 10]], "rgba(255,255,255,0.05)", 3);
    part(x, { p: [[96, 52], [146, 52], [140, 70], [104, 72], [92, 62]], c: "transparent", edge: "#1c1d1f", lw: 5, grain: 0, hl: 0, sh: 0 });
    line(x, [[110, 54], [114, 66]], "#0d0d0d", 4);
    part(x, { p: [[4, 6], [186, 6], [190, 12], [190, 40], [4, 40], [0, 34], [0, 12]], c: "#2a2c2e", metal: 0.25 });
    for (let k = 0; k < 7; k++) line(x, [[12 + k * 5, 10], [12 + k * 5, 36]], "rgba(0,0,0,0.5)", 2);
    part(x, { r: [60, 14, 44, 12, 1], c: "#0d0d0e", grain: 0 });
    part(x, { r: [8, 0, 10, 8, 1], c: "#1a1a1a" });
    part(x, { r: [174, 0, 8, 8, 1], c: "#1a1a1a" });
    part(x, { r: [186, 18, 6, 12, 1], c: "#0a0a0a", grain: 0 });
    part(x, { r: [22, 124, 54, 10, 3], c: "#18191a" });
  }
  var TIP = { m855: "#4f7d3a", m995: "#111111", m856: "#d0521f", m80: COPPER, m993: "#111111", m62: "#d0521f", ps: COPPER, bp: "#111111", t45: "#4f7d3a", n7n6: COPPER, n7n22: "#b02a2a", lps: "#b9b9b0", b32: "#111111", t46: "#4f7d3a", fmj9: COPPER, jhp9: "#9a5a30", buck: "#b02a2a", slug: "#3a6a9a" };
  var CASE = { ps: "#7a7652", bp: "#7a7652", t45: "#7a7652", n7n6: "#7a7652", n7n22: "#7a7652", lps: "#7a7652", b32: "#7a7652", t46: "#7a7652" };
  var caseOf = (a) => CASE[a] || BRASS;
  var tipOf = (a) => TIP[a] || COPPER;
  function round(x, cx, y, w, h, ammo) {
    part(x, { r: [cx - w / 2, y + h * 0.32, w, h * 0.68, w * 0.12], c: caseOf(ammo), metal: 0.4, edge: "rgba(40,30,10,0.7)" });
    part(x, { p: [[cx - w * 0.42, y + h * 0.34], [cx - w * 0.36, y + h * 0.12], ["q", cx, y - h * 0.04, cx + w * 0.36, y + h * 0.12], [cx + w * 0.42, y + h * 0.34]], c: COPPER, metal: 0.45, edge: "rgba(60,20,10,0.6)" });
    part(x, { p: [[cx - w * 0.2, y + h * 0.07], ["q", cx, y - h * 0.04, cx + w * 0.2, y + h * 0.07]], c: tipOf(ammo), edge: 0, grain: 0, bevel: 0 });
    if (ammo === "n7n22" || ammo === "b32" || ammo === "bp") part(x, { r: [cx - w / 2, y + h * 0.33, w, h * 0.05, 0], c: "#b02a2a", edge: 0, grain: 0, bevel: 0 });
  }
  function gunAKx(x, kind) {
    const k74 = kind === "ak74", rpk = kind === "rpk", F2 = k74 ? PLUM : WOOD, F22 = k74 ? "#4a241e" : WOOD2, wd = !k74, L = rpk ? 1.18 : 1;
    if (rpk) part(x, { p: [[0, 16], [14, 10], [240, 30], [246, 70], [150, 92], [120, 128], [70, 124], [26, 128], [0, 130]], c: F2, wood: wd, hl: 0.18 });
    else part(x, { p: [[0, 14], [14, 8], [240, 30], [246, 68], [26, 116], [0, 120]], c: F2, wood: wd, hl: 0.18 });
    part(x, { r: [0, 10, 12, rpk ? 120 : 110, 2], c: "#1b1b1b", metal: 0.15 });
    if (k74) for (let k = 0; k < 2; k++) part(x, { r: [64 + k * 72, 48 - k * 7, 44, 10, 5], c: "#331512", grain: 0, bevel: 0 });
    part(x, { p: [[240, 26], [500, 26], [508, 34], [508, 72], [240, 72]], c: "#2c2c2b", metal: 0.14 });
    part(x, { p: [[244, 12], [470, 8], ["q", 498, 10, 504, 26], [240, 28]], c: "#353533", metal: 0.3 });
    line(x, [[262, 18], [462, 15]], "rgba(0,0,0,0.35)", 3);
    part(x, { r: [450, 30, 34, 9, 3], c: "#1d1d1c" });
    part(x, { e: [486, 34, 7, 6], c: "#232322", metal: 0.3 });
    part(x, { p: [[262, 40], [392, 46], [392, 52], [262, 48]], c: "#1a1a19" });
    dot(x, 256, 58, 3.4, "#111");
    dot(x, 480, 62, 3.4, "#111");
    dot(x, 330, 60, 2.6, "#111");
    part(x, { p: [[304, 70], [344, 70], [336, 88], [324, 150], [292, 148], [296, 104]], c: k74 ? PLUM : "#4a2c1a", wood: wd });
    line(x, [[344, 74], [350, 94], [412, 94], [416, 72]], "#2a2a2a", 4.5);
    line(x, [[366, 72], [370, 86], [376, 88]], "#111", 3.5);
    if (rpk) part(x, { p: [[414, 70], [470, 70], [486, 130], [522, 230], [544, 300], [494, 318], [468, 244], [438, 150]], c: "#2a2a29", metal: 0.14 });
    else part(x, { p: [[414, 70], [470, 70], [484, 118], [512, 196], [526, 240], [478, 254], [458, 196], [434, 124]], c: k74 ? "#7a3a28" : "#2b2b2a", metal: k74 ? 0 : 0.14, hl: k74 ? 0.25 : 0.16 });
    {
      const n = rpk ? 9 : 6, bx = rpk ? 108 : 64, by = rpk ? 236 : 172;
      for (let k = 0; k < n; k++) {
        const t = k / n;
        line(x, [[420 + t * bx * 0.62, 84 + t * by], [466 + t * bx * 0.66, 82 + t * by * 0.97]], "rgba(255,255,255,0.07)", 3);
      }
    }
    part(x, { p: [[500, 10], [548, 10], [548, 28], [500, 28]], c: "#2a2a29", metal: 0.2 });
    part(x, { p: [[506, 10], [540, 6], [540, 0], [506, 4]], c: "#232322" });
    const hgE = 690 * (rpk ? 1 : 1);
    part(x, { p: [[548, 12], [640, 12], [646, 30], [548, 30]], c: F22, wood: wd });
    part(x, { r: [640, 14, 52, 14, 3], c: "#2d2d2c", metal: 0.25 });
    for (let k = 0; k < 3; k++) dot(x, 652 + k * 13, 21, 3, "#0b0b0b");
    part(x, { p: [[508, 32], [hgE - 30, 34], [hgE - 34, 70], [hgE - 70, 74], [560, 74], [508, 70]], c: F2, wood: wd });
    if (!k74) for (let k = 0; k < 2; k++) line(x, [[570, 52 + k * 10], [hgE - 50, 52 + k * 10]], "rgba(0,0,0,0.3)", 3);
    const bE = 860 * L;
    part(x, { r: [692, 12, 30, 34, 3], c: "#2a2a29", metal: 0.22 });
    part(x, { r: [hgE - 34, 38, bE - hgE + 34, 12, 3], c: PARK, metal: 0.25 });
    line(x, [[720, 56], [bE - 30, 56]], "#202020", 3.5);
    part(x, { p: [[bE - 66, 34], [bE - 30, 34], [bE - 30, 56], [bE - 66, 56]], c: "#262625", metal: 0.2 });
    part(x, { p: [[bE - 60, 34], [bE - 36, 34], [bE - 40, 4], [bE - 56, 4]], c: "#262625" });
    part(x, { r: [bE - 56, 0, 4, 10, 1], c: "#1a1a1a", edge: 0 });
    part(x, { r: [bE - 44, 0, 4, 10, 1], c: "#1a1a1a", edge: 0 });
    if (k74) {
      part(x, { r: [bE, 34, 64, 20, 3], c: "#2a2a29", metal: 0.25 });
      part(x, { r: [bE + 12, 38, 16, 12, 1], c: "#0a0a0a", grain: 0, edge: 0 });
      part(x, { r: [bE + 36, 38, 9, 12, 1], c: "#0a0a0a", grain: 0, edge: 0 });
    } else if (!rpk) part(x, { p: [[bE, 38], [bE + 34, 38], [bE + 26, 54], [bE, 54]], c: "#2a2a29", metal: 0.2 });
    else part(x, { r: [bE, 38, 18, 14, 2], c: "#2a2a29", metal: 0.2 });
    if (rpk) {
      part(x, { r: [bE - 120, 52, 96, 7, 3], c: "#1f1f1f", metal: 0.15 });
      part(x, { r: [bE - 120, 61, 96, 7, 3], c: "#1f1f1f", metal: 0.15 });
      part(x, { r: [bE - 130, 46, 16, 26, 3], c: "#262626" });
    }
  }
  function gunM1014(x) {
    part(x, { p: [[0, 18], [16, 12], [176, 22], [176, 62], [40, 92], [16, 100], [0, 102]], c: "#232426", hl: 0.14 });
    part(x, { r: [0, 14, 14, 90, 3], c: "#111" });
    part(x, { r: [60, 28, 100, 20, 6], c: "#18191a", grain: 0 });
    part(x, { r: [170, 30, 70, 20, 4], c: "#1d1e20", metal: 0.25 });
    part(x, { p: [[230, 56], [270, 56], [262, 76], [252, 150], [220, 146], [222, 100]], c: BLK });
    part(x, { p: [[236, 10], ["q", 240, 0, 260, 0], [450, 0], ["q", 468, 2, 470, 14], [470, 62], [236, 62]], c: "#272829", metal: 0.3 });
    part(x, { r: [320, 14, 70, 22, 3], c: "#0c0c0d", grain: 0 });
    part(x, { r: [330, 18, 30, 12, 2], c: "#3a3b3c", metal: 0.5 });
    part(x, { r: [388, 20, 16, 10, 2], c: "#4a4b4c", metal: 0.5 });
    part(x, { p: [[420, 0], [452, 0], [450, -20], [440, -26], [430, -26], [422, -20]], c: "#1c1d1e" });
    part(x, { e: [436, -14, 7, 7], c: "#0a0a0a", grain: 0 });
    rail(x, 300, -8, 120, 8);
    line(x, [[270, 62], [276, 84], [330, 84], [336, 62]], BLK2, 4.5);
    line(x, [[296, 62], [298, 76], [304, 78]], "#111", 3.5);
    part(x, { r: [340, 60, 90, 6, 2], c: "#101010", grain: 0 });
    part(x, { p: [[470, 18], [700, 20], [700, 76], [470, 76]], c: "#202123", hl: 0.12 });
    for (let X = 490; X < 690; X += 18) line(x, [[X, 56], [X, 70]], "rgba(0,0,0,0.35)", 4);
    part(x, { r: [700, 50, 230, 20, 6], c: "#262729", metal: 0.25 });
    part(x, { r: [924, 48, 14, 24, 3], c: "#18191a" });
    part(x, { r: [700, 24, 316, 18, 4], c: PARK, metal: 0.28 });
    part(x, { r: [860, 20, 26, 54, 3], c: "#1d1e1f", metal: 0.2 });
    part(x, { p: [[990, 24], [1006, 24], [1004, 4], [992, 4]], c: "#1d1e1f" });
    dot(x, 998, 6, 2.6, "#c8a030");
  }
  function gunRPG(x) {
    part(x, { p: [[0, 22], [120, 40], [940, 40], [940, 80], [120, 80], [0, 98]], c: "#333828", hl: 0.22 });
    part(x, { p: [[0, 30], [26, 34], [26, 86], [0, 90]], c: "#0b0b0b", grain: 0, edge: 0 });
    line(x, [[120, 42], [120, 78]], "rgba(0,0,0,0.4)", 3);
    part(x, { r: [380, 30, 270, 60, 8], c: WOOD, wood: 1 });
    for (let X = 400; X < 640; X += 40) line(x, [[X, 32], [X, 88]], "rgba(0,0,0,0.25)", 2);
    part(x, { p: [[350, 80], [392, 80], [388, 160], [352, 160]], c: "#221a12", wood: 1 });
    part(x, { p: [[470, 80], [512, 80], [504, 170], [466, 168]], c: "#221a12", wood: 1 });
    line(x, [[512, 84], [520, 110], [560, 110], [566, 82]], "#202020", 5);
    part(x, { r: [520, 0, 120, 30, 6], c: "#1c1c1c", metal: 0.25 });
    part(x, { r: [506, 2, 22, 26, 5], c: "#0f0f0f" });
    part(x, { r: [636, 6, 12, 18, 2], c: "#26404e", grain: 0 });
    part(x, { r: [560, 28, 30, 14, 2], c: "#222" });
    part(x, { r: [860, 24, 12, 18, 2], c: "#1e1e1e" });
    part(x, { r: [700, 24, 10, 18, 2], c: "#1e1e1e" });
    part(x, { r: [940, 46, 48, 28, 3], c: "#5a5e48", metal: 0.2 });
    part(x, { p: [[986, 50], [1010, 18], [1130, 18], [1250, 46], [1268, 60], [1250, 74], [1130, 102], [1010, 102], [986, 70]], c: "#4f5a3a", hl: 0.3, sh: 0.45 });
    part(x, { r: [1040, 18, 18, 84, 0], c: "#3e4630", edge: 0 });
    part(x, { r: [1260, 54, 24, 12, 4], c: "#8a8a80", metal: 0.4 });
    x.fillStyle = "rgba(230,220,180,0.6)";
    x.font = "14px monospace";
    x.fillText("\u041F\u0413-7\u0412", 1080, 66);
  }
  var GUN_BOX = { m1014: [-2, -30, 1020, 156], rpk: [-2, -4, 1040, 322], rpg7: [-2, -4, 1288, 174], m4: [-2, -60, 862, 188], m4gl: [-2, -60, 862, 188], akm: [-2, -4, 900, 258], ak74: [-2, -4, 930, 258], m249: [-2, -30, 1022, 182], pkm: [-2, -22, 1116, 184], mk14: [-2, -68, 1042, 194], svd: [-2, -70, 1232, 134], g19: [-2, -2, 194, 136] };
  var GUN_FN = { m1014: gunM1014, rpk: (x) => gunAKx(x, "rpk"), rpg7: gunRPG, m4: (x) => gunM4(x, false), m4gl: (x) => gunM4(x, true), akm: (x) => gunAKx(x, "akm"), ak74: (x) => gunAKx(x, "ak74"), m249: gunM249, pkm: gunPKM, mk14: gunMk14, svd: gunSVD, g19: gunG19 };
  function drawGunIcon(x, id, W, H, pad = 0.05) {
    const fn = GUN_FN[id] || GUN_FN.m4;
    x.save();
    fit(x, GUN_BOX[id] || GUN_BOX.m4, W, H, pad);
    LIFT = 0.3;
    softShadow(x, (k) => fn(k));
    LIFT = 0.1;
    x.restore();
  }
  function cartridgeTop(x, cx, y, w, c = BRASS, tip = COPPER) {
    part(x, { r: [cx - w / 2, y, w, w * 1.4, w * 0.3], c, metal: 0.45, edge: "rgba(60,40,10,0.7)" });
    part(x, { p: [[cx - w * 0.38, y + 1], [cx, y - w * 0.9], [cx + w * 0.38, y + 1]], c: tip, metal: 0.4, edge: "rgba(60,20,10,0.6)" });
  }
  var MAGOLD = {
    mag_stanag: [[-4, -14, 76, 196], (x) => {
      cartridgeTop(x, 30, -2, 14);
      STANAG(x, 2, 6, 1);
      part(x, { r: [14, 120, 36, 6, 2], c: "#202224", grain: 0 });
    }],
    mag_m14: [[-4, -14, 80, 190], (x) => {
      cartridgeTop(x, 36, -2, 16);
      part(x, { p: [[4, 6], [70, 6], [72, 176], [6, 180]], c: "#27292b", metal: 0.12 });
      for (let k = 0; k < 4; k++) line(x, [[12, 40 + k * 32], [64, 40 + k * 32]], "rgba(255,255,255,0.07)", 4);
      part(x, { r: [2, 170, 74, 14, 3], c: "#1b1c1e" });
    }],
    mag_glock: [[-4, -12, 54, 136], (x) => {
      cartridgeTop(x, 25, -2, 11, BRASS, "#b0a080");
      part(x, { p: [[6, 4], [44, 4], [46, 120], [4, 120]], c: "#1f2022", hl: 0.12 });
      for (let k = 0; k < 4; k++) {
        part(x, { e: [18, 28 + k * 22, 3.5, 3.5], c: "#0a0a0a", grain: 0 });
      }
      part(x, { r: [0, 116, 50, 14, 4], c: "#18191a" });
    }],
    mag_akm: [[-6, -16, 120, 220], (x) => {
      cartridgeTop(x, 24, -4, 14, "#8a7a50", COPPER);
      part(x, { p: [[4, 6], [54, 6], [64, 60], [90, 150], [104, 196], [62, 210], [46, 160], [20, 70]], c: "#2c2c2b", metal: 0.16 });
      for (let k = 0; k < 7; k++) {
        const t = k / 7;
        line(x, [[12 + t * 40, 20 + t * 170], [52 + t * 44, 18 + t * 166]], "rgba(255,255,255,0.08)", 3);
      }
    }],
    mag_ak74: [[-6, -16, 120, 220], (x) => {
      cartridgeTop(x, 24, -4, 12, "#8a7a50", "#9a7a50");
      part(x, { p: [[4, 6], [54, 6], [64, 60], [90, 150], [104, 196], [62, 210], [46, 160], [20, 70]], c: "#6a3426", hl: 0.22 });
      part(x, { p: [[8, 10], [50, 10], [52, 30], [10, 30]], c: "#5a2a1e", grain: 0 });
    }],
    mag_svd: [[-4, -14, 74, 120], (x) => {
      cartridgeTop(x, 34, -2, 14, "#8a7a50", COPPER);
      part(x, { p: [[4, 6], [66, 6], [68, 104], [6, 108]], c: "#262625", metal: 0.12 });
      for (let k = 0; k < 4; k++) line(x, [[12, 24 + k * 20], [60, 24 + k * 20]], "rgba(255,255,255,0.08)", 3);
    }],
    box_m249: [[-6, -34, 166, 130], (x) => {
      for (let k = 0; k < 7; k++) {
        part(x, { r: [24 + k * 16, -20, 10, 30, 3], c: BRASS, metal: 0.4, edge: "rgba(60,40,10,0.6)" });
        dot(x, 29 + k * 16, -22, 4.5, COPPER);
        part(x, { r: [22 + k * 16, 2, 14, 6, 1], c: "#2a2a2a", grain: 0 });
      }
      part(x, { p: [[4, 8], [150, 8], [158, 18], [158, 116], [148, 124], [10, 124], [0, 114], [0, 18]], c: OD, hl: 0.22, sh: 0.5 });
      part(x, { r: [18, 30, 122, 64, 8], c: "#454a30" });
      line(x, [[20, 46], [138, 46]], "rgba(0,0,0,0.25)", 3);
      line(x, [[20, 78], [138, 78]], "rgba(0,0,0,0.25)", 3);
      part(x, { r: [64, 104, 30, 14, 3], c: "#2e3220" });
    }],
    box_pkm: [[-6, -24, 156, 134], (x) => {
      part(x, { p: [[0, 6], [150, 6], [150, 130], [0, 130]], c: "#4c5236", hl: 0.2, sh: 0.5, metal: 0.08 });
      part(x, { r: [8, 20, 134, 8, 2], c: "#3c4128" });
      part(x, { r: [8, 108, 134, 8, 2], c: "#3c4128" });
      part(x, { p: [[50, 6], [56, -18], [94, -18], [100, 6]], c: "transparent", edge: "#2e3220", lw: 6, grain: 0, hl: 0, sh: 0 });
      x.fillStyle = "rgba(230,220,180,0.55)";
      x.font = "16px monospace";
      x.fillText("7,62", 52, 72);
    }],
    gl40: [[-4, -6, 64, 140], (x) => {
      part(x, { p: [[6, 58], [6, 30], ["q", 6, 0, 30, 0], ["q", 54, 0, 54, 30], [54, 58]], c: OD, hl: 0.25 });
      part(x, { r: [6, 40, 48, 8, 0], c: "#c9b13a", grain: 0, edge: 0 });
      part(x, { r: [10, 2, 40, 8, 4], c: "#3e4230" });
      part(x, { r: [4, 58, 52, 66, 3], c: "#9a9c98", metal: 0.4 });
      part(x, { r: [0, 118, 60, 12, 2], c: "#8a8c88", metal: 0.3 });
      x.fillStyle = "rgba(0,0,0,0.45)";
      x.font = "10px monospace";
      x.fillText("40MM", 10, 92);
    }]
  };
  function usgi(x, am2) {
    round(x, 30, -14, 13, 30, am2);
    part(x, { p: [[4, 10], [58, 10], [60, 96], [68, 176], [12, 184], [6, 98]], c: "#4a4d4e", metal: 0.18, hl: 0.2 });
    part(x, { p: [[12, 22], [22, 22], [24, 168], [16, 170]], c: "#3c3f40", edge: 0, grain: 0 });
    part(x, { p: [[40, 22], [50, 22], [56, 162], [46, 164]], c: "#3c3f40", edge: 0, grain: 0 });
    part(x, { p: [[8, 176], [70, 168], [74, 182], [10, 192]], c: "#2c2e2f", metal: 0.15 });
    part(x, { r: [2, 6, 58, 10, 2], c: "#3e4142", metal: 0.3 });
  }
  var MAG = {
    mag_stanag: [[-6, -20, 80, 198], (x, d, it) => usgi(x, it.ammo)],
    mag_m14: [[-6, -20, 84, 196], (x, d, it) => {
      round(x, 38, -14, 15, 32, it.ammo);
      part(x, { p: [[6, 10], [72, 10], [74, 172], [8, 176]], c: "#2a2c2e", metal: 0.16 });
      for (let k = 0; k < 3; k++) part(x, { r: [14, 36 + k * 44, 52, 14, 4], c: "#232527", edge: 0, grain: 0 });
      part(x, { r: [12, 18, 12, 6, 1], c: "#151617", grain: 0 });
      part(x, { r: [2, 166, 80, 16, 3], c: "#1d1e20", metal: 0.2 });
    }],
    mag_glock: [[-6, -16, 56, 138], (x, d, it) => {
      round(x, 26, -12, 11, 22, it.ammo);
      part(x, { p: [[6, 6], [44, 6], [46, 118], [4, 118]], c: "#1f2022", hl: 0.14 });
      for (let k = 0; k < 5; k++) {
        part(x, { e: [14, 26 + k * 18, 3, 3], c: "#0a0a0a", grain: 0, bevel: 0 });
        x.fillStyle = "rgba(255,255,255,0.35)";
        x.font = "7px monospace";
        x.fillText(String(15 - k * 3), 20, 29 + k * 18);
      }
      part(x, { r: [0, 112, 50, 16, 4], c: "#17181a" });
    }],
    mag_akm: [[-8, -22, 118, 226], (x, d, it) => {
      round(x, 22, -16, 14, 30, it.ammo);
      part(x, { p: [[4, 8], [52, 8], [62, 58], [88, 140], [104, 196], [60, 212], [44, 156], [20, 70]], c: "#2b2b2a", metal: 0.18 });
      for (let k = 0; k < 7; k++) {
        const t = k / 7;
        line(x, [[14 + t * 34, 22 + t * 172], [48 + t * 40, 20 + t * 168]], "rgba(255,255,255,0.08)", 3);
      }
      part(x, { p: [[8, 10], [48, 10], [50, 22], [10, 22]], c: "#333332", metal: 0.3 });
      part(x, { r: [44, 2, 12, 10, 2], c: "#222" });
    }],
    mag_ak74: [[-8, -22, 112, 226], (x, d, it) => {
      round(x, 22, -16, 12, 28, it.ammo);
      part(x, { p: [[4, 8], [50, 8], [58, 60], [82, 144], [96, 196], [56, 210], [42, 156], [18, 70]], c: "#7a3a28", hl: 0.26 });
      part(x, { p: [[44, 12], [52, 12], [76, 146], [90, 196], [82, 198], [68, 148]], c: "#6a3020", edge: 0, grain: 0 });
      part(x, { p: [[6, 8], [48, 8], [50, 26], [8, 26]], c: "#3a3a38", metal: 0.3 });
    }],
    mag_rpk45: [[-8, -22, 150, 322], (x, d, it) => {
      round(x, 22, -16, 14, 30, it.ammo);
      part(x, { p: [[4, 8], [52, 8], [64, 64], [100, 170], [132, 268], [146, 300], [100, 316], [84, 270], [54, 176], [20, 74]], c: "#2b2b2a", metal: 0.18 });
      for (let k = 0; k < 10; k++) {
        const t = k / 10;
        line(x, [[14 + t * 72, 22 + t * 268], [50 + t * 82, 20 + t * 262]], "rgba(255,255,255,0.08)", 3);
      }
      part(x, { p: [[8, 10], [48, 10], [50, 22], [10, 22]], c: "#333332", metal: 0.3 });
    }],
    mag_svd: [[-6, -20, 80, 124], (x, d, it) => {
      round(x, 36, -14, 15, 30, it.ammo);
      part(x, { p: [[4, 8], [70, 8], [72, 104], [6, 108]], c: "#262625", metal: 0.16 });
      for (let k = 0; k < 4; k++) part(x, { r: [12, 22 + k * 20, 52, 9, 3], c: "#1f1f1e", edge: 0, grain: 0 });
    }],
    box_m249: MAGOLD.box_m249,
    box_pkm: MAGOLD.box_pkm,
    gl40: MAGOLD.gl40,
    pg7v: [[-10, -10, 130, 740], (x) => {
      part(x, { p: [[60, 0], [72, 6], [110, 110], [112, 250], [72, 290], [48, 290], [8, 250], [10, 110], [48, 6]], c: "#4f5a3a", hl: 0.3, sh: 0.45 });
      part(x, { r: [8, 170, 104, 18, 0], c: "#3e4630", edge: 0 });
      part(x, { r: [38, 288, 44, 300, 4], c: "#5a5e48", metal: 0.2 });
      for (let k = 0; k < 5; k++) line(x, [[40, 320 + k * 50], [80, 320 + k * 50]], "rgba(0,0,0,0.25)", 2);
      part(x, { p: [[26, 590], [94, 590], [104, 720], [16, 720]], c: "#3a3e2c", metal: 0.1 });
      for (let k = 0; k < 4; k++) line(x, [[30 + k * 20, 600], [28 + k * 22, 716]], "rgba(0,0,0,0.35)", 3);
      part(x, { r: [52, -6, 16, 14, 3], c: "#8a8a80", metal: 0.4 });
    }]
  };
  function ammoBox(x, d) {
    const am2 = d.ammo, steel = !!CASE[am2], sg = d.cal === "12g";
    part(x, { r: [0, 20, 120, 90, 4], c: steel ? "#6a6a52" : sg ? "#8a2a22" : "#8a7a5a", hl: 0.22 });
    part(x, { r: [0, 40, 120, 18, 0], c: tipOf(am2), edge: 0 });
    x.fillStyle = "rgba(255,255,255,0.85)";
    x.font = "bold 13px monospace";
    x.fillText(AMMO_SHORT[am2] || "", 6, 54);
    if (sg) for (let k = 0; k < 3; k++) {
      part(x, { r: [18 + k * 32, 66, 24, 44, 3], c: am2 === "slug" ? "#3a6a9a" : "#b02a2a", hl: 0.3 });
      part(x, { r: [16 + k * 32, 96, 28, 14, 2], c: BRASS, metal: 0.5 });
    }
    else for (let k = 0; k < 3; k++) round(x, 30 + k * 30, 62, 18, 48, am2);
  }
  var AMMO_SHORT = { m855: "5.56 FMJ", m995: "5.56 AP", m856: "5.56 TRZ", m80: "7.62 FMJ", m993: "7.62 AP", m62: "7.62 TRZ", ps: "7.62 PS", bp: "7.62 BP", t45: "7.62 TRZ", n7n6: "5.45 PS", n7n22: "5.45 BP", lps: "54R LPS", b32: "54R B-32", t46: "54R TRZ", fmj9: "9 FMJ", jhp9: "9 JHP", buck: "00 BUCK", slug: "SLUG" };
  var ITEMF = {
    frag: [[-30, -40, 90, 100], (x) => {
      part(x, { e: [28, 58, 34, 36], c: "#4f5634", hl: 0.3, sh: 0.55 });
      part(x, { r: [16, 6, 24, 20, 3], c: "#5a5c56", metal: 0.3 });
      part(x, { p: [[38, 6], [46, 4], [64, 70], [58, 76], [50, 30]], c: "#6a6c66", metal: 0.4 });
      part(x, { e: [-6, 6, 15, 15], c: "transparent", edge: "#a8aaa4", lw: 4, grain: 0, hl: 0, sh: 0 });
      line(x, [[8, 10], [18, 14]], "#8a8c86", 3);
      x.fillStyle = "rgba(230,220,120,0.65)";
      x.font = "9px monospace";
      x.fillText("M67", 16, 64);
    }],
    bandage: [[-6, -6, 112, 112], (x) => {
      part(x, { r: [0, 0, 100, 100, 10], c: "#5a5f45", hl: 0.25, sh: 0.45 });
      part(x, { r: [10, 12, 80, 50, 6], c: "#e4dcc4", hl: 0.2 });
      part(x, { r: [10, 12, 80, 10, 3], c: "#b8382c", grain: 0 });
      x.fillStyle = "#2a2a2a";
      x.font = "bold 11px monospace";
      x.fillText("EMERGENCY", 16, 40);
      x.fillText("BANDAGE", 22, 54);
      line(x, [[14, 74], [86, 74]], "rgba(255,255,255,0.2)", 2);
      line(x, [[14, 84], [70, 84]], "rgba(255,255,255,0.15)", 2);
    }],
    tourniquet: [[-10, -10, 130, 120], (x) => {
      part(x, { r: [6, 20, 100, 62, 12], c: "#1d1d1e", hl: 0.12 });
      part(x, { r: [14, 28, 84, 46, 8], c: "#2a2a2b" });
      for (let X = 20; X < 92; X += 6) line(x, [[X, 32], [X, 70]], "rgba(255,255,255,0.04)", 2);
      part(x, { p: [[0, 30], [16, 20], [110, 72], [96, 84]], c: "#121213", metal: 0.15 });
      part(x, { r: [42, 42, 30, 22, 4], c: "#18181a" });
      part(x, { r: [96, 8, 22, 16, 3], c: "#c0322a", hl: 0.3 });
      x.fillStyle = "#fff";
      x.font = "bold 8px monospace";
      x.fillText("TIME", 98, 19);
    }],
    hemostatic: [[-6, -6, 132, 92], (x) => {
      part(x, { r: [0, 0, 120, 80, 6], c: "#c6c2b6", hl: 0.3, metal: 0.25 });
      part(x, { r: [0, 0, 120, 20, 3], c: "#2a5a8a", grain: 0 });
      part(x, { r: [8, 30, 104, 40, 4], c: "#e8e6de" });
      x.fillStyle = "#2a5a8a";
      x.font = "bold 13px sans-serif";
      x.fillText("QuikClot", 16, 54);
      x.fillStyle = "#c8382c";
      x.fillRect(90, 40, 6, 18);
      x.fillRect(84, 46, 18, 6);
      x.fillStyle = "#fff";
      x.font = "bold 9px monospace";
      x.fillText("HEMOSTATIC", 18, 14);
    }],
    splint: [[-6, -6, 76, 188], (x) => {
      part(x, { r: [4, 0, 58, 176, 26], c: "#d6782c", hl: 0.3, sh: 0.4 });
      for (let k = 0; k < 6; k++) line(x, [[10, 24 + k * 26], [56, 30 + k * 26]], "rgba(120,50,10,0.3)", 2);
      part(x, { r: [4, 0, 14, 176, 7], c: "#2a5a9a", hl: 0.25 });
      part(x, { e: [33, 160, 22, 10], c: "#c46a24" });
      part(x, { e: [33, 160, 10, 4], c: "#8a4416" });
    }],
    painkiller: [[-6, -6, 122, 102], (x) => {
      part(x, { r: [0, 0, 112, 92, 4], c: "#aeb2b6", metal: 0.4, hl: 0.3 });
      for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
        part(x, { e: [18 + i * 26, 28 + j * 36, 10, 10], c: "#e6e8ea", hl: 0.4 });
        dot(x, 15 + i * 26, 24 + j * 36, 3, "rgba(255,255,255,0.8)");
      }
      x.fillStyle = "rgba(0,0,0,0.5)";
      x.font = "8px monospace";
      x.fillText("IBUPROFENO", 26, 88);
    }],
    ifak: [[-6, -6, 132, 112], (x) => {
      part(x, { r: [0, 6, 120, 98, 14], c: "#5a5f45", hl: 0.22, sh: 0.5 });
      part(x, { r: [0, 6, 120, 28, 12], c: "#4c5038" });
      line(x, [[10, 34], [110, 34]], "#2e3022", 3);
      for (let k = 0; k < 4; k++) line(x, [[8, 50 + k * 14], [112, 50 + k * 14]], "rgba(0,0,0,0.25)", 4);
      part(x, { r: [40, 48, 40, 40, 4], c: "#a5302a", hl: 0.25 });
      x.fillStyle = "#eee";
      x.fillRect(56, 54, 8, 28);
      x.fillRect(46, 64, 28, 8);
      dot(x, 104, 18, 5, "#2a2a22");
    }],
    surgical: [[-6, -6, 220, 112], (x) => {
      part(x, { r: [0, 0, 210, 100, 10], c: "#2f3a42", hl: 0.22, sh: 0.5, metal: 0.15 });
      part(x, { r: [0, 0, 210, 22, 8], c: "#3a4650" });
      line(x, [[6, 22], [204, 22]], "#1a2026", 3);
      part(x, { r: [30, 16, 24, 14, 3], c: "#9aa0a4", metal: 0.5 });
      part(x, { r: [156, 16, 24, 14, 3], c: "#9aa0a4", metal: 0.5 });
      part(x, { r: [88, 44, 34, 34, 4], c: "#a5302a" });
      x.fillStyle = "#eee";
      x.fillRect(101, 48, 8, 26);
      x.fillRect(92, 57, 26, 8);
      x.fillStyle = "rgba(255,255,255,0.4)";
      x.font = "10px monospace";
      x.fillText("KIT QUIR\xDARGICO", 54, 94);
    }],
    plasma: [[-6, -10, 96, 200], (x) => {
      part(x, { r: [30, -6, 24, 14, 4], c: "#d8d8d4" });
      part(x, { p: [[4, 10], [80, 10], [84, 120], [64, 146], [20, 146], [0, 120]], c: "rgba(222,196,120,0.78)", hl: 0.45, sh: 0.25, grain: 0.05, edge: "rgba(240,240,236,0.9)", lw: 2 });
      part(x, { r: [12, 30, 60, 40, 2], c: "#f0eee6", grain: 0 });
      x.fillStyle = "#2a5a8a";
      x.font = "bold 9px sans-serif";
      x.fillText("HEXTEND", 16, 46);
      x.fillStyle = "#555";
      x.font = "8px monospace";
      x.fillText("500 ml", 22, 62);
      line(x, [[42, 146], [42, 186]], "rgba(230,230,226,0.9)", 4);
      part(x, { r: [36, 176, 12, 16, 2], c: "#2a6aa8" });
    }],
    helmet: [[-10, -10, 172, 132], (x) => {
      part(x, { p: [[6, 96], [8, 52], ["q", 18, 4, 80, 2], ["q", 146, 4, 154, 60], [152, 86], [118, 86], [112, 98], [40, 100]], c: "#7a6b4e", hl: 0.28, sh: 0.5 });
      part(x, { r: [60, 6, 40, 20, 4], c: "#1e1e1e" });
      part(x, { r: [16, 60, 40, 10, 2], c: "#222", grain: 0 });
      for (let X = 20; X < 54; X += 8) x.fillRect(X, 60, 4, 4);
      part(x, { p: [[118, 58], [146, 58], [150, 70], [118, 72]], c: "#5e523c" });
      part(x, { r: [62, 58, 44, 22, 8], c: "#6a5c42" });
      line(x, [[40, 100], [44, 118], [76, 120]], "#2a2a2a", 4);
    }],
    armor: [[-10, -10, 172, 182], (x) => {
      part(x, { p: [[24, 0], [50, 0], [56, 24], [100, 24], [106, 0], [132, 0], [140, 30], [146, 160], [10, 160], [16, 30]], c: "#7a6c4e", hl: 0.25, sh: 0.5 });
      part(x, { p: [[56, 24], [100, 24], [96, 40], [60, 40]], c: "#3a3326", grain: 0 });
      for (let k = 0; k < 4; k++) {
        line(x, [[22, 56 + k * 14], [134, 56 + k * 14]], "rgba(0,0,0,0.32)", 5);
        for (let X = 30; X < 132; X += 16) line(x, [[X, 52 + k * 14], [X, 60 + k * 14]], "rgba(0,0,0,0.35)", 2);
      }
      for (let k = 0; k < 3; k++) {
        part(x, { r: [22 + k * 38, 104, 34, 50, 4], c: "#6c5e44", hl: 0.22 });
        part(x, { r: [24 + k * 38, 104, 30, 14, 3], c: "#5e523c" });
      }
      part(x, { r: [64, 40, 28, 12, 2], c: "#4a5038" });
    }],
    pack: [[-10, -14, 182, 182], (x, d) => {
      const base = d.id === "pack_med" ? "#5d634a" : d.id === "pack_mg" || d.id === "pack_ammo" ? "#5a5240" : "#7a6c4e";
      part(x, { r: [58, -8, 56, 20, 8], c: "#2a2a24" });
      part(x, { r: [6, 4, 160, 162, 22], c: base, hl: 0.25, sh: 0.5 });
      part(x, { r: [26, 70, 120, 84, 14], c: base, hl: 0.3, sh: 0.45 });
      line(x, [[30, 92], [142, 92]], "rgba(0,0,0,0.3)", 3);
      for (const X of [40, 130]) {
        line(x, [[X, 10], [X, 160]], "rgba(0,0,0,0.35)", 7);
        part(x, { r: [X - 8, 54, 16, 12, 2], c: "#1e1e1a" });
      }
      for (let k = 0; k < 3; k++) line(x, [[50, 108 + k * 14], [122, 108 + k * 14]], "rgba(0,0,0,0.28)", 5);
      if (d.id === "pack_med") {
        part(x, { r: [66, 18, 40, 40, 4], c: "#a5302a" });
        x.fillStyle = "#eee";
        x.fillRect(82, 22, 8, 32);
        x.fillRect(70, 34, 32, 8);
      }
      if (d.id === "pack_mg" || d.id === "pack_ammo") {
        part(x, { r: [60, 22, 52, 30, 4], c: "#4a4434" });
        x.fillStyle = "rgba(230,220,180,0.6)";
        x.font = "11px monospace";
        x.fillText("5,56", 70, 42);
      }
    }]
  };
  function drawItem(x, it, W, H) {
    const d = it.def;
    x.clearRect(0, 0, W, H);
    x.save();
    if (it.rot) {
      x.translate(W, 0);
      x.rotate(Math.PI / 2);
      [W, H] = [H, W];
    }
    if (d.kind === "weapon") {
      drawGunIcon(x, d.gun, W, H);
      x.restore();
      return;
    }
    if (d.kind === "ammo") {
      fit(x, [-4, -14, 124, 114], W, H, 0.07);
      LIFT = 0.12;
      softShadow(x, (k) => ammoBox(k, d));
      x.restore();
      return;
    }
    const spec = MAG[d.id] || ITEMF[d.id] || (d.kind === "pack" ? ITEMF.pack : null) || ITEMF[d.med];
    if (spec) {
      const [box2, fn] = spec;
      fit(x, box2, W, H, 0.07);
      LIFT = d.kind === "mag" ? 0.3 : 0.1;
      softShadow(x, (k) => fn(k, d, it));
      LIFT = 0.1;
    }
    x.restore();
  }

  // js/ui/inventory.js
  var $ = (id) => document.getElementById(id);
  var CELL4 = 46;
  function drawIcon(x, it, W, H) {
    drawItem(x, it, W, H);
  }
  var InventoryUI = class {
    constructor(game2) {
      this.g = game2;
      this.open = false;
      this.loot = null;
      this.drag = null;
      const root = this.root = document.createElement("div");
      root.id = "invUI";
      root.className = "ui";
      root.hidden = true;
      root.innerHTML = `<div class="uiHead"><b>Inventario</b><span id="invKg"></span><span class="uiHint">Arrastrar \xB7 <b>R</b> girar mientras arrastras \xB7 doble clic: mover \xB7 clic derecho: acciones \xB7 <b>Tab</b>/<b>Esc</b> cerrar</span></div>
      <div class="invCols"><div class="invCol" id="invEq"></div><div class="invCol" id="invRig"></div><div class="invCol" id="invPack"></div><div class="invCol" id="invLoot"></div></div>
      <div id="invTip" class="invTip" hidden></div><div id="invMenu" class="invMenu" hidden></div>`;
      document.body.appendChild(root);
      root.addEventListener("pointermove", (e) => this.onMove(e));
      root.addEventListener("pointerup", (e) => this.onUp(e));
      root.addEventListener("contextmenu", (e) => e.preventDefault());
      addEventListener("keydown", (e) => {
        if (!this.open) return;
        if (e.code === "KeyR" && this.drag) {
          const D2 = this.drag;
          D2.rot = !D2.rot;
          const t = D2.gx;
          D2.gx = D2.gy;
          D2.gy = t;
          this.ghost();
          this.onMove(this.lastE);
        }
      });
      root.addEventListener("pointerdown", (e) => {
        if (!e.target.closest(".invMenu")) $("invMenu").hidden = true;
      });
    }
    get inv() {
      return this.g.player.a.inv;
    }
    show(loot) {
      this.loot = loot || null;
      this.open = true;
      this.root.hidden = false;
      document.body.classList.add("ui-open");
      this.render();
      this.g.audio?.foley("gear", this.g.player.a.x, this.g.player.a.y, 0.6);
    }
    hide() {
      this.open = false;
      this.root.hidden = true;
      this.drag = null;
      document.body.classList.remove("ui-open");
      this.loot = null;
      $("invTip").hidden = true;
      $("invMenu").hidden = true;
    }
    // ---------- dibujo
    render() {
      const inv = this.inv, a = this.g.player.a;
      $("invKg").textContent = `${inv.weight().toFixed(1)} kg`;
      const eq = $("invEq");
      eq.innerHTML = "<h5>Equipo</h5>";
      const slotBox = (key, label, w, h) => {
        const b = document.createElement("div");
        b.className = "slot";
        b.dataset.slot = key;
        b.style.width = w * CELL4 + "px";
        b.style.height = h * CELL4 + "px";
        b.innerHTML = `<span class="slotL">${label}${inv.slots[key] ? " \xB7 <b>" + inv.slots[key].def.name + "</b>" : ""}</span>`;
        const it = inv.slots[key];
        if (it) b.appendChild(this.itemEl(it, w * CELL4, h * CELL4, true));
        eq.appendChild(b);
      };
      const row = (...els) => {
        const r2 = document.createElement("div");
        r2.className = "slotRow";
        eq.appendChild(r2);
        return r2;
      };
      slotBox("primary", "Arma principal", 5, 2);
      slotBox("sidearm", "Pistola", 3, 1);
      const r = document.createElement("div");
      r.className = "slotRow";
      eq.appendChild(r);
      for (const [key, label, w, h] of [["helmet", "Casco", 2, 2], ["armor", "Portaplacas", 2, 2], ["pack", "Mochila", 2, 2]]) {
        slotBox(key, label, w, h);
        r.appendChild(eq.lastChild);
      }
      const gl = a.primary && a.primary.gl;
      const st = document.createElement("div");
      st.className = "eqStat";
      const H = a.health;
      st.innerHTML = `<div><span>Placas</span><b>${H.plate > 0 ? Math.round(H.plate) + " %" : "\u2014"}</b></div><div><span>Casco</span><b>${H.helmet ? "S\xED" : "\u2014"}</b></div>${gl ? `<div><span>40 mm cargado</span><b>${gl.mag + gl.chamber}</b></div>` : ""}<div><span>Velocidad</span><b>${Math.round(this.g.player.weightFactor() * 100)} %</b></div>`;
      eq.appendChild(st);
      const qs = document.createElement("div");
      qs.className = "quick";
      qs.innerHTML = "<h5>Atajos r\xE1pidos \xB7 teclas 4-7</h5>";
      const row2 = document.createElement("div");
      row2.className = "slotRow";
      qs.appendChild(row2);
      for (let k = 0; k < 4; k++) {
        const id = inv.quick[k], q = document.createElement("div");
        q.className = "qslot";
        q.dataset.q = k;
        q.title = id ? "Clic derecho: quitar" : "Arrastra aqu\xED material m\xE9dico o una granada";
        q.innerHTML = `<span class="qk">${k + 4}</span>`;
        if (id) {
          const c = document.createElement("canvas");
          c.width = c.height = 80;
          c.style.width = c.style.height = "40px";
          const x = c.getContext("2d");
          x.scale(2, 2);
          drawIcon(x, { def: ITEMS[id], rot: false }, 40, 40);
          q.appendChild(c);
          const n = inv.count((i) => i.def.id === id);
          q.insertAdjacentHTML("beforeend", `<span class="qn ${n ? "" : "none"}">${n}</span>`);
        }
        q.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          inv.quick[k] = null;
          this.render();
        });
        row2.appendChild(q);
      }
      eq.appendChild(qs);
      const gridBlock = (host, title, grid, clear = true) => {
        if (clear) host.innerHTML = "";
        const h = document.createElement("h5");
        h.textContent = title;
        host.appendChild(h);
        host.appendChild(this.gridEl(grid));
      };
      gridBlock($("invRig"), "Portaplacas \xB7 acceso r\xE1pido", inv.rig);
      gridBlock($("invRig"), "Bolsillos", inv.pockets, false);
      const pk = $("invPack");
      pk.innerHTML = "";
      if (inv.pack) gridBlock(pk, inv.slots.pack.def.name, inv.pack, false);
      else pk.innerHTML = "<h5>Sin mochila</h5>";
      const lt = $("invLoot");
      lt.innerHTML = "";
      if (this.loot) gridBlock(lt, this.loot.title, this.loot.grid, false);
      else {
        lt.innerHTML = "<h5>Suelo</h5>";
      }
      const drop = document.createElement("div");
      drop.className = "dropZone";
      drop.dataset.drop = "1";
      drop.textContent = this.loot ? "Soltar aqu\xED para tirar al suelo" : "Arrastra aqu\xED para tirar al suelo";
      lt.appendChild(drop);
    }
    gridEl(grid) {
      const el = document.createElement("div");
      el.className = "grid";
      el.style.width = grid.w * CELL4 + "px";
      el.style.height = grid.h * CELL4 + "px";
      el._grid = grid;
      for (const it of grid.items) {
        const e = this.itemEl(it, iw(it) * CELL4, ih(it) * CELL4);
        e.style.left = it.x * CELL4 + "px";
        e.style.top = it.y * CELL4 + "px";
        el.appendChild(e);
      }
      return el;
    }
    itemEl(it, W, H, inSlot) {
      const e = document.createElement("div");
      e.className = "item k_" + it.def.kind + (inSlot ? " inslot" : "");
      e.style.width = W + "px";
      e.style.height = H + "px";
      e._it = it;
      const c = document.createElement("canvas");
      c.width = W * 2;
      c.height = H * 2;
      c.style.width = W + "px";
      c.style.height = H + "px";
      const x = c.getContext("2d");
      x.scale(2, 2);
      if (inSlot) {
        const r = it.rot;
        it.rot = false;
        drawIcon(x, it, W, H);
        it.rot = r;
      } else drawIcon(x, it, W, H);
      e.appendChild(c);
      if (!inSlot) {
        const nm = document.createElement("span");
        nm.className = "nm";
        nm.textContent = it.def.short || it.def.name;
        e.appendChild(nm);
      }
      let badge = "";
      if (it.def.kind === "mag") badge = it.def.cap > 1 ? `${it.ammo && it.ammo !== AMMO_DEF[CAL[it.def.magType]] ? AMMO[it.ammo].short + " " : ""}${it.count}/${it.def.cap}` : "";
      else if (it.def.kind === "ammo") badge = `${it.count}`;
      else if (it.def.kind === "med" && it.def.uses > 1) badge = `${it.uses}/${it.def.uses}`;
      else if (it.def.kind === "weapon") badge = `${it.gun.mag + it.gun.chamber}`;
      if (badge) {
        const b = document.createElement("span");
        b.className = "bd";
        b.textContent = badge;
        e.appendChild(b);
      }
      e.addEventListener("pointerdown", (ev) => this.onDown(ev, it, e));
      e.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        this.menu(ev, it);
      });
      e.addEventListener("pointerenter", (ev) => this.tip(ev, it));
      e.addEventListener("pointerleave", () => $("invTip").hidden = true);
      return e;
    }
    tip(ev, it) {
      if (this.drag) return;
      const t = $("invTip"), d = it.def;
      let extra = "";
      if (d.kind === "mag") extra = `${it.count} / ${d.cap} cartuchos${it.ammo && AMMO[it.ammo] ? " \xB7 " + AMMO[it.ammo].name : ""}`;
      else if (d.kind === "ammo") extra = `${it.count} / ${d.cap} cartuchos sueltos \xB7 arr\xE1strala sobre un cargador para llenarlo`;
      else if (d.kind === "med") extra = `${it.uses} uso${it.uses > 1 ? "s" : ""} \xB7 ${d.time.toFixed(1)} s`;
      else if (d.kind === "weapon") extra = `${it.gun.w.cal} \xB7 ${it.gun.mag + it.gun.chamber} en el arma`;
      else if (d.kind === "pack") extra = `Capacidad ${d.grid[0]}\xD7${d.grid[1]}`;
      t.innerHTML = `<b>${d.name}</b><span>${extra}</span>${d.desc ? `<p>${d.desc}</p>` : ""}<i>${itemKg(it).toFixed(2)} kg \xB7 ${d.w}\xD7${d.h}</i>`;
      t.hidden = false;
      const r = ev.currentTarget.getBoundingClientRect();
      t.style.left = Math.min(innerWidth - 280, r.right + 8) + "px";
      t.style.top = Math.max(8, r.top) + "px";
    }
    // ---------- arrastre
    onDown(ev, it, el) {
      if (ev.button !== 0) return;
      ev.preventDefault();
      $("invTip").hidden = true;
      const now2 = performance.now();
      if (this.lastClick && this.lastClick.it === it && now2 - this.lastClick.t < 320) {
        this.lastClick = null;
        this.quick(it);
        return;
      }
      this.lastClick = { it, t: now2 };
      const r = el.getBoundingClientRect();
      this.drag = { it, rot: it.rot, el, gx: (ev.clientX - r.left) / CELL4, gy: (ev.clientY - r.top) / CELL4, slotSrc: el.classList.contains("inslot") };
      if (this.drag.slotSrc) {
        this.drag.rot = false;
        this.drag.gx = Math.min(this.drag.gx, it.def.w - 0.5);
        this.drag.gy = Math.min(this.drag.gy, it.def.h - 0.5);
      }
      el.style.opacity = 0.3;
      this.drag.sx = ev.clientX;
      this.drag.sy = ev.clientY;
      this.ghost();
      this.onMove(ev);
    }
    ghost() {
      let g = $("invGhost");
      if (!g) {
        g = document.createElement("div");
        g.id = "invGhost";
        document.body.appendChild(g);
      }
      const D2 = this.drag;
      if (!D2) {
        g.remove();
        return;
      }
      const it = D2.it, r0 = it.rot;
      it.rot = D2.rot;
      const W = iw(it) * CELL4, H = ih(it) * CELL4;
      g.innerHTML = "";
      g.style.width = W + "px";
      g.style.height = H + "px";
      const c = document.createElement("canvas");
      c.width = W * 2;
      c.height = H * 2;
      c.style.width = W + "px";
      c.style.height = H + "px";
      const x = c.getContext("2d");
      x.scale(2, 2);
      drawIcon(x, it, W, H);
      g.appendChild(c);
      it.rot = r0;
    }
    target(e) {
      const D2 = this.drag;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el) return null;
      const qsl = el.closest(".qslot");
      if (qsl) return { quick: +qsl.dataset.q, el: qsl };
      {
        const ie = el.closest(".item");
        if (ie && ie._it !== D2.it && D2.it.def.kind === "ammo" && ie._it.def.kind === "mag") return { fillMag: ie._it };
      }
      const slot = el.closest(".slot");
      if (slot) return { slot: slot.dataset.slot, el: slot };
      if (el.closest(".dropZone")) return { drop: true };
      const gEl = el.closest(".grid");
      if (!gEl) return null;
      const gr = gEl.getBoundingClientRect(), it = D2.it;
      const w = D2.rot ? it.def.h : it.def.w, h = D2.rot ? it.def.w : it.def.h;
      const x = Math.round((e.clientX - gr.left) / CELL4 - D2.gx), y = Math.round((e.clientY - gr.top) / CELL4 - D2.gy);
      return { grid: gEl._grid, gEl, x, y, w, h, ok: gEl._grid.fits(it, x, y, D2.rot) };
    }
    onMove(e) {
      this.lastE = e;
      const D2 = this.drag;
      if (!D2 || !e) return;
      $("invTip").hidden = true;
      const g = $("invGhost");
      if (g) {
        g.style.left = e.clientX - D2.gx * CELL4 + "px";
        g.style.top = e.clientY - D2.gy * CELL4 + "px";
      }
      document.querySelectorAll(".hl").forEach((h) => h.remove());
      document.querySelectorAll(".slot.okT,.slot.badT").forEach((s) => s.classList.remove("okT", "badT"));
      const T3 = this.target(e);
      if (!T3) return;
      if (T3.grid && g) {
        const r = T3.gEl.getBoundingClientRect();
        g.style.left = r.left + T3.x * CELL4 + "px";
        g.style.top = r.top + T3.y * CELL4 + "px";
      }
      if (T3.grid) {
        const h = document.createElement("div");
        h.className = "hl " + (T3.ok ? "ok" : "bad");
        h.style.left = T3.x * CELL4 + "px";
        h.style.top = T3.y * CELL4 + "px";
        h.style.width = T3.w * CELL4 + "px";
        h.style.height = T3.h * CELL4 + "px";
        T3.gEl.appendChild(h);
      } else if (T3.slot) T3.el.classList.add(D2.it.def.slot === T3.slot ? "okT" : "badT");
    }
    onUp(e) {
      const D2 = this.drag;
      if (!D2) return;
      const T3 = this.target(e);
      this.drag = null;
      this.ghost();
      document.querySelectorAll(".hl").forEach((h) => h.remove());
      if (Math.hypot(e.clientX - D2.sx, e.clientY - D2.sy) < 5 && D2.rot === D2.it.rot) {
        D2.el.style.opacity = "";
        return;
      }
      const it = D2.it;
      const from = this.where(it);
      if (T3 && T3.fillMag) {
        const n = this.fillMag(T3.fillMag, it);
        this.g.hud?.toast(n ? `+${n} cartuchos en el cargador` : "No caben o son de otro calibre/tipo");
        D2.el.style.opacity = "";
        this.after();
        this.render();
        return;
      }
      if (T3 && T3.quick !== void 0) {
        if (it.def.kind === "med" || it.def.kind === "grenade") {
          this.inv.quick[T3.quick] = it.def.id;
          this.g.audio?.foley("switch", this.g.player.a.x, this.g.player.a.y, 0.4);
        } else this.g.hud?.toast("Solo material m\xE9dico o granadas");
        D2.el.style.opacity = "";
        this.render();
        return;
      }
      if (T3 && T3.grid && T3.ok) {
        this.detach(it, from);
        T3.grid.place(it, T3.x, T3.y, D2.rot);
        this.after();
      } else if (T3 && T3.slot && it.def.slot === T3.slot) this.equip(it, T3.slot, from);
      else if (T3 && T3.drop) {
        this.detach(it, from);
        this.toGround(it);
        this.after();
      }
      this.render();
    }
    // ---------- operaciones
    where(it) {
      const inv = this.inv;
      for (const k in inv.slots) if (inv.slots[k] === it) return { slot: k };
      return { grid: it.parent };
    }
    detach(it, from) {
      if (from.slot) this.inv.slots[from.slot] = null;
      else if (from.grid) from.grid.remove(it);
    }
    equip(it, slot, from) {
      const inv = this.inv, old = inv.slots[slot];
      if (old === it) return;
      if (from.grid && inv.slots.pack && from.grid === inv.slots.pack.grid && slot === "pack") return;
      const fx = it.x, fy = it.y, fr = it.rot;
      this.detach(it, from);
      it.rot = false;
      inv.slots[slot] = it;
      if (old) {
        let ok = false;
        if (from.grid) ok = from.grid.place(old, fx, fy, fr) || from.grid.add(old);
        if (!ok) ok = inv.add(old);
        if (!ok && this.loot) ok = this.loot.grid.add(old);
        if (!ok) this.toGround(old);
      }
      this.g.audio?.foley("switch", this.g.player.a.x, this.g.player.a.y, 0.6);
      this.after();
    }
    quick(it) {
      const inv = this.inv, from = this.where(it);
      if (it.def.kind === "med" && !this.loot) {
        this.hide();
        this.g.medUI?.show(it.def.med);
        return;
      }
      if (this.loot && from.grid === this.loot.grid) {
        if (it.def.slot && !inv.slots[it.def.slot]) {
          this.equip(it, it.def.slot, from);
          this.render();
          return;
        }
        this.detach(it, from);
        if (!inv.add(it)) {
          this.loot.grid.add(it);
          this.g.hud?.toast("No cabe");
        }
        this.after();
        this.render();
        return;
      }
      if (this.loot) {
        this.detach(it, from);
        if (!this.loot.grid.add(it)) {
          if (from.slot) inv.slots[from.slot] = it;
          else from.grid.add(it);
          this.g.hud?.toast("No cabe");
        }
        this.after();
        this.render();
        return;
      }
      if (it.def.slot && from.grid) {
        this.equip(it, it.def.slot, from);
        this.render();
      }
    }
    menu(ev, it) {
      const m = $("invMenu"), from = this.where(it), acts = [];
      if (it.def.kind === "med") acts.push(["Usar\u2026", () => {
        this.hide();
        this.g.medUI?.show(it.def.med);
      }]);
      if (it.def.kind === "med" || it.def.kind === "grenade") for (let k = 0; k < 4; k++) acts.push([`Asignar a la tecla ${k + 4}`, () => {
        this.inv.quick[k] = it.def.id;
      }]);
      if (it.def.slot && from.grid) acts.push(["Equipar", () => this.equip(it, it.def.slot, from)]);
      if (from.slot) acts.push(["Quitar", () => {
        this.detach(it, from);
        if (!inv.add(it)) this.toGround(it);
        this.after();
      }]);
      if (it.def.kind === "mag" && it.def.cap > 1) {
        acts.push(["Comprobar munici\xF3n", () => this.g.hud?.toast(`${it.def.short}: ${it.count}/${it.def.cap} \xB7 ${AMMO[it.ammo]?.name || ""}`)]);
        if (it.count > 0) {
          acts.push(["Recargar con este cargador", () => {
            this.inv.nextMag = it;
            this.g.hud?.toast("Siguiente recarga: este cargador");
          }]);
          acts.push(["Vaciar cargador", () => this.unload(it)]);
        }
      }
      if (it.def.kind === "ammo") acts.push(["Llenar cargadores", () => this.fillAll(it)]);
      if (it.def.kind === "weapon" && it.gun && !it.gun.w.launcher && !it.gun.w.tube && it.gun.mag > 0 && from.grid) acts.push(["Sacar el cargador", () => {
        const gn = it.gun, m2 = mkItem(gn.magDef || MAGITEM[gn.w.magType], { count: gn.mag, ammo: gn.ammo });
        gn.mag = 0;
        if (!this.inv.add(m2)) this.toGround(m2);
      }]);
      acts.push(["Tirar al suelo", () => {
        this.detach(it, from);
        this.toGround(it);
        this.after();
      }]);
      const inv = this.inv;
      m.innerHTML = "";
      for (const [t, f] of acts) {
        const b = document.createElement("button");
        b.textContent = t;
        b.onclick = () => {
          m.hidden = true;
          f();
          this.render();
        };
        m.appendChild(b);
      }
      m.hidden = false;
      m.style.left = ev.clientX + "px";
      m.style.top = ev.clientY + "px";
    }
    // munición suelta: llenar un cargador (vacío o con el mismo tipo), llenar todos, vaciar
    fillMag(mag, box2) {
      if (CAL[mag.def.magType] !== box2.def.cal || mag.count > 0 && mag.ammo !== box2.ammo) return 0;
      const n = Math.min(mag.def.cap - mag.count, box2.count);
      if (n <= 0) return 0;
      mag.count += n;
      mag.ammo = box2.ammo;
      box2.count -= n;
      if (box2.count <= 0) box2.parent?.remove(box2);
      this.g.audio?.foley("m4_in", this.g.player.a.x, this.g.player.a.y, 0.5);
      return n;
    }
    fillAll(box2) {
      let n = 0;
      for (const m of this.inv.all()) {
        if (box2.count <= 0) break;
        if (m.def.kind === "mag" && m.def.cap > 1) n += this.fillMag(m, box2);
      }
      this.g.hud?.toast(n ? `${n} cartuchos cargados` : "Ning\xFAn cargador compatible con hueco");
      this.after();
    }
    unload(mag) {
      const id = "ammo_" + mag.ammo;
      if (!ITEMS[id]) return;
      let left = mag.count;
      for (const b of this.inv.all()) if (b.def.id === id && b.count < b.def.cap && left > 0) {
        const k = Math.min(left, b.def.cap - b.count);
        b.count += k;
        left -= k;
      }
      while (left > 0) {
        const b = mkItem(id, { count: Math.min(left, ITEMS[id].cap) });
        left -= b.count;
        if (!this.inv.add(b)) this.toGround(b);
      }
      mag.count = 0;
      this.after();
    }
    toGround(it) {
      const a = this.g.player.a, box2 = this.g.loot.drop(a.x, a.y, it);
      if (!this.loot) this.loot = box2;
    }
    after() {
      const a = this.g.player.a;
      a.gunsFromInv();
      a.syncMags();
      this.g.hud?.invChanged?.();
      this.g.loot.commit(this.loot);
    }
    // lo que se está registrando ha cambiado por otro lado (otro jugador, o el anfitrión lo ha confirmado)
    boxChanged(b) {
      if (this.loot && this.loot.merged) this.loot = this.loot.merged;
      if (this.open && this.loot === b && !this.drag) this.render();
    }
  };

  // js/ui/hud.js
  var $2 = (id) => document.getElementById(id);
  var HUD = class {
    constructor(game2) {
      this.g = game2;
      this.ov = $2("ov");
      this.ox = this.ov.getContext("2d");
      this.cmp = $2("cmp").getContext("2d");
      this.ids = ["obj", "compass", "status", "weapon", "prompt", "squad", "radio", "orders", "quick"];
      this.qIcons = {};
      this.msgs = [];
      this.toastT = 0;
      this.domT = 0;
      addEventListener("resize", () => this.resize());
      this.resize();
      this.mapBuilt = false;
    }
    resize() {
      const d = Math.min(devicePixelRatio || 1, 2);
      this.ov.width = innerWidth * d;
      this.ov.height = innerHeight * d;
      this.ov.style.width = innerWidth + "px";
      this.ov.style.height = innerHeight + "px";
      this.ox.setTransform(d, 0, 0, d, 0, 0);
    }
    show(v) {
      for (const id of this.ids) $2(id).hidden = !v;
      document.body.classList.toggle("playing", v);
      if (!v) this.ox.clearRect(0, 0, innerWidth, innerHeight);
    }
    toast(t) {
      const el = $2("toast");
      el.textContent = t;
      el.style.opacity = 1;
      this.toastT = 2.2;
    }
    // mensajes de radio del equipo (los tres últimos, se desvanecen)
    squadMsg(name, text) {
      const el = document.createElement("div");
      el.innerHTML = `<b>${name}</b>${text}`;
      $2("radio").appendChild(el);
      const m = { el, t: 5 };
      this.msgs.push(m);
      while (this.msgs.length > 4) {
        const o = this.msgs.shift();
        o.el.remove();
      }
    }
    mateName(o) {
      if (!o) return "";
      if (o === this.g.player.a) return "ti";
      const m = (this.g.mates || this.g.squad || []).find((q) => q.a === o);
      return m ? m.name : "compa\xF1ero";
    }
    showOrders() {
      this.ordT = 4;
    }
    orderMark(x, y, type) {
      this.mark = { x, y, type, t: 1.6 };
      this.showOrders();
    }
    update(dt, inp2) {
      const g = this.g, pc = g.player, a = pc.a, gun = a.gun, H = a.health;
      this.toastT -= dt;
      if (this.toastT < 0.6) $2("toast").style.opacity = Math.max(0, this.toastT / 0.6);
      this.domT -= dt;
      if (this.domT <= 0) {
        this.domT = 0.08;
        let hurt = false;
        for (const k of ["head", "thorax", "stomach", "armL", "armR", "legL", "legR"]) {
          const f = clamp(H.p[k] / H.max[k], 0, 1), bleed = H.bleeds.some((b) => b.part === k);
          if (f < 0.97 || bleed) hurt = true;
          const c = f <= 0 ? "#2a1412" : bleed ? "#c4452e" : f > 0.8 ? "#b9b09a" : f > 0.45 ? "#d2a654" : "#c4573f";
          $2("b_" + k).setAttribute("fill", c);
        }
        $2("body").classList.toggle("hurt", hurt || H.frac.size > 0);
        const bl = clamp((H.blood - 2700) / 2300, 0, 1);
        $2("blood").style.width = bl * 100 + "%";
        $2("blood").style.background = H.blood < 3800 ? "#c4452e" : H.blood < 4500 ? "#d2a654" : "#ecdfc8";
        $2("bloodV").textContent = H.blood < 4950 ? (H.blood / 1e3).toFixed(1) + " l" : "";
        $2("stam").style.width = pc.stamina * 100 + "%";
        $2("vStam").classList.toggle("fade", pc.stamina > 0.97);
        $2("plate").style.width = clamp(H.plate, 0, 100) + "%";
        $2("vPlate").classList.toggle("fade", !H.plateClass);
        $2("plate").style.background = H.plate < 35 ? "#d2a654" : "#ecdfc8";
        const tags = [];
        const br = H.bleedRate();
        if (br > 0) tags.push(`<span class="tag bad">${br > 9 ? "Hemorragia grave" : "Hemorragia"} \xB7 ${Math.round(br * 60)} ml/min</span>`);
        if (a.downed) tags.push('<span class="tag bad">Ca\xEDdo</span>');
        if (H.painEff > 0.45) tags.push('<span class="tag warn">Dolor</span>');
        if (H.frac.size) tags.push(`<span class="tag warn">Fractura${H.frac.size > 1 ? "s" : ""}</span>`);
        if (H.painkT > 0) tags.push(`<span class="tag">Analg\xE9sico ${Math.ceil(H.painkT)} s</span>`);
        if (H.tq.size) tags.push('<span class="tag">Torniquete</span>');
        if (a.supp > 0.35) tags.push('<span class="tag warn">Bajo fuego</span>');
        if (a.act?.supply) tags.push(`<span class="tag">Pasando munici\xF3n a ${this.mateName(a.act.target)}</span>`);
        else if (pc.bandT >= 0) tags.push(`<span class="tag">${a.act?.type === "aid" ? "Atendiendo a " + this.mateName(a.act.target) : "Trat\xE1ndote"}</span>`);
        if (pc.treated) {
          const who = g.actors.find((o) => o.act && o.act.type === "aid" && o.act.target === a);
          tags.push(`<span class="tag warn">${who && who.act.supply ? "Te pasan munici\xF3n" : "Te est\xE1n curando"} \xB7 quieto</span>`);
        }
        if (gun.reload >= 0) tags.push(`<span class="tag">${gun.empty ? "Recarga en vac\xEDo" : "Recarga t\xE1ctica"}</span>`);
        $2("tags").innerHTML = tags.join("");
        {
          const md = a.inv ? a.inv.meds() : {}, n = (k) => md[k] ? md[k].n : 0;
          $2("kit").textContent = `${ROLES[a.role]?.name || ""} \xB7 ${a.grenadeCount} gr \xB7 ${n("bandage")} vendas \xB7 ${n("tourniquet")} torn. \xB7 ${a.inv ? a.inv.weight().toFixed(1) + " kg" : ""}`;
        }
        $2("wName").textContent = a.glMode ? "M203" : gun.w.name;
        const left = ammoIn(gun);
        $2("rnd").textContent = left;
        const cnt = gun.mag + gun.chamber;
        $2("rnd").className = "rnd" + (cnt === 0 ? " out" : cnt <= Math.ceil(gun.w.mag * 0.2) ? " low" : "");
        $2("mags").innerHTML = gun.w.tube ? `<em>+${gun.mags[0] || 0} cartuchos</em>` : gun.mags.slice(0, 12).map((m) => `<span><u style="height:${Math.min(100, m / gun.w.mag * 100)}%"></u></span>`).join("") + (gun.mags.length > 12 ? `<em>+${gun.mags.length - 12}</em>` : "");
        {
          const gl = !a.glMode && a.primary && a.primary.gl;
          $2("wCal").textContent = (gun.ammo && AMMO[gun.ammo] ? AMMO[gun.ammo].name.startsWith(gun.w.cal) ? AMMO[gun.ammo].name : gun.w.cal + " \xB7 " + AMMO[gun.ammo].name : gun.w.cal) + (gun.prefAmmo && gun.prefAmmo !== gun.ammo && AMMO[gun.prefAmmo] ? " \u2192 " + AMMO[gun.prefAmmo].short : "") + (gl ? ` \xB7 M203 ${gl.mag + gl.chamber ? "cargado" : "vac\xEDo"} +${gl.mags.length}` : a.glMode ? " \xB7 V vuelve al fusil" : "") + (gun.w.tube ? ` \xB7 ${gun.mags[0] || 0} sueltos` : "");
        }
        {
          const h = gun.heat || 0;
          $2("wHeat").style.width = h * 100 + "%";
          $2("wHeat").style.background = h > 0.85 ? "#e0644a" : h > 0.6 ? "#d2a654" : "#ecdfc8";
          const A = a.act && a.act.type;
          const stt = A === "clear" ? "Desencasquillando" : A === "barrel" ? "Cambiando ca\xF1\xF3n" : gun.jam ? "Encasquillada \xB7 R" : gun.hot ? gun.w.barrel ? "Al rojo \xB7 mant\xE9n R" : "Sobrecalentada" : h > 0.65 ? "Caliente" : "";
          $2("wState").textContent = stt;
          $2("wState").style.color = h > 0.65 && !gun.jam && !gun.hot ? "#e2b866" : "";
          $2("wHeatRow").classList.toggle("fade", h < 0.22 && !stt);
        }
        if (a.inv) {
          const key2 = a.inv.quick.map((id) => id + ":" + (id ? a.inv.count((i) => i.def.id === id) : 0)).join("|");
          if (key2 !== this.qKey) {
            this.qKey = key2;
            const host = $2("quick");
            host.innerHTML = "";
            a.inv.quick.forEach((id, k) => {
              const n = id ? a.inv.count((i) => i.def.id === id) : 0, b = document.createElement("div");
              b.className = "qb" + (id && n ? "" : " none");
              b.innerHTML = `<b>${k + 4}</b>`;
              if (id) {
                let c = this.qIcons[id];
                if (!c) {
                  c = document.createElement("canvas");
                  c.width = c.height = 80;
                  const x = c.getContext("2d");
                  x.scale(2, 2);
                  drawIcon(x, { def: ITEMS[id], rot: false }, 40, 40);
                  this.qIcons[id] = c;
                }
                const cc = document.createElement("canvas");
                cc.width = cc.height = 80;
                cc.getContext("2d").drawImage(c, 0, 0);
                b.appendChild(cc);
                b.insertAdjacentHTML("beforeend", `<i>${n}</i>`);
              }
              host.appendChild(b);
            });
          }
        }
        $2("wMode").textContent = a.glMode ? "40 mm" : gun.w.modes[gun.mode];
        $2("wStance").textContent = (a.sprint ? "Corriendo" : a.crouch ? "Agachado" : a.walk ? "Paso lento" : "De pie") + (pc.rest ? " \xB7 arma apoyada" : "");
        const H2 = g.hostiles || g.ai, alive = H2.filter((x) => x.a.alive).length, tot = H2.length;
        $2("objT").textContent = alive ? "Neutralizar hostiles" : "Sector despejado";
        const t = g.time | 0;
        $2("objS").innerHTML = `<b>${tot - alive}</b>/${tot}`;
        $2("objBar").style.width = (tot ? (tot - alive) / tot * 100 : 0) + "%";
        $2("objClock").textContent = `${String(t / 60 | 0).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
        const MT2 = g.mates || g.squad;
        if (MT2 && MT2.length) {
          $2("sqRows").innerHTML = MT2.map((m) => {
            const b = m.a, hh = b.health, heavy = hh.bleeds.some((q) => q.heavy), dm = Math.round(Math.hypot(b.x - a.x, b.y - a.y));
            const col = !b.alive ? "#3a2220" : b.downed ? "#c4452e" : heavy ? "#c4452e" : hh.bleeds.length ? "#d2a654" : "#8fa27f";
            const med = !b.alive ? "" : b.downed ? `<span class="med">Ca\xEDdo \xB7 ${dm} m</span>` : heavy ? `<span class="med">Sangra \xB7 ${dm} m</span>` : hh.bleeds.length ? `<span class="med lb">Herido</span>` : "";
            const am2 = !b.alive ? "" : m.human ? b.netAm || "" : m.am ?? b.gun.mag + b.gun.chamber + "/" + b.gun.mags.length;
            return `<div class="row${b.alive ? "" : " dead"}"><span class="bar3" style="background:${col}"></span><span><span class="nm">${m.name}<small>${ROLES[b.role]?.tag || ""}</small></span>${med}<span class="st">${b.alive ? b.downed ? "Necesita ayuda" : m.status : "Baja"}</span></span><span class="am">${am2}</span></div>`;
          }).join("");
          {
            const sb = $2("squad").getBoundingClientRect();
            if (sb.height) $2("radio").style.top = Math.round(sb.bottom + 12) + "px";
          }
          const roe = g.squad.find((m) => m.a.alive);
          if (roe) {
            $2("roe").textContent = roe.roe === "free" ? "Fuego libre" : "Alto el fuego";
            $2("roe").className = "roe" + (roe.roe === "free" ? "" : " hold");
          }
        }
        for (const m of this.msgs) {
          m.t -= 0.08;
          if (m.t < 1) m.el.style.opacity = Math.max(0, m.t);
        }
        const d = pc.door;
        let pr = [], alert = false;
        if (d && a.alive && d.locked && !d.open) pr = [["mant\xE9n F", "Patada"], ["", "Cerrada con llave"]];
        else if (d && a.alive) pr = d.kind === "shutter" ? [["F", d.open ? "Bajar persiana" : "Subir persiana"]] : d.open ? [["F", "Cerrar"]] : d.kind === "door" ? [["F", "Abrir"], ["mant\xE9n F", "Patada"]] : [["F", "Abrir"]];
        if (a.mount) pr = [["Clic", "Disparar"], ["R", "Cambiar cinta"], ["F", "Dejar el arma"]];
        else if (pc.emp && a.alive) pr = [["F", "Usar " + (pc.emp.kind === "dshk" ? "DShK 12,7" : "PKM en tr\xEDpode")]];
        if (!pr.length && a.alive && !a.mount) {
          const pat = g.medUI && !a.busy ? g.medUI.bestPatient() : null, sup = a.role === "ammo" && !a.busy ? pc.supplyTarget() : null;
          if (sup && sup.low) pr = [["K", `Dar munici\xF3n a ${this.mateName(sup.o)} \xB7 va corto`]];
          else if (pat && pat !== a) pr = [["H", `Atender a ${this.mateName(pat)}${pat.downed ? " \xB7 ca\xEDdo" : pat.health.bleeds.some((q) => q.heavy) ? " \xB7 sangra mucho" : pat.health.bleeds.length ? " \xB7 sangra" : ""}`]];
          else {
            const dead = g.actors.some((o) => !o.alive && o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 1.7), pile = g.loot.pileAt(a.x, a.y);
            if (dead) pr = [["Tab", "Registrar el cuerpo"]];
            else if (pile) pr = [["Tab", "Recoger del suelo"]];
          }
        }
        if (!pr.length && a.alive && H.bleeds.length && !a.busy) pr = [["H", "Curarte"], ["Espacio", "en el men\xFA: tratar todo"]];
        if (pc.gHold) pr = [["suelta G", "Lanzar"], ["clic izq.+der.", "Cancelar"]];
        {
          const near2 = g.explosives && g.explosives.list.find((o) => o.kind === "frag" && !o.done && Math.hypot(o.x - a.x, o.y - a.y) < 9);
          if (near2) {
            pr = [["", "\xA1Granada cerca!"]];
            alert = true;
          }
        }
        const key = alert + JSON.stringify(pr);
        if (key !== this.prKey) {
          this.prKey = key;
          $2("prompt").className = "hud" + (alert ? " alert" : "");
          $2("prompt").innerHTML = pr.map(([k2, t2]) => `<span>${k2 ? `<kbd>${k2}</kbd>` : ""}${t2}</span>`).join("");
        }
        this.ordT = (this.ordT ?? 25) - 0.08;
        $2("orders").classList.toggle("fade", this.ordT <= 0 && !g.mapOpen);
        if (g.showFps) {
          $2("fps").hidden = false;
          $2("fps").textContent = (1e3 / g.renderer.frameMs).toFixed(0) + " FPS \xB7 " + Math.round(g.renderer.iw) + "\xD7" + Math.round(g.renderer.ih);
        } else $2("fps").hidden = true;
      }
      this.drawCompass(a.aim);
      this.drawOverlay(inp2);
    }
    drawCompass(aim) {
      const c = this.cmp, W = 460, H = 40, b = ((aim * 180 / Math.PI + 90) % 360 + 360) % 360;
      c.clearRect(0, 0, W, H);
      const N = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
      c.font = '500 11px "IBM Plex Mono", monospace';
      c.textAlign = "center";
      for (let k = -100; k <= 100; k++) {
        const br = ((Math.round(b) + k) % 360 + 360) % 360;
        if (br % 5) continue;
        const x = W / 2 + ((br - b + 540) % 360 - 180) * 2.1;
        if (x < 0 || x > W) continue;
        const a = 1 - Math.abs(x - W / 2) / (W / 2);
        c.globalAlpha = a;
        c.strokeStyle = c.fillStyle = "#cdd5cd";
        const m = br % 15 === 0;
        c.beginPath();
        c.moveTo(x, 26);
        c.lineTo(x, 26 - (m ? 7 : 3));
        c.stroke();
        if (br % 45 === 0) {
          c.fillStyle = br % 90 === 0 ? "#eef1ec" : "#9aa49f";
          c.fillText(N[br / 45], x, 13);
        }
      }
      c.globalAlpha = 1;
      c.fillStyle = "#c9b27b";
      c.fillText(String(Math.round(b) % 360).padStart(3, "0"), W / 2, 39);
      c.beginPath();
      c.moveTo(W / 2 - 4, 28);
      c.lineTo(W / 2 + 4, 28);
      c.lineTo(W / 2, 31);
      c.fill();
    }
    drawOverlay(inp2) {
      const x = this.ox, g = this.g, pc = g.player, a = pc.a, R2 = g.renderer;
      x.clearRect(0, 0, innerWidth, innerHeight);
      if (!a.alive || g.paused) return;
      const [px, py] = R2.toScreen(a.x, a.y), mx = inp2.sx, my = inp2.sy, d = Math.hypot(inp2.wx - a.x, inp2.wy - a.y);
      const rad = clamp(Math.tan(pc.spread) * d * R2.view0.ppm, 5, 140);
      x.lineWidth = 1.5;
      x.strokeStyle = "rgba(0,0,0,0.55)";
      x.beginPath();
      x.arc(mx, my, rad + 1, 0, TAU);
      x.stroke();
      x.strokeStyle = a.ads ? "rgba(235,240,232,0.95)" : "rgba(225,230,222,0.75)";
      x.lineWidth = 1;
      x.beginPath();
      x.arc(mx, my, rad, 0, TAU);
      x.stroke();
      for (let k = 0; k < 4; k++) {
        const an = k * Math.PI / 2;
        x.beginPath();
        x.moveTo(mx + Math.cos(an) * (rad + 3), my + Math.sin(an) * (rad + 3));
        x.lineTo(mx + Math.cos(an) * (rad + 9), my + Math.sin(an) * (rad + 9));
        x.stroke();
      }
      x.fillStyle = "#f0f3ee";
      x.fillRect(mx - 1, my - 1, 2, 2);
      const gun = a.gun;
      const prog2 = gun.reload >= 0 ? gun.reload : pc.bandT >= 0 ? pc.bandT : a.act && (a.act.type === "clear" || a.act.type === "barrel") ? a.act.t : -1;
      if (gun.w.launcher && a.alive && !g.mapOpen) {
        const [tx, ty] = R2.toScreen(inp2.wx, inp2.wy), dd = Math.hypot(tx - px, ty - py), dm = Math.hypot(inp2.wx - a.x, inp2.wy - a.y);
        const armed = dm >= (gun.w.rocket ? 5 : 14), col = armed ? "214,163,65" : "200,87,75";
        x.strokeStyle = `rgba(${col},0.7)`;
        x.setLineDash([4, 6]);
        x.lineWidth = 1.4;
        x.beginPath();
        x.moveTo(px, py);
        if (gun.w.rocket) x.lineTo(tx, ty);
        else x.quadraticCurveTo((px + tx) / 2, (py + ty) / 2 - Math.min(dd * 0.25, 60) - dm * 0.08, tx, ty);
        x.stroke();
        x.setLineDash([]);
        const rr2 = (gun.w.rocket ? 5 : 4) * R2.view0.ppm;
        x.strokeStyle = `rgba(${col},0.55)`;
        x.beginPath();
        x.arc(tx, ty, rr2, 0, TAU);
        x.stroke();
        x.font = '500 11px "IBM Plex Mono", monospace';
        x.fillStyle = `rgba(${col},0.95)`;
        x.textAlign = "center";
        x.fillText(`${Math.round(dm)} m${armed ? "" : " \xB7 sin armar"}`, tx, ty - rr2 - 6);
        x.textAlign = "left";
      }
      if (pc.gAim) {
        const [tx, ty] = R2.toScreen(pc.gAim.x, pc.gAim.y), dd = Math.hypot(tx - px, ty - py);
        x.strokeStyle = "rgba(214,163,65,0.75)";
        x.setLineDash([5, 5]);
        x.lineWidth = 1.5;
        x.beginPath();
        x.moveTo(px, py);
        x.quadraticCurveTo((px + tx) / 2, (py + ty) / 2 - dd * 0.35, tx, ty);
        x.stroke();
        x.setLineDash([]);
        const rr2 = 4.2 * R2.view0.ppm;
        x.strokeStyle = "rgba(214,92,70,0.6)";
        x.beginPath();
        x.arc(tx, ty, rr2, 0, TAU);
        x.stroke();
        x.beginPath();
        x.arc(tx, ty, 4, 0, TAU);
        x.stroke();
      }
      if (g.explosives) for (const o of g.explosives.list) {
        if (o.kind !== "frag" || o.done) continue;
        const d2 = Math.hypot(o.x - a.x, o.y - a.y);
        if (d2 > 22) continue;
        const [gx, gy] = R2.toScreen(o.x, o.y);
        x.strokeStyle = `rgba(214,92,70,${0.5 + 0.4 * Math.sin(g.time * 14)})`;
        x.lineWidth = 2;
        x.beginPath();
        x.arc(gx, gy, 12, 0, TAU);
        x.stroke();
      }
      if (pc.rest && a.alive) {
        x.strokeStyle = "rgba(201,178,123,0.9)";
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(mx - 12, my + rad + 7);
        x.lineTo(mx - 12, my + rad + 11);
        x.lineTo(mx + 12, my + rad + 11);
        x.lineTo(mx + 12, my + rad + 7);
        x.stroke();
      }
      if (prog2 >= 0) {
        x.strokeStyle = gun.reload >= 0 ? "#c9b27b" : "#c8574b";
        x.lineWidth = 2;
        x.beginPath();
        x.arc(mx, my, rad + 14, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(prog2, 0, 1));
        x.stroke();
      }
      x.strokeStyle = "rgba(230,235,225,0.07)";
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(px + Math.cos(a.aim) * 30, py + Math.sin(a.aim) * 30);
      x.lineTo(px + Math.cos(a.aim) * Math.hypot(mx - px, my - py), py + Math.sin(a.aim) * Math.hypot(mx - px, my - py));
      x.stroke();
      for (const m of g.mates || g.squad || []) {
        const b = m.a;
        if (!b.alive) continue;
        const [sx, sy] = R2.toScreen(b.x, b.y);
        const hh = b.health, heavy = hh.bleeds.some((q) => q.heavy), need = b.downed || heavy, bleed = hh.bleeds.length > 0, pulse = 0.55 + 0.45 * Math.sin(g.time * 6);
        const off = sx < 30 || sy < 40 || sx > innerWidth - 30 || sy > innerHeight - 30;
        if (off) {
          if (need) {
            const cx = innerWidth / 2, cy = innerHeight / 2, an = Math.atan2(sy - cy, sx - cx), k = Math.min(Math.max(50, innerWidth / 2 - 300) / Math.abs(Math.cos(an) || 1e-6), Math.max(50, innerHeight / 2 - 150) / Math.abs(Math.sin(an) || 1e-6)), ex = cx + Math.cos(an) * k, ey = cy + Math.sin(an) * k;
            x.save();
            x.translate(ex, ey);
            x.rotate(an);
            x.fillStyle = `rgba(196,69,46,${0.6 + 0.4 * pulse})`;
            x.beginPath();
            x.moveTo(13, 0);
            x.lineTo(-6, -8);
            x.lineTo(-2, 0);
            x.lineTo(-6, 8);
            x.closePath();
            x.fill();
            x.restore();
            x.font = '600 13px "Barlow Condensed", sans-serif';
            x.textAlign = "center";
            x.fillStyle = "#ecdfc8";
            x.shadowColor = "rgba(0,0,0,.8)";
            x.shadowBlur = 3;
            x.fillText(`${m.name} \xB7 ${b.downed ? "ca\xEDdo" : "sangra"} \xB7 ${Math.round(Math.hypot(b.x - a.x, b.y - a.y))} m`, ex - Math.cos(an) * 22, ey - Math.sin(an) * 22 + 4);
            x.shadowBlur = 0;
          }
          continue;
        }
        x.strokeStyle = need ? `rgba(196,69,46,${0.7 + 0.3 * pulse})` : "rgba(236,223,200,0.8)";
        x.lineWidth = 1.6;
        x.beginPath();
        x.moveTo(sx - 5, sy - 24);
        x.lineTo(sx, sy - 19);
        x.lineTo(sx + 5, sy - 24);
        x.stroke();
        x.font = '600 12px "Barlow Condensed", sans-serif';
        x.textAlign = "center";
        x.shadowColor = "rgba(0,0,0,.8)";
        x.shadowBlur = 3;
        x.fillStyle = "rgba(236,223,200,0.85)";
        x.fillText(m.name, sx, sy - 28);
        x.shadowBlur = 0;
        if (need || bleed) {
          const iy = sy - 46;
          if (need) {
            x.fillStyle = `rgba(196,69,46,${0.75 + 0.25 * pulse})`;
            x.fillRect(sx - 2.5, iy - 8, 5, 16);
            x.fillRect(sx - 8, iy - 2.5, 16, 5);
          } else {
            x.fillStyle = "rgba(210,166,84,0.95)";
            x.beginPath();
            x.moveTo(sx, iy - 8);
            x.quadraticCurveTo(sx + 6, iy, sx, iy + 6);
            x.quadraticCurveTo(sx - 6, iy, sx, iy - 8);
            x.fill();
          }
          if (Math.hypot(b.x - a.x, b.y - a.y) < 2.4) {
            x.font = '600 11px "IBM Plex Mono", monospace';
            x.fillStyle = "#ecdfc8";
            x.fillText("H", sx + 16, iy + 4);
            x.strokeStyle = "rgba(236,223,200,.6)";
            x.lineWidth = 1;
            x.strokeRect(sx + 9.5, iy - 6.5, 13, 14);
          }
        }
        if (m.visible && m.tgt && m.tgt.alive && !m.tgt._vis) {
          const [ex, ey] = R2.toScreen(m.tgt.x, m.tgt.y);
          x.strokeStyle = "rgba(214,92,70,0.85)";
          x.lineWidth = 1.5;
          x.beginPath();
          x.moveTo(ex, ey - 9);
          x.lineTo(ex + 8, ey + 6);
          x.lineTo(ex - 8, ey + 6);
          x.closePath();
          x.stroke();
        }
        if (m.human) continue;
        if ((m.order.type === "hold" || m.order.type === "move") && m.order.x !== void 0) {
          const [hx2, hy] = R2.toScreen(m.order.x, m.order.y);
          x.strokeStyle = "rgba(147,177,139,0.35)";
          x.lineWidth = 1;
          x.beginPath();
          x.moveTo(hx2, hy - 5);
          x.lineTo(hx2 + 5, hy);
          x.lineTo(hx2, hy + 5);
          x.lineTo(hx2 - 5, hy);
          x.closePath();
          x.stroke();
        }
        if (m.order.type === "suppress") {
          const [qx, qy] = R2.toScreen(m.order.x, m.order.y);
          x.strokeStyle = "rgba(214,163,65,0.5)";
          x.setLineDash([4, 4]);
          x.beginPath();
          x.arc(qx, qy, 26, 0, TAU);
          x.stroke();
          x.setLineDash([]);
        }
      }
      if (g.mark) {
        const M = g.mark, [mx2, my2] = R2.toScreen(M.x, M.y), live = M.actor && g.time - M.seen < 0.3, age = g.time - M.seen, al = clamp(1 - age / 30, 0.25, 1), dm = Math.round(Math.hypot(M.x - a.x, M.y - a.y));
        const cx = clamp(mx2, 20, innerWidth - 20), cy = clamp(my2 - (M.actor ? 30 : 0), 20, innerHeight - 20);
        x.strokeStyle = `rgba(230,80,60,${0.95 * al})`;
        x.fillStyle = `rgba(230,80,60,${0.35 * al})`;
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(cx, cy - 8);
        x.lineTo(cx + 7, cy);
        x.lineTo(cx, cy + 8);
        x.lineTo(cx - 7, cy);
        x.closePath();
        if (live) x.fill();
        x.stroke();
        if (!M.actor) {
          x.beginPath();
          x.arc(mx2, my2, 10 + 3 * Math.sin(g.time * 4), 0, TAU);
          x.stroke();
        }
        x.font = '500 10px "IBM Plex Mono", monospace';
        x.textAlign = "center";
        x.fillStyle = `rgba(240,200,190,${al})`;
        x.fillText(`${dm} m`, cx, cy - 12);
        x.textAlign = "left";
      }
      if (this.mark && this.mark.t > 0) {
        this.mark.t -= 1 / 60;
        const [ox, oy] = R2.toScreen(this.mark.x, this.mark.y), k = 1 - this.mark.t / 1.6;
        x.strokeStyle = `rgba(201,178,123,${0.9 * (1 - k)})`;
        x.lineWidth = 2;
        x.beginPath();
        x.arc(ox, oy, 8 + k * 26, 0, TAU);
        x.stroke();
      }
      x.textAlign = "left";
      for (const T3 of pc.threats || []) {
        const al = clamp(T3.t / 1.2, 0, 1), [tx, ty] = R2.toScreen(T3.x, T3.y), dm = Math.round(Math.hypot(T3.x - a.x, T3.y - a.y)), col = T3.hit ? "226,74,52" : "232,150,70";
        const ang = Math.atan2(ty - py, tx - px);
        x.strokeStyle = `rgba(${col},${0.55 * al})`;
        x.lineWidth = 3;
        x.beginPath();
        x.arc(px, py, 52, ang - 0.22, ang + 0.22);
        x.stroke();
        const off = tx < 24 || ty < 24 || tx > innerWidth - 24 || ty > innerHeight - 24;
        if (!off) {
          const f = T3.flash > 0 ? T3.flash / 0.35 : 0, r = 10 + f * 8;
          x.save();
          x.translate(tx, ty);
          x.globalAlpha = al;
          if (f > 0) {
            x.fillStyle = `rgba(255,214,140,${0.85 * f})`;
            x.beginPath();
            for (let k = 0; k < 16; k++) {
              const rr2 = k % 2 ? r * 0.38 : r;
              x.lineTo(Math.cos(k * Math.PI / 8) * rr2, Math.sin(k * Math.PI / 8) * rr2);
            }
            x.closePath();
            x.fill();
          }
          x.strokeStyle = `rgb(${col})`;
          x.lineWidth = 2;
          x.beginPath();
          x.arc(0, 0, 15, 0, TAU);
          x.stroke();
          x.beginPath();
          for (const q of [0, 1, 2, 3]) {
            const an = q * Math.PI / 2;
            x.moveTo(Math.cos(an) * 19, Math.sin(an) * 19);
            x.lineTo(Math.cos(an) * 26, Math.sin(an) * 26);
          }
          x.stroke();
          x.font = '600 12px "Barlow Condensed", sans-serif';
          x.textAlign = "center";
          x.fillStyle = "#ffd9c8";
          x.shadowColor = "rgba(0,0,0,.85)";
          x.shadowBlur = 3;
          x.fillText(`${dm} m`, 0, -31);
          x.restore();
        } else {
          const cx = innerWidth / 2, cy = innerHeight / 2, an = Math.atan2(ty - cy, tx - cx), k = Math.min((innerWidth / 2 - 40) / Math.abs(Math.cos(an) || 1e-6), (innerHeight / 2 - 40) / Math.abs(Math.sin(an) || 1e-6)), ex = cx + Math.cos(an) * k, ey = cy + Math.sin(an) * k;
          x.save();
          x.globalAlpha = al;
          x.translate(ex, ey);
          x.rotate(an);
          x.fillStyle = `rgb(${col})`;
          x.beginPath();
          x.moveTo(15, 0);
          x.lineTo(-7, -10);
          x.lineTo(-2, 0);
          x.lineTo(-7, 10);
          x.closePath();
          x.fill();
          x.restore();
          x.save();
          x.globalAlpha = al;
          x.font = '600 13px "Barlow Condensed", sans-serif';
          x.textAlign = "center";
          x.fillStyle = "#ffd9c8";
          x.shadowColor = "rgba(0,0,0,.85)";
          x.shadowBlur = 3;
          x.fillText(`${dm} m`, ex - Math.cos(an) * 26, ey - Math.sin(an) * 26 + 4);
          x.restore();
        }
      }
      for (const h of pc.hitDirs) {
        const al = clamp(h.t / 1.6, 0, 1);
        x.strokeStyle = `rgba(210,70,55,${0.75 * al})`;
        x.lineWidth = 5;
        x.beginPath();
        x.arc(px, py, 64, h.ang - 0.32, h.ang + 0.32);
        x.stroke();
      }
    }
    buildMap() {
      const W = this.g.world, c = $2("map"), s = 6;
      c.width = W.wm * s;
      c.height = W.hm * s;
      const x = c.getContext("2d"), im = x.createImageData(c.width, c.height);
      const col = { [GM.SAND]: [176, 150, 112], [GM.DIRT]: [150, 124, 96], [GM.ASPHALT]: [62, 62, 64], [GM.PAVER]: [128, 120, 110], [GM.CURB]: [150, 148, 140], [GM.SLAB]: [126, 124, 118], [GM.TILE]: [96, 92, 86], [GM.WOODF]: [96, 76, 56], [GM.GARAGE]: [100, 98, 92], [GM.TERRAZZO]: [110, 106, 100], [GM.GRASS]: [120, 120, 76], [GM.RUBBLE]: [130, 124, 114], [GM.THRESH]: [140, 136, 126], [GM.GRAVEL]: [130, 126, 116] };
      for (let y = 0; y < c.height; y++) for (let X = 0; X < c.width; X++) {
        const i = W.idx((X + 0.5) / s, (y + 0.5) / s), o = (y * c.width + X) * 4;
        let cc = col[W.gmat[i]] || [120, 120, 120];
        const t = W.top[i];
        if (W.bid[i] && W.hi[i] > W.lo[i]) cc = cc.map((v) => v * 0.7);
        if (t > 0.3 && !(W.hi[i] > W.lo[i] && W.lo[i] < 0.05)) cc = t > 2.3 ? [32, 34, 34] : [70, 72, 70];
        im.data[o] = cc[0];
        im.data[o + 1] = cc[1];
        im.data[o + 2] = cc[2];
        im.data[o + 3] = 255;
      }
      x.putImageData(im, 0, 0);
      this.mapBase = x.getImageData(0, 0, c.width, c.height);
      this.mapBuilt = true;
    }
    showMap(v) {
      if (v && !this.mapBuilt) this.buildMap();
      $2("mapov").hidden = !v;
      if (!v) return;
      const c = $2("map"), x = c.getContext("2d"), s = 6, a = this.g.player.a;
      x.putImageData(this.mapBase, 0, 0);
      x.save();
      x.translate(a.x * s, a.y * s);
      x.rotate(a.aim);
      x.fillStyle = "#e8c870";
      x.beginPath();
      x.moveTo(12, 0);
      x.lineTo(-7, 6);
      x.lineTo(-4, 0);
      x.lineTo(-7, -6);
      x.closePath();
      x.fill();
      x.restore();
      x.fillStyle = "rgba(230,230,220,0.85)";
      x.font = '600 13px "Barlow Condensed", sans-serif';
      for (const [t, X, Y] of this.g.D.labels || []) x.fillText(t, X * s, Y * s);
      for (const m of this.g.mates || this.g.squad || []) {
        if (!m.a.alive) continue;
        x.fillStyle = m.human ? "#c9b27b" : "#93b18b";
        x.beginPath();
        x.arc(m.a.x * s, m.a.y * s, 5, 0, TAU);
        x.fill();
      }
      for (const M of this.g.emplacements || []) {
        x.strokeStyle = "#d6a341";
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(M.x * s, M.y * s);
        x.arc(M.x * s, M.y * s, 26, M.dir + M.arc[0], M.dir + M.arc[1]);
        x.closePath();
        x.stroke();
      }
    }
  };

  // js/ui/medical.js
  var $3 = (id) => document.getElementById(id);
  var ZN = { head: "Cabeza", thorax: "T\xF3rax", stomach: "Abdomen", armL: "Brazo izq.", armR: "Brazo der.", legL: "Pierna izq.", legR: "Pierna der." };
  var MEDS = ["tourniquet", "hemostatic", "bandage", "ifak", "splint", "painkiller", "plasma", "surgical"];
  var MED_ID = { tourniquet: "tourniquet", hemostatic: "hemostatic", bandage: "bandage", ifak: "ifak", splint: "splint", painkiller: "painkiller", plasma: "plasma", surgical: "surgical" };
  var SHAPES = {
    head: '<ellipse cx="100" cy="38" rx="25" ry="29"/>',
    thorax: '<path d="M62 78 Q100 66 138 78 L140 150 Q100 158 60 150 Z"/>',
    stomach: '<path d="M60 154 Q100 162 140 154 L136 206 Q100 214 64 206 Z"/>',
    armL: '<path d="M56 80 L36 88 Q22 150 26 212 L44 214 Q46 160 60 112 Z"/>',
    armR: '<path d="M144 80 L164 88 Q178 150 174 212 L156 214 Q154 160 140 112 Z"/>',
    legL: '<path d="M64 212 Q82 218 98 214 L94 300 Q92 340 90 372 L68 372 Q64 300 64 212 Z"/>',
    legR: '<path d="M136 212 Q118 218 102 214 L106 300 Q108 340 110 372 L132 372 Q136 300 136 212 Z"/>'
  };
  var LBL = { head: [100, 18], thorax: [100, 108], stomach: [100, 182], armL: [16, 150], armR: [184, 150], legL: [62, 292], legR: [138, 292] };
  var MedicalUI = class _MedicalUI {
    constructor(game2) {
      this.g = game2;
      this.open = false;
      this.zone = null;
      this.patient = null;
      this.dragMed = null;
      const root = this.root = document.createElement("div");
      root.id = "medUI";
      root.className = "ui";
      root.hidden = true;
      root.innerHTML = `<div class="uiHead"><b>Atenci\xF3n m\xE9dica</b><span id="medPats" class="medPats"></span><span class="uiHint">Elige zona y objeto, o arrastra el objeto a la zona \xB7 <b>Espacio</b> tratar todo \xB7 <b>H</b>/<b>Esc</b> cerrar \xB7 compa\xF1eros a menos de 2,4 m</span></div>
      <div class="medBody">
        <div class="medFig"><svg id="medSvg" viewBox="0 0 200 380">${Object.entries(SHAPES).map(([k, s]) => s.replace("/>", ` data-z="${k}" class="mz"/>`)).join("")}</svg><div id="medLbl"></div></div>
        <div class="medInfo"><div id="medVit"></div><div id="medZone"></div><button class="btn" id="medAuto"></button><div class="medProg"><u id="medProg"></u></div><div id="medLog"></div></div>
        <div class="medItems" id="medItems"></div>
      </div>`;
      document.body.appendChild(root);
      root.querySelectorAll(".mz").forEach((p) => p.addEventListener("click", () => {
        this.zone = p.dataset.z;
        this.render();
      }));
      $3("medAuto").onclick = () => this.auto();
      root.addEventListener("pointermove", (e) => {
        if (this.dragMed) {
          const gh = $3("medGhost");
          gh.style.left = e.clientX - 22 + "px";
          gh.style.top = e.clientY - 22 + "px";
          const z = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-z]");
          root.querySelectorAll(".mz").forEach((p) => p.classList.toggle("drop", p === z));
        }
      });
      root.addEventListener("pointerup", (e) => {
        if (!this.dragMed) return;
        const m = this.dragMed;
        this.dragMed = null;
        $3("medGhost")?.remove();
        root.querySelectorAll(".mz").forEach((p) => p.classList.remove("drop"));
        const z = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-z]");
        if (z) {
          this.zone = z.dataset.z;
          this.apply(m);
        }
      });
      addEventListener("keydown", (e) => {
        if (this.open && e.code === "Space") {
          e.preventDefault();
          this.auto();
        }
      });
      this.logLines = [];
      this.queue = [];
    }
    patients() {
      const a = this.g.player.a, L = [a];
      for (const m of this.g.mates || this.g.squad) if (m.a.alive && Math.hypot(m.a.x - a.x, m.a.y - a.y) < 2.4) L.push(m.a);
      return L;
    }
    // gravedad para decidir a quién se atiende primero: caído > hemorragia grave > hemorragia > fractura o daño
    static sev(o) {
      const H = o.health;
      return !o.alive ? 0 : o.downed ? 4 : H.bleeds.some((b) => b.heavy) ? 3 : H.bleeds.length ? 2 : H.frac.size ? 1 : Object.keys(H.p).some((k) => H.p[k] < H.max[k] * 0.6) ? 0.5 : 0;
    }
    // el compañero cercano que más lo necesita; tú primero solo si lo tuyo es al menos igual de grave
    bestPatient() {
      const a = this.g.player.a, me = _MedicalUI.sev(a);
      let best = null, bs = 0;
      for (const o of this.patients()) {
        if (o === a) continue;
        const s2 = _MedicalUI.sev(o);
        if (s2 > bs) {
          bs = s2;
          best = o;
        }
      }
      return best && bs > me ? best : a;
    }
    nameOf(o) {
      if (o === this.g.player.a) return "T\xFA";
      const m = (this.g.mates || this.g.squad).find((q) => q.a === o);
      return m ? m.name : "\u2014";
    }
    show(pref, who) {
      this.open = true;
      this.root.hidden = false;
      document.body.classList.add("ui-open");
      this.patient = who || this.bestPatient();
      const pl = treatPlan(this.patient.health, this.g.player.a.inv);
      this.zone = pl ? pl.part : this.zone || "thorax";
      this.pref = pref || null;
      this.render();
    }
    hide() {
      this.queue.length = 0;
      this.chain = false;
      this.open = false;
      this.root.hidden = true;
      document.body.classList.remove("ui-open");
      this.dragMed = null;
      $3("medGhost")?.remove();
    }
    log(t) {
      this.logLines.unshift(t);
      this.logLines.length = Math.min(this.logLines.length, 4);
    }
    apply(med) {
      const a = this.g.player.a, P = this.patient, z = this.zone, meds = a.inv.meds();
      if (!meds[med] || meds[med].n <= 0) {
        this.log(`No te quedan: ${ITEMS[MED_ID[med]].name}`);
        return this.render();
      }
      const part2 = med === "plasma" || med === "painkiller" ? z || "thorax" : z;
      const chk = P.health.canTreat(med, part2);
      if (!chk.ok) {
        this.log(`${ITEMS[MED_ID[med]].name}: ${chk.why}`);
        return this.render();
      }
      if (a.busy) {
        if (this.queue.length < 4) {
          this.queue.push({ med, zone: z, P });
          this.log(`En cola: ${ITEMS[MED_ID[med]].short} \u2192 ${ZN[part2]}`);
        }
        return this.render();
      }
      a.startTreat(P, meds[med].items[0], part2, (msg) => {
        this.log(`${this.nameOf(P)} \xB7 ${msg}`);
        if (P.revived && P !== a) {
          P.revived = false;
          this.log(`${this.nameOf(P)} se levanta`);
        }
        this.render();
      });
      this.render();
    }
    // Espacio: trata todo lo urgente seguido (hemorragias graves, leves, fracturas…) hasta que no quede nada o se
    // acabe el material; otra pulsación lo detiene
    auto() {
      if (this.chain) {
        this.chain = false;
        this.log("Tratamiento detenido");
        return this.render();
      }
      this.chain = true;
      this.next();
    }
    next() {
      const a = this.g.player.a;
      if (a.busy) return;
      const pl = treatPlan(this.patient.health, a.inv);
      if (!pl) {
        if (this.chain) {
          this.chain = false;
          this.log(this.patient.health.bleeds.length ? "Sin material para lo que queda" : "Tratamiento completo");
          this.render();
        }
        return;
      }
      this.zone = pl.part;
      this.apply(pl.med);
    }
    update() {
      if (!this.open) return;
      const a = this.g.player.a, A = a.act;
      if (!a.busy && this.queue.length) {
        const q = this.queue.shift();
        if (q.P === this.patient) {
          this.zone = q.zone;
          this.apply(q.med);
        }
      } else if (!a.busy && this.chain) this.next();
      $3("medProg").style.width = A && (A.type === "bandage" || A.type === "aid") ? Math.round(A.t * 100) + "%" : "0%";
      this.rt = (this.rt || 0) + 1;
      if (this.rt % 15 === 0) this.render();
      if (this.patient !== a && (!this.patient.alive || Math.hypot(this.patient.x - a.x, this.patient.y - a.y) > 2.8)) {
        this.patient = a;
        this.render();
      }
    }
    render() {
      const a = this.g.player.a, P = this.patient, H = P.health, inv = a.inv, meds = inv.meds(), plan = treatPlan(H, inv);
      $3("medPats").innerHTML = this.patients().map((o, i) => {
        const sv = _MedicalUI.sev(o);
        return `<button data-i="${i}" class="${o === P ? "on" : ""} sv${Math.ceil(sv)}">${this.nameOf(o)}${o.downed ? " \xB7 ca\xEDdo" : o.health.bleeds.some((b) => b.heavy) ? " \xB7 sangra mucho" : o.health.bleeds.length ? " \xB7 sangra" : o.health.frac.size ? " \xB7 fractura" : ""}</button>`;
      }).join("");
      $3("medPats").querySelectorAll("button").forEach((b) => b.onclick = () => {
        this.patient = this.patients()[+b.dataset.i];
        const pl = treatPlan(this.patient.health, inv);
        if (pl) this.zone = pl.part;
        this.render();
      });
      const lbl = [];
      for (const z2 in ZN) {
        const el = this.root.querySelector(`[data-z="${z2}"]`), f = Math.max(0, H.p[z2]) / H.max[z2], dead = H.destroyed(z2), hb = H.heavy(z2), lb = H.light(z2), fr = H.frac.has(z2), tq = H.tq.has(z2);
        el.style.fill = dead ? "#1c1414" : f > 0.8 ? "#8a8270" : f > 0.45 ? "#b99045" : "#b4503a";
        el.classList.toggle("sel", z2 === this.zone);
        el.classList.toggle("hb", hb);
        el.classList.toggle("lb", lb && !hb);
        const [x, y] = LBL[z2], icons = `${hb ? '<i class="ic hb">Hemorragia grave</i>' : lb ? '<i class="ic lb">Hemorragia</i>' : ""}${fr ? '<i class="ic fr">Fractura</i>' : ""}${tq ? '<i class="ic tq">Torniquete</i>' : ""}${dead ? '<i class="ic dd">Destruida</i>' : ""}`;
        lbl.push(`<div class="zl ${z2 === this.zone ? "sel" : ""}" style="left:${x / 200 * 100}%;top:${y / 380 * 100}%"><b>${Math.max(0, Math.round(H.p[z2]))}<small>/${Math.round(H.max[z2])}</small></b>${icons}</div>`);
      }
      $3("medLbl").innerHTML = lbl.join("");
      const bl = Math.round(H.blood), rate = H.bleedRate();
      $3("medVit").innerHTML = `<div class="vit"><span>Volumen sangu\xEDneo</span><b class="${bl < 3500 ? "bad" : bl < 4200 ? "warn" : ""}">${bl} ml</b><i><u style="width:${Math.max(0, (bl - 2700) / 2300 * 100)}%"></u></i></div>
      <div class="vit"><span>P\xE9rdida</span><b class="${rate > 8 ? "bad" : rate > 0 ? "warn" : ""}">${rate > 0 ? Math.round(rate * 60) + " ml/min" : "Ninguna"}</b>${rate > 0 ? `<em>${Math.max(0, Math.round((H.blood - 2700) / rate))} s hasta el colapso</em>` : ""}</div>
      <div class="vit"><span>Dolor</span><b class="${H.painEff > 0.45 ? "warn" : ""}">${H.painkT > 0 ? "Anulado \xB7 " + Math.ceil(H.painkT) + " s" : H.pain > 0.6 ? "Fuerte" : H.pain > 0.25 ? "Moderado" : "Leve"}</b></div>
      ${P.downed ? '<div class="vit"><b class="bad">Ca\xEDdo: cierra las hemorragias graves y rep\xF3n sangre (plasma) para ponerlo en pie</b></div>' : ""}`;
      const z = this.zone || "thorax", st = [];
      if (H.destroyed(z)) st.push("Destruida: solo un kit quir\xFArgico la recupera");
      if (H.heavy(z)) st.push(/arm|leg/.test(z) ? "Hemorragia grave: torniquete o hemost\xE1tico" : "Hemorragia grave: vendaje hemost\xE1tico");
      else if (H.light(z)) st.push("Hemorragia leve: venda o IFAK");
      if (H.frac.has(z)) st.push("Fractura: f\xE9rula (mientras tanto, dolor y movilidad reducida)");
      if (!st.length) st.push("Sin lesiones que tratar");
      $3("medZone").innerHTML = `<h5>${ZN[z]} \xB7 ${this.nameOf(P)}</h5>${st.map((t) => `<p>${t}</p>`).join("")}`;
      $3("medAuto").textContent = this.chain ? "Tratando todo\u2026 (Espacio para parar)" : plan ? `Tratar todo \xB7 primero ${ITEMS[MED_ID[plan.med]].short} \u2192 ${ZN[plan.part]}` : "Nada urgente";
      $3("medAuto").disabled = !plan && !this.chain;
      $3("medLog").innerHTML = this.logLines.map((t) => `<p>${t}</p>`).join("");
      const host = $3("medItems");
      host.innerHTML = "<h5>Material</h5>";
      for (const m of MEDS) {
        const d = ITEMS[MED_ID[m]], n = meds[m] ? meds[m].n : 0, part2 = m === "plasma" || m === "painkiller" ? z : z, chk = H.canTreat(m, part2), rec = plan && plan.med === m && plan.part === z;
        const row = document.createElement("div");
        row.className = "mi" + (n ? "" : " none") + (chk.ok && n ? " ok" : "") + (rec ? " rec" : "") + (this.pref === m ? " pref" : "");
        const c = document.createElement("canvas");
        c.width = 80;
        c.height = 80;
        const x = c.getContext("2d");
        x.scale(2, 2);
        drawIcon(x, { def: d, rot: false }, 40, 40);
        row.appendChild(c);
        const t = document.createElement("div");
        t.innerHTML = `<b>${d.name}</b><span>${d.desc}</span><em>${n ? `\xD7 ${n} \xB7 ${(d.time * (a.role === "medic" ? 0.6 : 1)).toFixed(1)} s` : "No llevas"}${n && !chk.ok && chk.why ? " \xB7 " + chk.why : rec ? " \xB7 Recomendado" : ""}</em>`;
        row.appendChild(t);
        row.addEventListener("click", () => this.apply(m));
        row.addEventListener("pointerdown", (e) => {
          if (!n) return;
          this.dragMed = m;
          let gh = document.createElement("div");
          gh.id = "medGhost";
          const cc = c.cloneNode();
          cc.getContext("2d").drawImage(c, 0, 0);
          gh.appendChild(cc);
          document.body.appendChild(gh);
          gh.style.left = e.clientX - 22 + "px";
          gh.style.top = e.clientY - 22 + "px";
        });
        host.appendChild(row);
      }
    }
  };

  // js/ui/menu.js
  var $4 = (id) => document.getElementById(id);
  var NAMES = ["Vega", "Ruiz", "Moreno"];
  function paintHero(cv, night) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.width = Math.round(cv.clientWidth * dpr), H = cv.height = Math.round(cv.clientHeight * dpr);
    if (!W || !H) return;
    const x = cv.getContext("2d"), r = new RNG(7), u = H / 100, hz = H * 0.64;
    const sky = x.createLinearGradient(0, 0, 0, hz);
    if (night) {
      sky.addColorStop(0, "#04060b");
      sky.addColorStop(0.6, "#0b1322");
      sky.addColorStop(1, "#1a2740");
    } else {
      sky.addColorStop(0, "#171a2a");
      sky.addColorStop(0.42, "#4b2f3a");
      sky.addColorStop(0.78, "#b0613f");
      sky.addColorStop(1, "#e6a35a");
    }
    x.fillStyle = sky;
    x.fillRect(0, 0, W, H);
    if (night) {
      for (let i = 0; i < 380; i++) {
        x.fillStyle = `rgba(220,225,240,${r.range(0.15, 0.9)})`;
        const s = r.range(0.4, 1.4) * dpr;
        x.fillRect(r.next() * W, r.next() * hz * 0.85, s, s);
      }
      const mx = W * 0.86, my = H * 0.36, mr = 3.6 * u;
      const mg = x.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 6);
      mg.addColorStop(0, "rgba(200,215,240,0.35)");
      mg.addColorStop(1, "rgba(200,215,240,0)");
      x.fillStyle = mg;
      x.fillRect(0, 0, W, H);
      x.fillStyle = "#dfe4ee";
      x.beginPath();
      x.arc(mx, my, mr, 0, 7);
      x.fill();
      x.fillStyle = "rgba(160,170,190,0.35)";
      for (let i = 0; i < 6; i++) {
        x.beginPath();
        x.arc(mx + r.range(-mr * 0.6, mr * 0.6), my + r.range(-mr * 0.6, mr * 0.6), r.range(mr * 0.1, mr * 0.3), 0, 7);
        x.fill();
      }
    } else {
      const sx = W * 0.72, sy = hz - 6 * u, sr = 6 * u;
      const sg = x.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 9);
      sg.addColorStop(0, "rgba(255,214,150,0.85)");
      sg.addColorStop(0.25, "rgba(240,150,80,0.35)");
      sg.addColorStop(1, "rgba(240,150,80,0)");
      x.fillStyle = sg;
      x.fillRect(0, 0, W, H);
      x.fillStyle = "#ffe2a8";
      x.beginPath();
      x.arc(sx, sy, sr, 0, 7);
      x.fill();
      for (let i = 0; i < 5; i++) {
        x.fillStyle = `rgba(120,60,60,${r.range(0.08, 0.18)})`;
        x.fillRect(0, hz - r.range(10, 34) * u, W, r.range(0.4, 1.4) * u);
      }
    }
    const layer = (base2, hmin, hmax, col, lit, density) => {
      let X = -10;
      x.fillStyle = col;
      while (X < W + 10) {
        const w = r.range(5, 14) * u * density, h = r.range(hmin, hmax) * u;
        x.fillRect(X, base2 - h, w, h + H);
        if (r.chance(0.35)) x.fillRect(X + w * r.range(0.2, 0.6), base2 - h - 1.6 * u, 2.2 * u, 1.6 * u);
        if (r.chance(0.18)) {
          x.fillRect(X + w * 0.7, base2 - h - 6 * u, 0.25 * u, 6 * u);
        }
        if (r.chance(0.12)) {
          x.beginPath();
          x.ellipse(X + w * 0.3, base2 - h - 0.6 * u, 1.2 * u, 0.7 * u, -0.5, 0, 7);
          x.fill();
        }
        if (lit) {
          for (let k = 0; k < 4; k++) if (r.chance(lit)) {
            x.fillStyle = night ? `rgba(255,190,110,${r.range(0.5, 0.9)})` : `rgba(255,200,140,${r.range(0.25, 0.5)})`;
            x.fillRect(X + r.range(0.15, 0.8) * w, base2 - h + r.range(0.2, 0.8) * h, 0.9 * u, 1.1 * u);
            x.fillStyle = col;
          }
        }
        X += w + r.range(-1, 3) * u;
      }
    };
    layer(hz + 2 * u, 4, 12, night ? "#1e2a40" : "#6a4148", night ? 0.08 : 0, 1.2);
    const hz2 = x.createLinearGradient(0, hz - 14 * u, 0, hz + 6 * u);
    hz2.addColorStop(0, night ? "rgba(30,40,60,0)" : "rgba(220,140,90,0)");
    hz2.addColorStop(1, night ? "rgba(30,40,60,0.55)" : "rgba(220,140,90,0.55)");
    x.fillStyle = hz2;
    x.fillRect(0, hz - 14 * u, W, 20 * u);
    layer(hz + 9 * u, 8, 20, night ? "#101624" : "#3c2730", night ? 0.25 : 0.12, 1.4);
    x.strokeStyle = night ? "#0a0e16" : "#24181c";
    x.lineWidth = 0.35 * u;
    let px0 = null;
    for (let X = W * 0.05; X < W; X += 22 * u) {
      const top = hz + 1 * u;
      x.beginPath();
      x.moveTo(X, H);
      x.lineTo(X, top);
      x.stroke();
      x.beginPath();
      x.moveTo(X - 2 * u, top + 1 * u);
      x.lineTo(X + 2 * u, top + 1 * u);
      x.stroke();
      if (px0 !== null) for (const o of [-1.6, 1.6]) {
        x.beginPath();
        x.moveTo(px0 + o * u, top + 1 * u);
        x.quadraticCurveTo((px0 + X) / 2, top + 5 * u, X + o * u, top + 1 * u);
        x.stroke();
      }
      px0 = X;
    }
    const palm = (px, base2, h, s) => {
      x.strokeStyle = x.fillStyle = night ? "#070a10" : "#1a1014";
      x.lineWidth = 0.9 * s * u;
      x.beginPath();
      x.moveTo(px, base2);
      x.quadraticCurveTo(px + 2 * s * u, base2 - h * 0.5, px + 1 * s * u, base2 - h);
      x.stroke();
      const tx = px + 1 * s * u, ty = base2 - h;
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI / 2 + (k / 8 - 0.5) * 3.3, L = r.range(7, 10) * s * u;
        x.lineWidth = 0.5 * s * u;
        x.beginPath();
        x.moveTo(tx, ty);
        x.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.6 - 2 * s * u, tx + Math.cos(a) * L, ty + Math.sin(a) * L + 3 * s * u);
        x.stroke();
      }
    };
    palm(W * 0.12, hz + 12 * u, 24 * u, 1.2);
    palm(W * 0.9, hz + 13 * u, 28 * u, 1.3);
    palm(W * 0.58, hz + 10 * u, 18 * u, 0.9);
    const gr = x.createLinearGradient(0, hz + 8 * u, 0, H);
    gr.addColorStop(0, night ? "#0d121b" : "#2b1e1e");
    gr.addColorStop(1, night ? "#05070b" : "#0d0a0a");
    x.fillStyle = gr;
    x.fillRect(0, hz + 8 * u, W, H);
    x.fillStyle = night ? "rgba(120,140,170,0.05)" : "rgba(230,150,90,0.07)";
    x.beginPath();
    x.moveTo(W * 0.35, hz + 8 * u);
    x.lineTo(W * 0.65, hz + 8 * u);
    x.lineTo(W * 1.1, H);
    x.lineTo(-W * 0.1, H);
    x.fill();
    for (let i = 0; i < 70; i++) {
      const by = hz + r.range(10, 36) * u, k = (by - hz) / (36 * u), bs = r.range(0.15, 0.7) * u * (0.4 + k);
      x.fillStyle = night ? `rgba(4,6,10,${0.5 + k * 0.4})` : `rgba(18,12,12,${0.45 + k * 0.45})`;
      x.beginPath();
      x.ellipse(r.next() * W, by, bs * 2.2, bs, 0, 0, 7);
      x.fill();
    }
    {
      const cx = W * 0.82, cy = hz + 16 * u, s = 1.4 * u;
      x.fillStyle = night ? "#05070b" : "#0e0909";
      x.beginPath();
      x.moveTo(cx - 9 * s, cy);
      x.lineTo(cx - 8 * s, cy - 3 * s);
      x.lineTo(cx - 4 * s, cy - 3.4 * s);
      x.lineTo(cx - 2 * s, cy - 6 * s);
      x.lineTo(cx + 4 * s, cy - 6 * s);
      x.lineTo(cx + 6.5 * s, cy - 3.2 * s);
      x.lineTo(cx + 9 * s, cy - 2.6 * s);
      x.lineTo(cx + 9 * s, cy);
      x.fill();
      x.fillRect(W * 0.66, hz + 17 * u, 7 * u, 2.6 * u);
      x.fillRect(W * 0.735, hz + 17.4 * u, 6 * u, 2.4 * u);
    }
    const op = (ox, oy, s, ang) => {
      x.save();
      x.translate(ox, oy);
      x.scale(s * u, s * u);
      x.fillStyle = x.strokeStyle = night ? "#020305" : "#080505";
      x.lineCap = "round";
      x.lineJoin = "round";
      x.lineWidth = 1.25;
      x.beginPath();
      x.moveTo(-0.3, -8.6);
      x.lineTo(-1.2 - ang * 0.6, -4.4);
      x.lineTo(-1.6 - ang, -0.4);
      x.moveTo(0.5, -8.6);
      x.lineTo(1.3 + ang * 0.5, -4.6);
      x.lineTo(1.9 + ang, -0.4);
      x.stroke();
      x.lineWidth = 0.9;
      x.beginPath();
      x.moveTo(-2.2 - ang, -0.3);
      x.lineTo(-0.9 - ang, -0.3);
      x.moveTo(1.4 + ang, -0.3);
      x.lineTo(2.7 + ang, -0.3);
      x.stroke();
      x.beginPath();
      x.moveTo(-1.5, -15.2);
      x.lineTo(1.6, -15.2);
      x.lineTo(1.9, -11.5);
      x.lineTo(1.5, -8.4);
      x.lineTo(-1.3, -8.4);
      x.lineTo(-1.7, -11.5);
      x.closePath();
      x.fill();
      x.beginPath();
      x.moveTo(-1.6, -14.8);
      x.lineTo(-3, -14.4);
      x.lineTo(-3.1, -10.4);
      x.lineTo(-1.7, -10.2);
      x.fill();
      x.beginPath();
      x.arc(0.3, -16.4, 1.05, 0, 7);
      x.fill();
      x.beginPath();
      x.ellipse(0.2, -16.9, 1.35, 0.95, 0, Math.PI, 0);
      x.fill();
      x.fillRect(-1.1, -17, 2.7, 0.35);
      x.lineWidth = 0.75;
      x.beginPath();
      x.moveTo(0.9, -14.6);
      x.lineTo(2.4, -12.6);
      x.lineTo(3.8, -12.9);
      x.moveTo(0.2, -14.4);
      x.lineTo(1.2, -12.2);
      x.lineTo(2.4, -12.4);
      x.stroke();
      x.lineWidth = 0.55;
      x.beginPath();
      x.moveTo(1.2, -13.1);
      x.lineTo(6.8, -12.3);
      x.stroke();
      x.fillRect(1.8, -13, 1.1, 1.4);
      x.restore();
    };
    const base = hz + 31 * u;
    op(W * 0.6, base, 1, 0.8);
    op(W * 0.567, base - 1.6 * u, 0.93, -0.5);
    op(W * 0.537, base - 2.9 * u, 0.87, 0.6);
    op(W * 0.51, base - 4 * u, 0.82, -0.7);
    const dust = x.createLinearGradient(0, hz - 6 * u, 0, hz + 26 * u);
    dust.addColorStop(0, "rgba(0,0,0,0)");
    dust.addColorStop(0.5, night ? "rgba(60,80,110,0.12)" : "rgba(210,140,90,0.16)");
    dust.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = dust;
    x.fillRect(0, 0, W, H);
    const img = x.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (r.next() - 0.5) * 14;
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
    x.putImageData(img, 0, 0);
    const vg = x.createRadialGradient(W * 0.5, H * 0.55, H * 0.3, W * 0.5, H * 0.55, H * 1.05);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.65)");
    x.fillStyle = vg;
    x.fillRect(0, 0, W, H);
  }
  var ROLE_GUN = { rifle: "m4", mg: "m249", gren: "m4gl", medic: "m4", dmr: "mk14", assault: "m1014" };
  var STAT_NAME = (n) => n.charAt(0).toUpperCase() + n.slice(1);
  var Menu = class {
    constructor(opts2) {
      this.o = opts2;
      this.o.role = this.o.role || "rifle";
      this.o.squad = this.o.squad || squadRoles(this.o.role);
      this.mode = "solo";
      this.cur = "home";
      document.querySelectorAll("#mNav button").forEach((b) => b.onclick = () => this.view(b.dataset.go, b.dataset.mode));
      document.querySelectorAll(".mSheet [data-back]").forEach((b) => b.onclick = () => this.view("home"));
      document.querySelectorAll("#mMode button").forEach((b) => b.onclick = () => this.setMode(b.dataset.m));
      addEventListener("keydown", (e) => {
        if ($4("scrStart").hidden || e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
        if (e.key === "Escape" && this.cur !== "home") {
          e.preventDefault();
          this.view("home");
          return;
        }
        if (this.cur === "home" && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
          e.preventDefault();
          const L = [...document.querySelectorAll("#mNav button")], k = L.indexOf(document.activeElement), n = k < 0 ? 0 : (k + (e.key === "ArrowDown" ? 1 : L.length - 1)) % L.length;
          L[n].focus();
        }
      });
      this.roles();
      this.team();
      this.paint();
      this.paintTimes();
      this.view("home");
      const NM = { spot: "ve al enemigo", underfire: "bajo fuego", attack: "ataque", reload: "recarga", grenade_in: "granada", downed: "herido", man_down: "compa\xF1ero ca\xEDdo", retreat: "retirada", chat: "charla", radio: "radio", ambush_wait: "emboscada, en susurros", taunt: "burla", contact: "contacto", ack_move: "acuse de orden", hit: "herido", target_down: "baja confirmada", medic_go: "m\xE9dico en camino", grenade_out: "granada fuera" };
      document.querySelectorAll("#vTest button").forEach((b) => b.onclick = () => {
        const lang = b.dataset.l, sits = Object.keys(LINES[lang]).filter((k) => NM[k]), sit = sits[Math.random() * sits.length | 0], L = LINES[lang][sit], v = Math.random() * (L.length - 1) | 0, spk = Math.random() * 8 | 0;
        let a = synth(lang, L[v + 1], L[0] === "r" ? "n" : L[0], speaker(lang, spk), v + 1 + spk * 31);
        if (lang === "varan" || L[0] === "r") a = radioize(a, v + spk);
        const C3 = this.ac || (this.ac = new (window.AudioContext || window.webkitAudioContext)());
        C3.resume?.();
        const buf = C3.createBuffer(1, a.length, VSR);
        buf.copyToChannel(a, 0);
        const s = C3.createBufferSource();
        s.buffer = buf;
        const g = C3.createGain();
        g.gain.value = 0.8;
        s.connect(g);
        g.connect(C3.destination);
        s.start();
        document.getElementById("vTestTxt").textContent = `${lang === "qaliri" ? "Milicia" : "Equipo Halc\xF3n"}: ${NM[sit]}.`;
      });
      addEventListener("resize", () => {
        clearTimeout(this._rz);
        this._rz = setTimeout(() => this.paint(), 150);
      });
      window.__menuGo = (v, m) => this.view(v, m);
    }
    // cambia de vista; en la portada no hay hoja abierta
    view(v, mode) {
      if (this.locked && v !== "play") return;
      this.cur = v;
      $4("mHome").hidden = false;
      for (const [id, k] of [["vPlay", "play"], ["vSet", "set"], ["vKeys", "keys"]]) $4(id).hidden = k !== v;
      $4("mHome").style.visibility = v === "home" ? "visible" : "hidden";
      if (v === "play" && mode) this.setMode(mode);
      if (v === "home") setTimeout(() => document.querySelector("#mNav button")?.focus({ preventScroll: true }), 0);
      else setTimeout(() => document.querySelector(`#${v === "play" ? "vPlay" : v === "set" ? "vSet" : "vKeys"} .mBack`)?.focus({ preventScroll: true }), 0);
    }
    // solo / cooperativo: en una sala abierta no se puede volver a solo sin salir de ella
    setMode(m) {
      if (this.roomOpen && m === "solo") return;
      this.mode = m;
      document.querySelectorAll("#mMode button").forEach((b) => b.classList.toggle("on", b.dataset.m === m));
      $4("mpBlock").hidden = m !== "coop";
      this.summary();
      this.onMode && this.onMode(m);
    }
    setRoomOpen(open) {
      this.roomOpen = open;
      const sb = document.querySelector("#mMode button[data-m=solo]");
      if (sb) sb.disabled = open;
    }
    paint() {
      paintHero($4("hero"), this.o.time === "night");
      this.summary();
    }
    paintTimes() {
      document.querySelectorAll("#optTime canvas").forEach((c) => {
        c.style.width = "100%";
        paintHero(c, c.dataset.night === "1");
      });
    }
    summary() {
      const R2 = ROLES[this.o.role], t = this.o.time === "night" ? "de noche" : "al atardecer";
      const ls = this.lobbyState;
      $4("mSum").textContent = this.mode === "coop" ? `Vas de ${R2.name.toLowerCase()}.` + (ls === "host" ? " Como anfitri\xF3n, eliges el mapa, la hora y el equipo IA." : ls === "client" ? " El mapa, la hora y el equipo IA los elige el anfitri\xF3n." : "") : `Vas de ${R2.name.toLowerCase()} con ${this.o.squad.map((k, i) => NAMES[i]).join(", ").replace(/, ([^,]*)$/, " y $1")}, ${t}, en el ${this.o.map === "bravo" ? "sector Bravo" : sectorName(this.o.seed).toLowerCase()}.`;
    }
    roles() {
      const host = $4("mRoles");
      host.innerHTML = "";
      for (const k of ROLE_ORDER) {
        const R3 = ROLES[k], b = document.createElement("button");
        b.className = "rr" + (k === this.o.role ? " on" : "");
        b.dataset.r = k;
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", k === this.o.role);
        const c = document.createElement("canvas");
        c.width = 172;
        c.height = 58;
        c.getContext("2d").scale(2, 2);
        drawGunIcon(c.getContext("2d"), ROLE_GUN[k], 86, 29);
        b.appendChild(c);
        const t = document.createElement("div");
        t.innerHTML = `<b>${R3.name}</b><small>${this.gunName(k)}</small>`;
        b.appendChild(t);
        b.onclick = () => {
          if (this.o.role === k) return;
          this.o.role = k;
          store.set("role", k);
          this.o.squad = squadRoles(k);
          store.set("squad", this.o.squad);
          this.roles();
          this.team();
          this.summary();
          this.onRole && this.onRole(k);
        };
        host.appendChild(b);
      }
      const R2 = ROLES[this.o.role];
      $4("mRoleInfo").innerHTML = `<h4>${R2.name}</h4><p>${R2.desc}</p>` + Object.entries(R2.stats).map(([n, v]) => `<div class="st"><span>${STAT_NAME(n)}</span><i>${"<u></u>".repeat(v)}${"<s></s>".repeat(5 - v)}</i></div>`).join("");
      const ch = ammoChoices(this.o.role);
      this.o.ammo = this.o.ammo || {};
      const cur = this.o.ammo[this.o.role] || "mix";
      if (ch.length > 1) {
        const box2 = document.createElement("div");
        box2.className = "mAmmo";
        box2.innerHTML = "<span>Munici\xF3n principal</span>" + ["mix", ...ch].map((k) => `<button type="button" data-a="${k}" class="${k === cur ? "on" : ""}" title="${k === "mix" ? "La que lleva el rol: sobre todo est\xE1ndar, con algo de perforante o posta y bala" : AMMO[k].d}">${k === "mix" ? "Mezcla del rol" : AMMO[k].name}</button>`).join("") + `<p>${cur === "mix" ? "Llevas la mezcla habitual del rol. En partida, J cambia el tipo que entra en la pr\xF3xima recarga." : AMMO[cur].d}</p>`;
        box2.onclick = (e) => {
          const k = e.target.dataset?.a;
          if (!k) return;
          this.o.ammo[this.o.role] = k;
          store.set("ammo", this.o.ammo);
          this.roles();
          this.summary();
          this.onRole && this.onRole(this.o.role);
        };
        $4("mRoleInfo").appendChild(box2);
      }
      this.loadout();
    }
    gunName(k) {
      try {
        return buildLoadout(k).slots.primary.def.name;
      } catch (e) {
        return "";
      }
    }
    // vista previa del equipo del rol elegido, en sus rejillas reales
    loadout() {
      const inv = buildLoadout(this.o.role, (this.o.ammo || {})[this.o.role]), C3 = 26, host = $4("mLoad");
      host.innerHTML = "";
      const grid = (title, g) => {
        const w = document.createElement("div");
        w.className = "lg";
        w.innerHTML = `<h6>${title}</h6>`;
        const el = document.createElement("div");
        el.className = "grid mini";
        el.style.width = g.w * C3 + "px";
        el.style.height = g.h * C3 + "px";
        el.style.backgroundSize = `${C3}px ${C3}px`;
        for (const it of g.items) {
          const W = iw(it) * C3, H = ih(it) * C3, c = document.createElement("canvas");
          c.width = W * 2;
          c.height = H * 2;
          c.style.cssText = `position:absolute;left:${it.x * C3}px;top:${it.y * C3}px;width:${W}px;height:${H}px`;
          const x = c.getContext("2d");
          x.scale(2, 2);
          drawIcon(x, it, W, H);
          el.appendChild(c);
        }
        w.appendChild(el);
        host.appendChild(w);
      };
      const slots = document.createElement("div");
      slots.className = "lg";
      slots.innerHTML = "<h6>Armas</h6>";
      for (const k of ["primary", "sidearm"]) {
        const it = inv.slots[k], W = k === "primary" ? 5 * C3 : 3 * C3, H = k === "primary" ? 2 * C3 : C3, c = document.createElement("canvas");
        c.width = W * 2;
        c.height = H * 2;
        c.style.cssText = `width:${W}px;height:${H}px;display:block;margin-bottom:4px`;
        const x = c.getContext("2d");
        x.scale(2, 2);
        drawIcon(x, it, W, H);
        slots.appendChild(c);
        slots.insertAdjacentHTML("beforeend", `<small>${it.def.name}</small>`);
      }
      host.appendChild(slots);
      grid("Portaplacas", inv.rig);
      grid("Bolsillos", inv.pockets);
      grid(inv.slots.pack.def.name, inv.pack);
      const kg = inv.weight();
      host.insertAdjacentHTML("beforeend", `<div class="lg kg"><h6>Peso total</h6><b>${kg.toFixed(1)} kg</b><small>Con casco y placas de nivel IV</small></div>`);
    }
    team() {
      const host = $4("mTeam");
      host.innerHTML = "";
      this.o.squad.forEach((rk, i) => {
        const card = document.createElement("div");
        card.className = "tm";
        card.innerHTML = `<b>${NAMES[i]}</b><select aria-label="Rol de ${NAMES[i]}">${ROLE_ORDER.map((k) => `<option value="${k}"${k === rk ? " selected" : ""}>${ROLES[k].name}</option>`).join("")}</select><p>${ROLES[rk].desc}</p>`;
        card.querySelector("select").onchange = (e) => {
          this.o.squad[i] = e.target.value;
          store.set("squad", this.o.squad);
          this.team();
          this.summary();
        };
        host.appendChild(card);
      });
    }
  };

  // js/ui/touch.js
  var isTouch = () => matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  function touchCapable() {
    return isTouch();
  }
  var TouchControls = class {
    constructor(game2, inp2) {
      this.g = game2;
      this.inp = inp2;
      this.sticks = {};
      this.held = /* @__PURE__ */ new Set();
      this.adsOn = false;
      this.fireBtn = false;
      document.body.classList.add("touch");
      const root = this.root = document.createElement("div");
      root.id = "touchUI";
      root.innerHTML = `
      <div class="tz" id="tzL"></div><div class="tz" id="tzR"></div>
      <div class="stick" id="stL"><i></i></div><div class="stick" id="stR"><i></i></div>
      <button class="tb big" data-act="fire">Fuego</button>
      <button class="tb" data-act="ads">Mira</button>
      <button class="tb" data-key="KeyR">Recarga</button>
      <button class="tb" data-key="KeyC" data-toggle="crouch">Agachar</button>
      <button class="tb" data-hold="KeyG">Granada</button>
      <button class="tb sm" data-act="weapon">1/2</button>
      <button class="tb sm" data-key="Digit3" id="tbGL">M203</button>
      <button class="tb lean" data-hold="KeyQ">\u25C0 Asomar</button>
      <button class="tb lean" data-hold="KeyE">Asomar \u25B6</button>
      <div class="ttop">
        <button class="tb tt" data-act="orders">Equipo</button>
        <button class="tb tt" data-key="KeyM">Mapa</button>
        <button class="tb tt" data-key="Tab">Inv.</button>
        <button class="tb tt" data-key="KeyH">M\xE9d.</button>
        <button class="tb tt" data-key="KeyL">Luz</button>
        <button class="tb tt" data-act="zoomOut">\u2212</button><button class="tb tt" data-act="zoomIn">+</button>
        <button class="tb tt" data-key="Escape">\u275A\u275A</button>
      </div>
      <div class="tord" id="tOrd" hidden>
        <button class="tb" data-key="KeyZ">Seguidme</button><button class="tb" data-key="KeyX">Mantened</button><button class="tb" data-key="KeyY">Id a la mira</button>
        <button class="tb" data-key="KeyN">Suprimid</button><button class="tb" data-key="KeyB">Reagrupad</button><button class="tb" data-key="KeyT">Fuego libre/alto</button><button class="tb" data-act="mark">Marcar mira</button>
      </div>
      <div id="rotMsg"><b>Gira el m\xF3vil</b><span>Se juega en horizontal</span></div>`;
      document.body.appendChild(root);
      const $7 = (s) => root.querySelector(s);
      this.stL = $7("#stL");
      this.stR = $7("#stR");
      for (const [zid, side] of [["#tzL", "L"], ["#tzR", "R"]]) {
        const z = $7(zid);
        z.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          this.wake();
          if (this.sticks[side]) return;
          z.setPointerCapture(e.pointerId);
          this.sticks[side] = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
          this.drawStick(side);
        });
        z.addEventListener("pointermove", (e) => {
          const S2 = this.sticks[side];
          if (!S2 || S2.id !== e.pointerId) return;
          e.preventDefault();
          S2.x = e.clientX;
          S2.y = e.clientY;
          this.drawStick(side);
        });
        const end = (e) => {
          const S2 = this.sticks[side];
          if (!S2 || S2.id !== e.pointerId) return;
          this.sticks[side] = null;
          this.drawStick(side);
          if (side === "R") this.aimFire = false;
        };
        z.addEventListener("pointerup", end);
        z.addEventListener("pointercancel", end);
      }
      root.querySelectorAll(".tb").forEach((b) => {
        const down = (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.wake();
          b.classList.add("on");
          const k = b.dataset.key, h = b.dataset.hold, a = b.dataset.act;
          if (k) {
            this.tap(k);
            if (k !== "Escape" && k !== "KeyM" && k !== "Tab" && k !== "KeyH" && b.closest("#tOrd")) $7("#tOrd").hidden = true;
          }
          if (h) {
            this.keyDown(h);
            this.held.add(h);
          }
          if (a === "fire") this.fireBtn = true;
          if (a === "ads") {
            this.adsOn = !this.adsOn;
            b.classList.toggle("lit", this.adsOn);
          }
          if (a === "weapon") {
            const P = this.g.player?.a;
            this.tap(P && P.gi === 0 ? "Digit2" : "Digit1");
          }
          if (a === "orders") $7("#tOrd").hidden = !$7("#tOrd").hidden;
          if (a === "mark") {
            this.inp.press.add("Mark");
            $7("#tOrd").hidden = true;
          }
          if (a === "zoomIn") this.g.zoomT = Math.min(1.75, (this.g.zoomT || 1) * 1.18);
          if (a === "zoomOut") this.g.zoomT = Math.max(0.42, (this.g.zoomT || 1) / 1.18);
          if (b.dataset.toggle === "crouch") setTimeout(() => b.classList.toggle("lit", !!this.g.player?.crouchT), 60);
        };
        const up = (e) => {
          b.classList.remove("on");
          const h = b.dataset.hold;
          if (h && this.held.has(h)) {
            this.keyUp(h);
            this.held.delete(h);
          }
          if (b.dataset.act === "fire") this.fireBtn = false;
        };
        b.addEventListener("pointerdown", down);
        b.addEventListener("pointerup", up);
        b.addEventListener("pointercancel", up);
        b.addEventListener("pointerleave", up);
        b.addEventListener("contextmenu", (e) => e.preventDefault());
      });
      const cv = document.querySelector("canvas#game") || document.body;
      addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" || !this.g.running || this.g.paused || e.target.closest("#touchUI .tb, #touchUI .tz, .ui, .screen, #quick, #prompt")) return;
        const R2 = this.g.renderer;
        if (!R2) return;
        this.wake();
        const [wx, wy] = R2.toWorld(e.clientX, e.clientY);
        this.inp.touchAim = { abs: true, x: wx, y: wy };
        const now2 = performance.now();
        if (this.lastTap && now2 - this.lastTap.t < 320 && Math.hypot(e.clientX - this.lastTap.x, e.clientY - this.lastTap.y) < 40) {
          this.inp.press.add("Mark");
          this.lastTap = null;
        } else this.lastTap = { t: now2, x: e.clientX, y: e.clientY };
      }, { passive: true });
      document.getElementById("quick").addEventListener("pointerdown", (e) => {
        const qb = e.target.closest(".qb");
        if (!qb) return;
        e.preventDefault();
        e.stopPropagation();
        const k = [...qb.parentNode.children].indexOf(qb);
        this.tap("Digit" + (4 + k));
      });
      const pr = document.getElementById("prompt");
      pr.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const t = pr.textContent;
        if (/^F /.test(t)) {
          this.keyDown("KeyF");
          this.held.add("KeyF");
        } else if (/^Tab /.test(t)) this.tap("Tab");
        else if (/^H /.test(t)) this.tap("KeyH");
      });
      const prUp = () => {
        if (this.held.has("KeyF")) {
          this.keyUp("KeyF");
          this.held.delete("KeyF");
        }
      };
      pr.addEventListener("pointerup", prUp);
      pr.addEventListener("pointercancel", prUp);
      const btn = (head, txt, fn, instant) => {
        const c = document.createElement("button");
        c.className = "tclose";
        c.textContent = txt;
        let armed = false;
        c.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          e.stopPropagation();
          armed = true;
          if (instant) fn();
        });
        c.addEventListener("pointerup", (e) => {
          if (armed && !instant) fn();
          armed = false;
        });
        c.addEventListener("pointercancel", () => armed = false);
        head.appendChild(c);
      };
      for (const id of ["invUI", "medUI"]) {
        const el = document.getElementById(id);
        if (!el) continue;
        const head = el.querySelector(".uiHead");
        btn(head, "Cerrar", () => this.tap(id === "invUI" ? "Tab" : "KeyH"));
        if (id === "invUI") btn(head, "Girar", () => this.tap("KeyR"), true);
        if (id === "medUI") btn(head, "Tratar todo", () => this.tap("Space"));
      }
    }
    wake() {
      this.g.audio?.resume();
    }
    keyDown(code) {
      dispatchEvent(new KeyboardEvent("keydown", { code, key: code, bubbles: true }));
    }
    keyUp(code) {
      dispatchEvent(new KeyboardEvent("keyup", { code, key: code, bubbles: true }));
    }
    tap(code) {
      this.keyDown(code);
      setTimeout(() => this.keyUp(code), 70);
    }
    drawStick(side) {
      const S2 = this.sticks[side], el = side === "L" ? this.stL : this.stR;
      if (!S2) {
        el.style.display = "none";
        return;
      }
      const R2 = 58, dx = S2.x - S2.x0, dy = S2.y - S2.y0, l = Math.hypot(dx, dy), k = l > R2 ? R2 / l : 1;
      el.style.display = "block";
      el.style.left = S2.x0 + "px";
      el.style.top = S2.y0 + "px";
      el.firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      el.classList.toggle("hot", side === "R" && l > R2 * 0.9);
      el.classList.toggle("run", side === "L" && l > R2 * 0.92);
    }
    // cada paso: vuelca los sticks y botones al estado de entrada del juego
    update() {
      const inp2 = this.inp, g = this.g, P = g.player?.a;
      if (!P) return;
      const L = this.sticks.L, R2 = this.sticks.R, RAD2 = 58;
      if (L && !inp2.locked) {
        const dx = L.x - L.x0, dy = L.y - L.y0, l = Math.hypot(dx, dy);
        const m = Math.min(1, l / RAD2);
        inp2.ax = l > 6 ? dx / l * m : 0;
        inp2.ay = l > 6 ? dy / l * m : 0;
        inp2.sprint = l > RAD2 * 0.92;
      } else {
        inp2.ax = inp2.ay = 0;
        inp2.sprint = false;
      }
      if (R2 && !inp2.locked) {
        const dx = R2.x - R2.x0, dy = R2.y - R2.y0, l = Math.hypot(dx, dy), m = Math.min(1, l / RAD2);
        if (l > 8) inp2.touchAim = { abs: false, ang: Math.atan2(dy, dx), dist: 3 + m * m * (this.adsOn ? 40 : 24) };
        this.aimFire = l > RAD2 * 0.9;
      }
      inp2.mouseL = !inp2.locked && (this.fireBtn || !!this.aimFire);
      inp2.mouseR = !inp2.locked && this.adsOn;
      const gl = document.getElementById("tbGL");
      if (gl) gl.style.display = P.primary && P.primary.gl ? "" : "none";
    }
  };

  // js/net/relay.js
  var BROKERS = [
    { url: "wss://demo.tbmq.io/mqtt", user: "demo", name: "TBMQ" },
    { url: "wss://broker.hivemq.com:8884/mqtt", name: "HiveMQ" },
    { url: "wss://broker.emqx.io:8084/mqtt", name: "EMQX" }
  ];
  var ownServer = () => !!window.__ownServer;
  function brokerList() {
    if (ownServer()) return [{ url: (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/mqtt", name: "tu servidor" }];
    const q = new URLSearchParams(location.search), o = q.get("relay");
    return o ? [{ url: o, name: "local" }] : BROKERS;
  }
  var enc = new TextEncoder();
  var dec = new TextDecoder();
  var str = (s) => {
    const b = enc.encode(s);
    const o = new Uint8Array(b.length + 2);
    o[0] = b.length >> 8;
    o[1] = b.length & 255;
    o.set(b, 2);
    return o;
  };
  function packet(h, parts) {
    let n = 0;
    for (const p of parts) n += p.length;
    const len = [];
    let x = n;
    do {
      let d = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) d |= 128;
      len.push(d);
    } while (x > 0);
    const out = new Uint8Array(1 + len.length + n);
    out[0] = h;
    out.set(len, 1);
    let o = 1 + len.length;
    for (const p of parts) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  }
  var Mqtt = class {
    constructor(broker) {
      this.b = broker;
      this.ws = null;
      this.buf = new Uint8Array(0);
      this.onmsg = null;
      this.onclose = null;
      this.pid = 1;
      this.open = false;
    }
    connect(timeout = 6e3) {
      return new Promise((res, rej) => {
        let done = false;
        const fail = (e) => {
          if (done) return;
          done = true;
          try {
            this.ws && this.ws.close();
          } catch (x) {
          }
          rej(e);
        };
        const to = setTimeout(() => fail(new Error("sin respuesta de " + this.b.name)), timeout);
        try {
          this.ws = new WebSocket(this.b.url, "mqtt");
        } catch (e) {
          clearTimeout(to);
          return fail(e);
        }
        this.ws.binaryType = "arraybuffer";
        this.ws.onopen = () => {
          const flags = 2 | (this.b.user ? 128 : 0), id = "pr" + Math.random().toString(36).slice(2, 12);
          this.ws.send(packet(16, [str("MQTT"), new Uint8Array([4, flags, 0, 30]), str(id), ...this.b.user ? [str(this.b.user)] : []]));
        };
        this.ws.onerror = () => fail(new Error("no se pudo conectar con " + this.b.name));
        this.ws.onclose = () => {
          const was = this.open;
          this.open = false;
          clearInterval(this.ka);
          if (!done) fail(new Error("conexi\xF3n cerrada por " + this.b.name));
          else if (was) this.onclose && this.onclose();
        };
        this.ws.onmessage = (e) => this.feed(new Uint8Array(e.data), (rc) => {
          clearTimeout(to);
          if (done) return;
          done = true;
          if (rc === 0) {
            this.open = true;
            this.ka = setInterval(() => this.raw(new Uint8Array([192, 0])), 2e4);
            res(this);
          } else rej(new Error(this.b.name + " rechaz\xF3 la conexi\xF3n (" + rc + ")"));
        });
      });
    }
    raw(b) {
      if (this.ws && this.ws.readyState === 1) {
        try {
          this.ws.send(b);
        } catch (e) {
        }
      }
    }
    subscribe(topic) {
      const id = this.pid++ & 65535 || 1;
      this.raw(packet(130, [new Uint8Array([id >> 8, id & 255]), str(topic), new Uint8Array([0])]));
    }
    publish(topic, payload) {
      this.raw(packet(48, [str(topic), payload]));
    }
    close() {
      this.open = false;
      this.raw(new Uint8Array([224, 0]));
      try {
        this.ws && this.ws.close();
      } catch (e) {
      }
      clearInterval(this.ka);
    }
    // los paquetes pueden llegar juntos o partidos entre mensajes del WebSocket
    feed(chunk, onConnack) {
      const b = new Uint8Array(this.buf.length + chunk.length);
      b.set(this.buf);
      b.set(chunk, this.buf.length);
      let o = 0;
      while (o + 2 <= b.length) {
        let mult = 1, len = 0, i = o + 1, ok = false;
        for (; i < b.length && i < o + 5; i++) {
          len += (b[i] & 127) * mult;
          mult *= 128;
          if (!(b[i] & 128)) {
            ok = true;
            i++;
            break;
          }
        }
        if (!ok || i + len > b.length) break;
        const type = b[o] >> 4, body = b.subarray(i, i + len);
        if (type === 2) onConnack(body[1]);
        else if (type === 3) {
          const qos = b[o] >> 1 & 3, tl = body[0] << 8 | body[1], topic = dec.decode(body.subarray(2, 2 + tl));
          const p = body.subarray(2 + tl + (qos ? 2 : 0));
          this.onmsg && this.onmsg(topic, p.slice());
        }
        o = i + len;
      }
      this.buf = b.slice(o);
    }
  };
  var frameJSON = (m) => {
    const j = enc.encode(JSON.stringify(m));
    const o = new Uint8Array(j.length + 1);
    o[0] = 1;
    o.set(j, 1);
    return o;
  };
  var frameBin = (ab) => {
    const v = new Uint8Array(ab);
    const o = new Uint8Array(v.length + 1);
    o[0] = 2;
    o.set(v, 1);
    return o;
  };
  function unframe(p) {
    if (p[0] === 1) {
      try {
        return { json: JSON.parse(dec.decode(p.subarray(1))) };
      } catch (e) {
        return null;
      }
    }
    if (p[0] === 2) return { bin: p.slice(1).buffer };
    return null;
  }

  // js/net/transport.js
  var PROTO = "uc-v2";
  var ID_PREFIX = "urbancombat-uc-v1-";
  var ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  var newCode = () => Array.from({ length: 5 }, () => ALPHA[Math.random() * ALPHA.length | 0]).join("");
  var cleanCode = (s) => String(s || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5);
  var libP = null;
  function loadPeerLib() {
    if (window.Peer) return Promise.resolve();
    if (!libP) libP = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "vendor/peerjs.min.js";
      s.onload = () => window.Peer ? res() : rej(new Error("PeerJS no se ha cargado"));
      s.onerror = () => rej(new Error("No se pudo cargar vendor/peerjs.min.js"));
      document.head.appendChild(s);
    });
    return libP;
  }
  var TURN_EXTRA = [];
  function iceServers() {
    let own = [];
    try {
      own = JSON.parse(localStorage.getItem("uc2.turn") || "[]");
    } catch (e) {
    }
    return [
      { urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] },
      { urls: ["turn:eu-0.turn.peerjs.com:3478", "turn:us-0.turn.peerjs.com:3478"], username: "peerjs", credential: "peerjsp" },
      ...TURN_EXTRA,
      ...own
    ];
  }
  function peerCfg() {
    const q = new URLSearchParams(location.search), h = q.get("peerhost");
    if (h) {
      const [host, port] = h.split(":");
      return { host, port: +(port || 9e3), path: "/", secure: false, debug: 1, config: { iceServers: [] } };
    }
    return { debug: 1, config: { iceServers: iceServers(), sdpSemantics: "unified-plan" } };
  }
  async function probeBrokers() {
    return Promise.all(BROKERS.map(async (b) => {
      const t0 = performance.now();
      try {
        const c = await new Mqtt(b).connect(5e3);
        c.close();
        return { name: b.name, ok: true, ms: Math.round(performance.now() - t0) };
      } catch (e) {
        return { name: b.name, ok: false };
      }
    }));
  }
  async function probeNetwork(ms = 9e3) {
    if (!webrtcOK()) return { ok: false };
    const pc = new RTCPeerConnection({ iceServers: iceServers() }), types = /* @__PURE__ */ new Set(), relays = /* @__PURE__ */ new Set();
    pc.createDataChannel("prueba");
    pc.onicecandidate = (e) => {
      const c = e.candidate;
      if (!c) return;
      const t = c.type || (/ typ (\w+)/.exec(c.candidate) || [])[1];
      if (t) types.add(t);
      if (t === "relay") relays.add((c.url || "") + " " + (c.protocol || ""));
    };
    await pc.setLocalDescription(await pc.createOffer());
    await new Promise((res) => {
      const to = setTimeout(res, ms);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === "complete") {
          clearTimeout(to);
          res();
        }
      };
    });
    pc.close();
    return { ok: true, host: types.has("host"), srflx: types.has("srflx"), relay: types.has("relay"), relays: [...relays] };
  }
  var ERR = {
    "peer-unavailable": "No hay ninguna partida con ese c\xF3digo (o el anfitri\xF3n ya ha empezado y cerrado la sala).",
    "unavailable-id": "Ese c\xF3digo ya est\xE1 en uso.",
    network: "No se puede contactar con el servidor de emparejamiento. Comprueba la conexi\xF3n a internet.",
    "server-error": "El servidor de emparejamiento no responde. Int\xE9ntalo en un momento.",
    "socket-error": "Se cort\xF3 la conexi\xF3n con el servidor de emparejamiento.",
    "socket-closed": "Se cort\xF3 la conexi\xF3n con el servidor de emparejamiento.",
    "browser-incompatible": "Aqu\xED no se permiten conexiones entre jugadores (WebRTC bloqueado; pasa dentro del artifact de Claude). Usa la APK o la versi\xF3n para PC.",
    "relay-none": "No se encontr\xF3 ninguna partida con ese c\xF3digo (ni directa ni por los servidores de retransmisi\xF3n). Comprueba el c\xF3digo y que el anfitri\xF3n tenga la sala abierta.",
    "relay-down": "No se pudo contactar con ning\xFAn servidor: comprueba la conexi\xF3n a internet.",
    webrtc: "Se encontr\xF3 la partida, pero los dos navegadores no lograron conectarse entre s\xED: alguna de las dos redes no deja conexiones directas y no se alcanz\xF3 ning\xFAn servidor de retransmisi\xF3n (TURN). Pulsad los dos \xABProbar mi conexi\xF3n\xBB."
  };
  var errText = (e) => ERR[e && e.type] || e && e.message || String(e);
  function webrtcOK() {
    try {
      if (!window.RTCPeerConnection) return false;
      const pc = new RTCPeerConnection();
      pc.createDataChannel("t");
      pc.close();
      return true;
    } catch (e) {
      return false;
    }
  }
  var Link = class {
    constructor(t, peerId) {
      this.t = t;
      this.peerId = peerId;
      this.r = null;
      this.u = null;
      this.idx = -1;
      this.lastRx = performance.now();
      this.rtt = 0;
      this.closed = false;
    }
    isOpen() {
      return !!(this.r && this.r.open);
    }
    send(m) {
      if (this.r && this.r.open) {
        try {
          this.r.send(m);
        } catch (e) {
          console.warn("env\xEDo fallido", e);
        }
      }
    }
    sendBin(b) {
      const c = this.u && this.u.open ? this.u : null;
      if (!c) return;
      try {
        c.send(b);
      } catch (e) {
      }
    }
  };
  var RLink = class {
    constructor(t, conn, base, cid, out) {
      this.t = t;
      this.conn = conn;
      this.base = base;
      this.cid = cid;
      this.peerId = "r:" + cid;
      this.out = out;
      this.idx = -1;
      this.lastRx = performance.now();
      this.rtt = 0;
      this.closed = false;
      this.relay = true;
      this.via = conn.b.name;
    }
    isOpen() {
      return this.conn.open;
    }
    send(m) {
      this.conn.publish(this.out, frameJSON(m));
    }
    sendBin(b) {
      this.conn.publish(this.out, frameBin(b));
    }
  };
  var topicBase = (code) => "polvorojo/v1/" + code + "/";
  var rid = () => Math.random().toString(36).slice(2, 10);
  var Transport = class {
    constructor() {
      this.peer = null;
      this.links = /* @__PURE__ */ new Map();
      this.isHost = false;
      this.code = "";
      this.on = {};
      this.hb = null;
    }
    emit(k, ...a) {
      const f = this.on[k];
      if (f) try {
        f(...a);
      } catch (e) {
        console.error("red/" + k, e);
      }
    }
    async open(id) {
      await loadPeerLib();
      if (!webrtcOK()) throw { type: "browser-incompatible" };
      return new Promise((res, rej) => {
        const p = id ? new window.Peer(id, peerCfg()) : new window.Peer(peerCfg());
        this.peer = p;
        let done = false;
        p.on("open", () => {
          done = true;
          res(p);
        });
        p.on("error", (e) => {
          console.warn("PeerJS:", e.type, e.message);
          if (!done) {
            done = true;
            rej(e);
          } else this.emit("error", e);
        });
        p.on("disconnected", () => {
          if (!this.closing && !this.started) try {
            p.reconnect();
          } catch (e) {
          }
        });
      });
    }
    // ---- anfitrión
    async host() {
      let rtcErr = null;
      if (!ownServer()) for (let k = 0; k < 4; k++) {
        const code = newCode();
        try {
          await this.open(ID_PREFIX + code);
          this.code = code;
          break;
        } catch (e) {
          this.destroy();
          this.closing = false;
          if (e.type !== "unavailable-id" || k === 3) {
            rtcErr = e;
            break;
          }
        }
      }
      if (!this.code) this.code = newCode();
      this.isHost = true;
      if (this.peer) this.peer.on("connection", (c) => this.accept(c));
      const n = await this.hostRelay();
      if (!this.peer && !n) throw rtcErr || { type: "relay-down" };
      this.startHeartbeat();
      return this.code;
    }
    // el anfitrión escucha en todos los servidores a la vez: cada invitado entra por el primero que le funcione
    async hostRelay() {
      const base = topicBase(this.code);
      this.mq = [];
      await Promise.allSettled(brokerList().map(async (b) => {
        const c = await new Mqtt(b).connect();
        this.mq.push(c);
        c.subscribe(base + "h/+");
        c.onclose = () => {
          for (const L of [...this.links.values()]) if (L.conn === c) this.drop(L, "servidor ca\xEDdo");
        };
        c.onmsg = (topic, p) => {
          const cid = topic.slice((base + "h/").length), f = unframe(p);
          if (!f || !cid) return;
          let L = this.links.get("r:" + cid);
          if (f.json && f.json.t === "_hi") {
            if (!L && this.started) return;
            if (!L) {
              L = new RLink(this, c, base, cid, base + "c/" + cid);
              this.links.set(L.peerId, L);
            }
            L.send({ t: "_ok" });
            if (!L.announced) {
              L.announced = true;
              this.emit("link", L);
            }
            return;
          }
          if (!L) return;
          if (f.json && f.json.t === "_bye") {
            this.drop(L, "se ha ido");
            return;
          }
          if (f.bin) {
            L.lastRx = performance.now();
            this.emit("bin", L, f.bin);
          } else this.rx(L, f.json);
        };
      }));
      return this.mq.length;
    }
    accept(c) {
      let L = this.links.get(c.peer);
      if (!L) {
        L = new Link(this, c.peer);
        this.links.set(c.peer, L);
      }
      const ch = c.label.startsWith("u") ? "u" : "r";
      c.on("open", () => {
        L[ch] = c;
        if (ch === "r") this.emit("link", L);
        this.watch(L, c);
      });
      c.on("data", (d) => this.rx(L, d));
      c.on("close", () => this.drop(L, "cerrado"));
      c.on("error", (e) => console.warn("canal", ch, e));
    }
    // ---- invitado
    async join(code, onStatus) {
      code = cleanCode(code);
      this.code = code;
      const force = new URLSearchParams(location.search).has("forcerelay") || ownServer();
      if (!force) {
        try {
          onStatus && onStatus("Conectando directamente\u2026");
          return await this.joinRTC(code);
        } catch (e) {
          console.warn("WebRTC no disponible, se usa retransmisi\xF3n:", e && (e.type || e.message));
          try {
            this.peer?.destroy();
          } catch (x) {
          }
          this.peer = null;
          this.links.clear();
        }
      }
      onStatus && onStatus(ownServer() ? "Conectando con el servidor de la partida\u2026" : "Sin conexi\xF3n directa: probando por servidor de retransmisi\xF3n\u2026");
      return await this.joinRelay(code);
    }
    async joinRelay(code) {
      const base = topicBase(code), cid = rid();
      for (const b of brokerList()) {
        let c;
        try {
          c = await new Mqtt(b).connect();
        } catch (e) {
          continue;
        }
        const L = new RLink(this, c, base, cid, base + "h/" + cid);
        L.idx = 0;
        const ok = await new Promise((res) => {
          const to = setTimeout(() => res(false), 5e3);
          c.onmsg = (topic, p) => {
            const f = unframe(p);
            if (!f) return;
            if (f.json && f.json.t === "_ok") {
              clearTimeout(to);
              res(true);
              return;
            }
            if (!this.links.has(L.peerId)) return;
            if (f.json && f.json.t === "_bye") {
              this.drop(L, "el anfitri\xF3n se ha ido");
              return;
            }
            if (f.bin) {
              L.lastRx = performance.now();
              this.emit("bin", L, f.bin);
            } else this.rx(L, f.json);
          };
          c.subscribe(base + "c/" + cid);
          c.subscribe(base + "all");
          setTimeout(() => L.send({ t: "_hi" }), 150);
        });
        if (!ok) {
          c.close();
          continue;
        }
        this.mq = [c];
        c.onclose = () => this.drop(L, "servidor ca\xEDdo");
        this.links.set(L.peerId, L);
        this.startHeartbeat();
        return L;
      }
      throw { type: "relay-none" };
    }
    async joinRTC(code) {
      await this.open(null);
      const target = ID_PREFIX + code, L = new Link(this, target);
      L.idx = 0;
      this.links.set(target, L);
      const r = this.peer.connect(target, { label: "r", reliable: true, serialization: "json" });
      const u = this.peer.connect(target, { label: "u", reliable: false, serialization: "raw" });
      u.on("open", () => {
        L.u = u;
      });
      u.on("data", (d) => this.rx(L, d));
      await new Promise((res, rej) => {
        const to = setTimeout(() => rej({ type: "webrtc" }), 1e4);
        this.peer.once("error", (e) => {
          clearTimeout(to);
          rej(e);
        });
        r.on("open", () => {
          clearTimeout(to);
          L.r = r;
          this.watch(L, r);
          res();
        });
        r.on("data", (d) => this.rx(L, d));
        r.on("close", () => this.drop(L, "cerrado"));
      });
      this.startHeartbeat();
      return L;
    }
    watch(L, c) {
      const pc = c.peerConnection;
      if (pc) pc.addEventListener("iceconnectionstatechange", () => {
        if (pc.iceConnectionState === "failed" || pc.iceConnectionState === "closed") this.drop(L, "conexi\xF3n perdida");
      });
    }
    rx(L, d) {
      L.lastRx = performance.now();
      if (d instanceof ArrayBuffer) return this.emit("bin", L, d);
      if (d && d.buffer instanceof ArrayBuffer && !(typeof d === "object" && d.t)) return this.emit("bin", L, d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength));
      if (d && d.t === "_ping") return L.send({ t: "_pong", s: d.s });
      if (d && d.t === "_pong") {
        L.rtt = performance.now() - d.s;
        return;
      }
      this.emit("msg", L, d);
    }
    // latido: mide la latencia y detecta jugadores que desaparecen sin cerrar el canal
    // (si este mismo hilo ha estado ocupado, p. ej. cargando el mapa, los mensajes recibidos aún no se han procesado: no cuenta)
    startHeartbeat() {
      clearInterval(this.hb);
      let last2 = performance.now();
      this.hb = setInterval(() => {
        const now2 = performance.now(), stalled = now2 - last2 > 2500;
        last2 = now2;
        for (const L of [...this.links.values()]) {
          if (L.closed) continue;
          if (stalled) L.lastRx = now2;
          L.send({ t: "_ping", s: now2 });
          if (now2 - L.lastRx > 15e3) this.drop(L, "sin respuesta");
        }
      }, 1e3);
    }
    drop(L, why) {
      if (L.closed) return;
      L.closed = true;
      this.links.delete(L.peerId);
      try {
        if (L.relay) {
          L.send({ t: "_bye" });
          if (!this.isHost) L.conn.close();
        } else {
          L.r?.close();
          L.u?.close();
        }
      } catch (e) {
      }
      this.emit("drop", L, why);
    }
    list() {
      return [...this.links.values()].filter((L) => !L.closed && L.isOpen());
    }
    broadcast(m, except) {
      for (const L of this.list()) if (L !== except) L.send(m);
    }
    // grupos de envío de instantáneas: cada invitado directo por su cuenta; los de un mismo servidor de retransmisión,
    // juntos (una sola publicación les llega a todos)
    binGroups() {
      const out = [], by = /* @__PURE__ */ new Map();
      for (const L of this.list()) {
        if (!L.relay) {
          out.push({ links: [L], send: (b) => L.sendBin(b) });
          continue;
        }
        let G2 = by.get(L.conn);
        if (!G2) {
          G2 = { links: [], send: (b) => L.conn.publish(L.base + "all", frameBin(b)) };
          by.set(L.conn, G2);
          out.push(G2);
        }
        G2.links.push(L);
      }
      return out;
    }
    destroy() {
      this.closing = true;
      clearInterval(this.hb);
      for (const L of this.links.values()) {
        L.closed = true;
        try {
          if (L.relay) L.send({ t: "_bye" });
          else {
            L.r?.close();
            L.u?.close();
          }
        } catch (e) {
        }
      }
      this.links.clear();
      for (const c of this.mq || []) try {
        c.close();
      } catch (e) {
      }
      this.mq = [];
      try {
        this.peer?.destroy();
      } catch (e) {
      }
      this.peer = null;
      this.closing = false;
    }
  };

  // js/net/lobby.js
  var $5 = (id) => document.getElementById(id);
  var esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var MAX = 4;
  var Lobby = class {
    // onStart({ roster, me, time, squad }, transport) arranca la partida en esta máquina
    constructor(opts2, onStart, onChange) {
      this.opts = opts2;
      this.onStart = onStart;
      this.onChange = onChange || (() => {
      });
      this.T = null;
      this.state = "idle";
      this.players = [];
      this.me = 0;
      this.time = opts2.time;
      const nm = $5("mpName");
      nm.value = store.get("mpName", "Operador");
      nm.oninput = () => {
        store.set("mpName", this.name);
      };
      $5("mpCode").oninput = (e) => {
        e.target.value = cleanCode(e.target.value);
      };
      $5("mpCode").onkeydown = (e) => {
        if (e.key === "Enter") this.join();
      };
      $5("mpHost").onclick = () => this.host();
      $5("mpJoin").onclick = () => this.join();
      $5("mpLeave").onclick = () => this.leave();
      $5("mpProbe").onclick = () => this.probe();
      $5("mpCopy").onclick = () => {
        try {
          navigator.clipboard.writeText(this.T.code);
          this.msg("C\xF3digo copiado");
        } catch (e) {
          this.msg("C\xF3pialo a mano: " + this.T.code);
        }
      };
      this.render();
    }
    // diagnóstico de la red de este jugador
    async probe() {
      const b = $5("mpProbe"), out = $5("mpProbeOut");
      b.disabled = true;
      out.textContent = "Probando la conexi\xF3n (unos segundos)\u2026";
      try {
        if (ownServer()) {
          out.textContent = "Est\xE1s en un servidor propio de Polvo Rojo: la partida va por \xE9l, no hace falta nada m\xE1s.";
          b.disabled = false;
          return;
        }
        const [r, br] = await Promise.all([probeNetwork(), probeBrokers()]);
        const brTxt = "Servidores de retransmisi\xF3n web: " + br.map((x) => x.name + (x.ok ? " s\xED (" + x.ms + " ms)" : " no")).join(", ") + ".";
        if (!r.ok) out.textContent = "WebRTC no disponible en este navegador. " + brTxt;
        else out.textContent = [
          r.srflx ? "Conexi\xF3n directa por internet: posible (tu router deja ver tu direcci\xF3n p\xFAblica)." : "Conexi\xF3n directa por internet: no (tu red oculta tu direcci\xF3n; pasa en datos m\xF3viles o routers con CGNAT).",
          r.relay ? "Retransmisi\xF3n WebRTC (TURN): alcanzada." : "Retransmisi\xF3n WebRTC (TURN): no alcanzada.",
          brTxt,
          br.some((x) => x.ok) ? "" : "Ning\xFAn servidor de retransmisi\xF3n responde desde esta red: la \xFAnica opci\xF3n es un servidor propio con redirecci\xF3n de puertos (Polvo Rojo para PC)."
        ].filter(Boolean).join(" ");
      } catch (e) {
        out.textContent = "No se pudo hacer la prueba: " + (e.message || e);
      }
      b.disabled = false;
    }
    get name() {
      return ($5("mpName").value || "").trim().slice(0, 14) || "Operador";
    }
    get active() {
      return this.state === "host" || this.state === "client";
    }
    msg(t, bad) {
      const el = $5("mpMsg");
      el.textContent = t || "";
      el.classList.toggle("bad", !!bad);
    }
    busy(b) {
      for (const id of ["mpHost", "mpJoin"]) $5(id).disabled = b;
    }
    // ---------------------------------------------------------------- anfitrión
    async host() {
      if (this.active) return;
      this.busy(true);
      this.msg("Creando la sala\u2026");
      try {
        const T3 = this.T = new Transport();
        await T3.host();
        this.state = "host";
        this.me = 0;
        this.players = [{ idx: 0, name: this.name, role: this.opts.role, ammo: this.myAmmo(), L: null }];
        T3.on.msg = (L, m) => this.hostMsg(L, m);
        T3.on.drop = (L) => {
          this.players = this.players.filter((p) => p.L !== L);
          this.sendLobby();
        };
        this.msg("Comparte el c\xF3digo. Cuando est\xE9n todos, pulsa \xABDesplegar\xBB.");
        this.sendLobby();
        clearInterval(this.pingT);
        this.pingT = setInterval(() => this.state === "host" ? this.render() : clearInterval(this.pingT), 2e3);
      } catch (e) {
        console.warn(e);
        this.reset();
        this.msg("No se pudo crear la partida: " + errText(e), true);
      }
      this.busy(false);
    }
    hostMsg(L, m) {
      if (m.t === "hello") {
        if (m.p !== PROTO) {
          L.send({ t: "reject", why: "Ten\xE9is versiones distintas del juego." });
          return;
        }
        if (this.players.length >= MAX) {
          L.send({ t: "reject", why: "La partida est\xE1 llena (4 jugadores)." });
          return;
        }
        let idx = 1;
        while (this.players.some((p) => p.idx === idx)) idx++;
        L.idx = idx;
        this.players.push({ idx, name: String(m.name || "Operador").slice(0, 14), role: ROLES[m.role] ? m.role : "rifle", ammo: typeof m.ammo === "string" ? m.ammo.slice(0, 8) : "mix", L });
        this.sendLobby();
        return;
      }
      if (m.t === "role") {
        const p = this.players.find((q) => q.L === L);
        if (p && ROLES[m.role]) {
          p.role = m.role;
          p.ammo = typeof m.ammo === "string" ? m.ammo.slice(0, 8) : "mix";
          this.sendLobby();
        }
        return;
      }
      if (m.t === "name") {
        const p = this.players.find((q) => q.L === L);
        if (p) {
          p.name = String(m.name || "Operador").slice(0, 14);
          this.sendLobby();
        }
      }
    }
    sendLobby() {
      if (this.state !== "host") return;
      this.players[0].name = this.name;
      this.players[0].role = this.opts.role;
      this.players[0].ammo = this.myAmmo();
      const list = this.players.map((p) => ({ idx: p.idx, name: p.name, role: p.role }));
      for (const p of this.players) if (p.L) p.L.send({ t: "lobby", players: list, you: p.idx, time: this.opts.time, map: this.opts.map, seed: this.opts.seed });
      this.render();
    }
    // ---------------------------------------------------------------- invitado
    async join() {
      if (this.active) return;
      const code = cleanCode($5("mpCode").value);
      if (code.length !== 5) {
        this.msg("El c\xF3digo tiene 5 letras.", true);
        return;
      }
      this.busy(true);
      this.msg("Conectando con " + code + "\u2026");
      try {
        const T3 = this.T = new Transport();
        const L = await T3.join(code, (s) => this.msg(s));
        this.state = "client";
        T3.on.msg = (L2, m) => this.clientMsg(m);
        T3.on.drop = () => {
          if (this.state === "client") {
            this.reset();
            this.msg("Se cerr\xF3 la conexi\xF3n con el anfitri\xF3n.", true);
          }
        };
        L.send({ t: "hello", p: PROTO, name: this.name, role: this.opts.role, ammo: this.myAmmo() });
        this.msg(ownServer() ? "Conectado a tu servidor. Esperando al anfitri\xF3n\u2026" : L.relay ? `Conectado por el servidor de retransmisi\xF3n ${L.via} (algo m\xE1s de retardo). Esperando al anfitri\xF3n\u2026` : "Conectado directamente. Esperando al anfitri\xF3n\u2026");
      } catch (e) {
        console.warn(e);
        this.reset();
        this.msg("No se pudo unir: " + errText(e), true);
      }
      this.busy(false);
      this.render();
    }
    clientMsg(m) {
      if (m.t === "lobby") {
        this.players = m.players;
        this.me = m.you;
        this.time = m.time;
        if (m.map) this.onHost?.(m);
        this.render();
        return;
      }
      if (m.t === "reject") {
        this.reset();
        this.msg(m.why, true);
        return;
      }
      if (m.t === "start") {
        if (this.state === "started") return;
        this.state = "started";
        this.onStart({ roster: m.roster, me: m.you, time: m.time, squad: m.squad, diff: m.diff, map: m.map, seed: m.seed }, this.T);
      }
    }
    // cambios hechos en el menú mientras se está en la sala
    myAmmo() {
      return (this.opts.ammo || {})[this.opts.role] || "mix";
    }
    roleChanged() {
      if (this.state === "client") this.T.list()[0]?.send({ t: "role", role: this.opts.role, ammo: this.myAmmo() });
      if (this.state === "host") this.sendLobby();
      this.render();
    }
    nameChanged() {
      if (this.state === "client") this.T.list()[0]?.send({ t: "name", name: this.name });
      if (this.state === "host") this.sendLobby();
    }
    // ---------------------------------------------------------------- arranque (anfitrión)
    start() {
      if (this.state !== "host") return false;
      const ps = this.players.slice().sort((a, b) => a.idx - b.idx);
      ps.forEach((p, k) => {
        p.idx = k;
        if (p.L) p.L.idx = k;
      });
      const roster = ps.map((p) => ({ name: p.name, role: p.role, ammo: p.ammo || "mix" })), squad = this.opts.squad;
      this.state = "started";
      this.T.started = true;
      this.T.peer?.disconnect();
      for (const p of ps) if (p.L) p.L.send({ t: "start", roster, you: p.idx, time: this.opts.time, squad, diff: this.opts.diff, map: this.opts.map, seed: this.opts.seed });
      this.onStart({ roster, me: 0, time: this.opts.time, squad, diff: this.opts.diff, map: this.opts.map, seed: this.opts.seed }, this.T);
      return true;
    }
    leave() {
      this.T?.destroy();
      this.reset();
      this.msg("");
    }
    reset() {
      this.T?.destroy();
      this.T = null;
      this.state = "idle";
      this.players = [];
      this.render();
    }
    render() {
      const on = this.active;
      if (ownServer()) {
        const n = document.getElementById("mpOwnNote");
        if (n) n.hidden = false;
      }
      $5("mpIdle").hidden = on;
      $5("mpRoom").hidden = !on;
      if (on) {
        $5("mpCodeShow").textContent = this.T?.code || "";
        $5("mpCopy").hidden = this.state !== "host";
        const L = this.T ? this.T.list() : [];
        $5("mpList").innerHTML = this.players.map((p) => {
          const lk = this.state === "host" && p.L ? L.find((q) => q === p.L) : null, ping = lk && lk.rtt ? Math.round(lk.rtt) + " ms" + (lk.relay ? " \xB7 servidor" : " \xB7 directo") : p.idx === 0 ? "anfitri\xF3n" : "";
          return `<div class="mpRow${p.idx === this.me ? " me" : ""}"><b>${esc(p.name)}</b><span>${esc(ROLES[p.role]?.name || p.role)}</span><small>${ping}</small></div>`;
        }).join("") + (this.players.length < MAX ? `<div class="mpRow empty"><span>${MAX - this.players.length} hueco${MAX - this.players.length > 1 ? "s" : ""} para la IA de Halc\xF3n</span></div>` : "");
      }
      this.onChange(this);
    }
  };

  // js/net/codec.js
  var KIND = 2;
  var ENT = 28;
  var HEAD2 = 7;
  var PKT = 1100;
  var PER = Math.floor((PKT - HEAD2 - 1) / ENT);
  var i16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v)));
  var wrapA = (a) => {
    a = (a + Math.PI) % (Math.PI * 2);
    if (a < 0) a += Math.PI * 2;
    return a - Math.PI;
  };
  var unit = (v) => Math.max(-1, Math.min(1, v));
  function putEnt(v, o, s) {
    v.setUint16(o, s.id);
    v.setInt32(o + 2, Math.round(s.x * 1e3));
    v.setInt32(o + 6, Math.round(s.y * 1e3));
    v.setInt16(o + 10, i16(wrapA(s.aim) * 1e4));
    v.setInt16(o + 12, i16(s.vx * 100));
    v.setInt16(o + 14, i16(s.vy * 100));
    v.setUint16(o + 16, s.f);
    v.setUint8(o + 18, s.act);
    v.setUint8(o + 19, Math.round(s.at * 255));
    v.setUint8(o + 20, s.ap);
    v.setInt8(o + 21, Math.round(unit(s.lean) * 100));
    v.setUint8(o + 22, s.rl < 0 ? 255 : Math.min(254, Math.round(s.rl * 254)));
    v.setUint8(o + 23, s.gc);
    v.setUint8(o + 24, s.mt);
    v.setInt8(o + 25, Math.sign(s.lt));
    v.setUint16(o + 26, s.tg || 0);
  }
  function getEnt(v, o) {
    const rl = v.getUint8(o + 22);
    return {
      id: v.getUint16(o),
      x: v.getInt32(o + 2) / 1e3,
      y: v.getInt32(o + 6) / 1e3,
      aim: v.getInt16(o + 10) / 1e4,
      vx: v.getInt16(o + 12) / 100,
      vy: v.getInt16(o + 14) / 100,
      f: v.getUint16(o + 16),
      act: v.getUint8(o + 18),
      at: v.getUint8(o + 19) / 255,
      ap: v.getUint8(o + 20),
      lean: v.getInt8(o + 21) / 100,
      rl: rl === 255 ? -1 : rl / 254,
      gc: v.getUint8(o + 23),
      mt: v.getUint8(o + 24),
      lt: v.getInt8(o + 25),
      tg: v.getUint16(o + 26)
    };
  }
  function encode(time, ents, emps) {
    const out = [];
    let e = 0, m = 0;
    do {
      const n = Math.min(PER, ents.length - e), k = Math.min(255, emps.length - m, Math.floor((PKT - HEAD2 - 1 - n * ENT) / 3)), b = new ArrayBuffer(HEAD2 + n * ENT + 1 + k * 3), v = new DataView(b);
      v.setUint8(0, KIND);
      v.setFloat32(1, time);
      v.setUint16(5, n);
      let o = HEAD2;
      for (let i = 0; i < n; i++) {
        putEnt(v, o, ents[e++]);
        o += ENT;
      }
      v.setUint8(o++, k);
      for (let i = 0; i < k; i++) {
        const [id, a] = emps[m++];
        v.setUint8(o, id);
        v.setInt16(o + 1, i16(wrapA(a) * 1e4));
        o += 3;
      }
      out.push(b);
    } while (e < ents.length || m < emps.length);
    return out;
  }
  function decode(b) {
    const v = new DataView(b);
    if (b.byteLength < HEAD2 + 1 || v.getUint8(0) !== KIND) return null;
    const t = v.getFloat32(1), n = v.getUint16(5), ents = [];
    let o = HEAD2;
    if (HEAD2 + n * ENT + 1 > b.byteLength) return null;
    for (let k = 0; k < n; k++) {
      ents.push(getEnt(v, o));
      o += ENT;
    }
    const emps = [], m = v.getUint8(o++);
    for (let k = 0; k < m && o + 3 <= b.byteLength; k++) {
      emps.push([v.getUint8(o), v.getInt16(o + 1) / 1e4]);
      o += 3;
    }
    return { t, ents, emps };
  }

  // js/net/state.js
  var h32 = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  var mix = (n) => {
    n = Math.imul(n ^ n >>> 15, 2246822507);
    return (n ^ n >>> 13) >>> 0;
  };
  var sum = (it, f) => {
    let h = 0;
    for (const q of it) h = h + mix(f(q)) >>> 0;
    return h;
  };
  var doorKey = (d) => d.open ? "a" : d.locked ? "l" + (d.lockHP ?? "") : "c";
  var gone = (N) => {
    const L = [];
    for (const a of N.byId.values()) if (a.gone) L.push(a.id);
    return L;
  };
  function digest(g, N) {
    return {
      d: h32(g.doors.list.map(doorKey).join()),
      g: sum(g.brokenGlass, (c) => c),
      p: sum(g.brokenProps, (k) => k),
      a: sum(N.byId.values(), (a) => a.gone ? a.id + 7e5 : a.alive ? 0 : a.id),
      b: sum(g.loot.list.filter((b) => !b.tmp), (b) => h32(b.id + ":" + b.rev))
    };
  }
  var sameDigest = (p, q) => p.d === q.d && p.g === q.g && p.p === q.p && p.a === q.a && p.b === q.b;
  function fullState(g, N, L) {
    return {
      t: "state",
      doors: g.doors.list.map((d) => [d.open ? 1 : 0, d.locked ? 1 : 0, d.lockHP ?? -1, d.swing]),
      glass: [...g.brokenGlass],
      props: g.brokenProps.slice(),
      gone: gone(N),
      dead: g.actors.filter((a) => !a.alive).map((a) => [a.id, +(a.fall ? a.fall.ang : a.aim).toFixed(2), a.health.cause || "", +a.x.toFixed(2), +a.y.toFixed(2)]),
      boxes: g.loot.list.map((b) => N.packBox(b, L))
    };
  }
  function applyState(g, N, m) {
    m.doors.forEach(([open, locked, hp, sw], i) => {
      const d = g.doors.list[i];
      if (!d) return;
      if (d.open !== !!open) g.doors.setState(d, !!open, sw, false, null, true);
      d.locked = !!locked;
      if (hp >= 0) d.lockHP = hp;
      else delete d.lockHP;
    });
    for (const c of m.glass) if (!g.brokenGlass.has(c)) {
      g.breakGlassCell(c, true, true);
      g.brokenGlass.add(c);
    }
    for (const k of m.props) g.breakProp(k, true);
    for (const id of m.gone) {
      const a = N.byId.get(id);
      if (a && !a.gone && a !== g.player.a) N.removeActor(a);
    }
    for (const [id, ang, cause, x, y] of m.dead) {
      const a = N.byId.get(id);
      if (!a || !a.alive || a === g.player.a) continue;
      a.x = a.px = x;
      a.y = a.py = y;
      a.health.cause = cause;
      a._netDie = true;
      a.die(ang, null);
    }
    const ids = new Set(m.boxes.map((b) => b.id));
    for (const b of g.loot.list) if (!b.tmp && !ids.has(b.id)) g.loot.remove(b);
    for (const b of m.boxes) g.loot.receive(b);
  }
  var PART = 12e3;
  var nPart = 0;
  function sendBig(L, m) {
    const s = JSON.stringify(m).replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
    if (s.length <= PART) {
      L.send(m);
      return 1;
    }
    const id = ++nPart, n = Math.ceil(s.length / PART);
    for (let i = 0; i < n; i++) L.send({ t: "part", id, i, n, s: s.slice(i * PART, (i + 1) * PART) });
    return n;
  }
  function joinPart(store2, m) {
    let P = store2.get(m.id);
    if (!P) store2.set(m.id, P = []);
    P[m.i] = m.s;
    if (P.filter((x) => x !== void 0).length < m.n) return null;
    store2.delete(m.id);
    return JSON.parse(P.join(""));
  }

  // js/net/net.js
  var ACTS = ["", "bandage", "aid", "door", "glswap", "switch", "smoke", "chat", "radio", "throw", "drag", "kick", "clear", "barrel", "treat"];
  var PARTS2 = ["thorax", "head", "stomach", "armL", "armR", "legL", "legR"];
  var WKEYS = Object.keys(WEAPONS).sort();
  var DELAY = 0.075;
  var now = () => performance.now() / 1e3;
  var F = { alive: 1, crouch: 2, ads: 4, sprint: 8, downed: 16, gl: 32, light: 64, torch: 128, low: 256, blind: 512, empty: 1024, supply: 2048 };
  var NEAR = 130;
  var FAR_N = 8;
  var REACH2 = 4;
  var lerpA = (a, b, t) => {
    let d = wrapA(b - a);
    return a + d * t;
  };
  var FOLEY_RELAY = /_(out|in|bolt)$|^(switch|selector|dryfire|lastround|bandage|flashlight)$/;
  function stateOf(a) {
    const gun = a.guns[a.gi] || a.gun, f = (a.alive ? F.alive : 0) | (a.crouch ? F.crouch : 0) | (a.ads ? F.ads : 0) | (a.sprint ? F.sprint : 0) | (a.downed ? F.downed : 0) | (a.glMode ? F.gl : 0) | (a.flashlight ? F.light : 0) | (a._torchOn ? F.torch : 0) | (a.low ? F.low : 0) | (a.blind ? F.blind : 0) | (a.gun.empty ? F.empty : 0) | (a.act && a.act.supply ? F.supply : 0);
    const A = a.act, ai = A ? Math.max(0, ACTS.indexOf(A.type)) : 0;
    return {
      id: a.id,
      x: a.x,
      y: a.y,
      aim: a.aim,
      vx: a.vx,
      vy: a.vy,
      f,
      act: ai,
      at: A ? clamp(A.t, 0, 1) : 0,
      ap: A && A.part ? Math.max(0, PARTS2.indexOf(A.part)) : 0,
      lean: a.lean || 0,
      lt: a.leanT || 0,
      rl: a.gun.reload < 0 ? -1 : a.gun.reload,
      gc: Math.max(0, WKEYS.indexOf(gun.id)),
      mt: a.mount ? a.g.emplacements.indexOf(a.mount) + 1 : 0,
      tg: A && A.type === "aid" && A.target ? A.target.id : 0
    };
  }
  function packHealth(a) {
    const H = a.health;
    return { p: H.p, max: H.max, blood: Math.round(H.blood), bl: H.bleeds.map((b) => [b.part, +b.rate.toFixed(2), b.heavy ? 1 : 0, b.n || 1]), fr: [...H.frac], tq: [...H.tq], pl: Math.round(H.plate), hm: H.helmet, pk: Math.round(H.painkT), pn: +H.pain.toFixed(2), dn: a.downed ? 1 : 0 };
  }
  function unpackHealth(a, h) {
    const H = a.health;
    Object.assign(H.p, h.p);
    Object.assign(H.max, h.max);
    H.blood = h.blood;
    H.bleeds = h.bl.map(([part2, rate, hv, n]) => ({ part: part2, rate, heavy: !!hv, n, age: 0 }));
    H.frac = new Set(h.fr);
    H.tq = new Set(h.tq);
    H.plate = h.pl;
    H.helmet = h.hm;
    H.painkT = h.pk;
    H.pain = h.pn;
    H.dead = false;
    if (a.remote) a.downed = !!h.dn;
  }
  var ammoStr = (a) => {
    const g = a.gun;
    return a.alive ? g.mag + g.chamber + "/" + g.mags.length : "\u2014";
  };
  var NetGame = class {
    // T: Transport ya conectado · roster: [{ name, role }] (índice 0 = anfitrión) · me: mi índice · hooks: funciones de main.js
    constructor(game2, T3, roster, me, hooks) {
      this.g = game2;
      this.T = T3;
      this.roster = roster;
      this.me = me;
      this.isHost = me === 0;
      this.h = hooks;
      this.byId = /* @__PURE__ */ new Map();
      this.off = {};
      this.sendT = 0;
      this.teamT = 0;
      this.hpT = 0;
      this.xseq = 0;
      this.cseq = 0;
      this.xmap = /* @__PURE__ */ new Map();
      this.loaded = /* @__PURE__ */ new Set();
      this.started = false;
      this.stats = { rx: 0, tx: 0 };
      this.snapN = 0;
      this.digT = 1;
      this.mis = 0;
      this.acks = {};
      this.no = {};
      this.parts = {};
      this.hold = null;
      this.syncs = 0;
      uidSpace(me);
      T3.started = true;
      T3.on.msg = (L, m) => {
        try {
          this.onMsg(L, m);
        } catch (e) {
          console.error("red: mensaje", m && m.t, e);
        }
      };
      T3.on.bin = (L, b) => {
        try {
          this.onBin(L, b);
        } catch (e) {
          console.error("red: instant\xE1nea", e);
        }
      };
      T3.on.drop = (L, why) => this.onDrop(L, why);
    }
    get name() {
      return this.roster[this.me].name;
    }
    link(idx) {
      return this.T.list().find((L) => L.idx === idx);
    }
    // ---------------------------------------------------------------- envío
    toHost(m) {
      const L = this.T.list()[0];
      if (L) L.send(m);
    }
    send(m) {
      if (this.isHost) this.T.broadcast(m);
      else this.toHost(m);
    }
    relay(m, from) {
      if (this.isHost) this.T.broadcast(m, from);
    }
    ownerLink(a) {
      return this.isHost && a.owner > 0 ? this.link(a.owner) : null;
    }
    // ---------------------------------------------------------------- arranque
    // se llama al terminar de construir el mundo y los personajes (mismo orden e ids en todas las máquinas)
    attach() {
      const g = this.g;
      for (const a of g.actors) this.byId.set(a.id, a);
      g.ballistics.vis = !this.isHost;
      const A = g.audio, speak = A.speak.bind(A), foley2 = A.foley.bind(A), play = A.play.bind(A);
      this.raw = { speak, foley: foley2, play };
      A.speak = (lang, sit, x, y, spk = 0, o = {}) => {
        const d = speak(lang, sit, x, y, spk, o);
        if (!this.mute) this.send({ t: "say", lang, sit, x: +x.toFixed(1), y: +y.toFixed(1), spk, o: { headset: o.headset, gain: o.gain } });
        return d;
      };
      A.foley = (k, x, y, gn = 1) => {
        foley2(k, x, y, gn);
        if (!this.mute && FOLEY_RELAY.test(k)) this.send({ t: "foley", k, x: +x.toFixed(1), y: +y.toFixed(1), gn });
      };
      A.play = (k, x, y, o = {}) => {
        const r = play(k, x, y, o);
        if (!this.mute && k === "gren_pin") this.send({ t: "foley", k, x: +x.toFixed(1), y: +y.toFixed(1), gn: 0.9 });
        return r;
      };
      g.events.on("death", (a, killer, ang) => {
        if (a._netDie || a.remote) return;
        this.send({ t: "death", id: a.id, ang: +(ang ?? a.aim).toFixed(3), k: killer ? killer.id : 0, c: a.health.cause, lh: a.lastHit ? [a.lastHit.part, Math.round(a.lastHit.E), +a.lastHit.dx.toFixed(2), +a.lastHit.dy.toFixed(2), a.lastHit.pen ? 1 : 0] : null });
      });
      if (this.isHost) g.events.on("hit", (a, shooter, res, dx, dy) => {
        if (!res || !dx && !dy) return;
        const m = { t: "hfx", id: a.id, part: res.part, prot: res.prot, dx: +dx.toFixed(2), dy: +dy.toFixed(2), s: shooter ? shooter.id : 0 };
        const ol = a.owner > 0 ? this.link(a.owner) : null;
        this.T.broadcast(m, ol);
      });
    }
    // ---------------------------------------------------------------- por paso de simulación
    update(dt) {
      const g = this.g;
      this.updatePuppets(dt);
      this.sendT -= dt;
      this.teamT -= dt;
      this.hpT -= dt;
      if (this.isHost) {
        if (this.sendT <= 0) {
          this.sendT = 0.05;
          this.snapshot();
        }
        if (this.teamT <= 0) {
          this.teamT = 0.5;
          this.sendTeam();
        }
        this.digT -= dt;
        if (this.digT <= 0) {
          this.digT = 1;
          this.T.broadcast({ t: "dig", h: digest(g, this) });
        }
        if (this.hpT <= 0) {
          this.hpT = 0.5;
          for (const a of [g.player.a, ...g.squad.map((m) => m.a)]) if (a.alive) this.T.broadcast({ t: "hp", id: a.id, h: packHealth(a), am: ammoStr(a), w: ammoState(a) });
        }
      } else {
        const me = g.player.a;
        if (this.sendT <= 0) {
          this.sendT = this.T.list()[0]?.relay ? 0.05 : 1 / 30;
          const emps = me.mount ? [[g.emplacements.indexOf(me.mount), me.mount.aim]] : [];
          const L = this.T.list()[0];
          if (L) for (const b of encode(g.time, me.alive ? [stateOf(me)] : [], emps)) L.sendBin(b);
        }
        if (this.hpT <= 0) {
          this.hpT = 0.5;
          if (me.alive) this.toHost({ t: "hp", id: me.id, h: packHealth(me), am: ammoStr(me), w: ammoState(me) });
        }
      }
    }
    // cada invitado recibe a todos los suyos, a quien tiene cerca, y al resto con menos frecuencia
    snapshot() {
      const g = this.g, all = g.actors.filter((a) => a.alive && !a.gone), st = /* @__PURE__ */ new Map(), far = this.snapN++ % FAR_N === 0, emps = g.emplacements.map((M, i) => [i, M.aim]);
      const state = (a) => {
        let s = st.get(a);
        if (!s) st.set(a, s = a.remote ? a.netLast || stateOf(a) : stateOf(a));
        return s;
      };
      for (const G2 of this.T.binGroups()) {
        const me = G2.links.map((L) => g.humans.find((h) => h.owner === L.idx)), full = far || me.some((a) => !a || !a.alive);
        const own = me.length === 1 ? me[0] : null, ents = [];
        for (const a of all) if (a !== own && (full || a.team === 0 || me.some((m) => Math.abs(m.x - a.x) < NEAR && Math.abs(m.y - a.y) < NEAR))) ents.push(state(a));
        for (const b of encode(g.time, ents, emps)) {
          G2.send(b);
          this.stats.tx += b.byteLength;
        }
      }
    }
    sendTeam() {
      const g = this.g, M = g.mark;
      const mates = g.squad.map((m) => ({ id: m.a.id, st: m.status || "", roe: m.roe, o: [m.order.type, m.order.x === void 0 ? null : +m.order.x.toFixed(1), m.order.y === void 0 ? null : +m.order.y.toFixed(1)], v: m.visible ? 1 : 0, tg: m.tgt && m.tgt.alive ? m.tgt.id : 0, am: ammoStr(m.a) }));
      this.T.broadcast({ t: "team", mates, mark: M ? { id: M.actor ? M.actor.id : 0, x: +M.x.toFixed(1), y: +M.y.toFixed(1), age: +(g.time - M.seen).toFixed(1) } : null });
    }
    // ---------------------------------------------------------------- recepción
    onBin(L, b) {
      const S2 = decode(b);
      if (!S2) return;
      this.stats.rx += b.byteLength;
      const tl = now(), o = S2.t - tl, src = this.isHost ? L.idx : 0;
      const prev = this.off[src];
      this.off[src] = prev === void 0 || o > prev ? o : prev + (o - prev) * 0.02;
      for (const s of S2.ents) {
        const a = this.byId.get(s.id);
        if (!a || !a.remote || a.gone) continue;
        if (this.isHost && a.owner !== L.idx) continue;
        if (!(Number.isFinite(s.x) && Number.isFinite(s.y))) continue;
        this.ingest(a, S2.t, s);
      }
      const g = this.g;
      for (const [i, ang] of S2.emps) {
        const M = g.emplacements[i];
        if (!M || M.user === g.player.a) continue;
        if (this.isHost && !(M.user && M.user.owner === L.idx)) continue;
        M.aim = ang;
      }
    }
    ingest(a, t, s) {
      const B = a.nb || (a.nb = []);
      if (B.length && t <= B[B.length - 1].t) return;
      s.t = t;
      B.push(s);
      if (B.length > 12) B.shift();
      a.netLast = s;
    }
    updatePuppets(dt) {
      const g = this.g, tl = now();
      for (const a of g.actors) {
        if (!a.remote || a.gone) continue;
        if (a.gun.recoil > 0) a.gun.recoil = Math.max(0, a.gun.recoil - dt * 9);
        if (a.act && a.act.net) a.act.cyc = (a.act.cyc || 0) + dt;
        const B = a.nb;
        if (!B || !B.length || !a.alive) continue;
        const off = this.off[this.isHost ? a.owner : 0];
        if (off === void 0) continue;
        const rt2 = tl + off - DELAY;
        let s0 = B[0], s1 = B[0], k = 0;
        if (rt2 >= B[B.length - 1].t) {
          s0 = s1 = B[B.length - 1];
        } else if (rt2 > B[0].t) {
          for (let i = 0; i + 1 < B.length; i++) if (B[i].t <= rt2 && B[i + 1].t >= rt2) {
            s0 = B[i];
            s1 = B[i + 1];
            k = (rt2 - s0.t) / Math.max(1e-4, s1.t - s0.t);
            break;
          }
        }
        let x, y;
        if (s0 === s1) {
          const ex = clamp(rt2 - s1.t, 0, 0.25);
          x = s1.x + s1.vx * ex;
          y = s1.y + s1.vy * ex;
        } else {
          x = lerp(s0.x, s1.x, k);
          y = lerp(s0.y, s1.y, k);
        }
        a.px = a.x;
        a.py = a.y;
        a.x = x;
        a.y = y;
        a.aim = s0 === s1 ? s1.aim : lerpA(s0.aim, s1.aim, k);
        a.vx = lerp(s0.vx, s1.vx, k);
        a.vy = lerp(s0.vy, s1.vy, k);
        a.speed = Math.hypot(a.vx, a.vy);
        this.applyDiscrete(a, s1);
        a.updateLean(dt);
        if (a.speed > 0.3 && !a.mount) {
          a.stepD += a.speed * dt;
          const stride = a.crouch ? 0.55 : a.sprint ? 0.95 : 0.72;
          if (a.stepD > stride) {
            a.stepD = 0;
            a.onStep();
          }
        }
      }
    }
    applyDiscrete(a, s) {
      const g = this.g, f = s.f;
      a.crouch = !!(f & F.crouch);
      a.ads = !!(f & F.ads);
      a.sprint = !!(f & F.sprint);
      a.downed = !!(f & F.downed);
      a.glMode = !!(f & F.gl);
      a.flashlight = !!(f & F.light);
      a._torchOn = !!(f & F.torch);
      a.low = !!(f & F.low);
      a.blind = !!(f & F.blind);
      a.leanT = s.lt;
      const type = ACTS[s.act] || "";
      if (!type) a.act = null;
      else if (!a.act || a.act.type !== type) a.act = { type, t: s.at, part: PARTS2[s.ap], net: true, cyc: 0 };
      else {
        a.act.t = s.at;
        a.act.part = PARTS2[s.ap];
      }
      if (a.act) {
        a.act.target = s.tg ? this.byId.get(s.tg) || null : null;
        a.act.supply = !!(f & F.supply);
      }
      const id = WKEYS[s.gc];
      if (id && a.guns[a.gi] && a.guns[a.gi].id !== id && !a.mount) {
        const gun2 = makeGun(id, 1);
        a.guns = [gun2];
        a.gi = 0;
      }
      const gun = a.gun;
      gun.reload = s.rl;
      gun.empty = !!(f & F.empty);
      const M = s.mt ? g.emplacements[s.mt - 1] : null;
      if (M !== (a.mount || null)) {
        if (a.mount) a.mount.dismount();
        if (M) {
          if (M.user && M.user !== a) M.dismount();
          M.mount(a);
        }
      }
    }
    onDrop(L, why) {
      const g = this.g;
      if (!this.isHost) {
        this.h.lost("Se ha perdido la conexi\xF3n con el anfitri\xF3n (" + why + ").");
        return;
      }
      if (!g.humans) {
        this.h.loadedChanged();
        return;
      }
      const a = g.humans.find((h) => h.owner === L.idx);
      if (!a) {
        this.h.loadedChanged();
        return;
      }
      this.removeActor(a);
      this.T.broadcast({ t: "gone", id: a.id });
      g.hud?.toast(`${this.roster[L.idx].name} se ha desconectado`);
      this.h.checkEnd();
    }
    removeActor(a) {
      const g = this.g;
      a.gone = true;
      if (a.mount) a.mount.dismount();
      g.events.emit("leave", a);
      const i = g.actors.indexOf(a);
      if (i >= 0) g.actors.splice(i, 1);
      if (g.mates) {
        const k = g.mates.findIndex((m) => m.a === a);
        if (k >= 0) g.mates.splice(k, 1);
      }
    }
    // ¿puede ese invitado hacer algo ahí? Su personaje, vivo y al alcance
    reach(id, from, x, y, r = REACH2) {
      const a = this.byId.get(id);
      return a && a.owner === from && a.human && a.alive && Math.hypot(a.x - x, a.y - y) <= r ? a : null;
    }
    packBox(b, L) {
      return { t: "box", id: b.id, k: b.kind, ti: b.title, x: +b.x.toFixed(2), y: +b.y.toFixed(2), w: b.grid.w, h: b.grid.h, rev: b.rev, ack: (this.acks[L.idx] || {})[b.id] || 0, items: b.grid.items.map(packItem) };
    }
    sendBox(b) {
      if (!this.isHost || b.tmp) return;
      if (this.hold) {
        this.hold.add(b);
        return;
      }
      for (const L of this.T.list()) sendBig(L, this.packBox(b, L));
    }
    // munición que pasa a alguien de otra máquina: desde el anfitrión llega directa; un invitado la manda y él la valida
    sendSupply(giver, recv, items) {
      const m = { by: giver.id, to: recv.id, items: items.map(packItem) };
      if (this.isHost) this.link(recv.owner)?.send(Object.assign({ t: "give" }, m));
      else this.toHost(Object.assign({ t: "supply" }, m));
    }
    onSupply(L, m, from) {
      const g = this.g, to = this.byId.get(m.to), giver = to && this.reach(m.by, from, to.x, to.y), ok = giver && to !== giver && to.alive && !to.gone && giver.role === "ammo", back = (items) => {
        if (items.length) L.send({ t: "give", by: m.to, to: m.by, back: 1, items });
      };
      if (!ok) {
        back(m.items);
        return;
      }
      const good = [], bad = [];
      for (const o of m.items) {
        const it = unpackItem(o);
        if (it && suits(it, to)) good.push(it);
        else bad.push(o);
      }
      if (to.remote) {
        const T3 = this.link(to.owner);
        if (T3) T3.send({ t: "give", by: m.by, to: m.to, items: good.map(packItem) });
        else bad.push(...good.map(packItem));
        back(bad);
        return;
      }
      const left = receiveItems(to, good), n = good.length - left.length;
      back(bad.concat(left.map(packItem)));
      if (n && to === g.player.a) g.hud?.toast(`${this.nameOf(giver)} te ha pasado ${n} ${n > 1 ? "cargadores o cajas" : "cargador o caja"}`);
      else if (n) {
        const q = g.squad.find((p) => p.a === to);
        if (q) g.later(0.4, () => q.a.alive && q.callout("\xA1Gracias, munici\xF3n!"));
      }
    }
    onGive(m) {
      const g = this.g, a = g.player.a;
      if (m.to !== a.id || !a.inv) return;
      const items = m.items.map(unpackItem).filter(Boolean), left = receiveItems(a, items), n = items.length - left.length;
      if (a.alive) for (const it of left) g.loot.drop(a.x, a.y, it);
      g.hud?.invChanged?.();
      g.hud?.toast(m.back ? "No le cab\xEDa todo: lo que sobra vuelve contigo" : `${this.nameOf(this.byId.get(m.by))} te ha pasado ${n} ${n > 1 ? "cargadores o cajas" : "cargador o caja"}${left.length ? " \xB7 el resto, al suelo" : ""}`);
    }
    // resumen del anfitrión distinto del nuestro dos veces seguidas (una sola puede ser un aviso en camino): estado entero
    onDigest(h) {
      if (sameDigest(h, digest(this.g, this))) {
        this.mis = 0;
        return;
      }
      if (++this.mis >= 2) {
        this.mis = -1;
        this.toHost({ t: "sync" });
      }
    }
    onMsg(L, m) {
      const g = this.g, H = this.isHost, from = H ? L.idx : 0, A = this.raw;
      const actor = (id) => this.byId.get(id);
      switch (m.t) {
        case "loaded":
          if (H) {
            this.loaded.add(from);
            this.h.loadedChanged();
          }
          return;
        case "go":
          if (!H) this.h.go();
          return;
        case "fire": {
          const a = actor(m.o);
          if (!a || H && a.owner !== from) return;
          this.remoteFire(a, m);
          this.relay(m, L);
          return;
        }
        case "xreq":
          if (H) this.hostProjectile(m, from);
          return;
        case "xadd":
          if (!H) this.clientProjectile(m);
          return;
        case "boom":
          if (!H) {
            this.g.explosives.remoteBoom(m, this.xmap.get(m.nid));
            this.xmap.delete(m.nid);
          }
          return;
        case "dud":
          if (!H) {
            const o = this.xmap.get(m.nid);
            if (o) g.explosives.remove(o);
            this.xmap.delete(m.nid);
            A.foley("weapondrop", m.x, m.y, 0.6);
          }
          return;
        case "part": {
          const src = H ? L.idx : 0, st = this.parts[src] || (this.parts[src] = /* @__PURE__ */ new Map()), w = joinPart(st, m);
          if (w) this.onMsg(L, w);
          return;
        }
        case "door": {
          const d = g.doors.list[m.i];
          if (!d) return;
          if (H && (!this.reach(m.by, from, d.cx, d.cy, REACH2 + d.w) || m.open && d.locked)) {
            L.send({ t: "door", i: m.i, open: d.open, sw: d.swing, kick: false, by: 0, locked: d.locked });
            return;
          }
          g.doors.setState(d, m.open, m.sw, m.kick, H ? actor(m.by) : null);
          if (m.locked !== void 0) d.locked = m.locked;
          this.relay(m, L);
          return;
        }
        case "kick": {
          if (!H) return;
          const d = g.doors.list[m.i], by = d && this.reach(m.by, from, d.cx, d.cy, REACH2 + d.w);
          if (!by || d.open) return;
          g.doors.toggle(d, by, !!m.k);
          return;
        }
        case "lock": {
          if (H) return;
          const d = g.doors.list[m.i];
          if (!d) return;
          d.lockHP = m.hp;
          if (m.by === g.player.a.id) g.hud?.toast("La puerta aguanta");
          else A.foley("kick", d.cx, d.cy, 1);
          return;
        }
        case "glass":
          if (!H) g.breakGlassCell(m.ci, true);
          return;
        case "prop":
          if (!H) g.breakProp(m.k);
          return;
        case "box":
          if (!H) g.loot.receive(m);
          return;
        case "loot": {
          if (!H) return;
          const by = actor(m.by);
          if (!by || by.owner !== from) return;
          (this.acks[from] || (this.acks[from] = {}))[m.box] = m.seq;
          const r = g.loot.apply(by, m, this.no[from] || (this.no[from] = /* @__PURE__ */ new Set()));
          if (r.no.length || r.back.length) L.send({ t: "lootno", box: m.box, no: r.no, back: r.back });
          return;
        }
        case "lootno":
          if (!H) g.loot.denied(m);
          return;
        case "drop": {
          if (!H) return;
          const by = actor(m.by), it = unpackItem(m.it);
          if (!by || by.owner !== from || !it) return;
          const no = this.no[from];
          if (no && no.has(it.uid)) return;
          const ok = Math.hypot(by.x - m.x, by.y - m.y) <= REACH2;
          this.hold = /* @__PURE__ */ new Set();
          const b = g.loot.drop(ok ? m.x : by.x, ok ? m.y : by.y, it), Q = this.hold;
          this.hold = null;
          L.send({ t: "bound", tid: m.tid, id: b.id });
          for (const q of Q) this.sendBox(q);
          return;
        }
        case "bound":
          if (!H) g.loot.bind(m.tid, m.id);
          return;
        case "supply":
          if (H) this.onSupply(L, m, from);
          return;
        case "give":
          if (!H) this.onGive(m);
          return;
        case "dig":
          if (!H) this.onDigest(m.h);
          return;
        case "sync":
          if (H && g.time - (L.syncT ?? -9) > 2) {
            L.syncT = g.time;
            sendBig(L, fullState(g, this, L));
          }
          return;
        case "state":
          if (!H) {
            this.syncs++;
            applyState(g, this, m);
          }
          return;
        case "hfx":
          if (!H) this.hitFx(m);
          return;
        case "hurt":
          if (!H) {
            const me = g.player.a;
            if (!me.alive) return;
            me.takeHit(m.part, m.dmg, m.E, m.dx, m.dy, actor(m.s), { pen: !!m.pen, prot: m.prot });
          }
          return;
        case "blast":
          if (!H) {
            const me = g.player.a;
            if (me.alive) me.blast(m.k, m.x, m.y, actor(m.o));
          }
          return;
        case "death": {
          const a = actor(m.id);
          if (!a || !a.alive) return;
          if (H && a.owner !== from) return;
          if (m.lh) a.lastHit = { part: m.lh[0], E: m.lh[1], dx: m.lh[2], dy: m.lh[3], pen: !!m.lh[4] };
          a.health.cause = m.c || a.health.cause;
          a._netDie = true;
          a.die(m.ang, actor(m.k));
          this.relay(m, L);
          return;
        }
        case "say": {
          this.mute = true;
          try {
            const d = A.speak(m.lang, m.sit, m.x, m.y, m.spk, m.o || {});
            if (m.name) {
              if (!d) g.audio?.radio(m.x, m.y);
              g.hud?.squadMsg(m.name, m.text);
            }
          } finally {
            this.mute = false;
          }
          this.relay(m, L);
          return;
        }
        case "foley": {
          if (m.k === "gren_pin") A.play("gren_pin", m.x, m.y, { gain: 0.7, wet: 0.2 });
          else A.foley(m.k, m.x, m.y, m.gn);
          this.relay(m, L);
          return;
        }
        case "hp": {
          const a = actor(m.id);
          if (!a || !a.remote) return;
          if (H && a.owner !== from) return;
          unpackHealth(a, m.h);
          a.netAm = m.am;
          a.netAmmo = m.w || null;
          this.relay(m, L);
          return;
        }
        case "treat": {
          const a = actor(m.id);
          if (!a) return;
          if (H && a.owner > 0 && a.owner !== from) {
            this.link(a.owner)?.send(m);
            return;
          }
          if (a.remote) return;
          const msg = applyTreat(a, m.med, m.part), who = this.nameOf(actor(m.by));
          if (a === g.player.a && msg) g.hud?.toast(`${who}: ${msg}`);
          return;
        }
        case "mark":
          if (H) {
            const by = actor(m.by);
            if (by) {
              if (g.time < (by.markCD || 0)) return;
              by.markCD = g.time + 0.8;
            }
            const a = m.id ? actor(m.id) : null;
            g.mark = { actor: a && a.alive ? a : null, x: m.x, y: m.y, t: g.time, seen: g.time };
            this.h.markAck(actor(m.by), !!a);
          }
          return;
        case "order":
          if (H) {
            const by = actor(m.by);
            if (by && by.alive) this.h.order(m.type, m.x, m.y, by);
          }
          return;
        case "team":
          if (!H) this.applyTeam(m);
          return;
        case "gone":
          if (!H) {
            const a = actor(m.id);
            if (a && !a.gone) {
              this.removeActor(a);
              g.hud?.toast(`${this.nameOf(a)} se ha desconectado`);
            }
          }
          return;
        case "end":
          if (!H) this.h.end(m.win, m.why);
          return;
      }
    }
    // ---------------------------------------------------------------- disparos
    localFire(a, d) {
      this.send(Object.assign({ t: "fire", o: a.id }, d));
    }
    remoteFire(a, m) {
      const g = this.g, base = m.w === "frag" ? FRAG_W : WEAPONS[m.w];
      if (!base) return;
      const wb = ammoW(base, m.am);
      for (const p of m.p) g.ballistics.fire(a, wb, m.ox, m.oy, m.z, p[0], p[1], p[2]);
      g.fx.muzzle(m.mx, m.my, m.a, m.mf);
      if (m.mf2) g.fx.muzzle(m.mx, m.my, m.a, m.mf2);
      if (m.mt >= 0 && g.emplacements[m.mt]) g.emplacements[m.mt].recoil = 1;
      g.fx.casing(m.ox, m.oy, m.a, m.st, (x, y, final) => g.audio?.casing(x, y, g.world.groundAt(x, y), final));
      g.audio?.gunshot(m.snd, m.mx, m.my, m.z, false);
      if (this.isHost) g.noise(m.mx, m.my, base.loud, "shot", a);
      a.lastShot = g.time;
      a.litT = 0.15;
      a.gun.recoil = 1;
    }
    hitFx(m) {
      const g = this.g, a = this.byId.get(m.id);
      if (!a || !a.alive) return;
      if (m.prot === "plate") {
        g.audio?.impact("plate", a.x, a.y, 1.2, false);
        g.fx.impact(a.x - m.dx * 0.2, a.y - m.dy * 0.2, 1.2, "metal", 8947848, -m.dx, -m.dy, false);
      } else if (m.prot === "helmet") {
        g.audio?.impact("helmet", a.x, a.y, 1.7, false);
        g.fx.impact(a.x - m.dx * 0.15, a.y - m.dy * 0.15, 1.7, "metal", 8947848, -m.dx, -m.dy, true);
      } else {
        g.fx.blood(a.x, a.y, m.dx, m.dy, m.part === "head" ? 1.3 : 1);
        g.audio?.impact("flesh", a.x, a.y, 1.2, false);
      }
      g.events.emit("flinch", a, Math.atan2(m.dy, m.dx));
      a.hitDirT = 1;
      a.lastHit = { part: m.part, E: 1e3, dx: m.dx, dy: m.dy, pen: !m.prot };
      if (m.s && m.s === g.player.a.id) g.stats.hits++;
    }
    // el anfitrión hiere a un jugador remoto: efectos aquí, y el daño se aplica en su máquina (su chaleco, su sangre)
    remoteHit(a, part2, dmg, E, dx, dy, shooter, res) {
      const L = this.link(a.owner);
      if (L) L.send({ t: "hurt", part: part2, dmg: +dmg.toFixed(2), E: Math.round(E), dx: +dx.toFixed(3), dy: +dy.toFixed(3), s: shooter ? shooter.id : 0, pen: res.pen ? 1 : 0, prot: res.prot });
    }
    remoteBlast(a, k, sx, sy, owner) {
      const L = this.link(a.owner);
      if (L) L.send({ t: "blast", k: +k.toFixed(3), x: +sx.toFixed(2), y: +sy.toFixed(2), o: owner ? owner.id : 0 });
    }
    sendTreat(target, med, part2, by) {
      const m = { t: "treat", id: target.id, med, part: part2, by: by ? by.id : 0 };
      if (this.isHost) this.link(target.owner)?.send(m);
      else this.toHost(m);
    }
    // ---------------------------------------------------------------- explosivos
    // invitado: su propia granada se ve al momento; el anfitrión crea la de verdad y le devuelve el número
    localProjectile(o) {
      o.vis = true;
      o.cid = ++this.cseq;
      this.xmap.set("c" + o.cid, o);
      this.toHost({ t: "xreq", cid: o.cid, k: o.kind, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, fuse: o.fuse, o: o.owner.id });
    }
    hostProjectile(m, from) {
      const g = this.g, owner = this.byId.get(m.o);
      if (!owner || owner.owner !== from) return;
      const o = g.explosives.add({ kind: m.k, x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz, fuse: m.fuse, owner, flown: 0 }, { cid: m.cid, by: from });
      g.explosives.launchFx(o, true);
    }
    announceProjectile(o, extra) {
      o.nid = ++this.xseq;
      this.T.broadcast(Object.assign({ t: "xadd", nid: o.nid, k: o.kind, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, fuse: o.fuse, o: o.owner ? o.owner.id : 0 }, extra || {}));
    }
    clientProjectile(m) {
      const g = this.g;
      if (m.by === this.me && m.cid && this.xmap.has("c" + m.cid)) {
        const o2 = this.xmap.get("c" + m.cid);
        this.xmap.delete("c" + m.cid);
        o2.nid = m.nid;
        this.xmap.set(m.nid, o2);
        return;
      }
      const o = g.explosives.add({ kind: m.k, x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz, fuse: m.fuse, owner: this.byId.get(m.o) || null, flown: 0, vis: true, nid: m.nid }, null, true);
      this.xmap.set(m.nid, o);
      g.explosives.launchFx(o, false);
    }
    // ---------------------------------------------------------------- equipo (invitados)
    applyTeam(m) {
      const g = this.g;
      for (const d of m.mates) {
        const s = g.squad.find((q) => q.a.id === d.id);
        if (!s) continue;
        s.status = d.st;
        s.roe = d.roe;
        s.order = { type: d.o[0], x: d.o[1] ?? void 0, y: d.o[2] ?? void 0 };
        s.visible = !!d.v;
        s.tgt = d.tg ? this.byId.get(d.tg) || null : null;
        s.am = d.am;
      }
      if (m.mark) {
        const a = m.mark.id ? this.byId.get(m.mark.id) : null;
        g.mark = { actor: a && a.alive ? a : null, x: m.mark.x, y: m.mark.y, t: g.time, seen: g.time - m.mark.age, net: true };
      } else if (g.mark && g.mark.net) g.mark = null;
    }
    nameOf(a) {
      if (!a) return "Un compa\xF1ero";
      if (a === this.g.player.a) return "T\xFA";
      if (a.human) return this.roster[a.owner]?.name || "Jugador";
      const s = this.g.squad.find((q) => q.a === a);
      return s ? s.name : "Un compa\xF1ero";
    }
    roleName(k) {
      return ROLES[this.roster[k].role]?.name || "";
    }
    destroy() {
      try {
        this.T.destroy();
      } catch (e) {
      }
    }
  };

  // js/main.js
  var PX5 = window.PIXI;
  var $6 = (id) => document.getElementById(id);
  var n3 = (v) => {
    const l = Math.hypot(...v);
    return v.map((x) => x / l);
  };
  var ENV = {
    dusk: { label: "17:40", sun: n3([-0.834, 0.291, 0.469]), sunC: [2.75, 2.15, 1.55], sky: [0.27, 0.36, 0.54], bounce: [0.42, 0.33, 0.24], cloud: 0.55, expo: 1, fog: 0.46, night: false },
    night: { label: "02:10", sun: n3([0.41, 0.49, 0.766]), sunC: [0.11, 0.14, 0.23], sky: [0.022, 0.03, 0.055], bounce: [0.012, 0.012, 0.014], cloud: 0.25, expo: 1.85, fog: 0.4, night: true }
  };
  var DT = 1 / 60;
  var GAME_KEYS = /* @__PURE__ */ new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyR", "KeyE", "KeyF", "KeyH", "KeyV", "KeyC", "KeyM", "KeyZ", "KeyX", "KeyG", "KeyQ", "KeyB", "KeyT", "KeyN", "KeyL", "Digit4", "Digit5", "Digit6", "Digit7", "Digit1", "Digit2", "Digit3", "KeyY", "KeyI", "KeyJ", "KeyK", "KeyU", "ShiftLeft", "ControlLeft", "ControlRight", "AltLeft", "AltRight", "Space", "Tab"]);
  var inp = { keys: /* @__PURE__ */ new Set(), press: /* @__PURE__ */ new Set(), mouseL: false, mouseR: false, sx: innerWidth / 2, sy: innerHeight / 2, wx: 0, wy: 0, held(k) {
    return this.keys.has(k);
  }, pressed(k) {
    return this.press.has(k);
  } };
  var uiOpen = () => game.invUI && game.invUI.open || game.medUI && game.medUI.open;
  function closeUI() {
    game.invUI?.open && game.invUI.hide();
    game.medUI?.open && game.medUI.hide();
    inp.locked = false;
    document.body.classList.toggle("playing", game.running && !game.paused);
  }
  addEventListener("keydown", (e) => {
    if (GAME_KEYS.has(e.code) && game.running) e.preventDefault();
    if (game.running && !game.ended && !game.paused && !e.repeat) {
      if (game.menuOpen) {
        if (e.code === "Escape") togglePause(false);
        return;
      }
      const pa = game.player?.a;
      if ((e.code === "Tab" || e.code === "KeyI") && pa?.alive) {
        e.preventDefault();
        if (game.invUI.open) closeUI();
        else {
          closeUI();
          game.invUI.show(game.loot.near(game.player.a));
          inp.locked = true;
          document.body.classList.remove("playing");
          inp.keys.clear();
          inp.mouseL = inp.mouseR = false;
        }
        return;
      }
      if (e.code === "KeyH" && pa?.alive) {
        if (game.medUI.open) closeUI();
        else {
          closeUI();
          game.medUI.show();
          inp.locked = true;
          document.body.classList.remove("playing");
          inp.keys.clear();
          inp.mouseL = inp.mouseR = false;
        }
        return;
      }
      if (e.code === "Escape" && uiOpen()) {
        closeUI();
        return;
      }
    }
    if (inp.locked) return;
    if (!e.repeat) inp.press.add(e.code);
    inp.keys.add(e.code);
    if (e.code === "Escape" && !e.repeat) togglePause();
    if (e.code === "KeyM" && game.running) {
      game.mapOpen = !game.mapOpen;
      game.hud.showMap(game.mapOpen);
    }
  });
  addEventListener("keyup", (e) => {
    inp.keys.delete(e.code);
    if ((e.code === "AltLeft" || e.code === "AltRight") && game.running) e.preventDefault();
  });
  addEventListener("keydown", (e) => {
    if (e.altKey && game.running && !game.ended) e.preventDefault();
  }, { capture: true });
  var BROWSER_COMBOS = /* @__PURE__ */ new Set(["KeyL", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "KeyW", "KeyS", "KeyR", "KeyT", "KeyN", "KeyQ", "KeyD", "KeyF", "KeyH", "KeyE", "KeyP", "KeyA", "KeyC", "KeyV", "KeyM", "Digit1", "Digit2", "Tab"]);
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && BROWSER_COMBOS.has(e.code) && game.running && !game.ended) e.preventDefault();
  }, { capture: true });
  addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.metaKey) e.preventDefault();
  }, { passive: false, capture: true });
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && /^(Equal|Minus|Digit0|NumpadAdd|NumpadSubtract|Numpad0)$/.test(e.code)) e.preventDefault();
  }, { capture: true });
  for (const t of ["gesturestart", "gesturechange"]) addEventListener(t, (e) => e.preventDefault(), { passive: false });
  addEventListener("beforeunload", (e) => {
    if (game.running && !game.ended && !game.leaving) {
      e.preventDefault();
      e.returnValue = "";
      return "";
    }
  });
  function leave() {
    game.leaving = true;
    location.reload();
  }
  async function enterLock() {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch (e) {
      console.warn("Pantalla completa no disponible:", e.message);
    }
    try {
      if (touchCapable() && screen.orientation && screen.orientation.lock) await screen.orientation.lock("landscape");
    } catch (e) {
    }
    try {
      if (document.fullscreenElement && navigator.keyboard && navigator.keyboard.lock) await navigator.keyboard.lock();
    } catch (e) {
      console.warn("Bloqueo de teclado no disponible:", e.message);
    }
  }
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) {
      try {
        navigator.keyboard?.unlock();
      } catch (e) {
      }
      if (game.running && !game.ended && !game.paused) togglePause(true);
    }
  });
  addEventListener("blur", () => {
    inp.keys.clear();
    inp.mouseL = inp.mouseR = false;
  });
  addEventListener("mousemove", (e) => {
    inp.sx = e.clientX;
    inp.sy = e.clientY;
  });
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") inp.touchAim = null;
  });
  addEventListener("mousedown", (e) => {
    game.audio?.resume();
    if (inp.locked) return;
    if (e.button === 0) inp.mouseL = true;
    if (e.button === 2) inp.mouseR = true;
    if (e.button === 1) {
      e.preventDefault();
      inp.press.add("Mark");
    }
  });
  addEventListener("mouseup", (e) => {
    if (e.button === 0) inp.mouseL = false;
    if (e.button === 2) inp.mouseR = false;
  });
  addEventListener("contextmenu", (e) => e.preventDefault());
  addEventListener("wheel", (e) => {
    if (game.running && !inp.locked && !e.ctrlKey) game.zoomT = clamp((game.zoomT || 1) * (e.deltaY > 0 ? 0.9 : 1.11), 0.42, 1.75);
  }, { passive: true });
  var opts = { diff: store.get("diff", "veterano"), time: store.get("time", "dusk"), q: store.get("q", touchCapable() ? "baja" : "alta"), vol: store.get("vol", { master: 0.85, sfx: 1, amb: 0.8 }), fps: store.get("fps", false), role: store.get("role", "rifle"), squad: store.get("squad", null) };
  opts.ammo = store.get("ammo", {});
  if (!opts.ammo || typeof opts.ammo !== "object") opts.ammo = {};
  if (!ROLES[opts.role]) opts.role = "rifle";
  if (!Array.isArray(opts.squad) || opts.squad.length !== 3 || opts.squad.some((r) => !ROLES[r])) opts.squad = squadRoles(opts.role);
  function seg2(id, key, cb) {
    const el = $6(id);
    for (const b of el.querySelectorAll("button")) {
      b.classList.toggle("on", b.dataset.v === opts[key]);
      b.onclick = () => {
        opts[key] = b.dataset.v;
        store.set(key, opts[key]);
        for (const c of el.querySelectorAll("button")) c.classList.toggle("on", c === b);
        cb && cb(opts[key]);
      };
    }
  }
  opts.map = store.get("map", "proc");
  opts.seedLock = store.get("seedLock", false);
  opts.seed = store.get("seed", 0) >>> 0;
  if (!opts.seed || !opts.seedLock && opts.seed === store.get("seedUsed", -1) >>> 0) {
    opts.seed = Math.random() * 1e9 >>> 0 || 1;
    store.set("seed", opts.seed);
  }
  var menu = new Menu(opts);
  seg2("optTime", "time", () => {
    menu.paint();
    lobby?.roleChanged();
  });
  seg2("optQ", "q");
  seg2("optDiff", "diff");
  seg2("optMap", "map", () => {
    mapPreview();
    lobby?.roleChanged();
  });
  seg2("optQ2", "q", (v) => game.renderer?.setQuality(v));
  for (const [id, k] of [["vMaster", "master"], ["vSfx", "sfx"], ["vAmb", "amb"]]) {
    const el = $6(id);
    el.value = opts.vol[k];
    el.oninput = () => {
      opts.vol[k] = +el.value;
      store.set("vol", opts.vol);
      game.audio?.setVolumes(opts.vol);
    };
  }
  $6("optFps").checked = opts.fps;
  $6("optFps").onchange = () => {
    opts.fps = $6("optFps").checked;
    store.set("fps", opts.fps);
    game.showFps = opts.fps;
  };
  $6("resume").onclick = () => {
    if (game.fsWanted) enterLock();
    togglePause(false);
  };
  $6("restart").onclick = leave;
  $6("again").onclick = leave;
  var prog = (p, t) => {
    $6("mProgBox").hidden = false;
    $6("prog").style.width = Math.round(p * 100) + "%";
    $6("loadTxt").textContent = t;
  };
  var tick = () => new Promise((r) => setTimeout(r, 0));
  var game = newGame({ showFps: opts.fps });
  window.__game = game;
  var mapT = 0;
  function mapPreview() {
    const box2 = $6("optMap").closest(".mMap"), proc = opts.map !== "bravo";
    for (const b of $6("optMap").querySelectorAll("button")) b.classList.toggle("on", b.dataset.v === (proc ? "proc" : "bravo"));
    box2.classList.toggle("bravo", !proc);
    $6("mSeedIn").value = opts.seed;
    $6("mSeedLock").checked = !!opts.seedLock;
    $6("mMapBusy").hidden = false;
    clearTimeout(mapT);
    mapT = setTimeout(() => {
      try {
        const W = new World(MAP_W, MAP_H), D2 = proc ? buildProcedural(W, opts.seed) : buildDistrict(W);
        if (!D2.name) D2.name = "Sector Bravo";
        drawPlan($6("mMapCv"), W, D2);
        const zones = proc ? [...new Set(D2.zones)].map((z) => z.toLowerCase()) : ["viviendas", "mercado", "tiendas", "zona industrial", "gasolinera", "puesto de control", "obra", "complejo", "palmeral", "wadi", "dep\xF3sito"];
        $6("mMapName").textContent = D2.name;
        $6("mMapZones").textContent = zones.length ? zones.join(", ").replace(/^./, (c) => c.toUpperCase()) + "." : "";
        $6("mBriefMap").textContent = proc ? `Una milicia armada controla el ${D2.name.toLowerCase()}, un barrio que no has pisado nunca: ${zones.join(", ")}. ${D2.emplacements.length > 1 ? "Ametralladoras en tr\xEDpode defienden sus posiciones" : "Una ametralladora en tr\xEDpode defiende su posici\xF3n principal"}. El plano del men\xFA es todo lo que sabes; d\xF3nde est\xE1n y cu\xE1ntos son, lo descubrir\xE1s dentro.` : "Una milicia armada controla el sector Bravo: viviendas con patio, la calle del mercado, la fila de tiendas, la zona industrial y la gasolinera. Varias PKM en tr\xEDpode y una DShK de 12,7 mm defienden sus posiciones; al sur, el cauce seco del wadi separa el barrio del dep\xF3sito de combustible.";
      } catch (e) {
        console.error(e);
        $6("mMapName").textContent = "No se pudo generar el plano: " + e.message;
      }
      $6("mMapBusy").hidden = true;
      menu.summary?.();
    }, 60);
  }
  $6("mReroll").onclick = () => {
    opts.seed = Math.random() * 1e9 >>> 0 || 1;
    store.set("seed", opts.seed);
    mapPreview();
    lobby?.roleChanged();
  };
  $6("mSeedIn").onchange = () => {
    const v = parseInt($6("mSeedIn").value.replace(/\D/g, ""), 10);
    if (v > 0) {
      opts.seed = v >>> 0;
      store.set("seed", opts.seed);
    }
    mapPreview();
    lobby?.roleChanged();
  };
  $6("mSeedLock").onchange = () => {
    opts.seedLock = $6("mSeedLock").checked;
    store.set("seedLock", opts.seedLock);
  };
  requestAnimationFrame(() => mapPreview());
  var lobby = new Lobby(opts, (cfg, T3) => startNet(cfg, T3), updateGo);
  menu.onRole = () => lobby.roleChanged();
  lobby.onHost = (m) => {
    const mp = m.map === "bravo" ? "bravo" : "proc", sd = m.seed >>> 0;
    if (mp !== opts.map || sd !== opts.seed) {
      opts.map = mp;
      opts.seed = sd;
      mapPreview();
    }
  };
  $6("mpName").addEventListener("change", () => lobby.nameChanged());
  function updateGo(L) {
    const b = $6("go");
    document.body.classList.toggle("mpClient", L.state === "client");
    menu.setRoomOpen(L.state !== "idle");
    menu.lobbyState = L.state;
    menu.summary();
    if (game.booting) return;
    if (L.state === "host") {
      b.disabled = false;
      b.textContent = `Desplegar con ${L.players.length} jugador${L.players.length > 1 ? "es" : ""}`;
    } else if (L.state === "client") {
      b.disabled = true;
      b.textContent = "Esperando al anfitri\xF3n\u2026";
    } else if (menu.mode === "coop") {
      b.disabled = true;
      b.textContent = "Crea o \xFAnete a una partida";
    } else {
      b.disabled = false;
      b.textContent = "Desplegar";
    }
  }
  menu.onMode = () => updateGo(lobby);
  function lockMenu() {
    menu.view("play");
    menu.locked = true;
    document.querySelectorAll(".mSheet .mBack, #mMode button").forEach((b) => b.disabled = true);
  }
  $6("go").onclick = async () => {
    if (lobby.state === "host") {
      lobby.start();
      return;
    }
    if (lobby.state === "client") return;
    if ($6("optFs")?.checked !== false) {
      game.fsWanted = true;
      enterLock();
    }
    $6("go").disabled = true;
    $6("go").textContent = "Preparando\u2026";
    game.booting = true;
    lockMenu();
    try {
      await boot(null);
    } catch (e) {
      console.error(e);
      prog(1, "Error: " + e.message);
      $6("go").disabled = false;
      $6("go").textContent = "Reintentar";
      game.booting = false;
    }
  };
  async function startNet(cfg, T3) {
    if (game.net) {
      console.warn("red: arranque duplicado ignorado");
      return;
    }
    if ($6("optFs")?.checked !== false) {
      game.fsWanted = true;
      enterLock();
    }
    game.booting = true;
    $6("go").disabled = true;
    $6("go").textContent = "Preparando\u2026";
    document.body.classList.add("netGame");
    lockMenu();
    $6("resume").textContent = "Volver a la partida";
    $6("restart").textContent = "Abandonar la partida";
    opts.time = cfg.time;
    if (cfg.diff) opts.diff = cfg.diff;
    opts.map = cfg.map === "proc" ? "proc" : "bravo";
    opts.seed = cfg.seed >>> 0 || 1;
    if (Array.isArray(cfg.squad) && cfg.squad.length === 3) opts.squad = cfg.squad;
    game.net = new NetGame(game, T3, cfg.roster, cfg.me, NET_HOOKS);
    try {
      await boot(cfg);
    } catch (e) {
      console.error(e);
      prog(1, "Error: " + e.message);
    }
  }
  var NET_HOOKS = {
    lost: (why) => {
      if (game.ended) return;
      if (!game.running) {
        prog(1, why);
        $6("go").textContent = "Volver";
        $6("go").disabled = false;
        $6("go").onclick = leave;
        return;
      }
      endGame(false, why);
    },
    checkEnd: () => checkEnd(game),
    loadedChanged: () => maybeGo(),
    go: () => startRunning(),
    markAck: (by, isActor) => {
      const sq = game.squad.filter((m) => m.a.alive && !m.a.downed);
      const L = sq[Math.random() * sq.length | 0];
      if (L) game.later(0.7, () => L.a.alive && L.callout(isActor ? "Visto, lo tenemos." : "Recibido, posici\xF3n marcada.", "ack_mark"));
    },
    order: (type, x, y, by) => {
      if (game.time < (by.orderCD || 0)) return;
      by.orderCD = game.time + 1.2;
      issueOrder(game, type, x, y, by);
    },
    end: (win, why) => endGame(win, why)
  };
  async function boot(cfg) {
    const N = game.net, client = !!N && !N.isHost;
    const env2 = ENV[cfg ? cfg.time : opts.time];
    game.diff = opts.diff;
    game.audio = new AudioEngine(game);
    const audioP = game.audio.init((p, k) => prog(0.45 + p * 0.45, "Sintetizando sonido \xB7 " + k));
    const mapK = opts.map === "bravo" ? "bravo" : "proc", seed = opts.seed >>> 0;
    if (mapK === "proc" && !opts.seedLock) store.set("seedUsed", seed);
    prog(0.02, mapK === "proc" ? "Generando " + sectorName(seed).toLowerCase() : "Construyendo el distrito");
    await tick();
    const W = buildWorld(game, { map: mapK, seed, env: env2 }), D2 = game.D;
    prog(0.12, "Inicializando WebGL");
    await tick();
    const R2 = game.renderer = new Renderer(game, opts.q);
    R2.setEnvironment(env2);
    prog(0.18, "Pintando objetos y veh\xEDculos");
    await tick();
    game.fx = new FX(game);
    game.views = new Views(game);
    createProps(D2.props);
    game.views.addDoors(game.doors.list);
    await tick();
    stampMarks(D2.marks);
    prog(0.32, "Horneando luz solar y sombras");
    await tick();
    R2.bakeAll();
    W.bakeDirty.length = 0;
    W.dirty = null;
    for (const p of D2.props) if (p.fire) game.fx.fire(p.x, p.y, p.type === "barrel" ? 0.45 : 1);
    game.sunShadow = (() => {
      const s = env2.sun, h = Math.hypot(s[0], s[1]);
      return [-s[0] / h * (h / s[2]), -s[1] / h * (h / s[2])];
    })();
    const roster = cfg ? cfg.roster : [{ name: "T\xFA", role: opts.role, ammo: opts.ammo[opts.role] }], me = cfg ? cfg.me : 0;
    deploy(game, { roster, me, client, squadRoles: opts.squad });
    const pa = game.player.a;
    for (const M of game.emplacements) game.views.addEmplacement(M);
    if (game.startCheck.length) console.warn("Despliegue comprometido:", JSON.stringify(game.startCheck));
    game.hud = new HUD(game);
    game.invUI = new InventoryUI(game);
    game.medUI = new MedicalUI(game);
    if (touchCapable() && !game.touch) {
      game.touch = new TouchControls(game, inp);
      game.zoomT = Math.min(game.zoomT || 1, 0.8);
    }
    game.trees = D2.props.filter((p) => p.type === "palm" || p.type === "olive" || p.type === "shrub");
    await audioP;
    prog(0.95, "Colocando fuentes de sonido");
    game.audio.setVolumes(opts.vol);
    for (const e of D2.emitters) game.audio.addEmitter(e.key, e.x, e.y, e.gain);
    {
      const L = [];
      for (const k of ["ready", "ack_follow", "ack_hold", "ack_move", "ack_suppress", "ack_regroup", "roe_free", "roe_hold"]) L.push(["varan", k, 1, true]);
      for (const k of ["order_follow", "order_hold", "order_move", "order_suppress", "order_regroup", "order_roe_free", "order_roe_hold"]) L.push(["varan", k, 0, true]);
      for (let s = 1; s <= 3; s++) for (const k of ["contact", "reload", "hit", "plate", "grenade_in", "target_down", "man_down", "downed"]) L.push(["varan", k, s, true]);
      for (let s = 0; s < 8; s++) for (const k of ["spot", "underfire", "attack", "pain", "death", "grenade_in", "man_down", "chat"]) L.push(["qaliri", k, s, false]);
      game.audio.prewarm(L);
    }
    game.events.on("over", (win, why) => {
      if (game.ended) return;
      N?.send({ t: "end", win, why: why || "" });
      endGame(win, why);
    });
    if (N) N.attach();
    R2.cam.x = pa.x - 6;
    R2.cam.y = pa.y;
    R2.cam.zoom = 1;
    game.zoomT = 1;
    $6("objK").textContent = D2.name + " \xB7 " + env2.label;
    prog(1, "Listo");
    await tick();
    if (!N) {
      startRunning();
      return;
    }
    if (client) {
      prog(1, "Esperando al anfitri\xF3n\u2026");
      N.toHost({ t: "loaded" });
    } else {
      game.hostReady = true;
      game.waitT = setTimeout(() => maybeGo(true), 9e4);
      maybeGo();
    }
  }
  function maybeGo(force) {
    const N = game.net;
    if (!N || !N.isHost || game.running || game.ended || !game.player || !game.hostReady) return;
    const need = N.T.list().map((L) => L.idx), ready = need.filter((i) => N.loaded.has(i)).length;
    if (ready < need.length && !force) {
      prog(1, `Esperando a que carguen los dem\xE1s (${ready}/${need.length})\u2026`);
      return;
    }
    clearTimeout(game.waitT);
    N.T.broadcast({ t: "go" });
    startRunning();
  }
  function startRunning() {
    if (game.running || game.ended) return;
    $6("scrStart").hidden = true;
    game.hud.show(true);
    game.running = true;
    game.booting = false;
    game.hud.toast(game.net ? `Despliegue en el extremo este \xB7 ${game.humans.length} jugadores` : "Despliegue en el extremo este de la avenida");
    if (!game.net || game.net.isHost) game.later(1.6, () => game.squad[0]?.callout(game.net ? "Halc\xF3n listo." : "Halc\xF3n listo. A tus \xF3rdenes.", "ready"));
    requestAnimationFrame(frame);
  }
  function createProps(list) {
    const R2 = game.renderer, W = game.world;
    game.roofProps = {};
    const artCache = {};
    list.forEach((p) => {
      const shareKey = (p.type === "palm" || p.type === "shrub") && !p.scale ? p.type + p.v % 6 : null;
      const art2 = shareKey ? artCache[shareKey] || (artCache[shareKey] = paintProp(Object.assign({}, p, { v: p.v % 6 }))) : paintProp(p);
      if (shareKey && !art2._tex) art2._tex = { low: art2.low && PX5.Texture.from(art2.low), high: art2.high && PX5.Texture.from(art2.high) };
      if (art2.low) {
        const s = new PX5.Sprite(art2._tex ? art2._tex.low : PX5.Texture.from(art2.low));
        s.anchor.set(0.5);
        s.scale.set(1 / TPPM);
        s.position.set(p.x, p.y);
        s.rotation = p.rot;
        (p.type === "rug" || p.type === "trash" ? R2.lowProps : R2.lowProps).addChild(s);
        p.sprite = s;
        R2.addStatic(s, p.x, p.y, Math.hypot(s.width, s.height) / 2);
        if (p.type === "rug") {
          s.parent.removeChild(s);
          R2.lowProps.addChildAt(s, 0);
        }
      }
      if (art2.high) {
        const s = new PX5.Sprite(art2._tex ? art2._tex.high : PX5.Texture.from(art2.high));
        s.anchor.set(0.5);
        s.scale.set(1 / TPPM);
        s.position.set(p.x, p.y);
        s.rotation = p.rot;
        const bid = W.bid[W.idx(p.x, p.y)];
        if (art2.highRoof && bid) {
          let c = game.roofProps[bid];
          if (!c) {
            c = game.roofProps[bid] = new PX5.Container();
            R2.highStatic.addChild(c);
          }
          c.addChild(s);
        } else R2.highStatic.addChild(s);
        p.hsprite = s;
        R2.addStatic(s, p.x, p.y, Math.hypot(s.width, s.height) / 2);
      }
    });
    const poles = list.filter((p) => p.type === "pole").sort((a, b) => a.x - b.x), g = new PX5.Graphics(), sh = new PX5.Graphics();
    for (let k = 0; k + 1 < poles.length; k++) {
      const a = poles[k], b = poles[k + 1];
      if (b.x - a.x > 18) continue;
      for (const o of [-0.75, -0.25, 0.25, 0.75]) {
        g.lineStyle({ width: 0.025, color: 1381653, alpha: 0.9, native: true });
        g.moveTo(a.x, a.y + o);
        g.bezierCurveTo(a.x + 3, a.y + o + 0.35, b.x - 3, b.y + o + 0.35, b.x, b.y + o);
        const sd = game.sunShadow || [1, 0];
        sh.lineStyle({ width: 0.03, color: 0, alpha: 0.18, native: true });
        sh.moveTo(a.x + sd[0] * 7, a.y + o + sd[1] * 7);
        sh.bezierCurveTo(a.x + 3 + sd[0] * 6.5, a.y + o + sd[1] * 6.5 + 0.35, b.x - 3 + sd[0] * 6.5, b.y + o + sd[1] * 6.5 + 0.35, b.x + sd[0] * 7, b.y + o + sd[1] * 7);
      }
    }
    R2.highStatic.addChild(g);
    R2.lowProps.addChild(sh);
    game.cableShadow = sh;
  }
  function stampMarks(marks) {
    const R2 = game.renderer, st = new PX5.Container(), g = new PX5.Graphics();
    st.addChild(g);
    const fx = game.fx;
    const mh = PX5.Texture.from((() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d");
      const gr = x.createRadialGradient(28, 28, 2, 32, 32, 31);
      gr.addColorStop(0, "#5a5650");
      gr.addColorStop(1, "#2a2826");
      x.fillStyle = gr;
      x.beginPath();
      x.arc(32, 32, 30, 0, 6.3);
      x.fill();
      x.strokeStyle = "rgba(0,0,0,0.6)";
      x.lineWidth = 2;
      for (let k = 8; k < 60; k += 7) {
        x.beginPath();
        x.moveTo(k, 6);
        x.lineTo(k, 58);
        x.stroke();
      }
      x.strokeStyle = "#1a1816";
      x.lineWidth = 3;
      x.beginPath();
      x.arc(32, 32, 29, 0, 6.3);
      x.stroke();
      return c;
    })());
    const dr = PX5.Texture.from((() => {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 24;
      const x = c.getContext("2d");
      x.fillStyle = "#3a3836";
      x.fillRect(0, 0, 64, 24);
      x.fillStyle = "#0a0a0a";
      for (let k = 4; k < 60; k += 6) x.fillRect(k, 4, 3, 16);
      return c;
    })());
    for (const m of marks) {
      if (m.type === "manhole" || m.type === "drain") {
        const s = new PX5.Sprite(m.type === "manhole" ? mh : dr);
        s.anchor.set(0.5);
        s.width = m.w;
        s.height = m.h;
        s.position.set(m.x, m.y);
        st.addChild(s);
        continue;
      }
      if (m.type === "oil" || m.type === "stain" || m.type === "tire") {
        const s = new PX5.Sprite(fx.T.soft);
        s.anchor.set(0.5);
        s.width = m.w;
        s.height = m.h;
        s.rotation = m.rot;
        s.position.set(m.x, m.y);
        s.tint = m.type === "stain" ? 3812382 : 789258;
        s.alpha = m.type === "oil" ? 0.45 : m.type === "tire" ? 0.22 : 0.25;
        st.addChild(s);
        continue;
      }
      g.beginFill(m.type === "bay" ? 14210248 : 14867920, 0.9);
      g.drawRect(m.x - m.w / 2, m.y - m.h / 2, m.w, m.h);
      g.endFill();
    }
    R2.stampDecal(st);
    const NW = Math.round(game.world.wm * 8), NH = Math.round(game.world.hm * 8);
    const nc = document.createElement("canvas");
    nc.width = NW;
    nc.height = NH;
    const nx = nc.getContext("2d"), im = nx.createImageData(NW, NH), rr2 = new RNG(5);
    for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) {
      const v = fbm(x * 0.05, y * 0.05, 4, 11) * 0.7 + rr2.next() * 0.45, o = (y * NW + x) * 4;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = 255;
      im.data[o + 3] = clamp((v - 0.48) * 2.2, 0, 1) * 255;
    }
    nx.putImageData(im, 0, 0);
    const er = new PX5.Sprite(PX5.Texture.from(nc));
    er.width = game.world.wm;
    er.height = game.world.hm;
    er.blendMode = PX5.BLEND_MODES.ERASE;
    R2.stampDecal(er);
  }
  game.events.on("propBroken", (p) => {
    if (p.sprite) {
      p.sprite.tint = 5591110;
      p.sprite.alpha = 0.6;
      p.sprite.scale.set(p.sprite.scale.x * 0.92);
    }
  });
  game.events.on("boxChanged", (b) => game.invUI?.boxChanged(b));
  function endGame(win, why) {
    if (game.ended) return;
    game.ended = true;
    game.running = false;
    game.hud.show(false);
    closeUI();
    $6("scrPause").hidden = true;
    const pc = game.player, t = game.time | 0;
    $6("endT").textContent = win ? "SECTOR DESPEJADO" : game.net ? why && /conexión|anfitrión/.test(why) ? "PARTIDA INTERRUMPIDA" : "EQUIPO CA\xCDDO" : "OPERADOR CA\xCDDO";
    $6("endS").textContent = win ? "Todos los hostiles del " + (game.D?.name || "Sector Bravo").toLowerCase() + " han sido neutralizados." : why ? why : "Causa: " + (pc.a.health.cause || "heridas") + ".";
    const acc2 = pc.shots ? Math.round(game.stats.hits / pc.shots * 100) : 0;
    $6("endStats").innerHTML = [["Tiempo", `${t / 60 | 0}:${String(t % 60).padStart(2, "0")}`], ["Disparos", pc.shots], ["Impactos", game.stats.hits], ["Precisi\xF3n", acc2 + " %"], ["Hostiles neutralizados", `${game.hostiles.filter((x) => !x.a.alive).length} / ${game.hostiles.length}`], ["Equipo", `${(game.mates || game.squad).filter((x) => x.a.alive).length + (pc.a.alive ? 1 : 0)} / ${(game.mates || game.squad).length + 1} en pie`], ["Bajas propias", pc.kills], ["Da\xF1o recibido", Math.round(pc.dmgTaken)], ["Sangre", Math.max(0, Math.round(pc.a.health.blood)) + " ml"], ["Material m\xE9dico usado", pc.a.medUsed || 0]].map(([k, v]) => `<span>${k}</span><span>${v}</span>`).join("");
    $6("scrEnd").hidden = false;
    document.body.classList.remove("playing");
  }
  window.__back = () => {
    if (uiOpen()) closeUI();
    else togglePause();
  };
  function togglePause(v) {
    if (!game.running || game.ended) return;
    if (uiOpen()) closeUI();
    if (game.net) {
      game.menuOpen = v === void 0 ? !game.menuOpen : v;
      $6("scrPause").hidden = !game.menuOpen;
      inp.locked = game.menuOpen;
      inp.keys.clear();
      inp.mouseL = inp.mouseR = false;
      document.body.classList.toggle("playing", !game.menuOpen);
      $6("pauseInfo").textContent = `Partida en red: el mundo sigue en marcha \xB7 ${game.hostiles.filter((x) => x.a.alive).length} hostiles activos \xB7 ${game.humans.filter((h) => h.alive && !h.gone).length}/${game.humans.length} jugadores en pie`;
      return;
    }
    game.paused = v === void 0 ? !game.paused : v;
    $6("scrPause").hidden = !game.paused;
    document.body.classList.toggle("playing", !game.paused);
    const a = game.player.a;
    $6("pauseInfo").textContent = `${game.hostiles.filter((x) => x.a.alive).length} hostiles activos \xB7 sangre ${Math.round(a.health.blood)} ml \xB7 ${ROLES[opts.role].name}`;
    for (const b of $6("optQ2").querySelectorAll("button")) b.classList.toggle("on", b.dataset.v === game.renderer.qName);
    if (game.audio.ctx) game.paused ? game.audio.ctx.suspend() : game.audio.ctx.resume();
    inp.mouseL = inp.mouseR = false;
  }
  var acc = 0;
  var last = 0;
  function viewActor() {
    const me = game.player.a;
    if (!game.net || me.alive || game.time - (me.deathT ?? game.time) < 3) return me;
    const S2 = game.spec;
    if (S2 && S2.alive && !S2.gone) return S2;
    const next = game.humans.find((h) => h !== me && h.alive && !h.gone) || game.squad.map((m) => m.a).find((a) => a.alive);
    if (next && next !== S2) {
      game.spec = next;
      game.hud?.toast("Observas a " + game.net.nameOf(next));
    }
    return next || me;
  }
  function placeMark() {
    const P = game.player.a;
    if (!P.alive) return;
    if (game.time < (game.markCD || 0)) return;
    game.markCD = game.time + 1;
    let best = null, bd = 1.3;
    for (const h of game.hostiles) {
      const a = h.a;
      if (!a.alive || !a._vis) continue;
      const d = Math.hypot(a.x - inp.wx, a.y - inp.wy);
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
    game.mark = best ? { actor: best, x: best.x, y: best.y, t: game.time, seen: game.time } : { actor: null, x: inp.wx, y: inp.wy, t: game.time, seen: game.time };
    game.audio?.speak("varan", "order_mark", P.x, P.y, 0, { headset: true, gain: 0.8 });
    if (game.net && !game.net.isHost) {
      game.mark.net = true;
      game.net.toHost({ t: "mark", id: best ? best.id : 0, x: +game.mark.x.toFixed(1), y: +game.mark.y.toFixed(1), by: P.id });
      game.hud.toast(best ? "Hostil marcado" : "Posici\xF3n marcada");
      return;
    }
    const sq = game.squad.filter((m) => m.a.alive && !m.a.downed);
    const L = sq[Math.random() * sq.length | 0];
    if (L) game.later(0.7, () => L.a.alive && L.callout(best ? "Visto, lo tenemos." : "Recibido, posici\xF3n marcada.", "ack_mark"));
    game.hud.toast(best ? "Hostil marcado" : "Posici\xF3n marcada");
  }
  function squadOrders() {
    if (inp.pressed("Mark")) placeMark();
    const sq = game.squad.filter((m) => m.a.alive);
    if (!sq.length || !game.player.a.alive) return;
    const P = game.player.a, H = game.hud;
    let order = null;
    if (inp.pressed("KeyZ")) order = ["follow", "\xA1Recibido, te seguimos!"];
    else if (inp.pressed("KeyX")) order = ["hold", "Mantenemos posici\xF3n."];
    else if (inp.pressed("KeyY")) order = ["move", "Moviendo a la posici\xF3n."];
    else if (inp.pressed("KeyN")) order = ["suppress", "\xA1Fuego de supresi\xF3n!"];
    else if (inp.pressed("KeyB")) order = ["regroup", "\xA1Reagrupando contigo!"];
    else if (inp.pressed("KeyT")) order = ["roe", ""];
    else if (inp.pressed("KeyU")) {
      const R0 = clearRoute(game, inp.wx, inp.wy, P.x, P.y);
      if (!R0) {
        H.toast("Apunta a un edificio para que el equipo lo limpie");
        return;
      }
      order = ["clear", "Limpiando el edificio."];
    }
    if (!order) return;
    H.showOrders();
    if (game.time < (game.orderCD || 0)) {
      if (game.time - (game.orderWarnT ?? -9) > 1) {
        game.orderWarnT = game.time;
        H.toast("Espera a que el equipo acuse la orden anterior");
      }
      return;
    }
    game.orderCD = game.time + 1.5;
    const [type] = order;
    let wx = inp.wx, wy = inp.wy;
    if (type === "suppress" && game.mark) {
      wx = game.mark.x;
      wy = game.mark.y;
    }
    const ordSit = type === "clear" ? "order_move" : type === "roe" ? sq[0].roe === "free" ? "order_roe_hold" : "order_roe_free" : "order_" + type;
    game.audio?.speak("varan", ordSit, P.x, P.y, 0, { headset: true, gain: 0.8 });
    if (type === "move" || type === "suppress" || type === "clear") H.orderMark(wx, wy, type);
    if (game.net && !game.net.isHost) {
      game.net.toHost({ t: "order", type, x: +wx.toFixed(2), y: +wy.toFixed(2), by: P.id });
      return;
    }
    issueOrder(game, type, wx, wy, P);
  }
  function step2(dt) {
    game.touch?.update();
    const R2 = game.renderer, [wx, wy] = R2.toWorld(inp.sx, inp.sy);
    inp.wx = wx;
    inp.wy = wy;
    const TA = inp.touchAim, P0 = game.player.a;
    if (TA) {
      if (TA.abs) {
        inp.wx = TA.x;
        inp.wy = TA.y;
      } else {
        inp.wx = P0.x + Math.cos(TA.ang) * TA.dist;
        inp.wy = P0.y + Math.sin(TA.ang) * TA.dist;
      }
      const [sx, sy] = R2.toScreen(inp.wx, inp.wy);
      inp.sx = sx;
      inp.sy = sy;
    }
    const v = R2.view0;
    game.viewer = viewActor();
    game.player.a.field = v ? [v.x0, v.y0, v.x0 + v.vw, v.y0 + v.vh] : null;
    stepWorld(game, dt, inp);
    inp.press.clear();
  }
  game.onInput = squadOrders;
  function frame(now2) {
    if (!game.running && !game.ended) return;
    requestAnimationFrame(frame);
    const dtMs = last ? now2 - last : 16;
    last = now2;
    const dt = Math.min(0.1, dtMs / 1e3);
    const R2 = game.renderer, W = game.world, pc = game.player, me = pc.a, pa = viewActor();
    if (!game.paused && !game.ended) {
      acc += dt;
      let n = 0;
      while (acc >= DT && n < 5) {
        step2(DT);
        acc -= DT;
        n++;
      }
      if (n >= 5) acc = 0;
    }
    const alpha = clamp(acc / DT, 0, 1), rt2 = game.paused ? 0 : dt;
    const scoped = pa.ads && pa.gun.w.scope, cam = R2.cam, vv = R2.view0 || { vw: 30, vh: 17 }, big = Math.max(vv.vw, vv.vh);
    let ox, oy;
    if (pa.ads || pa.mount) {
      const reach = pa.mount ? Math.max(18, big * 0.7) : scoped ? Math.max(30, big * 1.1) : Math.max(13, big * 0.8);
      const nx = clamp((inp.sx - innerWidth / 2) / (innerWidth / 2), -1, 1), ny = clamp((inp.sy - innerHeight / 2) / (innerHeight / 2), -1, 1), cv = (n) => Math.sign(n) * Math.pow(Math.abs(n), 1.35);
      ox = cv(nx) * reach * (vv.vw / big);
      oy = cv(ny) * reach * (vv.vh / big) * 1.7;
    } else {
      ox = (inp.wx - pa.x) * 0.26;
      oy = (inp.wy - pa.y) * 0.26;
      const ol = Math.hypot(ox, oy);
      if (ol > 9) {
        ox *= 9 / ol;
        oy *= 9 / ol;
      }
    }
    const k = Math.min(1, rt2 * 6);
    cam.x += (pa.x + ox - cam.x) * k;
    cam.y += (pa.y + oy - cam.y) * k;
    cam.zoom += ((game.zoomT || 1) * (scoped ? 0.8 : 1) - cam.zoom) * Math.min(1, rt2 * 5);
    {
      const v = R2.view0 || { vw: 30, vh: 17 };
      cam.x = clamp(cam.x, Math.min(W.wm / 2, v.vw / 2 - 5), Math.max(W.wm / 2, W.wm - v.vw / 2 + 5));
      cam.y = clamp(cam.y, Math.min(W.hm / 2, v.vh / 2 - 5), Math.max(W.hm / 2, W.hm - v.vh / 2 + 5));
    }
    cam.shake *= Math.exp(-rt2 * 9);
    const kk = cam.kick || 0;
    cam.kx = -Math.cos(pa.aim) * kk * 0.2;
    cam.ky = -Math.sin(pa.aim) * kk * 0.2;
    cam.kick = kk * Math.exp(-rt2 * 18);
    for (let b = 1; b < W.bld.length; b++) {
      const B = W.bld[b];
      const inside2 = B.rects.some((r) => pa.x > r[0] + 0.05 && pa.x < r[2] - 0.05 && pa.y > r[1] + 0.05 && pa.y < r[3] - 0.05);
      B.alpha += ((inside2 ? 0 : 1) - B.alpha) * Math.min(1, rt2 * 7);
      const c = game.roofProps[b];
      if (c) c.alpha = B.alpha;
    }
    for (const ai of game.hostiles) {
      const a = ai.a;
      const tgt = a._vis || !a.alive && a._seenDead ? 1 : 0;
      a.rig.root.alpha += (tgt - a.rig.root.alpha) * Math.min(1, rt2 * 9);
      a.rig.root.visible = a.rig.root.alpha > 0.02;
    }
    game.fx.update(rt2, game.time);
    game.views.render(rt2, alpha);
    const tr = R2.tracers;
    tr.clear();
    for (const b of game.ballistics.list) {
      const L = b.tracer ? 3.2 : 1.1;
      tr.lineStyle(b.tracer ? 0.05 : 0.018, b.tracer ? 16742970 : 16769712, b.tracer ? 0.95 : 0.35);
      tr.moveTo(b.x - b.dx * L, b.y - b.dy * L);
      tr.lineTo(b.x, b.y);
      if (b.tracer) game.fx.light(b.x, b.y, 1.2, 3, [1, 0.45, 0.2], 1.2, 0.02, 1);
    }
    const lights = game.lights.concat(game.fx.lights);
    const torch = (a, int) => lights.push({ x: a.lx + Math.cos(a.aim) * 0.5, y: a.ly + Math.sin(a.aim) * 0.5, z: a.muzzleZ, r: 22, color: [1, 0.97, 0.9], int, spot: [Math.cos(a.aim), Math.sin(a.aim), 0.985, 0.9], prio: 4 });
    for (const h of game.humans) if (h.flashlight && h.alive && !h.gone) torch(h, game.night ? 2.4 : 1.3);
    for (const h of game.hostiles) if (h.a._torchOn && h.a.rig.root.alpha > 0.05) torch(h.a, 1.7);
    const H = me.health, hitF = pc.hitDirs.length ? Math.max(...pc.hitDirs.map((h) => h.t)) / 1.6 : 0;
    const post = { fx: [clamp(me.supp, 0, 1), clamp(H.painEff, 0, 1), clamp((4200 - H.blood) / 1400, 0, 1), Math.max(hitF, clamp(game.flashT || 0, 0, 1))], fx2: [0, clamp(me.supp * 0.6 + (H.blood < 3500 ? 0.5 : 0) + (game.flashT || 0) * 0.6, 0, 1), 0, 0], grain: game.night ? 0.045 : 0.026 };
    if (!me.alive) post.fx = pa === me ? [0.4, 0, 1, 0] : [0, 0, 0.25, 0];
    if (!me.alive && pa !== me) post.fx2 = [0, 0, 0, 0];
    R2.frame({ time: game.time, lights, eye: { x: pa.lx, y: pa.ly, z: pa.alive ? pa.mount ? pa.mount.z + 0.35 : pa.eyeZ : 0.5, r: 66 }, post });
    R2.adaptive(dtMs);
    game.audio.update(rt2, { listener: { x: pa.x, y: pa.y }, indoor: W.indoor(pa.x, pa.y), night: game.night, trees: game.trees, player: me.alive ? { breath: pc.breath, heart: clamp((4300 - H.blood) / 1500, 0, 1) + (H.pain > 0.6 ? 0.3 : 0) } : { breath: 0, heart: 0 } });
    if (!game.paused) {
      game.hud.update(rt2, inp);
      game.medUI.update();
    }
    if (game.mapOpen) game.hud.showMap(true);
  }
})();
