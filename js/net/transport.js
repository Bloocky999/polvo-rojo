// Transporte de red: WebRTC entre navegadores con PeerJS (se carga solo al abrir el multijugador).
// El servidor público de PeerJS solo presenta a los jugadores (señalización); después los datos van
// directos entre ellos o, si la red no lo permite, por los servidores TURN que trae PeerJS.
// Por cada pareja anfitrión-invitado hay dos canales:
//   · «r»: fiable y ordenado, mensajes JSON (eventos: disparos, puertas, daño, voces…)
//   · «u»: sin orden y en binario (instantáneas de posición, 20 por segundo)
export const PROTO = 'uc-v1';
const ID_PREFIX = 'urbancombat-' + PROTO + '-';
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const newCode = () => Array.from({ length: 5 }, () => ALPHA[(Math.random() * ALPHA.length) | 0]).join('');
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);

let libP = null;
export function loadPeerLib() {
  if (window.Peer) return Promise.resolve();
  if (!libP) libP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = () => (window.Peer ? res() : rej(new Error('PeerJS no se ha cargado'))); s.onerror = () => rej(new Error('No se pudo cargar vendor/peerjs.min.js')); document.head.appendChild(s); });
  return libP;
}
// Servidores ICE. STUN descubre la dirección pública (basta en la mayoría de routers domésticos); TURN retransmite
// los datos cuando la red no deja conexión directa (datos móviles, CGNAT, redes de empresa). El TURN gratuito de
// PeerJS no siempre responde y solo usa el puerto 3478, que muchas redes bloquean: TURN_EXTRA añade uno propio
// (por ejemplo ExpressTURN o Open Relay de Metered) con salida por el puerto 443, que casi ninguna red cierra.
const TURN_EXTRA = [];
export function iceServers() {
  let own = []; try { own = JSON.parse(localStorage.getItem('uc2.turn') || '[]'); } catch (e) {}
  return [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
    ...TURN_EXTRA, ...own,
  ];
}
// ?peerhost=host:puerto usa un servidor de señalización propio (pruebas locales)
function peerCfg() {
  const q = new URLSearchParams(location.search), h = q.get('peerhost');
  if (h) { const [host, port] = h.split(':'); return { host, port: +(port || 9000), path: '/', secure: false, debug: 1, config: { iceServers: [] } }; }
  return { debug: 1, config: { iceServers: iceServers(), sdpSemantics: 'unified-plan' } };
}
// prueba de red: qué tipos de camino consigue este navegador (directo en la red local, directo por internet, retransmitido)
export async function probeNetwork(ms = 9000) {
  if (!webrtcOK()) return { ok: false };
  const pc = new RTCPeerConnection({ iceServers: iceServers() }), types = new Set(), relays = new Set();
  pc.createDataChannel('prueba');
  pc.onicecandidate = (e) => { const c = e.candidate; if (!c) return; const t = c.type || (/ typ (\w+)/.exec(c.candidate) || [])[1]; if (t) types.add(t); if (t === 'relay') relays.add((c.url || '') + ' ' + (c.protocol || '')); };
  await pc.setLocalDescription(await pc.createOffer());
  await new Promise((res) => { const to = setTimeout(res, ms); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(to); res(); } }; });
  pc.close(); return { ok: true, host: types.has('host'), srflx: types.has('srflx'), relay: types.has('relay'), relays: [...relays] };
}
const ERR = {
  'peer-unavailable': 'No hay ninguna partida con ese código (o el anfitrión ya ha empezado y cerrado la sala).',
  'unavailable-id': 'Ese código ya está en uso.',
  network: 'No se puede contactar con el servidor de emparejamiento. Comprueba la conexión a internet.',
  'server-error': 'El servidor de emparejamiento no responde. Inténtalo en un momento.',
  'socket-error': 'Se cortó la conexión con el servidor de emparejamiento.',
  'socket-closed': 'Se cortó la conexión con el servidor de emparejamiento.',
  'browser-incompatible': 'Aquí no se permiten conexiones entre jugadores (WebRTC bloqueado; pasa dentro del artifact de Claude). Usa la APK o la versión para PC.',
  webrtc: 'Se encontró la partida, pero los dos navegadores no lograron conectarse entre sí: alguna de las dos redes no deja conexiones directas y no se alcanzó ningún servidor de retransmisión (TURN). Pulsad los dos «Probar mi conexión».',
};
export const errText = (e) => ERR[e && e.type] || (e && e.message) || String(e);

function webrtcOK() { try { if (!window.RTCPeerConnection) return false; const pc = new RTCPeerConnection(); pc.createDataChannel('t'); pc.close(); return true; } catch (e) { return false; } }

// un jugador remoto: sus dos canales y su estado de conexión
class Link {
  constructor(t, peerId) { this.t = t; this.peerId = peerId; this.r = null; this.u = null; this.idx = -1; this.lastRx = performance.now(); this.rtt = 0; this.closed = false; }
  send(m) { if (this.r && this.r.open) { try { this.r.send(m); } catch (e) { console.warn('envío fallido', e); } } }
  sendBin(b) { const c = this.u && this.u.open ? this.u : null; if (!c) return; try { c.send(b); } catch (e) { /* canal lleno o cerrado: la siguiente instantánea lo corrige */ } }
}

export class Transport {
  constructor() { this.peer = null; this.links = new Map(); this.isHost = false; this.code = ''; this.on = {}; this.hb = null; }
  emit(k, ...a) { const f = this.on[k]; if (f) try { f(...a); } catch (e) { console.error('red/' + k, e); } }
  async open(id) {
    await loadPeerLib();
    if (!webrtcOK()) throw { type: 'browser-incompatible' };
    return new Promise((res, rej) => {
      const p = id ? new window.Peer(id, peerCfg()) : new window.Peer(peerCfg()); this.peer = p; let done = false;
      p.on('open', () => { done = true; res(p); });
      p.on('error', (e) => { console.warn('PeerJS:', e.type, e.message); if (!done) { done = true; rej(e); } else this.emit('error', e); });
      p.on('disconnected', () => { /* sin servidor de señalización: los canales abiertos siguen funcionando */ if (!this.closing && !this.started) try { p.reconnect(); } catch (e) {} });
    });
  }
  // ---- anfitrión
  async host() {
    for (let k = 0; k < 4; k++) { const code = newCode(); try { await this.open(ID_PREFIX + code); this.code = code; break; } catch (e) { this.destroy(); if (e.type !== 'unavailable-id' || k === 3) throw e; } }
    this.isHost = true;
    this.peer.on('connection', (c) => this.accept(c));
    this.startHeartbeat(); return this.code;
  }
  accept(c) {
    let L = this.links.get(c.peer); if (!L) { L = new Link(this, c.peer); this.links.set(c.peer, L); }
    const ch = c.label.startsWith('u') ? 'u' : 'r';
    c.on('open', () => { L[ch] = c; if (ch === 'r') this.emit('link', L); this.watch(L, c); });
    c.on('data', (d) => this.rx(L, d));
    c.on('close', () => this.drop(L, 'cerrado'));
    c.on('error', (e) => console.warn('canal', ch, e));
  }
  // ---- invitado
  async join(code) {
    code = cleanCode(code); await this.open(null); this.code = code;
    const target = ID_PREFIX + code, L = new Link(this, target); L.idx = 0; this.links.set(target, L);
    const r = this.peer.connect(target, { label: 'r', reliable: true, serialization: 'json' });
    const u = this.peer.connect(target, { label: 'u', reliable: false, serialization: 'raw' });
    u.on('open', () => { L.u = u; }); u.on('data', (d) => this.rx(L, d));
    await new Promise((res, rej) => {
      const to = setTimeout(() => rej({ type: 'webrtc' }), 30000);
      this.peer.once('error', (e) => { clearTimeout(to); rej(e); });
      r.on('open', () => { clearTimeout(to); L.r = r; this.watch(L, r); res(); });
      r.on('data', (d) => this.rx(L, d)); r.on('close', () => this.drop(L, 'cerrado'));
    });
    this.startHeartbeat(); return L;
  }
  watch(L, c) { const pc = c.peerConnection; if (pc) pc.addEventListener('iceconnectionstatechange', () => { if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') this.drop(L, 'conexión perdida'); }); }
  rx(L, d) {
    L.lastRx = performance.now();
    if (d instanceof ArrayBuffer) return this.emit('bin', L, d);
    if (d && d.buffer instanceof ArrayBuffer && !(typeof d === 'object' && d.t)) return this.emit('bin', L, d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength));
    if (d && d.t === '_ping') return L.send({ t: '_pong', s: d.s });
    if (d && d.t === '_pong') { L.rtt = performance.now() - d.s; return; }
    this.emit('msg', L, d);
  }
  // latido: mide la latencia y detecta jugadores que desaparecen sin cerrar el canal
  // (si este mismo hilo ha estado ocupado, p. ej. cargando el mapa, los mensajes recibidos aún no se han procesado: no cuenta)
  startHeartbeat() { clearInterval(this.hb); let last = performance.now(); this.hb = setInterval(() => { const now = performance.now(), stalled = now - last > 2500; last = now;
    for (const L of [...this.links.values()]) { if (L.closed) continue; if (stalled) L.lastRx = now; L.send({ t: '_ping', s: now }); if (now - L.lastRx > 15000) this.drop(L, 'sin respuesta'); } }, 1000); }
  drop(L, why) { if (L.closed) return; L.closed = true; this.links.delete(L.peerId); try { L.r?.close(); L.u?.close(); } catch (e) {} this.emit('drop', L, why); }
  list() { return [...this.links.values()].filter((L) => !L.closed && L.r && L.r.open); }
  broadcast(m, except) { for (const L of this.list()) if (L !== except) L.send(m); }
  broadcastBin(b, except) { for (const L of this.list()) if (L !== except) L.sendBin(b); }
  destroy() { this.closing = true; clearInterval(this.hb); for (const L of this.links.values()) { L.closed = true; try { L.r?.close(); L.u?.close(); } catch (e) {} } this.links.clear(); try { this.peer?.destroy(); } catch (e) {} this.peer = null; this.closing = false; }
}
