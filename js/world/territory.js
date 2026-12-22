// Territorio extenso. La parte ligera (poblaciones, carreteras, caminos, cauces, campos) se calcula entera a partir de la
// semilla y ocupa unos KB, mida lo que mida el mapa. La parte pesada (las celdas) sale de genChunk(), trozo a trozo y en
// cualquier orden: el resultado de un trozo depende solo de la semilla y de su sitio, así que las fronteras casan solas.
import { World, F_PROP } from './grid.js';
import { GM, SM } from './materials.js';
import { CAT, placeProp, removeProp } from './props.js';
import { buildProcedural, sectorName } from './procgen.js';
import { RNG, fbm, vnoise, clamp, hash2 } from '../core/util.js';
import { CH_M, CH_C, CELLS } from './chunks.js';
import { thin, arm } from './milicia.js';
export const G = 16; // m: malla de la red de caminos
const T_W = 3, T_H = 2, mix = (a, b) => Math.imul(a ^ Math.imul(b + 0x9e37, 2654435761), 1597334677) >>> 0;
const cross = (a, b, m = 0) => a[0] - m < b[2] && b[0] - m < a[2] && a[1] - m < b[3] && b[1] - m < a[3];
const segD = (s, x, y) => { const dx = s.bx - s.ax, dy = s.by - s.ay, t = clamp(((x - s.ax) * dx + (y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - s.ax - dx * t, y - s.ay - dy * t); };

export class Territory {
  constructor(seed, size = 1024) {
    this.seed = seed >>> 0; this.size = size; this.C = size / CH_M; const R = new RNG(mix(this.seed, 77)); this.sites = []; this.placeSites(R); this.placeWadi(R); this.buildRoads(R); this.placeFields(R); this.placePosts(R); this.placeWar(new RNG(mix(this.seed, 991))); this.index();
    const e = this.exits.e; this.start = { x: e.x - 6, y: e.y + 0.6, dir: Math.PI }; this.name = 'Territorio ' + sectorName(this.seed).replace(/^\S+ /, '');
  }
  placeSites(R) {
    const C = this.C, area = (this.size / 1000) ** 2, nT = Math.max(1, Math.round(area * 1.9)), nV = Math.round(area * 4.5); let id = 1;
    const put = (w, h, kind, gap) => { for (let t = 0; t < 400; t++) { const cx = R.int(1, C - w - 2), cy = R.int(1, C - h - 1), r = [cx, cy, cx + w, cy + h]; if (this.sites.some((s) => cross(r, s.c, gap))) continue; if (cx + w > C - 3 && Math.abs(cy + h / 2 - C / 2) < 3) continue; const ay = kind === 'town' ? Math.round(R.range(48, 80) * 2) / 2 : 32; this.sites.push({ id: id++, kind, c: r, r: r.map((v) => v * CH_M), ay, seed: mix(this.seed, id * 131), name: kind === 'town' ? sectorName(mix(this.seed, id)).replace('Sector', 'Población') : 'Aldea ' + sectorName(mix(this.seed, id * 7)).replace(/^\S+ /, ''), budget: kind === 'town' ? 48 : 12 }); return true; } return false; };
    for (let k = 0; k < nT; k++) put(T_W, T_H, 'town', 2); for (let k = 0; k < nV; k++) put(1, 1, 'village', 1);
  }
  siteAt(x, y) { return this.sites.find((s) => x >= s.r[0] && x < s.r[2] && y >= s.r[1] && y < s.r[3]) || null; }
  siteOfChunk(X, Y) { return this.sites.find((s) => X >= s.c[0] && X < s.c[2] && Y >= s.c[1] && Y < s.c[3]) || null; }
  // cauce seco que cruza el mapa de norte a sur sin tocar poblaciones
  placeWadi(R) { this.wadis = []; for (let t = 0; t < 60 && !this.wadis.length; t++) { const w = { x: R.range(0.15, 0.85) * this.size, s: R.int(1, 9999), w: R.range(6, 9) }; let ok = true; for (let y = 0; y < this.size && ok; y += 8) { const x = this.wadiX(w, y); if (this.sites.some((s) => x > s.r[0] - 14 && x < s.r[2] + 14 && y > s.r[1] - 14 && y < s.r[3] + 14)) ok = false; } if (ok) this.wadis.push(w); } }
  wadiX(w, y) { return w.x + (vnoise(y * 0.006, w.s, 5) - 0.5) * 220 + (vnoise(y * 0.03, w.s, 9) - 0.5) * 24; }
  wadiD(x, y) { let d = 1e9; for (const w of this.wadis) { const a = this.wadiX(w, y), sl = (this.wadiX(w, y + 1) - this.wadiX(w, y - 1)) / 2; d = Math.min(d, Math.abs(x - a) / Math.sqrt(1 + sl * sl) - w.w); } return d; }
  // ---------- red de carreteras y caminos: un grafo que sirve para dibujar, para las rutas largas y, más adelante, para conducir
  buildRoads(R) {
    const n = Math.ceil(this.size / G), S = this.size, V = new Map(), key = (i, j) => j * n + i; this.gn = n; this.V = [];
    const vert = (i, j) => { const k = key(i, j); let v = V.get(k); if (!v) { v = { id: this.V.length, i, j, x: (i + 0.5) * G, y: (j + 0.5) * G, adj: [], fix: false }; V.set(k, v); this.V.push(v); } return v; };
    const free = (x, y) => { const v = { id: this.V.length, x, y, adj: [], fix: true }; this.V.push(v); return v; };
    const link = (a, b, cls) => { const e = a.adj.find((q) => q.v === b); if (e) { if (cls === 'road') { e.cls = cls; b.adj.find((q) => q.v === a).cls = cls; } return; } a.adj.push({ v: b, cls }); b.adj.push({ v: a, cls }); };
    const blocked = (i, j) => this.sites.some((s) => (i + 1) * G > s.r[0] - 2 && i * G < s.r[2] + 2 && (j + 1) * G > s.r[1] - 2 && j * G < s.r[3] + 2);
    // extremos: la avenida de cada población y las salidas del mapa
    for (const s of this.sites) { const y = s.r[1] + s.ay; s.w = free(s.r[0], y); s.e = free(s.r[2], y); s.w.site = s.e.site = s; link(s.w, s.e, s.kind === 'town' ? 'road' : 'track'); }
    const my = (S / 2), ex = { w: free(0, clamp(my + R.range(-0.25, 0.25) * S, 40, S - 40)), e: free(S, my + 0.0) }; this.exits = ex;
    const walk = (a, da, b, db, cls) => { // A* en la malla, desde fuera de una población hasta la otra, aprovechando lo ya trazado
      const cell = (v, d) => { let i = clamp(Math.floor((v.x + d * G * 0.6) / G), 0, n - 1), j = clamp(Math.floor(v.y / G), 0, n - 1); while (blocked(i, j) && i > 0 && i < n - 1) i += d; return key(i, j); }, s = cell(a, da), t = cell(b, db), ti = t % n, tj = (t / n) | 0, g = new Map([[s, 0]]), p = new Map(), done = new Set(), Q = [[0, s]];
      while (Q.length) { let m = 0; for (let k = 1; k < Q.length; k++) if (Q[k][0] < Q[m][0]) m = k; const c = Q[m][1]; Q[m] = Q[Q.length - 1]; Q.pop(); if (done.has(c)) continue; done.add(c); if (c === t) break; const i = c % n, j = (c / n) | 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const I = i + di, J = j + dj; if ((!di && !dj) || I < 0 || J < 0 || I >= n || J >= n) continue; const k = key(I, J); if (done.has(k) || blocked(I, J) || (di && dj && (blocked(I, j) || blocked(i, J)))) continue; const old = V.get(c) && V.get(k) && V.get(c).adj.some((q) => q.v === V.get(k)), nz = 1 + vnoise(I * 0.19, J * 0.19, this.seed & 1023) * 2.2, near = !old && V.has(k) ? 0.6 : 0; const ng = g.get(c) + Math.hypot(di, dj) * (old ? 0.35 : nz) + near; if (ng < (g.get(k) ?? 1e9)) { g.set(k, ng); p.set(k, c); Q.push([ng + Math.hypot(I - ti, J - tj) * 0.35, k]); } } }
      if (!done.has(t)) return false; let c = t, prev = b; while (c !== undefined) { const v = vert(c % n, (c / n) | 0); link(prev, v, cls); prev = v; c = p.get(c); } link(prev, a, cls); return true; };
    const nodes = this.sites.map((s) => ({ s, x: (s.r[0] + s.r[2]) / 2, y: s.r[1] + s.ay })); nodes.push({ ex: ex.w, x: 0, y: ex.w.y, d: 1 }, { ex: ex.e, x: S, y: ex.e.y, d: -1 });
    const join = (A, B) => { const cls = (A.ex || A.s.kind === 'town') && (B.ex || B.s.kind === 'town') ? 'road' : 'track', end = (N, O) => (N.ex ? [N.ex, N.d] : O.x < N.x ? [N.s.w, -1] : [N.s.e, 1]), [a, da] = end(A, B), [b, db] = end(B, A); return walk(a, da, b, db, cls); };
    // primero el eje principal (de salida a salida por las poblaciones), luego todo lo demás por cercanía
    const main = nodes.filter((q) => q.ex || q.s.kind === 'town').sort((a, b) => a.x - b.x); for (let k = 0; k + 1 < main.length; k++) join(main[k], main[k + 1]);
    const inn = new Set(main), rest = nodes.filter((q) => !inn.has(q)); while (rest.length) { let best = null; for (const q of rest) for (const o of inn) { const d = Math.hypot(q.x - o.x, q.y - o.y); if (!best || d < best.d) best = { q, o, d }; } join(best.o, best.q); inn.add(best.q); rest.splice(rest.indexOf(best.q), 1); }
    for (const q of nodes) if (q.s && q.s.kind === 'village' && R.chance(0.5)) { const o = nodes.filter((p) => p !== q && p.s).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[1]; if (o) join(q, o); }
    // curvas suaves: los vértices intermedios se relajan; cruces y extremos no se mueven
    for (let it = 0; it < 4; it++) { for (const v of this.V) if (!v.fix && v.adj.length === 2) { v._x = (v.adj[0].v.x + v.adj[1].v.x) / 4 + v.x / 2; v._y = (v.adj[0].v.y + v.adj[1].v.y) / 4 + v.y / 2; } for (const v of this.V) if (!v.fix && v.adj.length === 2) { v.x = v._x; v.y = v._y; } }
    this.V = this.V.filter((v) => v.adj.length); this.V.forEach((v, k) => (v.id = k)); this.segs = [];
    for (const v of this.V) for (const e of v.adj) if (e.v.id > v.id && !(v.site && v.site === e.v.site)) { const L = Math.hypot(e.v.x - v.x, e.v.y - v.y); if (L > 0.01) this.segs.push({ ax: v.x, ay: v.y, bx: e.v.x, by: e.v.y, L, cls: e.cls, hw: e.cls === 'road' ? 4.2 : 2.3 }); }
  }
  placeFields(R) { this.fields = []; for (const s of this.sites) for (let k = 0; k < (s.kind === 'town' ? 5 : 4) * 3 && this.fields.filter((f) => f.s === s.id).length < (s.kind === 'town' ? 5 : 3); k++) { const w = R.range(26, 52), h = R.range(20, 40), a = R.range(0, 6.283), X = (s.r[0] + s.r[2]) / 2 + Math.cos(a) * ((s.r[2] - s.r[0]) / 2 + w / 2 + 10), Y = (s.r[1] + s.r[3]) / 2 + Math.sin(a) * ((s.r[3] - s.r[1]) / 2 + h / 2 + 10), r = [X - w / 2, Y - h / 2, X + w / 2, Y + h / 2].map((v) => Math.round(v * 2) / 2); if (r[0] < 6 || r[1] < 6 || r[2] > this.size - 6 || r[3] > this.size - 6 || this.sites.some((q) => cross(r, q.r, 4)) || this.fields.some((q) => cross(r, q.r, 3)) || this.segs.some((g) => [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]], [X, Y], [X, r[1]], [X, r[3]], [r[0], Y], [r[2], Y]].some((p) => segD(g, p[0], p[1]) < 9))) continue; let wet = false; for (let y = r[1]; y <= r[3]; y += 6) for (let x = r[0]; x <= r[2]; x += 6) if (this.wadiD(x, y) < 4) wet = true; if (wet) continue; this.fields.push({ s: s.id, r, v: R.int(0, 2), wall: R.chance(0.7), gx: R.range(r[0] + 4, r[2] - 4), gy: R.range(r[1] + 4, r[3] - 4) }); } // un campo no puede tener una carretera por medio: su murete la cortaría
    this.fields = this.fields.filter((f) => !this.segs.some((g) => { for (let k = 0, n = Math.ceil(g.L / 3); k <= n; k++) { const x = g.ax + (g.bx - g.ax) * k / n, y = g.ay + (g.by - g.ay) * k / n; if (x > f.r[0] - 5 && x < f.r[2] + 5 && y > f.r[1] - 5 && y < f.r[3] + 5) return true; } return false; })); }
  // puestos de control en tramos rectos de carretera, lejos de todo
  placePosts(R) { this.posts = []; const want = Math.max(1, Math.round((this.size / 1000) ** 2 * 2.5)); for (let t = 0; t < 400 && this.posts.length < want; t++) { const v = R.pick(this.V); if (v.adj.length !== 2 || v.fix || v.adj[0].cls !== 'road') continue; const X = Math.floor(v.x / CH_M), Y = Math.floor(v.y / CH_M), lx = v.x - X * CH_M, ly = v.y - Y * CH_M; if (lx < 14 || ly < 14 || lx > 50 || ly > 50 || this.siteOfChunk(X, Y) || this.wadiD(v.x, v.y) < 18 || Math.hypot(v.x - this.size, v.y - this.size / 2) < 170) continue; if (this.posts.some((p) => Math.hypot(p.x - v.x, p.y - v.y) < 180) || this.sites.some((s) => cross([v.x - 40, v.y - 40, v.x + 40, v.y + 40], s.r))) continue; const [a, b] = v.adj; this.posts.push({ id: this.posts.length, x: v.x, y: v.y, dir: Math.atan2(b.v.y - a.v.y, b.v.x - a.v.x), key: Y * this.C + X }); } }
  // instalaciones militares: algunas aldeas son en realidad una base, un depósito, un centro de comunicaciones o una planta
  // industrial (la base, la más alejada de la entrada este), y además hay posiciones fuera de las poblaciones
  placeWar(R) {
    const V = this.sites.filter((s) => s.kind === 'village').sort((a, b) => a.r[0] - b.r[0]), KD = [['base', 'Base', ['compound', 'checkpoint']], ['depot', 'Depósito', ['industrial', 'park']], ['comms', 'Comunicaciones', ['compound', 'park']], ['industry', 'Planta', ['industrial', 'gas']]], L = V.length > 4 ? V.slice(0, 1).concat(V.slice(1).map((v) => [R.next(), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1])) : V;
    KD.slice(0, Math.max(1, L.length > 4 ? 4 : L.length)).forEach(([k, n, th], i) => { const s = L[i]; if (!s) return; s.inst = k; s.themes = th; s.budget = { base: 26, depot: 16, comms: 14, industry: 12 }[k]; s.name = n + ' ' + s.name.replace(/^\S+ /, ''); });
    const far = (x, y) => Math.hypot(x - this.size, y - this.size / 2) > 230 && Math.hypot(x, y - this.exits.w.y) > 120, extra = (kind, d0, d1, n) => { for (let t = 0, m = 0; t < 600 && m < n; t++) { const x = R.range(90, this.size - 90), y = R.range(90, this.size - 90), X = Math.floor(x / CH_M), Y = Math.floor(y / CH_M), lx = x - X * CH_M, ly = y - Y * CH_M; if (lx < 16 || ly < 16 || lx > 48 || ly > 48 || this.siteOfChunk(X, Y) || !far(x, y) || this.wadiD(x, y) < 20) continue; let d = 1e9, sg = null; for (const s of this.segs) { const q = segD(s, x, y); if (q < d) { d = q; sg = s; } } if (d < d0 || d > d1 || this.posts.some((p) => Math.hypot(p.x - x, p.y - y) < 150) || this.sites.some((s) => cross([x - 30, y - 30, x + 30, y + 30], s.r)) || this.fields.some((f) => cross([x - 14, y - 14, x + 14, y + 14], f.r))) continue; this.posts.push({ id: this.posts.length, kind, x, y, dir: Math.atan2((sg.ay + sg.by) / 2 - y, (sg.ax + sg.bx) / 2 - x), key: Y * this.C + X }); m++; } }, k = Math.max(1, Math.round((this.size / 1000) ** 2));
    for (const p of this.posts) p.kind = 'control'; extra('fort', 18, 40, k); extra('obs', 45, 130, k);
  }
  // puntos de la vía que salen de (x, y) hacia el lado contrario a h, cada 3 m: donde aparcar una columna detrás de otra
  kerb(x, y, h, len = 90) {
    let v = null, bd = 1e9; for (const q of this.V) { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; v = q; } } if (!v) return []; const out = []; let from = null, a = h + Math.PI, px = x, py = y, L = 0; const line = (q) => { const d = Math.hypot(q.x - px, q.y - py), n = Math.max(1, Math.round(d / 3)), g = Math.atan2(q.y - py, q.x - px); for (let k = 1; k <= n && L < len; k++) { L += d / n; out.push([px + (q.x - px) * k / n, py + (q.y - py) * k / n, g + Math.PI]); } px = q.x; py = q.y; };
    if (bd > 2 && Math.cos(Math.atan2(v.y - y, v.x - x) - a) > -0.2) line(v); while (L < len) { let b = null, bc = -9; for (const e of v.adj) { if (e.v === from || (e.v.site && e.v.site === v.site)) continue; const c = Math.cos(Math.atan2(e.v.y - v.y, e.v.x - v.x) - a); if (c > bc) { bc = c; b = e.v; } } if (!b) break; a = Math.atan2(b.y - v.y, b.x - v.x); line(b); from = v; v = b; } return out;
  }
  index() { const C = this.C; this.near = Array.from({ length: C * C }, () => []); for (const s of this.segs) { const m = 14, x0 = Math.max(0, Math.floor((Math.min(s.ax, s.bx) - m) / CH_M)), x1 = Math.min(C - 1, Math.floor((Math.max(s.ax, s.bx) + m) / CH_M)), y0 = Math.max(0, Math.floor((Math.min(s.ay, s.by) - m) / CH_M)), y1 = Math.min(C - 1, Math.floor((Math.max(s.ay, s.by) + m) / CH_M)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.near[y * C + x].push(s); } }
  // distancia al borde de la vía más próxima y su clase (solo mira las del trozo)
  road(x, y) { const C = this.C, X = clamp(Math.floor(x / CH_M), 0, C - 1), Y = clamp(Math.floor(y / CH_M), 0, C - 1); let d = 1e9, seg = null; for (const s of this.near[Y * C + X]) { const q = segD(s, x, y) - s.hw; if (q < d) { d = q; seg = s; } } return { d, seg }; }
  // ---------- nivel territorial de navegación. Devuelve una lista de puntos separados unos 16 m; null si no hay camino.
  // modo 'foot': campo a través si compensa; 'wheels': solo vías (las unidades motorizadas usarán este)
  route(ax, ay, bx, by, mode = 'foot', avoid = null) {
    // avoid: zonas peligrosas [x, y, radio]: pasar por ellas cuesta como dar un rodeo de varios cientos de metros
    const bad = avoid && avoid.length ? (q) => avoid.some((z) => (q.x - z[0]) ** 2 + (q.y - z[1]) ** 2 < z[2] * z[2]) : null;
    const V = this.V, near = (x, y) => { let b = null, bd = 1e9; for (const v of V) { const d = Math.hypot(v.x - x, v.y - y); if (d < bd) { bd = d; b = v; } } return [b, bd]; }, direct = Math.hypot(bx - ax, by - ay), [s, ds] = near(ax, ay), [t, dt] = near(bx, by), off = mode === 'foot' ? 1.35 : 3;
    const g = new Float64Array(V.length).fill(1e18), p = new Int32Array(V.length).fill(-1), done = new Uint8Array(V.length), Q = [[0, s.id]]; g[s.id] = 0;
    const pop = () => { const r = Q[0], l = Q.pop(); if (Q.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= Q.length) break; if (c + 1 < Q.length && Q[c + 1][0] < Q[c][0]) c++; if (Q[c][0] >= l[0]) break; Q[k] = Q[c]; k = c; } Q[k] = l; } return r; }, push = (e) => { let k = Q.push(e) - 1; while (k > 0) { const q = (k - 1) >> 1; if (Q[q][0] <= e[0]) break; Q[k] = Q[q]; k = q; } Q[k] = e; };
    while (Q.length) { const [, c] = pop(); if (done[c]) continue; done[c] = 1; if (c === t.id) break; for (const e of V[c].adj) { const ng = g[c] + Math.hypot(e.v.x - V[c].x, e.v.y - V[c].y) * (e.cls === 'road' ? 1 : 1.1) * (bad && bad(e.v) ? 12 : 1); if (ng < g[e.v.id]) { g[e.v.id] = ng; p[e.v.id] = c; push([ng + Math.hypot(e.v.x - t.x, e.v.y - t.y), e.v.id]); } } }
    const road = done[t.id] ? g[t.id] + (ds + dt) * off : 1e18; const line = () => { const n = Math.max(1, Math.round(direct / G)), o = []; for (let k = 1; k <= n; k++) o.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]); return o; };
    if (mode === 'foot' && direct * off < road) return line(); if (road > 1e17) return null; const L = []; for (let c = t.id; c !== -1; c = p[c]) L.push([V[c].x, V[c].y]); L.reverse(); // sin volver atrás para tocar el primer cruce, ni pasarse del último
    while (L.length > 1 && Math.hypot(L[1][0] - ax, L[1][1] - ay) < Math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]) + 2) L.shift(); while (L.length > 1 && Math.hypot(L[L.length - 2][0] - bx, L[L.length - 2][1] - by) < Math.hypot(L[L.length - 2][0] - L[L.length - 1][0], L[L.length - 2][1] - L[L.length - 1][1]) + 2) L.pop();
    const out = []; let q = [ax, ay]; for (const v of [...L, [bx, by]]) { const d = Math.hypot(v[0] - q[0], v[1] - q[1]), n = Math.max(1, Math.round(d / 24)); for (let k = 1; k <= n; k++) out.push([q[0] + (v[0] - q[0]) * k / n, q[1] + (v[1] - q[1]) * k / n]); q = v; } return out;
  }
  // representación ligera de lo que no está cargado: qué hay en un punto, sin sus celdas
  far(x, y) { const s = this.siteAt(x, y); return s ? { kind: s.kind, site: s } : { kind: this.wadiD(x, y) < 0 ? 'wadi' : this.road(x, y).d < 0 ? 'road' : 'open' }; }
}

// ================================================================ un trozo
let TOWN = null, W64 = null; // la última población generada (de ella salen varios trozos) y el lienzo de campo abierto
const wipe = (W) => { for (const k in W) if (ArrayBuffer.isView(W[k])) W[k].fill(0); W.bld = [null]; W.airMods.length = 0; W.bakeDirty.length = 0; W.dirty = null; };
function town(T, s) {
  if (TOWN && TOWN.s === s && TOWN.seed === T.seed) return TOWN; const w = s.r[2] - s.r[0], h = s.r[3] - s.r[1]; let W = TOWN && TOWN.W.wm === w && TOWN.W.hm === h ? TOWN.W : null; if (W) wipe(W); else W = new World(w, h);
  const D = buildProcedural(W, s.seed, { town: true, ay: s.ay, budget: s.budget, themes: s.themes }); W.computeBlock(); lane(W, D, s.ay); if (s.inst) target(W, D, s); rim(T, s, W); W.computeDust(fbm); rim(T, s, W, true); W.buildNav(); return (TOWN = { s, seed: T.seed, W, D });
}
// la población entera en un World de una pieza, sin compartir con la caché (para comparar en las pruebas)
export function siteWorld(T, s) { TOWN = null; const r = town(T, s); TOWN = null; return r; }
// la avenida es parte de la red de carreteras: el carril central (3,6 m) queda siempre libre. Los coches y barreras que lo
// pisan se apartan al arcén, o se quitan si allí no caben
function lane(W, D, ay) {
  const pisa = (p) => p.cells && p.cells.some((i) => { const y = ((i / W.gw) | 0) / 8 + 0.06; return Math.abs(y - ay) < 1.8 && W.top[i] > 0.24; }), L = D.props.filter((p) => Math.abs(p.y - ay) < 6 && pisa(p));
  for (const p of L) { let e = 0; for (const i of p.cells) e = Math.max(e, Math.abs(((i / W.gw) | 0) / 8 + 0.06 - p.y)); removeProp(W, p); W.computeBlock(p.x - 4, p.y - 4, p.x + 4, p.y + 4); const sd = Math.sign(p.y - ay) || 1, y = ay + sd * (1.95 + e); let ok = e < 1.7; for (let dy = -e; ok && dy <= e; dy += 0.12) for (let dx = -2.8; dx <= 2.8; dx += 0.12) { const i = W.idx(p.x + dx, y + dy); if (i < 0 || W.block[i]) { ok = false; break; } } if (ok) { p.y = y; placeProp(W, p); W.computeBlock(p.x - 4, p.y - 4, p.x + 4, p.y + 4); } else D.props.splice(D.props.indexOf(p), 1); }
}
// lo que hace valiosa a una instalación: el mástil, la munición apilada o el grupo electrógeno, en un sitio despejado y accesible
export const TARGET = { base: 'ammo_dump', depot: 'ammo_dump', comms: 'mast', industry: 'genset' };
function target(W, D, s) {
  const type = TARGET[s.inst], c = CAT[type], w = c.w / 2 + 1, h = c.d / 2 + 1, n = s.inst === 'depot' ? 2 : 1, got = []; let best = [];
  for (let y = 5; y < W.hm - 5; y += 0.5) for (let x = 5; x < W.wm - 5; x += 0.5) { if (Math.abs(y - s.ay) < 9) continue; let ok = true, road = 0; for (let v = -h; ok && v <= h; v += 0.25) for (let u = -w; u <= w; u += 0.25) { const i = W.idx(x + u, y + v), m = i >= 0 ? W.gmat[i] : 0; if (m === GM.ASPHALT || m === GM.CURB || m === GM.PAVER) road = 1; if (i < 0 || W.block[i] || W.bid[i] || W.top[i] > 0.05) { ok = false; break; } } if (ok) best.push([Math.hypot(x - W.wm / 2, y - W.hm / 2) + road * 500, x, y]); } // nunca en mitad de la calle si hay un patio o un descampado
  best.sort((a, b) => a[0] - b[0]); for (const [, x, y] of best) { if (got.length >= n) break; if (got.some((q) => Math.hypot(q.x - x, q.y - y) < 7)) continue; const p = placeProp(W, { type, x, y, rot: 0, v: got.length }); D.props.push(p); got.push(p); W.computeBlock(x - 4, y - 4, x + 4, y + 4); if (type === 'genset') D.emitters.push({ key: 'generator', x, y, gain: 1.3 }); }
}
// el borde de una población se deshace en tierra con el mismo ruido que usa el campo, para que no se vea la línea
function rim(T, s, W, dust) {
  const sd = T.seed & 1023, w = W.gw, h = W.gh, m = 7 * 8, ay = s.ay * 8; for (let cy = 0; cy < h; cy++) { const ey = Math.min(cy, h - 1 - cy); for (let cx = 0; cx < w; cx++) { if (ey >= m && cx === m) cx = w - m; const e = Math.min(ey, cx, w - 1 - cx) / 8, i = cy * w + cx; if (Math.abs(cy - ay) < 5.5 * 8 || W.hi[i] > W.lo[i] || W.bid[i]) continue; const x = s.r[0] + (cx >> 2) / 2, y = s.r[1] + (cy >> 2) / 2, b = fbm(x * 0.09, y * 0.09, 3, sd + 3);
    if (dust) { const k = clamp(1 - e / 7, 0, 1); W.dust[i] += (25 + 95 * b - W.dust[i]) * k; } else if (e < b * 9 - 1.5) { W.gmat[i] = GM.DIRT; W.gvar[i] = 0; } } }
}
// Campo abierto: suelo, vías, cauce, campos y objetos sueltos
function wild(T, X, Y) {
  const W = W64 || (W64 = new World(CH_M, CH_M)); wipe(W); const C = T.C, key = Y * C + X, ox = X * CH_M, oy = Y * CH_M, segs = T.near[key], R = new RNG(mix(T.seed, 5000 + key)), sd = T.seed & 1023;
  const D = { props: [], doors: [], lights: [], emitters: [], spawns: [], marks: [], emplacements: [] };
  // el ruido se calcula cada 0,5 m y se reparte con un borde irregular por celda
  const N = 129, lf = new Float32Array(N * N), mf = new Float32Array(N * N), wd = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ox + i / 2, y = oy + j / 2; lf[j * N + i] = fbm(x * 0.012, y * 0.012, 3, sd); mf[j * N + i] = fbm(x * 0.09, y * 0.09, 3, sd + 3); wd[j * N + i] = T.wadis.length ? T.wadiD(x, y) : 1e9; }
  const F = T.fields.filter((f) => cross(f.r, [ox, oy, ox + CH_M, oy + CH_M], 0.5)), near = T.sites.filter((s) => cross(s.r, [ox, oy, ox + CH_M, oy + CH_M], 30));
  for (let cy = 0; cy < CH_C; cy++) for (let cx = 0; cx < CH_C; cx++) {
    const i = cy * CH_C + cx, x = ox + (cx + 0.5) / 8, y = oy + (cy + 0.5) / 8, k = (cy >> 2) * N + (cx >> 2), h = hash2(ox * 8 + cx, oy * 8 + cy, 7) - 0.5, a = lf[k] + h * 0.03, b = mf[k] + h * 0.16; let g = a > 0.56 ? GM.SAND : a > 0.4 ? (b > 0.62 ? GM.GRAVEL : GM.DIRT) : b > 0.6 ? GM.GRASS : GM.DIRT, v = 0, dust = a > 0.56 ? 120 + 70 * b : 25 + 95 * b;
    for (const s of near) { const d = Math.hypot(Math.max(s.r[0] - x, 0, x - s.r[2]), Math.max(s.r[1] - y, 0, y - s.r[3])); if (d < 7 + b * 22) { g = GM.DIRT; dust = 25 + 95 * b; } }
    const w = wd[k] + h * 0.7; if (w < 0) { g = b > 0.58 ? GM.GRAVEL : GM.SAND; dust = 90 + 60 * b; } else if (w < 1.6) { g = GM.GRAVEL; dust = 60; }
    for (const f of F) if (x > f.r[0] && x < f.r[2] && y > f.r[1] && y < f.r[3]) { const row = f.v === 1 ? x : y; g = ((row * 0.9) % 1 + 1) % 1 < (f.v === 2 ? 0.35 : 0.5) + h * 0.25 ? GM.GRASS : GM.DIRT; dust = 35; }
    let d = 1e9, cls = null; for (const s of segs) { const q = segD(s, x, y) - s.hw; if (q < d - (cls === 'road' && s.cls !== 'road' ? 0.8 : 0)) { d = q; cls = s.cls; } }
    if (cls === 'road') { if (d < (b - 0.5) * 0.35) { g = GM.ASPHALT; v = 0; dust = 25 + 60 * b; } else if (d < 1.3 + h * 0.8 + b) { g = GM.GRAVEL; dust = 70; } } else if (cls && d < h * 0.9 + (b - 0.5)) { g = GM.DIRT; v = 1; dust = 60 + 80 * b; } else if (cls && d < 0.7 + b + h * 0.6) { g = GM.GRAVEL; dust = 60; }
    W.gmat[i] = g; W.gvar[i] = v; W.dust[i] = clamp(dust, 0, 255);
  }
  // muretes de los campos (pueden cruzar trozos: cada uno dibuja su parte)
  for (const f of F) if (f.wall) { const [a, b, c, d] = f.r.map((v, k) => v - (k % 2 ? oy : ox)), gx = f.gx - ox, gy = f.gy - oy, t = 0.22, h = 0.95, S = (x0, y0, x1, y1) => { if (x1 > 0 && y1 > 0 && x0 < CH_M && y0 < CH_M) W.solid(x0, y0, x1, y1, h, SM.STONE, 0); }; S(a - t, b - t, gx - 1.6, b + t); S(gx + 1.6, b - t, c + t, b + t); S(a - t, d - t, c + t, d + t); S(a - t, b, a + t, gy - 1.6); S(a - t, gy + 1.6, a + t, d); S(c - t, b, c + t, d); }
  // objetos: cada trozo sortea los suyos y pinta también las celdas de los del vecino que se meten en él
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const Q = loose(T, X + dx, Y + dy); Q.forEach((p, n) => { const q = Object.assign({}, p, { x: p.x - ox, y: p.y - oy }), far = 7; if (q.x < -far || q.y < -far || q.x > CH_M + far || q.y > CH_M + far) return; placeProp(W, q); q.gid = p.gid; if (dx || dy) q.foreign = true; D.props.push(q); }); }
  // carretera: línea discontinua y manchas
  for (const s of segs) if (s.cls === 'road') { const n = Math.floor(s.L / 6), an = Math.atan2(s.by - s.ay, s.bx - s.ax); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = s.ax + (s.bx - s.ax) * t - ox, y = s.ay + (s.by - s.ay) * t - oy; if (x >= 0 && y >= 0 && x < CH_M && y < CH_M) D.marks.push({ type: 'dash', x, y, w: 3, h: 0.15, rot: an }); } if (R.chance(0.5)) { const t = R.next(), x = s.ax + (s.bx - s.ax) * t - ox, y = s.ay + (s.by - s.ay) * t - oy; if (x >= 0 && y >= 0 && x < CH_M && y < CH_M) D.marks.push({ type: R.pick(['oil', 'tire']), x, y, w: R.range(1, 5), h: 0.4, rot: an }); } }
  const P = T.posts.find((p) => p.key === key); if (P) post(D, P, ox, oy, R);
  W.computeBlock(); W.buildNav(); return { W, D };
}
const LOOSE = new Map();
function loose(T, X, Y) {
  if (X < 0 || Y < 0 || X >= T.C || Y >= T.C || T.siteOfChunk(X, Y)) return []; const key = Y * T.C + X, ck = T.seed + ':' + T.size + ':' + key; if (LOOSE.has(ck)) return LOOSE.get(ck);
  const R = new RNG(mix(T.seed, 9000 + key)), ox = X * CH_M, oy = Y * CH_M, L = [], add = (type, x, y, rot, o = {}, m = 0.6) => { const c = CAT[type], s = o.scale || 1, r = Math.hypot(c.w, c.d) / 2 * s; if (x < ox + 1 || y < oy + 1 || x > ox + CH_M - 1 || y > oy + CH_M - 1) return false; if (L.some((q) => Math.hypot(q.x - x, q.y - y) < q._r + r + 0.5)) return false; if (T.road(x, y).d < r + m || T.sites.some((q) => cross([x - r, y - r, x + r, y + r], q.r, 1)) || T.fields.some((f) => cross([x - r, y - r, x + r, y + r], f.r, 0.6) && type !== 'olive' && type !== 'haybale')) return false; L.push(Object.assign({ type, x, y, rot, v: R.int(0, 7), _r: r, gid: key * 1024 + L.length }, o)); return true; };
  const P = T.posts.find((p) => p.key === key); if (P && P.kind !== 'control') outpost(P, L, R, key); else if (P) { const c = Math.cos(P.dir), s = Math.sin(P.dir), at = (type, u, v, r = 0, o = {}) => L.push(Object.assign({ type, x: P.x + u * c - v * s, y: P.y + u * s + v * c, rot: P.dir + r, v: R.int(0, 7), _r: 2, gid: key * 1024 + L.length }, o));
    for (const [u, v, r] of [[-12, 3.7, 1.2], [-4, -3.7, 1.2], [4, 3.7, 1.2], [12, -3.7, 1.2]]) at('jersey', u, v, r); for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) at('hesco', -6 + k * 1.08, sd * 7.4, 0); for (const u of [-6, -0.6]) for (let k = 0; k < 4; k++) at('hesco', u, 8.5 + k * 1.08, 0); at('barrel', 3, -7, 0); at('barrel', 3.8, -7.3, 0); at('crate', -3.4, 9.4, 0.2); at('ammo', -4.6, 9.2, 1.4); at('car_pickup', 8, 9, 0.3, { color: R.int(0, 6) }); at('tires', -9, -7, 0); at('sandbags', 0.8, 7.2, 1.57); at('sandbags', 0.8, -7.2, 1.57); }
  const wet = T.wadiD(ox + 32, oy + 32), grove = fbm(ox * 0.004, oy * 0.004, 2, 41), n = R.int(14, 24);
  for (let k = 0; k < n; k++) { const x = ox + R.range(1, 63), y = oy + R.range(1, 63), w = T.wadiD(x, y), t = w < 0 ? R.pick(['rocks', 'rocks', 'shrub', 'car_wreck']) : w < 14 ? R.pick(['palm', 'palm', 'shrub', 'rocks']) : grove > 0.55 ? R.pick(['olive', 'shrub', 'shrub', 'rocks', 'palm']) : R.pick(['shrub', 'shrub', 'rocks', 'rocks', 'rubble', 'olive']); add(t, x, y, R.range(0, 6.28), t === 'car_wreck' ? {} : { scale: R.range(0.7, 1.4) }); }
  for (const f of T.fields) if (cross(f.r, [ox, oy, ox + 64, oy + 64])) for (let k = 0; k < 4; k++) add(R.pick(['haybale', 'haybale', 'olive']), R.range(f.r[0] + 3, f.r[2] - 3), R.range(f.r[1] + 3, f.r[3] - 3), R.pick([0, 1.57]), {});
  for (const s of T.near[key]) if (s.cls === 'road') { const nx = -(s.by - s.ay) / s.L, ny = (s.bx - s.ax) / s.L; add('pole', s.ax + nx * 7.2, s.ay + ny * 7.2, 0, {}, 1); if (R.chance(0.1)) add(R.pick(['car_wreck', 'car_sedan', 'car_van', 'tires']), (s.ax + s.bx) / 2 - nx * 7.5, (s.ay + s.by) / 2 - ny * 7.5, R.range(0, 6), { color: R.int(0, 6) }, 0.3); }
  if (LOOSE.size > 400) LOOSE.clear(); LOOSE.set(ck, L); return L;
}
// fortín: recinto de cestones con tres salidas y sacos; observación: un parapeto pequeño bajo una red
function outpost(P, L, R, key) {
  const c = Math.cos(P.dir), s = Math.sin(P.dir), at = (type, u, v, r = 0, o = {}) => L.push(Object.assign({ type, x: P.x + u * c - v * s, y: P.y + u * s + v * c, rot: P.dir + r, v: R.int(0, 7), _r: 2, gid: key * 1024 + L.length }, o));
  if (P.kind === 'fort') { for (let k = -4; k <= 4; k++) { at('hesco', 7, k * 1.08, 0); if (Math.abs(k) > 1) at('hesco', -7, k * 1.08, 0); } for (let k = -5; k <= 5; k++) if (Math.abs(k) > 0) { at('hesco', k * 1.08, 5.4, 0); if (k !== 2) at('hesco', k * 1.08, -5.4, 0); } for (const v of [-1.4, 0, 1.4]) at('sandbags', 9.2, v * 1.3, 1.57); for (const v of [-6, 6]) at('sandbags', 8.2, v, 1.57); at('ammo', 2, 3.8, 0); at('crate', -3.2, 3.6, 0.2); at('crate_s', -2.2, 3.9, 0.7); at('barrel', -4.6, -3.8); at('ammo_dump', -3.6, -3.4 + 0.4, 0); }
  else { for (const [u, v, r] of [[2.6, -1.3, 1.57], [2.6, 0, 1.57], [2.6, 1.3, 1.57], [1.4, 2.4, 0.3], [1.4, -2.4, -0.3], [0, 2.7, 0], [0, -2.7, 0]]) at('sandbags', u, v, r); at('crate_s', -0.6, 1.5, 0.4); at('ammo', -0.8, -1.6, 0); at('rocks', -3.5, 3.4, 0.6); at('rocks', 4.6, -3.2, 2, { scale: 1.2 }); at('shrub', -3.2, -3.6, 0); }
}
const OUTP = { control: ['Control', [[1.5, 6, 'akm', 'leader'], [-7, 6, 'akm'], [2, -6, 'ak74'], [-3, 10, 'pkm'], [-8, -6, 'akm'], [4, 7.5, 'ak74']]], fort: ['Fortín', [[5.4, 0, 'pkm'], [5.4, 2.6, 'akm', 'leader'], [5.2, -2.8, 'akm'], [0, 2.4, 'ak74'], [-5, 0, 'akm'], [-1, -2.4, 'ak74'], [8.4, 1, 'akm'], [2, -3.4, 'akm']]], obs: ['Observación', [[1.4, 0.6, 'svd', 'leader'], [0.6, -1.1, 'ak74'], [-1.6, 0.4, 'akm']]] };
function post(D, P, ox, oy, R) { const [nm, L] = OUTP[P.kind || 'control'], c = Math.cos(P.dir), s = Math.sin(P.dir), at = (u, v) => [P.x + u * c - v * s - ox, P.y + u * s + v * c - oy], sq = nm + ' ' + (P.id + 1); for (const [u, v, w, r] of L) { const [x, y] = at(u, v); D.spawns.push({ sq, x, y, dir: P.dir + (u > 0 ? 0 : Math.PI), wpn: w, st: 'idle', role: r }); } }

// Todo lo que hace falta para instalar un trozo, con coordenadas globales. Solo datos: puede venir de otro hilo
export function genChunk(T, key, diff = 'veterano') {
  const C = T.C, X = key % C, Y = (key / C) | 0, s = T.siteOfChunk(X, Y), src = s ? town(T, s) : wild(T, X, Y), W = src.W, D = src.D, gx = X * CH_M, gy = Y * CH_M, ox = s ? s.r[0] : gx, oy = s ? s.r[1] : gy, lx = gx - ox, ly = gy - oy, bx = lx * 8, by = ly * 8, nx = bx / 2, ny = by / 2;
  const out = { key, site: s ? s.id : 0 }, cut = (a, w, x, y, n) => { const o = new a.constructor(n * n); for (let r = 0; r < n; r++) { const i = (y + r) * w + x; o.set(a.subarray(i, i + n), r * n); } return o; };
  for (const k of ['top', 'lo', 'hi', 'smat', 'lmat', 'flag', 'gmat', 'gvar', 'dust', 'block', 'bid']) out[k] = cut(W[k], W.gw, bx, by, CH_C); for (const k of ['walk', 'nav', 'air', 'navDoor']) out[k] = cut(W[k], W.nw, nx, ny, 256);
  const inC = (x, y) => x >= lx && x < lx + CH_M && y >= ly && y < ly + CH_M, G1 = (o, extra) => Object.assign({}, o, { x: o.x + ox, y: o.y + oy }, extra), base = (s ? (s.c[1] * C + s.c[0]) : key) * 1024;
  // edificios presentes en el trozo
  const has = new Set(); for (let i = 0; i < CELLS; i += 3) if (out.bid[i]) has.add(out.bid[i]); for (let i = 0; i < CELLS; i++) if (out.bid[i] && !has.has(out.bid[i])) has.add(out.bid[i]);
  out.bld = [...has].map((b) => { const B = W.bld[b]; return { local: b, key: s.id * 256 + b, roof: B.roof, tint: B.tint, h: B.h, rects: B.rects.map((r) => [r[0] + ox, r[1] + oy, r[2] + ox, r[3] + oy]) }; });
  // objetos: el dueño es el trozo donde está su centro. Los que se rompen dejan escrito su número en cada celda que ocupan
  out.props = []; out.refs = []; const cp = new Uint16Array(CELLS); D.props.forEach((p, k) => { const id = p.gid ?? base + k, own = !p.foreign && inC(p.x, p.y); let q = null; if (p.hp > 0) { let n = 0; for (const i of p.cells) { const cx = (i % W.gw) - bx, cy = ((i / W.gw) | 0) - by; if (cx < 0 || cy < 0 || cx >= CH_C || cy >= CH_C) continue; if (!n++) out.refs.push({ id, type: p.type, x: p.x + ox, y: p.y + oy, hp: p.hp }); cp[cy * CH_C + cx] = out.refs.length; } } if (own) { q = G1(p, { id }); delete q.cells; delete q.def; delete q._r; out.props.push(q); } }); out.cprop = cp;
  // puertas: van en todos los trozos que tocan, con el mismo número
  out.doors = []; D.doors.forEach((d, k) => { const r = d.rect; if (!(r[0] < lx + CH_M && r[2] > lx && r[1] < ly + CH_M && r[3] > ly)) return; const id = base + k, h = Math.imul((T.seed + 7) ^ Math.imul(id + 1, 2654435761), 1597334677) >>> 0; out.doors.push({ id, rect: [r[0] + ox, r[1] + oy, r[2] + ox, r[3] + oy], o: d.o, w: d.w, mat: d.mat, swing: d.swing, kind: d.kind, hinge: [d.hinge[0] + ox, d.hinge[1] + oy], open: false, ang: 0, target: 0, startOpen: d.startOpen, hp: d.hp, locked: d.kind === 'door' && !d.startOpen && h % 100 < 16 }); });
  for (const k of ['lights', 'emitters', 'marks']) out[k] = D[k].filter((q) => inC(q.x, q.y)).map((q) => G1(q)); out.emplacements = []; D.emplacements.forEach((e, k) => { if (inC(e.x, e.y)) out.emplacements.push(G1(e, { id: (s ? s.id : 200 + key) * 8 + k, local: k })); });
  const SP = arm(thin(D.spawns.map((q) => Object.assign({}, q)), diff)), sid = s ? s.id : 200 + key; out.spawns = SP.filter((q) => inC(q.x, q.y)).map((q) => G1(q, { sq: (s ? s.name + ' · ' : '') + q.sq, mount: q.mount === undefined ? undefined : sid * 8 + q.mount, route: q.route ? q.route.map((p) => [p[0] + ox, p[1] + oy]) : undefined }));
  return out;
}
export const transferables = (p) => { const L = []; for (const k in p) if (ArrayBuffer.isView(p[k])) L.push(p[k].buffer); return L; };
