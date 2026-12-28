// Vehículos, como datos. Ejes propios: x hacia delante, y hacia la derecha, z hacia arriba; el origen es el centro de la
// planta. Medidas en metros, masas en kg, grosores en mm. Nada de aquí se mueve ni se dibuja: sim/vehicle.js lo usa para
// conducir, chocar y encajar balas, y render/vehicles.js para pintar.
import { SM } from '../world/materials.js';
const { RHA, PLATE, ALU, BGLASS, GLASS, FABRIC } = SM;
export const GLASS_MM = 1; // el cristal normal no resiste: lo que cuenta es que se rompe
// panel vertical de a hasta b. o: { slope: grados de inclinación, door: puerta a la que pertenece, turret: gira con la torreta, zone }
const P = (name, a, b, z0, z1, m, t, o) => Object.assign({ name, a, b, z0, z1, m, t }, o);
const H = (name, x0, x1, y0, y1, z, m, t, o) => Object.assign({ name, flat: 1, x0, x1, y0, y1, z, m, t }, o); // panel horizontal (techo, piso)
const C = (id, x0, x1, y0, y1, z0, z1, hp, res, o) => Object.assign({ id, box: [x0, x1, y0, y1, z0, z1], hp, res }, o); // hp: julios que aguanta; res: J por metro que frena
const wheels = (xf, xr, y, r, w, hp) => [['wFL', xf, -y], ['wFR', xf, y], ['wRL', xr, -y], ['wRR', xr, y]].map(([id, x, s]) => C(id, x - r, x + r, s - w / 2, s + w / 2, 0, r * 2, hp, 6000, { wheel: 1, x, y: s, r, w }));

// ================================================================ technical
// Camioneta civil con una ametralladora pesada en la caja. Chapa de 1 mm: no protege de nada, pero corre
const technical = {
  trunk: { w: 10, h: 9, name: 'Caja de la camioneta', at: [-2.46, 0], door: 2, see: [-1.5, -0.72, -0.24, 0.24] },
  id: 'technical', name: 'Technical', L: 5.0, W: 1.8, H: 1.75, mass: 2150, cg: [0.1, 0, 0.72], wb: 3.0, track: 1.5, clear: 0.24,
  drive: { kind: 'wheels', driven: 0.52, power: 78000, force: 8800, gears: [5.2, 10.5, 17, 24.5, 38], vmax: 36, vrev: 7, idle: 850, red: 5200, cyl: 4, diesel: 1, brake: 1, cda: 0.95, steer: 0.6, steerRate: 1.7, flat: 0.5 },
  body: { col: '#b8b2a2', hood: [0.98, 2.42], cab: [-0.55, 0.95], bed: [-2.42, -0.62], z: 1.05, roof: 1.75 },
  opq: [[0.98, 2.45, -0.88, 0.88, 1.1], [-0.6, 0.98, -0.88, 0.88, 1.1], [-2.45, -0.6, -0.88, 0.88, 1.1]],
  doors: [{ name: 'puerta izquierda', hinge: [0.9, -0.9], len: 1.05, dir: Math.PI, swing: 1, max: 1.15, z: 1.65 }, { name: 'puerta derecha', hinge: [0.9, 0.9], len: 1.05, dir: Math.PI, swing: -1, max: 1.15, z: 1.65 }, { name: 'portón trasero', drop: 1, hinge: [-2.48, -0.75], len: 1.5, dir: Math.PI / 2, swing: 1, max: 1, z: 1.0 }],
  seats: [
    { role: 'driver', name: 'Conductor', x: 0.12, y: -0.4, z: 0.45, top: 1.45, dir: 0, zone: 'cab', to: [1] },
    { role: 'codriver', name: 'Copiloto', x: 0.12, y: 0.4, z: 0.45, top: 1.45, dir: 0, zone: 'cab', to: [0] },
    { role: 'gunner', name: 'Tirador', x: -1.95, y: 0, z: 0.62, top: 2.35, dir: 0, zone: 'bed', to: [3, 4], gun: 0, open: 1 },
    { role: 'passenger', name: 'Caja, izquierda', x: -1.05, y: -0.58, z: 0.62, top: 1.75, dir: -Math.PI / 2, zone: 'bed', to: [2, 4], fire: [-1.5, 1.5], open: 1 },
    { role: 'passenger', name: 'Caja, derecha', x: -1.05, y: 0.58, z: 0.62, top: 1.75, dir: Math.PI / 2, zone: 'bed', to: [2, 3], fire: [-1.5, 1.5], open: 1 },
  ],
  access: [{ door: 0, out: [0.3, -1.35], via: [0.3, -0.85], seats: [0, 1] }, { door: 1, out: [0.3, 1.35], via: [0.3, 0.85], seats: [1, 0] }, { door: 2, out: [-2.95, 0], via: [-2.35, 0], seats: [2, 3, 4] }, { climb: 1, out: [-1.5, -1.32], via: [-1.5, -0.7], seats: [3, 2, 4] }, { climb: 1, out: [-1.5, 1.32], via: [-1.5, 0.7], seats: [4, 2, 3] }],
  guns: [{ w: 'dshk', kind: 'dshk', x: -1.3, y: 0, z: 1.55, dir: 0, arc: [-3.2, 3.2], elev: [-0.12, 0.7], traverse: 1.5, seatD: 0.62 }],
  panels: [
    P('paragolpes', [2.46, -0.85], [2.46, 0.85], 0.35, 1.0, PLATE, 1.2), P('aleta izquierda', [0.95, -0.88], [2.46, -0.88], 0.35, 1.02, PLATE, 0.9), P('aleta derecha', [0.95, 0.88], [2.46, 0.88], 0.35, 1.02, PLATE, 0.9), H('capó', 0.95, 2.46, -0.88, 0.88, 1.03, PLATE, 0.9),
    P('parabrisas', [0.95, -0.75], [0.95, 0.75], 1.03, 1.65, GLASS, GLASS_MM, { slope: 55 }), P('puerta izquierda', [0.9, -0.9], [-0.15, -0.9], 0.4, 1.03, PLATE, 1.6, { door: 0 }), P('ventanilla izquierda', [0.9, -0.9], [-0.15, -0.9], 1.03, 1.6, GLASS, GLASS_MM, { door: 0 }), P('puerta derecha', [0.9, 0.9], [-0.15, 0.9], 0.4, 1.03, PLATE, 1.6, { door: 1 }), P('ventanilla derecha', [0.9, 0.9], [-0.15, 0.9], 1.03, 1.6, GLASS, GLASS_MM, { door: 1 }),
    P('lateral izquierdo', [-0.15, -0.88], [-0.58, -0.88], 0.4, 1.7, PLATE, 1.0), P('lateral derecho', [-0.15, 0.88], [-0.58, 0.88], 0.4, 1.7, PLATE, 1.0), P('trasera de la cabina', [-0.58, -0.85], [-0.58, 0.85], 0.4, 1.1, PLATE, 1.0), P('luneta', [-0.58, -0.7], [-0.58, 0.7], 1.1, 1.6, GLASS, GLASS_MM), H('techo', -0.58, 0.8, -0.8, 0.8, 1.72, PLATE, 0.8),
    P('caja, izquierda', [-0.62, -0.88], [-2.46, -0.88], 0.5, 1.02, PLATE, 1.6), P('caja, derecha', [-0.62, 0.88], [-2.46, 0.88], 0.5, 1.02, PLATE, 1.6), P('portón', [-2.48, -0.75], [-2.48, 0.75], 0.5, 1.02, PLATE, 1.6, { door: 2 }),
  ],
  comps: [C('radiator', 2.18, 2.34, -0.4, 0.4, 0.45, 0.95, 900, 9000), C('engine', 1.2, 2.1, -0.32, 0.32, 0.4, 0.95, 9000, 26000), C('battery', 1.95, 2.2, 0.45, 0.72, 0.6, 0.9, 700, 9000), C('steering', 1.25, 1.75, -0.72, -0.4, 0.35, 0.7, 1500, 12000), C('trans', 0.1, 1.1, -0.18, 0.18, 0.28, 0.5, 5000, 24000), C('tank', -1.55, -0.75, 0.25, 0.75, 0.3, 0.52, 900, 3000), ...wheels(1.55, -1.45, 0.76, 0.38, 0.26, 1100)],
  fuel: 70, sound: { size: 0.8, exhaust: 0.9, rattle: 0.7 }, lights: [[2.45, -0.62], [2.45, 0.62]],
};

// ================================================================ coches de los vecinos
// La misma camioneta sin arma y con carga, y un turismo de cuatro puertas. Chapa fina: una bala de fusil los pasa de lado a lado
const camioneta = Object.assign({}, technical, {
  id: 'camioneta', name: 'Camioneta', civ: 1, mass: 1750, cg: [0.2, 0, 0.66], trunk: Object.assign({}, technical.trunk, { name: 'Caja de la camioneta' }), body: Object.assign({}, technical.body, { col: '#c8c2b2' }), guns: [], sound: { size: 0.72, exhaust: 0.95, rattle: 0.9 },
  seats: technical.seats.filter((s) => s.gun === undefined).map((s, i) => Object.assign({}, s, { to: i < 2 ? [1 - i] : [5 - i] })),
  access: [{ door: 0, out: [0.3, -1.35], via: [0.3, -0.85], seats: [0, 1] }, { door: 1, out: [0.3, 1.35], via: [0.3, 0.85], seats: [1, 0] }, { door: 2, out: [-2.95, 0], via: [-2.35, 0], seats: [2, 3] }, { climb: 1, out: [-1.5, -1.32], via: [-1.5, -0.7], seats: [2, 3] }, { climb: 1, out: [-1.5, 1.32], via: [-1.5, 0.7], seats: [3, 2] }],
});
const carDoors = [['delantera izquierda', 0.72, -1], ['delantera derecha', 0.72, 1], ['trasera izquierda', -0.26, -1], ['trasera derecha', -0.26, 1]].map(([n, x, s]) => ({ name: 'puerta ' + n, hinge: [x, s * 0.84], len: 0.92, dir: Math.PI, swing: -s, max: 1.15, z: 1.3 }));
const coche = {
  id: 'coche', name: 'Turismo', civ: 1, L: 4.36, W: 1.7, H: 1.42, mass: 1180, cg: [0.12, 0, 0.55], wb: 2.6, track: 1.44, clear: 0.24, trunk: { w: 7, h: 5, name: 'Maletero del turismo', at: [-2.16, 0], see: [-2.04, -1.3, -0.56, 0.56], lid: 1 },
  drive: { kind: 'wheels', driven: 0.62, power: 58000, force: 5200, gears: [6.5, 12, 19, 27, 38], vmax: 38, vrev: 7, idle: 820, red: 5800, cyl: 4, brake: 1, cda: 0.72, steer: 0.6, steerRate: 1.9, flat: 0.45 },
  body: { col: '#c9c4b4', hood: [0.95, 2.14], cab: [-1.05, 0.92], z: 0.92, roof: 1.42 }, opq: [[0.95, 2.14, -0.8, 0.8, 0.9], [-1.1, 0.95, -0.8, 0.8, 0.95], [-2.16, -1.1, -0.8, 0.8, 0.95]], doors: carDoors,
  seats: [['Conductor', 0.1, -0.38, 'driver', [1]], ['Copiloto', 0.1, 0.38, 'codriver', [0]], ['Atrás, izquierda', -0.74, -0.38, 'passenger', [3]], ['Atrás, derecha', -0.74, 0.38, 'passenger', [2]]].map(([name, x, y, role, to]) => ({ role, name, x, y, z: 0.32, top: 1.25, dir: 0, zone: 'cab', to })),
  access: [0, 1, 2, 3].map((i) => { const s = i % 2 ? 1 : -1, x = i < 2 ? 0.2 : -0.72; return { door: i, out: [x, s * 1.3], via: [x, s * 0.78], seats: [[0, 1], [1, 0], [2, 3], [3, 2]][i] }; }), guns: [],
  panels: [P('paragolpes', [2.16, -0.8], [2.16, 0.8], 0.25, 0.85, PLATE, 1), P('aleta izquierda', [0.9, -0.83], [2.16, -0.83], 0.25, 0.88, PLATE, 0.7), P('aleta derecha', [0.9, 0.83], [2.16, 0.83], 0.25, 0.88, PLATE, 0.7), H('capó', 0.95, 2.16, -0.82, 0.82, 0.9, PLATE, 0.7), P('parabrisas', [0.92, -0.7], [0.92, 0.7], 0.9, 1.34, GLASS, GLASS_MM, { slope: 58 }), H('techo', -0.72, 0.6, -0.7, 0.7, 1.4, PLATE, 0.7),
    ...carDoors.flatMap((d, i) => { const [x, y] = d.hinge; return [P(d.name, [x, y], [x - d.len, y], 0.3, 0.9, PLATE, 1.2, { door: i }), P('ventanilla ' + d.name.slice(7), [x, y], [x - d.len, y], 0.9, 1.32, GLASS, GLASS_MM, { door: i })]; }), P('luneta', [-1.1, -0.66], [-1.1, 0.66], 0.92, 1.32, GLASS, GLASS_MM, { slope: 50 }), H('maletero', -2.16, -1.12, -0.8, 0.8, 0.94, PLATE, 0.7), P('lateral trasero izquierdo', [-1.18, -0.83], [-2.16, -0.83], 0.3, 0.92, PLATE, 0.7), P('lateral trasero derecho', [-1.18, 0.83], [-2.16, 0.83], 0.3, 0.92, PLATE, 0.7), P('trasera', [-2.18, -0.8], [-2.18, 0.8], 0.3, 0.92, PLATE, 0.8)],
  comps: [C('radiator', 1.98, 2.1, -0.36, 0.36, 0.35, 0.8, 800, 9000), C('engine', 1.1, 1.9, -0.32, 0.32, 0.32, 0.82, 7600, 26000), C('battery', 1.7, 1.95, 0.42, 0.66, 0.5, 0.78, 700, 9000), C('steering', 1.0, 1.5, -0.68, -0.38, 0.3, 0.6, 1400, 12000), C('trans', 0.0, 1.0, -0.16, 0.16, 0.2, 0.42, 4600, 24000), C('tank', -1.5, -0.95, -0.4, 0.4, 0.22, 0.42, 900, 3000), ...wheels(1.32, -1.28, 0.7, 0.31, 0.2, 900)],
  fuel: 50, sound: { size: 0.6, exhaust: 0.75, rattle: 0.85 }, lights: [[2.14, -0.58], [2.14, 0.58]],
};
// ================================================================ Humvee
const HUM = { L: 4.6, W: 2.16, H: 1.85, wb: 3.3, track: 1.82, clear: 0.4 };
const humDrive = (o) => Object.assign({ kind: 'wheels', driven: 1, power: 84000, force: 9600, gears: [6, 12, 19.5, 31], vmax: 29, vrev: 6, idle: 650, red: 3600, cyl: 8, diesel: 1, brake: 1, cda: 1.9, steer: 0.55, steerRate: 1.25, flat: 0.82 }, o); // flat: ruedas con inserto, siguen rodando pinchadas
const humComps = (hp = 1) => [C('radiator', 0.85, 1.1, -0.45, 0.45, 0.75, 1.2, 1300, 9000), C('engine', 1.0, 1.95, -0.36, 0.36, 0.55, 1.1, 14000 * hp, 30000), C('battery', -0.1, 0.2, 0.75, 1.0, 0.5, 0.75, 900, 9000), C('steering', 1.45, 1.95, -0.85, -0.5, 0.45, 0.8, 2200, 14000), C('trans', -0.4, 0.95, -0.22, 0.22, 0.42, 0.72, 8000, 26000), C('tank', -2.0, -1.35, 0.2, 0.85, 0.45, 0.78, 1300, 3000), ...wheels(1.65, -1.65, 0.9, 0.47, 0.32, 2600)];
const humDoors = [['delantera izquierda', 0.78, -1], ['delantera derecha', 0.78, 1], ['trasera izquierda', -0.28, -1], ['trasera derecha', -0.28, 1]].map(([n, x, s]) => ({ name: 'puerta ' + n, hinge: [x, s * 1.06], len: 0.92, dir: Math.PI, swing: -s, max: 1.2, z: 1.75 }));
// carrocería cerrada de cuatro puertas: solo cambian los materiales y los grosores
function humPanels(M) {
  const out = [P('morro', [2.28, -0.95], [2.28, 0.95], 0.55, 1.05, M.body, M.tb), P('aleta izquierda', [0.85, -1.05], [2.28, -1.05], 0.55, 1.15, M.body, M.tb), P('aleta derecha', [0.85, 1.05], [2.28, 1.05], 0.55, 1.15, M.body, M.tb), H('capó', 0.85, 2.28, -1.05, 1.05, 1.18, M.body, M.tb),
    P('mamparo', [0.85, -1.0], [0.85, 1.0], 0.6, 1.2, M.plate, M.tw), P('parabrisas', [0.8, -0.95], [0.8, 0.95], 1.2, 1.72, M.glass, M.tg, { slope: 30 }), H('techo', -1.25, 0.72, -1.0, 1.0, 1.83, M.plate, M.tr, { hole: [-0.42, 0, 0.45] }), H('piso', -2.2, 0.85, -1.0, 1.0, 0.45, M.plate, M.tf)];
  humDoors.forEach((d, i) => { const [x, y] = d.hinge; out.push(P(d.name, [x, y], [x - d.len, y], 0.55, 1.22, M.plate, M.td, { door: i }), P('ventanilla ' + d.name.slice(7), [x, y], [x - d.len, y], 1.22, 1.7, M.glass, M.tg, { door: i })); });
  for (const s of [-1, 1]) out.push(P('pilar central', [-0.14, s * 1.05], [-0.28, s * 1.05], 0.55, 1.75, M.plate, M.td), P('lateral trasero', [-1.2, s * 1.05], [-2.28, s * 1.05], 0.6, 1.3, M.body, M.tb), P('pilar trasero', [-1.2, s * 1.05], [-1.35, s * 1.05], 1.3, 1.75, M.plate, M.td));
  out.push(P('mamparo trasero', [-1.3, -1.0], [-1.3, 1.0], 0.55, 1.78, M.plate, M.tw), P('trasera', [-2.28, -1.0], [-2.28, 1.0], 0.6, 1.25, M.body, M.tb), H('portón de carga', -2.28, -1.3, -1.0, 1.0, 1.4, M.body, M.tb, { slope: 20 })); return out;
}
// fire: sector desde el que se puede usar el arma propia. Solo al aire libre: en la cabina va recogida contra el pecho
const humSeats = () => [
  { role: 'driver', name: 'Conductor', x: 0.2, y: -0.62, z: 0.6, top: 1.55, dir: 0, zone: 'cab', to: [1, 2, 4] },
  { role: 'commander', name: 'Jefe de vehículo', x: 0.2, y: 0.62, z: 0.6, top: 1.55, dir: 0, zone: 'cab', to: [0, 3, 4] },
  { role: 'passenger', name: 'Trasero izquierdo', x: -0.82, y: -0.62, z: 0.6, top: 1.55, dir: 0, zone: 'cab', to: [0, 3, 4] },
  { role: 'passenger', name: 'Trasero derecho', x: -0.82, y: 0.62, z: 0.6, top: 1.55, dir: 0, zone: 'cab', to: [1, 2, 4] },
  { role: 'gunner', name: 'Artillero', x: -0.42, y: 0, z: 1.0, top: 2.42, dir: 0, zone: 'turret', to: [0, 1, 2, 3], gun: 0, open: 1 },
];
const humAccess = [0, 1, 2, 3].map((i) => { const s = i % 2 ? 1 : -1, x = i < 2 ? 0.28 : -0.78; return { door: i, out: [x, s * 1.52], via: [x, s * 0.98], seats: [[0, 4, 1], [1, 4, 0], [2, 4, 3], [3, 4, 2]][i] }; });
const humOpq = (z) => [[0.85, 2.28, -1.05, 1.05, 1.18], [-1.3, 0.85, -1.05, 1.05, z], [-2.28, -1.3, -1.05, 1.05, 1.35]];
const humGun = (o) => [Object.assign({ w: 'm2', kind: 'm2', x: -0.42, y: 0, z: 2.08, dir: 0, arc: [-3.2, 3.2], elev: [-0.2, 0.75], traverse: 2.4, seatD: 0.62, ring: { r: 0.5, lim: 0.62, w: 0.95 } }, o)]; // M66: el arma va en el borde del anillo (r), gira poco sobre él (lim) y el anillo da la vuelta entera (w, rad/s);
const humBase = { lights: [[2.28, -0.75], [2.28, 0.75]], sound: { size: 1.15, exhaust: 1.1, rattle: 0.35 }, fuel: 95 };

// M998 de carga: sin puertas ni techo sobre la caja. El más ligero y rápido, y no protege a nadie
const humvee_cargo = Object.assign({}, HUM, humBase, {
  trunk: { w: 10, h: 14, name: 'Caja del M998', at: [-2.32, 0], door: 2, see: [-2.12, -0.55, -0.26, 0.26] },
  id: 'humvee_cargo', name: 'Humvee M998 · transporte', mass: 2550, cg: [0.05, 0, 0.78], drive: humDrive({}),
  body: { col: '#a08d68', cargo: 1, z: 1.18, roof: 1.83 }, opq: [[0.85, 2.28, -1.05, 1.05, 1.18], [-2.28, 0.85, -1.05, 1.05, 1.1]],
  doors: [Object.assign({}, humDoors[0], { soft: 1, z: 1.25 }), Object.assign({}, humDoors[1], { soft: 1, z: 1.25 }), { name: 'portón trasero', drop: 1, hinge: [-2.28, -0.95], len: 1.9, dir: Math.PI / 2, swing: 1, max: 1, z: 1.1 }],
  seats: [{ role: 'driver', name: 'Conductor', x: 0.2, y: -0.62, z: 0.6, top: 1.55, dir: 0, zone: 'cab', to: [1] }, { role: 'commander', name: 'Jefe de vehículo', x: 0.2, y: 0.62, z: 0.6, top: 1.55, dir: 0, zone: 'cab', to: [0] },
    ...[-1, 1].flatMap((s) => [-0.62, -1.22, -1.82].map((x) => [x, s])).map(([x, s], k) => ({ role: 'passenger', name: `Banco ${s < 0 ? 'izquierdo' : 'derecho'}, ${['delante', 'en medio', 'atrás'][k % 3]}`, x, y: s * 0.62, z: 0.85, top: 1.95, dir: s * Math.PI / 2, zone: 'bed', to: [2, 3, 4, 5, 6, 7].filter((q) => q !== k + 2), fire: [-1.45, 1.45], open: 1 }))],
  access: [Object.assign({}, humAccess[0], { seats: [0, 1] }), Object.assign({}, humAccess[1], { seats: [1, 0] }), { door: 2, out: [-2.8, 0], via: [-2.2, 0], seats: [4, 7, 3, 6, 2, 5] }, { climb: 1, out: [-1.6, -1.5], via: [-1.6, -0.9], seats: [4, 3, 2, 7, 6, 5] }, { climb: 1, out: [-1.6, 1.5], via: [-1.6, 0.9], seats: [7, 6, 5, 4, 3, 2] }],
  guns: [],
  panels: [P('morro', [2.28, -0.95], [2.28, 0.95], 0.55, 1.05, ALU, 2.5), P('aleta izquierda', [0.85, -1.05], [2.28, -1.05], 0.55, 1.15, ALU, 2.5), P('aleta derecha', [0.85, 1.05], [2.28, 1.05], 0.55, 1.15, ALU, 2.5), H('capó', 0.85, 2.28, -1.05, 1.05, 1.18, ALU, 2), P('mamparo', [0.85, -1.0], [0.85, 1.0], 0.6, 1.2, ALU, 3), P('parabrisas', [0.8, -0.95], [0.8, 0.95], 1.2, 1.72, GLASS, 1, { slope: 30 }),
    P('puerta de lona izquierda', [0.78, -1.06], [-0.14, -1.06], 0.55, 1.2, FABRIC, 3, { door: 0 }), P('puerta de lona derecha', [0.78, 1.06], [-0.14, 1.06], 0.55, 1.2, FABRIC, 3, { door: 1 }), H('lona de la cabina', -0.3, 0.75, -1.0, 1.0, 1.8, FABRIC, 1.5), H('piso', -2.2, 0.85, -1.0, 1.0, 0.45, ALU, 3),
    P('caja, izquierda', [-0.3, -1.05], [-2.28, -1.05], 0.6, 1.0, ALU, 3), P('caja, derecha', [-0.3, 1.05], [-2.28, 1.05], 0.6, 1.0, ALU, 3), P('portón', [-2.28, -0.95], [-2.28, 0.95], 0.6, 1.0, ALU, 3, { door: 2 })],
  comps: humComps(),
});
// M1025 artillado: puertas y mamparos que paran metralla y pistola, no fusil. Artillero al descubierto
const humvee_gun = Object.assign({}, HUM, humBase, {
  trunk: { w: 10, h: 8, name: 'Maletero del M1025', at: [-2.32, 0], see: [-2.16, -1.36, -0.72, 0.72], lid: 1 },
  id: 'humvee_gun', name: 'Humvee M1025 · artillado', mass: 3150, cg: [0.05, 0, 0.86], drive: humDrive({}), body: { col: '#a08d68', hard: 1, z: 1.18, roof: 1.83 }, opq: humOpq(1.2), doors: humDoors, seats: humSeats(), access: humAccess, guns: humGun(),
  panels: humPanels({ body: ALU, tb: 2.5, plate: PLATE, tw: 3, td: 3, tr: 2.5, tf: 3, glass: BGLASS, tg: 9 }), comps: humComps(),
});
// M1114 blindado: acero balístico y cristal grueso. Para fusil; pesa casi el doble, acelera peor y se inclina más
const humvee_armor = Object.assign({}, HUM, humBase, {
  trunk: { w: 8, h: 6, name: 'Maletero del M1114', at: [-2.32, 0], see: [-2.12, -1.46, -0.66, 0.66], lid: 1 },
  id: 'humvee_armor', name: 'Humvee M1114 · blindado', W: 2.26, H: 1.95, mass: 5350, cg: [0, 0, 1.0], drive: humDrive({ power: 106000, force: 14500, vmax: 26, steer: 0.5, steerRate: 1.0, cda: 2.2 }), body: { col: '#9a8a66', hard: 1, armor: 1, z: 1.18, roof: 1.88 }, opq: humOpq(1.24), doors: humDoors.map((d) => Object.assign({}, d, { heavy: 1 })), seats: humSeats(), access: humAccess, guns: humGun({ shield: 1 }),
  panels: humPanels({ body: ALU, tb: 3, plate: RHA, tw: 9, td: 12, tr: 6, tf: 9, glass: BGLASS, tg: 58 }).concat([P('escudo', [0.62, -0.42], [0.62, 0.42], 1.88, 2.42, RHA, 9.5, { turret: 0 }), P('escudo izquierdo', [0.62, -0.42], [0.0, -0.55], 1.88, 2.3, RHA, 9.5, { turret: 0 }), P('escudo derecho', [0.62, 0.42], [0.0, 0.55], 1.88, 2.3, RHA, 9.5, { turret: 0 })]), comps: humComps(1.1), sound: { size: 1.25, exhaust: 1.15, rattle: 0.45 },
});
// ================================================================ camión de transporte
// Tres ejes, cabina de chapa y caja abierta con bancos: ocho hombres o la carga de un convoy. Lento, pesado y sin protección
const truck = {
  trunk: { w: 12, h: 18, name: 'Caja del camión', at: [-3.46, 0], door: 2, see: [-3.2, -0.2, -0.36, 0.36] },
  id: 'truck', name: 'Camión de transporte', L: 6.9, W: 2.36, H: 2.6, mass: 7600, cg: [-0.2, 0, 0.92], wb: 4.2, track: 1.95, clear: 0.42,
  drive: { kind: 'wheels', driven: 1, power: 132000, force: 21000, gears: [4.5, 8.5, 14, 23], vmax: 21, vrev: 4.5, idle: 600, red: 2900, cyl: 8, diesel: 1, brake: 0.9, cda: 4.2, steer: 0.56, steerRate: 0.95, flat: 0.7 },
  body: { col: '#5f6446', hood: [2.2, 3.4], cab: [0.85, 2.2], bed: [-3.4, 0.7], z: 1.5, roof: 2.6, truck: 1 }, opq: [[2.2, 3.4, -1.05, 1.05, 1.6], [0.8, 2.2, -1.15, 1.15, 1.75], [-3.42, 0.8, -1.16, 1.16, 1.75]],
  doors: [{ name: 'puerta izquierda', hinge: [2.08, -1.16], len: 1.0, dir: Math.PI, swing: 1, max: 1.15, z: 2.4 }, { name: 'puerta derecha', hinge: [2.08, 1.16], len: 1.0, dir: Math.PI, swing: -1, max: 1.15, z: 2.4 }, { name: 'portón trasero', drop: 1, hinge: [-3.43, -1.05], len: 2.1, dir: Math.PI / 2, swing: 1, max: 1, z: 1.7 }],
  seats: [{ role: 'driver', name: 'Conductor', x: 1.4, y: -0.58, z: 1.0, top: 2.15, dir: 0, zone: 'cab', to: [1] }, { role: 'codriver', name: 'Copiloto', x: 1.4, y: 0.58, z: 1.0, top: 2.15, dir: 0, zone: 'cab', to: [0] },
    ...[[0.1, -1], [-0.8, -1], [-1.7, -1], [-2.6, -1], [0.1, 1], [-0.8, 1], [-1.7, 1], [-2.6, 1]].map(([x, s], k) => ({ role: 'passenger', name: `Banco ${s < 0 ? 'izquierdo' : 'derecho'} ${k % 4 + 1}`, x, y: s * 0.78, z: 1.25, top: 2.35, dir: s * Math.PI / 2, zone: 'bed', to: [2, 3, 4, 5, 6, 7, 8, 9].filter((q) => q !== k + 2), fire: [-1.45, 1.45], open: 1 }))],
  access: [{ door: 0, out: [1.55, -1.66], via: [1.55, -1.1], seats: [0, 1] }, { door: 1, out: [1.55, 1.66], via: [1.55, 1.1], seats: [1, 0] }, { door: 2, out: [-3.95, 0], via: [-3.3, 0], seats: [5, 9, 4, 8, 3, 7, 2, 6] }, { climb: 1, out: [-2.6, -1.62], via: [-2.6, -1.0], seats: [5, 4, 3, 2, 9, 8, 7, 6] }, { climb: 1, out: [-2.6, 1.62], via: [-2.6, 1.0], seats: [9, 8, 7, 6, 5, 4, 3, 2] }],
  guns: [],
  panels: [P('morro', [3.42, -0.95], [3.42, 0.95], 0.6, 1.5, PLATE, 1.5), P('aleta izquierda', [2.2, -1.05], [3.42, -1.05], 0.7, 1.5, PLATE, 1.2), P('aleta derecha', [2.2, 1.05], [3.42, 1.05], 0.7, 1.5, PLATE, 1.2), H('capó', 2.2, 3.42, -1.05, 1.05, 1.55, PLATE, 1.2), P('parabrisas', [2.15, -1.0], [2.15, 1.0], 1.6, 2.35, GLASS, GLASS_MM, { slope: 20 }),
    P('puerta izquierda', [2.08, -1.16], [1.08, -1.16], 0.8, 1.65, PLATE, 1.5, { door: 0 }), P('ventanilla izquierda', [2.08, -1.16], [1.08, -1.16], 1.65, 2.3, GLASS, GLASS_MM, { door: 0 }), P('puerta derecha', [2.08, 1.16], [1.08, 1.16], 0.8, 1.65, PLATE, 1.5, { door: 1 }), P('ventanilla derecha', [2.08, 1.16], [1.08, 1.16], 1.65, 2.3, GLASS, GLASS_MM, { door: 1 }), P('trasera de la cabina', [0.86, -1.1], [0.86, 1.1], 0.8, 2.5, PLATE, 1.3), H('techo', 0.86, 2.1, -1.1, 1.1, 2.58, PLATE, 1.1),
    P('caja, izquierda', [0.72, -1.16], [-3.42, -1.16], 1.05, 1.75, SM.WOOD, 30), P('caja, derecha', [0.72, 1.16], [-3.42, 1.16], 1.05, 1.75, SM.WOOD, 30), P('portón', [-3.43, -1.05], [-3.43, 1.05], 1.05, 1.75, SM.WOOD, 30, { door: 2 }), P('frente de la caja', [0.72, -1.1], [0.72, 1.1], 1.05, 1.75, SM.WOOD, 30)],
  comps: [C('radiator', 3.2, 3.36, -0.45, 0.45, 0.8, 1.45, 1400, 9000), C('engine', 2.25, 3.15, -0.38, 0.38, 0.7, 1.4, 15000, 30000), C('battery', 0.3, 0.6, 0.8, 1.1, 0.7, 0.95, 900, 9000), C('steering', 2.4, 2.9, -0.85, -0.5, 0.6, 1.0, 2400, 14000), C('trans', 0.6, 1.9, -0.22, 0.22, 0.6, 0.9, 9000, 26000), C('tank', -0.6, 0.4, 0.55, 1.05, 0.6, 1.0, 1300, 3000), ...wheels(2.35, -1.95, 0.97, 0.54, 0.36, 2600)],
  fuel: 160, sound: { size: 1.45, exhaust: 1.25, rattle: 0.8 }, lights: [[3.42, -0.8], [3.42, 0.8]],
};
// ================================================================ BMP-1
// Vehículo de combate de infantería: motor delante a la derecha, conductor delante a la izquierda y el jefe detrás de él, torre de un solo hombre
// en el centro (el tirador a la izquierda del cañón, el cargador automático detrás) y ocho fusileros espalda con espalda a los lados del depósito
// central, cada uno con su tronera. Se entra por dos puertas traseras que son, a la vez, depósitos de combustible.
// Coraza: 19 mm inclinados delante (aguanta un 12,7), 16-18 en los costados (de cerca, un 12,7 los pasa) y 23/19/13 en la torre
const TX = -0.3; // eje de la torre
const T0 = (n, a, b, z0, z1, t, slope) => P(n, a, b, z0, z1, RHA, t, { turret: 0, slope });
const bmp1 = {
  trunk: { w: 8, h: 6, name: 'Compartimento del BMP-1', at: [-3.42, 0], door: 0, see: [-2.9, -1.25, -0.3, 0.3], hid: 1 },
  id: 'bmp1', name: 'BMP-1', L: 6.74, W: 2.94, H: 1.9, mass: 13200, cg: [0, 0, 0.86], wb: 3.9, track: 2.55, clear: 0.37, step: 0.62,
  drive: { kind: 'tracks', driven: 1, power: 221000, force: 72000, gears: [3.4, 6.6, 10.2, 14, 18], vmax: 18, vrev: 3, idle: 750, red: 2600, cyl: 6, diesel: 1, brake: 1.05, cda: 3.6, yaw: 1.0, flat: 0 },
  body: { col: '#b79f70', hard: 1, armor: 1, ifv: 1, z: 1.33, roof: 1.47, rw: [2.05, 1.27, 0.48, -0.33, -1.14, -1.96] },
  // tall: bulto entero (con torre, faros y trastos encima) para quien está fuera y a pie: por debajo de esa altura ni se ve ni se dispara por encima
  tall: [-3.34, 2.75, -1.2, 1.2, 2],
  opq: [[1.0, 3.3, -1.3, 1.3, 1.22], [-3.32, 1.0, -1.3, 1.3, 1.42], [TX - 0.7, TX + 0.7, -0.7, 0.7, 1.72]],
  doors: [{ name: 'puerta trasera izquierda', hinge: [-3.34, -0.88], len: 0.84, dir: Math.PI / 2, swing: 1, max: 1.7, z: 1.4, heavy: 1, fuel: 1, blind: 2 }, { name: 'puerta trasera derecha', hinge: [-3.34, 0.88], len: 0.84, dir: -Math.PI / 2, swing: -1, max: 1.7, z: 1.4, heavy: 1, fuel: 1, blind: 2 }],
  // eye: por dónde mira (periscopio) · view: sector que ve desde dentro · port: la tronera [x, y], el punto fijo por el que pasa el cañón. Desde esas plazas solo se dispara con el
  // cañón metido en ella, así que el arma pivota ahí y no gira más de lo que marca fire (35 grados a cada lado)
  seats: [{ role: 'driver', name: 'Conductor', x: 1.5, y: -0.72, z: 0.45, top: 1.36, dir: 0, zone: 'hull', to: [1], eye: 1.5, view: 0.95, hatch: [1.5, -0.72] }, { role: 'commander', name: 'Jefe', x: 0.72, y: -0.72, z: 0.5, top: 1.4, dir: 0, zone: 'hull', to: [0], eye: 1.72, view: 3.2, hatch: [0.72, -0.72] },
    { role: 'gunner', name: 'Tirador de la torre', x: TX, y: -0.2, z: 0.75, top: 1.82, dir: 0, zone: 'turret', to: [3, 7], gun: 0, eye: 1.92, hatch: [TX - 0.02, -0.26] },
    ...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((k) => ({ role: 'passenger', name: `Tronera ${s < 0 ? 'izquierda' : 'derecha'} ${k + 1}`, x: -1.28 - k * 0.52, y: s * 0.5, z: 0.5, top: 1.36, dir: s * Math.PI / 2, zone: 'hull', to: (s < 0 ? [3, 4, 5, 6] : [7, 8, 9, 10]).filter((q) => q !== (s < 0 ? 3 : 7) + k).concat(k ? [] : [2]), fire: [s * Math.PI / 2 - 0.62, s * Math.PI / 2 + 0.62], eye: 1.5, view: 0.8, port: [-1.28 - k * 0.52, s * 1.15] })))],
  access: [{ door: 0, out: [-4.35, -0.45], via: [-3.0, -0.5], seats: [6, 5, 4, 3] }, { door: 1, out: [-4.35, 0.45], via: [-3.0, 0.5], seats: [10, 9, 8, 7] }, { climb: 1, out: [1.5, -1.95], via: [1.5, -1.0], seats: [0, 1] }, { climb: 1, out: [0.6, -1.95], via: [0.72, -1.0], seats: [1, 0] }, { climb: 1, out: [TX, -1.95], via: [TX, -0.9], seats: [2] }, { climb: 1, out: [TX, 1.95], via: [TX, 0.9], seats: [2] }],
  guns: [{ w: 'grom', coax: 'pkt', load: { pg15v: 24, og15v: 16 }, kind: 'grom', x: TX, y: 0, z: 1.68, dir: 0, arc: [-3.2, 3.2], elev: [-0.07, 0.57], traverse: 0.35, seatD: 0.12, side: -0.24, len: 2.25 }],
  panels: [P('plancha frontal inferior', [3.3, -1.0], [3.3, 1.0], 0.42, 0.95, RHA, 19, { slope: 57 }), P('glacis', [2.75, -1.15], [2.75, 1.15], 0.95, 1.3, RHA, 7, { slope: 80 }), H('cubierta del motor', 0.95, 3.2, -1.15, 1.15, 1.32, RHA, 7), P('mamparo del motor', [0.95, 0], [0.95, 1.1], 0.5, 1.4, PLATE, 6),
    ...[[-1, 'izquierdo'], [1, 'derecho']].flatMap(([s, n]) => [P('costado superior ' + n, [2.95, s * 1.2], [-3.32, s * 1.2], 0.95, 1.44, RHA, 16, { slope: 14 }), P('costado inferior ' + n, [3.1, s * 1.08], [-3.25, s * 1.08], 0.42, 0.95, RHA, 18), P('faldón ' + n, [2.7, s * 1.46], [-2.8, s * 1.46], 0.72, 1.0, PLATE, 2), P('marco trasero ' + n, [-3.34, s * 1.2], [-3.34, s * 0.88], 0.45, 1.44, RHA, 16)]),
    P('puerta trasera izquierda', [-3.34, -0.88], [-3.34, -0.04], 0.48, 1.4, RHA, 16, { door: 0 }), P('puerta trasera derecha', [-3.34, 0.88], [-3.34, 0.04], 0.48, 1.4, RHA, 16, { door: 1 }), H('techo', -3.32, 0.95, -1.15, 1.15, 1.46, RHA, 6, { hole: [TX, 0, 0.66] }), H('piso', -3.25, 3.1, -1.05, 1.05, 0.42, RHA, 6),
    T0('mantelete', [0.74, -0.2], [0.74, 0.2], 1.5, 1.86, 26, 20), T0('frente de la torre izquierdo', [0.62, -0.18], [0.36, -0.68], 1.46, 1.86, 23, 42), T0('frente de la torre derecho', [0.62, 0.18], [0.36, 0.68], 1.46, 1.86, 23, 42), T0('costado de la torre izquierdo', [0.36, -0.68], [-0.42, -0.68], 1.46, 1.86, 19, 36), T0('costado de la torre derecho', [0.36, 0.68], [-0.42, 0.68], 1.46, 1.86, 19, 36), T0('trasera de la torre', [-0.7, -0.4], [-0.7, 0.4], 1.46, 1.86, 13, 30), T0('trasera izquierda de la torre', [-0.42, -0.68], [-0.7, -0.4], 1.46, 1.86, 15, 32), T0('trasera derecha de la torre', [-0.42, 0.68], [-0.7, 0.4], 1.46, 1.86, 15, 32), H('techo de la torre', TX - 0.6, TX + 0.6, -0.6, 0.6, 1.87, RHA, 6)],
  // fuel: arde si se perfora · turret: gira con la torre
  comps: [C('engine', 1.0, 2.25, 0.12, 1.0, 0.5, 1.2, 26000, 32000), C('radiator', 0.3, 0.9, 0.35, 1.05, 0.85, 1.36, 1900, 9000), C('battery', 0.2, 0.5, -1.05, -0.75, 0.5, 0.8, 1200, 9000), C('steering', 2.3, 2.6, -1.0, -0.55, 0.5, 0.95, 5200, 18000), C('trans', 2.3, 2.95, -0.5, 0.95, 0.45, 0.95, 16000, 28000), C('tank', -2.95, -1.2, -0.17, 0.17, 0.5, 1.02, 2400, 3000, { fuel: 1 }),
    C('fuelL', -3.46, -3.35, -0.84, -0.08, 0.55, 1.3, 1200, 3000, { fuel: 1, door: 0 }), C('fuelR', -3.46, -3.35, 0.08, 0.84, 0.55, 1.3, 1200, 3000, { fuel: 1, door: 1 }), C('ammo', TX - 0.62, TX + 0.35, 0.12, 0.72, 0.55, 1.3, 4200, 12000), C('optic', 0.9, 1.1, -0.95, -0.72, 1.47, 1.68, 500, 6000),
    C('gun', 0.55, 1.1, -0.1, 0.1, 1.58, 1.78, 11000, 40000, { turret: 0 }), C('pkt', 0.3, 0.8, 0.14, 0.26, 1.6, 1.74, 1600, 20000, { turret: 0 }), C('sight', 0.12, 0.4, -0.5, -0.28, 1.72, 1.97, 600, 6000, { turret: 0 }), C('traverse', -0.45, -0.15, 0.25, 0.55, 1.4, 1.62, 2600, 16000, { turret: 0 }), C('loader', -0.6, -0.15, -0.12, 0.22, 1.48, 1.74, 2200, 14000, { turret: 0 }),
    ...[['tL', -1], ['tR', 1]].map(([id, s]) => C(id, -3.1, 3.1, s * 1.32 - 0.15, s * 1.32 + 0.15, 0, 0.84, 24000, 34000, { wheel: 1, track: 1, x: 0, y: s * 1.32, r: 0.33, w: 0.3 }))],
  fuel: 460, sound: { size: 1.7, exhaust: 1.35, rattle: 0.35, tracks: 1 }, lights: [[2.95, -0.98], [2.95, 0.98]], exh: [0.75, 1.12], hot: [1.0, 2.2, 0.1, 0.95],
};
export const TURRET_X = TX;
export const VEHICLES = { bmp1, technical, camioneta, coche, truck, humvee_cargo, humvee_gun, humvee_armor };
// bastidor de orugas sin carrocería: valida la dirección diferencial de la que saldrá el Bradley. No aparece en ninguna partida
export const TRACK_RIG = { id: 'track_rig', name: 'Bastidor de orugas', test: 1, L: 6.4, W: 3.2, H: 1.2, mass: 22000, cg: [0, 0, 0.9], wb: 3.9, track: 2.6, clear: 0.45, drive: { kind: 'tracks', driven: 1, power: 370000, force: 150000, gears: [4, 8, 13, 19], vmax: 17, vrev: 5, idle: 700, red: 2600, cyl: 8, diesel: 1, brake: 1.1, cda: 4.5, yaw: 0.95, flat: 0 }, body: { col: '#7a7456' }, opq: [[-3.2, 3.2, -1.6, 1.6, 1.1]], doors: [], seats: [{ role: 'driver', name: 'Conductor', x: 1.6, y: -0.7, z: 0.5, top: 1.4, dir: 0, zone: 'hull', to: [], open: 1 }], access: [{ climb: 1, out: [1.6, -2.0], via: [1.6, -1.2], seats: [0] }], guns: [], panels: [], comps: [C('engine', 0.6, 2.4, 0, 1.0, 0.5, 1.1, 24000, 30000), C('radiator', 0.4, 0.6, 0, 1, 0.5, 1, 2000, 9000), C('battery', 0, 0.3, 0.8, 1.1, 0.5, 0.8, 900, 9000), C('steering', 2.4, 2.8, -0.4, 0.4, 0.5, 0.9, 6000, 20000), C('trans', 2.4, 3.0, -0.8, 0.8, 0.5, 1.0, 14000, 26000), C('tank', -2.6, -1.6, -0.6, 0.6, 0.5, 0.9, 1500, 3000), ...[['tL', -1], ['tR', 1]].map(([id, s]) => C(id, -3.1, 3.1, s * 1.35 - 0.25, s * 1.35 + 0.25, 0, 0.9, 16000, 30000, { wheel: 1, track: 1, x: 0, y: s * 1.35, r: 0.35, w: 0.5 }))], fuel: 300, sound: { size: 1.8, exhaust: 1.4, rattle: 0.2, tracks: 1 }, lights: [] };
export const defOf = (id) => VEHICLES[id] || (id === 'track_rig' ? TRACK_RIG : null);
