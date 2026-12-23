// Menú de órdenes: el mismo en el campo (tecla º, sobre lo que se apunta) y en el mapa (clic en un sitio). Enseña solo lo que se
// puede mandar ahí y ahora, a todo el equipo o a quien se elija. Las órdenes salen por game.giveOrder, igual que las de una tecla.
import { h, add, icon } from './kit.js';
import { clearRoute } from '../sim/ai.js';
import { ROLES } from '../sim/items.js';
import { carOK, carFor, gunsFor } from '../sim/game.js';
import { gunName } from '../sim/emplacements.js';
import { SHELL, KINDS } from '../sim/fires.js';
import { metros } from './tacmap.js';
import { ask, manName, unitName, CALL } from '../war/allies.js';
export const ORDER_NAME = { follow: 'Seguirte', regroup: 'Reagruparse', hold: 'Mantener', move: 'Ir hasta un punto', defend: 'Defender', suppress: 'Suprimir', clear: 'Limpiar', mount: 'A bordo', drive: 'Conducir', mortar: 'Servir el mortero', gun: 'En la ametralladora', convoy: 'Seguirte en vehículo', route: 'Recorrer la ruta' };
// tubos que le quedan: en un invitado, lo que se sepa de él por su rol
const tubos = (a) => (a.remote ? (a.role === 'at' ? 1 : 0) : a.tubes);
// qué se puede mandar en (x, y). car: vehículo señalado · sq: quienes la reciben
export function ordersAt(g, x, y, car, sq) {
  const P = g.player.a, V = g.vehicles, up = sq.filter((m) => m.a.veh), v = car && carOK(g, car) ? car : carFor(g, sq, P.x, P.y), drv = v && !(v.driver && v.driver.alive && v.driver.human), W = g.world, here = [], team = [], ops = g.warView && g.warView.o, T = g.tac && g.tac.rt, nm = v && v.def.name.replace(/ · .*/, '');
  const caza = car && !car.dead && !carOK(g, car) && car.seats.some((o) => o && o.alive && o.team === 1); if (car && !car.dead && sq.some((m) => tubos(m.a) > 0) && (caza || !car.seats.some((o) => o && o.alive))) here.push({ t: 'at', n: caza ? 'Destruid ese vehículo' : 'Destruid este vehículo con AT4', s: 'AT4', i: 'destruir', v: car.id });
  if (car && carOK(g, car) && sq.some((m) => m.a.veh !== car)) here.push({ t: 'mount', n: 'Subid a este vehículo', i: 'mp', v: car.id });
  if (g.terr && v && drv) here.push({ t: 'drive', n: 'Conducid hasta aquí', s: nm, i: 'convoy', v: v.id });
  here.push({ t: 'move', n: up.length && drv && g.terr ? 'Moveos hasta aquí' : 'Id a pie hasta aquí', i: 'ruta', out: up.length > 0 }); here.push({ t: 'defend', n: 'Defended esta posición', i: 'defensa' });
  if (Math.hypot(x - P.x, y - P.y) < 260) here.push({ t: 'suppress', n: 'Suprimid este punto', i: 'destruir' }); if (W.loadedAt(x, y) && clearRoute(g, x, y, P.x, P.y)) here.push({ t: 'clear', n: 'Limpiad este edificio', i: 'recon' });
  if (ops) here.push({ t: 'support', n: 'Pedir refuerzos aquí', i: 'info' });
  team.push({ t: 'follow', n: 'Seguidme', i: 'route' }); if (g.terr && v && drv && P.veh !== v) team.push({ t: 'convoy', n: 'Seguidme con el vehículo', s: nm, i: 'convoy', v: v.id }); team.push({ t: 'hold', n: up.length ? 'Alto ahí' : 'Mantened la posición', i: 'stop' }); if (up.length) team.push({ t: 'dismount', n: 'Bajad del vehículo', i: 'dep' });
  { const M = g.fires && g.fires.tubes.filter((q) => !q.dead && !q.side && (!q.user || !q.user.alive)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (M && sq.some((m) => !m.a.downed)) team.push({ t: 'mortar', n: 'Que uno sirva el mortero', s: metros(Math.hypot(M.x - P.x, M.y - P.y)), i: 'mortero', v: M.id }); }
  // ametralladoras libres: la que se señala, en este punto; si no, las dos más cercanas
  { const one = sq.length === 1 ? (g.squad.find((m) => m === sq[0]) || {}).name : 'uno', L = gunsFor(g, x, y, car, sq), row = (q) => ({ t: 'gun', n: `Que ${one} use ${gunName(q.M)}`, s: metros(q.d), i: 'ars', v: q.M.id });
    here.unshift(...L.here.map(row)); team.push(...L.near.map(row)); }
  if (T && T.length > 1) team.push({ t: 'route', n: 'Recorred la ruta trazada', i: 'route', v: up.length && drv ? v.id : undefined }, { t: 'patrol', n: 'Patrullad la ruta trazada', i: 'undo', v: up.length && drv ? v.id : undefined });
  if (ops && ops.e) team.push({ t: g.terr && up.length && drv ? 'drive' : 'move', n: 'Id a la extracción', i: 'camp', at: [ops.e.x, ops.e.y], v: up.length && drv ? v.id : undefined }); const roe = sq[0] && sq[0].roe; team.push({ t: 'roe', n: roe === 'free' ? 'Alto el fuego' : 'Fuego libre', i: 'ops' }); if (g.lead.options(P).length) team.push({ t: 'ceder', n: 'Ceder el mando…', i: 'mp' });
  return { here, team };
}
export class OrderMenu {
  constructor(g) {
    this.g = g; this.el = h('div#ordM', { hidden: true, role: 'menu', 'aria-label': 'Órdenes al equipo' }); document.body.append(this.el); this.open = false;
    for (const t of ['mousedown', 'pointerdown', 'wheel', 'contextmenu']) this.el.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); });
    // un clic fuera lo cierra y no dispara; los números eligen
    this.off = (e) => { if (!this.open || this.el.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); this.hide(); }; addEventListener('mousedown', this.off, true); addEventListener('pointerdown', this.off, true);
    this.key = (e) => { if (!this.open) return; const d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (d) { const b = this.list[+d[1] - 1]; e.preventDefault(); e.stopImmediatePropagation(); if (b && !e.repeat) this.give(b); } else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.hide(); } }; addEventListener('keydown', this.key, true);
  }
  destroy() { removeEventListener('mousedown', this.off, true); removeEventListener('pointerdown', this.off, true); removeEventListener('keydown', this.key, true); this.el.remove(); }
  squad() { return this.g.squad.filter((m) => m.a.alive); }
  // sx, sy: dónde se abre en la pantalla · x, y: el punto del mundo · car: vehículo señalado
  // unidades propias a las que se puede mandar desde aquí: las que siguen, la señalada y las que estén cerca (tres como mucho)
  units() { const g = this.g, V = g.warView, P = g.player.a; if (!V || !V.u) return []; const t = (g.troops || []).filter((q) => q.a.alive && !q.a.asleep && Math.hypot(q.a.x - this.at.x, q.a.y - this.at.y) < 1.8)[0], pick = this.pick || (t && (V.u.find((u) => u.n === (t.a.sp && t.a.sp.sq)) || {}).id); return V.u.filter((u) => u.c > 0).map((u) => [u, (u.id === pick ? -1e6 : 0) + (u.f ? -1e5 : 0) + Math.hypot(u.x - P.x, u.y - P.y)]).filter((q) => q[1] < 180).sort((a, b) => a[1] - b[1]).slice(0, 3).map((q) => q[0]); }
  show(sx, sy, x, y, car, map, unit) { this.pick = unit || 0; this.unit = unit || 0; this.ced = false; this.at = { x, y }; const sq = this.squad(); if (!unit && !map) { const U = this.units()[0]; if (U && (this.g.troops || []).some((q) => q.a.alive && !q.a.asleep && q.a.sp && q.a.sp.sq === U.n && Math.hypot(q.a.x - x, q.a.y - y) < 1.8)) this.unit = U.id; } if (!sq.length && !this.unit && !this.recruits().length && !this.g.lead.options(this.g.player.a).length) { this.g.hud.toast('No queda nadie del equipo a quien mandar'); return; } this.at = { x, y }; this.car = car || null; this.map = map; this.pos = [sx, sy]; this.who = new Set(sq.map((m) => m.a.id)); this.open = true; document.body.classList.add('ordering'); this.render(); this.el.hidden = false; this.place(); }
  hide() { if (!this.open) return; this.open = false; this.el.hidden = true; document.body.classList.remove('ordering'); this.map && this.map.paint(); }
  place() { const r = this.el.getBoundingClientRect(), [x, y] = this.pos; this.el.style.left = Math.max(8, x + 14 + r.width > innerWidth - 8 ? x - 14 - r.width : x + 14) + 'px'; this.el.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, y - 30)) + 'px'; }
  // el mando: a quién cedérselo, o quién lo tiene y cómo recuperarlo
  renderLead() {
    const g = this.g, P = g.player.a, Q = g.lead, mine = Q.can(P), row = (o, k) => h('button.oI', { type: 'button', role: 'menuitem', data: { o: o.t }, onclick: () => this.give(o) }, h('kbd', k < 10 ? String(k) : ''), icon(o.i), h('span', o.n), o.s ? h('small', o.s) : null), L = Q.options(P).map((q) => ({ t: 'lead', id: q.id, n: q.n, s: q.h ? 'jugador' : ROLES[q.role] ? ROLES[q.role].name : '', i: q.h ? 'mp' : 'ops' })), can = mine || !!Q.npc, take = { t: 'lead', id: P.id, n: 'Tomar el mando', i: 'defensa' };
    this.el.innerHTML = ''; if (mine) { this.list = L; add(this.el, h('div.oH', 'Ceder el mando a', h('small', 'lo recuperas aquí')), L.map((o, k) => row(o, k + 1)), h('button.oI', { type: 'button', onclick: () => { this.ced = false; this.render(); this.place(); } }, h('kbd', ''), icon('undo'), h('span', 'Volver'))); return; }
    this.list = can ? [take, ...L] : []; add(this.el, h('div.oH', `Manda ${Q.name()}`, h('small', Q.txt)), can ? [row(take, 1), L.length ? h('div.oH', 'Pasárselo a') : null, L.map((o, k) => row(o, k + 2))] : h('p.oP', `Las órdenes las da ${Q.name()}. Solo él puede ceder el mando.`));
  }
  render() {
    if (this.ced || !this.g.lead.can(this.g.player.a)) { this.renderLead(); return; } if (this.unit) { this.renderUnit(); return; } const g = this.g, U = this.units(), all = this.squad(), sq = all.filter((m) => this.who.has(m.a.id)), P = g.player.a, { here, team } = ordersAt(g, this.at.x, this.at.y, this.car, sq); this.list = []; this.el.innerHTML = ''; let n = 0; const every = sq.length === all.length;
    const row = (o) => { const k = ++n; return h('button.oI', { type: 'button', role: 'menuitem', data: { o: o.t }, onclick: () => this.give(o) }, h('kbd', k < 10 ? String(k) : ''), icon(o.i), h('span', o.n), o.s ? h('small', o.s) : null); };
    add(this.el, h('div.oW', { role: 'group', 'aria-label': 'Quién la recibe' }, h('button', { type: 'button', className: every ? 'on' : '', onclick: () => { this.who = new Set(all.map((m) => m.a.id)); this.render(); } }, 'Todos'), all.map((m) => h('button', { type: 'button', className: !every && this.who.has(m.a.id) ? 'on' : '', onclick: () => { const id = m.a.id; if (every) this.who = new Set([id]); else { this.who.has(id) ? this.who.delete(id) : this.who.add(id); if (!this.who.size) this.who = new Set(all.map((q) => q.a.id)); } this.render(); this.place(); } }, m.name))), this.tabs(U),
      (() => { const R = this.recruits(); if (!R.length) return null; this.list.push(...R); return [h('div.oH', 'Reclutar'), R.map(row)]; })(), h('div.oH', this.car ? this.car.def.name.replace(' · ', ', ') : 'En este punto', h('small', 'a ' + metros(Math.hypot(this.at.x - P.x, this.at.y - P.y)))), (this.list.push(...here, ...team), here.map(row)), this.fires(), h('div.oH', every ? 'Equipo' : sq.map((m) => m.name).join(' y ')), team.map(row), sq.length === 1 && sq[0].a.rec ? row({ t: 'fuera', n: `Vuelve con ${sq[0].a.rec.un}`, i: 'undo', id: sq[0].a.id }) : null); if (sq.length === 1 && sq[0].a.rec) this.list.push({ t: 'fuera', id: sq[0].a.id });
  }
  // soldados de otras unidades a los que se puede llamar: el señalado, o los más cercanos al operador
  recruits() { const g = this.g, P = g.player.a; if (!g.troops || this.map || P.veh) return []; const L = g.troops.map((t) => t.a).filter((o) => o.alive && !o.downed && !o.gone && !o.asleep && !o.captive && !(o.veh && o.veh.speed > 1) && !o.trans && Math.hypot(o.x - P.x, o.y - P.y) < CALL).map((o) => [o, Math.hypot(o.x - this.at.x, o.y - this.at.y)]).sort((p, q) => p[1] - q[1]).slice(0, 2); return L.map(([o]) => ({ t: 'rec', id: o.id, n: `Recluta a ${manName(g, o)}`, s: unitName(o.sp && o.sp.sq), i: 'plus' })); }
  // segunda fila de pestañas: otras unidades
  tabs(U) { return U.length ? h('div.oW.oU', { role: 'group', 'aria-label': 'Otras unidades' }, U.map((u) => h('button', { type: 'button', className: this.unit === u.id ? 'on' : '', data: { u: u.id }, onclick: () => { this.unit = this.unit === u.id ? 0 : u.id; this.render(); this.place(); } }, u.n))) : null; }
  renderUnit() {
    const g = this.g, U = this.units(), u = U.find((q) => q.id === this.unit), P = g.player.a; if (!u) { this.unit = 0; if (this.squad().length) this.render(); else this.hide(); return; } let n = 0; const row = (o) => { const k = ++n; return h('button.oI', { type: 'button', role: 'menuitem', data: { o: o.t }, onclick: () => this.give(o) }, h('kbd', String(k)), icon(o.i), h('span', o.n), o.s ? h('small', o.s) : null); }, L = (this.list = [u.f ? { t: 'u', o: 'libre', n: 'Volved a lo vuestro', i: 'undo' } : { t: 'u', o: 'seguir', n: 'Seguidnos', s: 'a ' + metros(Math.hypot(u.x - P.x, u.y - P.y)), i: 'route' }, { t: 'u', o: 'ir', n: 'Id a este punto y mantenedlo', i: 'ruta' }, { t: 'u', o: 'asaltar', n: 'Asaltad este punto', i: 'destruir' }]);
    this.el.innerHTML = ''; add(this.el, h('div.oW', h('button', { type: 'button', onclick: () => { this.unit = 0; if (this.squad().length) this.render(); this.place(); } }, 'Halcón')), this.tabs(U), h('div.oH', u.n, h('small', `${u.c} ${u.c === 1 ? 'hombre' : 'hombres'}${u.v ? ', en vehículos' : ', a pie'}${u.f ? ', os sigue' : u.g === 'fight' ? ', en combate' : ''}`)), L.map(row));
  }
  // fuego de mortero: tres botones con lo que queda de cada granada y lo que tardaría en caer
  fires() {
    const F = this.g.fires, { x, y } = this.at; if (!F || (!F.base && !F.tubes.length)) return null; const E = KINDS.map((k) => [k, F.eta(x, y, k)]), t = E.map((q) => q[1]).find(Boolean); if (!t) return h('div.oH', 'Mortero', h('small', 'sin alcance o sin granadas'));
    return h('div', h('div.oH', 'Mortero', h('small', `${t.base ? 'de la base' : 'del equipo'}, ${t.t} s`)), h('div.oF', { role: 'group', 'aria-label': 'Fuego de mortero en este punto' }, E.map(([k, e]) => h('button', { type: 'button', data: { f: k }, disabled: !e, onclick: () => { this.g.askFire(x, y, k); this.hide(); } }, icon(k === 'he' ? 'destruir' : k === 'smk' ? 'humo' : 'bengala'), h('span', SHELL[k].n), h('small', e ? `${e.n} de ${e.left}` : 'no quedan')))));
  }
  give(o) { if (o.t === 'ceder') { this.ced = true; this.render(); this.place(); return; } if (o.t === 'lead') { this.g.askLead(o.id); this.hide(); return; } const g = this.g, [x, y] = o.at || [this.at.x, this.at.y], all = this.squad(), who = this.who.size < all.length ? [...this.who] : undefined; if (o.t === 'u') ask(g, { k: 'u', id: this.unit, o: o.o, x: Math.round(x), y: Math.round(y) }); else if (o.t === 'rec') ask(g, { k: 'rec', id: o.id }); else if (o.t === 'fuera') ask(g, { k: 'fuera', id: o.id }); else if (o.t === 'support') g.askSupport(x, y); else if (!g.giveOrder(o.t, x, y, { v: o.v, who, map: !!this.map })) return; this.hide(); }
}
