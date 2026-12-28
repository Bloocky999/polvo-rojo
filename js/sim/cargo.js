// Maleteros: cada vehículo lleva una rejilla propia, tan grande como su zona de carga de verdad. Usa las mismas cajas que los cuerpos
// (sim/loot.js), así que en red manda el anfitrión y vale lo mismo que con cualquier otra. La caja se crea cuando alguien se acerca.
import { RNG } from '../core/util.js';
import { Grid, mkItem, packItem, unpackItem, suits, spareAmmo, bare } from './items.js';
const FAR = 16, near2 = (a, x, y) => Math.hypot(a.x - x, a.y - y);
// qué suele llevar cada uno: [objeto, de, a]
const US = { humvee_cargo: [['mag_stanag', 8, 12], ['box_m249', 2, 4], ['ammo_m855', 2, 4], ['mag_m14', 2, 3], ['gl40', 4, 7], ['frag', 3, 5], ['claymore', 1, 2], ['at4t', 0, 1], ['bandage', 5, 8], ['tourniquet', 2, 3], ['hemostatic', 1, 3], ['plasma', 1, 2], ['splint', 1, 2], ['surgical', 0, 1]],
  humvee_gun: [['mag_stanag', 5, 8], ['box_m249', 1, 2], ['ammo_m855', 1, 2], ['gl40', 2, 4], ['frag', 1, 3], ['claymore', 0, 1], ['bandage', 3, 5], ['tourniquet', 1, 2], ['plasma', 0, 1]],
  humvee_armor: [['at4t', 0, 1], ['mag_stanag', 4, 6], ['box_m249', 1, 1], ['frag', 1, 2], ['bandage', 2, 4], ['tourniquet', 1, 1], ['plasma', 0, 1]],
  truck: [['mag_stanag', 14, 20], ['box_m249', 5, 7], ['ammo_m855', 4, 6], ['mag_m14', 4, 6], ['at4t', 1, 2], ['gl40', 8, 12], ['frag', 6, 9], ['claymore', 3, 5], ['bandage', 8, 12], ['plasma', 2, 4], ['surgical', 1, 1]] };
// lo que esconde el coche de un vecino que lleva algo (traffic.js)
const STASH = { armas: [['w_akm', 2], ['mag_akm', 6]], cohetes: [['pg7v', 3], ['box_pkm', 1]] };
const MIL = { bmp1: [['box_pkm', 2, 4], ['mag_akm', 5, 9], ['mag_ak74', 3, 6], ['ammo_ps', 1, 3], ['pg7v', 1, 3], ['frag', 2, 4], ['bandage', 3, 6], ['painkiller', 0, 2]],
  technical: [['box_pkm', 1, 3], ['mag_akm', 3, 6], ['mag_ak74', 2, 5], ['pg7v', 0, 2], ['ammo_ps', 1, 3], ['frag', 0, 2], ['bandage', 1, 3]],
  truck: [['w_akm', 0, 2], ['w_rpk', 0, 1], ['box_pkm', 4, 7], ['mag_akm', 8, 14], ['mag_ak74', 6, 10], ['ammo_ps', 3, 6], ['ammo_n7n6', 2, 5], ['pg7v', 3, 6], ['frag', 4, 8], ['bandage', 4, 8], ['painkiller', 0, 2]] };
export class Cargo {
  constructor(g) { this.g = g; this.t = 0; g.events.on('vehicleGone', (v) => { const b = g.loot.boxes.get('v' + v.id); if (b) g.loot.remove(b); }); }
  get auth() { return this.g.loot.auth; }
  id(v) { return 'v' + v.id; }
  get(v) { return this.g.loot.boxes.get(this.id(v)) || null; }
  // el borde de la carga (donde trabajan las manos) y dónde se pone uno para llegar
  at(v) { const [x, y] = v.def.trunk.at; return v.toWorld(x, y); }
  stand(v) { const [x, y] = v.def.trunk.at; return v.toWorld(x - 0.5, y); }
  box(v) {
    let b = this.get(v); if (b || !this.auth || !v.def.trunk) return b; const D = v.def.trunk, [x, y] = this.at(v), g = this.g; b = g.loot.make(this.id(v), { kind: 'cargo', veh: v, x, y, title: D.name, grid: new Grid(D.w, D.h, D.name) }); b.grid.big = 1;
    const kept = v.rec && v.rec.cargo; if (kept) for (const o of kept) { const it = unpackItem(JSON.parse(JSON.stringify(o))); if (it && !b.grid.place(it, it.x, it.y, it.rot)) b.grid.add(it); }
    if ((!kept || v.rec.refill) && !v.dead) this.stock(v, b.grid); if (v.rec) v.rec.refill = 0;
    g.loot.stamp(b); g.loot.publish(b); return b;
  }
  stock(v, G) { if (v.def.civ) { for (const [id, n] of STASH[v.civ && v.civ.k] || []) for (let i = 0; i < n; i++) G.add(mkItem(id)); return; } const R = new RNG(((this.g.seed >>> 0) ^ Math.imul((v.rec ? v.rec.id : v.id) + 77, 2246822519)) >>> 0), mil = v.rec ? v.rec.side === 1 : v.type === 'technical' || v.type === 'truck' || v.type === 'bmp1', L = (mil ? MIL : US)[v.type] || MIL.technical; for (const [id, a, b] of L) for (let n = R.int(a, b); n > 0; n--) G.add(mkItem(id)); }
  // lo que queda dentro, para el registro del vehículo (la campaña lo guarda). Sin caja, nadie lo ha tocado
  save(v) { const b = this.get(v); return b ? b.grid.items.map((it) => bare(packItem(it))) : undefined; }
  update(dt) {
    const g = this.g; for (const v of g.vehicles.list) { const b = this.get(v); if (!b) continue; if (!b.veh) b.veh = v; const [x, y] = this.at(v); b.x = x; b.y = y; }
    if (!this.auth || (this.t -= dt) > 0) return; this.t = 0.4;
    for (const v of g.vehicles.list) { if (v.asleep || !v.def.trunk) continue; let b = this.get(v); if (!b && g.humans.some((h) => h.alive && near2(h, v.x, v.y) < FAR)) b = this.box(v); if (v.dead && v.fire > 0.3 && b && b.grid.items.length) { b.grid.items.length = 0; g.loot.commit(b); } } // si arde entero, arde la carga
  }
  // ¿se puede abrir ahora? Parado, sin enemigos a bordo y sin fuego
  can(v, me) { return !!v.def.trunk && !v.asleep && !v.away && !(v.fire > 0.2) && v.speed < 0.6 && !v.seats.some((o) => o && o.alive && !o.downed && o.team !== me.team && !o.captive); }
  // desde fuera, por detrás; desde dentro, quien va detrás o en la caja llega por encima del asiento
  reach(me) { if (me.veh) { const v = me.veh; return me.seat >= 2 && v.def.trunk && v.def.seats[me.seat].gun === undefined ? v : null; } let b = null; for (const v of this.g.vehicles.list) { if (Math.abs(v.x - me.x) > 6 || Math.abs(v.y - me.y) > 6 || !this.can(v, me)) continue; const [x, y] = this.at(v), d = near2(me, x, y), [lx] = v.toLocal(me.x, me.y); if (d < 1.5 && lx < v.def.trunk.at[0] + 0.1 && (!b || d < b.d)) b = { d, v }; } return b && b.v; }
  // el portón se abre al empezar y se cierra al acabar
  open(a, v, on) { const i = v.def.trunk.door; if (i === undefined) return; const d = v.doors[i]; if (!d.jam && d.open !== on) this.g.vehicles.askDoor(a, v, i); }
  // a quien va corto de munición y tiene cerca un vehículo propio con lo suyo, le sirve
  forAmmo(a, r = 26) { if (spareAmmo(a) > 1) return null; let b = null; for (const v of this.g.vehicles.list) { const d = near2(a, v.x, v.y); if (d > r || !this.can(v, a) || (v.rec && v.rec.side === 1) || v.def.civ || (!v.rec && (v.type === 'technical' || v.type === 'truck' || v.type === 'bmp1'))) continue; const B = this.box(v); if (B && B.grid.items.some((it) => suits(it, a)) && (!b || d < b.d)) b = { d, v, B }; } return b; }
  take(a, B, n = 4) { let k = 0; for (const it of B.grid.items.slice()) { if (k >= n) break; if (!suits(it, a)) continue; B.grid.remove(it); if (a.inv.add(it)) k++; else { B.grid.add(it); break; } } if (k) { a.syncMags(); this.g.loot.commit(B); } return k; }
  // ---------------- piezas pesadas: la ametralladora en trípode o el mortero que uno lleva a cuestas se guardan en la caja, si queda un hueco de su
  // tamaño, y se sacan desde el inventario. Conservan cintas y granadas. Manda el anfitrión
  itemOf(c) { return c.trip ? mkItem(c.kind === 'm2t' ? 'trip_m2' : 'trip_m240', { gun: c.gun }) : mkItem('mort60', { st: c.stock }); }
  slot(a) { return a.carry && a.alive && !a.veh && !a.trans ? this.reach(a) : null; }
  nameOf(c) { return c.trip ? 'la ' + (c.kind === 'm2t' ? 'M2' : 'M240B') : 'el mortero'; }
  stow(a, v) {
    const c = a.carry, B = this.get(v); if (!c || a.busy) return 'Ahora no'; if (B) { const it = this.itemOf(c); if (!B.grid.add(it)) return `No cabe: hace falta un hueco de ${it.def.w}×${it.def.h}`; B.grid.remove(it); }
    const [x, y] = this.at(v); this.open(a, v, true); a.startAct('mortar', 1.8, { pack: 1, stow: 1, x, y, done: () => { this.open(a, v, false); if (!this.auth) this.g.net.toHost({ t: 'treq', a: 'stow', v: v.id, by: a.id }); else if (!this.stowed(a, v)) this.g.hud?.toast('No cabe'); } }); return '';
  }
  stowed(a, v) { const c = a.carry, g = this.g, B = v && this.can(v, a) && this.box(v); if (!c || !B) return false; if (!B.grid.add(this.itemOf(c))) return false; a.carry = null; g.loot.commit(B); g.trips.sync(); g.fires.sync(); g.audio?.foley('weapondrop', a.x, a.y, 0.8); return true; }
  unstow(a, v, uid) {
    if (a.veh) return 'Bájate para sacarla'; if (a.carry) return 'Ya llevas algo a cuestas'; if (a.busy || !v) return 'Ahora no'; const [x, y] = this.at(v); this.open(a, v, true);
    a.startAct('mortar', 1.8, { pack: 1, stow: 2, x, y, done: () => { this.open(a, v, false); if (!this.auth) this.g.net.toHost({ t: 'treq', a: 'load', v: v.id, uid, by: a.id }); else this.unstowed(a, v, uid); } }); return '';
  }
  unstowed(a, v, uid) { const g = this.g, B = v && this.can(v, a) && this.box(v), it = B && B.grid.items.find((q) => q.uid === uid && q.def.kind === 'heavy'); if (!it || a.carry || a.veh || !a.alive) return false; B.grid.remove(it); a.carry = it.def.trip === 'mort' ? g.fires.tubeOf(it.st) : g.trips.carryOf(it.def.trip, it.gun); g.loot.commit(B); g.trips.sync(); g.fires.sync(); g.audio?.foley('gear', a.x, a.y, 1); return true; }
  // con algo a cuestas, detrás del vehículo, F mantenida lo guarda. Devuelve true si se ocupa de la tecla
  handle(pc, dt, inp) {
    const a = pc.a, v = this.slot(a); if (!v || inp.locked || (a.act && a.act.type === 'mortar')) { pc.cH = -1; return false; } if (inp.pressed('KeyF')) pc.cH = 0; if (!(pc.cH >= 0)) return false; pc.cH += dt;
    if (inp.held('KeyF')) { if (pc.cH > 0.55) { pc.cH = -1; const e = this.stow(a, v); if (e) this.g.hud?.toast(e); } } else { pc.cH = -1; this.g.hud?.toast(`Mantén F para guardar ${this.nameOf(a.carry)}`); } return true;
  }
}
