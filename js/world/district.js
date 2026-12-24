// Sector Bravo: barrio de una ciudad del desierto (200 × 128 m; zona de despliegue al este).
// Avenida, calle comercial, viviendas con patio, tiendas, zona industrial,
// gasolinera con taller, aparcamiento, puesto de control y una obra.
import { GM, SM } from './materials.js';
import { placeProp } from './props.js';
import { RNG, fbm } from '../core/util.js';

export function buildDistrict(world) {
  const W = world, R = new RNG(1337);
  const out = { props: [], doors: [], lights: [], emitters: [], spawns: [], marks: [], emplacements: [], labels: [], start: { x: 195.4, y: 44.6, dir: Math.PI } };
  const P = (type, x, y, rot = 0, o = {}) => { const inst = placeProp(W, Object.assign({ type, x, y, rot, v: R.int(0, 999) }, o)); out.props.push(inst); return inst; };
  const L = (x, y, z, r, color, int, o = {}) => out.lights.push(Object.assign({ x, y, z, r, color, int }, o));
  const E = (key, x, y, gain = 1) => out.emitters.push({ key, x, y, gain });
  const M = (type, x, y, w = 1, h = 1, rot = 0, o = {}) => out.marks.push(Object.assign({ type, x, y, w, h, rot }, o));
  // emplazamiento de arma fija con anillo de sacos terreros abierto por detrás
  const EMP = (id, kind, x, y, dir, arc, ring = 1.55) => { out.emplacements.push({ id, kind, x, y, dir, arc }); const n = 7; for (let k = 0; k < n; k++) { const a = dir - Math.PI * 0.62 + k * (Math.PI * 1.24 / (n - 1)); P('sandbags', x + Math.cos(a) * ring, y + Math.sin(a) * ring, a + Math.PI / 2, { w: 1.0 }); } P('ammo', x - Math.cos(dir) * 1.1 + Math.cos(dir + 1.6) * 0.7, y - Math.sin(dir) * 1.1 + Math.sin(dir + 1.6) * 0.7, dir); };

  function door(x, y, o, w, mat = SM.DOOR_WOOD, swing = 1, kind = 'door', open = false, t = 0.25) {
    const id = out.doors.length;
    const r = o === 'h' ? [x - w / 2, y - t / 2, x + w / 2, y + t / 2] : [x - t / 2, y - w / 2, x + t / 2, y + w / 2];
    W.doorCells(r[0], r[1], r[2], r[3], id, mat);
    const hinge = o === 'h' ? [x - w / 2, y] : [x, y - w / 2];
    out.doors.push({ id, rect: r, o, w, mat, swing, kind, hinge, open: false, ang: 0, target: 0, startOpen: open, hp: mat === SM.DOOR_WOOD ? 3 : 99 });
  }
  // Edificio a partir de habitaciones: genera muros, suelos, huecos y techo
  function building(o) {
    const t = o.t || 0.25, wh = o.wallH || 3.0, mat = o.mat || SM.PLASTER, pal = o.pal || 0;
    for (const r of o.rooms) W.ground(r[0], r[1], r[2], r[3], r[4] ?? GM.TILE, r[5] ?? 0);
    for (const r of o.rooms) {
      W.solid(r[0] - t / 2, r[1] - t / 2, r[2] + t / 2, r[1] + t / 2, wh, mat, pal);
      W.solid(r[0] - t / 2, r[3] - t / 2, r[2] + t / 2, r[3] + t / 2, wh, mat, pal);
      W.solid(r[0] - t / 2, r[1] - t / 2, r[0] + t / 2, r[3] + t / 2, wh, mat, pal);
      W.solid(r[2] - t / 2, r[1] - t / 2, r[2] + t / 2, r[3] + t / 2, wh, mat, pal);
    }
    for (const w of o.windows || []) { const [x, y, or, ww = 1.2] = w; if (or === 'h') W.window(x - ww / 2, y - t / 2, x + ww / 2, y + t / 2, w[4] || 1.0, w[5] || 2.1); else W.window(x - t / 2, y - ww / 2, x + t / 2, y + ww / 2, w[4] || 1.0, w[5] || 2.1); }
    for (const op of o.openings || []) { const [x, y, or, ww] = op; if (or === 'h') W.opening(x - ww / 2, y - t / 2, x + ww / 2, y + t / 2, op[4] || 2.4); else W.opening(x - t / 2, y - ww / 2, x + t / 2, y + ww / 2, op[4] || 2.4); }
    for (const d of o.doors || []) door(d[0], d[1], d[2], d[3] || 1.0, d[4] || SM.DOOR_WOOD, d[5] || 1, d[6] || 'door', d[7] || false, t);
    if (o.noRoof) return 0;
    const bid = W.addBuilding({ roof: o.roof || 0, tint: o.tint || 0, name: o.name });
    for (const r of o.rooms) W.roof(bid, r[0] - t / 2, r[1] - t / 2, r[2] + t / 2, r[3] + t / 2, o.h || 3.2, 0);
    for (const r of o.extraRoof || []) W.roof(bid, r[0], r[1], r[2], r[3], o.h || 3.2, 0);
    parapets(bid, (o.h || 3.2), o.parapet ?? 0.35);
    return bid;
  }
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
  const wallSeg = (x0, y0, x1, y1, h, mat, pal) => W.solid(x0, y0, x1, y1, h, mat, pal);

  // ================= SUELOS BASE: avenida y calle norte-sur =================
  W.ground(0, 36.5, 112, 51.5, GM.PAVER, 0);
  W.ground(52, 0, 65, 84, GM.PAVER, 1);
  W.ground(0, 39.5, 112, 48.5, GM.ASPHALT, 0);
  W.ground(55, 0, 62, 84, GM.ASPHALT, 2);
  W.ground(0, 39.3, 55, 39.5, GM.CURB, 1); W.ground(62, 39.3, 112, 39.5, GM.CURB, 1);
  W.ground(0, 48.5, 55, 48.7, GM.CURB, 1); W.ground(62, 48.5, 112, 48.7, GM.CURB, 1);
  W.ground(54.8, 0, 55, 39.3, GM.CURB, 2); W.ground(62, 0, 62.2, 39.3, GM.CURB, 2);
  W.ground(54.8, 48.7, 55, 84, GM.CURB, 0); W.ground(62, 48.7, 62.2, 84, GM.CURB, 0);
  for (const r of [[0, 39.3, 55, 39.5], [62, 39.3, 112, 39.5], [0, 48.5, 55, 48.7], [62, 48.5, 112, 48.7], [54.8, 0, 55, 39.3], [62, 0, 62.2, 39.3], [54.8, 48.7, 55, 84], [62, 48.7, 62.2, 84]]) W.prop(r[0], r[1], r[2], r[3], 0.15, SM.STONE);
  // marcas viales
  for (let x = 1; x < 111; x += 6) if (x < 50 || x > 66) M('dash', x + 1.5, 44, 3, 0.15);
  M('line', 27, 40.0, 54, 0.12); M('line', 87, 40.0, 50, 0.12); M('line', 27, 48.0, 54, 0.12); M('line', 87, 48.0, 50, 0.12);
  for (let y = 2; y < 82; y += 6) if (y < 36 || y > 51) M('dash', 58.5, y + 1.5, 0.15, 3);
  for (let i = 0; i < 8; i++) { M('zebra', 53.4, 40.2 + i * 1.05, 2.4, 0.5); M('zebra', 63.6, 40.2 + i * 1.05, 2.4, 0.5); M('zebra', 55.6 + i * 0.85, 38.1, 0.45, 2.2); M('zebra', 55.6 + i * 0.85, 49.9, 0.45, 2.2); }
  M('stop', 52.6, 44.0, 0.3, 8); M('stop', 64.4, 44.0, 0.3, 8);
  for (const [x, y] of [[20, 44.8], [46, 42.5], [74, 45.6], [90, 42.2], [58, 22], [59.5, 66]]) M('manhole', x, y, 0.7, 0.7);
  for (const x of [10, 30, 70, 100]) { M('drain', x, 39.85, 0.9, 0.35); M('drain', x + 8, 48.15, 0.9, 0.35); }
  for (let k = 0; k < 26; k++) M('oil', R.range(2, 110), R.range(40.5, 47.5), R.range(0.5, 1.6), R.range(0.4, 1.0), R.range(0, 3));
  for (let k = 0; k < 10; k++) M('tire', R.range(5, 105), R.range(41, 47), R.range(4, 9), 0.25, R.range(-0.08, 0.08));

  // ================= BLOQUE NO: viviendas, calle del mercado y callejones =================
  W.ground(0, 16.5, 52, 20.5, GM.DIRT, 0); W.ground(0, 17.6, 52, 19.4, GM.PAVER, 1);
  W.ground(24, 0, 27, 16.5, GM.DIRT, 1); W.ground(24, 20.5, 27, 36.5, GM.DIRT, 1);
  for (let k = 0; k < 14; k++) M('stain', R.range(1, 51), R.range(16.8, 20.2), R.range(0.6, 2), R.range(0.5, 1.4), R.range(0, 3));

  // --- Casa A: vivienda con patio (adobe y enlucido ocre)
  const bA = building({ name: 'Casa A', pal: 1, roof: 0, tint: 0, rooms: [
    [2, 2, 8.5, 7, GM.TILE, 0], [8.5, 2, 14.5, 7, GM.TILE, 1], [14.5, 2, 22, 7, GM.TILE, 2], [2, 7, 7.5, 11.5, GM.WOODF, 0], [2, 11.5, 7.5, 15.5, GM.TILE, 2]],
    doors: [[8.0, 7, 'h', 0.95, SM.DOOR_WOOD, 1], [11.5, 7, 'h', 1.0, SM.DOOR_WOOD, 1], [18.5, 7, 'h', 1.0, SM.DOOR_WOOD, -1], [8.5, 4.5, 'v', 0.95], [7.5, 9.0, 'v', 0.95, SM.DOOR_WOOD, 1], [7.5, 13.5, 'v', 0.95, SM.DOOR_WOOD, -1]],
    windows: [[5.2, 2, 'h', 1.2], [11.5, 2, 'h', 1.4], [18.2, 2, 'h', 1.2], [2, 9.2, 'v', 1.0], [2, 13.5, 'v', 1.0], [13.6, 7, 'h', 1.2], [20.6, 7, 'h', 1.0], [22, 4.5, 'v', 1.0], [7.5, 10.8, 'v', 0.7]],
  });
  W.ground(7.5, 7, 22, 15.5, GM.TILE, 3);
  wallSeg(7.5, 15.32, 22.18, 15.68, 2.6, SM.ADOBE, 0); wallSeg(21.82, 7, 22.18, 15.68, 2.6, SM.ADOBE, 0);
  door(13.2, 15.5, 'h', 2.4, SM.DOOR_METAL, -1, 'gate', false, 0.36); door(22, 11.6, 'v', 0.95, SM.DOOR_WOOD, 1, 'door', false, 0.36);
  P('bed', 4.0, 3.2, Math.PI / 2); P('wardrobe', 8.05, 3.4, Math.PI / 2); P('rug', 4.6, 5.3, 0, { w: 2.4, d: 1.6 });
  P('cushions', 11.5, 2.48, 0, { w: 5.4 }); P('cushions', 14.05, 4.6, Math.PI / 2, { w: 3.0 }); P('rug', 11.3, 4.6, 0, { w: 4.0, d: 2.5 }); P('low_table', 11.3, 4.6); P('tv', 9.3, 6.5, 0);
  P('counter', 18.0, 2.46, 0, { w: 4.6, kitchen: 1 }); P('fridge', 21.45, 2.5); P('table', 17.6, 5.2, 0, { w: 1.4, d: 0.8 }); P('chair', 17.0, 5.95, Math.PI / 2); P('chair', 18.2, 4.45, -Math.PI / 2); P('gascyl', 14.95, 2.55);
  P('mattress', 3.3, 8.2); P('mattress', 3.3, 9.5); P('shelf', 7.1, 10.6, Math.PI / 2); P('rug', 4.4, 9.0, 0, { w: 2.4, d: 2.2 });
  P('crate', 3.0, 12.4); P('crate_s', 3.0, 13.4); P('bags', 4.5, 14.9, 0); P('shelf', 6.9, 12.6, Math.PI / 2, { w: 1.6 }); P('barrel', 2.75, 14.8);
  P('olive', 16.5, 11.8, 0); P('water_tank', 20.9, 14.3); P('chair_p', 11.8, 10.3, 0.4); P('chair_p', 13.2, 10.1, 2.6); P('table_p', 12.5, 9.4); P('motorbike', 19.2, 9.4, 0.3); P('laundry', 13, 13.6, 0, { w: 6 });
  L(12.5, 11.0, 2.5, 7, [1.0, 0.72, 0.42], 1.1, { night: 1, kind: 'bulb' });

  // --- Bloque B: piso franco con pasillo central (enlucido blanco)
  building({ name: 'Bloque B', pal: 3, roof: 0, tint: 1, rooms: [
    [29, 3, 35, 8, GM.TILE, 0], [35, 3, 43, 8, GM.TILE, 1], [29, 8, 43, 10, GM.TERRAZZO, 0], [29, 10, 34, 14, GM.TILE, 2], [34, 10, 39, 14, GM.TILE, 2], [39, 10, 43, 14, GM.TILE, 3]],
    doors: [[29, 9, 'v', 1.1, SM.DOOR_WOOD, 1], [43, 9, 'v', 1.0, SM.DOOR_METAL, -1], [32, 8, 'h', 1.0], [39.5, 8, 'h', 1.0, SM.DOOR_WOOD, -1], [31.5, 10, 'h', 1.0], [36.5, 10, 'h', 1.0, SM.DOOR_WOOD, -1], [41, 10, 'h', 1.0]],
    windows: [[32, 3, 'h', 1.2], [37.5, 3, 'h', 1.2], [40.6, 3, 'h', 1.2], [31.5, 14, 'h', 1.2], [36.5, 14, 'h', 1.2], [41, 14, 'h', 1.2], [29, 5.5, 'v', 1.0], [29, 12, 'v', 1.0], [43, 5.5, 'v', 1.0], [43, 12, 'v', 1.0]],
  });
  P('table', 31.6, 5.4, 0, { w: 1.8, d: 0.9, maps: 1 }); P('chair', 30.8, 6.3, Math.PI / 2); P('chair', 32.4, 4.5, -Math.PI / 2); P('ammo', 34.2, 3.55, 0); P('ammo', 33.2, 3.55, 0); P('radio_desk', 29.9, 7.2, Math.PI / 2, { w: 1.2 });
  P('mattress', 36.8, 3.9); P('mattress', 39.1, 3.9); P('mattress', 41.5, 4.1, Math.PI / 2); P('rug', 38.5, 6.2, 0, { w: 3.6, d: 1.6 });
  P('bed', 30.0, 12.0, 0); P('wardrobe', 33.4, 11.0, Math.PI / 2);
  P('counter', 36.5, 13.45, Math.PI, { w: 4.4, kitchen: 1 }); P('fridge', 34.5, 10.6); P('table', 37.0, 11.6, 0, { w: 1.2, d: 0.7 });
  P('crate', 40.0, 13.3); P('crate', 42.2, 13.3, Math.PI / 2); P('gascyl', 39.6, 10.6); P('gascyl', 40.0, 10.55); P('boxes', 42.1, 11.3);
  W.ground(43, 3, 52, 14, GM.DIRT, 0);
  P('car_pickup', 47.6, 6.8, Math.PI / 2 + 0.06, { color: 0 }); P('generator', 50.2, 12.6, 0); P('water_tank', 44.5, 4.0); P('water_tank', 45.7, 4.0); P('tires', 50.8, 4.2); P('tires', 50.8, 5.0); P('barrel', 44.3, 13.0);
  E('generator', 50.2, 12.6, 0.9); L(50.2, 12.0, 1.4, 4, [1.0, 0.85, 0.6], 0.6, { night: 1, kind: 'bulb' });

  // --- Tienda de ultramarinos con vivienda trasera
  building({ name: 'Tienda', pal: 6, roof: 0, tint: 2, rooms: [[2, 29, 14, 35, GM.TILE, 2], [2, 23, 8, 29, GM.TILE, 0], [8, 23, 14, 29, GM.TILE, 3]],
    doors: [[8, 35, 'h', 2.0, SM.DOOR_METAL, 1, 'shutter', true], [5, 29, 'h', 1.0], [11, 29, 'h', 1.0, SM.DOOR_WOOD, -1], [5, 23, 'h', 1.0, SM.DOOR_METAL, 1], [8, 26, 'v', 0.95]],
    windows: [[11.6, 35, 'h', 2.0, 0.6, 2.2], [4.2, 35, 'h', 1.8, 0.6, 2.2], [2, 26, 'v', 1.0], [14, 26, 'v', 1.0], [14, 32, 'v', 1.2]],
  });
  P('shop_counter', 8.6, 31.4, 0, { w: 3.4 }); P('shop_shelf', 2.4, 32.0, Math.PI / 2, { w: 4.6 }); P('shop_shelf', 13.6, 32.6, -Math.PI / 2, { w: 3.6 }); P('fridge', 13.45, 29.7); P('boxes', 6.0, 29.8); P('crate_s', 10.5, 33.9);
  P('crate', 3.1, 24.0); P('crate', 3.1, 25.0); P('boxes', 6.8, 24.1); P('shelf', 7.6, 27.6, Math.PI / 2); P('desk', 11.0, 24.0, 0); P('office_chair', 11.0, 24.9); P('mattress', 12.6, 27.3, Math.PI / 2);
  P('ac_unit', 14.35, 30.5, Math.PI / 2); E('ac', 14.35, 30.5, 0.6);
  L(8, 32, 2.6, 7, [0.85, 0.95, 1.0], 1.0, { night: 1, kind: 'tube' });

  // --- Casa en ruinas (muros rotos de bloque, escombros)
  W.ground(15, 22.5, 23, 35, GM.TILE, 0);
  for (const r of [[15.2, 26, 18.5, 28.5], [19.5, 30, 22.5, 34.5], [16, 31, 18, 33.5]]) W.ground(r[0], r[1], r[2], r[3], GM.RUBBLE, 0);
  wallSeg(15, 22.4, 19.2, 22.65, 3.0, SM.BLOCK, 7); wallSeg(15, 22.5, 15.25, 27.8, 2.2, SM.BLOCK, 7); wallSeg(15, 31.2, 15.25, 35.1, 1.3, SM.BLOCK, 7);
  wallSeg(15, 34.9, 17.6, 35.15, 1.1, SM.BLOCK, 7); wallSeg(20.4, 34.9, 23.1, 35.15, 1.6, SM.BLOCK, 7); wallSeg(22.85, 26, 23.1, 35.1, 2.6, SM.BLOCK, 7); wallSeg(18.9, 22.5, 19.15, 26.6, 1.2, SM.BLOCK, 7);
  P('rubble', 17.2, 27.4, 0.3); P('rubble', 21.0, 32.3, -0.4, { scale: 0.9 }); P('rubble', 20.5, 24.4, 1.2, { scale: 0.7 }); P('trash', 16.6, 33.4, 0.7); P('sofa', 20.6, 28.6, 1.4, { burned: 1 });

  // --- Fila de tiendas con toldos frente a la avenida
  building({ name: 'Tiendas', pal: 0, roof: 0, tint: 0, rooms: [[29, 29.5, 36, 35, GM.TERRAZZO, 1], [36, 29.5, 43, 35, GM.TILE, 2], [43, 29.5, 50, 35, GM.TERRAZZO, 2], [29, 23, 36, 29.5, GM.TILE, 0], [36, 23, 43, 29.5, GM.TILE, 0], [43, 23, 50, 29.5, GM.TILE, 0]],
    doors: [[32.5, 35, 'h', 1.8, SM.DOOR_METAL, 1, 'shutter', true], [39.5, 35, 'h', 1.8, SM.DOOR_METAL, 1, 'shutter'], [46.5, 35, 'h', 1.8, SM.DOOR_METAL, 1, 'shutter', true], [31, 29.5, 'h', 1.0], [38, 29.5, 'h', 1.0, SM.DOOR_WOOD, -1], [45, 29.5, 'h', 1.0], [34, 23, 'h', 1.0, SM.DOOR_METAL], [41, 23, 'h', 1.0, SM.DOOR_METAL, -1], [48, 23, 'h', 1.0, SM.DOOR_METAL]],
    windows: [[30.3, 35, 'h', 1.4, 0.7, 2.2], [34.9, 35, 'h', 1.6, 0.7, 2.2], [37.3, 35, 'h', 1.4, 0.7, 2.2], [41.9, 35, 'h', 1.6, 0.7, 2.2], [44.3, 35, 'h', 1.4, 0.7, 2.2], [48.7, 35, 'h', 1.6, 0.7, 2.2], [29, 26, 'v', 1.0], [50, 26, 'v', 1.0], [50, 32.3, 'v', 1.2]],
  });
  for (const [x, y] of [[30.4, 31.0], [33.6, 31.2], [30.6, 33.5], [34.4, 33.6]]) { P('table_p', x, y); P('chair_p', x - 0.65, y + 0.1, 0.3); P('chair_p', x + 0.62, y - 0.2, 3.3); }
  P('shop_counter', 32.4, 29.95, 0, { w: 3.0 }); P('fridge', 35.5, 30.0);
  P('shop_shelf', 36.4, 32.2, Math.PI / 2, { w: 4.0 }); P('shop_shelf', 42.6, 32.2, -Math.PI / 2, { w: 4.0 }); P('shop_counter', 39.6, 30.1, 0, { w: 2.6 }); P('boxes', 39.0, 33.0);
  P('table', 46.5, 31.4, 0, { w: 2.2, d: 1.0, fabric: 1 }); P('shelf', 49.6, 32.0, -Math.PI / 2, { w: 2.4 }); P('chair', 45.4, 32.5, 0); P('crate_s', 43.6, 34.3);
  P('crate', 30.2, 24.0); P('boxes', 34.8, 24.2); P('crate', 37.2, 24.0, Math.PI / 2); P('crate_s', 42.0, 25.0); P('boxes', 44.2, 24.2); P('crate', 48.8, 27.8); P('ammo', 46.0, 24.0);
  P('awning', 32.5, 35.95, 0, { w: 7.0, d: 1.75, col: 0 }); P('awning', 39.5, 35.95, 0, { w: 7.0, d: 1.75, col: 1 }); P('awning', 46.5, 35.95, 0, { w: 7.0, d: 1.75, col: 2 });
  P('ac_unit', 29.0 - 0.35, 31.5, -Math.PI / 2); E('ac', 28.6, 31.5, 0.5);
  L(32.5, 32, 2.6, 7, [1.0, 0.8, 0.5], 1.0, { night: 1, kind: 'bulb' }); L(46.5, 32, 2.6, 6, [0.85, 0.95, 1.0], 0.8, { night: 1, kind: 'tube' });

  // --- Puestos del mercado
  const stallCols = [0, 1, 2, 3];
  for (const x of [4.5, 8.3, 16.5, 20.2, 31, 35, 39, 44.5, 48]) P('stall', x, 17.05, 0, { col: R.pick(stallCols), goods: R.int(0, 3) });
  for (const x of [6.4, 12.0, 18.5, 30, 36.5, 42, 47]) P('stall', x, 19.95, Math.PI, { col: R.pick(stallCols), goods: R.int(0, 3) });
  P('crate_s', 10.4, 17.0); P('crate_s', 10.6, 17.5); P('boxes', 26.0, 16.9); P('barrel', 22.6, 20.1); P('trash', 27.5, 20.0, 0.5); P('chair_p', 14.2, 17.2, 1);
  E('flap', 20, 18.5, 0.7); E('flap', 40, 18.5, 0.7);

  // ================= BLOQUE NE: zona industrial =================
  W.ground(66, 2, 111, 35, GM.SLAB, 0);
  for (const r of [[95.5, 3, 110.8, 34.5], [66.5, 27, 80, 34.5]]) W.ground(r[0], r[1], r[2], r[3], GM.DIRT, 1);
  const iw = 0.3, ih = 2.8, ip = 7;
  wallSeg(66, 2 - iw / 2, 111, 2 + iw / 2, ih, SM.BLOCK, ip); wallSeg(111 - iw / 2, 2, 111 + iw / 2, 35, ih, SM.BLOCK, ip);
  wallSeg(66, 35 - iw / 2, 85, 35 + iw / 2, ih, SM.BLOCK, ip); wallSeg(91, 35 - iw / 2, 111, 35 + iw / 2, ih, SM.BLOCK, ip);
  wallSeg(66 - iw / 2, 2, 66 + iw / 2, 10, ih, SM.BLOCK, ip); wallSeg(66 - iw / 2, 14, 66 + iw / 2, 35, ih, SM.BLOCK, ip);
  // nave
  building({ name: 'Nave', mat: SM.SHEET, pal: 0, roof: 1, tint: 0, wallH: 6.0, h: 6.4, parapet: 0.2, rooms: [[70, 6, 94, 26, GM.GARAGE, 0]],
    doors: [[70, 20, 'v', 1.0, SM.DOOR_METAL, 1]], openings: [[82, 26, 'h', 4.2, 4.6]], windows: [[76, 6, 'h', 2.0, 3.2, 4.4], [86, 6, 'h', 2.0, 3.2, 4.4], [94, 18, 'v', 2.0, 3.2, 4.4]] });
  const nave = W.bld.length - 1;
  wallSeg(87.875, 6, 88.125, 12.125, 3.0, SM.BLOCK, 4); wallSeg(87.875, 11.875, 94, 12.125, 3.0, SM.BLOCK, 4);
  W.ground(88.1, 6.1, 94, 12, GM.TILE, 2); door(88, 9.6, 'v', 1.0, SM.DOOR_WOOD, -1); W.window(90.3, 11.875, 92.3, 12.125, 1.0, 2.1);
  P('desk', 91.6, 7.0, 0); P('office_chair', 91.6, 7.8, 0.4); P('cabinet', 93.5, 9.0, -Math.PI / 2); P('cabinet', 93.5, 9.6, -Math.PI / 2); P('table', 90.0, 10.4, 0, { w: 1.2, d: 0.7 }); P('shelf', 88.6, 7.0, Math.PI / 2);
  for (const y of [9.2, 13.2, 17.2, 21.2]) for (const x of [73.6, 76.45, 79.3]) P('rack', x, y, 0, { goods: R.int(0, 3) });
  P('forklift', 86.0, 18.5, Math.PI + 0.2); P('pallet', 84.2, 22.8); P('boxes', 84.2, 22.8, 0.1); P('pallet', 86.0, 23.6); P('boxes', 86.0, 23.6, -0.1); P('crate', 90.5, 15.0); P('crate', 90.5, 16.0, 0.1);
  P('barrel', 92.8, 23.8); P('barrel', 93.4, 24.4); P('barrel', 92.6, 24.7); P('workbench', 82.5, 6.55, 0); P('car_van', 89.5, 20.5, Math.PI / 2 - 0.05, { color: 3 });
  for (const [x, y] of [[76, 11], [76, 19], [86, 11], [86, 19]]) L(x, y, 5.6, 11, [0.82, 0.92, 1.0], 1.15, { night: 1, kind: 'tube', bid: nave });
  E('hum', 82, 16, 0.5);
  // contenedores
  const cont = [[97.6, 7.4, 1, 0], [102.6, 7.4, 1, 1], [107.6, 8.0, 1, 2], [97.6, 15.2, 1, 3], [107.6, 16.0, 1, 1], [102.6, 19.8, 1, 0], [97.6, 25.0, 1, 2], [107.6, 26.6, 1, 3], [103.0, 30.6, 0, 1]];
  cont.forEach(([x, y, v, c], k) => P('container', x, y, v ? Math.PI / 2 : 0, { col: c, h: k === 1 || k === 4 ? 5.2 : 2.6, stacked: k === 1 || k === 4 }));
  // garita del portón
  building({ name: 'Garita', pal: 7, mat: SM.BLOCK, roof: 0, tint: 1, h: 2.9, wallH: 2.6, rooms: [[91.5, 31, 94.2, 33.8, GM.TILE, 2]], doors: [[92.9, 31, 'h', 0.9]], windows: [[91.5, 32.4, 'v', 1.2], [94.2, 32.4, 'v', 1.2], [92.85, 33.8, 'h', 1.2]] });
  P('desk', 93.6, 32.4, Math.PI / 2, { w: 1.0, d: 0.5 });
  P('jersey', 84.2, 36.6, 0.06); P('jersey', 92.2, 37.0, -0.04); P('pallet', 69.0, 31.5); P('boxes', 69.0, 31.5); P('crate', 71.0, 32.6); P('dumpster', 68.4, 4.0);
  for (const [x, y] of [[80, 30], [95.5, 33.5], [68, 16]]) L(x, y, 6.5, 14, [1.0, 0.75, 0.42], 1.3, { night: 1, kind: 'lamp' });

  // ================= BLOQUE SE: gasolinera, taller y aparcamiento =================
  W.ground(65, 51.5, 85, 67, GM.SLAB, 1);
  W.ground(70.5, 56.8, 77.5, 58.2, GM.CURB, 2); W.prop(70.5, 56.8, 77.5, 58.2, 0.15, SM.STONE);
  for (const [x, y] of [[68.8, 54.8], [79.2, 54.8], [68.8, 60.7], [79.2, 60.7]]) W.solid(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 4.8, SM.CONCRETE, 3);
  const canopy = W.addBuilding({ roof: 3, tint: 0, name: 'Marquesina' }); W.roof(canopy, 68, 54, 80, 61.5, 4.8, 0);
  P('pump', 72.5, 57.5, 0); P('pump', 75.5, 57.5, 0); P('sign', 66.5, 52.6, 0); P('car_sedan', 74.0, 59.6, 0.02, { color: 5 });
  building({ name: 'Quiosco', pal: 3, roof: 0, tint: 0, rooms: [[70, 62, 77, 66.5, GM.TILE, 2], [77, 62, 80, 66.5, GM.TILE, 0]],
    doors: [[73.5, 62, 'h', 1.2, SM.DOOR_METAL, 1], [77, 64, 'v', 0.95], [78.6, 66.5, 'h', 0.95, SM.DOOR_METAL, -1]],
    windows: [[71.6, 62, 'h', 1.8, 0.6, 2.2], [75.6, 62, 'h', 1.8, 0.6, 2.2], [70, 64.2, 'v', 1.2]] });
  P('shop_shelf', 72.0, 64.5, 0, { w: 2.4 }); P('shop_shelf', 72.0, 66.15, 0, { w: 3.2 }); P('shop_counter', 75.9, 63.7, Math.PI / 2, { w: 1.8 }); P('fridge', 70.45, 62.6); P('fridge', 71.2, 62.6); P('boxes', 78.4, 65.4); P('crate', 78.6, 62.8);
  for (const [x, y] of [[71, 55.5], [77, 55.5], [71, 60], [77, 60]]) L(x, y, 4.6, 10, [0.9, 0.97, 1.0], 1.2, { night: 1, kind: 'tube', bid: canopy });
  L(73.5, 64.2, 2.7, 6, [0.9, 0.97, 1.0], 0.9, { night: 1, kind: 'tube' });
  // taller
  building({ name: 'Taller', pal: 7, mat: SM.BLOCK, roof: 1, tint: 1, wallH: 4.0, h: 4.4, rooms: [[86, 54, 100, 68, GM.GARAGE, 1], [100, 54, 104, 60, GM.TILE, 2], [100, 60, 104, 68, GM.GARAGE, 0]],
    doors: [[89.5, 54, 'h', 3.6, SM.DOOR_METAL, 1, 'shutter', true], [96.2, 54, 'h', 3.6, SM.DOOR_METAL, 1, 'shutter'], [100, 57, 'v', 0.95], [100, 64.5, 'v', 0.95, SM.DOOR_WOOD, -1], [95, 68, 'h', 1.0, SM.DOOR_METAL]],
    windows: [[102, 54, 'h', 1.2], [104, 57, 'v', 1.2], [90, 68, 'h', 1.8, 2.0, 3.2], [104, 64, 'v', 1.4, 2.0, 3.0]] });
  P('lift', 90.6, 61.4, Math.PI / 2, { color: 2 }); P('car_sedan', 96.8, 62.4, -Math.PI / 2 + 0.04, { color: 1, hood: 1 }); P('workbench', 92.6, 67.4, 0, { w: 3.0 }); P('toolchest', 88.0, 67.5, 0); P('toolchest', 86.6, 64.0, Math.PI / 2);
  P('tires', 98.9, 55.2); P('tires', 98.9, 56.0); P('tires', 98.1, 55.2); P('barrel', 86.7, 55.0); P('barrel', 86.7, 55.7); P('engine_block', 94.2, 65.8, 0.4); P('pallet', 94.2, 65.8, 0.4);
  P('desk', 102.3, 55.6, 0); P('office_chair', 102.3, 56.4); P('cabinet', 103.5, 58.8, -Math.PI / 2); P('shelf', 100.6, 66.0, Math.PI / 2, { w: 2.4 }); P('tires', 103.2, 66.9); P('boxes', 102.8, 61.2);
  L(91, 61, 3.9, 9, [0.9, 0.96, 1.0], 1.0, { night: 1, kind: 'tube' });
  E('ac', 104.4, 56, 0.4);
  // aparcamiento
  W.ground(65, 69, 111, 83.5, GM.ASPHALT, 1);
  wallSeg(65, 83.35, 111, 83.65, 0.95, SM.BLOCK, 7); wallSeg(110.85, 69, 111.15, 83.65, 0.95, SM.BLOCK, 7);
  for (let x = 67; x < 109; x += 2.6) { M('bay', x, 73.0, 0.12, 5.0); M('bay', x, 80.6, 0.12, 5.0); }
  M('line', 88, 75.6, 42, 0.12); M('line', 88, 78.0, 42, 0.12);
  const carCols = [0, 1, 2, 3, 4, 5, 6];
  for (const [x, y, r, t] of [[68.3, 73.2, 1.55, 'car_sedan'], [73.5, 73.0, 1.6, 'car_suv'], [78.7, 73.3, 1.52, 'car_sedan'], [86.5, 73.1, 1.6, 'car_pickup'], [99.5, 73.0, 1.57, 'car_sedan'], [70.9, 80.7, -1.58, 'car_suv'], [81.3, 80.5, -1.5, 'car_sedan'], [94.3, 80.8, -1.6, 'car_van'], [104.7, 80.6, -1.57, 'car_sedan']]) P(t, x, y, r, { color: R.pick(carCols) });
  P('car_wreck', 89.2, 77.0, 0.3, { fire: 1 }); L(89.2, 77.0, 1.2, 8, [1.0, 0.55, 0.18], 1.6, { fire: 1 }); E('fire', 89.2, 77.0, 1);
  P('lamp', 76, 77.0); P('lamp', 100, 77.0); L(76, 77, 6.8, 15, [1.0, 0.72, 0.38], 1.3, { night: 1, kind: 'lamp' }); L(100, 77, 6.8, 15, [1.0, 0.72, 0.38], 1.3, { night: 1, kind: 'lamp' });

  // ================= BLOQUE SO: puesto de control y obra =================
  W.ground(4, 54, 30, 80, GM.DIRT, 0); W.ground(0, 51.5, 34, 54, GM.SAND, 0);
  const hx = (x0, y0, x1, y1) => { const horiz = x1 - x0 > y1 - y0; const n = Math.round((horiz ? x1 - x0 : y1 - y0) / 1.05); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; P('hesco', horiz ? x0 + (x1 - x0) * t : (x0 + x1) / 2, horiz ? (y0 + y1) / 2 : y0 + (y1 - y0) * t, 0); } };
  hx(4, 54, 14, 55.05); hx(18, 54, 30, 55.05); hx(4, 55, 5.05, 79); hx(4, 79, 30, 80.05); hx(28.95, 55, 30, 79);
  P('jersey', 12.6, 52.7, 0.0); P('jersey', 17.6, 53.1, 0.05); P('jersey', 9.0, 50.4, 0.12, {}); P('twall', 31.5, 53.5, Math.PI / 2); P('twall', 31.5, 55.0, Math.PI / 2);
  // nido de ametralladora en la acera: domina la avenida
  EMP(0, 'pkm', 22.0, 52.5, -1.25, [-1.15, 1.15]);
  building({ name: 'Cuartel', pal: 7, mat: SM.BLOCK, roof: 0, tint: 1, rooms: [[8, 66, 14, 76, GM.TILE, 0], [14, 66, 20, 71, GM.TILE, 2], [14, 71, 20, 76, GM.TILE, 0]],
    doors: [[11, 66, 'h', 1.0, SM.DOOR_METAL, 1], [14, 68.5, 'v', 0.95], [17, 71, 'h', 0.95], [20, 73.5, 'v', 1.0, SM.DOOR_METAL, -1]],
    windows: [[16.5, 66, 'h', 1.2], [8, 69, 'v', 1.0], [8, 73, 'v', 1.0], [20, 68.5, 'v', 1.0]] });
  P('bunk', 9.0, 68.0, Math.PI / 2); P('bunk', 9.0, 71.2, Math.PI / 2); P('bunk', 9.0, 74.4, Math.PI / 2); P('cabinet', 13.6, 74.8, -Math.PI / 2); P('cabinet', 13.6, 74.2, -Math.PI / 2);
  P('radio_desk', 19.5, 67.5, -Math.PI / 2, { w: 1.6 }); P('table', 16.6, 69.1, 0, { w: 1.6, d: 0.9, maps: 1 }); P('chair', 15.8, 70.0, Math.PI / 2); P('chair', 17.4, 68.2, -Math.PI / 2);
  P('ammo', 15.0, 75.4); P('ammo', 15.0, 74.9); P('ammo', 16.0, 75.4); P('barrel', 19.4, 75.4); P('bags', 18.6, 72.0); P('crate', 15.3, 72.2);
  L(17, 69, 2.6, 6, [1.0, 0.82, 0.55], 1.0, { night: 1, kind: 'bulb' });
  // tienda de campaña
  W.ground(22, 63, 28, 71, GM.DIRT, 1);
  const tent = W.addBuilding({ roof: 2, tint: 0, name: 'Tienda campaña' });
  for (const r of [[22, 63, 28, 63.12], [22, 70.88, 28, 71], [22, 63, 22.12, 71], [27.88, 63, 28, 66.2], [27.88, 67.8, 28, 71]]) W.solid(r[0], r[1], r[2], r[3], 2.2, SM.FABRIC);
  W.roof(tent, 22, 63, 28, 71, 2.7, 0); P('tentwalls', 25, 67, 0, { w: 6, d: 8 });
  P('cot', 23.1, 64.6, Math.PI / 2); P('cot', 23.1, 67.4, Math.PI / 2); P('cot', 26.9, 64.4, Math.PI / 2); P('table', 25.0, 69.6, 0, { w: 1.2, d: 0.7, maps: 1 }); P('lantern', 25.0, 69.6);
  L(25.0, 69.4, 1.0, 5, [1.0, 0.75, 0.45], 0.9, { night: 1, kind: 'lantern' });
  // patio del puesto
  P('technical', 20.8, 60.2, 0.08, { color: 6 }); P('generator', 6.6, 63.0, Math.PI / 2); P('barrel', 6.0, 57.6); P('barrel', 6.7, 57.9); P('barrel', 6.2, 58.4);
  P('sandbags', 11.5, 60.3, 0); P('sandbags', 12.75, 60.3, 0); P('ammo', 25.8, 75.5); P('ammo', 26.8, 75.5); P('crate', 27.2, 77.6); P('jersey', 16.0, 62.0, Math.PI / 2);
  P('barrel', 12.2, 62.4, 0, { fire: 1 }); L(12.2, 62.4, 1.3, 6, [1.0, 0.55, 0.2], 1.2, { fire: 1 }); E('fire', 12.2, 62.4, 0.6); E('generator', 6.6, 63.0, 0.9); E('radio', 19.3, 67.5, 0.7);
  L(16, 56.5, 4.5, 16, [0.95, 0.97, 1.0], 1.6, { night: 1, kind: 'flood', spot: [0, -1, 0.6] });
  // obra: estructura de hormigón a medio construir
  W.ground(33, 53, 51, 82, GM.DIRT, 0); W.ground(35, 58, 49, 77, GM.SLAB, 2);
  for (const r of [[33, 52.9, 40, 53.03], [44, 52.9, 51, 53.03], [32.94, 53, 33.06, 64], [32.94, 67, 33.06, 82], [50.94, 53, 51.06, 82], [33, 81.94, 51, 82.06]]) W.solid(r[0], r[1], r[2], r[3], 2.0, SM.FENCE);
  for (const x of [35, 39.7, 44.3, 49]) for (const y of [58, 62.75, 67.5, 72.25, 77]) W.solid(x - 0.2, y - 0.2, x + 0.2, y + 0.2, 3.4, SM.CONCRETE, 3);
  wallSeg(35, 57.875, 39.5, 58.125, 3.0, SM.BLOCK, 7); wallSeg(44.5, 57.875, 49, 58.125, 1.4, SM.BLOCK, 7); wallSeg(34.875, 62.8, 35.125, 67.4, 3.0, SM.BLOCK, 7);
  wallSeg(34.875, 72.3, 35.125, 77, 1.0, SM.BLOCK, 7); wallSeg(48.875, 58, 49.125, 66, 2.2, SM.BLOCK, 7); wallSeg(39.7, 67.375, 44.3, 67.625, 1.2, SM.BLOCK, 7); wallSeg(44.2, 72.125, 49, 72.375, 3.0, SM.BLOCK, 7);
  const slab = W.addBuilding({ roof: 0, tint: 3, name: 'Forjado' }); W.roof(slab, 34.8, 57.8, 44.5, 67.7, 3.4, 0);
  P('scaffold', 42.0, 77.9, 0); P('bags', 37.6, 70.2, 0.2); P('bags', 38.4, 70.9, 0.1); P('bags', 46.0, 61.0, 1.4); P('sandpile', 40.0, 79.6, 0.2); P('gravel', 46.4, 80.0, -0.3);
  P('wheelbarrow', 43.0, 74.5, 0.8); P('mixer', 37.8, 79.8, 0.1); P('planks', 46.8, 69.6, 0.05); P('rubble', 42.0, 64.0, 0.6, { scale: 0.7 }); P('pallet', 47.0, 75.0); P('bags', 47.0, 75.0);
  // descampado
  W.ground(0, 51.5, 4, 84, GM.SAND, 0); W.ground(0, 80, 33, 84, GM.SAND, 0);
  for (let k = 0; k < 18; k++) { const x = R.range(1, 33), y = R.range(80.6, 83.6); if (fbm(x * 0.4, y * 0.4, 2, 4) > 0.45) W.ground(x - 0.8, y - 0.6, x + 0.8, y + 0.6, GM.GRASS, 0); }

  // ================= MOBILIARIO URBANO =================
  for (const x of [6, 18, 32, 44]) P('palm', x, 37.7, R.range(0, 6));
  for (const x of [38, 49.5, 70, 82, 96]) P('palm', x, 50.4, R.range(0, 6));
  for (const [x, y] of [[54, 12], [63.5, 26], [53.5, 70], [63.6, 60], [49, 1.6], [22.5, 21.4], [26.2, 12.4], [3.2, 18.8]]) P(y < 3 || x < 30 && y > 20 ? 'shrub' : 'palm', x, y, R.range(0, 6));
  for (const [x, y] of [[23.0, 1.4], [0.9, 21], [27.6, 36], [1.5, 50.8], [51.2, 21.2], [33.8, 52], [52.5, 52.5], [64.2, 20], [110.4, 50.5], [86, 50.8], [64.5, 82.5], [44, 82.8]]) P('shrub', x, y, R.range(0, 6), { scale: R.range(0.7, 1.2) });
  const lampsN = [12, 26, 40, 68, 82, 96, 108], lampsS = [6, 33, 75, 89, 103];
  for (const x of lampsN) { P('lamp', x, 38.95, Math.PI / 2); L(x, 39.9, 6.8, 15, [1.0, 0.68, 0.33], 1.25, { night: 1, kind: 'lamp' }); }
  for (const x of lampsS) { P('lamp', x, 49.05, -Math.PI / 2); L(x, 48.1, 6.8, 15, [1.0, 0.68, 0.33], 1.25, { night: 1, kind: 'lamp' }); }
  for (const y of [8, 28, 62, 76]) { P('lamp', 54.5, y, 0); L(55.4, y, 6.8, 14, [1.0, 0.68, 0.33], 1.15, { night: 1, kind: 'lamp' }); }
  const poles = [3, 15, 27, 39, 51, 67, 79, 91, 103]; for (const x of poles) P('pole', x, 36.9, 0, { cable: 12 });
  P('car_sedan', 39.4, 41.6, 0.32, { color: 2, crashed: 1 }); P('car_wreck', 60.4, 43.6, 1.15, { fire: 1 }); L(60.4, 43.6, 1.2, 8, [1.0, 0.55, 0.18], 1.5, { fire: 1 }); E('fire', 60.4, 43.6, 1);
  P('car_suv', 8.5, 47.0, 0.0, { color: 4 }); P('car_sedan', 47.5, 41.0, Math.PI + 0.03, { color: 6 }); P('car_pickup', 72.0, 41.1, Math.PI - 0.02, { color: 1 });
  P('bus_wreck', 101.0, 44.4, 0.05); P('jersey', 85.0, 43.0, Math.PI / 2 + 0.1); P('jersey', 85.3, 46.0, Math.PI / 2 - 0.2); P('jersey', 28.0, 45.5, 0.4);
  P('car_sedan', 56.3, 19.5, Math.PI / 2, { color: 3 }); P('car_van', 60.9, 28.5, -Math.PI / 2, { color: 0 }); P('car_wreck', 56.4, 62.5, Math.PI / 2 + 0.1); P('car_sedan', 61.0, 73.0, Math.PI / 2 + 0.04, { color: 5 }); P('jersey', 58.6, 33.4, 0.04);
  for (const [x, y, r] of [[52.6, 35.6, 0.4], [64.2, 51.9, 1.2], [1.2, 37.4, 0.1], [111, 37.1, 2], [65.7, 36.9, 0.6], [28.6, 50.9, 2.4]]) P('trash', x, y, r);
  P('rubble', 46.0, 45.6, 0.4, { scale: 0.6 }); P('tires', 23.8, 37.2); P('dumpster', 51.2, 33.0, Math.PI / 2); P('bench', 70, 37.1, 0); P('bench', 92, 50.9, Math.PI);
  P('motorbike', 51.6, 49.8, 2.2); P('crate', 110.0, 37.3, 0.2); P('barrel', 110.6, 51.0); P('twall', 105.0, 37.2, 0); P('twall', 106.55, 37.2, 0);


  // ================= AMPLIACIÓN ESTE Y SUR (x 112–176, y 84–128) =================
  // --- prolongación de la avenida hacia el este
  W.ground(112, 36.5, 176, 51.5, GM.PAVER, 0); W.ground(112, 39.5, 176, 48.5, GM.ASPHALT, 0);
  W.ground(112, 39.3, 176, 39.5, GM.CURB, 1); W.ground(112, 48.5, 176, 48.7, GM.CURB, 1); W.prop(112, 39.3, 176, 39.5, 0.15, SM.STONE); W.prop(112, 48.5, 176, 48.7, 0.15, SM.STONE);
  for (let x = 113; x < 175; x += 6) M('dash', x + 1.5, 44, 3, 0.15);
  M('line', 144, 40.0, 64, 0.12); M('line', 144, 48.0, 64, 0.12);
  for (let k = 0; k < 16; k++) M('oil', R.range(113, 175), R.range(40.5, 47.5), R.range(0.5, 1.6), R.range(0.4, 1.0), R.range(0, 3));
  for (const x of [118, 142, 166]) { P('lamp', x, 38.95, Math.PI / 2); L(x, 39.9, 6.8, 15, [1.0, 0.68, 0.33], 1.25, { night: 1, kind: 'lamp' }); P('lamp', x + 12, 49.05, -Math.PI / 2); L(x + 12, 48.1, 6.8, 15, [1.0, 0.68, 0.33], 1.25, { night: 1, kind: 'lamp' }); }
  for (const x of [115, 127, 139, 151, 163, 175]) P('pole', x, 36.9, 0, { cable: 12 });
  for (const x of [121, 147, 159]) P('palm', x, 50.4, R.range(0, 6));
  P('car_sedan', 141.5, 46.4, 0.05, { color: 1 }); P('car_wreck', 157.0, 41.6, -0.4); P('car_suv', 168.0, 41.5, Math.PI + 0.06, { color: 3 }); P('trash', 160, 37.2, 1); P('tires', 152.4, 50.8);
  // --- Puesto Este: control de la milicia que corta la avenida, con PKM en trípode
  for (const [x0, x1] of [[114, 118.5], [123, 126]]) { for (let x = x0; x < x1; x += 1.05) P('hesco', x + 0.52, 37.4, 0); }
  P('jersey', 117.5, 42.0, 0.1); P('jersey', 122.0, 46.2, -0.08); P('jersey', 119.8, 44.0, Math.PI / 2); P('twall', 126.6, 49.6, 0); P('twall', 128.2, 49.6, 0);
  EMP(1, 'pkm', 121.0, 38.2, 0.15, [-0.35, 1.15], 1.45);
  W.ground(114, 49, 128, 51.5, GM.SAND, 0); P('sandbags', 116.0, 50.8, 0); P('sandbags', 117.3, 50.8, 0); P('sandbags', 123.6, 50.9, 0); P('crate', 124.6, 49.6); P('barrel', 115.0, 49.6, 0, { fire: 1 }); L(115.0, 49.6, 1.3, 6, [1.0, 0.55, 0.2], 1.2, { fire: 1 }); E('fire', 115.0, 49.6, 0.5);
  P('sign', 127.8, 38.0, 0); L(121, 41, 4.5, 14, [0.95, 0.97, 1.0], 1.4, { night: 1, kind: 'flood', spot: [1, 0.3, 0.55] });
  out.labels.push(['PUESTO ESTE', 112, 35.6]);

  // --- Complejo amurallado (NE): villa, cuerpo de guardia, DShK en el patio de entrada
  W.ground(116, 3, 172, 34, GM.DIRT, 1);
  const cw = 0.35, ch = 2.8;
  wallSeg(116, 3, 172, 3 + cw, ch, SM.CONCRETE, 1); wallSeg(116, 34 - cw, 137.6, 34, ch, SM.CONCRETE, 1); wallSeg(142.4, 34 - cw, 172, 34, ch, SM.CONCRETE, 1);
  wallSeg(116, 3, 116 + cw, 18, ch, SM.CONCRETE, 1); wallSeg(116, 19.2, 116 + cw, 34, ch, SM.CONCRETE, 1); wallSeg(172 - cw, 3, 172, 34, ch, SM.CONCRETE, 1);
  door(140, 33.82, 'h', 4.8, SM.DOOR_METAL, 1, 'gate', true, 0.36); door(116.18, 18.6, 'v', 1.2, SM.DOOR_METAL, -1, 'door', false, 0.36);
  W.ground(126, 8, 152, 26, GM.TILE, 1);
  building({ name: 'Villa', pal: 3, roof: 0, tint: 1, h: 3.4, wallH: 3.2, rooms: [
    [127, 8, 135, 15, GM.TERRAZZO, 0], [135, 8, 144, 15, GM.TERRAZZO, 1], [144, 8, 151, 15, GM.TILE, 0], [127, 15, 133, 21, GM.TILE, 2], [133, 15, 139, 21, GM.TERRAZZO, 0], [144, 15, 151, 21, GM.TILE, 3], [139, 15, 144, 21, GM.TERRAZZO, 2]],
    doors: [[131, 15, 'h', 1.0], [139, 15, 'h', 1.6, SM.DOOR_WOOD, 1], [147.5, 15, 'h', 1.0, SM.DOOR_WOOD, -1], [135, 11.5, 'v', 1.0], [144, 11.5, 'v', 1.0, SM.DOOR_WOOD, -1], [133, 18, 'v', 1.0], [144, 18, 'v', 1.0], [141.5, 21, 'h', 1.4, SM.DOOR_WOOD, 1], [127, 18, 'v', 1.0, SM.DOOR_METAL, -1]],
    windows: [[131, 8, 'h', 1.4], [139.5, 8, 'h', 1.6], [147.5, 8, 'h', 1.4], [127, 11.5, 'v', 1.2], [151, 11.5, 'v', 1.2], [151, 18, 'v', 1.2], [130, 21, 'h', 1.2], [136, 21, 'h', 1.2], [147.5, 21, 'h', 1.2]] });
  P('cushions', 139.5, 8.5, 0, { w: 7.2 }); P('cushions', 135.5, 11.5, Math.PI / 2, { w: 5 }); P('rug', 139.5, 11.6, 0, { w: 6, d: 4 }); P('low_table', 139.5, 11.6); P('tv', 143.4, 11.6, -Math.PI / 2);
  P('table', 131, 11.2, 0, { w: 2.4, d: 1.1, maps: 1 }); P('chair', 129.8, 12.2, Math.PI / 2); P('chair', 132.2, 10.2, -Math.PI / 2); P('radio_desk', 127.6, 9.6, Math.PI / 2, { w: 1.4 }); P('ammo', 134.4, 8.6); P('ammo', 133.4, 8.6); P('cabinet', 128.0, 14.2, Math.PI / 2);
  P('bed', 147.5, 9.4, 0); P('wardrobe', 150.4, 13.5, -Math.PI / 2); P('rug', 147.5, 12.4, 0, { w: 2.6, d: 1.6 });
  P('counter', 130.0, 20.5, Math.PI, { w: 5.0, kitchen: 1 }); P('fridge', 127.5, 15.6); P('table', 130.2, 17.6, 0, { w: 1.4, d: 0.8 }); P('gascyl', 132.6, 15.5);
  P('mattress', 134.2, 16.4); P('mattress', 134.2, 19.6); P('mattress', 137.4, 16.4, Math.PI / 2); P('bags', 137.5, 20.2); P('bed', 149.6, 17.6, Math.PI / 2); P('crate', 145.2, 20.1); P('crate', 145.2, 19.1);
  P('ac_unit', 151.35, 16.0, Math.PI / 2); E('ac', 151.4, 16, 0.5); L(139.5, 11.6, 3, 8, [1.0, 0.82, 0.55], 1.0, { night: 1, kind: 'bulb' }); L(131, 11.2, 3, 7, [0.9, 0.97, 1.0], 0.9, { night: 1, kind: 'tube' });
  // patio y jardín
  for (const [x, y] of [[124, 6.5], [154.5, 6.5], [124, 29.5], [161, 13], [167, 24]]) P('palm', x, y, R.range(0, 6));
  P('olive', 157.5, 22.5, 0); P('water_tank', 153.8, 9.0); P('water_tank', 155.0, 9.0); P('generator', 162.5, 6.0, 0); E('generator', 162.5, 6.0, 0.8); P('barrel', 164.4, 5.6); P('barrel', 165.0, 6.2);
  P('car_suv', 160.0, 29.2, 0.02, { color: 0 }); P('technical', 166.5, 17.5, Math.PI / 2 + 0.05, { color: 6 }); P('car_pickup', 121.0, 22.0, -Math.PI / 2, { color: 4 });
  building({ name: 'Guardia', pal: 7, mat: SM.BLOCK, roof: 0, tint: 1, h: 2.9, wallH: 2.6, rooms: [[145, 27, 150, 32, GM.TILE, 2]], doors: [[147.5, 27, 'h', 0.9]], windows: [[145, 29.5, 'v', 1.1], [150, 29.5, 'v', 1.1], [147.5, 32, 'h', 1.2]] });
  P('bunk', 148.8, 29.4, Math.PI / 2); P('desk', 146.0, 30.8, Math.PI / 2, { w: 1.0, d: 0.5 }); L(147.5, 29.5, 2.4, 5, [1.0, 0.82, 0.55], 0.9, { night: 1, kind: 'bulb' });
  EMP(2, 'dshk', 140.0, 30.4, Math.PI / 2, [-0.75, 0.75], 1.6);
  for (const [x, y] of [[125, 31], [168, 6], [168, 31]]) L(x, y, 6.5, 14, [1.0, 0.75, 0.42], 1.3, { night: 1, kind: 'lamp' });
  out.labels.push(['COMPLEJO', 127, 6]);

  // --- Palmeral y granja (SE)
  W.ground(113, 53, 176, 85, GM.DIRT, 2);
  for (let y = 56; y < 84; y += 6) W.ground(113, y - 0.35, 176, y + 0.35, GM.GRASS, 0);   // acequias con hierba
  for (const [x0, y0, x1, y1] of [[113, 52.8, 140, 53.15], [146, 52.8, 176, 53.15], [113, 52.8, 113.35, 84], [138.5, 60, 138.85, 70], [113, 71.8, 128, 72.15], [134, 71.8, 146, 72.15]]) wallSeg(x0, y0, x1, y1, 1.15, SM.ADOBE, 0);
  let pk = 0; for (let y = 58.5; y < 84; y += 6) for (let x = 117; x < 148; x += 6) { if ((x > 136 && x < 141) || R.next() < 0.18) continue; P('palm', x + R.range(-0.8, 0.8), y + R.range(-0.8, 0.8), R.range(0, 6)); pk++; }
  for (let k = 0; k < 10; k++) P('shrub', R.range(115, 150), R.range(55, 83), R.range(0, 6), { scale: R.range(0.6, 1.1) });
  building({ name: 'Granja', pal: 1, mat: SM.ADOBE, roof: 0, tint: 2, h: 3.0, wallH: 2.8, rooms: [[154, 60, 162, 66, GM.DIRT, 1], [162, 60, 168, 66, GM.TILE, 0], [154, 66, 160, 71, GM.DIRT, 1]],
    doors: [[158, 60, 'h', 1.1, SM.DOOR_WOOD, 1], [162, 63, 'v', 0.95], [157, 66, 'h', 0.95, SM.DOOR_WOOD, -1], [165, 66, 'h', 1.0, SM.DOOR_WOOD, 1]],
    windows: [[154, 63, 'v', 0.9], [168, 63, 'v', 0.9], [165, 60, 'h', 1.0], [160, 68.5, 'v', 0.9]] });
  P('mattress', 166.4, 61.2); P('mattress', 166.4, 64.6); P('rug', 165, 62.9, 0, { w: 2.2, d: 2 }); P('crate', 155.0, 61.0); P('bags', 156.4, 64.8); P('bags', 155.2, 70.0); P('haybale', 158.6, 70.0); P('gascyl', 159.5, 66.6);
  W.ground(150, 71, 172, 80, GM.DIRT, 0); for (const [x, y, r] of [[163, 74, 0], [164.4, 74.2, 0.1], [163.6, 75.2, 1.5], [152.4, 73.5, 0.3], [153.8, 73.4, 0.2]]) P('haybale', x, y, r);
  P('car_pickup', 168.0, 75.5, 2.8, { color: 5 }); P('water_tank', 152.0, 64.0); P('pallet', 160.5, 77.6); P('bags', 160.5, 77.6);
  building({ name: 'Bombeo', pal: 7, mat: SM.BLOCK, roof: 1, tint: 1, h: 2.6, wallH: 2.4, rooms: [[140, 76, 144, 80, GM.SLAB, 0]], doors: [[142, 76, 'h', 0.9, SM.DOOR_METAL]], windows: [[144, 78, 'v', 0.8]] });
  P('engine_block', 142.0, 78.6, 0); E('hum', 142, 78, 0.35); L(158, 63, 2.6, 6, [1.0, 0.75, 0.45], 0.9, { night: 1, kind: 'lantern' });
  out.labels.push(['PALMERAL', 120, 57]); out.labels.push(['GRANJA', 154, 58.5]);

  // --- Wadi: cauce seco que cruza el sector de oeste a este, con un paso elevado para la calle
  W.ground(0, 85, 176, 99, GM.SAND, 0);
  for (let k = 0; k < 60; k++) { const x = R.range(1, 175), y = R.range(87, 97); W.ground(x - R.range(0.8, 2.5), y - R.range(0.4, 1.2), x + R.range(0.8, 2.5), y + R.range(0.4, 1.2), GM.GRAVEL, R.int(0, 2)); }
  for (const yb of [85.2, 98.6]) for (let x = 0; x < 176; x += 9) { if (R.next() < 0.3 || (x > 46 && x < 66)) continue; wallSeg(x, yb, x + R.range(4.5, 8), yb + 0.35, R.range(0.6, 1.1), SM.STONE, 0); }
  W.ground(52, 84, 65, 128, GM.PAVER, 1); W.ground(55, 84, 62, 128, GM.ASPHALT, 2);
  for (let y = 86; y < 126; y += 6) M('dash', 58.5, y + 1.5, 0.15, 3);
  wallSeg(54.6, 85, 54.95, 99, 1.05, SM.CONCRETE, 3); wallSeg(62.05, 85, 62.4, 99, 1.05, SM.CONCRETE, 3);
  for (let k = 0; k < 22; k++) P('rocks', R.range(2, 174), R.range(87, 97), R.range(0, 6), { scale: R.range(0.6, 1.4) });
  for (let k = 0; k < 14; k++) P('shrub', R.range(2, 174), R.range(86, 98), R.range(0, 6), { scale: R.range(0.5, 0.9) });
  P('car_wreck', 30.0, 91.5, 0.9); P('car_wreck', 118.0, 93.4, -0.3); P('tires', 82.0, 90.0); P('trash', 98.0, 95.0, 0.4); P('trash', 12.0, 88.4, 2.0);
  out.labels.push(['WADI', 80, 92]);

  // --- Bloques de viviendas (SO)
  W.ground(0, 99, 52, 128, GM.DIRT, 0);
  building({ name: 'Bloque C', pal: 2, mat: SM.BLOCK, roof: 0, tint: 3, h: 3.3, wallH: 3.1, rooms: [
    [6, 104, 11.5, 112.5, GM.TILE, 0], [11.5, 104, 17, 112.5, GM.TILE, 2], [17, 104, 22.5, 112.5, GM.TILE, 0], [22.5, 104, 28, 112.5, GM.TILE, 2],
    [6, 112.5, 28, 114.5, GM.TERRAZZO, 2],
    [6, 114.5, 11.5, 123, GM.TILE, 2], [11.5, 114.5, 17, 123, GM.TILE, 0], [17, 114.5, 22.5, 123, GM.TILE, 2], [22.5, 114.5, 28, 123, GM.TILE, 0]],
    doors: [[6, 113.5, 'v', 1.2, SM.DOOR_METAL, 1], [28, 113.5, 'v', 1.2, SM.DOOR_METAL, -1], [8.8, 112.5, 'h', 0.95], [14.2, 112.5, 'h', 0.95, SM.DOOR_WOOD, -1], [19.8, 112.5, 'h', 0.95], [25.2, 112.5, 'h', 0.95, SM.DOOR_WOOD, -1],
      [8.8, 114.5, 'h', 0.95, SM.DOOR_WOOD, -1], [14.2, 114.5, 'h', 0.95], [19.8, 114.5, 'h', 0.95, SM.DOOR_WOOD, -1], [25.2, 114.5, 'h', 0.95]],
    windows: [[8.8, 104, 'h', 1.2], [14.2, 104, 'h', 1.2], [19.8, 104, 'h', 1.2], [25.2, 104, 'h', 1.2], [8.8, 123, 'h', 1.2], [14.2, 123, 'h', 1.2], [19.8, 123, 'h', 1.2], [25.2, 123, 'h', 1.2], [6, 108, 'v', 1.0], [6, 119, 'v', 1.0], [28, 108, 'v', 1.0], [28, 119, 'v', 1.0]] });
  for (const [x, y] of [[8.8, 106], [19.8, 106], [14.2, 121], [25.2, 121]]) { P('mattress', x - 1.3, y, Math.PI / 2); P('rug', x + 0.5, y + 1, 0, { w: 2.0, d: 1.6 }); }
  P('table', 14.2, 108.4, 0, { w: 1.4, d: 0.8 }); P('chair', 13.4, 109.2, Math.PI / 2); P('sofa', 25.2, 105.0, 0); P('tv', 25.2, 111.9, Math.PI); P('counter', 8.8, 122.5, Math.PI, { w: 3.6, kitchen: 1 }); P('fridge', 6.6, 115.2);
  P('crate', 20.2, 116.0); P('ammo', 21.4, 115.2); P('bags', 18.0, 121.8); P('wardrobe', 16.4, 105.0, Math.PI / 2); P('bed', 25.0, 117.0, 0); P('shelf', 11.9, 118.0, Math.PI / 2);
  L(17, 113.5, 2.9, 9, [0.9, 0.97, 1.0], 0.8, { night: 1, kind: 'tube' });
  building({ name: 'Bloque D', pal: 0, roof: 0, tint: 0, h: 3.3, wallH: 3.1, rooms: [
    [33, 104, 41, 110, GM.TILE, 1], [41, 104, 49, 110, GM.TILE, 0], [33, 110, 37, 118, GM.TERRAZZO, 0], [45, 110, 49, 118, GM.TILE, 2], [37, 114, 45, 118, GM.TILE, 3]],
    doors: [[37, 110, 'h', 1.0], [45, 110, 'h', 1.0, SM.DOOR_WOOD, -1], [41, 107, 'v', 0.95], [37, 116, 'v', 0.95, SM.DOOR_WOOD, -1], [45, 116, 'v', 0.95], [41, 114, 'h', 1.2], [33, 114, 'v', 1.1, SM.DOOR_METAL, 1], [49, 107, 'v', 1.1, SM.DOOR_METAL, -1]],
    windows: [[37, 104, 'h', 1.4], [45, 104, 'h', 1.4], [33, 107, 'v', 1.2], [49, 113, 'v', 1.2], [35, 118, 'h', 1.2], [47, 118, 'h', 1.2], [41, 118, 'h', 1.4]],
    openings: [[41, 110, 'h', 2.4, 2.4]] });
  W.ground(37, 110, 45, 114, GM.TILE, 3); P('olive', 41, 112, 0, { scale: 0.7 }); P('chair_p', 39.0, 111.4, 0.3); P('table_p', 39.8, 112.4);
  P('table', 37, 106.8, 0, { w: 1.8, d: 0.9, maps: 1 }); P('radio_desk', 33.6, 105.0, Math.PI / 2); P('ammo', 40.2, 104.6); P('mattress', 46.0, 105.4); P('mattress', 46.0, 108.2); P('cot', 35.0, 115.5, Math.PI / 2); P('cushions', 41, 117.4, 0, { w: 6 });
  for (const [x, y] of [[3, 101], [30.5, 101.5], [50.5, 120], [3, 126]]) P('palm', x, y, R.range(0, 6));
  P('car_sedan', 30.5, 124.0, Math.PI / 2, { color: 2 }); P('dumpster', 50.2, 102.0, Math.PI / 2); P('trash', 29.0, 103.2, 0.4);
  out.labels.push(['BLOQUES C · D', 10, 102]);

  // --- Desguace (S)
  W.ground(66, 101, 106, 127, GM.DIRT, 1);
  for (const r of [[66, 101, 106, 101.12], [66, 126.88, 106, 127], [66, 101, 66.12, 110], [66, 114.2, 66.12, 127], [105.88, 101, 106, 127]]) W.solid(r[0], r[1], r[2], r[3], 2.0, SM.FENCE);
  for (let k = 0; k < 14; k++) { const x = 70 + (k % 7) * 4.6 + R.range(-0.5, 0.5), y = k < 7 ? 105.0 : 122.6; P('car_wreck', x, y, Math.PI / 2 + R.range(-0.25, 0.25)); }
  for (const [x, y, r, c] of [[92, 112, 0.05, 2], [98.5, 116, Math.PI / 2, 0], [80, 114.6, 0.3, 3]]) P('container', x, y, r, { col: c });
  P('bus_wreck', 84.0, 110.0, -0.2); for (const [x, y] of [[73, 112], [73.8, 112], [73.4, 112.8], [101, 109], [101.8, 109.4]]) P('tires', x, y); P('engine_block', 76.5, 116.8, 0.6); P('engine_block', 77.8, 117.4, -0.2);
  building({ name: 'Caseta', pal: 7, mat: SM.SHEET, roof: 1, tint: 1, h: 2.8, wallH: 2.6, rooms: [[98, 120, 104, 125, GM.SLAB, 0]], doors: [[98, 122.5, 'v', 0.95, SM.DOOR_METAL, 1]], windows: [[101, 120, 'h', 1.2]] });
  P('desk', 102.4, 123.8, 0); P('toolchest', 99.0, 124.4, 0); P('generator', 95.5, 124.6, 0); E('generator', 95.5, 124.6, 0.7);
  out.labels.push(['DESGUACE', 70, 102.6]);
  // PKM al final del paso elevado: cubre la calle hacia el norte
  W.ground(62.5, 99.4, 66, 103, GM.SAND, 0); EMP(3, 'pkm', 64.2, 101.0, -Math.PI / 2 - 0.35, [-0.6, 0.55], 1.4);

  // --- Depósito de combustible (SE)
  W.ground(110, 101, 174, 127, GM.SLAB, 0);
  wallSeg(110, 101, 137.6, 101.35, 2.8, SM.BLOCK, 7); wallSeg(142.4, 101, 174, 101.35, 2.8, SM.BLOCK, 7); wallSeg(110, 126.65, 174, 127, 2.8, SM.BLOCK, 7);
  wallSeg(110, 101, 110.35, 111.6, 2.8, SM.BLOCK, 7); wallSeg(110, 114.4, 110.35, 127, 2.8, SM.BLOCK, 7); wallSeg(173.65, 101, 174, 127, 2.8, SM.BLOCK, 7);
  door(140, 101.18, 'h', 4.8, SM.DOOR_METAL, -1, 'gate', true, 0.36); door(110.18, 113, 'v', 2.8, SM.DOOR_METAL, 1, 'gate', false, 0.36);
  for (const [x, y] of [[118, 108], [126.5, 108], [118, 118.5]]) { P('fuel_tank', x, y, 0); W.ground(x - 4, y - 4, x + 4, y + 4, GM.GRAVEL, 1); }
  for (const [x0, y0, x1, y1] of [[113.6, 103.6, 130.8, 103.9], [113.6, 103.6, 113.9, 123], [113.6, 122.8, 122.6, 123.1], [130.6, 103.6, 130.9, 113]]) wallSeg(x0, y0, x1, y1, 0.9, SM.CONCRETE, 3); // cubeto de contención
  building({ name: 'Almacén', mat: SM.SHEET, pal: 0, roof: 1, tint: 2, wallH: 5.0, h: 5.4, parapet: 0.2, rooms: [[150, 106, 170, 121, GM.GARAGE, 0]],
    doors: [[150, 117, 'v', 1.0, SM.DOOR_METAL, 1]], openings: [[160, 121, 'h', 4.6, 4.2]], windows: [[156, 106, 'h', 2.0, 2.8, 4.0], [164, 106, 'h', 2.0, 2.8, 4.0]] });
  for (const y of [109, 113]) for (const x of [153.6, 156.5, 159.4]) P('rack', x, y, 0, { goods: R.int(0, 3) });
  P('forklift', 165.5, 115.5, 0.3); P('pallet', 166, 109); P('barrel', 165.6, 108.6); P('barrel', 166.4, 109.2); P('barrel', 165.8, 109.6); P('ammo', 168.4, 118.8); P('ammo', 168.4, 118.2); P('crate', 167.0, 119.6);
  building({ name: 'Oficina', pal: 3, roof: 0, tint: 1, h: 3.0, wallH: 2.8, rooms: [[134, 115, 142, 121, GM.TILE, 2]], doors: [[138, 115, 'h', 1.0, SM.DOOR_METAL, 1]], windows: [[134, 118, 'v', 1.2], [142, 118, 'v', 1.2], [138, 121, 'h', 1.4]] });
  P('desk', 139.6, 119.8, 0); P('office_chair', 139.6, 119.0); P('cabinet', 134.6, 116.0, Math.PI / 2); P('table', 136.2, 118.0, 0, { w: 1.2, d: 0.7 });
  P('car_van', 146.0, 124.4, 0.05, { color: 0 }); P('technical', 128.5, 124.0, Math.PI - 0.08, { color: 6 }); P('generator', 171.4, 103.6, Math.PI / 2); E('generator', 171.4, 103.6, 0.8);
  P('barrel', 144.0, 106.0); P('barrel', 144.7, 106.3); P('barrel', 144.2, 106.9); P('jersey', 140, 104.6, 0.05);
  EMP(4, 'pkm', 140.0, 103.6, -Math.PI / 2, [-0.85, 0.85], 1.4);
  for (const [x, y] of [[112.5, 104], [172, 104], [112.5, 125], [148, 124]]) L(x, y, 6.5, 14, [1.0, 0.75, 0.42], 1.3, { night: 1, kind: 'lamp' });
  for (const [x, y] of [[155, 113.5], [165, 113.5]]) L(x, y, 4.6, 10, [0.82, 0.92, 1.0], 1.1, { night: 1, kind: 'tube' });
  out.labels.push(['DEPÓSITO', 150, 103.6]);
  out.labels.push(['AVENIDA', 20, 45], ['MERCADO', 14, 18.9], ['ZONA INDUSTRIAL', 80, 30], ['GASOLINERA', 68, 53], ['TALLER', 90, 53], ['APARCAMIENTO', 80, 69.6], ['PUESTO DE CONTROL', 8, 57], ['OBRA', 39, 56]);


  // --- Barricada en la avenida: autobús y contenedores en chicane; corta la línea de visión desde el puesto
  P('bus_wreck', 151.0, 47.4, Math.PI / 2 - 0.12); P('container', 156.4, 40.4, Math.PI / 2 + 0.05, { col: 1 }); P('jersey', 153.6, 37.4, 0.2); P('jersey', 158.6, 44.6, Math.PI / 2 + 0.1); P('tires', 154.0, 44.2); P('tires', 154.8, 44.8); P('rubble', 149.0, 41.0, 0.4);
  M('stain', 151, 47.4, 5, 10, 0.1);
  // --- Zona de despliegue (extremo este): base de patrulla con vehículos y sacos terreros
  W.ground(176, 30, 200, 60, GM.DIRT, 1); W.ground(176, 36.5, 200, 51.5, GM.PAVER, 0); W.ground(176, 39.5, 200, 48.5, GM.ASPHALT, 0);
  W.ground(176, 39.3, 200, 39.5, GM.CURB, 1); W.ground(176, 48.5, 200, 48.7, GM.CURB, 1); W.prop(176, 39.3, 200, 39.5, 0.15, SM.STONE); W.prop(176, 48.5, 200, 48.7, 0.15, SM.STONE);
  for (let x = 177; x < 199; x += 6) M('dash', x + 1.5, 44, 3, 0.15);
  for (let y = 30.5; y < 37; y += 1.05) P('hesco', 181.5, y + 0.52, Math.PI / 2); for (let y = 51; y < 58; y += 1.05) P('hesco', 181.5, y + 0.52, Math.PI / 2);
  for (let x = 182; x < 199; x += 1.05) { P('hesco', x + 0.52, 30.3, 0); P('hesco', x + 0.52, 58.4, 0); }
  for (let y = 45.6; y < 51.4; y += 1.05) P('hesco', 186.0, y + 0.52, Math.PI / 2); // chicane en la entrada de la base
  P('car_suv', 189.0, 41.4, Math.PI, { color: 7 }); P('car_suv', 192.6, 47.8, Math.PI + 0.05, { color: 7 }); P('car_pickup', 195.0, 54.0, -Math.PI / 2, { color: 7 });
  P('sandbags', 183.0, 42.0, Math.PI / 2); P('sandbags', 183.0, 43.2, Math.PI / 2); P('sandbags', 183.0, 46.4, Math.PI / 2); P('crate', 196.5, 35.0); P('ammo', 197.4, 35.6); P('ammo', 196.2, 36.2); P('generator', 197.5, 56.0, 0);
  for (const [x, y] of [[186, 33], [196, 33], [186, 56]]) P('palm', x, y, R.range(0, 6));
  out.labels.push(['DESPLIEGUE', 184, 29]);

  // ================= HOSTILES =================
  const S = (sq, x, y, dir, wpn, st, route, o = {}) => out.spawns.push(Object.assign({ sq, x, y, dir, wpn, st, route }, o));
  S('A', 22.0, 53.2, -1.25, 'akm', 'idle', null, { mount: 0, crouch: 1 });
  S('A', 16.0, 56.2, -Math.PI / 2, 'akm', 'idle', null);
  S('A', 17.0, 68.6, Math.PI / 2, 'akm', 'idle', null);
  S('A', 25.0, 66.8, 0, 'ak74', 'idle', null);
  S('A', 7.0, 57.5, 0, 'akm', 'patrol', [[7, 57.5], [26.5, 61.5], [24.5, 77.2], [7.5, 77.0]]);
  S('B', 42.0, 64.5, 0, 'ak74', 'patrol', [[42, 64.5], [46.5, 70.5], [38.2, 74.8], [37.5, 60.6]]);
  S('B', 37.6, 60.6, -Math.PI / 2, 'akm', 'idle', null);
  S('C', 32.2, 31.8, Math.PI / 2, 'akm', 'idle', null);
  S('C', 39.4, 26.2, Math.PI / 2, 'ak74', 'idle', null);
  S('C', 46.6, 32.6, Math.PI / 2, 'akm', 'patrol', [[46.6, 32.6], [45.0, 26.5], [47.6, 25.0]]);
  S('D', 8.6, 32.6, Math.PI / 2, 'akm', 'idle', null);
  S('D', 19.6, 29.6, Math.PI / 2, 'ak74', 'idle', null, { crouch: 1 });
  S('E', 6.0, 18.5, 0, 'akm', 'patrol', [[6, 18.5], [46, 18.5]]);
  S('E', 7.2, 18.9, 0, 'akm', 'patrol', [[7.2, 18.9], [47.2, 18.9]], { follow: 1 });
  S('F', 15.0, 10.6, Math.PI / 2, 'akm', 'idle', null);
  S('F', 11.6, 4.6, Math.PI / 2, 'ak74', 'idle', null);
  S('G', 36.0, 9.0, 0, 'akm', 'patrol', [[30.2, 9], [42.2, 9]]);
  S('G', 31.6, 6.6, 0, 'akm', 'idle', null);
  S('H', 92.8, 32.4, Math.PI / 2, 'akm', 'idle', null);
  S('H', 78.0, 15.2, 0, 'ak74', 'patrol', [[72, 15.2], [83, 15.2], [83, 11.2], [72, 11.2]]);
  S('H', 91.2, 8.6, Math.PI, 'akm', 'idle', null);
  S('H', 100.2, 12.0, Math.PI / 2, 'akm', 'patrol', [[100.2, 11.6], [105.1, 22], [100.1, 30.2]]);
  S('I', 73.0, 64.6, -Math.PI / 2, 'ak74', 'idle', null);
  S('I', 93.2, 59.2, -Math.PI / 2, 'akm', 'idle', null);
  // Puesto Este
  S('J', 120.4, 38.9, 0.15, 'akm', 'idle', null, { mount: 1, crouch: 1 });
  S('J', 117.0, 50.2, 0, 'akm', 'idle', null);
  S('J', 125.0, 41.0, 0, 'ak74', 'patrol', [[125, 41], [125, 47.5], [116, 47.5], [116, 41]]);
  S('J', 124.2, 50.2, -0.1, 'svd', 'idle', null, { crouch: 1 });
  S('J', 118.6, 50.6, 0.3, 'akm', 'idle', null);
  // Complejo
  S('K', 139.6, 31.0, Math.PI / 2, 'akm', 'idle', null, { mount: 2 });
  S('K', 147.5, 29.6, Math.PI / 2, 'akm', 'idle', null, { role: 'leader' });
  S('K', 131.0, 12.6, 0, 'ak74', 'idle', null);
  S('K', 140.0, 18.0, Math.PI / 2, 'akm', 'patrol', [[140, 18], [148, 18], [148, 23.5], [129, 23.5]]);
  S('K', 155.0, 12.0, Math.PI, 'akm', 'patrol', [[155, 12], [155, 26], [124, 27], [124, 8]]);
  S('K', 147.6, 11.0, Math.PI / 2, 'pkm', 'idle', null, { crouch: 1 });
  // Palmeral y granja
  S('L', 130.0, 66.0, 0, 'akm', 'patrol', [[130, 66], [148, 66], [148, 80], [118, 80], [118, 60]]);
  S('L', 131.0, 66.6, 0, 'akm', 'patrol', [[131, 66.6], [149, 66.6], [149, 80.6], [119, 80.6], [119, 60.6]]);
  S('L', 142.4, 79.0, Math.PI, 'ak74', 'idle', null);
  S('L', 127.0, 62.0, 0, 'akm', 'idle', null);
  S('L', 128.4, 61.4, Math.PI, 'akm', 'idle', null);
  // Wadi y paso elevado
  S('N', 63.8, 101.8, -Math.PI / 2, 'akm', 'idle', null, { mount: 3 });
  S('N', 52.0, 100.5, -Math.PI / 2, 'akm', 'idle', null);
  S('N', 100.0, 92.0, Math.PI, 'ak74', 'patrol', [[100, 92], [70, 93], [70, 89], [120, 89]]);
  // Bloques C y D
  S('O', 14.2, 108.0, -Math.PI / 2, 'akm', 'idle', null);
  S('O', 25.0, 119.0, Math.PI, 'ak74', 'idle', null);
  S('O', 17.0, 113.5, 0, 'akm', 'patrol', [[8, 113.5], [26, 113.5]]);
  S('O', 37.5, 106.5, 0, 'svd', 'idle', null);
  S('O', 46.5, 114.0, Math.PI / 2, 'pkm', 'idle', null, { crouch: 1 });
  // Desguace
  S('P', 88.0, 116.0, -Math.PI / 2, 'akm', 'patrol', [[88, 116], [96, 108], [72, 108], [72, 119]]);
  S('P', 101.0, 122.6, Math.PI, 'akm', 'idle', null);
  // Depósito
  S('Q', 140.0, 104.6, -Math.PI / 2, 'akm', 'idle', null, { mount: 4 });
  S('Q', 138.0, 118.0, -Math.PI / 2, 'svd', 'idle', null);
  S('Q', 160.0, 117.5, Math.PI / 2, 'akm', 'patrol', [[160, 117.5], [168, 110], [152, 110]]);
  S('Q', 124.0, 114.0, 0, 'akm', 'patrol', [[124, 114], [134, 124], [146, 112], [130, 106]]);
  S('Q', 166.0, 104.5, Math.PI / 2, 'akm', 'idle', null);
  S('Q', 112.5, 113.0, 0, 'ak74', 'idle', null, { crouch: 1 });

  W.dirtRoads(out.marks);
  return out;
}
