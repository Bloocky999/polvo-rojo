// Índice espacial de personajes vivos: rejilla de 6 m que se rehace al empezar cada paso (cuesta microsegundos). Sirve
// para preguntar «quién hay por aquí» sin recorrer a todos. Los resultados salen en el mismo orden que game.actors,
// así que sustituir un recorrido completo por una consulta no cambia el resultado de la simulación.
const CELL = 6, SLACK = 0.6; // SLACK: lo que alguien puede haberse movido desde que se rehizo el índice
const EMPTY = [];
export class ActorIndex {
  constructor() { this.cells = new Map(); this.foes = [[], []]; }
  rebuild(actors) {
    for (const c of this.cells.values()) c.length = 0;
    this.foes[0].length = this.foes[1].length = 0;
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i]; a._ix = i; if (!a.alive) continue;
      const k = Math.floor(a.x / CELL) * 4096 + Math.floor(a.y / CELL); let c = this.cells.get(k); if (!c) this.cells.set(k, (c = [])); c.push(a);
      if (a.team === 0) this.foes[1].push(a); else if (a.team === 1) this.foes[0].push(a);
    }
  }
  // vivos dentro del rectángulo (con holgura): el que llama sigue comprobando la distancia exacta y que sigan vivos
  box(x0, y0, x1, y1) {
    const cx0 = Math.floor((x0 - SLACK) / CELL), cx1 = Math.floor((x1 + SLACK) / CELL), cy0 = Math.floor((y0 - SLACK) / CELL), cy1 = Math.floor((y1 + SLACK) / CELL); let out = null;
    if ((cx1 - cx0 + 1) * (cy1 - cy0 + 1) > this.cells.size) { for (const [k, c] of this.cells) { if (!c.length) continue; const cx = Math.floor(k / 4096), cy = k - cx * 4096; if (cx >= cx0 && cx <= cx1 && cy >= cy0 && cy <= cy1) out = out ? out.concat(c) : c.slice(); } }
    else for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) { const c = this.cells.get(cx * 4096 + cy); if (c && c.length) out = out ? out.concat(c) : c.slice(); }
    return out ? (out.length > 1 ? out.sort(byIx) : out) : EMPTY;
  }
}
const byIx = (a, b) => a._ix - b._ix;
export const near = (g, x, y, r) => (g.index ? g.index.box(x - r, y - r, x + r, y + r) : g.actors);
export const nearSeg = (g, ax, ay, bx, by, r) => (g.index ? g.index.box(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r) : g.actors);
