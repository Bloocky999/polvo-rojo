// En qué piso estás: la torre de plantas del minimapa y del mapa, y el mapa por plantas de las operaciones (una cada vez, entera y de frente).
import { h, add } from './kit.js';
import { drawPlano, roomAt } from './plano.js';
import { cityBase } from './tacmap.js';
// de arriba abajo, con cuántos hay en cada una. o.click: se puede elegir
export class Torre {
  constructor(g, cls, click) { this.g = g; this.key = ''; this.click = click; this.el = h('div.torre' + cls, { role: click ? 'tablist' : undefined, ariaLabel: 'Plantas' }); this.F = g.D.op.floors.slice().sort((a, b) => b.lv - a.lv); this.row = new Map(); for (const f of this.F) { const b = h(click ? 'button' : 'div', { type: click ? 'button' : undefined, class: 'pso' + (f.g0 ? ' suelo' : ''), onclick: click ? () => click(f.lv) : undefined }, h('i'), h('b', f.n), h('span')); this.row.set(f.lv, b); this.el.append(b); } }
  // yo: planta en la que se está · ver: la que enseña el mapa
  update(yo, ver) {
    const g = this.g, n = new Map(); for (const m of g.mates || g.squad) { const a = m.a; if (!a.alive || a.gone || a === g.player.a) continue; const l = g.floors.lv(a), q = n.get(l) || []; q.push(a.downed ? 'x' : m.tm === 1 ? 'r' : m.tm === 2 ? 'b' : 'o'); n.set(l, q); } const key = [yo, ver, ...[...n].map(([l, q]) => l + q.join(''))].join(); if (key === this.key) return; this.key = key;
    for (const [l, b] of this.row) { b.classList.toggle('yo', l === yo); b.classList.toggle('ver', l === ver); if (this.click) b.setAttribute('aria-selected', l === ver); b.lastChild.innerHTML = (n.get(l) || []).map((c) => `<u class="${c}"></u>`).join(''); }
  }
}
// habitaciones en las que ya ha estado alguien del equipo
// Además, las pruebas: a los pocos segundos de estar en una habitación donde queda alguna se sabe que queda (Q), pero no dónde. Lo que falta lo dice el anfitrión
// (warView.o.pv) y el sitio está en D.evid, que es igual en todas las máquinas
const CALMA = 4.5;
export class Pisadas {
  constructor(g) { this.g = g; this.S = new Set(); this.Q = new Set(); this.T = new Map(); this.t = 0; }
  get faltan() { const o = this.g.warView && this.g.warView.o; return o && o.pv ? o.pv.map((i) => { const q = o.px && o.px.find((z) => z[0] === i); return q ? { x: q[1], y: q[2], rm: q[3] } : this.g.D.evid[i]; }).filter(Boolean) : []; }
  watch() {
    const g = this.g; if (g.time < this.t) return; this.t = g.time + 0.4; for (const a of [g.player.a, ...(g.mates || g.squad).map((m) => m.a)]) { if (!a.alive || a.downed) continue; const r = roomAt(g.D.op, a.x, a.y); if (r && !this.S.has(r.id)) { this.S.add(r.id); this.n = (this.n || 0) + 1; } }
    const L = this.faltan, a = g.player.a, r = a.alive && roomAt(g.D.op, a.x, a.y); for (const id of this.Q) if (!L.some((e) => e.rm === id)) { this.Q.delete(id); this.n = (this.n || 0) + 1; }
    if (!r || this.Q.has(r.id) || !L.some((e) => e.rm === r.id) || g.time - (a.lastShot ?? -9) < 6 || a.supp > 0.2) return; const t = (this.T.get(r.id) || 0) + 0.4; this.T.set(r.id, t); if (t < CALMA) return; this.Q.add(r.id); this.n = (this.n || 0) + 1; if (!L.some((e) => e.rm === r.id && Math.hypot(e.x - a.x, e.y - a.y) < 1.6)) g.hud?.toast('En esta habitación queda alguna prueba');
  }
  // las que están a la vista y cerca: dan un destello de vez en cuando
  cerca(a) { return this.faltan.filter((e) => Math.hypot(e.x - a.x, e.y - a.y) < 5 && this.g.world.los(a.lx, a.ly, a.eyeZ, e.x, e.y, 0.12)); }
}
// la base del mapa táctico cuando hay plantas: TacMap se encaja en `win` y llama a draw() en vez de estirar una foto
export class OpBase {
  constructor(g) { this.g = g; this.W = g.world; this.D = g.D; this.O = g.D.op; this.calle = cityBase(g.world, g.D, 'op' + g.D.name + (g.seed || '')); this.w = g.world.wm; this.h = g.world.hm; this.g9 = 8; this.grid = 0; this.c = { width: 1 }; this.zmax = 7; this.pis = g.pisadas || (g.pisadas = new Pisadas(g)); this.set(g.floors.lv(g.player.a)); }
  set(lv) { this.lv = lv; const F = (this.F = this.O.floors.find((f) => f.lv === lv)), [a, b, c, d] = F.foot, m = F.g0 ? 7 : 2.5, s = this.D.start, W = [a - m, b - m, c + m, d + m]; if (F.g0) { W[0] = Math.min(W[0], s.x - 4); W[1] = Math.min(W[1], s.y - 4); W[2] = Math.max(W[2], s.x + 4); W[3] = Math.max(W[3], s.y + 4); } this.win = [Math.max(F.r[0], W[0]), Math.max(F.r[1], W[1]), Math.min(F.r[2], W[2]), Math.min(F.r[3], W[3])]; this.ver = this.pis.n; }
  get key() { return this.lv + ':' + (this.pis.n || 0); }
  draw(x, s, ox, oy, u) { const F = this.F; if (F.g0) { const r = F.r, k = this.calle.g; x.save(); x.globalAlpha = 0.42; x.imageSmoothingEnabled = true; x.drawImage(this.calle.c, r[0] * k, r[1] * k, (r[2] - r[0]) * k, (r[3] - r[1]) * k, ox + r[0] * s, oy + r[1] * s, (r[2] - r[0]) * s, (r[3] - r[1]) * s); x.restore(); } drawPlano(x, this.O, this.W, this.D, F, { s, ox, oy, u, seen: (r) => (this.pis.S.has(r.id) ? 1 : 0), lupa: (r) => this.pis.Q.has(r.id) }); }
  // solo cuenta lo que hay en la planta que se mira
  clip(x, s, ox, oy) { const r = this.F.r; x.beginPath(); x.rect(ox + r[0] * s, oy + r[1] * s, (r[2] - r[0]) * s, (r[3] - r[1]) * s); x.clip(); }
  in(px, s, ox) { const X = (px - ox) / s; return X >= this.F.r[0] - 1 && X <= this.F.r[2] + 1; }
  name(x, y) { const r = roomAt(this.O, x, y); return r && r.fl === this.lv ? r.n + (this.pis.S.has(r.id) ? '' : ', sin registrar') : ''; }
}
export { add };
