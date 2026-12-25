// Armazón del menú. Tres sitios: Jugar (el mapa con la operación y todo lo que se elige antes de salir, solo o en red), Campaña y
// Equipo; el historial y los ajustes van en la esquina. Cada pantalla tiene su módulo (planner, equip, campaign, record, settings).
import { POOL } from '../sim/names.js';
import { sectorName } from '../world/procgen.js';
import { ROLES, squadRoles, ROLE_ORDER, SQUAD_MAX } from '../sim/items.js';
import { store } from '../core/util.js';
import { rankOf } from '../sim/vet.js';
import { $, h, add, icon, seg } from './kit.js';
import { paintRecord } from './record.js';
import { Backdrop } from './backdrop.js';
import { blindTest } from './blind.js';
import { clip, radioize, LINES, loadVoices } from '../audio/speech.js';
export { POOL as NAMES };

// muestra de voces: una frase al azar de una situación al azar, con un hablante distinto cada vez
const NM = { spot: 've al enemigo', underfire: 'bajo fuego', attack: 'ataque', reload: 'recarga', grenade_in: 'granada', downed: 'herido', man_down: 'compañero caído', retreat: 'retirada', chat: 'charla', radio: 'radio', ambush_wait: 'emboscada, en susurros', taunt: 'burla', contact: 'contacto', ack_move: 'acuse de orden', hit: 'herido', target_down: 'baja confirmada', medic_go: 'médico en camino', grenade_out: 'granada fuera' }; let AC = null;
export async function sayVoice(lang, out) {
  await loadVoices();
  const sits = Object.keys(LINES[lang]).filter((k) => NM[k]), sit = sits[(Math.random() * sits.length) | 0], L = LINES[lang][sit], v = (Math.random() * (L.length - 1)) | 0, spk = (Math.random() * 8) | 0, c = clip(lang, sit, v, spk); if (!c) return;
  const C = AC || (AC = new (window.AudioContext || window.webkitAudioContext)()); C.resume?.(); C.decodeAudioData(c.d).then((b) => { if (lang === 'varan' || L[0] === 'r') { const a = radioize(b.getChannelData(0), v + spk, b.sampleRate), r = C.createBuffer(1, a.length, b.sampleRate); r.copyToChannel(a, 0); b = r; } const s = C.createBufferSource(), g = C.createGain(); s.buffer = b; s.playbackRate.value = c.rate; g.gain.value = 0.8; s.connect(g); g.connect(C.destination); s.start(); }); if (out) out.textContent = `${lang === 'qaliri' ? 'Milicia' : 'Equipo Halcón'}: ${NM[sit]}.`;
}
// ---------------------------------------------------------------- navegación
const NAV = [['ops', 'Jugar'], ['camp', 'Campaña'], ['kit', 'Equipo'], ['log', 'Historial', 1], ['set', 'Ajustes', 1]], DN = { recluta: 'recluta', veterano: 'veterano', elite: 'élite' };
const y = (L) => L.join(', ').replace(/, ([^,]*)$/, ' y $1');
export class Menu {
  // equip y map (mapa táctico compartido) los pone main.js antes de empezar
  constructor(opts) {
    this.o = opts; this.o.role = this.o.role || 'rifle'; this.o.squad = this.o.squad || squadRoles(this.o.role); this.mode = 'solo'; this.cur = 'home'; this.camp = false; this.sub = 'kit';
    const N = $('mNav'); for (const [v, t, ic] of NAV) { const b = ic ? h('button.ic', { type: 'button', data: { go: v, tip: t }, ariaLabel: t }, icon(v)) : h('button', { type: 'button', data: { go: v } }, t); if (v === 'camp') b.dataset.camp = 1; add(N, b); }
    document.querySelectorAll('#scrStart [data-go]').forEach((b) => (b.onclick = () => this.go(b.dataset.go)));
    this.ctx = seg([['solo', 'Suelta'], ['camp', 'Campaña']], 'solo', (v) => { if (v === 'camp') this.go('camp'); else this.loose(); }); $('ctxSeg').replaceWith(this.ctx);
    add($('netBtn'), icon('mp'), 'En red'); $('netBtn').onclick = () => { if (!this.roomOpen) this.setNet(this.mode !== 'coop'); };
    this.kitSeg = seg([['kit', 'Mi equipo'], ['ars', 'Arsenal']], 'kit', (v) => { this.sub = v; this.view('kit'); }); add($('kitTop'), (this.back = h('button.btn.sm', { type: 'button', hidden: true, onclick: () => this.view(this.from) })), this.kitSeg);
    addEventListener('keydown', (e) => { if ($('scrStart').hidden || this.locked || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Escape' && this.cur !== 'home') { e.preventDefault(); this.view('home'); return; } if (e.target.closest?.('#mNav') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const L = [...N.children].filter((b) => !b.disabled), k = L.indexOf(document.activeElement); L[(k + (e.key === 'ArrowRight' ? 1 : L.length - 1)) % L.length].focus(); } });
    addEventListener('resize', () => { clearTimeout(this._rz); this._rz = setTimeout(() => { if (this.cur === 'home') this.backdrop(); if (this.cur === 'kit') this.equip.render(); }, 150); }); window.__menuGo = (v, m) => (v === 'old' ? this.old() : this.view(v, m));
  }
  hasCamp() { return !!(this.campaign && this.campaign()); }
  start() { this.team(); this.view(this.cur); this.backdrop(); }
  // pulsar una sección: Campaña abre su contexto; el resto conserva el que haya
  // la campaña es Karzhán. Las guerras que se guardaron antes con la campaña vieja se abren desde su enlace y siguen como estaban
  go(v) { if (this.locked) return; if (v === 'camp') { if (this.camp && this.hasCamp()) { this.view('camp'); return; } if (this.roomOpen && this.o.map !== 'karz') return; this.karz(); return; } if (v === 'ops' && this.camp && !this.hasCamp()) this.setCamp(false); if (v === 'ops' && !this.camp && this.o.map === 'karz' && !this.roomOpen) { this.loose(); return; } this.view(v); }
  loose() { this.setCamp(false); this.toLoose && this.toLoose(); this.view('ops'); }
  old() { this.setCamp(true); this.view('camp'); }
  get big() { return this.camp || this.o.map === 'karz'; }
  // «dep» y «mp» son la misma pantalla que «ops»; «ars», la otra mitad de «kit»
  view(v, mode) {
    if (v === 'play') v = this.cur !== 'home' && this.locked ? this.cur : 'ops'; if (v === 'mp') { v = 'ops'; mode = 'coop'; } if (v === 'dep') v = 'ops'; if (v === 'ars') { v = 'kit'; this.sub = 'ars'; }
    if (this.locked && !['ops', 'camp', 'kit'].includes(v)) return; if (mode) this.setNet(mode === 'coop'); if (v === 'kit' && this.cur !== 'kit') { this.from = ['ops', 'camp'].includes(this.cur) ? this.cur : ''; this.back.hidden = !this.from; this.back.textContent = this.from === 'camp' ? 'Volver a la campaña' : 'Volver a la operación'; if (this.from) this.sub = 'kit'; } this.cur = v; $('scrStart').dataset.v = v;
    document.querySelectorAll('#stageM>.view').forEach((e) => (e.hidden = e.dataset.v !== v)); this.lit();
    const slot = document.querySelector(`#stageM [data-slot="${v}"]`); if (slot && this.map) { add(slot, this.map.el); this.map.pad = () => this.pads(v); this.onSlot && this.onSlot(v); this.map.paint(); }
    if (v === 'kit') { const a = this.sub === 'ars'; this.kitSeg.set(this.sub); $('kitM').hidden = a; $('kitA').hidden = !a; if (a) this.equip.paintArs(); else this.equip.render(); } if (v === 'log') paintRecord(); if (v === 'home') { this.home(); this.bd && this.bd.wake(); } this.summary();
  }
  lit() { const v = this.cur === 'ops' && this.big ? 'camp' : this.cur; document.querySelectorAll('#mNav button').forEach((b) => b.classList.toggle('on', b.dataset.go === v)); this.ctx.set(this.big ? 'camp' : 'solo'); document.body.classList.toggle('karz', !this.camp && this.o.map === 'karz'); }
  // lo que tapan los paneles que flotan sobre el mapa: el territorio se centra en lo que queda libre
  pads(v) { const V = document.querySelector(`#stageM>.view[data-v="${v}"]`), w = (k) => { const e = V && V.querySelector(`[data-pad=${k}]`); return e && !e.hidden && innerWidth > 860 ? e.offsetWidth + 14 : 0; }; return [w('l'), 10, w('r'), 54]; }
  setCamp(v) { if (this.roomOpen && v !== this.camp) return; this.camp = v; document.body.classList.toggle('camp', v); this.lit(); this.onCamp && this.onCamp(v); }
  setNet(v) { if (this.roomOpen) v = true; $('netBox').hidden = !v; $('netBtn').classList.toggle('on', v); this.setMode(v ? 'coop' : 'solo'); }
  setMode(m) { if (this.roomOpen && m === 'solo') return; if (this.mode === m) return; this.mode = m; this.summary(); this.onMode && this.onMode(m); }
  // con la sala abierta no se cambia de campaña a partida suelta: los demás ya están viendo ese mapa
  setRoomOpen(open) { this.roomOpen = open; for (const b of this.ctx.children) b.disabled = open; document.querySelector('#mNav [data-camp]').disabled = open && !this.camp; $('netBtn').classList.toggle('live', open); if (open) this.setNet(true); }
  // portada: el territorio de la próxima partida desde el aire, en movimiento (backdrop.js). Sin WebGL 2, la misma vista, quieta
  backdrop() { const c = $('hero'), B = this.base && this.base(); if (!B || !c.clientWidth) return; if (!this.bd) this.bd = window.__bd = new Backdrop(c, () => this.cur === 'home' && !$('scrStart').hidden, () => (this.land ? this.land() : null)); if (!this.bd.dead) { this.bd.set(B); return; } const d = Math.min(1.5, devicePixelRatio || 1), W = (c.width = Math.round(c.clientWidth * d)), H = (c.height = Math.round(c.clientHeight * d)), x = c.getContext('2d'), s = Math.max(W, H * 1.4) / B.w * 1.75; x.fillStyle = '#0a0b0b'; x.fillRect(0, 0, W, H); x.save(); x.translate(W * 0.56, H * 0.5); x.rotate(-0.19); x.scale(s, s); x.translate(-B.w * 0.52, -B.h * 0.5); x.imageSmoothingQuality = 'high'; x.drawImage(B.c, 0, 0, B.w, B.h); x.lineWidth = 1 / s; x.strokeStyle = 'rgba(233,231,221,.13)'; x.beginPath(); for (let v = -B.grid * 4; v <= B.w + B.grid * 4; v += B.grid) { x.moveTo(v, -B.h); x.lineTo(v, B.h * 2); x.moveTo(-B.w, v); x.lineTo(B.w * 2, v); } x.stroke(); x.restore(); const g = x.createLinearGradient(0, 0, W * 0.75, 0); g.addColorStop(0, 'rgba(10,11,11,.62)'); g.addColorStop(1, 'rgba(10,11,11,.05)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  async home() {
    const saves = this.listCamps ? await this.listCamps() : [], c = saves.find((s) => s.ok && !s.kz), k = saves.find((s) => s.ok && s.kz); if (this.cur !== 'home') return; const G = $('hmGo'), B = (t, d, f, p) => h('button.hmB' + (p ? '.pri' : ''), { type: 'button', onclick: f }, h('b', t), h('span', d)); G.innerHTML = '';
    add(G, B(k ? 'Continuar' : 'Campaña', k ? `Karzhán${k.meta.txt ? ', ' + k.meta.txt : ''}` : 'Karzhán: una región entera por recuperar', () => this.karz(), true), B('Partida suelta', 'Un barrio o un territorio, de una sentada', () => this.loose()), B('En red', 'De 2 a 4 jugadores', () => { this.karz(); this.setNet(true); }), c ? h('button.lnk', { type: 'button', onclick: () => this.openCamp(c.id) }, `Guerra anterior: ${c.meta.name}, día ${c.meta.day}`) : null, this.sndLink());
  }
  // primera visita: enlace a la prueba a ciegas de los sonidos; después queda en Ajustes, Audio
  sndLink() { if (store.get('uiBlind', 0)) return null; const b = h('button.lnk', { type: 'button', onclick: () => { store.set('uiBlind', 1); b.remove(); blindTest(); } }, 'Elige a ciegas cómo suenan los menús'); return b; }
  summary() {
    const R = ROLES[this.o.role], cl = this.lobbyState === 'client', camp = this.camp && !cl, o = this.plan && this.plan(), O = this.o; $('mCtx').textContent = (camp ? (this.campName && this.campName()) || 'Campaña' : o || (O.map === 'bravo' ? 'Sector Bravo' : sectorName(O.seed)));
    $('mSum').textContent = camp && this.campText ? this.campText() : cl ? 'El anfitrión elige el plan.' : `${R.name}, con ${y((this.crew && this.crew() ? this.crew().filter((m) => m.t).map((m) => m.n) : O.squad.map((k, i) => POOL[i])))}`.replace(/, con $/, '');
    $('rWorld').querySelector('summary span').textContent = O.map === 'karz' ? 'Dificultad' : 'Mapa'; $('vWorld').textContent = O.map === 'karz' ? DN[O.diff].replace(/^./, (c) => c.toUpperCase()) : O.map === 'bravo' ? `Bravo, ${DN[O.diff]}` : `${O.map === 'terr' ? 'Territorio' : 'Barrio'} ${O.seed}, ${DN[O.diff]}`; if (!(this.crew && this.crew())) $('vTeam').textContent = y(O.squad.map((k) => ROLES[k].name.toLowerCase())).replace(/^./, (c) => c.toUpperCase()); $('vRole').textContent = this.myRole ? this.myRole() : R.name; if (this.cur === 'ops') { this.reqs(); this.equip && this.equip.brief($('vGun'), $('vKit')); }
  }
  // solo se avisa de lo que falta o conviene mirar; si todo está bien, no se dice nada
  reqs() { const L = (this.checks ? this.checks() : []).filter((q) => q[2]), U = $('depReq'); U.innerHTML = ''; for (const [t, v, c] of L) add(U, h('li.' + c, `${t}: ${v[0].toLowerCase()}${v.slice(1)}`)); }
  setRole(k) { if (this.o.role === k) return; this.o.role = k; store.set('role', k); { const L = squadRoles(k), n = this.o.squad.length; for (const r of ['medic', 'rifle', 'mg', 'assault']) if (L.length < n) L.push(r); this.o.squad = L.slice(0, n); } store.set('squad', this.o.squad); this.team(); this.equip.render(); this.summary(); this.onRole && this.onRole(k); }
  team() { const H = $('mTeam'), Q = this.o.squad, K = this.crew && this.crew(); if (K) { H.innerHTML = ''; for (const m of K) add(H, h('div.tm.ro', h('b', m.n, h('small', rankOf(m.xp))), h('span' + (m.w > 0.3 ? '.bad' : ''), `${ROLES[m.r].name}${m.st === 'cama' ? ', en la enfermería' : m.w > 0.3 ? ', herido' : m.t ? '' : ', en la base'}`))); add(H, h('p.mu', 'Se cambian en la base, desde el mapa.')); $('vTeam').textContent = `${K.filter((m) => m.t).length} contigo, ${K.filter((m) => !m.t).length} en la base`; return; } const put = () => { store.set('squad', Q); this.team(); this.summary(); this.onRole && this.onRole(this.o.role); }; H.innerHTML = ''; Q.forEach((rk, i) => { const s = h('select', { ariaLabel: 'Rol de ' + POOL[i], onchange: (e) => { this.o.squad[i] = e.target.value; store.set('squad', this.o.squad); this.team(); this.summary(); } }, ROLE_ORDER.map((k) => `<option value="${k}"${k === rk ? ' selected' : ''}>${ROLES[k].name}</option>`).join('')); const xp = (this.vets ? this.vets() : {})[POOL[i]] || 0; add(H, h('div.tm', h('b', { data: { tip: 'Cada misión de la que vuelve con vida le da experiencia: apunta mejor y elige mejor el sitio' } }, POOL[i], h('small', rankOf(xp))), s, Q.length > 1 ? h('button.tmX', { type: 'button', ariaLabel: 'Quitar a ' + POOL[i], data: { tip: 'Quitar' }, onclick: () => { Q.splice(i, 1); put(); } }, icon('del')) : null)); }); if (Q.length < SQUAD_MAX - 1) add(H, h('button.btn.sm.tmAdd', { type: 'button', onclick: () => { Q.push(['medic', 'mg', 'gren', 'rifle', 'dmr', 'assault'].find((r) => !Q.includes(r) && r !== this.o.role) || 'rifle'); put(); } }, `Añadir compañero, hasta ${SQUAD_MAX - 1}`)); }
}
