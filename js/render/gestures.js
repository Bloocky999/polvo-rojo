// Cómo se ve cada gesto desde arriba. Unidades: centímetros en el espacio del tronco (x hacia delante, y hacia la derecha; hombros en
// ±18). Cada función recibe { t: avance 0–1, s: segundos desde que empezó, fx: dibujo, k: ropa, G: arma } y devuelve lo que cambia:
//   l, r: manos · h: [adelante, lado, giro] de la cabeza · f: cuánto se echa hacia delante · w: giro del tronco
//   g: 'hang' (arma colgada), 'chest' (contra el pecho), 'low' (baja), 'one' (en la derecha) · up: escala del tronco (de pie y estirado > 1)
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], S = Math.sin, C = Math.cos;
// trayecto por puntos: [[instante, [x, y]], …]
const way = (t, K) => { for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return mix(K[i - 1][1], K[i][1], ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
const hold = (t, a = 0.18, b = 0.82) => ease(Math.min(t / a, (1 - t) / (1 - b)));
const box = (g, x, y, w, h, c, r = 1) => g.beginFill(c).drawRoundedRect(x, y, w, h, r).endFill();
const L0 = [20, -13], R0 = [20, 13];
// esposas: un aro en cada muñeca y la cadena. Con una sola, el otro aro cuelga
export const cuffs = (g, a, b, z = 1) => { const ring = (p) => g.lineStyle(2.3 * z, 0x1c1e20).drawCircle(p[0], p[1], 3.7 * z).lineStyle(1.3 * z, 0x90979c).drawCircle(p[0], p[1], 3.7 * z).lineStyle(0.6 * z, 0xd5dadd, 0.7).arc(p[0], p[1], 3.7 * z, -2.4, -1.1); const q = b || [a[0] - 5 * z, a[1] + 5.5 * z]; g.lineStyle(1.5 * z, 0x23262a).moveTo(a[0], a[1]).lineTo(q[0], q[1]).lineStyle(0.8 * z, 0x9ba1a6).moveTo(a[0], a[1]).lineTo(q[0], q[1]); ring(a); ring(q); g.lineStyle(0); };
const open9 = (fx, k, p, a, z = 1) => { const c = C(a), n = S(a), sk = k.pris || k.civ ? k.skin : k.glove ?? k.skin; fx.beginFill(0x000000, 0.2).drawEllipse(p[0] + 2.5, p[1] + 3, 5 * z, 4.4 * z).endFill(); for (const [u, v, w, r] of [[5.4, -2.9, 3.4, 1.1], [6.3, -0.9, 3.9, 1.15], [6.1, 1.1, 3.8, 1.15], [5, 3, 3.2, 1.05]]) { const x = p[0] + (u * c - v * n) * z, y = p[1] + (u * n + v * c) * z; fx.lineStyle({ width: 2.1 * r * z, color: sk, cap: 'round' }).moveTo(p[0] + v * -n * z * 0.9, p[1] + v * c * z * 0.9).lineTo(x + (w - 3) * c * 0.4, y + (w - 3) * n * 0.4); } fx.lineStyle(0).beginFill(sk).drawCircle(p[0], p[1], 3.7 * z).endFill(); }; // palma abierta: no lleva nada
export const DRAW = {
  // ---- rendirse (sim/yield.js). duda: el arma ya no apunta, la otra mano se abre y mira de uno a otro
  duda({ t, s, fx, k }) { const q = ease(s / 0.35), l = mix(L0, [27 + S(s * 2.3) * 2, -24 + C(s * 1.9) * 1.5], q); void t; open9(fx, k, l, -0.5, 0.9 * q + 0.1); return { g: 'low', gun: [2, 12, 0.95, 0.85], l, h: [-1, 0, S(s * 1.7) * 0.3], f: -2 * q, w: S(s * 1.1) * 0.05 }; },
  // se agacha despacio con una mano en alto, deja el arma cruzada en el suelo, abre los dedos, se incorpora y sube las dos manos
  rinde({ t, s, fx, k, G }) {
    const dn = ease((t - 0.1) / 0.32) * (1 - ease((t - 0.58) / 0.2)), put = ease((t - 0.1) / 0.34), rel = ease((t - 0.5) / 0.1), up = ease((t - 0.58) / 0.28), L = (G && G.len ? G.len : 80) * 0.42, j = S(s * 9) * 0.5, g0 = [2, 12, 0.95, 0.85], g1 = [47, -L * 0.5, 1.45, 1], gun = g0.map((v, i) => v + (g1[i] - v) * put), hand = [gun[0] + C(gun[2]) * 7, gun[1] + S(gun[2]) * 7], r = mix(mix([12, 20], hand, t < 0.5 ? 1 : 1 - rel), [10 + j, 26], t < 0.5 ? 0 : up), l = mix(mix(L0, [26, -27], ease(t / 0.12)), [10 - j, -26], up);
    open9(fx, k, l, -0.6 + 0.3 * up, 1 + 0.16 * up); if (t > 0.54) open9(fx, k, r, 0.6 - 0.3 * up, 1 + 0.16 * up); return { g: '', gun: [...gun, 1], l, r, h: [3 * dn, 0, dn * 0.12 + S(s * 2.2) * 0.1 * (1 - dn)], f: 9 * dn, up: 1 - 0.07 * dn };
  },
  // el que finge no deja nada en el suelo: se echa el arma a la espalda y levanta las manos
  rindef({ t, s, fx, k }) { const b = ease(t / 0.4), up = ease((t - 0.36) / 0.5), l = mix(mix(L0, [14, -22], b), [10, -26], up), r = mix(mix([12, 18], [-9, 22], b), [10, 26], up); if (t > 0.3) open9(fx, k, l, -0.4, 0.9 + 0.2 * up); if (t > 0.55) open9(fx, k, r, 0.4, 0.9 + 0.2 * up); return { g: 'back', l, r, h: [0, 0, S(s * 2.6) * 0.16], w: 0.16 * b * (1 - up) }; },
  // manos en alto, quietas
  hands({ s, fx, k }) { const j = S(s * 7) * 0.5, l = [10 + j, -26], r = [10 - j, 26]; open9(fx, k, l, -0.3, 1.16); open9(fx, k, r, 0.3, 1.16); return { g: 'back', l, r, h: [0, 0, S(s * 0.9) * 0.14] }; },
  // malherido, sentado: empuja el arma lejos con la mano que le queda
  suelta({ t, s }) { const u = ease((t - 0.14) / 0.38), v = ease((t - 0.62) / 0.3); return { g: '', gun: [8 + 6 * u, 20 + 26 * u, 0.5 + 0.7 * u, 1], r: mix(mix([16, 20], [18, 44], u), [12, 30], v), l: [7, -3], h: [-2, 2 * u, 0.3 * u * (1 - v) + S(s * 3) * 0.03] }; },
  // lo esposan: de rodillas, de espaldas a quien lo hace. Primero le llevan atrás la derecha, luego la izquierda
  presa({ t, s, fx }) { const a = ease((t - 0.26) / 0.18), b = ease((t - 0.48) / 0.18), tug = (t > 0.26 && t < 0.46) || (t > 0.5 && t < 0.72) ? S(s * 13) * 0.7 : 0, r = mix(mix([10, 26], [3, 25], ease(t / 0.2)), [-14, 3.6], a), l = mix(mix([10, -26], [6, -25], ease((t - 0.3) / 0.15)), [-14, -3.6], b); if (t > 0.3) cuffs(fx, r, b > 0.9 ? l : null); return { g: 'back', l, r, h: [4 * ease(t / 0.2), 0, (a - b) * 0.25 + tug * 0.03], f: 2 * ease(t / 0.2) + tug, w: (a - b) * -0.14 }; },
  // ya esposado: las manos a la espalda, con los grilletes a la vista
  preso({ s, fx }) { const j = S(s * 1.3) * 0.5; cuffs(fx, [-14, 3.8 + j], [-14, -3.8 + j]); return { g: 'back', l: [-14, -3.8 + j], r: [-14, 3.8 + j], h: [3, 0, S(s * 0.7) * 0.18], f: 1 }; },
  // ---- por la espalda (sim/takedown.js). La víctima está medio metro delante, de espaldas, así que su cuello queda en x ≈ 47
  // mataleón: el brazo derecho le rodea el cuello hasta el hombro contrario, el izquierdo pasa por detrás de la nuca y cierra. Aprieta a tirones, y al final lo acompaña al suelo
  kchoke({ t, s, fx, k }) {
    const on = ease(t / 0.13), sq = t > 0.16 && t < 0.84 ? 1 : 0, p = sq * (0.6 + 0.4 * S(s * 7)), low = ease((t - 0.84) / 0.12), r = mix(mix([30, 24], [51 - p * 2, -9], on), [58, 10], low), l = mix(mix([28, -22], [36 + p, 3], ease((t - 0.07) / 0.14)), [56, -12], low);
    void fx; void k; return { g: 'hang', l, r, h: [6 - 2 * p, -7 * on * (1 - low), -0.32 * on * (1 - low)], f: 8 * on - 5 * sq * (1 - low) + 9 * low, w: (-0.2 + 0.05 * S(s * 5)) * on * (1 - low) };
  },
  // cuchillo: la izquierda le tapa la boca y le echa la cabeza atrás; la derecha entra por el lado del cuello y tira
  kknife({ t, s, fx, k }) {
    const on = ease(t / 0.12), l = mix([26, -20], [56, -2], on), pre = [30, 34], r = way(t, [[0, [22, 20]], [0.2, pre], [0.32, [50, 10]], [0.46, [49, 9]], [0.58, [40, 20]], [0.78, [38, 24]], [1, R0]]), a = t < 0.32 ? -0.9 : t < 0.5 ? -1.9 : -1.2, c = C(a), n = S(a), j = t > 0.3 && t < 0.5 ? S(s * 40) * 0.8 : 0;
    fx.beginFill(0x23241f).drawPolygon([r[0] - c * 5 - n * 1.6, r[1] - n * 5 + c * 1.6, r[0] + c * 5 - n * 1.6, r[1] + n * 5 + c * 1.6, r[0] + c * 5 + n * 1.6, r[1] + n * 5 - c * 1.6, r[0] - c * 5 + n * 1.6, r[1] - n * 5 - c * 1.6]).endFill().beginFill(t > 0.34 ? 0x9a5a52 : 0xb9bec2).drawPolygon([r[0] + c * 5 - n * 1.5, r[1] + n * 5 + c * 1.5, r[0] + c * 19, r[1] + n * 19, r[0] + c * 5 + n * 1.5, r[1] + n * 5 - c * 1.5]).endFill(); void k;
    return { g: 'hang', l: [l[0] + j, l[1]], r, h: [5, -3 * on, -0.12 * on], f: 7 * on, w: t < 0.32 ? 0.3 * ease(t / 0.2) : 0.3 - 0.5 * ease((t - 0.32) / 0.12) + 0.2 * ease((t - 0.6) / 0.3) };
  },
  // derribo: lo agarra de los hombros, tira hacia atrás mientras le hunde la corva, y ya en el suelo le cruza el antebrazo en la garganta
  kfloor({ t, s }) { const on = ease(t / 0.1), dn = ease((t - 0.24) / 0.12), p = t > 0.42 && t < 0.9 ? 0.5 + 0.5 * S(s * 8) : 0, l = mix(mix(L0, [44, -15], on), [49, 9 - p], dn), r = mix(mix(R0, [44, 15], on), [50 - p * 2, -8], dn); return { g: 'hang', l, r, h: [4 + 5 * dn, 0, 0.12 * S(s * 3) * dn], f: 6 * on + 7 * dn - (t > 0.1 && t < 0.3 ? 9 * S((t - 0.1) / 0.2 * Math.PI) : 0), w: 0.16 * dn + 0.03 * S(s * 8) }; },
  // quien lo sufre: tira del brazo que le ahoga, patea y se retuerce; a la mitad se le van las fuerzas
  kheld({ t, s }) { const f = 1 - ease((t - 0.42) / 0.34), j = S(s * 17) * 2.2 * f, l = mix([-2, -23], [14 + j, -6 + S(s * 11) * 2 * f], ease(t / 0.08) * (0.12 + 0.88 * f)), r = mix([-4, 24], [15 - j, 7 + C(s * 13) * 2 * f], ease(t / 0.08) * (0.12 + 0.88 * f)); return { g: 'hang', l, r, h: [-5 - 3 * (1 - f), S(s * 9) * 2 * f, S(s * 8) * 0.3 * f + 0.25 * (1 - f)], f: -4 + S(s * 12) * 1.6 * f, w: S(s * 6.5) * 0.2 * f }; },
  kstab({ t, s }) { const f = 1 - ease((t - 0.45) / 0.3), j = S(s * 21) * 2 * f; return { g: 'hang', l: mix([-2, -22], [15 + j, -4], ease(t / 0.12) * f), r: mix([-3, 23], t < 0.34 ? [17 - j, 4] : [9 + j, 9], ease(t / 0.16) * f), h: [-6 + 4 * (1 - f), 2, 0.35 * f], f: -5 + 13 * (1 - f), w: S(s * 9) * 0.12 * f }; },
  kdrop({ t, s }) { const fl = 1 - ease((t - 0.26) / 0.12), f = 1 - ease((t - 0.55) / 0.3), j = S(s * 15) * 2.5 * f, on = ease(t / 0.1); return { g: 'hang', l: mix([-3, -23], fl > 0.1 ? [6 + j, -40] : [15 + j, -6], on * f), r: mix([-3, 23], fl > 0.1 ? [3 - j, 41] : [16 - j, 6], on * f), h: [-7 * f, 0, S(s * 10) * 0.25 * f], f: -9 * on * f, w: S(s * 7) * 0.22 * f }; },
  // el perro le tiene el antebrazo derecho: tira de él hacia atrás, lo empuja con la otra mano y no consigue soltarse
  bitten({ s }) { const j = S(s * 13) * 2.4 + S(s * 5.3) * 2.6, p = Math.max(0, S(s * 3.1)); return { g: 'hang', l: [27 + p * 7, 8 + p * 9], r: [22 + j, 31 - j * 0.6], h: [2, 5, 0.62 + S(s * 4) * 0.1], f: 4 + j * 0.8, w: 0.3 + j * 0.03 }; },
  // registrar: palpa los bolsillos, abre una tapa, saca algo, lo mira y lo aparta; cada vuelta empieza por otro sitio
  search({ s, fx }) {
    const n = Math.floor(s / 2.6), u = (s / 2.6) % 1, sd = n % 2 ? 1 : -1, P = [[46, -9], [38, 4], [49, 7], [41, -3]][n % 4], j = S(s * 13) * 1.8, find = u > 0.5 && u < 0.86, a = way(u, [[0, [30, 12]], [0.14, P], [0.5, [P[0] - 2, P[1] + 2]], [0.62, [27, 5]], [0.8, [27, 6]], [1, [30, 12]]]), b = way(u, [[0, [33, -11]], [0.2, [P[0] - 5, P[1] - 9]], [0.55, [P[0] - 4, P[1] - 8]], [1, [33, -11]]]);
    const r = [a[0] + (u < 0.5 ? j : 0), a[1] + (u < 0.5 ? S(s * 9) : 0)]; if (find) box(fx, r[0] + 2, r[1] - 3, 7, 5, [0x4a5138, 0x2b2c2a, 0xb9a77c][n % 3]); return { g: 'back', l: sd > 0 ? b : [r[0], -r[1]], r: sd > 0 ? r : [b[0], -b[1]], h: [7 + (find ? -2 : 1), 0, find ? 0.12 * sd : S(s * 1.1) * 0.12], f: 7, w: S(s * 0.8) * 0.06 };
  },
  // de pie ante la carga: aparta cajas con una mano y coge con la otra
  trunk({ s, fx }) {
    const n = Math.floor(s / 3), u = (s / 3) % 1, y = [-12, 9, 2][n % 3], a = way(u, [[0, [26, 14]], [0.2, [50, y + 5]], [0.45, [47, y + 8]], [0.7, [24, 9]], [1, [26, 14]]]), b = way(u, [[0, [30, -14]], [0.25, [49, y - 8]], [0.42, [45, y - 15]], [0.72, [24, -8]], [1, [30, -14]]]); if (u > 0.42 && u < 0.9) { const c = mix(a, b, 0.5); box(fx, c[0] - 3, c[1] - 7, 11, 14, 0x4b5236, 1.5); box(fx, c[0] - 1, c[1] - 1.2, 7, 2.4, 0xc9a94a, 0.5); } const lean = 1 - ease((u - 0.45) / 0.2) + ease((u - 0.85) / 0.15);
    return { g: 'hang', l: b, r: a, h: [4 + 5 * lean, y * 0.2, y * 0.02], f: 12 * lean, w: (y / 60) * lean };
  },
  // su propio equipo: abre las bolsas del chaleco y mira qué hay
  pouch({ s, fx }) { const u = (s / 2.8) % 1, n = Math.floor(s / 2.8) % 3, Q = [[13, -7], [12, 6], [4, -17]][n], a = way(u, [[0, [18, -10]], [0.2, Q], [0.5, [Q[0] + 1, Q[1] + 1]], [0.68, [25, -7]], [0.85, [25, -7]], [1, [18, -10]]]); if (u > 0.55 && u < 0.95) box(fx, a[0], a[1] - 2.5, 9, 5, 0x35382c); return { g: 'low', l: a, h: [4, -1, -0.1 + S(s) * 0.05] }; },
  // desactivar una mina: sondea con cuidado, aparta la tierra, sujeta el cuerpo y desenrosca la espoleta
  disarm({ t, s, fx }) {
    const dig = t < 0.4, r = dig ? [44 + S(s * 5) * 3, 4 + C(s * 3.1) * 6] : [45 + C(s * 5) * 2.6 * (t < 0.92 ? 1 : 0), 1 + S(s * 5) * 2.6 * (t < 0.92 ? 1 : 0)], l = dig ? [36, -8] : [44, -7]; if (dig) fx.lineStyle(1.4, 0xb8bcc0).moveTo(r[0], r[1]).lineTo(r[0] + 11, r[1] - 3).lineStyle(0); else { fx.beginFill(0x5a5a44).drawCircle(47, 0, 9).endFill().beginFill(0x3c3c2e).drawCircle(47, 0, 4).endFill(); }
    return { g: 'hang', l, r, h: [9, 0, S(s * 0.7) * 0.05], f: 13 };
  },
  // colocar una carga: la saca, la pega con las dos manos, tiende el cable y lo comprueba
  plant({ t, s, fx }) {
    const p = way(t, [[0, [14, 12]], [0.12, [8, 17]], [0.3, [44, 3]], [0.62, [43, 4]], [0.8, [32, 10]], [1, R0]]), q = way(t, [[0, L0], [0.28, [42, -8]], [0.62, [43, -7]], [0.8, [44, -2]], [1, L0]]), at = t < 0.3 ? p : [44, -1]; if (t > 0.1) { box(fx, at[0] - 4, at[1] - 6, 12, 12, 0x6b6a48, 1.5); box(fx, at[0] - 2, at[1] - 1, 8, 2, 0x2b2b26, 0.5); if (t > 0.62) { fx.lineStyle(1, 0xc84a34).moveTo(at[0], at[1]).quadraticCurveTo(38, 12, p[0], p[1]).lineStyle(0); if (S(s * 14) > 0) fx.beginFill(0xff4a30).drawCircle(at[0] + 5, at[1] + 3, 1.2).endFill(); } }
    return { g: 'hang', l: q, r: [p[0] + (t > 0.3 && t < 0.62 ? S(s * 9) * 1.5 : 0), p[1]], h: [7, 0, 0.05], f: 9 };
  },
  // papeles: los junta, los mira un momento y al chaleco
  grab({ t, s, fx }) { const r = way(t, [[0, R0], [0.25, [46, 6]], [0.45, [43, 4]], [0.6, [27, 5]], [0.8, [27, 5]], [1, [9, 6]]]), l = way(t, [[0, L0], [0.25, [45, -8]], [0.45, [42, -5]], [0.6, [27, -8]], [0.8, [27, -8]], [1, [12, -5]]]); if (t > 0.3 && t < 0.96) { const c = mix(l, r, 0.5); box(fx, c[0] - 2, c[1] - 6, 9, 12, 0xe6e0cc, 0.5); fx.lineStyle(0.7, 0x8a8676).moveTo(c[0], c[1] - 3).lineTo(c[0], c[1] + 3).moveTo(c[0] + 2.5, c[1] - 3).lineTo(c[0] + 2.5, c[1] + 3).lineStyle(0); } return { g: 'hang', l, r, h: [6, 0, S(s * 3) * 0.06 * (t > 0.55 ? 1 : 0)], f: 6 * (1 - ease((t - 0.45) / 0.15)) }; },
  // cortar las bridas de un rehén: una mano sujeta las muñecas y la otra sierra
  untie({ t, s, fx }) { const q = hold(t, 0.15, 0.9), r = [44 + S(s * 11) * 3 * (t < 0.8 ? 1 : 0), 5]; if (t < 0.85) { fx.beginFill(0xb9bcc0).drawPolygon([r[0] + 2, r[1] - 1, r[0] + 11, r[1] - 4, r[0] + 3, r[1] - 3.5]).endFill(); } return { g: 'back', l: mix(L0, [44, -6], q), r: mix(R0, r, q), h: [8, 0, 0.08], f: 9 * q }; },
  // esposar, por detrás: una mano en el hombro; con la otra saca las esposas del cinturón, cierra la primera en su muñeca derecha y se la lleva a la espalda; suelta el
  // hombro, trae la izquierda, cierra la segunda y lo cachea por los costados. Las muñecas están donde las pone él (presa), a unos 60 cm
  cuff({ t, s, fx }) {
    const X = 60, W = [X - 14, 3.6], V = [X - 14, -3.6], j = S(s * 13) * 0.7, click = (a) => (t > a && t < a + 0.05 ? S((t - a) / 0.05 * Math.PI) * 2.4 : 0), pat = ease((t - 0.76) / 0.06), pp = S(s * 8) * 4;
    let r = way(t, [[0, R0], [0.1, [-2, 21]], [0.24, [X + 2, 24]], [0.27, [X + 2, 24]], [0.44, W], [0.72, W]]), l = way(t, [[0, L0], [0.1, [X - 2, -14]], [0.44, [X - 3, -12]], [0.5, [X + 4, -24]], [0.66, V], [0.76, V]]);
    if (t > 0.27 && t < 0.72) r = [r[0] + j * 0.4, r[1] + click(0.28) + click(0.68)]; if (t > 0.76) { r = mix(W, [X - 6 + pp, 19], pat); l = mix(V, [X - 6 - pp, -19], pat); } if (t > 0.07 && t < 0.3) cuffs(fx, [r[0] + 3, r[1]], null, 0.95);
    return { g: 'back', l, r, h: [5, t < 0.44 ? 2 : -1, (t < 0.44 ? 0.14 : -0.08) + S(s * 1.3) * 0.05], f: 7 + 2 * (1 - pat), w: (t > 0.3 && t < 0.46 ? -0.12 : t > 0.52 && t < 0.68 ? 0.12 : 0) };
  },
  // ariete: dos manos, balanceo atrás y golpe
  ram({ t, fx }) { const b = ease(t / 0.55) * 14 - ease((t - 0.62) / 0.1) * 34 + ease((t - 0.82) / 0.18) * 14, x = 34 - b; fx.beginFill(0x1b1d1f).drawRoundedRect(x - 22, -2, 62, 10.5, 4).endFill().beginFill(0x3a3e42).drawRoundedRect(x - 20, 0, 58, 2.6, 1.3).endFill().beginFill(0x6b7075).drawRoundedRect(x + 37, -3, 6, 12.5, 2).endFill(); return { g: 'hang', l: [x + 18, -5], r: [x - 12, 10], h: [6, 2, 0], f: 8 - b * 0.35, w: -b * 0.012 }; },
  // táser: brazo derecho estirado, pistola amarilla
  taser({ t, fx }) { const k = hold(t, 0.12, 0.8), r = mix(R0, [52, 2], k), l = mix(L0, [48, -3], k); if (k > 0.3) fx.beginFill(0xe2bf3c).drawRoundedRect(r[0] + 1, r[1] - 2.2, 14, 4.2, 1.4).endFill().beginFill(0x1b1c1e).drawRoundedRect(r[0] + 12, r[1] - 2.6, 5, 5, 1).endFill(); return { g: 'hang', l, r, h: [4, 0, 0], f: 4 }; },
  // espray: brazo izquierdo estirado con el botecito
  spray({ t, fx }) { const k = hold(t, 0.1, 0.85), l = mix(L0, [50, -4], k); if (k > 0.3) fx.beginFill(0x1a1b1d).drawRoundedRect(l[0] - 1, l[1] - 2.6, 9, 5.2, 1.6).endFill().beginFill(0xc9652a).drawRoundedRect(l[0] + 7.5, l[1] - 2, 3.4, 4, 1).endFill(); return { g: 'hang', l, r: R0, h: [4, -1, 0], f: 4 }; },
  // atender a quien está en el suelo
  mend({ t, s, fx }) { const o = s * 9, r = [42 + C(o) * 6, S(o) * 6]; if (t < 0.9) box(fx, r[0] - 3, r[1] - 2.5, 6, 5, 0xf2efe8, 2); return { g: 'back', l: [40, -7], r, h: [7, 0, 0.06], f: 8 }; },
  // la puerta no abre: sacude el pomo dos veces
  trylock({ t, s }) { const q = hold(t, 0.25, 0.75); return { g: 'one', l: mix(L0, [48 + S(s * 38) * 2.4 * q, -5], q), h: [3 * q, -2 * q, -0.1 * q], f: 4 * q }; },
  // comprobar la munición: saca el cargador a medias, lo mira y lo devuelve de un golpe
  check({ t, fx, G }) { const m = [(G.grip[0] + G.sup[0]) / 2, 9], l = way(t, [[0, [G.sup[0], -2]], [0.18, m], [0.36, [23, -8]], [0.62, [23, -8]], [0.78, m], [0.84, [m[0], m[1] - 3]], [1, [G.sup[0], -2]]]); if (t > 0.2 && t < 0.78) { box(fx, l[0] - 2, l[1] - 3.5, 5, 9, 0x2a2b2c); box(fx, l[0] - 1.4, l[1] - 3.2, 3.8, 1.8, 0xc9a04a, 0.4); } return { g: 'one', l, h: [3, -2 * hold(t), -0.22 * hold(t, 0.3, 0.7)] }; },
  // granada agachado: por abajo, rodándola
  throwlow({ t, fx, G }) { const r = way(t, [[0, [G.grip[0], G.grip[1] + 2]], [0.4, [-14, 27]], [0.56, [46, 17]], [0.7, [42, 13]], [1, [G.grip[0], G.grip[1]]]]); if (t < 0.52) { fx.beginFill(0x3e4530).drawCircle(r[0] + 2, r[1], 4).endFill(); box(fx, r[0] + 3, r[1] - 3.5, 3.5, 2, 0x9a9a8c, 0.4); } return { g: 'left', r, h: [2, 2, 0.12 * (1 - t)], f: 6 * hold(t, 0.4, 0.6), w: t < 0.4 ? 0.42 * (t / 0.4) : 0.42 * Math.max(0, 1 - (t - 0.4) / 0.16) - 0.12 * hold(t, 0.55, 0.7) }; },
  // hablar con alguien: arma baja y la palma abierta, sin apuntar a nadie
  talk({ s, k, fx }) { const a = [31 + S(s * 2.3) * 4, -15 + C(s * 1.7) * 5]; fx.beginFill(k.skin).drawEllipse(a[0] + 4, a[1], 3.6, 2.8).endFill(); return { g: 'low', l: a, h: [2, -1, S(s * 1.4) * 0.13] }; },
  // un apretón de manos y una palmada: usa las dos, así que el arma queda cruzada sobre el pecho, colgando de la correa
  shake({ t, s }) { const q = hold(t), p = t < 0.6 ? S(s * 13) * 2 : 0; return { g: 'chest', r: mix(R0, [44, 5 + p], q), l: t > 0.55 ? mix(L0, [42, -15 + Math.abs(S(s * 11)) * 3], hold((t - 0.55) / 0.45)) : L0, h: [2 * q, 0, 0.04], f: 4 * q }; },
  // en la pila: aprieta el hombro del de delante
  stap({ t }) { const q = hold(t, 0.35, 0.65); return { g: 'one', l: mix(L0, [47, -10], q), h: [2 * q, 0, 0], f: 3 * q }; },
  // señas: «seguidme» (el brazo barre de atrás adelante), «alto» (puño arriba), «allí» (señala), «a mí» (círculo sobre la cabeza), «al suelo»
  sfollow({ t, s, k, fx }) { const q = hold(t, 0.16, 0.84), v = (s * 1.9) % 1, a = v < 0.6 ? mix([-12, -34], [34, -22], ease(v / 0.6)) : mix([34, -22], [-12, -34], ease((v - 0.6) / 0.4)), l = mix(L0, a, q); palm(fx, k, l); return { g: 'one', l, h: [0, -2 * q, -0.55 * q] }; },
  shold({ t, k, fx }) { const q = hold(t, 0.14, 0.8), l = mix(L0, [11, -23], q); fx.beginFill(0x000000, 0.18 * q).drawCircle(l[0] + 3, l[1] + 3, 7).endFill(); fx.beginFill(k.glove ?? k.skin).drawCircle(l[0], l[1], 5.4 * (0.75 + 0.35 * q)).endFill(); return { g: 'one', l, h: [0, 0, 0] }; },
  smove({ t, k, fx }) { const q = hold(t, 0.2, 0.75), l = mix(L0, [55, -16], q); fx.lineStyle(2.4, k.skin).moveTo(l[0] + 2, l[1]).lineTo(l[0] + 8 * q + 2, l[1] + 1).lineStyle(0); return { g: 'one', l, h: [2 * q, -1, -0.12 * q], w: 0.1 * q }; },
  srally({ t, s, k, fx }) { const q = hold(t, 0.16, 0.84), l = mix(L0, [14 + C(s * 9) * 9, -25 + S(s * 9) * 9], q); fx.beginFill(0x000000, 0.16 * q).drawCircle(l[0] + 4, l[1] + 4, 6).endFill(); palm(fx, k, l, 1.15); return { g: 'one', l, h: [0, 2 * q, 0.1] }; },
  sdown({ t, s, k, fx }) { const q = hold(t, 0.16, 0.84), l = mix(L0, [44 + S(s * 11) * 2.5, -13], q); palm(fx, k, l, 1 - 0.12 * S(s * 11)); return { g: 'one', l, h: [1, -1, -0.06] }; },
  // beber: la cantimplora sale de la cadera, a la boca con la cabeza atrás, y vuelve
  drink({ t, fx }) { const l = way(t, [[0, L0], [0.14, [-5, -23]], [0.3, [15, -4]], [0.72, [16, -4]], [0.88, [-5, -23]], [1, L0]]), up = hold(t, 0.32, 0.7); if (t > 0.13 && t < 0.89) { box(fx, l[0] - 1, l[1] - 4, 11, 7, 0x4c5a3a, 3); box(fx, l[0] - 3, l[1] - 1.6, 3, 3, 0x20221c, 1); } return { g: 'one', l, h: [-3 * up, 0, 0] }; },
  // prismáticos: barre despacio el horizonte
  binos({ t, s, fx }) { const q = hold(t, 0.12, 0.9), a = S(s * 0.9) * 0.38 * q; if (q > 0.6) { const c = C(a), n = S(a); for (const d of [-3.6, 3.6]) fx.beginFill(0x1f211d).drawCircle(20 * c - d * n + 2, 20 * n + d * c, 3.5).drawCircle(26 * c - d * n + 2, 26 * n + d * c, 4.2).endFill().beginFill(0x3a5560, 0.8).drawCircle(27.5 * c - d * n + 2, 27.5 * n + d * c, 2.5).endFill(); } return { g: 'hang', l: mix(L0, [22 * C(a) + 9 * S(a), 22 * S(a) - 9], q), r: mix(R0, [22 * C(a) - 9 * S(a), 22 * S(a) + 9], q), h: [1, 0, a], w: a * 0.4 }; },
  // el plano desplegado: lo sujeta con una mano y sigue la ruta con el dedo
  map({ t, s, k, fx }) { const q = hold(t, 0.1, 0.92), u = 0.5 + S(s * 0.9) * 0.5, F = [31 + u * 10 + S(s * 4), -8 + u * 18]; if (q > 0.7) { fx.beginFill(0x000000, 0.2).drawRect(26, -14, 24, 32).endFill(); box(fx, 24, -16, 24, 32, 0xd9cfae, 0.8); fx.lineStyle(0.8, 0x9a8f6c).moveTo(32, -16).lineTo(32, 16).moveTo(40, -16).lineTo(40, 16).lineStyle(1.2, 0xb4553a).moveTo(28, -10).quadraticCurveTo(38, -4, 34, 4).quadraticCurveTo(32, 9, 43, 12).lineStyle(1, 0x5d7f86).moveTo(24, 6).quadraticCurveTo(34, 2, 48, -8).lineStyle(0); fx.beginFill(k.glove).drawCircle(F[0], F[1], 4.3).endFill().beginFill(k.glove).drawCircle(26, -15, 4).endFill(); } return { g: 'hang', l: mix(L0, [28, -17], q), r: mix(R0, F, q), h: [5, 0, S(s * 0.9) * 0.12], f: 3 }; },
  // se estira: brazos arriba y afuera, el cuerpo se alarga
  stretch({ t }) { const q = hold(t, 0.35, 0.6); return { g: 'hang', l: mix(L0, [-14, -44], q), r: mix(R0, [-10, 45], q), h: [-3 * q, 0, 0.1 * S(t * 6)], up: 1 + 0.05 * q, w: S(t * 5) * 0.08 }; },
  // se seca el sudor con la manga y se ajusta el casco
  wipe({ t, s }) { const l = way(t, [[0, L0], [0.25, [15, -9]], [0.5, [15, 7]], [0.62, [6, -11]], [0.85, [6, -11]], [1, L0]]); return { g: 'one', l, h: [0, 0, t > 0.6 && t < 0.86 ? S(s * 16) * 0.08 : -0.1 * hold(t)] }; },
  // se ata la bota, rodilla en tierra
  lace({ t, s }) { const q = hold(t, 0.16, 0.86), j = S(s * 8) * 2.2 * (t > 0.2 && t < 0.8 ? 1 : 0), pull = ease((t - 0.62) / 0.08) - ease((t - 0.76) / 0.08); return { g: 'hang', l: mix(L0, [31 + j * 0.4, -7 - j - pull * 5], q), r: mix(R0, [31 - j * 0.4, 1 + j + pull * 5], q), h: [6 * q, -2 * q, -0.1 * q], f: 8 * q }; },
  // mira la hora: gira la muñeca y levanta la vista
  watch({ t, fx }) { const q = hold(t, 0.26, 0.7), l = mix(L0, [19, -5], q); if (q > 0.6) fx.beginFill(0x15171a).drawCircle(l[0] - 4, l[1] - 2.2, 2.3).endFill().beginFill(0x9fb7a8, 0.8).drawCircle(l[0] - 4, l[1] - 2.2, 1.3).endFill(); return { g: 'one', l, h: [2 * q, -1 * q, -0.24 * q] }; },
  // suelta el cuello y los hombros
  roll({ t, s }) { const q = hold(t, 0.2, 0.8); return { g: 'low', l: [24, -14], h: [C(s * 3.4) * 2.4 * q, S(s * 3.4) * 2.4 * q, S(s * 3.4) * 0.3 * q], w: S(s * 1.7) * 0.07 * q, up: 1 + 0.02 * S(s * 3.4) * q }; },
  // se sacude el polvo del pecho y de la manga
  dust({ t, s, fx }) { const q = hold(t, 0.18, 0.84), u = S(s * 17), a = t < 0.5 ? [12 + u * 3, 4 + u * 6] : [7 + u * 7, 21 + u * 2]; if (Math.abs(u) > 0.8 && q > 0.8) fx.beginFill(0xd8c49a, 0.28).drawCircle(a[0] + 6, a[1] + 3, 4).endFill(); return { g: 'one', l: mix(L0, a, q), h: [2 * q, 1 * q, 0.16 * q] }; },
  // saludo militar: la mano, plana, al borde del casco
  salute({ t, k, fx }) { const q = hold(t, 0.22, 0.74), r = mix(R0, [13, 11], q); if (q > 0.7) fx.beginFill(k.glove ?? k.skin).drawEllipse(r[0] + 1, r[1] - 3, 2, 4.4).endFill(); return { g: 'left', r, h: [0, 0, 0], up: 1 + 0.02 * q }; },
  // puño en alto: sitio tomado
  fist({ t, s, k, fx }) { const q = hold(t, 0.2, 0.78), b = Math.max(0, S(s * 10)) * 5 * q, l = mix(L0, [15 + b, -24], q), z = 1 + 0.2 * q; fx.beginFill(0x000000, 0.16 * q).drawCircle(l[0] + 4, l[1] + 4, 6).endFill().beginFill(k.glove ?? k.skin).drawCircle(l[0], l[1], 5 * z).endFill(); return { g: 'one', l, h: [0, -1, -0.08 * q], up: 1 + 0.03 * q }; },
  // radio: descuelga el microteléfono del hombro, se lo lleva a la boca con el cable colgando, habla y lo devuelve. El arma, colgada
  radio({ t, s, k, fx }) { const q = ease(Math.min(s / 0.45, (1 - t) * 8)), l = mix([4, -16], [16, -8.5], q), n = S(s * 7) * 0.04 * q; fx.lineStyle(1.3, 0x16181a).moveTo(-7, -13).bezierCurveTo(-2, -27, 9, -25, l[0] - 1, l[1] - 3).lineStyle(0); if (q > 0.15) { box(fx, l[0] - 2.4, l[1] - 6, 5, 11, 0x202322, 1.8); fx.beginFill(0x3b403d).drawCircle(l[0] + 0.4, l[1] - 3.6, 1.7).drawCircle(l[0] + 0.4, l[1] + 3, 1.7).endFill().beginFill(k.glove).drawCircle(l[0] - 1.6, l[1], 3.6).endFill(); } return { g: 'one', l, h: [0.6 * q, -2 * q, -0.2 * q + n], w: S(s * 1.3) * 0.03 }; },
  // recién aterrizado: rodilla en tierra, recoge las cuerdas mano sobre mano, suelta el atalaje y coge el arma
  chute({ t, s, fx }) { const v = s * 1.7, u = v % 1, e = Math.floor(v) % 2, far = [48, -6], nr = [20, -4], a = mix(far, nr, ease(u)), b = mix(nr, far, ease(u)), pull = t < 0.66, z = ease((t - 0.66) / 0.1), c1 = [9, -8 - S(s * 12)], c2 = [9, 7 + S(s * 12)], l = pull ? (e ? a : b) : mix(e ? a : b, c1, z), r = pull ? (e ? [b[0], b[1] + 9] : [a[0], a[1] + 9]) : mix([30, 6], t > 0.9 ? R0 : c2, z); if (pull) { fx.lineStyle(0.9, 0xd9d6c4, 0.9); for (const k of [-3, 0, 3]) fx.moveTo(l[0], l[1]).lineTo(80, k * 5 + S(s * 3 + k) * 4).moveTo(r[0], r[1]).lineTo(80, k * 5 - 3); fx.lineStyle(0); } fx.lineStyle(2.2, 0x6f6c50).moveTo(-8, -11).lineTo(12, -9).moveTo(-8, 11).lineTo(12, 9).lineStyle(0); return { g: 'hang', l, r, h: [4, 0, pull ? S(s * 1.7) * 0.05 : S(s * 2) * 0.3], f: pull ? 5 - 4 * ease(u) : 2 }; },
  // ---- civiles
  // saluda con el brazo en alto
  wave({ t, s, k, fx }) { const q = hold(t, 0.18, 0.84), r = mix([4, 21], [20 + S(s * 9) * 3, 25 + S(s * 9) * 8], q); fx.beginFill(0x000000, 0.14 * q).drawCircle(r[0] + 4, r[1] + 4, 5).endFill().beginFill(k.skin).drawEllipse(r[0] + 3, r[1], 3.8, 3.2).endFill(); return { l: [5, -20], r, h: [1, 0, 0.1 * q] }; },
  // «marchaos»: empuja el aire con la mano, dos y tres veces, y el puño al final
  shoo({ t, s, k, fx }) { const q = hold(t, 0.12, 0.86), v = S(s * 8), r = t < 0.62 ? [30 + v * 13, 12 + v * 3] : [25 + v * 4, 14]; const R = mix([4, 21], r, q); fx.beginFill(k.skin).drawEllipse(R[0] + 2, R[1], t < 0.62 ? 4 : 3.4, t < 0.62 ? 3 : 3.6).endFill(); return { l: mix([4, -21], [14, -20], q), r: R, h: [3 * q, 0, S(s * 5) * 0.12], f: 3 * q + v }; },
  // un vecino coge un arma: se agacha, aparta la manta, saca el fusil envuelto y lo monta
  armup({ t, s, fx }) { const dig = t < 0.42, u = ease((t - 0.42) / 0.22), rack = t > 0.72 && t < 0.92 ? S((t - 0.72) / 0.2 * Math.PI) : 0, r = dig ? [40 + S(s * 9) * 4, 5 + C(s * 7) * 3] : mix([42, 6], [12, 9], u), l = dig ? [41 - S(s * 9) * 4, -7] : mix([44, -6], [30 - rack * 9, -3], u); if (t < 0.64) { fx.beginFill(0x6a5236, 0.95 * (1 - u)).drawPolygon([32, -16, 58, -12, 60, 12, 36, 17]).endFill().beginFill(0x7f6644, 0.9 * (1 - u)).drawPolygon([36, -11, 54, -8, 52, 9, 39, 11]).endFill(); } if (t > 0.3) { const a = [r[0], r[1]], b = [l[0], l[1]], d = Math.atan2(b[1] - a[1], b[0] - a[0]), c = C(d), n = S(d), at = (x, y) => [a[0] + x * c - y * n, a[1] + x * n + y * c]; fx.lineStyle({ width: 4.6, color: 0x5d3f22, cap: 'round' }).moveTo(...at(-17, 1.6)).lineTo(...at(-3, 0)).lineStyle({ width: 4, color: 0x1c1d1e, cap: 'round' }).moveTo(...at(-2, 0)).lineTo(...at(26, 0)).lineStyle({ width: 1.9, color: 0x1c1d1e }).moveTo(...at(26, 0)).lineTo(...at(47, 0)).lineStyle({ width: 3.4, color: 0x3a2a1a }).moveTo(...at(9, 1)).quadraticCurveTo(...at(13, 6), ...at(20, 9)).lineStyle(0); } return { l, r, h: [6 * (1 - u), 0, S(s * 4) * 0.14 * (dig ? 1 : 0.3)], f: 9 * (1 - u) }; },
  // corre encogido, con las manos sobre la cabeza
  runcover({ s }) { const j = S(s * 11) * 1.6; return { l: [2 + j, -10], r: [2 - j, 10], h: [4, 0, S(s * 5) * 0.12], f: 5 }; },
  // señala un sitio
  point({ t, k, fx }) { const q = hold(t, 0.2, 0.8), r = mix([4, 21], [55, 9], q); fx.lineStyle(2.2, k.skin).moveTo(r[0], r[1]).lineTo(r[0] + 7 * q, r[1]).lineStyle(0); return { l: [6, -20], r, h: [1, 0, 0.08 * q] }; },
  // de rodillas ante un muerto: se dobla, se lleva las manos a la cara, le toca
  mourn({ s }) { const u = (s / 5.2) % 1, q = ease(Math.min(u / 0.2, (0.6 - u) / 0.15)), c = S(s * 6) * 0.8; return { l: mix([39, -8], [15, -5 + c * 0.3], q), r: mix([41, 7], [15, 5 - c * 0.3], q), h: [6 + 3 * S(s * 1.2), 0, S(s * 1.2) * 0.1], f: 8 + 5 * S(s * 1.2) }; },
  // al teléfono, moviendo la otra mano
  phone({ s, k, fx }) { fx.beginFill(0x15171a).drawRoundedRect(3, 9, 7, 4, 1).endFill(); return { l: [20 + S(s * 2.1) * 8, -20 + C(s * 1.6) * 6], r: [7, 13], h: [0, 1, 0.16 + S(s * 0.8) * 0.1] }; },
  // un vaso de té, a sorbos
  tea({ s, fx }) { const u = (s / 6) % 1, q = u < 0.3 ? S((u / 0.3) * Math.PI) : 0, r = mix([22, 9], [14, 3], q); fx.beginFill(0xd8d2c0).drawCircle(r[0] + 3, r[1], 3).endFill().beginFill(0x9a5a24).drawCircle(r[0] + 3, r[1], 2.1).endFill(); return { l: [16, -9], r, h: [-2 * q, 0, S(s * 0.6) * 0.1] }; },
};
function palm(fx, k, p, z = 1) { fx.beginFill(k.glove ?? k.skin).drawEllipse(p[0] + 3, p[1], 4.4 * z, 3.4 * z).endFill(); }
export const KNEEL = /^(search|disarm|plant|untie|cuff|presa|preso|mend|map|mourn|sit|tea|lace|chute|armup)$/;
export const CIVIL = /^(hands|cower|sit|sweep|carry|runcover|point|mourn|phone|tea|wave|shoo|armup)$/;
