// Mapa de la partida (M): el mapa táctico con lo que se sabe ahora. En un barrio, los contactos son los que se han visto, con su
// antigüedad, y las armas fijas aparecen al localizarlas; en el territorio, la situación que lleva el mando.
import { $, h, add, esc, icon } from './kit.js';
import { arena } from '../core/arena.js';
import { carOK } from '../sim/game.js';
import { WarMap } from './warmap.js';
import { OpBase, Torre } from './pisos.js';
import { TacMap, terrBase, cityBase, MARKS, metros, largo } from './tacmap.js';
export class FieldMap {
  constructor(g) {
    this.g = g; g.tac = g.tac || { mk: [], rt: [] }; this.seen = new Map(); this.guns = new Set(); this.cars = new Set(); this.map = new TacMap({ data: () => this.data(), notes: () => g.tac, pick: (q, x, y) => this.order(q, x, y), changed: () => { this.share(); this.info(true); } }); this.map.live = 1; this.war = null; $('mapSlot').replaceChildren(this.map.el); this.map.pad = () => [this.torre && innerWidth > 860 ? this.torre.el.offsetWidth + 24 : 0, 0, innerWidth > 860 && !this.war ? $('mapInfo').offsetWidth + 14 : 0, this.war ? 0 : 54]; this.cv = this.map.cv; this.cv.id = 'map'; this.leg = 0; this.open = false;
  }
  // lo que hayan visto los nuestros, apuntado aunque el mapa esté cerrado
  watch() {
    const g = this.g, a = g.player.a, ours = (o) => o && o.alive && (o.human || g.squad.some((m) => m.a === o)); for (const v of g.vehicles.list) if (!v.away && !this.cars.has(v) && !v.asleep && !v.def.test && (Math.hypot(v.x - a.x, v.y - a.y) < 45 || v.seats.some(ours))) this.cars.add(v); if (g.warView && !g.warView.city) return; for (const q of g.hostiles) { const o = q.a; if (!o.alive) { if (o._seenDead || o._vis) this.seen.delete(o); continue; } if (o._vis) this.seen.set(o, { x: o.x, y: o.y, t: g.time }); }
    for (const M of g.emplacements || []) if (!this.guns.has(M) && ((M.user && M.user._vis) || Math.hypot(M.x - a.x, M.y - a.y) < 9)) this.guns.add(M);
  }
  // en Karzhán el mapa es también el mando
  mando() { const V = this.g.warView; if (!this.war && V && V.lib) { this.war = new WarMap(this.g, this); this.map.mute = 1; $('mapInfo').hidden = true; } return this.war; }
  shut() { this.g.mapShut && this.g.mapShut(); }
  data() { return Object.assign(this.data1(), { fires: this.g.hud && this.g.hud.mort ? this.g.hud.mort.map() : null, zeus: this.g.zeus ? this.g.zeus.tasks.concat(this.g.zeus.marks) : null }); }
  data1() {
    const g = this.g, a = g.player.a, V = g.warView, o = V && V.o, mates = (g.mates || g.squad).filter((m) => m.a.alive).map((m) => ({ x: m.a.x, y: m.a.y, h: m.human, n: m.human || this.map.zoom > (V && V.lib ? 16 : 2.2) ? m.name : '' })), me = { x: a.x, y: a.y, aim: a.aim }, cars = [...this.cars].filter((v) => carOK(g, v)).map((v) => ({ x: v.x, y: v.y, h: v.h, n: v.def.name.replace(' · ', ', '), id: v.id, in: v.seats.filter((q) => q && q.alive).length, of: v.seats.length })), goals = this.goals(), pin = g.orderMenu && g.orderMenu.open && g.orderMenu.map ? g.orderMenu.at : null;
    if (V && V.lib) return { V, op: { z: null, m: o.m.filter((q) => q.k !== 'vivos' && !(V.fr && !V.fr.ph && q.k === 'scan')).map((q) => (V.fr && V.fr.ph === 1 && q.k === 'take' ? Object.assign({}, q, { n: '' }) : q)), s: [] }, exit: null, me, mates, cars, goals, pin, extra: this.war ? (...z) => this.war.draw(...z) : null };
    if (V && !V.city) return { V, op: o ? { z: o.ty === 'libre' ? null : o.z, m: o.m, s: o.s, path: o.path } : null, exit: V.lib ? null : o && o.e, rv: o && o.rv, me, mates, cars, goals, pin };
    return { op: o ? { z: o.z, m: o.m, s: o.s, path: null } : null, exit: o && o.e, me, mates, cars, goals, pin, contacts: [...this.seen.values()].map((c) => ({ x: c.x, y: c.y, a: g.time - c.t })), guns: [...this.guns].map((M) => ({ x: M.x, y: M.y, a: M.dir + M.arc[0], b: M.dir + M.arc[1], n: M.kind === 'dshk' ? 'DShK' : 'PKM en trípode' })) };
  }
  // clic en el mapa: órdenes para ese sitio
  order(q, x, y) { if (this.war && !this.g.player.a.mort && this.war.click(x, y)) { this.map.paint(); return; } if (this.g.player.a.mort) { this.g.fires.shot(this.g.player.a, x, y); this.map.paint(); return; } this.used = 1; const g = this.g, M = this.map, c = M.cv.getBoundingClientRect(), k = M.cv.width / c.width, v = q && q.t === 'car' ? g.vehicles.get(q.d.id) : null; if (v) { x = v.x; y = v.y; } else if (q && q.t === 'mark') { x = q.d.x; y = q.d.y; } g.orderMenu.show(c.left + (M.ox + x * M.s) / k, c.top + (M.oy + y * M.s) / k, x, y, v, M, q && q.t === 'own' && q.d.c > 0 ? q.d.id : 0); M.paint(); }
  // a dónde va cada uno según su orden: la ruta de verdad si se conoce (en quien lleva la partida), o la línea recta
  goals() { const g = this.g, out = [], used = new Set(); for (const m of g.squad) { const a = m.a, O = m.order, v = a.veh; if (!a.alive || !O || (v && used.has(v))) continue; if (v && v.pilot && v.pilot.L) { used.add(v); out.push([[v.x, v.y], ...v.pilot.L.slice(v.pilot.i)]); } else if (O.type === 'route' && O.pts) out.push([[a.x, a.y], ...O.pts.slice(O.i)]); else if ((O.type === 'move' || O.type === 'drive') && O.x !== undefined && Math.hypot(O.x - a.x, O.y - a.y) > 4) { if (v) used.add(v); out.push([[a.x, a.y], [O.x, O.y]]); } } return out; }
  show(v) {
    const g = this.g; if (v !== this.open) { this.open = v; $('mapov').hidden = !v; document.body.classList.toggle('mapping', v); if (v) { $('mapov').classList.toggle('war', !!g.warView && !g.warView.city); if (g.floors) this.piso(g.floors.lv(g.player.a), 1); else if (!this.map.base) this.map.setBase(g.terr ? terrBase(g.terr) : cityBase(g.world, g.D, 'g' + (g.D.name || '') + (g.seed || ''))); if (!this.placed) { this.placed = true; if (g.terr) { const C = g.terr.kz && g.warView && g.warView.fr && g.terr.secs[g.warView.fr.id - 1], a = g.player.a, d = C ? Math.hypot(C.x - a.x, C.y - a.y) : 1e9; if (d < 4200) this.map.center((C.x + a.x) / 2, (C.y + a.y) / 2, Math.max(3, Math.min(8, 8600 / (d + 500)))); else this.map.center(a.x, a.y, g.terr.kz ? 5 : 1.6); } } const W = this.mando(); if (W) { W.show(this.cat); this.cat = ''; } this.info(true); this.map.paint(); this.t = performance.now(); } else if (this.war) this.war.close(); return; }
    if (!v) return; const n = performance.now(); if (this.war) this.war.update(); if (n - this.t < (this.war ? 32 : 110)) return; this.t = n; if (this.torre) this.torre.update(this.g.floors.lv(this.g.player.a), this.opb.lv); this.map.paint(); if (!this.war) this.info();
  }
  // una planta cada vez. Al abrir, la tuya; con la torre o Re Pág y Av Pág, las demás
  piso(lv, abre) {
    const g = this.g, M = this.map; if (!this.torre) { this.opb = new OpBase(g); this.torre = new Torre(g, '.gr', (l) => this.piso(l)); M.el.append(this.torre.el); M.setBase(this.opb); addEventListener('keydown', (this.tk = (e) => { if (!this.open || this.g !== g || !/^Page(Up|Down)$/.test(e.code)) return; e.preventDefault(); const L = this.torre.F.map((f) => f.lv), i = L.indexOf(this.opb.lv) + (e.code === 'PageUp' ? -1 : 1); if (L[i] !== undefined) this.piso(L[i]); })); arena.add(() => removeEventListener('keydown', this.tk)); }
    if (this.opb.lv !== lv || abre) { this.opb.set(lv); M.fit(); } this.torre.update(g.floors.lv(g.player.a), lv);
  }
  info(force) {
    const g = this.g, V = g.warView, o = V && V.o, N = g.tac, key = JSON.stringify([g.zeus && g.zeus.ver, V && V.res, o && o.mn, V && V.rd, o && o.c, N.mk.length, N.rt.length, g.squad.map((m) => (m.a.alive ? m.status : 0)), o && [...o.m, ...o.s].map((q) => q.s)]); if (!force && key === this.key) return; this.key = key; const I = $('mapInfo'); I.innerHTML = '';
    add(I, h('h3', o ? o.n : g.D.name)); { const ZT = (g.zeus && g.zeus.tasks) || []; if (ZT.length) add(I, h('ul.obs', ZT.map((q) => h('li' + (q.s === 1 ? '.ok' : q.s === 2 ? '.bad' : ''), q.n)))); } if (o) { add(I, h('ul.obs', [...o.m.map((q) => [q, '']), ...o.s.map((q) => [q, '.sec'])].map(([q, c]) => h('li' + c + (q.s === 1 ? '.ok' : q.s === 2 ? '.bad' : ''), q.t)))); if (V.lib) void 0; else if (o.c) add(I, h('p', `${o.c} cargas de demolición`)); if (V.rd < 1) add(I, h('p', 'La milicia está sin radio')); if (o.msg.length) add(I, h('div.sh', 'Avisos'), o.msg.slice(-3).reverse().map((m) => h('p', m.t))); }
    else add(I, h('p', this.seen.size ? `${this.seen.size} hostiles a la vista` : 'Ningún hostil localizado'));
    const T = g.squad.filter((m) => m.a.alive); if (T.length) add(I, h('ul.sqs', T.map((m) => h('li', h('b', m.name), h('span', m.status || ''))))); if (N.rt.length > 1) add(I, h('p', `Tu ruta: ${metros(largo(N.rt))}`));
    if (N.mk.length) add(I, h('ul', N.mk.map((m, i) => h('li', (MARKS.find((q) => q[0] === m.k) || MARKS[0])[1], h('span', metros(Math.hypot(m.x - g.player.a.x, m.y - g.player.a.y))), h('button', { type: 'button', ariaLabel: 'Quitar marcador', onclick: () => { N.mk.splice(i, 1); this.map.note(); } }, icon('del'))))));
    if (!this.used) add(I, h('p.lo', 'Pulsa en el mapa para dar una orden.'));
  }
  share() { const n = this.g.net; if (n) n.shareTac && n.shareTac(this.g.tac); }
  // plan que llega de otro jugador
  got(d) { const ok = (v) => Number.isFinite(v), T = this.g.tac; T.mk = (d.mk || []).filter((m) => ok(m.x) && ok(m.y)).slice(0, 12); T.rt = (d.rt || []).filter((p) => Array.isArray(p) && ok(p[0]) && ok(p[1])).slice(0, 60); this.map.paint(); if (this.open) this.info(true); }
}
