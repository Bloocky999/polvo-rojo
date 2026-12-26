// Personaje articulado (vista cenital, unidades en cm). Piernas que siguen el desplazamiento,
// torso que sigue al arma, brazos resueltos por cinemática inversa hacia las empuñaduras,
// animaciones de apuntado, carrera, recarga (cambio de cargador), retroceso, impacto y caída.
import { canStep, CANT } from '../sim/weapons.js';
import { DRAW, KNEEL, CIVIL } from './gestures.js';
import { clamp, lerp, angDiff, RNG } from '../core/util.js';
import { lying, STAND, SEAT } from './downed.js';
import { spring, nudge, foot, cycle, reachOf, HEFT } from './motion.js';
import { BeltParts, FAMILY, BELT, kf, drawBelt } from './reload.js';
import { gunWork, checkPose } from './handwork.js';
const PX = window.PIXI;
const C = (s) => parseInt(s.slice(1), 16);
const shade = (c, f) => { let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; r = Math.min(255, r * f) | 0; g = Math.min(255, g * f) | 0; b = Math.min(255, b * f) | 0; return (r << 16) | (g << 8) | b; };

// geometría de cada arma (cm): culata, cajón, guardamanos, cañón, posiciones de las manos
export const GUNS = {
  m4: { len: 84, grip: [17, 3.5], sup: [50, -0.5], mag: [33, 4], col: 0x1d1f21, furn: 0x2a2c2e, optic: [27, 37], light: 1 },
  akm: { len: 88, grip: [22, 3.5], sup: [55, -0.5], mag: [40, 5], col: 0x232426, furn: 0x6b4426, curved: 1 },
  ak74: { len: 94, grip: [22, 3.5], sup: [57, -0.5], mag: [41, 5], col: 0x1e1f21, furn: 0x2c2426, curved: 1 },
  pkm: { len: 118, grip: [24, 3.5], sup: [52, -1], mag: [40, 9], col: 0x222426, furn: 0x2a2624, box: 1 },
  m4gl: { len: 84, grip: [17, 3.5], sup: [60, -0.5], mag: [33, 4], col: 0x1d1f21, furn: 0x2a2c2e, optic: [27, 37], light: 1, gl: 1 },
  m249: { len: 104, grip: [22, 3.5], sup: [58, -1], mag: [36, 8], col: 0x202224, furn: 0x2b2d2f, box: 1 },
  mk14: { len: 92, grip: [24, 3.5], sup: [56, -0.5], mag: [40, 4.5], col: 0x2a2b2c, furn: 0x5c5a4e, scope: 1 },
  svd: { len: 122, grip: [25, 3.5], sup: [56, -0.5], mag: [44, 5], col: 0x1f2021, furn: 0x5a3a22, scope: 1 },
  rpk: { len: 104, grip: [22, 3.5], sup: [60, -0.5], mag: [40, 6], col: 0x232426, furn: 0x6b4426, curved: 1 },
  m1014: { len: 100, grip: [22, 3.5], sup: [58, -0.5], mag: [40, 3], col: 0x1c1d1f, furn: 0x222325 },
  rpg: { len: 120, grip: [66, 4], sup: [57, 3], mag: [44, 3], col: 0x3a3e2a, furn: 0x6b4426 },
  at4: { len: 104, grip: [46, 3.5], sup: [60, -0.5], mag: [52, 3], col: 0x59603f, furn: 0x3a3d2c },
  g19: { len: 19, grip: [30, 1.5], sup: [31, -1.5], pistol: 1, col: 0x1b1c1e },
};
// cargador (o caja, o cohete) aparte, para poder quitarlo; devuelve dónde tiene el centro
function drawMag(g, id) {
  const [x] = GUNS[id].mag || [0]; g.clear(); if (id === 'm4' || id === 'm4gl') g.beginFill(0x0e0f11).drawRect(-3.4, -2.2, 6.8, 5).endFill().beginFill(0x2a2d30).drawRect(-2.8, -1.7, 5.6, 4).endFill().beginFill(0x3d4044).drawRect(-2.8, 1.2, 5.6, 1.1).endFill();
  else if (id === 'mk14') g.beginFill(0x0e0f11).drawRect(-3.4, -2.2, 6.8, 5.6).endFill().beginFill(0x26292c).drawRect(-2.8, -1.7, 5.6, 4.6).endFill(); else if (id === 'svd') g.beginFill(0x141414).drawRect(-3.6, -2.4, 7.2, 5.6).endFill().beginFill(0x2b2b2a).drawRect(-3, -1.8, 6, 4.4).endFill();
  else if (id === 'g19') g.beginFill(0x121316).drawRect(-2, -1.4, 4.4, 3.4).endFill().beginFill(0x34373b).drawRect(-1.6, -1, 3.6, 2.2).endFill(); else if (id === 'rpg') g.beginFill(0x4a5236).drawRect(-16, -1.6, 10, 3.2).endFill().beginFill(0x3d4330).moveTo(-7, -4.2).lineTo(6, -3).lineTo(12, 0).lineTo(6, 3).lineTo(-7, 4.2).closePath().endFill();
  else if (FAMILY[id] === 'ak') { const p = id === 'ak74' ? 0x5a2e22 : 0x2a2a29; g.beginFill(0x101010).drawPolygon([-3.8, -2.4, 4.2, -2.4, 6.4, 3.8, -1.4, 3.2]).endFill().beginFill(p).drawPolygon([-3, -1.8, 3.6, -1.8, 5.5, 3, -0.8, 2.5]).endFill(); }
  if (id !== 'rpg') g.scale.y = -1; else g.scale.y = 1; return id === 'g19' ? [28, -6] : id === 'rpg' ? [108, 0] : [x + 3, 0]; // en el eje: desde arriba lo tapa el cajón y solo asoma al ladear el arma
}
function drawGun(g, id, keep, bare) {
  const G = GUNS[id]; if (!keep) g.clear();
  if (G.pistol) { g.beginFill(0x111214).drawRoundedRect(22, -1.7, 19, 3.4, 1).endFill(); g.beginFill(0x2b2d30).drawRect(23, -1.0, 16, 2.0).endFill(); g.beginFill(0x8a8a86, 0.5).drawRect(39.5, -0.5, 1.2, 1).endFill(); return; }
  const L = G.len, fu = G.furn, bc = G.col;
  if (id === 'at4') { // tubo al hombro: la mitad queda detrás de la cabeza
    g.beginFill(0x1a1b18).drawPolygon([-34, -4.6, -28, -3.9, -28, 3.9, -34, 4.6]).endFill(); g.beginFill(0x4a5034).drawRoundedRect(-29, -3.8, 96, 7.6, 1).endFill(); g.beginFill(0x6a7250).drawRect(-28, -2.4, 94, 1.8).endFill(); g.beginFill(0x3a402a).drawRect(-28, 1.8, 94, 1.6).endFill();
    g.beginFill(0x1b1c19).drawRoundedRect(65, -4.8, 7, 9.6, 1.4).endFill(); g.beginFill(0xd9a93a).drawRect(-10, -3.8, 3, 7.6).endFill(); g.beginFill(0xd9a93a).drawRect(56, -3.8, 3, 7.6).endFill();
    g.beginFill(0x2c2f22).drawRoundedRect(34, -4.3, 15, 8.6, 1).endFill(); g.beginFill(0x17181a).drawRect(38, -5.6, 6, 1.8).endFill(); g.beginFill(0x17181a).drawRect(50, -5.2, 4, 1.6).endFill(); return; }
  if (id === 'rpg') { // RPG-7: tobera acampanada, tubo, protector de madera (lo que va al hombro), las dos empuñaduras por delante, visor a la izquierda y cohete PG-7V
    g.beginFill(0x1f2119).drawPolygon([-2, -5.4, 7, -2.6, 7, 2.6, -2, 5.4]).endFill().beginFill(0x0c0c0c).drawRect(-3, -5.2, 2, 10.4).endFill();
    g.beginFill(0x2e3224).drawRoundedRect(6, -2.4, 86, 4.8, 1.2).endFill(); g.beginFill(0x4b5138).drawRect(8, -1.5, 82, 1.3).endFill(); g.beginFill(0x24271c).drawRoundedRect(18, -3.1, 7, 6.2, 1).endFill();
    g.beginFill(shade(G.furn, 0.75)).drawRoundedRect(27, -3.7, 25, 7.4, 1.8).endFill().beginFill(G.furn).drawRoundedRect(27.6, -3.1, 23.8, 5.6, 1.5).endFill().beginFill(0xffffff, 0.12).drawRect(29, -1.6, 21, 1).endFill(); g.beginFill(0x2a2a26).drawRect(35, -3.8, 1.4, 7.6).drawRect(44, -3.8, 1.4, 7.6).endFill();
    g.beginFill(0x1a1a1a).drawRoundedRect(55, 1.8, 4, 3.6, 1).drawRoundedRect(64, 1.8, 4.4, 4.2, 1).endFill(); g.beginFill(0x202020).drawRoundedRect(56, -6.6, 11, 3.6, 0.9).endFill(); g.beginFill(0x3f5a66).drawRect(66.4, -5.9, 1.2, 2.2).endFill(); g.beginFill(0x15161a).drawRect(84, -3.2, 2.2, 1.6).endFill();
    if (!bare) { g.beginFill(0x4a5236).drawRect(92, -1.6, 10, 3.2).endFill(); g.beginFill(0x3d4330).moveTo(101, -4.2).lineTo(114, -3).lineTo(120, 0).lineTo(114, 3).lineTo(101, 4.2).closePath().endFill(); } return; }
  if (id === 'm1014') { // escopeta: culata, cajón, tubo cargador bajo el cañón, alza de anillo
    g.beginFill(G.furn).drawRoundedRect(0, -3, 20, 6, 1.6).endFill(); g.beginFill(0x0e0f10).drawRect(17, -1.5, 6, 3).endFill();
    g.beginFill(G.col).drawRoundedRect(21, -2.8, 28, 5.6, 1.2).endFill(); g.beginFill(0x0a0a0a).drawRect(30, -2.8, 9, 1.2).endFill();
    g.beginFill(0x232527).drawRoundedRect(48, -2.6, 18, 5.2, 1.2).endFill(); g.beginFill(0x151617).drawRect(48, 0.4, 46, 2).endFill();
    g.beginFill(0x111).drawRect(50, -1.4, 50, 1.9).endFill(); g.beginFill(0x2a2a2a).drawRect(97, -1.6, 3, 2.4).endFill(); g.beginFill(0x1a1a1a).drawRect(38, -3.8, 4, 1.3).endFill(); return; }
  if (id === 'm4gl') { drawGun(g, 'm4', true, bare); if (bare) return;
    // lanzagranadas M203 bajo el cañón: tubo de 40 mm y su gatillo
    g.beginFill(0x24262a).drawRoundedRect(40, 1.4, 30, 5.2, 1.2).endFill(); g.beginFill(0x111).drawRect(69, 2.2, 1.6, 3.6).endFill(); g.beginFill(0x3a3c40).drawRect(42, 1.6, 3, 4.8).endFill(); return; }
  if (id === 'm249') {
    g.beginFill(fu).drawRoundedRect(0, -3.2, 22, 6.4, 1.8).endFill(); g.beginFill(bc).drawRoundedRect(22, -3.4, 30, 6.8, 1).endFill(); g.beginFill(0x2e3134).drawRect(30, -4, 14, 1.2).endFill();
    g.beginFill(0x2b2e31).drawRoundedRect(50, -3, 22, 6, 1.4).endFill(); g.beginFill(0x111).drawRect(72, -1.1, 28, 2.2).endFill(); g.beginFill(0x0a0a0a).drawRoundedRect(99, -1.6, 6, 3.2, 0.8).endFill();
    g.lineStyle(1.4, 0x222).moveTo(74, -1).lineTo(92, -3).moveTo(74, 1).lineTo(92, 3).lineStyle(0); g.lineStyle(1.6, 0x1a1a1a).moveTo(40, -5).quadraticCurveTo(46, -9, 52, -5).lineStyle(0);
    if (bare) return; g.beginFill(0x4a5038).drawRoundedRect(31, -13.6, 13, 10, 1.6).endFill(); g.beginFill(0x5a6046).drawRect(32.5, -12, 10, 1.8).endFill(); drawBelt(g, 37, -6.4, -2.6, 5.7, 1.15); return; }
  if (id === 'mk14') {
    g.beginFill(fu).drawRoundedRect(0, -3.3, 24, 6.6, 1.8).endFill(); g.beginFill(0x000000, 0.35).drawRect(5, -2, 14, 4).endFill(); g.beginFill(bc).drawRoundedRect(24, -2.8, 30, 5.6, 1).endFill();
    g.beginFill(0x3a3b36).drawRoundedRect(52, -3, 22, 6, 1.4).endFill(); for (let x = 54; x < 72; x += 3) g.beginFill(0x252621).drawRect(x, -3, 1.1, 6).endFill();
    g.beginFill(0x111).drawRect(74, -1, 14, 2).endFill(); g.beginFill(0x0a0a0a).drawRoundedRect(87, -1.6, 6, 3.2, 0.8).endFill();
    g.beginFill(0x1a1b1c).drawRoundedRect(28, -3.8, 22, 7.6, 3).endFill(); g.beginFill(0x3a5a6a, 0.85).drawCircle(49.5, 0, 2.2).endFill(); if (!bare) g.beginFill(0x15161a).drawRect(G.mag[0], 2.4, 6, 4).endFill(); return; }
  if (id === 'm4') {
    g.beginFill(fu).drawRoundedRect(0, -3, 17, 6, 1.6).endFill(); g.beginFill(0x0e0f10).drawRect(14, -1.5, 6, 3).endFill();
    g.beginFill(bc).drawRoundedRect(18, -2.6, 25, 5.2, 1).endFill(); g.beginFill(0x2e3134).drawRoundedRect(42, -2.9, 25, 5.8, 1.4).endFill();
    for (let x = 44; x < 66; x += 3) g.beginFill(0x15171a).drawRect(x, -2.9, 1.2, 5.8).endFill();
    g.beginFill(0x111).drawRect(66, -1, 14, 2).endFill(); g.beginFill(0x0a0a0a).drawRoundedRect(79, -1.6, 6, 3.2, 0.8).endFill();
    g.beginFill(0x2a2d30).drawRoundedRect(G.optic[0], -3.1, G.optic[1] - G.optic[0], 6.2, 1.5).endFill(); g.beginFill(0x3b5a6a, 0.9).drawRoundedRect(G.optic[1] - 2.5, -2, 1.6, 4, 0.6).endFill();
    g.beginFill(0x202224).drawRoundedRect(57, -5.2, 7, 2.6, 1).endFill(); g.beginFill(0xd8e0e8, 0.8).drawRect(63.4, -4.8, 0.8, 1.8).endFill();
    if (!bare) g.beginFill(0x15161a).drawRect(G.mag[0], 2.4, 6, 3).endFill();
  } else if (id === 'pkm') {
    g.lineStyle(2.2, 0x2a2826).moveTo(0, -3).lineTo(20, -2).moveTo(0, 3).lineTo(20, 2).lineStyle(0);
    g.beginFill(bc).drawRoundedRect(20, -3.6, 42, 7.2, 1.2).endFill(); g.beginFill(0x3a3a38).drawRect(36, -4.2, 10, 1.2).endFill();
    g.beginFill(0x161616).drawRect(62, -1.3, 52, 2.6).endFill(); for (let x = 64; x < 80; x += 2.2) g.beginFill(0x2c2c2c).drawRect(x, -1.6, 1, 3.2).endFill();
    g.beginFill(0x0a0a0a).drawRoundedRect(112, -1.9, 7, 3.8, 0.8).endFill(); g.lineStyle(1.4, 0x262626).moveTo(84, -1).lineTo(108, -3).moveTo(84, 1).lineTo(108, 3).lineStyle(0);
    if (bare) return; g.beginFill(0x3e4630).drawRoundedRect(31, 4.2, 14, 10, 1.5).endFill(); drawBelt(g, 38, 7.4, 2.8, 7.4, 1.4);
  } else if (id === 'svd') {
    // culata esqueleto, cajón largo, guardamanos de madera, cañón largo con apagallamas, visor PSO lateral, cargador corto recto
    g.beginFill(fu).drawPolygon([0, -3.2, 24, -2.2, 24, 2.2, 0, 3.4]).endFill(); g.beginFill(0x000000, 0.45).drawRoundedRect(4, -1.6, 12, 3.2, 1.2).endFill();
    g.beginFill(bc).drawRoundedRect(24, -2.5, 30, 5, 0.8).endFill(); g.beginFill(fu).drawRoundedRect(54, -2.7, 24, 5.4, 1.6).endFill();
    g.beginFill(0x121212).drawRect(78, -0.9, 38, 1.8).endFill(); g.beginFill(0x0a0a0a).drawRoundedRect(114, -1.4, 8, 2.8, 0.6).endFill();
    g.beginFill(0x1a1b1c).drawRoundedRect(30, -6.6, 22, 3.6, 1.4).endFill(); g.beginFill(0x3a5a6a, 0.8).drawRect(50.6, -6.0, 1.2, 2.4).endFill(); g.beginFill(0x1a1b1c).drawRect(36, -3.4, 4, 1.2).endFill();
    if (!bare) g.beginFill(0x1b1b1b).drawRect(G.mag[0], 2.4, 7, 4.4).endFill();
  } else {
    g.beginFill(fu).drawPolygon([0, -3.2, 22, -2.2, 22, 2.2, 0, 3.4]).endFill(); g.beginFill(0x0e0f10, 0.5).drawRect(2, -2.6, 2, 5.4).endFill();
    g.beginFill(bc).drawRoundedRect(22, -2.6, 27, 5.2, 0.8).endFill(); g.beginFill(fu).drawRoundedRect(48, -2.8, 18, 5.6, 1.6).endFill();
    g.beginFill(0x121212).drawRect(66, -1, L - 70, 2).endFill(); g.beginFill(0x18191a).drawRect(L - 8, -1.6, 4, 3.2).endFill(); g.beginFill(0x0a0a0a).drawRect(L - 4, -1.3, 4.5, 2.6).endFill();
    if (!bare) g.beginFill(0x1b1b1b).drawPolygon([G.mag[0], 2.4, G.mag[0] + 7, 2.4, G.mag[0] + 9, 7.8, G.mag[0] + 2, 7.2]).endFill();
    g.beginFill(0x3a3a3a, 0.7).drawRect(30, -3.0, 6, 1).endFill();
  }
}
function drawHead(g, k) {
  g.clear(); const t = k.wearH === undefined ? k.head : k.wearH ? 'helmet' : k.head === 'helmet' ? 'bare' : k.head, helm = k.head === 'helmet' ? k.helm : 0x525445;
  if (t === 'helmet') {
    g.beginFill(shade(helm, 0.75)).drawCircle(0, 0, 13.2).endFill(); g.beginFill(helm).drawCircle(-0.8, -0.6, 12.2).endFill();
    if (k.camo || k.civ) { const r = new RNG(5); for (let i = 0; i < 7; i++) g.beginFill(shade(helm, r.pick([0.78, 1.22])), 0.5).drawEllipse(r.range(-7.5, 7.5), r.range(-7.5, 7.5), r.range(2.6, 4.4), r.range(1.6, 2.8)).endFill(); }
    g.beginFill(0xffffff, 0.12).drawEllipse(-3, -4, 6, 4).endFill();
    g.lineStyle(1.2, 0x2a2622, 0.7).moveTo(-10, -6).lineTo(10, -6).moveTo(-10, 6).lineTo(10, 6).lineStyle(0);
    g.beginFill(0x161616).drawRoundedRect(10, -3.2, 4.5, 6.4, 1.2).endFill();
    if (k.headset) { g.beginFill(0x252525).drawEllipse(1, -12.6, 4.6, 3.4).drawEllipse(1, 12.6, 4.6, 3.4).endFill(); g.beginFill(0x1a1a1a).drawRect(-1, 12, 2, 7).endFill(); }
  } else if (t === 'cap') {
    g.beginFill(k.skin).drawCircle(0, 0, 11).endFill(); g.beginFill(k.scarfAcc || 0x2a2a2a).drawCircle(-1, 0, 10.5).endFill(); g.beginFill(shade(k.scarfAcc || 0x2a2a2a, 0.7)).drawRoundedRect(7, -6.5, 8, 13, 4).endFill();
  } else if (t === 'beanie') {
    g.beginFill(0x2a2a2a).drawCircle(0, 0, 11.4).endFill(); g.lineStyle(0.8, 0x111, 0.6); for (let a = 0; a < 6.28; a += 0.5) g.moveTo(0, 0).lineTo(Math.cos(a) * 11, Math.sin(a) * 11); g.lineStyle(0);
  } else if (t === 'hijab') { // pañuelo que cubre la cabeza y cae sobre los hombros
    const s = k.scarf; g.beginFill(shade(s, 0.78)).drawEllipse(-6, 0, 12.5, 15.5).endFill(); g.beginFill(k.skin).drawEllipse(6, 0, 6.4, 6.6).endFill(); g.beginFill(s).drawEllipse(-2, 0, 11.6, 12).endFill(); g.lineStyle(1.1, shade(s, 0.72), 0.8).moveTo(6, -8).quadraticCurveTo(-6, -7, -15, -10).moveTo(7, 6).quadraticCurveTo(-5, 4, -16, 5).lineStyle(0); g.beginFill(0xffffff, 0.09).drawEllipse(-3, -4, 6, 4).endFill();
  } else if (t === 'kufi') {
    g.beginFill(k.skin).drawCircle(0.8, 0, 10.8).endFill(); g.beginFill(k.hair ?? 0x15120e).drawEllipse(-1.6, 0, 9.6, 10.8).endFill(); g.beginFill(0xcfc8b6).drawCircle(-0.8, 0, 8.6).endFill(); g.lineStyle(0.9, 0xa49a84, 0.9).drawCircle(-0.8, 0, 6).lineStyle(0);
  } else if (t === 'bare') {
    { const c = k.hair ?? (k.camo ? 0x3b2c20 : 0x15120e); g.beginFill(k.skin).drawCircle(0, 0, 11).endFill(); g.beginFill(c).drawEllipse(-2.5, 0, 9, 10.5).endFill(); if (k.camo) g.beginFill(shade(c, 1.35), 0.7).drawEllipse(-3.4, -1.6, 5.6, 6.6).endFill().beginFill(shade(k.skin, 0.9)).drawEllipse(0.5, -11, 2.4, 1.6).drawEllipse(0.5, 11, 2.4, 1.6).endFill(); }
  } else {
    const sc = k.scarf, ac = k.scarfAcc; g.beginFill(shade(sc, 0.8)).drawPolygon([-6, -4, -19, -2, -20, 3, -6, 5]).endFill();
    g.beginFill(sc).drawCircle(0, 0, 12.6).endFill();
    g.lineStyle(1.0, ac, t === 'shemagh2' ? 0.9 : 0.6); for (let i = -10; i <= 10; i += 3.3) { g.moveTo(i, -Math.sqrt(150 - i * i)).lineTo(i, Math.sqrt(150 - i * i)); g.moveTo(-Math.sqrt(150 - i * i), i).lineTo(Math.sqrt(150 - i * i), i); } g.lineStyle(0);
    g.beginFill(0xffffff, 0.1).drawEllipse(-3, -4, 6, 4).endFill(); g.beginFill(shade(sc, 0.7)).drawEllipse(-2, 9, 6, 3).endFill();
  }
}
// visor de dos tubos en el soporte del casco. k: 0 subido, tumbado sobre el casco y con las lentes hacia arriba · 1 bajado, delante de los ojos
function drawNvg(g, k) {
  g.clear(); g.beginFill(0x1b1c19).drawRoundedRect(-14.6, -4.4, 5, 8.8, 1.4).endFill().beginFill(0x33352e).drawRect(-13.8, -3.4, 1.6, 6.8).endFill(); g.lineStyle(0.9, 0x151612, 0.9).moveTo(-10, 2.4).quadraticCurveTo(0, 4.8, 9, 1.8).lineStyle(0); // baterías detrás, de contrapeso, y su cable
  const x = 5.2 + 8.6 * k, L = 5.6 + 5.2 * k; g.beginFill(0x20221e).drawRoundedRect(8.6, -1.9, x - 6, 3.8, 1).endFill(); g.beginFill(0x2b2d28).drawRoundedRect(x + 0.8, -5.2, 2.8, 10.4, 1.2).endFill();
  for (const s of [-1, 1]) { const y = s * 3.7; g.beginFill(0x0f100e).drawRoundedRect(x - 0.4, y - 3.3, L + 0.8, 6.6, 2.8).endFill(); g.beginFill(0x34372f).drawRoundedRect(x, y - 2.7, L, 5.4, 2.4).endFill(); g.beginFill(0xffffff, 0.1).drawRoundedRect(x + 0.8, y - 2.1, L - 1.8, 1.5, 0.7).endFill();
    if (k < 0.75) { const a = 1 - k / 0.75; g.beginFill(0x0b0d0c, a).drawCircle(x + 2.9, y, 2.35).endFill().beginFill(0x3c7a63, 0.85 * a).drawCircle(x + 2.9, y, 1.7).endFill().beginFill(0xcfeee0, 0.75 * a).drawCircle(x + 2.2, y - 0.7, 0.6).endFill(); }
    if (k > 0.4) { const a = (k - 0.4) / 0.6; g.beginFill(0x15171a, a).drawRoundedRect(x + L - 2, y - 3, 2.6, 6, 0.9).endFill().beginFill(0x4b8f76, 0.9 * a).drawRoundedRect(x + L + 0.2, y - 2.1, 0.8, 4.2, 0.4).endFill(); } }
  if (k > 0.9) g.beginFill(0x7dff9a, 0.35).drawEllipse(x - 0.8, -3.7, 0.9, 2).drawEllipse(x - 0.8, 3.7, 0.9, 2).endFill();
}
// granada de 60 mm vista de lado, con la punta hacia a. c: color del cuerpo · b: banda
export const MORT = { he: [0x4d5638, 0xd9a93a], smk: [0x8fa695, 0xd9c14a], ill: [0xd4d6cf, 0x2a2a28] };
export function drawShell(g, x, y, a, sh = 'he', s = 1, ch = 0) { const [c, b] = MORT[sh] || MORT.he, q = Math.cos(a), n = Math.sin(a), P = (L) => L.flatMap(([u, v]) => [x + (u * q - v * n) * s, y + (u * n + v * q) * s]); g.beginFill(0x24261f).drawPolygon(P([[-15, -2.7], [-10, -2.7], [-10, 2.7], [-15, 2.7]])).endFill(); g.beginFill(0x3a3c34).drawPolygon(P([[-11, -1.1], [-4, -1.4], [-4, 1.4], [-11, 1.1]])).endFill(); g.beginFill(c).drawPolygon(P([[-5, -1.8], [-1, -3], [6, -3], [10, -1.9], [10, 1.9], [6, 3], [-1, 3], [-5, 1.8]])).endFill(); g.beginFill(0xffffff, 0.14).drawPolygon(P([[-3, -2.2], [6, -2.5], [8, -1.6], [-3, -1.2]])).endFill(); g.beginFill(b).drawPolygon(P([[4.6, -3], [6, -3], [6, 3], [4.6, 3]])).endFill(); g.beginFill(0xb9b6a8).drawPolygon(P([[10, -1.7], [14, -0.5], [14, 0.5], [10, 1.7]])).endFill(); for (let k = 0; k < ch; k++) g.beginFill(0x6b6248).drawPolygon(P([[-9.9 + k, -2.5], [-9 + k, -2.5], [-9 + k, 2.5], [-9.9 + k, 2.5]])).endFill().beginFill(0xe9ddb4).drawPolygon(P([[-9.8 + k, -2.2], [-9.2 + k, -2.2], [-9.2 + k, 2.2], [-9.8 + k, 2.2]])).endFill(); } // anillos de pólvora en la cola
function drawTorso(g, k, gunId) {
  g.clear();
  if (k.medpack) { g.beginFill(shade(k.pack, 0.8)).drawRoundedRect(-27, -16, 20, 32, 5).endFill(); g.beginFill(k.pack).drawRoundedRect(-26, -14.5, 17, 29, 4).endFill(); g.beginFill(0xe6e2d6).drawRoundedRect(-24.6, -7.4, 14.2, 14.8, 2).endFill(); g.beginFill(0xb3261e).drawRect(-19.4, -5.6, 3.8, 11.2).drawRect(-23.1, -1.9, 11.2, 3.8).endFill(); }
  if (k.ammopack) { g.beginFill(shade(k.pack, 0.8)).drawRoundedRect(-26, -15, 18, 30, 4).endFill(); g.beginFill(k.pack).drawRoundedRect(-25, -13.5, 15, 27, 3).endFill(); for (const y of [-9, 0, 9]) g.beginFill(shade(k.pack, 0.7)).drawRect(-24, y - 3, 13, 5).endFill(); }
  if (k.pack && !k.medpack && !k.ammopack) { g.beginFill(shade(k.pack, 0.8)).drawRoundedRect(-24, -14, 16, 28, 5).endFill(); g.beginFill(k.pack).drawRoundedRect(-23, -12.5, 13, 25, 4).endFill(); g.lineStyle(1.3, shade(k.pack, 0.6)).moveTo(-20, -11).lineTo(-20, 11).moveTo(-14, -11).lineTo(-14, 11).lineStyle(0); }
  if (k.tubesN ?? k.tubes) { // tubos AT4 cruzados sobre la mochila, tantos como le queden
    const N = Math.min(3, k.tubesN ?? k.tubes); for (let i = 0; i < N; i++) { const X = -13 - i * 6.4, y = 34 - i * 2; g.beginFill(0x3b4129).drawRoundedRect(X - 3.6, -y, 7.2, y * 2, 1.4).endFill(); g.beginFill(0x666e4a).drawRect(X - 1.8, -y + 1, 2.1, y * 2 - 2).endFill(); g.beginFill(0x191a17).drawRoundedRect(X - 4.4, -y - 1, 8.8, 6, 1.4).endFill(); g.beginFill(0x191a17).drawRoundedRect(X - 4.4, y - 5, 8.8, 6, 1.4).endFill(); g.beginFill([0xd9a93a, 0xc4502e, 0x6fa3c8][i]).drawRect(X - 3.6, -y + 13, 7.2, 3).endFill(); } }
  if (k.mort === 'm2t' || k.mort === 'm240') { // ametralladora cruzada a la espalda, con el trípode plegado debajo
    const b = k.mort === 'm2t', L = b ? 74 : 56, w = b ? 9.5 : 7, Y = (y) => -L * 0.5 + y; g.lineStyle({ width: w * 0.7, color: 0x24251e, cap: 'round' }).moveTo(-33, Y(6)).lineTo(-29, Y(L * 0.86)).lineStyle({ width: w * 0.55, color: 0x44463a, cap: 'round' }).moveTo(-36, Y(10)).lineTo(-26, Y(L * 0.8)).lineStyle(0); g.beginFill(0x1c1d1e).drawRoundedRect(-27, Y(L * 0.42), w + 2, L * 0.62, 2).endFill().beginFill(0x373a3c).drawRect(-25.5, Y(L * 0.46), 2, L * 0.5).endFill().beginFill(0x131415).drawRect(-27 + w * 0.32, Y(-L * 0.12), w * 0.5, L * 0.56).endFill().beginFill(0x0a0a0a).drawRect(-27 + w * 0.2, Y(-L * 0.18), w * 0.75, 7).endFill(); }
  else if (k.mort) { // mortero a cuestas: tubo cruzado, placa y bípode plegado
    g.beginFill(0x2b2e28).drawRoundedRect(-33, -17, 12, 34, 4).endFill().beginFill(0x474b40).drawRoundedRect(-31.6, -15, 8, 30, 3).endFill(); g.lineStyle({ width: 9, color: 0x1c1e1b, cap: 'round' }).moveTo(-24, -44).lineTo(-15, 40).lineStyle({ width: 6.6, color: 0x4b5044, cap: 'round' }).moveTo(-24, -44).lineTo(-15, 40).lineStyle({ width: 1.4, color: 0x80867a, cap: 'round', alpha: 0.7 }).moveTo(-25.4, -42).lineTo(-16.6, 38).lineStyle(0); g.beginFill(0x0c0d0c).drawCircle(-24.2, -46, 3.2).endFill(); g.lineStyle(2.4, 0x2a2c28).moveTo(-30, -28).lineTo(-22, 26).lineStyle(0); }
  g.beginFill(shade(k.uni, 0.78)).drawEllipse(0, 0, 14.5, 24).endFill(); g.beginFill(k.uni).drawEllipse(0.5, 0, 13, 22.5).endFill();
  if (k.chestRig) {
    // portacargadores de pecho: tirantes cruzados a la espalda y fila de bolsillos para cargadores de AK
    g.lineStyle(2.6, shade(k.vest, 0.7)).moveTo(-11, -12).lineTo(4, 12).moveTo(-11, 12).lineTo(4, -12).lineStyle(0);
    g.beginFill(shade(k.vest, 0.72)).drawRoundedRect(3, -15, 11, 30, 3).endFill(); g.beginFill(k.vest).drawRoundedRect(3.6, -14.2, 9.6, 28.4, 2.6).endFill();
    for (const y of [-13, -6.4, 0.2, 6.8]) { g.beginFill(shade(k.pouch, 0.7)).drawRoundedRect(6.4, y, 7.4, 6.0, 1.3).endFill(); g.beginFill(shade(k.pouch, 1.05)).drawRect(7.2, y + 0.6, 5.8, 1.6).endFill(); }
    if (k.radio) { g.beginFill(0x1e1e1e).drawRoundedRect(-6, -21, 7, 6, 1.5).endFill(); g.lineStyle(1, 0x111).moveTo(-3, -21).lineTo(-9, -33).lineStyle(0); g.beginFill(0x2a2a2a).drawCircle(-9, -33, 1).endFill(); }
  } else if (k.civ && !k.wearV) { // sin equipo: pliegues, cuello y hombros de la ropa
    if (k.thobe) { g.beginFill(shade(k.uni, 0.88)).drawEllipse(-5, 0, 11, 17).endFill(); g.lineStyle(1.1, shade(k.uni, 0.74), 0.8).moveTo(-12, -9).lineTo(4, -12).moveTo(-12, 9).lineTo(4, 12).moveTo(-13, 0).lineTo(-3, 0).lineStyle(0); if (!k.woman) g.beginFill(shade(k.uni, 1.12)).drawEllipse(5, 0, 5, 6.5).endFill(); }
    else { g.beginFill(shade(k.uni, 1.1)).drawEllipse(-3, 0, 9, 18).endFill(); g.lineStyle(1.3, shade(k.uni, 0.68), 0.9).moveTo(4, -7).lineTo(10, 0).lineTo(4, 7).moveTo(9.5, 0).lineTo(13, 0).lineStyle(0); g.lineStyle(1, shade(k.uni, 0.76), 0.7).moveTo(-3, -20).lineTo(-6, -11).moveTo(-3, 20).lineTo(-6, 11).lineStyle(0); }
  } else if (k.wearV === 0) { g.lineStyle(1.3, shade(k.uni, 0.68), 0.9).moveTo(4, -7).lineTo(10, 0).lineTo(4, 7).lineStyle(0).beginFill(shade(k.uni, 1.1), 0.7).drawEllipse(-3, 0, 9, 17).endFill();
  } else if (k.thobe && !k.wearV) {
    g.lineStyle(1.2, shade(k.uni, 0.8)).moveTo(8, -3).lineTo(13, 0).lineTo(8, 3).lineStyle(0);
  } else {
    if (k.civ) k = Object.assign({}, k, { vest: 0x43463a, pouch: 0x535648 });
    g.beginFill(shade(k.vest, 0.75)).drawRoundedRect(-12, -15.5, 26, 31, 6).endFill(); g.beginFill(k.vest).drawRoundedRect(-11, -14.5, 24, 29, 5).endFill();
    g.lineStyle(2.4, shade(k.vest, 0.7)).moveTo(-3, -15).lineTo(3, -20).moveTo(-3, 15).lineTo(3, 20).lineStyle(0);
    for (const y of [-10, -3.4, 3.2]) { g.beginFill(shade(k.pouch, 0.75)).drawRoundedRect(6.5, y - 0.4, 7.2, 6.4, 1.4).endFill(); g.beginFill(k.pouch).drawRoundedRect(7, y, 6.2, 5.6, 1.2).endFill(); }
    g.beginFill(0x1e1e1e).drawRoundedRect(-8, -21, 8, 6, 1.5).endFill(); g.lineStyle(1, 0x111).moveTo(-4, -21).lineTo(-6, -27).lineStyle(0);
    g.beginFill(shade(k.vest, 0.6)).drawRoundedRect(-9, 9, 7, 5, 1).endFill();
    if (k.bando) { for (let i = 0; i < 6; i++) { const y = -12 + i * 4.6; g.beginFill(0x9c7d36).drawCircle(-2, y, 1.9).endFill(); g.beginFill(0x4a5038).drawCircle(-2, y, 1.1).endFill(); } }
  }
}
// envolvente convexa (para la silueta del tronco volcado)
function hull(P) { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), H = []; for (const pass of [P, P.slice().reverse()]) { const s = H.length; for (const p of pass) { while (H.length >= s + 2 && X(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } H.pop(); } return H; }
// sentado en el suelo: una pierna estirada y la otra con la rodilla en alto (más clara, está más cerca)
function drawSeat(g, k) {
  g.clear(); const D = shade(k.pants, 0.7), P = shade(k.pants, 0.95), limb = (L, w, c) => { g.lineStyle({ width: w, color: c, cap: 'round', join: 'round' }).moveTo(...L[0]); for (const p of L.slice(1)) g.lineTo(...p); g.lineStyle(0); };
  g.beginFill(P).drawEllipse(-1, 0, 12.5, 16).endFill(); const A = [[2, -8], [36, -12], [66, -15]], B = [[2, 9], [31, 14], [38, 15]]; limb(A, 14.5, D); limb(A, 11.5, P); g.beginFill(k.boot).drawEllipse(70, -16, 7, 6.4).endFill().beginFill(0xffffff, 0.08).drawEllipse(71, -17.5, 4, 2).endFill();
  g.beginFill(k.boot).drawEllipse(43, 15.5, 11, 5.6).endFill(); limb(B, 15.5, D); limb(B, 12.5, P); g.beginFill(shade(k.pants, 1.18), 0.75).drawEllipse(31, 13.6, 6.4, 5.2).endFill();
}
// de pie, recostado: un pie plantado delante y la otra rodilla doblada, con la suela en la pared
function drawLean(g, k) {
  g.clear(); g.beginFill(k.boot).drawEllipse(13, 9.5, 12.5, 5.6).endFill().beginFill(0xffffff, 0.07).drawEllipse(16, 8, 6, 2).endFill(); g.beginFill(shade(k.pants, 0.72)).drawEllipse(4, 9.5, 10.5, 7).endFill().beginFill(shade(k.pants, 0.92)).drawEllipse(4, 9.5, 9, 5.8).endFill();
  g.beginFill(shade(k.pants, 0.72)).drawEllipse(9, -9.5, 13, 7.4).endFill().beginFill(shade(k.pants, 1.02)).drawEllipse(9, -9.5, 11.6, 6.2).endFill().beginFill(shade(k.pants, 1.2), 0.6).drawEllipse(15, -10, 5, 4.2).endFill();
  if (k.thobe) g.beginFill(shade(k.uni, 0.88)).drawEllipse(1, 0, 15, 18).endFill();
}
function drawLegs(g, k, ph, amp, crouch, kick = 0, ln = null, limp = 0, run = 0, dir = 0) {
  if (ln && Math.abs(ln[0]) + Math.abs(ln[1]) > 0.02) { // peso cargado sobre la pierna del lado al que se inclina; la otra, estirada
    g.clear(); const s = Math.sin(ph) * amp, kx = crouch ? 9 : 0, sp = crouch ? 13 : 11.5, hx = ln[0] * 5.9, hy = ln[1] * 5.9;
    for (const sd of [-1, 1]) { const w = clamp(sd * ln[1] - sd * ln[0] * 0.8, -1, 1), o = w * 7 + 1, q = Math.hypot(ln[0], ln[1]), fx = 5 + sd * -s + kx + ln[0] * o, fy = sd * (sp + 2.5 * q) + ln[1] * o;
      g.lineStyle({ width: 13, color: shade(k.pants, 0.72), cap: 'round' }).moveTo(hx - 2, hy + sd * 7).lineTo(fx - 7, fy).lineStyle({ width: 10.5, color: shade(k.pants, 0.88), cap: 'round' }).moveTo(hx - 2, hy + sd * 7).lineTo(fx - 7, fy).lineStyle(0);
      g.beginFill(k.boot).drawEllipse(fx, fy, 12.5, 5.6).endFill(); g.beginFill(0xffffff, 0.07).drawEllipse(fx + 3, fy - 1.5, 6, 2).endFill(); }
    return; }
  g.clear(); const u = ph / 6.28318, kx = crouch ? 9 : 0, sp = crouch ? 13 : 10.5, kk = Math.sin(Math.min(1, kick) * Math.PI) * 34, moving = clamp(amp / 14, 0, 1); // cojo: la pierna mala apenas adelanta
  // cada pierna va de la cadera al pie, con la rodilla por delante cuando la lleva en el aire; la que queda atrás, más oscura
  const D = [], cd = Math.cos(dir), sdr = Math.sin(dir); for (const sd of [-1, 1]) { const [q, up] = foot(u + (sd > 0 ? 0.5 : 0), run), A = amp * ((sd < 0 ? limp < 0 : limp > 0) ? 0.4 : 1), ox = q * A * cd, oy = q * A * sdr * 0.72, fx = 5 + ox + kx + (sd > 0 ? kk : 0), lift = up * moving, fy = sd * (sp - lift * 2.2 - moving * 1.2 + Math.abs(sdr) * 2) + oy, hx = -3, hy = sd * 6.5, knx = (hx + fx) / 2 + 4 * lift + (crouch ? 7 : 1.5), kny = (hy + fy) / 2 + sd * (crouch ? 4 : 1); D.push({ fx, fy, hx, hy, knx, kny, lift, back: clamp(-q, 0, 1) * moving, sd }); }
  D.sort((p, q) => p.lift - q.lift); for (const L of D) {
    const c = shade(k.pants, 0.86 - 0.16 * L.back + 0.08 * L.lift), dk = shade(k.pants, 0.62 - 0.08 * L.back), heel = L.back * (1 - L.lift) * 0.5 + L.lift * 0.25;
    g.beginFill(k.boot).drawEllipse(L.fx + 2.5, L.fy, 12.6 * (1 - heel * 0.55), 5.6).endFill(); g.beginFill(0xffffff, 0.07 + 0.05 * L.lift).drawEllipse(L.fx + 5, L.fy - 1.4, 5.5 * (1 - heel * 0.6), 1.9).endFill();
    g.lineStyle({ width: 13.6, color: dk, cap: 'round', join: 'round' }).moveTo(L.hx, L.hy).lineTo(L.knx, L.kny).lineTo(L.fx - 3, L.fy); g.lineStyle({ width: 11.2, color: c, cap: 'round', join: 'round' }).moveTo(L.hx, L.hy).lineTo(L.knx, L.kny).lineTo(L.fx - 3.4, L.fy).lineStyle(0);
    if (L.lift > 0.15 || crouch) g.beginFill(shade(k.pants, 1.12), 0.35 + 0.3 * L.lift).drawEllipse(L.knx + 1, L.kny, 5, 4.2).endFill(); }
  if (k.thobe) { const s = D[0].fx - D[1].fx; g.beginFill(shade(k.uni, 0.88)).drawEllipse(-2 + kx * 0.3, 0, 15 + Math.abs(s) * 0.12, 19).endFill(); g.lineStyle(1, shade(k.uni, 0.75), 0.7).moveTo(-2, -12).lineTo(-2, 12).moveTo(-12, -6).quadraticCurveTo(0, -4 + s * 0.06, 11, -8).lineStyle(0); }
  else g.beginFill(shade(k.pants, 0.95)).drawEllipse(-3, 0, 11.5, 16).endFill();
}
// posición de cada zona herida en coordenadas del tronco (cm; x adelante, y a la derecha)
const WOUND = { armL: [14, -25], armR: [14, 25], legL: [24, -12], legR: [24, 12], thorax: [7, -3], stomach: [2, 5], head: [8, 0] };

// brazo estirado, en planta (cm): hasta aquí llega la mano; el hombro adelanta un poco antes de llegar al tope
const SHOULDER = { at4: [-20, 14.2], rpg: [-38, 14.2] }, HANDS2 = /^(bandage|aid|treat|extract|drag|switch|mortar|throw)$/; // dónde queda el origen del arma para que el tubo descanse en el hombro
const ARM = 53, SHO = 6, REACH = ARM + SHO, SH = [[4, 18], [4, -18]];
const STOW = [13, 13, -1.05, 0.5]; // arma recogida: x, y, giro y escorzo
// un cuerpo tendido se dibuja a esta escala: a tamaño real (1,80 m de largo) parecía mucho mayor que alguien de pie, al que se le ven solo los hombros
export const LIE = 0.84;
export class Rig {
  // tubos AT4 que lleva a la espalda ahora mismo
  tubes(n) { if ((this.k.tubesN ?? this.k.tubes ?? 0) === n) return; this.k.tubesN = n; drawTorso(this.torso, this.k, this.gunId); }
  // casco y portaplacas que lleva ahora mismo: quien se los quita se queda sin ellos, y a quien se los dan se le ven
  wear(h, v) { const k = this.k; h = h ? 1 : 0; v = v ? 1 : 0; if ((k.wearH ?? (k.head === 'helmet' ? 1 : 0)) !== h) { k.wearH = h; drawHead(this.head, k); if (this.nv) this.nv.visible = !!h; } if ((k.wearV ?? (k.civ ? 0 : 1)) !== v) { k.wearV = v; drawTorso(this.torso, k, this.gunId); } }
  // mortero a la espalda
  load(v) { if ((this.k.mort || 0) === v) return; this.k.mort = v; drawTorso(this.torso, this.k, this.gunId); }
  constructor(kit, gunId) {
    this.lowT = 0; this.emberT = 0; this.S = {}; this.twist = 0;
    this.k = kit; this.gunId = gunId;
    this.root = new PX.Container(); this.root.scale.set(0.01);
    this.shadow = new PX.Graphics(); // silueta en el suelo (shade.js), en metros
    this.legs = new PX.Graphics(); this.waist = new PX.Graphics(); this.upper = new PX.Container(); this.torso = new PX.Graphics(); this.arms = new PX.Graphics(); this.armsL = new PX.Graphics(); // la izquierda, cuando trabaja por debajo del arma
   
    this.gun = new PX.Container(); this.gunG = new PX.Graphics(); this.magG = new PX.Graphics(); this.boltG = new PX.Graphics(); this.glG = new PX.Graphics(); this.gun.addChild(this.magG, this.glG, this.gunG, this.boltG); this.head = new PX.Graphics();
    this.fxG = new PX.Graphics();
    this.ovS = new PX.Graphics(); this.layers(false);
    this.root.addChild(this.legs, this.waist, this.upper);
    drawTorso(this.torso, kit, gunId); drawHead(this.head, kit); this.buildGun(gunId); if (kit.head === 'helmet' && kit.headset) { this.nv = new PX.Graphics(); this.nvK = 0; drawNvg(this.nv, 0); this.head.addChild(this.nv); }
    this.legAng = 0; this.ph = 0; this.flinch = 0; this.deadT = -1; this.ads = 0; this.sprint = 0; this.crouch = 0;
  }
  // orden del tronco: con el arma en alto, la cabeza queda debajo de ella y de los brazos (ovS: la sombra que el arma les echa)
  layers(up) { this.ovZ = up; this.upper.addChild(...(up ? [this.torso, this.head, this.ovS, this.armsL, this.gun, this.arms, this.fxG] : [this.torso, this.ovS, this.armsL, this.gun, this.arms, this.head, this.fxG])); }
  // supresor en la boca del cañón. Mientras se enrosca se le ve girar por la raya que lleva pintada. wear: lo quemado que está
  setSil(on, wear = 0) {
    const key = on ? this.gunId + (wear >= 1 ? 'x' : wear > 0.4 ? 'q' : '') : ''; if (key === this.silK) return; this.silK = key; const g = this.silG || (this.silG = new PX.Graphics()); if (!g.parent) { this.gun.addChildAt(g, 0); this.silM = new PX.Graphics(); g.addChild(this.silM); } g.clear(); this.silM.clear(); this.canAt = null; if (!on) return; const G = GUNS[this.gunId], P = G.pistol, L = P ? 40 : G.len, n = P ? 13 : this.gunId === 'mk14' ? 20 : 17, r = P ? 1.7 : 2.1, c = wear >= 1 ? [0x070606, 0x1c1817, 0x2b2422] : wear > 0.4 ? [0x0c0b0b, 0x2b2320, 0x4a3a30] : [0x0c0d0e, 0x2a2d30, 0x43474b]; this.canAt = { n, r, L };
    g.beginFill(c[0]).drawRoundedRect(L - 3.5, -r, n + 2, r * 2, 0.9).endFill().beginFill(c[1]).drawRoundedRect(L - 3, -r + 0.45, n + 1.1, r * 2 - 0.9, 0.7).endFill().beginFill(c[2]).drawRect(L - 2.6, -r + 0.8, n, 0.8).endFill(); g.beginFill(c[0]); for (const x of P ? [0.4] : [1.2, 5, 8, 11]) g.drawRect(L + x, -r, 0.45, r * 2); g.drawRect(L + n - 2, -0.7, 0.6, 1.4).endFill(); if (wear >= 1) { /* hinchado, teñido por el calor, con la raja a lo largo y la boca desgarrada */ g.clear(); const E = [L - 3.5, -r, L + 1, -r, L + n * 0.33, -r - 0.75, L + n * 0.6, -r - 0.15, L + n - 2, -r + 0.1, L + n - 1.2, -r + 1, L + n - 2.4, 0.2, L + n - 0.9, r - 0.6, L + n - 2.6, r + 0.2, L + n * 0.6, r + 0.2, L + n * 0.33, r + 0.7, L + 1, r, L - 3.5, r]; g.beginFill(0x0a0a0a).drawPolygon(E).endFill(); for (const [a, b, c0] of [[-2.8, 0.06, 0x3a3d40], [0.06, 0.2, 0x5b5548], [0.2, 0.32, 0x50423b], [0.32, 0.55, 0x3f3a46], [0.55, 0.76, 0x35414c], [0.76, 0.88, 0x3a3532]]) { const x0 = a < 0 ? L + a : L + n * a, x1 = L + n * b, m = r - 0.5 + (a > 0.1 && a < 0.5 ? 0.5 : 0); g.beginFill(c0).drawRect(x0, -m, x1 - x0, m * 2).endFill(); } g.beginFill(0x030303).drawPolygon([L + n * 0.16, -0.3, L + n * 0.36, -0.95, L + n * 0.56, -0.5, L + n * 0.82, 0.8, L + n * 0.54, 0.35, L + n * 0.34, 0.5]).endFill(); }
    this.silM.beginFill(0xd8dcd6, 0.85).drawRect(L + n * 0.2, -0.3, n * 0.5, 0.6).endFill(); this.silM.visible = false;
  }
  // láser y linterna infrarrojos en los raíles
  setIr(b) { const key = b ? this.gunId + b : ''; if (key === this.irK) return; this.irK = key; const g = this.irG || (this.irG = new PX.Graphics()); if (!g.parent) this.gun.addChild(g); g.clear(); if (!b) return; const L = GUNS[this.gunId].len; if (b & 1) g.beginFill(0x1c170e).drawRoundedRect(L * 0.6, -2.1, 11, 4.2, 0.9).endFill().beginFill(0x8a7855).drawRoundedRect(L * 0.6 + 0.4, -1.7, 10.2, 3.4, 0.7).endFill().beginFill(0x1a1b1c).drawCircle(L * 0.6 + 3, 0, 0.9).drawRect(L * 0.6 + 10.2, -1.5, 0.9, 1.3).drawRect(L * 0.6 + 10.2, 0.3, 0.9, 1.1).endFill(); if (b & 2) g.beginFill(0x0b0c0d).drawRoundedRect(L * 0.57, -4.6, 10, 2.3, 0.8).drawRoundedRect(L * 0.57 + 8, -4.95, 4, 3, 0.7).endFill().beginFill(0x33373a).drawRect(L * 0.57 + 1, -4.1, 7, 0.6).endFill(); }
  // un punto del arma (cm, en su propio dibujo) en el mundo (m)
  gunPoint(x, y) { const u = this.gun, U = this.upper, z = this.root.scale.x, c = Math.cos(u.rotation), s = Math.sin(u.rotation), X = x * u.scale.x, Y = y * u.scale.y, a = (u.position.x + X * c - Y * s) * U.scale.x, b = (u.position.y + X * s + Y * c) * U.scale.y, C = Math.cos(U.rotation), S = Math.sin(U.rotation); return [this.root.position.x + (U.position.x + a * C - b * S) * z, this.root.position.y + (U.position.y + a * S + b * C) * z]; }
  setGun(id) { if (id !== this.gunId) { this.gunId = id; this.buildGun(id); } }
  // el arma y, aparte, lo que se mueve al recargar: cargador, caja y tapa, cerrojo y tubo del M203
  buildGun(id) {
    const own = FAMILY[id] || BELT[id]; drawGun(this.gunG, id, false, !!own); if (this.belt) { this.belt.root.destroy({ children: true }); this.belt = null; } this.magG.visible = false; this.boltG.clear(); this.glG.clear(); this.glG.position.set(0, 0);
    if (FAMILY[id] === 'belt') { this.belt = new BeltParts(id); this.gun.addChildAt(this.belt.root, 3); } else if (own && id !== 'm1014') this.magAt = drawMag(this.magG, id);
    if (id === 'm4gl') { this.glG.beginFill(0x141518).drawRoundedRect(43, -3.3, 27, 6.6, 1.2).endFill().beginFill(0x34373c).drawRoundedRect(43.6, -2.8, 25.6, 5.6, 1).endFill().beginFill(0x4b4f55).drawRect(45, -2.2, 23.6, 1).endFill().beginFill(0x0b0b0c).drawRect(69, -2.3, 1.7, 4.6).endFill(); }
    const F = FAMILY[id]; if (F === 'ak') this.boltG.beginFill(0x0e0e0e).drawRoundedRect(GUNS[id].mag[0] + 3.6, 2, 2, 3, 0.6).endFill(); else if (F === 'pist') this.boltG.beginFill(0x3a3d41).drawRoundedRect(22.4, -1.5, 18, 3, 0.8).endFill().beginFill(0x17181a).drawRect(30, -1.1, 4, 1.6).endFill(); else if (F === 'ar' || F === 'shell') this.boltG.beginFill(0x55585b).drawRect(id === 'm1014' ? 36 : 33, -2.2, 3.4, 1.4).endFill(); this.gunPose(null);
  }
  gunPose(o, hide) { if (this.belt) this.belt.pose(o); else if (this.magAt && this.gunId !== 'm1014') { const m = o ? o.mag : { on: this.gunId !== 'g19', x: 0, y: 0, r: 0 }; this.magG.visible = !!FAMILY[this.gunId] && m.on && !hide; this.magG.position.set(this.magAt[0] + m.x, this.magAt[1] + m.y); this.magG.rotation = m.r; } this.boltG.position.x = o ? -(o.bolt || o.slide || 0) : 0; this.glG.position.x = o && o.tube ? o.tube : 0; }
  // a: { x, y, aim, vx, vy, crouch, ads, sprint, reload (0..1 o -1), empty, recoil, dead, dt,
  //      act: { type, t (0..1), part, ... } | null, low (arma en bajo/patrulla), stow (recogida contra el pecho, a bordo), look (giro de la cabeza), blind (fuego a ciegas), hurt (zona herida) }
  update(a) {
    const dt = a.dt, k = this.k, G = GUNS[this.gunId], act = a.act;
    this.root.position.set(a.x, a.y);
    if (a.dead) return this.updateDead(a);
    const sp = Math.hypot(a.vx, a.vy); if (a.down || this.dnT > 0) { this.updateDown(a, sp); if (this.dnT > 0) return; }
    const heft = HEFT[this.gunId] || 22; this.ads = clamp(spring(this.S, 'ads', a.ads ? 1 : 0, heft * 0.62, 0.78, dt), -0.05, 1.08); this.sprint = clamp(spring(this.S, 'spr', a.sprint ? 1 : 0, heft * 0.5, 0.8, dt), 0, 1.06); this.crouch = clamp(spring(this.S, 'cr', a.crouch || (act && KNEEL.test(act.type)) ? 1 : 0, 13, 0.8, dt), 0, 1.08);
    const wantLow = (a.low || (act && (act.type === 'smoke' || act.type === 'chat' || act.type === 'drag'))) && !a.ads ? 1 : 0;
    this.lowT = lerp(this.lowT, a.stow ? 0 : wantLow, Math.min(1, dt * 6)); this.stow = lerp(this.stow || 0, a.stow ? 1 : 0, Math.min(1, dt * 9)); this.look = lerp(this.look || 0, a.look || 0, Math.min(1, dt * 9));
    const moveAng = sp > 0.15 ? Math.atan2(a.vy, a.vx) : a.aim;
    let la = moveAng; const rev = Math.abs(angDiff(moveAng, a.aim)) > 2.0 ? -1 : 1; if (rev < 0) la = moveAng + Math.PI; // retroceder sin girar las piernas
    // inclinado y quieto, los pies no giran con la mirada: aguantan hasta que la cintura no da más y entonces dan un paso
    const lnx = (a.leanX || 0) * 100, lny = (a.leanY || 0) * 100, ln = Math.hypot(lnx, lny); let step = 0;
    if (ln > 3 && sp < 0.15) { const df = Math.abs(angDiff(a.aim, this.legAng)); if (df > 0.95) this.turnT = true; else if (df < 0.2) this.turnT = false; if (this.turnT) { this.legAng += clamp(angDiff(a.aim, this.legAng), -dt * 5.5, dt * 5.5); this.ph += dt * 11; step = 5; } }
    else { this.turnT = false; const to = a.aim + clamp(angDiff(la, a.aim), -0.85, 0.85); this.legAng += angDiff(sp > 0.15 ? to : la, this.legAng) * (1 - Math.exp(-dt * 11)); } /* la cadera no gira más de unos 50° respecto al pecho: de lado se camina cruzando los pies */
    this.stepDir = sp > 0.15 ? angDiff(la, this.legAng) : (this.stepDir || 0) * Math.exp(-dt * 8);
    const lc = Math.cos(this.legAng), ls = Math.sin(this.legAng), lnl = [(lnx * lc + lny * ls) / 42, (-lnx * ls + lny * lc) / 42];
    const low = this.crouch > 0.5, run = a.sprint ? 1 : 0; this.run = lerp(this.run || 0, run, Math.min(1, dt * 6)); this.ph += rev * sp * dt * 6.28318 / (a.stp ? a.stp.l * 2 : cycle(sp, low, run)); if (a.stp) { const q = rev * ((a.stp.f > 0 ? 0 : 0.5) + a.stp.u * 0.5) * 6.28318; this.ph += angDiff(q, this.ph) * Math.min(1, dt * 9); } /* el pie toca el suelo cuando suena la pisada, también cojeando */ const amp = Math.max(step, spring(this.S, 'amp', reachOf(sp, low, run) * (a.stp ? clamp(a.stp.l * 2 / cycle(sp, low, run), 0.8, 1.35) : 1), 16, 1, dt));
    const kick = act && act.type === 'kick' ? act.t : 0, vlt = act && act.type === 'vault' ? Math.sin(Math.min(1, act.t) * Math.PI) : 0; this.stride = foot(this.ph / 6.28318, this.run)[0] * amp; this.amp = amp;
    this.seat = a.sit ? 1 : 0; if (this.seat) { this.legAng = a.sit.look; this.legs.rotation = this.legAng; drawSeat(this.legs, k); } else if (a.back && act && act.type === 'smoke') { this.legAng = a.aim; this.legs.rotation = a.aim; drawLean(this.legs, k); } else this.legs.rotation = this.legAng, drawLegs(this.legs, k, this.ph, vlt ? 26 * vlt : amp, low, kick || vlt * 0.6 || (a.board ? a.board.step : 0), lnl, a.limp || 0, this.run, this.stepDir);
    { const z = a.board ? 1 + Math.min(1.6, a.board.lift) * 0.05 : 1 + vlt * 0.11, b = this.bkT = lerp(this.bkT || 0, a.back || 0, Math.min(1, dt * 4)); this.root.scale.set(0.01 * z); this.legs.position.set(0, 0); } // subido a algo se ve un poco mayor; recostado, los pies por delante
    const S = this.S; this.flinch = spring(S, 'fl', 0, 15, 0.42, dt);
    // el arma va donde se apunta; los hombros llegan un poco después y la cabeza, un poco antes. Al girar deprisa el tronco se retuerce
    const wv = this.aimP === undefined || dt < 1e-4 ? 0 : clamp(angDiff(a.aim, this.aimP) / dt, -14, 14); this.aimP = a.aim; const turn = spring(S, 'tw', clamp(wv * 0.052, -0.34, 0.34), 13, 0.72, dt), gait = clamp(sp / 2.6, 0, 1.25);
    // cadera y hombros giran al contrario en cada paso; al arrancar el cuerpo se vence hacia delante y al frenar, hacia atrás
    const sway = -Math.cos(this.ph) * (0.055 + this.sprint * 0.085) * gait * (1 - this.ads * 0.75), vx0 = this.vxP ?? a.vx, vy0 = this.vyP ?? a.vy; this.vxP = a.vx; this.vyP = a.vy; const inv = dt > 1e-4 ? 1 / dt : 0, leanX = spring(S, 'lx', clamp((a.vx - vx0) * inv * 0.42 + a.vx * 0.85, -8, 8), 9, 0.62, dt), leanY = spring(S, 'ly', clamp((a.vy - vy0) * inv * 0.42 + a.vy * 0.85, -8, 8), 9, 0.62, dt);
    this.twist = clamp(turn - sway * 0.9, -0.42, 0.42); this.idT = (this.idT || Math.random() * 50) + dt;
    this.upper.rotation = a.aim + sway * 0.35 + this.flinch * 0.5 + (kick ? -Math.sin(kick * Math.PI) * 0.15 : 0);
    this.upper.scale.set(1 - this.crouch * 0.07);
    { const still = 1 - Math.min(1, gait * 3), t = this.idT, side = Math.sin(this.ph) * 1.5 * gait, ix = (Math.sin(t * 0.61) + 0.6 * Math.sin(t * 0.37 + 2)) * 0.55 * still, iy = (Math.sin(t * 0.47 + 1) + 0.5 * Math.sin(t * 0.83)) * 0.7 * still; this.upper.position.set(this.crouch * 5 - (kick ? Math.sin(kick * Math.PI) * 5 : 0) + leanX - ls * side + ix, leanY + lc * side + iy); } if (this.bkT > 0.01) { this.upper.position.x -= Math.cos(a.aim) * 5 * this.bkT; this.upper.position.y -= Math.sin(a.aim) * 5 * this.bkT; } if (this.seat) { this.upper.position.set(-Math.cos(a.sit.look) * 8, -Math.sin(a.sit.look) * 8); this.upper.scale.set(0.9); } // la espalda contra la pared
    if (a.board) { this.upper.position.x += Math.cos(a.aim) * a.board.lean; this.upper.position.y += Math.sin(a.aim) * a.board.lean; }
    // inclinado: pies plantados, la cadera cede un poco y el tronco se vuelca desde ella. Desde arriba se ve el costado:
    // una sola silueta de la cadera a las costillas; la cadera mira a donde los pies y los hombros a donde el arma
    const wg = this.waist; wg.clear(); let hlx = 0, hly = 0, glx = 0, gly = 0;
    if (ln > 0.5) {
      const ca = Math.cos(a.aim), sa = Math.sin(a.aim), fw = lnx * ca + lny * sa, sd = -lnx * sa + lny * ca, q = Math.min(1, ln / 42), sc = 1 - this.crouch * 0.07;
      const px = lnx * 0.14, py = lny * 0.14, ux = this.upper.x + lnx * 0.56, uy = this.upper.y + lny * 0.56; this.upper.position.set(ux, uy);
      // el pecho, volcado, se ve en escorzo en el sentido de la inclinación
      this.upper.scale.set(sc * (1 - 0.12 * Math.abs(fw) / 42), sc * (1 - 0.2 * Math.abs(sd) / 42));
      hlx = fw * 0.36; hly = sd * 0.36; glx = fw * 0.2; gly = sd * 0.2;
      const el = (x, y, rx, ry, r) => { const o = [], c = Math.cos(r), s = Math.sin(r); for (let i = 0; i < 20; i++) { const t = i / 20 * 6.28318, ex = Math.cos(t) * rx, ey = Math.sin(t) * ry; o.push([x + ex * c - ey * s, y + ex * s + ey * c]); } return o; };
      const at = (t, d) => { const r = this.legAng + angDiff(a.aim, this.legAng) * t; return el(px + (ux - px) * t, py + (uy - py) * t, 10.5 + t * 1.5 - d, 14.5 + t * 4.5 - d, r); };
      const shape = (t0, t1, d, col, al = 1) => wg.beginFill(col, al).drawPolygon(hull(at(t0, d).concat(at(t1, d))).flat()).endFill();
      const ves = k.vest ?? k.uni;
      shape(0, 1, -1, shade(k.uni, 0.6)); shape(0, 1, 0.6, shade(k.uni, 0.86));      // camisa
      shape(0, 0.1, 0, shade(k.pants, 0.55)); shape(0, 0.02, 1.2, shade(k.pants, 0.9)); // cinturón y cadera
      shape(0.5, 1, -0.6, shade(ves, 0.55)); shape(0.56, 1, 0.8, shade(ves, 0.84));     // faldón del chaleco
      shape(0.1, 0.95, 7.5, 0xffffff, 0.06 * q);
    }
    const fx = this.fxG; fx.clear(); this.gun.scale.set(1, 1); this.upperTwist = 0;
    // bajo el fuego se encoge entre los hombros; tras correr, el pecho sube y baja; cojeando, el cuerpo cae hacia la pierna buena
    this.hun = lerp(this.hun || 0, clamp(((a.supp || 0) - 0.22) * 1.5, 0, 1), Math.min(1, dt * 6)); this.wd = clamp((this.wd || 0) + (a.sprint ? dt * 0.07 : -dt * 0.09), 0, 1); this.bt = (this.bt || 0) + dt * (2.2 + this.wd * 5);
    { const br = Math.sin(this.bt) * (0.004 + this.wd * 0.022), q = 1 - this.hun * 0.055; this.upper.scale.x *= q * (1 + br); this.upper.scale.y *= q * (1 + br * 1.3); if (a.limp && sp > 0.3) { const u = Math.max(0, -Math.sin(this.ph) * a.limp) * 3.2; this.upper.position.x += Math.sin(this.legAng) * u * a.limp; this.upper.position.y -= Math.cos(this.legAng) * u * a.limp; } }
    // arma
    let gx = 2 - this.ads * 1 + this.sprint * 1, gy = 5 - this.ads * 3.5 + this.sprint * 6, gr = -this.sprint * 0.85, rec = a.recoil || 0;
    if (G.pistol) { gx = 0; gy = 0; gr = -this.sprint * 0.6; }
    // corriendo, el arma va pegada al pecho, cruzada y con el cañón algo caído (en planta se ve más corta)
    this.gun.scale.x = 1 - this.sprint * 0.2;
    // en bajo (patrulla, charla): cañón hacia abajo y cruzado
    // el lanzacohetes va al hombro derecho, con el tubo junto a la cabeza y la mitad por detrás; solo baja para correr, recargar o guardarlo
    { const B = SHOULDER[this.gunId], want = B && !a.stow && !(a.reload >= 0) && !(act && HANDS2.test(act.type)) && !(this.gk > 0.3 && this.gm !== 'one' && this.gm !== 'low') ? 1 - this.sprint : 0; this.sh = lerp(this.sh || 0, want, Math.min(1, dt * 7)); if (!B) this.sh = 0; if (this.sh > 0.001) { const w = this.sh; gx = lerp(gx, B[0], w); gy = lerp(gy, B[1], w); gr = lerp(gr, 0, w); } }
    const lw = this.lowT * (1 - this.sh); gr += lw * 0.62; gx -= lw * 3; gy += lw * 4;
    // a ciegas: el arma en alto, por encima de la cabeza y más cerca de la cámara; la cabeza, encogida entre los brazos
    this.ov = lerp(this.ov || 0, Math.max(a.over || 0, a.blind ? 1 : 0), Math.min(1, dt * 12)); { const w = this.ov, t = w > 0.45; if (t !== !!this.ovZ && this.head.parent === this.upper) this.layers(t); if (w > 0.01) { gx = lerp(gx, G.pistol ? 2 : -13, w); gy = lerp(gy, 0.5, w); gr = lerp(gr, Math.sin(this.bt * 0.9) * 0.03, w) + rec * w * (Math.random() - 0.5) * 0.16; this.gun.scale.set(this.gun.scale.x * (1 + 0.2 * w), 1 + 0.2 * w); this.upper.scale.x *= 1 - 0.06 * w; } }
    // a bordo: vertical contra el pecho, con el cañón cruzado hacia abajo (en planta queda muy corta)
    if (this.stow > 0.01) { const w = this.stow; gx = lerp(gx, STOW[0], w); gy = lerp(gy, STOW[1], w); gr = lerp(gr, STOW[2], w); this.gun.scale.x *= lerp(1, STOW[3], w); }
    // contra la pared: se encoge hacia el hombro y, si no cabe, el cañón sube y en planta casi no se ve de largo
    { const rl = a.reload >= 0 ? 0.35 : 1, k = (a.wall || 0) * (1 - this.stow) * (1 - this.sprint) * rl, tk = (a.tuck || 0) * (1 - k) * (1 - this.sprint) * rl; gx -= tk * (G.pistol ? 9 : 7); if (k > 0.01) { const e = k * k * (3 - 2 * k); gx = lerp(gx, G.pistol ? 3 : 9, e); gy = lerp(gy, G.pistol ? 3 : 7, e); gr = lerp(gr, -0.3, e); this.gun.scale.set(this.gun.scale.x * lerp(1, 0.4, e), this.gun.scale.y * lerp(1, 1.1, e)); } }
    gx -= rec * 4.5; gr += (Math.random() - 0.5) * rec * 0.06;
    let sup = [G.sup[0], G.sup[1]], grip = [G.grip[0], G.grip[1]], pose = null;
    // con el M203 en uso, la mano de apoyo pasa al gatillo del lanzagranadas (bajo el guardamanos)
    if (a.gl) sup = [50, -4.5]; if (this.ov > 0.01 && !G.pistol) sup = lerp2(sup, [Math.min(sup[0], 41), sup[1]], this.ov); // en alto, la mano de apoyo se acerca
    const head = [2 + this.ads * 1.5, this.ads * 2.2]; let headRot = this.ads * 0.12; if (this.sh > 0) { head[1] += this.sh * (this.ads * 0.6 - 1.4); headRot += this.sh * (0.06 + this.ads * 0.1); } // la mejilla contra el tubo
    let muz = 0; if (this.silG) { this.silG.position.x = 0; this.silG.visible = true; this.silM.visible = false; if (this.canAt) this.canAt.move = 0; }
    let freeL = null, freeR = null; // manos libres (local del tronco) que sustituyen a las del arma
    this.under = !a.mountHands && this.gunId !== 'rpg' && this.gunId !== 'at4' && (a.reload >= 0 || (act && act.type === 'magchk') || (!!a.gl && !act));
    if (a.reload >= 0 && !a.mountHands) {
      const t = Math.min(1, a.reload), pouch = [7 - gx, -13 - gy];
      if (a.gl) { // M203: el tubo corre hacia delante, sale la vaina, entra la granada y se cierra
        const tb = [58, -5], fw = [68, -5]; pose = { mag: { on: true, x: 0, y: 0, r: 0 }, bolt: 0, tube: kf(t, [[0, 0], [0.08, 0], [0.18, 11], [0.74, 11], [0.84, 0]]) }; sup = kf(t, [[0, [50, -4.5]], [0.08, tb], [0.18, fw], [0.38, pouch], [0.45, pouch], [0.58, [49, -10]], [0.66, [49, -4.5]], [0.74, fw], [0.84, tb], [1, [50, -4.5]]]); gr += kf(t, [[0, 0], [0.12, 0.12], [0.7, 0.12], [1, 0]]); gx -= kf(t, [[0, 0], [0.12, 3], [0.8, 3], [1, 0]]); if (t > 0.42 && t < 0.66) pose.shell = [sup[0] + 1, sup[1]];
      } else { pose = gunWork(this.gunId, t, a.empty, G, pouch, a.fast, a.fum); if (pose.look) { head[1] += pose.look * 2.6; headRot += pose.look * 0.16; } if (pose.tw) this.upperTwist += pose.tw; sup = pose.l; grip = pose.r; gr += pose.rot; gx += pose.dx; gy += pose.dy; }
      head[1] += 1.5 * Math.sin(Math.min(1, t * 4) * Math.PI / 2) * (t < 0.85 ? 1 : (1 - t) / 0.15); headRot += 0.18 * (t < 0.1 ? t * 10 : t < 0.75 ? 1 : Math.max(0, 1 - (t - 0.75) * 8)); // mira el arma mientras tiene las manos ocupadas
    }
    if (act && act.type === 'magchk' && !(a.reload >= 0) && !a.mountHands) { pose = checkPose(this.gunId, Math.min(1, act.t), G); sup = pose.l; grip = pose.r; gr += pose.rot; gx += pose.dx; gy += pose.dy; head[1] += pose.look * 3; headRot += pose.look * 0.24; }
    this.gunPose(pose, this.gunId === 'rpg' && a.reload < 0 && a.spent);
    // ---- acciones con las manos
    const sling = () => { gx = 3; gy = 9; gr = 0.32; this.gun.scale.set(0.42, 1); }; // fusil colgado (escorzo: cuelga vertical)
    // gestos (render/gestures.js): las manos pasan de una cosa a otra en un par de décimas, sin saltos
    const D = act && DRAW[act.type]; let ge = null; if ((D ? act : null) !== this.gA) { this.gA = D ? act : null; this.gS = 0; if (this.hands && !a.mountHands) { this.h0 = this.hands; this.handT = 0; } } if (D) { this.gS += dt; ge = D({ t: act.t, s: this.gS, fx, k, G }); this.gm = ge.g; } this.gk = lerp(this.gk || 0, ge ? 1 : 0, Math.min(1, dt * 10));
    if (this.gk > 0.01 && !this.stow) { const q = this.gk; if (this.gm === 'hang') { gx = lerp(gx, 3, q); gy = lerp(gy, 9, q); gr = lerp(gr, 0.32, q); this.gun.scale.x *= lerp(1, 0.42, q); } else if (this.gm === 'low') { gr += 0.62 * q; gx -= 3 * q; gy += 4 * q; } else if (this.gm === 'one') { gr += 0.24 * q; gy += 3 * q; } else if (this.gm === 'chest') { gx = lerp(gx, 10, q); gy = lerp(gy, 15, q); gr = lerp(gr, -1.36, q); this.gun.scale.x *= lerp(1, 0.42, q); } else if (this.gm === 'left') { gr += 0.5 * q; gy += 4 * q; } }
    if (ge) { freeL = ge.l || null; freeR = ge.r || null; if (ge.h) { head[0] += ge.h[0]; head[1] += ge.h[1]; headRot += ge.h[2]; } if (ge.w) this.upperTwist += ge.w; if (ge.up) this.upper.scale.set(this.upper.scale.x * ge.up, this.upper.scale.y * ge.up); if (ge.f) { this.upper.position.x += Math.cos(a.aim) * ge.f * this.gk; this.upper.position.y += Math.sin(a.aim) * ge.f * this.gk; } }
    head[0] -= this.hun * 3 + this.ov * 5; headRot += this.ov * 0.1;
    if (act && !D) {
      const t = act.t;
      if (act.type === 'bandage') {
        sling();
        const W = WOUND[act.part] || WOUND.thorax, om = t * 14, r = 6.5 * (t < 0.85 ? 1 : (1 - t) / 0.15);
        const wrap = [W[0] + Math.cos(om) * r, W[1] + Math.sin(om) * r * 0.7], hold = [W[0] - 3, W[1] + (W[1] > 0 ? -5 : 5)];
        if (act.part === 'armL') { freeL = [26, -27]; freeR = wrap; } else if (act.part === 'armR') { freeR = [26, 27]; freeL = wrap; } else { freeL = hold; freeR = wrap; }
        head[0] += W[0] * 0.12; head[1] += W[1] * 0.12; headRot = Math.atan2(W[1], W[0] + 20) * 0.4;
        const band = clamp(t * 1.2, 0, 1); // venda que crece en la herida
        fx.beginFill(0xe8e4da, 0.35 + band * 0.6).drawRoundedRect(W[0] - 6, W[1] - 4.5, 12 * band + 1, 9, 3).endFill(); fx.beginFill(0xb03a2a, 0.25 * (1 - band)).drawCircle(W[0], W[1], 3).endFill();
        if (t < 0.85) fx.beginFill(0xf2efe8).drawRoundedRect(wrap[0] - 3, wrap[1] - 2.5, 6, 5, 2).endFill();
      } else if (act.type === 'aid') { // vendando a un compañero tendido delante
        sling(); const W = [34, 0], om = t * 13, r = 7 * (t < 0.85 ? 1 : (1 - t) / 0.15);
        freeR = [W[0] + Math.cos(om) * r, W[1] + Math.sin(om) * r]; freeL = [W[0] - 2, W[1] - 7]; head[0] += 4;
        if (t < 0.85) fx.beginFill(0xf2efe8).drawRoundedRect(freeR[0] - 3, freeR[1] - 2.5, 6, 5, 2).endFill();
      } else if (act.type === 'door') { const u = Math.sin(Math.min(1, t * 1.6) * Math.PI); freeL = lerp2(G.sup, [50, -6], u); gr += u * 0.25; gy += u * 3; }
      else if (act.type === 'canon' || act.type === 'canoff') {
        // el arma se recoge, con el cañón delante y algo abierto a la derecha, para que el brazo no lo tape; la mano izquierda va a la bolsa del costado, trae el supresor, lo enrosca en tres giros
        // de muñeca (soltando y volviendo a coger) y tira de él para ver que no se mueve. Quitarlo es la misma película hacia atrás
        const u = act.type === 'canon' ? t : 1 - t, C = canStep(u), P = G.pistol, L = P ? 40 : G.len, n = this.canAt ? this.canAt.n : 17, q = ease(clamp(u / CANT.arm, 0, 1)) * (1 - ease(clamp((u - CANT.end) / (1 - CANT.end), 0, 1))), pull = u > CANT.s1 && u < CANT.end ? Math.sin((u - CANT.s1) / (CANT.end - CANT.s1) * Math.PI) : 0;
        gx = lerp(gx, P ? -6 : -19 - (L - 84) * 0.7, q); gy = lerp(gy, P ? 5 : 5, q); gr = lerp(gr, P ? 0.2 : 0.16, q); this.gun.scale.x *= lerp(1, P ? 1 : 0.8, q); muz = 1; head[0] += 1.5 * q; head[1] += 1.5 * q; headRot += 0.16 * q;
        const sx = this.gun.scale.x, cg = Math.cos(gr), sg = Math.sin(gr), M = (x, y) => [gx + x * sx * cg - y * sg, gy + x * sx * sg + y * cg], bag = [1, -23], up = [7, -28], off = C.off * 4.5 + (u < CANT.s0 ? 1.2 : 0), hand = M(L + off + n * 0.55 - pull * 1.2, C.tw * 2.4 - 0.6); const s = this.silG;
        if (u < CANT.bag) { freeL = lerp2(M(G.sup[0], G.sup[1]), bag, ease(clamp((u - 0.02) / (CANT.bag - 0.02), 0, 1))); if (s) s.visible = false; }
        else if (C.in > 0) { const e = ease(1 - C.in), p = lerp2(lerp2(bag, up, Math.sin(Math.min(1, e * 1.6) * Math.PI / 2)), hand, e), r = lerp(-1.5, gr, e), c = Math.cos(r), k = Math.sin(r), h = n * sx * 0.55; freeL = p; if (s) s.visible = false; for (const [w, col, y0] of [[2.1, 0x0c0d0e, 0], [1.5, 0x2a2d30, 0], [0.4, 0x5b6063, -0.8]]) fx.beginFill(col).drawPolygon([p[0] - c * h + k * (w - y0), p[1] - k * h - c * (w - y0), p[0] + c * h + k * (w - y0), p[1] + k * h - c * (w - y0), p[0] + c * h - k * (w + y0), p[1] + k * h + c * (w + y0), p[0] - c * h - k * (w + y0), p[1] - k * h + c * (w + y0)]).endFill(); }
        else if (u < CANT.end) { freeL = hand; if (s) { s.position.x = off; const m = this.silM; m.position.y = Math.cos(C.turn * 1.5) * 1.6; m.visible = C.off > 0 && Math.sin(C.turn * 1.5) > -0.1; } } else freeL = lerp2(hand, M(G.sup[0], G.sup[1]), ease((u - CANT.end) / (1 - CANT.end))); if (this.canAt) this.canAt.move = 1;
      }
      else if (act.type === 'glswap') { const u = Math.sin(t * Math.PI); gr += u * 0.12; gy += u * 2.5; }
      else if (act.type === 'switch') { const u = Math.sin(t * Math.PI); gr += u * 1.1; gx -= u * 8; gy += u * 10; this.gun.scale.set(1 - u * 0.45, 1); }
      else if (act.type === 'smoke') {
        // calada: la mano sube a la boca, se queda, baja despacio, suelta el humo con la cabeza algo atrás y sacude la ceniza. El otro brazo, cruzado
        // bajo el pecho, sujeta el codo; el fusil cuelga de la correa. El tronco no se mueve: solo respira
        const c = (act.cyc || 0) % 1, S = (p, q) => ease(clamp((c - p) / (q - p), 0, 1)), up = S(0.02, 0.15) * (1 - S(0.3, 0.46)), out = S(0.42, 0.5) * (1 - S(0.62, 0.74)), ash = c > 0.82 && c < 0.9 ? Math.sin((c - 0.82) / 0.08 * 9.42) : 0, look = Math.sin((this.smT = (this.smT || a.x * 7) + dt * 0.23)) * 0.35; sling();
        freeL = lerp2([25 + ash * 0.6, -15 + ash], [15.5, -3.2], up); freeR = [15, -9]; head[0] += up * 1.2 - out * 1.6; headRot = look * (1 - up) + up * 0.05;
        const drag = S(0.13, 0.17) * (1 - S(0.27, 0.31)), an = lerp(-0.5, 0.05, up), px = freeL[0] + 3.4 * Math.cos(an), py = freeL[1] + 3.4 * Math.sin(an), qx = px + 6 * Math.cos(an), qy = py + 6 * Math.sin(an); this.emberT += dt; const glow = 0.5 + drag * 0.5 + Math.sin(this.emberT * 9) * 0.04;
        fx.lineStyle(1.5, 0xf2efe8).moveTo(px, py).lineTo(qx, qy).lineStyle(1.5, 0xc08a4a).moveTo(px, py).lineTo(px + 1.6 * Math.cos(an), py + 1.6 * Math.sin(an)).lineStyle(0); fx.beginFill(0xff7a2a, glow).drawCircle(qx, qy, 1.1 + drag * 0.6).endFill(); fx.beginFill(0xff9a3a, glow * 0.22).drawCircle(qx, qy, 3).endFill();
      } else if (act.type === 'chat') { const c = (act.cyc || 0) * 6.28; freeL = [24 + Math.sin(c * 1.7) * 6, -16 + Math.cos(c * 1.3) * 7]; headRot = Math.sin(c * 0.9) * 0.2; }
      else if (act.type === 'throw') { // arma en la izquierda, brazo derecho atrás y lanzamiento por encima
        gr += 0.55; gy += 4; const back = [-10, 24], up = [6, 30], fwd = [44, 8];
        freeR = t < 0.42 ? lerp2([G.grip[0], G.grip[1] + 2], back, t / 0.42) : t < 0.6 ? lerp2(back, fwd, (t - 0.42) / 0.18) : lerp2(fwd, [G.grip[0], G.grip[1]], (t - 0.6) / 0.4);
        freeL = null; headRot = t < 0.5 ? 0.12 : -0.1; this.upperTwist = t < 0.45 ? -0.35 * (t / 0.45) : -0.35 * Math.max(0, 1 - (t - 0.45) / 0.2);
        if (t < 0.55) { fx.beginFill(0x3e4530).drawCircle(freeR[0] + 2, freeR[1], 4).endFill(); fx.beginFill(0x9a9a8c).drawRect(freeR[0] + 3, freeR[1] - 3.5, 3.5, 2).endFill(); }
        if (t < 0.12) fx.beginFill(0xb8b8b0).drawCircle(G.sup[0] * 0.4, G.sup[1] - 6, 1.6).endFill(); // anilla
      }
      else if (act.type === 'extract') { sling(); const t = act.t, i = clamp((t - 0.12) / 0.2, 0, 1), y = clamp((t - 0.36) * 6, 0, 1), w = Math.sin(t * 60) * 1.5 * y; freeL = lerp2([20, -14], [lerp(46, 34, y), -10 + w], i); freeR = lerp2([20, 14], [lerp(46, 34, y), 10 - w], i); head[0] += 5 * i; this.upper.position.x += Math.cos(a.aim) * (9 * i - 13 * y); this.upper.position.y += Math.sin(a.aim) * (9 * i - 13 * y); }
      else if (act.type === 'nvg') { // la mano izquierda va al visor, lo gira sobre el soporte y vuelve al arma
        const x = 14 + 7 * (this.nvK || 0), P = [head[0] + x, head[1] - 8.6], q = t < 0.28 ? ease(t / 0.28) : t > 0.74 ? 1 - ease((t - 0.74) / 0.26) : 1; gr += 0.2 * q; gy += 2 * q; freeL = lerp2([gx + G.sup[0] * 0.8, gy + G.sup[1]], P, q); headRot += -0.06 * q; }
      else if (act.type === 'drag') { // tira del chaleco con las dos manos y el cuerpo echado atrás
        sling(); freeL = [38, -9]; freeR = [38, 9]; head[0] += 3; if (a.dragAt) { const P = this.toLocal(a, a.dragAt), d = Math.hypot(P[0], P[1]) || 1, m = Math.min(d, 86) - 40, c = [P[0] / d * m, P[1] / d * m], w = Math.sin(this.ph) * 2 * clamp(sp, 0, 1); freeL = [c[0] + w, c[1] - 8]; freeR = [c[0] - w, c[1] + 8]; const b = -4 * clamp(sp, 0, 1); this.upper.position.x += Math.cos(a.aim) * b; this.upper.position.y += Math.sin(a.aim) * b; } }
    } else if (!act && a.hurt && !a.ads) { // herido: una mano presiona la herida, el arma en la otra
      const W = WOUND[a.hurt] || WOUND.stomach; freeL = [W[0] + 1, W[1] - 2]; gr += 0.35; gy += 3;
      fx.beginFill(0x7a1a14, 0.6).drawCircle(W[0], W[1], 4).endFill();
    }
    this.gun.visible = (!a.mountHands || a.stow) && !k.civ && !k.pris; if (k.civ || k.pris) this.civil(a, act, sp, fx, (l, r) => { freeL = (ge && ge.l) || (freeL && !(act && CIVIL.test(act.type)) ? freeL : l); freeR = (ge && ge.r) || r; });
    if (this.nv) { const A = act && act.type === 'nvg' ? act : null; if (A && this.nvA !== A) this.nvTo = A.on ?? !a.nvg; this.nvA = A; const k = A ? (this.nvTo ? 0 : 1) + (this.nvTo ? 1 : -1) * ease(clamp((A.t - 0.3) / 0.38, 0, 1)) : a.nvg ? 1 : 0; if (Math.abs(k - this.nvK) > 0.004) { this.nvK = k; drawNvg(this.nv, k); } }
    if (a.work) { // sirviendo el mortero (o recogiéndolo): coge la granada de la caja, la presenta en la boca, la suelta y se aparta
      const ur = this.upper.rotation, c0 = Math.cos(-ur), s0 = Math.sin(-ur), dx = (a.work[0] - a.x) * 100 - this.upper.x, dy = (a.work[1] - a.y) * 100 - this.upper.y, M = [dx * c0 - dy * s0, dx * s0 + dy * c0], far = Math.hypot(M[0], M[1]), top = far > 46 ? [M[0] * 46 / far, M[1] * 46 / far] : M, box = a.crate ? ((dx, dy) => { const x = (dx * 100 - this.upper.x) * c0 - (dy * 100 - this.upper.y) * s0, y = (dx * 100 - this.upper.x) * s0 + (dy * 100 - this.upper.y) * c0, d = Math.hypot(x, y - 18), m = Math.min(1, 42 / (d || 1)); return [x * m, 18 + (y - 18) * m]; })(a.crate[0] - a.x, a.crate[1] - a.y) : [24, 36], A = act && act.type === 'mortar' ? act : null, t = A ? A.t : 0; sling();
      if (!A) { freeL = [top[0] * 0.86, top[1] * 0.86 - 7]; freeR = [19, 15]; headRot = 0.12; }
      else if (A.pack) { const w = Math.sin(t * 34) * 3, q = Math.sin(Math.min(1, t * 5) * Math.PI / 2); freeL = lerp2([20, -14], [top[0] * 0.9 + w, top[1] - 9], q); freeR = lerp2([20, 14], [top[0] * 0.8 - w, top[1] + 9], q); head[0] += 5 * q; }
      else { const out = clamp((t - 0.58) / 0.1, 0, 1) * (1 - clamp((t - 0.88) / 0.12, 0, 1)), up = clamp(t / 0.18, 0, 1), to = ease(clamp((t - 0.24) / 0.2, 0, 1)), P = lerp2(lerp2([19, 15], box, ease(up)), top, to); freeR = out ? lerp2(top, [9, 11], out) : P; freeL = out ? lerp2([top[0], top[1] - 5], [9, -11], out) : lerp2([20, -14], [top[0] - 1, top[1] - 6], to); if (t > 0.16 && t < 0.56) { const an = lerp(0.5, Math.PI, to); drawShell(fx, freeR[0] + 2, freeR[1] - (1 - to) * 4, an, A.sh, 1 - 0.45 * to, A.ch || 0); } head[0] += 3 - out * 7; headRot = 0.2 * (1 - out) - out * 0.35; this.upper.position.x -= Math.cos(ur) * 9 * out; this.upper.position.y -= Math.sin(ur) * 9 * out; } }
    const mode = a.mountHands ? 1 : 0; if (mode !== this.mode) { this.h0 = this.mode === undefined || !this.hands ? null : this.hands; this.mode = mode; this.handT = 0; } this.handT = Math.min(1, this.handT + dt * 4.5);
    if (a.slump || a.pulled) { this.twist = 0; this.torso.rotation = 0; this.limp(a, dt); return; } if (this.limpT) this.limp(null);
    if (a.mountHands || a.slump || a.pulled) { this.twist = 0; this.torso.rotation = 0; }
    if (a.mountHands) { // manos en las empuñaduras del arma montada (mundo → local del tronco, en cm)
      const ur = this.upper.rotation, c0 = Math.cos(-ur), s0 = Math.sin(-ur), L = (p) => { const dx = (p[0] - a.x) * 100 - this.upper.x, dy = (p[1] - a.y) * 100 - this.upper.y; return [dx * c0 - dy * s0, dx * s0 + dy * c0]; };
      const [h1, h2] = a.mountHands; const lean = this.mLean = lerp(this.mLean || 0, a.mountLean || 0, Math.min(1, dt * 7)); if (lean > 0.01) { this.upper.position.x += Math.cos(ur) * 14 * lean; this.upper.position.y += Math.sin(ur) * 14 * lean; } this.head.position.set(2 + lean * 3, 0); this.head.rotation = this.look; this.gun.position.set(gx, gy); this.gun.rotation = gr; { let o = 0, ox = 0, oy = 0; for (const [p, s] of [[L(h1), SH[0]], [L(h2), SH[1]]]) { const x = p[0] - s[0], y = p[1] - s[1], d = Math.hypot(x, y); if (d - REACH > o) { o = d - REACH; ox = x / d; oy = y / d; } } if (o > 0) { const m = Math.min(o, 24), c = Math.cos(ur), s = Math.sin(ur); this.upper.position.x += (ox * c - oy * s) * m; this.upper.position.y += (ox * s + oy * c) * m; } } // no llega: se inclina hacia el arma
      this.reach(L(h2), L(h1)); return;
    }
    if (this.upperTwist) this.upper.rotation += this.upperTwist;
    // por una tronera: el cañón pasa siempre por ella y es el arma la que gira; el tronco se queda quieto y los brazos la siguen
    if (a.port) { const P = this.toLocal(a, a.port.p), k = a.port.k, r = angDiff(a.port.aim, this.upper.rotation), d = 61 + rec * 4.5; gx = lerp(gx, P[0] - Math.cos(r) * d, k); gy = lerp(gy, P[1] - Math.sin(r) * d, k); gr = lerp(gr, r, k); this.gun.scale.x = lerp(this.gun.scale.x, 1, k); head[0] += 2 * k; head[1] += clamp(gy, -9, 9) * 0.5 * k; }
    // el arma pesa: sigue a las manos con algo de retraso, se pasa un poco y se asienta, y al andar se balancea con el paso
    if (a.slip > 0.02) { const q = a.slip, w = Math.sin(this.idT * 11) * q; gr += 0.75 * q + 0.07 * w; gx += 7 * q; gy += 9 * q + w; } /* se le está escurriendo de las manos */
    { const r1 = rec * 4.5, z = act || a.reload >= 0 ? 0.86 : 0.7; if (a.port && a.port.k > 0.02) { S.gx = S.gy = S.gr = null; } else { const g1 = gait * (1 - this.ads * 0.7), wb = Math.sin(this.ph * 2) * 0.7 * g1, wl = Math.sin(this.ph) * 1.1 * g1, id = 1 - Math.min(1, gait * 2); gx = spring(S, 'gx', gx + r1 + wb, heft, z, dt) - r1; gy = spring(S, 'gy', gy + wl + Math.sin(this.idT * 0.9) * 0.25 * id, heft, z, dt); gr = spring(S, 'gr', gr - turn * 0.16 + wl * 0.012 + Math.sin(this.idT * 0.7 + 1) * 0.008 * id * (1 - this.ads), heft, z, dt); } this.gun.scale.x = spring(S, 'gs', this.gun.scale.x, 20, 1, dt); }
    gx += glx; gy += gly; this.gun.position.set(gx, gy); this.gun.rotation = gr;
    const sx = this.gun.scale.x, cs = Math.cos(gr), sn = Math.sin(gr), T = (p) => [gx + p[0] * sx * cs - p[1] * sn, gy + p[0] * sx * sn + p[1] * cs];
    { // nadie tiene el brazo más largo que su brazo: al recargar se acerca el arma al cuerpo; si solo se sujeta, la mano se agarra más atrás
      const far = (p, s) => Math.hypot(p[0] - s[0], p[1] - s[1]) - REACH;
      if (muz) { /* el arma ya está recogida */ } else if (pose) for (const [p, s] of [[sup, SH[1]], [grip, SH[0]]]) { const q = T(p), o = far(q, s); if (o > 0) { gx -= (q[0] - s[0]) / (o + REACH) * o; gy -= (q[1] - s[1]) / (o + REACH) * o; } }
      else if (far(T(sup), SH[1]) > 0) { let lo = Math.min(sup[0], 26), hi = sup[0]; for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (far(T([m, sup[1]]), SH[1]) > 0) hi = m; else lo = m; } sup = [lo, sup[1]]; }
      this.gun.position.set(gx, gy); }
    { const s = this.ovS; s.clear(); if (this.ov > 0.05) { const p = T([-2, 0]), q = T([G.len * 0.96, 0]), o = [-3.5 * this.ov, 6 * this.ov]; s.lineStyle({ width: 6.5, color: 0, alpha: 0.34 * this.ov, cap: 'round' }).moveTo(p[0] + o[0], p[1] + o[1]).lineTo(q[0] + o[0], q[1] + o[1]).lineStyle(0); } }
    let hr = T(grip), hl = T(sup); if (pose && pose.shell) { const p = T(pose.shell), gl = a.gl; fx.beginFill(gl ? 0xb9b48a : 0xb5321f).drawRoundedRect(p[0] - 3, p[1] - (gl ? 2 : 1.1), gl ? 7 : 5.5, gl ? 4 : 2.2, 0.7).endFill().beginFill(0xc9a04a).drawRect(p[0] - 3, p[1] - (gl ? 2 : 1.1), 1.8, gl ? 4 : 2.2).endFill(); }
    if (act && (act.type === 'bandage' || act.type === 'aid')) { hr = freeR; hl = freeL; }
    else { if (freeL) hl = freeL; if (freeR) hr = freeR; }
    if (a.board) { // subiendo o bajando: las manos van a la puerta, al marco o al borde de la caja
      const B = a.board; if (B.wound) { const q = WOUND[B.wound] || WOUND.thorax; hl = [q[0] + 1, q[1] - 2]; } if (B.air) { hl = lerp2(hl, [14, -34], B.air); hr = lerp2(hr, [14, 34], B.air); } if (B.L && B.wl > 0) hl = lerp2(hl, this.toLocal(a, B.L), B.wl); if (B.R && B.wr > 0) hr = lerp2(hr, this.toLocal(a, B.R), B.wr); }
    this.head.position.set(spring(S, 'hx', head[0], 17, 0.75, dt) + hlx, spring(S, 'hy', head[1], 17, 0.75, dt) + hly); this.head.rotation = spring(S, 'hd', headRot + this.look + turn * 0.22, 17, 0.62, dt) - angDiff(this.upper.rotation, a.aim); this.torso.rotation = -this.twist; // corriendo, la cabeza fija en el ratón
    { const key = (act ? act.type : '') + (a.reload >= 0 ? 'r' + (a.fast ? 'f' : '') : '') + (freeL ? 'l' : '') + (freeR ? 'd' : '') + (a.gl ? 'g' : '') + this.gunId; if (key !== this.hk) { if (this.hk !== undefined && this.hands && !(this.handT < 0.3 && this.h0)) { this.h0 = this.hands; this.handT = 0; } this.hk = key; } }
    this.reach(hr, hl);
  }
  // manos de quien no lleva arma: sueltas y con vaivén al andar, en alto, sobre la cabeza, en las rodillas, con la escoba o con la compra
  civil(a, act, sp, fx, set) {
    const T = act ? act.type : '', w = Math.sin(this.ph) * clamp(sp / 1.4, 0, 1.3), k = this.k, c = (act && act.cyc || 0) * 6.283; if (T === 'hands') { const j = Math.sin((this.jt = (this.jt || 0) + 0.12)) * 0.5; set([13 + j, -17], [13 - j, 17]); fx.beginFill(k.skin).drawCircle(17 + j, -17, 2.6).drawCircle(17 - j, 17, 2.6).endFill(); return; } if (T === 'cower' || T === 'daze' || (a.crouch && !T)) { set([3, -11.5], [3, 11.5]); return; } if (T === 'sit') { set([17, -8], [17, 8]); return; }
    if (T === 'sweep') { const s = Math.sin(c) * 9; set([15, -7 + s * 0.35], [24, 5 + s * 0.6]); fx.lineStyle(2, 0x8a6a3e).moveTo(8, -13 + s * 0.1).lineTo(44, 14 + s).lineStyle(0); fx.beginFill(0xb99a58).drawPolygon([41, 10 + s, 49, 12 + s, 47, 22 + s, 37, 18 + s]).endFill(); return; }
    if (T === 'carry' || k.bag) { set([5 + w * 8, -21], [6, 22]); fx.beginFill(0x4a3a24).drawRoundedRect(-1, 23, 16, 10, 3).endFill().beginFill(0x9a7c48).drawRoundedRect(0, 24, 14, 8, 2.4).endFill(); return; } set([4 + w * 9, -21.5], [4 - w * 9, 21.5]);
  }
  // caído en un asiento o arrastrado hacia fuera: sin fuerza, la cabeza vencida, los brazos colgando y la herida empapando la ropa.
  // Muerto, además, sin color; malherido, respira y se aprieta la herida
  limp(a, dt) {
    const T = [this.torso, this.arms, this.armsL, this.head, this.legs, this.waist]; if (!a) { this.limpT = 0; for (const g of T) g.tint = 0xffffff; this.legs.visible = true; return; }
    this.limpT = Math.min(1, (this.limpT || 0) + dt * 5); const u = this.limpT, s = a.sideS || 1, P = a.pulled || 0, D = a.gone ? 1 : 0, br = D ? 0 : Math.sin((this.brT = (this.brT || 0) + dt * 2.1)), W = WOUND[a.wound] || WOUND.thorax, g = this.fxG, k = this.k; for (const q of T) q.tint = D ? 0xb3a79f : 0xffffff; this.gun.visible = false;
    const lean = (1 - P) * u * (D ? 1 : 0.55); this.upper.rotation += s * 0.42 * lean; this.upper.position.x += 3 * lean; this.upper.position.y += s * 5 * lean; this.upper.scale.set(1 + br * 0.012, 1 + br * 0.018);
    this.head.position.set(lerp(2, P ? 1 : D ? 11 : 7, u), s * lerp(0, P ? 5 : D ? 9 : 4, u)); this.head.rotation = s * lerp(0, D ? 1.05 : 0.5, u) + br * 0.03;
    let hr = D ? [17, 13 + s * 4] : [W[0] + 2, W[1] + 3], hl = D ? [3, -29] : [W[0] + 1, W[1] - 3]; if (D && s < 0) { hr = [3, 29]; hl = [17, -13]; } if (P) { const w = Math.sin((this.drT = (this.drT || 0) + dt * 6)) * 2; hr = lerp2(hr, [33, 9 + w], P); hl = lerp2(hl, [33, -9 + w], P); }
    this.hands = [hr, hl]; this.drawArms([4, 18], hr, 1, [4, -18], hl, -1);
    // sangre: en la herida, corrida por el pecho y, muerto, también en la cara
    const B = (x, y, r, al, c = 0x5a0f0b) => g.beginFill(c, al * u).drawEllipse(x, y, r, r * 0.8).endFill(); B(W[0], W[1], D ? 9 : 6.5, 0.8); B(W[0] + 3, W[1] + s * 5, D ? 7 : 4, 0.65); B(W[0] - 5, W[1] - 2, 4, 0.55); B(W[0] + 1, W[1], D ? 4.5 : 3.5, 0.9, 0x861a12); if (D) { B(this.head.position.x + 5, this.head.position.y + s * 4, 3.4, 0.75); g.beginFill(0x5a0f0b, 0.7 * u).drawRoundedRect(W[0] - 2, W[1] + (s > 0 ? 0 : -15), 3, 15, 1.5).endFill(); }
    // arrastrado, las piernas van detrás, sueltas
    this.legs.visible = P < 0.5; if (P >= 0.5) { const c = Math.cos(this.upper.rotation), n = Math.sin(this.upper.rotation), w = this.waist, L = (p) => [p[0] * c - p[1] * n, p[0] * n + p[1] * c], sw = Math.sin((this.drT || 0) * 0.7) * 3; w.clear(); for (const e of [-1, 1]) { const h = L([-8, e * 7]), kn = L([-34, e * 10 + sw]), ft = L([-61, e * 12 - sw * 0.6 + (e > 0 ? 4 : 0)]); w.lineStyle({ width: 14, color: shade(k.pants, 0.7), cap: 'round', join: 'round' }).moveTo(...h).lineTo(...kn).lineTo(...ft).lineStyle({ width: 11.5, color: k.pants, cap: 'round', join: 'round' }).moveTo(...h).lineTo(...kn).lineTo(...ft).lineStyle(0); const b = L([-68, e * 13 - sw * 0.6 + (e > 0 ? 5 : 0)]); w.beginFill(k.boot ?? 0x3a2f22).drawCircle(ft[0], ft[1], 6).drawCircle(b[0], b[1], 5.4).endFill(); } w.tint = D ? 0xb3a79f : 0xffffff; }
  }
  // un punto del mundo en el espacio del tronco (cm)
  toLocal(a, p) { const ur = this.upper.rotation, c = Math.cos(ur), s = Math.sin(ur), z = this.root.scale.x, dx = (p[0] - a.x) / z - this.upper.x, dy = (p[1] - a.y) / z - this.upper.y; return [dx * c + dy * s, -dx * s + dy * c]; }
  // lleva las manos a su sitio; al coger o soltar un volante o una ametralladora van hasta allí en vez de saltar
  reach(hr, hl) { const t = this.handT, e = t * t * (3 - 2 * t); if (this.h0 && t < 1) { hr = lerp2(this.h0[0], hr, e); hl = lerp2(this.h0[1], hl, e); } this.hands = [hr, hl]; const c = Math.cos(this.twist || 0), s = -Math.sin(this.twist || 0); this.drawArms([4 * c - 18 * s, 4 * s + 18 * c], hr, 1, [4 * c + 18 * s, 4 * s - 18 * c], hl, -1); }
  drawArms(sR, hR, sideR, sL, hL, sideL) {
    const k = this.k; this.arms.clear(); this.armsL.clear();
    for (let [s, h, side] of [[sL, hL, sideL], [sR, hR, sideR]]) { const g = side === sideL && this.under ? this.armsL : this.arms;
      // codo visto desde arriba: el brazo sobrante se pliega sobre todo hacia abajo (escorzo), así que
      // en planta el codo queda cerca de la línea hombro-mano y solo asoma un poco hacia fuera
      let dx = h[0] - s[0], dy = h[1] - s[1], d = Math.max(1, Math.hypot(dx, dy)); const ux = dx / d, uy = dy / d; if (d > ARM) { const q = Math.min(SHO, d - ARM); s = [s[0] + ux * q, s[1] + uy * q]; if (d - q > ARM) h = [s[0] + ux * ARM, s[1] + uy * ARM]; d = ARM; dx = ux * d; dy = uy * d; }
      const slack = Math.sqrt(Math.max(0, 26.5 * 26.5 - (d / 2) * (d / 2))), out = Math.min(9 + 8 * (this.ov || 0), slack * (0.32 + 0.4 * (this.ov || 0))) * side;
      const e = [s[0] + dx * 0.48 - uy * out, s[1] + dy * 0.48 + ux * out];
      g.lineStyle({ width: 10, color: shade(k.uni, 0.8), join: 'round' }).moveTo(s[0], s[1]).lineTo(e[0], e[1]); // juntas redondas: con el codo muy cerrado, en pico el brazo parecía salirse del cuerpo
      g.lineStyle({ width: 8.5, color: k.uni, join: 'round' }).moveTo(s[0], s[1]).lineTo(e[0], e[1]).lineTo(h[0], h[1]);
      g.lineStyle(0).beginFill(k.glove).drawCircle(h[0], h[1], 4.3).endFill();
      g.beginFill(shade(k.uni, 1.1), 0.5).drawCircle(e[0], e[1], 3).endFill();
    }
  }
  // en el suelo (render/downed.js): cae, se queda tendido y, si se recupera, se levanta. El cuerpo no gira con la mirada: se queda como cayó y
  // solo cambia de rumbo cuando repta o cuando lo arrastran
  updateDown(a, sp) {
    const dt = a.dt, k = this.k; if (!(this.dnT > 0)) { this.dnT = 0; this.dF = a.aim + Math.PI; this.dA = a.aim; this.dC = 0; this.dP = 0; this.dt0 = Math.random() * 20; this.dsd = Math.random() < 0.5 ? -1 : 1; if (!this.dg) { this.dg = new PX.Graphics(); this.dgun = new PX.Container(); this.dfx = new PX.Graphics(); this.root.addChild(this.dgun, this.dg, this.dfx); this.body = Object.create(Ragdoll.prototype); } this.dgun.removeChildren().forEach((q) => q.destroy({ children: true })); if (!k.civ) { const q = droppedGun(this.gunId); q.scale.set(1); this.dgun.addChild(q); } }
    let turn = 0; if (a.sit) { const d = angDiff(a.sit.look + Math.PI, this.dF); this.dF += clamp(d, -dt * 3.6, dt * 3.6); this.dA = a.sit.look; turn = Math.abs(d) > 0.25 ? 1 : 0; } this.dnT = clamp(this.dnT + (a.down ? dt / 0.55 : turn ? 0 : -dt / (a.sit ? 1.5 : 0.95)), 0, 1); const UP = a.sit ? SEAT : STAND; this.dt0 += dt; const on = this.dnT > 0, moving = sp > 0.08, drag = !!a.dragged || sp > 0.75;
    if (moving && this.dnT > 0.9) { const w = Math.atan2(a.vy, a.vx), d = angDiff(w, this.dF); this.dF += clamp(d, -dt * 1.5, dt * 1.5); if (!drag) this.dP += sp * dt * 9; } this.dC = clamp(this.dC + (moving && !drag && a.down ? dt : -dt) * 1.5, 0, 1); if (!moving && this.dC > 0 && this.dt1 > 0) { this.dt1 -= dt; this.dC = Math.min(1, this.dC + dt * 1.5); } else if (moving) this.dt1 = 1.6; // tarda un momento en darse la vuelta
    for (const q of [this.legs, this.waist, this.upper]) q.visible = !on; this.dg.visible = this.dgun.visible = this.dfx.visible = on;
    if (!on) { this.dgun.visible = false; if (this.head.parent !== this.upper) { this.layers(false); this.head.scale.set(1); this.head.rotation = 0; } this.legAng = a.aim; this.hands = null; this.crouch = 1; return; }
    const e = ease(this.dnT), cr = ease(this.dC), act = a.act && (a.act.type === 'bandage' || a.act.type === 'treat'), L = lying(this.dt0, cr, this.dP, { hurt: a.hurt, treat: act, drag, bad: a.limp ? -a.limp : 0, sd: this.dsd }), cF = Math.cos(this.dF), sF = Math.sin(this.dF), cA = Math.cos(this.dA), sA = Math.sin(this.dA);
    this.body.fa = this.dF; this.body.P = PT.map((n) => { const p = L[n], q = UP[n], x = p[0] * cF - p[1] * sF, y = p[0] * sF + p[1] * cF, X = q[0] * cA - q[1] * sA, Y = q[0] * sA + q[1] * cA; return { x: lerp(X, x, e), y: lerp(Y, y, e), z: lerp(q[2], p[2], e), r: 0.06 }; }); const n = this.body.normal()[2]; this.body.sgn = (cr < 0.5 ? 1 : -1) * (Math.sign(n) || 1); this.body.draw(this.dg, k, this.head); this.root.setChildIndex(this.head, this.root.children.length - 1);
    // el arma, en el suelo junto a él; al reptar, cruzada a la espalda
    const on2 = this.dOn = lerp(this.dOn || 0, a.dragged ? 1 : 0, Math.min(1, dt * 5)), gx = lerp(lerp(0.02, 0.05, cr), 0.12, on2), gy = lerp(lerp(-0.62 * this.dsd, 0, cr), 0.02, on2), gz = this.dF + lerp(lerp(0.35, 2.75, cr), 2.6, on2); // si lo arrastran, el arma va sobre él
    this.dgun.position.set((gx * cF - gy * sF) * 100 * LIE * e, (gx * sF + gy * cF) * 100 * LIE * e); this.dgun.rotation = lerp(this.dA, gz, e); this.dgun.scale.set(0.96); { const top = cr > 0.55 || on2 > 0.5, i = this.root.getChildIndex(this.dgun), j = this.root.getChildIndex(this.dg); if (top !== i > j) this.root.setChildIndex(this.dgun, j); }
    const f = this.dfx; f.clear(); if (a.hurt && cr < 0.6) { const H = WD[a.hurt] || WD.thorax, x = (H[0] * cF - H[1] * sF) * 100 * LIE, y = (H[0] * sF + H[1] * cF) * 100 * LIE, q = e * (1 - cr / 0.6); f.beginFill(0x5a0f0b, 0.55 * q).drawEllipse(x + 4, y + 5, 7, 6).endFill(); if (act) f.beginFill(0xe8e4da, 0.8 * q * clamp(a.act.t * 1.2, 0, 1)).drawCircle(x, y, 5).endFill(); }
  }
  // el tronco gira y se vence hacia donde empuja la bala; si solo da en la placa, menos
  hit(dir, aim = 0, pen = true) { const s = Math.sin(dir - aim); this.flinch = (Math.abs(s) < 0.15 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(s)) * (pen ? 1 : 0.55); this.fdir = dir; const v = this.flinch; if (this.S.fl) { this.S.fl[0] = v * 0.35; this.S.fl[1] += v * 9; } nudge(this.S, 'lx', Math.cos(dir) * (pen ? 130 : 70)); nudge(this.S, 'ly', Math.sin(dir) * (pen ? 130 : 70)); nudge(this.S, 'hd', v * 5); nudge(this.S, 'gr', v * 3.4); }
  // ---------------------------------------------------------------- muerte: ragdoll procedural
  // o = { ang (dirección de la bala), aim, part, E, vx, vy, crouch, world, x, y }
  die(o) {
    const live = this.dnT > 0.6 ? this.body : null; if (live) { o = Object.assign({}, o, { lying: 1, aim: this.dF }); if (this.dg) this.dg.visible = this.dgun.visible = this.dfx.visible = false; }
    this.deadT = 0; this.rag = new Ragdoll(o); if (live) this.rag.P.forEach((p, i) => { const q = live.P[i]; p.x = p.px = q.x; p.y = p.py = q.y; p.z = p.pz = q.z; }); if (live) this.rag.sgn = live.sgn; this.ragG = new PX.Graphics(); this.root.addChild(this.ragG);
    this.legs.visible = false; this.upper.visible = false; this.root.scale.set(0.01);
  }
  updateDead(a) {
    this.waist.clear();
    this.deadT += a.dt; const R = this.rag; if (!R) return;
    if (!R.asleep) {
      R.update(a.dt, (ev) => this.onRagEvent && this.onRagEvent(ev, R));
      R.draw(this.ragG, this.k, this.head);
    }
  }
  bodyCenter() { if (!this.rag) return [this.root.x, this.root.y]; const c = this.rag.center(); return [this.root.x + c[0] * LIE, this.root.y + c[1] * LIE]; }
}

// Ragdoll verlet de 15 puntos en 3D (metros, relativo al punto de muerte). Músculos que se
// apagan según el tipo de muerte: desplome (cabeza), proyección (impacto de alta energía en el
// tronco), tambaleo, giro (brazo/hombro), caída de rodillas (piernas, desangrado).
const WD = { head: [0.44, 0.05], thorax: [0.14, 0.03], stomach: [-0.08, 0.02], armL: [0.08, 0.27], armR: [0.08, -0.27], legL: [-0.42, 0.13], legR: [-0.42, -0.13] };
const PT = ['head', 'neck', 'pelvis', 'shL', 'shR', 'elL', 'elR', 'hL', 'hR', 'hipL', 'hipR', 'knL', 'knR', 'ftL', 'ftR'];
const IX = Object.fromEntries(PT.map((n, i) => [n, i]));
const RAD = [0.11, 0.12, 0.13, 0.08, 0.08, 0.05, 0.05, 0.05, 0.05, 0.08, 0.08, 0.06, 0.06, 0.06, 0.06];
const BONES = [['head', 'neck'], ['neck', 'pelvis'], ['neck', 'shL'], ['neck', 'shR'], ['shL', 'shR'], ['shL', 'elL'], ['elL', 'hL'], ['shR', 'elR'], ['elR', 'hR'],
  ['pelvis', 'hipL'], ['pelvis', 'hipR'], ['hipL', 'hipR'], ['hipL', 'knL'], ['knL', 'ftL'], ['hipR', 'knR'], ['knR', 'ftR'],
  ['shL', 'pelvis'], ['shR', 'pelvis'], ['shL', 'hipL'], ['shR', 'hipR'], ['shL', 'hipR'], ['shR', 'hipL']];
// límites suaves (distancia mínima) para que codos y rodillas no se doblen del todo y la cabeza no atraviese el pecho
const MINS = [['head', 'shL', 0.2], ['head', 'shR', 0.2], ['hipL', 'ftL', 0.46], ['hipR', 'ftR', 0.46], ['shL', 'hL', 0.22], ['shR', 'hR', 0.22], ['head', 'pelvis', 0.62], ['ftL', 'ftR', 0.14], ['knL', 'knR', 0.12],
  ['neck', 'knL', 0.62], ['neck', 'knR', 0.62], ['head', 'knL', 0.8], ['head', 'knR', 0.8], ['neck', 'ftL', 0.75], ['neck', 'ftR', 0.75], ['head', 'ftL', 0.95], ['head', 'ftR', 0.95]];
// separación máxima entre puntos (las caderas no se abren en espagat)
const MAXS = [['knL', 'knR', 0.62], ['ftL', 'ftR', 0.86], ['hL', 'hR', 1.25]];
const GROUP = { head: 't', neck: 't', shL: 't', shR: 't', elL: 'a', elR: 'a', hL: 'a', hR: 'a', pelvis: 'p', hipL: 'l', hipR: 'l', knL: 'l', knR: 'l', ftL: 'l', ftR: 'l' };
export class Ragdoll {
  constructor(o) {
    this.W = o.world; this.ox = o.x; this.oy = o.y; this.t = 0; this.asleep = false; this.still = 0; this.events = new Set();
    const f = o.aim, cf = Math.cos(f), sf = Math.sin(f), crouch = !!o.crouch;
    // pose de reposo (local: x adelante, y izquierda, z arriba)
    const L = crouch
      ? { head: [0.08, 0, 1.08], neck: [0.04, 0, 0.92], pelvis: [-0.05, 0, 0.55], shL: [0.04, 0.19, 0.9], shR: [0.04, -0.19, 0.9], elL: [0.24, 0.24, 0.72], elR: [0.18, -0.2, 0.78], hL: [0.5, 0.05, 0.85], hR: [0.28, -0.04, 0.82], hipL: [-0.05, 0.1, 0.55], hipR: [-0.05, -0.1, 0.55], knL: [0.35, 0.12, 0.5], knR: [0.3, -0.12, 0.12], ftL: [0.32, 0.13, 0.06], ftR: [-0.12, -0.13, 0.06] }
      : { head: [0.03, 0, 1.64], neck: [0.0, 0, 1.44], pelvis: [0, 0, 0.95], shL: [0.0, 0.19, 1.42], shR: [0.0, -0.19, 1.42], elL: [0.24, 0.24, 1.22], elR: [0.16, -0.22, 1.2], hL: [0.5, 0.05, 1.32], hR: [0.27, -0.05, 1.28], hipL: [0, 0.1, 0.93], hipR: [0, -0.1, 0.93], knL: [0.04, 0.11, 0.5], knR: [0.04, -0.11, 0.5], ftL: [0.05, 0.12, 0.07], ftR: [0.0, -0.12, 0.07] };
    // espejo aleatorio de la pose: la asimetría de brazos y piernas no sesga siempre la caída hacia el mismo lado
    if (o.lying) for (const n of PT) { const [lx, ly, lz] = L[n]; L[n] = [lz - 0.75, ly, Math.max(0.1, 0.16 + lx * 0.5)]; } // ya lo han tendido en el suelo: boca arriba, solo se asienta
    if (Math.random() < 0.5) for (const n of PT) L[n] = [L[n][0], -L[n][1], L[n][2]];
    this.rest = PT.map((n) => L[n]);
    this.P = PT.map((n, i) => { const l = L[n]; const x = l[0] * cf - l[1] * sf, y = l[0] * sf + l[1] * cf; return { x, y, z: l[2], px: x, py: y, pz: l[2], r: RAD[i] }; });
    this.C = BONES.map(([a, b]) => { const A = this.P[IX[a]], B = this.P[IX[b]]; return { a: IX[a], b: IX[b], len: Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) }; });
    // los límites nunca exigen más que la pose inicial (agachado, etc.): evita que el sistema se autopropulse
    this.M = MINS.map(([a, b, m]) => { const A = this.P[IX[a]], B = this.P[IX[b]]; return { a: IX[a], b: IX[b], min: Math.min(m, Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) * 0.97) }; });
    this.X = MAXS.map(([a, b, m]) => { const A = this.P[IX[a]], B = this.P[IX[b]]; return { a: IX[a], b: IX[b], max: Math.max(m, Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) * 1.03) }; });
    this.fa = f; this.fa0 = f; this.restPelvis = L.pelvis;
    // frente del pecho en reposo, para saber después si yace boca arriba o boca abajo
    const n = this.normal(); this.sgn = Math.sign(n[0] * cf + n[1] * sf) || 1;
    // ---- tipo de muerte
    const part = o.part || 'thorax', E = o.E || 0, r = Math.random(), d = [Math.cos(o.ang), Math.sin(o.ang)], fw = [cf, sf], side = [-sf, cf];
    let type;
    if (o.bleed) type = r < 0.6 ? 'kneel' : 'collapse';
    else if (part === 'head') type = r < 0.78 ? 'collapse' : 'thrown';
    else if (part === 'thorax' || part === 'stomach') type = E > 2400 ? (r < 0.5 ? 'thrown' : r < 0.78 ? 'stagger' : 'collapse') : (r < 0.42 ? 'stagger' : r < 0.7 ? 'kneel' : r < 0.85 ? 'thrown' : 'collapse');
    else if (part.startsWith('arm')) type = r < 0.6 ? 'spin' : 'stagger';
    else type = r < 0.7 ? 'kneel' : 'spin';
    if (crouch && (type === 'stagger' || type === 'spin')) type = 'collapse';
    if (o.lying) type = 'laid';
    this.type = type;
    const run = [o.vx || 0, o.vy || 0], runS = Math.hypot(run[0], run[1]);
    const kick = (name, v, vz = 0) => { const p = this.P[IX[name]]; p.px -= v[0] / 120; p.py -= v[1] / 120; p.pz -= vz / 120; };
    const all = (v, k = 1) => { for (const n of PT) kick(n, [v[0] * k, v[1] * k]); };
    const mul = (v, k) => [v[0] * k, v[1] * k], add = (a, b) => [a[0] + b[0], a[1] + b[1]];
    if (runS > 0.3) all(run, 0.85);
    { const ja = Math.random() * 6.283, jm = 0.15 + Math.random() * 0.35; for (const n of ['head', 'neck', 'shL', 'shR']) kick(n, [Math.cos(ja) * jm, Math.sin(ja) * jm]); }
    // músculos: s(t) por grupo (t tronco, l piernas, a brazos, p apoyo de la pelvis)
    const lin = (t0, t1) => (t) => t < t0 ? 1 : t > t1 ? 0 : 1 - (t - t0) / (t1 - t0);
    const zero = () => 0;
    this.agonal = Math.random() < 0.45; this.twT = 0.6 + Math.random();
    switch (type) {
      case 'laid': this.agonal = false; this.mus = { t: zero, l: zero, a: zero, p: zero }; kick('hL', [Math.random() - 0.5, Math.random() - 0.5]); kick('hR', [Math.random() - 0.5, Math.random() - 0.5]); break;
      case 'collapse': { // las piernas se doblan en el acto, el tronco cae sobre ellas
        this.mus = { t: lin(0, 0.18), l: zero, a: zero, p: zero };
        const ra = Math.random() * 6.283, tip = [d[0] * 0.75 + Math.cos(ra) * 0.45, d[1] * 0.75 + Math.sin(ra) * 0.45], tl = Math.hypot(tip[0], tip[1]) || 1; tip[0] /= tl; tip[1] /= tl;
        kick('head', mul(tip, 1.9), 0.2); kick('neck', mul(tip, 1.4)); kick('shL', mul(tip, 1.15)); kick('shR', mul(tip, 1.15)); kick('hL', mul(tip, 1.4)); kick('hR', mul(tip, 1.4));
        kick('knL', mul(fw, 1.1), -0.7); kick('knR', mul(fw, 0.8), -0.7); kick('pelvis', mul(tip, -0.35), -0.4);
        break; }
      case 'thrown': { // tronco rígido que bascula en la dirección del impacto
        this.mus = { t: lin(0.2, 0.55), l: lin(0.2, 0.5), a: lin(0, 0.06), p: lin(0.05, 0.35) };
        const k = 1.7 + Math.min(1.4, E / 2500);
        for (const n of ['head', 'neck', 'shL', 'shR']) kick(n, mul(d, k), 0.25); kick('pelvis', mul(d, k * 0.45)); kick('hL', mul(d, k * 1.2)); kick('hR', mul(d, k * 1.2));
        break; }
      case 'stagger': { // da unos pasos arrastrado por el impacto y se derrumba
        this.stag = { v: mul(d, 0.9 + Math.random() * 0.6), T: 0.35 + Math.random() * 0.4 };
        const T = this.stag.T; this.mus = { t: lin(T, T + 0.22), l: lin(T, T + 0.12), a: lin(T * 0.5, T), p: lin(T, T + 0.1) };
        this.release = () => { const b = Math.random() < 0.6 ? d : fw, ra = (Math.random() - 0.5) * 1.0, dir = [b[0] * Math.cos(ra) - b[1] * Math.sin(ra), b[0] * Math.sin(ra) + b[1] * Math.cos(ra)]; for (const n of ['head', 'neck', 'shL', 'shR']) kick(n, mul(dir, 1.5)); kick('knL', mul(dir, -0.3), -0.3); };
        break; }
      case 'spin': { // gira sobre sí mismo y cae de lado
        this.spin = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 4);
        this.mus = { t: lin(0.15, 0.45), l: lin(0.1, 0.35), a: lin(0, 0.1), p: lin(0.1, 0.3) };
        const sd = Math.sign(this.spin); for (const n of ['head', 'neck', 'shL', 'shR']) kick(n, add(mul(side, sd * 0.9), mul(d, 0.5)));
        break; }
      case 'kneel': { // cae de rodillas con el tronco erguido y después se desploma hacia delante
        this.mus = { t: lin(0.55, 0.8), l: zero, a: lin(0, 0.2), p: zero };
        kick('knL', mul(fw, 0.7 + Math.random() * 0.6), -0.5); kick('knR', mul(fw, 0.7 + Math.random() * 0.6), -0.5); kick('ftL', mul(fw, -0.4)); kick('ftR', mul(fw, -0.4));
        this.release = () => { const ra = (Math.random() - 0.5) * 1.4, dir = [Math.cos(f + ra) * 0.8 + d[0] * 0.3, Math.sin(f + ra) * 0.8 + d[1] * 0.3]; for (const n of ['head', 'neck', 'shL', 'shR']) kick(n, mul(dir, 1.7)); };
        this.relT = 0.62;
        break; }
    }
  }
  // límites de las articulaciones respecto al frente del tronco: rodillas y codos solo se doblan hacia su lado,
  // el muslo no va muy atrás, el brazo no se mete detrás de la espalda y el cuello no se dobla más de ~70°
  limits() {
    const P = this.P, n = this.normal(), nl = Math.hypot(n[0], n[1], n[2]) || 1, f = [n[0] * this.sgn / nl, n[1] * this.sgn / nl, n[2] * this.sgn / nl];
    // (contra el suelo solo se empuja en horizontal: si no, suelo y límite se pelean y el cuerpo nunca reposa)
    const push = (p, k) => { const dx = f[0] * k, dy = f[1] * k, dz = p.z + f[2] * k < p.r + 0.004 ? 0 : f[2] * k; p.x += dx; p.y += dy; p.z += dz; p.px += dx; p.py += dy; p.pz += dz; };
    const dot = (a, b) => (a.x - b.x) * f[0] + (a.y - b.y) * f[1] + (a.z - b.z) * f[2];
    for (const sd of ['L', 'R']) {
      const H = P[IX['hip' + sd]], K = P[IX['kn' + sd]], F = P[IX['ft' + sd]], S = P[IX['sh' + sd]], E = P[IX['el' + sd]], W = P[IX['h' + sd]];
      // rodilla: por delante de la línea cadera-pie (no se dobla hacia atrás)
      const kk = dot(K, { x: (H.x + F.x) / 2, y: (H.y + F.y) / 2, z: (H.z + F.z) / 2 }); if (kk < -0.045) push(K, -0.045 - kk); // (una pierna recta tumbada queda cerca de 0: margen para que repose)
      // codo: por detrás de la línea hombro-mano (no se dobla hacia delante)
      const ee = dot(E, { x: (S.x + W.x) / 2, y: (S.y + W.y) / 2, z: (S.z + W.z) / 2 }); if (ee > 0.06) push(E, 0.06 - ee);
      // cadera: el muslo no pasa de unos 35° hacia atrás
      const tl = Math.hypot(K.x - H.x, K.y - H.y, K.z - H.z) || 1, th = dot(K, H); if (th < -0.57 * tl) push(K, -0.57 * tl - th);
      // hombro: la mano no se mete muy detrás de la espalda
      const al = Math.hypot(W.x - S.x, W.y - S.y, W.z - S.z) || 1, ah = dot(W, S); if (ah < -0.45 * al) push(W, -0.45 * al - ah);
    }
    // cuello: la cabeza no se dobla más de ~70° respecto a la columna
    const hd = P[IX.head], nk = P[IX.neck], pv = P[IX.pelvis]; let ux = nk.x - pv.x, uy = nk.y - pv.y, uz = nk.z - pv.z; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vx = hd.x - nk.x, vy = hd.y - nk.y, vz = hd.z - nk.z, vl = Math.hypot(vx, vy, vz) || 1, cosA = (vx * ux + vy * uy + vz * uz) / vl;
    if (cosA < 0.34) { const k = (0.34 - cosA) * vl; hd.x += ux * k; hd.y += uy * k; hd.z += uz * k; hd.px += ux * k; hd.py += uy * k; hd.pz += uz * k; }
  }
  normal() { const P = this.P, a = P[IX.shL], b = P[IX.shR], c = P[IX.neck], p = P[IX.pelvis];
    const u = [b.x - a.x, b.y - a.y, b.z - a.z], v = [c.x - p.x, c.y - p.y, c.z - p.z];
    return [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]; }
  center() { const a = this.P[IX.neck], b = this.P[IX.pelvis]; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; }
  update(dt, emit) {
    // paso fijo de 1/120 s, independiente de la tasa de fotogramas
    const h = 1 / 120; this.acc = (this.acc || 0) + Math.min(dt, 0.1); let n = 0;
    while (this.acc >= h && n < 12) { this.step(h, emit); this.t += h; this.acc -= h; n++; }
    // sacudidas agónicas
    if (this.agonal && this.t > this.twT && this.t < this.twT + 2.2 && Math.random() < 0.06) {
      const n = ['hL', 'hR', 'ftL', 'ftR', 'head'][(Math.random() * 5) | 0], p = this.P[IX[n]], k = n === 'head' ? 0.012 : 0.03;
      p.px += (Math.random() - 0.5) * k * 0.5; p.py += (Math.random() - 0.5) * k * 0.5; p.pz -= Math.random() * k * 0.3; this.still = 0;
    }
    // reposo: deja de simular cuando no se mueve
    let mv = 0; for (const p of this.P) mv = Math.max(mv, Math.abs(p.x - p.px) + Math.abs(p.y - p.py) + Math.abs(p.z - p.pz));
    if (this.t > 1.4 && mv < 0.0008) { if (++this.still > 30 && !(this.agonal && this.t < this.twT + 2.2)) { this.asleep = true; emit('settle'); } } else this.still = 0;
  }
  step(h, emit) {
    const P = this.P, t = this.t, W = this.W, mus = this.mus;
    const sT = mus.t(t), sL = mus.l(t), sA = mus.a(t), sP = mus.p(t);
    if (this.release && !this.released && t > (this.relT ?? (this.stag ? this.stag.T : 99))) { this.released = true; this.release(); }
    if (this.spin) { this.fa += this.spin * h; this.spin *= Math.exp(-h * 3); }
    // integración
    for (const p of P) {
      const onG = p.z <= p.r + 0.002, fr = onG ? 0.86 : 0.998;
      const vx = (p.x - p.px) * fr, vy = (p.y - p.py) * fr, vz = (p.z - p.pz) * 0.995;
      p.px = p.x; p.py = p.y; p.pz = p.z; p.x += vx; p.y += vy; p.z += vz - 9.8 * h * h;
    }
    // tambaleo: la pelvis es arrastrada y los pies la siguen
    if (this.stag && t < this.stag.T) { const k = 1 - t / this.stag.T, dx = this.stag.v[0] * h * k, dy = this.stag.v[1] * h * k; for (const p of P) { if (PT[P.indexOf(p)].startsWith('ft') && ((t * 3.2) % 1 < 0.5) === (P.indexOf(p) === IX.ftL)) continue; p.x += dx; p.y += dy; p.px += dx; p.py += dy; } }
    // músculos: llevan cada punto hacia la pose de reposo relativa a la pelvis
    if (sT + sL + sA + sP > 0.001) {
      const pe = P[IX.pelvis], c = Math.cos(this.fa), s = Math.sin(this.fa), rp = this.restPelvis;
      if (sP > 0) { const dz = (rp[2] - pe.z) * sP * 0.35; pe.z += dz; pe.pz += dz * 0.85; }
      for (let i = 0; i < P.length; i++) {
        const g = GROUP[PT[i]], k = g === 't' ? sT : g === 'l' ? sL : g === 'a' ? sA : 0; if (k <= 0) continue;
        const l = this.rest[i], lx = l[0] - rp[0], ly = l[1] - rp[1], lz = l[2] - rp[2];
        const tx = pe.x + lx * c - ly * s, ty = pe.y + lx * s + ly * c, tz = pe.z + lz, p = P[i], kk = k * (g === 'l' ? 0.3 : 0.22);
        // corrección posicional (mueve también la posición previa): sujeta sin inyectar energía
        const ddx = (tx - p.x) * kk, ddy = (ty - p.y) * kk; p.x += ddx; p.y += ddy; p.px += ddx * 0.85; p.py += ddy * 0.85;
        if (g !== 'l' || PT[i].startsWith('kn')) { const ddz = (tz - p.z) * kk; p.z += ddz; p.pz += ddz * 0.85; }
      }
    }
    // rigidez muscular: cada articulación frena el movimiento relativo de sus dos huesos (sin tirar hacia ninguna pose).
    // Es fuerte al principio (tono residual) y se relaja en unos segundos hasta una amortiguación mínima
    { const jd = 0.05 + 0.16 * Math.exp(-t / 1.6);
      for (const c of this.C) { const a = P[c.a], b = P[c.b];
        const rx = (b.x - b.px) - (a.x - a.px), ry = (b.y - b.py) - (a.y - a.py), rz = (b.z - b.pz) - (a.z - a.pz), k = jd * 0.5;
        a.px -= rx * k; a.py -= ry * k; a.pz -= rz * k; b.px += rx * k; b.py += ry * k; b.pz += rz * k; } }
    // restricciones
    for (let it = 0; it < 8; it++) {
      for (const c of this.C) { const a = P[c.a], b = P[c.b]; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6, k = ((d - c.len) / d) * 0.5;
        a.x += dx * k; a.y += dy * k; a.z += dz * k; b.x -= dx * k; b.y -= dy * k; b.z -= dz * k; }
      for (const c of this.M) { const a = P[c.a], b = P[c.b]; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6; if (d >= c.min) continue; const k = ((d - c.min) / d) * 0.5;
        a.x += dx * k; a.y += dy * k; a.z += dz * k; b.x -= dx * k; b.y -= dy * k; b.z -= dz * k; }
      for (const c of this.X) { const a = P[c.a], b = P[c.b]; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6; if (d <= c.max) continue; const k = ((d - c.max) / d) * 0.5;
        a.x += dx * k; a.y += dy * k; a.z += dz * k; b.x -= dx * k; b.y -= dy * k; b.z -= dz * k; }
      if (it % 2 === 1) this.limits();
      for (let i = 0; i < P.length; i++) { const p = P[i];
        if (p.z < p.r) { if (!this.events.has(i) && p.pz - p.z > 0.01) { if (i === IX.neck || i === IX.pelvis) { this.events.add(i); emit(i === IX.pelvis ? 'pelvis' : 'chest'); } else if (i === IX.head) { this.events.add(i); emit('head'); } }
          p.z = p.r; }
        // muros: no atravesar celdas bloqueadas a la altura del punto
        if (W) { const ci = W.idx(this.ox + p.x, this.oy + p.y); if (ci >= 0 && W.block[ci] && p.z < Math.max(0.9, W.top[ci])) { p.x = p.px; p.y = p.py; } }
      }
    }
  }
  // dibujo cenital en cm: piernas, tronco, brazos y cabeza ordenados por altura
  draw(g, k, headG) {
    const P = this.P, S = LIE * 100, q = (n) => P[IX[n]]; // mismas proporciones que de pie: hombros, casco y miembros del mismo grueso, y el largo algo recogido
    const n = this.normal(), up = n[2] * this.sgn / (Math.hypot(n[0], n[1], n[2]) || 1); // >0 boca arriba
    const items = [];
    const seg = (a, b, w, col, zAdd = 0) => items.push({ z: (q(a).z + q(b).z) / 2 + zAdd, f: () => { const A = q(a), B = q(b); g.lineStyle({ width: w * (1 + A.z * 0.06), color: col, alpha: 1, cap: 'round', join: 'round' }).moveTo(A.x * S, A.y * S).lineTo(B.x * S, B.y * S); } });
    const pants = k.pants, pantsD = shade(k.pants, 0.82), uni = k.uni, uniD = shade(k.uni, 0.8);
    for (const sd of ['L', 'R']) {
      seg('hip' + sd, 'kn' + sd, 12.2, sd === 'L' ? pantsD : pants); seg('kn' + sd, 'ft' + sd, 10, sd === 'L' ? pantsD : pants);
      items.push({ z: q('ft' + sd).z + 0.01, f: () => { const K = q('kn' + sd), F = q('ft' + sd); const a = Math.atan2(F.y - K.y, F.x - K.x), len = Math.hypot(F.x - K.x, F.y - K.y);
        const bl = 8 + 6 * clamp(1 - len / 0.45, 0, 1); g.lineStyle(0).beginFill(k.boot).drawEllipse(F.x * S, F.y * S, 5.8, 5.5).endFill();
        g.beginFill(k.boot).drawCircle(F.x * S + Math.cos(a) * bl * 0.4, F.y * S + Math.sin(a) * bl * 0.4, 5.2).endFill(); } });
      seg('sh' + sd, 'el' + sd, 9.5, sd === 'L' ? uniD : uni, 0.02); seg('el' + sd, 'h' + sd, 8.5, sd === 'L' ? uniD : uni, 0.02);
      items.push({ z: q('h' + sd).z + 0.03, f: () => { const H = q('h' + sd); g.lineStyle(0).beginFill(k.glove).drawCircle(H.x * S, H.y * S, 4.4).endFill(); } });
    }
    // tronco: pecho y abdomen como elipses orientadas por la columna y el eje de hombros (con escorzo real),
    // chaleco con portacargadores si yace boca arriba, mochila o espalda si yace boca abajo
    items.push({ z: (q('neck').z + q('pelvis').z) / 2, f: () => {
      const a = q('shL'), b = q('shR'), ne = q('neck'), pe = q('pelvis'), hl = q('hipL'), hr = q('hipR');
      let sx = ne.x - pe.x, sy = ne.y - pe.y; const Ls = Math.hypot(sx, sy); if (Ls < 1e-3) { sx = Math.cos(this.fa); sy = Math.sin(this.fa); } else { sx /= Ls; sy /= Ls; }
      const sang = Math.atan2(sy, sx), Wsh = Math.hypot(b.x - a.x, b.y - a.y), Whp = Math.hypot(hr.x - hl.x, hr.y - hl.y);
      const P2 = (t) => [(ne.x + (pe.x - ne.x) * t) * S, (ne.y + (pe.y - ne.y) * t) * S];
      const ell = (c, rs, ru, col) => { const pts = []; for (let k = 0; k < 18; k++) { const t = (k / 18) * 6.2832, ls = Math.cos(t) * rs, lu = Math.sin(t) * ru; pts.push(c[0] + ls * sx - lu * sy, c[1] + ls * sy + lu * sx); } g.beginFill(col).drawPolygon(pts).endFill(); };
      const rect = (c, rs, ru, col, rr = 0.25) => { const pts = []; for (let k = 0; k < 20; k++) { const t = (k / 20) * 6.2832, cs = Math.cos(t), sn = Math.sin(t); const e = 1 - rr, ls = Math.sign(cs) * Math.pow(Math.abs(cs), e) * rs, lu = Math.sign(sn) * Math.pow(Math.abs(sn), e) * ru; pts.push(c[0] + ls * sx - lu * sy, c[1] + ls * sy + lu * sx); } g.beginFill(col).drawPolygon(pts).endFill(); };
      const C = P2(0.28), A = P2(0.72), half = Math.max(8, Wsh * S / 2 + 6), halfH = Math.max(7, Whp * S / 2 + 6);
      g.lineStyle(0);
      ell(P2(1.0), 10, halfH, pantsD); // caderas
      ell(A, 15, halfH * 0.95 + 1.5, uniD); ell(C, 17, half + 1.5, uniD); ell(A, 13.5, halfH * 0.95, uni); ell(C, 15.5, half, uni);
      const V = P2(0.45);
      rect(V, 17.5, half * 0.82, shade(k.vest, 0.72)); rect(V, 16, half * 0.76, k.vest);
      if (up > 0) { for (const t of [-0.55, 0, 0.55]) { const cx = V[0] - sx * 7 - sy * t * half * 0.9, cy = V[1] - sy * 7 + sx * t * half * 0.9; g.beginFill(shade(k.pouch, 0.78)).drawCircle(cx, cy, 3.8).endFill(); g.beginFill(k.pouch).drawCircle(cx - 0.6, cy - 0.6, 3).endFill(); } }
      else if (k.pack) { rect(P2(0.42), 13, half * 0.62, shade(k.pack, 0.75)); rect(P2(0.42), 11.5, half * 0.55, k.pack); }
      else { g.lineStyle(2, shade(k.vest, 0.6), 0.9).moveTo(V[0] + sx * 8 - sy * half * 0.4, V[1] + sy * 8 + sx * half * 0.4).lineTo(V[0] + sx * 8 + sy * half * 0.4, V[1] + sy * 8 - sx * half * 0.4).lineStyle(0); }
      // cinturón
      const Bt = P2(0.84); g.lineStyle(3, 0x1e1c18, 0.9).moveTo(Bt[0] - sy * halfH, Bt[1] + sx * halfH).lineTo(Bt[0] + sy * halfH, Bt[1] - sx * halfH).lineStyle(0);
    } });
    items.sort((p, r) => p.z - r.z);
    g.clear(); for (const it of items) it.f(); g.lineStyle(0);
    // cabeza: reutiliza el gráfico del casco/pañuelo. La frente va hacia donde mira el pecho: boca arriba queda del lado de los pies, boca abajo del
    // lado contrario, y de pie o sentado hacia delante
    const H = q('head'), N = q('neck'); headG.visible = true; if (headG.parent !== g.parent) g.parent.addChild(headG);
    headG.position.set(H.x * S, H.y * S); headG.scale.set(1 + H.z * 0.05);
    { const nl = (this.sgn || 1) / (Math.hypot(n[0], n[1], n[2]) || 1), vx = H.x - N.x, vy = H.y - N.y, vl = Math.hypot(vx, vy, H.z - N.z) || 1, fx = n[0] * nl - vx / vl * up, fy = n[1] * nl - vy / vl * up; if (Math.hypot(fx, fy) > 0.08) headG.rotation = Math.atan2(fy, fx); }
    if (up < 0 && !this.flipped) { this.flipped = true; } headG.alpha = 1;
  }
}
const ease = (t) => t * t * (3 - 2 * t);
function lerp2(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

// arma suelta (cae al morir) — gráfico independiente en cm
export function droppedGun(id) { const g = new PX.Graphics(); drawGun(g, id); const c = new PX.Container(); c.addChild(g); g.position.set(-(GUNS[id].len || 20) / 2, 0); c.scale.set(0.01); return c; }
