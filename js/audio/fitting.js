// Lo que suena al montar piezas en el arma: el supresor que toca el cañón, las vueltas de rosca, el cierre que lo bloquea, los clips del raíl, el
// láser. Y el metal caliente: los chasquidos con los que encoge al enfriarse y el reventón de un supresor quemado. Todo sintetizado.
import { white, pink, filt, env, add, f32, modal, norm, fade, sat, sweep, grain, nwave } from './dsp.js';
import { RNG } from '../core/util.js';
const N = (s, sr) => (s * sr) | 0;
// bote hueco de acero golpeado
const clink = (sr, r, f, tau, dur = 0.16) => { const a = modal(N(dur, sr), sr, [[1, 1], [1.63, 0.75], [2.31, 0.6], [3.42, 0.4], [4.9, 0.2]].map(([k, g]) => ({ f: f * k * r.range(0.985, 1.015), d: tau * r.range(0.8, 1.2) / Math.sqrt(k), a: g })), r); add(a, env(filt(white(N(0.02, sr), r), 'bp', f * 2.2, 0.8, sr), sr, 0.0002, 0.0022), 0, 1.2); return norm(a, 1); };
const thud = (sr, r, f, tau) => env(filt(pink(N(0.09, sr), r), 'lp', f, 0.8, sr), sr, 0.0005, tau);
// un cuarto de vuelta largo con el guante: la rosca rasca a saltitos, cada vez más prieta (k de 0 a 1)
function turn(sr, r, k) {
  const d = 0.25, n = N(d, sr), a = f32(n), f = 2700 + 900 * k; let t = 0.012; while (t < d - 0.03) { const u = t / d, v = Math.sin(Math.PI * Math.min(1, u * 1.08)); add(a, grain(sr, r, r.range(0.0025, 0.006), f * r.range(0.8, 1.35), 2.2, (0.35 + 0.65 * v) * r.range(0.5, 1)), t * sr); t += r.range(0.004, 0.0075) / (0.45 + 0.75 * v); }
  const s = filt(white(n, r), 'bp', f * 1.25, 1.1, sr); for (let i = 0; i < n; i++) s[i] *= Math.sin(Math.PI * i / n) ** 1.3 * (0.75 + 0.25 * Math.sin(i / sr * 6.283 * (34 + 16 * k))); add(a, s, 0, 0.22 + 0.16 * k);
  const w = filt(pink(n, r), 'bp', 620, 0.8, sr); for (let i = 0; i < n; i++) w[i] *= Math.sin(Math.PI * i / n) ** 1.6; add(a, w, 0, 0.5); add(a, clink(sr, r, 1650 + 260 * k, 0.012, 0.08), N(d * 0.8, sr), 0.16 + 0.2 * k); return fade(norm(a, 0.8), sr, 0.002, 0.02);
}
const MAKE = {
  can_tap: (sr, r) => { const a = f32(N(0.24, sr)); add(a, clink(sr, r, 1720, 0.03), 0, 0.8); add(a, clink(sr, r, 1890, 0.022), N(0.052, sr), 0.42); add(a, thud(sr, r, 700, 0.009), 0, 0.7); return a; },
  can_turn: (sr, r, i) => turn(sr, r, i / 3),
  can_lock: (sr, r) => { const a = f32(N(0.3, sr)); for (let k = 0; k < 3; k++) add(a, clink(sr, r, 3100 + 120 * k, 0.006, 0.05), N(0.024 * k, sr), 0.4 + 0.1 * k); add(a, clink(sr, r, 1480, 0.026), N(0.092, sr), 1); add(a, clink(sr, r, 2650, 0.012, 0.09), N(0.097, sr), 0.6); add(a, thud(sr, r, 520, 0.014), N(0.092, sr), 1.3); return a; },
  can_off: (sr, r) => { const a = f32(N(0.34, sr)), s = filt(white(N(0.13, sr), r), 'bp', 2300, 0.9, sr); for (let i = 0; i < s.length; i++) s[i] *= Math.sin(Math.PI * i / s.length) ** 1.5; add(a, s, 0, 0.3); add(a, clink(sr, r, 1560, 0.05, 0.22), N(0.1, sr), 0.85); add(a, thud(sr, r, 600, 0.012), N(0.1, sr), 0.6); return a; },
  clip_on: (sr, r) => { const a = f32(N(0.3, sr)); add(a, clink(sr, r, 2100, 0.008, 0.06), 0, 0.5); add(a, turn(sr, r, 0.9).subarray(N(0.08, sr), N(0.17, sr)), N(0.03, sr), 0.4); add(a, clink(sr, r, 1250, 0.014, 0.12), N(0.15, sr), 1); add(a, thud(sr, r, 650, 0.012), N(0.15, sr), 1); return a; },
  clip_off: (sr, r) => { const a = f32(N(0.24, sr)); add(a, clink(sr, r, 1380, 0.012, 0.1), 0, 0.9); add(a, thud(sr, r, 600, 0.01), 0, 0.8); add(a, clink(sr, r, 2050, 0.01, 0.08), N(0.09, sr), 0.45); return a; },
  ir_click: (sr, r) => { const a = f32(N(0.09, sr)); add(a, clink(sr, r, 3600, 0.003, 0.04), 0, 0.7); add(a, clink(sr, r, 2700, 0.004, 0.04), N(0.026, sr), 1); return a; },
  hot_tick: (sr, r) => { const a = f32(N(0.12, sr)); add(a, clink(sr, r, r.range(3300, 5600), 0.009, 0.1), 0, 1); return a; },
  can_blow: (sr, r) => { const n = N(0.7, sr), a = f32(n); add(a, filt(nwave(n, sr, 2.2, 1), 'lp', 3200, 0.7, sr), 0, 1.1); add(a, sweep(n, sr, 260, 70, 0.045, 0.9)); add(a, env(filt(white(N(0.2, sr), r), 'hp', 900, 0.6, sr), sr, 0.0004, 0.03), 0, 0.9); add(a, clink(sr, r, 780, 0.09, 0.5), N(0.002, sr), 0.8); add(a, clink(sr, r, 1930, 0.05, 0.3), N(0.004, sr), 0.6); for (let k = 0; k < 7; k++) add(a, clink(sr, r, r.range(2400, 5200), 0.02, 0.12), N(r.range(0.09, 0.5), sr), r.range(0.08, 0.22)); return sat(a, 1.6); },
};
const LV = { can_tap: 0.75, can_turn: 0.62, can_lock: 0.9, can_off: 0.75, clip_on: 0.8, clip_off: 0.7, ir_click: 0.4, hot_tick: 0.35, can_blow: 0.97 }, CN = { can_turn: 4, hot_tick: 6 };
export const make = (k, sr, i = 0) => fade(norm(MAKE[k](sr, new RNG(9100 + k.length * 131 + k.charCodeAt(4) * 7 + i * 977), i), LV[k]), sr, 0.0002, 0.02);
export function fitBank(sr) { const B = new Map(); for (const k in MAKE) B.set(k, Array.from({ length: CN[k] || 2 }, (_, i) => make(k, sr, i))); return B; }
// la maniobra entera de una vez, para el selector de equipo: dura s segundos
export function canWhole(sr, on, s = 1.25) { const a = f32(N(s + 0.35, sr)), put = (k, u, i = 0, g = 1) => add(a, make(k, sr, i), N(u * s, sr), g); if (on) { put('can_tap', 0.27); for (let i = 0; i < 3; i++) put('can_turn', 0.36 + i * 0.17, i + 1); put('can_lock', 0.86); } else { put('can_lock', 0.04, 1, 0.8); for (let i = 0; i < 3; i++) put('can_turn', 0.14 + i * 0.17, 3 - i); put('can_off', 0.64); } return fade(norm(a, 0.8), sr, 0.0005, 0.03); }
