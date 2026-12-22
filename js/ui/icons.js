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

// ---------------------------------------------------------------- armas (perfil izquierdo, milímetros, y hacia abajo)
const STANAG = (x, X, Y, k = 1) => { // cargador STANAG de 30 colocado en el pozo
  part(x, { p: [[X, Y], [X + 56, Y], [X + 60, Y + 90 * k], [X + 66, Y + 172 * k], [X + 10, Y + 180 * k], [X + 4, Y + 92 * k]], c: '#34373a', metal: 0.1, hl: 0.12 });
  line(x, [[X + 6, Y + 30], [X + 9, Y + 168 * k]], 'rgba(255,255,255,0.07)', 3); part(x, { r: [X + 7, Y + 170 * k, 62, 14, 3], c: '#26282a' });
};
function gunM4(x, gl) {
  // culata telescópica, tubo y cantonera
  part(x, { r: [150, 22, 96, 22, 4], c: BLK2, metal: 0.25 });
  part(x, { p: [[10, 12], [36, 8], [168, 16], [176, 24], [176, 48], [150, 54], [40, 84], [10, 88]], c: BLK, hl: 0.14 });
  part(x, { p: [[56, 30], [150, 24], [150, 42], [56, 62]], c: '#151618', edge: 0, grain: 0, bevel: 0 }); part(x, { r: [96, 20, 50, 7, 3], c: '#18191b' });
  part(x, { r: [0, 8, 14, 84, 3], c: '#101112' }); for (let k = 0; k < 6; k++) line(x, [[2, 18 + k * 12], [12, 18 + k * 12]], 'rgba(255,255,255,0.07)', 2);
  // empuñadura y guardamonte
  part(x, { p: [[266, 62], [308, 62], [302, 76], [292, 146], [282, 154], [248, 150], [246, 138]], c: BLK, hl: 0.14 });
  for (let k = 0; k < 4; k++) line(x, [[262 + k * 2, 84 + k * 14], [292 - k * 1.5, 86 + k * 14]], 'rgba(255,255,255,0.05)', 2);
  line(x, [[306, 64], [312, 82], [360, 84], [362, 64]], BLK2, 4); line(x, [[322, 62], [326, 76], [330, 78]], '#111', 3);
  // cajón inferior con pozo del cargador
  part(x, { p: [[232, 36], [430, 36], [430, 64], [418, 72], [404, 72], [400, 66], [306, 66], [262, 66], [240, 58]], c: '#2c2e30', metal: 0.14 });
  STANAG(x, 344, 60, 1);
  part(x, { r: [342, 58, 64, 14, 2], c: '#2c2e30', metal: 0.1 });
  // cajón superior, ventana de expulsión, asistente de cierre y raíl
  part(x, { p: [[236, 2], [432, 2], [432, 38], [236, 38]], c: '#303234', metal: 0.22 });
  part(x, { r: [296, 15, 52, 12, 1], c: '#0d0d0e', grain: 0 }); line(x, [[298, 17], [346, 17]], 'rgba(255,255,255,0.15)', 1.5);
  dot(x, 380, 24, 6, '#202123'); dot(x, 379, 23, 2.5, 'rgba(255,255,255,0.12)');
  part(x, { r: [232, 4, 22, 8, 2], c: '#202123' });
  rail(x, 240, -4, 192, 10);
  // óptica (punto rojo con montura)
  part(x, { r: [318, -16, 52, 14, 2], c: '#202123' });
  part(x, { r: [300, -46, 96, 32, 9], c: '#1a1b1d', metal: 0.22 }); part(x, { r: [290, -48, 14, 36, 4], c: '#131415' }); part(x, { r: [392, -48, 14, 36, 4], c: '#131415' });
  dot(x, 340, -48, 6, '#242528'); line(x, [[300, -40], [392, -40]], 'rgba(255,255,255,0.1)', 2);
  // guardamanos con raíles
  const hgEnd = gl ? 600 : 632;
  part(x, { p: [[432, 0], [hgEnd, 0], [hgEnd, 48], [432, 48]], c: '#26282a', hl: 0.12 });
  rail(x, 434, -6, hgEnd - 438, 9); if (!gl) rail(x, 434, 44, hgEnd - 438, 9, '#1d1e20', true);
  for (let X = 452; X < hgEnd - 20; X += 34) part(x, { r: [X, 16, 22, 12, 6], c: '#0f1011', grain: 0, edge: 'rgba(255,255,255,0.08)' });
  // cañón, base de punto de mira, apagallamas
  part(x, { r: [hgEnd, 14, 860 - hgEnd - 52, 12, 3], c: PARK, metal: 0.22 });
  part(x, { p: [[640, 4], [676, 4], [676, 34], [664, 40], [640, 34]], c: BLK2, metal: 0.12 }); part(x, { p: [[646, 4], [670, 4], [664, -26], [652, -26]], c: BLK2 });
  part(x, { r: [806, 9, 50, 22, 3], c: '#202123', metal: 0.2 }); for (let k = 0; k < 3; k++) part(x, { r: [818 + k * 11, 12, 6, 6, 1], c: '#090909', grain: 0, edge: 0 });
  if (gl) { // M203: tubo, receptor y gatillo propio
    part(x, { r: [450, 50, 270, 28, 6], c: '#2a2c2e', metal: 0.25 }); part(x, { r: [446, 48, 64, 34, 5], c: '#232527', metal: 0.12 });
    line(x, [[474, 82], [478, 98], [500, 98], [502, 84]], BLK2, 3.5); part(x, { r: [714, 48, 10, 32, 2], c: '#151617' });
    for (let X = 540; X < 700; X += 26) line(x, [[X, 54], [X, 74]], 'rgba(0,0,0,0.35)', 2);
  }
  // selector, retén del cargador, tornillos
  dot(x, 300, 48, 5, '#121314'); line(x, [[300, 48], [316, 44]], '#121314', 3);
  dot(x, 252, 48, 2.6, '#121314'); dot(x, 412, 48, 2.6, '#121314');
}
function gunAK(x, k74) {
  const F = k74 ? PLUM : WOOD, F2 = k74 ? '#4a241e' : WOOD2, wd = !k74;
  // culata
  part(x, { p: [[0, 14], [16, 8], [230, 30], [236, 58], [30, 100], [0, 104]], c: F, wood: wd, hl: 0.18 });
  part(x, { r: [0, 10, 12, 96, 2], c: '#1b1b1b' });
  if (k74) for (let k = 0; k < 2; k++) part(x, { r: [70 + k * 70, 44 - k * 6, 40, 9, 4], c: '#331512', grain: 0 });
  // cajón (chapa estampada) y tapa
  part(x, { p: [[226, 22], [474, 22], [482, 30], [482, 58], [226, 58]], c: '#2c2c2b', metal: 0.14 });
  part(x, { p: [[230, 14], [460, 12], [474, 22], [226, 24]], c: '#333332', metal: 0.25 });
  part(x, { r: [262, 30, 120, 7, 2], c: '#1c1c1b' }); line(x, [[260, 34], [372, 40]], '#141414', 6); // selector largo
  dot(x, 246, 44, 3, '#121212'); dot(x, 452, 48, 3, '#121212');
  // empuñadura y guardamonte
  part(x, { p: [[300, 56], [338, 56], [330, 74], [318, 134], [288, 132], [292, 92]], c: k74 ? PLUM : '#4a2c1a', wood: wd });
  line(x, [[338, 60], [344, 78], [404, 78], [408, 58]], '#262626', 4); line(x, [[356, 58], [360, 70], [366, 72]], '#111', 3);
  // cargador curvo
  part(x, { p: [[408, 56], [462, 56], [474, 100], [500, 170], [512, 206], [470, 218], [452, 170], [428, 110]], c: k74 ? '#6a3426' : '#2b2b2a', metal: k74 ? 0 : 0.12 });
  for (let k = 0; k < 6; k++) { const t = k / 6; line(x, [[414 + t * 46, 66 + t * 136], [460 + t * 46, 66 + t * 130]], 'rgba(255,255,255,0.06)', 2.5); }
  // guardamanos inferior y superior, alza
  part(x, { p: [[482, 26], [650, 28], [646, 58], [610, 62], [520, 62], [482, 58]], c: F, wood: wd });
  part(x, { p: [[482, 8], [628, 10], [630, 24], [482, 24]], c: F2, wood: wd });
  part(x, { p: [[468, 6], [500, 6], [496, -4], [474, -4]], c: '#262626' });
  // cañón, bloque de gases, punto de mira, baqueta, freno de boca
  part(x, { r: [630, 6, 32, 20, 2], c: '#2a2a29', metal: 0.2 });
  part(x, { r: [650, 28, 210, 10, 3], c: PARK, metal: 0.22 }); line(x, [[660, 42], [836, 42]], '#1f1f1f', 3);
  part(x, { p: [[820, 24], [846, 24], [842, -2], [826, -2]], c: '#262626' });
  if (k74) { part(x, { r: [856, 22, 56, 20, 3], c: '#2a2a29', metal: 0.22 }); part(x, { r: [868, 26, 14, 12, 1], c: '#0a0a0a', grain: 0 }); part(x, { r: [890, 26, 8, 12, 1], c: '#0a0a0a', grain: 0 }); }
  else part(x, { p: [[856, 26], [890, 26], [882, 44], [856, 44]], c: '#2a2a29', metal: 0.2 });
}
function gunM249(x) {
  // culata fija de polímero
  part(x, { p: [[0, 14], [20, 8], [196, 26], [196, 70], [20, 104], [0, 108]], c: '#232426', hl: 0.12 });
  part(x, { r: [0, 10, 14, 100, 3], c: '#121314' }); part(x, { p: [[60, 40], [170, 34], [170, 56], [60, 74]], c: '#17181a', grain: 0, edge: 0 });
  // cajón, tapa de alimentación y asa
  part(x, { p: [[190, 10], [520, 10], [520, 74], [430, 74], [420, 66], [190, 66]], c: '#2c2e30', metal: 0.16 });
  part(x, { p: [[300, -6], [468, -6], [474, 10], [296, 10]], c: '#26282a', metal: 0.18 }); rail(x, 312, -16, 150, 10);
  part(x, { r: [392, 10, 34, 8, 1], c: '#111' }); line(x, [[200, 40], [520, 40]], 'rgba(0,0,0,0.35)', 2);
  // empuñadura y guardamonte
  part(x, { p: [[262, 64], [300, 64], [292, 82], [282, 150], [250, 148], [254, 90]], c: BLK });
  line(x, [[300, 68], [306, 86], [356, 86], [360, 66]], BLK2, 4);
  // caja de 200 (bolsa blanda) y cinta
  part(x, { p: [[360, 70], [470, 70], [478, 76], [478, 170], [470, 178], [366, 178], [358, 170], [358, 76]], c: OD, hl: 0.2, sh: 0.45 });
  part(x, { r: [374, 92, 88, 46, 6], c: '#444930' }); line(x, [[376, 104], [460, 104]], 'rgba(0,0,0,0.3)', 2);
  for (let k = 0; k < 6; k++) { part(x, { r: [430 + k * 12, 50, 8, 22, 2], c: BRASS, metal: 0.4, edge: 'rgba(60,40,10,0.6)' }); dot(x, 434 + k * 12, 50, 3.4, COPPER); }
  // guardamanos, tubo de gases, cañón con escudo térmico, asa de transporte, bípode plegado
  part(x, { p: [[520, 14], [640, 14], [640, 62], [520, 62]], c: '#25272a' });
  part(x, { r: [640, 46, 240, 12, 3], c: '#262626', metal: 0.15 });
  part(x, { r: [640, 22, 340, 14, 3], c: PARK, metal: 0.22 }); part(x, { r: [640, 14, 180, 8, 2], c: '#1c1c1c' });
  for (let X = 650; X < 815; X += 16) part(x, { r: [X, 15, 8, 5, 1], c: '#080808', grain: 0, edge: 0 });
  part(x, { p: [[600, 10], [616, -26], [700, -26], [716, 10]], c: 'transparent', edge: '#1a1a1a', lw: 6, grain: 0, hl: 0, sh: 0 });
  part(x, { r: [880, 34, 120, 8, 3], c: '#1d1d1d', metal: 0.15 }); part(x, { r: [880, 44, 120, 8, 3], c: '#1d1d1d', metal: 0.15 });
  part(x, { r: [976, 16, 42, 26, 3], c: '#202020', metal: 0.2 }); part(x, { p: [[990, 16], [1006, 16], [1002, -10], [994, -10]], c: '#202020' });
}
function gunPKM(x) {
  // culata esqueleto
  part(x, { p: [[0, 18], [22, 10], [250, 28], [250, 66], [22, 116], [0, 120]], c: '#4a2c1c', wood: 1 });
  part(x, { p: [[60, 44], [200, 34], [200, 54], [60, 84]], c: '#0b0b0b', grain: 0, edge: 'rgba(0,0,0,0.6)' });
  part(x, { r: [0, 14, 12, 108, 2], c: '#1a1a1a' });
  // cajón y tapa
  part(x, { p: [[244, 16], [600, 16], [600, 70], [244, 70]], c: '#2b2b2a', metal: 0.14 });
  part(x, { p: [[330, 0], [560, 0], [566, 16], [326, 16]], c: '#303030', metal: 0.22 });
  for (let X = 260; X < 590; X += 30) dot(x, X, 58, 2.6, '#121212');
  // empuñadura y guardamonte
  part(x, { p: [[290, 68], [328, 68], [320, 84], [310, 148], [280, 146], [284, 100]], c: '#4a2c1c', wood: 1 });
  line(x, [[328, 72], [334, 92], [380, 92], [384, 72]], '#232323', 4);
  // caja de cinta de 100 (chapa verde) colgada
  part(x, { p: [[400, 70], [530, 70], [530, 180], [400, 180]], c: '#4c5236', hl: 0.18, sh: 0.45 });
  part(x, { r: [410, 84, 110, 6, 2], c: '#3c4128' }); part(x, { r: [410, 160, 110, 6, 2], c: '#3c4128' }); part(x, { r: [450, 60, 30, 12, 3], c: '#2e3220' });
  // cañón estriado, asa, bípode, apagallamas
  part(x, { r: [600, 30, 470, 16, 4], c: PARK, metal: 0.22 }); for (let X = 620; X < 760; X += 12) line(x, [[X, 33], [X, 43]], 'rgba(0,0,0,0.4)', 3);
  part(x, { r: [600, 52, 300, 10, 3], c: '#262626' }); part(x, { r: [880, 10, 30, 36, 3], c: '#262626', metal: 0.15 });
  part(x, { p: [[640, 30], [660, -18], [740, -18], [756, 30]], c: 'transparent', edge: '#2a2a2a', lw: 6, grain: 0, hl: 0, sh: 0 });
  part(x, { r: [910, 46, 150, 7, 2], c: '#1e1e1e' }); part(x, { r: [910, 55, 150, 7, 2], c: '#1e1e1e' });
  part(x, { r: [1066, 26, 46, 24, 3], c: '#202020', metal: 0.2 }); for (let k = 0; k < 3; k++) part(x, { r: [1074 + k * 12, 30, 6, 16, 1], c: '#070707', grain: 0, edge: 0 });
  part(x, { p: [[1040, 30], [1052, 30], [1050, 6], [1042, 6]], c: '#202020' });
}
function gunMk14(x) {
  // culata telescópica con carrillera y empuñadura
  part(x, { p: [[0, 6], [20, 2], [180, 14], [180, 70], [20, 98], [0, 102]], c: '#2a2b2d', hl: 0.12 }); part(x, { r: [0, 4, 14, 100, 3], c: '#121314' });
  part(x, { r: [40, -6, 120, 16, 6], c: '#202123' }); part(x, { r: [170, 26, 120, 22, 4], c: '#1e1f21', metal: 0.18 });
  // chasis largo (con raíles) y cajón M14
  part(x, { p: [[284, 6], [760, 6], [760, 66], [470, 70], [440, 78], [284, 78]], c: '#2c2d2f', hl: 0.14 }); rail(x, 290, -4, 466, 10);
  for (let X = 500; X < 740; X += 40) part(x, { r: [X, 26, 26, 14, 7], c: '#0f1011', grain: 0, edge: 'rgba(255,255,255,0.08)' });
  part(x, { r: [380, 18, 120, 26, 3], c: '#3a3d3a', metal: 0.25 }); line(x, [[384, 32], [496, 32]], 'rgba(0,0,0,0.4)', 2);
  part(x, { p: [[326, 76], [362, 76], [354, 92], [346, 158], [316, 156], [318, 104]], c: BLK });
  line(x, [[362, 80], [368, 98], [414, 98], [418, 78]], BLK2, 4);
  // cargador recto de 20
  part(x, { p: [[430, 74], [486, 74], [490, 186], [434, 190]], c: '#26282a', metal: 0.12 }); for (let k = 0; k < 3; k++) line(x, [[440, 100 + k * 26], [482, 100 + k * 26]], 'rgba(255,255,255,0.06)', 3);
  // visor
  part(x, { r: [344, -28, 30, 26, 3], c: '#1a1b1c' }); part(x, { r: [520, -28, 30, 26, 3], c: '#1a1b1c' });
  part(x, { p: [[300, -58], [350, -50], [520, -50], [580, -60], [580, -18], [520, -30], [350, -30], [300, -20]], c: '#1b1c1e', metal: 0.3 });
  part(x, { e: [440, -58, 14, 8], c: '#202124' }); part(x, { r: [576, -60, 8, 42, 2], c: '#253a48', grain: 0 });
  // cañón y freno de boca
  part(x, { r: [760, 24, 230, 14, 3], c: PARK, metal: 0.25 }); part(x, { r: [986, 16, 52, 30, 4], c: '#202123', metal: 0.2 }); for (let k = 0; k < 3; k++) part(x, { r: [994 + k * 13, 20, 7, 22, 1], c: '#080808', grain: 0, edge: 0 });
}
function gunSVD(x) {
  // culata de esqueleto (madera) con carrillera
  part(x, { p: [[0, 10], [24, 2], [120, 16], [250, 28], [250, 70], [214, 74], [150, 120], [24, 128], [0, 130]], c: WOOD, wood: 1 });
  part(x, { p: [[110, 48], [208, 42], [180, 80], [130, 100], [104, 96]], c: '#0b0b0b', grain: 0 }); part(x, { r: [0, 6, 12, 126, 2], c: '#1a1a1a' });
  part(x, { r: [40, -6, 90, 18, 6], c: '#6a3c20', wood: 1 });
  // cajón, cargador, gatillo
  part(x, { p: [[246, 20], [520, 20], [528, 30], [528, 62], [246, 62]], c: '#2b2b2a', metal: 0.16 }); part(x, { p: [[250, 12], [500, 12], [516, 20], [246, 22]], c: '#323232', metal: 0.22 });
  line(x, [[240, 60], [246, 78], [296, 78], [300, 62]], '#232323', 4);
  part(x, { p: [[380, 60], [436, 60], [442, 126], [386, 130]], c: '#272726', metal: 0.1 }); for (let k = 0; k < 4; k++) line(x, [[388, 74 + k * 13], [436, 74 + k * 13]], 'rgba(255,255,255,0.07)', 2.5);
  // PSO-1
  part(x, { r: [300, -16, 160, 30, 3], c: '#1c1c1c' });
  part(x, { p: [[290, -52], [330, -46], [480, -46], [530, -54], [530, -14], [480, -24], [330, -24], [290, -18]], c: '#1a1a1b', metal: 0.28 });
  part(x, { r: [376, -66, 26, 20, 3], c: '#202021' }); part(x, { r: [528, -56, 34, 44, 5], c: '#1a1a1b' });
  // guardamanos, cañón largo, punto de mira y apagallamas
  part(x, { p: [[528, 18], [760, 22], [760, 58], [528, 62]], c: WOOD2, wood: 1 }); for (let X = 560; X < 740; X += 36) part(x, { r: [X, 30, 22, 9, 4], c: '#2a160a', grain: 0, edge: 0 });
  part(x, { r: [760, 32, 400, 12, 3], c: PARK, metal: 0.22 }); part(x, { r: [1100, 26, 22, 22, 2], c: '#262626' });
  part(x, { r: [1150, 26, 78, 22, 4], c: '#232323', metal: 0.2 }); for (let k = 0; k < 4; k++) part(x, { r: [1160 + k * 16, 30, 9, 14, 1], c: '#060606', grain: 0, edge: 0 });
}
function gunG19(x) {
  // armazón y empuñadura (polímero), corredera (acero) con estrías
  part(x, { p: [[24, 38], [182, 38], [182, 52], [96, 56], [86, 64], [72, 128], [26, 128], [18, 118], [24, 66]], c: '#232426', hl: 0.1 });
  for (let k = 0; k < 5; k++) line(x, [[30 + k * 2, 76 + k * 10], [74 - k * 1, 76 + k * 10]], 'rgba(255,255,255,0.05)', 3);
  part(x, { p: [[96, 52], [146, 52], [140, 70], [104, 72], [92, 62]], c: 'transparent', edge: '#1c1d1f', lw: 5, grain: 0, hl: 0, sh: 0 }); line(x, [[110, 54], [114, 66]], '#0d0d0d', 4);
  part(x, { p: [[4, 6], [186, 6], [190, 12], [190, 40], [4, 40], [0, 34], [0, 12]], c: '#2a2c2e', metal: 0.25 });
  for (let k = 0; k < 7; k++) line(x, [[12 + k * 5, 10], [12 + k * 5, 36]], 'rgba(0,0,0,0.5)', 2);
  part(x, { r: [60, 14, 44, 12, 1], c: '#0d0d0e', grain: 0 }); part(x, { r: [8, 0, 10, 8, 1], c: '#1a1a1a' }); part(x, { r: [174, 0, 8, 8, 1], c: '#1a1a1a' });
  part(x, { r: [186, 18, 6, 12, 1], c: '#0a0a0a', grain: 0 }); part(x, { r: [22, 124, 54, 10, 3], c: '#18191a' });
}
// ---------------------------------------------------------------- color de la punta y la vaina según la munición
const TIP = { m855: '#4f7d3a', m995: '#111111', m856: '#d0521f', m80: COPPER, m993: '#111111', m62: '#d0521f', ps: COPPER, bp: '#111111', t45: '#4f7d3a', n7n6: COPPER, n7n22: '#b02a2a', lps: '#b9b9b0', b32: '#111111', t46: '#4f7d3a', fmj9: COPPER, jhp9: '#9a5a30', buck: '#b02a2a', slug: '#3a6a9a' };
const CASE = { ps: '#7a7652', bp: '#7a7652', t45: '#7a7652', n7n6: '#7a7652', n7n22: '#7a7652', lps: '#7a7652', b32: '#7a7652', t46: '#7a7652' };
const caseOf = (a) => CASE[a] || BRASS, tipOf = (a) => TIP[a] || COPPER;
// cartucho visto de lado, de pie (para cajas y labios del cargador)
function round(x, cx, y, w, h, ammo) {
  part(x, { r: [cx - w / 2, y + h * 0.32, w, h * 0.68, w * 0.12], c: caseOf(ammo), metal: 0.4, edge: 'rgba(40,30,10,0.7)' });
  part(x, { p: [[cx - w * 0.42, y + h * 0.34], [cx - w * 0.36, y + h * 0.12], ['q', cx, y - h * 0.04, cx + w * 0.36, y + h * 0.12], [cx + w * 0.42, y + h * 0.34]], c: COPPER, metal: 0.45, edge: 'rgba(60,20,10,0.6)' });
  part(x, { p: [[cx - w * 0.2, y + h * 0.07], ['q', cx, y - h * 0.04, cx + w * 0.2, y + h * 0.07]], c: tipOf(ammo), edge: 0, grain: 0, bevel: 0 });
  if (ammo === 'n7n22' || ammo === 'b32' || ammo === 'bp') part(x, { r: [cx - w / 2, y + h * 0.33, w, h * 0.05, 0], c: '#b02a2a', edge: 0, grain: 0, bevel: 0 });
}

// ---------------------------------------------------------------- AK (AKM, AK-74, RPK): proporciones de un AKM real (880 mm)
function gunAKx(x, kind) {
  const k74 = kind === 'ak74', rpk = kind === 'rpk', F = k74 ? PLUM : WOOD, F2 = k74 ? '#4a241e' : WOOD2, wd = !k74, L = rpk ? 1.18 : 1;
  // culata (la del RPK con «pie de palo»)
  if (rpk) part(x, { p: [[0, 16], [14, 10], [240, 30], [246, 70], [150, 92], [120, 128], [70, 124], [26, 128], [0, 130]], c: F, wood: wd, hl: 0.18 });
  else part(x, { p: [[0, 14], [14, 8], [240, 30], [246, 68], [26, 116], [0, 120]], c: F, wood: wd, hl: 0.18 });
  part(x, { r: [0, 10, 12, rpk ? 120 : 110, 2], c: '#1b1b1b', metal: 0.15 });
  if (k74) for (let k = 0; k < 2; k++) part(x, { r: [64 + k * 72, 48 - k * 7, 44, 10, 5], c: '#331512', grain: 0, bevel: 0 });
  // cajón estampado, tapa con nervio y palanca de cierre
  part(x, { p: [[240, 26], [500, 26], [508, 34], [508, 72], [240, 72]], c: '#2c2c2b', metal: 0.14 });
  part(x, { p: [[244, 12], [470, 8], ['q', 498, 10, 504, 26], [240, 28]], c: '#353533', metal: 0.3 });
  line(x, [[262, 18], [462, 15]], 'rgba(0,0,0,0.35)', 3);
  part(x, { r: [450, 30, 34, 9, 3], c: '#1d1d1c' }); part(x, { e: [486, 34, 7, 6], c: '#232322', metal: 0.3 });
  part(x, { p: [[262, 40], [392, 46], [392, 52], [262, 48]], c: '#1a1a19' }); // selector
  dot(x, 256, 58, 3.4, '#111'); dot(x, 480, 62, 3.4, '#111'); dot(x, 330, 60, 2.6, '#111');
  // empuñadura y guardamonte
  part(x, { p: [[304, 70], [344, 70], [336, 88], [324, 150], [292, 148], [296, 104]], c: k74 ? PLUM : '#4a2c1a', wood: wd });
  line(x, [[344, 74], [350, 94], [412, 94], [416, 72]], '#2a2a2a', 4.5); line(x, [[366, 72], [370, 86], [376, 88]], '#111', 3.5);
  // cargador
  if (rpk) part(x, { p: [[414, 70], [470, 70], [486, 130], [522, 230], [544, 300], [494, 318], [468, 244], [438, 150]], c: '#2a2a29', metal: 0.14 });
  else part(x, { p: [[414, 70], [470, 70], [484, 118], [512, 196], [526, 240], [478, 254], [458, 196], [434, 124]], c: k74 ? '#7a3a28' : '#2b2b2a', metal: k74 ? 0 : 0.14, hl: k74 ? 0.25 : 0.16 });
  { const n = rpk ? 9 : 6, bx = rpk ? 108 : 64, by = rpk ? 236 : 172; for (let k = 0; k < n; k++) { const t = k / n; line(x, [[420 + t * bx * 0.62, 84 + t * by], [466 + t * bx * 0.66, 82 + t * by * 0.97]], 'rgba(255,255,255,0.07)', 3); } }
  // alza
  part(x, { p: [[500, 10], [548, 10], [548, 28], [500, 28]], c: '#2a2a29', metal: 0.2 }); part(x, { p: [[506, 10], [540, 6], [540, 0], [506, 4]], c: '#232322' });
  // guardamanos superior (sobre el tubo de gases) con su vento, inferior con estrías
  const hgE = 690 * (rpk ? 1.0 : 1);
  part(x, { p: [[548, 12], [640, 12], [646, 30], [548, 30]], c: F2, wood: wd }); part(x, { r: [640, 14, 52, 14, 3], c: '#2d2d2c', metal: 0.25 });
  for (let k = 0; k < 3; k++) dot(x, 652 + k * 13, 21, 3, '#0b0b0b');
  part(x, { p: [[508, 32], [hgE - 30, 34], [hgE - 34, 70], [hgE - 70, 74], [560, 74], [508, 70]], c: F, wood: wd });
  if (!k74) for (let k = 0; k < 2; k++) line(x, [[570, 52 + k * 10], [hgE - 50, 52 + k * 10]], 'rgba(0,0,0,0.3)', 3);
  // bloque de gases, cañón, baqueta, punto de mira, bocacha
  const bE = 860 * L;
  part(x, { r: [692, 12, 30, 34, 3], c: '#2a2a29', metal: 0.22 });
  part(x, { r: [hgE - 34, 38, bE - hgE + 34, 12, 3], c: PARK, metal: 0.25 });
  line(x, [[720, 56], [bE - 30, 56]], '#202020', 3.5);
  part(x, { p: [[bE - 66, 34], [bE - 30, 34], [bE - 30, 56], [bE - 66, 56]], c: '#262625', metal: 0.2 }); part(x, { p: [[bE - 60, 34], [bE - 36, 34], [bE - 40, 4], [bE - 56, 4]], c: '#262625' });
  part(x, { r: [bE - 56, 0, 4, 10, 1], c: '#1a1a1a', edge: 0 }); part(x, { r: [bE - 44, 0, 4, 10, 1], c: '#1a1a1a', edge: 0 });
  if (k74) { part(x, { r: [bE, 34, 64, 20, 3], c: '#2a2a29', metal: 0.25 }); part(x, { r: [bE + 12, 38, 16, 12, 1], c: '#0a0a0a', grain: 0, edge: 0 }); part(x, { r: [bE + 36, 38, 9, 12, 1], c: '#0a0a0a', grain: 0, edge: 0 }); }
  else if (!rpk) part(x, { p: [[bE, 38], [bE + 34, 38], [bE + 26, 54], [bE, 54]], c: '#2a2a29', metal: 0.2 });
  else part(x, { r: [bE, 38, 18, 14, 2], c: '#2a2a29', metal: 0.2 });
  // bípode plegado del RPK
  if (rpk) { part(x, { r: [bE - 120, 52, 96, 7, 3], c: '#1f1f1f', metal: 0.15 }); part(x, { r: [bE - 120, 61, 96, 7, 3], c: '#1f1f1f', metal: 0.15 }); part(x, { r: [bE - 130, 46, 16, 26, 3], c: '#262626' }); }
}
// ---------------------------------------------------------------- escopeta Benelli M1014
function gunM1014(x) {
  // culata con carrillera, tubo telescópico y empuñadura de pistola
  part(x, { p: [[0, 18], [16, 12], [176, 22], [176, 62], [40, 92], [16, 100], [0, 102]], c: '#232426', hl: 0.14 }); part(x, { r: [0, 14, 14, 90, 3], c: '#111' });
  part(x, { r: [60, 28, 100, 20, 6], c: '#18191a', grain: 0 }); part(x, { r: [170, 30, 70, 20, 4], c: '#1d1e20', metal: 0.25 });
  part(x, { p: [[230, 56], [270, 56], [262, 76], [252, 150], [220, 146], [222, 100]], c: BLK });
  // cajón redondeado (aleación negra) con ventana de expulsión y alza de anillo
  part(x, { p: [[236, 10], ['q', 240, 0, 260, 0], [450, 0], ['q', 468, 2, 470, 14], [470, 62], [236, 62]], c: '#272829', metal: 0.3 });
  part(x, { r: [320, 14, 70, 22, 3], c: '#0c0c0d', grain: 0 }); part(x, { r: [330, 18, 30, 12, 2], c: '#3a3b3c', metal: 0.5 }); // cerrojo y palanca
  part(x, { r: [388, 20, 16, 10, 2], c: '#4a4b4c', metal: 0.5 });
  part(x, { p: [[420, 0], [452, 0], [450, -20], [440, -26], [430, -26], [422, -20]], c: '#1c1d1e' }); part(x, { e: [436, -14, 7, 7], c: '#0a0a0a', grain: 0 });
  rail(x, 300, -8, 120, 8);
  line(x, [[270, 62], [276, 84], [330, 84], [336, 62]], BLK2, 4.5); line(x, [[296, 62], [298, 76], [304, 78]], '#111', 3.5);
  part(x, { r: [340, 60, 90, 6, 2], c: '#101010', grain: 0 }); // ventana de carga
  // guardamanos, tubo cargador, cañón, punto de mira y abrazadera
  part(x, { p: [[470, 18], [700, 20], [700, 76], [470, 76]], c: '#202123', hl: 0.12 }); for (let X = 490; X < 690; X += 18) line(x, [[X, 56], [X, 70]], 'rgba(0,0,0,0.35)', 4);
  part(x, { r: [700, 50, 230, 20, 6], c: '#262729', metal: 0.25 }); part(x, { r: [924, 48, 14, 24, 3], c: '#18191a' });
  part(x, { r: [700, 24, 316, 18, 4], c: PARK, metal: 0.28 }); part(x, { r: [860, 20, 26, 54, 3], c: '#1d1e1f', metal: 0.2 });
  part(x, { p: [[990, 24], [1006, 24], [1004, 4], [992, 4]], c: '#1d1e1f' }); dot(x, 998, 6, 2.6, '#c8a030');
}
// ---------------------------------------------------------------- RPG-7 con PG-7V cargado
function gunRPG(x) {
  // tubo con tobera trasera acampanada
  part(x, { p: [[0, 22], [120, 40], [940, 40], [940, 80], [120, 80], [0, 98]], c: '#333828', hl: 0.22 });
  part(x, { p: [[0, 30], [26, 34], [26, 86], [0, 90]], c: '#0b0b0b', grain: 0, edge: 0 }); line(x, [[120, 42], [120, 78]], 'rgba(0,0,0,0.4)', 3);
  // protectores térmicos de madera, empuñaduras con guardamonte, alza/visor PGO-7
  part(x, { r: [380, 30, 270, 60, 8], c: WOOD, wood: 1 }); for (let X = 400; X < 640; X += 40) line(x, [[X, 32], [X, 88]], 'rgba(0,0,0,0.25)', 2);
  part(x, { p: [[350, 80], [392, 80], [388, 160], [352, 160]], c: '#221a12', wood: 1 }); part(x, { p: [[470, 80], [512, 80], [504, 170], [466, 168]], c: '#221a12', wood: 1 });
  line(x, [[512, 84], [520, 110], [560, 110], [566, 82]], '#202020', 5);
  part(x, { r: [520, 0, 120, 30, 6], c: '#1c1c1c', metal: 0.25 }); part(x, { r: [506, 2, 22, 26, 5], c: '#0f0f0f' }); part(x, { r: [636, 6, 12, 18, 2], c: '#26404e', grain: 0 }); part(x, { r: [560, 28, 30, 14, 2], c: '#222' });
  part(x, { r: [860, 24, 12, 18, 2], c: '#1e1e1e' }); part(x, { r: [700, 24, 10, 18, 2], c: '#1e1e1e' });
  // cohete PG-7V: cuello, ojiva verde y espoleta
  part(x, { r: [940, 46, 48, 28, 3], c: '#5a5e48', metal: 0.2 });
  part(x, { p: [[986, 50], [1010, 18], [1130, 18], [1250, 46], [1268, 60], [1250, 74], [1130, 102], [1010, 102], [986, 70]], c: '#4f5a3a', hl: 0.3, sh: 0.45 });
  part(x, { r: [1040, 18, 18, 84, 0], c: '#3e4630', edge: 0 }); part(x, { r: [1260, 54, 24, 12, 4], c: '#8a8a80', metal: 0.4 });
  x.fillStyle = 'rgba(230,220,180,0.6)'; x.font = '14px monospace'; x.fillText('ПГ-7В', 1080, 66);
}
// AT4 (84 mm): tubo de fibra verde oliva, protectores en las bocas, abrazadera, miras plegadas y correa. La banda dice qué lleva
const TUBEBAND = { at4heat: ['#d9a93a', 'HEAT'], at4hedp: ['#c4502e', 'HEDP'], at4cs: ['#6fa3c8', 'CS AST'] }; let TUBE = 'at4heat';
function gunAT4(x) {
  const [bc, bt] = TUBEBAND[TUBE] || TUBEBAND.at4heat;
  x.strokeStyle = '#2b2d22'; x.lineWidth = 7; x.beginPath(); x.moveTo(170, 96); x.quadraticCurveTo(420, 172, 690, 96); x.stroke();
  part(x, { p: [[0, 16], [54, 24], [54, 96], [0, 104]], c: '#1a1b18', hl: 0.14 }); part(x, { r: [48, 26, 890, 68, 6], c: '#59603f', hl: 0.34, sh: 0.45 });
  for (let X = 90; X < 900; X += 14) line(x, [[X, 30], [X + 20, 90]], 'rgba(255,255,255,0.035)', 2); // trama de la fibra
  part(x, { r: [928, 14, 62, 92, 9], c: '#1b1c19', hl: 0.16 }); part(x, { r: [40, 20, 22, 80, 4], c: '#24251f' });
  part(x, { r: [214, 25, 34, 70, 0], c: bc, edge: 0 }); part(x, { r: [798, 25, 34, 70, 0], c: bc, edge: 0 }); x.fillStyle = 'rgba(236,232,210,0.82)'; x.font = 'bold 30px "Saira Condensed", sans-serif'; x.fillText(bt, 268, 71); x.font = '17px "Saira Condensed", sans-serif'; x.fillText('AT4  84 MM', 400, 68);
  part(x, { r: [556, 18, 128, 84, 7], c: '#3a3d2c', hl: 0.2 }); part(x, { r: [592, 4, 58, 18, 3], c: '#1d1e1b', metal: 0.2 }); part(x, { r: [742, 6, 36, 20, 3], c: '#1d1e1b', metal: 0.2 }); part(x, { r: [330, 8, 40, 18, 3], c: '#23241f', metal: 0.2 });
  part(x, { p: [[560, 100], [600, 100], [592, 140], [566, 140]], c: '#20211c', hl: 0.12 }); part(x, { r: [636, 100, 40, 14, 5], c: '#7e2f22' });
}
const GUN_BOX = { at4: [-6, -4, 1000, 156], m1014: [-2, -30, 1020, 156], rpk: [-2, -4, 1040, 322], rpg7: [-2, -4, 1288, 174], m4: [-2, -60, 862, 188], m4gl: [-2, -60, 862, 188], akm: [-2, -4, 900, 258], ak74: [-2, -4, 930, 258], m249: [-2, -30, 1022, 182], pkm: [-2, -22, 1116, 184], mk14: [-2, -68, 1042, 194], svd: [-2, -70, 1232, 134], g19: [-2, -2, 194, 136] };
const GUN_FN = { at4: gunAT4, m1014: gunM1014, rpk: (x) => gunAKx(x, 'rpk'), rpg7: gunRPG, m4: (x) => gunM4(x, false), m4gl: (x) => gunM4(x, true), akm: (x) => gunAKx(x, 'akm'), ak74: (x) => gunAKx(x, 'ak74'), m249: gunM249, pkm: gunPKM, mk14: gunMk14, svd: gunSVD, g19: gunG19 };
export function drawGunIcon(x, id, W, H, pad = 0.05) {
  const fn = GUN_FN[id] || GUN_FN.m4; x.save(); fit(x, GUN_BOX[id] || GUN_BOX.m4, W, H, pad); LIFT = 0.3; softShadow(x, (k) => fn(k)); LIFT = 0.1; x.restore();
}

// ---------------------------------------------------------------- cargadores y munición
function cartridgeTop(x, cx, y, w, c = BRASS, tip = COPPER) { part(x, { r: [cx - w / 2, y, w, w * 1.4, w * 0.3], c, metal: 0.45, edge: 'rgba(60,40,10,0.7)' }); part(x, { p: [[cx - w * 0.38, y + 1], [cx, y - w * 0.9], [cx + w * 0.38, y + 1]], c: tip, metal: 0.4, edge: 'rgba(60,20,10,0.6)' }); }
const MAGOLD = {
  mag_stanag: [[-4, -14, 76, 196], (x) => { cartridgeTop(x, 30, -2, 14); STANAG(x, 2, 6, 1); part(x, { r: [14, 120, 36, 6, 2], c: '#202224', grain: 0 }); }],
  mag_m14: [[-4, -14, 80, 190], (x) => { cartridgeTop(x, 36, -2, 16); part(x, { p: [[4, 6], [70, 6], [72, 176], [6, 180]], c: '#27292b', metal: 0.12 }); for (let k = 0; k < 4; k++) line(x, [[12, 40 + k * 32], [64, 40 + k * 32]], 'rgba(255,255,255,0.07)', 4); part(x, { r: [2, 170, 74, 14, 3], c: '#1b1c1e' }); }],
  mag_glock: [[-4, -12, 54, 136], (x) => { cartridgeTop(x, 25, -2, 11, BRASS, '#b0a080'); part(x, { p: [[6, 4], [44, 4], [46, 120], [4, 120]], c: '#1f2022', hl: 0.12 }); for (let k = 0; k < 4; k++) { part(x, { e: [18, 28 + k * 22, 3.5, 3.5], c: '#0a0a0a', grain: 0 }); } part(x, { r: [0, 116, 50, 14, 4], c: '#18191a' }); }],
  mag_akm: [[-6, -16, 120, 220], (x) => { cartridgeTop(x, 24, -4, 14, '#8a7a50', COPPER); part(x, { p: [[4, 6], [54, 6], [64, 60], [90, 150], [104, 196], [62, 210], [46, 160], [20, 70]], c: '#2c2c2b', metal: 0.16 }); for (let k = 0; k < 7; k++) { const t = k / 7; line(x, [[12 + t * 40, 20 + t * 170], [52 + t * 44, 18 + t * 166]], 'rgba(255,255,255,0.08)', 3); } }],
  mag_ak74: [[-6, -16, 120, 220], (x) => { cartridgeTop(x, 24, -4, 12, '#8a7a50', '#9a7a50'); part(x, { p: [[4, 6], [54, 6], [64, 60], [90, 150], [104, 196], [62, 210], [46, 160], [20, 70]], c: '#6a3426', hl: 0.22 }); part(x, { p: [[8, 10], [50, 10], [52, 30], [10, 30]], c: '#5a2a1e', grain: 0 }); }],
  mag_svd: [[-4, -14, 74, 120], (x) => { cartridgeTop(x, 34, -2, 14, '#8a7a50', COPPER); part(x, { p: [[4, 6], [66, 6], [68, 104], [6, 108]], c: '#262625', metal: 0.12 }); for (let k = 0; k < 4; k++) line(x, [[12, 24 + k * 20], [60, 24 + k * 20]], 'rgba(255,255,255,0.08)', 3); }],
  box_m249: [[-6, -34, 166, 130], (x) => {
    for (let k = 0; k < 7; k++) { part(x, { r: [24 + k * 16, -20, 10, 30, 3], c: BRASS, metal: 0.4, edge: 'rgba(60,40,10,0.6)' }); dot(x, 29 + k * 16, -22, 4.5, COPPER); part(x, { r: [22 + k * 16, 2, 14, 6, 1], c: '#2a2a2a', grain: 0 }); }
    part(x, { p: [[4, 8], [150, 8], [158, 18], [158, 116], [148, 124], [10, 124], [0, 114], [0, 18]], c: OD, hl: 0.22, sh: 0.5 });
    part(x, { r: [18, 30, 122, 64, 8], c: '#454a30' }); line(x, [[20, 46], [138, 46]], 'rgba(0,0,0,0.25)', 3); line(x, [[20, 78], [138, 78]], 'rgba(0,0,0,0.25)', 3);
    part(x, { r: [64, 104, 30, 14, 3], c: '#2e3220' }); }],
  box_pkm: [[-6, -24, 156, 134], (x) => { part(x, { p: [[0, 6], [150, 6], [150, 130], [0, 130]], c: '#4c5236', hl: 0.2, sh: 0.5, metal: 0.08 }); part(x, { r: [8, 20, 134, 8, 2], c: '#3c4128' }); part(x, { r: [8, 108, 134, 8, 2], c: '#3c4128' });
    part(x, { p: [[50, 6], [56, -18], [94, -18], [100, 6]], c: 'transparent', edge: '#2e3220', lw: 6, grain: 0, hl: 0, sh: 0 }); x.fillStyle = 'rgba(230,220,180,0.55)'; x.font = '16px monospace'; x.fillText('7,62', 52, 72); }],
  gl40: [[-4, -6, 64, 140], (x) => { // M433: ojiva verde oliva con banda amarilla, vaina de aluminio
    part(x, { p: [[6, 58], [6, 30], ['q', 6, 0, 30, 0], ['q', 54, 0, 54, 30], [54, 58]], c: OD, hl: 0.25 }); part(x, { r: [6, 40, 48, 8, 0], c: '#c9b13a', grain: 0, edge: 0 });
    part(x, { r: [10, 2, 40, 8, 4], c: '#3e4230' }); part(x, { r: [4, 58, 52, 66, 3], c: '#9a9c98', metal: 0.4 }); part(x, { r: [0, 118, 60, 12, 2], c: '#8a8c88', metal: 0.3 }); x.fillStyle = 'rgba(0,0,0,0.45)'; x.font = '10px monospace'; x.fillText('40MM', 10, 92); }],
};
// cargador USGI de aluminio: tramo recto arriba, curva abajo, nervios laterales y base saliente
function usgi(x, am) {
  round(x, 30, -14, 13, 30, am);
  part(x, { p: [[4, 10], [58, 10], [60, 96], [68, 176], [12, 184], [6, 98]], c: '#4a4d4e', metal: 0.18, hl: 0.2 });
  part(x, { p: [[12, 22], [22, 22], [24, 168], [16, 170]], c: '#3c3f40', edge: 0, grain: 0 }); part(x, { p: [[40, 22], [50, 22], [56, 162], [46, 164]], c: '#3c3f40', edge: 0, grain: 0 });
  part(x, { p: [[8, 176], [70, 168], [74, 182], [10, 192]], c: '#2c2e2f', metal: 0.15 });
  part(x, { r: [2, 6, 58, 10, 2], c: '#3e4142', metal: 0.3 });
}
const MAG = {
  mag_stanag: [[-6, -20, 80, 198], (x, d, it) => usgi(x, it.ammo)],
  mag_m14: [[-6, -20, 84, 196], (x, d, it) => { round(x, 38, -14, 15, 32, it.ammo); part(x, { p: [[6, 10], [72, 10], [74, 172], [8, 176]], c: '#2a2c2e', metal: 0.16 }); for (let k = 0; k < 3; k++) part(x, { r: [14, 36 + k * 44, 52, 14, 4], c: '#232527', edge: 0, grain: 0 }); part(x, { r: [12, 18, 12, 6, 1], c: '#151617', grain: 0 }); part(x, { r: [2, 166, 80, 16, 3], c: '#1d1e20', metal: 0.2 }); }],
  mag_glock: [[-6, -16, 56, 138], (x, d, it) => { round(x, 26, -12, 11, 22, it.ammo); part(x, { p: [[6, 6], [44, 6], [46, 118], [4, 118]], c: '#1f2022', hl: 0.14 }); for (let k = 0; k < 5; k++) { part(x, { e: [14, 26 + k * 18, 3, 3], c: '#0a0a0a', grain: 0, bevel: 0 }); x.fillStyle = 'rgba(255,255,255,0.35)'; x.font = '7px monospace'; x.fillText(String(15 - k * 3), 20, 29 + k * 18); } part(x, { r: [0, 112, 50, 16, 4], c: '#17181a' }); }],
  mag_akm: [[-8, -22, 118, 226], (x, d, it) => { round(x, 22, -16, 14, 30, it.ammo); part(x, { p: [[4, 8], [52, 8], [62, 58], [88, 140], [104, 196], [60, 212], [44, 156], [20, 70]], c: '#2b2b2a', metal: 0.18 });
    for (let k = 0; k < 7; k++) { const t = k / 7; line(x, [[14 + t * 34, 22 + t * 172], [48 + t * 40, 20 + t * 168]], 'rgba(255,255,255,0.08)', 3); }
    part(x, { p: [[8, 10], [48, 10], [50, 22], [10, 22]], c: '#333332', metal: 0.3 }); part(x, { r: [44, 2, 12, 10, 2], c: '#222' }); }],
  mag_ak74: [[-8, -22, 112, 226], (x, d, it) => { round(x, 22, -16, 12, 28, it.ammo); part(x, { p: [[4, 8], [50, 8], [58, 60], [82, 144], [96, 196], [56, 210], [42, 156], [18, 70]], c: '#7a3a28', hl: 0.26 });
    part(x, { p: [[44, 12], [52, 12], [76, 146], [90, 196], [82, 198], [68, 148]], c: '#6a3020', edge: 0, grain: 0 }); part(x, { p: [[6, 8], [48, 8], [50, 26], [8, 26]], c: '#3a3a38', metal: 0.3 }); }],
  mag_rpk45: [[-8, -22, 150, 322], (x, d, it) => { round(x, 22, -16, 14, 30, it.ammo); part(x, { p: [[4, 8], [52, 8], [64, 64], [100, 170], [132, 268], [146, 300], [100, 316], [84, 270], [54, 176], [20, 74]], c: '#2b2b2a', metal: 0.18 });
    for (let k = 0; k < 10; k++) { const t = k / 10; line(x, [[14 + t * 72, 22 + t * 268], [50 + t * 82, 20 + t * 262]], 'rgba(255,255,255,0.08)', 3); } part(x, { p: [[8, 10], [48, 10], [50, 22], [10, 22]], c: '#333332', metal: 0.3 }); }],
  mag_svd: [[-6, -20, 80, 124], (x, d, it) => { round(x, 36, -14, 15, 30, it.ammo); part(x, { p: [[4, 8], [70, 8], [72, 104], [6, 108]], c: '#262625', metal: 0.16 }); for (let k = 0; k < 4; k++) part(x, { r: [12, 22 + k * 20, 52, 9, 3], c: '#1f1f1e', edge: 0, grain: 0 }); }],
  box_m249: MAGOLD.box_m249, box_pkm: MAGOLD.box_pkm, gl40: MAGOLD.gl40,
  pg7v: [[-10, -10, 130, 740], (x) => { // cohete PG-7V de pie: ojiva arriba, motor y aletas plegadas abajo
    part(x, { p: [[60, 0], [72, 6], [110, 110], [112, 250], [72, 290], [48, 290], [8, 250], [10, 110], [48, 6]], c: '#4f5a3a', hl: 0.3, sh: 0.45 }); part(x, { r: [8, 170, 104, 18, 0], c: '#3e4630', edge: 0 });
    part(x, { r: [38, 288, 44, 300, 4], c: '#5a5e48', metal: 0.2 }); for (let k = 0; k < 5; k++) line(x, [[40, 320 + k * 50], [80, 320 + k * 50]], 'rgba(0,0,0,0.25)', 2);
    part(x, { p: [[26, 590], [94, 590], [104, 720], [16, 720]], c: '#3a3e2c', metal: 0.1 }); for (let k = 0; k < 4; k++) line(x, [[30 + k * 20, 600], [28 + k * 22, 716]], 'rgba(0,0,0,0.35)', 3);
    part(x, { r: [52, -6, 16, 14, 3], c: '#8a8a80', metal: 0.4 }); }],
};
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
export function drawItem(x, it, W, H) {
  const d = it.def; x.clearRect(0, 0, W, H); x.save();
  if (it.rot) { x.translate(W, 0); x.rotate(Math.PI / 2); [W, H] = [H, W]; }
  if (d.gun === 'at4' || d.id === 'at4t') { TUBE = (it.gun && it.gun.ammo) || it.ammo || 'at4heat'; if (it.gun && !it.gun.chamber) x.globalAlpha = 0.45; drawGunIcon(x, 'at4', W, H); TUBE = 'at4heat'; x.restore(); return; }
  if (d.kind === 'weapon') { drawGunIcon(x, d.gun, W, H); x.restore(); return; }
  if (d.kind === 'ammo') { fit(x, [-4, -14, 124, 114], W, H, 0.07); LIFT = 0.12; softShadow(x, (k) => ammoBox(k, d)); x.restore(); return; }
  const spec = MAG[d.id] || ITEMF[d.id] || (d.kind === 'pack' ? ITEMF.pack : null) || ITEMF[d.med];
  if (spec) { const [box, fn] = spec; fit(x, box, W, H, 0.07); LIFT = d.kind === 'mag' ? 0.3 : 0.1; softShadow(x, (k) => fn(k, d, it)); LIFT = 0.1; }
  x.restore();
}
