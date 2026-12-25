// La arena que vuela alrededor de quien mira cuando hay tormenta: rachas bajas y rápidas a ras de suelo y nubes que cruzan la pantalla.
// El muro y el velo los dibuja el sombreador (shaders.js, uSt); la fuerza de cada punto sale de sim/storm.js.
import { dustAt } from '../sim/storm.js';
export class StormFx {
  constructor(g) { this.g = g; this.n = 0; this.p = 0; }
  // humo verde donde va a posarse el helicóptero (sim/evac.js)
  mark(dt) { const g = this.g, S = g.evac && g.evac.S; if (!S || !dt || S.ph > 1 || S.leg !== 1 || (S.ph === 0 && S.t < 1.2)) return; this.p = Math.min(6, this.p + dt * 7); const T = g.fx.T.puff, w = g.wind, r = Math.random; while (this.p > 1) { this.p--; g.fx.spawn('high', T[(r() * 3) | 0], { x: S.x + r() * 0.5, y: S.y + r() * 0.5, vx: w[0] * 1.1 + (r() - 0.5) * 0.7, vy: w[1] * 1.1 + (r() - 0.5) * 0.7, s0: 0.3, s1: 3 + r() * 2, a0: 0.26, a1: 0, life: 4 + r() * 3, drag: 0.05, tint: 0x86a672 }); } }
  render(dt) {
    this.mark(dt);
    const g = this.g, S = g.storm && g.storm.S, V = g.renderer.view0; if (!S || !V || !dt) return; const k = dustAt(g, g.renderer.cam.x, g.renderer.cam.y); if (k < 0.08) return; this.n = Math.min(12, this.n + dt * 46 * k); const T = g.fx.T.puff, c = Math.cos(S.dir), s = Math.sin(S.dir), W = g.world;
    while (this.n > 1) { this.n--; const x = V.x0 + (Math.random() * 1.3 - 0.15) * V.vw, y = V.y0 + (Math.random() * 1.3 - 0.15) * V.vh, i = W.idx(x, y); if (i < 0 || W.bid[i]) continue; const low = Math.random() < 0.6, v = (low ? 9 : 13) + Math.random() * 7, w = (Math.random() - 0.5) * 2.4; g.fx.spawn(low ? 'low' : 'high', T[(Math.random() * 3) | 0], { x, y, vx: c * v - s * w, vy: s * v + c * w, s0: low ? 0.7 : 2.2, s1: low ? 2.4 + Math.random() * 2 : 5 + Math.random() * 4, a0: (low ? 0.2 : 0.1) * k, a1: 0, life: 0.8 + Math.random() * 1.1, drag: 0.15, tint: low ? 0xe0bd88 : 0xb98f5c }); }
  }
}
