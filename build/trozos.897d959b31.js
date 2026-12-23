(() => {
  // js/world/materials.js
  var GM = { SAND: 0, DIRT: 1, GRAVEL: 2, ASPHALT: 3, PAVER: 4, CURB: 5, SLAB: 6, TILE: 7, WOODF: 8, GRASS: 9, RUBBLE: 10, GARAGE: 11, TERRAZZO: 12, THRESH: 13 };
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
    GLASS: 26,
    // solo en paneles de vehículos (no hay celdas de estos): su resistencia es la del metal macizo, no la de un volumen hueco
    RHA: 27,
    PLATE: 28,
    ALU: 29,
    BGLASS: 30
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
  SMP[SM.RHA] = T(23e4, 0.95, "metal", "metal", 1, 0.05, 1, 6975334);
  SMP[SM.PLATE] = T(12e4, 0.8, "vehicle", "metal", 1, 0.2, 1, 8422010);
  SMP[SM.ALU] = T(6e4, 0.65, "vehicle", "metal", 1, 0.2, 1, 9079936);
  SMP[SM.BGLASS] = T(7e4, 0.35, "glass", "glass", 0, 0.3, 1, 12571864);

  // js/core/util.js
  var TAU = Math.PI * 2;
  var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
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
  var S = new RNG(1);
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
    let sum = 0, amp = 0.5, tot = 0;
    for (let i = 0; i < oct; i++) {
      sum += amp * vnoise(x, y, s + i * 13);
      tot += amp;
      x = x * 2.03 + 17.1;
      y = y * 2.03 + 9.7;
      amp *= 0.5;
    }
    return sum / tot;
  }

  // js/world/field.js
  function fieldKernel(air, nw, nh, lx, ly, D, P, hp, hf) {
    D.fill(1e9);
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
    D[s] = 0;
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
      const dc = D[c];
      if (dc > 95) break;
      const cx = c % nw, cy = c / nw | 0;
      for (let k = 0; k < 8; k++) {
        const x = cx + DX[k], y = cy + DY[k];
        if (x < 0 || y < 0 || x >= nw || y >= nh) continue;
        const n = y * nw + x;
        if (!air[n] && n !== s) continue;
        if (k >= 4 && (!air[cy * nw + x] || !air[y * nw + cx])) continue;
        const nd = dc + DC[k];
        if (nd < D[n]) {
          D[n] = nd;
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
      this.nw = this.gw >> 1;
      this.nh = this.gh >> 1;
    }
    // ---------- índices ----------
    // Toda la aritmética de direcciones está aquí: el resto del código pide un índice por coordenadas y nunca lo calcula.
    // Este mundo guarda el mapa entero en una sola rejilla; world/chunks.js cambia solo estas funciones para guardarlo por
    // trozos. -1: fuera del mapa o (allí) terreno sin cargar; no se puede ver, atravesar ni pisar.
    at(cx, cy) {
      return cx < 0 || cy < 0 || cx >= this.gw || cy >= this.gh ? -1 : cy * this.gw + cx;
    }
    idx(x, y) {
      return this.at(Math.floor(x * INV), Math.floor(y * INV));
    }
    cellX(i) {
      return i % this.gw;
    }
    cellY(i) {
      return i / this.gw | 0;
    }
    // número de celda válido en cualquier máquina y aunque el terreno se descargue
    gid(i) {
      return i;
    }
    fromGid(g) {
      return g;
    }
    // casillas de navegación (25 cm): cs y ns son los saltos de fila dentro de una zona contigua
    get cs() {
      return this.gw;
    }
    get ns() {
      return this.nw;
    }
    nat(x, y) {
      return x < 0 || y < 0 || x >= this.nw || y >= this.nh ? -1 : y * this.nw + x;
    }
    nx(n) {
      return n % this.nw;
    }
    ny(n) {
      return n / this.nw | 0;
    }
    navXY(n) {
      return [(this.nx(n) + 0.5) * 0.25, (this.ny(n) + 0.5) * 0.25];
    }
    // bloques de 1 m del plano grueso
    blk(n) {
      return ((n / this.nw | 0) >> 2) * this.cw + (n % this.nw >> 2);
    }
    bat(X, Y) {
      return X < 0 || Y < 0 || X >= this.cw || Y >= this.ch ? -1 : Y * this.cw + X;
    }
    blkX(b) {
      return b % this.cw;
    }
    blkY(b) {
      return b / this.cw | 0;
    }
    get nBlk() {
      return this.cw * this.ch;
    }
    loadedAt() {
      return true;
    }
    inMap(cx, cy) {
      return false;
    }
    // ¿celda del mapa que existe pero no está cargada?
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
      const dx = bx - ax, dy = by - ay;
      let cx = Math.floor(ax * INV), cy = Math.floor(ay * INV);
      const ex = Math.floor(bx * INV), ey = Math.floor(by * INV), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
      const tdx = dx !== 0 ? Math.abs(CELL / dx) : 1e9, tdy = dy !== 0 ? Math.abs(CELL / dy) : 1e9;
      let tmx = dx !== 0 ? (sx > 0 ? (cx + 1) * CELL - ax : ax - cx * CELL) / Math.abs(dx) : 1e9;
      let tmy = dy !== 0 ? (sy > 0 ? (cy + 1) * CELL - ay : ay - cy * CELL) / Math.abs(dy) : 1e9;
      let t0 = 0;
      const n = Math.abs(ex - cx) + Math.abs(ey - cy) + 2;
      for (let k = 0; k < n; k++) {
        const t1 = Math.min(tmx, tmy, 1);
        const i = this.at(cx, cy);
        if (i < 0) {
          cb(-1, t0, t1);
          return;
        }
        if (cb(i, t0, t1)) return;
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
    // vista entre dos puntos: lo que tapan los muros (losHard) y, además, el humo (haze lo pone sim/fires.js)
    los(ax, ay, az, bx, by, bz) {
      return (!this.haze || !this.haze(ax, ay, bx, by)) && this.losHard(ax, ay, az, bx, by, bz);
    }
    losHard(ax, ay, az, bx, by, bz) {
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
      let tr = 1, walls = 0, last = -1, lastMat = 0;
      const si = this.idx(ax, ay), ei = this.idx(bx, by);
      this.trace(ax, ay, bx, by, (i) => {
        if (i < 0) return true;
        if (i === si || i === ei) {
          last = 0;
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
          let acc = 0;
          for (let x = -R2; x < gw + R2; x++) {
            const xa = x + R2, xr = x - R2 - 1;
            if (xa < gw && xa >= 0) acc += S2[y * gw + xa];
            if (xr >= 0 && xr < gw) acc -= S2[y * gw + xr];
            if (x >= 0 && x < gw) tmp[y * gw + x] = acc / (2 * R2 + 1);
          }
        }
        for (let x = 0; x < gw; x++) {
          let acc = 0;
          for (let y = -R2; y < gh + R2; y++) {
            const ya = y + R2, yr = y - R2 - 1;
            if (ya < gh && ya >= 0) acc += tmp[ya * gw + x];
            if (yr >= 0 && yr < gh) acc -= tmp[yr * gw + x];
            if (y >= 0 && y < gh) S2[y * gw + x] = acc / (2 * R2 + 1);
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
    // una celda en el formato de las dos texturas del dibujo (columna y materiales), 4 bytes en cada una
    texel(i, H, M, o) {
      const f = this.flag[i], closed = f & F_CLOSED;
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
      M[o + 2] = this.bid[i] > 255 ? 0 : this.bid[i];
      M[o + 3] = this.dust[i];
    }
    pack(x0 = 0, y0 = 0, x1 = this.wm, y1 = this.hm) {
      const H = this.texHgt, M = this.texMat;
      this.rect(x0, y0, x1, y1, (i) => this.texel(i, H, M, i * 4));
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
      const nw = this.nw, nh = this.nh, cs = this.cs;
      if (!this.walk) this.allocNav();
      const a = Math.max(0, Math.floor(x0 * 4) - 1), b = Math.min(nw, Math.ceil(x1 * 4) + 1), c = Math.max(0, Math.floor(y0 * 4) - 1), d = Math.min(nh, Math.ceil(y1 * 4) + 1);
      let airOld = false;
      for (let y = c; y < d; y++) for (let x = a; x < b; x++) {
        const n = this.nat(x, y);
        if (n < 0) continue;
        const i0 = this.at(x * 2, y * 2);
        let w = 1, door = 0, air = 1;
        for (let k = 0; k < 4; k++) {
          const i = i0 + (k >> 1) * cs + (k & 1);
          if (this.flag[i] & F_DOOR) {
            door = 1;
            if (this.flag[i] & F_CLOSED) air = 0;
            continue;
          }
          if (this.block[i]) w = 0;
          const m = this.solidAt(i, 1.5);
          if (m) air = 0;
        }
        this.walk[n] = w;
        this.navDoor[n] = door;
        if (this.air[n] !== air) {
          this.air[n] = air;
          airOld = true;
        }
      }
      if (airOld) this.airMods.push([a / 4, c / 4, b / 4, d / 4]);
      (this._cq || (this._cq = [])).push([a - 1, c - 1, b + 1, d + 1]);
      this.erode(Math.max(1, a - 1), Math.max(1, c - 1), Math.min(nw - 1, b + 1), Math.min(nh - 1, d + 1));
    }
    allocNav() {
      const N = this.nw * this.nh;
      for (const k of ["walk", "nav", "air", "navDoor"]) this[k] = new Uint8Array(N);
    }
    // transitable de verdad: la casilla y las ocho de alrededor están libres (medio cuerpo de margen)
    erode(a, c, b, d) {
      const walk = this.walk, nav = this.nav;
      for (let y = c; y < d; y++) for (let x = a; x < b; x++) {
        const n = this.nat(x, y);
        if (n < 0) continue;
        let ok = walk[n];
        if (ok) for (let k = 0; k < 8 && ok; k++) {
          const m = this.nat(x + [-1, 0, 1, -1, 1, -1, 0, 1][k], y + [-1, -1, -1, 0, 0, 1, 1, 1][k]);
          if (m < 0 || !walk[m]) ok = 0;
        }
        nav[n] = ok;
      }
    }
    navCell(x, y) {
      return this.nat(clamp(Math.floor(x * 4), 0, this.nw - 1), clamp(Math.floor(y * 4), 0, this.nh - 1));
    }
    nearestNav(x, y, maxR = 10) {
      const cx = clamp(Math.floor(x * 4), 0, this.nw - 1), cy = clamp(Math.floor(y * 4), 0, this.nh - 1), n0 = this.nat(cx, cy);
      if (n0 >= 0 && this.nav[n0]) return n0;
      for (let r = 1; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const n = this.nat(cx + dx, cy + dy);
        if (n >= 0 && this.nav[n]) return n;
      }
      return -1;
    }
    navLine(a, b) {
      const LF = this.leafN, ok = (x, y) => {
        const n = this.nat(x, y);
        return n >= 0 && this.nav[n] && !(LF && LF[n]);
      };
      let x0 = this.nx(a), y0 = this.ny(a);
      const x1 = this.nx(b), y1 = this.ny(b);
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      for (let k = 0; k < 400; k++) {
        if (!ok(x0, y0)) return false;
        if (x0 === x1 && y0 === y1) return true;
        const e2 = 2 * err;
        if (e2 > -dy && e2 < dx) {
          if (!ok(x0 + sx, y0) || !ok(x0, y0 + sy)) return false;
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
      const nw = this.nw, nh = this.nh, ns = this.ns;
      this.cw = Math.ceil(nw / 4);
      this.ch = Math.ceil(nh / 4);
      const nav = this.nav, B = this.nBlk;
      if (!this.lab || this.lab.length !== nav.length) {
        const full = !this.lab, n = B * 8, k = n * 2;
        this.lab = new Uint8Array(nav.length);
        this.cD = new Uint8Array(B);
        this.cF = new Uint8Array(B);
        if (full || !this._cq) this._cq = [[0, 0, nw, nh]];
        this._cg = new Float32Array(n);
        this._cp = new Int32Array(n);
        this._cs = new Uint32Array(n);
        this._cc = new Uint32Array(n);
        this._cor = new Uint32Array(B);
        this._num = new Uint32Array(B);
        this._rem = new Float32Array(B);
        this._chp = new Int32Array(k);
        this._chf = new Float32Array(k);
        if (!full) this._cq = [[0, 0, nw, nh]];
      }
      const lab = this.lab, q = [];
      for (const [x0, y0, x1, y1] of this._cq) for (let Y = Math.max(0, y0 >> 2); Y < Math.min(this.ch, (y1 >> 2) + 1); Y++) for (let X = Math.max(0, x0 >> 2); X < Math.min(this.cw, (x1 >> 2) + 1); X++) {
        const bl = this.bat(X, Y);
        if (bl < 0) continue;
        const o = this.nat(X * 4, Y * 4), w = Math.min(4, nw - X * 4), h = Math.min(4, nh - Y * 4);
        let k = 0, d = 0, f = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const m = o + y * ns + x;
          lab[m] = 0;
          if (this.navDoor[m]) d = 1;
        }
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const m = o + y * ns + x;
          if (nav[m]) f++;
          if (!nav[m] || lab[m]) continue;
          lab[m] = ++k;
          q.push(x, y);
          while (q.length) {
            const cy = q.pop(), cx = q.pop(), c = o + cy * ns + cx;
            if (cx > 0 && nav[c - 1] && !lab[c - 1]) {
              lab[c - 1] = k;
              q.push(cx - 1, cy);
            }
            if (cx < w - 1 && nav[c + 1] && !lab[c + 1]) {
              lab[c + 1] = k;
              q.push(cx + 1, cy);
            }
            if (cy > 0 && nav[c - ns] && !lab[c - ns]) {
              lab[c - ns] = k;
              q.push(cx, cy - 1);
            }
            if (cy < h - 1 && nav[c + ns] && !lab[c + ns]) {
              lab[c + ns] = k;
              q.push(cx, cy + 1);
            }
          }
        }
        this.cD[bl] = d;
        this.cF[bl] = f === 16 ? 1 : 0;
      }
      this._cq.length = 0;
    }
    // ruta gruesa de t a s: marca un pasillo de ±2 m a su alrededor, numera sus bloques y apunta lo que falta desde cada uno.
    // false: no se puede llegar (por lo que hay cargado)
    corridor(s, t) {
      if (!this.lab || this._cq.length || this.lab.length !== this.nav.length) this.coarse();
      const ns = this.ns, lab = this.lab, F = this.cF, g = this._cg, par = this._cp, st = this._cs, cl = this._cc, hp = this._chp, hf = this._chf, stamp = this._stamp, C = (n) => this.blk(n) * 8 + lab[n] - 1, a = C(t), b = C(s), bx = this.blkX(b >> 3), by = this.blkY(b >> 3);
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
      const go = (c, m, cost) => link(c, C(m), cost), link = (c, n, cost) => {
        if (cl[n] === stamp) return;
        const ng = g[c] + cost + (this.cD[n >> 3] ? 0.4 : 0);
        if (st[n] === stamp && ng >= g[n]) return;
        st[n] = stamp;
        g[n] = ng;
        par[n] = c;
        const dx = Math.abs(this.blkX(n >> 3) - bx), dy = Math.abs(this.blkY(n >> 3) - by);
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
        const l = (c & 7) + 1, X = this.blkX(c >> 3), Y = this.blkY(c >> 3), x0 = X * 4, y0 = Y * 4, i0 = this.nat(x0, y0);
        if (F[c >> 3]) {
          const w2 = this.bat(X - 1, Y), e2 = this.bat(X + 1, Y), n = this.bat(X, Y - 1), o2 = this.bat(X, Y + 1), nw = this.bat(X - 1, Y - 1), ne = this.bat(X + 1, Y - 1), sw = this.bat(X - 1, Y + 1), se = this.bat(X + 1, Y + 1);
          if (w2 >= 0 && e2 >= 0 && n >= 0 && o2 >= 0 && nw >= 0 && ne >= 0 && sw >= 0 && se >= 0 && F[w2] && F[e2] && F[n] && F[o2] && F[nw] && F[ne] && F[sw] && F[se]) {
            link(c, w2 * 8, 1);
            link(c, e2 * 8, 1);
            link(c, n * 8, 1);
            link(c, o2 * 8, 1);
            link(c, nw * 8, 1.4142);
            link(c, ne * 8, 1.4142);
            link(c, sw * 8, 1.4142);
            link(c, se * 8, 1.4142);
            continue;
          }
        }
        const w = this.nat(x0 - 1, y0), e = this.nat(x0 + 4, y0), u = this.nat(x0, y0 - 1), o = this.nat(x0, y0 + 4);
        for (let k = 0; k < 4; k++) {
          if (w >= 0 && lab[i0 + k * ns] === l && lab[w + k * ns]) go(c, w + k * ns, 1);
          if (e >= 0 && lab[i0 + k * ns + 3] === l && lab[e + k * ns]) go(c, e + k * ns, 1);
          if (u >= 0 && lab[i0 + k] === l && lab[u + k]) go(c, u + k, 1);
          if (o >= 0 && lab[i0 + 3 * ns + k] === l && lab[o + k]) go(c, o + k, 1);
        }
        const dg = (m, h, v, x, y) => {
          if (lab[m] === l && lab[h] && lab[v]) {
            const q = this.nat(x, y);
            if (q >= 0 && lab[q]) go(c, q, 1.4142);
          }
        };
        if (w >= 0 && u >= 0) dg(i0, w, u, x0 - 1, y0 - 1);
        if (e >= 0 && u >= 0) dg(i0 + 3, e, u + 3, x0 + 4, y0 - 1);
        if (w >= 0 && o >= 0) dg(i0 + 3 * ns, w + 3 * ns, o, x0 - 1, y0 + 4);
        if (e >= 0 && o >= 0) dg(i0 + 3 * ns + 3, e + 3 * ns, o + 3, x0 + 4, y0 + 4);
      }
      if (!ok) return false;
      const cor = this._cor, rem = this._rem, num = this._num;
      let K = 0;
      this._bn = this._bn || [];
      const L = this._bn;
      for (let c = b; c !== -1; c = par[c]) {
        const x = this.blkX(c >> 3), y = this.blkY(c >> 3), r = g[c];
        for (let Y = y - 2; Y <= y + 2; Y++) for (let X = x - 2; X <= x + 2; X++) {
          const n = this.bat(X, Y);
          if (n < 0) continue;
          if (cor[n] !== stamp) {
            cor[n] = stamp;
            rem[n] = r;
            num[n] = K;
            L[K++] = n;
          } else if (r < rem[n]) rem[n] = r;
        }
      }
      this._bk = K;
      return true;
    }
    findPath(sx, sy, tx, ty) {
      this._stamp = (this._stamp || 0) + 1;
      const s = this.nearestNav(sx, sy, 6), t = this.nearestNav(tx, ty, 10);
      if (s < 0 || t < 0) return null;
      if (!this.corridor(s, t)) return null;
      const raw = this.search(s, t);
      if (!raw) return null;
      const out = [];
      let i = 0;
      while (i < raw.length - 1) {
        let j = raw.length - 1;
        while (j > i + 1 && !this.navLine(raw[i], raw[j])) j = Math.max(i + 1, j - Math.max(1, j - i >> 2));
        out.push(raw[j]);
        i = j;
      }
      return out.map((n) => this.navXY(n));
    }
    // A* en la rejilla fina, dentro del pasillo. Las tablas de trabajo van numeradas por bloque del pasillo: miden lo que la
    // ruta, no lo que el mapa
    search(s, t) {
      const K = this._bk, need = K * 16;
      if (!this._g || this._g.length < need) {
        const N = Math.max(65536, Math.ceil(need * 1.5));
        this._g = new Float32Array(N);
        this._p = new Int32Array(N);
        this._st = new Uint32Array(N);
        this._cl = new Uint32Array(N);
        this._hp = new Int32Array(N * 2);
        this._hf = new Float32Array(N * 2);
        this._bx = new Int32Array(N / 16 + 1);
        this._by = new Int32Array(N / 16 + 1);
      }
      const nav = this.nav, LF = this.leafN, door = this.navDoor, cor = this._cor, num = this._num, rem = this._rem, g = this._g, par = this._p, st = this._st, cl = this._cl, hp = this._hp, hf = this._hf, stamp = this._stamp, L = this._bn, BX = this._bx, BY = this._by;
      for (let k = 0; k < K; k++) {
        BX[k] = this.blkX(L[k]) * 4;
        BY[k] = this.blkY(L[k]) * 4;
      }
      const loc = (n, x, y) => num[this.blk(n)] * 16 + (y & 3) * 4 + (x & 3), txc = this.nx(t), tyc = this.ny(t);
      const H = (x, y, b) => {
        const dx = Math.abs(x - txc), dy = Math.abs(y - tyc);
        return Math.max((dx + dy + (1.4142 - 2) * Math.min(dx, dy)) * 1.15, rem[b] * 4.6);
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
      const sx = this.nx(s), sy = this.ny(s), ls = loc(s, sx, sy), lt = loc(t, txc, tyc);
      g[ls] = 0;
      st[ls] = stamp;
      par[ls] = -1;
      push(ls, H(sx, sy, this.blk(s)));
      const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DC = [1, 1, 1, 1, 1.4142, 1.4142, 1.4142, 1.4142];
      let found = false;
      while (hs > 0) {
        const c = pop();
        if (cl[c] === stamp) continue;
        cl[c] = stamp;
        if (c === lt) {
          found = true;
          break;
        }
        const cx = BX[c >> 4] + (c & 3), cy = BY[c >> 4] + (c >> 2 & 3);
        for (let k = 0; k < 8; k++) {
          const x = cx + DX[k], y = cy + DY[k], n = this.nat(x, y);
          if (n < 0 || !nav[n]) continue;
          const b = this.blk(n);
          if (cor[b] !== stamp) continue;
          const q = num[b] * 16 + (y & 3) * 4 + (x & 3);
          if (cl[q] === stamp) continue;
          if (k >= 4) {
            const h = this.nat(x, cy), v = this.nat(cx, y);
            if (h < 0 || v < 0 || !nav[h] || !nav[v]) continue;
          }
          const ng = g[c] + DC[k] + (door[n] ? 1.5 : 0) + (LF && LF[n] ? 10 : 0);
          if (st[q] !== stamp || ng < g[q]) {
            st[q] = stamp;
            g[q] = ng;
            par[q] = c;
            push(q, ng + H(x, y, b));
          }
        }
      }
      if (!found) return null;
      const raw = [];
      for (let c = lt; c !== -1; c = par[c]) raw.push(this.nat(BX[c >> 4] + (c & 3), BY[c >> 4] + (c >> 2 & 3)));
      return raw.reverse();
    }
    // ---------- campo acústico: distancias por el aire desde el oyente ----------
    // zona de aire que hace falta para un oyente: aquí, el mapa entero. fresh: copia que se puede ceder a otro hilo
    airWindow(lx, ly, fresh) {
      return { air: fresh ? this.air.slice() : this.air, nw: this.nw, nh: this.nh, x0: 0, y0: 0, v: this.airMods.length };
    }
    sameWindow() {
      return true;
    }
    soundField(lx, ly) {
      const V = this.airWindow(lx, ly), N = V.nw * V.nh;
      if (!this.sDist || this.sDist.length !== N) {
        this.sDist = new Float32Array(N);
        this.sPar = new Int32Array(N);
      }
      if (!this._sh || this._sh.length !== N * 2) {
        this._sh = new Int32Array(N * 2);
        this._shf = new Float32Array(N * 2);
      }
      fieldKernel(V.air, V.nw, V.nh, lx - V.x0 / 4, ly - V.y0 / 4, this.sDist, this.sPar, this._sh, this._shf);
      this.sWin = V;
      this.sfOrigin = [lx, ly];
    }
    // Camino del sonido desde una fuente: longitud por el aire y punto aparente (último hueco visible)
    soundPath(sx, sy) {
      if (!this.sDist) return null;
      const V = this.sWin, nw = V.nw, S2 = this.sDist, X = Math.floor(sx * 4) - V.x0, Y = Math.floor(sy * 4) - V.y0;
      if (X < -8 || Y < -8 || X > nw + 8 || Y > V.nh + 8) return null;
      let n = clamp(Y, 0, V.nh - 1) * nw + clamp(X, 0, nw - 1);
      if (S2[n] > 1e8) {
        let best = -1, bd = 1e9;
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
          const m = n + dy * nw + dx;
          if (m >= 0 && m < S2.length && S2[m] < bd) {
            bd = S2[m];
            best = m;
          }
        }
        if (best < 0 || bd > 1e8) return null;
        n = best;
      }
      const len = S2[n];
      const [lx, ly] = this.sfOrigin;
      let px = sx, py = sy, steps = 0;
      for (let m = n; m !== -1 && steps < 600; m = this.sPar[m], steps++) {
        const x = (m % nw + V.x0 + 0.5) * 0.25, y = ((m / nw | 0) + V.y0 + 0.5) * 0.25;
        if (steps % 3 === 0 && this.losHard(lx, ly, 1.5, x, y, 1.5)) {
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
    // obras de tierra y obstáculos de las posiciones enemigas
    berm: { w: 2.6, d: 1.05, h: 1.12, mat: SM.HESCO },
    trench: { w: 2.8, d: 1.5, h: 0, mat: 0 },
    hedgehog: { w: 1, d: 1, h: 1, mat: SM.STEEL, circle: 1 },
    wire: { w: 3, d: 0.8, h: 0.72, mat: SM.FENCE, hp: 90 },
    camo_net: { w: 6.4, d: 5.4, h: 0, mat: SM.AWNING, over: [2.5, 2.56, SM.FENCE, 0.9] },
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
    trash: { w: 1.4, d: 1, h: 0.22, mat: SM.CARDBOARD, mound: 0.95 },
    rubble: { w: 2.4, d: 1.8, h: 0.7, mat: SM.STONE, mound: 0.82 },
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
    sandpile: { w: 3, d: 2.4, h: 1, mat: SM.STONE, mound: 1 },
    gravel: { w: 2.6, d: 2.2, h: 0.8, mat: SM.STONE, mound: 1 },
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
    // instalaciones: aguantan balas, pero no una carga de demolición (demo)
    mast: { w: 1.1, d: 1.1, h: 9, mat: SM.STEEL, hp: 900, demo: 1 },
    ammo_dump: { w: 3.2, d: 2.2, h: 1.5, mat: SM.WOOD, hp: 900, demo: 1 },
    genset: { w: 3, d: 1.5, h: 1.7, mat: SM.STEEL, hp: 900, demo: 1, emitter: "generator" },
    fuel_tank: { w: 6.2, d: 6.2, h: 5.6, mat: SM.STEEL, circle: 1 },
    haybale: { w: 1.2, d: 0.9, h: 0.9, mat: SM.FABRIC },
    rocks: { w: 1.6, d: 1.2, h: 0.6, mat: SM.STONE, mound: 0.95 }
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
      else if (d.mound) {
        const c = Math.cos(inst.rot || 0), sn2 = Math.sin(inst.rot || 0);
        world.obb(inst.x, inst.y, w, dd, inst.rot, (i, x, y) => {
          const px = (x + 0.5) / 8 - inst.x, py = (y + 0.5) / 8 - inst.y, q = Math.hypot((px * c + py * sn2) / (w / 2), (-px * sn2 + py * c) / (dd / 2)) / d.mound, z = h * (1 - q * q) * (d.mound === 1 ? 1 : 0.86 + 0.07 * ((x * 7 + y * 13) % 5));
          if (z > 0.06) {
            world._prop(i, z, d.mat);
            rec(i);
          }
        });
      } else world.obb(inst.x, inst.y, w, dd, inst.rot, (i) => {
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
  var onSide = (rr, r, s) => Math.abs(s === "n" ? rr[1] - r[1] : s === "s" ? rr[3] - r[3] : s === "w" ? rr[0] - r[0] : rr[2] - r[2]) < 0.01;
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
  function buildProcedural(world, seed, opt = {}) {
    seed = seed >>> 0;
    const TOWN2 = !!opt.town;
    const W = world, R2 = new RNG((seed ^ 1540483477) >>> 0 || 7);
    const out = { props: [], doors: [], lights: [], emitters: [], spawns: [], marks: [], emplacements: [], labels: [], start: null, seed, name: sectorName(seed), zones: [], dbg: { rooms: [] } };
    const KEEP2 = [];
    const P = (type, x, y, rot = 0, o = {}) => {
      const inst = placeProp(W, Object.assign({ type, x, y, rot, v: R2.int(0, 999) }, o));
      out.props.push(inst);
      return inst;
    };
    const L = (x, y, z, r, color, int, o = {}) => out.lights.push(Object.assign({ x, y, z, r, color, int }, o));
    const E = (key, x, y, gain = 1) => out.emitters.push({ key, x, y, gain });
    const M = (type, x, y, w = 1, h = 1, rot = 0, o = {}) => out.marks.push(Object.assign({ type, x, y, w, h, rot }, o));
    const wallSeg = (x0, y0, x1, y1, h, mat, pal) => W.solid(x0, y0, x1, y1, h, mat, pal);
    const foot = (type, x, y, rot, o = {}) => {
      const d = CAT[type], s = o.scale || 1, w = (o.w || d.w) * s, dd = (o.d || d.d) * s;
      const c = Math.abs(Math.cos(rot)), si = Math.abs(Math.sin(rot));
      const hx2 = (w * c + dd * si) / 2, hy = (w * si + dd * c) / 2;
      return [x - hx2, y - hy, x + hx2, y + hy];
    };
    const areaFree = (r) => {
      if (r[0] < 0.3 || r[1] < 0.3 || r[2] > W.wm - 0.3 || r[3] > W.hm - 0.3) return false;
      for (const k of KEEP2) if (hit(r, k)) return false;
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
        const f = foot(type, 0, 0, rot, o), hx2 = f[2], hy = f[3];
        if (r[2] - r[0] < 2 * hx2 + 0.2 || r[3] - r[1] < 2 * hy + 0.2) return k;
        if (tryP(type, R2.range(r[0] + hx2 + 0.1, r[2] - hx2 - 0.1), R2.range(r[1] + hy + 0.1, r[3] - hy - 0.1), rot, typeof o === "function" ? o() : o)) k++;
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
      KEEP2.push(o === "h" ? [x - a, y - p, x + a, y + p] : [x - p, y - a, x + p, y + a]);
    };
    const keepWin = (x, y, o, w) => {
      const a = w / 2 + 0.25, p = 0.95;
      KEEP2.push(o === "h" ? [x - a, y - p, x + a, y + p] : [x - p, y - a, x + p, y + a]);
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
      KEEP2.push([x - ring - 0.6, y - ring - 0.6, x + ring + 0.6, y + ring + 0.6]);
      return id;
    };
    const hx = (x0, y0, x1, y1) => {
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
      const D = vertF ? r[3] - r[1] : r[2] - r[0], Lw = vertF ? r[2] - r[0] : r[3] - r[1];
      let ent = -1, hall = -1;
      if (kind === "apt" && D >= 9 && Lw >= 9) {
        const cw = 2, mid = sn((vertF ? r[0] + r[2] : r[1] + r[3]) / 2 - cw / 2);
        const C = vertF ? [mid, r[1], mid + cw, r[3]] : [r[0], mid, r[2], mid + cw];
        rooms.push({ r: C, type: "hall" });
        hall = ent = 0;
        const A = vertF ? [r[0], r[1], mid, r[3]] : [r[0], r[1], r[2], mid], B = vertF ? [mid + cw, r[1], r[2], r[3]] : [r[0], mid + cw, r[2], r[3]];
        for (const side of [A, B]) for (const q of strip(side, !vertF, 3.2, 5.6)) rooms.push({ r: q });
      } else if ((kind === "shop" || kind === "garage") && D >= 7.5) {
        const sd = sn(Math.min(D - 3, kind === "garage" ? R2.range(7, 9) : R2.range(5, 6.5)));
        const F = front === "s" ? [r[0], r[3] - sd, r[2], r[3]] : front === "n" ? [r[0], r[1], r[2], r[1] + sd] : front === "w" ? [r[0], r[1], r[0] + sd, r[3]] : [r[2] - sd, r[1], r[2], r[3]];
        const Bk = front === "s" ? [r[0], r[1], r[2], r[3] - sd] : front === "n" ? [r[0], r[1] + sd, r[2], r[3]] : front === "w" ? [r[0] + sd, r[1], r[2], r[3]] : [r[0], r[1], r[2] - sd, r[3]];
        rooms.push({ r: F, type: kind });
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
    const PLANS = [];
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
      PLANS.push(pl);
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
      const add = (type, x, y, rot, o, rect, extra = {}) => {
        const it = Object.assign({ type, x, y, rot, o, rect, solid: CAT[type].h > 0 }, extra);
        items.push(it);
        return it;
      };
      function wall2(type, o = {}, mode = "wall", clear = 0, sides = null, fit = null) {
        const d = CAT[type];
        for (const s of shuffle(sides || SIDES)) {
          const g = s === "n" || s === "s" ? [I[0], I[2]] : [I[1], I[3]], wallLen = g[1] - g[0];
          const lens = fit ? [] : [o.w || d.w];
          if (fit) for (let Lx = Math.min(fit[1], wallLen - 0.4); Lx >= fit[0]; Lx -= 0.4) lens.push(sn(Lx, 0.1));
          for (const len of lens) {
            const oo = fit ? Object.assign({}, o, { w: len }) : o, ww = oo.w || d.w, dd = oo.d || d.d;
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
              return add(type, x, y, mode === "wall" ? rotWall(s) : rotHead(s), oo, rc, { clear: cl, side: s });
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
            return add(type, x, y, r0, o, rc);
          }
          if (blocked(grow(rc, 0.45))) continue;
          return add(type, x, y, r0, o, rc);
        }
        return null;
      }
      function loose2(type, n, o = {}) {
        let c = 0;
        for (let k = 0; k < n * 10 && c < n; k++) {
          const rot = R2.pick([0, Math.PI / 2, R2.range(-0.3, 0.3)]);
          const f = foot(type, 0, 0, rot, o);
          if (w < 2 * f[2] + 0.2 || h < 2 * f[3] + 0.2) continue;
          const x = R2.range(I[0] + f[2] + 0.05, I[2] - f[2] - 0.05), y = R2.range(I[1] + f[3] + 0.05, I[3] - f[3] - 0.05);
          const rc = foot(type, x, y, rot, o);
          if (blocked(grow(rc, 0.08))) continue;
          add(type, x, y, rot, o, rc);
          c++;
        }
        return c;
      }
      function table(tw, td, extra = {}) {
        const t = center("table", Object.assign({ w: tw, d: td }, extra));
        if (!t) return null;
        const horiz = Math.abs(Math.cos(t.rot)) > 0.5;
        const spots = horiz ? [[-tw / 4, td / 2 + 0.3, -Math.PI / 2], [tw / 4, -td / 2 - 0.3, Math.PI / 2], [tw / 4, td / 2 + 0.3, -Math.PI / 2]] : [[td / 2 + 0.3, -tw / 4, Math.PI], [-td / 2 - 0.3, tw / 4, 0]];
        for (const [dx, dy, a] of spots) {
          const x = t.x + dx, y = t.y + dy, rc = foot("chair", x, y, 0);
          if (!blocked(rc)) add("chair", x, y, a + Math.PI / 2, {}, rc);
        }
        return t;
      }
      const mil = st.mil || rm.type === "militia" || rm.type === "command";
      const rug = () => {
        if (w > 2.6 && h > 2.2) center("rug", { w: sn(Math.min(3.6, w - 1.2), 0.2), d: sn(Math.min(2.6, h - 1.2), 0.2) }, w >= h ? 0 : Math.PI / 2, 0.2);
      };
      switch (rm.type) {
        case "living":
          rug();
          wall2("cushions", {}, "wall", 0, null, [1.8, 4.2]);
          if (R2.chance(0.6)) wall2("cushions", {}, "wall", 0, null, [1.6, 3.2]);
          else wall2("sofa", {}, "wall", 0.4);
          center("low_table", {}, null, 0.1);
          wall2("tv", {}, "wall", 0.5);
          if (R2.chance(0.4)) wall2("armchair");
          if (R2.chance(0.3)) wall2("shelf", {}, "wall", 0.4);
          break;
        case "bedroom":
          wall2("bed", {}, "head", 0.3);
          if (R2.chance(0.5)) wall2(R2.pick(["bed", "mattress"]), {}, "head", 0.2);
          wall2("wardrobe", {}, "wall", 0.6);
          if (R2.chance(0.5)) rug();
          if (R2.chance(0.4)) loose2("bags", 1);
          break;
        case "kitchen":
          wall2("counter", { kitchen: 1 }, "wall", 0.7, null, [1.8, 3.6]);
          wall2("fridge", {}, "wall", 0.6);
          if (w > 2.8 && h > 2.8) table(sn(Math.min(1.6, w - 1.8), 0.2), 0.8);
          if (R2.chance(0.7)) wall2("gascyl");
          if (R2.chance(0.4)) wall2("shelf", {}, "wall", 0.4);
          break;
        case "storage": {
          const n = Math.min(6, Math.round(w * h / 4));
          wall2("shelf", {}, "wall", 0.4);
          for (let k = 0; k < n; k++) wall2(R2.pick(["crate", "crate_s", "boxes", "barrel", "bags", "crate", "tires"]), {}, "wall");
          if (mil) {
            wall2("ammo");
            wall2("ammo");
          }
          break;
        }
        case "hall":
          if (R2.chance(0.4)) wall2("shelf", { w: 0.8 }, "wall", 0.5);
          if (R2.chance(0.3)) wall2("crate_s");
          break;
        case "shop": {
          const s0 = OPP[pl.front];
          wall2("shop_counter", {}, "wall", 0.8, [s0], [1.6, 3]) || wall2("shop_counter", {}, "wall", 0.8, null, [1.6, 3]);
          wall2("shop_shelf", {}, "wall", 0.9, null, [1.8, 4.2]);
          wall2("shop_shelf", {}, "wall", 0.9, null, [1.6, 3.6]);
          wall2("fridge", {}, "wall", 0.6);
          loose2(R2.pick(["boxes", "crate_s"]), 2);
          if (R2.chance(0.4)) {
            const t = center("table_p", {}, 0, 0.5);
            if (t) for (const a of [0.3, 3.3]) loose2("chair_p", 1);
          }
          break;
        }
        case "command":
          table(sn(Math.min(2.2, w - 1.8), 0.2), 1, { maps: 1 });
          wall2("radio_desk", { w: 1.4 }, "wall", 0.6);
          wall2("ammo");
          wall2("ammo");
          wall2("cabinet", {}, "wall", 0.5);
          E("radio", (I[0] + I[2]) / 2, (I[1] + I[3]) / 2, 0.5);
          break;
        case "militia":
          for (let k = 0; k < 4; k++) wall2("mattress", {}, "head", 0.15);
          wall2("ammo");
          if (R2.chance(0.6)) wall2("ammo");
          rug();
          loose2("bags", 1);
          break;
        case "bunk":
          for (let k = 0; k < 4; k++) wall2("bunk", {}, "head", 0.4);
          wall2("cabinet", {}, "wall", 0.5);
          wall2("cabinet", {}, "wall", 0.5);
          break;
        case "office":
          wall2("desk", {}, "wall", 0.8);
          {
            const dk = items[items.length - 1];
            if (dk && dk.type === "desk") {
              const [nx, ny] = NRM[OPP[dk.side]];
              const x = dk.x + nx * 0.75, y = dk.y + ny * 0.75, rc = foot("office_chair", x, y, 0);
              if (!blocked(rc)) add("office_chair", x, y, 0, {}, rc);
            }
          }
          wall2("cabinet", {}, "wall", 0.5);
          wall2("shelf", {}, "wall", 0.4);
          if (mil) wall2("ammo");
          break;
        case "garage":
          if (w > 5.4 && h > 4) center(R2.chance(0.5) ? "car_sedan" : "lift", { color: R2.int(0, 6), hood: 1 }, w >= h ? 0 : Math.PI / 2, 0.15);
          wall2("workbench", {}, "wall", 0.7, null, [1.4, 3]);
          wall2("toolchest", {}, "wall", 0.5);
          wall2("tires");
          wall2("tires");
          wall2("barrel");
          loose2("engine_block", 1);
          break;
        case "stable":
          loose2("haybale", 3);
          wall2("crate");
          wall2("bags");
          wall2("gascyl");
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
    const AY = opt.ay ?? sn(R2.range(40, 86));
    const av0 = AY - 7.5, av1 = AY + 7.5, X_DEP = TOWN2 ? W.wm : 176;
    const xs = [];
    {
      const want2 = R2.int(2, 3);
      for (let t = 0; t < 200 && xs.length < want2; t++) {
        const x = sn(R2.range(22, TOWN2 ? Math.max(23, W.wm - 22) : 156));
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
    const mkBlock = (r, sides, lane2, half) => {
      const B = { r: r.map((v) => sn(v)), sides, lane: lane2, half };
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
    if (opt.themes) for (const [k, H] of [[0, "N"], [1, "S"]]) {
      const b = free().filter((q) => q.half === H).sort((p, q) => q.w * q.h - p.w * p.h)[0];
      if (b && opt.themes[k]) {
        b.theme = opt.themes[k];
        carve(b, b.theme);
      }
    }
    if (!opt.themes) {
      take(free().filter((b) => b.av && b.cx > 70 && b.min >= 14 && b.w >= 18).sort((a, b) => Math.abs(a.cx - 120) - Math.abs(b.cx - 120))[0], "checkpoint");
      take(shuffle(free().filter((b) => b.min >= 24 && b.cx < 80).sort((a, b) => a.cx - b.cx).slice(0, 2))[0] || free().filter((b) => b.min >= 22).sort((a, b) => a.cx - b.cx)[0], "compound");
      take(shuffle(free().filter((b) => b.min >= 22 && !b.av))[0] || shuffle(free().filter((b) => b.min >= 22))[0], "industrial");
      if (R2.chance(0.85)) take(shuffle(free().filter((b) => b.av && b.min >= 20 && b.cx > 50))[0], "gas");
    }
    for (const b of free()) if (b.cx > 132 && !b.av && b.min >= 11) b.theme = "farm";
    for (const b of free()) if (b.min < 11) b.theme = "park";
    if (R2.chance(0.75)) take(shuffle(free().filter((b) => b.min >= 16 && b.min < 40))[0], "construction");
    for (const b of free()) b.theme = b.av ? "commercial" : "residential";
    function frame(rc, f) {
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
      PLANS.push({ r: rc, rooms: [{ r: rc, yard: true }], posts: [], t });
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
    function lotRow(fr0, v0, v1, kinds, opt2 = {}) {
      const fr = opt2.frontAt ? Object.assign({}, fr0, { rect: (u0, a, u1, b) => fr0.rect(u0, v1 - b, u1, v1 - a), pt: (u2, v) => fr0.pt(u2, v1 - v), F: fr0.B, B: fr0.F }) : fr0;
      const res = [];
      let u = 0.5, prevAbut = false;
      const Lr = fr.L - 0.5;
      while (Lr - u >= 6) {
        let lw = sn(R2.range(opt2.minW || 8, opt2.maxW || 13));
        if (Lr - u - lw < 6) lw = sn(Lr - u, 0.5);
        if (lw < 6) break;
        const alley = Lr - u - lw > 9 && R2.chance(opt2.alley ?? 0.35) ? 2.5 : 0, rowD = v1 - v0;
        const blind = [];
        if (prevAbut) blind.push(fr.l);
        if (!alley && Lr - u - lw >= 6) blind.push(fr.r);
        const kind = R2.pick(kinds), vacant = !opt2.noVacant && R2.chance(0.08);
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
        const ruin = kind === "house" && R2.chance(opt2.ruin ?? 0.1);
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
        const st = Object.assign(STYLE(), { name: opt2.name || "Casa", ruin, noRoof: ruin, mil: opt2.mil && R2.chance(0.5) });
        raise(pl, st);
        if (ruin) ruinate(pl);
        if (yard) {
          const crc = fr.rect(u, v0 + setb + bd, u + lw, v1);
          const gate = alley && R2.chance(0.6) ? fr.r : opt2.backStreet ? fr.B : prevAbut === false && u > 1 && R2.chance(0.5) ? fr.l : null;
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
      const f = frontOf(b), fr = frame(b.r, f), sq = cellName();
      const backT = b.sides[OPP[f]], backOK = backT === "st" || backT === "av" || backT === "lane", two = fr.D >= (backOK ? 27 : 31);
      const d1 = two ? sn(backOK ? fr.D / 2 : Math.min(15, (fr.D - 4) / 2)) : fr.D;
      const row1 = lotRow(fr, 0, d1, ["house", "house", "house", "apt"], { backStreet: !two && backOK, mil: true });
      let row2 = [];
      if (two && backOK) {
        const fb = frame(b.r, OPP[f]);
        row2 = lotRow(fb, 0, fr.D - d1, ["house", "house", "apt"], { mil: true });
      } else if (two) {
        const a = fr.rect(0, d1, fr.L, d1 + 4);
        W.ground(a[0], a[1], a[2], a[3], GM.DIRT, 1);
        KEEP2.push(a);
        for (let k = 0; k < 4; k++) M("stain", R2.range(a[0], a[2]), R2.range(a[1], a[3]), R2.range(0.6, 1.6), R2.range(0.5, 1.2), R2.range(0, 3));
        const fa = Object.assign({}, fr, { rect: (u0, v0, u1, v1) => fr.rect(u0, d1 + 4 + v0, u1, d1 + 4 + v1), pt: (u, v) => fr.pt(u, d1 + 4 + v), F: fr.B, B: fr.F });
        const fb = frame(b.r, OPP[f]);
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
      const f = b.av, fr = frame(b.r, f), sq = cellName();
      const sd = sn(Math.min(fr.D - 1, R2.range(9.5, 12)));
      const shops = lotRow(fr, 0, sd, ["shop"], { minW: 6.5, maxW: 8.5, alley: 0.12, noVacant: true, name: "Tienda" });
      for (const pl of shops) {
        const g = seg(pl.r, f), [nx, ny] = NRM[f];
        const wd = g.b - g.a - 0.4;
        P("awning", g.o === "h" ? (g.a + g.b) / 2 : g.c + nx * 0.95, g.o === "h" ? g.c + ny * 0.95 : (g.a + g.b) / 2, f === "s" || f === "n" ? 0 : Math.PI / 2, { w: wd, d: 1.75, col: R2.int(0, 2) });
      }
      let back = [];
      if (fr.D - sd >= 12) {
        const fb = frame(b.r, OPP[f]);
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
            hx(q.a, q.c - 0.5, gap0, q.c + 0.5);
            hx(gap1, q.c - 0.5, q.b, q.c + 0.5);
          } else {
            hx(q.c - 0.5, q.a, q.c + 0.5, gap0);
            hx(q.c - 0.5, gap1, q.c + 0.5, q.b);
          }
        } else if (q.o === "h") hx(q.a, q.c - 0.5, q.b, q.c + 0.5);
        else hx(q.c - 0.5, q.a, q.c + 0.5, q.b);
      }
      KEEP2.push(g.o === "h" ? [gap0, g.c - 3, gap1, g.c + 3] : [g.c - 3, gap0, g.c + 3, gap1]);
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
      const fr = frame(r, f), vw = sn(Math.min(26, fr.L - 12)), vd = sn(Math.min(14, fr.D - 16)), u0 = sn((fr.L - vw) / 2), v0 = sn(fr.D - vd - 4);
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
      const f = frontOf(b), r = grow(b.r, -1), sq = cellName(), iw = 0.3, ih = 2.8;
      W.ground(r[0], r[1], r[2], r[3], GM.SLAB, 0);
      const g = seg(r, f), gp = sn(g.a + (g.b - g.a) * R2.range(0.25, 0.75)), gw = 6;
      for (const s of SIDES) {
        const q = seg(r, s);
        const pieces = s === f ? [[q.a, gp - gw / 2], [gp + gw / 2, q.b]] : [[q.a, q.b]];
        for (const [a, c] of pieces) if (q.o === "h") wallSeg(a, q.c - iw / 2, c, q.c + iw / 2, ih, SM.BLOCK, 7);
        else wallSeg(q.c - iw / 2, a, q.c + iw / 2, c, ih, SM.BLOCK, 7);
      }
      KEEP2.push(g.o === "h" ? [gp - gw / 2, g.c - 4, gp + gw / 2, g.c + 4] : [g.c - 4, gp - gw / 2, g.c + 4, gp + gw / 2]);
      const fr = frame(r, f), nw2 = sn(Math.min(26, fr.L * 0.6)), nd = sn(Math.min(20, fr.D - 9)), u0 = sn(fr.L - nw2 - 1.5 > gp - (f === "w" || f === "e" ? r[1] : r[0]) ? fr.L - nw2 - 1.5 : 1.5), v0 = sn(fr.D - nd - 1.5);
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
      PLANS.push({ r: N, rooms: [{ r: N }], posts: [] });
      furnish(npl, off, { mil: true });
      const hall = grow(N, -0.13), rack = CAT.rack, horiz = hall[2] - hall[0] >= hall[3] - hall[1];
      const okR = (rc) => !hit(rc, grow(Orc, 1)) && !KEEP2.some((k) => hit(rc, k)) && inside(rc, hall);
      const mainAisle = pg.o === "h" ? [op - 2.6, hall[1], op + 2.6, hall[3]] : [hall[0], op - 2.6, hall[2], op + 2.6];
      for (let a = (horiz ? hall[1] : hall[0]) + 2.6; a < (horiz ? hall[3] : hall[2]) - 2.2; a += 3.6) for (let c = (horiz ? hall[0] : hall[1]) + 2.4; c < (horiz ? hall[2] : hall[3]) - 2.4; c += rack.w + 0.15) {
        const x = horiz ? c : a, y = horiz ? a : c, rc = foot("rack", x, y, horiz ? 0 : Math.PI / 2);
        if (!okR(grow(rc, 0.4)) || hit(rc, mainAisle)) continue;
        P("rack", x, y, horiz ? 0 : Math.PI / 2, { goods: R2.int(0, 3) });
        KEEP2.push(rc);
      }
      KEEP2.push(mainAisle);
      if (horiz) {
        KEEP2.push([hall[0] + 0.7, hall[1], hall[0] + 2.35, hall[3]], [hall[2] - 2.35, hall[1], hall[2] - 0.7, hall[3]]);
      } else {
        KEEP2.push([hall[0], hall[1] + 0.7, hall[2], hall[1] + 2.35], [hall[0], hall[3] - 2.35, hall[2], hall[3] - 0.7]);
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
      const f = b.av, fr = frame(b.r, f), sq = cellName();
      W.ground(b.r[0], b.r[1], b.r[2], b.r[3], GM.SLAB, 1);
      const cu = sn(R2.range(2, Math.max(2.5, fr.L - 16))), C = fr.rect(cu, 2, cu + 12, 9.5), cx = (C[0] + C[2]) / 2, cy = (C[1] + C[3]) / 2;
      for (const [x, y] of [[C[0] + 0.8, C[1] + 0.8], [C[2] - 0.8, C[1] + 0.8], [C[0] + 0.8, C[3] - 0.8], [C[2] - 0.8, C[3] - 0.8]]) W.solid(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 4.8, SM.CONCRETE, 3);
      const isl = f === "s" || f === "n" ? [cx - 3.5, cy - 0.7, cx + 3.5, cy + 0.7] : [cx - 0.7, cy - 3.5, cx + 0.7, cy + 3.5];
      W.ground(...isl, GM.CURB, 2);
      W.prop(...isl, 0.15, SM.STONE);
      const canopy = W.addBuilding({ roof: 3, tint: 0, name: "Marquesina" });
      bCount++;
      W.roof(canopy, C[0], C[1], C[2], C[3], 4.8, 0);
      for (const k of [-1.5, 1.5]) P("pump", f === "s" || f === "n" ? cx + k : cx, f === "s" || f === "n" ? cy : cy + k, f === "s" || f === "n" ? 0 : Math.PI / 2);
      for (const [x, y] of [[C[0] + 3, C[1] + 2], [C[2] - 3, C[3] - 2]]) L(x, y, 4.6, 10, [0.9, 0.97, 1], 1.2, { night: 1, kind: "tube", bid: canopy });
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
      if (R2.chance(0.6)) scatter(grow(C, -0.8), "car_sedan", 1, { color: R2.int(0, 6) }, () => f === "s" || f === "n" ? 0 : Math.PI / 2);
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
      KEEP2.push(g.o === "h" ? [gp - gw / 2, g.c - 3, gp + gw / 2, g.c + 3] : [g.c - 3, gp - gw / 2, g.c + 3, gp + gw / 2]);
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
      const x = R2.range(4, 148), lane2 = R2.pick([-2.4, 2.4]);
      if (gapX(x)) continue;
      const t2 = R2.pick(["car_sedan", "car_sedan", "car_suv", "car_pickup", "car_wreck", "car_van"]);
      tryP(t2, x, AY + lane2 + R2.range(-0.4, 0.4), (lane2 < 0 ? Math.PI : 0) + R2.range(-0.15, 0.15), { color: R2.int(0, 6), crashed: R2.chance(0.2) ? 1 : 0 });
    }
    for (const c of xs) for (let k = 0; k < 3; k++) {
      const y = R2.chance(0.5) && c.n ? R2.range(4, av0 - 10) : c.s ? R2.range(av1 + 10, W.hm - 4) : null;
      if (y === null) continue;
      tryP(R2.pick(["car_sedan", "car_wreck", "car_van"]), c.x + R2.pick([-1.9, 1.9]), y, Math.PI / 2 + R2.range(-0.08, 0.08), { color: R2.int(0, 6) });
    }
    for (let k = 0; k < 8; k++) tryP(R2.pick(["trash", "trash", "tires", "jersey", "dumpster"]), R2.range(3, X_DEP - 3), R2.pick([AY - 6.4, AY + 6.4]), R2.range(0, 3));
    if (!TOWN2) {
      const bx = 152;
      P("bus_wreck", bx, AY + 1.6, 0.33);
      P("container", bx + 6.4, AY - 2.5, -0.28, { col: 1 });
      P("jersey", bx - 6.2, AY - 2.6, 0.5);
      P("jersey", bx + 10.5, AY + 2.4, -0.4);
      P("tires", bx + 3.6, AY - 1.6);
      P("tires", bx + 4.3, AY - 1);
      M("stain", bx, AY + 1.6, 10, 4, 0.33);
    }
    if (TOWN2) {
      out.start = { x: W.wm - 2, y: AY + 0.6, dir: Math.PI };
      out.streets = xs.map((c) => ({ x: c.x, n: c.n, s: c.s }));
    } else {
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
    const BUDGET = opt.budget ?? 56;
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
    for (const pl of PLANS) {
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
              let wall2 = true;
              W.rect(x - 0.05, y - 0.05, x + 0.05, y + 0.05, (i) => {
                if (W.top[i] < 2) wall2 = false;
              });
              if (!wall2) continue;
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
      return (TOWN2 || d >= 55 && !(d < 115 && W.los(s.x, s.y, 1.5, st0.x, st0.y, 1.5))) && (s.mount !== void 0 || reach(s.x, s.y, 8));
    });
    out.blocks = blocks.map((b) => ({ r: b.r, theme: b.theme }));
    out.plans = PLANS;
    out.keep = KEEP2;
    return out;
  }

  // js/world/chunks.js
  var CH_M = 64;
  var CH_C = 512;
  var CH_N = 256;
  var CELLS = CH_C * CH_C;
  var NAVS = CH_N * CH_N;
  var BLKS = 64 * 64;

  // js/world/milicia.js
  var KEEP = { recluta: 0.3, veterano: 0.45, elite: 1 };
  function thin(spawns, diff2) {
    const keep = KEEP[diff2] ?? 0.45;
    if (keep >= 1) return spawns;
    const cells = {};
    for (const s of spawns) (cells[s.sq] = cells[s.sq] || []).push(s);
    const out = [];
    for (const k in cells) {
      const L = cells[k], n = Math.max(1, Math.round(L.length * keep));
      const ord = L.filter((s) => s.role === "leader").concat(L.filter((s) => s.role !== "leader"));
      out.push(...ord.slice(0, n));
    }
    return spawns.filter((s) => out.includes(s));
  }
  function regroup(spawns) {
    const C = /* @__PURE__ */ new Map();
    for (const s of spawns) {
      if (!C.has(s.sq)) C.set(s.sq, []);
      C.get(s.sq).push(s);
    }
    const mid = (L) => [L.reduce((q, s) => q + s.x, 0) / L.length, L.reduce((q, s) => q + s.y, 0) / L.length], ok = (L) => !L.some((s) => s.st === "patrol" || s.route);
    for (let pass = 0; pass < 3; pass++) for (const [k, L] of [...C].sort((a, b) => a[1].length - b[1].length || (a[0] < b[0] ? -1 : 1))) {
      if (!C.has(k) || L.length > 2 || !ok(L)) continue;
      const [x, y] = mid(L);
      let b = null;
      for (const [q, M] of C) {
        if (q === k || M.length + L.length > 5 || !ok(M)) continue;
        const [u, v] = mid(M), d = Math.hypot(u - x, v - y);
        if (M.every((p) => L.every((q2) => Math.hypot(p.x - q2.x, p.y - q2.y) < 36)) && d < 34 && (!b || d < b.d)) b = { d, q, M };
      }
      if (!b) continue;
      for (const s of L) {
        s.sq = b.q;
        if (s.role === "leader") delete s.role;
        b.M.push(s);
      }
      C.delete(k);
    }
  }
  function arm(spawns) {
    regroup(spawns);
    const bySq = {};
    for (const s of spawns) (bySq[s.sq] = bySq[s.sq] || []).push(s);
    for (const k in bySq) {
      const L = bySq[k];
      if (!L.some((s) => s.role === "leader")) {
        const c = L.find((s) => s.mount === void 0 && s.wpn !== "pkm" && s.wpn !== "svd");
        if (c) c.role = "leader";
      }
    }
    for (const k in bySq) {
      const L = bySq[k].filter((s) => s.mount === void 0 && !s.role && (s.wpn === "akm" || s.wpn === "ak74"));
      if (bySq[k].length >= 3 && L[0] && !bySq[k].some((s) => s.wpn === "pkm" && s.mount === void 0)) {
        L[0].wpn = bySq[k].length >= 4 ? "pkm" : "rpk";
        L[0].role = "gunner";
      }
      if (bySq[k].length >= 5 && L[1]) {
        L[1].role = "rpg";
        L[1].wpn = "akm";
        L[1].extra = "rpg7";
      }
    }
    return spawns;
  }

  // js/world/territory.js
  var G = 16;
  var T_W = 3;
  var T_H = 2;
  var mix = (a, b) => Math.imul(a ^ Math.imul(b + 40503, 2654435761), 1597334677) >>> 0;
  var cross = (a, b, m = 0) => a[0] - m < b[2] && b[0] - m < a[2] && a[1] - m < b[3] && b[1] - m < a[3];
  var segD = (s, x, y) => {
    const dx = s.bx - s.ax, dy = s.by - s.ay, t = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(x - s.ax - dx * t, y - s.ay - dy * t);
  };
  var Territory = class {
    constructor(seed, size = 1024) {
      this.seed = seed >>> 0;
      this.size = size;
      this.C = size / CH_M;
      const R2 = new RNG(mix(this.seed, 77));
      this.sites = [];
      this.placeSites(R2);
      this.placeWadi(R2);
      this.buildRoads(R2);
      this.placeFields(R2);
      this.placePosts(R2);
      this.placeWar(new RNG(mix(this.seed, 991)));
      this.index();
      this.placeForts(new RNG(mix(this.seed, 1291)));
      const e = this.exits.e;
      this.start = { x: e.x - 6, y: e.y + 0.6, dir: Math.PI };
      this.name = "Territorio " + sectorName(this.seed).replace(/^\S+ /, "");
    }
    placeSites(R2) {
      const C = this.C, area = (this.size / 1e3) ** 2, nT = Math.max(1, Math.round(area * 1.9)), nV = Math.round(area * 4.5);
      let id = 1;
      const put = (w, h, kind, gap) => {
        for (let t = 0; t < 400; t++) {
          const cx = R2.int(1, C - w - 2), cy = R2.int(1, C - h - 1), r = [cx, cy, cx + w, cy + h];
          if (this.sites.some((s) => cross(r, s.c, gap))) continue;
          if (cx + w > C - 3 && Math.abs(cy + h / 2 - C / 2) < 3) continue;
          const ay = kind === "town" ? Math.round(R2.range(48, 80) * 2) / 2 : 32;
          this.sites.push({ id: id++, kind, c: r, r: r.map((v) => v * CH_M), ay, seed: mix(this.seed, id * 131), name: kind === "town" ? sectorName(mix(this.seed, id)).replace("Sector", "Poblaci\xF3n") : "Aldea " + sectorName(mix(this.seed, id * 7)).replace(/^\S+ /, ""), budget: kind === "town" ? 48 : 12 });
          return true;
        }
        return false;
      };
      for (let k = 0; k < nT; k++) put(T_W, T_H, "town", 2);
      for (let k = 0; k < nV; k++) put(1, 1, "village", 1);
    }
    siteAt(x, y) {
      return this.sites.find((s) => x >= s.r[0] && x < s.r[2] && y >= s.r[1] && y < s.r[3]) || null;
    }
    siteOfChunk(X, Y) {
      return this.sites.find((s) => X >= s.c[0] && X < s.c[2] && Y >= s.c[1] && Y < s.c[3]) || null;
    }
    // cauce seco que cruza el mapa de norte a sur sin tocar poblaciones
    placeWadi(R2) {
      this.wadis = [];
      for (let t = 0; t < 60 && !this.wadis.length; t++) {
        const w = { x: R2.range(0.15, 0.85) * this.size, s: R2.int(1, 9999), w: R2.range(6, 9) };
        let ok = true;
        for (let y = 0; y < this.size && ok; y += 8) {
          const x = this.wadiX(w, y);
          if (this.sites.some((s) => x > s.r[0] - 14 && x < s.r[2] + 14 && y > s.r[1] - 14 && y < s.r[3] + 14)) ok = false;
        }
        if (ok) this.wadis.push(w);
      }
    }
    wadiX(w, y) {
      return w.x + (vnoise(y * 6e-3, w.s, 5) - 0.5) * 220 + (vnoise(y * 0.03, w.s, 9) - 0.5) * 24;
    }
    wadiD(x, y) {
      let d = 1e9;
      for (const w of this.wadis) {
        const a = this.wadiX(w, y), sl = (this.wadiX(w, y + 1) - this.wadiX(w, y - 1)) / 2;
        d = Math.min(d, Math.abs(x - a) / Math.sqrt(1 + sl * sl) - w.w);
      }
      return d;
    }
    // ---------- red de carreteras y caminos: un grafo que sirve para dibujar, para las rutas largas y, más adelante, para conducir
    buildRoads(R2) {
      const n = Math.ceil(this.size / G), S2 = this.size, V = /* @__PURE__ */ new Map(), key = (i, j) => j * n + i;
      this.gn = n;
      this.V = [];
      const vert = (i, j) => {
        const k = key(i, j);
        let v = V.get(k);
        if (!v) {
          v = { id: this.V.length, i, j, x: (i + 0.5) * G, y: (j + 0.5) * G, adj: [], fix: false };
          V.set(k, v);
          this.V.push(v);
        }
        return v;
      };
      const free = (x, y) => {
        const v = { id: this.V.length, x, y, adj: [], fix: true };
        this.V.push(v);
        return v;
      };
      const link = (a, b, cls) => {
        const e = a.adj.find((q) => q.v === b);
        if (e) {
          if (cls === "road") {
            e.cls = cls;
            b.adj.find((q) => q.v === a).cls = cls;
          }
          return;
        }
        a.adj.push({ v: b, cls });
        b.adj.push({ v: a, cls });
      };
      const blocked = (i, j) => this.sites.some((s) => (i + 1) * G > s.r[0] - 2 && i * G < s.r[2] + 2 && (j + 1) * G > s.r[1] - 2 && j * G < s.r[3] + 2);
      for (const s of this.sites) {
        const y = s.r[1] + s.ay;
        s.w = free(s.r[0], y);
        s.e = free(s.r[2], y);
        s.w.site = s.e.site = s;
        link(s.w, s.e, s.kind === "town" ? "road" : "track");
      }
      const my = S2 / 2, ex = { w: free(0, clamp(my + R2.range(-0.25, 0.25) * S2, 40, S2 - 40)), e: free(S2, my + 0) };
      this.exits = ex;
      const walk = (a, da, b, db, cls) => {
        const cell = (v, d) => {
          let i = clamp(Math.floor((v.x + d * G * 0.6) / G), 0, n - 1), j = clamp(Math.floor(v.y / G), 0, n - 1);
          while (blocked(i, j) && i > 0 && i < n - 1) i += d;
          return key(i, j);
        }, s = cell(a, da), t = cell(b, db), ti = t % n, tj = t / n | 0, g = /* @__PURE__ */ new Map([[s, 0]]), p = /* @__PURE__ */ new Map(), done = /* @__PURE__ */ new Set(), Q = [[0, s]];
        while (Q.length) {
          let m = 0;
          for (let k = 1; k < Q.length; k++) if (Q[k][0] < Q[m][0]) m = k;
          const c2 = Q[m][1];
          Q[m] = Q[Q.length - 1];
          Q.pop();
          if (done.has(c2)) continue;
          done.add(c2);
          if (c2 === t) break;
          const i = c2 % n, j = c2 / n | 0;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const I = i + di, J = j + dj;
            if (!di && !dj || I < 0 || J < 0 || I >= n || J >= n) continue;
            const k = key(I, J);
            if (done.has(k) || blocked(I, J) || di && dj && (blocked(I, j) || blocked(i, J))) continue;
            const old = V.get(c2) && V.get(k) && V.get(c2).adj.some((q) => q.v === V.get(k)), nz = 1 + vnoise(I * 0.19, J * 0.19, this.seed & 1023) * 2.2, near = !old && V.has(k) ? 0.6 : 0;
            const ng = g.get(c2) + Math.hypot(di, dj) * (old ? 0.35 : nz) + near;
            if (ng < (g.get(k) ?? 1e9)) {
              g.set(k, ng);
              p.set(k, c2);
              Q.push([ng + Math.hypot(I - ti, J - tj) * 0.35, k]);
            }
          }
        }
        if (!done.has(t)) return false;
        let c = t, prev = b;
        while (c !== void 0) {
          const v = vert(c % n, c / n | 0);
          link(prev, v, cls);
          prev = v;
          c = p.get(c);
        }
        link(prev, a, cls);
        return true;
      };
      const nodes = this.sites.map((s) => ({ s, x: (s.r[0] + s.r[2]) / 2, y: s.r[1] + s.ay }));
      nodes.push({ ex: ex.w, x: 0, y: ex.w.y, d: 1 }, { ex: ex.e, x: S2, y: ex.e.y, d: -1 });
      const join = (A, B) => {
        const cls = (A.ex || A.s.kind === "town") && (B.ex || B.s.kind === "town") ? "road" : "track", end = (N, O) => N.ex ? [N.ex, N.d] : O.x < N.x ? [N.s.w, -1] : [N.s.e, 1], [a, da] = end(A, B), [b, db] = end(B, A);
        return walk(a, da, b, db, cls);
      };
      const main = nodes.filter((q) => q.ex || q.s.kind === "town").sort((a, b) => a.x - b.x);
      for (let k = 0; k + 1 < main.length; k++) join(main[k], main[k + 1]);
      const inn = new Set(main), rest = nodes.filter((q) => !inn.has(q));
      while (rest.length) {
        let best = null;
        for (const q of rest) for (const o of inn) {
          const d = Math.hypot(q.x - o.x, q.y - o.y);
          if (!best || d < best.d) best = { q, o, d };
        }
        join(best.o, best.q);
        inn.add(best.q);
        rest.splice(rest.indexOf(best.q), 1);
      }
      for (const q of nodes) if (q.s && q.s.kind === "village" && R2.chance(0.5)) {
        const o = nodes.filter((p) => p !== q && p.s).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[1];
        if (o) join(q, o);
      }
      for (let it = 0; it < 4; it++) {
        for (const v of this.V) if (!v.fix && v.adj.length === 2) {
          v._x = (v.adj[0].v.x + v.adj[1].v.x) / 4 + v.x / 2;
          v._y = (v.adj[0].v.y + v.adj[1].v.y) / 4 + v.y / 2;
        }
        for (const v of this.V) if (!v.fix && v.adj.length === 2) {
          v.x = v._x;
          v.y = v._y;
        }
      }
      this.V = this.V.filter((v) => v.adj.length);
      this.V.forEach((v, k) => v.id = k);
      this.segs = [];
      for (const v of this.V) for (const e of v.adj) if (e.v.id > v.id && !(v.site && v.site === e.v.site)) {
        const L = Math.hypot(e.v.x - v.x, e.v.y - v.y);
        if (L > 0.01) this.segs.push({ ax: v.x, ay: v.y, bx: e.v.x, by: e.v.y, L, cls: e.cls, hw: e.cls === "road" ? 4.2 : 2.3 });
      }
    }
    placeFields(R2) {
      this.fields = [];
      for (const s of this.sites) for (let k = 0; k < (s.kind === "town" ? 5 : 4) * 3 && this.fields.filter((f) => f.s === s.id).length < (s.kind === "town" ? 5 : 3); k++) {
        const w = R2.range(26, 52), h = R2.range(20, 40), a = R2.range(0, 6.283), X = (s.r[0] + s.r[2]) / 2 + Math.cos(a) * ((s.r[2] - s.r[0]) / 2 + w / 2 + 10), Y = (s.r[1] + s.r[3]) / 2 + Math.sin(a) * ((s.r[3] - s.r[1]) / 2 + h / 2 + 10), r = [X - w / 2, Y - h / 2, X + w / 2, Y + h / 2].map((v) => Math.round(v * 2) / 2);
        if (r[0] < 6 || r[1] < 6 || r[2] > this.size - 6 || r[3] > this.size - 6 || this.sites.some((q) => cross(r, q.r, 4)) || this.fields.some((q) => cross(r, q.r, 3)) || this.segs.some((g) => [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]], [X, Y], [X, r[1]], [X, r[3]], [r[0], Y], [r[2], Y]].some((p) => segD(g, p[0], p[1]) < 9))) continue;
        let wet = false;
        for (let y = r[1]; y <= r[3]; y += 6) for (let x = r[0]; x <= r[2]; x += 6) if (this.wadiD(x, y) < 4) wet = true;
        if (wet) continue;
        this.fields.push({ s: s.id, r, v: R2.int(0, 2), wall: R2.chance(0.7), gx: R2.range(r[0] + 4, r[2] - 4), gy: R2.range(r[1] + 4, r[3] - 4) });
      }
      this.fields = this.fields.filter((f) => !this.segs.some((g) => {
        for (let k = 0, n = Math.ceil(g.L / 3); k <= n; k++) {
          const x = g.ax + (g.bx - g.ax) * k / n, y = g.ay + (g.by - g.ay) * k / n;
          if (x > f.r[0] - 5 && x < f.r[2] + 5 && y > f.r[1] - 5 && y < f.r[3] + 5) return true;
        }
        return false;
      }));
    }
    // puestos de control en tramos rectos de carretera, lejos de todo
    placePosts(R2) {
      this.posts = [];
      const want = Math.max(1, Math.round((this.size / 1e3) ** 2 * 2.5));
      for (let t = 0; t < 400 && this.posts.length < want; t++) {
        const v = R2.pick(this.V);
        if (v.adj.length !== 2 || v.fix || v.adj[0].cls !== "road") continue;
        const X = Math.floor(v.x / CH_M), Y = Math.floor(v.y / CH_M), lx = v.x - X * CH_M, ly = v.y - Y * CH_M;
        if (lx < 14 || ly < 14 || lx > 50 || ly > 50 || this.siteOfChunk(X, Y) || this.wadiD(v.x, v.y) < 18 || Math.hypot(v.x - this.size, v.y - this.size / 2) < 170) continue;
        if (this.posts.some((p) => Math.hypot(p.x - v.x, p.y - v.y) < 180) || this.sites.some((s) => cross([v.x - 40, v.y - 40, v.x + 40, v.y + 40], s.r))) continue;
        const [a, b] = v.adj;
        this.posts.push({ id: this.posts.length, x: v.x, y: v.y, dir: Math.atan2(b.v.y - a.v.y, b.v.x - a.v.x), key: Y * this.C + X });
      }
    }
    // instalaciones militares: algunas aldeas son en realidad una base, un depósito, un centro de comunicaciones o una planta
    // industrial (la base, la más alejada de la entrada este), y además hay posiciones fuera de las poblaciones
    placeWar(R2) {
      const V = this.sites.filter((s) => s.kind === "village").sort((a, b) => a.r[0] - b.r[0]), KD = [["base", "Base", ["compound", "checkpoint"]], ["depot", "Dep\xF3sito", ["industrial", "park"]], ["comms", "Comunicaciones", ["compound", "park"]], ["industry", "Planta", ["industrial", "gas"]]], L = V.length > 4 ? V.slice(0, 1).concat(V.slice(1).map((v) => [R2.next(), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1])) : V;
      KD.slice(0, Math.max(1, L.length > 4 ? 4 : L.length)).forEach(([k2, n, th], i) => {
        const s = L[i];
        if (!s) return;
        s.inst = k2;
        s.themes = th;
        s.budget = { base: 26, depot: 16, comms: 14, industry: 12 }[k2];
        s.name = n + " " + s.name.replace(/^\S+ /, "");
      });
      const far = (x, y) => Math.hypot(x - this.size, y - this.size / 2) > 230 && Math.hypot(x, y - this.exits.w.y) > 120, extra = (kind, d0, d1, n) => {
        for (let t = 0, m = 0; t < 600 && m < n; t++) {
          const x = R2.range(90, this.size - 90), y = R2.range(90, this.size - 90), X = Math.floor(x / CH_M), Y = Math.floor(y / CH_M), lx = x - X * CH_M, ly = y - Y * CH_M;
          if (lx < 16 || ly < 16 || lx > 48 || ly > 48 || this.siteOfChunk(X, Y) || !far(x, y) || this.wadiD(x, y) < 20) continue;
          let d = 1e9, sg = null;
          for (const s of this.segs) {
            const q = segD(s, x, y);
            if (q < d) {
              d = q;
              sg = s;
            }
          }
          if (d < d0 || d > d1 || this.posts.some((p) => Math.hypot(p.x - x, p.y - y) < 150) || this.sites.some((s) => cross([x - 30, y - 30, x + 30, y + 30], s.r)) || this.fields.some((f) => cross([x - 14, y - 14, x + 14, y + 14], f.r))) continue;
          this.posts.push({ id: this.posts.length, kind, x, y, dir: Math.atan2((sg.ay + sg.by) / 2 - y, (sg.ax + sg.bx) / 2 - x), key: Y * this.C + X });
          m++;
        }
      }, k = Math.max(1, Math.round((this.size / 1e3) ** 2));
      for (const p of this.posts) p.kind = "control";
      extra("fort", 18, 40, k);
      extra("obs", 45, 130, k);
    }
    // más posiciones de la milicia, de otros tipos. Van después de todo lo anterior y con su propio azar: lo que ya había no se mueve de sitio.
    // m: margen al borde del trozo (cada posición cabe en uno) · d0-d1: distancia a la carretera más cercana · gap: a las demás posiciones
    placeForts(R2) {
      const k = Math.max(1, Math.round((this.size / 1e3) ** 2)), S2 = this.size, far = (x, y) => Math.hypot(x - S2, y - S2 / 2) > 230 && Math.hypot(x, y - this.exits.w.y) > 110, busy = (x, y, r, gap) => this.posts.some((p) => Math.hypot(p.x - x, p.y - y) < gap) || this.sites.some((s) => cross([x - r - 6, y - r - 6, x + r + 6, y + r + 6], s.r)) || this.fields.some((f) => cross([x - r, y - r, x + r, y + r], f.r)), key = (x, y) => Math.floor(y / CH_M) * this.C + Math.floor(x / CH_M), room = (x, y, m) => {
        const a = x % CH_M, b = y % CH_M;
        return a >= m && b >= m && a <= CH_M - m && b <= CH_M - m && !this.siteOfChunk(Math.floor(x / CH_M), Math.floor(y / CH_M)) && !this.posts.some((p) => p.key === key(x, y));
      }, put = (kind, x, y, dir) => this.posts.push({ id: this.posts.length, kind, x, y, dir, key: key(x, y), nu: 1 });
      for (let t = 0, m = 0; t < 500 && m < k; t++) {
        const v = R2.pick(this.V);
        if (v.adj.length !== 2 || v.fix || !room(v.x, v.y, 15) || !far(v.x, v.y) || this.wadiD(v.x, v.y) < 18 || busy(v.x, v.y, 14, 130)) continue;
        const [a, b] = v.adj, an = Math.atan2(b.v.y - a.v.y, b.v.x - a.v.x);
        if (Math.abs(Math.sin(Math.atan2(v.y - a.v.y, v.x - a.v.x) - an)) > 0.14) continue;
        put("block", v.x, v.y, Math.cos(an) > 0 ? an : an + Math.PI);
        m++;
      }
      for (const [kind, n, m, r, d0, d1] of [["redoubt", 1, 20, 17, 26, 70], ["dugin", 1, 13, 9, 14, 42], ["trench", 2, 17, 15, 18, 60], ["pit", 1, 12, 8, 40, 130], ["nest", 3, 11, 7, 10, 34]]) for (let t = 0, q = 0; t < 700 && q < n * k; t++) {
        const x = R2.range(70, S2 - 70), y = R2.range(70, S2 - 70), gap = t < 400 ? 125 : 90;
        if (!room(x, y, m) || !far(x, y) || this.wadiD(x, y) < r + 8 || busy(x, y, r, gap)) continue;
        let d = 1e9, sg = null;
        for (const s of this.segs) {
          const e = segD(s, x, y);
          if (e < d) {
            d = e;
            sg = s;
          }
        }
        if (d < Math.max(d0, r + 6) || d > d1) continue;
        const w = clamp(((x - sg.ax) * (sg.bx - sg.ax) + (y - sg.ay) * (sg.by - sg.ay)) / (sg.L * sg.L), 0, 1), px = sg.ax + (sg.bx - sg.ax) * w, py = sg.ay + (sg.by - sg.ay) * w;
        put(kind, x, y, Math.atan2((py - y) / (d || 1), (px - x) / (d || 1) + 0.55));
        q++;
      }
    }
    // puntos de la vía que salen de (x, y) hacia el lado contrario a h, cada 3 m: donde aparcar una columna detrás de otra
    kerb(x, y, h, len = 90) {
      let v = null, bd = 1e9;
      for (const q of this.V) {
        const d = Math.hypot(q.x - x, q.y - y);
        if (d < bd) {
          bd = d;
          v = q;
        }
      }
      if (!v) return [];
      const out = [];
      let from = null, a = h + Math.PI, px = x, py = y, L = 0;
      const line = (q) => {
        const d = Math.hypot(q.x - px, q.y - py), n = Math.max(1, Math.round(d / 3)), g = Math.atan2(q.y - py, q.x - px);
        for (let k = 1; k <= n && L < len; k++) {
          L += d / n;
          out.push([px + (q.x - px) * k / n, py + (q.y - py) * k / n, g + Math.PI]);
        }
        px = q.x;
        py = q.y;
      };
      if (bd > 2 && Math.cos(Math.atan2(v.y - y, v.x - x) - a) > -0.2) line(v);
      while (L < len) {
        let b = null, bc = -9;
        for (const e of v.adj) {
          if (e.v === from || e.v.site && e.v.site === v.site) continue;
          const c = Math.cos(Math.atan2(e.v.y - v.y, e.v.x - v.x) - a);
          if (c > bc) {
            bc = c;
            b = e.v;
          }
        }
        if (!b) break;
        a = Math.atan2(b.y - v.y, b.x - v.x);
        line(b);
        from = v;
        v = b;
      }
      return out;
    }
    index() {
      const C = this.C;
      this.near = Array.from({ length: C * C }, () => []);
      for (const s of this.segs) {
        const m = 14, x0 = Math.max(0, Math.floor((Math.min(s.ax, s.bx) - m) / CH_M)), x1 = Math.min(C - 1, Math.floor((Math.max(s.ax, s.bx) + m) / CH_M)), y0 = Math.max(0, Math.floor((Math.min(s.ay, s.by) - m) / CH_M)), y1 = Math.min(C - 1, Math.floor((Math.max(s.ay, s.by) + m) / CH_M));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.near[y * C + x].push(s);
      }
    }
    // distancia al borde de la vía más próxima y su clase (solo mira las del trozo)
    road(x, y) {
      const C = this.C, X = clamp(Math.floor(x / CH_M), 0, C - 1), Y = clamp(Math.floor(y / CH_M), 0, C - 1);
      let d = 1e9, seg2 = null;
      for (const s of this.near[Y * C + X]) {
        const q = segD(s, x, y) - s.hw;
        if (q < d) {
          d = q;
          seg2 = s;
        }
      }
      return { d, seg: seg2 };
    }
    // ---------- nivel territorial de navegación. Devuelve una lista de puntos separados unos 16 m; null si no hay camino.
    // modo 'foot': campo a través si compensa; 'wheels': solo vías (las unidades motorizadas usarán este)
    route(ax, ay, bx, by, mode = "foot", avoid = null) {
      const bad = avoid && avoid.length ? (q2) => avoid.some((z) => (q2.x - z[0]) ** 2 + (q2.y - z[1]) ** 2 < z[2] * z[2]) : null;
      const V = this.V, near = (x, y) => {
        let b = null, bd = 1e9;
        for (const v of V) {
          const d = Math.hypot(v.x - x, v.y - y);
          if (d < bd) {
            bd = d;
            b = v;
          }
        }
        return [b, bd];
      }, direct = Math.hypot(bx - ax, by - ay), [s, ds] = near(ax, ay), [t, dt] = near(bx, by), off = mode === "foot" ? 1.35 : 3;
      const g = new Float64Array(V.length).fill(1e18), p = new Int32Array(V.length).fill(-1), done = new Uint8Array(V.length), Q = [[0, s.id]];
      g[s.id] = 0;
      const pop = () => {
        const r = Q[0], l = Q.pop();
        if (Q.length) {
          let k = 0;
          for (; ; ) {
            let c = 2 * k + 1;
            if (c >= Q.length) break;
            if (c + 1 < Q.length && Q[c + 1][0] < Q[c][0]) c++;
            if (Q[c][0] >= l[0]) break;
            Q[k] = Q[c];
            k = c;
          }
          Q[k] = l;
        }
        return r;
      }, push = (e) => {
        let k = Q.push(e) - 1;
        while (k > 0) {
          const q2 = k - 1 >> 1;
          if (Q[q2][0] <= e[0]) break;
          Q[k] = Q[q2];
          k = q2;
        }
        Q[k] = e;
      };
      while (Q.length) {
        const [, c] = pop();
        if (done[c]) continue;
        done[c] = 1;
        if (c === t.id) break;
        for (const e of V[c].adj) {
          const ng = g[c] + Math.hypot(e.v.x - V[c].x, e.v.y - V[c].y) * (e.cls === "road" ? 1 : 1.1) * (bad && bad(e.v) ? 12 : 1);
          if (ng < g[e.v.id]) {
            g[e.v.id] = ng;
            p[e.v.id] = c;
            push([ng + Math.hypot(e.v.x - t.x, e.v.y - t.y), e.v.id]);
          }
        }
      }
      const road = done[t.id] ? g[t.id] + (ds + dt) * off : 1e18;
      const line = () => {
        const n = Math.max(1, Math.round(direct / G)), o = [];
        for (let k = 1; k <= n; k++) o.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]);
        return o;
      };
      if (mode === "foot" && direct * off < road) return line();
      if (road > 1e17) return null;
      const L = [];
      for (let c = t.id; c !== -1; c = p[c]) L.push([V[c].x, V[c].y]);
      L.reverse();
      while (L.length > 1 && Math.hypot(L[1][0] - ax, L[1][1] - ay) < Math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]) + 2) L.shift();
      while (L.length > 1 && Math.hypot(L[L.length - 2][0] - bx, L[L.length - 2][1] - by) < Math.hypot(L[L.length - 2][0] - L[L.length - 1][0], L[L.length - 2][1] - L[L.length - 1][1]) + 2) L.pop();
      const out = [];
      let q = [ax, ay];
      for (const v of [...L, [bx, by]]) {
        const d = Math.hypot(v[0] - q[0], v[1] - q[1]), n = Math.max(1, Math.round(d / 24));
        for (let k = 1; k <= n; k++) out.push([q[0] + (v[0] - q[0]) * k / n, q[1] + (v[1] - q[1]) * k / n]);
        q = v;
      }
      return out;
    }
    // representación ligera de lo que no está cargado: qué hay en un punto, sin sus celdas
    far(x, y) {
      const s = this.siteAt(x, y);
      return s ? { kind: s.kind, site: s } : { kind: this.wadiD(x, y) < 0 ? "wadi" : this.road(x, y).d < 0 ? "road" : "open" };
    }
  };
  var TOWN = null;
  var W64 = null;
  var wipe = (W) => {
    for (const k in W) if (ArrayBuffer.isView(W[k])) W[k].fill(0);
    W.bld = [null];
    W.airMods.length = 0;
    W.bakeDirty.length = 0;
    W.dirty = null;
  };
  function town(T4, s) {
    if (TOWN && TOWN.s === s && TOWN.seed === T4.seed) return TOWN;
    const w = s.r[2] - s.r[0], h = s.r[3] - s.r[1];
    let W = TOWN && TOWN.W.wm === w && TOWN.W.hm === h ? TOWN.W : null;
    if (W) wipe(W);
    else W = new World(w, h);
    const D = buildProcedural(W, s.seed, { town: true, ay: s.ay, budget: s.budget, themes: s.themes });
    W.computeBlock();
    lane(W, D, s.ay);
    if (s.inst) target(W, D, s);
    rim(T4, s, W);
    W.computeDust(fbm);
    rim(T4, s, W, true);
    W.buildNav();
    return TOWN = { s, seed: T4.seed, W, D };
  }
  function lane(W, D, ay) {
    const pisa = (p) => p.cells && p.cells.some((i) => {
      const y = (i / W.gw | 0) / 8 + 0.06;
      return Math.abs(y - ay) < 1.8 && W.top[i] > 0.24;
    }), L = D.props.filter((p) => Math.abs(p.y - ay) < 6 && pisa(p));
    for (const p of L) {
      let e = 0;
      for (const i of p.cells) e = Math.max(e, Math.abs((i / W.gw | 0) / 8 + 0.06 - p.y));
      removeProp(W, p);
      W.computeBlock(p.x - 4, p.y - 4, p.x + 4, p.y + 4);
      const sd = Math.sign(p.y - ay) || 1, y = ay + sd * (1.95 + e);
      let ok = e < 1.7;
      for (let dy = -e; ok && dy <= e; dy += 0.12) for (let dx = -2.8; dx <= 2.8; dx += 0.12) {
        const i = W.idx(p.x + dx, y + dy);
        if (i < 0 || W.block[i]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        p.y = y;
        placeProp(W, p);
        W.computeBlock(p.x - 4, p.y - 4, p.x + 4, p.y + 4);
      } else D.props.splice(D.props.indexOf(p), 1);
    }
  }
  var TARGET = { base: "ammo_dump", depot: "ammo_dump", comms: "mast", industry: "genset" };
  function target(W, D, s) {
    const type = TARGET[s.inst], c = CAT[type], w = c.w / 2 + 1, h = c.d / 2 + 1, n = s.inst === "depot" ? 2 : 1, got = [];
    let best = [];
    for (let y = 5; y < W.hm - 5; y += 0.5) for (let x = 5; x < W.wm - 5; x += 0.5) {
      if (Math.abs(y - s.ay) < 9) continue;
      let ok = true, road = 0;
      for (let v = -h; ok && v <= h; v += 0.25) for (let u = -w; u <= w; u += 0.25) {
        const i = W.idx(x + u, y + v), m = i >= 0 ? W.gmat[i] : 0;
        if (m === GM.ASPHALT || m === GM.CURB || m === GM.PAVER) road = 1;
        if (i < 0 || W.block[i] || W.bid[i] || W.top[i] > 0.05) {
          ok = false;
          break;
        }
      }
      if (ok) best.push([Math.hypot(x - W.wm / 2, y - W.hm / 2) + road * 500, x, y]);
    }
    best.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of best) {
      if (got.length >= n) break;
      if (got.some((q) => Math.hypot(q.x - x, q.y - y) < 7)) continue;
      const p = placeProp(W, { type, x, y, rot: 0, v: got.length });
      D.props.push(p);
      got.push(p);
      W.computeBlock(x - 4, y - 4, x + 4, y + 4);
      if (type === "genset") D.emitters.push({ key: "generator", x, y, gain: 1.3 });
    }
  }
  function rim(T4, s, W, dust) {
    const sd = T4.seed & 1023, w = W.gw, h = W.gh, m = 7 * 8, ay = s.ay * 8;
    for (let cy = 0; cy < h; cy++) {
      const ey = Math.min(cy, h - 1 - cy);
      for (let cx = 0; cx < w; cx++) {
        if (ey >= m && cx === m) cx = w - m;
        const e = Math.min(ey, cx, w - 1 - cx) / 8, i = cy * w + cx;
        if (Math.abs(cy - ay) < 5.5 * 8 || W.hi[i] > W.lo[i] || W.bid[i]) continue;
        const x = s.r[0] + (cx >> 2) / 2, y = s.r[1] + (cy >> 2) / 2, b = fbm(x * 0.09, y * 0.09, 3, sd + 3);
        if (dust) {
          const k = clamp(1 - e / 7, 0, 1);
          W.dust[i] += (25 + 95 * b - W.dust[i]) * k;
        } else if (e < b * 9 - 1.5) {
          W.gmat[i] = GM.DIRT;
          W.gvar[i] = 0;
        }
      }
    }
  }
  function wild(T4, X, Y) {
    const W = W64 || (W64 = new World(CH_M, CH_M));
    wipe(W);
    const C = T4.C, key = Y * C + X, ox = X * CH_M, oy = Y * CH_M, segs = T4.near[key], R2 = new RNG(mix(T4.seed, 5e3 + key)), sd = T4.seed & 1023;
    const D = { props: [], doors: [], lights: [], emitters: [], spawns: [], marks: [], emplacements: [] };
    const N = 129, lf = new Float32Array(N * N), mf = new Float32Array(N * N), wd = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = ox + i / 2, y = oy + j / 2;
      lf[j * N + i] = fbm(x * 0.012, y * 0.012, 3, sd);
      mf[j * N + i] = fbm(x * 0.09, y * 0.09, 3, sd + 3);
      wd[j * N + i] = T4.wadis.length ? T4.wadiD(x, y) : 1e9;
    }
    const F = T4.fields.filter((f) => cross(f.r, [ox, oy, ox + CH_M, oy + CH_M], 0.5)), near = T4.sites.filter((s) => cross(s.r, [ox, oy, ox + CH_M, oy + CH_M], 30));
    for (let cy = 0; cy < CH_C; cy++) for (let cx = 0; cx < CH_C; cx++) {
      const i = cy * CH_C + cx, x = ox + (cx + 0.5) / 8, y = oy + (cy + 0.5) / 8, k = (cy >> 2) * N + (cx >> 2), h = hash2(ox * 8 + cx, oy * 8 + cy, 7) - 0.5, a = lf[k] + h * 0.03, b = mf[k] + h * 0.16;
      let g = a > 0.56 ? GM.SAND : a > 0.4 ? b > 0.62 ? GM.GRAVEL : GM.DIRT : b > 0.6 ? GM.GRASS : GM.DIRT, v = 0, dust = a > 0.56 ? 120 + 70 * b : 25 + 95 * b;
      for (const s of near) {
        const d2 = Math.hypot(Math.max(s.r[0] - x, 0, x - s.r[2]), Math.max(s.r[1] - y, 0, y - s.r[3]));
        if (d2 < 7 + b * 22) {
          g = GM.DIRT;
          dust = 25 + 95 * b;
        }
      }
      const w = wd[k] + h * 0.7;
      if (w < 0) {
        g = b > 0.58 ? GM.GRAVEL : GM.SAND;
        dust = 90 + 60 * b;
      } else if (w < 1.6) {
        g = GM.GRAVEL;
        dust = 60;
      }
      for (const f of F) if (x > f.r[0] && x < f.r[2] && y > f.r[1] && y < f.r[3]) {
        const row = f.v === 1 ? x : y;
        g = (row * 0.9 % 1 + 1) % 1 < (f.v === 2 ? 0.35 : 0.5) + h * 0.25 ? GM.GRASS : GM.DIRT;
        dust = 35;
      }
      let d = 1e9, cls = null;
      for (const s of segs) {
        const q = segD(s, x, y) - s.hw;
        if (q < d - (cls === "road" && s.cls !== "road" ? 0.8 : 0)) {
          d = q;
          cls = s.cls;
        }
      }
      if (cls === "road") {
        if (d < (b - 0.5) * 0.35) {
          g = GM.ASPHALT;
          v = 0;
          dust = 25 + 60 * b;
        } else if (d < 1.3 + h * 0.8 + b) {
          g = GM.GRAVEL;
          dust = 70;
        }
      } else if (cls && d < h * 0.9 + (b - 0.5)) {
        g = GM.DIRT;
        v = 1;
        dust = 60 + 80 * b;
      } else if (cls && d < 0.7 + b + h * 0.6) {
        g = GM.GRAVEL;
        dust = 60;
      }
      W.gmat[i] = g;
      W.gvar[i] = v;
      W.dust[i] = clamp(dust, 0, 255);
    }
    for (const f of F) if (f.wall) {
      const [a, b, c, d] = f.r.map((v, k) => v - (k % 2 ? oy : ox)), gx = f.gx - ox, gy = f.gy - oy, t = 0.22, h = 0.95, S2 = (x0, y0, x1, y1) => {
        if (x1 > 0 && y1 > 0 && x0 < CH_M && y0 < CH_M) W.solid(x0, y0, x1, y1, h, SM.STONE, 0);
      };
      S2(a - t, b - t, gx - 1.6, b + t);
      S2(gx + 1.6, b - t, c + t, b + t);
      S2(a - t, d - t, c + t, d + t);
      S2(a - t, b, a + t, gy - 1.6);
      S2(a - t, gy + 1.6, a + t, d);
      S2(c - t, b, c + t, d);
    }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const Q = loose(T4, X + dx, Y + dy);
      Q.forEach((p, n) => {
        const q = Object.assign({}, p, { x: p.x - ox, y: p.y - oy }), far = 7;
        if (q.x < -far || q.y < -far || q.x > CH_M + far || q.y > CH_M + far) return;
        placeProp(W, q);
        q.gid = p.gid;
        if (dx || dy) q.foreign = true;
        D.props.push(q);
      });
    }
    for (const s of segs) if (s.cls === "road") {
      const n = Math.floor(s.L / 6), an = Math.atan2(s.by - s.ay, s.bx - s.ax);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = s.ax + (s.bx - s.ax) * t - ox, y = s.ay + (s.by - s.ay) * t - oy;
        if (x >= 0 && y >= 0 && x < CH_M && y < CH_M) D.marks.push({ type: "dash", x, y, w: 3, h: 0.15, rot: an });
      }
      if (R2.chance(0.5)) {
        const t = R2.next(), x = s.ax + (s.bx - s.ax) * t - ox, y = s.ay + (s.by - s.ay) * t - oy;
        if (x >= 0 && y >= 0 && x < CH_M && y < CH_M) D.marks.push({ type: R2.pick(["oil", "tire"]), x, y, w: R2.range(1, 5), h: 0.4, rot: an });
      }
    }
    const P = T4.posts.find((p) => p.key === key);
    if (P) post(D, P, ox, oy, R2);
    W.computeBlock();
    W.buildNav();
    return { W, D };
  }
  var LOOSE = /* @__PURE__ */ new Map();
  function loose(T4, X, Y) {
    if (X < 0 || Y < 0 || X >= T4.C || Y >= T4.C || T4.siteOfChunk(X, Y)) return [];
    const key = Y * T4.C + X, ck = T4.seed + ":" + T4.size + ":" + key;
    if (LOOSE.has(ck)) return LOOSE.get(ck);
    const R2 = new RNG(mix(T4.seed, 9e3 + key)), ox = X * CH_M, oy = Y * CH_M, L = [], add = (type, x, y, rot, o = {}, m = 0.6) => {
      const c = CAT[type], s = o.scale || 1, r = Math.hypot(c.w, c.d) / 2 * s;
      if (x < ox + 1 || y < oy + 1 || x > ox + CH_M - 1 || y > oy + CH_M - 1) return false;
      if (L.some((q) => Math.hypot(q.x - x, q.y - y) < q._r + r + 0.5)) return false;
      if (T4.road(x, y).d < r + m || T4.sites.some((q) => cross([x - r, y - r, x + r, y + r], q.r, 1)) || T4.fields.some((f) => cross([x - r, y - r, x + r, y + r], f.r, 0.6) && type !== "olive" && type !== "haybale")) return false;
      L.push(Object.assign({ type, x, y, rot, v: R2.int(0, 7), _r: r, gid: key * 1024 + L.length }, o));
      return true;
    };
    const P = T4.posts.find((p) => p.key === key);
    if (P && P.kind !== "control") outpost(P, L, R2, key);
    else if (P) {
      const c = Math.cos(P.dir), s = Math.sin(P.dir), at = (type, u, v, r = 0, o = {}) => L.push(Object.assign({ type, x: P.x + u * c - v * s, y: P.y + u * s + v * c, rot: P.dir + r, v: R2.int(0, 7), _r: 2, gid: key * 1024 + L.length }, o));
      for (const [u, v, r] of [[-12, 3.7, 1.2], [-4, -3.7, 1.2], [4, 3.7, 1.2], [12, -3.7, 1.2]]) at("jersey", u, v, r);
      for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) at("hesco", -6 + k * 1.08, sd * 7.4, 0);
      for (const u of [-6, -0.6]) for (let k = 0; k < 4; k++) at("hesco", u, 8.5 + k * 1.08, 0);
      at("barrel", 3, -7, 0);
      at("barrel", 3.8, -7.3, 0);
      at("crate", -3.4, 9.4, 0.2);
      at("ammo", -4.6, 9.2, 1.4);
      at("car_pickup", 8, 9, 0.3, { color: R2.int(0, 6) });
      at("tires", -9, -7, 0);
      at("sandbags", 0.8, 7.2, 1.57);
      at("sandbags", 0.8, -7.2, 1.57);
    }
    const wet = T4.wadiD(ox + 32, oy + 32), grove = fbm(ox * 4e-3, oy * 4e-3, 2, 41), n = R2.int(14, 24);
    for (let k = 0; k < n; k++) {
      const x = ox + R2.range(1, 63), y = oy + R2.range(1, 63), w = T4.wadiD(x, y), t = w < 0 ? R2.pick(["rocks", "rocks", "shrub", "car_wreck"]) : w < 14 ? R2.pick(["palm", "palm", "shrub", "rocks"]) : grove > 0.55 ? R2.pick(["olive", "shrub", "shrub", "rocks", "palm"]) : R2.pick(["shrub", "shrub", "rocks", "rocks", "rubble", "olive"]);
      add(t, x, y, R2.range(0, 6.28), t === "car_wreck" ? {} : { scale: R2.range(0.7, 1.4) });
    }
    for (const f of T4.fields) if (cross(f.r, [ox, oy, ox + 64, oy + 64])) for (let k = 0; k < 4; k++) add(R2.pick(["haybale", "haybale", "olive"]), R2.range(f.r[0] + 3, f.r[2] - 3), R2.range(f.r[1] + 3, f.r[3] - 3), R2.pick([0, 1.57]), {});
    for (const s of T4.near[key]) if (s.cls === "road") {
      const nx = -(s.by - s.ay) / s.L, ny = (s.bx - s.ax) / s.L;
      add("pole", s.ax + nx * 7.2, s.ay + ny * 7.2, 0, {}, 1);
      if (R2.chance(0.1)) add(R2.pick(["car_wreck", "car_sedan", "car_van", "tires"]), (s.ax + s.bx) / 2 - nx * 7.5, (s.ay + s.by) / 2 - ny * 7.5, R2.range(0, 6), { color: R2.int(0, 6) }, 0.3);
    }
    if (LOOSE.size > 400) LOOSE.clear();
    LOOSE.set(ck, L);
    return L;
  }
  function outpost(P, L, R2, key) {
    const c = Math.cos(P.dir), s = Math.sin(P.dir), at = (type, u, v, r = 0, o = {}) => L.push(Object.assign({ type, x: P.x + u * c - v * s, y: P.y + u * s + v * c, rot: P.dir + r, v: R2.int(0, 7), _r: 2, gid: key * 1024 + L.length }, o));
    if (P.kind === "fort") {
      for (let k = -4; k <= 4; k++) {
        at("hesco", 7, k * 1.08, 0);
        if (Math.abs(k) > 1) at("hesco", -7, k * 1.08, 0);
      }
      for (let k = -5; k <= 5; k++) if (Math.abs(k) > 0) {
        at("hesco", k * 1.08, 5.4, 0);
        if (k !== 2) at("hesco", k * 1.08, -5.4, 0);
      }
      for (const v of [-1.4, 0, 1.4]) at("sandbags", 9.2, v * 1.3, 1.57);
      for (const v of [-6, 6]) at("sandbags", 8.2, v, 1.57);
      at("ammo", 2, 3.8, 0);
      at("crate", -3.2, 3.6, 0.2);
      at("crate_s", -2.2, 3.9, 0.7);
      at("barrel", -4.6, -3.8);
      at("ammo_dump", -3.6, -3.4 + 0.4, 0);
    } else if (P.nu) works(P.kind, at, R2);
    else {
      for (const [u, v, r] of [[2.6, -1.3, 1.57], [2.6, 0, 1.57], [2.6, 1.3, 1.57], [1.4, 2.4, 0.3], [1.4, -2.4, -0.3], [0, 2.7, 0], [0, -2.7, 0]]) at("sandbags", u, v, r);
      at("crate_s", -0.6, 1.5, 0.4);
      at("ammo", -0.8, -1.6, 0);
      at("rocks", -3.5, 3.4, 0.6);
      at("rocks", 4.6, -3.2, 2, { scale: 1.2 });
      at("shrub", -3.2, -3.6, 0);
    }
  }
  var ZIG = [[-0.8, -12.2], [1.7, -7.4], [-0.2, -2.6], [1.8, 2.2], [-0.2, 6.8], [1.6, 11.6]];
  var wall = (at, a, b, off, o = {}, skip = null) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.max(1, Math.round(L / 2.1)), nx = Math.sin(h), ny = -Math.cos(h);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      if (skip && skip(t, k)) continue;
      at("berm", a[0] + (b[0] - a[0]) * t + nx * off, a[1] + (b[1] - a[1]) * t + ny * off, h, o);
    }
  };
  var floor = (at, a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.max(1, Math.round(L / 2.4));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      at("trench", a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, h, { w: L / n + 0.5 });
    }
  };
  var wires = (at, u, v0, v1, gap) => {
    for (let v = v0; v <= v1; v += 3.05) if (Math.abs(v - gap) > 1.6) at("wire", u + Math.sin(v * 1.7) * 0.35, v, Math.PI / 2 + Math.sin(v * 2.3) * 0.08);
  };
  function works(kind, at, R2) {
    if (kind === "trench") {
      for (let k = 0; k + 1 < ZIG.length; k++) {
        wall(at, ZIG[k], ZIG[k + 1], 1.3);
        wall(at, ZIG[k], ZIG[k + 1], -1.3, { h: 0.85 }, (t) => k === 2 && t < 0.62);
      }
      for (const v of [-12.8, 12.2]) at("berm", v < 0 ? -1 : 1.7, v, 0);
      wall(at, [-7.4, -1.6], [-2.3, -1.6], 1.25, { h: 0.95 });
      wall(at, [-7.4, -1.6], [-2.6, -1.6], -1.25, { h: 0.95 });
      at("ammo", -8.3, -0.2, 0.2);
      at("crate", -8.8, -1.7, 0);
      at("crate_s", -8.2, -3, 0.5);
      at("sandbags", -9.9, -1.6, 1.57);
      at("sandbags", -9.4, 0.5, 0.5);
      at("sandbags", -9.4, -3.7, -0.5);
      at("barrel", -6.6, 1.2);
      wires(at, 9.5, -12.2, 12.4, 6.6);
      at("camo_net", 0.6, 2.4, 0.1);
      at("hedgehog", 8.4, 13.6);
      at("hedgehog", 8.2, -13.8);
      for (let k = 0; k + 1 < ZIG.length; k++) floor(at, ZIG[k], ZIG[k + 1]);
      floor(at, [-7.6, -1.6], [-0.6, -1.6]);
    } else if (kind === "nest") {
      for (let k = 0; k < 11; k++) {
        const a = -2.55 + k * 0.51;
        at("sandbags", 0.1 + Math.cos(a) * 2.25, Math.sin(a) * 2.25, a + Math.PI / 2);
      }
      for (const v of [-3.9, 3.9]) {
        at("berm", 1.4, v, 1.2 * Math.sign(v));
      }
      at("ammo", -1.3, 1.1, 0.3);
      at("crate_s", -1.5, -1, 0.1);
      at("camo_net", -0.4, 0, 1.57, { w: 5.4, d: 5 });
      wires(at, 7.4, -6.2, 6.4, 3.1);
      at("rocks", 4.6, -4.8, 1, { scale: 1.1 });
      at("shrub", -3.4, 3.6, 0);
    } else if (kind === "dugin") {
      for (const [u, v, r] of [[4.7, -1.7, 1.57], [4.75, 0, 1.57], [4.7, 1.7, 1.57]]) at("berm", u, v, r, { h: 1.3 });
      for (const s of [-1, 1]) for (const [u, r] of [[3.4, 0.35], [1.2, 0], [-1.1, 0], [-3.2, 0]]) at("berm", u, s * (u > 3 ? 2.65 : 2.75), -s * r, { h: 1.3 });
      for (const s of [-1, 1]) {
        for (const [u, v, r] of [[4.9, 7, 1.57], [4.4, 5.9, 0.4], [4.4, 8.1, -0.4]]) at("sandbags", u, s * v, s * r);
        at("trench", 3.9, s * 7, 1.57, { w: 2, d: 1.4 });
      }
      at("ammo", -5.6, 2.6, 0.2);
      at("ammo", -6.2, 1.6, 1.4);
      at("crate", -5.4, -2.8, 0.1);
      at("barrel", -6.6, -2.2);
      at("barrel", -6.9, -2.9);
      at("camo_net", -2.2, 0, 0, { w: 6.2, d: 7.2 });
      at("hedgehog", 9.5, -4.4);
      at("hedgehog", 9.9, 0.6);
      at("hedgehog", 9.3, 5.2);
    } else if (kind === "pit") {
      for (let k = 0; k < 9; k++) {
        const a = -2.51 + k * 0.6275;
        at("berm", Math.cos(a) * 3.15, Math.sin(a) * 3.15, a + Math.PI / 2, { h: 1, w: 2.4 });
      }
      at("ammo", 0.4, 1.9, 0.1);
      at("crate_s", -0.9, -1.9, 0.4);
      at("ammo", 1.5, -1.6, -0.7);
      for (const [u, v, r] of [[-5.4, 3.4, 0], [-6.4, 4.4, 1.57], [-4.4, 4.4, 1.57]]) at("sandbags", u, v, r);
      at("crate", -5.6, -3.3, 0.2);
      at("camo_net", -5.2, 4.8, 0.2, { w: 4.6, d: 4 });
      at("trench", 0, 0, 0, { w: 3.6, d: 3.2 });
    } else if (kind === "redoubt") {
      for (let k = -12; k <= 12; k++) {
        at("hesco", k * 1.08, -11.4);
        at("hesco", k * 1.08, 11.4);
      }
      for (let k = -10; k <= 10; k++) {
        at("hesco", -13, k * 1.08);
        if (k < 3 || k > 7) at("hesco", 13, k * 1.08);
      }
      for (const [u, v] of [[15.4, 3.4], [16.2, 7.6]]) at("hedgehog", u, v);
      at("jersey", 10.4, 5.4, 1.57);
      for (const [u, v, a0] of [[13.2, -11.6, -0.8], [-13.2, 11.6, 2.35]]) for (let k = -2; k <= 2; k++) {
        const a = a0 + k * 0.52;
        at("sandbags", u + Math.cos(a) * 2.3, v + Math.sin(a) * 2.3, a + Math.PI / 2);
      }
      at("container", -8.4, -8.6, 0, { col: 1 });
      at("container", -8.4, 8.4, 0, { col: 2 });
      at("container", -1.4, 8.4, 0, { col: 3 });
      at("ammo_dump", -10.6, -2.6, 1.57);
      at("genset", -10.4, 2.6, 1.57);
      at("camo_net", -1.6, -7.6, 0, { w: 7, d: 5.4 });
      for (const [u, v] of [[-3.2, -8.8], [-0.8, -8.8]]) at("bunk", u, v, 0);
      at("crate", 1.4, -8.9, 0.1);
      at("crate", 2.6, -8.6, 0.5);
      at("radio_desk", 4.6, 8.9, 0);
      at("table_p", 1.6, -6.6);
      at("barrel", 6.2, 9.6);
      at("barrel", 7, 9.4);
      at("tires", 9.4, 9.4);
      for (const [u, v, r] of [[11.6, -6.4, 1.57], [11.6, -1.4, 1.57], [-11.4, 8.4, 1.57], [0, -10.2, 0], [5.6, 10.2, 0]]) at("sandbags", u, v, r);
      wires(at, 18.4, -11.8, 1.2, 99);
    } else if (kind === "block") {
      for (const [u, v] of [[-9.6, 3.1], [-8.6, 4.4], [-4.8, -3.1], [-3.8, -4.4], [4.6, 3.1], [5.6, 4.4], [9.4, -3.1], [10.4, -4.4]]) at("hedgehog", u, v);
      at("car_wreck", -0.6, 6.6, 0.5);
      for (const s of [-1, 1]) {
        for (const [u, v, r] of [[2.7, 8.4, 1.57], [2.7, 10.3, 1.57], [0.9, 11.6, 0], [-1.4, 11.6, 0]]) if (s < 0 || v > 9) at("berm", u, s * v, r);
        wires(at, 11.6, s > 0 ? 6.2 : -12.4, s > 0 ? 12.4 : -6.2, 99);
      }
      at("sandbags", 1.6, 7.6, 0.3);
      at("ammo", -1.4, -9.8, 0.2);
      at("barrel", 0.8, -10.4);
      at("tires", -2.6, -7, 0);
      at("camo_net", 0.2, -9.6, 0, { w: 5.4, d: 4.6 });
      at("crate_s", -1.8, 9.8, 0.6);
    }
  }
  var OUTP = {
    control: ["Control", [[1.5, 6, "akm", "leader"], [-7, 6, "akm"], [2, -6, "ak74"], [-3, 10, "pkm"], [-8, -6, "akm"], [4, 7.5, "ak74"]]],
    fort: ["Fort\xEDn", [[5.4, 0, "pkm"], [5.4, 2.6, "akm", "leader"], [5.2, -2.8, "akm"], [0, 2.4, "ak74"], [-5, 0, "akm"], [-1, -2.4, "ak74"], [8.4, 1, "akm"], [2, -3.4, "akm"]]],
    obs: ["Observaci\xF3n", [[1.4, 0.6, "svd", "leader"], [0.6, -1.1, "ak74"], [-1.6, 0.4, "akm"]]],
    // quinto dato: arma fija que atiende (GUNS)
    trench: ["Trinchera", [[1.2, 2.2, "akm", void 0, 0], [0.4, -4.4, "akm", "leader"], [0.4, 5.4, "pkm"], [0.3, -9.4, "ak74"], [0.8, 9.6, "akm"], [-0.4, -1.4, "akm"], [-6, -1.6, "ak74"], [1.3, -7.2, "svd"], [-0.4, -11.6, "akm"]]],
    nest: ["Nido", [[0, 0, "akm", void 0, 0], [-0.7, -1.2, "akm", "leader"], [-2.8, 1.6, "ak74"], [1.2, 5.2, "akm"]]],
    dugin: ["Blindado", [[3.8, 7, "pkm", "leader"], [3.8, -7, "akm"], [-5, 0.6, "ak74"], [3.6, 6.4, "akm"], [-5.4, -1.2, "akm"], [3.6, -6.4, "ak74"], [-6, 0, "akm"]]],
    pit: ["Mortero", [[-0.8, 0.2, "akm", "leader"], [0.4, -1, "ak74"], [-5.4, 4.3, "akm"], [-4, -1.6, "akm"]]],
    redoubt: ["Reducto", [[13.2, -11.6, "akm", void 0, 0], [10.6, -3.6, "akm", "leader"], [-13.2, 11.6, "akm", void 0, 1], [10.8, -6.4, "pkm"], [11.4, 4.4, "akm"], [2, 3, "ak74"], [-5, -3, "akm"], [-2, -6.4, "ak74"], [4.6, 7.4, "ak74"], [6, -2, "akm"], [-9, 5.4, "akm"], [0, -9.2, "svd"], [-6, 2, "akm"], [8, 7, "ak74"]]],
    block: ["Corte", [[1.4, -9.2, "akm", void 0, 0], [-0.6, -8.8, "akm", "leader"], [1.4, 9.4, "akm"], [-0.4, 10.2, "ak74"], [-2.4, 7.8, "akm"], [-4, -6.4, "ak74"]]]
  };
  var GUNS = { trench: [[2.15, 2.2, 0, "pkm", 1, 1.3]], nest: [[0.9, 0, 0, "dshk", 1.35, 1.32]], redoubt: [[14.2, -12.4, -0.55, "dshk", 1.3, 1.32], [-14, 12.5, 2.4, "pkm", 1.3, 1.3]], block: [[2.05, -9.2, 0, "pkm", 1.1, 1.3]] };
  function post(D, P, ox, oy, R2) {
    const [nm, L] = OUTP[P.kind || "control"], c = Math.cos(P.dir), s = Math.sin(P.dir), at = (u, v) => [P.x + u * c - v * s - ox, P.y + u * s + v * c - oy], sq = nm + " " + (P.id + 1);
    for (const [u, v, r, kind, a, z] of GUNS[P.kind] || []) {
      const [x, y] = at(u, v);
      D.emplacements.push({ x, y, dir: P.dir + r, arc: [-a, a], kind, z });
    }
    for (const [u, v, w, r, m] of L) {
      const [x, y] = at(u, v);
      D.spawns.push({ sq, x, y, dir: P.dir + (u > 0 || P.nu ? 0 : Math.PI), wpn: w, st: "idle", role: r, mount: m });
    }
  }
  function genChunk(T4, key, diff2 = "veterano") {
    const C = T4.C, X = key % C, Y = key / C | 0, s = T4.siteOfChunk(X, Y), src = s ? town(T4, s) : wild(T4, X, Y), W = src.W, D = src.D, gx = X * CH_M, gy = Y * CH_M, ox = s ? s.r[0] : gx, oy = s ? s.r[1] : gy, lx = gx - ox, ly = gy - oy, bx = lx * 8, by = ly * 8, nx = bx / 2, ny = by / 2;
    const out = { key, site: s ? s.id : 0 }, cut = (a, w, x, y, n) => {
      const o = new a.constructor(n * n);
      for (let r = 0; r < n; r++) {
        const i = (y + r) * w + x;
        o.set(a.subarray(i, i + n), r * n);
      }
      return o;
    };
    for (const k of ["top", "lo", "hi", "smat", "lmat", "flag", "gmat", "gvar", "dust", "block", "bid"]) out[k] = cut(W[k], W.gw, bx, by, CH_C);
    for (const k of ["walk", "nav", "air", "navDoor"]) out[k] = cut(W[k], W.nw, nx, ny, 256);
    const inC = (x, y) => x >= lx && x < lx + CH_M && y >= ly && y < ly + CH_M, G1 = (o, extra) => Object.assign({}, o, { x: o.x + ox, y: o.y + oy }, extra), base = (s ? s.c[1] * C + s.c[0] : key) * 1024;
    const has = /* @__PURE__ */ new Set();
    for (let i = 0; i < CELLS; i += 3) if (out.bid[i]) has.add(out.bid[i]);
    for (let i = 0; i < CELLS; i++) if (out.bid[i] && !has.has(out.bid[i])) has.add(out.bid[i]);
    out.bld = [...has].map((b) => {
      const B = W.bld[b];
      return { local: b, key: s.id * 256 + b, roof: B.roof, tint: B.tint, h: B.h, rects: B.rects.map((r) => [r[0] + ox, r[1] + oy, r[2] + ox, r[3] + oy]) };
    });
    out.props = [];
    out.refs = [];
    const cp = new Uint16Array(CELLS);
    D.props.forEach((p, k) => {
      const id = p.gid ?? base + k, own = !p.foreign && inC(p.x, p.y);
      let q = null;
      if (p.hp > 0) {
        let n = 0;
        for (const i of p.cells) {
          const cx = i % W.gw - bx, cy = (i / W.gw | 0) - by;
          if (cx < 0 || cy < 0 || cx >= CH_C || cy >= CH_C) continue;
          if (!n++) out.refs.push({ id, type: p.type, x: p.x + ox, y: p.y + oy, hp: p.hp });
          cp[cy * CH_C + cx] = out.refs.length;
        }
      }
      if (own) {
        q = G1(p, { id });
        delete q.cells;
        delete q.def;
        delete q._r;
        out.props.push(q);
      }
    });
    out.cprop = cp;
    out.doors = [];
    D.doors.forEach((d, k) => {
      const r = d.rect;
      if (!(r[0] < lx + CH_M && r[2] > lx && r[1] < ly + CH_M && r[3] > ly)) return;
      const id = base + k, h = Math.imul(T4.seed + 7 ^ Math.imul(id + 1, 2654435761), 1597334677) >>> 0;
      out.doors.push({ id, rect: [r[0] + ox, r[1] + oy, r[2] + ox, r[3] + oy], o: d.o, w: d.w, mat: d.mat, swing: d.swing, kind: d.kind, hinge: [d.hinge[0] + ox, d.hinge[1] + oy], open: false, ang: 0, target: 0, startOpen: d.startOpen, hp: d.hp, locked: d.kind === "door" && !d.startOpen && h % 100 < 16 });
    });
    for (const k of ["lights", "emitters", "marks"]) out[k] = D[k].filter((q) => inC(q.x, q.y)).map((q) => G1(q));
    out.emplacements = [];
    D.emplacements.forEach((e, k) => {
      if (inC(e.x, e.y)) out.emplacements.push(G1(e, { id: (s ? s.id : 200 + key) * 8 + k, local: k }));
    });
    const SP = arm(thin(D.spawns.map((q) => Object.assign({}, q)), diff2)), sid = s ? s.id : 200 + key;
    out.spawns = SP.filter((q) => inC(q.x, q.y)).map((q) => G1(q, { sq: (s ? s.name + " \xB7 " : "") + q.sq, mount: q.mount === void 0 ? void 0 : sid * 8 + q.mount, route: q.route ? q.route.map((p) => [p[0] + ox, p[1] + oy]) : void 0 }));
    return out;
  }
  var transferables = (p) => {
    const L = [];
    for (const k in p) if (ArrayBuffer.isView(p[k])) L.push(p[k].buffer);
    return L;
  };

  // js/worker/genWorker.js
  var T3 = null;
  var diff = "veterano";
  onmessage = (e) => {
    const m = e.data;
    if (m.seed !== void 0) {
      T3 = new Territory(m.seed, m.size);
      diff = m.diff;
      return;
    }
    const t = performance.now(), p = genChunk(T3, m.key, diff);
    p.ms = performance.now() - t;
    postMessage(p, transferables(p));
  };
})();
