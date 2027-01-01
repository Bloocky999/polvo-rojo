import { drawGunVector, hasArt } from './guns.js';
import { drawBuilt, fitKey } from './parts.js';
import { AMMO_DEF, CAL } from '../sim/weapons.js';
// Iconos del inventario. Todo sale de dibujos vectoriales a tamaño real, en milímetros y con los mismos tonos planos: las armas y los cargadores
// (gunArt.js) y el resto de los objetos (itemArt.js). Aquí se decide qué dibujo toca, a qué escala y con qué color de punta.

// ---------------------------------------------------------------- colores
const BRASS = '#c9a04a', COPPER = '#b8683a';
const CASE = { ps: '#7a7652', bp: '#7a7652', t45: '#7a7652', n7n6: '#7a7652', n7n22: '#7a7652', lps: '#7a7652', b32: '#7a7652', t46: '#7a7652' };
const TIP = { m855: '#4f7d3a', m995: '#111111', m856: '#d0521f', m80: COPPER, m993: '#111111', m62: '#d0521f', ps: COPPER, bp: '#111111', t45: '#4f7d3a', n7n6: COPPER, n7n22: '#b02a2a', lps: '#b9b9b0', b32: '#111111', t46: '#4f7d3a', fmj9: COPPER, ss46: '#111111', jhp357: '#9a9a92', jhp9: '#9a5a30', buck: '#b02a2a', slug: '#3a6a9a', bean: '#d07a2c' };
const caseOf = (a) => CASE[a] || BRASS, tipOf = (a) => TIP[a] || COPPER;
// ---------------------------------------------------------------- armas: dibujo vectorial (ui/guns.js)
const TUBEBAND = { at4heat: ['#d9a93a', 'HEAT'], at4hedp: ['#c4502e', 'HEDP'], at4cs: ['#6fa3c8', 'CS AST'] }; let TUBE = 'at4heat';
export function drawGunIcon(x, id, W, H, pad = 0.03, px) { drawGunVector(x, id, W, H, pad, { px, band: id === 'at4' && TUBEBAND[TUBE][0] }); }
// milímetros por casilla. El equipo puesto y los cargadores comparten escala; las armas largas guardadas en una rejilla, la suya
export const MMC = 140, MMG = 252; const VMAG = new Set(['mag_stanag', 'mag_m14', 'mag_glock', 'mag_akm', 'mag_ak74', 'mag_rpk45', 'mag_svd', 'box_m249', 'box_pkm', 'gl40', 'pg7v', 'mag_g36', 'mag_mp5', 'mag_mp7', 'mag_303', 'mag_uzi', 'mag_g17', 'mag_stac', 'mag_p320', 'mag_rev']);

// cuatro tonos planos de un color, para teñir puntas y vainas como el resto de los dibujos
const tones = (h) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255]; return [0.4, 0.74, 0.98, 1.24].map((k, i) => '#' + c.map((v) => Math.min(255, Math.round(v * k + i * 5)).toString(16).padStart(2, '0')).join('')); };
// objetos con dibujo propio (itemArt.js, modelados con sus medidas): granadas, medicinas, casco, chaleco y mochilas
const OWN = new Set(['frag', 'stun', 'claymore', 'bandage', 'tourniquet', 'hemostatic', 'splint', 'painkiller', 'ifak', 'surgical', 'plasma', 'helmet', 'armor', 'pack_assault', 'pack_med', 'pack_mg', 'pack_ammo', 'pack_at', 'cuna', 'ariete', 'c2', 'taser', 'camara', 'cs', 'pimienta', 'mascara']), SMALL = 108;
// dibuja el icono de un objeto en W×H (rotado si va girado en la rejilla)
export function drawItem(x, it, W, H, px) {
  const d = it.def; x.clearRect(0, 0, W, H); x.save();
  if (it.rot) { x.translate(W, 0); x.rotate(Math.PI / 2); [W, H] = [H, W]; }
  const U = Math.min(W / d.w, H / d.h), pg = px || U / MMG;
  if (d.gun === 'at4' || d.id === 'at4t') { TUBE = (it.gun && it.gun.ammo) || it.ammo || 'at4heat'; if (it.gun && !it.gun.chamber) x.globalAlpha = 0.45; drawGunIcon(x, 'at4', W, H, 0.03, pg); TUBE = 'at4heat'; x.restore(); return; }
  if (it.gun && fitKey(it.gun)) { drawBuilt(x, d.gun, it.gun, W, H, 0.03, pg); x.restore(); return; }
  if (d.kind === 'weapon' || d.kind === 'heavy') { drawGunIcon(x, d.gun || d.id, W, H, 0.03, pg); x.restore(); return; }
  if (VMAG.has(d.id)) { const a = it.ammo || AMMO_DEF[CAL[d.magType]]; drawGunVector(x, d.id, W, H, 0.03, { px: px || U / MMC, round: d.cap > 1 && it.count !== 0 && [caseOf(a), COPPER, tipOf(a)] }); x.restore(); return; }
  if (d.kind === 'ammo') { const sg = d.cal === '12g'; drawGunVector(x, sg ? 'ammo12' : d.cal === '9' || d.cal === '46' || d.cal === '357' ? 'ammo9' : 'ammo', W, H, 0.05, { px: px || U / SMALL * 0.86, tip: tones(sg ? (d.ammo === 'slug' ? '#3a6a9a' : d.ammo === 'bean' ? '#d07a2c' : '#b02a2a') : tipOf(d.ammo) === '#111111' ? '#2b2b2d' : tipOf(d.ammo)), cas: tones(caseOf(d.ammo)) }); x.restore(); return; }
  const id = OWN.has(d.id) ? d.id : d.kind === 'pack' ? 'pack_assault' : d.med; if (hasArt(id)) drawGunVector(x, id, W, H, 0.05, { px: px || U / (d.id === 'ariete' || d.id === 'c2' ? 170 : SMALL) });
  x.restore();
}
