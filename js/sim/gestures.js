// Gestos del cuerpo: qué hace alguien con las manos cuando no dispara. Aquí, cuánto duran, si exigen arrodillarse y quién los
// empieza; cómo se ven, en render/gestures.js. Son «blandos»: apuntar, correr, recargar o disparar los corta al momento, así que
// nunca retrasan un disparo. No gastan azar de la simulación: cuándo toca cada uno sale de un número propio de cada persona.
const T = (d, o = {}) => Object.assign({ d }, o);
export const GEST = {
  // manos en algo
  search: T(9, { kneel: 1, loop: 1 }), trunk: T(9, { loop: 1 }), pouch: T(9, { loop: 1 }), disarm: T(4, { kneel: 1 }), plant: T(3.5, { kneel: 1 }), grab: T(2), take: T(1.5), untie: T(3, { kneel: 1 }), cuff: T(3, { kneel: 1 }), ram: T(1), taser: T(0.5), spray: T(0.75), mend: T(2.6, { kneel: 1 }),
  duda: T(3, { loop: 1 }), trylock: T(0.7), check: T(2.2), throwlow: T(0.85),
  // con otros
  talk: T(3), shake: T(1.4), stap: T(0.55),
  // señas de mando
  sfollow: T(1.1), shold: T(1.2), smove: T(0.9), srally: T(1.3), sdown: T(1.1),
  // guardia y descanso
  drink: T(3.4), binos: T(5), map: T(6, { kneel: 1 }), stretch: T(2.4), wipe: T(1.6), lace: T(3.6, { kneel: 1 }), watch: T(1.9), roll: T(2.6), dust: T(2.2), salute: T(1.5), fist: T(1.3),
  // paracaídas y radio
  chute: T(5.5, { kneel: 1 }), radio: T(3),
  // civiles
  runcover: T(9, { loop: 1 }), point: T(1.8), mourn: T(9, { loop: 1, kneel: 1 }), phone: T(9, { loop: 1 }), tea: T(9, { loop: 1 }), wave: T(2.4), shoo: T(2.6), armup: T(3.4, { kneel: 1 }),
};
export const SIGNAL = { follow: 'sfollow', hold: 'shold', defend: 'shold', move: 'smove', clear: 'smove', suppress: 'smove', regroup: 'srally', gun: 'smove', mount: 'sfollow', dismount: 'sfollow' };
// ¿tiene las manos libres para un gesto?
export const idleHands = (a) => a.alive && !a.downed && !a.act && !a.veh && !a.trans && !a.mount && !a.mort && !a.carry && !a.ads && !a.sprint && a.gun.reload < 0 && !(a.gun.recoil > 0.1) && !a.glMode;
export function gesture(a, type, o = {}) { const G = GEST[type]; if (!G || !idleHands(a)) return false; a.act = Object.assign({ type, t: 0, dur: G.d, soft: 1, loop: !!G.loop }, o); return true; }
// se llama en cada paso: un gesto no aguanta nada más importante
export function drop(a) { const A = a.act; if (A && A.soft && (a.ads || a.sprint || a.gun.reload >= 0 || a.downed || !a.alive || a.veh || a.trans || a.mount || a.mort)) a.act = null; }
export const endGesture = (a, ...types) => { if (a.act && a.act.soft && (!types.length || types.includes(a.act.type))) a.act = null; };
// número propio de cada persona y momento, sin tocar el azar de la partida
const hash = (i, k) => { const q = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); };
// un rato tranquilo: qué hace. at: cuándo toca el siguiente (lo guarda quien llama)
export function restless(o, a, t, L, every = 14) { if (o.gsT === undefined) { o.gsT = t + 4 + hash(a.id, 1) * every; o.gsN = 0; } if (t < o.gsT) return false; const n = ++o.gsN; o.gsT = t + every * (0.7 + hash(a.id, n) * 1.1); return gesture(a, L[Math.floor(hash(a.id, n + 0.5) * L.length)]); }
// el gesto que corresponde a cada acción de la tecla F
export function actGesture(q) { const l = q.l; if (q.now) return ''; if (/^Registrar el coche/.test(l)) return 'trunk'; if (l === 'Que pase') return 'point'; if (q.id.startsWith('mina')) return 'disarm'; if (q.id.startsWith('rec')) return 'shake'; if (q.id === 'salir' || /^(Llevárselo|Que espere)/.test(l)) return ''; if (/^(Acariciar|Curar) a /.test(l)) return 'mend'; if (/^Hablar/.test(l)) return 'talk'; if (/^Vendar/.test(l)) return 'mend'; if (/^Soltar/.test(l)) return 'untie'; if (/^(Detener|Reducir|Esposar|Asegurar)/.test(l)) return 'cuff'; if (/^(Recoger|Sacar)/.test(l)) return 'grab'; return 'plant'; }
