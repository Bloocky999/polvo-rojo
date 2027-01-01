// Arte procedural de objetos (vista cenital, 100 px/m). Cada tipo se dibuja en metros,
// centrado, con el eje local +x hacia delante. La luz y las sombras las pone el shader.
import { blackHawk, tailWreck, blade } from './heliArt.js';
import { RNG } from '../core/util.js';
import { makeDeco } from './deco.js';
import { makeIn, unitCar, bear } from './paintIn.js';
export const TPPM = 100;

// ---------- utilidades de color y trazado ----------
const hx = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const tone = (c, f, a = 1) => { const [r, g, b] = hx(c); const k = (v) => Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f))); return `rgba(${k(r)},${k(g)},${k(b)},${a})`; };
const mixc = (c1, c2, t) => { const a = hx(c1), b = hx(c2); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function rr(x, cx, cy, w, h, r) { r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(cx - w / 2 + r, cy - h / 2); x.arcTo(cx + w / 2, cy - h / 2, cx + w / 2, cy + h / 2, r); x.arcTo(cx + w / 2, cy + h / 2, cx - w / 2, cy + h / 2, r); x.arcTo(cx - w / 2, cy + h / 2, cx - w / 2, cy - h / 2, r); x.arcTo(cx - w / 2, cy - h / 2, cx + w / 2, cy - h / 2, r); x.closePath(); }
function lg(x, x0, y0, x1, y1, stops) { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(s[0], s[1])); return g; }
function rg(x, cx, cy, r0, r1, stops) { const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1); stops.forEach((s) => g.addColorStop(s[0], s[1])); return g; }
// caja con volumen: degradado central claro, borde oscuro (oclusión) y bisel brillante
function box(x, cx, cy, w, h, r, col, o = {}) {
  rr(x, cx, cy, w, h, r); x.fillStyle = col; x.fill();
  x.save(); rr(x, cx, cy, w, h, r); x.clip();
  x.fillStyle = lg(x, cx, cy - h / 2, cx, cy + h / 2, [[0, 'rgba(255,255,255,0.10)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.16)']]); x.fillRect(cx - w / 2, cy - h / 2, w, h);
  const e = o.edge ?? Math.min(w, h) * 0.12; x.lineWidth = e; x.strokeStyle = `rgba(0,0,0,${o.ao ?? 0.22})`; rr(x, cx, cy, w, h, r); x.stroke();
  x.restore();
  if (o.line !== 0) { x.lineWidth = o.line ?? 0.012; x.strokeStyle = `rgba(0,0,0,${o.la ?? 0.45})`; rr(x, cx, cy, w, h, r); x.stroke(); }
}
// grano / suciedad
function grit(x, w, h, rng, n, a, col = '0,0,0', s = 0.012) { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${col},${a * rng.next()})`; const r = s * (0.4 + rng.next()); x.fillRect(rng.range(-w / 2, w / 2), rng.range(-h / 2, h / 2), r, r); } }
function blotch(x, w, h, rng, n, col, a, rmax) { for (let i = 0; i < n; i++) { const cx = rng.range(-w / 2, w / 2), cy = rng.range(-h / 2, h / 2), r = rng.range(rmax * 0.3, rmax); x.fillStyle = rg(x, cx, cy, 0, r, [[0, `rgba(${col},${a})`], [1, `rgba(${col},0)`]]); x.fillRect(cx - r, cy - r, r * 2, r * 2); } }
function clipBox(x, cx, cy, w, h, r, fn) { x.save(); rr(x, cx, cy, w, h, r); x.clip(); fn(); x.restore(); }
function mk(wm, dm, pad = 0.12) { const w = Math.ceil((wm + pad * 2) * TPPM), h = Math.ceil((dm + pad * 2) * TPPM); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.translate(w / 2, h / 2); x.scale(TPPM, TPPM); x.lineJoin = 'round'; x.lineCap = 'round'; return { c, x }; }

const CAR_COLS = ['#d9d6cf', '#8c2a22', '#2c3e57', '#b8b2a2', '#1d1f22', '#6f7a80', '#4a5a3e', '#9a8c68'];
const FAB = ['#8a2b2b', '#2e4a6b', '#b48a3a', '#3f5e3a', '#6b3a5e', '#a85a2a'];

// ---------- vehículos ----------
function tires(x, w, d, f = 0.31, tw = 0.66, th = 0.24, rim = false) {
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const cx = sx * w * f, cy = sy * (d / 2 - th * 0.35); box(x, cx, cy, tw, th, 0.06, rim ? '#3a3633' : '#151515', { edge: 0.03 }); if (!rim) { x.strokeStyle = 'rgba(255,255,255,0.06)'; x.lineWidth = 0.02; for (let k = -3; k <= 3; k++) { x.beginPath(); x.moveTo(cx + k * 0.08, cy - th / 2); x.lineTo(cx + k * 0.08, cy + th / 2); x.stroke(); } } }
}
function glassPane(x, pts, broken, rng) {
  x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath();
  if (broken) { x.fillStyle = '#0c0c0d'; x.fill(); return; }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  x.fillStyle = lg(x, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), [[0, '#1a2a30'], [0.45, '#3f5862'], [0.55, '#6f8a94'], [1, '#14222a']]); x.fill();
  x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 0.02; x.stroke();
}
function car(x, o, rng) {
  const { w, d } = o, col = o.col, wreck = o.wreck;
  tires(x, w, d, 0.3, 0.68, 0.25, wreck);
  const body = wreck ? '#2b2826' : col;
  box(x, 0, 0, w, d - 0.08, 0.42, body, { edge: 0.12, ao: 0.32 });
  clipBox(x, 0, 0, w, d - 0.08, 0.42, () => {
    x.fillStyle = lg(x, 0, -d / 2, 0, d / 2, [[0, 'rgba(0,0,0,0.25)'], [0.18, 'rgba(255,255,255,0.08)'], [0.5, 'rgba(255,255,255,0.16)'], [0.82, 'rgba(255,255,255,0.05)'], [1, 'rgba(0,0,0,0.3)']]); x.fillRect(-w / 2, -d / 2, w, d);
    if (wreck) { blotch(x, w, d, rng, 26, '120,60,30', 0.55, 0.5); blotch(x, w, d, rng, 20, '10,10,10', 0.7, 0.6); grit(x, w, d, rng, 900, 0.5, '0,0,0', 0.03); }
    else { blotch(x, w, d, rng, 10, '170,140,100', 0.22, 0.6); grit(x, w, d, rng, 500, 0.25, '120,100,70', 0.02); }
  });
  const hs = o.cab ?? 0.13; // inicio del parabrisas (fracción desde el centro hacia delante)
  // capó y paragolpes
  x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 0.015;
  x.beginPath(); x.moveTo(w * 0.47, -d * 0.36); x.lineTo(w * 0.47, d * 0.36); x.stroke();
  x.beginPath(); x.moveTo(w * (hs + 0.03), -d * 0.38); x.quadraticCurveTo(w * 0.36, 0, w * (hs + 0.03), d * 0.38); x.stroke();
  if (o.hood) { box(x, w * 0.33, 0, w * 0.26, d * 0.78, 0.08, tone(col, 0.8), {}); }
  if (!wreck) { x.fillStyle = '#e8e4d8'; for (const sy of [-1, 1]) { rr(x, w * 0.485, sy * d * 0.33, 0.06, 0.26, 0.03); x.fill(); } x.fillStyle = '#7a1612'; for (const sy of [-1, 1]) { rr(x, -w * 0.49, sy * d * 0.34, 0.05, 0.24, 0.02); x.fill(); } }
  // cabina
  const rb = o.roofBack ?? -0.24, rf = hs - 0.08, rw = d * 0.8;
  if (o.bed) { // caja de carga
    const bx0 = -w / 2 + 0.12, bx1 = rb * w - 0.05; box(x, (bx0 + bx1) / 2, 0, bx1 - bx0, d - 0.22, 0.05, tone(body, 0.7), { edge: 0.06 });
    clipBox(x, (bx0 + bx1) / 2, 0, bx1 - bx0 - 0.1, d - 0.32, 0.03, () => { x.fillStyle = wreck ? '#1a1817' : tone(body, 0.5); x.fillRect(bx0, -d / 2, bx1 - bx0, d); x.strokeStyle = 'rgba(0,0,0,0.3)'; for (let k = 0; k < 6; k++) { const yy = -d * 0.35 + k * d * 0.14; x.beginPath(); x.moveTo(bx0, yy); x.lineTo(bx1, yy); x.stroke(); } });
    if (o.mg) { x.fillStyle = '#26282a'; rr(x, (bx0 + bx1) / 2, 0, 0.32, 0.32, 0.05); x.fill(); x.fillStyle = '#17191b'; rr(x, (bx0 + bx1) / 2 + 0.55, -0.05, 1.1, 0.08, 0.02); x.fill(); rr(x, (bx0 + bx1) / 2 + 0.1, 0.12, 0.28, 0.16, 0.02); x.fill(); }
    if (o.cargo) { box(x, (bx0 + bx1) / 2 - 0.2, -0.2, 0.6, 0.5, 0.03, '#7a6448', {}); box(x, (bx0 + bx1) / 2 + 0.35, 0.25, 0.5, 0.45, 0.03, '#2e3a5a', {}); }
  }
  glassPane(x, [[w * hs, -rw * 0.5], [w * (hs - 0.1), -rw * 0.47], [w * (hs - 0.1), rw * 0.47], [w * hs, rw * 0.5]].map((p) => [p[0], p[1]]), wreck, rng);
  const rx0 = w * rb, rx1 = w * (hs - 0.1);
  box(x, (rx0 + rx1) / 2, 0, rx1 - rx0, rw * 0.92, 0.12, wreck ? '#232120' : tone(col, 1.06), { edge: 0.05, ao: 0.18 });
  if (!wreck) { x.fillStyle = 'rgba(15,22,26,0.85)'; for (const sy of [-1, 1]) { rr(x, (rx0 + rx1) / 2, sy * rw * 0.47, rx1 - rx0 - 0.1, 0.06, 0.02); x.fill(); } }
  if (!o.bed) glassPane(x, [[rx0, -rw * 0.44], [rx0 - w * 0.07, -rw * 0.4], [rx0 - w * 0.07, rw * 0.4], [rx0, rw * 0.44]], wreck, rng);
  if (o.rack) { x.strokeStyle = '#1a1a1a'; x.lineWidth = 0.03; for (const sy of [-1, 1]) { x.beginPath(); x.moveTo(rx0 + 0.1, sy * rw * 0.36); x.lineTo(rx1 - 0.1, sy * rw * 0.36); x.stroke(); } }
  x.fillStyle = wreck ? '#1d1b1a' : tone(col, 0.7); for (const sy of [-1, 1]) { rr(x, w * (hs - 0.04), sy * (d / 2 + 0.04), 0.1, 0.1, 0.03); x.fill(); }
  if (o.crashed) { x.fillStyle = 'rgba(30,25,20,0.5)'; x.beginPath(); x.ellipse(w * 0.45, -d * 0.2, 0.45, 0.35, 0.4, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 0.02; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(w * 0.4, -d * 0.2); x.lineTo(w * 0.4 + rng.range(-0.5, 0.2), -d * 0.2 + rng.range(-0.5, 0.5)); x.stroke(); } }
}
function bus(x, o, rng) {
  const { w, d } = o; tires(x, w, d, 0.36, 1.0, 0.3, true);
  box(x, 0, 0, w, d - 0.05, 0.25, '#3b3733', { edge: 0.15, ao: 0.35 });
  clipBox(x, 0, 0, w, d, 0.25, () => { blotch(x, w, d, rng, 50, '140,70,35', 0.5, 0.9); blotch(x, w, d, rng, 40, '8,8,8', 0.7, 1.0); grit(x, w, d, rng, 2500, 0.5, '0,0,0', 0.04);
    x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 0.03; for (let k = -5; k <= 5; k++) { x.beginPath(); x.moveTo(k * 0.95, -d / 2); x.lineTo(k * 0.95, d / 2); x.stroke(); }
    for (let k = -4; k <= 4; k += 2) { x.fillStyle = 'rgba(10,10,10,0.85)'; rr(x, k * 1.1, 0, 0.7, 0.7, 0.05); x.fill(); } });
  x.fillStyle = '#0b0b0b'; rr(x, w / 2 - 0.15, 0, 0.18, d * 0.8, 0.04); x.fill();
}
function bike(x, o, rng) { const col = rng.pick(['#8a1a1a', '#1f1f1f', '#2a4a7a']); x.fillStyle = '#111'; rr(x, 0.72, 0, 0.5, 0.12, 0.05); x.fill(); rr(x, -0.72, 0, 0.5, 0.14, 0.05); x.fill(); box(x, 0.05, 0, 1.05, 0.32, 0.12, col, {}); box(x, -0.32, 0, 0.6, 0.26, 0.1, '#1a1a1a', {}); x.strokeStyle = '#2a2a2a'; x.lineWidth = 0.04; x.beginPath(); x.moveTo(0.55, -0.36); x.lineTo(0.55, 0.36); x.stroke(); }

// ---------- contenedores, barreras, defensas ----------
const CONT = ['#7e3426', '#2c5878', '#3e6648', '#a89270'];
function container(x, o, rng) {
  const { w, d } = o, col = CONT[(o.col ?? rng.int(0, 3)) % 4];
  box(x, 0, 0, w, d, 0.03, col, { edge: 0.07, ao: 0.3 });
  clipBox(x, 0, 0, w, d, 0.03, () => {
    for (let px = -w / 2 + 0.15; px < w / 2 - 0.1; px += 0.28) { x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(px, -d / 2, 0.1, d); x.fillStyle = 'rgba(0,0,0,0.14)'; x.fillRect(px + 0.14, -d / 2, 0.08, d); }
    blotch(x, w, d, rng, 18, '110,55,25', 0.45, 0.5); for (let k = 0; k < 14; k++) { const xx = rng.range(-w / 2, w / 2); x.fillStyle = lg(x, xx, -d / 2, xx, d / 2, [[0, 'rgba(90,40,15,0.5)'], [0.4, 'rgba(90,40,15,0)']]); x.fillRect(xx, -d / 2, rng.range(0.03, 0.12), d); }
    blotch(x, w, d, rng, 6, '200,180,140', 0.25, 1.2); grit(x, w, d, rng, 900, 0.3, '0,0,0', 0.025);
  });
  x.fillStyle = tone(col, 0.6); x.fillRect(-w / 2, -d / 2, w, 0.07); x.fillRect(-w / 2, d / 2 - 0.07, w, 0.07);
  x.fillStyle = '#2a2826'; for (const sx of [-1, 1]) for (const sy of [-1, 1]) x.fillRect(sx * (w / 2 - 0.09) - 0.09, sy * (d / 2 - 0.09) - 0.09, 0.18, 0.18);
  if (o.stacked) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(-w / 2, -0.02, w, 0.04); }
}
function concrete(x, w, d, rng, col = '#b2aea4') {
  box(x, 0, 0, w, d, 0.04, col, { edge: d * 0.25, ao: 0.28 });
  clipBox(x, 0, 0, w, d, 0.04, () => { blotch(x, w, d, rng, 10, '90,85,75', 0.25, 0.4); grit(x, w, d, rng, Math.round(w * d * 900), 0.35, '0,0,0', 0.015); grit(x, w, d, rng, Math.round(w * d * 300), 0.3, '255,255,255', 0.012); });
}
function jersey(x, o, rng) { const { w, d } = o; concrete(x, w, d, rng); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(-w / 2 + 0.05, -0.08, w - 0.1, 0.16); x.fillStyle = 'rgba(0,0,0,0.35)'; for (const sx of [-0.8, 0.8]) { x.beginPath(); x.arc(sx, 0, 0.05, 0, 6.3); x.fill(); } }
function twall(x, o, rng) { const { w, d } = o; concrete(x, w, d, rng, '#a9a59a'); x.strokeStyle = '#3a3a3a'; x.lineWidth = 0.03; x.beginPath(); x.arc(0, 0, 0.08, 0, 6.3); x.stroke(); x.fillStyle = 'rgba(60,60,60,0.6)'; x.font = '0.16px monospace'; x.fillText('T' + (o.v % 90 + 10), -0.6, 0.06); }
function sandbags(x, o, rng) {
  const { w, d } = o; const rows = 2, bw = 0.52, bh = d / rows;
  for (let r = 0; r < rows; r++) for (let k = -1; k * bw < w / 2 + bw; k++) { const cx = -w / 2 + k * bw + (r % 2) * bw * 0.5 + bw / 2, cy = -d / 2 + bh * (r + 0.5); if (cx < -w / 2 - 0.1 || cx > w / 2 + 0.1) continue;
    const col = mixc('#a8946e', '#7d7a58', rng.next() * 0.6); x.save(); x.translate(cx, cy); x.rotate(rng.range(-0.06, 0.06)); box(x, 0, 0, bw * 0.98, bh * 0.95, 0.09, col, { edge: 0.05, ao: 0.3 }); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 0.01; x.beginPath(); x.moveTo(bw * 0.38, -bh * 0.4); x.lineTo(bw * 0.38, bh * 0.4); x.stroke(); grit(x, bw, bh, rng, 60, 0.25, '0,0,0', 0.015); x.restore(); }
}
// parapeto de tierra: el talud se deshace hacia los lados y arriba queda la tierra removida, más clara
function berm(x, o, rng) {
  const { w, d } = o, W = w / 2, D = d / 2, edge = (kx, ky, j) => { x.beginPath(); const n = 34; for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), -0.2), r = 1 + (rng.next() - 0.5) * j; x.lineTo(c * q * kx * r, s * q * ky * r); } x.closePath(); };
  x.save(); x.filter = 'blur(6px)'; edge(W + 0.2, D + 0.24, 0.09); x.fillStyle = 'rgba(112,88,54,.72)'; x.fill(); x.filter = 'none'; edge(W + 0.08, D + 0.08, 0.1); x.fillStyle = '#94784c'; x.fill(); x.clip(); x.fillStyle = lg(x, 0, -D - 0.1, 0, D + 0.1, [[0, 'rgba(255,236,190,.26)'], [0.36, 'rgba(255,236,190,.12)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(40,26,10,.42)']]); x.fillRect(-W - 0.3, -D - 0.3, w + 0.6, d + 0.6); x.restore();
  edge(W * 0.99, D * 0.6, 0.16); x.fillStyle = '#b1945f'; x.fill(); x.save(); x.clip(); blotch(x, w, d, rng, 12, '214,186,130', 0.35, 0.36); blotch(x, w, d, rng, 9, '92,70,40', 0.3, 0.3); x.restore();
  for (let k = 0; k < 46; k++) { const cx = rng.range(-W, W), cy = rng.range(-D, D) * 1.12, r = rng.range(0.015, 0.075), L = rng.next(); x.fillStyle = 'rgba(38,26,12,.45)'; x.beginPath(); x.ellipse(cx + r * 0.4, cy + r * 0.5, r, r * 0.8, L * 3, 0, 6.3); x.fill(); x.fillStyle = mixc('#8a6f45', '#c6a871', L); x.beginPath(); x.ellipse(cx, cy, r, r * 0.8, L * 3, 0, 6.3); x.fill(); } grit(x, w + 0.2, d + 0.2, rng, 420, 0.4, '60,42,20', 0.018); grit(x, w + 0.1, d, rng, 220, 0.35, '232,208,158', 0.014);
}
// fondo de una zanja: tierra oscura pisada, tablas y las sombras de las paredes
function trenchFloor(x, o, rng) {
  const { w, d } = o; x.save(); x.filter = 'blur(3px)'; x.fillStyle = 'rgba(64,46,26,.92)'; x.fillRect(-w / 2 - 0.05, -d / 2, w + 0.1, d); x.restore(); blotch(x, w, d, rng, 9, '30,20,10', 0.35, 0.4); blotch(x, w, d, rng, 6, '124,98,60', 0.25, 0.3);
  for (let k = 0; k * 0.27 < w - 0.1; k++) { if (rng.chance(0.1)) continue; const X = -w / 2 + 0.14 + k * 0.27, c = mixc('#7d6645', '#a08660', rng.next()); x.save(); x.translate(X, rng.range(-0.03, 0.03)); x.rotate(rng.range(-0.05, 0.05)); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(-0.09, -d * 0.31, 0.2, d * 0.64); x.fillStyle = c; x.fillRect(-0.095, -d * 0.32, 0.185, d * 0.63); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(-0.03, -d * 0.32, 0.012, d * 0.63); x.restore(); }
  x.fillStyle = lg(x, 0, -d / 2, 0, d / 2, [[0, 'rgba(14,9,4,.62)'], [0.2, 'rgba(14,9,4,.18)'], [0.5, 'rgba(14,9,4,0)'], [0.82, 'rgba(14,9,4,.12)'], [1, 'rgba(14,9,4,.4)']]); x.fillRect(-w / 2, -d / 2, w, d); grit(x, w, d, rng, 260, 0.35, '176,146,98', 0.016);
}
// erizo checo: tres vigas en doble T cruzadas y soldadas, con óxido
function hedgehog(x, rng) {
  const beam = (a, L, h) => { x.save(); x.rotate(a); x.fillStyle = 'rgba(10,6,2,.4)'; x.fillRect(-L / 2 + 0.05, -0.05 + h, L, 0.17); x.fillStyle = '#5b3f2b'; x.fillRect(-L / 2, -0.085, L, 0.17); x.fillStyle = '#7d563a'; x.fillRect(-L / 2, -0.085, L, 0.045); x.fillStyle = '#3c2a1d'; x.fillRect(-L / 2, -0.02, L, 0.04); x.fillStyle = '#8d6443'; x.fillRect(-L / 2, 0.045, L, 0.03); for (const e of [-1, 1]) { x.fillStyle = '#2a1d13'; x.fillRect(e * L / 2 - (e > 0 ? 0.05 : 0), -0.085, 0.05, 0.17); } x.restore(); };
  const a = rng.next() * 1.0; beam(a, 1.6, 0.08); beam(a + 1.05, 1.55, 0.11); beam(a + 2.1, 1.35, 0.15); box(x, 0, 0, 0.3, 0.3, 0.03, '#6b4a32', { edge: 0.04 }); for (const [p, q] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) { x.fillStyle = '#2c1f15'; x.beginPath(); x.arc(p, q, 0.022, 0, 6.3); x.fill(); } grit(x, 1.4, 1.4, rng, 120, 0.3, '150,90,50', 0.014);
}
// concertina: espiral de alambre con cuchillas, entre dos piquetes
function concertina(x, o, rng) {
  const { w, d } = o, n = Math.round(w / 0.17); for (const off of [0.05, 0]) { x.strokeStyle = off ? 'rgba(10,8,4,.42)' : '#9a978c'; x.lineWidth = off ? 0.026 : 0.017; for (let k = 0; k <= n; k++) { const X = -w / 2 + k * w / n + rng.range(-0.02, 0.02); x.beginPath(); x.ellipse(X + off, off * 1.4, 0.2, d * 0.44, rng.range(-0.12, 0.12), 0, 6.3); x.stroke(); } }
  x.fillStyle = '#cfccbf'; for (let k = 0; k < 90; k++) { const X = rng.range(-w / 2, w / 2), a = rng.next() * 6.3; x.save(); x.translate(X + Math.cos(a) * 0.2, Math.sin(a) * d * 0.44); x.rotate(a); x.fillRect(-0.03, -0.006, 0.06, 0.012); x.restore(); } x.strokeStyle = 'rgba(190,186,170,.8)'; x.lineWidth = 0.012; x.beginPath(); x.moveTo(-w / 2, 0.02); x.lineTo(w / 2, -0.02); x.stroke(); for (const e of [-1, 1]) { x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(e * w * 0.48 + 0.02, 0.03, 0.05, 0, 6.3); x.fill(); x.fillStyle = '#5b4a35'; x.beginPath(); x.arc(e * w * 0.48, 0, 0.042, 0, 6.3); x.fill(); }
}
// red mimética sobre postes: la malla deja ver lo que hay debajo
function netPoles(x, w, d) { for (const a of [-1, 1]) for (const b of [-1, 1]) { x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(a * w * 0.42 + 0.03, b * d * 0.4 + 0.04, 0.06, 0, 6.3); x.fill(); x.fillStyle = '#6a5236'; x.beginPath(); x.arc(a * w * 0.42, b * d * 0.4, 0.05, 0, 6.3); x.fill(); } }
function camoNet(x, w, d, rng) {
  const P = [[-w / 2, -d * 0.36], [-w * 0.3, -d * 0.47], [0, -d * 0.42], [w * 0.32, -d * 0.49], [w / 2, -d * 0.33], [w * 0.46, 0], [w / 2, d * 0.37], [w * 0.28, d * 0.46], [0, d * 0.43], [-w * 0.31, d * 0.49], [-w / 2, d * 0.35], [-w * 0.45, 0]]; x.save(); x.beginPath(); P.forEach((p, k) => { const q = P[(k + 1) % P.length]; if (!k) x.moveTo(...p); x.quadraticCurveTo((p[0] + q[0]) / 2 * 0.95, (p[1] + q[1]) / 2 * 0.95, ...q); }); x.closePath(); x.clip(); x.fillStyle = 'rgba(96,82,48,.22)'; x.fillRect(-w / 2, -d / 2, w, d);
  x.strokeStyle = 'rgba(58,50,30,.55)'; x.lineWidth = 0.014; for (let k = -w; k < w; k += 0.16) { x.beginPath(); x.moveTo(k, -d / 2); x.lineTo(k + d, d / 2); x.stroke(); x.beginPath(); x.moveTo(k + d, -d / 2); x.lineTo(k, d / 2); x.stroke(); }
  for (let k = 0; k < 760; k++) { const cx = rng.range(-w / 2, w / 2), cy = rng.range(-d / 2, d / 2), L = rng.range(0.1, 0.26); x.save(); x.translate(cx, cy); x.rotate(rng.next() * 6.3); x.fillStyle = rng.pick(['rgba(150,128,80,.72)', 'rgba(122,106,64,.72)', 'rgba(176,152,100,.68)', 'rgba(88,82,50,.72)', 'rgba(108,88,54,.7)']); x.beginPath(); x.moveTo(-L / 2, 0); x.quadraticCurveTo(0, -L * 0.3, L / 2, 0); x.quadraticCurveTo(0, L * 0.14, -L / 2, 0); x.fill(); x.restore(); } for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = a * w * 0.42, Y = b * d * 0.4; x.fillStyle = rg(x, X, Y, 0, 0.7, [[0, 'rgba(255,244,210,.22)'], [1, 'rgba(255,244,210,0)']]); x.fillRect(X - 0.7, Y - 0.7, 1.4, 1.4); } x.fillStyle = lg(x, 0, -d / 2, 0, d / 2, [[0, 'rgba(255,240,200,.12)'], [0.5, 'rgba(0,0,0,.02)'], [1, 'rgba(0,0,0,.24)']]); x.fillRect(-w / 2, -d / 2, w, d); x.restore();
}
function hesco(x, o, rng) {
  const { w, d } = o; x.fillStyle = '#b8a27c'; x.fillRect(-w / 2, -d / 2, w, d);
  blotch(x, w, d, rng, 14, '150,125,90', 0.45, 0.25); blotch(x, w, d, rng, 8, '220,200,160', 0.3, 0.25); grit(x, w, d, rng, 600, 0.4, '60,50,35', 0.02);
  x.strokeStyle = 'rgba(80,80,72,0.9)'; x.lineWidth = 0.012; for (let k = -w / 2; k <= w / 2 + 0.01; k += 0.075) { x.beginPath(); x.moveTo(k, -d / 2); x.lineTo(k, d / 2); x.stroke(); x.beginPath(); x.moveTo(-w / 2, k); x.lineTo(w / 2, k); x.stroke(); }
  x.lineWidth = 0.05; x.strokeStyle = 'rgba(110,105,85,1)'; x.strokeRect(-w / 2 + 0.025, -d / 2 + 0.025, w - 0.05, d - 0.05);
}
function barrel(x, o, rng) {
  const r = 0.29, col = o.fire ? '#2a2420' : rng.pick(['#2c4f7a', '#7a2e22', '#4a5a3a', '#6a6a66', '#8a6a20']);
  x.fillStyle = rg(x, -0.05, -0.05, 0, r, [[0, tone(col, 1.15)], [0.8, col], [1, tone(col, 0.55)]]); x.beginPath(); x.arc(0, 0, r, 0, 6.3); x.fill();
  x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 0.02; for (const rr2 of [r * 0.93, r * 0.62]) { x.beginPath(); x.arc(0, 0, rr2, 0, 6.3); x.stroke(); }
  if (o.fire) { x.fillStyle = rg(x, 0, 0, 0, r * 0.85, [[0, '#120c08'], [1, '#2a1e16']]); x.beginPath(); x.arc(0, 0, r * 0.85, 0, 6.3); x.fill(); }
  else { x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.arc(r * 0.45, 0, 0.04, 0, 6.3); x.fill(); x.beginPath(); x.arc(-r * 0.5, r * 0.2, 0.025, 0, 6.3); x.fill(); blotch(x, r * 2, r * 2, rng, 5, '110,60,25', 0.4, 0.12); }
}
function planksTop(x, w, d, rng, col = '#9a7448', n = 4) {
  const pw = d / n;
  for (let k = 0; k < n; k++) { const cy = -d / 2 + pw * (k + 0.5), c = mixc(col, '#6a4a2a', rng.next() * 0.5); box(x, 0, cy, w, pw * 0.92, 0.01, c, { edge: 0.02, ao: 0.25, la: 0.6 });
    x.strokeStyle = 'rgba(40,25,10,0.25)'; x.lineWidth = 0.006; for (let g = 0; g < 4; g++) { const yy = cy + rng.range(-pw * 0.35, pw * 0.35); x.beginPath(); x.moveTo(-w / 2, yy); x.bezierCurveTo(-w / 6, yy + rng.range(-0.02, 0.02), w / 6, yy + rng.range(-0.02, 0.02), w / 2, yy); x.stroke(); }
    x.fillStyle = 'rgba(30,30,30,0.7)'; for (const sx of [-w / 2 + 0.05, w / 2 - 0.05]) { x.beginPath(); x.arc(sx, cy, 0.008, 0, 6.3); x.fill(); } }
}
function crate(x, o, rng) {
  const { w, d } = o; planksTop(x, w, d, rng, o.ammo ? '#4f5a36' : '#a07a4c', o.ammo ? 2 : 4);
  x.strokeStyle = o.ammo ? '#3a4228' : '#7a5632'; x.lineWidth = 0.06; x.strokeRect(-w / 2 + 0.03, -d / 2 + 0.03, w - 0.06, d - 0.06);
  if (o.ammo) { x.fillStyle = 'rgba(230,200,80,0.85)'; x.font = 'bold 0.08px monospace'; x.fillText('7.62×39  ' + (o.v % 9 + 1) + '40', -w * 0.35, 0.03); x.strokeStyle = '#2a2a1a'; x.lineWidth = 0.02; for (const sx of [-1, 1]) { x.beginPath(); x.arc(sx * w * 0.42, 0, 0.05, -1.4, 1.4); x.stroke(); } }
  else { x.fillStyle = 'rgba(40,30,20,0.6)'; x.font = '0.07px monospace'; x.fillText('FRAGILE ⟂', -w * 0.25, d * 0.1); }
}
function pallet(x, o, rng) { const { w, d } = o; for (let k = 0; k < 7; k++) { const cy = -d / 2 + d * (k + 0.5) / 7; box(x, 0, cy, w, d / 11, 0.005, mixc('#a88a60', '#7a6040', rng.next() * 0.5), { edge: 0.01, ao: 0.3 }); } x.fillStyle = '#7a6040'; for (const sx of [-w / 2 + 0.05, 0, w / 2 - 0.05]) x.fillRect(sx - 0.04, -d / 2, 0.08, d * 0.04); }
function boxes(x, o, rng) {
  const { w, d } = o; pallet(x, o, rng);
  const nx = 2, ny = 2; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const bw = w / nx * 0.94, bh = d / ny * 0.94, cx = -w / 2 + (i + 0.5) * w / nx + rng.range(-0.02, 0.02), cy = -d / 2 + (j + 0.5) * d / ny + rng.range(-0.02, 0.02);
    box(x, cx, cy, bw, bh, 0.01, mixc('#b8945e', '#a07a48', rng.next()), { edge: 0.02 }); x.fillStyle = 'rgba(210,190,150,0.8)'; x.fillRect(cx - bw / 2, cy - 0.03, bw, 0.06); }
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(-w / 2, -d / 2, w, d);
}
function tires2(x, o, rng) { const r = 0.36; x.fillStyle = '#141414'; x.beginPath(); x.arc(0, 0, r, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = 0.012; for (let a = 0; a < 6.28; a += 0.13) { x.beginPath(); x.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); x.lineTo(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97); x.stroke(); } x.fillStyle = '#2a2826'; x.beginPath(); x.arc(0, 0, r * 0.6, 0, 6.3); x.fill(); x.fillStyle = '#080808'; x.beginPath(); x.arc(0, 0, r * 0.42, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 0.02; x.beginPath(); x.arc(0, 0, r * 0.8, 0, 6.3); x.stroke(); }
function gascyl(x, o, rng) { const col = rng.pick(['#2e5aa0', '#c8641e', '#8a8a8a']); const r = 0.16; x.fillStyle = rg(x, -0.04, -0.04, 0, r, [[0, tone(col, 1.2)], [1, tone(col, 0.6)]]); x.beginPath(); x.arc(0, 0, r, 0, 6.3); x.fill(); x.fillStyle = '#9a9a92'; x.beginPath(); x.arc(0, 0, 0.05, 0, 6.3); x.fill(); x.fillStyle = '#222'; x.fillRect(-0.015, -0.08, 0.03, 0.06); }
// ---------- objetivos de demolición ----------
// pie del mástil: zapata, celosía vista desde arriba, armario de equipos y anclajes
function mastBase(x, rng) {
  box(x, 0, 0, 1.15, 1.15, 0.04, '#8f8b82', { edge: 0.08 }); grit(x, 1.1, 1.1, rng, 60, 0.25); x.strokeStyle = '#5c6163'; x.lineWidth = 0.07; x.strokeRect(-0.34, -0.34, 0.68, 0.68); x.lineWidth = 0.035; for (const k of [1, -1]) { x.beginPath(); x.moveTo(-0.34, -0.34 * k); x.lineTo(0.34, 0.34 * k); x.stroke(); }
  for (const i of [-1, 1]) for (const j of [-1, 1]) { x.fillStyle = '#34383a'; x.beginPath(); x.arc(i * 0.34, j * 0.34, 0.075, 0, 6.3); x.fill(); x.fillStyle = '#a9adab'; x.beginPath(); x.arc(i * 0.34, j * 0.34, 0.03, 0, 6.3); x.fill(); } box(x, 0, 0.47, 0.5, 0.2, 0.02, '#6d7364', { edge: 0.03 });
}
// remate del mástil: brazos con antenas, parábola y baliza roja; los tirantes bajan hacia las esquinas
function mastTop(x) {
  x.lineCap = 'round'; x.strokeStyle = 'rgba(30,32,33,.55)'; x.lineWidth = 0.018; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.beginPath(); x.moveTo(0, 0); x.lineTo(i * 1.55, j * 1.55); x.stroke(); }
  x.strokeStyle = '#a8432f'; x.lineWidth = 0.05; x.strokeRect(-0.2, -0.2, 0.4, 0.4); x.beginPath(); x.moveTo(-0.2, -0.2); x.lineTo(0.2, 0.2); x.moveTo(0.2, -0.2); x.lineTo(-0.2, 0.2); x.stroke();
  x.strokeStyle = '#5a5f61'; x.lineWidth = 0.045; x.beginPath(); x.moveTo(-0.95, 0); x.lineTo(0.95, 0); x.moveTo(0, -0.95); x.lineTo(0, 0.95); x.stroke(); for (const [i, j] of [[-0.95, 0], [0.95, 0], [0, -0.95]]) box(x, i, j, i ? 0.12 : 0.4, i ? 0.4 : 0.12, 0.02, '#d8d6cd', { edge: 0.03 });
  x.fillStyle = '#c9c6bb'; x.beginPath(); x.ellipse(0.1, 0.92, 0.34, 0.2, 0.2, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 0.02; x.stroke(); x.fillStyle = '#5a5f61'; x.beginPath(); x.arc(0.13, 0.98, 0.045, 0, 6.3); x.fill(); x.fillStyle = '#e0452e'; x.beginPath(); x.arc(0, 0, 0.075, 0, 6.3); x.fill();
}
// pila de munición: palés con cajas verdes, vainas de cohetes, una lona a medio echar
function ammoDump(x, w, d, rng) {
  for (const px of [-w / 4, w / 4]) { x.fillStyle = '#7b6545'; for (let k = 0; k < 6; k++) x.fillRect(px - w / 4 + 0.03, -d / 2 + 0.04 + k * d / 6, w / 2 - 0.06, d / 6 - 0.05); }
  const cw = 0.74, ch = 0.36; for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const cx = -w / 2 + 0.42 + i * 0.79, cy = -d / 2 + 0.27 + j * 0.415; if (rng.chance(0.06)) continue; box(x, cx, cy, cw, ch, 0.02, rng.pick(['#566043', '#4f583d', '#5d6547', '#6b5f41']), { edge: 0.05 }); x.fillStyle = 'rgba(224,206,150,.75)'; x.fillRect(cx - 0.2, cy - 0.05, 0.24, 0.035); x.fillRect(cx - 0.2, cy + 0.02, 0.15, 0.03); x.fillStyle = '#2b2d22'; for (const e of [-1, 1]) x.fillRect(cx + e * cw * 0.36 - 0.02, cy - ch / 2, 0.04, ch); }
  x.save(); x.beginPath(); x.moveTo(w / 2, -d / 2); x.lineTo(w * 0.12, -d / 2); x.quadraticCurveTo(w * 0.2, -d * 0.1, w * 0.06, d * 0.12); x.quadraticCurveTo(w * 0.2, d * 0.3, w * 0.16, d / 2); x.lineTo(w / 2, d / 2); x.closePath(); x.fillStyle = '#7d7350'; x.fill(); x.clip(); for (let k = 0; k < 9; k++) { x.strokeStyle = k % 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,245,210,.14)'; x.lineWidth = 0.05; x.beginPath(); const y = -d / 2 + k * d / 8; x.moveTo(0, y); x.bezierCurveTo(w * 0.2, y + 0.12, w * 0.35, y - 0.12, w / 2, y + 0.04); x.stroke(); } blotch(x, w, d, rng, 8, '40,34,20', 0.3, 0.4); x.restore(); grit(x, w, d, rng, 120, 0.2);
}
// grupo electrógeno grande en contenedor abierto: rejillas, escape, depósito y cuadro
function genset(x, w, d, rng) {
  box(x, 0, 0, w, d, 0.05, '#77807a', { edge: 0.1 }); for (let k = 0; k < 15; k++) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(-w * 0.43 + k * 0.075, -d * 0.36, 0.035, d * 0.72); } box(x, w * 0.16, 0, w * 0.28, d * 0.78, 0.04, '#6a726c', { edge: 0.06 }); x.fillStyle = '#23262a'; x.beginPath(); x.arc(w * 0.16, -d * 0.18, 0.15, 0, 6.3); x.fill(); x.fillStyle = '#0c0d0e'; x.beginPath(); x.arc(w * 0.16, -d * 0.18, 0.09, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 0.02; x.beginPath(); x.arc(w * 0.16, d * 0.18, 0.2, 0, 6.3); x.stroke();
  box(x, w * 0.4, 0, w * 0.16, d * 0.84, 0.03, '#c79a2a', { edge: 0.05 }); x.fillStyle = '#17191b'; x.fillRect(w * 0.36, -d * 0.24, w * 0.08, d * 0.2); x.fillStyle = '#d6553a'; x.beginPath(); x.arc(w * 0.4, d * 0.12, 0.04, 0, 6.3); x.fill(); x.fillStyle = '#7ba05a'; x.beginPath(); x.arc(w * 0.4, d * 0.24, 0.04, 0, 6.3); x.fill(); blotch(x, w, d, rng, 7, '25,18,10', 0.35, 0.35); grit(x, w, d, rng, 130, 0.22);
}
// foco de obra: grupo pequeño con ruedas y, en lo alto del mástil, cuatro lámparas
function foco(x, w, d, rng) {
  box(x, 0, 0, w, d, 0.05, '#b98a2c', { edge: 0.06 }); x.fillStyle = '#17181a'; for (const e of [-1, 1]) { rr(x, -w * 0.18, e * (d / 2 + 0.02), 0.3, 0.1, 0.03); x.fill(); } for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(-w * 0.4 + k * 0.07, -d * 0.3, 0.035, d * 0.6); } x.fillStyle = '#2a2c2e'; x.fillRect(w * 0.14, -d * 0.28, w * 0.28, d * 0.56); x.fillStyle = '#8f959a'; x.beginPath(); x.arc(w * 0.28, 0, 0.07, 0, 6.3); x.fill(); blotch(x, w, d, rng, 4, '40,26,12', 0.35, 0.16);
}
function focoTop(x) {
  x.save(); x.translate(0.3, 0); x.strokeStyle = '#4a4e52'; x.lineWidth = 0.07; x.beginPath(); x.moveTo(0, -0.62); x.lineTo(0, 0.62); x.stroke(); x.lineWidth = 0.03; x.beginPath(); x.moveTo(-0.32, 0); x.lineTo(0.05, 0); x.stroke();
  for (const y of [-0.5, -0.17, 0.17, 0.5]) { x.fillStyle = '#1d2022'; rr(x, 0, y, 0.26, 0.24, 0.04); x.fill(); x.fillStyle = '#f3f1e2'; rr(x, 0.07, y, 0.09, 0.18, 0.02); x.fill(); } x.restore();
}
function generator(x, o, rng) { const { w, d } = o; box(x, 0, 0, w, d, 0.05, '#c79a2a', { edge: 0.06 }); x.strokeStyle = '#2a2a2a'; x.lineWidth = 0.04; x.strokeRect(-w / 2 + 0.02, -d / 2 + 0.02, w - 0.04, d - 0.04); for (let k = 0; k < 9; k++) { x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(-w * 0.35 + k * 0.07, -d * 0.3, 0.035, d * 0.6); } x.fillStyle = '#333'; x.beginPath(); x.arc(w * 0.32, -d * 0.2, 0.06, 0, 6.3); x.fill(); x.fillStyle = '#1a1a1a'; rr(x, w * 0.3, d * 0.2, 0.18, 0.12, 0.02); x.fill(); blotch(x, w, d, rng, 4, '30,25,20', 0.4, 0.3); }
function acUnit(x, o, rng) { const { w, d } = o; box(x, 0, 0, w, d, 0.03, '#d4d2cb', { edge: 0.03 }); x.fillStyle = '#1e1e1e'; x.beginPath(); x.arc(-w * 0.12, 0, d * 0.38, 0, 6.3); x.fill(); x.strokeStyle = '#6a6a66'; x.lineWidth = 0.008; for (let k = 1; k < 5; k++) { x.beginPath(); x.arc(-w * 0.12, 0, d * 0.38 * k / 5, 0, 6.3); x.stroke(); } for (let k = 0; k < 8; k++) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(w * 0.15 + k * 0.03, -d * 0.35, 0.012, d * 0.7); } blotch(x, w, d, rng, 3, '120,90,50', 0.3, 0.2); }
function waterTank(x, o, rng) { const r = 0.55, col = rng.pick(['#1a1a1c', '#2b4b6b', '#d0c8b0']); x.fillStyle = rg(x, -0.12, -0.12, 0, r, [[0, tone(col, 1.4)], [0.7, col], [1, tone(col, 0.6)]]); x.beginPath(); x.arc(0, 0, r, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 0.015; for (const k of [0.92, 0.75, 0.55]) { x.beginPath(); x.arc(0, 0, r * k, 0, 6.3); x.stroke(); } x.fillStyle = tone(col, 0.7); x.beginPath(); x.arc(0, 0, 0.17, 0, 6.3); x.fill(); blotch(x, 1.1, 1.1, rng, 4, '190,170,130', 0.35, 0.3); }
function dish(x, o, rng) { x.fillStyle = rg(x, -0.1, -0.1, 0, 0.4, [[0, '#f2f0ea'], [1, '#a9a7a0']]); x.beginPath(); x.ellipse(0, 0, 0.4, 0.36, 0, 0, 6.3); x.fill(); x.strokeStyle = '#555'; x.lineWidth = 0.02; x.beginPath(); x.moveTo(0, 0); x.lineTo(0.35, 0); x.stroke(); x.fillStyle = '#333'; x.fillRect(0.32, -0.04, 0.08, 0.08); }

function fuelTank(x, o, rng) {
  // depósito vertical de combustible: chapas soldadas en anillos, techo cónico, escalera, boca de hombre y óxido
  const r = o.w / 2 - 0.02; x.fillStyle = rg(x, -r * 0.35, -r * 0.35, r * 0.1, r * 1.05, [[0, '#d9d6cc'], [0.6, '#b9b5aa'], [1, '#7a766c']]); x.beginPath(); x.arc(0, 0, r, 0, 6.3); x.fill();
  x.strokeStyle = 'rgba(40,36,30,0.35)'; x.lineWidth = 0.02; for (const k of [0.82, 0.62, 0.42, 0.2]) { x.beginPath(); x.arc(0, 0, r * k, 0, 6.3); x.stroke(); }
  for (let a = 0; a < 6.28; a += 0.5) { x.beginPath(); x.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); x.stroke(); }
  x.fillStyle = '#6e6a60'; x.beginPath(); x.arc(r * 0.3, -r * 0.25, 0.32, 0, 6.3); x.fill(); x.fillStyle = '#4a4740'; x.beginPath(); x.arc(r * 0.3, -r * 0.25, 0.22, 0, 6.3); x.fill();
  x.fillStyle = '#5a5850'; x.beginPath(); x.arc(0, 0, 0.18, 0, 6.3); x.fill();
  x.strokeStyle = '#3a3832'; x.lineWidth = 0.05; x.beginPath(); x.arc(0, 0, r - 0.05, 2.2, 3.0); x.stroke(); // barandilla
  x.lineWidth = 0.04; x.beginPath(); x.moveTo(Math.cos(2.6) * r, Math.sin(2.6) * r); x.lineTo(Math.cos(2.6) * (r + 0.1), Math.sin(2.6) * (r + 0.1)); x.stroke();
  blotch(x, o.w, o.w, rng, 9, '120,64,30', 0.45, r * 0.35); blotch(x, o.w, o.w, rng, 5, '40,36,30', 0.25, r * 0.3);
  x.fillStyle = 'rgba(30,26,20,0.75)'; x.font = 'bold 0.55px sans-serif'; x.textAlign = 'center'; x.fillText('DIÉSEL', 0, r * 0.62);
}
function haybale(x, o, rng) { box(x, 0, 0, o.w, o.d, 0.12, '#c8aa62', { edge: 0.05 }); x.strokeStyle = 'rgba(90,70,30,0.5)'; x.lineWidth = 0.012; for (let k = 0; k < 40; k++) { const px = rng.range(-o.w / 2, o.w / 2), py = rng.range(-o.d / 2, o.d / 2); x.beginPath(); x.moveTo(px, py); x.lineTo(px + rng.range(-0.15, 0.15), py + rng.range(-0.05, 0.05)); x.stroke(); }
  x.strokeStyle = '#6a4a2a'; x.lineWidth = 0.02; for (const t of [-0.3, 0.3]) { x.beginPath(); x.moveTo(t * o.w, -o.d / 2); x.lineTo(t * o.w, o.d / 2); x.stroke(); } }
function rocks(x, o, rng) { for (let k = 0; k < 7; k++) { const px = rng.range(-o.w * 0.35, o.w * 0.35), py = rng.range(-o.d * 0.35, o.d * 0.35), r = rng.range(0.12, 0.38); x.fillStyle = rg(x, px - r * 0.3, py - r * 0.3, 0, r, [[0, '#b4a890'], [0.7, '#8a7e68'], [1, '#5e5444']]); x.beginPath(); for (let a = 0; a <= 6.3; a += 0.8) { const rr = r * rng.range(0.75, 1.1); a ? x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr) : x.moveTo(px + rr, py); } x.closePath(); x.fill(); } }

// ---------- vegetación ----------
function palmCanopy(x, o, rng) {
  const R = 3.1 * (o.scale || 1), n = 17;
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rng.range(-0.15, 0.15), L = R * rng.range(0.78, 1.0), dry = i % 5 === 0;
    const cx = Math.cos(a), cy = Math.sin(a), sag = rng.range(-0.25, 0.25);
    const spine = (t) => [cx * L * t - cy * sag * Math.sin(t * 3.1) * 0.6, cy * L * t + cx * sag * Math.sin(t * 3.1) * 0.6];
    for (let t = 0.12; t < 1; t += 0.035) { const [px, py] = spine(t), wl = 0.62 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (dry ? 0.8 : 1);
      const col = dry ? mixc('#7a6640', '#544630', rng.next()) : mixc('#4e5e30', '#2f3e24', rng.next() * 0.9);
      x.strokeStyle = col; x.lineWidth = 0.035;
      for (const s of [-1, 1]) { const ex = px + (-cy * s * 0.9 + cx * 0.45) * wl, ey = py + (cx * s * 0.9 + cy * 0.45) * wl; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + (-cy * s) * wl * 0.5, py + (cx * s) * wl * 0.5, ex, ey); x.stroke(); } }
    x.strokeStyle = dry ? '#5e4c2e' : '#3a4624'; x.lineWidth = 0.05; x.beginPath(); for (let t = 0; t <= 1; t += 0.1) { const [px, py] = spine(t); t ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
  x.fillStyle = rg(x, 0, 0, 0, 0.45, [[0, '#5a4a32'], [1, 'rgba(70,58,40,0)']]); x.beginPath(); x.arc(0, 0, 0.45, 0, 6.3); x.fill();
}
function leafCloud(x, R, rng, cols, n, sz) { for (let i = 0; i < n; i++) { const a = rng.next() * 6.283, r = Math.sqrt(rng.next()) * R; const cx = Math.cos(a) * r, cy = Math.sin(a) * r, s = sz * rng.range(0.6, 1.2); x.fillStyle = rng.pick(cols); x.beginPath(); x.ellipse(cx, cy, s, s * 0.6, rng.next() * 3, 0, 6.3); x.fill(); } }
function oliveCanopy(x, o, rng) {
  // copa volumétrica: grumos con sombra propia, hojas lanceoladas gris-verdes con envés plateado, huecos que dejan ver ramas
  const R = 2.4 * (o.scale || 1), Lx = -0.83, Ly = 0.29;
  x.strokeStyle = '#3e3226'; x.lineCap = 'round';
  for (let k = 0; k < 7; k++) { const a = rng.next() * 6.28, l = R * rng.range(0.55, 0.9); x.lineWidth = rng.range(0.05, 0.11); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(Math.cos(a + 0.5) * l * 0.5, Math.sin(a + 0.5) * l * 0.5, Math.cos(a) * l, Math.sin(a) * l); x.stroke(); }
  const lumps = []; const nl = 11;
  for (let i = 0; i < nl; i++) { const a = rng.next() * 6.283, r = Math.sqrt(rng.next()) * R * 0.62; lumps.push([Math.cos(a) * r, Math.sin(a) * r, R * rng.range(0.32, 0.48)]); }
  lumps.sort((p, q) => (p[0] * Lx + p[1] * Ly) - (q[0] * Lx + q[1] * Ly));
  const shade = ['#2f3826', '#353f2b', '#2a3222'], mid = ['#4d5940', '#55604a', '#47523a', '#5c654c'], lit = ['#77806a', '#848b74', '#6e7860', '#929883'], silver = ['#a3a99a', '#b1b5a6'];
  for (const [cx, cy, r] of lumps) {
    for (let i = 0; i < 260; i++) { const a = rng.next() * 6.283, d = Math.sqrt(rng.next()) * r; const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d;
      const dl = ((px - cx) * Lx + (py - cy) * Ly) / r; const edge = d / r; const t = dl * 0.75 + rng.range(-0.35, 0.35);
      let col = t > 0.35 ? rng.pick(lit) : t > -0.25 ? rng.pick(mid) : rng.pick(shade); if (rng.next() < 0.05 && t > 0) col = rng.pick(silver);
      if (edge < 0.25 && rng.next() < 0.3) continue;
      const s = 0.075 * rng.range(0.7, 1.25), ang = Math.atan2(py - cy, px - cx) + rng.range(-0.9, 0.9);
      x.fillStyle = col; x.beginPath(); x.ellipse(px, py, s, s * 0.32, ang, 0, 6.3); x.fill(); }
  }
  // ramitas que asoman del borde
  for (let i = 0; i < 220; i++) { const a = rng.next() * 6.283, d = R * rng.range(0.82, 1.0); const px = Math.cos(a) * d, py = Math.sin(a) * d; const t = (Math.cos(a) * Lx + Math.sin(a) * Ly);
    x.fillStyle = t > 0.2 ? rng.pick(lit) : rng.pick(mid); x.beginPath(); x.ellipse(px, py, 0.07, 0.022, a + rng.range(-0.6, 0.6), 0, 6.3); x.fill(); }
}
function shrub(x, o, rng) { const R = 0.65 * (o.scale || 1); leafCloud(x, R, rng, ['#6a6a3e', '#828052', '#5a5a34', '#9a8e5e', '#7a7448'], 420, 0.06); x.strokeStyle = 'rgba(70,55,35,0.6)'; x.lineWidth = 0.015; for (let k = 0; k < 9; k++) { const a = rng.next() * 6.28; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9); x.stroke(); } }
function trunk(x, r) { x.fillStyle = rg(x, -r * 0.3, -r * 0.3, 0, r, [[0, '#8a7458'], [1, '#4a3a2a']]); x.beginPath(); x.arc(0, 0, r, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 0.015; x.beginPath(); x.arc(0, 0, r * 0.7, 0, 6.3); x.stroke(); }

// ---------- mobiliario urbano ----------
function lampHead(x, o) { x.fillStyle = '#3a3c3e'; rr(x, 0.5, 0, 1.0, 0.08, 0.03); x.fill(); box(x, 0.94, 0, 0.55, 0.24, 0.08, '#4a4c4e', { edge: 0.03 }); x.fillStyle = 'rgba(255,240,200,0.5)'; rr(x, 0.95, 0, 0.36, 0.12, 0.04); x.fill(); x.fillStyle = '#2a2c2e'; x.beginPath(); x.arc(0, 0, 0.12, 0, 6.3); x.fill(); }
function poleTop(x, o) { x.fillStyle = '#5a4630'; rr(x, 0, 0, 0.12, 1.8, 0.03); x.fill(); x.fillStyle = '#d8d0c0'; for (const k of [-0.75, -0.25, 0.25, 0.75]) { x.beginPath(); x.arc(0, k, 0.05, 0, 6.3); x.fill(); } trunk(x, 0.15); }
function stall(x, o, rng) { const { w, d } = o; planksTop(x, w, d, rng, '#8a6a44', 3);
  const goods = [['#e07a1e', '#c4561a'], ['#c0281e', '#8a1a14'], ['#6a8a2a', '#4a6a1a'], ['#d8b870', '#b89448']][(o.goods | 0) % 4];
  for (let k = 0; k < 4; k++) { const cx = -w / 2 + 0.3 + k * 0.48, cy = rng.range(-0.15, 0.15); box(x, cx, cy, 0.42, 0.34, 0.02, '#7a5a3a', { edge: 0.02 }); for (let j = 0; j < 14; j++) { x.fillStyle = rg(x, cx + rng.range(-0.15, 0.15), cy + rng.range(-0.11, 0.11), 0, 0.05, [[0, goods[0]], [1, goods[1]]]); x.beginPath(); x.arc(cx + rng.range(-0.15, 0.15), cy + rng.range(-0.11, 0.11), 0.045, 0, 6.3); x.fill(); } } }
const AWN = [['#7d5247', '#a89d88'], ['#56665a', '#a69e8a'], ['#5a6876', '#a8a090'], ['#8a7850', '#aaa084']];
// toldo: lona gastada por el sol, arpillera remendada, lona de plástico o chapa ondulada. Las rayas, solo de vez en cuando y muy lavadas
function awning(x, o, rng) { const w = o.ow || o.w, d = o.od || o.d, cols = AWN[o.col % 4], m = ['lona', 'saco', 'lona', 'chapa', 'plas', 'raya', 'saco', 'lona'][Math.abs((o.v || 0) * 5 + (o.col || 0)) % 8], sag = m === 'chapa' ? 0 : 0.07;
  const base = m === 'saco' ? '#93815f' : m === 'plas' ? '#4f6579' : m === 'chapa' ? '#7d7b74' : m === 'raya' ? cols[1] : cols[0], P = () => { x.beginPath(); x.moveTo(-w / 2, -d / 2); x.quadraticCurveTo(0, -d / 2 + sag, w / 2, -d / 2); x.quadraticCurveTo(w / 2 - sag, 0, w / 2, d / 2 - sag); for (let k = 0, n = Math.ceil(w / 0.5); k <= n; k++) x.lineTo(w / 2 - k * w / n, d / 2 - sag + (m === 'chapa' ? 0 : rng.range(-0.03, 0.05))); x.quadraticCurveTo(-w / 2 + sag, 0, -w / 2, -d / 2); x.closePath(); };
  P(); x.fillStyle = base; x.fill(); x.save(); P(); x.clip(); if (m === 'raya') for (let k = 0; k * 0.42 < w; k += 2) { x.fillStyle = cols[0]; x.globalAlpha = 0.75; x.fillRect(-w / 2 + k * 0.42, -d / 2, 0.42, d); x.globalAlpha = 1; }
  if (m === 'chapa') { for (let k = -w / 2; k < w / 2; k += 0.076) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(k, -d / 2, 0.034, d); } for (let k = -w / 2 + 0.9; k < w / 2; k += 0.9) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(k, -d / 2, 0.02, d); } blotch(x, w, d, rng, 12, '112,58,26', 0.5, 0.5); }
  else { if (m === 'saco') { x.lineWidth = 0.01; for (let k = 0; k < w * 24; k++) { x.strokeStyle = `rgba(${k % 2 ? '40,28,10' : '230,214,170'},.10)`; const X = -w / 2 + k / 24; x.beginPath(); x.moveTo(X, -d / 2); x.lineTo(X, d / 2); x.stroke(); } }
    for (let k = 0; k < 2 + w * 0.6; k++) if (rng.chance(0.55)) { const X = rng.range(-w / 2, w / 2 - 0.4), Y = rng.range(-d / 2, d / 2 - 0.3), a = rng.range(0.25, 0.7), b = rng.range(0.2, 0.5); x.fillStyle = rng.pick(['rgba(120,104,74,.6)', 'rgba(70,84,96,.55)', 'rgba(150,134,102,.6)', 'rgba(96,60,48,.5)']); x.fillRect(X, Y, a, b); x.strokeStyle = 'rgba(30,22,12,.45)'; x.lineWidth = 0.012; x.setLineDash([0.05, 0.04]); x.strokeRect(X + 0.02, Y + 0.02, a - 0.04, b - 0.04); x.setLineDash([]); }
    for (let k = 0; k < w * 2.4; k++) { const X = rng.range(-w / 2, w / 2); x.strokeStyle = k % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,250,230,.13)'; x.lineWidth = rng.range(0.02, 0.09); x.beginPath(); x.moveTo(X, -d / 2); x.quadraticCurveTo(X + rng.range(-0.15, 0.15), 0, X + rng.range(-0.2, 0.2), d / 2); x.stroke(); } if (rng.chance(0.3)) { x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(rng.range(-w * 0.3, w * 0.3), rng.range(-d * 0.2, d * 0.2), 0.14, 0.09, rng.range(0, 3), 0, 6.3); x.fill(); x.globalCompositeOperation = 'source-over'; } }
  x.fillStyle = lg(x, 0, -d / 2, 0, d / 2, [[0, 'rgba(0,0,0,0.3)'], [0.3, 'rgba(255,255,255,0.05)'], [0.75, 'rgba(0,0,0,0.05)'], [1, 'rgba(0,0,0,0.28)']]); x.fillRect(-w / 2, -d / 2, w, d); blotch(x, w, d, rng, 14, '150,132,100', 0.3, 0.6); blotch(x, w, d, rng, 5, '40,32,22', 0.2, 0.4); grit(x, w, d, rng, 400, 0.2, '0,0,0', 0.03); x.restore();
}
function chairP(x, o, rng) { const col = rng.pick(['#e8e6e0', '#3e6a3a', '#2e4a7a']); box(x, 0, 0, 0.44, 0.44, 0.08, col, { edge: 0.03 }); x.fillStyle = tone(col, 0.85); rr(x, -0.2, 0, 0.1, 0.46, 0.05); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.2)'; x.lineWidth = 0.01; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(-0.12, k * 0.06); x.lineTo(0.15, k * 0.06); x.stroke(); } }
function tableP(x, o, rng) { x.fillStyle = rg(x, -0.1, -0.1, 0, 0.45, [[0, '#f0eee8'], [1, '#c8c6be']]); x.beginPath(); x.arc(0, 0, 0.45, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 0.015; x.beginPath(); x.arc(0, 0, 0.43, 0, 6.3); x.stroke(); x.fillStyle = '#d8c8a0'; x.beginPath(); x.arc(0.1, -0.08, 0.05, 0, 6.3); x.fill(); x.fillStyle = 'rgba(160,60,30,0.7)'; x.beginPath(); x.arc(-0.12, 0.1, 0.035, 0, 6.3); x.fill(); }
function trash(x, o, rng) { const { w, d } = o; for (let k = 0; k < 9; k++) { const col = rng.pick(['#1a1a1a', '#2a3a5a', '#d8d4c8', '#6a5a3a', '#3a5a3a']); x.fillStyle = col; x.beginPath(); x.ellipse(rng.range(-w / 2, w / 2) * 0.8, rng.range(-d / 2, d / 2) * 0.8, rng.range(0.1, 0.3), rng.range(0.08, 0.2), rng.next() * 3, 0, 6.3); x.fill(); } grit(x, w, d, rng, 120, 0.8, '220,215,200', 0.05); grit(x, w, d, rng, 60, 0.7, '120,90,40', 0.06); }
function rubble(x, o, rng) { const { w, d } = o; x.save(); x.scale(1, d / w); x.fillStyle = rg(x, 0, 0, 0, w * 0.46, [[0, 'rgba(122,114,100,.75)'], [0.6, 'rgba(122,114,100,.45)'], [1, 'rgba(122,114,100,0)']]); x.fillRect(-w / 2, -w / 2, w, w); x.restore(); for (let k = 0; k < 60; k++) { const cx = rng.gauss() * w * 0.25, cy = rng.gauss() * d * 0.25, s = rng.range(0.06, 0.28); const col = rng.chance(0.2) ? '#9a5a3e' : mixc('#a8a296', '#7a766c', rng.next()); x.save(); x.translate(cx, cy); x.rotate(rng.next() * 3); box(x, 0, 0, s, s * rng.range(0.5, 1), 0.02, col, { edge: 0.02, ao: 0.35 }); x.restore(); } x.strokeStyle = '#4a3a2a'; x.lineWidth = 0.015; for (let k = 0; k < 4; k++) { const a = rng.next() * 6; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * w * 0.4, Math.sin(a) * d * 0.4); x.stroke(); } }
function bench(x, o, rng) { concrete(x, o.w, o.d, rng, '#b8b2a6'); }
function dumpster(x, o, rng) { const { w, d } = o; box(x, 0, 0, w, d, 0.04, '#3e5a3e', { edge: 0.05 }); x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 0.015; x.beginPath(); x.moveTo(0, -d / 2); x.lineTo(0, d / 2); x.stroke(); blotch(x, w, d, rng, 8, '100,60,30', 0.45, 0.3); }

// ---------- interiores ----------
function fabricPattern(x, w, d, rng, base, acc) { x.fillStyle = base; x.fillRect(-w / 2, -d / 2, w, d); x.strokeStyle = acc; x.lineWidth = 0.02; const s = 0.18; for (let k = -w; k < w; k += s) { x.beginPath(); x.moveTo(k, -d / 2); x.lineTo(k + d, d / 2); x.stroke(); x.beginPath(); x.moveTo(k + d, -d / 2); x.lineTo(k, d / 2); x.stroke(); } }
function bed(x, o, rng) { const { w, d } = o; box(x, 0, 0, w, d, 0.04, '#5a3e26', { edge: 0.04 }); clipBox(x, 0.06, 0, w - 0.16, d - 0.1, 0.06, () => fabricPattern(x, w, d, rng, rng.pick(FAB), 'rgba(255,240,200,0.25)')); x.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(rng.range(-w * 0.3, w * 0.3), rng.range(-d * 0.3, d * 0.3), 0.3, 0.05, rng.next() * 3, 0, 6.3); x.fill(); } box(x, w / 2 - 0.3, 0, 0.32, d * 0.75, 0.1, '#e8e2d4', { edge: 0.04 }); }
function mattress(x, o, rng) { const { w, d } = o; box(x, 0, 0, w, d, 0.08, '#d8d0bc', { edge: 0.06 }); clipBox(x, -0.2, 0, w * 0.75, d, 0.08, () => fabricPattern(x, w, d, rng, rng.pick(FAB), 'rgba(0,0,0,0.25)')); box(x, w / 2 - 0.22, 0, 0.3, d * 0.6, 0.08, '#efe8d8', { edge: 0.03 }); }
function rug(x, o, rng) { const w = o.w, d = o.d, base = rng.pick(['#7a1e1e', '#1e2e4e', '#6a3a1a']), acc = rng.pick(['#d8c8a0', '#c8a04a']), mid = rng.pick(['#2a3a5a', '#8a2a2a', '#3a2a1a']);
  x.fillStyle = base; x.fillRect(-w / 2, -d / 2, w, d); x.strokeStyle = acc; x.lineWidth = 0.05; x.strokeRect(-w / 2 + 0.1, -d / 2 + 0.1, w - 0.2, d - 0.2); x.strokeStyle = mid; x.lineWidth = 0.08; x.strokeRect(-w / 2 + 0.2, -d / 2 + 0.2, w - 0.4, d - 0.4);
  x.fillStyle = mid; x.beginPath(); x.moveTo(0, -d * 0.32); x.lineTo(w * 0.22, 0); x.lineTo(0, d * 0.32); x.lineTo(-w * 0.22, 0); x.closePath(); x.fill(); x.strokeStyle = acc; x.lineWidth = 0.025; x.stroke();
  x.fillStyle = acc; x.beginPath(); x.moveTo(0, -d * 0.14); x.lineTo(w * 0.09, 0); x.lineTo(0, d * 0.14); x.lineTo(-w * 0.09, 0); x.closePath(); x.fill();
  for (let k = -w / 2 + 0.3; k < w / 2 - 0.2; k += 0.22) { x.fillStyle = acc; x.beginPath(); x.moveTo(k, -d / 2 + 0.15); x.lineTo(k + 0.06, -d / 2 + 0.22); x.lineTo(k, -d / 2 + 0.29); x.lineTo(k - 0.06, -d / 2 + 0.22); x.fill(); x.beginPath(); x.moveTo(k, d / 2 - 0.15); x.lineTo(k + 0.06, d / 2 - 0.22); x.lineTo(k, d / 2 - 0.29); x.lineTo(k - 0.06, d / 2 - 0.22); x.fill(); }
  x.strokeStyle = '#e8e0cc'; x.lineWidth = 0.01; for (let k = -d / 2; k < d / 2; k += 0.025) { for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * w / 2, k); x.lineTo(s * (w / 2 + 0.06), k); x.stroke(); } }
  grit(x, w, d, rng, 900, 0.18, '0,0,0', 0.02); x.fillStyle = 'rgba(160,140,100,0.12)'; x.fillRect(-w / 2, -d / 2, w, d); }
function cushions(x, o, rng) { const { w, d } = o, col = rng.pick(FAB); box(x, 0, 0.08, w, d - 0.16, 0.06, tone(col, 0.9), { edge: 0.04 }); for (let k = -w / 2 + 0.35; k < w / 2; k += 0.7) { box(x, k, -d / 2 + 0.11, 0.66, 0.2, 0.06, tone(col, 1.1), { edge: 0.04 }); x.fillStyle = 'rgba(220,190,90,0.6)'; x.fillRect(k - 0.3, -d / 2 + 0.1, 0.6, 0.02); } x.strokeStyle = 'rgba(230,200,110,0.5)'; x.lineWidth = 0.02; x.strokeRect(-w / 2 + 0.05, -0.05, w - 0.1, d * 0.5); }
function lowTable(x, o, rng) { const { w, d } = o; box(x, 0, 0, w, d, 0.03, '#6a4a2a', {}); x.fillStyle = rg(x, 0, 0, 0, 0.3, [[0, '#d8c080'], [1, '#9a7a40']]); x.beginPath(); x.ellipse(0, 0, 0.32, 0.22, 0, 0, 6.3); x.fill(); x.fillStyle = '#b8b0a0'; x.beginPath(); x.arc(-0.08, 0, 0.07, 0, 6.3); x.fill(); x.fillStyle = '#e8e0d0'; for (const [cx, cy] of [[0.12, -0.08], [0.15, 0.06], [0.04, 0.12]]) { x.beginPath(); x.arc(cx, cy, 0.03, 0, 6.3); x.fill(); x.fillStyle = 'rgba(120,50,20,0.8)'; x.beginPath(); x.arc(cx, cy, 0.02, 0, 6.3); x.fill(); x.fillStyle = '#e8e0d0'; } }
function woodTop(x, w, d, rng, col = '#7a5434') { box(x, 0, 0, w, d, 0.02, col, { edge: 0.03 }); x.strokeStyle = 'rgba(40,20,5,0.18)'; x.lineWidth = 0.006; for (let k = 0; k < 14; k++) { const yy = rng.range(-d / 2, d / 2); x.beginPath(); x.moveTo(-w / 2, yy); x.bezierCurveTo(-w / 4, yy + rng.range(-0.03, 0.03), w / 4, yy + rng.range(-0.03, 0.03), w / 2, yy); x.stroke(); } }
function table(x, o, rng) { const { w, d } = o; woodTop(x, w, d, rng, '#7a5636');
  if (o.maps) { x.save(); x.rotate(0.08); x.fillStyle = '#d8ceb0'; x.fillRect(-w * 0.3, -d * 0.32, w * 0.5, d * 0.6); x.strokeStyle = 'rgba(80,90,60,0.6)'; x.lineWidth = 0.008; for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(-w * 0.3, -d * 0.3 + k * 0.07); x.bezierCurveTo(-w * 0.1, -d * 0.25 + k * 0.08, 0, -d * 0.3 + k * 0.06, w * 0.2, -d * 0.28 + k * 0.07); x.stroke(); } x.strokeStyle = 'rgba(160,30,20,0.8)'; x.lineWidth = 0.012; x.beginPath(); x.arc(-0.05, 0, 0.06, 0, 6.3); x.stroke(); x.restore(); box(x, w * 0.33, -d * 0.15, 0.28, 0.18, 0.02, '#3a4230', {}); x.fillStyle = '#e8e4da'; x.fillRect(w * 0.25, d * 0.1, 0.2, 0.28); }
  else if (o.fabric) { for (let k = 0; k < 4; k++) { box(x, -w * 0.3 + k * w * 0.2, 0, w * 0.17, d * 0.85, 0.05, FAB[(o.v + k) % 6], { edge: 0.03 }); } }
  else { x.fillStyle = 'rgba(220,210,190,0.9)'; x.beginPath(); x.arc(-w * 0.2, 0, 0.12, 0, 6.3); x.fill(); x.fillStyle = 'rgba(200,120,40,0.8)'; x.beginPath(); x.arc(-w * 0.2, 0, 0.08, 0, 6.3); x.fill(); } }
function chair(x, o, rng) { box(x, 0, 0, 0.42, 0.42, 0.03, '#6a4a2c', {}); x.fillStyle = '#4a321e'; rr(x, -0.19, 0, 0.06, 0.44, 0.02); x.fill(); }
function sofa(x, o, rng) { const { w, d } = o, col = o.burned ? '#2a2420' : rng.pick(['#5a3a2a', '#3a4a5a', '#6a5a3a', '#4a2a2a']); box(x, 0, 0, w, d, 0.1, tone(col, 0.85), { edge: 0.06 }); box(x, 0, -d / 2 + 0.13, w - 0.1, 0.22, 0.08, tone(col, 0.75), {}); for (const sx of [-1, 1]) box(x, sx * (w / 2 - 0.1), 0.05, 0.18, d - 0.12, 0.06, tone(col, 0.75), {}); const n = Math.max(1, Math.round((w - 0.4) / 0.55)); for (let k = 0; k < n; k++) box(x, -w / 2 + 0.2 + (k + 0.5) * (w - 0.4) / n, 0.1, (w - 0.4) / n - 0.02, d - 0.36, 0.08, tone(col, 1.05), {}); if (o.burned) { blotch(x, w, d, rng, 16, '0,0,0', 0.7, 0.4); grit(x, w, d, rng, 400, 0.6, '0,0,0', 0.03); } }
function tv(x, o, rng) { woodTop(x, o.w, o.d, rng, '#4a3424'); x.fillStyle = '#0c0c0e'; rr(x, 0, -0.02, o.w * 0.8, 0.07, 0.02); x.fill(); x.fillStyle = '#222'; rr(x, 0, 0.06, 0.25, 0.1, 0.02); x.fill(); }
function wardrobe(x, o, rng) { woodTop(x, o.w, o.d, rng, '#5e4028'); if (rng.chance(0.6)) box(x, rng.range(-0.2, 0.2), 0, 0.55, 0.38, 0.03, rng.pick(['#3a3a3a', '#5a2a1a', '#2a3a5a']), {}); }
function shelf(x, o, rng) { const { w, d } = o; woodTop(x, w, d, rng, '#6a4a2e'); for (let k = -w / 2 + 0.08; k < w / 2 - 0.05; k += rng.range(0.07, 0.16)) { const col = rng.pick(['#c8b890', '#8a3a2a', '#3a5a7a', '#d8d0c0', '#4a6a3a', '#b88a3a']); x.fillStyle = col; if (rng.chance(0.5)) { x.beginPath(); x.arc(k, rng.range(-d * 0.2, d * 0.2), 0.035, 0, 6.3); x.fill(); } else x.fillRect(k - 0.03, -d * 0.3, 0.06, d * 0.6); } }
function counter(x, o, rng) { const { w, d } = o; box(x, 0, 0, w, d, 0.02, '#c8c0b0', { edge: 0.03 }); grit(x, w, d, rng, 400, 0.2, '0,0,0', 0.01);
  if (o.kitchen) { box(x, -w * 0.25, 0.02, 0.55, 0.4, 0.05, '#9aa0a4', { edge: 0.04 }); x.fillStyle = '#5a6064'; rr(x, -w * 0.25, 0.02, 0.45, 0.3, 0.04); x.fill(); x.fillStyle = '#222'; x.beginPath(); x.arc(-w * 0.25, 0.02, 0.02, 0, 6.3); x.fill();
    box(x, w * 0.22, 0, 0.6, 0.52, 0.02, '#1c1c1e', {}); x.strokeStyle = '#555'; x.lineWidth = 0.015; for (const [cx, cy] of [[-0.14, -0.12], [0.14, -0.12], [-0.14, 0.12], [0.14, 0.12]]) { x.beginPath(); x.arc(w * 0.22 + cx, cy, 0.07, 0, 6.3); x.stroke(); }
    x.fillStyle = '#8a8a86'; x.beginPath(); x.arc(w * 0.22 + 0.14, -0.12, 0.09, 0, 6.3); x.fill(); x.fillStyle = '#b8b0a0'; x.fillRect(w * 0.42, -0.15, 0.2, 0.28); } }
function fridge(x, o, rng) { box(x, 0, 0, o.w, o.d, 0.04, '#dedcd6', { edge: 0.04 }); blotch(x, o.w, o.d, rng, 3, '150,130,100', 0.25, 0.2); }
function desk(x, o, rng) { const { w, d } = o; woodTop(x, w, d, rng, '#7a6248'); x.fillStyle = '#1a1a1c'; rr(x, 0, -d * 0.3, 0.55, 0.05, 0.01); x.fill(); x.fillStyle = '#2a2a2c'; rr(x, 0, -d * 0.18, 0.2, 0.1, 0.02); x.fill(); x.fillStyle = '#3a3a3c'; rr(x, 0, 0.05, 0.42, 0.14, 0.01); x.fill(); x.save(); x.rotate(-0.15); x.fillStyle = '#efece4'; x.fillRect(w * 0.15, -0.05, 0.21, 0.29); x.fillRect(w * 0.18, -0.02, 0.21, 0.29); x.restore(); x.fillStyle = '#7a2a1a'; x.beginPath(); x.arc(-w * 0.35, 0.1, 0.045, 0, 6.3); x.fill(); }
function officeChair(x, o, rng) { x.strokeStyle = '#222'; x.lineWidth = 0.035; for (let k = 0; k < 5; k++) { const a = k * 1.2566; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 0.3, Math.sin(a) * 0.3); x.stroke(); } box(x, 0.02, 0, 0.46, 0.46, 0.12, '#2a2c30', {}); box(x, -0.22, 0, 0.1, 0.46, 0.04, '#1e2024', {}); }
function cabinet(x, o, rng) { box(x, 0, 0, o.w, o.d, 0.02, '#8a8e90', { edge: 0.03 }); blotch(x, o.w, o.d, rng, 2, '60,40,20', 0.3, 0.15); }
function workbench(x, o, rng) { const { w, d } = o; woodTop(x, w, d, rng, '#6a5034'); blotch(x, w, d, rng, 6, '20,15,10', 0.4, 0.2); x.fillStyle = '#3a4a6a'; rr(x, -w * 0.4, 0, 0.18, 0.22, 0.02); x.fill(); x.strokeStyle = '#9a9a96'; x.lineWidth = 0.025; for (let k = 0; k < 4; k++) { const cx = rng.range(-w * 0.2, w * 0.4), cy = rng.range(-d * 0.3, d * 0.3), a = rng.next() * 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 0.22, cy + Math.sin(a) * 0.22); x.stroke(); } x.fillStyle = '#a02a1a'; rr(x, w * 0.1, 0.08, 0.3, 0.07, 0.02); x.fill(); }
function toolchest(x, o, rng) { box(x, 0, 0, o.w, o.d, 0.03, '#a8281e', { edge: 0.04 }); x.fillStyle = '#c8c8c8'; rr(x, 0, -o.d * 0.35, o.w * 0.6, 0.03, 0.01); x.fill(); }
function rack(x, o, rng) { const { w, d } = o; x.fillStyle = '#2a3a5a'; for (const sx of [-1, 0, 1]) for (const sy of [-1, 1]) x.fillRect(sx * (w / 2 - 0.05) - 0.05, sy * (d / 2 - 0.05) - 0.05, 0.1, 0.1); x.fillStyle = '#d87a1e'; x.fillRect(-w / 2, -d / 2, w, 0.07); x.fillRect(-w / 2, d / 2 - 0.07, w, 0.07);
  for (let k = 0; k < 2; k++) { const cx = -w / 4 + k * w / 2; x.save(); x.translate(cx, 0); pallet(x, { w: 1.2, d: 0.9 }, rng);
    const g = (o.goods + k) % 3;
    if (g === 0) { box(x, 0, 0, 1.1, 0.85, 0.02, '#b8945e', { edge: 0.03 }); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(-0.55, -0.42, 1.1, 0.85); x.fillStyle = 'rgba(210,190,150,0.8)'; x.fillRect(-0.55, -0.03, 1.1, 0.06); }
    else if (g === 1) { for (const [ox, oy] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) { x.save(); x.translate(ox, oy); x.scale(0.7, 0.7); barrel(x, { v: o.v + k }, rng); x.restore(); } }
    else { box(x, 0, 0, 1.0, 0.8, 0.02, '#4a5a6a', { edge: 0.03 }); x.strokeStyle = 'rgba(255,255,255,0.15)'; x.lineWidth = 0.01; x.strokeRect(-0.45, -0.35, 0.9, 0.7); }
    x.restore(); } }
function forklift(x, o, rng) { const { w, d } = o; tires(x, w, d, 0.3, 0.5, 0.22); box(x, -0.15, 0, w - 0.5, d - 0.1, 0.1, '#d8a020', { edge: 0.06 }); box(x, -w / 2 + 0.35, 0, 0.6, d - 0.15, 0.08, '#3a3a36', {}); x.strokeStyle = '#1e1e1e'; x.lineWidth = 0.04; x.strokeRect(-0.6, -d * 0.4, 0.95, d * 0.8); for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(-0.6 + k * 0.24, -d * 0.4); x.lineTo(-0.6 + k * 0.24, d * 0.4); x.stroke(); } x.fillStyle = '#2a2a2a'; x.fillRect(w / 2 - 0.42, -d * 0.42, 0.12, d * 0.84); x.fillStyle = '#5a5a5a'; x.fillRect(w / 2 - 0.3, -0.35, 0.6, 0.1); x.fillRect(w / 2 - 0.3, 0.25, 0.6, 0.1); }
function shopShelf(x, o, rng) { const { w, d } = o; box(x, 0, 0, w, d, 0.02, '#9aa0a2', { edge: 0.02 }); for (let k = -w / 2 + 0.05; k < w / 2 - 0.05; k += 0.09) { x.fillStyle = rng.pick(['#c82a1e', '#2a6ac8', '#e8c83a', '#3a8a3a', '#e8e4d8', '#e87a1e']); x.fillRect(k, -d * 0.35, 0.075, d * 0.7); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(k, -d * 0.35, 0.075, 0.04); } }
function shopCounter(x, o, rng) { const { w, d } = o; box(x, 0, 0, w, d, 0.02, '#8a6a4a', { edge: 0.03 }); box(x, w * 0.3, 0, 0.36, 0.3, 0.03, '#2a2a2c', {}); x.fillStyle = '#3a8a4a'; x.fillRect(w * 0.25, -0.05, 0.1, 0.05); for (let k = 0; k < 10; k++) { x.fillStyle = rng.pick(['#e8c83a', '#c82a1e', '#e8e4d8', '#2a6ac8']); x.fillRect(rng.range(-w * 0.4, 0), rng.range(-d * 0.3, d * 0.2), 0.08, 0.06); } }
function bunk(x, o, rng) { const { w, d } = o; x.strokeStyle = '#3a4a3a'; x.lineWidth = 0.05; x.strokeRect(-w / 2 + 0.02, -d / 2 + 0.02, w - 0.04, d - 0.04); box(x, 0, 0, w - 0.1, d - 0.1, 0.05, '#4a5236', { edge: 0.04 }); box(x, w / 2 - 0.25, 0, 0.3, d * 0.7, 0.06, '#c8c0a8', {}); x.fillStyle = 'rgba(0,0,0,0.15)'; for (let k = 0; k < 4; k++) { x.beginPath(); x.ellipse(rng.range(-0.6, 0.4), rng.range(-0.25, 0.25), 0.3, 0.04, rng.next(), 0, 6.3); x.fill(); } }
function radioDesk(x, o, rng) { const { w, d } = o; woodTop(x, w, d, rng, '#5a4a36'); box(x, -w * 0.2, -0.05, 0.4, 0.3, 0.02, '#3a4230', {}); x.fillStyle = '#111'; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(-w * 0.32 + k * 0.08, -0.05, 0.025, 0, 6.3); x.fill(); } box(x, w * 0.15, 0.05, 0.3, 0.22, 0.02, '#2a3022', {}); x.strokeStyle = '#111'; x.lineWidth = 0.02; x.beginPath(); x.arc(w * 0.35, -0.1, 0.08, 0.2, 3); x.stroke(); }
function cot(x, o, rng) { const { w, d } = o; x.strokeStyle = '#3a3a30'; x.lineWidth = 0.03; x.strokeRect(-w / 2, -d / 2, w, d); box(x, 0, 0, w - 0.06, d - 0.08, 0.03, '#5a6040', {}); if (rng.chance(0.7)) box(x, rng.range(-0.3, 0.3), 0, 0.9, d * 0.8, 0.08, '#3e4a34', {}); }
function pump(x, o, rng) { const { w, d } = o; box(x, 0, 0, w, d, 0.04, '#e8e4dc', { edge: 0.05 }); x.fillStyle = '#8e3a2e'; x.fillRect(-w / 2, -d / 2, w, 0.08); x.fillStyle = '#1a1a1a'; rr(x, -w * 0.25, 0.05, 0.12, 0.2, 0.02); x.fill(); rr(x, w * 0.25, 0.05, 0.12, 0.2, 0.02); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 0.025; x.beginPath(); x.moveTo(w * 0.25, 0.15); x.bezierCurveTo(w * 0.5, 0.5, -w * 0.1, 0.55, -w * 0.25, 0.15); x.stroke(); }
function scaffold(x, o, rng) { const { w, d } = o; for (let k = 0; k < 6; k++) { box(x, -w / 2 + (k + 0.5) * w / 6, 0, w / 6 - 0.04, d * 0.9, 0.01, mixc('#a07a48', '#7a5a34', rng.next()), { edge: 0.02 }); } x.strokeStyle = '#7a7e80'; x.lineWidth = 0.05; for (let k = 0; k <= 3; k++) { const xx = -w / 2 + k * w / 3; x.beginPath(); x.moveTo(xx, -d / 2); x.lineTo(xx, d / 2); x.stroke(); } x.beginPath(); x.moveTo(-w / 2, -d / 2); x.lineTo(w / 2, -d / 2); x.moveTo(-w / 2, d / 2); x.lineTo(w / 2, d / 2); x.moveTo(-w / 2, -d / 2); x.lineTo(-w / 6, d / 2); x.stroke(); }
function bags(x, o, rng) { const { w, d } = o; for (let k = 0; k < 6; k++) { const cx = -w / 2 + 0.22 + (k % 3) * 0.38, cy = -d / 2 + 0.22 + Math.floor(k / 3) * 0.38; x.save(); x.translate(cx, cy); x.rotate(rng.range(-0.15, 0.15)); box(x, 0, 0, 0.42, 0.36, 0.06, mixc('#d8d2c4', '#b8b0a0', rng.next()), { edge: 0.03 }); x.fillStyle = 'rgba(60,80,140,0.5)'; x.fillRect(-0.1, -0.06, 0.2, 0.08); x.restore(); } }
function heap(x, o, rng, cols) { const { w, d } = o; for (let k = 0; k < 7; k++) { const t = k / 7; x.fillStyle = mixc(cols[0], cols[1], t); x.beginPath(); x.ellipse(-w * 0.04 * t, -d * 0.04 * t, w / 2 * (1 - t * 0.85), d / 2 * (1 - t * 0.85), 0, 0, 6.3); x.fill(); } grit(x, w, d, rng, Math.round(w * d * 1200), 0.4, '60,50,35', 0.02); grit(x, w, d, rng, Math.round(w * d * 500), 0.4, '255,250,235', 0.015); }
function wheelbarrow(x, o, rng) { x.fillStyle = '#111'; rr(x, 0.6, 0, 0.3, 0.1, 0.04); x.fill(); x.strokeStyle = '#555'; x.lineWidth = 0.03; x.beginPath(); x.moveTo(-0.7, -0.25); x.lineTo(0.5, -0.1); x.moveTo(-0.7, 0.25); x.lineTo(0.5, 0.1); x.stroke(); box(x, 0.05, 0, 0.75, 0.55, 0.15, '#3a6a3a', {}); x.fillStyle = '#9a9488'; x.beginPath(); x.ellipse(0.05, 0, 0.28, 0.2, 0, 0, 6.3); x.fill(); }
function mixer(x, o, rng) { box(x, 0, 0, o.w * 0.9, o.d * 0.9, 0.05, '#4a4a46', {}); x.fillStyle = rg(x, 0.1, -0.1, 0, 0.6, [[0, '#e8902a'], [1, '#9a5a14']]); x.beginPath(); x.ellipse(0.1, 0, 0.62, 0.5, 0.3, 0, 6.3); x.fill(); x.fillStyle = '#2a2a2a'; x.beginPath(); x.arc(0.45, -0.15, 0.15, 0, 6.3); x.fill(); }
function planks(x, o, rng) { planksTop(x, o.w, o.d, rng, '#a8885a', 5); }
function engineBlock(x, o, rng) { box(x, 0, 0, o.w, o.d, 0.05, '#4a4c4e', {}); x.fillStyle = '#2a2c2e'; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(-0.3 + k * 0.2, 0, 0.07, 0, 6.3); x.fill(); } blotch(x, o.w, o.d, rng, 4, '10,10,10', 0.5, 0.2); }
function sign(x, o, rng) { trunk(x, 0.12); }
function signBoard(x, o, rng) { box(x, 0, 0, 1.6, 0.25, 0.03, '#d8d4c8', {}); x.fillStyle = '#b8281e'; x.fillRect(-0.8, -0.125, 1.6, 0.06); x.fillStyle = '#222'; x.font = 'bold 0.1px monospace'; x.fillText('٤٥٠  ٦٢٠', -0.5, 0.08); }
function tentwalls(x, o, rng) { const w = o.w, d = o.d; x.strokeStyle = '#5a5a40'; x.lineWidth = 0.14; x.strokeRect(-w / 2 + 0.07, -d / 2 + 0.07, w - 0.14, d - 0.14); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 0.02; for (let k = -d / 2; k < d / 2; k += 1.0) { x.beginPath(); x.moveTo(-w / 2, k); x.lineTo(-w / 2 + 0.14, k); x.moveTo(w / 2, k); x.lineTo(w / 2 - 0.14, k); x.stroke(); } x.fillStyle = '#3a2a1a'; for (const [cx, cy] of [[-w / 2 + 0.07, -d / 2 + 0.07], [w / 2 - 0.07, -d / 2 + 0.07], [-w / 2 + 0.07, d / 2 - 0.07], [w / 2 - 0.07, d / 2 - 0.07], [0, 0]]) { x.beginPath(); x.arc(cx, cy, 0.06, 0, 6.3); x.fill(); } x.clearRect(w / 2 - 0.2, -0.75, 0.25, 1.5); }
function tentRoof(x, o, rng) { const w = o.w, d = o.d; x.fillStyle = '#6a6a48'; x.fillRect(-w / 2, -d / 2, w, d); x.fillStyle = lg(x, -w / 2, 0, w / 2, 0, [[0, 'rgba(0,0,0,0.2)'], [0.5, 'rgba(255,255,255,0.12)'], [1, 'rgba(0,0,0,0.25)']]); x.fillRect(-w / 2, -d / 2, w, d); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 0.03; x.beginPath(); x.moveTo(0, -d / 2); x.lineTo(0, d / 2); x.stroke(); blotch(x, w, d, rng, 10, '150,130,90', 0.3, 0.8); }
function laundry(x, o, rng) { const w = o.w; x.strokeStyle = '#ddd'; x.lineWidth = 0.012; x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(w / 2, 0); x.stroke(); for (let k = -w / 2 + 0.3; k < w / 2 - 0.3; k += rng.range(0.4, 0.75)) { x.fillStyle = rng.pick(['#c8c4b8', '#3a5a8a', '#a83a2a', '#e8e4d8', '#4a6a3a', '#d8a83a']); x.save(); x.translate(k, 0.02); x.rotate(rng.range(-0.1, 0.1)); x.fillRect(-0.18, 0, rng.range(0.25, 0.42), rng.range(0.08, 0.14)); x.restore(); } }
function lift(x, o, rng) { x.fillStyle = '#3a4a6a'; for (const sx of [-1, 1]) for (const sy of [-1, 1]) x.fillRect(sx * 1.4 - 0.12, sy * 1.25 - 0.12, 0.24, 0.24); x.strokeStyle = '#d8a020'; x.lineWidth = 0.06; x.beginPath(); x.moveTo(-1.4, -1.2); x.lineTo(-0.4, -0.5); x.moveTo(1.4, -1.2); x.lineTo(0.4, -0.5); x.moveTo(-1.4, 1.2); x.lineTo(-0.4, 0.5); x.moveTo(1.4, 1.2); x.lineTo(0.4, 0.5); x.stroke(); car(x, { w: 4.3, d: 1.75, col: CAR_COLS[(o.color ?? 0) % 7] }, rng); }

// ---------- puertas ----------
export function paintDoor(kind, mat, w) {
  const { c, x } = mk(w, 0.12, 0.04), rng = new RNG(w * 1000 | 0);
  if (kind === 'shutter') { box(x, 0, 0, w, 0.1, 0.01, '#7a8084', { edge: 0.02 }); for (let k = -w / 2; k < w / 2; k += 0.06) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(k, -0.05, 0.02, 0.1); } blotch(x, w, 0.1, rng, 6, '120,60,25', 0.5, 0.2); }
  else if (mat === 9) { box(x, 0, 0, w, 0.07, 0.01, kind === 'gate' ? '#3e6a7a' : '#6a7074', { edge: 0.015 }); x.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = -w / 2 + 0.1; k < w / 2; k += 0.15) x.fillRect(k, -0.035, 0.02, 0.07); blotch(x, w, 0.07, rng, 5, '110,55,25', 0.5, 0.15); }
  else { box(x, 0, 0, w, 0.055, 0.01, '#7a5434', { edge: 0.012 }); x.strokeStyle = 'rgba(30,15,5,0.3)'; x.lineWidth = 0.004; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(-w / 2, -0.02 + k * 0.012); x.lineTo(w / 2, -0.02 + k * 0.012); x.stroke(); } x.fillStyle = '#c8b070'; x.beginPath(); x.arc(w / 2 - 0.08, 0.035, 0.02, 0, 6.3); x.fill(); }
  return c;
}

// artefacto casero: dos proyectiles de artillería atados, una batería, un reloj y el lío de cables. off: ya cortado
function bomb(x, rng, off) {
  x.fillStyle = 'rgba(0,0,0,.35)'; rr(x, 0.02, 0.03, 0.98, 0.6, 0.12); x.fill(); for (const y of [-0.13, 0.12]) { const g = lg(x, 0, y - 0.11, 0, y + 0.11, [[0, '#7d8458'], [0.45, '#5d6440'], [1, '#2f3322']]); x.fillStyle = g; x.beginPath(); x.moveTo(-0.42, y - 0.1); x.lineTo(0.16, y - 0.105); x.quadraticCurveTo(0.36, y - 0.08, 0.44, y); x.quadraticCurveTo(0.36, y + 0.08, 0.16, y + 0.105); x.lineTo(-0.42, y + 0.1); x.closePath(); x.fill(); x.fillStyle = '#b08a3a'; x.fillRect(-0.36, y - 0.105, 0.035, 0.21); x.fillStyle = '#c9b04a'; x.fillRect(0.02, y - 0.104, 0.03, 0.208); }
  x.fillStyle = '#2b2b28'; for (const k of [-0.24, 0.1]) x.fillRect(k, -0.26, 0.05, 0.52); box(x, -0.08, 0, 0.26, 0.2, 0.02, '#cfc7ae', { edge: 0.015 }); x.fillStyle = off ? '#1a1d17' : '#250806'; x.fillRect(-0.17, -0.05, 0.15, 0.08); if (!off) { x.fillStyle = '#ff3a22'; x.fillRect(-0.155, -0.03, 0.03, 0.04); x.fillRect(-0.11, -0.03, 0.03, 0.04); x.fillRect(-0.065, -0.03, 0.03, 0.04); } box(x, -0.36, 0.02, 0.13, 0.2, 0.01, '#1c1c1e', { edge: 0.01 });
  x.lineWidth = 0.014; for (const [c, a] of [['#c22a20', 0.09], ['#2c6fc2', -0.02], ['#d8b428', -0.1], ['#3f9a48', 0.03]]) { x.strokeStyle = c; x.beginPath(); x.moveTo(0.03, a * 0.6); x.bezierCurveTo(0.14, a * 3, 0.2, -a * 2.4, 0.3, a * 1.3); x.stroke(); if (off && c === '#c22a20') { x.fillStyle = '#e8dfc8'; x.fillRect(0.14, 0.02, 0.05, 0.05); } }
}
function papers(x, w, d) { x.fillStyle = 'rgba(0,0,0,.3)'; rr(x, 0.015, 0.02, w, d, 0.03); x.fill(); box(x, 0, 0, w * 0.92, d * 0.86, 0.02, '#5b4030', { edge: 0.02 }); x.save(); x.rotate(0.22); x.fillStyle = '#e9e2cb'; x.fillRect(-0.12, -0.1, 0.26, 0.19); x.fillStyle = 'rgba(40,40,40,.6)'; for (let k = 0; k < 5; k++) x.fillRect(-0.1, -0.075 + k * 0.032, 0.14 + (k % 3) * 0.03, 0.008); x.restore(); x.fillStyle = '#1a1b1d'; rr(x, 0.13, 0.07, 0.075, 0.14, 0.01); x.fill(); x.fillStyle = '#4c6f86'; x.fillRect(0.103, 0.02, 0.054, 0.1); }
export { box, rr, lg, rg, mk, blotch, clipBox, grit, glassPane };
// ---------- registro ----------
const DK = makeDeco({ tone, box, rr, blotch, grit }), IN = makeIn({ tone, box, rr, lg, rg, blotch, grit, clipBox }), KIT = { car, rr, box, lg, tires, tone };
const VEH = { car_sedan: {}, car_suv: { roofBack: -0.38, cab: 0.17, rack: 1 }, car_pickup: { bed: 1, roofBack: -0.06, cab: 0.2, cargo: 1 }, car_van: { roofBack: -0.47, cab: 0.4 }, car_wreck: { wreck: 1 }, technical: { bed: 1, roofBack: -0.06, cab: 0.2, mg: 1 } };
export function paintProp(inst) {
  const d = inst.def, type = inst.type, rng = new RNG((inst.v || 1) * 7919 + type.length * 131);
  const s = inst.scale || 1, w = (inst.w || d.w) * s, dd = (inst.d || d.d) * s;
  const o = Object.assign({}, inst, { w, d: dd });
  // capas: low (base) y high (copas, toldos, cabezales)
  const res = { low: null, high: null };
  const L = (fn, ww = w, hh = dd, pad) => { const m = mk(ww, hh, pad); fn(m.x); res.low = m.c; };
  const H = (fn, ww, hh, pad) => { const m = mk(ww, hh, pad); fn(m.x); res.high = m.c; };
  if (VEH[type]) { const col = CAR_COLS[(inst.color ?? rng.int(0, 6)) % 8]; L((x) => car(x, Object.assign({ w, d: dd, col }, VEH[type], inst), rng)); return res; }
  if (type === 'patrulla') { L((x) => unitCar(x, w, dd, inst, Object.assign({ rng }, KIT))); return res; } if (type === 'bearcat') { L((x) => bear(x, w, dd, inst, KIT)); return res; } if (IN[type]) { L((x) => IN[type](x, w, dd, rng, inst), w, dd, type === 'maceta' ? 0.35 : 0.14); return res; }
  switch (type) {
    case 'bus_wreck': L((x) => bus(x, o, rng)); break;
    case 'motorbike': L((x) => bike(x, o, rng)); break;
    case 'container': L((x) => container(x, o, rng)); break;
    case 'jersey': L((x) => jersey(x, o, rng)); break;
    case 'twall': L((x) => twall(x, o, rng)); break;
    case 'berm': L((x) => berm(x, o, rng), w, dd, 0.34); break;
    case 'trench': L((x) => trenchFloor(x, o, rng), w, dd, 0.2); break;
    case 'hedgehog': L((x) => hedgehog(x, rng), 1.7, 1.7, 0.1); break;
    case 'wire': L((x) => concertina(x, o, rng), w, dd, 0.12); break;
    case 'camo_net': L((x) => netPoles(x, w, dd), w, dd, 0.1); H((x) => camoNet(x, w, dd, rng), w, dd, 0.15); break;
    case 'sandbags': L((x) => sandbags(x, o, rng)); break;
    case 'hesco': L((x) => hesco(x, o, rng), w, dd, 0.03); break;
    case 'barrel': L((x) => barrel(x, o, rng)); break;
    case 'crate': case 'crate_s': L((x) => crate(x, o, rng)); break;
    case 'ammo': L((x) => crate(x, Object.assign(o, { ammo: 1 }), rng)); break;
    case 'pallet': L((x) => pallet(x, o, rng)); break;
    case 'boxes': L((x) => boxes(x, o, rng)); break;
    case 'tires': L((x) => tires2(x, o, rng)); break;
    case 'gascyl': L((x) => gascyl(x, o, rng)); break;
    case 'mast': L((x) => mastBase(x, rng), 1.2, 1.2); H((x) => mastTop(x), 3.3, 3.3, 0); res.highOffset = 0; break;
    case 'ammo_dump': L((x) => ammoDump(x, w, dd, rng)); break;
    case 'uh60': L((x) => { x.translate(-0.45, 0); blackHawk(x, { wreck: 1 }); }, w + 1.6, dd + 1); break;
    case 'uh60_quemado': L((x) => { x.translate(-0.45, 0); blackHawk(x, { wreck: 1, burnt: 1 }); }, w + 1.6, dd + 1); break;
    case 'uh60_cola': L((x) => { x.translate(6.95, 0); tailWreck(x); }, w + 0.8, 4.8); break;
    case 'uh60_pala': L((x) => { x.translate(0.2, 0); blade(x, 1); }, w + 0.4, dd + 0.2); break;
    case 'bomba': case 'bomba_no': L((x) => bomb(x, rng, type === 'bomba_no'), w + 0.2, dd + 0.2); break;
    case 'maletin': L((x) => papers(x, w, dd)); break;
    case 'genset': L((x) => genset(x, w, dd, rng)); break;
    case 'foco': L((x) => foco(x, w, dd, rng)); H((x) => focoTop(x), 1.9, 1.9, 0); res.highOffset = 0; break;
    case 'generator': L((x) => generator(x, o, rng)); break;
    case 'ac_unit': L((x) => acUnit(x, o, rng)); break;
    case 'water_tank': L((x) => waterTank(x, o, rng)); break;
    case 'dish': L((x) => dish(x, o, rng)); break;
    case 'palm': L((x) => trunk(x, 0.22), 0.5, 0.5); H((x) => palmCanopy(x, o, rng), 6.6 * s, 6.6 * s, 0.1); break;
    case 'olive': L((x) => trunk(x, 0.2), 0.5, 0.5); H((x) => oliveCanopy(x, o, rng), 5.0 * s, 5.0 * s, 0.1); break;
    case 'shrub': L((x) => shrub(x, o, rng), 1.5 * s, 1.5 * s); break;
    case 'lamp': L((x) => trunk(x, 0.11), 0.3, 0.3); H((x) => lampHead(x, o), 4.0, 0.5, 0.0); res.highOffset = 0; break;
    case 'pole': L((x) => trunk(x, 0.15), 0.4, 0.4); H((x) => poleTop(x, o), 0.4, 2.0, 0.05); break;
    case 'stall': L((x) => stall(x, o, rng)); H((x) => awning(x, Object.assign({}, o, { ow: 2.4, od: 2.2 }), rng), 2.4, 2.4); break;
    case 'awning': H((x) => awning(x, o, rng), w, dd + 0.2); break;
    case 'chair_p': L((x) => chairP(x, o, rng)); break;
    case 'table_p': L((x) => tableP(x, o, rng)); break;
    case 'bench': L((x) => bench(x, o, rng)); break;
    case 'trash': L((x) => trash(x, o, rng)); break;
    case 'rubble': L((x) => rubble(x, o, rng)); break;
    case 'dumpster': L((x) => dumpster(x, o, rng)); break;
    case 'bed': L((x) => bed(x, o, rng)); break;
    case 'mattress': L((x) => mattress(x, o, rng)); break;
    case 'rug': L((x) => rug(x, o, rng), w + 0.2, dd); break;
    case 'cushions': L((x) => cushions(x, o, rng)); break;
    case 'low_table': L((x) => lowTable(x, o, rng)); break;
    case 'table': L((x) => table(x, o, rng)); break;
    case 'chair': L((x) => chair(x, o, rng)); break;
    case 'sofa': case 'armchair': L((x) => sofa(x, o, rng)); break;
    case 'tv': L((x) => tv(x, o, rng)); break;
    case 'wardrobe': L((x) => wardrobe(x, o, rng)); break;
    case 'shelf': L((x) => shelf(x, o, rng)); break;
    case 'counter': L((x) => counter(x, o, rng)); break;
    case 'fridge': L((x) => fridge(x, o, rng)); break;
    case 'desk': L((x) => desk(x, o, rng)); break;
    case 'office_chair': L((x) => officeChair(x, o, rng)); break;
    case 'cabinet': L((x) => cabinet(x, o, rng)); break;
    case 'workbench': L((x) => workbench(x, o, rng)); break;
    case 'toolchest': L((x) => toolchest(x, o, rng)); break;
    case 'rack': L((x) => rack(x, o, rng)); break;
    case 'forklift': L((x) => forklift(x, o, rng)); break;
    case 'shop_counter': L((x) => shopCounter(x, o, rng)); break;
    case 'shop_shelf': L((x) => shopShelf(x, o, rng)); break;
    case 'bunk': L((x) => bunk(x, o, rng)); break;
    case 'radio_desk': L((x) => radioDesk(x, o, rng)); break;
    case 'cot': L((x) => cot(x, o, rng)); break;
    case 'pump': L((x) => pump(x, o, rng)); break;
    case 'scaffold': H((x) => scaffold(x, o, rng), w, dd); break;
    case 'bags': L((x) => bags(x, o, rng)); break;
    case 'sandpile': L((x) => heap(x, o, rng, ['#a88c62', '#d8c094'])); break;
    case 'gravel': L((x) => heap(x, o, rng, ['#7a766c', '#b0aa9c'])); break;
    case 'wheelbarrow': L((x) => wheelbarrow(x, o, rng)); break;
    case 'mixer': L((x) => mixer(x, o, rng)); break;
    case 'planks': L((x) => planks(x, o, rng)); break;
    case 'lift': L((x) => lift(x, o, rng)); break;
    case 'engine_block': L((x) => engineBlock(x, o, rng)); break;
    case 'sign': L((x) => sign(x, o, rng), 0.3, 0.3); H((x) => signBoard(x, o, rng), 1.7, 0.3); break;
    case 'tentwalls': L((x) => tentwalls(x, o, rng), w, dd, 0.02); H((x) => tentRoof(x, o, rng), w + 0.3, dd + 0.3, 0.02); res.highRoof = true; break;
    case 'laundry': H((x) => laundry(x, o, rng), w, 0.3); break;
    case 'lantern': break;
    case 'fuel_tank': L((x) => fuelTank(x, o, rng), w, dd, 0.05); break;
    case 'haybale': L((x) => haybale(x, o, rng)); break;
    case 'rocks': L((x) => rocks(x, o, rng)); break;
    case 'deco': L((x) => DK.floor[inst.k](x, w, dd, new RNG(inst.v * 977 + inst.k.length * 31 + 7)), w, dd, 0.14); break;
    case 'roofkit': H((x) => DK.roof[inst.k](x, w, dd, new RNG(inst.v * 977 + inst.k.length * 31 + 7)), w, dd, 0.42); res.highRoof = true; break;
    default: L((x) => box(x, 0, 0, w, dd, 0.03, '#888', {}));
  }
  return res;
}
