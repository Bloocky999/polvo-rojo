import { drawGunVector } from './guns.js';
import { AMMO_DEF, CAL } from '../sim/weapons.js';
// Iconos de inventario dibujados por código: armas de perfil con sus proporciones reales (milímetros),
// cargadores, material médico y equipo. Cada pieza se rellena con su material (polímero, acero pavonado,
// aluminio anodizado, madera, tela) con luz desde arriba, grano, bordes y brillos, y se encaja en la celda.

// ---------------------------------------------------------------- utilidades de dibujo
let NOISE = null;
function noisePat(x) {
  if (!NOISE) { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'), im = k.createImageData(128, 128); let s = 1234567;
    for (let i = 0; i < im.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = 128 + ((s >> 8) % 120) - 60; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    k.putImageData(im, 0, 0); NOISE = c; }
  return x.createPattern(NOISE, 'repeat');
}
let PXS = 1; // tamaño de un píxel en unidades del dibujo
function trace(x, s) {
  x.beginPath();
  if (s.r) { const [a, b, w, h, r = 0] = s.r; x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); return [a, b, a + w, b + h]; }
  if (s.e) { const [cx, cy, rx, ry] = s.e; x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); return [cx - rx, cy - ry, cx + rx, cy + ry]; }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const bb = (X, Y) => { x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); };
  s.p.forEach((q, i) => {
    if (q[0] === 'q') { x.quadraticCurveTo(q[1], q[2], q[3], q[4]); bb(q[3], q[4]); bb(q[1], q[2]); }
    else if (q[0] === 'c') { x.bezierCurveTo(q[1], q[2], q[3], q[4], q[5], q[6]); bb(q[5], q[6]); }
    else { i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); bb(q[0], q[1]); }
  });
  x.closePath(); return [x0, y0, x1, y1];
}
// material: base + luz cenital + grano + vetas (madera) + brillo especular (metal) + contorno
function part(x, s) {
  const b = trace(x, s); x.save(); x.fillStyle = s.c; x.fill(); x.clip();
  const h = b[3] - b[1] || 1, hl = s.hl ?? 0.16, sh = s.sh ?? 0.38;
  const g = x.createLinearGradient(0, b[1], 0, b[3]); g.addColorStop(0, `rgba(255,255,255,${hl})`); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${sh})`); x.fillStyle = g; x.fillRect(b[0], b[1], b[2] - b[0], h);
  if (s.wood) { x.globalAlpha = 0.22; x.strokeStyle = '#2a160a'; x.lineWidth = PXS * 0.9; for (let k = 0; k < 9; k++) { const yy = b[1] + (k + 0.5) * h / 9; x.beginPath(); x.moveTo(b[0], yy); for (let X = b[0]; X <= b[2]; X += (b[2] - b[0]) / 8) x.lineTo(X, yy + Math.sin(X * 0.05 + k * 1.7) * h * 0.05); x.stroke(); } x.globalAlpha = 1; }
  if (s.metal) { const y = b[1] + h * 0.22; const g2 = x.createLinearGradient(0, y - h * 0.12, 0, y + h * 0.12); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.5, `rgba(255,255,255,${s.metal})`); g2.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g2; x.fillRect(b[0], y - h * 0.12, b[2] - b[0], h * 0.24); }
  if (s.grain !== 0) { x.globalCompositeOperation = 'overlay'; x.globalAlpha = s.grain ?? 0.16; x.fillStyle = noisePat(x); x.save(); x.scale(PXS, PXS); x.fillRect(b[0] / PXS, b[1] / PXS, (b[2] - b[0]) / PXS, h / PXS); x.restore(); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  // bisel: luz en los cantos superiores y sombra en los inferiores, dentro de la pieza
  if (s.bevel !== 0 && s.c !== 'transparent') { const o = PXS * 1.3; x.lineWidth = PXS * 1.6;
    x.save(); x.translate(0, o); trace(x, s); x.restore(); x.strokeStyle = `rgba(255,255,255,${s.bev ?? 0.22})`; x.stroke();
    x.save(); x.translate(0, -o); trace(x, s); x.restore(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.stroke(); }
  x.restore();
  if (s.edge !== 0) { trace(x, s); x.lineWidth = PXS * (s.lw || 1); x.strokeStyle = s.edge || 'rgba(0,0,0,0.6)'; x.stroke(); }
  return b;
}
const line = (x, pts, c, w, cap = 'round') => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.strokeStyle = c; x.lineWidth = w; x.lineCap = cap; x.stroke(); };
const dot = (x, cx, cy, r, c) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = c; x.fill(); };
// raíl Picatinny: base y dientes
function rail(x, x0, y0, len, h, c = '#1d1e20', down = false) {
  part(x, { r: [x0, y0, len, h, 1], c, metal: 0.08 });
  x.fillStyle = 'rgba(0,0,0,0.55)'; for (let X = x0 + 4; X < x0 + len - 3; X += 10) x.fillRect(X, down ? y0 + h * 0.45 : y0, 4.5, h * 0.55);
  x.fillStyle = 'rgba(255,255,255,0.09)'; for (let X = x0 + 8.5; X < x0 + len - 3; X += 10) x.fillRect(X, down ? y0 + h - 1.5 : y0, 5, 1.2);
}
// encaja una caja de dibujo [x0,y0,x1,y1] en el área W×H con margen, centrada
function fit(x, box, W, H, pad = 0.06) {
  const bw = box[2] - box[0], bh = box[3] - box[1], s = Math.min((W * (1 - pad * 2)) / bw, (H * (1 - pad * 2)) / bh);
  x.translate(W / 2, H / 2); x.scale(s, s); x.translate(-(box[0] + bw / 2), -(box[1] + bh / 2)); PXS = 1 / s; x.lineJoin = 'round';
}
// sombra suave bajo el objeto: se dibuja la figura a un lado con desenfoque
// (se pinta aparte y se compone con sombra, para que las piezas no se proyecten sombra entre sí)
function softShadow(x, fn) {
  const cv = x.canvas, c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const k = c.getContext('2d'); k.setTransform(x.getTransform()); k.lineJoin = 'round'; fn(k);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
  // contraluz suave (separa las piezas oscuras del fondo de la celda) y sombra proyectada
  x.shadowColor = 'rgba(205,215,200,0.22)'; x.shadowBlur = Math.max(2, cv.width / 90); x.drawImage(c, 0, 0);
  x.shadowColor = 'rgba(0,0,0,0.65)'; x.shadowBlur = Math.max(2, cv.width / 60); x.shadowOffsetY = Math.max(1, cv.height / 80); x.drawImage(c, 0, 0);
  // realce de exposición: suma una fracción de la propia imagen (funciona en cualquier navegador)
  x.shadowColor = 'transparent'; x.globalCompositeOperation = 'lighter'; x.globalAlpha = LIFT; x.drawImage(c, 0, 0); x.restore();
}
let LIFT = 0.1;

// ---------------------------------------------------------------- colores
const BLK = '#1e1f21', BLK2 = '#2a2b2e', PARK = '#2c2d2b', STEEL = '#3a3c3e', ALU = '#55585a', FDE = '#8a7656', OD = '#4e5338', WOOD = '#7a4726', WOOD2 = '#8a5530', PLUM = '#5a2e26', BRASS = '#c9a04a', COPPER = '#b8683a';

const CASE = { ps: '#7a7652', bp: '#7a7652', t45: '#7a7652', n7n6: '#7a7652', n7n22: '#7a7652', lps: '#7a7652', b32: '#7a7652', t46: '#7a7652' };
const TIP = { m855: '#4f7d3a', m995: '#111111', m856: '#d0521f', m80: COPPER, m993: '#111111', m62: '#d0521f', ps: COPPER, bp: '#111111', t45: '#4f7d3a', n7n6: COPPER, n7n22: '#b02a2a', lps: '#b9b9b0', b32: '#111111', t46: '#4f7d3a', fmj9: COPPER, jhp9: '#9a5a30', buck: '#b02a2a', slug: '#3a6a9a' };
const caseOf = (a) => CASE[a] || BRASS, tipOf = (a) => TIP[a] || COPPER;
function round(x, cx, y, w, h, ammo) {
  part(x, { r: [cx - w / 2, y + h * 0.32, w, h * 0.68, w * 0.12], c: caseOf(ammo), metal: 0.4, edge: 'rgba(40,30,10,0.7)' });
  part(x, { p: [[cx - w * 0.42, y + h * 0.34], [cx - w * 0.36, y + h * 0.12], ['q', cx, y - h * 0.04, cx + w * 0.36, y + h * 0.12], [cx + w * 0.42, y + h * 0.34]], c: COPPER, metal: 0.45, edge: 'rgba(60,20,10,0.6)' });
  part(x, { p: [[cx - w * 0.2, y + h * 0.07], ['q', cx, y - h * 0.04, cx + w * 0.2, y + h * 0.07]], c: tipOf(ammo), edge: 0, grain: 0, bevel: 0 });
  if (ammo === 'n7n22' || ammo === 'b32' || ammo === 'bp') part(x, { r: [cx - w / 2, y + h * 0.33, w, h * 0.05, 0], c: '#b02a2a', edge: 0, grain: 0, bevel: 0 });
}

// ---------------------------------------------------------------- armas: dibujo vectorial (ui/guns.js)
const TUBEBAND = { at4heat: ['#d9a93a', 'HEAT'], at4hedp: ['#c4502e', 'HEDP'], at4cs: ['#6fa3c8', 'CS AST'] }; let TUBE = 'at4heat';
export function drawGunIcon(x, id, W, H, pad = 0.03, px) { drawGunVector(x, id, W, H, pad, { px, band: id === 'at4' && TUBEBAND[TUBE][0] }); }
// milímetros por casilla. El equipo puesto y los cargadores comparten escala; las armas largas guardadas en una rejilla, la suya
export const MMC = 140, MMG = 252; const VMAG = new Set(['mag_stanag', 'mag_m14', 'mag_glock', 'mag_akm', 'mag_ak74', 'mag_rpk45', 'mag_svd', 'box_m249', 'box_pkm', 'gl40', 'pg7v']);

// caja de cartuchos sueltos: cartón con banda del color de la punta y tres cartuchos delante
function ammoBox(x, d) {
  const am = d.ammo, steel = !!CASE[am], sg = d.cal === '12g';
  part(x, { r: [0, 20, 120, 90, 4], c: steel ? '#6a6a52' : sg ? '#8a2a22' : '#8a7a5a', hl: 0.22 });
  part(x, { r: [0, 40, 120, 18, 0], c: tipOf(am), edge: 0 }); x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = 'bold 13px monospace'; x.fillText(AMMO_SHORT[am] || '', 6, 54);
  if (sg) for (let k = 0; k < 3; k++) { part(x, { r: [18 + k * 32, 66, 24, 44, 3], c: am === 'slug' ? '#3a6a9a' : '#b02a2a', hl: 0.3 }); part(x, { r: [16 + k * 32, 96, 28, 14, 2], c: BRASS, metal: 0.5 }); }
  else for (let k = 0; k < 3; k++) round(x, 30 + k * 30, 62, 18, 48, am);
}
const AMMO_SHORT = { m855: '5.56 FMJ', m995: '5.56 AP', m856: '5.56 TRZ', m80: '7.62 FMJ', m993: '7.62 AP', m62: '7.62 TRZ', ps: '7.62 PS', bp: '7.62 BP', t45: '7.62 TRZ', n7n6: '5.45 PS', n7n22: '5.45 BP', lps: '54R LPS', b32: '54R B-32', t46: '54R TRZ', fmj9: '9 FMJ', jhp9: '9 JHP', buck: '00 BUCK', slug: 'SLUG' };
// ---------------------------------------------------------------- granada, médico y equipo
const ITEMF = {
  stun: [[-30, -30, 90, 110], (x) => { // M84: cilindro perforado, espoleta, palanca y anilla
    part(x, { r: [2, 26, 30, 62, 5], c: '#5c625c', metal: 0.35, hl: 0.3, sh: 0.5 }); for (const Y of [36, 52, 68]) for (const X of [9, 21]) part(x, { e: [X + 1, Y, 3.6, 4.6], c: '#141617', grain: 0, hl: 0 }); part(x, { r: [6, 6, 22, 20, 3], c: '#6a6c66', metal: 0.3 }); part(x, { p: [[24, 6], [32, 4], [46, 62], [40, 68], [34, 30]], c: '#7a7c76', metal: 0.4 }); part(x, { e: [-12, 6, 14, 14], c: 'transparent', edge: '#a8aaa4', lw: 4, grain: 0, hl: 0, sh: 0 }); x.fillStyle = 'rgba(230,220,120,0.7)'; x.font = '8px monospace'; x.fillText('M84', 9, 84); }],
  frag: [[-30, -40, 90, 100], (x) => { // M67: esfera, espoleta, palanca y anilla
    part(x, { e: [28, 58, 34, 36], c: '#4f5634', hl: 0.3, sh: 0.55 }); part(x, { r: [16, 6, 24, 20, 3], c: '#5a5c56', metal: 0.3 });
    part(x, { p: [[38, 6], [46, 4], [64, 70], [58, 76], [50, 30]], c: '#6a6c66', metal: 0.4 }); part(x, { e: [-6, 6, 15, 15], c: 'transparent', edge: '#a8aaa4', lw: 4, grain: 0, hl: 0, sh: 0 }); line(x, [[8, 10], [18, 14]], '#8a8c86', 3);
    x.fillStyle = 'rgba(230,220,120,0.65)'; x.font = '9px monospace'; x.fillText('M67', 16, 64); }],
  bandage: [[-6, -6, 112, 112], (x) => { // venda de emergencia envasada al vacío
    part(x, { r: [0, 0, 100, 100, 10], c: '#5a5f45', hl: 0.25, sh: 0.45 }); part(x, { r: [10, 12, 80, 50, 6], c: '#e4dcc4', hl: 0.2 }); part(x, { r: [10, 12, 80, 10, 3], c: '#b8382c', grain: 0 });
    x.fillStyle = '#2a2a2a'; x.font = 'bold 11px monospace'; x.fillText('EMERGENCY', 16, 40); x.fillText('BANDAGE', 22, 54); line(x, [[14, 74], [86, 74]], 'rgba(255,255,255,0.2)', 2); line(x, [[14, 84], [70, 84]], 'rgba(255,255,255,0.15)', 2); }],
  tourniquet: [[-10, -10, 130, 120], (x) => { // CAT plegado: cinta, varilla con cierre y lengüeta roja
    part(x, { r: [6, 20, 100, 62, 12], c: '#1d1d1e', hl: 0.12 }); part(x, { r: [14, 28, 84, 46, 8], c: '#2a2a2b' }); for (let X = 20; X < 92; X += 6) line(x, [[X, 32], [X, 70]], 'rgba(255,255,255,0.04)', 2);
    part(x, { p: [[0, 30], [16, 20], [110, 72], [96, 84]], c: '#121213', metal: 0.15 }); part(x, { r: [42, 42, 30, 22, 4], c: '#18181a' }); part(x, { r: [96, 8, 22, 16, 3], c: '#c0322a', hl: 0.3 }); x.fillStyle = '#fff'; x.font = 'bold 8px monospace'; x.fillText('TIME', 98, 19); }],
  hemostatic: [[-6, -6, 132, 92], (x) => { part(x, { r: [0, 0, 120, 80, 6], c: '#c6c2b6', hl: 0.3, metal: 0.25 }); part(x, { r: [0, 0, 120, 20, 3], c: '#2a5a8a', grain: 0 }); part(x, { r: [8, 30, 104, 40, 4], c: '#e8e6de' }); x.fillStyle = '#2a5a8a'; x.font = 'bold 13px sans-serif'; x.fillText('QuikClot', 16, 54); x.fillStyle = '#c8382c'; x.fillRect(90, 40, 6, 18); x.fillRect(84, 46, 18, 6); x.fillStyle = '#fff'; x.font = 'bold 9px monospace'; x.fillText('HEMOSTATIC', 18, 14); }],
  splint: [[-6, -6, 76, 188], (x) => { // férula SAM enrollada (espuma naranja y azul)
    part(x, { r: [4, 0, 58, 176, 26], c: '#d6782c', hl: 0.3, sh: 0.4 }); for (let k = 0; k < 6; k++) line(x, [[10, 24 + k * 26], [56, 30 + k * 26]], 'rgba(120,50,10,0.3)', 2);
    part(x, { r: [4, 0, 14, 176, 7], c: '#2a5a9a', hl: 0.25 }); part(x, { e: [33, 160, 22, 10], c: '#c46a24' }); part(x, { e: [33, 160, 10, 4], c: '#8a4416' }); }],
  painkiller: [[-6, -6, 122, 102], (x) => { part(x, { r: [0, 0, 112, 92, 4], c: '#aeb2b6', metal: 0.4, hl: 0.3 }); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { part(x, { e: [18 + i * 26, 28 + j * 36, 10, 10], c: '#e6e8ea', hl: 0.4 }); dot(x, 15 + i * 26, 24 + j * 36, 3, 'rgba(255,255,255,0.8)'); } x.fillStyle = 'rgba(0,0,0,0.5)'; x.font = '8px monospace'; x.fillText('IBUPROFENO', 26, 88); }],
  ifak: [[-6, -6, 132, 112], (x) => { part(x, { r: [0, 6, 120, 98, 14], c: '#5a5f45', hl: 0.22, sh: 0.5 }); part(x, { r: [0, 6, 120, 28, 12], c: '#4c5038' }); line(x, [[10, 34], [110, 34]], '#2e3022', 3);
    for (let k = 0; k < 4; k++) line(x, [[8, 50 + k * 14], [112, 50 + k * 14]], 'rgba(0,0,0,0.25)', 4); part(x, { r: [40, 48, 40, 40, 4], c: '#a5302a', hl: 0.25 }); x.fillStyle = '#eee'; x.fillRect(56, 54, 8, 28); x.fillRect(46, 64, 28, 8); dot(x, 104, 18, 5, '#2a2a22'); }],
  surgical: [[-6, -6, 220, 112], (x) => { part(x, { r: [0, 0, 210, 100, 10], c: '#2f3a42', hl: 0.22, sh: 0.5, metal: 0.15 }); part(x, { r: [0, 0, 210, 22, 8], c: '#3a4650' }); line(x, [[6, 22], [204, 22]], '#1a2026', 3);
    part(x, { r: [30, 16, 24, 14, 3], c: '#9aa0a4', metal: 0.5 }); part(x, { r: [156, 16, 24, 14, 3], c: '#9aa0a4', metal: 0.5 }); part(x, { r: [88, 44, 34, 34, 4], c: '#a5302a' }); x.fillStyle = '#eee'; x.fillRect(101, 48, 8, 26); x.fillRect(92, 57, 26, 8); x.fillStyle = 'rgba(255,255,255,0.4)'; x.font = '10px monospace'; x.fillText('KIT QUIRÚRGICO', 54, 94); }],
  plasma: [[-6, -10, 96, 200], (x) => { // bolsa de expansor de plasma con vía
    part(x, { r: [30, -6, 24, 14, 4], c: '#d8d8d4' }); part(x, { p: [[4, 10], [80, 10], [84, 120], [64, 146], [20, 146], [0, 120]], c: 'rgba(222,196,120,0.78)', hl: 0.45, sh: 0.25, grain: 0.05, edge: 'rgba(240,240,236,0.9)', lw: 2 });
    part(x, { r: [12, 30, 60, 40, 2], c: '#f0eee6', grain: 0 }); x.fillStyle = '#2a5a8a'; x.font = 'bold 9px sans-serif'; x.fillText('HEXTEND', 16, 46); x.fillStyle = '#555'; x.font = '8px monospace'; x.fillText('500 ml', 22, 62);
    line(x, [[42, 146], [42, 186]], 'rgba(230,230,226,0.9)', 4); part(x, { r: [36, 176, 12, 16, 2], c: '#2a6aa8' }); }],
  helmet: [[-10, -10, 172, 132], (x) => { // casco balístico de corte alto con raíles y soporte de NVG
    part(x, { p: [[6, 96], [8, 52], ['q', 18, 4, 80, 2], ['q', 146, 4, 154, 60], [152, 86], [118, 86], [112, 98], [40, 100]], c: '#7a6b4e', hl: 0.28, sh: 0.5 });
    part(x, { r: [60, 6, 40, 20, 4], c: '#1e1e1e' }); part(x, { r: [16, 60, 40, 10, 2], c: '#222', grain: 0 }); for (let X = 20; X < 54; X += 8) x.fillRect(X, 60, 4, 4);
    part(x, { p: [[118, 58], [146, 58], [150, 70], [118, 72]], c: '#5e523c' }); part(x, { r: [62, 58, 44, 22, 8], c: '#6a5c42' }); line(x, [[40, 100], [44, 118], [76, 120]], '#2a2a2a', 4); }],
  armor: [[-10, -10, 172, 182], (x) => { // portaplacas de frente: hombreras, MOLLE y bolsa de cargadores
    part(x, { p: [[24, 0], [50, 0], [56, 24], [100, 24], [106, 0], [132, 0], [140, 30], [146, 160], [10, 160], [16, 30]], c: '#7a6c4e', hl: 0.25, sh: 0.5 });
    part(x, { p: [[56, 24], [100, 24], [96, 40], [60, 40]], c: '#3a3326', grain: 0 });
    for (let k = 0; k < 4; k++) { line(x, [[22, 56 + k * 14], [134, 56 + k * 14]], 'rgba(0,0,0,0.32)', 5); for (let X = 30; X < 132; X += 16) line(x, [[X, 52 + k * 14], [X, 60 + k * 14]], 'rgba(0,0,0,0.35)', 2); }
    for (let k = 0; k < 3; k++) { part(x, { r: [22 + k * 38, 104, 34, 50, 4], c: '#6c5e44', hl: 0.22 }); part(x, { r: [24 + k * 38, 104, 30, 14, 3], c: '#5e523c' }); }
    part(x, { r: [64, 40, 28, 12, 2], c: '#4a5038' }); }],
  pack: [[-10, -14, 182, 182], (x, d) => { // mochila de frente con tirantes de compresión y bolsillo
    const base = d.id === 'pack_med' ? '#5d634a' : d.id === 'pack_mg' || d.id === 'pack_ammo' ? '#5a5240' : '#7a6c4e';
    part(x, { r: [58, -8, 56, 20, 8], c: '#2a2a24' }); part(x, { r: [6, 4, 160, 162, 22], c: base, hl: 0.25, sh: 0.5 });
    part(x, { r: [26, 70, 120, 84, 14], c: base, hl: 0.3, sh: 0.45 }); line(x, [[30, 92], [142, 92]], 'rgba(0,0,0,0.3)', 3);
    for (const X of [40, 130]) { line(x, [[X, 10], [X, 160]], 'rgba(0,0,0,0.35)', 7); part(x, { r: [X - 8, 54, 16, 12, 2], c: '#1e1e1a' }); }
    for (let k = 0; k < 3; k++) line(x, [[50, 108 + k * 14], [122, 108 + k * 14]], 'rgba(0,0,0,0.28)', 5);
    if (d.id === 'pack_med') { part(x, { r: [66, 18, 40, 40, 4], c: '#a5302a' }); x.fillStyle = '#eee'; x.fillRect(82, 22, 8, 32); x.fillRect(70, 34, 32, 8); }
    if (d.id === 'pack_mg' || d.id === 'pack_ammo') { part(x, { r: [60, 22, 52, 30, 4], c: '#4a4434' }); x.fillStyle = 'rgba(230,220,180,0.6)'; x.font = '11px monospace'; x.fillText('5,56', 70, 42); } }],
};
// dibuja el icono de un objeto en W×H (rotado si va girado en la rejilla)
export function drawItem(x, it, W, H, px) {
  const d = it.def; x.clearRect(0, 0, W, H); x.save();
  if (it.rot) { x.translate(W, 0); x.rotate(Math.PI / 2); [W, H] = [H, W]; }
  const U = Math.min(W / d.w, H / d.h), pg = px || U / MMG;
  if (d.gun === 'at4' || d.id === 'at4t') { TUBE = (it.gun && it.gun.ammo) || it.ammo || 'at4heat'; if (it.gun && !it.gun.chamber) x.globalAlpha = 0.45; drawGunIcon(x, 'at4', W, H, 0.03, pg); TUBE = 'at4heat'; x.restore(); return; }
  if (d.kind === 'weapon' || d.kind === 'heavy') { drawGunIcon(x, d.gun || d.id, W, H, 0.03, pg); x.restore(); return; }
  if (VMAG.has(d.id)) { const a = it.ammo || AMMO_DEF[CAL[d.magType]]; drawGunVector(x, d.id, W, H, 0.03, { px: px || U / MMC, round: d.cap > 1 && it.count !== 0 && [caseOf(a), COPPER, tipOf(a)] }); x.restore(); return; }
  if (d.kind === 'ammo') { fit(x, [-4, -14, 124, 114], W, H, 0.07); LIFT = 0.12; softShadow(x, (k) => ammoBox(k, d)); x.restore(); return; }
  const spec = ITEMF[d.id] || (d.kind === 'pack' ? ITEMF.pack : null) || ITEMF[d.med];
  if (spec) { const [box, fn] = spec; fit(x, box, W, H, 0.07); softShadow(x, (k) => fn(k, d, it)); LIFT = 0.1; }
  x.restore();
}
