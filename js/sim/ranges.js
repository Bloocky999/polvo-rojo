// Alcances. Hasta dónde ve quien maneja a un soldado (según lo que lleve al hombro) y hasta dónde tira con sentido cada arma de la IA.
// En el territorio los combates llegan a unos 280 m, pero solo con armas para ello: a pie y con fusil siguen siendo cercanos.
import { angDiff, dist } from '../core/util.js';
import { dustAt } from './storm.js';
const FOOT = 125, CAR = 130, GLASS = 200, TUBE = 200, TRI = 270, TOWER = 280, NEAR = 115;
const tubed = (a) => a.ads && a.gun && a.gun.w.rocket && !a.veh;
// m que alcanza a ver. En los mapas pequeños apenas cambia: se ve entera la calle
export const sight = (g, a) => (!g.terr ? (a.mount ? 90 : tubed(a) ? 82 : 62) : a.mount ? (a.veh ? TOWER : TRI) : tubed(a) ? TUBE : a.ads && a.gun && a.gun.w.scope ? GLASS : a.veh ? CAR : FOOT) * (1 - 0.74 * dustAt(g, a.x, a.y));
// lo que ve de más hacia donde mira, y solo hacia ahí: el terreno y las unidades se cargan en esa dirección, no en círculo
export const beyond = (g, a) => (g.terr && a.alive ? Math.max(0, sight(g, a) - NEAR) : 0);
export const extra = (g, a, x, y) => { const m = beyond(g, a); return m > 12 && Math.abs(angDiff(Math.atan2(y - a.y, x - a.x), a.aim)) < 0.75 ? m : 0; };
// centros de las zonas que hay que tener cargadas por delante: [x, y, r]
export function ahead(g, a, out) { const S = beyond(g, a) + NEAR; if (S < 140) return; const f = (a._la = a._la === undefined ? a.aim : a._la + angDiff(a.aim, a._la) * 0.45), c = Math.cos(f), s = Math.sin(f); for (let d = 85, u = S - 45; ; d = Math.min(u, d + 85)) { out.push([a.x + c * d, a.y + s * d, 70]); if (d >= u) break; } }
// alcance útil del arma que tiene en las manos un soldado de la IA
export function reach(ai) {
  const a = ai.a, w = a.gun.w; if (a.mount) return /pkm|pkt|m240/.test(w.id) ? 230 : 265; if (ai.role === 'dm' || ai.role === 'dmr' || w.scope) return 220; if (ai.heavyW || w.id === 'm249') return w.id === 'rpk' ? 140 : 175; return ai.friendly ? 130 : 110;
}
// hasta dónde distingue a alguien de día. Con óptica o tras un arma fija, más; y un fogonazo delata a quien tira de lejos
export function eyes(ai, T) { const g = ai.g, a = ai.a; if (!g.terr) return 120; const b = a.mount || ai.role === 'dm' || ai.role === 'dmr' ? 235 : ai.role === 'leader' ? 165 : 125; return g.time - (T.lastShot ?? -99) < 1.5 ? Math.max(b, Math.min(285, 60 + (T.mount ? T.mount.w.loud : T.gun ? (T.gun.sil ? 0 : T.gun.w.loud) : 150) * 0.85)) : b; }
// error de quien tira de lejos hasta que se centra: empieza muy abierto y lo cierra ráfaga a ráfaga; si el blanco cambia de sitio, vuelve atrás
export function zero(ai, T, x, y) { const Z = ai.zr; if (!Z || Z.T !== T) { ai.zr = { T, x, y, n: 0 }; return; } if (dist(Z.x, Z.y, x, y) > 5) Z.n = Math.max(0, Z.n - 2); else Z.n++; Z.x = x; Z.y = y; }
export const zeroK = (ai) => { const n = ai.zr ? ai.zr.n : 0; return Math.max(ai.role === 'dm' ? 0.55 : ai.g.diff === 'elite' ? 0.62 : 0.8, 2.8 * Math.pow(ai.g.diff === 'elite' ? 0.56 : ai.g.diff === 'recluta' ? 0.76 : 0.68, n)); };
// caída de la bala: lo que hay que levantar el cañón (pendiente) para dar a d metros, con lo que pierde de velocidad por el camino
export const G = 9.8;
export const holdover = (w, d) => { if (!w.v0 || d < 20) return 0; const k = w.k || 0, t = k > 1e-6 ? (Math.exp(Math.min(3, k * d)) - 1) / (k * w.v0) : d / w.v0; return (0.5 * G * t * t) / d; };
