// Sonidos de recarga, sintetizados pieza a pieza. Cada arma tiene un cuerpo (material, tamaño y resonancias propias, fijas para que
// siempre suene a la misma arma) y cada gesto se construye con lo que ocurre de verdad: roce, tope, muelle, retén.
import { Biquad, f32, white, filt, env, add, gain, norm, fade, sat, modal, grains, grain, sweep } from './dsp.js';
// f: afinación del cuerpo en Hz · d: cuánto resuena en s · n: brillo del golpe en Hz · lo: peso del golpe en Hz · w: peso · r: rugosidad del roce
const BODY = {
  m4: { f: [1480, 2310, 3650, 5200, 7100], d: 0.022, n: 4200, lo: 260, w: 0.55, r: [1700, 2900], ring: [0.16, 4650] },    // aluminio y muelle del amortiguador
  mk14: { f: [920, 1540, 2480, 3900, 5600], d: 0.034, n: 3300, lo: 210, w: 0.8, r: [1100, 2100], ring: [0.1, 3100] },    // chasis de aluminio, cerrojo de acero
  akm: { f: [640, 1130, 1820, 2950, 4300], d: 0.046, n: 2700, lo: 190, w: 0.95, r: [800, 1500], ring: [0.13, 2350] },     // chapa estampada
  ak74: { f: [780, 1360, 2140, 3300, 4900], d: 0.036, n: 3000, lo: 215, w: 0.8, r: [950, 1750], ring: [0.11, 2700], poly: 1 }, // cargador de baquelita
  rpk: { f: [560, 1010, 1690, 2700, 4000], d: 0.055, n: 2500, lo: 170, w: 1.1, r: [720, 1350], ring: [0.15, 2150] },
  svd: { f: [820, 1490, 2350, 3750, 5400], d: 0.04, n: 3200, lo: 220, w: 0.75, r: [1000, 1900], ring: [0.12, 2900] },
  g19: { f: [1150, 1980, 3300, 5900, 8200], d: 0.011, n: 3800, lo: 330, w: 0.4, r: [1900, 3100], ring: [0.03, 5200], poly: 1 },
  m1014: { f: [900, 1620, 2620, 4100, 6000], d: 0.03, n: 3300, lo: 230, w: 0.75, r: [1200, 2200], ring: [0.09, 3400] },
  m203: { f: [430, 760, 1390, 2260, 3700], d: 0.05, n: 2600, lo: 150, w: 0.9, r: [600, 1200], ring: [0.05, 1500] },       // tubo hueco
  rpg: { f: [230, 395, 690, 1240, 2100], d: 0.09, n: 1900, lo: 110, w: 1.1, r: [380, 900], ring: [0.05, 900] },
  at4: { f: [310, 560, 930, 1700, 2900], d: 0.05, n: 2100, lo: 140, w: 0.9, r: [520, 1100], ring: [0.03, 1300], poly: 1 },
  m249: { f: [700, 1250, 2050, 3250, 4900], d: 0.045, n: 3000, lo: 180, w: 1, r: [850, 1700], ring: [0.12, 2600] },
  pkm: { f: [520, 960, 1580, 2600, 3900], d: 0.06, n: 2500, lo: 155, w: 1.15, r: [680, 1300], ring: [0.14, 2050] },
  m2: { f: [270, 505, 860, 1480, 2500], d: 0.11, n: 1900, lo: 95, w: 1.7, r: [420, 900], ring: [0.2, 1350] },             // 38 kg de acero
  dshk: { f: [310, 580, 990, 1720, 2850], d: 0.095, n: 2000, lo: 105, w: 1.6, r: [460, 1000], ring: [0.18, 1500] },
};
const mk = (sr, r) => {
  const N = (s) => Math.max(8, (s * sr) | 0);
  // golpe de una pieza contra otra: ruido de contacto, resonancias del cuerpo y peso
  const hit = (B, g = 1, o = {}) => { const k = o.up || 1, d = B.d * (o.d || 1), a = modal(N(Math.min(0.6, d * 7 + 0.05)), sr, B.f.flatMap((f, i) => [1, 1.127, 1.31].map((q, j) => ({ f: f * q * k * r.range(0.985, 1.015), d: d * [0.62, 0.4, 0.3][j] * (1 - i * 0.13), a: [0.36, 0.46, 0.42, 0.32, 0.2][i] * [1, 0.7, 0.55][j] * r.range(0.6, 1.2) }))), r);
    const c = white(N(0.012), r); filt(c, 'bp', B.n * k * r.range(0.9, 1.1), 0.8, sr); env(c, sr, 0.0001, 0.0014 + 0.001 * B.w); add(a, c, 0, 2.1); for (const i of [1, 2]) { const e = white(N(0.05), r); filt(e, 'bp', B.f[i] * k * 1.08, 2.2, sr); env(e, sr, 0.0003, 0.004 + d * 0.12); add(a, e, 0, 1.6); } if (o.thud !== 0) { const t = white(N(0.09), r); filt(t, 'lp', B.lo * 2.4, 0.9, sr); env(t, sr, 0.0006, 0.012 + 0.006 * B.w); add(a, t, 0, 2.2 * B.w * (o.thud || 1)); }
    if (B.poly && o.poly !== 0) filt(a, 'lp', 5200, 0.7, sr); return gain(a, g); };
  // chasquido corto: un retén, un pestillo
  const tick = (B, g = 1, k = 1.6) => hit(B, g, { up: k, d: 0.45, thud: 0.12 });
  // roce de una pieza al deslizar, con vibración irregular
  const slide = (B, s, g = 1, o = {}) => { const n = N(s), a = white(n, r), bq = new Biquad('bp', B.r[0], 1.6, sr), f0 = B.r[o.rev ? 1 : 0], f1 = B.r[o.rev ? 0 : 1], ph = r.range(70, 120); let j = 0.6; for (let i = 0; i < n; i++) { if (i % 48 === 0) { bq.set('bp', f0 + (f1 - f0) * i / n, 1.6, sr); j += (r.range(0.25, 1) - j) * 0.35; } a[i] = bq.p(a[i]) * j * (0.75 + 0.25 * Math.sin(i / sr * 6.283 * ph)) * Math.sin(Math.PI * Math.min(1, (i / n) * (o.late ? 0.62 : 1))) ** 0.8; } return gain(a, g * 1.7); };
  // muelle: zumbido metálico que se apaga
  const spring = (B, g = 1) => { const [d, f] = B.ring, a = modal(N(d * 3 + 0.05), sr, [1, 1.52, 2.31].map((m, i) => ({ f: f * m * r.range(0.99, 1.01), d: d * (1 - i * 0.25), a: 0.22 / (i + 1) })), r); for (let i = 0; i < a.length; i++) a[i] *= 0.7 + 0.3 * Math.sin(i / sr * 6.283 * 37); return gain(a, g); };
  // tela y correajes
  const cloth = (s, g = 1, f = 2600) => { const a = white(N(s), r); filt(a, 'bp', f, 0.6, sr); let e = 0, t = 0; for (let i = 0; i < a.length; i++) { if (i % 220 === 0) t = r.next() < 0.4 ? r.range(0.4, 1) : r.range(0.05, 0.3); e += (t - e) * 0.006; a[i] *= e * Math.sin(Math.PI * i / a.length); } return gain(a, g * 2.4); };
  // eslabones y cartuchos que tintinean
  const links = (s, k, g = 1, f = 3400) => grains(N(s + 0.12), sr, r, k, 0, s, 'lin', () => { const F = f * r.range(0.72, 1.5), a = modal(N(0.05), sr, [{ f: F, d: r.range(0.006, 0.016), a: 0.35 }, { f: F * 1.71, d: 0.007, a: 0.2 }], r); return gain(a, g * r.range(0.25, 1)); });
  const mix = (len, L, dr = 1.25) => { const a = f32(N(len)); for (const [b, t, g] of L) add(a, b, t * sr, g ?? 1); filt(a, 'hp', 70, 0.7, sr); norm(a, 1); sat(a, dr); return fade(norm(a, 0.9), sr, 0.0005, 0.03); };
  return { hit, tick, slide, spring, cloth, links, mix };
};
const GEST = {
  // ---- cargadores que entran rectos: M4 y Glock
  m4_out: (q, B) => q.mix(0.34, [[q.tick(B, 0.7, 2.1), 0], [q.slide(B, 0.13, 0.5), 0.012], [q.hit(B, 0.35, { up: 1.35, d: 0.6 }), 0.03]]),
  m4_in: (q, B) => q.mix(0.42, [[q.slide(B, 0.085, 0.5, { late: 1 }), 0], [q.tick(B, 0.9, 1.7), 0.082], [q.hit(B, 1, { d: 0.8, thud: 1.5 }), 0.088], [q.cloth(0.05, 0.5, 1500), 0.16], [q.hit(B, 0.6, { d: 0.5, thud: 2 }), 0.175]]), // entra, encaja y la palmada
  m4_go: (q, B) => q.mix(0.6, [[q.tick(B, 0.6, 1.9), 0], [q.slide(B, 0.028, 0.6, { rev: 1 }), 0.006], [q.hit(B, 1.2, { d: 1.2, thud: 1.4 }), 0.03], [q.hit(B, 0.35, { up: 1.2 }), 0.046], [q.spring(B, 1.3), 0.03]]),
  m4_back: (q, B) => q.mix(0.5, [[q.tick(B, 0.5, 1.8), 0], [q.slide(B, 0.14, 0.9), 0.01], [q.hit(B, 0.8), 0.15], [q.spring(B, 0.7), 0.05]]),
  g19_out: (q, B) => q.mix(0.26, [[q.tick(B, 0.7, 1.7), 0], [q.slide(B, 0.09, 0.55), 0.01]]),
  g19_in: (q, B) => q.mix(0.32, [[q.slide(B, 0.06, 0.5, { late: 1 }), 0], [q.tick(B, 0.9, 1.5), 0.058], [q.hit(B, 1, { thud: 2.2 }), 0.064]]),
  g19_go: (q, B) => q.mix(0.34, [[q.tick(B, 0.6, 2), 0], [q.slide(B, 0.03, 0.8, { rev: 1 }), 0.004], [q.hit(B, 1.1, { up: 1.25, d: 2.1, poly: 0 }), 0.032], [q.spring(B, 1.4), 0.032]]),
  g19_back: (q, B) => q.mix(0.34, [[q.slide(B, 0.085, 1), 0], [q.hit(B, 0.8, { up: 1.2, d: 1.6, poly: 0 }), 0.085], [q.spring(B, 1), 0.02]]),
  // ---- cargadores que se enganchan delante y basculan: AK, RPK, SVD, Mk 14
  out: (q, B) => q.mix(0.46, [[q.tick(B, 0.8, 1.45), 0], [q.slide(B, 0.12, 0.7), 0.02], [q.hit(B, 0.6, { up: 1.12, d: 0.8 }), 0.075], [q.slide(B, 0.1, 0.4, { rev: 1 }), 0.12]]),
  hook: (q, B) => q.mix(0.22, [[q.hit(B, 0.55, { up: 1.25, d: 0.6, thud: 0.6 }), 0], [q.slide(B, 0.09, 0.4), 0.015]]),
  in: (q, B) => q.mix(0.5, [[q.slide(B, 0.06, 0.6, { late: 1 }), 0], [q.hit(B, 1.1, { thud: 1.6 }), 0.055], [q.tick(B, 1, 1.5), 0.068], [q.hit(B, 0.22, { up: 1.4, d: 0.6 }), 0.115]]),
  back: (q, B) => q.mix(0.55, [[q.tick(B, 0.35, 1.3), 0], [q.slide(B, 0.15, 1.1), 0.008], [q.spring(B, 0.7), 0.05], [q.hit(B, 0.95, { up: 1.05 }), 0.158]]),
  go: (q, B) => q.mix(0.75, [[q.slide(B, 0.04, 0.9, { rev: 1 }), 0], [q.hit(B, 1.3, { d: 1.25, thud: 1.5 }), 0.04], [q.tick(B, 0.7, 1.35), 0.055], [q.spring(B, 1.1), 0.04]]),
  // ---- cinta: tapa, caja, cinta y palanca de montar
  open: (q, B) => q.mix(0.55, [[q.tick(B, 0.8, 1.6), 0], [q.slide(B, 0.09, 0.5), 0.04], [q.hit(B, 0.75, { up: 1.1 }), 0.14], [q.hit(B, 0.2, { up: 1.3 }), 0.2]]),
  drag: (q, B) => q.mix(0.6, [[q.links(0.36, 26, 1), 0], [q.slide(B, 0.3, 0.35), 0.02]]),
  off: (q, B) => q.mix(0.55, [[q.tick(B, 0.7, 1.3), 0], [q.slide(B, 0.14, 0.7), 0.02], [q.links(0.2, 8, 0.4), 0.06], [q.hit(B, 0.45, { up: 0.9, thud: 1.4 }), 0.13]]),
  on: (q, B) => q.mix(0.7, [[q.slide(B, 0.09, 0.6, { late: 1 }), 0], [q.hit(B, 1.1, { up: 0.92, thud: 2 }), 0.085], [q.tick(B, 0.8, 1.4), 0.12], [q.links(0.22, 14, 0.55), 0.09]]),
  lay: (q, B) => q.mix(0.6, [[q.links(0.34, 30, 1), 0], [q.tick(B, 0.4, 1.7), 0.3], [q.hit(B, 0.25, { up: 1.5, d: 0.5, thud: 0.3 }), 0.34]]),
  shut: (q, B) => q.mix(0.8, [[q.slide(B, 0.03, 0.4), 0], [q.hit(B, 1.35, { d: 1.3, thud: 2 }), 0.026], [q.tick(B, 0.9, 1.5), 0.045], [q.links(0.1, 5, 0.3), 0.03]]),
  // ---- escopeta: el cartucho empuja la teja, entra en el tubo y salta el retén
  m1014_shell: (q, B) => { const P = { f: [980, 1710, 2600, 3500, 4600], d: 0.009, n: 2300, lo: 300, w: 0.4, r: [1300, 2300], ring: [0.02, 3000], poly: 1 }; return q.mix(0.36, [[q.hit(P, 0.7), 0], [q.slide(P, 0.09, 0.7, { late: 1 }), 0.012], [q.spring(B, 0.5), 0.05], [q.tick(B, 1, 1.5), 0.105], [q.hit(B, 0.4, { d: 0.5, up: 1.2 }), 0.112]]); },
  // ---- lanzagranadas y cohetes
  m203_open: (q, B) => q.mix(0.6, [[q.tick(B, 0.8, 2.4), 0], [q.slide(B, 0.19, 1), 0.03], [q.hit(B, 0.9), 0.22], [q.hit(BODY.g19, 0.4, { up: 0.8, d: 3 }), 0.3]]),
  m203_in: (q, B) => q.mix(0.5, [[q.slide(B, 0.13, 0.9, { late: 1 }), 0], [q.hit(B, 1, { d: 1.5, thud: 1.6 }), 0.13]]),
  m203_shut: (q, B) => q.mix(0.6, [[q.slide(B, 0.13, 1, { rev: 1 }), 0], [q.hit(B, 1.3, { thud: 1.8 }), 0.13], [q.tick(B, 0.9, 2.3), 0.145]]),
  rpg_grab: (q, B) => q.mix(0.6, [[q.cloth(0.34, 0.9, 1800), 0], [q.hit(B, 0.4, { up: 1.5, d: 0.5 }), 0.24]]),
  rpg_slide: (q, B) => q.mix(0.85, [[q.hit(B, 0.35, { up: 1.3 }), 0], [q.slide(B, 0.5, 1.2, { late: 1 }), 0.02], [q.hit(B, 0.3, { up: 1.15 }), 0.22]]),
  rpg_seat: (q, B) => q.mix(0.7, [[q.hit(B, 1.2, { thud: 1.6 }), 0], [q.tick(B, 0.8, 3), 0.05], [q.slide(B, 0.07, 0.4), 0.06]]),
  rpg_cock: (q) => q.mix(0.4, [[q.slide(BODY.akm, 0.05, 0.6), 0], [q.tick(BODY.akm, 1, 1.5), 0.05], [q.tick(BODY.akm, 0.8, 1.9), 0.075]]),
  at4_sling: (q, B) => q.mix(0.7, [[q.cloth(0.42, 1, 1700), 0], [q.hit(B, 0.6, { thud: 1.8 }), 0.34]]),
  at4_pin: (q, B) => q.mix(0.35, [[q.slide(BODY.g19, 0.07, 0.8), 0], [q.tick(BODY.m4, 0.9, 1.6), 0.07], [q.hit(B, 0.2, { up: 1.6 }), 0.09]]),
  at4_sight: (q, B) => q.mix(0.45, [[q.tick(B, 0.9, 2.6), 0], [q.spring(BODY.g19, 0.7), 0.01], [q.tick(B, 0.8, 2.3), 0.17]]),
  at4_cock: (q, B) => q.mix(0.4, [[q.slide(B, 0.07, 0.7), 0], [q.hit(B, 0.9, { up: 1.7, d: 0.6 }), 0.07], [q.tick(BODY.m4, 0.7, 1.4), 0.08]]),
  // ---- lo que comparten todas
  cloth: (q) => q.mix(0.28, [[q.cloth(0.24, 1, 2300), 0]], 1), pouch: (q) => q.mix(0.34, [[q.cloth(0.2, 1, 3300), 0], [q.cloth(0.12, 0.7, 1500), 0.14]], 1), draw: (q) => q.mix(0.26, [[q.cloth(0.17, 1, 2700), 0], [q.hit(BODY.g19, 0.16, { up: 0.9, d: 0.6 }), 0.1]], 1),
};
const LIKE = { out: ['mk14', 'akm', 'ak74', 'rpk', 'svd'], open: ['m249', 'pkm', 'm2', 'dshk'] }, KEYS = [];
for (const s of LIKE.out) for (const k of ['out', 'hook', 'in', 'back', 'go']) KEYS.push([`${s}_${k}`, k, s]);
for (const s of LIKE.open) for (const k of ['open', 'drag', 'off', 'on', 'lay', 'shut', 'back', 'go']) KEYS.push([`${s}_${k}`, k, s]);
KEYS.push(['m1014_go', 'go', 'm1014']); for (const k in GEST) { const s = k.split('_')[0]; if (k.includes('_')) KEYS.push([k, k, s]); } for (const k of ['cloth', 'pouch', 'draw']) KEYS.push([k, k, null]);
export const RELOAD_KEYS = KEYS.map((q) => 'rl_' + q[0]);
export function reloadSound(key, sr, r) { const [, g, s] = KEYS.find((q) => 'rl_' + q[0] === key); return GEST[g](mk(sr, r), BODY[s]); }
