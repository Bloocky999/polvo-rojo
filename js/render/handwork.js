// Manos con prisa y manos torpes: la recarga de emergencia, los cinco fallos y comprobar el cargador. Mismas coordenadas y mismas piezas que
// render/reload.js. Un fallo congela la recarga en su instante (sim/mags.js) y juega su propia película, de 0 a 1, encima de esa postura.
import { reloadPose, kf, FAMILY, BELT, boltHand } from './reload.js';
const S0 = Math.sin, PI = Math.PI, knock = (u, a, w) => { const q = (u - a) / w; return q < 0 || q > 1 ? 0 : S0(q * PI) * (1 - q); }, plus = (p, d) => [p[0] + d[0], p[1] + d[1]];
const seat = (G) => [G.mag ? G.mag[0] + 3 : 30, G.mag ? -G.mag[1] - 2 : -4];
// de emergencia: un golpe de muñeca escupe el cargador mientras la izquierda ya va a por el otro; entra de un manotazo y se encara sin mirar
function rush(id, t, empty, G, pouch) {
  const fam = FAMILY[id], S = G.sup, H = G.grip, mw = seat(G), o = { top: empty && fam !== 'ak' && t > 0.75 && t < 0.94, l: S, r: H, dx: 0, dy: 0, rot: 0, mag: { on: true, x: 0, y: 0, r: 0 }, cover: 0, belt: 1, bolt: 0, slide: 0, shell: null }, hold = (p, r) => (o.mag = { on: true, x: p[0] - mw[0], y: p[1], r }), none = () => (o.mag = { on: false, x: 0, y: 0, r: 0 });
  if (fam === 'pist') {
    const w = [28, -6]; o.rot = kf(t, [[0, 0], [0.07, -0.55], [0.14, 0.2], [0.3, -0.3], [0.62, -0.36], [0.8, -0.1], [1, 0]]); o.dx = kf(t, [[0, 0], [0.1, -6], [0.68, -6], [1, 0]]); o.l = kf(t, [[0, S], [0.18, pouch], [0.28, pouch], [0.5, [w[0] - 2, w[1] - 7]], [0.585, w], [0.65, plus(w, [0, 2])], ...(empty ? [[0.78, [27, -4]], [0.85, [23, -5]]] : []), [1, S]]);
    if (t < 0.08) none(); else if (t < 0.17) o.mag = { on: true, x: (t - 0.08) * 60, y: -(t - 0.08) * 170, r: -(t - 0.08) * 16 }; else if (t < 0.28 || t >= 0.6) none(); else o.mag = { on: true, x: o.l[0] - w[0], y: o.l[1] - w[1], r: -0.2 }; o.slide = empty ? kf(t, [[0, 3.4], [0.84, 3.4], [0.87, 0]]) : 0; return o;
  }
  const ak = fam === 'ak', down = ak ? [mw[0] + 6, mw[1] - 8] : [mw[0] - 4, mw[1] - 10], r0 = ak ? 0.75 : -0.5; o.rot = kf(t, [[0, 0], [0.06, 0.4], [0.13, -0.3], [0.26, 0.08], [0.6, 0.13], [0.76, empty ? 0.06 : 0.02], [1, 0]]) + knock(t, 0.595, 0.1) * 0.13; o.dx = kf(t, [[0, 0], [0.12, -6], [0.6, -6], [0.8, -1], [1, 0]]) + knock(t, 0.595, 0.09) * 2.4; o.dy = kf(t, [[0, 0], [0.1, -2], [0.62, -1.5], [0.9, 0]]);
  o.mag.y = kf(t, [[0, 0], [0.07, mw[1]], [0.64, mw[1]], [0.8, 0]]); o.l = kf(t, [[0, S], [0.18, pouch], [0.28, pouch], [0.47, down], [0.58, mw], [0.6, plus(mw, [0, -3])], [0.65, plus(mw, [0, -6])], ...(empty && !ak ? [[0.8, [mw[0] + 3, -4.5]], [0.88, [mw[0] + 3, -3]], [1, S]] : [[0.82, S]])]);
  if (t > 0.09 && t < 0.2) { const u = t - 0.09; o.mag = { on: true, x: (ak ? 130 : -40) * u, y: mw[1] - 260 * u, r: (ak ? 17 : -11) * u }; } else if (t >= 0.2 && t < 0.28) none(); else if (t >= 0.28 && t < 0.58) hold(o.l, kf(t, [[0.28, r0], [0.5, r0 * 0.7], [0.58, 0]]));
  if (empty && ak) { const hd = boltHand(id, G), bk = [hd[0] - 10, hd[1] + 1]; o.r = kf(t, [[0, H], [0.68, H], [0.79, hd], [0.85, bk], [0.88, bk], [1, H]]); o.bolt = kf(t, [[0, 0], [0.79, 0], [0.85, 10], [0.87, 10], [0.885, 0]]); } else o.bolt = empty ? kf(t, [[0, 5], [0.86, 5], [0.88, 0]]) : 0; return o;
}
// los fallos. o: la postura congelada · u: avance · look: cuánto baja la cabeza a mirar qué pasa · tw: giro del tronco
function slip(o, id, k, u, G, pouch) {
  const fam = FAMILY[id], mw = seat(G), l = o.l, r = o.r, B = BELT[id], back = () => kf(u, [[0, l], [1, l]]); o.look = Math.min(1, u * 6) * Math.min(1, (1 - u) * 5); o.tw = 0;
  if (k === 1 && fam === 'shell') { o.shell = u < 0.14 || u > 0.7 ? [l[0] + 4, l[1]] : null; o.l = kf(u, [[0, l], [0.14, plus(l, [2, -2])], [0.26, plus(l, [6, -9])], [0.36, plus(l, [2, -5])], [0.56, pouch], [0.68, pouch], [1, l]]); o.rot -= knock(u, 0.12, 0.2) * 0.08; return o; }
  if (k === 1) { // se le escurre: dos manotazos al aire detrás de él y vuelta a la bolsa a por otro
    o.l = kf(u, [[0, l], [0.13, plus(l, [2, -2])], [0.22, plus(l, [9, -9])], [0.29, plus(l, [4, -5])], [0.37, plus(l, [11, -12])], [0.44, plus(l, [5, -6])], [0.6, pouch], [0.7, pouch], [1, l]]); if (u < 0.15 || u > 0.7) { const m = o.mag; o.mag = { on: true, x: m.x + o.l[0] - l[0], y: m.y + o.l[1] - l[1], r: (m.r || 0) + (u < 0.15 ? -u * 4 : (u - 1) * 1.2) }; } else o.mag = { on: false, x: 0, y: 0, r: 0 };
    o.rot -= knock(u, 0.15, 0.25) * 0.14; o.dy -= S0(Math.min(1, u * 2) * PI) * 1.4; o.tw = -S0(Math.min(1, u * 1.6) * PI) * 0.12;
  } else if (k === 2 && fam === 'belt') { // la cinta se le resbala de la bandeja y hay que volver a tenderla
    o.belt = kf(u, [[0, o.belt], [0.16, 0.55], [0.3, 0.12], [0.55, 0.12], [0.85, 1], [1, o.belt]]); o.l = kf(u, [[0, l], [0.16, plus(l, [1, 3 * B.side])], [0.34, plus(l, [-2, 13 * B.side])], [0.5, plus(l, [-1, 12 * B.side])], [0.8, plus(l, [0, -1.5 * B.side])], [1, l]]); o.dx += knock(u, 0.8, 0.12);
  } else if (k === 2) { // pega en el borde, lo aparta, pega en el otro, y a la tercera
    const d = kf(u, [[0, [0, 0]], [0.18, [4, 1.5]], [0.32, [6, -7]], [0.48, [-4, 1]], [0.63, [-5, -8]], [0.82, [0, -5]], [1, [0, 0]]]), m = o.mag; o.l = plus(l, d); if (m.on) o.mag = { on: true, x: m.x + d[0], y: m.y + d[1] + 4 * S0(u * PI), r: (m.r || 0) - kf(u, [[0, 0], [0.18, 0.34], [0.32, 0.2], [0.48, -0.36], [0.63, -0.15], [1, 0]]) }; const q = knock(u, 0.17, 0.12) + knock(u, 0.47, 0.12); o.rot -= q * 0.1; o.dx += q * 2.2; o.dy += q * 1.4;
  } else if (k === 3) { // suelta la mano, el cargador se descuelga, lo caza por debajo y lo clava de un palmetazo
    const y = kf(u, [[0, 0], [0.2, 0], [0.34, 6], [0.5, 7.5], [0.61, 0], [0.76, 0], [0.82, 1.2], [0.9, 0]]); if (o.mag.on || fam === 'pist') o.mag = { on: u > 0.18 || o.mag.on, x: o.mag.x + y * 0.25, y: o.mag.y - y, r: -y * 0.035 }; o.l = kf(u, [[0, l], [0.2, plus(l, [9, 3])], [0.32, plus(l, [7, -2])], [0.5, plus(mw, [0, -14])], [0.6, plus(mw, [0, -3])], [0.68, plus(mw, [0, -7])], [0.82, plus(mw, [0, -2])], [1, l]]); o.dy += knock(u, 0.6, 0.12) * 3; o.rot += knock(u, 0.6, 0.14) * 0.13;
  } else if (k === 4 && (fam === 'ak' || fam === 'belt')) { // la derecha tira del cerrojo a medias, se le escapa y sale despedida hacia atrás
    const L = fam === 'belt' ? B.lever[2] : 10, hd = fam === 'belt' ? [B.lever[0], B.lever[1] + 1] : boltHand(id, G); o.bolt = kf(u, [[0, o.bolt], [0.24, L * 0.55], [0.27, L * 0.55], [0.31, 0], [1, o.bolt]]); o.r = kf(u, [[0, r], [0.24, plus(hd, [-L * 0.55, 1])], [0.33, plus(hd, [-L - 9, 6])], [0.5, plus(hd, [-L - 3, 5])], [0.74, plus(hd, [2, 2])], [1, r]]); o.dx -= knock(u, 0.3, 0.16) * 2.6; o.rot += knock(u, 0.3, 0.2) * 0.12;
  } else if (k === 4) { // el pulgar resbala en la aleta (o en la corredera), se pasa de largo y vuelve a buscarla
    o.l = kf(u, [[0, l], [0.2, plus(l, [-2, -3])], [0.27, plus(l, [2, 0.5])], [0.36, plus(l, [11, -1.5])], [0.54, plus(l, [3, -6])], [0.68, plus(l, [0, -4])], [0.76, plus(l, [1, 1])], [1, l]]); if (fam === 'pist') o.slide = kf(u, [[0, o.slide], [0.24, o.slide + 1.6], [0.3, o.slide], [1, o.slide]]); const q = knock(u, 0.26, 0.14) + knock(u, 0.75, 0.12) * 0.6; o.dx += q * 2; o.rot += q * 0.14;
  } else if (k === 5) { // tres tirones a la bolsa, el último con todo el cuerpo
    const j = Math.pow(Math.abs(S0(Math.min(0.86, u) / 0.86 * PI * 3)), 0.7) * (0.6 + u * 0.9), f = u > 0.86 ? (1 - u) / 0.14 : 0; o.l = plus(back(), [j * 4.6 + f * 5, -j * 2.6 - f * 3]); o.tw = -j * 0.09; o.rot += j * 0.06; o.dy -= j * 0.8; o.look *= 1.25;
  }
  return o;
}
export function gunWork(id, t, empty, G, pouch, fast, fum) { const f = FAMILY[id], o = fast && (f === 'ar' || f === 'ak' || f === 'pist') ? rush(id, t, empty, G, pouch) : reloadPose(id, t, empty, G, pouch); return fum ? slip(o, id, fum.k, Math.max(0, Math.min(1, fum.u)), G, pouch) : o; }
// comprobar: ladea el arma, saca el cargador hasta la mitad, lo mira y lo sopesa con un par de botecitos, y lo empuja de vuelta. Con cinta, levanta
// la caja con la palma; con la escopeta, mete el pulgar en la teja
export function checkPose(id, t, G) {
  const fam = FAMILY[id], S = G.sup, mw = seat(G), o = { l: S, r: G.grip, dx: 0, dy: 0, rot: 0, mag: { on: true, x: 0, y: 0, r: 0 }, cover: 0, belt: 1, bolt: 0, slide: 0, shell: null }, w = Math.max(0, Math.min(1, t / 0.16)) * Math.max(0, Math.min(1, (1 - t) / 0.16)), e = w * w * (3 - 2 * w), bob = t > 0.38 && t < 0.68 ? Math.abs(S0((t - 0.38) / 0.3 * PI * 2)) : 0; o.look = e;
  if (fam === 'belt') { const B = BELT[id], p = [B.box[0] + B.box[2] / 2, B.hold ?? B.side * (B.box[1] + B.box[3] + 1)], sg = Math.sign(p[1]); o.rot = 0.08 * e; o.l = kf(t, [[0, S], [0.22, p], [0.78, p], [1, S]]); o.l[1] -= bob * 2.2 * sg; o.mag.y = -bob * 1.8 * sg; o.mag.r = bob * 0.06 * sg; return o; }
  if (fam === 'shell') { const p = [44, -4.5]; o.rot = 0.15 * e; o.dy = -1.5 * e; o.l = kf(t, [[0, S], [0.22, p], [0.42, [p[0] + 3.5, p[1] + 1.5]], [0.56, p], [0.68, [p[0] + 3.5, p[1] + 1.5]], [0.8, p], [1, S]]); return o; }
  if (fam === 'pist') { o.rot = -0.3 * e; o.dx = -8 * e; o.l = kf(t, [[0, S], [0.2, [28, -6]], [0.34, [27, -14]], [0.68, [27, -14]], [0.8, [28, -6]], [1, S]]); o.l[1] -= bob * 1.4; o.mag = { on: t > 0.2 && t < 0.8, x: o.l[0] - 28, y: o.l[1] + 8.5, r: -0.1 }; return o; }
  const ak = fam === 'ak', out = ak ? [mw[0] + 4, mw[1] - 7] : [mw[0] - 1, mw[1] - 9]; o.rot = 0.16 * e; o.dx = -5 * e; o.dy = -2 * e; o.l = kf(t, [[0, S], [0.18, mw], [0.24, mw], [0.36, out], [0.68, out], [0.78, mw], [0.82, mw], [1, S]]); o.l[1] -= bob * 1.6;
  const y = kf(t, [[0, 0], [0.14, mw[1]], [0.86, mw[1]], [1, 0]]); o.mag = t > 0.22 && t < 0.79 ? { on: true, x: o.l[0] - mw[0], y: o.l[1] + 5.5 * kf(t, [[0.22, 0], [0.36, 1], [0.68, 1], [0.78, 0]]), r: (ak ? 0.6 : -0.16) * kf(t, [[0.22, 0], [0.36, 1], [0.68, 1], [0.78, 0]]) } : { on: true, x: 0, y, r: 0 }; return o;
}
