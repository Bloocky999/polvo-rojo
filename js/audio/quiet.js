// Disparos con supresor. Quitan el estampido de la boca, no el ruido: la bala sigue yendo a más de dos veces la velocidad del sonido y su chasquido
// es lo que manda. Lo que se oye, por orden: el golpe corto y grave del gas dentro del bote, el chasquido (casi a la vez, porque la bala ya sale
// supersónica), el soplido, el cierre del arma y, sobre todo, la cola: la onda de la bala va rebotando en el suelo y en las fachadas a medida que
// avanza, así que vuelve estirada, como un latigazo que se aleja. La 9 mm apenas pasa de la velocidad del sonido: chasca poco y se oye la corredera.
import { white, pink, filt, env, add, f32, modal, nwave, fade, sat, sweep, grain, normPair, am } from './dsp.js';
import { RNG } from '../core/util.js';
// th: tono del golpe (Hz) · body: cuánto dura · pop: su volumen · gas, gasV: caída y volumen del soplido · ring: resonancia del bote · sup: chasquido ·
// f: tono del chasquido · tail, tailV: cola · bolt, back: cuándo va y vuelve el cierre · mech: su volumen · m: tono del metal
export const CANS = {
  m4: { th: 165, body: 0.017, pop: 0.8, gas: 0.045, gasV: 0.3, ring: 1350, sup: 1, f: 1500, tail: 0.17, tailV: 0.34, back: 0.024, bolt: 0.066, mech: 0.15, m: 2500, len: 0.95 },
  mk14: { th: 105, body: 0.026, pop: 1, gas: 0.07, gasV: 0.46, ring: 880, sup: 1.05, f: 1050, tail: 0.25, tailV: 0.42, back: 0.028, bolt: 0.085, mech: 0.16, m: 1750, len: 1.25 },
  g19: { th: 210, body: 0.015, pop: 0.8, gas: 0.036, gasV: 0.4, ring: 1100, sup: 0.36, f: 1300, tail: 0.09, tailV: 0.15, back: 0.016, bolt: 0.052, mech: 0.3, m: 3100, len: 0.6 },
};
function metal(sr, r, f, a, tau) { const n = (0.09 * sr) | 0, M = []; for (const [k, g] of [[1, 1], [1.47, 0.7], [2.09, 0.55], [2.76, 0.4], [3.9, 0.22]]) M.push({ f: f * k * r.range(0.97, 1.03), d: tau * r.range(0.7, 1.2) / k, a: g * a }); const m = modal(n, sr, M, r); add(m, env(filt(white(n, r), 'bp', f * 1.7, 0.8, sr), sr, 0.0003, 0.0035), 0, a * 1.1); return m; }
// el chasquido en sí: onda en N de un par de décimas de milisegundo, con todo el espectro, y el aire rasgado detrás
function snap(sr, r, K) {
  const n = (0.06 * sr) | 0, a = nwave(n, sr, 0.34, 1, 0.0002); filt(a, 'hp', K.f * 0.32, 0.6, sr); add(a, env(filt(filt(white(n, r), 'hp', K.f, 0.6, sr), 'lp', 10500, 0.6, sr), sr, 0.00012, 0.0026), 0, 0.85);
  add(a, env(filt(white(n, r), 'bp', K.f * 1.6, 0.7, sr), sr, 0.0003, 0.0085), 0, 0.75); add(a, env(filt(pink(n, r), 'bp', K.f * 0.55, 0.8, sr), sr, 0.0006, 0.011), 0, 0.7); return a;
}
function shot(sr, r, K) {
  const n = (K.len * sr) | 0, core = f32(n), at = (0.0008 * sr) | 0, m = (0.3 * sr) | 0;
  // golpe del gas en el bote: con cuerpo, pero redondo y muy corto
  add(core, filt(nwave(m, sr, 2.4, 1), 'lp', 1100, 0.7, sr), at, 0.55 * K.pop); add(core, sweep(m, sr, K.th * 2.2, K.th * 0.85, K.body, 0.8), at, K.pop); add(core, env(filt(filt(pink(m, r), 'lp', 850, 0.8, sr), 'hp', 95, 0.7, sr), sr, 0.0005, K.body), at, 1.5 * K.pop);
  // chasquido
  const c = snap(sr, r, K); add(core, c, at + 0.0011 * sr, 1.35 * K.sup);
  // soplido, coloreado por el bote
  { const g = white(m, r); filt(g, 'hp', 700, 0.6, sr); filt(g, 'lp', 8200, 0.6, sr); filt(g, 'peak', K.ring * r.range(0.94, 1.06), 2, sr, 7); env(g, sr, 0.0014, K.gas); add(core, g, at + 0.0015 * sr, K.gasV); }
  // el arma por dentro: se oye, pero por debajo del disparo
  add(core, metal(sr, r, K.m * 0.82, K.mech * 0.9, 0.012), ((K.back + r.range(-0.001, 0.001)) * sr) | 0); add(core, metal(sr, r, K.m, K.mech * 1.35, 0.015), ((K.bolt + r.range(-0.002, 0.002)) * sr) | 0);
  sat(core, 1.15); const L = Float32Array.from(core), R = Float32Array.from(core);
  // la bala se aleja: rebotes de su onda, cada vez más tarde, más apagados y de otro lado; juntos hacen el latigazo
  let t = 0.0055, g = 0.5 * K.sup; const N = K.sup > 0.6 ? 15 : 7; for (let k = 0; k < N; k++) { const e = snap(sr, r, K); filt(e, 'lp', 7200 / (1 + k * 0.42), 0.6, sr); if (k > 2) filt(e, 'lp', 5200 / (1 + k * 0.3), 0.6, sr); const s = r.next(); add(L, e, t * sr, g * (0.35 + 0.65 * s)); add(R, e, (t + r.range(0, 0.003)) * sr, g * (1 - 0.65 * s)); t += r.range(0.006, 0.013) * (1 + k * 0.42); g *= 0.85; }
  for (const ch of [L, R]) { // y la cola difusa, que se va oscureciendo
    const q = pink(n, r), z = white(n, r); filt(q, 'bp', K.f * 0.75, 0.45, sr); filt(q, 'hp', 170, 0.6, sr); env(q, sr, 0.014, K.tail); am(q, sr, 11, 0.4, r, 0.5); filt(z, 'bp', K.f * 1.8, 0.6, sr); env(z, sr, 0.006, K.tail * 0.32); add(ch, q, 0.004 * sr, K.tailV * 4.2); add(ch, z, 0.004 * sr, K.tailV * 0.9); filt(ch, 'hp', 48, 0.7, sr); }
  normPair(L, R, 1); sat(L, 1.9); sat(R, 1.9); normPair(L, R, 0.96); fade(L, sr, 0, 0.16); fade(R, sr, 0, 0.16); return [L, R];
}
// lo que llega de lejos: el chasquido y su latigazo, con menos agudos; del arma, nada
function afar(p, sr) { const o = p.map((a) => { const b = Float32Array.from(a); filt(b, 'lp', 3400, 0.6, sr); filt(b, 'hp', 190, 0.6, sr); return sat(b, 1.7); }); normPair(o[0], o[1], 0.92); return o; }
export function quietBank(sr) { const B = new Map(); for (const k in CANS) { const r = new RNG(5150 + k.charCodeAt(0) * 31 + k.length), L = Array.from({ length: 5 }, () => shot(sr, r, CANS[k])); B.set('guns_' + k, L); B.set('gunsf_' + k, L.slice(0, 3).map((a) => afar(a, sr))); } return B; }
