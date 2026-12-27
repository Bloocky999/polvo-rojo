// Todo lo que lleva el operador, en un solo sitio: su cuerpo con las heridas (medical.js), el arma montada pieza a pieza (bench.js), las rejillas
// del portaplacas, los bolsillos y la mochila, y lo que tenga al lado (un cuerpo, un maletero, el suelo). Las cosas se arrastran a donde hacen
// falta: una venda a la pierna herida, un cargador al arma, munición suelta a un cargador. R gira lo que se arrastra, doble clic lo usa o lo pasa
// de un sitio a otro y clic derecho abre el resto de acciones. Los iconos se dibujan por código, a la escala de la rejilla.
import { arena } from '../core/arena.js';
import { rough, ROUGH } from '../sim/mags.js';
import { ui } from './kit.js';
import { AMMO, CAL, AMMO_DEF } from '../sim/weapons.js';
import { ITEMS, Grid, mkItem, iw, ih, itemKg, MAGITEM, suits } from '../sim/items.js';
import { Body, znOf } from './body.js';
import { Bench } from './bench.js';
const $ = (id) => document.getElementById(id);
export const CELL = 46;

// ---------------------------------------------------------------- iconos (dibujados en ui/icons.js)
import { drawItem, drawGunIcon, MMC } from './icons.js';
export { drawGunIcon };
export function drawIcon(x, it, W, H, px) { drawItem(x, it, W, H, px); }

// ---------------------------------------------------------------- interfaz
export class InventoryUI {
  constructor(game) {
    this.g = game; this.open = false; this.loot = null; this.drag = null;
    const root = (this.root = document.createElement('div')); root.id = 'invUI'; root.className = 'ui'; root.hidden = true;
    root.innerHTML = `<div class="uiW"><div class="uiHead"><span id="invKg"></span><span class="uiHint" id="invHint"></span></div>
      <div class="invCols"><div class="invCol" id="invBody"></div><div class="invMid"><div class="invEq" id="invEq"></div><div class="invG"><div class="invCol" id="invRig"></div><div class="invCol" id="invPack"></div></div><div id="invQ"></div></div><div class="invCol" id="invLoot" hidden></div></div></div>
      <div id="invTip" class="invTip" hidden></div><div id="invMenu" class="invMenu" hidden></div><div id="invSay" class="invSay" hidden></div>`;
    document.body.appendChild(root);
    root.addEventListener('pointermove', (e) => this.onMove(e)); root.addEventListener('pointerup', (e) => this.onUp(e));
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    arena.on(window, 'keydown', (e) => { if (!this.open || e.repeat) return; if (!this.drag && this.loot) { if (e.code === 'KeyE' || e.code === 'ArrowRight') return this.step(1); if (e.code === 'KeyQ' || e.code === 'ArrowLeft') return this.step(-1); if (e.code === 'KeyF') return this.takeAmmo(); } if (e.code === 'KeyR' && this.drag) { const D = this.drag; D.rot = !D.rot; const t = D.gx; D.gx = D.gy; D.gy = t; this.ghost(); this.onMove(this.lastE); } });
    root.addEventListener('pointerdown', (e) => { if (!e.target.closest('.invMenu')) $('invMenu').hidden = true; });
  }
  get inv() { return this.g.player.a.inv; }
  // ---------- de un cuerpo a otro: la lista de lo que hay cerca. Al elegir uno, el operador va hasta él; hasta que llega no se puede tocar
  // o.med: se abre para curar, con ese paciente (o quien más lo necesite) delante
  show(loot, o = {}) { this.med = o.med ? 1 : 0; this.root.classList.toggle('medf', !!o.med); { const M = this.g.medUI, B = $('invBody'); if (M && M.el.parentNode !== B) B.prepend(M.el); M && M.begin(o.med ? o.who : this.g.player.a); } this.near = this.g.loot.around(this.g.player.a); if (loot && !this.near.includes(loot)) this.near.unshift(loot); else if (loot) { this.near = [loot, ...this.near.filter((b) => b !== loot)]; } this.loot = loot || null; this.go(); this.open = true; this.root.hidden = false; document.body.classList.add('ui-open'); this.render(); this.g.audio?.foley('gear', this.g.player.a.x, this.g.player.a.y, 0.6); }
  get at() { const pc = this.g.player; return !this.loot || pc.a.veh || !!pc.rumAt; }
  go() { const pc = this.g.player, R = pc.rum; if (R && R.open && (!this.loot || R.b !== this.loot)) this.g.cargo.open(pc.a, R.b.veh, false); if (!R || R.b !== this.loot) { pc.rumAt = false; pc.rum = this.loot ? { b: this.loot } : { own: 1 }; } }
  pick(b) { if (!b || b === this.loot || this.drag) return; this.prev = this.at ? this.loot : this.prev; this.loot = b; this.go(); this.wasAt = null; this.near = this.g.loot.around(this.g.player.a, this.near); if (!this.near.includes(b)) this.near.push(b); $('invTip').hidden = $('invMenu').hidden = true; this.render(); }
  step(d) { const L = this.near; if (L.length < 2) return; this.pick(L[(Math.max(0, L.indexOf(this.loot)) + d + L.length) % L.length]); }
  // en cada fotograma: cuándo llega, si no puede llegar, y si el vehículo se marcha
  update() {
    if (!this.open) return; const g = this.g, pc = g.player, a = pc.a, b = this.loot; this.hands(a); if (!b) return; if (b.kind === 'cargo' && (!b.veh || (!a.veh && !g.cargo.can(b.veh, a)))) { this.lose(); return; }
    if (b.kind === 'dog' && (!b.dog || !g.saddle.can(b.dog, a))) { g.hud?.toast('El perro se ha ido'); this.lose(); return; }
    if (pc.rum && pc.rum.fail) { g.hud?.toast('No se llega hasta ahí'); const p = this.prev; if (p && p !== b) { this.near = this.near.filter((q) => q !== b); this.pick(p); } else this.lose(); return; }
    if (this.at !== this.wasAt) { this.wasAt = this.at; if (this.at) { this.near = g.loot.around(a, this.near); if (!this.near.includes(b)) this.near.unshift(b); } this.render(); }
  }
  // el arma se monta con las manos: la pieza se acerca a su sitio según avanza el operador
  hands(a) { const B = this.bench; if (!B) return; const A = a.act; if (this.job && A && (A.type === 'barrel' || A.type === 'canon' || A.type === 'canoff')) { B.work(this.job, Math.min(1, A.t)); return; } if (this.job) { this.job = ''; B.sync(); this.render(); } const r = a.guns[0] && a.guns[0].reload >= 0 ? 1 : 0; if (r && !this.rl) B.swapMag(); this.rl = r; }
  part(p) { const a = this.g.player.a; if (a.gi !== 0) { a.switchGun(0); this.g.hud?.toast('Primero empuña el arma'); return; } if (p === 'sil' && !a.gun.sil && a.gun.cw >= 1) { this.g.hud?.toast('Ese supresor está reventado'); this.bench.sync(); return; } if (p === 'sil' ? a.startCan() : a.startFit(p)) this.job = p; }
  lose() { this.near = this.near.filter((q) => q !== this.loot); this.loot = null; this.go(); this.render(); }
  label(b) { return b.kind === 'body' ? b.title + (b.gun && ITEMS['w_' + b.gun] ? ', ' + ITEMS['w_' + b.gun].short : '') : b.title; }
  // lo que hay junto a uno: botones para ir de uno a otro
  navEl() {
    const el = document.createElement('div'), L = this.near, me = this.g.player.a, i = L.indexOf(this.loot); el.className = 'lootNav'; if (L.length < 2) return null;
    el.innerHTML = `<div class="lnBar"><button data-d="-1" aria-label="Anterior"><kbd>Q</kbd></button><span>${i + 1} de ${L.length}</span><button data-d="1" aria-label="Siguiente"><kbd>E</kbd></button></div><div class="lnList"></div>`; for (const b of el.querySelectorAll('[data-d]')) b.onclick = () => this.step(+b.dataset.d);
    const H = el.lastChild; for (const b of L) { const q = document.createElement('button'), n = b.grid.items.length, d = Math.hypot(b.x - me.x, b.y - me.y); q.className = (b === this.loot ? 'on' : '') + (n ? '' : ' nada'); q.innerHTML = `<b></b><small>${n ? `${n} ${n === 1 ? 'objeto' : 'objetos'}` : 'Vacío'}${b !== this.loot && d > 1.5 ? `, a ${Math.round(d)} m` : ''}</small>`; q.firstChild.textContent = this.label(b); q.onclick = () => this.pick(b); H.appendChild(q); } return el;
  }
  // munición para las armas que lleva, mientras quepa
  useful() { const a = this.g.player.a; return this.loot && this.at ? this.loot.grid.items.filter((it) => suits(it, a)) : []; }
  takeAmmo() { const L = this.useful(); if (!L.length) return; let n = 0; for (const it of L) { const x = it.x, y = it.y, r = it.rot; this.loot.grid.remove(it); if (this.inv.add(it)) n++; else { this.loot.grid.place(it, x, y, r); break; } } this.g.hud?.toast(n ? `${n} ${n === 1 ? 'cargador cogido' : 'cargadores cogidos'}` : 'No cabe'); if (n) this.g.audio?.foley('gear', this.g.player.a.x, this.g.player.a.y, 0.6); this.after(); this.render(); }
  hide() { this.g.medUI?.end(); this.med = 0; this.job = ''; const pc = this.g.player; if (pc.rum && pc.rum.open) this.g.cargo.open(pc.a, pc.rum.b.veh, false); pc.rum = null; this.near = []; this.wasAt = null; this.open = false; this.root.hidden = true; this.drag = null; document.body.classList.remove('ui-open'); this.loot = null; $('invTip').hidden = true; $('invMenu').hidden = true; }
  // ---------- dibujo
  render() {
    const inv = this.inv, a = this.g.player.a;
    { const kg = inv.weight(), f = this.g.player.weightFactor(); $('invKg').title = 'Cuanto más cargas, más despacio vas y más se te oye andar'; $('invKg').innerHTML = `<b>${kg.toFixed(1).replace('.', ',')} kg</b><i class="bar ${f < 0.8 ? 'no' : f < 0.92 ? 'wa' : 'ok'}"><u style="width:${Math.min(100, kg / 45 * 100)}%"></u></i>`; $('invKg').dataset.tip = `Movilidad ${Math.round(f * 100)} %`; this.hint(); }
    const eq = $('invEq'), P = inv.slots.primary; eq.innerHTML = '';
    const slotBox = (key, label, w, h, to = eq) => { const b = document.createElement('div'); b.className = 'slot s_' + key; b.dataset.slot = key; b.style.width = w * CELL + 'px'; b.style.height = h * CELL + 'px'; b.setAttribute('aria-label', label); if (!inv.slots[key]) b.innerHTML = `<span class="slotL">${label}</span>`;
      const it = inv.slots[key]; if (it) b.appendChild(this.itemEl(it, w * CELL, h * CELL, true)); to.appendChild(b); return b; };
    // el arma principal, en la mesa: se le arrastran piezas y cargadores
    if (!this.bench) this.bench = new Bench({ w: 10 * CELL + 12, h: 2.9 * CELL, get: () => { const q = this.inv.slots.primary; return q ? { id: q.def.gun, gun: q.gun } : null; }, can: () => { const q = this.g.player.a; return q.veh ? 'Dentro de un vehículo no' : q.busy ? 'Ahora tienes las manos ocupadas' : ''; }, no: (t) => this.g.hud?.toast(t), set: (p) => this.part(p) });
    const pb = document.createElement('div'); pb.className = 'slot s_primary'; pb.dataset.slot = 'primary'; if (P) { pb._it = P; const g = document.createElement('div'); g.className = 'bnGrab'; g._it = P; g.addEventListener('pointerdown', (ev) => this.onDown(ev, P, g)); g.addEventListener('contextmenu', (ev) => { ev.preventDefault(); this.menu(ev, P); }); g.addEventListener('pointerenter', (ev) => this.tip(ev, P)); g.addEventListener('pointerleave', () => ($('invTip').hidden = true)); g.innerHTML = `<b>${P.gun.mag + P.gun.chamber}</b>`; pb.append(this.bench.el, g); } else pb.innerHTML = '<span class="slotL">Arma principal</span>'; eq.append(pb); this.bench.sync();
    const sd = document.createElement('div'); sd.className = 'invSide'; eq.append(sd); slotBox('sidearm', 'Pistola', 2.2, 1.2, sd); if (inv.slots.launcher || inv.all().some((i) => i.def.slot === 'launcher')) slotBox('launcher', 'A la espalda', 5, 1.2, sd);
    // casco, placas y mochila, junto al cuerpo
    const bd = $('invBody'); let gr = bd.querySelector('.invGear'); if (!gr) { gr = document.createElement('div'); gr.className = 'invGear'; bd.append(gr); } gr.innerHTML = ''; for (const [key, label] of [['helmet', 'Casco'], ['armor', 'Placas'], ['pack', 'Mochila']]) { const b = slotBox(key, label, 1.35, 1.35, gr); if (key === 'armor' && a.health.plate < 100 && inv.slots.armor) b.insertAdjacentHTML('beforeend', `<span class="bd ${a.health.plate < 40 ? 'bad' : ''}">${Math.max(0, Math.round(a.health.plate))} %</span>`); }
    // teclas rápidas: se arrastra un objeto médico o una granada a la casilla (el objeto no se mueve)
    const qs = $('invQ'); qs.className = 'quick'; qs.innerHTML = ''; const row2 = document.createElement('div'); row2.className = 'slotRow'; qs.appendChild(row2);
    for (let k = 0; k < 4; k++) { const id = inv.quick[k], q = document.createElement('div'); q.className = 'qslot'; q.dataset.q = k; q.title = id ? 'Clic derecho: quitar' : 'Arrastra aquí material médico o una granada';
      q.innerHTML = `<span class="qk">${k + 4}</span>`; if (id) { const c = document.createElement('canvas'); c.width = c.height = 80; c.style.width = c.style.height = '40px'; const x = c.getContext('2d'); x.scale(2, 2); drawIcon(x, { def: ITEMS[id], rot: false }, 40, 40); q.appendChild(c); const n = inv.count((i) => i.def.id === id); q.insertAdjacentHTML('beforeend', `<span class="qn ${n ? '' : 'none'}">${n}</span>`); }
      q.addEventListener('contextmenu', (e) => { e.preventDefault(); inv.quick[k] = null; this.render(); }); row2.appendChild(q); }
    const gridBlock = (host, title, grid, clear = true) => { if (clear) host.innerHTML = ''; const h = document.createElement('h5'), used = grid.items.reduce((n, i) => n + i.def.w * i.def.h, 0); h.textContent = title; h.insertAdjacentHTML('beforeend', `<small>${used}/${grid.w * grid.h}</small>`); host.appendChild(h); host.appendChild(this.gridEl(grid)); };
    gridBlock($('invRig'), 'Portaplacas', inv.rig); gridBlock($('invRig'), 'Bolsillos', inv.pockets, false);
    const pk = $('invPack'); pk.innerHTML = ''; if (inv.pack) gridBlock(pk, inv.slots.pack.def.name, inv.pack, false); else pk.innerHTML = '<h5>Sin mochila</h5>';
    const lt = $('invLoot'); lt.innerHTML = ''; lt.hidden = !this.loot; if (this.loot) { const nv = this.navEl(); if (nv) lt.appendChild(nv); gridBlock(lt, this.label(this.loot), this.loot.grid, false); lt.classList.toggle('lejos', !this.at); if (!this.at) { const w = document.createElement('div'); w.className = 'lnGo'; w.textContent = 'Acercándote'; lt.appendChild(w); } else if (this.useful().length) { const q = document.createElement('button'); q.className = 'lnAmmo'; q.innerHTML = '<kbd>F</kbd>Coger munición para tus armas'; q.onclick = () => this.takeAmmo(); lt.insertBefore(q, lt.lastChild); } }
  }
  // una sola pista, la que toca en cada momento
  hint() { $('invHint').innerHTML = this.drag ? (this.drag.it.def.kind === 'med' ? '<span>Suéltalo sobre la herida</span>' : '<span><kbd>R</kbd>Girar</span><span>Suéltalo fuera para tirarlo</span>') : this.loot ? '<span>Doble clic para coger</span><span><kbd>Tab</kbd></span>' : this.med ? '<span><kbd>H</kbd></span>' : '<span><kbd>Tab</kbd></span>'; }
  gridEl(grid) {
    const el = document.createElement('div'); el.className = 'grid'; el.style.width = grid.w * CELL + 'px'; el.style.height = grid.h * CELL + 'px'; el.style.backgroundSize = `${CELL}px ${CELL}px`; el._grid = grid;
    for (const it of grid.items) { const e = this.itemEl(it, iw(it) * CELL, ih(it) * CELL); e.style.left = it.x * CELL + 'px'; e.style.top = it.y * CELL + 'px'; el.appendChild(e); }
    return el;
  }
  itemEl(it, W, H, inSlot) {
    const pl = it.def.kind === 'med' && this.g.medUI && this.g.medUI.patient && this.g.medUI.plan(); const e = document.createElement('div'); e.className = 'item k_' + it.def.kind + (inSlot ? ' inslot' : '') + (pl && pl.med === it.def.med ? ' rec' : ''); e.style.width = W + 'px'; e.style.height = H + 'px'; e._it = it;
    const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; c.style.width = W + 'px'; c.style.height = H + 'px'; const x = c.getContext('2d'); x.scale(2, 2);
    if (inSlot) { const r = it.rot; it.rot = false; drawIcon(x, it, W, H, CELL / MMC); it.rot = r; } else drawIcon(x, it, W, H);
    e.appendChild(c); if (!inSlot) { const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = it.def.short || it.def.name; e.appendChild(nm); }
    let badge = ''; if (it.def.kind === 'mag') badge = it.def.cap > 1 ? `${it.ammo && it.ammo !== AMMO_DEF[CAL[it.def.magType]] ? AMMO[it.ammo].short + ' ' : ''}${ui.mag === 'chk' ? ROUGH[rough(it.count, it.def.cap)].replace('Menos de la mitad', '< ½').replace('Más de la mitad', '> ½').replace('Por la mitad', '½') : `${it.count}/${it.def.cap}`}` : ''; else if (it.def.kind === 'ammo') badge = `${it.count}`; else if (it.def.kind === 'med' && it.def.uses > 1) badge = `${it.uses}/${it.def.uses}`; else if (it.def.kind === 'weapon' || (it.def.kind === 'heavy' && it.gun)) badge = `${it.gun.mag + it.gun.chamber}`; else if (it.st) badge = `${it.st.he + it.st.smk + it.st.ill}`;
    if (badge) { const b = document.createElement('span'); b.className = 'bd'; b.textContent = badge; e.appendChild(b); }
    e.addEventListener('pointerdown', (ev) => this.onDown(ev, it, e));
    e.addEventListener('contextmenu', (ev) => { ev.preventDefault(); this.menu(ev, it); });
    e.addEventListener('pointerenter', (ev) => this.tip(ev, it)); e.addEventListener('pointerleave', () => ($('invTip').hidden = true));
    return e;
  }
  tip(ev, it) { if (this.drag) return; const t = $('invTip'), d = it.def; let extra = '';
    if (d.kind === 'mag') extra = `${ui.mag === 'chk' && d.cap > 1 ? `${ROUGH[rough(it.count, d.cap)]}, de ${d.cap}` : `${it.count} / ${d.cap} cartuchos`}${it.ammo && AMMO[it.ammo] ? ', ' + AMMO[it.ammo].name : ''}`; else if (d.kind === 'ammo') extra = `${it.count} / ${d.cap} cartuchos sueltos, arrástrala sobre un cargador para llenarlo`; else if (d.kind === 'med') extra = `${it.uses} uso${it.uses > 1 ? 's' : ''}, ${d.time.toFixed(1)} s`; else if (d.kind === 'heavy') extra = it.gun ? `${it.gun.w.cal}, ${it.gun.mag + it.gun.chamber} en el arma y ${it.gun.mags.length} ${it.gun.mags.length === 1 ? 'cinta' : 'cintas'} más. Doble clic para cargarla a cuestas` : `${it.st.he} explosivas, ${it.st.smk} de humo y ${it.st.ill} de iluminación. Doble clic para cargarlo a cuestas`; else if (d.kind === 'weapon') extra = `${it.gun.w.cal}, ${it.gun.mag + it.gun.chamber} en el arma`; else if (d.kind === 'pack') extra = `Capacidad ${d.grid[0]}×${d.grid[1]}`;
    t.innerHTML = `<b>${d.name}</b><span>${extra}</span>${d.desc ? `<p>${d.desc}</p>` : ''}<i>${itemKg(it).toFixed(2)} kg, ${d.w}×${d.h}</i>`; t.hidden = false; const r = ev.currentTarget.getBoundingClientRect(); t.style.left = Math.min(innerWidth - 280, r.right + 8) + 'px'; t.style.top = Math.max(8, r.top) + 'px'; }
  // ---------- arrastre
  onDown(ev, it, el) {
    if (ev.button !== 0) return; ev.preventDefault(); $('invTip').hidden = true;
    // doble clic (detectado a mano: el primer clic vuelve a pintar la rejilla y el navegador no lo une)
    const now = performance.now(); if (this.lastClick && this.lastClick.it === it && now - this.lastClick.t < 320) { this.lastClick = null; this.quick(it); return; }
    this.lastClick = { it, t: now };
    const r = el.getBoundingClientRect(); this.drag = { it, rot: it.rot, el, gx: (ev.clientX - r.left) / CELL, gy: (ev.clientY - r.top) / CELL, slotSrc: el.classList.contains('inslot') };
    if (this.drag.slotSrc) { this.drag.rot = false; this.drag.gx = Math.min(this.drag.gx, it.def.w - 0.5); this.drag.gy = Math.min(this.drag.gy, it.def.h - 0.5); }
    el.style.opacity = 0.3; this.hint(); this.drag.sx = ev.clientX; this.drag.sy = ev.clientY; this.ghost(); this.onMove(ev);
  }
  ghost() {
    let g = $('invGhost'); if (!g) { g = document.createElement('div'); g.id = 'invGhost'; document.body.appendChild(g); }
    const D = this.drag; if (!D) { g.remove(); return; } const it = D.it, r0 = it.rot; it.rot = D.rot; const W = iw(it) * CELL, H = ih(it) * CELL;
    g.innerHTML = ''; g.style.width = W + 'px'; g.style.height = H + 'px'; const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; c.style.width = W + 'px'; c.style.height = H + 'px'; const x = c.getContext('2d'); x.scale(2, 2); drawIcon(x, it, W, H); g.appendChild(c); it.rot = r0;
  }
  target(e) {
    const D = this.drag; const el = document.elementFromPoint(e.clientX, e.clientY); if (!el) return null;
    if (D.it.def.kind === 'med') { const z = el.closest('[data-z]'); if (z) return { zone: z.dataset.z }; } if (D.it.def.kind === 'mag' && el.closest('.s_primary')) { const P = this.inv.slots.primary; if (P && P.gun.w.magType === D.it.def.magType) return { load: 1, el: el.closest('.s_primary') }; }
    const qsl = el.closest('.qslot'); if (qsl) return { quick: +qsl.dataset.q, el: qsl };
    { const ie = el.closest('.item'); if (ie && ie._it !== D.it && D.it.def.kind === 'ammo' && ie._it.def.kind === 'mag') return { fillMag: ie._it }; }
    const slot = el.closest('.slot'); if (slot) return { slot: slot.dataset.slot, el: slot };
    if (!el.closest('.uiW')) return { drop: true };
    const gEl = el.closest('.grid'); if (!gEl) return null; const gr = gEl.getBoundingClientRect(), it = D.it;
    const w = D.rot ? it.def.h : it.def.w, h = D.rot ? it.def.w : it.def.h;
    const x = Math.round((e.clientX - gr.left) / CELL - D.gx), y = Math.round((e.clientY - gr.top) / CELL - D.gy);
    return { grid: gEl._grid, gEl, x, y, w, h, ok: gEl._grid.fits(it, x, y, D.rot) };
  }
  onMove(e) {
    this.lastE = e; const D = this.drag; if (!D || !e) return; $('invTip').hidden = true; const g = $('invGhost'); if (g) { g.style.left = e.clientX - D.gx * CELL + 'px'; g.style.top = e.clientY - D.gy * CELL + 'px'; }
    document.querySelectorAll('.hl').forEach((h) => h.remove()); document.querySelectorAll('.slot.okT,.slot.badT').forEach((s) => s.classList.remove('okT', 'badT'));
    const T = this.target(e), M = this.g.medUI, md = D.it.def.kind === 'med' && M ? D.it.def.med : ''; if (md) M.body.aim((z) => M.fits(md, z), T && T.zone); const S = $('invSay'), say = T && T.zone ? (M.fits(md, T.zone) ? `${D.it.def.short}: ${znOf(M.patient)[T.zone].toLowerCase()}` : M.why(md, T.zone)) : T && T.load ? 'Recargar con este' : ''; S.hidden = !say; if (say) { S.textContent = say; S.classList.toggle('no', !!(T.zone && !M.fits(md, T.zone))); S.style.left = e.clientX + 18 + 'px'; S.style.top = e.clientY + 18 + 'px'; } if (!T) return; if (T.load) T.el.classList.add('okT');
    if (T.grid && g) { const r = T.gEl.getBoundingClientRect(); g.style.left = r.left + T.x * CELL + 'px'; g.style.top = r.top + T.y * CELL + 'px'; }
    if (T.grid) { const h = document.createElement('div'); h.className = 'hl ' + (T.ok ? 'ok' : 'bad'); h.style.left = T.x * CELL + 'px'; h.style.top = T.y * CELL + 'px'; h.style.width = T.w * CELL + 'px'; h.style.height = T.h * CELL + 'px'; T.gEl.appendChild(h); }
    else if (T.slot) T.el.classList.add(D.it.def.slot === T.slot ? 'okT' : 'badT');
  }
  onUp(e) {
    const D = this.drag; if (!D) return; const T = this.target(e); this.drag = null; this.ghost(); this.hint(); $('invSay').hidden = true; this.g.medUI?.body.aim(null); document.querySelectorAll('.hl').forEach((h) => h.remove());
    if (Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < 5 && D.rot === D.it.rot) { D.el.style.opacity = ''; return; } // clic sin arrastre
    const it = D.it;
    const from = this.where(it);
    if (T && T.zone) { D.el.style.opacity = ''; if (from.grid && this.loot && from.grid === this.loot.grid) { from.grid.remove(it); if (!this.inv.add(it)) { from.grid.add(it); this.g.hud?.toast('No cabe: cógelo primero'); this.render(); return; } this.after(); } this.g.medUI.apply(it.def.med, T.zone, it); return; }
    if (T && T.load) { D.el.style.opacity = ''; if (from.grid && this.loot && from.grid === this.loot.grid) { from.grid.remove(it); if (!this.inv.add(it)) { from.grid.add(it); this.g.hud?.toast('No cabe'); this.render(); return; } this.after(); } const A = this.g.player.a; this.inv.nextMag = it; if (A.gi !== 0) A.switchGun(0); else A.startReload(); this.render(); return; }
    if (T && T.fillMag) { const n = this.fillMag(T.fillMag, it); this.g.hud?.toast(n ? `+${n} cartuchos en el cargador` : 'No caben o son de otro calibre/tipo'); D.el.style.opacity = ''; this.after(); this.render(); return; }
    if (T && T.quick !== undefined) { if (it.def.kind === 'med' || it.def.kind === 'grenade') { this.inv.quick[T.quick] = it.def.id; this.g.audio?.foley('switch', this.g.player.a.x, this.g.player.a.y, 0.4); } else this.g.hud?.toast('Solo material médico o granadas'); D.el.style.opacity = ''; this.render(); return; }
    if (T && T.grid && T.ok) { this.detach(it, from); T.grid.place(it, T.x, T.y, D.rot); this.after(); }
    else if (T && T.slot && it.def.slot === T.slot) this.equip(it, T.slot, from);
    else if (T && it.def.kind === 'heavy') { if (T.drop || T.slot || (T.grid && T.grid !== it.parent)) this.heavy(it); }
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
  // una pieza pesada no va a la mochila: se saca del vehículo y se carga a la espalda
  heavy(it) { const b = this.loot, pc = this.g.player; if (!b || b.kind !== 'cargo' || !this.at) return; const v = b.veh, no = pc.a.veh ? 'Bájate para sacarla' : pc.a.carry ? 'Ya llevas algo a cuestas' : ''; if (no) { this.g.hud?.toast(no); return; } this.hide(); if (pc.a.act && pc.a.act.soft) pc.a.act = null; const e = this.g.cargo.unstow(pc.a, v, it.uid); if (e) this.g.hud?.toast(e); }
  quick(it) {
    const inv = this.inv, from = this.where(it); if (it.def.kind === 'heavy') { this.heavy(it); return; }
    if (it.def.kind === 'med' && !(this.loot && from.grid === this.loot.grid)) { this.g.medUI.apply(it.def.med, null, it); return; }
    if (this.loot && from.grid === this.loot.grid) { if (it.def.slot && !inv.slots[it.def.slot]) { this.equip(it, it.def.slot, from); this.render(); return; } this.detach(it, from); if (!inv.add(it)) { this.loot.grid.add(it); this.g.hud?.toast('No cabe'); } this.after(); this.render(); return; }
    if (this.loot && !this.at) return; if (this.loot) { this.detach(it, from); if (!this.loot.grid.add(it)) { if (from.slot) inv.slots[from.slot] = it; else from.grid.add(it); this.g.hud?.toast('No cabe'); } this.after(); this.render(); return; }
    if (it.def.slot && from.grid) { this.equip(it, it.def.slot, from); this.render(); }
  }
  menu(ev, it) {
    const m = $('invMenu'), from = this.where(it), acts = []; if (it.def.kind === 'heavy') acts.push(['Cargar a cuestas', () => this.heavy(it)]);
    if (it.def.kind === 'med') acts.push(['Usar donde más falte', () => this.g.medUI.apply(it.def.med, null, it)]);
    if (it.def.kind === 'med' || it.def.kind === 'grenade') for (let k = 0; k < 4; k++) acts.push([`Asignar a la tecla ${k + 4}`, () => { this.inv.quick[k] = it.def.id; }]);
    if (it.def.slot && from.grid) acts.push(['Equipar', () => this.equip(it, it.def.slot, from)]);
    if (from.slot) acts.push(['Quitar', () => { this.detach(it, from); if (!inv.add(it)) this.toGround(it); this.after(); }]);
    if (it.def.kind === 'mag' && it.def.cap > 1) { acts.push(['Comprobar munición', () => { const A = this.g.player.a; if (A.act && A.act.soft) A.act = null; A.gesture('check'); this.g.hud?.toast(`${it.def.short}: ${it.count}/${it.def.cap}, ${AMMO[it.ammo]?.name || ''}`); }]);
      if (it.count > 0) { acts.push(['Recargar con este cargador', () => { this.inv.nextMag = it; this.g.hud?.toast('Siguiente recarga: este cargador'); }]); acts.push(['Vaciar cargador', () => this.unload(it)]); } }
    if (it.def.kind === 'ammo') acts.push(['Llenar cargadores', () => this.fillAll(it)]);
    if (it.def.kind === 'weapon' && it.gun && !it.gun.w.launcher && !it.gun.w.tube && it.gun.mag > 0 && from.grid) acts.push(['Sacar el cargador', () => { const gn = it.gun, m = mkItem(gn.magDef || MAGITEM[gn.w.magType], { count: gn.mag, ammo: gn.ammo }); gn.mag = 0; if (!this.inv.add(m)) this.toGround(m); }]);
    if (it.def.kind !== 'heavy') acts.push(['Tirar al suelo', () => { this.detach(it, from); this.toGround(it); this.after(); }]);
    const inv = this.inv; m.innerHTML = ''; for (const [t, f] of acts) { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { m.hidden = true; f(); this.render(); }; m.appendChild(b); }
    m.hidden = false; m.style.left = ev.clientX + 'px'; m.style.top = ev.clientY + 'px';
  }
  // munición suelta: llenar un cargador (vacío o con el mismo tipo), llenar todos, vaciar
  fillMag(mag, box) {
    if (CAL[mag.def.magType] !== box.def.cal || (mag.count > 0 && mag.ammo !== box.ammo)) return 0;
    const n = Math.min(mag.def.cap - mag.count, box.count); if (n <= 0) return 0; mag.count += n; mag.ammo = box.ammo; box.count -= n; if (box.count <= 0) box.parent?.remove(box);
    this.g.audio?.foley('rl_draw', this.g.player.a.x, this.g.player.a.y, 0.5); return n;
  }
  fillAll(box) { let n = 0; for (const m of this.inv.all()) { if (box.count <= 0) break; if (m.def.kind === 'mag' && m.def.cap > 1) n += this.fillMag(m, box); } this.g.hud?.toast(n ? `${n} cartuchos cargados` : 'Ningún cargador compatible con hueco'); this.after(); }
  unload(mag) {
    const id = 'ammo_' + mag.ammo; if (!ITEMS[id]) return; let left = mag.count;
    for (const b of this.inv.all()) if (b.def.id === id && b.count < b.def.cap && left > 0) { const k = Math.min(left, b.def.cap - b.count); b.count += k; left -= k; }
    while (left > 0) { const b = mkItem(id, { count: Math.min(left, ITEMS[id].cap) }); left -= b.count; if (!this.inv.add(b)) this.toGround(b); }
    mag.count = 0; this.after();
  }
  toGround(it) { const a = this.g.player.a, box = this.g.loot.drop(a.x, a.y, it); if (!this.loot) { this.loot = box; this.near = [box]; this.go(); } else if (!this.near.includes(box)) this.near.push(box); }
  after() { const a = this.g.player.a; a.gunsFromInv(); a.syncMags(); this.g.hud?.invChanged?.(); this.g.loot.commit(this.loot); }
  // lo que se está registrando ha cambiado por otro lado (otro jugador, o el anfitrión lo ha confirmado)
  boxChanged(b) { if (this.loot && this.loot.merged) this.loot = this.loot.merged; if (this.open && this.loot === b && !this.drag) this.render(); }
}
