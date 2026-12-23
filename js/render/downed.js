// Quien está en el suelo malherido o derribado: 15 puntos en 3D (los mismos que un cuerpo que cae), colocados por esta pose. Quieto, tendido
// boca arriba, con una rodilla doblada y una mano apretando la herida; si se mueve por su cuenta, se da la vuelta y repta con los codos; si lo
// arrastra otro, va boca arriba, con los talones por el suelo. Medidas en metros: x hacia la cabeza, y al costado izquierdo, z hacia arriba
const S = Math.sin, mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const STAND = { head: [0.05, 0, 1.5], neck: [0.02, 0, 1.3], pelvis: [-0.03, 0, 0.82], shL: [0.02, 0.19, 1.28], shR: [0.02, -0.19, 1.28], elL: [0.24, 0.24, 1.05], elR: [0.17, -0.22, 1.05], hL: [0.48, 0.05, 1.15], hR: [0.27, -0.05, 1.1], hipL: [-0.03, 0.1, 0.8], hipR: [-0.03, -0.1, 0.8], knL: [0.16, 0.12, 0.45], knR: [0.1, -0.12, 0.42], ftL: [0.08, 0.13, 0.07], ftR: [-0.06, -0.13, 0.07] };
// sentado en el suelo con la espalda en la pared: una rodilla arriba y la otra pierna estirada. x: hacia donde mira
export const SEAT = { head: [-0.07, 0, 0.88], neck: [-0.11, 0, 0.68], pelvis: [-0.02, 0, 0.12], shL: [-0.08, 0.19, 0.66], shR: [-0.08, -0.19, 0.66], elL: [0.12, 0.26, 0.48], elR: [0.1, -0.25, 0.48], hL: [0.3, 0.06, 0.55], hR: [0.15, -0.05, 0.5], hipL: [0.02, 0.1, 0.12], hipR: [0.02, -0.1, 0.12], knL: [0.31, 0.14, 0.42], knR: [0.36, -0.12, 0.14], ftL: [0.42, 0.15, 0.06], ftR: [0.7, -0.15, 0.07] };
// dónde se aprieta cada herida, sobre el cuerpo tendido
const HOLD = { head: [0.44, 0.06, 0.27], thorax: [0.14, 0.03, 0.27], stomach: [-0.08, 0.02, 0.26], armL: [0.08, 0.27, 0.2], armR: [0.08, -0.27, 0.2], legL: [-0.42, 0.13, 0.3], legR: [-0.42, -0.13, 0.22] };
// t: reloj propio · cr: 0 boca arriba, 1 boca abajo · ph: fase del reptar · o: { hurt, treat, drag, bad, sd }
export function lying(t, cr, ph, o) {
  const sd = o.sd || 1, br = S(t * 2.3) * 0.5 + 0.5, slow = S(t * 0.55), tw = Math.max(0, S(t * 0.31 + 1.3) - 0.86) * 5, roll = Math.PI * cr, c = Math.cos(roll), s = S(roll) * sd, hurt = HOLD[o.hurt] || null, dr = o.drag ? 1 : 0;
  // el tronco gira como un bloque al darse la vuelta
  const tor = (x, y, z) => [x, y * c, z + Math.abs(y) * Math.abs(s) * (y * s > 0 ? 1 : -0.35) + Math.abs(s) * 0.05], P = {}, back = 0.13 + br * 0.012;
  P.neck = tor(0.26, 0, back); P.pelvis = tor(-0.27, 0, 0.12); P.shL = tor(0.22, 0.19, back + 0.02); P.shR = tor(0.22, -0.19, back + 0.02); P.hipL = tor(-0.29, 0.1, 0.11); P.hipR = tor(-0.29, -0.1, 0.11);
  // boca arriba: una pierna doblada, que se mueve poco y despacio; la mala, estirada
  const up = o.bad === -1 ? -1 : 1, fold = 1 - dr, kn = (e) => (e === up ? [mix(-0.7, -0.57, fold), e * (0.13 + 0.05 * fold + slow * 0.025), 0.1 + 0.27 * fold + tw * 0.02] : [-0.71, e * 0.15, 0.09 + tw * 0.03]), ft = (e) => (e === up ? [mix(-1.13, -0.86, fold) - tw * 0.05, e * 0.19, 0.06] : [-1.13 + tw * 0.03, e * (0.2 + slow * 0.008), 0.07]);
  const free = !hurt ? 0 : hurt[1] > 0.1 ? 1 : hurt[1] < -0.1 ? -1 : sd; // el brazo que no aprieta: el del lado de la herida
  const arm = (e) => { if (o.treat && hurt) return [[mix(0.16, hurt[0], 0.5), e * 0.33, 0.2], [hurt[0] + S(t * 9 + e) * 0.035, hurt[1] + e * 0.05 + Math.cos(t * 9 + e) * 0.03, hurt[2] + 0.02]]; if (hurt && e !== free) return [[mix(0.2, hurt[0], 0.42), e * 0.33, 0.17], [hurt[0], hurt[1] + e * 0.03, hurt[2] + br * 0.01]]; if (hurt) return [[0.02, e * 0.39, 0.08], [-0.18 - tw * 0.05, e * 0.45, 0.06]]; return [[0.34, e * 0.42, 0.08], [0.56 + slow * 0.02, e * 0.33, 0.07]]; };
  // boca abajo: codo adelante, tirón, y la pierna contraria empuja. La fase la marca lo que avanza
  const pr = (e) => { const q = S(ph + (e > 0 ? 0 : Math.PI)), l = -e; return { el: [0.36 + 0.13 * q, l * (0.33 - 0.05 * q), 0.09], h: [0.58 + 0.17 * q, l * (0.17 + 0.03 * q), 0.07], kn: [-0.6 + (o.bad === e ? -0.1 : 0.15 * -q), l * (o.bad === e ? 0.13 : 0.2 - 0.07 * q), 0.08], ft: [-1.02 + (o.bad === e ? -0.1 : 0.15 * -q), l * 0.17, 0.07] }; };
  for (const [e, k] of [[1, 'L'], [-1, 'R']]) { const A = arm(e), B = pr(e), lift = S(roll) * 0.1, m = (a, b) => { const r = mix3(a, b, cr); r[2] += lift; return r; }; P['el' + k] = m(A[0], B.el); P['h' + k] = m(A[1], B.h); P['kn' + k] = m(kn(e), B.kn); P['ft' + k] = m(ft(e), B.ft); }
  const look = S(t * 0.4) * 0.05; P.head = mix3([0.45, look, 0.14 + tw * 0.02], [0.47, S(ph) * 0.03, 0.25], cr); return P;
}
