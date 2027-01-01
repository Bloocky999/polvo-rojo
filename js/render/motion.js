// Movimiento con peso. Muelles de segundo orden (aceleran, se pasan un poco y se asientan) en vez de acercarse siempre al mismo ritmo, y el ciclo de la
// zancada: el pie apoya, se queda clavado mientras el cuerpo pasa por encima y vuelve deprisa por el aire.
import { fill } from '../sim/weapons.js';
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
// S: donde se guarda el estado · w: rapidez (rad/s) · z: amortiguación (1 no se pasa, 0,5 se balancea)
export function spring(S, k, target, w, z, dt) {
  let s = S[k]; if (!s || dt > 0.2) { S[k] = s = [target, 0]; return target; } const n = Math.max(1, Math.ceil(dt * w / 0.35)), h = dt / n;
  for (let i = 0; i < n; i++) { s[1] += (w * w * (target - s[0]) - 2 * z * w * s[1]) * h; s[0] += s[1] * h; } if (!(Math.abs(s[0]) < 1e6)) { s[0] = target; s[1] = 0; } return s[0];
}
export const nudge = (S, k, v) => { if (S[k]) S[k][1] += v; };
// pie en el momento u del ciclo (0 a 1): [adelante de −1 a 1, altura de 0 a 1]. run: corriendo se apoya menos tiempo
export function foot(u, run = 0) { u = ((u % 1) + 1) % 1; const st = 0.6 - 0.2 * run; if (u < st) return [1 - (2 * u) / st, 0]; const q = (u - st) / (1 - st), e = q * q * (3 - 2 * q); return [-1 + 2 * e, Math.sin(q * Math.PI)]; }
// largo de una zancada completa (dos pasos), en metros, y hasta dónde llega el pie, en cm: van con las pisadas que suenan (sim/actors.js)
export const cycle = (sp, crouch, run) => (crouch ? 1.1 : run ? 1.9 : sp < 1.3 ? 1.2 : 1.44);
export const reachOf = (sp, crouch, run) => (crouch ? 19 : run ? 36 : 28) * cl(sp / (crouch ? 1.1 : 1.9), 0, 1);
// lo que tarda cada arma en seguir a las manos
export const HEFT = fill({ g19: 34, m4: 25, m4gl: 22, akm: 23, ak74: 24, mk14: 20, m1014: 21, rpk: 18, svd: 18, m249: 15.5, pkm: 14, rpg: 15, at4: 15 });
