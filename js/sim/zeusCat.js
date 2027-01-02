// Lo que Zeus puede poner en el mapa. Aquí solo hay datos: quién lleva qué, qué forma cada grupo y de qué se compone cada construcción.
import { OUNITS, OGROUPS, OVEHS, OPROPS, OCOMPS, OTOOLS, OTASKS } from './zeusOps.js';
export const SIDES = ['Aliados', 'Milicia', 'Civiles'];
// w: arma · x: segunda arma · am, xa: munición de cada una · r: papel para la IA · gr: granadas de mano · sk: puntería · lamp: ronda con la linterna encendida
export const UNITS = {
  s_rifle: { n: 'Fusilero', side: 0, w: 'm4' }, s_lead: { n: 'Jefe de equipo', side: 0, w: 'm4', r: 'leader' }, s_gren: { n: 'Granadero', side: 0, w: 'm4gl' }, s_mg: { n: 'Ametrallador M249', side: 0, w: 'm249', r: 'gunner' }, s_dm: { n: 'Tirador Mk 14', side: 0, w: 'mk14', r: 'dm' }, s_med: { n: 'Médico', side: 0, w: 'm4', r: 'medic' }, s_ammo: { n: 'Municionero', side: 0, w: 'm4', r: 'ammo' }, s_cqb: { n: 'Asaltante M1014', side: 0, w: 'm1014', gr: 3 }, s_at: { n: 'Antitanque AT4 HEAT', side: 0, w: 'm4', x: 'at4', r: 'rpg' }, s_bunk: { n: 'Antitanque AT4 HEDP', side: 0, w: 'm4', x: 'at4', xa: 'at4hedp', r: 'rpg' }, s_ap: { n: 'Fusilero con perforante', side: 0, w: 'm4', am: 'm995' },
  m_akm: { n: 'Fusilero AKM', side: 1, w: 'akm' }, m_ak74: { n: 'Fusilero AK-74', side: 1, w: 'ak74' }, m_lead: { n: 'Jefe de célula', side: 1, w: 'akm', r: 'leader' }, m_rpk: { n: 'Ametrallador RPK', side: 1, w: 'rpk', r: 'gunner' }, m_pkm: { n: 'Ametrallador PKM', side: 1, w: 'pkm', r: 'gunner' }, m_svd: { n: 'Tirador SVD', side: 1, w: 'svd', r: 'dm' }, m_rpg: { n: 'Lanzador RPG-7', side: 1, w: 'akm', x: 'rpg7', r: 'rpg' }, m_med: { n: 'Sanitario', side: 1, w: 'akm', r: 'medic' }, m_ammo: { n: 'Municionero', side: 1, w: 'akm', r: 'ammo' }, m_vet: { n: 'Veterano AKM', side: 1, w: 'akm', am: 'bp', sk: 1.15, gr: 1 }, m_gren: { n: 'Granadero', side: 1, w: 'ak74', gr: 4 }, m_sent: { n: 'Centinela con linterna', side: 1, w: 'ak74', lamp: 1 },
  s_dog: { n: 'Perro', side: 0, dog: 1 },
  civ: { n: 'Vecino', side: 2 }, ...OUNITS,
};
export const GROUPS = {
  g_fire: { n: 'Equipo de fuego', side: 0, u: ['s_lead', 's_mg', 's_gren', 's_med'] }, g_squad: { n: 'Escuadra', side: 0, u: ['s_lead', 's_mg', 's_gren', 's_med', 's_rifle', 's_mg', 's_dm', 's_rifle'] }, g_recon: { n: 'Equipo de reconocimiento', side: 0, u: ['s_dm', 's_lead', 's_med'] }, g_at: { n: 'Equipo antitanque', side: 0, u: ['s_lead', 's_at', 's_at', 's_mg', 's_med'] }, g_mg: { n: 'Equipo de ametralladora', side: 0, u: ['s_lead', 's_mg', 's_mg', 's_ammo', 's_med'] }, g_cqb: { n: 'Equipo de asalto', side: 0, u: ['s_lead', 's_cqb', 's_cqb', 's_bunk', 's_med'] }, g_dm: { n: 'Pareja de tiradores', side: 0, u: ['s_dm', 's_rifle'] }, g_pair: { n: 'Pareja de guardia', side: 0, u: ['s_rifle', 's_rifle'] },
  // e: armas fijas que traen, servidas por los primeros de la lista: [tipo, metros al frente, metros al lado, giro]
  g_base: { n: 'Base de fuego', side: 0, e: [['m2t', 2.4, -2.6, -0.12], ['m240', 2.4, 2.6, 0.12]], u: ['s_rifle', 's_rifle', 's_lead', 's_dm', 's_ammo', 's_med'] },
  g_hmg: { n: 'Humvee artillado con dotación', side: 0, v: 'humvee_gun', u: ['s_rifle', 's_mg', 's_lead', 's_med'] }, g_harm: { n: 'Humvee blindado con dotación', side: 0, v: 'humvee_armor', u: ['s_rifle', 's_mg', 's_lead', 's_med'] },
  g_lift: { n: 'Humvee con equipo de fuego', side: 0, v: 'humvee_cargo', u: ['s_rifle', 's_lead', 's_mg', 's_gren', 's_med'] }, g_truck: { n: 'Camión con escuadra', side: 0, v: 'truck', u: ['s_rifle', 's_lead', 's_mg', 's_gren', 's_med', 's_rifle', 's_mg', 's_dm', 's_rifle'] }, g_haul: { n: 'Camión de suministros', side: 0, v: 'truck', u: ['s_rifle', 's_rifle'] }, g_tech: { n: 'Technical con dotación', side: 0, v: 'technical', u: ['s_rifle', 's_mg', 's_lead', 's_med'] }, g_bmp: { n: 'BMP-1 con dotación', side: 0, v: 'bmp1', u: ['s_rifle', 's_mg', 's_lead', 's_med'] },
  c_cell: { n: 'Célula', side: 1, u: ['m_lead', 'm_rpk', 'm_akm', 'm_med'] }, c_squad: { n: 'Pelotón', side: 1, u: ['m_lead', 'm_pkm', 'm_rpg', 'm_med', 'm_akm', 'm_ak74', 'm_rpk', 'm_akm'] }, c_patrol: { n: 'Patrulla', side: 1, u: ['m_lead', 'm_akm', 'm_med'] }, c_at: { n: 'Equipo contracarro', side: 1, u: ['m_rpg', 'm_rpg', 'm_lead', 'm_med'] }, c_mg: { n: 'Equipo de ametralladora', side: 1, u: ['m_pkm', 'm_lead', 'm_med'] }, c_snipe: { n: 'Pareja de tiradores', side: 1, u: ['m_svd', 'm_ak74'] }, c_aslt: { n: 'Grupo de asalto', side: 1, u: ['m_lead', 'm_vet', 'm_gren', 'm_rpk', 'm_vet', 'm_med'] }, c_amb: { n: 'Emboscada contracarro', side: 1, u: ['m_lead', 'm_rpg', 'm_pkm', 'm_rpg', 'm_akm', 'm_med'] }, c_sent: { n: 'Ronda con linternas', side: 1, u: ['m_sent', 'm_sent'] },
  c_base: { n: 'Base de fuego', side: 1, e: [['pkm', 2.4, -2.6, -0.12], ['pkm', 2.4, 2.6, 0.12]], u: ['m_akm', 'm_akm', 'm_lead', 'm_svd', 'm_rpg', 'm_ammo', 'm_med'] }, c_dshk: { n: 'Puesto de DShK', side: 1, e: [['dshk', 2.2, 0, 0]], u: ['m_akm', 'm_lead', 'm_ammo', 'm_med'] },
  c_tech: { n: 'Technical con dotación', side: 1, v: 'technical', u: ['m_akm', 'm_akm', 'm_lead', 'm_med'] }, c_truck: { n: 'Camión con pelotón', side: 1, v: 'truck', u: ['m_akm', 'm_lead', 'm_pkm', 'm_rpg', 'm_med', 'm_akm', 'm_ak74', 'm_rpk'] }, c_bmp: { n: 'BMP-1 con escuadra', side: 1, v: 'bmp1', u: ['m_akm', 'm_akm', 'm_lead', 'm_rpk', 'm_med', 'm_rpg', 'm_akm'] },
  v_fam: { n: 'Grupo de vecinos', side: 2, u: ['civ', 'civ', 'civ'] }, ...OGROUPS,
};
export const VEHS = { humvee_cargo: 'Humvee M998 de carga', humvee_gun: 'Humvee M1025 artillado', humvee_armor: 'Humvee M1114 blindado', technical: 'Technical con ametralladora', truck: 'Camión', bmp1: 'BMP-1', coche: 'Turismo de los vecinos', camioneta: 'Camioneta de los vecinos' };
// en qué orden se llenan las plazas: conductor, arma y el resto
export const SEATS = { bmp1: [0, 2, 1, 3, 7, 4, 8, 5, 9, 6, 10], technical: [0, 2, 1, 3, 4], truck: [0, 1, 5, 9, 4, 8, 3, 7, 2, 6], humvee_gun: [0, 4, 1, 3, 2], humvee_armor: [0, 4, 1, 3, 2], humvee_cargo: [0, 1, 4, 7, 3, 6, 2, 5], coche: [0, 1, 2, 3], camioneta: [0, 1, 2, 3] };
const WPROPS = [
  ['Fortificación', [['sandbags', 'Sacos terreros'], ['hesco', 'HESCO'], ['jersey', 'Barrera de hormigón'], ['twall', 'Muro en T'], ['berm', 'Parapeto de tierra'], ['hedgehog', 'Erizo checo'], ['wire', 'Alambrada'], ['camo_net', 'Red de camuflaje']]],
  ['Armas fijas', [['e:pkm', 'PKM en trípode'], ['e:dshk', 'DShK 12,7'], ['e:m2t', 'M2 en trípode'], ['e:m240', 'M240B en trípode'], ['t:mort', 'Mortero de 60 mm'], ['n:mine', 'Mina contracarro'], ['n:trip', 'Cable trampa de lado a lado'], ['n:trap', 'Bomba con cable y emboscada']]],
  ['Obstáculos', [['container', 'Contenedor'], ['car_wreck', 'Coche calcinado'], ['bus_wreck', 'Autobús calcinado'], ['tires', 'Neumáticos'], ['barrel', 'Bidón'], ['crate', 'Caja de madera'], ['pallet', 'Palé'], ['rubble', 'Escombros'], ['rocks', 'Rocas']]],
  ['Vehículos civiles', [['car_sedan', 'Turismo'], ['car_suv', 'Todoterreno'], ['car_pickup', 'Camioneta'], ['car_van', 'Furgoneta']]],
  ['Instalaciones', [['ammo_dump', 'Depósito de munición'], ['mast', 'Antena de radio'], ['genset', 'Grupo electrógeno'], ['foco', 'Foco'], ['fuel_tank', 'Depósito de combustible'], ['ammo', 'Cajas de munición']]],
  ['Naturaleza', [['palm', 'Palmera'], ['olive', 'Olivo'], ['shrub', 'Arbusto']]],
];
// construcciones hechas: cada pieza en metros respecto al centro, mirando hacia +x: [tipo, x, y, giro]
const ring = (t, r, a0, a1, n) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * (n > 1 ? i / (n - 1) : 0); return [t, +(Math.cos(a) * r).toFixed(2), +(Math.sin(a) * r).toFixed(2), +(a + Math.PI / 2).toFixed(3)]; });
const row = (t, x, y0, y1, n, a = Math.PI / 2) => Array.from({ length: n }, (_, i) => [t, x, +(y0 + (y1 - y0) * (n > 1 ? i / (n - 1) : 0)).toFixed(2), a]);
const WCOMPS = {
  k_nest: { n: 'Nido de PKM', L: [...ring('sandbags', 1.75, -1.75, 1.75, 6), ['e:pkm', 0.75, 0, 0]] },
  k_dshk: { n: 'Nido de DShK', L: [...ring('sandbags', 2.05, -2, 2, 8), ['e:dshk', 0.7, 0, 0]] },
  k_check: { n: 'Control de carretera', L: [['jersey', 0, -3.4, 0.35], ['jersey', 6, 3.4, 0.35], ['jersey', 12, -3.4, 0.35], ...row('sandbags', -2.5, 5.2, 7.7, 3), ...row('sandbags', -2.5, -7.7, -5.2, 3), ['hedgehog', 15, 4.5, 0.4], ['hedgehog', 15, -5.5, 0.9], ['barrel', -4, 6.6, 0]] },
  k_wall: { n: 'Muro de HESCO', L: row('hesco', 0, -4.4, 4.4, 9, 0) },
  k_post: { n: 'Posición cerrada de HESCO', L: [...row('hesco', 5.5, -5.5, 5.5, 11, 0), ...row('hesco', -5.5, -5.5, -1.7, 5, 0), ...row('hesco', -5.5, 1.7, 5.5, 5, 0), ...Array.from({ length: 9 }, (_, i) => ['hesco', -4.4 + i * 1.1, 5.5, 0]), ...Array.from({ length: 9 }, (_, i) => ['hesco', -4.4 + i * 1.1, -5.5, 0])] },
  k_cp: { n: 'Puesto de mando', L: [['camo_net', 0, 0, 0], ['table', 0.4, -0.6, 0], ['radio_desk', -1.5, 1.4, 1.57], ['crate', 1.9, 1.5, 0.2], ['ammo', 2, -1.6, 0.1], ...ring('sandbags', 4.2, -1.1, 1.1, 7), ['genset', -4.8, -2.6, 0]] },
  k_pit: { n: 'Foso de mortero', L: [...ring('sandbags', 2.1, 0.5, 5.8, 9), ['t:mort', 0, 0, 0], ['ammo', -1.1, 1, 0.6]] },
  k_mines: { n: 'Campo de minas', L: [-1, 0, 1].flatMap((r) => [-2, -1, 0, 1, 2].map((c) => ['n:mine', c * 2.4 + (r % 2 ? 1.2 : 0), r * 2.2, 0])) },
};
// herramientas que se usan sobre un punto · r: radio que se dibuja
const WTOOLS = {
  f_he: { n: 'Artillería', s: 'Seis explosivas, tras unos segundos de vuelo', r: 14, i: 'destruir' }, f_one: { n: 'Una granada', s: 'Una explosiva de mortero', r: 7, i: 'mortero' }, f_smk: { n: 'Cortina de humo', s: 'Tres de humo en línea', r: 12, i: 'humo' }, f_ill: { n: 'Bengala', s: 'Ilumina 135 m durante 42 s', r: 20, i: 'bengala' },
  bolt: { n: 'Rayo', s: 'Cae al momento y mata a quien esté debajo', r: 3.2, i: 'caza' }, boom: { n: 'Explosión', s: 'Como una carga de demolición', r: 6, i: 'destruir' },
  heal: { n: 'Curar', s: 'A todos los que estén en 8 m', r: 8, i: 'hurt' }, supply: { n: 'Reabastecer', s: 'Munición y material a los nuestros en 12 m', r: 12, i: 'kit' }, revive: { n: 'Reaparición', s: 'Los jugadores caídos vuelven aquí', r: 3, i: 'camp' }, tp: { n: 'Traer a los jugadores', s: 'Todos los jugadores, a este punto', r: 3, i: 'mp' },
};
const WTASKS = ['Asaltar', 'Defender', 'Reconocer', 'Suprimir', 'Destruir', 'Rescatar', 'Localizar', 'Escoltar', 'Emboscar', 'Reunirse'];
export const WPS = { move: 'Mover', force: 'Mover a la fuerza', calm: 'Mover con calma', sad: 'Buscar y destruir', defend: 'Defender', house: 'Ocupar edificio', attack: 'Atacar', getin: 'Subir', out: 'Bajar', gun: 'Servir el arma' };
export const LIMITS = { ai: 90, veh: 14, obj: 200, sys: 40 };
export const LIMN = { ai: 'Personas', veh: 'Vehículos', obj: 'Objetos', sys: 'Sistemas' };
// las tablas de arriba tienen los dos repertorios, para encontrar cualquier cosa por su clave; lo que se ofrece en cada partida sale de catalog()
export const PROPS = [...WPROPS, ...OPROPS], COMPS = { ...WCOMPS, ...OCOMPS }, TOOLS = { ...WTOOLS, ...OTOOLS }, TASKS = [...WTASKS, ...OTASKS.filter((t) => !WTASKS.includes(t))];
const pick = (T, f) => Object.fromEntries(Object.entries(T).filter(([, q]) => f(q))), memo = new Map();
const WAR = { sides: SIDES, units: pick(UNITS, (q) => !q.op), groups: pick(GROUPS, (q) => !q.op), vehs: VEHS, props: WPROPS, comps: WCOMPS, tools: WTOOLS, tasks: WTASKS, crew: ['s_rifle', 'm_akm'], troop: 'Soldados sueltos', civs: 'Vecinos sueltos', team: 'Falcon', folk: 'Vecinos', foe: 'la milicia', clear: 'Desaparecen todos los milicianos del mapa, también los que estaban al empezar.', gone: 'milicianos' };
// qué puede poner Zeus en esta partida: lo de la guerra o, en una operación, lo de su unidad y su caso
export function catalog(g) {
  const c = g && g.case; if (!c) return WAR; const k = c.unit + c.style; let M = memo.get(k); if (M) return M; const mine = (q) => q.op && (!q.st || q.st === c.style), un = pick(UNITS, (q) => mine(q) && (!q.u || q.u === c.unit)); un.s_dog = UNITS.s_dog;
  M = { sides: ['Policía', 'Sospechosos', 'Civiles'], units: un, groups: pick(GROUPS, (q) => q.op && q.u.every((z) => un[z])), vehs: OVEHS, props: OPROPS, comps: OCOMPS, tools: { ...OTOOLS, heal: WTOOLS.heal, supply: WTOOLS.supply, revive: WTOOLS.revive, tp: WTOOLS.tp }, tasks: OTASKS, crew: [c.unit + '_asal', 'c_pist'], troop: null, civs: 'Civiles sueltos', team: 'Tu equipo', folk: 'Civiles', foe: 'los sospechosos', clear: 'Desaparecen todos los sospechosos del edificio, también los que estaban al empezar.', gone: 'sospechosos' }; memo.set(k, M); return M;
}
