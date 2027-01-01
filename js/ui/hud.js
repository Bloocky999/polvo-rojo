// HUD: estado físico por zonas, sangre/resistencia/placas, arma y cargadores reales,
// brújula, objetivo, retícula que refleja la dispersión real y avisos de dirección de impacto.
import { FAN } from '../sim/claymore.js';
import { arena } from '../core/arena.js';
import { rough, ROUGH, RFILL, SLIPS, canCheck } from '../sim/mags.js';
import { DOG, pawPips } from './dogBody.js';
import { drawSigns } from './dogSign.js';
import { teamOf, TEAMS } from '../sim/cmd.js';
import { TCOL } from './ronmenu.js';
import { EMPK } from '../sim/emplacements.js';
import { clamp, TAU, store } from '../core/util.js';
import { ammoIn, HEAVY73, hotOf } from '../sim/weapons.js';
import { FieldMap } from './fieldmap.js';
import { VehHud } from './vehhud.js';
import { MortarPanel } from './mortar.js';
import { ui, onUi, col as C, icon, esc } from './kit.js';
import { rock } from '../sim/explosives.js';
import { MiniMap } from './minimap.js';
import { ROLES, ITEMS, lowAmmo } from '../sim/items.js';
import { POSTS, POST_OF } from '../sim/units.js';
import { Scent } from './scent.js';
import { AMMO } from '../sim/weapons.js';
import { drawIcon } from './inventory.js';
import { hasArt } from './guns.js';
import { drawBuilt, fitKey } from './parts.js';
import { rankIx, rankOf } from '../sim/vet.js';
// los textos se escriben muchas veces por segundo, casi siempre iguales: la página solo se toca cuando cambian
const EL = new Map(), TXT = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent'), HTM = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'), WHOLE = new Set(['sqRows', 'tags', 'mags', 'objS']);
const calm = (e, id) => { let was = null; Object.defineProperty(e, 'textContent', { configurable: true, get() { return TXT.get.call(e); }, set(v) { v = String(v ?? ''); if (TXT.get.call(e) !== v || e.childElementCount) { was = null; TXT.set.call(e, v); } } }); if (WHOLE.has(id)) Object.defineProperty(e, 'innerHTML', { configurable: true, get() { return HTM.get.call(e); }, set(v) { if (v !== was) { was = v; HTM.set.call(e, v); } } }); return e; };
const $ = (id) => { let e = EL.get(id); if (e && e.isConnected) return e; e = document.getElementById(id); if (e) EL.set(id, calm(e, id)); return e; }, h2 = (gun) => hotOf(gun) > 0.6;

const g_at = (v) => v.toWorld(...v.def.trunk.at);
export class HUD {
  constructor(game) {
    this.g = game; this.geo = 1; { const R = new ResizeObserver(() => (this.geo = 1)); R.observe($('obj')); R.observe($('squad')); arena.add(() => R.disconnect()); } this.ov = $('ov'); this.ox = this.ov.getContext('2d'); this.cmp = $('cmp').getContext('2d');
    this.ids = ['shade', 'obj', 'mini', 'compass', 'status', 'weapon', 'prompt', 'squad', 'radio', 'orders', 'quick']; this.qIcons = {}; this.msgs = []; this.toastT = 0; this.domT = 0; this.goals = []; this.mm = new MiniMap(game); this.car = new VehHud(game); this.field = new FieldMap(game); this.mort = new MortarPanel(game); this.scent = new Scent(game); this.on = {}; for (const [i, k] of [['icBlood', 'hurt'], ['icStam', 'lung'], ['icPlate', 'plate']]) $(i).innerHTML = icon(k); onUi(() => { this.qKey = null; for (const k in this.qIcons) delete this.qIcons[k]; });
    arena.on(window, 'resize', () => this.resize()); this.resize();
  }
  resize() { const d = Math.min(devicePixelRatio || 1, 2); this.ov.width = innerWidth * d; this.ov.height = innerHeight * d; this.ov.style.width = innerWidth + 'px'; this.ov.style.height = innerHeight + 'px'; this.ox.setTransform(d, 0, 0, d, 0, 0); }
  show(v) { for (const id of this.ids) $(id).hidden = !v; document.body.classList.toggle('playing', v); if (!v) this.ox.clearRect(0, 0, innerWidth, innerHeight); }
  // dato que se enseña un rato cuando cambia: k, su nombre; v, lo que se vigila; s, cuántos segundos aguanta
  fresh(k, v, s) { const o = this.on[k] || (this.on[k] = { v, t: 0 }); if (o.v !== v) { o.v = v; o.t = this.g.time + s; } return ui.hud === 'fijo' || this.g.time < o.t || (o.t === 0 && this.g.time < s + 4) || this.g.mapOpen; }
  // ---------------------------------------------------------------- aviso de acción: cada tecla va clavada sobre lo que se usa con ella, la F en la puerta
  // y la E en el asiento o en la ametralladora. Es casi transparente y se aclara la que tiene cerca el
  // puntero. Lo que no está en ningún sitio concreto (curarse, granadas) sale abajo, en el centro. En Ajustes, HUD «Siempre» las deja opacas
  spots(pc) {
    if (this._sp && this._sp.pc === pc) return this._sp; const at = (k, o) => o && { k: k + (o.id ?? ''), f: () => { const c = !o.alive && o._bc; return c ? [c[0], c[1]] : [Math.abs((o._dx ?? 1e9) - o.x) < 3 ? o._dx : o.x, Math.abs((o._dy ?? 1e9) - o.y) < 3 ? o._dy : o.y]; } };
    return (this._sp = { pc, at, door: { k: 'puerta', f: () => pc.door && [pc.door.cx, pc.door.cy] }, act: { k: 'accion', f: () => pc.actN && [pc.actN.x, pc.actN.y] }, vault: { k: 'salto', f: () => { const q = pc.vlt; return q && [(pc.a.x + q.x) / 2, (pc.a.y + q.y) / 2]; } },
      seat: (v, s) => { const q = v.def.seats[s], M = q.gun !== undefined && v.guns[q.gun]; return { k: 'plaza' + v.id + s, f: () => (M ? [M.x, M.y] : v.toWorld(q.x, q.y)) }; },
      vdoor: (v, i) => ({ k: 'vp' + v.id + i, f: () => { const q = v.def.doors[i], a = q.dir + (v.doors[i].open && !q.drop ? q.swing * q.max : 0), x = q.hinge[0] + Math.cos(a) * q.len / 2, y = q.hinge[1] + Math.sin(a) * q.len / 2; return q.drop ? v.toWorld(x - 0.2, y) : v.toWorld(x, y + Math.sign(q.hinge[1]) * 0.06); } }),
      trunk: (v) => v && { k: 'caja' + v.id, f: () => g_at(v) } });
  }
  prompt(pr, alert, a) {
    const el = $('prompt'), touch = document.body.classList.contains('touch'), t = performance.now() / 1000, full = touch || ui.hud === 'fijo', key = alert + JSON.stringify(pr.map((q) => [q[0], q[1], q[2] && q[2].k]));
    if (key !== this.prKey) {
      this.prKey = key; this.prT = t; this.pk = [];
      if (touch) el.innerHTML = pr.map(([k, x]) => `<span>${k ? `<kbd>${k}</kbd>` : ''}${x}</span>`).join('');
      else {
        const G = new Map(); for (const q of pr) { const s = q[2] ? q[2].k : ''; if (!G.has(s)) G.set(s, []); G.get(s).push(q); } el.innerHTML = '';
        for (const [s, L] of G) {
          const b = document.createElement('div'); b.className = s ? 'pkW' : 'pkB'; b.innerHTML = L.map(([k, x]) => { const m = /^mantén /.test(k); return `<span>${k ? `<kbd${m ? ' class="hold"' : ''}>${k.replace(/^mantén /, '')}</kbd>` : ''}<i>${m ? 'Mantén: ' + x[0].toLowerCase() + x.slice(1) : x}</i></span>`; }).join(''); el.append(b);
          if (s) this.pk.push({ b, f: L[0][2].f, w: b.querySelector('kbd')?.offsetWidth || 15 });
        }
      }
    }
    const k0 = pr.length ? pr[0][0] : '', min = !full && !alert && !!k0 && !/^suelta/.test(k0) && t - this.prT > 2.6, c = 'hud' + (alert ? ' alert' : '') + (full ? ' full' : '') + (min ? (a.veh && k0 !== 'R' ? ' off' : ' min') : ''); if (el.className !== c) el.className = c;
  }
  // cada fotograma, cada tecla a su sitio. Si dos caen encima, la segunda baja
  pin(R, inp) { if (!this.pk || !this.pk.length) return; const P = []; for (const q of this.pk) { const p = q.f(); if (!p) { q.b.style.opacity = 0; continue; } let [x, y] = R.toScreen(p[0], p[1]); for (const o of P) if (Math.abs(o[0] - x) < 70 && Math.abs(o[1] - y) < 18) y = o[1] + (y < o[1] ? -19 : 19); P.push([x, y]); const md = Math.hypot(inp.sx - x - 24, inp.sy - y), op = ui.hud === 'fijo' ? 1 : md < 46 ? 1 : md < 150 ? 1 - (md - 46) / 104 * 0.28 : 0.72; q.o = (q.o ?? 0.3) + (op - (q.o ?? 0.3)) * 0.25; q.b.style.opacity = q.o.toFixed(2); q.b.style.transform = `translate(${(x - q.w / 2).toFixed(1)}px,${(y - 7.5).toFixed(1)}px)`; } }
  // las teclas de cada plaza, solo las tres primeras veces que se ocupa
  carKeys(a, Q) { const k = 'plaza' + (a.seat === 0 ? 0 : a.mount ? 1 : 2) + (Q.def.body.ifv ? 'b' : ''), id = Q.id + ':' + a.seat, S = this.seen || (this.seen = store.get('seen', {})); if (id !== this.ckId) { this.ckId = id; this.ckT = (S[k] || 0) < 3 ? this.g.time + 6 : 0; if (this.ckT) { S[k] = (S[k] || 0) + 1; store.set('seen', S); } } return this.g.time < this.ckT || ui.hud === 'fijo'; }
  // las teclas del perro, solo al empezar las tres primeras partidas
  dogTips(g) { if (this.dgT === undefined) { const S = this.seen || (this.seen = store.get('seen', {})); this.dgT = (S.perro || 0) < 3 ? g.time + 14 : 0; if (this.dgT) { S.perro = (S.perro || 0) + 1; store.set('seen', S); } } return this.dgT; }
  toast(t) { const el = $('toast'); el.textContent = t; el.style.opacity = 1; this.toastT = 2.2; }
  // mensajes de radio del equipo (los tres últimos, se desvanecen)
  squadMsg(name, text) {
    const el = document.createElement('div'); el.innerHTML = `<b>${esc(name)}</b>${text}`; if (name === 'Mando') el.className = 'mando'; $('radio').appendChild(el); const m = { el, t: 5 }; this.msgs.push(m);
    while (this.msgs.length > 4) { const o = this.msgs.shift(); o.el.remove(); }
  }
  // recorre el inventario: dos veces por segundo basta
  isLow(a) { const t = this.g.time; if (!(Math.abs(t - (this.lowT ?? -9)) < 0.5)) { this.lowT = t; this.lowV = lowAmmo(a); } return this.lowV; }
  // a ojo: no hay número. Tras comprobar el cargador se ve su dibujo, más o menos por dónde va, unos segundos. Vacío sí se nota: el cerrojo se queda atrás
  byEye(a, gun, cnt) {
    $('rnd').classList.add('eye'); const S = gun.seen, t = this.g.time, on = S && t - S.t < 7, busy = a.act && a.act.type === 'magchk', k = cnt === 0 ? 'v' : on ? 's' + S.k : busy ? 'b' : 'q'; if (this.eyeK === k + gun.id && $('rnd').firstChild) return; this.eyeK = k + gun.id; const e = $('rnd');
    e.innerHTML = k === 'v' ? '<span class="eyeW">Vacío</span>' : on ? `<span class="eyeW">${ROUGH[S.k]}</span><i class="eyeM"><u style="height:${RFILL[S.k] * 100}%"></u></i>` : busy ? '<i class="eyeM"></i>' : '<span class="eyeH"><kbd>R</kbd>mantener</span>';
  }
  // dónde va a posarse el helicóptero y cuánto le falta; si queda fuera de la pantalla, pegado al borde
  evacMark(x, R) {
    const E = this.g.evac, S = E && E.S, a = this.g.player.a; if (!S || S.leg !== 1 || S.ph > 2 || a.ride) return; let [sx, sy] = R.toScreen(S.x, S.y); const m = 46, W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2, k = Math.min(1, (W / 2 - m) / Math.max(1, Math.abs(sx - cx)), (H / 2 - m) / Math.max(1, Math.abs(sy - cy))); sx = cx + (sx - cx) * k; sy = cy + (sy - cy) * k; const left = S.ph === 0 ? Math.max(0, S.eta - S.t) + 12.5 : S.ph === 1 ? 12.5 - S.t : Math.max(0, 45 - S.t), t = S.ph === 2 ? `Se va en ${Math.ceil(left)} s` : `${Math.ceil(left)} s`;
    x.save(); x.lineWidth = 1.6; x.strokeStyle = 'rgba(12,12,12,.8)'; x.fillStyle = 'rgba(146,201,134,.95)'; x.beginPath(); x.arc(sx, sy, 11, 0, 6.3); x.fill(); x.stroke(); x.fillStyle = '#10130f'; x.font = '700 13px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H', sx, sy + 1); x.font = '600 12px sans-serif'; const tw = x.measureText(t).width; x.fillStyle = 'rgba(12,12,12,.6)'; x.fillRect(sx - tw / 2 - 5, sy + 15, tw + 10, 17); x.fillStyle = '#e8ece4'; x.fillText(t, sx, sy + 24); x.restore();
  }
  mateName(o) { if (!o) return ''; if (o === this.g.player.a) return 'ti'; const m = (this.g.mates || this.g.squad || []).find((q) => q.a === o); return m ? m.name : o.hostage ? 'el rehén' : 'compañero'; }
  showOrders() { this.ordT = 4; }
  orderMark(x, y, type) { this.mark = { x, y, type, t: 1.6 }; this.showOrders(); }
  // la silueta de abajo a la izquierda: de persona, o la del perro si es lo que se lleva
  figure(a) { const k = a.k9 ? 'k' + a.lives : 'h'; if (k === this.figK) return; const e = $('body'); if (!this.figK) this.fig0 = [e.innerHTML, e.getAttribute('viewBox')]; this.figK = k; const D = a.k9 ? DOG : null; e.innerHTML = D ? D.svg + (a.lives < 3 ? pawPips(a.lives) : '') : this.fig0[0]; e.setAttribute('viewBox', D ? D.box : this.fig0[1]); }
  update(dt, inp) {
    const g = this.g, pc = g.player, a = pc.a, gun = a.gun, H = a.health; if (g.ended) return;
    this.toastT -= dt; if (this.toastT < 0.6) $('toast').style.opacity = Math.max(0, this.toastT / 0.6);
    this.domT -= dt;
    if (this.domT <= 0) {
      this.domT = 0.08;
      let hurt = false; document.body.classList.toggle('k9', !!a.k9); this.figure(a);
      for (const k of ['head', 'thorax', 'stomach', 'armL', 'armR', 'legL', 'legR']) {
        const f = clamp(H.p[k] / H.max[k], 0, 1), bleed = H.bleeds.some((b) => b.part === k); if (f < 0.97 || bleed) hurt = true;
        const c = f <= 0 ? '#1a1010' : bleed ? C('no') : f > 0.8 ? '#b9bab0' : f > 0.45 ? C('wa') : C('no');
        $('b_' + k).setAttribute('fill', c);
      }
      $('body').classList.toggle('off', ui.hud === 'din' && !hurt && !H.frac.size && !(a.k9 && a.lives < 3));
      // constantes: la sangre siempre; aliento y placa solo cuando cuentan
      const bl = clamp((H.blood - 2700) / 2300, 0, 1); $('blood').style.width = bl * 100 + '%'; $('blood').style.background = H.blood < 3800 ? C('no') : H.blood < 4500 ? C('wa') : ''; $('vBlood').classList.toggle('fade', ui.hud === 'din' && H.blood > 4950);
      $('bloodV').textContent = H.blood < 4950 ? (H.blood / 1000).toFixed(1) + ' l' : '';
      $('stam').style.width = pc.stamina * 100 + '%'; $('vStam').classList.toggle('fade', pc.stamina > (ui.hud === 'din' ? 0.75 : 2)); $('stam').style.background = pc.stamina < 0.25 ? C('wa') : '';
      $('plate').style.width = clamp(H.plate, 0, 100) + '%'; $('vPlate').classList.toggle('fade', !H.plateClass || (H.plate > 98 && ui.hud === 'din') || !(this.fresh('plate', Math.round(H.plate), 9) || H.plate < 35)); $('plateV').textContent = Math.round(Math.max(0, H.plate)) + ' %'; $('plate').style.background = H.plate < 35 ? C('wa') : '';
      const tags = []; const br = H.bleedRate();
      if (br > 0) tags.push(`<span class="tag bad">${br > 9 ? 'Hemorragia grave' : 'Hemorragia'} ${Math.round(br * 60)} ml/min</span>`);
      if (a.downed) tags.push('<span class="tag bad">Caído</span>');
      if (H.painEff > 0.45) tags.push('<span class="tag warn">Dolor</span>'); if (H.frac.size) tags.push(`<span class="tag warn">Fractura${H.frac.size > 1 ? 's' : ''}</span>`); if (H.painkT > 0) tags.push(`<span class="tag">Analgésico ${Math.ceil(H.painkT)} s</span>`); if (H.tq.size) tags.push('<span class="tag">Torniquete</span>'); if (a.supp > 0.35) tags.push('<span class="tag warn">Bajo fuego</span>');
      if (!a.act && !a.mount && !a.veh && a.role !== 'ammo' && !a.k9 && a.alive && !a.downed && !pc.treated && this.isLow(a) && (g.squad.some((m) => m.a.alive) || g.humans.length > 1 || (g.troops || []).some((q) => q.a.alive))) tags.push('<span class="tag warn">Te queda poca munición. K: pedirla</span>');
      if (a.act?.supply) tags.push(`<span class="tag">Pasando munición a ${this.mateName(a.act.target)}</span>`); else if (pc.bandT >= 0) tags.push(`<span class="tag">${a.act?.type === 'aid' ? 'Atendiendo a ' + this.mateName(a.act.target) : 'Tratándote'}</span>`);
      if (pc.treated) { const who = g.actors.find((o) => o.act && o.act.type === 'aid' && o.act.target === a); tags.push(`<span class="tag warn">${who && who.act.supply ? 'Te pasan munición' : 'Te están curando'}: quieto</span>`); } if (gun.reload >= 0) tags.push(gun.fum ? `<span class="tag warn">${SLIPS[gun.fum.k]}</span>` : `<span class="tag">${gun.fast ? 'Recarga de emergencia' : gun.empty ? 'Recarga en vacío' : 'Recarga táctica'}</span>`);
      $('tags').innerHTML = tags.join('');
      // arma
      $('wName').textContent = a.glMode ? 'M203' : gun.w.name.split(/ · | \+ /)[0] + (gun.sil ? ' SD' : ''); { const ak = gun.id + fitKey(gun); if (this.artK !== ak) { this.artK = ak; const c = $('wArt'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); c.hidden = !hasArt(gun.id); if (!c.hidden) drawBuilt(x, gun.id, gun, c.width, c.height, 0.01); } } const left = ammoIn(gun), eye = ui.mag === 'chk' && canCheck(gun) && !a.mount; if (!eye) { $('rnd').textContent = left; this.eyeK = ''; }
      const cnt = gun.mag + gun.chamber; $('rnd').className = 'rnd' + (cnt === 0 ? ' out' : !eye && cnt <= Math.ceil(gun.w.mag * 0.2) ? ' low' : '');
      if (eye) this.byEye(a, gun, cnt);
      const TW = a.mount && a.mount.list ? a.mount : null, TC = TW && TW.sel === 0; $('mags').innerHTML = TC ? `<em>${HEAVY73.pg15v.short} ${TW.am.pg15v}, ${HEAVY73.og15v.short} ${TW.am.og15v}</em>` : gun.w.tube ? `<em>+${gun.mags[0] || 0} cartuchos</em>` : gun.mags.slice(0, 9).map((m) => `<span><u style="height:${eye ? RFILL[rough(m, gun.w.mag)] * 100 : Math.min(100, (m / gun.w.mag) * 100)}%"></u></span>`).join('') + (gun.mags.length > 9 ? `<em>+${gun.mags.length - 9}</em>` : '');
      { const gl = !a.glMode && !a.mount && a.primary && a.primary.gl; $('wCal').textContent = TC ? HEAVY73[TW.main.chamber ? TW.main.ammo : TW.want].name + (TW.main.chamber ? ', en recámara' : ', cargando') : ((gun.ammo && AMMO[gun.ammo] && AMMO[gun.ammo].name.replace(gun.w.cal, '').replace(/^[ ,]+/, '')) || gun.w.cal) + (gun.prefAmmo && gun.prefAmmo !== gun.ammo && AMMO[gun.prefAmmo] ? ' → ' + AMMO[gun.prefAmmo].short : '') + (gl ? `, 40 mm ×${gl.mag + gl.chamber + gl.mags.length}` : a.glMode ? ', V: fusil' : ''); }
      { const h = hotOf(gun), sv = gun.sil && (gun.ch || 0) > (gun.heat || 0), bad = gun.sil && gun.cw >= 1; $('wHeat').style.width = h * 100 + '%'; $('wHeat').style.background = h > 0.85 ? C('no') : h > 0.6 ? C('wa') : ''; const A = a.act && a.act.type;
        const stt = TW && !TW.ok() ? (TW.v.hp[TC ? 'gun' : 'pkt'] <= 0 ? 'Averiada' : 'Cañón obstruido') : TC && TW.ld > 0 ? `Cargando ${Math.round(TW.ld * 100)} %` : A === 'clear' ? 'Desencasquillando' : A === 'canon' ? 'Enroscando el supresor' : A === 'canoff' ? 'Quitando el supresor' : A === 'barrel' ? (a.act.n || 'Cambiando cañón') : gun.jam ? 'Encasquillada: R' : gun.hot ? (gun.w.barrel ? 'Al rojo: mantén R' : 'Sobrecalentada') : bad ? 'Supresor reventado: O' : sv && h > 0.8 ? 'Supresor al rojo' : gun.sil && gun.cw > 0.4 && h > 0.3 ? 'Supresor quemado' : h > 0.65 ? 'Caliente' : '';
        $('wState').textContent = stt; $('wState').style.color = h > 0.65 && !gun.jam && !gun.hot ? C('wa') : ''; $('wHeatRow').classList.toggle('fade', h < 0.22 && !stt); }
      // barra de atajos 4-7
      if (a.inv) { const key = a.inv.quick.map((id) => id + ':' + (id ? a.inv.count((i) => i.def.id === id) : 0)).join('|'); if (key !== this.qKey) { this.qKey = key; const host = $('quick'); host.innerHTML = '';
        a.inv.quick.forEach((id, k) => { const n = id ? a.inv.count((i) => i.def.id === id) : 0, b = document.createElement('div'); b.className = 'qb' + (id && n ? '' : ' none'); b.innerHTML = `<b>${k + 4}</b>`;
          if (id) { let c = this.qIcons[id]; if (!c) { c = document.createElement('canvas'); c.width = c.height = 80; const x = c.getContext('2d'); x.scale(2, 2); drawIcon(x, { def: ITEMS[id], rot: false }, 40, 40); this.qIcons[id] = c; } const cc = document.createElement('canvas'); cc.width = cc.height = 80; cc.getContext('2d').drawImage(c, 0, 0); b.appendChild(cc); b.insertAdjacentHTML('beforeend', `<i>${n}</i>`); }
          host.appendChild(b); }); } }
      $('wMode').textContent = a.glMode ? '40 mm' : gun.w.modes[gun.mode]; $('wStance').textContent = [a.sprint ? '' : a.crouch ? 'Agachado' : a.walk ? 'Paso lento' : ui.hud === 'fijo' ? 'De pie' : '', pc.rest ? 'arma apoyada' : '', a.overT ? 'a ciegas' : ''].filter(Boolean).join(', ').replace(/^./, (q) => q.toUpperCase());
      { const act = this.fresh('gun', gun.id + left + gun.mode + gun.mags.length + a.glMode, 7) || a.ads || gun.reload >= 0 || gun.jam || h2(gun) || (eye ? cnt === 0 || g.time - (gun.seen ? gun.seen.t : -99) < 7 || (a.act && a.act.type === 'magchk') : cnt <= Math.ceil(gun.w.mag * 0.2)); $('weapon').classList.toggle('dim', !act); $('quick').classList.toggle('dim', !(act || hurt || this.fresh('quick', this.qKey, 6))); }
      // objetivo
      const H2 = g.hostiles || g.ai, alive = H2.filter((x) => x.a.alive).length, tot = H2.length;
      if (!(g.warView && g.warView.o)) $('objT').textContent = g.case ? g.case.n : alive ? 'Neutralizar hostiles' : 'Sector despejado';
      const t = g.time | 0; $('objS').innerHTML = g.case ? '' : `<b>${tot - alive}</b>/${tot}`; $('objBar').style.width = (tot && !g.case ? ((tot - alive) / tot) * 100 : 0) + '%';
      $('objClock').textContent = `${String((t / 60) | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      this.opsPanel();
      // equipo: estado, munición y, si está herido, qué le pasa y a qué distancia
      const MT = g.mates || g.squad;
      if (MT && MT.length) {
        $('sqRows').innerHTML = (g.lead.a ? `<div class="ldr">${g.lead.a === a ? 'Mandas tú' : `Manda <b>${esc(g.lead.name())}</b>`}${g.lead.txt ? `<span>${esc(g.lead.txt)}</span>` : ''}</div>` : '') + MT.map((m) => { const b = m.a, hh = b.health, heavy = hh.bleeds.some((q) => q.heavy), dm = Math.round(Math.hypot(b.x - a.x, b.y - a.y));
          const col = !b.alive ? '#3a2220' : b.downed || heavy ? C('no') : hh.bleeds.length ? C('wa') : C('ok'), need = b.alive && (b.downed || hh.bleeds.length), talk = this.fresh('m' + m.name, m.status, 4);
          const med = !b.alive ? '' : b.downed ? `<span class="med">Caído, ${dm} m</span>` : heavy ? `<span class="med">Sangra, ${dm} m</span>` : hh.bleeds.length ? `<span class="med lb">Herido</span>` : '';
          const am = !b.alive || b.k9 ? '' : m.human ? (b.netAm || '') : m.am ?? b.gun.mag + b.gun.chamber + '/' + b.gun.mags.length;
          const tq = g.case && !m.human ? teamOf(g, m) : '', sel = tq && g.orderMenu && g.orderMenu.tm !== 'oro' && g.orderMenu.tm !== tq;
          return `<div class="row${b.alive ? '' : ' dead'}${need || talk ? ' need' : ''}${sel ? ' otro' : ''}"><span class="bar3" style="background:${col}"></span><span><span class="nm"${tq ? ` style="color:${TCOL[tq]}"` : ''}>${m.name}<small>${g.case ? POSTS[POST_OF[b.role]]?.n || '' : ROLES[b.role]?.tag || ''}${rankIx(m.xp) ? `, ${rankOf(m.xp)}` : ''}</small></span><span class="st">${b.alive ? (b.downed || hh.bleeds.length ? '' : m.status) : 'Baja'}</span>${med}</span><span class="am">${am}</span></div>`; }).join('') + (g.case && g.warView && g.warView.o && g.warView.o.cm ? ['oro', 'rojo', 'azul'].filter((k) => g.warView.o.cm[k] && g.warView.o.cm[k].q).map((k) => `<div class="esp" style="--c:${TCOL[k]}"><b>${TEAMS[k]}, a tu señal</b><span>${esc(g.warView.o.cm[k].q)}</span></div>`).join('') : '') + ((g.warView && g.warView.u) || []).filter((u) => u.f).map((u) => `<div class="row"><span class="bar3" style="background:${C('own')}"></span><span><span class="nm">${esc(u.n)}</span><span class="st">${u.g === 'fight' ? 'En combate' : `Os sigue, a ${Math.round(Math.hypot(u.x - a.x, u.y - a.y))} m`}</span></span><span class="am">${u.c}</span></div>`).join('');
        if (this.geo) { this.geo = 0; $('squad').style.top = this.opZ ? Math.round($('obj').getBoundingClientRect().bottom + 8) + 'px' : ''; const sb = $('squad').getBoundingClientRect(); if (sb.height) $('radio').style.top = Math.round(sb.bottom + 12) + 'px'; } // medir obliga a recolocar la página: solo si algo ha cambiado de tamaño
        const roe = g.squad.find((m) => m.a.alive); if (roe) { $('roe').textContent = roe.roe === 'free' ? 'Fuego libre' : 'Alto el fuego'; $('roe').className = 'roe' + (roe.roe === 'free' ? '' : ' hold'); $('squad').classList.toggle('mini', !(this.ordT > 0 || this.fresh('roe', roe.roe, 5))); } $('squad').hidden = !ui.squad && !MT.some((m) => m.a.alive && (m.a.downed || m.a.health.bleeds.length)); $('compass').hidden = !ui.comp;
      }
      for (const m of this.msgs) { m.t -= 0.08; if (m.t < 1) m.el.style.opacity = Math.max(0, m.t); }
      // aviso contextual: tecla + acción
      const d = pc.door; let pr = [], alert = false; const A = this.spots(pc);
      if (d && a.alive && d.locked && !d.open) pr = g.dkit ? [['mantén F', d.strong ? 'Blindada y cerrada' : 'Cerrada con llave', A.door]] : [['mantén F', 'Patada, está cerrada con llave', A.door]];
      else if (d && a.alive) pr = d.kind === 'shutter' ? [['F', d.open ? 'Bajar persiana' : 'Subir persiana', A.door]] : d.open ? [['F', 'Cerrar', A.door]] : d.kind === 'door' ? g.dkit ? (d.charge ? [['9', 'Volar la carga', A.door], ['mantén F', 'Retirarla', A.door]] : d.wedge ? [['mantén F', 'Atrancada', A.door]] : [['F', 'Abrir', A.door], ['mantén F', 'Más', A.door]]) : [['F', 'Abrir', A.door], ['mantén F', 'Patada', A.door]] : [['F', 'Abrir', A.door]];
      const Q = a.veh, S0 = Q && Q.def.seats[a.seat]; if (Q && a.seat >= 0 && !this.carKeys(a, Q)) pr = Q.engine || a.seat ? [] : [['R', 'Arrancar']]; else if (Q) { const fire = S0.fire ? [['Clic', S0.port ? 'Disparar por la tronera' : 'Disparar']] : []; pr = a.seat === 0 ? (Q.engine ? [['E', 'Bajar'], ['1–' + Math.min(9, Q.seats.length), 'Plaza'], ['L', 'Luces'], ...(Q.def.body.ifv ? [['C', 'Escotilla'], ['G', 'Humo']] : [])] : [['R', 'Arrancar']]) : a.mount && a.mount.list ? [['Clic', 'Disparar'], ['V', a.mount.sel ? 'Al cañón' : 'A la coaxial'], a.mount.sel ? ['R', 'Cambiar cinta'] : ['J', 'Tipo de proyectil'], ['C', 'Escotilla'], ['E', 'Bajar']] : a.mount ? [...(a.mount.o.ring ? [['A D', 'Girar el anillo']] : []), ['Clic', 'Disparar'], ['R', 'Cambiar cinta'], ['E', 'Bajar'], ['1–' + Math.min(9, Q.seats.length), 'Plaza']] : fire.concat(S0.hatch ? [['C', 'Escotilla']] : [], [['E', 'Bajar'], ['1–' + Math.min(9, Q.seats.length), 'Plaza'], ['F', 'Puerta']]); }
      else if (a.trans) pr = [['', a.trans.d < 0 ? 'Bajando' : a.trans.d ? 'Subiendo' : 'Cambiando de plaza']];
      else if (a.act && a.act.type === 'extract') pr = [['E', 'Soltarlo']];
      else if (pc.cas && a.alive && !a.mount) { const o = pc.cas.o, R = pc.car; pr = [['E', `Sacar a ${o.team === a.team ? this.mateName(o) : 'un miliciano'}, ${o.alive ? 'malherido' : 'muerto'}`, A.at('caso', o)]]; if (R && R.seat >= 0) pr.push(['Mayús+E', 'Subir', A.seat(R.v, R.seat)]); if (R && R.A.door !== undefined) pr.push(['F', R.v.doors[R.A.door].open ? 'Cerrar' : 'Abrir', A.vdoor(R.v, R.A.door)]); }
      else if (g.drag.of(a)) pr = [['E', 'Soltarlo'], ...(pc.door ? [['F', pc.door.open ? 'Cerrar' : 'Abrir', A.door]] : [])];
      else if (pc.drg && a.alive && !a.busy) { const n = this.mateName(pc.drg); pr = [['E', `Arrastrar a ${n}`, A.at('caido', pc.drg)], ['H', 'Atenderlo', A.at('caido', pc.drg)]]; if (pc.car && pc.car.seat >= 0) pr.push(['Mayús+E', 'Subir', A.seat(pc.car.v, pc.car.seat)]); if (d) pr.push(['F', d.open ? 'Cerrar' : 'Abrir', A.door]); }
      else if (pc.car && a.alive && !a.mount) { const R = pc.car, gs = R.v.def.seats.findIndex((q) => q.gun !== undefined); pr = [R.seat < 0 ? ['', 'Sin plazas libres por este lado'] : ['E', R.v.def.seats[R.seat].name, A.seat(R.v, R.seat)]]; if (R.seat >= 0 && gs >= 0 && R.seat !== gs && R.A.seats.includes(gs) && g.vehicles.empty(R.v, gs)) pr.push(['Mayús+E', R.v.def.body.ifv ? 'Torre' : 'Ametralladora', A.seat(R.v, gs)]); if (R.A.door !== undefined) pr.push(['F', R.v.doors[R.A.door].open ? 'Cerrar' : 'Abrir', A.vdoor(R.v, R.A.door)]); }
      else if (a.mount) pr = [['Clic', 'Disparar'], ['R', 'Cambiar cinta'], ['F', 'Dejar el arma']];
      else if (pc.fell && a.alive && !a.busy) pr = [['F', 'Enderezar ' + (pc.fell.stock ? 'el mortero' : 'la ' + (EMPK[pc.fell.kind] || EMPK.pkm).s), A.at('arma', pc.fell)]];
      else if (pc.emp && a.alive) pr = [['F', 'Usar ' + (EMPK[pc.emp.kind] || EMPK.pkm).n, A.at('arma', pc.emp)], ...(pc.emp.port && !a.carry ? [['mantén F', 'Recogerla', A.at('arma', pc.emp)]] : [])];
      if (pc.vlt && !pc.vlt.no && a.alive && !a.busy && (!pr.length || pr[0][0] !== 'E')) pr = [...pr, [pr.some((q) => q[0] === 'F') ? 'Espacio' : 'F', pc.vlt.win ? 'Entrar por la ventana' : 'Saltar', A.vault]];
      if (!pr.length && a.alive && !a.mount && !a.veh) {
        // un compañero herido al lado tiene prioridad sobre registrar cuerpos
        const pat = g.medUI && !a.busy ? g.medUI.bestPatient() : null, sup = a.role === 'ammo' && !a.busy ? pc.supplyTarget() : null;
        if (sup && sup.low) pr = [['K', `Dar munición a ${this.mateName(sup.o)}, va corto`, A.at('sup', sup.o)]];
        else if (pat && pat !== a) pr = [['H', `Atender a ${this.mateName(pat)}${pat.downed ? ', caído' : pat.health.bleeds.some((q) => q.heavy) ? ', sangra mucho' : pat.health.bleeds.length ? ', sangra' : ''}`, A.at('pat', pat)]];
        else { let dead = 0, more = 0, body = null, bd = 9; for (const o of g.actors) { if (o.alive || o === a || o.human || o.team === 2 || o.veh || o.gone) continue; const d = Math.hypot(o.x - a.x, o.y - a.y); if (d < 1.7) { dead++; if (d < bd) { bd = d; body = o; } } else if (d < 5.5) more++; } const pile = g.loot.pileAt(a.x, a.y); if (dead) pr = [['Tab', dead + more > 1 ? `Registrar, ${dead + more} cuerpos cerca` : 'Registrar el cuerpo', A.at('muerto', body)]]; else if (pile) pr = [['Tab', 'Recoger del suelo', A.at('suelo', pile)]]; }
      }
      if (!pr.length && a.alive && H.bleeds.length && !a.busy) pr = [['H', 'Curarte'], ['Espacio', 'en el menú: tratar todo']];
      if (a.alive && !a.trans && !a.mount && !a.mort && g.vehicles.list.length) { const v = g.cargo.reach(a); if (v && (!a.veh || pr.length)) pr = [...pr, ['Tab', v.def.trunk.lid ? 'Maletero' : 'Carga', a.veh ? null : A.trunk(v)]]; }
      if (a.mort) pr = []; else if (a.act && a.act.type === 'mortar') pr = [['', a.act.stow ? (a.act.stow === 1 ? 'Guardando ' + (a.carry ? g.cargo.nameOf(a.carry) : '') : 'Sacándola del vehículo') : `${a.act.right ? 'Enderezando' : a.carry ? 'Montando' : 'Recogiendo'} ${a.act.trip ? 'la ' + EMPK[a.act.trip].s : 'el mortero'}`]]; else if (pc.tube && a.alive && !a.veh) pr = [['F', `Usar el mortero, ${pc.tube.left} granadas`, A.at('tubo', pc.tube)], ['mantén F', 'Recogerlo', A.at('tubo', pc.tube)]]; else if (a.carry && a.alive && !a.veh && g.cargo.slot(a)) pr = [['mantén F', `Guardar ${g.cargo.nameOf(a.carry)}`, A.trunk(g.cargo.slot(a))]];
      else if (a.carry && a.alive && !a.veh && !pr.length) pr = [['mantén F', `Montar ${a.carry.trip ? 'la ' + EMPK[a.carry.kind].s : 'el mortero'}`]];
      if (!pr.length && a.alive && pc.overHint) pr = pc.overHint > 0 ? (a.overT ? [] : [['mantén Espacio', 'Disparar por encima, a ciegas']]) : a.overT ? [['', 'Demasiado alto para pasar el arma por encima']] : [];
      if (pc.gHold) { const L = pc.nades(), NN = { frag: ['Lanzar granada', 'Fragmentación'], stun: ['Lanzar aturdidora', 'Aturdidora'], cs: ['Lanzar gas CS', 'Gas CS'], taser: ['Disparar el táser', 'Táser'], pimienta: ['Rociar', 'Espray de pimienta'], claymore: ['Clavar la Claymore, con mando', 'Claymore con mando'], claywire: ['Clavar la Claymore, con cable trampa', 'Claymore con cable'] }; pr = [['suelta G', NN[pc.nade][0]], ...(L.length > 1 ? [['J', NN[L[(L.indexOf(pc.nade) + 1) % L.length]][1]]] : []), ['clic izq.+der.', 'Cancelar']]; }
      else if (a.alive && !a.veh && g.clays.L.length && pr.length < 3) { const n = g.clays.held(a).length; if (n) pr = [...pr, ['9', n > 1 ? `Hacer saltar la Claymore más cercana a la mira (${n})` : 'Hacer saltar la Claymore']]; }
      if (g.gas && a.alive && !a.mask && !pc.gHold && g.gas.L.length && (a.gasK > 0.05 || g.gas.at(a.x, a.y) > 0.02) && g.gas.has(a)) { pr = [['P', 'Ponerte la máscara']]; alert = true; } else if (g.gas && a.mask && !g.gas.L.length && !pr.length) pr = [['P', 'Quitarte la máscara']];
      if (a.k9) { pr = pc.hints().map(([k, t, p]) => [k, t, p && { k: 'pe' + k + Math.round(p.x) + ',' + Math.round(p.y), f: () => [p.x, p.y] }]); if (!pr.length && g.time < this.dogTips(g)) pr = [['Clic der.', 'Oler'], ['Clic', 'Morder'], ['Espacio', 'Ladrar'], ['C', 'Sentarse']]; }
      { const near = g.explosives && g.explosives.list.find((o) => (o.kind === 'frag' || o.kind === 'stun' || o.kind === 'cs') && !o.done && Math.hypot(o.x - a.x, o.y - a.y) < 9); if (near) { pr = [['', near.kind === 'cs' ? (a.mask ? 'Gas' : 'Gas: P, la máscara') : near.kind === 'stun' ? 'Aturdidora: no la mires' : '¡Granada cerca!']]; alert = true; } }
      if (pc.actN && pc.actN.id === 'radio' && a.alive) { if (pc.recOK) pr = [['F', pc.actN.l, A.act]]; } else if (pc.actN && a.alive && !alert && pc.recOK) { const q = [pc.actN.now ? 'F' : 'mantén F', pc.actN.l, a.veh ? null : A.act]; pr = a.veh ? [q, ...pr.filter(([k]) => k !== 'F').slice(0, 2)] : [q, ...pr.filter(([k]) => k === 'F').slice(0, 1)]; }
      this.prompt(pr, alert, a, pc, d);
      // las órdenes del equipo se enseñan al principio y cuando se usan; luego se apartan
      this.ordT = (this.ordT ?? 9) - 0.08; $('orders').classList.toggle('fade', !ui.orders || this.ordT <= 0 || !!g.mapOpen); this.field.watch(); if (a.nvg !== this.nvT) { this.nvT = a.nvg; document.body.classList.toggle('nvg', !!a.nvg); }
      if (g.showFps) { $('fps').hidden = false; $('fps').textContent = (1000 / g.renderer.frameMs).toFixed(0) + ' FPS, ' + Math.round(g.renderer.iw) + '×' + Math.round(g.renderer.ih); } else $('fps').hidden = true;
    }
    if ((this.carT = (this.carT || 0) - dt) <= 0) { this.carT = 0.07; this.car.update(a); } this.goalList(a); this.mm.goals = this.goals; $('mini').style.setProperty('--mz', { peq: 0.78, gra: 1.3 }[ui.mini] || 1); this.mm.update(this.mmT === undefined ? 0.1 : Math.min(0.2, g.time - this.mmT), g.viewer && g.viewer.alive ? g.viewer : a); this.mmT = g.time; if (ui.comp) this.drawCompass(a); this.mort.update(inp); this.drawOverlay(inp);
  }
  // el abanico de las Claymore: el de la que vas a clavar, y muy tenue el de las ya puestas que tengas cerca
  fans(x, R, a, pc) {
    const g = this.g, draw = (m, r, k, hot) => { const N = 14, P = [R.toScreen(m.x, m.y)]; for (let i = 0; i <= N; i++) { const q = m.a - FAN + 2 * FAN * i / N, d = m.d ? m.d[i] : r; P.push(R.toScreen(m.x + Math.cos(q) * d, m.y + Math.sin(q) * d)); } x.beginPath(); P.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath(); x.fillStyle = `rgba(${hot ? '226,90,50' : '214,163,65'},${0.13 * k})`; x.fill(); x.setLineDash([6, 6]); x.lineWidth = 1.2; x.strokeStyle = `rgba(${hot ? '236,110,70' : '224,176,84'},${0.6 * k})`; x.stroke(); x.setLineDash([]); };
    const reach = (m, r) => { const W = g.world, D = []; for (let i = 0; i <= 14; i++) { const q = m.a - FAN + 2 * FAN * i / 14; let d = 0.5; for (; d < r; d += 0.5) { const j = W.idx(m.x + Math.cos(q) * d, m.y + Math.sin(q) * d); if (j < 0 || (W.block[j] && W.top[j] > 0.9)) break; } D.push(d); } return D; };
    if (pc.gHold && pc.nade.startsWith('clay') && pc.gAim) { const an = Math.atan2(pc.gAim.y - a.y, pc.gAim.x - a.x), p = g.clays.spot(a, an); if (p) { p.d = reach(p, 26); draw(p, 26, 1); if (pc.nade === 'claywire') { const s = g.clays.string(p.x, p.y, an), [u, v] = R.toScreen(s[0], s[1]), [q, w] = R.toScreen(s[2], s[3]); x.strokeStyle = 'rgba(240,236,220,.8)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(u, v); x.lineTo(q, w); x.stroke(); } } }
    for (const m of g.clays.L) { const d = Math.hypot(m.x - a.x, m.y - a.y); if (d > 34) continue; if (!m.d) m.d = reach(m, 22); const inn = d < 26 && d > 0.4 && Math.abs(((Math.atan2(a.y - m.y, a.x - m.x) - m.a + 15.708) % 6.2832) - 3.1416) < FAN; draw(m, 22, inn ? 0.75 : 0.26, inn); }
  }
  // brújula: rumbo, y sobre ella los objetivos, la marca y los marcadores propios
  drawCompass(a) {
    const c = this.cmp, W = 448, H = 38, aim = a.aim, g = this.g, b = ((aim * 180 / Math.PI + 90) % 360 + 360) % 360, X = (br) => W / 2 + ((br - b + 540) % 360 - 180) * 2.4, N = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']; c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 3; const t1 = C('t1');
    for (let br = 0; br < 360; br += 5) { const x = X(br); if (x < 4 || x > W - 4) continue; c.globalAlpha = Math.min(1, 1.35 * (1 - Math.abs(x - W / 2) / (W / 2))); const m = br % 15 === 0; c.fillStyle = t1; c.fillRect(x - 0.5, 14, 1, m ? 6 : 3); if (br % 45 === 0) { c.font = `600 ${br % 90 ? 11 : 14}px 'Saira Condensed',sans-serif`; c.fillText(N[br / 45], x, 11); } }
    const tick = (px, py, q) => { const x = X(((Math.atan2(py - a.y, px - a.x) * 180 / Math.PI + 90) % 360 + 360) % 360); if (x < 6 || x > W - 6) return; c.globalAlpha = 1; c.fillStyle = q; c.beginPath(); c.moveTo(x, 22); c.lineTo(x - 4, 29); c.lineTo(x + 4, 29); c.fill(); }, near = { d: 1e9 }; for (const q of this.goals) { tick(q.x, q.y, q.col); const bx = X(((Math.atan2(q.y - a.y, q.x - a.x) * 180 / Math.PI + 90) % 360 + 360) % 360), e = Math.abs(bx - W / 2); if (e < 40 && e < near.d) { near.d = e; near.q = q; near.x = bx; } } if (g.mark) tick(g.mark.x, g.mark.y, C('no')); for (const m of (g.tac && g.tac.mk) || []) tick(m.x, m.y, C('ac'));
    c.globalAlpha = 1; c.fillStyle = C('ac'); c.fillRect(W / 2 - 1, 13, 2, 10); c.font = "600 12px 'Saira Condensed',sans-serif"; if (near.q) { const d = Math.hypot(near.q.x - a.x, near.q.y - a.y); c.fillStyle = near.q.col; c.fillText(`${near.q.t}, ${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km'}`, Math.max(60, Math.min(W - 60, near.x)), 37.5); } else c.fillText(String(Math.round(b) % 360).padStart(3, '0'), W / 2, 36); c.shadowBlur = 0; // el objetivo hacia el que miras, con su nombre
  }
  // sector de la tronera: los dos límites, a dónde apunta el cañón de verdad y si ya está metido
  sector(x, a, R) {
    const V = this.g.vehicles, s = a.veh.def.seats[a.seat], P = (an, r) => R.toScreen(a.lx + Math.cos(an) * r, a.ly + Math.sin(an) * r), K = a.portK || 0; x.save(); x.lineWidth = 1.25; x.strokeStyle = `rgba(235,240,232,${0.22 + 0.3 * K})`; x.setLineDash([6, 6]);
    for (const e of s.fire) { const an = a.veh.h + e, p = P(an, 1), q = P(an, 16); x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); } x.setLineDash([]); if (V && K >= 1) { const p = P(a.aim, 1.2), q = P(a.aim, 9); x.strokeStyle = 'rgba(235,240,232,.4)'; x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); } x.restore();
  }
  drawOverlay(inp) {
    const x = this.ox, g = this.g, pc = g.player, a = pc.a, R = g.renderer; x.clearRect(0, 0, innerWidth, innerHeight);
    if (!a.alive || g.paused || g.mapOpen) return; x.globalAlpha = 1; if (pc.dog) { const t = performance.now() / 1000, dt = Math.min(0.1, t - (this.scT || t)); this.scT = t; this.scent.update(dt, a); this.scent.draw(x, R, a, pc.sniff); this.scent.ears(x, R, a, pc.ear); this.scent.duel(x, R, a, dt); } drawSigns(x, R, g, a); if (g.case && g.orderMenu.paint) { x.save(); g.orderMenu.paint(x, R); x.restore(); }
    const [px, py] = R.toScreen(Math.abs((a._dx ?? 1e9) - a.x) < 3 ? a._dx : a.x, Math.abs((a._dy ?? 1e9) - a.y) < 3 ? a._dy : a.y), mx = inp.sx, my = inp.sy, d = Math.hypot(inp.wx - a.x, inp.wy - a.y);
    this.pin(R, inp);
    const M9 = a.mount, over = M9 && M9.over && M9.o.ring ? M9.over(Math.atan2(inp.wy - M9.y, inp.wx - M9.x)) : 0; this.ovK = clamp((this.ovK || 0) + (Math.abs(over) > 0.03 ? 0.12 : -0.12), 0, 1); if (over) this.ovS = Math.sign(over); // el arma no llega: hay que girar el anillo
    const rad = clamp(Math.tan(pc.spread) * d * R.view0.ppm, 5, 140), noAim = !!a.mort || !!a.k9; if (a.pv && a.veh) this.sector(x, a, R); x.globalAlpha = noAim ? 0 : 1 - this.ovK * 0.65;
    x.lineWidth = 1.5; x.strokeStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(mx, my, rad + 1, 0, TAU); x.stroke();
    x.strokeStyle = a.ads ? 'rgba(235,240,232,0.95)' : 'rgba(225,230,222,0.75)'; x.lineWidth = ui.cross; x.beginPath(); x.arc(mx, my, rad, 0, TAU); x.stroke();
    for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2; x.beginPath(); x.moveTo(mx + Math.cos(an) * (rad + 3), my + Math.sin(an) * (rad + 3)); x.lineTo(mx + Math.cos(an) * (rad + 9), my + Math.sin(an) * (rad + 9)); x.stroke(); }
    x.fillStyle = '#f0f3ee'; x.fillRect(mx - 1, my - 1, 2, 2);
    x.globalAlpha = 1; const gun = a.gun; if (a.k9) { x.fillStyle = 'rgba(240,243,238,.75)'; x.beginPath(); x.arc(mx, my, 2.6, 0, TAU); x.fill(); } const prog = a.act && a.act.type === 'mortar' && a.act.pack ? a.act.t : gun.reload >= 0 ? gun.reload : pc.bandT >= 0 ? pc.bandT : a.act && (a.act.type === 'clear' || a.act.type === 'barrel' || a.act.type === 'canon' || a.act.type === 'canoff' || a.act.type === 'extract' || a.act.type === 'magchk') ? a.act.t : pc.actN && pc.actT > 0 ? pc.actT / pc.actN.d : -1;
    // M203 / RPG: arco (o línea) hasta el punto apuntado, zona de efecto y distancia
    if (gun.w.launcher && a.alive && !g.mapOpen) { const [tx, ty] = R.toScreen(inp.wx, inp.wy), dd = Math.hypot(tx - px, ty - py), dm = Math.hypot(inp.wx - a.x, inp.wy - a.y);
      const K = gun.w.rocket ? rock(gun.ammo) : null, armed = dm >= (K ? K.arm : 14), col = armed ? '214,163,65' : '200,87,75';
      x.strokeStyle = `rgba(${col},0.7)`; x.setLineDash([4, 6]); x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, py);
      if (gun.w.rocket) x.lineTo(tx, ty); else x.quadraticCurveTo((px + tx) / 2, (py + ty) / 2 - Math.min(dd * 0.25, 60) - dm * 0.08, tx, ty); x.stroke(); x.setLineDash([]);
      const rr = (K ? K.R * 0.95 : 5.4) * R.view0.ppm; x.strokeStyle = `rgba(${col},0.55)`; x.beginPath(); x.arc(tx, ty, rr, 0, TAU); x.stroke();
      // zona de rebufo: roja si hay alguien del equipo o una pared demasiado cerca
      if (K && K.back) { const X = g.explosives, bad = X.behind(a, a.aim, 8).some(([o]) => o.team === a.team) || X.wallBehind(a, a.aim) < 4, an = Math.atan2(ty - py, tx - px) + Math.PI, r8 = 8 * R.view0.ppm; x.fillStyle = bad ? 'rgba(220,90,64,.07)' : 'rgba(214,163,65,.02)'; x.strokeStyle = bad ? 'rgba(220,90,64,.38)' : 'rgba(214,163,65,.14)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.arc(px, py, r8, an - 0.5, an + 0.5); x.closePath(); x.fill(); x.stroke(); if (bad) { x.font = '600 12px "Saira Condensed", sans-serif'; x.fillStyle = 'rgba(240,150,125,.8)'; x.textAlign = 'center'; x.fillText('Rebufo: despeja detrás', px + Math.cos(an) * r8 * 0.6, py + Math.sin(an) * r8 * 0.6); x.textAlign = 'left'; } }
      x.font = '500 11px "Saira Semi Condensed", sans-serif'; x.fillStyle = `rgba(${col},0.95)`; x.textAlign = 'center'; x.fillText(`${Math.round(dm)} m${armed ? '' : ', sin armar'}`, tx, ty - rr - 6); x.textAlign = 'left'; }
    // trayectoria de la granada mientras se mantiene G
    if (g.invUI && g.invUI.open && g.invUI.loot && !a.veh) { const b = g.invUI.loot, c = b.actor && b.actor._bc, [bx, by] = R.toScreen(c ? c[0] : b.x, c ? c[1] : b.y), s = 24 + Math.sin(performance.now() / 260) * 2; x.strokeStyle = C('ac'); x.lineWidth = 2; x.beginPath(); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.moveTo(bx + p * s, by + q * (s - 8)); x.lineTo(bx + p * s, by + q * s); x.lineTo(bx + p * (s - 8), by + q * s); } x.stroke(); }
    this.fans(x, R, a, pc); if (pc.gAim && !pc.nade.startsWith('clay')) { const [tx, ty] = R.toScreen(pc.gAim.x, pc.gAim.y), dd = Math.hypot(tx - px, ty - py); x.strokeStyle = 'rgba(214,163,65,0.75)'; x.setLineDash([5, 5]); x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo((px + tx) / 2, (py + ty) / 2 - dd * 0.35, tx, ty); x.stroke(); x.setLineDash([]);
      const rr = (pc.nade === 'cs' ? 3.5 : 4.2) * R.view0.ppm; x.strokeStyle = 'rgba(214,92,70,0.6)'; x.beginPath(); x.arc(tx, ty, rr, 0, TAU); x.stroke(); x.beginPath(); x.arc(tx, ty, 4, 0, TAU); x.stroke(); }
    // caídos dentro de vehículos: aspa gris rojiza el muerto, cruz que late el que aún se puede salvar
    for (const v of g.vehicles.list) { if (v.asleep || Math.hypot(v.x - a.x, v.y - a.y) > 17) continue; for (const o of v.seats) { if (!o || o === a || o.pull || (o.alive && !o.downed) || !(v === a.veh || v._vis || o.team === a.team)) continue; const [ex, ey] = R.toScreen(v.over ? v.x + (o.x - v.x) * 0.5 : o._dx ?? o.x, v.over ? v.y + (o.y - v.y) * 0.5 : o._dy ?? o.y), l = o.alive ? 0.65 + 0.35 * Math.sin(g.time * 5) : 0.9; x.globalAlpha = l; x.fillStyle = 'rgba(12,12,12,.78)'; x.strokeStyle = o.alive ? '#e2604a' : '#a99a92'; x.lineWidth = 1.5; x.beginPath(); x.arc(ex, ey, 8, 0, TAU); x.fill(); x.stroke(); x.lineWidth = 2.2; x.beginPath(); if (o.alive) { x.moveTo(ex - 4, ey); x.lineTo(ex + 4, ey); x.moveTo(ex, ey - 4); x.lineTo(ex, ey + 4); } else { x.moveTo(ex - 3.2, ey - 3.2); x.lineTo(ex + 3.2, ey + 3.2); x.moveTo(ex + 3.2, ey - 3.2); x.lineTo(ex - 3.2, ey + 3.2); } x.stroke(); x.globalAlpha = 1; } }
    // granadas vivas a la vista
    if (g.explosives) for (const o of g.explosives.list) { if ((o.kind !== 'frag' && o.kind !== 'stun' && o.kind !== 'cs') || o.done) continue; const d2 = Math.hypot(o.x - a.x, o.y - a.y); if (d2 > 22 || g.fx.covered(o.x, o.y, o.z) > 0) continue; const [gx, gy] = R.toScreen(o.x, o.y); x.strokeStyle = `rgba(214,92,70,${0.5 + 0.4 * Math.sin(g.time * 14)})`; x.lineWidth = 2; x.beginPath(); x.arc(gx, gy, 12, 0, TAU); x.stroke(); }
    // arma en alto: corchete por encima de la retícula
    if (a.overK > 0.5 && a.alive) { x.strokeStyle = 'rgba(201,178,123,0.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(mx - 12, my - rad - 7); x.lineTo(mx, my - rad - 13); x.lineTo(mx + 12, my - rad - 7); x.stroke(); }
    // el cañón topa con algo: la retícula se apaga y la cruza una raya, porque así no se dispara
    if (a.wall > 0.35 && a.alive && !a.mount && !a.veh) { const s = rad + 5; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 4.5; for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(mx - s * 0.72, my + s * 0.72); x.lineTo(mx + s * 0.72, my - s * 0.72); x.stroke(); x.strokeStyle = 'rgba(224,165,60,.95)'; x.lineWidth = 2.2; } }
    if (this.ovK > 0.02 && M9 && M9.o && M9.o.ring) { // flecha curva hacia donde hay que girar el anillo, con su tecla, y dónde apunta de verdad el cañón
      const s = this.ovS, [cx, cy] = R.toScreen(M9.x + Math.cos(M9.aim) * d, M9.y + Math.sin(M9.aim) * d), r9 = rad + 17, a0 = -Math.PI / 2 - s * 0.62, a1 = -Math.PI / 2 + s * 0.62, hx = mx + Math.cos(a1) * r9, hy = my + Math.sin(a1) * r9, t = a1 + s * Math.PI / 2; x.globalAlpha = this.ovK; for (const [c, w] of [['rgba(0,0,0,.6)', 5], ['rgba(224,190,120,.95)', 2.2]]) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.arc(mx, my, r9, a0, a1, s < 0); x.moveTo(hx + Math.cos(t + 2.5) * 9, hy + Math.sin(t + 2.5) * 9); x.lineTo(hx, hy); x.lineTo(hx + Math.cos(t - 2.5) * 9, hy + Math.sin(t - 2.5) * 9); x.stroke(); } x.lineCap = 'butt';
      if (!g.touch) { x.font = '700 15px "Saira Condensed", sans-serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(238,232,214,.95)'; x.shadowColor = 'rgba(0,0,0,.9)'; x.shadowBlur = 3; x.fillText(s > 0 ? 'D' : 'A', mx, my - r9 - 8); x.shadowBlur = 0; } x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, 5, 0, TAU); x.stroke(); x.strokeStyle = 'rgba(224,190,120,.95)'; x.lineWidth = 1.8; x.stroke(); x.globalAlpha = 1; }
    // arma apoyada: corchete bajo la retícula
    if (pc.rest && a.alive) { x.strokeStyle = 'rgba(201,178,123,0.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(mx - 12, my + rad + 7); x.lineTo(mx - 12, my + rad + 11); x.lineTo(mx + 12, my + rad + 11); x.lineTo(mx + 12, my + rad + 7); x.stroke(); }
    if (prog >= 0) { x.strokeStyle = gun.reload >= 0 && gun.fum ? '#e0a53c' : gun.reload >= 0 || (a.act && a.act.type === 'magchk') ? '#c9b27b' : '#c8574b'; x.lineWidth = 2; x.beginPath(); x.arc(mx, my, rad + 14, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(prog, 0, 1)); x.stroke(); }
    // de lejos, a qué distancia está lo que se apunta
    { if (g.terr && a.alive && (a.ads || a.mount) && d > 90) { x.font = '600 14px "Saira Condensed", sans-serif'; x.textAlign = 'left'; x.fillStyle = 'rgba(235,238,228,.92)'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 3; x.fillText(`${Math.round(d / 5) * 5} m`, mx + rad + 14, my + 5); x.shadowBlur = 0; } }
    // línea tenue de puntería del arma hacia el cursor (orientación real con balanceo)
    if (!a.k9) { x.strokeStyle = 'rgba(230,235,225,0.07)'; x.lineWidth = 1; } else x.strokeStyle = 'rgba(0,0,0,0)'; x.beginPath(); x.moveTo(px + Math.cos(a.aim) * 30, py + Math.sin(a.aim) * 30); x.lineTo(px + Math.cos(a.aim) * Math.hypot(mx - px, my - py), py + Math.sin(a.aim) * Math.hypot(mx - px, my - py)); x.stroke();
    // una prueba cerca y a la vista: un destello corto cada tanto
    if (g.pisadas && a.alive) for (const e of g.pisadas.cerca(a)) { const f = (g.time * 0.42 + e.x * 0.37 + e.y * 0.61) % 1, k = f < 0.2 ? Math.sin(f / 0.2 * Math.PI) : 0; if (k < 0.02) continue; const [sx, sy] = R.toScreen(e.x, e.y), r = 22 * k; x.save(); x.translate(sx, sy); { const H = x.createRadialGradient(0, 0, 0, 0, 0, r); H.addColorStop(0, `rgba(255,214,120,${0.6 * k})`); H.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = H; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); } x.rotate(0.3); x.fillStyle = `rgba(255,240,205,${0.85 * k})`; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(r, 0); x.quadraticCurveTo(0, 0, 0, r * 0.16); x.lineTo(0, -r * 0.16); x.quadraticCurveTo(0, 0, r, 0); x.fill(); } x.restore(); }
    for (const m of a.team === 1 ? [] : g.mates || g.squad || []) { const b = m.a; if (!b.alive) continue; const vis = Math.abs((b._dx ?? 1e9) - b.x) < 3, [sx, sy] = R.toScreen(vis ? b._dx : b.x, vis ? b._dy : b.y);
      const hh = b.health, heavy = hh.bleeds.some((q) => q.heavy), need = b.downed || heavy, bleed = hh.bleeds.length > 0, pulse = 0.55 + 0.45 * Math.sin(g.time * 6);
      const off = sx < 30 || sy < 40 || sx > innerWidth - 30 || sy > innerHeight - 30;
      if (off) {
        // fuera de pantalla: solo los que necesitan ayuda, con flecha en el borde, nombre y distancia
        if (need) { const cx = innerWidth / 2, cy = innerHeight / 2, an = Math.atan2(sy - cy, sx - cx), k = Math.min(Math.max(50, innerWidth / 2 - 300) / Math.abs(Math.cos(an) || 1e-6), Math.max(50, innerHeight / 2 - 150) / Math.abs(Math.sin(an) || 1e-6)), ex = cx + Math.cos(an) * k, ey = cy + Math.sin(an) * k;
          x.save(); x.translate(ex, ey); x.rotate(an); x.fillStyle = `rgba(220,90,64,${0.6 + 0.4 * pulse})`; x.beginPath(); x.moveTo(13, 0); x.lineTo(-6, -8); x.lineTo(-2, 0); x.lineTo(-6, 8); x.closePath(); x.fill(); x.restore();
          x.font = '600 13px "Saira Condensed", sans-serif'; x.textAlign = 'center'; x.fillStyle = C('t1'); x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 3; x.fillText(`${m.name}, ${b.downed ? 'caído' : 'sangra'}, ${Math.round(Math.hypot(b.x - a.x, b.y - a.y))} m`, ex - Math.cos(an) * 22, ey - Math.sin(an) * 22 + 4); x.shadowBlur = 0; }
        continue;
      }
      x.strokeStyle = need ? `rgba(220,90,64,${0.7 + 0.3 * pulse})` : g.case && !m.human ? TCOL[teamOf(g, m)] : C('own'); x.lineWidth = 1.8; x.beginPath(); x.moveTo(sx - 5, sy - 24); x.lineTo(sx, sy - 19); x.lineTo(sx + 5, sy - 24); x.stroke();
      x.font = '600 12px "Saira Condensed", sans-serif'; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 3; x.fillStyle = 'rgba(233,231,221,0.9)'; if (ui.names || need || g.lead.a === b) x.fillText(m.name, sx, sy - 28); if (g.lead.a === b) { const w = x.measureText(m.name).width / 2 + 9; x.strokeStyle = C('ac'); x.lineWidth = 2; for (const e of [0, 4]) { x.beginPath(); x.moveTo(sx - w - 4, sy - 34 + e); x.lineTo(sx - w, sy - 37 + e); x.lineTo(sx - w + 4, sy - 34 + e); x.stroke(); } } x.shadowBlur = 0;
      // herido: cruz (caído o hemorragia grave) o gota (hemorragia leve) sobre el nombre; de cerca, la tecla
      if (need || bleed) { const iy = sy - 46;
        if (need) { x.fillStyle = `rgba(220,90,64,${0.75 + 0.25 * pulse})`; x.fillRect(sx - 2.5, iy - 8, 5, 16); x.fillRect(sx - 8, iy - 2.5, 16, 5); }
        else { x.fillStyle = 'rgba(210,166,84,0.95)'; x.beginPath(); x.moveTo(sx, iy - 8); x.quadraticCurveTo(sx + 6, iy, sx, iy + 6); x.quadraticCurveTo(sx - 6, iy, sx, iy - 8); x.fill(); }
        if (Math.hypot(b.x - a.x, b.y - a.y) < 2.4) { x.font = '600 11px "Saira Semi Condensed", sans-serif'; x.fillStyle = C('t1'); x.fillText('H', sx + 16, iy + 4); x.strokeStyle = 'rgba(233,231,221,.6)'; x.lineWidth = 1; x.strokeRect(sx + 9.5, iy - 6.5, 13, 14); } }
      // contactos que ve el equipo y tú no
      if (m.visible && m.tgt && m.tgt.alive && !m.tgt._vis) { const [ex, ey] = R.toScreen(m.tgt.x, m.tgt.y); x.strokeStyle = 'rgba(214,92,70,0.85)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(ex, ey - 9); x.lineTo(ex + 8, ey + 6); x.lineTo(ex - 8, ey + 6); x.closePath(); x.stroke(); }
      if (m.human) continue;
      if ((m.order.type === 'hold' || m.order.type === 'move') && m.order.x !== undefined) { const [hx, hy] = R.toScreen(m.order.x, m.order.y); x.strokeStyle = 'rgba(147,177,139,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(hx, hy - 5); x.lineTo(hx + 5, hy); x.lineTo(hx, hy + 5); x.lineTo(hx - 5, hy); x.closePath(); x.stroke(); }
      if (m.order.type === 'suppress') { const [qx, qy] = R.toScreen(m.order.x, m.order.y); x.strokeStyle = 'rgba(214,163,65,0.5)'; x.setLineDash([4, 4]); x.beginPath(); x.arc(qx, qy, 26, 0, TAU); x.stroke(); x.setLineDash([]); }
    }
    this.mort.draw(x, R, inp); this.opsMarks(x, a, R);
    // minas localizadas: triángulo de aviso sobre cada una
    this.evacMark(x, R); for (const m of g.mines ? g.mines.known() : []) { if (Math.hypot(m.x - a.x, m.y - a.y) > 90) continue; const [sx, sy] = R.toScreen(m.x, m.y); if (sx < -20 || sy < -20 || sx > innerWidth + 20 || sy > innerHeight + 20) continue; const y = sy - 16; x.fillStyle = 'rgba(12,12,12,.75)'; x.strokeStyle = C('wa'); x.lineWidth = 1.8; x.beginPath(); x.moveTo(sx, y - 11); x.lineTo(sx + 10, y + 6); x.lineTo(sx - 10, y + 6); x.closePath(); x.fill(); x.stroke(); x.fillStyle = C('wa'); x.fillRect(sx - 1, y - 5, 2, 6); x.fillRect(sx - 1, y + 2.4, 2, 2); }
    // marca del jugador: rombo sobre el hostil (lleno si se le ve, hueco en su última posición conocida)
    if (g.mark) { const M = g.mark, [mx2, my2] = R.toScreen(M.x, M.y), live = M.actor && g.time - M.seen < 0.3, age = g.time - M.seen, al = clamp(1 - age / 30, 0.25, 1), dm = Math.round(Math.hypot(M.x - a.x, M.y - a.y));
      const cx = clamp(mx2, 20, innerWidth - 20), cy = clamp(my2 - (M.actor ? 30 : 0), 20, innerHeight - 20);
      x.strokeStyle = `rgba(230,80,60,${0.95 * al})`; x.fillStyle = `rgba(230,80,60,${0.35 * al})`; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy - 8); x.lineTo(cx + 7, cy); x.lineTo(cx, cy + 8); x.lineTo(cx - 7, cy); x.closePath(); if (live) x.fill(); x.stroke();
      if (!M.actor) { x.beginPath(); x.arc(mx2, my2, 10 + 3 * Math.sin(g.time * 4), 0, TAU); x.stroke(); }
      x.font = '500 10px "Saira Semi Condensed", sans-serif'; x.textAlign = 'center'; x.fillStyle = `rgba(240,200,190,${al})`; x.fillText(`${dm} m`, cx, cy - 12); x.textAlign = 'left'; }
    if (this.mark && this.mark.t > 0) { this.mark.t -= 1 / 60; const [ox, oy] = R.toScreen(this.mark.x, this.mark.y), k = 1 - this.mark.t / 1.6; x.strokeStyle = this.mark.col || `rgba(201,178,123,${0.9 * (1 - k)})`; if (this.mark.col) x.globalAlpha = 1 - k; x.lineWidth = 2; x.beginPath(); x.arc(ox, oy, 8 + k * 26, 0, TAU); x.stroke(); x.globalAlpha = 1; }
    x.textAlign = 'left';
    // tiradores que te disparan: fogonazo y anillo donde están (aunque sea dentro de un edificio) o flecha en el borde
    for (const T of pc.threats || []) {
      const al = clamp(T.t / 1.2, 0, 1), [tx, ty] = R.toScreen(T.x, T.y), dm = Math.round(Math.hypot(T.x - a.x, T.y - a.y)), col = T.hit ? '226,74,52' : '232,150,70';
      const ang = Math.atan2(ty - py, tx - px);
      x.strokeStyle = `rgba(${col},${0.55 * al})`; x.lineWidth = 3; x.beginPath(); x.arc(px, py, 52, ang - 0.22, ang + 0.22); x.stroke();
      const off = tx < 24 || ty < 24 || tx > innerWidth - 24 || ty > innerHeight - 24;
      if (!off) {
        const f = T.flash > 0 ? T.flash / 0.35 : 0, r = 10 + f * 8;
        x.save(); x.translate(tx, ty); x.globalAlpha = al;
        if (f > 0) { x.fillStyle = `rgba(255,214,140,${0.85 * f})`; x.beginPath(); for (let k = 0; k < 16; k++) { const rr = k % 2 ? r * 0.38 : r; x.lineTo(Math.cos((k * Math.PI) / 8) * rr, Math.sin((k * Math.PI) / 8) * rr); } x.closePath(); x.fill(); }
        x.strokeStyle = `rgb(${col})`; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 15, 0, TAU); x.stroke();
        x.beginPath(); for (const q of [0, 1, 2, 3]) { const an = q * Math.PI / 2; x.moveTo(Math.cos(an) * 19, Math.sin(an) * 19); x.lineTo(Math.cos(an) * 26, Math.sin(an) * 26); } x.stroke();
        x.font = '600 12px "Saira Condensed", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#ffd9c8'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 3; x.fillText(`${dm} m`, 0, -31); x.restore();
      } else {
        const cx = innerWidth / 2, cy = innerHeight / 2, an = Math.atan2(ty - cy, tx - cx), k = Math.min((innerWidth / 2 - 40) / Math.abs(Math.cos(an) || 1e-6), (innerHeight / 2 - 40) / Math.abs(Math.sin(an) || 1e-6)), ex = cx + Math.cos(an) * k, ey = cy + Math.sin(an) * k;
        x.save(); x.globalAlpha = al; x.translate(ex, ey); x.rotate(an); x.fillStyle = `rgb(${col})`; x.beginPath(); x.moveTo(15, 0); x.lineTo(-7, -10); x.lineTo(-2, 0); x.lineTo(-7, 10); x.closePath(); x.fill(); x.restore();
        x.save(); x.globalAlpha = al; x.font = '600 13px "Saira Condensed", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#ffd9c8'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 3; x.fillText(`${dm} m`, ex - Math.cos(an) * 26, ey - Math.sin(an) * 26 + 4); x.restore();
      }
    }
    for (const h of pc.hitDirs) { const al = clamp(h.t / 1.6, 0, 1); x.strokeStyle = `rgba(210,70,55,${0.75 * al})`; x.lineWidth = 5; x.beginPath(); x.arc(px, py, 64, h.ang - 0.32, h.ang + 0.32); x.stroke(); }
  }
  // ---------------------------------------------------------------- operación en marcha
  // panel de objetivos (izquierda) y mensajes del mando; en un invitado llegan con la situación
  opsPanel() {
    const g = this.g, V = g.warView, ZT = (g.zeus && g.zeus.tasks) || [], o0 = V && V.o, zt = ZT.map((q) => ({ t: q.n, s: q.s })), o = o0 ? Object.assign({}, o0, { m: o0.m.concat(zt) }) : ZT.length ? { n: 'Objetivos del mando', m: zt, s: [], e: null, msg: [], mn: 0 } : null; if (!o && this.opZ) { this.opKey = ''; $('objL').innerHTML = ''; } this.opZ = !!o; $('obj').classList.toggle('ops', !!o); $('obj').classList.toggle('mini', !this.fresh('obj', o ? JSON.stringify([...o.m, ...o.s].map((q) => [q.t, q.s])) : String($('objS').textContent), 9)); if (this.opW !== !!o) { this.opW = !!o; this.geo = 1; } if (!o) return;
    const L = [...o.m, ...(V && V.lib ? [] : o.s).filter((q) => q.k !== 'casa').map((q) => Object.assign({ sec: 1 }, q))], all = o.m.length && o.m.every((q) => q.s === 1), key = JSON.stringify([o.n, L.map((q) => [q.t, q.s, q.p, q.eta, q.cd]), o.e && o.e.n]);
    if (key !== this.opKey) { this.opKey = key; $('objT').textContent = o.n; $('objL').innerHTML = L.map((q) => `<li class="${q.s === 1 ? 'ok' : q.s === 2 ? 'no' : ''}${q.sec ? ' sec' : !q.s ? ' act' : ''}">${q.t}${(q.k === 'convoy' || q.k === 'kill') && q.eta > 0 && !q.s ? `. Sale en ${Math.floor(q.eta / 60)}:${String(q.eta % 60).padStart(2, '0')}` : ''}${!q.s && q.cd ? ` <b class="cd${q.cd < 60 ? ' hot' : ''}">${Math.floor(q.cd / 60)}:${String(q.cd % 60).padStart(2, '0')}</b>` : ''}${!q.s && q.p > 0 && q.p < 100 ? `<u style="width:${q.p}%"></u>` : ''}</li>`).join('') + (o.e && (all || !o.m.length) && !V.lib ? `<li class="act">${o.m.length ? 'Salir' : 'Salida'}: ${o.e.n}</li>` : ''); }
    if (this.opN === undefined) this.opN = 0; if (o.mn > this.opN) { const N = Math.min(o.msg.length, o.mn - this.opN); for (const m of o.msg.slice(-N)) if (m.k === 'info') this.squadMsg('Mando', m.t); else { this.toast(m.t); this.toastT = 4; } /* lo urgente, en grande; lo demás, por radio: nunca las dos cosas */ this.opN = o.mn; }
  }
  // qué hay que señalar ahora: [{ x, y, t, col, small, man }]. Lo usan la brújula, el minimapa y el borde de la pantalla
  goalList(a) {
    const g = this.g, V = g.warView, o = V && V.o, L = (this.goals = []), put = (x, y, t, col, small, man) => { if (Number.isFinite(x)) L.push({ x, y, t, col, small: small ? 1 : 0, man }); }, all = o && o.m.length && o.m.every((q) => q.s), N = { demo: 'Demoler', scan: 'Observar', grab: 'Documentos', free: 'Rehén', take: 'Asegurar', hold: 'Defender', convoy: 'Convoy', supply: 'Suministros', hvt: 'Objetivo', kill: 'Patrulla', cars: 'Vehículos', sweep: 'Minas', tube: 'Mortero', join: 'Unidad aislada', bring: 'Unidad aislada' };
    { const T = g.tac; if (T && T.rt.length > 1) { let k = this.rk || 1; if (k >= T.rt.length || this.rN !== T.rt.length) k = 1; this.rN = T.rt.length; while (k < T.rt.length - 1 && Math.hypot(T.rt[k][0] - a.x, T.rt[k][1] - a.y) < 14) k++; this.rk = k; const p = T.rt[k]; if (p && Math.hypot(p[0] - a.x, p[1] - a.y) > 14) put(p[0], p[1], k === T.rt.length - 1 ? 'Fin de la ruta' : 'Ruta', C('ac'), 1); } }
    if (g.zeus) { for (const q of g.zeus.tasks) if (!q.s) put(q.x, q.y, q.n.length > 26 ? q.k : q.n, C('t1')); for (const q of g.zeus.marks) put(q.x, q.y, q.n, C(q.c), 1); }
    if (!o) return;
    for (const q of o.m) if (!q.s && q.k !== 'vivos' && Number.isFinite(q.x)) { if (q.k === 'supply' && !o.m[0].s && o.m[0] !== q) continue; if (q.k === 'bring' && !o.m[0].s) continue; put(q.x, q.y, q.wk ? 'Dron' : (q.n || N[q.k]) || 'Objetivo', C('t1'), 0, q.k === 'hvt' || q.k === 'free'); }
    for (const q of o.s) if (!q.s && q.k !== 'vivos' && Number.isFinite(q.x) && Math.hypot(q.x - a.x, q.y - a.y) < 260) put(q.x, q.y, q.n || (q.n || N[q.k]) || 'Secundario', q.k === 'casa' ? C('t1') : C('t2'), 1);
    if (V.raid && g.D.op && g.world.bid[g.world.idx(a.x, a.y)] === 0 && g.floors.at(a.x, a.y).g0) for (const e of g.D.op.ents) put(e.x, e.y, e.n, C('own'), 1);
    if (all || (o.ty === 'libre' && !(V.lib && Math.hypot(o.e.x - a.x, o.e.y - a.y) < 40)) || o.m.some((q) => (q.k === 'free' || q.k === 'grab' || q.k === 'bring') && !q.at && q.s === 0 && o.a.every((z) => z.id !== q.id)) || (!V.raid && Math.hypot(o.e.x - a.x, o.e.y - a.y) < 60)) put(o.e.x, o.e.y, V.lib ? o.en : V.raid ? 'Salida' : 'Extracción', C('ac'), V.lib || !all);
    if (o.rv && Math.hypot(o.rv.x - a.x, o.rv.y - a.y) > 8) put(o.rv.x, o.rv.y, 'Reunión', C('own'), 1);
  }
  // en la pantalla solo queda lo justo: unas esquinas finas sobre lo que ya se ve, con su nombre si está cerca o lo apuntas, y una flecha pequeña
  // pegada al borde para lo que no. El rumbo y la distancia están en la brújula, y el sitio, en el minimapa
  opsMarks(x, a, R) {
    for (const m of this.g.troops || []) { const b = m.a; if (!b.alive || b.asleep || b.captive || b.gone || b.veh) continue; const vis = Math.abs((b._dx ?? 1e9) - b.x) < 3, [sx, sy] = R.toScreen(vis ? b._dx : b.x, vis ? b._dy : b.y); if (sx < 0 || sy < 0 || sx > innerWidth || sy > innerHeight) continue; x.strokeStyle = 'rgba(157,187,140,.75)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(sx - 4, sy - 22); x.lineTo(sx, sy - 18); x.lineTo(sx + 4, sy - 22); x.stroke(); }
    const W = innerWidth, H = innerHeight, I = this.g.inp || {}, mini = ui.mini !== 'no' && !document.body.classList.contains('touch'), used = [], rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 3;
    for (const q of this.goals || []) {
      const [sx, sy] = R.toScreen(q.x, q.y), d = Math.hypot(q.x - a.x, q.y - a.y), D = d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km', off = sx < 14 || sy < 14 || sx > W - 14 || sy > H - 14; x.strokeStyle = x.fillStyle = q.col; x.font = `600 ${q.small ? 12 : 13}px "Saira Condensed", sans-serif`;
      if (!off) { const r = q.man ? 13 : 17, hot = Math.hypot((I.sx ?? -999) - sx, (I.sy ?? -999) - sy) < 90; if (d < 5 && !hot) continue; x.globalAlpha = hot ? 0.95 : 0.5; x.lineWidth = 1.5; x.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.moveTo(sx + i * r, sy + j * (r - 5)); x.lineTo(sx + i * r, sy + j * r); x.lineTo(sx + i * (r - 5), sy + j * r); } x.stroke(); if (hot || (!q.small && d < 40)) x.fillText(hot ? `${q.t}, ${D}` : q.t, sx, sy - r - 7); continue; }
      // al borde de verdad, sin pisar los paneles ni otra flecha
      const cx = W / 2, cy = H / 2, an = Math.atan2(sy - cy, sx - cx), m = 15, k = Math.min((W / 2 - m) / Math.abs(Math.cos(an) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(an) || 1e-6)); let ex = cx + Math.cos(an) * k, ey = cy + Math.sin(an) * k; const side = Math.abs(ex - cx) > W / 2 - m - 2, dir = ex < cx ? -1 : 1;
      if (side) { if (dir < 0 && ey < 24 * rem) ey = 24 * rem; if (dir > 0 && mini && ey < 16.5 * rem) ey = 16.5 * rem; if (dir > 0 && ey > H - 10 * rem) ey = H - 10 * rem; for (let n = 0; n < 6 && used.some((u) => u[2] === dir && Math.abs(u[1] - ey) < 17); n++) ey += 17; } else { if (ey < cy) { ex = Math.abs(ex - cx) < 14 * rem ? cx + (ex < cx ? -1 : 1) * 14 * rem : ex; ex = Math.max(20 * rem, Math.min(W - 16 * rem, ex)); } else ex = Math.max(14 * rem, Math.min(W - 16 * rem, ex)); for (let n = 0; n < 6 && used.some((u) => u[2] === 0 && Math.abs(u[1] - ey) < 9 && Math.abs(u[0] - ex) < 92); n++) ex += 92; } used.push([ex, ey, side ? dir : 0]);
      x.globalAlpha = q.small ? 0.68 : 0.92; x.save(); x.translate(ex, ey); x.rotate(an); x.beginPath(); x.moveTo(6, 0); x.lineTo(-3, -4.5); x.lineTo(-1, 0); x.lineTo(-3, 4.5); x.closePath(); x.fill(); x.restore(); x.textAlign = side ? (dir < 0 ? 'left' : 'right') : 'center'; const s = `${q.t}, ${D}`; if (side) x.fillText(s, ex - dir * 12, ey + 4); else x.fillText(s, ex, ey < cy ? ey + 18 : ey - 11); x.textAlign = 'center';
    } x.globalAlpha = 1; x.shadowBlur = 0;
  }
  showMap(v) { this.field.show(v); }
}
