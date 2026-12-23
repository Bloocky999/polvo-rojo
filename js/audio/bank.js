// Banco de sonido procedural, renderizado al cargar con DSP propio. Cada entrada tiene varias
// variantes para que ninguna reproducción se repita exactamente. La arquitectura es la de un
// banco de muestras: si existe una grabación en MANIFEST, se carga y sustituye a la síntesis.
import { RELOAD_KEYS, reloadSound } from './reloadBank.js';
import { RNG } from '../core/util.js';
import { f32, white, pink, brown, filt, env, sat, add, gain, norm, normPair, fade, modal, rndModes, grains, grain, sweep, nwave, schroeder, delayed, am, Biquad } from './dsp.js';

// Grabaciones reales opcionales: { clave: ['ruta1.ogg', ...] }. Vacío = todo sintetizado.
export const MANIFEST = {};

// ------------------------------------------------------------------ armas
const GP = {
  m4: { nw: 0.9, crack: 3200, body: [[640, 1.2, 1], [1450, 1.1, 0.75], [3000, 0.9, 0.45]], tau: 0.03, drive: 2.6, th: [150, 52], thT: 0.07, thG: 0.85, sz: 0.55, mech: [2150, 3650, 5300, 7600], mdel: 0.024, mg: 0.05, tail: 0.32, len: 1.0, dl: 950 },
  akm: { nw: 1.2, crack: 2300, body: [[430, 1.3, 1], [1050, 1.1, 0.8], [2300, 0.9, 0.5]], tau: 0.044, drive: 3.2, th: [118, 40], thT: 0.09, thG: 1.15, sz: 0.4, mech: [1500, 2750, 4150, 6300], mdel: 0.03, mg: 0.07, tail: 0.42, len: 1.15, dl: 750 },
  ak74: { nw: 1.0, crack: 2900, body: [[560, 1.2, 1], [1300, 1.1, 0.78], [2750, 0.9, 0.5]], tau: 0.037, drive: 2.9, th: [130, 46], thT: 0.08, thG: 1.0, sz: 0.5, mech: [1650, 2900, 4300, 6600], mdel: 0.029, mg: 0.065, tail: 0.38, len: 1.1, dl: 850 },
  pkm: { nw: 1.3, crack: 1900, body: [[370, 1.3, 1], [900, 1.1, 0.85], [2050, 0.9, 0.5]], tau: 0.055, drive: 3.6, th: [100, 36], thT: 0.11, thG: 1.3, sz: 0.4, mech: [1250, 2350, 3850], mdel: 0.035, mg: 0.08, tail: 0.5, len: 1.25, dl: 650 },
  dshk: { nw: 1.9, crack: 1250, body: [[260, 1.4, 1], [640, 1.15, 0.9], [1500, 0.9, 0.55]], tau: 0.085, drive: 4.4, th: [68, 27], thT: 0.17, thG: 1.9, sz: 0.3, mech: [880, 1650, 2850], mdel: 0.05, mg: 0.11, tail: 0.8, len: 1.55, dl: 430 },
  // escopeta del 12: estampido grave y largo, sin chasquido supersónico (perdigones subsónicos a distancia)
  m1014: { nw: 1.5, crack: 1500, body: [[300, 1.3, 1], [800, 1.1, 0.85], [1800, 0.9, 0.5]], tau: 0.06, drive: 3.8, th: [90, 32], thT: 0.12, thG: 1.5, sz: 0.35, mech: [1300, 2400, 3900], mdel: 0.06, mg: 0.09, tail: 0.55, len: 1.25, dl: 600 },
  g19: { nw: 0.6, crack: 3700, body: [[820, 1.2, 1], [1950, 1.1, 0.7], [3900, 0.9, 0.4]], tau: 0.021, drive: 2.2, th: [185, 70], thT: 0.05, thG: 0.55, sz: 0.4, mech: [2850, 4650, 6950], mdel: 0.012, mg: 0.09, tail: 0.24, len: 0.85, dl: 1300 },
};
function gunCore(sr, r, p, n) {
  const a = f32(n);
  add(a, nwave(n, sr, p.nw, 1.0, 0.0005));
  const ck = white((0.004 * sr) | 0, r); filt(ck, 'hp', p.crack, 0.7, sr); env(ck, sr, 0.0001, 0.0007); add(a, ck, 0.0005 * sr, 0.85);
  add(a, sweep(n, sr, p.th[0] * r.range(0.95, 1.05), p.th[1], p.thT, p.thG, 0.0008));
  const lo = brown((0.32 * sr) | 0, r); filt(lo, 'lp', 230, 0.7, sr); env(lo, sr, 0.001, p.thT * 1.2); add(a, lo, 0, p.thG * 0.9);
  add(a, modal(n, sr, p.mech.map((f) => ({ f: f * r.range(0.96, 1.04), d: r.range(0.015, 0.05), a: p.mg })), r, p.mdel + r.range(0, 0.004)));
  const th = white((0.03 * sr) | 0, r); filt(th, 'bp', 380, 1.4, sr); env(th, sr, 0.001, 0.008); add(a, th, (p.mdel + 0.004) * sr, p.mg * 1.6);
  return a;
}
// filtro que se va cerrando: un golpe real empieza con todo el brillo y en unas centésimas solo queda lo grave (dos polos)
export function dark(a, sr, f0, f1, tau) { let y = 0, z = 0, k = 0; for (let i = 0; i < a.length; i++) { if (i % 32 === 0) k = 1 - Math.exp(-2 * Math.PI * Math.min(sr * 0.45, f1 + (f0 - f1) * Math.exp(-i / sr / tau)) / sr); y += (a[i] - y) * k; z += (y - z) * k; a[i] = z; } return a; }
// el soplo de la boca: ruido con los tonos del calibre, dos caídas (una seca y otra que arrastra) y el filtro cerrándose; detrás, el aire
function gunBody(sr, r, p, n) {
  const a = f32(n), m = (0.5 * sr) | 0, body = pink(m, r); add(body, white(m, r), 0, 0.22); for (const [f, q, g] of p.body) filt(body, 'peak', f * r.range(0.94, 1.06), q, sr, 9 * g); filt(body, 'hp', p.th[0] * 0.8, 0.6, sr);
  const t1 = p.tau * r.range(0.9, 1.12), t2 = t1 * 4.2; for (let i = 0; i < m; i++) { const t = i / sr; body[i] *= Math.min(1, t / 0.0004) * (0.82 * Math.exp(-t / t1) + 0.18 * Math.exp(-t / t2)); }
  sat(norm(body, 1), p.drive); dark(body, sr, 15000, p.body[0][0] * 1.5, t1 * 2.1); norm(body, 1); add(a, body, 0.0005 * sr, 0.95);
  const sz = white((0.07 * sr) | 0, r); filt(sz, 'hp', 5200, 0.7, sr); env(sz, sr, 0.0002, 0.009); add(a, sz, 0.0006 * sr, p.sz * 0.7);
  const tl = pink(n, r); filt(tl, 'hp', 85, 0.6, sr); env(tl, sr, 0.012, p.tail * 0.9); am(tl, sr, 9, 0.35, r, 0.5); dark(tl, sr, 3200, 260, p.tail * 0.7); norm(tl, 1); add(a, tl, 0.006 * sr, 0.13);
  return a;
}
// al aire libre, el tiro vuelve del suelo, de las fachadas y del monte: ecos cada vez más tardíos y apagados, cada uno de un lado
function gunClose(sr, r, p) {
  const n = ((p.len + 0.35) * sr) | 0, core = gunCore(sr, r, p, n), L = gunBody(sr, r, p, n), R = gunBody(sr, r, p, n); add(L, core); add(R, core);
  const src = f32((0.11 * sr) | 0); for (let i = 0; i < src.length; i++) src[i] = (L[i] + R[i]) * 0.5; env(src, sr, 0.0001, 0.045); { const g = Float32Array.from(src); filt(g, 'lp', 3000, 0.7, sr); const at = r.range(0.0045, 0.008); add(L, g, at * sr, 0.24); add(R, g, (at + r.range(0, 0.0015)) * sr, 0.24); }
  let t = r.range(0.034, 0.05), g = 0.17; for (let k = 0; k < 7; k++) { const e = Float32Array.from(src); filt(e, 'lp', 2600 / (1 + k * 0.55), 0.6, sr); filt(e, 'hp', 130, 0.6, sr); const q = r.next(); add(L, e, t * sr, g * (0.3 + q * 0.7)); add(R, e, (t + r.range(0, 0.004)) * sr, g * (1 - q * 0.7)); t *= r.range(1.4, 1.75); g *= 0.74; }
  for (const ch of [L, R]) filt(ch, 'hp', 32, 0.7, sr); normPair(L, R, 0.97); fade(L, sr, 0, 0.16); fade(R, sr, 0, 0.16); return [L, R];
}
// Disparos lejanos, por calibre. Con la distancia el aire se come los agudos y la onda se ensancha: queda el golpe de la boca,
// más grave cuanto mayor es el cartucho, el suelo lo devuelve unos milisegundos después y el terreno lo arrastra en ecos.
//   f: tono del golpe (Hz) · t: cuánto dura · low: pegada grave · tail: segundos de arrastre · snap: cuánto chasquido conserva
export const FARP = { g19: { f: 470, t: 0.014, low: 0.15, tail: 0.5, snap: 0.75 }, m4: { f: 345, t: 0.02, low: 0.35, tail: 0.85, snap: 1 }, ak74: { f: 300, t: 0.024, low: 0.45, tail: 0.95, snap: 0.9 }, akm: { f: 225, t: 0.032, low: 0.75, tail: 1.15, snap: 0.65 }, pkm: { f: 180, t: 0.038, low: 1, tail: 1.5, snap: 0.7 }, m1014: { f: 135, t: 0.05, low: 1.2, tail: 1.1, snap: 0.2 }, dshk: { f: 88, t: 0.075, low: 1.9, tail: 2.3, snap: 0.45 } };
// lejos = false: a unos 100-250 m, todavía seco y reconocible; true: a más de 300, un golpe sordo que rueda
export function gunDistant(sr, r, c, lejos) {
  const n = ((lejos ? 1.4 : 1) * sr * (0.9 + c.tail)) | 0, a = f32(n), f = c.f * r.range(0.95, 1.05) * (lejos ? 0.82 : 1), top = f * (lejos ? 3.2 : 8);
  // golpe de la boca: onda en N ensanchada y un soplo corto a su tono
  const w = nwave(n, sr, 380 / f * (lejos ? 1.5 : 1), 1, 0.0008); filt(w, 'lp', top, 0.7, sr); add(a, w, 0, 1.1); const m = (0.4 * sr) | 0;
  const b = pink(m, r); filt(b, 'bp', f, 1.1, sr); env(b, sr, lejos ? 0.004 : 0.0012, c.t * (lejos ? 1.7 : 1.2)); sat(b, 1.8); filt(b, 'lp', top, 0.7, sr); add(a, b, 0, 1.5);
  if (!lejos && c.snap > 0) { const k = white((0.02 * sr) | 0, r); filt(k, 'bp', 1500 + 1900 * c.snap, 0.8, sr); env(k, sr, 0.0003, 0.0028); add(a, k, 0, 0.42 * c.snap); }
  add(a, sweep(n, sr, f * 1.05, f * 0.5, c.t * 2.2, c.low * 0.45, 0.002));
  const g0 = Float32Array.from(a.subarray(0, (0.12 * sr) | 0)); add(a, g0, r.range(0.004, 0.011) * sr, 0.45); // rebote en el suelo
  // arrastre: aire y terreno, difuso, con la intensidad que va y viene del viento
  const L = Float32Array.from(a), R = Float32Array.from(a); for (const ch of [L, R]) { const q = pink(n, r); filt(q, 'lp', f * (lejos ? 1.7 : 2.8), 0.6, sr); filt(q, 'hp', f * 0.45, 0.7, sr); env(q, sr, lejos ? 0.05 : 0.018, c.tail * (lejos ? 0.5 : 0.34)); am(q, sr, 4.5, 0.55, r, 0.5); add(ch, q, 0.012 * sr, (lejos ? 1.7 : 0.8) * (0.6 + c.low * 0.35)); }
  // ecos sueltos en fachadas y taludes: cada vez más tarde, más graves y de otro lado
  const e0 = Float32Array.from(a.subarray(0, (0.3 * sr) | 0)); let t = r.range(0.09, 0.2), g = lejos ? 0.62 : 0.4; for (let k = 0; k < (lejos ? 7 : 5); k++) { const e = Float32Array.from(e0); filt(e, 'lp', top / (1.6 + k * 0.6), 0.6, sr); const s = r.next(); add(L, e, t * sr, g * (0.35 + s * 0.65)); add(R, e, (t + r.range(0, 0.012)) * sr, g * (1 - s * 0.65)); t += r.range(0.08, 0.3) * (0.7 + c.tail * 0.35); g *= 0.7; }
  // por debajo de cierto tono unos altavoces normales no dan nada: se quita ese resto y se le pone algo de armónicos al golpe
  for (const ch of [L, R]) { filt(ch, 'hp', Math.max(48, f * 0.42), 0.7, sr); let mx = 0; for (const v of ch) mx = Math.max(mx, Math.abs(v)); for (let i = 0; i < n; i++) ch[i] = Math.tanh(ch[i] / mx * 1.9); }
  normPair(L, R, 0.9); fade(L, sr, 0, 0.3); fade(R, sr, 0, 0.3); return [L, R];
}
// ------------------------------------------------------------------ balas en vuelo
function crack(sr, r) {
  const n = (0.4 * sr) | 0, a = nwave(n, sr, r.range(0.22, 0.38), 1, 0.001); filt(a, 'hp', 800, 0.7, sr);
  const s = white((0.004 * sr) | 0, r); filt(s, 'hp', 2600, 0.8, sr); env(s, sr, 0.0001, 0.0006); add(a, s, 0.001 * sr, 0.7);
  const z = white((0.12 * sr) | 0, r); filt(z, 'bp', r.range(1800, 2600), 1.1, sr); env(z, sr, 0.004, 0.03); add(a, z, 0.002 * sr, 0.22);
  const sl = Float32Array.from(a.subarray(0, (0.03 * sr) | 0)); filt(sl, 'lp', 2400, 0.7, sr); add(a, sl, r.range(0.012, 0.03) * sr, 0.35); add(a, sl, r.range(0.05, 0.11) * sr, 0.15);
  norm(a, 0.97); return fade(a, sr, 0, 0.05);
}
function whiz(sr, r) {
  const n = (0.32 * sr) | 0, a = white(n, r), bq = new Biquad('bp', 1600, 4, sr);
  for (let i = 0; i < n; i++) { if (i % 64 === 0) bq.set('bp', 1700 * Math.exp(-i / sr * 5) + 450, 4, sr); a[i] = bq.p(a[i]); const t = i / n; a[i] *= Math.sin(Math.PI * Math.min(1, t * 1.6)) ** 2; }
  return norm(a, 0.8);
}
function ricochet(sr, r) {
  const dur = r.range(0.45, 0.95), n = (dur * sr) | 0, a = f32(n);
  const f0 = r.range(2200, 4800), f1 = f0 * r.range(0.28, 0.45), vib = r.range(6, 16), tum = r.range(25, 70), td = r.range(0.2, 0.45);
  let ph = 0; const bq = new Biquad('bp', f0, 6, sr), nz = white(n, r);
  for (let i = 0; i < n; i++) {
    const t = i / sr, f = (f1 + (f0 - f1) * Math.exp(-t / (dur * 0.45))) * (1 + 0.015 * Math.sin(2 * Math.PI * vib * t));
    ph += 2 * Math.PI * f / sr; const e = Math.min(1, t / 0.008) * Math.exp(-t / (dur * 0.42)) * (1 - td * (0.5 + 0.5 * Math.sin(2 * Math.PI * tum * t)));
    if (i % 64 === 0) bq.set('bp', f, 6, sr);
    a[i] = (Math.sin(ph) + 0.25 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph)) * e * 0.55 + bq.p(nz[i]) * e * 1.6;
  }
  const c = white((0.004 * sr) | 0, r); filt(c, 'hp', 3000, 0.7, sr); env(c, sr, 0.0001, 0.001); add(a, c, 0, 1.2);
  add(a, modal(n, sr, rndModes(r, 5, 2500, 7000, 0.01, 0.04, 0.5, 1), r));
  return fade(norm(a, 0.9), sr, 0.0005, 0.08);
}
// ------------------------------------------------------------------ impactos
function burst(sr, r, n, type, f, q, att, tau, g, at = 0) { const b = white(n, r); filt(b, type, f, q, sr); env(b, sr, att, tau); return [b, at * sr, g]; }
function mixAll(n, parts) { const a = f32(n); for (const [b, o, g] of parts) add(a, b, o, g); return a; }
const DEB = (sr, r, n, cnt, t1, f0, f1, amp = 1) => grains(n, sr, r, cnt, 0.006, t1, 'exp', () => grain(sr, r, r.range(0.0015, 0.005), r.range(f0, f1), r.range(1, 3), r.range(0.06, 0.45) * amp));
// los materiales de obra y el suelo pierden el siseo de arriba y ganan el golpe sordo que se nota en el cuerpo
const DULL = { concrete: [-5, 0.17], plaster: [-6, 0.15], brick: [-5, 0.17], asphalt: [-5, 0.17], adobe: [-7, 0.4], sandbag: [-8, 0.5], sand: [-7, 0.3], dirt: [-6, 0.35], wood: [-3, 0.25], flesh: [-6, 0.3], tile: [-3, 0.08] };
function impact(kind, sr, r) { if (kind === 'water') return splash(sr, r, 1); const a = impact0(kind, sr, r), q = DULL[kind]; if (!q) return a; const c = Array.isArray(a) ? a : [a]; for (const x of c) { filt(x, 'hs', 5200, 0.7, sr, q[0]); add(x, sweep(x.length, sr, r.range(150, 190), 66, 0.026, q[1], 0.0006)); norm(x, 0.93); } return a; }
// agua: el golpe que la abre, las gotas que caen y las burbujas (tonos cortos que suben)
function splash(sr, r, big) { const n = ((big ? 0.95 : 0.5) * sr) | 0, a = f32(n), b = pink((0.3 * sr) | 0, r); env(b, sr, 0.004, big ? 0.07 : 0.045); dark(b, sr, 7000, 700, 0.09); add(a, norm(b, 1), 0, 0.8); add(a, sweep(n, sr, 210, 80, 0.035, big ? 0.7 : 0.4, 0.001)); for (let k = 0; k < (big ? 26 : 14); k++) { const f0 = r.range(500, 2100), d = r.range(0.012, 0.04), m = (d * 4 * sr) | 0, at = ((0.02 + r.next() ** 1.6 * (big ? 0.6 : 0.3)) * sr) | 0, g = r.range(0.04, 0.2); let ph = 0; for (let i = 0; i < m && at + i < n; i++) { const t = i / sr; ph += f0 * (1 + t / d * 0.35) / sr; a[at + i] += Math.sin(6.2832 * ph) * Math.exp(-t / d) * g * Math.min(1, i / 40); } } add(a, grains(n, sr, r, big ? 60 : 24, 0.03, big ? 0.7 : 0.3, 'exp', () => grain(sr, r, r.range(0.002, 0.006), r.range(2200, 6500), 1.4, r.range(0.03, 0.16)))); return fade(norm(a, 0.88), sr, 0.0005, 0.08); }
function impact0(kind, sr, r) {
  const n = (0.9 * sr) | 0; let a;
  const crackP = (f, g) => burst(sr, r, (0.006 * sr) | 0, 'hp', f, 0.8, 0.0001, 0.0012, g);
  switch (kind) {
    case 'concrete': case 'plaster': case 'brick': case 'asphalt': {
      const P = { concrete: [2600, 1150, 260, 55, 0.45, 2200, 7000, 0.08], plaster: [2200, 950, 230, 60, 0.55, 1800, 6000, 0.16], brick: [2300, 900, 220, 45, 0.4, 1600, 5500, 0.1], asphalt: [3000, 1500, 240, 30, 0.3, 2500, 7500, 0.05] }[kind];
      a = mixAll(n, [[nwave(n, sr, 0.25, 0.6), 0, 1], crackP(P[0], 1), burst(sr, r, (0.05 * sr) | 0, 'bp', P[1] * r.range(0.9, 1.1), 1.1, 0.0005, 0.012, 1.1), burst(sr, r, (0.09 * sr) | 0, 'lp', P[2], 0.8, 0.001, 0.025, 1.2), [DEB(sr, r, n, P[3], P[4], P[5], P[6]), 0, 1], burst(sr, r, (0.5 * sr) | 0, 'hp', 3500, 0.7, 0.01, 0.12, P[7], 0.004)]);
      break; }
    case 'adobe': case 'sandbag':
      a = mixAll(n, [crackP(1800, kind === 'adobe' ? 0.5 : 0.25), burst(sr, r, (0.12 * sr) | 0, 'lp', 300, 0.8, 0.001, 0.035, 1.6), burst(sr, r, (0.05 * sr) | 0, 'bp', 700, 1, 0.0005, 0.015, 0.7), [DEB(sr, r, n, 70, 0.6, 700, 3200, 0.8), 0, 1], burst(sr, r, (0.6 * sr) | 0, 'hp', 2800, 0.7, 0.01, 0.18, 0.22)]); break;
    case 'metal': case 'metalDoor': case 'vehicle': case 'fence': {
      const k = kind === 'fence' ? rndModes(r, 30, 1500, 6000, 0.05, 0.2, 0.3, 1) : rndModes(r, kind === 'vehicle' ? 16 : 22, kind === 'metalDoor' ? 200 : 320, kind === 'vehicle' ? 3200 : 4500, 0.05, kind === 'metalDoor' ? 0.5 : 0.35, 0.3, 1);
      if (kind === 'metal') k.push(...rndModes(r, 3, 85, 170, 0.25, 0.6, 0.3, 0.7));
      const m = modal(n, sr, k, r); norm(m, 0.9);
      a = mixAll(n, [[nwave(n, sr, 0.2, 0.7), 0, 1], crackP(3500, 0.9), [m, 0, kind === 'fence' ? 0.6 : 0.85], burst(sr, r, (0.04 * sr) | 0, 'lp', 400, 0.8, 0.0005, 0.01, 0.6)]);
      if (kind === 'fence') am(a, sr, 38, 0.6, r);
      if (kind === 'vehicle') add(a, burst(sr, r, (0.05 * sr) | 0, 'bp', 1800, 3, 0.0005, 0.012, 0.6)[0], 0, 0.6);
      break; }
    case 'wood':
      a = mixAll(n, [crackP(2000, 0.8), [modal(n, sr, rndModes(r, 7, 160, 900, 0.02, 0.07, 0.5, 1), r), 0, 2.2], [DEB(sr, r, n, 30, 0.12, 1000, 3500, 0.7), 0, 1], burst(sr, r, (0.06 * sr) | 0, 'bp', 420, 1.6, 0.0005, 0.02, 0.9)]); break;
    case 'sand':
      a = mixAll(n, [burst(sr, r, (0.12 * sr) | 0, 'lp', 520, 0.8, 0.001, 0.04, 1.4), [am(burst(sr, r, (0.4 * sr) | 0, 'hp', 3200, 0.7, 0.005, 0.12, 1)[0], sr, 63, 0.7, r, 0.5), 0, 0.55], [DEB(sr, r, n, 10, 0.15, 1500, 4000, 0.7), 0, 1]]); break;
    case 'dirt':
      a = mixAll(n, [burst(sr, r, (0.12 * sr) | 0, 'lp', 400, 0.8, 0.001, 0.035, 1.5), crackP(2500, 0.25), [DEB(sr, r, n, 16, 0.22, 800, 2600, 0.9), 0, 1], burst(sr, r, (0.3 * sr) | 0, 'hp', 2600, 0.7, 0.005, 0.08, 0.2)]); break;
    case 'tile':
      a = mixAll(n, [crackP(4000, 1.1), burst(sr, r, (0.03 * sr) | 0, 'bp', 3600, 2, 0.0002, 0.006, 0.8), [modal(n, sr, rndModes(r, 10, 1500, 6000, 0.01, 0.04, 0.4, 1), r), 0, 1.2], [DEB(sr, r, n, 25, 0.3, 3000, 9000, 0.8), 0, 1]]); break;
    case 'flesh':
      a = mixAll(n, [burst(sr, r, (0.12 * sr) | 0, 'lp', 520, 0.8, 0.001, 0.045, 1.6), [am(burst(sr, r, (0.15 * sr) | 0, 'bp', 900, 2, 0.003, 0.05, 1)[0], sr, 70, 0.8, r), 0, 0.6], [sweep(n, sr, 85, 55, 0.06, 0.8), 0, 1]]); break;
    case 'plate':
      a = mixAll(n, [[modal(n, sr, rndModes(r, 10, 800, 4200, 0.05, 0.25, 0.4, 1), r), 0, 3], crackP(4500, 1), burst(sr, r, (0.15 * sr) | 0, 'lp', 220, 0.8, 0.001, 0.06, 2.2)]); break;
    case 'helmet':
      a = mixAll(n, [[modal(n, sr, rndModes(r, 8, 1200, 5200, 0.08, 0.4, 0.4, 1), r), 0, 3], crackP(5000, 1), burst(sr, r, (0.08 * sr) | 0, 'lp', 300, 0.8, 0.001, 0.03, 1.2)]); break;
    case 'fabric':
      a = mixAll(n, [burst(sr, r, (0.08 * sr) | 0, 'lp', 420, 0.8, 0.001, 0.02, 1.3), burst(sr, r, (0.2 * sr) | 0, 'bp', 2500, 0.7, 0.002, 0.05, 0.3)]); break;
    case 'foliage':
      a = mixAll(n, [[am(burst(sr, r, (0.4 * sr) | 0, 'bp', 3200, 0.7, 0.01, 0.12, 1)[0], sr, 23, 0.8, r, 0.8), 0, 0.9], burst(sr, r, (0.05 * sr) | 0, 'lp', 600, 0.8, 0.001, 0.015, 0.4)]); break;
    case 'plastic':
      a = mixAll(n, [burst(sr, r, (0.05 * sr) | 0, 'bp', 1800, 3, 0.0003, 0.015, 1.5), [modal(n, sr, rndModes(r, 6, 600, 2200, 0.01, 0.04, 0.5, 1), r), 0, 1]]); break;
    case 'rubber':
      a = mixAll(n, [[sweep(n, sr, 130, 80, 0.05, 1), 0, 1], burst(sr, r, (0.06 * sr) | 0, 'lp', 300, 0.8, 0.001, 0.02, 1)]); break;
    case 'cardboard': case 'paper':
      a = mixAll(n, [burst(sr, r, (0.06 * sr) | 0, 'bp', 700, 0.8, 0.0005, 0.03, 1.4), [DEB(sr, r, n, 12, 0.15, 2000, 6000, 0.6), 0, 1]]); break;
    case 'glass':
      a = glassBreak(sr, r, 0.4); break;
    default: a = mixAll(n, [crackP(2500, 1), burst(sr, r, (0.05 * sr) | 0, 'bp', 1100, 1, 0.0005, 0.015, 1)]);
  }
  return fade(norm(a, 0.95), sr, 0, 0.06);
}
function glassBreak(sr, r, scale = 1) {
  const n = ((0.5 + scale * 0.7) * sr) | 0, a = f32(n);
  add(a, burst(sr, r, (0.008 * sr) | 0, 'hp', 2200, 0.7, 0.0001, 0.003, 1)[0]); add(a, burst(sr, r, (0.15 * sr) | 0, 'lp', 220, 0.8, 0.001, 0.05, 0.9 * scale)[0]);
  const cnt = (40 + 80 * scale) | 0;
  for (let k = 0; k < cnt; k++) { const t = Math.pow(r.next(), 1.6) * (0.25 + 0.6 * scale), g = (1 - t) * r.range(0.05, 0.35); add(a, modal((0.12 * sr) | 0, sr, rndModes(r, 3, 2500, 9500, 0.01, 0.06, 0.5, 1), r), t * sr, g * 3); }
  add(a, DEB(sr, r, n, 60, 0.6 * scale, 3000, 9000, 0.6));
  return a;
}
// ------------------------------------------------------------------ pisadas
// bota: el talón, la suela que se apoya y la puntera que empuja; sin el chasquido agudo de antes
function step(surf, sr, r) { if (surf === 'water') return splash(sr, r, 0); const a = step0(surf, sr, r), hard = surf === 'glass' || surf === 'tile'; filt(a, 'hs', 4300, 0.7, sr, hard ? -3 : -7); const n = a.length; add(a, sweep(n, sr, r.range(125, 150), 62, 0.022, 0.42, 0.001)); const c = pink((0.16 * sr) | 0, r); filt(c, 'bp', r.range(420, 620), 0.8, sr); env(c, sr, 0.012, 0.035); add(a, c, 0.012 * sr, 0.35); return fade(norm(a, 0.9), sr, 0.0008, 0.05); }
function step0(surf, sr, r) {
  const n = (0.38 * sr) | 0, toe = r.range(0.06, 0.11); let a;
  const click = (f, q, tau, g, at = 0) => burst(sr, r, (0.03 * sr) | 0, 'bp', f * r.range(0.9, 1.1), q, 0.0002, tau, g, at);
  const thump = (f, tau, g, at = 0) => burst(sr, r, (0.09 * sr) | 0, 'lp', f * r.range(0.9, 1.1), 0.8, 0.002, tau, g, at);
  const gr = (cnt, t1, f0, f1, amp, at = 0) => { const x = grains(n, sr, r, cnt, at, at + t1, 'u', () => grain(sr, r, r.range(0.001, 0.0035), r.range(f0, f1), r.range(1, 3), r.range(0.04, 0.3) * amp)); return [x, 0, 1]; };
  switch (surf) {
    case 'sand': a = mixAll(n, [thump(650, 0.03, 0.7), gr(45, 0.1, 1500, 5000, 0.8), burst(sr, r, (0.12 * sr) | 0, 'hp', 2500, 0.7, 0.01, 0.04, 0.18, toe), gr(16, 0.06, 1800, 6000, 0.5, toe)]); break;
    case 'dirt': a = mixAll(n, [thump(320, 0.025, 1), gr(22, 0.08, 1000, 4000, 0.8), thump(500, 0.02, 0.45, toe), gr(10, 0.05, 1500, 4500, 0.5, toe)]); break;
    case 'gravel': a = mixAll(n, [thump(260, 0.025, 0.8), gr(90, 0.14, 800, 6000, 1.4), gr(30, 0.08, 1000, 5000, 1, toe)]); break;
    case 'asphalt': a = mixAll(n, [click(2000, 1.3, 0.006, 0.7), thump(190, 0.02, 0.9), gr(8, 0.03, 3500, 7000, 0.5), click(2300, 1.3, 0.005, 0.35, toe), burst(sr, r, (0.05 * sr) | 0, 'hp', 3000, 0.7, 0.003, 0.012, 0.1, toe)]); break;
    case 'tile': a = mixAll(n, [click(3500, 2, 0.004, 0.9), [modal(n, sr, rndModes(r, 3, 1800, 3000, 0.02, 0.05, 0.5, 1), r), 0, 0.5], thump(210, 0.018, 0.7), click(3800, 2, 0.003, 0.45, toe)]); break;
    case 'wood': { const parts = [burst(sr, r, (0.1 * sr) | 0, 'bp', r.range(200, 300), 4, 0.002, 0.05, 2.2), click(1500, 1.2, 0.004, 0.4), burst(sr, r, (0.08 * sr) | 0, 'bp', r.range(250, 330), 4, 0.002, 0.04, 1.1, toe)];
      if (r.chance(0.3)) { const c = f32((0.3 * sr) | 0); let ph = 0; const f = r.range(140, 260); for (let i = 0; i < c.length; i++) { ph += f / sr; c[i] = ((ph % 1) * 2 - 1) * (0.5 + 0.5 * Math.sin(i / sr * 2 * Math.PI * 35)); } filt(c, 'bp', 900, 2, sr); env(c, sr, 0.05, 0.12); parts.push([c, 0.08 * sr, 0.25]); }
      a = mixAll(n, parts); break; }
    case 'glass': a = mixAll(n, [thump(260, 0.02, 0.7), gr(40, 0.1, 3000, 8000, 1), [modal(n, sr, rndModes(r, 8, 4000, 10000, 0.008, 0.03, 0.4, 1), r), 0, 0.8]]); break;
    default: a = mixAll(n, [click(2800, 1.6, 0.005, 0.8), thump(200, 0.02, 0.9), [modal(n, sr, rndModes(r, 2, 1100, 1600, 0.02, 0.04, 0.5, 1), r), 0, 0.15], click(3000, 1.6, 0.004, 0.4, toe)]);
  }
  return fade(norm(a, 0.9), sr, 0, 0.04);
}
function gear(sr, r) {
  const n = (0.45 * sr) | 0, a = f32(n);
  const ru = white(n, r); filt(ru, 'bp', r.range(1800, 3200), 0.8, sr); env(ru, sr, 0.04, 0.12); am(ru, sr, r.range(7, 12), 0.7, r); add(a, ru, 0, 0.5);
  for (let k = 0; k < r.int(0, 3); k++) add(a, modal((0.08 * sr) | 0, sr, rndModes(r, 2, 3000, 7000, 0.01, 0.025, 0.5, 1), r), r.range(0.02, 0.3) * sr, 0.6);
  return fade(norm(a, 0.8), sr, 0.01, 0.05);
}
// ------------------------------------------------------------------ foley
function friction(sr, r, dur, f0, f1, q, g = 1) { const n = (dur * sr) | 0, a = white(n, r), bq = new Biquad('bp', f0, q, sr); for (let i = 0; i < n; i++) { if (i % 64 === 0) bq.set('bp', f0 + (f1 - f0) * i / n, q, sr); a[i] = bq.p(a[i]) * Math.sin(Math.PI * i / n) * g; } return a; }
function clk(sr, r, f, d = 0.02, g = 1) { const n = (0.1 * sr) | 0, a = modal(n, sr, [{ f: f * r.range(0.95, 1.05), d, a: g }, { f: f * 1.63 * r.range(0.95, 1.05), d: d * 0.7, a: g * 0.6 }, { f: f * 2.4, d: d * 0.5, a: g * 0.3 }], r); add(a, burst(sr, r, (0.004 * sr) | 0, 'hp', f, 0.7, 0.0001, 0.0008, g * 0.8)[0]); return a; }
function creak(sr, r, dur, f0, f1, g = 1) { const n = (dur * sr) | 0, c = f32(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / n, f = f0 + (f1 - f0) * t; ph += f / sr; c[i] = ((ph % 1) * 2 - 1) * (0.4 + 0.6 * Math.max(0, Math.sin(i / sr * 2 * Math.PI * r.range(18, 30)))); } filt(c, 'bp', (f0 + f1) * 2, 2.5, sr); filt(c, 'peak', 1200, 1, sr, 6); env(c, sr, 0.05, dur * 0.5, 0, dur * 0.3); return gain(c, g); }
function seq(sr, len, list) { const a = f32((len * sr) | 0); for (const [b, t, g] of list) add(a, b, t * sr, g); return fade(norm(a, 0.92), sr, 0.001, 0.03); }
function foley(key, sr, r) {
  const T = (d) => f32((d * sr) | 0), thud = (f, tau, g) => burst(sr, r, (0.15 * sr) | 0, 'lp', f, 0.8, 0.001, tau, g)[0];
  switch (key) {
    case 'dryfire': return seq(sr, 0.15, [[clk(sr, r, 3000, 0.012), 0, 1]]);
    case 'lastround': return seq(sr, 0.2, [[clk(sr, r, 2400, 0.03), 0.01, 0.8]]);
    case 'selector': return seq(sr, 0.2, [[clk(sr, r, 3200, 0.01), 0, 1], [clk(sr, r, 3400, 0.01), 0.06, 0.7]]);
    case 'switch': return seq(sr, 0.45, [[friction(sr, r, 0.25, 1500, 2600, 0.8), 0, 0.6], [clk(sr, r, 1600, 0.03), 0.28, 0.8]]);
    case 'nvg_on': case 'nvg_off': { const n = (0.5 * sr) | 0, a = T(0.5), up = key === 'nvg_on'; add(a, clk(sr, r, 1900, 0.012), 0, 0.8); add(a, clk(sr, r, 2600, 0.02), 0.05 * sr, 1); const w = sweep(n, sr, up ? 5200 : 8600, up ? 9200 : 3800, 0.22, 0.07, up ? 0.07 : 0.02); add(a, w); return fade(norm(a, 0.8), sr, 0.0005, 0.15); }
    case 'flashlight': return seq(sr, 0.12, [[burst(sr, r, (0.02 * sr) | 0, 'bp', 2200, 3, 0.0001, 0.003, 1)[0], 0, 1]]);
    case 'bandage': { const rip = white((0.55 * sr) | 0, r); filt(rip, 'bp', 2500, 0.9, sr); for (let i = 0; i < rip.length; i++) rip[i] *= r.next() < 0.3 ? 1 : 0.15; env(rip, sr, 0.01, 0.2, 0, 0.2); return seq(sr, 1.4, [[rip, 0, 1], [friction(sr, r, 0.7, 1500, 2500, 0.8), 0.6, 0.5]]); }
    case 'door_open': return seq(sr, 0.9, [[clk(sr, r, 1800, 0.02), 0, 0.8], [creak(sr, r, 0.6, 180, 420), 0.06, 0.6], [friction(sr, r, 0.4, 300, 500, 0.7), 0.1, 0.3]]);
    case 'door_close': return seq(sr, 0.7, [[friction(sr, r, 0.25, 300, 600, 0.7), 0, 0.3], [thud(300, 0.06, 1.2), 0.22, 1], [burst(sr, r, (0.05 * sr) | 0, 'bp', 900, 1.5, 0.0005, 0.02, 0.8)[0], 0.22, 1], [clk(sr, r, 2000, 0.02), 0.24, 0.7]]);
    case 'kick': return seq(sr, 1.1, [[thud(180, 0.08, 2), 0, 1], [burst(sr, r, (0.06 * sr) | 0, 'bp', 1200, 1, 0.0002, 0.02, 1.2)[0], 0, 1], [thud(260, 0.08, 1.6), 0.18, 1], [DEB(sr, r, (0.5 * sr) | 0, 25, 0.3, 1000, 4000, 1), 0.02, 1]]);
    case 'mdoor_open': return seq(sr, 1.0, [[clk(sr, r, 900, 0.12), 0, 1], [creak(sr, r, 0.7, 380, 820, 0.8), 0.1, 0.5]]);
    case 'mdoor_close': return seq(sr, 0.9, [[modal(f32((0.8 * sr) | 0), sr, rndModes(r, 12, 150, 1800, 0.1, 0.5, 0.4, 1), r), 0.18, 1.8], [thud(200, 0.06, 1), 0.18, 1], [creak(sr, r, 0.25, 500, 700, 0.6), 0, 0.4]]);
    case 'gate_open': case 'gate_close': return seq(sr, 1.4, [[creak(sr, r, 1.0, 300, 700, 1), 0, 0.7], [modal(f32((0.8 * sr) | 0), sr, rndModes(r, 10, 200, 2200, 0.1, 0.4, 0.4, 1), r), key === 'gate_close' ? 0.9 : 0.05, 1.5]]);
    case 'shutter_open': case 'shutter_close': { const n = (1.6 * sr) | 0, a = f32(n); for (let t = 0.02; t < 1.35; t += 1 / r.range(20, 30)) add(a, clk(sr, r, r.range(900, 2200), 0.02, r.range(0.3, 1)), t * sr, 0.6); add(a, friction(sr, r, 1.3, 600, 900, 0.6, 0.5)); return fade(norm(a, 0.9), sr, 0.01, 0.05); }
    case 'shutter_end': return seq(sr, 0.8, [[modal(f32((0.7 * sr) | 0), sr, rndModes(r, 10, 250, 1500, 0.1, 0.35, 0.4, 1), r), 0, 1.5], [thud(220, 0.04, 1), 0, 1]]);
    case 'latch': return seq(sr, 0.2, [[clk(sr, r, 1900, 0.02), 0, 1]]);
    case 'glass_break': return fade(norm(glassBreak(sr, r, 1), 0.95), sr, 0, 0.1);
    case 'crate_break': return seq(sr, 0.9, [[burst(sr, r, (0.05 * sr) | 0, 'bp', 1200, 1, 0.0002, 0.02, 1.5)[0], 0, 1], [modal(f32((0.4 * sr) | 0), sr, rndModes(r, 8, 150, 900, 0.03, 0.08, 0.5, 1), r), 0, 2], [DEB(sr, r, (0.8 * sr) | 0, 50, 0.6, 900, 3500, 1), 0, 1]]);
    case 'magdrop': return seq(sr, 0.5, [[clk(sr, r, 1200, 0.04), 0, 1], [thud(400, 0.02, 0.8), 0, 1], [clk(sr, r, 1500, 0.03), 0.09, 0.5], [clk(sr, r, 1800, 0.02), 0.15, 0.25]]);
    case 'casing_hard': { const list = []; let t = 0, g = 1; for (let k = 0; k < 4; k++) { list.push([modal(f32((0.2 * sr) | 0), sr, [{ f: r.range(3800, 4700), d: r.range(0.05, 0.12), a: g }, { f: r.range(7000, 8600), d: r.range(0.04, 0.08), a: g * 0.6 }, { f: r.range(10500, 12500), d: 0.03, a: g * 0.3 }], r), t, 1]); t += r.range(0.05, 0.12) * (1 - k * 0.2); g *= r.range(0.35, 0.6); } return seq(sr, 0.6, list); }
    case 'casing_soft': return seq(sr, 0.2, [[burst(sr, r, (0.03 * sr) | 0, 'lp', 1500, 0.8, 0.0005, 0.008, 1)[0], 0, 1], [modal(f32((0.08 * sr) | 0), sr, [{ f: r.range(3800, 4600), d: 0.01, a: 0.2 }], r), 0, 1]]);
    case 'bodyfall': return seq(sr, 1.0, [[thud(150, 0.12, 2), 0, 1], [sweep(f32((0.3 * sr) | 0), sr, 70, 45, 0.1, 1), 0, 1], [DEB(sr, r, (0.7 * sr) | 0, 25, 0.4, 1500, 5000, 1), 0.04, 1], [thud(220, 0.05, 0.8), 0.22, 1]]);
    case 'weapondrop': return seq(sr, 0.8, [[modal(f32((0.5 * sr) | 0), sr, rndModes(r, 10, 700, 3200, 0.03, 0.12, 0.4, 1), r), 0, 1.5], [thud(300, 0.02, 0.8), 0, 1], [modal(f32((0.4 * sr) | 0), sr, rndModes(r, 6, 900, 3000, 0.02, 0.08, 0.4, 1), r), 0.12, 0.8]]);
    case 'hurt': return seq(sr, 0.6, [[thud(120, 0.1, 2.2), 0, 1], [sweep(f32((0.4 * sr) | 0), sr, 60, 40, 0.15, 1.2), 0, 1]]);
    case 'heartbeat': return seq(sr, 0.6, [[sweep(f32((0.25 * sr) | 0), sr, 58, 40, 0.06, 1), 0, 1], [sweep(f32((0.25 * sr) | 0), sr, 50, 36, 0.05, 0.6), 0.18, 1]]);
    // respiración por la boca: aire turbulento (ruido rosado) que resuena en la garganta y la boca abierta. Al inspirar suena más agudo, crece y se
    // corta; al soltar, más grave, sale de golpe y se apaga despacio. Lo que la hace humana es que nunca es pareja: el flujo tiembla
    case 'breath_in': case 'breath_out': {
      const inn = key === 'breath_in', T = inn ? r.range(0.62, 0.85) : r.range(0.75, 1.05), n = (T * sr) | 0, a = pink(n, r), out = f32(n), k = r.range(0.92, 1.1), F = inn ? [[430, 1.6, 0.35], [1350, 2.2, 0.8], [2500, 2.4, 0.75], [3900, 2, 0.32]] : [[520, 1.4, 0.9], [1080, 2, 0.8], [2250, 2.4, 0.4], [3300, 2, 0.16]];
      for (const [fr, q, g] of F) { const b = new Biquad('bp', fr * k, q, sr); for (let i = 0; i < n; i++) { if (i % 128 === 0) b.set('bp', fr * k * (inn ? 0.9 + 0.22 * i / n : 1.08 - 0.2 * i / n), q, sr); out[i] += b.p(a[i]) * g; } }
      let w = 0, wt = 0; for (let i = 0; i < n; i++) { const u = i / n, e = inn ? Math.sin(Math.min(1, u / 0.62) * Math.PI / 2) ** 1.7 * (u > 0.62 ? Math.cos((u - 0.62) / 0.38 * Math.PI / 2) ** 1.3 : 1) : Math.min(1, u / 0.13) ** 1.2 * Math.exp(-Math.max(0, u - 0.13) * 3.1) * (1 - u) ** 0.6; if (i % 700 === 0) wt = r.next() * 2 - 1; w += (wt - w) * 0.0012; out[i] *= e * (1 + 0.32 * w); }
      filt(out, 'hp', 190, 0.7, sr); filt(out, 'lp', inn ? 6200 : 4300, 0.6, sr); return fade(norm(out, 0.6), sr, 0.03, 0.08); }
  }
  return f32(16);
}
// ------------------------------------------------------------------ voces (síntesis por formantes)
const VOW = { a: [730, 1090, 2440], e: [530, 1840, 2480], i: [300, 2200, 2900], o: [570, 840, 2410], u: [440, 1020, 2240], ae: [660, 1700, 2400] };
const PLANS = {
  alert: [['kh', 'a', 0.13, [1.0, 1.2]], ['t', 'ae', 0.24, [1.3, 1.05]], [null, 'a', 0.18, [1.1, 0.9]]],
  callout: [['h', 'a', 0.12, [1.0, 1.08]], ['n', 'e', 0.1, [1.05, 1.0]], ['s', 'a', 0.16, [1.1, 0.92]], [null, 'o', 0.12, [0.95, 0.85]]],
  pain: [[null, 'a', 0.55, [1.25, 0.75]], ['h', 'o', 0.35, [0.85, 0.7]]],
  death: [[null, 'ae', 0.22, [1.45, 1.0]], ['h', 'u', 0.25, [0.9, 0.6]]],
  reload: [['kh', 'a', 0.1, [1.0, 1.1]], ['t', 'i', 0.12, [1.1, 0.95]], ['r', 'a', 0.16, [1.0, 0.85]]],
};
function voice(kind, sr, r, pitch) {
  const plan = PLANS[kind].map((s) => [s[0], s[1], s[2] * r.range(0.85, 1.2), s[3]]), shout = kind === 'alert' || kind === 'callout' || kind === 'reload';
  const total = plan.reduce((t, s) => t + s[2] + (s[0] ? 0.05 : 0), 0) + 0.25, n = (total * sr) | 0, a = f32(n);
  const F = [new Biquad('bp', 700, 7, sr), new Biquad('bp', 1100, 9, sr), new Biquad('bp', 2400, 12, sr)];
  let t = 0.03, ph = 0, prevV = VOW[plan[0][1]];
  for (const [c, v, dur, fc] of plan) {
    if (c) { const cn = (0.06 * sr) | 0, nb = white(cn, r); const cf = { kh: ['bp', 1800, 1], t: ['hp', 3200, 0.7], s: ['hp', 5000, 0.7], h: ['bp', 1300, 0.8], n: ['lp', 400, 0.7], r: ['bp', 1500, 1] }[c]; filt(nb, cf[0], cf[1], cf[2], sr); env(nb, sr, 0.005, c === 't' ? 0.006 : 0.025); add(a, nb, t * sr, c === 's' ? 0.35 : 0.5); t += c === 't' ? 0.02 : 0.05; }
    const s = (t * sr) | 0, m = (dur * sr) | 0, V = VOW[v];
    for (let i = 0; i < m && s + i < n; i++) {
      const u = i / m, f0 = pitch * (fc[0] + (fc[1] - fc[0]) * u) * (1 + 0.012 * Math.sin(i / sr * 31) + (r.next() - 0.5) * 0.01);
      ph += f0 / sr; let src = 0; const K = Math.min(28, Math.floor(sr * 0.45 / f0)); const p2 = ph * 2 * Math.PI;
      for (let k = 1; k <= K; k += 1) src += Math.sin(p2 * k) / Math.pow(k, shout ? 1.05 : 1.3);
      src += (r.next() * 2 - 1) * (shout ? 0.25 : 0.55);
      if (i % 64 === 0) { const w = Math.min(1, u * 3); for (let k = 0; k < 3; k++) F[k].set('bp', prevV[k] + (V[k] - prevV[k]) * w, [7, 9, 12][k], sr); }
      const e = Math.min(1, i / (0.015 * sr)) * Math.min(1, (m - i) / (0.035 * sr));
      a[s + i] += (F[0].p(src) * 1.0 + F[1].p(src) * 0.7 + F[2].p(src) * 0.45) * e * (c === 'r' && u < 0.3 ? 0.6 + 0.4 * Math.sin(i / sr * 2 * Math.PI * 26) : 1);
    }
    prevV = V; t += dur;
  }
  if (shout) sat(a, 1.8);
  filt(a, 'hp', 140, 0.7, sr); filt(a, 'peak', 2800, 1, sr, 4);
  return fade(norm(a, 0.9), sr, 0.005, 0.05);
}
function radio(sr, r) { const a = f32((0.75 * sr) | 0), q = squelch(sr, r); add(a, q); add(a, squelch(sr, r), 0.4 * sr, 0.7); const h = white((0.36 * sr) | 0, r); filt(h, 'bp', 2100, 0.8, sr); am(h, sr, 16, 0.5, r, 0.5); add(a, h, 0.1 * sr, 0.05); return fade(norm(a, 0.7), sr, 0.001, 0.05); }
// ------------------------------------------------------------------ ambiente
// viento: ruido rosa sin resonancias ni pulsos, estéreo, en un bucle largo
function windLoop(sr, r) { return [0, 1].map(() => { const a = pink(Math.round(9 * sr), r); filt(a, 'hp', 70, 0.6, sr); filt(a, 'lp', 1400, 0.5, sr); return norm(loopify(a, sr, 1), 0.7); }); }
function loopify(a, sr, xf = 0.25) { const x = (xf * sr) | 0, n = a.length - x, o = f32(n); for (let i = 0; i < n; i++) o[i] = a[i]; for (let i = 0; i < x; i++) { const t = i / x; o[i] = a[n + i] * (1 - t) + a[i] * t; } return o; }
export function loopSound(key, sr, r) {
  if (key === 'plant' || key === 'convoy') return warLoop(key, sr, r);
  const len = 3.2, n = (len * sr) | 0; let a = f32(n);
  if (key === 'generator') { const f = 24.5; for (let i = 0; i < n; i++) { const t = i / sr, ph = (t * f) % 1; a[i] = Math.exp(-ph * 9) * (Math.sin(2 * Math.PI * 49 * t) * 0.6 + Math.sin(2 * Math.PI * 98 * t) * 0.3); } const nz = white(n, r); filt(nz, 'bp', 1800, 0.8, sr); am(nz, sr, 24.5, 0.8, r); add(a, nz, 0, 0.12); const ex = pink(n, r); filt(ex, 'lp', 600, 0.7, sr); add(a, ex, 0, 0.35); }
  else if (key === 'ac') { for (let i = 0; i < n; i++) { const t = i / sr; a[i] = Math.sin(2 * Math.PI * 100 * t) * 0.15 + Math.sin(2 * Math.PI * 41 * t) * 0.2; } const nz = pink(n, r); filt(nz, 'lp', 2600, 0.7, sr); am(nz, sr, 41, 0.25, r); add(a, nz, 0, 0.8); }
  else if (key === 'hum') { for (let i = 0; i < n; i++) { const t = i / sr, s = Math.sin(2 * Math.PI * 100 * t); a[i] = Math.tanh(s * 3) * 0.3 + Math.sin(2 * Math.PI * 200 * t) * 0.1; } const nz = white(n, r); filt(nz, 'bp', 3000, 1, sr); add(a, nz, 0, 0.03); }
  else if (key === 'fire') { const rr = brown(n, r); filt(rr, 'lp', 350, 0.7, sr); am(rr, sr, 0.7, 0.5, r, 0.6); add(a, rr, 0, 1); for (let k = 0; k < 140; k++) add(a, grain(sr, r, r.range(0.001, 0.006), r.range(800, 5000), 1.5, r.range(0.1, 0.9)), r.next() * n, 1); const hs = white(n, r); filt(hs, 'hp', 2500, 0.7, sr); am(hs, sr, 1.3, 0.6, r, 0.5); add(a, hs, 0, 0.06); }
  else if (key === 'flap') { const nz = white(n, r); filt(nz, 'bp', 900, 0.7, sr); let g = 0; for (let i = 0; i < n; i++) { if (r.next() < 6 / sr) g = 1; g *= 0.9993; nz[i] *= g * (0.5 + 0.5 * Math.sin(i / sr * 2 * Math.PI * 7)); } add(a, nz, 0, 1); }
  else if (key === 'radio') { const hs = white(n, r); filt(hs, 'bp', 1800, 0.7, sr); add(a, hs, 0, 0.15); let t = 0.3; while (t < len - 1) { const v = voice(r.pick(['callout', 'reload']), sr, r, r.range(100, 150)); filt(v, 'bp', 1500, 0.6, sr); sat(v, 3); add(a, v, t * sr, 0.6); t += v.length / sr + r.range(0.4, 1.2); } }
  a = loopify(a, sr); return norm(a, 0.7);
}
// planta en marcha y columna de vehículos a lo lejos; los ciclos caben enteros en el bucle
function warLoop(key, sr, r) {
  const len = 5, n = (len * sr) | 0, a = f32(n), TP = 2 * Math.PI;
  const m = n + ((0.25 * sr) | 0), b = f32(m);
  if (key === 'plant') { for (let i = 0; i < m; i++) { const t = i / sr; b[i] = Math.sin(TP * 50 * t) * 0.18 + Math.sin(TP * 100 * t + 0.6) * 0.16 + Math.sin(TP * 151 * t) * 0.05; } const nz = pink(m, r); filt(nz, 'lp', 900, 0.7, sr); am(nz, sr, 6, 0.35, r); add(b, nz, 0, 0.55); for (let k = 0; k < 4; k++) { const h = (0.5 * sr) | 0, q = brown(h, r); env(q, sr, 0.004, 0.11); filt(q, 'lp', 260, 1.1, sr); add(b, q, (k * 1.25 + 0.2) * sr, 2.6); const c = white((0.2 * sr) | 0, r); env(c, sr, 0.002, 0.05); filt(c, 'bp', 1300 + r.range(-200, 200), 2, sr); add(b, c, (k * 1.25 + 0.27) * sr, 0.25); } }
  else { for (const [f0, g] of [[27, 0.5], [31, 0.42], [36.5, 0.34]]) { let ph = r.next(), dr = 0; for (let i = 0; i < m; i++) { if (i % 512 === 0) dr = dr * 0.96 + r.range(-0.012, 0.012); ph += f0 * (1 + dr) / sr; const p = ph % 1; b[i] += Math.exp(-p * 6) * Math.sin(TP * ph * 3) * g + Math.sin(TP * ph) * g * 0.7; } } const nz = brown(m, r); filt(nz, 'lp', 420, 0.7, sr); am(nz, sr, 1.1, 0.4, r, 0.5); add(b, nz, 0, 1.1); const ty = pink(m, r); filt(ty, 'bp', 1200, 0.5, sr); am(ty, sr, 0.8, 0.4, r, 0.6); add(b, ty, 0, 0.16); }
  return norm(loopify(b, sr), 0.75);
}
function birds(sr, r) { const notes = r.int(3, 9), n = ((notes * 0.12 + 0.3) * sr) | 0, a = f32(n); let t = 0.02; const base = r.range(2600, 5200);
  for (let k = 0; k < notes; k++) { const d = r.range(0.03, 0.09), m = (d * sr) | 0, f0 = base * r.range(0.8, 1.3), f1 = f0 * r.range(0.7, 1.5); let ph = 0; for (let i = 0; i < m; i++) { const u = i / m, f = f0 + (f1 - f0) * u + Math.sin(i / sr * 2 * Math.PI * 60) * 180; ph += f / sr; a[((t * sr) | 0) + i] += Math.sin(2 * Math.PI * ph) * Math.sin(Math.PI * u); } t += d + r.range(0.02, 0.08); }
  return fade(norm(a, 0.6), sr, 0.005, 0.02); }
function cricket(sr, r) { const n = (3 * sr) | 0, a = f32(n), f = r.range(4200, 4800); let t = 0.05; while (t < 2.8) { for (let p = 0; p < r.int(3, 5); p++) { const s = ((t + p * 0.03) * sr) | 0, m = (0.012 * sr) | 0; for (let i = 0; i < m && s + i < n; i++) a[s + i] += Math.sin(2 * Math.PI * f * i / sr) * Math.sin(Math.PI * i / m); } t += r.range(0.32, 0.5); } return norm(a, 0.4); }
function dog(sr, r) { const n = (1.4 * sr) | 0, a = f32(n); let t = 0.02; for (let k = 0; k < r.int(2, 3); k++) { const v = voice('death', sr, r, r.range(330, 480)); filt(v, 'lp', 1800, 0.7, sr); add(a, v.subarray(0, Math.min(v.length, (0.2 * sr) | 0)), t * sr, 1); t += r.range(0.25, 0.45); } filt(a, 'lp', 1100, 0.7, sr); return norm(a, 0.6); }
function boom(sr, r) { const n = (5 * sr) | 0, a = sweep(n, sr, 55, 28, 0.6, 1); const rb = brown(n, r); filt(rb, 'lp', 160, 0.7, sr); env(rb, sr, 0.02, 1.4); am(rb, sr, 2.5, 0.5, r, 0.6); add(a, rb, 0, 1.5); for (const [t, g] of [[0.5, 0.4], [1.1, 0.25], [1.9, 0.15]]) add(a, Float32Array.from(a.subarray(0, (1 * sr) | 0)), t * sr, g); filt(a, 'lp', 400, 0.7, sr); return fade(norm(a, 0.9), sr, 0.01, 1); }
// ------------------------------------------------------------------ explosiones y lanzagranadas
// cerca: onda N de sobrepresión, golpe grave, ráfaga de banda ancha saturada, metralla y cascotes que caen, retumbo
function explClose(sr, r) {
  const n = (4.4 * sr) | 0, ch = [], hit = f32(n); add(hit, nwave(n, sr, 2.8 + r.range(0, 0.6), 1, 0)); add(hit, sweep(n, sr, 118, 27, 0.4, 1.3, 0.001)); add(hit, sweep(n, sr, 64, 34, 0.75, 0.6, 0.004));
  for (let c = 0; c < 2; c++) {
    const a = Float32Array.from(hit), b = white((0.9 * sr) | 0, r); add(b, pink(b.length, r), 0, 1.2); for (let i = 0; i < b.length; i++) { const t = i / sr; b[i] *= Math.min(1, t / 0.0006) * (0.75 * Math.exp(-t / 0.075) + 0.25 * Math.exp(-t / 0.3)); } sat(norm(b, 1), 4.2); dark(b, sr, 13000, 320, 0.13); add(a, norm(b, 1), 0, 1);
    const fire = pink((1.8 * sr) | 0, r); env(fire, sr, 0.03, 0.42); am(fire, sr, 14, 0.5, r, 0.6); dark(fire, sr, 2400, 260, 0.5); add(a, norm(fire, 1), 0.02 * sr, 0.5); // la bola de gases
    const rum = brown(n, r); filt(rum, 'lp', 170, 0.7, sr); env(rum, sr, 0.05, 1.5); am(rum, sr, 2.2, 0.5, r, 0.5); add(a, norm(rum, 1), 0, 0.42);
    add(a, DEB(sr, r, n, 60, 1.7, 1500, 5200, 0.42), (0.28 + r.range(0, 0.1)) * sr, 1); add(a, DEB(sr, r, n, 34, 2.4, 260, 1100, 1), (0.5 + r.range(0, 0.12)) * sr, 1); for (let k = 0; k < 5; k++) add(a, sweep((0.2 * sr) | 0, sr, r.range(130, 190), 70, 0.03, r.range(0.08, 0.2)), r.range(0.7, 2.2) * sr, 1); // metralla, cascotes y terrones
    let t = r.range(0.11, 0.16), g = 0.26; const e0 = Float32Array.from(a.subarray(0, (0.35 * sr) | 0)); fade(e0, sr, 0, 0.12); for (let k = 0; k < 5; k++) { const e = Float32Array.from(e0); filt(e, 'lp', 1500 / (1 + k * 0.6), 0.6, sr); add(a, e, t * sr, g); t *= r.range(1.5, 1.9); g *= 0.68; }
    filt(a, 'hp', 24, 0.7, sr); ch.push(a);
  }
  normPair(ch[0], ch[1], 0.98); for (const c of ch) { fade(c, sr, 0, 0.6); }
  return ch;
}
// lejos: estampido grave con ecos en las fachadas
function explFar(sr, r) {
  const n = (4.5 * sr) | 0, a = f32(n);
  add(a, sweep(n, sr, 62, 24, 0.7, 1.2, 0.002));
  const b = pink((0.9 * sr) | 0, r); filt(b, 'lp', 900, 0.7, sr); env(b, sr, 0.004, 0.25); sat(b, 2); add(a, b, 0, 0.8);
  const rum = brown(n, r); filt(rum, 'lp', 140, 0.7, sr); env(rum, sr, 0.05, 1.6); am(rum, sr, 1.8, 0.5, r, 0.5); add(a, rum, 0, 1.1);
  const L = Float32Array.from(a), R = Float32Array.from(a); let t = 0.15, g = 0.5;
  for (let k = 0; k < 6; k++) { t += r.range(0.12, 0.35); const e = Float32Array.from(a.subarray(0, (0.9 * sr) | 0)); filt(e, 'lp', 600 / (1 + k * 0.3), 0.7, sr); const side = r.next(); add(L, e, t * sr, g * (0.4 + side * 0.6)); add(R, e, (t + r.range(-0.02, 0.02)) * sr, g * (1 - side * 0.6)); g *= 0.72; }
  normPair(L, R, 0.9); fade(L, sr, 0, 0.5); fade(R, sr, 0, 0.5); return [L, R];
}
// disparo del M203: «bloop» hueco de baja presión
function glLaunch(sr, r) {
  const n = (0.6 * sr) | 0, a = f32(n);
  add(a, sweep(n, sr, 210, 70, 0.06, 1.0, 0.0));
  const b = burst(sr, r, (0.08 * sr) | 0, 'bp', 900, 1.2, 0.0003, 0.012, 0.6)[0]; add(a, b);
  add(a, clk(sr, r, 1600, 0.03, 0.5), 0.004 * sr);
  const tube = modal(n, sr, [{ f: 320 * r.range(0.95, 1.05), d: 0.09, a: 0.4 }, { f: 760, d: 0.05, a: 0.2 }], r); add(a, tube);
  return fade(norm(a, 0.95), sr, 0.0005, 0.08);
}
// granada que rebota: tintineo metálico seco más golpe sordo
function grenBounce(sr, r) {
  const n = (0.35 * sr) | 0, a = modal(n, sr, rndModes(r, 5, 1900, 6200, 0.01, 0.06, 0.2, 0.8), r);
  add(a, burst(sr, r, (0.05 * sr) | 0, 'lp', 600, 0.8, 0.0005, 0.012, 0.9)[0]); return fade(norm(a, 0.9), sr, 0.0005, 0.04);
}
// anilla y cuchara
function grenPin(sr, r) {
  const n = (0.7 * sr) | 0, a = f32(n);
  add(a, clk(sr, r, 3400, 0.015, 0.7)); add(a, friction(sr, r, 0.08, 2500, 3600, 2, 0.4), 0.02 * sr);
  add(a, modal(n, sr, [{ f: 2900 * r.range(0.95, 1.05), d: 0.12, a: 0.8 }, { f: 5300, d: 0.06, a: 0.4 }], r), 0.38 * sr);
  return fade(norm(a, 0.85), sr, 0.0005, 0.05);
}
function heli(sr, r) { const len = 14, n = (len * sr) | 0, a = f32(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / sr, u = t / len, bpf = 19 - 3.5 * u, prox = Math.exp(-((u - 0.45) ** 2) / 0.06); ph += bpf / sr; const p = ph % 1; a[i] = (Math.exp(-p * 14) * Math.sin(2 * Math.PI * 85 * p / bpf * 6) * 0.8) * prox; }
  const bb = pink(n, r); filt(bb, 'lp', 1400, 0.7, sr); for (let i = 0; i < n; i++) bb[i] *= Math.exp(-(((i / n) - 0.45) ** 2) / 0.05) * 0.5; add(a, bb);
  const tw = f32(n); for (let i = 0; i < n; i++) { const u = i / n; tw[i] = Math.sin(2 * Math.PI * (5900 - 900 * u) * i / sr) * 0.02 * Math.exp(-((u - 0.42) ** 2) / 0.02); } add(a, tw);
  filt(a, 'lp', 2500, 0.7, sr); return fade(norm(a, 0.85), sr, 0.5, 1); }
// mortero de 60 mm: golpe seco y hueco del tubo, con la placa clavándose en el suelo
function mortFire(sr, r) { const n = (1.1 * sr) | 0, a = f32(n); add(a, sweep(n, sr, 165 * r.range(0.96, 1.04), 48, 0.1, 1.25, 0.004)); const b = burst(sr, r, (0.14 * sr) | 0, 'bp', 620, 0.9, 0.0004, 0.028, 1)[0]; add(a, b, 0.004 * sr, 0.9); add(a, modal(n, sr, [{ f: 236 * r.range(0.98, 1.02), d: 0.16, a: 0.5 }, { f: 471, d: 0.1, a: 0.26 }, { f: 905, d: 0.05, a: 0.14 }], r), 0.004 * sr); add(a, clk(sr, r, 1500, 0.02, 0.4), 0); const e = pink((0.5 * sr) | 0, r); filt(e, 'lp', 700, 0.7, sr); env(e, sr, 0.01, 0.12); add(a, e, 0.02 * sr, 0.35); sat(a, 1.7); return fade(norm(a, 0.95), sr, 0.0005, 0.2); }
// la granada que cae: silbido que baja de tono y crece hasta el final
function mortWhistle(sr, r) { const L = 1.45, n = (L * sr) | 0, a = f32(n), w = white(n, r), bq = new Biquad('bp', 1500, 14, sr), f0 = r.range(1500, 1800), f1 = r.range(620, 760); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n, f = f0 + (f1 - f0) * u * u; if (i % 64 === 0) bq.set('bp', f, 9, sr); ph += f / sr; const e = Math.pow(u, 2.4) * (1 - Math.pow(u, 40)); a[i] = bq.p(w[i]) * 2.2 * e + Math.sin(ph * 6.2832) * 0.16 * e; } return fade(norm(a, 0.7), sr, 0.1, 0.02); }
// la bengala que se abre, muy arriba
function mortPop(sr, r) { const n = (0.9 * sr) | 0, a = f32(n); add(a, sweep(n, sr, 260, 90, 0.05, 0.8, 0.002)); const b = burst(sr, r, (0.4 * sr) | 0, 'bp', 1300, 0.7, 0.001, 0.07, 1)[0]; add(a, b, 0, 0.8); filt(a, 'lp', 2600, 0.7, sr); return fade(norm(a, 0.8), sr, 0.001, 0.2); }
// tono corto del que avisa de una mina
function mineFind(sr, r) { const n = (0.35 * sr) | 0, a = f32(n); for (const t of [0, 0.13]) add(a, modal(n, sr, [{ f: 1180, d: 0.05, a: 0.5 }, { f: 2360, d: 0.02, a: 0.15 }], r), t * sr); return fade(norm(a, 0.6), sr, 0.002, 0.05); }
// la campana que se abre: el siseo de la tela al salir, el estirón seco y el temblor mientras se llena
function chuteOpen(sr, r) { const n = (1.7 * sr) | 0, a = f32(n), h = white((0.5 * sr) | 0, r); filt(h, 'bp', 2100, 0.7, sr); env(h, sr, 0.16, 0.12); add(a, h, 0, 0.4); const at = 0.42, b = pink((0.35 * sr) | 0, r); env(b, sr, 0.002, 0.05); dark(b, sr, 6000, 400, 0.06); add(a, norm(b, 1), at * sr, 0.95); add(a, sweep(n, sr, 120, 55, 0.06, 0.8, at)); const f = pink((1.1 * sr) | 0, r); filt(f, 'bp', 700, 0.6, sr); env(f, sr, 0.02, 0.32); am(f, sr, 21, 0.85, r, 0.4); add(a, norm(f, 1), (at + 0.05) * sr, 0.4); return fade(norm(a, 0.85), sr, 0.01, 0.2); }
// alguien que llega al suelo: las botas, el cuerpo que rueda, el equipo y la tela que cae detrás
function chuteMan(sr, r) { const n = (1.6 * sr) | 0, a = f32(n); for (const [t, g] of [[0, 1], [0.05, 0.7], [0.19, 0.55], [0.31, 0.35]]) { add(a, sweep((0.25 * sr) | 0, sr, 130, 55, 0.035, g), t * sr); const b = pink((0.12 * sr) | 0, r); env(b, sr, 0.001, 0.025); filt(b, 'lp', 1200, 0.7, sr); add(a, norm(b, 1), t * sr, g * 0.5); } add(a, gear(sr, r), 0.08 * sr, 0.5); const c = pink((1.1 * sr) | 0, r); filt(c, 'bp', 900, 0.5, sr); env(c, sr, 0.25, 0.3); am(c, sr, 11, 0.7, r, 0.5); add(a, norm(c, 1), 0.35 * sr, 0.22); return fade(norm(a, 0.85), sr, 0.0005, 0.2); }
// una carga: el palé que se clava, la suspensión o la madera, y lo que lleva dentro
function chuteBox(sr, r) { const n = (1.5 * sr) | 0, a = f32(n); add(a, sweep(n, sr, 95, 38, 0.13, 1.2)); const b = pink((0.4 * sr) | 0, r); env(b, sr, 0.001, 0.05); dark(b, sr, 5200, 300, 0.07); add(a, norm(b, 1), 0, 0.8); add(a, modal(n, sr, rndModes(r, 9, 120, 900, 0.03, 0.12, 0.4, 1), r), 0, 1.2); add(a, grains(n, sr, r, 22, 0.05, 0.6, 'exp', () => grain(sr, r, r.range(0.004, 0.012), r.range(500, 2600), 3, r.range(0.05, 0.3)))); add(a, sweep((0.4 * sr) | 0, sr, 80, 42, 0.07, 0.4), 0.24 * sr); return fade(norm(a, 0.92), sr, 0.0005, 0.15); }
// avión de cuatro turbohélices que pasa por encima: el batir de las palas baja de tono al alejarse (Doppler) y el aire se come lo agudo
function planePass(sr, r) {
  const T = 15, n = (T * sr) | 0, v = 78, h = 130, tm = 7.2, L = f32(n), R = f32(n), br = pink(n, r), wh = white(n, r); let p1 = 0, p2 = 0, w = 0, y1 = 0, y2 = 0, z = 0, z2 = 0, k = 0, g = 0, pan = 0, f = 0; for (let i = 0; i < n; i++) { if (i % 64 === 0) { const t = i / sr - tm, x = v * t, d = Math.hypot(x, h), dop = 1 / (1 + (v * x / d) / 343); f = 68 * dop; g = (h / d) ** 1.25; k = 1 - Math.exp(-2 * Math.PI * (420 + 2700 * (h / d) ** 2) / sr); pan = clamp01(0.5 + 0.35 * Math.sin(Math.atan2(x, h))); } p1 += f / sr; p2 += f * 1.0125 / sr; w += 0.43 / sr; const beat = 0.75 + 0.25 * Math.sin(6.2832 * w), q = (u) => { const s = u % 1; return Math.exp(-s * 5) * Math.sin(6.2832 * u * 2) + 0.55 * Math.sin(6.2832 * u) + 0.2 * Math.sin(6.2832 * u * 3); }, s = (q(p1) + q(p2) * beat) * 0.42 + br[i] * 0.85 * (0.75 + 0.25 * Math.sin(6.2832 * p1)); y1 += (s - y1) * k; y2 += (y1 - y2) * k; z += (wh[i] - z) * k; z2 = z - z2 * 0.2; const o = (y2 + z2 * 0.05) * g; L[i] = o * Math.sqrt(1 - pan); R[i] = o * Math.sqrt(pan); }
  normPair(L, R, 0.9); for (const c of [L, R]) fade(c, sr, 1.6, 2.6); return [L, R];
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// pitido y corte de la radio al abrir y al soltar el micrófono
function squelch(sr, r) { const n = (0.26 * sr) | 0, a = f32(n), h = white((0.13 * sr) | 0, r); filt(h, 'bp', 1900, 0.8, sr); env(h, sr, 0.002, 0.045); add(a, h, 0.03 * sr, 0.4); add(a, clk(sr, r, 1700, 0.006, 0.5)); const f = 1180; for (let i = 0; i < 0.07 * sr; i++) a[((0.1 * sr) | 0) + i] += Math.sin(6.2832 * f * i / sr) * 0.24 * Math.sin(Math.PI * i / (0.07 * sr)); return fade(norm(a, 0.7), sr, 0.0005, 0.03); }
// ------------------------------------------------------------------ respuestas al impulso
const IRT = { small: [0.38, 6000, 0.004, 0.018, 10], medium: [0.7, 5000, 0.006, 0.03, 12], hall: [2.3, 4200, 0.02, 0.09, 14], alley: [1.15, 4500, 0.008, 0.05, 18], street: [1.5, 3800, 0.03, 0.25, 8], open: [0.85, 2200, 0.05, 0.45, 5] };
function ir(type, sr, r) {
  const [rt, bright, e0, e1, taps] = IRT[type], n = ((rt * 1.3 + 0.1) * sr) | 0, out = [f32(n), f32(n)];
  for (let ch = 0; ch < 2; ch++) {
    const a = out[ch];
    for (let k = 0; k < taps; k++) { const t = type === 'alley' ? e0 + k * r.range(0.016, 0.022) : r.range(e0, e1), g = (type === 'alley' ? Math.pow(0.82, k) : r.range(0.3, 0.9)) * 0.6; a[(t * sr) | 0] += g * (r.next() < 0.5 ? -1 : 1); }
    const late = white(n, r); let lp = 0; const ls = (e1 * 0.8 * sr) | 0;
    for (let i = 0; i < n; i++) { const t = i / sr, d = Math.exp(-6.9 * t / rt), c = Math.exp(-2 * Math.PI * (bright * Math.exp(-t / rt * 1.6) + 300) / sr); lp = late[i] * (1 - c) + lp * c; a[i] += lp * d * Math.min(1, i / Math.max(1, ls)) * 0.9; }
    filt(a, 'lp', bright * 1.5, 0.7, sr); filt(a, 'hp', type === 'open' ? 120 : 60, 0.7, sr);
  }
  normPair(out[0], out[1], 0.6); return out;
}
// ------------------------------------------------------------------ construcción
export async function buildBank(sr, onProgress) {
  const bank = new Map(), jobs = [];
  const J = (key, n, fn) => jobs.push([key, n, fn]);
  for (const w in GP) { J('gun_' + w, 5, (r) => gunClose(sr, r, GP[w])); J('gunm_' + w, 3, (r) => gunDistant(sr, r, FARP[w], false)); J('gund_' + w, 3, (r) => gunDistant(sr, r, FARP[w], true)); }
  J('crack', 6, (r) => crack(sr, r)); J('whiz', 4, (r) => whiz(sr, r)); J('ric', 6, (r) => ricochet(sr, r));
  for (const k of ['concrete', 'plaster', 'brick', 'asphalt', 'adobe', 'sandbag', 'metal', 'metalDoor', 'vehicle', 'fence', 'wood', 'sand', 'dirt', 'tile', 'flesh', 'plate', 'helmet', 'fabric', 'foliage', 'plastic', 'rubber', 'cardboard', 'glass', 'water']) J('imp_' + k, 4, (r) => impact(k, sr, r));
  for (const s of ['sand', 'dirt', 'gravel', 'asphalt', 'concrete', 'tile', 'wood', 'glass', 'water']) J('step_' + s, 6, (r) => step(s, sr, r));
  J('gear', 8, (r) => gear(sr, r)); J('chute_open', 3, (r) => chuteOpen(sr, r)); J('chute_man', 3, (r) => chuteMan(sr, r)); J('chute_box', 2, (r) => chuteBox(sr, r)); J('plane', 1, (r) => planePass(sr, r)); J('squelch', 3, (r) => squelch(sr, r));
  for (const k of RELOAD_KEYS) J(k, 2, (r) => reloadSound(k, sr, r));
  for (const k of ['dryfire', 'lastround', 'selector', 'switch', 'flashlight', 'nvg_on', 'nvg_off', 'bandage', 'door_open', 'door_close', 'kick', 'mdoor_open', 'mdoor_close', 'gate_open', 'gate_close', 'shutter_open', 'shutter_close', 'shutter_end', 'latch', 'glass_break', 'crate_break', 'magdrop', 'bodyfall', 'weapondrop', 'hurt', 'heartbeat']) J(k, k === 'glass_break' ? 3 : 2, (r) => foley(k, sr, r));
  J('casing_hard', 6, (r) => foley('casing_hard', sr, r)); J('casing_soft', 4, (r) => foley('casing_soft', sr, r));
  J('breath_in', 6, (r) => foley('breath_in', sr, r)); J('breath_out', 6, (r) => foley('breath_out', sr, r));
  // (las voces se sintetizan aparte, en speech.js, al vuelo)
  J('radio', 5, (r) => radio(sr, r));
  J('loop_wind', 1, (r) => windLoop(sr, r));
  for (const k of ['generator', 'ac', 'hum', 'fire', 'flap', 'radio', 'plant', 'convoy']) J('loop_' + k, 1, (r) => loopSound(k, sr, r));
  J('expl_close', 3, (r) => explClose(sr, r)); J('expl_far', 2, (r) => explFar(sr, r)); J('gl_launch', 3, (r) => glLaunch(sr, r)); J('gren_bounce', 5, (r) => grenBounce(sr, r)); J('gren_pin', 2, (r) => grenPin(sr, r)); J('mort_fire', 3, (r) => mortFire(sr, r)); J('mort_whistle', 3, (r) => mortWhistle(sr, r)); J('mort_pop', 2, (r) => mortPop(sr, r)); J('mine_find', 1, (r) => mineFind(sr, r));
  J('birds', 8, (r) => birds(sr, r)); J('cricket', 4, (r) => cricket(sr, r)); J('dog', 3, (r) => dog(sr, r)); J('boom', 3, (r) => boom(sr, r)); J('heli', 1, (r) => heli(sr, r));
  for (const t in IRT) J('ir_' + t, 1, (r) => ir(t, sr, r));
  let done = 0; const total = jobs.reduce((s, j) => s + j[1], 0);
  for (const [key, n, fn] of jobs) {
    const arr = []; for (let v = 0; v < n; v++) { arr.push(fn(new RNG(key.length * 7919 + v * 104729 + 17))); done++; }
    bank.set(key, arr); if (onProgress) onProgress(done / total, key);
    await new Promise((res) => setTimeout(res, 0));
  }
  return bank;
}
