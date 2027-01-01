// Curar, levantar y pasar munición: qué se hace en cada caso, cuánto dura, cuándo suena y quién se queda con cada herido. Cómo se ve cada cosa, en
// render/care.js. Todo son acciones de tipo «bandage» (a uno mismo) o «aid» (a otro); lo que las distingue viaja en un solo byte por la red.
import { WEAPONS } from './weapons.js';
import { gesture, idleHands } from './gestures.js';
import { dist } from '../core/util.js';
export const MEDS = ['', 'bandage', 'tourniquet', 'hemostatic', 'ifak', 'splint', 'painkiller', 'plasma', 'surgical', 'field', 'lift'];
export const KINDS = ['', 'mag', 'belt', 'shell', 'gl', 'rocket'];
const PARTS = ['thorax', 'head', 'stomach', 'armL', 'armR', 'legL', 'legR'];
// zona (3 bits), con qué (4) y variante (1)
export const packAct = (A) => Math.max(0, PARTS.indexOf(A.part || 'thorax')) | ((A.supply || A.type === 'take' ? Math.max(0, KINDS.indexOf(A.kd)) : A.type === 'aid' || A.type === 'bandage' ? Math.max(0, MEDS.indexOf(A.med || 'bandage')) : 0) << 3) | (A.v ? 128 : 0);
export function openAct(A, b, sup) { A.part = PARTS[b & 7]; A.v = b >> 7; const n = (b >> 3) & 15; if (sup || A.type === 'take') A.kd = KINDS[n] || 'mag'; else if (A.type === 'aid' || A.type === 'bandage') A.med = MEDS[n] || 'bandage'; }
// la variante de cada vez: alterna según la persona y las veces que lo ha hecho, sin gastar azar de la partida
export const variant = (a) => { const n = a.careN = (a.careN || 0) + 1; return (a.id * 7 + n * 5) % 3 === 0 ? 1 : 0; };
// ---------------------------------------------------------------- sonidos: grabaciones de telas, bolsas y cierres, en el momento del gesto
const CUE = {
  bandage: [[0.02, 'rl_pouch', 0.7], [0.16, 'cloth', 0.5], [0.34, 'cloth_s', 0.6], [0.5, 'cloth', 0.45], [0.66, 'cloth_s', 0.55], [0.84, 'rl_cloth', 0.8]],
  tourniquet: [[0.02, 'rl_pouch', 0.7], [0.22, 'cloth', 0.5], [0.44, 'rl_cloth', 1], [0.58, 'cloth_s', 0.5], [0.68, 'cloth_s', 0.5], [0.78, 'cloth_s', 0.5], [0.86, 'clip_on', 0.6]],
  hemostatic: [[0.02, 'rl_pouch', 0.7], [0.15, 'rl_cloth', 1], [0.28, 'cloth_s', 0.5], [0.42, 'cloth_s', 0.5], [0.56, 'cloth_s', 0.5], [0.64, 'cloth', 0.7]],
  ifak: [[0.02, 'rl_pouch', 0.9], [0.2, 'cloth_s', 0.5], [0.42, 'rl_cloth', 0.7], [0.6, 'cloth', 0.6], [0.9, 'rl_pouch', 0.6]],
  splint: [[0.02, 'gear', 0.35], [0.2, 'rl_cloth', 0.7], [0.42, 'cloth', 0.6], [0.58, 'cloth_s', 0.6], [0.74, 'cloth_s', 0.6], [0.88, 'rl_cloth', 0.8]],
  painkiller: [[0.02, 'rl_pouch', 0.7], [0.24, 'clip_off', 0.4], [0.72, 'cloth_s', 0.5]],
  plasma: [[0.02, 'rl_pouch', 0.8], [0.12, 'cloth', 0.5], [0.3, 'clip_on', 0.4], [0.44, 'cloth', 0.6]],
  surgical: [[0.01, 'rl_pouch', 0.9], [0.08, 'clip_off', 0.4], [0.3, 'cloth_s', 0.4], [0.5, 'cloth_s', 0.4], [0.7, 'cloth_s', 0.4], [0.86, 'rl_cloth', 0.7], [0.95, 'clip_on', 0.4]],
  field: [[0.02, 'cloth', 0.6], [0.2, 'rl_cloth', 1], [0.4, 'cloth', 0.6], [0.62, 'cloth', 0.5], [0.84, 'rl_cloth', 0.7]],
  lift: [[0.08, 'cloth', 0.5], [0.4, 'rl_cloth', 0.9], [0.6, 'gear', 0.6], [0.9, 'cloth_s', 0.7]],
  mag: [[0.05, 'rl_pouch', 0.9], [0.24, 'rl_draw', 0.9], [0.62, 'cloth_s', 0.6]], belt: [[0.04, 'gear', 0.7], [0.3, 'cloth', 0.7], [0.62, 'gear', 0.5]], shell: [[0.05, 'rl_pouch', 0.9], [0.4, 'rl_m1014_shell', 0.35], [0.56, 'rl_m1014_shell', 0.35]], gl: [[0.05, 'rl_pouch', 0.9], [0.3, 'rl_draw', 0.6], [0.62, 'cloth_s', 0.6]], rocket: [[0.04, 'gear', 0.8], [0.34, 'cloth', 0.8], [0.64, 'gear', 0.5]], toss: [[0.05, 'rl_pouch', 0.9], [0.24, 'rl_draw', 0.9], [0.46, 'cloth', 0.8]],
};
const cueOf = (A) => CUE[A.supply ? (A.v ? 'toss' : A.kd) : A.med || 'bandage'];
// la tela suena entre dos instantes de la acción: en quien la hace y en quien la ve desde otra máquina
export function careCues(g, a, A, t0, t1) { const L = cueOf(A); if (L) for (const [t, k, v] of L) if (t0 < t && t1 >= t) g.audio?.foley(k, a.x, a.y, v); }
// ---------------------------------------------------------------- acciones
// lo que añade al tratamiento la forma de hacerlo
export const care = (a, med) => ({ med, v: variant(a), care: 1 });
// ayudar a levantarse a quien ya puede tenerse en pie
export function lift(a, M, done) { a.act = { type: 'aid', med: 'lift', v: variant(a), care: 1, t: 0, dur: 1.9, target: M, done }; return true; }
const armOf = (o) => { if (o.mount && !o.mount.v) return o.mount.gun.w; if (o.remote) return o.netAmmo && WEAPONS[o.netAmmo.w]; const G = o.primary || (o.guns && o.guns[0]); return G && G.w; };
// qué se le pasa: cargadores, una caja de cinta, cartuchos, granadas de 40 mm o un cohete
export function kindFor(o) { const w = armOf(o); if (!w) return 'mag'; return w.rocket ? 'rocket' : w.tube ? 'shell' : w.magType === '40mm' ? 'gl' : w.barrel || w.mounted || w.mag >= 90 ? 'belt' : 'mag'; }
export const TOSS = 5.5;
// ¿se le puede lanzar? Un cargador, a quien está cerca pero no al lado, con las manos libres, quieto y sin nada en medio
export function canToss(g, a, o) { const d = dist(a.x, a.y, o.x, o.y); return d > 1.7 && d < TOSS && kindFor(o) === 'mag' && o.speed < 0.6 && !o.mount && !o.veh && !o.downed && (o.remote || idleHands(o) || (o.act && o.act.soft)) && g.world.losHard(a.x, a.y, 1.2, o.x, o.y, 1.2); }
// pasar munición. Quien la recibe alarga la mano y se la guarda, si no está a otra cosa
export function give(g, a, M, done) {
  const v = canToss(g, a, M) ? 1 : 0, kd = kindFor(M), heavy = kd === 'belt' || kd === 'rocket', dur = v ? 1.35 : heavy ? 2.1 : 1.7;
  a.act = { type: 'aid', supply: true, kd, v, care: 1, t: 0, dur, target: M, done, hook: [v ? 0.42 : 0.3, () => { if (!M.remote) take(M, a, kd, v); }] }; return true;
}
export function take(o, from, kd, v) { if (o.act && o.act.soft && o.act.type !== 'take') o.act = null; if (!gesture(o, 'take', { kd, v })) return false; o.act.target = from; return true; }
// quien cura a alguien se le acerca hasta tenerlo a mano; al que está tendido, más
export function settle(a, dt) { const A = a.act, o = A.target; if (!o || A.supply || a.remote || a.mount || a.veh || o.veh) return; const d = dist(a.x, a.y, o.x, o.y), w = A.type === 'cuff' ? 0.6 : o.downed ? 0.68 : 0.74; if (d <= w || d > 2) return; const s = Math.min(1.3 * dt, d - w) / d; a.x += (o.x - a.x) * s; a.y += (o.y - a.y) * s; a.collide(); }
// ¿se arrodilla para hacerlo?
export const kneels = (A) => !A.target || (A.supply ? A.target.crouch || A.target.mount : A.target.downed || A.target.crouch || /leg/.test(A.part || ''));
// ---------------------------------------------------------------- de quién se ocupa cada uno
const FRESH = 3.5; // s: quien dejó de ir (porque le disparan, por ejemplo) suelta a su herido pasado este rato
// quién va ya a por este herido, sin contar a me: { a, d, doc, on }. on: ya lo está atendiendo. Si son varios, el que manda de ellos
export function claim(g, o, me) {
  let b = null; for (const q of g.actors) if (q !== me.a && q.alive && !q.downed && q.act && q.act.type === 'aid' && !q.act.supply && q.act.target === o) return { a: q, d: 0, doc: 1, on: 1 };
  for (const q of g.ai) { const a = q.a; if (q === me || !a.alive || a.downed || a.team !== o.team) continue; const S = q.assist; if (!(q.medTarget === o && g.time - (q.medLive ?? -99) < FRESH) && !(S && S.cas && S.cas.a === o)) continue; const c = { a, d: dist(a.x, a.y, o.x, o.y), doc: q.role === 'medic' ? 1 : 0, on: 0 }; if (!b || wins(c, b)) b = c; }
  return b;
}
// entre dos que van al mismo: un médico antes que quien no lo es, y el que esté bastante más cerca; si están a la par, siempre el mismo
export const wins = (p, q) => (q.on ? false : p.on ? true : p.doc !== q.doc ? p.doc > q.doc : p.d < q.d * 0.65 - 1 ? true : q.d < p.d * 0.65 - 1 ? false : p.a.id < q.a.id);
export const bid = (me, o) => ({ a: me.a, d: dist(me.a.x, me.a.y, o.x, o.y), doc: me.role === 'medic' ? 1 : 0, on: me.a.act && me.a.act.type === 'aid' && me.a.act.target === o ? 1 : 0 });
// ¿puede quedárselo me? Uno nuevo solo se lo quita a otro si está claramente mejor puesto
export const mine = (g, o, me, fresh) => { const c = claim(g, o, me); if (!c) return true; const b = bid(me, o); return fresh ? !c.on && (b.doc > c.doc || (b.doc === c.doc && b.d < c.d * 0.65 - 1)) : wins(b, c); };
