// Sala de espera del multijugador (pestaña «Multijugador» del menú): crear partida con código,
// unirse con el código, lista de jugadores con su rol y latencia, y arranque coordinado.
import { Transport, PROTO, cleanCode, errText, probeNetwork, probeBrokers } from './transport.js';
import { ownServer } from './relay.js';
import { ROLES } from '../sim/items.js';
import { store } from '../core/util.js';
import { sendBig, joinPart } from './state.js';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX = 4;

export class Lobby {
  // onStart({ roster, me, time, squad }, transport) arranca la partida en esta máquina
  constructor(opts, onStart, onChange) {
    this.opts = opts; this.onStart = onStart; this.onChange = onChange || (() => {}); this.T = null; this.state = 'idle'; this.players = []; this.me = 0; this.time = opts.time;
    const nm = $('mpName'); nm.value = store.get('mpName', 'Operador'); nm.oninput = () => { store.set('mpName', this.name); };
    $('mpCode').oninput = (e) => { e.target.value = cleanCode(e.target.value); };
    $('mpCode').onkeydown = (e) => { if (e.key === 'Enter') this.join(); };
    $('mpHost').onclick = () => this.host(); $('mpJoin').onclick = () => this.join(); $('mpLeave').onclick = () => this.leave();
    $('mpProbe').onclick = () => this.probe();
    $('mpCopy').onclick = () => { try { navigator.clipboard.writeText(this.T.code); this.msg('Código copiado'); } catch (e) { this.msg('Cópialo a mano: ' + this.T.code); } };
    this.render();
  }
  // diagnóstico de la red de este jugador
  async probe() {
    const b = $('mpProbe'), out = $('mpProbeOut'); b.disabled = true; out.textContent = 'Probando la conexión (unos segundos)…';
    try {
      if (ownServer()) { out.textContent = 'Estás en un servidor propio de Polvo Rojo: la partida va por él, no hace falta nada más.'; b.disabled = false; return; }
      const [r, br] = await Promise.all([probeNetwork(), probeBrokers()]);
      const brTxt = 'Servidores de retransmisión web: ' + br.map((x) => x.name + (x.ok ? ' sí (' + x.ms + ' ms)' : ' no')).join(', ') + '.';
      if (!r.ok) out.textContent = 'WebRTC no disponible en este navegador. ' + brTxt;
      else out.textContent = [
        r.srflx ? 'Conexión directa por internet: posible (tu router deja ver tu dirección pública).' : 'Conexión directa por internet: no (tu red oculta tu dirección; pasa en datos móviles o routers con CGNAT).',
        r.relay ? 'Retransmisión WebRTC (TURN): alcanzada.' : 'Retransmisión WebRTC (TURN): no alcanzada.',
        brTxt, br.some((x) => x.ok) ? '' : 'Ningún servidor de retransmisión responde desde esta red: la única opción es un servidor propio con redirección de puertos (Polvo Rojo para PC).',
      ].filter(Boolean).join(' ');
    } catch (e) { out.textContent = 'No se pudo hacer la prueba: ' + (e.message || e); }
    b.disabled = false;
  }
  get name() { return ($('mpName').value || '').trim().slice(0, 14) || 'Operador'; }
  get active() { return this.state === 'host' || this.state === 'client'; }
  msg(t, bad) { const el = $('mpMsg'); el.textContent = t || ''; el.classList.toggle('bad', !!bad); }
  busy(b) { for (const id of ['mpHost', 'mpJoin']) $(id).disabled = b; }
  // ---------------------------------------------------------------- anfitrión
  async host() {
    if (this.active) return; this.busy(true); this.msg('Creando la sala…');
    try {
      const T = (this.T = new Transport()); await T.host(); this.state = 'host'; this.me = 0; this.players = [{ idx: 0, name: this.name, role: this.opts.role, ammo: this.myAmmo(), L: null }];
      T.on.msg = (L, m) => this.hostMsg(L, m); T.on.drop = (L) => { this.players = this.players.filter((p) => p.L !== L); this.sendLobby(); };
      this.msg('Comparte el código. Cuando estén todos, pulsa «Desplegar».'); this.sendLobby(); clearInterval(this.pingT); this.pingT = setInterval(() => this.state === 'host' ? this.render() : clearInterval(this.pingT), 2000);
    } catch (e) { console.warn(e); this.reset(); this.msg('No se pudo crear la partida: ' + errText(e), true); }
    this.busy(false);
  }
  hostMsg(L, m) {
    if (m.t === 'hello') {
      if (m.p !== PROTO) { L.send({ t: 'reject', why: 'Tenéis versiones distintas del juego.' }); return; }
      if (this.players.length >= MAX) { L.send({ t: 'reject', why: 'La partida está llena (4 jugadores).' }); return; }
      let idx = 1; while (this.players.some((p) => p.idx === idx)) idx++;
      L.idx = idx; this.players.push({ idx, name: String(m.name || 'Operador').slice(0, 14), role: ROLES[m.role] ? m.role : 'rifle', ammo: typeof m.ammo === 'string' ? m.ammo.slice(0, 8) : 'mix', L }); this.sendLobby(); return;
    }
    if (m.t === 'role') { const p = this.players.find((q) => q.L === L); if (p && ROLES[m.role]) { p.role = m.role; p.ammo = typeof m.ammo === 'string' ? m.ammo.slice(0, 8) : 'mix'; this.sendLobby(); } return; }
    if (m.t === 'name') { const p = this.players.find((q) => q.L === L); if (p) { p.name = String(m.name || 'Operador').slice(0, 14); this.sendLobby(); } }
  }
  sendLobby() {
    if (this.state !== 'host') return; this.players[0].name = this.name; this.players[0].role = this.opts.role; this.players[0].ammo = this.myAmmo();
    const list = this.players.map((p) => ({ idx: p.idx, name: p.name, role: p.role }));
    for (const p of this.players) if (p.L) p.L.send({ t: 'lobby', players: list, you: p.idx, time: this.opts.time, map: this.mapAt ? this.mapAt() : this.opts.map, seed: this.opts.seed, plan: this.plan ? this.plan() : null });
    this.render();
  }
  // ---------------------------------------------------------------- invitado
  async join() {
    if (this.active) return; const code = cleanCode($('mpCode').value); if (code.length !== 5) { this.msg('El código tiene 5 letras.', true); return; }
    this.busy(true); this.msg('Conectando con ' + code + '…');
    try {
      const T = (this.T = new Transport()); const L = await T.join(code, (s) => this.msg(s)); this.state = 'client';
      T.on.msg = (L2, m) => this.clientMsg(m); T.on.drop = () => { if (this.state === 'client') { this.reset(); this.msg('Se cerró la conexión con el anfitrión.', true); } };
      L.send({ t: 'hello', p: PROTO, name: this.name, role: this.opts.role, ammo: this.myAmmo() }); this.msg(ownServer() ? 'Conectado a tu servidor. Esperando al anfitrión…' : L.relay ? `Conectado por el servidor de retransmisión ${L.via} (algo más de retardo). Esperando al anfitrión…` : 'Conectado directamente. Esperando al anfitrión…');
    } catch (e) { console.warn(e); this.reset(); this.msg('No se pudo unir: ' + errText(e), true); }
    this.busy(false); this.render();
  }
  clientMsg(m) {
    if (m.t === 'lobby') { this.players = m.players; this.me = m.you; this.time = m.time; if (m.map) this.onHost?.(m); this.render(); return; }
    if (m.t === 'part') { const w = joinPart(this.parts || (this.parts = new Map()), m); if (w) this.clientMsg(w); return; }
    if (m.t === 'reject') { this.reset(); this.msg(m.why, true); return; }
    if (m.t === 'start') { if (this.state === 'started') return; this.state = 'started'; this.onStart({ roster: m.roster, me: m.you, time: m.time, squad: m.squad, diff: m.diff, map: m.map, seed: m.seed, start: m.start, camp: m.camp }, this.T); }
  }
  // cambios hechos en el menú mientras se está en la sala
  myAmmo() { return (this.opts.ammo || {})[this.opts.role] || 'mix'; }
  roleChanged() { if (this.state === 'client') this.T.list()[0]?.send({ t: 'role', role: this.opts.role, ammo: this.myAmmo() }); if (this.state === 'host') this.sendLobby(); this.render(); }
  nameChanged() { if (this.state === 'client') this.T.list()[0]?.send({ t: 'name', name: this.name }); if (this.state === 'host') this.sendLobby(); }
  // ---------------------------------------------------------------- arranque (anfitrión)
  // equip(roster): en campaña, las fichas de cada jugador y de los compañeros, que se guardan antes de salir
  async start() {
    if (this.state !== 'host' || this.going) return false; this.going = true; const ps = this.players.slice().sort((a, b) => a.idx - b.idx);
    ps.forEach((p, k) => { p.idx = k; if (p.L) p.L.idx = k; });
    let roster = ps.map((p) => ({ name: p.name, role: p.role, ammo: p.ammo || 'mix' })), camp = null, time = this.opts.time, map = this.opts.map, seed = this.opts.seed; const squad = this.opts.squad;
    if (this.equip) { try { const e = await this.equip(roster); if (e) { roster = e.roster; camp = e.camp; time = e.time; map = 'terr'; seed = e.seed; } } catch (e) { this.going = false; this.msg('No se puede salir: ' + (e.message || e), true); return false; } } this.going = false;
    this.state = 'started'; this.T.started = true; this.T.peer?.disconnect(); // la sala ya no admite a nadie más
    for (const p of ps) if (p.L) sendBig(p.L, { t: 'start', roster, you: p.idx, time, squad, diff: this.opts.diff, map, seed, start: this.startAt && this.startAt(), camp });
    this.onStart({ roster, me: 0, time, squad, diff: this.opts.diff, map, seed, camp }, this.T); return true;
  }
  leave() { this.T?.destroy(); this.reset(); this.msg(''); }
  reset() { this.T?.destroy(); this.T = null; this.state = 'idle'; this.players = []; this.render(); }
  render() {
    const on = this.active; if (ownServer()) { const n = document.getElementById('mpOwnNote'); if (n) n.hidden = false; } $('mpIdle').hidden = on; $('mpRoom').hidden = !on;
    if (on) {
      $('mpCodeShow').textContent = this.T?.code || ''; $('mpCopy').hidden = this.state !== 'host';
      const L = this.T ? this.T.list() : [];
      $('mpList').innerHTML = this.players.map((p) => { const lk = this.state === 'host' && p.L ? L.find((q) => q === p.L) : null, ping = lk && lk.rtt ? Math.round(lk.rtt) + ' ms' + (lk.relay ? ' · servidor' : ' · directo') : p.idx === 0 ? 'anfitrión' : '';
        return `<div class="mpRow${p.idx === this.me ? ' me' : ''}"><b>${esc(p.name)}</b><span>${esc(ROLES[p.role]?.name || p.role)}</span><small>${ping}</small></div>`; }).join('') + (this.players.length < MAX ? `<div class="mpRow empty"><span>${MAX - this.players.length} hueco${MAX - this.players.length > 1 ? 's' : ''} para la IA de Halcón</span></div>` : '');
    }
    this.onChange(this);
  }
}
