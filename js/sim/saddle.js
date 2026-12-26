// Alforjas del perro: una caja como la de un maletero (sim/loot.js) que va con él. Lleva cargadores del equipo y vendas. Quien ande corto las coge al
// tenerlo al lado (mantener F), desde el inventario se ve todo y se puede guardar, y a los compañeros de la IA les basta con que se les acerque.
import { Grid, mkItem, spareAmmo, suits } from './items.js';
import { near } from './spatial.js';
const H = Math.hypot, STOCK = [['bandage', 5], ['tourniquet', 2], ['hemostatic', 1], ['mag_stanag', 4], ['box_m249', 1], ['gl40', 2], ['mag_m14', 1], ['mag_stanag', 4]], SMALL = [['bandage', 4], ['tourniquet', 1], ['mag_stanag', 3], ['gl40', 1]];
export class Saddle {
  constructor(g) { this.g = g; g.saddle = this; this.t = 0; }
  id(d) { return 'k' + d.id; }
  get(d) { return this.g.loot.boxes.get(this.id(d)) || null; }
  size(d) { return d.br.bag; } // según lo que pueda cargar su raza
  box(d) {
    let b = this.get(d); if (b || !this.g.loot.auth) return b; const [w, h] = this.size(d), L = this.g.loot; b = L.make(this.id(d), { kind: 'dog', dog: d, x: d.x, y: d.y, title: 'Alforjas de ' + d.k9.n, grid: new Grid(w, h, 'Alforjas') });
    this.stock(d, b); L.stamp(b); L.publish(b); return b;
  }
  // hasta donde quepa. De cada cosa, solo lo que falte
  stock(d, b) { let n = 0; const S = d.small ? SMALL : STOCK, want = {}; for (const [id, k] of S) want[id] = (want[id] || 0) + k; for (const [id, k] of S) { let have = b.grid.items.filter((it) => it.def.id === id).length; for (let i = 0; i < k && have < want[id]; i++, have++) if (b.grid.add(mkItem(id))) n++; } return n; }
  kg(b) { return b.grid.items.reduce((s, it) => s + (it.def.kg || 0), 0); }
  // al alcance de la mano y quieto
  can(d, me) { return d.k9 && d.alive && !d.gone && !d.asleep && !d.veh && !d.trans && !d.ride && d.speed < 1.4 && me !== d && me.team === d.team && H(d.x - me.x, d.y - me.y) < 2.4; }
  reach(me, r = 1.7) { if (me.k9 || me.veh || me.team !== 0) return null; let b = null; for (const o of near(this.g, me.x, me.y, r)) { if (!o.k9 || !this.can(o, me)) continue; const d = H(o.x - me.x, o.y - me.y); if (!b || d < b.d) b = { d, o }; } return b && b.o; }
  // lo que alguien necesita de unas alforjas: cargadores si va corto y vendas si le quedan pocas
  wants(a, b) { if (!a.inv) return { am: [], md: [] }; const it = b.grid.items, am = spareAmmo(a) <= 3 ? it.filter((q) => suits(q, a)).slice(0, 3) : [], n = a.inv.all().filter((q) => q.def.med === 'bandage').length; return { am, md: n < 2 ? it.filter((q) => q.def.med === 'bandage').slice(0, 2 - n + 1) : [] }; }
  // acción de mantener F
  act(a) { const d = this.reach(a), b = d && this.get(d); if (!b) return null; const w = this.wants(a, b); return w.am.length || w.md.length ? { id: 'bolsa', x: d.x, y: d.y, r: 1.7, l: `Coger ${w.am.length ? (w.md.length ? 'munición y vendas' : 'munición') : 'vendas'} de ${d.k9.n}`, d: 0.9 } : null; }
  // se resuelve en la máquina de quien coge, como al registrar: el anfitrión valida la diferencia
  take(a) {
    const d = this.reach(a, 2.6), b = d && this.get(d); if (!b) return ''; const w = this.wants(a, b); let am = 0, md = 0; for (const it of [...w.am, ...w.md]) { const { x, y, rot } = it; b.grid.remove(it); if (a.inv.add(it)) it.def.med ? md++ : am++; else { b.grid.place(it, x, y, rot); break; } }
    if (!am && !md) return 'No te cabe'; a.syncMags?.(); this.g.loot.commit(b); this.g.audio?.foley('gear', a.x, a.y, 0.9); return `De las alforjas: ${[am && `${am} ${am > 1 ? 'cargadores o cajas' : 'cargador o caja'}`, md && `${md} ${md > 1 ? 'vendas' : 'venda'}`].filter(Boolean).join(' y ')}`;
  }
  // quién de los nuestros anda corto y el perro lleva lo suyo
  needy(d, r = 35) { const b = this.get(d); if (!b || !b.grid.items.length) return null; const g = this.g; let q = null; for (const o of [...g.humans, ...(g.squad.length ? g.squad : g.mates || []).map((m) => m.a)]) { if (!o || o === d || o.k9 || !o.alive || o.downed || o.gone || o.veh || o.trans || o.ride || o.captive || spareAmmo(o) > 1 || !b.grid.items.some((it) => suits(it, o))) continue; const s = H(o.x - d.x, o.y - d.y); if (s < r && (!q || s < q.s)) q = { s, o }; } return q && q.o; }
  update(dt) {
    const g = this.g; for (const b of g.loot.boxes.values()) { if (b.kind !== 'dog') continue; const d = b.dog || (b.dog = g.actors.find((o) => o.id === +b.id.slice(1))); if (d) { b.x = d.x; b.y = d.y; } }
    if ((this.t -= dt) > 0) return; this.t = 0.5;
    for (const d of g.actors) { if (!d.k9 || !d.alive || d.gone || d.asleep) continue; const b = this.box(d); if (!b) continue; d.bagK = 1 - Math.min(0.2, this.kg(b) / d.br.kg * 0.36); if (!g.loot.auth || d.downed || d.speed > 1.4) continue;
      // a un compañero de la IA le basta con tenerlo al lado
      const M = g.squad.find((m) => !m.a.human && !m.a.k9 && m.a.inv && !m.a.downed && !m.a.veh && this.can(d, m.a) && spareAmmo(m.a) <= 1 && b.grid.items.some((it) => suits(it, m.a))); if (M && g.cargo.take(M.a, b, 3)) { M.a.gesture?.('pouch'); M.callout?.(`Gracias, ${d.k9.n}. Munición repuesta.`); g.audio?.foley('gear', d.x, d.y, 0.8); }
      // junto a la radio de una base nuestra, o detrás de un camión o un Humvee, se rellenan solas
      if (g.time > (d.refT || 0) && b.grid.items.length < 8) { d.refT = g.time + 6; if ((g.warView && g.warView.fobs || []).some((f) => f.r && H(f.r[0] - d.x, f.r[1] - d.y) < 35)) { if (this.stock(d, b)) this.full(d, b); } else for (const v of g.vehicles.list) { if (!v.def.trunk || H(v.x - d.x, v.y - d.y) > 6 || !g.cargo.can(v, d) || (v.rec ? v.rec.side === 1 : /technical|truck|bmp1/.test(v.type))) continue; if (this.from(g.cargo.box(v), b, d)) this.full(d, b); break; } } }
  }
  from(C, b, d) { if (!C) return 0; const S = d.small ? SMALL : STOCK; let n = 0; for (const [id, k] of S) for (let i = 0; i < k; i++) { const it = C.grid.items.find((q) => q.def.id === id); if (!it) break; if (b.grid.items.filter((q) => q.def.id === id).length >= (id === 'mag_stanag' && !d.small ? 8 : k)) break; const { x, y, rot } = it; C.grid.remove(it); if (b.grid.add(it)) n++; else { C.grid.place(it, x, y, rot); break; } } if (n) this.g.loot.commit(C); return n; }
  full(d, b) { this.g.loot.commit(b); this.g.audio?.foley('gear', d.x, d.y, 1); if (d.isPlayer) this.g.hud?.toast('Te han rellenado las alforjas'); }
}
