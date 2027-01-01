// Cómo es de verdad un sitio para el sonido: a qué distancia está cada pared, de qué está hecha, cuánto techo hay y cuántos huecos. De aquí salen
// la reverberación (js/audio/room.js), lo que ensordece un disparo a cubierto y por qué puerta le llega un ruido a la IA. Sin azar ni DOM.
import { fill } from '../sim/weapons.js';
import { SM, GM, SMP } from './materials.js';
import { F_WIN, F_DOOR } from './grid.js';
export const RAYS = 24, REACH = 45;
// lo que absorbe cada superficie en graves, medios y agudos (coeficientes de tablas de acústica de edificios)
const ABS = []; for (let i = 0; i < 31; i++) ABS[i] = [0.2, 0.2, 0.2];
Object.assign(ABS, { [SM.PLASTER]: [0.12, 0.06, 0.06], [SM.ADOBE]: [0.15, 0.22, 0.34], [SM.BLOCK]: [0.12, 0.09, 0.12], [SM.CONCRETE]: [0.02, 0.03, 0.05], [SM.BRICK]: [0.03, 0.05, 0.08], [SM.SHEET]: [0.3, 0.09, 0.05], [SM.ROOF]: [0.03, 0.05, 0.07], [SM.DOOR_WOOD]: [0.22, 0.09, 0.08], [SM.DOOR_METAL]: [0.18, 0.06, 0.05], [SM.SANDBAG]: [0.35, 0.65, 0.8], [SM.HESCO]: [0.35, 0.6, 0.75], [SM.TRUNK]: [0.2, 0.25, 0.3], [SM.WOOD]: [0.22, 0.1, 0.09], [SM.VEHICLE]: [0.25, 0.1, 0.07], [SM.ENGINE]: [0.2, 0.1, 0.08], [SM.STEEL]: [0.1, 0.05, 0.04], [SM.FABRIC]: [0.14, 0.5, 0.65], [SM.STONE]: [0.03, 0.05, 0.07], [SM.CARDBOARD]: [0.25, 0.35, 0.4], [SM.GLASS]: [0.3, 0.1, 0.04] });
const SOFT = [0.25, 0.5, 0.7], EARTH = [0.18, 0.35, 0.5], HARD = [0.02, 0.03, 0.05]; const floorAbs = (g) => (g === GM.SAND || g === GM.GRASS ? SOFT : g === GM.DIRT || g === GM.RUBBLE ? EARTH : HARD);
const roofedAt = (W, i) => W.hi[i] > W.lo[i] && W.hi[i] > 1.8 && W.top[i] > W.hi[i];
// 24 rayos alrededor. d: metros hasta la pared · m: material (0: hueco o campo abierto) · roof, h, area, V · rt: segundos que tarda en apagarse el
// sonido en tres bandas (Eyring) · rc: distancia a la que la sala suena tanto como el propio ruido · open: parte del contorno que son huecos
export function survey(W, x, y) {
  const S = W._rooms || (W._rooms = new Map()), key = Math.floor(x) * 20000 + Math.floor(y), c = S.get(key); if (c && c.v === W.airVersion) return c; if (S.size > 500) S.clear();
  const i0 = W.idx(x, y), roof = i0 >= 0 && roofedAt(W, i0), z = 1.5, d = new Array(RAYS), m = new Array(RAYS), hit = new Array(RAYS); let furn = 0;
  for (let k = 0; k < RAYS; k++) {
    const an = (k + 0.5) / RAYS * Math.PI * 2, ux = Math.cos(an), uy = Math.sin(an); let D = REACH, M = 0, low = 0;
    W.trace(x, y, x + ux * REACH, y + uy * REACH, (i, t) => { if (i === i0) return false; if (i < 0) { D = t * REACH; return true; } const q = W.solidAt(i, z); if (q && SMP[q].tl < 0.6 || q === SM.GLASS) { D = t * REACH; M = q; return true; } if (W.flag[i] & (F_WIN | F_DOOR) || (W.top[i] > z && roofedAt(W, i) !== roof)) { D = Math.max(0.3, t * REACH); return true; } if (roof && !low && t * REACH > 0.4 && W.solidAt(i, 0.5)) low = 1; return false; });
    d[k] = Math.max(0.25, D); m[k] = M; hit[k] = [x + ux * d[k], y + uy * d[k]]; furn += low / RAYS;
  }
  const da = Math.PI * 2 / RAYS; let area = 0, per = 0, open = 0; for (let k = 0; k < RAYS; k++) { area += d[k] * d[k] * da / 2; per += d[k] * da * 1.2; if (!m[k]) open += d[k] * da * 1.2; }
  const h = roof ? Math.max(2, W.hi[i0]) : 3.4, V = area * h, fl = floorAbs(W.groundAt(x, y)), Q = per * h + 2 * area, rt = [0, 1, 2].map((b) => {
    let A = area * (fl[b] + 0.05) + area * (roof ? (W.smat[i0] === SM.SHEET ? ABS[SM.SHEET][b] : ABS[SM.ROOF][b]) : 1) + area * furn * [0.1, 0.3, 0.45][b]; for (let k = 0; k < RAYS; k++) A += d[k] * da * 1.2 * h * (m[k] ? ABS[m[k]][b] : 1); A = Math.min(A, Q * 0.98);
    const t = 0.161 * V / (-Q * Math.log(1 - A / Q)); return Math.min(4, 1 / (1 / Math.max(0.12, t) + [0, 0.05, 0.6][b])); });
  const r = { v: W.airVersion, x, y, roof, d, m, hit, area, h, V, rt, open: open / per, furn, abs: m.map((q) => (q ? ABS[q] : null)), rc: 0.057 * Math.sqrt(V / Math.max(0.12, rt[1])) }; S.set(key, r); return r;
}
// cuánto se parecen dos sitios: 0, iguales; por encima de 0,3 ya se nota la diferencia
export function unlike(a, b) { if (a === b) return 0; if (a.roof !== b.roof) return 9; let s = 0; for (let k = 0; k < RAYS; k++) s += Math.min(1, Math.abs(Math.log(a.d[k] / b.d[k]))); return s / RAYS * 0.7 + Math.abs(Math.log(a.rt[1] / b.rt[1])) * 0.8; }
// Lo que ensordece un disparo a quien está a d metros, de 0 a 1: en un cuarto pequeño mucho, al aire libre casi nada, y con supresor una fracción
const CAL = fill({ fn303: 0, g19: 0.045, m4: 0.08, m249: 0.085, ak74: 0.085, akm: 0.095, mk14: 0.1, svd: 0.1, pkm: 0.1, m240: 0.1, m1014: 0.12, dshk: 0.2, m2: 0.2 });
export function deafDose(W, x, y, w, sil, d) { if (d > 12) return 0; const S = survey(W, x, y), q = S.roof ? Math.pow(Math.min(1, Math.max(0.12, 45 / S.V)), 0.5) : 0.06; return (CAL[w] ?? 0.08) * (sil ? 0.1 : 1) * q * (1 - d / 12); }
// lo que queda de esa sordera ahora mismo: se pasa en unos segundos si ha sido un tiro, en medio minuto si ha sido un cargador
export const deafNow = (a, t) => (a.deaf ? Math.max(0, a.deaf - (t - a.deafT) * 0.035) : 0);
export function deafen(a, k, t) { if (k > 0.002) { a.deaf = Math.min(1, deafNow(a, t) + k); a.deafT = t; } }
// ---------- por dónde sale un ruido de donde ha nacido: distancias por el aire desde la fuente, hasta 20 m ----------
const R = 20, N = R * 8 + 1; let Qx = null;
class Leak {
  constructor(W, x, y) { this.W = W; this.x = x; this.y = y; this.ox = Math.floor(x * 4) - R * 4; this.oy = Math.floor(y * 4) - R * 4; this.flood(); }
  flood() {
    const W = this.W, air = W.air, D = new Float32Array(N * N).fill(1e9), P = new Int32Array(N * N).fill(-1); if (!Qx) Qx = [new Int32Array(N * N), new Int32Array(N * N)]; let A = Qx[0], B = Qx[1], na = 0, nb = 0; const s = R * 4 * N + R * 4; D[s] = 0; A[na++] = s; const ok = (n) => { const q = W.nat(this.ox + n % N, this.oy + ((n / N) | 0)); return q >= 0 && air[q]; };
    // por capas de 25 cm: basta para saber el hueco y la distancia aproximada
    for (let l = 1; na; l++) { nb = 0; for (let k = 0; k < na; k++) { const n = A[k], cx = n % N, cy = (n / N) | 0; for (let q = 0; q < 4; q++) { const X = cx + (q === 0) - (q === 1), Y = cy + (q === 2) - (q === 3); if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const m = Y * N + X; if (D[m] < 1e8 || !ok(m)) continue; D[m] = l * 0.25; P[m] = n; B[nb++] = m; } } const t = A; A = B; B = t; na = nb; }
    this.D = D; this.P = P;
  }
  // desde (ax, ay): largo del camino por el aire y último hueco que se ve desde ahí. null si no hay camino (todo cerrado)
  to(ax, ay) { const M = this.memo || (this.memo = new Map()), k = Math.round(ax) * 20000 + Math.round(ay); let q = M.get(k); if (q === undefined) M.set(k, (q = this.way(ax, ay))); return q; }
  way(ax, ay) {
    const d = Math.hypot(ax - this.x, ay - this.y), k = d > R - 1 ? (R - 1) / d : 1, tx = this.x + (ax - this.x) * k, ty = this.y + (ay - this.y) * k; let best = -1, bd = 1e9; const cx = Math.floor(tx * 4) - this.ox, cy = Math.floor(ty * 4) - this.oy, r = k < 1 ? 12 : 2;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = cx + i, Y = cy + j; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const v = this.D[Y * N + X] + Math.hypot(i, j) * 0.25; if (v < bd) { bd = v; best = Y * N + X; } } if (best < 0) return null;
    const W = this.W; let px = this.x, py = this.y, n = best, s = 0, seen = false; while (n >= 0 && s++ < 1200) { const x = (n % N + this.ox + 0.5) / 4, y = (((n / N) | 0) + this.oy + 0.5) / 4; if (s % 2 || this.P[n] < 0) { if (W.losHard(ax, ay, 1.5, x, y, 1.5)) { px = x; py = y; seen = true; } else if (seen) break; } n = this.P[n]; }
    if (!seen) return null; return { len: Math.max(d, this.D[best] * 0.88 + (k < 1 ? d - R + 1 : 0)), x: px, y: py };
  }
}
// el mismo ruido lo oyen varios: se calcula una vez por sitio y se guarda un momento
export function leak(W, x, y) { const L = W._leaks || (W._leaks = []), v = W.airVersion; for (const l of L) if (l.v === v && Math.abs(l.x - x) < 0.8 && Math.abs(l.y - y) < 0.8) return l; const l = new Leak(W, x, y); l.v = v; L.unshift(l); if (L.length > 6) L.pop(); return l; }
