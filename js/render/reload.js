// Recargas: qué hace cada mano y cada pieza del arma a lo largo de la maniobra (t de 0 a 1). Una por familia: cargador que cae a
// plomo (AR), cargador que bascula (AK), cinta con tapa, cartucho a cartucho, pistola, M203 y RPG. Coordenadas del arma en cm:
// x hacia la boca, y hacia la derecha. La izquierda trabaja siempre por su lado, por la izquierda y por debajo del arma: el cargador sale y entra por ahí. Los tiempos van con los sonidos de sim/actors.js: sale a 0,12, entra a 0,60, cierre a 0,86.
import { fill } from '../sim/weapons.js';
import { paintGun, gunTex, LEVER } from './gunArt.js';
import { GRASP } from '../sim/emplacements.js';
const PX = window.PIXI, C01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (u) => u * u * (3 - 2 * u);
// valor entre claves [[t, v]…]; v puede ser número o punto
export const kf = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, p] = K[i - 1], [b, q] = K[i], u = ease((t - a) / (b - a || 1)); return typeof p === 'number' ? p + (q - p) * u : [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; } return K[K.length - 1][1]; };
const bump = (t, a, w) => { const u = (t - a) / w; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI) * (1 - u); }; // golpe seco que se amortigua
export const FAMILY = fill({ m4: 'ar', m4gl: 'ar', mk14: 'ar', akm: 'ak', ak74: 'ak', rpk: 'ak', svd: 'ak', m249: 'belt', pkm: 'belt', m1014: 'shell', g19: 'pist', rpg: 'rpg' });
// tapa: x de la bisagra (delante), largo y semiancho · e: lo que sobresale por el lado de la cinta · box: x, distancia al eje, ancho y largo de la caja
// (en las de mano cuelga por debajo y asoma por los dos lados) · y0: de dónde sale la cinta · palanca: dónde está y cuánto retrocede · rd: paso
// hold: por dónde coge la caja la mano izquierda (las de mano, siempre por la izquierda y por debajo)
// side: por dónde entra la cinta: −1, izquierda; 1, derecha, que es como alimenta la PKM de verdad
export const BELT = {
  m249: { cov: [57.2, 16, 2.75], e: 3.7, box: [48.4, -8.5, 7.6, 21], y0: 9.8, at: [52.4, 9], lever: [47, 4.4, 9], p: 1.12, side: -1, hold: -12.5 }, pkm: { cov: [60.4, 26, 2.45], e: 2.4, box: [50.7, -9.6, 9.4, 19.6], y0: 8.9, at: [55.4, 8.6], lever: [48.4, 3.2, 10], p: 1.36, side: 1, hold: -10.6 },
  pkm_t: { cov: [4.4, 26, 2.45], e: 2.4, box: [-7.2, 5, 13, 25], y0: 6.6, at: [-0.6, 5.8], lever: [-7.6, 3.2, 10], p: 1.36, side: 1 }, m240: { cov: [-2.6, 15.6, 2.75], e: 5.4, box: [-12.1, 7.6, 10.6, 27], y0: 9.2, at: [-6.8, 7.4], lever: [-14, 3.4, 9], p: 1.32, side: -1 },
  m2: { cov: [13.4, 23, 4.45], e: 5.3, box: [1.4, 9.6, 15, 28], y0: 11.6, at: [8.6, 10.6], lever: [-11.6, 4.8, 13], p: 2.3, side: -1, big: 1 }, dshk: { cov: [1.7, 20, 7.1], e: 7.1, box: [-13, 11.2, 15, 26], y0: 13, at: [-5.5, 12], lever: [-26, 3.6, 12], p: 2.5, side: -1, big: 1 },
};
const boxAt = (B) => [B.box[0] + B.box[2] / 2, B.side * (B.box[1] + B.box[3] / 2)], covY = (B) => B.e - 0.45;
// la cinta quieta, para un arma suelta en el suelo: cartuchos en fila de la caja a la tapa, cada uno paralelo al cañón
export function layBelt(g, id) { const B = BELT[id], n = Math.max(1, Math.round((B.y0 - covY(B)) / B.p)); for (let i = 0; i < n; i++) paintGun(g, 'rd_' + id, B.at[0], B.side * (B.y0 - B.p * (i + 0.5))); }
// la palanca de montar de un Kalashnikov (o de un SVD) y la mano que tira de ella
export const boltHand = (id, G) => { const L = LEVER[id]; return L ? [(L[0] + L[1]) / 2, L[2] - 0.2] : [G.mag[0] + 5, 4.5]; };
// devuelve { l, r: manos; dx, dy, rot: arma; mag: { on, x, y, r }; cover, belt, bolt, slide, shell }. pouch: dónde lleva la munición
export function reloadPose(id, t, empty, G, pouch) {
  const fam = FAMILY[id] || 'ar', S = G.sup, H = G.grip, mw = [G.mag ? G.mag[0] + 3 : 30, G.mag ? -G.mag[1] - 2 : -4], o = { l: S, r: H, dx: 0, dy: 0, rot: 0, mag: { on: true, x: 0, y: 0, r: 0 }, cover: 0, belt: 1, bolt: 0, slide: 0, shell: null }, hold = (p, r = 0) => (o.mag = { on: true, x: p[0] - mw[0], y: p[1], r }), none = () => (o.mag = { on: false, x: 0, y: 0, r: 0 });
  // al ladear el arma para cambiarlo, el cargador puesto se ve salir por la izquierda
  if (fam === 'ar' || fam === 'ak') o.mag.y = kf(t, [[0, 0], [0.1, mw[1]], [0.66, mw[1]], [0.82, 0]]);
  if (fam === 'ar') {
    const down = [mw[0] - 4, mw[1] - 9]; o.rot = kf(t, [[0, 0], [0.1, 0.12], [0.62, 0.15], [0.78, empty ? 0.09 : 0.03], [1, 0]]); o.dx = kf(t, [[0, 0], [0.12, -4], [0.66, -4], [1, 0]]); o.dy = kf(t, [[0, 0], [0.12, -1.5], [0.66, -1.5], [1, 0]]);
    o.l = kf(t, [[0, S], [0.1, mw], [0.13, mw], [0.2, down], [0.36, pouch], [0.44, pouch], [0.55, down], [0.6, mw], [0.63, [mw[0], mw[1] - 2.5]], [0.66, mw], ...(empty ? [[0.8, [mw[0] + 3, -4.5]], [0.88, [mw[0] + 3, -3]], [1, S]] : [[0.82, S]])]);
    if (t > 0.13 && t < 0.44) { if (empty || t > 0.35) none(); else hold(o.l, -0.2); } else if (t >= 0.44 && t < 0.6) hold(o.l, kf(t, [[0.44, -0.6], [0.58, 0]]));
    o.bolt = empty ? kf(t, [[0, 5], [0.86, 5], [0.88, 0]]) : 0; o.dx += bump(t, 0.6, 0.08) * 1.5 - bump(t, 0.86, 0.1) * (empty ? 2 : 0); o.rot += bump(t, 0.6, 0.1) * 0.07;
  } else if (fam === 'ak') { // el cargador nuevo desengancha al viejo, bascula hacia delante, y la derecha monta el cerrojo
    const fw = [mw[0] + 6, mw[1] - 8], hd = boltHand(id, G), r0 = 0.75; o.rot = kf(t, [[0, 0], [0.1, 0.12], [0.62, 0.15], [0.74, empty ? 0.02 : 0.04], [0.9, empty ? 0 : 0.01], [1, 0]]); o.dx = kf(t, [[0, 0], [0.12, -3], [0.66, -3], [1, 0]]); o.dy = kf(t, [[0, 0], [0.12, -1.5], [0.66, -1.5], [1, 0]]);
    o.l = kf(t, [[0, S], [0.1, mw], [0.19, fw], [0.36, pouch], [0.44, pouch], [0.54, fw], [0.6, mw], [0.66, mw], [0.78, S]]); if (t > 0.1 && t < 0.44) { if (t > 0.35 || (empty && t > 0.22)) none(); else hold(o.l, kf(t, [[0.1, 0], [0.18, r0], [0.35, r0 * 1.3]])); } else if (t >= 0.44 && t < 0.6) hold(o.l, kf(t, [[0.44, r0 * 1.3], [0.54, r0], [0.6, 0]]));
    if (empty) { const bk = [hd[0] - 10, hd[1] + 1]; o.r = kf(t, [[0, H], [0.68, H], [0.79, hd], [0.85, bk], [0.88, bk], [1, H]]); o.bolt = kf(t, [[0, 0], [0.79, 0], [0.85, 10], [0.87, 10], [0.885, 0]]); o.dx -= bump(t, 0.87, 0.1) * 2; } o.rot += bump(t, 0.6, 0.1) * 0.09;
  } else if (fam === 'pist') {
    const w = [28, -6]; o.dx = kf(t, [[0, 0], [0.12, -7], [0.7, -7], [1, 0]]); o.rot = kf(t, [[0, 0], [0.12, -0.35], [0.62, -0.4], [0.8, -0.1], [1, 0]]); o.l = kf(t, [[0, S], [0.16, [20, -8]], [0.36, pouch], [0.44, pouch], [0.55, [w[0] - 2, w[1] - 7]], [0.6, w], [0.66, w], ...(empty ? [[0.78, [27, -4]], [0.84, [24, -4]], [0.88, [22, -5]]] : []), [1, S]]);
    if (t < 0.12) none(); else if (t < 0.22) o.mag = { on: true, x: 0, y: -(t - 0.12) * 90, r: -(t - 0.12) * 4 }; else if (t < 0.44 || t >= 0.6) none(); else o.mag = { on: true, x: o.l[0] - w[0], y: o.l[1] - w[1], r: -0.2 }; o.slide = empty ? kf(t, [[0, 3.4], [0.84, 3.4], [0.87, 0]]) : 0;
  } else if (fam === 'shell') { // cada cartucho es una vuelta entera de la mano
    const port = [44, -4.5]; o.rot = 0.13; o.dx = -2; o.dy = -1.5; o.l = kf(t, [[0, port], [0.4, pouch], [0.5, pouch], [0.8, [port[0] - 3, port[1] - 1.5]], [0.95, [port[0] + 4, port[1]]], [1, port]]); if (t > 0.45 && t < 0.94) o.shell = [o.l[0] + 4, o.l[1]]; o.dx += bump(t, 0.88, 0.12) * 1.2; o.bolt = empty ? kf(t, [[0, 6], [0.92, 6], [1, 0]]) : 0;
  } else if (fam === 'rpg') { // la granada entera sale de la espalda, se presenta por delante de la boca y se mete empujándola hasta que las toberas hacen tope
    const back = [-12, -16], X = kf(t, [[0, -72], [0.38, -72], [0.49, 42], [0.56, 50], [0.7, 0], [1, 0]]), Y = kf(t, [[0, -16], [0.38, -16], [0.49, -13], [0.56, 0], [1, 0]]), h = kf(t, [[0, 60], [0.56, 60], [0.7, 97], [1, 97]]); o.rot = kf(t, [[0, 0], [0.15, -0.25], [0.8, -0.25], [1, 0]]); o.dx = kf(t, [[0, 0], [0.2, -56], [0.75, -56], [1, 0]]);
    o.l = t < 0.3 ? kf(t, [[0, S], [0.3, back]]) : t < 0.75 ? [h + X, Y] : kf(t, [[0.75, [97, 0]], [1, S]]); if (t < 0.38) none(); else o.mag = { on: true, x: X, y: Y, r: 0 }; o.top = t > 0.36 && t < 0.77;
  } else if (fam === 'belt') belt(o, t, BELT[id], S, H, pouch);
  // top: la izquierda está encima del arma, no debajo (tapa y cinta, corredera, aleta del cierre)
  if (fam === 'belt') o.top = (t > 0.035 && t < 0.2) || (t > 0.64 && t < 0.87); else if (empty && (fam === 'ar' || fam === 'pist')) o.top = t > 0.75 && t < 0.94;
  return o;
}
// ametralladora: abrir la tapa, quitar la caja vacía, colgar la nueva, tender la cinta, cerrar de un golpe y montar
function belt(o, t, B, S, H, pouch) {
  const top = [B.cov[0] - B.cov[1] + 3, -1], up = [B.cov[0] - 4, -5], q = B.side, bx = [B.at[0], B.hold ?? q * (B.at[1] + 3)], out = [B.at[0] - 6, B.hold ? B.hold - 11 : q * (B.at[1] + 14)], feed = [B.at[0] - 1, 0.5 * q], hd = [B.lever[0], B.lever[1] + 1], bk = [hd[0] - B.lever[2], hd[1] + 1];
  o.l = kf(t, [[0, S], [0.07, top], [0.09, top], [0.15, up], [0.23, bx], [0.32, out], [0.4, pouch], [0.45, pouch], [0.54, out], [0.6, bx], [0.63, bx], [0.7, feed], [0.73, feed], [0.77, up], [0.81, top], [0.83, top], [0.93, S]]);
  o.cover = kf(t, [[0, 0], [0.09, 0], [0.15, 1], [0.76, 1], [0.8, 0.12], [0.81, 0]]); o.belt = kf(t, [[0, 1], [0.2, 1], [0.24, 0], [0.63, 0], [0.7, 1]]);
  if (t > 0.23 && t < 0.4) o.mag = { on: true, x: o.l[0] - bx[0], y: o.l[1] - bx[1], r: q * kf(t, [[0.23, 0], [0.4, -0.5]]) }; else if (t >= 0.4 && t < 0.45) o.mag.on = false; else if (t >= 0.45 && t < 0.6) o.mag = { on: true, x: o.l[0] - bx[0], y: o.l[1] - bx[1], r: q * kf(t, [[0.45, 0.5], [0.58, 0]]) };
  o.r = kf(t, [[0, H], [0.78, H], [0.84, hd], [0.885, bk], [0.9, bk], [0.925, hd], [1, H]]); o.bolt = kf(t, [[0, 0], [0.84, 0], [0.885, B.lever[2]], [0.9, B.lever[2]], [0.925, 0]]);
  o.rot = kf(t, [[0, 0], [0.1, 0.1], [0.72, 0.12], [1, 0]]) + bump(t, 0.8, 0.09) * 0.07; o.dx = bump(t, 0.6, 0.08) * 1.2 - bump(t, 0.92, 0.1) * 2;
}
// piezas móviles de un arma de cinta. under: la caja, que va por debajo del arma; root: bandeja, palanca, cinta y tapa, por encima
export class BeltParts {
  constructor(id) {
    const B = (this.B = BELT[id]), [hx, L, w] = B.cov; this.id = id; this.root = new PX.Container(); this.under = new PX.Container(); this.tray = new PX.Graphics(); this.tape = new PX.Container(); this.box = new PX.Container(); this.lever = new PX.Graphics(); this.cov = new PX.Graphics(); { /* en un afuste, la caja va en una bandeja atornillada a la cuna: dos brazos que salen de debajo del arma, el fondo y el reborde que la sujeta */ const [x, y, w9, h9] = B.box, s = B.side, t = new PX.Graphics(), R = (a, b, c, d, col, r = 0.6) => t.beginFill(col).drawRoundedRect(a, Math.min(s * b, s * (b + d)), c, d, r).endFill(); if (/^(pkm_t|m240|m2|dshk)$/.test(id)) { for (const u of [0.18, 0.72]) { R(x + w9 * u - 0.4, 0, 2.6, y + 3, 0x121312); R(x + w9 * u, 0, 1.8, y + 3, 0x4a4d47); } R(x - 1.3, y - 0.9, w9 + 2.6, h9 + 2.3, 0x121312, 1); R(x - 0.9, y - 0.5, w9 + 1.8, h9 + 1.5, 0x4d5148, 0.8); R(x - 0.2, y + 0.2, w9 + 0.4, h9 + 0.2, 0x1d1f1c, 0.4); this.under.addChild(t); } }
    this.under.addChild(this.box); this.root.addChild(this.tray, this.lever, this.tape, this.cov);
    this.tray.beginFill(0x0d0e0d).drawRoundedRect(hx - L, -w + 0.5, L, w * 2 - 1, 0.8).endFill().beginFill(0x4a4d49).drawRect(hx - L + 3, -0.6, L - 6, 1.2).endFill(); this.tray.visible = false;
    const b = new PX.Graphics(); paintGun(b, 'box_' + id); this.box.addChild(b); this.c = boxAt(B); paintGun(this.lever, B.big ? 'lev_big' : 'lev'); paintGun(this.cov, 'cov_' + id); this.cov.position.set(hx, 0);
    this.o = null; this.n = -1; this.ph = 0; this.left = 99; this.k = ''; this.rd = []; this.pose(null);
  }
  pose(o) {
    const B = this.B, c = o ? o.cover : 0, m = o ? o.mag : { on: true, x: 0, y: 0, r: 0 }; this.o = o; this.cov.scale.set(Math.max(0.12, Math.cos(c * 1.75)), 1 + c * 0.16); this.cov.tint = c > 0.6 ? 0x9a9c96 : 0xffffff; this.tray.visible = c > 0.05;
    this.box.visible = m.on; this.box.position.set(this.c[0] + m.x, this.c[1] + m.y); this.box.rotation = m.r; this.lever.position.set(B.lever[0] - (o ? o.bolt : 0), B.lever[1]); this.lay();
  }
  // n: disparos hechos hasta ahora · left: cartuchos que quedan. Con cada disparo la cinta sube un paso de la caja al arma
  feed(n, left, dt) { if (n !== this.n) { if (this.n >= 0) { this.ph = 1; this.jolt = Math.random() * 2 - 1; } this.n = n; } else if (this.ph > 0) this.ph = Math.max(0, this.ph - dt * 19); else if (left === this.left) return; this.left = left; this.lay(); }
  // la cinta sale de la caja y cruza la bandeja; con la tapa cerrada solo asoma por el lado. Los cartuchos avanzan hacia el arma
  lay() {
    const B = this.B, o = this.o, c = o ? o.cover : 0, s = B.side, y1 = c > 0.1 ? -B.cov[2] + 1.4 : covY(B), n = Math.max(1, Math.round((B.y0 - y1) / B.p)), k = o ? o.belt : 1, ph = this.ph * this.ph * (3 - 2 * this.ph), m = Math.min(n, this.left), S = 1 / 9; let j = 0; // y1 y y0: distancias al eje por el lado de la cinta
    for (let i = 0; i <= n; i++) { if (i === n && ph < 0.01) break; if (i >= n * k + (ph > 0.01 ? 1 : 0) || i < n - m) continue; const q = this.rd[j] || (this.rd[j] = this.tape.addChild(new PX.Sprite(gunTex('rd_' + this.id).tex))); j++; const u = i + 0.5 - ph, out = 1 - Math.min(1, Math.max(0, u / n)); q.visible = true; q.anchor.set(0.5); q.scale.set(S); q.position.set(B.at[0] + ph * out * (this.jolt || 0) * 0.9 + Math.sin(i * 1.9 + 1) * 0.16, s * (B.y0 - B.p * u)); q.rotation = ph * out * (this.jolt || 0) * 0.07 + Math.sin(i * 2.7) * 0.02; const l = Math.min(1, Math.max(0, u + 0.6)); q.alpha = l; const d = 0x70 + Math.round(0x8f * Math.min(1, u / Math.max(1, n * 0.5) + 0.25)); q.tint = Math.min(255, d) * 0x10101; }
    for (; j < this.rd.length; j++) this.rd[j].visible = false;
  }
}
// manos sobre un arma montada, en el mundo. Empiezan y acaban en las empuñaduras
export function mountedHands(M, x, y, a) { const o = reloadPose2(beltId(M), C01(M.gun.reload)), c = Math.cos(a) / 100, s = Math.sin(a) / 100, W = (p) => [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c]; return [W(o.r), W(o.l)]; }
export const beltId = (M) => (M.kind === 'dshk' ? 'dshk' : M.kind === 'm2' || M.w.id === 'm2' ? 'm2' : M.kind === 'm240' ? 'm240' : 'pkm_t');
const held = (id) => { const [r, l] = GRASP[id === 'm240' ? 'm240_t' : id]; return { grip: [r[0] * 100, r[1] * 100], sup: [l[0] * 100, l[1] * 100] }; };
export function reloadPose2(id, t, G = held(id)) { const o = { l: G.sup, r: G.grip, dx: 0, dy: 0, rot: 0, mag: { on: true, x: 0, y: 0, r: 0 }, cover: 0, belt: 1, bolt: 0 }; belt(o, t, BELT[id], G.sup, G.grip, [-46, -20]); return o; }
