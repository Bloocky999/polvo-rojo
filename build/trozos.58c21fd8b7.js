(() => {
  // js/world/materials.js
  var GM = { SAND: 0, DIRT: 1, GRAVEL: 2, ASPHALT: 3, PAVER: 4, CURB: 5, SLAB: 6, TILE: 7, WOODF: 8, GRASS: 9, RUBBLE: 10, GARAGE: 11, TERRAZZO: 12, THRESH: 13, ROCK: 14, SLOPE: 15, WATER: 16, CARPET: 17, LINO: 18, PLATE: 19, MARBLE: 20 };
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
  var TRACK = 8;
  var trackOf = (a) => TRACK + (Math.round(a / Math.PI * 64) % 64 + 64) % 64;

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
  function fieldKernel(air, nw, nh, lx, ly, D, P2, hp, hf) {
    D.fill(1e9);
    const cl3 = (v, a, b) => v < a ? a : v > b ? b : v, s = cl3(Math.floor(ly * 4), 0, nh - 1) * nw + cl3(Math.floor(lx * 4), 0, nw - 1);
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
    P2[s] = -1;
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
          P2[n] = c;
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
  var RX = [-1, 0, 1, -1, 1, -1, 0, 1];
  var RY = [-1, -1, -1, 0, 0, 1, 1, 1];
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
    // las calles de un barrio, de tierra: fuera el asfalto, la pintura del suelo, las rejillas y los bordillos a rayas. marks: marcas del mapa
    dirtRoads(marks) {
      const up = trackOf(Math.PI / 2), along = trackOf(0);
      for (let i = 0; i < this.n; i++) {
        const g = this.gmat[i];
        if (g !== GM.ASPHALT && g !== GM.CURB) continue;
        const free = this.top[i] <= 0.2 || this.flag[i] & F_PROP;
        if (g === GM.CURB) {
          if (free) this.gvar[i] = 0;
          continue;
        }
        this.gmat[i] = GM.DIRT;
        if (free) {
          const v = this.gvar[i];
          this.gvar[i] = v === 0 ? along : v === 2 ? up : 1;
        }
      }
      const out = { dash: 1, line: 1, zebra: 1, stop: 1, drain: 1, manhole: 1, bay: 1 };
      for (let k = marks.length - 1; k >= 0; k--) if (out[marks[k].type]) marks.splice(k, 1);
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
    // Es lo que más se pregunta en un combate grande (cada cual mira a cada uno), así que lleva su propio recorrido: el de trace(), pero sin llamar
    // a nadie por celda y saltando de una a la vecina sin volver a buscar el trozo. Da lo mismo que trace() con opaqueSeg().
    losHard(ax, ay, az, bx, by, bz) {
      const dx = bx - ax, dy = by - ay, dz = bz - az, ex = Math.floor(bx * INV), ey = Math.floor(by * INV), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, tdx = dx !== 0 ? Math.abs(CELL / dx) : 1e9, tdy = dy !== 0 ? Math.abs(CELL / dy) : 1e9, top = this.top, zl = az < bz ? az : bz, ch = !!this.tab, gw = this.gw, gh = this.gh, w = ch ? 512 : gw;
      let cx = Math.floor(ax * INV), cy = Math.floor(ay * INV), tx = dx !== 0 ? (sx > 0 ? (cx + 1) * CELL - ax : ax - cx * CELL) / Math.abs(dx) : 1e9, ty = dy !== 0 ? (sy > 0 ? (cy + 1) * CELL - ay : ay - cy * CELL) / Math.abs(dy) : 1e9, t0 = 0, i = this.at(cx, cy);
      const si = i, ei = this.at(ex, ey), n = Math.abs(ex - cx) + Math.abs(ey - cy) + 2;
      for (let k = 0; k < n; k++) {
        if (i < 0) return false;
        const t1 = tx < ty ? tx < 1 ? tx : 1 : ty < 1 ? ty : 1;
        if (top[i] > zl && i !== si && i !== ei && this.opaqueSeg(i, az + dz * t0, az + dz * t1)) return false;
        if (t1 >= 1) break;
        if (tx < ty) {
          const c = cx + sx;
          i = (ch ? (c ^ cx) >> 9 : c < 0 || c >= gw) ? this.at(c, cy) : i + sx;
          cx = c;
          t0 = tx;
          tx += tdx;
        } else {
          const c = cy + sy;
          i = (ch ? (c ^ cy) >> 9 : c < 0 || c >= gh) ? this.at(cx, c) : i + sy * w;
          cy = c;
          t0 = ty;
          ty += tdy;
        }
      }
      return !(this.leafBlock && this.leafBlock(ax, ay, az, bx, by, bz));
    }
    // Número de obstáculos acústicos entre dos puntos y transmisión resultante (a altura de oído)
    transmission(ax, ay, bx, by, z = 1.5) {
      let tr = 1, walls = 0, last = 0;
      const dx = bx - ax, dy = by - ay, ex = Math.floor(bx * INV), ey = Math.floor(by * INV), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, tdx = dx !== 0 ? Math.abs(CELL / dx) : 1e9, tdy = dy !== 0 ? Math.abs(CELL / dy) : 1e9, top = this.top, ch = !!this.tab, gw = this.gw, gh = this.gh, w = ch ? 512 : gw;
      let cx = Math.floor(ax * INV), cy = Math.floor(ay * INV), tx = dx !== 0 ? (sx > 0 ? (cx + 1) * CELL - ax : ax - cx * CELL) / Math.abs(dx) : 1e9, ty = dy !== 0 ? (sy > 0 ? (cy + 1) * CELL - ay : ay - cy * CELL) / Math.abs(dy) : 1e9, i = this.at(cx, cy);
      const si = i, ei = this.at(ex, ey), n = Math.abs(ex - cx) + Math.abs(ey - cy) + 2;
      for (let k = 0; k < n && i >= 0; k++) {
        if (i !== si && i !== ei) {
          const m = top[i] > z ? this.solidAt(i, z) : 0;
          if (m && m !== last) {
            tr *= SMP[m].tl;
            walls++;
          }
          last = m;
          if (tr < 2e-3) break;
        }
        if ((tx < ty ? tx : ty) >= 1) break;
        if (tx < ty) {
          const c = cx + sx;
          i = (ch ? (c ^ cx) >> 9 : c < 0 || c >= gw) ? this.at(c, cy) : i + sx;
          cx = c;
          tx += tdx;
        } else {
          const c = cy + sy;
          i = (ch ? (c ^ cy) >> 9 : c < 0 || c >= gh) ? this.at(cx, c) : i + sy * w;
          cy = c;
          ty += tdy;
        }
      }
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
      const gw = this.gw, gh = this.gh, n = this.n, S3 = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const g = this.gmat[i];
        S3[i] = g === GM.SAND ? 1 : g === GM.DIRT || g === GM.RUBBLE || g === GM.GRASS ? 0.55 : 0;
        if (this.block[i]) S3[i] *= 0.3;
      }
      const tmp = new Float32Array(n), R2 = 13;
      for (let pass = 0; pass < 2; pass++) {
        for (let y = 0; y < gh; y++) {
          let acc = 0;
          for (let x = -R2; x < gw + R2; x++) {
            const xa = x + R2, xr = x - R2 - 1;
            if (xa < gw && xa >= 0) acc += S3[y * gw + xa];
            if (xr >= 0 && xr < gw) acc -= S3[y * gw + xr];
            if (x >= 0 && x < gw) tmp[y * gw + x] = acc / (2 * R2 + 1);
          }
        }
        for (let x = 0; x < gw; x++) {
          let acc = 0;
          for (let y = -R2; y < gh + R2; y++) {
            const ya = y + R2, yr = y - R2 - 1;
            if (ya < gh && ya >= 0) acc += tmp[ya * gw + x];
            if (yr >= 0 && yr < gh) acc -= tmp[yr * gw + x];
            if (y >= 0 && y < gh) S3[y * gw + x] = acc / (2 * R2 + 1);
          }
        }
      }
      const base = [0, 0, 0, 0.22, 0.3, 0.25, 0.2, 0.06, 0.05, 0, 0, 0.15, 0.06, 0.15];
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const i = y * gw + x, g = this.gmat[i], nz = fbm2(x * 0.03, y * 0.03, 4, 7), nz2 = fbm2(x * 0.11, y * 0.11, 3, 3);
        let d = (base[g] || 0) * (0.4 + nz * 1.2) + S3[i] * 0.9 * (0.35 + nz2);
        if (this.bid[i] && this.hi[i] > this.lo[i]) d *= 0.35;
        if (g === GM.DIRT && this.gvar[i] >= 8) d *= 0.35;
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
      const N2 = this.nw * this.nh;
      for (const k of ["walk", "nav", "air", "navDoor"]) this[k] = new Uint8Array(N2);
    }
    // transitable de verdad: la casilla y las ocho de alrededor están libres (medio cuerpo de margen)
    erode(a, c, b, d) {
      const walk = this.walk, nav = this.nav;
      for (let y = c; y < d; y++) for (let x = a; x < b; x++) {
        const n = this.nat(x, y);
        if (n < 0) continue;
        let ok = walk[n];
        if (ok) for (let k = 0; k < 8 && ok; k++) {
          const m = this.nat(x + RX[k], y + RY[k]);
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
    allocRoute(B) {
      const n = B * 8, k = n * 2;
      this._cg = new Float32Array(n);
      this._cp = new Int32Array(n);
      this._cs = new Uint32Array(n);
      this._cc = new Uint32Array(n);
      this._cor = new Uint32Array(B);
      this._num = new Uint32Array(B);
      this._rem = new Float32Array(B);
      this._chp = new Int32Array(k);
      this._chf = new Float32Array(k);
    }
    // ---- plano grueso para las rutas: bloques de 1 m, partidos en las zonas que de verdad se comunican por dentro (hasta 8
    // por bloque). Las uniones entre zonas son exactas: si por aquí no hay camino, no lo hay. Se rehace solo donde cambia
    coarse() {
      const nw = this.nw, nh = this.nh, ns = this.ns;
      this.cw = Math.ceil(nw / 4);
      this.ch = Math.ceil(nh / 4);
      const nav = this.nav, B = this.nBlk;
      if (!this.lab || this.lab.length !== nav.length) {
        this.lab = new Uint8Array(nav.length);
        this.cD = new Uint8Array(B);
        this.cF = new Uint8Array(B);
        this._cq = [[0, 0, nw, nh]];
        this.allocRoute(B);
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
    // zonas a las que se llega desde una, hasta max. to: se busca esa. Devuelve 1 si la encuentra, 0 si el recinto se acaba antes (está cerrado) y -1 si es grande
    flood(c0, to, max) {
      if (!this._fs || this._fs.length !== this.nBlk * 8) {
        this._fs = new Uint32Array(this.nBlk * 8);
        this._fn = 0;
        this._fq = new Int32Array(4096);
      }
      const V2 = this._fs, m = ++this._fn, Q = this._fq, lab = this.lab, ns = this.ns;
      let h = 0, e = 0;
      Q[e++] = c0;
      V2[c0] = m;
      const put = (n) => {
        const c = this.blk(n) * 8 + lab[n] - 1;
        if (V2[c] !== m) {
          V2[c] = m;
          Q[e++] = c;
        }
      };
      while (h < e) {
        if (h >= max || e > 4080) return -1;
        const c = Q[h++];
        if (c === to) return 1;
        const l = (c & 7) + 1, x0 = this.blkX(c >> 3) * 4, y0 = this.blkY(c >> 3) * 4, i0 = this.nat(x0, y0), w = this.nat(x0 - 1, y0), d = this.nat(x0 + 4, y0), u = this.nat(x0, y0 - 1), o = this.nat(x0, y0 + 4);
        for (let k = 0; k < 4; k++) {
          const r = k * ns;
          if (w >= 0 && lab[i0 + r] === l && lab[w + r]) put(w + r);
          if (d >= 0 && lab[i0 + r + 3] === l && lab[d + r]) put(d + r);
          if (u >= 0 && lab[i0 + k] === l && lab[u + k]) put(u + k);
          if (o >= 0 && lab[i0 + 3 * ns + k] === l && lab[o + k]) put(o + k);
        }
      }
      return 0;
    }
    // ¿es un recinto del que no se puede salir andando? (menos de unos 150 m²)
    shut(n) {
      if (n < 0) return true;
      if (!this.lab || this._cq.length || this.lab.length !== this.nav.length) this.coarse();
      return this.flood(this.blk(n) * 8 + this.lab[n] - 1, -1, 150) === 0;
    }
    // ruta gruesa de t a s: marca un pasillo de ±2 m a su alrededor, numera sus bloques y apunta lo que falta desde cada uno.
    // false: no se puede llegar (por lo que hay cargado)
    corridor(s, t) {
      if (!this.lab || this._cq.length || this.lab.length !== this.nav.length) this.coarse();
      const ns = this.ns, lab = this.lab, F = this.cF, g = this._cg, par = this._cp, st = this._cs, cl3 = this._cc, hp = this._chp, hf = this._chf, stamp = this._stamp, C = (n) => this.blk(n) * 8 + lab[n] - 1, a = C(t), b = C(s), bx = this.blkX(b >> 3), by = this.blkY(b >> 3);
      if (this.flood(b, a, 150) === 0 || this.flood(a, b, 150) === 0) return false;
      let hs = 0, ok = false, left = this.maxExp || 1e9;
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
        if (cl3[n] === stamp) return;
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
        if (cl3[c] === stamp) continue;
        cl3[c] = stamp;
        if (c === b) {
          ok = true;
          break;
        }
        if (--left < 0) break;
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
        const N2 = Math.max(65536, Math.ceil(need * 1.5));
        this._g = new Float32Array(N2);
        this._p = new Int32Array(N2);
        this._st = new Uint32Array(N2);
        this._cl = new Uint32Array(N2);
        this._hp = new Int32Array(N2 * 2);
        this._hf = new Float32Array(N2 * 2);
        this._bx = new Int32Array(N2 / 16 + 1);
        this._by = new Int32Array(N2 / 16 + 1);
      }
      const dk = this.doorCost || 1.5, nav = this.nav, LF = this.leafN, door = this.navDoor, cor = this._cor, num = this._num, rem = this._rem, g = this._g, par = this._p, st = this._st, cl3 = this._cl, hp = this._hp, hf = this._hf, stamp = this._stamp, L = this._bn, BX = this._bx, BY = this._by;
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
        if (cl3[c] === stamp) continue;
        cl3[c] = stamp;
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
          if (cl3[q] === stamp) continue;
          if (k >= 4) {
            const h = this.nat(x, cy), v = this.nat(cx, y);
            if (h < 0 || v < 0 || !nav[h] || !nav[v]) continue;
          }
          const ng = g[c] + DC[k] + (door[n] ? dk : 0) + (LF && LF[n] ? 10 : 0);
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
      const V2 = this.airWindow(lx, ly), N2 = V2.nw * V2.nh;
      if (!this.sDist || this.sDist.length !== N2) {
        this.sDist = new Float32Array(N2);
        this.sPar = new Int32Array(N2);
      }
      if (!this._sh || this._sh.length !== N2 * 2) {
        this._sh = new Int32Array(N2 * 2);
        this._shf = new Float32Array(N2 * 2);
      }
      fieldKernel(V2.air, V2.nw, V2.nh, lx - V2.x0 / 4, ly - V2.y0 / 4, this.sDist, this.sPar, this._sh, this._shf);
      this.sWin = V2;
      this.sfOrigin = [lx, ly];
    }
    // Camino del sonido desde una fuente: longitud por el aire y punto aparente (último hueco visible)
    soundPath(sx, sy) {
      if (!this.sDist) return null;
      const V2 = this.sWin, nw = V2.nw, S3 = this.sDist, X = Math.floor(sx * 4) - V2.x0, Y = Math.floor(sy * 4) - V2.y0;
      if (X < -8 || Y < -8 || X > nw + 8 || Y > V2.nh + 8) return null;
      let n = clamp(Y, 0, V2.nh - 1) * nw + clamp(X, 0, nw - 1);
      if (S3[n] > 1e8) {
        let best = -1, bd = 1e9;
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
          const m = n + dy * nw + dx;
          if (m >= 0 && m < S3.length && S3[m] < bd) {
            bd = S3[m];
            best = m;
          }
        }
        if (best < 0 || bd > 1e8) return null;
        n = best;
      }
      const len = S3[n];
      const [lx, ly] = this.sfOrigin;
      let px = sx, py = sy, steps = 0;
      for (let m = n; m !== -1 && steps < 600; m = this.sPar[m], steps++) {
        const x = (m % nw + V2.x0 + 0.5) * 0.25, y = ((m / nw | 0) + V2.y0 + 0.5) * 0.25;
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
      const N2 = 16, ds = [];
      let encl = 0;
      for (let a = 0; a < N2; a++) {
        const ang = a / N2 * Math.PI * 2, dx = Math.cos(ang), dy = Math.sin(ang);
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
      const r = { v: this.airVersion, roof: this.roofed(x, y), mean: ds.reduce((s, v) => s + v, 0) / N2, med: ds[N2 >> 1], min: ds[0], encl: encl / N2, max: ds[N2 - 1] };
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
    foco: { w: 1.1, d: 0.9, h: 1.2, mat: SM.STEEL, hp: 3 },
    genset: { w: 3, d: 1.5, h: 1.7, mat: SM.STEEL, hp: 900, demo: 1, emitter: "generator" },
    fuel_tank: { w: 6.2, d: 6.2, h: 5.6, mat: SM.STEEL, circle: 1 },
    haybale: { w: 1.2, d: 0.9, h: 0.9, mat: SM.FABRIC },
    rocks: { w: 1.6, d: 1.2, h: 0.6, mat: SM.STONE, mound: 0.95 },
    // las misiones de barrio (sim/tasks.js): un helicóptero en el suelo, artefactos y papeles
    uh60: { w: 8.6, d: 2.4, h: 2.3, mat: SM.VEHICLE },
    uh60_quemado: { w: 8.6, d: 2.4, h: 1.9, mat: SM.VEHICLE },
    uh60_cola: { w: 6.1, d: 0.8, h: 1.5, mat: SM.VEHICLE },
    uh60_pala: { w: 6.8, d: 0.55, h: 0, mat: 0 },
    bomba: { w: 0.95, d: 0.6, h: 0, mat: 0 },
    bomba_no: { w: 0.95, d: 0.6, h: 0, mat: 0 },
    maletin: { w: 0.5, d: 0.36, h: 0, mat: 0 },
    // enseres planos (dress.js): solo dibujo
    deco: { w: 1, d: 1, h: 0, mat: 0 },
    roofkit: { w: 1, d: 1, h: 0, mat: 0 },
    // interiores de las operaciones (world/interior.js); los dibuja render/paintIn.js
    cama: { w: 2.05, d: 1.5, h: 0.6, mat: SM.FABRIC },
    mesilla: { w: 0.45, d: 0.4, h: 0.55, mat: SM.WOOD },
    alfombra: { w: 3, d: 2, h: 0, mat: 0 },
    maleta: { w: 0.66, d: 0.44, h: 0.3, mat: SM.FABRIC },
    librero: { w: 1.4, d: 0.34, h: 2, mat: SM.WOOD },
    maceta: { w: 0.44, d: 0.44, h: 1.1, mat: SM.PLASTIC, circle: 1, hp: 4 },
    papelera: { w: 0.32, d: 0.32, h: 0.5, mat: SM.PLASTIC, circle: 1, hp: 2 },
    inodoro: { w: 0.4, d: 0.66, h: 0.75, mat: SM.STONE },
    lavabo: { w: 0.6, d: 0.46, h: 0.86, mat: SM.STONE },
    ducha: { w: 0.9, d: 0.9, h: 0.08, mat: SM.STONE },
    banera: { w: 1.7, d: 0.75, h: 0.55, mat: SM.APPLIANCE },
    cocina: { w: 0.62, d: 0.62, h: 0.9, mat: SM.APPLIANCE },
    lavadora: { w: 0.64, d: 0.64, h: 0.9, mat: SM.APPLIANCE },
    cesto: { w: 0.6, d: 0.5, h: 0.7, mat: SM.FABRIC, hp: 4 },
    escritorio: { w: 1.5, d: 0.75, h: 0.76, mat: SM.WOOD },
    impresora: { w: 0.7, d: 0.6, h: 1.1, mat: SM.PLASTIC },
    recep: { w: 3, d: 0.8, h: 1.1, mat: SM.WOOD },
    rtable: { w: 1, d: 1, h: 0.75, mat: SM.WOOD, circle: 1 },
    taburete: { w: 0.36, d: 0.36, h: 0.7, mat: SM.WOOD, circle: 1, hp: 3 },
    barra: { w: 3, d: 0.65, h: 1.1, mat: SM.WOOD },
    expendedora: { w: 0.95, d: 0.8, h: 1.85, mat: SM.APPLIANCE },
    expositor: { w: 0.7, d: 0.35, h: 1.4, mat: SM.STEEL },
    servidor: { w: 0.62, d: 1, h: 2, mat: SM.STEEL },
    camilla: { w: 2, d: 0.76, h: 0.85, mat: SM.STEEL },
    monitor: { w: 0.5, d: 0.5, h: 1.4, mat: SM.STEEL },
    estante: { w: 2, d: 0.5, h: 1.95, mat: SM.STEEL },
    taquilla: { w: 0.9, d: 0.48, h: 1.9, mat: SM.STEEL },
    caldera: { w: 1.1, d: 0.8, h: 1.8, mat: SM.STEEL },
    mesalab: { w: 1.8, d: 0.75, h: 0.9, mat: SM.WOOD },
    fardos: { w: 1.2, d: 0.85, h: 0.9, mat: SM.PLASTIC },
    billar: { w: 2.5, d: 1.35, h: 0.82, mat: SM.WOOD },
    piano: { w: 1.5, d: 1.5, h: 1, mat: SM.WOOD },
    vitrina: { w: 2, d: 0.6, h: 1, mat: SM.GLASS },
    cajitas: { w: 3, d: 0.45, h: 2.3, mat: SM.STEEL },
    cajafuerte: { w: 0.8, d: 0.75, h: 1.3, mat: SM.ENGINE },
    cajero: { w: 0.8, d: 0.7, h: 1.6, mat: SM.STEEL },
    mampara: { w: 1.4, d: 0.12, h: 2, mat: SM.GLASS },
    cctv: { w: 2, d: 0.75, h: 0.8, mat: SM.WOOD },
    cuadro: { w: 0.7, d: 0.22, h: 1.9, mat: SM.STEEL },
    motor: { w: 4.6, d: 1.5, h: 1.7, mat: SM.ENGINE },
    puente: { w: 3.4, d: 0.75, h: 1.1, mat: SM.STEEL },
    columna: { w: 0.5, d: 0.5, h: 3.1, mat: SM.CONCRETE },
    baranda: { w: 2, d: 0.1, h: 1, mat: SM.STEEL },
    ascensor: { w: 2, d: 0.25, h: 2.4, mat: SM.STEEL },
    peldanos: { w: 3, d: 1.25, h: 0, mat: 0 },
    cinta: { w: 3, d: 0.1, h: 0, mat: 0 },
    patrulla: { w: 5, d: 1.95, h: 1.5, mat: SM.VEHICLE, engine: 1 },
    bearcat: { w: 6.1, d: 2.4, h: 2.6, mat: SM.ENGINE, engine: 1.6 },
    // segunda tanda (render/paintHome.js). Los de altura 0 van en la pared o por el suelo: solo se ven
    gondola: { w: 3, d: 0.9, h: 1.35, mat: SM.STEEL },
    neveras: { w: 3, d: 0.7, h: 2, mat: SM.APPLIANCE },
    tresillo: { w: 2.1, d: 0.9, h: 0.8, mat: SM.FABRIC },
    butaca: { w: 0.84, d: 0.84, h: 0.8, mat: SM.FABRIC },
    puf: { w: 0.5, d: 0.5, h: 0.42, mat: SM.FABRIC, circle: 1, hp: 4 },
    mesac: { w: 1.1, d: 0.6, h: 0.4, mat: SM.WOOD },
    lampara: { w: 0.42, d: 0.42, h: 1.6, mat: SM.PLASTIC, circle: 1, hp: 1 },
    comoda: { w: 1.15, d: 0.46, h: 0.85, mat: SM.WOOD },
    tocador: { w: 1.3, d: 0.56, h: 0.76, mat: SM.WOOD },
    tele: { w: 1.4, d: 0.42, h: 0.6, mat: SM.WOOD },
    ropero: { w: 1.5, d: 0.6, h: 2, mat: SM.WOOD },
    acuario: { w: 1.3, d: 0.45, h: 1.2, mat: SM.GLASS },
    chimenea: { w: 1.7, d: 0.55, h: 1.3, mat: SM.STONE },
    estatua: { w: 0.46, d: 0.46, h: 1.5, mat: SM.STONE },
    silla: { w: 0.44, d: 0.44, h: 0.9, mat: SM.WOOD, hp: 3 },
    mesa: { w: 1.6, d: 0.9, h: 0.76, mat: SM.WOOD },
    encimera: { w: 2.4, d: 0.62, h: 0.9, mat: SM.WOOD },
    fogones: { w: 1.7, d: 0.8, h: 0.9, mat: SM.APPLIANCE },
    isla: { w: 2.2, d: 0.9, h: 0.9, mat: SM.STEEL },
    nevera: { w: 0.72, d: 0.72, h: 1.9, mat: SM.APPLIANCE },
    puesto: { w: 3, d: 1.5, h: 0.76, mat: SM.WOOD },
    archivo: { w: 0.9, d: 0.6, h: 1.3, mat: SM.STEEL },
    fuente: { w: 0.34, d: 0.34, h: 1.2, mat: SM.PLASTIC, hp: 4 },
    carrito: { w: 1.05, d: 0.55, h: 1, mat: SM.PLASTIC, hp: 12 },
    maletero: { w: 1.1, d: 0.65, h: 0.9, mat: SM.FABRIC },
    cordon: { w: 1.8, d: 0.24, h: 0.9, mat: SM.FABRIC, hp: 2 },
    ventanilla: { w: 3.2, d: 0.8, h: 1.1, mat: SM.WOOD },
    tabique: { w: 1.35, d: 0.05, h: 1.95, mat: SM.PLASTIC },
    urinario: { w: 0.4, d: 0.34, h: 1.2, mat: SM.STONE },
    tocadorb: { w: 1.7, d: 0.54, h: 0.86, mat: SM.STONE },
    bidon: { w: 0.58, d: 0.58, h: 0.9, mat: SM.PLASTIC, circle: 1 },
    reactor: { w: 1.9, d: 0.75, h: 1.2, mat: SM.GLASS },
    bandejas: { w: 1.5, d: 0.6, h: 1.7, mat: SM.STEEL },
    ventilador: { w: 0.5, d: 0.5, h: 0.9, mat: SM.PLASTIC, circle: 1, hp: 3 },
    botellero: { w: 2, d: 0.42, h: 1.9, mat: SM.WOOD },
    barrica: { w: 0.95, d: 0.62, h: 0.75, mat: SM.WOOD },
    dineral: { w: 1.2, d: 1, h: 0.75, mat: SM.CARDBOARD },
    mesabarco: { w: 2.2, d: 0.78, h: 0.76, mat: SM.STEEL },
    banquillo: { w: 2.2, d: 0.32, h: 0.45, mat: SM.FABRIC },
    colchon: { w: 1.9, d: 0.9, h: 0.2, mat: SM.FABRIC },
    cortina: { w: 1.8, d: 0.14, h: 0, mat: 0 },
    radiador: { w: 1, d: 0.12, h: 0, mat: 0 },
    extintor: { w: 0.2, d: 0.2, h: 0, mat: 0 },
    cuadrop: { w: 0.8, d: 0.06, h: 0, mat: 0 },
    espejo: { w: 0.6, d: 0.05, h: 0, mat: 0 },
    pizarra: { w: 1.6, d: 0.08, h: 0, mat: 0 },
    tablon: { w: 1.1, d: 0.06, h: 0, mat: 0 },
    telepared: { w: 1.2, d: 0.08, h: 0, mat: 0 },
    aire: { w: 0.85, d: 0.22, h: 0, mat: 0 },
    balda: { w: 0.9, d: 0.2, h: 0, mat: 0 },
    toallero: { w: 0.6, d: 0.1, h: 0, mat: 0 },
    salida: { w: 0.4, d: 0.08, h: 0, mat: 0 },
    tubos: { w: 2.4, d: 0.34, h: 0, mat: 0 },
    percha: { w: 1, d: 0.26, h: 0, mat: 0 },
    pasillera: { w: 4, d: 1.1, h: 0, mat: 0 },
    felpudo: { w: 0.8, d: 0.5, h: 0, mat: 0 },
    tapete: { w: 0.8, d: 0.5, h: 0, mat: 0 },
    ropa: { w: 0.7, d: 0.6, h: 0, mat: 0 },
    zapatos: { w: 0.36, d: 0.3, h: 0, mat: 0 },
    botellas: { w: 0.5, d: 0.4, h: 0, mat: 0 },
    papeles: { w: 1, d: 0.8, h: 0, mat: 0 },
    periodico: { w: 0.46, d: 0.34, h: 0, mat: 0 },
    cables: { w: 1.1, d: 0.6, h: 0, mat: 0 },
    pizza: { w: 0.5, d: 0.8, h: 0, mat: 0 },
    bandeja: { w: 0.5, d: 0.36, h: 0, mat: 0 },
    zapatillas: { w: 0.3, d: 0.24, h: 0, mat: 0 },
    mochila: { w: 0.5, d: 0.4, h: 0, mat: 0 },
    bolsabas: { w: 0.6, d: 0.5, h: 0, mat: 0 },
    cubo: { w: 0.9, d: 0.6, h: 0, mat: 0 },
    aviso: { w: 0.32, d: 0.32, h: 0, mat: 0 },
    charco: { w: 1.1, d: 0.8, h: 0, mat: 0 },
    mancha: { w: 1.2, d: 0.9, h: 0, mat: 0 },
    cristales: { w: 1, d: 0.8, h: 0, mat: 0 },
    herramientas: { w: 0.7, d: 0.5, h: 0, mat: 0 },
    rejilla: { w: 0.6, d: 0.2, h: 0, mat: 0 },
    rayas: { w: 1.4, d: 0.18, h: 0, mat: 0 },
    plastico: { w: 2.4, d: 1.8, h: 0, mat: 0 },
    barandal: { w: 2, d: 0.13, h: 1.9, mat: SM.FENCE },
    escala: { w: 0.62, d: 0.9, h: 0, mat: 0 },
    // pruebas: se recogen con F
    ev_arma: { w: 0.9, d: 0.34, h: 0, mat: 0 },
    ev_dinero: { w: 0.5, d: 0.4, h: 0, mat: 0 },
    ev_droga: { w: 0.5, d: 0.4, h: 0, mat: 0 },
    ev_movil: { w: 0.32, d: 0.26, h: 0, mat: 0 },
    ev_portatil: { w: 0.42, d: 0.34, h: 0, mat: 0 },
    ev_papeles: { w: 0.46, d: 0.36, h: 0, mat: 0 },
    ev_joyas: { w: 0.44, d: 0.34, h: 0, mat: 0 }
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

  // js/world/dress.js
  var DECO = {
    shoes: [0.62, 0.36],
    tea: [0.62, 0.62],
    clothes: [0.8, 0.6],
    blankets: [0.72, 0.52],
    plates: [0.6, 0.5],
    papers: [0.9, 0.7],
    bucket: [0.36, 0.36],
    toys: [0.7, 0.5],
    bottles: [0.5, 0.4],
    rice: [0.62, 0.42],
    mat: [1.8, 1.1],
    prayer: [1.2, 0.72],
    heater: [0.5, 0.36],
    pots: [0.72, 0.5],
    books: [0.5, 0.4],
    fan: [0.46, 0.46],
    jerry: [0.72, 0.4],
    hookah: [0.36, 0.36],
    plaster: [1.6, 1.2],
    cushion: [0.5, 0.5],
    runner: [2.4, 0.8],
    basket: [0.5, 0.5],
    tools: [0.8, 0.5],
    cable: [1.6, 0.5],
    crumbs: [1.2, 0.9],
    sheet: [0.5, 0.36],
    litter: [1.6, 1.2],
    weeds: [1, 0.7],
    bricks: [1, 0.7],
    tarp: [2.6, 1.9],
    tyre: [0.72, 0.72],
    stones: [1.1, 0.8],
    puddle: [2, 1.4],
    drift: [2.8, 1.1],
    pottery: [0.6, 0.5],
    cage: [0.95, 0.6],
    step: [1.5, 0.56],
    sill10: [2.1, 0.32],
    sill12: [2.4, 0.32],
    sill14: [2.7, 0.32],
    reja10: [1.2, 0.32],
    reja12: [1.4, 0.32],
    reja14: [1.6, 0.32],
    reja16: [1.8, 0.32],
    reja18: [2, 0.32],
    lumber: [2.2, 0.6],
    metal: [1.8, 1],
    bones: [0.5, 0.4],
    dung: [0.5, 0.4],
    pipe: [2.2, 0.3]
  };
  var ROOF = { tankb: [1.35, 1.35], tankm: [1.9, 1.15], dish: [1.05, 1.05], solar: [1.8, 1.15], line: [4, 0.9], dry: [2.3, 1.5], stair: [2.4, 2.6], acr: [1.05, 0.7], vent: [0.5, 0.5], rebar: [0.6, 0.6], bricksr: [1.1, 0.8], bedr: [2.1, 1.1], cager: [1.4, 0.9], junk: [1.7, 1.2], antenna: [1, 0.8], shade: [3, 2.4], sky: [1.3, 0.9], pots: [1.2, 0.45], chairs: [1.3, 1.1], stain: [2.6, 1.8], dust: [3, 1.6], cabler: [3.2, 0.35] };
  var HOME = { living: ["tea", "cushion", "cushion", "shoes", "hookah", "fan", "plates", "books", "toys", "sheet", "heater", "clothes", "cushion"], bedroom: ["clothes", "blankets", "shoes", "clothes", "toys", "heater", "prayer", "books", "fan", "blankets", "mat"], kitchen: ["pots", "rice", "bucket", "jerry", "plates", "bottles", "basket", "crumbs", "heater", "rice"], storage: ["jerry", "rice", "basket", "cable", "papers", "plaster", "tools", "bucket", "lumber", "rice"], hall: ["shoes", "shoes", "runner", "bucket", "crumbs", "papers"], shop: ["papers", "basket", "rice", "bottles", "crumbs", "jerry", "rice", "cable"], command: ["papers", "papers", "tea", "cable", "bottles", "books", "shoes", "cushion"], militia: ["bottles", "plates", "blankets", "clothes", "shoes", "tea", "crumbs", "papers", "jerry", "blankets"], bunk: ["shoes", "clothes", "blankets", "bottles", "papers", "jerry"], office: ["papers", "papers", "books", "cable", "fan", "bottles"], garage: ["tools", "cable", "bottles", "jerry", "tyre", "tools", "metal"], stable: ["basket", "bucket", "dung", "crumbs", "dung", "jerry"], patio: ["pottery", "basket", "weeds", "jerry", "bucket", "pots", "shoes", "pottery", "crumbs", "drift"] };
  var FIRST = { living: ["mat"], bedroom: ["mat", "prayer"], hall: ["runner"], militia: ["mat", "mat"], command: ["mat"] };
  function dress(W, out, seed) {
    const R2 = new RNG((seed ^ 795749149) >>> 0 || 3), D = [], put = (k, x, y, rot, roof) => {
      const s = roof ? ROOF[k] : DECO[k], v = R2.int(0, 7);
      D.push({ type: roof ? "roofkit" : "deco", k, x: +x.toFixed(3), y: +y.toFixed(3), rot: +rot.toFixed(3), v, w: s[0], d: s[1], deco: 1, cells: [], hp: 0 });
    };
    const box = (s, x, y, rot) => {
      const c = Math.abs(Math.cos(rot)), n = Math.abs(Math.sin(rot)), a = (s[0] * c + s[1] * n) / 2, b = (s[0] * n + s[1] * c) / 2;
      return [x - a, y - b, x + a, y + b];
    }, hit2 = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    for (const pl of out.plans || []) {
      if (!pl.bid) continue;
      for (const rm of pl.rooms) {
        const L = HOME[rm.type];
        if (!L) continue;
        const r = [rm.r[0] + 0.16, rm.r[1] + 0.16, rm.r[2] - 0.16, rm.r[3] - 0.16], w = r[2] - r[0], h = r[3] - r[1], used = [], clear = (b) => {
          if (b[0] < r[0] || b[1] < r[1] || b[2] > r[2] || b[3] > r[3] || used.some((u) => hit2(b, u))) return false;
          let ok = true;
          W.rect(b[0], b[1], b[2], b[3], (i2) => {
            if (ok && (W.flag[i2] & (F_PROP | 4) || !(rm.type === "patio" ? W.top[i2] < 0.05 : W.hi[i2] > W.lo[i2] && W.lo[i2] < 0.05))) ok = false;
          });
          return ok;
        };
        const one = (k, wall2) => {
          const s = DECO[k];
          for (let t = 0; t < 14; t++) {
            let x, y, rot;
            if (wall2) {
              const a = R2.int(0, 3), q = s[1] / 2 + R2.range(0.02, 0.12), u = R2.next();
              rot = [0, Math.PI, -Math.PI / 2, Math.PI / 2][a] + R2.range(-0.18, 0.18);
              x = a === 0 || a === 1 ? r[0] + s[0] / 2 + u * (w - s[0]) : a === 2 ? r[0] + q : r[2] - q;
              y = a === 0 ? r[1] + q : a === 1 ? r[3] - q : r[1] + s[0] / 2 + u * (h - s[0]);
            } else {
              rot = (w >= h ? 0 : Math.PI / 2) + R2.range(-0.12, 0.12) + (R2.chance(0.2) ? R2.range(-0.6, 0.6) : 0);
              x = R2.range(r[0], r[2]);
              y = R2.range(r[1], r[3]);
            }
            const b = box(s, x, y, rot);
            if (!clear(b)) continue;
            used.push(b);
            put(k, x, y, rot);
            return true;
          }
          return false;
        };
        const area = w * h;
        for (const k of FIRST[rm.type] || []) if (R2.chance(0.6) && area > 6) one(k, false);
        const n = Math.min(11, Math.round(area / 2.1) + R2.int(0, 2));
        let i = R2.int(0, 9);
        for (let q = 0; q < n; q++) one(L[(i += R2.int(1, 3)) % L.length], R2.chance(0.78));
        if (R2.chance(0.4)) out.marks.push({ type: "stain", x: R2.range(r[0] + 0.5, r[2] - 0.5), y: R2.range(r[1] + 0.5, r[3] - 0.5), w: R2.range(0.7, 1.7), h: R2.range(0.5, 1.2), rot: R2.range(0, 3) });
      }
    }
    for (let b = 1; b < W.bld.length; b++) {
      const B = W.bld[b];
      if (!B || !B.rects.length || B.name === "Marquesina") continue;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, A = 0;
      for (const q of B.rects) {
        x0 = Math.min(x0, q[0]);
        y0 = Math.min(y0, q[1]);
        x1 = Math.max(x1, q[2]);
        y1 = Math.max(y1, q[3]);
        A += (q[2] - q[0]) * (q[3] - q[1]);
      }
      if (A < 9) continue;
      const used = [], on = (x, y) => {
        const i = W.idx(x, y);
        return i >= 0 && W.bid[i] === b;
      }, flat = B.roof === 0, one = (k, edge) => {
        const s = ROOF[k];
        for (let t = 0; t < 22; t++) {
          let x = R2.range(x0 + 0.6, x1 - 0.6), y = R2.range(y0 + 0.6, y1 - 0.6), rot = R2.pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]);
          if (edge) {
            const a = R2.int(0, 3), q = 0.45 + s[1] / 2;
            rot = [0, Math.PI, -Math.PI / 2, Math.PI / 2][a];
            if (a === 0) y = y0 + q;
            else if (a === 1) y = y1 - q;
            else if (a === 2) x = x0 + q;
            else x = x1 - q;
          }
          if (/junk|dish|chairs|tank/.test(k)) rot += R2.range(-0.35, 0.35);
          const e = box(s, x, y, rot), g = 0.32;
          if (used.some((u) => hit2(e, u)) || !on(e[0] - g, e[1] - g) || !on(e[2] + g, e[1] - g) || !on(e[0] - g, e[3] + g) || !on(e[2] + g, e[3] + g) || !on(x, y)) continue;
          used.push(k === "stain" || k === "dust" ? [0, 0, 0, 0] : e);
          put(k, x, y, rot, 1);
          return true;
        }
        return false;
      };
      for (let k = 0; k < Math.min(7, A / 16); k++) one(R2.pick(["stain", "dust", "stain"]), R2.chance(0.6));
      if (!flat) {
        if (B.roof === 1) for (let k = 0; k < Math.min(6, A / 45); k++) one("vent", false);
        continue;
      }
      if (A > 34 && R2.chance(0.72)) one("stair", true);
      if (R2.chance(0.85)) one(R2.chance(0.7) ? "tankb" : "tankm", R2.chance(0.7));
      if (A > 60 && R2.chance(0.5)) one("tankb", true);
      if (R2.chance(0.7)) one("dish", true);
      if (A > 30 && R2.chance(0.45)) one("line", false);
      if (A > 40 && R2.chance(0.3)) one("shade", false);
      const n = Math.min(12, Math.round(A / 13)), L = ["acr", "junk", "vent", "bricksr", "antenna", "cager", "solar", "cabler", "rebar", "dish", "acr", "vent"];
      for (let k = 0; k < n; k++) one(R2.pick(L), R2.chance(0.6));
      if (R2.chance(0.35)) {
        for (const [x, y] of [[x0 + 0.5, y0 + 0.5], [x1 - 0.5, y0 + 0.5], [x0 + 0.5, y1 - 0.5], [x1 - 0.5, y1 - 0.5]]) if (on(x, y)) put("rebar", x, y, 0, 1);
      }
    }
    const open = (i) => i >= 0 && !W.bid[i] && W.top[i] < 0.05 && !(W.flag[i] & (F_PROP | 4)), N2 = Math.round(W.wm * W.hm / 14);
    for (let q = 0; q < N2; q++) {
      const x = R2.range(1, W.wm - 1), y = R2.range(1, W.hm - 1), i = W.idx(x, y);
      if (!open(i)) continue;
      const g = W.gmat[i], road = g === GM.DIRT && W.gvar[i] >= 8;
      if (road && !R2.chance(0.16)) continue;
      let wall2 = null;
      for (const [dx, dy, a] of [[0, -1, 0], [0, 1, Math.PI], [-1, 0, -Math.PI / 2], [1, 0, Math.PI / 2]]) {
        for (let d = 0.25; d <= 1.6; d += 0.25) {
          const j = W.idx(x + dx * d, y + dy * d);
          if (j >= 0 && W.top[j] > 1.2 && !(W.flag[j] & F_PROP)) {
            if (!wall2 || d < wall2.d) wall2 = { d, dx, dy, a };
            break;
          }
        }
      }
      if (!wall2 && !R2.chance(0.72)) continue;
      const paved = g === GM.PAVER || g === GM.SLAB, k = road ? R2.pick(["litter", "stones", "dung", "puddle", "stones"]) : wall2 ? R2.pick(paved ? ["litter", "drift", "basket", "jerry", "drift", "litter", "pottery", "weeds"] : ["weeds", "drift", "litter", "bricks", "weeds", "drift", "lumber", "jerry", "pottery", "cage", "tyre", "metal", "pipe", "stones"]) : R2.pick(paved ? ["litter", "litter", "puddle", "crumbs"] : ["stones", "weeds", "litter", "stones", "puddle", "bones", "tarp", "tyre", "metal", "weeds", "bricks", "dung"]), s = DECO[k];
      let X = x, Y = y, rot = R2.range(0, 6.28);
      if (wall2) {
        rot = wall2.a + R2.range(-0.12, 0.12);
        X = x + wall2.dx * (wall2.d - s[1] / 2 - 0.16);
        Y = y + wall2.dy * (wall2.d - s[1] / 2 - 0.16);
      }
      const e = box(s, X, Y, rot);
      let ok = true;
      W.rect(e[0], e[1], e[2], e[3], (j) => {
        if (ok && !open(j)) ok = false;
      });
      if (ok) put(k, X, Y, rot);
    }
    for (const d of out.doors) {
      if (d.kind === "shutter" || d.kind === "gate" || d.w > 1.5) continue;
      const x = (d.rect[0] + d.rect[2]) / 2, y = (d.rect[1] + d.rect[3]) / 2, h = d.o === "h", T4 = (h ? d.rect[3] - d.rect[1] : d.rect[2] - d.rect[0]) / 2, at = (s, q) => W.idx(x + (h ? 0 : s * q), y + (h ? s * q : 0));
      for (const s of [-1, 1]) {
        const i = at(s, T4 + 0.3), j = at(-s, T4 + 0.3);
        if (!open(i) || j < 0 || !W.bid[j]) continue;
        put("step", x + (h ? 0 : s * (T4 + 0.25)), y + (h ? s * (T4 + 0.25) : 0), h ? s > 0 ? 0 : Math.PI : s > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
    }
    for (const pl of out.plans || []) {
      if (!pl.bid || !pl.wins) continue;
      const shut = R2.chance(0.55);
      for (const n of pl.wins) {
        const h = n.o === "h", T4 = 0.125, out1 = (s2) => open(W.idx(n.x + (h ? 0 : s2 * (T4 + 0.2)), n.y + (h ? s2 * (T4 + 0.2) : 0))), s = out1(1) ? 1 : out1(-1) ? -1 : 0, w = Math.round(n.w * 10);
        if (!s) continue;
        const k = shut && w <= 14 && [-1, 1].every((q) => {
          const u = q * (n.w / 2 + 0.4);
          const i = W.idx(n.x + (h ? u : s * (T4 + 0.2)), n.y + (h ? s * (T4 + 0.2) : u)), j = W.idx(n.x + (h ? u : 0), n.y + (h ? 0 : u));
          return open(i) && j >= 0 && W.top[j] > 2 && !(W.flag[j] & 5);
        }) ? "sill" + w : "reja" + w;
        if (!DECO[k]) continue;
        put(k, n.x + (h ? 0 : s * (T4 + 0.16)), n.y + (h ? s * (T4 + 0.16) : 0), h ? s > 0 ? 0 : Math.PI : s > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
    }
    out.props.push(...D);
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
  var PLAZA = [46, 34];
  function buildProcedural(world, seed, opt = {}) {
    seed = seed >>> 0;
    const TOWN2 = !!opt.town;
    const W = world, R2 = new RNG((seed ^ 1540483477) >>> 0 || 7);
    const out = { props: [], doors: [], lights: [], emitters: [], spawns: [], marks: [], emplacements: [], labels: [], start: null, seed, name: sectorName(seed), zones: [], dbg: { rooms: [] } };
    const KEEP2 = [];
    const P2 = (type, x, y, rot = 0, o = {}) => {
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
      return P2(type, x, y, rot, o);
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
        P2("sandbags", x + Math.cos(a) * ring, y + Math.sin(a) * ring, a + Math.PI / 2, { w: 1 });
      }
      P2("ammo", x - Math.cos(dir) * 1.1 + Math.cos(dir + 1.6) * 0.7, y - Math.sin(dir) * 1.1 + Math.sin(dir + 1.6) * 0.7, dir);
      KEEP2.push([x - ring - 0.6, y - ring - 0.6, x + ring + 0.6, y + ring + 0.6]);
      return id;
    };
    const hx2 = (x0, y0, x1, y1) => {
      const horiz = x1 - x0 > y1 - y0;
      const n = Math.max(1, Math.round((horiz ? x1 - x0 : y1 - y0) / 1.05));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        P2("hesco", horiz ? x0 + (x1 - x0) * t : (x0 + x1) / 2, horiz ? (y0 + y1) / 2 : y0 + (y1 - y0) * t, 0);
      }
    };
    let cellN = 0;
    const cellName = () => String.fromCharCode(65 + cellN++ % 26) + (cellN > 26 ? cellN : "");
    const S3 = (sq2, x, y, dir, wpn, st, route, o = {}) => out.spawns.push(Object.assign({ sq: sq2, x, y, dir, wpn, st, route }, o));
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
    function plan2(r, front, kind, blind = []) {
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
      } else if (kind === "court" && D >= 10 && Lw >= 10.5) {
        const a0 = vertF ? r[0] : r[1], a1 = vertF ? r[2] : r[3], b0 = vertF ? r[1] : r[0], b1 = vertF ? r[3] : r[2], M2 = (p, q, s, t) => vertF ? [p, q, s, t] : [q, p, t, s], e0 = sn(R2.range(3.1, 3.7)), e1 = sn(R2.range(3, 3.6)), s0 = sn(R2.range(3, 3.8)), two = Lw >= 12.5 && R2.chance(0.7), s1 = two ? sn(R2.range(3, 3.6)) : 0, p0 = b0 + e0, p1 = b1 - e1;
        rooms.push({ r: M2(a0 + s0, p0, a1 - s1, p1), type: "patio" });
        hall = 0;
        for (const q of [M2(a0, b0, a1, p0), M2(a0, p1, a1, b1)]) for (const x of strip(q, vertF, 3.4, 6.2)) rooms.push({ r: x });
        rooms.push({ r: M2(a0, p0, a0 + s0, p1) });
        if (two) rooms.push({ r: M2(a1 - s1, p0, a1, p1) });
      } else {
        const q = [];
        bsp(r, kind === "guard" ? 9 : TOWN2 ? 2.9 : R2.pick([2.9, 3.2, 3.6]), kind === "villa" ? 7 : kind === "barracks" ? 6.5 : TOWN2 ? 5.8 : R2.pick([5.2, 6.2, 7.4]), q);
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
      const order = { house: ["kitchen", "bedroom", "bedroom", "storage", "bedroom"], court: ["living", "kitchen", "bedroom", "bedroom", "storage", "bedroom", "storage"], apt: ["living", "kitchen", "bedroom", "bedroom", "storage", "living", "bedroom", "kitchen"], shop: ["storage", "office", "bedroom"], villa: ["command", "bedroom", "kitchen", "militia", "bedroom", "storage"], barracks: ["command", "storage", "bunk"], farm: ["living", "bedroom", "storage"], office: ["storage", "office"], garage: ["office", "storage"], guard: ["office"] }[kind] || ["storage"];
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
    const FLOOR = { garage: [GM.GARAGE], living: [GM.TERRAZZO, GM.TILE], bedroom: [GM.TILE, GM.WOODF], kitchen: [GM.TILE], storage: [GM.TILE, GM.SLAB], hall: [GM.TERRAZZO], shop: [GM.TERRAZZO, GM.TILE], command: [GM.TILE, GM.TERRAZZO], militia: [GM.TILE], bunk: [GM.TILE], office: [GM.TILE], stable: [GM.DIRT], patio: [GM.TILE, GM.DIRT, GM.SLAB] };
    let bCount = 0;
    const PLANS2 = [];
    function raise(pl, st = {}) {
      const wh = st.wallH || 3, mat = st.mat || SM.PLASTER, pal = st.pal ?? 0;
      for (const rm of pl.rooms) {
        const f = FLOOR[rm.type] || [GM.TILE];
        rm.gm = rm.type === "patio" ? R2.pick(f) : st.floor ?? R2.pick(f);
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
        for (const rm of pl.rooms) if (rm.type !== "patio") W.roof(bid, rm.r[0] - T2 / 2, rm.r[1] - T2 / 2, rm.r[2] + T2 / 2, rm.r[3] + T2 / 2, st.h || 3.2, 0);
        parapets(bid, st.h || 3.2, st.parapet ?? 0.35);
        {
          const pt = pl.rooms.filter((rm) => rm.type === "patio").map((rm) => rm.r);
          if (pt.length) W.bld[bid].patios = pt;
        }
      }
      pl.bid = bid;
      pl.posts = [];
      PLANS2.push(pl);
      for (const rm of pl.rooms) {
        if (rm.type !== "patio") {
          furnish(pl, rm, st);
          continue;
        }
        const q = grow(rm.r, -0.5), cx = (q[0] + q[2]) / 2, cy = (q[1] + q[3]) / 2;
        if (R2.chance(0.65)) tryP(R2.pick(["olive", "olive", "palm"]), cx + R2.range(-0.5, 0.5), cy + R2.range(-0.4, 0.4), R2.range(0, 6), { scale: R2.range(0.6, 0.85) });
        for (const t of shuffle(["water_tank", "chair_p", "crate_s", "gascyl", "barrel"]).slice(0, 2)) scatter(q, t, 1);
        if (R2.chance(0.5)) P2("laundry", cx, cy, rm.r[2] - rm.r[0] > rm.r[3] - rm.r[1] ? 0 : Math.PI / 2, { w: Math.max(2, Math.max(q[2] - q[0], q[3] - q[1]) - 0.6) });
        L(cx, cy, 2.8, 7, [1, 0.8, 0.52], 0.7, { night: 1, kind: "bulb" });
        pl.posts.push({ x: cx + 0.9, y: cy + 0.9, dir: R2.range(-3, 3), kind: "room", room: rm });
      }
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
      function wall2(type, o = {}, mode = "wall", clear = 0, sides2 = null, fit = null) {
        const d = CAT[type];
        for (const s of shuffle(sides2 || SIDES)) {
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
              let rc, cl3 = null;
              if (s === "n") {
                rc = [c - La / 2, I[1], c + La / 2, I[1] + Dp];
                if (clear) cl3 = [rc[0], rc[3], rc[2], rc[3] + clear];
              } else if (s === "s") {
                rc = [c - La / 2, I[3] - Dp, c + La / 2, I[3]];
                if (clear) cl3 = [rc[0], rc[1] - clear, rc[2], rc[1]];
              } else if (s === "w") {
                rc = [I[0], c - La / 2, I[0] + Dp, c + La / 2];
                if (clear) cl3 = [rc[2], rc[1], rc[2] + clear, rc[3]];
              } else {
                rc = [I[2] - Dp, c - La / 2, I[2], c + La / 2];
                if (clear) cl3 = [rc[0] - clear, rc[1], rc[0], rc[3]];
              }
              if (blocked(rc) || cl3 && blocked(cl3, false)) continue;
              const x = (rc[0] + rc[2]) / 2, y = (rc[1] + rc[3]) / 2;
              return add2(type, x, y, mode === "wall" ? rotWall(s) : rotHead(s), oo, rc, { clear: cl3, side: s });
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
      function loose2(type, n, o = {}) {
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
      function table(tw, td, extra = {}) {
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
              if (!blocked(rc)) add2("office_chair", x, y, 0, {}, rc);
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
      if (!TOWN2) {
        const A = w * h;
        switch (rm.type) {
          case "living":
            if (R2.chance(0.6)) wall2("shelf", {}, "wall", 0.4);
            if (A > 16) {
              wall2("armchair");
              wall2("low_table", { w: 0.7, d: 0.5 }, "wall", 0.3);
            }
            if (A > 20 && R2.chance(0.6)) wall2("cabinet", {}, "wall", 0.4);
            break;
          case "bedroom":
            wall2("crate_s", {}, "wall");
            if (A > 12) wall2("shelf", { w: 0.8 }, "wall", 0.4);
            if (A > 16 && R2.chance(0.7)) wall2("mattress", {}, "head", 0.15);
            if (R2.chance(0.4)) wall2("bags");
            break;
          case "kitchen":
            if (R2.chance(0.6)) wall2("crate_s");
            if (A > 10) wall2("boxes", { w: 0.8, d: 0.6 });
            if (R2.chance(0.5)) wall2("gascyl");
            break;
          case "storage":
            for (let k = 0; k < Math.min(5, A / 5); k++) wall2(R2.pick(["bags", "boxes", "crate", "shelf", "barrel", "crate_s", "gascyl"]));
            if (A > 14) loose2(R2.pick(["pallet", "boxes", "bags"]), 1);
            break;
          case "shop":
            if (A > 20) {
              const n = A > 34 ? 2 : 1;
              for (let k = 0; k < n; k++) center("shop_shelf", { w: sn(Math.min(3.2, Math.max(w, h) - 3.4), 0.2) }, w >= h ? 0 : Math.PI / 2, 1.5);
            }
            loose2(R2.pick(["crate_s", "bags", "boxes"]), 2);
            wall2("crate");
            break;
          case "office":
            if (A > 10) wall2("cabinet", {}, "wall", 0.5);
            if (R2.chance(0.6)) wall2("chair");
            break;
          case "militia":
            wall2("crate");
            if (R2.chance(0.5)) wall2("radio_desk", {}, "wall", 0.5);
            break;
          case "command":
            if (A > 14) wall2("mattress", {}, "head", 0.15);
            wall2("crate");
            break;
        }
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
      for (const it of items) P2(it.type, it.x, it.y, it.rot, it.o);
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
    const PZ = opt.plaza ? (([w, d]) => {
      const s = opt.plaza.side === "s", x = opt.plaza.x;
      return { s, x, r: [x - w / 2, s ? av1 : av0 - d, x + w / 2, s ? av1 + d : av0] };
    })(PLAZA) : null;
    const xs = [];
    {
      const want2 = R2.int(2, 3);
      for (let t = 0; t < 200 && xs.length < want2; t++) {
        const x = sn(R2.range(22, TOWN2 ? Math.max(23, W.wm - 22) : 156));
        if (PZ && Math.abs(x - PZ.x) < PLAZA[0] / 2 + 8) continue;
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
      if (hh >= 44 && !(PZ && H === halfS === PZ.s)) {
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
    const gapX = (x) => xs.some((c) => Math.abs(c.x - x) < 6.6) || !!PZ && Math.abs(x - PZ.x) < 9;
    const mouth = (x, north) => !!PZ && PZ.s !== north && Math.abs(x - PZ.x) < 8 || xs.some((c) => (north ? c.n : c.s) && Math.abs(c.x - x) < 3.7);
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
    const mkBlock = (r, sides2, lane2, half) => {
      const B = { r: r.map((v) => sn(v)), sides: sides2, lane: lane2, half };
      B.w = B.r[2] - B.r[0];
      B.h = B.r[3] - B.r[1];
      B.cx = (B.r[0] + B.r[2]) / 2;
      B.cy = (B.r[1] + B.r[3]) / 2;
      B.av = SIDES.find((s) => sides2[s] === "av") || null;
      B.min = Math.min(B.w, B.h);
      return B;
    };
    function carve(b, t) {
      const cap2 = CAP[t];
      if (!cap2) return;
      const [cw, ch] = cap2, r = b.r, ys = b.av || (b.sides.s === "st" || b.sides.s === "lane" ? "s" : "n"), xe = t === "checkpoint" ? "e" : b.sides.e === "st" ? "e" : b.sides.w === "st" ? "w" : R2.pick(["e", "w"]);
      const cutX = b.w > cw + 12, cutY = b.h > ch + 12;
      if (!cutX && !cutY) return;
      const S4 = r.slice();
      if (cutX) {
        if (xe === "e") S4[0] = r[2] - cw;
        else S4[2] = r[0] + cw;
      }
      if (cutY) {
        if (ys === "s") S4[1] = r[3] - ch;
        else S4[3] = r[1] + ch;
      }
      const sides2 = (rc, cut2) => {
        const o = {};
        for (const s2 of SIDES) o[s2] = cut2.includes(s2) ? "cut" : onSide(rc, r, s2) ? b.sides[s2] : "cut";
        return o;
      };
      if (cutX) {
        const A = xe === "e" ? [r[0], S4[1], S4[0] - 1, S4[3]] : [S4[2] + 1, S4[1], r[2], S4[3]];
        blocks.push(mkBlock(A, sides2(A, [xe === "e" ? "e" : "w"]), b.lane, b.half));
      }
      if (cutY) {
        const Bk = ys === "s" ? [r[0], r[1], r[2], S4[1] - 1] : [r[0], S4[3] + 1, r[2], r[3]];
        blocks.push(mkBlock(Bk, sides2(Bk, [ys === "s" ? "s" : "n"]), b.lane, b.half));
      }
      b.r = S4.map((v) => sn(v));
      b.w = b.r[2] - b.r[0];
      b.h = b.r[3] - b.r[1];
      b.cx = (b.r[0] + b.r[2]) / 2;
      b.cy = (b.r[1] + b.r[3]) / 2;
      b.min = Math.min(b.w, b.h);
      for (const s2 of SIDES) if (!onSide(b.r, r, s2)) b.sides[s2] = "cut";
    }
    if (PZ) {
      const q = PZ.r.map((v) => sn(v)), k = blocks.findIndex((b) => b.r[0] < q[0] && b.r[2] > q[2] && (PZ.s ? b.half === "S" : b.half === "N"));
      if (k >= 0) {
        const b = blocks[k], r = b.r, S1 = (rc, o) => blocks.push(mkBlock(rc, Object.assign({}, b.sides, o), b.lane, b.half));
        blocks.splice(k, 1);
        S1([r[0], r[1], q[0] - 1, r[3]], { e: "st" });
        S1([q[2] + 1, r[1], r[2], r[3]], { w: "st" });
        if (PZ.s) S1([q[0], q[3] + 1, q[2], r[3]], { n: "st", e: "cut", w: "cut" });
        else S1([q[0], r[1], q[2], q[1] - 1], { s: "st", e: "cut", w: "cut" });
        const m = mkBlock(q, { n: PZ.s ? "av" : "st", s: PZ.s ? "st" : "av", e: "st", w: "st" }, null, b.half);
        m.theme = "plaza";
        blocks.push(m);
        out.plaza = q;
      }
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
      if (R2.chance(0.35) && inr[2] - inr[0] > 5) P2("laundry", (inr[0] + inr[2]) / 2, (inr[1] + inr[3]) / 2, inr[2] - inr[0] > inr[3] - inr[1] ? 0 : Math.PI / 2, { w: Math.min(6, Math.max(inr[2] - inr[0], inr[3] - inr[1]) - 1) });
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
        const alley = Lr - u - lw > 9 && R2.chance(opt2.alley ?? (TOWN2 ? 0.35 : 0.5)) ? TOWN2 ? 2.5 : R2.pick([2, 2.5, 3.5]) : 0, rowD = v1 - v0;
        const blind = [];
        if (prevAbut) blind.push(fr.l);
        if (!alley && Lr - u - lw >= 6) blind.push(fr.r);
        const kind = R2.pick(TOWN2 || opt2.noVacant ? kinds : kinds.concat("court", "court", "court")), vacant = !opt2.noVacant && R2.chance(TOWN2 ? 0.08 : 0.13);
        if (kind === "court" && lw < 11 && Lr - u >= 17.5) lw = sn(R2.range(11, 13.5));
        if (vacant) {
          const rc = fr.rect(u, v0, u + lw, v1);
          W.ground(rc[0], rc[1], rc[2], rc[3], GM.SAND, 0);
          scatter(grow(rc, -0.5), R2.pick(["rubble", "trash", "car_wreck", "tires"]), R2.int(1, 3));
          prevAbut = false;
          u += lw + alley;
          continue;
        }
        const bd = sn(Math.min(rowD - 0.5, kind === "shop" ? R2.range(8.5, 11) : kind === "court" ? R2.range(10.5, 13) : R2.range(TOWN2 ? 7.5 : 7, 11.5))), setb = sn(Math.min(R2.range(0.5, TOWN2 || kind === "shop" ? 1.5 : 3), rowD - bd - 0.5 > 0 ? rowD - bd : 0.5));
        const yard = rowD - setb - bd >= 4;
        const brc = fr.rect(u, v0 + setb, u + lw, v0 + setb + bd);
        const pl = plan2(brc, fr.F, kind, blind.map((s) => s));
        const ruin = kind === "house" && R2.chance(opt2.ruin ?? (TOWN2 ? 0.1 : 0.15));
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
    const garrison = (sq2, bl, n, side, o = {}) => {
      const posts = shuffle(bl.flatMap((pl) => pl.posts));
      const win = postSort(posts, side);
      const rest = posts.filter((p) => p.kind === "room");
      let k = 0;
      for (const p of win.concat(rest)) {
        if (k >= n) break;
        if (out.spawns.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 1.4)) continue;
        S3(sq2, p.x, p.y, p.dir, o.wpn && k === 0 ? o.wpn : rifle(), "idle", null, p.kind === "window" && p.sill < 0.8 ? { crouch: 1 } : {});
        k++;
      }
      return k;
    };
    const zone = (b, name) => {
      out.labels.push([name, b.r[0] + 1, b.r[1] + 2.4]);
      out.zones.push(name);
    };
    function residential(b) {
      const f = frontOf(b), fr = frame(b.r, f), sq2 = cellName();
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
        for (let p = g.a + 3; p < g.b - 3; p += R2.range(TOWN2 ? 3.2 : 2.7, TOWN2 ? 5.5 : 6)) tryP("stall", g.o === "h" ? p : g.c + nx * (TOWN2 ? 1.4 : R2.range(1.3, 2.3)), g.o === "h" ? g.c + ny * (TOWN2 ? 1.4 : R2.range(1.3, 2.3)) : p, (TOWN2 ? 0 : R2.range(-0.13, 0.13)) + (ls === "n" ? Math.PI : ls === "s" ? 0 : ls === "w" ? Math.PI / 2 : -Math.PI / 2), { col: R2.int(0, 3), goods: R2.int(0, 3) });
        E("flap", g.o === "h" ? (g.a + g.b) / 2 : g.c, g.o === "h" ? g.c : (g.a + g.b) / 2, 0.6);
      }
      zone(b, ls && b.lane && b.lane.market ? "MERCADO" : "VIVIENDAS");
      cells.push({ pri: 2, n: Math.min(6, 3 + Math.floor(all.length / 3)), fill: (n) => garrison(sq2, shuffle(all).slice(0, 4), n, f) });
    }
    function commercial(b) {
      const f = b.av, fr = frame(b.r, f), sq2 = cellName();
      const sd = sn(Math.min(fr.D - 1, R2.range(9.5, 12)));
      const shops = lotRow(fr, 0, sd, ["shop"], { minW: 6.5, maxW: 8.5, alley: 0.12, noVacant: true, name: "Tienda" });
      for (const pl of shops) {
        const g = seg(pl.r, f), [nx, ny] = NRM[f];
        const wd = g.b - g.a - 0.4;
        P2("awning", g.o === "h" ? (g.a + g.b) / 2 : g.c + nx * 0.95, g.o === "h" ? g.c + ny * 0.95 : (g.a + g.b) / 2, f === "s" || f === "n" ? 0 : Math.PI / 2, { w: wd, d: 1.75, col: R2.int(0, 2) });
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
        let k = garrison(sq2, shuffle(shops).slice(0, 4), n - 1, f);
        if (k < n) {
          const g = seg(b.r, f), [nx, ny] = NRM[f], a = [g.o === "h" ? g.a + 2 : g.c + nx * 2.2, g.o === "h" ? g.c + ny * 2.2 : g.a + 2], c = [g.o === "h" ? g.b - 2 : g.c + nx * 2.2, g.o === "h" ? g.c + ny * 2.2 : g.b - 2];
          S3(sq2, a[0], a[1], 0, rifle(), "patrol", [a, c]);
          k++;
        }
        return k + garrison(sq2, back.slice(0, 2), Math.max(0, n - k), OPP[f]);
      } });
    }
    function checkpoint(b) {
      const f = b.av, r = grow(b.r, -1), sq2 = cellName(), [nx, ny] = NRM[f], east = 0;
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
      KEEP2.push(g.o === "h" ? [gap0, g.c - 3, gap1, g.c + 3] : [g.c - 3, gap0, g.c + 3, gap1]);
      const ey = f === "s" ? b.r[3] + 2 : b.r[1] - 2, ex = b.r[2] - 3.2;
      const emp = EMP("pkm", ex, ey, east, f === "s" ? [-0.5, 1.15] : [-1.15, 0.5], 1.45);
      for (const [dx, dy, a] of [[-10, f === "s" ? 2.5 : -2.5, 0.1], [-4, f === "s" ? 7 : -7, -0.08], [-7, f === "s" ? 5 : -5, Math.PI / 2]]) P2("jersey", ex + dx, ey + dy, a);
      const inr = grow(r, -1.6), bw = Math.min(14, inr[2] - inr[0] - 1), bh = Math.min(9, inr[3] - inr[1] - 1);
      const bx0 = sn(f === "s" || f === "n" ? inr[0] + 0.5 : inr[0] + 0.5), by0 = sn(f === "s" ? inr[1] + 0.5 : f === "n" ? inr[3] - bh - 0.5 : inr[1] + 0.5);
      const pl = raise(plan2([bx0, by0, sn(bx0 + bw), sn(by0 + bh)], f, "barracks"), { mat: SM.BLOCK, pal: 7, tint: 1, name: "Cuartel", mil: true });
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
      P2("sign", b.r[2] - 0.6, f === "s" ? b.r[3] + 0.5 : b.r[1] - 0.5, 0);
      zone(b, "PUESTO DE CONTROL");
      cells.push({ pri: 0, n: 6, fill: (n) => {
        S3(sq2, ex - 0.6, ey, east, "akm", "idle", null, { mount: emp, crouch: 1 });
        let k = 1;
        if (k < n) {
          S3(sq2, gap0 + 1, g.c - ny * 1.6, east, "akm", "idle", null, { crouch: 1 });
          k++;
        }
        if (k < n) {
          S3(sq2, ex - 8, ey + (f === "s" ? 2.5 : -2.5) - ny * 0.9, east, "svd", "idle", null, { crouch: 1 });
          k++;
        }
        k += garrison(sq2, [pl], Math.min(2, n - k), f);
        if (k < n) {
          const a = [yard[0] + 1, yard[1] + 1], c = [yard[2] - 1, yard[3] - 1];
          S3(sq2, a[0], a[1], 0, rifle(), "patrol", [a, [c[0], a[1]], c, [a[0], c[1]]]);
          k++;
        }
        return k;
      } });
    }
    function compound(b) {
      const f = frontOf(b), r = grow(b.r, -1), sq2 = cellName(), cw = 0.35, ch = 2.8;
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
      const villa = raise(plan2(vrc, f, "villa"), { mat: SM.PLASTER, pal: 3, tint: 1, h: 3.4, wallH: 3.2, name: "Villa", mil: true });
      const ug = gp - (f === "w" || f === "e" ? r[1] : r[0]), gu0 = ug + 4.5 + 5 < fr.L - 0.5 ? ug + 4.5 : ug - 9.5;
      const grc = fr.rect(sn(gu0), 1.5, sn(gu0) + 5, 6.5);
      const guard = raise(plan2(grc, fr.B, "guard"), { mat: SM.BLOCK, pal: 7, tint: 1, h: 2.9, wallH: 2.6, name: "Guardia", mil: true });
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
        S3(sq2, ex, ey, toGate, "akm", "idle", null, { mount: emp });
        let k = 1;
        const gp2 = guard.posts.find((p) => p.kind === "room");
        if (gp2 && k < n) {
          S3(sq2, gp2.x, gp2.y, gp2.dir, "akm", "idle", null, { role: "leader" });
          k++;
        }
        if (k < n) {
          const p = villa.posts.find((q) => q.kind === "room");
          if (p) {
            S3(sq2, p.x, p.y, p.dir, "pkm", "idle", null, { crouch: 1 });
            k++;
          }
        }
        k += garrison(sq2, [villa], Math.min(2, n - k), f);
        if (k < n) {
          const a = [yard[0] + 1.5, yard[1] + 1.5], c = [yard[2] - 1.5, yard[3] - 1.5];
          S3(sq2, a[0], a[1], 0, rifle(), "patrol", [a, [c[0], a[1]], c, [a[0], c[1]]]);
          k++;
        }
        return k;
      } });
    }
    function industrial(b) {
      const f = frontOf(b), r = grow(b.r, -1), sq2 = cellName(), iw = 0.3, ih = 2.8;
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
      const N2 = fr.rect(u0, v0, u0 + nw2, v0 + nd);
      const ow = 6, od = 5.5, ofs = f;
      const Orc = ofs === "n" || ofs === "w" ? [N2[0], N2[1], N2[0] + ow, N2[1] + od] : ofs === "s" ? [N2[0], N2[3] - od, N2[0] + ow, N2[3]] : [N2[2] - ow, N2[1], N2[2], N2[1] + od];
      const off = { r: Orc, type: "office" };
      const pg = seg(N2, f), op = sn(Math.min(pg.b - 2.8, pg.a + Math.max(9.6, (pg.b - pg.a) * 0.62)));
      W.ground(N2[0], N2[1], N2[2], N2[3], GM.GARAGE, 0);
      for (const s of SIDES) {
        const q = seg(N2, s);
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
        const q = seg(N2, side2), p = sn((q.a + q.b) / 2);
        const d = { x: q.o === "h" ? p : q.c, y: q.o === "h" ? q.c : p, o: q.o, w: 1 };
        door(d.x, d.y, d.o, 1, SM.DOOR_METAL, 1);
        doorsN.push(d);
      }
      for (const s of [fr.B, side2]) {
        const q = seg(N2, s);
        for (const t2 of [0.3, 0.7]) {
          const p = sn(q.a + (q.b - q.a) * t2);
          if (doorsN.some((d) => Math.hypot(d.x - (q.o === "h" ? p : q.c), d.y - (q.o === "h" ? q.c : p)) < 2.5)) continue;
          if (q.o === "h") W.window(p - 1, q.c - T2 / 2, p + 1, q.c + T2 / 2, 3.2, 4.4);
          else W.window(q.c - T2 / 2, p - 1, q.c + T2 / 2, p + 1, 3.2, 4.4);
          winsN.push({ x: q.o === "h" ? p : q.c, y: q.o === "h" ? q.c : p, o: q.o, w: 2, sill: 3.2, head: 4.4, side: s });
        }
      }
      W.ground(Orc[0], Orc[1], Orc[2], Orc[3], GM.TILE, 2);
      for (const s of SIDES.filter((s2) => !onSide(Orc, N2, s2))) {
        const q = seg(Orc, s);
        if (q.o === "h") wallSeg(q.a - T2 / 2, q.c - T2 / 2, q.b + T2 / 2, q.c + T2 / 2, 3, SM.BLOCK, 4);
        else wallSeg(q.c - T2 / 2, q.a - T2 / 2, q.c + T2 / 2, q.b + T2 / 2, 3, SM.BLOCK, 4);
      }
      const inSides = SIDES.filter((s) => !onSide(Orc, N2, s));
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
      W.roof(bid, N2[0] - T2 / 2, N2[1] - T2 / 2, N2[2] + T2 / 2, N2[3] + T2 / 2, 6.4, 0);
      parapets(bid, 6.4, 0.2);
      for (const wn of winsN) keepWin(wn.x, wn.y, wn.o, wn.w);
      const npl = { r: N2, front: f, rooms: [off], doors: doorsN, wins: winsN, posts: [] };
      PLANS2.push({ r: N2, rooms: [{ r: N2 }], posts: [] });
      furnish(npl, off, { mil: true });
      const hall = grow(N2, -0.13), rack = CAT.rack, horiz = hall[2] - hall[0] >= hall[3] - hall[1];
      const okR = (rc) => !hit(rc, grow(Orc, 1)) && !KEEP2.some((k) => hit(rc, k)) && inside(rc, hall);
      const mainAisle = pg.o === "h" ? [op - 2.6, hall[1], op + 2.6, hall[3]] : [hall[0], op - 2.6, hall[2], op + 2.6];
      for (let a = (horiz ? hall[1] : hall[0]) + 2.6; a < (horiz ? hall[3] : hall[2]) - 2.2; a += 3.6) for (let c = (horiz ? hall[0] : hall[1]) + 2.4; c < (horiz ? hall[2] : hall[3]) - 2.4; c += rack.w + 0.15) {
        const x = horiz ? c : a, y = horiz ? a : c, rc = foot("rack", x, y, horiz ? 0 : Math.PI / 2);
        if (!okR(grow(rc, 0.4)) || hit(rc, mainAisle)) continue;
        P2("rack", x, y, horiz ? 0 : Math.PI / 2, { goods: R2.int(0, 3) });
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
      E("hum", (N2[0] + N2[2]) / 2, (N2[1] + N2[3]) / 2, 0.5);
      const gu = gp - (f === "w" || f === "e" ? r[1] : r[0]) + (gp - (f === "w" || f === "e" ? r[1] : r[0]) < fr.L / 2 ? 4 : -7.2);
      const grc = fr.rect(sn(gu), 1.2, sn(gu) + 3, 4);
      const gpl = raise(plan2(grc, f, "guard"), { mat: SM.BLOCK, pal: 7, tint: 1, h: 2.9, wallH: 2.6, name: "Garita", mil: true });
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
        let k = garrison(sq2, [gpl], 1, f);
        for (let i = 0; i < 2 && k < n; i++) {
          const p = R2.pick(nfree.length ? nfree : [[(N2[0] + N2[2]) / 2, (N2[1] + N2[3]) / 2]]);
          S3(sq2, p[0], p[1], R2.range(-3, 3), i ? "pkm" : rifle(), "idle", null, i ? { crouch: 1 } : {});
          k++;
        }
        k += garrison(sq2, [npl], Math.min(1, n - k), f);
        if (k < n) {
          const a = [r[0] + 2, r[1] + 2], c = [r[2] - 2, r[3] - 2];
          S3(sq2, a[0], a[1], 0, rifle(), "patrol", [a, [c[0], a[1]], c, [a[0], c[1]]]);
          k++;
        }
        return k;
      } });
    }
    function gas(b) {
      const f = b.av, fr = frame(b.r, f), sq2 = cellName();
      W.ground(b.r[0], b.r[1], b.r[2], b.r[3], GM.SLAB, 1);
      const cu = sn(R2.range(2, Math.max(2.5, fr.L - 16))), C = fr.rect(cu, 2, cu + 12, 9.5), cx = (C[0] + C[2]) / 2, cy = (C[1] + C[3]) / 2;
      for (const [x, y] of [[C[0] + 0.8, C[1] + 0.8], [C[2] - 0.8, C[1] + 0.8], [C[0] + 0.8, C[3] - 0.8], [C[2] - 0.8, C[3] - 0.8]]) W.solid(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 4.8, SM.CONCRETE, 3);
      const isl = f === "s" || f === "n" ? [cx - 3.5, cy - 0.7, cx + 3.5, cy + 0.7] : [cx - 0.7, cy - 3.5, cx + 0.7, cy + 3.5];
      W.ground(...isl, GM.CURB, 2);
      W.prop(...isl, 0.15, SM.STONE);
      const canopy = W.addBuilding({ roof: 3, tint: 0, name: "Marquesina" });
      bCount++;
      W.roof(canopy, C[0], C[1], C[2], C[3], 4.8, 0);
      for (const k of [-1.5, 1.5]) P2("pump", f === "s" || f === "n" ? cx + k : cx, f === "s" || f === "n" ? cy : cy + k, f === "s" || f === "n" ? 0 : Math.PI / 2);
      for (const [x, y] of [[C[0] + 3, C[1] + 2], [C[2] - 3, C[3] - 2]]) L(x, y, 4.6, 10, [0.9, 0.97, 1], 1.2, { night: 1, kind: "tube", bid: canopy });
      const [sx, sy] = fr.pt(cu + 13.5, 0.6);
      P2("sign", sx, sy, 0);
      const k0 = fr.rect(cu + 1, 11, cu + 10, Math.min(16, fr.D - 1));
      const kio = raise(plan2(k0, f, "shop"), { mat: SM.PLASTER, pal: 3, name: "Quiosco" });
      let shop = null;
      if (fr.L - cu - 13 > 12) {
        const tw = sn(Math.min(16, fr.L - cu - 14)), td = sn(Math.min(13, fr.D - 4));
        const t0 = fr.rect(cu + 13.5, 2, cu + 13.5 + tw, 2 + td);
        shop = raise(plan2(t0, f, "garage"), { mat: SM.BLOCK, pal: 7, tint: 1, wallH: 4, h: 4.4, name: "Taller", floor: GM.GARAGE });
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
      cells.push({ pri: 1, n: 4, fill: (n) => garrison(sq2, [kio].concat(shop ? [shop] : []), n, f) });
    }
    function farm(b) {
      const sq2 = cellName(), r = b.r;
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
      const fh = raise(plan2(frc, fside, "farm"), { mat: SM.ADOBE, pal: 1, tint: 2, h: 3, wallH: 2.8, name: "Granja" });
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
        S3(sq2, pts[0][0], pts[0][1], 0, rifle(), "patrol", pts);
        k++;
        if (k < n) {
          S3(sq2, pts[0][0] + 1, pts[0][1] + 0.6, 0, rifle(), "patrol", pts.map(([x, y]) => [x + 1, y + 0.6]), { follow: 1 });
          k++;
        }
        return k + garrison(sq2, [fh], n - k, fside);
      } });
    }
    function construction(b) {
      const sq2 = cellName(), r = grow(b.r, -0.5), f = frontOf(b);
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
        S3(sq2, a[0], a[1], 0, rifle(), "patrol", [a, [c[0], a[1]], c, [a[0], c[1]]]);
        if (n > 1) S3(sq2, (s0[0] + s0[2]) / 2, (s0[1] + s0[3]) / 2, ANG[f], R2.chance(0.4) ? "svd" : rifle(), "idle", null, { crouch: 1 });
        if (n > 2) S3(sq2, s0[2] - 1, s0[1] + 1, ANG[f], rifle(), "idle", null);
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
    function plaza(b) {
      const r = b.r, cx = b.cx, cy = b.cy, e = PZ.s ? 1 : -1, fy = cy + e * 8;
      W.ground(r[0], r[1], r[2], r[3], GM.PAVER, 2);
      W.ground(r[0] + 5, r[1] + 5, r[2] - 5, r[3] - 5, GM.SLAB, 1);
      for (const k of [-1, 0, 1]) W.ground(cx + k * 9 - 0.35, r[1] + 5, cx + k * 9 + 0.35, r[3] - 5, GM.PAVER, 0);
      W.ground(r[0] + 5, cy - 0.35, r[2] - 5, cy + 0.35, GM.PAVER, 0);
      for (let y = -4.2; y <= 4.2; y += 0.125) for (let x = -4.2; x <= 4.2; x += 0.125) {
        const d = Math.hypot(x, y), X = cx + x, Y = fy + y;
        if (d < 4.2) W.ground(X, Y, X + 0.125, Y + 0.125, d < 3.2 ? GM.TILE : GM.TERRAZZO, 0);
        if (d > 3.2 && d < 3.65 || d < 0.55) W.solid(X, Y, X + 0.125, Y + 0.125, d < 0.55 ? 1.9 : 0.62, SM.STONE, 0);
      }
      KEEP2.push([cx - 8, PZ.s ? r[1] - 9 : cy, cx + 8, PZ.s ? cy : r[3] + 9], [cx - 5, cy - 5, cx + 5, cy + 5], [cx - 4.4, fy - 4.4, cx + 4.4, fy + 4.4]);
      for (const s of [-1, 1]) {
        const x = s < 0 ? r[0] : r[2];
        for (let y = r[1] + 4; y < r[3] - 3; y += 4.4) tryP("stall", x - s * 2.6, y + R2.range(-0.5, 0.5), Math.PI / 2 * s, { col: R2.int(0, 4) });
        for (let y = r[1] + 6; y < r[3] - 4; y += 8.8) tryP("palm", x - s * 6.2, y, R2.range(0, 6));
        for (const y of [cy - 6, cy + 5]) tryP("bench", x - s * 8.4, y, Math.PI / 2);
        for (const y of [r[1] + 5.5, r[3] - 5.5]) {
          tryP("lamp", x - s * 5, y, 0);
          L(x - s * 5.8, y, 6.8, 15, [1, 0.68, 0.33], 1.2, { night: 1, kind: "lamp" });
        }
      }
      for (const x of [-7.5, 7.5]) tryP("bench", cx + x, fy, Math.PI / 2);
      for (const x of [-15, -7.5, 7.5, 15]) tryP("olive", cx + x, PZ.s ? r[3] - 3.4 : r[1] + 3.4, R2.range(0, 6));
      tryP(R2.pick(["car_van", "car_pickup"]), cx + R2.pick([-13.5, 13.5]), cy - e * 9, R2.range(-0.2, 0.2), { color: R2.int(0, 6) });
      for (let k = 0; k < 8; k++) tryP(R2.pick(["crate_s", "trash", "boxes", "chair_p", "barrel"]), R2.pick([r[0] + R2.range(3, 8), r[2] - R2.range(3, 8)]), R2.range(r[1] + 3, r[3] - 3), R2.range(0, 6));
      for (let k = 0; k < 10; k++) M("stain", R2.range(r[0] + 2, r[2] - 2), R2.range(r[1] + 2, r[3] - 2), R2.range(0.6, 2), R2.range(0.5, 1.4), R2.range(0, 3));
      out.labels.push(["PLAZA", cx, cy]);
    }
    const TH = { plaza, residential, commercial, checkpoint, compound, industrial, gas, farm, construction, park };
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
      P2("bus_wreck", bx, AY + 1.6, 0.33);
      P2("container", bx + 6.4, AY - 2.5, -0.28, { col: 1 });
      P2("jersey", bx - 6.2, AY - 2.6, 0.5);
      P2("jersey", bx + 10.5, AY + 2.4, -0.4);
      P2("tires", bx + 3.6, AY - 1.6);
      P2("tires", bx + 4.3, AY - 1);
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
      for (let y = 30.5; y < 37; y += 1.05) P2("hesco", 181.5, y + 0.52 + dy, Math.PI / 2);
      for (let y = 51; y < 58; y += 1.05) P2("hesco", 181.5, y + 0.52 + dy, Math.PI / 2);
      for (let x = 182; x < 199; x += 1.05) {
        P2("hesco", x + 0.52, 30.3 + dy, 0);
        P2("hesco", x + 0.52, 58.4 + dy, 0);
      }
      for (let y = 45.6; y < 51.4; y += 1.05) P2("hesco", 186, y + 0.52 + dy, Math.PI / 2);
      P2("car_suv", 189, 40.8 + dy, Math.PI, { color: 7 });
      P2("car_suv", 192.6, 47.8 + dy, Math.PI + 0.05, { color: 7 });
      P2("car_pickup", 195, 54 + dy, -Math.PI / 2, { color: 7 });
      P2("sandbags", 183, 40.3 + dy, Math.PI / 2);
      P2("sandbags", 183, 41.55 + dy, Math.PI / 2);
      P2("sandbags", 183, 46.4 + dy, Math.PI / 2);
      P2("crate", 196.5, 35 + dy);
      P2("ammo", 197.4, 35.6 + dy);
      P2("ammo", 196.2, 36.2 + dy);
      P2("generator", 197.5, 56 + dy, 0);
      for (const [x, y] of [[186, 33], [196, 33], [186, 56]]) P2("palm", x, y + dy, R2.range(0, 6));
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
      const sq2 = cellName(), ys = c.n ? [4, av0 - 3] : [av1 + 3, W.hm - 4];
      const a = [c.x - 5.3, ys[0]], b2 = [c.x - 5.3, ys[1]];
      S3(sq2, a[0], a[1], Math.PI / 2, rifle(), "patrol", [a, b2]);
      S3(sq2, a[0] + 0.9, a[1] - 0.5, Math.PI / 2, rifle(), "patrol", [[a[0] + 0.9, a[1] - 0.5], [b2[0] + 0.9, b2[1] - 0.5]], { follow: 1 });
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
      const sq2 = cellName(), a = [R2.range(8, 40), H.lane.y + 1.6], b2 = [R2.range(90, 140), H.lane.y + 1.6];
      S3(sq2, a[0], a[1], 0, rifle(), "patrol", [a, b2]);
      S3(sq2, a[0] - 0.9, a[1] - 0.5, 0, rifle(), "patrol", [[a[0] - 0.9, a[1] - 0.5], [b2[0] - 0.9, b2[1] - 0.5]], { follow: 1 });
      used += 2;
    }
    const st0 = out.start;
    out.spawns = out.spawns.filter((s) => {
      const d = Math.hypot(s.x - st0.x, s.y - st0.y);
      return (TOWN2 || d >= 55 && !(d < 115 && W.los(s.x, s.y, 1.5, st0.x, st0.y, 1.5))) && (s.mount !== void 0 || reach(s.x, s.y, 8));
    });
    out.blocks = blocks.map((b) => ({ r: b.r, theme: b.theme }));
    out.plans = PLANS2;
    out.keep = KEEP2;
    W.dirtRoads(out.marks);
    dress(W, out, seed);
    return out;
  }

  // js/world/chunks.js
  var CH_M = 64;
  var CH_C = 512;
  var CH_N = 256;
  var CELLS = CH_C * CH_C;
  var NAVS = CH_N * CH_N;
  var BLKS = 64 * 64;
  function label(p) {
    const W = new World(0, 0);
    W.nw = W.nh = CH_N;
    W.nav = p.nav;
    W.navDoor = p.navDoor;
    W.allocRoute = () => {
    };
    W.coarse();
    return { lab: W.lab, cD: W.cD, cF: W.cF };
  }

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
  function giveMedic(L, min = 3) {
    if (L.length < min || L.some((q2) => q2.role === "medic")) return L;
    const ok = (q2) => q2.mount === void 0 && !q2.role && !q2.extra && !q2.mg && /^(akm|ak74|m4)$/.test(q2.wpn), q = L.find((s) => ok(s) && !s.route) || L.slice().reverse().find(ok);
    if (q) q.role = "medic";
    return L;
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
    for (const k in bySq) giveMedic(bySq[k]);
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
  var dist2 = (v, x, y) => (v.x - x) ** 2 + (v.y - y) ** 2;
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
      const n = Math.ceil(this.size / G), S3 = this.size, V2 = /* @__PURE__ */ new Map(), key = (i, j) => j * n + i;
      this.gn = n;
      this.V = [];
      const vert = (i, j) => {
        const k = key(i, j);
        let v = V2.get(k);
        if (!v) {
          v = { id: this.V.length, i, j, x: (i + 0.5) * G, y: (j + 0.5) * G, adj: [], fix: false };
          V2.set(k, v);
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
      const my = S3 / 2, ex = { w: free(0, clamp(my + R2.range(-0.25, 0.25) * S3, 40, S3 - 40)), e: free(S3, my + 0) };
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
            const old = V2.get(c2) && V2.get(k) && V2.get(c2).adj.some((q) => q.v === V2.get(k)), nz = 1 + vnoise(I * 0.19, J * 0.19, this.seed & 1023) * 2.2, near = !old && V2.has(k) ? 0.6 : 0;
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
      nodes.push({ ex: ex.w, x: 0, y: ex.w.y, d: 1 }, { ex: ex.e, x: S3, y: ex.e.y, d: -1 });
      const join = (A, B) => {
        const cls = (A.ex || A.s.kind === "town") && (B.ex || B.s.kind === "town") ? "road" : "track", end = (N2, O) => N2.ex ? [N2.ex, N2.d] : O.x < N2.x ? [N2.s.w, -1] : [N2.s.e, 1], [a, da] = end(A, B), [b, db] = end(B, A);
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
      const V2 = this.sites.filter((s) => s.kind === "village").sort((a, b) => a.r[0] - b.r[0]), KD = [["base", "Base", ["compound", "checkpoint"]], ["depot", "Dep\xF3sito", ["industrial", "park"]], ["comms", "Comunicaciones", ["compound", "park"]], ["industry", "Planta", ["industrial", "gas"]]], L = V2.length > 4 ? V2.slice(0, 1).concat(V2.slice(1).map((v) => [R2.next(), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1])) : V2;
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
      const k = Math.max(1, Math.round((this.size / 1e3) ** 2)), S3 = this.size, far = (x, y) => Math.hypot(x - S3, y - S3 / 2) > 230 && Math.hypot(x, y - this.exits.w.y) > 110, busy = (x, y, r, gap) => this.posts.some((p) => Math.hypot(p.x - x, p.y - y) < gap) || this.sites.some((s) => cross([x - r - 6, y - r - 6, x + r + 6, y + r + 6], s.r)) || this.fields.some((f) => cross([x - r, y - r, x + r, y + r], f.r)), key = (x, y) => Math.floor(y / CH_M) * this.C + Math.floor(x / CH_M), room = (x, y, m) => {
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
        const x = R2.range(70, S3 - 70), y = R2.range(70, S3 - 70), gap = t < 400 ? 125 : 90;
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
      const V2 = this.V, near = (x, y) => {
        let b = null, bd = 1e9;
        for (const v of V2) {
          const d = Math.hypot(v.x - x, v.y - y);
          if (d < bd) {
            bd = d;
            b = v;
          }
        }
        return [b, bd];
      }, direct = Math.hypot(bx - ax, by - ay), off = mode === "foot" ? 1.35 : 3;
      let [s, ds] = near(ax, ay), [t, dt] = near(bx, by);
      const A = mode === "wheels" && this.kz ? this.siteAt(ax, ay) : null, B = mode === "wheels" && this.kz ? this.siteAt(bx, by) : null;
      if (A) {
        s = A.w;
        ds = Math.hypot(ax - s.x, ay - s.y);
      }
      if (B) {
        t = dist2(B.w, ax, ay) < dist2(B.e, ax, ay) ? B.w : B.e;
        dt = Math.hypot(bx - t.x, by - t.y);
      }
      const g = new Float64Array(V2.length).fill(1e18), p = new Int32Array(V2.length).fill(-1), done = new Uint8Array(V2.length), Q = [[0, s.id]];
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
        for (const e of V2[c].adj) {
          const ng = g[c] + Math.hypot(e.v.x - V2[c].x, e.v.y - V2[c].y) * (e.cls === "road" ? 1 : 1.1) * (bad && bad(e.v) ? 12 : 1);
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
      for (let c = t.id; c !== -1; c = p[c]) L.push([V2[c].x, V2[c].y]);
      L.reverse();
      while (L.length > 1 && Math.hypot(L[1][0] - ax, L[1][1] - ay) < Math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]) + 2) L.shift();
      while (L.length > 1 && Math.hypot(L[L.length - 2][0] - bx, L[L.length - 2][1] - by) < Math.hypot(L[L.length - 2][0] - L[L.length - 1][0], L[L.length - 2][1] - L[L.length - 1][1]) + 2) L.pop();
      const out = [];
      let q = [ax, ay];
      if (A || B) {
        if (A && A === B) L.length = 0;
        const st = (S3, x) => [clamp(x, S3.r[0] + 3, S3.r[2] - 3), S3.r[1] + S3.ay];
        if (A) {
          const e = L.length && Math.abs(L[0][0] - A.w.x) < 0.5 && L.length > 1 && Math.abs(L[1][0] - A.e.x) < 0.5 && Math.abs(L[1][1] - A.e.y) < 0.5;
          if (e) L.shift();
          L.unshift(st(A, ax));
        }
        if (B) {
          const n = L.length, a = n > 1 && L[n - 1], b = n > 1 && L[n - 2];
          if (a && b && Math.abs(a[1] - b[1]) < 0.5 && Math.abs(Math.abs(a[0] - b[0]) - (B.r[2] - B.r[0])) < 0.5) L.pop();
          L.push(st(B, bx));
        }
      }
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
    const D = buildProcedural(W, s.seed, { town: true, ay: s.ay, budget: s.budget, themes: s.themes, plaza: s.plaza });
    W.computeBlock();
    lane(W, D, s.ay);
    if (s.inst) target(W, D, s);
    wire(T4, W, D, s);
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
  function feeds(T4, s) {
    const w = s.r[2] - s.r[0], h = s.r[3] - s.r[1], S3 = s.sec && T4.secs ? T4.secs[s.sec - 1] : null;
    if (S3 && S3.t === "pueblo" && s.kind !== "town") return [[7e8 + S3.id, [0, 0, w, h], S3.sites[0] === s]];
    const nx = s.kind === "town" ? Math.max(1, Math.round(w / 190)) : 1, ny = s.kind === "town" ? Math.max(1, Math.round(h / 190)) : 1, L = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) L.push([7001e5 + s.id * 16 + j * nx + i, [w * i / nx, h * j / ny, w * (i + 1) / nx, h * (j + 1) / ny], true]);
    return L;
  }
  function wire(T4, W, D, s) {
    if (!T4.secs) return;
    const c = CAT.genset, w = c.w / 2 + 0.7, h = c.d / 2 + 0.7;
    for (const [id, B, own] of feeds(T4, s)) {
      if (own) {
        let p = D.props.find((q) => q.type === "genset" && !q.gid && q.x >= B[0] && q.x < B[2] && q.y >= B[1] && q.y < B[3]);
        if (!p) {
          const mx = (B[0] + B[2]) / 2, my = (B[1] + B[3]) / 2;
          let b = null;
          for (let y = B[1] + 5; y < B[3] - 5; y += 0.5) for (let x = B[0] + 5; x < B[2] - 5; x += 0.5) {
            if (Math.abs(y - s.ay) < 7.5) continue;
            const d = Math.hypot(x - mx, y - my);
            if (b && d >= b.d) continue;
            let ok = true;
            for (let v = -h; ok && v <= h; v += 0.25) for (let u = -w; u <= w; u += 0.25) {
              const i = W.idx(x + u, y + v), m = i >= 0 ? W.gmat[i] : 0;
              if (i < 0 || W.block[i] || W.bid[i] || W.top[i] > 0.05 || m === GM.ASPHALT || m === GM.CURB) {
                ok = false;
                break;
              }
            }
            if (ok) b = { d, x, y };
          }
          if (b) {
            p = placeProp(W, { type: "genset", x: b.x, y: b.y, rot: 0, v: s.id % 7 });
            D.props.push(p);
            W.computeBlock(b.x - 4, b.y - 4, b.x + 4, b.y + 4);
            D.emitters.push({ key: "generator", x: b.x, y: b.y, gain: 1.3 });
          }
        }
        if (p) p.gid = id;
      }
      for (const l of D.lights) if (l.night && l.x >= B[0] && l.x < B[2] + 1 && l.y >= B[1] && l.y < B[3] + 1) l.pw = id;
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
    const N2 = 129, lf = new Float32Array(N2 * N2), mf = new Float32Array(N2 * N2), wd = new Float32Array(N2 * N2);
    for (let j = 0; j < N2; j++) for (let i = 0; i < N2; i++) {
      const x = ox + i / 2, y = oy + j / 2;
      lf[j * N2 + i] = fbm(x * 0.012, y * 0.012, 3, sd);
      mf[j * N2 + i] = fbm(x * 0.09, y * 0.09, 3, sd + 3);
      wd[j * N2 + i] = T4.wadis.length ? T4.wadiD(x, y) : 1e9;
    }
    const F = T4.fields.filter((f) => cross(f.r, [ox, oy, ox + CH_M, oy + CH_M], 0.5)), near = T4.sites.filter((s) => cross(s.r, [ox, oy, ox + CH_M, oy + CH_M], 30));
    const Q = T4.kz ? hills(T4, ox, oy, wd, N2) : null, pads = Q ? T4.pads.filter((p) => padD(p, ox + CH_M / 2, oy + CH_M / 2) < CH_M * 0.71 + 6) : null;
    for (let cy = 0; cy < CH_C; cy++) for (let cx = 0; cx < CH_C; cx++) {
      const i = cy * CH_C + cx, x = ox + (cx + 0.5) / 8, y = oy + (cy + 0.5) / 8, k = (cy >> 2) * N2 + (cx >> 2), h = hash2(ox * 8 + cx, oy * 8 + cy, 7) - 0.5, a = lf[k] + h * 0.03, b = mf[k] + h * 0.16;
      let g = a > 0.56 ? GM.SAND : a > 0.4 ? b > 0.62 ? GM.GRAVEL : GM.DIRT : b > 0.6 ? GM.GRASS : GM.DIRT, v = 0, dust = a > 0.56 ? 120 + 70 * b : 25 + 95 * b;
      for (const s of near) {
        const d2 = Math.hypot(Math.max(s.r[0] - x, 0, x - s.r[2]), Math.max(s.r[1] - y, 0, y - s.r[3]));
        if (d2 < 7 + b * 22) {
          g = GM.DIRT;
          dust = 25 + 95 * b;
        }
      }
      const w = wd[k] + h * 0.7, dry = !Q;
      if (Q) {
        const sl = Q.s[k], z = clamp(Math.round(Q.z[k] * 127 + h * 2), 0, 127);
        if (sl + h * 0.03 > 0.105) {
          g = GM.SLOPE;
          v = z;
          dust = 0;
        }
        if (w < 0) {
          g = GM.WATER;
          v = clamp(Math.round(-w * 14), 0, 127);
          dust = 0;
        } else if (w < 3.4 + b * 5) {
          g = w < 1.4 + b * 2 ? GM.GRAVEL : a > 0.5 ? GM.GRASS : GM.DIRT;
          v = 0;
          dust = 20;
        } else if (w < 60 && b > 0.34 + w * 52e-4 && g !== GM.SLOPE) {
          g = GM.GRASS;
          dust = 20;
        }
      }
      if (dry && w < 0) {
        g = b > 0.58 ? GM.GRAVEL : GM.SAND;
        dust = 90 + 60 * b;
      } else if (dry && w < 1.6) {
        g = GM.GRAVEL;
        dust = 60;
      }
      for (const f of F) if (x > f.r[0] && x < f.r[2] && y > f.r[1] && y < f.r[3]) {
        const row = f.v === 1 ? x : y;
        g = (row * 0.9 % 1 + 1) % 1 < (f.v === 2 ? 0.35 : 0.5) + h * 0.25 ? GM.GRASS : GM.DIRT;
        dust = 35;
      }
      if (Q) for (const p of pads) {
        const e = padD(p, x, y);
        if (e < h * 0.3) {
          g = GM.SLAB;
          v = 0;
          dust = 30 + 70 * b;
        } else if (e < 2.4 + b * 2) {
          g = GM.GRAVEL;
          v = 0;
          dust = 60;
        }
      }
      let d = 1e9, cls = null, seg2 = null;
      for (const s of segs) {
        const q = segD(s, x, y) - s.hw;
        if (q < d - (cls === "road" && s.cls !== "road" ? 0.8 : 0)) {
          d = q;
          cls = s.cls;
          seg2 = s;
        }
      }
      if (cls === "road" && T4.kz) {
        if (d < (b - 0.5) * 1.5) {
          g = GM.ASPHALT;
          v = 0;
          dust = 70 + 110 * b;
        } else if (d < 1.3 + h * 0.8 + b) {
          g = GM.GRAVEL;
          dust = 70;
        }
      } else if (cls && d < h * 0.9 + (b - 0.5)) {
        g = GM.DIRT;
        v = trackOf(Math.atan2(seg2.by - seg2.ay, seg2.bx - seg2.ax));
        dust = 20 + 40 * b;
      } else if (cls && d < 0.7 + b + h * 0.6) {
        g = GM.GRAVEL;
        dust = 60;
      }
      W.gmat[i] = g;
      W.gvar[i] = v;
      W.dust[i] = clamp(dust, 0, 255);
      if (Q) {
        if (cls === "road" && w < 1.5 && d > -0.3 && d < 0.12) {
          W._solid(i, 0.95, SM.CONCRETE, 0);
          W.gmat[i] = GM.SLAB;
          W.dust[i] = 0;
        } else if (Q.any && d > 1.6) {
          const r = Q.r[k];
          if (r > 0) {
            const fx = (cx & 3) / 4, fy = (cy & 3) / 4, q = (r * (1 - fx) + Q.r[k + 1] * fx) * (1 - fy) + (Q.r[k + N2] * (1 - fx) + Q.r[k + N2 + 1] * fx) * fy + h * 0.14;
            if (q > 0.3) {
              W._solid(i, q, SM.STONE, clamp(Math.round(Q.z[k] * 127), 0, 127));
              W.gmat[i] = GM.ROCK;
              W.dust[i] = 0;
            }
          }
        }
      }
    }
    for (const f of F) if (f.wall) {
      const [a, b, c, d] = f.r.map((v, k) => v - (k % 2 ? oy : ox)), gx = f.gx - ox, gy = f.gy - oy, t = 0.22, h = 0.95, S3 = (x0, y0, x1, y1) => {
        if (x1 > 0 && y1 > 0 && x0 < CH_M && y0 < CH_M) W.solid(x0, y0, x1, y1, h, SM.STONE, 0);
      };
      S3(a - t, b - t, gx - 1.6, b + t);
      S3(gx + 1.6, b - t, c + t, b + t);
      S3(a - t, d - t, c + t, d + t);
      S3(a - t, b, a + t, gy - 1.6);
      S3(a - t, gy + 1.6, a + t, d);
      S3(c - t, b, c + t, d);
    }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const Q2 = loose(T4, X + dx, Y + dy);
      Q2.forEach((p, n) => {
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
        if (T4.kz && R2.chance(0.35) && x >= 0 && y >= 0 && x < CH_M && y < CH_M) D.marks.push({ type: "dash", x, y, w: R2.range(0.8, 2.6), h: 0.13, rot: an });
      }
      if (R2.chance(0.5)) {
        const t = R2.next(), x = s.ax + (s.bx - s.ax) * t - ox, y = s.ay + (s.by - s.ay) * t - oy;
        if (x >= 0 && y >= 0 && x < CH_M && y < CH_M) D.marks.push({ type: R2.pick(["oil", "tire"]), x, y, w: R2.range(1, 5), h: 0.4, rot: an });
      }
    }
    const P2 = T4.posts.find((p) => p.key === key);
    if (P2) post(D, P2, ox, oy, R2);
    W.computeBlock();
    W.buildNav();
    return { W, D };
  }
  var padD = (p, x, y) => {
    const dx = p[2] - p[0], dy = p[3] - p[1], L = Math.hypot(dx, dy) || 1, u = ((x - p[0]) * dx + (y - p[1]) * dy) / L, v = Math.abs((x - p[0]) * dy - (y - p[1]) * dx) / L;
    return Math.max(v - p[4], -u, u - L);
  };
  function hills(T4, ox, oy, wd, N2) {
    const M = 18, st = 4, S3 = new Float32Array(M * M), Z = new Float32Array(M * M), Hh = new Float32Array(M * M), s = new Float32Array(N2 * N2), z = new Float32Array(N2 * N2), r = new Float32Array(N2 * N2);
    let any = false, mx = 0;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const x = ox + i * st, y = oy + j * st, g = T4.grad(x, y), k = j * M + i;
      S3[k] = Math.hypot(g[0], g[1]);
      Z[k] = T4.shade(x, y, g);
      Hh[k] = T4.height(x, y);
      mx = Math.max(mx, S3[k]);
    }
    for (let j = 0; j < N2; j++) for (let i = 0; i < N2; i++) {
      const u = i / 8, v = j / 8, a = u | 0, b = v | 0, p = u - a, q = v - b, k = b * M + a, l = (A) => (A[k] * (1 - p) + A[k + 1] * p) * (1 - q) + (A[k + M] * (1 - p) + A[k + M + 1] * p) * q, n = j * N2 + i;
      s[n] = l(S3);
      z[n] = l(Z);
      if (mx > 0.2 && s[n] > 0.2) {
        r[n] = T4.rock(ox + i / 2, oy + j / 2, s[n], l(Hh));
        if (r[n] > 0) any = true;
      }
    }
    return { s, z, r, any };
  }
  var LOOSE = /* @__PURE__ */ new Map();
  function loose(T4, X, Y) {
    if (X < 0 || Y < 0 || X >= T4.C || Y >= T4.C || T4.siteOfChunk(X, Y)) return [];
    const key = Y * T4.C + X, ck = T4.seed + ":" + T4.size + ":" + key;
    if (LOOSE.has(ck)) return LOOSE.get(ck);
    const R2 = new RNG(mix(T4.seed, 9e3 + key)), ox = X * CH_M, oy = Y * CH_M, L = [], add2 = (type, x, y, rot, o = {}, m = 0.6) => {
      const c = CAT[type], s = o.scale || 1, r = Math.hypot(c.w, c.d) / 2 * s;
      if (x < ox + 1 || y < oy + 1 || x > ox + CH_M - 1 || y > oy + CH_M - 1) return false;
      if (L.some((q) => Math.hypot(q.x - x, q.y - y) < q._r + r + 0.5)) return false;
      if (T4.road(x, y).d < r + m || T4.kz && (type !== "rocks" && type !== "shrub" && T4.wadiD(x, y) < 2.5 || T4.rock(x, y) > 0 || T4.pads.some((p) => padD(p, x, y) < r + 5)) || T4.sites.some((q) => cross([x - r, y - r, x + r, y + r], q.r, 1)) || T4.fields.some((f) => cross([x - r, y - r, x + r, y + r], f.r, 0.6) && type !== "olive" && type !== "haybale")) return false;
      L.push(Object.assign({ type, x, y, rot, v: R2.int(0, 7), _r: r, gid: key * 1024 + L.length }, o));
      return true;
    };
    const P2 = T4.posts.find((p) => p.key === key);
    if (P2 && P2.kind !== "control") outpost(P2, L, R2, key);
    else if (P2) {
      const c = Math.cos(P2.dir), s = Math.sin(P2.dir), at = (type, u, v, r = 0, o = {}) => L.push(Object.assign({ type, x: P2.x + u * c - v * s, y: P2.y + u * s + v * c, rot: P2.dir + r, v: R2.int(0, 7), _r: 2, gid: key * 1024 + L.length }, o));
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
      const x = ox + R2.range(1, 63), y = oy + R2.range(1, 63), w = T4.wadiD(x, y), t = w < 0 ? R2.pick(T4.kz ? ["rocks", "rocks", "shrub"] : ["rocks", "rocks", "shrub", "car_wreck"]) : T4.kz && w > 14 && w < 46 ? R2.pick(["olive", "olive", "palm", "shrub", "shrub"]) : w < 14 ? R2.pick(["palm", "palm", "shrub", "rocks"]) : grove > 0.55 ? R2.pick(["olive", "shrub", "shrub", "rocks", "palm"]) : R2.pick(["shrub", "shrub", "rocks", "rocks", "rubble", "olive"]);
      add2(t, x, y, R2.range(0, 6.28), t === "car_wreck" ? {} : { scale: R2.range(0.7, 1.4) });
    }
    for (const f of T4.fields) if (cross(f.r, [ox, oy, ox + 64, oy + 64])) for (let k = 0; k < 4; k++) add2(R2.pick(["haybale", "haybale", "olive"]), R2.range(f.r[0] + 3, f.r[2] - 3), R2.range(f.r[1] + 3, f.r[3] - 3), R2.pick([0, 1.57]), {});
    for (const s of T4.near[key]) if (s.cls === "road") {
      const nx = -(s.by - s.ay) / s.L, ny = (s.bx - s.ax) / s.L;
      add2("pole", s.ax + nx * 7.2, s.ay + ny * 7.2, 0, {}, 1);
      if (R2.chance(0.1)) add2(R2.pick(["car_wreck", "car_sedan", "car_van", "tires"]), (s.ax + s.bx) / 2 - nx * 7.5, (s.ay + s.by) / 2 - ny * 7.5, R2.range(0, 6), { color: R2.int(0, 6) }, 0.3);
    }
    if (LOOSE.size > 400) LOOSE.clear();
    LOOSE.set(ck, L);
    return L;
  }
  function outpost(P2, L, R2, key) {
    const c = Math.cos(P2.dir), s = Math.sin(P2.dir), at = (type, u, v, r = 0, o = {}) => L.push(Object.assign({ type, x: P2.x + u * c - v * s, y: P2.y + u * s + v * c, rot: P2.dir + r, v: R2.int(0, 7), _r: 2, gid: key * 1024 + L.length }, o));
    if (P2.kind === "fort") {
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
    } else if (P2.nu) works(P2.kind, at, R2);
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
    } else if (kind === "radio") {
      for (let k = -8; k <= 8; k++) {
        at("hesco", k * 1.08, -9.2);
        at("hesco", k * 1.08, 9.2);
        at("hesco", -9.2, k * 1.08);
        if (Math.abs(k) > 2) at("hesco", 9.2, k * 1.08);
      }
      at("mast", -3.4, 0, 0);
      at("container", -5.6, -5.6, 0, { col: 2 });
      at("genset", -5.8, 4.8, 1.57);
      at("fuel_tank", -1.6, 6.4, 0);
      at("radio_desk", 0.8, -6.8, 0);
      at("camo_net", 2.2, -5.4, 0, { w: 6, d: 5 });
      at("crate", 3.6, -7, 0.2);
      at("ammo", 4.8, 6.8, 0.1);
      at("barrel", 1.4, 7);
      at("barrel", 2.1, 7.1);
      for (const [u, v, r] of [[11.4, -2.4, 1.57], [11.4, 2.4, 1.57], [5.6, 0, 1.57], [0, -10.8, 0], [0, 10.8, 0]]) at("sandbags", u, v, r);
      wires(at, 14.6, -9.4, 9.6, 0.2);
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
    radio: ["Estaci\xF3n de radio", [[7.4, -1.6, "pkm"], [3, 3.2, "akm", "leader"], [-0.6, -3.6, "akm"], [-6.8, 0.6, "svd"], [6.6, 5.4, "ak74"], [10.4, 3.8, "akm"], [1.2, 0.4, "ak74"], [-2, 3.4, "akm"]]],
    block: ["Corte", [[1.4, -9.2, "akm", void 0, 0], [-0.6, -8.8, "akm", "leader"], [1.4, 9.4, "akm"], [-0.4, 10.2, "ak74"], [-2.4, 7.8, "akm"], [-4, -6.4, "ak74"]]]
  };
  var GUNS = { trench: [[2.15, 2.2, 0, "pkm", 1, 1.3]], nest: [[0.9, 0, 0, "dshk", 1.35, 1.32]], redoubt: [[14.2, -12.4, -0.55, "dshk", 1.3, 1.32], [-14, 12.5, 2.4, "pkm", 1.3, 1.3]], block: [[2.05, -9.2, 0, "pkm", 1.1, 1.3]] };
  function post(D, P2, ox, oy, R2) {
    const [nm, L] = OUTP[P2.kind || "control"], c = Math.cos(P2.dir), s = Math.sin(P2.dir), at = (u, v) => [P2.x + u * c - v * s - ox, P2.y + u * s + v * c - oy], sq2 = nm + " " + (P2.id + 1);
    for (const [u, v, r, kind, a, z] of GUNS[P2.kind] || []) {
      const [x, y] = at(u, v);
      D.emplacements.push({ x, y, dir: P2.dir + r, arc: [-a, a], kind, z });
    }
    for (const [u, v, w, r, m] of L) {
      const [x, y] = at(u, v);
      D.spawns.push({ sq: sq2, x, y, dir: P2.dir + (u > 0 || P2.nu ? 0 : Math.PI), wpn: w, st: "idle", role: r, mount: m });
    }
  }
  function genChunk(T4, key, diff2 = "veterano") {
    const C = T4.C, X = key % C, Y = key / C | 0, s = T4.siteOfChunk(X, Y), src = s ? town(T4, s) : wild(T4, X, Y), W = src.W, D = src.D, gx = X * CH_M, gy = Y * CH_M, ox = s ? s.r[0] : gx, oy = s ? s.r[1] : gy, lx = gx - ox, ly = gy - oy, bx = lx * 8, by = ly * 8, nx = bx / 2, ny = by / 2;
    const out = { key, site: s ? s.id : 0 }, cut2 = (a, w, x, y, n) => {
      const o = new a.constructor(n * n);
      for (let r = 0; r < n; r++) {
        const i = (y + r) * w + x;
        o.set(a.subarray(i, i + n), r * n);
      }
      return o;
    };
    for (const k of ["top", "lo", "hi", "smat", "lmat", "flag", "gmat", "gvar", "dust", "block", "bid"]) out[k] = cut2(W[k], W.gw, bx, by, CH_C);
    for (const k of ["walk", "nav", "air", "navDoor"]) out[k] = cut2(W[k], W.nw, nx, ny, 256);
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
      const id = p.deco ? -(base + k) - 1 : p.gid ?? base + k, own = !p.foreign && inC(p.x, p.y);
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
    return Object.assign(out, label(out));
  }
  var transferables = (p) => {
    const L = [];
    for (const k in p) if (ArrayBuffer.isView(p[k])) L.push(p[k].buffer);
    return L;
  };

  // js/world/karzhanData.js
  var karzhanData_default = { "size": 12800, "seed": 90210, "name": "Karzh\xE1n", "hm": 918.6, "h": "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MTIxLywpJyQhHhsYFRMSERAQEBAREhQWFxkaHB4fICAhISIiIyMkJCUmJygnJycnKCgoKCkpKiopKCgoKCgnJycnJycoKSkqKiopKSgoKCgpKiwuMTQ2OTo8PT9BQ0NBQEBAQEA/Pj49Ozk4ODg3ODo8PT4+PT4+Pj07OTc2NTU1NTMzMjEwLy4tLCsqKSgoJycnJycoJycnJiYlJSYnJyYnJycnJycmJiUjIiEhICAgICAhIiIiIiIiIiMkJiYnJycnKCoqKisrKyopKSoqKSgnJygoKCcnJygnJyYmJSUkJCQjIyMjJS4vLy8vLy4tLCsrLC4vMDAwLy8vLy8wMTIyMC4qKCYkIR4bGBUUEhEQEBAQERIUFRcZGhweHyAhIiIjIyQlJSYmJygoJygoKCgoKSkpKSkpKCgnJiYmJSYmJiYnKCgoKSkpKCcnJyYmJicpKi0wMzU2ODo7PD09PDs7PDw8Ozo6ODY1NDU1NTU3ODk6Ojo6Ojk4NzY0MzIxMTEwMC4tLCsqKikoJyYmJSUlJSUlJiUmJiUkJCQlJiUlJSUlJSYmJiUlJCMiIiEhICAhIiMiIiIiIyMkJSYnJycnJygqKisrKysqKikqKikoKCkpKSgoKCkoJycmJiUlJCQjIyIiIyMwMTExMTAvLi0sLC0vMTIyMTEwMDAwMTEyMS8tKSgmJCEeHBkWFBMRERAQEBESFBUXGRocHh8gISIjJCUlJiYmJycoKCgoKCgnJygoKCgoKCgnJiUlJSQkJSUmJicnKCgoKCcmJiUlJSUlJygrLTAyMzU2Nzc4ODc2Nzg4NzY2NjUzMjEyMzMzNDU1NjY1NjY1NTMyMC8vLi0tLSwrKignJyYmJiUkIyMjIyQkJCQkJCQkIyMkJSQkJCQkJCQkJSUlJSQkIyMiIiEhISIjIyMjIyQkJCYnKCgoJygpKisrKysrKysqKSoqKSkqKSkpKSkpKSgnJiYlJSQkIyMiIiIiMzMyMjExMC8uLi4vMTMzNDQzMjIyMjIyMjAuLCkoJiQiHxwaFxUTEhEQEBAREhMVFxkaHB0fICIjJCUmJyYmJicnKCgnKCcnJyYnJycnJycnJyYlJCQjIyQlJSYnJycnKCcmJSUkJCMjJCUnKSsuMDEyMzM0NDQ0NDU1NDIyMjIyMC8vMDExMTExMjMyMjIyMTIwLy4sLCsqKikpKCYlJSQkIyMiIiEhISEiIiIiIiMjIyMjJCQkIyMjIyMjIyMkJCUlJCQjIyMjIyMjJCQkJCUlJSYoKCgoKCgoKSorKysrKysrKikqKioqKioqKioqKikoJyYmJSUkJCMiISEhITU1NDQzMjIxMTExMjI0NTY2NTU0NDMzMzIwLiwqKSclIh8dGhcVExIREBAQERITFBYYGhwdHyAiIyQlJycnJyYmJycnJygnJyYmJiYmJiYnJycnJiQkIyMkJCQlJiYnJycmJSUkIyMjIyMkJScqLC0vMDExMTExMjIxMTAvLy8vMC4tLS4uLy8vLi4wMDAvLi4uLi4sKikoJyYlJSQjIiIhISAgHx8fHx8gICEhISEiIiMjIyQkIyIiIiIiIiIiIiMkJCQkJCQkJSUkJCUlJSYmJiYnKCgnKCgoKCkqKisrKysrKyoqKSoqKysrKyoqKiopKCcmJSUlJCMjIiEgICA4NzY2NTQ0NDM0NDQ1Njc4ODg4NzY1NTQyMC4tKyknJSIgHRsYFhQSERAQEBERExQWGBocHh8gIiMkJSYoKCcmJiYnJygnJycmJiUlJSUmJycnJiYlJCQkJCQjJCUlJiYmJiUlIyMiIiIjJCQmKCosLS8wMDAwMDAvLi4uLS0tLS0sKysrLC0sLCwsLS4tLCssLCwsKigmJCQjIiEgHx8fHh4dHR0cHR0dHh4fHyAgISIiIyMkIyIiISEhISEhISEiIyQkJCUlJSYmJiYmJiYnJyYmJicnJycoJygpKioqKisrKyoqKikqKissLCsrKyopKSgnJSUlJCQjIiEgHx4dOjk5OTg3Nzc2Nzc3Nzg5OTk5OTk4NzY0MjAuLSspJyUjIR8cGRcVExIREBAQERMUFhgaHB4fISIjJCUmJycmJiYmJycmJiYmJSUkJCUlJiYmJiYmJiUkJCQkIyMkJCUlJiUlJCMjIiIjIyMkJScpKywtLi8vLi4uLS0tLSsqKioqKikpKSoqKikpKSorKiopKioqKiclIyIhIB8eHRwbGxoaGhoaGhsbGxwcHR0eHh8gISEiIyIiISAgICAgICAhISIjJCQlJiYmJycnJycnJyYmJSYmJycnJycoKCkpKioqKioqKSoqKisrLCwsLCsqKSgnJiUkJCQjIiEgHhwaGj4+Pj09PDw8Ozo6Ojo7PDw7Ojo6OTg2MzIwLy0rKigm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FxUUExEREBERERITFBYWFxgZGhocHR4fHyAgISEhISIiIiIjIyMkJCQkJSYmJiUkJCUlJSUmJycnJiYmJicnKCgoKCkpKSkoKCcmJCMhHx0bGhkXFhUUExMSEhISEhISEhITExQUFBUVFBQTEhERERARERESEhMTExMTEhISEhEREREQEBEREREREhISEhISEhISEhMTExMUFRYYGhsdHh8gIiMkJCQkJCMjIyIiISEhICAgICAgICAgIiIiIyMkJSYlJCMhHx0bGRcVExIRERERERITFBQVS0lHRkdISUtMTEpIRkVEREREQ0JAPjw5NzUzMjEvLispJyUjHx0bGhgWFRQSEREREREREhMUFBUWFhcYGhscHR0eHyAgISEhIiIjIyQkJCQkJCUmJiYlJSQkJSQlJiYmJiYmJycoKCgpKSgoKCgoJyYlIyEfHRsaGBYVFBMSERERERERERERERERERERERISEhIRERERERERERITFBUVFRUVFRUVFBQTExISEREREREREREREREREREREREREREREhIUFRYYGRscHR8hIyMjIyIhISEgHx8eHh0dHR0cHBwcHB0dHh4fICEiIiEeHBsZFhUTEhERERESExQVFhcYGEtJRkZGR0hKTExLSkdGRUVEREVEQT88Ojg2NDMyMC4sKSglIyAdHBoZFxYVExISERERERESEhMTFBUWFxgZGhscHR0eHyAgISEiIyMkJCQkIyQlJSUlJSUlJCQkJSUlJiYmJycoKSgoKCgoKCcnJyYkIiEfHBoYFxUUExIREREREREREREREREREREREREREREREREREREREhITFBYWFxcXFxcXFxYVFRQUExMSEhEREREREREREREREREREREREREREhMUFRcYGhsdHyEiIiIhIB8eHh0dHBsbGhoaGRkYGRkZGRobHB0eHx8dGxkYFhQSERERERITFBUXGBkaGxtMSkhHRkdJSkxMTEtIRkZGRUVGRUI/PTs5NzY1MzEuLCooJSMgHh0bGRgXFhUTEhIRERERERESEhMUFBUWFxkaGxscHR4fHyAhIiMjJCQkJCMjJCUlJCQkJCUkJCUlJSYmJycoKSkoKCcnJyclJSQjIiAeHBkYFhQTEhERERERERESEhISEhISEhISERERERERERERERESEhMUFRYXGBgZGRkZGRkYFxcWFRUUExMSEhISEhERERERERESEhISEREREREREhQVFhgZGx0eHx8fHh0dHBsaGhkZGBgXFxYWFhYWFhYXFxkaGxwbGhcWFBMSERERERMUFRcYGhscHR0dTUtKSEhISUpMTU1NSUhISEdHSEdEQD48Ojg3NTMxLy0rKCYjIR8eHBoZGBcWFRMSEhERERERERESEhMUFRYXGBkaGxsdHR4fICEiIyMjIyMjJCQkJCMjIyQkJCQlJSUmJicoKSopJycmJiUkIyIhIB8dGxkXFRQSEhEREREREhITExMUFBQUFBQUFBMTEhISEhISEhITExQVFhcYGRoaGxsbGxsbGhoZGBcXFhUVFBQTExMTExMTExMTExMTExMSERERERESExQWFxkaHBwcHBwbGhkZGBcXFhYVFRQUFBMTExMTFBQVFhcYFxYUExIREREREhMVFxgaHB0eHx8fIFBOTEtKSkpKTE5PTktKSkpKSktKRUJAPjs6ODYzMS8tKigmJCEgHh0bGhkYFxYUFBMSERERERERERISExQVFRYXGBkaHB0eHyAhIiIjIyMjIyQkJCMjIiMjIyQkJSUmJicnKCkpJyYlJCMiIR8eHh0bGhgWFBMSERERERESExMUFRUWFhYWFhYWFhYWFRUUFBQUFBQUFRUWFxgYGRobHB0dHR0dHBwbGxoZGBgXFhYVFRQUFRUVFRUVFRUVFhUVFBMSERERERITFBUWGBkZGRkZGBgXFhYVFRQUExMSEhISEhISEhISExMUFBQTEhEREREREhQWGBocHR8gISEhISJSUU9NTExLS0xOUFBOTU1NTExMTEZDQT48Ozo3MzAuLCooJiQhHx4dHBsaGRgXFhUUExISERERERERERISExQVFhcYGRscHh8gISEiIiIiIiMjJCMiIiIiIiMkJCUlJiYnJygoJyYkIyIhHx4cGxoZGBcWFBMSERERERISFBUWFxgYGBkZGRkZGRoaGRgXFxYWFhYWFxcYGBkaGxscHR4eHx8fHh4dHRwcGxoZGRgXFxYWFhYXFxcXFxcYGBgYFxYUExIREREREhITFBUWFxcXFhYWFRQUExMTEhISERERERERERERERESEhISERERERESExQWGRseICEiIyMjIyMjVVRTUE1MTU1NT1BQT09PTk1OT09JRUNAPj08ODQxLiwqJyUjIR8eHR0cGxoZGBcWFRQTEhIREREREREREhITFBUWFxgaGx0eICAhISIiIiIiIyMiISEhISEiIyQkJSUmJicnJiUkIiEfHRwaGRgXFhYVFBMRERERERITFBYXGBobGxsbGxscHB0dHRwbGhkZGRkYGBkZGhobHB0dHR4fICAgICAfHx8eHRwbGxoZGRgYGBgYGRkZGRkaGhoaGhkYFxUUExEREREREhMTFBUVFRQUFBMTEhISERERERERERERERERERERERERERERERITFBUXGR0fISMjJCUmJSUlJFdVVFJPTU5OT09OT1FRUE9PUFJRTUhFQkA/Pjo1MS8sKiglIyEgHx4eHRwcGxoZGBYVFBMTEhIRERERERESEhMUFRYXGRscHh8gISEhISIiIiIiISAhISEhIiMjJCUlJSYlJSUjIiAeHBoZFxYVFRQTExIREREREhMUFRYYGRscHR4eHh4eHx8fICAfHRwcHBsbGxsbHBwdHR4eHx8fICEiIiEhISAgHx4dHRwbGxoaGhoaGhoaGhsbHBwcHRwcGxkYFhQTEhERERESEhMTExMTExISEhERERERERERERISEhISEhISEhEREREREhMUFRcYGh0gIiQmJycnJycnJyZZV1dWU1BPT1BPTU1PUVJRUVJTU1BMSERCQT87NTEvLSooJSQiISAfHh4eHh0cGxkYFxYVFBMTEhISERERERESEhMUFhcZGxweHyAhISEhIiIhISAgICAhISIjIyQkJCQkJCMiIR8dGhgWFRQTEhISERERERESExMVFhcZGxwdHh8gISIiIiIiIiMiIiEfHx8eHh4eHh4eHx8gISEhISEiIyMjIyIhISAfHh4dHRwcHBwdHBwcHBwdHR4eHh8fHx4dHBkXFRQTEhERERERERERERERERERERERERISExMUFBUVFhUVFBQTExMUFBUWFxkbHR8hIyYoKSopKCgoKCkpW1lZWVZTUVBRUE5MTlFSUVJSVFVSTkpHRUNAPDUyMC0qJyUjIiEgHx8eHh4eHRwbGRgXFhUVFBQTEhISERERERITFBUWGBocHR4fICEhISIhISAgICAhISIjIyMkJCQkIyMiIR4cGhcVFBMSERERERERERESExQVFhgZGx0eHyAhIiIjIyQkJCQkJCQjISEhISAgICAgICAhIiIiIiIjIyQkJCQjIiEgHx8fHh4eHh4eHh4eHh4eHh4fHyAhICAgHx4cGhcWFRMSEhERERERERERERERERESEhITExQVFhcYGBgYFxcWFhYWFxcYGhsdHyAiJCYoKysrKyopKikpKl5cW1pXVFFRUlFOTE5RUE9RUlRWVFFOS0lGQj03MzEuKiYkIiEhICAfHx8fHx4dHBsaGRgXFhYVFBMTEhIREREREhMUFRcZGxweHyAhISEhISAgICAhISIjIyMjIyMjIiEhIB4bGRcVExISEREREREREhISExQWFxgZGxweHyAhIiIjJCQlJSUlJiYmJCMjIyMjIyIiIiIiIyMkJCQkJCUlJiUlIyIhICAgIB8fHx8gIB8eHh8fHx8fICEhISEhISEgHhwaGBcVFBMSEhISEhEREREREhISExMUFBUWFxgZGhsbGxoaGRkZGhobHB4fISIkJScpKywtLSwsKysqKitfXVpZVlNSU1NTUE5PUE5OUFJVV1ZUU1FOSUQ/OTUyLikmJCIhISAgICAgICAgHx0cGxoZGBgXFhUVFBMTEhIRERESExUWGBocHR4fICEhISEgICAhISIiIyMjIyMiISAgHx0cGBYVExIRERESEhISEhMTFBUWGBkaGxweICAhIiMjJCUlJiYmJicnKCYlJSUlJSUkIyQkJCUlJSUmJiYnJycnJSQiISAgICAgICAhISAgHx8fICAgICEiIiIiIyMjIiAeHBsZGBYVFBQTExMTExMSEhMTExQUFRYXGBkbHB0eHh4eHRwcHB0eHiAiJCUlJygqLC0uLi4uLi0sKyssX1xaWFdUVFRUU1JQT05NTk9SVVdYWFdVUkxFQDs3Mi0pJiUjISEhICAhISEhISAfHRwcGxoaGRgXFhYVFBMSEhEREhIUFRcZGxweHyAgISEhISEhISIiIiMiIiIhISAfHhwbGRYUExIRERESExMUFBQVFRYXGRobHB0eHyAhIiMkJCUmJicnJygoKCkoJycnJiYmJSYmJycnJycnJygoKSkpKCYlIyIhISAhISEiIiEhIB8fICAgICAhIyMjJCQkJCMiIR8dGxoZGBYWFRUVFRUUFBQUFRUWFhcYGRobHR8gISEhISAfHyAgISIkJScpKSorLC8wMC8vLy8vLi0tLWBdW1pZVlZWVFNRUE5NTU1PUlVXWFhYVlJNR0I8NzItKScmJCIiISEhISEhISEhIB8eHh0cHBsaGhkYFhUVExISERESExQWGBocHR4fICEhISEhISIiIiIiIiEhICAfHRwaGRcUExIRERISExQVFhYXFxgYGhscHR4fICAhIiIjJCUmJicoKCgoKCkqKSgoKCgoKCgoKSkqKSkpKSkqKioqKiooJiQjIiEhIiIjIyMiISAgICEhISEhIiMkJCUlJCQkIyMgHh0cGxoZGBgXFxcXFxYWFxcXGBkaGhscHR8hIiMjJCQjIiIjIyQlKCkrLC0uLi8xMjIxMDAwMC8vLy9iX11bWlhXWFdTUE5MTU1OUFJUV1dYWFVQTEdCOzYxLSooJyUkIyIiISEhISEhISEhIB8fHx4eHRwbGhkYFhUTEhIRERIUFRcZGxweHyAhISEhISEiIiEgICAgIB8eHRwaGBcVExIRERITFBUXGBgZGRoaGxwdHh4fICEiIiIjJCUmJicoKSkpKSkpKiopKSkpKioqKioqKywrKyssLC0tLCwrKScmJSMjIyMkJCMjIiEhISEhIiIiIiMkJSUmJSUlJSUkIiAfHh0cHBsaGhoaGhkZGRkZGRobHBwdHh8hIyUlJiYnJiUlJicoKSstLzAwMTIyNDQ0MzIxMTExMTAwZWFeXFpaWltZVFBNTUxNT1JUVFZXVlZTTkpGQjs1MS4sKiknJSQjIiEhISAhISIiIiEhISEhIB8eHRwbGRgWFBMSEhESExQVFxkbHR8gISIiIiIiISEgIB8fHx4eHRwaGRcVExIREhITFRYXGRobHBwcHR0eHh8gICEiIyMjIyQlJicoKSkpKioqKiorKyoqKywtLCwsLC0uLi4uLzAvLi4tLCopKCYlJSUlJiUkJCMjIiIhIiIjIyMkJSUmJiYlJicmJSMhIB8fHx4eHR0dHR0cHBwcHBwcHh4fHyAhIyUnJycoKSkoKCkqKywuMDMzMzQ2Njc3NjY1NDMzMzIyMWhjYF5cXV5dWVRPTU1NT1JTVVdXWFZSTktHQj05NjMwLiwrKSYkIyEhISEgISEiIyMjIyMjIyIiISAfHhwaGBYVExISEhITFBYYGhweICEiIiIiIiEgIB8fHh4dHBsZGBYVExISEhMUFRcYGhsdHx8fHx8fHyAhISEiIyMjIyQkJScoKCkpKiorKysrLC0tLS4vLy8uLi8wMjIzMzMzMjEwMC8tKyopKSgpKSgmJSQkJCQkJCQlJSUlJiYmJyYmJicoKCclIyMiISEhISEhISAgHx8fHx8fICEiIiIjIyUoKioqKy0tLS0tLjAyNDY3ODg4OTk6OTk5Ojk4NzUzMjFrZmJfXl9gXlhTT01OT1BSU1ZYWFhWUUxJQz46NzUzMS8tLComJSMiISEhISEhIiMkJSUkJCQjIyIiIR8eHBoYFhQTEhESEhMVFxkbHh8hIiIiIiIiISAfHh4dHBoZFxYUExISEhMUFRcYGhsdHyAhISEgICAgISIiIyMkJCQkJCUmKCkqKiorKyssLC0uLzAxMjIyMTExMzU1Nzc2NTQzMjIxLy4tLCssLCwrKCcmJiUlJiYmJycnJycoKCcnJygpKikoJiUlJCMiIiIjIyMiISEiISEhISIjJCUlJicoKissLC0vMDAxMTIzNDc5Ozs6Ojo5Ojo7Ozs6Ojg2NDMybWhjYWBgYV9ZVFFQUVJQUFJVWVlYVFBLRUA7ODU0MzIwLy4rJyUkIiIhISEiIiIjJCUlJSUkJCQjIyIhHx0bGRcVExISEhITFBYYGh0fISIiIiIiIiEgHx4dHBsZFxYUExISEhMUFhgZGhwdHyAhIiIiISEhISIjIyMkJCQkJCUmJygqKyorKyssLS0vMDEzNDU1NTQ0NDY3OTo7Ojg2NTQ0MzIxMDAvLy4uLSspKCcnJycoKSkpKSkpKikoKSoqKioqKCcnJiUlJCQkJSQkJCMjIyMjJCQlJicoKCkpKissLS8vMTM0NDU1NjY5PD09PDs6Ojs7Ozs7Ojk5NjUzM21pZWNiYWJhXFhUVFVUUlFSVlpaVVBNR0I9OTY0MzMyMC8uLCgmJSQjIiIiIiMjIyUlJSYmJSUlJCQjIiAfHRoYFhQTEhISEhQVFxkcHiAhIiIiIiIhIB8dHBsZFxYUExISEhMUFhgaGxwdHh8hIiMjIyMiIiMjIyMjJCQkJSUmJygpKyssLC0tLS4vMDEzNTc5OTg4ODk6Oz0+Pz07OTg3NjU0MzMzMzIxMDAtKyoqKioqKywsLCwsLCwrKywsLCsrKiopKCgnJiYlJiYlJSUlJSUlJiYnJygpKisrKyssLS8xMjU3Nzg4ODg5PD9APz08PDw8PDw8Ojk5OTY1MzNta2hnZWNkZGBcWFhaV1VUVllbWVFNSUQ/Ojc0MzIyMTAwLywpKCclJCQkJCMjJCQlJiYmJiYmJiUlJCMhIB4cGRcVExISEhITFBYYGx0fISIiIiIiISAeHRsZGBYUExISEhMUFhgaGxwdHh8gISIjJCQkJCQkJCQkJCQlJSUnJygqKywsLS4vLy8wMTIyNDY5PDw8PD0+P0FCQ0NBPz07Ojk4Nzc3NzY1NDQyMC4tLC0tLS4vLy4vLy8vLy8uLi0tLCsrKyoqKSgoKCgnJiYmJycnJycoKCkpKistLS0uLi8yNDQ4Ojs7Ozs7PD9CRENBPj09Pj4+PTs6OTg2NTMybWxqaWdlZmZkYF5eXVpZWVteXVdPS0dCPDg2NDIyMTAwLy8tKikoJyYmJSUkJCUlJiYmJicnJiYmJiUkIyEfHRoYFhQTEhISExQVFxodHyAhIiIiISAfHhwaGBYUExISEhMUFhgaHB0eHx8gISIjJCQlJSUlJSUlJSUlJSYnKCkqLC0tLi8wMTExMjIyMzU4PD4+PkBCQ0VGR0dHRUNAPz48PDw7Ojk5ODg3NTMyMC8wMDAwMTIyMjIyMTIyMTAuLS0tLS0sLCwrKioqKSgnKCgoKSkpKSkqKiwtLi8vLzAyNTc4Oz5APz8/P0BDRkhHREFAQEBAQEA9Ozk4NzUzM21raWlpaGhpZ2ZkY2FeXF1fYV1VTUlGQTw4NTQzMTAvLy8vLiwqKikoKCcnJiYmJycnJycnJycnJycmJiQjIR4cGRcVExISEhITFRcaHB4fICEiIiEgHh0bGRcVExISEhMUFhgbHB4fHyAhISIjJCUlJiYmJiYmJiYnJycoKCkrLC4uLzAxMjM0NDQ0NDU4Oz5AQUFDRUdHR0lJSUhGREJBQEBAPj08Ozw8Ojg3NjQzNDMyMzU1NTU2NjU0NTQyMC4uLi4vLi4tLSwrKysqKSkpKSorKyoqKystLjAyMjIzNjg6Oz9CRENCQ0NER0pMS0hGRURDQ0NCPzw6OTc2NDNsaWhoaWlpaWpqamhlY2BgYmJbUkpHREA7ODY0MjEwLy4uLi4tLCwrKyoqKSgoKCgoJycnJycnJycnJyYlJCIgHRoYFhQTEhISExQWGBocHiAhISEgHx0cGhgWFBISEhMUFhgaHR4fISEiIiMkJSUmJicnJycnJygoKSoqKiosLS8vLzAyMzQ1NjU1NTY4Oz5BQkRFRkdHR0dISUlJSEZFRENDQ0E/Pz9APz08Ozo5OTg3Njc5OTg4OTo5NzY2NDEwMDAwMDAvLi4tLS0tLCsrKissLS0sKywtLzEyNDQ1Nzk8PT5CRUZHRkZISUtNT05MSklIR0ZEQ0A9Ozk3NzU1a2pqa2xsbm9xcXBubGtpZmRhWlJKRkNAPDk2NDIxLy8uLi0tLS0tLS0sLCsrKyoqKSgoKCgnJycnKCcnJiUjIR4bGBYUExISEhMTFRcZGxweHyAfHh0bGRgWFBMSEhMUFhgbHR8hIiMjJCQkJSYmJygoKCgpKSkqKywtLi8vLzAxMjM0NDU3ODg3Nzg6PT9CRUdIR0hISEdHR0dHR0dHRkZGRURDQ0NERUNCQUFBQUBAPz8/Pz8/Pz8/PDs6Ojg1NDM0MjAxMTAvLy8vMC8vLi0uLi8wLy8vMDI1Nzg5Ozw/QEFCRkpMTU1NTU5QU1RTUk9OTUpHRURBPjw7Ojk5OWtrbG5xcnN0dHRzc3NycGtlX1lSS0ZCPjw5NzQyMC8uLS0sLCsrLCwsLCwsLCwrKiopKCgoKCcoKCgoKCcmJCIfHBkXFRQTEhISExQWGBobHB4eHh0bGRgWFBMSEhMUFhgaHR8hIyQkJCQkJSYnJycoKSkqKioqKywtLi8xMTIzMzQ1NjY4ODk6Ojo6PUBERkdHSEhISUhHRkZFRUZGRkZFRURERERERUVDQ0JDRENDQ0NERERDQ0NCQD8+PTw6ODY2NjQyMjIxMTAwMDExMC8vLy8wMTExMjM1Njg7PT4/QkNERkpOUVJRUFFSVFVVVVVUUk5KSEVFQz89PDs7OzxrbW5xdXd3d3d3d3h5eHNsZF1WUUpFQT47OTc0MTAuLSwsKysrKysrKysrLCwsLCsrKikoKCgoKCgoKSgoJyUiHx0aGBYUExISEhMUFRcYGhscHRwbGRcWFBMSEhMUFhgaHB4hIyQlJSUlJSUmJycoKSoqKysrLCwsLS4wMTM0NTU2ODk5OTo7PDw8PUFER0dHSElJSEhIRkZFRERFRkZGREREQ0RFRkdGRERFRkZFREVGRkZGRkVEQ0FBQD8+PDk4Nzc2NDQ0MzMyMjEyMTAwLy8vMDIyMzQ1NTY5PUBBQ0VGR0pOUVNUU1NTVFVWV1hYV1RQS0lHRkRAPj08PT4+a29xdHh6e3x8fH19fXt0a2NbVU9JREE+Ozg2NDEvLi0sKyoqKioqKysrKywtLS0sLCsqKSkoKCgpKSkpKSgmIyAdGxkWFRQTEhISExUWFxkaGhsaGRcVFBMSEhIUFhgaHB0gIiQlJSUlJCQlJicoKSorKyssLS0tLS4vMTM1Njc3ODo7Ozs8PT09PT9DRkdHR0lKSUhHR0ZGRUREREVGRUREQ0NFR0lKSUdHSEhHRkZHSEdHR0dHRUNDQkJAPjw6ODc3NzU1NDMzMzMzMjIxMDAvLzAxMjIzNDU3Oj9DRUZISUtOUFFSU1RVVFRUVVdZW1lVUUxKSUdFQj8/P0BAQGxvc3Z7fX6AgYODgn97c2xkW1NMR0RBPjs4NjQxLy4sKysqKioqKioqKyssLC0tLSwsKyopKSkpKSkpKSkoJiMgHhwaFxUUExISEhMUFRYXGBkZGBcVFBMSEhITFRgaGx0fISMlJiYmJiUlJSYoKSsrLCwsLC4vLy8wMTM1Nzk5OTo8Pj4+Pz8/Pj5AREZGRkhKSklIR0dGRkZFRERFRERERERFR0pMS0pKSktKSUhISklISElISEZEQ0JCQD89Ozk4Nzc1NTQ0MzM0NDMyMTAvLy4uLzExMTI0NzpAREhKTE5QUlJRUVJUVVVUVFRVV1paVlFNTEtJR0RBQEBBQkJtcHV4fn9+gIOHiYeAeXFrZFtSTEhFQj88ODY0MTAuLSwrKysqKioqKiorKywtLS0tLCwrKikpKSkpKioqKCYjIR8cGhgWFBMTEhITFBUWFxcXFxYVFBMSEhMTFRcZGx0fISMlJicnJycmJiYnKSssLCwtLS0uLzAxMjQ2OTs8PD0+QEFBQUFBQD8+QERFRkdIS0tJR0dHR0dGRUVERERERUdISUpNT05NTExOTUpJSkxLSkpKSkpIRUNCQkE/Pj06OTg3NjU0NDQ0NDQzMjEwLy4tLS4vMDEzNDc6QEVJTE9SVFNSUlFRU1VVVVRVVVVXWVhUUE5NS0pGQ0JBQkRFb3F1eoB/fX+DhomHfnduZ2JbVE5JRkI/Ozg2NDEwLi0sKysrKyoqKioqKyssLS0uLS0sKyopKCgpKSoqKSgmJCEfHRsYFhUUExISEhMUFRYWFhUVFBMSEhMTFRYZGx0fISMlJycoKCgoJycnKCstLSwsLi8vLzAyNDY3Ojw9Pj9AQURDQ0NCQUFAP0BER0hISkxMSkdHSElIRkVEQ0RFRkdJS01PUFJRUVBQUU5MS0xOTUxMS0tKSEZDQkFBPz49Ozk4NzY1NDMzMjIyMjIxMC8tLCwtLS8xMzU4O0BFSk1RVVZTUlJQUVFTVlVTVFRUVVZXV1RRT05MSUZFQ0NFRnFzdnmAgX59gYSEgnt2bWZhW1dSS0ZDPzw5NjQxMC4tLCsrKysqKioqKysrLC0uLi4tLSwqKSgoKSkpKSkoJiQiIB4cGRcWFBMSEhITFBUVFRUUFBMSEhMTFRYYGhweICIkJicoKSkpKSkoKCksLi4tLS8wMDEyNDY5Oj0+P0FCQ0RFRUVEQ0NDQT9BRUlLTE1PT0xJSElKSUdGRURERUdJSktOUlRVVVVUVFNQT05PUE9OTkxLSklGQ0JAQD8+PTw6ODc2NTQyMTAwMTExMC8uLCsrLCwtLzE0NztBRkpOUlhXVFNST1BRUlRUUlFRUlNUVlhXVFJQTUtJSEdGRkhzdHZ5f4KBfn9/e3p3c21mYFxXU0tHQ0A8ODY0MS8uLSwsKysrKioqKiorKywtLi8vLi4tKykpKCgpKSkpKCclIyEfHBoYFhUUExISExMUFBQUExMSEhMUFRYYGhweICIkJScoKSoqKysrKissLS4uLi8xMzM0NTc5PD9BQUJEREVFRkdGRUVFRUNAQUZKTU9SVFJQTUxMTExLSEZERUZHSElLTlNWWVlZWVhWUlBOT1BRUVFPTUxJSEVCQT8/Pz49Ozk3NjUzMC8uLi8wMDAvLSwqKisrLC0uMTU6QUVKT1RYWFVTUE1NTk1OT05NTU5PUVNVVlRSUU9MS0tKSkpLc3V2eICFg4GAfHh2dHJtZ2FcWVRMR0NAPTk3NDEwLi0tLCwrKysrKysrKywtLi4vMDAwLywqKSgoKSkpKSgnJiQiIB0aGRcWFBMTEhMTExQUExMSEhMTFRYYGRsdHyEjJSYoKSorKywsLCwsLS4uLy8wMzQ1Njg6PUBCQ0RFRkdHRkdISEdGR0dEQkNITVFUVldWVFFPT09PTktISElJSEhJTU9VWVtbW1pZV1NQT1BSVFRTUlBPTEpIREJAQEA/Pj07OTc1MzEvLi4vMDExMC4sKioqKissLjE1OUBFS1BVWFdUUU9NTExLTExMS0xNTk9RUlNSUVBNSklJSUlKTHJzc3Z+hIWCfnp3dHBta2hiXFlUTUhEQD06NzQxMC8uLi0tLCwsLCsrKyssLi4vMDExMDAtLCopKSkpKSkoJyYkIyEeGxoYFhUUExISExMTExMTEhITFBUXGRocHiAjJCUmKCkqLC0tLCwsLS0tLi8xMjQ1Nzk7PkJERkdJSUlKSEdISkpJSElIRkRESlBVWFtbWlhWU1NTU1FPTU5OTEtJTE9RV1tdXFtZWFhTUVFSU1VVVlVUUlBNSkhFQ0JBQT8+PDs4NjQwLi0tLjAxMTEvLCoqKiorLC8yNjpARktRVVVVU05NTEtKSUlJSUhKSkxMTk9QUFFOSkhHR0hJSkxxcXN2fYSIg3x5dnFsamlmYVxYVE5KRUE+Ojc0MTAwLy8vLi4tLSwsLCwsLS4vMDAyMjEwLi0rKikpKSkoKCcmJSQiHx0bGRcWFBMTEhMTExMTExITExQWGBocHSAiIyUlJigoKiwtLSwsLC0uLi4wMjM1Njk8P0JGSUpMTk5OTUtJSkxOTEtKSkhFRUpQV1xfX15eXFpZWVhWVFNTUVBPTlFUVlxfX15cW1pYVVNTU1NVV1hXV1VSTktIRURDQkFBQD89Ojc0MC4tLS4wMTIyLywrKioqKy0wMzc6QEZNU1VTUlBNTEtJSEdHR0ZGR0dISUtNTU5OTElGRUVGSEpNcnJ0eH+FiYR9eXVwa2pnY2FdWVVQTEdCPzs4NDIxMDAwMC8vLi4uLSwsLS4uMDEyMzMyMS8tLCoqKSoqKCcnJiYlIyEeHBoYFhUUExMSExMTExISExQVFxkbHR8hIyQlJicnKCosLS0sLC0tLi8vMDIzNTc7P0JGSUtMT1JTUlBOTU1PUlBOTU1LR0ZKUVhfYmNkZWNiYV9dXFpZV1RTVFVXWVxiZGNiYF5cWlhXVlVVVlhZWFhWVFBMR0RDQ0JCQkJCQDs5NjEuLi4uLzAxMjAtKyoqKywuMDI2OkFHTVNTUlBOS0pJR0ZERERERURERUZISUlKS0pIRURERkdKTXZ2eX2Dh4eFgHp1cW5rZ2RiX1tXUk5JREA9OTYzMjIyMTEwMC8wMC8uLi4vMDAyMzQ0NDIwLiwrKysrKikoJycnJiQiHx0cGRcWFBMTExMTExMTExMUFRcZGx4gIiMlJicnKCkrLS0tLS0tLS4wMTEzNDU4PUFFSUxNT1JVVVRTUlFSVFdVU1JSTkpITFNaYWVna25ta2lnZWJhYFxaWVtcX2BiZWdoZmRhX11aWVpZWVlbXFpZWFVTTklFREREQ0JDREM/OzczMC8vLy8wMTEwLiwrKyssLi8xNTpBSE5QUFBPTElIRkVEQ0JBQkJCQkNERUZHSEhHRkVEREZISkx6fICDhoWEg4F8d3RwbWtoZWJeWlVRTEhEQDw5NjU0NDMyMjExMDExMTAxMTIyMzQ2NjUzMS8uLSwtLCwqKikpKCcmJCEfHRsZFxUUExMTExMTExMTFBYXGRseICIkJicoKSoqKywsLS4uLi4vMTIyNDQ2OUBDSEtOUFNWWVhYWFhYWVtcW1pZVlJNS05VXWRobXN3dHJycW9samhkY2RlZmhpaWdnaGloZmJfXV1dXVxdXV9dXFtYVlJNSkdGRUNCQ0RFQz45NTIxMDAwMDEyMS8tLCwsLS8wMjU5QUhOT09OTUpIR0VEQ0E/Pz9AQUJCQ0RGR0hHRkVEREZHSUpLen2BhYSBf39/fnp3cnFvbWllYV1YU05KR0NAPTk4Nzc1NDMyMjIyMzQzNDQ0NDU2Nzc2NDIxLy4uLi0sKysqKikoJyUjIR8cGhgWFRMTExMTExMTExQWGBkcHiAjJCUnKSsrKyssLCwtLzAvMDM0NDU3ODtCRUlMTlJVWVtbW11fYWJiYmFgX1xWUU9RWGBobnV8fXl3eHd4d3VzcHBxcXFxbmxpZmdpa2lmZGFfXV1bXV5hYWBgXFlWUk5KR0VDQ0RERUVBPDc1MzIxMDEyMjIxLy4tLS8wMTM1OUFHTE5OTEpJR0VDQkFAPj49PT9BQkJDRkhIR0ZFRUVGRkdISHd5fYGBfHp5eXx8eXd3dXFsZ2NeWVRQTElFQ0E9PDs6ODc2NTQ1NTU2Nzg4ODc4ODk5ODc1MzIxMC8vLSwrKysqKSgmJCIhHx0aGBYUExMTExMTExQVFhgaGx4gIiQlJigqKywsLCwtLjEyMjM1NjY4OTw+REZJTE1SV1tdXV5gZGdnZ2xtbGplXVZSVlxmb3mCiIZ+fHx7foSEgX9/fXx5d3NuamlpaWprbGtlYF1cXF1fYmNmZmBcWFRQTEhGRkVFREVGREA8OTY1NDIyMjMzMzIwLy4vMTQ1NzpAREdJSUhGRURBPz4+Pj08Ozs8PUBBQ0RGR0dGRUVFRUVFRUV2d3p9fHd2dXd8fXt3d3Jua2hlYFtWUk5LR0RDQD8+PDs6OTc3Nzg4OTo6Ojo6Ojo6Ojo5NjU0MzEwLy4tLCsrKikpJyUkIiAeHBoXFRQTExMTExMUFRYYGhweHyIjJSYnKSssLS0tLjAyNDU1Nzg5Ojs+QUVGSUxOUldaXV5gY2doZ2lwdHRzbWRbVllfaHJ7goeGgX58fIGHh4SBgoKBfXt2b2xsamlrbW5sZ2NfXFxdYGNkZ2lkX1pVUEtKSUhHRkVGSEhEQDs4NzY0MzIzNDQzMjAwMDI0Njg7PkFERURDQ0JBQD08PDw8Ozo6Ojs9P0FDREZGRkVFRUVERENCeXd4eXh0c3R3e317dnNvbGpoZWFaVlJOTElHRkRDQkA/Pjw7Ojs7Ozw9PT08Ozo7Ozs7Ojk3NjQyMTAvLiwsKyoqKigmJSQiIB0bGRYVFBMTExMTFBUXGBocHiAiIyQmJykrLS4vLzAxMzY3Nzg6PD0+QEJFR0pNT1NWWV1gZGdqbGxuc3Z4eXVsYVpaX2dxe4KHh4OBgIGGiYmGhIWFhoF+enNwcG9tbW9vbWlnZGFgYWJjZmhpZ2JdWFJOTEtJSEhJSUpLSUM+Ozk3NTQzMzQ0MzMyMjIzNTc5Oj0/QUBAPz8+Pj48Ozs6Ojk4ODg4Ojw/QEJCQ0NERUVEQ0NBQHh3dnV0cnBydXl6dnJwbGpoZmRgWFRRTUtKSUlIR0ZEQkFBQD8+Pj0+P0A/Pjw7PDw8PDw7OTc1MzIxMC4tLCsrKysqJyYlJCEfHBoXFRQTExMTExQVFxkaHB4gIiMlJigqLC8wMTExMzU3OTo6Oz0+QEBBRUdKTU9RVFdcYmdoa21ucXZ4e316cWVcWF1mcXuDiIiHhYWEiIqJiIiJiYuIhH96d3d1c3Fvb25sa2poZ2VkY2VoaGdkYFxXUk9NS0pKTE1NTUtGQ0A9OjY1NTQ0NDMzMzMzMzU3ODk8Pj49PDs6Ojs8Ozo6ODc3Nzc3Nzg6PD4/Pz9AQUJCQ0JCQT93dnRycG9ucHR3dXFtbGpnZWVkXVRRUE1KSUlJSkpKSEZFRURCQUBAQEFCQUA/Pj09PT09Ozk4NjQzMjAvLi0sLCwsKikoJyUjIB4bGBYVFBMTExMUFRcZGx0eICIkJigpKy0wMjMzNDU3OTs7PDw9Pz8/QERHSkxNT1JWXWRpamtsbW91eX1+fXVoXVdcZnJ7goiIiIuJhomKioqLjY6Qj4qFgX18enZzcXBvbGtrbGtpZ2VlZmdnZGFeWlVSUE1MTU9PTU1MSkhEQD05NzY2NTQ0NDMzMzM0NTU2OTs7OTg2NjY4OTg4ODc2NjY2NTY3OTs9PDw8PT4/QEFBQUA/d3RxbWtsbXBzdHFuamloZWRkYVhQTk1MSkhISUpLS0xLSklHRENDQkNERENBQD8/Pj49PTw6OTc1NDMxMC8uLS0tLCspKCcmJCIfHRoYFhUUExMTFBUXGRsdHyEjJScpKy0vMjU1NTY2Nzo8PT09Pj8/P0BER0pKTE5RVl5la21samlsdHl9gYB4aVxXW2VyfIOHiIqOjouNjo2NjpGSlZaTjomDgH16d3VzcG1ra2xsa2hnZmZlZmVhX1tYVVNQT1BTUk9OTEtKSERAPDo5NzY1NDQzMzMzMzM0NTc5ODY1MzM0NTY2NTU1NDQ0NDQ1Njg6Ozs7Ozs8PT4/Pj4/P3VxbGhoa21vcnJvbWloZWNkZF5WT0xKSklISElKSkxNTk9NSkhHR0ZHR0dFQkFBQD4+PTs7Ojk4NjU0MjEwLy8uLi0sKikoJiUjIB4bGRcVFBMTExQVFhgaHR8hJCcpKy0vMTQ3Nzc3ODk7Pj4/Pj9BQUFCREZJSUtMT1ZeY2pvb2tpa3R7gISDemteWFtmdH+Hi4yOk5ORkpGRkZOUmJ2hnZiTjIiDf3t4dXFsaWhqa2xqaGloZ2dmY2FdWlpXU1JUVlVSUE1LS0pIREA+PDo4NjU1NDQzMzIyMzQ2NjUzMjExMjM1NDMzMjEyMjM0NDU2Nzk5Ojo6Ojs7PDs7PD5ybmpoaWttbnBwbmpnZ2VkZGNdVk9LSUlIR0hJSktMTk9RUU9MTExMS0tJR0RDQT8+PTs7Ozo5ODY1NDMyMTEwMC8uLSsqKSclIyIfHBoYFhUUExMUFRYYGhwfIiYoKy4wMTM2OTk5OTo7PT9AQEBBQ0RDREVHSktLS05VXGBmbnJwbW52foOEg3xtYFhbZnSCi5GSlJeXl5eVlZeXmZ+oraikn5aQioR+eXd0b2tqa2tsa2pqamlpZ2VkYV9eXFhXWFlYVVJPTk1MSkhEQT89Ojg3NjQ0MzIyMjIzNDMyMTAvLzAxMzIxMC8vMDEyMjMzNDU2ODk5OTk5OTk5OTo7a2pmZWhqaGlsbmtmZWdnZmRhXFZPS0lIRkZGSEpMTU9RU1ZWVVNTUlBNS0dDQT8+PTs6Ojo5ODY1NTU0MzMyMTEwLy4sKyopJyUjIR0bGRcVFBMTExQVFxkcHiElKCwwMzU3OTw8PDw8PT4/QUJDREZISEhISk1OTUxOVVlbYmpxc3Z3fIKFhYR7bWBYWmRzgY2WmZmZmp2goKGipKivur+7ta6hlo2Gf3p4eHVwb25ramppZ2ZlZWdpaGZlZGNfXFtaWFZUUk9NTExKR0VCQD07OTY0MzIyMTEyMjEwLy4tLS0tLi4uLi0tLS4uLy8wMTEyMzQ2ODk4Nzc4ODc3N2hoZmRnZ2Zma21pZmdpaGdjX1pWT0tIR0ZGR0hLTVBRU1ZYWVlXVVNRTUlFQkA+PDs6Ojk5ODc2NTQ0NTQzMzIxMC8uLSwrKSgmJCIeHBoYFhUUExMUFRcZGx0gJCcrMDQ3Ojw+Pj49PT4+P0BCREVHSktLS0xQUU9NT1VYWV9ocHN4fYOHiIeEe25iWVpicICMlJiamp2ip6mqrbO4v8nPy8O3pJeMg316eHh5dnRxbmxpZ2RjYmJlZ2lpaGdlYFxZV1VTU1NRTk1MSkZEQkE/PTo4NDMyMjExMTEwLy0sLCsrKyssKysrKyssLCwtLS4vMTEyMzU2NjY2Nzc2NjZmZmZmZmVkZmpsaWdoamlnY15ZVU5LSEdHRkhKTE9SVFZYWVlZWFVST0xHQ0A9PDs5ODg4ODc2NTQ0NDQzMzIyMTAvLi0sKyopJyUjHx0aGBYVFBMTFBUWGBocHyIlKS4zNzo9QEA/Pz4+Pz9AQkRGSEtOTk5QUlNSUFFWWVpeZW50eH2Fh4mIhHxxZ1xcY3CAjZSYnZ6jqa6wtLvBxc3X2dDHvKaXi4N+e3l4ent5c29tamZjYmFiZGZoamhlYl5aVlRTUFJTUk9NS0hEQkFAPjw6ODU0MjExMDAvLi0sKysrKikqKikpKCkpKioqKiorLS4uLzAyMjIzNDQ0NDQ0Y2VnZ2ZjY2RoamloaWtrZ2NfWlZQTEpIR0dJTFBSVVdYWVlZWFdTUE1KRkI+PDs6ODc3Nzg3NTQ0NDQ0MzIyMjExLy4tLSwrKigmJCAeGxkXFRQUExQVFhcZHB4hJCcsMTY6PUFCQUA+Pj8/QUNGR0lMUVJTVFVWVVVVWFxdYGVtdHd7gISGiIaBeG5iYGZxgY+YnqOmq7C0uL7FytHZ3t3TycCqmIyFgHt6ent9fXhxbmxpZWNhYmRmZ2hmYl5aVlRTUVFSU1NQTktIREJAPz07OTc0MzEwMC8uLi0tLCsqKiopKSgoKCcnKCgnKCgoKiwsLCwtLy8vMDExMTEyMWFlZ2dkY2NjZmhpaWxsaWVhXVlWUk9MSklLTU9UV1laWVhYWFdWUk5LSUVBPTs5OTc2NjY3NzUzMzMzMjIyMTExMS8uLi0sKyopJyUhHxwaFxYVFBMUFBUXGRsdICMmKzA1OT1CRENBPz5AQEJFSElLTlNUV1hZWVlZWltdYWRobXN1eH2AhYqLiIB2aGVpdISSnaSsrrG1trrBxMzS09jc1c3Fr5yPiIN9fX1+gX97dnJvbWlmY2NkZmhnYl1aVlNSUVBQUVJSUE1MSERBPz49Ozc1MzIwLy4uLS0tLCsqKiopKSkoJycnJyYlJSUmJigqKysrLCwtLS0uLi4vLi5dYmZmZGNjZWZnZ2hraWdlYV1ZVVRTUE1OUFNVWlxbWlhXVldVVFJOS0lFQTw5ODc2NTU1NjU0MzIyMTExMTAwMDAwLy4tLSwrKigmIyAdGhgWFRQTFBQVFhgZHB8iJiovNTo+REZFQ0FAQUJFSEtNT1JUVldZW11dXV1dX2JlaW9zdnl9gYaNkY2Fem1pbXiImKSutbO0tba7wcTNzs3T1c7Lx7Sjlo6JhISDgoSCfXhzcG5tamdnZmdoZmBbV1NRUE9QUFFRUE9NTElEQT89Ozk2NDIxLy0tLS0tLCwqKiopKCkoKCcmJiUlJCQjJCUmKCkqKiorKysqKyssLCsrWV1hY2NjY2RlZmdoamhnZGFeW1dXV1VUVFZZXF1cW1lXVlRUU1JQTktJRUE7ODc2NTQ0NTU0MzIyMTEwMDAvLy8vLy8uLS0sKyopJyMgHhsZFxUUFBQUFRYXGRsfIiUpLzU7QEVHRkVERERFSEtOUFJUVldYWlxfXl5eX2FkZ2pxdnd6gYSJkJORin9xbXB6ipytt7i2tbW1usHHz87N0s/Hxsa4q56Vko+NjouIg395c3BubWxqaWhnZ2VfWlZTUE9PUFFQT05OTEpJREE+PDo4NjMxLy4sLCwtLCsqKSkpKSgoKCcnJiYlJCMjIiIjJCYoKCgoKSopKCgpKikpKVRYXF9hY2NjZGZmZ2lnZmRhX11bW1xcXF1eYGBeXFpYVlVUUlFQTkxKSEVBOzg2NjU0NDQ0NDIxMTEwLy8vLy4uLy8vLi0tLSwqKSckIR8cGRcWFRQUFBUWFxkbHyIlKS82PUNISUhISEhISEpNUVJTVlhZWlteYWFgYGJlaGpvdXp7fISLkJWXlpCHd3Fxeoyhsrq7ubW0tLe+x9DR0dXQyMbHu7SqoJ6dm5qWjYaBenRwbW1tbWtqaWhlX1pWUlBQUFBPTUxMS0lJSERAPTs4NjUzMC4tLCwsLCwqKikoKCgoJycnJyYmJSMjIiIiIiMkJycnJygoJyYmJycnJydQU1ZaXV9hY2RlZWdnZ2VkZGNiYWFkZ2lpZ2RiYF5bWVdWVFJRTktIRkNCPzs4NTU0MzMzMzMyMTEwLy8vLy4tLS4uLS0uLSwrKSgnJSMgHRsYFhUUFBQVFRcZGx8iJisxOD9GTExLSktNT09PUlZXWFpdXV1gYmRmZWZnam5xd3t/hIaOlpyfoqGdlIN4c3qNpba9wLy2s7K0ucDJ0NXZ1tDNzcW+ure0sq6nm5KLhH13cnBwcW9sa2poZWBbV1NRUVBQTktJR0VERUVCQDw5NzUzMi8tLCwsLCsrKikoKCcoKCcnJycnJiUkIyIiIiIiIyUlJSUmJiYlJCUkJCQkTU9RVVlbX2BhZGVnZmZkZGVmZmZoa25ubGlmZGFgXVpYV1VTUU1KRkNAPz47ODY0MzIyMjIyMTAwMC8uLi4uLi0tLS0tLS0sKykoJyUjIR4bGRcVFBQUFBUXGRsfIycsMjlBR01OTU1OUFRVVVdaXFxdYGBhY2ZnaWlqa21wdXp/hIyPl5+kqaurp56NgHh8jaO0v8TBurWxsba8xMrQ1tfU0dDMyMjKxr60qZqSjIZ+eXV0dHNubGtoZmVhXFlWVVNRT0xKR0RCQUJBQD48OTc0MjEvLSwsLCwrKyooJycnJycnJycmJiYlJSQjIiIiIiIjIyQkJSUlJCMjIyIjI0pMTlFVWFxfYWRmZmRlZWRmaWtsb3JybWlmZWRjYV9cW1lWU05LSERAPj09Ozk2NDIyMTExMTAwLy4uLi4uLi4uLi0tLCwsKyopKCclIyEfHBoXFhQUFBQVFxkbICQpLjQ7QUdMT09QUVNWWVxeYGFgYGJjZGZoaGloaGlqbnN5gIiPk5+mq7K2trKrm4yBgY2hs8HIxb+6tLGxtb/DydDT1NPS09TW19LEtqqclZCIgHt4d3d1cGxsaWdlYV9dWlhVUk9LSUVCQD4+Pj49Ojg2NDIxLy0tLSwsKysqKSgnJycmJiYlJSUlJSUlJCMiISEhIiIiIyQkIyMiIiIhISFISkxOU1ZaX2FjZWVkZGVnaW1wc3Z1cWtmY2NjY2NhYF5bV1JLR0ZCPj08PDs5NjQyMTAwMDAwLy4uLi4uLi4uLi4tLCwrKysqKSgnJSMhHx0aGBYUFBQUFRcZGyAlKjA2PEJHTFBSUlJUVllfY2ZmZWRlZmVlZGNjZGRmaW1zeoGHjZOiqrO9wsK/uqqYioaPoLPDysnGwr22sbC4vcHGx8vOz9TX2NbSxbisoZqTi4N/fXt5dnJubWpoZWNiX1xZV1JOSkdDPz48PDs8Ojg2NTMyMS8uLS0tLCwrKikoKCcmJiYlJCQkJCQkJCMiIiEhICAhISIiIyIiIiEhISEhRkhKTVFUWV9iY2RkZWRlaG1yd3t5dW5oZWNiY2NkZGNgXVdRSUVDQT48Ozs6ODYzMjAvLy8vLy8uLi4uLi4uLi4uLSwrKysqKSgnJyUjISAdGxgWFRQUFBUXGRwhJiwyNzxBR01RVVRTVFdZX2Rpa2ppZ2ZjYWBfX2FjZmpvdHuAhYyUo6u2wcnNzsu7qJSKj56ywsvNzsvGv7e0tba3vL7DyMrR1NTTz8W5sKihmI+JhoSBendzb25samdlZGJfW1dSTklGQT48Ozo5OTg3NjUzMjEvLy4uLi0sLCsqKSgnJyYmJSUkJCQjIyMiIiIhICAfICEgISEhIiEhISEhIUNESExRVFheZGVlZmZmZmpwdn1+eHNsZ2ViYWNkZWZlYV1WT0dDQkA9Ozo6OTc2NDIwLi4uLi4uLi4uLi4uLy8vLi0sKysqKSgnJyYkIyIgHhwZFxUUFBQVFxkcISYsMTc8QUhOU1ZWVVVXWl9ka29wbWhjYV9dXF1fYmdpbHB3fYKKlKGpsbnBytLSxbSekI6ZrL/O0dDJxsa/t66srrS6vsDDyczNz8/GvLawp52UkIyFgXt4dHBubWtpZ2RjYVxXUk1IRUE9Ojk5ODc3NzUzMjIxLy8uLi4tLS0rKiopKCcmJiUlJCQjIyMiIiIhICAfHx8gICAgICEhISEiIiNBQ0ZKUFNYX2VnZ2doaWtudXt/fXZwamdlYmJkZWZnZWBbVU1FQkE/PTo5OTk4NjQxLy4uLS0tLS0uLi4uLy8vLy4tLCsqKSgoJycmJCMiIB4cGRcVFBQUFRcZHCEmLDE3PUNJUFRVVldYWVthZm10c25oYl9eW1pcXmJmZmltdHqAiZOfpKqzusTM0Mi5o5KLkqS3y87IwLy8u7GmpKass7q6vcXIyczRzsS/t6yim5ePhoB7eHRwbm5samZjYV9cV1JNR0RAPTo4ODc3NzY0MjExMC8vLi4tLSwsKysqKSgnJyYmJSUkIyMjIiIiIiEgHx8fHx8fICAhISEhIiMkQEJFSU9SWF9lZ2doa25xdXt+fXp0bmpoZmVlZWVlZWJeWlRNRUJBQD47OTk4ODc1MjAvLi0tLS0tLi4vLy8vLy8uLSwrKikoJycmJSQjISAfHBoYFRQUFBUXGR0iJiwxOD5GTFNWVlZXWVxfZGpxdnVwamRhXltaXF9jZ2ZobXJ4f4iSnqClrrfBys7Ju6aTh4mXqcLFv7izsrSvpqKip6+4u77JzM3N0tTOyL6zqKGdlIqDfHl1cW5tbGpmY19cWVZRTUdEQD46ODc3NzY1MzIxMDAvLy4tLSwrKyoqKSkoJycmJiYlJCMjIiIiIiIhICAfHh4eHx8gISEhIiIjJD9BREhPVFleYmZoa3B0eX2Af3t3cm5samhmZGNhYF9dWlhUT0lFQ0E+Ozo5ODg3NTMxLy4uLS0tLS4uLzAwMDAvLy0sKykoJycmJiUkIyEgHhwaGBUUFBQVFxkcISUrMTc/SFBXWllZWFpeZGtxdHZ3cm1nY2BeXmBjZ2pqa290eYCHj5yeoamzvsbMyb6sl4WAipqxvLy2r62vsKqnp6mvucHFyszR1NfZ1tHIvbSspp2SiYF9eHNwbWpoZGFdWFRRTktHREE/PDk4NzY1NDMyMTAvLy4uLSwrKikoKCgnJycnJyYlJSQjIiIiIiIiIiAgHx4eHh4fICAgISIjJCVAQ0ZKT1RXW2BlaW5zeH6AgH56dHBubWpoZmRhX11cWldVU1BLSEVBPjw6OTk4NjU0MjAvLi0tLS0tLi8wMDExMC4tLCopKCcmJiYlJCIhHx4cGhgWFRQUFRcZHCElKzE4QElRV1xdXV1eYWZtcXJ0dnNuamRjYmJkZ2psbW5xdn2Bh42ZnJ+nsrzDycvBsZuGfYGQpLC4trCusbGwra+xtLrDx8bGyc/V1dHPyb+4samimZCGgHhyb2xqZ2JfWlRQTEpJRkRBPzw7OTg2NTQyMTAvLy4uLiwrKSkoJycnJiYmJiYmJSUkIyMiIiMjIyIgIB8fHx4fHyAgICEiIyQlQkVIS1BUV1tfY2hudXp9fn57dnFramtoZ2VjYF1bWVdVUlBNSkdEQT48Ojo5NjQ0MzIwLy0tLS0tLi4vMDExMS8uLCsqKScmJiUlJSMiIB8eHBoYFhUUFBUXGRwhJisyOUFKT1VbXmBiY2VpbW5ucXRyb2xmZmVkZGVnaGpsbnR8gYaLlZmep7K8wsjLw7Sgin19h5ijr7SztLa0trW1ury/xMfEwsXJz87MzMe+trCmoJuTh310b2xqaGVhXFdRTUpHRkRCPz07OTg3NTQyMC8vLi4tLSwrKignJyYmJiUlJCQlJSUkJCMjIiIjIyMiISAfHx8fHyAhISEhIyQlJkNHSkxSVlldYWRobnJ0eHp5dXFsaGhpaGZjYF9bWldUUlBNSkdFQ0A+PTs7ODY0MzMyMC8uLi4uLi4vLzAxMTAuLSsqKSgnJiUlJSUjISAfHhwaGBYVFBQVFxkcIicsMzpBSE5UWV1hZWlrbm5tbG5xcW5qZWNiYWBhYmRkaGxxeX2DiZKXnqiyvMTKy8S2pY9/eoKTnamxtbe3tri+vsPHx8jHxMPGy8/NzMrDt66nnZmWjoF2bmlnZWNhXltVUExIRkRCQD48Ojg2NTQyMS8tLSwsLCwrKiknJiYlJSUkJCMjJCQkJCMjIyMjIyQkIiEgICAfHyAhISEiIiMkJSZFSUtOU1ZZXmNnbG5ub3J0dHBsaWZmaGdlYV9dWVhVU1BPTElFQ0JAPz49Ozg1NDMyMTAvLy8vLi4uLy8wMDAuLCsqKSgoJyYlJSUkIiEgHx0cGhgWFRQUFRcZHSInLTQ7QUdNU1heZGhtcXNycG5tbW1saWRiYWBfX2BiYmVrcXh8goaPlZ2nsbrCyMnEuamQfnmAkp6rs7WysrK0vMPM0tTQysLAxczOzMzJuaujnZWSkIp7cGhjYWBfXVxaVU9LR0RCQD89Ojc1MzMyMC8tLCsqKioqKSgnJyYlJCQjIyMiIiMjIyMjIyMjIyQkJCMiISAgICAgISIiIiMjJCUnRUpOUVVXWmBma21ubm5ubW5ta2hlZmZmZWJfXVhWVFJRT01JRUNCQUA/Pjs4NjQ0MzEwLy8vLy8vLy8vLy8uLSsqKSkoJyYlJSQkIyEgHx4dGxoYFhUUFRUXGR0jKC40OkFHS1JZYWdscXd5d3RxbmxramhlYmBfX19fYWNmbHN6f4KDipKbo623v8TFw7uoj355gJalsLS0srCvsbjBz93h2tDFw8fLysjHwq2gmZSNjIuFdmxlYF1cW1tcWFNOSkZDQT48Ojc1MzExMC8tLCopKSgoKCgnJyYlJCQjIiIiISEhISIiIiMjJCQkJCQjIiEhISAhISIiIiMjJCUmJ0ZMUVRYWV5jaGxqa2xsa2hoampmY2NjZWZjYF1YVlNSUlBNSkZDQ0JAPz47ODY1NDMxMDAvMDAvLy8uLi8vLSsqKSkpKCclJSQkIyMhIB8eHBsZGBYVFBUVFxkdIyguNDpARUlQWGBpcHV5e3t5dXBtamhmZWJfXl5fYGJna3B3f4KDg4eOl5+ptb7CxMS5pY59eoOWpa6wsK+urayzwNDi7OLVzMnKycbAvLWjmJCKhISDgHRrY15bWVlaWVRQTEhFQkA9Ojk3NDIwLy8tLCopKCcnJycmJiYlJCMiIiEhISAgICAhISIiIyMkJSQjIyIiIiIhISIiIyMjJCUmJylHTlNWXF5iZWlqZ2dpaWdlZGdoZWBgYWRmZWFeWldVVFNRTElGQ0JBQD8/PDk4NjU0MjExMDAwLy8uLi0uLiwqKCgoKCcmJSQjIiIiISAeHRwaGRcWFRQVFhcaHSMpLzQ6QERHTVVdZ3F4ent7fHp1bmlnZWRkYl9fYGFlbXN3fYOGhoeKj5adqLW8wcTBtaGNfXqCk6Ksra+urqypsb/O4fDr3dLNysS9trGompKJgXx6eXpzaWFdWlhYWVdSTktHREJAPDk3NjMxLy4tLCopJyYmJSUlJSQkJCMiISEhICAgHx8fICAhISIjJCQkIyMiIiIiIiIiIyMjJCQmJykqS1JXW2FjY2ZnZmVlaGlmYmNkZWJfXWBiY2RiX1xaWFZWUk5KR0VDQkFBQD48Ojg1NDMzMjExMC8vLy4tLi0rKSgoKCclJCQjIiEhISAfHh0bGhkXFhUVFRYYGh4lKzA0OkBER0xSWmVye318e3t9eXJtbGlpa2tpZmVobnd7fYCFiY6NjpKYoa23vcLFvrGgjX57gpamsbS2t7SurrXB0d/q8urd0cS7sqqnn5GIf3hycHBxb2dhXVtaWFdVUE1KRkVCPzs4NTQyMC4tKyopJyYlJCMjIiIiIiIhICAgHx8fHx8fHx8fICAhIiIjIyMiIiIiIyMjIyQkJCUlJigpK01UWl9lZGRmZmVmZ2dpZ2RkZGRgXl1eX2BhYWBfXlpZWFVRTUlHRkVEQ0JAPTo4NjU0NDMxMTAwMC8uLS0tKyooKCcmJCQjIiEhISEgHh0cGxoYFxYVFRUWGBseJSwxNTpARUlOVFxmcnyAf35+f356eHVyc3R0cm5ucnd/g4GDiI6TlJWZn6ewucDExLqrmYl9eoWcrr3Cw8C5sbG5yNni6vLw4M/BtaukoZyNgnlzbmxsbGpnYl5bWlhWU09MSkdFQj86NzQyMC8tLCopKCYlJCMiISEhISEgIB8fHx4eHh4eHh4fHx8gICEiIiMiIiMjIyMjIyQkJSUmJycoKitRV1xhZWRkZmdoaGlpaWhmZWRjYF1cXF1eX2BgYmJfXFpXVFFMS0pJSEZDQD07ODc3NjUzMjExMTIxLy4tLCsqKSgmJSMjIyIhICAgHx4dHBsZGBcVFRUVFhgbHyYsMTU6P0VLUVhfaHJ9g4SCgoSEhIOAfX+BgH57e32AiYyKio+UmJugpaqus7m/wcG2ppSEenqGoLXFzMrFvri4wtLg5erx79nJvLCnoJyXiH52cGxqaGdlZGFdW1lXVFBNSkhHRUE9ODUzMC8tKyopKCYlIyIiISAgICAfHx8eHh4eHh4eHh4eHh4fHx8gISEiIiIjIyMjIyQlJSYmJygoKSorVVpdYGNiYmRnaGZlZmhnZGJhX15cWltbXF1dX2NkYl9cWVdUUVBPTEpIRUE+PDo5OTg2NDMyMjMzMjAuLSwrKiknJSQiIiIhICAgIB8eHRsaGRgXFRUVFRcZHB8mLDE1Oj9FS1RbYmpzfYWJh4eJiYmJiYuOj46MioiIipGVk5SZnJ2eoqetsbS3u769tKSRgHh8iaGzxM3NysbCxM7a4uXq6+TMvbKqo5qUj4N7c21qZ2RiXlxbWVhWVFBNSkhHRkM/OjYzMS8tLCopKCclJCIhISAfHx8eHh4eHR0dHR0dHR0dHh4eHh4fHyAgISEiIiIjIyQkJSYnJygpKSkqKldZW15gX19iZmJeXV9iYWBfXl1dWVdXV1lZWlxhYmJhXlxaWVZUUk9MSUVDPz49PDw7ODUzMzMzMzMxLy0sKyooJiUkIiIhISAgIB8fHhwbGhgXFhUVFRUXGRwgJiwxNjo/RUtUXGRsc3uEi5CQj46Oj5GUmZmYl5OQkJCVmZueoqKioqOkqa+ztri6urGgjH14gJCnuMjV19TSz9La3+Xn49vUwbOpo5yUjYmBeXFrZmJfXVlWVFRUU1FOS0lIRkNAPTk0MjAuLSsqKCcmJCMhICAfHx4eHh0dHR0cHBwcHR0dHR0dHR4eHh4fICAhISIiIyQlJicoKCgpKSoqKipWVlhcXl1eYWNeWFdaXVtaXV1dW1ZUU1NWV1lbX2BiY2JgXl1YVFNSTkpGREJAPz8+PTo4NjU1NDQ0MjAuLCspJyYlJCIhISAgIB8fHx0cGxkYFxYVFRUWFxodICcsMTY7QEZMVF1lbXN4foiTlZWUlJWXm6GenJ2amJeXmp6ipqimpaWkpaissLO2t7WqlYN5eoWXscPV5ebi4d/h5ePk4NbOyLmroZqUjYeEf3hwaWRfW1lVUlBQUVBOS0lIR0RBPzs3MzEvLSwqKCcmJSMiISAfHx4eHR0dHRwcHBwcHBwcHBwdHR0dHR0eHh8fICEhIiMkJSYnKSkpKioqKysrVFRWWl5dXmBhXFVUV1pXVlldXVhTUVBRUlVXWl9iZGVmZWJfWVZWU1BNSUdFQ0JBQD89Ozo4NjU1NDIwLispKCcmJCQiISEgICAfHx4dHBsZGBcWFRUVFhgaHSEnLTE2O0FITldeZW1zd3yFkpiZmZmYm6Cjn56fnp2en6GkqKyvq6ekoqSoq6ywtbWun4p7d32Nor7R5Pb69vLt6eTf3NXNx8KvopmSjIiEgHx3b2hiXFhVUlBPTk5NS0lISEdDQD06NzMwLiwqKScnJSQjISAfHx4dHR0cHBwcHBwcHBwcHBwcHBwdHR0dHR4eHyAgISIjJCUmKCkqKiorKywsLFJSVFheXl9gX1tVU1VXVVRXXV1WUVBPT1BSVVhfZGZnaGhkYVtZWFVST01MSkdFREJBPz49Ozg3NjQyMC0qKScmJSQkIiEhICAfHx4eHRwaGRgWFhUVFRcYGh0hKCwxNjxCSVBYXWRrcnd8g5CZmZmZmZ2inpmXmJmbnaKmqq+zta+ppKGipKerrbGzpJOCeHeClq7M3e37//z48OLY08/NycG4ppuTi4WAe3h1cWtlXlhVUk9PTktKSUlISEdFQT47ODUxLiwqKScmJiQjIiEfHh4dHRwcHBwcGxsbGxsbGxwcHBwcHBwdHR0dHh8fICEiIyQlJigpKSoqKissLCxRUFJWXV9fX11aVlVVVVRUWF1cVlBPT09QUVRXXWNnaGpraWVgXl1bWFVUU09MSklHREE/Pj48OTYzMS8sKignJiUkIyIhISAgHx4eHRwbGhkXFhUVFRYXGRseIyktMTU7Q0pPVlxiaW91eoCLlJiam52hoJiTkI6PkpacpKu0u7qxqqamop6gpqmqqJiHend+jqa+1uHo7/Pz8ebUy8bFxsG4sKGXjoV9d3Jva2djYFtVUU9NTUpHRUVGRkVEQj88OjczLywqKSgmJiUjIiEfHh4dHRwcGxsbGxsbGxsbGxsbGxscHBwcHB0dHR4eHx8gISIjJSYnKSkqKisrLCwsUlFRVVxgYV9cWlhVVFNSU1ddXVdSUVBQUVJVWF5iZmlrbW5rZWNiYF1bWVhUUE5NSkZDQT8/PTk1MzAvLSspKCYlJCMiIiEhIB8eHRwbGhkYFxYVFRUWGBocICMqLTE1PERJTFRbYWdrcXZ7ho6SlpmboJ+Yko2Ki46SmJ+mrrq6sKqlqKOcnKKlo5yNgHh6hpqxxdjh5ejr6ufezMTBwcC8taydk4qCenRwa2diXl1ZVFFPTUxIRkRDRERDQkE+PDo2Mi4sKignJiUkIiEgHx4dHRwcGxsbGxsbGxsbGxsbGxsbGxscHBwcHR0dHh8fICEiIyQmJykpKiorLCwsLFNSUlVbYGJgXFpYVVJSUVJWW11aVFJSUlNVV1tgZGlsb3FzcmxqaGZjYV9dWVZTUExIRUNBQD05NjMxLy0sKiknJiUkIyIhISAfHh0cGxoZGBcWFRUWFxgbHSElKy4yNz1ESEtTWV9kaG1zeIKJjI+SlZudmpSNiYmMj5Oboam0tq+sqKqknJuen5ySgnp3gJKovM3d4+Pf3d7e2MjAvLm4tq+jlY2HgHl0b2pkXltZV1VRT05KR0RDQkJDQ0E/Pjs5NTIuKyooJyYkIyEgHx4eHRwcGxsbGxsbGxsbGxsbGxsbGxsbGxwcHBwdHR4fHyAhIiMkJScoKSoqKywsLC1TVFRVWl5iYl9bVlRSUVFTVlpcWlVTU1RVV1peYmZrb3J1eHl0cGxpZmRiX1xZVVFNS0lGREI/Ozc0Mi8tLCsqKScmJSQjIiEgHx4dHBsaGRgXFhUVFhcZHB8iJiwwNDg+Q0dLUlhdYWVrcXZ+g4WFh4uSlpqYko2LjI2QmJ6msLKsq6ytpp+cm5mTiXp2eYiguMrX4eHb1M/P1NC+trKwrqujmI2IhH53c29rYlxYVlRTUE5MSUZDQkFCQUFAPj06NzQxLSspKCYlIyEgHx4eHRwcGxsbGxsbGxsbGxsbGxsbGxsbGxsbHBwcHB0eHh8gISIjJCUnKCkpKissLCwtUlNUVVlcYGNhW1dUUlJTVVdaXFpVU1NUVlhcYWVoam5ydXh6eHNvamdlY2FdWlZST01LSUdFQT06NzQxLiwrKikoJiYlIyIhIB8fHRwbGhkYFxYVFRYXGRwgJCgtMTU5PkFESVFXWl5iZ2xzeX19fX6BhouSlpaSj46Nj5Wcpq+wq6ipramim5eTioB2dX2Qq8XV3d7Z0svFw8W/rqmmo6Gdl5CIhH53cWxpZmBbVlJQT01MSklGREJBQUA/Pjw6NzQxLywrKSclIyIhHx4eHR0cHBsbGxsbGxsbGhsbGxsbGxsbGxsbGxscHBwdHR4fICEiIyQlJygpKSorKywsLFBQUVJXWl9jY15ZVlNTVFZaXF1bV1ZVVldZXmRpamxucXN1d3h1cm1qaGZkX1xYVFBPTkxIRkNAPTk1MzAuLCopJycmJSQjISAfHh0cGxoZGBcWFRUWFxkcICMnLTE1OT1AQ0dQVVdaXmJobXN3eHh5enx/hYyUl5SRjo6Tnaiwr6unpq2uppyVjYF4cniFmrPI1NfV0MrCvbm4saOemZaUkY6JhH94cWtmY2FeWFNQTk1MS0pJR0VEQkE/PTw6NzQyLy0rKigmJCMhIB8eHR0cHBsbGxsbGxoaGhoaGhoaGhsbGxsbGxsbHBwcHR0eHx8gISMkJicoKSoqKyssLC1MTU5PVFheY2RhW1dWVVZZXmBhX1xZWFhZW2Fna25vcHJzdHZ4d3VwbWpnZ2JfXFdTUVBNSkhFQj86NzQxLiwqKCcmJiUkIyIhHx4dHBsaGRcXFhUVFhcZHB8jJy0xNDg8QEJGTlRVWFtfZGhtcHFyc3V1d3yDjpaUkY+OlaCpsLGtqqersKmelIl7cnF8j6KzwsjHycXBt7Gvq6ablI+NiYaFgn55c21nYl9dW1dTUE9NTEtKSkhHRkRCPzw5NzQyMC4tKignJSMhICAeHh0cHBsbGxsbGxoaGhoaGhoaGhoaGhsbGxsbGxscHB0dHh8fICEjJCUmKCgpKisrLCwtTExMTFJXXWNkYl1bWFhbXmNmZmNgXlxbXV9kaGxwcXJ1d3Z4eXh3dHFtamlmY19bV1RSTktJRkM/PDg1MS4sKignJSUkJCQjISAfHRwaGhkXFxYVFRYXGRsfIiYsLzM3PD9CRk1TVlhbXmBjaGxsa2tsbnF2fIWMkZKQkpmfprCyr66qq62pn5KFd3Byf5Okr7q/vb65tq2no52YkYyJhoF+fXx4dG9sZmFdWlhXU1FPTk1MTExLSUhFQ0A8ODUyMC8uLCknJiQiISAfHh0dHBwbGxsbGxoaGhoaGhoaGhoaGhobGxsbGxsbHBwdHR4fHyAhIiQlJicoKSorKywsLExLSktPVFpgYmJgX15eYWVpamljYWNjYWJlaWtvdHZ2eX59fXx6enl3dHBtaWdjYFxYVFBMSUVCQD05NTEvLCooJyUlIyMjIiIgHx0bGhkZGBcWFhUWFxkbHiIlKi0xNTk9QERLUFVXWFdYW2NoZmJfX2FlbHJ5gImOkZOSlZyjqautrqqnoZeKfG9rc4KToqqxt7axq6ehm5SNiISCgoB7d3VzcG1pZmNfW1dTU1NSUE9OTk1NTEtJRkNAOzc0MS8uLSooJyUjIiAgHx4dHBwbGxsbGxoaGhoaGhoaGhoaGhoaGhsbGxsbGxwcHR0eHh8gISIjJSYnKCkqKywsLS1MTEtLTlNZXWBhYGBhY2drbm5rZmNmaWdmam1vdHh6en6Dg4OBfn5/fnl1cWxqZmJeW1dTTUlFQkA+OjYyLywqKCYlJSQjIyIhHx4dGxoZGRgXFhYVFhcYGx0hJCksLzM3Oz5CSU5SVFRUVVhfZWNeW1pcYGZsc3qCh4qNjpGWm6Opq62ppJqPgnRsanSEk6CorbCtpqCcl5KNh4J+fHt8enZyb2tpZ2NgXFlVUlJRUE5NTU1MS0pKSEVCPjo3NDEvLiwqKCclIyEgHx8dHBwbGxsbGxsaGhoaGhoaGhoaGhoaGhobGxsbGxscHB0dHh8fICEiIyQlJygpKissLC0tS0xMTE9UWVtfYWBhYmdscXR0cWxpa29ubnF0dXp9fn+DiIqKiIaFhoR/endybmtmYl5aVU9KRUE+Ozk1MS4rKScmJSUkIyIhIR8dHBsaGhkYFxYWFhYXGBodHyMoKy4yNzo9QUhMUFFSUlJUWmBhXlpaXF9jaW92fH+Dh4uOkJaepKisqaGWiXtvaWl2hJCcpammn5iUkIyJhYJ+fHp4eHh1cm5pZmViXltYVVNSUU5MS0tLSUhIR0VDPzw5NjQyMC4sKignJSMiIB8fHRwcGxsbGxsaGhoaGhoaGhoaGhoaGhoaGxsbGxsbHBwdHR4eHyAhISMkJScoKSorLCwtLUhLTUxPU1dbYGFgYWRpcHd8fHl1cnJ2d3l+f3+Cg4KDh42RkZGPjYuIhIB9eXVwbGZgWlRMR0M+Ozg2MzAtKyknJiUkIyIiISAfHR0cGxoZGRgXFhYWFhcZHB8iJyouMjY5PEBHS05QUVBPUFZbXl9dXV5gZGludXh5e4GGiIyTmp+mq6iglYZ4bGdpd4OOmJ+emZCJh4WDgH58e3p6eXZ0c3FuaWZkYV5bV1VUU1FOTEtKSUZFRENCQD06ODY1MjAvLSsoJyUjIiEfHh0cHBsbGxsbGhoaGhoaGhoaGhoaGhoaGhsbGxsbGxwcHR0eHh8gICEiIyUmJykpKywtLS1HSUtMTlFUWV5gYGFlanF5gIKAfXt8foCEiYuKioqHh4qQl5mXlJKPjIqHhH96dG1mX1dQSURAPDg1MjAuLCooJyUkIyMiISAfHh4dHBwbGhkYFxYWFhYXGRseISYqLjE1Nzs/RUlLTU9PT1BTVllcXl9gYmRobnNzcnV6f4KIkJibn6OknZKDdGllaXeCi5SUkYyCfHt7e3p3d3h5eHd0cW9ubWlmZGBdW1hWVVRRUE1JRkVDQkFAPz07OTc2NDIwLy0rKCYlJCIhHx4dHBwbGxsbGxoaGhoaGhoaGhoaGhoaGhobGxsbGxscHBwdHR4fHyAhIiMkJicoKSosLS4uSElJSkxOUVVbYGFhZGpxeH6Af36AhIWGiY6RkZCRjo2PlJugnpqXlZKRj4uAeHFpYlpTS0RAPDg1Mi8tKyspJyYkIyIhISAfHh4dHRwcGxoZGBcXFhYWFxgaHSAlKS0vMjU4PUNGR0pMTU5PUFJVWFpbXmBjZmtubm1vc3h8gYmQk5WXmZaNgHJnY2l2gIaLiYWAd3FwcnR0cnJzcm9tbWtqamhkY2FfXFpYV1ZUUE9LR0NCQT8+PTs6OTc3NTMxLy4sKScmJSQiIB8eHRwcGxsbGxsaGhoaGhoaGhoaGhoaGhoaGxsbGxsbGxwcHR0eHx8gICIjJCUmKCkqLC0tLklJSUpKTE9UWmBiYmVqcHd7e3t9g4iMjI+Vl5aXmJaVl5qfpqeinZqamJWNfnRsZV5XT0hBPTg0Mi8tKyopKSclJCMiICAfHh0dHR0cHBsaGRkYFxYWFhcYGhwfJCgrLjE0NztAQkRGSEpNTlBRU1ZXWVtdYGNnaWlpam1zdnuAhYiKjI2MhHhtZWNpd31/gYF9dW5oZ2ptb25ubmpmZWVkZWVjYF9eXVtYWFhWUU1LSUVCPz08Ozo5ODc3NjQyMC8tKyknJiUkIiAfHh0cHBsbGxsbGhoaGhoaGhoaGhoaGhoaGhsbGxsbGxscHB0dHh8fICAiIyMkJigpKiwtLi5ISUpKSktOU1hdYWJmam90eXp7foOKkJSZnqCfoKGenqChpayuqKOfm5iUjHxxZ19aU0xGPjo1Mi8tKyopKCgnJSQjISAfHh0dHB0dHRwbGxoZGBcWFhYWGBkbHiMnKSwvMjY6PT9BQ0VITE1PUVJUVVZZW1xfY2VkZGdqbnF0eXx+gIGCgHtwZmBgZnN4eXh3c2xmYmFjZ2ppaWlkX11eXl9gX11cW1tZV1dXVFBLSUdDQD47Ojk3NjY2NjUzMS8uLSspJyYlJCIgHx4dHBwbGxsbGxoaGhoaGhoaGhoaGhoaGhobGxsbGxsbHBwdHR4fHyAgIiIjJCYnKSosLS4vRkhKTE1OUFRaYGNkZ2pvdHl9gISJj5eepq2xsrCtqquur7K1s62noZqUj4h3bGJbVE5IQjo1Mi8tKyopKCcnJiUkIiEfHh0dHBwcHBwcHBsaGRkYFxYWFhcYGh0hJScqLTAzNzo7PUBDRklLTlBRUVJSVVhaXWBhYGFkaGxvcXN0dnd3dnNvZ15YWV9rcXNyb2pkYF1cXWBjZWZkXltZWVtbW1tbW1pZWFZWVFFPTElFQT47OTg3NTU1NTU0MzEvLSwrKignJSQiIB8eHRwcGxsbGxsbGhoaGhoaGhoaGhoaGhoaGxsbGxsbGxwcHR0eHx8gISEiIyQmJykqLC0uL0ZHSUtOUFJXXGFkZWdrcHZ7gYaKj5OZoamxt7y8uLW2uLq7ubKqo5yUjYeBc2lgV09KRD43MjAtKyopKSgnJiYlJCIhHh0dHBwcHBwcHBwbGxoZGBcWFhYXGBocICMmKCsuMTQ3OTs+QERHSEhKTlBRUVNXWltcXmBhZGhsbm5vcXN0cm9tZ19YU1NaZW1vbWtmYF1ZWFhbXmNlYVtYV1hYWFlaWllYV1ZVVFJOTUtHQ0A9Ojg3NTQ0NTQzMzIxLy0sKyooJyUkIiAfHh0cHBsbGxsbGxsaGhoaGhoaGhoaGhoaGxsbGxsbGxscHB0dHh8fICEhIiMkJicpKiwtLi9GR0hKT1JVWV5kZ2ZobHJ4fIKJjpSXm6GrtLrBxsbDwb+9urSspJyUjYiDfHBnXVRNRkA7NDEuLCsqKSgnJyYmJSQiIR4dHBwbHBwcGxscHBwbGhkXFxYWFhcZGx8iJScpLC8yNDc5PD9ERkVERkpOT1FTVllaW11fY2VpbG1tbnByc29raGJaU09PVWBnamhmY15cWFZWWFxhZGBaVlVVV1dXWFdWVVVUU1JPTEtJRkM/PDo4NjQ0NDQzMzMyMS8uLCsqKCclJCIhHx4dHRwcGxsbGxsbGhoaGhoaGhoaGhoaGxsbGxsbGxscHBwdHR4fICAhIiMkJSYnKSssLS8vR0dJS09TV1xhaGtrbHB1en6CiZCZnaGmsLe7wsnLy8nEvLOtpZ2VjoqGgXhsYlpSS0M9OTMwLiwqKSknJiYmJSUkIiAeHBwcGxwcGxwcHB0cGxoZGBcWFhYXGBodICIlJyotMDI1Nzs+Q0RDQ0ZJS01PUlRVV1tcXmJlaG1vb3BxcnJvaGNeWFFMTVJcYmRkYmFeXVlWVlhbXmBdV1VUU1VVVVZWVlVTUVBQTkpIRkVEQT06NzY0NDQ0MzMyMjAvLi0rKicmJSQiISAfHh0cHBwbGxsbGxsaGhoaGhoaGhoaGxsbGxsbGxsbHBwcHR0eHyAhISIjJCUmKCorLS4vMElKS0xQVVleY2hucHF0eXyAhYqRnaSorba9wcfNzs7MxLiupp+Wj4qHgnx0Z11WT0hBPDg0MS4sKigoJyYlJSUlJCIgHhwcHBsbGxscHB0dHRwbGhkYFxYWFxgZHB4hIyYoKy4xNDY6PUFCQkNFR0lLTVBSVVZZW1teYmVrcHJzc3JybmZgW1ZPS0xQWFtdXl9fXl1bWFhYWFpdW1RTVFRVVFRVVlVUUU9OTUxHRENEQ0E+Ozc2NDQ1NTQ0MzIxMC4tLConJiUkIiEgHx4dHRwcGxsbGxsbGxsaGhoaGhobGxsbGxsbGxsbHBwcHR0eHh8gISIjJCUmKCkrLC0vMDFMTU5QU1dcYWVqb3Fydnl8gYiNk5+orLG5xMvQ1NXSyb2zqqKZkoyIg313b2JZUktFPzs4NDEuLCooJiUkIyMjIyMhIB4dHBwbGxscHB0dHR0dHBsZGBcWFhYXGBsdHyIkJiksLzI2Oj0/QEFCQ0RGSUxOUFVXWFpaW15hZ2xxdHNwb21lX1pUTkpJTFJWV1lcXl1bW1pZWFZYWllUUlJUVVRTU1NTUU5MS0pJREFBQUFBPjs4NjU1NjY1NTQzMjAvLSwqJyYlJCIhIB8eHh0cHBwbGxsbGxsbGxsbGxsbGxsbGxsbGxsbGxwcHB0dHh8fISIjJCUnKCkrLC4vMDExTk9RVFhcYGVpbnJyc3d6fYOLkJWjrK+yusXR1tjZ0sW4r6eelY+LhH13cmpeVU5HQj06NjIvLCooJiQiISEhISEhIB8eHRwbGxscHB0dHh4eHR0bGhgXFxYWFxgaHB4gIiUnKi0xNTk8PT4/Pj9BQ0dKTU9UVldYWVpbXGFmbHNybWxpY19aVE5JR0lQUlRWWVxbWFhYWVZUVVdWU1JSU1VTUlFQUE9MSUhHRkNAP0BAPz07ODc3Nzc3NzY2NDMxLy0sKigmJSMiISAfHh0dHBwcGxsbGxsbGxsbGxsbGxsbGxsbGxsbGxwcHB0dHh4fICEiIyUmKCkrLC4vMDAxMVFSVVddYWVpbnR1dHV5fYKIkJabp6+ytL3L2N3a1c/Fua+kmpGMh394cmxmXFRMRUA7ODUvLCooJiQiISAfHyAgISAeHR0dHBscHB0dHR4eHh4dHBoZGBcXFhYXGRsdHiEjJigsMDQ4Ojs8Ozs9PkFFSUxPUlNUVlhZWVlcYWdub2xqZWBeWlROSUVHTlFTVVhaWFVTU1VUU1NUVFNTU1VVUlBOTk1LSUdGRkVCQD8+Pz49PDk4ODk4ODg4NzU0Mi8tKyonJSQjIiAfHx4dHR0cHBwbGxsbGxsbGxsbGxsbGxsbGxsbGxwcHB0dHh4fHyAhIyQmJykrLC4wMTExMjJUVFVZYWZpbnR5eXl6fYKIkJigpq+2ur7J097j18/KxbuwpZqOhn95dG5mYFdRSkQ/OzYyLionJiQjISAfHh8fHyAfHh0dHR0cHBwdHR4eHx8eHh0bGhkYFxYWFxgZGx0fIiQmKi4yNTc4OTk5Oz0/REdLTlFRU1ZXWFhYWl5jaWxsamRfXVhSTEdERUxQU1VVVVJQTk5OT1FRUVJUVFRUVFFNTEtJSEZFRUVEQkA+Pj4/PT08Ozw8Ozk5ODg3NTIvLSspJiQjIiEgHx8eHR0dHRwcHBsbGxsbGxsbGxsbGxsbGxscHBwcHB0dHh4fHyAhIyQlJykrLS4wMTIzMzMzVVVYXWZsbnJ3fYCAgYOIjpafqK+3vMPK093l49XNyMW9sKOXi4N8dnFrZF1VUEtFPzo1MSwqJyUjIiAfHh4eHh4fHh0dHR0dHR0dHh4eHx8fHx8eHBsaGBcXFhYXGRocHiAiJSktMTQ0NTc4OTs8P0NGSk5RUVNWVldXWlteYmZrbGtmYF1YUUtGQ0VKTlJTUlFPTkxMS0tNTU5QUlJSUlFPTUtKSEdGRUREQ0JBQEA/Pz4+Pz4/Pjw7Ojk4NzUyLy0qKSYkIyEhIB8fHh4dHR0cHBwcGxsbGxsbGxsbGxsbGxscHBwcHR0dHh4fICAhIiMlJigqLC4wMTIzNDQ0NFdYXGFrcXR2eX+FiouOk5mgqbG4wMXK0t3o6eHVzcjFtqaZkIV/enRvaGFaUk5JRUA5NDAsKSclIyEgHh0dHR0dHh0dHBwdHR4eHh4fHyAgICAgHx0cGhkYFxcWFxgZGx0fISQoLDAyMjM0NTg6PD9BREpMUFJUVldXWFtbXWBjZ2trZV9bV1FLRUJER0xOTk1NTUxLSklISEpMTk5OT09OTUxKSEZGRURDQkJCQUFBQEA/P0BAQD89PDs6ODYzMS8sKiglJCIhICAfHx4eHR0dHRwcHBwbGxsbGxsbGxsbGxscHBwdHR0dHh4fICAhIiMkJicpKy0vMTIzNDU1NTVaXGBmcHV4en+FjJOYnKKor7a9xMvR197o7eje1M/LwrCfk4qCfXlzbGVeV1BLR0M+ODMvKyknJSMhIB4dHR0dHR0dHRwcHR0eHh4eHyAgISEhISAeHRsaGRgXFxcXGBocHiAjJyotLy8wMTI2OTs+QENITE9SVFdXWFpbWlteYWRoaGReWlVQSkRBQkZJSUlJSkpJSEhGREVGSUtLTExLSkpJSEZEQ0NCQUFBQkFAQUFAQD9AQEA/PTw8Ojc0MjAuLCooJSQiISEgHx8eHh0dHR0cHBwcHBwcGxsbGxsbGxwcHBwdHR0eHh4fICEiIyMkJScoKiwuLzEzNDQ1NjY2XV9lbHV3en2CiJCYoqqyusHHzdLa4Obt8Ozm29HNyb+voJSLhH96cmpiW1VOSURAPDcyLyspJyUjISAfHR0dHR0dHRwcHBwdHR4eHyAgISEiIiEhHx4dGxoYFxcXFxgZGx0fIiYoKistLi8xNDc5PD5CR0pOUFNVVlhaXFtaW15hY2NhXFhTTklDQEBDRkVFRUZIR0ZFQ0JCQ0ZJSUlISEhGRUNBQD8/Pj4/QD8/Pz9AQEBAQEA/Pjw7Ojk3NDEvLCooJyUkIyIhICAfHx4eHR0dHRwcHBwcHBwcGxwcHBwcHB0dHR0eHh8fICEiIyQlJicoKistLzAyNDU1Njc3N2BjaG92eHt/g4aMlKGrtr/IzdPZ5u/09u/p49vPyMK6rqKXj4eBeXFpYVpVTUdCPjo2Mi4rKSYkIyIhHx4eHR0dHR0dHBwcHR0eHx8gICEhIiIiISAfHhwbGRgXFxcXGBocHiAjJicpKiwuLzI1Nzk8P0NGSk1QUlNVV1lbW1tcXV9eXFZSTkpGQT4+QENDQkJERURDQ0JBQUJER0hHRkVFQ0E/PTs7Ozs7PT49PDw9P0BBQD8+PTw6OTg3NjQxLispKCclJCMiISAgHx8eHh4dHR0dHBwcHBwcHBwcHBwcHB0dHR4eHx8gICEiIyUmJygpKistLjAyNDU2Njc4ODhiZGltc3d7f4OGiY6bpq+1vMLI0eLw9e/n4drWzsW9s6ielY2EfHRtZl9YU0tFQT05NTEtKigmJCMiISAfHh4eHh4eHRwcHR0eHh8fICEhIiMjIiIhIB4dHBoZGBcXFxgZGxweISMlJigqLC4xMzU3OTw/QURHSktNTk9RVVlaW1tbWVZPS0hGQz88Oz5AQEBBQkJCQUJCQkFBQkRGRUREQ0E+PDk4ODg5OTs9PDs6Oz0/QD89PDs5NzY1NDQyMC0rKScmJSQjIiEhICAfHx4eHh0dHR0dHBwcHBwcHBwcHR0dHR4eHyAgISEiIyUnKCorKywsLjAyNDY2Nzg4Ojo5YWNmanB2e4CEhoiMl6Gnq7G4vsjb6+zh2tPNy8jBt62hlo6HfXZvaGJbVVBIQz88ODQwLSooJiUkIiEgHx4fHx4eHh4dHR0eHh8fICAhISIjIyMiISAfHh0bGhgXFxcXGBkbHB4hIiQmKCosLzEzNTc5Ozw+QEJFRkZHSU1SVllaWFVQSUZDQT89Ojo8Pj4+Pj4/QEBBQUBAQEBBQEBBQUE+Ozk3NjU2Nzg6Ozs6OTo8Pj09PDo4NjQzMjIxMTAtKyknJiUkIyIhISAgHx8eHh4eHh0dHR0dHRwcHBwdHR0dHh4fHyAhISIiIyQmKCorLC0tLjAyNDY4ODg5Ozw8OmBiZWhvdn2EiImKjpadoaSpr7jF2ebg1M3FwMC9ua2jmpGIgHVwamRfWlNNRkE9OjYyLywqKCYlJCMiIB8fHx8fHx8fHx4eHx8fICAhIiMjJCQkIyMiIR8eHBsZGBcXFxcYGRocHiAiIyUnKSwuMDI0NTY3ODk7Pj8/QEFGSlFWV1VQS0VCPz08Ozk4OTo8PDs8PDw9Pj8/Pz49PTw8PDw8Ozg2NDQ0NTY4OTk5OTk6Ozs6Ozg1MzIxMC8vMDAvLispJyYlJCMiIiEhICAfHx4eHh4eHh0dHR0dHR0dHR0dHh4fHyAhIiMjJCUmKCosLS4vMDEzNjg5Ojo7PD4+PTxhY2ZpcXiAiI2MjZGUmZ6kqK63wtbg2s7Gvru7uLWnm5ONhn1zbmljXldRSkM/PTk2Mi8tKignJSUkIyIhICAgICAfIB8fHx8fHyAhIiMjIyQlJSQkIyIhHx0cGhgYFxcXFxgZGxweICEjJScrLS8xMjIzNDU2Nzk6Oz0/QkdOU1RSTUhDQD07Ojo5Nzc4OTk5Ojo6Ozw9PT08PDs6OTk6Ojk3NDMyMzQ2ODk4ODk6Ojo5ODg1MjAwLy0tLS8vLy0rKSgnJSQjIyIiISEgIB8fHx8fHh4eHR0dHR0dHR0dHR4eHyAhIiMkJCUmJyosLi8wMjM0Njk6Ozs8Pj9APz4+YWVpbXR8hY6Qjo6Sk5ifpquyu8bV2tPKwbm2trWwpJmQjIV7c25pY1xWUEtEPzw6NzMwLispJyYlJCQjIiEhISAgICAgICAgICAhISMjJCQlJSUlJCQjIiAeHRsZGBgXFxcYGBobHB4gISMlKSwuMDAxMTEyMzQ2Nzg5PEFFSk9QTkpGQT48Ojk4Nzc3Nzc4ODg4ODg5Ojo7Ozs6OTg3Nzg3NjQyMjIzNTc4ODg5OTk5NzY1MjAuLSwrKystLi4tKykoJyUkJCMiIiEhICAgICAgIB8fHh4eHR0dHR0dHh4eHyAgISMkJSYnKCksLjAxMjQ3ODk6PD0/QEFCQUFAQGNnbHJ5gImPj4yMj5San6att8LM19PKwbq0sa+uqqKZkYuFfHJsZ2BZVU9KREE9Ozg0MS4rKScmJSQjIiIiISEhICAhISEiIiIiIiIkJCUlJiYmJiYlJCMhIB4cGxkYFxcXFxgZGhsdHiAhIycpLC4uLi8vMDEyMzQ1Nzo+QkZJS0pIRD88Ojk3NjY2NjY2NjY3Nzc2Nzc3ODk6OTg2NTU1NTQzMjIyMjQ1Nzc4OTk4NzY0Mi8uLSsqKSkqLC0tLCspKCclJCMjIiIiISEhISAgICEgHx8eHh4eHh0dHh4eHyAgISIjJCYnKCorLjEyMzU3Ojs7PT5AQkRERERDQkJna3B1foWMjo2KiYyTmp6jq7fDztXMwrqzrqyqqKagmZKLhH1ybGVdV1NOSkRBPjw4NDEuKykoJiUkIyIiIiIiIiEhIiIjIyQkJCQkJSUmJicnJycnJiUkIiEfHhwaGRgXFxcXGBkaHB0eICIkJykrLCwtLS4vMDIzNDU4PD5BREZHRkM+Ozk3NjU0NTU1NDQ0NTU1NDQ0NTc4OTg3NjU0NDQzMjExMjMzNDU3ODg4NzY0MzAuLSspKCgoKCssLCwrKignJSQjIyIiIiIhISEhISEhISAgHx8eHh4eHh4eHyAhISIjJCUoKSosLTE0Njc5Ozw8PUBBQ0VHR0hHRkZGamxwdoGHjY6LioqKkZmeoaizv8jMxLu0rqmmpqSinpmTi4J5cGpjXFdSTUpFQT46NzMwLSspKCclJCIiIiIiIiIiIiIjIyQlJSYmJycnJygoKCgoJyclJCMiIR8dGxoZGBcXFxcYGRobHR8gIiQmKCkqKyssLi8vMTM0NTg7PUBDREJAPDk3NjQzMzMzMzMyMTEyMjIyMzQ2Nzg3NjU0MzMyMjExMTIyMjM0Njc4ODc1MzEvLSwqKCcnJygqKywrKyopJyUkIyMiIiIiIiIiIiIiIiIhICAfHx8fHx8fHyAgISIjJCUnKSstLjA0Nzk6Oz0+PkBDRkhKS0tLS0pKSmxucXeEio6PjYyMjJGaoKOos77Dw7uzr6unpKGenJqYlI2Bd2xnYltVUU1KREA9OTYzMC4sKigmJSQjIiMjIiIiIiIjJCQlJSYnJygoKCgoKSkpKSgoJyYlIyIgHhwbGhkYFxcXGBgZGhwdHyEjJSYnKCkqKywtLi8xMzQ3OTs+QEA+Ozg2NDIwMC8wMDAwLy4uLy8vMDIzNTY3NjQzMjIyMTAwLy8wMTEyMzU3ODg3NTIvLiwqKSgnJicoKSorKywrKScmJCQjIiIjIyMjIyMjIyIiISEgICAfHx8gICAhISIjJCUnKSstLzEzNjk6Oz0/QUJER0pMTU1OT09PT09ucXR5h46Oj5CPj4+TnKKnrri+v722sKyopqSfmZaWlpSNgndsZmFaVFFNSUM/Ozg1MjAuLCooJiUlJCMjIyMiIiIiIyQkJSUmJicnJycoKSkpKSkpKSgnJiQjIR8eHBsaGRgXFxcYGBkaHB0gISMkJSYoKCkrLC0vMDI0Njg5Ozw8Ojc1NDEuLSwsLC0tLCwsLCsrLC0uMDIzNTUzMjExMDAvLi0tLi8wMjM0Nzg4NzQyLy0rKSgnJicnJygpKisrKyooJiUkIyIiIyMkJCQkJCMiIiEhISAgHyAgICAhISIjJCUnKSstLzI0NTc6Ozw+QENFR0lLTU9PUFJRUVFQb3N5fomQkI+SlJWVmJ6hqra+v7y7trGoop+en5mXl5eTi4J5bGVgWVNPS0ZAPTo3NTMxLisqKCcmJCMjIyMjIiIhIiMjJCQlJSUmJiYnKCkpKioqKikoJyYlJCMhHx4cGxoZGBcXFxcYGRobHR8gISMkJicoKSssLi8xMjQ2Nzg4ODYzMjAuKykoKCgpKCgoKSgoKCgpKistLzEyMTEwMC8vLS0rKywtLzEyNDc5ODYzMC4sKSgnJyYmJiYnKCgpKisqKCYlJSQjIyMkJSUlJSQjIiEhISEgICAgICAhISIjJCUmKi0uMDI0NTY4Oj0+P0JGSUpMTU9RU1VVU1JSUXB0e4GJjpCQk5eZmpygoqi1v725u7exqKKdnJ+dnJyblIuDeWtkX1hTTklEPzw6OTY0MS8sKikoJiUkJCMjIyIiIiIjIyQkJCUlJSUmJygpKisrKyoqKSgnJiUkIiAfHRwbGhkYGBcXGBgZGhsdHiAhIyQlJykqLC4vMDEyNDU1NTUzMS8tKyknJiUlJSYmJicmJicnKCkqLC0uMDEwMDAvLiwrKiorLS4wMjQ3OTg1MjAuLCkoJycmJiYmJicoKCkqKiknJiUlJCMkJSYmJiYlIyIhISEhISEgICAgISIjJCUmKCwvMTIzNTY3OTs9P0FESU1PT1BSU1ZYWFVUVFRzdn2Dio6PkJOWmZufoqOosru7ur24sauloaChoJ+fnZaMhXxuZmBZUkxIREA+PDo3NDIvLSsqKScmJSQkIyMjIyIiIyMkJCQkJSUlJicoKSorKysrKikoJycmJSMhIB4dHBsaGRgYFxcYGBkaHB0fICEjJCYoKiwuLy8vMDIyMjMzMjAtKignJSQjIyMjJCQlJSUlJicoKSssLS4wMDAvLiwsKyoqKywtLzAzNjg2NDIwLiwqKCcnJiYmJiYmJygoKSkpJyYmJSQkJCUmJiYmJSMiIiEhISEhISEhISIjJCUmKCsuMTIzNTY3ODs9P0FDRktQU1NUVVZYW1xZV1ZWdXqAg4yPjo6Rl5qbnqKlqrC2tre6uLWwq6iop6SioqCZj4d/dGxjWlNNSUdEQT47ODUzMS8uLCspKCcmJCQkJCMjIyMkJCQkJCQlJSYnKCorKywsKyopKCcnJiUjIiEfHh0cGxoZGBgXFxgYGRscHR8gIiQmKCorLS4uLi4vMDAxMjEvKygnJSMiISEhIiIiIyMjJCYnKCkpKywuMDAwLi0sKysrKywsLS4wMzY3NjMxMC4sKiknJycmJiYmJicnKCgpKSgnJiYlJSUmJycnJSQjIiIhISIiIiIiIiIjJCUmKCotMTM0NTY3ODo8PkFERklNUVVXWVpaW15hXltZWHl9goSOjo6OkZicmpyiqKuvs7OytLW4t7Kura6rqailnpWMg3lyaF5WUU1KSEQ/PDk3NTQyMC8uLCkoJyUkJCQkJCQkJCQkJCQkJCUmJygqKisrLCsqKSgoJyYmJCIhIB8eHRwaGhkYGBcXGBkaGxwdHyAiJScpKysrLCwsLS4uLy8uLSsoJiQiISAgICAhISIiIiQlJicnKCkqLS4vLi0sLCsrKywsLS4vMTM1NTQzMS8uLCopKCcnJycnJicnJycoKCkoJyYmJSUmJygnJiUkIyIiIiIiIiIiIiIjJCUmKCksLzM0NTY3ODg6PUBDRUhMTlFUWFxfX19hZGNfXFp/goSHj5CQkZWanJudoqirrK+xsLCyt7u6trS0tLGvrqmgloyAeHBlXFZST0xGQj88Ojg3NTMyMC4rKiknJiUlJSUlJCQkJCQkJCQlJicoKSoqKysrKikpKCgnJyUjIiEgHx0cGxsaGRgYFxgYGRobHR4gISQmKCkpKSkqKisrLCwsKyoqJyUjIiEgHx8fICAhISIjJCQlJicoKistLi0tLCwsLCwtLS4vMDI0NTQzMjEvLi0rKikoKCcnJycnJycnJycoKCgnJiYmJygoJyUkJCMiIiIiIiMjIyMjJCUmJykrLjE0NTU3ODg5Oz1BRUdLTlBSVllfY2VlZ2djYV9dg4WJjJGTlJibnJqbnJ+kqKqrr7CvsLW6vsC+vb28urm2raSZiH94bWNdWFRPSEVDQD08Ozk2NDIwLi0rKSgnJiYlJSUlJSUlJCQkJSYmJygpKioqKiopKSgoJycmJCIhIB8eHRwbGxoZGBgXGBgZGhwdHyAjJScnJycnKCkpKSkqKSgoKCYkIiEgIB8fHx8gICEhIiMkJCUmJykqLC0tLSwsLS0tLi4vLzAxMzQzMjEwLy4tLCsqKSgoKCcoKCcnJycnKCgoKCcnJycnKCYlJCMjIiIjIyMjJCQkJCUmJygrLjEzNTU2Nzk5Ojw/QkdLTlFUVllcYGVpa2tpZGFgX4KHjI6TlJeanJybnJqcnaGmqautr7Cyt73CxsjJysjHw7muoo2CfHRrZF5aUk1KSERBQD87ODY0MS8uLCspKCcmJiYlJSUlJSUkJCUmJicnKCgpKSkpKSgoJycnJiUjIiEfHh0dHBsaGRgYGBgYGRobHB4fIiQlJSUmJicnJycnJyclJSUlIyIhIB8eHh4eHx8gISEjJCQlJScoKiwsLS0tLS0tLi4vLzAwMjMzMjExMC8uLi0sKyopKSgoKCgoKCgnKCkoKCgnJycnJycmJCMjIyIjIyMkJCQlJSYmJygqLTAzNTY2Nzg5Ojs+QkVKTU9TVlldYGRoa2traWRhYGCDh42SlZWWmZudnZ2cmJaWm6Clp6eqrrG1vMTN19jY19DDtKOOgnp0cGxnY1xWU1BNSkhEPzw4NjMwLi0rKiooJycnJiYmJSUkJCQlJSYmJycnJycoKSgnJycnKCclJCMhIB8eHR0cGxoZGBgYGBgZGhsdHiAiIiMjJCQkJCQkJCQkIyIjIiIiISAeHR0dHR4fHyAhIyQkJCUmJygqKywtLSwsLS0uLi8vMTIyMjIxMDAwLy8uLSwrKyopKSkpKSkpKSkpKCgnJyYmJycnJSQjIyMjIyMkJCUlJicoKCgpKy4xNDU2ODg5Ojs9QUZKTk9SVVlcYGVrb21ramdlY2FhhImOlJiWl5qdnZ6fnJeSkZOXnKCfoKSqr7a/yNHV2t3Wx7Wlj4N7dnNvamZhXFhUUU5KRkI+Ojc0MS4tLCsqKScnJycmJiUlJCQkJCUlJiYnJyYmJygoJycnJycnJSUjIiEgHx4dHRwbGRkYGBgYGRobHB0fICEhIiIiIyMjIyMjIiEhISEhISEfHh0dHR0eHh8gISIjIyMkJSYnKSorLCwsLCwtLS0uLzAxMTExMDAwMDAwLy4tLCsrKikpKioqKioqKSgoJycmJicnJyUkIyMjIyMkJCUlJicoKSkqKiwvMjQ1Njg5Ojs9P0NKTlBRU1dbXGBlbXJva2loZmViYYWLj5WenJqdn6Giop+Yk5KSk5SVl5ian6evuMDGy9HZ2Mq5qJSJgXt3cmxnYV1YVFFOS0dDPzs5NjMwLi0sKykoKCgnJiYlJSQkJCQlJSUmJiYmJiYnJycnJyYnJiYlIyMiISAfHh4cGxoZGBgYGBgZGhscHh8gISEhISEiIiIiIiEhICAgICAgHx4dHR0dHh4fHyAiIyMjIyQlJicpKywsLCwsLC0tLS4vMDExMC8vMDAwMDAvLiwsLCsqKioqKysrKikoKCcnJiYmJycmJSQkIyQkJSUlJiYnKSorKywuMTQ0NTY3Ojs9QEJGTVFSU1ZbXV1hZ250cWxpaWhnZGKJjpKWoKOioqSmpqShnJeUkpCOjY2PkZaepq+2vcTK0M/FuKydk4qDfHVuaGFcWFRRTUtJRUE+Ozg1MzEvLSsqKSgoKCYmJSQkJSQkJSUlJSUmJiUlJiYmJiYmJiYlJSQkIyIhIB8eHRsaGRkYGBgYGRobHB0eHyAgICAgISEhIiEhIB8fHh8eHh4eHR0dHR0eHx8gISIjIyMjJCUmKCosLCwsLCwsLCwtLi8wMDAvLy8vMDExMC4tLSwrKysrKysrKyoqKCgnJycmJiYmJiUkJCQkJCUlJicnKCkqLC0tLzI0NDU1Nzo9QENGSlBVVlZZXF9fY2lwd3VvbW1ramdjkJSWmqKmpqanqKajn5yZlpKOiYaGh4mMkpmirLe+xMjFvLKro52VjIF4b2hhXFhUUU5MSkdFQT46NzQyMC4sKikpKCgmJiUlJCQlJSUmJSUlJSUlJSUmJiYmJiUlJSUkJCMiIiAfHh0cGhoZGBgYGBgZGhscHR4fHx8fICAgISEgHx8fHh4eHR0eHh0dHR0dHh8fICEhIiMjIyQlJicpKissLCsrKisrLC0uMDAwLy8vLzAxMTAvLi0tLCwsKysrKysqKigoJycnJiYmJiYlJSUlJSUlJicoKCkqKiwtLjAyMzQ1Njg7PkFFSU5WWVlaW15iY2VsdHt7dnN0cW1nYpaZnJ+jpaWmp6WhnZuZk5COioaCf31+gYeMlqGstbu9u7OtqKKdlImAeXFpYV1ZVVFPTkxKR0M+OjYzMS8uLCsqKSgnJyYmJSUkJSYmJiYlJSUlJSUlJSYmJiUlJCQkJCMjIiEgHx4dHBsaGRgYGBgYGRoaGxwdHh4eHx8fICAgIB8eHh0dHR0dHR0dHR0dHR4eHyAgISEiIyMjJCUmJykrKysrKioqKissLS4vLy8vLzAxMTAvLy8uLi0tLCwsLCsrKiopKCgnJiUmJiYmJiUlJSUlJicoKCkqKissLS4wMzQ1Nzg6PT9DR0xSWVxdXV5hZWhpbXV9gH58e3ZvZ2OZnJ6foKCgoaGfnZqXlI6KiIWDfnh1dXd9hI6ZpK6ztbKrp6SdlYuBeXVwa2NfW1ZTUVFPTUhCPTk2MzEvLi0sKikoKCcnJiYmJiYmJiYmJSUkJCUlJSUlJiYlJSQkJCMjIiEhIB4eHRwbGhoZGBgYGBkZGhsbHB0dHh4eHx8fHx8eHR0dHR0cHBwcHB0dHR0dHh8fICEhIiMjIyQkJSYoKioqKiopKSkqKywtLi8vLy8wMDAvLy8vLy8uLi0tLSwsKysqKSkoJyYlJiYlJSYmJiYmJiYnKCkqKisrLS4wMjQ1Nzg7PT9CRUpPVFxhYmFiZWpsbXB3gISGhIF6cmtmmpudn56cnJybmpmVk5GKhoF/gHlycHBydn6Ikpqjqqyro56dlYyDfHVvamhiXlxYVVRUUk1HQj06NjQyMC8uLSsqKSgnKCcnJycnJycmJiUlJCQlJSUlJSUlJSUkJCMjIiIhIB8eHR0cGxsaGRkYGBgYGRkaGxscHB0dHR4eHx8eHR0dHR0cHBwcHBwcHBwdHR4eHyAhIiIjIyMjJCQlJygqKioqKSkpKSorLC0tLi4uLy8vLi4uLi8vLy8vLi4tLCsrKiooKCcmJiYmJSUlJiYmJiYnJygpKissLC4wMjQ2Nzk7PkFDRUlNUVVeZWdnaGltcXN1eoCEiYmFfXZvaJ2foKCgnZqamZiVko6KhYF8enp0bWxsbnF4gYiNlZ6hn5mVkoiAenZwaGFdWlhXVVNSUVBKRUA9Ojc1NDIxMC4sKyopKCkpKCgnJycnJyYmJSUlJSYlJSQkJCQkJCMjIiIhISAfHh4dHBwbGhoZGRgYGBgZGRoaGxscHBwcHR4eHRwcHBwcHBsbGxsbGxscHB0dHh8fICEhIiIiIiMkJCUnKCoqKikpKCgpKSoqKyssLC0tLi4uLi4uLy8vMDAvLSwsKyoqKSgnJycnJiYlJiYnJiYnJygoKSssLS4wMjQ2ODo8PkFFR0tPU1VZY2pvbmxtcnd3eXt9gIaJhoB7dW6en6KjoJyamJeXlJCMhoF/end3c2xqaWtvdXyBh4+YmpeRjIh9dnNwamFaVlJRUFBOTEpJREA9Ojg3NjQzMjAuLCsqKikpKSgoKCgnJycnJiUlJSUlJSUkJCQkJCQjIyIiISAfHx4eHRwcGxsaGRkZGBgYGBkZGhobGxsbHBwdHRwcGxsbGxsbGxsbGxsbGxwcHR0eHx8gICAhISIiIyQlJicpKSkpKSgoKCgpKSoqKisrLC0tLS0tLS4uLi8wLy4tLCsrKikoKCgoJycnJycmJiYnJygoKSorLC4vMjQ1Njg6PT9DR0tOU1hbXmduc3JxcnZ7e3p7fH+EhoWDgHpznp2gop+bmZmWlpSQi4WBfnl2dXFraGdobHJ4e3+Hj5CPioSAdnBua2RbVFBMS0pKSEZFRD47OTc1NDMyMjEvLSsrKiopKSkoKCgoJycnJycmJSUmJSUlJCQjIyMjIyMiISAfHh4eHh0dHBwbGxoZGRkYGBgYGRkaGhoaGhsbGxwbGxsaGhoaGhoaGhoaGhsbGxwdHR4eHx8fICAhIiMkJSYmJygpKCgoKCcnKCgoKSkqKisrLCwrLCwsLC0uLy8tLSwsKyopKSgoKCgoKCgoJycnJycoKSkqKywuLzIzNTY4Oz5BRkpOU1lfYmVtc3d4d3h7f358fH1/goKDhIR+daKgoaCfm5mZmJaSjoqGgn13c3FuamZlZWhtc3d6gIeJiIR/e3Rua2dgWFFMSEdGRUNBQD86NzY0MjAwMDAvLSspKSkpKSkpKCgoKCgnJycnJiYmJiYlJSQkIyMjIyMjIiEfHh4eHh4eHh0dHBsbGhkZGRgYGBgZGRkZGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhsbHBwdHR0dHh8gICIjJCUlJiYnKCgoJycnJycnJygpKSkqKioqKSoqKyssLS4uLCwrKywrKiopKSkpKSkpKCgoKCgpKSoqKywtLi8yNDY3Ojw/Q0lNU1pgZWltcnZ6fH5+gYKAf35+f39/gYSEgXilo6Cfn5uYl5aTj4qEgH15dG9sa2lmY2JjaG1zeH2BhIR/enZxa2dhW1ROSUVDQT8+PTw7NzQyMC8uLS4uLSspKCgoKSkpKSgnKCgoJycnJycmJiYmJSUkIyMiIiMjIyIgHx4eHh4fHx4eHh0cHBsaGhkZGBgYGBkZGRkZGRkaGhoaGRkZGRkZGRkZGRkaGhoaGhsbGxwcHB0eHiAhIiMkJCUlJicnJycnJycnJiYnKCgoKCkpKCgpKiorLCwsKysqKysrKysqKioqKSkpKSkpKCkpKioqKysrLC0uMTM2ODs8P0RLUFdeZGluc3d6fH6ChIWFgoKCgoF/foCAgoF5pqOgn56ZlpWTkY2If3l1cW5raGdnZWNgYGRpb3Z6fYCBfHVwbGdiW1RQS0hDQD07Ojk5OTUyLy0sLCwsLCooJycnKCgpKSkoJycnJycnJycnJiYmJiUlJCMiIiIiIiIiISAfHx8fHx8fHx8eHR0cGxoaGRkYGBgYGBgZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRoaGhoaGxscHR0eICEiIyQkJCUmJicmJiYmJiYmJicnJycoKCcnKCkqKioqKioqKioqKioqKioqKioqKikqKSkpKioqKioqKystLjEzNzk8PkFGTVJZX2RqcHV6fH6BhYaHh4eIh4SCgYB/f4KBeqiloqGcl5WVlZKMhHlybWppaGVkZGRjYWBhZmpwdXd5endxbGdkXlVQTElGQj06ODc2NjYzMC0rKysrKykoJyYmJiYnKSkoJycnJycnJycnJycnJyYlJCQjIiIiIiIhISEgICAgICAgICAfHx4eHRwbGhoZGRkYGBgYGBgZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGhoaGxwcHR8fISIjIyQlJiYmJiYmJiYmJiYmJycnJycnJycoKSkoKCgpKSkqKioqKioqKioqKiopKSkpKSoqKikqKiorLC4xNDc6PD9DSE5UWV9la3B0e36ChYeHiIqLjImFg4SCgICCgHurqKWhm5eWl5eUi4B0bWdlZGVkY2JiYmBgYWRobG9xc3VybWhjYFpSTElGQz88OTc1NTU0MS4sKioqKiooJiYlJCUlJigpKCcmJiYmJicnJycoKCgnJSQjIyIhISEhISEgICAhISEhISEhICAfHx4dHBsbGhkZGRkYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgZGRkZGRkZGhobGxweHyAhIiMjJCUlJiYmJiYmJyYmJiYmJiYmJiYnJycnJycnKCkpKioqKioqKSoqKioqKSkpKSkpKSkpKSkqKiwuMTQ3Oj0/RElQVltgZmtvcnl9goaHh4mJjI2KiYiIhoSEg4B8raunoZuYlpOSj4Z9cWpkYWBiZGNhYGBgYWJjZWlpa29wbWllX1pVT0pGREA8Ojc0MzIxMC8tKyopKSknJiUlJCQkJCQlJiUlJCMjJCQlJiYnKCgoJyYlJCMiISEhISAgICAhISIiIiIiIiEhICAfHh0cGxsaGhkZGRkZGRkZGBgYGBgYGBgYGBkZGRkZGRkZGRgYGBkZGRkZGhobHB0eICEiIyQlJSUmJicnJycnJycmJiYlJSYmJiYmJiYmJicoKSoqKikqKikqKioqKSkoKCgoKSkpKCgpKSorLTAzNzo9QEVKUVVaYGZrb3N5fH+ChYaGh4yOj5CQj4yJh4N9eq+sqKGamJWTkIh/d3BqZGBgYWRjYF9gYWJkZGJlZmZrbGlmYFtWUU1JRkNAPDk2MzEwLy4tLCspKCgnJSQkJCQkIyMkJCQkJCMiIiIjJCQlJicoKCcnJiQjIiEhISEhICAgISEhISEiIiIiISEgIB8eHRwbGxoaGhkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkZGRkaGhwcHh8gISIjJCUlJiYnJygnJycnJiYlJSUmJSUlJSUlJSYnKCkqKioqKiopKSoqKikpKCgnJygoKCgoKCgpKi0xMzc5PUFGS1FVWl9kaW91en1/gIGChIeNj5CRkZKRkIqDfXmwraminJmUkIqAd3BraWVhYGFkZGBdXV9hY2NhYWNjZ2hmYVtWUk9MSUZCPzs4NTMwLi0tLCopKCYlJCMiIiIjIyMiIyMjIyIiISEhIiIjJCUmJycnJiYlIyIhISEhISAgICAgICAhISEiIiIiISEfHh0dHBsbGxoaGhkZGRkZGRkZGRkZGRkZGRkZGRkZGhkZGRkZGRkZGRkZGRobHB0eHyAhIiQkJSUmJycoKCgnJiUlJSUlJSQkJCQlJSUmJygpKioqKioqKioqKiopKCgnJycnJycnJygoKCotMTQ3OT1BR0xTVlpeYmhvdnt+f319f4OIjY6PkJCQkZCKhH55tLKupp+ZlI6Ge3JtaWdmZGNjZWVhX11dYGJiYWBhY2VlYl5YUlBNS0lFQT87ODUzMC4sKyopKCYlJCMiISEhIiIiIiIiIiEhISAgICEhIiMkJSYmJiYmJSQjIiIiISEgICAgICAgICEhISIiIiIhIB8eHh0cHBsbGxoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGhoaGRkZGRkZGRkZGhscHR4fICIjJCQlJicnJygoJyYlJSUlJiUkIyMkJCQlJicoKSoqKioqKioqKisqKSgnJycnJycnJycnKCgqLDE0Nzk9QkdMVFhaXmNqcXd8gIB9fX+Eh42OjpCRkI+MiYWAerm7tayjnZiSh3xzbmlnZmZmZmZlY2FgYGFjYmJiY2NkY2BdWFFPTEpJRUJAPDg1MjAuLCooKCclJCMiISEhISIiIiIiIiEgICAfHyAgISIiIyQlJSUmJiYlJCMjIiIhISEhISEgICEhISEiIyMjIiEgHx8eHR0cHBwbGxsbGhoaGhoaGhoaGhobGxsbGxsbGxsbGhoaGRkZGRkZGRkaGxwdHiAhIiMkJSYmJycoKCcmJSUlJSYlJCMjJCQlJiYnKCkqKiorKysrKysrKykoJycnJycnJycnJygoKiwwMzY5PkNITFVaXGBmbXR4fYGDgoGDhomOj5CSkpGOjImGgHq4vLiwp6Kck4uBeHJtaWdmaGpnZWNiY2VlZWRjY2NjYWBeW1hST01KSUZEQTw5NTMwLSwqKCcnJSQiISAgISEhISEhIiEgICAfHx8gICAhIiMjJCQlJSUmJiUlJCIiISEiIiIiISEhIiIiIiMjIyIiISAgHx4eHR0dHRwcHBsbGxsbGxsbGxsbGxsbGxscHBsbHBsbGxoaGRkZGRkZGhobHB4fICEiJCUmJicnKCgnJiUlJSUlJSQjJCQlJSYnKCkqKysrKywsLCwrKysqKSgnJycnJycnJycoKCosMDM2Oj5DSE1WXGBlaW92en6ChoiJiYqNj5CSk5KPioeFhIF7tri0sKqimZKNh4B6cm5ra2xtamZkY2VpamhmZmRiYWBeW1tYVFFOS0lGREA8OTYzMC0sKignJiUjIiEgICEhISEhISEgHx8fHx8fHx8gISEiIiMjJCQlJSYmJSQjIyMjIyMjIyIiIiIjIyMkJCQkIyIhICAfHx4eHh4dHR0cHBwcGxscHBwcHBwcHBwcHBwcHB0dHBwbGxoaGRkZGRkaGhwdHh8hIiMlJiYmJycnJyYlJSUlJSUkJCQlJiYmJygqKyssLCwsLS0tLCwrKikoKCgoKCcnJycnJygqLC8zNzs/Q0dNWF9kaW1zeXyBhIeJjY+Qj5GSk5SRjYmFgoGAfLKzr6unn5iTj4uHgnp1cW9wcW5qZ2hpa25saWhlYmFhXlxbWlZSTkpHRUI/Ojg1Mi8tKyopKCYkIyEhISEhISEhISAgHx8eHh4eHh4fHyAhISIiIiMjJCUlJSUlJCQkJCUlJSUkJCQkJCQlJSYlJSQiISEhICAfHx8fHh4eHR0cHBwcHBwcHR0dHRwcHB0dHR0eHh0dHBwbGhoZGRkZGRobHB0eICEjJCUmJiYnJiYmJSUlJSUlJSUlJSYmJygpKywsLCwsLS0tLS0sKyopKSgoKCgoJycnJygoKiwvMzc7PkJHTVhhaW5yd3t/hYeHiY2SlZKSlJSSj42KhoF/fnurramlop6XkY6MioiEgHt4dnd2c3Fwc3NycW9saWdlY2FgYWFaVU9KRkRCPzs4NTIvLSsqKSgmJCMiISEhISIhISAgIB8eHh4eHh4eHx8gICAhISEiIyQlJSUlJSYnJycnJycnJiYmJicnJygoJyYkIyMiISEhISAgICAfHh4dHR0dHRwdHR0eHh4dHR0dHh4fHx8fHh4dHRwbGhoZGRkZGhscHR8gIiMkJSUlJSUlJSQkJCQlJSUlJiYmJygqKywtLS0tLS0uLi4tLSwrKiopKSkpKCcnJycoKSssLzM3Oj5CSE9aY2tyd3yCh4yMiouQlZmalpOQjYyLh4V/e3p3p6iloZyYlZCOjoyLhIGAf319e3p7enp5d3RxbmtqaGZkYmJjXVdSTEhFQj87ODUyMC0sKyopJyUjIiIiIiIiISAgIB8eHh4dHR0eHh8gICAgICAhIiMjJCUlJSYnKCgoJycnJycnJygoKSkpKCgnJSQjIiIiIiEhISEhIB8eHh4eHh0dHR4eHx8eHh4eHh8fICAgICAfHx4dHBsaGRkZGRoaGxweHyAhIiMkJCQkJCMjJCMjJCQlJSYmJigpKiwtLi4uLS4uLy4uLS0tLCsqKiopKSgnJycnKCorLTAzNzo+RElQWWFpcnmAh42QkI+QlJeZm5aRjYuKiYWCfnl3dqOkoJyWk5KPkZGNioKAgICDhIGAgYB+e3d0cW5ra2lqZ2VlY15YVE9KRkNAOzg1MzEvLSwqKSgmJCMiIiIiIiEgICAfHh4eHR0dHh8fICAgIB8gICIjIyQlJSUmKCgoKCgnJycnJycpKSoqKikoJyYlJCMjIiIiIiMiISAfHx8eHh8eHh8fICAgHx8fHx8gICEhIiIiISAfHh0cGxoZGRkZGhobHR4fICAhIiIjIyMiIiIiIiMjJCQlJSYoKistLS4uLi4vLy8uLS0tLS0rKioqKSkoKCcnKCgqLC0wMzY6P0RJTlddZW94gYmQkZGSlJaXmJmUkI2KioiFgn56eHecnJqXk5GQkZSUjoqDgH1+hImGgn9/f3t2cnFva2ppaWlpaGRdV1NQTEhEQTw4NTQyMC4tKyooJyYkIyMjIyIhICAgHx8eHh0dHh4fHyAgHx8gICAiIyQkJSUmJicoJycnJycnJycoKSsrKyopKCgnJSQkIyMjJCQjIyIhIB8fHx8gICAgICEhISAgICAhISEiIyMjIyMiISAfHRwbGhoZGRkaGxwcHR4fHyAgISEhISEhISEiIiMjJCUmKCorLC0uLi4uLi4uLi0sLC0tLCsqKikpKCgoKCgpKiwtMDM2OkBDR0xUWmJsdX2HkJKSlJaWl5mWkpGPjImGhIJ+e3p4l5eVk5CPkJSYmJONhoJ/f4OHhX98fX56dHFwbmtpaWpsbWpmXFZRTktIRUE9Ojc1NDEwLy0rKScmJSQjIyMiISAgIB8eHh4eHh4fHx8fHyAgICEhIiMkJSUmJiYnJyYmJicnJicnKCkrKysqKSgoKCYlJSUlJSUlJSQjIiEgICAgISEhISIiIyIiISEiIiIjJCQlJSUkIyIhIB8dHBsaGhkZGRobGxwcHR0eHh8fHx8fHyAgICEhIiMkJScpKissLC0tLS0tLi0sLCwsLCwrKiopKSkoKCgoKSosLjAyNTo/Q0ZLU1lhaXN7hI2UlZeYmJqZlZORj4uHgoB/e3l2dJeYk5COj5KXnJ6Zk4qHhYODhIF8eXx9eXVxcW9raGttb3BtZ11WUU5KR0RBPTo4NzUzMS8uLCooJyYlJCQjIiEhICAfHh4eHh4fHx8fHyAgISEiIyMjJCUlJiYmJiYlJSYmJiYnJygpKiopKSkoKSkoJycnJiYmJiYlJCMiIiIiIiIhIiIiIyQkIyMjJCQkJSYnJycmJSQjIiEgHx0cGxoZGRkZGhobGxscHB0dHR0dHh4eHx8fICEiIyQmJygpKiorKysrLCwsLCssLCwsKyoqKSkpKCgoKCkqLC4wMjU6P0NGSlFXYGlxeoOKk5ibm5ybmZaRjoyJhH98e3l2c3KZl5GOjY+TmZ+gnJmRj4qGg4J/e3h6e3d1dHRybGxub3FycGleWFNOSkZDQT06ODc1MzIwLy0rKSgnJyYkIyIiISEgHx4eHh4eHx8gHx8gISIiIyQkJCQlJSYmJiUlJSYmJycnJycoKCkoKCgoKCkqKikpKCcnKCgnJiUkIyMjIyMjIiMjIyQlJSUlJSYmJicnKCgnJiUkIyIhISAeHRwbGhoZGRkaGhoaGxsbGxwcHBwcHR0eHh4fICEjJCUmJycnKCgpKSoqKioqKysrKysqKikpKSkoKCgpKy0uMTM1OT5BREhPVl9ob3Z+h4+XnZybm5qVjoyLiIJ9end2dXJxm5iSj4+SlpykpqOhm5eQi4iEf3p4enl1dHV3dG9vcHFyc3FqYFlUTklFQ0E9Ojc2NDIyMS8uLSsqKSgnJSMiIiEhISAfHx4eHh4fIB8fICEiIiMkJCQkJSUmJiYlJSYnJygoJycoKCgnJycnKCgpKysrKyopKSkpKCcmJSUlJSUlJCQkIyQkJSYnJycoKCgoKCgoJyYlJCMjIiIhHx4dHBsaGhkZGRkZGhoaGhoaGhsbGxscHB0dHR4fICEiIyQlJSUmJycoKCgpKSkpKioqKiopKSkpKCcoKSstLjEzNjk+QURHTlZfZWpxeoSOlZ2fnZualo+NjIiAenZ0c3Rzcp2blpSVmJ2kq66urqigmJKMhn55eHd1cnF0dnRwcHF0d3dyamBaVU9KRkNBPjs4NzQyMTAvLy4tKyopJyUkIyIiIiIiIR8eHh4fHyAgICEiIyMjIyQkJCUlJiYmJiYnKCgoKCgoJycmJiYmJycoKiwtLS0sLCwsKyooJyYmJicoJycmJiUlJSUmJycoKSkpKCgoKCclJSQjIyMiIiAfHh0cGxsaGhoZGRkZGRkZGhoaGhoaGhobGxscHR4eHyAhISIjIyQlJSYmJycnJygpKSkpKSoqKSgoKCorLS4wMzU5PkBCR05XXmFkanN+iZGZnp+al5WQjIyIfnh1c3NzcnKgnZqZmp2iqa2ws7Wwp56VjIV/eXZ0c3Fxc3RycHN1d3l6dGtiXFdRTEdEQj48OTc1MzEwLy4tLSwsKicmJSQjIyMjIyIgHx8fHyAgICEiIyQkJCQkJCQlJiYmJicoKCgoKCgoKCcnJicnJycpKistLi8uLS0tLS0sKignJycoKCkpKSgmJiUlJicnKCkpKSkpKCcmJSQkJCQkIyMhIB8eHRwbGxoaGhoaGhoaGhkZGRkZGhoaGhoaGxscHB0eHx8gISIjJCQkJSUmJicoKCkpKSkqKikoKCkqKy0uMTM1OT0/QUdPV11hZWpweYaNlJmcmZaUkY6NiYB7eXd1dnVzoqGenqGjp6utsLW7tqyjmI2FgHt1cnFxcnRzcnN3eHh6e3ZuY11YU05JRkM+PDk3NjQyMS8uLCwsLCsoJiYlJCQkJSUjISAgICAhISEiIyQkJCUlJSUlJiYmJycoKSkpKSgoKCgnJycoKCgoKSosLi8vLy4uLi4uLSwqKSkoKCgpKSkpJyYmJSYnJycoKSkqKSknJiUkJCQkJCQkIiEgHx4dHBwbGxsaGhoaGhoaGhoaGhoaGhoaGhoaGxscHB0dHh8gISIjIyQkJSUmJycoKSkpKiopKSgpKistLzEzNjk9P0JGT1VbYmhtcXaBiY+UmJiXlZSTj4mEgH15dXZ3daKjo6Snqautr7O6wLqwppyRiIJ9d3NxcnR1dnZ4e3t8fnx3b2JbV1JOSkhEPzw5ODY0MjEwLiwsLCwrKScmJiUlJSYmJCMiIiIiIiIiIyQkJCQkJSYmJycnJycoKCkqKSkpKSkpKCkoKCgoKCkqLS8vMDEwLy8wMC8vLSwqKSkpKCkpKSgnJiYmKCgoKCgoKSkpKCcmJSUlJSUlJSQjIiAfHh0dHBwbGxsbGxsbGxsbGxsaGhoaGhoaGhoaGxsbHB0eHh8hIiIjIyQlJScnKCgoKSoqKSkpKSosLjAyNDc5PD9DR05SV2BnbXJ2fYSKjpSXl5aVlJCKhYF8eHR0dnWipKWmrK2srrO6wcW9s6mgl46GgHp3dXV1dnd5e36Ag4N+d29iW1ZSTktIRUA+Ozk3MzExMC4sLCwsKyknJycmJiYnJyYlJCQkJCQjIyQlJSUlJCUnJygoKCgoKCgpKSkpKCkpKioqKSgoKSkrLTAxMTIzMjExMjIyMTAuKysqKSkpKiooKCcnJygoKCgoKCkpKSknJiYmJiUlJiYmJSMiIR8fHh0cHBwcGxscHBwcHBwcHBsbGxoaGhoaGhoaGxscHB0eHyAhIiMkJSUmJycoKCkqKioqKSkrLC4vMjQ3OTs+QkZNUVRaYmtydnyBhYqRlJKSkpKQioV+eHRyc3R1o6aoqa2trbG4v8XJwLetpJyVjIaAe3d2eHl6en2AhImIgXlwZFxWUU1KSEZCPjs5NzQyMjEuLS0tLSwqKCgoJycnKCkoJyYmJSUmJSUlJyYmJSUmKCgpKioqKiopKSkpKSkpKissKyopKissLzEzNDQ1NTUzMzQ1NDMxMC0sKyoqKisrKSgoKCkqKSkoKCgpKisqKSgnJycnJycnJyYlJCIhIB8eHR0cHBwcHB0dHR0dHR0dHBwcGxoaGhoaGhoaGxscHR4fICEiIyQlJicnKCgpKioqKioqKy0uLzIzNTg6PD9ETFBUWF5nb3R7gIOHjZCNjI2Pj4yGfnh0cXJyc6ClqKqtr7G2vsXKysK5sKiinJWPioV/fH2AgH+AhImNioN6cWVdVk9LSUdGQz88OTc1NDMxMC8vLy4sKikqKSgoKCkqKSgoJycnJycnKCgoJycnKCkqKysrKysrKikqKikpKSotLi4tLC0vMDM1Nzg4ODc3Njc3NzY0MjEwLy4tLSwsLCsqKiorKysqKikpKissLCsqKSkpKSkpKSkoJyYkIyIgHx4eHR0dHR0eHh4eHx8eHh4eHRwcGxsaGhoaGhobGxwdHh8gISIjJSYmJygoKSoqKiorKywtLi8xMjQ3OTs9QUlQVVleZWxyen+ChoqNioiKjI2Lh4F9eXZ0cnCdoaaqra+zu8TJysfAubGrp6SgmpWSi4WDh4mGhoiNj4qEenBmXVVPSkhHRkM/PTo3NTQzMjIxMTAuLSsqKyspKSkqKyoqKSkpKSkpKSkqKikpKSoqKywsLCsrKysqKioqKiosLzEyMTEyMzU3Ojw7Ozo6Ojo6Ozo4NjMyMTEwLy8uLS0sKysrLC0sLCwrKywtLi4tLSwrKysrKioqKSgnJSQjIiAfHx4eHh8fHx8fICAgICAgHx4eHRwcGxoaGhoaGhsbHB0eHyAhIiQlJicnKCkpKiorKywtLS4uLzEzNjg6PEBHTlNaXmJpb3l/g4SHiYiFhoiHhoSDgX14dnNvm5+jp6yutL7HycbAvr23sa+wq6SfnpqTkZSVkpCRkI6JhXxxZl1VT0tIR0dCPjs5NjQzMzMzMjEwLi0sKywrKyorLCwsKyssLCwrKysrLCwrKyssLS0tLS0sKysrKyssLCwtLjE0Njc4OTo6PDw9PT09Pj4+Pj49Ojc2NTU0MzIyMTAvLi4uLi8wLy4uLy4uLzAwMTEvLy4uLi0sLCspJyUkIyIiISEgISEhISEhISEiIiIiIiEgHx8eHR0bGxoaGhoaGhscHR4fICEjJSYnJygoKSkqKyssLCwsLS4vMjQ3OTw/RkpRWl5gZWpzfICChYeGgoOEgn9+f39+end0cJmeo6essbe/x8nDvby+urW1tK+ppaSjoZ+gn5uXk5CNiYZ/dGVcVlBNS0lIQT07OTY0NDQzMzIxLy4tLCwsLCsrLC0tLS0tLi8vLi0tLi4uLSwsLS8uLi4tLCsrKyssLS4vMDE0Njk7PD4+Pj09Pj8/QEJCQUFAPzw6ODg3NzY2NTQzMjAwMDAyMjEwMDEwMDExMzQ0MzIyMTEwLy0rKScmJSQjIiIiIiIiIiIiIiIiIyMjIyMiIiEgIB8eHBsbGhoaGhobGxwdHh8gIiQlJicoKCgpKisrLCwsLCwuLzE0Nzk8P0VKUVpeX2Jnb3d+gYSHhoODg4B9e3p5d3RycG2YnqOnrrO6v8bIwby5urm3t7SuqqipqqqppaCZko+MiomHf3NjXFdST05NSkM+Ozk2NTU0NDQzMTAuLS0tLS0sLC0tLS0uMDEyMzIxMTExMTAvLzAxMC8uLS0sLCssLS4vMTM0Nzo9P0BBQUBAQEBBQ0VGRUREQ0JAPj08Ojo6Ojk4NjUzMjIzNDQzMjIzMjIyMjM0NDU1NTQyMTAtKyooJiUkJCMjIyQkJCQjIyMjIyQkJCQkIyMiIiEgHx0cHBsbGhoaGhsbHB0eICEjJCYnJygoKCkrKywsLCwsLi8xNDc5PEBGTFNaXl9hZGx0e4CEh4mGhIJ+fHl3dXJtbGtpl5yiqLCzuLzAwru2srOysrCtqqioqKenpJyUjomGhIKAfndtYFpXVVJRUExFPzs5NzY2NTU0MzIwLy4tLS0tLS0tLi4uMDEyNDQ0NDQzMzMzMzMzMjEwLy4tLS0tLS4vMTM2ODs9QEFCQkJDQ0NCQ0VGRkZGRkVFRENCQD8+Pj49Ozk3NTQ0NTY3NjU0NDQyMjIzMzQ0NDU1MzEwLSsqKCcmJSUkJCUlJSUlJSQkJCQkJSUlJSQkJCMiISAeHh0cGxsaGhoaGxwdHh8gIiQlJicnKCgpKysrKywsLC4vMTQ2OTxARkxSWl1gYWRrcXd8goWHiIR+enhzcG9taWdmZpWYn6iwsrO2ubq3saysrKyrqaimop+dnJiQi4eCfnt4dnRvZ15ZV1VUU1FNRT87OTg3NzY1NTQyMTAuLi4uLi4uLi4vMDEyMjQ1Njc2NTU1Njc2NDIwMDAvLS0tLi8wMTQ3Oj1AQkJBQkNERkdGRUVFRkdHSElJSUlIRkVEQkFAPzw6Ojk4Nzg4OTg3NTU1MzMzMzM0NDM0NDMxLy0rKikoJiYlJSUlJSUmJicmJSUlJSUlJSUlJCQkJCIhIB8eHRwbGxoaGhsbHB0eHyEjJCUmJicoKSoqKysrKystLjEzNjg7PkVLUVhcX2Fkam90eH2AgYOBe3d0bWpoaGRjYmGOk5qkr66ur7Cxsa6op6empaSioJqXlZKNiIN+end1cm5saWNcWFVUVFJOSkM/PDo4ODc3NzY0MzIwLy8uLi8vMDAwMDEyMjM0Njg5OTk4OTo7OTYyMTAxMC4tLS8wMjQ3Oz9CRkZEQ0NERUdJSEdHR0dJSkxNTU5OTUtKSEdFQ0E+PD0+PDo7PDw7ODY1NTU0MzMzNDQzMzMyMS8tLCsqKCgnJiYmJiYmJycoJycmJiUlJSUlJSUlJSUkIyEgHx4dHBsbGhoaGxwcHR8hIyQlJSYnKCoqKioqKioqLC4xMzY4Oz9FSlFXXF9gYWhscXR2d3h7fnt2cWtmZGNgYF9ch4yTnaqpqKmpqKmrpqWjoJyampmUkY6KhoB7d3Nyb2xpZ2VhWlZUVFRQTElDPjw7OTk5OTg2NTQzMTAvLzAwMDExMjExMjMzNTg6PD0+Pj8/Pjs5NTIxMTEvLi4wMjU4PEBER0lJSEZFRUZJS0pJSUlKTE5RUlJTUlFQT01MSEZFQkBAQkA+Pj8/PTo3NjU2NTQ0MzM0NDMzMjAvLi4tLCopKSgoKCgoKCgpKikoJyYmJiYmJiYmJiYmJSQiISAfHh0cGxoaGhsbHB0eICIjJCUlJigqKioqKiopKiwvMTQ2ODxARUpQV1xfYGBma25vcnFydXp7dnBpZGJgXVxaWIGGjZago6SlpKOjpaanopyYlJKQjoyJhYB6dnRxbWpoZ2ViYFpXVVRTTktHQj48Ojo6Ozo4NjU0MzIxMDAxMTExMzMzMjMzNTc6PUBDQ0REQ0E/PDg1MzIyMTExMzU5PEBFSUtMTEtJSEdISktLS0tMTlBTV1dYV1ZVVVVTUE1LSUZEREZFRENCQT88Ojg3Nzc2NTMzNDQzMzIxMDAwLy0sKysqKioqKSkqKysrKikoKCcnJycnJycnJyYlIyIhIB8eHRwbGhoaGxwdHiAhIyQkJSYoKisrKyoqKiotLzE0Njo+QkZLUVdcX2BhZWpsbW9ub3J2d3VvaGNgXltZVlV/g4eKkJWZn5+bmZqhp6SblpGMiIaEgn55dHNwa2pnZmRgX11YVlRRTkpGQz8+PTs7Ozs5NzY1NDMzMzIzMzMzMzU1NDQ1Njg5PEBER0hISEhGQ0A8Ojc1NTU1Nzk7PkFFS1BQUE9OTUxLS0tMTU5QUlVYXF9fYF9cW1paWlhVU1BNTEtLSklIRkRBPzw7Ojo6Ojc1NDU1NDQ0NDMzMTAwMDAvLi0tLS0tLC0tLSwrKiopKCgoKCgoKCcmJSQkIyEgHx4dGxsaGhobHB0fICIjJCUmKCkqKysrKywtLzAyNDg7QERJTFFXXF9hYmVnaWpsbW1tbG1wb2lkX1xWVFJRfYKCgYeKj5aZl5aWnqWlnZWOiIOAgH12c3FwbGdnZ2VgXFpXVVRSTktHQ0E/Pz48PDs6ODc2NjU0NDQ0NTU1NTY2NjU2Nzk5Oz5CRklKSktLSUZCPz07OTg4ODo9P0FESVBTU1JRUE9OTU1MTU9SVFdaXmBiZGZkYGBeXmBdWldUUVBPTk1MSkhGQ0E/PTw8PDw5NzY2NjU1NjY1MzIyMzMyMTAvLy8vLi4uLi0tLCwrKikoKCgoKCcmJSUlJCMiISAfHRwbGxoaGxscHiAiIyUlJicpKiorLCwtLjAyNDY4Oz9ESUxQVFldYGFjZWZnaWloZmRlaWxpZF9aVFJQTnp9fXx/goeOlJeXmaCmpaCXjoV/e3x5c29vbmpmZWZiXFdVUlFSUEtIRUJBQUA+PDs6ODc2NjY2NjY2NTc4ODg4ODc3Nzg6Ojw/REhLTU5OTkxIRkNBPzw6Ozw9QENGSlBWWFdWVVNRUE9OTk9SVlpbXmFjZ2lsa2dmZGRjYV5cWFVUU1BPTkxKSEZEQkA/Pz8+PDo4ODg4Nzg4NjQ0NTY1NDMzMjEwLy4uLi0tLCwrKyooKCcnJycmJSUlJSUkIiEhHx4dHBsbGhsbHB4fISMkJSYnKSorLC0uLi8xMzU3OTs/Q0hKTlJVWFteYGFiZGRjYmBeYGNmZmReWFNRTkt4eHl5e32CiZCXnKCmqaejm5KIgHt6d3RycG5pZWZmYVpVUlBPT05LSEVERENBPjs6ODc3NjY3ODg4ODg6Ozw8Ozs6OTk6Ozw/QkdLTlFRUE9PTUpHRUNAP0FCQ0ZJTFJXXV9eW1lXVFJRUlJUWFxfYWNmaW1xcnJxbmxqZ2ZlY19bWVdUU1JPTUxKSEZEQkJBQT89Ozo6Ojk5OTc2Njc4NzY2NjUzMS8vLi4uLSwrKyopJycmJiYmJSUlJSUlJCMiISEfHhwcGxobGxwdHiAiJCUmJykqLC0uLi8wMzU2ODk7PUBGSUxQUlNWWV5fYGFgXl1bWlxeX2BgXFdSUE1KdXR0c3Z5f4aNlZ2kqayrp6CWjIN8eHZ1cW5raGVlZmJbVlJQT05NSkhHRkZEQT47ODc2Nzc3Nzk6Ojo6PD4/QD8/Pj08PT5AQkVLT1NVVVNRUFBNSUdGRkdHSElMT1RaYWVlYlxaWVhWVVVWWlxgY2ZobHB2eXl3dnZ0cWxqZ2dmYl9cWVhXVFNRTkxJRkREREVDQT08PDw7PDs6OTk6Ozo5ODc2NDEwLy8vLi0sKyopKCcmJSUlJSUlJSUlJSUkIyIhIB4dHBsbGxsbHR4fISMkJicpKywuLi8wMTI0Njc4Ojs+RUhLTk5PUVRZW1xdXVpYV1dYWFlaW1lWUU5LSHBvbm1vc3qCiI6Wn6iusa2nnZGHfnp4dnJuamdlZWZkX1lVUlBOTUpJR0VFQz88Ojc2Nzg3Nzg6Oz09PT5AQUJCQkFAQEFCREZKT1NXWVpYVVNSUU1LS0tMTE1OU1hfZWlraWVgXl5eW1pbXWBjZWhsb3J5f4GBfnx7enhxbGprbGllYV9eXVpYVVJQTUlHRkZISERBPz4+Pj49PTw8PD08Ojo5NjQyMTAwMC8tLCoqKSgnJSUkJCQkJSUlJSUlJCQjIiEfHhwcGxsbGxwdHyEjJCYoKistLi4vLzAyMzU2Nzk7PUNIS0tLS0xPVFdZWlpYVVRTU1NUVlZWVU9LR0Vsamppam50fIOHjpWepKuuqaKYjoR/e3h1cWxnZGVmZmJdWVZST05KSEVEREE9Ozk4Nzg4ODg6Oz1AQUFCQkRFRUVGRkVGR0dKTVJWWVxfXVlXVVVSUVFTU1NTVVxkaWttbWtoZmVlZGNiY2ZqbGxuc3V5f4aIiYaCf39/dnJxcnNxbGhkY2JgXFhUUlFNSklJSkxIRUNCQUFBQUBAPz8/Pj08OTY0MzIyMTAwLSsqKSgnJiUkJCQkJCUlJSUlJSUkIyIhHx4dHBsbGxscHR8gIiQmKCorLS0uLi4vMDI0Njc3OjxARUhHR0hJTE9SVVdYV1NRUE9PUFFSUlBNSUVDaWhnZ2hrcXh/goWIjpScpqijnZWKhIF+eXRvamdnaGZjYV5aVFFPTEhFREM/PDo6OTk6Ojo6Oz0/QkRFRUZHSElJSktLTE1NTlFWWlxfY2JeW1paWVhYW1xbXV9ma2xtbm1sbGtsbGtqa21vcXR1eHx+gYaKjZCQioeIiIB8e3x7d3NvbGpoZWBaV1VUUk5MS01PTUlHRUVERERDQ0NBQEA/PTo3NTQ0MzIxMC0sKykoJyYlJCQjJCQlJSUlJSUkJCMiISAfHhwcGxsbHB0eICIkJigqKy0tLS4uLy8xMjQ2Njg7PkJFRURERUdKTE9SVVVTT01NTUxNTUxLSUdEQmZmZmVlaG52fHx6e36Ei5Oam5eVko2Kh4J8dnJvbWxpZ2ZkYFhTT0tIRURDQD08PDs7Ozw8PT0+P0JERkpLTU1OT1FSUlNUVVdZXF9iY2ZnZGFhYmJiZGZmZmdoa2tsb3NxcXN0cnFyc3R0dXl8f4KEh4yOkJGVm5uZmJaRjYuJg398e3h1cGpjX1tZWFZTUVFSUlJPTEtJSUhHRkdGRENCQT89OTc2NjU0MjEvLSsqKCcmJSQkIyMkJCUlJSUlJCQjIyIgHx4dHBsbGxscHiAiJCYoKissLS0uLi8vMDEzNDU3OTxAQkFAQEBBQ0VHSUxPT05LSklIR0ZFRUREQ0FjYmRlZWhtcnV0cnJyd36FjJCQj5COjYmCfHh2c3FubWppaGRaU09LSEZFREE/Pz49PT09PT09PkBCREZMT1BRUlNUVVZWWFpdYGJkZmdpa2lnZmdmZ2lsa2tsamxrbHB2d3Z3d3V2eHh5eXt/goWHiY2TlpaXmZ6gn5+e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", "sites": [[157, 111, 160, 113, 1, 76, 1, "", 0], [161, 111, 164, 113, 1, 60, 1, "", 0], [157, 113, 160, 115, 1, 60, 1, "", 0], [161, 113, 164, 115, 1, 56, 1, "", 0], [89, 121, 92, 123, 1, 56, 2, "", 0], [93, 121, 96, 123, 1, 56, 2, "", 0], [89, 123, 92, 125, 1, 76, 2, "", 0], [93, 123, 96, 125, 1, 52, 2, "", 0], [107, 38, 110, 40, 1, 60, 3, "", 0], [107, 40, 110, 42, 1, 64, 3, "", 0], [60, 33, 63, 35, 1, 68, 4, "", 0], [60, 35, 63, 37, 1, 68, 4, "", 0], [131, 167, 134, 169, 1, 56, 5, "", 0], [135, 167, 138, 169, 1, 56, 5, "", 0], [178, 19, 181, 21, 1, 68, 6, "", 0], [178, 21, 181, 23, 1, 72, 6, "", 0], [68, 77, 69, 78, 0, 32, 7, "", 0], [69, 77, 70, 78, 0, 32, 7, "", 0], [17, 14, 18, 15, 0, 32, 8, "", 0], [18, 14, 19, 15, 0, 32, 8, "", 0], [19, 14, 20, 15, 0, 32, 8, "", 0], [46, 74, 47, 75, 0, 32, 9, "", 0], [47, 74, 48, 75, 0, 32, 9, "", 0], [80, 21, 81, 22, 0, 32, 10, "", 0], [81, 21, 82, 22, 0, 32, 10, "", 0], [139, 19, 140, 20, 0, 32, 11, "", 0], [140, 19, 141, 20, 0, 32, 11, "", 0], [141, 19, 142, 20, 0, 32, 11, "", 0], [99, 155, 100, 156, 0, 32, 12, "", 0], [100, 155, 101, 156, 0, 32, 12, "", 0], [53, 137, 54, 138, 0, 32, 13, "", 0], [54, 137, 55, 138, 0, 32, 13, "", 0], [47, 104, 48, 105, 0, 32, 14, "", 0], [48, 104, 49, 105, 0, 32, 14, "", 0], [158, 77, 159, 78, 0, 32, 15, "", 0], [159, 77, 160, 78, 0, 32, 15, "", 0], [160, 77, 161, 78, 0, 32, 15, "", 0], [183, 95, 184, 96, 0, 32, 16, "", 0], [184, 95, 185, 96, 0, 32, 16, "", 0], [108, 132, 109, 133, 0, 32, 17, "", 0], [109, 132, 110, 133, 0, 32, 17, "", 0], [110, 132, 111, 133, 0, 32, 17, "", 0], [40, 173, 41, 174, 0, 32, 18, "", 0], [41, 173, 42, 174, 0, 32, 18, "", 0], [162, 148, 163, 149, 0, 32, 19, "", 0], [163, 148, 164, 149, 0, 32, 19, "", 0], [96, 70, 97, 71, 0, 32, 20, "", 0], [181, 178, 182, 179, 0, 32, 21, "", 0], [182, 178, 183, 179, 0, 32, 21, "", 0], [71, 159, 72, 160, 0, 32, 22, "", 0], [72, 159, 73, 160, 0, 32, 22, "", 0], [190, 42, 191, 43, 0, 32, 23, "", 0], [191, 42, 192, 43, 0, 32, 23, "", 0], [167, 92, 168, 93, 0, 32, 24, "", 3], [168, 92, 169, 93, 0, 32, 24, "", 3], [178, 108, 179, 109, 0, 32, 25, "", 3], [179, 108, 180, 109, 0, 32, 25, "", 3], [130, 59, 131, 60, 0, 32, 26, "", 3], [131, 59, 132, 60, 0, 32, 26, "", 3], [41, 120, 42, 121, 0, 32, 27, "", 3], [64, 43, 65, 44, 0, 32, 28, "", 3], [71, 132, 72, 133, 0, 32, 29, "", 3], [72, 132, 73, 133, 0, 32, 29, "", 3], [125, 127, 126, 128, 0, 32, 30, "", 3], [126, 127, 127, 128, 0, 32, 30, "", 3], [149, 173, 150, 174, 0, 32, 31, "", 3], [150, 173, 151, 174, 0, 32, 31, "", 3], [104, 40, 105, 41, 0, 32, 32, "", 3], [171, 99, 172, 100, 0, 32, 33, "", 1], [172, 99, 173, 100, 0, 32, 33, "", 2], [94, 110, 95, 111, 0, 32, 34, "", 1], [95, 110, 96, 111, 0, 32, 34, "", 2], [58, 87, 59, 88, 0, 32, 35, "", 1], [124, 48, 125, 49, 0, 32, 36, "", 1], [125, 48, 126, 49, 0, 32, 36, "", 2], [33, 24, 34, 25, 0, 32, 37, "", 1], [114, 106, 115, 107, 0, 32, 38, "", 1], [164, 36, 165, 37, 0, 32, 39, "", 1], [53, 164, 54, 165, 0, 32, 40, "", 1], [117, 163, 118, 164, 0, 32, 41, "", 1], [61, 53, 62, 54, 0, 32, 0, "Granja de Omid", 0], [73, 117, 74, 118, 0, 32, 0, "Caravasar Viejo", 0], [158, 177, 159, 178, 0, 32, 0, "Los Pozos", 0], [130, 151, 131, 152, 0, 32, 0, "Huertos de Baran", 0], [154, 13, 155, 14, 0, 32, 0, "Casas de Tufan", 0], [96, 136, 97, 137, 0, 32, 0, "Noria de Selim", 0], [62, 101, 63, 102, 0, 32, 0, "Corrales de Yar", 0], [40, 15, 41, 16, 0, 32, 0, "Molino Roto", 0], [64, 150, 65, 151, 0, 32, 0, "Casas del Vado", 0], [40, 159, 41, 160, 0, 32, 0, "Huerto de Nadir", 0], [144, 164, 145, 165, 0, 32, 0, "Corrales de Hamun", 0], [55, 70, 56, 71, 0, 32, 0, "Casa del Guarda", 0]], "secs": [["capital", "Shor Qala", 10272, 7232], ["capital", "Mirwand", 5920, 7872], ["capital", "Tash Deh", 6944, 2560], ["capital", "Baghrezi", 3936, 2240], ["capital", "Dar Kuhan", 8608, 10752], ["capital", "Zarinkol", 11488, 1344], ["pueblo", "Kohna Pol", 4416, 4960], ["pueblo", "Sarband", 1184, 928], ["pueblo", "Gul Tepe", 3008, 4768], ["pueblo", "Ab Garma", 5184, 1376], ["pueblo", "Chinarzar", 8992, 1248], ["pueblo", "Mazra-e Nau", 6400, 9952], ["pueblo", "Lal Khona", 3456, 8800], ["pueblo", "Tangi Sia", 3072, 6688], ["pueblo", "Khar Bolaq", 10208, 4960], ["pueblo", "Namaksar", 11776, 6112], ["pueblo", "Du Rahi", 7008, 8480], ["pueblo", "Pas Kuh", 2624, 11104], ["pueblo", "Bala Rud", 10432, 9504], ["pueblo", "Yakh Dara", 6176, 4512], ["pueblo", "Rigzar", 11648, 11424], ["pueblo", "Sang Mazar", 4608, 10208], ["pueblo", "Aq Chashma", 12224, 2720], ["fabrica", "Refiner\xEDa de Shor Qala", 10752, 5920], ["fabrica", "Pozos de Namaksar", 11456, 6944], ["fabrica", "Mina de Yakh Dara", 8384, 3808], ["fabrica", "Cantera de Tangi Sia", 2656, 7712], ["fabrica", "Molino de Baghrezi", 4128, 2784], ["fabrica", "Cementera de Mirwand", 4608, 8480], ["fabrica", "Dep\xF3sito de Du Rahi", 8064, 8160], ["fabrica", "Desmotadora de Dar Kuhan", 9600, 11104], ["fabrica", "Gasolinera de Tash Deh", 6688, 2592], ["base", "Aer\xF3dromo de Shor Qala", 11008, 6368], ["base", "Cuartel de Mirwand", 6080, 7072], ["base", "Fort\xEDn del Puente", 3744, 5600], ["base", "Base de blindados de Tash Deh", 8e3, 3104], ["base", "Campamento de Sarband", 2144, 1568], ["base", "Puesto de Kuh Asm\xE1n", 7328, 6816], ["base", "Artiller\xEDa de Zarinkol", 10528, 2336], ["base", "Campamento de Pas Kuh", 3424, 10528], ["base", "Helipuerto de Dar Kuhan", 7520, 10464], ["torre", "Torre Asm\xE1n", 7648, 5792], ["torre", "Torre Oeste", 1312, 6560], ["torre", "Torre de Sarband", 352, 3168], ["torre", "Torre del Norte", 5984, 352], ["torre", "Torre de Zarinkol", 12256, 3744], ["torre", "Torre del Salar", 12320, 9056], ["torre", "Torre de Pas Kuh", 800, 10336], ["torre", "Torre del Sur", 5792, 12e3], ["torre", "Torre de Rigzar", 9376, 12128]], "v": [10048, 7180, 10240, 7180, 10304, 7164, 10496, 7164, 10048, 7292, 10240, 7292, 10304, 7288, 10496, 7288, 10030, 7180, 10030, 7292, 10030, 7236, 10272, 7172, 10272, 7290, 10272, 7231, 10514, 7164, 10514, 7288, 10514, 7226, 5696, 7800, 5888, 7800, 5952, 7800, 6144, 7800, 5696, 7948, 5888, 7948, 5952, 7924, 6144, 7924, 5678, 7800, 5678, 7948, 5678, 7874, 5920, 7800, 5920, 7936, 5920, 7868, 6162, 7800, 6162, 7924, 6162, 7862, 6848, 2492, 7040, 2492, 6848, 2624, 7040, 2624, 6830, 2492, 6830, 2624, 6830, 2558, 7058, 2492, 7058, 2624, 7058, 2558, 3840, 2180, 4032, 2180, 3840, 2308, 4032, 2308, 3822, 2180, 3822, 2308, 3822, 2244, 4050, 2180, 4050, 2308, 4050, 2244, 8384, 10744, 8576, 10744, 8640, 10744, 8832, 10744, 8366, 10744, 8608, 10744, 8850, 10744, 11392, 1284, 11584, 1284, 11392, 1416, 11584, 1416, 11374, 1284, 11374, 1416, 11374, 1350, 11602, 1284, 11602, 1416, 11602, 1350, 4352, 4960, 4416, 4960, 4480, 4960, 1088, 928, 1152, 928, 1216, 928, 1280, 928, 2944, 4768, 3008, 4768, 3072, 4768, 5120, 1376, 5184, 1376, 5248, 1376, 8896, 1248, 8960, 1248, 9024, 1248, 9088, 1248, 6336, 9952, 6400, 9952, 6464, 9952, 3392, 8800, 3456, 8800, 3520, 8800, 3008, 6688, 3072, 6688, 3136, 6688, 10112, 4960, 10176, 4960, 10240, 4960, 10304, 4960, 11712, 6112, 11776, 6112, 11840, 6112, 6912, 8480, 6976, 8480, 7040, 8480, 7104, 8480, 2560, 11104, 2624, 11104, 2688, 11104, 10368, 9504, 10432, 9504, 10496, 9504, 6144, 4512, 6208, 4512, 11584, 11424, 11648, 11424, 11712, 11424, 4544, 10208, 4608, 10208, 4672, 10208, 12160, 2720, 12224, 2720, 12288, 2720, 10688, 5920, 10752, 5920, 10816, 5920, 11392, 6944, 11456, 6944, 11520, 6944, 8320, 3808, 8384, 3808, 8448, 3808, 2624, 7712, 2688, 7712, 4096, 2784, 4160, 2784, 4544, 8480, 4608, 8480, 4672, 8480, 8e3, 8160, 8064, 8160, 8128, 8160, 9536, 11104, 9600, 11104, 9664, 11104, 6656, 2592, 6720, 2592, 10944, 6368, 11008, 6368, 11072, 6368, 6016, 7072, 6080, 7072, 6144, 7072, 3712, 5600, 3776, 5600, 7936, 3104, 8e3, 3104, 8064, 3104, 2112, 1568, 2176, 1568, 7296, 6816, 7360, 6816, 10496, 2336, 10560, 2336, 3392, 10528, 3456, 10528, 7488, 10464, 7552, 10464, 3904, 3424, 3968, 3424, 4672, 7520, 4736, 7520, 10112, 11360, 10176, 11360, 8320, 9696, 8384, 9696, 9856, 864, 9920, 864, 6144, 8736, 6208, 8736, 3968, 6496, 4032, 6496, 2560, 992, 2624, 992, 4096, 9632, 4160, 9632, 2560, 10208, 2624, 10208, 9216, 10528, 9280, 10528, 3520, 4512, 3584, 4512, 0, 1010, 12800, 1200, 12800, 11700, 5210, 0, 3e3, 12800, 3822.9, 2167.9, 3823.5, 2150, 3823.9, 2125.1, 3823.9, 2095.5, 3823.6, 2064, 3821.9, 2032, 3816.4, 2e3, 3804.3, 1968, 3784.4, 1936, 3757.9, 1904, 3727.6, 1872, 3696, 1840, 3664, 1808, 3632, 1776, 3600, 1744, 3568, 1712, 3536, 1680, 3504, 1648.4, 3472, 1618.1, 3440, 1591.6, 3408, 1571.7, 3376, 1559.2, 3344, 1552, 3312, 1544.8, 3280, 1532.3, 3248, 1512.4, 3216, 1485.9, 3184, 1455.6, 3152, 1424, 3120, 1392.4, 3088, 1362.1, 3056, 1335.6, 3024, 1315.3, 2992, 1301.5, 2960, 1290.5, 2928, 1276.7, 2896, 1256.4, 2864, 1229.9, 2832, 1200, 2800, 1170.1, 2768, 1143.6, 2736, 1123.7, 2704, 1111.6, 2672, 1106.1, 2640, 1104.4, 2608, 1104, 2576, 1104, 2544, 1104, 2512, 1104, 2480, 1104, 2448, 1104, 2416, 1104, 2384, 1104, 2352, 1104, 2320, 1104, 2288, 1104, 2256, 1104, 2224, 1104, 2192, 1104, 2160, 1104, 2128, 1104, 2096, 1104, 2064, 1104, 2032, 1104, 2e3, 1104, 1968, 1104, 1936, 1104, 1904, 1104, 1872, 1104, 1840, 1104, 1808, 1104, 1776, 1104, 1744, 1104, 1712, 1104, 1680, 1104, 1648, 1104, 1616, 1104, 1584, 1103.6, 1552, 1101.9, 1520, 1096.4, 1488, 1084.3, 1456, 1064.4, 1424, 1037.9, 1392.2, 1008.2, 1361, 979.1, 1331.6, 954.9, 1304.8, 938.3, 6815.5, 2485.8, 6800, 2480, 6768, 2480, 6736, 2480, 6704, 2480, 6672, 2480, 6640, 2480, 6608, 2480, 6576, 2480, 6544, 2480, 6512, 2480, 6480, 2480.4, 6448, 2482.1, 6416, 2487.6, 6384, 2499.7, 6352, 2519.6, 6320, 2546.1, 6288, 2576, 6256, 2605.9, 6224, 2632.4, 6192, 2652.3, 6160, 2664.4, 6128, 2669.9, 6096, 2671.6, 6064, 2672, 6032, 2672, 6e3, 2672, 5968, 2672, 5936, 2672, 5904, 2672, 5872, 2672.4, 5840, 2674.1, 5808, 2679.6, 5776, 2691.7, 5744, 2711.6, 5712, 2738.1, 5680, 2768.4, 5648, 2800, 5616, 2800, 5584, 2800, 5552, 2800, 5520, 2800, 5488, 2800, 5456, 2800, 5424, 2799.6, 5392, 2797.9, 5360, 2792.4, 5328, 2780.3, 5296, 2760.4, 5264, 2733.9, 5232, 2703.6, 5200, 2672, 5168, 2640.4, 5136, 2610.1, 5104, 2583.6, 5072, 2563.7, 5040, 2551.6, 5008, 2546.1, 4976, 2544, 4944, 2541.9, 4912, 2536.4, 4880, 2524.3, 4848, 2504.4, 4816, 2477.9, 4784, 2447.6, 4752, 2416, 4720, 2384.4, 4688, 2354.1, 4656, 2327.6, 4624, 2307.7, 4592, 2295.6, 4560, 2290.1, 4528, 2288.4, 4496, 2288, 4464, 2287.7, 4432, 2286.2, 4400, 2282.1, 4368, 2273.8, 4336, 2260.8, 4304, 2243.9, 4272, 2225.4, 4240, 2207.8, 4208, 2192, 4176, 2192, 4144.4, 2191.9, 4114.2, 2191.2, 4087.7, 2189.3, 4066.7, 2185.4, 11357.3, 1289.4, 11336.3, 1293.3, 11309.8, 1295.2, 11279.6, 1295.9, 11248, 1296, 11216, 1296, 11184, 1296, 11152, 1296, 11120, 1296.3, 11088, 1297.8, 11056, 1301.5, 11024, 1308.1, 10992, 1316, 10960, 1322.9, 10928, 1328.4, 10896, 1335.3, 10864, 1347.6, 10832, 1367.2, 10800, 1392, 10768, 1416.8, 10736, 1436.3, 10704, 1448.4, 10672, 1453.9, 10640, 1455.6, 10608, 1456, 10576, 1456, 10544, 1456, 10512, 1488, 10480, 1520, 10448, 1552, 10416, 1583.6, 10384, 1613.9, 10352, 1640.8, 10320, 1662.4, 10288, 1680, 10256, 1682.1, 10224, 1687.6, 10192, 1699.7, 10160, 1719.6, 10128, 1746.1, 10096, 1776.4, 10064, 1808, 10032, 1840, 1e4, 1872, 9968, 1904, 9936, 1936, 9904, 1968, 9872, 1999.6, 9840, 2029.9, 9808, 2056.4, 9776, 2076.7, 9744, 2090.5, 9712, 2101.5, 9680, 2115.3, 9648, 2135.6, 9616, 2162.1, 9584, 2192, 9552, 2222.2, 9520, 2250.1, 9488, 2273.8, 9456, 2292.4, 9424, 2305.8, 9392, 2314.1, 9360, 2318.2, 9328, 2320, 9296, 2322.1, 9264, 2327.2, 9232, 2337.6, 9200, 2352, 9168, 2352, 9136, 2352, 9104, 2352, 9072, 2352, 9040, 2352.3, 9008, 2353.8, 8976, 2357.5, 8944, 2364.1, 8912, 2371.9, 8880, 2378.5, 8848, 2382.2, 8816, 2383.7, 8784, 2383.9, 8752, 2383.6, 8720, 2381.9, 8688, 2376.8, 8656, 2366.4, 8624, 2352, 8592, 2337.6, 8560, 2327.2, 8528, 2322.1, 8496, 2320, 8464, 2318.3, 8432, 2314.5, 8400, 2307.9, 8368, 2300.1, 8336, 2293.5, 8304, 2289.8, 8272, 2288.3, 8240, 2288, 8208, 2288, 8176, 2288, 8144, 2288, 8112, 2288, 8080, 2288, 8048, 2288, 8016, 2288, 7984, 2288, 7952, 2288, 7920, 2288, 7888, 2288, 7856, 2288, 7824, 2288.3, 7792, 2289.8, 7760, 2293.5, 7728, 2300.1, 7696, 2307.9, 7664, 2314.5, 7632, 2318.2, 7600, 2319.7, 7568, 2320, 7536, 2320, 7504, 2320, 7472, 2320.4, 7440, 2322.1, 7408, 2327.6, 7376, 2339.3, 7344, 2357.9, 7312, 2380.6, 7280, 2403.9, 7248, 2426, 7216, 2445.9, 7184, 2462.1, 7152.4, 2472.9, 7122.2, 2478.7, 7095.7, 2482.3, 7074.7, 2486.6, 4496, 4944, 4485.7, 4912, 4476.4, 4880, 4469.5, 4848, 4465.8, 4816, 4464.3, 4784, 4463.7, 4752, 4462.2, 4720, 4458.5, 4688, 4451.9, 4656, 4444, 4624, 4437.2, 4592, 4432, 4560, 4426.5, 4528, 4418.2, 4496, 4406.2, 4464, 4391.7, 4432, 4376.3, 4400, 4361.8, 4368, 4349.5, 4336, 4340.1, 4304, 4332.3, 4272, 4324.3, 4240, 4316.1, 4208, 4309.2, 4176, 4304, 4144, 4298.8, 4112, 4292, 4080, 4284.1, 4048, 4277.5, 4016, 4273.4, 3984, 4270.2, 3952, 4264.4, 3920, 4252.3, 3888, 4232.4, 3856, 4205.9, 3824, 4175.7, 3792, 4144.3, 3760, 4114.1, 3728, 4087.6, 3696, 4067.7, 3664, 4055.6, 3632, 4050.1, 3600, 4048.4, 3568, 4048, 3536, 4048, 3504, 4048, 3472, 4048, 3440, 4048, 3408, 4048, 3376, 4048, 3344, 4048, 3312, 4048, 3280, 4048, 3248, 4048, 3216, 4048, 3184, 4048, 3152, 4048, 3120, 4048, 3088, 4048, 3056, 4048, 3024, 4048, 2992, 4048, 2960, 4048, 2928, 4048, 2896, 4048, 2864, 4048, 2832, 4048, 2800, 4048, 2768, 4048, 2736, 4048, 2704, 4048, 2672, 4048, 2640, 4048, 2608, 4048, 2576, 4048, 2544, 4048, 2512, 4048, 2480, 4048, 2448, 4048, 2416.2, 4048.1, 2385.3, 4048.5, 2356.5, 4049.1, 2331, 5661.3, 7960.1, 5640.3, 7970.7, 5613.8, 7978.2, 5583.6, 7982.2, 5552, 7983.7, 5520, 7984, 5488, 7984, 5456, 7984.3, 5424, 7985.8, 5392, 7989.9, 5360, 7998.2, 5328, 8011.5, 5296, 8029.8, 5264, 8051.8, 5232, 8074.2, 5200, 8092.7, 5168, 8104.4, 5136, 8109.9, 5104, 8111.6, 5072, 8112, 5040, 8112, 5008, 8112, 4976, 8112, 4944, 8112, 4912, 8112, 4880, 8112, 4848, 8112, 4816, 8112, 4784, 8112, 4752, 8112, 4720, 8111.6, 4688, 8109.9, 4656, 8104.4, 4624, 8092.3, 4592, 8072.4, 4560, 8045.9, 4528, 8016, 4496.4, 7984, 4466.1, 7952, 4439.6, 7920, 4419.7, 7888, 4407.6, 7856, 4402.1, 7824, 4400.4, 7792, 4400, 7760, 4368, 7728, 4336, 7696, 4304, 7664, 4272, 7632, 4240, 7600, 4208.4, 7568, 4178.1, 7536, 4151.6, 7504, 4131.3, 7472, 4117.5, 7440, 4106.5, 7408, 4092.7, 7376, 4072.4, 7344, 4045.9, 7312, 4015.6, 7280, 3984, 7248, 3952, 7216, 3920, 7184, 3888, 7152, 3856.4, 7120, 3826.1, 7088, 3799.6, 7056, 3779.7, 7024, 3767.6, 6992, 3762.1, 6960, 3760.4, 6928, 3760, 6896, 3760, 6864, 3760, 6832, 3760, 6800, 3760, 6768, 3760, 6736, 3760.3, 6704, 3761.8, 6672, 3765.5, 6640, 3772.1, 6608, 3779.9, 6576, 3786.5, 6544, 3790.3, 6512, 3792, 6480, 3792, 6448, 3792, 6416, 3792, 6384, 3792, 6352, 3792, 6320, 3792, 6288, 3792, 6256, 3792, 6224, 3792, 6192, 3792, 6160, 3792, 6128, 3792, 6096, 3792, 6064, 3792, 6032, 3792, 6e3, 3792, 5968, 3792, 5936, 3792, 5904, 3792, 5872, 3792, 5840, 3792, 5808, 3792, 5776, 3792, 5744, 3792, 5712, 3792, 5680, 3792, 5648, 3792, 5616, 3792, 5584, 3824, 5552, 3856, 5520, 3888, 5488, 3920, 5456, 3952, 5424, 3984, 5392, 4016, 5360, 4048, 5328, 4080, 5296, 4112, 5264, 4144, 5232, 4176, 5200, 4208, 5168.4, 4240, 5138.1, 4272, 5111.6, 4304, 5091.3, 4336, 5077.5, 4368, 5066.8, 4399.6, 5054.4, 4429.9, 5037.9, 4456.4, 5017.9, 4476.3, 4995.6, 4488.8, 4970.8, 6887.2, 8472.8, 6860.4, 8467.6, 6831, 8465, 6799.8, 8464.2, 6768, 8464, 6736, 8464, 6704, 8464, 6672, 8464, 6640, 8464, 6608, 8464, 6576, 8464, 6544, 8432, 6512, 8400, 6480, 8368, 6448, 8336, 6416, 8304, 6384, 8272, 6352, 8240, 6320, 8208, 6288.4, 8176, 6258.1, 8144, 6231.6, 8112, 6211.3, 8080, 6197.9, 8048, 6188.6, 8016.4, 6180.4, 7986.4, 6172.5, 7960.2, 6166.3, 7939.8, 10013.3, 7303.8, 9992.3, 7320.2, 9965.8, 7341.4, 9935.6, 7364.5, 9904, 7388.1, 9872, 7413.5, 9840, 7441.8, 9808, 7472.3, 9776, 7504, 9744, 7536, 9712, 7568, 9680, 7600, 9648, 7632, 9616, 7664, 9584, 7696, 9552, 7728, 9520, 7760, 9488, 7792, 9456, 7824, 9424, 7856, 9392, 7888, 9360, 7889.8, 9328, 7893.8, 9296, 7901.8, 9264, 7913.8, 9232, 7928.7, 9200, 7945.8, 9168, 7965.8, 9136, 7989.8, 9104, 8017.8, 9072, 8048.3, 9040, 8080, 9008, 8112, 8976, 8143.6, 8944, 8173.9, 8912, 8200.8, 8880, 8222.4, 8848, 8240, 8816, 8257.2, 8784, 8277.1, 8752, 8298.5, 8720, 8316.7, 8688, 8328.4, 8656, 8333.9, 8624, 8335.6, 8592, 8336, 8560, 8336, 8528, 8336, 8496, 8336, 8464, 8336, 8432, 8336, 8400, 8336, 8368, 8336, 8336, 8336, 8304, 8336, 8272, 8336.4, 8240, 8338.1, 8208, 8343.2, 8176, 8353.6, 8144, 8368, 8112, 8368, 8080, 8368, 8048, 8368, 8016, 8368, 7984, 8368, 7952, 8373.2, 7920, 8380, 7888, 8387.9, 7856, 8394.5, 7824, 8398.2, 7792, 8399.7, 7760, 8400, 7728, 8400, 7696, 8400, 7664, 8400, 7632, 8400, 7600, 8400, 7568, 8400.4, 7536, 8402.1, 7504, 8407.2, 7472, 8417.6, 7440, 8432, 7408, 8446.4, 7376, 8456.8, 7344, 8461.9, 7312, 8463.6, 7280, 8464, 7248, 8464, 7216, 8464, 7184, 8464, 7152, 8464, 7120, 8464, 10328.8, 4965.2, 10355.6, 4974.5, 10385, 4989.4, 10416, 5008, 10445.9, 5040, 10472.4, 5072, 10492.3, 5104, 10504.4, 5136, 10509.9, 5168, 10511.6, 5200, 10512, 5232, 10512, 5264, 10512, 5296, 10512, 5328, 10512, 5360, 10512, 5392, 10512, 5424, 10512, 5456, 10512, 5488, 10512, 5520, 10512, 5552, 10512, 5584, 10512, 5616, 10512, 5648, 10512, 5680, 10512, 5712, 10512, 5744, 10512, 5776, 10512, 5808, 10512, 5840, 10512, 5872, 10512, 5904, 10512, 5936, 10512, 5968, 10512, 6e3, 10512, 6032, 10512, 6064, 10512, 6096, 10512, 6128, 10512, 6160, 10512, 6192, 10512, 6224, 10512, 6256, 10512, 6288, 10512, 6320, 10512, 6352, 10512, 6384, 10512, 6416, 10512, 6448, 10512, 6480, 10512, 6512, 10512, 6544, 10512, 6576, 10512, 6608, 10512, 6640, 10512, 6672, 10512, 6704, 10512, 6736, 10512, 6768, 10512, 6800, 10512, 6832, 10512, 6864, 10512, 6896, 10512, 6928, 10512, 6960, 10512, 6992, 10512, 7024, 10512, 7055.8, 10512.1, 7086.7, 10512.5, 7115.5, 10513.1, 7141, 9232, 2384, 9264, 2416, 9296, 2448, 9328, 2480, 9360, 2511.7, 9392, 2542.2, 9424, 2570.5, 9456, 2595.9, 9488, 2620.1, 9520, 2645.5, 9552, 2673.8, 9584, 2704.3, 9616, 2736, 9648, 2768, 9680, 2800, 9711.7, 2832, 9742.2, 2864, 9770.5, 2896, 9795.6, 2928, 9818.3, 2960, 9840, 2992, 9861.7, 3024, 9884.4, 3056, 9909.5, 3088, 9937.8, 3120, 9968.3, 3151.7, 1e4, 3182.2, 10032, 3210.5, 10064, 3235.9, 10096, 3260.1, 10128, 3285.5, 10160, 3313.8, 10191.6, 3344.3, 10221.9, 3376, 10248.4, 3408, 10268.7, 3440, 10282.1, 3472, 10291.4, 3504, 10299.7, 3536, 10307.9, 3568, 10314.8, 3600, 10320, 3632, 10325.5, 3664, 10334.2, 3696, 10347.6, 3728, 10366.2, 3760, 10389.9, 3792, 10417.8, 3824, 10448.3, 3856, 10480, 3888, 10512, 3920, 10544, 3952, 10576, 3984, 10608, 4016, 10640, 4048, 10672, 4080, 10704, 4112, 10735.6, 4144, 10765.9, 4176, 10792.4, 4208, 10812.3, 4240, 10824.4, 4272, 10829.9, 4304, 10831.6, 4336, 10832, 4368, 10832, 4400, 10832, 4432, 10832, 4464, 10832, 4496, 10831.7, 4528, 10830.2, 4560, 10826.5, 4592, 10819.6, 4624, 10809.9, 4656, 10797.9, 4688, 10782.1, 4720, 10760.7, 4752, 10733.9, 4784, 10703.6, 4816, 10672, 4848, 10640, 4880, 10608, 4911.6, 10576, 4941.9, 10544, 4968.4, 10512, 4988.3, 10480, 5000.4, 10448, 5005.9, 8848, 10736, 8848, 10704, 8848, 10672, 8848, 10640, 8848, 10608, 8848, 10576, 8848.3, 10544, 8849.8, 10512, 8853.8, 10480, 8861.8, 10448, 8873.4, 10416, 8886.6, 10384, 8898.2, 10352, 8906.5, 10320, 8912.3, 10288, 8918.9, 10256, 8929.9, 10224, 8946.1, 10192, 8966.1, 10160, 8988.4, 10128, 9013.5, 10096, 9041.4, 10064, 9070.2, 10032, 9096.4, 1e4, 9116.3, 9968, 9128.4, 9936, 9133.9, 9904, 9135.6, 9872, 9136, 9840, 9136, 9808, 9136, 9776, 9136, 9744, 9135.6, 9712, 9133.9, 9680, 9128.4, 9648, 9116.7, 9616, 9098.5, 9584, 9077.1, 9552, 9057.2, 9520, 9040, 9488, 9022.4, 9456, 9000.8, 9424, 8973.9, 9392, 8943.6, 9360, 8912, 9328, 8880, 9296, 8848, 9264, 8816, 9232, 8800.5, 9200, 8784, 9168, 8767.5, 9136, 8751.6, 9104, 8734.4, 9072, 8712.8, 9040, 8685.9, 9008, 8655.6, 8976, 8624, 8944, 8592.4, 8912, 8562.1, 8880, 8535.6, 8848, 8515.3, 8816, 8501.5, 8784, 8490.5, 8752, 8476.7, 8720, 8456.4, 8688, 8429.9, 8656, 8399.6, 8624, 8368, 8592, 8336, 8560, 8304, 8528, 8272, 8496, 8240, 8464, 8208, 8432, 8176, 8400, 11559.2, 11416.8, 11532.4, 11411.6, 11503, 11409, 11471.8, 11407.8, 11440, 11405.9, 11408, 11400.4, 11376, 11388.3, 11344, 11368.4, 11312, 11341.9, 11280, 11311.6, 11248, 11280, 11216, 11248, 11184, 11216, 11152, 11184, 11120, 11152, 11088, 11120, 11056, 11088, 11024, 11056, 10992, 11024, 10960, 10992, 10928, 10960, 10896, 10928, 10864, 10896, 10832, 10864, 10800, 10832, 10768, 10800, 10736, 10768.4, 10704, 10738.1, 10672, 10711.6, 10640, 10691.7, 10608, 10679.2, 10576, 10672, 10544, 10664.8, 10512, 10652.3, 10480, 10632.4, 10448, 10606.2, 10416, 10577.8, 10384, 10551.6, 10352, 10531.7, 10320, 10519.3, 10288, 10512.4, 10256, 10506.9, 10224, 10500, 10192, 10492.1, 10160, 10485.5, 10128, 10481.8, 10096, 10480.3, 10064, 10480, 10032, 10480, 1e4, 10497.6, 9968, 10519.2, 9936, 10546.1, 9904, 10576, 9872, 10605.9, 9840, 10632.4, 9808, 10652.3, 9776, 10664.4, 9744, 10669.9, 9712, 10671.6, 9680, 10672, 9648, 10672, 9616, 10672, 9584, 10672, 9552, 10672.3, 9520, 10673.8, 9488, 10677.8, 9456, 10685.8, 9424, 10697.5, 9392, 10710.9, 9360, 10724, 9328, 10736, 9296, 10768, 9264, 10800, 9232, 10800, 9200, 10800, 9168, 10800, 9136, 10800, 9104, 10800, 9072, 10800, 9040, 10800, 9008, 10800, 8976, 10800, 8944, 10792.8, 8912, 10780.4, 8880, 10760.8, 1063.2, 920.8, 1036.4, 916, 1007, 914.8, 975.8, 918, 944, 925.8, 912, 937.4, 880, 950.6, 848, 962.2, 816, 970.2, 784, 974.2, 752, 975.7, 720, 976, 688, 976, 656, 976, 624, 976.4, 592, 978.1, 560, 983.2, 528, 993.6, 496, 1008, 464, 1008, 432, 1008, 400, 1008, 368, 1008, 336, 1008, 304, 1008, 272, 1008, 240, 1008, 208, 1008, 176, 1008, 144, 1008, 112.2, 1008, 81, 1008.1, 51.6, 1008.5, 24.8, 1009.1, 12775.2, 1189.7, 12748.4, 1180.1, 12719, 1171.8, 12687.8, 1164.2, 12656, 1156.3, 12624, 1148.1, 12592, 1141.5, 12560, 1137.8, 12528, 1136.3, 12496, 1136, 12464, 1136, 12432, 1136, 12400, 1136, 12368, 1136, 12336, 1136, 12304, 1121.6, 12272, 1111.2, 12240, 1106.1, 12208, 1104.4, 12176, 1104, 12144, 1104, 12112, 1104, 12080, 1104, 12048, 1104, 12016, 1104, 11984, 1104, 11952, 1104, 11920, 1104, 11888, 1104.4, 11856, 1106.1, 11824, 1111.6, 11792, 1123.7, 11760, 1143.6, 11728, 1170.1, 11696.4, 1199.9, 11666.2, 1229.2, 11639.7, 1254, 11618.7, 1271.9, 12775.2, 11680.6, 12748.4, 11657.7, 12719, 11630.5, 12687.8, 11601.8, 12656, 11575.6, 12624, 11555.7, 12592, 11543.6, 12560, 11538.1, 12528, 11536.4, 12496, 11536, 12464, 11536, 12432, 11536, 12400, 11536, 12368, 11536, 12336, 11536, 12304, 11536, 12272, 11536, 12240, 11536, 12208, 11536, 12176, 11536, 12144, 11536, 12112, 11536, 12080, 11535.6, 12048, 11533.9, 12016, 11528.4, 11984, 11516.3, 11952, 11496.8, 11920, 11472, 11888, 11447.2, 11856, 11427.7, 11824.2, 11415.8, 11793, 11411.2, 11763.6, 11412, 11736.8, 11416.8, 10919.2, 6360.8, 10892.4, 6355.6, 10863, 6353, 10831.8, 6352.2, 10800, 6352, 10768, 6352, 10736, 6352, 10704, 6352, 10672, 6352, 10640, 6352, 10608, 6352, 10576, 6352, 10544, 6352, 6938.9, 3471.8, 7054.6, 4328.1, 7244.1, 5022, 7194.1, 5771.9, 6900.4, 6663.7, 6928, 3472, 6926.3, 3440, 6922.5, 3408, 6915.6, 3376, 6906.3, 3344, 6896, 3312, 6885.7, 3280, 6876.4, 3248, 6869.5, 3216, 6865.8, 3184, 6864.3, 3152, 6864, 3120, 6864, 3088, 6864, 3056, 6864, 3024, 6864, 2992, 6864, 2960, 6864, 2928, 6864, 2896, 6864, 2864, 6863.7, 2832, 6862.2, 2800, 6858.5, 2768, 6851.9, 2736, 6844.1, 2704, 6837.5, 2672, 6833.7, 2640, 6832, 2608, 7056, 4336, 7050.8, 4304, 7044, 4272, 7036.1, 4240, 7029.5, 4208, 7025.8, 4176, 7024.3, 4144, 7024, 4112, 7024, 4080, 7023.7, 4048, 7022.2, 4016, 7018.5, 3984, 7011.9, 3952, 7003.7, 3920, 6995.8, 3888, 6988.2, 3856, 6980.3, 3824, 6972.1, 3792, 6965.2, 3760, 6960, 3728, 6954.8, 3696, 6948, 3664, 6940.1, 3632, 6933.5, 3600, 6929.8, 3568, 6928.3, 3536, 6928, 3504, 7248, 5008, 7237.3, 4976, 7226.7, 4944, 7216, 4912, 7205.3, 4880, 7194.6, 4848, 7183.7, 4816, 7171.9, 4784, 7158.9, 4752, 7145.1, 4720, 7132.1, 4688, 7120.3, 4656, 7109.4, 4624, 7098.7, 4592, 7088, 4560, 7077.7, 4528, 7068.4, 4496, 7061.5, 4464, 7057.8, 4432, 7056.3, 4400, 7056, 4368, 7184, 5776, 7200.2, 5744, 7214.6, 5712, 7227.7, 5680, 7241.1, 5648, 7254.6, 5616, 7266.5, 5584, 7275.9, 5552, 7283.7, 5520, 7291.7, 5488, 7299.9, 5456, 7306.5, 5424, 7310.2, 5392, 7311.7, 5360, 7312, 5328, 7312, 5296, 7312, 5264, 7311.7, 5232, 7310.2, 5200, 7306.5, 5168, 7299.6, 5136, 7290, 5104, 7278.2, 5072, 7264.2, 5040, 6896, 6672, 6896, 6640, 6896.3, 6608, 6897.8, 6576, 6901.5, 6544, 6908.1, 6512, 6915.9, 6480, 6922.5, 6448, 6926.6, 6416, 6929.4, 6384, 6933.5, 6352, 6940.1, 6320, 6948.3, 6288, 6956.2, 6256, 6963.8, 6224, 6972.1, 6192, 6981.7, 6160, 6992.3, 6128, 7004.1, 6096, 7017.5, 6064, 7032.6, 6032, 7049.5, 6e3, 7068.1, 5968, 7088, 5936, 7108, 5904, 7126.9, 5872, 7145.1, 5840, 7164, 5808, 7281.5, 6826.3, 7264, 6842.5, 7241.4, 6865, 7214.1, 6888.9, 7183.6, 6908.4, 7152, 6920.4, 7120, 6925.8, 7088, 6927.2, 7056, 6925.8, 7024, 6920.4, 6992.4, 6908.3, 6962.1, 6888.4, 6935.6, 6861.9, 6915.7, 6831.6, 6903.6, 6800, 6898.1, 6768, 6896.4, 6736, 6896, 6704, 7122.1, 8432, 7127.6, 8400, 7139.7, 8368, 7159.2, 8336, 7184, 8304, 7208.8, 8272, 7228.3, 8240, 7240.4, 8208, 7246.2, 8176, 7249.8, 8144, 7255.6, 8112, 7267.3, 8080, 7285.8, 8048, 7308.2, 8016, 7330.2, 7984, 7348.5, 7952, 7361.8, 7920, 7370.1, 7888, 7374.2, 7856, 7375.7, 7824, 7376, 7792, 7376, 7760, 7376, 7728, 7376, 7696, 7376, 7664, 7376, 7632, 7376, 7600, 7376, 7568, 7376.3, 7536, 7377.8, 7504, 7381.5, 7472, 7388.1, 7440, 7395.9, 7408, 7402.5, 7376, 7406.2, 7344, 7407.7, 7312, 7408, 7280, 7408, 7248, 7408, 7216, 7408, 7184, 7408, 7152, 7408, 7120, 7408, 7088, 7408, 7056, 7408, 7024, 7407.7, 6992, 7406.2, 6960, 7402.5, 6928, 7395.9, 6896, 7388, 6864, 7381.2, 6832, 7376, 6800, 6800, 2576, 6800, 2544, 6800, 2512, 5633.6, 2832, 5623.2, 2864, 5618.1, 2896, 5616.4, 2928, 5616, 2960, 5616, 2992, 5616, 3024, 5616, 3056, 5616, 3088, 5616, 3120, 5616, 3152, 5616, 3184, 5616, 3216, 5615.7, 3248, 5614.2, 3280, 5610.5, 3312, 5603.6, 3344, 5594.3, 3376, 5584, 3408, 5573.7, 3440, 5564.4, 3472, 5557.5, 3504, 5553.8, 3536, 5552.3, 3568, 5552, 3600, 5552, 3632, 5552, 3664, 5552, 3696, 5552, 3728, 5552, 3760, 5552.4, 3792, 5554.1, 3824, 5559.6, 3856, 5571.7, 3888, 5591.6, 3920, 5618.1, 3951.7, 5648.4, 3982.2, 5680, 4010.5, 5712, 4035.9, 5744, 4060.1, 5776, 4085.5, 5808, 4113.8, 5840, 4144.3, 5871.6, 4176, 5901.9, 4208, 5928.4, 4240, 5948.3, 4272, 5960.8, 4304, 5968, 4336, 5975.2, 4368, 5987.7, 4399.6, 6007.6, 4429.9, 6033.9, 4456.6, 6063.3, 4477.4, 6092.4, 4492, 6119.2, 4502.7, 6771.4, 2579.4, 6744.8, 2584.8, 10544, 5930.9, 10575.8, 5924.2, 10607, 5917.1, 10636.4, 5913.1, 10663.2, 5914.5, 4080, 2768, 4019.4, 3393.9, 3992.8, 3409.9, 11096.8, 6378.3, 11123.6, 6394.9, 11153, 6419.1, 11184, 6448, 11216, 6480, 11248, 6512, 11279.6, 6544, 11309.9, 6576, 11336.4, 6608, 11356.3, 6640, 11368.4, 6672, 11373.9, 6704, 11375.6, 6736, 11376, 6768, 11376, 6800, 11376.2, 6831.8, 11377, 6863, 11379.6, 6892.4, 11384.8, 6919.2, 5678.9, 7778.8, 5679.5, 7754.6, 5679.9, 7726.4, 5680, 7695.7, 5680, 7664, 5680, 7632, 5680, 7600, 5680, 7568, 5680, 7536, 5680, 7504, 5680, 7472, 5680, 7440, 5680.4, 7408, 5682.1, 7376, 5687.6, 7344, 5699.7, 7312, 5719.6, 7280, 5746.1, 7248, 5776.4, 7216, 5808, 7184.4, 5840, 7154.1, 5872, 7127.3, 5903.8, 7106.1, 5935, 7091.1, 5964.4, 7081.3, 5991.2, 7075.5, 11216, 6448, 11248, 6448, 11280, 6448, 11312, 6447.6, 11344, 6445.9, 11376, 6440.4, 11408, 6428.7, 11440, 6410.1, 11472, 6387.4, 11504, 6363.7, 11535.6, 6339.9, 11565.9, 6314.5, 11592.4, 6286.2, 11612.7, 6255.7, 11626.5, 6224, 11637.3, 6192.6, 11650.3, 6163.1, 11668, 6138.9, 11689.3, 6122.3, 6544, 8493.9, 6512, 8520.4, 6480, 8540.7, 6448, 8554.5, 6416, 8565.5, 6384, 8579.3, 6352, 8599.6, 6320.2, 8625.9, 6289, 8655.3, 6259.6, 8684.4, 6232.8, 8711.2, 8997.7, 10768, 9020.4, 10736, 9045.5, 10704, 9073.8, 10672, 9104.3, 10640, 9136, 10608, 9168, 10576, 9200, 10544, 9207.8, 10535.2, 9202.1, 10576, 9207.6, 10608, 9219.7, 10640, 9239.2, 10672, 9264, 10704, 9264, 10736, 9264, 10768, 9290.8, 10832, 9316, 10864, 9340.1, 10896, 9365.5, 10928, 9393.8, 10960, 9424.3, 10992, 9456, 11024, 9488, 11056, 9520, 11088, 9688.8, 11114.3, 9715.6, 11130.9, 9745, 11155.1, 9776.2, 11184.6, 9808, 11216, 9840, 11247.6, 9872, 11277.9, 9904, 11304.4, 9936, 11324.3, 9968, 11336.4, 9999.8, 11342.1, 10031, 11344.7, 10060.4, 11347.6, 10087.2, 11352.8, 8349.3, 10755.9, 8328.3, 10769.4, 8301.8, 10782.9, 8271.6, 10792.8, 8240, 10797.9, 8208, 10799.6, 8176, 10799.6, 8144, 10797.9, 8112, 10792.4, 8080, 10780.3, 8048, 10760.4, 8016, 10733.9, 7984, 10703.6, 7952, 10672, 7920, 10640, 7888, 10608.4, 7856, 10578.1, 7824, 10551.6, 7792, 10531.7, 7760, 10519.6, 7728, 10513.8, 7696, 10510.3, 7664.2, 10505, 7633, 10495.5, 7603.6, 10483.2, 7576.8, 10472.2, 3824, 6480, 3855.8, 6480.2, 3887, 6481, 3916.4, 6483.6, 3943.2, 6488.8, 4080, 5232, 4048, 5200, 4016, 5168, 3984, 5136, 3952, 5104, 3920, 5072, 3888, 5040, 3856, 5008, 3824, 4976, 3792.3, 4944, 3761.8, 4912, 3733.9, 4880, 3710.2, 4848, 3691.5, 4816, 3677.8, 4784, 3667.8, 4752, 3658.5, 4720, 3646.8, 4688, 3632, 4656, 3617.5, 4624, 3607.1, 4592.6, 3601, 4563.1, 3596.8, 4538.9, 3591.2, 4522.3, 3495.2, 4522.3, 3468.4, 4538.9, 3439, 4563.1, 3407.8, 4592.6, 3376, 4624, 3344, 4655.6, 3312, 4685.9, 3280, 4712.4, 3248, 4732.3, 3216, 4744.4, 3184.2, 4750.1, 3153, 4752.7, 3123.6, 4755.6, 3096.8, 4760.8, 3728, 6761.1, 3696, 6782.1, 3664, 6798.2, 3632, 6811.7, 3600, 6825.1, 3568, 6838.5, 3536, 6850.2, 3504, 6858.2, 3472, 6862.2, 3440, 6863.7, 3408, 6864, 3376, 6864, 3344, 6864, 3312, 6832, 3280, 6800, 3248, 6768, 3216, 6736, 3184, 6704, 3152, 6672, 4432, 7728, 4464, 7696, 4496, 7664, 4528, 7632, 4559.8, 7600.6, 4591, 7571.1, 4620.4, 7546.9, 4647.2, 7530.3, 4528, 8048, 4528, 8080, 4528, 8112, 4528, 8144, 4528, 8176, 4528, 8208, 4528, 8240, 4528, 8272, 4528, 8304, 4528, 8336, 4528, 8368, 4528, 8400, 4528, 8432, 4528, 8464, 8784, 9232, 8752, 9232.4, 8720, 9234.1, 8688, 9239.6, 8656, 9251.7, 8624, 9271.6, 8592, 9298.1, 8560, 9328.4, 8528, 9360, 8496.4, 9392, 8466.1, 9424, 8439.6, 9456, 8419.7, 9488, 8407.6, 9520, 8402.1, 9552, 8400.2, 9583.8, 8399, 9615, 8396.4, 9644.4, 8391.2, 9671.2, 3368.7, 6896, 3388, 6928, 3398.2, 6960, 3398.2, 6992, 3387.9, 7024, 3368.3, 7056, 3341.9, 7088, 3311.6, 7119.7, 3280, 7150.2, 3248, 7178.5, 3216, 7203.9, 3184, 7228.1, 3152, 7253.5, 3120, 7281.8, 3088, 7312.3, 3056, 7344, 3024, 7376, 2992, 7408, 2960, 7440, 2928, 7472, 2896, 7504, 2864, 7536, 2832, 7568, 2800.2, 7599.8, 2769, 7631, 2739.6, 7660.4, 2712.8, 7687.2, 7984, 8336, 7984, 8304, 7984, 8272, 7984.2, 8240.6, 7985, 8211.1, 7987.6, 8186.9, 7992.8, 8170.3, 4496, 8465.7, 4464, 8469.5, 4432, 8476.4, 4400, 8486, 4368, 8497.8, 4336, 8511.8, 4304, 8527.7, 4272, 8542.4, 4240, 8552.8, 4208, 8557.9, 4176, 8559.6, 4144, 8560, 4112, 8560, 4080, 8560, 4048, 8560, 4016, 8560, 3984, 8560.4, 3952, 8562.1, 3920, 8567.6, 3888, 8579.7, 3856, 8599.6, 3824, 8626.1, 3792, 8656, 3760, 8685.9, 3728, 8712.4, 3696, 8732.3, 3664, 8744.8, 3632, 8752, 3600, 8758.9, 3568, 8769.5, 3536, 8784, 3538.1, 8816, 3543.2, 8848, 3553.6, 8880, 3568, 8912, 3582.4, 8944, 3592.8, 8976, 3597.9, 9008, 3599.7, 9040, 3600.3, 9072, 3602.1, 9104, 3607.6, 9136, 3619.7, 9168, 3639.6, 9200, 3666.1, 9232, 3696.4, 9264, 3728, 9296, 3760, 9328, 3792, 9360, 3824, 9392, 3856, 9424, 3888, 9456, 3920, 9488, 3952, 9520, 3984, 9552, 4016, 9567.5, 4048, 9584, 4072.2, 9608.2, 4176, 9616, 4208, 9648, 4240, 9680, 4272, 9712, 4304, 9744, 4336, 9776, 4368, 9808, 4400, 9840, 4431.6, 9872, 4461.9, 9904, 4488.4, 9936, 4508.3, 9968, 4520.4, 1e4, 4525.9, 10032, 4527.6, 10064, 4528.2, 10095.8, 4529, 10127, 4531.6, 10156.4, 4536.8, 10183.2, 3952, 9569.6, 3920, 9591.2, 3888, 9618.1, 3856, 9648.4, 3824, 9680, 3792, 9712, 3760, 9744, 3728, 9776, 3696, 9808, 3664, 9840, 3632.4, 9872, 3602.1, 9904, 3575.6, 9936, 3555.3, 9968, 3541.5, 1e4, 3530.5, 10032, 3516.7, 10064, 3496.4, 10096, 3470.2, 10128, 3441.8, 10160, 3415.6, 10192, 3395.7, 10224, 3383.6, 10256, 3378.1, 10288, 3376.4, 10320, 3376, 10352, 3376, 10384, 3376, 10416, 3376, 10448, 3376, 10480, 3376, 10512, 3344, 10512, 3312, 10512, 3280, 10512, 3248, 10512, 3216, 10512, 3184, 10512, 3152, 10512, 3120, 10512, 3088, 10512, 3056, 10512, 3024, 10512, 2992, 10511.6, 2960, 10509.9, 2928, 10504.4, 2896, 10492.3, 2864, 10472.4, 2832, 10445.9, 2800, 10415.6, 2768, 10384, 2736, 10352, 2704, 10320, 2672, 10288, 2640, 10256, 2636.6, 10234.3, 2631.2, 10218.3, 2672, 10320, 2672, 10352, 2672, 10384, 2672, 10416, 2672, 10448, 2672, 10480, 2672, 10512, 2672, 10544, 2672, 10576, 2672, 10608, 2672, 10640, 2672, 10672, 2672, 10704, 2672, 10736, 2672, 10768, 2672, 10800, 2672, 10832, 2672, 10864, 2672, 10896, 2672.3, 10928, 2673.7, 10960, 2677.3, 10991.8, 2683, 11023, 2688.3, 11052.4, 2690.1, 11079.2, 1936, 1136, 1937.7, 1168, 1941.5, 1200, 1948.4, 1232, 1957.7, 1264, 1968, 1296, 1978.3, 1328, 1988, 1360, 1996.6, 1392, 2005.9, 1424, 2019.2, 1455.8, 2038.5, 1487, 2062.5, 1516.4, 2087.6, 1543.2, 2504.9, 1072.6, 2525.4, 1043.1, 2540, 1018.9, 2550.7, 1002.3, 6119.2, 8728.8, 6092.4, 8723.7, 6063, 8721.4, 6031.8, 8722.3, 6e3, 8727.6, 5968, 8739.7, 5936, 8759.6, 5904.4, 8786.1, 5874.1, 8816.4, 5847.7, 8848, 5828.1, 8880, 5817.8, 8912, 5817.8, 8944, 5828.1, 8976, 5847.7, 9007.6, 5874.1, 9037.9, 5904.4, 9064.8, 5936, 9086.4, 5968, 9104, 6e3, 9121.6, 6032, 9143.2, 6064, 9170.1, 6096, 9200.4, 6127.6, 9232, 6157.9, 9264, 6184.4, 9296, 6204.3, 9328, 6216.4, 9360, 6221.9, 9392, 6223.6, 9424, 6224, 9456, 6224, 9488, 6224, 9520, 6224, 9552, 6224, 9584, 6224, 9616, 6224, 9648, 6224, 9680, 6224, 9712, 6224, 9744, 6224, 9776, 6253.9, 9808, 6280.6, 9839.8, 6301.4, 9871, 6316, 9900.4, 6326.7, 9927.2, 7059.2, 2634.3, 7064.1, 2650.9, 7075.8, 2675.1, 7095.6, 2704.6, 7122.1, 2736, 7152.4, 2768, 7184, 2800, 7216, 2832, 7248, 2864, 7280, 2896, 7312, 2927.6, 7344, 2957.9, 7376, 2984.4, 7408, 3004.3, 7440, 3016.4, 7472, 3021.9, 7504, 3023.6, 7536, 3024, 7568, 3024, 7600, 3024, 7632, 3024, 7664, 3024, 7696, 3024.3, 7728, 3025.8, 7760, 3029.5, 7792, 3036.4, 7823.8, 3045.9, 7855, 3057.1, 7884.4, 3070.3, 7911.2, 3086.1, 8088.8, 3096.8, 8115.6, 3091.7, 8145, 3089.4, 8176.2, 3090.3, 8208, 3095.6, 8240, 3107.7, 8271.6, 3127.6, 8301.9, 3154.1, 8328.4, 3184.4, 8348.3, 3216, 8360.4, 3248, 8365.9, 3280, 8367.6, 3312, 8368, 3344, 8368, 3376, 8368, 3408, 8368, 3440, 8368, 3472, 8368, 3504, 8368, 3536, 8367.7, 3568, 8366.2, 3600, 8362.2, 3632, 8354.2, 3664, 8342.8, 3695.8, 8330.5, 3727, 8321.4, 3756.4, 8318.3, 3783.2, 10288, 1712, 10288, 1744, 10288, 1776, 10288, 1808, 10288, 1840, 10288, 1872, 10288, 1904, 10288, 1936, 10288, 1968, 10288.4, 2e3, 10290.1, 2032, 10295.6, 2064, 10307.7, 2096, 10327.2, 2128, 10352, 2160, 10377.1, 2192, 10398.5, 2223.6, 10415.8, 2254.1, 10432.5, 2281.4, 10451.6, 2304, 10473.3, 2321.5, 4225.6, 2160, 4247.2, 2128, 4274.1, 2096, 4304.4, 2064, 4336, 2032, 4368, 2e3, 4400, 1968, 4432, 1936, 4464, 1904, 4496, 1872, 4528, 1840, 4560, 1808, 4592, 1776.4, 4624, 1746.1, 4656, 1719.6, 4688, 1699.3, 4720, 1685.5, 4752, 1674.5, 4784, 1660.7, 4816, 1640.4, 4848, 1613.9, 4880, 1583.6, 4912, 1552, 4944, 1520, 4976, 1488, 5008, 1456, 5040, 1424, 5072, 1392, 5104, 1360, 9296, 10720.5, 10039.2, 10448, 10051.7, 10416, 10071.6, 10384, 10098.1, 10352, 10128.4, 10320, 10160, 10288, 10192, 10256, 10224, 10224, 10255.6, 10192, 10285.9, 10160, 10312.4, 10128, 10332.3, 10096, 10344.4, 10064, 10349.9, 10032, 10351.6, 1e4, 10352, 9968, 10352, 9936, 10352, 9904, 10352, 9872, 10352, 9840, 10352, 9808, 10352, 9776, 10352, 9744, 10352, 9712, 10352, 9680, 10352, 9648, 10352, 9616, 10352, 9584, 10352, 9552, 10352, 9520, 10352, 9488, 10512, 1424, 10480, 1392, 10448.4, 1360, 10418.1, 1328, 10391.2, 1296, 10369.6, 1264, 10352, 1232, 10334.4, 1200, 10312.8, 1168, 10285.9, 1136, 10255.6, 1104, 10224, 1072, 10192, 1040, 10160, 1008, 10128, 976.4, 10096, 946.1, 10064, 919.3, 10032.2, 898.1, 10001, 883.1, 9971.6, 873.3, 9944.8, 867.5, 9831.2, 874.3, 9804.4, 890.9, 9775, 915.1, 9743.8, 944.2, 9712, 974, 9680, 1000.8, 9648, 1022.4, 9616, 1040, 9584, 1057.6, 9552, 1079.2, 9520, 1106.1, 9488, 1136, 9456, 1165.9, 9424, 1192.4, 9392, 1212.3, 9360, 1224.4, 9328, 1229.9, 9296, 1231.6, 9264, 1232, 9232, 1232, 9200.2, 1232.2, 9169, 1233, 9139.6, 1235.6, 9112.8, 1240.8, 12352.5, 1168, 12368.4, 1200, 12385.6, 1232, 12406.9, 1264, 12432, 1296, 12456.8, 1328, 12476.3, 1360, 12488.4, 1392, 12494.2, 1424, 12497.8, 1456, 12503.6, 1488, 12515.3, 1520, 12533.5, 1552, 12554.5, 1584, 12572.7, 1616, 12584.4, 1648, 12590.2, 1680, 12593.4, 1712, 12597.5, 1744, 12604.1, 1776, 12611.9, 1808, 12618.5, 1840, 12622.2, 1872, 12623.7, 1904, 12624, 1936, 12624, 1968, 12624, 2e3, 12624, 2032, 12624, 2064, 12624, 2096, 12624, 2128, 12624, 2160, 12624, 2192, 12623.6, 2224, 12621.9, 2256, 12616.4, 2288, 12604.7, 2320, 12586.5, 2352, 12565.5, 2384, 12547.3, 2416, 12535.6, 2448, 12530.1, 2480, 12528, 2512, 12525.9, 2544, 12520.4, 2576, 12508.3, 2607.6, 12488.4, 2637.9, 12461.9, 2664.4, 12431.6, 2684.3, 12400, 2696.4, 12368, 2701.9, 12336, 2703.6, 12304, 2704, 5200, 16, 5168, 16, 5136, 16, 5104, 16, 5072, 16, 5040, 16, 5008, 16, 4976, 16, 4944, 16, 4912, 16, 4880, 16, 4848, 16, 4816, 16.4, 4784, 18.1, 4752, 23.6, 4720, 35.7, 4688, 55.6, 4656, 82.1, 4624, 112.4, 4592, 144, 4560.4, 176, 4530.1, 208, 4503.6, 240, 4483.7, 272, 4471.6, 304, 4466.1, 336, 4464.4, 368, 4464, 400, 4464, 432, 4464, 464, 4464, 496, 4464, 528, 4464, 560, 4464, 592, 4464, 624, 4464, 656, 4464, 688, 4464.4, 720, 4466.1, 752, 4471.2, 784, 4481.6, 816, 4496, 848, 4510.5, 880, 4521.1, 912, 4528, 944, 4535.2, 976, 4547.7, 1008, 4567.6, 1040, 4594.1, 1072, 4624.4, 1104, 4656, 1136, 4688, 1168, 4720, 1200, 4752, 1232, 4784, 1263.6, 4816, 1293.9, 4848, 1320.4, 4880, 1340.3, 4912, 1352.4, 4944, 1357.9, 4976, 1359.6, 5008, 1360, 5040, 1360, 5072, 1360, 2978.8, 12792.8, 2954.6, 12787.6, 2926.4, 12785, 2895.7, 12784.2, 2864, 12784, 2832, 12783.6, 2800, 12781.9, 2768, 12776.4, 2736, 12764.3, 2704, 12744.4, 2672, 12717.9, 2640, 12687.6, 2608.4, 12656, 2578.1, 12624, 2551.6, 12592, 2531.7, 12560, 2519.6, 12528, 2514.1, 12496, 2512.4, 12464, 2512, 12432, 2512, 12400, 2512, 12368, 2512, 12336, 2512, 12304, 2512, 12272, 2512, 12240, 2512, 12208, 2512, 12176, 2512, 12144, 2512, 12112, 2512, 12080, 2511.6, 12048, 2509.9, 12016, 2504.8, 11984, 2494.4, 11952, 2480, 11920, 2465.6, 11888, 2455.2, 11856, 2450.1, 11824, 2448.4, 11792, 2448, 11760, 2448, 11728, 2448, 11696, 2448, 11664, 2447.6, 11632, 2445.9, 11600, 2440.8, 11568, 2430.4, 11536, 2416, 11504, 2401.6, 11472, 2391.2, 11440, 2386.1, 11408, 2384.8, 11376, 2386.2, 11344, 2391.6, 11312, 2403.7, 11280, 2423.6, 11248, 2449.8, 11216, 2478.4, 11184.6, 2505.5, 11155.1, 2528, 11130.9, 2545.5, 11114.3, 4158.4, 9601.6, 4136.8, 9591.2, 4109.9, 9586.1, 4079.6, 9584.4, 9413.3, 7920, 9434.3, 7952, 9453.9, 7984, 9470.1, 8016, 9480.8, 8048, 9486.2, 8080, 9489.4, 8112, 9493.5, 8144, 9500.1, 8176, 9507.9, 8208, 9514.5, 8240, 9518.3, 8272, 9520, 8304, 9522.1, 8336, 9527.6, 8368, 9539.7, 8400, 9559.6, 8432, 9586.1, 8464, 9616.4, 8496, 9648, 8528, 9680, 8560, 9712, 8592, 9744, 8624, 9776, 8656, 9807.7, 8688, 9838.2, 8720, 9866.5, 8752, 9891.9, 8784, 9916.1, 8816, 9941.5, 8848, 9969.8, 8880, 10000.3, 8912, 10032, 8944, 10064, 8976, 10096, 9008, 10128, 9040, 10160, 9072, 10192, 9104, 10224, 9136, 10255.6, 9168, 10285.9, 9200, 10312.4, 9232, 10332.3, 9264, 10344.4, 9296, 10349.9, 9328, 10351.6, 9360, 10352, 9392, 10352, 9424, 10352, 9456, 7622, 5796, 7408, 6785.2, 7440, 6773.1, 7472, 6762.5, 7504, 6748.7, 7536, 6728.4, 7568, 6701.9, 7599.6, 6671.6, 7629.9, 6640, 7656.4, 6608, 7676.7, 6576, 7690.5, 6544, 7701.5, 6512, 7714.9, 6480, 7733.4, 6448, 7754.1, 6416, 7770.6, 6384, 7776.8, 6352, 7770.2, 6320, 7752, 6288, 7726.2, 6256, 7697.7, 6224, 7671.2, 6192, 7649.6, 6160, 7632, 6128, 7614.8, 6096, 7594.9, 6064, 7573.5, 6032, 7555.3, 6e3, 7544, 5968, 7540.2, 5936, 7543.9, 5904.2, 7555.1, 5873.3, 7573.4, 5844.5, 7596.6, 5819, 1286, 6564, 3169.2, 6640, 3189.5, 6608, 3212.6, 6576, 3236.3, 6544, 3259.8, 6512, 3283.7, 6480, 3307.9, 6448, 3330.2, 6416, 3348.5, 6384, 3361.8, 6352, 3370.1, 6320, 3374.2, 6288, 3375.7, 6256, 3376, 6224, 3376, 6192, 3376, 6160, 3376, 6128, 3376, 6096, 3376, 6064, 3376, 6032, 3376, 6e3, 3376, 5968, 3376, 5936, 3375.6, 5904, 3373.9, 5872, 3368.4, 5840, 3356.3, 5808, 3336.4, 5776, 3309.9, 5744, 3279.6, 5712, 3248, 5680, 3216, 5648, 3184, 5616, 3152, 5584, 3120, 5552, 3088, 5520, 3056, 5488, 3024, 5456, 2992, 5424, 2960, 5392, 2928, 5360, 2896, 5328, 2864, 5296, 2832, 5264.4, 2800, 5234.1, 2768, 5207.6, 2736, 5187.7, 2704, 5175.6, 2672, 5170.1, 2640, 5168.4, 2608, 5168, 2576, 5168, 2544, 5168, 2512, 5168, 2480, 5168, 2448, 5168, 2416, 5167.7, 2384, 5166.2, 2352, 5162.5, 2320, 5155.9, 2288, 5148.1, 2256, 5141.5, 2224, 5138.1, 2192, 5138.5, 2160, 5143.7, 2128, 5155.7, 2096, 5175.6, 2064, 5202.1, 2032, 5232, 2e3, 5262.2, 1968, 5290.2, 1936, 5314.2, 1904, 5334.6, 1872, 5353.4, 1840, 5373.8, 1808, 5397.8, 1776, 5425.8, 1744, 5456.3, 1712, 5488, 1680.4, 5520, 1650.1, 5552, 1623.6, 5584, 1603.7, 5616, 1591.6, 5648, 1586.1, 5680, 1584.4, 5712, 1584, 5744, 1584, 5776, 1584, 5808, 1584, 5840, 1584, 5872, 1584, 5904, 1584, 5936, 1584, 5968, 1583.6, 6e3, 1581.9, 6032, 1576.8, 6064, 1566.4, 6096, 1552, 6128, 1537.6, 6160, 1527.2, 6192, 1521.7, 6224, 1518.2, 6256, 1512.4, 6288, 1500.3, 6320, 1480.4, 6351.7, 1453.9, 6382.2, 1423.6, 6410.2, 1392, 6434.2, 1360.4, 6454.6, 1330.1, 6473.4, 1303.9, 6493.3, 1285.1, 6515, 1276.6, 6535.8, 1278.2, 6552.2, 326, 3172, 481.6, 1040, 471.2, 1072, 466.1, 1104, 464.4, 1136, 464, 1168, 464, 1200, 464, 1232, 464, 1264, 464, 1296, 464, 1328, 464, 1360, 464, 1392, 464, 1424, 464, 1456, 464, 1488, 463.6, 1520, 461.9, 1552, 456.4, 1584, 444.7, 1616, 426.5, 1648, 405.5, 1680, 387.7, 1712, 377.3, 1744, 375.6, 1776, 380.4, 1808, 388, 1840, 394.5, 1872, 398.2, 1904, 399.7, 1936, 400, 1968, 400, 2e3, 400, 2032, 400, 2064, 400, 2096, 400, 2128, 400, 2160, 400, 2192, 400, 2224, 400, 2256, 399.6, 2288, 397.9, 2320, 392.4, 2352, 380.3, 2384, 360.8, 2416, 336, 2448, 311.2, 2480, 291.7, 2512, 279.6, 2544, 274.1, 2576, 272.4, 2608, 272, 2640, 272, 2672, 271.7, 2704, 270.2, 2736, 266.1, 2768, 257.8, 2800, 244.8, 2832, 227.9, 2864, 209.8, 2896, 193.9, 2928, 183.3, 2960, 178.5, 2992, 178.5, 3024, 183.7, 3056, 195.7, 3087.6, 215.5, 3117.7, 241.5, 3143.6, 270.1, 3161.6, 298.5, 3170.2, 5958, 356, 5232, 18.1, 5264, 23.6, 5296, 35.7, 5328, 55.6, 5360, 82.1, 5392, 112.4, 5424, 144, 5456, 176, 5488, 208, 5520, 240, 5552, 271.6, 5584, 301.9, 5616, 328.4, 5648, 348.3, 5680, 360.4, 5712, 365.9, 5744, 367.6, 5776, 368, 5808, 368, 5839.9, 367.9, 5871.3, 367.2, 5901.7, 365.3, 5930.5, 361.4, 12230, 3748, 12304, 2736, 12304, 2768, 12304, 2800, 12304, 2832, 12304, 2864, 12304, 2896, 12304, 2928, 12304, 2960, 12304, 2992, 12304, 3024, 12304, 3056, 12304, 3088, 12304, 3120, 12304, 3152, 12304, 3184, 12304, 3216, 12304, 3248, 12303.7, 3280, 12302.2, 3312, 12298.5, 3344, 12291.9, 3376, 12284.1, 3408, 12277.5, 3440, 12273.8, 3472, 12272.3, 3504, 12271.7, 3536, 12269.9, 3568, 12264.8, 3600, 12254.5, 3632, 12240.3, 3663.5, 12227, 3693.1, 12220.2, 3718, 12222.1, 3735.9, 12294, 9060, 10520.8, 9479.2, 10547.6, 9452.4, 10577, 9423, 10607.8, 9391.8, 10637.9, 9360, 10664.4, 9328, 10684.3, 9296, 10696.4, 9264, 10701.9, 9232, 10703.6, 9200, 10704, 9168, 10704, 9136, 10704.4, 9104, 10706.1, 9072, 10711.6, 9040, 10723.7, 9008, 10743.6, 8976, 10770.1, 8944, 10800.4, 8912, 10832, 8880.4, 10864, 8850.1, 10896, 8823.6, 10928, 8803.7, 10960, 8791.6, 10992, 8786.1, 11024, 8784.4, 11056, 8784.4, 11088, 8785.8, 11120, 8789.5, 11152, 8796.4, 11184, 8806.1, 11216, 8818.1, 11248, 8833.9, 11280, 8854.9, 11312, 8880, 11344, 8904.8, 11376, 8924.3, 11408, 8936.4, 11440, 8941.9, 11472, 8943.6, 11504, 8944, 11536, 8944, 11568, 8944, 11600, 8944, 11632, 8944, 11664, 8944, 11696, 8944, 11728, 8944, 11760, 8944, 11792, 8944, 11824, 8944, 11856, 8944, 11888, 8944, 11920, 8944, 11952, 8944, 11984, 8944, 12016, 8944, 12048, 8944.4, 12080, 8946.1, 12112, 8951.6, 12144, 8963.6, 12175.9, 8983.1, 12207.3, 9007.2, 12237.7, 9030.4, 12266.5, 9047.9, 774, 10340, 2618.3, 10288, 2595.6, 10320, 2570.8, 10352, 2544, 10384, 2517.2, 10416, 2492, 10448, 2467.9, 10480, 2442.5, 10512, 2414.2, 10544, 2383.7, 10576, 2352, 10608, 2320, 10640, 2288, 10672, 2256, 10704, 2224, 10735.6, 2192, 10765.9, 2160, 10792.4, 2128, 10812.3, 2096, 10824.4, 2064, 10829.9, 2032, 10831.6, 2e3, 10831.9, 1968, 10831.7, 1936, 10830.2, 1904, 10826.5, 1872, 10819.9, 1840, 10812.1, 1808, 10805.5, 1776, 10801.8, 1744, 10800.3, 1712, 10800, 1680, 10800, 1648, 10800, 1616, 10800, 1584, 10799.7, 1552, 10798.2, 1520, 10794.5, 1488, 10787.9, 1456, 10780.1, 1424, 10773.5, 1392, 10769.8, 1360, 10768.3, 1328, 10768, 1296, 10768, 1264, 10768, 1232, 10768, 1200, 10768, 1168, 10767.6, 1136, 10765.9, 1104, 10760.4, 1072, 10748.3, 1040, 10728.4, 1008, 10701.9, 976, 10671.6, 944, 10640, 912, 10608, 880, 10576, 848.4, 10544, 818.1, 10512, 791.6, 10480, 771.9, 10448.2, 761.1, 10417.3, 759.1, 10388.5, 764.4, 10363, 5766, 12004, 6192, 9776, 6160, 9776, 6128, 9776.4, 6096, 9778.1, 6064, 9783.6, 6032, 9795.7, 6e3, 9815.6, 5968, 9842.1, 5936, 9872.4, 5904, 9904, 5872, 9936, 5840, 9968, 5808, 1e4, 5776, 10032, 5744, 10064, 5712, 10096, 5680, 10128, 5648, 10160, 5616.4, 10192, 5586.1, 10224, 5559.6, 10256, 5539.7, 10288, 5527.2, 10320, 5520, 10352, 5512.8, 10384, 5500.3, 10416, 5480.4, 10448, 5453.9, 10480, 5423.6, 10511.6, 5392, 10541.9, 5360, 10568.8, 5328, 10590.4, 5296, 10607.6, 5264, 10623.5, 5232, 10640, 5200, 10656.5, 5168, 10672.4, 5136, 10689.6, 5104, 10711.2, 5072, 10738.1, 5040, 10768.4, 5008, 10800, 4976, 10832, 4944, 10863.6, 4912, 10893.9, 4880, 10920.8, 4848, 10942.4, 4816, 10960, 4784, 10977.6, 4752.4, 10999.2, 4722.2, 11026.1, 4696, 11056.4, 4677.8, 11088, 4671.2, 11120, 4677.5, 11152, 4694.2, 11184, 4716.7, 11216, 4740.3, 11248, 4764.1, 11280, 4789.5, 11312, 4817.8, 11344, 4848.3, 11376, 4880, 11408, 4912, 11440, 4944, 11472, 4976, 11504, 5008, 11536, 5040, 11568, 5072, 11600, 5104, 11632, 5136, 11664, 5168, 11696, 5200, 11728, 5232, 11760, 5264, 11792, 5296, 11824, 5328, 11856, 5360, 11888, 5392, 11920, 5424, 11951.6, 5456, 11981.9, 5488, 12008.4, 5520, 12028.3, 5552, 12040.4, 5584, 12045.8, 5616, 12047.3, 5647.9, 12046.1, 5679.3, 12041.7, 5709.7, 12032.9, 5738.5, 12019.7, 9350, 12132, 9495.2, 11120, 9475.7, 11152, 9463.6, 11184, 9458.1, 11216, 9456.4, 11248, 9456, 11280, 9456, 11312, 9456, 11344, 9456, 11376, 9456, 11408, 9456, 11440, 9456, 11472, 9456, 11504, 9455.6, 11536, 9453.9, 11568, 9448.4, 11600, 9436.3, 11632, 9416.8, 11664, 9392, 11696, 9367.2, 11728, 9347.7, 11760, 9335.6, 11792, 9330.1, 11824, 9328.4, 11856, 9328, 11888, 9328, 11920, 9328, 11952, 9328, 11984, 9328, 12016, 9328.3, 12047.5, 9329.4, 12077.1, 9333, 12102, 9340.1, 12119.9], "fix": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 1285, 1286, 1287, 1288, 1289, 2473, 2508, 2624, 2694, 2718, 2752, 2818, 2883, 2974], "e": [0, 1, 1, 0, 8, 1, 1, 11, 1, 2, 3, 1, 2, 11, 1, 3, 14, 1, 4, 5, 1, 4, 9, 1, 5, 12, 1, 6, 7, 1, 6, 12, 1, 7, 15, 1, 8, 10, 1, 9, 10, 1, 9, 757, 1, 11, 13, 1, 12, 13, 1, 14, 16, 1, 14, 919, 1, 15, 16, 1, 17, 18, 1, 17, 25, 1, 18, 28, 1, 19, 20, 1, 19, 28, 1, 20, 31, 1, 21, 22, 1, 21, 26, 1, 22, 29, 1, 23, 24, 1, 23, 29, 1, 24, 32, 1, 25, 27, 1, 25, 1576, 2, 26, 27, 1, 26, 593, 1, 28, 30, 1, 29, 30, 1, 31, 33, 1, 32, 33, 1, 32, 756, 1, 34, 35, 1, 34, 38, 1, 35, 41, 1, 36, 37, 1, 36, 39, 1, 37, 42, 1, 38, 40, 1, 38, 286, 1, 39, 40, 1, 39, 1317, 2, 41, 43, 1, 41, 509, 1, 42, 43, 1, 42, 2056, 2, 44, 45, 1, 44, 48, 1, 45, 51, 1, 46, 47, 1, 46, 49, 1, 47, 52, 1, 48, 50, 1, 48, 199, 1, 49, 50, 1, 51, 53, 1, 51, 373, 1, 52, 53, 1, 52, 592, 1, 54, 55, 1, 54, 58, 1, 55, 59, 1, 56, 57, 1, 56, 59, 1, 57, 60, 1, 58, 1671, 2, 60, 1007, 1, 61, 62, 1, 61, 65, 1, 62, 68, 1, 63, 64, 1, 63, 66, 1, 64, 69, 1, 65, 67, 1, 65, 374, 1, 66, 67, 1, 68, 70, 1, 68, 1237, 1, 69, 70, 1, 71, 72, 2, 72, 73, 2, 73, 510, 1, 74, 75, 2, 74, 1166, 1, 75, 76, 2, 76, 77, 2, 77, 285, 1, 78, 79, 2, 79, 80, 2, 80, 1739, 2, 81, 82, 2, 81, 2163, 2, 82, 83, 2, 84, 85, 2, 85, 86, 2, 86, 87, 2, 87, 2240, 2, 88, 89, 2, 88, 2055, 2, 89, 90, 2, 91, 92, 2, 92, 93, 2, 93, 1864, 2, 94, 95, 2, 95, 96, 2, 96, 1758, 2, 97, 98, 2, 98, 99, 2, 99, 100, 2, 100, 849, 1, 101, 102, 2, 101, 1620, 2, 102, 103, 2, 104, 105, 2, 104, 729, 1, 105, 106, 2, 106, 107, 2, 107, 848, 1, 108, 109, 2, 108, 2419, 2, 109, 110, 2, 110, 1991, 2, 111, 112, 2, 111, 2195, 2, 112, 113, 2, 113, 2753, 2, 114, 115, 2, 114, 1546, 2, 116, 117, 2, 116, 1081, 1, 117, 118, 2, 118, 1271, 1, 119, 120, 2, 119, 1910, 2, 120, 121, 2, 122, 123, 2, 123, 124, 2, 124, 2293, 2, 125, 126, 2, 125, 1553, 2, 126, 127, 2, 128, 129, 2, 128, 1575, 2, 129, 130, 2, 131, 132, 2, 131, 2113, 2, 132, 133, 2, 134, 135, 2, 135, 1826, 2, 136, 137, 2, 136, 1554, 2, 138, 139, 2, 138, 1780, 2, 139, 140, 2, 141, 142, 2, 141, 1833, 2, 142, 143, 2, 144, 145, 2, 144, 1656, 2, 145, 146, 2, 146, 1657, 2, 147, 148, 2, 148, 1548, 2, 149, 150, 1, 149, 1272, 1, 150, 151, 1, 151, 1557, 2, 152, 153, 1, 152, 1601, 2, 153, 154, 1, 155, 156, 1, 156, 705, 2, 157, 158, 1, 157, 2085, 2, 158, 159, 1, 159, 2086, 2, 160, 161, 1, 160, 2005, 2, 162, 163, 1, 162, 1418, 2, 163, 1487, 2, 164, 165, 1, 164, 2134, 2, 166, 167, 1, 166, 1941, 2, 168, 169, 1, 169, 1696, 2, 170, 171, 2, 171, 1556, 2, 172, 173, 2, 172, 1766, 2, 174, 175, 2, 174, 1670, 2, 176, 177, 2, 177, 1799, 2, 178, 179, 2, 178, 2217, 2, 179, 2216, 2, 180, 181, 2, 180, 2010, 2, 181, 1631, 2, 182, 183, 2, 182, 1701, 2, 184, 185, 2, 184, 2009, 2, 186, 187, 2, 186, 1891, 2, 187, 1892, 2, 188, 189, 2, 189, 1966, 2, 190, 191, 2, 190, 1640, 2, 192, 193, 2, 192, 1726, 2, 193, 1725, 2, 194, 1199, 1, 195, 1200, 1, 196, 1238, 1, 197, 2294, 2, 198, 2358, 2, 199, 200, 1, 200, 201, 1, 201, 202, 1, 202, 203, 1, 203, 204, 1, 204, 205, 1, 205, 206, 1, 206, 207, 1, 207, 208, 1, 208, 209, 1, 209, 210, 1, 210, 211, 1, 211, 212, 1, 212, 213, 1, 213, 214, 1, 214, 215, 1, 215, 216, 1, 216, 217, 1, 217, 218, 1, 218, 219, 1, 219, 220, 1, 220, 221, 1, 221, 222, 1, 222, 223, 1, 223, 224, 1, 224, 225, 1, 225, 226, 1, 226, 227, 1, 227, 228, 1, 228, 229, 1, 229, 230, 1, 230, 231, 1, 231, 232, 1, 232, 233, 1, 233, 234, 1, 234, 235, 1, 235, 236, 1, 236, 237, 1, 237, 238, 1, 238, 239, 1, 239, 240, 1, 240, 241, 1, 241, 242, 1, 242, 243, 1, 243, 244, 1, 244, 245, 1, 245, 246, 1, 246, 247, 1, 247, 248, 1, 248, 249, 1, 248, 2006, 2, 249, 250, 1, 250, 251, 1, 251, 252, 1, 252, 253, 1, 253, 254, 1, 254, 255, 1, 255, 256, 1, 256, 257, 1, 257, 258, 1, 258, 259, 1, 259, 260, 1, 260, 261, 1, 261, 262, 1, 262, 263, 1, 263, 264, 1, 264, 265, 1, 265, 266, 1, 265, 1992, 2, 266, 267, 1, 266, 1992, 2, 267, 268, 1, 268, 269, 1, 269, 270, 1, 270, 271, 1, 271, 272, 1, 272, 273, 1, 273, 274, 1, 274, 275, 1, 275, 276, 1, 276, 277, 1, 277, 278, 1, 278, 279, 1, 279, 280, 1, 280, 281, 1, 281, 282, 1, 282, 283, 1, 283, 284, 1, 284, 285, 1, 286, 287, 1, 287, 288, 1, 287, 1490, 2, 288, 289, 1, 289, 290, 1, 290, 291, 1, 291, 292, 1, 292, 293, 1, 293, 294, 1, 294, 295, 1, 295, 296, 1, 296, 297, 1, 297, 298, 1, 298, 299, 1, 299, 300, 1, 300, 301, 1, 301, 302, 1, 302, 303, 1, 303, 304, 1, 304, 305, 1, 305, 306, 1, 306, 307, 1, 307, 308, 1, 308, 309, 1, 309, 310, 1, 310, 311, 1, 311, 312, 1, 312, 313, 1, 313, 314, 1, 314, 315, 1, 315, 316, 1, 316, 317, 1, 317, 318, 1, 318, 319, 1, 319, 320, 1, 320, 321, 1, 321, 322, 1, 322, 323, 1, 323, 324, 1, 323, 1491, 2, 324, 325, 1, 325, 326, 1, 326, 327, 1, 327, 328, 1, 328, 329, 1, 329, 330, 1, 330, 331, 1, 331, 332, 1, 332, 333, 1, 333, 334, 1, 334, 335, 1, 335, 336, 1, 336, 337, 1, 337, 338, 1, 338, 339, 1, 339, 340, 1, 340, 341, 1, 341, 342, 1, 342, 343, 1, 343, 344, 1, 344, 345, 1, 345, 346, 1, 346, 347, 1, 347, 348, 1, 348, 349, 1, 349, 350, 1, 350, 351, 1, 351, 352, 1, 352, 353, 1, 353, 354, 1, 354, 355, 1, 355, 356, 1, 356, 357, 1, 357, 358, 1, 358, 359, 1, 359, 360, 1, 360, 361, 1, 361, 362, 1, 362, 363, 1, 363, 364, 1, 364, 365, 1, 365, 366, 1, 366, 367, 1, 367, 368, 1, 368, 369, 1, 368, 2135, 2, 369, 370, 1, 370, 371, 1, 371, 372, 1, 372, 373, 1, 374, 375, 1, 375, 376, 1, 376, 377, 1, 377, 378, 1, 378, 379, 1, 379, 380, 1, 380, 381, 1, 381, 382, 1, 382, 383, 1, 383, 384, 1, 384, 385, 1, 385, 386, 1, 386, 387, 1, 387, 388, 1, 388, 389, 1, 389, 390, 1, 390, 391, 1, 391, 392, 1, 392, 393, 1, 393, 394, 1, 394, 395, 1, 395, 396, 1, 396, 397, 1, 397, 398, 1, 398, 399, 1, 399, 400, 1, 400, 401, 1, 400, 2196, 2, 401, 402, 1, 402, 403, 1, 403, 404, 1, 404, 405, 1, 405, 406, 1, 406, 407, 1, 407, 408, 1, 408, 409, 1, 408, 2114, 2, 409, 410, 1, 410, 411, 1, 411, 412, 1, 412, 413, 1, 413, 414, 1, 414, 415, 1, 415, 416, 1, 416, 417, 1, 417, 418, 1, 418, 419, 1, 419, 420, 1, 420, 421, 1, 421, 422, 1, 422, 423, 1, 423, 424, 1, 424, 425, 1, 425, 426, 1, 426, 427, 1, 427, 428, 1, 428, 429, 1, 429, 430, 1, 430, 431, 1, 431, 432, 1, 432, 433, 1, 433, 434, 1, 434, 435, 1, 435, 436, 1, 436, 437, 1, 437, 438, 1, 438, 439, 1, 439, 440, 1, 440, 441, 1, 441, 442, 1, 442, 443, 1, 442, 920, 1, 443, 444, 1, 444, 445, 1, 445, 446, 1, 446, 447, 1, 447, 448, 1, 448, 449, 1, 449, 450, 1, 450, 451, 1, 451, 452, 1, 452, 453, 1, 453, 454, 1, 454, 455, 1, 455, 456, 1, 456, 457, 1, 457, 458, 1, 458, 459, 1, 459, 460, 1, 460, 461, 1, 461, 462, 1, 462, 463, 1, 463, 464, 1, 464, 465, 1, 465, 466, 1, 466, 467, 1, 467, 468, 1, 468, 469, 1, 469, 470, 1, 470, 471, 1, 471, 472, 1, 472, 473, 1, 473, 474, 1, 474, 475, 1, 475, 476, 1, 476, 477, 1, 477, 478, 1, 478, 479, 1, 479, 480, 1, 480, 481, 1, 481, 482, 1, 482, 483, 1, 483, 484, 1, 484, 485, 1, 485, 486, 1, 486, 487, 1, 487, 488, 1, 488, 489, 1, 489, 490, 1, 490, 491, 1, 491, 492, 1, 492, 493, 1, 493, 494, 1, 494, 495, 1, 495, 496, 1, 496, 497, 1, 497, 498, 1, 498, 499, 1, 499, 500, 1, 500, 501, 1, 501, 502, 1, 502, 503, 1, 503, 504, 1, 504, 505, 1, 505, 506, 1, 506, 507, 1, 507, 508, 1, 508, 509, 1, 510, 511, 1, 510, 728, 1, 511, 512, 1, 512, 513, 1, 513, 514, 1, 514, 515, 1, 515, 516, 1, 516, 517, 1, 517, 518, 1, 518, 519, 1, 519, 520, 1, 520, 521, 1, 521, 522, 1, 522, 523, 1, 523, 524, 1, 524, 525, 1, 525, 526, 1, 526, 527, 1, 527, 528, 1, 528, 529, 1, 529, 530, 1, 530, 531, 1, 531, 532, 1, 532, 533, 1, 533, 534, 1, 534, 535, 1, 535, 536, 1, 536, 537, 1, 537, 538, 1, 538, 539, 1, 539, 540, 1, 540, 541, 1, 541, 542, 1, 542, 543, 1, 543, 544, 1, 544, 545, 1, 545, 546, 1, 546, 547, 1, 547, 548, 1, 548, 549, 1, 549, 550, 1, 550, 551, 1, 551, 552, 1, 552, 553, 1, 553, 554, 1, 554, 555, 1, 555, 556, 1, 556, 557, 1, 557, 558, 1, 558, 559, 1, 559, 560, 1, 559, 1555, 2, 560, 561, 1, 561, 562, 1, 562, 563, 1, 563, 564, 1, 564, 565, 1, 565, 566, 1, 566, 567, 1, 567, 568, 1, 568, 569, 1, 569, 570, 1, 570, 571, 1, 571, 572, 1, 572, 573, 1, 573, 574, 1, 574, 575, 1, 575, 576, 1, 576, 577, 1, 577, 578, 1, 578, 579, 1, 578, 1554, 2, 579, 580, 1, 579, 1554, 2, 580, 581, 1, 581, 582, 1, 582, 583, 1, 583, 584, 1, 584, 585, 1, 585, 586, 1, 586, 587, 1, 587, 588, 1, 588, 589, 1, 589, 590, 1, 590, 591, 1, 591, 592, 1, 593, 594, 1, 594, 595, 1, 595, 596, 1, 596, 597, 1, 597, 598, 1, 598, 599, 1, 599, 600, 1, 600, 601, 1, 601, 602, 1, 602, 603, 1, 603, 604, 1, 604, 605, 1, 605, 606, 1, 606, 607, 1, 607, 608, 1, 608, 609, 1, 609, 610, 1, 610, 611, 1, 611, 612, 1, 612, 613, 1, 613, 614, 1, 614, 615, 1, 615, 616, 1, 616, 617, 1, 617, 618, 1, 618, 619, 1, 619, 620, 1, 620, 621, 1, 621, 622, 1, 622, 623, 1, 623, 624, 1, 624, 625, 1, 625, 626, 1, 626, 627, 1, 627, 628, 1, 628, 629, 1, 629, 630, 1, 629, 1767, 2, 630, 631, 1, 631, 632, 1, 632, 633, 1, 633, 634, 1, 634, 635, 1, 635, 636, 1, 636, 637, 1, 637, 638, 1, 637, 1759, 2, 638, 639, 1, 639, 640, 1, 640, 641, 1, 641, 642, 1, 642, 643, 1, 643, 644, 1, 644, 645, 1, 645, 646, 1, 646, 647, 1, 647, 648, 1, 648, 649, 1, 649, 650, 1, 650, 651, 1, 651, 652, 1, 652, 653, 1, 653, 654, 1, 654, 655, 1, 655, 656, 1, 656, 657, 1, 657, 658, 1, 658, 659, 1, 659, 660, 1, 660, 661, 1, 661, 662, 1, 662, 663, 1, 663, 664, 1, 664, 665, 1, 665, 666, 1, 666, 667, 1, 667, 668, 1, 668, 669, 1, 669, 670, 1, 669, 1740, 2, 670, 671, 1, 671, 672, 1, 672, 673, 1, 673, 674, 1, 674, 675, 1, 675, 676, 1, 676, 677, 1, 677, 678, 1, 677, 1697, 2, 678, 679, 1, 679, 680, 1, 680, 681, 1, 681, 682, 1, 682, 683, 1, 683, 684, 1, 684, 685, 1, 685, 686, 1, 686, 687, 1, 687, 688, 1, 688, 689, 1, 689, 690, 1, 690, 691, 1, 691, 692, 1, 692, 693, 1, 693, 694, 1, 694, 695, 1, 695, 696, 1, 696, 697, 1, 697, 698, 1, 698, 699, 1, 699, 700, 1, 700, 701, 1, 701, 702, 1, 702, 703, 1, 703, 704, 1, 704, 705, 1, 705, 706, 1, 706, 707, 1, 707, 708, 1, 708, 709, 1, 709, 710, 1, 710, 711, 1, 711, 712, 1, 712, 713, 1, 713, 714, 1, 714, 715, 1, 715, 716, 1, 715, 1702, 2, 716, 717, 1, 717, 718, 1, 718, 719, 1, 719, 720, 1, 720, 721, 1, 721, 722, 1, 722, 723, 1, 723, 724, 1, 724, 725, 1, 725, 726, 1, 726, 727, 1, 727, 728, 1, 729, 730, 1, 730, 731, 1, 731, 732, 1, 732, 733, 1, 733, 734, 1, 734, 735, 1, 735, 736, 1, 736, 737, 1, 737, 738, 1, 738, 739, 1, 739, 740, 1, 739, 1621, 2, 740, 741, 1, 741, 742, 1, 742, 743, 1, 743, 744, 1, 744, 745, 1, 745, 746, 1, 746, 747, 1, 747, 748, 1, 748, 749, 1, 749, 750, 1, 750, 751, 1, 751, 752, 1, 752, 753, 1, 753, 754, 1, 754, 755, 1, 755, 756, 1, 757, 758, 1, 758, 759, 1, 759, 760, 1, 760, 761, 1, 761, 762, 1, 762, 763, 1, 763, 764, 1, 764, 765, 1, 765, 766, 1, 766, 767, 1, 767, 768, 1, 768, 769, 1, 769, 770, 1, 770, 771, 1, 771, 772, 1, 772, 773, 1, 773, 774, 1, 774, 775, 1, 775, 776, 1, 776, 777, 1, 777, 778, 1, 777, 2424, 2, 778, 779, 1, 779, 780, 1, 780, 781, 1, 781, 782, 1, 782, 783, 1, 783, 784, 1, 784, 785, 1, 785, 786, 1, 786, 787, 1, 787, 788, 1, 788, 789, 1, 789, 790, 1, 790, 791, 1, 791, 792, 1, 792, 793, 1, 793, 794, 1, 794, 795, 1, 795, 796, 1, 796, 797, 1, 797, 798, 1, 798, 799, 1, 799, 800, 1, 800, 801, 1, 801, 802, 1, 802, 803, 1, 803, 804, 1, 804, 805, 1, 805, 806, 1, 806, 807, 1, 807, 808, 1, 808, 809, 1, 809, 810, 1, 810, 811, 1, 811, 812, 1, 812, 813, 1, 813, 814, 1, 814, 815, 1, 815, 816, 1, 816, 817, 1, 816, 1080, 1, 817, 818, 1, 818, 819, 1, 819, 820, 1, 820, 821, 1, 821, 822, 1, 821, 1827, 2, 822, 823, 1, 823, 824, 1, 824, 825, 1, 825, 826, 1, 826, 827, 1, 827, 828, 1, 828, 829, 1, 829, 830, 1, 830, 831, 1, 831, 832, 1, 832, 833, 1, 833, 834, 1, 834, 835, 1, 835, 836, 1, 836, 837, 1, 837, 838, 1, 838, 839, 1, 839, 840, 1, 840, 841, 1, 841, 842, 1, 842, 843, 1, 843, 844, 1, 844, 845, 1, 845, 846, 1, 846, 847, 1, 847, 848, 1, 848, 1436, 2, 849, 850, 1, 850, 851, 1, 851, 852, 1, 852, 853, 1, 852, 1006, 1, 853, 854, 1, 854, 855, 1, 855, 856, 1, 856, 857, 1, 857, 858, 1, 858, 859, 1, 859, 860, 1, 860, 861, 1, 861, 862, 1, 862, 863, 1, 863, 864, 1, 864, 865, 1, 865, 866, 1, 866, 867, 1, 867, 868, 1, 868, 869, 1, 869, 870, 1, 870, 871, 1, 871, 872, 1, 872, 873, 1, 873, 874, 1, 874, 875, 1, 875, 876, 1, 876, 877, 1, 877, 878, 1, 878, 879, 1, 879, 880, 1, 880, 881, 1, 881, 882, 1, 881, 1549, 2, 882, 883, 1, 883, 884, 1, 884, 885, 1, 885, 886, 1, 886, 887, 1, 887, 888, 1, 888, 889, 1, 889, 890, 1, 890, 891, 1, 891, 892, 1, 892, 893, 1, 893, 894, 1, 893, 1284, 2, 894, 895, 1, 895, 896, 1, 895, 1284, 1, 896, 897, 1, 897, 898, 1, 898, 899, 1, 899, 900, 1, 900, 901, 1, 901, 902, 1, 902, 903, 1, 903, 904, 1, 904, 905, 1, 905, 906, 1, 906, 907, 1, 907, 908, 1, 908, 909, 1, 909, 910, 1, 910, 911, 1, 911, 912, 1, 912, 913, 1, 913, 914, 1, 914, 915, 1, 915, 916, 1, 916, 917, 1, 917, 918, 1, 918, 919, 1, 920, 921, 1, 921, 922, 1, 922, 923, 1, 923, 924, 1, 924, 925, 1, 925, 926, 1, 926, 927, 1, 927, 928, 1, 928, 929, 1, 929, 930, 1, 930, 931, 1, 931, 932, 1, 932, 933, 1, 933, 934, 1, 934, 935, 1, 935, 936, 1, 936, 937, 1, 937, 938, 1, 938, 939, 1, 939, 940, 1, 940, 941, 1, 941, 942, 1, 942, 943, 1, 943, 944, 1, 944, 945, 1, 945, 946, 1, 946, 947, 1, 947, 948, 1, 948, 949, 1, 949, 950, 1, 950, 951, 1, 951, 952, 1, 952, 953, 1, 953, 954, 1, 954, 955, 1, 955, 956, 1, 956, 957, 1, 957, 958, 1, 958, 959, 1, 959, 960, 1, 960, 961, 1, 961, 962, 1, 962, 963, 1, 963, 964, 1, 964, 965, 1, 965, 966, 1, 966, 967, 1, 967, 968, 1, 968, 969, 1, 969, 970, 1, 970, 971, 1, 971, 972, 1, 972, 973, 1, 973, 974, 1, 974, 975, 1, 975, 976, 1, 976, 977, 1, 977, 978, 1, 978, 979, 1, 979, 980, 1, 980, 981, 1, 981, 982, 1, 982, 983, 1, 983, 984, 1, 984, 985, 1, 985, 986, 1, 986, 987, 1, 987, 988, 1, 988, 989, 1, 989, 990, 1, 990, 991, 1, 991, 992, 1, 992, 993, 1, 993, 994, 1, 994, 995, 1, 995, 996, 1, 996, 997, 1, 997, 998, 1, 998, 999, 1, 999, 1e3, 1, 1e3, 1001, 1, 1001, 1002, 1, 1002, 1003, 1, 1003, 1004, 1, 1004, 1005, 1, 1005, 1006, 1, 1007, 1008, 1, 1007, 1165, 1, 1008, 1009, 1, 1009, 1010, 1, 1010, 1011, 1, 1011, 1012, 1, 1012, 1013, 1, 1013, 1014, 1, 1014, 1015, 1, 1015, 1016, 1, 1016, 1017, 1, 1017, 1018, 1, 1018, 1019, 1, 1019, 1020, 1, 1020, 1021, 1, 1021, 1022, 1, 1022, 1023, 1, 1023, 1024, 1, 1024, 1025, 1, 1025, 1026, 1, 1026, 1027, 1, 1027, 1028, 1, 1028, 1029, 1, 1029, 1030, 1, 1030, 1031, 1, 1031, 1032, 1, 1032, 1033, 1, 1033, 1034, 1, 1034, 1035, 1, 1035, 1036, 1, 1036, 1037, 1, 1037, 1038, 1, 1038, 1039, 1, 1039, 1040, 1, 1040, 1041, 1, 1041, 1042, 1, 1042, 1043, 1, 1043, 1044, 1, 1044, 1045, 1, 1045, 1046, 1, 1046, 1047, 1, 1047, 1048, 1, 1048, 1049, 1, 1049, 1050, 1, 1050, 1051, 1, 1051, 1052, 1, 1052, 1053, 1, 1053, 1054, 1, 1054, 1055, 1, 1054, 1781, 2, 1055, 1056, 1, 1056, 1057, 1, 1057, 1058, 1, 1058, 1059, 1, 1059, 1060, 1, 1060, 1061, 1, 1061, 1062, 1, 1062, 1063, 1, 1063, 1064, 1, 1064, 1065, 1, 1065, 1066, 1, 1066, 1067, 1, 1067, 1068, 1, 1068, 1069, 1, 1069, 1070, 1, 1070, 1071, 1, 1071, 1072, 1, 1072, 1073, 1, 1073, 1074, 1, 1074, 1075, 1, 1075, 1076, 1, 1076, 1077, 1, 1077, 1078, 1, 1078, 1079, 1, 1079, 1080, 1, 1081, 1082, 1, 1082, 1083, 1, 1083, 1084, 1, 1084, 1085, 1, 1085, 1086, 1, 1086, 1087, 1, 1087, 1088, 1, 1088, 1089, 1, 1089, 1090, 1, 1090, 1091, 1, 1091, 1092, 1, 1092, 1093, 1, 1093, 1094, 1, 1094, 1095, 1, 1095, 1096, 1, 1096, 1097, 1, 1097, 1098, 1, 1098, 1099, 1, 1099, 1100, 1, 1100, 1101, 1, 1101, 1102, 1, 1102, 1103, 1, 1103, 1104, 1, 1104, 1105, 1, 1105, 1106, 1, 1106, 1107, 1, 1107, 1108, 1, 1108, 1109, 1, 1109, 1110, 1, 1110, 1111, 1, 1111, 1112, 1, 1112, 1113, 1, 1113, 1114, 1, 1114, 1115, 1, 1115, 1116, 1, 1116, 1117, 1, 1117, 1118, 1, 1118, 1119, 1, 1119, 1120, 1, 1120, 1121, 1, 1121, 1122, 1, 1122, 1123, 1, 1123, 1124, 1, 1124, 1125, 1, 1125, 1126, 1, 1126, 1127, 1, 1127, 1128, 1, 1128, 1129, 1, 1129, 1130, 1, 1129, 2165, 2, 1130, 1131, 1, 1131, 1132, 1, 1132, 1133, 1, 1133, 1134, 1, 1134, 1135, 1, 1135, 1136, 1, 1136, 1137, 1, 1137, 1138, 1, 1138, 1139, 1, 1139, 1140, 1, 1140, 1141, 1, 1141, 1142, 1, 1142, 1143, 1, 1143, 1144, 1, 1144, 1145, 1, 1145, 1146, 1, 1146, 1147, 1, 1147, 1148, 1, 1148, 1149, 1, 1149, 1150, 1, 1150, 1151, 1, 1151, 1152, 1, 1151, 2164, 2, 1152, 1153, 1, 1153, 1154, 1, 1153, 1647, 2, 1153, 1648, 2, 1154, 1155, 1, 1155, 1156, 1, 1156, 1157, 1, 1157, 1158, 1, 1158, 1159, 1, 1159, 1160, 1, 1160, 1161, 1, 1161, 1162, 1, 1162, 1163, 1, 1162, 1632, 2, 1163, 1164, 1, 1164, 1165, 1, 1166, 1167, 1, 1167, 1168, 1, 1168, 1169, 1, 1169, 1170, 1, 1170, 1171, 1, 1171, 1172, 1, 1172, 1173, 1, 1173, 1174, 1, 1174, 1175, 1, 1175, 1176, 1, 1176, 1177, 1, 1177, 1178, 1, 1178, 1179, 1, 1179, 1180, 1, 1180, 1181, 1, 1181, 1182, 1, 1182, 1183, 1, 1183, 1184, 1, 1184, 1185, 1, 1184, 2625, 2, 1185, 1186, 1, 1186, 1187, 1, 1187, 1188, 1, 1188, 1189, 1, 1189, 1190, 1, 1190, 1191, 1, 1191, 1192, 1, 1192, 1193, 1, 1193, 1194, 1, 1194, 1195, 1, 1195, 1196, 1, 1196, 1197, 1, 1197, 1198, 1, 1198, 1199, 1, 1200, 1201, 1, 1201, 1202, 1, 1202, 1203, 1, 1203, 1204, 1, 1204, 1205, 1, 1205, 1206, 1, 1206, 1207, 1, 1207, 1208, 1, 1208, 1209, 1, 1209, 1210, 1, 1210, 1211, 1, 1211, 1212, 1, 1212, 1213, 1, 1213, 1214, 1, 1214, 1215, 1, 1214, 2241, 2, 1215, 1216, 1, 1216, 1217, 1, 1217, 1218, 1, 1218, 1219, 1, 1219, 1220, 1, 1220, 1221, 1, 1221, 1222, 1, 1222, 1223, 1, 1223, 1224, 1, 1224, 1225, 1, 1225, 1226, 1, 1226, 1227, 1, 1227, 1228, 1, 1228, 1229, 1, 1229, 1230, 1, 1230, 1231, 1, 1231, 1232, 1, 1232, 1233, 1, 1233, 1234, 1, 1234, 1235, 1, 1235, 1236, 1, 1236, 1237, 1, 1238, 1239, 1, 1239, 1240, 1, 1240, 1241, 1, 1241, 1242, 1, 1242, 1243, 1, 1243, 1244, 1, 1244, 1245, 1, 1245, 1246, 1, 1246, 1247, 1, 1247, 1248, 1, 1248, 1249, 1, 1249, 1250, 1, 1250, 1251, 1, 1251, 1252, 1, 1252, 1253, 1, 1253, 1254, 1, 1254, 1255, 1, 1255, 1256, 1, 1256, 1257, 1, 1257, 1258, 1, 1258, 1259, 1, 1259, 1260, 1, 1260, 1261, 1, 1261, 1262, 1, 1262, 1263, 1, 1263, 1264, 1, 1264, 1265, 1, 1265, 1266, 1, 1266, 1267, 1, 1267, 1268, 1, 1268, 1269, 1, 1269, 1270, 1, 1270, 1271, 1, 1272, 1273, 1, 1273, 1274, 1, 1274, 1275, 1, 1275, 1276, 1, 1276, 1277, 1, 1277, 1278, 1, 1278, 1279, 1, 1279, 1280, 1, 1280, 1281, 1, 1281, 1282, 1, 1282, 1283, 1, 1283, 1284, 1, 1285, 1290, 2, 1286, 1318, 2, 1287, 1345, 2, 1288, 1366, 2, 1289, 1390, 2, 1290, 1291, 2, 1290, 1344, 2, 1291, 1292, 2, 1292, 1293, 2, 1293, 1294, 2, 1294, 1295, 2, 1295, 1296, 2, 1296, 1297, 2, 1297, 1298, 2, 1298, 1299, 2, 1299, 1300, 2, 1300, 1301, 2, 1301, 1302, 2, 1302, 1303, 2, 1303, 1304, 2, 1304, 1305, 2, 1305, 1306, 2, 1306, 1307, 2, 1307, 1308, 2, 1308, 1309, 2, 1309, 1310, 2, 1310, 1311, 2, 1311, 1312, 2, 1312, 1313, 2, 1313, 1314, 2, 1314, 1315, 2, 1315, 1316, 2, 1316, 1317, 2, 1317, 1488, 2, 1318, 1319, 2, 1318, 1365, 2, 1319, 1320, 2, 1320, 1321, 2, 1321, 1322, 2, 1322, 1323, 2, 1323, 1324, 2, 1324, 1325, 2, 1325, 1326, 2, 1326, 1327, 2, 1327, 1328, 2, 1328, 1329, 2, 1329, 1330, 2, 1330, 1331, 2, 1331, 1332, 2, 1332, 1333, 2, 1333, 1334, 2, 1334, 1335, 2, 1335, 1336, 2, 1336, 1337, 2, 1337, 1338, 2, 1338, 1339, 2, 1339, 1340, 2, 1340, 1341, 2, 1341, 1342, 2, 1342, 1343, 2, 1343, 1344, 2, 1345, 1346, 2, 1345, 1389, 2, 1346, 1347, 2, 1347, 1348, 2, 1348, 1349, 2, 1349, 1350, 2, 1350, 1351, 2, 1351, 1352, 2, 1352, 1353, 2, 1353, 1354, 2, 1354, 1355, 2, 1355, 1356, 2, 1356, 1357, 2, 1357, 1358, 2, 1358, 1359, 2, 1359, 1360, 2, 1360, 1361, 2, 1361, 1362, 2, 1362, 1363, 2, 1363, 1364, 2, 1364, 1365, 2, 1366, 1367, 2, 1366, 1417, 2, 1367, 1368, 2, 1368, 1369, 2, 1369, 1370, 2, 1370, 1371, 2, 1371, 1372, 2, 1372, 1373, 2, 1373, 1374, 2, 1374, 1375, 2, 1375, 1376, 2, 1376, 1377, 2, 1377, 1378, 2, 1378, 1379, 2, 1379, 1380, 2, 1380, 1381, 2, 1381, 1382, 2, 1382, 1383, 2, 1383, 1384, 2, 1384, 1385, 2, 1385, 1386, 2, 1386, 1387, 2, 1387, 1388, 2, 1388, 1389, 2, 1390, 1391, 2, 1390, 1435, 2, 1391, 1392, 2, 1392, 1393, 2, 1393, 1394, 2, 1394, 1395, 2, 1395, 1396, 2, 1396, 1397, 2, 1397, 1398, 2, 1398, 1399, 2, 1399, 1400, 2, 1400, 1401, 2, 1401, 1402, 2, 1402, 1403, 2, 1403, 1404, 2, 1404, 1405, 2, 1405, 1406, 2, 1406, 1407, 2, 1407, 1408, 2, 1408, 1409, 2, 1409, 1410, 2, 1410, 1411, 2, 1411, 1412, 2, 1412, 1413, 2, 1413, 1414, 2, 1414, 1415, 2, 1415, 1416, 2, 1416, 1417, 2, 1418, 1419, 2, 1419, 1420, 2, 1420, 1421, 2, 1421, 1422, 2, 1422, 1423, 2, 1423, 1424, 2, 1424, 1425, 2, 1425, 1426, 2, 1426, 1427, 2, 1427, 1428, 2, 1428, 1429, 2, 1429, 1430, 2, 1430, 1431, 2, 1431, 1432, 2, 1432, 1433, 2, 1433, 1434, 2, 1434, 1435, 2, 1436, 1437, 2, 1437, 1438, 2, 1438, 1439, 2, 1439, 1440, 2, 1440, 1441, 2, 1441, 1442, 2, 1442, 1443, 2, 1443, 1444, 2, 1444, 1445, 2, 1445, 1446, 2, 1446, 1447, 2, 1447, 1448, 2, 1448, 1449, 2, 1449, 1450, 2, 1450, 1451, 2, 1451, 1452, 2, 1452, 1453, 2, 1453, 1454, 2, 1454, 1455, 2, 1455, 1456, 2, 1456, 1457, 2, 1457, 1458, 2, 1458, 1459, 2, 1459, 1460, 2, 1460, 1461, 2, 1461, 1462, 2, 1462, 1463, 2, 1463, 1464, 2, 1464, 1465, 2, 1465, 1466, 2, 1466, 1467, 2, 1467, 1468, 2, 1468, 1469, 2, 1469, 1470, 2, 1470, 1471, 2, 1471, 1472, 2, 1472, 1473, 2, 1473, 1474, 2, 1474, 1475, 2, 1475, 1476, 2, 1476, 1477, 2, 1477, 1478, 2, 1478, 1479, 2, 1479, 1480, 2, 1480, 1481, 2, 1481, 1482, 2, 1482, 1483, 2, 1483, 1484, 2, 1484, 1485, 2, 1485, 1486, 2, 1486, 1487, 2, 1487, 2474, 2, 1488, 1489, 2, 1488, 1547, 2, 1489, 1490, 2, 1491, 1492, 2, 1492, 1493, 2, 1493, 1494, 2, 1494, 1495, 2, 1495, 1496, 2, 1496, 1497, 2, 1497, 1498, 2, 1498, 1499, 2, 1499, 1500, 2, 1500, 1501, 2, 1501, 1502, 2, 1502, 1503, 2, 1503, 1504, 2, 1504, 1505, 2, 1505, 1506, 2, 1506, 1507, 2, 1507, 1508, 2, 1508, 1509, 2, 1509, 1510, 2, 1510, 1511, 2, 1511, 1512, 2, 1512, 1513, 2, 1513, 1514, 2, 1514, 1515, 2, 1515, 1516, 2, 1516, 1517, 2, 1517, 1518, 2, 1518, 1519, 2, 1519, 1520, 2, 1520, 1521, 2, 1521, 1522, 2, 1522, 1523, 2, 1523, 1524, 2, 1524, 1525, 2, 1525, 1526, 2, 1526, 1527, 2, 1527, 1528, 2, 1528, 1529, 2, 1529, 1530, 2, 1530, 1531, 2, 1531, 1532, 2, 1532, 1533, 2, 1533, 1534, 2, 1534, 1535, 2, 1535, 1536, 2, 1536, 1537, 2, 1537, 1538, 2, 1538, 1539, 2, 1539, 1540, 2, 1540, 1541, 2, 1541, 1542, 2, 1542, 1543, 2, 1543, 1544, 2, 1544, 1545, 2, 1545, 1546, 2, 1547, 1548, 2, 1549, 1550, 2, 1550, 1551, 2, 1551, 1552, 2, 1552, 1553, 2, 1555, 1556, 2, 1557, 1558, 2, 1558, 1559, 2, 1559, 1560, 2, 1560, 1561, 2, 1560, 1602, 2, 1561, 1562, 2, 1562, 1563, 2, 1563, 1564, 2, 1564, 1565, 2, 1565, 1566, 2, 1566, 1567, 2, 1567, 1568, 2, 1568, 1569, 2, 1569, 1570, 2, 1570, 1571, 2, 1571, 1572, 2, 1572, 1573, 2, 1573, 1574, 2, 1574, 1575, 2, 1576, 1577, 2, 1577, 1578, 2, 1578, 1579, 2, 1579, 1580, 2, 1580, 1581, 2, 1581, 1582, 2, 1582, 1583, 2, 1583, 1584, 2, 1584, 1585, 2, 1585, 1586, 2, 1586, 1587, 2, 1587, 1588, 2, 1588, 1589, 2, 1589, 1590, 2, 1590, 1591, 2, 1591, 1592, 2, 1592, 1593, 2, 1593, 1594, 2, 1594, 1595, 2, 1595, 1596, 2, 1596, 1597, 2, 1597, 1598, 2, 1598, 1599, 2, 1599, 1600, 2, 1600, 1601, 2, 1602, 1603, 2, 1603, 1604, 2, 1604, 1605, 2, 1605, 1606, 2, 1606, 1607, 2, 1607, 1608, 2, 1608, 1609, 2, 1609, 1610, 2, 1610, 1611, 2, 1611, 1612, 2, 1612, 1613, 2, 1613, 1614, 2, 1614, 1615, 2, 1615, 1616, 2, 1616, 1617, 2, 1617, 1618, 2, 1618, 1619, 2, 1619, 1620, 2, 1621, 1622, 2, 1622, 1623, 2, 1623, 1624, 2, 1624, 1625, 2, 1625, 1626, 2, 1626, 1627, 2, 1627, 1628, 2, 1628, 1629, 2, 1629, 1630, 2, 1630, 1631, 2, 1632, 1633, 2, 1633, 1634, 2, 1634, 1635, 2, 1635, 1636, 2, 1636, 1637, 2, 1637, 1638, 2, 1638, 1639, 2, 1639, 1640, 2, 1639, 1641, 2, 1641, 1642, 2, 1642, 1643, 2, 1643, 1644, 2, 1644, 1645, 2, 1645, 1646, 2, 1645, 2164, 2, 1646, 1647, 2, 1648, 1649, 2, 1649, 1650, 2, 1650, 1651, 2, 1651, 1652, 2, 1652, 1653, 2, 1653, 1654, 2, 1654, 1655, 2, 1655, 1656, 2, 1656, 2975, 2, 1657, 1658, 2, 1658, 1659, 2, 1659, 1660, 2, 1660, 1661, 2, 1661, 1662, 2, 1662, 1663, 2, 1663, 1664, 2, 1664, 1665, 2, 1665, 1666, 2, 1666, 1667, 2, 1667, 1668, 2, 1668, 1669, 2, 1669, 1670, 2, 1671, 1672, 2, 1672, 1673, 2, 1673, 1674, 2, 1674, 1675, 2, 1675, 1676, 2, 1676, 1677, 2, 1677, 1678, 2, 1678, 1679, 2, 1679, 1680, 2, 1680, 1681, 2, 1681, 1682, 2, 1682, 1683, 2, 1683, 1684, 2, 1684, 1685, 2, 1685, 1686, 2, 1686, 1687, 2, 1687, 1688, 2, 1688, 1689, 2, 1689, 1690, 2, 1690, 1691, 2, 1691, 1692, 2, 1692, 1693, 2, 1693, 1694, 2, 1694, 1695, 2, 1695, 1696, 2, 1697, 1698, 2, 1698, 1699, 2, 1699, 1700, 2, 1700, 1701, 2, 1702, 1703, 2, 1703, 1704, 2, 1704, 1705, 2, 1705, 1706, 2, 1706, 1707, 2, 1707, 1708, 2, 1708, 1709, 2, 1709, 1710, 2, 1710, 1711, 2, 1711, 1712, 2, 1712, 1713, 2, 1713, 1714, 2, 1714, 1715, 2, 1715, 1716, 2, 1716, 1717, 2, 1717, 1718, 2, 1718, 1719, 2, 1719, 1720, 2, 1720, 1721, 2, 1721, 1722, 2, 1722, 1723, 2, 1723, 1724, 2, 1724, 1725, 2, 1726, 1727, 2, 1727, 1728, 2, 1728, 1729, 2, 1729, 1730, 2, 1730, 1731, 2, 1731, 1732, 2, 1732, 1733, 2, 1733, 1734, 2, 1734, 1735, 2, 1735, 1736, 2, 1736, 1737, 2, 1737, 1738, 2, 1738, 1739, 2, 1740, 1741, 2, 1741, 1742, 2, 1742, 1743, 2, 1743, 1744, 2, 1744, 1745, 2, 1745, 1746, 2, 1746, 1747, 2, 1747, 1748, 2, 1748, 1749, 2, 1749, 1750, 2, 1750, 1751, 2, 1751, 1752, 2, 1752, 1753, 2, 1752, 1800, 2, 1753, 1754, 2, 1754, 1755, 2, 1755, 1756, 2, 1756, 1757, 2, 1757, 1758, 2, 1758, 2509, 2, 1759, 1760, 2, 1760, 1761, 2, 1761, 1762, 2, 1762, 1763, 2, 1763, 1764, 2, 1764, 1765, 2, 1765, 1766, 2, 1767, 1768, 2, 1768, 1769, 2, 1769, 1770, 2, 1770, 1771, 2, 1771, 1772, 2, 1772, 1773, 2, 1773, 1774, 2, 1774, 1775, 2, 1775, 1776, 2, 1776, 1777, 2, 1777, 1778, 2, 1778, 1779, 2, 1779, 1780, 2, 1780, 1834, 2, 1781, 1782, 2, 1782, 1783, 2, 1783, 1784, 2, 1784, 1785, 2, 1785, 1786, 2, 1786, 1787, 2, 1787, 1788, 2, 1788, 1789, 2, 1789, 1790, 2, 1790, 1791, 2, 1791, 1792, 2, 1792, 1793, 2, 1793, 1794, 2, 1794, 1795, 2, 1795, 1796, 2, 1796, 1797, 2, 1797, 1798, 2, 1798, 1799, 2, 1800, 1801, 2, 1801, 1802, 2, 1802, 1803, 2, 1803, 1804, 2, 1804, 1805, 2, 1805, 1806, 2, 1806, 1807, 2, 1807, 1808, 2, 1808, 1809, 2, 1809, 1810, 2, 1810, 1811, 2, 1811, 1812, 2, 1812, 1813, 2, 1813, 1814, 2, 1814, 1815, 2, 1815, 1816, 2, 1816, 1817, 2, 1817, 1818, 2, 1818, 1819, 2, 1819, 1820, 2, 1820, 1821, 2, 1821, 1822, 2, 1822, 1823, 2, 1823, 1824, 2, 1824, 1825, 2, 1825, 1826, 2, 1827, 1828, 2, 1828, 1829, 2, 1829, 1830, 2, 1830, 1831, 2, 1831, 1832, 2, 1832, 1833, 2, 1834, 1835, 2, 1835, 1836, 2, 1836, 1837, 2, 1837, 1838, 2, 1838, 1839, 2, 1839, 1840, 2, 1840, 1841, 2, 1841, 1842, 2, 1842, 1843, 2, 1843, 1844, 2, 1844, 1845, 2, 1845, 1846, 2, 1846, 1847, 2, 1847, 1848, 2, 1848, 1849, 2, 1849, 1850, 2, 1850, 1851, 2, 1851, 1852, 2, 1852, 1853, 2, 1853, 1854, 2, 1854, 1855, 2, 1855, 1856, 2, 1856, 1857, 2, 1857, 1858, 2, 1858, 1859, 2, 1859, 1860, 2, 1860, 1861, 2, 1861, 1862, 2, 1862, 1863, 2, 1863, 1864, 2, 1864, 1865, 2, 1865, 1866, 2, 1866, 1867, 2, 1867, 1868, 2, 1868, 1869, 2, 1869, 1870, 2, 1870, 1871, 2, 1871, 1872, 2, 1872, 1873, 2, 1873, 1874, 2, 1874, 1875, 2, 1875, 1876, 2, 1876, 1877, 2, 1877, 1878, 2, 1878, 1879, 2, 1879, 1880, 2, 1880, 1881, 2, 1881, 1882, 2, 1882, 1883, 2, 1883, 1884, 2, 1884, 1885, 2, 1885, 1886, 2, 1886, 1887, 2, 1887, 1888, 2, 1888, 1889, 2, 1888, 1911, 2, 1889, 1890, 2, 1890, 1891, 2, 1890, 2423, 2, 1892, 1893, 2, 1892, 2420, 2, 1893, 1894, 2, 1894, 1895, 2, 1895, 1896, 2, 1896, 1897, 2, 1897, 1898, 2, 1898, 1899, 2, 1899, 1900, 2, 1900, 1901, 2, 1901, 1902, 2, 1902, 1903, 2, 1903, 1904, 2, 1904, 1905, 2, 1905, 1906, 2, 1906, 1907, 2, 1907, 1908, 2, 1908, 1909, 2, 1909, 1910, 2, 1911, 1912, 2, 1912, 1913, 2, 1913, 1914, 2, 1914, 1915, 2, 1915, 1916, 2, 1916, 1917, 2, 1917, 1918, 2, 1918, 1919, 2, 1919, 1920, 2, 1920, 1921, 2, 1921, 1922, 2, 1922, 1923, 2, 1923, 1924, 2, 1924, 1925, 2, 1925, 1926, 2, 1926, 1927, 2, 1927, 1928, 2, 1928, 1929, 2, 1929, 1930, 2, 1930, 1931, 2, 1931, 1932, 2, 1932, 1933, 2, 1933, 1934, 2, 1934, 1935, 2, 1935, 1936, 2, 1936, 1937, 2, 1937, 1938, 2, 1938, 1939, 2, 1939, 1940, 2, 1940, 1941, 2, 1941, 1942, 2, 1942, 1943, 2, 1943, 1944, 2, 1944, 1945, 2, 1945, 1946, 2, 1946, 1947, 2, 1947, 1948, 2, 1948, 1949, 2, 1949, 1950, 2, 1950, 1951, 2, 1951, 1952, 2, 1952, 1953, 2, 1953, 1954, 2, 1954, 1955, 2, 1955, 1956, 2, 1956, 1957, 2, 1957, 1958, 2, 1958, 1959, 2, 1959, 1960, 2, 1960, 1961, 2, 1961, 1962, 2, 1962, 1963, 2, 1963, 1964, 2, 1963, 1967, 2, 1964, 1965, 2, 1964, 2819, 2, 1965, 1966, 2, 1967, 1968, 2, 1968, 1969, 2, 1969, 1970, 2, 1970, 1971, 2, 1971, 1972, 2, 1972, 1973, 2, 1973, 1974, 2, 1974, 1975, 2, 1975, 1976, 2, 1976, 1977, 2, 1977, 1978, 2, 1978, 1979, 2, 1979, 1980, 2, 1980, 1981, 2, 1981, 1982, 2, 1982, 1983, 2, 1983, 1984, 2, 1984, 1985, 2, 1985, 1986, 2, 1986, 1987, 2, 1987, 1988, 2, 1988, 1989, 2, 1989, 1990, 2, 1990, 1991, 2, 1992, 1993, 2, 1993, 1994, 2, 1994, 1995, 2, 1995, 1996, 2, 1996, 1997, 2, 1997, 1998, 2, 1998, 1999, 2, 1999, 2e3, 2, 2e3, 2001, 2, 2001, 2002, 2, 2002, 2003, 2, 2003, 2004, 2, 2004, 2005, 2, 2006, 2007, 2, 2007, 2008, 2, 2008, 2009, 2, 2010, 2011, 2, 2011, 2012, 2, 2012, 2013, 2, 2013, 2014, 2, 2014, 2015, 2, 2015, 2016, 2, 2016, 2017, 2, 2017, 2018, 2, 2018, 2019, 2, 2019, 2020, 2, 2020, 2021, 2, 2021, 2022, 2, 2022, 2023, 2, 2023, 2024, 2, 2024, 2025, 2, 2025, 2026, 2, 2026, 2027, 2, 2027, 2028, 2, 2028, 2029, 2, 2029, 2030, 2, 2030, 2031, 2, 2031, 2032, 2, 2032, 2033, 2, 2033, 2034, 2, 2034, 2035, 2, 2035, 2036, 2, 2036, 2037, 2, 2037, 2038, 2, 2038, 2039, 2, 2039, 2040, 2, 2040, 2041, 2, 2041, 2042, 2, 2042, 2043, 2, 2043, 2044, 2, 2044, 2045, 2, 2045, 2046, 2, 2046, 2047, 2, 2047, 2048, 2, 2048, 2049, 2, 2049, 2050, 2, 2050, 2051, 2, 2050, 2884, 2, 2051, 2052, 2, 2052, 2053, 2, 2053, 2054, 2, 2054, 2055, 2, 2056, 2057, 2, 2057, 2058, 2, 2058, 2059, 2, 2059, 2060, 2, 2060, 2061, 2, 2061, 2062, 2, 2062, 2063, 2, 2063, 2064, 2, 2064, 2065, 2, 2065, 2066, 2, 2066, 2067, 2, 2067, 2068, 2, 2068, 2069, 2, 2069, 2070, 2, 2070, 2071, 2, 2071, 2072, 2, 2072, 2073, 2, 2073, 2074, 2, 2074, 2075, 2, 2075, 2076, 2, 2076, 2077, 2, 2077, 2078, 2, 2078, 2079, 2, 2079, 2080, 2, 2080, 2081, 2, 2081, 2082, 2, 2082, 2083, 2, 2083, 2084, 2, 2084, 2085, 2, 2086, 2087, 2, 2087, 2088, 2, 2088, 2089, 2, 2089, 2090, 2, 2090, 2091, 2, 2091, 2092, 2, 2092, 2093, 2, 2093, 2094, 2, 2094, 2095, 2, 2095, 2096, 2, 2096, 2097, 2, 2097, 2098, 2, 2098, 2099, 2, 2099, 2100, 2, 2100, 2101, 2, 2101, 2102, 2, 2102, 2103, 2, 2103, 2104, 2, 2104, 2105, 2, 2105, 2106, 2, 2106, 2107, 2, 2107, 2108, 2, 2108, 2109, 2, 2109, 2110, 2, 2110, 2111, 2, 2111, 2112, 2, 2112, 2113, 2, 2114, 2115, 2, 2115, 2116, 2, 2116, 2117, 2, 2117, 2118, 2, 2118, 2119, 2, 2119, 2120, 2, 2120, 2121, 2, 2121, 2122, 2, 2122, 2123, 2, 2123, 2124, 2, 2124, 2125, 2, 2125, 2126, 2, 2126, 2127, 2, 2127, 2128, 2, 2128, 2129, 2, 2129, 2130, 2, 2130, 2131, 2, 2131, 2132, 2, 2132, 2133, 2, 2133, 2134, 2, 2135, 2136, 2, 2136, 2137, 2, 2137, 2138, 2, 2138, 2139, 2, 2139, 2140, 2, 2140, 2141, 2, 2141, 2142, 2, 2142, 2143, 2, 2143, 2144, 2, 2144, 2145, 2, 2145, 2146, 2, 2146, 2147, 2, 2147, 2148, 2, 2148, 2149, 2, 2149, 2150, 2, 2150, 2151, 2, 2151, 2152, 2, 2152, 2153, 2, 2153, 2154, 2, 2154, 2155, 2, 2155, 2156, 2, 2156, 2157, 2, 2157, 2158, 2, 2158, 2159, 2, 2159, 2160, 2, 2160, 2161, 2, 2161, 2162, 2, 2162, 2163, 2, 2163, 2357, 2, 2165, 2166, 2, 2166, 2167, 2, 2167, 2168, 2, 2168, 2169, 2, 2169, 2170, 2, 2170, 2171, 2, 2171, 2172, 2, 2172, 2173, 2, 2173, 2174, 2, 2174, 2175, 2, 2175, 2176, 2, 2176, 2177, 2, 2177, 2178, 2, 2178, 2179, 2, 2179, 2180, 2, 2180, 2181, 2, 2181, 2182, 2, 2182, 2183, 2, 2183, 2184, 2, 2184, 2185, 2, 2185, 2186, 2, 2186, 2187, 2, 2187, 2188, 2, 2188, 2189, 2, 2189, 2190, 2, 2190, 2191, 2, 2191, 2192, 2, 2192, 2193, 2, 2193, 2194, 2, 2194, 2195, 2, 2195, 2472, 2, 2196, 2197, 2, 2197, 2198, 2, 2198, 2199, 2, 2199, 2200, 2, 2200, 2201, 2, 2201, 2202, 2, 2202, 2203, 2, 2203, 2204, 2, 2204, 2205, 2, 2205, 2206, 2, 2206, 2207, 2, 2207, 2208, 2, 2208, 2209, 2, 2209, 2210, 2, 2210, 2211, 2, 2211, 2212, 2, 2212, 2213, 2, 2213, 2214, 2, 2214, 2215, 2, 2215, 2216, 2, 2217, 2218, 2, 2218, 2219, 2, 2219, 2220, 2, 2220, 2221, 2, 2221, 2222, 2, 2222, 2223, 2, 2223, 2224, 2, 2224, 2225, 2, 2225, 2226, 2, 2226, 2227, 2, 2227, 2228, 2, 2228, 2229, 2, 2229, 2230, 2, 2230, 2231, 2, 2231, 2232, 2, 2232, 2233, 2, 2233, 2234, 2, 2234, 2235, 2, 2235, 2236, 2, 2236, 2237, 2, 2237, 2238, 2, 2238, 2239, 2, 2239, 2240, 2, 2241, 2242, 2, 2242, 2243, 2, 2243, 2244, 2, 2244, 2245, 2, 2245, 2246, 2, 2246, 2247, 2, 2247, 2248, 2, 2248, 2249, 2, 2249, 2250, 2, 2250, 2251, 2, 2251, 2252, 2, 2252, 2253, 2, 2253, 2254, 2, 2254, 2255, 2, 2255, 2256, 2, 2256, 2257, 2, 2257, 2258, 2, 2258, 2259, 2, 2259, 2260, 2, 2260, 2261, 2, 2261, 2262, 2, 2262, 2263, 2, 2263, 2264, 2, 2264, 2265, 2, 2265, 2266, 2, 2266, 2267, 2, 2267, 2268, 2, 2268, 2269, 2, 2269, 2270, 2, 2270, 2271, 2, 2271, 2272, 2, 2272, 2273, 2, 2273, 2274, 2, 2274, 2275, 2, 2275, 2276, 2, 2276, 2277, 2, 2277, 2278, 2, 2278, 2279, 2, 2279, 2280, 2, 2280, 2281, 2, 2281, 2282, 2, 2282, 2283, 2, 2283, 2284, 2, 2284, 2285, 2, 2285, 2286, 2, 2286, 2287, 2, 2287, 2288, 2, 2288, 2289, 2, 2289, 2290, 2, 2290, 2291, 2, 2291, 2292, 2, 2292, 2293, 2, 2293, 2719, 2, 2294, 2295, 2, 2294, 2695, 2, 2295, 2296, 2, 2296, 2297, 2, 2297, 2298, 2, 2298, 2299, 2, 2299, 2300, 2, 2300, 2301, 2, 2301, 2302, 2, 2302, 2303, 2, 2303, 2304, 2, 2304, 2305, 2, 2305, 2306, 2, 2306, 2307, 2, 2307, 2308, 2, 2308, 2309, 2, 2309, 2310, 2, 2310, 2311, 2, 2311, 2312, 2, 2312, 2313, 2, 2313, 2314, 2, 2314, 2315, 2, 2315, 2316, 2, 2316, 2317, 2, 2317, 2318, 2, 2318, 2319, 2, 2319, 2320, 2, 2320, 2321, 2, 2321, 2322, 2, 2322, 2323, 2, 2323, 2324, 2, 2324, 2325, 2, 2325, 2326, 2, 2326, 2327, 2, 2327, 2328, 2, 2328, 2329, 2, 2329, 2330, 2, 2330, 2331, 2, 2331, 2332, 2, 2332, 2333, 2, 2333, 2334, 2, 2334, 2335, 2, 2335, 2336, 2, 2336, 2337, 2, 2337, 2338, 2, 2338, 2339, 2, 2339, 2340, 2, 2340, 2341, 2, 2341, 2342, 2, 2342, 2343, 2, 2343, 2344, 2, 2344, 2345, 2, 2345, 2346, 2, 2346, 2347, 2, 2347, 2348, 2, 2348, 2349, 2, 2349, 2350, 2, 2350, 2351, 2, 2351, 2352, 2, 2352, 2353, 2, 2353, 2354, 2, 2354, 2355, 2, 2355, 2356, 2, 2356, 2357, 2, 2358, 2359, 2, 2359, 2360, 2, 2360, 2361, 2, 2361, 2362, 2, 2362, 2363, 2, 2363, 2364, 2, 2364, 2365, 2, 2365, 2366, 2, 2366, 2367, 2, 2367, 2368, 2, 2368, 2369, 2, 2369, 2370, 2, 2370, 2371, 2, 2371, 2372, 2, 2372, 2373, 2, 2373, 2374, 2, 2374, 2375, 2, 2375, 2376, 2, 2376, 2377, 2, 2377, 2378, 2, 2378, 2379, 2, 2379, 2380, 2, 2380, 2381, 2, 2381, 2382, 2, 2382, 2383, 2, 2383, 2384, 2, 2384, 2385, 2, 2385, 2386, 2, 2386, 2387, 2, 2387, 2388, 2, 2388, 2389, 2, 2389, 2390, 2, 2390, 2391, 2, 2391, 2392, 2, 2392, 2393, 2, 2393, 2394, 2, 2394, 2395, 2, 2395, 2396, 2, 2396, 2397, 2, 2397, 2398, 2, 2398, 2399, 2, 2399, 2400, 2, 2400, 2401, 2, 2401, 2402, 2, 2402, 2403, 2, 2403, 2404, 2, 2404, 2405, 2, 2405, 2406, 2, 2406, 2407, 2, 2407, 2408, 2, 2408, 2409, 2, 2409, 2410, 2, 2410, 2411, 2, 2411, 2412, 2, 2412, 2413, 2, 2413, 2414, 2, 2414, 2415, 2, 2415, 2416, 2, 2416, 2417, 2, 2417, 2418, 2, 2418, 2419, 2, 2420, 2421, 2, 2421, 2422, 2, 2422, 2423, 2, 2424, 2425, 2, 2425, 2426, 2, 2426, 2427, 2, 2427, 2428, 2, 2428, 2429, 2, 2429, 2430, 2, 2430, 2431, 2, 2431, 2432, 2, 2432, 2433, 2, 2433, 2434, 2, 2434, 2435, 2, 2435, 2436, 2, 2436, 2437, 2, 2437, 2438, 2, 2438, 2439, 2, 2439, 2440, 2, 2440, 2441, 2, 2441, 2442, 2, 2442, 2443, 2, 2443, 2444, 2, 2444, 2445, 2, 2445, 2446, 2, 2446, 2447, 2, 2447, 2448, 2, 2448, 2449, 2, 2449, 2450, 2, 2450, 2451, 2, 2451, 2452, 2, 2452, 2453, 2, 2453, 2454, 2, 2454, 2455, 2, 2455, 2456, 2, 2456, 2457, 2, 2457, 2458, 2, 2458, 2459, 2, 2459, 2460, 2, 2460, 2461, 2, 2461, 2462, 2, 2462, 2463, 2, 2463, 2464, 2, 2464, 2465, 2, 2465, 2466, 2, 2466, 2467, 2, 2467, 2468, 2, 2468, 2469, 2, 2469, 2470, 2, 2470, 2471, 2, 2471, 2472, 2, 2473, 2507, 2, 2474, 2475, 2, 2475, 2476, 2, 2476, 2477, 2, 2477, 2478, 2, 2478, 2479, 2, 2479, 2480, 2, 2480, 2481, 2, 2481, 2482, 2, 2482, 2483, 2, 2483, 2484, 2, 2484, 2485, 2, 2485, 2486, 2, 2486, 2487, 2, 2487, 2488, 2, 2488, 2489, 2, 2489, 2490, 2, 2490, 2491, 2, 2491, 2492, 2, 2492, 2493, 2, 2493, 2494, 2, 2494, 2495, 2, 2495, 2496, 2, 2496, 2497, 2, 2497, 2498, 2, 2498, 2499, 2, 2499, 2500, 2, 2500, 2501, 2, 2501, 2502, 2, 2502, 2503, 2, 2503, 2504, 2, 2504, 2505, 2, 2505, 2506, 2, 2506, 2507, 2, 2508, 2623, 2, 2509, 2510, 2, 2510, 2511, 2, 2511, 2512, 2, 2512, 2513, 2, 2513, 2514, 2, 2514, 2515, 2, 2515, 2516, 2, 2516, 2517, 2, 2517, 2518, 2, 2518, 2519, 2, 2519, 2520, 2, 2520, 2521, 2, 2521, 2522, 2, 2522, 2523, 2, 2523, 2524, 2, 2524, 2525, 2, 2525, 2526, 2, 2526, 2527, 2, 2527, 2528, 2, 2528, 2529, 2, 2529, 2530, 2, 2530, 2531, 2, 2531, 2532, 2, 2532, 2533, 2, 2533, 2534, 2, 2534, 2535, 2, 2535, 2536, 2, 2536, 2537, 2, 2537, 2538, 2, 2538, 2539, 2, 2539, 2540, 2, 2540, 2541, 2, 2541, 2542, 2, 2542, 2543, 2, 2543, 2544, 2, 2544, 2545, 2, 2545, 2546, 2, 2546, 2547, 2, 2547, 2548, 2, 2548, 2549, 2, 2549, 2550, 2, 2550, 2551, 2, 2551, 2552, 2, 2552, 2553, 2, 2553, 2554, 2, 2554, 2555, 2, 2555, 2556, 2, 2556, 2557, 2, 2557, 2558, 2, 2558, 2559, 2, 2559, 2560, 2, 2560, 2561, 2, 2561, 2562, 2, 2562, 2563, 2, 2563, 2564, 2, 2564, 2565, 2, 2565, 2566, 2, 2566, 2567, 2, 2567, 2568, 2, 2568, 2569, 2, 2569, 2570, 2, 2570, 2571, 2, 2571, 2572, 2, 2572, 2573, 2, 2573, 2574, 2, 2574, 2575, 2, 2575, 2576, 2, 2576, 2577, 2, 2577, 2578, 2, 2578, 2579, 2, 2579, 2580, 2, 2580, 2581, 2, 2581, 2582, 2, 2582, 2583, 2, 2583, 2584, 2, 2584, 2585, 2, 2585, 2586, 2, 2586, 2587, 2, 2587, 2588, 2, 2588, 2589, 2, 2589, 2590, 2, 2590, 2591, 2, 2591, 2592, 2, 2592, 2593, 2, 2593, 2594, 2, 2594, 2595, 2, 2595, 2596, 2, 2596, 2597, 2, 2597, 2598, 2, 2598, 2599, 2, 2599, 2600, 2, 2600, 2601, 2, 2601, 2602, 2, 2602, 2603, 2, 2603, 2604, 2, 2604, 2605, 2, 2605, 2606, 2, 2606, 2607, 2, 2607, 2608, 2, 2608, 2609, 2, 2609, 2610, 2, 2610, 2611, 2, 2611, 2612, 2, 2612, 2613, 2, 2613, 2614, 2, 2614, 2615, 2, 2615, 2616, 2, 2616, 2617, 2, 2617, 2618, 2, 2618, 2619, 2, 2619, 2620, 2, 2620, 2621, 2, 2621, 2622, 2, 2622, 2623, 2, 2624, 2693, 2, 2625, 2626, 2, 2626, 2627, 2, 2627, 2628, 2, 2628, 2629, 2, 2629, 2630, 2, 2630, 2631, 2, 2631, 2632, 2, 2632, 2633, 2, 2633, 2634, 2, 2634, 2635, 2, 2635, 2636, 2, 2636, 2637, 2, 2637, 2638, 2, 2638, 2639, 2, 2639, 2640, 2, 2640, 2641, 2, 2641, 2642, 2, 2642, 2643, 2, 2643, 2644, 2, 2644, 2645, 2, 2645, 2646, 2, 2646, 2647, 2, 2647, 2648, 2, 2648, 2649, 2, 2649, 2650, 2, 2650, 2651, 2, 2651, 2652, 2, 2652, 2653, 2, 2653, 2654, 2, 2654, 2655, 2, 2655, 2656, 2, 2656, 2657, 2, 2657, 2658, 2, 2658, 2659, 2, 2659, 2660, 2, 2660, 2661, 2, 2661, 2662, 2, 2662, 2663, 2, 2663, 2664, 2, 2664, 2665, 2, 2665, 2666, 2, 2666, 2667, 2, 2667, 2668, 2, 2668, 2669, 2, 2669, 2670, 2, 2670, 2671, 2, 2671, 2672, 2, 2672, 2673, 2, 2673, 2674, 2, 2674, 2675, 2, 2675, 2676, 2, 2676, 2677, 2, 2677, 2678, 2, 2678, 2679, 2, 2679, 2680, 2, 2680, 2681, 2, 2681, 2682, 2, 2682, 2683, 2, 2683, 2684, 2, 2684, 2685, 2, 2685, 2686, 2, 2686, 2687, 2, 2687, 2688, 2, 2688, 2689, 2, 2689, 2690, 2, 2690, 2691, 2, 2691, 2692, 2, 2692, 2693, 2, 2694, 2717, 2, 2695, 2696, 2, 2696, 2697, 2, 2697, 2698, 2, 2698, 2699, 2, 2699, 2700, 2, 2700, 2701, 2, 2701, 2702, 2, 2702, 2703, 2, 2703, 2704, 2, 2704, 2705, 2, 2705, 2706, 2, 2706, 2707, 2, 2707, 2708, 2, 2708, 2709, 2, 2709, 2710, 2, 2710, 2711, 2, 2711, 2712, 2, 2712, 2713, 2, 2713, 2714, 2, 2714, 2715, 2, 2715, 2716, 2, 2716, 2717, 2, 2718, 2751, 2, 2719, 2720, 2, 2720, 2721, 2, 2721, 2722, 2, 2722, 2723, 2, 2723, 2724, 2, 2724, 2725, 2, 2725, 2726, 2, 2726, 2727, 2, 2727, 2728, 2, 2728, 2729, 2, 2729, 2730, 2, 2730, 2731, 2, 2731, 2732, 2, 2732, 2733, 2, 2733, 2734, 2, 2734, 2735, 2, 2735, 2736, 2, 2736, 2737, 2, 2737, 2738, 2, 2738, 2739, 2, 2739, 2740, 2, 2740, 2741, 2, 2741, 2742, 2, 2742, 2743, 2, 2743, 2744, 2, 2744, 2745, 2, 2745, 2746, 2, 2746, 2747, 2, 2747, 2748, 2, 2748, 2749, 2, 2749, 2750, 2, 2750, 2751, 2, 2752, 2817, 2, 2753, 2754, 2, 2754, 2755, 2, 2755, 2756, 2, 2756, 2757, 2, 2757, 2758, 2, 2758, 2759, 2, 2759, 2760, 2, 2760, 2761, 2, 2761, 2762, 2, 2762, 2763, 2, 2763, 2764, 2, 2764, 2765, 2, 2765, 2766, 2, 2766, 2767, 2, 2767, 2768, 2, 2768, 2769, 2, 2769, 2770, 2, 2770, 2771, 2, 2771, 2772, 2, 2772, 2773, 2, 2773, 2774, 2, 2774, 2775, 2, 2775, 2776, 2, 2776, 2777, 2, 2777, 2778, 2, 2778, 2779, 2, 2779, 2780, 2, 2780, 2781, 2, 2781, 2782, 2, 2782, 2783, 2, 2783, 2784, 2, 2784, 2785, 2, 2785, 2786, 2, 2786, 2787, 2, 2787, 2788, 2, 2788, 2789, 2, 2789, 2790, 2, 2790, 2791, 2, 2791, 2792, 2, 2792, 2793, 2, 2793, 2794, 2, 2794, 2795, 2, 2795, 2796, 2, 2796, 2797, 2, 2797, 2798, 2, 2798, 2799, 2, 2799, 2800, 2, 2800, 2801, 2, 2801, 2802, 2, 2802, 2803, 2, 2803, 2804, 2, 2804, 2805, 2, 2805, 2806, 2, 2806, 2807, 2, 2807, 2808, 2, 2808, 2809, 2, 2809, 2810, 2, 2810, 2811, 2, 2811, 2812, 2, 2812, 2813, 2, 2813, 2814, 2, 2814, 2815, 2, 2815, 2816, 2, 2816, 2817, 2, 2818, 2882, 2, 2819, 2820, 2, 2820, 2821, 2, 2821, 2822, 2, 2822, 2823, 2, 2823, 2824, 2, 2824, 2825, 2, 2825, 2826, 2, 2826, 2827, 2, 2827, 2828, 2, 2828, 2829, 2, 2829, 2830, 2, 2830, 2831, 2, 2831, 2832, 2, 2832, 2833, 2, 2833, 2834, 2, 2834, 2835, 2, 2835, 2836, 2, 2836, 2837, 2, 2837, 2838, 2, 2838, 2839, 2, 2839, 2840, 2, 2840, 2841, 2, 2841, 2842, 2, 2842, 2843, 2, 2843, 2844, 2, 2844, 2845, 2, 2845, 2846, 2, 2846, 2847, 2, 2847, 2848, 2, 2848, 2849, 2, 2849, 2850, 2, 2850, 2851, 2, 2851, 2852, 2, 2852, 2853, 2, 2853, 2854, 2, 2854, 2855, 2, 2855, 2856, 2, 2856, 2857, 2, 2857, 2858, 2, 2858, 2859, 2, 2859, 2860, 2, 2860, 2861, 2, 2861, 2862, 2, 2862, 2863, 2, 2863, 2864, 2, 2864, 2865, 2, 2865, 2866, 2, 2866, 2867, 2, 2867, 2868, 2, 2868, 2869, 2, 2869, 2870, 2, 2870, 2871, 2, 2871, 2872, 2, 2872, 2873, 2, 2873, 2874, 2, 2874, 2875, 2, 2875, 2876, 2, 2876, 2877, 2, 2877, 2878, 2, 2878, 2879, 2, 2879, 2880, 2, 2880, 2881, 2, 2881, 2882, 2, 2883, 2973, 2, 2884, 2885, 2, 2885, 2886, 2, 2886, 2887, 2, 2887, 2888, 2, 2888, 2889, 2, 2889, 2890, 2, 2890, 2891, 2, 2891, 2892, 2, 2892, 2893, 2, 2893, 2894, 2, 2894, 2895, 2, 2895, 2896, 2, 2896, 2897, 2, 2897, 2898, 2, 2898, 2899, 2, 2899, 2900, 2, 2900, 2901, 2, 2901, 2902, 2, 2902, 2903, 2, 2903, 2904, 2, 2904, 2905, 2, 2905, 2906, 2, 2906, 2907, 2, 2907, 2908, 2, 2908, 2909, 2, 2909, 2910, 2, 2910, 2911, 2, 2911, 2912, 2, 2912, 2913, 2, 2913, 2914, 2, 2914, 2915, 2, 2915, 2916, 2, 2916, 2917, 2, 2917, 2918, 2, 2918, 2919, 2, 2919, 2920, 2, 2920, 2921, 2, 2921, 2922, 2, 2922, 2923, 2, 2923, 2924, 2, 2924, 2925, 2, 2925, 2926, 2, 2926, 2927, 2, 2927, 2928, 2, 2928, 2929, 2, 2929, 2930, 2, 2930, 2931, 2, 2931, 2932, 2, 2932, 2933, 2, 2933, 2934, 2, 2934, 2935, 2, 2935, 2936, 2, 2936, 2937, 2, 2937, 2938, 2, 2938, 2939, 2, 2939, 2940, 2, 2940, 2941, 2, 2941, 2942, 2, 2942, 2943, 2, 2943, 2944, 2, 2944, 2945, 2, 2945, 2946, 2, 2946, 2947, 2, 2947, 2948, 2, 2948, 2949, 2, 2949, 2950, 2, 2950, 2951, 2, 2951, 2952, 2, 2952, 2953, 2, 2953, 2954, 2, 2954, 2955, 2, 2955, 2956, 2, 2956, 2957, 2, 2957, 2958, 2, 2958, 2959, 2, 2959, 2960, 2, 2960, 2961, 2, 2961, 2962, 2, 2962, 2963, 2, 2963, 2964, 2, 2964, 2965, 2, 2965, 2966, 2, 2966, 2967, 2, 2967, 2968, 2, 2968, 2969, 2, 2969, 2970, 2, 2970, 2971, 2, 2971, 2972, 2, 2972, 2973, 2, 2974, 3007, 2, 2975, 2976, 2, 2976, 2977, 2, 2977, 2978, 2, 2978, 2979, 2, 2979, 2980, 2, 2980, 2981, 2, 2981, 2982, 2, 2982, 2983, 2, 2983, 2984, 2, 2984, 2985, 2, 2985, 2986, 2, 2986, 2987, 2, 2987, 2988, 2, 2988, 2989, 2, 2989, 2990, 2, 2990, 2991, 2, 2991, 2992, 2, 2992, 2993, 2, 2993, 2994, 2, 2994, 2995, 2, 2995, 2996, 2, 2996, 2997, 2, 2997, 2998, 2, 2998, 2999, 2, 2999, 3e3, 2, 3e3, 3001, 2, 3001, 3002, 2, 3002, 3003, 2, 3003, 3004, 2, 3004, 3005, 2, 3005, 3006, 2, 3006, 3007, 2], "water": [[24, [1809, -30, 1848, 23, 1883, 72, 1914, 121, 1942, 170, 1965, 223, 1984, 280, 2e3, 343, 2013, 413, 2024, 491, 2034, 576, 2043, 668, 2053, 766, 2063, 870, 2076, 977, 2092, 1085, 2111, 1193, 2134, 1299, 2162, 1401, 2195, 1497, 2234, 1585, 2277, 1667, 2325, 1739, 2378, 1804, 2435, 1861, 2495, 1911, 2559, 1956, 2626, 1997, 2697, 2035, 2771, 2073, 2847, 2113, 2924, 2156, 3e3, 2204, 3075, 2259, 3147, 2320, 3216, 2390, 3282, 2466, 3343, 2549, 3400, 2638, 3453, 2731, 3501, 2827, 3545, 2924, 3586, 3019, 3623, 3112, 3657, 3200, 3689, 3283, 3720, 3358, 3749, 3427, 3777, 3488, 3806, 3542, 3834, 3591, 3863, 3635, 3891, 3675, 3920, 3715, 3949, 3756, 3976, 3799, 4003, 3848, 4032, 3903, 4062, 3966, 4094, 4038, 4127, 4120, 4160, 4210, 4192, 4309, 4222, 4415, 4249, 4528, 4274, 4644, 4295, 4763, 4311, 4881, 4323, 4998, 4330, 5111, 4333, 5218, 4331, 5319, 4325, 5411, 4315, 5496, 4301, 5573, 4286, 5642, 4269, 5705, 4251, 5762, 4234, 5816, 4218, 5868, 4205, 5920, 4194, 5973, 4188, 6030, 4186, 6092, 4191, 6161, 4203, 6238, 4222, 6325, 4249, 6420, 4283, 6522, 4323, 6630, 4369, 6743, 4421, 6859, 4477, 6974, 4537, 7088, 4599, 7199, 4663, 7303, 4728, 7401, 4792, 7491, 4855, 7572, 4916, 7644, 4975, 7708, 5030, 7763, 5082, 7812, 5130, 7856, 5174, 7897, 5215, 7935, 5252, 7974, 5287, 8014, 5319, 8058, 5350, 8106, 5380, 8158, 5410, 8216, 5440, 8279, 5472, 8345, 5507, 8415, 5545, 8486, 5590, 8559, 5642, 8630, 5702, 8699, 5768, 8764, 5843, 8823, 5924, 8875, 6011, 8919, 6104, 8953, 6202, 8979, 6304, 8996, 6409, 9006, 6516, 9009, 6624, 9007, 6732, 9003, 6839, 8997, 6944, 8993, 7045, 8992, 7144, 8996, 7238, 9007, 7327, 9024, 7411, 9051, 7490, 9085, 7565, 9128, 7635, 9178, 7700, 9234, 7761, 9294, 7819, 9358, 7875, 9423, 7929, 9487, 7981, 9549, 8033, 9607, 8087, 9660, 8145, 9705, 8209, 9744, 8278, 9775, 8352, 9799, 8431, 9818, 8516, 9832, 8605, 9844, 8699, 9856, 8796, 9869, 8897, 9884, 8998, 9905, 9101, 9933, 9204, 9968, 9305, 10012, 9403, 10064, 9498, 10125, 9589, 10194, 9674, 10269, 9753, 10350, 9825, 10434, 9890, 10520, 9947, 10606, 9997, 10689, 10038, 10769, 10073, 10843, 10100, 10911, 10120, 10972, 10134, 11027, 10145, 11075, 10156, 11119, 10167, 11159, 10178, 11197, 10192, 11235, 10208, 11275, 10227, 11318, 10249, 11366, 10275, 11421, 10304, 11485, 10338, 11557, 10374, 11638, 10413, 11729, 10455, 11829, 10499, 11936, 10543, 12050, 10587, 12168, 10631, 12289, 10672, 12410, 10711, 12530, 10745, 12647, 10775, 12760, 10799, 12866, 10817, 12966]], [11, [12982, 1563, 12929, 1571, 12874, 1581, 12817, 1594, 12759, 1608, 12701, 1626, 12641, 1646, 12581, 1669, 12521, 1695, 12460, 1724, 12401, 1755, 12342, 1788, 12284, 1822, 12227, 1857, 12171, 1892, 12118, 1927, 12066, 1960, 12016, 1992, 11968, 2021, 11922, 2047, 11878, 2070, 11836, 2089, 11796, 2105, 11757, 2116, 11720, 2123, 11685, 2127, 11650, 2128, 11616, 2126, 11582, 2121, 11549, 2115, 11515, 2107, 11481, 2099, 11446, 2091, 11411, 2084, 11374, 2078, 11335, 2075, 11295, 2073, 11253, 2075, 11209, 2079, 11162, 2086, 11114, 2096, 11064, 2108, 11012, 2123, 10958, 2140, 10903, 2158, 10846, 2177, 10787, 2197, 10728, 2215, 10668, 2233, 10608, 2249, 10547, 2262, 10487, 2271, 10427, 2277, 10367, 2278, 10309, 2274, 10252, 2266, 10197, 2254, 10143, 2237, 10092, 2217, 10042, 2193, 9994, 2166, 9948, 2138, 9904, 2108, 9862, 2077, 9822, 2046, 9784, 2016, 9746, 1988, 9711, 1961, 9676, 1937, 9642, 1915, 9608, 1897, 9574, 1882, 9540, 1871, 9506, 1862, 9470, 1857, 9434, 1854, 9396, 1853, 9357, 1854, 9316, 1856, 9274, 1859, 9229, 1861, 9182, 1863, 9133, 1864, 9083, 1862, 9030, 1859, 8975, 1853, 8919, 1845, 8861, 1834, 8803, 1820, 8743, 1805, 8682, 1787, 8621, 1768, 8560, 1748, 8500, 1727, 8439, 1707, 8380, 1688, 8321, 1671, 8264, 1655, 8208, 1642, 8154, 1631, 8101, 1623, 8049, 1619, 8e3, 1618, 7953, 1621, 7907, 1628, 7863, 1639, 7821, 1653, 7780, 1669, 7740, 1689, 7702, 1710, 7664, 1732, 7627, 1755, 7590, 1778, 7554, 1800, 7517, 1820, 7479, 1839, 7441, 1855, 7402, 1869, 7361, 1879, 7319, 1886, 7275, 1891, 7229, 1892, 7182, 1890, 7132, 1886, 7081, 1880, 7028, 1873, 6973, 1865, 6917, 1857, 6859, 1850, 6800, 1843, 6740, 1839, 6680, 1837, 6619, 1837, 6558, 1841, 6498, 1848, 6438, 1859, 6379, 1874, 6321, 1891, 6265, 1912, 6210, 1936, 6158, 1962, 6107, 1990, 6059, 2019, 6014, 2049, 5971, 2078, 5930, 2106, 5892, 2133, 5856, 2158, 5823, 2181, 5791, 2201, 5761, 2219, 5732, 2235, 5705, 2248, 5678, 2259, 5651, 2268, 5625, 2275, 5599, 2281, 5572, 2286, 5544, 2291, 5516, 2296, 5486, 2303, 5455, 2311, 5422, 2322, 5388, 2336, 5352, 2353, 5314, 2374, 5274, 2399, 5232, 2428, 5189, 2461, 5144, 2498, 5098, 2539, 5051, 2584, 5003, 2631, 4954, 2681, 4905, 2733, 4856, 2786, 4807, 2839, 4758, 2892, 4711, 2944, 4664, 2994, 4619, 3043, 4576, 3089, 4534, 3133, 4495, 3173, 4457, 3211, 4422, 3246, 4390, 3278, 4359, 3307, 4330, 3335, 4304, 3362, 4280, 3387, 4257, 3413, 4236, 3438, 4217, 3465, 4198, 3494, 4181, 3525, 4163, 3559, 4146, 3596, 4129, 3636, 4112, 3680]]], "start": [0, 1010], "exits": { "w": [0, 1010], "e": [12800, 1200], "se": [12800, 11700], "n": [5210, 0], "s": [3e3, 12800] }, "pads": [[10560, 5985, 11560, 6225, 13, 0], [10930, 6120, 10930, 6280, 6, 0], [11060, 6150, 11060, 6280, 6, 0]] };

  // js/world/karzhan.js
  var KZ_SIZE = karzhanData_default.size;
  var KZ_SEED = karzhanData_default.seed;
  var INST = [null, "base", "depot", "industry"];
  var THEMES = { base: ["compound", "checkpoint"], depot: ["industrial", "park"], industry: ["industrial", "gas"] };
  var N = 256;
  var CELL2 = 50;
  var HF = null;
  var heights = () => {
    if (HF) return HF;
    const s = atob(karzhanData_default.h), a = new Float32Array(N * N), k = karzhanData_default.hm / 255;
    for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i) * k;
    return HF = a;
  };
  var ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  var segd = (s, x, y) => {
    const dx = s[2] - s[0], dy = s[3] - s[1], t = clamp(((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(x - s[0] - dx * t, y - s[1] - dy * t);
  };
  var boxd = (r, x, y) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
  var hits = (a, b, m = 0) => a[0] - m < b[2] && b[0] - m < a[2] && a[1] - m < b[3] && b[1] - m < a[3];
  var Karzhan = class extends Territory {
    constructor() {
      super(karzhanData_default.seed, karzhanData_default.size);
      this.kz = true;
      this.name = karzhanData_default.name;
      this.start = { x: 3266, y: 1490, dir: 0, n: "Base Falcon" };
    }
    // ---------------------------------------------------------------- relieve
    // altura en metros (superficie cúbica: sin escalones entre muestras)
    height(x, y) {
      const F = heights(), u = x / CELL2 - 0.5, v = y / CELL2 - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, w = (t) => [(1 - t) ** 3 / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6], A = w(a), B = w(b);
      let h = 0;
      for (let q = 0; q < 4; q++) {
        const Y = clamp(j - 1 + q, 0, N - 1) * N;
        let r = 0;
        for (let p = 0; p < 4; p++) r += A[p] * F[Y + clamp(i - 1 + p, 0, N - 1)];
        h += B[q] * r;
      }
      return h;
    }
    grad(x, y) {
      const e = 9;
      return [(this.height(x + e, y) - this.height(x - e, y)) / (2 * e), (this.height(x, y + e) - this.height(x, y - e)) / (2 * e)];
    }
    slope(x, y) {
      const g = this.grad(x, y);
      return Math.hypot(g[0], g[1]);
    }
    // luz de ladera, de 0 a 1 (0,5 en llano), con el sol al noroeste
    shade(x, y, g = this.grad(x, y)) {
      return clamp(0.5 + (g[0] * 0.62 + g[1] * 0.62) * 0.95 - Math.hypot(g[0], g[1]) * 0.12, 0, 1);
    }
    // roca: metros que sale del suelo en un punto (0: se pisa). Franjas que siguen las curvas de nivel, con pasos entre ellas
    rock(x, y, s, h) {
      if (s === void 0) s = this.slope(x, y);
      const st = ss(0.2, 0.52, s);
      if (st <= 0.02) return 0;
      if (h === void 0) h = this.height(x, y);
      const lf = fbm(x * 0.011, y * 0.011, 3, 611), t = h / 24 + lf * 2.1, f = 1 - Math.abs(t - Math.floor(t) - 0.5) * 2, mf = fbm(x * 0.17, y * 0.17, 3, 77), gap = ss(0.56, 0.66, fbm(x * 0.021 + 40, y * 0.021, 2, 931));
      const v = st * (ss(0.35, 0.9, f) * 0.95 + (mf - 0.5) * 1.5) - 0.42 - gap * 1.2;
      if (v <= 0) return 0;
      const k = this.clear(x, y);
      if (k <= 0) return 0;
      const q = (0.35 + v * 8.5) * (0.72 + 0.56 * vnoise(x * 0.55, y * 0.55, 13)) * k;
      return q < 0.3 ? 0 : Math.min(6.2, q);
    }
    // 0 donde no puede haber roca (vías, poblaciones, posiciones, huertas, río), 1 lejos de todo eso
    clear(x, y) {
      const d = this.road(x, y).d;
      if (d < 2.2) return 0;
      let k = ss(2.2, 8, d);
      const L = this.local(x, y);
      for (const r of L.sites) k = Math.min(k, ss(5, 16, boxd(r, x, y)));
      for (const p of L.posts) k = Math.min(k, ss(p.kind === "redoubt" || p.kind === "radio" ? 21 : 16, 30, Math.hypot(p.x - x, p.y - y)));
      for (const f of L.fields) k = Math.min(k, ss(1, 4, boxd(f.r, x, y)));
      for (const p of this.pads) k = Math.min(k, ss(4, 30, segd(p, x, y) - p[4]));
      return k > 0 ? Math.min(k, ss(3, 14, this.wadiD(x, y))) : 0;
    }
    // lo que hay cerca del trozo de un punto
    local(x, y) {
      const C = this.C, k = clamp(Math.floor(y / CH_M), 0, C - 1) * C + clamp(Math.floor(x / CH_M), 0, C - 1);
      let L = this.loc.get(k);
      if (L) return L;
      const X = k % C * CH_M, Y = (k / C | 0) * CH_M, B = [X, Y, X + CH_M, Y + CH_M];
      L = { sites: this.sites.filter((s) => hits(s.r, B, 20)).map((s) => s.r), posts: this.posts ? this.posts.filter((p) => p.x > X - 32 && p.x < X + 96 && p.y > Y - 32 && p.y < Y + 96) : [], fields: (this.fields || []).filter((f) => hits(f.r, B, 6)) };
      if (this.done) this.loc.set(k, L);
      return L;
    }
    // ---------------------------------------------------------------- poblaciones y sectores
    placeSites() {
      this.loc = /* @__PURE__ */ new Map();
      this.done = false;
      this.pads = karzhanData_default.pads;
      this.secs = karzhanData_default.secs.map(([t, n, x, y], i) => ({ id: i + 1, t, n, x, y, sites: [], posts: [] }));
      const cap2 = {};
      karzhanData_default.sites.forEach(([a, b, c, d, town2, ay, sec, name, k], i) => {
        const inst = INST[k], S3 = sec ? this.secs[sec - 1] : null, s = { id: i + 1, kind: town2 ? "town" : "village", c: [a, b, c, d], r: [a * CH_M, b * CH_M, c * CH_M, d * CH_M], ay, sec, seed: Math.imul(karzhanData_default.seed ^ Math.imul(i + 11, 2654435761), 1597334677) >>> 0, name: S3 ? S3.n : name, budget: town2 ? 24 : inst === "base" ? 18 : inst ? 11 : sec ? 9 : 0 };
        if (inst) {
          s.inst = inst;
          s.themes = THEMES[inst];
        }
        this.sites.push(s);
        if (S3) S3.sites.push(s);
      });
      for (const S3 of this.secs) {
        S3.r = S3.sites.length ? S3.sites.reduce((q, s) => [Math.min(q[0], s.r[0]), Math.min(q[1], s.r[1]), Math.max(q[2], s.r[2]), Math.max(q[3], s.r[3])], [1e9, 1e9, 0, 0]) : [S3.x - 24, S3.y - 24, S3.x + 24, S3.y + 24];
      }
      for (const S3 of this.secs) {
        if (S3.t !== "capital") continue;
        let b = null;
        for (const s of S3.sites) {
          const w = s.r[2] - s.r[0], h = s.r[3] - s.r[1], x = Math.round(clamp(S3.x - s.r[0], PLAZA[0] / 2 + 12, w - PLAZA[0] / 2 - 12));
          for (const side of ["n", "s"]) {
            if ((side === "n" ? s.ay - 7.5 : h - s.ay - 7.5) < PLAZA[1] + 3) continue;
            const y = s.ay + (side === "n" ? -1 : 1) * (7.5 + PLAZA[1] / 2), d = Math.hypot(s.r[0] + x - S3.x, s.r[1] + y - S3.y);
            if (!b || d < b.d) b = { d, s, x, side, y };
          }
        }
        if (b) {
          b.s.plaza = { x: b.x, side: b.side };
          S3.pz = [b.s.r[0] + b.x, b.s.r[1] + b.y - (b.side === "s" ? 2 : -2)];
        }
      }
    }
    secAt(x, y, m = 0) {
      let b = null, bd = 1e9;
      for (const S3 of this.secs) {
        const d = boxd(S3.r, x, y);
        if (d <= m && d < bd) {
          bd = d;
          b = S3;
        }
      }
      return b;
    }
    // ---------------------------------------------------------------- agua
    placeWadi() {
      this.wadis = [{ water: 1 }];
      this.wnear = /* @__PURE__ */ new Map();
      this.water = karzhanData_default.water;
      for (const [w, P2] of karzhanData_default.water) for (let i = 0; i + 3 < P2.length; i += 2) {
        const s = [P2[i], P2[i + 1], P2[i + 2], P2[i + 3], w / 2], m = 90;
        for (let Y = Math.floor((Math.min(s[1], s[3]) - m) / CH_M); Y <= (Math.max(s[1], s[3]) + m) / CH_M; Y++) for (let X = Math.floor((Math.min(s[0], s[2]) - m) / CH_M); X <= (Math.max(s[0], s[2]) + m) / CH_M; X++) {
          const k = Y * this.C + X, L = this.wnear.get(k);
          if (L) L.push(s);
          else this.wnear.set(k, [s]);
        }
      }
    }
    wadiD(x, y) {
      const L = this.wnear.get(Math.floor(y / CH_M) * this.C + Math.floor(x / CH_M));
      if (!L) return 1e9;
      let d = 1e9;
      for (const s of L) d = Math.min(d, segd(s, x, y) - s[4]);
      return d + (vnoise(x * 0.06, y * 0.06, 21) - 0.5) * 7;
    }
    // ---------------------------------------------------------------- vías
    buildRoads() {
      this.gn = 0;
      this.V = [];
      for (let i = 0; i < karzhanData_default.v.length; i += 2) this.V.push({ id: i / 2, x: karzhanData_default.v[i], y: karzhanData_default.v[i + 1], adj: [], fix: false });
      for (const i of karzhanData_default.fix) this.V[i].fix = true;
      const at = (x, y) => this.V.find((v) => v.fix && Math.abs(v.x - x) < 0.2 && Math.abs(v.y - y) < 0.2), inn = /* @__PURE__ */ new Set();
      for (const s of this.sites) {
        const y = s.r[1] + s.ay;
        s.w = at(s.r[0], y);
        s.e = at(s.r[2], y);
        inn.add(Math.min(s.w.id, s.e.id) * 1e5 + Math.max(s.w.id, s.e.id));
      }
      this.segs = [];
      for (let i = 0; i < karzhanData_default.e.length; i += 3) {
        const a = this.V[karzhanData_default.e[i]], b = this.V[karzhanData_default.e[i + 1]], cls = karzhanData_default.e[i + 2] === 1 ? "road" : "track", L = Math.hypot(a.x - b.x, a.y - b.y);
        a.adj.push({ v: b, cls });
        b.adj.push({ v: a, cls });
        if (!inn.has(Math.min(a.id, b.id) * 1e5 + Math.max(a.id, b.id)) && L > 0.01) this.segs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, L, cls, hw: cls === "road" ? 4.2 : 2.3 });
      }
      this.exits = {};
      for (const k in karzhanData_default.exits) this.exits[k] = at(...karzhanData_default.exits[k]) || this.V.reduce((q, v) => Math.hypot(v.x - karzhanData_default.exits[k][0], v.y - karzhanData_default.exits[k][1]) < Math.hypot(q.x - karzhanData_default.exits[k][0], q.y - karzhanData_default.exits[k][1]) ? v : q);
      this.index();
    }
    free(r, m) {
      return r[0] > 12 && r[1] > 12 && r[2] < karzhanData_default.size - 12 && r[3] < karzhanData_default.size - 12 && !this.sites.some((s) => hits(s.r, r, m)) && !this.pads.some((p) => segd(p, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2) < p[4] + Math.hypot(r[2] - r[0], r[3] - r[1]) / 2 + 12);
    }
    // huertas: alrededor de donde vive gente y, sobre todo, en la vega de los ríos
    placeFields(R2) {
      this.fields = [];
      const put = (X, Y, w, h, id) => {
        const r = [X - w / 2, Y - h / 2, X + w / 2, Y + h / 2].map((v) => Math.round(v * 2) / 2);
        if (!this.free(r, 6) || this.fields.some((f) => hits(f.r, r, 4)) || this.slope(X, Y) > 0.09) return false;
        for (let y = r[1]; y <= r[3]; y += 5) for (let x = r[0]; x <= r[2]; x += 5) if (this.road(x, y).d < 5 || this.wadiD(x, y) < 6) return false;
        const rot = R2.int(0, 2), wall2 = R2.chance(0.55);
        this.fields.push({ r, s: id, v: rot, wall: wall2, gx: R2.range(r[0] + 5, r[2] - 5), gy: R2.range(r[1] + 5, r[3] - 5) });
        return true;
      };
      for (const s of this.sites) {
        if (s.inst) continue;
        const n = s.kind === "town" ? 5 : 4;
        for (let k = 0, q = 0; k < n * 5 && q < n; k++) {
          const w = R2.range(26, 52), h = R2.range(20, 40), a = R2.range(0, 6.283);
          if (put((s.r[0] + s.r[2]) / 2 + Math.cos(a) * ((s.r[2] - s.r[0]) / 2 + w / 2 + 10), (s.r[1] + s.r[3]) / 2 + Math.sin(a) * ((s.r[3] - s.r[1]) / 2 + h / 2 + 10), w, h, s.id)) q++;
        }
      }
      for (const [wd, P2] of karzhanData_default.water) for (let i = 0; i + 3 < P2.length; i += 2) {
        const dx = P2[i + 2] - P2[i], dy = P2[i + 3] - P2[i + 1], l = Math.hypot(dx, dy) || 1;
        for (const sd of [-1, 1]) for (const o of [38, 86]) if (R2.chance(o < 50 ? 0.62 : 0.3)) {
          const j = R2.range(-14, 14), t = R2.next();
          put(P2[i] + dx * t - dy / l * sd * (wd / 2 + o + j), P2[i + 1] + dy * t + dx / l * sd * (wd / 2 + o + j), R2.range(28, 50), R2.range(22, 40), 0);
        }
      }
    }
    // ---------------------------------------------------------------- posiciones de la milicia
    placePosts(R2) {
      this.posts = [];
      const C = this.C, S3 = karzhanData_default.size, key = (x, y) => Math.floor(y / CH_M) * C + Math.floor(x / CH_M), put = (kind, x, y, dir, sec, nu = 1) => {
        const p = { id: this.posts.length, kind, x, y, dir, key: key(x, y), nu, sec };
        this.posts.push(p);
        if (sec) this.secs[sec - 1].posts.push(p);
        return p;
      };
      const room = (x, y, m) => {
        const a = x % CH_M, b = y % CH_M;
        return x > 90 && y > 90 && x < S3 - 90 && y < S3 - 90 && a >= m && b >= m && a <= CH_M - m && b <= CH_M - m && !this.siteOfChunk(Math.floor(x / CH_M), Math.floor(y / CH_M)) && !this.posts.some((p) => p.key === key(x, y));
      };
      const flat = (x, y, r) => {
        const h = this.height(x, y);
        return [0, 1, 2, 3, 4, 5].every((k) => Math.abs(this.height(x + Math.cos(k * 1.047) * r, y + Math.sin(k * 1.047) * r) - h) < r * 0.16);
      }, home = (x, y) => Math.hypot(x - 16, y - this.exits.w.y) > 520;
      const busy = (x, y, r, gap) => this.posts.some((p) => Math.hypot(p.x - x, p.y - y) < gap) || !this.free([x - r, y - r, x + r, y + r], 6) || this.fields.some((f) => hits(f.r, [x - r, y - r, x + r, y + r]));
      const dirTo = (x, y, sg) => {
        const w = clamp(((x - sg.ax) * (sg.bx - sg.ax) + (y - sg.ay) * (sg.by - sg.ay)) / (sg.L * sg.L), 0, 1);
        return Math.atan2(sg.ay + (sg.by - sg.ay) * w - y, sg.ax + (sg.bx - sg.ax) * w - x);
      };
      for (const s of this.secs) if (s.t === "torre") put("radio", s.x, s.y, Math.atan2(S3 / 2 - s.y, S3 / 2 - s.x), s.id);
      const M = { redoubt: [20, 17, 24, 80], dugin: [13, 9, 14, 46], trench: [17, 15, 18, 70], pit: [12, 8, 30, 160], nest: [11, 7, 10, 40], fort: [16, 12, 18, 50], obs: [16, 6, 45, 400] };
      const off = (kind, s, r0, r1) => {
        const [m, r, d0, d1] = M[kind];
        for (let t = 0; t < 260; t++) {
          const a = R2.range(0, 6.283), q = R2.range(r0, r1), x = s.x + Math.cos(a) * ((s.r ? (s.r[2] - s.r[0]) / 2 : 0) + q), y = s.y + Math.sin(a) * ((s.r ? (s.r[3] - s.r[1]) / 2 : 0) + q);
          if (!room(x, y, m) || !home(x, y) || this.wadiD(x, y) < r + 8 || busy(x, y, r, t < 160 ? 95 : 72) || !flat(x, y, r)) continue;
          const g = this.wide(x, y, d1);
          if (!g || g.d < Math.max(d0, r + 6) || g.d > d1) continue;
          return put(kind, x, y, dirTo(x, y, g.seg), s.id || 0, kind === "fort" || kind === "obs" ? 0 : 1);
        }
        return null;
      };
      const onroad = (kind, s, r0, r1) => {
        for (let t = 0; t < 200; t++) {
          const v = R2.pick(this.V);
          if (v.adj.length !== 2 || v.fix) continue;
          if (s) {
            const d = boxd(s.r, v.x, v.y);
            if (d < r0 || d > r1) continue;
          } else if (this.secAt(v.x, v.y, 420)) continue;
          if (!room(v.x, v.y, 15) || !home(v.x, v.y) || this.wadiD(v.x, v.y) < 18 || busy(v.x, v.y, 14, 150) || !flat(v.x, v.y, 14)) continue;
          const [a, b] = v.adj;
          if (kind === "control" && a.cls !== "road") continue;
          const an = Math.atan2(b.v.y - a.v.y, b.v.x - a.v.x);
          if (Math.abs(Math.sin(Math.atan2(v.y - a.v.y, v.x - a.v.x) - an)) > 0.14) continue;
          return put(kind, v.x, v.y, an, s ? s.id : 0, kind === "control" ? 0 : 1);
        }
        return null;
      };
      const V0 = this.V;
      for (const s of this.secs) {
        const near = V0.filter((v) => boxd(s.r, v.x, v.y) < 330);
        this.V = near.length ? near : V0;
        if (s.t === "capital") {
          onroad("block", s, 60, 300);
          onroad("block", s, 60, 300);
          off("trench", s, 40, 190);
          off("nest", s, 30, 150);
          off("redoubt", s, 60, 260);
        } else if (s.t === "base") {
          off("redoubt", s, 50, 240);
          off("dugin", s, 30, 170);
          off("trench", s, 40, 200);
          off("pit", s, 50, 220);
        } else if (s.t === "fabrica") {
          off("nest", s, 24, 130);
          off(R2.chance(0.5) ? "trench" : "fort", s, 30, 180);
        } else if (s.t === "pueblo") {
          if (R2.chance(0.7)) onroad("block", s, 40, 260);
          if (R2.chance(0.6)) off("nest", s, 24, 140);
        } else off("nest", s, 40, 190);
      }
      this.V = V0;
      for (let k = 0; k < 16; k++) onroad("control", null);
      for (let k = 0; k < 14; k++) off("fort", { x: R2.range(600, S3 - 400), y: R2.range(400, S3 - 400) }, 0, 500);
      for (let k = 0; k < 14; k++) off("obs", { x: R2.range(600, S3 - 400), y: R2.range(400, S3 - 400) }, 0, 500);
      this.done = true;
    }
    // la vía más cercana a menos de r metros, aunque esté en otro trozo
    wide(x, y, r) {
      let b = null;
      const C = this.C;
      for (let Y = Math.max(0, Math.floor((y - r) / CH_M)); Y <= Math.min(C - 1, (y + r) / CH_M); Y++) for (let X = Math.max(0, Math.floor((x - r) / CH_M)); X <= Math.min(C - 1, (x + r) / CH_M); X++) for (const s of this.near[Y * C + X]) {
        const d = segd([s.ax, s.ay, s.bx, s.by], x, y) - s.hw;
        if (!b || d < b.d) b = { d, seg: s };
      }
      return b;
    }
    placeWar() {
    }
    placeForts() {
    }
  };

  // js/render/mold.js
  var SAT = 0.78;
  var LUM = 0.86;
  var NONE = -1e3;
  var sq = Math.sqrt;
  var lerp = (a, b, t) => a + (b - a) * t;
  var cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var rgb = (h) => typeof h === "number" ? [h >> 16 & 255, h >> 8 & 255, h & 255] : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  var TILE = 96;
  var TP = 2;
  var TN = TILE * TP;
  function noise(r, fx, fy) {
    const G2 = new Float32Array(fx * fy);
    for (let i = 0; i < G2.length; i++) G2[i] = r.next();
    const s = (t) => t * t * (3 - 2 * t);
    return (u, v) => {
      u = u / TILE * fx;
      v = v / TILE * fy;
      const a = Math.floor(u), b = Math.floor(v), p = s(u - a), q = s(v - b), x0 = (a % fx + fx) % fx, x1 = (x0 + 1) % fx, y0 = (b % fy + fy) % fy * fx, y1 = ((b + 1) % fy + fy) % fy * fx;
      return lerp(lerp(G2[y0 + x0], G2[y0 + x1], p), lerp(G2[y1 + x0], G2[y1 + x1], p), q);
    };
  }
  var mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  function weave(seed, f) {
    const o = new Uint8ClampedArray(TN * TN * 3), r = new RNG(seed), F = f(r), W = noise(r, 60, 60);
    for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) {
      const u = i / TP, v = j / TP, c = F(u, v), w = 0.965 + W(u, v) * 0.07, k = (j * TN + i) * 3;
      o[k] = c[0] * w;
      o[k + 1] = c[1] * w;
      o[k + 2] = c[2] * w;
    }
    return o;
  }
  var blobs = (r, fx, fy, rag, rf) => {
    const A = noise(r, fx, fy), B = noise(r, fx * 2, fy * 2), C = noise(r, rf, rf), X = noise(r, 9, 9), Y = noise(r, 9, 9);
    return (u, v, w = 5) => {
      const p = u + (X(u, v) - 0.5) * w, q = v + (Y(u, v) - 0.5) * w;
      return A(p, q) * 0.62 + B(p, q) * 0.38 + (C(u, v) - 0.5) * rag;
    };
  };
  var CLOTH = {
    // OCP de 2010 (Operation Enduring Freedom Camouflage Pattern). Tonos de los patrones oficiales de la DLA: crema 524, tostado 525, verde pálido 526, oliva 527,
    // verde oscuro 528, marrón 529 y marrón oscuro 530. Fondo que pasa de marrón a tostado, encima un degradado de verdes, y arriba motas pequeñas y nítidas
    ocp: () => weave(2010, (r) => {
      const cream = rgb("#b9a98c"), tan = rgb("#a08a6f"), pale = rgb("#8d8364"), oliv = rgb("#7f7a56"), dgr = rgb("#565d42"), brn = rgb("#6d5844"), bark = rgb("#463732"), bg = blobs(r, 4, 7, 0.1, 30), gr = blobs(r, 5, 9, 0.16, 34), g2 = blobs(r, 6, 11, 0.2, 40), s1 = blobs(r, 9, 22, 0.2, 48), s2 = blobs(r, 10, 24, 0.2, 48), s3 = blobs(r, 8, 20, 0.18, 44), sm = (a, b, x) => {
        x = cl((x - a) / (b - a));
        return x * x * (3 - 2 * x);
      };
      return (u, v) => {
        let c = mixc(brn, tan, sm(0.34, 0.58, bg(u, v)));
        const g = gr(u, v), q = g2(u, v);
        if (g > 0.47) c = mixc(pale, oliv, sm(0.47, 0.58, g));
        if (g > 0.585 || q > 0.65) c = mixc(oliv, dgr, sm(0.575, 0.66, Math.max(g, q - 0.05)));
        if (s3(u, v, 3) > 0.71) c = brn;
        if (s1(u, v, 3) > 0.712) c = bark;
        if (s2(u, v, 3) > 0.725) c = cream;
        return c;
      };
    }),
    m81: () => weave(1981, (r) => {
      const S3 = rgb("#a2946f"), G2 = rgb("#4b5a3c"), B = rgb("#5f4935"), K = rgb("#26261f"), a = blobs(r, 4, 8, 0.12, 24), b = blobs(r, 4, 8, 0.12, 24), c = blobs(r, 6, 13, 0.16, 28);
      return (u, v) => c(u, v, 9) > 0.66 ? K : a(u, v, 7) > 0.53 ? G2 : b(u, v, 7) > 0.47 ? B : S3;
    }),
    klmk: () => weave(1969, (r) => {
      const G2 = rgb("#66734f"), L = rgb("#a7aa8c"), a = blobs(r, 15, 13, 0.3, 48);
      return (u, v) => a(Math.floor(u * 1.625) / 1.625, Math.floor(v * 1.625) / 1.625, 6) > 0.6 ? L : G2;
    }),
    flora: () => weave(1998, (r) => {
      const G2 = rgb("#767a57"), D = rgb("#39422f"), B = rgb("#5c4a37"), a = blobs(r, 4, 16, 0.2, 40), b = blobs(r, 4, 15, 0.2, 40);
      return (u, v) => a(u, v, 6) > 0.575 ? D : b(u, v, 6) > 0.6 ? B : G2;
    }),
    dcu: () => weave(1992, (r) => {
      const S3 = rgb("#cbb795"), P2 = rgb("#a5a084"), B = rgb("#8a6447"), a = blobs(r, 4, 7, 0.08, 20), b = blobs(r, 8, 20, 0.12, 30);
      return (u, v) => b(u, v, 8) > 0.7 ? B : a(u, v, 7) > 0.53 ? P2 : S3;
    }),
    ddpm: () => weave(1990, (r) => {
      const S3 = rgb("#cfc09a"), B = rgb("#84603f"), a = blobs(r, 5, 13, 0.26, 44);
      return (u, v) => a(u + v * 0.35, v, 10) > 0.555 ? B : S3;
    }),
    ttsko: () => weave(1984, (r) => {
      const G2 = rgb("#6c7350"), O = rgb("#a08a5e"), D = rgb("#3d3f30"), a = blobs(r, 9, 9, 0.2, 30), b = blobs(r, 9, 9, 0.2, 30);
      return (u, v) => a(u, v) > 0.6 ? D : b(u, v) > 0.56 ? O : G2;
    }),
    // pañuelos: el dibujo de red de pescador, a esta escala, es una trama de cuadros con su cenefa
    red: () => scarf("#d6cfc2", "#8c2f2a"),
    black: () => scarf("#d2ccc0", "#2c2b2b"),
    tan: () => scarf("#b7a37e", "#6f5c40"),
    green: () => scarf("#7d8261", "#3b4030")
  };
  function scarf(a, b) {
    return weave(7, (r) => {
      const A = rgb(a), B = rgb(b), n = noise(r, 24, 24);
      return (u, v) => {
        const p = (u + v) * 0.5625, q = (u - v) * 0.5625, d = Math.abs((p % 1 + 1) % 1 - 0.5) < 0.17 || Math.abs((q % 1 + 1) % 1 - 0.5) < 0.17, s = (v % 24 + 24) % 24 < 2.4 ? 0.8 : 0;
        return mixc(A, B, Math.max(d ? 0.62 : 0.06, s) * (0.8 + n(u, v) * 0.35));
      };
    });
  }
  var cloths = /* @__PURE__ */ new Map();
  function cloth(n) {
    let c = cloths.get(n);
    if (!c) {
      c = CLOTH[n] ? CLOTH[n]() : weave(3, (r) => {
        const a = rgb(n), N2 = noise(r, 11, 11), Q = noise(r, 34, 34);
        return (u, v) => {
          const k = 0.9 + N2(u, v) * 0.13 + Q(u, v) * 0.07;
          return [a[0] * k, a[1] * k, a[2] * k];
        };
      });
      cloths.set(n, c);
    }
    return c;
  }
  var hx = (c) => typeof c === "number" ? "#" + c.toString(16).padStart(6, "0") : c;
  function smooth(L, n, end = 0) {
    const N2 = L.length, o = [], g = (i) => end === 2 ? L[(i + N2) % N2] : L[Math.max(0, Math.min(N2 - 1, i))], a = end === 1 ? 1 : 0, b = end === 2 ? N2 : end === 1 ? N2 - 2 : N2 - 1;
    for (let i = a; i < b; i++) {
      const p = g(i - 1), q = g(i), r = g(i + 1), s = g(i + 2);
      for (let j = 0; j < n; j++) {
        const t = j / n, t2 = t * t, t3 = t2 * t;
        o.push([0, 1].map((k) => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t2 + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t3)));
      }
    }
    if (end !== 2) o.push(g(b));
    return o;
  }
  var Mold = class {
    // caja en cm y puntos por cm a los que se calcula (sale a la mitad, suavizada)
    constructor(x0, y0, x1, y1, seed = 1, S3 = 4) {
      this.x0 = x0;
      this.y0 = y0;
      this.S = S3;
      this.w = Math.ceil((x1 - x0) * S3 / 2) * 2;
      this.h = Math.ceil((y1 - y0) * S3 / 2) * 2;
      const n = this.w * this.h;
      this.H = new Float32Array(n).fill(NONE);
      this.M = new Uint8Array(n);
      this.T = new Uint8Array(n);
      this.A = new Float32Array(n).fill(1);
      this.mats = [null];
      this.uv = [[0, 0, 1, 0]];
      this.r = new RNG(seed);
      this.t = 0;
      this.keep = 0;
    }
    // material: color liso (#rrggbb) o el nombre de una tela. gl: brillo · f: cuánto se arruga
    mat(c, gl = 0, f = 0) {
      this.mats.push({ px: cloth(c), gl, f });
      return this.mats.length - 1;
    }
    // cada prenda se corta de otro trozo de tela: el estampado no sigue de una a otra
    cut(rot = 0) {
      this.uv.push([this.r.range(0, TILE), this.r.range(0, TILE), Math.cos(rot), Math.sin(rot)]);
      this.t = this.uv.length - 1;
      return this;
    }
    _box(x0, y0, x1, y1, f) {
      const S3 = this.S, i0 = Math.max(0, Math.floor((x0 - this.x0) * S3)), i1 = Math.min(this.w - 1, Math.ceil((x1 - this.x0) * S3)), j0 = Math.max(0, Math.floor((y0 - this.y0) * S3)), j1 = Math.min(this.h - 1, Math.ceil((y1 - this.y0) * S3));
      for (let j = j0; j <= j1; j++) {
        const y = this.y0 + (j + 0.5) / S3, o = j * this.w;
        for (let i = i0; i <= i1; i++) f(this.x0 + (i + 0.5) / S3, y, o + i);
      }
      return this;
    }
    _set(i, z, m, k) {
      const a = this.H[i], P2 = this.P;
      if (P2 && P2[i * 4 + 3] && (k > 0 ? z > a && this.M[i] !== m : z > a)) P2[i * 4] = P2[i * 4 + 1] = P2[i * 4 + 2] = P2[i * 4 + 3] = 0;
      if (a <= NONE) {
        this.H[i] = z;
        this.M[i] = m;
        this.T[i] = this.t;
        return;
      }
      if (k > 0) {
        const d = cl(0.5 + 0.5 * (z - a) / k);
        if (d > 0) {
          this.H[i] = lerp(a, z, d) + k * d * (1 - d);
          if (d > 0.5) {
            if (this.M[i] !== m) this.A[i] = 1;
            this.M[i] = m;
            this.T[i] = this.t;
          }
        }
      } else if (z > a) {
        this.H[i] = z;
        this.M[i] = m;
        this.T[i] = this.t;
        this.A[i] = 1;
      }
    }
    // bulto: elipsoide de centro (x, y, z) y semiejes (a, b, c)
    ball(m, x, y, z, a, b, c, rot = 0, k = 0) {
      const q = Math.max(a, b), co = Math.cos(rot), si = Math.sin(rot);
      return this._box(x - q, y - q, x + q, y + q, (X, Y, i) => {
        const p = X - x, s = Y - y, u = (p * co + s * si) / a, v = (-p * si + s * co) / b, d = 1 - u * u - v * v;
        if (d > 0) this._set(i, z + c * sq(d), m, k);
      });
    }
    // cápsula entre dos puntos con radio que cambia; fl: cuánto se aplasta en alto
    cap(m, x0, y0, z0, r0, x1, y1, z1, r1, k = 0, fl = 1) {
      const q = Math.max(r0, r1), dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1e-6;
      return this._box(Math.min(x0, x1) - q, Math.min(y0, y1) - q, Math.max(x0, x1) + q, Math.max(y0, y1) + q, (X, Y, i) => {
        const t = cl(((X - x0) * dx + (Y - y0) * dy) / L), r = lerp(r0, r1, t), a = X - x0 - dx * t, b = Y - y0 - dy * t, d = r * r - a * a - b * b;
        if (d > 0) this._set(i, lerp(z0, z1, t) + sq(d) * fl, m, k);
      });
    }
    // placa de w × d con canto redondeado; bv: cuánto cae el canto · cx, cy: comba a lo largo y a lo ancho
    pad(m, x, y, z, w, d, o = {}) {
      const { rot = 0, bv = 1, cx = 0, cy = 0, rd = 1.2, k = 0, pw = 1 } = o, a = w / 2, b = d / 2, co = Math.cos(rot), si = Math.sin(rot), q = Math.hypot(a, b);
      return this._box(x - q, y - q, x + q, y + q, (X, Y, i) => {
        const p = X - x, s = Y - y, u = p * co + s * si, v = -p * si + s * co, ex = Math.abs(u) - a + rd, ey = Math.abs(v) - b + rd, e = rd - (ex > 0 && ey > 0 ? sq(ex * ex + ey * ey) : Math.max(ex, ey));
        if (e <= 0) return;
        const t = 1 - Math.min(1, e / Math.max(0.05, bv * 1.3));
        this._set(i, z - bv * pw * (1 - sq(1 - t * t)) - cx * (u / a) * (u / a) - cy * (v / b) * (v / b), m, k);
      });
    }
    // recorre una línea quebrada: distancia a ella y largo recorrido
    _line(P2, w, f) {
      let L = 0;
      for (let s = 0; s + 1 < P2.length; s++) {
        const [x0, y0] = P2[s], [x1, y1] = P2[s + 1], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1e-6, L02 = L;
        this._box(Math.min(x0, x1) - w, Math.min(y0, y1) - w, Math.max(x0, x1) + w, Math.max(y0, y1) + w, (X, Y, i) => {
          const t = cl(((X - x0) * dx + (Y - y0) * dy) / (l * l)), d = Math.hypot(X - x0 - dx * t, Y - y0 - dy * t);
          if (d < w) f(i, d, L02 + t * l);
        });
        L += l;
      }
      return this;
    }
    // cinta o cable que se apoya en lo que haya debajo; al aire no queda nada
    band(m, P2, w, t = 0.35, gap = 0) {
      const h = w / 2, B = this.H.slice();
      return this._line(P2, h, (i, d) => {
        if (B[i] <= NONE + 1) return;
        const e = cl((h - d) / 0.35), z = B[i] + t * e + gap;
        if (z >= this.H[i]) {
          this._set(i, z + 1e-4, m, 0);
          this.A[i] = 1;
        }
      });
    }
    // cable o tubo suelto, a su propia altura
    tube(m, P2, r) {
      for (let s = 0; s + 1 < P2.length; s++) this.cap(m, P2[s][0], P2[s][1], P2[s][2], r, P2[s + 1][0], P2[s + 1][1], P2[s + 1][2], r);
      return this;
    }
    // costura, ranura o mancha: cambia la altura y el tono de lo que haya
    line(P2, w, dz = -0.25, dark2 = 0.72) {
      const B = this.H;
      return this._line(P2, w, (i, d) => {
        if (B[i] <= NONE + 1) return;
        const e = 1 - d / w;
        this.A[i] = Math.min(this.A[i], lerp(1, dark2, e));
        if (dz) B[i] += dz * e * 0.5;
      });
    }
    tone(x, y, a, b, k, rot = 0) {
      const q = Math.max(a, b), co = Math.cos(rot), si = Math.sin(rot);
      return this._box(x - q, y - q, x + q, y + q, (X, Y, i) => {
        const p = X - x, s = Y - y, u = (p * co + s * si) / a, v = (-p * si + s * co) / b, d = 1 - u * u - v * v;
        if (d > 0) this.A[i] *= lerp(1, k, Math.min(1, d * 1.6));
      });
    }
    // cinchas MOLLE: filas de cinta cosida cada 3,8 cm
    molle(m, x, y, w, d, rot = 0, gap = 3.6) {
      const co = Math.cos(rot), si = Math.sin(rot), P2 = (u, v) => [x + u * co - v * si, y + u * si + v * co];
      for (let u = -w / 2 + gap * 0.4; u < w / 2; u += gap) {
        this.band(m, [P2(u, -d / 2), P2(u, d / 2)], 2.1, 0.22);
        for (let v = -d / 2 + 1.9; v < d / 2; v += 3.8) this.line([P2(u - 0.95, v), P2(u + 0.95, v)], 0.32, -0.3, 0.7);
      }
      return this;
    }
    // pliegues de la tela: crestas que siguen una dirección, más juntas donde la prenda se dobla. a: alto en cm · dir: hacia dónde corren
    folds(ms, a, dir = 0, len = 9, wid = 2.6, at = null) {
      const co = Math.cos(dir), si = Math.sin(dir), r = this.r, fx = Math.max(2, Math.round(TILE / len)), fy = Math.max(4, Math.round(TILE / wid)), N2 = noise(r, fx, fy), Q = noise(r, 8, 8), ox = r.range(0, 90), oy = r.range(0, 90), S3 = this.S, set = new Set([].concat(ms));
      for (let j = 0, i = 0; j < this.h; j++) for (let k = 0; k < this.w; k++, i++) {
        if (this.H[i] <= NONE || !set.has(this.M[i])) continue;
        const x = this.x0 + k / S3, y = this.y0 + j / S3, g = at ? at(x, y) : 1;
        if (g <= 0.01) continue;
        const u = x * co + y * si + ox, v = -x * si + y * co + oy + (Q(x + ox, y + oy) - 0.5) * 7, n = N2(u, v);
        this.H[i] += a * g * (1 - Math.abs(n * 2 - 1) * 1.6);
      }
      return this;
    }
    // ---- volúmenes de contorno libre y pintura, para las caras
    // cuerpo simétrico: O es medio contorno [x, medio ancho] de un extremo a otro. c: cuánto abulta · clip(x, y): qué trozo se queda
    shell(m, O, z, c, clip = null, k = 0) {
      {
        const l = O.length - 1, u = (p, q) => [p[0] + (q[0] - p[0]) * 0.13, q[1] * 0.5];
        O = [O[0], u(O[0], O[1]), ...O.slice(1, l), u(O[l], O[l - 1]), O[l]];
      }
      const Q = smooth([[O[0][0], -O[1][1]], ...O, [O[O.length - 1][0], -O[O.length - 2][1]]], 14, 1), x0 = O[0][0], x1 = O[O.length - 1][0], N2 = 256, W = new Float32Array(N2 + 1);
      let mx = 0;
      for (let s = 0; s + 1 < Q.length; s++) {
        const [a, p] = Q[s], [b, q] = Q[s + 1], n = Math.max(1, Math.ceil(Math.abs(b - a) / (x1 - x0) * N2 * 2));
        for (let i = 0; i <= n; i++) {
          const t = i / n, j = Math.round((lerp(a, b, t) - x0) / (x1 - x0) * N2);
          if (j >= 0 && j <= N2) W[j] = Math.max(W[j], lerp(p, q, t));
        }
      }
      for (const v of W) mx = Math.max(mx, v);
      return this._box(x0, -mx, x1, mx, (X, Y, i) => {
        const j = (X - x0) / (x1 - x0) * N2, a = Math.floor(j), w = lerp(W[Math.max(0, a)], W[Math.min(N2, a + 1)], j - a), d = w * w - Y * Y;
        if (d > 0 && (!clip || clip(X, Y))) this._set(i, z + sq(d) * c / mx, m, k);
      });
    }
    _over(i, c, a) {
      const P2 = this.P || (this.P = new Float32Array(this.w * this.h * 4)), e = i * 4, q = 1 - a;
      P2[e] = P2[e] * q + c[0] * a;
      P2[e + 1] = P2[e + 1] * q + c[1] * a;
      P2[e + 2] = P2[e + 2] * q + c[2] * a;
      P2[e + 3] = P2[e + 3] * q + a;
    }
    _on(on, i) {
      return this.H[i] > NONE && (!on || (on.length ? on.includes(this.M[i]) : on === this.M[i]));
    }
    // pincelada que sigue los puntos L y se afila en las puntas. w: grueso · soft: borde difuminado · tip: [afilado al empezar, al acabar], de 0 a 1
    ink(on, L, w, c, a = 1, soft = 0.12, tip = [1, 1]) {
      const Q = smooth(L, 6), n = Q.length - 1, C = this.C || (this.C = new Float32Array(this.w * this.h)), hit2 = [], R2 = w / 2, m = R2 + soft;
      for (let s = 0; s < n; s++) {
        const [x0, y0] = Q[s], [x1, y1] = Q[s + 1], dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1e-6;
        this._box(Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m, (X, Y, i) => {
          const t = cl(((X - x0) * dx + (Y - y0) * dy) / l), g = (s + t) / n, r = R2 * (1 - tip[0] * Math.pow(cl(1 - g * 2), 2)) * (1 - tip[1] * Math.pow(cl(g * 2 - 1), 2)), d = Math.hypot(X - x0 - dx * t, Y - y0 - dy * t), e = cl((r + soft * 0.5 - d) / soft);
          if (e > C[i]) {
            if (!C[i]) hit2.push(i);
            C[i] = e;
          }
        });
      }
      for (const i of hit2) {
        if (this._on(on, i)) this._over(i, c, a * C[i] * C[i] * (3 - 2 * C[i]));
        C[i] = 0;
      }
      return this;
    }
    // mancha redonda que se pierde hacia el borde
    wash(on, x, y, a, b, c, al, rot = 0) {
      const q = Math.max(a, b), co = Math.cos(rot), si = Math.sin(rot);
      return this._box(x - q, y - q, x + q, y + q, (X, Y, i) => {
        const p = X - x, s = Y - y, u = (p * co + s * si) / a, v = (-p * si + s * co) / b, d = 1 - u * u - v * v;
        if (d > 0 && this._on(on, i)) this._over(i, c, al * d * d * (3 - 2 * d));
      });
    }
    // plano de color de contorno cerrado, con el borde más o menos difuminado
    fill(on, L, c, al, soft = 0.3) {
      const Q = smooth(L, 3, 2), n = Q.length, E = new Float64Array(n * 5), s2 = soft * soft;
      for (let s = 0, p = n - 1; s < n; p = s++) {
        const dx = Q[s][0] - Q[p][0], dy = Q[s][1] - Q[p][1];
        E.set([Q[p][0], Q[p][1], dx, dy, 1 / (dx * dx + dy * dy || 1e-6)], s * 5);
      }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [x, y] of Q) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      return this._box(x0 - soft, y0 - soft, x1 + soft, y1 + soft, (X, Y, i) => {
        if (!this._on(on, i)) return;
        let D = s2, ins = false;
        for (let s = 0; s < E.length; s += 5) {
          const px = X - E[s], py = Y - E[s + 1], dx = E[s + 2], dy = E[s + 3];
          let t = (px * dx + py * dy) * E[s + 4];
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const a = px - dx * t, b = py - dy * t, d = a * a + b * b;
          if (d < D) D = d;
          if (py < 0 !== dy > py && px < dx * py / dy) ins = !ins;
        }
        D = sq(D);
        const e = cl(0.5 + (ins ? D : -D) / (soft * 2));
        if (e > 0) this._over(i, c, al * e * e * (3 - 2 * e));
      });
    }
    // luz, reducción a la mitad y halo de sombra. back: a qué altura está lo de fuera (para que el borde no salga negro)
    bake(o = {}) {
      const { H, M, T: T4, A, w, h, S: S3 } = this, n = w * h, { halo = 0.27, hr = 1.3, dirt = 0, under: under2 = null, gain: gain2 = 1 } = o;
      let lo = 1e9;
      for (let i = 0; i < n; i++) if (H[i] > NONE && H[i] < lo) lo = H[i];
      const F = new Float32Array(n), base = o.floor ?? lo;
      for (let i = 0; i < n; i++) F[i] = H[i] > NONE ? Math.max(H[i], base) : base;
      if (under2) this._occ(F, under2);
      const B1 = blur(F, w, h, Math.round(0.9 * S3)), B2 = blur(F, w, h, Math.round(2.6 * S3)), B3 = blur(F, w, h, Math.round(6 * S3)), out = new Float32Array(n * 4), N2 = dirt ? noise(this.r, 14, 14) : null;
      for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i++) {
        const z = H[i];
        if (z <= NONE) continue;
        const L = k > 0 && H[i - 1] > NONE ? H[i - 1] : z - 0.5, R2 = k < w - 1 && H[i + 1] > NONE ? H[i + 1] : z - 0.5, U = j > 0 && H[i - w] > NONE ? H[i - w] : z - 0.5, D = j < h - 1 && H[i + w] > NONE ? H[i + w] : z - 0.5, gx = (R2 - L) * S3 * 0.5, gy = (D - U) * S3 * 0.5, nz = 1 / sq(1 + gx * gx * 0.55 + gy * gy * 0.55);
        const c1 = (B1[i] - z) / 0.9, c2 = (B2[i] - z) / 2.6, c3 = (B3[i] - z) / 6, occ = 1 / (1 + Math.max(0, c1) * 0.55 + Math.max(0, c2) * 0.7 + Math.max(0, c3) * 0.75), edge = 1 + Math.min(0.2, Math.max(0, -c1) * 0.13) + Math.min(0.08, Math.max(0, -c2) * 0.05), mt = this.mats[M[i]], q = this.uv[T4[i]], x = this.x0 + k / S3, y = this.y0 + j / S3, u = x * q[2] + y * q[3] + q[0], v = -x * q[3] + y * q[2] + q[1], a = (Math.floor(u * TP) % TN + TN) % TN, b = (Math.floor(v * TP) % TN + TN) % TN, p = (b * TN + a) * 3;
        let c0 = mt.px[p], cg = mt.px[p + 1], cb = mt.px[p + 2];
        if (S3 > 4) {
          const U2 = u * TP - 0.5, V2 = v * TP - 0.5, a0 = Math.floor(U2), b0 = Math.floor(V2), fu = U2 - a0, fv = V2 - b0, wr = (n2) => (n2 % TN + TN) % TN, p0 = (wr(b0) * TN + wr(a0)) * 3, p1 = (wr(b0) * TN + wr(a0 + 1)) * 3, p2 = (wr(b0 + 1) * TN + wr(a0)) * 3, p3 = (wr(b0 + 1) * TN + wr(a0 + 1)) * 3, x9 = mt.px, g9 = (o2) => lerp(lerp(x9[p0 + o2], x9[p1 + o2], fu), lerp(x9[p2 + o2], x9[p3 + o2], fu), fv);
          c0 = g9(0);
          cg = g9(1);
          cb = g9(2);
        }
        let l = (0.36 + 0.7 * nz) * occ * edge * A[i] * gain2;
        if (N2) l *= 1 - dirt * Math.max(0, N2(x, y) - 0.45);
        const g = mt.gl * (Math.pow(nz, 14) * 70 * occ), e = i * 4, y0 = (c0 * 0.3 + cg * 0.55 + cb * 0.15) * (1 - SAT);
        out[e] = (c0 * SAT + y0) * l * LUM + g;
        out[e + 1] = (cg * SAT + y0) * l * LUM + g;
        out[e + 2] = (cb * SAT + y0) * l * LUM + g;
        out[e + 3] = 1;
        if (this.P && this.P[e + 3] > 0) {
          const r = this.P, a2 = r[e + 3], f = 1 - a2, s = (0.55 + 0.45 * occ) * (0.6 + 0.4 * nz) * LUM * 1.06, Y0 = (r[e] * 0.3 + r[e + 1] * 0.55 + r[e + 2] * 0.15) * (1 - SAT);
          for (let m = 0; m < 3; m++) out[e + m] = out[e + m] * f + (r[e + m] * SAT + Y0) * s;
        }
      }
      const W = w >> 1, Hh = h >> 1, P2 = new Uint8ClampedArray(W * Hh * 4), al = new Float32Array(W * Hh);
      for (let j = 0; j < Hh; j++) for (let k = 0; k < W; k++) {
        const a = (j * 2 * w + k * 2) * 4, b = a + 4, c = a + w * 4, d = c + 4;
        al[j * W + k] = (out[a + 3] + out[b + 3] + out[c + 3] + out[d + 3]) / 4;
      }
      const G2 = halo ? blur(al, W, Hh, Math.max(1, Math.round(hr * S3 / 2))) : al;
      for (let j = 0; j < Hh; j++) for (let k = 0; k < W; k++) {
        const a = (j * 2 * w + k * 2) * 4, b = a + 4, c = a + w * 4, d = c + 4, i = j * W + k, e = i * 4, q = al[i], s = Math.min(1, G2[i] * 1.5) * halo * (1 - q), t = q + s;
        if (t <= 0) continue;
        for (let m = 0; m < 3; m++) P2[e + m] = q > 0 ? (out[a + m] + out[b + m] + out[c + m] + out[d + m]) / 4 / t : 0;
        P2[e + 3] = t * 255;
      }
      return { w: W, h: Hh, p: P2, px: S3 / 2, ox: -this.x0 * S3 / 2, oy: -this.y0 * S3 / 2 };
    }
    // algo que va encima y no se dibuja aquí (la cabeza sobre los hombros), pero da sombra
    _occ(F, L) {
      for (const [x, y, z, a, b] of L) this._box(x - a, y - b, x + a, y + b, (X, Y, i) => {
        const u = (X - x) / a, v = (Y - y) / b;
        if (u * u + v * v < 1 && z > F[i]) F[i] = z;
      });
    }
  };
  function blur(A, w, h, r) {
    const B = new Float32Array(w * h), C = new Float32Array(w * h), n = r * 2 + 1;
    for (let j = 0; j < h; j++) {
      let a = 0;
      const o = j * w;
      for (let i = -r; i <= r; i++) a += A[o + Math.min(w - 1, Math.max(0, i))];
      for (let i = 0; i < w; i++) {
        B[o + i] = a / n;
        a += A[o + Math.min(w - 1, i + r + 1)] - A[o + Math.max(0, i - r)];
      }
    }
    for (let i = 0; i < w; i++) {
      let a = 0;
      for (let j = -r; j <= r; j++) a += B[Math.min(h - 1, Math.max(0, j)) * w + i];
      for (let j = 0; j < h; j++) {
        C[j * w + i] = a / n;
        a += B[Math.min(h - 1, j + r + 1) * w + i] - B[Math.max(0, j - r) * w + i];
      }
    }
    return C;
  }

  // js/render/faces.js
  var BROW = 3.1;
  var EYE = 1.1;
  var NOSE = -2.9;
  var LIP = -5.1;
  var CHIN = -9.7;
  var S2 = [-1, 1];
  var cl2 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var ss2 = (a, b, v) => {
    v = cl2((v - a) / (b - a));
    return v * v * (3 - 2 * v);
  };
  var mix2 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  var tones = (c) => {
    const s = rgb(hx(c)).map((v, i) => v * [0.86, 0.83, 0.81][i]);
    return { s, dk: (f) => [s[0] * f, s[1] * f * 0.9, s[2] * f * 0.88], lt: (f) => [Math.min(255, s[0] * f + 8), Math.min(255, s[1] * f + 8), Math.min(255, s[2] * f + 4)], lip: [s[0] * 0.86, s[1] * 0.62, s[2] * 0.6], red: [Math.min(255, s[0] * 1.02), s[1] * 0.7, s[2] * 0.64] };
  };
  function faceUp(k, t, seed, us) {
    const r = new RNG(seed * 19 + 7), m = new Mold(-19, -17, 21, 17, seed + 40, 6), T4 = tones(k.skin), fem = !!(k.woman || t === "hijab"), hc = hx(us ? k.hairc || 4863526 : k.hair ?? 1709329), H = rgb(hc), s = m.mat("#" + T4.s.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""), 0.02), hair = m.mat(hc, 0.03);
    const wrap = /^shemagh/.test(t), beard = us || fem ? 0 : k.beard || 0, jaw = fem ? -0.5 : r.range(-0.25, 0.45), F = { r, m, T: T4, H, s, hair, hc, k, us, fem, beard, jaw, seed };
    if (us && t === "helmet") helmetBack(F);
    else if (t === "helmet") {
      m.shell(m.mat("#2a261e"), [[-0.5, 0], [0.5, 9.5], [6, 10.6], [12, 6], [14, 0]], 2, 2);
    } else if (wrap || t === "hijab") clothBack(F);
    if (t !== "hijab" && k.hat !== "balaclava" && (!wrap || k.hat === "turban")) for (const e of S2) {
      m.ball(s, 0.2, e * 7.6, 6, 2, 1.25, 1.6, e * 0.16);
      m.ink(s, [[1.4, e * 8.2], [0.4, e * 8.45], [-1, e * 7.9]], 0.4, T4.dk(0.58), 0.5, 0.35);
    }
    m.shell(s, [[CHIN, 0], [CHIN + 0.35, 2 + jaw * 0.6], [-8.2, 3.7 + jaw], [-5.8, 5.4 + jaw], [-2.4, 6.55 + jaw * 0.4], [1.6, 7.15], [5, 7.2], [8.6, 6.5], [11.2, 4.4], [12.4, 0]], 7, 5.2);
    features(F);
    if (beard > 0.41) whiskers(F);
    if (us && t === "helmet") {
      if (k.mask) balaclava(F);
      helmetACH(F);
    } else if (t === "melena") {
      hairdo(F);
      melena(F);
    } else if (t === "helmet") helmetSSH(F);
    else if (t === "bare") hairdo(F);
    else if (t === "hijab") hijab(F);
    else if (wrap) (k.hat === "turban" ? turban : shemagh)(F, t === "shemagh2");
    else if (t === "beanie") (k.hat === "balaclava" ? balaclava : beanie)(F);
    else if (t === "cap") cap(F);
    else if (t === "kufi") (k.hat === "pakol" ? pakol : kufi)(F);
    else hairdo(F);
    return m.bake({ dirt: 0.1 });
  }
  function features(F) {
    const { m, s, T: T4, H, r, k, fem, us, beard } = F, nw = fem ? 0.84 : r.range(0.94, 1.12), mw = fem ? 0.92 : r.range(0.94, 1.08), bw = fem ? 0.55 : r.range(0.85, 1.08), arch = r.range(-0.12, 0.2), bc = k.old ? mix2(H, T4.s, 0.3) : mix2(H, T4.s, 0.12), lash = mix2(T4.dk(0.16), k.old ? T4.dk(0.2) : H, 0.4);
    for (const e of S2) {
      m.fill(s, [[8, e * 5.6], [3.4, e * 5.9], [0.4, e * 6.2], [-1.8, e * 5.3], [-4.6, e * 4.3], [-7.4, e * 3.5], [-8.6, e * 5.4], [-2, e * 9], [8, e * 9]], T4.dk(0.55), e > 0 ? 0.55 : 0.42, 1.1);
      m.wash(s, -1, e * 4.5, 1.2, 1.9, T4.lt(1.14), 0.42, e * 0.35);
      m.wash(s, -2, e * 4.3, 1.9, 2.2, T4.red, fem ? 0.3 : 0.2);
    }
    m.wash(s, 5.6, 0, 2.6, 5, T4.lt(1.12), 0.38);
    m.wash(s, -8.1, 0, 1.3, 1.9, T4.lt(1.1), 0.34);
    for (const e of S2) {
      m.wash(s, 1.8, e * 3.1, 2, 2.8, T4.dk(0.5), 0.72);
      m.wash(s, 2, e * 1.5, 1.5, 1, T4.dk(0.42), 0.6);
      m.wash(s, 1.55, e * 3.1, 0.8, 1.5, T4.lt(0.98), 0.5);
    }
    m.fill(s, [[2.6, 0.5], [0.4, 0.62], [-1.5, 0.8], [-2.5, 1.55 * nw], [-1.4, 1.5 * nw], [0.6, 1.15], [2.4, 1.15]], T4.dk(0.5), 0.62, 0.4);
    m.fill(s, [[2.6, -0.6], [-1.5, -0.95], [-2.4, -1.5 * nw], [-1, -1.35], [2.2, -1.1]], T4.dk(0.6), 0.34, 0.4);
    m.ink(s, [[2.8, -0.12], [0.6, -0.14], [-1.2, -0.12]], 0.75, T4.lt(1.22), 0.55, 0.5);
    m.wash(s, -1.85, -0.12, 0.85, 0.85, T4.lt(1.24), 0.55);
    m.wash(s, -3.45, 0.1, 0.95, 2.1, T4.dk(0.42), 0.68);
    for (const e of S2) {
      m.ink(s, [[-1.7, e * 1.42 * nw], [-2.35, e * 1.72 * nw], [-2.95, e * 1.42 * nw]], 0.26, T4.dk(0.45), 0.55, 0.2);
      m.ink(s, [[NOSE - 0.02, e * 0.42], [NOSE + 0.12, e * 0.85 * nw], [NOSE - 0.02, e * 1.2 * nw]], 0.48, T4.dk(0.22), 0.85, 0.16);
    }
    for (const e of S2) {
      const L = [[EYE + 0.14, e * 1.72], [EYE - 0.34, e * 2.35], [EYE - 0.52, e * 3.05], [EYE - 0.36, e * 3.85], [EYE + 0.08, e * 4.5]];
      m.ink(s, L.map(([x, y]) => [x - 0.22, y]), 0.7, T4.dk(0.55), 0.26, 0.6);
      m.ink(s, L, fem ? 0.72 : 0.62, lash, 0.95, 0.18, [0.75, 0.45]);
      m.ink(s, [[EYE + 0.75, e * 1.95], [EYE + 1.02, e * 3], [EYE + 0.55, e * 4.35]], 0.26, T4.dk(0.38), 0.55, 0.22);
      if (fem) for (let i = 0; i < 4; i++) {
        const y = 3.2 + i * 0.42, x = EYE - 0.5 + i * 0.13;
        m.ink(s, [[x, e * y], [x - 0.5, e * (y + 0.22)]], 0.13, lash, 0.8, 0.1, [0, 1]);
      }
      if (k.old) {
        m.ink(s, [[-0.1, e * 1.9], [-0.5, e * 3], [-0.1, e * 4.2]], 0.2, T4.dk(0.5), 0.45, 0.24);
        for (const q of [0, 0.5]) m.ink(s, [[EYE + 0.1 - q, e * 4.9], [EYE + 0.2 - q * 2, e * 5.8]], 0.15, T4.dk(0.5), 0.45, 0.15);
      }
      const B = [[BROW - 0.08, e * 1.35], [BROW + 0.28 + arch, e * 2.6], [BROW + 0.36 + arch, e * 3.8], [BROW - 0.38, e * 5.15]];
      m.ink(s, B, bw, bc, 0.92, 0.24, [0.25, 0.8]);
      if (!fem) for (let i = 0; i < 5; i++) {
        const y = 1.4 + i * 0.6, x = BROW - 0.15 + i * 0.08;
        m.ink(s, [[x, e * y], [x + 0.62, e * (y + 0.42)]], 0.14, bc, 0.55, 0.12, [0.4, 1]);
      }
    }
    const M = (q) => [[LIP - 0.12, -2.2 * mw], [LIP + 0.02, -1.1 * mw], [LIP - 0.12, 0], [LIP + 0.02, 1.1 * mw], [LIP - 0.12, 2.2 * mw]].map(([x, y]) => [x + q, y]), ul = fem ? 0.75 : 0.5, ll = fem ? 1.12 : 0.86, la = fem ? 0.75 : 0.5;
    m.fill(s, [[LIP - 0.1, -2.1 * mw], [LIP + ul * 0.8, -0.9], [LIP + ul, -0.4], [LIP + ul * 0.78, 0], [LIP + ul, 0.4], [LIP + ul * 0.8, 0.9], [LIP - 0.1, 2.1 * mw], [LIP - 0.1, 0]], mix2(T4.lip, T4.dk(0.6), 0.3), la, 0.14);
    m.fill(s, [[LIP - 0.12, -1.95 * mw], [LIP - 0.1, 0], [LIP - 0.12, 1.95 * mw], [LIP - ll * 0.8, 1.05], [LIP - ll, 0], [LIP - ll * 0.8, -1.05]], T4.lip, la, 0.16);
    m.wash(s, LIP - ll * 0.55, -0.15, 0.32, 0.9, T4.lt(1.16), 0.45);
    m.ink(s, M(0), 0.46, T4.dk(0.24), 0.9, 0.18, [0.7, 0.7]);
    for (const e of S2) m.wash(s, LIP - 0.15, e * 2.3 * mw, 0.42, 0.42, T4.dk(0.45), 0.5);
    m.wash(s, LIP - ll - 0.5, 0, 0.7, 1.7, T4.dk(0.48), 0.62);
    for (const e of S2) m.ink(s, [[NOSE + 0.2, e * 2], [-4, e * 2.65], [-5, e * 2.95]], 0.45, T4.dk(0.6), k.old ? 0.6 : fem ? 0.12 : 0.3, 0.55);
    if (k.old) for (const x of [5, 6, 7]) m.ink(s, [[x - 0.2, -3.2], [x + 0.1, -1], [x - 0.05, 1.2], [x - 0.25, 3.3]], 0.2, T4.dk(0.55), 0.38, 0.26);
    if (!fem && beard <= 0.41) {
      const a = us ? r.pick([0.08, 0.16, 0.24]) : beard ? 0.42 : 0.14;
      m.fill(s, [[0.2, 7], [-2.6, 5.4], [-4.1, 3.4], [-4, 1.6], [-3.8, 0], [-4, -1.6], [-4.1, -3.4], [-2.6, -5.4], [0.2, -7], [-7, -6.5], [-11, 0], [-7, 6.5]], mix2(H, T4.dk(0.5), 0.3), a, 0.9);
    }
    if (us || !k.civ) for (let i = 0; i < 3; i++) m.wash(s, r.range(-6, 6), r.range(-5.5, 5.5), r.range(0.8, 2), r.range(0.8, 2.4), i ? [150, 128, 92] : [66, 52, 40], 0.2, r.range(0, 3));
  }
  function whiskers(F) {
    const { m, s, H, T: T4, r, beard, jaw, k } = F, b = m.mat(F.hc, 0.02, 0.6), L = CHIN - 0.4 - beard * 1.15, line = (y) => {
      y = Math.abs(y);
      return y < 2.9 ? -3.35 - ss2(2, 2.9, y) * 0.9 : -4.25 + ss2(2.9, 7, y) * 5.2;
    }, lip = (x, y) => ((x - LIP + 0.28) / 0.72) ** 2 + (y / 1.95) ** 2 < 1;
    m.cut();
    m.shell(b, [[L, 0], [L + 0.5, 2.2], [L + 2.6, 4.4], [-6, 5.9 + jaw], [-2.4, 6.9 + jaw * 0.4], [1.6, 7.35], [3, 6]], 7.4, 5.4, (x, y) => x < line(y) && !lip(x, y));
    const lt = mix2(H, [190, 170, 145], 0.34), dk = H.map((v) => v * 0.55), n = 170;
    for (let i = 0; i < n; i++) {
      const y = r.range(-6.9, 6.9), l0 = line(y), edge = i < n * 0.5, x = edge ? l0 + r.range(-0.2, 0.3) : r.range(L + 1, l0 - 0.4), l = edge ? r.range(0.6, 1.2) : r.range(1, 2.2);
      if (lip(x, y) || lip(x - l, y) || Math.abs(y) > 6.8 + jaw * 0.4 - Math.max(0, -3 - x) * 0.62) continue;
      m.ink(edge ? [s, b] : b, [[x, y], [x - l, y * (1 - l * 0.035) + r.range(-0.15, 0.15)]], 0.22, edge ? H : i % 2 ? lt : dk, edge ? 0.6 : 0.4, 0.14, [0.8, 1]);
    }
    m.ink([s, b], [[LIP - 0.1, -1.9], [LIP, 0], [LIP - 0.1, 1.9]], 0.24, T4.dk(0.2), 0.8, 0.16);
  }
  var rimA = (y) => {
    y = Math.abs(y);
    return BROW + 1.25 - ss2(5.5, 11.6, y) * 5.2 - y * y * 4e-3;
  };
  function helmetBack(F) {
    const { m } = F;
    m.shell(m.mat("#24231c"), [[-3.4, 0], [-2.6, 8.6], [1, 10.6], [6, 10.4], [11, 6], [12, 0]], 1, 2);
    const p = m.mat("#4d4f3c", 0, 0.3);
    for (const e of S2) m.pad(p, 2.6, e * 8.6, 6.4, 5, 3, { bv: 1, rd: 1.2 });
    if (!F.k.headset) return;
    const o = m.mat("#50523f", 0.14), b = m.mat("#23241f", 0.3);
    for (const e of S2) {
      m.pad(b, -1.2, e * 8.2, 7.4, 6.2, 2.4, { bv: 0.8, rd: 1.1 });
      m.pad(o, -1.2, e * 9.9, 8.6, 5.8, 3, { bv: 1.3, rd: 1.4, cx: 0.5 });
      m.line([[-3.4, e * 10], [1, e * 10]], 0.22, -0.2, 0.7);
    }
  }
  function helmetACH(F) {
    const { m, s, k, T: T4, r } = F, v = k.u ? 0 : (k.look || 0) % 4, c = m.mat(k.u ? hx(k.helm) : k.gear, k.u ? 0.1 : 0, k.u ? 0.1 : 0.6), w = m.mat(k.u ? "#2a2c2d" : "#6d6a52", 0.02), wd = m.mat(k.u ? "#1d1f20" : "#54523f", 0.02), blk = m.mat("#1d1e1b", 0.3), tan = m.mat("#8a7d5e", 0.12);
    m.ink(s, [[3.2, -7.4], [rimA(4) - 0.35, -4], [rimA(0) - 0.4, 0], [rimA(4) - 0.35, 4], [3.2, 7.4]], 1.5, T4.dk(0.36), 0.62, 0.9, [0, 0]);
    for (const e of S2) {
      m.band(wd, [[0.4, e * 8.4], [-3, e * 7.1], [-5.6, e * 5.6]], 1.05, 0.35);
      m.band(w, [[3.4, e * 7.1], [-0.6, e * 6.95], [-4, e * 6.05], [-7, e * 4.4], [-8.8, e * 2.6]], 1.15, 0.45);
      m.pad(blk, -4.9, e * 5.55, 12.2, 1.5, 1.7, { bv: 0.3, rd: 0.3, rot: e * 0.45 });
    }
    m.band(w, [[-8.5, -3.2], [-9.1, -1.6], [-9.25, 0], [-9.1, 1.6], [-8.5, 3.2]], 1.9, 0.7);
    m.line([[-8.7, -2.6], [-9.15, 0], [-8.7, 2.6]], 0.16, -0.15, 0.7);
    if (k.headset) {
      m.tube(blk, [[-2.6, -9.2, 11], [-5, -6.6, 13.2], [-5.7, -4.2, 14]], 0.24);
      m.pad(blk, -5.75, -3.7, 14.2, 0.95, 1.7, { bv: 0.4, rd: 0.45, rot: -0.2 });
    }
    m.cut(0.3);
    m.shell(c, [[-3, 0], [-2.2, 10.6], [0, 11.9], [4, 12.4], [8, 11.9], [12, 9.7], [15, 5.6], [16.3, 0]], 9, 9, (x, y) => x > rimA(y));
    m.folds(c, 0.22, 0.5, 10, 3.2);
    const R2 = (d, a = 11.7) => {
      const P2 = [];
      for (let i = -12; i <= 12; i++) {
        const y = i / 12 * a;
        P2.push([rimA(y) + d * (1 - 0.35 * (y / 12) ** 2), y]);
      }
      return P2;
    };
    m.line(R2(0.25), 0.4, -0.2, 0.62);
    m.line(R2(1.05), 0.16, -0.12, 0.72);
    m.ink(c, R2(0.62), 0.24, [205, 190, 152], 0.3, 0.3, [0.6, 0.6]);
    for (const e of S2) {
      m.line([[rimA(5) + 1, e * 5], [9.4, e * 4.8], [13.6, e * 2.6]], 0.2, -0.18, 0.74);
      m.line([[rimA(9) + 1.2, e * 9], [8.6, e * 8.4]], 0.2, -0.18, 0.74);
    }
    m.band(m.mat("#8b7f61", 0.02), R2(2.5, 11.4), 1.35, 0.3);
    for (const e of S2) m.line([[rimA(8) + 2, e * 8], [rimA(8) + 3, e * 8]], 0.18, -0.15, 0.7);
    m.pad(tan, 8.6, 0, 19.6, 5, 4.8, { bv: 0.45, rd: 1, cy: 0.3 });
    m.pad(blk, 8.3, 0, 20, 2.9, 2.6, { bv: 0.35, rd: 0.4 });
    m.pad(m.mat("#4a4c44", 0.35), 8.3, 0, 20.1, 1.9, 1.2, { bv: 0.25, rd: 0.25 });
    for (const [x, y] of [[10.5, 0], [7, -1.75], [7, 1.75]]) m.ball(m.mat("#55564c", 0.4), x, y, 19.5, 0.36, 0.36, 0.35);
    if (v === 1) {
      const f = m.mat("#2d2e28", 0.12), g = m.mat("#1c2428", 0.75), P2 = (d, a) => R2(d, a);
      m.cut();
      m.band(f, P2(4.6, 11.6), 1.5, 0.5);
      m.band(f, P2(4.7, 7.8), 4.4, 1.4);
      m.band(g, P2(4.7, 7), 3, 0.5);
      m.ink(g, [[rimA(5) + 5.6, -5.6], [rimA(2) + 5.9, -2]], 0.4, [210, 222, 226], 0.5, 0.3);
      m.ink(g, [[rimA(4) + 5.7, 2.6], [rimA(5) + 5.5, 4.6]], 0.3, [210, 222, 226], 0.35, 0.3);
    }
    if (v === 2) for (const e of S2) m.pad(m.mat("#5f5b47"), 11.4, e * 5.6, 17.4, 2.6, 3.2, { bv: 0.2, rd: 0.3, rot: -e * 0.3 });
    if (v === 3) {
      const q = m.mat("#6f6a50", 0, 0.6), z = m.mat("#7e6c4e", 0, 0.6);
      for (let i = 0; i < 12; i++) {
        const y = r.range(-9, 9), x = rimA(y) + r.range(3.8, 8);
        if (Math.abs(y) < 3.2 && x < 12) continue;
        m.band(i % 2 ? q : z, [[x, y], [x + r.range(-1.6, 1.6), y + r.sign() * r.range(1.6, 3)]], 1, 0.45);
      }
    }
  }
  function helmetSSH(F) {
    const { m, s, k, T: T4, r } = F, c = m.mat(hx(k.helm || 4870710), 0.13), l = m.mat("#4a3524", 0.08), rim2 = (y) => BROW + 1.05 - ss2(4, 12.4, Math.abs(y)) * 3.4;
    m.ink(s, [[3, -7.4], [rim2(3) - 0.4, -3], [rim2(3) - 0.4, 3], [3, 7.4]], 1.7, T4.dk(0.34), 0.66, 1, [0, 0]);
    for (const e of S2) m.band(l, [[3, e * 6.9], [-3, e * 6.6], [-7.2, e * 4.4], [-9.3, e * 1.4]], 0.85, 0.35);
    m.band(l, [[-9.2, -1.8], [-9.35, 0], [-9.2, 1.8]], 0.95, 0.4);
    m.shell(c, [[-1, 0], [0, 12], [3.4, 13], [6.4, 11.9], [11, 9.6], [14.4, 5.4], [15.6, 0]], 9, 9.5, (x, y) => x > rim2(y));
    const P2 = (d) => {
      const o = [];
      for (let i = -10; i <= 10; i++) {
        const y = i * 1.18;
        o.push([rim2(y) + d, y]);
      }
      return o;
    };
    m.line(P2(0.35), 0.3, -0.2, 0.7);
    m.ink(c, P2(0.85), 0.35, [214, 210, 180], 0.22, 0.4);
    m.line(P2(2.1), 0.35, -0.25, 0.8);
    m.wash(c, 10, -3.4, 3, 3.4, [220, 218, 190], 0.2);
    for (let i = 0; i < 7; i++) {
      const y = r.range(-9, 9), x = rim2(y) + r.range(0.4, 8);
      m.ink(c, [[x, y], [x + r.range(-0.8, 0.8), y + r.range(-1, 1)]], 0.22, [70, 58, 46], 0.5, 0.16);
    }
    if (k.look % 2) {
      const n = m.mat("#4d4b35");
      for (let i = -14; i <= 14; i += 2.6) for (const q of [1, -1]) {
        const L = [];
        for (let j = 0; j <= 10; j++) {
          const x = 1 + j * 1.45, y = i + q * (j - 5) * 1.1;
          if (x > rim2(y) + 0.3) L.push([x, y]);
        }
        if (L.length > 1) m.band(n, L, 0.3, 0.2);
      }
    }
  }
  function hairdo(F) {
    const { m, s, H, T: T4, r, k, us, hair } = F, bald = k.old && r.chance(0.5), top = bald ? 9.6 : us ? 7.6 : 7.1, edge = (y) => {
      y = Math.abs(y);
      return top - 0.5 * ss2(0, 2.4, y) + 0.7 * ss2(2.4, 5, y) - ss2(5.2, 7.2, y) * (us ? 4.6 : 6.4);
    };
    m.fill(s, [[1, 7.6], [2.4, 6.3], [6.6, 5.6], [top - 0.3, 3], [top - 0.7, 0], [top - 0.3, -3], [6.6, -5.6], [2.4, -6.3], [1, -7.6], [9, -8.6], [14, 0], [9, 8.6]], mix2(H, T4.dk(0.5), 0.35), 0.5, 0.7);
    const h = us ? 0.35 : 0.9;
    m.shell(hair, [[-0.5, 0], [0.6, 7.35], [5, 7.45 + h], [9, 6.8 + h], [12, 4.4 + h], [13 + h, 0]], 7.6, 5.8, (x, y) => x > edge(y));
    const lt = mix2(H, [200, 178, 150], 0.26), dk = H.map((v) => v * 0.5), n = us ? 110 : 150;
    for (let i = 0; i < n; i++) {
      const y = r.range(-7.4, 7.4), e0 = edge(y), f = i < n * 0.45, x = f ? e0 + r.range(-0.2, 0.4) : r.range(e0 + 0.4, 13), l = us ? r.range(0.4, 0.9) : r.range(0.9, 2.1), a = y * 0.07 + (us ? 0 : 0.28);
      m.ink(f ? [s, hair] : hair, [[x, y], [x + l * Math.cos(a), y + l * Math.sin(a)]], 0.2, f ? H : i % 2 ? lt : dk, f ? 0.6 : 0.36, 0.14, [0.8, 1]);
    }
  }
  var under = (F, x, a = 0.55, w = 1.3) => F.m.ink(F.s, [[x - 1.4, -7.4], [x - 0.25, -4], [x, 0], [x - 0.25, 4], [x - 1.4, 7.4]], w, F.T.dk(0.36), a, 0.9, [0, 0]);
  var sides = (F) => {
    const { m, s, hair, H } = F;
    for (const e of S2) {
      m.ball(hair, 2.6, e * 6.9, 7.6, 2.6, 0.95, 1.6);
      for (let i = 0; i < 6; i++) m.ink([s, hair], [[3.4 - i * 0.6, e * (6.2 + i % 2 * 0.2)], [2.6 - i * 0.6, e * 6.4]], 0.2, H, 0.55, 0.14);
    }
  };
  function beanie(F) {
    const { m, k } = F, c = m.mat(k.capc || "#2a2a28", 0, 0.8), e = (y) => 5 - y * y * 0.022;
    sides(F);
    under(F, 4.6);
    m.cut();
    m.shell(c, [[2, 0], [3, 7.7], [6, 8.1], [10, 7.2], [13, 4.6], [14.4, 0]], 8.4, 6.4, (x, y) => x > e(y));
    for (let y = -7.6; y <= 7.6; y += 0.62) m.line([[e(y) + 2.6, y], [12.6 - Math.abs(y) * 0.35, y * 0.55]], 0.2, -0.22, 0.78);
    m.shell(c, [[2.4, 0], [3.4, 7.9], [6, 8.4], [8.6, 7.8], [9.2, 0]], 9.3, 6.4, (x, y) => x > e(y) && x < e(y) + 2.8);
    for (let y = -8; y <= 8; y += 0.62) m.line([[e(y) + 0.1, y], [e(y) + 2.7, y]], 0.2, -0.22, 0.76);
  }
  function balaclava(F) {
    const { m, k, T: T4, s } = F, c = m.mat(k.capc || "#26282a", 0, 0.8), hole = (x, y) => Math.abs((x - 1.7) / 2.15) ** 2.4 + Math.abs(y / 5.7) ** 2.8 < 1;
    m.ink(s, [[3.9, -5], [4, 0], [3.9, 5]], 1.1, T4.dk(0.34), 0.6, 0.8, [0, 0]);
    m.cut();
    m.shell(c, [[-11, 0], [-10, 3.4], [-7.4, 5.2], [-3, 7.2], [2, 8], [7, 7.8], [11.4, 5.4], [13.6, 0]], 7.9, 6.2, (x, y) => !hole(x, y));
    const P2 = [];
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * 6.2832, q = (v, n) => Math.sign(v) * Math.abs(v) ** n;
      P2.push([1.7 + q(Math.sin(a), 0.84) * 2.5, q(Math.cos(a), 0.74) * 6.05]);
    }
    m.line(P2, 0.3, -0.25, 0.7);
    m.folds(c, 0.3, 0.2, 9, 2.4);
    m.wash(c, -2.2, 0, 1.6, 1.6, [120, 120, 116], 0.22);
    m.wash(c, -5, 0, 0.9, 2.4, [16, 17, 18], 0.3);
    for (const e of S2) m.ink(c, [[0.2, e * 6.6], [-3.4, e * 5.4], [-6.6, e * 3.2]], 0.7, [14, 15, 16], 0.28, 0.7);
  }
  function cap(F) {
    const { m, k } = F, c = m.mat(k.capc || "#3a3a34", 0, 0.5), e = (y) => 5.4 - y * y * 0.02;
    sides(F);
    under(F, 3.5, 0.75, 2.2);
    m.cut();
    m.shell(c, [[2.6, 0], [3.4, 7.6], [6.4, 7.9], [10, 7], [12.6, 4.6], [13.8, 0]], 8.6, 6.2, (x, y) => x > e(y));
    for (const y of [-3.4, 0, 3.4]) m.line([[6.6, y * 1.35], [10.6, y], [13.2, y * 0.25]], 0.22, -0.2, 0.74);
    m.cut();
    m.shell(c, [[3.2, 0], [3.35, 3.2], [3.9, 6.2], [5, 7.5], [6.2, 6.4], [6.9, 3.4], [7.1, 0]], 13.4, 2.4);
    const P2 = (x, w) => [[x, -w], [x - 0.55, -w * 0.55], [x - 0.7, 0], [x - 0.55, w * 0.55], [x, w]];
    m.line(P2(5.2, 6.2), 0.16, -0.15, 0.76);
    m.line(P2(4.75, 6.1), 0.16, -0.15, 0.76);
    m.ink(c, P2(4.25, 5.6), 0.3, [205, 198, 178], 0.25, 0.35);
    m.ball(c, 13.1, 0, 9.5, 0.6, 0.6, 0.6);
  }
  function kufi(F) {
    const { m, k } = F, c = m.mat(k.capc || "#cfc8b6", 0, 0.3), e = (y) => 7 - y * y * 0.03;
    const { s, hair, H, r } = F;
    m.shell(hair, [[-0.5, 0], [1, 7.4], [5, 7.6], [9, 7.2], [10, 0]], 7.6, 5.6, (x, y) => x > 6.4 - ss2(5.2, 7.2, Math.abs(y)) * 5.8);
    for (let i = 0; i < 30; i++) {
      const y = r.range(-6.4, 6.4), x = 6.3 - ss2(5.2, 7.2, Math.abs(y)) * 5.6;
      m.ink([s, hair], [[x, y], [x + 0.8, y * 1.03]], 0.2, H, 0.6, 0.14, [1, 0]);
    }
    under(F, 6.7, 0.4, 0.9);
    m.cut();
    m.shell(c, [[4, 0], [5, 7.4], [8, 7.6], [11, 6.8], [13.2, 4.6], [14, 0]], 8.8, 6, (x, y) => x > e(y));
    const P2 = (d) => {
      const o = [];
      for (let i = -10; i <= 10; i++) o.push([e(i * 0.74) + d, i * 0.74]);
      return o;
    };
    m.line(P2(0.35), 0.2, -0.15, 0.74);
    m.line(P2(2.7), 0.24, -0.2, 0.7);
    for (let i = -9; i <= 9; i++) {
      const y = i * 0.78, x = e(y);
      m.line([[x + 0.6, y - 0.36], [x + 2.4, y + 0.36]], 0.14, -0.1, 0.8).line([[x + 0.6, y + 0.36], [x + 2.4, y - 0.36]], 0.14, -0.1, 0.8);
    }
  }
  function pakol(F) {
    const { m, k } = F, c = m.mat(k.capc || "#7a6a52", 0, 0.8), e = (y) => 5.6 - y * y * 0.024;
    sides(F);
    under(F, 5.2, 0.6, 1.4);
    m.cut();
    m.shell(c, [[7, 0], [7.6, 8.4], [10.4, 9], [12.8, 6.6], [14, 0]], 8.4, 5);
    m.folds(c, 0.18, 1.5, 14, 2.6);
    const P2 = (d, a) => {
      const o = [];
      for (let i = -9; i <= 9; i++) {
        const y = i / 9 * a;
        o.push([e(y) + d, y, 12.6 - (y / a) ** 2 * 3.4]);
      }
      return o;
    };
    m.cut(0.5);
    m.tube(c, P2(2.7, 8.1), 1.35);
    m.tube(c, P2(1.1, 8), 1.5);
    m.line(P2(2, 8), 0.3, -0.3, 0.66);
    m.folds(c, 0.12, 1.5, 16, 1.8);
  }
  function melena(F) {
    const { m, k } = F, h = m.mat(hx(k.hair ?? 2760728), 0.05, 0.6);
    for (const e of [-1, 1]) {
      m.cap(h, 7, e * 7.4, 3, 2.6, -5, e * 8.2, 2.4, 3, 0, 0.7);
      m.cap(h, -5, e * 8.2, 2.4, 3, -11, e * 6, 1.4, 2.6, 0, 0.6);
    }
    m.folds(h, 0.8, 0.1, 9, 2);
  }
  var clothBack = (F) => {
    F.cl = F.m.mat(F.k.scarfk || "#8a8272", 0, 0.7);
  };
  var inShadow = (F, O) => {
    const L = [];
    for (let i = 0; i <= 26; i++) {
      const p = O(i / 26 * 6.2832);
      L.push([p[0] * 0.97, p[1] * 0.95]);
    }
    F.m.ink([F.s, F.hair], L, 1.9, F.T.dk(0.36), 0.6, 1.3, [0, 0]);
  };
  function mantle(F, up, dn, w, sh) {
    const { m, cl: c } = F, O = (t) => {
      const x = Math.sin(t);
      return [x * (x > 0 ? up : dn), Math.cos(t) * w];
    };
    inShadow(F, O);
    m.cut(0.35);
    m.shell(c, sh, 7.4, 6, (x, y) => (x / (x > 0 ? up : dn)) ** 2 + (y / w) ** 2 > 1);
    const P2 = [];
    for (let i = 0; i <= 40; i++) {
      const [x, y] = O(i / 40 * 6.2832), d = Math.hypot(x, y);
      P2.push([x + x / d * 0.75, y + y / d * 0.7]);
    }
    m.band(c, P2, 1.7, 0.55);
    return O;
  }
  var crease = (F, L, w = 0.8, d = 0.7) => {
    F.m.line(L, w, -d * 0.8, 0.94);
    F.m.ink(F.cl, L, w * 1.1, [30, 24, 18], 0.42, w * 0.9);
    F.m.ink(F.cl, L.map(([x, y]) => [x + 0.55, y + 0.35]), 0.5, [238, 230, 212], 0.13, 0.5);
  };
  function shemagh(F, veil) {
    const { m, cl: c, r } = F, sd = r.sign();
    mantle(F, 5.6, 9.4, 6.15, [[-13.2, 0], [-12.4, 5], [-9, 8.4], [-3, 9.5], [3, 9.7], [8, 8.9], [12, 6.1], [14, 0]]);
    m.cut(0.8 * sd);
    m.cap(c, 5.4, sd * -7.2, 12.2, 1.9, 9.4, sd * 5.4, 11.6, 2.6, 1.4, 0.6);
    m.cap(c, 9.4, sd * 5.4, 11.6, 2.6, 2, sd * 9, 9.6, 1.7, 1.2, 0.6);
    crease(F, [[7.2, sd * -7.4], [10.6, sd * -1], [11.8, sd * 4.4]]);
    crease(F, [[10.6, sd * -6], [13, sd * -1]], 0.6);
    for (const e of S2) {
      crease(F, [[5, e * 8.4], [0, e * 8.6], [-5, e * 7.8], [-9, e * 5.4]], 0.7);
      crease(F, [[-2, e * 7.6], [-6.4, e * 6.7]], 0.5, 0.5);
    }
    if (veil) {
      m.ink(F.s, [[-1.2, -6], [-0.6, -2], [-0.3, 0], [-0.6, 2], [-1.2, 6]], 1.3, F.T.dk(0.36), 0.55, 1, [0, 0]);
      m.cut(-0.5 * sd);
      const e = (y) => -0.9 - y * y * 0.022 + y * sd * 0.05;
      m.shell(c, [[-13.6, 0], [-12.6, 4.6], [-9, 7.4], [-3, 8.8], [1.4, 8.4], [2.4, 0]], 9.7, 5.2, (x, y) => x < e(y));
      const P2 = (d, a, b) => {
        const o = [];
        for (let i = -6; i <= 6; i++) {
          const y = i / 6 * a;
          o.push([e(y) - d + y * b * sd, y]);
        }
        return o;
      };
      m.line(P2(0.4, 8, 0), 0.24, -0.2, 0.72);
      crease(F, P2(2.7, 7, 0.16), 0.8);
      crease(F, P2(5.4, 6.6, 0.3), 0.8);
      crease(F, P2(8.6, 4.6, 0.1), 0.7);
      m.wash(c, -2.3, 0, 1.5, 1.4, [240, 232, 214], 0.16);
    } else {
      m.cut(1);
      m.cap(c, -9.8, sd * -6, 11.4, 2, -12, sd * 2.4, 12.4, 2.5, 1.2, 0.6);
      m.cap(c, -11.6, sd * 1.6, 12.8, 2.3, -14.8, sd * 6, 9, 1.5, 1, 0.6);
      crease(F, [[-10.4, sd * -5], [-12, sd * 1.4]], 0.6);
    }
    m.folds(c, 0.14, 0.9, 9, 2.2);
  }
  function turban(F, veil) {
    const { m, cl: c, hair } = F;
    if (veil) return shemagh(F, veil);
    m.shell(hair, [[-0.5, 0], [1, 7.4], [6, 7.6], [9, 0]], 7.6, 5.4, (x, y) => x > 6.4 - ss2(5.2, 7.2, Math.abs(y)) * 5.4);
    under(F, 4.7, 0.62, 1.5);
    const sd = F.r.sign();
    m.cut(0.5);
    m.cap(c, 4, sd * 8.2, 6, 1.7, -11.5, sd * 9.4, 4.6, 2.5, 0, 0.5);
    m.cut(0.2);
    m.shell(c, [[4.6, 0], [5.4, 7.6], [8, 9.4], [11.4, 8.4], [14, 5.4], [15.4, 0]], 9, 5.4);
    const A = [8.7, 9.3, 8.6, 6.6], X = [6.1, 8.5, 10.9, 13];
    for (let q = 3; q >= 0; q--) {
      const e = (q % 2 ? 1 : -1) * sd, P2 = [];
      for (let i = -12; i <= 12; i++) {
        const u = i / 12;
        P2.push([X[q] - u * u * (2.7 - q * 0.35) + e * u * (1.25 - q * 0.2), u * A[q], 14.3 - q * 0.55 - u * u * 4.6]);
      }
      m.cut(e * 0.35 + q);
      m.tube(c, P2, 1.62 - q * 0.08);
      m.line(P2.map(([x, y]) => [x + 0.35 + e * y * 0.02, y]), 0.26, -0.25, 0.8);
    }
    m.folds(c, 0.1, 1.5, 14, 1.5);
  }
  function hijab(F) {
    const { m, cl: c, r } = F, sd = r.sign();
    mantle(F, 6.1, 9.1, 5.95, [[-14, 0], [-13, 5.6], [-9, 8.6], [-3, 9], [3, 9], [8, 8.2], [12, 5.6], [13.8, 0]]);
    m.cut(0.9);
    m.cap(c, -9.6, sd * -5.4, 11, 2, -12.4, sd * 5, 11.4, 2.8, 1.6, 0.55);
    for (const e of S2) {
      crease(F, [[8.4, e * 6.2], [3, e * 7.9], [-3, e * 7.9], [-8, e * 6]], 0.7, 0.5);
    }
    crease(F, [[-10.2, sd * -4.4], [-12.2, sd * 3.6]], 0.7);
    crease(F, [[11.6, sd * -3], [9.4, sd * 3.6], [4.6, sd * 7.4]], 0.6, 0.45);
    m.folds(c, 0.12, 0.5, 12, 2.4);
  }

  // js/render/tailor.js
  var dim = (c, f) => {
    const q = rgb(hx(c));
    return "#" + q.map((v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0")).join("");
  };
  var US = (k) => !!k.camo;
  var UC = { swat: { web: "#4b4f3c", tan: "#3f4331", pad: "#33362a", pad2: "#25271f", strap: "#33362a", sole: "#171716", txt: "POLICE", ink: "#d8d6c6", fl: ["#6d6f5c", "#4c4e40"] }, gsg9: { web: "#4b544e", tan: "#39413d", pad: "#2c302f", pad2: "#1f2221", strap: "#2f3433", sole: "#171819", txt: "POLIZEI", ink: "#dfe3df", fl: ["#1c1c1c", "#8e2f2a", "#c39a3a"] }, geo: { web: "#2c2f33", tan: "#1b1c1f", pad: "#1a1b1e", pad2: "#121315", strap: "#1d1e21", sole: "#101011", txt: "POLICIA", ink: "#d9dde0", fl: ["#8e2f2a", "#c39a3a", "#8e2f2a"] } };
  var V = (k, n, c) => k.u && UC[k.u][n] || c;
  var GLYPH = { P: [[[0, 0], [0, 1.6], [0.8, 1.6], [0.8, 0.8], [0, 0.8]]], O: [[[0, 0], [0, 1.6], [0.8, 1.6], [0.8, 0], [0, 0]]], L: [[[0, 1.6], [0, 0], [0.8, 0]]], I: [[[0.4, 0], [0.4, 1.6]]], C: [[[0.8, 1.6], [0, 1.6], [0, 0], [0.8, 0]]], E: [[[0.8, 1.6], [0, 1.6], [0, 0], [0.8, 0]], [[0, 0.8], [0.6, 0.8]]], Z: [[[0, 1.6], [0.8, 1.6], [0, 0], [0.8, 0]]], A: [[[0, 0], [0.4, 1.6], [0.8, 0]], [[0.15, 0.6], [0.65, 0.6]]] };
  function letrero(m, k, x, z, w, h) {
    const T4 = UC[k.u].txt, n = T4.length, q = w / (n * 1.25 - 0.45), s = h / 1.6, b = m.mat("#131416", 0.05), i = m.mat(UC[k.u].ink, 0.1);
    m.pad(b, x + h / 2, 0, z, h + 1.5, w + 1.7, { bv: 0.3, rd: 0.5, cy: 0.5 });
    for (let j = 0; j < n; j++) for (const g of GLYPH[T4[j]]) m.band(i, g.map(([u, v]) => [x + v * s, -w / 2 + (j * 1.25 + u) * q]), Math.max(0.5, h * 0.2), 0.14);
  }
  function bandera(m, k, x, y, z, L, W) {
    const F = UC[k.u].fl, n = F.length;
    m.pad(m.mat("#17181a", 0), x, y, z, L + 0.7, W + 0.7, { bv: 0.2, rd: 0.3, cy: 1.4 });
    F.forEach((c, i) => m.pad(m.mat(c, 0), x - L / 2 + (i + 0.5) * L / n, y, z + 0.15, L / n, W, { bv: 0.05, rd: 0.1, cy: 1.4 }));
  }
  function magTop(m, x, y, z, w, d, c = "#3b3e3d", rot = 0) {
    const a = m.mat(c, 0.35);
    m.pad(a, x, y, z, w, d, { bv: 0.35, rd: 0.4, rot });
    m.line([[x - Math.sin(rot) * d * 0.36, y - d * 0.36 * Math.cos(rot)], [x + Math.sin(rot) * d * 0.36, y + d * 0.36 * Math.cos(rot)]], 0.4, -0.3, 0.6);
  }
  function radio(m, x, y, z, s, whip = 1) {
    const b = m.mat("#2c2f29", 0.25), k = m.mat("#171816", 0.5);
    m.pad(b, x, y, z, 6.4, 4.4, { bv: 0.7, rd: 0.7 });
    m.ball(k, x - 1.6, y - 0.9, z, 0.95, 0.95, 1.4).ball(k, x + 1.1, y - 0.9, z, 0.8, 0.8, 1.1);
    if (whip) m.tube(k, [[x + 1.4, y + 0.9, z + 1], [x - 1.5, y + s * 1.6, z + 6], [x - 8.5, y + s * 3.4, z + 8], [x - 15, y + s * 3.2, z + 5]], 0.55);
  }
  function zip(m, P2, c = "#3a352b") {
    m.line(P2, 0.7, -0.5, 0.62);
  }
  function pouch(m, g, x, y, z, w, d, o = {}) {
    m.pad(g, x, y, z, w, d, { bv: o.bv ?? 1.2, rd: 1.3, rot: o.rot || 0, cy: 0.4 });
    const s = o.side ?? 1;
    if (o.flap !== 0) {
      m.pad(g, x + s * w * 0.16, y, z + 0.7, w * 0.7, d * 0.98, { bv: 0.7, rd: 1.1, rot: o.rot || 0, cy: 0.4 });
      if (o.tog) {
        const q = m.mat(o.tog, 0.3);
        m.cap(q, x + s * w * 0.42, y - 1, z + 1, 0.45, x + s * w * 0.42, y + 1, z + 1, 0.45);
      } else m.line([[x + s * w * 0.3, y - d * 0.16], [x + s * w * 0.3, y + d * 0.16]], 0.8, 0.1, 0.78);
    }
  }
  function flag(m, x, y, z, L, W, s) {
    const b = m.mat("#a99f8a", 0), r = m.mat("#8e3a36", 0), w = m.mat("#c9c2b1", 0), c = m.mat("#2f3a55", 0), i0 = m.H.slice();
    m.pad(b, x, y, z, L + 0.9, W + 0.9, { bv: 0.25, rd: 0.4, cy: 1.4 });
    const n = 7;
    for (let i = 0; i < n; i++) m.pad(i % 2 ? w : r, x - L / 2 + (i + 0.5) * L / n, y, z + 0.12, L / n + 0.02, W, { bv: 0.05, rd: 0.05, cy: 1.4 });
    m.pad(c, x - L * 0.2, y + s * W * 0.24, z + 0.24, L * 0.56, W * 0.5, { bv: 0.05, rd: 0.05, cy: 0.5 });
  }
  function bodyCloth(m, k, c, o = {}) {
    const w = o.wide || 0;
    m.cap(c, -0.5, -13.5, 131, 8.2 + w, -0.5, 13.5, 131, 8.2 + w, 0, 0.9).ball(c, -1.5, 0, 121, 12 + w, 17 + w, 17, 0, 4).ball(c, 4, 0, 118, 10.5 + w, 14 + w, 17, 0, 4);
  }
  function neck(m, k, c, col) {
    const s = m.mat(hx(k.skin), 0.06);
    m.ball(c, 0, 0, 133, 9, 9.4, 9.5, 0, 2.5);
    if (col) {
      m.ball(col, 0.4, 0, 137, 7.8, 8, 7);
    }
    m.ball(s, 1, 0, 137, 5.9, 6, 7);
  }
  function pack(m, k, r, big = 1) {
    const g = k.gm, b = m.mat("#2a2923", 0.1), x = -19 - big * 1.2, w = 13 + big * 2.4, d = 27 + big * 2.6;
    m.cut(0.12);
    m.pad(g, x, 0, 131, w, d, { bv: 3.6, rd: 4.2, cx: 0.8, cy: 1 });
    m.cut(-0.1);
    m.pad(g, x - w * 0.42, 0, 124, 8.5, d * 0.72, { bv: 2.6, rd: 3 });
    zip(m, [[x - w * 0.12, -d * 0.4], [x - w * 0.2, 0], [x - w * 0.12, d * 0.4]]);
    m.molle(m.mat(dim(k.webc, 0.94), 0.02), x + 0.8, 0, w * 0.5, d * 0.7);
    for (const s of [-1, 1]) {
      m.band(b, [[x + w * 0.5, s * 7.6], [x - w * 0.5, s * 8.4], [x - w * 0.86, s * 7.4]], 1.8, 0.3);
      m.pad(b, x - w * 0.18, s * 8.1, 131.6, 2.2, 3, { bv: 0.4, rd: 0.4 });
    }
    m.band(b, [[x + w * 0.46, -3], [x + w * 0.56, 0], [x + w * 0.46, 3]], 1.6, 0.9);
  }
  function torsoUS(k, vest, seed) {
    const r = new RNG(seed * 31 + 5), m = new Mold(-37, -30, 25, 30, seed * 7 + 3), c = m.mat(k.cloth, 0, 1), tan = m.mat(V(k, "tan", "#9a8a6c"), 0, 1);
    k.gm = m.mat(k.gear, 0, 0.3);
    k.webc = V(k, "web", "#8b7f61");
    const g = k.gm, web = m.mat(k.webc, 0.02), blk = m.mat("#1c1d1a", 0.3);
    m.cut(0.4);
    bodyCloth(m, k, c);
    m.folds(c, 0.9, 1.35, 12, 3.2, (x, y) => Math.min(1, Math.abs(y) / 10));
    neck(m, k, vest ? tan : c, vest ? tan : c);
    if (!vest) {
      m.folds(c, 0.7, 0.3, 14, 3.6);
      m.line([[7.5, 0], [15, 0]], 0.9, -0.5, 0.7);
      for (const s of [-1, 1]) m.line([[8, s * 5], [13.5, s * 6], [12.5, s * 12]], 0.5, -0.4, 0.72);
      m.line([[-5, -18], [-7, 0], [-5, 18]], 0.5, -0.3, 0.76);
      return m.bake({ under: [[1, 0, 144, 10, 9.6]] });
    }
    if (k.medpack || k.ammopack || k.pack) {
      if (k.medpack) {
        pack(m, k, r, 1.4);
        const cr = m.mat("#7c2f29", 0), wh = m.mat("#c3b99f", 0);
        m.pad(wh, -20.5, 0, 133.2, 8, 8, { bv: 0.3, rd: 0.8 });
        m.pad(cr, -20.5, 0, 133.5, 6, 2, { bv: 0.1, rd: 0.2 }).pad(cr, -20.5, 0, 133.5, 2, 6, { bv: 0.1, rd: 0.2 });
        for (const s of [-1, 1]) {
          m.cut(0.6);
          pouch(m, g, -19, s * 17.4, 122, 11, 6, { side: -1 });
        }
      } else if (k.ammopack) {
        pack(m, k, r, 1.1);
        const can = m.mat("#4d5439", 0.12), wl = m.mat("#8f8f86", 0.25);
        for (const s of [-1, 1]) {
          m.pad(can, -20.6, s * 6.9, 134.4, 13, 7.4, { bv: 0.5, rd: 0.6 });
          m.pad(can, -20.6, s * 6.9, 135.1, 11.4, 2.4, { bv: 0.3, rd: 0.4 });
          m.pad(wl, -14.6, s * 6.9, 134.8, 1, 3, { bv: 0.2, rd: 0.2 });
        }
        m.band(blk, [[-25, -12], [-25, 12]], 2, 0.4).band(blk, [[-17, -12], [-17, 12]], 2, 0.4);
      } else pack(m, k, r, 0.4);
    } else {
      m.cut(0.2);
      m.pad(g, -14.6, 0, 131, 6.6, 20, { bv: 2.4, rd: 2.8, cy: 0.8 });
      m.line([[-15.4, -8], [-15.4, 8]], 0.7, -0.4, 0.7);
    }
    m.cut(0.05);
    for (const s of [-1, 1]) {
      m.pad(g, 0, s * 15, 124, 19, 5.4, { bv: 1.6, rd: 2, cx: 1 });
      m.molle(web, 0, s * 15.2, 17, 4.6);
    }
    m.cut(0.1);
    m.pad(g, -8.4, 0, 138.6, 8.6, 27.5, { bv: 1.8, rd: 3, cy: 2.2 });
    m.molle(web, -10.4, 0, 3, 21);
    m.cut(-0.06);
    m.pad(g, 9.4, 0, 137.6, 7.4, 26, { bv: 1.8, rd: 3, cy: 2.4 });
    m.cut(0.3);
    for (const s of [-1, 1]) {
      m.pad(g, 0.6, s * 9.6, 143.4, 19, 7, { bv: 1.5, rd: 2.2, cx: 3.4, cy: 0.5 });
      m.line([[-6, s * 9.6], [7, s * 9.6]], 0.4, -0.2, 0.8);
      m.pad(web, 6.4, s * 9.6, 143, 2.2, 6.4, { bv: 0.4, rd: 0.4 });
    }
    m.band(web, [[-11.5, -3.4], [-13.4, 0], [-11.5, 3.4]], 2, 1);
    if (k.u) letrero(m, k, -13.6, 139.6, 20, 5);
    const z = 126, mg = k.role === "mg", gr = k.bando, ds = k.role === "dmr";
    if (mg) for (const y of [-7.8, 7.8]) {
      m.cut();
      pouch(m, g, 16.8, y, z + 1, 8.4, 14, { side: 1 });
      const br = m.mat("#a9823c", 0.5), ln = m.mat("#5b5c58", 0.3);
      if (y < 0) for (let i = 0; i < 5; i++) {
        m.cap(br, 13.6 + i * 1.25, y + 2.4, z + 2, 0.55, 13.6 + i * 1.25, y + 6, z + 2, 0.45);
        m.pad(ln, 13.6 + i * 1.25, y + 3.4, z + 2.6, 1, 0.9, { bv: 0.1, rd: 0.1 });
      }
    }
    else for (const y of [-8.8, 0, 8.8]) {
      m.cut();
      m.pad(g, 15.6, y, z, 6.4, 8.2, { bv: 1.1, rd: 1.2 });
      const n = r.next(), c1 = !k.u && r.chance(0.3) ? "#8d7c5b" : "#3b3e3d";
      if (!(y === 8.8 && ds)) {
        if (n > 0.12) magTop(m, 14.2, y, z + 2.4, 2.1, 6.3, c1);
        magTop(m, 16.8, y, z + 2.2, 2.1, 6.3, c1);
      } else pouch(m, g, 15.8, y, z + 1.4, 6.8, 8.2);
      m.band(blk, [[18.8, y - 3], [18.8, y + 3]], 0.7, 0.4);
    }
    if (gr) {
      const col = m.mat("#b08d3e", 0.35), ol = m.mat("#4c5238", 0.15);
      for (const [x, y] of [[12, -13.8], [8.2, -15.6], [3.9, -16.4], [12, 13.8], [8.2, 15.6], [3.9, 16.4]]) {
        m.ball(ol, x, y, 129, 2.35, 2.35, 1.4).ball(col, x, y, 129.8, 1.75, 1.75, 2.4);
      }
    }
    radio(m, -3.4, -17.6, 133.4, -1);
    m.cut();
    pouch(m, g, -3.8, 17.4, 129, 9.6, 5.4, { side: -1 });
    if (k.role === "medic") {
      const sh = m.mat("#22231f", 0.35);
      m.cap(sh, -8, 19.6, 131, 0.7, 1, 19.8, 131, 0.7).ball(sh, 2, 18.6, 131, 1.2, 0.8, 0.8).ball(sh, 2, 20.6, 131, 1.2, 0.8, 0.8);
    }
    m.tube(blk, [[-2, -15.6, 139], [2, -11, 146], [7, -7.6, 143], [9.6, -7, 140]], 0.42);
    m.pad(blk, 10, -7.4, 140.4, 2.6, 3, { bv: 0.5, rd: 0.6 });
    m.tube(m.mat("#5e5a44", 0.12), [[-12, 7, 140], [-4, 8, 146.4], [4, 7, 146], [10.4, 4.4, 141]], 0.62);
    if (r.chance(0.6)) {
      const s = m.mat("#6b6a55", 0.35);
      m.ball(s, -7.6, r.sign() * 9.6, 143, 1.5, 1.2, 1.5);
    }
    m.folds([g], 0.18, 0, 8, 3);
    return m.bake({ under: [[1, 0, 144, 10, 9.6]], dirt: 0.22 });
  }
  function torsoIR(k, vest, seed) {
    const r = new RNG(seed * 17 + 9), m = new Mold(-35, -30, 25, 30, seed * 5 + 1), loose2 = k.cut === "perahan" || k.thobe ? 1.2 : 0.3, c = m.mat(k.cloth, k.cut === "cuero" ? 0.3 : 0, 1);
    m.cut(0.3);
    const gear = vest && !k.civ0, dk = m.mat("#2a2722", 0.15);
    if (k.medpack || k.ammopack || k.pack) {
      const p = m.mat(k.packc || "#5d5640", 0.03, 1);
      m.cut();
      m.pad(p, -18, 0, 128, 14.5, k.medpack ? 29 : 25, { bv: 4.4, rd: 5, cx: 1.4, cy: 1.6 });
      m.folds(p, 0.7, 0.2, 10, 4);
      m.pad(p, -24, 0, 121, 7.5, 16, { bv: 2.6, rd: 3 });
      m.line([[-15.5, -11], [-17, 0], [-15.5, 11]], 0.7, -0.5, 0.65);
      for (const s of [-1, 1]) m.band(dk, [[-10, s * 7], [-25, s * 6.4]], 1.6, 0.3);
      if (k.medpack) {
        const w = m.mat("#cfc7b4"), q = m.mat("#8c2f2a");
        m.pad(w, -19, 0, 129.6, 8.4, 8.4, { bv: 0.3, rd: 0.6 });
        m.pad(q, -19, 0, 129.9, 6.4, 2.1, { bv: 0.1, rd: 0.2 }).pad(q, -19, 0, 129.9, 2.1, 6.4, { bv: 0.1, rd: 0.2 });
      }
      if (k.ammopack) {
        const b = m.mat("#6a5536", 0.05);
        for (const s of [-1, 1]) {
          m.pad(b, -19, s * 6.6, 131.4, 12, 8.6, { bv: 0.5, rd: 0.5 });
          m.line([[-24, s * 6.6], [-14, s * 6.6]], 0.4, -0.3, 0.7);
        }
      }
    }
    bodyCloth(m, k, c, { wide: loose2 });
    m.folds(c, k.cut === "cuero" ? 0.8 : 1.25, 1.3, 13, 3.4, (x, y) => 0.45 + Math.min(0.7, Math.abs(y) / 14));
    m.folds(c, 0.6, 0.2, 16, 4.2);
    neck(m, k, c, c);
    if (k.cut === "perahan" || k.thobe) {
      m.line([[6, 0], [15.5, 0]], 0.6, -0.4, 0.74);
      m.line([[-6, -16], [-8.5, 0], [-6, 16]], 0.5, -0.3, 0.8);
    } else if (k.cut === "chandal") {
      const w = m.mat("#c9c5ba");
      for (const s of [-1, 1]) for (const e of [0, 1.7]) m.band(w, [[1.4 + e, s * 8.5], [1.4 + e, s * 21]], 0.8, 0.1);
      m.line([[7, 0], [15, 0]], 0.7, -0.4, 0.6);
    } else {
      m.line([[7, 0], [15, 0]], 0.8, -0.5, 0.66);
      for (const s of [-1, 1]) m.line([[8, s * 4], [12.6, s * 9]], 0.6, -0.5, 0.66);
    }
    if (k.vestc && !k.woman) {
      const v = m.mat(k.vestc, 0.04, 1);
      m.cut();
      m.pad(v, -8.6, 0, 138.4, 10, 25, { bv: 1.6, rd: 4, cy: 2.8 });
      for (const s of [-1, 1]) {
        m.pad(v, 0.5, s * 9.8, 141.8, 18, 8, { bv: 1.1, rd: 2.6, cx: 2.8, cy: 1 });
        m.pad(v, 9.6, s * 7.8, 136, 8, 10.6, { bv: 1.2, rd: 2, cy: 1 });
      }
      m.folds(v, 0.5, 0.4, 12, 3.6);
    }
    if (gear && k.rigk) {
      const g = m.mat(k.rigc, 0, 0.6), st = m.mat(dim(k.rigc, 0.82)), z = 125, tog = "#a58a5c";
      m.cut();
      if (k.rigk === "chicom" || k.rigk === "lifchik") {
        for (const s of [-1, 1]) {
          m.band(st, [[11, s * 9.5], [3, s * 9.8], [-4, s * 6.8], [-12.5, -s * 7.5]], 2.6, 0.5);
          m.band(st, [[8, s * 15], [0, s * 18.4]], 2.4, 0.4);
        }
        m.pad(g, 12.4, 0, z + 1.4, 5.4, 30, { bv: 1.4, rd: 2, cy: 2.6 });
        const L = k.rigk === "chicom" ? [-7.6, 0, 7.6] : [-9.6, -3.2, 3.2, 9.6], W = k.rigk === "chicom" ? 7.2 : 6;
        for (const y of L) {
          m.cut();
          pouch(m, g, 16, y, z + (r.next() - 0.5), 7.6, W, { tog: k.rigk === "chicom" ? tog : 0, side: 1 });
          if (k.rigk !== "chicom" || r.chance(0.28)) {
            const h = m.mat(r.chance(0.35) ? "#7a4227" : "#33363a", 0.35);
            m.cap(h, 14.4, y - 2.4, z + 2, 1.5, 14.4, y + 2.4, z + 2, 1.5, 0, 0.6);
          }
        }
        if (k.rigk === "chicom") for (const y of [-13.4, 13.4]) {
          m.cut();
          pouch(m, g, 14, y, z - 1.4, 5.6, 4.6, { tog });
        }
      } else if (k.rigk === "canana") {
        const b = m.mat("#5a4028", 0.1), br = m.mat("#b08c45", 0.55);
        const P2 = [[-13, -11], [-4, -4.5], [5, 5], [13, 12]];
        m.band(b, P2, 4.6, 0.7);
        for (let i = 0; i < 14; i++) {
          const t = i / 13, x = -12 + t * 24, y = -10.4 + t * 21.6;
          m.cap(br, x - 1.1, y + 1.2, m.H[m.w * Math.round((y - m.y0) * m.S) + Math.round((x - m.x0) * m.S)] + 0.7, 0.55, x + 1.1, y - 1.2, m.H[m.w * Math.round((y - m.y0) * m.S) + Math.round((x - m.x0) * m.S)] + 0.7, 0.5);
        }
        m.pad(b, 0, 16.6, 124, 8, 4.6, { bv: 0.8, rd: 1 });
      } else {
        m.pad(g, -8.4, 0, 137.6, 9, 26, { bv: 1.6, rd: 3, cy: 2.2 }).pad(g, 9, 0, 136.6, 8, 25, { bv: 1.6, rd: 3, cy: 2.4 });
        for (const s of [-1, 1]) {
          m.pad(g, 0.5, s * 9.4, 142.4, 18, 6, { bv: 1.2, rd: 2, cx: 3 });
          m.pad(g, 0, s * 15, 124, 17, 4.6, { bv: 1.4, rd: 1.8 });
        }
        m.molle(st, -10, 0, 4, 20);
        for (const y of [-8.2, 0, 8.2]) {
          m.cut();
          pouch(m, g, 15.6, y, z, 7, 7.6, { side: 1 });
          if (r.chance(0.4)) {
            const h = m.mat("#33363a", 0.35);
            m.cap(h, 14, y - 2.4, z + 2, 1.5, 14, y + 2.4, z + 2, 1.5, 0, 0.6);
          }
        }
      }
      if (k.radio) radio(m, -3, -17.4, 132, -1);
      if (r.chance(0.3)) {
        const gn = m.mat("#4b5236", 0.12);
        m.ball(gn, 9.4, r.sign() * 12.6, 130, 2.5, 2.3, 3);
      }
    }
    if (k.drape) {
      const s = m.mat(k.scarfk, 0, 1);
      m.cut(0.5);
      m.ball(s, -1.5, 0, 140.5, 11.4, 12.6, 6.5, 0, 0);
      m.cap(s, -7, 4, 142.6, 4.8, -17, 8.5, 134, 2.8, 1, 0.5);
      m.cap(s, 6, -4.5, 142, 4, 13.5, -8, 135, 2.6, 1, 0.5);
      m.folds(s, 1.5, 0.9, 10, 2.8);
    }
    return m.bake({ under: [[1, 0, 144, 10, 9.6]], dirt: 0.34 });
  }
  function torsoF(k, seed) {
    const m = new Mold(-22, -26, 20, 26, seed * 5 + 1), c = m.mat(k.cloth, 0, 1), s = m.mat(k.scarfk, 0, 1);
    m.cut(0.3);
    m.cap(c, -0.5, -12, 129, 8, -0.5, 12, 129, 8, 0, 0.9).ball(c, -1, 0, 120, 12.5, 16, 16, 0, 4);
    m.folds(c, 1.3, 1.3, 14, 3.6);
    m.cut(0.6);
    m.ball(s, -3, 0, 132, 13.5, 14.5, 11, 0, 0).cap(s, 2, -5, 137, 6.5, 9.5, -2, 131, 4.5, 2, 0.6);
    m.folds(s, 1.4, 1.1, 12, 3);
    return m.bake({ under: [[1, 0, 144, 10, 9.6]], dirt: 0.2 });
  }
  function headUS(k, helm, seed) {
    const r = new RNG(seed * 13 + 1), m = new Mold(-19, -18, 19, 18, seed * 3 + 2), s = m.mat(hx(k.skin), 0.08), blk = m.mat("#1b1c19", 0.35), ol = m.mat("#4a4c3d", 0.2);
    m.ball(s, 3, 0, 158, 8.6, 7.8, 9);
    if (k.mask) {
      const q = m.mat(k.capc || "#26282a", 0, 1);
      m.ball(q, 3.2, 0, 158, 8.9, 8.1, 9.2);
      m.ball(s, 11, 0, 159.4, 1.4, 4.2, 1.4);
    }
    if (!helm) {
      const h = m.mat(hx(k.hairc || 4863526), 0.03);
      m.ball(s, 0.6, 0, 165, 10.6, 8.7, 11).ball(s, 9.6, 0, 160, 1.9, 1.5, 3);
      for (const e of [-1, 1]) m.ball(s, 0.2, e * 8.8, 163, 2.1, 1.3, 2);
      m.ball(h, -1.9, 0, 166.4, 9.4, 8.4, 11);
      m.tone(-1, 0, 7, 6, 1.12);
      m.folds(h, 0.14, 0, 4, 1.2);
      for (const e of [-1, 1]) {
        m.ball(ol, 0, e * 10, 163, 4, 2.4, 3.4);
        m.ball(blk, 0, e * 11.2, 163, 2.8, 1.5, 2.6);
      }
      m.band(blk, [[0, -9], [0, 9]], 1.7, 0.6);
      m.tube(blk, [[2, -11, 163], [8, -9.4, 158], [10.4, -4, 156]], 0.5);
      return m.bake();
    }
    for (const e of [-1, 1]) {
      m.ball(ol, 0.4, e * 11.6, 161, 4.8, 3, 4);
      m.ball(blk, 0.4, e * 13, 161, 3.4, 1.9, 3);
    }
    m.tube(blk, [[3, -13.4, 160], [9, -11, 156], [12.4, -4.6, 153]], 0.55);
    const c = m.mat(k.u ? hx(k.helm) : k.gear, k.u ? 0.12 : 0, k.u ? 0 : 1), g = m.mat(V(k, "web", "#8b7f61"), 0.02), v = k.u ? 4 : k.look || 0;
    m.cut(0.35);
    m.ball(c, -1, 0, 166.4, 13.9, 12.2, 11.4);
    m.ball(c, -0.6, 0, 161, 14.5, 12.7, 5.6, 0, 1.4);
    m.folds(c, 0.36, 0.7, 9, 3.4);
    m.line([[-14, -2.2], [-6, -3.1], [6, -3.1], [12.6, -2.2]], 0.4, -0.3, 0.76).line([[-14, 2.2], [-6, 3.1], [6, 3.1], [12.6, 2.2]], 0.4, -0.3, 0.76);
    const P2 = [];
    for (let i = 0; i <= 26; i++) {
      const a = i / 26 * 6.2832;
      P2.push([-0.6 + Math.cos(a) * 13.2, Math.sin(a) * 11.4]);
    }
    if (k.u) {
      const e = m.mat("#15161a", 0.35);
      for (const q of [-1, 1]) {
        m.band(e, [[-7, q * 11.1], [5, q * 11.1]], 2.2, 0.7);
        m.pad(m.mat(dim(k.gear, 1.25), 0.1), -5, q * 6, 176, 3.4, 2.6, { bv: 0.2, rd: 0.3 });
      }
      const gl = m.mat("#1c2226", 0.9), f = m.mat("#17181a", 0.2), Q = [];
      for (let i = -8; i <= 8; i++) {
        const a = i / 8 * 1.1;
        Q.push([-0.6 + Math.cos(a) * 13, Math.sin(a) * 11.2]);
      }
      m.band(f, Q, 4.2, 1.4);
      m.band(gl, Q.slice(2, -2), 2.5, 0.5);
    } else m.band(g, P2, 1.5, 0.35);
    const lum = m.mat("#c9cfa6", 0.1);
    if (!k.u) for (const y of [-2.6, 2.6]) m.pad(lum, -13.4, y, m.H[m.w * Math.round((y - m.y0) * m.S) + Math.round((-13 - m.x0) * m.S)] + 0.8, 1.3, 1.9, { bv: 0.15, rd: 0.2 });
    m.pad(blk, 11.8, 0, 169.4, 3.4, 5.2, { bv: 0.5, rd: 0.8, cx: 0.8 });
    m.pad(m.mat("#33352e", 0.4), 11.4, 0, 170, 1.8, 3, { bv: 0.3, rd: 0.4 });
    if (v % 4 === 1) {
      const f = m.mat("#33352c", 0.15), gl = m.mat("#20262a", 0.9), Q = [];
      for (let i = -8; i <= 8; i++) {
        const a = i / 8 * 1.15;
        Q.push([-0.4 + Math.cos(a) * 12, Math.sin(a) * 10.6]);
      }
      m.band(f, Q, 4.4, 1.5);
      m.band(gl, Q.slice(2, -2), 2.6, 0.5);
    }
    if (v % 4 === 2) {
      const q = m.mat("#5f5b47");
      m.pad(q, -3, -5.6, 175.4, 5, 5, { bv: 0.3, rd: 0.3, rot: 0.2 });
      m.pad(q, -3, 5.6, 175.4, 5, 5, { bv: 0.3, rd: 0.3, rot: -0.2 });
      m.ball(m.mat("#6b6a55", 0.4), 2, 0, 177.6, 2, 1.3, 1.4);
    }
    if (v % 4 === 3) {
      const q = m.mat("#6f6a50", 0, 1), e = m.mat("#7e6c4e", 0, 1);
      for (let i = 0; i < 13; i++) {
        const a = r.range(0, 6.28), d = r.range(2, 11.5);
        m.band(i % 2 ? q : e, [[-1 + Math.cos(a) * d, Math.sin(a) * d * 0.88], [-1 + Math.cos(a) * d + r.range(-4, 4), Math.sin(a) * d * 0.88 + r.range(-3, 3)]], 1.5, 0.7);
      }
    }
    if (v % 4 === 0) {
      const q = m.mat("#4f5140");
      m.pad(q, -4.4, 0, 177.4, 4, 6, { bv: 0.3, rd: 0.3 });
      m.pad(m.mat("#6e6a56"), -4.4, 0, 177.6, 2.6, 4.4, { bv: 0.1, rd: 0.1 });
    }
    return m.bake({ dirt: 0.2 });
  }
  function headIR(k, t, seed) {
    const r = new RNG(seed * 11 + 3), m = new Mold(-23, -19, 19, 19, seed * 3 + 8), s = m.mat(hx(k.skin), 0.08), hair = m.mat(hx(k.hair ?? 1709329), 0.05);
    m.ball(s, 3, 0, 157, 8.4, 7.6, 9);
    const beard = k.beard ? m.mat(hx(k.hair ?? 1709329), 0, 1) : 0, face = (z = 160) => {
      m.ball(s, 9.6, 0, z, 1.9, 1.5, 3);
      for (const e of [-1, 1]) m.ball(s, 0.2, e * 8.8, z + 3, 2.1, 1.3, 2);
      if (beard) m.ball(beard, 8.2, 0, z - 6, 4.6 + k.beard, 5.6, 5);
    }, W = (c2) => m.mat(c2, 0, 1);
    if (t === "helmet") {
      const c2 = m.mat(hx(k.helm), 0.16);
      face(158);
      m.ball(c2, -1, 0, 166, 14, 12.2, 11).ball(c2, -0.4, 0, 160.6, 15.2, 13.2, 4.4, 0, 1);
      m.tone(-5, 4, 3, 2, 1.18, 0.6).tone(4, -5, 4, 1.4, 0.8, 0.3);
      if (k.look % 2) {
        const n = m.mat("#4d4b35");
        for (let i = -12; i <= 12; i += 3.4) {
          m.band(n, [[i - 6, -13], [i + 6, 13]], 0.55, 0.4);
          m.band(n, [[i + 6, -13], [i - 6, 13]], 0.55, 0.4);
        }
      }
      const st = m.mat("#4a3a26");
      m.line([[13, -7], [14.6, 0], [13, 7]], 0.5, -0.3, 0.8);
      return m.bake({ dirt: 0.35 });
    }
    if (t === "cap") {
      const c2 = W(k.capc || "#3a3a34");
      face();
      m.ball(hair, -1, 0, 163, 9.4, 9, 8);
      m.cut();
      m.pad(c2, 11, 0, 164, 9.5, 14, { bv: 1, rd: 5, cy: 2.4, cx: 0.8 });
      m.ball(c2, -0.8, 0, 165.4, 10.6, 9.6, 10);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * 6.283;
        m.line([[-0.8, 0], [-0.8 + Math.cos(a) * 10, Math.sin(a) * 9]], 0.35, -0.2, 0.82);
      }
      m.ball(c2, -0.8, 0, 175, 0.8, 0.8, 0.8);
      return m.bake({ dirt: 0.25 });
    }
    if (t === "beanie") {
      const c2 = W(k.capc || "#2a2a28");
      if (k.hat !== "balaclava") face();
      m.cut();
      m.ball(c2, -0.8, 0, 165, 10.9, 9.9, 11);
      if (k.hat === "balaclava") {
        m.ball(c2, 3, 0, 158, 9.4, 8.6, 10);
        m.ball(c2, 9.8, 0, 158, 2, 1.8, 3, 0, 1);
      } else {
        const P2 = [];
        for (let i = 0; i <= 24; i++) {
          const a = i / 24 * 6.2832;
          P2.push([-0.8 + Math.cos(a) * 9.8, Math.sin(a) * 8.8]);
        }
        m.band(c2, P2, 2.6, 0.7);
      }
      m.folds(c2, 0.35, 0, 30, 1.6);
      return m.bake({ dirt: 0.2 });
    }
    if (t === "kufi") {
      face();
      m.ball(hair, -1, 0, 163.4, 9.8, 9.2, 8);
      m.cut();
      if (k.hat === "pakol") {
        const c2 = W(k.capc || "#7a6a52"), P2 = [];
        for (let i = 0; i <= 24; i++) {
          const a = i / 24 * 6.2832;
          P2.push([-0.6 + Math.cos(a) * 9.4, Math.sin(a) * 8.7]);
        }
        m.pad(c2, -0.6, 0, 171, 19.4, 18, { bv: 1.6, rd: 9, cx: 0.4 });
        m.band(c2, P2, 4.2, 1.9);
        m.folds(c2, 0.3, 0.4, 12, 3);
      } else {
        const c2 = W(k.capc || "#cfc8b6");
        m.ball(c2, -0.8, 0, 168, 9, 8.6, 6.6);
        m.pad(c2, -0.8, 0, 174.6, 13.6, 13, { bv: 1.6, rd: 6.6 });
        const P2 = [];
        for (let i = 0; i <= 24; i++) {
          const a = i / 24 * 6.2832;
          P2.push([-0.8 + Math.cos(a) * 6.2, Math.sin(a) * 5.9]);
        }
        m.line(P2, 0.4, -0.2, 0.75);
        m.line(P2.map(([x, y]) => [x * 0.6 - 0.3, y * 0.6]), 0.3, -0.2, 0.8);
      }
      return m.bake({ dirt: 0.15 });
    }
    if (t === "hijab") {
      const c2 = W(k.scarfk);
      m.cut(0.3);
      m.ball(c2, -3.5, 0, 158, 12, 12.6, 10);
      m.ball(s, 8.6, 0, 158, 3.2, 4, 5);
      m.ball(c2, -0.6, 0, 165, 11, 9.9, 11.4);
      m.line([[7.5, -6.5], [8.6, 0], [7.5, 6.5]], 0.9, -0.5, 0.72);
      m.folds(c2, 0.9, 0.2, 14, 3);
      m.line([[7, 3], [-2, 7], [-12, 6]], 0.6, -0.6, 0.76).line([[7, -2], [-4, -5], [-13, -6]], 0.6, -0.6, 0.76);
      return m.bake();
    }
    if (t === "melena") {
      m.ball(s, 0.6, 0, 165, 10.6, 8.7, 11);
      face();
      m.cut(0.3);
      m.ball(hair, -1.8, 0, 166.4, 10.4, 9.6, 11);
      m.ball(hair, -7.4, 0, 155, 7, 8.6, 9);
      if (k.look % 2) m.cap(hair, -10, 0, 158, 4, -17, 1.5, 148, 2.6, 0, 0.8);
      for (const e of [-1, 1]) m.ball(hair, 0.4, e * 8.6, 158, 5, 2.4, 9);
      m.folds(hair, 1.3, 0.1, 12, 2.2);
      m.line([[9, 0.8], [-2, 1.4], [-9, 0.6]], 0.5, -0.5, 0.68);
      return m.bake();
    }
    if (t === "bare") {
      m.ball(s, 0.6, 0, 165, 10.6, 8.7, 11);
      face();
      const bald = k.old && r.chance(0.5);
      if (bald) {
        m.ball(hair, -3.4, 0, 162, 8.6, 9.2, 8);
        m.ball(s, 0, 0, 168.4, 8.4, 7, 8);
      } else {
        m.ball(hair, -1.5, 0, 166.4, 10, 9.1, 11);
        m.folds(hair, 0.8, r.range(0, 3), 7, 2);
        m.tone(-2, 1, 6, 5, 1.2);
      }
      return m.bake();
    }
    const c = W(k.scarfk);
    m.cut(0.4);
    if (k.hat === "turban") {
      face(158);
      m.ball(c, -0.6, 0, 166, 11.2, 10.4, 8.6);
      for (let q = 0; q < 6; q++) {
        const a = 0.42 + q * 0.52, o = q * 0.5, P2 = [];
        for (let i = 0; i <= 20; i++) {
          const b = i / 20 * 6.2832;
          P2.push([-0.6 + Math.cos(b) * (11.6 - o), Math.sin(b) * (10.6 - o), 163.6 + q * 1.6 + Math.sin(b + a) * 1.9]);
        }
        m.cut(a);
        m.tube(c, P2, 2.6 - q * 0.1);
      }
      m.cut(0.9);
      m.cap(c, -9, 4, 164, 3.4, -18.5, 8.5, 152, 2.4, 0, 0.5);
      m.folds(c, 0.7, 1, 8, 1.9);
      return m.bake({ dirt: 0.25 });
    }
    if (r.chance(0.5)) face(158);
    m.ball(c, 3, 0, 158, 10.8, 10, 9);
    m.ball(c, -0.8, 0, 165, 12, 11, 11.4);
    for (const [a, w, z] of [[0.35, 11, 163], [-0.3, 11.4, 160.6]]) {
      const P2 = [];
      for (let i = 0; i <= 18; i++) {
        const b = i / 18 * 6.2832;
        P2.push([-0.6 + Math.cos(b) * w, Math.sin(b) * (w - 1), z + Math.sin(b + a * 5) * 1.6]);
      }
      m.cut(a);
      m.tube(c, P2, 2.5);
    }
    m.cut(0.7);
    m.cap(c, -8, -2, 163, 4.4, -18.6, -1, 150, 3, 1, 0.55);
    m.cap(c, 7, 7, 160, 3, -1, 12.6, 152, 2.6, 1, 0.5);
    m.folds(c, 1.1, 0.9, 9, 2.4);
    m.line([[8.6, -7], [11, 0], [8.6, 7]], 0.8, -0.5, 0.6);
    return m.bake({ dirt: 0.25 });
  }
  function nape(k, t, seed) {
    const us = US(k), m = new Mold(-19, -17, 20, 17, seed + 50, 6), s = m.mat(hx(k.skin), 0.08), hair = m.mat(hx(us ? k.hairc || 4863526 : k.hair ?? 1709329), 0.04, 1), W = (c) => m.mat(c, 0, 1);
    m.cap(s, -13, 0, 6, 5.2, -5, 0, 8, 5.4, 0, 0.8);
    if (t === "helmet") {
      const c = k.u ? m.mat(hx(k.helm), 0.12) : us || !k.helm ? W("ocp") : m.mat(hx(k.helm), 0.16);
      m.ball(hair, -3, 0, 8, 8.4, 8.6, 6);
      if (us) {
        const o = m.mat("#4a4c3d", 0.2), b = m.mat("#1b1c19", 0.35);
        for (const e of [-1, 1]) m.ball(o, -1.6, e * 10.4, 9, 4.6, 3.2, 4).ball(b, -1.6, e * 12, 9, 3.2, 1.8, 3);
      }
      m.cut(0.3);
      m.ball(c, 3.2, 0, 8, 11.6, 12.4, 11);
      m.ball(c, -0.6, 0, 8, 9, 12.8, 7.6, 0, 1.6);
      if (us) {
        const g = m.mat(V(k, "web", "#8b7f61"), 0.02), l = m.mat("#c9cfa6", 0.1), b = m.mat("#2a2c26", 0.22), P2 = [];
        for (let i = -8; i <= 8; i++) P2.push([-5.4 + Math.abs(i) * Math.abs(i) * 0.06, i * 1.42]);
        m.band(g, P2, 1.6, 0.4);
        for (const y of [-2.6, 2.6]) m.pad(l, -5.2, y, 18, 1.6, 2, { bv: 0.15, rd: 0.2 });
        m.pad(b, 1, 0, 19.4, 5, 8.4, { bv: 0.9, rd: 1.2 });
        m.band(m.mat("#141512", 0.4), [[3.4, 2.4], [9, 3.4], [13.6, 1.6]], 0.8, 0.5);
        for (const e of [-1, 1]) m.line([[-6, e * 3], [4, e * 3.4], [13, e * 2.4]], 0.4, -0.3, 0.76);
      } else m.tone(5, 4, 3, 2, 1.18, 0.6);
      return m.bake({ dirt: 0.25 });
    }
    if (/^(shemagh|shemagh2|hijab)$/.test(t)) {
      const c = W(k.scarfk);
      m.cut(0.4);
      m.ball(c, 1, 0, 8, 12.8, 11.4, 10);
      if (k.hat === "turban") {
        for (let q = 0; q < 5; q++) {
          const P2 = [];
          for (let i = -9; i <= 9; i++) P2.push([-4 + q * 3 + Math.cos(i * 0.17) * 3, i * (1.12 - q * 0.08), 15 + q * 0.6 - Math.abs(i) * 0.6]);
          m.cut(q);
          m.tube(c, P2, 2.3);
        }
        m.cap(s, -12, 0, 8, 5, -7, 0, 9, 5, 1, 0.8);
      }
      m.cut(0.8);
      m.cap(c, -4, 3, 15, 4.4, -17, 6, 8, 2.8, 1, 0.6);
      m.cap(c, -4, -4, 14, 4, -14, -7, 7, 2.6, 1, 0.6);
      m.folds(c, 1.1, 0.4, 10, 2.6);
      return m.bake({ dirt: 0.25 });
    }
    for (const e of [-1, 1]) m.ball(s, 0, e * 8.4, 8, 2.1, 1.3, 2);
    m.ball(hair, 1.6, 0, 8, 10.4, 8.9, 10);
    if (t === "melena") {
      m.ball(hair, -6, 0, 9, 9, 9.4, 6);
      m.cap(hair, -8, -3, 9, 4.6, -15, -5, 7, 3, 0, 0.6).cap(hair, -8, 3, 9, 4.6, -14, 4, 7, 3, 0, 0.6);
    }
    m.folds(hair, us ? 0.14 : 0.7, 0, 6, 1.8);
    if (t === "cap" || t === "beanie" || t === "kufi") {
      const c = W(k.capc || "#2a2a28");
      m.cut();
      m.ball(c, 4.4, 0, 8.4, 9.4, 9.8, 11);
      if (t === "beanie" && k.hat === "balaclava") m.ball(c, -3, 0, 8, 9, 8.4, 9, 0, 1);
      m.line([[-3.6, -8], [-4.4, 0], [-3.6, 8]], 0.7, -0.4, 0.68);
      m.folds(c, 0.4, 0, 14, 2);
    }
    return m.bake({ dirt: 0.2 });
  }
  var ARM1 = 26.5;
  var LEG1 = 30;
  var sleeve = (k) => k.cut === "cuero" ? 0.3 : 0;
  function armUp(k, right, seed) {
    const m = new Mold(-7, -8, 33, 8, seed * 9 + (right ? 4 : 2)), c = m.mat(k.cloth, sleeve(k), 1), us = US(k), f = (k.cut === "perahan" || k.thobe ? 0.6 : 0) + (us ? 0 : 0.1);
    m.cut(0.2);
    m.cap(c, 0, 0, 0, 5.9 + f, ARM1, 0, 0, 5 + f, 0, 0.9);
    m.folds(c, us ? 0.7 : 1.1, 1.45, 11, 3, (x) => 0.35 + (x > 16 ? 0.9 : x < 5 ? 0.6 : 0.2));
    const s = right ? 1 : -1;
    if (us) {
      if (k.u) {
        bandera(m, k, 9.2, s * 2.7, 5, 4.4, 4.6);
      } else if (right) flag(m, 9.2, s * 2.7, 5, 5.2, 5, 1);
      else {
        const p = m.mat("#6b664f"), q = m.mat("#38382d"), t = m.mat("#7a704f");
        m.pad(p, 9.6, s * 2.6, 4.9, 6, 5, { bv: 0.25, rd: 1.6, cy: 1.4 });
        m.pad(q, 9.6, s * 2.6, 5.1, 3.4, 2.6, { bv: 0.15, rd: 1, cy: 0.6 });
        m.pad(t, 4.9, s * 2.6, 5.2, 1.6, 5, { bv: 0.2, rd: 0.4, cy: 1.2 });
      }
      m.line([[14.6, s * 0.2], [14.6, s * 5]], 0.4, -0.3, 0.75);
    } else if (k.cut === "chandal") {
      const w = m.mat("#c9c5ba");
      for (const e of [-1.5, 0.5]) m.band(w, [[-3, s * 2 + e], [30, s * 2 + e]], 0.8, 0.1);
    }
    return m.bake({ dirt: 0.2, halo: 0.34 });
  }
  function armLo(k, right, seed) {
    const m = new Mold(-7, -8, 31, 8, seed * 9 + (right ? 7 : 5)), us = US(k), c = m.mat(k.cloth, sleeve(k), 1), s = m.mat(hx(k.skin), 0.08), roll = k.roll, f = k.cut === "perahan" || k.thobe ? 0.9 : us ? 0 : 0.2;
    m.cut(-0.2);
    if (roll) {
      m.cap(s, 0, 0, 0, 4.4, 25, 0, 0, 3, 0, 0.9);
      m.cap(c, 0, 0, 0, 5.1 + f, 6, 0, 0, 5 + f, 0, 0.9);
      m.cap(c, 6.4, 0, 0, 5.3 + f, 8, 0, 0, 5.1 + f, 0, 0.9);
      m.line([[5, -5], [5, 5]], 0.5, -0.5, 0.7);
      m.folds(c, 0.8, 1.45, 9, 2.4);
    } else {
      m.cap(c, 0, 0, 0, 5 + f, 23, 0, 0, 3.9 + f * 1.2, 0, 0.9);
      m.folds(c, us ? 0.55 : 1, 1.4, 10, 2.8, (x) => x < 7 ? 1 : x > 17 ? 0.8 : 0.4);
      m.cap(c, 22.6, 0, 0, 4 + f * 1.1, 24, 0, 0, 3.9 + f * 1.1, 0, 0.9);
      m.line([[21.6, -5], [21.6, 5]], 0.4, -0.4, 0.74);
    }
    if (us && !right) {
      const w = m.mat("#1a1b19", 0.5), g = m.mat("#4d5a52", 0.9);
      m.cap(w, 20, -3.4, 2.6, 1.6, 20, 3.4, 2.6, 1.6, 0, 0.7);
      m.pad(w, 20, 0, 5, 4.4, 4.2, { bv: 0.6, rd: 1 });
      m.pad(g, 20, 0, 5.2, 2.6, 2.4, { bv: 0.1, rd: 0.4 });
    }
    if (us) {
      const p = m.mat(k.cloth, 0);
      m.pad(p, 1.5, 0, 5, 9, 7, { bv: 0.5, rd: 2.4, cy: 2 });
    }
    return m.bake({ dirt: 0.2, halo: 0.34 });
  }
  function hand(k, right, seed) {
    const m = new Mold(-6, -7, 9, 7, seed + 60), us = US(k), g = m.mat(us || k.gloved ? hx(k.glove) : hx(k.skin), us ? 0.04 : 0.08, us ? 1 : 0), pad = m.mat(us ? V(k, "pad2", "#6f6148") : hx(k.glove), 0.05), s = right ? -1 : 1;
    m.ball(g, -0.4, 0, 0, 4.6, 3.9, 2.6);
    for (let i = 0; i < 4; i++) {
      const y = -2.9 + i * 1.95;
      m.cap(g, 1.6, y * 0.95, 0.9, 1.15, 4.7 - Math.abs(i - 1.5) * 0.35, y, -0.4, 1.05);
      m.line([[1.4, y + 0.98], [5.4, y + 0.98]], 0.3, -0.5, 0.66);
    }
    m.cap(g, -1.6, s * 3, 0, 1.3, 2.4, s * 4.6, -0.6, 1.1);
    if (us) {
      m.pad(pad, 0, 0, 2.6, 3, 5.6, { bv: 0.5, rd: 1.2, cy: 0.8 });
      m.cap(m.mat(dim(k.glove, 0.8)), -4, -2.6, -0.4, 1.5, -4, 2.6, -0.4, 1.5, 0, 0.9);
    }
    return m.bake({ halo: 0.34 });
  }
  function thigh(k, right, seed) {
    const m = new Mold(-9, -13, 39, 13, seed * 9 + (right ? 11 : 9)), us = US(k), c = m.mat(k.cloth2, 0, 1), f = k.cut === "perahan" || k.thobe ? 1.1 : 0, s = right ? 1 : -1;
    m.cut(0.15);
    m.cap(c, 0, 0, 0, 7.6 + f, LEG1, 0, 0, 6 + f, 0, 0.9);
    m.folds(c, 1, 1.4, 12, 3.4, (x) => x < 8 ? 1 : x > 22 ? 0.9 : 0.35);
    if (us || k.cargo) {
      m.cut();
      m.pad(c, 15, s * 4.8, 5.6, 13, 6, { bv: 0.9, rd: 1.2, cy: 1.6 });
      m.line([[9.6, s * 2.6], [9.6, s * 7.4]], 0.4, -0.3, 0.72);
    }
    if (us) {
      const p = m.mat(V(k, "pad", "#8a7a5c"), 0.06), q = m.mat(V(k, "pad2", "#6d5f47"), 0.04);
      m.pad(p, 29, 0, 7.4, 11, 9.6, { bv: 1.6, rd: 3.6, cx: 1, cy: 1 });
      m.pad(q, 29, 0, 7.9, 5.6, 5.4, { bv: 0.5, rd: 2 });
      m.band(q, [[25.4, -8], [25.4, 8]], 1.6, 0.3);
      if (right) {
        const h = m.mat(V(k, "strap", "#5c523d"), 0.08), b = m.mat("#17181a", 0.45);
        m.band(h, [[8, -9], [8, 9]], 2.2, 0.35).band(h, [[14, -9], [14, 9]], 2.2, 0.35);
        m.pad(h, 12, 8, 7, 14, 4.6, { bv: 1, rd: 1.2 });
        m.pad(b, 5, 8.2, 8.4, 5.4, 2.9, { bv: 0.5, rd: 0.7 });
        m.pad(b, 9.4, 8.2, 8, 7, 2.5, { bv: 0.4, rd: 0.4 });
      }
    }
    return m.bake({ dirt: 0.3 });
  }
  function shin(k, right, seed) {
    const m = new Mold(-9, -11, 37, 11, seed * 9 + (right ? 15 : 13)), us = US(k), c = m.mat(k.cloth2, 0, 1), f = k.cut === "perahan" || k.thobe ? 1.2 : us ? 0.2 : 0;
    m.cut(-0.1);
    m.cap(c, 0, 0, 0, 6 + f, 28, 0, 0, 5 + f, 0, 0.9);
    m.folds(c, 1.1, 1.45, 11, 3, (x) => x > 19 ? 1.1 : 0.45);
    if (us) {
      const q = m.mat(V(k, "pad2", "#6d5f47"), 0.04), p = m.mat(V(k, "pad", "#8a7a5c"), 0.06);
      m.pad(p, 2, 0, 5.8, 8, 8.8, { bv: 1.4, rd: 3, cy: 1 });
      m.band(q, [[7, -7], [7, 7]], 1.6, 0.3);
    }
    return m.bake({ dirt: 0.34 });
  }
  function boot(k, right, seed) {
    const m = new Mold(-15, -8, 19, 8, seed + (right ? 81 : 80)), us = US(k), z = k.shoe || "bota", c = m.mat(z === "bota" ? hx(k.boot) : z === "sandalia" ? hx(k.skin) : hx(k.boot), us ? 0.02 : 0.08, 0.5), sole = m.mat(us ? V(k, "sole", "#4a4034") : "#24211d", 0.05), s = right ? 1 : -1;
    m.cap(sole, -8, 0, 0, 4.4, 1, 0, 0, 4.1, 0, 0.4).cap(sole, 1, 0, 0, 4.2, 10, s * 0.7, 0, 4.7, 0, 0.4);
    if (z === "sandalia") {
      const st = m.mat("#4a3524", 0.08);
      m.cap(c, -7, 0, 2, 3.2, 8, s * 0.6, 1, 3.6, 0, 0.7);
      for (let i = 0; i < 5; i++) m.ball(c, 11.4 - Math.abs(i - 1) * 0.55, s * (-3 + i * 1.6 + 0.7), 1.4, 1.7, 0.95 - i * 0.05, 1.3);
      m.ball(c, -5, 0, 7, 3.6, 3.4, 5);
      m.band(st, [[4.6, -5], [6.6, 0], [4.6, 5]], 2.2, 0.5).band(st, [[-3, -4.4], [0.6, 0], [-3, 4.4]], 1.8, 0.5);
      return m.bake({ halo: 0.32 });
    }
    m.cap(c, -7, 0, 2, 3.9, 1, 0, 3.4, 3.8, 0, 0.9).cap(c, 1, 0, 3, 3.7, 9.6, s * 0.7, 1.6, 4.2, 1, 0.75);
    m.ball(c, -5, 0, 8, 5.4, 4.6, 8, 0, 1);
    if (z === "bota") {
      const l = m.mat(us ? V(k, "pad2", "#6a5a43") : dim(hx(k.boot), 0.7), 0.05), t = m.mat(us ? V(k, "pad", "#77674c") : dim(hx(k.boot), 0.85), 0.04);
      m.ball(m.mat("#1e1c19"), -4.6, 0, 14, 3.7, 3.1, 1.6);
      for (let i = 0; i < 5; i++) m.band(l, [[0 + i * 1.5, -1.7], [0.7 + i * 1.5, 1.7]], 0.55, 0.35);
      m.pad(t, 11.4, s * 0.8, 4.4, 5.4, 6.4, { bv: 1.8, rd: 2.6 });
      m.line([[8, -3.6], [8.6, 0], [8, 4.4]], 0.35, -0.3, 0.72);
    } else {
      const w = m.mat("#cfcac0", 0.05);
      for (let i = 0; i < 4; i++) m.band(w, [[1 + i * 1.7, -1.6], [1.5 + i * 1.7, 1.6]], 0.6, 0.35);
      m.band(w, [[-9, s * 3.6], [2, s * 3.9], [9, s * 4.6]], 0.7, 0.1);
      m.ball(m.mat("#1e1c19"), -4.6, 0, 13, 3.4, 2.9, 1.6);
    }
    return m.bake({ halo: 0.32 });
  }
  function hips(k, seed) {
    const m = new Mold(-17, -20, 13, 20, seed + 21), c = m.mat(k.cloth2, 0, 1);
    m.cut();
    m.ball(c, -2.5, 0, 80, 12, 16.5, 12).cap(c, -3, -8, 84, 7.6, -3, 8, 84, 7.6, 3);
    m.folds(c, 0.8, 0.3, 11, 3.4);
    return m.bake({ dirt: 0.2 });
  }
  function skirt(k, seed) {
    const m = new Mold(-24, -25, 24, 25, seed + 33), c = m.mat(k.cloth, 0, 1), L = k.thobe ? 1.12 : 1;
    m.cut(0.2);
    m.ball(c, -1, 0, 60, 17 * L, 19.5 * L, 26);
    const n = 9, r = new RNG(seed);
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + r.range(-0.2, 0.2);
      m.cap(c, Math.cos(a) * 6, Math.sin(a) * 7, 78, 3, -1 + Math.cos(a) * 13.6 * L, Math.sin(a) * 15.8 * L, 66, 3.2, 5, 0.8);
    }
    m.folds(c, 0.7, r.range(0, 3), 14, 4);
    return m.bake({ dirt: 0.34 });
  }
  function nvgArt(down) {
    const m = new Mold(-17, -8, down ? 28 : 16, 8, 5), b = m.mat("#2a2c26", 0.22), k = m.mat("#141512", 0.45), g = m.mat("#1b4438", 0.7), r = m.mat("#4a4d42", 0.3);
    m.pad(b, -12.6, 0, 6, 4.8, 8.4, { bv: 0.9, rd: 1.2 });
    m.line([[-13.4, -3.2], [-13.4, 3.2]], 0.35, -0.3, 0.6);
    m.tube(k, [[-10.4, 2.4, 6], [-5, 4, 9], [2, 3.8, 9], [8.6, 1.8, 7]], 0.42);
    m.pad(b, 10, 0, 7.4, 6, 3.6, { bv: 0.6, rd: 0.9 });
    m.pad(b, down ? 14.4 : 7.4, 0, 8.6, 3, 11, { bv: 0.7, rd: 1.1 });
    for (const s of [-1, 1]) {
      const y = s * 3.6;
      if (down) {
        m.cap(b, 14, y, 8, 2.6, 21, y, 8, 2.5).cap(r, 15.8, y, 8.2, 2.75, 16.6, y, 8.2, 2.75).cap(k, 21.6, y, 8, 2.95, 24, y, 8, 2.9);
        m.pad(g, 25.4, y, 9, 1.1, 4, { bv: 0.3, rd: 0.4 });
        m.pad(k, 13, y, 9.4, 1.8, 4.6, { bv: 0.4, rd: 0.6 });
      } else {
        m.ball(b, 7.8, y, 7, 3.5, 3.3, 7).ball(k, 8.2, y, 12, 2.9, 2.8, 2.6);
        m.pad(k, 8.2, y, 15.2, 5.2, 5.2, { bv: 0.4, rd: 2.6 });
        m.pad(g, 8.2, y, 15.4, 3.8, 3.8, { bv: 0.3, rd: 1.9 });
        m.tone(7.2, y - 0.9, 0.9, 0.8, 1.9);
      }
    }
    return m.bake({ halo: 0.32 });
  }
  function loadArt(k) {
    const m = new Mold(-42, -52, -4, 48, 9), b = m.mat("#232527", 0.35), o = m.mat("#4b4e41", 0.18), k2 = m.mat("#141516", 0.4), s = m.mat("#6b6a50");
    if (k === "mort") {
      m.ball(o, -27, 0, 3, 9, 15, 5);
      m.pad(m.mat("#3c4036", 0.2), -27, 0, 8, 11, 24, { bv: 1.4, rd: 4 });
      for (const y of [-8, 0, 8]) m.line([[-32, y], [-22, y]], 0.5, -0.5, 0.6);
      m.cap(o, -24, -44, 12, 3.5, -15, 40, 12, 3.5);
      m.cap(k2, -24.2, -46, 12, 3.1, -24, -44, 12, 3.3);
      for (const y of [-26, 18]) m.band(k2, [[-27, y - 2], [-12, y + 1]], 2, 0.3);
      m.cap(b, -31, -28, 9, 1.3, -23, 27, 9, 1.3).cap(b, -34, -24, 8, 1.3, -26, 24, 8, 1.3);
      m.band(s, [[-30, -12], [-10, -9]], 2.4, 0.5).band(s, [[-28, 14], [-8, 17]], 2.4, 0.5);
      return m.bake();
    }
    const big = k === "m2t", L = big ? 74 : 56, w = big ? 9.5 : 7, Y = (y) => -L * 0.5 + y;
    for (const [a, c] of [[-33, -29], [-37, -27], [-30, -34]]) m.cap(o, a, Y(6), 2, w * 0.28, c, Y(L * 0.86), 2, w * 0.24);
    m.pad(b, -21.4, Y(L * 0.72), 8, w + 1.4, L * 0.6, { bv: 0.8, rd: 1.2 });
    m.pad(b, -21.4, Y(L * 0.6), 9.4, w * 0.8, L * 0.24, { bv: 0.7, rd: 1 });
    m.line([[-21.4 - w * 0.4, Y(L * 0.72)], [-21.4 + w * 0.4, Y(L * 0.72)]], 0.4, -0.4, 0.55);
    m.cap(k2, -21.4, Y(-L * 0.12), 6.6, w * 0.2, -21.4, Y(L * 0.44), 6.6, w * 0.24);
    m.cap(b, -21.4, Y(L * 0.18), 6.6, w * 0.38, -21.4, Y(L * 0.42), 6.6, w * 0.38);
    for (let i = 0; i < 6; i++) m.line([[-21.4 - w * 0.3, Y(L * (0.2 + i * 0.035))], [-21.4 + w * 0.3, Y(L * (0.2 + i * 0.035))]], 0.45, -0.5, 0.5);
    m.cap(k2, -21.4, Y(-L * 0.18), 6.6, w * 0.3, -21.4, Y(-L * 0.1), 6.6, w * 0.3);
    m.band(s, [[-32, Y(L * 0.5)], [-10, Y(L * 0.56)]], 2.6, 0.5);
    return m.bake();
  }
  function lie(k, up, vest, seed) {
    const r = new RNG(seed * 23 + (up ? 1 : 2)), us = US(k), m = new Mold(-36, -27, 32, 27, seed * 5 + (up ? 77 : 78)), c = m.mat(k.cloth, sleeve(k), 1), p = m.mat(k.cloth2, 0, 1), tan = m.mat(V(k, "tan", "#9a8a6c"), 0, 1), blk = m.mat("#1c1d1a", 0.3), sk = m.mat(hx(k.skin), 0.08), g = m.mat(us ? k.gear : k.rigc || "#5a5640", 0, 0.4), webc = us ? V(k, "web", "#8b7f61") : dim(k.rigc || "#5a5640", 0.85), web = m.mat(webc), gear = vest && (us || k.rigk && !k.civ0), long = k.thobe || k.cut === "perahan";
    m.cut(0.2);
    m.cap(p, -24, -7.5, 6, 9, -24, 7.5, 6, 9, 2, 0.8);
    if (!long) m.cap(p, -27, -8, 5, 8, -32, -9, 5, 7.6, 2, 0.8).cap(p, -27, 8, 5, 8, -32, 9, 5, 7.6, 2, 0.8);
    m.folds(p, 1, 1.2, 11, 3.2);
    m.cut(0.1);
    const b = us && vest ? tan : c, w = long ? 1.4 : 0;
    m.cap(b, 14, -12.5, 8, 9.5 + w, 14, 12.5, 8, 9.5 + w, 0, 0.8).ball(b, 4, 0, 6, 23, 18.5 + w, 12.5, 0, 4).ball(b, -14, 0, 5, 14, 16.5 + w, 10, 0, 4);
    if (long) m.pad(b, -23, 0, 14.6, 24, 37, { bv: 5, rd: 6, k: 3 });
    m.folds(b, long ? 1.6 : 1.1, 0.15, 15, 3.8, (x, y) => x < 0 ? 1 : 0.5);
    m.cap(sk, 21, 0, 9, 5.6, 28, 0, 9, 5.4, 0, 0.8);
    m.cap(us && vest ? tan : c, 19.6, -5, 11, 3, 19.6, 5, 11, 3, 1, 0.8);
    if (!long || up) {
      const bl = m.mat(us ? "#8b7a58" : "#33291e", 0.06);
      if (!long) {
        m.band(bl, [[-19.6, -18], [-20.2, 0], [-19.6, 18]], 3.2, 0.5);
        if (up) m.pad(m.mat("#6e6a5a", 0.5), -20.2, 0, 18.4, 3.2, 3.6, { bv: 0.3, rd: 0.4 });
      }
    }
    if (up && !gear) {
      m.line([[17, 0], [long ? 2 : -18, 0]], 0.6, -0.5, 0.66);
      if (!long) for (const s of [-1, 1]) m.pad(b, 8, s * 8, 18.6, 9, 9, { bv: 0.6, rd: 1, cy: 1.4 });
    }
    if (k.vestc && !k.woman && !us) {
      const v = m.mat(k.vestc, 0.04, 1);
      m.cut();
      if (up) for (const s of [-1, 1]) m.pad(v, 0, s * 11.4, 18.2, 38, 12, { bv: 1.6, rd: 3, cy: 2.6 });
      else m.pad(v, 0, 0, 18.8, 38, 32, { bv: 2, rd: 5, cy: 4 });
      m.folds(v, 0.7, 0.2, 14, 4);
    }
    if (gear && us) {
      const z = 21;
      m.cut(0.05);
      for (const s of [-1, 1]) {
        m.pad(g, 0, s * 15.6, 15.6, 17, 7, { bv: 1.6, rd: 2 });
        m.molle(web, 0, s * 15.8, 15, 6);
        m.cut();
        m.pad(g, 17, s * 9.4, z, 15, 6.6, { bv: 1.3, rd: 2, cx: 1.6 });
      }
      m.cut(0.02);
      m.pad(g, 3, 0, z + 1, 32, 26.5, { bv: 2, rd: 4.2, cy: 1.6 });
      m.molle(web, 7.6, 0, 20, 21);
      if (up) {
        m.pad(blk, 14.4, 0, z + 1.8, 2.4, 11, { bv: 0.3, rd: 0.4 });
        m.cut();
        pouch(m, g, 9.4, 3.6, z + 2.4, 6.4, 11.6, { side: -1 });
        for (const y of [-8.8, 0, 8.8]) {
          m.cut();
          if (k.role === "mg") {
            if (y) pouch(m, g, -5.4, y * 0.86, z + 5, 13.4, 14, { side: -1, bv: 2 });
            continue;
          }
          const q = !k.u && r.chance(0.3) ? "#8d7c5b" : "#3b3e3d";
          magTop(m, 1.2, y, z + 3.6, 6, 6.2, q);
          m.pad(g, -5.4, y, z + 4.4, 12.4, 8.2, { bv: 1.4, rd: 1.4 });
          m.band(blk, [[-0.6, y], [2.8, y]], 0.8, 0.6);
          m.molle(web, -5.4, y, 9, 6.8);
        }
        if (k.bando) {
          const o = m.mat("#4c5238", 0.15), a = m.mat("#b08d3e", 0.35);
          for (let i = 0; i < 5; i++) {
            m.ball(o, 11 - i * 4.6, -14.4, z, 2.3, 2.3, 2);
            m.ball(a, 12.2 - i * 4.6, -14.4, z + 0.8, 1.9, 1.7, 2);
          }
        }
        radio(m, 8, 15.6, z, 1, 0);
        m.tube(blk, [[9, 14, z + 2], [16, 8, z + 3], [12, 5, z + 4]], 0.45);
      } else {
        m.band(web, [[16.4, -3], [18.6, 0], [16.4, 3]], 2.2, 1.2);
        if (k.medpack || k.ammopack || k.pack) {
          m.cut();
          m.pad(g, 1, 0, z + 9, 36, 27, { bv: 4.4, rd: 5.4, cy: 1.4 });
          m.cut();
          m.pad(g, -5, 0, z + 13, 20, 21, { bv: 3, rd: 4 });
          m.molle(web, -5, 0, 17, 18);
          zip(m, [[14, -10], [15.4, 0], [14, 10]]);
          for (const s of [-1, 1]) m.band(blk, [[18, s * 7.6], [-17, s * 7.6]], 1.9, 0.35);
          if (k.medpack) {
            const cr = m.mat("#7c2f29"), wh = m.mat("#c3b99f");
            m.pad(wh, 10, 0, z + 11, 8, 8, { bv: 0.3, rd: 0.8 }).pad(cr, 10, 0, z + 11.3, 6, 2, { bv: 0.1, rd: 0.2 }).pad(cr, 10, 0, z + 11.3, 2, 6, { bv: 0.1, rd: 0.2 });
          }
        } else if (k.u) {
          m.cut();
          letrero(m, k, 7, z + 4, 21, 6.4);
        } else {
          m.cut();
          m.pad(g, 1, 0, z + 4, 26, 18, { bv: 2.6, rd: 4 });
          m.line([[13, -7], [13, 7]], 0.6, -0.4, 0.7);
        }
      }
    } else if (gear) {
      const z = 18.6, tog = "#a58a5c", st = m.mat(dim(k.rigc, 0.82));
      m.cut();
      if (up) {
        if (k.rigk === "canana") {
          const e = m.mat("#5a4028", 0.1), br = m.mat("#b08c45", 0.55);
          m.band(e, [[18, -11], [-12, 13]], 4.6, 0.8);
          for (let i = 0; i < 13; i++) {
            const t = i / 12, x = 16 - t * 26, y = -9.4 + t * 21;
            m.cap(br, x - 1.4, y - 1.3, 21.4 - Math.abs(y) * 0.12, 0.6, x + 1.4, y + 1.3, 21.4 - Math.abs(y) * 0.12, 0.5);
          }
        } else {
          const ch = k.rigk === "chicom", L = ch ? [-7.6, 0, 7.6] : k.rigk === "lifchik" ? [-9.6, -3.2, 3.2, 9.6] : [-8.2, 0, 8.2];
          if (!ch && k.rigk !== "lifchik") m.pad(g, 4, 0, z + 0.4, 28, 26, { bv: 1.8, rd: 4, cy: 2 });
          for (const s of [-1, 1]) m.band(st, [[20, s * 8], [6, s * 10]], 2.8, 0.5);
          m.pad(g, -3, 0, z, 17, 31, { bv: 1.2, rd: 2, cy: 3 });
          for (const y of L) {
            m.cut();
            pouch(m, g, -3, y, z + 3, 17, ch ? 7.2 : 6.2, { side: 1, tog: ch ? tog : 0, bv: 1.6 });
          }
          if (ch) for (const y of [-13.4, 13.4]) {
            m.cut();
            pouch(m, g, -3.6, y, z + 0.6, 10, 4.8, { side: 1, tog });
          }
        }
      } else {
        if (/chicom|lifchik|canana/.test(k.rigk)) {
          m.band(st, [[19, -9], [-9, 12]], 2.8, 0.5).band(st, [[19, 9], [-9, -12]], 2.8, 0.5).band(st, [[-8, -18], [-8, 18]], 2.6, 0.4);
        } else {
          m.pad(g, 4, 0, z + 1.6, 30, 26, { bv: 1.8, rd: 4, cy: 2 });
          m.molle(st, 4, 0, 24, 20);
        }
        if (k.medpack || k.ammopack || k.pack) {
          const q = m.mat(k.packc || "#5d5640", 0.03, 1);
          m.cut();
          m.pad(q, 0, 0, z + 9, 34, 26, { bv: 4.6, rd: 6, cy: 1.6 });
          m.folds(q, 0.9, 0.3, 12, 4);
          m.pad(q, -6, 0, z + 12, 16, 17, { bv: 2.6, rd: 3 });
        }
      }
    }
    if (k.drape) {
      const s = m.mat(k.scarfk, 0, 1);
      m.cut(0.5);
      m.ball(s, 20, 0, 13, 8.4, 11.5, 8);
      m.cap(s, 16, 5, 19, 4.6, 2, 9, 18, 2.6, 1, 0.5);
      m.folds(s, 1.4, 0.8, 10, 2.8);
    }
    return m.bake({ dirt: us ? 0.3 : 0.4, floor: 0 });
  }
  var B0 = ["u", "camo", "cloth", "cloth2", "gear", "skin", "role", "medpack", "ammopack", "bando", "pack", "packc", "cut", "thobe", "woman", "civ0", "vestc", "rigk", "rigc", "radio", "drape", "scarfk"];
  var H0 = ["u", "mask", "camo", "gear", "skin", "hairc", "look", "old", "scarfk", "hat", "capc", "beard", "hair", "helm"];
  var A0 = ["u", "camo", "cloth", "skin", "cut", "thobe", "roll"];
  var L0 = ["u", "camo", "cloth2", "cut", "thobe", "cargo"];
  var DEP = { torso: B0, lie: B0, head: H0, face: H0, nape: H0, armUp: A0, armLo: A0, hand: ["u", "camo", "glove", "gloved", "skin"], thigh: L0, shin: L0, hips: L0, boot: ["u", "camo", "shoe", "boot", "skin"], skirt: ["cloth", "thobe"], nvg: [], load: [] };
  var MAKE = { armUp, armLo, hand, thigh, shin, boot };
  var keyOf = (k, n) => n + "|" + DEP[n.split(":")[0]].map((q) => k[q] || "").join("|");
  function cut(k, n, key = keyOf(k, n)) {
    const [p, a, b] = n.split(":");
    let h = 7;
    for (let i = key.indexOf("|"); i < key.length; i++) h = Math.imul(h, 31) + key.charCodeAt(i) >>> 0;
    const d = h % 997 + 1, us = US(k);
    return p === "torso" ? us ? torsoUS(k, a === "1", d) : k.woman ? torsoF(k, d) : torsoIR(k, a === "1", d) : p === "head" ? us || a === "helmet" && !k.helm ? headUS(us ? k : Object.assign({}, k, { gear: "ocp", look: 0 }), a === "helmet", d) : headIR(k, a, d) : p === "face" ? faceUp(k, a, d, us) : p === "nape" ? nape(k, a, d) : p === "lie" ? lie(k, a === "1", b === "1", d) : MAKE[p] ? MAKE[p](k, a === "R", d) : p === "hips" ? hips(k, d) : p === "nvg" ? nvgArt(a === "1") : p === "load" ? loadArt(a) : skirt(k, d);
  }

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
  var GP = {
    m4: { nw: 0.9, crack: 3200, body: [[640, 1.2, 1], [1450, 1.1, 0.75], [3e3, 0.9, 0.45]], tau: 0.03, drive: 2.6, th: [150, 52], thT: 0.07, thG: 0.85, sz: 0.55, mech: [2150, 3650, 5300, 7600], mdel: 0.024, mg: 0.05, tail: 0.32, len: 1, dl: 950 },
    akm: { nw: 1.2, crack: 2300, body: [[430, 1.3, 1], [1050, 1.1, 0.8], [2300, 0.9, 0.5]], tau: 0.044, drive: 3.2, th: [118, 40], thT: 0.09, thG: 1.15, sz: 0.4, mech: [1500, 2750, 4150, 6300], mdel: 0.03, mg: 0.07, tail: 0.42, len: 1.15, dl: 750 },
    ak74: { nw: 1, crack: 2900, body: [[560, 1.2, 1], [1300, 1.1, 0.78], [2750, 0.9, 0.5]], tau: 0.037, drive: 2.9, th: [130, 46], thT: 0.08, thG: 1, sz: 0.5, mech: [1650, 2900, 4300, 6600], mdel: 0.029, mg: 0.065, tail: 0.38, len: 1.1, dl: 850 },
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
  function dark(a, sr, f0, f1, tau) {
    let y = 0, z = 0, k = 0;
    for (let i = 0; i < a.length; i++) {
      if (i % 32 === 0) k = 1 - Math.exp(-2 * Math.PI * Math.min(sr * 0.45, f1 + (f0 - f1) * Math.exp(-i / sr / tau)) / sr);
      y += (a[i] - y) * k;
      z += (y - z) * k;
      a[i] = z;
    }
    return a;
  }
  function gunBody(sr, r, p, n) {
    const a = f32(n), m = 0.5 * sr | 0, body = pink(m, r);
    add(body, white(m, r), 0, 0.22);
    for (const [f, q, g] of p.body) filt(body, "peak", f * r.range(0.94, 1.06), q, sr, 9 * g);
    filt(body, "hp", p.th[0] * 0.8, 0.6, sr);
    const t1 = p.tau * r.range(0.9, 1.12), t2 = t1 * 4.2;
    for (let i = 0; i < m; i++) {
      const t = i / sr;
      body[i] *= Math.min(1, t / 4e-4) * (0.82 * Math.exp(-t / t1) + 0.18 * Math.exp(-t / t2));
    }
    sat(norm(body, 1), p.drive);
    dark(body, sr, 15e3, p.body[0][0] * 1.5, t1 * 2.1);
    norm(body, 1);
    add(a, body, 5e-4 * sr, 0.95);
    const sz = white(0.07 * sr | 0, r);
    filt(sz, "hp", 5200, 0.7, sr);
    env(sz, sr, 2e-4, 9e-3);
    add(a, sz, 6e-4 * sr, p.sz * 0.7);
    const tl = pink(n, r);
    filt(tl, "hp", 85, 0.6, sr);
    env(tl, sr, 0.012, p.tail * 0.9);
    am(tl, sr, 9, 0.35, r, 0.5);
    dark(tl, sr, 3200, 260, p.tail * 0.7);
    norm(tl, 1);
    add(a, tl, 6e-3 * sr, 0.13);
    return a;
  }
  function gunClose(sr, r, p) {
    const n = (p.len + 0.35) * sr | 0, core = gunCore(sr, r, p, n), L = gunBody(sr, r, p, n), R2 = gunBody(sr, r, p, n);
    add(L, core);
    add(R2, core);
    const src = f32(0.11 * sr | 0);
    for (let i = 0; i < src.length; i++) src[i] = (L[i] + R2[i]) * 0.5;
    env(src, sr, 1e-4, 0.045);
    {
      const g2 = Float32Array.from(src);
      filt(g2, "lp", 3e3, 0.7, sr);
      const at = r.range(45e-4, 8e-3);
      add(L, g2, at * sr, 0.24);
      add(R2, g2, (at + r.range(0, 15e-4)) * sr, 0.24);
    }
    let t = r.range(0.034, 0.05), g = 0.17;
    for (let k = 0; k < 7; k++) {
      const e = Float32Array.from(src);
      filt(e, "lp", 2600 / (1 + k * 0.55), 0.6, sr);
      filt(e, "hp", 130, 0.6, sr);
      const q = r.next();
      add(L, e, t * sr, g * (0.3 + q * 0.7));
      add(R2, e, (t + r.range(0, 4e-3)) * sr, g * (1 - q * 0.7));
      t *= r.range(1.4, 1.75);
      g *= 0.74;
    }
    for (const ch of [L, R2]) filt(ch, "hp", 32, 0.7, sr);
    normPair(L, R2, 0.97);
    fade(L, sr, 0, 0.16);
    fade(R2, sr, 0, 0.16);
    return [L, R2];
  }
  var FARP = { g19: { f: 470, t: 0.014, low: 0.15, tail: 0.5, snap: 0.75 }, m4: { f: 345, t: 0.02, low: 0.35, tail: 0.85, snap: 1 }, m249: { f: 255, t: 0.03, low: 0.7, tail: 1.2, snap: 1.15 }, ak74: { f: 300, t: 0.024, low: 0.45, tail: 0.95, snap: 0.9 }, akm: { f: 225, t: 0.032, low: 0.75, tail: 1.15, snap: 0.65 }, pkm: { f: 180, t: 0.038, low: 1, tail: 1.5, snap: 0.7 }, m1014: { f: 135, t: 0.05, low: 1.2, tail: 1.1, snap: 0.2 }, dshk: { f: 88, t: 0.075, low: 1.9, tail: 2.3, snap: 0.45 } };
  function gunDistant(sr, r, c, lejos) {
    const n = (lejos ? 1.4 : 1) * sr * (0.9 + c.tail) | 0, a = f32(n), f = c.f * r.range(0.95, 1.05) * (lejos ? 0.82 : 1), top = f * (lejos ? 3.2 : 8);
    const w = nwave(n, sr, 380 / f * (lejos ? 1.5 : 1), 1, 8e-4);
    filt(w, "lp", top, 0.7, sr);
    add(a, w, 0, 1.1);
    const m = 0.4 * sr | 0;
    const b = pink(m, r);
    filt(b, "bp", f, 1.1, sr);
    env(b, sr, lejos ? 4e-3 : 12e-4, c.t * (lejos ? 1.7 : 1.2));
    sat(b, 1.8);
    filt(b, "lp", top, 0.7, sr);
    add(a, b, 0, 1.5);
    if (!lejos && c.snap > 0) {
      const k = white(0.02 * sr | 0, r);
      filt(k, "bp", 1500 + 1900 * c.snap, 0.8, sr);
      env(k, sr, 3e-4, 28e-4);
      add(a, k, 0, 0.42 * c.snap);
    }
    add(a, sweep(n, sr, f * 1.05, f * 0.5, c.t * 2.2, c.low * 0.45, 2e-3));
    const g0 = Float32Array.from(a.subarray(0, 0.12 * sr | 0));
    add(a, g0, r.range(4e-3, 0.011) * sr, 0.45);
    const L = Float32Array.from(a), R2 = Float32Array.from(a);
    for (const ch of [L, R2]) {
      const q = pink(n, r);
      filt(q, "lp", f * (lejos ? 1.7 : 2.8), 0.6, sr);
      filt(q, "hp", f * 0.45, 0.7, sr);
      env(q, sr, lejos ? 0.05 : 0.018, c.tail * (lejos ? 0.5 : 0.34));
      am(q, sr, 4.5, 0.55, r, 0.5);
      add(ch, q, 0.012 * sr, (lejos ? 1.7 : 0.8) * (0.6 + c.low * 0.35));
    }
    const e0 = Float32Array.from(a.subarray(0, 0.3 * sr | 0));
    let t = r.range(0.09, 0.2), g = lejos ? 0.62 : 0.4;
    for (let k = 0; k < (lejos ? 7 : 5); k++) {
      const e = Float32Array.from(e0);
      filt(e, "lp", top / (1.6 + k * 0.6), 0.6, sr);
      const s = r.next();
      add(L, e, t * sr, g * (0.35 + s * 0.65));
      add(R2, e, (t + r.range(0, 0.012)) * sr, g * (1 - s * 0.65));
      t += r.range(0.08, 0.3) * (0.7 + c.tail * 0.35);
      g *= 0.7;
    }
    for (const ch of [L, R2]) {
      filt(ch, "hp", Math.max(48, f * 0.42), 0.7, sr);
      let mx = 0;
      for (const v of ch) mx = Math.max(mx, Math.abs(v));
      for (let i = 0; i < n; i++) ch[i] = Math.tanh(ch[i] / mx * 1.9);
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
  var DULL = { concrete: [-5, 0.17], plaster: [-6, 0.15], brick: [-5, 0.17], asphalt: [-5, 0.17], adobe: [-7, 0.4], sandbag: [-8, 0.5], sand: [-7, 0.3], dirt: [-6, 0.35], wood: [-3, 0.25], flesh: [-6, 0.3], tile: [-3, 0.08] };
  function impact(kind, sr, r) {
    if (kind === "water") return splash(sr, r, 1);
    const a = impact0(kind, sr, r), q = DULL[kind];
    if (!q) return a;
    const c = Array.isArray(a) ? a : [a];
    for (const x of c) {
      filt(x, "hs", 5200, 0.7, sr, q[0]);
      add(x, sweep(x.length, sr, r.range(150, 190), 66, 0.026, q[1], 6e-4));
      norm(x, 0.93);
    }
    return a;
  }
  function splash(sr, r, big) {
    const n = (big ? 0.95 : 0.5) * sr | 0, a = f32(n), b = pink(0.3 * sr | 0, r);
    env(b, sr, 4e-3, big ? 0.07 : 0.045);
    dark(b, sr, 7e3, 700, 0.09);
    add(a, norm(b, 1), 0, 0.8);
    add(a, sweep(n, sr, 210, 80, 0.035, big ? 0.7 : 0.4, 1e-3));
    for (let k = 0; k < (big ? 26 : 14); k++) {
      const f0 = r.range(500, 2100), d = r.range(0.012, 0.04), m = d * 4 * sr | 0, at = (0.02 + r.next() ** 1.6 * (big ? 0.6 : 0.3)) * sr | 0, g = r.range(0.04, 0.2);
      let ph = 0;
      for (let i = 0; i < m && at + i < n; i++) {
        const t = i / sr;
        ph += f0 * (1 + t / d * 0.35) / sr;
        a[at + i] += Math.sin(6.2832 * ph) * Math.exp(-t / d) * g * Math.min(1, i / 40);
      }
    }
    add(a, grains(n, sr, r, big ? 60 : 24, 0.03, big ? 0.7 : 0.3, "exp", () => grain(sr, r, r.range(2e-3, 6e-3), r.range(2200, 6500), 1.4, r.range(0.03, 0.16))));
    return fade(norm(a, 0.88), sr, 5e-4, 0.08);
  }
  function impact0(kind, sr, r) {
    const n = 0.9 * sr | 0;
    let a;
    const crackP = (f, g) => burst(sr, r, 6e-3 * sr | 0, "hp", f, 0.8, 1e-4, 12e-4, g);
    switch (kind) {
      case "concrete":
      case "plaster":
      case "brick":
      case "asphalt": {
        const P2 = { concrete: [2600, 1150, 260, 55, 0.45, 2200, 7e3, 0.08], plaster: [2200, 950, 230, 60, 0.55, 1800, 6e3, 0.16], brick: [2300, 900, 220, 45, 0.4, 1600, 5500, 0.1], asphalt: [3e3, 1500, 240, 30, 0.3, 2500, 7500, 0.05] }[kind];
        a = mixAll(n, [[nwave(n, sr, 0.25, 0.6), 0, 1], crackP(P2[0], 1), burst(sr, r, 0.05 * sr | 0, "bp", P2[1] * r.range(0.9, 1.1), 1.1, 5e-4, 0.012, 1.1), burst(sr, r, 0.09 * sr | 0, "lp", P2[2], 0.8, 1e-3, 0.025, 1.2), [DEB(sr, r, n, P2[3], P2[4], P2[5], P2[6]), 0, 1], burst(sr, r, 0.5 * sr | 0, "hp", 3500, 0.7, 0.01, 0.12, P2[7], 4e-3)]);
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
      default:
        a = mixAll(n, [crackP(2500, 1), burst(sr, r, 0.05 * sr | 0, "bp", 1100, 1, 5e-4, 0.015, 1)]);
    }
    return fade(norm(a, 0.95), sr, 0, 0.06);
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
    const T4 = (d) => f32(d * sr | 0), thud = (f, tau, g) => burst(sr, r, 0.15 * sr | 0, "lp", f, 0.8, 1e-3, tau, g)[0];
    switch (key) {
      case "selector":
        return seq(sr, 0.2, [[clk(sr, r, 3200, 0.01), 0, 1], [clk(sr, r, 3400, 0.01), 0.06, 0.7]]);
      case "switch":
        return seq(sr, 0.45, [[friction(sr, r, 0.25, 1500, 2600, 0.8), 0, 0.6], [clk(sr, r, 1600, 0.03), 0.28, 0.8]]);
      case "nvg_on":
      case "nvg_off": {
        const n = 0.5 * sr | 0, a = T4(0.5), up = key === "nvg_on";
        add(a, clk(sr, r, 1900, 0.012), 0, 0.8);
        add(a, clk(sr, r, 2600, 0.02), 0.05 * sr, 1);
        const w = sweep(n, sr, up ? 5200 : 8600, up ? 9200 : 3800, 0.22, 0.07, up ? 0.07 : 0.02);
        add(a, w);
        return fade(norm(a, 0.8), sr, 5e-4, 0.15);
      }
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
      case "crate_break":
        return seq(sr, 0.9, [[burst(sr, r, 0.05 * sr | 0, "bp", 1200, 1, 2e-4, 0.02, 1.5)[0], 0, 1], [modal(f32(0.4 * sr | 0), sr, rndModes(r, 8, 150, 900, 0.03, 0.08, 0.5, 1), r), 0, 2], [DEB(sr, r, 0.8 * sr | 0, 50, 0.6, 900, 3500, 1), 0, 1]]);
      case "magdrop":
        return seq(sr, 0.5, [[clk(sr, r, 1200, 0.04), 0, 1], [thud(400, 0.02, 0.8), 0, 1], [clk(sr, r, 1500, 0.03), 0.09, 0.5], [clk(sr, r, 1800, 0.02), 0.15, 0.25]]);
      case "bodyfall":
        return seq(sr, 1, [[thud(150, 0.12, 2), 0, 1], [sweep(f32(0.3 * sr | 0), sr, 70, 45, 0.1, 1), 0, 1], [DEB(sr, r, 0.7 * sr | 0, 25, 0.4, 1500, 5e3, 1), 0.04, 1], [thud(220, 0.05, 0.8), 0.22, 1]]);
      case "weapondrop":
        return seq(sr, 0.8, [[modal(f32(0.5 * sr | 0), sr, rndModes(r, 10, 700, 3200, 0.03, 0.12, 0.4, 1), r), 0, 1.5], [thud(300, 0.02, 0.8), 0, 1], [modal(f32(0.4 * sr | 0), sr, rndModes(r, 6, 900, 3e3, 0.02, 0.08, 0.4, 1), r), 0.12, 0.8]]);
      case "hurt":
        return seq(sr, 0.6, [[thud(120, 0.1, 2.2), 0, 1], [sweep(f32(0.4 * sr | 0), sr, 60, 40, 0.15, 1.2), 0, 1]]);
      case "heartbeat":
        return seq(sr, 0.6, [[sweep(f32(0.25 * sr | 0), sr, 58, 40, 0.06, 1), 0, 1], [sweep(f32(0.25 * sr | 0), sr, 50, 36, 0.05, 0.6), 0.18, 1]]);
      // respiración por la boca: aire turbulento (ruido rosado) que resuena en la garganta y la boca abierta. Al inspirar suena más agudo, crece y se
      // corta; al soltar, más grave, sale de golpe y se apaga despacio. Lo que la hace humana es que nunca es pareja: el flujo tiembla
      case "breath_in":
      case "breath_out": {
        const inn = key === "breath_in", T5 = inn ? r.range(0.62, 0.85) : r.range(0.75, 1.05), n = T5 * sr | 0, a = pink(n, r), out = f32(n), k = r.range(0.92, 1.1), F = inn ? [[430, 1.6, 0.35], [1350, 2.2, 0.8], [2500, 2.4, 0.75], [3900, 2, 0.32]] : [[520, 1.4, 0.9], [1080, 2, 0.8], [2250, 2.4, 0.4], [3300, 2, 0.16]];
        for (const [fr, q, g] of F) {
          const b = new Biquad("bp", fr * k, q, sr);
          for (let i = 0; i < n; i++) {
            if (i % 128 === 0) b.set("bp", fr * k * (inn ? 0.9 + 0.22 * i / n : 1.08 - 0.2 * i / n), q, sr);
            out[i] += b.p(a[i]) * g;
          }
        }
        let w = 0, wt = 0;
        for (let i = 0; i < n; i++) {
          const u = i / n, e = inn ? Math.sin(Math.min(1, u / 0.62) * Math.PI / 2) ** 1.7 * (u > 0.62 ? Math.cos((u - 0.62) / 0.38 * Math.PI / 2) ** 1.3 : 1) : Math.min(1, u / 0.13) ** 1.2 * Math.exp(-Math.max(0, u - 0.13) * 3.1) * (1 - u) ** 0.6;
          if (i % 700 === 0) wt = r.next() * 2 - 1;
          w += (wt - w) * 12e-4;
          out[i] *= e * (1 + 0.32 * w);
        }
        filt(out, "hp", 190, 0.7, sr);
        filt(out, "lp", inn ? 6200 : 4300, 0.6, sr);
        return fade(norm(out, 0.6), sr, 0.03, 0.08);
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
    const plan2 = PLANS[kind].map((s) => [s[0], s[1], s[2] * r.range(0.85, 1.2), s[3]]), shout = kind === "alert" || kind === "callout" || kind === "reload";
    const total = plan2.reduce((t2, s) => t2 + s[2] + (s[0] ? 0.05 : 0), 0) + 0.25, n = total * sr | 0, a = f32(n);
    const F = [new Biquad("bp", 700, 7, sr), new Biquad("bp", 1100, 9, sr), new Biquad("bp", 2400, 12, sr)];
    let t = 0.03, ph = 0, prevV = VOW[plan2[0][1]];
    for (const [c, v, dur, fc] of plan2) {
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
          for (let k = 0; k < 3; k++) F[k].set("bp", prevV[k] + (V2[k] - prevV[k]) * w, [7, 9, 12][k], sr);
        }
        const e = Math.min(1, i / (0.015 * sr)) * Math.min(1, (m - i) / (0.035 * sr));
        a[s + i] += (F[0].p(src) * 1 + F[1].p(src) * 0.7 + F[2].p(src) * 0.45) * e * (c === "r" && u < 0.3 ? 0.6 + 0.4 * Math.sin(i / sr * 2 * Math.PI * 26) : 1);
      }
      prevV = V2;
      t += dur;
    }
    if (shout) sat(a, 1.8);
    filt(a, "hp", 140, 0.7, sr);
    filt(a, "peak", 2800, 1, sr, 4);
    return fade(norm(a, 0.9), sr, 5e-3, 0.05);
  }
  function radio2(sr, r) {
    const a = f32(0.75 * sr | 0), q = squelch(sr, r);
    add(a, q);
    add(a, squelch(sr, r), 0.4 * sr, 0.7);
    const h = white(0.36 * sr | 0, r);
    filt(h, "bp", 2100, 0.8, sr);
    am(h, sr, 16, 0.5, r, 0.5);
    add(a, h, 0.1 * sr, 0.05);
    return fade(norm(a, 0.7), sr, 1e-3, 0.05);
  }
  function windLoop(sr, r) {
    return [0, 1].map(() => {
      const a = pink(Math.round(9 * sr), r);
      filt(a, "hp", 70, 0.6, sr);
      filt(a, "lp", 1400, 0.5, sr);
      return norm(loopify(a, sr, 1), 0.7);
    });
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
    if (key === "plant" || key === "convoy") return warLoop(key, sr, r);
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
      const rr = brown(n, r);
      filt(rr, "lp", 350, 0.7, sr);
      am(rr, sr, 0.7, 0.5, r, 0.6);
      add(a, rr, 0, 1);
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
  function warLoop(key, sr, r) {
    const len = 5, n = len * sr | 0, a = f32(n), TP2 = 2 * Math.PI;
    const m = n + (0.25 * sr | 0), b = f32(m);
    if (key === "plant") {
      for (let i = 0; i < m; i++) {
        const t = i / sr;
        b[i] = Math.sin(TP2 * 50 * t) * 0.18 + Math.sin(TP2 * 100 * t + 0.6) * 0.16 + Math.sin(TP2 * 151 * t) * 0.05;
      }
      const nz = pink(m, r);
      filt(nz, "lp", 900, 0.7, sr);
      am(nz, sr, 6, 0.35, r);
      add(b, nz, 0, 0.55);
      for (let k = 0; k < 4; k++) {
        const h = 0.5 * sr | 0, q = brown(h, r);
        env(q, sr, 4e-3, 0.11);
        filt(q, "lp", 260, 1.1, sr);
        add(b, q, (k * 1.25 + 0.2) * sr, 2.6);
        const c = white(0.2 * sr | 0, r);
        env(c, sr, 2e-3, 0.05);
        filt(c, "bp", 1300 + r.range(-200, 200), 2, sr);
        add(b, c, (k * 1.25 + 0.27) * sr, 0.25);
      }
    } else {
      for (const [f0, g] of [[27, 0.5], [31, 0.42], [36.5, 0.34]]) {
        let ph = r.next(), dr = 0;
        for (let i = 0; i < m; i++) {
          if (i % 512 === 0) dr = dr * 0.96 + r.range(-0.012, 0.012);
          ph += f0 * (1 + dr) / sr;
          const p = ph % 1;
          b[i] += Math.exp(-p * 6) * Math.sin(TP2 * ph * 3) * g + Math.sin(TP2 * ph) * g * 0.7;
        }
      }
      const nz = brown(m, r);
      filt(nz, "lp", 420, 0.7, sr);
      am(nz, sr, 1.1, 0.4, r, 0.5);
      add(b, nz, 0, 1.1);
      const ty = pink(m, r);
      filt(ty, "bp", 1200, 0.5, sr);
      am(ty, sr, 0.8, 0.4, r, 0.6);
      add(b, ty, 0, 0.16);
    }
    return norm(loopify(b, sr), 0.75);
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
    const n = 4.4 * sr | 0, ch = [], hit2 = f32(n);
    add(hit2, nwave(n, sr, 2.8 + r.range(0, 0.6), 1, 0));
    add(hit2, sweep(n, sr, 118, 27, 0.4, 1.3, 1e-3));
    add(hit2, sweep(n, sr, 64, 34, 0.75, 0.6, 4e-3));
    for (let c = 0; c < 2; c++) {
      const a = Float32Array.from(hit2), b = white(0.9 * sr | 0, r);
      add(b, pink(b.length, r), 0, 1.2);
      for (let i = 0; i < b.length; i++) {
        const t2 = i / sr;
        b[i] *= Math.min(1, t2 / 6e-4) * (0.75 * Math.exp(-t2 / 0.075) + 0.25 * Math.exp(-t2 / 0.3));
      }
      sat(norm(b, 1), 4.2);
      dark(b, sr, 13e3, 320, 0.13);
      add(a, norm(b, 1), 0, 1);
      const fire = pink(1.8 * sr | 0, r);
      env(fire, sr, 0.03, 0.42);
      am(fire, sr, 14, 0.5, r, 0.6);
      dark(fire, sr, 2400, 260, 0.5);
      add(a, norm(fire, 1), 0.02 * sr, 0.5);
      const rum = brown(n, r);
      filt(rum, "lp", 170, 0.7, sr);
      env(rum, sr, 0.05, 1.5);
      am(rum, sr, 2.2, 0.5, r, 0.5);
      add(a, norm(rum, 1), 0, 0.42);
      add(a, DEB(sr, r, n, 60, 1.7, 1500, 5200, 0.42), (0.28 + r.range(0, 0.1)) * sr, 1);
      add(a, DEB(sr, r, n, 34, 2.4, 260, 1100, 1), (0.5 + r.range(0, 0.12)) * sr, 1);
      for (let k = 0; k < 5; k++) add(a, sweep(0.2 * sr | 0, sr, r.range(130, 190), 70, 0.03, r.range(0.08, 0.2)), r.range(0.7, 2.2) * sr, 1);
      let t = r.range(0.11, 0.16), g = 0.26;
      const e0 = Float32Array.from(a.subarray(0, 0.35 * sr | 0));
      fade(e0, sr, 0, 0.12);
      for (let k = 0; k < 5; k++) {
        const e = Float32Array.from(e0);
        filt(e, "lp", 1500 / (1 + k * 0.6), 0.6, sr);
        add(a, e, t * sr, g);
        t *= r.range(1.5, 1.9);
        g *= 0.68;
      }
      filt(a, "hp", 24, 0.7, sr);
      ch.push(a);
    }
    normPair(ch[0], ch[1], 0.98);
    for (const c of ch) {
      fade(c, sr, 0, 0.6);
    }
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
  function mortFire(sr, r) {
    const n = 1.1 * sr | 0, a = f32(n);
    add(a, sweep(n, sr, 165 * r.range(0.96, 1.04), 48, 0.1, 1.25, 4e-3));
    const b = burst(sr, r, 0.14 * sr | 0, "bp", 620, 0.9, 4e-4, 0.028, 1)[0];
    add(a, b, 4e-3 * sr, 0.9);
    add(a, modal(n, sr, [{ f: 236 * r.range(0.98, 1.02), d: 0.16, a: 0.5 }, { f: 471, d: 0.1, a: 0.26 }, { f: 905, d: 0.05, a: 0.14 }], r), 4e-3 * sr);
    add(a, clk(sr, r, 1500, 0.02, 0.4), 0);
    const e = pink(0.5 * sr | 0, r);
    filt(e, "lp", 700, 0.7, sr);
    env(e, sr, 0.01, 0.12);
    add(a, e, 0.02 * sr, 0.35);
    sat(a, 1.7);
    return fade(norm(a, 0.95), sr, 5e-4, 0.2);
  }
  function mortWhistle(sr, r) {
    const L = 1.45, n = L * sr | 0, a = f32(n), w = white(n, r), bq = new Biquad("bp", 1500, 14, sr), f0 = r.range(1500, 1800), f1 = r.range(620, 760);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, f = f0 + (f1 - f0) * u * u;
      if (i % 64 === 0) bq.set("bp", f, 9, sr);
      ph += f / sr;
      const e = Math.pow(u, 2.4) * (1 - Math.pow(u, 40));
      a[i] = bq.p(w[i]) * 2.2 * e + Math.sin(ph * 6.2832) * 0.16 * e;
    }
    return fade(norm(a, 0.7), sr, 0.1, 0.02);
  }
  function mortPop(sr, r) {
    const n = 0.9 * sr | 0, a = f32(n);
    add(a, sweep(n, sr, 260, 90, 0.05, 0.8, 2e-3));
    const b = burst(sr, r, 0.4 * sr | 0, "bp", 1300, 0.7, 1e-3, 0.07, 1)[0];
    add(a, b, 0, 0.8);
    filt(a, "lp", 2600, 0.7, sr);
    return fade(norm(a, 0.8), sr, 1e-3, 0.2);
  }
  function mineFind(sr, r) {
    const n = 0.35 * sr | 0, a = f32(n);
    for (const t of [0, 0.13]) add(a, modal(n, sr, [{ f: 1180, d: 0.05, a: 0.5 }, { f: 2360, d: 0.02, a: 0.15 }], r), t * sr);
    return fade(norm(a, 0.6), sr, 2e-3, 0.05);
  }
  function chuteOpen(sr, r) {
    const n = 1.7 * sr | 0, a = f32(n), h = white(0.5 * sr | 0, r);
    filt(h, "bp", 2100, 0.7, sr);
    env(h, sr, 0.16, 0.12);
    add(a, h, 0, 0.4);
    const at = 0.42, b = pink(0.35 * sr | 0, r);
    env(b, sr, 2e-3, 0.05);
    dark(b, sr, 6e3, 400, 0.06);
    add(a, norm(b, 1), at * sr, 0.95);
    add(a, sweep(n, sr, 120, 55, 0.06, 0.8, at));
    const f = pink(1.1 * sr | 0, r);
    filt(f, "bp", 700, 0.6, sr);
    env(f, sr, 0.02, 0.32);
    am(f, sr, 21, 0.85, r, 0.4);
    add(a, norm(f, 1), (at + 0.05) * sr, 0.4);
    return fade(norm(a, 0.85), sr, 0.01, 0.2);
  }
  function chuteMan(sr, r) {
    const n = 1.6 * sr | 0, a = f32(n);
    for (const [t, g] of [[0, 1], [0.05, 0.7], [0.19, 0.55], [0.31, 0.35]]) {
      add(a, sweep(0.25 * sr | 0, sr, 130, 55, 0.035, g), t * sr);
      const b = pink(0.12 * sr | 0, r);
      env(b, sr, 1e-3, 0.025);
      filt(b, "lp", 1200, 0.7, sr);
      add(a, norm(b, 1), t * sr, g * 0.5);
    }
    add(a, friction(sr, r, 0.4, 700, 1500, 0.6), 0.08 * sr, 0.4);
    const c = pink(1.1 * sr | 0, r);
    filt(c, "bp", 900, 0.5, sr);
    env(c, sr, 0.25, 0.3);
    am(c, sr, 11, 0.7, r, 0.5);
    add(a, norm(c, 1), 0.35 * sr, 0.22);
    return fade(norm(a, 0.85), sr, 5e-4, 0.2);
  }
  function chuteBox(sr, r) {
    const n = 1.5 * sr | 0, a = f32(n);
    add(a, sweep(n, sr, 95, 38, 0.13, 1.2));
    const b = pink(0.4 * sr | 0, r);
    env(b, sr, 1e-3, 0.05);
    dark(b, sr, 5200, 300, 0.07);
    add(a, norm(b, 1), 0, 0.8);
    add(a, modal(n, sr, rndModes(r, 9, 120, 900, 0.03, 0.12, 0.4, 1), r), 0, 1.2);
    add(a, grains(n, sr, r, 22, 0.05, 0.6, "exp", () => grain(sr, r, r.range(4e-3, 0.012), r.range(500, 2600), 3, r.range(0.05, 0.3))));
    add(a, sweep(0.4 * sr | 0, sr, 80, 42, 0.07, 0.4), 0.24 * sr);
    return fade(norm(a, 0.92), sr, 5e-4, 0.15);
  }
  function planePass(sr, r) {
    const T4 = 15, n = T4 * sr | 0, v = 78, h = 130, tm = 7.2, L = f32(n), R2 = f32(n), br = pink(n, r), wh = white(n, r);
    let p1 = 0, p2 = 0, w = 0, y1 = 0, y2 = 0, z = 0, z2 = 0, k = 0, g = 0, pan = 0, f = 0;
    for (let i = 0; i < n; i++) {
      if (i % 64 === 0) {
        const t = i / sr - tm, x = v * t, d = Math.hypot(x, h), dop = 1 / (1 + v * x / d / 343);
        f = 68 * dop;
        g = (h / d) ** 1.25;
        k = 1 - Math.exp(-2 * Math.PI * (420 + 2700 * (h / d) ** 2) / sr);
        pan = clamp01(0.5 + 0.35 * Math.sin(Math.atan2(x, h)));
      }
      p1 += f / sr;
      p2 += f * 1.0125 / sr;
      w += 0.43 / sr;
      const beat = 0.75 + 0.25 * Math.sin(6.2832 * w), q = (u) => {
        const s2 = u % 1;
        return Math.exp(-s2 * 5) * Math.sin(6.2832 * u * 2) + 0.55 * Math.sin(6.2832 * u) + 0.2 * Math.sin(6.2832 * u * 3);
      }, s = (q(p1) + q(p2) * beat) * 0.42 + br[i] * 0.85 * (0.75 + 0.25 * Math.sin(6.2832 * p1));
      y1 += (s - y1) * k;
      y2 += (y1 - y2) * k;
      z += (wh[i] - z) * k;
      z2 = z - z2 * 0.2;
      const o = (y2 + z2 * 0.05) * g;
      L[i] = o * Math.sqrt(1 - pan);
      R2[i] = o * Math.sqrt(pan);
    }
    normPair(L, R2, 0.9);
    for (const c of [L, R2]) fade(c, sr, 1.6, 2.6);
    return [L, R2];
  }
  var clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  function squelch(sr, r) {
    const n = 0.26 * sr | 0, a = f32(n), h = white(0.13 * sr | 0, r);
    filt(h, "bp", 1900, 0.8, sr);
    env(h, sr, 2e-3, 0.045);
    add(a, h, 0.03 * sr, 0.4);
    add(a, clk(sr, r, 1700, 6e-3, 0.5));
    const f = 1180;
    for (let i = 0; i < 0.07 * sr; i++) a[(0.1 * sr | 0) + i] += Math.sin(6.2832 * f * i / sr) * 0.24 * Math.sin(Math.PI * i / (0.07 * sr));
    return fade(norm(a, 0.7), sr, 5e-4, 0.03);
  }
  var IRT = { small: [0.38, 6e3, 4e-3, 0.018, 10], medium: [0.7, 5e3, 6e-3, 0.03, 12], hall: [2.3, 4200, 0.02, 0.09, 14], alley: [1.15, 4500, 8e-3, 0.05, 18], street: [1.5, 3800, 0.03, 0.25, 8], open: [0.85, 2200, 0.05, 0.45, 5] };
  function ir(type, sr, r) {
    const [rt, bright, e0, e1, taps] = IRT[type], n = (rt * 1.3 + 0.1) * sr | 0, out = [f32(n), f32(n)];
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
        const t = i / sr, d = Math.exp(-6.9 * t / rt), c = Math.exp(-2 * Math.PI * (bright * Math.exp(-t / rt * 1.6) + 300) / sr);
        lp = late[i] * (1 - c) + lp * c;
        a[i] += lp * d * Math.min(1, i / Math.max(1, ls)) * 0.9;
      }
      filt(a, "lp", bright * 1.5, 0.7, sr);
      filt(a, "hp", type === "open" ? 120 : 60, 0.7, sr);
    }
    normPair(out[0], out[1], 0.6);
    return out;
  }
  function plan(sr) {
    const jobs = [];
    const J = (key, n, fn) => jobs.push([key, n, fn]);
    for (const w in GP) J("gun_" + w, 5, (r) => gunClose(sr, r, GP[w]));
    for (const w in FARP) if (w !== "pkm" && w !== "dshk") {
      J("gunm_" + w, 3, (r) => gunDistant(sr, r, FARP[w], false));
      J("gund_" + w, 3, (r) => gunDistant(sr, r, FARP[w], true));
    }
    J("crack", 6, (r) => crack(sr, r));
    J("whiz", 4, (r) => whiz(sr, r));
    J("ric", 6, (r) => ricochet(sr, r));
    for (const k of ["concrete", "plaster", "brick", "asphalt", "adobe", "sandbag", "metal", "metalDoor", "vehicle", "fence", "wood", "sand", "dirt", "tile", "flesh", "plate", "helmet", "fabric", "foliage", "plastic", "rubber", "cardboard", "water"]) J("imp_" + k, 4, (r) => impact(k, sr, r));
    J("chute_open", 3, (r) => chuteOpen(sr, r));
    J("chute_man", 3, (r) => chuteMan(sr, r));
    J("chute_box", 2, (r) => chuteBox(sr, r));
    J("plane", 1, (r) => planePass(sr, r));
    J("squelch", 3, (r) => squelch(sr, r));
    for (const k of ["selector", "switch", "flashlight", "nvg_on", "nvg_off", "bandage", "door_open", "door_close", "kick", "mdoor_open", "mdoor_close", "gate_open", "gate_close", "shutter_open", "shutter_close", "shutter_end", "latch", "crate_break", "magdrop", "bodyfall", "weapondrop", "hurt", "heartbeat"]) J(k, 2, (r) => foley(k, sr, r));
    J("breath_in", 6, (r) => foley("breath_in", sr, r));
    J("breath_out", 6, (r) => foley("breath_out", sr, r));
    J("radio", 5, (r) => radio2(sr, r));
    J("loop_wind", 1, (r) => windLoop(sr, r));
    for (const k of ["generator", "ac", "hum", "fire", "flap", "radio", "plant", "convoy"]) J("loop_" + k, 1, (r) => loopSound(k, sr, r));
    J("expl_close", 3, (r) => explClose(sr, r));
    J("expl_far", 2, (r) => explFar(sr, r));
    J("gl_launch", 3, (r) => glLaunch(sr, r));
    J("gren_bounce", 5, (r) => grenBounce(sr, r));
    J("gren_pin", 2, (r) => grenPin(sr, r));
    J("mort_fire", 3, (r) => mortFire(sr, r));
    J("mort_whistle", 3, (r) => mortWhistle(sr, r));
    J("mort_pop", 2, (r) => mortPop(sr, r));
    J("mine_find", 1, (r) => mineFind(sr, r));
    J("birds", 8, (r) => birds(sr, r));
    J("cricket", 4, (r) => cricket(sr, r));
    J("dog", 3, (r) => dog(sr, r));
    J("boom", 3, (r) => boom(sr, r));
    J("heli", 1, (r) => heli(sr, r));
    for (const t in IRT) J("ir_" + t, 1, (r) => ir(t, sr, r));
    return jobs;
  }
  var variants = ([key, n, fn]) => Array.from({ length: n }, (_, v) => fn(new RNG(key.length * 7919 + v * 104729 + 17)));
  var P = null;
  function makeSound(sr, key) {
    if (!P || P.sr !== sr) P = { sr, m: new Map(plan(sr).map((j) => [j[0], j])) };
    return variants(P.m.get(key));
  }

  // js/worker/genWorker.js
  var T3 = null;
  var diff = "veterano";
  onmessage = (e) => {
    const m = e.data;
    if (m.sound) {
      const L = makeSound(m.sr, m.sound);
      postMessage({ key: m.sound, L }, L.flat().map((a) => a.buffer));
      return;
    }
    if (m.piece) {
      const r = cut(m.k, m.piece, m.key);
      r.key = m.key;
      postMessage(r, [r.p.buffer]);
      return;
    }
    if (m.seed !== void 0) {
      T3 = m.kz ? new Karzhan() : new Territory(m.seed, m.size);
      diff = m.diff;
      return;
    }
    const t = performance.now(), p = genChunk(T3, m.key, diff);
    p.ms = performance.now() - t;
    postMessage(p, transferables(p));
  };
})();
