import { sectorName } from '../world/procgen.js';
// Menú principal: ilustración pintada por código (el barrio al atardecer o de noche), pestañas de
// operación, rol (con el equipo completo en sus rejillas), equipo, ajustes y controles.
import { ROLES, ROLE_ORDER, squadRoles, buildLoadout, ammoChoices, iw, ih } from '../sim/items.js';
import { AMMO } from '../sim/weapons.js';
import { drawIcon, drawGunIcon } from './inventory.js';
import { RNG, store } from '../core/util.js';
import { synth, radioize, speaker, LINES, VSR } from '../audio/speech.js';
const $ = (id) => document.getElementById(id);
const NAMES = ['Vega', 'Ruiz', 'Moreno'];

// ---------------------------------------------------------------- ilustración
export function paintHero(cv, night) {
  const dpr = Math.min(2, devicePixelRatio || 1), W = (cv.width = Math.round(cv.clientWidth * dpr)), H = (cv.height = Math.round(cv.clientHeight * dpr)); if (!W || !H) return;
  const x = cv.getContext('2d'), r = new RNG(7), u = H / 100, hz = H * 0.64;
  // cielo
  const sky = x.createLinearGradient(0, 0, 0, hz);
  if (night) { sky.addColorStop(0, '#04060b'); sky.addColorStop(0.6, '#0b1322'); sky.addColorStop(1, '#1a2740'); } else { sky.addColorStop(0, '#171a2a'); sky.addColorStop(0.42, '#4b2f3a'); sky.addColorStop(0.78, '#b0613f'); sky.addColorStop(1, '#e6a35a'); }
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  if (night) { for (let i = 0; i < 380; i++) { x.fillStyle = `rgba(220,225,240,${r.range(0.15, 0.9)})`; const s = r.range(0.4, 1.4) * dpr; x.fillRect(r.next() * W, r.next() * hz * 0.85, s, s); }
    const mx = W * 0.86, my = H * 0.36, mr = 3.6 * u; const mg = x.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 6); mg.addColorStop(0, 'rgba(200,215,240,0.35)'); mg.addColorStop(1, 'rgba(200,215,240,0)'); x.fillStyle = mg; x.fillRect(0, 0, W, H); x.fillStyle = '#dfe4ee'; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill(); x.fillStyle = 'rgba(160,170,190,0.35)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(mx + r.range(-mr * 0.6, mr * 0.6), my + r.range(-mr * 0.6, mr * 0.6), r.range(mr * 0.1, mr * 0.3), 0, 7); x.fill(); } }
  else { const sx = W * 0.72, sy = hz - 6 * u, sr = 6 * u; const sg = x.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 9); sg.addColorStop(0, 'rgba(255,214,150,0.85)'); sg.addColorStop(0.25, 'rgba(240,150,80,0.35)'); sg.addColorStop(1, 'rgba(240,150,80,0)'); x.fillStyle = sg; x.fillRect(0, 0, W, H); x.fillStyle = '#ffe2a8'; x.beginPath(); x.arc(sx, sy, sr, 0, 7); x.fill();
    for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(120,60,60,${r.range(0.08, 0.18)})`; x.fillRect(0, hz - r.range(10, 34) * u, W, r.range(0.4, 1.4) * u); } }
  // capas de edificios: lejos (bruma) → cerca (silueta)
  const layer = (base, hmin, hmax, col, lit, density) => {
    let X = -10; x.fillStyle = col;
    while (X < W + 10) { const w = r.range(5, 14) * u * density, h = r.range(hmin, hmax) * u; x.fillRect(X, base - h, w, h + H);
      if (r.chance(0.35)) x.fillRect(X + w * r.range(0.2, 0.6), base - h - 1.6 * u, 2.2 * u, 1.6 * u); // depósito de agua
      if (r.chance(0.18)) { x.fillRect(X + w * 0.7, base - h - 6 * u, 0.25 * u, 6 * u); }  // antena
      if (r.chance(0.12)) { x.beginPath(); x.ellipse(X + w * 0.3, base - h - 0.6 * u, 1.2 * u, 0.7 * u, -0.5, 0, 7); x.fill(); } // parabólica
      if (lit) for (let k = 0; k < 4; k++) if (r.chance(lit)) { x.fillStyle = night ? `rgba(255,190,110,${r.range(0.5, 0.9)})` : `rgba(255,200,140,${r.range(0.25, 0.5)})`; x.fillRect(X + r.range(0.15, 0.8) * w, base - h + r.range(0.2, 0.8) * h, 0.9 * u, 1.1 * u); x.fillStyle = col; }
      X += w + r.range(-1, 3) * u; }
  };
  layer(hz + 2 * u, 4, 12, night ? '#1e2a40' : '#6a4148', night ? 0.08 : 0, 1.2);
  const hz2 = x.createLinearGradient(0, hz - 14 * u, 0, hz + 6 * u); hz2.addColorStop(0, night ? 'rgba(30,40,60,0)' : 'rgba(220,140,90,0)'); hz2.addColorStop(1, night ? 'rgba(30,40,60,0.55)' : 'rgba(220,140,90,0.55)'); x.fillStyle = hz2; x.fillRect(0, hz - 14 * u, W, 20 * u);
  layer(hz + 9 * u, 8, 20, night ? '#101624' : '#3c2730', night ? 0.25 : 0.12, 1.4);
  // postes y cables
  x.strokeStyle = night ? '#0a0e16' : '#24181c'; x.lineWidth = 0.35 * u; let px0 = null;
  for (let X = W * 0.05; X < W; X += 22 * u) { const top = hz + 1 * u; x.beginPath(); x.moveTo(X, H); x.lineTo(X, top); x.stroke(); x.beginPath(); x.moveTo(X - 2 * u, top + 1 * u); x.lineTo(X + 2 * u, top + 1 * u); x.stroke();
    if (px0 !== null) for (const o of [-1.6, 1.6]) { x.beginPath(); x.moveTo(px0 + o * u, top + 1 * u); x.quadraticCurveTo((px0 + X) / 2, top + 5 * u, X + o * u, top + 1 * u); x.stroke(); } px0 = X; }
  // palmeras
  const palm = (px, base, h, s) => { x.strokeStyle = x.fillStyle = night ? '#070a10' : '#1a1014'; x.lineWidth = 0.9 * s * u; x.beginPath(); x.moveTo(px, base); x.quadraticCurveTo(px + 2 * s * u, base - h * 0.5, px + 1 * s * u, base - h); x.stroke(); const tx = px + 1 * s * u, ty = base - h;
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k / 8 - 0.5) * 3.3, L = r.range(7, 10) * s * u; x.lineWidth = 0.5 * s * u; x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.6 - 2 * s * u, tx + Math.cos(a) * L, ty + Math.sin(a) * L + 3 * s * u); x.stroke(); } };
  palm(W * 0.12, hz + 12 * u, 24 * u, 1.2); palm(W * 0.9, hz + 13 * u, 28 * u, 1.3); palm(W * 0.58, hz + 10 * u, 18 * u, 0.9);
  // calle y escombros
  const gr = x.createLinearGradient(0, hz + 8 * u, 0, H); gr.addColorStop(0, night ? '#0d121b' : '#2b1e1e'); gr.addColorStop(1, night ? '#05070b' : '#0d0a0a'); x.fillStyle = gr; x.fillRect(0, hz + 8 * u, W, H);
  x.fillStyle = night ? 'rgba(120,140,170,0.05)' : 'rgba(230,150,90,0.07)'; x.beginPath(); x.moveTo(W * 0.35, hz + 8 * u); x.lineTo(W * 0.65, hz + 8 * u); x.lineTo(W * 1.1, H); x.lineTo(-W * 0.1, H); x.fill();
  for (let i = 0; i < 70; i++) { const by = hz + r.range(10, 36) * u, k = (by - hz) / (36 * u), bs = r.range(0.15, 0.7) * u * (0.4 + k); x.fillStyle = night ? `rgba(4,6,10,${0.5 + k * 0.4})` : `rgba(18,12,12,${0.45 + k * 0.45})`; x.beginPath(); x.ellipse(r.next() * W, by, bs * 2.2, bs, 0, 0, 7); x.fill(); }
  // coche quemado y barrera de hormigón
  { const cx = W * 0.82, cy = hz + 16 * u, s = 1.4 * u; x.fillStyle = night ? '#05070b' : '#0e0909'; x.beginPath(); x.moveTo(cx - 9 * s, cy); x.lineTo(cx - 8 * s, cy - 3 * s); x.lineTo(cx - 4 * s, cy - 3.4 * s); x.lineTo(cx - 2 * s, cy - 6 * s); x.lineTo(cx + 4 * s, cy - 6 * s); x.lineTo(cx + 6.5 * s, cy - 3.2 * s); x.lineTo(cx + 9 * s, cy - 2.6 * s); x.lineTo(cx + 9 * s, cy); x.fill(); x.fillRect(W * 0.66, hz + 17 * u, 7 * u, 2.6 * u); x.fillRect(W * 0.735, hz + 17.4 * u, 6 * u, 2.4 * u); }
  // equipo: cuatro siluetas avanzando en columna
  const op = (ox, oy, s, ang) => { x.save(); x.translate(ox, oy); x.scale(s * u, s * u); x.fillStyle = x.strokeStyle = night ? '#020305' : '#080505'; x.lineCap = 'round'; x.lineJoin = 'round';
    // piernas (zancada), botas
    x.lineWidth = 1.25; x.beginPath(); x.moveTo(-0.3, -8.6); x.lineTo(-1.2 - ang * 0.6, -4.4); x.lineTo(-1.6 - ang, -0.4); x.moveTo(0.5, -8.6); x.lineTo(1.3 + ang * 0.5, -4.6); x.lineTo(1.9 + ang, -0.4); x.stroke();
    x.lineWidth = 0.9; x.beginPath(); x.moveTo(-2.2 - ang, -0.3); x.lineTo(-0.9 - ang, -0.3); x.moveTo(1.4 + ang, -0.3); x.lineTo(2.7 + ang, -0.3); x.stroke();
    // torso con chaleco, mochila
    x.beginPath(); x.moveTo(-1.5, -15.2); x.lineTo(1.6, -15.2); x.lineTo(1.9, -11.5); x.lineTo(1.5, -8.4); x.lineTo(-1.3, -8.4); x.lineTo(-1.7, -11.5); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(-1.6, -14.8); x.lineTo(-3, -14.4); x.lineTo(-3.1, -10.4); x.lineTo(-1.7, -10.2); x.fill();
    // cabeza y casco
    x.beginPath(); x.arc(0.3, -16.4, 1.05, 0, 7); x.fill(); x.beginPath(); x.ellipse(0.2, -16.9, 1.35, 0.95, 0, Math.PI, 0); x.fill(); x.fillRect(-1.1, -17, 2.7, 0.35);
    // brazos sujetando el fusil apuntado hacia delante y abajo
    x.lineWidth = 0.75; x.beginPath(); x.moveTo(0.9, -14.6); x.lineTo(2.4, -12.6); x.lineTo(3.8, -12.9); x.moveTo(0.2, -14.4); x.lineTo(1.2, -12.2); x.lineTo(2.4, -12.4); x.stroke();
    x.lineWidth = 0.55; x.beginPath(); x.moveTo(1.2, -13.1); x.lineTo(6.8, -12.3); x.stroke(); x.fillRect(1.8, -13, 1.1, 1.4);
    x.restore(); };
  const base = hz + 31 * u; op(W * 0.6, base, 1.0, 0.8); op(W * 0.567, base - 1.6 * u, 0.93, -0.5); op(W * 0.537, base - 2.9 * u, 0.87, 0.6); op(W * 0.51, base - 4 * u, 0.82, -0.7);
  // polvo, grano y viñeta
  const dust = x.createLinearGradient(0, hz - 6 * u, 0, hz + 26 * u); dust.addColorStop(0, 'rgba(0,0,0,0)'); dust.addColorStop(0.5, night ? 'rgba(60,80,110,0.12)' : 'rgba(210,140,90,0.16)'); dust.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = dust; x.fillRect(0, 0, W, H);
  const img = x.getImageData(0, 0, W, H), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (r.next() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; } x.putImageData(img, 0, 0);
  const vg = x.createRadialGradient(W * 0.5, H * 0.55, H * 0.3, W * 0.5, H * 0.55, H * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.65)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- vistas del menú
// portada (título y cuatro opciones) y hojas laterales: preparar la operación (solo o cooperativo), ajustes y controles
const ROLE_GUN = { rifle: 'm4', mg: 'm249', gren: 'm4gl', medic: 'm4', dmr: 'mk14', assault: 'm1014' };
const STAT_NAME = (n) => n.charAt(0).toUpperCase() + n.slice(1);
export class Menu {
  constructor(opts) {
    this.o = opts; this.o.role = this.o.role || 'rifle'; this.o.squad = this.o.squad || squadRoles(this.o.role); this.mode = 'solo'; this.cur = 'home';
    document.querySelectorAll('#mNav button').forEach((b) => (b.onclick = () => { if (b.dataset.go === 'play') this.setCamp(!!b.dataset.camp); this.view(b.dataset.go, b.dataset.mode); }));
    document.querySelectorAll('.mSheet [data-back]').forEach((b) => (b.onclick = () => this.view('home')));
    document.querySelectorAll('#mMode button').forEach((b) => (b.onclick = () => this.setMode(b.dataset.m)));
    // teclado: flechas por la portada, Esc para volver
    addEventListener('keydown', (e) => {
      if ($('scrStart').hidden || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.key === 'Escape' && this.cur !== 'home') { e.preventDefault(); this.view('home'); return; }
      if (this.cur === 'home' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); const L = [...document.querySelectorAll('#mNav button')], k = L.indexOf(document.activeElement), n = k < 0 ? 0 : (k + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length; L[n].focus(); }
    });
    this.camp = false; this.roles(); this.team(); this.paint(); this.paintTimes(); this.view('home');
    // muestra de voces: una frase al azar de una situación al azar, con un hablante distinto cada vez
    const NM = { spot: 've al enemigo', underfire: 'bajo fuego', attack: 'ataque', reload: 'recarga', grenade_in: 'granada', downed: 'herido', man_down: 'compañero caído', retreat: 'retirada', chat: 'charla', radio: 'radio', ambush_wait: 'emboscada, en susurros', taunt: 'burla', contact: 'contacto', ack_move: 'acuse de orden', hit: 'herido', target_down: 'baja confirmada', medic_go: 'médico en camino', grenade_out: 'granada fuera' };
    document.querySelectorAll('#vTest button').forEach((b) => (b.onclick = () => {
      const lang = b.dataset.l, sits = Object.keys(LINES[lang]).filter((k) => NM[k]), sit = sits[(Math.random() * sits.length) | 0], L = LINES[lang][sit], v = (Math.random() * (L.length - 1)) | 0, spk = (Math.random() * 8) | 0;
      let a = synth(lang, L[v + 1], L[0] === 'r' ? 'n' : L[0], speaker(lang, spk), v + 1 + spk * 31); if (lang === 'varan' || L[0] === 'r') a = radioize(a, v + spk);
      const C = this.ac || (this.ac = new (window.AudioContext || window.webkitAudioContext)()); C.resume?.(); const buf = C.createBuffer(1, a.length, VSR); buf.copyToChannel(a, 0); const s = C.createBufferSource(); s.buffer = buf; const g = C.createGain(); g.gain.value = 0.8; s.connect(g); g.connect(C.destination); s.start();
      document.getElementById('vTestTxt').textContent = `${lang === 'qaliri' ? 'Milicia' : 'Equipo Halcón'}: ${NM[sit]}.`; }));
    addEventListener('resize', () => { clearTimeout(this._rz); this._rz = setTimeout(() => this.paint(), 150); });
    window.__menuGo = (v, m) => this.view(v, m);
  }
  // cambia de vista; en la portada no hay hoja abierta
  view(v, mode) {
    if (this.locked && v !== 'play') return; // desplegando: la hoja de preparación se queda
    this.cur = v; $('mHome').hidden = false;
    for (const [id, k] of [['vPlay', 'play'], ['vSet', 'set'], ['vKeys', 'keys']]) $(id).hidden = k !== v;
    $('mHome').style.visibility = v === 'home' ? 'visible' : 'hidden';
    if (v === 'play' && mode) this.setMode(mode);
    if (v === 'home') setTimeout(() => document.querySelector('#mNav button')?.focus({ preventScroll: true }), 0);
    else setTimeout(() => document.querySelector(`#${v === 'play' ? 'vPlay' : v === 'set' ? 'vSet' : 'vKeys'} .mBack`)?.focus({ preventScroll: true }), 0);
  }
  // campaña: la misma hoja, con sus propias secciones
  setCamp(v) { if (this.roomOpen && v !== this.camp) return; this.camp = v; document.body.classList.toggle('camp', v); document.querySelector('#vPlay h2').textContent = v ? 'Campaña' : 'Preparar la operación'; this.onCamp && this.onCamp(v); }
  // solo / cooperativo: en una sala abierta no se puede volver a solo sin salir de ella
  setMode(m) {
    if (this.roomOpen && m === 'solo') return;
    this.mode = m; document.querySelectorAll('#mMode button').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
    $('mpBlock').hidden = m !== 'coop'; this.summary(); this.onMode && this.onMode(m);
  }
  setRoomOpen(open) { this.roomOpen = open; const sb = document.querySelector('#mMode button[data-m=solo]'); if (sb) sb.disabled = open; }
  paint() { paintHero($('hero'), this.o.time === 'night'); this.summary(); }
  paintTimes() { document.querySelectorAll('#optTime canvas').forEach((c) => { c.style.width = '100%'; paintHero(c, c.dataset.night === '1'); }); }
  summary() {
    if (this.camp && this.campText && this.lobbyState !== 'client') { $('mSum').textContent = this.campText(); return; }
    const R = ROLES[this.o.role], t = this.o.time === 'night' ? 'de noche' : 'al atardecer';
    const ls = this.lobbyState; $('mSum').textContent = this.mode === 'coop' ? `Vas de ${R.name.toLowerCase()}.` + (ls === 'host' ? ' Como anfitrión, eliges el mapa, la hora y el equipo IA.' : ls === 'client' ? ' El mapa, la hora y el equipo IA los elige el anfitrión.' : '') : `Vas de ${R.name.toLowerCase()} con ${this.o.squad.map((k, i) => NAMES[i]).join(', ').replace(/, ([^,]*)$/, ' y $1')}, ${t}, en el ${this.o.map === 'bravo' ? 'sector Bravo' : sectorName(this.o.seed).toLowerCase()}.`;
  }
  roles() {
    const host = $('mRoles'); host.innerHTML = '';
    for (const k of ROLE_ORDER) {
      const R = ROLES[k], b = document.createElement('button'); b.className = 'rr' + (k === this.o.role ? ' on' : ''); b.dataset.r = k; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', k === this.o.role);
      const c = document.createElement('canvas'); c.width = 172; c.height = 58; c.getContext('2d').scale(2, 2); drawGunIcon(c.getContext('2d'), ROLE_GUN[k], 86, 29);
      b.appendChild(c); const t = document.createElement('div'); t.innerHTML = `<b>${R.name}</b><small>${this.gunName(k)}</small>`; b.appendChild(t);
      b.onclick = () => { if (this.o.role === k) return; this.o.role = k; store.set('role', k); this.o.squad = squadRoles(k); store.set('squad', this.o.squad); this.roles(); this.team(); this.summary(); this.onRole && this.onRole(k); };
      host.appendChild(b);
    }
    const R = ROLES[this.o.role];
    $('mRoleInfo').innerHTML = `<h4>${R.name}</h4><p>${R.desc}</p>` + Object.entries(R.stats).map(([n, v]) => `<div class="st"><span>${STAT_NAME(n)}</span><i>${'<u></u>'.repeat(v)}${'<s></s>'.repeat(5 - v)}</i></div>`).join('');
    // munición del arma principal: la mezcla del rol o un único tipo para todo
    const ch = ammoChoices(this.o.role); this.o.ammo = this.o.ammo || {}; const cur = this.o.ammo[this.o.role] || 'mix';
    if (ch.length > 1) { const box = document.createElement('div'); box.className = 'mAmmo'; box.innerHTML = '<span>Munición principal</span>' + ['mix', ...ch].map((k) => `<button type="button" data-a="${k}" class="${k === cur ? 'on' : ''}" title="${k === 'mix' ? 'La que lleva el rol: sobre todo estándar, con algo de perforante o posta y bala' : AMMO[k].d}">${k === 'mix' ? 'Mezcla del rol' : AMMO[k].name}</button>`).join('') + `<p>${cur === 'mix' ? 'Llevas la mezcla habitual del rol. En partida, J cambia el tipo que entra en la próxima recarga.' : AMMO[cur].d}</p>`;
      box.onclick = (e) => { const k = e.target.dataset?.a; if (!k) return; this.o.ammo[this.o.role] = k; store.set('ammo', this.o.ammo); this.roles(); this.summary(); this.onRole && this.onRole(this.o.role); }; $('mRoleInfo').appendChild(box); }
    this.loadout();
  }
  gunName(k) { try { return buildLoadout(k).slots.primary.def.name; } catch (e) { return ''; } }
  // vista previa del equipo del rol elegido, en sus rejillas reales
  loadout() {
    const inv = buildLoadout(this.o.role, (this.o.ammo || {})[this.o.role]), C = 26, host = $('mLoad'); host.innerHTML = '';
    const grid = (title, g) => { const w = document.createElement('div'); w.className = 'lg'; w.innerHTML = `<h6>${title}</h6>`; const el = document.createElement('div'); el.className = 'grid mini'; el.style.width = g.w * C + 'px'; el.style.height = g.h * C + 'px'; el.style.backgroundSize = `${C}px ${C}px`;
      for (const it of g.items) { const W = iw(it) * C, H = ih(it) * C, c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; c.style.cssText = `position:absolute;left:${it.x * C}px;top:${it.y * C}px;width:${W}px;height:${H}px`; const x = c.getContext('2d'); x.scale(2, 2); drawIcon(x, it, W, H); el.appendChild(c); }
      w.appendChild(el); host.appendChild(w); };
    const slots = document.createElement('div'); slots.className = 'lg'; slots.innerHTML = '<h6>Armas</h6>';
    for (const k of ['primary', 'sidearm']) { const it = inv.slots[k], W = k === 'primary' ? 5 * C : 3 * C, H = k === 'primary' ? 2 * C : C, c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; c.style.cssText = `width:${W}px;height:${H}px;display:block;margin-bottom:4px`; const x = c.getContext('2d'); x.scale(2, 2); drawIcon(x, it, W, H); slots.appendChild(c); slots.insertAdjacentHTML('beforeend', `<small>${it.def.name}</small>`); }
    host.appendChild(slots); grid('Portaplacas', inv.rig); grid('Bolsillos', inv.pockets); grid(inv.slots.pack.def.name, inv.pack);
    const kg = inv.weight(); host.insertAdjacentHTML('beforeend', `<div class="lg kg"><h6>Peso total</h6><b>${kg.toFixed(1)} kg</b><small>Con casco y placas de nivel IV</small></div>`);
  }
  team() {
    const host = $('mTeam'); host.innerHTML = '';
    this.o.squad.forEach((rk, i) => {
      const card = document.createElement('div'); card.className = 'tm';
      card.innerHTML = `<b>${NAMES[i]}</b><select aria-label="Rol de ${NAMES[i]}">${ROLE_ORDER.map((k) => `<option value="${k}"${k === rk ? ' selected' : ''}>${ROLES[k].name}</option>`).join('')}</select><p>${ROLES[rk].desc}</p>`;
      card.querySelector('select').onchange = (e) => { this.o.squad[i] = e.target.value; store.set('squad', this.o.squad); this.team(); this.summary(); };
      host.appendChild(card);
    });
  }
}
