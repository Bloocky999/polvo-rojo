// Escaleras de las operaciones con profundidad. El mundo es plano, así que la altura se cuenta con lo que el ojo usa de verdad mirando desde arriba:
//   · perspectiva: lo que queda por debajo de quien mira se encoge hacia él y lo que queda por encima se abre, y cambia al andar
//   · luz: cada peldaño es más oscuro cuanto más abajo está y más claro cuanto más arriba
//   · sombra: la da siempre el peldaño de arriba sobre el de abajo, con el canto iluminado del lado que baja; el tramo que baja, además, enseña las paredes del hueco
//   · la barandilla, un metro por encima de los peldaños, que se separa de ellos al moverse
// Todo sale de la altura de quien mira (floors.high): al subir, los peldaños que deja atrás se hunden y los de delante bajan hasta él. Por eso no se nota el cambio de
// copia a mitad del descansillo: allí las dos enseñan los mismos tramos. De una planta a otra hay 1; un tramo sube 0,5.
import { wellUV, wellXY } from '../world/interior.js';
import { clamp } from '../core/util.js';
const PX = window.PIXI, LAND = 1.5, FAR = 17, K = 0.3, RAIL = 0.3, STEP = 0.29;
const ss = (a, b, t) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
// tono de algo que está r plantas por encima (o por debajo) de quien mira: abajo se apaga y se enfría; arriba se aclara
export const toneOf = (r) => (r < 0 ? 0.24 + 0.42 * Math.exp(r * 3.1) : 0.66 + 0.42 * Math.min(1, r * 1.5));
const rgb = (l, r, c) => { const cold = clamp(-r * 0.9, 0, 0.5), v = (q, k) => clamp(Math.round(q * l * k), 0, 255); return (v(c[0], 1 - cold * 0.35) << 16) | (v(c[1], 1 - cold * 0.16) << 8) | v(c[2], 1 + cold * 0.12); };
const TREAD = [168, 167, 161], WALL = [104, 106, 108], NOSE = [206, 160, 62], STEEL = [150, 156, 160];
export class StairsView {
  constructor(g) { this.g = g; this.q = new PX.Graphics(); this.t = new PX.Graphics(); this.t.blendMode = PX.BLEND_MODES.SRC_ATOP; g.renderer.lowProps.addChild(this.q); g.renderer.lowTop.addChild(this.t); this.on = 0; }
  render(V) {
    const F = this.g.floors, q = this.q, t = this.t; if (this.on) { q.clear(); t.clear(); this.on = 0; } if (q.parent && q.parent.children[q.parent.children.length - 1] !== q) q.parent.addChild(q);
    const at = F.at(V.x, V.y), h = F.high(V); for (const s of F.S) { if (s.lv !== at.lv) continue; const r = s.r; if (V.x < r[0] - FAR || V.x > r[2] + FAR || V.y < r[1] - FAR || V.y > r[3] + FAR) continue; this.on = 1; this.well(s, V, h); }
  }
  // qué tramos enseña cada lado: el que queda más cerca de la altura de quien mira. A mitad de un tramo, el otro lado funde del que dejas al que viene
  well(s, V, h) {
    const e = ss(0.17, 0.33, h), b = ss(0.17, 0.33, -h), R = s.up ? [[0, 1 - b], [-1, s.dn ? b : 0]] : [[-1, 1]], L = s.dn ? [[0, 1 - e], [1, s.up ? e : 0]] : [[1, 1]], [pu, pv] = wellUV(s, V.x, V.y); this.s = s; this.cu = clamp(pu, -1.6, s.U); this.cv = clamp(pv, -1.5, 1.5);
    // primero lo más bajo: lo de arriba lo tapa
    const A = [...R.map(([m, a]) => ({ e: 1, m, a })), ...L.map(([m, a]) => ({ e: -1, m, a }))].filter((z) => z.a > 0.01).map((z) => Object.assign(z, { r: z.m + z.e * 0.5 - h })).sort((p, q) => p.r - q.r); for (const z of A) this.flight(z.e, z.m - h, z.a, A);
  }
  // de (u, v, altura) al plano, visto desde quien mira
  P(u, v, r) { const k = 1 / (1 - K * clamp(r, -1.2, 1)); return [this.cu + (u - this.cu) * k, this.cv + (v - this.cv) * k]; }
  poly(g, L, c, a) { const o = []; for (const [u, v] of L) { const p = wellXY(this.s, clamp(u, LAND - 0.01, this.s.U), clamp(v, this.v0, this.v1)); o.push(p[0], p[1]); } g.beginFill(c, a).drawPolygon(o).endFill(); }
  flight(e, base, al, all) {
    const s = this.s, q = this.q, U = s.U, n = Math.max(5, Math.round((U - LAND * 2) / STEP)), w = (U - LAND * 2) / n, in0 = e * 0.125, out = e * 1.5; this.v0 = Math.min(in0, out); this.v1 = Math.max(in0, out);
    const rOf = (i) => base + e * 0.5 * (i + 1) / (n + 1), land = base + e * 0.5, I = [...Array(n).keys()]; if (e < 0) I.reverse();
    const cell = (u0, u1, v0, v1, r, hi, lo) => { // hi: de qué lado (en u) está el peldaño de arriba; lo: diferencia con él
      const l = toneOf(r), a0 = this.P(u0, v0, r), a1 = this.P(u1, v1, r), x0 = a0[0], x1 = a1[0], y0 = a0[1], y1 = a1[1]; this.poly(q, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], rgb(l, r, TREAD), al);
      if (!hi) return; const d = Math.sign(x1 - x0) || 1, sh = (k, a) => { const u = hi < 0 ? [x0, x0 + d * k] : [x1 - d * k, x1]; this.poly(q, [[u[0], y0], [u[1], y0], [u[1], y1], [u[0], y1]], 0x05070a, a * al); }; void lo;
      sh(w * 0.62, 0.13); sh(w * 0.4, 0.17); sh(w * 0.2, 0.26); // sombra del de arriba
      const nz = (k0, k1, c) => { const u = hi < 0 ? [x1 - d * k1, x1 - d * k0] : [x0 + d * k0, x0 + d * k1]; this.poly(q, [[u[0], y0], [u[1], y0], [u[1], y1], [u[0], y1]], c, al); }; nz(0, 0.03, rgb(Math.min(1.45, l * 1.42), r, TREAD)); nz(0.045, 0.072, rgb(l * 0.92, r, NOSE)); // canto iluminado y cinta
    };
    const wall = (u0, u1, r) => { if (r > -0.015) return; const l = toneOf(r) * 0.8, p0 = this.P(u0, in0, r), p1 = this.P(u1, out, r); void p0; void p1; this.poly(q, [[u0, in0], [u1, in0], [u1, out], [u0, out]], rgb(l, r, WALL), al); };
    const doLand = () => { // su mitad del descansillo, hasta el eje
      const r = land, v0 = this.v0, v1 = this.v1; if (e > 0) this.v0 = 0; else this.v1 = 0; if (r < 0) { const g0 = toneOf(r) * 0.8; this.poly(q, [[U - LAND, 0], [U, 0], [U, out], [U - LAND, out]], rgb(g0, r, WALL), al); } const a = this.P(U - LAND, 0, r), b = this.P(U, out, r), other = all.find((z) => z.e !== e && z.a > 0.5), d9 = other ? other.r - land : 0;
      const y0 = Math.abs(d9) < 0.02 ? 0 : a[1]; this.poly(q, [[a[0], y0], [b[0], y0], [b[0], b[1]], [a[0], b[1]]], rgb(toneOf(r), r, TREAD), al); const sh = e > 0 ? -1 : 1, band = (k, c, o) => this.poly(q, [[a[0], U - LAND > 0 ? a[1] : 0], [a[0] + k, a[1]], [a[0] + k, b[1]], [a[0], b[1]]], c, o * al);
      if (sh > 0) { band(w * 0.62, 0x05070a, 0.13); band(w * 0.3, 0x05070a, 0.24); } else { band(0.03, rgb(Math.min(1.45, toneOf(r) * 1.42), r, TREAD), 1); }
      if (d9 > 0.02) for (const [k, o] of [[0.75, 0.2], [0.5, 0.24], [0.26, 0.34], [0.1, 0.5]]) this.poly(q, [[a[0], 0], [U, 0], [U, e * k], [a[0], e * k]], 0x030507, o * al); // la otra mitad está un piso por encima y le da sombra
      if (r < -0.02) { const sd = (k, o) => this.poly(q, [[b[0] - k, 0], [b[0], 0], [b[0], b[1]], [b[0] - k, b[1]]], 0x030507, o * al); sd(0.5, 0.16); sd(0.2, 0.2); } this.v0 = v0; this.v1 = v1; };
    if (e < 0) doLand(); for (const i of I) { const u0 = LAND + i * w, r = rOf(i); wall(u0, u0 + w, r); cell(u0, u0 + w, in0, out, r, e > 0 ? 1 : -1, 0.5 / (n + 1)); } if (e > 0) doLand();
    // borde del hueco: donde arranca el tramo que baja, el suelo de la planta le da sombra
    if (e < 0 && base > -0.3 && base < 0.3) for (const [k, o] of [[0.5, 0.1], [0.26, 0.16], [0.1, 0.22]]) this.poly(q, [[LAND, in0], [LAND + k, in0], [LAND + k, out], [LAND, out]], 0x030507, o * al);
    if (land < 0) for (const v of [in0, out]) for (const [k, o] of [[0.16, 0.2], [0.07, 0.3]]) { const y = v === in0 ? v + e * k : v - e * k; this.poly(q, [[LAND, v], [U - LAND, v], [U - LAND, y], [LAND, y]], 0x030507, o * al); } // y las paredes, oscuras contra el hueco
    this.rail(e, base, al, n, w); this.shade(e, base, al, n, w);
  }
  // barandilla junto al muro del medio, con sus postes
  rail(e, base, al, n, w) {
    const q = this.q, s = this.s, v = e * 0.24, pt = (u, r) => { const p = this.P(u, v, r); return wellXY(s, clamp(p[0], LAND - 0.3, s.U), clamp(p[1], this.v0 + 0.03, this.v1 - 0.03)); }, z = (u) => base + e * 0.5 * clamp((u - LAND) / (n * w), 0, 1), T = [], B = []; for (let i = 0; i <= n; i += 1) { const u = LAND + i * w; T.push(pt(u, z(u) + RAIL)); B.push(pt(u, z(u) + 0.02)); }
    for (let i = 0; i < T.length - 1; i++) { const r = z(LAND + i * w) + RAIL; q.lineStyle({ width: 0.07, color: 0x000000, alpha: 0.24 * al, cap: 'round' }).moveTo(...B[i]).lineTo(...B[i + 1]); if (i % 3 === 1) q.lineStyle({ width: 0.022, color: rgb(toneOf(r) * 0.72, r, STEEL), alpha: al }).moveTo(...B[i]).lineTo(...T[i]); } for (let i = 0; i < T.length - 1; i++) { const r = z(LAND + i * w) + RAIL; q.lineStyle({ width: 0.052, color: rgb(toneOf(r) * 0.55, r, STEEL), alpha: al, cap: 'round' }).moveTo(...T[i]).lineTo(...T[i + 1]).lineStyle({ width: 0.02, color: rgb(toneOf(r) * 1.1, r, STEEL), alpha: al, cap: 'round' }).moveTo(...T[i]).lineTo(...T[i + 1]); } q.lineStyle(0);
  }
  // a quien va por debajo lo cubre la misma penumbra que a sus peldaños; a quien va por encima le da un poco más de luz
  shade(e, base, al, n, w) { const t = this.t, v0 = this.v0, v1 = this.v1; for (let i = 0; i <= n; i++) { const r = base + e * 0.5 * Math.min(1, (i + 1) / (n + 1)), u0 = LAND + i * w, u1 = i === n ? this.s.U : u0 + w, o = r < 0 ? 0.62 * (1 - toneOf(r) / 0.66) : 0.1 * Math.min(1, r * 2); if (o < 0.01) continue; if (i === n) { if (e > 0) this.v0 = 0; else this.v1 = 0; } this.poly(t, [[u0, i === n ? 0 : e * 0.125], [u1, i === n ? 0 : e * 0.125], [u1, e * 1.5], [u0, e * 1.5]], r < 0 ? 0x04070c : 0xfff4de, o * al); } this.v0 = v0; this.v1 = v1; }
}
