// Plano del sector para el menú: planta arquitectónica (suelos, muros, puertas y ventanas)
// dibujada directamente de la rejilla física, con los nombres de las zonas y la entrada.
import { GM } from '../world/materials.js';

const GCOL = [];
GCOL[GM.SAND] = [196, 176, 136]; GCOL[GM.DIRT] = [168, 144, 108]; GCOL[GM.GRAVEL] = [150, 140, 124]; GCOL[GM.ASPHALT] = [58, 55, 52];
GCOL[GM.PAVER] = [138, 130, 118]; GCOL[GM.CURB] = [160, 154, 144]; GCOL[GM.SLAB] = [150, 146, 138]; GCOL[GM.TILE] = [214, 200, 174];
GCOL[GM.WOODF] = [176, 140, 98]; GCOL[GM.GRASS] = [112, 122, 70]; GCOL[GM.RUBBLE] = [140, 126, 106]; GCOL[GM.GARAGE] = [140, 138, 130];
GCOL[GM.TERRAZZO] = [222, 210, 186]; GCOL[GM.THRESH] = [200, 190, 170];

export function drawPlan(cv, W, D) {
  const w = cv.width, h = cv.height, x = cv.getContext('2d'), img = x.createImageData(w, h), px = img.data;
  const sx = W.wm / w, sy = W.hm / h;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = W.idx((i + 0.5) * sx, (j + 0.5) * sy); let c = [20, 14, 11];
    if (k >= 0) {
      const top = W.top[k], gap = W.hi[k] > W.lo[k], lo = W.lo[k], f = W.flag[k];
      c = GCOL[W.gmat[k]] || [160, 140, 110];
      if (f & 4) c = [181, 65, 42];
      else if (f & 1) c = [150, 196, 204];
      else if (!gap && top > 2.3) c = [34, 25, 21];
      else if ((gap ? lo : top) > 0.05) { const m = 0.62; c = [c[0] * m, c[1] * m, c[2] * m]; }
      else if (W.bid[k] && gap) { c = [c[0] * 0.98, c[1] * 0.96, c[2] * 0.93]; }
    }
    const o = (j * w + i) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const s = w / W.wm;
  x.save(); x.font = `600 ${Math.round(4 * s + 1)}px 'Barlow Condensed', sans-serif`; x.textBaseline = 'middle';
  const placed = [];
  for (const [t, X, Y] of D.labels || []) { if (t === 'DESPLIEGUE') continue; const tw = x.measureText(t).width, r = [X * s - 3, Y * s - 8, X * s + tw + 3, Y * s + 8]; if (placed.some((q) => r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3])) continue; placed.push(r); x.fillStyle = 'rgba(18,12,10,.66)'; x.fillRect(r[0], r[1], r[2] - r[0], 16); x.fillStyle = '#ecdfc8'; x.fillText(t, X * s, Y * s); }
  // entrada del equipo
  const st = D.start; x.translate(st.x * s, st.y * s); x.fillStyle = '#b5412a'; x.beginPath(); x.moveTo(-9, 0); x.lineTo(5, -7); x.lineTo(5, 7); x.closePath(); x.fill(); x.strokeStyle = '#ecdfc8'; x.lineWidth = 1.5; x.stroke();
  x.restore();
}

// Plano de un territorio: carreteras, caminos, cauces, campos y poblaciones, sin generar una sola celda. s: píxeles por metro
// bare: solo el terreno, sin rótulos, puestos ni entrada
export function drawTerritory(cv, T, s, ox = 0, oy = 0, bare = false) {
  const x = cv.getContext('2d'); x.save(); x.fillStyle = '#b39a72'; x.fillRect(0, 0, cv.width, cv.height); x.translate(ox, oy); x.scale(s, s); x.fillStyle = '#a98f68'; x.fillRect(0, 0, T.size, T.size);
  for (const f of T.fields) { x.fillStyle = '#7f8a52'; x.fillRect(f.r[0], f.r[1], f.r[2] - f.r[0], f.r[3] - f.r[1]); }
  x.lineCap = x.lineJoin = 'round'; for (const w of T.wadis) { x.strokeStyle = '#d3bd8f'; x.lineWidth = w.w * 2; x.beginPath(); for (let y = 0; y <= T.size; y += 8) x.lineTo(T.wadiX(w, y), y); x.stroke(); }
  for (const cls of ['track', 'road']) for (const g of T.segs) if (g.cls === cls) { x.strokeStyle = cls === 'road' ? '#2b2624' : '#8d7350'; x.lineWidth = Math.max(cls === 'road' ? 9 : 4, 1.6 / s); x.beginPath(); x.moveTo(g.ax, g.ay); x.lineTo(g.bx, g.by); x.stroke(); }
  for (const q of T.sites) { const [a, b, c, d] = q.r, y = b + q.ay; x.fillStyle = '#d9c7a4'; x.fillRect(a, b, c - a, d - b); x.fillStyle = '#4a3f38'; const R = q.seed; for (let v = b + 5; v < d - 8; v += 13) for (let u = a + 5; u < c - 8; u += 13) { if (Math.abs(v + 4 - y) < 11) continue; const h = ((Math.imul(R + (u | 0) * 31 + (v | 0) * 17, 2654435761) >>> 0) % 100); if (h < 72) x.fillRect(u, v, 7 + h % 4, 6 + h % 5); } x.fillStyle = '#2b2624'; x.fillRect(a, y - 4.5, c - a, 9); }
  if (bare) { x.restore(); return; }
  for (const p of T.posts.filter((q) => q.kind === 'control')) { x.fillStyle = '#b5412a'; x.beginPath(); x.arc(p.x, p.y, 7, 0, 7); x.fill(); }
  x.restore(); x.save(); x.font = `600 ${Math.max(11, Math.round(18 * s))}px 'Barlow Condensed', sans-serif`; x.textBaseline = 'bottom'; for (const q of T.sites) { const t = q.name.toUpperCase(), X = q.r[0] * s + ox, Y = q.r[1] * s + oy - 2, w = x.measureText(t).width; x.fillStyle = 'rgba(18,12,10,.7)'; x.fillRect(X - 3, Y - 15, w + 6, 16); x.fillStyle = '#ecdfc8'; x.fillText(t, X, Y); }
  x.translate(T.start.x * s + ox - 6, T.start.y * s + oy); x.fillStyle = '#b5412a'; x.beginPath(); x.moveTo(-9, 0); x.lineTo(5, -7); x.lineTo(5, 7); x.closePath(); x.fill(); x.restore();
}
