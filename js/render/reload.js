// Recargas: qué hace cada mano y cada pieza del arma a lo largo de la maniobra (t de 0 a 1). Una por familia: cargador que cae a
// plomo (AR), cargador que bascula (AK), cinta con tapa, cartucho a cartucho, pistola, M203 y RPG. Coordenadas del arma en cm:
// x hacia la boca, y hacia la derecha. La izquierda trabaja siempre por su lado, por la izquierda y por debajo del arma: el cargador sale y entra por ahí. Los tiempos van con los sonidos de sim/actors.js: sale a 0,12, entra a 0,60, cierre a 0,86.
const PX = window.PIXI, C01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (u) => u * u * (3 - 2 * u);
// valor entre claves [[t, v]…]; v puede ser número o punto
export const kf = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, p] = K[i - 1], [b, q] = K[i], u = ease((t - a) / (b - a || 1)); return typeof p === 'number' ? p + (q - p) * u : [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; } return K[K.length - 1][1]; };
const bump = (t, a, w) => { const u = (t - a) / w; return u < 0 || u > 1 ? 0 : Math.sin(u * Math.PI) * (1 - u); }; // golpe seco que se amortigua
export const FAMILY = { m4: 'ar', m4gl: 'ar', mk14: 'ar', akm: 'ak', ak74: 'ak', rpk: 'ak', svd: 'ak', m249: 'belt', pkm: 'belt', m1014: 'shell', g19: 'pist', rpg: 'rpg' };
// tapa: bisagra delante, largo y medio ancho · caja: dónde cuelga · palanca: dónde está y cuánto retrocede · rd: largo del cartucho y paso de la cinta
// side: por dónde cuelga la caja y entra la cinta: −1, izquierda; 1, derecha, que es como alimenta la PKM de verdad
export const BELT = { m249: { cov: [52, 23, 3.6], box: [31, 3.6, 13, 10], at: [37, 8], lever: [42, 4.6, 9], rd: [5.7, 1.15] }, pkm: { cov: [58, 28, 3.7], box: [31, 4.2, 14, 10], at: [38, 9], lever: [50, 4.8, 10], rd: [7.4, 1.4] }, pkm_t: { cov: [30, 26, 3.9], box: [2, 4.4, 16, 12], at: [10, 10], lever: [22, 5, 10], rd: [7.4, 1.4] }, m240: { cov: [30, 25, 3.8], box: [0, 4.2, 15, 12], at: [10, 10], lever: [16, 5, 10], rd: [7.1, 1.4] }, m2: { cov: [22, 34, 5.4], box: [-10, 6.4, 26, 15], at: [3, 13], lever: [4, 7.4, 13], rd: [13.8, 2.4] }, dshk: { cov: [20, 32, 5.6], box: [-6, 5.8, 20, 13], at: [4, 12], lever: [-6, 7, 12], rd: [14.7, 2.6] } };
// tira de cartuchos que va de y0 (en la caja) a y1 (en el arma) por x: cada cartucho, paralelo al cañón y con la bala hacia la boca, uno al
// lado del otro. len: largo del cartucho, p: paso
for (const k in BELT) BELT[k].side = k === 'pkm' || k === 'pkm_t' ? 1 : -1;
export function drawBelt(g, x, y0, y1, len, p, k = 1) {
  const n = Math.max(1, Math.round(Math.abs(y1 - y0) / p)), s = Math.sign(y1 - y0), a = x - len / 2, w = p * 0.8; for (let i = 0; i < n * k; i++) { const y = y0 + s * p * (i + 0.5), u = n > 1 ? i / (n - 1) : 1;
    g.beginFill(0x1c1a14).drawRect(a - 0.2, y - p / 2, len * 0.82, p).endFill().beginFill(mix(0x7d6128, 0xc9a24c, u)).drawRect(a, y - w / 2, len * 0.66, w).endFill().beginFill(mix(0xa88842, 0xf0d58c, u)).drawRect(a + len * 0.05, y - w * 0.36, len * 0.56, w * 0.26).endFill();
    g.beginFill(mix(0x7a4a28, 0xb8743f, u)).drawPolygon([a + len * 0.66, y - w * 0.36, a + len * 0.84, y - w * 0.3, a + len, y, a + len * 0.84, y + w * 0.3, a + len * 0.66, y + w * 0.36]).endFill().beginFill(0x3a3b38).drawRect(a + len * 0.24, y - p / 2, len * 0.16, p).endFill(); }
}
const mix = (a, b, t) => { let r = 0; for (const k of [16, 8, 0]) r |= Math.round(((a >> k) & 255) + (((b >> k) & 255) - ((a >> k) & 255)) * t) << k; return r; };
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
    const fw = [mw[0] + 6, mw[1] - 8], hd = [G.mag[0] + 5, 4.5], r0 = 0.75; o.rot = kf(t, [[0, 0], [0.1, 0.12], [0.62, 0.15], [0.74, empty ? 0.02 : 0.04], [0.9, empty ? 0 : 0.01], [1, 0]]); o.dx = kf(t, [[0, 0], [0.12, -3], [0.66, -3], [1, 0]]); o.dy = kf(t, [[0, 0], [0.12, -1.5], [0.66, -1.5], [1, 0]]);
    o.l = kf(t, [[0, S], [0.1, mw], [0.19, fw], [0.36, pouch], [0.44, pouch], [0.54, fw], [0.6, mw], [0.66, mw], [0.78, S]]); if (t > 0.1 && t < 0.44) { if (t > 0.35 || (empty && t > 0.22)) none(); else hold(o.l, kf(t, [[0.1, 0], [0.18, r0], [0.35, r0 * 1.3]])); } else if (t >= 0.44 && t < 0.6) hold(o.l, kf(t, [[0.44, r0 * 1.3], [0.54, r0], [0.6, 0]]));
    if (empty) { const bk = [hd[0] - 10, hd[1] + 1]; o.r = kf(t, [[0, H], [0.68, H], [0.79, hd], [0.85, bk], [0.88, bk], [1, H]]); o.bolt = kf(t, [[0, 0], [0.79, 0], [0.85, 10], [0.87, 10], [0.885, 0]]); o.dx -= bump(t, 0.87, 0.1) * 2; } o.rot += bump(t, 0.6, 0.1) * 0.09;
  } else if (fam === 'pist') {
    const w = [28, -6]; o.dx = kf(t, [[0, 0], [0.12, -7], [0.7, -7], [1, 0]]); o.rot = kf(t, [[0, 0], [0.12, -0.35], [0.62, -0.4], [0.8, -0.1], [1, 0]]); o.l = kf(t, [[0, S], [0.16, [20, -8]], [0.36, pouch], [0.44, pouch], [0.55, [w[0] - 2, w[1] - 7]], [0.6, w], [0.66, w], ...(empty ? [[0.78, [27, -4]], [0.84, [24, -4]], [0.88, [22, -5]]] : []), [1, S]]);
    if (t < 0.12) none(); else if (t < 0.22) o.mag = { on: true, x: 0, y: -(t - 0.12) * 90, r: -(t - 0.12) * 4 }; else if (t < 0.44 || t >= 0.6) none(); else o.mag = { on: true, x: o.l[0] - w[0], y: o.l[1] - w[1], r: -0.2 }; o.slide = empty ? kf(t, [[0, 3.4], [0.84, 3.4], [0.87, 0]]) : 0;
  } else if (fam === 'shell') { // cada cartucho es una vuelta entera de la mano
    const port = [44, -4.5]; o.rot = 0.13; o.dx = -2; o.dy = -1.5; o.l = kf(t, [[0, port], [0.4, pouch], [0.5, pouch], [0.8, [port[0] - 3, port[1] - 1.5]], [0.95, [port[0] + 4, port[1]]], [1, port]]); if (t > 0.45 && t < 0.94) o.shell = [o.l[0] + 4, o.l[1]]; o.dx += bump(t, 0.88, 0.12) * 1.2; o.bolt = empty ? kf(t, [[0, 6], [0.92, 6], [1, 0]]) : 0;
  } else if (fam === 'rpg') { const nose = [96, 0], back = [-12, -16]; o.rot = kf(t, [[0, 0], [0.15, -0.25], [0.8, -0.25], [1, 0]]); o.dx = kf(t, [[0, 0], [0.2, -46], [0.75, -46], [1, 0]]); o.l = kf(t, [[0, S], [0.3, back], [0.4, back], [0.56, [nose[0] + 6, nose[1]]], [0.66, [nose[0] - 6, 0]], [0.72, [nose[0] - 6, 0]], [1, S]]); if (t < 0.38) none(); else if (t < 0.66) o.mag = { on: true, x: o.l[0] - 90, y: o.l[1], r: 0 };
  } else if (fam === 'belt') belt(o, t, BELT[id], S, H, pouch);
  return o;
}
// ametralladora: abrir la tapa, quitar la caja vacía, colgar la nueva, tender la cinta, cerrar de un golpe y montar
function belt(o, t, B, S, H, pouch) {
  const top = [B.cov[0] - B.cov[1] + 3, -1], up = [B.cov[0] - 4, -5], q = B.side, bx = [B.at[0], q * (B.at[1] + 3)], out = [B.at[0] - 6, q * (B.at[1] + 14)], feed = [B.at[0] - 1, 0.5 * q], hd = [B.lever[0], B.lever[1] + 1], bk = [hd[0] - B.lever[2], hd[1] + 1];
  o.l = kf(t, [[0, S], [0.07, top], [0.09, top], [0.15, up], [0.23, bx], [0.32, out], [0.4, pouch], [0.45, pouch], [0.54, out], [0.6, bx], [0.63, bx], [0.7, feed], [0.73, feed], [0.77, up], [0.81, top], [0.83, top], [0.93, S]]);
  o.cover = kf(t, [[0, 0], [0.09, 0], [0.15, 1], [0.76, 1], [0.8, 0.12], [0.81, 0]]); o.belt = kf(t, [[0, 1], [0.2, 1], [0.24, 0], [0.63, 0], [0.7, 1]]);
  if (t > 0.23 && t < 0.4) o.mag = { on: true, x: o.l[0] - bx[0], y: o.l[1] - bx[1], r: q * kf(t, [[0.23, 0], [0.4, -0.5]]) }; else if (t >= 0.4 && t < 0.45) o.mag.on = false; else if (t >= 0.45 && t < 0.6) o.mag = { on: true, x: o.l[0] - bx[0], y: o.l[1] - bx[1], r: q * kf(t, [[0.45, 0.5], [0.58, 0]]) };
  o.r = kf(t, [[0, H], [0.78, H], [0.84, hd], [0.885, bk], [0.9, bk], [0.925, hd], [1, H]]); o.bolt = kf(t, [[0, 0], [0.84, 0], [0.885, B.lever[2]], [0.9, B.lever[2]], [0.925, 0]]);
  o.rot = kf(t, [[0, 0], [0.1, 0.1], [0.72, 0.12], [1, 0]]) + bump(t, 0.8, 0.09) * 0.07; o.dx = bump(t, 0.6, 0.08) * 1.2 - bump(t, 0.92, 0.1) * 2;
}
// piezas móviles de un arma de cinta, encima de su dibujo: bandeja, cinta, caja, palanca y tapa
export class BeltParts {
  constructor(id) {
    const B = (this.B = BELT[id]), big = id === 'm2' || id === 'dshk', [bx, by, bw, bh] = B.box; this.root = new PX.Container(); this.tray = new PX.Graphics(); this.tape = new PX.Graphics(); this.box = new PX.Container(); this.lever = new PX.Graphics(); this.cov = new PX.Graphics(); this.big = big; this.root.addChild(this.tray, this.lever, this.box, this.tape, this.cov);
    const [hx, L, w] = B.cov; this.tray.beginFill(0x0d0e0d).drawRoundedRect(hx - L, -w + 0.6, L, w * 2 - 1.2, 0.8).endFill().beginFill(0x4a4d49).drawRect(hx - L + 3, -0.6, L - 6, 1.2).endFill(); this.tray.visible = false;
    const b = new PX.Graphics(); b.beginFill(0x2c3121).drawRoundedRect(-bw / 2 - 0.5, -bh / 2 - 0.5, bw + 1, bh + 1, 1.6).endFill().beginFill(0x4a5136).drawRoundedRect(-bw / 2, -bh / 2, bw, bh, 1.4).endFill().beginFill(0x5f6845).drawRect(-bw / 2 + 1.5, -bh / 2 + bh * 0.14, bw - 3, bh * 0.16).endFill().beginFill(0x2c3121).drawRect(-bw / 2 + bw * 0.3, bh * 0.18, bw * 0.4, bh * 0.12).endFill(); this.box.addChild(b); this.c = [bx + bw / 2, B.side * (by + bh / 2)];
    this.lever.beginFill(0x0c0c0c).drawRoundedRect(-1.2, -1.2, 2.4, 4.2, 0.8).endFill().beginFill(0x5a5c58).drawRect(-0.7, 1.4, 1.4, 1.2).endFill();
    this.cov.beginFill(0x131412).drawRoundedRect(-L - 0.4, -w - 0.4, L + 0.8, w * 2 + 0.8, 1.2).endFill().beginFill(big ? 0x343733 : 0x35373a).drawRoundedRect(-L, -w, L, w * 2, 1).endFill().beginFill(0x4d504c).drawRect(-L + 2, -w + 0.9, L - 5, 1).endFill().beginFill(0x1c1d1b).drawRect(-L + 0.6, -1.4, 2.4, 2.8).endFill(); this.cov.position.set(hx, 0); this.pose(null);
  }
  pose(o) {
    const B = this.B, c = o ? o.cover : 0, m = o ? o.mag : { on: true, x: 0, y: 0, r: 0 }, k = o ? o.belt : 1; this.cov.scale.set(Math.max(0.12, Math.cos(c * 1.75)), 1 + c * 0.16); this.cov.tint = c > 0.6 ? 0x9a9c96 : 0xffffff; this.tray.visible = c > 0.05;
    this.box.visible = m.on; this.box.position.set(this.c[0] + m.x, this.c[1] + m.y); this.box.rotation = m.r; this.lever.position.set(B.lever[0] - (o ? o.bolt : 0), B.lever[1]);
    // la cinta sale de la caja y cruza la bandeja; con la tapa cerrada solo asoma por el lado
    const g = this.tape, s = B.side, y1 = s * (c > 0.1 ? -B.cov[2] + 1.6 : B.cov[2] - 0.4), y0 = s * (B.box[1] + B.box[3] * 0.42); g.clear(); if (k > 0.02) drawBelt(g, B.at[0], y0, y1, B.rd[0], B.rd[1], k); }
}
// manos sobre un arma montada, en el mundo. Empiezan y acaban en las empuñaduras
export function mountedHands(M, x, y, a) { const o = reloadPose2(beltId(M), C01(M.gun.reload)), c = Math.cos(a) / 100, s = Math.sin(a) / 100, W = (p) => [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c]; return [W(o.r), W(o.l)]; }
export const beltId = (M) => (M.kind === 'dshk' ? 'dshk' : M.kind === 'm2' || M.w.id === 'm2' ? 'm2' : M.kind === 'm240' ? 'm240' : 'pkm_t');
export function reloadPose2(id, t, G = { sup: [-34, -10], grip: [-34, 10] }) { const o = { l: G.sup, r: G.grip, dx: 0, dy: 0, rot: 0, mag: { on: true, x: 0, y: 0, r: 0 }, cover: 0, belt: 1, bolt: 0 }; belt(o, t, BELT[id], G.sup, G.grip, [-46, -20]); return o; }
