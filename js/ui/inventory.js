// Inventario en rejilla (estilo Tarkov): ranuras de equipo, portaplacas, bolsillos, mochila y un
// contenedor externo (cuerpo registrado o suelo). Arrastrar y soltar con vista previa de encaje,
// R gira el objeto mientras se arrastra, doble clic lo pasa de un contenedor a otro, clic derecho
// abre las acciones. Los iconos se dibujan por código, a la escala de la rejilla.
import { AMMO, CAL, AMMO_DEF } from '../sim/weapons.js';
import { ITEMS, Grid, mkItem, iw, ih, itemKg, MAGITEM } from '../sim/items.js';
const $ = (id) => document.getElementById(id);
export const CELL = 46;

// ---------------------------------------------------------------- iconos (dibujados en ui/icons.js)
import { drawItem, drawGunIcon } from './icons.js';
export { drawGunIcon };
export function drawIcon(x, it, W, H) { drawItem(x, it, W, H); }

// ---------------------------------------------------------------- interfaz
export class InventoryUI {
  constructor(game) {
    this.g = game; this.open = false; this.loot = null; this.drag = null;
    const root = (this.root = document.createElement('div')); root.id = 'invUI'; root.className = 'ui'; root.hidden = true;
    root.innerHTML = `<div class="uiHead"><b>Inventario</b><span id="invKg"></span><span class="uiHint"><span>Doble clic: pasar de un lado a otro</span><span>Clic derecho: acciones</span><span><kbd>R</kbd>Girar al arrastrar</span><span><kbd>Tab</kbd>Cerrar</span></span></div>
      <div class="invCols"><div class="invCol" id="invEq"></div><div class="invCol" id="invRig"></div><div class="invCol" id="invPack"></div><div class="invCol" id="invLoot"></div></div>
      <div id="invTip" class="invTip" hidden></div><div id="invMenu" class="invMenu" hidden></div>`;
    document.body.appendChild(root);
    root.addEventListener('pointermove', (e) => this.onMove(e)); root.addEventListener('pointerup', (e) => this.onUp(e));
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => { if (!this.open) return; if (e.code === 'KeyR' && this.drag) { const D = this.drag; D.rot = !D.rot; const t = D.gx; D.gx = D.gy; D.gy = t; this.ghost(); this.onMove(this.lastE); } });
    root.addEventListener('pointerdown', (e) => { if (!e.target.closest('.invMenu')) $('invMenu').hidden = true; });
  }
  get inv() { return this.g.player.a.inv; }
  show(loot) { this.loot = loot || null; this.open = true; this.root.hidden = false; document.body.classList.add('ui-open'); this.render(); this.g.audio?.foley('gear', this.g.player.a.x, this.g.player.a.y, 0.6); }
  hide() { this.open = false; this.root.hidden = true; this.drag = null; document.body.classList.remove('ui-open'); this.loot = null; $('invTip').hidden = true; $('invMenu').hidden = true; }
  // ---------- dibujo
  render() {
    const inv = this.inv, a = this.g.player.a;
    { const kg = inv.weight(), f = this.g.player.weightFactor(); $('invKg').innerHTML = `<b>${kg.toFixed(1).replace('.', ',')} kg</b><i class="bar ${f < 0.8 ? 'no' : f < 0.92 ? 'wa' : 'ok'}"><u style="width:${Math.min(100, kg / 45 * 100)}%"></u></i><span>Movilidad ${Math.round(f * 100)} %</span>`; }
    const eq = $('invEq'); eq.innerHTML = '<h5>Equipo</h5>';
    const slotBox = (key, label, w, h) => { const b = document.createElement('div'); b.className = 'slot'; b.dataset.slot = key; b.style.width = w * CELL + 'px'; b.style.height = h * CELL + 'px'; b.innerHTML = `<span class="slotL">${label}${inv.slots[key] ? ' <b>' + inv.slots[key].def.name + '</b>' : ''}</span>`;
      const it = inv.slots[key]; if (it) b.appendChild(this.itemEl(it, w * CELL, h * CELL, true)); eq.appendChild(b); };
    const row = (...els) => { const r = document.createElement('div'); r.className = 'slotRow'; eq.appendChild(r); return r; };
    slotBox('primary', 'Arma principal', 5, 2); slotBox('sidearm', 'Pistola', 3, 1); if (inv.slots.launcher || inv.all().some((i) => i.def.slot === 'launcher')) slotBox('launcher', 'A la espalda (tecla 3)', 5, 1);
    const r = document.createElement('div'); r.className = 'slotRow'; eq.appendChild(r);
    for (const [key, label, w, h] of [['helmet', 'Casco', 2, 2], ['armor', 'Portaplacas', 2, 2], ['pack', 'Mochila', 2, 2]]) { slotBox(key, label, w, h); r.appendChild(eq.lastChild); }
    const gl = a.primary && a.primary.gl; const st = document.createElement('div'); st.className = 'eqStat';
    const H = a.health; st.innerHTML = `<div><span>Placas</span><b>${H.plate > 0 ? Math.round(H.plate) + ' %' : '—'}</b></div><div><span>Casco</span><b>${H.helmet ? 'Sí' : '—'}</b></div>${gl ? `<div><span>40 mm cargado</span><b>${gl.mag + gl.chamber}</b></div>` : ''}`;
    eq.appendChild(st);
    // atajos rápidos: se arrastra un objeto médico o una granada a la casilla (el objeto no se mueve)
    const qs = document.createElement('div'); qs.className = 'quick'; qs.innerHTML = '<h5>Atajos <small>teclas 4 a 7</small></h5>'; const row2 = document.createElement('div'); row2.className = 'slotRow'; qs.appendChild(row2);
    for (let k = 0; k < 4; k++) { const id = inv.quick[k], q = document.createElement('div'); q.className = 'qslot'; q.dataset.q = k; q.title = id ? 'Clic derecho: quitar' : 'Arrastra aquí material médico o una granada';
      q.innerHTML = `<span class="qk">${k + 4}</span>`; if (id) { const c = document.createElement('canvas'); c.width = c.height = 80; c.style.width = c.style.height = '40px'; const x = c.getContext('2d'); x.scale(2, 2); drawIcon(x, { def: ITEMS[id], rot: false }, 40, 40); q.appendChild(c); const n = inv.count((i) => i.def.id === id); q.insertAdjacentHTML('beforeend', `<span class="qn ${n ? '' : 'none'}">${n}</span>`); }
      q.addEventListener('contextmenu', (e) => { e.preventDefault(); inv.quick[k] = null; this.render(); }); row2.appendChild(q); }
    eq.appendChild(qs);
    const gridBlock = (host, title, grid, clear = true) => { if (clear) host.innerHTML = ''; const h = document.createElement('h5'), used = grid.items.reduce((n, i) => n + i.def.w * i.def.h, 0); h.textContent = title; h.insertAdjacentHTML('beforeend', `<small>${used} de ${grid.w * grid.h}</small>`); host.appendChild(h); host.appendChild(this.gridEl(grid)); };
    gridBlock($('invRig'), 'Portaplacas', inv.rig); gridBlock($('invRig'), 'Bolsillos', inv.pockets, false);
    const pk = $('invPack'); pk.innerHTML = ''; if (inv.pack) gridBlock(pk, inv.slots.pack.def.name, inv.pack, false); else pk.innerHTML = '<h5>Sin mochila</h5>';
    const lt = $('invLoot'); lt.innerHTML = '';
    if (this.loot) gridBlock(lt, this.loot.title, this.loot.grid, false); else { lt.innerHTML = '<h5>Suelo</h5><p class="mu">Nada al alcance. Acércate a un cuerpo, una caja o algo caído y vuelve a abrir el inventario.</p>'; }
    const drop = document.createElement('div'); drop.className = 'dropZone'; drop.dataset.drop = '1'; drop.textContent = this.loot ? 'Soltar aquí para tirar al suelo' : 'Arrastra aquí para tirar al suelo'; lt.appendChild(drop);
  }
  gridEl(grid) {
    const el = document.createElement('div'); el.className = 'grid'; el.style.width = grid.w * CELL + 'px'; el.style.height = grid.h * CELL + 'px'; el._grid = grid;
    for (const it of grid.items) { const e = this.itemEl(it, iw(it) * CELL, ih(it) * CELL); e.style.left = it.x * CELL + 'px'; e.style.top = it.y * CELL + 'px'; el.appendChild(e); }
    return el;
  }
  itemEl(it, W, H, inSlot) {
    const e = document.createElement('div'); e.className = 'item k_' + it.def.kind + (inSlot ? ' inslot' : ''); e.style.width = W + 'px'; e.style.height = H + 'px'; e._it = it;
    const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; c.style.width = W + 'px'; c.style.height = H + 'px'; const x = c.getContext('2d'); x.scale(2, 2);
    if (inSlot) { const r = it.rot; it.rot = false; drawIcon(x, it, W, H); it.rot = r; } else drawIcon(x, it, W, H);
    e.appendChild(c); if (!inSlot) { const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = it.def.short || it.def.name; e.appendChild(nm); }
    let badge = ''; if (it.def.kind === 'mag') badge = it.def.cap > 1 ? `${it.ammo && it.ammo !== AMMO_DEF[CAL[it.def.magType]] ? AMMO[it.ammo].short + ' ' : ''}${it.count}/${it.def.cap}` : ''; else if (it.def.kind === 'ammo') badge = `${it.count}`; else if (it.def.kind === 'med' && it.def.uses > 1) badge = `${it.uses}/${it.def.uses}`; else if (it.def.kind === 'weapon') badge = `${it.gun.mag + it.gun.chamber}`;
    if (badge) { const b = document.createElement('span'); b.className = 'bd'; b.textContent = badge; e.appendChild(b); }
    e.addEventListener('pointerdown', (ev) => this.onDown(ev, it, e));
    e.addEventListener('contextmenu', (ev) => { ev.preventDefault(); this.menu(ev, it); });
    e.addEventListener('pointerenter', (ev) => this.tip(ev, it)); e.addEventListener('pointerleave', () => ($('invTip').hidden = true));
    return e;
  }
  tip(ev, it) { if (this.drag) return; const t = $('invTip'), d = it.def; let extra = '';
    if (d.kind === 'mag') extra = `${it.count} / ${d.cap} cartuchos${it.ammo && AMMO[it.ammo] ? ', ' + AMMO[it.ammo].name : ''}`; else if (d.kind === 'ammo') extra = `${it.count} / ${d.cap} cartuchos sueltos, arrástrala sobre un cargador para llenarlo`; else if (d.kind === 'med') extra = `${it.uses} uso${it.uses > 1 ? 's' : ''}, ${d.time.toFixed(1)} s`; else if (d.kind === 'weapon') extra = `${it.gun.w.cal}, ${it.gun.mag + it.gun.chamber} en el arma`; else if (d.kind === 'pack') extra = `Capacidad ${d.grid[0]}×${d.grid[1]}`;
    t.innerHTML = `<b>${d.name}</b><span>${extra}</span>${d.desc ? `<p>${d.desc}</p>` : ''}<i>${itemKg(it).toFixed(2)} kg, ${d.w}×${d.h}</i>`; t.hidden = false; const r = ev.currentTarget.getBoundingClientRect(); t.style.left = Math.min(innerWidth - 280, r.right + 8) + 'px'; t.style.top = Math.max(8, r.top) + 'px'; }
  // ---------- arrastre
  onDown(ev, it, el) {
    if (ev.button !== 0) return; ev.preventDefault(); $('invTip').hidden = true;
    // doble clic (detectado a mano: el primer clic vuelve a pintar la rejilla y el navegador no lo une)
    const now = performance.now(); if (this.lastClick && this.lastClick.it === it && now - this.lastClick.t < 320) { this.lastClick = null; this.quick(it); return; }
    this.lastClick = { it, t: now };
    const r = el.getBoundingClientRect(); this.drag = { it, rot: it.rot, el, gx: (ev.clientX - r.left) / CELL, gy: (ev.clientY - r.top) / CELL, slotSrc: el.classList.contains('inslot') };
    if (this.drag.slotSrc) { this.drag.rot = false; this.drag.gx = Math.min(this.drag.gx, it.def.w - 0.5); this.drag.gy = Math.min(this.drag.gy, it.def.h - 0.5); }
    el.style.opacity = 0.3; this.drag.sx = ev.clientX; this.drag.sy = ev.clientY; this.ghost(); this.onMove(ev);
  }
  ghost() {
    let g = $('invGhost'); if (!g) { g = document.createElement('div'); g.id = 'invGhost'; document.body.appendChild(g); }
    const D = this.drag; if (!D) { g.remove(); return; } const it = D.it, r0 = it.rot; it.rot = D.rot; const W = iw(it) * CELL, H = ih(it) * CELL;
    g.innerHTML = ''; g.style.width = W + 'px'; g.style.height = H + 'px'; const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; c.style.width = W + 'px'; c.style.height = H + 'px'; const x = c.getContext('2d'); x.scale(2, 2); drawIcon(x, it, W, H); g.appendChild(c); it.rot = r0;
  }
  target(e) {
    const D = this.drag; const el = document.elementFromPoint(e.clientX, e.clientY); if (!el) return null;
    const qsl = el.closest('.qslot'); if (qsl) return { quick: +qsl.dataset.q, el: qsl };
    { const ie = el.closest('.item'); if (ie && ie._it !== D.it && D.it.def.kind === 'ammo' && ie._it.def.kind === 'mag') return { fillMag: ie._it }; }
    const slot = el.closest('.slot'); if (slot) return { slot: slot.dataset.slot, el: slot };
    if (el.closest('.dropZone')) return { drop: true };
    const gEl = el.closest('.grid'); if (!gEl) return null; const gr = gEl.getBoundingClientRect(), it = D.it;
    const w = D.rot ? it.def.h : it.def.w, h = D.rot ? it.def.w : it.def.h;
    const x = Math.round((e.clientX - gr.left) / CELL - D.gx), y = Math.round((e.clientY - gr.top) / CELL - D.gy);
    return { grid: gEl._grid, gEl, x, y, w, h, ok: gEl._grid.fits(it, x, y, D.rot) };
  }
  onMove(e) {
    this.lastE = e; const D = this.drag; if (!D || !e) return; $('invTip').hidden = true; const g = $('invGhost'); if (g) { g.style.left = e.clientX - D.gx * CELL + 'px'; g.style.top = e.clientY - D.gy * CELL + 'px'; }
    document.querySelectorAll('.hl').forEach((h) => h.remove()); document.querySelectorAll('.slot.okT,.slot.badT').forEach((s) => s.classList.remove('okT', 'badT'));
    const T = this.target(e); if (!T) return;
    if (T.grid && g) { const r = T.gEl.getBoundingClientRect(); g.style.left = r.left + T.x * CELL + 'px'; g.style.top = r.top + T.y * CELL + 'px'; }
    if (T.grid) { const h = document.createElement('div'); h.className = 'hl ' + (T.ok ? 'ok' : 'bad'); h.style.left = T.x * CELL + 'px'; h.style.top = T.y * CELL + 'px'; h.style.width = T.w * CELL + 'px'; h.style.height = T.h * CELL + 'px'; T.gEl.appendChild(h); }
    else if (T.slot) T.el.classList.add(D.it.def.slot === T.slot ? 'okT' : 'badT');
  }
  onUp(e) {
    const D = this.drag; if (!D) return; const T = this.target(e); this.drag = null; this.ghost(); document.querySelectorAll('.hl').forEach((h) => h.remove());
    if (Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < 5 && D.rot === D.it.rot) { D.el.style.opacity = ''; return; } // clic sin arrastre
    const it = D.it;
    const from = this.where(it);
    if (T && T.fillMag) { const n = this.fillMag(T.fillMag, it); this.g.hud?.toast(n ? `+${n} cartuchos en el cargador` : 'No caben o son de otro calibre/tipo'); D.el.style.opacity = ''; this.after(); this.render(); return; }
    if (T && T.quick !== undefined) { if (it.def.kind === 'med' || it.def.kind === 'grenade') { this.inv.quick[T.quick] = it.def.id; this.g.audio?.foley('switch', this.g.player.a.x, this.g.player.a.y, 0.4); } else this.g.hud?.toast('Solo material médico o granadas'); D.el.style.opacity = ''; this.render(); return; }
    if (T && T.grid && T.ok) { this.detach(it, from); T.grid.place(it, T.x, T.y, D.rot); this.after(); }
    else if (T && T.slot && it.def.slot === T.slot) this.equip(it, T.slot, from);
    else if (T && T.drop) { this.detach(it, from); this.toGround(it); this.after(); }
    this.render();
  }
  // ---------- operaciones
  where(it) { const inv = this.inv; for (const k in inv.slots) if (inv.slots[k] === it) return { slot: k }; return { grid: it.parent }; }
  detach(it, from) { if (from.slot) this.inv.slots[from.slot] = null; else if (from.grid) from.grid.remove(it); }
  equip(it, slot, from) {
    const inv = this.inv, old = inv.slots[slot]; if (old === it) return;
    // la mochila no puede meterse en sí misma
    if (from.grid && inv.slots.pack && from.grid === inv.slots.pack.grid && slot === 'pack') return;
    const fx = it.x, fy = it.y, fr = it.rot; this.detach(it, from); it.rot = false; inv.slots[slot] = it;
    if (old) { let ok = false; if (from.grid) ok = from.grid.place(old, fx, fy, fr) || from.grid.add(old); if (!ok) ok = inv.add(old); if (!ok && this.loot) ok = this.loot.grid.add(old); if (!ok) this.toGround(old); }
    this.g.audio?.foley('switch', this.g.player.a.x, this.g.player.a.y, 0.6); this.after();
  }
  quick(it) {
    const inv = this.inv, from = this.where(it);
    if (it.def.kind === 'med' && !this.loot) { this.hide(); this.g.medUI?.show(it.def.med); return; }
    if (this.loot && from.grid === this.loot.grid) { if (it.def.slot && !inv.slots[it.def.slot]) { this.equip(it, it.def.slot, from); this.render(); return; } this.detach(it, from); if (!inv.add(it)) { this.loot.grid.add(it); this.g.hud?.toast('No cabe'); } this.after(); this.render(); return; }
    if (this.loot) { this.detach(it, from); if (!this.loot.grid.add(it)) { if (from.slot) inv.slots[from.slot] = it; else from.grid.add(it); this.g.hud?.toast('No cabe'); } this.after(); this.render(); return; }
    if (it.def.slot && from.grid) { this.equip(it, it.def.slot, from); this.render(); }
  }
  menu(ev, it) {
    const m = $('invMenu'), from = this.where(it), acts = [];
    if (it.def.kind === 'med') acts.push(['Usar…', () => { this.hide(); this.g.medUI?.show(it.def.med); }]);
    if (it.def.kind === 'med' || it.def.kind === 'grenade') for (let k = 0; k < 4; k++) acts.push([`Asignar a la tecla ${k + 4}`, () => { this.inv.quick[k] = it.def.id; }]);
    if (it.def.slot && from.grid) acts.push(['Equipar', () => this.equip(it, it.def.slot, from)]);
    if (from.slot) acts.push(['Quitar', () => { this.detach(it, from); if (!inv.add(it)) this.toGround(it); this.after(); }]);
    if (it.def.kind === 'mag' && it.def.cap > 1) { acts.push(['Comprobar munición', () => this.g.hud?.toast(`${it.def.short}: ${it.count}/${it.def.cap}, ${AMMO[it.ammo]?.name || ''}`)]);
      if (it.count > 0) { acts.push(['Recargar con este cargador', () => { this.inv.nextMag = it; this.g.hud?.toast('Siguiente recarga: este cargador'); }]); acts.push(['Vaciar cargador', () => this.unload(it)]); } }
    if (it.def.kind === 'ammo') acts.push(['Llenar cargadores', () => this.fillAll(it)]);
    if (it.def.kind === 'weapon' && it.gun && !it.gun.w.launcher && !it.gun.w.tube && it.gun.mag > 0 && from.grid) acts.push(['Sacar el cargador', () => { const gn = it.gun, m = mkItem(gn.magDef || MAGITEM[gn.w.magType], { count: gn.mag, ammo: gn.ammo }); gn.mag = 0; if (!this.inv.add(m)) this.toGround(m); }]);
    acts.push(['Tirar al suelo', () => { this.detach(it, from); this.toGround(it); this.after(); }]);
    const inv = this.inv; m.innerHTML = ''; for (const [t, f] of acts) { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { m.hidden = true; f(); this.render(); }; m.appendChild(b); }
    m.hidden = false; m.style.left = ev.clientX + 'px'; m.style.top = ev.clientY + 'px';
  }
  // munición suelta: llenar un cargador (vacío o con el mismo tipo), llenar todos, vaciar
  fillMag(mag, box) {
    if (CAL[mag.def.magType] !== box.def.cal || (mag.count > 0 && mag.ammo !== box.ammo)) return 0;
    const n = Math.min(mag.def.cap - mag.count, box.count); if (n <= 0) return 0; mag.count += n; mag.ammo = box.ammo; box.count -= n; if (box.count <= 0) box.parent?.remove(box);
    this.g.audio?.foley('m4_in', this.g.player.a.x, this.g.player.a.y, 0.5); return n;
  }
  fillAll(box) { let n = 0; for (const m of this.inv.all()) { if (box.count <= 0) break; if (m.def.kind === 'mag' && m.def.cap > 1) n += this.fillMag(m, box); } this.g.hud?.toast(n ? `${n} cartuchos cargados` : 'Ningún cargador compatible con hueco'); this.after(); }
  unload(mag) {
    const id = 'ammo_' + mag.ammo; if (!ITEMS[id]) return; let left = mag.count;
    for (const b of this.inv.all()) if (b.def.id === id && b.count < b.def.cap && left > 0) { const k = Math.min(left, b.def.cap - b.count); b.count += k; left -= k; }
    while (left > 0) { const b = mkItem(id, { count: Math.min(left, ITEMS[id].cap) }); left -= b.count; if (!this.inv.add(b)) this.toGround(b); }
    mag.count = 0; this.after();
  }
  toGround(it) { const a = this.g.player.a, box = this.g.loot.drop(a.x, a.y, it); if (!this.loot) this.loot = box; }
  after() { const a = this.g.player.a; a.gunsFromInv(); a.syncMags(); this.g.hud?.invChanged?.(); this.g.loot.commit(this.loot); }
  // lo que se está registrando ha cambiado por otro lado (otro jugador, o el anfitrión lo ha confirmado)
  boxChanged(b) { if (this.loot && this.loot.merged) this.loot = this.loot.merged; if (this.open && this.loot === b && !this.drag) this.render(); }
}
