// Las tres unidades: quiénes son, cómo visten y qué llevan. Uniformes, cascos y armas salen de lo que usan de verdad (fuentes en docs/OPERACIONES.md).
// Cada puesto del equipo se traduce al de la unidad; quien en campaña lleva ametralladora, aquí lleva el escudo.
//   gear: como en items.js · uni, gearc, helm: colores de tela, chaleco y casco · tag: lo que pone en la espalda
export const UNITS = {
  swat: { team: ['Ramirez', 'Cole', 'Nguyen', 'Bishop', 'Ortiz'], n: 'SWAT', full: 'LAPD Metropolitan Division, D Platoon', flag: 'us', call: 'Equipo D', lang: 'varan', uni: '#55593f', gearc: '#3d4131', helm: '#22252a', glove: '#2a2a28', boot: '#1d1c1b', tag: 'POLICE', tag2: 'SWAT', hel: 'exfil', shirt: '#55593f', radio: 'Aquí el puesto de mando' },
  gsg9: { team: ['Keller', 'Vogel', 'Hartmann', 'Reuter', 'Lorenz'], n: 'GSG 9', full: 'GSG 9 der Bundespolizei', flag: 'de', call: 'Equipo Adler', lang: 'de', uni: '#4a5257', gearc: '#3c443f', helm: '#414843', glove: '#26282a', boot: '#1f1f20', tag: 'POLIZEI', tag2: 'GSG 9', hel: 'fast', mask: 1, shirt: '#4a5257', radio: 'Einsatzleitung' },
  geo: { team: ['Serrano', 'Vidal', 'Ortega', 'Navarro', 'Cuesta'], n: 'GEO', full: 'Grupo Especial de Operaciones, Policía Nacional', flag: 'es', call: 'Equipo Águila', lang: 'es', uni: '#26282c', gearc: '#1f2124', helm: '#1e2023', glove: '#1b1b1d', boot: '#161617', tag: 'POLICÍA', tag2: 'GEO', hel: 'fast', mask: 1, shirt: '#26282c', radio: 'Puesto de mando' },
};
const P = (main, side, rig, pock, pack, o = {}) => Object.assign({ primary: main, side, pack: 'pack_assault', rig, pockets: pock, packItems: pack }, o), MED = [['bandage', 1], ['tourniquet', 1]], BASE = [['mascara', 1], ['pimienta', 1], ['ifak', 1], ['bandage', 2], ['cuna', 2]];
// puestos dentro de un edificio: nombre, qué hace y de qué puesto de campaña viene
export const POSTS = { rifle: { n: 'Asaltante', d: 'El que entra primero. Fusil corto, aturdidoras y cuñas.' }, leader: { n: 'Jefe de equipo', d: 'Cámara de varilla y fusil corto.' }, assault: { n: 'Escopeta', d: 'Abre cerraduras y manda en corto.' }, at: { n: 'Brechero', d: 'Ariete y cargas para las puertas que no ceden.' }, mg: { n: 'Escudo', d: 'Escudo balístico y pistola: para lo que venga de frente, pero no corre ni lleva fusil.' }, medic: { n: 'Sanitario', d: 'Cura a los vuestros y a los suyos. Subfusil.' }, dmr: { n: 'Menos letal', d: 'Para que salgan andando: escopeta de bolas de goma, gas, táser y pistola.' }, k9: { n: 'Guía canino', d: 'El perro de la unidad.' } };
export const POST_OF = { rifle: 'rifle', leader: 'leader', gren: 'rifle', ammo: 'at', at: 'at', mg: 'mg', medic: 'medic', dmr: 'dmr', assault: 'assault', k9: 'k9' };
const AR = { swat: ['w_hk416', 'mag_stanag'], gsg9: ['w_hk416', 'mag_stanag'], geo: ['w_g36c', 'mag_g36'] }, SM = { swat: ['w_mp5', 'mag_mp5'], gsg9: ['w_mp7', 'mag_mp7'], geo: ['w_mp5', 'mag_mp5'] }, PI = { swat: ['w_stac', 'mag_stac'], gsg9: ['w_g17', 'mag_g17'], geo: ['w_p320', 'mag_p320'] };
export function unitGear(u, role) {
  const [ar, am] = AR[u], [sm, sg] = SM[u], [pi, pm] = PI[u], k = POST_OF[role] || 'rifle', pk = [...MED, [pm, 2]]; switch (k) {
    case 'leader': return P(ar, pi, [[am, 4], ['stun', 2]], pk, [...BASE, ['stun', 1], ['cs', 1], ['taser', 1]]);
    case 'assault': return P('w_m1014', pi, [['ammo_buck', 2], ['ammo_slug', 1], ['stun', 2]], pk, [...BASE, ['ammo_buck', 2], ['ammo_slug', 1]]);
    case 'at': return P(sm, pi, [[sg, 4], ['stun', 1]], pk, [...BASE, ['ariete', 1], ['c2', 3], ['cs', 1], [sg, 1]]);
    case 'mg': return P(pi, null, [[pm, 5], ['stun', 2]], pk.slice(0, 2), [...BASE, [pm, 2], ['stun', 1]], { shield: 1 });
    case 'medic': return P(sm, pi, [[sg, 4], ['stun', 1]], [['tourniquet', 2], ['hemostatic', 2]], [['bandage', 5], ['hemostatic', 3], ['ifak', 2], ['splint', 1], ['plasma', 2], ['painkiller', 1], ['mascara', 1], ['pimienta', 1], ['cuna', 1]], { pack: 'pack_med' });
    case 'dmr': return P('w_bean', pi, [['ammo_bean', 2], ['cs', 2], ['taser', 1]], pk, [...BASE, ['ammo_bean', 2], ['taser', 2], ['cs', 1], ['stun', 1]]);
    default: return P(ar, pi, [[am, 5], ['stun', 2]], pk, [...BASE, [am, 1], ['cs', 1], ['stun', 1]]); } }
// lo que puede elegir cada puesto en la carpeta, además de lo suyo
export const ARMORY = { swat: ['w_hk416', 'w_mp5', 'w_m1014', 'w_m4', 'w_bean', 'w_fn303'], gsg9: ['w_hk416', 'w_mp7', 'w_mp5', 'w_m1014', 'w_bean', 'w_fn303'], geo: ['w_g36c', 'w_mp5', 'w_hk416', 'w_m1014', 'w_bean', 'w_fn303'] };
// ---------------------------------------------------------------- los compañeros de IA
// Solo acompañan a quien juega solo: con amigos, el equipo sois vosotros.
// Qué lleva cada hueco del equipo. Lo normal es lo que falte entre los jugadores; el anfitrión puede cambiarlo uno a uno en la taquilla: team[i] = [puesto, arma]
export const AI9 = ['at', 'mg', 'medic', 'assault', 'rifle'], AIPOST = ['rifle', 'assault', 'at', 'mg', 'medic', 'dmr'], SOFT9 = ['w_bean', 'w_fn303'];
export function teamOf(unit, roles, team) {
  if (roles.length > 1) return [];
  const L = AI9.filter((r) => !roles.includes(r)).slice(0, Math.max(0, 5 - roles.length)); return L.map((r, i) => { const q = Array.isArray(team) && team[i], role = q && AIPOST.includes(q[0]) ? q[0] : r, G = unitGear(unit, role), gun = q && !G.shield && q[1] !== G.primary && ARMORY[unit].includes(q[1]) ? q[1] : ''; return { role, gun, own: !!q, base: r, main: gun || G.primary }; });
}
// todo el equipo sin nada que mate de primeras: el escudo lleva pistola, así que pasa a escopeta de goma
export const softTeam = (unit, roles) => teamOf(unit, roles, null).map((m, i) => (m.role === 'mg' || (i && m.role === 'assault') ? ['dmr', ''] : [m.role, 'w_fn303']));
export const isSoft = (L) => L.length > 0 && L.every((m) => SOFT9.includes(m.main));
