// Datos de armas. v0 en m/s, E0 en julios en boca, dmg = daño de referencia a plena energía.
export const WEAPONS = {
  m4: { name: 'M4A1', cal: '5.56×45 mm', rpm: 800, modes: ['SEMI', 'AUTO'], mag: 30, mags: 6, v0: 910, E0: 1750, k: 0.0011, dmg: 40, hip: 0.032, ads: 0.0055, kick: 0.010, bloom: 0.0045, tac: 2.3, empty: 2.85, loud: 190, sup: true, steel: false, adsT: 0.22, move: 1.0 },
  g19: { name: 'Glock 19', cal: '9×19 mm', rpm: 500, modes: ['SEMI'], mag: 15, mags: 3, v0: 375, E0: 500, k: 0.0022, dmg: 30, hip: 0.034, ads: 0.011, kick: 0.028, bloom: 0.009, tac: 1.65, empty: 2.05, loud: 130, sup: false, steel: false, adsT: 0.14, move: 1.06 },
  akm: { name: 'AKM', cal: '7.62×39 mm', rpm: 600, modes: ['AUTO'], mag: 30, mags: 4, v0: 715, E0: 2050, k: 0.0016, dmg: 48, hip: 0.04, ads: 0.012, kick: 0.017, bloom: 0.007, tac: 2.7, empty: 3.3, loud: 200, sup: true, steel: true, adsT: 0.3, move: 1 },
  ak74: { name: 'AK-74', cal: '5.45×39 mm', rpm: 650, modes: ['AUTO'], mag: 30, mags: 4, v0: 880, E0: 1400, k: 0.0012, dmg: 38, hip: 0.036, ads: 0.010, kick: 0.012, bloom: 0.005, tac: 2.6, empty: 3.2, loud: 190, sup: true, steel: true, adsT: 0.28, move: 1 },
  pkm: { name: 'PKM', cal: '7.62×54R', rpm: 680, modes: ['AUTO'], mag: 100, mags: 2, v0: 825, E0: 3500, k: 0.0010, dmg: 58, hip: 0.05, ads: 0.016, kick: 0.02, bloom: 0.006, tac: 6.5, empty: 7.0, loud: 230, sup: true, steel: true, adsT: 0.4, move: 0.8, tracer: 4 },
  svd: { scope: 1, name: 'SVD Dragunov', cal: '7.62×54R', rpm: 300, modes: ['SEMI'], mag: 10, mags: 5, v0: 830, E0: 3900, k: 0.00085, dmg: 72, hip: 0.05, ads: 0.0011, kick: 0.034, bloom: 0.006, tac: 3.0, empty: 3.6, loud: 215, sup: true, steel: true, adsT: 0.34, move: 0.6, snd: 'svd' },
  m4gl: { name: 'M4A1 · M203', cal: '5.56×45 mm', rpm: 800, modes: ['SEMI', 'AUTO'], mag: 30, mags: 6, v0: 910, E0: 1750, k: 0.0011, dmg: 40, hip: 0.034, ads: 0.006, kick: 0.010, bloom: 0.0045, tac: 2.4, empty: 2.95, loud: 190, sup: true, steel: false, adsT: 0.25, move: 0.95, snd: 'm4', draw: 'm4gl' },
  m203: { name: 'M203 · 40 mm', cal: '40×46 mm HE', rpm: 30, modes: ['SEMI'], mag: 1, mags: 10, v0: 76, E0: 0, k: 0, dmg: 0, hip: 0.03, ads: 0.012, kick: 0.05, bloom: 0, tac: 2.6, empty: 2.6, loud: 60, sup: false, steel: false, adsT: 0.25, move: 0.95, launcher: 1, draw: 'm4gl' },
  m249: { name: 'M249 SAW', cal: '5.56×45 mm', rpm: 800, modes: ['AUTO'], mag: 200, mags: 3, v0: 915, E0: 1750, k: 0.0011, dmg: 40, hip: 0.045, ads: 0.0095, kick: 0.011, bloom: 0.0038, tac: 6.2, empty: 7.0, loud: 195, sup: true, steel: false, adsT: 0.4, move: 0.84, tracer: 4, snd: 'm249' },
  mk14: { name: 'Mk 14 EBR', cal: '7.62×51 mm', rpm: 650, modes: ['SEMI'], mag: 20, mags: 6, v0: 850, E0: 3300, k: 0.0009, dmg: 62, hip: 0.042, ads: 0.0014, kick: 0.03, bloom: 0.006, tac: 2.6, empty: 3.1, loud: 210, sup: true, steel: false, adsT: 0.32, move: 0.93, snd: 'mk14', scope: 1 },
  // escopeta semiautomática de tubo: se carga cartucho a cartucho; 00 Buck = 9 perdigones
  m1014: { name: 'M1014', cal: '12/70', rpm: 300, modes: ['SEMI'], mag: 7, mags: 0, v0: 400, E0: 420, k: 0.0045, dmg: 15, pellets: 9, choke: 0.045, hip: 0.03, ads: 0.012, kick: 0.045, bloom: 0.01, tac: 0.5, empty: 0.5, loud: 215, sup: true, steel: false, adsT: 0.25, move: 0.97, tube: 1, shellT: 0.48 },
  // ametralladora ligera de la milicia: acepta cargadores de AK (30) y los suyos de 45
  rpk: { name: 'RPK', cal: '7.62×39 mm', rpm: 600, modes: ['AUTO'], mag: 45, mags: 4, v0: 745, E0: 2150, k: 0.0015, dmg: 48, hip: 0.045, ads: 0.0105, kick: 0.015, bloom: 0.0045, tac: 3.2, empty: 3.8, loud: 205, sup: true, steel: true, adsT: 0.35, move: 0.88, snd: 'akm' },
  // lanzacohetes RPG-7 con PG-7V: el cohete sale a 115 m/s y se arma a los 5 m
  rpg7: { name: 'RPG-7', cal: 'PG-7V 85 mm', rpm: 20, modes: ['SEMI'], mag: 1, mags: 3, v0: 115, E0: 0, k: 0, dmg: 0, hip: 0.035, ads: 0.012, kick: 0.07, bloom: 0, tac: 5.5, empty: 5.5, loud: 120, sup: false, steel: false, adsT: 0.45, move: 0.85, launcher: 1, rocket: 1, draw: 'rpg' },
  // AT4: tubo de 84 mm de un solo disparo; se tira al usarlo. Lo que hace al llegar depende del modelo (ROCK, en explosives.js)
  at4: { name: 'AT4', cal: '84 mm', rpm: 30, modes: ['SEMI'], mag: 1, mags: 1, v0: 285, E0: 0, k: 0, dmg: 0, hip: 0.03, ads: 0.0042, kick: 0.06, bloom: 0, tac: 3.6, empty: 3.6, loud: 220, sup: false, steel: false, adsT: 0.5, move: 0.8, launcher: 1, rocket: 1, draw: 'at4' },
  // ---- unidades de intervención y lo que se encuentra en la calle. like: el arma de siempre a la que se parece; de ella sale lo que aquí no se diga
  hk416: { like: 'm4', name: 'HK416', cal: '5.56×45 mm', rpm: 850, modes: ['SEMI', 'AUTO'], mag: 30, mags: 6, v0: 850, E0: 1560, k: 0.0012, dmg: 39, hip: 0.029, ads: 0.0052, kick: 0.0098, bloom: 0.0042, tac: 2.25, empty: 2.8, loud: 195, sup: true, steel: false, adsT: 0.2, move: 1.02, snd: 'm4' },
  g36c: { like: 'm4', name: 'HK G36C', cal: '5.56×45 mm', rpm: 750, modes: ['SEMI', 'AUTO'], mag: 30, mags: 6, v0: 722, E0: 1300, k: 0.0013, dmg: 37, hip: 0.027, ads: 0.0058, kick: 0.0104, bloom: 0.0044, tac: 2.4, empty: 2.95, loud: 200, sup: true, steel: false, adsT: 0.19, move: 1.04, snd: 'm4' },
  mp5: { like: 'm4', name: 'HK MP5A3', cal: '9×19 mm', rpm: 800, modes: ['SEMI', 'AUTO'], mag: 30, mags: 5, v0: 400, E0: 570, k: 0.0021, dmg: 30, hip: 0.024, ads: 0.0054, kick: 0.0058, bloom: 0.003, tac: 2.4, empty: 2.95, loud: 135, sup: false, steel: false, adsT: 0.17, move: 1.05, snd: 'g19' },
  mp7: { like: 'm4', name: 'HK MP7A1', cal: '4.6×30 mm', rpm: 950, modes: ['SEMI', 'AUTO'], mag: 40, mags: 5, v0: 720, E0: 500, k: 0.0016, dmg: 25, hip: 0.024, ads: 0.0056, kick: 0.0052, bloom: 0.0028, tac: 2.1, empty: 2.6, loud: 140, sup: true, steel: true, adsT: 0.15, move: 1.07, snd: 'g19' },
  m870: { like: 'm1014', name: 'Remington 870 MCS', cal: '12/70', rpm: 62, modes: ['SEMI'], mag: 6, mags: 0, v0: 400, E0: 420, k: 0.0045, dmg: 15, pellets: 9, choke: 0.05, hip: 0.032, ads: 0.013, kick: 0.05, bloom: 0.01, tac: 0.55, empty: 0.55, loud: 215, sup: true, steel: false, adsT: 0.27, move: 0.97, tube: 1, shellT: 0.55, snd: 'm1014' },
  uzi: { like: 'mp5', name: 'Uzi', cal: '9×19 mm', rpm: 600, modes: ['AUTO'], mag: 32, mags: 3, v0: 400, E0: 560, k: 0.0022, dmg: 30, hip: 0.033, ads: 0.0105, kick: 0.0088, bloom: 0.005, tac: 2.5, empty: 3.1, loud: 135, sup: false, steel: false, adsT: 0.2, move: 1.03, snd: 'g19' },
  g17: { like: 'g19', name: 'Glock 17', cal: '9×19 mm', rpm: 500, modes: ['SEMI'], mag: 17, mags: 3, v0: 380, E0: 520, k: 0.0022, dmg: 30, hip: 0.031, ads: 0.0098, kick: 0.026, bloom: 0.0085, tac: 1.65, empty: 2.05, loud: 130, sup: false, steel: false, adsT: 0.14, move: 1.06, snd: 'g19' },
  stac: { like: 'g19', name: 'Staccato P', cal: '9×19 mm', rpm: 540, modes: ['SEMI'], mag: 17, mags: 3, v0: 382, E0: 525, k: 0.0022, dmg: 30, hip: 0.029, ads: 0.0084, kick: 0.021, bloom: 0.0074, tac: 1.7, empty: 2.1, loud: 130, sup: false, steel: false, adsT: 0.14, move: 1.05, snd: 'g19' },
  p320: { like: 'g19', name: 'SIG P320', cal: '9×19 mm', rpm: 500, modes: ['SEMI'], mag: 17, mags: 3, v0: 380, E0: 520, k: 0.0022, dmg: 30, hip: 0.031, ads: 0.0095, kick: 0.027, bloom: 0.0085, tac: 1.65, empty: 2.05, loud: 130, sup: false, steel: false, adsT: 0.14, move: 1.06, snd: 'g19' },
  rev: { like: 'g19', name: 'Ruger GP100', cal: '.357 Magnum', rpm: 130, modes: ['SEMI'], mag: 6, mags: 2, v0: 440, E0: 780, k: 0.0021, dmg: 46, hip: 0.04, ads: 0.012, kick: 0.052, bloom: 0.014, tac: 3.2, empty: 3.2, loud: 165, sup: true, steel: false, adsT: 0.18, move: 1.04, snd: 'g19' },
  // lanzador de aire comprimido: bolas de goma de 8,5 g a 91 m/s, sin vaina ni fogonazo. Cada golpe duele menos que el de la escopeta, pero tira seguido y a más distancia
  fn303: { like: 'mp5', name: 'FN 303', cal: '.68 de goma', rpm: 280, modes: ['SEMI'], mag: 15, mags: 5, v0: 91, E0: 35, k: 0.0065, dmg: 1, hip: 0.026, ads: 0.0058, kick: 0.006, bloom: 0.0035, tac: 2.7, empty: 3, loud: 34, sup: false, steel: false, adsT: 0.19, move: 1.03, snd: 'fn303', soft: 1, pen: 0.01, plate: 0.01, blow: 0.72, air: 1 },
  // armas montadas en emplazamiento (trípode): sin balanceo del tirador, retroceso absorbido por el montaje
  pkm_t: { name: 'PKM · trípode', cal: '7.62×54R', rpm: 680, modes: ['AUTO'], mag: 200, mags: 3, v0: 825, E0: 3500, k: 0.0010, dmg: 58, hip: 0.0075, ads: 0.0045, kick: 0.006, bloom: 0.0018, tac: 7.5, empty: 8.0, loud: 230, sup: true, steel: true, adsT: 0.3, move: 0, tracer: 4, snd: 'pkm', mounted: 1, traverse: 2.6 },
  m240_t: { name: 'M240B', cal: '7,62×51 mm', rpm: 650, modes: ['AUTO'], mag: 200, mags: 5, v0: 850, E0: 3350, k: 0.0010, dmg: 57, hip: 0.0065, ads: 0.0036, kick: 0.005, bloom: 0.0016, tac: 7.0, empty: 7.6, loud: 230, sup: true, steel: false, adsT: 0.3, move: 0, tracer: 4, snd: 'm240', mounted: 1, traverse: 2.6 },
  dshk: { name: 'DShKM 12,7', cal: '12.7×108 mm', rpm: 580, modes: ['AUTO'], mag: 50, mags: 4, v0: 850, E0: 18000, k: 0.0006, dmg: 160, hip: 0.0085, ads: 0.005, kick: 0.012, bloom: 0.0026, tac: 9.0, empty: 9.5, loud: 270, sup: true, steel: true, adsT: 0.35, move: 0, tracer: 3, snd: 'dshk', mounted: 1, traverse: 1.5 },
  // torre del BMP-1: cañón de ánima lisa y baja presión 2A28 «Grom» (carga automática, unos 8 disparos por minuto) y, a su derecha, la PKT coaxial
  grom: { name: '2A28 Grom', cal: '73 mm', rpm: 60, modes: ['SEMI'], mag: 1, mags: 1, v0: 400, E0: 0, k: 0, dmg: 0, hip: 0.0055, ads: 0.0022, kick: 0.05, bloom: 0, tac: 7.5, empty: 7.5, loud: 300, sup: true, steel: true, adsT: 0.35, move: 0, launcher: 1, rocket: 1, auto: 1, snd: 'dshk', mounted: 1, traverse: 0.35 },
  pkt: { name: 'PKT coaxial', cal: '7.62×54R', rpm: 750, modes: ['AUTO'], mag: 250, mags: 8, v0: 855, E0: 3600, k: 0.0010, dmg: 58, hip: 0.0065, ads: 0.0035, kick: 0.003, bloom: 0.0015, tac: 8.0, empty: 8.5, loud: 230, sup: true, steel: true, adsT: 0.3, move: 0, tracer: 4, snd: 'pkm', mounted: 1, traverse: 0.35 },
  m2: { name: 'M2HB .50', cal: '12.7×99 mm', rpm: 550, modes: ['AUTO'], mag: 100, mags: 5, v0: 890, E0: 17000, k: 0.0006, dmg: 155, hip: 0.0085, ads: 0.0048, kick: 0.011, bloom: 0.0024, tac: 8.0, empty: 8.8, loud: 270, sup: true, steel: false, adsT: 0.35, move: 0, tracer: 5, snd: 'm2', mounted: 1, traverse: 1.7 },
};
// tablas por arma: la que no tiene entrada propia toma la del arma a la que se parece
export const likeOf = (id) => WEAPONS[id]?.like || id, isPistol = (id) => id === 'g19' || WEAPONS[id]?.like === 'g19';
export const fill = (T) => { for (let n = 0; n < 2; n++) for (const k in WEAPONS) { const l = WEAPONS[k].like; if (l && !(k in T) && l in T) T[k] = T[l]; } return T; };
// calor por disparo (fracción del límite del cañón): con fuego continuo un fusil se satura hacia los 130-160
// disparos, una ametralladora de cinta hacia los 250-350; el ánima se enfría más deprisa cuanto más caliente está
const HEAT = fill({ m1014: 1 / 70, rpk: 1 / 200, rpg7: 0, at4: 0, m4: 1 / 150, m4gl: 1 / 150, g19: 1 / 120, akm: 1 / 135, ak74: 1 / 140, pkm: 1 / 300, svd: 1 / 85, m203: 0, m249: 1 / 280, mk14: 1 / 95, pkm_t: 1 / 320, m240_t: 1 / 340, dshk: 1 / 220, grom: 0, pkt: 1 / 420, m2: 1 / 240 });
export function coolGun(gun, dt) { if (gun.heat > 0) gun.heat = Math.max(0, gun.heat - dt * (0.004 + 0.019 * gun.heat)); if (gun.hot && gun.heat < 0.8) gun.hot = false; if (gun.ch > 0) gun.ch = Math.max(0, gun.ch - dt * (0.0034 + 0.0155 * gun.ch)); }
// el supresor se traga el gas de cada disparo y se calienta antes que el cañón (ch, de 0 a 1). Al rojo, el gas se le va comiendo los tabiques por
// dentro (cw, de 0 a 1): cada vez calla menos y, a fuerza de insistir, revienta. Frío y a ráfagas cortas no se gasta
const CANH = { m4: 1 / 95, m4gl: 1 / 95, mk14: 1 / 58, g19: 1 / 85 }, CANLIFE = 45;
export function canShot(gun) { gun.ch = Math.min(1, (gun.ch || 0) + (CANH[gun.id] || 1 / 90)); const o = gun.cw || 0; if (gun.ch > 0.8 && o < 1) gun.cw = Math.min(1, o + (gun.ch - 0.8) * 5 / CANLIFE); return o < 1 && gun.cw >= 1; }
export const quiet = (gun) => (gun.sil && !(gun.cw >= 1) ? 1 : 0), hotOf = (gun) => Math.max(gun.heat || 0, gun.sil ? gun.ch || 0 : 0);
// poner el supresor, de 0 a 1 (quitarlo es lo mismo al revés): sacarlo de la bolsa, llevarlo a la boca del cañón, enroscarlo y comprobar que no se
// mueve. in: cuánto falta para que llegue al cañón · off: cuánto queda por enroscar · turn: giro
export const CANT = { arm: 0.13, bag: 0.17, at: 0.31, s0: 0.36, s1: 0.86, end: 0.93 };
export const canStep = (u) => { const k = Math.max(0, Math.min(1, (u - CANT.s0) / (CANT.s1 - CANT.s0))), n = Math.min(2, Math.floor(k * 3)), q = k * 3 - n, e = q * q * (3 - 2 * q); return { in: Math.max(0, Math.min(1, 1 - (u - CANT.bag) / (CANT.at - CANT.bag))), off: 1 - (n + e) / 3, turn: (n + e) * 4.2, tw: k > 0 && k < 1 ? Math.sin(q * Math.PI) : 0 }; };
const MT = fill({ fn303: 'goma15', hk416: 'stanag30', g36c: 'g36_30', mp5: 'mp5_30', mp7: 'mp7_40', uzi: 'uzi_32', g17: 'g17_17', stac: 'stac_17', p320: 'p320_17', rev: 'rev_6', m1014: '12g', rpk: 'akm30', rpg7: 'pg7', at4: 'at4', m4: 'stanag30', m4gl: 'stanag30', m249: 'm249_200', mk14: 'm14_20', g19: 'glock15', akm: 'akm30', ak74: 'ak74_30', pkm: 'pkm100', svd: 'svd10', m203: '40mm' });
for (const k in WEAPONS) { WEAPONS[k].id = k; WEAPONS[k].magType = MT[k] || null; WEAPONS[k].heat = HEAT[k] ?? 1 / 150; WEAPONS[k].barrel = k === 'm249' || k === 'pkm' || k === 'pkm_t' || k === 'm240_t'; } export const HEAVY73 = { pg15v: { name: 'PG-15V', full: 'PG-15V de carga hueca', short: 'HEAT' }, og15v: { name: 'OG-15V', full: 'OG-15V de fragmentación', short: 'HE' } };

// cómo se nota cada arma en las manos. cam: cuánto empuja la vista hacia atrás cada disparo (m) · pull: hacia dónde se va el cañón en una ráfaga
// (positivo, a la derecha; hay que corregirlo con el ratón) · wob: cuánto cabecea de lado a lado · fl: fogonazo [largo en m, ancho, probabilidad
// de verse de día, chorros laterales del freno de boca]
const FEEL = {
  fn303: [0.016, 0.06, 0, null],
  mp5: [0.02, 0.09, 0.04, [0.34, 0.55, 0.5, 0]], mp7: [0.019, 0.12, 0, [0.42, 0.5, 0.5, 0]], uzi: [0.03, 0.2, 0.16, [0.4, 0.6, 0.75, 0]], rev: [0.1, 0.1, 0, [0.7, 0.8, 1, 0.5]], m870: [0.19, 0.3, 0, [1.0, 0.85, 1, 0]],
  m4: [0.034, 0.14, 0, [0.5, 0.62, 0.65, 0]], m249: [0.04, 0.24, 0.12, [0.62, 0.7, 0.8, 0]], g19: [0.05, 0.12, 0, [0.4, 0.6, 0.8, 0]], akm: [0.062, 0.44, 0, [0.85, 0.62, 1, 0]], ak74: [0.034, 0.2, 0, [0.5, 0.6, 0.85, 0.45]], rpk: [0.052, 0.34, 0.1, [0.85, 0.6, 1, 0]],
  pkm: [0.066, 0.22, 0.3, [1.05, 0.6, 1, 0]], mk14: [0.105, 0.22, 0, [0.8, 0.55, 1, 0.4]], svd: [0.135, 0.28, 0, [0.85, 0.5, 1, 0]], m1014: [0.175, 0.34, 0, [1.0, 0.85, 1, 0]], pkm_t: [0.03, 0.05, 0.2, [1.05, 0.6, 1, 0]], m240_t: [0.03, 0.05, 0.2, [1.0, 0.6, 1, 0]], pkt: [0.012, 0, 0.1, [1.0, 0.6, 1, 0]],
  dshk: [0.075, 0.06, 0.25, [1.5, 0.6, 1, 0.8]], m2: [0.07, 0.05, 0.22, [1.6, 0.55, 1, 0]], m203: [0.09, 0, 0, null], rpg7: [0.14, 0, 0, null], at4: [0.12, 0, 0, null], grom: [0.2, 0, 0, null], m4gl: [0.034, 0.14, 0, [0.5, 0.62, 0.65, 0]],
};
for (const k in WEAPONS) { const [cam, pull, wob, fl] = FEEL[k] || FEEL[likeOf(k)] || FEEL.m4; Object.assign(WEAPONS[k], { cam, pull, wob, fl }); }
// empuje lateral del disparo n de una ráfaga, de −1 a 1: los primeros van casi rectos y a partir de ahí el arma tira hacia su lado
export function pullOf(w, n, r) { const k = Math.min(1, n / 7); return (r - 0.5) * 0.75 + w.pull * (0.2 + 0.8 * k) + w.wob * Math.sin(n * 0.62) * k; }

// Estado de un arma concreta: cargadores con su número real de balas y bala en recámara
export function makeGun(id, magsOverride) {
  const w = WEAPONS[id], n = magsOverride ?? w.mags;
  if (w.launcher) return { ammo: ammoOf(w), w, id, mag: 0, chamber: 1, mags: Array(Math.max(0, n - 1)).fill(1), mode: 0, cd: 0, reload: -1, reloadDur: 0, empty: false, bloom: 0, recoil: 0, trig: false, heat: 0, jam: false, hot: false };
  return { ammo: ammoOf(w), w, id, mag: w.mag, chamber: 1, mags: Array(Math.max(0, n - 1)).fill(w.mag), mode: w.modes.length - 1, cd: 0, reload: -1, reloadDur: 0, empty: false, bloom: 0, recoil: 0, trig: false, heat: 0, jam: false, hot: false };
}
// armas que admiten supresor, y cuánto se oye un disparo (m)
export const CAN = new Set(['m4', 'm4gl', 'mk14', 'g19', 'hk416', 'g17']);
// armas con raíl para una empuñadura delantera: sujeta mejor el cañón, así que sube menos y se abre menos en ráfaga. Con el M203 no cabe
export const GRIP = new Set(['m4', 'mk14']), gripK = (gun) => (gun.grip && GRIP.has(gun.id) ? 0.78 : 1);
// raíl arriba y al costado: láser infrarrojo y linterna infrarroja. Solo se ven con visor nocturno
export const RAIL = new Set(['m4', 'm4gl', 'mk14', 'm249']), irBits = (gun) => (gun && RAIL.has(gun.id) ? (gun.las ? 1 : 0) | (gun.ilu ? 2 : 0) : 0);
// sin el estampido todavía queda el chasquido de la bala: se oye a menos de la mitad de distancia, no a unos pocos metros
export const loudOf = (gun) => { if (!gun.sil) return gun.w.loud; const w = gun.cw || 0, k = isPistol(gun.id) ? 0.28 : 0.42; return Math.round(gun.w.loud * (w >= 1 ? 0.92 : k + (0.75 - k) * w * w)); };
export const ammoIn = (gun) => gun.mag + gun.chamber;

// ---------------------------------------------------------------- munición
// calibre de cada tipo de cargador y variantes de cartucho. Modificadores sobre el arma:
// E energía, dmg daño en carne, pen desgaste al atravesar material (menos = penetra más), plate energía
// efectiva contra placas y cascos, tracer todas trazadoras, pellets/E/dmg para escopeta (bala única)
export const CAL = { goma15: '68', stanag30: '556', m249_200: '556', m14_20: '762n', akm30: '762s', ak74_30: '545', pkm100: '762r', svd10: '762r', glock15: '9', g36_30: '556', mp5_30: '9', mp7_40: '46', uzi_32: '9', g17_17: '9', stac_17: '9', p320_17: '9', rev_6: '357', '12g': '12g', '40mm': '40', pg7: 'pg7', at4: '84' };
export const AMMO = {
  m855: { cal: '556', name: 'M855 FMJ', short: 'FMJ', d: 'Bala estándar con núcleo de acero parcial.' },
  m995: { cal: '556', name: 'M995 AP', short: 'AP', pen: 0.5, plate: 2.3, dmg: 0.9, d: 'Perforante de wolframio: atraviesa muros finos, chapa y placas de nivel III.' },
  m856: { cal: '556', name: 'M856 trazadora', short: 'TRZ', tracer: 1, dmg: 0.97, d: 'Deja estela visible: corrige el tiro, pero delata la posición.' },
  m80: { cal: '762n', name: 'M80 FMJ', short: 'FMJ', d: 'Bala estándar 7,62 OTAN.' },
  m993: { cal: '762n', name: 'M993 AP', short: 'AP', pen: 0.45, plate: 1.7, dmg: 0.92, d: 'Núcleo de wolframio: atraviesa placas de nivel III y bloque fino.' },
  m62: { cal: '762n', name: 'M62 trazadora', short: 'TRZ', tracer: 1, d: 'Trazadora 7,62 OTAN.' },
  ps: { cal: '762s', name: '57-N-231 PS', short: 'PS', d: 'Bala de núcleo de acero dulce, la estándar del AK.' },
  bp: { cal: '762s', name: '7N23 BP', short: 'BP', pen: 0.55, plate: 1.9, dmg: 0.92, d: 'Perforante de acero templado.' },
  t45: { cal: '762s', name: 'T-45M trazadora', short: 'TRZ', tracer: 1, d: 'Trazadora 7,62×39.' },
  n7n6: { cal: '545', name: '7N6 PS', short: 'PS', d: 'Estándar 5,45: cavidad de aire en la punta, voltea dentro del cuerpo.', dmg: 1.05 },
  n7n22: { cal: '545', name: '7N22 BP', short: 'BP', pen: 0.55, plate: 2.0, dmg: 0.9, d: 'Perforante 5,45.' },
  lps: { cal: '762r', name: '57-N-323S LPS', short: 'LPS', d: 'Estándar 7,62×54R.' },
  b32: { cal: '762r', name: 'B-32 API', short: 'B-32', pen: 0.5, plate: 1.6, d: 'Perforante incendiaria.' },
  t46: { cal: '762r', name: 'T-46 trazadora', short: 'TRZ', tracer: 1, d: 'Trazadora 7,62×54R.' },
  ss46: { cal: '46', name: '4,6×30 AP', short: 'AP', pen: 0.6, plate: 2.1, d: 'Bala de acero, pequeña y rapidísima: pasa chalecos que paran la 9 mm.' },
  jhp357: { cal: '357', name: '.357 Magnum', short: '.357', pen: 1.1, plate: 0.8, d: 'Punta blanda de revólver.' },
  fmj9: { cal: '9', name: '9 mm FMJ', short: 'FMJ', d: 'Encamisada estándar.' },
  jhp9: { cal: '9', name: '9 mm JHP', short: 'JHP', pen: 1.8, plate: 0.6, dmg: 1.4, d: 'Expansiva: mucho más daño en carne, casi nada contra protección.' },
  buck: { cal: '12g', name: '12/70 00 Buck', short: 'BUCK', d: 'Nueve perdigones de 8,4 mm. Devastador de cerca, se dispersa con la distancia.' },
  slug: { cal: '12g', name: '12/70 Slug', short: 'SLUG', pellets: 1, E: 7.2, dmg: 4.8, k: 0.55, pen: 0.8, plate: 0.8, d: 'Bala única de 28 g: alcance y penetración en puertas y chapa.' },
  bean: { cal: '12g', name: '12/70 de goma', short: 'GOMA', pellets: 1, E: 0.42, dmg: 0.1, k: 3.2, pen: 0, plate: 0, v: 0.24, soft: 1, d: 'Saquito de goma de 40 g: dobla a quien lo recibe y no atraviesa nada. De cerca y a la cabeza puede matar. No abre cerraduras.' },
  goma68: { cal: '68', name: 'Bola de goma .68', short: 'GOMA', soft: 1, d: 'Bola de goma de 8,5 g impulsada por aire. Dobla a la segunda o la tercera y no atraviesa nada.' },
  he40: { cal: '40', name: 'M433 HEDP', short: 'HEDP', d: 'Doble propósito: fragmentación y carga hueca ligera.' },
  pg7v: { cal: 'pg7', name: 'PG-7V', short: 'PG-7V', d: 'Cohete de carga hueca.' },
  at4heat: { cal: '84', name: 'AT4 HEAT', short: 'HEAT', d: 'Carga hueca: perfora 420 mm de blindaje. Contra vehículos y blindados; contra gente, poca metralla. Necesita espacio libre detrás.' },
  at4hedp: { cal: '84', name: 'AT4 HEDP 502', short: 'HEDP', d: 'Doble propósito con retardo: atraviesa la pared y estalla dentro. Contra gente a cubierto y vehículos ligeros (150 mm). Necesita espacio libre detrás.' },
  at4cs: { cal: '84', name: 'AT4 CS AST', short: 'CS AST', d: 'Antiestructura: abre en el muro un hueco por el que se pasa. Sin rebufo, así que se puede disparar desde dentro de una casa. Casi nada contra blindaje.' },
};
for (const k in AMMO) AMMO[k].id = k;
export const AMMO_DEF = { '556': 'm855', '762n': 'm80', '762s': 'ps', '545': 'n7n6', '762r': 'lps', '9': 'fmj9', '46': 'ss46', '357': 'jhp357', '12g': 'buck', '68': 'goma68', '40': 'he40', pg7: 'pg7v', '84': 'at4heat' };
export const ammoOf = (w) => AMMO_DEF[CAL[w.magType]] || null;
// arma con los modificadores de un tipo de munición (se cachea)
const AW = new Map();
export function ammoW(w, ammo) {
  const A = AMMO[ammo]; if (!A || ammo === AMMO_DEF[CAL[w.magType]]) return w; const key = w.id + '|' + ammo; let r = AW.get(key); if (r) return r;
  r = Object.assign(Object.create(w), { ammo, E0: w.E0 * (A.E || 1), dmg: w.dmg * (A.dmg || 1), pen: A.pen || 1, plate: A.plate || 1, k: w.k * (A.k || 1) });
  if (A.tracer) r.tracer = 1; if (A.pellets) r.pellets = A.pellets; if (A.v) r.v0 = w.v0 * A.v; if (A.soft) { r.soft = 1; r.pen = r.plate = 0.01; } AW.set(key, r); return r;
}
export const goma = (gun) => !!(gun && ((AMMO[gun.ammo] || {}).soft || gun.w.soft)); // ¿tira bolas de goma?
export const reserve = (gun) => gun.mags.reduce((s, v) => s + v, 0);
