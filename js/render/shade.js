// Sombra de quien pisa el suelo: su cuerpo en 3D proyectado según el sol. Cada personaje se describe con volúmenes a su medida —el casco con su
// visera y los auriculares, el pañuelo con la punta colgando, el chaleco con los cargadores delante, la mochila que lleve, los tubos a la espalda, las
// dos piernas en el punto de la zancada y el arma que empuña, pieza a pieza— y cada uno cae a «sol × altura» de su sitio, estirado en la dirección de
// la luz lo que le toca. Por eso la silueta es la suya: camina, se agacha, apunta y se tiende con él. El borde es nítido en los pies y se difumina
// hacia la cabeza, como una sombra de verdad.
// No se pinta de negro: va a una capa aparte que dice cuánto sol se quita (rojo) y cuánto roza el suelo (azul), y cada píxel se queda con el
// mayor. La composición le resta ese sol al que ya había, así que dentro de la sombra de una casa no se nota y en el borde sigue la que cae al
// sol: las dos se funden solas, sin aparecer ni desaparecer.
import { foot } from './motion.js';
export const MAXB = 30, SUN = 0xff0000, AO = 0x0000ff, TALL = 2.5, land = { w: null }; // TALL: a qué altura equivale el verde a tope · land: el mundo que se dibuja // MAXB: mezcla «el mayor de los dos», la registra el Renderer
const HEAD = 0, NECK = 1, PEL = 2, SC = 0.84, C = Math.cos, S = Math.sin; // SC: a qué escala se dibuja un cuerpo tendido (Rig, LIE)
const Q = Array.from({ length: 15 }, () => ({ x: 0, y: 0, z: 0 })), set = (p, x, y, z) => { p.x = x; p.y = y; p.z = z; return p; };
// Volúmenes: V = [[bola, bola…]…], bola = [x, y, z, radio, 1 si es un disco tumbado], en metros respecto a los pies. Lo que envuelve a sus bolas es
// una sola silueta convexa. El contorno se saca preguntando, en cada dirección, qué bola llega más lejos: sale ya ordenado y sin comparar puntos.
// el contorno siempre es convexo: se rellena en abanico, sin pasar por el triangulador general, que con una docena de personas a la vista se nota
{ const P = window.PIXI && window.PIXI.graphicsUtils && window.PIXI.graphicsUtils.buildPoly; if (P && !P.fan) { const was = P.triangulate; P.fan = 1; P.triangulate = (d, G) => { const p = d.points; if (!d.shape.fan || (d.holes && d.holes.length)) { was(d, G); return; } const V = G.points, I = G.indices, o = V.length / 2, n = p.length / 2; for (let i = 0; i < p.length; i++) V.push(p[i]); for (let i = 1; i + 1 < n; i++) I.push(o, o + i, o + i + 1); }; } }
const FAN = (g, p) => { const s = new window.PIXI.Polygon(p); s.closeStroke = true; s.fan = 1; g.drawShape(s); };
const N = 18, OU = new Float64Array(N), OV = new Float64Array(N), SU = new Float64Array(N), SV = new Float64Array(N), SH = new Float64Array(N), poly = new Array(N * 2);
// De día el verde guarda hasta qué altura llega el cuerpo que hace cada punto de sombra. Con eso, encima de un murete solo cae lo que sobresale por
// arriba (el sombreador mira la sombra desplazada lo que mide el murete y descarta lo que quede más bajo). Solo hace falta si hay algo así cerca
function ledge(x, y, sx, sy) { const W = land.w; if (!W || !W.top) return true; const l = Math.hypot(sx, sy) * 1.85 + 0.4, d = Math.hypot(sx, sy) || 1, ux = sx / d, uy = sy / d; for (let t = -0.8; t < l; t += 0.22) for (let q = -0.5; q < 0.6; q += 0.25) { const i = W.idx(x + ux * t - uy * q, y + uy * t + ux * q); if (i >= 0 && W.top[i] > 0.18 && W.top[i] < 1.95) return true; } return false; }
const mixp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t, t < 0.5 ? a[4] : b[4]];
export function volShadow(g, V, sd, sun, soft = 1, col = SUN) {
  g.clear(); const m0 = Math.hypot(sd[0], sd[1]), m = Math.min(1.9, m0), ex = sd[0] / (m0 || 1), ey = sd[1] / (m0 || 1), sx = ex * m, sy = ey * m, st = Math.sqrt(1 + m * m), night = soft > 1;
  // dirección i: hasta dónde llega una bola de radio 1 (h) y en qué punto (u, v); y lo mismo para un disco, que no se estira
  for (let i = 0; i < N; i++) { const a = i / N * 6.28319, c = C(a), s = S(a), h = Math.hypot(st * c, s), u = st * st * c / h, v = s / h; OU[i] = c * ex - s * ey; OV[i] = c * ey + s * ex; SH[i] = h; SU[i] = u * ex - v * ey; SV[i] = u * ey + v * ex; }
  if (col === SUN && V.ao) { g.beginFill(AO, V.ao.a); for (const L of V.ao.L) { for (let i = 0; i < N; i++) { let b = -1e9, X = 0, Y = 0; for (const p of L) { const d = p[0] * OU[i] + p[1] * OV[i] + p[3]; if (d > b) { b = d; X = p[0] + OU[i] * p[3]; Y = p[1] + OV[i] * p[3]; } } poly[i * 2] = X; poly[i * 2 + 1] = Y; } FAN(g, poly.slice()); } g.endFill(); }
  if (sun < 0.04) return; const PW = night ? [1.5, 1.05, 0.6, 0.15, -0.3] : [1.25, 0.45, -0.2], PA = night ? [0.14, 0.34, 0.58, 0.8, 1] : [0.24, 0.6, 1], w0 = night ? 0.012 * soft : 0.004, w1 = night ? 0.0195 * soft : 0.0085;
  for (let k = 0; k < PW.length; k++) { const W = PW[k]; g.beginFill(col, PA[k] * sun);
    for (const L of V) { for (let i = 0; i < N; i++) { let b = -1e9, X = 0, Y = 0; const ou = OU[i], ov = OV[i], h = SH[i]; for (const p of L) { const z = p[2], x = p[0] + sx * z, y = p[1] + sy * z, r = Math.max(0.005, p[3] + W * (w0 + z * w1)), f = p[4], d = x * ou + y * ov + r * (f ? 1 : h); if (d > b) { b = d; if (f) { X = x + ou * r; Y = y + ov * r; } else { X = x + SU[i] * r; Y = y + SV[i] * r; } } } poly[i * 2] = X; poly[i * 2 + 1] = Y; } FAN(g, poly.slice()); }
    g.endFill(); }
  if (col !== SUN || night || !ledge(g.position.x, g.position.y, sx, sy)) return;
  for (const L of V) { let lo = 9, hi = 0; for (const p of L) { lo = Math.min(lo, p[2]); hi = Math.max(hi, p[2]); } const n = L.length === 2 ? Math.max(1, Math.ceil((hi - lo) / 0.12)) : 1; // un miembro va por tramos: la rodilla no está a la altura de la cadera
    for (let q = 0; q < n; q++) { const T = n > 1 ? [mixp(L[0], L[1], q / n), mixp(L[0], L[1], (q + 1) / n)] : L, z = n > 1 ? Math.max(T[0][2], T[1][2]) + Math.min(T[0][3], T[1][3]) * 0.5 : hi + 0.03;
      for (let i = 0; i < N; i++) { let b = -1e9, X = 0, Y = 0; const ou = OU[i], ov = OV[i], h = SH[i]; for (const p of T) { const x = p[0] + sx * p[2], y = p[1] + sy * p[2], r = Math.max(0.005, p[3] + 1.4 * (w0 + p[2] * w1)), f = p[4], d = x * ou + y * ov + r * (f ? 1 : h); if (d > b) { b = d; if (f) { X = x + ou * r; Y = y + ov * r; } else { X = x + SU[i] * r; Y = y + SV[i] * r; } } } poly[i * 2] = X; poly[i * 2 + 1] = Y; }
      g.beginFill(0x00ff00, Math.min(1, z / TALL)); FAN(g, poly.slice()); g.endFill(); } }
}
// las 15 articulaciones de alguien de pie, sentado o agachado
export function stand(R) {
  const U = R.upper, c = C(U.rotation), s = S(U.rotation), ux = U.x / 100, uy = U.y / 100, sit = R.seat, h = sit ? 0.56 : 1 - 0.33 * R.crouch, cl = C(R.legAng), sl = S(R.legAng), A = sit ? 0 : (R.amp || 0) / 100, dc = C(R.stepDir || 0), ds = S(R.stepDir || 0), mv = Math.min(1, A * 7);
  const L = (p, x, y, z) => set(p, ux + (x * c - y * s) / 100, uy + (x * s + y * c) / 100, z * h), F = (p, x, y, z) => set(p, x * cl - y * sl, x * sl + y * cl, z);
  L(Q[HEAD], R.head.x, R.head.y, 1.66); L(Q[NECK], 0, 0, 1.45); set(Q[PEL], ux * 0.3, uy * 0.3, sit ? 0.12 : 0.92 * h); L(Q[3], 0, -18, 1.4); L(Q[4], 0, 18, 1.4);
  const H = R.hands || [[16, 10], [22, -8]]; L(Q[7], H[1][0], H[1][1], 1.2); L(Q[8], H[0][0], H[0][1], 1.2); for (const [e, a, b, sd] of [[5, 3, 7, -1], [6, 4, 8, 1]]) { const p = Q[a], q = Q[b]; set(Q[e], (p.x + q.x) / 2 - sd * s * 0.09, (p.y + q.y) / 2 + sd * c * 0.09, (p.z + q.z) / 2 - 0.19 * h); }
  for (const [hp, kn, ft, sd] of [[9, 11, 13, -1], [10, 12, 14, 1]]) { const [q, up] = foot((R.ph || 0) / 6.28318 + (sd > 0 ? 0.5 : 0), R.run || 0), w = q * A * dc, o = q * A * ds * 0.7, l = up * mv, k = R.crouch; F(Q[hp], 0, sd * 0.09, sit ? 0.12 : 0.88 * h); F(Q[ft], sit ? 0.7 : w - k * 0.05, sd * (0.115 + k * 0.03) + o, 0.05 + l * (0.12 + 0.14 * (R.run || 0))); F(Q[kn], sit ? 0.36 : w * 0.5 + k * 0.2 + l * 0.17 + 0.02, sd * (0.115 + k * 0.05) + o * 0.5, sit ? 0.3 : (0.48 + l * 0.08) * h); }
  return Q;
}
// lo que tiene cada arma además del cañón: culata, empuñadura, guardamanos y lo que asoma por arriba y por abajo (cm a lo largo, cm de alto)
const AK = /^(akm|ak74|rpk)$/, OUT = [];
function gunVol(id, G, on) {
  const L = G.len, r = (a, za, ra, b, zb, rb = ra) => OUT.push([on(a, za, ra), on(b, zb, rb)]);
  if (G.pistol) { r(21, 0, 0.018, 41, 0, 0.016); r(23, -1, 0.017, 20, -11, 0.02); return; }
  if (id === 'rpg') { OUT.push([on(-2, 0, 0.056), on(7, 0, 0.026)]); r(6, 0, 0.026, 92, 0, 0.026); r(27, 0, 0.038, 52, 0, 0.038); r(57, -3, 0.016, 56, -14, 0.018); r(66, -3, 0.016, 64, -15, 0.018); r(61, 7, 0.018, 67, 8, 0.02); r(90, 0, 0.016, 102, 0, 0.016); OUT.push([on(100, 0, 0.03), on(107, 0, 0.044), on(121, 0, 0.008)]); return; }
  if (id === 'at4') { r(-32, 0, 0.044, 70, 0, 0.044); r(-34, 0, 0.052, -29, 0, 0.044); r(66, 0, 0.052, 71, 0, 0.052); r(41, -5, 0.018, 39, -13, 0.018); return; }
  const g = G.grip[0], mg = G.mag[0] + 3, by = L * 0.62;
  if (id === 'svd') { r(1, -4, 0.022, 1, 1, 0.018); r(1, 1, 0.014, g - 2, 0, 0.018); r(1, -5, 0.013, g, -5, 0.014); } else if (/pkm|m249/.test(id)) { r(0, 2, 0.02, 0, -8, 0.018); r(0, 1, 0.022, 20, 0, 0.026); r(1, -7, 0.012, 15, -3, 0.012); } else { r(0, 1, 0.018, 0, -8, 0.018); r(0, -2, 0.024, 18, 0, 0.02); }
  r(g - 2, 0, 0.03, by * 0.72, 0, 0.03); r(by * 0.7, 0, 0.027, by, 0.4, 0.024); r(by, 0.6, 0.011, L, 0.6, 0.0105); r(L - 4, 0.6, 0.015, L, 0.6, 0.015); r(g + 1, -3, 0.017, g - 3, -12, 0.018);
  if (G.box) { OUT.push([on(mg - 6, -4, 0.02), on(mg + 7, -4, 0.02), on(mg + 7, -15, 0.02), on(mg - 6, -15, 0.02)]); for (const s of [-1, 1]) r(by + 4, -1, 0.009, by - 16, -6, 0.009, s); }
  else if (AK.test(id)) { const l = id === 'rpk' ? 1.35 : 1; r(mg, -3, 0.022, mg + 3, -12 * l, 0.022); r(mg + 3, -12 * l, 0.022, mg + 9 * l, -20 * l, 0.02); r(L - 8, 1, 0.01, L - 8, 6, 0.008); r(by, 3, 0.011, L * 0.8, 2, 0.01); }
  else if (id === 'm1014') r(by, -2.4, 0.013, L * 0.92, -2.4, 0.013); else { r(mg, -3, 0.022, mg + 2, id === 'mk14' || id === 'svd' ? -11 : -17, 0.021); if (id !== 'svd') r(L - 14, 1, 0.009, L - 14, 6, 0.008); }
  if (G.gl) r(40, -5, 0.028, 69, -5, 0.028); if (G.scope) { r(g + 3, 8, 0.02, g + 28, 8, 0.022); r(g + 12, 3, 0.012, g + 12, 8, 0.012); } else if (G.optic) { r(G.optic[0], 7, 0.024, G.optic[1], 7, 0.024); }
}
// los volúmenes de una persona. gun: medidas del arma (GUNS) o null
function volumes(R, gun) {
  const dead = !!R.rag, low = dead || R.dnT > 0, k = R.k, V = (OUT.length = 0, OUT), P0 = dead ? R.rag.P : low && R.body && R.body.P ? R.body.P : stand(R), b = (p, r) => [p.x, p.y, p.z, r]; let P = P0; if (low) { P = Q; for (let i = 0; i < 15; i++) set(Q[i], P0[i].x * SC, P0[i].y * SC, P0[i].z * 0.9); }
  const vest = k.wearV === undefined ? !k.civ : k.wearV, helm = k.wearH === undefined ? k.head === 'helmet' : k.wearH, T = helm ? 'helmet' : k.head === 'helmet' ? 'bare' : k.head, wide = k.camo ? 0 : 0.012, thobe = k.thobe && !vest;
  // piernas: muslo, pantorrilla (con el pantalón suelto, más ancha) y la bota con su puntera
  for (const [h, n, f] of [[9, 11, 13], [10, 12, 14]]) { V.push([b(P[h], 0.092), b(P[n], 0.06 + wide)], [b(P[n], 0.057 + wide), b(P[f], 0.043 + wide)]); let fx = P[f].x - P[n].x, fy = P[f].y - P[n].y; if (!low) { fx = C(R.legAng); fy = S(R.legAng); } const l = Math.hypot(fx, fy) || 1; fx /= l; fy /= l; const z = low ? P[f].z : P[f].z - 0.01; V.push([[P[f].x - fx * 0.07, P[f].y - fy * 0.07, z, 0.045], [P[f].x + fx * 0.06, P[f].y + fy * 0.06, z, 0.046], [P[f].x + fx * 0.17, P[f].y + fy * 0.17, Math.max(0.02, z - 0.02), 0.032]]); }
  if (thobe) V.push([b(P[9], 0.11), b(P[10], 0.11), [(P[13].x + P[14].x) / 2, (P[13].y + P[14].y) / 2, low ? 0.1 : 0.2, 0.17, low ? 0 : 1], ...(low ? [] : [[(P[13].x + P[14].x) / 2, (P[13].y + P[14].y) / 2, 0.34, 0.165, 1]])]);
  if (low) { // tendido: el tronco que une hombros y caderas, con el chaleco puesto o sin él
    V.push([b(P[3], 0.075), b(P[4], 0.075), b(P[9], 0.09), b(P[10], 0.09)]); const mx = (P[3].x + P[4].x) / 2, my = (P[3].y + P[4].y) / 2, mz = (P[3].z + P[4].z) / 2, lx = P[PEL].x - mx, ly = P[PEL].y - my; if (vest) V.push([[mx + lx * 0.12, my + ly * 0.12, mz + 0.03, 0.15], [mx + lx * 0.68, my + ly * 0.68, mz + 0.02, 0.15]]);
    V.push([b(P[NECK], 0.055), b(P[HEAD], 0.06)], [b(P[HEAD], helm ? 0.13 : T === 'bare' ? 0.105 : 0.12)]); for (const [a, e, h] of [[3, 5, 7], [4, 6, 8]]) V.push([b(P[a], 0.06), b(P[e], 0.048)], [b(P[e], 0.046), b(P[h], 0.04)]);
    V.ao = { a: 0.5, L: [[[P[NECK].x, P[NECK].y, 0, 0.18], [P[PEL].x, P[PEL].y, 0, 0.18]]] }; return V;
  }
  const U = R.upper, c = C(U.rotation), s = S(U.rotation), h = R.seat ? 0.56 : 1 - 0.33 * R.crouch, at = (x, y, z, r, f) => [(U.x + x * c - y * s) / 100, (U.y + x * s + y * c) / 100, z * h, r, f], pv = P[PEL], hp = (x, y, z, r) => { const cl = C(R.legAng), sl = S(R.legAng); return [pv.x + (x * cl - y * sl) / 100, pv.y + (x * sl + y * cl) / 100, z * h, r]; };
  // tronco: hombros, pecho y cintura, más estrecha; encima, el chaleco con los bolsillos delante
  V.push([at(0, -17, 1.4, 0.07), at(0, 17, 1.4, 0.07), at(0, -5, 1.47, 0.06), at(0, 5, 1.47, 0.06), at(1, -13, 1.22, 0.08), at(1, 13, 1.22, 0.08)], [at(1, -12, 1.24, 0.085), at(1, 12, 1.24, 0.085), hp(0, -8, 0.98, 0.075), hp(0, 8, 0.98, 0.075)], [hp(0, -8, 1, 0.08), hp(0, 8, 1, 0.08), hp(0, -9, 0.86, 0.09), hp(0, 9, 0.86, 0.09)]); 
  if (vest) { if (k.chestRig) V.push([at(12, -13, 1.24, 0.035), at(12, 13, 1.24, 0.035), at(12, -13, 1.07, 0.035), at(12, 13, 1.07, 0.035)]); else V.push([at(9, -11, 1.38, 0.04), at(9, 11, 1.38, 0.04), at(10, -13, 1.04, 0.045), at(10, 13, 1.04, 0.045), at(-10, -11, 1.4, 0.04), at(-10, 11, 1.4, 0.04), at(-9, -13, 1.05, 0.045), at(-9, 13, 1.05, 0.045)], [at(14, -11, 1.17, 0.03), at(14, 9, 1.17, 0.03), at(14, -11, 1.04, 0.03), at(14, 9, 1.04, 0.03)]);
    if (!k.chestRig || k.radio) V.push([at(-4, -21, 1.36, 0.026), at(-4, -21, 1.24, 0.03)], [at(-4, -21, 1.36, 0.01), at(-8, -24, 1.72, 0.0065)]); }
  // cuello y cabeza, cada una con lo suyo
  const hx = R.head.x, hy = R.head.y, hr = R.head.rotation || 0, hc = C(hr), hs = S(hr), hd = (x, y, z, r, f) => at(hx + x * hc - y * hs, hy + x * hs + y * hc, z, r, f); V.push([at(0, 0, 1.46, 0.062), hd(0, 0, 1.58, 0.056)]);
  if (T === 'helmet') { V.push([hd(-1, 0, 1.68, 0.112), hd(-1, 0, 1.655, 0.135, 1), hd(-6, 0, 1.6, 0.075)], [hd(2, 0, 1.6, 0.078), hd(5, 0, 1.55, 0.05)], [hd(9, 0, 1.7, 0.03), hd(13, 0, 1.68, 0.02)]); if (k.headset) for (const y of [-12.5, 12.5]) V.push([hd(1, y, 1.61, 0.036)]); if (R.nv && R.nv.visible && k.headset) { const n = R.nvK || 0; V.push([hd(12, -3.6, 1.72 + 0.03 * (1 - n) - 0.09 * n, 0.026), hd(12, 3.6, 1.72 + 0.03 * (1 - n) - 0.09 * n, 0.026), hd(14 + 9 * n, 0, 1.8 - 0.17 * n, 0.028)]); } }
  else if (T === 'bare' || T === 'beanie' || T === 'kufi' || T === 'cap') { const u = T === 'beanie' ? 0.012 : 0; V.push([hd(-1.5, 0, 1.68, 0.093 + u), hd(1, 0, 1.57, 0.066)]); if (T === 'kufi') V.push([hd(-1, 0, 1.76, 0.08, 1), hd(-1, 0, 1.7, 0.092, 1)]); if (T === 'cap') V.push([hd(-1, 0, 1.7, 0.1), hd(2, -5, 1.7, 0.03), hd(2, 5, 1.7, 0.03), hd(15, -3.5, 1.68, 0.018), hd(15, 3.5, 1.68, 0.018)]); }
  else if (T === 'hijab') V.push([hd(-1, 0, 1.67, 0.112), hd(-2, 0, 1.52, 0.115), at(-3, -9, 1.38, 0.09), at(-3, 9, 1.38, 0.09)]);
  else { V.push([hd(-0.5, 0, 1.69, 0.115), hd(0, 0, 1.6, 0.092)], [hd(0, 0, 1.51, 0.105, 1), hd(0, 0, 1.45, 0.125, 1)], [hd(-9, 1, 1.58, 0.05), hd(-15, 2, 1.32, 0.03), hd(-13, -4, 1.36, 0.025)]); }
  // brazos: el codo cuelga por fuera, así que entre el brazo y el cuerpo pasa la luz
  for (const [a, e, w] of [[3, 5, 7], [4, 6, 8]]) V.push([b(P[a], 0.064), b(P[e], 0.05)], [b(P[e], 0.047), b(P[w], 0.036)], [b(P[w], 0.043)]);
  // a la espalda
  const box = (x0, x1, y, z0, z1, r) => V.push([at(x0, -y, z1, r), at(x0, y, z1, r), at(x1, -y, z1 - 0.04, r), at(x1, y, z1 - 0.04, r), at(x0, -y, z0, r), at(x0, y, z0, r), at(x1, -y, z0 + 0.02, r), at(x1, y, z0 + 0.02, r)]);
  if (k.medpack || k.ammopack) { box(-11, -23, 11, 0.98, 1.5, 0.045); if (k.medpack) V.push([at(-15, -9, 1.55, 0.05), at(-15, 9, 1.55, 0.05)]); else V.push([at(-26, -12, 1.12, 0.03), at(-26, 12, 1.12, 0.03), at(-26, -12, 1.3, 0.03), at(-26, 12, 1.3, 0.03)]); } else if (k.pack) box(-11, -20, 9, 1.02, 1.44, 0.045);
  const tb = k.tubesN ?? (k.tubes || 0); for (const o of [[], [0], [-4.9, 4.9], [-5, 0, 5]][Math.min(3, tb)]) { const u = tb > 2 && !o ? 0.07 : 0; V.push([at(-10 + o, -39 + o * 0.27, 1.52 + u, 0.043), at(-31 + o, 38 + o * 0.27, 1.16 + u, 0.045)]); }
  if (k.mort === 'm2t' || k.mort === 'm240') { const l = k.mort === 'm2t' ? 0.74 : 0.56; V.push([at(-22, -l * 50, 1.6, 0.03), at(-22, l * 20, 1.2, 0.05)], [at(-22, l * 20, 1.2, 0.014), at(-22, l * 95, 0.95, 0.014)], [at(-31, -l * 40, 1.35, 0.03), at(-29, l * 40, 1.05, 0.03)]); } else if (k.mort) V.push([at(-25, -40, 1.62, 0.05), at(-16, 36, 1.0, 0.05)], [at(-28, -13, 1.3, 0.06), at(-28, 13, 1.3, 0.06), at(-28, -13, 1.05, 0.06), at(-28, 13, 1.05, 0.06)]);
  // el arma, donde la tenga y como la tenga
  if (gun && R.gun.visible) { const G = R.gun, gc = C(G.rotation), gs = S(G.rotation), q = Math.min(1, Math.abs(G.scale.x)), lw = R.lowT || 0, z0 = 1.34 - 0.3 * lw * (1 - R.ads) - (1 - q) * 0.12, dz = (1 - q) * -0.55 - 0.28 * lw; gunVol(R.gunId, gun, (d, u, r) => at(G.x + d * G.scale.x * gc, G.y + d * G.scale.x * gs, z0 + dz * (d / 100) + u / 100, r)); }
  const f0 = P[13], f1 = P[14]; V.ao = { a: 0.3, L: [[[f0.x, f0.y, 0, 0.14], [f1.x, f1.y, 0, 0.14]]] }; return V;
}
// g: dibujo · R: Rig · sd: desplazamiento por metro de altura · sun: cuánto sol le da (0–1) · gun: medidas del arma (GUNS) o null
// soft: cuánto se difumina (1 = pleno sol; de noche, más) · col: qué luz quita (SUN, o el verde de las farolas, que no lleva contacto con el suelo)
export function bodyShadow(g, R, sd, sun, gun = null, soft = 1, col = SUN) { volShadow(g, R.dog ? R.V : volumes(R, gun), sd, sun, soft, col); }
