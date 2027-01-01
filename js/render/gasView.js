// El gas lacrimógeno, el espray y el bote en el suelo. La nube sale de las celdas que ocupa de verdad (sim/gas.js): cada bocanada vive en una, aparece
// cuando el gas llega allí y se mece. Solo se ve donde se ve la habitación.
import { clamp } from '../core/util.js';
const PX = window.PIXI, TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a);
export class GasView {
  constructor(g) { this.g = g; this.M = new Map(); this.S = new Map(); }
  render(dt) {
    const g = this.g, G = g.gas; if (!G || (!G.L.length && !this.M.size && !G.sprays.length && !this.S.size)) return; const R = g.renderer, P = g.fx.T.puff;
    for (const [c, v] of this.M) if (!G.L.includes(c)) { for (const s of v.P) s.sp.destroy(); v.can.destroy(); this.M.delete(c); }
    for (const c of G.L) { let v = this.M.get(c); if (!v) { v = { P: [], can: new PX.Sprite(g.views.T.cs), n: 0 }; v.can.anchor.set(0.5); v.can.scale.set(0.13 / 30); v.can.rotation = c.id * 1.7; v.can.position.set(c.x, c.y); R.highPart.addChild(v.can); this.M.set(c, v); }
      const C = [...c.C.values()], want = clamp(Math.round(C.length / 4), 8, 84); if (v.P.length < want && C.length) for (let k = 0; k < 3 && v.P.length < want; k++) { let b = null, bd = -1; for (let i = 0; i < 10; i++) { const q = C[(Math.random() * C.length) | 0]; let d = 9; for (const s of v.P) d = Math.min(d, Math.hypot(s.x - q.x, s.y - q.y)); if (d > bd) { bd = d; b = q; } } const sp = new PX.Sprite(P[v.P.length % P.length]); sp.anchor.set(0.5); sp.rotation = rnd(0, TAU); sp.alpha = 0; sp.tint = (g.night ? [0xa9aa9c, 0x94968a, 0xb4b5a6] : [0xe6e6d8, 0xd6d7c8, 0xf0efe2])[v.P.length % 3]; R.highPart.addChild(sp); v.P.push({ sp, x: b.x, y: b.y, q: b, a: 0, w: rnd(-0.22, 0.22), p: rnd(0, TAU), s: rnd(1.8, 2.7) }); }
      for (const s of v.P) { const d = G.dens(c, s.q), sh = g.fx.covered(s.x, s.y, 1.2) > 0 ? 0 : 1, to = d * 0.78 * sh; s.a += (to - s.a) * Math.min(1, dt * (to > s.a ? 1.6 : 4)); s.sp.visible = s.a > 0.01; if (!s.sp.visible) continue; s.sp.rotation += s.w * dt; const t = g.time; s.sp.position.set(s.x + Math.sin(t * 0.5 + s.p) * 0.22, s.y + Math.cos(t * 0.43 + s.p * 1.7) * 0.22); s.sp.scale.set(s.s * (0.75 + 0.35 * d) / s.sp.texture.width); s.sp.alpha = s.a; } v.can.visible = !g.fx.covered(c.x, c.y, 0.2); }
    // espray: un chorro anaranjado que se abre
    for (const s of G.sprays) { if (s.n === undefined) s.n = 0; while (s.n < s.t * 34 && s.t < 0.55) { s.n++; const e = s.ang + rnd(-0.16, 0.16), v = rnd(4.5, 7), a = s.a; g.fx.spawn('high', P[(Math.random() * 3) | 0], { x: a.x + Math.cos(s.ang) * 0.62, y: a.y + Math.sin(s.ang) * 0.62, z: 1.4, vx: Math.cos(e) * v, vy: Math.sin(e) * v, s0: 0.06, s1: rnd(0.4, 0.75), a0: 0.34, a1: 0, life: rnd(0.45, 0.8), drag: 0.02, tint: 0xd99a55 }); } }
  }
}
