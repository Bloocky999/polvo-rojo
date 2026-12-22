// Armazón del menú: barra de secciones, pantallas, barra de despliegue y portada. Cada pantalla tiene su módulo (planner, equip,
// campaign, record, settings); aquí se decide cuál se ve y con qué contexto: partida suelta o campaña, solo o en red.
import { TEAM } from '../sim/names.js';
import { sectorName } from '../world/procgen.js';
import { ROLES, squadRoles, ROLE_ORDER } from '../sim/items.js';
import { RNG, store } from '../core/util.js';
import { $, h, add, icon, esc, seg, kv, pill, bar } from './kit.js';
import { gunCv } from './equip.js';
import { last, RES, paintRecord } from './record.js';
import { synth, radioize, speaker, LINES, VSR } from '../audio/speech.js';
export { TEAM as NAMES };

// ---------------------------------------------------------------- ilustración de la hora del día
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


// muestra de voces: una frase al azar de una situación al azar, con un hablante distinto cada vez
const NM = { spot: 've al enemigo', underfire: 'bajo fuego', attack: 'ataque', reload: 'recarga', grenade_in: 'granada', downed: 'herido', man_down: 'compañero caído', retreat: 'retirada', chat: 'charla', radio: 'radio', ambush_wait: 'emboscada, en susurros', taunt: 'burla', contact: 'contacto', ack_move: 'acuse de orden', hit: 'herido', target_down: 'baja confirmada', medic_go: 'médico en camino', grenade_out: 'granada fuera' }; let AC = null;
export function sayVoice(lang, out) {
  const sits = Object.keys(LINES[lang]).filter((k) => NM[k]), sit = sits[(Math.random() * sits.length) | 0], L = LINES[lang][sit], v = (Math.random() * (L.length - 1)) | 0, spk = (Math.random() * 8) | 0; let a = synth(lang, L[v + 1], L[0] === 'r' ? 'n' : L[0], speaker(lang, spk), v + 1 + spk * 31); if (lang === 'varan' || L[0] === 'r') a = radioize(a, v + spk);
  const C = AC || (AC = new (window.AudioContext || window.webkitAudioContext)()); C.resume?.(); const buf = C.createBuffer(1, a.length, VSR); buf.copyToChannel(a, 0); const s = C.createBufferSource(); s.buffer = buf; const g = C.createGain(); g.gain.value = 0.8; s.connect(g); g.connect(C.destination); s.start(); if (out) out.textContent = `${lang === 'qaliri' ? 'Milicia' : 'Equipo Halcón'}: ${NM[sit]}.`;
}
// ---------------------------------------------------------------- navegación
const NAV = [['camp', 'Campaña', 'camp'], ['ops', 'Operaciones', 'ops'], ['dep', 'Despliegue', 'dep'], ['kit', 'Equipamiento', 'kit'], ['ars', 'Arsenal', 'ars'], ['mp', 'Multijugador', 'mp'], ['log', 'Historial', 'log'], ['set', 'Configuración', 'set']];
export class Menu {
  // equip y map (mapa táctico compartido) los pone main.js antes de empezar
  constructor(opts) {
    this.o = opts; this.o.role = this.o.role || 'rifle'; this.o.squad = this.o.squad || squadRoles(this.o.role); this.mode = 'solo'; this.cur = 'home'; this.camp = false;
    const N = $('mNav'); for (const [v, t, i] of NAV) { const b = h('button', { type: 'button', data: { go: v } }, icon(i), t); if (v === 'camp') b.dataset.camp = 1; add(N, b); }
    document.querySelectorAll('#scrStart [data-go]').forEach((b) => (b.onclick = () => this.go(b.dataset.go)));
    this.ctx = seg([['camp', 'Campaña'], ['solo', 'Partida suelta']], 'solo', (v) => { if (v === 'camp' && !this.hasCamp()) { this.ctx.set('solo'); this.go('camp'); return; } this.setCamp(v === 'camp'); this.view(this.cur); }); $('ctxSeg').replaceWith(this.ctx); this.ctx.style.borderWidth = '0 0 1px';
    addEventListener('keydown', (e) => { if ($('scrStart').hidden || this.locked || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Escape' && this.cur !== 'home') { e.preventDefault(); this.view('home'); return; } if (e.target.closest?.('#mNav') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const L = [...N.children].filter((b) => !b.disabled), k = L.indexOf(document.activeElement); L[(k + (e.key === 'ArrowRight' ? 1 : L.length - 1)) % L.length].focus(); } });
    addEventListener('resize', () => { clearTimeout(this._rz); this._rz = setTimeout(() => { this.backdrop(); if (this.cur === 'kit') this.equip.render(); }, 150); }); window.__menuGo = (v, m) => this.view(v, m);
  }
  hasCamp() { return !!(this.campaign && this.campaign()); }
  start() { this.team(); this.view(this.cur); this.backdrop(); }
  // pulsar una sección: Campaña abre su contexto; el resto conserva el que haya
  go(v) { if (this.locked) return; if (v === 'camp') { if (this.roomOpen && !this.camp) return; this.setCamp(true); } else if (v === 'ops' && this.camp && !this.hasCamp()) this.setCamp(false); this.view(v); }
  view(v, mode) {
    if (v === 'play') v = mode === 'coop' ? 'mp' : this.cur !== 'home' && this.locked ? this.cur : 'ops'; if (this.locked && !['ops', 'dep', 'mp', 'camp', 'kit'].includes(v)) return; if (mode) this.setMode(mode); else if (v !== 'mp' && !this.roomOpen) this.setMode('solo'); else if (v === 'mp') this.setMode('coop'); this.cur = v; $('scrStart').dataset.v = v;
    document.querySelectorAll('#stageM>.view').forEach((e) => (e.hidden = e.dataset.v !== v)); document.querySelectorAll('#mNav button').forEach((b) => { b.classList.toggle('on', b.dataset.go === v); });
    const slot = document.querySelector(`#stageM [data-slot="${v}"]`); if (slot && this.map) { add(slot, this.map.el); this.onSlot && this.onSlot(v); this.map.paint(); }
    if (v === 'kit') this.equip.render(); if (v === 'ars') this.equip.paintArs(); if (v === 'log') paintRecord(); if (v === 'home') this.home(); if (v === 'mp') this.room(); if (v === 'dep') { if (!this.tp) { this.tp = 1; this.paintTimes(); } this.reqs(); } this.summary();
  }
  setCamp(v) { if (this.roomOpen && v !== this.camp) return; this.camp = v; document.body.classList.toggle('camp', v); this.ctx.set(v ? 'camp' : 'solo'); this.onCamp && this.onCamp(v); }
  setMode(m) { if (this.roomOpen && m === 'solo') return; if (this.mode === m) return; this.mode = m; this.summary(); this.onMode && this.onMode(m); }
  // con la sala abierta no se cambia de campaña a partida suelta: los demás ya están viendo ese mapa
  setRoomOpen(open) { this.roomOpen = open; for (const b of this.ctx.children) b.disabled = open; const c = document.querySelector('#mNav [data-camp]'); c.disabled = open && !this.camp; const m = document.querySelector('#mNav [data-go=mp]'); m.querySelector('i')?.remove(); if (open) add(m, h('i')); }
  paintTimes() { document.querySelectorAll('#optTime canvas').forEach((c) => { c.style.width = '100%'; paintHero(c, c.dataset.night === '1'); }); }
  paint() { this.summary(); }
  // fondo: el territorio de la próxima partida visto desde arriba, como en una mesa de mapas
  backdrop() { const c = $('hero'), B = this.base && this.base(); if (!B || !c.clientWidth) return; const d = Math.min(1.5, devicePixelRatio || 1), W = (c.width = Math.round(c.clientWidth * d)), H = (c.height = Math.round(c.clientHeight * d)), x = c.getContext('2d'), s = Math.max(W, H * 1.4) / B.w * 1.75; x.fillStyle = '#0a0b0b'; x.fillRect(0, 0, W, H); x.save(); x.translate(W * 0.56, H * 0.5); x.rotate(-0.19); x.scale(s, s); x.translate(-B.w * 0.52, -B.h * 0.5); x.imageSmoothingQuality = 'high'; x.drawImage(B.c, 0, 0, B.w, B.h); x.lineWidth = 1 / s; x.strokeStyle = 'rgba(233,231,221,.13)'; x.beginPath(); for (let v = -B.grid * 4; v <= B.w + B.grid * 4; v += B.grid) { x.moveTo(v, -B.h); x.lineTo(v, B.h * 2); x.moveTo(-B.w, v); x.lineTo(B.w * 2, v); } x.stroke(); x.restore(); const g = x.createLinearGradient(0, 0, W * 0.75, 0); g.addColorStop(0, 'rgba(10,11,11,.62)'); g.addColorStop(1, 'rgba(10,11,11,.05)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  // portada: seguir donde se dejó, y con qué
  async home() {
    const G = $('hmGo'), R = $('hmR'), k = this.o.role, L = last(); const saves = this.listCamps ? await this.listCamps() : [], c = saves.find((s) => s.ok); if (this.cur !== 'home') return; G.innerHTML = R.innerHTML = '';
    if (c) add(G, h('button.btn.pri', { type: 'button', onclick: () => this.openCamp(c.id) }, `Continuar ${c.meta.name}`), h('button.btn', { type: 'button', onclick: () => this.go('ops') }, 'Partida suelta')); else add(G, h('button.btn.pri', { type: 'button', onclick: () => this.go('camp') }, 'Empezar una campaña'), h('button.btn', { type: 'button', onclick: () => { this.setCamp(false); this.go('ops'); } }, 'Partida suelta'));
    if (c) add(R, h('section', h('div.sh', 'Campaña en curso', h('small', `Día ${c.meta.day}, ${c.meta.clock}`)), h('h3', c.meta.name), `<div style="margin:.7rem 0 .35rem">${`<i class="bar own"><u style="width:${c.meta.ctl}%"></u></i>`}</div>`, h('p.mu', `${c.meta.ctl} % del territorio bajo control propio. ${c.meta.n} ${c.meta.n === 1 ? 'operación' : 'operaciones'}.`)));
    const inv = this.equip.inv(); add(R, h('section', h('div.sh', 'Tu operador', h('small', `${inv.weight().toFixed(1).replace('.', ',')} kg`)), h('h3', ROLES[k].name), gunCv(inv.slots.primary.def.gun, 420, 130), kv([['Arma principal', inv.slots.primary.def.name], ['Cargadores', String(inv.all().filter((i) => i.def.magType === inv.slots.primary.gun.w.magType).length || '—')], ['Granadas', String(inv.count((i) => i.def.kind === 'grenade'))]]), h('button.btn.sm', { type: 'button', style: 'margin-top:var(--s3)', onclick: () => this.go('kit') }, 'Cambiar equipo')));
    const o = this.next && this.next(); if (o && !c) add(R, h('section', h('div.sh', 'Operación propuesta'), h('h3', o.name), h('p.mu', { style: 'margin:.3rem 0 var(--s3)' }, o.tn), h('button.btn.sm', { type: 'button', onclick: () => this.go('ops') }, 'Ver el informe')));
    if (L) { const [t, q] = RES[L.r] || RES.fin; add(R, h('section', h('div.sh', 'Última partida'), h('h3', L.n), `<div style="margin:.5rem 0">${pill(t, q)}</div>`, kv([['Bajas propias', String(L.k)], ['Precisión', L.sh ? Math.round(L.hi / L.sh * 100) + ' %' : '—'], ['Equipo en pie', esc(L.eq || '—')]]))); }
  }
  summary() {
    const R = ROLES[this.o.role], t = this.o.time === 'night' ? 'de noche' : 'al atardecer', net = this.roomOpen ? (this.lobbyState === 'client' ? 'invitado en red' : 'anfitrión en red') : '', cl = this.lobbyState === 'client', camp = this.camp && !cl; $('who').innerHTML = ''; add($('who'), h('span', `<b>${esc(this.name ? this.name() : 'Operador')}</b><small>${R.name}</small>`)); $('who').insertAdjacentHTML('beforeend', icon('user'));
    const o = this.plan && this.plan(); $('mCtx').textContent = (camp ? (this.campName && this.campName()) || 'Campaña' : o || (this.o.map === 'bravo' ? 'Sector Bravo' : sectorName(this.o.seed))) + (net ? `, ${net}` : ''); $('mSum').textContent = camp && this.campText ? this.campText() : cl ? `Vas de ${R.name.toLowerCase()}. El mapa, la hora y el equipo los elige el anfitrión.` : `Vas de ${R.name.toLowerCase()} con ${this.o.squad.map((k, i) => TEAM[i]).join(', ').replace(/, ([^,]*)$/, ' y $1')}, ${t}.`; if (this.cur === 'dep') this.reqs(); if (this.cur === 'mp') this.room();
  }
  // lo que se va a jugar, a la vista de toda la sala
  room() { const H = $('mpOp'), o = this.next && this.next(); H.innerHTML = ''; add(H, h('div.sh', 'Lo que se va a jugar'), h('h3.opT', $('mCtx').textContent.replace(/, (anfitrión|invitado) en red$/, '')), o ? h('p.mu', { style: 'margin:.3rem 0' }, `${o.tn}. ${o.ctx}`) : h('p.mu', { style: 'margin:.3rem 0' }, 'Limpieza de un barrio: se entra a pie por el extremo este y se termina al despejarlo.'), h('p.mu', this.lobbyState === 'client' ? 'El anfitrión elige el mapa, la operación, la hora y los compañeros de IA. Tú, tu rol y tu equipo.' : 'Se elige en Operaciones y Despliegue; los invitados ven cada cambio.')); }
  // comprobaciones antes de salir: cada una mira el estado real
  reqs() { const L = this.checks ? this.checks() : [], U = $('depReq'); U.innerHTML = ''; for (const [t, v, c] of L) add(U, h('li' + (c ? '.' + c : ''), t, h('span', v))); }
  setRole(k) { if (this.o.role === k) return; this.o.role = k; store.set('role', k); this.o.squad = squadRoles(k); store.set('squad', this.o.squad); this.team(); this.equip.render(); this.summary(); this.onRole && this.onRole(k); }
  team() { const H = $('mTeam'); H.innerHTML = ''; this.o.squad.forEach((rk, i) => { const s = h('select', { ariaLabel: 'Rol de ' + TEAM[i], onchange: (e) => { this.o.squad[i] = e.target.value; store.set('squad', this.o.squad); this.team(); this.summary(); } }, ROLE_ORDER.map((k) => `<option value="${k}"${k === rk ? ' selected' : ''}>${ROLES[k].name}</option>`).join('')); add(H, h('div.tm', h('b', TEAM[i]), s)); }); }
}
