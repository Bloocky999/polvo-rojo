// Nombres de los compañeros: apellidos ingleses. Los tres primeros son el equipo de una partida suelta; el resto, los relevos de
// una campaña. Las campañas guardadas con los nombres de antes los cambian al cargarse, cada uno siempre por el mismo.
export const TEAM = ['Miller', 'Hayes', 'Brooks'];
export const POOL = [...TEAM, 'Carter', 'Sullivan', 'Walker', 'Bennett', 'Foster', 'Dawson', 'Palmer', 'Hudson', 'Parker', 'Mason', 'Reed', 'Shaw', 'Archer', 'Cole', 'Chapman', 'Graham', 'Harper', 'Lawson', 'Murphy', 'Porter', 'Quinn', 'Rhodes', 'Turner', 'Vaughn', 'Wyatt'];
export const CALLSIGNS = ['Anvil', 'Bastion', 'Chisel', 'Dagger', 'Hammer', 'Beacon'];
export const CAPTIVES = ['el cabo Luke Norton', 'la sargento Megan Ross', 'el doctor Ian Sawyer', 'la piloto Claire Ellis', 'el intérprete Adam Blake'];
const OLD = ['Vega', 'Ruiz', 'Moreno', 'Salas', 'Ibarra', 'Quiroga', 'Beltrán', 'Navas', 'Duarte', 'Ferrer', 'Lozano', 'Prieto', 'Montes', 'Rey', 'Solano', 'Arce', 'Bravo', 'Castaño', 'Gil', 'Herrera', 'Luna', 'Mena', 'Otero', 'Pardo', 'Robles', 'Tello', 'Vidal', 'Zamora'], MAP = new Map(OLD.map((n, i) => [n, POOL[i]]));
for (const [a, b] of [['Soler', 'Sawyer'], ['Nieto', 'Ellis'], ['Said', 'Blake']]) MAP.set(a, b);
const UNITS = new Map(['Ariete', 'Bastión', 'Cincel', 'Dardo', 'Yunque', 'Faro'].map((n, i) => [n, CALLSIGNS[i]]));
// nombre nuevo de un compañero guardado, y de una unidad propia («Convoy Dardo 2» → «Convoy Dagger 2»)
export const renamed = (n) => MAP.get(n) || n;
export const renamedUnit = (n) => String(n).replace(/[A-Za-zÀ-ÿ]+/g, (w) => UNITS.get(w) || w);
