// Muchos sonidos fuertes a la vez: ni se pasa del máximo, ni se deforman los graves, ni se juntan más voces de las que caben.
import { informe } from './comprobar.mjs';
import { limiter, Voices, MAX, SAME } from '../js/audio/mixer.js';
export default function () {
  const R = informe('Mezcla'), sr = 44100, pasa = (f) => { const l = limiter(sr, 0.93), n = 128 * Math.ceil(sr * 1.5 / 128), x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = f(i / sr); for (let i = 0; i < n; i += 128) l.run([x.subarray(i, i + 128)], [y.subarray(i, i + 128), z.subarray(i, i + 128)]); return [x, y]; }, pico = (a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const thd = (y, f0) => { const a = sr * 0.5 | 0, n = sr * 0.8 | 0, amp = (f) => { let c = 0, s = 0; for (let i = 0; i < n; i++) { const w = 6.2831853 * f * i / sr; c += y[a + i] * Math.cos(w); s += y[a + i] * Math.sin(w); } return Math.hypot(c, s); }; let h = 0; for (let k = 2; k < 9; k++) h += amp(f0 * k) ** 2; return Math.sqrt(h) / amp(f0); };
  const [, g] = pasa((t) => 2.4 * Math.sin(6.2831853 * 50 * t)), d = thd(g, 50); R.si(pico(g) < 0.935, 'un grave ocho decibelios por encima no pasa del techo', pico(g).toFixed(3)); R.si(d < 0.02, 'y no se deforma', (d * 100).toFixed(2) + ' %');
  const [, k] = pasa((t) => (t > 0.3 && t < 0.301 ? 5 : 0.2 * Math.sin(2000 * t))); R.si(pico(k) < 0.935, 'un golpe seco de golpe, tampoco', pico(k).toFixed(3));
  const [x, s] = pasa((t) => 0.6 * Math.sin(900 * t)), N = Math.round(sr * 0.005); let e = 0; for (let i = N; i < x.length; i++) e = Math.max(e, Math.abs(s[i] - x[i - N])); R.si(e < 1e-4, 'lo que cabe pasa intacto', e.toExponential(1));
  const C = { currentTime: 0 }, V = new Voices(C), nodo = () => ({ gain: { setTargetAtTime() {} } }), mete = (lvl, id, say, dur = 1.5) => V.room(lvl, id, say) && V.add({ s: { stop() {} }, g: nodo(), t: C.currentTime, id, lvl, say, dur });
  for (let i = 0; i < 20; i++) { C.currentTime += 0.08; mete(0.5, 'gun_m4', false); } R.si(V.n === SAME, 'una ráfaga no acumula colas', V.n + ' de 20'); const voz = mete(0.3, null, true, 3); let mx = 0; for (let i = 0; i < 400; i++) { C.currentTime += 0.004; mete(0.2 + (i % 7) * 0.1, 'g' + i, false); mx = Math.max(mx, V.n); }
  R.si(mx === MAX, 'nunca hay más voces de la cuenta', mx); R.si(V.L.has(voz), 'una frase no se corta por los tiros'); const boom = mete(1.4, null, false, 4.4); for (let i = 0; i < 60; i++) { C.currentTime += 0.01; mete(0.4, 'h' + i, false); } R.si(V.L.has(boom), 'una explosión se queda y ceden las colas flojas'); R.si(!mete(0.0001, null, false), 'lo que no se oiría no entra');
  return R.fin();
}
