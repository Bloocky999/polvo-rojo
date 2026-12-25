// Disparos con supresor. Nada de grabaciones: se construyen con lo que de verdad se oye a unos metros de uno.
// 1) el golpe del gas dentro del tubo: grave, muy corto y sin el estallido; 2) el soplido con el que sale, que es lo que queda de la boca de fuego,
// coloreado por la resonancia del bote; 3) si la bala es supersónica, su chasquido seco, que el supresor no quita; 4) el arma: cierre atrás,
// cierre delante y el muelle, que ahora sí se oyen porque nada los tapa.
import { white, pink, filt, env, add, f32, modal, nwave, norm, fade, sat, sweep, grain } from './dsp.js';
import { RNG } from '../core/util.js';
// th: tono del golpe (Hz) · body: cuánto dura el golpe · gas: caída del soplido · ring: resonancia del bote · sup: chasquido · bolt: cuándo vuelve el cierre · mech: su volumen · f: tono del metal
export const CANS = {
  m4: { th: 175, body: 0.02, gas: 0.042, ring: 1450, sup: 0.62, back: 0.021, bolt: 0.062, mech: 0.3, f: 2500 },
  mk14: { th: 118, body: 0.03, gas: 0.062, ring: 980, sup: 0.85, back: 0.026, bolt: 0.082, mech: 0.34, f: 1750 },
  g19: { th: 215, body: 0.018, gas: 0.034, ring: 1150, sup: 0, back: 0.015, bolt: 0.05, mech: 0.4, f: 3100 },
};
function metal(sr, r, f, a, tau) { const n = (0.09 * sr) | 0, M = []; for (const [k, g] of [[1, 1], [1.47, 0.7], [2.09, 0.55], [2.76, 0.4], [3.9, 0.22]]) M.push({ f: f * k * r.range(0.97, 1.03), d: tau * r.range(0.7, 1.2) / k, a: g * a }); const m = modal(n, sr, M, r); add(m, env(filt(white(n, r), 'bp', f * 1.7, 0.8, sr), sr, 0.0003, 0.0035), 0, a * 1.1); return m; }
function shot(sr, r, K) {
  const n = (0.42 * sr) | 0, o = f32(n), at = (0.0012 * sr) | 0;
  // golpe: onda de presión redondeada y un barrido grave
  add(o, filt(nwave(n, sr, 2.6, 0.7), 'lp', 900, 0.7, sr), at); add(o, sweep(n, sr, K.th * 2.1, K.th * 0.8, K.body, 0.85), at); add(o, env(filt(filt(pink(n, r), 'lp', 620, 0.8, sr), 'hp', 90, 0.7, sr), sr, 0.0006, K.body * 0.9), at, 1.35);
  // soplido: ruido con dos caídas y el tono del bote; empieza un poco después del golpe
  { const g = white(n, r); filt(g, 'hp', 420, 0.6, sr); filt(g, 'lp', 7600, 0.6, sr); filt(g, 'peak', K.ring * r.range(0.94, 1.06), 2.2, sr, 9); filt(g, 'peak', K.ring * 2.35, 2.6, sr, 5); const e1 = env(Float32Array.from(g), sr, 0.0016, K.gas * 0.32), e2 = env(g, sr, 0.004, K.gas); add(o, e1, at + 0.001 * sr, 0.95); add(o, e2, at + 0.002 * sr, 0.36); }
  // chasquido supersónico: seco, agudo y con una cola corta de lo que rebota cerca
  if (K.sup) { const c = filt(nwave(n, sr, 0.32, 1), 'hp', 1300, 0.7, sr); add(c, env(filt(filt(white(n, r), 'hp', 2100, 0.7, sr), 'lp', 9000, 0.6, sr), sr, 0.0002, 0.0042), 0, 0.42); for (let k = 0; k < 5; k++) add(c, grain(sr, r, r.range(0.006, 0.014), r.range(1700, 4200), 0.9, 0.16 / (k + 1)), ((0.011 + k * r.range(0.008, 0.014)) * sr) | 0); add(o, c, at + 0.0026 * sr, K.sup); }
  // el arma por dentro
  add(o, metal(sr, r, K.f * 0.82, K.mech * 0.9, 0.012), ((K.back + r.range(-0.001, 0.001)) * sr) | 0); add(o, metal(sr, r, K.f, K.mech * 1.4, 0.015), ((K.bolt + r.range(-0.002, 0.002)) * sr) | 0); { const s = env(filt(pink(n, r), 'bp', 620, 2.6, sr), sr, 0.006, 0.03); for (let i = 0; i < n; i++) s[i] *= 1 + 0.6 * Math.sin(i / sr * 6.283 * 96); add(o, s, (K.back * sr) | 0, K.mech * 0.4); }
  filt(o, 'hp', 55, 0.7, sr); return fade(norm(sat(o, 1.35), 0.92), sr, 0.0002, 0.06);
}
// lo que llega de lejos: solo el golpe y el soplido, sin mecánica
const afar = (a, sr) => { const o = Float32Array.from(a); filt(o, 'lp', 1250, 0.6, sr); filt(o, 'hp', 110, 0.6, sr); for (let i = (0.045 * sr) | 0; i < o.length; i++) o[i] *= Math.exp(-(i / sr - 0.045) / 0.03); return norm(o, 0.85); };
export function quietBank(sr) { const B = new Map(); for (const k in CANS) { const r = new RNG(5150 + k.charCodeAt(0) * 31 + k.length), L = Array.from({ length: 5 }, () => shot(sr, r, CANS[k])); B.set('guns_' + k, L); B.set('gunsf_' + k, L.slice(0, 3).map((a) => afar(a, sr))); } return B; }
