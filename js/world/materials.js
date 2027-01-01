// Tablas de materiales: un único lugar donde se define cómo responde cada material
// a balas (resistencia en J/m, dureza para rebotes), a la vista, al sonido y a los pasos.

// Materiales de suelo (render + pisadas)
export const GM = { SAND: 0, DIRT: 1, GRAVEL: 2, ASPHALT: 3, PAVER: 4, CURB: 5, SLAB: 6, TILE: 7, WOODF: 8, GRASS: 9, RUBBLE: 10, GARAGE: 11, TERRAZZO: 12, THRESH: 13, ROCK: 14, SLOPE: 15, WATER: 16, CARPET: 17, LINO: 18, PLATE: 19, MARBLE: 20 };
export const STEP = ['sand', 'dirt', 'gravel', 'asphalt', 'concrete', 'concrete', 'concrete', 'tile', 'wood', 'dirt', 'gravel', 'concrete', 'tile', 'concrete', 'gravel', 'dirt', 'water', 'wood', 'tile', 'concrete', 'tile'];
// Sonido/partículas de impacto contra el suelo
export const GROUND_HIT = ['sand', 'dirt', 'dirt', 'asphalt', 'concrete', 'concrete', 'concrete', 'tile', 'wood', 'dirt', 'dirt', 'concrete', 'tile', 'concrete', 'dirt', 'dirt', 'dirt', 'wood', 'tile', 'concrete', 'tile'];

// Materiales sólidos
export const SM = {
  NONE: 0, PLASTER: 1, ADOBE: 2, BLOCK: 3, CONCRETE: 4, BRICK: 5, SHEET: 6, ROOF: 7, DOOR_WOOD: 8, DOOR_METAL: 9,
  SANDBAG: 10, HESCO: 11, FENCE: 12, FOLIAGE: 13, TRUNK: 14, AWNING: 15, WOOD: 16, VEHICLE: 17, ENGINE: 18,
  STEEL: 19, FABRIC: 20, PLASTIC: 21, STONE: 22, APPLIANCE: 23, TIRE: 24, CARDBOARD: 25, GLASS: 26,
  // solo en paneles de vehículos (no hay celdas de estos): su resistencia es la del metal macizo, no la de un volumen hueco
  RHA: 27, PLATE: 28, ALU: 29, BGLASS: 30,
};
// res: energía (J) que absorbe cada metro atravesado. hard: propensión al rebote (0-1).
// snd: familia de sonido de impacto. fx: estilo de partículas. opq: bloquea la vista.
// tl: transmisión acústica al atravesarlo (0 = aislante, 1 = transparente). block: bloquea el paso.
const T = (res, hard, snd, fx, opq, tl, block, chip) => ({ res, hard, snd, fx, opq, tl, block, chip });
export const SMP = [];
SMP[SM.NONE] = T(0, 0, 'none', 'none', 0, 1, 0, 0);
SMP[SM.PLASTER] = T(5600, 0.55, 'plaster', 'plaster', 1, 0.07, 1, 0xd8ccb4);
SMP[SM.ADOBE] = T(3000, 0.15, 'adobe', 'adobe', 1, 0.05, 1, 0xb59670);
SMP[SM.BLOCK] = T(6500, 0.6, 'concrete', 'concrete', 1, 0.06, 1, 0x9c9a94);
SMP[SM.CONCRETE] = T(15000, 0.9, 'concrete', 'concrete', 1, 0.03, 1, 0xb6b2a8);
SMP[SM.BRICK] = T(7200, 0.7, 'brick', 'brick', 1, 0.06, 1, 0xa8633f);
SMP[SM.SHEET] = T(1500, 0.85, 'metal', 'metal', 1, 0.3, 1, 0x8a8f92);
SMP[SM.ROOF] = T(15000, 0.8, 'concrete', 'concrete', 1, 0.04, 1, 0xb0aca2);
SMP[SM.DOOR_WOOD] = T(2400, 0.1, 'wood', 'wood', 1, 0.35, 1, 0x7a5434);
SMP[SM.DOOR_METAL] = T(5000, 0.8, 'metalDoor', 'metal', 1, 0.2, 1, 0x6a6f72);
SMP[SM.SANDBAG] = T(9500, 0.05, 'sandbag', 'sand', 1, 0.04, 1, 0xa89474);
SMP[SM.HESCO] = T(12000, 0.05, 'sandbag', 'sand', 1, 0.03, 1, 0xa89474);
SMP[SM.FENCE] = T(60, 0.3, 'fence', 'metal', 0, 0.95, 1, 0x888888);
SMP[SM.FOLIAGE] = T(40, 0, 'foliage', 'foliage', 0, 0.9, 0, 0x6a7a3a);
SMP[SM.TRUNK] = T(4200, 0.15, 'wood', 'wood', 1, 0.3, 1, 0x6a5038);
SMP[SM.AWNING] = T(30, 0, 'fabric', 'fabric', 1, 0.9, 0, 0xb0a080);
SMP[SM.WOOD] = T(2600, 0.1, 'wood', 'wood', 1, 0.4, 1, 0x8a6440);
SMP[SM.VEHICLE] = T(1150, 0.7, 'vehicle', 'metal', 1, 0.25, 1, 0x7a7a7a);
SMP[SM.ENGINE] = T(9000, 0.9, 'metal', 'metal', 1, 0.1, 1, 0x555555);
SMP[SM.STEEL] = T(5200, 0.85, 'metal', 'metal', 1, 0.15, 1, 0x707478);
SMP[SM.FABRIC] = T(650, 0, 'fabric', 'fabric', 1, 0.5, 1, 0x8a7a6a);
SMP[SM.PLASTIC] = T(900, 0.1, 'plastic', 'plastic', 1, 0.6, 1, 0x3a6a8a);
SMP[SM.STONE] = T(9000, 0.85, 'concrete', 'concrete', 1, 0.05, 1, 0xa09a90);
SMP[SM.APPLIANCE] = T(2600, 0.7, 'metal', 'metal', 1, 0.2, 1, 0xd0d0cc);
SMP[SM.TIRE] = T(3500, 0.05, 'rubber', 'rubber', 1, 0.2, 1, 0x222222);
SMP[SM.CARDBOARD] = T(250, 0, 'cardboard', 'paper', 1, 0.7, 1, 0xa88a5a);
SMP[SM.GLASS] = T(60, 0, 'glass', 'glass', 0, 0.5, 1, 0xcfe4ea);
SMP[SM.RHA] = T(230000, 0.95, 'metal', 'metal', 1, 0.05, 1, 0x6a6f66);
SMP[SM.PLATE] = T(120000, 0.8, 'vehicle', 'metal', 1, 0.2, 1, 0x80827a);
SMP[SM.ALU] = T(60000, 0.65, 'vehicle', 'metal', 1, 0.2, 1, 0x8a8c80);
SMP[SM.BGLASS] = T(70000, 0.35, 'glass', 'glass', 0, 0.3, 1, 0xbfd4d8);
// Materiales que el shader de suelo dibuja como "coronación" de estructura
export const isStructTop = (m) => m >= 1 && m <= 6;
// Paletas de enlucido para muros (también usadas en el shader con el mismo índice)
export const WALL_PAL = 8;
// Calle de tierra apisonada: GM.DIRT con la variante TRACK + ángulo de la calle (de 0 a 63, media vuelta), que es hacia donde van las rodadas
export const TRACK = 8, trackOf = (a) => TRACK + (((Math.round((a / Math.PI) * 64) % 64) + 64) % 64);
