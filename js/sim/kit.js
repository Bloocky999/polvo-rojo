// Uniforme y equipo visible de cada personaje, como datos (colores y prendas). No dibuja nada: render/rig.js lo pinta y
// la simulación solo mira si lleva casco. Sale de la semilla (el número del personaje): igual en todas las máquinas.
import { RNG } from '../core/util.js';
const C = (s) => parseInt(s.slice(1), 16);
const shade = (c, f) => { let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; r = Math.min(255, r * f) | 0; g = Math.min(255, g * f) | 0; b = Math.min(255, b * f) | 0; return (r << 16) | (g << 8) | b; };

export function makeKit(type, seed, role) {
  if (type === 'operator') return Object.assign({ role }, { uni: C('#857a5c'), vest: C('#6f6448'), pouch: C('#5e5440'), pack: C('#685e44'), helm: C('#77694e'), head: 'helmet', headset: 1, glove: C('#35302a'), pants: C('#7a7054'), boot: C('#4a3c2c'), skin: C('#a37c5c'), camo: 1 }, role === 'medic' ? { pack: C('#5d634a'), medpack: 1 } : role === 'mg' ? { pack: C('#5a5240'), ammopack: 1 } : role === 'gren' ? { bando: 1 } : role === 'at' ? { pack: C('#565039'), tubes: 3 } : {});
  const r = new RNG(seed * 977 + 13);
  const shirts = ['#5a5a3e', '#2b2b2b', '#857655', '#4e5640', '#2c3a56', '#6a4a34', '#3e4a3a'];
  const vests = ['#4a4a32', '#262626', '#7a6a4c', '#3a3e2c'];
  const pants = ['#3a4a5e', '#7a6e52', '#262626', '#4e5640', '#5a4c3a'];
  const heads = ['shemagh', 'shemagh', 'helmet', 'cap', 'bare', 'shemagh2', 'beanie'];
  // milicia: camisa o chaqueta desparejada, a veces túnica (thob) larga, portacargadores de pecho barato,
  // pañuelo o gorro; el jefe de célula lleva radio
  const thobe = r.chance(0.24), tcol = r.pick(['#d9d3c4', '#bdb5a2', '#8e8778', '#5d5a52', '#e4e0d6']);
  const k = { uni: C(r.pick(shirts)), vest: C(r.pick(vests)), pouch: C(r.pick(vests)), pack: r.chance(0.4) ? C(r.pick(vests)) : 0, helm: C(r.pick(['#4a5236', '#5a5a46', '#2e3228'])), head: r.pick(heads), headset: 0, glove: r.chance(0.5) ? C('#2a2622') : C(r.pick(['#8a6448', '#6e4e38', '#a37c5c'])), pants: C(r.pick(pants)), boot: C(r.pick(['#2a221a', '#3a3028', '#d8d4cc', '#1a1a1a'])), skin: C(r.pick(['#8a6448', '#6e4e38', '#a37c5c', '#7a5a40'])), scarf: C(r.pick(['#c8bfae', '#d8d4cc', '#2a2a2a'])), scarfAcc: C(r.pick(['#8a2420', '#2a2a2a', '#3a4a6a'])), chestRig: r.chance(0.8) ? 1 : 0 };
  if (thobe) { k.thobe = 1; k.uni = C(tcol); k.pants = shade(C(tcol), 0.92); }
  if (role === 'leader') { k.radio = 1; k.chestRig = 1; k.head = r.pick(['shemagh2', 'cap', 'shemagh']); }
  if (role === 'dm') { k.head = r.pick(['shemagh', 'beanie', 'bare']); }
  return k;
}
