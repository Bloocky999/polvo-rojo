// Escaleras de las operaciones con profundidad. El mundo es plano, así que la altura se cuenta con lo que el ojo usa de verdad mirando desde arriba:
//   · los peldaños no se mueven nunca del sitio. Lo que cambia al andar es lo vertical: la contrahuella que se ve o se tapa según desde qué lado se mire, las paredes
//     del hueco y la barandilla, que va un metro por encima y se inclina hacia fuera
//   · luz: cada peldaño es más oscuro cuanto más abajo está y más claro cuanto más arriba
//   · sombra: la da siempre el peldaño de arriba sobre el de abajo, con el canto iluminado del lado que baja
//   · corte a la altura de la cabeza: lo que queda más de medio piso por encima de quien mira no se dibuja, y debajo aparece el tramo que hay. Al subir, los peldaños
//     de arriba van apareciendo de uno en uno desde el descansillo; al bajar se retiran igual. Sin fundidos entre tramos y sin saltos al cambiar de copia
// Quién enseña qué lo decide sim/floors.js (shown), que es la misma cuenta que usan la vista, las balas y la IA. De una planta a otra hay 1; un tramo sube 0,5.
import { wellUV, wellXY } from '../world/interior.js';
import { cutAt, LAND } from '../sim/floors.js';
import { clamp } from '../core/util.js';
const PX = window.PIXI, FAR = 17, K = 0.2, RAIL = 0.3, STEP = 0.29, SOFT = 0.06;
const tone = (r) => (r < 0 ? 0.24 + 0.42 * Math.exp(r * 3.1) : 0.66 + 0.42 * Math.min(1, r * 1.5)); // abajo se apaga; arriba se aclara
const rgb = (l, r, c) => { const cold = clamp(-r * 0.9, 0, 0.5), v = (q, k) => clamp(Math.round(q * l * k), 0, 255); return (v(c[0], 1 - cold * 0.35) << 16) | (v(c[1], 1 - cold * 0.16) << 8) | v(c[2], 1 + cold * 0.12); };
const TREAD = [168, 167, 161], WALL = [104, 106, 108], NOSE = [206, 160, 62], STEEL = [150, 156, 160], INK = 0x04070a;
export class StairsView {
  constructor(g) { this.g = g; this.q = new PX.Graphics(); this.t = new PX.Graphics(); this.t.blendMode = PX.BLEND_MODES.SRC_ATOP; g.renderer.lowProps.addChild(this.q); g.renderer.lowTop.addChild(this.t); this.on = 0; }
  // V: [x, y] de quien mira, donde se le dibuja · h: su altura
  render(V, x, y) {
    const F = this.g.floors, q = this.q, t = this.t; if (this.on) { q.clear(); t.clear(); this.on = 0; } if (q.parent && q.parent.children[q.parent.children.length - 1] !== q) q.parent.addChild(q);
    const at = F.at(x, y), h = F.high({ x, y }); void V; for (const s of F.S) { if (s.lv !== at.lv) continue; const r = s.r; if (x < r[0] - FAR || x > r[2] + FAR || y < r[1] - FAR || y > r[3] + FAR) continue; this.on = 1; this.well(s, x, y, h); }
  }
  quad(g, u0, u1, v0, v1, c, a) { if (a <= 0.004 || Math.abs(u1 - u0) < 1e-4) return; const s = this.s, p = wellXY(s, clamp(u0, LAND, s.U), v0), q = wellXY(s, clamp(u1, LAND, s.U), v1); g.beginFill(c, Math.min(1, a)).drawRect(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])).endFill(); }
  well(s, x, y, h) {
    const [pu, pv] = wellUV(s, x, y); this.s = s; this.pu = pu; this.cv = clamp(pv, -1.5, 1.5); const n = Math.max(5, Math.round((s.U - LAND * 2) / STEP)), w = (s.U - LAND * 2) / n; this.n = n; this.w = w;
    // de cada lado, peldaño a peldaño: { z, a } de lo que se ve, de abajo arriba; el último es la mitad del descansillo
    const side = (e) => Array.from({ length: n + 1 }, (_, i) => { const d = e * 0.5 * (i + 1) / (n + 1), up = e > 0 ? 0 : 1, lo = up - 1, U9 = s.up, D9 = s.dn, L = []; if (D9) L.push({ m: lo, z: lo + d - h, a: 1 }); if (U9) { const z = up + d - h, a = D9 ? clamp((cutAt(h) - z) / SOFT, 0, 1) : 1; if (a > 0) { if (a >= 1) L.length = 0; L.push({ m: up, z, a }); } } return L; }), R = side(1), L = side(-1), top = (q) => (q.length > 1 && q[1].a < 0.5 ? q[0] : q[q.length - 1]);
    for (const [e, A, B] of [[1, R, L], [-1, L, R]]) { for (let i = 0; i <= n; i++) for (const c of A[i]) this.cell(e, i, c, A, B, top); this.walls(e, A, top); this.rail(e, A, top); this.shade(e, A, top); }
  }
  cell(e, i, c, A, B, top) {
    const q = this.q, { n, w, s } = this, land = i === n, u0 = LAND + i * w, u1 = land ? s.U : u0 + w, r = c.z, l = tone(r), al = c.a, out = e * 1.5, inn = land ? 0 : e * 0.125, k = r < 0 ? 1 / (1 - K * Math.max(-1.1, r)) : 1, sq = (v) => (r < 0 ? this.cv + (v - this.cv) * k : v), lim = (v) => (e > 0 ? clamp(v, inn, out) : clamp(v, out, inn));
    // las paredes del hueco, a los lados de lo que queda por debajo; el peldaño, algo más estrecho
    const vi = land ? 0 : lim(sq(inn)), vo = lim(sq(out)); if (r < -0.01) this.quad(q, u0, u1, inn, out, rgb(l * 0.62, r, WALL), al); this.quad(q, u0, u1, vi, vo, rgb(l, r, TREAD), al); if (vo !== out) this.quad(q, u0, u1, vo, vo - e * 0.05, INK, al * 0.3); if (vi !== inn && !land) this.quad(q, u0, u1, vi, vi + e * 0.05, INK, al * 0.3);
    // canto de un peldaño: está en la línea entre él y el de debajo. Desde abajo se ve la contrahuella; desde arriba, el canto asoma sobre el siguiente
    const lowU = e > 0 ? u0 : u1, dir = e > 0 ? 1 : -1, off = clamp((lowU - this.pu) * 0.035, -0.07, 0.07), face = off * dir, edge = lowU + off;
    if (!land || e > 0) { if (face > 0) this.quad(q, lowU, edge, vi, vo, rgb(l * 0.42, r, TREAD), al); this.quad(q, edge, edge + dir * 0.042, vi, vo, rgb(Math.min(1.45, l * 1.42), r, TREAD), al); this.quad(q, edge + dir * 0.056, edge + dir * 0.106, vi, vo, rgb(l * 0.92, r, NOSE), al); }
    // sombra del que tiene encima, que es el vecino del otro extremo
    const hu = e > 0 ? u1 : u0, sh = (k9, o) => this.quad(q, hu, hu - dir * k9, vi, vo, INK, o * al);
    if (land && e < 0) { sh(w * 0.6, 0.14); sh(w * 0.3, 0.24); } else if (!land) { sh(w * 0.62, 0.13); sh(w * 0.4, 0.17); sh(w * 0.2, 0.26); }
    // un escalón de un piso entero entre vecinos: es el corte. El de arriba acaba en canto y da una sombra ancha al de abajo
    for (const j of [i - 1, i + 1]) { if (j < 0 || j > n) continue; const N = top(A[j]), d = N.z - r, x0 = j < i ? u0 : u1, t = j < i ? 1 : -1; if (d > 0.5) for (const [k9, o] of [[0.5, 0.16], [0.3, 0.2], [0.13, 0.3]]) this.quad(q, x0, x0 + t * Math.min(k9, land ? 9 : w), vi, vo, INK, o * al * N.a); else if (d < -0.5) this.quad(q, x0, x0 + t * 0.045, vi, vo, rgb(Math.min(1.45, l * 1.3), r, TREAD), al * top(A[i]).a); }
    if (land) { // las dos mitades del descansillo: si no están a la misma altura, la de arriba es un borde y a la de abajo le da sombra
      const d = top(B[n]).z - r; if (d > 0.1) for (const [k9, o] of [[0.8, 0.18], [0.5, 0.22], [0.26, 0.3], [0.1, 0.45]]) this.quad(q, u0, u1, 0, e * k9, INK, o * al); else if (d < -0.1) { this.quad(q, u0, u1, 0, e * 0.045, rgb(Math.min(1.45, l * 1.42), r, TREAD), al); this.quad(q, u0, u1, e * 0.06, e * 0.11, rgb(l * 0.92, r, NOSE), al); } if (r < -0.02) { this.quad(q, u1, u1 - 0.45, 0, vo, INK, 0.16 * al); this.quad(q, u1, u1 - 0.18, 0, vo, INK, 0.2 * al); } }
  }
  // el borde del suelo de la planta sobre el hueco
  walls(e, A, top) { const c = top(A[0]); if (e > 0 ? c.z > -0.3 : c.z > -0.02) return; const o = clamp(-c.z * 1.4, 0.35, 1), v0 = e * 0.125, v1 = e * 1.5; for (const [k, a] of [[0.55, 0.14], [0.3, 0.2], [0.12, 0.3]]) this.quad(this.q, LAND, LAND + k, v0, v1, INK, a * o * c.a); }
  // barandilla junto al muro del medio. El pie está clavado al peldaño; el pasamanos, más cerca de la cámara, se inclina hacia fuera de quien mira
  rail(e, A, top) {
    const q = this.q, { n, w } = this, v = e * 0.235, foot = (i) => LAND + clamp(i, 0, n) * w, P = (u, k) => { const du = clamp((u - this.pu) * 0.06, -0.2, 0.2) * k, dv = clamp((v - this.cv) * 0.06, -0.09, 0.09) * k; return wellXY(this.s, clamp(u + du, LAND - 0.25, this.s.U), v + dv); }, line = (a, b, wd, c, al) => q.lineStyle({ width: wd, color: c, alpha: al, cap: 'round' }).moveTo(a[0], a[1]).lineTo(b[0], b[1]);
    for (const pass of [0, 1, 2]) for (let i = 0; i < n; i++) { const c = top(A[i]), al = c.a, r = c.z + RAIL * 0.7, a = foot(i), b = foot(i + 1); if (pass === 0) { line(P(a, 0), P(b, 0), 0.09, 0x000000, 0.22 * al); continue; } if (pass === 1) { if (i % 3 === 1) line(P((a + b) / 2, 0), P((a + b) / 2, 1), 0.04, rgb(tone(r) * 0.7, r, STEEL), al); continue; } line(P(a, 1), P(b, 1), 0.075, rgb(tone(r) * 0.5, r, STEEL), al); line(P(a, 1), P(b, 1), 0.04, rgb(tone(r) * 1.1, r, STEEL), al); } q.lineStyle(0);
  }
  // a quien va por debajo lo cubre la misma penumbra que a sus peldaños
  shade(e, A, top) { const { n, w } = this; for (let i = 0; i <= n; i++) { const r = top(A[i]).z, o = r < 0 ? 0.62 * (1 - tone(r) / 0.66) : 0.1 * Math.min(1, r * 2); this.quad(this.t, LAND + i * w, i === n ? this.s.U : LAND + (i + 1) * w, i === n ? 0 : e * 0.125, e * 1.5, r < 0 ? 0x04070c : 0xfff4de, o); } }
}
