// Lo que el perro lleva en la boca. Es otra caja (sim/loot.js) con sitio para una sola cosa: así el anfitrión valida quién se queda qué, como al registrar.
// Coge de los montones del suelo y de los cuerpos; lo suelta donde quiera, se lo da a un compañero o se lo quitan de la boca.
import { Grid, spareAmmo, suits } from './items.js';
import { near } from './spatial.js';
const H = Math.hypot, NO = /^(pack_|armor|trip_|mort)/;
export class Mouth {
  constructor(g) { this.g = g; g.mouth = this; }
  box(d) { const L = this.g.loot, id = 'q' + d.id; let b = L.boxes.get(id); if (!b && L.auth) { b = L.make(id, { kind: 'mouth', dog: d, x: d.x, y: d.y, title: d.k9.n, grid: new Grid(8, 4, 'Boca') }); L.stamp(b); L.publish(b); } return b || null; }
  of(d) { const b = this.g.loot.boxes.get('q' + d.id); return b && b.grid.items[0] || null; }
  fits(d, it) { return !NO.test(it.def.id) && (it.def.kg || 0) <= (d.small ? 3.6 : 9); }
  team() { const g = this.g; return [...g.humans, ...(g.squad.length ? g.squad : g.mates || []).map((m) => m.a)].filter((o) => o && o.alive && !o.gone && !o.k9 && !o.downed); }
  // qué hay para coger al lado, y qué le interesa más al equipo
  find(d) {
    const g = this.g, L = []; for (const b of g.loot.boxes.values()) if (b.kind === 'pile' && H(b.x - d.x, b.y - d.y) < 1.5) L.push(b); for (const a of g.actors) if (!a.alive && !a.human && !a.veh && !a.gone && a.team !== 2 && H(a.x - d.x, a.y - d.y) < 1.5) { const b = g.loot.body(a); if (b) L.push(b); } if (!L.length) return null; const T = this.team(); let q = null;
    for (const b of L) for (const it of b.grid.items) { if (!this.fits(d, it)) continue; const D = it.def, s = (T.some((o) => suits(it, o) && spareAmmo(o) <= 2) ? 6 : T.some((o) => suits(it, o)) ? 4 : D.gun ? 3.5 : D.kind === 'mag' ? 1 : D.med ? 2.5 : /frag|stun|gl40/.test(D.id) ? 2.8 : 1.2) - H(b.x - d.x, b.y - d.y) * 0.3; if (!q || s > q.s) q = { s, b, it }; } return q;
  }
  grab(d, q) { const m = this.box(d); if (!m || m.grid.items.length || !q || !q.b.grid.items.includes(q.it)) return false; const { x, y, rot } = q.it; q.b.grid.remove(q.it); q.it.rot = false; if (!m.grid.add(q.it)) { q.b.grid.place(q.it, x, y, rot); return false; } this.g.loot.commit(q.b); this.g.loot.commit(m); this.g.audio?.foley('gear', d.x, d.y, 0.5); return true; }
  drop(d) { const m = this.g.loot.boxes.get('q' + d.id), it = m && m.grid.items[0]; if (!it) return false; m.grid.remove(it); this.g.loot.commit(m); this.g.loot.drop(d.x + Math.cos(d._hd) * 0.5, d.y + Math.sin(d._hd) * 0.5, it); return true; }
  // a quién se lo puede dar: el compañero de al lado al que le sirva
  mate(d) { const it = this.of(d); if (!it) return null; let b = null; for (const o of this.team()) { const r = H(o.x - d.x, o.y - d.y); if (o === d || o.veh || r > 1.9 || !(suits(it, o) || it.def.med || /frag|stun/.test(it.def.id))) continue; if (!b || r < b.r) b = { r, o }; } return b && b.o; }
  // un compañero de la IA lo coge. A un jugador se le ofrece con F
  give(d, o) { const b = this.g.loot.boxes.get('q' + d.id), it = b && b.grid.items[0]; if (!it || !o.inv || o.human) return ''; b.grid.remove(it); if (!o.inv.add(it)) { b.grid.add(it); this.drop(d); return ''; } o.syncMags?.(); this.g.loot.commit(b); o.gesture?.('pouch'); this.g.audio?.foley('gear', d.x, d.y, 0.8); if (o.ai && o.ai.callout) o.ai.callout(`Buen chico, ${d.k9.n}.`); return ''; }
  act(a) { if (a.k9 || a.veh || !a.inv) return null; for (const d of near(this.g, a.x, a.y, 1.8)) { const it = d.k9 && d !== a && d.alive && !d.gone && d.speed < 1.4 && this.of(d); if (it) return { id: 'boca' + d.id, x: d.x, y: d.y, r: 1.7, l: `Coger ${it.def.short || it.def.name} a ${d.k9.n}`, d: 0.45 }; } return null; }
  take(a, id) { const d = this.g.actors.find((o) => o.id === id), b = this.g.loot.boxes.get('q' + id), it = b && b.grid.items[0]; if (!d || !it || H(d.x - a.x, d.y - a.y) > 2.8) return ''; b.grid.remove(it); if (!a.inv.add(it)) { b.grid.add(it); return 'No te cabe'; } a.syncMags?.(); this.g.loot.commit(b); this.g.audio?.foley('gear', a.x, a.y, 0.8); return ''; }
  update() { const g = this.g; if (g.loot.auth && g.time > (this.t9 || 0)) { this.t9 = g.time + 0.5; for (const d of g.k9.dogs()) this.box(d); } /* la caja la crea siempre el anfitrión */ for (const b of this.g.loot.boxes.values()) if (b.kind === 'mouth') { const d = b.dog || (b.dog = this.g.actors.find((o) => o.id === +b.id.slice(1))); if (!d) continue; b.x = d.x; b.y = d.y; d.held9 = b.grid.items[0] || null; if (d.held9 && this.g.loot.auth && (d.downed || d.gone)) this.drop(d); } }
}
