// Contenedores compartidos: lo que hay en los cuerpos y en el suelo. Una sola copia manda (la del anfitrión, o la única
// que hay en solitario); los invitados tienen un espejo.
//  · El contenido de un cuerpo se genera UNA vez, al morir (en solitario, al registrarlo), con azar propio de ese cuerpo.
//  · Quien mueve un objeto lo ve al momento y manda la diferencia («saco este, meto aquel»). El anfitrión la valida en
//    orden de llegada: si dos cogen lo mismo, se lo queda el primero y al otro se le retira.
//  · Cada caja lleva número de revisión; el resumen periódico (net/state.js) detecta un espejo desfasado y lo repone.
import { RNG } from '../core/util.js';
import { Grid, lootOf, packItem, unpackItem } from './items.js';

const REACH = 4; // m: alcance para tocar una caja, con margen para el retraso de la red
const sig = (it) => JSON.stringify(packItem(it));
export class Loot {
  constructor(g) { this.g = g; this.boxes = new Map(); this.nPile = 0; this.seq = 0; this.nTmp = 0; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  get list() { return [...this.boxes.values()]; }
  make(id, o) { const b = Object.assign({ id, rev: 1, sent: 0, base: new Map(), x: 0, y: 0, title: 'Suelo', kind: 'pile' }, o); this.boxes.set(id, b); this.g.events.emit('box', b); return b; }
  remove(b) { this.boxes.delete(b.id); this.g.events.emit('boxGone', b); }
  stamp(b) { b.base = new Map(b.grid.items.map((it) => [it.uid, sig(it)])); }
  // caja de un cuerpo (milicianos y equipo IA; el equipo de un jugador caído sigue siendo suyo)
  body(a) {
    const id = 'a' + a.id; let b = this.boxes.get(id); if (b || a.alive || a.human || a.team === 2) return b || null; // a los civiles no se les registra
    if (!this.auth || a.bare9) return null; // bare9: ya le arrancaron lo que llevaba y está en el suelo
    const m = this.g.squad.find((q) => q.a === a), rg = new RNG(((this.g.seed >>> 0) ^ Math.imul(a.id, 2654435761)) >>> 0);
    b = this.make(id, { kind: 'body', actor: a, x: a.x, y: a.y, title: m ? 'Equipo de ' + m.name : a.team ? 'Miliciano' : 'Soldado', gun: a.guns[0] && a.guns[0].id, grid: a.inv ? invToGrid(a.inv) : lootOf(a, () => rg.next()) });
    this.stamp(b); this.publish(b); return b;
  }
  // quien se rinde lo suelta todo a sus pies
  shed(a) { if (!this.auth) return null; const rg = new RNG(((this.g.seed >>> 0) ^ Math.imul(a.id, 2654435761)) >>> 0), c = Math.cos(a.aim), s = Math.sin(a.aim), b = this.make('p' + ++this.nPile, { x: a.x + c * 0.8, y: a.y + s * 0.8, grid: lootOf(a, () => rg.next()) }); this.stamp(b); this.publish(b); this.g.audio?.foley('weapondrop', b.x, b.y, 1); return b; }
  // lo que hay para registrar junto a un punto: primero el cuerpo más cercano, si no, un montón con algo dentro
  near(me) {
    const C = this.g.cargo; if (me.veh) { const v = C.reach(me); return v ? C.box(v) : null; }
    let best = null, bd = 1.7; for (const a of this.g.actors) { if (a === me || a.alive || a.human || a.veh || a.gone) continue; const d = Math.hypot(a.x - me.x, a.y - me.y); if (d < bd) { const b = this.body(a); if (b) { bd = d; best = b; } } }
    const v = C.reach(me); if (v) { const [x, y] = C.at(v), d = Math.hypot(x - me.x, y - me.y); if (!best || d < bd) return C.box(v); }
    const k = !best && this.g.saddle && this.g.saddle.reach(me, 1.4); if (k) return this.g.saddle.box(k); return best || this.pileAt(me.x, me.y);
  }
  // todo lo que se puede registrar sin alejarse: cuerpos, lo tirado por el suelo y maleteros, a pocos pasos y con camino libre. En orden de
  // recorrido, cada uno el más cercano al anterior. keep: los que ya estaban en la lista, que conservan su sitio
  around(me, keep = [], R = 5.5) {
    if (me.veh) { const b = this.near(me); return b ? [b] : []; } const g = this.g, W = g.world, ok = (x, y) => { const d = Math.hypot(x - me.x, y - me.y); if (d > R) return false; if (d < 1.2 || W.losHard(me.x, me.y, 0.6, x, y, 0.6)) return true; const n = W.nearestNav(x, y, 1.4), s = W.nearestNav(me.x, me.y, 1.4); if (n < 0 || s < 0) return false; const P = W.findPath(...W.navXY(s), ...W.navXY(n)); if (!P) return false; let L = 0, q = [me.x, me.y]; for (const p of P) { L += Math.hypot(p[0] - q[0], p[1] - q[1]); q = p; } return L < R * 1.6; };
    const L = []; for (const a of g.actors) { if (a === me || a.alive || a.human || a.veh || a.gone || a.asleep || a.team === 2 || Math.abs(a.x - me.x) > R || Math.abs(a.y - me.y) > R || !ok(a.x, a.y)) continue; const b = this.body(a); if (b) L.push(b); }
    for (const b of this.boxes.values()) if (b.kind === 'pile' && b.grid.items.length && ok(b.x, b.y)) L.push(b);
    for (const a of g.actors) if (a.k9 && g.saddle.can(a, me)) { const b = g.saddle.box(a); if (b) L.push(b); }
    for (const v of g.vehicles.list) { if (Math.abs(v.x - me.x) > R + 3 || Math.abs(v.y - me.y) > R + 3 || !g.cargo.can(v, me)) continue; const [x, y] = g.cargo.stand(v); if (ok(x, y)) { const b = g.cargo.box(v); if (b) L.push(b); } }
    const out = keep.filter((b) => L.includes(b)), left = L.filter((b) => !out.includes(b)); let q = out[out.length - 1] || me; while (left.length) { left.sort((p, r) => Math.hypot(p.x - q.x, p.y - q.y) - Math.hypot(r.x - q.x, r.y - q.y)); q = left.shift(); out.push(q); } return out;
  }
  // el cuerpo de alguien que va en un vehículo se mueve con él
  move(a) { const b = this.boxes.get('a' + a.id); if (b) { b.x = a.x; b.y = a.y; } }
  pileAt(x, y, r = 1.4) { for (const b of this.boxes.values()) if (b.kind === 'pile' && b.grid.items.length && Math.hypot(b.x - x, b.y - y) < r) return b; return null; }
  // ---------- soltar al suelo
  drop(x, y, it) {
    for (const b of this.boxes.values()) if (b.kind === 'pile' && Math.hypot(b.x - x, b.y - y) < 1.2 && b.grid.add(it)) { this.commit(b); this.sound(x, y); return b; }
    this.sound(x, y);
    if (this.auth) { const b = this.make('p' + ++this.nPile, { x, y, grid: new Grid(8, 8, 'Suelo') }); b.grid.add(it); this.stamp(b); this.publish(b); return b; }
    // invitado: montón provisional hasta que el anfitrión le ponga número
    const tid = 't' + this.g.net.me + '_' + ++this.nTmp, b = this.make(tid, { x, y, tmp: true, grid: new Grid(8, 8, 'Suelo') }); b.grid.add(it); this.stamp(b);
    this.g.net.toHost({ t: 'drop', tid, x: +x.toFixed(2), y: +y.toFixed(2), it: packItem(it), by: this.g.player.a.id }); return b;
  }
  sound(x, y) { this.g.audio?.foley('gear', x, y, 0.5); }
  // ---------- tras mover objetos: se compara con lo último acordado y se comunica la diferencia
  commit(b) {
    if (!b) return; while (b.merged) b = b.merged; const ops = [], cur = new Map(b.grid.items.map((it) => [it.uid, it]));
    for (const uid of b.base.keys()) if (!cur.has(uid)) ops.push({ o: 'take', uid });
    for (const [uid, it] of cur) { const s = b.base.get(uid); if (s === undefined) ops.push({ o: 'put', it: packItem(it) }); else if (s !== sig(it)) ops.push({ o: 'set', it: packItem(it) }); }
    if (!ops.length || b.tmp) return; // un montón provisional se pone al día cuando recibe su número
    this.stamp(b); if (this.auth) { b.rev++; this.publish(b); } else this.request(b, ops);
  }
  request(b, ops) { b.sent = ++this.seq; this.g.net.toHost({ t: 'loot', box: b.id, seq: b.sent, by: this.g.player.a.id, ops }); }
  publish(b) { this.g.net?.sendBox(b); this.g.events.emit('boxChanged', b); }
  // ---------- anfitrión: petición de un invitado. Devuelve los números de lo que no ha podido coger y los objetos que se
  // le devuelven. denied: lo que se le ha negado y aún no puede dejar en otro sitio (sería una copia)
  apply(by, m, denied) {
    const b = this.boxes.get(m.box), no = [], back = [], ok = b && by && by.alive && Math.hypot(b.x - by.x, b.y - by.y) <= REACH;
    for (const op of m.ops) {
      if (op.o === 'take') { const it = ok && b.grid.items.find((q) => q.uid === op.uid); if (it) { b.grid.remove(it); denied.delete(op.uid); } else { no.push(op.uid); denied.add(op.uid); } }
      else if (op.o === 'put') { const it = unpackItem(op.it); if (!it || denied.has(it.uid) || this.has(it.uid)) continue; if (!ok) back.push(op.it); else if (!b.grid.place(it, it.x, it.y, it.rot) && !b.grid.add(it)) this.drop(b.x, b.y, it); }
      else if (op.o === 'set' && ok) { const it = b.grid.items.find((q) => q.uid === op.it.u), n = it && unpackItem(op.it); if (n && n.def.id === it.def.id) { b.grid.remove(it); if (!b.grid.place(n, n.x, n.y, n.rot)) b.grid.place(it, it.x, it.y, it.rot); } }
    }
    if (b) { b.rev++; this.stamp(b); this.publish(b); } return { no, back };
  }
  has(uid) { for (const b of this.boxes.values()) if (b.grid.items.some((q) => q.uid === uid)) return true; return false; }
  // ---------- invitado: lo que el anfitrión no ha aceptado sale de su inventario; lo que no pudo dejar, vuelve
  denied(m) {
    const a = this.g.player.a, inv = a.inv; if (!inv) return;
    for (const uid of m.no) { for (const k in inv.slots) if (inv.slots[k] && inv.slots[k].uid === uid) inv.slots[k] = null; const it = inv.all().find((q) => q.uid === uid); if (it && it.parent) it.parent.remove(it); }
    for (const o of m.back) { const it = unpackItem(o); if (it && !inv.add(it)) this.drop(a.x, a.y, it); }
    a.gunsFromInv(); a.syncMags(); if (m.no.length) this.g.hud?.toast('Otro jugador se lo ha llevado antes'); this.g.events.emit('boxChanged', this.boxes.get(m.box));
  }
  // ---------- invitado: contenido que manda el anfitrión
  receive(m) {
    let b = this.boxes.get(m.id);
    if (!b) { b = this.make(m.id, { kind: m.k, title: m.ti, x: m.x, y: m.y, grid: new Grid(m.w, m.h, m.ti) }); b.grid.big = m.k === 'cargo' ? 1 : 0; if (m.k === 'body') { b.actor = this.g.net.byId.get(+m.id.slice(1)); b.gun = b.actor && b.actor.guns[0] && b.actor.guns[0].id; } if (m.k === 'dog' || m.k === 'mouth') b.dog = this.g.net.byId.get(+m.id.slice(1)) || null; if (m.k === 'cargo') b.veh = this.g.vehicles.get(+m.id.slice(1)); }
    if (m.ack !== undefined && b.sent > m.ack) return; // aún no incluye lo último que he pedido: llegará otro que sí
    const old = new Map(b.grid.items.map((it) => [it.uid, it])); b.grid.items = [];
    for (const o of m.items) { const p = old.get(o.u), it = p && sig(p) === JSON.stringify(o) ? p : unpackItem(o); if (!it) continue; b.grid.items.push(it); it.parent = b.grid; }
    b.rev = m.rev; this.stamp(b); this.g.events.emit('boxChanged', b);
  }
  // el montón provisional recibe su número (o resulta que cayó en uno que ya existía)
  bind(tid, id) {
    const t = this.boxes.get(tid); if (!t) return; this.boxes.delete(tid); const b = this.boxes.get(id);
    if (!b) { t.id = id; t.tmp = false; this.boxes.set(id, t); this.commit(t); return; }
    const ops = []; const cur = new Set(t.grid.items.map((i) => i.uid)); for (const uid of t.base.keys()) if (!cur.has(uid)) ops.push({ o: 'take', uid }); for (const it of t.grid.items) if (!t.base.has(it.uid)) ops.push({ o: 'put', it: packItem(it) });
    t.merged = b; if (ops.length) this.request(b, ops); this.g.events.emit('boxGone', t);
  }
}
// el equipo de un compañero caído pasa a una sola rejilla grande para registrarlo
function invToGrid(inv) { const g = new Grid(10, 10, 'Equipo'); for (const k in inv.slots) if (inv.slots[k] && k !== 'helmet' && k !== 'armor') { const it = inv.slots[k]; it.rot = false; g.add(it); } for (const gr of [inv.rig, inv.pockets]) for (const it of gr.items.slice()) { gr.remove(it); g.add(it); } return g; }
