// Karzhán: región fija e inventada de 12,8 × 12,8 km. Es un Territory cuyas poblaciones, vías, ríos y relieve no salen de la semilla sino de
// karzhanData.js; las celdas de cada trozo las sigue haciendo genChunk(). Aquí están el relieve (altura, pendiente y roca), las huertas
// y las posiciones de la milicia alrededor de cada sector.
import { PLAZA } from './procgen.js';
import { Territory } from './territory.js';
import { CH_M } from './chunks.js';
import { RNG, fbm, vnoise, clamp } from '../core/util.js';
import D from './karzhanData.js';
export const KZ_SIZE = D.size, KZ_SEED = D.seed;
const INST = [null, 'base', 'depot', 'industry'], THEMES = { base: ['compound', 'checkpoint'], depot: ['industrial', 'park'], industry: ['industrial', 'gas'] };
const N = 256, CELL = 50; let HF = null;
const heights = () => { if (HF) return HF; const s = atob(D.h), a = new Float32Array(N * N), k = D.hm / 255; for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i) * k; return (HF = a); };
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const segd = (s, x, y) => { const dx = s[2] - s[0], dy = s[3] - s[1], t = clamp(((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - s[0] - dx * t, y - s[1] - dy * t); };
const boxd = (r, x, y) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
const hits = (a, b, m = 0) => a[0] - m < b[2] && b[0] - m < a[2] && a[1] - m < b[3] && b[1] - m < a[3];
export class Karzhan extends Territory {
  constructor() { super(D.seed, D.size); this.kz = true; this.name = D.name; this.start = { x: 3266, y: 1490, dir: 0, n: 'Base Falcon' }; }
  // ---------------------------------------------------------------- relieve
  // altura en metros (superficie cúbica: sin escalones entre muestras)
  height(x, y) {
    const F = heights(), u = x / CELL - 0.5, v = y / CELL - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, w = (t) => [(1 - t) ** 3 / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6], A = w(a), B = w(b); let h = 0;
    for (let q = 0; q < 4; q++) { const Y = clamp(j - 1 + q, 0, N - 1) * N; let r = 0; for (let p = 0; p < 4; p++) r += A[p] * F[Y + clamp(i - 1 + p, 0, N - 1)]; h += B[q] * r; } return h;
  }
  grad(x, y) { const e = 9; return [(this.height(x + e, y) - this.height(x - e, y)) / (2 * e), (this.height(x, y + e) - this.height(x, y - e)) / (2 * e)]; }
  slope(x, y) { const g = this.grad(x, y); return Math.hypot(g[0], g[1]); }
  // luz de ladera, de 0 a 1 (0,5 en llano), con el sol al noroeste
  shade(x, y, g = this.grad(x, y)) { return clamp(0.5 + (g[0] * 0.62 + g[1] * 0.62) * 0.95 - Math.hypot(g[0], g[1]) * 0.12, 0, 1); }
  // roca: metros que sale del suelo en un punto (0: se pisa). Franjas que siguen las curvas de nivel, con pasos entre ellas
  rock(x, y, s, h) {
    if (s === undefined) s = this.slope(x, y); const st = ss(0.2, 0.52, s); if (st <= 0.02) return 0; if (h === undefined) h = this.height(x, y);
    const lf = fbm(x * 0.011, y * 0.011, 3, 611), t = h / 24 + lf * 2.1, f = 1 - Math.abs(t - Math.floor(t) - 0.5) * 2, mf = fbm(x * 0.17, y * 0.17, 3, 77), gap = ss(0.56, 0.66, fbm(x * 0.021 + 40, y * 0.021, 2, 931)); // f: 1 en mitad de la franja
    const v = st * (ss(0.35, 0.9, f) * 0.95 + (mf - 0.5) * 1.5) - 0.42 - gap * 1.2; if (v <= 0) return 0; const k = this.clear(x, y); if (k <= 0) return 0;
    const q = (0.35 + v * 8.5) * (0.72 + 0.56 * vnoise(x * 0.55, y * 0.55, 13)) * k; return q < 0.3 ? 0 : Math.min(6.2, q);
  }
  // 0 donde no puede haber roca (vías, poblaciones, posiciones, huertas, río), 1 lejos de todo eso
  clear(x, y) {
    const d = this.road(x, y).d; if (d < 2.2) return 0; let k = ss(2.2, 8, d); const L = this.local(x, y); for (const r of L.sites) k = Math.min(k, ss(5, 16, boxd(r, x, y))); for (const p of L.posts) k = Math.min(k, ss(p.kind === 'redoubt' || p.kind === 'radio' ? 21 : 16, 30, Math.hypot(p.x - x, p.y - y)));
    for (const f of L.fields) k = Math.min(k, ss(1, 4, boxd(f.r, x, y))); for (const p of this.pads) k = Math.min(k, ss(4, 30, segd(p, x, y) - p[4])); return k > 0 ? Math.min(k, ss(3, 14, this.wadiD(x, y))) : 0;
  }
  // lo que hay cerca del trozo de un punto
  local(x, y) { const C = this.C, k = clamp(Math.floor(y / CH_M), 0, C - 1) * C + clamp(Math.floor(x / CH_M), 0, C - 1); let L = this.loc.get(k); if (L) return L; const X = (k % C) * CH_M, Y = ((k / C) | 0) * CH_M, B = [X, Y, X + CH_M, Y + CH_M]; L = { sites: this.sites.filter((s) => hits(s.r, B, 20)).map((s) => s.r), posts: this.posts ? this.posts.filter((p) => p.x > X - 32 && p.x < X + 96 && p.y > Y - 32 && p.y < Y + 96) : [], fields: (this.fields || []).filter((f) => hits(f.r, B, 6)) }; if (this.done) this.loc.set(k, L); return L; }
  // ---------------------------------------------------------------- poblaciones y sectores
  placeSites() {
    this.loc = new Map(); this.done = false; this.pads = D.pads; this.secs = D.secs.map(([t, n, x, y], i) => ({ id: i + 1, t, n, x, y, sites: [], posts: [] })); const cap = {};
    D.sites.forEach(([a, b, c, d, town, ay, sec, name, k], i) => { const inst = INST[k], S = sec ? this.secs[sec - 1] : null, s = { id: i + 1, kind: town ? 'town' : 'village', c: [a, b, c, d], r: [a * CH_M, b * CH_M, c * CH_M, d * CH_M], ay, sec, seed: Math.imul(D.seed ^ Math.imul(i + 11, 2654435761), 1597334677) >>> 0, name: S ? S.n : name, budget: town ? 24 : inst === 'base' ? 18 : inst ? 11 : sec ? 9 : 0 }; if (inst) { s.inst = inst; s.themes = THEMES[inst]; } this.sites.push(s); if (S) S.sites.push(s); void cap; });
    for (const S of this.secs) { S.r = S.sites.length ? S.sites.reduce((q, s) => [Math.min(q[0], s.r[0]), Math.min(q[1], s.r[1]), Math.max(q[2], s.r[2]), Math.max(q[3], s.r[3])], [1e9, 1e9, 0, 0]) : [S.x - 24, S.y - 24, S.x + 24, S.y + 24]; }
    // la plaza mayor de cada capital: junto a una avenida, en el lado que cae más cerca del centro. La construye world/procgen.js
    for (const S of this.secs) { if (S.t !== 'capital') continue; let b = null; for (const s of S.sites) { const w = s.r[2] - s.r[0], h = s.r[3] - s.r[1], x = Math.round(clamp(S.x - s.r[0], PLAZA[0] / 2 + 12, w - PLAZA[0] / 2 - 12)); for (const side of ['n', 's']) { if ((side === 'n' ? s.ay - 7.5 : h - s.ay - 7.5) < PLAZA[1] + 3) continue; const y = s.ay + (side === 'n' ? -1 : 1) * (7.5 + PLAZA[1] / 2), d = Math.hypot(s.r[0] + x - S.x, s.r[1] + y - S.y); if (!b || d < b.d) b = { d, s, x, side, y }; } } if (b) { b.s.plaza = { x: b.x, side: b.side }; S.pz = [b.s.r[0] + b.x, b.s.r[1] + b.y - (b.side === 's' ? 2 : -2)]; } }
  }
  secAt(x, y, m = 0) { let b = null, bd = 1e9; for (const S of this.secs) { const d = boxd(S.r, x, y); if (d <= m && d < bd) { bd = d; b = S; } } return b; }
  // ---------------------------------------------------------------- agua
  placeWadi() { this.wadis = [{ water: 1 }]; this.wnear = new Map(); this.water = D.water; for (const [w, P] of D.water) for (let i = 0; i + 3 < P.length; i += 2) { const s = [P[i], P[i + 1], P[i + 2], P[i + 3], w / 2], m = 90; for (let Y = Math.floor((Math.min(s[1], s[3]) - m) / CH_M); Y <= (Math.max(s[1], s[3]) + m) / CH_M; Y++) for (let X = Math.floor((Math.min(s[0], s[2]) - m) / CH_M); X <= (Math.max(s[0], s[2]) + m) / CH_M; X++) { const k = Y * this.C + X, L = this.wnear.get(k); if (L) L.push(s); else this.wnear.set(k, [s]); } } }
  wadiD(x, y) { const L = this.wnear.get(Math.floor(y / CH_M) * this.C + Math.floor(x / CH_M)); if (!L) return 1e9; let d = 1e9; for (const s of L) d = Math.min(d, segd(s, x, y) - s[4]); return d + (vnoise(x * 0.06, y * 0.06, 21) - 0.5) * 7; }
  // ---------------------------------------------------------------- vías
  buildRoads() {
    this.gn = 0; this.V = []; for (let i = 0; i < D.v.length; i += 2) this.V.push({ id: i / 2, x: D.v[i], y: D.v[i + 1], adj: [], fix: false }); for (const i of D.fix) this.V[i].fix = true;
    const at = (x, y) => this.V.find((v) => v.fix && Math.abs(v.x - x) < 0.2 && Math.abs(v.y - y) < 0.2), inn = new Set(); for (const s of this.sites) { const y = s.r[1] + s.ay; s.w = at(s.r[0], y); s.e = at(s.r[2], y); inn.add(Math.min(s.w.id, s.e.id) * 1e5 + Math.max(s.w.id, s.e.id)); }
    this.segs = []; for (let i = 0; i < D.e.length; i += 3) { const a = this.V[D.e[i]], b = this.V[D.e[i + 1]], cls = D.e[i + 2] === 1 ? 'road' : 'track', L = Math.hypot(a.x - b.x, a.y - b.y); a.adj.push({ v: b, cls }); b.adj.push({ v: a, cls }); if (!inn.has(Math.min(a.id, b.id) * 1e5 + Math.max(a.id, b.id)) && L > 0.01) this.segs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, L, cls, hw: cls === 'road' ? 4.2 : 2.3 }); }
    this.exits = {}; for (const k in D.exits) this.exits[k] = at(...D.exits[k]) || this.V.reduce((q, v) => (Math.hypot(v.x - D.exits[k][0], v.y - D.exits[k][1]) < Math.hypot(q.x - D.exits[k][0], q.y - D.exits[k][1]) ? v : q)); this.index();
  }
  free(r, m) { return r[0] > 12 && r[1] > 12 && r[2] < D.size - 12 && r[3] < D.size - 12 && !this.sites.some((s) => hits(s.r, r, m)) && !this.pads.some((p) => segd(p, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2) < p[4] + Math.hypot(r[2] - r[0], r[3] - r[1]) / 2 + 12); }
  // huertas: alrededor de donde vive gente y, sobre todo, en la vega de los ríos
  placeFields(R) {
    this.fields = []; const put = (X, Y, w, h, id) => { const r = [X - w / 2, Y - h / 2, X + w / 2, Y + h / 2].map((v) => Math.round(v * 2) / 2); if (!this.free(r, 6) || this.fields.some((f) => hits(f.r, r, 4)) || this.slope(X, Y) > 0.09) return false; for (let y = r[1]; y <= r[3]; y += 5) for (let x = r[0]; x <= r[2]; x += 5) if (this.road(x, y).d < 5 || this.wadiD(x, y) < 6) return false; const rot = R.int(0, 2), wall = R.chance(0.55); this.fields.push({ r, s: id, v: rot, wall, gx: R.range(r[0] + 5, r[2] - 5), gy: R.range(r[1] + 5, r[3] - 5) }); return true; };
    for (const s of this.sites) { if (s.inst) continue; const n = s.kind === 'town' ? 5 : 4; for (let k = 0, q = 0; k < n * 5 && q < n; k++) { const w = R.range(26, 52), h = R.range(20, 40), a = R.range(0, 6.283); if (put((s.r[0] + s.r[2]) / 2 + Math.cos(a) * ((s.r[2] - s.r[0]) / 2 + w / 2 + 10), (s.r[1] + s.r[3]) / 2 + Math.sin(a) * ((s.r[3] - s.r[1]) / 2 + h / 2 + 10), w, h, s.id)) q++; } }
    for (const [wd, P] of D.water) for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dy = P[i + 3] - P[i + 1], l = Math.hypot(dx, dy) || 1; for (const sd of [-1, 1]) for (const o of [38, 86]) if (R.chance(o < 50 ? 0.62 : 0.3)) { const j = R.range(-14, 14), t = R.next(); put(P[i] + dx * t - dy / l * sd * (wd / 2 + o + j), P[i + 1] + dy * t + dx / l * sd * (wd / 2 + o + j), R.range(28, 50), R.range(22, 40), 0); } }
  }
  // ---------------------------------------------------------------- posiciones de la milicia
  placePosts(R) {
    this.posts = []; const C = this.C, S = D.size, key = (x, y) => Math.floor(y / CH_M) * C + Math.floor(x / CH_M), put = (kind, x, y, dir, sec, nu = 1) => { const p = { id: this.posts.length, kind, x, y, dir, key: key(x, y), nu, sec }; this.posts.push(p); if (sec) this.secs[sec - 1].posts.push(p); return p; };
    const room = (x, y, m) => { const a = x % CH_M, b = y % CH_M; return x > 90 && y > 90 && x < S - 90 && y < S - 90 && a >= m && b >= m && a <= CH_M - m && b <= CH_M - m && !this.siteOfChunk(Math.floor(x / CH_M), Math.floor(y / CH_M)) && !this.posts.some((p) => p.key === key(x, y)); };
    const flat = (x, y, r) => { const h = this.height(x, y); return [0, 1, 2, 3, 4, 5].every((k) => Math.abs(this.height(x + Math.cos(k * 1.047) * r, y + Math.sin(k * 1.047) * r) - h) < r * 0.16); }, home = (x, y) => Math.hypot(x - 16, y - this.exits.w.y) > 520;
    const busy = (x, y, r, gap) => this.posts.some((p) => Math.hypot(p.x - x, p.y - y) < gap) || !this.free([x - r, y - r, x + r, y + r], 6) || this.fields.some((f) => hits(f.r, [x - r, y - r, x + r, y + r]));
    const dirTo = (x, y, sg) => { const w = clamp(((x - sg.ax) * (sg.bx - sg.ax) + (y - sg.ay) * (sg.by - sg.ay)) / (sg.L * sg.L), 0, 1); return Math.atan2(sg.ay + (sg.by - sg.ay) * w - y, sg.ax + (sg.bx - sg.ax) * w - x); };
    for (const s of this.secs) if (s.t === 'torre') put('radio', s.x, s.y, Math.atan2(S / 2 - s.y, S / 2 - s.x), s.id);
    const M = { redoubt: [20, 17, 24, 80], dugin: [13, 9, 14, 46], trench: [17, 15, 18, 70], pit: [12, 8, 30, 160], nest: [11, 7, 10, 40], fort: [16, 12, 18, 50], obs: [16, 6, 45, 400] };
    const off = (kind, s, r0, r1) => { const [m, r, d0, d1] = M[kind]; for (let t = 0; t < 260; t++) { const a = R.range(0, 6.283), q = R.range(r0, r1), x = s.x + Math.cos(a) * ((s.r ? (s.r[2] - s.r[0]) / 2 : 0) + q), y = s.y + Math.sin(a) * ((s.r ? (s.r[3] - s.r[1]) / 2 : 0) + q); if (!room(x, y, m) || !home(x, y) || this.wadiD(x, y) < r + 8 || busy(x, y, r, t < 160 ? 95 : 72) || !flat(x, y, r)) continue; const g = this.wide(x, y, d1); if (!g || g.d < Math.max(d0, r + 6) || g.d > d1) continue; return put(kind, x, y, dirTo(x, y, g.seg), s.id || 0, kind === 'fort' || kind === 'obs' ? 0 : 1); } return null; };
    const onroad = (kind, s, r0, r1) => { for (let t = 0; t < 200; t++) { const v = R.pick(this.V); if (v.adj.length !== 2 || v.fix) continue; if (s) { const d = boxd(s.r, v.x, v.y); if (d < r0 || d > r1) continue; } else if (this.secAt(v.x, v.y, 420)) continue; if (!room(v.x, v.y, 15) || !home(v.x, v.y) || this.wadiD(v.x, v.y) < 18 || busy(v.x, v.y, 14, 150) || !flat(v.x, v.y, 14)) continue; const [a, b] = v.adj; if (kind === 'control' && a.cls !== 'road') continue; const an = Math.atan2(b.v.y - a.v.y, b.v.x - a.v.x); if (Math.abs(Math.sin(Math.atan2(v.y - a.v.y, v.x - a.v.x) - an)) > 0.14) continue; return put(kind, v.x, v.y, an, s ? s.id : 0, kind === 'control' ? 0 : 1); } return null; };
    const V0 = this.V; for (const s of this.secs) { const near = V0.filter((v) => boxd(s.r, v.x, v.y) < 330); this.V = near.length ? near : V0; if (s.t === 'capital') { onroad('block', s, 60, 300); onroad('block', s, 60, 300); off('trench', s, 40, 190); off('nest', s, 30, 150); off('redoubt', s, 60, 260); } else if (s.t === 'base') { off('redoubt', s, 50, 240); off('dugin', s, 30, 170); off('trench', s, 40, 200); off('pit', s, 50, 220); } else if (s.t === 'fabrica') { off('nest', s, 24, 130); off(R.chance(0.5) ? 'trench' : 'fort', s, 30, 180); } else if (s.t === 'pueblo') { if (R.chance(0.7)) onroad('block', s, 40, 260); if (R.chance(0.6)) off('nest', s, 24, 140); } else off('nest', s, 40, 190); }
    this.V = V0; for (let k = 0; k < 16; k++) onroad('control', null); for (let k = 0; k < 14; k++) off('fort', { x: R.range(600, S - 400), y: R.range(400, S - 400) }, 0, 500); for (let k = 0; k < 14; k++) off('obs', { x: R.range(600, S - 400), y: R.range(400, S - 400) }, 0, 500); this.done = true;
  }
  // la vía más cercana a menos de r metros, aunque esté en otro trozo
  wide(x, y, r) { let b = null; const C = this.C; for (let Y = Math.max(0, Math.floor((y - r) / CH_M)); Y <= Math.min(C - 1, (y + r) / CH_M); Y++) for (let X = Math.max(0, Math.floor((x - r) / CH_M)); X <= Math.min(C - 1, (x + r) / CH_M); X++) for (const s of this.near[Y * C + X]) { const d = segd([s.ax, s.ay, s.bx, s.by], x, y) - s.hw; if (!b || d < b.d) b = { d, seg: s }; } return b; }
  placeWar() {} placeForts() {}
}
