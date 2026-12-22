// HUD: estado físico por zonas, sangre/resistencia/placas, arma y cargadores reales,
// brújula, objetivo, retícula que refleja la dispersión real y avisos de dirección de impacto.
import { clamp, TAU } from '../core/util.js';
import { ammoIn } from '../sim/weapons.js';
import { GM } from '../world/materials.js';
import { drawTerritory } from './mapview.js';
import { drawWar } from './warmap.js';
import { ROLES, ITEMS } from '../sim/items.js';
import { AMMO } from '../sim/weapons.js';
import { drawIcon } from './inventory.js';
const $ = (id) => document.getElementById(id);

export class HUD {
  constructor(game) {
    this.g = game; this.ov = $('ov'); this.ox = this.ov.getContext('2d'); this.cmp = $('cmp').getContext('2d');
    this.ids = ['shade', 'obj', 'compass', 'status', 'weapon', 'prompt', 'squad', 'radio', 'orders', 'quick']; this.qIcons = {}; this.msgs = []; this.toastT = 0; this.domT = 0;
    addEventListener('resize', () => this.resize()); this.resize(); this.mapBuilt = false;
  }
  resize() { const d = Math.min(devicePixelRatio || 1, 2); this.ov.width = innerWidth * d; this.ov.height = innerHeight * d; this.ov.style.width = innerWidth + 'px'; this.ov.style.height = innerHeight + 'px'; this.ox.setTransform(d, 0, 0, d, 0, 0); }
  show(v) { for (const id of this.ids) $(id).hidden = !v; document.body.classList.toggle('playing', v); if (!v) this.ox.clearRect(0, 0, innerWidth, innerHeight); }
  toast(t) { const el = $('toast'); el.textContent = t; el.style.opacity = 1; this.toastT = 2.2; }
  // mensajes de radio del equipo (los tres últimos, se desvanecen)
  squadMsg(name, text) {
    const el = document.createElement('div'); el.innerHTML = `<b>${name}</b>${text}`; $('radio').appendChild(el); const m = { el, t: 5 }; this.msgs.push(m);
    while (this.msgs.length > 4) { const o = this.msgs.shift(); o.el.remove(); }
  }
  mateName(o) { if (!o) return ''; if (o === this.g.player.a) return 'ti'; const m = (this.g.mates || this.g.squad || []).find((q) => q.a === o); return m ? m.name : 'compañero'; }
  showOrders() { this.ordT = 4; }
  orderMark(x, y, type) { this.mark = { x, y, type, t: 1.6 }; this.showOrders(); }
  update(dt, inp) {
    const g = this.g, pc = g.player, a = pc.a, gun = a.gun, H = a.health;
    this.toastT -= dt; if (this.toastT < 0.6) $('toast').style.opacity = Math.max(0, this.toastT / 0.6);
    this.domT -= dt;
    if (this.domT <= 0) {
      this.domT = 0.08;
      let hurt = false;
      for (const k of ['head', 'thorax', 'stomach', 'armL', 'armR', 'legL', 'legR']) {
        const f = clamp(H.p[k] / H.max[k], 0, 1), bleed = H.bleeds.some((b) => b.part === k); if (f < 0.97 || bleed) hurt = true;
        const c = f <= 0 ? '#2a1412' : bleed ? '#c4452e' : f > 0.8 ? '#b9b09a' : f > 0.45 ? '#d2a654' : '#c4573f';
        $('b_' + k).setAttribute('fill', c);
      }
      $('body').classList.toggle('hurt', hurt || H.frac.size > 0);
      // constantes: la sangre siempre; aliento y placa solo cuando cuentan
      const bl = clamp((H.blood - 2700) / 2300, 0, 1); $('blood').style.width = bl * 100 + '%'; $('blood').style.background = H.blood < 3800 ? '#c4452e' : H.blood < 4500 ? '#d2a654' : '#ecdfc8';
      $('bloodV').textContent = H.blood < 4950 ? (H.blood / 1000).toFixed(1) + ' l' : '';
      $('stam').style.width = pc.stamina * 100 + '%'; $('vStam').classList.toggle('fade', pc.stamina > 0.97);
      $('plate').style.width = clamp(H.plate, 0, 100) + '%'; $('vPlate').classList.toggle('fade', !H.plateClass); $('plate').style.background = H.plate < 35 ? '#d2a654' : '#ecdfc8';
      const tags = []; const br = H.bleedRate();
      if (br > 0) tags.push(`<span class="tag bad">${br > 9 ? 'Hemorragia grave' : 'Hemorragia'} · ${Math.round(br * 60)} ml/min</span>`);
      if (a.downed) tags.push('<span class="tag bad">Caído</span>');
      if (H.painEff > 0.45) tags.push('<span class="tag warn">Dolor</span>'); if (H.frac.size) tags.push(`<span class="tag warn">Fractura${H.frac.size > 1 ? 's' : ''}</span>`); if (H.painkT > 0) tags.push(`<span class="tag">Analgésico ${Math.ceil(H.painkT)} s</span>`); if (H.tq.size) tags.push('<span class="tag">Torniquete</span>'); if (a.supp > 0.35) tags.push('<span class="tag warn">Bajo fuego</span>');
      if (a.act?.supply) tags.push(`<span class="tag">Pasando munición a ${this.mateName(a.act.target)}</span>`); else if (pc.bandT >= 0) tags.push(`<span class="tag">${a.act?.type === 'aid' ? 'Atendiendo a ' + this.mateName(a.act.target) : 'Tratándote'}</span>`);
      if (pc.treated) { const who = g.actors.find((o) => o.act && o.act.type === 'aid' && o.act.target === a); tags.push(`<span class="tag warn">${who && who.act.supply ? 'Te pasan munición' : 'Te están curando'} · quieto</span>`); } if (gun.reload >= 0) tags.push(`<span class="tag">${gun.empty ? 'Recarga en vacío' : 'Recarga táctica'}</span>`);
      $('tags').innerHTML = tags.join('');
      { const md = a.inv ? a.inv.meds() : {}, n = (k) => (md[k] ? md[k].n : 0); $('kit').textContent = `${ROLES[a.role]?.name || ''} · ${a.grenadeCount} gr · ${n('bandage')} vendas · ${n('tourniquet')} torn. · ${a.inv ? a.inv.weight().toFixed(1) + ' kg' : ''}`; }
      // arma
      $('wName').textContent = a.glMode ? 'M203' : gun.w.name; const left = ammoIn(gun); $('rnd').textContent = left;
      const cnt = gun.mag + gun.chamber; $('rnd').className = 'rnd' + (cnt === 0 ? ' out' : cnt <= Math.ceil(gun.w.mag * 0.2) ? ' low' : '');
      $('mags').innerHTML = gun.w.tube ? `<em>+${gun.mags[0] || 0} cartuchos</em>` : gun.mags.slice(0, 12).map((m) => `<span><u style="height:${Math.min(100, (m / gun.w.mag) * 100)}%"></u></span>`).join('') + (gun.mags.length > 12 ? `<em>+${gun.mags.length - 12}</em>` : '');
      { const gl = !a.glMode && a.primary && a.primary.gl; $('wCal').textContent = (gun.ammo && AMMO[gun.ammo] ? (AMMO[gun.ammo].name.startsWith(gun.w.cal) ? AMMO[gun.ammo].name : gun.w.cal + ' · ' + AMMO[gun.ammo].name) : gun.w.cal) + (gun.prefAmmo && gun.prefAmmo !== gun.ammo && AMMO[gun.prefAmmo] ? ' → ' + AMMO[gun.prefAmmo].short : '') + (gl ? ` · M203 ${gl.mag + gl.chamber ? 'cargado' : 'vacío'} +${gl.mags.length}` : a.glMode ? ' · V vuelve al fusil' : '') + (gun.w.tube ? ` · ${gun.mags[0] || 0} sueltos` : ''); }
      { const h = gun.heat || 0; $('wHeat').style.width = h * 100 + '%'; $('wHeat').style.background = h > 0.85 ? '#e0644a' : h > 0.6 ? '#d2a654' : '#ecdfc8'; const A = a.act && a.act.type;
        const stt = A === 'clear' ? 'Desencasquillando' : A === 'barrel' ? 'Cambiando cañón' : gun.jam ? 'Encasquillada · R' : gun.hot ? (gun.w.barrel ? 'Al rojo · mantén R' : 'Sobrecalentada') : h > 0.65 ? 'Caliente' : '';
        $('wState').textContent = stt; $('wState').style.color = h > 0.65 && !gun.jam && !gun.hot ? '#e2b866' : ''; $('wHeatRow').classList.toggle('fade', h < 0.22 && !stt); }
      // barra de atajos 4-7
      if (a.inv) { const key = a.inv.quick.map((id) => id + ':' + (id ? a.inv.count((i) => i.def.id === id) : 0)).join('|'); if (key !== this.qKey) { this.qKey = key; const host = $('quick'); host.innerHTML = '';
        a.inv.quick.forEach((id, k) => { const n = id ? a.inv.count((i) => i.def.id === id) : 0, b = document.createElement('div'); b.className = 'qb' + (id && n ? '' : ' none'); b.innerHTML = `<b>${k + 4}</b>`;
          if (id) { let c = this.qIcons[id]; if (!c) { c = document.createElement('canvas'); c.width = c.height = 80; const x = c.getContext('2d'); x.scale(2, 2); drawIcon(x, { def: ITEMS[id], rot: false }, 40, 40); this.qIcons[id] = c; } const cc = document.createElement('canvas'); cc.width = cc.height = 80; cc.getContext('2d').drawImage(c, 0, 0); b.appendChild(cc); b.insertAdjacentHTML('beforeend', `<i>${n}</i>`); }
          host.appendChild(b); }); } }
      $('wMode').textContent = a.glMode ? '40 mm' : gun.w.modes[gun.mode]; $('wStance').textContent = (a.sprint ? 'Corriendo' : a.crouch ? 'Agachado' : a.walk ? 'Paso lento' : 'De pie') + (pc.rest ? ' · arma apoyada' : '');
      // objetivo
      const H2 = g.hostiles || g.ai, alive = H2.filter((x) => x.a.alive).length, tot = H2.length;
      if (!(g.warView && g.warView.o)) $('objT').textContent = alive ? 'Neutralizar hostiles' : 'Sector despejado';
      const t = g.time | 0; $('objS').innerHTML = `<b>${tot - alive}</b>/${tot}`; $('objBar').style.width = (tot ? ((tot - alive) / tot) * 100 : 0) + '%';
      $('objClock').textContent = `${String((t / 60) | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      this.opsPanel();
      // equipo: estado, munición y, si está herido, qué le pasa y a qué distancia
      const MT = g.mates || g.squad;
      if (MT && MT.length) {
        $('sqRows').innerHTML = MT.map((m) => { const b = m.a, hh = b.health, heavy = hh.bleeds.some((q) => q.heavy), dm = Math.round(Math.hypot(b.x - a.x, b.y - a.y));
          const col = !b.alive ? '#3a2220' : b.downed ? '#c4452e' : heavy ? '#c4452e' : hh.bleeds.length ? '#d2a654' : '#8fa27f';
          const med = !b.alive ? '' : b.downed ? `<span class="med">Caído · ${dm} m</span>` : heavy ? `<span class="med">Sangra · ${dm} m</span>` : hh.bleeds.length ? `<span class="med lb">Herido</span>` : '';
          const am = !b.alive ? '' : m.human ? (b.netAm || '') : m.am ?? b.gun.mag + b.gun.chamber + '/' + b.gun.mags.length;
          return `<div class="row${b.alive ? '' : ' dead'}"><span class="bar3" style="background:${col}"></span><span><span class="nm">${m.name}<small>${ROLES[b.role]?.tag || ''}</small></span>${med}<span class="st">${b.alive ? (b.downed ? 'Necesita ayuda' : m.status) : 'Baja'}</span></span><span class="am">${am}</span></div>`; }).join('');
        { const sb = $('squad').getBoundingClientRect(); if (sb.height) $('radio').style.top = Math.round(sb.bottom + 12) + 'px'; }
        const roe = g.squad.find((m) => m.a.alive); if (roe) { $('roe').textContent = roe.roe === 'free' ? 'Fuego libre' : 'Alto el fuego'; $('roe').className = 'roe' + (roe.roe === 'free' ? '' : ' hold'); }
      }
      for (const m of this.msgs) { m.t -= 0.08; if (m.t < 1) m.el.style.opacity = Math.max(0, m.t); }
      // aviso contextual: tecla + acción
      const d = pc.door; let pr = [], alert = false;
      if (d && a.alive && d.locked && !d.open) pr = [['mantén F', 'Patada'], ['', 'Cerrada con llave']];
      else if (d && a.alive) pr = d.kind === 'shutter' ? [['F', d.open ? 'Bajar persiana' : 'Subir persiana']] : d.open ? [['F', 'Cerrar']] : d.kind === 'door' ? [['F', 'Abrir'], ['mantén F', 'Patada']] : [['F', 'Abrir']];
      const Q = a.veh, S0 = Q && Q.def.seats[a.seat]; if (Q) { const fire = S0.fire ? [['Clic', 'Disparar']] : []; pr = a.seat === 0 ? [['WASD', 'Conducir'], ['Espacio', 'Freno'], ['E', 'Bajar'], ['1–' + Q.seats.length, 'Plaza'], ['R', Q.engine ? 'Parar motor' : 'Arrancar'], ['L', 'Luces']] : a.mount ? [['Clic', 'Disparar'], ['R', 'Cambiar cinta'], ['E', 'Bajar'], ['1–' + Q.seats.length, 'Plaza']] : fire.concat([['E', 'Bajar'], ['1–' + Q.seats.length, 'Plaza'], ['F', 'Puerta']]); }
      else if (a.trans) pr = [['', a.trans.d < 0 ? 'Bajando' : a.trans.d ? 'Subiendo' : 'Cambiando de plaza']];
      else if (pc.car && a.alive && !a.mount) { const C = pc.car, gs = C.v.def.seats.findIndex((q) => q.gun !== undefined); pr = [C.seat < 0 ? ['', 'Sin plazas libres por este lado'] : ['E', 'Subir · ' + C.v.def.seats[C.seat].name.toLowerCase()]]; if (C.seat >= 0 && gs >= 0 && C.seat !== gs && C.A.seats.includes(gs) && g.vehicles.empty(C.v, gs)) pr.push(['Mayús+E', 'A la ametralladora']); if (C.A.door !== undefined) pr.push(['F', C.v.doors[C.A.door].open ? 'Cerrar puerta' : 'Abrir puerta']); }
      else if (a.mount) pr = [['Clic', 'Disparar'], ['R', 'Cambiar cinta'], ['F', 'Dejar el arma']];
      else if (pc.emp && a.alive) pr = [['F', 'Usar ' + (pc.emp.kind === 'dshk' ? 'DShK 12,7' : 'PKM en trípode')]];
      if (!pr.length && a.alive && !a.mount && !a.veh) {
        // un compañero herido al lado tiene prioridad sobre registrar cuerpos
        const pat = g.medUI && !a.busy ? g.medUI.bestPatient() : null, sup = a.role === 'ammo' && !a.busy ? pc.supplyTarget() : null;
        if (sup && sup.low) pr = [['K', `Dar munición a ${this.mateName(sup.o)} · va corto`]];
        else if (pat && pat !== a) pr = [['H', `Atender a ${this.mateName(pat)}${pat.downed ? ' · caído' : pat.health.bleeds.some((q) => q.heavy) ? ' · sangra mucho' : pat.health.bleeds.length ? ' · sangra' : ''}`]];
        else { const dead = g.actors.some((o) => !o.alive && o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 1.7), pile = g.loot.pileAt(a.x, a.y); if (dead) pr = [['Tab', 'Registrar el cuerpo']]; else if (pile) pr = [['Tab', 'Recoger del suelo']]; }
      }
      if (!pr.length && a.alive && H.bleeds.length && !a.busy) pr = [['H', 'Curarte'], ['Espacio', 'en el menú: tratar todo']];
      if (pc.gHold) pr = [['suelta G', 'Lanzar'], ['clic izq.+der.', 'Cancelar']];
      { const near = g.explosives && g.explosives.list.find((o) => o.kind === 'frag' && !o.done && Math.hypot(o.x - a.x, o.y - a.y) < 9); if (near) { pr = [['', '¡Granada cerca!']]; alert = true; } }
      if (pc.actN && a.alive && !alert) { const q = ['mantén O', pc.actN.l]; pr = a.veh ? [q, ...pr.slice(0, 2)] : [q]; }
      const key = alert + JSON.stringify(pr); if (key !== this.prKey) { this.prKey = key; $('prompt').className = 'hud' + (alert ? ' alert' : ''); $('prompt').innerHTML = pr.map(([k2, t2]) => `<span>${k2 ? `<kbd>${k2}</kbd>` : ''}${t2}</span>`).join(''); }
      // las órdenes del equipo se enseñan al principio y cuando se usan; luego se apartan
      this.ordT = (this.ordT ?? 25) - 0.08; $('orders').classList.toggle('fade', this.ordT <= 0 && !g.mapOpen);
      if (g.showFps) { $('fps').hidden = false; $('fps').textContent = (1000 / g.renderer.frameMs).toFixed(0) + ' FPS · ' + Math.round(g.renderer.iw) + '×' + Math.round(g.renderer.ih); } else $('fps').hidden = true;
    }
    this.drawVehicle(a); this.drawCompass(a.aim); this.drawOverlay(inp);
  }
  // cuadro del vehículo: velocidad, marcha, régimen y combustible, y su planta con el estado de cada pieza y las plazas
  drawVehicle(a) {
    const v = a.veh, box = $('carBox'), on = !!v && a.alive; if (box.hidden === on) { box.hidden = !on; } document.body.classList.toggle('driving', on && a.seat === 0); if (!on) return; box.classList.toggle('gun', a.seat !== 0); this.carT = (this.carT || 0) - 1; if (this.carT > 0) return; this.carT = 4;
    const c = $('car'), x = c.getContext('2d'), D = v.def, P = D.drive, col = (h) => (h <= 0 ? '#c4452e' : h < 0.45 ? '#d2864a' : h < 0.8 ? '#d2a654' : 'rgba(236,223,200,.62)'); x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 260, 150); x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 4; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#ecdfc8'; x.font = "600 46px 'Barlow Condensed',sans-serif"; x.fillText(String(Math.round(v.speed * 3.6)), 104, 122); x.font = "500 12px 'Barlow',sans-serif"; x.fillStyle = 'rgba(236,223,200,.7)'; x.textAlign = 'left'; x.fillText('km/h', 109, 122); x.font = "600 15px 'Barlow Condensed',sans-serif"; x.fillStyle = '#ecdfc8'; x.fillText(v.vf < -0.4 ? 'R' : v.engine ? String(v.gear) : '–', 109, 104);
    const bar = (y, k, hot, t) => { x.shadowBlur = 0; x.fillStyle = 'rgba(236,223,200,.16)'; x.fillRect(14, y, 122, 4); x.fillStyle = hot ? '#e0644a' : '#ecdfc8'; x.fillRect(14, y, 122 * clamp(k, 0, 1), 4); x.font = "500 10px 'Barlow',sans-serif"; x.fillStyle = 'rgba(236,223,200,.6)'; x.shadowBlur = 4; x.fillText(t, 14, y - 3); }; bar(134, v.engine ? v.rpm / P.red : 0, v.rpm > P.red * 0.94, 'Régimen'); x.textAlign = 'left'; bar(72, v.fuel / D.fuel, v.fuel / D.fuel < 0.15 || v.leak > 0, v.leak > 0 && v.fuel > 0 ? 'Combustible · pierde' : 'Combustible');
    x.font = "600 13px 'Barlow Condensed',sans-serif"; x.fillStyle = '#ecdfc8'; x.fillText(D.name, 14, 20); const st = v.dead ? 'Destruido' : v.over ? 'Volcado' : v.fire > 0 ? '¡Fuego! Salid' : v.startT > 0 ? 'Arrancando' : !v.engine ? 'Motor parado' : v.dig > 0.45 ? 'Atascado' : v.temp > 0.95 ? 'Motor recalentado' : v.hp.engine < 0.45 ? 'Motor averiado' : ''; x.fillStyle = v.fire > 0 || v.dead ? '#e0644a' : '#e2b866'; x.font = "500 12px 'Barlow',sans-serif"; x.fillText(st, 14, 37);
    // planta: morro arriba
    x.save(); x.translate(202, 76); x.scale(25, 25); x.rotate(-Math.PI / 2); x.shadowBlur = 0; x.lineWidth = 0.05; x.strokeStyle = 'rgba(236,223,200,.55)'; x.fillStyle = 'rgba(18,14,11,.45)'; x.beginPath(); x.roundRect(-D.L / 2, -D.W / 2, D.L, D.W, 0.3); x.fill(); x.stroke(); for (const q of D.comps) { const b = q.box, h = v.hp[q.id]; x.fillStyle = col(h); if (q.id === 'battery' && h > 0.8) continue; x.globalAlpha = q.wheel ? 1 : h > 0.8 ? 0.4 : 0.95; x.fillRect(b[0], b[2], b[1] - b[0], b[3] - b[2]); } x.globalAlpha = 1;
    D.doors.forEach((d, i) => { const q = v.doors[i]; if (!q.open && !q.jam) return; const an = d.dir + (d.drop ? 0 : d.swing * q.ang * d.max); x.strokeStyle = q.jam ? '#c4452e' : '#ecdfc8'; x.lineWidth = 0.09; x.beginPath(); x.moveTo(...d.hinge); x.lineTo(d.hinge[0] + Math.cos(an) * d.len, d.hinge[1] + Math.sin(an) * d.len); x.stroke(); });
    D.seats.forEach((s, i) => { const o = v.seats[i], me = o === a; x.beginPath(); x.arc(s.x, s.y, 0.27, 0, TAU); x.fillStyle = me ? '#e2b866' : o ? (o.alive ? '#8fa27f' : '#5a2a22') : 'rgba(20,16,13,.75)'; x.fill(); x.lineWidth = 0.04; x.strokeStyle = 'rgba(236,223,200,.8)'; x.stroke(); x.save(); x.translate(s.x, s.y); x.rotate(Math.PI / 2); x.scale(1 / 25, 1 / 25); x.fillStyle = me || (o && o.alive) ? '#17120e' : '#ecdfc8'; x.font = "600 10px 'Barlow Condensed',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), 0, 0.5); x.restore(); }); x.restore();
  }
  drawCompass(aim) {
    const c = this.cmp, W = 460, H = 40, b = ((aim * 180 / Math.PI + 90) % 360 + 360) % 360; c.clearRect(0, 0, W, H);
    const N = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    c.font = '500 11px "IBM Plex Mono", monospace'; c.textAlign = 'center';
    for (let k = -100; k <= 100; k++) { const br = ((Math.round(b) + k) % 360 + 360) % 360; if (br % 5) continue; const x = W / 2 + ((br - b + 540) % 360 - 180) * 2.1; if (x < 0 || x > W) continue;
      const a = 1 - Math.abs(x - W / 2) / (W / 2); c.globalAlpha = a; c.strokeStyle = c.fillStyle = '#cdd5cd'; const m = br % 15 === 0; c.beginPath(); c.moveTo(x, 26); c.lineTo(x, 26 - (m ? 7 : 3)); c.stroke();
      if (br % 45 === 0) { c.fillStyle = br % 90 === 0 ? '#eef1ec' : '#9aa49f'; c.fillText(N[br / 45], x, 13); } }
    c.globalAlpha = 1; c.fillStyle = '#c9b27b'; c.fillText(String(Math.round(b) % 360).padStart(3, '0'), W / 2, 39); c.beginPath(); c.moveTo(W / 2 - 4, 28); c.lineTo(W / 2 + 4, 28); c.lineTo(W / 2, 31); c.fill();
  }
  drawOverlay(inp) {
    const x = this.ox, g = this.g, pc = g.player, a = pc.a, R = g.renderer; x.clearRect(0, 0, innerWidth, innerHeight);
    if (!a.alive || g.paused) return;
    const [px, py] = R.toScreen(Math.abs((a._dx ?? 1e9) - a.x) < 3 ? a._dx : a.x, Math.abs((a._dy ?? 1e9) - a.y) < 3 ? a._dy : a.y), mx = inp.sx, my = inp.sy, d = Math.hypot(inp.wx - a.x, inp.wy - a.y);
    const rad = clamp(Math.tan(pc.spread) * d * R.view0.ppm, 5, 140);
    x.lineWidth = 1.5; x.strokeStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(mx, my, rad + 1, 0, TAU); x.stroke();
    x.strokeStyle = a.ads ? 'rgba(235,240,232,0.95)' : 'rgba(225,230,222,0.75)'; x.lineWidth = 1; x.beginPath(); x.arc(mx, my, rad, 0, TAU); x.stroke();
    for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2; x.beginPath(); x.moveTo(mx + Math.cos(an) * (rad + 3), my + Math.sin(an) * (rad + 3)); x.lineTo(mx + Math.cos(an) * (rad + 9), my + Math.sin(an) * (rad + 9)); x.stroke(); }
    x.fillStyle = '#f0f3ee'; x.fillRect(mx - 1, my - 1, 2, 2);
    const gun = a.gun; const prog = gun.reload >= 0 ? gun.reload : pc.bandT >= 0 ? pc.bandT : a.act && (a.act.type === 'clear' || a.act.type === 'barrel') ? a.act.t : pc.actN && pc.actT > 0 ? pc.actT / pc.actN.d : -1;
    // M203 / RPG: arco (o línea) hasta el punto apuntado, zona de efecto y distancia
    if (gun.w.launcher && a.alive && !g.mapOpen) { const [tx, ty] = R.toScreen(inp.wx, inp.wy), dd = Math.hypot(tx - px, ty - py), dm = Math.hypot(inp.wx - a.x, inp.wy - a.y);
      const armed = dm >= (gun.w.rocket ? 5 : 14), col = armed ? '214,163,65' : '200,87,75';
      x.strokeStyle = `rgba(${col},0.7)`; x.setLineDash([4, 6]); x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, py);
      if (gun.w.rocket) x.lineTo(tx, ty); else x.quadraticCurveTo((px + tx) / 2, (py + ty) / 2 - Math.min(dd * 0.25, 60) - dm * 0.08, tx, ty); x.stroke(); x.setLineDash([]);
      const rr = (gun.w.rocket ? 5 : 4) * R.view0.ppm; x.strokeStyle = `rgba(${col},0.55)`; x.beginPath(); x.arc(tx, ty, rr, 0, TAU); x.stroke();
      x.font = '500 11px "IBM Plex Mono", monospace'; x.fillStyle = `rgba(${col},0.95)`; x.textAlign = 'center'; x.fillText(`${Math.round(dm)} m${armed ? '' : ' · sin armar'}`, tx, ty - rr - 6); x.textAlign = 'left'; }
    // trayectoria de la granada mientras se mantiene G
    if (pc.gAim) { const [tx, ty] = R.toScreen(pc.gAim.x, pc.gAim.y), dd = Math.hypot(tx - px, ty - py); x.strokeStyle = 'rgba(214,163,65,0.75)'; x.setLineDash([5, 5]); x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo((px + tx) / 2, (py + ty) / 2 - dd * 0.35, tx, ty); x.stroke(); x.setLineDash([]);
      const rr = 4.2 * R.view0.ppm; x.strokeStyle = 'rgba(214,92,70,0.6)'; x.beginPath(); x.arc(tx, ty, rr, 0, TAU); x.stroke(); x.beginPath(); x.arc(tx, ty, 4, 0, TAU); x.stroke(); }
    // granadas vivas a la vista
    if (g.explosives) for (const o of g.explosives.list) { if (o.kind !== 'frag' || o.done) continue; const d2 = Math.hypot(o.x - a.x, o.y - a.y); if (d2 > 22) continue; const [gx, gy] = R.toScreen(o.x, o.y); x.strokeStyle = `rgba(214,92,70,${0.5 + 0.4 * Math.sin(g.time * 14)})`; x.lineWidth = 2; x.beginPath(); x.arc(gx, gy, 12, 0, TAU); x.stroke(); }
    // arma apoyada: corchete bajo la retícula
    if (pc.rest && a.alive) { x.strokeStyle = 'rgba(201,178,123,0.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(mx - 12, my + rad + 7); x.lineTo(mx - 12, my + rad + 11); x.lineTo(mx + 12, my + rad + 11); x.lineTo(mx + 12, my + rad + 7); x.stroke(); }
    if (prog >= 0) { x.strokeStyle = gun.reload >= 0 ? '#c9b27b' : '#c8574b'; x.lineWidth = 2; x.beginPath(); x.arc(mx, my, rad + 14, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(prog, 0, 1)); x.stroke(); }
    // línea tenue de puntería del arma hacia el cursor (orientación real con balanceo)
    x.strokeStyle = 'rgba(230,235,225,0.07)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px + Math.cos(a.aim) * 30, py + Math.sin(a.aim) * 30); x.lineTo(px + Math.cos(a.aim) * Math.hypot(mx - px, my - py), py + Math.sin(a.aim) * Math.hypot(mx - px, my - py)); x.stroke();
    for (const m of g.mates || g.squad || []) { const b = m.a; if (!b.alive) continue; const vis = Math.abs((b._dx ?? 1e9) - b.x) < 3, [sx, sy] = R.toScreen(vis ? b._dx : b.x, vis ? b._dy : b.y);
      const hh = b.health, heavy = hh.bleeds.some((q) => q.heavy), need = b.downed || heavy, bleed = hh.bleeds.length > 0, pulse = 0.55 + 0.45 * Math.sin(g.time * 6);
      const off = sx < 30 || sy < 40 || sx > innerWidth - 30 || sy > innerHeight - 30;
      if (off) {
        // fuera de pantalla: solo los que necesitan ayuda, con flecha en el borde, nombre y distancia
        if (need) { const cx = innerWidth / 2, cy = innerHeight / 2, an = Math.atan2(sy - cy, sx - cx), k = Math.min(Math.max(50, innerWidth / 2 - 300) / Math.abs(Math.cos(an) || 1e-6), Math.max(50, innerHeight / 2 - 150) / Math.abs(Math.sin(an) || 1e-6)), ex = cx + Math.cos(an) * k, ey = cy + Math.sin(an) * k;
          x.save(); x.translate(ex, ey); x.rotate(an); x.fillStyle = `rgba(196,69,46,${0.6 + 0.4 * pulse})`; x.beginPath(); x.moveTo(13, 0); x.lineTo(-6, -8); x.lineTo(-2, 0); x.lineTo(-6, 8); x.closePath(); x.fill(); x.restore();
          x.font = '600 13px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#ecdfc8'; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 3; x.fillText(`${m.name} · ${b.downed ? 'caído' : 'sangra'} · ${Math.round(Math.hypot(b.x - a.x, b.y - a.y))} m`, ex - Math.cos(an) * 22, ey - Math.sin(an) * 22 + 4); x.shadowBlur = 0; }
        continue;
      }
      x.strokeStyle = need ? `rgba(196,69,46,${0.7 + 0.3 * pulse})` : 'rgba(236,223,200,0.8)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(sx - 5, sy - 24); x.lineTo(sx, sy - 19); x.lineTo(sx + 5, sy - 24); x.stroke();
      x.font = '600 12px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 3; x.fillStyle = 'rgba(236,223,200,0.85)'; x.fillText(m.name, sx, sy - 28); x.shadowBlur = 0;
      // herido: cruz (caído o hemorragia grave) o gota (hemorragia leve) sobre el nombre; de cerca, la tecla
      if (need || bleed) { const iy = sy - 46;
        if (need) { x.fillStyle = `rgba(196,69,46,${0.75 + 0.25 * pulse})`; x.fillRect(sx - 2.5, iy - 8, 5, 16); x.fillRect(sx - 8, iy - 2.5, 16, 5); }
        else { x.fillStyle = 'rgba(210,166,84,0.95)'; x.beginPath(); x.moveTo(sx, iy - 8); x.quadraticCurveTo(sx + 6, iy, sx, iy + 6); x.quadraticCurveTo(sx - 6, iy, sx, iy - 8); x.fill(); }
        if (Math.hypot(b.x - a.x, b.y - a.y) < 2.4) { x.font = '600 11px "IBM Plex Mono", monospace'; x.fillStyle = '#ecdfc8'; x.fillText('H', sx + 16, iy + 4); x.strokeStyle = 'rgba(236,223,200,.6)'; x.lineWidth = 1; x.strokeRect(sx + 9.5, iy - 6.5, 13, 14); } }
      // contactos que ve el equipo y tú no
      if (m.visible && m.tgt && m.tgt.alive && !m.tgt._vis) { const [ex, ey] = R.toScreen(m.tgt.x, m.tgt.y); x.strokeStyle = 'rgba(214,92,70,0.85)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(ex, ey - 9); x.lineTo(ex + 8, ey + 6); x.lineTo(ex - 8, ey + 6); x.closePath(); x.stroke(); }
      if (m.human) continue;
      if ((m.order.type === 'hold' || m.order.type === 'move') && m.order.x !== undefined) { const [hx, hy] = R.toScreen(m.order.x, m.order.y); x.strokeStyle = 'rgba(147,177,139,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(hx, hy - 5); x.lineTo(hx + 5, hy); x.lineTo(hx, hy + 5); x.lineTo(hx - 5, hy); x.closePath(); x.stroke(); }
      if (m.order.type === 'suppress') { const [qx, qy] = R.toScreen(m.order.x, m.order.y); x.strokeStyle = 'rgba(214,163,65,0.5)'; x.setLineDash([4, 4]); x.beginPath(); x.arc(qx, qy, 26, 0, TAU); x.stroke(); x.setLineDash([]); }
    }
    this.opsMarks(x, a, R);
    // marca del jugador: rombo sobre el hostil (lleno si se le ve, hueco en su última posición conocida)
    if (g.mark) { const M = g.mark, [mx2, my2] = R.toScreen(M.x, M.y), live = M.actor && g.time - M.seen < 0.3, age = g.time - M.seen, al = clamp(1 - age / 30, 0.25, 1), dm = Math.round(Math.hypot(M.x - a.x, M.y - a.y));
      const cx = clamp(mx2, 20, innerWidth - 20), cy = clamp(my2 - (M.actor ? 30 : 0), 20, innerHeight - 20);
      x.strokeStyle = `rgba(230,80,60,${0.95 * al})`; x.fillStyle = `rgba(230,80,60,${0.35 * al})`; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy - 8); x.lineTo(cx + 7, cy); x.lineTo(cx, cy + 8); x.lineTo(cx - 7, cy); x.closePath(); if (live) x.fill(); x.stroke();
      if (!M.actor) { x.beginPath(); x.arc(mx2, my2, 10 + 3 * Math.sin(g.time * 4), 0, TAU); x.stroke(); }
      x.font = '500 10px "IBM Plex Mono", monospace'; x.textAlign = 'center'; x.fillStyle = `rgba(240,200,190,${al})`; x.fillText(`${dm} m`, cx, cy - 12); x.textAlign = 'left'; }
    if (this.mark && this.mark.t > 0) { this.mark.t -= 1 / 60; const [ox, oy] = R.toScreen(this.mark.x, this.mark.y), k = 1 - this.mark.t / 1.6; x.strokeStyle = `rgba(201,178,123,${0.9 * (1 - k)})`; x.lineWidth = 2; x.beginPath(); x.arc(ox, oy, 8 + k * 26, 0, TAU); x.stroke(); }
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
        x.font = '600 12px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#ffd9c8'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 3; x.fillText(`${dm} m`, 0, -31); x.restore();
      } else {
        const cx = innerWidth / 2, cy = innerHeight / 2, an = Math.atan2(ty - cy, tx - cx), k = Math.min((innerWidth / 2 - 40) / Math.abs(Math.cos(an) || 1e-6), (innerHeight / 2 - 40) / Math.abs(Math.sin(an) || 1e-6)), ex = cx + Math.cos(an) * k, ey = cy + Math.sin(an) * k;
        x.save(); x.globalAlpha = al; x.translate(ex, ey); x.rotate(an); x.fillStyle = `rgb(${col})`; x.beginPath(); x.moveTo(15, 0); x.lineTo(-7, -10); x.lineTo(-2, 0); x.lineTo(-7, 10); x.closePath(); x.fill(); x.restore();
        x.save(); x.globalAlpha = al; x.font = '600 13px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#ffd9c8'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 3; x.fillText(`${dm} m`, ex - Math.cos(an) * 26, ey - Math.sin(an) * 26 + 4); x.restore();
      }
    }
    for (const h of pc.hitDirs) { const al = clamp(h.t / 1.6, 0, 1); x.strokeStyle = `rgba(210,70,55,${0.75 * al})`; x.lineWidth = 5; x.beginPath(); x.arc(px, py, 64, h.ang - 0.32, h.ang + 0.32); x.stroke(); }
  }
  // ---------------------------------------------------------------- operación en marcha
  // panel de objetivos (izquierda) y mensajes del mando; en un invitado llegan con la situación
  opsPanel() {
    const g = this.g, V = g.warView, o = V && V.o; $('obj').classList.toggle('ops', !!o); $('squad').style.top = o ? Math.round($('obj').getBoundingClientRect().bottom + 16) + 'px' : ''; if (!o) return;
    const L = [...o.m, ...o.s.map((q) => Object.assign({ sec: 1 }, q))], all = o.m.length && o.m.every((q) => q.s === 1), key = JSON.stringify([o.n, L.map((q) => [q.t, q.s, q.p, q.eta]), o.e.n]);
    if (key !== this.opKey) { this.opKey = key; $('objT').textContent = o.n; $('objL').innerHTML = L.map((q) => `<li class="${q.s === 1 ? 'ok' : q.s === 2 ? 'no' : ''}${q.sec ? ' sec' : ''}">${q.t}${q.k === 'convoy' && q.eta > 0 && !q.s ? `. Sale en ${Math.floor(q.eta / 60)}:${String(q.eta % 60).padStart(2, '0')}` : ''}${!q.s && q.p > 0 && q.p < 100 ? `<u style="width:${q.p}%"></u>` : ''}</li>`).join('') + (all || !o.m.length ? `<li>${o.m.length ? 'Salir' : 'Salida'}: ${o.e.n}</li>` : ''); }
    if (this.opN === undefined) this.opN = 0; if (o.mn > this.opN) { const N = Math.min(o.msg.length, o.mn - this.opN); for (const m of o.msg.slice(-N)) { this.squadMsg('Mando', m.t); if (m.k !== 'info') { this.toast(m.t); this.toastT = 3.2; } } this.opN = o.mn; }
  }
  // objetivos en el terreno: esquinas sobre el sitio o flecha en el borde, con nombre corto y distancia
  opsMarks(x, a, R) {
    const V = this.g.warView, o = V && V.o; for (const m of this.g.troops || []) { const b = m.a; if (!b.alive || b.asleep || b.captive || b.gone || b.veh) continue; const vis = Math.abs((b._dx ?? 1e9) - b.x) < 3, [sx, sy] = R.toScreen(vis ? b._dx : b.x, vis ? b._dy : b.y); if (sx < 0 || sy < 0 || sx > innerWidth || sy > innerHeight) continue; x.strokeStyle = 'rgba(157,187,140,.75)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(sx - 4, sy - 22); x.lineTo(sx, sy - 18); x.lineTo(sx + 4, sy - 22); x.stroke(); }
    if (!o) return; const W = innerWidth, H = innerHeight, all = o.m.length && o.m.every((q) => q.s), N = { demo: 'Demoler', scan: 'Observar', grab: 'Documentos', free: 'Rehén', take: 'Tomar', hold: 'Defender', convoy: 'Convoy', supply: 'Suministros', hvt: 'Objetivo', join: 'Unidad aislada', bring: 'Unidad aislada' };
    const put = (X, Y, t, col, small, man) => { const [sx, sy] = R.toScreen(X, Y), d = Math.hypot(X - a.x, Y - a.y), off = sx < 60 || sy < 60 || sx > W - 60 || sy > H - 60, D = d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'; x.save(); x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 3; x.strokeStyle = x.fillStyle = col; x.textAlign = 'center'; x.font = `600 ${small ? 12 : 13}px "Barlow Condensed", sans-serif`;
      if (off) { const cx = W / 2, cy = H / 2, an = Math.atan2(sy - cy, sx - cx), k = Math.min((W / 2 - 300) / Math.abs(Math.cos(an) || 1e-6), (H / 2 - 105) / Math.abs(Math.sin(an) || 1e-6)), ex = cx + Math.cos(an) * k, ey = cy + Math.sin(an) * k; x.globalAlpha = small ? 0.8 : 0.95; x.save(); x.translate(ex, ey); x.rotate(an); x.beginPath(); x.moveTo(9, 0); x.lineTo(0, -6); x.moveTo(9, 0); x.lineTo(0, 6); x.lineWidth = 2; x.stroke(); x.restore(); x.fillText(`${t}, ${D}`, ex, ey + (Math.sin(an) > 0.5 ? -14 : 24)); }
      else { const r = man ? 15 : 22; x.globalAlpha = d < 6 ? 0.45 : 0.9; x.lineWidth = 1.8; x.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.moveTo(sx + i * r, sy + j * (r - 7)); x.lineTo(sx + i * r, sy + j * r); x.lineTo(sx + i * (r - 7), sy + j * r); } x.stroke(); x.fillText(d < 6 ? t : `${t}, ${D}`, sx, sy - r - 8); } x.restore(); };
    for (const q of o.m) if (!q.s && q.k !== 'vivos') { if (q.k === 'supply' && !o.m[0].s) continue; if (q.k === 'bring' && !o.m[0].s) continue; put(q.x, q.y, N[q.k] || 'Objetivo', '#fff1d8', 0, q.k === 'hvt' || q.k === 'free'); }
    for (const q of o.s) if (!q.s && q.k !== 'vivos' && Math.hypot(q.x - a.x, q.y - a.y) < 190) put(q.x, q.y, N[q.k] || 'Secundario', '#c2a477', 1);
    if (all || o.ty === 'libre' || o.m.some((q) => (q.k === 'free' || q.k === 'grab' || q.k === 'bring') && !q.at && q.s === 0 && o.a.every((z) => z.id !== q.id)) || Math.hypot(o.e.x - a.x, o.e.y - a.y) < 60) put(o.e.x, o.e.y, 'Extracción', '#e8c870', !all);
    if (o.rv && Math.hypot(o.rv.x - a.x, o.rv.y - a.y) > 8) put(o.rv.x, o.rv.y, 'Reunión', '#a9d8ee', 1);
  }
  // mapa de situación: el mismo dibujo que en la planificación, con lo que se sabe ahora
  warMap() {
    const g = this.g, V = g.warView, c = $('map'), n = g.time - (this.wmT ?? -9); $('mapov').classList.add('war'); if (n < 0.12 && n >= 0) return; this.wmT = g.time; if (c.width !== 1200) c.width = c.height = 1200; const a = g.player.a, o = V.o, s = 1200 / g.terr.size, op = o ? { z: o.ty === 'libre' ? null : o.z, m: o.m, s: o.s, path: o.path } : null;
    drawWar(c, g.terr, V, { s, op, exit: o && o.e, rv: o && o.rv, me: { x: a.x, y: a.y, aim: a.aim }, mates: (g.mates || g.squad).filter((m) => m.a.alive).map((m) => ({ x: m.a.x, y: m.a.y, c: m.human ? '#ffd977' : '#9dbb8c' })) });
    const key = JSON.stringify([o && o.mn, V.rd, o && o.c]); if (key === this.miKey) return; this.miKey = key; const I = $('mapInfo'); I.innerHTML = `<h3>${o ? o.n : g.D.name}</h3>${o ? `<p>${o.c ? `${o.c} cargas de demolición` : 'Sin cargas de demolición'}</p>` : ''}<p>${V.rd < 1 ? 'La milicia se ha quedado sin radio: sus avisos tardan.' : 'La milicia tiene radio: avisa en segundos.'}</p>${o && o.msg.length ? `<h4>Últimos avisos</h4>${o.msg.slice().reverse().map((m) => `<p>${m.t}</p>`).join('')}` : ''}<h4>Fiabilidad</h4><div class="lg1"></div>`;
    const L = I.querySelector('.lg1'); for (const [k, t] of [['confirmado', 'Visto o confirmado'], ['comunicado', 'Comunicado por radio'], ['antiguo', 'Antiguo: puede haberse movido'], ['posible', 'Sin confirmar'], ['own', 'Unidad propia']]) { const q = document.createElement('canvas'), x = q.getContext('2d'); q.width = 44; q.height = 36; x.translate(22, 18); if (k === 'own') { x.fillStyle = '#9dbb8c'; x.fillRect(-11, -8, 22, 16); } else if (k === 'posible') { x.fillStyle = '#ffb59a'; x.font = "600 30px 'Barlow Condensed',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 0, 1); } else { x.globalAlpha = k === 'antiguo' ? 0.45 : 1; x.rotate(Math.PI / 4); x.lineWidth = 4; x.strokeStyle = '#d4553a'; x.fillStyle = k === 'confirmado' ? '#d4553a' : '#1b1310'; x.beginPath(); x.rect(-8, -8, 16, 16); x.fill(); x.stroke(); } const e = document.createElement('span'); e.textContent = t; L.append(q, e); }
  }
  buildMap() {
    const W = this.g.world, c = $('map'); if (this.g.terr) { const s = (this.mapS = 1200 / W.wm); c.width = c.height = 1200; drawTerritory(c, this.g.terr, s); this.mapBase = c.getContext('2d').getImageData(0, 0, 1200, 1200); this.mapBuilt = true; return; }
    const s = 6; c.width = W.wm * s; c.height = W.hm * s; const x = c.getContext('2d'), im = x.createImageData(c.width, c.height);
    const col = { [GM.SAND]: [176, 150, 112], [GM.DIRT]: [150, 124, 96], [GM.ASPHALT]: [62, 62, 64], [GM.PAVER]: [128, 120, 110], [GM.CURB]: [150, 148, 140], [GM.SLAB]: [126, 124, 118], [GM.TILE]: [96, 92, 86], [GM.WOODF]: [96, 76, 56], [GM.GARAGE]: [100, 98, 92], [GM.TERRAZZO]: [110, 106, 100], [GM.GRASS]: [120, 120, 76], [GM.RUBBLE]: [130, 124, 114], [GM.THRESH]: [140, 136, 126], [GM.GRAVEL]: [130, 126, 116] };
    for (let y = 0; y < c.height; y++) for (let X = 0; X < c.width; X++) { const i = W.idx((X + 0.5) / s, (y + 0.5) / s), o = (y * c.width + X) * 4; let cc = col[W.gmat[i]] || [120, 120, 120]; const t = W.top[i];
      if (W.bid[i] && W.hi[i] > W.lo[i]) cc = cc.map((v) => v * 0.7); if (t > 0.3 && !(W.hi[i] > W.lo[i] && W.lo[i] < 0.05)) cc = t > 2.3 ? [32, 34, 34] : [70, 72, 70];
      im.data[o] = cc[0]; im.data[o + 1] = cc[1]; im.data[o + 2] = cc[2]; im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); this.mapBase = x.getImageData(0, 0, c.width, c.height); this.mapBuilt = true;
  }
  showMap(v) {
    $('mapov').hidden = !v; if (v && this.g.warView) { this.warMap(); return; } if (v && !this.mapBuilt) this.buildMap(); if (!v) return;
    const c = $('map'), x = c.getContext('2d'), s = this.mapS || 6, a = this.g.player.a; x.putImageData(this.mapBase, 0, 0);
    x.save(); x.translate(a.x * s, a.y * s); x.rotate(a.aim); x.fillStyle = '#e8c870'; x.beginPath(); x.moveTo(12, 0); x.lineTo(-7, 6); x.lineTo(-4, 0); x.lineTo(-7, -6); x.closePath(); x.fill(); x.restore();
    x.fillStyle = 'rgba(230,230,220,0.85)'; x.font = '600 13px "Barlow Condensed", sans-serif';
    if (!this.g.terr) for (const [t, X, Y] of (this.g.D.labels || [])) x.fillText(t, X * s, Y * s);
    for (const m of this.g.mates || this.g.squad || []) { if (!m.a.alive) continue; x.fillStyle = m.human ? '#c9b27b' : '#93b18b'; x.beginPath(); x.arc(m.a.x * s, m.a.y * s, 5, 0, TAU); x.fill(); }
    for (const M of this.g.terr ? [] : this.g.emplacements || []) { x.strokeStyle = '#d6a341'; x.lineWidth = 2; x.beginPath(); x.moveTo(M.x * s, M.y * s); x.arc(M.x * s, M.y * s, 26, M.dir + M.arc[0], M.dir + M.arc[1]); x.closePath(); x.stroke(); }
  }
}
