// Utilidades matemáticas, RNG determinista y ruido CPU compartidos por todos los sistemas.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const sstep = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
export const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const angLerp = (a, b, t) => a + angDiff(b, a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const dist2 = (ax, ay, bx, by) => (bx - ax) ** 2 + (by - ay) ** 2;

export class RNG {
  constructor(seed = 1) { this.s = (seed >>> 0) || 1; }
  next() { let t = (this.s += 0x6d2b79f5) | 0; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length) % arr.length]; }
  chance(p) { return this.next() < p; }
  gauss() { return (this.next() + this.next() + this.next() + this.next() - 2) / 1.15; }
  sign() { return this.next() < 0.5 ? -1 : 1; }
}
// Dos fuentes de azar separadas. R es la cosmética (partículas, sonido, dibujo): distinta en cada partida y sin efecto
// en el juego. S es la de la SIMULACIÓN: con la misma semilla y las mismas órdenes, la partida sale igual paso a paso.
// Nada de lo que solo se ve o se oye puede tirar de S, o cambiaría el resultado según la máquina.
export const R = new RNG(Date.now() & 0xffffff);
export const rnd = (a = 1, b) => (b === undefined ? R.next() * a : R.range(a, b));
export const S = new RNG(1);
export const srnd = (a = 1, b) => (b === undefined ? S.next() * a : S.range(a, b));
export const seedSim = (seed) => { S.s = (seed >>> 0) || 1; };

export function hash2(x, y, s = 0) {
  let h = Math.imul((x | 0) * 374761393 + (y | 0) * 668265263 + s * 2147483647, 1274126177);
  h ^= h >>> 13; h = Math.imul(h, 1103515245); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4, s = 0) {
  let sum = 0, amp = 0.5, tot = 0;
  for (let i = 0; i < oct; i++) { sum += amp * vnoise(x, y, s + i * 13); tot += amp; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; amp *= 0.5; }
  return sum / tot;
}
// Ruido 1D suave para balanceo del arma y temblores
export function noise1(t, s = 0) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash2(i, s), hash2(i + 1, s), u) * 2 - 1; }

export class Emitter {
  constructor() { this.h = {}; }
  on(ev, fn) { (this.h[ev] || (this.h[ev] = [])).push(fn); return () => this.off(ev, fn); }
  off(ev, fn) { const a = this.h[ev]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } }
  emit(ev, ...args) { const l = this.h[ev]; if (l) for (let i = 0; i < l.length; i++) l[i](...args); }
}
export const store = {
  get(k, d) { try { const v = localStorage.getItem('uc2.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('uc2.' + k, JSON.stringify(v)); } catch {} },
};
