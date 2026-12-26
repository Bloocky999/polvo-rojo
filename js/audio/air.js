// Lo que suena de camino: el rotor y la turbina del Black Hawk, los cuatro turbohélices del transporte y el viento en la campana del paracaídas.
// Todo sintetizado (nada de grabaciones) en bucles que cierran sobre un número entero de vueltas. Quien los usa dice en cada fotograma cuánto
// suenan y a través de qué; si deja de decirlo, se apagan solos.
import { white, pink, brown, filt, add, gain, norm, f32, sat } from './dsp.js';
import { RNG, clamp } from '../core/util.js';
const TAU = 6.2831853;
// ruido que empalma consigo mismo: la cola se funde con el principio
const loop = (a, n) => { const x = a.length - n, o = a.slice(0, n); for (let i = 0; i < x; i++) { const k = i / x; o[i] = a[i] * Math.sqrt(k) + a[n + i] * Math.sqrt(1 - k); } return o; };
const MAKE = {
  // 4,25 vueltas por segundo y cuatro palas: diecisiete golpes, uno de ellos algo distinto en cada vuelta
  rotor(sr, r) {
    const T = 4, n = T * sr, x = sr * 0.5 | 0, chop = loop(filt(filt(white(n + x, r), 'bp', 420, 0.5, sr), 'lp', 1500, 0.7, sr), n), air = loop(filt(pink(n + x, r), 'lp', 2600, 0.6, sr), n), low = loop(filt(brown(n + x, r), 'lp', 120, 0.8, sr), n), o = f32(n);
    for (let i = 0; i < n; i++) { const t = i / sr, ph = (t * 17) % 1, turn = Math.floor(t * 17) % 4, e = Math.exp(-ph * 7) * (1 - Math.exp(-ph * 90)), k = turn === 0 ? 1.15 : turn === 2 ? 0.92 : 1; o[i] = Math.sin(TAU * (62 * ph / 17 + 0.55 * Math.exp(-ph * 16))) * e * 1.05 * k + chop[i] * (0.18 + e * 2.6 * k) * 1.3 + air[i] * (0.1 + 0.16 * e) + low[i] * 0.7 + 0.022 * Math.sin(TAU * 812 * t) + 0.016 * Math.sin(TAU * 1218 * t + 0.4 * Math.sin(TAU * 4.25 * t)) + 0.01 * Math.sin(TAU * 2436 * t); }
    return norm(sat(o, 1.3), 0.9);
  },
  // cuatro motores casi a las mismas vueltas: el batido lento entre ellos es lo que se reconoce
  prop(sr, r) {
    const T = 4, n = T * sr, x = sr * 0.5 | 0, air = loop(filt(pink(n + x, r), 'lp', 1700, 0.6, sr), n), low = loop(filt(brown(n + x, r), 'lp', 240, 0.8, sr), n), o = f32(n);
    for (const f of [67.75, 68, 68.5, 69]) { const p = r.next() * TAU; for (let i = 0; i < n; i++) { const w = TAU * f * i / sr + p; o[i] += 0.3 * Math.sin(w) + 0.2 * Math.sin(2 * w + 0.6) + 0.11 * Math.sin(3 * w + 1.9) + 0.05 * Math.sin(5 * w); } }
    for (let i = 0; i < n; i++) o[i] = o[i] * 0.42 + air[i] * 0.4 + low[i] * 0.8 + 0.012 * Math.sin(TAU * 1180 * i / sr); return norm(sat(o, 1.2), 0.85);
  },
  wind(sr, r) { const T = 6, n = T * sr, x = sr | 0, a = loop(filt(filt(pink(n + x, r), 'hp', 180, 0.6, sr), 'lp', 1900, 0.6, sr), n), b = loop(filt(white(n + x, r), 'bp', 2600, 1.2, sr), n); for (let i = 0; i < n; i++) { const t = i / sr, k = 0.7 + 0.2 * Math.sin(TAU * t / 3) + 0.1 * Math.sin(TAU * t); a[i] = a[i] * k + b[i] * 0.05 * k * k * (0.6 + 0.4 * Math.sin(TAU * 9 * t)); } return norm(a, 0.8); },
};
export class AirSound {
  constructor(eng) { this.e = eng; this.L = new Map(); }
  get(k) {
    let q = this.L.get(k); if (q) return q; const C = this.e.ctx, d = MAKE[k](C.sampleRate, new RNG(977 + k.length * 31)), b = C.createBuffer(1, d.length, C.sampleRate); b.copyToChannel(d, 0); const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(), p = this.e.space.spot(this.e.sfx); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.Q.value = 0.3; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(p.in); s.start(); q = { s, f, g, p, t: 0 }; this.L.set(k, q); return q;
  }
  // g: volumen · lp: hasta qué frecuencia llega · pan · rate: revoluciones · D: hacia dónde está, en metros (x, y, altura); sin él, encima de uno
  set(k, g, lp = 18000, pan = 0, rate = 1, D = null) { if (!this.e.ready) return; const q = this.get(k), t = this.e.ctx.currentTime; q.t = t; q.g.gain.setTargetAtTime(g, t, 0.07); q.f.frequency.setTargetAtTime(clamp(lp, 80, 20000), t, 0.07); q.p.set({ pan, dx: D ? D[0] : 0, dy: D ? D[1] : 0, up: D ? D[2] : 0 }, t, 0.07); q.s.playbackRate.setTargetAtTime(rate, t, 0.1); }
  update() { if (!this.L.size) return; const t = this.e.ctx.currentTime; for (const [k, q] of this.L) { if (t - q.t > 0.3) q.g.gain.setTargetAtTime(0, t, 0.25); if (t - q.t > 4) { try { q.s.stop(); } catch (e) { /* ya parado */ } q.p.disconnect(); this.L.delete(k); } } }
  // un helicóptero en el mapa, desde donde está quien escucha
  heli(H, L, inside) { const d = Math.hypot(H.x - L.x, H.y - L.y, H.z * 1.2); if (inside) this.set('rotor', 0.62, 3200, 0, 1); else this.set('rotor', 1.15 / (1 + Math.pow(d / 26, 1.35)), 15000 / (1 + d / 55), clamp((H.x - L.x) / Math.max(12, d), -1, 1) * 0.8, 1 + clamp((H.v || 0) * 0.0012, 0, 0.05), [H.x - L.x, H.y - L.y, H.z]); }
}
