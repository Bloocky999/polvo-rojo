// Piezas que se le ponen a un arma (supresor y empuñadura) y el arma con ellas puestas. Son dibujos del mismo tipo que las armas (itemArt.js), a su
// tamaño real. La mesa de montaje (bench.js), el inventario, los iconos y el rótulo de la partida sacan de aquí el arma tal como la lleva cada uno.
import { ART, PAL } from './gunArt.js';
import { ITEM_ART } from './itemArt.js';
import { drawGunVector } from './guns.js';
import { CAN, GRIP } from '../sim/weapons.js';
// en medios milímetros, sobre el dibujo de cada arma: boca del cañón, raíl de debajo y hueco del cargador
export const SOCK = {
  m4: { muz: [1681, 211], rail: [1075, 282], mag: [[655, 388], [806, 360], [838, 360], [890, 640], [660, 640]] }, m4gl: { muz: [1681, 191], mag: [[742, 366], [884, 338], [934, 590], [742, 590]], gl: [[868, 262], [1500, 262], [1500, 252], [1660, 252], [1660, 352], [1385, 380], [1030, 384], [1000, 420], [870, 420]] },
  mk14: { muz: [2084, 222], rail: [1430, 303], mag: [[838, 302], [1002, 302], [1002, 490], [838, 490]] }, g19: { muz: [374, 34] },
};
// supresor de cada arma. back: cuánto se mete hacia atrás (tapa el apagallamas) · len, r: largo y radio · o: dónde está su origen en el dibujo
const C556 = { k: 'sup556', back: 92, len: 330, r: 40, o: [8, 48] }, C762 = { k: 'sup762', back: 104, len: 400, r: 42, o: [8, 50] }, C9 = { k: 'sup9', back: 6, len: 260, r: 34, o: [8, 42] };
export const canOf = (id) => (id === 'g19' ? C9 : id === 'mk14' ? C762 : C556);
// lo que alarga el arma
export const canExt = (id) => { const c = canOf(id); return c.len - c.back + 10; };
const P2 = new Map(), of = (key, A) => { let L = P2.get(key); if (!L) P2.set(key, (L = A.L.map(([c, d]) => [typeof c === 'number' ? PAL[c] : c, new Path2D(d)]))); return L; };
export const gunPaths = (id) => of(id, ART[id]);
const part = (x, k, ox, oy) => { x.save(); x.translate(-ox, -oy); for (const [c, d] of of('+' + k, ITEM_ART[k])) { x.fillStyle = c; x.fill(d, 'evenodd'); } x.restore(); };
// origen en la boca del arma
export function drawCan(x, id) { const c = canOf(id); part(x, c.k, c.o[0] + c.back, c.o[1]); }
// origen en el raíl
export function drawGrip(x) { part(x, 'grip', 68, 16); }
// el arma con sus piezas puestas. px: píxeles por milímetro (si no cabe, se ajusta)
export function drawBuilt(x, id, gun, W, H, pad = 0.03, px) {
  const A = ART[id], s = SOCK[id], sil = gun && gun.sil && CAN.has(id) && s, grip = gun && gun.grip && GRIP.has(id) && s; if (!A || !(sil || grip)) { drawGunVector(x, id, W, H, pad, { px }); return; }
  const w = A.w + (sil ? canExt(id) : 0), top = sil ? Math.max(0, canOf(id).r - s.muz[1]) : 0, bot = grip ? Math.max(0, s.rail[1] + 196 - A.h) : 0, h = A.h + top + bot, fit = Math.min(W * (1 - pad * 2) / w, H * (1 - pad * 2) / h), k = px ? Math.min(fit, px / 2) : fit; x.save(); x.translate((W - w * k) / 2, (H - h * k) / 2 + top * k); x.scale(k, k);
  for (const [c, d] of gunPaths(id)) { x.fillStyle = c; x.fill(d, 'evenodd'); } if (sil) { x.save(); x.translate(...s.muz); drawCan(x, id); x.restore(); } if (grip) { x.save(); x.translate(...s.rail); drawGrip(x); x.restore(); } x.restore();
}
