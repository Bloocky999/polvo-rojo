// Catálogo físico de objetos: huella, altura, material y comportamiento.
// El aspecto visual de cada tipo lo pinta render/paint.js con el mismo nombre.
import { SM } from './materials.js';
import { F_PROP } from './grid.js';

// w = largo (eje local x), d = fondo (eje local y), h = altura en metros.
// layer: 'low' (bajo techos/personajes) o 'high' (copas, toldos, cosas en azotea).
// over: estructura elevada con hueco debajo (toldos, copas) [zLo, zHi, material, radio/escala]
// mound: montón (escombros, arena, piedras): la altura cae hacia los bordes, hasta esa fracción de la huella; así la sombra es la del dibujo
// hp: destructible (impactos que aguanta). circle: huella circular de radio w/2.
export const CAT = {
  car_sedan: { w: 4.5, d: 1.8, h: 1.45, mat: SM.VEHICLE, engine: 1.0 },
  car_suv: { w: 4.8, d: 1.95, h: 1.8, mat: SM.VEHICLE, engine: 1.0 },
  car_pickup: { w: 5.25, d: 1.9, h: 1.8, mat: SM.VEHICLE, engine: 1.1 },
  car_van: { w: 5.0, d: 2.0, h: 2.1, mat: SM.VEHICLE, engine: 0.9 },
  car_wreck: { w: 4.4, d: 1.8, h: 1.25, mat: SM.VEHICLE, engine: 1.0 },
  bus_wreck: { w: 11.0, d: 2.55, h: 3.0, mat: SM.VEHICLE, engine: 1.4 },
  motorbike: { w: 1.95, d: 0.7, h: 1.1, mat: SM.VEHICLE },
  container: { w: 6.06, d: 2.44, h: 2.6, mat: SM.SHEET },
  jersey: { w: 3.0, d: 0.62, h: 0.82, mat: SM.STONE },
  twall: { w: 1.5, d: 0.62, h: 3.6, mat: SM.STONE },
  // obras de tierra y obstáculos de las posiciones enemigas
  berm: { w: 2.6, d: 1.05, h: 1.12, mat: SM.HESCO },
  trench: { w: 2.8, d: 1.5, h: 0, mat: 0 },
  hedgehog: { w: 1.0, d: 1.0, h: 1.0, mat: SM.STEEL, circle: 1 },
  wire: { w: 3.0, d: 0.8, h: 0.72, mat: SM.FENCE, hp: 90 },
  camo_net: { w: 6.4, d: 5.4, h: 0, mat: SM.AWNING, over: [2.5, 2.56, SM.FENCE, 0.9] },
  sandbags: { w: 1.25, d: 0.6, h: 1.05, mat: SM.SANDBAG },
  hesco: { w: 1.05, d: 1.05, h: 2.2, mat: SM.HESCO },
  barrel: { w: 0.6, d: 0.6, h: 0.9, mat: SM.STEEL, circle: 1 },
  crate: { w: 1.0, d: 0.8, h: 0.8, mat: SM.WOOD, hp: 9 },
  crate_s: { w: 0.62, d: 0.42, h: 0.42, mat: SM.WOOD, hp: 5 },
  ammo: { w: 0.9, d: 0.45, h: 0.45, mat: SM.WOOD, hp: 6 },
  pallet: { w: 1.2, d: 1.0, h: 0.15, mat: SM.WOOD },
  boxes: { w: 1.2, d: 1.0, h: 1.15, mat: SM.CARDBOARD, hp: 5 },
  tires: { w: 0.74, d: 0.74, h: 0.8, mat: SM.TIRE, circle: 1 },
  gascyl: { w: 0.32, d: 0.32, h: 1.2, mat: SM.STEEL, circle: 1 },
  generator: { w: 1.6, d: 0.9, h: 1.2, mat: SM.STEEL, emitter: 'generator' },
  ac_unit: { w: 0.85, d: 0.42, h: 0.6, mat: SM.APPLIANCE, emitter: 'ac' },
  water_tank: { w: 1.1, d: 1.1, h: 1.3, mat: SM.PLASTIC, circle: 1 },
  dish: { w: 0.8, d: 0.8, h: 0.6, mat: SM.STEEL },
  palm: { w: 0.45, d: 0.45, h: 5.6, mat: SM.TRUNK, circle: 1, over: [4.3, 6.2, SM.FOLIAGE, 3.1] },
  olive: { w: 0.4, d: 0.4, h: 2.2, mat: SM.TRUNK, circle: 1, over: [1.9, 4.0, SM.FOLIAGE, 2.4] },
  shrub: { w: 1.3, d: 1.3, h: 0.9, mat: SM.FOLIAGE, circle: 1 },
  lamp: { w: 0.24, d: 0.24, h: 7.0, mat: SM.STEEL, circle: 1 },
  pole: { w: 0.3, d: 0.3, h: 8.0, mat: SM.TRUNK, circle: 1 },
  stall: { w: 2.0, d: 1.1, h: 0.9, mat: SM.WOOD, over: [2.3, 2.45, SM.AWNING, 1.2] },
  awning: { w: 7.0, d: 1.8, h: 0, mat: SM.AWNING, over: [2.5, 2.6, SM.AWNING, 1] },
  chair_p: { w: 0.5, d: 0.5, h: 0.8, mat: SM.PLASTIC, hp: 2 },
  table_p: { w: 0.9, d: 0.9, h: 0.72, mat: SM.PLASTIC, circle: 1, hp: 3 },
  bench: { w: 1.8, d: 0.45, h: 0.45, mat: SM.STONE },
  trash: { w: 1.4, d: 1.0, h: 0.22, mat: SM.CARDBOARD, mound: 0.95 },
  rubble: { w: 2.4, d: 1.8, h: 0.7, mat: SM.STONE, mound: 0.82 },
  bed: { w: 2.0, d: 1.0, h: 0.55, mat: SM.FABRIC },
  mattress: { w: 1.9, d: 0.9, h: 0.18, mat: SM.FABRIC },
  rug: { w: 3.0, d: 2.0, h: 0, mat: 0 },
  cushions: { w: 3.0, d: 0.62, h: 0.35, mat: SM.FABRIC },
  low_table: { w: 1.0, d: 0.6, h: 0.38, mat: SM.WOOD },
  table: { w: 1.6, d: 0.9, h: 0.76, mat: SM.WOOD },
  chair: { w: 0.45, d: 0.45, h: 0.9, mat: SM.WOOD, hp: 3 },
  sofa: { w: 2.0, d: 0.86, h: 0.85, mat: SM.FABRIC },
  armchair: { w: 0.86, d: 0.86, h: 0.85, mat: SM.FABRIC },
  tv: { w: 1.2, d: 0.45, h: 0.6, mat: SM.WOOD },
  wardrobe: { w: 1.2, d: 0.6, h: 2.0, mat: SM.WOOD },
  shelf: { w: 1.0, d: 0.4, h: 1.8, mat: SM.WOOD },
  counter: { w: 3.0, d: 0.62, h: 0.9, mat: SM.WOOD },
  fridge: { w: 0.72, d: 0.7, h: 1.8, mat: SM.APPLIANCE },
  desk: { w: 1.4, d: 0.7, h: 0.76, mat: SM.WOOD },
  office_chair: { w: 0.62, d: 0.62, h: 1.0, mat: SM.PLASTIC, hp: 3 },
  cabinet: { w: 0.5, d: 0.62, h: 1.3, mat: SM.STEEL },
  workbench: { w: 2.0, d: 0.72, h: 0.92, mat: SM.WOOD },
  toolchest: { w: 0.72, d: 0.5, h: 1.0, mat: SM.STEEL },
  rack: { w: 2.7, d: 1.05, h: 4.0, mat: SM.STEEL },
  forklift: { w: 2.45, d: 1.15, h: 2.1, mat: SM.ENGINE },
  shop_counter: { w: 3.0, d: 0.62, h: 1.0, mat: SM.WOOD },
  shop_shelf: { w: 3.0, d: 0.45, h: 1.9, mat: SM.STEEL },
  bunk: { w: 2.0, d: 0.9, h: 1.7, mat: SM.STEEL },
  radio_desk: { w: 1.4, d: 0.7, h: 0.8, mat: SM.WOOD },
  cot: { w: 1.9, d: 0.72, h: 0.45, mat: SM.FABRIC },
  pump: { w: 0.9, d: 0.52, h: 1.9, mat: SM.STEEL },
  scaffold: { w: 6.0, d: 1.0, h: 0.15, mat: SM.STEEL, over: [2.0, 2.12, SM.WOOD, 1] },
  bags: { w: 1.2, d: 0.8, h: 0.55, mat: SM.SANDBAG },
  sandpile: { w: 3.0, d: 2.4, h: 1.0, mat: SM.STONE, mound: 1 },
  gravel: { w: 2.6, d: 2.2, h: 0.8, mat: SM.STONE, mound: 1 },
  wheelbarrow: { w: 1.4, d: 0.62, h: 0.6, mat: SM.STEEL },
  mixer: { w: 1.8, d: 1.2, h: 1.4, mat: SM.STEEL },
  planks: { w: 3.0, d: 0.9, h: 0.35, mat: SM.WOOD },
  lift: { w: 4.6, d: 2.6, h: 1.9, mat: SM.STEEL, engine: 1.0 },
  engine_block: { w: 0.9, d: 0.7, h: 0.75, mat: SM.ENGINE },
  sign: { w: 0.3, d: 0.3, h: 4.0, mat: SM.STEEL, circle: 1 },
  technical: { w: 5.25, d: 1.9, h: 2.2, mat: SM.VEHICLE, engine: 1.1 },
  tentwalls: { w: 6, d: 8, h: 0, mat: 0 },
  lantern: { w: 0.2, d: 0.2, h: 0, mat: 0 },
  laundry: { w: 5, d: 0.2, h: 0, mat: 0 },
  dumpster: { w: 1.9, d: 1.1, h: 1.3, mat: SM.STEEL },
  // instalaciones: aguantan balas, pero no una carga de demolición (demo)
  mast: { w: 1.1, d: 1.1, h: 9, mat: SM.STEEL, hp: 900, demo: 1 },
  ammo_dump: { w: 3.2, d: 2.2, h: 1.5, mat: SM.WOOD, hp: 900, demo: 1 },
  foco: { w: 1.1, d: 0.9, h: 1.2, mat: SM.STEEL, hp: 3 },
  genset: { w: 3.0, d: 1.5, h: 1.7, mat: SM.STEEL, hp: 900, demo: 1, emitter: 'generator' },
  fuel_tank: { w: 6.2, d: 6.2, h: 5.6, mat: SM.STEEL, circle: 1 },
  haybale: { w: 1.2, d: 0.9, h: 0.9, mat: SM.FABRIC },
  rocks: { w: 1.6, d: 1.2, h: 0.6, mat: SM.STONE, mound: 0.95 },
  // las misiones de barrio (sim/tasks.js): un helicóptero en el suelo, artefactos y papeles
  uh60: { w: 8.6, d: 2.4, h: 2.3, mat: SM.VEHICLE }, uh60_quemado: { w: 8.6, d: 2.4, h: 1.9, mat: SM.VEHICLE }, uh60_cola: { w: 6.1, d: 0.8, h: 1.5, mat: SM.VEHICLE }, uh60_pala: { w: 6.8, d: 0.55, h: 0, mat: 0 },
  bomba: { w: 0.95, d: 0.6, h: 0, mat: 0 }, bomba_no: { w: 0.95, d: 0.6, h: 0, mat: 0 }, maletin: { w: 0.5, d: 0.36, h: 0, mat: 0 },
  // enseres planos (dress.js): solo dibujo
  deco: { w: 1, d: 1, h: 0, mat: 0 }, roofkit: { w: 1, d: 1, h: 0, mat: 0 },
  // interiores de las operaciones (world/interior.js); los dibuja render/paintIn.js
  cama: { w: 2.05, d: 1.5, h: 0.6, mat: SM.FABRIC }, mesilla: { w: 0.45, d: 0.4, h: 0.55, mat: SM.WOOD }, alfombra: { w: 3, d: 2, h: 0, mat: 0 }, maleta: { w: 0.66, d: 0.44, h: 0.3, mat: SM.FABRIC }, librero: { w: 1.4, d: 0.34, h: 2, mat: SM.WOOD }, maceta: { w: 0.44, d: 0.44, h: 1.1, mat: SM.PLASTIC, circle: 1, hp: 4 }, papelera: { w: 0.32, d: 0.32, h: 0.5, mat: SM.PLASTIC, circle: 1, hp: 2 },
  inodoro: { w: 0.4, d: 0.66, h: 0.75, mat: SM.STONE }, lavabo: { w: 0.6, d: 0.46, h: 0.86, mat: SM.STONE }, ducha: { w: 0.9, d: 0.9, h: 0.08, mat: SM.STONE }, banera: { w: 1.7, d: 0.75, h: 0.55, mat: SM.APPLIANCE }, cocina: { w: 0.62, d: 0.62, h: 0.9, mat: SM.APPLIANCE }, lavadora: { w: 0.64, d: 0.64, h: 0.9, mat: SM.APPLIANCE }, cesto: { w: 0.6, d: 0.5, h: 0.7, mat: SM.FABRIC, hp: 4 },
  escritorio: { w: 1.5, d: 0.75, h: 0.76, mat: SM.WOOD }, impresora: { w: 0.7, d: 0.6, h: 1.1, mat: SM.PLASTIC }, recep: { w: 3, d: 0.8, h: 1.1, mat: SM.WOOD }, rtable: { w: 1, d: 1, h: 0.75, mat: SM.WOOD, circle: 1 }, taburete: { w: 0.36, d: 0.36, h: 0.7, mat: SM.WOOD, circle: 1, hp: 3 }, barra: { w: 3, d: 0.65, h: 1.1, mat: SM.WOOD }, expendedora: { w: 0.95, d: 0.8, h: 1.85, mat: SM.APPLIANCE }, expositor: { w: 0.7, d: 0.35, h: 1.4, mat: SM.STEEL },
  servidor: { w: 0.62, d: 1, h: 2, mat: SM.STEEL }, camilla: { w: 2, d: 0.76, h: 0.85, mat: SM.STEEL }, monitor: { w: 0.5, d: 0.5, h: 1.4, mat: SM.STEEL }, estante: { w: 2, d: 0.5, h: 1.95, mat: SM.STEEL }, taquilla: { w: 0.9, d: 0.48, h: 1.9, mat: SM.STEEL }, caldera: { w: 1.1, d: 0.8, h: 1.8, mat: SM.STEEL }, mesalab: { w: 1.8, d: 0.75, h: 0.9, mat: SM.WOOD }, fardos: { w: 1.2, d: 0.85, h: 0.9, mat: SM.PLASTIC }, billar: { w: 2.5, d: 1.35, h: 0.82, mat: SM.WOOD }, piano: { w: 1.5, d: 1.5, h: 1, mat: SM.WOOD },
  vitrina: { w: 2, d: 0.6, h: 1, mat: SM.GLASS }, cajitas: { w: 3, d: 0.45, h: 2.3, mat: SM.STEEL }, cajafuerte: { w: 0.8, d: 0.75, h: 1.3, mat: SM.ENGINE }, cajero: { w: 0.8, d: 0.7, h: 1.6, mat: SM.STEEL }, mampara: { w: 1.4, d: 0.12, h: 2, mat: SM.GLASS }, cctv: { w: 2, d: 0.75, h: 0.8, mat: SM.WOOD }, cuadro: { w: 0.7, d: 0.22, h: 1.9, mat: SM.STEEL }, motor: { w: 4.6, d: 1.5, h: 1.7, mat: SM.ENGINE }, puente: { w: 3.4, d: 0.75, h: 1.1, mat: SM.STEEL }, columna: { w: 0.5, d: 0.5, h: 3.1, mat: SM.CONCRETE }, baranda: { w: 2, d: 0.1, h: 1, mat: SM.STEEL }, ascensor: { w: 2, d: 0.25, h: 2.4, mat: SM.STEEL },
  peldanos: { w: 3, d: 1.25, h: 0, mat: 0 }, cinta: { w: 3, d: 0.1, h: 0, mat: 0 }, patrulla: { w: 5, d: 1.95, h: 1.5, mat: SM.VEHICLE, engine: 1 }, bearcat: { w: 6.1, d: 2.4, h: 2.6, mat: SM.ENGINE, engine: 1.6 },
  // segunda tanda (render/paintHome.js). Los de altura 0 van en la pared o por el suelo: solo se ven
  gondola: { w: 3, d: 0.9, h: 1.35, mat: SM.STEEL }, neveras: { w: 3, d: 0.7, h: 2, mat: SM.APPLIANCE },
  tresillo: { w: 2.1, d: 0.9, h: 0.8, mat: SM.FABRIC }, butaca: { w: 0.84, d: 0.84, h: 0.8, mat: SM.FABRIC }, puf: { w: 0.5, d: 0.5, h: 0.42, mat: SM.FABRIC, circle: 1, hp: 4 }, mesac: { w: 1.1, d: 0.6, h: 0.4, mat: SM.WOOD }, lampara: { w: 0.42, d: 0.42, h: 1.6, mat: SM.PLASTIC, circle: 1, hp: 1 }, comoda: { w: 1.15, d: 0.46, h: 0.85, mat: SM.WOOD }, tocador: { w: 1.3, d: 0.56, h: 0.76, mat: SM.WOOD }, tele: { w: 1.4, d: 0.42, h: 0.6, mat: SM.WOOD }, ropero: { w: 1.5, d: 0.6, h: 2, mat: SM.WOOD }, acuario: { w: 1.3, d: 0.45, h: 1.2, mat: SM.GLASS }, chimenea: { w: 1.7, d: 0.55, h: 1.3, mat: SM.STONE }, estatua: { w: 0.46, d: 0.46, h: 1.5, mat: SM.STONE }, silla: { w: 0.44, d: 0.44, h: 0.9, mat: SM.WOOD, hp: 3 }, mesa: { w: 1.6, d: 0.9, h: 0.76, mat: SM.WOOD }, encimera: { w: 2.4, d: 0.62, h: 0.9, mat: SM.WOOD }, fogones: { w: 1.7, d: 0.8, h: 0.9, mat: SM.APPLIANCE }, isla: { w: 2.2, d: 0.9, h: 0.9, mat: SM.STEEL }, nevera: { w: 0.72, d: 0.72, h: 1.9, mat: SM.APPLIANCE }, puesto: { w: 3, d: 1.5, h: 0.76, mat: SM.WOOD }, archivo: { w: 0.9, d: 0.6, h: 1.3, mat: SM.STEEL }, fuente: { w: 0.34, d: 0.34, h: 1.2, mat: SM.PLASTIC, hp: 4 }, carrito: { w: 1.05, d: 0.55, h: 1, mat: SM.PLASTIC, hp: 12 }, maletero: { w: 1.1, d: 0.65, h: 0.9, mat: SM.FABRIC }, cordon: { w: 1.8, d: 0.24, h: 0.9, mat: SM.FABRIC, hp: 2 }, ventanilla: { w: 3.2, d: 0.8, h: 1.1, mat: SM.WOOD }, tabique: { w: 1.35, d: 0.05, h: 1.95, mat: SM.PLASTIC }, urinario: { w: 0.4, d: 0.34, h: 1.2, mat: SM.STONE }, tocadorb: { w: 1.7, d: 0.54, h: 0.86, mat: SM.STONE }, bidon: { w: 0.58, d: 0.58, h: 0.9, mat: SM.PLASTIC, circle: 1 }, reactor: { w: 1.9, d: 0.75, h: 1.2, mat: SM.GLASS }, bandejas: { w: 1.5, d: 0.6, h: 1.7, mat: SM.STEEL }, ventilador: { w: 0.5, d: 0.5, h: 0.9, mat: SM.PLASTIC, circle: 1, hp: 3 }, botellero: { w: 2, d: 0.42, h: 1.9, mat: SM.WOOD }, barrica: { w: 0.95, d: 0.62, h: 0.75, mat: SM.WOOD }, dineral: { w: 1.2, d: 1, h: 0.75, mat: SM.CARDBOARD }, mesabarco: { w: 2.2, d: 0.78, h: 0.76, mat: SM.STEEL }, banquillo: { w: 2.2, d: 0.32, h: 0.45, mat: SM.FABRIC }, colchon: { w: 1.9, d: 0.9, h: 0.2, mat: SM.FABRIC },
  cortina: { w: 1.8, d: 0.14, h: 0, mat: 0 }, radiador: { w: 1, d: 0.12, h: 0, mat: 0 }, extintor: { w: 0.2, d: 0.2, h: 0, mat: 0 }, cuadrop: { w: 0.8, d: 0.06, h: 0, mat: 0 }, espejo: { w: 0.6, d: 0.05, h: 0, mat: 0 }, pizarra: { w: 1.6, d: 0.08, h: 0, mat: 0 }, tablon: { w: 1.1, d: 0.06, h: 0, mat: 0 }, telepared: { w: 1.2, d: 0.08, h: 0, mat: 0 }, aire: { w: 0.85, d: 0.22, h: 0, mat: 0 }, balda: { w: 0.9, d: 0.2, h: 0, mat: 0 }, toallero: { w: 0.6, d: 0.1, h: 0, mat: 0 }, salida: { w: 0.4, d: 0.08, h: 0, mat: 0 }, tubos: { w: 2.4, d: 0.34, h: 0, mat: 0 }, percha: { w: 1, d: 0.26, h: 0, mat: 0 }, pasillera: { w: 4, d: 1.1, h: 0, mat: 0 }, felpudo: { w: 0.8, d: 0.5, h: 0, mat: 0 }, tapete: { w: 0.8, d: 0.5, h: 0, mat: 0 }, ropa: { w: 0.7, d: 0.6, h: 0, mat: 0 }, zapatos: { w: 0.36, d: 0.3, h: 0, mat: 0 }, botellas: { w: 0.5, d: 0.4, h: 0, mat: 0 }, papeles: { w: 1, d: 0.8, h: 0, mat: 0 }, periodico: { w: 0.46, d: 0.34, h: 0, mat: 0 }, cables: { w: 1.1, d: 0.6, h: 0, mat: 0 }, pizza: { w: 0.5, d: 0.8, h: 0, mat: 0 }, bandeja: { w: 0.5, d: 0.36, h: 0, mat: 0 }, zapatillas: { w: 0.3, d: 0.24, h: 0, mat: 0 }, mochila: { w: 0.5, d: 0.4, h: 0, mat: 0 }, bolsabas: { w: 0.6, d: 0.5, h: 0, mat: 0 }, cubo: { w: 0.9, d: 0.6, h: 0, mat: 0 }, aviso: { w: 0.32, d: 0.32, h: 0, mat: 0 }, charco: { w: 1.1, d: 0.8, h: 0, mat: 0 }, mancha: { w: 1.2, d: 0.9, h: 0, mat: 0 }, cristales: { w: 1, d: 0.8, h: 0, mat: 0 }, herramientas: { w: 0.7, d: 0.5, h: 0, mat: 0 }, rejilla: { w: 0.6, d: 0.2, h: 0, mat: 0 }, rayas: { w: 1.4, d: 0.18, h: 0, mat: 0 }, plastico: { w: 2.4, d: 1.8, h: 0, mat: 0 },
  barandal: { w: 2, d: 0.13, h: 1.9, mat: SM.FENCE }, escala: { w: 0.62, d: 0.9, h: 0, mat: 0 },
  // pruebas: se recogen con F
  ev_arma: { w: 0.9, d: 0.34, h: 0, mat: 0 }, ev_dinero: { w: 0.5, d: 0.4, h: 0, mat: 0 }, ev_droga: { w: 0.5, d: 0.4, h: 0, mat: 0 }, ev_movil: { w: 0.32, d: 0.26, h: 0, mat: 0 }, ev_portatil: { w: 0.42, d: 0.34, h: 0, mat: 0 }, ev_papeles: { w: 0.46, d: 0.36, h: 0, mat: 0 }, ev_joyas: { w: 0.44, d: 0.34, h: 0, mat: 0 },
};

// Escribe un objeto en el mundo físico y devuelve las celdas que ocupa (para destruirlo después)
export function placeProp(world, inst) {
  const d = CAT[inst.type]; if (!d) throw new Error('Prop desconocido ' + inst.type);
  const s = inst.scale || 1, w = (inst.w || d.w) * s, dd = (inst.d || d.d) * s, h = inst.h !== undefined ? inst.h : d.h;
  const cells = [];
  const rec = (i) => { cells.push(i); world.flag[i] |= F_PROP; };
  if (d.mat && h > 0) {
    if (d.engine) { // bloque motor en el frente (eje +x local): casi impenetrable
      const off = w / 2 - d.engine / 2, ex = inst.x + Math.cos(inst.rot) * off, ey = inst.y + Math.sin(inst.rot) * off;
      world.obb(ex, ey, d.engine, dd * 0.9, inst.rot, (i) => { world._prop(i, h, SM.ENGINE); rec(i); });
    }
    if (d.circle) world.circle(inst.x, inst.y, w / 2, (i) => { world._prop(i, h, d.mat); rec(i); });
    else if (d.mound) { const c = Math.cos(inst.rot || 0), sn = Math.sin(inst.rot || 0);
      world.obb(inst.x, inst.y, w, dd, inst.rot, (i, x, y) => { const px = (x + 0.5) / 8 - inst.x, py = (y + 0.5) / 8 - inst.y, q = Math.hypot((px * c + py * sn) / (w / 2), (-px * sn + py * c) / (dd / 2)) / d.mound, z = h * (1 - q * q) * (d.mound === 1 ? 1 : 0.86 + 0.07 * ((x * 7 + y * 13) % 5)); if (z > 0.06) { world._prop(i, z, d.mat); rec(i); } }); }
    else world.obb(inst.x, inst.y, w, dd, inst.rot, (i) => { world._prop(i, h, d.mat); rec(i); });
  }
  if (d.over) {
    const [zl, zh, m, r] = d.over;
    if (d.circle) world.circle(inst.x, inst.y, r * s, (i) => world._over(i, zl, zh, m));
    else world.obb(inst.x, inst.y, (inst.ow || w * r) , (inst.od || (inst.type === 'stall' ? 2.2 : dd * r)), inst.rot, (i) => world._over(i, zl, zh, m));
  }
  inst.cells = cells; inst.def = d; inst.hp = d.hp || 0;
  return inst;
}
// Elimina un objeto destruido de la física (deja el suelo libre o el hueco bajo techo)
export function removeProp(world, inst) {
  for (const i of inst.cells) {
    if (world.hi[i] > world.lo[i]) { world.lo[i] = 0; }
    else { world.top[i] = 0; world.smat[i] = 0; world.lmat[i] = 0; }
  }
}
