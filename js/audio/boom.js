// Explosiones, metralla y balas que pasan (muestras de boomBank.js, hechas con tools/sonidos/explosiones.py).
// - Cada carga suena a lo suyo: 40 mm, granada de mano, carga hueca, mortero, mina o carga grande, combustible, aturdidora y rayo.
// - De cerca, el golpe; a partir de unos 40 m se mezcla con la toma de lejos, que es más grave y más larga. Después cae lo que haya levantado, según el suelo.
// - La metralla vuela más deprisa que el sonido: a partir de unos metros silba y pega ANTES de que llegue el estampido.
// - Bala supersónica: el chasquido sale de su trayectoria, del punto en que el cono de Mach apunta al oído, no del tirador. Según Whitham y DuMond la
//   presión baja con la distancia elevada a 3/4 y la onda se alarga con la raíz cuarta (más lejos, más grave). Bala subsónica: solo la estela.
import { clamp, rnd, dist } from '../core/util.js';
import { GM } from '../world/materials.js';

// near/far: muestras · k: volumen · b: golpe grave · deb: cuánto cascote · fr: metralla que puede pasar silbando · rate: tono
const KIND = {
  gl: { near: 'ex_gl', far: 'exf_s', k: 12, b: 1.6, deb: 0.45, fr: 5 }, frag: { near: 'ex_frag', far: 'exf_s', k: 10, b: 2, deb: 0.6, fr: 6 }, heat: { near: 'ex_heat', far: 'exf_m', k: 15, b: 3.6, deb: 0.8, fr: 4 },
  he: { near: 'ex_mort', far: 'exf_m', k: 17, b: 4.4, deb: 1, fr: 8, rate: 0.9 }, mort: { near: 'ex_mort', far: 'exf_m', k: 15, b: 3.8, deb: 1, fr: 8 }, big: { near: 'ex_big', far: 'exf_b', k: 15, b: 5.6, deb: 1.3, fr: 3 },
  clay: { near: 'ex_frag', far: 'exf_m', k: 14, b: 3.2, deb: 0.8, fr: 5, rate: 0.88 }, fuel: { near: 'ex_fuel', far: 'exf_m', k: 5, b: 2.6, deb: 0.3, fr: 0 }, cook: { near: 'ex_big', far: 'exf_b', k: 14, b: 5, deb: 1, fr: 5, plus: 'ex_fuel', metal: 1 }, stun: { near: 'ex_stun', far: null, k: 12, b: 0.8, deb: 0, fr: 0 }, bolt: { near: 'thunder', far: null, k: 8, b: 4, deb: 0, fr: 0 },
};
const AM = { at4hedp: 'he', og15v: 'he', at4cs: 'mort', c4: 'big', cook: 'cook', fuel: 'fuel' };
const kindOf = (kind, am) => KIND[AM[am]] || (kind === 'rpg' ? KIND.heat : kind === 'mine' ? KIND.big : KIND[kind]) || KIND.frag;
// calibre: qué muestra y cuánta presión respecto al 5,56
const CAL = [[/^5\.45/, 'crk_545', 0.92], [/^5\.56/, 'crk_556', 1], [/^7\.62×39/, 'crk_762s', 1.08], [/^7[.,]62/, 'crk_762', 1.2], [/^12\.7/, 'crk_127', 1.75], [/^9/, 'crk_9', 0.72], [/^12\//, 'crk_12', 0.5]], cals = new Map();
const calOf = (w) => { const c = (w && w.cal) || '5.56'; let q = cals.get(c); if (!q) cals.set(c, (q = CAL.find((r) => r[0].test(c)) || CAL[1])); return q; };
const SOFT = new Set([GM.SAND, GM.DIRT, GM.GRASS]), METAL = new Set(['metal', 'fence', 'vehicle', 'plate', 'helmet']), HARD = new Set(['concrete', 'brick', 'asphalt', 'tile', 'plaster', 'ricochet', 'glass']);

export class BoomSound {
  constructor(E) { this.E = E; this.hits = 0; this.hitT = 0; }
  blast(x, y, z, size, kind, am) {
    const E = this.E, K = kindOf(kind, am), P = E.prop(x, y, z), d = P.d, L = E.lis, W = E.g.world;
    // como los disparos (far.js): la toma de cerca, con lo que se come el aire, y la de lejos entrando despacio. Cuanto mayor la carga, más lejos llega el golpe seco.
    // shelf: de cerca revienta también en medios y agudos, no solo en graves, que es lo que se oye con cualquier altavoz
    const s = Math.cbrt(size), n = 1 / (1 + (d / (300 * s)) ** 2), Z = E.loudAt(P, 11 * size, 3.5), rate = (K.rate || 1) * rnd(0.94, 1.06), lvl = K.k * 0.85 * rnd(0.92, 1.08), hi = 11 / (1 + d / 120);
    E.play(K.near, x, y, { pr: Z, gain: lvl * Math.sqrt(K.far ? n : 1), wet: 0.6, blast: 1, rate, shelf: hi }); if (K.plus) E.play(K.plus, x, y, { pr: Z, gain: 3 * Math.sqrt(n), wet: 0.4, blast: 1, rate: rnd(0.85, 1), at: 0.05 });
    if (K.far && n < 0.985) E.play(K.far, x, y, { pr: Z, gain: lvl * Math.sqrt(1 - n) * E.even(K.far, K.near), wet: 0.35, blast: 1, rate: rnd(0.93, 1.05) });
    if (E.org) { if (K.far) E.room.distant(K.far, x, y, P, 1.6 * Math.sqrt(size)); E.room.thump(x, y, P, K.b); }
    const r = 13 * Math.cbrt(size) * (K === KIND.stun ? 0.7 : 1); if (d < r) E.ring(clamp(1.2 - d / (r * 0.86), 0.15, 1), P.delay + 0.22);
    if (!L) return; const open = P.tr > 0.35;
    // lo que cae después: tierra, piedra o chapa
    if (K.deb && d < 55) { const soft = SOFT.has(W.groundAt(x, y)) && !W.indoor(x, y), key = K.metal ? 'deb_metal' : soft ? 'deb_dirt' : 'deb_rock'; E.play(key, x, y, { gain: K.deb * (soft ? 0.5 : 0.42) * (1 + d / 40), wet: 0.3, z: 0.1, at: rnd(0.12, 0.3), rate: rnd(0.92, 1.08) }); }
    // esquirlas que pasan por encima o al lado de quien escucha
    if (K.fr && open && d > 3 && d < 60) {
      const n = Math.min(4, Math.round((K.fr * rnd(0.6, 1.4) * 7) / (d + 5))), a = Math.atan2(L.y - y, L.x - x);
      for (let i = 0; i < n; i++) { const s = (Math.random() < 0.5 ? -1 : 1) * rnd(1.2, 5), late = i * rnd(0.02, 0.09), key = Math.random() < 0.62 ? 'frag_s' : 'frag_b', lead = rnd(0.02, 0.09), at = d / rnd(550, 1000) + late; // llega volando, no a la velocidad del sonido
        E.play(key, L.x - Math.sin(a) * s, L.y + Math.cos(a) * s, { noDelay: true, gain: rnd(0.35, 0.8), wet: 0.15, z: rnd(1, 3), at: Math.max(0, at - lead), off: 0.28 - Math.min(lead, 0.25), rate: key === 'frag_s' ? rnd(0.5, 0.85) : rnd(0.8, 1.2) }); }
    }
  }
  // una esquirla da en algo: solo las que caen cerca y no todas, que son cientos
  hit(snd, x, y, z, rico) {
    const E = this.E, L = E.lis; if (!L) return; const d = dist(x, y, L.x, L.y); if (d > 28) return; const t = E.ctx.currentTime; if (t - this.hitT > 0.25) { this.hits = 0; this.hitT = t; } if (this.hits >= 9 || Math.random() > 1.4 / (1 + d * 0.28)) return; this.hits++;
    E.play(METAL.has(snd) ? 'frag_metal' : HARD.has(snd) ? 'frag_hard' : 'frag_soft', x, y, { gain: rnd(0.45, 0.95), wet: 0.25, z, rate: rnd(0.85, 1.2), at: rnd(0, 0.07) });
    if (rico && Math.random() < 0.4) this.ric(x, y, z, 0.4, 1.25);
  }
  ric(x, y, z, gain, k = 1) { this.E.play('ric_b', x, y, { gain, wet: 0.35, z, rate: k * rnd(0.72, 1.15), off: 0.24 }); }
  // la bala pasa a «miss» metros. (x, y): punto más cercano; (sx, sy): de dónde viene; w: arma; v: velocidad a la que pasa
  pass(x, y, miss, sup, sx, sy, w, v) {
    const E = this.E, C = calOf(w), heavy = C[1] === 'crk_127' || C[1] === 'crk_12'; let px = x, py = y;
    if (sup) { // el sonido sale de un poco antes: d / √(M² − 1) hacia el tirador
      const M = clamp((v || 800) / 343, 1.03, 3.2), l = Math.hypot(sx - x, sy - y) || 1, back = Math.min(l, miss / Math.sqrt(M * M - 1), 9); px += ((sx - x) / l) * back; py += ((sy - y) / l) * back;
      const P = E.prop(px, py, 1.5), b = Math.max(0.3, miss); P.delay = 0; P.g = Math.min(1.5, 1.5 * Math.pow(b, -0.75)) * P.tr * (E.vehicle && E.vehicle.cab ? 1 - 0.62 * E.vehicle.cab.closed : 1);
      E.play(C[1], px, py, { pr: P, noDelay: true, gain: 1.2 * C[2] * clamp(Math.pow(M * M - 1, 0.125), 0.7, 1.3) * rnd(0.88, 1.1), wet: 0.45, rate: clamp(Math.pow(b / 2.5, -0.2), 0.78, 1.4) * rnd(0.96, 1.04) });
      if (miss < 3.5) E.play(heavy ? 'sub_b' : 'sub_s', x, y, { noDelay: true, gain: 0.32 / (miss + 0.6), wet: 0.05, z: 1.5, off: 0.11, rate: rnd(0.6, 0.8) });
    } else { const P = E.prop(x, y, 1.5); P.delay = 0; E.play(heavy || C[1] === 'crk_762' ? 'sub_b' : 'sub_s', x, y, { pr: P, noDelay: true, gain: clamp(1.5 / (miss + 0.5), 0.2, 1.8), wet: 0.1, off: 0.03, rate: rnd(0.5, 0.68) }); }
    if (miss < 1.2) E.ring(0.03 + 0.03 * C[2]);
  }
}
