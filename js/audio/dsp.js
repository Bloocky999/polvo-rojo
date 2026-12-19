// Herramientas DSP en JS para sintetizar el banco de sonido fuera de línea.
export class Biquad {
  constructor(type, f, q, sr, gdb = 0) { this.z1 = this.z2 = this.x1 = this.x2 = 0; this.set(type, f, q, sr, gdb); }
  set(type, f, q, sr, gdb = 0) {
    f = Math.min(Math.max(f, 10), sr * 0.49); const w = 2 * Math.PI * f / sr, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * q), A = Math.pow(10, gdb / 40);
    let b0, b1, b2, a0, a1, a2;
    switch (type) {
      case 'lp': b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
      case 'hp': b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
      case 'bp': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; break;
      case 'peak': b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; break;
      case 'ls': { const s = 2 * Math.sqrt(A) * al; b0 = A * ((A + 1) - (A - 1) * cs + s); b1 = 2 * A * ((A - 1) - (A + 1) * cs); b2 = A * ((A + 1) - (A - 1) * cs - s); a0 = (A + 1) + (A - 1) * cs + s; a1 = -2 * ((A - 1) + (A + 1) * cs); a2 = (A + 1) + (A - 1) * cs - s; break; }
      default: { const s = 2 * Math.sqrt(A) * al; b0 = A * ((A + 1) + (A - 1) * cs + s); b1 = -2 * A * ((A - 1) + (A + 1) * cs); b2 = A * ((A + 1) + (A - 1) * cs - s); a0 = (A + 1) - (A - 1) * cs + s; a1 = 2 * ((A - 1) - (A + 1) * cs); a2 = (A + 1) - (A - 1) * cs - s; }
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
  }
  p(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.z1 - this.a2 * this.z2; this.x2 = this.x1; this.x1 = x; this.z2 = this.z1; this.z1 = y; return y; }
  run(a, s = 0, e = a.length) { for (let i = s; i < e; i++) a[i] = this.p(a[i]); return a; }
}
export const filt = (a, type, f, q, sr, g) => new Biquad(type, f, q, sr, g).run(a);
export const f32 = (n) => new Float32Array(Math.max(1, n | 0));
export function white(n, r) { const a = f32(n); for (let i = 0; i < n; i++) a[i] = r.next() * 2 - 1; return a; }
export function pink(n, r) { const a = f32(n); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; for (let i = 0; i < n; i++) { const w = r.next() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; a[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; } return a; }
export function brown(n, r) { const a = f32(n); let l = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (r.next() * 2 - 1)) / 1.02; a[i] = l * 3.5; } return a; }
// envolvente: ataque lineal + caída exponencial
export function env(a, sr, att, tau, start = 0, hold = 0) { const s = (start * sr) | 0, at = Math.max(1, att * sr), h = hold * sr; for (let i = 0; i < a.length; i++) { const k = i - s; let e = 0; if (k >= 0) e = k < at ? k / at : k < at + h ? 1 : Math.exp(-(k - at - h) / (tau * sr)); a[i] *= e; } return a; }
export function sat(a, drive) { const n = Math.tanh(drive); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * drive) / n; return a; }
export function add(dst, src, off = 0, g = 1) { const o = off | 0; for (let i = 0; i < src.length; i++) { const j = i + o; if (j >= 0 && j < dst.length) dst[j] += src[i] * g; } return dst; }
export function gain(a, g) { for (let i = 0; i < a.length; i++) a[i] *= g; return a; }
export function norm(a, pk = 0.95) { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); if (m > 0) gain(a, pk / m); return a; }
export function normPair(L, R, pk = 0.95) { let m = 0; for (let i = 0; i < L.length; i++) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); if (m > 0) { gain(L, pk / m); gain(R, pk / m); } }
export function fade(a, sr, inS = 0.001, outS = 0.01) { const fi = inS * sr, fo = outS * sr, n = a.length; for (let i = 0; i < fi && i < n; i++) a[i] *= i / fi; for (let i = 0; i < fo && i < n; i++) a[n - 1 - i] *= i / fo; return a; }
// síntesis modal: suma de senos amortiguados (metal, madera, cristal, vainas)
export function modal(n, sr, modes, r, start = 0) { if (typeof n !== 'number') n = n.length;
  const a = f32(n), s = (start * sr) | 0;
  for (const m of modes) { const w = 2 * Math.PI * m.f / sr, d = Math.exp(-1 / (m.d * sr)); let amp = m.a, ph = r.next() * 6.28; for (let i = s; i < n; i++) { a[i] += Math.sin(ph) * amp; ph += w; amp *= d; if (amp < 1e-5) break; } }
  return a;
}
export const rndModes = (r, k, f0, f1, d0, d1, a0 = 0.3, a1 = 1) => Array.from({ length: k }, () => ({ f: r.range(f0, f1), d: r.range(d0, d1), a: r.range(a0, a1) / k }));
// granos (escombros, crujidos de arena, astillas)
export function grains(n, sr, r, count, t0, t1, shape, fn) { if (typeof n !== 'number') n = n.length;
  const a = f32(n);
  for (let k = 0; k < count; k++) {
    const u = r.next(), t = t0 + (t1 - t0) * (shape === 'exp' ? -Math.log(1 - u * 0.97) / 3.5 : u);
    const g = fn(k), s = (t * sr) | 0;
    for (let i = 0; i < g.length; i++) if (s + i < n) a[s + i] += g[i];
  }
  return a;
}
export function grain(sr, r, dur, f, q, amp) { const n = Math.max(8, (dur * sr) | 0), g = white(n, r); filt(g, 'bp', f, q, sr); for (let i = 0; i < n; i++) g[i] *= amp * Math.sin(Math.PI * i / n) ** 2; return g; }
// barrido senoidal con caída
export function sweep(n, sr, f0, f1, tau, amp, start = 0, shape = 'exp') { if (typeof n !== 'number') n = n.length; const a = f32(n), s = (start * sr) | 0; let ph = 0; for (let i = s; i < n; i++) { const t = (i - s) / sr, f = shape === 'exp' ? f1 + (f0 - f1) * Math.exp(-t / (tau * 0.6)) : f0 + (f1 - f0) * Math.min(1, t / tau); ph += 2 * Math.PI * f / sr; a[i] += Math.sin(ph) * amp * Math.exp(-t / tau); } return a; }
// N-onda (choque de presión del disparo / chasquido supersónico)
export function nwave(n, sr, durMs, amp, start = 0) { if (typeof n !== 'number') n = n.length; const a = f32(n), s = (start * sr) | 0, d = Math.max(2, (durMs / 1000) * sr); for (let i = 0; i < d + 6 && s + i < n; i++) { const k = i / d; a[s + i] += amp * (i < 2 ? i / 2 : k <= 1 ? 1 - 2 * k : -Math.exp(-(i - d) / 2)); } return a; }
// reverberación de Schroeder para colas horneadas
export function schroeder(a, sr, rt60, damp, mix, r) {
  const out = f32(a.length), combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => Math.round(d * sr / 44100 * (0.85 + r.next() * 0.3)));
  for (const d of combs) { const buf = f32(d); let i2 = 0, lp = 0; const fb = Math.pow(0.001, d / sr / rt60); for (let i = 0; i < a.length; i++) { const y = buf[i2]; lp = y * (1 - damp) + lp * damp; buf[i2] = a[i] + lp * fb; i2 = (i2 + 1) % d; out[i] += y / combs.length; } }
  for (const d of [225, 556, 441, 341].map((x) => Math.round(x * sr / 44100))) { const buf = f32(d); let i2 = 0; for (let i = 0; i < out.length; i++) { const bv = buf[i2], v = out[i] + bv * 0.5; buf[i2] = v; out[i] = bv - v * 0.5; i2 = (i2 + 1) % d; } }
  for (let i = 0; i < a.length; i++) a[i] = a[i] * (1 - mix) + out[i] * mix * 2.2;
  return a;
}
// retardo fraccional sencillo para desfasar canales
export function delayed(a, samples, g = 1) { const o = f32(a.length), d = samples | 0; for (let i = d; i < a.length; i++) o[i] = a[i - d] * g; return o; }
export function am(a, sr, f, depth, r, jitter = 0) { let ph = r.next() * 6.28; for (let i = 0; i < a.length; i++) { ph += 2 * Math.PI * f * (1 + jitter * Math.sin(i / sr * 1.7)) / sr; a[i] *= 1 - depth * (0.5 + 0.5 * Math.sin(ph)); } return a; }
