// Daños visibles de un vehículo, pintados sobre su propia chapa: cada uno lleva una copia de su dibujo y las marcas se funden con
// ella («source-atop»), así que nada puede salirse de la carrocería y todo se mueve, se inclina y se aclara con ella.
import { TPPM } from './paint.js';
import { SM } from '../world/materials.js';
import { RNG, clamp } from '../core/util.js';
const PX = window.PIXI, TAU = Math.PI * 2;
// lunas vistas desde arriba: [x0, x1, media anchura]
const PANE = { technical: { parabrisas: [0.66, 1.0, 0.72], luneta: [-0.6, -0.48, 0.66] }, truck: { parabrisas: [2.02, 2.2, 0.97] }, camioneta: { parabrisas: [0.66, 1.0, 0.72], luneta: [-0.6, -0.48, 0.66] }, coche: { parabrisas: [0.56, 0.94, 0.66], luneta: [-1.12, -0.78, 0.6] } }, HUM = { parabrisas: [0.7, 0.84, 0.9] };
const paneOf = (D, p) => (PANE[D.id] || HUM)[p.name];
const copy = (src) => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; return c; };
// una capa con su lienzo propio. ox: a qué x del vehículo corresponde el centro
export class Skin {
  constructor(sprite, src, ox = 0) { this.sp = sprite; this.src = src; this.ox = ox; this.c = null; }
  begin() { if (!this.c) { this.c = copy(this.src); this.x = this.c.getContext('2d'); this.tex = new PX.Texture(new PX.BaseTexture(this.c)); this.sp.texture = this.tex; } const x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'copy'; x.drawImage(this.src, 0, 0); x.globalCompositeOperation = 'source-atop'; x.setTransform(TPPM, 0, 0, TPPM, this.c.width / 2, this.c.height / 2); x.translate(-this.ox, 0); x.lineCap = 'round'; x.lineJoin = 'round'; return x; }
  end() { this.tex.baseTexture.update(); }
  destroy() { if (this.tex) this.tex.destroy(true); this.c = null; }
}
const blob = (x, r, n, R, j = 0.35) => { x.beginPath(); for (let k = 0; k < n; k++) { const a = k / n * TAU, q = r * (1 - j / 2 + R.next() * j); x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); };
// agujero en chapa: hundimiento, pintura saltada con el acero a la vista y el orificio. flat: aplastado, en un costado visto de canto
export function hole(x, X, Y, R, ang, flat, k = 1) {
  x.save(); x.translate(X, Y); x.rotate(ang); x.scale(1, flat); const r = (0.026 + R.next() * 0.012) * k, g = x.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.6); g.addColorStop(0, 'rgba(12,9,6,.42)'); g.addColorStop(1, 'rgba(12,9,6,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * 2.6, 0, TAU); x.fill();
  x.rotate(R.next() * TAU); x.fillStyle = 'rgba(92,60,38,.75)'; blob(x, r * 1.42, 9, R, 0.5); x.fill(); x.fillStyle = '#a7a59c'; blob(x, r * 1.2, 9, R, 0.5); x.fill(); x.rotate(-ang); x.strokeStyle = 'rgba(240,238,228,.7)'; x.lineWidth = r * 0.22; x.beginPath(); x.arc(0, 0, r * 0.86, 0.2, 2.1); x.stroke(); x.fillStyle = '#0b0a09'; blob(x, r * 0.62, 7, R, 0.3); x.fill(); x.restore();
}
// rebote: surco alargado de metal desnudo, sin orificio
export function graze(x, X, Y, R, ang, flat) {
  const l = 0.09 + R.next() * 0.08, w = 0.014 * (flat < 1 ? 0.8 : 1); x.save(); x.translate(X, Y); x.rotate(ang); for (const [c, s, o] of [['rgba(20,15,10,.45)', 1.9, 0.006], ['#8f8d84', 1, 0], ['rgba(235,232,220,.75)', 0.35, -w * 0.3]]) { x.fillStyle = c; x.beginPath(); x.moveTo(-l, o); x.quadraticCurveTo(-l * 0.1, o - w * s, l * 0.6, o); x.quadraticCurveTo(-l * 0.1, o + w * s, -l, o); x.fill(); } x.restore();
}
// luna blindada: aguanta, con una estrella blanca en cada impacto
function star(x, X, Y, R, flat) { x.save(); x.translate(X, Y); x.scale(flat, 1); const g = x.createRadialGradient(0, 0, 0, 0, 0, 0.09); g.addColorStop(0, 'rgba(235,243,244,.85)'); g.addColorStop(0.35, 'rgba(210,224,226,.4)'); g.addColorStop(1, 'rgba(210,224,226,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 0.09, 0, TAU); x.fill(); x.strokeStyle = 'rgba(236,244,245,.7)'; x.lineWidth = 0.007; const n = 7 + R.int(0, 4); for (let k = 0; k < n; k++) { const a = k / n * TAU + R.next() * 0.5, l = 0.05 + R.next() * 0.1; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.5); x.lineTo(Math.cos(a + 0.15) * l, Math.sin(a + 0.15) * l); x.stroke(); } x.restore(); }
// luna rota: hueco oscuro y dientes de cristal en el marco
function smashed(x, [x0, x1, hw], R) { x.fillStyle = 'rgba(8,10,11,.86)'; x.fillRect(x0, -hw, x1 - x0, hw * 2); const w = x1 - x0; for (let y = -hw; y < hw; y += 0.05 + R.next() * 0.07) for (const s of [0, 1]) { if (R.next() < 0.45) continue; const b = 0.03 + R.next() * 0.05, h = w * (0.06 + R.next() ** 2 * 0.36), X = s ? x1 : x0, d = s ? -1 : 1; x.fillStyle = `rgba(${R.next() < 0.5 ? '150,176,182' : '196,214,216'},${0.35 + R.next() * 0.35})`; x.beginPath(); x.moveTo(X, y); x.lineTo(X, y + b); x.lineTo(X + d * h, y + b * R.next()); x.fill(); } }
// golpe: chapa hundida hacia dentro, pliegues con luz y sombra, y pintura arrastrada en el borde
function dent(x, D, dx, dy, r, R) {
  const ex = D.L / 2 - Math.abs(dx), ey = D.W / 2 - Math.abs(dy), lado = ey < ex, a = lado ? (dy < 0 ? Math.PI / 2 : -Math.PI / 2) : dx < 0 ? 0 : Math.PI, q = r * 0.85; x.save(); x.translate(lado ? dx : Math.sign(dx) * (D.L / 2 - 0.03), lado ? Math.sign(dy || 1) * (D.W / 2 - 0.05) : dy); x.rotate(a); // +x mira hacia dentro
  const g = x.createRadialGradient(0, 0, 0.02, 0, 0, q); g.addColorStop(0, 'rgba(10,8,6,.5)'); g.addColorStop(0.5, 'rgba(10,8,6,.2)'); g.addColorStop(1, 'rgba(10,8,6,0)'); x.save(); x.scale(0.7, 1.1); x.fillStyle = g; x.beginPath(); x.arc(0, 0, q, 0, TAU); x.fill(); x.restore();
  // chapa arrugada: facetas irregulares, unas a la luz y otras en sombra, que se suavizan al alejarse del golpe
  const n = 5 + Math.round(r * 4), ring = (f, j) => Array.from({ length: n + 1 }, (_, k) => { const t = -1.57 + 3.14 * k / n + (k % n ? (R.next() - 0.5) * 0.35 : 0), l = q * f * (1 - j + R.next() * j * 2); return [Math.cos(t) * l * 0.72, Math.sin(t) * l]; }), A = ring(0.4, 0.3), B = ring(0.82, 0.22), O = [0.01, 0];
  const cara = (P, k) => { const e = R.next() * 2 - 1; x.fillStyle = e > 0 ? `rgba(255,250,236,${e * k * 0.75})` : `rgba(9,7,5,${-e * k})`; x.beginPath(); x.moveTo(...P[0]); x.lineTo(...P[1]); x.lineTo(...P[2]); x.fill(); }; for (let k = 0; k < n; k++) { cara([O, A[k], A[k + 1]], 0.42); cara([A[k], B[k], A[k + 1]], 0.2); cara([B[k], B[k + 1], A[k + 1]], 0.15); }
  x.lineWidth = 0.008; for (let k = 1; k < n; k++) if (R.next() < 0.55) { x.strokeStyle = 'rgba(8,6,4,.34)'; x.beginPath(); x.moveTo(A[k][0] * 0.4, A[k][1] * 0.4); x.lineTo(...A[k]); x.stroke(); x.strokeStyle = 'rgba(255,250,236,.22)'; x.beginPath(); x.moveTo(A[k][0] * 0.4 + 0.009, A[k][1] * 0.4 + 0.009); x.lineTo(A[k][0] + 0.009, A[k][1] + 0.009); x.stroke(); }
  for (let k = 0; k < 10 + r * 20; k++) { const y = (R.next() - 0.5) * q * 1.7, d = R.next() ** 2 * 0.1, l = 0.03 + R.next() * 0.1; x.lineWidth = 0.006 + R.next() * 0.01; x.strokeStyle = R.next() < 0.65 ? `rgba(172,169,158,${0.35 + R.next() * 0.45})` : 'rgba(84,54,34,.55)'; x.beginPath(); x.moveTo(d, y - l / 2); x.lineTo(d + (R.next() - 0.5) * 0.02, y + l / 2); x.stroke(); } x.restore();
}
const soot = (x, D, R, k) => { for (let i = 0; i < 9; i++) { const X = i < 4 ? D.L * (0.18 + R.next() * 0.28) : (R.next() - 0.5) * D.L, Y = (R.next() - 0.5) * D.W, r = 0.35 + R.next() * 0.7, g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(14,12,10,${0.62 * k})`); g.addColorStop(1, 'rgba(14,12,10,0)'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); } };
// S: { base, roof, doors: [Skin | null] }. Todo sale de los datos del vehículo: al volver a verlo se pinta igual
export function paintMarks(S, v) {
  const D = v.def, H = v.holes || [], burn = v.dead ? 1 : v.fire > 0.4 ? 0.55 : 0, R0 = (a, b) => new RNG(((a * 977 | 0) * 73856093 ^ (b * 977 | 0) * 19349663) >>> 0), any = { base: burn || v.dents.length > 0, roof: burn > 0, doors: {} }, todo = [];
  D.panels.forEach((p, i) => { if (p.m === SM.GLASS && v.wear[i] > 0.5) { if (p.door !== undefined) (any.doors[p.door] = any.doors[p.door] || []).push({ rota: 1 }); else if (paneOf(D, p)) { any.roof = true; todo.push(['luna', paneOf(D, p), i]); } } });
  for (const h of H) { const [lx, ly, pi, rico] = h, p = D.panels[pi]; let q = null, R = R0(lx, ly);
    if (p && p.turret !== undefined) continue; if (p && p.door !== undefined && !D.doors[p.door].drop) { const E = D.doors[p.door]; (any.doors[p.door] = any.doors[p.door] || []).push({ s: Math.hypot(lx - E.hinge[0], ly - E.hinge[1]), R, rico, g: p.m === SM.BGLASS }); continue; }
    if (p && p.m === SM.GLASS) continue; if (p && p.m === SM.BGLASS) { const w = paneOf(D, p); if (w) { any.roof = true; todo.push(['estrella', (w[0] + w[1]) / 2, clamp(ly, -w[2] + 0.05, w[2] - 0.05), R]); } continue; }
    if (p && p.flat) { if (p.z < 0.9) continue; q = [p.name === 'techo' ? 'roof' : 'base', lx, ly, 0, 1]; }
    else { const side = p ? Math.abs(p.a[1] - p.b[1]) < 0.05 : D.W / 2 - Math.abs(ly) < D.L / 2 - Math.abs(lx); if (side) { if (Math.abs(ly) < D.W / 2 - 0.3) continue; q = ['base', lx, Math.sign(ly) * (D.W / 2 - 0.05 - R.next() * 0.035), 0, 0.55]; } else { if (Math.abs(lx) < D.L / 2 - 0.3) continue; q = ['base', Math.sign(lx) * (D.L / 2 - 0.055 - R.next() * 0.03), ly, Math.PI / 2, 0.55]; } }
    any[q[0]] = true; todo.push(['bala', q, R, rico]); }
  const X = {}; for (const k of ['base', 'roof']) if (any[k] || S[k].c) X[k] = S[k].begin();
  if (burn) { soot(X.base, D, R0(1, D.L), burn); soot(X.roof, D, R0(2, D.L), burn); } if (X.base) for (const [a, b, r] of v.dents) dent(X.base, D, a, b, r, R0(a, b));
  for (const t of todo) if (t[0] === 'luna') smashed(X.roof, t[1], R0(t[2], 3)); for (const t of todo) { if (t[0] === 'estrella') star(X.roof, t[1], t[2], t[3], 0.6); if (t[0] === 'bala') { const [k, x, y, a, f] = t[1]; if (t[3]) graze(X[k], x, y, t[2], f < 1 ? a : t[2].next() * TAU, f); else hole(X[k], x, y, t[2], a, f); } }
  for (const k in X) S[k].end();
  S.doors.forEach((s, i) => { const L = any.doors[i]; if (!s || (!L && !s.c)) return; const x = s.begin(), w = D.doors[i].len, t = D.body.armor ? 0.15 : 0.09; for (const q of L || []) { if (q.rota) { x.fillStyle = 'rgba(7,9,10,.85)'; x.fillRect(-w * 0.3, -t * 0.22, w * 0.66, t * 0.44); continue; } const X2 = clamp(q.s, 0.05, w - 0.04) - w / 2; if (q.g) star(x, X2, 0, q.R, 1); else if (q.rico) graze(x, X2, t * 0.12, q.R, 0, 0.6); else hole(x, X2, (q.R.next() - 0.5) * t * 0.3, q.R, 0, 0.7, 0.8); } s.end(); });
}
