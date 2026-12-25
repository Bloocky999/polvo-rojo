// Piezas que se le ponen a un arma (supresor, empuñadura, láser y linterna infrarrojos) y el arma con ellas puestas. Son dibujos del mismo tipo que las armas (itemArt.js), a su
// tamaño real. La mesa de montaje (bench.js), el inventario, los iconos y el rótulo de la partida sacan de aquí el arma tal como la lleva cada uno.
import { ART, PAL } from './gunArt.js';
import { ITEM_ART } from './itemArt.js';
import { drawGunVector } from './guns.js';
import { CAN, GRIP, RAIL } from '../sim/weapons.js';
// en medios milímetros, sobre el dibujo de cada arma: boca del cañón, raíl de debajo, de arriba (las) y del costado (ilu), y hueco del cargador
export const SOCK = {
  m4: { muz: [1681, 211], rail: [1075, 282], las: [1098, 152], ilu: [1086, 214], mag: [[655, 388], [806, 360], [838, 360], [890, 640], [660, 640]] }, m4gl: { muz: [1681, 191], las: [1152, 154], ilu: [1108, 196], mag: [[742, 366], [884, 338], [934, 590], [742, 590]], gl: [[868, 262], [1500, 262], [1500, 252], [1660, 252], [1660, 352], [1385, 380], [1030, 384], [1000, 420], [870, 420]] },
  mk14: { muz: [2084, 222], rail: [1430, 303], las: [1470, 176], ilu: [1452, 232], mag: [[838, 302], [1002, 302], [1002, 490], [838, 490]] }, g19: { muz: [374, 34] }, m249: { las: [1392, 206], ilu: [1330, 262] },
};
// supresor de cada arma. back: cuánto se mete hacia atrás (tapa el apagallamas) · len, r: largo y radio · o: dónde está su origen en el dibujo
const C556 = { k: 'sup556', back: 92, len: 330, r: 40, o: [8, 48] }, C762 = { k: 'sup762', back: 104, len: 400, r: 42, o: [8, 50] }, C9 = { k: 'sup9', back: 6, len: 260, r: 34, o: [8, 42] };
export const canOf = (id) => (id === 'g19' ? C9 : id === 'mk14' ? C762 : C556);
// lo que alarga el arma
export const canExt = (id) => { const c = canOf(id); return c.len - c.back + 10; };
const P2 = new Map(), of = (key, A) => { let L = P2.get(key); if (!L) P2.set(key, (L = A.L.map(([c, d]) => [typeof c === 'number' ? PAL[c] : c, new Path2D(d)]))); return L; };
export const gunPaths = (id) => of(id, ART[id]);
const part = (x, k, ox, oy) => { x.save(); x.translate(-ox, -oy); for (const [c, d] of of('+' + k, ITEM_ART[k])) { x.fillStyle = c; x.fill(d, 'evenodd'); } x.restore(); };
// origen en la boca del arma. wear: lo quemado que está, de 0 a 1 (con 1, reventado) · turn: giro, mientras se enrosca
export function drawCan(x, id, wear = 0, turn) {
  const c = canOf(id), L = c.len, r = c.r - 1, w = L - 16; part(x, c.k, c.o[0] + c.back, c.o[1]); if (!wear && turn === undefined) return; x.save(); x.translate(-c.back, 0); x.beginPath(); x.roundRect(0, -r + 3, w, r * 2 - 6, 6); x.clip();
  if (wear > 0.15) { const g = x.createLinearGradient(0, 0, w, 0), k = Math.min(1, wear); for (const [t, q] of [[0, '120,84,40'], [0.28, '150,86,38'], [0.5, '96,58,92'], [0.72, '52,66,96'], [1, '34,28,26']]) g.addColorStop(t, `rgba(${q},${(0.5 * k).toFixed(2)})`); x.fillStyle = g; x.fillRect(0, -r, w, r * 2); }
  if (turn !== undefined) for (let i = 0; i < 5; i++) { const a = turn + i * 1.257, s = Math.sin(a); if (s <= 0) continue; x.fillStyle = `rgba(${i % 2 ? '12,14,15' : '232,236,228'},${(0.34 * s).toFixed(2)})`; x.fillRect(0, -Math.cos(a) * r - 3 * s, w, 7 * s + 1); }
  x.restore(); if (wear >= 1) { x.save(); x.translate(-c.back + L * 0.56, 0); const P = (q, col) => { x.fillStyle = col; x.beginPath(); q.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); }; P([[-46, -r - 9], [-30, -r + 7], [-37, 3], [-14, -5], [-3, 21], [9, -7], [33, 4], [24, -r + 9], [42, -r - 8], [17, -r + 3], [2, -r - 14], [-16, -r + 3]], '#14171a'); P([[-37, -r - 4], [-24, -r + 9], [-27, -6], [-11, -11], [-4, 9], [6, -13], [22, -5], [17, -r + 11], [30, -r - 3], [13, -r + 9], [1, -r - 7], [-13, -r + 9]], '#050505'); P([[-46, -r - 9], [-30, -r + 7], [-26, -r + 3], [-38, -r - 7]], '#a98a6a'); P([[42, -r - 8], [24, -r + 9], [20, -r + 4], [33, -r - 6]], '#8d7a68'); x.restore(); }
}
// origen en el raíl que toca
export function drawGrip(x) { part(x, 'grip', 68, 16); }
export const drawLas = (x) => part(x, 'laser', 128, 92), drawIlu = (x) => part(x, 'luzir', 124, 38);
// lo que lleva puesto, para saber si hay que volver a dibujarla
export const fitKey = (g) => (g ? (g.sil ? 's' + ((g.cw || 0) >= 1 ? 3 : (g.cw || 0) > 0.5 ? 2 : (g.cw || 0) > 0.15 ? 1 : 0) : '') + (g.grip ? 'g' : '') + (g.las ? 'l' : '') + (g.ilu ? 'i' : '') : '');
// el arma con sus piezas puestas. px: píxeles por milímetro (si no cabe, se ajusta)
export function drawBuilt(x, id, gun, W, H, pad = 0.03, px) {
  const A = ART[id], s = SOCK[id], ok = gun && s, sil = ok && gun.sil && CAN.has(id), grip = ok && gun.grip && GRIP.has(id), las = ok && gun.las && RAIL.has(id), ilu = ok && gun.ilu && RAIL.has(id); if (!A || !(sil || grip || las || ilu)) { drawGunVector(x, id, W, H, pad, { px }); return; }
  const w = A.w + (sil ? canExt(id) : 0), top = sil ? Math.max(0, canOf(id).r - s.muz[1]) : 0, bot = grip ? Math.max(0, s.rail[1] + 196 - A.h) : 0, h = A.h + top + bot, fit = Math.min(W * (1 - pad * 2) / w, H * (1 - pad * 2) / h), k = px ? Math.min(fit, px / 2) : fit; x.save(); x.translate((W - w * k) / 2, (H - h * k) / 2 + top * k); x.scale(k, k);
  for (const [c, d] of gunPaths(id)) { x.fillStyle = c; x.fill(d, 'evenodd'); } for (const [on, at, f] of [[las, s.las, drawLas], [ilu, s.ilu, drawIlu], [grip, s.rail, drawGrip], [sil, s.muz, (q) => drawCan(q, id, gun.cw)]]) if (on) { x.save(); x.translate(...at); f(x); x.restore(); } x.restore();
}
