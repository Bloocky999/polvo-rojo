// Lo que sale por la boca del cañón. Fotos de referencia de alta velocidad: el fogonazo no nace pegado a la boca, deja un hueco oscuro y se enciende unos
// centímetros por delante, donde el gas sin quemar se junta con el aire; por las ranuras del apagallamas asoman lenguas cortas a los lados; y los gases
// del freno de boca salen casi perpendiculares, en abanicos anchos, deshilachados y medio transparentes, que se frenan en seco y se los lleva el viento.
// Las texturas se calculan aquí, con ruido turbulento
import { rnd, clamp } from '../core/util.js';
import { WEAPONS } from '../sim/weapons.js';
import { PORT } from './gunArt.js';
const PX = window.PIXI;
// L: largo de la llama (m) · w: ancho respecto al largo · star: lenguas por las ranuras (m) · jet: chorros de gas [ángulo, fuerza izquierda,
// fuerza derecha, cuántas cámaras] · back: a qué distancia por detrás de la boca salen (m) · plume: humo hacia delante · hot: motas de pólvora encendidas
const K = {
  m4: { L: 0.5, w: 0.5, star: 0.2, jet: [1.2, 0.6, 0.6, 1], back: 0.03, plume: 0.7, hot: 0.4 }, m249: { L: 0.72, w: 0.5, star: 0.24, jet: [1.2, 0.65, 0.65, 1], back: 0.03, plume: 0.9, hot: 0.8 },
  mk14: { L: 0.7, w: 0.46, star: 0.22, jet: [1.35, 0.85, 0.85, 1], back: 0.03, plume: 0.9, hot: 0.5 }, g19: { L: 0.34, w: 0.62, star: 0, jet: [0.8, 0.16, 0.16, 1], back: 0, plume: 0.45, hot: 0.6 },
  akm: { L: 0.85, w: 0.6, star: 0, jet: [1, 0.25, 0.85, 1], back: 0.02, plume: 1, hot: 1 }, rpk: { L: 0.8, w: 0.55, star: 0, jet: [0.9, 0.35, 0.35, 1], back: 0, plume: 1, hot: 0.8 },
  ak74: { L: 0.42, w: 0.5, star: 0, jet: [1.5, 1, 1, 2], back: 0.035, plume: 0.6, hot: 0.4 }, svd: { L: 0.75, w: 0.4, star: 0.26, jet: [1.15, 0.6, 0.6, 1], back: 0.05, plume: 0.9, hot: 0.4 },
  pkm: { L: 1, w: 0.5, star: 0.28, jet: [1.15, 0.7, 0.7, 1], back: 0.03, plume: 1.2, hot: 1 }, m240_t: { L: 0.95, w: 0.5, star: 0.28, jet: [1.15, 0.7, 0.7, 1], back: 0.03, plume: 1.2, hot: 1 },
  m1014: { L: 0.95, w: 0.62, star: 0, jet: [0.75, 0.4, 0.4, 1], back: 0, plume: 1.4, hot: 2.4 }, dshk: { L: 1.5, w: 0.5, star: 0, jet: [1.75, 1.7, 1.7, 2], back: 0.05, plume: 1.8, hot: 1.4 }, m2: { L: 1.6, w: 0.44, star: 0, jet: [0.85, 0.8, 0.8, 1], back: 0, plume: 1.9, hot: 1.6 },
};
K.m4gl = K.m4; K.pkm_t = K.pkt = K.pkm;

// ------------------------------------------------ ruido
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 974711) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hash(i, j, s), q = hash(i + 1, j, s), r = hash(i, j + 1, s), t = hash(i + 1, j + 1, s); return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b; };
const fbm = (x, y, s, n = 5) => { let v = 0, a = 0.5, m = 0; for (let k = 0; k < n; k++) { v += a * noise(x, y, s + k * 17); m += a; a *= 0.53; x = x * 2.03 + 5.1; y = y * 2.03 + 1.7; } return v / m; };
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function tex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), D = x.createImageData(w, h), d = D.data, o = [0, 0, 0, 0]; for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { f((i + 0.5) / w, (j + 0.5) / h * 2 - 1, o); d[k] = o[0]; d[k + 1] = o[1]; d[k + 2] = o[2]; d[k + 3] = o[3]; } x.putImageData(D, 0, 0); return PX.Texture.from(c, { mipmap: PX.MIPMAP_MODES.ON }); }
// de la temperatura al color: blanco amarillento por dentro, naranja, y rojo que se deshace por fuera
const fire = (h, o) => { h = clamp(h, 0, 1.25); o[0] = 255; o[1] = clamp(62 + 215 * ss(0.12, 0.95, h), 0, 250); o[2] = clamp(12 + 225 * ss(0.5, 1.15, h), 0, 225); o[3] = 255 * ss(0.03, 0.55, h); };
// llama de frente: u, de la boca hacia fuera · g: hueco oscuro, en tanto por uno
const cone = (s, g) => tex(256, 128, (u, v, o) => {
  const wx = (fbm(u * 5, v * 2.4, s) - 0.5) * 0.36, wy = (fbm(u * 5 + 9, v * 2.4, s + 5) - 0.5) * 0.55, U = u + wx * u, V = v + wy * ss(0.05, 0.6, u), W = 0.1 + 0.6 * Math.pow(ss(0, 0.62, U), 0.8) * (1 - 0.72 * ss(0.5, 1.02, U)); // ancho: abre deprisa y se cierra en punta rota
  const body = ss(g, g + 0.13, U) * (1 - ss(0.62, 0.98, U + (fbm(v * 5, 3, s + 9) - 0.5) * 0.4)), r = Math.abs(V) / W, n = fbm(u * 7 - 2, v * 5.5, s + 21), h = body * (1.22 - r * 1.08) * (0.22 + 1.45 * n), base = (1 - ss(0.015, 0.055, u)) * (1 - ss(0.05, 0.13, Math.abs(v))) * 1.1; // el punto encendido en la misma boca
  const neck = (1 - ss(g + 0.05, g + 0.3, u)) * (1 - ss(0.02, 0.05 + 0.16 * u, Math.abs(v))) * (0.42 + 0.4 * n); // en el hueco, un hilo rojizo la une a la boca
  fire(Math.max(h, base, neck), o);
});
// lenguas que asoman por las ranuras, en lazo: dos lóbulos a los lados y agujas entre medias. Centro en la boca
const star = (s) => tex(192, 192, (u, v, o) => { const x = u * 2 - 1, y = v, r = Math.hypot(x, y), a = Math.atan2(y, x), side = Math.pow(Math.abs(Math.sin(a - 0)), 1.6) * (x > -0.35 * Math.abs(y) - 0.05 ? 1 : 0.35), n = fbm(a * 4.2 + 20, r * 1.6, s, 4), sp = Math.pow(noise(a * 6.5 + 40, 0.5, s + 3), 1.5), R = (0.18 + 0.82 * sp) * (0.25 + 0.75 * side); fire((1 - ss(R * 0.35, R * (0.75 + 0.5 * n), r)) * (1.15 - 0.55 * r) * (0.55 + 0.8 * n), o); });
// abanico de gas a presión: hebras que salen del mismo punto y se deshacen por el borde. u: lejos de la ranura
const fan = (s, half) => tex(256, 160, (u, v, o) => { const y = v * 0.62, r = Math.hypot(u, y), a = Math.atan2(y, Math.max(1e-3, u)) / half, warp = (fbm(u * 4, v * 3, s) - 0.5) * 0.7 * u, A = a + warp, hair = fbm(A * 5.5 + 30, r * 2.1, s + 4, 5), curl = fbm(u * 8 + warp * 4, v * 7, s + 11, 4), edge = 1 - ss(0.5, 1.05, Math.abs(A) + (hair - 0.5) * 0.7), len = 1 - ss(0.42, 0.98, r + (hair - 0.5) * 0.62), d = edge * len * ss(0.2, 0.72, hair * 0.62 + curl * 0.5) * (0.35 + 0.65 * ss(0.02, 0.2, r)) * (1 - 0.35 * r), l = 176 + 79 * ss(0.25, 0.7, curl); o[0] = l; o[1] = l * 0.985; o[2] = l * 0.95; o[3] = 255 * clamp(d * 1.25, 0, 1); });
// jirón de humo suelto
const wisp = (s) => tex(128, 128, (u, v, o) => { const x = u * 2 - 1, w1 = (fbm(x * 1.7 + 4, v * 1.7, s) - 0.5) * 1.1, w2 = (fbm(x * 1.7, v * 1.7 + 8, s + 2) - 0.5) * 1.1, r = Math.hypot(x + w1 * 0.55, v + w2 * 0.55), n = fbm(x * 2.6 + w1 * 2, v * 2.6 + w2 * 2, s + 7), d = (1 - ss(0.12, 0.82, r)) * ss(0.28, 0.72, n) * (1 - ss(0.8, 0.98, Math.max(Math.abs(x), Math.abs(v)))), l = 178 + 77 * ss(0.3, 0.7, n); o[0] = l; o[1] = l * 0.985; o[2] = l * 0.955; o[3] = 255 * clamp(d * 1.3, 0, 1); });

let T = null; const pick = (L) => L[(Math.random() * L.length) | 0];
export class Muzzle {
  constructor(fx) { this.fx = fx; T = T || { cone: [cone(3, 0.05), cone(14, 0.08), cone(27, 0.04), cone(41, 0.07)], star: [star(5), star(19), star(33)], fan: [fan(2, 0.42), fan(17, 0.5), fan(29, 0.46), fan(44, 0.54)], wisp: [wisp(1), wisp(12), wisp(23), wisp(37)] }; this.wisps = T.wisp; }
  smoke(x, y, o) { return this.fx.spawn(o.up ? 'high' : 'low', pick(T.wisp), Object.assign({ x, y, a1: 0, tint: 0xded9cf, wind: 1.1, vr: rnd(-0.7, 0.7), ez: 2.4 }, o)); }
  // (x, y): la boca · id: arma · a: quien dispara, si está a la vista
  shot(x, y, ang, id, a) {
    const F = this.fx, W = WEAPONS[id] || WEAPONS.m4, q = K[id] || K.m4, nt = F.g.night, c = Math.cos(ang), s = Math.sin(ang), day = W.fl ? W.fl[2] : 1, big = q.L >= 0.9, see = nt || Math.random() < day, L = q.L * rnd(0.72, 1.25) * (nt ? 1.2 : 1), life = big ? 0.058 : 0.045;
    if (see) { // cada tiro es distinto: unas veces una lengua larga, otras apenas el arranque
      const w = q.w * rnd(0.8, 1.25), p = F.spawn('fx', pick(T.cone), { x, y, s0: L, s1: L * 1.18, a0: 1, a1: 0.25, life, rot: ang + rnd(-0.05, 0.05), root: 1 }); p.sy = (Math.random() < 0.5 ? -1 : 1) * w * 2; F._apply(p);
      if (q.star) { const d = q.star * rnd(0.75, 1.25) * (nt ? 1.25 : 1) * 2, p2 = F.spawn('fx', pick(T.star), { x: x - c * q.back, y: y - s * q.back, s0: d, s1: d * 1.12, a0: 0.95, a1: 0.2, life: life * 0.8, rot: ang }); p2.sy = Math.random() < 0.5 ? -1 : 1; F._apply(p2); }
      if (q.jet[1] > 0.8 || q.jet[2] > 0.8) for (const d of [-1, 1]) { const g = d < 0 ? q.jet[1] : q.jet[2]; if (g < 0.5) continue; const l = (0.16 + 0.2 * g) * rnd(0.8, 1.25), p3 = F.spawn('fx', pick(T.cone), { x: x - c * q.back, y: y - s * q.back, s0: l, s1: l * 1.15, a0: 0.9, a1: 0.2, life: life * 0.8, rot: ang + d * q.jet[0], root: 1 }); p3.sy = 1; F._apply(p3); }
      F.spawn('fx', F.T.soft, { x: x + c * L * 0.45, y: y + s * L * 0.45, s0: L * 1.1, s1: L * 1.5, a0: 0.34, a1: 0, life, tint: 0xff9a48 }); // el resplandor en el propio humo
    } else F.spawn('fx', F.T.soft, { x, y, s0: 0.11, s1: 0.2, a0: 0.75, a1: 0, life: 0.035, tint: 0xffa858 }); // el apagallamas se la traga: solo un punto
    F.light(x + c * 0.15, y + s * 0.15, 1.35, (4.6 + L * 2.9) * (nt ? 1.4 : 1), [1.0, 0.7, 0.36], (1.4 + L * 1.2) * (nt ? 2.6 : see ? 1 : 0.55), 0.05, 5);
    for (let k = 0, n = (q.hot * rnd(0, 2.2)) | 0; k < n; k++) { const b = ang + rnd(-0.16, 0.16), v = rnd(9, 26); F.spawn('fx', F.T.spark, { x: x + c * 0.1, y: y + s * 0.1, vx: Math.cos(b) * v, vy: Math.sin(b) * v, s0: 0.016, life: rnd(0.05, 0.16), stretch: 0.012, a0: 0.95, a1: 0, drag: 0.01, tint: 0xffc890 }); } // granos de pólvora que aún arden
    this.jets(x, y, ang, q);
    // penacho hacia delante: fino al principio, se frena y se abre
    const n = big ? 4 : 2 + (q.plume > 0.8 ? 1 : 0); for (let k = 0; k < n; k++) { const u = (k + 0.4) / n, v = (2 + 6.5 * u) * rnd(0.75, 1.2) * (0.55 + 0.45 * q.plume), b = ang + rnd(-0.09, 0.09); this.smoke(x + c * 0.06, y + s * 0.06, { vx: Math.cos(b) * v, vy: Math.sin(b) * v, s0: 0.08, s1: rnd(0.36, 0.62) * (0.6 + 0.5 * q.plume) * (0.8 + 0.5 * u), sx: 1.35, rot: b, a0: (0.5 - 0.16 * u) * (big ? 1 : 0.8), life: rnd(0.55, 1.5) * (0.75 + 0.3 * q.plume), drag: 0.0025, vr: rnd(-0.3, 0.3) }); }
    if (big) for (let k = 0; k < 2; k++) { const b = ang + rnd(-0.6, 0.6), d = rnd(0.4, 1.3); this.smoke(x + Math.cos(b) * d, y + Math.sin(b) * d, { z: 0.05, vx: Math.cos(b) * rnd(0.6, 2.2), vy: Math.sin(b) * rnd(0.6, 2.2), s0: 0.25, s1: rnd(0.8, 1.5), a0: 0.34, life: rnd(0.7, 1.4), drag: 0.08, tint: 0xc9b48e, wind: 0.7, solid: 0.1 }); } // la onda de boca levanta el polvo del suelo
    // y un soplo por la ventana de expulsión
    const P = PORT[id], R = a && a.rig; if (P && R && R.gunPoint && R.gunId === id && Math.random() < 0.6) { const e = R.gunPoint((P[0] + P[2]) / 2, P[3] + 0.6), b = ang + 1.25 + rnd(-0.3, 0.3); this.smoke(e[0], e[1], { vx: Math.cos(b) * rnd(0.5, 1.4), vy: Math.sin(b) * rnd(0.5, 1.4), s0: 0.04, s1: rnd(0.12, 0.22), a0: 0.36, life: rnd(0.3, 0.7), drag: 0.05, up: 1 }); }
  }
  // los gases que salen de lado: un abanico que se despliega de golpe pegado a la ranura, y los jirones que deja flotando
  jets(x, y, ang, q) {
    const F = this.fx, [t, l, r, ports] = q.jet; for (const d of [-1, 1]) { const g = d < 0 ? l : r; if (g < 0.1) continue; for (let m = 0; m < ports; m++) {
      const bk = q.back + m * 0.022 * (g > 1.2 ? 2 : 1), ox = x - Math.cos(ang) * bk, oy = y - Math.sin(ang) * bk, a = ang + d * (t + m * 0.16) + rnd(-0.08, 0.08), S = (0.26 + 0.42 * g) * rnd(0.82, 1.2) * (m ? 0.82 : 1), p = F.spawn('low', pick(T.fan), { x: ox, y: oy, z: 1.2, s0: S * 0.35, s1: S * 1.15, a0: clamp(0.42 + 0.2 * g, 0, 0.75), a1: 0, life: rnd(0.2, 0.34) * (0.85 + 0.4 * g), rot: a, root: 1, ez: 4, tint: 0xe6e1d6, wind: 0.5 }); p.sy = Math.random() < 0.5 ? -1 : 1; F._apply(p);
      const n = g > 0.75 ? 3 : 2; for (let k = 0; k < n; k++) { const u = (k + 0.6) / n, b = a + rnd(-0.22, 0.22), e = S * u * 0.8; this.smoke(ox + Math.cos(b) * e * 0.4, oy + Math.sin(b) * e * 0.4, { z: 1.2, vx: Math.cos(b) * (1.5 + 5 * u * g), vy: Math.sin(b) * (1.5 + 5 * u * g), s0: 0.08, s1: rnd(0.24, 0.42) * (0.7 + 0.45 * g), sx: 1.25, rot: b, a0: 0.36 - 0.1 * u, life: rnd(0.45, 1.05) * (0.7 + 0.35 * g), drag: 0.0012 }); }
    } }
  }
}
