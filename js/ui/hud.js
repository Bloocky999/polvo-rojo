// HUD: estado físico por zonas, sangre/resistencia/placas, arma y cargadores reales,
// brújula, objetivo, retícula que refleja la dispersión real y avisos de dirección de impacto.
import { clamp, TAU } from '../core/util.js';
import { ammoIn } from '../sim/weapons.js';
import { GM } from '../world/materials.js';
import { ROLES, ITEMS } from '../sim/items.js';
import { AMMO } from '../sim/weapons.js';
import { drawIcon } from './inventory.js';
const $ = (id) => document.getElementById(id);

export class HUD {
  constructor(game) {
    this.g = game; this.ov = $('ov'); this.ox = this.ov.getContext('2d'); this.cmp = $('cmp').getContext('2d');
    this.ids = ['obj', 'compass', 'status', 'weapon', 'prompt', 'squad', 'radio', 'orders', 'quick']; this.qIcons = {}; this.msgs = []; this.toastT = 0; this.domT = 0;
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
  orderMark(x, y, type) { this.mark = { x, y, type, t: 1.6 }; }
  update(dt, inp) {
    const g = this.g, pc = g.player, a = pc.a, gun = a.gun, H = a.health;
    this.toastT -= dt; if (this.toastT < 0.6) $('toast').style.opacity = Math.max(0, this.toastT / 0.6);
    this.domT -= dt;
    if (this.domT <= 0) {
      this.domT = 0.08;
      for (const k of ['head', 'thorax', 'stomach', 'armL', 'armR', 'legL', 'legR']) {
        const f = clamp(H.p[k] / H.max[k], 0, 1), bleed = H.bleeds.some((b) => b.part === k);
        const c = f <= 0 ? '#2a1412' : bleed ? `rgb(${200},${70 + f * 30 | 0},${60})` : f > 0.8 ? '#8f9c8c' : f > 0.45 ? '#c9a450' : '#c4573f';
        $('b_' + k).setAttribute('fill', c);
      }
      $('blood').style.width = clamp((H.blood - 2700) / 2300, 0, 1) * 100 + '%'; $('blood').style.background = H.blood < 3800 ? 'var(--bad)' : 'var(--fg)';
      $('stam').style.width = pc.stamina * 100 + '%'; $('plate').style.width = clamp(H.plate, 0, 100) + '%';
      const tags = []; const br = H.bleedRate();
      if (br > 0) tags.push(`<span class="tag bad">Hemorragia${br > 9 ? ' grave' : ''}</span>`);
      if (H.painEff > 0.45) tags.push('<span class="tag warn">Dolor</span>'); if (H.frac.size) tags.push(`<span class="tag warn">Fractura${H.frac.size > 1 ? 's' : ''}</span>`); if (H.painkT > 0) tags.push(`<span class="tag">Analgésico ${Math.ceil(H.painkT)} s</span>`); if (H.tq.size) tags.push('<span class="tag">Torniquete</span>'); if (a.supp > 0.35) tags.push('<span class="tag warn">Suprimido</span>');
      if (pc.bandT >= 0) tags.push(`<span class="tag">${a.act?.type === 'aid' ? 'Atendiendo' : 'Tratando'}</span>`); if (gun.reload >= 0) tags.push(`<span class="tag">${gun.empty ? 'Recarga en vacío' : 'Recarga táctica'}</span>`);
      $('tags').innerHTML = tags.join('');
      { const md = a.inv ? a.inv.meds() : {}, n = (k) => (md[k] ? md[k].n : 0); $('kit').textContent = `${ROLES[a.role]?.name || ''} · Granadas ${a.grenadeCount} · Vendas ${n('bandage')} · Torn. ${n('tourniquet')} · ${a.inv ? a.inv.weight().toFixed(1) + ' kg' : ''}${a.flashlight ? ' · Linterna' : ''}`; }
      $('wName').textContent = a.glMode ? 'M203 · lanzagranadas' : gun.w.name; $('wCal').textContent = gun.w.cal; $('rnd').textContent = ammoIn(gun);
      $('rnd').style.color = gun.mag + gun.chamber <= Math.ceil(gun.w.mag * 0.2) ? 'var(--warn)' : '#eef1ec';
      $('mags').innerHTML = gun.mags.slice(0, 14).map((m) => `<span><u style="height:${(m / gun.w.mag) * 100}%"></u></span>`).join('') + (gun.mags.length > 14 ? `<em>+${gun.mags.length - 14}</em>` : '');
      { const gl = !a.glMode && a.primary && a.primary.gl; $('wCal').textContent = gun.w.cal + (gun.ammo && AMMO[gun.ammo] ? ' · ' + AMMO[gun.ammo].name : '') + (gl ? ` · M203 ${gl.mag + gl.chamber ? 'cargado' : 'vacío'} +${gl.mags.length} (V/3)` : a.glMode ? ' · V/3 vuelve al fusil' : '') + (gun.w.tube ? ` · ${gun.mags[0] || 0} sueltos` : ''); }
      { const h = gun.heat || 0; $('wHeat').style.width = h * 100 + '%'; $('wHeat').style.background = h > 0.85 ? '#e0603a' : h > 0.6 ? '#d6a341' : '#cfd5cd'; const A = a.act && a.act.type;
        $('wState').textContent = A === 'clear' ? 'Desencasquillando' : A === 'barrel' ? 'Cambiando cañón' : gun.jam ? 'Encasquillada · R' : gun.hot ? (gun.w.barrel ? 'Al rojo · mantén R' : 'Sobrecalentada') : h > 0.65 ? 'Caliente' : ''; $('wState').style.color = h > 0.65 && !gun.jam && !gun.hot ? 'var(--warn)' : ''; }
      // barra de atajos 4-7
      if (a.inv) { const key = a.inv.quick.map((id) => id + ':' + (id ? a.inv.count((i) => i.def.id === id) : 0)).join('|'); if (key !== this.qKey) { this.qKey = key; const host = $('quick'); host.innerHTML = '';
        a.inv.quick.forEach((id, k) => { const n = id ? a.inv.count((i) => i.def.id === id) : 0, b = document.createElement('div'); b.className = 'qb' + (id && n ? '' : ' none'); b.innerHTML = `<b>${k + 4}</b>`;
          if (id) { let c = this.qIcons[id]; if (!c) { c = document.createElement('canvas'); c.width = c.height = 80; const x = c.getContext('2d'); x.scale(2, 2); drawIcon(x, { def: ITEMS[id], rot: false }, 40, 40); this.qIcons[id] = c; } const cc = document.createElement('canvas'); cc.width = cc.height = 80; cc.getContext('2d').drawImage(c, 0, 0); b.appendChild(cc); b.insertAdjacentHTML('beforeend', `<i>${n}</i>`); }
          host.appendChild(b); }); } }
      $('wMode').textContent = a.glMode ? 'M203' : gun.w.modes[gun.mode]; $('wStance').textContent = (a.sprint ? 'Corriendo' : a.crouch ? 'Agachado' : 'De pie') + (pc.rest ? ' · Arma apoyada' : '');
      const H2 = g.hostiles || g.ai, alive = H2.filter((x) => x.a.alive).length, tot = H2.length;
      $('objT').textContent = alive ? 'Neutralizar hostiles' : 'Sector despejado';
      const t = g.time | 0; $('objS').innerHTML = `<b>${tot - alive}</b> / ${tot} neutralizados · ${String((t / 60) | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      // equipo
      const MT = g.mates || g.squad;
      if (MT && MT.length) {
        $('sqRows').innerHTML = MT.map((m) => { const b = m.a, hh = b.health, f = clamp((hh.blood - 2700) / 2300, 0, 1); const col = !b.alive ? '#3a2220' : b.downed ? 'var(--bad)' : hh.bleeds.length ? 'var(--warn)' : 'var(--ok)';
          const am = !b.alive ? '—' : m.human ? (b.netAm || '—') : m.am ?? b.gun.mag + b.gun.chamber + '/' + b.gun.mags.length; return `<div class="row"><span class="dot" style="background:${col}"></span><span class="nm">${m.name}<small>${ROLES[b.role]?.tag || ''}</small></span><span class="st">${b.alive ? (b.downed ? 'Caído' : m.status) : 'Baja'}</span><span class="am">${am}</span></div>`; }).join('');
        const roe = g.squad.find((m) => m.a.alive); if (roe) { $('roe').textContent = roe.roe === 'free' ? 'Fuego libre' : 'Alto el fuego'; $('roe').className = 'roe' + (roe.roe === 'free' ? '' : ' hold'); }
      }
      for (const m of this.msgs) { m.t -= 0.08; if (m.t < 1) m.el.style.opacity = Math.max(0, m.t); }
      const d = pc.door; let pr = '';
      if (d && a.alive) pr = d.kind === 'shutter' ? (d.open ? 'F · Bajar persiana' : 'F · Subir persiana') : d.open ? 'F · Cerrar' : (d.kind === 'door' ? 'F · Abrir   ·   mantener F · Patada' : 'F · Abrir');
      if (a.mount) pr = `${a.mount.w.name} · clic disparar · R cambiar cinta · F o mover: dejar el arma`;
      else if (pc.emp && a.alive) pr = `F · Usar ${pc.emp.kind === 'dshk' ? 'DShK 12,7' : 'PKM en trípode'}`;
      if (!pr && a.alive && !a.mount) { const dead = g.actors.some((o) => !o.alive && o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 1.7), pile = g.lootPileAt && g.lootPileAt(a.x, a.y); if (dead) pr = 'Tab · Registrar el cuerpo'; else if (pile) pr = 'Tab · Recoger del suelo'; }
      if (!pr && a.alive && H.bleeds.length) pr = `H · Atención médica (Espacio: tratar todo) · pierdes ${Math.round(H.bleedRate() * 60)} ml/min`;
      if (pc.gHold) pr = 'Suelta G para lanzar · clic izq.+der. cancela';
      { const near = g.explosives && g.explosives.list.find((o) => o.kind === 'frag' && !o.done && Math.hypot(o.x - a.x, o.y - a.y) < 9); if (near) pr = '¡GRANADA CERCA!'; $('prompt').style.color = near ? 'var(--bad)' : ''; }
      $('prompt').textContent = pr;
      if (g.showFps) { $('fps').hidden = false; $('fps').textContent = (1000 / g.renderer.frameMs).toFixed(0) + ' FPS · ' + Math.round(g.renderer.iw) + '×' + Math.round(g.renderer.ih); } else $('fps').hidden = true;
    }
    this.drawCompass(a.aim); this.drawOverlay(inp);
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
    const [px, py] = R.toScreen(a.x, a.y), mx = inp.sx, my = inp.sy, d = Math.hypot(inp.wx - a.x, inp.wy - a.y);
    const rad = clamp(Math.tan(pc.spread) * d * R.view0.ppm, 5, 140);
    x.lineWidth = 1.5; x.strokeStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(mx, my, rad + 1, 0, TAU); x.stroke();
    x.strokeStyle = a.ads ? 'rgba(235,240,232,0.95)' : 'rgba(225,230,222,0.75)'; x.lineWidth = 1; x.beginPath(); x.arc(mx, my, rad, 0, TAU); x.stroke();
    for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2; x.beginPath(); x.moveTo(mx + Math.cos(an) * (rad + 3), my + Math.sin(an) * (rad + 3)); x.lineTo(mx + Math.cos(an) * (rad + 9), my + Math.sin(an) * (rad + 9)); x.stroke(); }
    x.fillStyle = '#f0f3ee'; x.fillRect(mx - 1, my - 1, 2, 2);
    const gun = a.gun; const prog = gun.reload >= 0 ? gun.reload : pc.bandT >= 0 ? pc.bandT : a.act && (a.act.type === 'clear' || a.act.type === 'barrel') ? a.act.t : -1;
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
    for (const m of g.mates || g.squad || []) { const b = m.a; if (!b.alive) continue; const [sx, sy] = R.toScreen(b.x, b.y);
      x.strokeStyle = b.downed ? 'rgba(200,87,75,0.9)' : 'rgba(147,177,139,0.85)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(sx - 5, sy - 24); x.lineTo(sx, sy - 19); x.lineTo(sx + 5, sy - 24); x.stroke();
      x.font = '500 9px "IBM Plex Mono", monospace'; x.textAlign = 'center'; x.fillStyle = 'rgba(205,214,205,0.7)'; x.fillText(m.name.toUpperCase(), sx, sy - 28);
      // contactos que ve el equipo y tú no
      if (m.visible && m.tgt && m.tgt.alive && !m.tgt._vis) { const [ex, ey] = R.toScreen(m.tgt.x, m.tgt.y); x.strokeStyle = 'rgba(214,92,70,0.85)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(ex, ey - 9); x.lineTo(ex + 8, ey + 6); x.lineTo(ex - 8, ey + 6); x.closePath(); x.stroke(); }
      if (m.human) continue;
      if ((m.order.type === 'hold' || m.order.type === 'move') && m.order.x !== undefined) { const [hx, hy] = R.toScreen(m.order.x, m.order.y); x.strokeStyle = 'rgba(147,177,139,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(hx, hy - 5); x.lineTo(hx + 5, hy); x.lineTo(hx, hy + 5); x.lineTo(hx - 5, hy); x.closePath(); x.stroke(); }
      if (m.order.type === 'suppress') { const [qx, qy] = R.toScreen(m.order.x, m.order.y); x.strokeStyle = 'rgba(214,163,65,0.5)'; x.setLineDash([4, 4]); x.beginPath(); x.arc(qx, qy, 26, 0, TAU); x.stroke(); x.setLineDash([]); }
    }
    // marca del jugador: rombo sobre el hostil (lleno si se le ve, hueco en su última posición conocida)
    if (g.mark) { const M = g.mark, [mx2, my2] = R.toScreen(M.x, M.y), live = M.actor && g.time - M.seen < 0.3, age = g.time - M.seen, al = clamp(1 - age / 30, 0.25, 1), dm = Math.round(Math.hypot(M.x - a.x, M.y - a.y));
      const cx = clamp(mx2, 20, innerWidth - 20), cy = clamp(my2 - (M.actor ? 30 : 0), 20, innerHeight - 20);
      x.strokeStyle = `rgba(230,80,60,${0.95 * al})`; x.fillStyle = `rgba(230,80,60,${0.35 * al})`; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy - 8); x.lineTo(cx + 7, cy); x.lineTo(cx, cy + 8); x.lineTo(cx - 7, cy); x.closePath(); if (live) x.fill(); x.stroke();
      if (!M.actor) { x.beginPath(); x.arc(mx2, my2, 10 + 3 * Math.sin(g.time * 4), 0, TAU); x.stroke(); }
      x.font = '500 10px "IBM Plex Mono", monospace'; x.textAlign = 'center'; x.fillStyle = `rgba(240,200,190,${al})`; x.fillText(`${dm} m`, cx, cy - 12); x.textAlign = 'left'; }
    if (this.mark && this.mark.t > 0) { this.mark.t -= 1 / 60; const [ox, oy] = R.toScreen(this.mark.x, this.mark.y), k = 1 - this.mark.t / 1.6; x.strokeStyle = `rgba(201,178,123,${0.9 * (1 - k)})`; x.lineWidth = 2; x.beginPath(); x.arc(ox, oy, 8 + k * 26, 0, TAU); x.stroke(); }
    x.textAlign = 'left';
    for (const h of pc.hitDirs) { const al = clamp(h.t / 1.6, 0, 1); x.strokeStyle = `rgba(210,70,55,${0.75 * al})`; x.lineWidth = 5; x.beginPath(); x.arc(px, py, 64, h.ang - 0.32, h.ang + 0.32); x.stroke(); }
  }
  buildMap() {
    const W = this.g.world, c = $('map'), s = 6; c.width = W.wm * s; c.height = W.hm * s; const x = c.getContext('2d'), im = x.createImageData(c.width, c.height);
    const col = { [GM.SAND]: [176, 150, 112], [GM.DIRT]: [150, 124, 96], [GM.ASPHALT]: [62, 62, 64], [GM.PAVER]: [128, 120, 110], [GM.CURB]: [150, 148, 140], [GM.SLAB]: [126, 124, 118], [GM.TILE]: [96, 92, 86], [GM.WOODF]: [96, 76, 56], [GM.GARAGE]: [100, 98, 92], [GM.TERRAZZO]: [110, 106, 100], [GM.GRASS]: [120, 120, 76], [GM.RUBBLE]: [130, 124, 114], [GM.THRESH]: [140, 136, 126], [GM.GRAVEL]: [130, 126, 116] };
    for (let y = 0; y < c.height; y++) for (let X = 0; X < c.width; X++) { const i = W.idx((X + 0.5) / s, (y + 0.5) / s), o = (y * c.width + X) * 4; let cc = col[W.gmat[i]] || [120, 120, 120]; const t = W.top[i];
      if (W.bid[i] && W.hi[i] > W.lo[i]) cc = cc.map((v) => v * 0.7); if (t > 0.3 && !(W.hi[i] > W.lo[i] && W.lo[i] < 0.05)) cc = t > 2.3 ? [32, 34, 34] : [70, 72, 70];
      im.data[o] = cc[0]; im.data[o + 1] = cc[1]; im.data[o + 2] = cc[2]; im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); this.mapBase = x.getImageData(0, 0, c.width, c.height); this.mapBuilt = true;
  }
  showMap(v) {
    if (v && !this.mapBuilt) this.buildMap(); $('mapov').hidden = !v; if (!v) return;
    const c = $('map'), x = c.getContext('2d'), s = 6, a = this.g.player.a; x.putImageData(this.mapBase, 0, 0);
    x.save(); x.translate(a.x * s, a.y * s); x.rotate(a.aim); x.fillStyle = '#e8c870'; x.beginPath(); x.moveTo(12, 0); x.lineTo(-7, 6); x.lineTo(-4, 0); x.lineTo(-7, -6); x.closePath(); x.fill(); x.restore();
    x.fillStyle = 'rgba(230,230,220,0.85)'; x.font = '600 13px "Barlow Condensed", sans-serif';
    for (const [t, X, Y] of (this.g.D.labels || [])) x.fillText(t, X * s, Y * s);
    for (const m of this.g.mates || this.g.squad || []) { if (!m.a.alive) continue; x.fillStyle = m.human ? '#c9b27b' : '#93b18b'; x.beginPath(); x.arc(m.a.x * s, m.a.y * s, 5, 0, TAU); x.fill(); }
    for (const M of this.g.emplacements || []) { x.strokeStyle = '#d6a341'; x.lineWidth = 2; x.beginPath(); x.moveTo(M.x * s, M.y * s); x.arc(M.x * s, M.y * s, 26, M.dir + M.arc[0], M.dir + M.arc[1]); x.closePath(); x.stroke(); }
  }
}
