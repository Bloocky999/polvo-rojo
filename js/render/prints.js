// Pisadas en el suelo blando: la suela con su dibujo y su tacón, o la almohadilla y los cuatro dedos del perro, hundidas de verdad. Cada huella es un relieve
// pequeño (hueco dentro, un reborde de arena alrededor) iluminado con el sol que haya: el lado que le da la espalda queda en sombra y el otro brilla.
// Cuanto más pesa quien pisa, algo más se marca. No van al mapa de calcos: a 16-24 píxeles por metro no se verían. Se guardan las últimas MAX; se borran
// solas con el tiempo, antes si el viento arrastra arena. La de alguien a quien no se ve no aparece hasta que se ve ese trozo de suelo.
import { GM } from '../world/materials.js';
import { dustAt } from '../sim/storm.js';
import { clamp } from '../core/util.js';
const MAX = 2200, ROT = 24, CELL = 46, PPM = 116, LIFE = 560, H = Math.hypot, S = Math.sin, C = Math.cos, st = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SOFT = { [GM.SAND]: 1, [GM.DIRT]: 0.66, [GM.GRASS]: 0.3 };
// altura del suelo en (u, v), cm: u hacia delante, v a la derecha. side: qué pie
function boot(u, v, side) {
  v *= side; const mid = 0.9 * st(-6, 9, u) * (1 - st(9, 15, u)) - 0.35, w = u > 1 ? 4.9 - 0.045 * (u - 7) ** 2 * (u > 7 ? 1.25 : 0.6) : u > -6 ? 3.3 + (u + 6) * 0.17 : 3.9 - 0.12 * Math.max(0, -u - 9.4) ** 2, d = Math.min(w - Math.abs(v - mid), u + 14.2, 15.2 - u); // d: hasta el borde, + dentro
  const in9 = st(-0.5, 0.9, d), arch = st(-6.6, -5, u) * (1 - st(-1.6, 0.2, u)), lug = 0.24 * st(0.6, 1.4, d) * (S(u * 2.05 + Math.abs(v - mid) * 0.75) > 0.1 ? 1 : 0); return -in9 * (1 - 0.72 * arch) + lug * (1 - arch) * in9 + 0.42 * Math.exp(-((d + 1.35) ** 2) / 1.5);
}
const TOE = [[3.1, -3.3, 1.15, -0.35], [5, -1.25, 1.25, -0.1], [5, 1.25, 1.25, 0.1], [3.1, 3.3, 1.15, 0.35]];
function paw(u, v) {
  let h = 0, rim = 0; const add = (d) => { h = Math.max(h, st(-0.45, 0.5, d)); rim = Math.max(rim, Math.exp(-((d + 0.95) ** 2) / 0.8)); }; add(2.35 - H((u + 1) * 1.15, v * 0.82) - 0.35 * st(0.3, 1.6, -u - 1) * (Math.abs(v) < 0.7 ? 1 : 0));
  for (const [x, y, r, a] of TOE) { const c = C(a), s = S(a), p = (u - x) * c + (v - y) * s, q = -(u - x) * s + (v - y) * c; add(r - H(p * 0.72, q)); add(0.42 - H((p - 2.5) * 0.6, q)); } return -h + 0.38 * rim * (1 - h);
}
export class Prints {
  constructor(fx, R) {
    const PX = window.PIXI; this.g = fx.g; this.cv = document.createElement('canvas'); this.cv.width = CELL * ROT; this.cv.height = CELL * 3; this.base = new PX.BaseTexture(this.cv, { mipmap: PX.MIPMAP_MODES.ON, scaleMode: PX.SCALE_MODES.LINEAR }); this.T = [0, 1, 2].map((r) => Array.from({ length: ROT }, (_, k) => new PX.Texture(this.base, new PX.Rectangle(k * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2))));
    this.F = [(u, v) => boot(u, v, -1), (u, v) => boot(u, v, 1), paw];
    this.box = new PX.ParticleContainer(MAX, { position: true, rotation: true, uvs: true, tint: true, vertices: true }, MAX, false); R.low.addChildAt(this.box, 0); this.list = []; this.i = 0; this.k = 0; this.sun = null; this.hid = [];
  }
  // las tres huellas en cada giro, con la luz de ahora. n: cuántas casillas de una vez (todas al empezar; luego, unas pocas por fotograma)
  bake(n) {
    const J = this.job, l = H(J.sx, J.sy) || 1, lx = -J.sx / l, ly = -J.sy / l, x = this.cv.getContext('2d'), q = 100 / PPM, I = this.I || (this.I = x.createImageData(CELL, CELL));
    for (; n-- > 0 && J.i < ROT * 3; J.i++) { const k = J.i % ROT, r = (J.i / ROT) | 0, f = this.F[r], a = k / ROT * 6.28319, c = C(a), s = S(a), at = (X, Y) => f(X * c + Y * s, -X * s + Y * c); I.data.fill(0); for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) {
      const X = (i + 0.5 - CELL / 2) * q, Y = (j + 0.5 - CELL / 2) * q; if (X * X + Y * Y > 330 || (r === 2 && X * X + Y * Y > 90)) continue; const h = at(X, Y), e = 0.6, gx = (at(X + e, Y) - at(X - e, Y)) / (2 * e), gy = (at(X, Y + e) - at(X, Y - e)) / (2 * e), m = -(gx * lx + gy * ly), o = (j * CELL + i) * 4; // m > 0: mira al sol
      const dk = clamp(-m * 1.25 + Math.max(0, -h) * 0.36, 0, 0.94), li = clamp(m * 0.85, 0, 0.72), al = Math.max(dk, li), w = li / (dk + li + 1e-4); I.data[o] = 44 + 211 * w; I.data[o + 1] = 30 + 208 * w; I.data[o + 2] = 14 + 184 * w; I.data[o + 3] = al * 255; } x.putImageData(I, k * CELL, r * CELL); }
    if (J.i >= ROT * 3) { this.base.update(); this.job = null; }
  }
  // kg: lo que pisa · paw: huella de perro, en m de ancho · hid: quien pisa no está a la vista
  add(x, y, ang, side, kg, gm, paw, run, hid) {
    const soft = SOFT[gm]; if (!soft) return; const g = this.g, sd = g.sunShadow || [0.5, -0.2]; if (!this.sun || Math.abs(this.sun[0] - sd[0]) + Math.abs(this.sun[1] - sd[1]) > 0.35) { const a = !this.sun; this.sun = [sd[0], sd[1]]; this.job = { i: 0, sx: sd[0], sy: sd[1] }; if (a) this.bake(99); }
    const PX = window.PIXI, u = ang / 6.28319 * ROT, k = ((Math.round(u) % ROT) + ROT) % ROT, r = paw ? 2 : side < 0 ? 0 : 1; let s = this.list[this.i]; if (!s) { s = this.list[this.i] = new PX.Sprite(this.T[0][0]); s.anchor.set(0.5); this.box.addChild(s); } this.i = (this.i + 1) % MAX;
    // de 85 a 125 kg va una persona; un perro pisa con menos, y se nota menos
    const w = paw ? 0.72 + 0.24 * clamp(kg / 50, 0, 1) : 0.78 + 0.36 * clamp((kg - 85) / 40, 0, 1); s.texture = this.T[r][k]; s.rotation = ang - Math.round(u) / ROT * 6.28319; s.position.set(x, y); s.scale.set((paw ? paw / 0.085 : 1.14 + 0.06 * (w - 1)) * (0.97 + Math.random() * 0.06) / PPM); s.a0 = clamp(soft * w * (run ? 1.08 : 0.96) * (0.92 + Math.random() * 0.16), 0, 1); s.t0 = g.time; s.hid = hid ? 1 : 0; s.alpha = hid ? 0 : s.a0; if (hid) this.hid.push(s);
  }
  update(dt) {
    const g = this.g, L = this.list, V = g.viewer && !g.viewer.gone ? g.viewer : g.player && g.player.a, W = g.world; if (this.job) this.bake(4); if (!L.length) return;
    for (let i = 0; i < 40 && i < L.length; i++) { const s = L[(this.k = (this.k + 1) % L.length)]; const wind = V ? dustAt(g, s.position.x, s.position.y) : 0; if (wind > 0.2) s.t0 -= wind * dt * L.length / 40 * 9; const q = (g.time - s.t0) / LIFE; s.alpha = s.hid ? 0 : s.a0 * (1 - st(0.45, 1, q)); }
    for (let i = 0; i < 5 && this.hid.length && V; i++) { const s = this.hid.shift(); if (!s.hid) continue; if (H(s.position.x - V.x, s.position.y - V.y) < 60 && W.losHard(V.lx ?? V.x, V.ly ?? V.y, V.eyeZ, s.position.x, s.position.y, 0.05)) { s.hid = 0; s.alpha = s.a0; } else if (g.time - s.t0 < LIFE) this.hid.push(s); }
  }
}
