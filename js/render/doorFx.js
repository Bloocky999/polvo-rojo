// Lo que se le ve puesto a una puerta (cuña, carga C2 con su mecha, cable de una trampa ya descubierta) y los hilos de un disparo de táser.
const PX = window.PIXI;
export class DoorFx {
  constructor(g) { this.g = g; this.q = new PX.Graphics(); this.w = new PX.Graphics(); g.renderer.lowTop.addChild(this.q); g.renderer.fx.addChild(this.w); this.key = ''; g.events.on('doorkit', () => (this.key = '')); }
  render() {
    const g = this.g; if (!this.key || this.n !== g.doors.moving.size) { this.key = 'x'; this.n = g.doors.moving.size; this.draw(); } const W = this.w; W.clear(); for (const f of g.dkit.fx) { const a = g.actors.find((o) => o.id === f.id), b = f.b && g.actors.find((o) => o.id === f.b); if (!a) continue; const x0 = a.x + Math.cos(a.aim) * 0.5, y0 = a.y + Math.sin(a.aim) * 0.5, x1 = b ? b.x : f.x, y1 = b ? b.y : f.y, k = f.t - g.time, on = k > 0 && b && Math.sin(g.time * 90) > 0; for (const s of [-1, 1]) { const mx = (x0 + x1) / 2 + s * 0.08, my = (y0 + y1) / 2 + s * 0.06 + 0.05; W.lineStyle(0.014, on ? 0xbfe4ff : 0xc9b98a, 0.75 * Math.min(1, k)); W.moveTo(x0, y0); W.quadraticCurveTo(mx, my, x1 + s * 0.05, y1 - s * 0.05); } if (on) { W.lineStyle(0).beginFill(0xcfeaff, 0.8).drawCircle(x1, y1, 0.05).endFill(); g.fx.light(x1, y1, 1, 2.2, [0.6, 0.8, 1], 0.7, 0.02, 1); } }
  }
  draw() {
    const G = this.q; G.clear(); for (const d of this.g.doors.list) { if (!d.wedge && !d.charge && !(d.trap && d.trap.known && !d.trap.off)) continue; if (d.open) continue; const h = d.o === 'h', P = (u, v) => (h ? [d.cx + u, d.cy + v] : [d.cx + v, d.cy + u]), poly = (L, c, a = 1) => G.beginFill(c, a).drawPolygon(L.flatMap(([u, v]) => P(u, v))).endFill(), w = d.w / 2;
      if (d.wedge) for (const s of [-1, 1]) poly([[w * 0.42, s * 0.07], [w * 0.42 + 0.09, s * 0.07], [w * 0.42 + 0.065, s * 0.3], [w * 0.42 + 0.025, s * 0.3]], s < 0 ? 0xc98a3a : 0xb57a30, 1);
      if (d.charge) { for (const s of [-1, 1]) { poly([[-w * 0.5, s * 0.07], [w * 0.5, s * 0.07], [w * 0.5, s * 0.13], [-w * 0.5, s * 0.13]], 0xb8a06a); poly([[-0.05, s * 0.06], [0.05, s * 0.06], [0.05, s * 0.18], [-0.05, s * 0.18]], 0x2a2c2e); } const [x, y] = P(0, 0.2); G.lineStyle(0.025, 0xd9762f).moveTo(x, y); const [x1, y1] = P(0.35, 0.42), [cx, cy] = P(0.1, 0.5); G.quadraticCurveTo(cx, cy, x1, y1).lineStyle(0); }
      if (d.trap && d.trap.known && !d.trap.off) { const [x, y] = P(-w * 0.6, 0.1), [x1, y1] = P(w * 0.7, 0.34); G.lineStyle(0.018, 0xe8c34a, 0.95).moveTo(x, y).lineTo(x1, y1).lineStyle(0); G.beginFill(d.trap.k === 'bomba' ? 0xb5402c : 0x3a6fa0).drawCircle(x1, y1, 0.075).endFill(); } }
  }
}
