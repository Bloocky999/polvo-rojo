// El espray y el bote de gas en el suelo. La nube la dibuja humoView.js.
const PX = window.PIXI, TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a);
export class GasView {
  constructor(g) { this.g = g; this.M = new Map(); }
  render(dt) {
    const g = this.g, G = g.gas; if (!G || (!G.L.length && !this.M.size && !G.sprays.length)) return; const R = g.renderer, P = g.fx.T.puff;
    for (const [c, v] of this.M) if (!G.L.includes(c)) { v.destroy(); this.M.delete(c); }
    for (const c of G.L) { let v = this.M.get(c); if (!v) { v = new PX.Sprite(g.views.T.cs); v.anchor.set(0.5); v.scale.set(0.13 / 30); v.rotation = c.id * 1.7; v.position.set(c.x, c.y); R.lowTop.addChild(v); this.M.set(c, v); } }
    // espray: un chorro anaranjado que se abre
    for (const s of G.sprays) { if (s.n === undefined) s.n = 0; while (s.n < s.t * 34 && s.t < 0.55) { s.n++; const e = s.ang + rnd(-0.16, 0.16), v = rnd(4.5, 7), a = s.a; g.fx.spawn('high', P[(Math.random() * 3) | 0], { x: a.x + Math.cos(s.ang) * 0.62, y: a.y + Math.sin(s.ang) * 0.62, z: 1.4, vx: Math.cos(e) * v, vy: Math.sin(e) * v, s0: 0.06, s1: rnd(0.4, 0.75), a0: 0.34, a1: 0, life: rnd(0.45, 0.8), drag: 0.02, tint: 0xd99a55 }); } }
  }
}
