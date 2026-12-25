// Las afueras: el barrio generado (200 × 128 m) puesto en mitad de un mapa mayor, con campo abierto alrededor. La avenida y las calles salen como
// pistas de tierra hasta el borde, y entre medias hay huertos con tapias, palmeras, piedras, chatarra y algún cobertizo caído donde cubrirse. Deja
// claros grandes, lejos de las casas, donde cabe un helicóptero o se puede caer en paracaídas (out.pads). Todo sale de la semilla.
import { World, F_PROP } from './grid.js';
import { GM, SM, trackOf } from './materials.js';
import { buildProcedural } from './procgen.js';
import { placeProp, CAT } from './props.js';
import { RNG, fbm, clamp } from '../core/util.js';
export const TOWN_W = 200, TOWN_H = 128, EDGE = 40, OUT_W = TOWN_W + EDGE * 2, OUT_H = TOWN_H + EDGE * 2;
const M = EDGE, LAY = ['top', 'lo', 'hi', 'smat', 'lmat', 'flag', 'gmat', 'gvar', 'bid', 'dust', 'debris'];

// todo lo que lleva coordenadas en lo que devuelve el generador, desplazado
function move(D, W, w) {
  const seen = new Set(), P = (o) => { if (!o || seen.has(o)) return; seen.add(o); if (Number.isFinite(o.x)) { o.x += M; o.y += M; } }, Q = (r) => { if (!r || seen.has(r)) return; seen.add(r); for (let i = 0; i < r.length; i++) if (typeof r[i] === 'number') r[i] += M; }, X = (o) => { if (!o || typeof o !== 'object' || seen.has(o)) return; if (Array.isArray(o)) { if (o.length && o.every((v) => typeof v === 'number')) Q(o); else { seen.add(o); o.forEach(X); } return; } P(o); };
  for (const p of D.props) { P(p); if (p.cells) p.cells = p.cells.map((i) => (((i / w.gw) | 0) + M * 8) * W.gw + (i % w.gw) + M * 8); }
  for (const d of D.doors) { Q(d.rect); Q(d.hinge); } for (const k of ['lights', 'emitters', 'marks', 'emplacements', 'spawns']) D[k].forEach(P); for (const s of D.spawns) if (s.route) for (const q of s.route) Q(q);
  for (const l of D.labels) { l[1] += M; l[2] += M; } P(D.start); for (const b of D.blocks) Q(b.r); for (const r of D.keep) Q(r); for (const q of D.dbg.rooms) { Q(q.r); X(q.keep); X(q.furn); }
  for (const p of D.plans) { Q(p.r); (p.doors || []).forEach(P); (p.posts || []).forEach(P); for (const q of p.rooms) { Q(q.r); X(q.free); X(q.seats); X(q.spots); } }
  for (const B of W.bld) if (B) B.rects.forEach(Q);
}

export function buildBarrio(W, seed) {
  const w = new World(TOWN_W, TOWN_H), D = buildProcedural(w, seed), R = new RNG((seed ^ 0x3a91c7f5) >>> 0 || 11), sd = seed & 1023, m = M * 8; W.bld = w.bld;
  for (const k of LAY) for (let y = 0; y < w.gh; y++) W[k].set(w[k].subarray(y * w.gw, (y + 1) * w.gw), (y + m) * W.gw + m);
  move(D, W, w); const ay = D.start.y - 0.6, T = (D.town = [M, M, M + TOWN_W, M + TOWN_H]); D.gate = Object.assign({}, D.start); for (const l of D.labels) if (l[0] === 'DESPLIEGUE') l[0] = 'CONTROL VIEJO';
  // por dónde salen las calles: donde la pista toca el borde del barrio
  const road = (gx, gy) => { const i = gy * w.gw + gx; return w.gmat[i] === GM.DIRT && w.gvar[i] >= 8 && w.top[i] <= 0.2; }, exits = []; for (const s of ['n', 's']) { let a = -1; for (let x = 0; x <= w.gw; x++) { const on = x < w.gw && road(x, s === 'n' ? 1 : w.gh - 2); if (on && a < 0) a = x; if (!on && a >= 0) { if (x - a > 32 && x - a < 80) exits.push({ s, c: (a + x) / 16 + M, dr: R.range(-3, 3) }); a = -1; } } }
  const tracks = [{ e: 1, a: [0, ay], b: [M + 4, ay] }, { e: 1, a: [M + TOWN_W - 4, ay], b: [W.wm, ay] }, ...exits.map((q) => (q.s === 'n' ? { a: [q.c, M + 2], b: [q.c + q.dr, 0] } : { a: [q.c, M + TOWN_H - 2], b: [q.c + q.dr, W.hm] }))].map((t) => Object.assign(t, { hw: t.e ? 3.6 : 2.6, an: trackOf(Math.atan2(t.b[1] - t.a[1], t.b[0] - t.a[0])) }));
  const onRoad = (x, y) => { let b = 1e9, an = 0; for (const t of tracks) { const dx = t.b[0] - t.a[0], dy = t.b[1] - t.a[1], L = dx * dx + dy * dy, k = clamp(((x - t.a[0]) * dx + (y - t.a[1]) * dy) / L, 0, 1), e = k * k * (3 - 2 * k), px = t.a[0] + dx * (t.e ? k : e), py = t.a[1] + dy * k, d = Math.hypot(x - px, y - py) - t.hw; if (d < b) { b = d; an = t.an; } } return [b, an]; };
  const inTown = (x, y, k = 0) => x > T[0] - k && x < T[2] + k && y > T[1] - k && y < T[3] + k;
  // ---- suelo: tierra, arena y rastrojo, con ruido; el borde del barrio se deshace en él
  for (let cy = 0; cy < W.gh; cy++) for (let cx = 0; cx < W.gw; cx++) {
    const x = (cx + 0.5) / 8, y = (cy + 0.5) / 8, i = cy * W.gw + cx, a = fbm(x * 0.035, y * 0.035, 3, sd), b = fbm(x * 0.19, y * 0.19, 3, sd + 3);
    if (inTown(x, y)) { const e = Math.min(x - T[0], T[2] - x, y - T[1], T[3] - y); if (e < b * 7 - 2 && !W.bid[i] && W.top[i] < 0.05 && W.hi[i] <= W.lo[i] && !(W.flag[i] & F_PROP) && Math.abs(y - ay) > 5) { const [d] = onRoad(x, y); if (d > 0.3) { W.gmat[i] = GM.DIRT; W.gvar[i] = 0; } } continue; }
    const near = Math.hypot(Math.max(T[0] - x, 0, x - T[2]), Math.max(T[1] - y, 0, y - T[3])) < 2 + b * 13; let g = near ? (b > 0.6 ? GM.GRASS : GM.DIRT) : a > 0.57 ? GM.SAND : b > 0.63 ? GM.GRASS : a > 0.5 && b > 0.52 ? GM.GRAVEL : GM.DIRT, v = 0; const [d, an] = onRoad(x, y); if (d < (b - 0.5) * 1.4) { g = GM.DIRT; v = an; } else if (d < 0.8 + b) g = GM.GRAVEL; W.gmat[i] = g; W.gvar[i] = v;
  }
  // ---- claros: uno por lado y las cuatro esquinas; ahí no se pone nada alto
  const pads = (D.pads = [[19, 19], [W.wm - 20, 19], [19, W.hm - 19], [W.wm - 20, W.hm - 19], [W.wm * R.range(0.36, 0.64), 18], [W.wm * R.range(0.36, 0.64), W.hm - 18], [18, ay + (ay > W.hm / 2 ? -34 : 34)], [W.wm - 18, ay + (ay > W.hm / 2 ? -34 : 34)]].map(([x, y]) => ({ x: x + R.range(-3, 3), y: y + R.range(-2, 2), r: 12.5 })).filter((p) => onRoad(p.x, p.y)[0] > 6));
  const used = [], free = (x, y, r, padK = 1) => x > r + 1 && y > r + 1 && x < W.wm - r - 1 && y < W.hm - r - 1 && !inTown(x, y, r + 0.8) && onRoad(x, y)[0] > r + 0.7 && pads.every((p) => Math.hypot(p.x - x, p.y - y) > p.r * padK + r) && used.every((q) => Math.hypot(q[0] - x, q[1] - y) > q[2] + r);
  const put = (type, x, y, rot, o = {}, pk = 1, gap = 0.5) => { const c = CAT[type], s = o.scale || 1, r = Math.hypot(c.w, c.d) / 2 * s; if (!free(x, y, r, pk)) return null; used.push([x, y, r + gap]); const p = placeProp(W, Object.assign({ type, x, y, rot, v: R.int(0, 999) }, o)); D.props.push(p); return p; };
  const any = (f) => { for (let k = 0; k < 40; k++) { const x = R.range(3, W.wm - 3), y = R.range(3, W.hm - 3); if (!inTown(x, y) && f(x, y)) return [x, y]; } return null; };
  const wall = (x0, y0, x1, y1, h, mat, pal) => W.rect(x0, y0, x1, y1, (i, cx, cy) => { const x = (cx + 0.5) / 8, y = (cy + 0.5) / 8; if (!inTown(x, y, 0.6) && onRoad(x, y)[0] > 1.4) W._solid(i, h, mat, pal); });
  // ---- huertos: tapia baja de adobe, rota a trozos, con olivos o palmeras dentro
  for (let k = 0, n = 0; k < 160 && n < 7; k++) { const a = R.range(15, 25), b = R.range(12, 19), x = R.range(2, W.wm - a - 2), y = R.range(2, W.hm - b - 2), r = [x, y, x + a, y + b]; if (r[0] < T[2] + 3 && r[2] > T[0] - 3 && r[1] < T[3] + 3 && r[3] > T[1] - 3) continue; if (pads.some((p) => p.x > r[0] - p.r && p.x < r[2] + p.r && p.y > r[1] - p.r && p.y < r[3] + p.r) || used.some((q) => q[3] && r[0] < q[3][2] + 4 && r[2] > q[3][0] - 4 && r[1] < q[3][3] + 4 && r[3] > q[3][1] - 4)) continue; let bad = 0; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) if (onRoad(x + a * i / 4, y + b * j / 4)[0] < 2) bad = 1; if (bad) continue; n++; used.push([-99, -99, 0, r]);
    for (const [hz, c, p, q] of [[1, r[1], r[0], r[2]], [1, r[3], r[0], r[2]], [0, r[0], r[1], r[3]], [0, r[2], r[1], r[3]]]) for (let u = p; u < q - 1; ) { const l = Math.min(q, u + R.range(3.5, 8)), h = R.range(0.85, 1.25); if (hz) wall(u, c - 0.17, l, c + 0.17, h, SM.ADOBE, 0); else wall(c - 0.17, u, c + 0.17, l, h, SM.ADOBE, 0); u = l + R.range(1.6, 3.6); }
    const t = R.pick(['olive', 'olive', 'palm']), st = t === 'palm' ? 6.4 : 5; W.rect(r[0] + 0.4, r[1] + 0.4, r[2] - 0.4, r[3] - 0.4, (i, cx, cy) => { if (W.top[i] < 0.05 && ((cy / 8) * 0.9) % 1 < 0.42 + 0.3 * fbm(cx / 14, cy / 14, 2, 9)) W.gmat[i] = GM.GRASS; }); for (let v = r[1] + 2.6; v < r[3] - 1.6; v += st) for (let u = r[0] + 2.6; u < r[2] - 1.6; u += st) if (R.chance(0.72)) put(t, u + R.range(-0.7, 0.7), v + R.range(-0.7, 0.7), R.range(0, 6)); for (let q = 0; q < 2; q++) put(R.pick(['haybale', 'shrub', 'rocks']), R.range(r[0] + 1.5, r[2] - 1.5), R.range(r[1] + 1.5, r[3] - 1.5), R.range(0, 6));
  }
  // ---- restos: lo que da cobertura entre la entrada y las primeras casas
  for (const [t, n, o] of [['car_wreck', 4], ['rubble', 9], ['tires', 6], ['barrel', 5], ['car_pickup', 1, { color: 3 }], ['container', 1, { col: 0 }], ['jersey', 6], ['trash', 7], ['water_tank', 2]]) for (let k = 0; k < n; k++) any((x, y) => { const d = onRoad(x, y)[0]; return d < 24 && put(t, x, y, R.range(0, 6.28), o ? Object.assign({}, o) : t === 'rubble' ? { scale: R.range(0.8, 1.3) } : {}); });
  for (let k = 0; k < 46; k++) any((x, y) => put('rocks', x, y, R.range(0, 6), { scale: R.range(0.6, 1.9) })); for (let k = 0; k < 70; k++) any((x, y) => put('shrub', x, y, R.range(0, 6), { scale: R.range(0.55, 1.15) }, 0.7)); for (let k = 0; k < 16; k++) any((x, y) => put('palm', x, y, R.range(0, 6), {}, 1, 3)); for (let k = 0; k < 9; k++) any((x, y) => put('olive', x, y, R.range(0, 6), {}, 1, 3));
  for (let x = 3; x < W.wm; x += 12) if (!inTown(x, ay)) put('pole', x, ay - 7.1, 0, { cable: 12 }, 0.3);
  // hierbajos y piedras sueltas, planos
  const deco = { weeds: [1.0, 0.7], stones: [1.1, 0.8], drift: [2.8, 1.1], litter: [1.6, 1.2], tyre: [0.72, 0.72], bones: [0.5, 0.4], dung: [0.5, 0.4], bricks: [1.0, 0.7] }, DK = ['weeds', 'weeds', 'weeds', 'stones', 'stones', 'drift', 'drift', 'litter', 'dung', 'bricks', 'bones', 'tyre']; for (let k = 0; k < 520; k++) { const x = R.range(2, W.wm - 2), y = R.range(2, W.hm - 2), i = W.idx(x, y); if (inTown(x, y, 1) || W.top[i] > 0.05 || W.flag[i] & F_PROP || (onRoad(x, y)[0] < 0.2)) continue; const t = R.pick(DK), rot = +R.range(0, 6.28).toFixed(3), v = R.int(0, 7); if (t === 'drift') continue; /* la arena se amontona contra algo, no en mitad del campo */ D.props.push({ type: 'deco', k: t, x: +x.toFixed(3), y: +y.toFixed(3), rot, v, w: deco[t][0], d: deco[t][1], deco: 1, cells: [], hp: 0 }); }
  // quien viene a pie empieza en el borde este, al otro lado del control viejo
  D.start = { x: W.wm - 7, y: ay + 0.6, dir: Math.PI }; W.computeBlock(); W.buildNav();
  { const n = W.nearestNav(D.start.x, D.start.y, 6); if (n >= 0) { const p = W.navXY(n); D.start.x = p[0]; D.start.y = p[1]; } } return D;
}
