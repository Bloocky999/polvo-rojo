// El repertorio de Zeus en las operaciones de unidad: policías con lo que lleva su unidad, sospechosos, rehenes, pruebas, explosivos, muebles y coches
// patrulla. Nada de la guerra. Solo datos; quién ve qué lo decide catalog() en zeusCat.js y cómo entra cada cosa en el caso, raid.js.
//   u: unidad a la que pertenece · crim: sospechoso · will: aguante, de 0 (se entrega) a 1 (nunca) · vest: chaleco · lo: ropa (como look en cases.js)
//   tied, hurt: rehén atado, herido · st: solo en los casos con ese estilo
const WHO = { swat: { rifle: 'hk416', smg: 'mp5', side: 'stac' }, gsg9: { rifle: 'hk416', smg: 'mp7', side: 'g17' }, geo: { rifle: 'g36c', smg: 'mp5', side: 'p320' } }, CAP = { head: 'beanie', hat: 'balaclava' };
export const OUNITS = {}, OGROUPS = {};
for (const [u, W] of Object.entries(WHO)) {
  const O = (k, n, w, o) => (OUNITS[`${u}_${k}`] = Object.assign({ n, side: 0, w, u, op: 1 }, o)), G = (k, n, L) => (OGROUPS[`${u}_g_${k}`] = { n, side: 0, op: 1, u: L.map((q) => `${u}_${q}`) });
  O('asal', 'Asaltante', W.rifle, { d: 'Entra primero' }); O('jefe', 'Jefe de equipo', W.rifle, { r: 'leader', d: 'Manda a su grupo' }); O('esc', 'Escopeta', 'm1014', { d: 'Manda en corto' }); O('smg', 'Subfusil', W.smg, { d: 'Pasillos y habitaciones' }); O('escudo', 'Escudo', W.side, { r: 'mg', d: 'Para de frente lo que venga' }); O('med', 'Sanitario', W.smg, { r: 'medic', d: 'Cura a los vuestros' });
  O('bolas', 'Escopeta de goma', 'm870', { am: 'bean', soft: 1, d: 'Reduce sin matar' }); O('fn', 'FN 303', 'fn303', { soft: 1, d: 'Reduce sin matar' });
  G('ent', 'Equipo de entrada', ['jefe', 'escudo', 'asal', 'esc', 'med']); G('par', 'Pareja', ['asal', 'smg']); G('soft', 'Equipo sin letales', ['fn', 'bolas', 'fn']); G('cerco', 'Cerco exterior', ['jefe', 'asal', 'asal', 'smg']);
}
const C = (k, n, w, will, o) => (OUNITS[k] = Object.assign({ n, side: 1, w, will, crim: 1, op: 1 }, o)), B = (k, n, o) => (OUNITS[k] = Object.assign({ n, side: 2, by: 1, op: 1 }, o)), G = (k, n, side, u, o) => (OGROUPS[k] = Object.assign({ n, side, op: 1, u }, o));
C('c_nerv', 'Asustado, con pistola', 'g19', 0.08, { lo: { cut: 'chandal' } }); C('c_pist', 'Con pistola', 'g19', 0.4); C('c_rev', 'Con revólver', 'rev', 0.4); C('c_esc', 'Con escopeta', 'm870', 0.6); C('c_uzi', 'Con subfusil', 'uzi', 0.6); C('c_ak', 'Con fusil AK-74', 'ak74', 0.7); C('c_akm', 'Con fusil AKM', 'akm', 0.7);
C('c_enc', 'Encapuchado con subfusil', 'uzi', 0.65, { lo: CAP }); C('c_ence', 'Encapuchado con escopeta', 'm870', 0.65, { lo: CAP }); C('c_cha', 'Con chaleco y fusil', 'ak74', 0.8, { vest: 1 }); C('c_guar', 'Guardaespaldas', 'g19', 0.7, { vest: 1, lo: { cut: 'camisa', head: 'bare' } }); C('c_tir', 'Tirador en una ventana', 'svd', 0.75, { r: 'dm' }); C('c_jefe', 'Cabecilla', 'ak74', 0.9, { r: 'leader', vest: 1, lo: { cut: 'cuero', head: 'bare' } });
B('p_civ', 'Civil', { who: 'Civil' }); B('p_muj', 'Mujer', { who: 'Civil', lo: { woman: 1 } }); B('p_may', 'Persona mayor', { who: 'Civil', lo: { old: 1 } }); B('p_reh', 'Rehén atado', { who: 'Rehén', tied: 1 }); B('p_rehm', 'Mujer atada', { who: 'Rehén', tied: 1, lo: { woman: 1 } }); B('p_her', 'Rehén herido', { who: 'Rehén', tied: 1, hurt: 1 }); B('p_mono', 'Rehén vestido como ellos', { who: 'Rehén', tied: 1, mono: 1, st: 'mono' });
G('cg_par', 'Pareja', 1, ['c_pist', 'c_rev']); G('cg_atr', 'Atracadores', 1, ['c_enc', 'c_ence', 'c_enc', 'c_ence']); G('cg_ban', 'Banda', 1, ['c_esc', 'c_pist', 'c_uzi', 'c_rev']); G('cg_esc', 'Escolta armada', 1, ['c_cha', 'c_guar', 'c_guar']); G('cg_jefe', 'Cabecilla y los suyos', 1, ['c_jefe', 'c_cha', 'c_uzi', 'c_esc']);
G('pg_cli', 'Grupo de civiles', 2, ['p_civ', 'p_muj', 'p_may']); G('pg_reh', 'Rehenes atados', 2, ['p_reh', 'p_rehm', 'p_reh', 'p_rehm']);
G('cg_coche', 'Coche con tres dentro', 1, ['c_pist', 'c_uzi', 'c_esc'], { v: 'coche' }); G('cg_cam', 'Camioneta con cuatro dentro', 1, ['c_rev', 'c_ak', 'c_esc', 'c_uzi'], { v: 'camioneta' });
export const OVEHS = { coche: 'Turismo', camioneta: 'Camioneta' };
// lo que pone el informe final de una prueba colocada a mano
export const WHAT = { ev_arma: 'Armas', ev_dinero: 'Dinero en efectivo', ev_droga: 'Droga', ev_movil: 'Un teléfono', ev_portatil: 'Un ordenador', ev_papeles: 'Documentos', ev_joyas: 'Joyas' };
export const OPROPS = [
  ['Pruebas', [['ev_arma', 'Armas'], ['ev_dinero', 'Dinero'], ['ev_droga', 'Droga'], ['ev_movil', 'Teléfono'], ['ev_portatil', 'Ordenador portátil'], ['ev_papeles', 'Documentos'], ['ev_joyas', 'Joyas']]],
  ['Amenazas', [['bomba', 'Explosivo con reloj']]],
  ['De la unidad', [['patrulla', 'Coche patrulla'], ['bearcat', 'Blindado de la unidad'], ['cinta', 'Cinta policial'], ['jersey', 'Barrera de hormigón']]],
  ['Coches aparcados', [['car_sedan', 'Turismo'], ['car_suv', 'Todoterreno'], ['car_pickup', 'Camioneta'], ['car_van', 'Furgoneta']]],
  ['Para atrincherarse', [['ropero', 'Armario'], ['librero', 'Librería'], ['tresillo', 'Sofá'], ['mesa', 'Mesa'], ['escritorio', 'Escritorio'], ['nevera', 'Nevera'], ['archivo', 'Archivador'], ['taquilla', 'Taquilla'], ['estante', 'Estantería metálica'], ['cama', 'Cama'], ['silla', 'Silla']]],
  ['Almacén y negocio', [['crate', 'Caja de madera'], ['pallet', 'Palé'], ['barrel', 'Bidón'], ['container', 'Contenedor'], ['cajafuerte', 'Caja fuerte'], ['expositor', 'Expositor'], ['vitrina', 'Vitrina'], ['mesalab', 'Mesa de laboratorio'], ['fardos', 'Fardos'], ['servidor', 'Armario de servidores']]],
];
export const OCOMPS = {
  ok_control: { n: 'Control policial', L: [['patrulla', 0, -3.1, 0.5], ['patrulla', 0, 3.1, -0.5], ['cinta', 3.4, -1.5, 1.57], ['cinta', 3.4, 1.5, 1.57]] },
  ok_mando: { n: 'Puesto de mando', L: [['bearcat', 0, 0, 0], ['patrulla', -0.6, 3.4, 0.2], ['mesa', 4.6, 0, 1.57], ['cinta', 6.6, -1.5, 1.57], ['cinta', 6.6, 1.5, 1.57]] },
  ok_barri: { n: 'Barricada de muebles', L: [['ropero', 0, -1.3, 1.57], ['mesa', 0.1, 0.2, 1.5], ['archivo', -0.1, 1.45, 1.66], ['silla', -0.9, 0.5, 0.6]] },
  ok_alijo: { n: 'Alijo', L: [['fardos', 0, -0.6, 0], ['fardos', 0, 0.45, 0.1], ['ev_droga', 1.1, -0.5, 0.2], ['ev_dinero', 1.1, 0.3, -0.2], ['ev_arma', 1.9, 0, 1.4]] },
  ok_lab: { n: 'Laboratorio de drogas', L: [['mesalab', 0, -1.3, 0], ['mesalab', 0, 1.3, 0], ['barrel', -1.7, -1.2, 0], ['barrel', -1.7, 1.2, 0], ['ev_droga', 0.2, 0, 0.3]] },
  ok_arse: { n: 'Armas escondidas', L: [['crate', 0, -0.7, 0], ['crate', 0.1, 0.6, 0.15], ['ev_arma', 1.1, -0.5, 0.1], ['ev_arma', 1.1, 0.4, -0.1]] },
};
export const OTOOLS = {
  o_stun: { n: 'Aturdidora', s: 'Deja sin reaccionar a quien la vea', r: 5, i: 'bengala' }, o_cs: { n: 'Gas', s: 'CS: quien no lleve máscara no puede pelear', r: 5, i: 'humo' }, o_humo: { n: 'Humo', s: 'Un bote: tapa la vista', r: 5, i: 'humo' },
  o_tbom: { n: 'Trampa en una puerta', s: 'Estalla al abrirla; sobre una puerta cerrada', r: 1.6, i: 'minas' }, o_tala: { n: 'Alarma en una puerta', s: 'Avisa a los de dentro al abrirla', r: 1.6, i: 'info' },
  o_luz: { n: 'Cortar la luz', s: 'A oscuras todo el edificio. No vuelve', i: 'batt' }, o_alar: { n: 'Dar la alarma', s: 'Los de dentro ya saben que estáis', i: 'caza' }, o_rin: { n: 'Que se entreguen', s: 'Los sospechosos en 5 m sueltan el arma', r: 5, i: 'captura' },
  boom: { n: 'Explosión', s: 'Como una carga de demolición', r: 6, i: 'destruir' },
};
export const OTASKS = ['Registrar', 'Detener', 'Rescatar', 'Asegurar', 'Desactivar', 'Recoger', 'Vigilar', 'Reunirse'];
