// Formato binario de las instantáneas (protocolo uc-v3; descrito en docs/PROTOCOLO.md). Sin dependencias del juego.
//   paquete: [tipo u8 = 2][hora f32][n u16][n × 29 B][m u8][m × (arma fija u16, ángulo i16)]
//   personaje: id u16 · x, y i32 en milímetros · aim i16 (1e-4 rad) · vx, vy i16 (cm/s) · indicadores u16 · gesto u8 ·
//   avance del gesto u8 · zona u8 · inclinación i8 · recarga u8 · arma u8 · arma fija u16 (su número + 1; 0, ninguna) · inclinación pedida i8 · a quién atiende u16
// Cada paquete se entiende solo y cabe en un datagrama (≤ PKT bytes): si se pierde uno, falta como mucho un grupo de
// personajes durante una instantánea, no la instantánea entera.
export const KIND = 2, ENT = 29, HEAD = 7, PKT = 1100, PER = Math.floor((PKT - HEAD - 1) / ENT);
const i16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v)));
export const wrapA = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
const unit = (v) => Math.max(-1, Math.min(1, v));
export function putEnt(v, o, s) {
  v.setUint16(o, s.id); v.setInt32(o + 2, Math.round(s.x * 1000)); v.setInt32(o + 6, Math.round(s.y * 1000)); v.setInt16(o + 10, i16(wrapA(s.aim) * 10000));
  v.setInt16(o + 12, i16(s.vx * 100)); v.setInt16(o + 14, i16(s.vy * 100)); v.setUint16(o + 16, s.f); v.setUint8(o + 18, s.act); v.setUint8(o + 19, Math.round(s.at * 255));
  v.setUint8(o + 20, s.ap); v.setInt8(o + 21, Math.round(unit(s.lean) * 100)); v.setUint8(o + 22, s.rl < 0 ? 255 : Math.min(254, Math.round(s.rl * 254)));
  v.setUint8(o + 23, s.gc); v.setUint16(o + 24, s.mt); v.setInt8(o + 26, Math.sign(s.lt)); v.setUint16(o + 27, s.tg || 0);
}
export function getEnt(v, o) {
  const rl = v.getUint8(o + 22);
  return { id: v.getUint16(o), x: v.getInt32(o + 2) / 1000, y: v.getInt32(o + 6) / 1000, aim: v.getInt16(o + 10) / 10000, vx: v.getInt16(o + 12) / 100, vy: v.getInt16(o + 14) / 100, f: v.getUint16(o + 16),
    act: v.getUint8(o + 18), at: v.getUint8(o + 19) / 255, ap: v.getUint8(o + 20), lean: v.getInt8(o + 21) / 100, rl: rl === 255 ? -1 : rl / 254, gc: v.getUint8(o + 23), mt: v.getUint16(o + 24), lt: v.getInt8(o + 26), tg: v.getUint16(o + 27) };
}
// lista de paquetes; las armas fijas van repartidas donde quepan
export function encode(time, ents, emps) {
  const out = []; let e = 0, m = 0;
  do {
    const n = Math.min(PER, ents.length - e), k = Math.min(255, emps.length - m, Math.floor((PKT - HEAD - 1 - n * ENT) / 4)), b = new ArrayBuffer(HEAD + n * ENT + 1 + k * 4), v = new DataView(b);
    v.setUint8(0, KIND); v.setFloat32(1, time); v.setUint16(5, n); let o = HEAD;
    for (let i = 0; i < n; i++) { putEnt(v, o, ents[e++]); o += ENT; }
    v.setUint8(o++, k); for (let i = 0; i < k; i++) { const [id, a] = emps[m++]; v.setUint16(o, id); v.setInt16(o + 2, i16(wrapA(a) * 10000)); o += 4; }
    out.push(b);
  } while (e < ents.length || m < emps.length);
  return out;
}
export function decode(b) {
  const v = new DataView(b); if (b.byteLength < HEAD + 1 || v.getUint8(0) !== KIND) return null; const t = v.getFloat32(1), n = v.getUint16(5), ents = []; let o = HEAD;
  if (HEAD + n * ENT + 1 > b.byteLength) return null;
  for (let k = 0; k < n; k++) { ents.push(getEnt(v, o)); o += ENT; }
  const emps = [], m = v.getUint8(o++); for (let k = 0; k < m && o + 4 <= b.byteLength; k++) { emps.push([v.getUint16(o), v.getInt16(o + 2) / 10000]); o += 4; }
  return { t, ents, emps };
}
