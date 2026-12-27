// Retransmisión por servidores públicos MQTT sobre WebSocket seguro (wss), para cuando dos jugadores no pueden
// conectarse directamente por WebRTC (redes que bloquean UDP, CGNAT de datos móviles, VPN del navegador…).
// Va por el mismo tipo de conexión que una página web, así que pasa casi cualquier red; a cambio añade el retardo
// de ida y vuelta al servidor (unos 50 ms con los de la lista desde España).
//
// Temas (conservan el nombre antiguo del juego, para que no cambie nada en la red): polvorojo/v1/<CÓDIGO>/h/<id>  invitado → anfitrión
//        polvorojo/v1/<CÓDIGO>/c/<id>  anfitrión → un invitado
//        polvorojo/v1/<CÓDIGO>/all     anfitrión → todos (instantáneas)
// Cada mensaje empieza por un byte: 1 = JSON, 2 = binario.
// Servidores sin cuenta, por orden de preferencia (el primero va por el puerto 443, el de cualquier web).
export const BROKERS = [
  { url: 'wss://demo.tbmq.io/mqtt', user: 'demo', name: 'TBMQ' },
  { url: 'wss://broker.hivemq.com:8884/mqtt', name: 'HiveMQ' },
  { url: 'wss://broker.emqx.io:8084/mqtt', name: 'EMQX' },
];
// servido por el servidor propio de Avanzada (redirección de puertos): todo va por él
export const ownServer = () => !!window.__ownServer;
export function brokerList() {
  if (ownServer()) return [{ url: (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/mqtt', name: 'tu servidor' }];
  const q = new URLSearchParams(location.search), o = q.get('relay'); // pruebas locales: ?relay=ws://127.0.0.1:8888
  return o ? [{ url: o, name: 'local' }] : BROKERS;
}
const enc = new TextEncoder(), dec = new TextDecoder();
const str = (s) => { const b = enc.encode(s); const o = new Uint8Array(b.length + 2); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; };
function packet(h, parts) {
  let n = 0; for (const p of parts) n += p.length; const len = []; let x = n; do { let d = x % 128; x = Math.floor(x / 128); if (x > 0) d |= 128; len.push(d); } while (x > 0);
  const out = new Uint8Array(1 + len.length + n); out[0] = h; out.set(len, 1); let o = 1 + len.length; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}

// cliente MQTT 3.1.1 mínimo: conectar, suscribirse y publicar con QoS 0 (en orden y sin pérdidas mientras dure la conexión TCP)
export class Mqtt {
  constructor(broker) { this.b = broker; this.ws = null; this.buf = new Uint8Array(0); this.onmsg = null; this.onclose = null; this.pid = 1; this.open = false; }
  // keep: segundos que aguanta el servidor sin noticias. Una pestaña de fondo solo puede avisar una vez por minuto
  connect(timeout = 6000, keep = 30) {
    return new Promise((res, rej) => {
      let done = false; const fail = (e) => { if (done) return; done = true; try { this.ws && this.ws.close(); } catch (x) {} rej(e); };
      const to = setTimeout(() => fail(new Error('sin respuesta de ' + this.b.name)), timeout);
      try { this.ws = new WebSocket(this.b.url, 'mqtt'); } catch (e) { clearTimeout(to); return fail(e); }
      this.ws.binaryType = 'arraybuffer';
      this.ws.onopen = () => { const flags = 0x02 | (this.b.user ? 0x80 : 0), id = 'pr' + Math.random().toString(36).slice(2, 12);
        this.ws.send(packet(0x10, [str('MQTT'), new Uint8Array([4, flags, keep >> 8, keep & 255]), str(id), ...(this.b.user ? [str(this.b.user)] : [])])); };
      this.ws.onerror = () => fail(new Error('no se pudo conectar con ' + this.b.name));
      this.ws.onclose = () => { const was = this.open; this.open = false; clearInterval(this.ka); if (!done) fail(new Error('conexión cerrada por ' + this.b.name)); else if (was) this.onclose && this.onclose(); };
      this.ws.onmessage = (e) => { this.rx = Date.now(); this.feed(new Uint8Array(e.data), (rc) => { clearTimeout(to); if (done) return; done = true; if (rc === 0) { this.open = true; this.ka = setInterval(() => this.raw(new Uint8Array([0xc0, 0])), 20000); res(this); } else rej(new Error(this.b.name + ' rechazó la conexión (' + rc + ')')); }); };
    });
  }
  raw(b) { if (this.ws && this.ws.readyState === 1) { try { this.ws.send(b); } catch (e) {} } }
  jam(n) { return !!this.ws && this.ws.bufferedAmount > n; }
  subscribe(topic) { const id = this.pid++ & 0xffff || 1; this.raw(packet(0x82, [new Uint8Array([id >> 8, id & 255]), str(topic), new Uint8Array([0])])); }
  publish(topic, payload) { this.raw(packet(0x30, [str(topic), payload])); }
  close() { this.open = false; this.raw(new Uint8Array([0xe0, 0])); try { this.ws && this.ws.close(); } catch (e) {} clearInterval(this.ka); }
  // los paquetes pueden llegar juntos o partidos entre mensajes del WebSocket
  feed(chunk, onConnack) {
    const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); let o = 0;
    while (o + 2 <= b.length) {
      let mult = 1, len = 0, i = o + 1, ok = false;
      for (; i < b.length && i < o + 5; i++) { len += (b[i] & 127) * mult; mult *= 128; if (!(b[i] & 128)) { ok = true; i++; break; } }
      if (!ok || i + len > b.length) break;
      const type = b[o] >> 4, body = b.subarray(i, i + len);
      if (type === 2) onConnack(body[1]);
      else if (type === 3) { const qos = (b[o] >> 1) & 3, tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl)); const p = body.subarray(2 + tl + (qos ? 2 : 0)); this.onmsg && this.onmsg(topic, p.slice()); }
      o = i + len;
    }
    this.buf = b.slice(o);
  }
}
export const frameJSON = (m) => { const j = enc.encode(JSON.stringify(m)); const o = new Uint8Array(j.length + 1); o[0] = 1; o.set(j, 1); return o; };
export const frameBin = (ab) => { const v = new Uint8Array(ab); const o = new Uint8Array(v.length + 1); o[0] = 2; o.set(v, 1); return o; };
export function unframe(p) { if (p[0] === 1) { try { return { json: JSON.parse(dec.decode(p.subarray(1))) }; } catch (e) { return null; } } if (p[0] === 2) return { bin: p.slice(1).buffer }; return null; }
