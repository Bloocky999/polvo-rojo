// Lo que pasa con el cargador en las manos: cuánto pesa a ojo, la recarga de emergencia y lo que puede salir mal con las manos torpes.
import { fill } from './weapons.js';
import { clamp, S as RNGG } from '../core/util.js';
import { boltKeys } from './reloadCues.js';
// ---- a ojo: nadie cuenta balas mirando un cargador, pero sí se sabe por dónde va
export const ROUGH = ['Vacío', 'Casi vacío', 'Menos de la mitad', 'Por la mitad', 'Más de la mitad', 'Casi lleno', 'Lleno'], RFILL = [0, 0.12, 0.3, 0.5, 0.68, 0.88, 1];
export const rough = (n, cap) => { const f = n / Math.max(1, cap); return n <= 0 ? 0 : f <= 0.2 ? 1 : f < 0.44 ? 2 : f <= 0.56 ? 3 : f < 0.8 ? 4 : f < 0.97 ? 5 : 6; };
export const FAM = fill({ m4: 'ar', m4gl: 'ar', mk14: 'ar', akm: 'ak', ak74: 'ak', rpk: 'ak', svd: 'ak', m249: 'belt', pkm: 'belt', m1014: 'shell', g19: 'pist' });
export const canCheck = (gun) => (!!FAM[gun.id] || gun.id === 'm203') && !gun.w.mounted, canRush = (gun) => /^(ar|ak|pist)$/.test(FAM[gun.id] || '') && !gun.w.mounted, RUSH = 0.7;
// ---- fallos. 1: se le cae el cargador nuevo · 2: no acierta con el brocal · 3: no ha enganchado y se suelta · 4: se le escapa el cerrojo · 5: el
// portacargadores no lo suelta. at: en qué momento de la recarga (las mismas fracciones que la animación) · d: cuánto cuesta (s)
export const SLIP = { 1: { d: 1.3 }, 2: { d: 0.85 }, 3: { d: 1 }, 4: { d: 0.8 }, 5: { d: 0.9 } };
export const SLIPS = ['', 'Se te cae el cargador', 'El cargador no entra', 'No ha enganchado', 'Se te escapa el cerrojo', 'El portacargadores no lo suelta'];
export const slipAt = (fam, k, fast) => (fam === 'belt' ? { 2: 0.71, 4: 0.875 } : fam === 'shell' ? { 1: 0.62 } : { 1: fast ? 0.42 : 0.48, 2: 0.575, 3: 0.655, 4: 0.8, 5: fast ? 0.25 : 0.4 })[k];
// lo torpes que están las manos: balas cerca, sin aliento, brazo tocado, dolor, corriendo, aturdido, a oscuras. En calma no falla nunca
export function clumsy(a) {
  const H = a.health, g = a.g; let p = Math.max(0, a.supp - 0.2) * 0.45 + clamp((a.brt || 0) - 0.35, 0, 1) * 0.13 + clamp(H.armFactor() - 1, 0, 1.2) * 0.2 + H.painEff * 0.1 + (a.speed > 1.9 ? 0.07 : 0) + (a.stunT > g.time ? 0.3 : 0);
  if (p > 0.02 && g.night && !a.nvg && !a.flashlight) p += 0.04; if (a.gun.fast) p = p * 1.35 + (p > 0.02 ? 0.05 : 0.02); if (!a.isPlayer && !a.human) p *= (a.team === 0 ? 0.6 : 0.9) * (1 - 0.5 * ((a.ai && a.ai.vet) || 0)); return p < 0.015 ? 0 : Math.min(0.6, p);
}
// qué va a fallar en esta recarga, si es que falla algo
export function planSlip(a, k0 = 1) {
  const gun = a.gun, f = FAM[gun.id]; if (!f || gun.w.mounted || a.mount) return null; const p = clumsy(a) * k0 * (f === 'shell' ? 0.35 : 1); if (!p || RNGG.next() > p) return null;
  const W = f === 'shell' ? [[1, 1]] : f === 'belt' ? [[2, 1.4], [4, 1]] : [[1, gun.mags.length > 1 ? (gun.fast ? 1.6 : 1) : 0], [2, 1.5], [3, 1], [5, gun.fast ? 0.6 : 1], [4, gun.empty ? 1.1 : 0]]; let s = 0; for (const q of W) s += q[1]; let r = RNGG.next() * s; for (const [k, w] of W) if ((r -= w) <= 0 && w) return { k, at: slipAt(f, k, gun.fast), d: SLIP[k].d * (gun.fast ? 0.85 : 1), n: 0 }; return null;
}
// lo que suena y lo que cae durante el fallo, al pasar de la fracción u0 a la u1. Sirve igual para los demás jugadores
const HIT = { 1: [[0.15, 'cloth', 0.5], [0.48, 'gear', 0.45], [0.66, 'rl_draw', 0.4]], 2: [[0.18, 'hook', 0.9], [0.48, 'hook', 1]], 3: [[0.24, 'out', 0.7], [0.6, 'in', 1], [0.82, 'cloth', 0.4]], 4: [[0.24, 'back', 0.8], [0.31, 'go', 0.6]], 5: [[0.12, 'cloth', 0.6], [0.4, 'rl_pouch', 0.45], [0.68, 'gear', 0.5], [0.86, 'rl_draw', 0.45]] };
export function slipCues(g, a, gun, k, u0, u1) {
  const A = g.audio, s = { m4gl: 'm4', m249: 'm249', pkm: 'pkm' }[gun.id] || gun.id, hook = FAM[gun.id] === 'ak' || gun.id === 'mk14' ? `rl_${s}_hook` : 'clip_off'; for (const [t, key, v] of HIT[k] || []) if (t > u0 && t <= u1) A?.foley(key === 'hook' ? hook : key === 'back' || key === 'go' ? boltKeys(gun)[key === 'go' ? 1 : 0] : key === 'out' || key === 'in' ? `rl_${s}_${key}` : key, a.x, a.y, v);
  if (k === 1 && u0 < 0.15 && u1 >= 0.15) { const c = Math.cos(a.aim), q = Math.sin(a.aim); if (FAM[gun.id] === 'shell') g.fx.casing(a.x + c * 0.3, a.y + q * 0.3, a.aim, 'm1014', null); else g.fx.magDrop(a.x + c * 0.32 + q * 0.12, a.y + q * 0.32 - c * 0.12, a.aim, !!a.inv && !a.remote); return true; } return false;
}
// ---- el arma contra la pared. Lo que asoma de cada una desde el centro del cuerpo (m): la pistola casi nada, la ametralladora, más de un metro
const OUTL = fill({ g19: 0.46, m4: 0.84, m4gl: 0.84, akm: 0.88, ak74: 0.92, m1014: 0.96, mk14: 1.02, svd: 1.12, rpk: 1.04, m249: 1.02, pkm: 1.14, rpg7: 0.7, at4: 0.6, m203: 0.84 });
export const outOf = (gun) => (OUTL[gun.id] || 0.9) + (gun.sil ? 0.15 : 0);
// a qué distancia da el cañón con algo macizo a su altura (el cristal no cuenta: se rompe)
export function wallGap(W, x, y, a, z, max, glass) { const c = Math.cos(a), s = Math.sin(a); for (let d = 0.18; d <= max; d += 0.055) { const i = W.idx(x + c * d, y + s * d); if (i < 0) return max + 1; const m = W.solidAt(i, z); if (m && m !== glass) return d; } return max + 1; }
// ---------------------------------------------------------------- apretar el gatillo sin nada en la recámara. Suena según el mecanismo: en un AK cae el martillo la primera vez y después el gatillo va suelto; un
// M4, una Glock, la Mk 14, el SVD y la M1014 se quedan abiertas al acabar y solo se oye el gatillo; en las de cinta el cerrojo corre una vez, sin cartucho, y luego nada
const VAC = fill({ m4: 'm4', m4gl: 'm4', g19: 'g19', mk14: 'mk14', svd: 'svd', m1014: 'm1014', akm: 'akm', ak74: 'ak74', rpk: 'rpk', m249: 'm249', pkm: 'pkm', pkm_t: 'pkm', pkt: 'pkm', m240_t: 'm240', m2: 'm2', dshk: 'dshk', m203: 'm203', rpg7: 'rpg', at4: 'at4' });
const OPEN = new Set(['m4', 'g19', 'mk14', 'svd', 'm1014', 'at4']);
export function dryKey(gun) { const k = VAC[gun.id] || 'm4', n = gun.dry = (gun.dry || 0) + 1; return n === 1 || OPEN.has(k) ? `dry_${k}` : `dry_${k}_2`; }
// el último disparo deja el arma abierta: el cerrojo o la corredera se queda atrás
const LOCK = fill({ m4: 'lock_m4', m4gl: 'lock_m4', g19: 'lock_g19', mk14: 'lock_mk14', svd: 'lock_svd', m1014: 'lock_m1014' }); export const lockKey = (gun) => LOCK[gun.id];
// cartuchos que se ven en la cinta: los que quedan; al recargar, los de la caja vieja (ninguno, si estaba vacía) y luego los de la nueva. De quien
// está en otra máquina solo se sabe si se ha quedado sin nada
export const beltLeft = (gun, far) => (gun.reload > 0.42 ? 99 : gun.empty && (far || gun.reload >= 0) ? 0 : far ? 99 : gun.mag + gun.chamber);
