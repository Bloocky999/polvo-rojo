// Experiencia de los compañeros. Se gana al volver con vida de una misión cumplida, y con las bajas que cada uno hace en ella; nunca de golpe:
// las primeras salidas se notan más que las siguientes. Mejora lo que se les ve hacer: reaccionan antes, afinan antes la puntería, dispersan
// menos y eligen mejor el sitio (miran más coberturas, prefieren las que dejan disparar y cambian antes cuando la suya ya no tapa).
export const RANKS = [[0, 'nuevo'], [4, 'fogueado'], [10, 'curtido'], [20, 'experto']];
export const vetOf = (xp) => 1 - Math.exp(-Math.max(0, xp || 0) / 12), rankIx = (xp) => { let k = 0; while (k < RANKS.length - 1 && (xp || 0) >= RANKS[k + 1][0]) k++; return k; }, rankOf = (xp) => RANKS[rankIx(xp)][1];
export function setVet(ai, xp) { if (ai.skill0 === undefined) ai.skill0 = ai.skill; ai.xp = +(+xp || 0).toFixed(2); ai.vet = vetOf(ai.xp); ai.skill = ai.skill0 + 0.6 * ai.vet; return ai; }
// lo que suma una misión: st es cómo acabó
export const gain = (st, kills) => (st === 'exito' ? 2 : st === 'fracaso' ? 0.5 : 1) + Math.min(1.5, (kills || 0) * 0.12);
// ficha de campaña guardada antes de que existiera: se le reconoce lo que ya ha hecho
export const xpOf = (m) => m.xp ?? +(Math.min(6, (m.ops || 0)) * 1.3 + Math.min(3, (m.kills || 0) * 0.08)).toFixed(2);
