// Qué suena y cuándo en cada recarga. Los tiempos son fracciones de la recarga, los mismos en los que la animación (render/reload.js)
// toca cada pieza. Cada arma usa sus propias grabaciones, en audio/handBank.js: clave `rl_<juego>_<gesto>`.
import { fill } from './weapons.js';
const box = (s, k = 1) => ({ tac: [[0.03, 'cloth', 0.5], [0.12, s + '_out', 1], [0.37, 'pouch', 0.6], [0.45, 'draw', 0.7], [0.595, s + '_in', 1], [0.8, 'cloth', 0.35]], empty: [[0.03, 'cloth', 0.5], [0.12, s + '_out', 1], [0.37, 'pouch', 0.6], [0.45, 'draw', 0.7], [0.595, s + '_in', 1], [0.86, s + '_go', k]] });
// los AK y el Mk 14: además de meter el cargador basculando, la derecha tira del cerrojo y lo suelta
const rock = (s) => ({ tac: [[0.03, 'cloth', 0.5], [0.105, s + '_out', 1], [0.37, 'pouch', 0.6], [0.45, 'draw', 0.7], [0.54, s + '_hook', 0.8], [0.6, s + '_in', 1]], empty: [[0.03, 'cloth', 0.5], [0.105, s + '_out', 1], [0.37, 'pouch', 0.6], [0.45, 'draw', 0.7], [0.54, s + '_hook', 0.8], [0.6, s + '_in', 1], [0.795, s + '_back', 1], [0.88, s + '_go', 1]] });
const belt = (s) => { const L = [[0.085, s + '_open', 1], [0.2, s + '_drag', 0.7], [0.235, s + '_off', 1], [0.4, 'pouch', 0.8], [0.6, s + '_on', 1], [0.67, s + '_lay', 1], [0.8, s + '_shut', 1.1], [0.845, s + '_back', 1], [0.905, s + '_go', 1.1]]; return { tac: L, empty: L }; };
// recarga de emergencia: el viejo sale despedido mientras la otra mano ya va a por el nuevo
const rush = (s, k) => { const L = [[0.03, 'cloth', 0.6], [0.11, s + '_out', 1.1], [0.19, 'pouch', 0.8], [0.29, 'draw', 0.8], ...(k ? [[0.53, s + '_hook', 0.8]] : []), [0.595, s + '_in', 1.15]]; return { tac: L, empty: L.concat(k ? [[0.795, s + '_back', 1], [0.88, s + '_go', 1]] : [[0.86, s + '_go', 1]]) }; };
const one = (L) => ({ tac: L, empty: L });
export const CUES = {
  m4: box('m4'), m4gl: box('m4'), g19: box('g19'), mk14: rock('mk14'), akm: rock('akm'), ak74: rock('ak74'), rpk: rock('rpk'), svd: rock('svd'),
  m249: belt('m249'), pkm: belt('pkm'), pkm_t: belt('pkm'), m240_t: belt('m240'), pkt: belt('pkm'), grom: one([]), m2: belt('m2'), dshk: belt('dshk'),
  m203: one([[0.05, 'm203_open', 1], [0.3, 'pouch', 0.5], [0.44, 'draw', 0.6], [0.6, 'm203_in', 1], [0.8, 'm203_shut', 1]]),
  rpg7: one([[0.08, 'cloth', 0.8], [0.34, 'rpg_grab', 1], [0.55, 'rpg_slide', 1], [0.67, 'rpg_seat', 1], [0.88, 'rpg_cock', 1]]),
  at4: one([[0.08, 'cloth', 0.9], [0.3, 'at4_sling', 1], [0.55, 'at4_pin', 1], [0.72, 'at4_sight', 0.9], [0.9, 'at4_cock', 1]]),
  // un cartucho por vuelta: la uve de la teja y el muelle del tubo. go suena al meter el primero con el arma vacía
  m1014: { tac: [[0.45, 'pouch', 0.3], [0.86, 'm1014_shell', 1]], empty: [[0.45, 'pouch', 0.3], [0.86, 'm1014_shell', 1], [0.965, 'm1014_go', 1]] },
};
// las de las unidades de operaciones no tienen grabación propia: suenan con la del arma grabada de mecanismo más parecido (antes, todas como un AKM). El revólver, solo la ropa y la funda
const KIN = { fn303: 'm4', hk416: 'm4', g36c: 'm4', mp5: 'm4', mp7: 'm4', uzi: 'm4', g17: 'g19', stac: 'g19', p320: 'g19', m870: 'm1014' }; for (const k in KIN) CUES[k] = CUES[KIN[k]]; CUES.rev = one([[0.05, 'cloth', 0.6], [0.3, 'pouch', 0.8], [0.5, 'draw', 0.8]]);
const SOFT = { cloth: 0.3, pouch: 0.34, draw: 0.38, rpg_grab: 0.6 };
const FAST = fill({ m4: rush('m4'), m4gl: rush('m4'), g19: rush('g19'), mk14: rush('mk14', 1), akm: rush('akm', 1), ak74: rush('ak74', 1), rpk: rush('rpk', 1), svd: rush('svd', 1) });
export const cuesOf = (gun) => { const C = (gun.fast && FAST[KIN[gun.id] || gun.id]) || CUES[gun.id] || CUES.akm; return gun.empty ? C.empty : C.tac; };
// lo que toca sonar al pasar de la fracción a a la b de la recarga
export function playCues(A, gun, a, b, x, y) { if (!A) return; for (const [t, k, g] of cuesOf(gun)) if (t > a && t <= b) A.foley('rl_' + k, x, y, g * (SOFT[k] || 1)); }
// tirar del cerrojo fuera de una recarga (encasquillamiento, comprobar): atrás y adelante
export const boltKeys = (gun) => { const s = { m4gl: 'm4', pkm_t: 'pkm', m240_t: 'm240', pkt: 'pkm', grom: 'dshk', rpg7: 'rpk', ...KIN }[gun.id] || gun.id, has = CUES[gun.id] && JSON.stringify(CUES[gun.id]).includes(s + '_back'); return [`rl_${has ? s : 'm4'}_back`, `rl_${s === 'g19' ? 'g19' : s === 'm1014' ? 'm1014' : has ? s : 'm4'}_go`]; };
