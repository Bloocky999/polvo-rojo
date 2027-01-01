// Objetos, contenedores en rejilla (estilo Tarkov), equipo por rol y botín de los cadáveres.
// Un objeto ocupa w×h celdas y puede girarse 90°. Los cargadores llevan su número real de balas,
// los objetos médicos sus usos, y las armas su estado (cargador puesto y bala en recámara).
import { WEAPONS, makeGun, AMMO, AMMO_DEF, CAL } from './weapons.js';

export const ITEMS = {
  // ---- cargadores y munición
  mag_stanag: { name: 'Cargador STANAG', short: 'STANAG', w: 1, h: 2, kind: 'mag', magType: 'stanag30', cap: 30, kg: 0.48, desc: 'Cargador de 30 cartuchos 5.56×45 mm para M4A1.' },
  box_m249: { name: 'Caja de cinta M249', short: 'Cinta 200', w: 2, h: 2, kind: 'mag', magType: 'm249_200', cap: 200, kg: 3.2, desc: 'Caja de 200 cartuchos 5.56×45 mm en cinta para la M249.' },
  mag_m14: { name: 'Cargador M14', short: 'M14 · 20', w: 1, h: 2, kind: 'mag', magType: 'm14_20', cap: 20, kg: 0.65, desc: 'Cargador de 20 cartuchos 7.62×51 mm para el Mk 14 EBR.' },
  mag_glock: { name: 'Cargador Glock', short: 'Glock', w: 1, h: 1, kind: 'mag', magType: 'glock15', cap: 15, kg: 0.24, desc: 'Cargador de 15 cartuchos 9×19 mm.' },
  mag_akm: { name: 'Cargador AKM', short: 'AKM', w: 1, h: 2, kind: 'mag', magType: 'akm30', cap: 30, kg: 0.83, desc: 'Cargador de 30 cartuchos 7.62×39 mm.' },
  mag_ak74: { name: 'Cargador AK-74', short: 'AK-74', w: 1, h: 2, kind: 'mag', magType: 'ak74_30', cap: 30, kg: 0.55, desc: 'Cargador de 30 cartuchos 5.45×39 mm.' },
  box_pkm: { name: 'Caja de cinta PKM', short: 'Cinta 100', w: 2, h: 2, kind: 'mag', magType: 'pkm100', cap: 100, kg: 3.9, desc: 'Caja de 100 cartuchos 7.62×54R en cinta.' },
  mag_svd: { name: 'Cargador SVD', short: 'SVD', w: 1, h: 1, kind: 'mag', magType: 'svd10', cap: 10, kg: 0.33, desc: 'Cargador de 10 cartuchos 7.62×54R.' },
  mag_rpk45: { name: 'Cargador RPK 45', short: 'RPK 45', w: 1, h: 3, kind: 'mag', magType: 'akm30', cap: 45, kg: 1.1, desc: 'Cargador largo de 45 cartuchos 7.62×39 mm. Encaja en el RPK y en cualquier AK de ese calibre.' },
  pg7v: { name: 'Cohete PG-7V', short: 'PG-7V', w: 1, h: 3, kind: 'mag', magType: 'pg7', cap: 1, kg: 2.2, desc: 'Cohete de carga hueca para el RPG-7. Se arma a los 5 m.' },
  gl40: { name: 'Granada 40 mm HE', short: '40 mm', w: 1, h: 1, kind: 'mag', magType: '40mm', cap: 1, kg: 0.23, desc: 'Granada de alto explosivo para el lanzagranadas M203. Mata a quien esté a menos de 5 m y su metralla hiere bastante más lejos. Se arma a los 14 m.' },
  at4t: { name: 'Tubo AT4', short: 'AT4', w: 5, h: 1, kind: 'mag', magType: 'at4', cap: 1, kg: 6.7, desc: 'Lanzacohetes de 84 mm de un solo disparo. HEAT contra blindaje, HEDP que estalla al otro lado de la pared, o CS AST que abre un hueco en el muro.' },
  mag_g36: { name: 'Cargador G36', short: 'G36', w: 1, h: 2, kind: 'mag', magType: 'g36_30', cap: 30, kg: 0.49, desc: 'Cargador transparente de 30 cartuchos 5.56×45 mm para el G36.' },
  mag_mp5: { name: 'Cargador MP5', short: 'MP5', w: 1, h: 2, kind: 'mag', magType: 'mp5_30', cap: 30, kg: 0.53, desc: 'Cargador curvo de 30 cartuchos 9×19 mm.' },
  mag_303: { name: 'Tambor FN 303', short: '303', w: 1, h: 1, kind: 'mag', magType: 'goma15', cap: 15, kg: 0.24, desc: 'Tambor de 15 bolas de goma para el FN 303. Por detrás es transparente: se ve cuántas quedan.' },
  mag_mp7: { name: 'Cargador MP7', short: 'MP7', w: 1, h: 2, kind: 'mag', magType: 'mp7_40', cap: 40, kg: 0.36, desc: 'Cargador de 40 cartuchos 4,6×30 mm, que pasan chalecos blandos.' },
  mag_uzi: { name: 'Cargador Uzi', short: 'Uzi', w: 1, h: 2, kind: 'mag', magType: 'uzi_32', cap: 32, kg: 0.5, desc: 'Cargador de 32 cartuchos 9×19 mm.' },
  mag_g17: { name: 'Cargador Glock 17', short: 'G17', w: 1, h: 1, kind: 'mag', magType: 'g17_17', cap: 17, kg: 0.27, desc: 'Cargador de 17 cartuchos 9×19 mm.' },
  mag_stac: { name: 'Cargador Staccato', short: 'Stacc.', w: 1, h: 1, kind: 'mag', magType: 'stac_17', cap: 17, kg: 0.28, desc: 'Cargador de 17 cartuchos 9×19 mm.' },
  mag_p320: { name: 'Cargador P320', short: 'P320', w: 1, h: 1, kind: 'mag', magType: 'p320_17', cap: 17, kg: 0.27, desc: 'Cargador de 17 cartuchos 9×19 mm.' },
  mag_rev: { name: 'Cargador rápido .357', short: '.357', w: 1, h: 1, kind: 'mag', magType: 'rev_6', cap: 6, kg: 0.12, desc: 'Seis cartuchos .357 en un cargador rápido de revólver.' },
  // ---- puertas y fuerza no letal
  cuna: { name: 'Cuña de puerta', short: 'Cuña', w: 1, h: 1, kind: 'tool', tool: 'wedge', kg: 0.1, desc: 'Atranca una puerta cerrada: nadie la abre hasta que se quite o se reviente. Mantén F junto a la puerta.' },
  ariete: { name: 'Ariete', short: 'Ariete', w: 4, h: 1, kind: 'tool', tool: 'ram', kg: 14, desc: 'De un golpe o dos tumba casi cualquier puerta cerrada con llave. Ocupa las dos manos y se oye en todo el edificio. Con las blindadas no puede.' },
  c2: { name: 'Carga C2', short: 'C2', w: 2, h: 1, kind: 'tool', tool: 'c2', kg: 0.5, desc: 'Lámina de explosivo que se pega a la puerta y se vuela desde fuera con 9. Abre hasta las blindadas y aturde a quien esté detrás; pegado a ella, lo mata.' },
  taser: { name: 'Táser X26', short: 'Táser', w: 1, h: 1, kind: 'grenade', kg: 0.21, desc: 'Cartucho de un disparo: hasta 7 m, y que no haya chaleco de por medio. Quien lo recibe cae rígido unos segundos y suele entregarse. J para elegirlo y G para disparar.' },
  // ---- explosivos de mano
  frag: { name: 'Granada M67', short: 'M67', w: 1, h: 1, kind: 'grenade', kg: 0.4, desc: 'Granada de fragmentación. Espoleta de 4 s. Radio letal unos 5 m; la metralla hiere hasta 15 m. Lanzar con G.' },
  claymore: { name: 'Claymore M18A1', short: 'M18A1', w: 2, h: 1, kind: 'mine', kg: 1.6, desc: 'Setecientas bolas de acero en un abanico de 60°, mortales hasta unos 50 m. Se clava con G, mirando hacia donde tiene que disparar; J elige entre mando (9 la hace saltar, hasta 30 m) y cable trampa. No te quedes detrás a menos de 3 m.' },
  cs: { name: 'Granada de gas CS', short: 'CS', w: 1, h: 1, kind: 'grenade', kg: 0.4, desc: 'Llena una habitación de gas lacrimógeno durante medio minuto. Quien no lleve máscara tose, llora y no puede pelear, también los rehenes. Las puertas cerradas lo paran. Ponte la máscara con J. G para lanzar.' },
  pimienta: { name: 'Espray de pimienta', short: 'Espray', w: 1, h: 1, kind: 'grenade', kg: 0.12, uses: 6, desc: 'Un chorro a la cara a menos de 3,5 m: seis usos. Ciega unos segundos, atraviesa cualquier chaleco y no hace nada a quien lleve máscara. G para disparar y J para elegirlo.' },
  mascara: { name: 'Máscara antigás', short: 'Máscara', w: 1, h: 1, kind: 'tool', tool: 'mask', kg: 0.6, desc: 'Protege del gas y del espray. J para ponértela y quitártela. Estrecha la vista mientras la llevas.' },
  stun: { name: 'Aturdidora M84', short: 'M84', w: 1, h: 1, kind: 'grenade', kg: 0.24, desc: 'Destello y estampido: ciega y ensordece unos segundos a quien la vea o la tenga al lado, tú incluido. No mata. Espoleta de 1,7 s; un muro la para. G para lanzar y J para cambiar de granada.' },
  // ---- médico
  bandage: { name: 'Venda', short: 'Venda', w: 1, h: 1, kind: 'med', med: 'bandage', uses: 1, time: 2.8, kg: 0.05, desc: 'Cierra una hemorragia leve. Sobre una grave hace de vendaje compresivo: la frena a la mitad.' },
  tourniquet: { name: 'Torniquete CAT', short: 'Torniq.', w: 1, h: 1, kind: 'med', med: 'tourniquet', uses: 1, time: 3.6, kg: 0.08, desc: 'Corta toda hemorragia de un brazo o una pierna, también las graves.' },
  hemostatic: { name: 'Vendaje hemostático', short: 'Hemost.', w: 1, h: 1, kind: 'med', med: 'hemostatic', uses: 1, time: 4.0, kg: 0.1, desc: 'Gasa con agente coagulante: cierra una hemorragia grave en cualquier zona, tronco incluido.' },
  splint: { name: 'Férula', short: 'Férula', w: 1, h: 2, kind: 'med', med: 'splint', uses: 1, time: 5.0, kg: 0.12, desc: 'Inmoviliza una fractura de brazo o pierna.' },
  painkiller: { name: 'Analgésicos', short: 'Analg.', w: 1, h: 1, kind: 'med', med: 'painkiller', uses: 4, time: 2.0, kg: 0.05, desc: 'Anulan los efectos del dolor durante 3 minutos.' },
  ifak: { name: 'Botiquín IFAK', short: 'IFAK', w: 1, h: 1, kind: 'med', med: 'ifak', uses: 3, time: 2.6, kg: 0.3, desc: 'Botiquín individual: cierra una hemorragia leve y recupera 20 puntos de la zona.' },
  surgical: { name: 'Kit quirúrgico', short: 'Cirugía', w: 2, h: 1, kind: 'med', med: 'surgical', uses: 2, time: 12, kg: 0.9, desc: 'Recupera una extremidad destruida (pierde un 25 % de su máximo).' },
  plasma: { name: 'Expansor de plasma', short: 'Plasma', w: 1, h: 2, kind: 'med', med: 'plasma', uses: 1, time: 7, kg: 0.55, desc: '+600 ml de volumen sanguíneo. Con las hemorragias cerradas, pone en pie a un compañero caído.' },
  // ---- armas
  w_m4: { name: 'M4A1', short: 'M4A1', w: 4, h: 2, kind: 'weapon', gun: 'm4', slot: 'primary', kg: 3.2 },
  w_m4gl: { name: 'M4A1 + M203', short: 'M4 · M203', w: 4, h: 2, kind: 'weapon', gun: 'm4gl', slot: 'primary', kg: 4.6 },
  w_m249: { name: 'M249 SAW', short: 'M249', w: 5, h: 2, kind: 'weapon', gun: 'm249', slot: 'primary', kg: 7.5 },
  w_mk14: { name: 'Mk 14 EBR', short: 'Mk 14', w: 4, h: 2, kind: 'weapon', gun: 'mk14', slot: 'primary', kg: 5.1 },
  w_akm: { name: 'AKM', short: 'AKM', w: 4, h: 2, kind: 'weapon', gun: 'akm', slot: 'primary', kg: 3.6 },
  w_ak74: { name: 'AK-74', short: 'AK-74', w: 4, h: 2, kind: 'weapon', gun: 'ak74', slot: 'primary', kg: 3.4 },
  w_pkm: { name: 'PKM', short: 'PKM', w: 5, h: 2, kind: 'weapon', gun: 'pkm', slot: 'primary', kg: 7.5 },
  w_svd: { name: 'SVD Dragunov', short: 'SVD', w: 5, h: 2, kind: 'weapon', gun: 'svd', slot: 'primary', kg: 4.3 },
  w_m1014: { name: 'Benelli M1014', short: 'M1014', w: 4, h: 2, kind: 'weapon', gun: 'm1014', slot: 'primary', kg: 3.8 },
  w_rpk: { name: 'RPK', short: 'RPK', w: 5, h: 2, kind: 'weapon', gun: 'rpk', slot: 'primary', kg: 4.8 },
  w_rpg7: { name: 'RPG-7', short: 'RPG-7', w: 5, h: 2, kind: 'weapon', gun: 'rpg7', slot: 'primary', kg: 6.3 },
  w_at4: { name: 'AT4', short: 'AT4', w: 5, h: 1, kind: 'weapon', gun: 'at4', slot: 'launcher', kg: 6.7 },
  w_g19: { name: 'Glock 19', short: 'Glock', w: 2, h: 1, kind: 'weapon', gun: 'g19', slot: 'sidearm', kg: 0.8 },
  w_hk416: { name: 'HK416', short: 'HK416', w: 4, h: 2, kind: 'weapon', gun: 'hk416', slot: 'primary', kg: 3.3 },
  w_g36c: { name: 'HK G36C', short: 'G36C', w: 3, h: 2, kind: 'weapon', gun: 'g36c', slot: 'primary', kg: 2.9 },
  w_mp5: { name: 'HK MP5A3', short: 'MP5', w: 3, h: 2, kind: 'weapon', gun: 'mp5', slot: 'primary', kg: 2.9 },
  w_mp7: { name: 'HK MP7A1', short: 'MP7', w: 3, h: 2, kind: 'weapon', gun: 'mp7', slot: 'primary', kg: 1.9 },
  w_fn303: { name: 'FN 303', short: 'FN 303', w: 4, h: 2, kind: 'weapon', gun: 'fn303', slot: 'primary', kg: 2.3, desc: 'Lanzador de aire comprimido de FN Herstal, el que usa la policía: 15 bolas de goma del .68 seguidas, casi sin ruido y hasta 50 m. Hacen falta dos o tres para doblar a alguien.' },
  w_bean: { name: 'Remington 870 de goma', short: 'R870 GOMA', w: 4, h: 1, kind: 'weapon', gun: 'm870', am: 'bean', slot: 'primary', kg: 3.4, desc: 'La culata naranja avisa de que solo lleva cartuchos de goma: tumba sin matar. No abre cerraduras.' },
  w_m870: { name: 'Remington 870 MCS', short: 'R870', w: 4, h: 1, kind: 'weapon', gun: 'm870', slot: 'primary', kg: 3.4 },
  w_uzi: { name: 'Uzi', short: 'Uzi', w: 2, h: 2, kind: 'weapon', gun: 'uzi', slot: 'primary', kg: 3.5 },
  w_g17: { name: 'Glock 17', short: 'G17', w: 2, h: 1, kind: 'weapon', gun: 'g17', slot: 'sidearm', kg: 0.9 },
  w_stac: { name: 'Staccato P', short: 'Staccato', w: 2, h: 1, kind: 'weapon', gun: 'stac', slot: 'sidearm', kg: 1.05 },
  w_p320: { name: 'SIG P320', short: 'P320', w: 2, h: 1, kind: 'weapon', gun: 'p320', slot: 'sidearm', kg: 0.9 },
  w_rev: { name: 'Ruger GP100', short: 'GP100', w: 2, h: 1, kind: 'weapon', gun: 'rev', slot: 'sidearm', kg: 1.1 },
  // ---- piezas de a dos manos: van a cuestas o en la caja de un vehículo, nunca en la mochila
  trip_m2: { name: 'M2 en trípode', short: 'M2', w: 8, h: 3, kind: 'heavy', trip: 'm2t', gun: 'm2', kg: 58, desc: 'Ametralladora de 12,7 mm con su trípode M3 y las cintas que le queden.' },
  trip_m240: { name: 'M240B en trípode', short: 'M240B', w: 6, h: 3, kind: 'heavy', trip: 'm240', gun: 'm240_t', kg: 20, desc: 'Ametralladora de 7,62 mm con su trípode M122 y las cintas que le queden.' },
  mort60: { name: 'Mortero de 60 mm', short: 'Mortero', w: 3, h: 5, kind: 'heavy', trip: 'mort', kg: 21, desc: 'Tubo, placa base y bípode, con las granadas que le queden.' },
  // ---- equipo
  helmet: { name: 'Casco balístico', short: 'Casco', w: 2, h: 2, kind: 'helmet', slot: 'helmet', kg: 1.4, desc: 'Detiene metralla y pistola; a veces desvía un fusil.' },
  armor: { name: 'Portaplacas (nivel IV)', short: 'Placas', w: 3, h: 3, kind: 'armor', slot: 'armor', kg: 7.2, desc: 'Placas cerámicas en pecho y espalda: paran fusil. El abdomen y las extremidades quedan al aire.' },
  pack_assault: { name: 'Mochila de asalto', short: 'Mochila', w: 3, h: 3, kind: 'pack', slot: 'pack', grid: [5, 4], kg: 1.2 },
  pack_med: { name: 'Mochila médica', short: 'Médica', w: 3, h: 3, kind: 'pack', slot: 'pack', grid: [6, 5], kg: 1.6 },
  pack_mg: { name: 'Mochila de munición', short: 'Munición', w: 3, h: 3, kind: 'pack', slot: 'pack', grid: [5, 5], kg: 1.5 },
  pack_ammo: { name: 'Mochila de municionero', short: 'Munic.', w: 3, h: 4, kind: 'pack', slot: 'pack', grid: [7, 6], kg: 1.9 },
  pack_at: { name: 'Portatubos', short: 'Tubos', w: 3, h: 4, kind: 'pack', slot: 'pack', grid: [5, 5], kg: 1.4 },
};
// cajas de cartuchos sueltos: una por tipo de munición (para llenar o vaciar cargadores)
const BOXN = { '556': 60, '762n': 40, '762s': 60, '545': 60, '762r': 40, '9': 50, '46': 50, '357': 30, '12g': 25 };
for (const a in AMMO) { const A = AMMO[a], n = BOXN[A.cal]; if (!n) continue; ITEMS['ammo_' + a] = { name: 'Cartuchos ' + A.name, short: A.short, w: 1, h: 1, kind: 'ammo', ammo: a, cal: A.cal, cap: n, kg: A.cal === '12g' ? 0.045 * n : A.cal === '9' ? 0.012 * n : 0.02 * n, desc: A.d }; }
for (const k in ITEMS) ITEMS[k].id = k;
// tipo de cargador de cada arma
export const MAGTYPE = { fn303: 'goma15', m1014: '12g', rpk: 'akm30', rpg7: 'pg7', at4: 'at4', m4: 'stanag30', m4gl: 'stanag30', m249: 'm249_200', mk14: 'm14_20', g19: 'glock15', akm: 'akm30', ak74: 'ak74_30', pkm: 'pkm100', svd: 'svd10', m203: '40mm', hk416: 'stanag30', g36c: 'g36_30', mp5: 'mp5_30', mp7: 'mp7_40', uzi: 'uzi_32', m870: '12g', g17: 'g17_17', stac: 'stac_17', p320: 'p320_17', rev: 'rev_6' };
export const MAGITEM = { goma15: 'mag_303', stanag30: 'mag_stanag', m249_200: 'box_m249', m14_20: 'mag_m14', glock15: 'mag_glock', g36_30: 'mag_g36', mp5_30: 'mag_mp5', mp7_40: 'mag_mp7', uzi_32: 'mag_uzi', g17_17: 'mag_g17', stac_17: 'mag_stac', p320_17: 'mag_p320', rev_6: 'mag_rev', akm30: 'mag_akm', ak74_30: 'mag_ak74', pkm100: 'box_pkm', svd10: 'mag_svd', '40mm': 'gl40', pg7: 'pg7v', at4: 'at4t' };

let UID = 1;
// en red cada máquina numera sus objetos en su propio tramo: un objeto que cambia de manos conserva su número y no choca
export const uidSpace = (k) => { UID = k * 1e9 + 1; };
export function mkItem(id, data = {}) {
  const d = ITEMS[id]; const it = { uid: UID++, id, def: d, rot: false, x: 0, y: 0 };
  if (d.kind === 'mag') { it.count = data.count ?? d.cap; it.ammo = data.ammo || AMMO_DEF[CAL[d.magType]] || null; }
  if (d.kind === 'ammo') it.count = data.count ?? d.cap;
  if (d.kind === 'med' || d.uses) it.uses = data.uses ?? d.uses;
  if (d.kind === 'weapon') { it.gun = data.gun || makeGun(d.gun, 1); if (d.am && !data.gun) it.gun.ammo = d.am; }
  if (d.kind === 'heavy') { if (d.gun) it.gun = data.gun || makeGun(d.gun); else { const q = data.st || {}, n = (v) => Math.max(0, Math.min(60, v | 0)); it.st = { he: n(q.he), smk: n(q.smk), ill: n(q.ill) }; } }
  if (d.kind === 'pack') it.grid = new Grid(d.grid[0], d.grid[1], d.name);
  return it;
}
// objeto ↔ datos sueltos, para enviarlo a otra máquina (con su arma, cargadores y lo que lleve dentro)
const GUN_KEYS = ['id', 'mag', 'chamber', 'ammo', 'mags', 'mode', 'heat', 'hot', 'jam', 'magDef', 'prefAmmo', 'empty', 'sil', 'grip', 'las', 'ilu', 'ch', 'cw'];
const packGun = (g) => { const o = {}; for (const k of GUN_KEYS) if (g[k] !== undefined && g[k] !== null) o[k] = k === 'heat' || k === 'ch' || k === 'cw' ? +g[k].toFixed(2) : k === 'mags' ? g[k].slice() : g[k]; return o; };
const unpackGun = (o) => { const g = makeGun(o.id, 1); for (const k of GUN_KEYS) if (o[k] !== undefined) g[k] = o[k]; return g; };
export function packItem(it) {
  const o = { u: it.uid, i: it.id, x: it.x, y: it.y, r: it.rot ? 1 : 0 }; if (it.count !== undefined) o.c = it.count; if (it.ammo) o.a = it.ammo; if (it.uses !== undefined) o.n = it.uses;
  if (it.st) o.s = Object.assign({}, it.st); if (it.gun) o.g = packGun(it.gun); if (it.gl) o.gl = packGun(it.gl); if (it.grid) o.in = it.grid.items.map(packItem); return o;
}
export function unpackItem(o) {
  const d = o && ITEMS[o.i]; if (!d) return null; const it = mkItem(o.i, { count: o.c === undefined ? undefined : Math.max(0, Math.min(d.cap ?? 1, o.c | 0)), ammo: AMMO[o.a] ? o.a : undefined, uses: o.n, st: o.s, gun: o.g && WEAPONS[o.g.id] ? unpackGun(o.g) : undefined });
  if (o.a && AMMO[o.a]) it.ammo = o.a; if (o.gl) it.gl = unpackGun(o.gl); if (o.u !== undefined) it.uid = o.u; it.x = o.x | 0; it.y = o.y | 0; it.rot = !!o.r; if (o.in && it.grid) for (const q of o.in) { const c = unpackItem(q); if (c) it.grid.place(c, c.x, c.y, c.rot) || it.grid.add(c); } return it;
}
// inventario entero ↔ datos, para guardarlo entre partidas. Los números de objeto no se guardan: son de cada sesión
export const bare = (o) => { delete o.u; if (o.in) o.in.forEach(bare); return o; };
export function packInv(inv) { const s = {}; for (const k in inv.slots) if (inv.slots[k]) s[k] = bare(packItem(inv.slots[k])); return { s, r: inv.rig.items.map((i) => bare(packItem(i))), p: inv.pockets.items.map((i) => bare(packItem(i))), q: inv.quick.slice() }; }
export function unpackInv(d) { const inv = new Inventory(); for (const k in inv.slots) inv.slots[k] = d.s[k] ? unpackItem(d.s[k]) : null; for (const [g, L] of [[inv.rig, d.r], [inv.pockets, d.p]]) for (const o of L) { const it = unpackItem(o); if (it) g.place(it, it.x, it.y, it.rot) || inv.add(it); } if (Array.isArray(d.q)) inv.quick = d.q.slice(0, 4); return inv; }
// repone hasta la dotación del rol lo que falte. Devuelve lo que ha costado, en cajas de munición y botiquines
// kit: equipo propio (un packInv) al que se repone, en lugar de la dotación
export function topUp(inv, role, ammo, have, kit) {
  const full = kit ? unpackInv(kit) : buildLoadout(role, ammo), cost = { ammo: 0, med: 0, no: 0 }, pay = (k, q) => { if (have[k] - cost[k] < q) { cost.no++; return false; } cost[k] += q; return true; }, med = (d) => d.kind === 'med';
  for (const k in full.slots) if (!inv.slots[k] && full.slots[k] && pay('ammo', k === 'primary' ? 3 : 0.5)) inv.slots[k] = full.slots[k].grid ? mkItem(full.slots[k].id) : full.slots[k];
  for (const it of inv.all()) if (it.def.cap > 1 && it.count < it.def.cap) { const q = 0.12 * (1 - it.count / it.def.cap); if (pay('ammo', q)) it.count = it.def.cap; } for (const k of ['primary', 'sidearm']) { const G = inv.slots[k] && inv.slots[k].gun; if (G) { G.jam = 0; G.heat = G.ch = G.cw = 0; G.hot = false; } }
  const n = {}, w = {}; for (const it of inv.all()) n[it.id] = (n[it.id] || 0) + 1; for (const it of full.all()) w[it.id] = (w[it.id] || 0) + 1; for (const it of full.all().slice()) { if ((n[it.id] || 0) >= w[it.id]) continue; const m = med(it.def); if (!pay(m ? 'med' : 'ammo', m ? 0.25 : 0.12)) continue; it.parent.remove(it); if (inv.add(it)) n[it.id] = (n[it.id] || 0) + 1; }
  return cost;
}
// lo que cuesta pasar de un equipo a otro, en cajas de munición y de material médico. Negativo: vuelve al almacén
export function kitCost(a, b) {
  const c = { ammo: 0, med: 0 }, val = (inv, s) => { for (const k in inv.slots) { const i = inv.slots[k]; if (i && k !== 'helmet' && k !== 'armor') c.ammo += s * (k === 'primary' ? 3 : k === 'launcher' ? 0.5 : 0.25); } for (const i of inv.all()) { const m = i.def.kind === 'med', q = i.def.cap > 1 ? i.count / i.def.cap : 1; c[m ? 'med' : 'ammo'] += s * (m ? 0.25 : 0.12) * q; } };
  val(b, 1); val(a, -1); const A = a.slots.primary, B = b.slots.primary; if (A && B && A.id !== B.id) c.ammo += 1; return c;
}
export const iw = (it) => (it.rot ? it.def.h : it.def.w);
export const ih = (it) => (it.rot ? it.def.w : it.def.h);

// Contenedor en rejilla
export class Grid {
  constructor(w, h, name) { this.w = w; this.h = h; this.name = name; this.items = []; this.big = 0; } // big: la caja de un vehículo, donde caben las piezas pesadas
  occ(ignore) { const o = new Uint8Array(this.w * this.h); for (const it of this.items) { if (it === ignore) continue; for (let y = 0; y < ih(it); y++) for (let x = 0; x < iw(it); x++) o[(it.y + y) * this.w + it.x + x] = 1; } return o; }
  fits(it, x, y, rot = it.rot, ignore = it) {
    if (it.def.kind === 'heavy' && !this.big) return false;
    const w = rot ? it.def.h : it.def.w, h = rot ? it.def.w : it.def.h; if (x < 0 || y < 0 || x + w > this.w || y + h > this.h) return false;
    const o = this.occ(ignore); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (o[(y + j) * this.w + x + i]) return false; return true;
  }
  place(it, x, y, rot = it.rot) { if (!this.fits(it, x, y, rot)) return false; it.rot = rot; it.x = x; it.y = y; if (!this.items.includes(it)) this.items.push(it); it.parent = this; return true; }
  // busca hueco: primero sin girar, luego girado
  add(it) { for (const rot of [it.rot, !it.rot]) for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.fits(it, x, y, rot)) return this.place(it, x, y, rot); return false; }
  remove(it) { const i = this.items.indexOf(it); if (i >= 0) this.items.splice(i, 1); if (it.parent === this) it.parent = null; }
  weight() { return this.items.reduce((s, it) => s + itemKg(it), 0); }
}
export function itemKg(it) { let k = it.def.kg || 0.1; if (it.gun) k += (it.gun.sil ? 0.45 : 0) + (it.gun.grip ? 0.18 : 0) + (it.gun.las ? 0.21 : 0) + (it.gun.ilu ? 0.16 : 0); if (it.grid) k += it.grid.weight(); if (it.def.gun === 'at4' && !it.gun.chamber) return 0.1; if (it.def.kind === 'mag') k *= 0.35 + 0.65 * (it.count / it.def.cap); return k; }

// Inventario de un personaje: ranuras de equipo, portaplacas con portacargadores, bolsillos y mochila
export class Inventory {
  constructor() {
    this.slots = { primary: null, sidearm: null, launcher: null, helmet: null, armor: null, pack: null };
    this.rig = new Grid(5, 3, 'Portaplacas'); this.pockets = new Grid(4, 1, 'Bolsillos');
    this.quick = ['bandage', 'tourniquet', 'frag', 'ifak']; // atajos 4-7: tipo de objeto
  }
  get pack() { return this.slots.pack ? this.slots.pack.grid : null; }
  // contenedores de acceso rápido primero (recarga rápida), mochila después
  grids() { return [this.rig, this.pockets, this.pack].filter(Boolean); }
  all() { const out = []; for (const g of this.grids()) for (const it of g.items) out.push(it); return out; }
  add(it, prefer) { if (prefer && prefer.add(it)) return true; for (const g of this.grids()) if (g.add(it)) return true; return false; }
  // mejor cargador compatible (más balas), con su contenedor
  // el cargador elegido a mano tiene prioridad; si no, el del mismo tipo de munición con más balas (chaleco antes que mochila)
  bestMag(magType, pref) {
    if (this.nextMag && this.nextMag.parent && this.nextMag.count > 0 && this.nextMag.def.magType === magType && this.grids().includes(this.nextMag.parent)) { const m = this.nextMag; this.nextMag = null; return m; }
    let best = null, bs = -1e9; for (const g of this.grids()) for (const it of g.items) if (it.def.magType === magType && it.count > 0) { const sc = it.count + (it.ammo === pref ? 1000 : 0) - (g === this.pack ? 3 : 0); if (sc > bs) { bs = sc; best = it; } } return best; }
  // cartuchos sueltos de un calibre (cajas), con preferencia de tipo
  shells(cal, pref) { const am = (it) => it.ammo || it.def.ammo; let best = null; for (const it of this.all()) if (it.def.kind === 'ammo' && it.def.cal === cal && it.count > 0 && (!best || (am(it) === pref) > (am(best) === pref))) best = it; return best; }
  // tipos de munición que llevas para un arma (cargadores de su tipo o cartuchos de su calibre)
  ammoTypes(w) { const out = []; for (const it of this.all()) { const t = w.tube ? (it.def.kind === 'ammo' && it.def.cal === '12g' && it.count > 0 ? it.ammo || it.def.ammo : null) : it.def.magType === w.magType && it.count > 0 ? it.ammo : null; if (t && !out.includes(t)) out.push(t); } return out; }
  shellCount(cal) { let n = 0; for (const it of this.all()) if (it.def.kind === 'ammo' && it.def.cal === cal) n += it.count; return n; }
  mags(magType) { const out = []; for (const g of this.grids()) for (const it of g.items) if (it.def.magType === magType && it.count > 0) out.push(it.count); return out; }
  count(pred) { let n = 0; for (const it of this.all()) if (pred(it)) n += it.def.kind === 'med' ? it.uses : it.def.kind === 'ammo' ? it.count : 1; return n; }
  find(pred) { for (const g of this.grids()) for (const it of g.items) if (pred(it)) return it; return null; }
  meds() { const m = {}; for (const it of this.all()) if (it.def.kind === 'med') { m[it.def.med] = m[it.def.med] || { n: 0, items: [], def: it.def }; m[it.def.med].n += it.uses; m[it.def.med].items.push(it); } return m; }
  consume(it, n = 1) { if (it.def.kind === 'ammo') { it.count -= n; if (it.count <= 0 && it.parent) it.parent.remove(it); return; } if (it.def.kind === 'med') { it.uses -= n; if (it.uses <= 0 && it.parent) it.parent.remove(it); } else if (it.parent) it.parent.remove(it); }
  weight() { let k = 0; for (const s in this.slots) if (this.slots[s]) k += itemKg(this.slots[s]); return k + this.rig.weight() + this.pockets.weight(); }
}

// ---- roles del equipo
export const ROLES = {
  rifle: { name: 'Fusilero', tag: 'FUS', desc: 'Versátil y ligero. Más cargadores y granadas de mano; el que entra primero en las habitaciones.', stats: { fuego: 3, movilidad: 4, alcance: 3, apoyo: 2 },
    gear: { primary: 'w_m4', pack: 'pack_assault', rig: [['mag_stanag', 4], ['mag_stanag', 2, 'm995'], ['frag', 2]], pockets: [['bandage', 1], ['tourniquet', 1], ['frag', 1], ['mag_glock', 1]], packItems: [['claymore', 1], ['mag_stanag', 2], ['mag_stanag', 1, 'm856'], ['ammo_m995', 1], ['ifak', 1], ['bandage', 2], ['painkiller', 1], ['mag_glock', 1], ['frag', 1], ['stun', 2]] } },
  mg: { name: 'Ametrallador', tag: 'AMT', desc: 'M249 con cinta de 200. Fuego de supresión continuo; pesado y lento al recargar.', stats: { fuego: 5, movilidad: 2, alcance: 4, apoyo: 3 },
    gear: { primary: 'w_m249', pack: 'pack_mg', rig: [['frag', 1], ['mag_glock', 2]], pockets: [['bandage', 1], ['tourniquet', 1]], packItems: [['box_m249', 3], ['box_m249', 1, 'm995'], ['ifak', 1], ['bandage', 1], ['stun', 1]] } },
  gren: { name: 'Granadero', tag: 'GRA', desc: 'M4 con lanzagranadas M203: revienta posiciones tras cobertura de 30 a 150 m. Se usa con 3 o con V sin cambiar de arma.', stats: { fuego: 4, movilidad: 3, alcance: 4, apoyo: 3 },
    gear: { primary: 'w_m4gl', pack: 'pack_assault', rig: [['mag_stanag', 4], ['gl40', 4]], pockets: [['bandage', 1], ['tourniquet', 1], ['frag', 1], ['mag_glock', 1]], packItems: [['gl40', 8], ['mag_stanag', 2], ['ifak', 1], ['bandage', 1], ['stun', 1]] } },
  medic: { name: 'Médico', tag: 'MED', desc: 'Trata un 40 % más rápido y lleva material para todos: plasma, cirugía, férulas. Puede levantar a un compañero caído.', stats: { fuego: 2, movilidad: 4, alcance: 2, apoyo: 5 },
    gear: { primary: 'w_m4', pack: 'pack_med', rig: [['mag_stanag', 5], ['frag', 1]], pockets: [['tourniquet', 2], ['hemostatic', 2]], packItems: [['bandage', 6], ['tourniquet', 3], ['hemostatic', 4], ['splint', 3], ['painkiller', 2], ['ifak', 2], ['plasma', 3], ['surgical', 1], ['mag_stanag', 1], ['stun', 1]] } },
  dmr: { name: 'Tirador', tag: 'TIR', desc: 'Mk 14 EBR con visor: disparos precisos a larga distancia. Cadencia lenta, mal en espacios cerrados.', stats: { fuego: 3, movilidad: 3, alcance: 5, apoyo: 2 },
    gear: { primary: 'w_mk14', pack: 'pack_assault', rig: [['mag_m14', 4], ['mag_m14', 2, 'm993']], pockets: [['bandage', 1], ['tourniquet', 1], ['frag', 1], ['mag_glock', 1]], packItems: [['mag_m14', 2], ['ammo_m993', 1], ['ifak', 1], ['bandage', 1], ['painkiller', 1], ['mag_glock', 1]] } },
  ammo: { name: 'Municionero', tag: 'MUN', desc: 'Lleva munición para todo el equipo: cargadores de fusil, cintas, cartuchos y 40 mm. Se la pasa a quien va corto (K al lado de un compañero).', stats: { fuego: 3, movilidad: 2, alcance: 3, apoyo: 5 },
    gear: { primary: 'w_m4', pack: 'pack_ammo', rig: [['mag_stanag', 4], ['frag', 1]], pockets: [['bandage', 1], ['tourniquet', 1], ['mag_glock', 1]], packItems: [['claymore', 2], ['mag_stanag', 6], ['box_m249', 1], ['mag_m14', 3], ['ammo_buck', 2], ['ammo_slug', 1], ['gl40', 4], ['mag_glock', 2], ['ifak', 1]] } },
  at: { name: 'Antitanque', tag: 'ANT', desc: 'M4 y tres tubos AT4: HEAT contra blindaje, HEDP que estalla al otro lado de la pared y CS para abrir muros. Va muy cargado. Se saca con 3; J cambia de tubo; cuidado con el rebufo.', stats: { fuego: 5, movilidad: 1, alcance: 4, apoyo: 3 },
    gear: { primary: 'w_m4', launcher: 'w_at4', pack: 'pack_at', rig: [['mag_stanag', 5]], pockets: [['bandage', 1], ['tourniquet', 1], ['frag', 1], ['mag_glock', 1]], packItems: [['at4t', 1, 'at4hedp'], ['at4t', 1, 'at4cs'], ['mag_stanag', 2], ['ifak', 1], ['bandage', 1]] } },
  assault: { name: 'Asalto', tag: 'ASL', desc: 'Benelli M1014 para entrar en habitaciones: perdigones 00 a corta distancia y slugs para puertas y chapa. Se recarga cartucho a cartucho (R).', stats: { fuego: 5, movilidad: 4, alcance: 1, apoyo: 2 },
    gear: { primary: 'w_m1014', pack: 'pack_assault', rig: [['ammo_buck', 2], ['ammo_slug', 1], ['frag', 2]], pockets: [['bandage', 1], ['tourniquet', 1], ['frag', 1], ['mag_glock', 1]], packItems: [['ammo_buck', 2], ['ammo_slug', 1], ['ifak', 1], ['bandage', 2], ['mag_glock', 2], ['ammo_jhp9', 1], ['frag', 1], ['stun', 3]] } },
};
// el perro: sin armas ni mochila (sim/dog.js). No está en ROLE_ORDER: solo lo elige un jugador para sí
ROLES.k9 = { name: 'Perro', tag: 'K9', desc: 'Sin armas ni inventario: corre, huele, muerde y ladra. Encuentra bombas y gente escondida, sigue el rastro de un rehén y lleva munición y vendas en las alforjas.', stats: { fuego: 0, movilidad: 5, alcance: 1, apoyo: 4 }, gear: { primary: 'w_m4', pack: 'pack_assault', rig: [], pockets: [], packItems: [] } };
// el jefe de equipo solo se elige en las operaciones, donde lleva la dotación de su unidad (units.js); tampoco está en ROLE_ORDER
ROLES.leader = { name: 'Jefe de equipo', tag: 'JEF', desc: 'Dirige la entrada: fusil, aturdidoras y táser.', stats: ROLES.rifle.stats, gear: ROLES.rifle.gear };
export const ROLE_ORDER = ['rifle', 'mg', 'gren', 'medic', 'dmr', 'assault', 'at', 'ammo'];
// --- reparto de munición (municionero)
// De quien se simula en otra máquina no hay inventario aquí: netAmmo es lo que esa máquina cuenta de él dos veces por
// segundo ({ w: arma principal, gl: lleva lanzagranadas, n: cargadores de recambio }).
const needsOf = (a) => { if (a.remote) return a.netAmmo && WEAPONS[a.netAmmo.w] ? { w: WEAPONS[a.netAmmo.w], gl: !!a.netAmmo.gl, n: a.netAmmo.n } : null;
  const g = a.primary || (a.guns && a.guns[0]); if (!g || !a.inv) return null; const w = g.w; return { w, gl: !!g.gl, n: w.tube ? Math.floor(a.inv.shellCount('12g') / 8) : a.inv.mags(w.magType).length }; };
export const ammoState = (a) => { const q = needsOf(a); return q && { w: q.w.id, gl: q.gl ? 1 : 0, n: q.n }; };
// munición de recambio que le queda a alguien para su arma principal
export function spareAmmo(a) { const q = needsOf(a); return q ? q.n : 99; }
// con by, un municionero de los que llevan los cargadores contados: también ve lo que le queda a quien no tiene inventario o sirve un arma en trípode
export function lowAmmo(a, by) { if (by && by.ammoBag > 0) { const q = wantOf(a); return a.alive && !!q && q.n <= 1; } return a.alive && spareAmmo(a) <= 1; }
function wantOf(a) { const T = a.mount && !a.mount.v && a.mount.gun; if (T) return { w: T.w, n: T.mags.length, G: T }; const q = needsOf(a); if (q || a.remote) return q; const G = a.guns && a.guns[0]; return G ? { w: G.w, n: G.mags.length, G } : null; }
// los objetos que salen de una bolsa contada, a la medida de quien los recibe
const OF = {}; const magFor = (w) => (w.tube ? 'ammo_buck' : OF[w.magType] || (OF[w.magType] = Object.keys(ITEMS).find((k) => ITEMS[k].kind === 'mag' && ITEMS[k].magType === w.magType && ITEMS[k].cap === w.mag) || Object.keys(ITEMS).find((k) => ITEMS[k].kind === 'mag' && ITEMS[k].magType === w.magType)));
function fromBag(g, giver, recv) {
  const q = wantOf(recv); if (!q) return 0; const n = Math.min(3, giver.ammoBag); if (q.G) { for (let k = 0; k < n; k++) q.G.mags.push(q.w.mag); giver.ammoBag -= n; return n; }
  const id = magFor(q.w); if (!id) return 0; const items = Array.from({ length: n }, () => mkItem(id)); giver.ammoBag -= n; if (recv.remote) { recv.netAmmo.n += n; g.net.sendSupply(giver, recv, items); return n; } const left = receiveItems(recv, items).length; giver.ammoBag += left; return n - left;
}
const isMain = (it, w) => (w.tube ? it.def.kind === 'ammo' && it.def.cal === '12g' : it.def.magType === w.magType && it.count > 0);
// ¿le sirve este objeto a quien lo recibe? (cargador de su tipo, caja de su calibre, o 40 mm si lleva lanzagranadas)
export function suits(it, recv) { const q = needsOf(recv); return !!q && (isMain(it, q.w) || (q.gl && it.def.magType === '40mm')); }
// lo que el municionero puede pasar para el arma de otro: hasta 3 cargadores (o cajas) y 2 granadas de 40 mm
function suppliesFor(giver, recv) { const q = needsOf(recv); if (!q || !giver.inv) return []; const all = giver.inv.all();
  return all.filter((it) => isMain(it, q.w)).slice(0, 3).concat(q.gl ? all.filter((it) => it.def.magType === '40mm').slice(0, 2) : []); }
// share: se lo han pedido a uno que no es municionero, y le sobra
export function canSupply(giver, recv, share) { if (giver === recv) return false; if (giver.ammoBag > 0) { const q = wantOf(recv); return !!q && (!!q.G || !!magFor(q.w)); } return giver.role === 'ammo' ? suppliesFor(giver, recv).length > 0 : !!share && spares(giver, recv).length > 0; }
// lo que puede ceder un compañero cualquiera: un cargador, o dos si va sobrado, sin quedarse con menos de tres
function spares(giver, recv) { const q = needsOf(recv); if (!q || !giver.inv) return []; const L = giver.inv.all().filter((it) => isMain(it, q.w)), n = q.w.tube ? L.length - 1 : L.length - 3; return n > 0 ? L.slice(-Math.min(2, n)) : []; }
// mete los objetos en el inventario de alguien de esta máquina; devuelve los que no caben
export function receiveItems(recv, items) { const left = items.filter((it) => !recv.inv.add(it)); recv.syncMags?.(); return left; }
// el municionero suelta los objetos y los recibe el otro, aquí o en su máquina. Devuelve cuántos cambian de manos
export function supply(g, giver, recv) {
  if (giver.ammoBag > 0) return fromBag(g, giver, recv); const items = (giver.role === 'ammo' ? suppliesFor(giver, recv) : spares(giver, recv)).filter((it) => it.parent); if (!items.length) return 0; for (const it of items) it.parent.remove(it);
  if (recv.remote) { recv.netAmmo.n += items.length; g.net.sendSupply(giver, recv, items); giver.syncMags?.(); return items.length; }
  const left = receiveItems(recv, items); for (const it of left) giver.inv.add(it); giver.syncMags?.(); return items.length - left.length;
}
// el resto del equipo: complementa el rol del jugador
export const SQUAD_MAX = 8; // operadores de Falcon que salen de una vez, contando a los jugadores (reclutando por el camino se puede llegar a TEAM_MAX)
export function squadRoles(playerRole) { return ['mg', 'medic', 'gren', 'rifle', 'assault', 'dmr'].filter((r) => r !== playerRole).slice(0, 3); }

// tipos de munición que admite el arma principal del rol (el primero es el estándar)
export function ammoChoices(role) { const it = mkItem(ROLES[role].gear.primary), w = it.gun?.w; if (!w) return []; const cal = w.tube ? '12g' : CAL[w.magType]; if (!cal) return []; return Object.values(AMMO).filter((A) => A.cal === cal && ITEMS['ammo_' + A.id]).map((A) => A.id); }
export function buildLoadout(role, ammo, gear) { const inv = buildLoadout0(role, gear); if (ammo && ammo !== 'mix') setLoadAmmo(inv, ammo); return inv; }
// toda la munición del arma principal pasa a ser del tipo elegido (cargadores o cajas de cartuchos)
function setLoadAmmo(inv, ammo) { const P = inv.slots.primary, w = P?.gun?.w, A = AMMO[ammo]; if (!w || !A) return; const cal = w.tube ? '12g' : CAL[w.magType]; if (A.cal !== cal) return;
  for (const it of inv.all()) { if (w.tube) { if (it.def.kind === 'ammo' && it.def.cal === '12g' && it.def.ammo !== ammo) { const par = it.parent, x = it.x, y = it.y, rot = it.rot, n = mkItem('ammo_' + ammo); par.remove(it); if (!(par.fits(n, x, y, rot) && par.place(n, x, y, rot))) par.add(n) || inv.add(n); } } else if (it.def.kind === 'mag' && it.def.magType === w.magType) it.ammo = ammo; }
  P.gun.ammo = ammo; }
function buildLoadout0(role, gear) {
  const R = gear || ROLES[role].gear, inv = new Inventory();
  inv.slots.primary = mkItem(R.primary); if (R.side !== null) inv.slots.sidearm = mkItem(R.side || 'w_g19'); if (R.launcher) inv.slots.launcher = mkItem(R.launcher); inv.slots.helmet = mkItem('helmet'); inv.slots.armor = mkItem('armor'); inv.slots.pack = mkItem(R.pack);
  // [objeto, cantidad, munición opcional]
  const mk = (id, am) => mkItem(id, am ? { ammo: am } : {});
  for (const [id, n, am] of R.rig) for (let k = 0; k < n; k++) inv.rig.add(mk(id, am)) || inv.pack.add(mk(id, am));
  for (const [id, n, am] of R.pockets) for (let k = 0; k < n; k++) inv.pockets.add(mk(id, am)) || inv.pack.add(mk(id, am));
  for (const [id, n, am] of R.packItems) for (let k = 0; k < n; k++) inv.pack.add(mk(id, am));
  if (R.loaded) inv.slots.primary.gun.ammo = R.loaded;
  if (role === 'medic') inv.quick = ['bandage', 'tourniquet', 'hemostatic', 'plasma'];
  return inv;
}
// botín de un miliciano: su arma con lo que quede en ella, los cargadores que llevaba y algo más
// lo que lleva encima un miliciano, puesto en su sitio: para manejarlo desde Zeus igual que al propio operador
export function fieldKit(a) {
  const inv = new Inventory(), [P, Q] = a.guns, put = (id, d) => ITEMS[id] && inv.add(mkItem(id, d)); inv.slots.pack = mkItem('pack_assault'); if (a.health.helmet) inv.slots.helmet = mkItem('helmet'); if (a.health.plateClass) inv.slots.armor = mkItem('armor'); /* lo que lleva puesto sigue puesto */ if (P && ITEMS['w_' + P.id]) inv.slots.primary = mkItem('w_' + P.id, { gun: P }); if (Q && ITEMS['w_' + Q.id]) inv.slots.launcher = mkItem('w_' + Q.id, { gun: Q });
  for (const gun of a.guns) for (const n of gun.mags) { const m = gun.id === 'rpk' ? 'mag_rpk45' : MAGITEM[MAGTYPE[gun.id]]; if (m) put(m, { count: Math.min(n, ITEMS[m].cap), ammo: gun.ammo }); }
  for (let k = 0; k < Math.max(1, a.grenades || 0); k++) put('frag'); for (let k = 0; k < Math.max(2, a.bandages || 0); k++) put('bandage'); put('tourniquet'); put('painkiller'); return inv;
}
export function lootOf(actor, rng) {
  const g = new Grid(8, 6, 'Cuerpo');
  for (const gun of actor.guns) { if (ITEMS['w_' + gun.id] && !gun.void) g.add(mkItem('w_' + gun.id, { gun }));
    for (const n of gun.void && actor.out9 ? actor.out9.mags : gun.mags) { const mi = gun.id === 'rpk' ? 'mag_rpk45' : MAGITEM[MAGTYPE[gun.id]]; if (mi) g.add(mkItem(mi, { count: Math.min(n, ITEMS[mi].cap), ammo: gun.ammo })); } }
  if (actor.grenades > 0) for (let k = 0; k < actor.grenades; k++) g.add(mkItem('frag'));
  if (actor.bandages > 0 && rng() < 0.6) g.add(mkItem('bandage')); if (actor.kit && actor.kit.medpack) for (const id of ['ifak', 'bandage', 'bandage', 'hemostatic', 'tourniquet']) g.add(mkItem(id));
  if (rng() < 0.15) g.add(mkItem('painkiller', { uses: 1 + ((rng() * 3) | 0) }));
  return g;
}
export { WEAPONS };
