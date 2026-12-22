// Dónde mina la milicia las carreteras: unos pocos tramos cerca de lo que quiere proteger, nunca junto a la base propia ni a las
// salidas del mapa. Son parte de la guerra: se guardan con ella, y las que se quitan no vuelven a aparecer.
import { RNG } from '../core/util.js';
const hyp = Math.hypot, N = { recluta: 3, veterano: 5, elite: 7 }, VAL = { base: 3, depot: 3, comms: 2.4, fort: 2.2, control: 2.2, town: 1.4, industry: 1.4, village: 1, obs: 0.6, trench: 1.6, nest: 0.8, dugin: 1.8, pit: 0.8, redoubt: 2.6, block: 1.6 };
export function layMines(w, n = N[w.diff] ?? 5) {
  const T = w.T, R = new RNG((w.seed ^ 0x41c64e6d) >>> 0), L = [], C = []; if (!T.segs) return (w.mines = []);
  const gap = (i, x, y) => hyp(Math.max(i.r[0] - x, 0, x - i.r[2]), Math.max(i.r[1] - y, 0, y - i.r[3]));
  for (const s of T.segs) { const t = 0.5, x = s.ax + (s.bx - s.ax) * t, y = s.ay + (s.by - s.ay) * t; let b = 0, ok = hyp(x - T.exits.e.x, y - T.exits.e.y) > 190 && hyp(x - T.exits.w.x, y - T.exits.w.y) > 130; for (const i of w.insts) { const d = gap(i, x, y); if (d < 34 || (i.side === 0 && d < 170)) { ok = false; break; } if (i.side === 1 && d < 230) b = Math.max(b, (VAL[i.kind] || 1) * (1 - d / 330)); } if (ok && b) C.push([b * (s.cls === 'road' ? 1.25 : 1) + R.next() * 1.6, x, y, s]); }
  C.sort((a, b) => b[0] - a[0]); const used = []; let id = 1; for (const [, x, y, s] of C) { if (used.length >= n) break; if (used.some((u) => hyp(u[0] - x, u[1] - y) < 170)) continue; used.push([x, y]); const h = Math.atan2(s.by - s.ay, s.bx - s.ax), c = Math.cos(h), q = Math.sin(h), m = s.cls === 'road' ? 3 + R.int(0, 1) : 2, hw = s.hw - 1.1; for (let k = 0; k < m; k++) { const a = (k - (m - 1) / 2) * 3.4 + R.range(-0.8, 0.8), o = (k % 2 ? -1 : 1) * R.range(0.35, 1) * hw; L.push({ id: id++, c: used.length, x: +(x + c * a - q * o).toFixed(2), y: +(y + q * a + c * o).toFixed(2), st: 0 }); } }
  return (w.mines = L);
}
// tramos que aún tienen minas: [{ c, x, y, n }]
export function fields(w) { const M = new Map(); for (const m of w.mines || []) if (m.st < 2) { const q = M.get(m.c) || { c: m.c, x: 0, y: 0, n: 0 }; q.x += m.x; q.y += m.y; q.n++; M.set(m.c, q); } return [...M.values()].map((q) => ({ c: q.c, n: q.n, x: q.x / q.n, y: q.y / q.n })); }
