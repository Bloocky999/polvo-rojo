// Uniforme y equipo visible de cada personaje, como datos (colores y prendas). No dibuja nada: render/rig.js lo pinta y
// la simulación solo mira si lleva casco. Sale de la semilla (el número del personaje): igual en todas las máquinas.
import { RNG } from '../core/util.js';
const C = (s) => parseInt(s.slice(1), 16);
const shade = (c, f) => { let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; r = Math.min(255, r * f) | 0; g = Math.min(255, g * f) | 0; b = Math.min(255, b * f) | 0; return (r << 16) | (g << 8) | b; };

export function makeKit(type, seed, role) {
  if (type === 'operator') return Object.assign({ role }, { uni: C('#706b5b'), vest: C('#43463a'), pouch: C('#535648'), pack: C('#4b4d40'), helm: C('#525445'), head: 'helmet', headset: 1, glove: C('#2b2a27'), pants: C('#625f50'), boot: C('#3a3026'), skin: C('#a37c5c'), camo: 1 }, role === 'medic' ? { pack: C('#6b6f5a'), medpack: 1 } : role === 'mg' || role === 'ammo' ? { pack: C('#7d6c48'), ammopack: 1 } : role === 'gren' ? { bando: 1 } : role === 'at' ? { pack: C('#4c4a38'), tubes: 3 } : role === 'rpg' ? { pack: C('#4c4a38'), tubes: 1 } : {});
  const r = new RNG(seed * 977 + 13); if (type === 'civil') return civil(r); if (type === 'rebel') return Object.assign(civil(r), { civ: 0, bag: 0 }); // un vecino que ha cogido un arma: la misma ropa
  const shirts = ['#5a5a3e', '#2b2b2b', '#857655', '#4e5640', '#2c3a56', '#6a4a34', '#3e4a3a'];
  const vests = ['#4a4a32', '#262626', '#7a6a4c', '#3a3e2c'];
  const pants = ['#3a4a5e', '#7a6e52', '#262626', '#4e5640', '#5a4c3a'];
  const heads = ['shemagh', 'shemagh', 'helmet', 'cap', 'bare', 'shemagh2', 'beanie'];
  // milicia: camisa o chaqueta desparejada, a veces túnica (thob) larga, portacargadores de pecho barato,
  // pañuelo o gorro; el jefe de célula lleva radio
  const thobe = r.chance(0.24), tcol = r.pick(['#d9d3c4', '#bdb5a2', '#8e8778', '#5d5a52', '#e4e0d6']);
  const k = { uni: C(r.pick(shirts)), vest: C(r.pick(vests)), pouch: C(r.pick(vests)), pack: r.chance(0.4) ? C(r.pick(vests)) : 0, helm: C(r.pick(['#4a5236', '#5a5a46', '#2e3228'])), head: r.pick(heads), headset: 0, glove: r.chance(0.5) ? C('#2a2622') : C(r.pick(['#8a6448', '#6e4e38', '#a37c5c'])), pants: C(r.pick(pants)), boot: C(r.pick(['#2a221a', '#3a3028', '#d8d4cc', '#1a1a1a'])), skin: C(r.pick(['#8a6448', '#6e4e38', '#a37c5c', '#7a5a40'])), scarf: C(r.pick(['#c8bfae', '#d8d4cc', '#2a2a2a'])), scarfAcc: C(r.pick(['#8a2420', '#2a2a2a', '#3a4a6a'])), chestRig: r.chance(0.8) ? 1 : 0 };
  if (thobe) { k.thobe = 1; k.uni = C(tcol); k.pants = shade(C(tcol), 0.92); }
  if (role === 'medic') { k.medpack = 1; k.pack = 0x5b5a48; }
  if (role === 'ammo') { k.ammopack = 1; k.pack = 0x6a5c3e; }
  if (role === 'leader') { k.radio = 1; k.chestRig = 1; k.head = r.pick(['shemagh2', 'cap', 'shemagh']); }
  if (role === 'dm') { k.head = r.pick(['shemagh', 'beanie', 'bare']); }
  return k;
}
// gente del pueblo: túnica larga o camisa y pantalón ellos; abaya o vestido con pañuelo ellas. Colores apagados por el sol, y alguno mayor
function civil(r) {
  const woman = r.chance(0.46) ? 1 : 0, old = r.chance(0.22) ? 1 : 0, skin = C(r.pick(['#8a6448', '#6e4e38', '#a37c5c', '#7a5a40', '#b08a68'])), boot = C(r.pick(['#5a4632', '#3a2c20', '#6a5a48', '#2a221c'])), k = { civ: 1, woman, old, skin, glove: skin, boot, pack: 0, headset: 0, hair: C(old ? r.pick(['#8c8880', '#b8b4aa', '#6e6a62']) : r.pick(['#1a1512', '#2a2018', '#15120e'])) };
  if (woman) { const u = r.pick(['#2a2a30', '#3a2f3c', '#41504e', '#6a4638', '#4c5a3e', '#7a5c3a', '#2f3e54', '#5c3440']); Object.assign(k, { thobe: 1, uni: C(u), pants: shade(C(u), 0.9), head: 'hijab', scarf: C(r.pick(['#1f1f24', '#8a3f3a', '#c9b68e', '#4a6470', '#6e7a4c', '#b98a4a', '#d8d0c0', '#5a4668'])) }); }
  else if (r.chance(0.5)) { const u = r.pick(['#d9d3c4', '#c9bfa8', '#a89c84', '#8d93a0', '#b7a486', '#e2ddd0']); Object.assign(k, { thobe: 1, uni: C(u), pants: shade(C(u), 0.92), head: r.pick(['kufi', 'shemagh', 'bare', 'kufi']), scarf: C(r.pick(['#d8d4cc', '#c8bfae'])), scarfAcc: C(r.pick(['#8a2420', '#2a2a2a'])) }); }
  else Object.assign(k, { uni: C(r.pick(['#6f7f8c', '#8c6a4a', '#a8a090', '#5b6b52', '#7c4a42', '#c2b79c', '#48586c', '#94803e'])), pants: C(r.pick(['#4a4438', '#3a4252', '#6a604c', '#2f2c28', '#7a6e58'])), head: r.pick(['bare', 'bare', 'cap', 'kufi']), scarfAcc: C(r.pick(['#4a5a6a', '#6a4a34', '#3a3a34'])) });
  k.vest = k.uni; k.pouch = k.uni; return k;
}
