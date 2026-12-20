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
