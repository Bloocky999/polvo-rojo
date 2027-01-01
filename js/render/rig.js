// Personaje articulado (vista cenital, unidades en cm). Piernas que siguen el desplazamiento,
// torso que sigue al arma, brazos resueltos por cinemática inversa hacia las empuñaduras,
// animaciones de apuntado, carrera, recarga (cambio de cargador), retroceso, impacto y caída.
import { UNIT_GUNS, UNIT_MAGS } from './unitGuns.js';
import { canStep, CANT } from '../sim/weapons.js';
import { DRAW, KNEEL, CIVIL, cuffs } from './gestures.js';
import { clamp, lerp, angDiff, RNG } from '../core/util.js';
import { lying, STAND, SEAT } from './downed.js';
import { careDraw, jolt } from './care.js';
import { spring, nudge, foot, cycle, reachOf, HEFT } from './motion.js';
import { BeltParts, FAMILY, BELT, kf, layBelt } from './reload.js';
import { gunWork, checkPose } from './handwork.js';
import { paintGun, gunTex, PORT, LEVER } from './gunArt.js';
import { Reflex } from './reflex.js';
import { stand } from './shade.js';
import { Skin, Parts, clothTex, news, ARM1, LEG1, LONG, HALF } from './skins.js';
const PX = window.PIXI;
const C = (s) => parseInt(s.slice(1), 16);
const shade = (c, f) => { let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; r = Math.min(255, r * f) | 0; g = Math.min(255, g * f) | 0; b = Math.min(255, b * f) | 0; return (r << 16) | (g << 8) | b; };

// geometría de cada arma (cm): culata, cajón, guardamanos, cañón, posiciones de las manos
export const GUNS = {
  m4: { len: 84, grip: [25.5, 3.2], sup: [54, -0.5], mag: [33.5, 4], optic: [29.5, 39], light: 1 },
  akm: { len: 88, grip: [27, 3.2], sup: [62, -0.5], mag: [41.5, 5], curved: 1 },
  ak74: { len: 94, grip: [25.5, 3.2], sup: [60, -0.5], mag: [40.5, 5], curved: 1 },
  pkm: { len: 118, grip: [32, 3.2], sup: [64, -1], mag: [52, 9], box: 1 },
  m4gl: { len: 84, grip: [25.5, 3.2], sup: [58, -0.5], mag: [33.5, 4], optic: [29.5, 39], light: 1, gl: 1 },
  m249: { len: 104, grip: [31, 3.2], sup: [66, -1], mag: [49, 8], box: 1 },
  mk14: { len: 92, grip: [23, 3.2], sup: [58, -0.5], mag: [38.5, 4.5], scope: 1 },
  svd: { len: 122, grip: [26.5, 3.2], sup: [66, -0.5], mag: [46.5, 5], scope: 1 },
  rpk: { len: 104, grip: [24, 3.2], sup: [58, -0.5], mag: [38, 6], curved: 1 },
  m1014: { len: 100, grip: [30, 3.2], sup: [66, -0.5], mag: [44, 3] },
  rpg: { len: 118, grip: [64, 3.6], sup: [55, 3], mag: [44, 3] },
  at4: { len: 70, grip: [46, 3.5], sup: [60, -0.5], mag: [52, 3] },
  ...UNIT_GUNS,
  g19: { len: 19, grip: [30, 1.5], sup: [31, -1.5], pistol: 1, col: 0x1b1c1e },
};
// cargador (o cohete) aparte, para poder quitarlo; devuelve dónde tiene el centro
const MAGS = { ...UNIT_MAGS, m4: 'mag_ar', m4gl: 'mag_ar', mk14: 'mag_mk', svd: 'mag_svd', g19: 'mag_g19', akm: 'mag_ak', rpk: 'mag_ak', ak74: 'mag_ak74' };
function drawMag(g, id) {
  const [x] = GUNS[id].mag || [0]; g.clear(); if (id === 'rpg') paintGun(g, 'rocket', -108); else if (MAGS[id]) paintGun(g, MAGS[id]);
  if (id !== 'rpg') g.scale.y = -1; else g.scale.y = 1; return GUNS[id].pistol ? [28, -6] : id === 'rpg' ? [108, 0] : [x + 3, 0]; // en el eje: desde arriba lo tapa el cajón y solo asoma al ladear el arma
}
// el arma vista desde arriba (gunArt.js). bare: sin lo que se mueve aparte al recargar
function drawGun(g, id, bare) {
  g.clear(); if (GUNS[id].pistol) { g.beginFill(0x0f1011).drawRoundedRect(21.4, -1.5, 19.4, 3, 0.7).endFill().beginFill(0x6d7175).drawRect(30, -0.8, 11.2, 1.6).endFill(); if (!bare) paintGun(g, id); return; }
  if (!bare) { if (id === 'rpg') paintGun(g, 'rocket'); else if (id === 'm4gl') paintGun(g, 'tube203', 0, 1.6); if (MAGS[id]) paintGun(g, MAGS[id], GUNS[id].mag[0] + 3, 2.2); }
  const B = BELT[id]; if (B && !bare) paintGun(g, 'box_' + id, B.box[0] + B.box[2] / 2, B.side * (B.box[1] + B.box[3] / 2)); paintGun(g, id); if (bare) return; if (LEVER[id]) drawLever(g, id); if (PORT[id]) drawPort(g, id);
  if (B) { layBelt(g, id); paintGun(g, 'cov_' + id, B.cov[0]); }
}
function drawLever(g, id) { const [a, b, y] = LEVER[id]; g.beginFill(0x0b0b0c).drawRoundedRect(a - 0.25, 1.7, b - a + 0.5, y - 1.45, 0.6).endFill().beginFill(0x494d51).drawRoundedRect(a, 1.9, b - a, y - 1.9, 0.5).endFill().beginFill(0x8e9397).drawRect(a + 0.3, 2.1, 0.35, y - 2.6).endFill(); }
function drawPort(g, id) { const [a, y, b, z] = PORT[id]; g.beginFill(0x8b9094).drawRect(a, y, b - a, z - y).endFill().beginFill(0xc9cdd0).drawRect(a, y + 0.06, b - a, 0.18).endFill(); }
// granada de 60 mm vista de lado, con la punta hacia a. c: color del cuerpo · b: banda
export const MORT = { he: [0x4d5638, 0xd9a93a], smk: [0x8fa695, 0xd9c14a], ill: [0xd4d6cf, 0x2a2a28] };
export function drawShell(g, x, y, a, sh = 'he', s = 1, ch = 0) { const [c, b] = MORT[sh] || MORT.he, q = Math.cos(a), n = Math.sin(a), P = (L) => L.flatMap(([u, v]) => [x + (u * q - v * n) * s, y + (u * n + v * q) * s]); g.beginFill(0x24261f).drawPolygon(P([[-15, -2.7], [-10, -2.7], [-10, 2.7], [-15, 2.7]])).endFill(); g.beginFill(0x3a3c34).drawPolygon(P([[-11, -1.1], [-4, -1.4], [-4, 1.4], [-11, 1.1]])).endFill(); g.beginFill(c).drawPolygon(P([[-5, -1.8], [-1, -3], [6, -3], [10, -1.9], [10, 1.9], [6, 3], [-1, 3], [-5, 1.8]])).endFill(); g.beginFill(0xffffff, 0.14).drawPolygon(P([[-3, -2.2], [6, -2.5], [8, -1.6], [-3, -1.2]])).endFill(); g.beginFill(b).drawPolygon(P([[4.6, -3], [6, -3], [6, 3], [4.6, 3]])).endFill(); g.beginFill(0xb9b6a8).drawPolygon(P([[10, -1.7], [14, -0.5], [14, 0.5], [10, 1.7]])).endFill(); for (let k = 0; k < ch; k++) g.beginFill(0x6b6248).drawPolygon(P([[-9.9 + k, -2.5], [-9 + k, -2.5], [-9 + k, 2.5], [-9.9 + k, 2.5]])).endFill().beginFill(0xe9ddb4).drawPolygon(P([[-9.8 + k, -2.2], [-9.2 + k, -2.2], [-9.2 + k, 2.2], [-9.8 + k, 2.2]])).endFill(); } // anillos de pólvora en la cola
// envolvente convexa (para la silueta del tronco volcado)
function hull(P) { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), H = []; for (const pass of [P, P.slice().reverse()]) { const s = H.length; for (const p of pass) { while (H.length >= s + 2 && X(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } H.pop(); } return H; }
const grey = (f) => { const v = Math.max(0, Math.min(255, Math.round(f * 255))); return v << 16 | v << 8 | v; };
// sentado en el suelo: una pierna estirada y la otra con la rodilla en alto (más clara, está más cerca)
function drawSeat(g, S) {
  g.begin(); g.put(S.get('hips'), 0, 0); g.seg(S.get('thigh:L'), [2, -8], [36, -12], LEG1).tint = grey(0.9); g.seg(S.get('shin:L'), [36, -12], [66, -15], 28, 1, grey(0.88)); g.put(S.get('boot:L'), 69, -15.5, -0.25, 0.62, 1.05); g.put(S.get('boot:R'), 41, 15.5, 0.04, 0.92); g.seg(S.get('shin:R'), [31, 14], [39, 15], 28); g.seg(S.get('thigh:R'), [2, 9], [32, 14], LEG1, 1.05); g.end();
}
// sentado para curarse una pierna: esa, estirada delante; la otra, recogida de lado. Las medidas las usa también tend() para saber dónde está la herida
const SITLEG = [33, 11.5];
function drawTend(g, S, e) {
  const E = e > 0 ? 'R' : 'L', O = e > 0 ? 'L' : 'R'; g.begin(); g.put(S.get('hips'), -4, 0); g.seg(S.get('shin:' + O), [20, -e * 21], [1, -e * 19], 28, 1, grey(0.82)); g.put(S.get('boot:' + O), -3, -e * 18, 2.6 * -e, 0.8); g.seg(S.get('thigh:' + O), [-3, -e * 8], [21, -e * 20], LEG1, 1, grey(0.92)); g.put(S.get('boot:' + E), 73, e * 13.5, e * 0.25, 0.7, 1.02); g.seg(S.get('shin:' + E), [39, e * 12], [69, e * 13], 28, 1, grey(0.93)); g.seg(S.get('thigh:' + E), [-2, e * 8], [40, e * 12], LEG1, 1.02); g.end();
}
// de pie, recostado: un pie plantado delante y la otra rodilla doblada, con la suela en la pared
function drawLean(g, S, k) {
  g.begin(); g.put(S.get('boot:R'), 11, 9.5); g.seg(S.get('shin:R'), [2, 9.5], [9, 9.5], 28, 1, grey(0.8)); g.seg(S.get('thigh:R'), [-2, 8.5], [6, 9.5], LEG1, 1, grey(0.9)); g.seg(S.get('shin:L'), [16, -10], [2, -9.5], 28, 1, grey(0.75)); g.seg(S.get('thigh:L'), [-2, -8.5], [16, -10], LEG1, 1.03); if (k.thobe) g.put(S.get('skirt'), 0, 0, 0, 0.9, 0.95); else g.put(S.get('hips'), 0, 0); g.end();
}
function drawLegs(g, S, k, ph, amp, crouch, kick = 0, ln = null, limp = 0, run = 0, dir = 0) {
  g.begin();
  if (ln && Math.abs(ln[0]) + Math.abs(ln[1]) > 0.02) { // peso cargado sobre la pierna del lado al que se inclina; la otra, estirada
    const s = Math.sin(ph) * amp, kx = crouch ? 9 : 0, sp = crouch ? 13 : 11.5, hx = ln[0] * 5.9, hy = ln[1] * 5.9;
    for (const sd of [-1, 1]) { const e = sd > 0 ? 'R' : 'L', w = clamp(sd * ln[1] - sd * ln[0] * 0.8, -1, 1), o = w * 7 + 1, q = Math.hypot(ln[0], ln[1]), fx = 5 + sd * -s + kx + ln[0] * o, fy = sd * (sp + 2.5 * q) + ln[1] * o, kn = [(hx - 2 + fx) / 2 + (crouch ? 5 : 1), (hy + sd * 7 + fy) / 2 + sd * 1.5]; g.put(S.get('boot:' + e), fx, fy); g.seg(S.get('shin:' + e), kn, [fx - 5, fy], 28, 1, grey(0.84)); g.seg(S.get('thigh:' + e), [hx - 2, hy + sd * 7], kn, LEG1, 1, grey(0.93)); }
    g.end(); return; }
  const u = ph / 6.28318, kx = crouch ? 9 : 0, sp = crouch ? 13 : 10.5, kk = Math.sin(Math.min(1, kick) * Math.PI) * 34, moving = clamp(amp / 14, 0, 1); // cojo: la pierna mala apenas adelanta
  // cada pierna va de la cadera al pie, con la rodilla por delante cuando la lleva en el aire; la que queda atrás, más oscura
  const D = [], cd = Math.cos(dir), sdr = Math.sin(dir); for (const sd of [-1, 1]) { const [q, up] = foot(u + (sd > 0 ? 0.5 : 0), run), A = amp * ((sd < 0 ? limp < 0 : limp > 0) ? 0.4 : 1), ox = q * A * cd, oy = q * A * sdr * 0.72, fx = 5 + ox + kx + (sd > 0 ? kk : 0), lift = up * moving, fy = sd * (sp - lift * 2.2 - moving * 1.2 + Math.abs(sdr) * 2) + oy, hx = -3, hy = sd * 6.5, knx = (hx + fx) / 2 + 4 * lift + (crouch ? 7 : 1.5), kny = (hy + fy) / 2 + sd * (crouch ? 4 : 1); D.push({ fx, fy, hx, hy, knx, kny, lift, back: clamp(-q, 0, 1) * moving, sd }); }
  D.sort((p, q) => p.lift - q.lift); for (const L of D) {
    const e = L.sd > 0 ? 'R' : 'L', c = 0.92 - 0.16 * L.back + 0.08 * L.lift, heel = L.back * (1 - L.lift) * 0.5 + L.lift * 0.25, kn = [L.knx, L.kny];
    g.put(S.get('boot:' + e), L.fx, L.fy, Math.atan2(L.fy - L.hy, 60) * 0.5, 1 - heel * 0.45, 1, grey(0.94 + 0.06 * L.lift)); g.seg(S.get('shin:' + e), kn, [L.fx - 4, L.fy], 28, 1, grey(c - 0.05)); g.seg(S.get('thigh:' + e), [L.hx, L.hy], kn, LEG1, 1 + 0.05 * L.lift, grey(c)); }
  if (k.thobe) { const s = Math.abs(D[0].fx - D[1].fx); g.put(S.get('skirt'), -1 + kx * 0.3, 0, 0, 0.94 + s * 0.006, 0.97); } else g.put(S.get('hips'), 0, 0);
  g.end();
}
// posición de cada zona herida en coordenadas del tronco (cm; x adelante, y a la derecha)
const set = (s, q) => { s.texture = q.t; s.anchor.set(q.ax, q.ay); s.scale.set(q.s); }, dye = (q, v) => { if (q instanceof Parts || !q.children.length) q.tint = v; else for (const s of q.children) if ('tint' in s) s.tint = v; };
const CAREACT = /^(bandage|aid|take)$/; const WOUND = { armL: [14, -25], armR: [14, 25], legL: [24, -12], legR: [24, 12], thorax: [7, -3], stomach: [2, 5], head: [8, 0] };

// brazo estirado, en planta (cm): hasta aquí llega la mano; el hombro adelanta un poco antes de llegar al tope
// los tubos que lleva a la espalda, por encima de la mochila y cruzados: la boca asoma tras el hombro izquierdo. SLUNG: dónde queda el centro del haz y su giro
const SLUNG = [-20.5, -Math.PI / 2 + 0.27], TUBES = {};
const tubePiece = (n) => TUBES[n] || (() => { const t = gunTex('at4_x' + n); return (TUBES[n] = { t: t.tex, ax: -t.x / t.w, ay: 0.5, s: t.w / t.tex.width }); })();
function putTubes(g, n, x, y, r, k = 1, tint = 0xffffff) { const q = tubePiece(n); g.put(q, x - 0.9, y + 1.1, r, k * 1.02, k * 1.05, 0x000000).alpha = 0.38; g.put(q, x, y, r, k, k, tint).alpha = 1; }
const SHOULDER = { at4: [-20, 14.2], rpg: [-38, 14.2] }, HANDS2 = /^(bandage|aid|treat|extract|drag|switch|mortar|throw)$/; // dónde queda el origen del arma para que el tubo descanse en el hombro
const ARM = 53, SHO = 6, REACH = ARM + SHO, SH = [[4, 18], [4, -18]];
const STOW = [13, 13, -1.05, 0.5]; // arma recogida: x, y, giro y escorzo
// un cuerpo tendido se dibuja a esta escala: a tamaño real (1,80 m de largo) parecía mucho mayor que alguien de pie, al que se le ven solo los hombros
export const LIE = 0.84;
export class Rig {
  // tubos AT4 que lleva a la espalda ahora mismo
  tubes(n) { if ((this.k.tubesN ?? this.k.tubes ?? 0) === n) return; this.k.tubesN = n; this.haul(); }
  // casco y portaplacas que lleva ahora mismo: quien se los quita se queda sin ellos, y a quien se los dan se le ven
  wear(h, v) { const k = this.k; h = h ? 1 : 0; v = v ? 1 : 0; if ((k.wearH ?? (k.head === 'helmet' ? 1 : 0)) !== h) { k.wearH = h; this.hat(); } if ((k.wearV ?? (k.civ ? 0 : 1)) !== v) { k.wearV = v; this.dress(); } }
  // qué cabeza y qué tronco tocan. Un vecino con chaleco prestado lleva uno cualquiera encima de su ropa
  get headKind() { const k = this.k; if (this.unhat) return k.head === 'helmet' ? 'bare' : k.head; return k.wearH === undefined ? k.head : k.wearH ? 'helmet' : k.head === 'helmet' ? 'bare' : k.head; }
  get vested() { const k = this.k; return (k.wearV ?? (k.civ ? 0 : 1)) ? 1 : 0; }
  get body9() { const k = this.k; if (!(k.civ && this.vested)) return this.skin; return this.skV || (this.skV = new Skin(Object.assign({}, k, { rigk: 'vest', rigc: '#474c38' }))); }
  hat() { set(this.headS, this.skin.get((this.lying || 'head') + ':' + this.headKind)); if (this.nv) this.nv.visible = this.headKind === 'helmet' && !this.lying; }
  dress() { set(this.torsoS, this.body9.get('torso:' + this.vested)); }
  // lo que lleva cruzado a la espalda
  haul() { const k = this.k, n = Math.min(3, k.tubesN ?? k.tubes ?? 0), B = this.back; B.begin(); this.slung.begin(); if (n) putTubes(this.slung, n, SLUNG[0], 0, SLUNG[1]); this.slung.end(); if (k.mort) B.put(this.skin.get('load:' + (k.mort === 'm2t' || k.mort === 'm240' ? k.mort : 'mort')), 0, 0); B.end(); }
  // visor: 0 subido sobre el casco, 1 bajado. A mitad de camino pasa de un dibujo al otro
  nvPose(k) { this.nvK = k; const d = k > 0.45 ? 1 : 0, q = this.skin.get('nvg:' + d); set(this.nv, q); if (d) { this.nv.position.x = (k - 1) * 6; this.nv.scale.x = q.s * (0.72 + 0.28 * k); } else { this.nv.position.x = k * 9; this.nv.scale.x = q.s * (1 + k * 0.5); } }
  // tendido boca arriba se le ve la cara, y muerto boca abajo, la nuca ('face', 'nape'); de pie o reptando, la coronilla
  look9(m) { if (this.lying !== m) { this.lying = m; this.hat(); } }
  // mortero a la espalda
  load(v) { if ((this.k.mort || 0) === v) return; this.k.mort = v; this.haul(); }
  constructor(kit, gunId) {
    this.lowT = 0; this.emberT = 0; this.S = {}; this.twist = 0;
    this.k = kit; this.gunId = gunId;
    this.root = new PX.Container(); this.root.scale.set(0.01);
    this.shadow = new PX.Graphics(); // silueta en el suelo (shade.js), en metros
    this.skin = new Skin(kit); this.legs = new Parts(); this.waist = new PX.Graphics(); this.drag = new Parts(); this.upper = new PX.Container(); this.torso = new PX.Container(); this.back = new Parts(); this.torsoS = new PX.Sprite(); this.slung = new Parts(); this.torso.addChild(this.back, this.torsoS, this.slung); this.arms = new Parts(); this.armsL = new Parts(); // la izquierda, cuando trabaja por debajo del arma
   
    this.gun = new PX.Container(); this.gunG = new PX.Graphics(); this.magG = new PX.Graphics(); this.boltG = new PX.Graphics(); this.portG = new PX.Graphics(); this.glG = new PX.Graphics(); this.gun.addChild(this.magG, this.glG, this.gunG, this.portG, this.boltG); this.head = new PX.Container(); this.headS = new PX.Sprite(); this.head.addChild(this.headS); this.lying = ''; if (kit.shield) this.shG = shieldArt(kit);
    this.fxG = new PX.Graphics(); this.fxU = new PX.Graphics(); // fxU: lo que tiene entre manos, por debajo de su propia cabeza
    this.fxP = new PX.Graphics(); this.fxB = new PX.Graphics(); this.fxA = new PX.Graphics(); // fxP: sobre el cuerpo que se atiende, por debajo de todo él; fxB: ceñido a su pecho, bajo los brazos; fxA: lo que llevan los dedos, o lo que va sobre el brazo que ofrece
    this.ovS = new PX.Graphics(); this.layers(false);
    this.root.addChild(this.legs, this.waist, this.drag, this.upper);
    this.haul(); this.dress(); this.hat(); this.buildGun(gunId); if (kit.head === 'helmet' && kit.headset) { this.nv = new PX.Sprite(); this.nvPose(0); this.head.addChild(this.nv); }
    if (kit.head === 'helmet') { const m = (this.masG = new PX.Graphics()); m.beginFill(0x17191a).drawRoundedRect(4, -6.2, 11.5, 12.4, 4.6).endFill().beginFill(0x2b3032).drawRoundedRect(9, -5, 6.4, 10, 3.6).endFill().beginFill(0x0e0f10).drawCircle(14.2, -4.9, 3.1).drawCircle(14.2, 4.9, 3.1).endFill().beginFill(0x3c4346).drawCircle(14.6, -4.9, 2).drawCircle(14.6, 4.9, 2).endFill().beginFill(0x8fb3bd, 0.5).drawEllipse(8.6, -2.6, 1.5, 1.9).drawEllipse(8.6, 2.6, 1.5, 1.9).endFill(); m.visible = false; this.head.addChildAt(m, 0); }
    this.legAng = 0; this.ph = 0; this.flinch = 0; this.deadT = -1; this.ads = 0; this.sprint = 0; this.crouch = 0;
  }
  // orden del tronco: con el arma en alto, la cabeza queda debajo de ella y de los brazos (ovS: la sombra que el arma les echa)
  layers(up) { this.ovZ = up; const dn = this.gunDn ? [this.gun] : [], g = this.gunDn ? [] : [this.gun]; this.upper.addChild(...(up ? [this.fxP, ...dn, this.torso, this.head, this.ovS, this.fxB, this.armsL, this.fxA, ...g, this.arms, this.fxU, this.fxG] : [this.fxP, ...dn, this.torso, this.ovS, this.fxB, this.armsL, this.fxA, ...g, this.arms, ...(this.shG ? [this.shG] : []), this.fxU, this.head, this.fxG])); }
  // el arma, a la espalda o en el suelo: por debajo del cuerpo
  stash(v) { if (!!this.gunDn === !!v) return; this.gunDn = v; if (this.head.parent === this.upper) this.layers(!!this.ovZ); }
  // supresor en la boca del cañón. Mientras se enrosca se le ve girar por la raya que lleva pintada. wear: lo quemado que está
  setSil(on, wear = 0) {
    const key = on ? this.gunId + (wear >= 1 ? 'x' : wear > 0.4 ? 'q' : '') : ''; if (key === this.silK) return; this.silK = key; const g = this.silG || (this.silG = new PX.Graphics()); if (!g.parent) { this.gun.addChildAt(g, 0); this.silM = new PX.Graphics(); g.addChild(this.silM); } g.clear(); this.silM.clear(); this.canAt = null; if (!on) return; const G = GUNS[this.gunId], P = G.pistol, L = P ? 40 : G.len, n = P ? 13 : this.gunId === 'mk14' ? 20 : 17, r = P ? 1.7 : 2.1, c = wear >= 1 ? [0x070606, 0x1c1817, 0x2b2422] : wear > 0.4 ? [0x0c0b0b, 0x2b2320, 0x4a3a30] : [0x0c0d0e, 0x2a2d30, 0x43474b]; this.canAt = { n, r, L };
    if (wear < 1) paintGun(g, 'can' + (P ? 'p' : this.gunId === 'mk14' ? 'm' : '') + (wear > 0.4 ? 'q' : ''), L); if (wear >= 1) { /* hinchado, teñido por el calor, con la raja a lo largo y la boca desgarrada */ g.clear(); const E = [L - 3.5, -r, L + 1, -r, L + n * 0.33, -r - 0.75, L + n * 0.6, -r - 0.15, L + n - 2, -r + 0.1, L + n - 1.2, -r + 1, L + n - 2.4, 0.2, L + n - 0.9, r - 0.6, L + n - 2.6, r + 0.2, L + n * 0.6, r + 0.2, L + n * 0.33, r + 0.7, L + 1, r, L - 3.5, r]; g.beginFill(0x0a0a0a).drawPolygon(E).endFill(); for (const [a, b, c0] of [[-2.8, 0.06, 0x3a3d40], [0.06, 0.2, 0x5b5548], [0.2, 0.32, 0x50423b], [0.32, 0.55, 0x3f3a46], [0.55, 0.76, 0x35414c], [0.76, 0.88, 0x3a3532]]) { const x0 = a < 0 ? L + a : L + n * a, x1 = L + n * b, m = r - 0.5 + (a > 0.1 && a < 0.5 ? 0.5 : 0); g.beginFill(c0).drawRect(x0, -m, x1 - x0, m * 2).endFill(); } g.beginFill(0x030303).drawPolygon([L + n * 0.16, -0.3, L + n * 0.36, -0.95, L + n * 0.56, -0.5, L + n * 0.82, 0.8, L + n * 0.54, 0.35, L + n * 0.34, 0.5]).endFill(); }
    this.silM.beginFill(0xd8dcd6, 0.85).drawRect(L + n * 0.2, -0.3, n * 0.5, 0.6).endFill(); this.silM.visible = false;
  }
  // láser y linterna infrarrojos en los raíles
  setIr(b) { const key = b ? this.gunId + b : ''; if (key === this.irK) return; this.irK = key; const g = this.irG || (this.irG = new PX.Graphics()); if (!g.parent) this.gun.addChild(g); g.clear(); if (!b) return; const L = GUNS[this.gunId].len; if (b & 1) paintGun(g, 'peq', L * 0.6); if (b & 2) paintGun(g, 'irl', L * 0.57, -3.7); }
  // un punto del arma (cm, en su propio dibujo) en el mundo (m)
  gunPoint(x, y) { const u = this.gun, U = this.upper, z = this.root.scale.x, c = Math.cos(u.rotation), s = Math.sin(u.rotation), X = x * u.scale.x, Y = y * u.scale.y, a = (u.position.x + X * c - Y * s) * U.scale.x, b = (u.position.y + X * s + Y * c) * U.scale.y, C = Math.cos(U.rotation), S = Math.sin(U.rotation); return [this.root.position.x + (U.position.x + a * C - b * S) * z, this.root.position.y + (U.position.y + a * S + b * C) * z]; }
  setGun(id) { if (id !== this.gunId) { this.gunId = id; this.buildGun(id); } }
  // el arma y, aparte, lo que se mueve al recargar: cargador, caja y tapa, cerrojo y tubo del M203
  buildGun(id) {
    const own = FAMILY[id] || BELT[id]; drawGun(this.gunG, id, !!own); if (this.belt) { this.belt.root.destroy({ children: true }); this.belt.under.destroy({ children: true }); this.belt = null; } this.magG.visible = false; this.boltG.clear(); this.portG.clear(); this.glG.clear(); this.glG.position.set(0, 0);
    if (FAMILY[id] === 'belt') { this.belt = new BeltParts(id); this.gun.addChildAt(this.belt.under, 0); this.gun.addChildAt(this.belt.root, 4); } else if (own && FAMILY[id] !== 'shell') this.magAt = drawMag(this.magG, id);
    if (id === 'm4gl') paintGun(this.glG, 'tube203'); if (GUNS[id].pistol) paintGun(this.boltG, id); else if (own && LEVER[id]) drawLever(this.boltG, id); if (own && PORT[id]) drawPort(this.portG, id); this.gunPose(null);
  }
  gunPose(o, hide) { if (this.belt) { if (o || this.belt.o) this.belt.pose(o); } else if (this.magAt && FAMILY[this.gunId] !== 'shell') { const m = o ? o.mag : { on: !GUNS[this.gunId].pistol, x: 0, y: 0, r: 0 }; this.magG.visible = !!FAMILY[this.gunId] && m.on && !hide; this.magG.position.set(this.magAt[0] + m.x, this.magAt[1] + m.y); this.magG.rotation = m.r; } const bk = o ? o.bolt || o.slide || 0 : 0, W = PORT[this.gunId]; this.boltG.position.x = -bk; if (W) { const s = Math.max(0.02, 1 - bk / (W[2] - W[0])); this.portG.scale.x = s; this.portG.position.x = W[0] * (1 - s); } /* el cerrojo se mete hacia atrás y deja ver la recámara */ this.glG.position.x = o && o.tube ? o.tube : 0; }
  // a: { x, y, aim, vx, vy, crouch, ads, sprint, reload (0..1 o -1), empty, recoil, dead, dt,
  //      act: { type, t (0..1), part, ... } | null, low (arma en bajo/patrulla), stow (recogida contra el pecho, a bordo), look (giro de la cabeza), blind (fuego a ciegas), hurt (zona herida) }
  update(a) {
    const dt = a.dt, k = this.k, G = GUNS[this.gunId], act = a.act;
    this.root.position.set(a.x, a.y); if (this.nw !== news) { this.nw = news; if (this.skin.lent || (this.skV && this.skV.lent)) { this.skin.lent = 0; if (this.skV) this.skV.lent = 0; this.dress(); this.hat(); } } // llevaba ropa prestada mientras le hacían la suya
    if (a.dead) return this.updateDead(a);
    const sp = Math.hypot(a.vx, a.vy); if (a.down || this.dnT > 0) { this.updateDown(a, sp); if (this.dnT > 0) return; }
    const heft = HEFT[this.gunId] || 22; this.ads = clamp(spring(this.S, 'ads', a.ads ? 1 : 0, heft * 0.62, 0.78, dt), -0.05, 1.08); this.sprint = clamp(spring(this.S, 'spr', a.sprint ? 1 : 0, heft * 0.5, 0.8, dt), 0, 1.06); this.crouch = clamp(spring(this.S, 'cr', a.crouch || (act && KNEEL.test(act.type)) ? 1 : 0, 13, 0.8, dt), 0, 1.08);
    const wantLow = (a.low || (act && (act.type === 'smoke' || act.type === 'chat' || act.type === 'drag'))) && !a.ads ? 1 : 0;
    this.lowT = lerp(this.lowT, a.stow ? 0 : wantLow, Math.min(1, dt * 6)); this.stow = lerp(this.stow || 0, a.stow ? 1 : 0, Math.min(1, dt * 9)); if (!a.stow && this.stow < 0.004) this.stow = 0; this.look = lerp(this.look || 0, a.look || 0, Math.min(1, dt * 9));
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
    this.seat = a.sit ? 1 : 0; if (this.seat) { this.legAng = a.sit.look; this.legs.rotation = this.legAng; drawSeat(this.legs, this.skin); } else if (act && act.type === 'bandage' && /leg/.test(act.part || '') && sp < 0.3) { this.legAng = a.aim; this.legs.rotation = a.aim; drawTend(this.legs, this.skin, act.part === 'legR' ? 1 : -1); } else if (a.back && act && act.type === 'smoke') { this.legAng = a.aim; this.legs.rotation = a.aim; drawLean(this.legs, this.skin, k); } else this.legs.rotation = this.legAng, drawLegs(this.legs, this.skin, k, this.ph, vlt ? 26 * vlt : amp, low, kick || vlt * 0.6 || (a.board ? a.board.step : 0), lnl, a.limp || 0, this.run, this.stepDir);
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
      const cm = (n) => { const t = clothTex(n); return { texture: t, matrix: new PX.Matrix(t.cm, 0, 0, t.cm, ux, uy) }; }, shape = (t0, t1, d, n, f) => wg.beginTextureFill(Object.assign(cm(n), { color: grey(f) })).drawPolygon(hull(at(t0, d).concat(at(t1, d))).flat()).endFill();
      const ves = this.vested && (k.camo || k.rigk) ? (k.camo ? k.gear : k.rigc) : 0, sh = k.camo && ves ? '#9a8a6c' : k.cloth;
      shape(0, 1, -1, sh, 0.5); shape(0, 1, 0.6, sh, 0.8);                       // camisa
      shape(0, 0.1, 0, k.cloth2, 0.5); shape(0, 0.02, 1.2, k.cloth2, 0.85);      // cinturón y cadera
      if (ves) { shape(0.5, 1, -0.6, ves, 0.5); shape(0.56, 1, 0.8, ves, 0.82); } // faldón del chaleco
      wg.beginFill(0xffffff, 0.05 * q).drawPolygon(hull(at(0.1, 7.5).concat(at(0.95, 7.5))).flat()).endFill();
    }
    const fx = this.fxG; fx.clear(); this.fxU.clear(); this.fxP.clear(); this.fxB.clear(); this.fxA.clear(); this.gun.scale.set(1, 1); this.upperTwist = 0;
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
    if (a.reload >= 0 && !a.mountHands) {
      const t = Math.min(1, a.reload), pouch = [7 - gx, -13 - gy];
      if (a.gl) { // M203: el tubo corre hacia delante, sale la vaina, entra la granada y se cierra
        const tb = [58, -5], fw = [68, -5]; pose = { mag: { on: true, x: 0, y: 0, r: 0 }, bolt: 0, tube: kf(t, [[0, 0], [0.08, 0], [0.18, 11], [0.74, 11], [0.84, 0]]) }; sup = kf(t, [[0, [50, -4.5]], [0.08, tb], [0.18, fw], [0.38, pouch], [0.45, pouch], [0.58, [49, -10]], [0.66, [49, -4.5]], [0.74, fw], [0.84, tb], [1, [50, -4.5]]]); gr += kf(t, [[0, 0], [0.12, 0.12], [0.7, 0.12], [1, 0]]); gx -= kf(t, [[0, 0], [0.12, 3], [0.8, 3], [1, 0]]); if (t > 0.42 && t < 0.66) pose.shell = [sup[0] + 1, sup[1]];
      } else { pose = gunWork(this.gunId, t, a.empty, G, pouch, a.fast, a.fum); if (pose.look) { head[1] += pose.look * 2.6; headRot += pose.look * 0.16; } if (pose.tw) this.upperTwist += pose.tw; sup = pose.l; grip = pose.r; gr += pose.rot; gx += pose.dx; gy += pose.dy; }
      head[1] += 1.5 * Math.sin(Math.min(1, t * 4) * Math.PI / 2) * (t < 0.85 ? 1 : (1 - t) / 0.15); headRot += 0.18 * (t < 0.1 ? t * 10 : t < 0.75 ? 1 : Math.max(0, 1 - (t - 0.75) * 8)); // mira el arma mientras tiene las manos ocupadas
    }
    if (act && act.type === 'magchk' && !(a.reload >= 0) && !a.mountHands) { if (a.gl) { const t = Math.min(1, act.t), tb = [58, -5], fw = [68, -5], q = kf(t, [[0, 0], [0.12, 0], [0.26, 1], [0.68, 1], [0.82, 0]]), r = kf(t, [[0, 0], [0.12, 0.6], [0.3, 1], [0.66, 1], [1, 0]]); pose = { mag: { on: true, x: 0, y: 0, r: 0 }, bolt: 0, tube: 11 * q, l: kf(t, [[0, [50, -4.5]], [0.12, tb], [0.26, fw], [0.68, fw], [0.82, tb], [1, [50, -4.5]]]), r: grip, rot: 0.16 * r, dx: -3 * r, dy: 0, look: r }; } else pose = checkPose(this.gunId, Math.min(1, act.t), G); sup = pose.l; grip = pose.r; gr += pose.rot; gx += pose.dx; gy += pose.dy; head[1] += pose.look * 3; headRot += pose.look * 0.24; }
    this.gunPose(pose, this.gunId === 'rpg' && a.reload < 0 && a.spent); if (this.belt) this.belt.feed(a.fed || 0, a.left ?? 99, dt);
    // ---- acciones con las manos
    const sling = () => { gx = 3; gy = 9; gr = 0.32; this.gun.scale.set(0.42, 1); }; // fusil colgado (escorzo: cuelga vertical)
    // gestos (render/gestures.js): las manos pasan de una cosa a otra en un par de décimas, sin saltos
    const A9 = act || (a.care ? a.care.act : null), D = act && DRAW[act.type] ? DRAW[act.type] : A9 && (!act || CAREACT.test(act.type)) && (act || this.stow < 0.01) && !a.mountHands ? () => this.tend(a, A9, fx) : null; let ge = null; if ((D ? A9 : null) !== this.gA) { this.gA = D ? A9 : null; this.gS = 0; if (this.hands && !a.mountHands) { this.h0 = this.hands; this.handT = 0; } } if (D) { this.gS += dt; ge = D({ t: A9.t, s: this.gS, fx, k, G }); this.gm = ge.g; } this.gk = lerp(this.gk || 0, ge ? 1 : 0, Math.min(1, dt * 10));
    if (this.gk > 0.01 && !this.stow) { const q = this.gk; if (this.gm === 'hang') { gx = lerp(gx, 3, q); gy = lerp(gy, 9, q); gr = lerp(gr, 0.32, q); this.gun.scale.x *= lerp(1, 0.42, q); } else if (this.gm === 'low') { gr += 0.62 * q; gx -= 3 * q; gy += 4 * q; } else if (this.gm === 'one') { gr += 0.24 * q; gy += 3 * q; } else if (this.gm === 'chest') { gx = lerp(gx, 10, q); gy = lerp(gy, 15, q); gr = lerp(gr, -1.36, q); this.gun.scale.x *= lerp(1, 0.42, q); } else if (this.gm === 'left') { gr += 0.5 * q; gy += 4 * q; } else if (this.gm === 'floor') { gx = lerp(gx, -24, q); gy = lerp(gy, 33, q); gr = lerp(gr, 0.1, q); } else if (this.gm === 'back') { gx = lerp(gx, 1, q); gy = lerp(gy, 13, q); gr = lerp(gr, 3.65, q); this.gun.scale.x *= lerp(1, 0.5, q); } }
    if (ge && ge.gun) { const q = this.gk, P = ge.gun; gx = lerp(gx, P[0], q); gy = lerp(gy, P[1], q); gr = lerp(gr, P[2], q); this.gun.scale.x *= lerp(1, P[3] ?? 1, q); } this.stash(this.gk > 0.5 && !!ge && (ge.g === 'floor' || ge.g === 'back' || (ge.gun && ge.gun[4])));
    { const uh = !!(ge && ge.bare && this.gk > 0.6); if (uh !== !!this.unhat) { this.unhat = uh; this.hat(); } } // para vendarse la cabeza se quita el casco
    if (ge) { freeL = ge.l || null; freeR = ge.r || null; if (ge.h) { head[0] += ge.h[0]; head[1] += ge.h[1]; headRot += ge.h[2]; } if (ge.w) this.upperTwist += ge.w; if (ge.up) this.upper.scale.set(this.upper.scale.x * ge.up, this.upper.scale.y * ge.up); if (ge.f || ge.sd) { const c = Math.cos(a.aim), n = Math.sin(a.aim), q = this.gk, e = ge.sd || 0, f = ge.f || 0; this.upper.position.x += (c * f - n * e) * q; this.upper.position.y += (n * f + c * e) * q; if (ge.bs) { this.root.position.x -= n * ge.bs * q * 0.01; this.root.position.y += c * ge.bs * q * 0.01; } /* se arrodilla a la altura de la herida */ } }
    head[0] -= this.hun * 3 + this.ov * 5; headRot += this.ov * 0.1;
    if (act && !D) {
      const t = act.t;
      if (act.type === 'door') { const u = Math.sin(Math.min(1, t * 1.6) * Math.PI); freeL = lerp2(G.sup, [50, -6], u); gr += u * 0.25; gy += u * 3; }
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
      else if (act.type === 'nvg' || act.type === 'mask') { // la mano izquierda va al visor, lo gira sobre el soporte y vuelve al arma
        const x = 14 + 7 * (this.nvK || 0), P = [head[0] + x, head[1] - 8.6], q = t < 0.28 ? ease(t / 0.28) : t > 0.74 ? 1 - ease((t - 0.74) / 0.26) : 1; gr += 0.2 * q; gy += 2 * q; freeL = lerp2([gx + G.sup[0] * 0.8, gy + G.sup[1]], P, q); headRot += -0.06 * q; }
      else if (act.type === 'drag') { // tira del chaleco con las dos manos y el cuerpo echado atrás
        sling(); freeL = [38, -9]; freeR = [38, 9]; head[0] += 3; if (a.dragAt) { const P = this.toLocal(a, a.dragAt), d = Math.hypot(P[0], P[1]) || 1, m = Math.min(d, 86) - 40, c = [P[0] / d * m, P[1] / d * m], w = Math.sin(this.ph) * 2 * clamp(sp, 0, 1); freeL = [c[0] + w, c[1] - 8]; freeR = [c[0] - w, c[1] + 8]; const b = -4 * clamp(sp, 0, 1); this.upper.position.x += Math.cos(a.aim) * b; this.upper.position.y += Math.sin(a.aim) * b; } }
    } else if (!act && a.hurt && !a.ads) { // herido: una mano presiona la herida, el arma en la otra
      const W = WOUND[a.hurt] || WOUND.stomach; freeL = [W[0] + 1, W[1] - 2]; gr += 0.35; gy += 3;
      fx.beginFill(0x7a1a14, 0.6).drawCircle(W[0], W[1], 4).endFill();
    }
    this.gun.visible = !a.mountHands && !k.civ && !k.pris; if (k.civ || k.pris) this.civil(a, act, sp, fx, (l, r) => { freeL = (ge && ge.l) || (freeL && !(act && CIVIL.test(act.type)) ? freeL : l); freeR = (ge && ge.r) || r; });
    if (this.masG) this.masG.visible = !!a.mask && !this.lying;
    if (this.nv) { const A = act && act.type === 'nvg' ? act : null; if (A && this.nvA !== A) this.nvTo = A.on ?? !a.nvg; this.nvA = A; const k = A ? (this.nvTo ? 0 : 1) + (this.nvTo ? 1 : -1) * ease(clamp((A.t - 0.3) / 0.38, 0, 1)) : a.nvg ? 1 : 0; if (Math.abs(k - this.nvK) > 0.004) this.nvPose(k); }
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
      this.topL = this.topR = true; this.onSh = false; this.reach(L(h2), L(h1)); return;
    }
    if (this.upperTwist) this.upper.rotation += this.upperTwist;
    // por una tronera: el cañón pasa siempre por ella y es el arma la que gira; el tronco se queda quieto y los brazos la siguen
    if (a.port) { const P = this.toLocal(a, a.port.p), k = a.port.k, r = angDiff(a.port.aim, this.upper.rotation), d = 61 + rec * 4.5; gx = lerp(gx, P[0] - Math.cos(r) * d, k); gy = lerp(gy, P[1] - Math.sin(r) * d, k); gr = lerp(gr, r, k); this.gun.scale.x = lerp(this.gun.scale.x, 1, k); head[0] += 2 * k; head[1] += clamp(gy, -9, 9) * 0.5 * k; }
    // el arma pesa: sigue a las manos con algo de retraso, se pasa un poco y se asienta, y al andar se balancea con el paso
    if (a.slip > 0.02) { const q = a.slip, w = Math.sin(this.idT * 11) * q; gr += 0.75 * q + 0.07 * w; gx += 7 * q; gy += 9 * q + w; } /* se le está escurriendo de las manos */
    { const r1 = rec * 4.5, z = act || a.reload >= 0 ? 0.86 : 0.7; if (a.port && a.port.k > 0.02) { S.gx = S.gy = S.gr = null; } else { const g1 = gait * (1 - this.ads * 0.7), wb = Math.sin(this.ph * 2) * 0.7 * g1, wl = Math.sin(this.ph) * 1.1 * g1, id = 1 - Math.min(1, gait * 2); gx = spring(S, 'gx', gx + r1 + wb, heft, z, dt) - r1; gy = spring(S, 'gy', gy + wl + Math.sin(this.idT * 0.9) * 0.25 * id, heft, z, dt); gr = spring(S, 'gr', gr - turn * 0.16 + wl * 0.012 + Math.sin(this.idT * 0.7 + 1) * 0.008 * id * (1 - this.ads), heft, z, dt); } this.gun.scale.x = spring(S, 'gs', this.gun.scale.x, 20, 1, dt); }
    gx += glx; gy += gly; this.gun.position.set(gx, gy); this.gun.rotation = gr; if (this.shG) { const on = !a.sprint && !(a.reload >= 0) && !a.act, q = this.shG, u = Math.min(1, dt * 9); q.k = (q.k ?? 1) + ((on ? 1 : 0) - (q.k ?? 1)) * u; q.position.set(20 + 16 * q.k, -24 * (1 - q.k) - 3); q.rotation = -1.15 * (1 - q.k); }
    const sx = this.gun.scale.x, cs = Math.cos(gr), sn = Math.sin(gr), T = (p) => [gx + p[0] * sx * cs - p[1] * sn, gy + p[0] * sx * sn + p[1] * cs];
    { // nadie tiene el brazo más largo que su brazo: al recargar se acerca el arma al cuerpo; si solo se sujeta, la mano se agarra más atrás
      const far = (p, s) => Math.hypot(p[0] - s[0], p[1] - s[1]) - REACH;
      if (muz) { /* el arma ya está recogida */ } else if (pose) for (const [p, s] of [[sup, SH[1]], [grip, SH[0]]]) { const q = T(p), o = far(q, s); if (o > 0) { gx -= (q[0] - s[0]) / (o + REACH) * o; gy -= (q[1] - s[1]) / (o + REACH) * o; } }
      else if (far(T(sup), SH[1]) > 0) { let lo = Math.min(sup[0], 26), hi = sup[0]; for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (far(T([m, sup[1]]), SH[1]) > 0) hi = m; else lo = m; } sup = [lo, sup[1]]; }
      this.gun.position.set(gx, gy); }
    { const s = this.ovS; s.clear(); if (this.ov > 0.05) { const p = T([-2, 0]), q = T([G.len * 0.96, 0]), o = [-3.5 * this.ov, 6 * this.ov]; s.lineStyle({ width: 6.5, color: 0, alpha: 0.34 * this.ov, cap: 'round' }).moveTo(p[0] + o[0], p[1] + o[1]).lineTo(q[0] + o[0], q[1] + o[1]).lineStyle(0); } }
    let hr = T(grip), hl = T(sup); if (pose && pose.shell) { const p = T(pose.shell), gl = a.gl; fx.beginFill(gl ? 0xb9b48a : 0xb5321f).drawRoundedRect(p[0] - 3, p[1] - (gl ? 2 : 1.1), gl ? 7 : 5.5, gl ? 4 : 2.2, 0.7).endFill().beginFill(0xc9a04a).drawRect(p[0] - 3, p[1] - (gl ? 2 : 1.1), 1.8, gl ? 4 : 2.2).endFill(); }
    if (act && (act.type === 'bandage' || act.type === 'aid')) { hr = freeR || hr; hl = freeL || hl; }
    else { if (freeL) hl = freeL; if (freeR) hr = freeR; }
    if (a.board) { // subiendo o bajando: las manos van a la puerta, al marco o al borde de la caja
      const B = a.board; if (B.wound) { const q = WOUND[B.wound] || WOUND.thorax; hl = [q[0] + 1, q[1] - 2]; } if (B.air) { hl = lerp2(hl, [14, -34], B.air); hr = lerp2(hr, [14, 34], B.air); } if (B.L && B.wl > 0) hl = lerp2(hl, this.toLocal(a, B.L), B.wl); if (B.R && B.wr > 0) hr = lerp2(hr, this.toLocal(a, B.R), B.wr); }
    this.head.position.set(spring(S, 'hx', head[0], 17, 0.75, dt) + hlx, spring(S, 'hy', head[1], 17, 0.75, dt) + hly); this.head.rotation = spring(S, 'hd', headRot + this.look + turn * 0.22, 17, 0.62, dt) - angDiff(this.upper.rotation, a.aim); this.torso.rotation = -this.twist; // corriendo, la cabeza fija en el ratón
    // el arma tapa las manos que la sujetan por debajo. Por encima, solo la mano que la coge desde arriba o de lado, o la que está a otra cosa
    { const B = a.board, out = !this.gun.visible || (act && (act.type === 'bandage' || act.type === 'aid')); const un = (ge && ge.under) || ''; this.topL = un !== 'l' && !!(out || freeL || (B && (B.wl > 0 || B.air || B.wound)) || (pose && pose.top)); this.topR = un !== 'r' && !!(out || freeR || (B && (B.wr > 0 || B.air)) || (this.gunId === 'at4' && this.sh > 0.4)); this.onSh = this.sh > 0.25; }
    { const key = (act ? act.type : '') + (a.reload >= 0 ? 'r' + (a.fast ? 'f' : '') : '') + (freeL ? 'l' : '') + (freeR ? 'd' : '') + (a.gl ? 'g' : '') + this.gunId; if (key !== this.hk) { if (this.hk !== undefined && this.hands && !(this.handT < 0.3 && this.h0)) { this.h0 = this.hands; this.handT = 0; } this.hk = key; } }
    this.reach(hr, hl);
  }
  // manos de quien no lleva arma: sueltas y con vaivén al andar, en alto, sobre la cabeza, en las rodillas, con la escoba o con la compra
  civil(a, act, sp, fx, set) {
    const T = act ? act.type : '', w = Math.sin(this.ph) * clamp(sp / 1.4, 0, 1.3), k = this.k; if (DRAW[T]) { set(null, null); return; } if (a.pr >= 1 && !act) { const j = w * 0.7; cuffs(fx, [-14, 3.8 + j], [-14, -3.8 + j]); set([-14, -3.8 + j], [-14, 3.8 + j]); return; } const c = (act && act.cyc || 0) * 6.283; if (T === 'hands') { const j = Math.sin((this.jt = (this.jt || 0) + 0.12)) * 0.5; set([13 + j, -17], [13 - j, 17]); fx.beginFill(k.skin).drawCircle(17 + j, -17, 2.6).drawCircle(17 - j, 17, 2.6).endFill(); return; } if (T === 'cower' || T === 'daze' || (a.crouch && !T)) { set([3, -11.5], [3, 11.5]); return; } if (T === 'sit') { set([17, -8], [17, 8]); return; }
    if (T === 'sweep') { const s = Math.sin(c) * 9; set([15, -7 + s * 0.35], [24, 5 + s * 0.6]); fx.lineStyle(2, 0x8a6a3e).moveTo(8, -13 + s * 0.1).lineTo(44, 14 + s).lineStyle(0); fx.beginFill(0xb99a58).drawPolygon([41, 10 + s, 49, 12 + s, 47, 22 + s, 37, 18 + s]).endFill(); return; }
    if (T === 'carry' || k.bag) { set([5 + w * 8, -21], [6, 22]); fx.beginFill(0x4a3a24).drawRoundedRect(-1, 23, 16, 10, 3).endFill().beginFill(0x9a7c48).drawRoundedRect(0, 24, 14, 8, 2.4).endFill(); return; } set([4 + w * 9, -21.5], [4 - w * 9, 21.5]);
  }
  // caído en un asiento o arrastrado hacia fuera: sin fuerza, la cabeza vencida, los brazos colgando y la herida empapando la ropa.
  // Muerto, además, sin color; malherido, respira y se aprieta la herida
  limp(a, dt) {
    const T = [this.torso, this.arms, this.armsL, this.head, this.legs, this.waist]; if (!a) { this.limpT = 0; for (const g of T) dye(g, 0xffffff); this.drag.clear(); this.legs.visible = true; return; }
    this.limpT = Math.min(1, (this.limpT || 0) + dt * 5); const u = this.limpT, s = a.sideS || 1, P = a.pulled || 0, D = a.gone ? 1 : 0, br = D ? 0 : Math.sin((this.brT = (this.brT || 0) + dt * 2.1)), W = WOUND[a.wound] || WOUND.thorax, g = this.fxG, k = this.k; for (const q of T) dye(q, D ? 0xb3a79f : 0xffffff); this.gun.visible = false;
    const lean = (1 - P) * u * (D ? 1 : 0.55); this.upper.rotation += s * 0.42 * lean; this.upper.position.x += 3 * lean; this.upper.position.y += s * 5 * lean; this.upper.scale.set(1 + br * 0.012, 1 + br * 0.018);
    this.head.position.set(lerp(2, P ? 1 : D ? 11 : 7, u), s * lerp(0, P ? 5 : D ? 9 : 4, u)); this.head.rotation = s * lerp(0, D ? 1.05 : 0.5, u) + br * 0.03;
    let hr = D ? [17, 13 + s * 4] : [W[0] + 2, W[1] + 3], hl = D ? [3, -29] : [W[0] + 1, W[1] - 3]; if (D && s < 0) { hr = [3, 29]; hl = [17, -13]; } if (P) { const w = Math.sin((this.drT = (this.drT || 0) + dt * 6)) * 2; hr = lerp2(hr, [33, 9 + w], P); hl = lerp2(hl, [33, -9 + w], P); }
    this.topL = this.topR = true; this.onSh = false; this.hands = [hr, hl]; this.drawArms([4, 18], hr, 1, [4, -18], hl, -1);
    // sangre: en la herida, corrida por el pecho y, muerto, también en la cara
    const B = (x, y, r, al, c = 0x5a0f0b) => g.beginFill(c, al * u).drawEllipse(x, y, r, r * 0.8).endFill(); B(W[0], W[1], D ? 9 : 6.5, 0.8); B(W[0] + 3, W[1] + s * 5, D ? 7 : 4, 0.65); B(W[0] - 5, W[1] - 2, 4, 0.55); B(W[0] + 1, W[1], D ? 4.5 : 3.5, 0.9, 0x861a12); if (D) { B(this.head.position.x + 5, this.head.position.y + s * 4, 3.4, 0.75); g.beginFill(0x5a0f0b, 0.7 * u).drawRoundedRect(W[0] - 2, W[1] + (s > 0 ? 0 : -15), 3, 15, 1.5).endFill(); }
    // arrastrado, las piernas van detrás, sueltas
    this.legs.visible = P < 0.5; if (P >= 0.5) { const c = Math.cos(this.upper.rotation), n = Math.sin(this.upper.rotation), w = this.drag, L = (p) => [p[0] * c - p[1] * n, p[0] * n + p[1] * c], sw = Math.sin((this.drT || 0) * 0.7) * 3, K = this.skin; w.begin(); for (const e of [-1, 1]) { const E = e > 0 ? 'R' : 'L', h = L([-8, e * 7]), kn = L([-34, e * 10 + sw]), ft = L([-61, e * 12 - sw * 0.6 + (e > 0 ? 4 : 0)]); w.put(K.get('boot:' + E), ft[0], ft[1], Math.atan2(ft[1] - kn[1], ft[0] - kn[0]), 0.7, 1); w.seg(K.get('shin:' + E), kn, ft, 28); w.seg(K.get('thigh:' + E), h, kn, LEG1); } w.end(); w.tint = D ? 0xb3a79f : 0xffffff; }
  }
  // curar, levantar, pasar munición o dejarse curar: el sitio exacto donde trabajan las manos sale del cuerpo del otro, y el tronco se inclina lo que haga falta
  tend(a, act, fx) {
    const T = a.aid, ur = this.upper.rotation, c = { t: act.t, s: this.gS, fx, fxP: this.fxP, fxB: this.fxB, fxA: this.fxA, fxG: this.fxG, k: this.k, bag: this.k.medpack ? 1 : 0, N: [44, -10], q: 0 }, L = (p) => this.toLocal(a, p), fit = (p, m) => { const d = Math.hypot(p[0], p[1]) || 1; return d > m ? [p[0] / d * m, p[1] / d * m] : p; };
    if (act.type === 'bandage') { c.W = /arm|leg/.test(act.part) ? WOUND[act.part] : [19, act.part === 'stomach' ? 3 : -2]; c.fx = this.fxA; const leg = /leg/.test(act.part), f = leg ? -5 : 0; if (leg) { const e = act.part === 'legR' ? 1 : -1, x = SITLEG[0] - this.upper.x, y = e * SITLEG[1] - 0, n = Math.sin(a.aim), q = Math.cos(a.aim), ux = this.upper.x * q + this.upper.y * n, uy = -this.upper.x * n + this.upper.y * q; void x; c.W = [(SITLEG[0] - ux) / this.upper.scale.x - f, (y - uy) / this.upper.scale.y]; } const o = careDraw(act, c); if (leg) o.f = f; if (o.g === 'hang') o.g = leg || this.crouch > 0.5 ? 'floor' : 'back'; return o; } if (act.type === 'cared') { c.P0 = a.care.from ? L(a.care.from) : null; const o = careDraw(act, c); if (o.g === 'hang') o.g = 'back'; return o; }
    if (!T) { c.W = c.A = [36, 0]; c.P = [44, 0]; return careDraw(act, c); }
    if (act.supply || act.type === 'take') { const P = L(T.p); if (act.type === 'take') { c.P = fit(P, 42); return careDraw(act, c); } c.far = P; const f = clamp(P[0] - 45, 0, 12); c.P = fit([P[0] - f, P[1]], 48); const o = careDraw(act, c); if (!act.v) o.f = (o.f || 0) + f; return o; }
    const W = L(act.med === 'plasma' ? T.arm : act.med === 'lift' ? T.hand : T.w), f = clamp(W[0] - 41, -6, 26), e = clamp(W[1] * 0.85, -34, 34), M = (p) => fit([p[0] - f, p[1] - e], 52); c.W = M(L(T.w)); c.A = M(L(T.arm)); c.N = M(L(T.head)); c.H = M(L(T.hand)); c.q = angDiff(T.q, ur); if (Math.abs(c.q) > 1.571) c.q -= Math.sign(c.q) * Math.PI; if (act.med === 'splint') c.q = angDiff(T.q, ur); c.lie = T.lie; const o = careDraw(act, c); o.f = (o.f || 0) + f; o.sd = clamp(e, -8, 8); o.bs = e - o.sd; if (o.g === 'hang') o.g = 'back'; return o;
  }
  // dónde tiene alguien cada herida, en el mundo: { w: la zona, q: hacia dónde va el miembro, arm: el antebrazo de su lado, head, hand, lie: tendido }. from: quien le atiende
  wound(part, from) {
    const o = this.root.position; if (this.dnT > 0.6 && this.body) { const P = this.body.P, p = (n) => { const q = P[IX[n]]; return [o.x + q.x * LIE, o.y + q.y * LIE]; }, m = (a, b, t) => lerp2(p(a), p(b), t), s = part === 'armL' || part === 'legL' ? 'L' : part === 'armR' || part === 'legR' ? 'R' : 0, at = (a, b, t) => { const u = p(a), v = p(b); return [lerp2(u, v, t), Math.atan2(v[1] - u[1], v[0] - u[0])]; }, [w, q] = /arm/.test(part) ? at('sh' + s, 'el' + s, 0.4) : /leg/.test(part) ? at('hip' + s, 'kn' + s, 0.4) : part === 'head' ? [p('head'), at('head', 'neck', 0)[1]] : at('neck', 'pelvis', part === 'stomach' ? 0.68 : 0.24), dL = Math.hypot(p('hL')[0] - from[0], p('hL')[1] - from[1]), dR = Math.hypot(p('hR')[0] - from[0], p('hR')[1] - from[1]), e = dL < dR ? 'L' : 'R'; return { w, q, arm: m('el' + e, 'h' + e, 0.45), hand: p('h' + e), head: p('head'), lie: 1 }; }
    const U = this.upper, z = this.root.scale.x, c = Math.cos(U.rotation), n = Math.sin(U.rotation), G = (p) => [o.x + (U.x + p[0] * c - p[1] * n) * z, o.y + (U.y + p[0] * n + p[1] * c) * z], [hr, hl] = this.hands || [[20, 13], [20, -13]], arm = (h, y, t) => [G(lerp2([4, y], h, t)), U.rotation + Math.atan2(h[1] - y, h[0] - 4)]; let w, q = U.rotation;
    if (part === 'armL') [w, q] = arm(hl, -18, 0.5); else if (part === 'armR') [w, q] = arm(hr, 18, 0.5); else if (/leg/.test(part)) { q = this.legAng; const e = part === 'legL' ? -9 : 9, k = Math.cos(q), i = Math.sin(q); w = [o.x + (14 * k - e * i) * z, o.y + (14 * i + e * k) * z]; } else w = G(part === 'head' ? [this.head.x + 4, this.head.y] : part === 'stomach' ? [16, 4] : [16, -3]); return { w, q, arm: arm(hl, -18, 0.72)[0], hand: G(hl), head: G([this.head.x + 8, this.head.y]), lie: 0 };
  }
  // un punto del mundo en el espacio del tronco (cm)
  toLocal(a, p) { const ur = this.upper.rotation, c = Math.cos(ur), s = Math.sin(ur), z = this.root.scale.x, dx = (p[0] - a.x) / z - this.upper.x, dy = (p[1] - a.y) / z - this.upper.y; return [dx * c + dy * s, -dx * s + dy * c]; }
  // lleva las manos a su sitio; al coger o soltar un volante o una ametralladora van hasta allí en vez de saltar
  reach(hr, hl) { const t = this.handT, e = t * t * (3 - 2 * t); if (this.h0 && t < 1) { hr = lerp2(this.h0[0], hr, e); hl = lerp2(this.h0[1], hl, e); } this.hands = [hr, hl]; const c = Math.cos(this.twist || 0), s = -Math.sin(this.twist || 0); this.drawArms([4 * c - 18 * s, 4 * s + 18 * c], hr, 1, [4 * c + 18 * s, 4 * s - 18 * c], hl, -1); }
  // cada brazo en dos tramos: del hombro al codo y del codo a la mano. Con un lanzacohetes al hombro, el tubo descansa encima del primero del derecho
  drawArms(sR, hR, sideR, sL, hL, sideL) {
    this.arms.begin(); this.armsL.begin();
    for (let [s, h, side, top] of [[sL, hL, sideL, this.topL], [sR, hR, sideR, this.topR]]) { const g = top ? this.arms : this.armsL, gu = top && !(this.onSh && side === sideR) ? this.arms : this.armsL;
      // codo visto desde arriba: el brazo sobrante se pliega sobre todo hacia abajo (escorzo), así que
      // en planta el codo queda cerca de la línea hombro-mano y solo asoma un poco hacia fuera
      let dx = h[0] - s[0], dy = h[1] - s[1], d = Math.max(1, Math.hypot(dx, dy)); const ux = dx / d, uy = dy / d; if (d > ARM) { const q = Math.min(SHO, d - ARM); s = [s[0] + ux * q, s[1] + uy * q]; if (d - q > ARM) h = [s[0] + ux * ARM, s[1] + uy * ARM]; d = ARM; dx = ux * d; dy = uy * d; }
      const slack = Math.sqrt(Math.max(0, 26.5 * 26.5 - (d / 2) * (d / 2))), out = Math.min(9 + 8 * (this.ov || 0), slack * (0.32 + 0.4 * (this.ov || 0))) * side;
      const e = [s[0] + dx * 0.48 - uy * out, s[1] + dy * 0.48 + ux * out];
      const E = side > 0 ? 'R' : 'L', K = this.skin, r = Math.atan2(h[1] - e[1], h[0] - e[0]), l = Math.hypot(h[0] - e[0], h[1] - e[1]); gu.seg(K.get('armUp:' + E), s, e, ARM1); g.put(K.get('armLo:' + E), e[0], e[1], r, Math.max(0.3, l / ARM1)); g.put(K.get('hand:' + E), h[0], h[1], r);
    }
    this.arms.end(); this.armsL.end();
  }
  // en el suelo (render/downed.js): cae, se queda tendido y, si se recupera, se levanta. El cuerpo no gira con la mirada: se queda como cayó y
  // solo cambia de rumbo cuando repta o cuando lo arrastran
  updateDown(a, sp) {
    const dt = a.dt, k = this.k; if (!(this.dnT > 0)) { this.dnT = 0; this.dF = a.aim + Math.PI; this.dA = a.aim; this.dC = 0; this.dP = 0; this.dt0 = Math.random() * 20; this.dsd = a.fs || 1; if (!this.dg) { this.dg = new Parts(); this.dgun = new PX.Container(); this.dfx = new PX.Graphics(); this.root.addChild(this.dgun, this.dg, this.dfx); this.body = Object.create(Ragdoll.prototype); } this.dgun.removeChildren().forEach((q) => q.destroy({ children: true })); if (!k.civ) { const q = droppedGun(this.gunId); q.scale.set(1); this.dgun.addChild(q); } }
    let turn = 0; if (a.sit) { const d = angDiff(a.sit.look + Math.PI, this.dF); this.dF += clamp(d, -dt * 3.6, dt * 3.6); this.dA = a.sit.look; turn = Math.abs(d) > 0.25 ? 1 : 0; } this.dnT = clamp(this.dnT + (a.down ? dt / 0.55 : turn ? 0 : -dt / (a.sit ? 1.5 : 0.95)), 0, 1); const UP = a.sit ? SEAT : STAND; this.dt0 += dt; if (a.down && a.care && a.care.act.med === 'lift') this.dnT = Math.min(this.dnT, 1 - 0.55 * clamp((a.care.act.t - 0.42) / 0.5, 0, 1)); const on = this.dnT > 0, moving = sp > 0.08, drag = !!a.dragged || sp > 0.75;
    if (moving && this.dnT > 0.9) { const w = Math.atan2(a.vy, a.vx), d = angDiff(w, this.dF); this.dF += clamp(d, -dt * 1.5, dt * 1.5); if (!drag) this.dP += sp * dt * 9; } this.dC = clamp(this.dC + (moving && !drag && a.down ? dt : -dt) * 1.5, 0, 1); if (!moving && this.dC > 0 && this.dt1 > 0) { this.dt1 -= dt; this.dC = Math.min(1, this.dC + dt * 1.5); } else if (moving) this.dt1 = 1.6; // tarda un momento en darse la vuelta
    for (const q of [this.legs, this.waist, this.upper]) q.visible = !on; this.dg.visible = this.dgun.visible = this.dfx.visible = on;
    if (!on) { this.dgun.visible = false; if (this.head.parent !== this.upper) { this.layers(false); this.head.scale.set(1); this.head.rotation = 0; } this.look9(''); this.legAng = a.aim; this.hands = null; this.crouch = 1; return; }
    const CF = a.pr >= 1 ? 1 : a.act && a.act.type === 'presa' ? Math.min(1, a.act.t) : -1; if (CF >= 0) this.dC = a.pr >= 1 ? 1 : Math.max(this.dC, clamp(CF / 0.28, 0, 1)); /* para esposarlo se le da la vuelta */ const RL = a.act && a.act.type === 'suelta' ? a.act.t : -1, armed = !k.pris && !k.civ;
    const e = ease(this.dnT), cr = ease(this.dC), act = a.act && (a.act.type === 'bandage' || a.act.type === 'treat'), CR = a.care ? a.care.act : null, L = lying(this.dt0, cr, this.dP, { care: CR ? { part: CR.part, med: CR.med, t: CR.t, j: jolt(CR.med, CR.t), at: this.fromLie(a.care.from) } : null, self: act ? a.act : null, hurt: a.hurt, treat: act, drag, bad: a.limp ? -a.limp : 0, sd: this.dsd, cf: CF, rl: RL, gun: armed && !a.care ? 1 : 0, open: k.pris && a.pr === undefined ? 1 : 0 }), cF = Math.cos(this.dF), sF = Math.sin(this.dF), cA = Math.cos(this.dA), sA = Math.sin(this.dA);
    this.body.fa = this.dF; this.body.P = PT.map((n) => { const p = L[n], q = UP[n], x = p[0] * cF - p[1] * sF, y = p[0] * sF + p[1] * cF, X = q[0] * cA - q[1] * sA, Y = q[0] * sA + q[1] * cA; return { x: lerp(X, x, e), y: lerp(Y, y, e), z: lerp(q[2], p[2], e), r: 0.06 }; }); const n = this.body.normal()[2]; this.body.sgn = (cr < 0.5 ? 1 : -1) * (Math.sign(n) || 1); this.body.draw(this.dg, this); this.root.setChildIndex(this.head, this.root.children.length - 1);
    // el arma, en el suelo junto a él; al reptar, cruzada a la espalda
    const on2 = this.dOn = lerp(this.dOn || 0, a.dragged ? 1 : 0, Math.min(1, dt * 5)), gx = lerp(lerp(0.02, 0.05, cr), 0.12, on2), gy = lerp(lerp(this.dsd * (RL >= 0 ? 0.5 + 0.44 * ease(clamp((RL - 0.16) / 0.38, 0, 1)) : 0.5 + (a.care ? 0.2 : 0)), 0, cr), 0.02, on2), gz = this.dF + lerp(lerp(0.16 * this.dsd + (RL >= 0 ? 0.5 * ease(clamp((RL - 0.16) / 0.4, 0, 1)) : 0), 2.75, cr), 2.6, on2); this.dgun.visible = armed; // si lo arrastran, el arma va sobre él
    this.dgun.position.set((gx * cF - gy * sF) * 100 * LIE * e, (gx * sF + gy * cF) * 100 * LIE * e); this.dgun.rotation = lerp(this.dA, gz, e); this.dgun.scale.set(0.96); { const top = cr > 0.55 || on2 > 0.5, i = this.root.getChildIndex(this.dgun), j = this.root.getChildIndex(this.dg); if (top !== i > j) this.root.setChildIndex(this.dgun, j); }
    const f = this.dfx; f.clear(); if (a.hurt && cr < 0.6) { const w = this.dnT > 0.6 ? this.wound(a.hurt, [this.root.position.x, this.root.position.y]).w : null, H = WD[a.hurt] || WD.thorax, x = w ? (w[0] - this.root.position.x) * 100 : (H[0] * cF - H[1] * sF) * 100 * LIE, y = w ? (w[1] - this.root.position.y) * 100 : (H[0] * sF + H[1] * cF) * 100 * LIE, q = e * (1 - cr / 0.6) * (CR && CR.med !== 'lift' && CR.part === a.hurt ? 1 - 0.75 * clamp((CR.t - 0.3) / 0.4, 0, 1) : 1); f.beginFill(0x4a0d0a, 0.5 * q).drawEllipse(x + 1, y + 1, 6.6, 5).drawEllipse(x + 4.5, y - 2.2, 3.4, 2.5).drawEllipse(x - 3.8, y + 3, 2.9, 2.2).endFill().beginFill(0x7a1a12, 0.55 * q).drawEllipse(x, y, 3.1, 2.4).endFill(); if (act) f.beginFill(0xe8e4da, 0.8 * q * clamp(a.act.t * 1.2, 0, 1)).drawCircle(x, y, 5).endFill(); } if (CF > 0.4) { const P = this.body.P, L9 = P[IX.hL], R9 = P[IX.hR], n = (p) => [p.x * LIE * 100, p.y * LIE * 100]; cuffs(f, n(L9), CF > 0.66 ? n(R9) : null, 0.92); }
  }
  // un punto del mundo visto desde el cuerpo tendido (m): x hacia la cabeza, y hacia su izquierda
  fromLie(p) { if (!p) return [0, 1]; const dx = p[0] - this.root.position.x, dy = p[1] - this.root.position.y, c = Math.cos(this.dF), s = Math.sin(this.dF); return [(dx * c + dy * s) / LIE, (-dx * s + dy * c) / LIE]; }
  // el tronco gira y se vence hacia donde empuja la bala; si solo da en la placa, menos
  // un brazo le hace girar los hombros; una pierna, que se le doble; el vientre, que se encoja
  hit(dir, aim = 0, pen = true, part = '') { const arm = /^arm/.test(part) ? 1.75 : 1; if (pen && /^leg|stomach/.test(part)) nudge(this.S, 'cr', part === 'stomach' ? 6 : 10); const s = Math.sin(dir - aim); this.flinch = (Math.abs(s) < 0.15 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(s)) * (pen ? 1 : 0.55) * arm; this.fdir = dir; const v = this.flinch; if (this.S.fl) { this.S.fl[0] = v * 0.35; this.S.fl[1] += v * 9; } nudge(this.S, 'lx', Math.cos(dir) * (pen ? 130 : 70)); nudge(this.S, 'ly', Math.sin(dir) * (pen ? 130 : 70)); nudge(this.S, 'hd', v * 5); nudge(this.S, 'gr', v * 3.4); }
  // ---------------------------------------------------------------- muerte: ragdoll procedural
  // o = { ang (dirección de la bala), aim, part, E, vx, vy, crouch, world, x, y }
  die(o) {
    const live = this.dnT > 0.6 ? this.body : null; if (this.dg) this.dg.visible = this.dgun.visible = this.dfx.visible = false; this.drag.clear(); /* si muere a media caída, ese dibujo también se quita */ if (live) o = Object.assign({}, o, { lying: 1, aim: this.dF });
    const mid = !live && this.dnT > 0.04 && this.body && this.body.P; if (mid) o = Object.assign({}, o, { aim: this.dA, pose: this.body.P.map((p) => [p.x, p.y, p.z]) }); else if (!live && !o.lying && this.hands) o = Object.assign({}, o, { pose: stand(this).map((p) => [p.x / LIE, p.y / LIE, p.z]) }); this.deadT = 0; this.rag = new Ragdoll(o); if (mid && this.rag.brain) { const b = this.rag.brain; b.stiff = 1; b.drop(0, 0, [Math.cos(this.dF), Math.sin(this.dF)], 1, 0); b.stiff = 0; for (const f of b.feet) f.on = 0; } /* ya iba al suelo: sigue cayendo desde ahí */ if (live) this.rag.P.forEach((p, i) => { const q = live.P[i]; p.x = p.px = q.x; p.y = p.py = q.y; p.z = p.pz = q.z; }); if (live) this.rag.sgn = live.sgn; this.ragG = new Parts(); this.root.addChild(this.ragG);
    this.legs.visible = false; this.upper.visible = false; this.root.scale.set(0.01);
  }
  updateDead(a) {
    this.waist.clear();
    this.deadT += a.dt; const R = this.rag; if (!R) return;
    if (!R.asleep) {
      R.update(a.dt, (ev, x, y) => this.onRagEvent && this.onRagEvent(ev, R, x, y));
      R.draw(this.ragG, this);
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
    if (o.pose || Math.random() < 0.5) for (const n of PT) L[n] = [L[n][0], -L[n][1], L[n][2]];
    this.rest = PT.map((n) => L[n]);
    this.P = PT.map((n, i) => { const l = L[n]; const x = l[0] * cf - l[1] * sf, y = l[0] * sf + l[1] * cf; return { x, y, z: l[2], px: x, py: y, pz: l[2], r: RAD[i] }; });
    this.C = BONES.map(([a, b]) => { const A = this.P[IX[a]], B = this.P[IX[b]]; return { a: IX[a], b: IX[b], len: Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) }; });
    // los límites nunca exigen más que la pose inicial (agachado, etc.): evita que el sistema se autopropulse
    this.M = MINS.map(([a, b, m]) => { const A = this.P[IX[a]], B = this.P[IX[b]]; return { a: IX[a], b: IX[b], min: Math.min(m, Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) * 0.97) }; });
    this.X = MAXS.map(([a, b, m]) => { const A = this.P[IX[a]], B = this.P[IX[b]]; return { a: IX[a], b: IX[b], max: Math.max(m, Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) * 1.03) }; });
    this.fa = f; this.fa0 = f; this.restPelvis = L.pelvis;
    // sale de la postura exacta que tenía: con el paso que estaba dando y las manos donde las llevaba
    if (o.pose) o.pose.forEach((q, i) => { const p = this.P[i]; p.x = p.px = q[0]; p.y = p.py = q[1]; p.z = p.pz = Math.max(p.r, q[2]); });
    // frente del pecho en reposo, para saber después si yace boca arriba o boca abajo
    const n = this.normal(); this.sgn = Math.sign(n[0] * cf + n[1] * sf) || 1;
    const run = [o.vx || 0, o.vy || 0], runS = Math.hypot(run[0], run[1]);
    const kick = (name, v, vz = 0) => { const p = this.P[IX[name]]; p.px -= v[0] / 120; p.py -= v[1] / 120; p.pz -= vz / 120; };
    const all = (v, k = 1) => { for (const n of PT) kick(n, [v[0] * k, v[1] * k]); };
    
    if (runS > 0.3) all(run, 0.85);
    // tendido ya, solo se asienta; si no, los reflejos (reflex.js) deciden cómo cae
    this.mir = this.rest[3][1] > 0 ? -1 : 1; this.brain = null; if (o.lying) { this.type = 'laid'; kick('hL', [Math.random() - 0.5, Math.random() - 0.5]); kick('hR', [Math.random() - 0.5, Math.random() - 0.5]); } else { this.brain = new Reflex(this, o); this.type = this.brain.part; }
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
    // reposo: deja de simular cuando no se mueve
    let mv = 0; for (const p of this.P) mv = Math.max(mv, Math.abs(p.x - p.px) + Math.abs(p.y - p.py) + Math.abs(p.z - p.pz));
    if (this.t > 0.8 && mv < 0.0008 && (!this.brain || this.brain.done)) { if (++this.still > 30) { this.asleep = true; emit('settle'); } } else this.still = 0; if (this.brain && this.brain.done && !this.asleep && (this.doneT = (this.doneT || 0) + dt) > 3) { this.asleep = true; emit('settle'); } // y si algo sigue temblando, se para igual
  }
  step(h, emit) {
    const P = this.P, t = this.t, W = this.W, br = this.brain; this.ev = emit;
    // integración
    for (const p of P) {
      const onG = p.z <= p.r + 0.002, fr = onG ? 0.86 : 0.998;
      let vx = (p.x - p.px) * fr, vy = (p.y - p.py) * fr, vz = (p.z - p.pz) * 0.995; { const v = Math.hypot(vx, vy, vz); if (v > 0.07) { const q = 0.07 / v; vx *= q; vy *= q; vz *= q; } } // ningún punto pasa de 8 m/s: un miembro no sale disparado
      p.px = p.x; p.py = p.y; p.pz = p.z; p.x += vx; p.y += vy; p.z += vz - 9.8 * h * h;
    }
    if (br) br.step(h);
    // rigidez muscular: cada articulación frena el movimiento relativo de sus dos huesos (sin tirar hacia ninguna pose).
    // Es fuerte al principio (tono residual) y se relaja en unos segundos hasta una amortiguación mínima
    { const jd = br && br.mode !== 'down' ? 0.045 : 0.05 + 0.1 * Math.exp(-t / 1.6);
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
      if (br) br.pin(); if (it % 2 === 1) this.limits();
      for (let i = 0; i < P.length; i++) { const p = P[i];
        if (p.z < p.r) { if (!this.events.has(i) && p.pz - p.z > 0.01) { if (i === IX.neck || i === IX.pelvis) { this.events.add(i); emit(i === IX.pelvis ? 'pelvis' : 'chest'); } else if (i === IX.head) { this.events.add(i); emit('head'); } }
          p.z = p.r; }
        // muros: no atravesar celdas bloqueadas a la altura del punto
        if (W) { const ci = W.idx(this.ox + p.x, this.oy + p.y); if (ci >= 0 && W.block[ci] && p.z < Math.max(0.9, W.top[ci])) { p.x = p.px; p.y = p.py; } }
      }
    }
  }
  // dibujo cenital en cm: piernas, tronco, brazos y cabeza ordenados por altura
  // g: piezas (skins.js) · rig: de quién es el cuerpo
  draw(g, rig) {
    const P = this.P, S = LIE * 100, q = (n) => P[IX[n]], K = rig.skin, headG = rig.head; // mismas proporciones que de pie: hombros, casco y miembros del mismo grueso, y el largo algo recogido
    const n = this.normal(), up = n[2] * this.sgn / (Math.hypot(n[0], n[1], n[2]) || 1); // >0 boca arriba
    const nt = Math.min(3, rig.k.tubesN ?? rig.k.tubes ?? 0), items = [], at = (p) => [p.x * S, p.y * S];
    const seg = (a, b, w, piece, L, f, zAdd = 0) => { const A = q(a), B = q(b); items.push({ z: (A.z + B.z) / 2 + zAdd, f: () => g.seg(K.get(piece), at(A), at(B), L, w * (1 + (A.z + B.z) * 0.03), grey(f)) }); };
    for (const sd of ['L', 'R']) { const f = sd === 'L' ? 0.88 : 1;
      seg('hip' + sd, 'kn' + sd, 0.9, 'thigh:' + sd, LEG1, f, 0.005); seg('kn' + sd, 'ft' + sd, 0.92, 'shin:' + sd, 28, f);
      items.push({ z: q('ft' + sd).z + 0.01, f: () => { const A = q('kn' + sd), F = q('ft' + sd), a = Math.atan2(F.y - A.y, F.x - A.x), l = Math.hypot(F.x - A.x, F.y - A.y), e = clamp(1 - l / 0.45, 0, 1); g.put(K.get('boot:' + sd), F.x * S + Math.cos(a) * 3, F.y * S + Math.sin(a) * 3, a + (up > 0 ? (sd === 'L' ? 0.35 : -0.35) : 0), 0.58 + e * 0.34 + (up < -0.3 ? 0.2 : 0), 1); } });
      seg('sh' + sd, 'el' + sd, 0.92, 'armUp:' + sd, ARM1, f, 0.02); seg('el' + sd, 'h' + sd, 0.95, 'armLo:' + sd, ARM1, f, 0.02);
      items.push({ z: q('h' + sd).z + 0.03, f: () => { const E = q('el' + sd), H = q('h' + sd); g.put(K.get('hand:' + sd), H.x * S, H.y * S, Math.atan2(H.y - E.y, H.x - E.x), 0.95, 0.95); } });
    }
    // tronco: el pecho si yace boca arriba, la espalda si yace boca abajo, encogido según se le vea de frente o de canto
    items.push({ z: (q('neck').z + q('pelvis').z) / 2, f: () => {
      const a = q('shL'), b = q('shR'), ne = q('neck'), pe = q('pelvis'); let sx = ne.x - pe.x, sy = ne.y - pe.y; const Ls = Math.hypot(sx, sy); if (Ls < 1e-3) { sx = Math.cos(this.fa); sy = Math.sin(this.fa); }
      const uz = (ne.z - pe.z) / (Math.hypot(ne.x - pe.x, ne.y - pe.y, ne.z - pe.z) || 1); if (uz > 0.72) { const m = (this.sgn || 1), r = Math.atan2(n[1] * m, n[0] * m); g.put(rig.body9.get('torso:' + rig.vested), (a.x + b.x) / 2 * S, (a.y + b.y) / 2 * S, r); if (nt) putTubes(g, nt, (a.x + b.x) / 2 * S + Math.cos(r) * SLUNG[0], (a.y + b.y) / 2 * S + Math.sin(r) * SLUNG[0], r + SLUNG[1]); return; }
      const mx = (ne.x + pe.x) / 2 * S, my = (ne.y + pe.y) / 2 * S, ta = Math.atan2(sy, sx) + (up > 0 ? 1.05 : -1.05), tubes = () => putTubes(g, nt, mx + Math.cos(Math.atan2(sy, sx)) * 4, my + Math.sin(Math.atan2(sy, sx)) * 4, ta, 1.06); if (nt && up > 0) tubes(); // boca arriba, los tiene debajo y asoman por los lados
      const half = Math.max(9.5, Math.hypot(b.x - a.x, b.y - a.y) * S / 2 + 6); g.put(rig.body9.get(`lie:${up > 0 ? 1 : 0}:${rig.vested}`), (ne.x + pe.x) / 2 * S, (ne.y + pe.y) / 2 * S, Math.atan2(sy, sx), Math.max(0.42, Ls * S / LONG), half / HALF); if (nt && up <= 0) tubes();
    } });
    items.sort((p, r) => p.z - r.z);
    g.begin(); for (const it of items) it.f(); g.end();
    // cabeza: boca arriba, la cara, con la coronilla hacia fuera del cuerpo. Boca abajo, la de siempre, con la frente donde mira el pecho
    const H = q('head'), N = q('neck'); headG.visible = true; if (headG.parent !== g.parent) g.parent.addChild(headG);
    headG.position.set(H.x * S, H.y * S); headG.scale.set(1.08 + H.z * 0.05);
    { const nl = (this.sgn || 1) / (Math.hypot(n[0], n[1], n[2]) || 1), vx = H.x - N.x, vy = H.y - N.y, vl = Math.hypot(vx, vy, H.z - N.z) || 1, fx = n[0] * nl - vx / vl * up, fy = n[1] * nl - vy / vl * up; const face = H.z > 0.75 ? '' : up > 0.2 ? 'face' : up < -0.2 && rig.rag ? 'nape' : ''; rig.look9(face); if (face) { if (Math.hypot(vx, vy) > 0.03) headG.rotation = Math.atan2(vy, vx); } else if (Math.hypot(fx, fy) > 0.08) headG.rotation = Math.atan2(fy, fx); }
    if (up < 0 && !this.flipped) { this.flipped = true; } headG.alpha = 1;
  }
}
const ease = (t) => t * t * (3 - 2 * t);
function lerp2(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

// arma suelta (cae al morir) — gráfico independiente en cm
// escudo balístico visto desde arriba: placa curva con su mirilla y el asa por dentro
function shieldArt(k) { const g = new PX.Graphics(), W = 31, arc = (r, w) => Array.from({ length: 13 }, (_, i) => { const u = -1 + i / 6; return [r - u * u * 6, u * w]; }), P = (a, b) => [...a, ...b.slice().reverse()].flat(); g.beginFill(0x08090a, 0.5).drawPolygon(P(arc(-3.4, W + 1), arc(3.4, W + 1))).endFill(); g.beginFill(0x1d1f21).drawPolygon(P(arc(-2.4, W), arc(2.6, W))).endFill(); g.beginFill(0x3a3e42).drawPolygon(P(arc(1.1, W - 1), arc(2.3, W - 1))).endFill(); g.beginFill(0x6f95a8, 0.85).drawPolygon(P(arc(-1.2, 11), arc(1.6, 11))).endFill(); g.beginFill(0xcfe6ee, 0.5).drawPolygon(P(arc(0.4, 10), arc(1.1, 10))).endFill(); g.beginFill(0x111214).drawRoundedRect(-7, -9, 4.5, 3, 1).drawRoundedRect(-7, 6, 4.5, 3, 1).drawRoundedRect(-7.6, -9, 2, 18, 1).endFill(); void k; return g; }
export function droppedGun(id) { const g = new PX.Graphics(); drawGun(g, id); const c = new PX.Container(); c.addChild(g); g.position.set(-(GUNS[id].len || 20) / 2, 0); c.scale.set(0.01); return c; }
