// Por dónde se puede entrar en un barrio generado: a pie por la avenida, en Humvee por el extremo de una calle, en helicóptero donde quepa el
// rotor o en paracaídas donde haya sitio para caer. Sale solo del plano (mundo y semilla), así que es igual en el menú y en todas las máquinas.
// Todo se mide en una rejilla de un metro: distancia a lo alto (muros, árboles, postes) y a qué partes se llega andando desde la avenida.
const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
const hyp = Math.hypot, side = (x, y, W) => { const u = x / W.wm - 0.5, v = y / W.hm - 0.5; return Math.abs(u) > Math.abs(v) ? (u > 0 ? 'este' : 'oeste') : v > 0 ? 'sur' : 'norte'; };
const where = (x, y, W) => { const u = x / W.wm, v = y / W.hm, a = v < 0.36 ? 'norte' : v > 0.64 ? 'sur' : '', b = u > 0.62 ? 'este' : u < 0.38 ? 'oeste' : ''; return a && b ? (a === 'norte' ? 'nor' : 'sur') + (b === 'este' ? 'este' : 'oeste') : a || b || 'centro'; };
function survey(W, road) {
  const w = Math.floor(W.wm), h = Math.floor(W.hm), n = w * h, tall = new Uint8Array(n), hard = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0, s = 0; W.rect(x, y, x + 0.99, y + 0.99, (i) => { if (W.bid[i] || W.top[i] > 1 || W.hi[i] > W.lo[i]) t = 1; if (W.bid[i] || W.top[i] > 0.3) s = 1; }); tall[y * w + x] = t; hard[y * w + x] = s; }
  const field = (M) => { const D = new Float32Array(n).fill(1e6); for (let i = 0; i < n; i++) if (M[i]) D[i] = 0; const lo = [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.414], [1, -1, 1.414]], pass = (X, Y, k) => { const i = Y * w + X; for (const [dx, dy, c] of lo) { const a = X + dx * k, b = Y + dy * k; if (a >= 0 && b >= 0 && a < w && b < h && D[b * w + a] + c < D[i]) D[i] = D[b * w + a] + c; } }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) pass(x, y, 1); for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) pass(x, y, -1); return D; };
  const reach = new Uint8Array(n), Q = [Math.floor(road.y) * w + Math.min(w - 1, Math.floor(road.x))]; reach[Q[0]] = 1; while (Q.length) { const i = Q.pop(), X = i % w, Y = (i / w) | 0; for (const [dx, dy] of N8) { const a = X + dx, b = Y + dy; if (a < 0 || b < 0 || a >= w || b >= h) continue; const j = b * w + a; if (!reach[j] && !hard[j] && !(dx && dy && (hard[Y * w + a] || hard[b * w + X]))) { reach[j] = 1; Q.push(j); } } }
  return { w, h, T: field(tall), H: field(hard), reach };
}
export const KINDS = {
  pie: { n: 'A pie', i: 'pie', s: 'Nadie os oye llegar. El camino más largo' },
  hum: { n: 'Humvee', i: 'jeep', s: 'Os deja a la entrada del barrio. El motor se oye a dos manzanas' },
  helo: { n: 'Black Hawk', i: 'helo', s: 'Aterriza lejos de las casas y se va. Medio barrio sabrá que habéis llegado' },
  par: { n: 'Paracaídas', i: 'para', s: 'En silencio y por donde nadie mira. Tú eliges dónde caer, pero no a quién tendrás cerca' },
};
// [{ id, k: 'pie' | 'hum' | 'helo' | 'par', n, x, y, dir, … }]: x, y es donde se pone el pie en el suelo
export function entries(W, D) {
  const road = D.road || (D.road = Object.assign({}, D.start)), S = survey(W, road), { w, h, T, H, reach } = S, at = (A, x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : A[Math.floor(y) * w + Math.floor(x)]), out = [{ id: 'pie', k: 'pie', n: 'A pie, por la avenida', x: road.x, y: road.y, dir: road.dir }], cx = w / 2, cy = h / 2;
  // ---- vehículo: un pasillo recto y despejado desde el borde, lo más ancho posible y por una calle
  const clear = (x0, y0, x1, y1) => { let ok = true; W.rect(Math.max(0, x0), Math.max(0, y0), x1, y1, (i) => { if (ok && (W.bid[i] || W.top[i] > 0.3)) ok = false; }); return ok; }, IN = D.town ? 27 : 23, HW = 1.75, out0 = (x, y) => { const T = D.town; return T ? Math.hypot(Math.max(T[0] - x, 0, x - T[2]), Math.max(T[1] - y, 0, y - T[3])) : 0; };
  for (const e of ['e', 'w', 'n', 's']) {
    const vert = e === 'n' || e === 's', len = vert ? w : h; let b = null; if (e === 'e') { const y = road.y; b = { u: y }; } else for (let u = 6; u < len - 6; u += 0.5) { const q = (d0, d1, m) => (e === 'w' ? clear(d0, u - m, d1, u + m) : e === 'n' ? clear(u - m, d0, u + m, d1) : clear(u - m, h - d1, u + m, h - d0)); if (!q(0, IN + 4, HW)) continue; let m = HW; while (m < 6 && q(0, IN + 4, m + 0.5)) m += 0.5; const [x, y] = e === 'w' ? [IN, u] : e === 'n' ? [u, IN] : [u, h - IN]; if (!at(reach, x, y)) continue; const on = (a, b) => { const i = W.idx(a, b); return i >= 0 && W.gmat[i] === 1 && W.gvar[i] >= 8; }, s = (D.town && on(x, y) && on(e === 'w' ? 4 : x, e === 'n' ? 4 : e === 's' ? h - 4 : y) ? 30 : 0) + Math.min(m, 4.5) * 3 - (vert ? hyp(x - cx * 0.9, 0) * 0.03 : Math.abs(u - road.y) * 0.06); if (!b || s > b.s) b = { u, s }; }
    if (!b) continue; const [x, y, dir, vx, vy] = e === 'e' ? [D.town ? w - 30 : w - 15, b.u, Math.PI, w + 16, b.u] : e === 'w' ? [IN, b.u, 0, -15, b.u] : e === 'n' ? [b.u, IN, Math.PI / 2, b.u, -15] : [b.u, h - IN, -Math.PI / 2, b.u, h + 15]; out.push({ id: 'hum_' + e, k: 'hum', n: 'Humvee, por el ' + { e: 'este', w: 'oeste', n: 'norte', s: 'sur' }[e], x, y, dir, from: [vx, vy] });
  }
  const lado = (x, y) => { const T = D.town, d = [T[0] - x, x - T[2], T[1] - y, y - T[3]]; return d.indexOf(Math.max(...d)); };
  // ---- helicóptero: el rotor mide 16,4 m. Nada alto a menos de 9 y suelo llano debajo; cuanto más lejos de la avenida y del centro, mejor
  { const L = []; for (let y = 10; y < h - 10; y += 2) for (let x = 10; x < w - 10; x += 2) if (at(T, x, y) >= 9 && at(H, x, y) >= 3.2 && at(reach, x, y) && (!D.town || out0(x, y) >= 14)) L.push({ x, y, s: (D.pads && D.pads.some((p) => hyp(p.x - x, p.y - y) < 4) ? 14 : 0) + Math.min(6, at(T, x, y) - 9) + out0(x, y) * 0.5 + hyp(x - road.x, (y - road.y) * 1.3) * (D.town ? 0.12 : 0.5) + hyp(x - cx, y - cy) * (D.town ? 0.12 : 0.5) + Math.min(6, at(H, x, y)) });
    L.sort((a, b) => b.s - a.s); const P = []; for (const q of L) if (P.length < 3 && (!D.town || P.every((p) => lado(p.x, p.y) !== lado(q.x, q.y))) && P.every((p) => hyp(p.x - q.x, p.y - q.y) > 46) && hyp(q.x - road.x, q.y - road.y) > 26) P.push(q);
    P.forEach((q, i) => { const E = q.x, O = w - q.x, N = q.y, SS = h - q.y, m = Math.min(E, O, N, SS), dir = m === O ? Math.PI : m === E ? 0 : m === N ? Math.PI / 2 : -Math.PI / 2; out.push({ id: 'helo_' + i, k: 'helo', n: 'Black Hawk, al ' + where(q.x, q.y, W), x: q.x, y: q.y, dir }); }); }
  // ---- paracaídas: donde más suelo libre haya alrededor
  { const L = []; for (let y = 14; y < h - 14; y += 3) for (let x = 14; x < w - 14; x += 3) { if (at(H, x, y) < 2.5 || !at(reach, x, y) || (D.town && out0(x, y) < 13)) continue; let f = 0, n = 0; for (let b = -15; b <= 15; b += 3) for (let a = -15; a <= 15; a += 3) { if (hyp(a, b) > 15) continue; n++; if (at(T, x + a, y + b) >= 1.6 && at(reach, x + a, y + b)) f++; } L.push({ x, y, s: f / n * 10 + hyp(x - road.x, y - road.y) * 0.022 + hyp(x - cx, y - cy) * 0.012 }); }
    L.sort((a, b) => b.s - a.s); const P = [], hel = out.filter((e) => e.k === 'helo'); for (const q of L) if (P.length < 2 && (!D.town || P.every((p) => lado(p.x, p.y) !== lado(q.x, q.y))) && P.every((p) => hyp(p.x - q.x, p.y - q.y) > 62) && hel.every((p) => hyp(p.x - q.x, p.y - q.y) > 24)) P.push(q);
    P.forEach((q, i) => out.push({ id: 'par_' + i, k: 'par', n: 'Paracaídas, al ' + where(q.x, q.y, W), x: q.x, y: q.y, dir: Math.atan2(cy - q.y, cx - q.x), r: 15 })); }
  D.survey = S; return out;
}
export const pickEntry = (L, id) => L.find((e) => e.id === id) || L.find((e) => id && e.k === String(id).split('_')[0]) || L[0];
