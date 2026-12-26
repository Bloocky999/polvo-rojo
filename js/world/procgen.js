// Mapas generados a partir de una semilla: un barrio de ciudad del desierto con la misma
// lógica que el sector Bravo. Una avenida este-oeste por la que entra el equipo, calles
// transversales, callejones o un wadi, y manzanas con una función: viviendas con patio,
// tiendas frente a la avenida, zona industrial, complejo amurallado, puesto de control,
// gasolinera, obra, palmeral. Los edificios se trazan por habitaciones conectadas por
// puertas; cada habitación se amuebla según su uso sin tapar puertas ni ventanas, y se
// comprueba que se puede ir de cualquier puerta a cualquier otra.
import { GM, SM } from './materials.js';
import { placeProp, CAT } from './props.js';
import { RNG, fbm } from '../core/util.js';
import { dress } from './dress.js';

const T = 0.25;
const sn = (v, s = 0.5) => Math.round(v / s) * s;
const NRM = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
const ANG = { n: -Math.PI / 2, s: Math.PI / 2, e: 0, w: Math.PI };
const OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
const SIDES = ['n', 's', 'e', 'w'];
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const inside = (a, b) => a[0] >= b[0] - 1e-6 && a[1] >= b[1] - 1e-6 && a[2] <= b[2] + 1e-6 && a[3] <= b[3] + 1e-6;
const grow = (r, g) => [r[0] - g, r[1] - g, r[2] + g, r[3] + g];
const onSide = (rr, r, s) => Math.abs(s === 'n' ? rr[1] - r[1] : s === 's' ? rr[3] - r[3] : s === 'w' ? rr[0] - r[0] : rr[2] - r[2]) < 0.01;
const seg = (r, s) => (s === 'n' ? { o: 'h', c: r[1], a: r[0], b: r[2] } : s === 's' ? { o: 'h', c: r[3], a: r[0], b: r[2] } : s === 'w' ? { o: 'v', c: r[0], a: r[1], b: r[3] } : { o: 'v', c: r[2], a: r[1], b: r[3] });
// orientación de un objeto apoyado en una pared cuyo interior mira hacia n: el fondo (−y local) contra la pared
const rotWall = (s) => { const [nx, ny] = NRM[OPP[s]]; return Math.atan2(-nx, ny); };
// cama, colchón, litera: la cabecera (+x local) contra la pared
const rotHead = (s) => { const [nx, ny] = NRM[OPP[s]]; return Math.atan2(-ny, -nx); };
const SECTORS = ['Alfa', 'Charlie', 'Delta', 'Eco', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Kilo', 'Lima', 'Mike', 'Óscar', 'Sierra', 'Tango', 'Víctor', 'Zulú'];
export const sectorName = (seed) => 'Sector ' + SECTORS[(seed >>> 0) % SECTORS.length];

// opt.town: población de un territorio grande, sin zona de despliegue; las vías llegan a los cuatro bordes. ay: altura de la
// avenida (la fija el territorio, para que empalme con la carretera). budget: efectivos a plena fuerza
export const PLAZA = [46, 34]; // ancho y fondo de la plaza mayor de una capital, en metros
export function buildProcedural(world, seed, opt = {}) {
  seed = seed >>> 0; const TOWN = !!opt.town;
  const W = world, R = new RNG((seed ^ 0x5bd1e995) >>> 0 || 7);
  const out = { props: [], doors: [], lights: [], emitters: [], spawns: [], marks: [], emplacements: [], labels: [], start: null, seed, name: sectorName(seed), zones: [], dbg: { rooms: [] } };
  const KEEP = []; // zonas que ningún objeto puede ocupar: delante y detrás de puertas y ventanas
  const P = (type, x, y, rot = 0, o = {}) => { const inst = placeProp(W, Object.assign({ type, x, y, rot, v: R.int(0, 999) }, o)); out.props.push(inst); return inst; };
  const L = (x, y, z, r, color, int, o = {}) => out.lights.push(Object.assign({ x, y, z, r, color, int }, o));
  const E = (key, x, y, gain = 1) => out.emitters.push({ key, x, y, gain });
  const M = (type, x, y, w = 1, h = 1, rot = 0, o = {}) => out.marks.push(Object.assign({ type, x, y, w, h, rot }, o));
  const wallSeg = (x0, y0, x1, y1, h, mat, pal) => W.solid(x0, y0, x1, y1, h, mat, pal);
  // huella aproximada (caja que contiene el objeto girado)
  const foot = (type, x, y, rot, o = {}) => { const d = CAT[type], s = o.scale || 1, w = (o.w || d.w) * s, dd = (o.d || d.d) * s; const c = Math.abs(Math.cos(rot)), si = Math.abs(Math.sin(rot)); const hx = (w * c + dd * si) / 2, hy = (w * si + dd * c) / 2; return [x - hx, y - hy, x + hx, y + hy]; };
  // ¿está libre el suelo? (sin muros, objetos ni zonas reservadas)
  const areaFree = (r) => {
    if (r[0] < 0.3 || r[1] < 0.3 || r[2] > W.wm - 0.3 || r[3] > W.hm - 0.3) return false;
    for (const k of KEEP) if (hit(r, k)) return false;
    let ok = true; W.rect(r[0], r[1], r[2], r[3], (i) => { if (ok && (W.flag[i] & 4 || (W.top[i] > 0.05 && !(W.hi[i] > W.lo[i] && W.lo[i] < 0.05)))) ok = false; }); return ok;
  };
  // objeto de exterior: solo si cabe sin tapar nada
  const tryP = (type, x, y, rot = 0, o = {}) => { const d = CAT[type]; if (d.h > 0 && !areaFree(grow(foot(type, x, y, rot, o), 0.05))) return null; return P(type, x, y, rot, o); };
  const scatter = (r, type, n, o = {}, rotF) => { let k = 0; for (let t = 0; t < n * 12 && k < n; t++) { const rot = rotF ? rotF() : R.pick([0, Math.PI / 2, R.range(0, 6.28)]); const f = foot(type, 0, 0, rot, o), hx = f[2], hy = f[3]; if (r[2] - r[0] < 2 * hx + 0.2 || r[3] - r[1] < 2 * hy + 0.2) return k; if (tryP(type, R.range(r[0] + hx + 0.1, r[2] - hx - 0.1), R.range(r[1] + hy + 0.1, r[3] - hy - 0.1), rot, typeof o === 'function' ? o() : o)) k++; } return k; };

  function door(x, y, o, w, mat = SM.DOOR_WOOD, swing = 1, kind = 'door', open = false, t = T) {
    const id = out.doors.length;
    const r = o === 'h' ? [x - w / 2, y - t / 2, x + w / 2, y + t / 2] : [x - t / 2, y - w / 2, x + t / 2, y + w / 2];
    W.doorCells(r[0], r[1], r[2], r[3], id, mat);
    const hinge = o === 'h' ? [x - w / 2, y] : [x, y - w / 2];
    out.doors.push({ id, rect: r, o, w, mat, swing, kind, hinge, open: false, ang: 0, target: 0, startOpen: open, hp: mat === SM.DOOR_WOOD ? 3 : 99 });
    keepDoor(x, y, o, w);
  }
  // la hoja barre un cuarto de círculo a cada lado: nada se coloca ahí
  const keepDoor = (x, y, o, w) => { const a = w / 2 + 0.3, p = w + 0.3; KEEP.push(o === 'h' ? [x - a, y - p, x + a, y + p] : [x - p, y - a, x + p, y + a]); };
  const keepWin = (x, y, o, w) => { const a = w / 2 + 0.25, p = 0.95; KEEP.push(o === 'h' ? [x - a, y - p, x + a, y + p] : [x - p, y - a, x + p, y + a]); };
  function parapets(bid, h, p) {
    if (p <= 0) return;
    const B = W.bld[bid]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const r of B.rects) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[2]); y1 = Math.max(y1, r[3]); }
    const gw = W.gw, ring = [];
    W.rect(x0, y0, x1, y1, (i, x, y) => {
      if (W.bid[i] !== bid) return;
      let edge = false; for (let dy = -2; dy <= 2 && !edge; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= gw || Y >= W.gh || W.bid[Y * gw + X] !== bid) { edge = true; break; } }
      if (edge && W.top[i] >= h && !(W.hi[i] > W.lo[i] && W.lo[i] < 0.05)) ring.push(i);
    });
    for (const i of ring) W.top[i] = h + p;
  }
  const EMP = (kind, x, y, dir, arc, ring = 1.55) => { const id = out.emplacements.length; out.emplacements.push({ id, kind, x, y, dir, arc }); const n = 7; for (let k = 0; k < n; k++) { const a = dir - Math.PI * 0.62 + k * (Math.PI * 1.24 / (n - 1)); P('sandbags', x + Math.cos(a) * ring, y + Math.sin(a) * ring, a + Math.PI / 2, { w: 1.0 }); } P('ammo', x - Math.cos(dir) * 1.1 + Math.cos(dir + 1.6) * 0.7, y - Math.sin(dir) * 1.1 + Math.sin(dir + 1.6) * 0.7, dir); KEEP.push([x - ring - 0.6, y - ring - 0.6, x + ring + 0.6, y + ring + 0.6]); return id; };
  const hx = (x0, y0, x1, y1) => { const horiz = x1 - x0 > y1 - y0; const n = Math.max(1, Math.round((horiz ? x1 - x0 : y1 - y0) / 1.05)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; P('hesco', horiz ? x0 + (x1 - x0) * t : (x0 + x1) / 2, horiz ? (y0 + y1) / 2 : y0 + (y1 - y0) * t, 0); } };

  // ---------------------------------------------------------------- milicia
  let cellN = 0; const cellName = () => String.fromCharCode(65 + (cellN++ % 26)) + (cellN > 26 ? cellN : '');
  const S = (sq, x, y, dir, wpn, st, route, o = {}) => out.spawns.push(Object.assign({ sq, x, y, dir, wpn, st, route }, o));
  const rifle = () => (R.chance(0.65) ? 'akm' : 'ak74');

  // ================================================================ PLANTAS
  function bsp(r, minS, maxS, outR) {
    const w = r[2] - r[0], h = r[3] - r[1];
    if ((w <= maxS && h <= maxS) || Math.max(w, h) < minS * 2) { outR.push(r); return; }
    const vert = w > h ? true : w < h ? false : R.chance(0.5), a = vert ? r[0] : r[1], Ln = vert ? w : h;
    let c = sn(a + R.range(minS, Ln - minS)); c = Math.min(Math.max(c, Math.ceil((a + minS) * 2) / 2), Math.floor((a + Ln - minS) * 2) / 2);
    if (vert) { bsp([r[0], r[1], c, r[3]], minS, maxS, outR); bsp([c, r[1], r[2], r[3]], minS, maxS, outR); }
    else { bsp([r[0], r[1], r[2], c], minS, maxS, outR); bsp([r[0], c, r[2], r[3]], minS, maxS, outR); }
  }
  function strip(r, alongX, minS, maxS) {
    const res = [], a0 = alongX ? r[0] : r[1], a1 = alongX ? r[2] : r[3]; let a = a0;
    while (a1 - a > maxS) { let b = sn(a + R.range(minS, maxS)); if (a1 - b < minS) b = sn((a + a1) / 2); res.push(alongX ? [a, r[1], b, r[3]] : [r[0], a, r[2], b]); a = b; }
    res.push(alongX ? [a, r[1], a1, r[3]] : [r[0], a, r[2], a1]); return res;
  }
  // pared común entre dos habitaciones
  function shared(a, b) {
    if (Math.abs(a[2] - b[0]) < 0.01 || Math.abs(b[2] - a[0]) < 0.01) { const c = Math.abs(a[2] - b[0]) < 0.01 ? a[2] : a[0], lo = Math.max(a[1], b[1]), hi = Math.min(a[3], b[3]); return hi - lo > 0 ? { o: 'v', c, lo, hi } : null; }
    if (Math.abs(a[3] - b[1]) < 0.01 || Math.abs(b[3] - a[1]) < 0.01) { const c = Math.abs(a[3] - b[1]) < 0.01 ? a[3] : a[1], lo = Math.max(a[0], b[0]), hi = Math.min(a[2], b[2]); return hi - lo > 0 ? { o: 'h', c, lo, hi } : null; }
    return null;
  }
  const doorOn = (sh, w, ext) => { const m = 0.6 + w / 2; if (sh.hi - sh.lo < 2 * m) return null; const p = sn(R.range(sh.lo + m, sh.hi - m), 0.25); return sh.o === 'v' ? { x: sh.c, y: p, o: 'v', w, ext } : { x: p, y: sh.c, o: 'h', w, ext }; };

  // kind: house · apt · shop · villa · barracks · farm · office · guard
  function plan(r, front, kind, blind = []) {
    const back = OPP[front], vertF = front === 'n' || front === 's', rooms = [];
    const D = vertF ? r[3] - r[1] : r[2] - r[0], Lw = vertF ? r[2] - r[0] : r[3] - r[1];
    let ent = -1, hall = -1;
    if (kind === 'apt' && D >= 9 && Lw >= 9) {
      const cw = 2, mid = sn((vertF ? r[0] + r[2] : r[1] + r[3]) / 2 - cw / 2);
      const C = vertF ? [mid, r[1], mid + cw, r[3]] : [r[0], mid, r[2], mid + cw];
      rooms.push({ r: C, type: 'hall' }); hall = ent = 0;
      const A = vertF ? [r[0], r[1], mid, r[3]] : [r[0], r[1], r[2], mid], B = vertF ? [mid + cw, r[1], r[2], r[3]] : [r[0], mid + cw, r[2], r[3]];
      for (const side of [A, B]) for (const q of strip(side, !vertF, 3.2, 5.6)) rooms.push({ r: q });
    } else if ((kind === 'shop' || kind === 'garage') && D >= 7.5) {
      const sd = sn(Math.min(D - 3, kind === 'garage' ? R.range(7, 9) : R.range(5, 6.5)));
      const F = front === 's' ? [r[0], r[3] - sd, r[2], r[3]] : front === 'n' ? [r[0], r[1], r[2], r[1] + sd] : front === 'w' ? [r[0], r[1], r[0] + sd, r[3]] : [r[2] - sd, r[1], r[2], r[3]];
      const Bk = front === 's' ? [r[0], r[1], r[2], r[3] - sd] : front === 'n' ? [r[0], r[1] + sd, r[2], r[3]] : front === 'w' ? [r[0] + sd, r[1], r[2], r[3]] : [r[0], r[1], r[2] - sd, r[3]];
      rooms.push({ r: F, type: kind }); ent = 0; const q = []; bsp(Bk, 2.8, 5.2, q); for (const x of q) rooms.push({ r: x });
    } else if (kind === 'court' && D >= 10 && Lw >= 10.5) { // casa con patio: las habitaciones lo rodean y dan todas a él
      const a0 = vertF ? r[0] : r[1], a1 = vertF ? r[2] : r[3], b0 = vertF ? r[1] : r[0], b1 = vertF ? r[3] : r[2], M = (p, q, s, t) => (vertF ? [p, q, s, t] : [q, p, t, s]), e0 = sn(R.range(3.1, 3.7)), e1 = sn(R.range(3.0, 3.6)), s0 = sn(R.range(3.0, 3.8)), two = Lw >= 12.5 && R.chance(0.7), s1 = two ? sn(R.range(3.0, 3.6)) : 0, p0 = b0 + e0, p1 = b1 - e1;
      rooms.push({ r: M(a0 + s0, p0, a1 - s1, p1), type: 'patio' }); hall = 0; for (const q of [M(a0, b0, a1, p0), M(a0, p1, a1, b1)]) for (const x of strip(q, vertF, 3.4, 6.2)) rooms.push({ r: x }); rooms.push({ r: M(a0, p0, a0 + s0, p1) }); if (two) rooms.push({ r: M(a1 - s1, p0, a1, p1) });
    } else { const q = []; bsp(r, kind === 'guard' ? 9 : TOWN ? 2.9 : R.pick([2.9, 3.2, 3.6]), kind === 'villa' ? 7 : kind === 'barracks' ? 6.5 : TOWN ? 5.8 : R.pick([5.2, 6.2, 7.4]), q); for (const x of q) rooms.push({ r: x }); }
    const area = (rm) => (rm.r[2] - rm.r[0]) * (rm.r[3] - rm.r[1]);
    if (ent < 0) { let best = -1; rooms.forEach((rm, i) => { if (onSide(rm.r, r, front) && area(rm) > best) { best = area(rm); ent = i; } }); }
    // puertas interiores: árbol aleatorio desde la entrada y algún paso extra para flanquear
    const doors = [], adj = [];
    for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) { const sh = shared(rooms[i].r, rooms[j].r); if (sh && sh.hi - sh.lo >= 2.2) adj.push([i, j, sh]); }
    const seen = new Set([ent]), used = new Set();
    if (hall >= 0) { for (const e of adj) if (e[0] === hall || e[1] === hall) { const d = doorOn(e[2], 0.95); if (d) { doors.push(d); seen.add(e[0]); seen.add(e[1]); used.add(e); } } }
    for (let guard = 0; seen.size < rooms.length && guard < 200; guard++) {
      const cand = adj.filter((e) => !used.has(e) && seen.has(e[0]) !== seen.has(e[1])); if (!cand.length) break;
      const e = R.pick(cand), d = doorOn(e[2], 0.95); used.add(e); if (!d) continue; doors.push(d); seen.add(e[0]); seen.add(e[1]);
    }
    let extra = 0; for (const e of adj) if (!used.has(e) && extra < 2 && R.chance(kind === 'villa' ? 0.4 : 0.2)) { const d = doorOn(e[2], 0.95); if (d) { doors.push(d); extra++; } }
    // tipos de habitación
    const rest = rooms.map((rm, i) => i).filter((i) => i !== ent && i !== hall).sort((a, b) => area(rooms[b]) - area(rooms[a]));
    if (rooms[ent] && !rooms[ent].type) rooms[ent].type = kind === 'shop' ? 'shop' : kind === 'garage' ? 'garage' : kind === 'barracks' ? 'bunk' : kind === 'farm' ? 'stable' : kind === 'office' || kind === 'guard' ? 'office' : 'living';
    const order = { house: ['kitchen', 'bedroom', 'bedroom', 'storage', 'bedroom'], court: ['living', 'kitchen', 'bedroom', 'bedroom', 'storage', 'bedroom', 'storage'], apt: ['living', 'kitchen', 'bedroom', 'bedroom', 'storage', 'living', 'bedroom', 'kitchen'], shop: ['storage', 'office', 'bedroom'], villa: ['command', 'bedroom', 'kitchen', 'militia', 'bedroom', 'storage'], barracks: ['command', 'storage', 'bunk'], farm: ['living', 'bedroom', 'storage'], office: ['storage', 'office'], garage: ['office', 'storage'], guard: ['office'] }[kind] || ['storage'];
    rest.forEach((i, k) => { const a = area(rooms[i]); let t = order[k % order.length]; if (a < 7.5 && t !== 'kitchen') t = 'storage'; if (t === 'kitchen' && a < 6) t = 'storage'; rooms[i].type = t; });
    // puertas exteriores: la principal a la calle y, a veces, otra trasera
    // puerta exterior: primero en la habitación preferida y, si no cabe, en otra de esa fachada o más estrecha
    const ext = (side, w) => { const cands = rooms.map((rm, i) => i).filter((i) => onSide(rooms[i].r, r, side)); if (!cands.length) return null; const pref = side === front ? (cands.includes(ent) ? [ent] : []) : hall >= 0 && cands.includes(hall) ? [hall] : [];
      for (const i of pref.concat(shuffle(cands.filter((c) => !pref.includes(c))))) { const s = seg(rooms[i].r, side);
        if (i === hall) return { x: s.o === 'h' ? (s.a + s.b) / 2 : s.c, y: s.o === 'h' ? s.c : (s.a + s.b) / 2, o: s.o, w: Math.min(w, 1.2), ext: side, room: i };
        for (const ww of [w, Math.min(w, 1.8), 1.0, 0.95]) { const d = doorOn({ o: s.o, c: s.c, lo: s.a, hi: s.b }, ww, side); if (d) { d.room = i; return d; } } }
      return null; };
    let fd = ext(front, kind === 'shop' ? R.pick([1.8, 2.0, 2.4]) : kind === 'garage' ? 3.2 : kind === 'villa' ? 1.6 : R.pick([1.0, 1.0, 1.1, 1.2]));
    if (!fd) for (const s2 of SIDES) if (s2 !== front && !blind.includes(s2) && !fd) fd = ext(s2, 1.0);
    if (fd) { if ((kind === 'shop' || kind === 'garage') && fd.w >= 1.8) { fd.kind = 'shutter'; fd.mat = SM.DOOR_METAL; fd.open = R.chance(kind === 'garage' ? 0.7 : 0.45); } else fd.mat = R.chance(0.45) ? SM.DOOR_METAL : SM.DOOR_WOOD; doors.push(fd); }
    let bd = null; if (!blind.includes(back) && (kind === 'apt' || kind === 'barracks' || R.chance(kind === 'shop' ? 0.8 : 0.6))) { bd = ext(back, 1.0); if (bd) { bd.mat = SM.DOOR_METAL; doors.push(bd); } }
    // ventanas en las fachadas libres, lejos de puertas y esquinas
    const wins = [];
    for (const rm of rooms) for (const s of SIDES) {
      if (!onSide(rm.r, r, s) || blind.includes(s)) continue;
      const g = seg(rm.r, s), Ls = g.b - g.a, shopF = rm.type === 'shop' && s === front;
      const n = Ls < 2.6 ? 0 : Ls < 5.6 ? 1 : 2; if (!n || rm.type === 'hall' && s !== front && s !== back) continue;
      for (let k = 0; k < n; k++) {
        const p = sn(g.a + (Ls * (k + 0.5)) / n, 0.25), ww = shopF ? R.pick([1.4, 1.6, 1.8]) : kind === 'barracks' || kind === 'guard' ? 1.0 : R.pick([1.0, 1.2, 1.2, 1.4]);
        if (doors.some((d) => d.o === g.o && Math.abs((d.o === 'h' ? d.y : d.x) - g.c) < 0.01 && Math.abs((d.o === 'h' ? d.x : d.y) - p) < (d.w + ww) / 2 + 0.35)) continue;
        if (p - ww / 2 < g.a + 0.45 || p + ww / 2 > g.b - 0.45) continue;
        wins.push(g.o === 'h' ? { x: p, y: g.c, o: 'h', w: ww, sill: shopF ? 0.6 : 1.0, head: shopF ? 2.2 : 2.1, side: s } : { x: g.c, y: p, o: 'v', w: ww, sill: shopF ? 0.6 : 1.0, head: shopF ? 2.2 : 2.1, side: s });
      }
    }
    return { r, front, kind, rooms, doors, wins };
  }

  const FLOOR = { garage: [GM.GARAGE], living: [GM.TERRAZZO, GM.TILE], bedroom: [GM.TILE, GM.WOODF], kitchen: [GM.TILE], storage: [GM.TILE, GM.SLAB], hall: [GM.TERRAZZO], shop: [GM.TERRAZZO, GM.TILE], command: [GM.TILE, GM.TERRAZZO], militia: [GM.TILE], bunk: [GM.TILE], office: [GM.TILE], stable: [GM.DIRT], patio: [GM.TILE, GM.DIRT, GM.SLAB] };
  let bCount = 0; const PLANS = [];
  // construye la planta: suelos, muros, huecos, puertas, techo y mobiliario
  function raise(pl, st = {}) {
    const wh = st.wallH || 3.0, mat = st.mat || SM.PLASTER, pal = st.pal ?? 0;
    for (const rm of pl.rooms) { const f = FLOOR[rm.type] || [GM.TILE]; rm.gm = rm.type === 'patio' ? R.pick(f) : st.floor ?? R.pick(f); W.ground(rm.r[0], rm.r[1], rm.r[2], rm.r[3], rm.gm, R.int(0, 3)); }
    for (const rm of pl.rooms) { const r = rm.r; wallSeg(r[0] - T / 2, r[1] - T / 2, r[2] + T / 2, r[1] + T / 2, wh, mat, pal); wallSeg(r[0] - T / 2, r[3] - T / 2, r[2] + T / 2, r[3] + T / 2, wh, mat, pal); wallSeg(r[0] - T / 2, r[1] - T / 2, r[0] + T / 2, r[3] + T / 2, wh, mat, pal); wallSeg(r[2] - T / 2, r[1] - T / 2, r[2] + T / 2, r[3] + T / 2, wh, mat, pal); }
    for (const w of pl.wins) { if (w.o === 'h') W.window(w.x - w.w / 2, w.y - T / 2, w.x + w.w / 2, w.y + T / 2, w.sill, w.head); else W.window(w.x - T / 2, w.y - w.w / 2, w.x + T / 2, w.y + w.w / 2, w.sill, w.head); keepWin(w.x, w.y, w.o, w.w); }
    for (const d of pl.doors) {
      if (st.ruin) { if (d.o === 'h') W.opening(d.x - d.w / 2, d.y - T / 2, d.x + d.w / 2, d.y + T / 2, 2.3); else W.opening(d.x - T / 2, d.y - d.w / 2, d.x + T / 2, d.y + d.w / 2, 2.3); keepDoor(d.x, d.y, d.o, d.w); }
      else door(d.x, d.y, d.o, d.w, d.mat || SM.DOOR_WOOD, R.chance(0.5) ? 1 : -1, d.kind || 'door', d.open || (!d.ext && R.chance(0.3)));
    }
    let bid = 0;
    if (!st.noRoof && bCount < 230) {
      bid = W.addBuilding({ roof: st.roof ?? 0, tint: st.tint ?? R.int(0, 2), name: st.name || 'Edificio' }); bCount++;
      for (const rm of pl.rooms) if (rm.type !== 'patio') W.roof(bid, rm.r[0] - T / 2, rm.r[1] - T / 2, rm.r[2] + T / 2, rm.r[3] + T / 2, st.h || 3.2, 0);
      parapets(bid, st.h || 3.2, st.parapet ?? 0.35); { const pt = pl.rooms.filter((rm) => rm.type === 'patio').map((rm) => rm.r); if (pt.length) W.bld[bid].patios = pt; } /* sin techo, pero se cruza y se limpia como las demás */
    }
    pl.bid = bid; pl.posts = []; PLANS.push(pl);
    for (const rm of pl.rooms) { if (rm.type !== 'patio') { furnish(pl, rm, st); continue; } const q = grow(rm.r, -0.5), cx = (q[0] + q[2]) / 2, cy = (q[1] + q[3]) / 2; if (R.chance(0.65)) tryP(R.pick(['olive', 'olive', 'palm']), cx + R.range(-0.5, 0.5), cy + R.range(-0.4, 0.4), R.range(0, 6), { scale: R.range(0.6, 0.85) }); for (const t of shuffle(['water_tank', 'chair_p', 'crate_s', 'gascyl', 'barrel']).slice(0, 2)) scatter(q, t, 1); if (R.chance(0.5)) P('laundry', cx, cy, rm.r[2] - rm.r[0] > rm.r[3] - rm.r[1] ? 0 : Math.PI / 2, { w: Math.max(2, Math.max(q[2] - q[0], q[3] - q[1]) - 0.6) }); L(cx, cy, 2.8, 7, [1.0, 0.8, 0.52], 0.7, { night: 1, kind: 'bulb' }); pl.posts.push({ x: cx + 0.9, y: cy + 0.9, dir: R.range(-3, 3), kind: 'room', room: rm }); }
    return pl;
  }

  // ================================================================ MOBILIARIO
  // Cada habitación se amuebla con lo que le corresponde. Reglas: los objetos van contra la pared
  // o en el centro, nunca en la zona de barrido de una puerta (a ambos lados) ni delante de una
  // ventana; los que se usan de frente (encimeras, armarios) dejan paso delante; y al final se
  // comprueba que se puede ir andando de cada puerta a todas las demás de la habitación.
  function furnish(pl, rm, st) {
    const r = rm.r, I = [r[0] + 0.13, r[1] + 0.13, r[2] - 0.13, r[3] - 0.13], w = I[2] - I[0], h = I[3] - I[1];
    const keep = [], doorPts = [], winPosts = [];
    for (const d of pl.doors) {
      const onWall = d.o === 'h' ? Math.abs(d.y - r[1]) < 0.01 || Math.abs(d.y - r[3]) < 0.01 : Math.abs(d.x - r[0]) < 0.01 || Math.abs(d.x - r[2]) < 0.01;
      const along = d.o === 'h' ? d.x > r[0] && d.x < r[2] : d.y > r[1] && d.y < r[3]; if (!onWall || !along) continue;
      const a = d.w / 2 + 0.3, p = d.w + 0.3; keep.push(d.o === 'h' ? [d.x - a, d.y - p, d.x + a, d.y + p] : [d.x - p, d.y - a, d.x + p, d.y + a]);
      const into = d.o === 'h' ? (Math.abs(d.y - r[1]) < 0.01 ? 1 : -1) : Math.abs(d.x - r[0]) < 0.01 ? 1 : -1;
      doorPts.push(d.o === 'h' ? [d.x, d.y + into * 0.5, d] : [d.x + into * 0.5, d.y, d]);
    }
    for (const wn of pl.wins) {
      const onWall = wn.o === 'h' ? Math.abs(wn.y - r[1]) < 0.01 || Math.abs(wn.y - r[3]) < 0.01 : Math.abs(wn.x - r[0]) < 0.01 || Math.abs(wn.x - r[2]) < 0.01;
      const along = wn.o === 'h' ? wn.x > r[0] && wn.x < r[2] : wn.y > r[1] && wn.y < r[3]; if (!onWall || !along) continue;
      const a = wn.w / 2 + 0.25, p = 0.95; keep.push(wn.o === 'h' ? [wn.x - a, wn.y - p, wn.x + a, wn.y + p] : [wn.x - p, wn.y - a, wn.x + p, wn.y + a]);
      const [nx, ny] = NRM[wn.side]; winPosts.push({ x: wn.x - nx * 0.6, y: wn.y - ny * 0.6, dir: ANG[wn.side], kind: 'window', side: wn.side, sill: wn.sill });
    }
    const items = []; // {type,x,y,rot,o,rect,solid,need}
    const blocked = (rc, soft = true) => { if (!inside(rc, I)) return true; for (const k of keep) if (hit(rc, k)) return true; for (const it of items) if (it.solid && hit(rc, grow(it.rect, 0.06))) return true; if (soft) for (const it of items) if (it.clear && hit(rc, it.clear)) return true; return false; };
    const add = (type, x, y, rot, o, rect, extra = {}) => { const it = Object.assign({ type, x, y, rot, o, rect, solid: CAT[type].h > 0 }, extra); items.push(it); return it; };
    // contra la pared: mode 'wall' (fondo contra la pared) o 'head' (cabecera contra la pared)
    function wall(type, o = {}, mode = 'wall', clear = 0, sides = null, fit = null) {
      const d = CAT[type];
      for (const s of shuffle(sides || SIDES)) {
        const g = s === 'n' || s === 's' ? [I[0], I[2]] : [I[1], I[3]], wallLen = g[1] - g[0];
        const lens = fit ? [] : [o.w || d.w]; if (fit) for (let Lx = Math.min(fit[1], wallLen - 0.4); Lx >= fit[0]; Lx -= 0.4) lens.push(sn(Lx, 0.1));
        for (const len of lens) {
          const oo = fit ? Object.assign({}, o, { w: len }) : o, ww = oo.w || d.w, dd = oo.d || d.d;
          const La = mode === 'wall' ? ww : dd, Dp = mode === 'wall' ? dd : ww; if (La > wallLen) continue;
          const cands = []; for (let c = g[0] + La / 2 + 0.02; c <= g[1] - La / 2 - 0.02 + 1e-6; c += 0.25) cands.push(c);
          for (const c of shuffle(cands)) {
            let rc, cl = null;
            if (s === 'n') { rc = [c - La / 2, I[1], c + La / 2, I[1] + Dp]; if (clear) cl = [rc[0], rc[3], rc[2], rc[3] + clear]; }
            else if (s === 's') { rc = [c - La / 2, I[3] - Dp, c + La / 2, I[3]]; if (clear) cl = [rc[0], rc[1] - clear, rc[2], rc[1]]; }
            else if (s === 'w') { rc = [I[0], c - La / 2, I[0] + Dp, c + La / 2]; if (clear) cl = [rc[2], rc[1], rc[2] + clear, rc[3]]; }
            else { rc = [I[2] - Dp, c - La / 2, I[2], c + La / 2]; if (clear) cl = [rc[0] - clear, rc[1], rc[0], rc[3]]; }
            if (blocked(rc) || (cl && blocked(cl, false))) continue;
            const x = (rc[0] + rc[2]) / 2, y = (rc[1] + rc[3]) / 2;
            return add(type, x, y, mode === 'wall' ? rotWall(s) : rotHead(s), oo, rc, { clear: cl, side: s });
          }
        }
      }
      return null;
    }
    function center(type, o = {}, rot = null, jit = 0.6) {
      const d = CAT[type]; const r0 = rot ?? (w >= h ? 0 : Math.PI / 2);
      for (let k = 0; k < 14; k++) {
        const x = (I[0] + I[2]) / 2 + (k ? R.range(-jit, jit) * w * 0.3 : 0), y = (I[1] + I[3]) / 2 + (k ? R.range(-jit, jit) * h * 0.3 : 0);
        const rc = foot(type, x, y, r0, o);
        if (d.h === 0) { if (!inside(rc, I) || keep.some((q, i) => i < doorPts.length && hit(rc, q))) continue; return add(type, x, y, r0, o, rc); }
        if (blocked(grow(rc, 0.45))) continue; return add(type, x, y, r0, o, rc);
      }
      return null;
    }
    function loose(type, n, o = {}) { let c = 0; for (let k = 0; k < n * 10 && c < n; k++) { const rot = R.pick([0, Math.PI / 2, R.range(-0.3, 0.3)]); const f = foot(type, 0, 0, rot, o); if (w < 2 * f[2] + 0.2 || h < 2 * f[3] + 0.2) continue; const x = R.range(I[0] + f[2] + 0.05, I[2] - f[2] - 0.05), y = R.range(I[1] + f[3] + 0.05, I[3] - f[3] - 0.05); const rc = foot(type, x, y, rot, o); if (blocked(grow(rc, 0.08))) continue; add(type, x, y, rot, o, rc); c++; } return c; }
    function table(tw, td, extra = {}) {
      const t = center('table', Object.assign({ w: tw, d: td }, extra)); if (!t) return null; const horiz = Math.abs(Math.cos(t.rot)) > 0.5;
      const spots = horiz ? [[-tw / 4, td / 2 + 0.3, -Math.PI / 2], [tw / 4, -td / 2 - 0.3, Math.PI / 2], [tw / 4, td / 2 + 0.3, -Math.PI / 2]] : [[td / 2 + 0.3, -tw / 4, Math.PI], [-td / 2 - 0.3, tw / 4, 0]];
      for (const [dx, dy, a] of spots) { const x = t.x + dx, y = t.y + dy, rc = foot('chair', x, y, 0); if (!blocked(rc)) add('chair', x, y, a + Math.PI / 2, {}, rc); }
      return t;
    }
    const mil = st.mil || rm.type === 'militia' || rm.type === 'command';
    const rug = () => { if (w > 2.6 && h > 2.2) center('rug', { w: sn(Math.min(3.6, w - 1.2), 0.2), d: sn(Math.min(2.6, h - 1.2), 0.2) }, w >= h ? 0 : Math.PI / 2, 0.2); };
    switch (rm.type) {
      case 'living': rug(); wall('cushions', {}, 'wall', 0, null, [1.8, 4.2]); if (R.chance(0.6)) wall('cushions', {}, 'wall', 0, null, [1.6, 3.2]); else wall('sofa', {}, 'wall', 0.4); center('low_table', {}, null, 0.1); wall('tv', {}, 'wall', 0.5); if (R.chance(0.4)) wall('armchair'); if (R.chance(0.3)) wall('shelf', {}, 'wall', 0.4); break;
      case 'bedroom': wall('bed', {}, 'head', 0.3); if (R.chance(0.5)) wall(R.pick(['bed', 'mattress']), {}, 'head', 0.2); wall('wardrobe', {}, 'wall', 0.6); if (R.chance(0.5)) rug(); if (R.chance(0.4)) loose('bags', 1); break;
      case 'kitchen': wall('counter', { kitchen: 1 }, 'wall', 0.7, null, [1.8, 3.6]); wall('fridge', {}, 'wall', 0.6); if (w > 2.8 && h > 2.8) table(sn(Math.min(1.6, w - 1.8), 0.2), 0.8); if (R.chance(0.7)) wall('gascyl'); if (R.chance(0.4)) wall('shelf', {}, 'wall', 0.4); break;
      case 'storage': { const n = Math.min(6, Math.round(w * h / 4)); wall('shelf', {}, 'wall', 0.4); for (let k = 0; k < n; k++) wall(R.pick(['crate', 'crate_s', 'boxes', 'barrel', 'bags', 'crate', 'tires']), {}, 'wall'); if (mil) { wall('ammo'); wall('ammo'); } break; }
      case 'hall': if (R.chance(0.4)) wall('shelf', { w: 0.8 }, 'wall', 0.5); if (R.chance(0.3)) wall('crate_s'); break;
      case 'shop': { const s0 = OPP[pl.front]; wall('shop_counter', {}, 'wall', 0.8, [s0], [1.6, 3.0]) || wall('shop_counter', {}, 'wall', 0.8, null, [1.6, 3.0]); wall('shop_shelf', {}, 'wall', 0.9, null, [1.8, 4.2]); wall('shop_shelf', {}, 'wall', 0.9, null, [1.6, 3.6]); wall('fridge', {}, 'wall', 0.6); loose(R.pick(['boxes', 'crate_s']), 2); if (R.chance(0.4)) { const t = center('table_p', {}, 0, 0.5); if (t) for (const a of [0.3, 3.3]) loose('chair_p', 1); } break; }
      case 'command': table(sn(Math.min(2.2, w - 1.8), 0.2), 1.0, { maps: 1 }); wall('radio_desk', { w: 1.4 }, 'wall', 0.6); wall('ammo'); wall('ammo'); wall('cabinet', {}, 'wall', 0.5); E('radio', (I[0] + I[2]) / 2, (I[1] + I[3]) / 2, 0.5); break;
      case 'militia': for (let k = 0; k < 4; k++) wall('mattress', {}, 'head', 0.15); wall('ammo'); if (R.chance(0.6)) wall('ammo'); rug(); loose('bags', 1); break;
      case 'bunk': for (let k = 0; k < 4; k++) wall('bunk', {}, 'head', 0.4); wall('cabinet', {}, 'wall', 0.5); wall('cabinet', {}, 'wall', 0.5); break;
      case 'office': wall('desk', {}, 'wall', 0.8); { const dk = items[items.length - 1]; if (dk && dk.type === 'desk') { const [nx, ny] = NRM[OPP[dk.side]]; const x = dk.x + nx * 0.75, y = dk.y + ny * 0.75, rc = foot('office_chair', x, y, 0); if (!blocked(rc)) add('office_chair', x, y, 0, {}, rc); } } wall('cabinet', {}, 'wall', 0.5); wall('shelf', {}, 'wall', 0.4); if (mil) wall('ammo'); break;
      case 'garage': if (w > 5.4 && h > 4) center(R.chance(0.5) ? 'car_sedan' : 'lift', { color: R.int(0, 6), hood: 1 }, w >= h ? 0 : Math.PI / 2, 0.15); wall('workbench', {}, 'wall', 0.7, null, [1.4, 3.0]); wall('toolchest', {}, 'wall', 0.5); wall('tires'); wall('tires'); wall('barrel'); loose('engine_block', 1); break;
      case 'stable': loose('haybale', 3); wall('crate'); wall('bags'); wall('gascyl'); break;
    }
    // barrios sueltos: habitaciones más llenas, sin perder el paso (lo comprueba ok, que quita lo que sobre)
    if (!TOWN) { const A = w * h; switch (rm.type) {
      case 'living': if (R.chance(0.6)) wall('shelf', {}, 'wall', 0.4); if (A > 16) { wall('armchair'); wall('low_table', { w: 0.7, d: 0.5 }, 'wall', 0.3); } if (A > 20 && R.chance(0.6)) wall('cabinet', {}, 'wall', 0.4); break;
      case 'bedroom': wall('crate_s', {}, 'wall'); if (A > 12) wall('shelf', { w: 0.8 }, 'wall', 0.4); if (A > 16 && R.chance(0.7)) wall('mattress', {}, 'head', 0.15); if (R.chance(0.4)) wall('bags'); break;
      case 'kitchen': if (R.chance(0.6)) wall('crate_s'); if (A > 10) wall('boxes', { w: 0.8, d: 0.6 }); if (R.chance(0.5)) wall('gascyl'); break;
      case 'storage': for (let k = 0; k < Math.min(5, A / 5); k++) wall(R.pick(['bags', 'boxes', 'crate', 'shelf', 'barrel', 'crate_s', 'gascyl'])); if (A > 14) loose(R.pick(['pallet', 'boxes', 'bags']), 1); break;
      case 'shop': if (A > 20) { const n = A > 34 ? 2 : 1; for (let k = 0; k < n; k++) center('shop_shelf', { w: sn(Math.min(3.2, Math.max(w, h) - 3.4), 0.2) }, w >= h ? 0 : Math.PI / 2, 1.5); } loose(R.pick(['crate_s', 'bags', 'boxes']), 2); wall('crate'); break;
      case 'office': if (A > 10) wall('cabinet', {}, 'wall', 0.5); if (R.chance(0.6)) wall('chair'); break;
      case 'militia': wall('crate'); if (R.chance(0.5)) wall('radio_desk', {}, 'wall', 0.5); break;
      case 'command': if (A > 14) wall('mattress', {}, 'head', 0.15); wall('crate'); break; } }
    // comprobación de paso: rejilla de 25 cm con los objetos engordados por el radio de una persona
    const ok = () => {
      if (doorPts.length < 1) return true;
      // dominio separado de las paredes y objetos engordados: lo mismo que exige la navegación de los personajes
      const J = grow(I, -0.45), jw = J[2] - J[0], jh = J[3] - J[1]; if (jw <= 0.1 || jh <= 0.1) return true;
      const cs = 0.125, nx = Math.max(1, Math.floor(jw / cs)), ny = Math.max(1, Math.floor(jh / cs)), g = new Uint8Array(nx * ny);
      for (const it of items) if (it.solid) { const e = grow(it.rect, 0.55); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const px = J[0] + (x + 0.5) * cs, py = J[1] + (y + 0.5) * cs; if (px > e[0] && px < e[2] && py > e[1] && py < e[3]) g[y * nx + x] = 1; } }
      const cell = (p) => [Math.min(nx - 1, Math.max(0, Math.floor((p[0] - J[0]) / cs))), Math.min(ny - 1, Math.max(0, Math.floor((p[1] - J[1]) / cs)))];
      const [sx, sy] = cell(doorPts[0]); if (g[sy * nx + sx]) return false; const q = [sy * nx + sx], seen = new Uint8Array(nx * ny); seen[q[0]] = 1;
      while (q.length) { const c = q.pop(), x = c % nx, y = (c / nx) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= nx || Y >= ny) continue; const k = Y * nx + X; if (!seen[k] && !g[k]) { seen[k] = 1; q.push(k); } } }
      rm.free = []; for (let k = 0; k < nx * ny; k += 2) if (seen[k]) rm.free.push([J[0] + ((k % nx) + 0.5) * cs, J[1] + (((k / nx) | 0) + 0.5) * cs]);
      return doorPts.every((p) => { const [x, y] = cell(p); return seen[y * nx + x]; });
    };
    let guard = 0; while (!ok() && guard++ < 30) { let k = items.length - 1; while (k >= 0 && !items[k].solid) k--; if (k < 0) break; items.splice(k, 1); }
    rm.ok = ok();
    for (const it of items) P(it.type, it.x, it.y, it.rot, it.o);
    out.dbg.rooms.push({ r: I, keep, furn: items.filter((it) => it.solid).map((it) => it.rect), ok: rm.ok, doors: doorPts.length, type: rm.type });
    // puestos para la milicia: asomados a las ventanas o en zonas libres del cuarto
    for (const p of winPosts) pl.posts.push(Object.assign(p, { room: rm }));
    if (rm.free && rm.free.length) for (let k = 0; k < 2; k++) { const f = R.pick(rm.free); const tgt = doorPts.length ? R.pick(doorPts) : null; pl.posts.push({ x: f[0], y: f[1], dir: tgt ? Math.atan2(tgt[1] - f[1], tgt[0] - f[0]) : R.range(-3, 3), kind: 'room', room: rm }); }
    if (R.chance(rm.type === 'living' || rm.type === 'command' || rm.type === 'shop' || rm.type === 'hall' ? 0.45 : 0.12)) L((I[0] + I[2]) / 2, (I[1] + I[3]) / 2, 2.6, Math.max(5, Math.min(9, Math.max(w, h) + 1)), rm.type === 'shop' || rm.type === 'hall' ? [0.85, 0.95, 1.0] : [1.0, 0.8, 0.52], 0.95, { night: 1, kind: rm.type === 'shop' || rm.type === 'hall' ? 'tube' : 'bulb' });
  }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ruinas: sin techo, muros desmochados (sin tocar huecos), escombros
  function ruinate(pl) {
    for (const rm of pl.rooms) {
      const r = rm.r; W.ground(r[0] + 0.2, r[1] + 0.2, r[2] - 0.2, r[3] - 0.2, R.chance(0.5) ? GM.RUBBLE : GM.TILE, R.int(0, 3));
      for (const s of SIDES) {
        const g = seg(r, s); let a = g.a;
        while (a < g.b - 0.6) {
          const b = Math.min(g.b, a + R.range(0.8, 3)); const h = R.chance(0.45) ? R.range(0.7, 2.2) : 3.0; const rc = g.o === 'h' ? [a, g.c - T / 2, b, g.c + T / 2] : [g.c - T / 2, a, g.c + T / 2, b];
          const holes = pl.doors.concat(pl.wins).some((d) => hit(rc, d.o === 'h' ? [d.x - d.w / 2 - 0.1, d.y - 0.3, d.x + d.w / 2 + 0.1, d.y + 0.3] : [d.x - 0.3, d.y - d.w / 2 - 0.1, d.x + 0.3, d.y + d.w / 2 + 0.1]));
          if (!holes && h < 3) W.rect(rc[0], rc[1], rc[2], rc[3], (i) => { if (W.top[i] > h) W.top[i] = h; });
          a = b;
        }
      }
      if (R.chance(0.6)) { const rc = rm.free && rm.free.length ? R.pick(rm.free) : null; if (rc) tryP('rubble', rc[0], rc[1], R.range(0, 3), { scale: R.range(0.5, 0.8) }); }
    }
  }

  // ================================================================ CALLES
  const AY = opt.ay ?? sn(R.range(40, 86));
  const av0 = AY - 7.5, av1 = AY + 7.5, X_DEP = TOWN ? W.wm : 176;
  // opt.plaza { x, side }: la plaza mayor, pegada a la avenida por un lado. Ninguna calle la cruza y su mitad no lleva callejón
  const PZ = opt.plaza ? (([w, d]) => { const s = opt.plaza.side === 's', x = opt.plaza.x; return { s, x, r: [x - w / 2, s ? av1 : av0 - d, x + w / 2, s ? av1 + d : av0] }; })(PLAZA) : null;
  const xs = []; { const want = R.int(2, 3); for (let t = 0; t < 200 && xs.length < want; t++) { const x = sn(R.range(22, TOWN ? Math.max(23, W.wm - 22) : 156)); if (PZ && Math.abs(x - PZ.x) < PLAZA[0] / 2 + 8) continue; if (xs.every((o) => Math.abs(o.x - x) >= 38)) xs.push({ x, n: true, s: true }); } xs.sort((a, b) => a.x - b.x); xs.forEach((c, i) => { if (i && R.chance(0.35)) { if (R.chance(0.5)) c.n = false; else c.s = false; } }); }
  // callejón (calle del mercado) o cauce seco en las mitades amplias
  const halfN = { y0: 0, y1: av0 }, halfS = { y0: av1, y1: W.hm };
  for (const H of [halfN, halfS]) { const hh = H.y1 - H.y0; if (hh >= 44 && !(PZ && (H === halfS) === PZ.s)) { const wadi = H === halfS ? R.chance(0.4) : R.chance(0.15); const c = sn(H.y0 + hh * R.range(0.4, 0.6)); H.lane = { y: c, w: wadi ? 12 : 6, wadi, market: !wadi && R.chance(0.6) }; } }
  // suelos: primero manzanas (tierra), después callejones y calles encima
  W.ground(0, 0, W.wm, W.hm, GM.DIRT, 0);
  for (const H of [halfN, halfS]) if (H.lane) {
    const ln = H.lane, y0 = ln.y - ln.w / 2, y1 = ln.y + ln.w / 2;
    if (ln.wadi) {
      W.ground(0, y0, X_DEP, y1, GM.SAND, 0);
      for (let k = 0; k < 40; k++) { const x = R.range(1, X_DEP - 1), y = R.range(y0 + 1, y1 - 1); W.ground(x - R.range(0.8, 2.5), y - R.range(0.4, 1.2), x + R.range(0.8, 2.5), y + R.range(0.4, 1.2), GM.GRAVEL, R.int(0, 2)); }
      for (const yb of [y0 + 0.2, y1 - 0.55]) for (let x = 0; x < X_DEP - 4; x += 9) { if (R.next() < 0.3 || xs.some((c) => Math.abs(c.x - x - 3) < 12)) continue; wallSeg(x, yb, x + R.range(4.5, 8), yb + 0.35, R.range(0.6, 1.1), SM.STONE, 0); }
      for (let k = 0; k < 14; k++) tryP('rocks', R.range(2, X_DEP - 2), R.range(y0 + 1.5, y1 - 1.5), R.range(0, 6), { scale: R.range(0.6, 1.3) });
      for (let k = 0; k < 8; k++) tryP('shrub', R.range(2, X_DEP - 2), R.range(y0 + 1, y1 - 1), R.range(0, 6), { scale: R.range(0.5, 0.9) });
      if (R.chance(0.7)) tryP('car_wreck', R.range(10, 150), ln.y + R.range(-2, 2), R.range(0, 3));
      out.labels.push(['WADI', R.range(30, 120), ln.y]);
    } else { W.ground(0, y0, X_DEP, y1, GM.DIRT, 0); W.ground(0, ln.y - 0.9, X_DEP, ln.y + 0.9, GM.PAVER, 1); for (let k = 0; k < 12; k++) M('stain', R.range(1, X_DEP - 1), ln.y + R.range(-2.5, 2.5), R.range(0.6, 2), R.range(0.5, 1.4), R.range(0, 3)); }
  }
  // avenida
  W.ground(0, av0, W.wm, av1, GM.PAVER, 0); W.ground(0, AY - 4.5, W.wm, AY + 4.5, GM.ASPHALT, 0);
  const gapX = (x) => xs.some((c) => Math.abs(c.x - x) < 6.6) || (!!PZ && Math.abs(x - PZ.x) < 9);
  const mouth = (x, north) => (!!PZ && PZ.s !== north && Math.abs(x - PZ.x) < 8) || xs.some((c) => (north ? c.n : c.s) && Math.abs(c.x - x) < 3.7);
  for (let x = 0; x < W.wm; x += 0.25) for (const [y0, y1, north] of [[AY - 4.7, AY - 4.5, true], [AY + 4.5, AY + 4.7, false]]) { if (mouth(x + 0.125, north)) continue; W.ground(x, y0, x + 0.25, y1, GM.CURB, 1); W.prop(x, y0, x + 0.25, y1, 0.15, SM.STONE); }
  for (let x = 1; x < W.wm - 1; x += 6) if (!gapX(x + 1.5)) M('dash', x + 1.5, AY, 3, 0.15);
  for (let k = 0; k < 30; k++) M('oil', R.range(2, W.wm - 2), AY + R.range(-3.6, 3.6), R.range(0.5, 1.6), R.range(0.4, 1.0), R.range(0, 3));
  for (let k = 0; k < 10; k++) M('tire', R.range(5, W.wm - 5), AY + R.range(-3, 3), R.range(4, 9), 0.25, R.range(-0.08, 0.08));
  // calles transversales
  for (const c of xs) {
    const spans = []; if (c.n) spans.push([0, av0, true]); if (c.s) spans.push([av1, W.hm, false]);
    for (const [y0, y1, north] of spans) {
      W.ground(c.x - 6.5, y0, c.x + 6.5, y1, GM.PAVER, 1);
      const a0 = north ? y0 : AY + 4.5, a1 = north ? AY - 4.5 : y1; W.ground(c.x - 3.5, a0, c.x + 3.5, a1, GM.ASPHALT, 2);
      const k0 = north ? y0 : AY + 4.5, k1 = north ? AY - 4.5 : y1;
      for (const lx of [c.x - 3.7, c.x + 3.5]) { W.ground(lx, k0, lx + 0.2, k1, GM.CURB, 2); W.prop(lx, k0, lx + 0.2, k1, 0.15, SM.STONE); }
      for (let y = y0 + 2; y < y1 - 3; y += 6) M('dash', c.x, y + 1.5, 0.15, 3);
      const lanes = [halfN.lane, halfS.lane].filter((l) => l && l.y > y0 && l.y < y1);
      // pretiles del paso sobre el wadi, con bajadas en los extremos para entrar y salir del cauce
      for (const l of lanes) if (l.wadi) { const y0b = l.y - l.w / 2 + 2, y1b = l.y + l.w / 2 - 2; wallSeg(c.x - 6.9, y0b, c.x - 6.55, y1b, 1.05, SM.CONCRETE, 3); wallSeg(c.x + 6.55, y0b, c.x + 6.9, y1b, 1.05, SM.CONCRETE, 3); }
    }
    for (let i = 0; i < 8; i++) { M('zebra', c.x - 8.4, AY - 3.8 + i * 1.05, 2.4, 0.5); M('zebra', c.x + 8.4, AY - 3.8 + i * 1.05, 2.4, 0.5); if (c.n) M('zebra', c.x - 2.9 + i * 0.85, av0 - 1.4, 0.45, 2.2); if (c.s) M('zebra', c.x - 2.9 + i * 0.85, av1 + 1.4, 0.45, 2.2); }
    M('manhole', c.x + R.range(-2, 2), AY + R.range(-2, 2), 0.7, 0.7);
  }
  for (let x = 10; x < X_DEP; x += 22) if (!gapX(x)) { M('drain', x, AY - 4.15, 0.9, 0.35); M('drain', x + 8, AY + 4.15, 0.9, 0.35); }

  // ================================================================ MANZANAS
  const blocks = [];
  for (const H of [halfN, halfS]) {
    const ys = []; const yA = H === halfN ? 0.6 : av1 + 0.5, yB = H === halfN ? av0 - 0.5 : W.hm - 0.6;
    if (H.lane) { ys.push([yA, H.lane.y - H.lane.w / 2 - 0.5, H === halfN ? 'edge' : 'av', 'lane']); ys.push([H.lane.y + H.lane.w / 2 + 0.5, yB, 'lane', H === halfN ? 'av' : 'edge']); }
    else ys.push([yA, yB, H === halfN ? 'edge' : 'av', H === halfN ? 'av' : 'edge']);
    const cuts = xs.filter((c) => (H === halfN ? c.n : c.s)).map((c) => c.x);
    const xr = []; let x0 = 0.6; for (const cx of cuts) { xr.push([x0, cx - 7, x0 < 1 ? 'edge' : 'st', 'st']); x0 = cx + 7; } xr.push([x0, X_DEP - 1, x0 < 1 ? 'edge' : 'st', 'dep']);
    for (const [y0, y1, tn, ts] of ys) for (const [a, b, tw, te] of xr) if (b - a > 6 && y1 - y0 > 6) blocks.push({ r: [sn(a, 0.5), sn(y0, 0.5), sn(b, 0.5), sn(y1, 0.5)], sides: { n: tn, s: ts, w: tw, e: te }, half: H === halfN ? 'N' : 'S', lane: H.lane });
  }
  for (const B of blocks) { B.w = B.r[2] - B.r[0]; B.h = B.r[3] - B.r[1]; B.cx = (B.r[0] + B.r[2]) / 2; B.cy = (B.r[1] + B.r[3]) / 2; B.av = SIDES.find((s) => B.sides[s] === 'av') || null; B.min = Math.min(B.w, B.h); }
  // función de cada manzana, con sentido: puesto de control en la entrada del barrio, complejo al fondo,
  // gasolinera y tiendas en la avenida, palmerales en las afueras, viviendas en el resto
  const free = () => blocks.filter((b) => !b.theme);
  // un tema que no necesita toda la manzana ocupa solo su parte (junto a su calle) y el resto queda para viviendas o tiendas
  const CAP = { checkpoint: [38, 26], gas: [44, 30], industrial: [62, 40], construction: [36, 30] };
  const mkBlock = (r, sides, lane, half) => { const B = { r: r.map((v) => sn(v)), sides, lane, half }; B.w = B.r[2] - B.r[0]; B.h = B.r[3] - B.r[1]; B.cx = (B.r[0] + B.r[2]) / 2; B.cy = (B.r[1] + B.r[3]) / 2; B.av = SIDES.find((s) => sides[s] === 'av') || null; B.min = Math.min(B.w, B.h); return B; };
  function carve(b, t) {
    const cap = CAP[t]; if (!cap) return; const [cw, ch] = cap, r = b.r, ys = b.av || (b.sides.s === 'st' || b.sides.s === 'lane' ? 's' : 'n'), xe = t === 'checkpoint' ? 'e' : b.sides.e === 'st' ? 'e' : b.sides.w === 'st' ? 'w' : R.pick(['e', 'w']);
    const cutX = b.w > cw + 12, cutY = b.h > ch + 12; if (!cutX && !cutY) return;
    const S = r.slice(); if (cutX) { if (xe === 'e') S[0] = r[2] - cw; else S[2] = r[0] + cw; } if (cutY) { if (ys === 's') S[1] = r[3] - ch; else S[3] = r[1] + ch; }
    const sides = (rc, cut) => { const o = {}; for (const s2 of SIDES) o[s2] = cut.includes(s2) ? 'cut' : onSide(rc, r, s2) ? b.sides[s2] : 'cut'; return o; };
    if (cutX) { const A = xe === 'e' ? [r[0], S[1], S[0] - 1, S[3]] : [S[2] + 1, S[1], r[2], S[3]]; blocks.push(mkBlock(A, sides(A, [xe === 'e' ? 'e' : 'w']), b.lane, b.half)); }
    if (cutY) { const Bk = ys === 's' ? [r[0], r[1], r[2], S[1] - 1] : [r[0], S[3] + 1, r[2], r[3]]; blocks.push(mkBlock(Bk, sides(Bk, [ys === 's' ? 's' : 'n']), b.lane, b.half)); }
    b.r = S.map((v) => sn(v)); b.w = b.r[2] - b.r[0]; b.h = b.r[3] - b.r[1]; b.cx = (b.r[0] + b.r[2]) / 2; b.cy = (b.r[1] + b.r[3]) / 2; b.min = Math.min(b.w, b.h);
    for (const s2 of SIDES) if (!onSide(b.r, r, s2)) b.sides[s2] = 'cut';
  }
  if (PZ) { // la manzana que la contiene se parte: a los lados y detrás quedan casas que dan a la plaza
    const q = PZ.r.map((v) => sn(v)), k = blocks.findIndex((b) => b.r[0] < q[0] && b.r[2] > q[2] && (PZ.s ? b.half === 'S' : b.half === 'N')); if (k >= 0) { const b = blocks[k], r = b.r, S1 = (rc, o) => blocks.push(mkBlock(rc, Object.assign({}, b.sides, o), b.lane, b.half)); blocks.splice(k, 1); S1([r[0], r[1], q[0] - 1, r[3]], { e: 'st' }); S1([q[2] + 1, r[1], r[2], r[3]], { w: 'st' }); if (PZ.s) S1([q[0], q[3] + 1, q[2], r[3]], { n: 'st', e: 'cut', w: 'cut' }); else S1([q[0], r[1], q[2], q[1] - 1], { s: 'st', e: 'cut', w: 'cut' }); const m = mkBlock(q, { n: PZ.s ? 'av' : 'st', s: PZ.s ? 'st' : 'av', e: 'st', w: 'st' }, null, b.half); m.theme = 'plaza'; blocks.push(m); out.plaza = q; }
  }
  const take = (b, t) => { if (b) { b.theme = t; carve(b, t); } return b; };
  for (const b of blocks) if (b.min < 11) b.theme = 'park';
  // instalación: la función de cada mitad la fija el territorio
  if (opt.themes) for (const [k, H] of [[0, 'N'], [1, 'S']]) { const b = free().filter((q) => q.half === H).sort((p, q) => q.w * q.h - p.w * p.h)[0]; if (b && opt.themes[k]) { b.theme = opt.themes[k]; carve(b, b.theme); } }
  if (!opt.themes) {
  take(free().filter((b) => b.av && b.cx > 70 && b.min >= 14 && b.w >= 18).sort((a, b) => Math.abs(a.cx - 120) - Math.abs(b.cx - 120))[0], 'checkpoint');
  take(shuffle(free().filter((b) => b.min >= 24 && b.cx < 80).sort((a, b) => a.cx - b.cx).slice(0, 2))[0] || free().filter((b) => b.min >= 22).sort((a, b) => a.cx - b.cx)[0], 'compound');
  take(shuffle(free().filter((b) => b.min >= 22 && !b.av))[0] || shuffle(free().filter((b) => b.min >= 22))[0], 'industrial');
  if (R.chance(0.85)) take(shuffle(free().filter((b) => b.av && b.min >= 20 && b.cx > 50))[0], 'gas');
  }
  for (const b of free()) if (b.cx > 132 && !b.av && b.min >= 11) b.theme = 'farm';
  for (const b of free()) if (b.min < 11) b.theme = 'park';
  if (R.chance(0.75)) take(shuffle(free().filter((b) => b.min >= 16 && b.min < 40))[0], 'construction');
  for (const b of free()) b.theme = b.av ? 'commercial' : 'residential';

  // marco local de una manzana vista desde su calle: u a lo largo de la fachada, v hacia dentro
  function frame(rc, f) {
    const [x0, y0, x1, y1] = rc;
    if (f === 's') return { L: x1 - x0, D: y1 - y0, rect: (u0, v0, u1, v1) => [x0 + u0, y1 - v1, x0 + u1, y1 - v0], pt: (u, v) => [x0 + u, y1 - v], F: 's', B: 'n', l: 'w', r: 'e' };
    if (f === 'n') return { L: x1 - x0, D: y1 - y0, rect: (u0, v0, u1, v1) => [x0 + u0, y0 + v0, x0 + u1, y0 + v1], pt: (u, v) => [x0 + u, y0 + v], F: 'n', B: 's', l: 'w', r: 'e' };
    if (f === 'w') return { L: y1 - y0, D: x1 - x0, rect: (u0, v0, u1, v1) => [x0 + v0, y0 + u0, x0 + v1, y0 + u1], pt: (u, v) => [x0 + v, y0 + u], F: 'w', B: 'e', l: 'n', r: 's' };
    return { L: y1 - y0, D: x1 - x0, rect: (u0, v0, u1, v1) => [x1 - v1, y0 + u0, x1 - v0, y0 + u1], pt: (u, v) => [x1 - v, y0 + u], F: 'e', B: 'w', l: 'n', r: 's' };
  }
  // fachada principal: el lado largo que da a una vía (avenida > calle > callejón); así la manzana se llena a lo largo
  const WT = { av: 3, st: 2, lane: 1.6 };
  const frontOf = (B) => { let best = null, bs = -1; for (const s of SIDES) { const t = WT[B.sides[s]]; if (!t) continue; const len = s === 'n' || s === 's' ? B.w : B.h, sc = len * (1 + t * 0.15) + (B.sides[s] === 'av' ? 25 : 0); if (sc > bs) { bs = sc; best = s; } } return best || 's'; };
  const STYLE = () => R.pick([{ mat: SM.PLASTER, pal: R.pick([0, 1, 2, 3, 6]) }, { mat: SM.PLASTER, pal: R.pick([0, 3]) }, { mat: SM.BLOCK, pal: 7 }, { mat: SM.ADOBE, pal: R.pick([0, 1]) }]);

  // patio trasero tapiado, con algo de vida
  function courtyard(rc, gateSide, wallMat = SM.ADOBE, open = []) {
    W.ground(rc[0], rc[1], rc[2], rc[3], R.pick([GM.TILE, GM.DIRT, GM.DIRT]), 3);
    const ht = R.range(2.2, 2.6), t = 0.36; PLANS.push({ r: rc, rooms: [{ r: rc, yard: true }], posts: [], t });
    for (const s of SIDES) { if (open.includes(s)) continue; const g = seg(rc, s); if (g.o === 'h') wallSeg(g.a - t / 2, g.c - t / 2, g.b + t / 2, g.c + t / 2, ht, wallMat, 0); else wallSeg(g.c - t / 2, g.a - t / 2, g.c + t / 2, g.b + t / 2, ht, wallMat, 0); }
    if (gateSide) { const g = seg(rc, gateSide), Ls = g.b - g.a; if (Ls > 3.4) { const wd = Ls > 5 ? R.pick([1.0, 2.4]) : 1.0, p = sn(R.range(g.a + 0.7 + wd / 2, g.b - 0.7 - wd / 2), 0.25); door(g.o === 'h' ? p : g.c, g.o === 'h' ? g.c : p, g.o, wd, wd > 2 ? SM.DOOR_METAL : SM.DOOR_WOOD, R.chance(0.5) ? 1 : -1, wd > 2 ? 'gate' : 'door', false, t); } }
    const inr = grow(rc, -0.3);
    if (R.chance(0.6)) tryP(R.pick(['olive', 'palm']), (inr[0] + inr[2]) / 2 + R.range(-1, 1), (inr[1] + inr[3]) / 2 + R.range(-1, 1), R.range(0, 6));
    for (const t2 of shuffle(['water_tank', 'table_p', 'motorbike', 'barrel', 'generator', 'crate', 'chair_p', 'gascyl']).slice(0, R.int(2, 4))) { const p = scatter(inr, t2, 1); if (p && t2 === 'generator' && R.chance(0.5)) E('generator', (inr[0] + inr[2]) / 2, (inr[1] + inr[3]) / 2, 0.6); }
    if (R.chance(0.35) && inr[2] - inr[0] > 5) P('laundry', (inr[0] + inr[2]) / 2, (inr[1] + inr[3]) / 2, inr[2] - inr[0] > inr[3] - inr[1] ? 0 : Math.PI / 2, { w: Math.min(6, Math.max(inr[2] - inr[0], inr[3] - inr[1]) - 1) });
  }

  // fila de parcelas a lo largo de una calle; devuelve los edificios con sus puestos
  function lotRow(fr0, v0, v1, kinds, opt = {}) {
    // con frontAt, la fila se mide desde el fondo de la manzana pero las fachadas miran al lado contrario (al callejón)
    const fr = opt.frontAt ? Object.assign({}, fr0, { rect: (u0, a, u1, b) => fr0.rect(u0, v1 - b, u1, v1 - a), pt: (u, v) => fr0.pt(u, v1 - v), F: fr0.B, B: fr0.F }) : fr0;
    const res = []; let u = 0.5, prevAbut = false; const Lr = fr.L - 0.5;
    while (Lr - u >= 6) {
      let lw = sn(R.range(opt.minW || 8, opt.maxW || 13)); if (Lr - u - lw < 6) lw = sn(Lr - u, 0.5); if (lw < 6) break;
      const alley = Lr - u - lw > 9 && R.chance(opt.alley ?? (TOWN ? 0.35 : 0.5)) ? (TOWN ? 2.5 : R.pick([2, 2.5, 3.5])) : 0, rowD = v1 - v0;
      const blind = []; if (prevAbut) blind.push(fr.l); if (!alley && Lr - u - lw >= 6) blind.push(fr.r);
      const kind = R.pick(TOWN || opt.noVacant ? kinds : kinds.concat('court', 'court', 'court')), vacant = !opt.noVacant && R.chance(TOWN ? 0.08 : 0.13); if (kind === 'court' && lw < 11 && Lr - u >= 17.5) lw = sn(R.range(11, 13.5));
      if (vacant) { const rc = fr.rect(u, v0, u + lw, v1); W.ground(rc[0], rc[1], rc[2], rc[3], GM.SAND, 0); scatter(grow(rc, -0.5), R.pick(['rubble', 'trash', 'car_wreck', 'tires']), R.int(1, 3)); prevAbut = false; u += lw + alley; continue; }
      const bd = sn(Math.min(rowD - 0.5, kind === 'shop' ? R.range(8.5, 11) : kind === 'court' ? R.range(10.5, 13) : R.range(TOWN ? 7.5 : 7, 11.5))), setb = sn(Math.min(R.range(0.5, TOWN || kind === 'shop' ? 1.5 : 3), rowD - bd - 0.5 > 0 ? rowD - bd : 0.5));
      const yard = rowD - setb - bd >= 4;
      const brc = fr.rect(u, v0 + setb, u + lw, v0 + setb + bd);
      const pl = plan(brc, fr.F, kind, blind.map((s) => s));
      const ruin = kind === 'house' && R.chance(opt.ruin ?? (TOWN ? 0.1 : 0.15));
      if (yard && !pl.doors.some((d) => d.ext === fr.B)) { const bd2 = (() => { const cands = pl.rooms.filter((rm) => onSide(rm.r, brc, fr.B)); for (const rm of shuffle(cands)) { const g = seg(rm.r, fr.B), d = doorOn({ o: g.o, c: g.c, lo: g.a, hi: g.b }, 1.0, fr.B); if (d) { d.mat = SM.DOOR_WOOD; return d; } } return null; })(); if (bd2) { pl.doors.push(bd2); pl.wins = pl.wins.filter((wn) => !(wn.o === bd2.o && Math.abs((wn.o === 'h' ? wn.y : wn.x) - (bd2.o === 'h' ? bd2.y : bd2.x)) < 0.01 && Math.abs((wn.o === 'h' ? wn.x : wn.y) - (bd2.o === 'h' ? bd2.x : bd2.y)) < (wn.w + bd2.w) / 2 + 0.35)); } }
      const st = Object.assign(STYLE(), { name: opt.name || 'Casa', ruin, noRoof: ruin, mil: opt.mil && R.chance(0.5) });
      raise(pl, st); if (ruin) ruinate(pl);
      if (yard) { const crc = fr.rect(u, v0 + setb + bd, u + lw, v1); const gate = alley && R.chance(0.6) ? fr.r : opt.backStreet ? fr.B : prevAbut === false && u > 1 && R.chance(0.5) ? fr.l : null; courtyard(crc, gate, st.mat === SM.BLOCK ? SM.BLOCK : SM.ADOBE, [fr.F]); }
      else if (rowD - setb - bd > 0.6) { const crc = fr.rect(u, v0 + setb + bd, u + lw, v1); W.ground(crc[0], crc[1], crc[2], crc[3], GM.DIRT, 2); }
      if (!ruin && R.chance(0.3)) { const s = R.pick([fr.l, fr.r].filter((s) => !blind.includes(s))); if (s) { const g = seg(brc, s), [nx, ny] = NRM[s], p = R.range(g.a + 1, g.b - 1); tryP('ac_unit', g.o === 'h' ? p : g.c + nx * 0.36, g.o === 'h' ? g.c + ny * 0.36 : p, rotWall(OPP[s])); } }
      res.push(pl); prevAbut = !alley; u += lw + alley;
    }
    return res;
  }

  // ================================================================ TEMAS
  const cells = []; // {name, n, pri, spawn(fn)} — se rellenan después según el presupuesto
  const postSort = (posts, side) => posts.filter((p) => p.kind === 'window').sort((a, b) => (b.side === side ? 1 : 0) - (a.side === side ? 1 : 0) + R.range(-0.3, 0.3));
  const garrison = (sq, bl, n, side, o = {}) => { const posts = shuffle(bl.flatMap((pl) => pl.posts)); const win = postSort(posts, side); const rest = posts.filter((p) => p.kind === 'room'); let k = 0; for (const p of win.concat(rest)) { if (k >= n) break; if (out.spawns.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 1.4)) continue; S(sq, p.x, p.y, p.dir, o.wpn && k === 0 ? o.wpn : rifle(), 'idle', null, p.kind === 'window' && p.sill < 0.8 ? { crouch: 1 } : {}); k++; } return k; };
  const zone = (b, name) => { out.labels.push([name, b.r[0] + 1, b.r[1] + 2.4]); out.zones.push(name); };

  function residential(b) {
    const f = frontOf(b), fr = frame(b.r, f), sq = cellName();
    const backT = b.sides[OPP[f]], backOK = backT === 'st' || backT === 'av' || backT === 'lane', two = fr.D >= (backOK ? 27 : 31);
    const d1 = two ? sn(backOK ? fr.D / 2 : Math.min(15, (fr.D - 4) / 2)) : fr.D;
    const row1 = lotRow(fr, 0, d1, ['house', 'house', 'house', 'apt'], { backStreet: !two && backOK, mil: true });
    let row2 = [];
    if (two && backOK) { const fb = frame(b.r, OPP[f]); row2 = lotRow(fb, 0, fr.D - d1, ['house', 'house', 'apt'], { mil: true }); }
    else if (two) { const a = fr.rect(0, d1, fr.L, d1 + 4); W.ground(a[0], a[1], a[2], a[3], GM.DIRT, 1); KEEP.push(a); for (let k = 0; k < 4; k++) M('stain', R.range(a[0], a[2]), R.range(a[1], a[3]), R.range(0.6, 1.6), R.range(0.5, 1.2), R.range(0, 3));
      const fa = Object.assign({}, fr, { rect: (u0, v0, u1, v1) => fr.rect(u0, d1 + 4 + v0, u1, d1 + 4 + v1), pt: (u, v) => fr.pt(u, d1 + 4 + v), F: fr.B, B: fr.F });
      // los edificios de la segunda fila dan al callejón: su frente es la cara que mira hacia la calle principal
      const fb = frame(b.r, OPP[f]); row2 = lotRow(Object.assign({}, fb, { rect: (u0, v0, u1, v1) => fb.rect(u0, v0, u1, v1), pt: fb.pt }), 0, fr.D - d1 - 4, ['house', 'house', 'apt'], { mil: true, frontAt: f }); void fa; }
    const all = row1.concat(row2);
    // calle del mercado: puestos frente a las casas que dan al callejón
    const ls = SIDES.find((s) => b.sides[s] === 'lane'); if (ls && b.lane && b.lane.market) { const g = seg(b.r, ls), [nx, ny] = NRM[ls]; for (let p = g.a + 3; p < g.b - 3; p += R.range(TOWN ? 3.2 : 2.7, TOWN ? 5.5 : 6)) tryP('stall', g.o === 'h' ? p : g.c + nx * (TOWN ? 1.4 : R.range(1.3, 2.3)), g.o === 'h' ? g.c + ny * (TOWN ? 1.4 : R.range(1.3, 2.3)) : p, (TOWN ? 0 : R.range(-0.13, 0.13)) + (ls === 'n' ? Math.PI : ls === 's' ? 0 : ls === 'w' ? Math.PI / 2 : -Math.PI / 2), { col: R.int(0, 3), goods: R.int(0, 3) }); E('flap', (g.o === 'h' ? (g.a + g.b) / 2 : g.c), g.o === 'h' ? g.c : (g.a + g.b) / 2, 0.6); }
    zone(b, ls && b.lane && b.lane.market ? 'MERCADO' : 'VIVIENDAS');
    cells.push({ pri: 2, n: Math.min(6, 3 + Math.floor(all.length / 3)), fill: (n) => garrison(sq, shuffle(all).slice(0, 4), n, f) });
  }
  function commercial(b) {
    const f = b.av, fr = frame(b.r, f), sq = cellName();
    const sd = sn(Math.min(fr.D - 1, R.range(9.5, 12)));
    const shops = lotRow(fr, 0, sd, ['shop'], { minW: 6.5, maxW: 8.5, alley: 0.12, noVacant: true, name: 'Tienda' });
    for (const pl of shops) { const g = seg(pl.r, f), [nx, ny] = NRM[f]; const wd = g.b - g.a - 0.4; P('awning', g.o === 'h' ? (g.a + g.b) / 2 : g.c + nx * 0.95, g.o === 'h' ? g.c + ny * 0.95 : (g.a + g.b) / 2, f === 's' || f === 'n' ? 0 : Math.PI / 2, { w: wd, d: 1.75, col: R.int(0, 2) }); }
    let back = []; if (fr.D - sd >= 12) { const fb = frame(b.r, OPP[f]); back = lotRow(fb, 0, fr.D - sd - 0.5, ['house', 'house', 'apt'], { mil: true }); }
    else if (fr.D - sd > 1) { const rc = fr.rect(0, sd, fr.L, fr.D); W.ground(rc[0], rc[1], rc[2], rc[3], GM.DIRT, 1); scatter(grow(rc, -0.6), R.pick(['crate', 'pallet', 'barrel', 'dumpster']), 3); }
    zone(b, 'TIENDAS');
    cells.push({ pri: 2, n: 5, fill: (n) => { let k = garrison(sq, shuffle(shops).slice(0, 4), n - 1, f); if (k < n) { const g = seg(b.r, f), [nx, ny] = NRM[f], a = [g.o === 'h' ? g.a + 2 : g.c + nx * 2.2, g.o === 'h' ? g.c + ny * 2.2 : g.a + 2], c = [g.o === 'h' ? g.b - 2 : g.c + nx * 2.2, g.o === 'h' ? g.c + ny * 2.2 : g.b - 2]; S(sq, a[0], a[1], 0, rifle(), 'patrol', [a, c]); k++; } return k + garrison(sq, back.slice(0, 2), Math.max(0, n - k), OPP[f]); } });
  }
  function checkpoint(b) {
    const f = b.av, r = grow(b.r, -1), sq = cellName(), [nx, ny] = NRM[f], east = 0;
    W.ground(r[0], r[1], r[2], r[3], GM.DIRT, 0);
    // perímetro de gaviones con entrada hacia la avenida
    const g = seg(r, f), gap0 = sn(g.b - 9), gap1 = gap0 + 5;
    for (const s of SIDES) { const q = seg(r, s); if (s === f) { if (q.o === 'h') { hx(q.a, q.c - 0.5, gap0, q.c + 0.5); hx(gap1, q.c - 0.5, q.b, q.c + 0.5); } else { hx(q.c - 0.5, q.a, q.c + 0.5, gap0); hx(q.c - 0.5, gap1, q.c + 0.5, q.b); } } else if (q.o === 'h') hx(q.a, q.c - 0.5, q.b, q.c + 0.5); else hx(q.c - 0.5, q.a, q.c + 0.5, q.b); }
    KEEP.push(g.o === 'h' ? [gap0, g.c - 3, gap1, g.c + 3] : [g.c - 3, gap0, g.c + 3, gap1]);
    // ametralladora en la acera, mirando al este por la avenida; barreras en chicane sobre el asfalto
    const ey = f === 's' ? b.r[3] + 2.0 : b.r[1] - 2.0, ex = b.r[2] - 3.2;
    const emp = EMP('pkm', ex, ey, east, f === 's' ? [-0.5, 1.15] : [-1.15, 0.5], 1.45);
    for (const [dx, dy, a] of [[-10, f === 's' ? 2.5 : -2.5, 0.1], [-4, f === 's' ? 7 : -7, -0.08], [-7, f === 's' ? 5 : -5, Math.PI / 2]]) P('jersey', ex + dx, ey + dy, a);
    // cuartel, tienda de campaña, técnica, generador
    const inr = grow(r, -1.6), bw = Math.min(14, inr[2] - inr[0] - 1), bh = Math.min(9, inr[3] - inr[1] - 1);
    const bx0 = sn(f === 's' || f === 'n' ? inr[0] + 0.5 : inr[0] + 0.5), by0 = sn(f === 's' ? inr[1] + 0.5 : f === 'n' ? inr[3] - bh - 0.5 : inr[1] + 0.5);
    const pl = raise(plan([bx0, by0, sn(bx0 + bw), sn(by0 + bh)], f, 'barracks'), { mat: SM.BLOCK, pal: 7, tint: 1, name: 'Cuartel', mil: true });
    const yard = f === 's' ? [inr[0], by0 + bh + 1, inr[2], inr[3]] : f === 'n' ? [inr[0], inr[1], inr[2], by0 - 1] : [bx0 + bw + 1, inr[1], inr[2], inr[3]];
    tryP('technical', yard[2] - 4, (yard[1] + yard[3]) / 2, R.range(-0.1, 0.1), { color: 6 });
    const gx = yard[0] + 2, gy = yard[1] + 1.5; if (tryP('generator', gx, gy, 0)) E('generator', gx, gy, 0.9);
    scatter(yard, 'barrel', 3); scatter(yard, 'crate', 2); scatter(yard, 'ammo', 2);
    const fx = (yard[0] + yard[2]) / 2, fy = (yard[1] + yard[3]) / 2; if (tryP('barrel', fx, fy, 0, { fire: 1 })) { L(fx, fy, 1.3, 6, [1.0, 0.55, 0.2], 1.2, { fire: 1 }); E('fire', fx, fy, 0.6); }
    L(ex - 3, ey - ny * 3, 4.5, 16, [0.95, 0.97, 1.0], 1.5, { night: 1, kind: 'flood', spot: [1, 0.2, 0.55] });
    P('sign', b.r[2] - 0.6, f === 's' ? b.r[3] + 0.5 : b.r[1] - 0.5, 0);
    zone(b, 'PUESTO DE CONTROL');
    cells.push({ pri: 0, n: 6, fill: (n) => { S(sq, ex - 0.6, ey, east, 'akm', 'idle', null, { mount: emp, crouch: 1 }); let k = 1; if (k < n) { S(sq, gap0 + 1, g.c - ny * 1.6, east, 'akm', 'idle', null, { crouch: 1 }); k++; } if (k < n) { S(sq, ex - 8, ey + (f === 's' ? 2.5 : -2.5) - ny * 0.9, east, 'svd', 'idle', null, { crouch: 1 }); k++; } k += garrison(sq, [pl], Math.min(2, n - k), f); if (k < n) { const a = [yard[0] + 1, yard[1] + 1], c = [yard[2] - 1, yard[3] - 1]; S(sq, a[0], a[1], 0, rifle(), 'patrol', [a, [c[0], a[1]], c, [a[0], c[1]]]); k++; } return k; } });
  }
  function compound(b) {
    const f = frontOf(b), r = grow(b.r, -1), sq = cellName(), cw = 0.35, ch = 2.8;
    W.ground(r[0], r[1], r[2], r[3], GM.DIRT, 1);
    const g = seg(r, f), gp = sn((g.a + g.b) / 2 + R.range(-3, 3)), gw = 4.8;
    for (const s of SIDES) { const q = seg(r, s); const pieces = s === f ? [[q.a, gp - gw / 2], [gp + gw / 2, q.b]] : [[q.a, q.b]]; for (const [a, c] of pieces) if (q.o === 'h') wallSeg(a, q.c - cw / 2, c, q.c + cw / 2, ch, SM.CONCRETE, 1); else wallSeg(q.c - cw / 2, a, q.c + cw / 2, c, ch, SM.CONCRETE, 1); }
    door(g.o === 'h' ? gp : g.c, g.o === 'h' ? g.c : gp, g.o, gw, SM.DOOR_METAL, 1, 'gate', true, 0.36);
    // portillo trasero
    { const q = seg(r, OPP[f]), p = sn((q.a + q.b) / 2 + R.range(-4, 4)); door(q.o === 'h' ? p : q.c, q.o === 'h' ? q.c : p, q.o, 1.2, SM.DOOR_METAL, -1, 'door', false, 0.36); }
    const fr = frame(r, f), vw = sn(Math.min(26, fr.L - 12)), vd = sn(Math.min(14, fr.D - 16)), u0 = sn((fr.L - vw) / 2), v0 = sn(fr.D - vd - 4);
    const vrc = fr.rect(u0, v0, u0 + vw, v0 + vd);
    W.ground(...grow(vrc, 1.2), GM.TILE, 1);
    const villa = raise(plan(vrc, f, 'villa'), { mat: SM.PLASTER, pal: 3, tint: 1, h: 3.4, wallH: 3.2, name: 'Villa', mil: true });
    const ug = gp - (f === 'w' || f === 'e' ? r[1] : r[0]), gu0 = ug + 4.5 + 5 < fr.L - 0.5 ? ug + 4.5 : ug - 9.5;
    const grc = fr.rect(sn(gu0), 1.5, sn(gu0) + 5, 6.5);
    const guard = raise(plan(grc, fr.B, 'guard'), { mat: SM.BLOCK, pal: 7, tint: 1, h: 2.9, wallH: 2.6, name: 'Guardia', mil: true });
    const [ex, ey] = fr.pt(ug, 7.5), toGate = ANG[f];
    const emp = EMP('dshk', ex, ey, toGate, [-0.75, 0.75], 1.6);
    const yard = grow(r, -0.8);
    for (const t2 of ['palm', 'palm', 'palm', 'olive', 'water_tank', 'water_tank', 'generator', 'barrel', 'barrel']) scatter(yard, t2, 1);
    scatter(yard, 'car_suv', 1, { color: 0 }, () => R.pick([0, Math.PI / 2])); scatter(yard, 'technical', 1, { color: 6 }, () => R.pick([0, Math.PI / 2])); E('generator', (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 0.5);
    for (const [cx, cy] of [[r[0] + 2, r[1] + 2], [r[2] - 2, r[1] + 2], [r[0] + 2, r[3] - 2], [r[2] - 2, r[3] - 2]]) L(cx, cy, 6.5, 14, [1.0, 0.75, 0.42], 1.3, { night: 1, kind: 'lamp' });
    zone(b, 'COMPLEJO');
    cells.push({ pri: 0, n: 7, fill: (n) => { S(sq, ex, ey, toGate, 'akm', 'idle', null, { mount: emp }); let k = 1; const gp2 = guard.posts.find((p) => p.kind === 'room'); if (gp2 && k < n) { S(sq, gp2.x, gp2.y, gp2.dir, 'akm', 'idle', null, { role: 'leader' }); k++; } if (k < n) { const p = villa.posts.find((q) => q.kind === 'room'); if (p) { S(sq, p.x, p.y, p.dir, 'pkm', 'idle', null, { crouch: 1 }); k++; } } k += garrison(sq, [villa], Math.min(2, n - k), f); if (k < n) { const a = [yard[0] + 1.5, yard[1] + 1.5], c = [yard[2] - 1.5, yard[3] - 1.5]; S(sq, a[0], a[1], 0, rifle(), 'patrol', [a, [c[0], a[1]], c, [a[0], c[1]]]); k++; } return k; } });
  }
  function industrial(b) {
    const f = frontOf(b), r = grow(b.r, -1), sq = cellName(), iw = 0.3, ih = 2.8;
    W.ground(r[0], r[1], r[2], r[3], GM.SLAB, 0);
    const g = seg(r, f), gp = sn(g.a + (g.b - g.a) * R.range(0.25, 0.75)), gw = 6;
    for (const s of SIDES) { const q = seg(r, s); const pieces = s === f ? [[q.a, gp - gw / 2], [gp + gw / 2, q.b]] : [[q.a, q.b]]; for (const [a, c] of pieces) if (q.o === 'h') wallSeg(a, q.c - iw / 2, c, q.c + iw / 2, ih, SM.BLOCK, 7); else wallSeg(q.c - iw / 2, a, q.c + iw / 2, c, ih, SM.BLOCK, 7); }
    KEEP.push(g.o === 'h' ? [gp - gw / 2, g.c - 4, gp + gw / 2, g.c + 4] : [g.c - 4, gp - gw / 2, g.c + 4, gp + gw / 2]);
    // nave con oficina
    const fr = frame(r, f), nw = sn(Math.min(26, fr.L * 0.6)), nd = sn(Math.min(20, fr.D - 9)), u0 = sn(fr.L - nw - 1.5 > gp - (f === 'w' || f === 'e' ? r[1] : r[0]) ? fr.L - nw - 1.5 : 1.5), v0 = sn(fr.D - nd - 1.5);
    const N = fr.rect(u0, v0, u0 + nw, v0 + nd);
    const ow = 6, od = 5.5, ofs = f;
    const Orc = ofs === 'n' || ofs === 'w' ? [N[0], N[1], N[0] + ow, N[1] + od] : ofs === 's' ? [N[0], N[3] - od, N[0] + ow, N[3]] : [N[2] - ow, N[1], N[2], N[1] + od];
    const off = { r: Orc, type: 'office' };
    const pg = seg(N, f), op = sn(Math.min(pg.b - 2.8, pg.a + Math.max(9.6, (pg.b - pg.a) * 0.62)));
    // muros de la nave y huecos
    W.ground(N[0], N[1], N[2], N[3], GM.GARAGE, 0);
    for (const s of SIDES) { const q = seg(N, s); if (q.o === 'h') wallSeg(q.a - T / 2, q.c - T / 2, q.b + T / 2, q.c + T / 2, 6.0, SM.SHEET, 0); else wallSeg(q.c - T / 2, q.a - T / 2, q.c + T / 2, q.b + T / 2, 6.0, SM.SHEET, 0); }
    const doorsN = [], winsN = [];
    const opn = pg.o === 'h' ? [op, pg.c] : [pg.c, op]; if (pg.o === 'h') W.opening(op - 2.1, pg.c - T / 2, op + 2.1, pg.c + T / 2, 4.6); else W.opening(pg.c - T / 2, op - 2.1, pg.c + T / 2, op + 2.1, 4.6); keepDoor(opn[0], opn[1], pg.o, 4.2);
    doorsN.push({ x: opn[0], y: opn[1], o: pg.o, w: 4.2 });
    const side2 = fr.l === ofs ? fr.r : fr.r === ofs ? fr.l : fr.r; { const q = seg(N, side2), p = sn((q.a + q.b) / 2); const d = { x: q.o === 'h' ? p : q.c, y: q.o === 'h' ? q.c : p, o: q.o, w: 1.0 }; door(d.x, d.y, d.o, 1.0, SM.DOOR_METAL, 1); doorsN.push(d); }
    for (const s of [fr.B, side2]) { const q = seg(N, s); for (const t2 of [0.3, 0.7]) { const p = sn(q.a + (q.b - q.a) * t2); if (doorsN.some((d) => Math.hypot(d.x - (q.o === 'h' ? p : q.c), d.y - (q.o === 'h' ? q.c : p)) < 2.5)) continue; if (q.o === 'h') W.window(p - 1, q.c - T / 2, p + 1, q.c + T / 2, 3.2, 4.4); else W.window(q.c - T / 2, p - 1, q.c + T / 2, p + 1, 3.2, 4.4); winsN.push({ x: q.o === 'h' ? p : q.c, y: q.o === 'h' ? q.c : p, o: q.o, w: 2.0, sill: 3.2, head: 4.4, side: s }); } }
    // oficina en una esquina de la nave
    W.ground(Orc[0], Orc[1], Orc[2], Orc[3], GM.TILE, 2);
    for (const s of SIDES.filter((s) => !onSide(Orc, N, s))) { const q = seg(Orc, s); if (q.o === 'h') wallSeg(q.a - T / 2, q.c - T / 2, q.b + T / 2, q.c + T / 2, 3.0, SM.BLOCK, 4); else wallSeg(q.c - T / 2, q.a - T / 2, q.c + T / 2, q.b + T / 2, 3.0, SM.BLOCK, 4); }
    // la oficina reutiliza los muros exteriores de la nave en dos lados; puerta y ventana hacia la nave
    const inSides = SIDES.filter((s) => !onSide(Orc, N, s)); const ds = inSides[0], ws = inSides[1] || inSides[0];
    { const q = seg(Orc, ds), p = sn((q.a + q.b) / 2); const d = { x: q.o === 'h' ? p : q.c, y: q.o === 'h' ? q.c : p, o: q.o, w: 1.0 }; door(d.x, d.y, d.o, 1.0, SM.DOOR_WOOD, -1); doorsN.push(d); }
    { const q = seg(Orc, ws), p = sn(q.a + (q.b - q.a) * (ws === ds ? 0.2 : 0.5)); if (q.o === 'h') W.window(p - 0.9, q.c - T / 2, p + 0.9, q.c + T / 2, 1.0, 2.1); else W.window(q.c - T / 2, p - 0.9, q.c + T / 2, p + 0.9, 1.0, 2.1); winsN.push({ x: q.o === 'h' ? p : q.c, y: q.o === 'h' ? q.c : p, o: q.o, w: 1.8, sill: 1, head: 2.1, side: ws }); keepWin(q.o === 'h' ? p : q.c, q.o === 'h' ? q.c : p, q.o, 1.8); }
    const bid = W.addBuilding({ roof: 1, tint: 0, name: 'Nave' }); bCount++; W.roof(bid, N[0] - T / 2, N[1] - T / 2, N[2] + T / 2, N[3] + T / 2, 6.4, 0); parapets(bid, 6.4, 0.2);
    for (const wn of winsN) keepWin(wn.x, wn.y, wn.o, wn.w);
    const npl = { r: N, front: f, rooms: [off], doors: doorsN, wins: winsN, posts: [] }; PLANS.push({ r: N, rooms: [{ r: N }], posts: [] });
    furnish(npl, off, { mil: true });
    // estanterías industriales en filas, con pasillos libres hasta las puertas
    const hall = grow(N, -0.13), rack = CAT.rack, horiz = (hall[2] - hall[0]) >= (hall[3] - hall[1]);
    const okR = (rc) => !hit(rc, grow(Orc, 1.0)) && !KEEP.some((k) => hit(rc, k)) && inside(rc, hall);
    const mainAisle = pg.o === 'h' ? [op - 2.6, hall[1], op + 2.6, hall[3]] : [hall[0], op - 2.6, hall[2], op + 2.6];
    for (let a = (horiz ? hall[1] : hall[0]) + 2.6; a < (horiz ? hall[3] : hall[2]) - 2.2; a += 3.6) for (let c = (horiz ? hall[0] : hall[1]) + 2.4; c < (horiz ? hall[2] : hall[3]) - 2.4; c += rack.w + 0.15) {
      const x = horiz ? c : a, y = horiz ? a : c, rc = foot('rack', x, y, horiz ? 0 : Math.PI / 2); if (!okR(grow(rc, 0.4)) || hit(rc, mainAisle)) continue; P('rack', x, y, horiz ? 0 : Math.PI / 2, { goods: R.int(0, 3) }); KEEP.push(rc);
    }
    // pasillos que unen las calles entre estanterías: el central y los dos de los extremos quedan libres
    KEEP.push(mainAisle); if (horiz) { KEEP.push([hall[0] + 0.7, hall[1], hall[0] + 2.35, hall[3]], [hall[2] - 2.35, hall[1], hall[2] - 0.7, hall[3]]); } else { KEEP.push([hall[0], hall[1] + 0.7, hall[2], hall[1] + 2.35], [hall[0], hall[3] - 2.35, hall[2], hall[3] - 0.7]); }
    const nfree = []; for (let k = 0; k < 60; k++) { const x = R.range(hall[0] + 1, hall[2] - 1), y = R.range(hall[1] + 1, hall[3] - 1); if (areaFree([x - 0.6, y - 0.6, x + 0.6, y + 0.6]) && !hit([x, y, x, y], Orc)) nfree.push([x, y]); }
    for (const t2 of ['forklift', 'pallet', 'boxes', 'barrel', 'barrel', 'crate', 'crate']) scatter(hall, t2, 1);
    for (let k = 0; k < 4; k++) { const [x, y] = [hall[0] + (hall[2] - hall[0]) * (k % 2 ? 0.3 : 0.7), hall[1] + (hall[3] - hall[1]) * (k < 2 ? 0.3 : 0.7)]; L(x, y, 5.6, 11, [0.82, 0.92, 1.0], 1.1, { night: 1, kind: 'tube', bid }); }
    E('hum', (N[0] + N[2]) / 2, (N[1] + N[3]) / 2, 0.5);
    // patio: garita junto a la entrada, contenedores, contenedor de basura
    const gu = gp - (f === 'w' || f === 'e' ? r[1] : r[0]) + (gp - (f === 'w' || f === 'e' ? r[1] : r[0]) < fr.L / 2 ? 4 : -7.2);
    const grc = fr.rect(sn(gu), 1.2, sn(gu) + 3, 4.0);
    const gpl = raise(plan(grc, f, 'guard'), { mat: SM.BLOCK, pal: 7, tint: 1, h: 2.9, wallH: 2.6, name: 'Garita', mil: true });
    const ygate = fr.pt(gp - (f === 'w' || f === 'e' ? r[1] : r[0]), 0);
    for (let k = 0; k < 7; k++) { const vert = R.chance(0.5); scatter(grow(r, -1), 'container', 1, { col: R.int(0, 3), h: k < 2 ? 5.2 : 2.6, stacked: k < 2 }, () => (vert ? Math.PI / 2 : 0)); }
    scatter(grow(r, -1), 'dumpster', 1); scatter(grow(r, -1), 'pallet', 2); scatter(grow(r, -1), 'barrel', 3);
    for (const [cx, cy] of [fr.pt(4, fr.D - 3), fr.pt(fr.L - 4, 3), fr.pt(gp - (f === 'w' || f === 'e' ? r[1] : r[0]), 6)]) L(cx, cy, 6.5, 14, [1.0, 0.75, 0.42], 1.3, { night: 1, kind: 'lamp' });
    zone(b, 'ZONA INDUSTRIAL');
    cells.push({ pri: 1, n: 5, fill: (n) => { let k = garrison(sq, [gpl], 1, f); for (let i = 0; i < 2 && k < n; i++) { const p = R.pick(nfree.length ? nfree : [[(N[0] + N[2]) / 2, (N[1] + N[3]) / 2]]); S(sq, p[0], p[1], R.range(-3, 3), i ? 'pkm' : rifle(), 'idle', null, i ? { crouch: 1 } : {}); k++; } k += garrison(sq, [npl], Math.min(1, n - k), f); if (k < n) { const a = [r[0] + 2, r[1] + 2], c = [r[2] - 2, r[3] - 2]; S(sq, a[0], a[1], 0, rifle(), 'patrol', [a, [c[0], a[1]], c, [a[0], c[1]]]); k++; } return k; } });
  }
  function gas(b) {
    const f = b.av, fr = frame(b.r, f), sq = cellName();
    W.ground(b.r[0], b.r[1], b.r[2], b.r[3], GM.SLAB, 1);
    // marquesina con surtidores junto a la avenida
    const cu = sn(R.range(2, Math.max(2.5, fr.L - 16))), C = fr.rect(cu, 2, cu + 12, 9.5), cx = (C[0] + C[2]) / 2, cy = (C[1] + C[3]) / 2;
    for (const [x, y] of [[C[0] + 0.8, C[1] + 0.8], [C[2] - 0.8, C[1] + 0.8], [C[0] + 0.8, C[3] - 0.8], [C[2] - 0.8, C[3] - 0.8]]) W.solid(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 4.8, SM.CONCRETE, 3);
    const isl = f === 's' || f === 'n' ? [cx - 3.5, cy - 0.7, cx + 3.5, cy + 0.7] : [cx - 0.7, cy - 3.5, cx + 0.7, cy + 3.5]; W.ground(...isl, GM.CURB, 2); W.prop(...isl, 0.15, SM.STONE);
    const canopy = W.addBuilding({ roof: 3, tint: 0, name: 'Marquesina' }); bCount++; W.roof(canopy, C[0], C[1], C[2], C[3], 4.8, 0);
    for (const k of [-1.5, 1.5]) P('pump', f === 's' || f === 'n' ? cx + k : cx, f === 's' || f === 'n' ? cy : cy + k, f === 's' || f === 'n' ? 0 : Math.PI / 2);
    for (const [x, y] of [[C[0] + 3, C[1] + 2], [C[2] - 3, C[3] - 2]]) L(x, y, 4.6, 10, [0.9, 0.97, 1.0], 1.2, { night: 1, kind: 'tube', bid: canopy });
    const [sx, sy] = fr.pt(cu + 13.5, 0.6); P('sign', sx, sy, 0);
    // quiosco detrás de la marquesina y taller al lado
    const k0 = fr.rect(cu + 1, 11, cu + 10, Math.min(16, fr.D - 1));
    const kio = raise(plan(k0, f, 'shop'), { mat: SM.PLASTER, pal: 3, name: 'Quiosco' });
    let shop = null; if (fr.L - cu - 13 > 12) { const tw = sn(Math.min(16, fr.L - cu - 14)), td = sn(Math.min(13, fr.D - 4)); const t0 = fr.rect(cu + 13.5, 2, cu + 13.5 + tw, 2 + td); shop = raise(plan(t0, f, 'garage'), { mat: SM.BLOCK, pal: 7, tint: 1, wallH: 4.0, h: 4.4, name: 'Taller', floor: GM.GARAGE }); }
    if (R.chance(0.6)) scatter(grow(C, -0.8), 'car_sedan', 1, { color: R.int(0, 6) }, () => (f === 's' || f === 'n' ? 0 : Math.PI / 2));
    // aparcamiento en lo que queda
    const rest = cu > 14 ? fr.rect(0.5, 2, cu - 1, fr.D - 1) : null;
    if (rest) { W.ground(rest[0], rest[1], rest[2], rest[3], GM.ASPHALT, 1); for (let k = 0; k < 6; k++) scatter(grow(rest, -0.5), R.pick(['car_sedan', 'car_suv', 'car_pickup', 'car_van']), 1, { color: R.int(0, 6) }, () => (f === 's' || f === 'n' ? Math.PI / 2 : 0) + R.range(-0.05, 0.05)); if (R.chance(0.6)) { const p = scatter(grow(rest, -1), 'car_wreck', 1, { fire: 1 }); if (p) { const pp = out.props[out.props.length - 1]; L(pp.x, pp.y, 1.2, 8, [1.0, 0.55, 0.18], 1.6, { fire: 1 }); E('fire', pp.x, pp.y, 1); } } }
    scatter(grow(b.r, -1), 'tires', 3); scatter(grow(b.r, -1), 'barrel', 2);
    zone(b, 'GASOLINERA');
    cells.push({ pri: 1, n: 4, fill: (n) => garrison(sq, [kio].concat(shop ? [shop] : []), n, f) });
  }
  function farm(b) {
    const sq = cellName(), r = b.r;
    W.ground(r[0], r[1], r[2], r[3], GM.DIRT, 2);
    for (let y = r[1] + 4; y < r[3] - 2; y += 6) W.ground(r[0], y - 0.35, r[2], y + 0.35, GM.GRASS, 0);
    for (const s of SIDES) { const q = seg(r, s); let a = q.a + R.range(0, 2); while (a < q.b - 2) { const c = Math.min(q.b - 0.5, a + R.range(4, 8)); if (q.o === 'h') wallSeg(a, q.c - 0.17, c, q.c + 0.17, 1.15, SM.ADOBE, 0); else wallSeg(q.c - 0.17, a, q.c + 0.17, c, 1.15, SM.ADOBE, 0); a = c + R.range(2.6, 4.5); } }
    const fw = Math.min(14, b.w - 4), fd = Math.min(11, b.h - 4), corner = R.pick([[r[0] + 2, r[1] + 2], [r[2] - 2 - fw, r[3] - 2 - fd]]);
    const frc = [sn(corner[0]), sn(corner[1]), sn(corner[0] + fw), sn(corner[1] + fd)];
    const fside = frc[0] < b.cx ? 'e' : 'w';
    const fh = raise(plan(frc, fside, 'farm'), { mat: SM.ADOBE, pal: 1, tint: 2, h: 3.0, wallH: 2.8, name: 'Granja' });
    for (let y = r[1] + 3; y < r[3] - 2; y += 6) for (let x = r[0] + 3; x < r[2] - 2; x += 6) { if (R.next() < 0.2) continue; tryP('palm', x + R.range(-0.8, 0.8), y + R.range(-0.8, 0.8), R.range(0, 6)); }
    for (let k = 0; k < 5; k++) scatter(grow(r, -1), 'haybale', 1, {}, () => R.range(0, 3));
    scatter(grow(r, -1), 'car_pickup', 1, { color: 5 }); scatter(grow(r, -1), 'water_tank', 1); scatter(grow(r, -1), 'shrub', 4, () => ({ scale: R.range(0.6, 1.1) }));
    L((frc[0] + frc[2]) / 2, (frc[1] + frc[3]) / 2, 2.6, 6, [1.0, 0.75, 0.45], 0.9, { night: 1, kind: 'lantern' });
    zone(b, 'PALMERAL');
    cells.push({ pri: 3, n: 4, fill: (n) => { const pts = [[r[0] + 2.5, r[1] + 2.5], [r[2] - 2.5, r[1] + 2.5], [r[2] - 2.5, r[3] - 2.5], [r[0] + 2.5, r[3] - 2.5]]; let k = 0; S(sq, pts[0][0], pts[0][1], 0, rifle(), 'patrol', pts); k++; if (k < n) { S(sq, pts[0][0] + 1, pts[0][1] + 0.6, 0, rifle(), 'patrol', pts.map(([x, y]) => [x + 1, y + 0.6]), { follow: 1 }); k++; } return k + garrison(sq, [fh], n - k, fside); } });
  }
  function construction(b) {
    const sq = cellName(), r = grow(b.r, -0.5), f = frontOf(b);
    W.ground(r[0], r[1], r[2], r[3], GM.DIRT, 0);
    const g = seg(r, f), gp = sn((g.a + g.b) / 2), gw = 4;
    for (const s of SIDES) { const q = seg(r, s); const pieces = s === f ? [[q.a, gp - gw / 2], [gp + gw / 2, q.b]] : [[q.a, q.b]]; for (const [a, c] of pieces) if (q.o === 'h') W.solid(a, q.c - 0.06, c, q.c + 0.06, 2.0, SM.FENCE); else W.solid(q.c - 0.06, a, q.c + 0.06, c, 2.0, SM.FENCE); }
    KEEP.push(g.o === 'h' ? [gp - gw / 2, g.c - 3, gp + gw / 2, g.c + 3] : [g.c - 3, gp - gw / 2, g.c + 3, gp + gw / 2]);
    const S0 = grow(r, -2.5), sw = Math.min(S0[2] - S0[0], 20), shh = Math.min(S0[3] - S0[1], 20), s0 = [S0[0], S0[1], S0[0] + sw, S0[1] + shh];
    W.ground(s0[0], s0[1], s0[2], s0[3], GM.SLAB, 2);
    const nxC = Math.max(2, Math.round(sw / 4.6)), nyC = Math.max(2, Math.round(shh / 4.6));
    for (let i = 0; i <= nxC; i++) for (let j = 0; j <= nyC; j++) { const x = s0[0] + (sw * i) / nxC, y = s0[1] + (shh * j) / nyC; W.solid(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 3.4, SM.CONCRETE, 3); }
    for (let k = 0; k < 5; k++) { const i = R.int(0, nxC - 1), j = R.int(0, nyC), x0 = s0[0] + (sw * i) / nxC, x1 = s0[0] + (sw * (i + 1)) / nxC, y = s0[1] + (shh * j) / nyC; const hh = R.pick([1.0, 1.4, 2.2, 3.0]); if (R.chance(0.5)) wallSeg(x0 + 0.2, y - 0.125, x1 - 0.2, y + 0.125, hh, SM.BLOCK, 7); else { const yy0 = s0[1] + (shh * Math.min(j, nyC - 1)) / nyC, yy1 = yy0 + shh / nyC; wallSeg(x0 - 0.125, yy0 + 0.2, x0 + 0.125, yy1 - 0.2, hh, SM.BLOCK, 7); } }
    const slab = W.addBuilding({ roof: 0, tint: 3, name: 'Forjado' }); bCount++; W.roof(slab, s0[0] - 0.2, s0[1] - 0.2, s0[0] + sw * 0.55, s0[1] + shh * 0.55, 3.4, 0);
    for (const t2 of ['scaffold', 'mixer', 'sandpile', 'gravel', 'bags', 'bags', 'planks', 'wheelbarrow', 'pallet', 'rubble']) scatter(grow(r, -1), t2, 1, t2 === 'rubble' ? { scale: 0.7 } : {});
    zone(b, 'OBRA');
    cells.push({ pri: 3, n: 3, fill: (n) => { const a = [s0[0] + 1, s0[1] + 1], c = [s0[2] - 1, s0[3] - 1]; S(sq, a[0], a[1], 0, rifle(), 'patrol', [a, [c[0], a[1]], c, [a[0], c[1]]]); if (n > 1) S(sq, (s0[0] + s0[2]) / 2, (s0[1] + s0[3]) / 2, ANG[f], R.chance(0.4) ? 'svd' : rifle(), 'idle', null, { crouch: 1 }); if (n > 2) S(sq, s0[2] - 1, s0[1] + 1, ANG[f], rifle(), 'idle', null); return Math.min(n, 3); } });
  }
  function park(b) {
    const r = grow(b.r, -0.5); W.ground(r[0], r[1], r[2], r[3], R.chance(0.5) ? GM.SAND : GM.DIRT, 1);
    for (let k = 0; k < Math.round(b.w * b.h / 60); k++) scatter(r, R.pick(['palm', 'shrub', 'shrub', 'olive']), 1);
    scatter(r, 'bench', 1); if (R.chance(0.5)) scatter(r, R.pick(['car_wreck', 'trash', 'rubble']), 1);
    for (let k = 0; k < 10; k++) { const x = R.range(r[0], r[2]), y = R.range(r[1], r[3]); if (fbm(x * 0.4, y * 0.4, 2, 4) > 0.5) W.ground(x - 0.8, y - 0.6, x + 0.8, y + 0.6, GM.GRASS, 0); }
  }
  // la plaza mayor: empedrado, una fuente seca al fondo, puestos y palmeras en los bordes y el centro libre, con sitio para que entre un vehículo
  function plaza(b) {
    const r = b.r, cx = b.cx, cy = b.cy, e = PZ.s ? 1 : -1, fy = cy + e * 8; W.ground(r[0], r[1], r[2], r[3], GM.PAVER, 2); W.ground(r[0] + 5, r[1] + 5, r[2] - 5, r[3] - 5, GM.SLAB, 1); for (const k of [-1, 0, 1]) W.ground(cx + k * 9 - 0.35, r[1] + 5, cx + k * 9 + 0.35, r[3] - 5, GM.PAVER, 0); W.ground(r[0] + 5, cy - 0.35, r[2] - 5, cy + 0.35, GM.PAVER, 0);
    for (let y = -4.2; y <= 4.2; y += 0.125) for (let x = -4.2; x <= 4.2; x += 0.125) { const d = Math.hypot(x, y), X = cx + x, Y = fy + y; if (d < 4.2) W.ground(X, Y, X + 0.125, Y + 0.125, d < 3.2 ? GM.TILE : GM.TERRAZZO, 0); if ((d > 3.2 && d < 3.65) || d < 0.55) W.solid(X, Y, X + 0.125, Y + 0.125, d < 0.55 ? 1.9 : 0.62, SM.STONE, 0); }
    KEEP.push([cx - 8, PZ.s ? r[1] - 9 : cy, cx + 8, PZ.s ? cy : r[3] + 9], [cx - 5, cy - 5, cx + 5, cy + 5], [cx - 4.4, fy - 4.4, cx + 4.4, fy + 4.4]);
    for (const s of [-1, 1]) { const x = s < 0 ? r[0] : r[2]; for (let y = r[1] + 4; y < r[3] - 3; y += 4.4) tryP('stall', x - s * 2.6, y + R.range(-0.5, 0.5), Math.PI / 2 * s, { col: R.int(0, 4) }); for (let y = r[1] + 6; y < r[3] - 4; y += 8.8) tryP('palm', x - s * 6.2, y, R.range(0, 6)); for (const y of [cy - 6, cy + 5]) tryP('bench', x - s * 8.4, y, Math.PI / 2); for (const y of [r[1] + 5.5, r[3] - 5.5]) { tryP('lamp', x - s * 5, y, 0); L(x - s * 5.8, y, 6.8, 15, [1.0, 0.68, 0.33], 1.2, { night: 1, kind: 'lamp' }); } }
    for (const x of [-7.5, 7.5]) tryP('bench', cx + x, fy, Math.PI / 2); for (const x of [-15, -7.5, 7.5, 15]) tryP('olive', cx + x, PZ.s ? r[3] - 3.4 : r[1] + 3.4, R.range(0, 6)); tryP(R.pick(['car_van', 'car_pickup']), cx + R.pick([-13.5, 13.5]), cy - e * 9, R.range(-0.2, 0.2), { color: R.int(0, 6) });
    for (let k = 0; k < 8; k++) tryP(R.pick(['crate_s', 'trash', 'boxes', 'chair_p', 'barrel']), R.pick([r[0] + R.range(3, 8), r[2] - R.range(3, 8)]), R.range(r[1] + 3, r[3] - 3), R.range(0, 6)); for (let k = 0; k < 10; k++) M('stain', R.range(r[0] + 2, r[2] - 2), R.range(r[1] + 2, r[3] - 2), R.range(0.6, 2), R.range(0.5, 1.4), R.range(0, 3)); out.labels.push(['PLAZA', cx, cy]);
  }
  const TH = { plaza, residential, commercial, checkpoint, compound, industrial, gas, farm, construction, park };
  for (const b of blocks.sort((a, c) => ['checkpoint', 'compound', 'industrial', 'gas', 'construction', 'commercial', 'residential', 'farm', 'park'].indexOf(a.theme) - ['checkpoint', 'compound', 'industrial', 'gas', 'construction', 'commercial', 'residential', 'farm', 'park'].indexOf(c.theme))) TH[b.theme](b);

  // ================================================================ MOBILIARIO URBANO
    for (let x = 6; x < X_DEP; x += 14) if (!gapX(x)) { tryP('lamp', x, AY - 5.55, Math.PI / 2); L(x, AY - 4.6, 6.8, 15, [1.0, 0.68, 0.33], 1.25, { night: 1, kind: 'lamp' }); }
  for (let x = 13; x < X_DEP; x += 14) if (!gapX(x)) { tryP('lamp', x, AY + 5.55, -Math.PI / 2); L(x, AY + 4.6, 6.8, 15, [1.0, 0.68, 0.33], 1.25, { night: 1, kind: 'lamp' }); }
  for (let x = 3; x < W.wm; x += 12) if (!gapX(x)) tryP('pole', x, AY - 7.1, 0, { cable: 12 });
  for (let x = 9; x < X_DEP; x += R.range(9, 16)) if (!gapX(x)) tryP('palm', x, AY + 6.6, R.range(0, 6));
  for (const c of xs) for (const [y0, y1] of [c.n ? [2, av0 - 2] : null, c.s ? [av1 + 2, W.hm - 2] : null].filter(Boolean)) for (let y = y0 + 4; y < y1; y += 18) { tryP('lamp', c.x - 5.0, y, 0); L(c.x - 4.1, y, 6.8, 14, [1.0, 0.68, 0.33], 1.15, { night: 1, kind: 'lamp' }); }
  // coches en la avenida y las calles; siempre queda un carril libre
  for (let k = 0; k < 9; k++) { const x = R.range(4, 148), lane = R.pick([-2.4, 2.4]); if (gapX(x)) continue; const t2 = R.pick(['car_sedan', 'car_sedan', 'car_suv', 'car_pickup', 'car_wreck', 'car_van']); tryP(t2, x, AY + lane + R.range(-0.4, 0.4), (lane < 0 ? Math.PI : 0) + R.range(-0.15, 0.15), { color: R.int(0, 6), crashed: R.chance(0.2) ? 1 : 0 }); }
  for (const c of xs) for (let k = 0; k < 3; k++) { const y = R.chance(0.5) && c.n ? R.range(4, av0 - 10) : c.s ? R.range(av1 + 10, W.hm - 4) : null; if (y === null) continue; tryP(R.pick(['car_sedan', 'car_wreck', 'car_van']), c.x + R.pick([-1.9, 1.9]), y, Math.PI / 2 + R.range(-0.08, 0.08), { color: R.int(0, 6) }); }
  for (let k = 0; k < 8; k++) tryP(R.pick(['trash', 'trash', 'tires', 'jersey', 'dumpster']), R.range(3, X_DEP - 3), R.pick([AY - 6.4, AY + 6.4]), R.range(0, 3));
  // barricada en la avenida: corta la vista desde la zona de despliegue
  // (todo sobre el asfalto: no invade aceras ni portales)
  if (!TOWN) { const bx = 152; P('bus_wreck', bx, AY + 1.6, 0.33); P('container', bx + 6.4, AY - 2.5, -0.28, { col: 1 }); P('jersey', bx - 6.2, AY - 2.6, 0.5); P('jersey', bx + 10.5, AY + 2.4, -0.4); P('tires', bx + 3.6, AY - 1.6); P('tires', bx + 4.3, AY - 1.0); M('stain', bx, AY + 1.6, 10, 4, 0.33); }

  // ================================================================ DESPLIEGUE (extremo este)
  if (TOWN) { out.start = { x: W.wm - 2, y: AY + 0.6, dir: Math.PI }; out.streets = xs.map((c) => ({ x: c.x, n: c.n, s: c.s })); }
  else { const dy = AY - 44;
    W.ground(X_DEP, 30 + dy, 200, 60 + dy, GM.DIRT, 1); W.ground(X_DEP, av0, 200, av1, GM.PAVER, 0); W.ground(X_DEP, AY - 4.5, 200, AY + 4.5, GM.ASPHALT, 0);
    for (let y = 30.5; y < 37; y += 1.05) P('hesco', 181.5, y + 0.52 + dy, Math.PI / 2); for (let y = 51; y < 58; y += 1.05) P('hesco', 181.5, y + 0.52 + dy, Math.PI / 2);
    for (let x = 182; x < 199; x += 1.05) { P('hesco', x + 0.52, 30.3 + dy, 0); P('hesco', x + 0.52, 58.4 + dy, 0); }
    for (let y = 45.6; y < 51.4; y += 1.05) P('hesco', 186.0, y + 0.52 + dy, Math.PI / 2);
    P('car_suv', 189.0, 40.8 + dy, Math.PI, { color: 7 }); P('car_suv', 192.6, 47.8 + dy, Math.PI + 0.05, { color: 7 }); P('car_pickup', 195.0, 54.0 + dy, -Math.PI / 2, { color: 7 });
    P('sandbags', 183.0, 40.3 + dy, Math.PI / 2); P('sandbags', 183.0, 41.55 + dy, Math.PI / 2); /* entre los sacos cabe un vehículo */ P('sandbags', 183.0, 46.4 + dy, Math.PI / 2); P('crate', 196.5, 35.0 + dy); P('ammo', 197.4, 35.6 + dy); P('ammo', 196.2, 36.2 + dy); P('generator', 197.5, 56.0 + dy, 0);
    for (const [x, y] of [[186, 33], [196, 33], [186, 56]]) P('palm', x, y + dy, R.range(0, 6));
    out.labels.push(['DESPLIEGUE', 184, 29 + dy]); out.labels.push(['AVENIDA', 20, AY + 1]);
    out.start = { x: 195.4, y: AY + 0.6, dir: Math.PI };
  }

  // ================================================================ MILICIA
  // presupuesto de efectivos a plena fuerza (Élite); las demás dificultades lo recortan al arrancar
  const BUDGET = opt.budget ?? 56; let used = 0;
  cells.sort((a, b) => a.pri - b.pri);
  const want = cells.reduce((s, c) => s + c.n, 0), scale = Math.min(1, BUDGET / Math.max(1, want));
  for (const c of cells) { const n = Math.max(2, Math.round(c.n * scale)); if (used + 2 > BUDGET + 2) break; used += c.fill(Math.min(n, BUDGET + 2 - used)); }
  // patrullas por las calles transversales
  for (const c of xs) { if (used >= BUDGET) break; const sq = cellName(), ys = c.n ? [4, av0 - 3] : [av1 + 3, W.hm - 4]; const a = [c.x - 5.3, ys[0]], b2 = [c.x - 5.3, ys[1]]; S(sq, a[0], a[1], Math.PI / 2, rifle(), 'patrol', [a, b2]); S(sq, a[0] + 0.9, a[1] - 0.5, Math.PI / 2, rifle(), 'patrol', [[a[0] + 0.9, a[1] - 0.5], [b2[0] + 0.9, b2[1] - 0.5]], { follow: 1 }); used += 2; }
  // ---------------------------------------------------------------- todo accesible
  // desde la zona de despliegue se tiene que poder llegar andando (con puertas) a todos los edificios;
  // si alguno ha quedado encerrado, se abre una puerta en una fachada que dé a terreno accesible
  W.computeBlock(); W.buildNav();
  const nw = W.nw, nh = W.nh; let seen = null;
  const flood = () => { seen = new Uint8Array(nw * nh); const s0 = W.nearestNav(out.start.x, out.start.y, 8); if (s0 < 0) return; const q = [s0]; seen[s0] = 1; while (q.length) { const c = q.pop(), x = c % nw, y = (c / nw) | 0; if (x > 0 && !seen[c - 1] && W.nav[c - 1]) { seen[c - 1] = 1; q.push(c - 1); } if (x < nw - 1 && !seen[c + 1] && W.nav[c + 1]) { seen[c + 1] = 1; q.push(c + 1); } if (y > 0 && !seen[c - nw] && W.nav[c - nw]) { seen[c - nw] = 1; q.push(c - nw); } if (y < nh - 1 && !seen[c + nw] && W.nav[c + nw]) { seen[c + nw] = 1; q.push(c + nw); } } };
  const reach = (x, y, r = 4) => { const n = W.nearestNav(x, y, r); return n >= 0 && seen[n] === 1; };
  flood(); out.repaired = 0;
  for (const pl of PLANS) {
    const inReach = (rm) => { if (rm.yard) { for (let y = rm.r[1] + 0.6; y < rm.r[3] - 0.5; y += 0.75) for (let x = rm.r[0] + 0.6; x < rm.r[2] - 0.5; x += 0.75) if (W.nav[W.navCell(x, y)] && seen[W.navCell(x, y)] === 1) return true; return false; } let any = false; for (let y = rm.r[1] + 0.25; y < rm.r[3] - 0.2; y += 0.25) for (let x = rm.r[0] + 0.25; x < rm.r[2] - 0.2; x += 0.25) { const n = W.navCell(x, y); if (W.nav[n]) { any = true; if (seen[n] === 1) return true; } } return !any; };
    const sealed = () => pl.rooms.some((rm) => !inReach(rm));
    if (!sealed()) continue;
    (out.repairLog = out.repairLog || []).push((pl.kind || (pl.t ? 'patio' : 'nave')) + ':' + pl.rooms.filter((rm) => !inReach(rm)).length + '/' + pl.rooms.length);
    let done = false;
    for (const rm of shuffle(pl.rooms).sort((p2, q2) => (inReach(p2) ? 1 : 0) - (inReach(q2) ? 1 : 0))) { if (done) break; for (const s of shuffle(SIDES)) { if (done || !onSide(rm.r, pl.r, s)) continue; const g = seg(rm.r, s), [nx, ny] = NRM[s];
      for (let p = g.a + 1.1; p <= g.b - 1.1 && !done; p += 0.5) {
        const x = g.o === 'h' ? p : g.c, y = g.o === 'h' ? g.c : p, wr = g.o === 'h' ? [p - 0.6, g.c - 0.2, p + 0.6, g.c + 0.2] : [g.c - 0.2, p - 0.6, g.c + 0.2, p + 0.6];
        if (pl.t) { let wall = true; W.rect(x - 0.05, y - 0.05, x + 0.05, y + 0.05, (i) => { if (W.top[i] < 2) wall = false; }); if (!wall) continue; }
        let bad = false; W.rect(wr[0], wr[1], wr[2], wr[3], (i) => { if (W.flag[i] & 4) bad = true; }); if (bad) continue; // una ventana sí puede convertirse en puerta
        const o = [x + nx * 0.9, y + ny * 0.9], ii = [x - nx * 0.9, y - ny * 0.9];
        if (!reach(o[0], o[1], 2)) continue;
        const zone2 = (c) => (g.o === 'h' ? [c[0] - 0.8, c[1] - 0.55, c[0] + 0.8, c[1] + 0.55] : [c[0] - 0.55, c[1] - 0.8, c[0] + 0.55, c[1] + 0.8]), inr = zone2(ii), outr = zone2(o);
        const clearOf = (r2) => { let ok = true; W.rect(r2[0], r2[1], r2[2], r2[3], (i) => { if (W.flag[i] & 4 || (W.hi[i] > W.lo[i] ? W.lo[i] > 0.05 : W.top[i] > 0.05)) ok = false; }); return ok; };
        if (!clearOf(inr) || !clearOf(outr)) continue;
        door(x, y, g.o, 0.95, pl.t ? SM.DOOR_WOOD : SM.DOOR_METAL, 1, 'door', false, pl.t || T); const a = [Math.min(x, ii[0], o[0]) - 2, Math.min(y, ii[1], o[1]) - 2, Math.max(x, ii[0], o[0]) + 2, Math.max(y, ii[1], o[1]) + 2];
        W.computeBlock(a[0], a[1], a[2], a[3]); W.buildNav(a[0], a[1], a[2], a[3]); flood(); out.repaired++; done = !sealed();
      } } }
  }
  // patrulla por el callejón del mercado
  for (const H of [halfN, halfS]) if (H.lane && !H.lane.wadi && used < BUDGET) { const sq = cellName(), a = [R.range(8, 40), H.lane.y + 1.6], b2 = [R.range(90, 140), H.lane.y + 1.6]; S(sq, a[0], a[1], 0, rifle(), 'patrol', [a, b2]); S(sq, a[0] - 0.9, a[1] - 0.5, 0, rifle(), 'patrol', [[a[0] - 0.9, a[1] - 0.5], [b2[0] - 0.9, b2[1] - 0.5]], { follow: 1 }); used += 2; }
  // ningún hostil cerca de la entrada ni viéndola: se descarta (y una célula de uno se queda en uno)
  const st0 = out.start;
  out.spawns = out.spawns.filter((s) => { const d = Math.hypot(s.x - st0.x, s.y - st0.y); return (TOWN || (d >= 55 && !(d < 115 && W.los(s.x, s.y, 1.5, st0.x, st0.y, 1.5)))) && (s.mount !== undefined || reach(s.x, s.y, 8)); });
  out.blocks = blocks.map((b) => ({ r: b.r, theme: b.theme })); out.plans = PLANS;
  out.keep = KEEP;
  W.dirtRoads(out.marks); dress(W, out, seed);
  return out;
}
