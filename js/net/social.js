// Amigos: quién está conectado, en qué sala está, e invitaciones de un clic. No hay cuentas ni servidor propio: los avisos van por los mismos servidores
// de mensajes que ya sirven de retransmisión (relay.js), cifrados. Cada instalación tiene un identificador al azar; con él se calculan el buzón donde
// se le puede pedir amistad y, para cada pareja de amigos, un canal en cada sentido. Quien mire el servidor solo ve nombres de canal al azar y texto
// cifrado. Solo se publica hacia quien está en la lista: al quitar a alguien, para él dejas de estar conectado.
//   buzón («b»): { t:'add', id, n, k }                      petición de amistad (k: la clave del enlace, que la da por aceptada)
//   pareja («p»): { s:'menu'|'sala'|'juego'|'off', n, c, k, m, q, i }   estado; c: código de la sala, k: cuántos hay, m: qué juegan, q: contesta, i: invitación
import { Mqtt, brokerList, ownServer } from './relay.js';
import { store } from '../core/util.js';
const RAIZ = 'polvorojo/v1/s/', ABC = 'abcdefghijkmnpqrstuvwxyz23456789', BEAT = 25000, FUERA = 160000, WEB = 'https://bloocky999.github.io/polvo-rojo/', enc = new TextEncoder(), dec = new TextDecoder();
const azar = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => ABC[b & 31]).join(''), nombre = (s) => String(s || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 14) || 'Operador';
export const okId = (s) => typeof s === 'string' && /^[a-km-np-z2-9]{20}$/.test(s);
const okCode = (s) => typeof s === 'string' && /^[A-Z]{5}$/.test(s);
// lo que se pega: un enlace de sala, un enlace de amistad o el código suelto
export function lee(s) {
  s = String(s || '').trim(); const a = /[#?&]amigo=([a-z2-9]{20})(?:\.([a-z2-9]{8}))?(?:\.([^&\s#]*))?/.exec(s); if (a && okId(a[1])) { let n = ''; try { n = decodeURIComponent(a[3] || ''); } catch (e) { /* sin nombre */ } return { amigo: a[1], k: a[2] || '', n: nombre(n) }; }
  const r = /[#?&]sala=([A-Za-z]{5})\b/.exec(s); if (r) return { sala: r[1].toUpperCase() }; return /^[A-Za-z]{5}$/.test(s) ? { sala: s.toUpperCase() } : null;
}
// de dónde sale el enlace: la propia página si es una web a la que otros llegan; si no (archivo suelto, artifact), la web del juego
const casa = () => (ownServer() ? (/^(localhost|127\.|\[)/.test(location.hostname) ? '' : location.origin + location.pathname) : WEB);
export const linkSala = (c) => (casa() ? casa() + '#sala=' + c : '');
export class Social {
  // o: { name(), state() → { s, c, k, m }, change(), invite(inv), ask(p), friend(p) }
  constructor(o) {
    this.o = o; let id = store.get('yo', ''); if (!okId(id)) { id = azar(20); store.set('yo', id); } this.id = id; this.L = store.get('amigos', []).filter((f) => f && okId(f.id)).slice(0, 60); this.seen = store.get('vistos', []).filter((f) => f && okId(f.id)).slice(0, 12);
    this.on = new Map(); this.asks = []; this.last = new Map(); this.keys = new Map(); this.conns = []; this.known = new Map(); this.sub = !!(crypto.subtle && window.isSecureContext); this.ok = this.sub || ownServer(); this.up = false; if (this.ok && (this.L.length || store.get('buzon', 0))) this.start();
    // al volver a la pestaña, o al volver la red, se comprueba que las conexiones siguen vivas y se dice «aquí estoy»
    const ya = () => { if (!this.up || document.hidden) return; for (const c of this.conns) if (Date.now() - (c.rx || 0) > 45000) c.ws.close(); this.beat(1); }; document.addEventListener('visibilitychange', ya); addEventListener('online', ya);
    addEventListener('pagehide', () => { for (const c of this.conns) for (const [t, p] of this.bye || []) c.publish(t, p); });
  }
  save() { store.set('amigos', this.L); store.set('vistos', this.seen); this.o.change(); }
  get(id) { return this.L.find((f) => f.id === id); }
  // clave del enlace de amistad: cambia a la semana, y la anterior vale otra más
  get tok() { let k = store.get('clave', null); if (!k || Date.now() - k.t > 6048e5) { k = { v: azar(8), a: k && Date.now() - k.t < 12096e5 ? k.v : '', t: Date.now() }; store.set('clave', k); } return k; }
  link() { store.set('buzon', 1); this.start(); return casa() ? `${casa()}#amigo=${this.id}.${this.tok.v}.${encodeURIComponent(this.o.name())}` : ''; }
  // ---------------------------------------------------------------- canales y cifrado
  key(label) { let k = this.keys.get(label); if (!k) this.keys.set(label, (k = (async () => { if (!this.sub) return { t: RAIZ + label.replace(/[^a-z0-9]/g, '-'), k: null }; const H = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))), t = await H('canal|' + label), b = await H('clave|' + label); return { t: RAIZ + [...t.slice(0, 12)].map((x) => x.toString(16).padStart(2, '0')).join(''), k: await crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['encrypt', 'decrypt']) }; })())); return k; }
  async pack(label, m) { const K = await this.key(label), b = enc.encode(JSON.stringify(m)); if (!K.k) return [K.t, b]; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, K.k, b)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return [K.t, o]; }
  async open(topic, p) { const w = this.known.get(topic); if (!w || p.length > 2000) return; let m; try { const K = await this.key(w.label); m = JSON.parse(dec.decode(K.k ? await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.slice(0, 12) }, K.k, p.slice(12)) : p)); } catch (e) { return; } if (!m || typeof m !== 'object') return; const who = (w.id || 'b' + m.id) + (m.i ? 'i' : ''); if (m.s !== 'off') { if (!(m.ts > (this.last.get(who) || 0))) return; this.last.set(who, m.ts); } w.id ? this.fromFriend(w.id, m) : this.fromBox(m); } // repetido (llega por varios servidores) o antiguo: fuera
  async send(label, m) { if (!this.conns.length) return; m.ts = this.ts = Math.max(Date.now(), (this.ts || 0) + 1); const [t, p] = await this.pack(label, m); for (const c of this.conns) c.publish(t, p); }
  // ---------------------------------------------------------------- conexión
  start() { if (this.up || !this.ok) return; this.up = true; for (const b of brokerList()) this.dial(b, 8000); this.hb = setInterval(() => this.beat(), BEAT); }
  async dial(b, wait) {
    let c; try { c = await new Mqtt(b).connect(8000, 300); } catch (e) { setTimeout(() => this.dial(b, Math.min(wait * 2, 120000)), wait); return; }
    c.onmsg = (t, p) => this.open(t, p); c.onclose = () => { this.conns = this.conns.filter((q) => q !== c); this.o.change(); setTimeout(() => this.dial(b, 8000), 4000); }; this.conns.push(c); for (const t of this.known.keys()) c.subscribe(t); await this.listen(); this.beat(1); this.o.change();
  }
  async hear(label, id) { const t = (await this.key(label)).t; if (this.known.has(t)) return; this.known.set(t, { label, id }); for (const c of this.conns) c.subscribe(t); }
  async listen() { await this.hear('b|' + this.id, ''); for (const f of this.L) await this.hear(`p|${f.id}|${this.id}`, f.id); }
  status(q) { const s = this.o.state(); return { s: s.s, c: s.c, k: s.k, m: s.m, n: this.o.name(), q: q ? 1 : undefined }; }
  // latido: el estado a cada amigo, y la petición otra vez a quien aún no ha contestado
  async beat(q) {
    const now = Date.now(); for (const c of this.conns) if (now - (c.rx || now) > 150000) c.ws.close(); if (!this.conns.length) return; let ch = false; for (const [id, p] of this.on) if (now - p.at > FUERA) { this.on.delete(id); ch = true; } const bye = []; for (const f of this.L.slice()) { if (f.st === 'pend') this.send('b|' + f.id, { t: 'add', id: this.id, n: this.o.name(), k: f.k }); this.send(`p|${this.id}|${f.id}`, this.status(q)); bye.push(await this.pack(`p|${this.id}|${f.id}`, { s: 'off' })); } this.bye = bye; if (ch) this.o.change();
  }
  // algo ha cambiado (sala, partida, nombre): se avisa enseguida, juntando los cambios seguidos
  touch() { if (!this.up) return; const s = JSON.stringify(this.status()); if (s === this.was) return; this.was = s; clearTimeout(this.tt); this.tt = setTimeout(() => this.beat(), 350); }
  // ---------------------------------------------------------------- lo que llega
  fromFriend(id, m) {
    const f = this.get(id); if (!f) return; if (m.s === 'off') { if (this.on.delete(id)) this.o.change(); return; } if (!['menu', 'sala', 'juego'].includes(m.s)) return;
    const was = this.on.get(id), n = nombre(m.n); this.on.set(id, { at: Date.now(), s: m.s, c: okCode(m.c) ? m.c : '', k: Math.max(1, Math.min(4, m.k | 0)), m: String(m.m || '').slice(0, 24) }); if (f.n !== n || f.st === 'pend') { const nuevo = f.st === 'pend'; f.n = n; f.st = 'ok'; delete f.k; this.save(); if (nuevo) this.o.friend(f); }
    if (m.q) this.send(`p|${this.id}|${id}`, this.status()); if (m.i && okCode(m.c)) this.o.invite({ id, n, c: m.c, k: Math.max(1, Math.min(4, m.k | 0)), m: String(m.m || '').slice(0, 24), at: Date.now() }); const p = this.on.get(id); if (!was || was.s !== p.s || was.c !== p.c || was.k !== p.k || was.m !== p.m) this.o.change();
  }
  fromBox(m) {
    if (m.t !== 'add' || !okId(m.id) || m.id === this.id) return; const f = this.get(m.id), n = nombre(m.n), k = this.tok; if (f || (m.k && (m.k === k.v || m.k === k.a))) { if (!f) { this.put(m.id, n, 'ok'); this.o.friend(this.get(m.id)); } else if (f.st === 'pend') { f.st = 'ok'; delete f.k; f.n = n; this.save(); this.o.friend(f); } this.send(`p|${this.id}|${m.id}`, this.status(1)); return; }
    if (this.asks.some((a) => a.id === m.id) || store.get('no', []).includes(m.id) || this.asks.length > 5) return; const a = { id: m.id, n }; this.asks.push(a); this.o.ask(a); this.o.change();
  }
  // ---------------------------------------------------------------- lo que se hace
  put(id, n, st, k) { this.L.unshift({ id, n, st, k }); this.seen = this.seen.filter((q) => q.id !== id); this.hear(`p|${id}|${this.id}`, id); this.save(); }
  add(id, n, k = '') { if (!this.ok || !okId(id) || id === this.id) return false; if (this.get(id)) return true; const a = this.asks.find((q) => q.id === id); if (a) { this.accept(a); return true; } store.set('no', store.get('no', []).filter((q) => q !== id)); this.put(id, nombre(n), 'pend', k); this.start(); setTimeout(() => this.beat(1), this.conns.length ? 60 : 1500); return true; }
  accept(a) { this.asks = this.asks.filter((q) => q !== a); this.put(a.id, a.n, 'ok'); this.start(); setTimeout(() => this.beat(1), 60); }
  refuse(a) { this.asks = this.asks.filter((q) => q !== a); store.set('no', [...store.get('no', []), a.id].slice(-40)); this.o.change(); }
  // compartir sala ya es conocerse: quedáis como amigos sin pedirlo, salvo que lo quitaras antes. Si a esa persona la tenías pendiente con otro
  // identificador (el enlace lo hizo en otro navegador), se cambia por el que usa de verdad
  meet(id, n) { if (!okId(id) || id === this.id) return; const f = this.get(id); if (f) { if (f.st === 'pend') { f.st = 'ok'; delete f.k; this.save(); } return; } if (store.get('no', []).includes(id)) { this.saw(id, n); return; } n = nombre(n); this.L = this.L.filter((q) => !(q.st === 'pend' && q.n === n)); this.asks = this.asks.filter((q) => q.id !== id); this.start(); this.put(id, n, 'ok'); setTimeout(() => this.beat(1), 300); }
  remove(id) { store.set('no', [...store.get('no', []).filter((q) => q !== id), id].slice(-40)); this.send(`p|${this.id}|${id}`, { s: 'off' }); this.L = this.L.filter((f) => f.id !== id); this.on.delete(id); this.save(); }
  invite(id) { this.send(`p|${this.id}|${id}`, Object.assign(this.status(), { i: 1 })); }
  // gente con la que se ha compartido sala: para añadirla después
  saw(id, n) { if (!okId(id) || id === this.id || this.get(id)) return; const L = [{ id, n: nombre(n) }, ...this.seen.filter((q) => q.id !== id)].slice(0, 8); if (JSON.stringify(L) === JSON.stringify(this.seen)) return; this.seen = L; store.set('vistos', L); }
}
