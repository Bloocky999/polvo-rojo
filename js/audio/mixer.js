// Lo que evita que el sonido se rompa cuando todo suena a la vez. Lo gordo eran las voces:
//   · Demasiadas a la vez: cada bala dejaba sonando su cola entera y en un tiroteo se juntaban casi 400; el hilo de audio no llegaba a tiempo y crujía.
//     Ahora hay un número fijo de voces. Cuando no caben, se apaga la que menos se oye: una cola vieja tapada por los tiros nuevos.
//   · El limitador del navegador llegaba justo al máximo y deformaba un poco los graves (1 %). El de aquí ve venir el golpe unos milisegundos antes y baja con suavidad.
export const MAX = 48, SAME = 4;
export class Voices {
  constructor(C) { this.C = C; this.L = new Set(); this.cut = 0; this.lost = 0; this.max = MAX; }
  get n() { return this.L.size; }
  // cuánto se oye ahora mismo una voz: las colas se van apagando; lo que se dice con palabras no
  static now(v, t) { const a = t - v.t; return v.say ? v.lvl * 3 : a <= 0 ? v.lvl : v.lvl * Math.exp(-4.5 * a / v.dur); }
  // ¿cabe otra de este nivel? Si hace falta, quita la que menos se oye
  room(lvl, id, say) {
    const t = this.C.currentTime; if (id) { let n = 0, old = null; for (const v of this.L) if (v.id === id) { n++; if (!old || v.t < old.t) old = v; } if (n >= SAME) this.drop(old, 0.09); }
    if (this.L.size < this.max) return true; let w = null, q = 1e9; for (const v of this.L) { const k = Voices.now(v, t); if (k < q) { q = k; w = v; } } if (q >= (say ? lvl * 3 : lvl)) { this.lost++; return false; } this.drop(w, 0.03); return true;
  }
  add(v) { this.L.add(v); return v; }
  end(v) { this.L.delete(v); }
  drop(v, d) { const t = this.C.currentTime; this.L.delete(v); this.cut++; try { if (v.t > t) v.s.stop(t); else { v.g.gain.setTargetAtTime(0, t, d / 4); v.s.stop(t + d * 1.5); } } catch (e) { /* ya había terminado */ } }
}
// limitador: guarda 5 ms de sonido, mira el pico más alto que viene y lleva el volumen hasta ahí en línea recta; luego lo suelta despacio
export function limiter(sr, top) {
  const N = Math.round(sr * 0.005), W = N + Math.round(sr * 0.012), D = [new Float32Array(N), new Float32Array(N)], box = new Float32Array(N).fill(1), q = new Float32Array(W + 1), qi = new Float64Array(W + 1), k = 1 - Math.exp(-1 / (sr * 0.24)); let sum = N, r = 1, i = 0, h = 0, e = 0, low = 1;
  return { get low() { const v = low; low = 1; return v; }, run(I, O) {
    const n = O[0].length, L = I[0], R = I[1] || I[0]; for (let s = 0; s < n; s++, i++) {
      const l = L ? L[s] : 0, d = R ? R[s] : 0, p = Math.max(Math.abs(l), Math.abs(d)), g = p > top ? top / p : 1; while (e !== h && q[(e + W) % (W + 1)] >= g) e = (e + W) % (W + 1); q[e] = g; qi[e] = i; e = (e + 1) % (W + 1); if (qi[h] <= i - W) h = (h + 1) % (W + 1);
      const m = q[h]; r = m < r ? m : r + (m - r) * k; const j = i % N; sum += r - box[j]; box[j] = r; const G = Math.min(1, sum / N); if (G < low) low = G; const a = D[0][j] * G, b = D[1][j] * G; D[0][j] = l; D[1][j] = d; O[0][s] = a > 1 ? 1 : a < -1 ? -1 : a; if (O[1]) O[1][s] = b > 1 ? 1 : b < -1 ? -1 : b;
    }
  } };
}
const SRC = `${limiter.toString()}
class L extends AudioWorkletProcessor{constructor(){super();this.l=limiter(sampleRate,0.93)}process(i,o){this.l.run(i[0],o[0]);return true}}registerProcessor('uc-lim',L);`;
// la salida. Sin AudioWorklet (páginas sin https) queda el compresor del navegador, con tiempos lentos para que no deforme
export async function output(C) {
  const pre = C.createGain(); let lim; pre.gain.value = 1.22;
  try { const u = URL.createObjectURL(new Blob([SRC], { type: 'application/javascript' })); await C.audioWorklet.addModule(u); URL.revokeObjectURL(u); lim = new AudioWorkletNode(C, 'uc-lim', { outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit' }); }
  catch (e) { lim = C.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.25; pre.gain.value = 0.6; }
  pre.connect(lim); lim.connect(C.destination); return pre;
}
