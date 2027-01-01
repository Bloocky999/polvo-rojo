// Armas y cargadores en dibujo vectorial, a tamaño real: los trazados (gunArt.js) están calcados de fotografías de perfil y se miden en
// milímetros, así que una Glock al lado de un M4 mide lo que tiene que medir.
import { ART as GUN_ART, PAL } from './gunArt.js';
import { ITEM_ART } from './itemArt.js';
import { UNIT_ART } from './unitArt.js';
const ART = Object.assign({}, GUN_ART, ITEM_ART, UNIT_ART);
const ALIAS = { rpg: 'rpg7', pkm_t: 'pkm', m240_t: 'm240', mort60: 'm224', mag_stanag: 'stanag', mag_m14: 'm14m', mag_glock: 'g19m', mag_akm: 'akmm', mag_ak74: 'ak74m', mag_rpk45: 'rpkm', mag_svd: 'svdm', box_m249: 'm249box', box_pkm: 'pkmbox', mag_g36: 'g36m', mag_mp5: 'mp5m', mag_mp7: 'mp7m', mag_303: 'm303', mag_uzi: 'mp7m', mag_g17: 'g19m', mag_stac: 'g19m', mag_p320: 'g19m', mag_rev: 'revm' };
const BR = ['#927130', '#bd9849', '#dcbd74'];
// primer cartucho de cada cargador: [x, y, largo, grueso, giro]; asoma entre los labios
const ROUND = { stanag: [66, 6, 112, 19, -0.04], m14m: [84, 14, 138, 24, -0.13], g19m: [40, 4, 58, 19, -0.12], akmm: [54, 10, 108, 22, 0.1], ak74m: [66, 14, 112, 20, 0.22], rpkm: [70, 26, 108, 22, 0.62], svdm: [100, 10, 150, 24, 0.02] };
const art = (id) => ART[ALIAS[id] || id] || ART.m4, P = new Map();
const paths = (A) => { let L = P.get(A); if (!L) P.set(A, (L = A.L.map(([c, d]) => [typeof c === 'number' ? PAL[c] : c, new Path2D(d)]))); return L; };
export const hasArt = (id) => !!ART[ALIAS[id] || id];
// medidas reales en milímetros
export const sizeOf = (id) => { const A = art(id); return [A.w / 2, A.h / 2]; };
// dibuja la pieza centrada en W×H. o.px: píxeles por milímetro (si no cabe, se ajusta); o.band: color de la banda del AT4;
// o.round: [vaina, bala, punta] del primer cartucho; o.tip, o.cas: cuatro tonos, de oscuro a claro, para la punta y la vaina de los cartuchos sueltos
export function drawGunVector(x, id, W, H, pad = 0.04, o = {}) {
  const A = art(id), key = ALIAS[id] || id, R = o.round && ROUND[key], up = R ? 12 : 0, fit = Math.min((W * (1 - pad * 2)) / A.w, (H * (1 - pad * 2)) / (A.h + up)), k = o.px ? Math.min(fit, o.px / 2) : fit; x.save(); x.translate(W / 2 - (A.w * k) / 2, H / 2 - ((A.h - up) * k) / 2); x.scale(k, k);
  if (R) { const [cx, cy, l, d, a] = R; x.save(); x.translate(cx, cy - d * 0.2); x.rotate(a); const L = -l / 2, n = L + l * 0.68, y = -d / 2; x.fillStyle = o.round[0]; x.beginPath(); x.moveTo(L, y); x.lineTo(n - l * 0.1, y); x.lineTo(n, y + d * 0.2); x.lineTo(n, -y - d * 0.2); x.lineTo(n - l * 0.1, -y); x.lineTo(L, -y); x.fill(); x.fillStyle = 'rgba(255,240,200,.35)'; x.fillRect(L, y + d * 0.14, l * 0.58, d * 0.16); const b = (c, u) => { x.fillStyle = c; x.beginPath(); x.moveTo(n, y + d * 0.2); x.quadraticCurveTo(L + l * 0.88, y + d * 0.22, L + l, 0); x.quadraticCurveTo(L + l * 0.88, -y - d * 0.22, n, -y - d * 0.2); x.save(); x.clip(); x.fillRect(u, y, l, d); x.restore(); }; b(o.round[1], n); b(o.round[2], L + l * 0.86); x.restore(); }
  for (const [c, p] of paths(A)) { x.fillStyle = c[0] === '@' ? (c[1] === 't' ? o.tip : o.cas)?.[+c[2]] || '#8f9698' : o.band && BR.includes(c) ? o.band : c; x.fill(p, 'evenodd'); } x.restore();
}
