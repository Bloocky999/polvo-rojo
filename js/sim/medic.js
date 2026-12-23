// Curar a los caídos en las unidades que no son Halcón. El sanitario, de los dos bandos: busca a los suyos que han caído o se desangran, va hasta ellos
// cuando no tiene al enemigo encima, corta la hemorragia, los estabiliza y los levanta. Lleva una mochila con material contado; cuando se
// le acaba, solo puede estabilizar a mano, que es más lento. Entre los
// aliados también se levanta a un caído sin ser médico, si no hay uno libre cerca: tarda más y solo lleva un torniquete y tres vendas.
import { treatPlan } from './ai.js';
import { canStand } from './actors.js';
import { ITEMS } from './items.js';
import { dist } from '../core/util.js';
const BAG = { tourniquet: 3, hemostatic: 4, bandage: 10, ifak: 6, splint: 2, painkiller: 4, plasma: 2 };
const bag = (n = 1, B = BAG) => { const L = Object.entries(B).map(([k, q]) => ({ def: ITEMS[k], uses: Math.round(q * n) })); return { L, meds() { const m = {}; for (const it of L) if (it.uses > 0) m[it.def.med] = { n: it.uses, items: [it] }; return m; } }; };
const KIT = { tourniquet: 1, bandage: 3 }; // lo que lleva encima cualquiera
const FAR = 45, NEAR = 24, HELP = 24, WAIT = 10; // m: hasta dónde va a por uno de su unidad, y a por otro cualquiera de los suyos
const plan = (ai, o) => treatPlan(o.health, ai.a.inv || ai.bag, { down: o.downed, field: 1 });
const needs = (ai, o) => o.alive && !o.gone && !o.asleep && !o.captive && !o.veh && !o.trans && !o.pull && (o.downed || o.health.bleeds.length > 0) && (!!plan(ai, o) || (o.downed && canStand(o.health)));
// ¿se ocupa ya otro de este herido? O le están atendiendo, o hay un médico libre cerca y todavía no lleva mucho en el suelo
export function taken(g, o, me, lay) {
  if (g.actors.some((q) => q !== me.a && q.alive && q.act && q.act.type === 'aid' && q.act.target === o)) return true; let doc = false;
  for (const q of g.ai) { if (q === me || !q.a.alive || q.a.downed || q.a.team !== o.team) continue; if ((q.assist && q.assist.cas.a === o) || q.medTarget === o) return true; if (lay && q.role === 'medic' && q.a !== o && !q.a.veh && !q.assist && !q.medTarget && dist(q.a.x, q.a.y, o.x, o.y) < 35) doc = true; }
  return doc && g.time - (o.dnAt ?? g.time) < WAIT;
}
// desde cuándo está caído cada uno
export function fallen(g) { if (g.dnT === g.time) return; g.dnT = g.time; for (const o of g.actors) if (!o.downed || !o.alive) o.dnAt = undefined; else if (o.dnAt === undefined) o.dnAt = g.time; }
function find(ai) {
  fallen(ai.g); const a = ai.a, g = ai.g, lay = ai.role !== 'medic', mine = new Set(ai.squad.members.map((m) => m.a)); let b = null, bs = 0;
  for (const o of g.actors) {
    if (o === a || o.team !== a.team || !o.alive || (!o.downed && !o.health.bleeds.length)) continue; const d = dist(a.x, a.y, o.x, o.y), own = mine.has(o); if ((lay && !o.downed) || d > (lay ? HELP : own ? FAR : NEAR) || (!o.downed && (d > 14 || o.speed > 0.6)) || !needs(ai, o)) continue;
    if (taken(g, o, ai, lay)) continue;
    const s = (o.downed ? 100 : 20) + (o.health.bleeds.some((q) => q.heavy) ? 60 : 0) + (o.human ? 25 : 0) + (own ? 15 : 0) - d; if (s > bs) { bs = s; b = o; }
  }
  return b;
}
// true: ya está decidido lo que hace este instante
export function medic(ai, t) {
  const a = ai.a, A = ai.assist; if (!ai.bag) ai.bag = ai.role === 'medic' ? bag(a.team ? 0.6 : 1) : bag(1, KIT);
  if (a.downed || a.veh || a.trans || a.mount || a.mort || a.captive || ai.state === 'wounded' || ai.state === 'flee' || ai.state === 'withdraw') return false;
  const hot = ai.visible && ai.tgt && dist(a.x, a.y, ai.tgt.x, ai.tgt.y) < 35;
  if (A && A.med) {
    const M = A.cas.a; if (a.busy) return true; if (hot || a.supp > 0.75 || !needs(ai, M) || t > A.till) { done(ai, A); return false; }
    if (ai.state !== 'assist') { ai.state = 'assist'; ai.stateT = 0; }
    const d = dist(a.x, a.y, M.x, M.y); if (d > 1.25) { if (!ai.path || t > A.rt) { A.rt = t + 1.2; if (ai.goto(M.x, M.y) === false) A.till = 0; } return true; }
    ai.path = null; a.aim = Math.atan2(M.y - a.y, M.x - a.x); A.till = t + 25; const p = plan(ai, M);
    if (p) { if (!a.startTreat(M, p.item, p.part, () => up(ai, M))) A.till = 0; }
    else a.act = { type: 'aid', t: 0, dur: 1.6, target: M, done: () => { if (M.alive && M.downed && canStand(M.health)) { if (M.remote) ai.g.net?.sendTreat(M, 'field', 'thorax', a); else { M.downed = false; M.revived = true; } up(ai, M); } } };
    return true;
  }
  if (A || hot || a.busy || t < (ai.medN || 0)) return false; ai.medN = t + 0.8; const M = find(ai); if (!M) return false;
  a.act = null; ai.nook = null; ai.assist = { med: 1, prev: ai.state, till: t + 25, rt: 0, cas: M.ai && M.ai.a ? M.ai : { a: M } }; ai.state = 'assist'; ai.stateT = 0; ai.path = null; ai.say('rescue', 0.9); return true;
}
function up(ai, M) { if (M.revived) { M.revived = false; ai.helped = (ai.helped || 0) + 1; } }
function done(ai, A) { ai.path = null; ai.assist = null; if (ai.state === 'assist') { const p = A.prev; ai.set(p === 'idle' || p === 'patrol' || !ai.know ? (p === 'combat' || p === 'assist' ? 'alert' : p) : 'combat'); ai.alertT = 10; ai.repoT = 0.5; } }
