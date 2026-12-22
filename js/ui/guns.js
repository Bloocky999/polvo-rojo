// Armas y cargadores en dibujo vectorial, a tamaño real: los trazados (gunArt.js) están calcados de fotografías de perfil y se miden en
// milímetros, así que una Glock al lado de un M4 mide lo que tiene que medir. Las cajas de cinta y la granada de 40 mm van dibujadas aquí.
import { ART, PAL } from './gunArt.js';
const ALIAS = { rpg: 'rpg7', pkm_t: 'pkm', mag_stanag: 'stanag', mag_m14: 'm14m', mag_glock: 'g19m', mag_akm: 'akmm', mag_ak74: 'ak74m', mag_rpk45: 'rpkm', mag_svd: 'svdm' };
const OD = ['#535a38', '#727950', '#949a6c', '#262b18'], BR = ['#927130', '#bd9849', '#dcbd74'];
// cinta que asoma de la caja: cartuchos de pie, con sus eslabones
const belt = (x, y, n, p, h) => { const L = []; for (let i = 0; i < n; i++) { const X = x + i * p; L.push([BR[1], `M${X} ${y}h${p - 5}v${h * 0.62}h${5 - p}z`], [BR[2], `M${X + 2} ${y}h4v${h * 0.62}h-4z`], ['#b8693c', `M${X + 1} ${y}q${(p - 5) / 2 - 1} ${-h * 0.62} ${p - 7} 0z`], ['#24282b', `M${X - 2} ${y + h * 0.3}h${p - 1}v7h${1 - p}z`]); } return L; };
const HAND = {
  // caja de 200 para la M249: 185 × 130 mm, tapa con pestillo y nervios
  box_m249: { w: 370, h: 330, L: [...belt(40, 52, 11, 24, 62), [OD[0], 'M14 84h342q14 0 14 14v208q0 24-24 24H24q-24 0-24-24V98q0-14 14-14z'], [OD[1], 'M10 98h350v44H10zM26 160h318v142q0 10-10 10H36q-10 0-10-10z'], [OD[2], 'M10 98h350v9H10zM26 160h318v7H26z'], [OD[3], 'M0 144h370v6H0zM60 178h12v118H60zM128 178h12v118h-12zM230 178h12v118h-12zM298 178h12v118h-12z'], [OD[0], 'M158 128h54v52h-54z'], [OD[2], 'M158 128h54v7h-54z']] },
  // caja de 100 para la PKM: chapa pintada, 165 × 130 mm, con asa
  box_pkm: { w: 330, h: 330, L: [...belt(30, 52, 9, 27, 62), ['#24282b', 'M118 84q0-26 22-26h54q22 0 22 26h-12q0-14-12-14h-50q-12 0-12 14z'], [OD[0], 'M8 84h314q8 0 8 8v230q0 8-8 8H8q-8 0-8-8V92q0-8 8-8z'], [OD[1], 'M8 92h314v36H8zM16 140h298v176H16z'], [OD[2], 'M8 92h314v8H8zM16 140h298v6H16z'], [OD[3], 'M0 130h330v5H0zM16 222h298v6H16zM40 128h30v26H40zM260 128h30v26h-30z']] },
  // granada de 40 mm (M433): 103 mm de alto
  gl40: { w: 88, h: 206, L: [['#4d5458', 'M4 100h80v92q0 4 4 4v10H0v-10q4 0 4-4z'], ['#8f9698', 'M14 104h22v88H14z'], ['#d3d5cf', 'M18 104h6v88h-6z'], ['#24282b', 'M4 186h80v5H4z'], ['#bd9849', 'M6 100V62q2-44 24-58h28q22 14 24 58v38z'], ['#dcbd74', 'M16 98V62q2-38 18-52h8q-12 20-12 52v36z'], [OD[0], 'M5 74h78v26H5z'], [OD[1], 'M14 74h18v26H14z']] },
};
// primer cartucho de cada cargador: [x, y, largo, grueso, giro]; asoma entre los labios
const ROUND = { stanag: [66, 6, 112, 19, -0.04], m14m: [84, 14, 138, 24, -0.13], g19m: [40, 4, 58, 19, -0.12], akmm: [54, 10, 108, 22, 0.1], ak74m: [66, 14, 112, 20, 0.22], rpkm: [70, 26, 108, 22, 0.62], svdm: [100, 10, 150, 24, 0.02] };
const art = (id) => HAND[id] || ART[ALIAS[id] || id] || ART.m4, P = new Map();
const paths = (A) => { let L = P.get(A); if (!L) P.set(A, (L = A.L.map(([c, d]) => [typeof c === 'number' ? PAL[c] : c, new Path2D(d)]))); return L; };
// medidas reales en milímetros
export const sizeOf = (id) => { const A = art(id); return [A.w / 2, A.h / 2]; };
// dibuja la pieza centrada en W×H. o.px: píxeles por milímetro (si no cabe, se ajusta); o.band: color de la banda del AT4;
// o.round: [vaina, bala, punta] del primer cartucho
export function drawGunVector(x, id, W, H, pad = 0.04, o = {}) {
  const A = art(id), key = ALIAS[id] || id, R = o.round && ROUND[key], up = R ? 12 : 0, fit = Math.min((W * (1 - pad * 2)) / A.w, (H * (1 - pad * 2)) / (A.h + up)), k = o.px ? Math.min(fit, o.px / 2) : fit; x.save(); x.translate(W / 2 - (A.w * k) / 2, H / 2 - ((A.h - up) * k) / 2); x.scale(k, k);
  if (R) { const [cx, cy, l, d, a] = R; x.save(); x.translate(cx, cy - d * 0.2); x.rotate(a); const L = -l / 2, n = L + l * 0.68, y = -d / 2; x.fillStyle = o.round[0]; x.beginPath(); x.moveTo(L, y); x.lineTo(n - l * 0.1, y); x.lineTo(n, y + d * 0.2); x.lineTo(n, -y - d * 0.2); x.lineTo(n - l * 0.1, -y); x.lineTo(L, -y); x.fill(); x.fillStyle = 'rgba(255,240,200,.35)'; x.fillRect(L, y + d * 0.14, l * 0.58, d * 0.16); const b = (c, u) => { x.fillStyle = c; x.beginPath(); x.moveTo(n, y + d * 0.2); x.quadraticCurveTo(L + l * 0.88, y + d * 0.22, L + l, 0); x.quadraticCurveTo(L + l * 0.88, -y - d * 0.22, n, -y - d * 0.2); x.save(); x.clip(); x.fillRect(u, y, l, d); x.restore(); }; b(o.round[1], n); b(o.round[2], L + l * 0.86); x.restore(); }
  for (const [c, p] of paths(A)) { x.fillStyle = o.band && BR.includes(c) ? o.band : c; x.fill(p, 'evenodd'); } x.restore();
}
