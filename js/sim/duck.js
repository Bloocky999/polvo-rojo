// Agacharse detrás de lo que uno tiene delante: un murete, un cajón, el capó de un coche. Vale igual para la milicia, las compañías y los compañeros. Se
// mira desde donde está el enemigo: si agachado queda tapado y de pie no, compensa bajar cuando pasan balas cerca o al cambiar el cargador. Al rato se
// vuelve a levantar para tirar; no todos bajan a la primera, y con más experiencia aguantan menos tiempo escondidos.
import { S as RG, srnd as rnd } from '../core/util.js';
// 0: no le tapa nada · 1: le tapa agachado · 2: le tapa también de pie
export function shelter(ai, k) {
  const t = ai.g.time, a = ai.a; if (t < (ai.dkC || 0) && Math.hypot(a.x - ai.dkX, a.y - ai.dkY) < 0.3) return ai.dkL; ai.dkC = t + rnd(0.3, 0.5); ai.dkX = a.x; ai.dkY = a.y;
  const W = ai.g.world; return (ai.dkL = W.los(k.x, k.y, 1.5, a.x, a.y, 0.75) ? 0 : W.los(k.x, k.y, 1.5, a.x, a.y, 1.45) ? 1 : 2);
}
// ¿toca estar abajo ahora mismo?
export function ducks(ai, k) {
  const a = ai.a, t = ai.g.time, s0 = ai.dkS ?? a.supp; ai.dkS = a.supp; if (!k || ai.path || a.mount || a.veh || a.downed) { ai.dkT = 0; return false; }
  if (ai.dkT && t >= ai.dkT) { ai.dkT = 0; ai.peek = Math.max(ai.peek || 0, rnd(0.9, 1.8)); } // pasado el chaparrón, asoma
  const hot = a.supp > s0 + 0.04, load = a.gun.reload >= 0; if (a.crouch) shelter(ai, k); if (!hot && !load && !(t < (ai.dkT || 0))) return false; const c = shelter(ai, k); if (!c) { ai.dkT = 0; return false; }
  if (hot && c === 1 && t > (ai.dkN || 0)) { if (RG.next() < (ai.burst > 0 ? 0.65 : 0.88)) { ai.dkT = t + rnd(0.9, 2) * (1 + a.supp * 0.7) * (1 - 0.35 * (ai.vet || 0)); ai.burst = 0; ai.peek = 0; } ai.dkN = Math.max(t, ai.dkT || 0) + rnd(0.7, 1.7); }
  return load || t < (ai.dkT || 0);
}
export const ducked = (ai) => ai.g.time < (ai.dkT || 0);
