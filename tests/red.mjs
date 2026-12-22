// Red sin navegador: formato binario, trozos y puesta al día.
import { informe } from './comprobar.mjs';
import { encode, decode, PKT, ENT, KIND } from '../js/net/codec.js';
import { sendBig, joinPart, PART } from '../js/net/state.js';
import { RNG } from '../js/core/util.js';
const ent = (r, id, lim) => ({ id, x: r.range(-lim, lim), y: r.range(-lim, lim), aim: r.range(-3.1, 3.1), vx: r.range(-6, 6), vy: r.range(-6, 6), f: r.int(0, 4095), act: r.int(0, 14), at: r.next(), ap: r.int(0, 6), lean: r.range(-1, 1), rl: r.next() < 0.5 ? -1 : r.next(), gc: r.int(0, 20), mt: r.int(0, 60000), lt: r.int(-1, 1), tg: r.int(0, 60000) });
export default function () {
  const R = informe('Red: formato y trozos'), r = new RNG(5);
  for (const lim of [200, 327.67, 5000, 2000000]) { let e = 0, otros = 0; for (let i = 0; i < 2000; i++) { const s = ent(r, i + 1, lim), d = decode(encode(1.5, [s], [])[0]).ents[0]; e = Math.max(e, Math.abs(d.x - s.x), Math.abs(d.y - s.y)); if (d.id !== s.id || d.f !== s.f || d.tg !== s.tg || d.act !== s.act || d.mt !== s.mt || d.lt !== s.lt || Math.abs(d.aim - s.aim) > 1e-4) otros++; } R.si(e <= 0.000501 && !otros, `coordenadas hasta ±${lim} m: error máximo`, (e * 1000).toFixed(3) + ' mm'); }
  { const L = Array.from({ length: 241 }, (_, i) => ent(r, i + 1, 4000)), E = Array.from({ length: 12 }, (_, i) => [i, 0.1 * i]), P = encode(9, L, E), D = P.map(decode), ids = D.flatMap((d) => d.ents.map((e) => e.id)); R.si(P.every((b) => b.byteLength <= PKT) && ids.length === 241 && new Set(ids).size === 241 && D.flatMap((d) => d.emps).length === 12, `241 personajes y 12 armas fijas: ${P.length} paquetes independientes de ≤ ${PKT} bytes`, 'el mayor, ' + Math.max(...P.map((b) => b.byteLength))); }
  R.igual([encode(1, [], []).length, decode(new ArrayBuffer(3)), decode(new ArrayBuffer(40)), KIND, ENT], [1, null, null, 2, 29], 'paquetes vacíos, cortos o de otro formato: no rompen nada');
  { const m = { t: 'state', texto: 'ñandú «á» 🙂 '.repeat(6000) }, out = []; const n = sendBig({ send: (q) => out.push(q) }, m), st = new Map(); let w = null; for (const p of out) w = joinPart(st, p); R.si(n > 1 && out.every((p) => Buffer.byteLength(JSON.stringify(p)) < 16300) && JSON.stringify(w) === JSON.stringify(m) && st.size === 0, 'un mensaje grande va en trozos por debajo del tope de PeerJS (16 300 bytes) y se recompone', `${n} trozos de ≤ ${Math.max(...out.map((p) => Buffer.byteLength(JSON.stringify(p))))} bytes`); }
  return R.fin();
}
