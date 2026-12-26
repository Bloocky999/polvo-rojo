// La señal del perro en pantalla. A la vista: unas puntas que salen de su morro hacia lo que ha encontrado, con un dibujo pequeño de lo que es. Fuera de
// la pantalla: una huella en el borde, por donde está él, con la misma punta y el mismo dibujo. Los colores son los del olfato (scent.js).
const COL = { foe: '242,176,72', mine: '184,142,255', hurt: '236,84,70', door: '104,206,184', doc: '236,232,214', gun: '255,246,214', arm: '255,246,214', '': '236,232,214' };
const DRAW = {
  foe(x) { x.beginPath(); x.arc(0, -3.6, 3.1, 0, 7); x.fill(); x.beginPath(); x.moveTo(-6, 7); x.quadraticCurveTo(-6, 0.6, 0, 0.6); x.quadraticCurveTo(6, 0.6, 6, 7); x.closePath(); x.fill(); },
  mine(x) { x.beginPath(); x.arc(0, 1, 4.6, 0, 7); x.fill(); x.lineWidth = 1.8; x.beginPath(); for (const a of [-2.4, -1.57, -0.74]) { x.moveTo(Math.cos(a) * 5.6, 1 + Math.sin(a) * 5.6); x.lineTo(Math.cos(a) * 8.4, 1 + Math.sin(a) * 8.4); } x.stroke(); },
  hurt(x) { x.fillRect(-2, -6.5, 4, 13); x.fillRect(-6.5, -2, 13, 4); },
  door(x) { x.lineWidth = 1.8; x.strokeRect(-4.5, -7, 9, 14); x.beginPath(); x.arc(2, 0.6, 1.2, 0, 7); x.fill(); },
  doc(x) { x.beginPath(); x.moveTo(-5, -7); x.lineTo(2, -7); x.lineTo(5, -4); x.lineTo(5, 7); x.lineTo(-5, 7); x.closePath(); x.fill(); },
  gun(x) { for (const d of [-4.6, 0, 4.6]) { x.beginPath(); x.moveTo(d - 1.6, 6); x.lineTo(d - 1.6, -2.6); x.quadraticCurveTo(d - 1.2, -5.6, d, -7); x.quadraticCurveTo(d + 1.2, -5.6, d + 1.6, -2.6); x.lineTo(d + 1.6, 6); x.closePath(); x.fill(); } },
  arm(x) { x.beginPath(); x.moveTo(-9, -1); x.lineTo(9, -1); x.lineTo(9, 1); x.lineTo(2, 1.4); x.lineTo(3.4, 6); x.lineTo(0.6, 6); x.lineTo(-1, 1.6); x.lineTo(-4, 1.8); x.lineTo(-9, 4); x.closePath(); x.fill(); },
  '': (x) => { x.beginPath(); x.ellipse(0, 3, 3.9, 3.2, 0, 0, 7); x.fill(); for (const [a, b] of [[-5, -1.6], [-1.9, -4.6], [1.9, -4.6], [5, -1.6]]) { x.beginPath(); x.ellipse(a, b, 1.6, 2.2, a * 0.06, 0, 7); x.fill(); } } };
const glyph = (x, k, s = 1) => { x.save(); x.scale(s, s); (DRAW[k] || DRAW[''])(x); x.restore(); };
const chev = (x, w) => { x.beginPath(); x.moveTo(-w * 0.55, -w); x.lineTo(w * 0.4, 0); x.lineTo(-w * 0.55, w); x.stroke(); };
export function drawSigns(x, R, g, a) {
  const S = g.k9 && g.k9.signal; if (!S || !S.L.size) return; const t = g.time, W = innerWidth, H = innerHeight, ppm = R.view0.ppm; x.save(); x.lineCap = x.lineJoin = 'round';
  for (const s of S.L.values()) {
    const d = s.d, al = Math.min(1, (t - s.t0) * 6, (s.end - t) / 1.6) * (d === a ? 0.6 : 0.95), c = COL[s.k] || COL['']; if (al <= 0.02) continue; const [sx, sy] = R.toScreen(d._dx ?? d.x, d._dy ?? d.y), off = sx < 20 || sy < 20 || sx > W - 20 || sy > H - 20, fresh = Math.max(0, 1 - (t - s.t) / 0.45), ca = Math.cos(s.an), sa = Math.sin(s.an);
    const ink = (f) => { x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 4; x.strokeStyle = x.fillStyle = `rgba(${c},${f.toFixed(3)})`; };
    if (!off) { for (let i = 0; i < 3; i++) { const u = ((t * 0.9 + i / 3) % 1), r = (0.95 + u * 1.25) * ppm; x.save(); x.translate(sx + ca * r, sy + sa * r); x.rotate(s.an); ink(al * Math.sin(u * Math.PI)); x.lineWidth = 2.4; chev(x, 6 + fresh * 3); x.restore(); } const r = 2.75 * ppm; x.save(); x.translate(sx + ca * r, sy + sa * r); ink(al); glyph(x, s.k, 1.15 + fresh * 0.5); x.restore(); continue; }
    const cx = W / 2, cy = H / 2, an = Math.atan2(sy - cy, sx - cx), m = 46, k = Math.min((W / 2 - m) / Math.abs(Math.cos(an) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(an) || 1e-6)), ex = cx + Math.cos(an) * k, ey = cy + Math.sin(an) * k; x.save(); x.translate(ex, ey); ink(al); glyph(x, '', 1.5 + fresh * 0.6); if (s.k) { x.save(); x.translate(0, -21); glyph(x, s.k, 0.95); x.restore(); } x.rotate(an); x.translate(19, 0); x.lineWidth = 2; chev(x, 5); x.restore();
  } x.restore();
}
