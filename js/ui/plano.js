// El plano de una planta: el mismo dibujo en la comisaría (pizarra) y en el mapa de la partida. Sale del edificio ya construido (world/interior.js), así que
// las puertas, las ventanas y los muebles están donde están de verdad. Los nombres se colocan enteros dentro de su habitación, en una o varias líneas o de
// lado; si no caben, no se ponen a medias: se leen al pasar por encima (roomAt). Un baño lleva su símbolo y los recibidores, nada.
import { wellXY } from '../world/interior.js';
const HD = "'Saira Condensed',sans-serif", BANO = /^(bano)$/;
// lo que se escribe de una habitación: «Habitación 303» es un 303 grande
const corto = (r) => (/^(Habitación|Camarote) \d+$/.test(r.n) ? [r.n.replace(/\D+/g, ''), 1] : [r.n, 0]);
const TAPIZ = { bano: 'rgba(120,170,200,.16)', aseos: 'rgba(120,170,200,.16)', pasillo: 'rgba(235,232,220,.085)', cocina: 'rgba(200,190,160,.1)' };
// reparte un texto en líneas para un ancho; null si alguna palabra no cabe
function lineas(x, t, w, max = 3) { const P = t.split(' '), L = []; let a = ''; for (const p of P) { if (x.measureText(p).width > w) return null; const q = a ? a + ' ' + p : p; if (x.measureText(q).width > w) { L.push(a); a = p; } else a = q; } L.push(a); return L.length <= max ? L : null; }
const MEMO = new Map();
// dónde y cómo va el nombre de cada habitación, en metros: se calcula una vez por planta y tamaño
function nombres(x, rooms, s, u) {
  const out = []; for (const r of rooms) { if (/^Armario/.test(r.n)) continue; if (BANO.test(r.ty)) { out.push({ r, wc: 1 }); continue; } if (rooms.some((q) => q !== r && q.n === r.n && (q.r[2] - q.r[0]) * (q.r[3] - q.r[1]) > (r.r[2] - r.r[0]) * (r.r[3] - r.r[1]))) continue; // el recibidor se llama como su cuarto
    const [t, big] = corto(r), W = (r.r[2] - r.r[0]) * s - 9 * u, H = (r.r[3] - r.r[1]) * s - 7 * u; let b = null;
    for (const gir of [0, 1]) { const w = gir ? H : W, h = gir ? W : H, top = (big ? 21 : 14.5) * u; for (let f = top; f >= 9.5 * u; f -= 0.5 * u) { x.font = `${big ? 600 : 500} ${f}px ${HD}`; const L = lineas(x, t, w); if (L && L.length * f * 1.08 <= h) { const v = f * (gir ? 0.8 : 1) * (L.length > 2 ? 0.92 : 1); if (!b || v > b.v) b = { v, f, L, gir }; break; } } if (b && !gir && b.f > 11 * u) break; }
    if (b) out.push({ r, big, f: b.f / u, L: b.L, gir: b.gir }); } return out;
}
export const roomAt = (O, x, y) => O.rooms.find((r) => x >= r.r[0] && x <= r.r[2] && y >= r.r[1] && y <= r.r[3]);
// lupa(r): queda algo por recoger ahí
// O: g.D.op · W: el mundo · D: { props } · F: la planta · o: { s, ox, oy, u, seen(r) → 0 sin pisar, 1 pisada · unk(r) → no se sabe qué hay · tenue: sin muebles, tinta }
export function drawPlano(x, O, W, D, F, o) {
  const { s, ox, oy, u } = o, X = (v) => ox + v * s, Y = (v) => oy + v * s, [a, b, c, d] = F.foot, R = O.rooms.filter((r) => r.fl === F.lv), TI = o.tinta || '#e9e7dd', tn = (k) => { x.globalAlpha = k; };
  x.save(); x.lineJoin = 'miter'; x.lineCap = 'butt';
  // el suelo de cada habitación: lo pisado, más claro
  // (la pared es el hueco que queda entre habitaciones: primero todo lo cerrado en color de pared, un poco más grande, y encima cada suelo)
  const g = Math.max(1.6 * u, 0.2 * s), ST = O.stairs.filter((k) => k.lv === F.lv), CE = [...R.filter((r) => !r.open), ...ST], ca = (r, m) => x.fillRect(X(r[0]) - m, Y(r[1]) - m, (r[2] - r[0]) * s + m * 2, (r[3] - r[1]) * s + m * 2); x.fillStyle = TI; tn(0.94); x.beginPath(); for (const r of CE) x.rect(X(r.r[0]) - g * 0.95, Y(r.r[1]) - g * 0.95, (r.r[2] - r.r[0]) * s + g * 1.9, (r.r[3] - r.r[1]) * s + g * 1.9); x.fill('nonzero'); tn(1); x.fillStyle = o.fondo || '#191c1b'; for (const r of CE) ca(r.r, -g / 2);
  for (const r of R) if (r.open) { const [p, q, e, f] = r.r; x.strokeStyle = TI; tn(0.34); x.lineWidth = u; x.setLineDash([5 * u, 4 * u]); x.strokeRect(X(p), Y(q), (e - p) * s, (f - q) * s); x.setLineDash([]); tn(1); }
  for (const r of R) { const [p, q, e, f] = r.r, un = o.unk && o.unk(r), v = o.seen ? o.seen(r) : 1; x.fillStyle = un ? 'rgba(233,231,221,.03)' : v ? 'rgba(233,231,221,.12)' : 'rgba(233,231,221,.045)'; const m9 = r.open ? 0 : -g / 2; ca(r.r, m9); if (TAPIZ[r.ty] && !un) { x.fillStyle = TAPIZ[r.ty]; ca(r.r, m9); }
    if (un) { x.save(); x.beginPath(); x.rect(X(p), Y(q), (e - p) * s, (f - q) * s); x.clip(); x.strokeStyle = TI; tn(0.13); x.lineWidth = u; const T = (f - q) * s, N = (e - p) * s; for (let i = -T; i < N; i += 9 * u) { x.beginPath(); x.moveTo(X(p) + i, Y(f)); x.lineTo(X(p) + i + T, Y(q)); x.stroke(); } x.restore(); } }
  tn(1);
  // muebles, apenas insinuados
  if (!o.tenue && s > 7 * u) { x.strokeStyle = TI; x.fillStyle = TI; x.lineWidth = Math.max(0.6, 0.8 * u); for (const p of D.props) { if (p.x < a || p.x > c || p.y < b || p.y > d || !p.def || (p.def.w || 0) < 0.45 || /^(escala|barandal|alfombra|pasillera|moqueta|felpudo)/.test(p.type)) continue; const r = roomAt(O, p.x, p.y); if (!r || (o.unk && o.unk(r))) continue; const w = (p.w || p.def.w) * s, h = (p.def.circle ? p.def.w : p.d || p.def.d) * s; x.save(); x.translate(X(p.x), Y(p.y)); x.rotate(p.rot || 0); x.beginPath(); if (p.def.circle) x.arc(0, 0, w / 2, 0, 7); else x.rect(-w / 2, -h / 2, w, h); tn(0.07); x.fill(); tn(0.2); x.stroke(); x.restore(); } tn(1); }
  // escaleras: peldaños y hacia dónde van
  for (const k of O.stairs) { if (k.lv !== F.lv) continue; const [p, q, e, f] = k.r, ns = k.dir === 'n' || k.dir === 's'; x.fillStyle = 'rgba(205,185,140,.1)'; ca(k.r, -g / 2); x.strokeStyle = '#cdb98c'; x.lineWidth = 0.9 * u; tn(0.5); const n = Math.round((ns ? f - q : e - p) / 0.42); for (let i = 1; i < n; i++) { x.beginPath(); if (ns) { const v = Y(q + (f - q) * i / n); x.moveTo(X(p), v); x.lineTo(X(e), v); } else { const v = X(p + (e - p) * i / n); x.moveTo(v, Y(q)); x.lineTo(v, Y(f)); } x.stroke(); } tn(1);
    const fle = (v, t) => { const U = k.U || (ns ? f - q : e - p), m = wellXY(k, U * 0.52, v), A = wellXY(k, U * 0.3, v), B = wellXY(k, U * 0.74, v), an = Math.atan2(B[1] - A[1], B[0] - A[0]), r = Math.min(8.5 * u, s * 0.55); x.save(); x.translate(X(m[0]), Y(m[1])); x.fillStyle = '#101211'; x.beginPath(); x.arc(0, 0, r * 1.35, 0, 7); x.fill(); x.strokeStyle = x.fillStyle = '#cdb98c'; x.lineWidth = 1.2 * u; x.stroke(); void an; x.beginPath(); const y = t ? -1 : 1; x.moveTo(0, r * 0.72 * y); x.lineTo(r * 0.72, -r * 0.42 * y); x.lineTo(-r * 0.72, -r * 0.42 * y); x.closePath(); x.fill(); x.restore(); }; if (k.up) fle(0.75, 1); if (k.dn) fle(-0.75, 0); }
  // paredes, huecos y puertas
  for (const q of ventanas(O, W, F)) { const h = q[2] - q[0] > q[3] - q[1]; x.fillStyle = '#15191a'; const P = h ? [X(q[0]), Y((q[1] + q[3]) / 2) - g * 0.8, (q[2] - q[0]) * s, g * 1.6] : [X((q[0] + q[2]) / 2) - g * 0.8, Y(q[1]), g * 1.6, (q[3] - q[1]) * s]; x.fillRect(...P); x.strokeStyle = '#86b4cb'; x.lineWidth = 1.1 * u; x.strokeRect(P[0], P[1], P[2], P[3]); }
  for (const D9 of O.doors) { if (D9.fl !== F.lv) continue; const q = D9.rect, h = D9.o === 'h', m = [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2], w = D9.w; x.fillStyle = '#1d2120'; if (h) x.fillRect(X(m[0] - w / 2), Y(m[1]) - g * 0.95, w * s, g * 1.9); else x.fillRect(X(m[0]) - g * 0.95, Y(m[1] - w / 2), g * 1.9, w * s); if (D9.kind !== 'door') continue;
    const H = D9.hinge, sw = D9.swing || 1, met = D9.metal || D9.hp > 50; x.strokeStyle = met ? '#d6a341' : TI; x.lineWidth = (met ? 1.9 : 1.3) * u; tn(0.9); const a0 = h ? 0 : Math.PI / 2, a1 = a0 + sw * Math.PI / 2; x.beginPath(); x.moveTo(X(H[0]), Y(H[1])); x.lineTo(X(H[0] + Math.cos(a1) * w), Y(H[1] + Math.sin(a1) * w)); x.stroke(); tn(0.3); x.lineWidth = 0.8 * u; x.beginPath(); x.arc(X(H[0]), Y(H[1]), w * s, Math.min(a0, a1), Math.max(a0, a1)); x.stroke(); tn(1); }
  x.restore();
  if (o.lupa) for (const r of R) if (o.lupa(r)) { const [p, q, e, f] = r.r; x.save(); x.fillStyle = 'rgba(240,180,58,.13)'; ca(r.r, -g / 2); x.strokeStyle = '#f0b43a'; x.lineWidth = 1.5 * u; x.lineCap = 'round'; const k = Math.min(5 * u, (e - p) * s * 0.2, (f - q) * s * 0.2), cx = X(e) - k * 1.9 - 2 * u, cy = Y(q) + k * 1.7 + 2 * u; x.beginPath(); x.arc(cx, cy, k, 0, 7); x.moveTo(cx - k * 0.72, cy + k * 0.72); x.lineTo(cx - k * 1.6, cy + k * 1.6); x.stroke(); x.restore(); }
  if (o.nombres !== 0) { const key = [O.id, F.lv, s.toFixed(1), u.toFixed(2), o.unk ? 1 : 0].join(); let N = MEMO.get(key); if (!N) { N = nombres(x, R.filter((r) => !(o.unk && o.unk(r))), s, u); if (MEMO.size > 60) MEMO.clear(); MEMO.set(key, N); } x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; for (const n of N) { const cx = X((n.r.r[0] + n.r.r[2]) / 2), cy = Y((n.r.r[1] + n.r.r[3]) / 2), v = o.seen ? o.seen(n.r) : 1; if (n.wc) { aseo(x, cx, cy, Math.min(7.5 * u, s * 0.7), v ? 0.75 : 0.45); continue; }
      x.save(); x.translate(cx, cy); if (n.gir) x.rotate(-Math.PI / 2); const f = n.f * u; x.font = `${n.big ? 600 : 500} ${f}px ${HD}`; x.lineJoin = 'round'; x.strokeStyle = 'rgba(20,23,22,.9)'; x.lineWidth = 3.4 * u; x.fillStyle = v ? '#f6f3e8' : 'rgba(233,231,221,.82)'; n.L.forEach((t, i) => { const y = (i - (n.L.length - 1) / 2) * f * 1.08 + f * 0.04; x.strokeText(t, 0, y); x.fillText(t, 0, y); }); x.restore(); }
    if (o.unk) { x.fillStyle = TI; for (const r of R) if (o.unk(r)) { const f = Math.min(17 * u, (r.r[3] - r.r[1]) * s * 0.5); tn(0.4); x.font = `600 ${f}px ${HD}`; x.fillText('?', X((r.r[0] + r.r[2]) / 2), Y((r.r[1] + r.r[3]) / 2)); } tn(1); } x.restore(); }
}
// una gota: el símbolo de los baños
function aseo(x, X, Y, r, al) { x.save(); x.globalAlpha = al; x.translate(X, Y); x.fillStyle = '#86b4cb'; x.beginPath(); x.moveTo(0, -r); x.bezierCurveTo(r * 0.5, -r * 0.2, r * 0.72, r * 0.12, r * 0.72, r * 0.4); x.arc(0, r * 0.4, r * 0.72, 0, Math.PI); x.bezierCurveTo(-r * 0.72, r * 0.12, -r * 0.5, -r * 0.2, 0, -r); x.fill(); x.restore(); }
// los tramos de ventana de una planta, sacados de las celdas del mundo
const VEN = new WeakMap();
function ventanas(O, W, F) {
  let M = VEN.get(O); if (!M) VEN.set(O, (M = new Map())); let L = M.get(F.lv); if (L) return L; L = []; const ya = new Set(), E = 0.125, es = (i, j) => { const n = W.idx(i * E + E / 2, j * E + E / 2); return n >= 0 && (W.flag[n] & 1) === 1; }, [a, b, c, d] = F.foot.map((v) => Math.round(v / E));
  for (let j = b - 3; j < d + 3; j++) for (let i = a - 3; i < c + 3; i++) { const k = j * 65536 + i; if (ya.has(k) || !es(i, j)) continue; let x1 = i, y1 = j; while (es(x1 + 1, j)) x1++; while (es(i, y1 + 1)) y1++; for (let v = j; v <= y1; v++) for (let h = i; h <= x1; h++) ya.add(v * 65536 + h); L.push([i * E, j * E, (x1 + 1) * E, (y1 + 1) * E]); }
  M.set(F.lv, L); return L;
}
// la planta de arriba abajo, en pequeño: cada piso es una losa, y se ve en cuál está cada uno. L: [{ lv, n }] de abajo arriba
export const ordinal = (n) => n.replace(/ planta$/, '').replace(/^Planta /, '');
