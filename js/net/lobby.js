// Sala de espera del multijugador: crearla, unirse con el código (o con un enlace, ver js/ui/friends.js), lista de jugadores
// con su rol y latencia, y arranque coordinado.
import { dogLook } from '../sim/dog.js';
import { Transport, PROTO, cleanCode, errText, probeNetwork, probeBrokers } from './transport.js';
import { ownServer } from './relay.js';
import { ROLES } from '../sim/items.js';
import { store } from '../core/util.js';
import { sendBig, joinPart } from './state.js';
import { okId, lee } from './social.js';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX = 4;
// un inventario ajeno se acepta solo si tiene la forma esperada y un tamaño razonable
const okKit = (k) => { try { return !!k && !!k.s && !!k.s.primary && Array.isArray(k.r) && Array.isArray(k.p) && JSON.stringify(k).length < 24000; } catch (e) { return false; } };

export class Lobby {
  // onStart({ roster, me, time, squad }, transport) arranca la partida en esta máquina
  constructor(opts, onStart, onChange) {
    this.opts = opts; this.onStart = onStart; this.onChange = onChange || (() => {}); this.T = null; this.state = 'idle'; this.players = []; this.me = 0; this.time = opts.time;
    const nm = $('mpName'); nm.value = store.get('mpName', 'Operador'); nm.oninput = () => { store.set('mpName', this.name); };
    $('mpCode').onkeydown = (e) => { if (e.key === 'Enter') this.join(); };
    $('mpHost').onclick = () => this.host(); $('mpJoin').onclick = () => this.join(); $('mpLeave').onclick = () => this.leave();
    $('mpReady').onclick = () => this.ready(!this.rdy);
    $('mpProbe').onclick = () => this.probe();
    this.render();
  }
  // diagnóstico de la red de este jugador
  async probe() {
    const b = $('mpProbe'), out = $('mpProbeOut'); b.disabled = true; out.textContent = 'Probando la conexión (unos segundos)…';
    try {
      if (ownServer()) { out.textContent = 'Estás en un servidor propio de Avanzada: la partida va por él, no hace falta nada más.'; b.disabled = false; return; }
      const [r, br] = await Promise.all([probeNetwork(), probeBrokers()]);
      const brTxt = 'Servidores de retransmisión web: ' + br.map((x) => x.name + (x.ok ? ' sí (' + x.ms + ' ms)' : ' no')).join(', ') + '.';
      if (!r.ok) out.textContent = 'WebRTC no disponible en este navegador. ' + brTxt;
      else out.textContent = [
        r.srflx ? 'Conexión directa por internet: posible (tu router deja ver tu dirección pública).' : 'Conexión directa por internet: no (tu red oculta tu dirección; pasa en datos móviles o routers con CGNAT).',
        r.relay ? 'Retransmisión WebRTC (TURN): alcanzada.' : 'Retransmisión WebRTC (TURN): no alcanzada.',
        brTxt, br.some((x) => x.ok) ? '' : 'Ningún servidor de retransmisión responde desde esta red: la única opción es un servidor propio con redirección de puertos (Avanzada para PC).',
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
      const T = (this.T = new Transport()); await T.host(); this.state = 'host'; this.me = 0; this.players = [{ idx: 0, fid: this.fid, name: this.name, role: this.opts.role, ammo: this.myAmmo(), L: null, rdy: 1 }];
      this.bindHost(); this.msg(''); this.sendLobby();
    } catch (e) { console.warn(e); this.reset(); this.msg('No se pudo crear la partida: ' + errText(e), true); }
    this.busy(false);
  }
  bindHost() { const T = this.T; T.on.msg = (L, m) => this.hostMsg(L, m); T.on.drop = (L) => { this.players = this.players.filter((p) => p.L !== L); this.sendLobby(); }; clearInterval(this.pingT); this.pingT = setInterval(() => (this.state === 'host' ? this.render() : clearInterval(this.pingT)), 2000); }
  bindClient() { const T = this.T; T.on.msg = (L2, m) => this.clientMsg(m); T.on.drop = () => { if (this.state === 'client') { this.reset(); this.msg('Se cerró la conexión con el anfitrión.', true); } }; }
  // la partida ha acabado y la conexión sigue: todos vuelven a esta misma sala, sin código ni recargar. Devuelve si queda sala
  resume() {
    const T = this.T; if (!T || this.state !== 'started') return false; if (!T.isHost && !T.list().length) { this.reset(); return false; } T.reopen(); this.rdy = false; this.going = false; this.parts = null;
    if (T.isHost) { this.state = 'host'; this.me = 0; this.players = this.players.filter((p) => !p.L || (!p.L.closed && p.L.isOpen())); for (const p of this.players) p.rdy = p.L ? 0 : 1; this.bindHost(); this.sendLobby(); } else { this.state = 'client'; for (const p of this.players) p.rdy = 0; this.bindClient(); this.sendRole(); this.render(); } this.msg(''); return true;
  }
  hostMsg(L, m) {
    if (m.t === 'hello') {
      if (m.p !== PROTO) { L.send({ t: 'reject', why: 'Tenéis versiones distintas del juego.' }); return; }
      if (this.players.length >= MAX) { L.send({ t: 'reject', why: 'La partida está llena (4 jugadores).' }); return; }
      let idx = 1; while (this.players.some((p) => p.idx === idx)) idx++;
      L.idx = idx; this.players.push({ idx, fid: okId(m.fid) ? m.fid : undefined, name: String(m.name || 'Operador').slice(0, 14), role: ROLES[m.role] ? m.role : 'rifle', ammo: typeof m.ammo === 'string' ? m.ammo.slice(0, 8) : 'mix', L }); this.sendLobby(); return;
    }
    if (m.t === 'ready') { const p = this.players.find((q) => q.L === L); if (p) { p.rdy = m.v ? 1 : 0; this.sendLobby(); } return; }
    if (m.t === 'role') { const p = this.players.find((q) => q.L === L); if (p && ROLES[m.role]) { p.role = m.role; p.gun = String(m.gun || '').slice(0, 8); p.og = typeof m.og === 'string' ? m.og.slice(0, 12) : undefined; p.dog = m.dog ? dogLook(m.dog) : undefined; p.char = okKit(m.kit) ? { inv: m.kit, H: null } : undefined; p.ammo = typeof m.ammo === 'string' ? m.ammo.slice(0, 8) : 'mix'; this.sendLobby(); } return; }
    if (m.t === 'name') { const p = this.players.find((q) => q.L === L); if (p) { p.name = String(m.name || 'Operador').slice(0, 14); this.sendLobby(); } }
  }
  sendLobby() {
    if (this.state !== 'host') return; this.players[0].name = this.name; this.players[0].role = this.opts.role; this.players[0].ammo = this.myAmmo(); this.players[0].gun = this.myGun(); this.players[0].og = this.opGun ? this.opGun() : undefined;
    const list = this.players.map((p) => ({ idx: p.idx, fid: p.fid, name: p.name, role: p.role, gun: p.gun, og: p.og, rdy: p.rdy ? 1 : 0, ms: p.L && p.L.rtt ? Math.round(p.L.rtt) : 0, rl: p.L && p.L.relay ? 1 : 0 }));
    for (const p of this.players) if (p.L) p.L.send({ t: 'lobby', players: list, you: p.idx, time: this.opts.time, mode: this.opts.mode, diff: this.opts.diff, draw: this.draw ? this.draw() : undefined, ent: this.opts.ent, map: this.mapAt ? this.mapAt() : this.opts.map, seed: this.opts.seed, plan: this.plan ? this.plan() : null });
    this.render();
  }
  // ---------------------------------------------------------------- invitado
  async join() {
    if (this.active) return; const code = cleanCode((lee($('mpCode').value) || {}).sala || $('mpCode').value); if (code.length !== 5) { this.msg('El código tiene 5 letras.', true); return; }
    this.busy(true); this.msg('Conectando con ' + code + '…');
    try {
      const T = (this.T = new Transport()); const L = await T.join(code, (s) => this.msg(s)); this.state = 'client';
      this.bindClient();
      L.send({ t: 'hello', p: PROTO, fid: this.fid, name: this.name, role: this.opts.role, ammo: this.myAmmo() }); this.sendRole(); this.msg(ownServer() ? 'Conectado a tu servidor. Esperando al anfitrión…' : L.relay ? `Conectado por el servidor de retransmisión ${L.via} (algo más de retardo). Esperando al anfitrión…` : 'Conectado directamente. Esperando al anfitrión…');
    } catch (e) { console.warn(e); this.reset(); this.msg('No se pudo unir: ' + errText(e), true); }
    this.busy(false); this.render();
  }
  clientMsg(m) {
    if (m.t === 'lobby') { this.players = m.players; this.me = m.you; this.time = m.time; if (m.map) this.onHost?.(m); this.render(); return; }
    if (m.t === 'part') { const w = joinPart(this.parts || (this.parts = new Map()), m); if (w) this.clientMsg(w); return; }
    if (m.t === 'reject') { this.reset(); this.msg(m.why, true); return; }
    if (m.t === 'start') { if (this.state === 'started') return; this.friends?.group(this.players.map((p) => p.fid)); this.state = 'started'; this.onStart({ roster: m.roster, me: m.you, time: m.time, squad: m.squad, diff: m.diff, map: m.map, mode: m.mode, ent: m.ent, seed: m.seed, start: m.start, camp: m.camp, mates: m.mates }, this.T); }
  }
  // cambios hechos en el menú mientras se está en la sala
  myAmmo() { return (this.opts.ammo || {})[this.opts.role] || 'mix'; }
  // lista de equipo propio: arma y, si se ha configurado, el inventario completo
  myGun() { const c = this.myKit && this.myKit(); return c ? c.gun : ''; }
  sendRole() { const c = this.myKit && this.myKit(); this.T.list()[0]?.send({ t: 'role', role: this.opts.role, ammo: this.myAmmo(), gun: this.myGun(), og: this.opGun ? this.opGun() : undefined, kit: c && c.char ? c.char.inv : null, dog: this.opts.role === 'k9' ? this.opts.dog : undefined }); }
  ready(v) { this.rdy = v; if (this.state === 'client') this.T.list()[0]?.send({ t: 'ready', v: v ? 1 : 0 }); if (this.state === 'host') { this.players[0].rdy = v ? 1 : 0; this.sendLobby(); } this.render(); }
  roleChanged() { if (this.state === 'client') this.sendRole(); if (this.state === 'host') this.sendLobby(); this.render(); }
  nameChanged() { if (this.state === 'client') this.T.list()[0]?.send({ t: 'name', name: this.name }); if (this.state === 'host') this.sendLobby(); }
  // ---------------------------------------------------------------- arranque (anfitrión)
  // equip(roster): en campaña, las fichas de cada jugador y de los compañeros, que se guardan antes de salir
  async start() {
    if (this.state !== 'host' || this.going) return false; this.going = true;
    try { return await this.start9(); } catch (e) { console.error(e); this.msg('No se puede salir: ' + (e.message || e), true); return false; } finally { this.going = false; }
  }
  async start9() {
    const ps = this.players.slice().sort((a, b) => a.idx - b.idx);
    ps.forEach((p, k) => { p.idx = k; if (p.L) p.L.idx = k; });
    let roster = ps.map((p) => ({ name: p.name, role: p.role, ammo: p.ammo || 'mix', char: p.L ? p.char : this.myKit?.()?.char, gun: p.L ? p.og : this.opGun ? this.opGun() : undefined, team: p.L ? undefined : this.opTeam ? this.opTeam() : undefined, dog: p.role === 'k9' ? (p.L ? p.dog : this.opts.dog) : undefined })), camp = null, time = this.opts.time, map = this.opts.map, seed = this.opts.seed; const squad = this.opts.squad;
    if (this.equip) { try { const e = await this.equip(roster); if (e) { roster = e.roster; camp = e.camp; time = e.time; map = 'terr'; seed = e.seed; } } catch (e) { this.msg('No se puede salir: ' + (e.message || e), true); return false; } }
    const mates = this.mates ? this.mates(roster.length) : undefined; this.friends?.group(ps.map((p) => p.fid)); this.state = 'started'; this.T.started = true; this.T.peer?.disconnect(); // la sala ya no admite a nadie más
    for (const p of ps) if (p.L) sendBig(p.L, { t: 'start', roster, you: p.idx, time, squad, diff: this.opts.diff, map, mode: this.opts.mode, ent: this.opts.ent, seed, start: this.startAt && this.startAt(), camp, mates });
    this.onStart({ roster, me: 0, time, squad, diff: this.opts.diff, map, mode: this.opts.mode, ent: this.opts.ent, seed, camp, mates }, this.T); return true;
  }
  leave() { this.T?.destroy(); this.reset(); this.msg(''); }
  reset() { this.rdy = false; this.T?.destroy(); this.T = null; this.state = 'idle'; this.players = []; this.render(); }
  render() {
    const on = this.active; if (ownServer()) { const n = document.getElementById('mpOwnNote'); if (n) n.hidden = false; } $('mpIdle').hidden = on; $('mpRoom').hidden = !on;
    const L0 = this.players.length; if (on) { $('mpCodeShow').textContent = this.T?.code || ''; $('mpCopy').hidden = L0 >= MAX; $('mpReady').hidden = this.state !== 'client'; $('mpReady').textContent = this.rdy ? 'Ya no estoy listo' : 'Estoy listo'; $('mpReady').classList.toggle('on', !!this.rdy); }
    // cuatro puestos: quién está, con qué rol, si está preparado y cómo le llega la conexión
    const L = on ? this.players : [{ idx: 0, name: this.name, role: this.opts.role, gun: this.myGun(), solo: 1 }], N = $('mpList'); N.innerHTML = ''; $('mpN').textContent = on ? `${L.length} de ${MAX}` : ''; if (!on) { this.onChange(this); return; }
    for (let k = 0; k < MAX; k++) { const p = L[k], e = document.createElement('div'); e.className = 'mpRow' + (p ? (p.idx === this.me ? ' me' : '') + (p.idx === 0 || p.rdy ? ' ok' : '') : ' empty'); if (!p) { e.innerHTML = '<b>Libre</b><small>compañero de IA si nadie entra</small>'; N.append(e); continue; }
      const ms = p.ms || (p.L && p.L.rtt ? Math.round(p.L.rtt) : 0), rl = p.rl || (p.L && p.L.relay); e.innerHTML = `<b>${esc(p.name)}</b><span>${esc(ROLES[p.role]?.name || p.role)}</span><small${p.idx !== 0 && ms ? ` data-tip="${ms} ms${rl ? ', por retransmisión' : ', conexión directa'}"` : ''}>${p.idx === 0 ? 'Anfitrión' : p.rdy ? 'Listo' : 'Preparándose'}</small>`; N.append(e); }
    this.onChange(this);
  }
}
