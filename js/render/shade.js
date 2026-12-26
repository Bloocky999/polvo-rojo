// Sombra de una persona: su cuerpo en 3D proyectado en el suelo según el sol. Cada volumen (casco, tronco, mochila, muslos, botas, el fusil con
// su cargador) cae a «sol × altura» de su sitio y se estira en la dirección de la luz lo que toca, así que la silueta es la suya: camina, se
// agacha, apunta y se tiende con él. El borde es nítido en los pies y se difumina hacia la cabeza, como una sombra de verdad.
// No se pinta de negro: va a una capa aparte que dice cuánto sol se quita (rojo) y cuánto roza el suelo (azul), y cada píxel se queda con el
// mayor. La composición le resta ese sol al que ya había, así que dentro de la sombra de una casa no se nota y en el borde sigue la que cae al
// sol: las dos se funden solas, sin aparecer ni desaparecer.
export const MAXB = 30, SUN = 0xff0000, AO = 0x0000ff; // MAXB: mezcla «el mayor de los dos», la registra el Renderer
const HEAD = 0, NECK = 1, PEL = 2, SC = 0.84; // SC: a qué escala se dibuja un cuerpo tendido (Rig, LIE)
const Q = Array.from({ length: 15 }, () => ({ x: 0, y: 0, z: 0 })), set = (p, x, y, z) => { p.x = x; p.y = y; p.z = z; return p; }, pt = () => ({ x: 0, y: 0, z: 0 }), A0 = pt(), A1 = pt(), A2 = pt(), A3 = pt();
function stand(R) {
  const U = R.upper, c = Math.cos(U.rotation), s = Math.sin(U.rotation), ux = U.x / 100, uy = U.y / 100, sit = R.seat, h = sit ? 0.56 : 1 - 0.33 * R.crouch, cl = Math.cos(R.legAng), sl = Math.sin(R.legAng), st = sit ? 0 : (R.stride || 0) / 100;
  const L = (p, x, y, z) => set(p, ux + (x * c - y * s) / 100, uy + (x * s + y * c) / 100, z * h), F = (p, x, y, z) => set(p, x * cl - y * sl, x * sl + y * cl, z);
  L(Q[HEAD], R.head.x, R.head.y, 1.66); L(Q[NECK], 1, 0, 1.44); set(Q[PEL], ux * 0.3, uy * 0.3, sit ? 0.12 : 0.92 * h); L(Q[3], 1, -17, 1.4); L(Q[4], 1, 17, 1.4);
  const H = R.hands || [[16, 10], [22, -8]]; L(Q[7], H[1][0], H[1][1], 1.22); L(Q[8], H[0][0], H[0][1], 1.22); for (const [e, a, b, sd] of [[5, 3, 7, -1], [6, 4, 8, 1]]) { const A = Q[a], B = Q[b]; set(Q[e], (A.x + B.x) / 2 - sd * s * 0.05, (A.y + B.y) / 2 + sd * c * 0.05, (A.z + B.z) / 2 - 0.13 * h); }
  for (const [hp, kn, ft, sd] of [[9, 11, 13, -1], [10, 12, 14, 1]]) { const w = st * -sd; F(Q[hp], 0, sd * 0.085, sit ? 0.12 : 0.9 * h); F(Q[kn], sit ? 0.36 : w * 0.6 + R.crouch * 0.16, sd * 0.095, sit ? 0.3 : 0.48 * h); F(Q[ft], sit ? 0.7 : w - R.crouch * 0.05, sd * 0.11, 0.06); }
  return Q;
}
// envolvente convexa de una lista de números x, y
function hull(P) { const I = []; for (let i = 0; i < P.length; i += 2) I.push([P[i], P[i + 1]]); I.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), out = []; for (let pass = 0; pass < 2; pass++) { const n0 = out.length; for (let k = 0; k < I.length; k++) { const p = I[pass ? I.length - 1 - k : k]; while (out.length >= n0 + 2 && X(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop(); out.push(p); } out.pop(); } return out.flat(); }
const N = 12, CS = Array.from({ length: N }, (_, i) => [Math.cos(i / N * 6.28319), Math.sin(i / N * 6.28319)]);
// g: dibujo · R: Rig · sd: desplazamiento por metro de altura · sun: cuánto sol le da (0–1) · gun: medidas del arma (GUNS) o null
// soft: cuánto se difumina (1 = pleno sol; de noche, más) · col: qué luz quita (SUN, o el verde de las farolas, que no lleva contacto con el suelo)
export function bodyShadow(g, R, sd, sun, gun = null, soft = 1, col = SUN) {
  if (R.dog) { volShadow(g, R.V, sd, sun, soft, col); return; } g.clear(); const dead = !!R.rag, low = dead || R.dnT > 0, P0 = dead ? R.rag.P : low && R.body && R.body.P ? R.body.P : stand(R), m0 = Math.hypot(sd[0], sd[1]), m = Math.min(1.9, m0), ex = sd[0] / (m0 || 1), ey = sd[1] / (m0 || 1), sx = ex * m, sy = ey * m, st = Math.sqrt(1 + m * m), k = R.k; let P = P0;
  if (low) { P = Q; for (let i = 0; i < 15; i++) set(Q[i], P0[i].x * SC, P0[i].y * SC, P0[i].z * 0.9); }
  // contacto con el suelo, con sol o sin él
  if (col !== SUN) void 0; else if (low) g.lineStyle({ width: 0.36, color: AO, alpha: 0.5, cap: 'round' }).moveTo(P[NECK].x, P[NECK].y).lineTo(P[PEL].x, P[PEL].y).lineStyle(0); else { const a = P[13], b = P[14]; g.lineStyle({ width: 0.3, color: AO, alpha: 0.3, cap: 'round' }).moveTo(a.x, a.y).lineTo(b.x + 0.01, b.y).lineStyle(0); }
  if (sun < 0.04) return; let W = 0, A = 1;
  // un volumen: bolas [punto, radio] envueltas en una sola silueta. La bola de radio r cae como una elipse, más larga cuanto más bajo está el sol
  const blob = (L) => { const O = []; for (const [p, r0] of L) { const r = r0 + W * (0.008 + p.z * 0.013), X = p.x + sx * p.z, Y = p.y + sy * p.z; for (const [c, s] of CS) { const u = c * r * st, v = s * r; O.push(X + u * ex - v * ey, Y + u * ey + v * ex); } } g.drawPolygon(hull(O)); };
  const PW = soft > 1 ? [1.5, 1.05, 0.6, 0.15, -0.3].map((w) => w * soft * 1.5) : [1.5, 0.5, -0.4], PA = soft > 1 ? [0.14, 0.34, 0.58, 0.8, 1] : [0.24, 0.58, 1];
  for (let pass = 0; pass < PW.length; pass++) {
    W = PW[pass]; A = PA[pass]; g.beginFill(col, A * sun);
    for (const [h, n, f, e] of [[9, 11, 13, -1], [10, 12, 14, 1]]) { blob([[P[h], 0.088], [P[n], 0.062]]); blob([[P[n], 0.06], [P[f], 0.045]]); let fx = P[f].x - P[n].x, fy = P[f].y - P[n].y; if (!low) { fx = Math.cos(R.legAng); fy = Math.sin(R.legAng); } const l = Math.hypot(fx, fy) || 1; void e; blob([[P[f], 0.05], [set(A0, P[f].x + fx / l * 0.13, P[f].y + fy / l * 0.13, 0.04), 0.042]]); }
    blob([[P[3], 0.085], [P[4], 0.085], [P[NECK], 0.09], [P[9], 0.095], [P[10], 0.095]]); blob([[P[NECK], 0.06], [P[HEAD], 0.07]]);
    for (const [a, b, c] of [[3, 5, 7], [4, 6, 8]]) { blob([[P[a], 0.062], [P[b], 0.05]]); blob([[P[b], 0.048], [P[c], 0.044]]); }
    blob([[P[HEAD], k.head === 'helmet' ? 0.128 : 0.112]]); if (k.thobe) blob([[P[9], 0.12], [P[10], 0.12], [set(A0, (P[13].x + P[14].x) / 2, (P[13].y + P[14].y) / 2, low ? 0.1 : 0.22), 0.17]]);
    if (!low) {
      const U = R.upper, c = Math.cos(U.rotation), s = Math.sin(U.rotation), h = R.seat ? 0.56 : 1 - 0.33 * R.crouch, at = (p, x, y, z) => set(p, (U.x + x * c - y * s) / 100, (U.y + x * s + y * c) / 100, z * h); if (k.pack) blob([[at(A0, -17, -9, 1.42), 0.055], [at(A1, -17, 9, 1.42), 0.055], [at(A2, -18, -9, 1.02), 0.06], [at(A3, -18, 9, 1.02), 0.06]]);
      if (gun && R.gun.visible) { const G = R.gun, gc = Math.cos(G.rotation), gs = Math.sin(G.rotation), q = Math.min(1, Math.abs(G.scale.x)), z0 = 1.34 - 0.3 * (R.lowT || 0) * (1 - R.ads) - (1 - q) * 0.12, dz = (1 - q) * -0.55 - 0.28 * (R.lowT || 0), on = (p, d, y = 0, dn = 0) => at(p, G.x + d * G.scale.x * gc - y * gs, G.y + d * G.scale.x * gs + y * gc, z0 + dz * (d / 100) - dn), Lg = gun.len || 80, mg = gun.mag ? gun.mag[0] : Lg * 0.4;
        if (gun.pistol) { blob([[on(A0, 21), 0.02], [on(A1, 40), 0.018]]); blob([[on(A0, 22), 0.018], [on(A1, 20, 0, 0.11), 0.018]]); } else { blob([[on(A0, 1, 0, 0.03), 0.034], [on(A1, 20), 0.022]]); blob([[on(A0, 19), 0.036], [on(A1, Lg * 0.76), 0.026]]); blob([[on(A0, Lg * 0.74), 0.014], [on(A1, Lg), 0.013]]); blob([[on(A0, mg + 3, 0, 0.03), 0.026], [on(A1, mg + 7, 0, 0.19), 0.022]]); blob([[on(A0, 21, 0, 0.03), 0.018], [on(A1, 18, 0, 0.13), 0.017]]); if (gun.optic) blob([[on(A0, gun.optic[0], 0, -0.065), 0.022], [on(A1, gun.optic[1], 0, -0.065), 0.022]]); } }
    }
    g.endFill();
  }
}
// sombra de algo hecho de volúmenes sueltos: V = [[bola, bola]…], bola = [x, y, z, radio] en metros respecto a su sitio (el perro, dogArt.js)
export function volShadow(g, V, sd, sun, soft = 1, col = SUN) {
  g.clear(); const m0 = Math.hypot(sd[0], sd[1]), m = Math.min(1.9, m0), ex = sd[0] / (m0 || 1), ey = sd[1] / (m0 || 1), st = Math.sqrt(1 + m * m); if (col === SUN) { g.beginFill(AO, 0.3); for (const L of V.slice(-4)) { const O = []; for (const [x, y, , r] of L) for (const [c, s] of CS) O.push(x + c * r * 1.15, y + s * r * 1.15); g.drawPolygon(hull(O)); } g.endFill(); } if (sun < 0.04) return;
  const PW = soft > 1 ? [1.5, 1.05, 0.6, 0.15, -0.3].map((w) => w * soft * 1.5) : [1.5, 0.5, -0.4], PA = soft > 1 ? [0.14, 0.34, 0.58, 0.8, 1] : [0.24, 0.58, 1];
  PW.forEach((W, k) => { g.beginFill(col, PA[k] * sun); for (const L of V) { const O = []; for (const [x, y, z, r0] of L) { const r = Math.max(0.006, r0 + W * (0.008 + z * 0.013)), X = x + ex * m * z, Y = y + ey * m * z; for (const [c, s] of CS) { const u = c * r * st, v = s * r; O.push(X + u * ex - v * ey, Y + u * ey + v * ex); } } g.drawPolygon(hull(O)); } g.endFill(); });
}
