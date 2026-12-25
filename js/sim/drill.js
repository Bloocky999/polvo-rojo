// Lo que los milicianos de una célula hacen unos por otros sin que nadie se lo mande. La célula decide el plan (cell.js); aquí está lo de
// cada uno, y todo sale de lo que ven y oyen: nadie sabe más de lo que le han dicho.
//   avisar: quien ve al enemigo grita hacia dónde va. El aviso llega tarde y con error, y el jefe lo pasa por radio a la célula de al lado
//   cubrir: mientras uno recarga o cambia de sitio, el que mejor tiro tenga dispara. No recargan dos a la vez si pueden evitarlo
//   ceder terreno: a quien le dan, o a quien le matan al de al lado, no vuelve a asomarse por el mismo sitio: se va atrás, a otra cobertura
//   colarse: para rodear se busca un camino por donde no se le vea, aunque sea más largo
import { clamp, dist, srnd as rnd, S as RG } from '../core/util.js';
const FIGHT = { combat: 1, reposition: 1, alert: 1 }, STAY = { wounded: 1, flee: 1, assist: 1, withdraw: 1 };
const up = (m) => m.a.alive && !m.a.downed && !m.a.asleep;

// ---------------------------------------------------------------- avisar
// ai está viendo a T
export function track(ai, T) {
  const sq = ai.squad, t = ai.g.time; if (sq.ambush && !sq.engaged) return; const C = sq.calls || (sq.calls = new Map()), c = C.get(T.id); if (!c) { C.set(T.id, { x: T.x, y: T.y, t, in: !!T.indoor }); return; }
  const inn = !!T.indoor && !c.in, far = dist(c.x, c.y, T.x, T.y), dt = t - c.t; if (!(inn ? dt > 1 : (far > 6 && dt > 2) || (far > 3 && dt > 9))) return; tell(ai, T, inn, c, far);
}
// ai lo acaba de perder de vista: dice por dónde se ha ido
export function lost(ai) {
  const k = ai.know, T = k && k.who; if (!T || !k.seen) return; const v = Math.hypot(k.vx || 0, k.vy || 0); if (v < 1.2) return; k.x += clamp(k.vx * 0.8, -3, 3); k.y += clamp(k.vy * 0.8, -3, 3); const c = ai.squad.calls && ai.squad.calls.get(T.id); if (c && ai.g.time - c.t > 1.5) tell(ai, { id: T.id, x: k.x, y: k.y, vx: k.vx, vy: k.vy, indoor: T.indoor }, !!T.indoor && !c.in, c, 9);
}
function tell(ai, T, inn, c, far) {
  const sq = ai.squad, a = ai.a, t = ai.g.time; c.x = T.x; c.y = T.y; c.t = t; c.in = !!T.indoor; if (!sq.members.some((m) => m !== ai && up(m))) return;
  // izquierda y derecha, las de quien lo grita
  const dx = T.x - a.x, dy = T.y - a.y, d = Math.hypot(dx, dy) || 1, v = Math.hypot(T.vx || 0, T.vy || 0), lat = (dx * (T.vy || 0) - dy * (T.vx || 0)) / d, out = (dx * (T.vx || 0) + dy * (T.vy || 0)) / d, k = inn ? 'go_in' : v > 1 && Math.abs(lat) > v * 0.5 ? (lat > 0 ? 'go_right' : 'go_left') : v > 1 && out > v * 0.6 ? 'go_back' : 'spot';
  if (ai.voiceT > 0.8 && far < 10) return; ai.voiceT = Math.min(ai.voiceT, 0); if (!ai.say(k, 0.9)) return; sq.nTell = (sq.nTell || 0) + 1;
  sq.share(ai, { x: T.x, y: T.y, t, seen: true }, [0.5, 1.2]); radio(sq, { x: T.x, y: T.y }, t);
}
// el jefe se lo pasa a las células que ya están peleando o alerta cerca
function radio(sq, k, t) {
  const l = sq.leader, g = sq.g; if (!l || !up(l) || l.friendly || t - (sq.radT ?? -99) < 7) return; let n = 0;
  for (const name in g.squads) { const c = g.squads[name], h = c.members[0]; if (c === sq || !h || h.friendly || h.a.team !== l.a.team || (!c.engaged && !c.members.some((m) => up(m) && FIGHT[m.state]))) continue; const m = c.members.find(up); if (!m || dist(m.a.x, m.a.y, k.x, k.y) > 130) continue; const an = rnd(0, 6.283), e = rnd(3, 9); c.share(null, { x: k.x + Math.cos(an) * e, y: k.y + Math.sin(an) * e, t, seen: false }, [2, 4]); n++; }
  if (n) sq.radT = t;
}

// ---------------------------------------------------------------- cubrir
// a qué puede tirar m: lo ve, o tiene a tiro el sitio donde está
const line = (m, k) => { if (m.visible) return true; const a = m.a, d = dist(a.x, a.y, k.x, k.y), f = Math.max(0.3, (d - 2.4) / d); return m.g.world.los(a.x, a.y, 1.45, a.x + (k.x - a.x) * f, a.y + (k.y - a.y) * f, 1.2); };
export function cover(ai, s, why) {
  const sq = ai.squad, t = ai.g.time, k = ai.know || sq.contact; if (!k || ai.friendly) return null; const L = [];
  for (const m of sq.members) { const a = m.a; if (m === ai || !up(m) || a.busy || a.veh || a.gun.reload >= 0 || (a.gun.mag < 3 && !a.mount) || !FIGHT[m.state] || (m.path && !m.visible) || a.supp > 0.75 || t < (m.covT || 0)) continue; const d = dist(a.x, a.y, ai.a.x, ai.a.y); if (d > 45) continue; L.push([(m.visible ? 4 : 0) + (m.heavyW || a.mount ? 2 : 0) - d * 0.05 + Math.min(1, a.gun.mag / 30), m]); }
  L.sort((p, q) => q[0] - p[0]); for (const [, m] of L.slice(0, 3)) { if (!line(m, k)) continue; m.covT = t + s; m.burstCD = Math.min(m.burstCD, rnd(0.15, 0.4)); if (!m.know || t - m.know.t > 5) m.know = { x: k.x, y: k.y, t: k.t, seen: false, conf: 0.4 }; if (m.state === 'alert') m.enterCombat(); m.repoT = Math.max(m.repoT || 0, s + 0.5); sq.nCov = (sq.nCov || 0) + 1; if (why === 'r') ai.g.later(rnd(0.5, 0.9), () => m.a.alive && m.say('covering', 0.6)); return m; }
  return null;
}
// se ha puesto a recargar: avisa, se agacha y, si le están viendo, se quita de en medio
export function reloading(ai) {
  const a = ai.a; if (ai.friendly) return; ai.burst = 0; ai.peek = 0; ai.voiceT = Math.min(ai.voiceT, 0.3); ai.say('reload', 0.85); cover(ai, Math.min(4.5, a.gun.reloadDur + 0.4), 'r');
  if (!ai.visible || ai.path || a.mount || ai.coverLow || ai.state !== 'combat' || !ai.know) return; const c = ai.findCover(ai.know, 'hold', 7); if (c && dist(c.x, c.y, a.x, a.y) > 1 && ai.goto(c.x, c.y)) { ai.state = 'reposition'; ai.stateT = 0; }
}
// con el enemigo escondido y el cargador bajo, aprovecha para cambiarlo antes de quedarse seco
export function topUp(ai, since) {
  const G = ai.a.gun; if (ai.visible || since < 1.5 || G.w.mounted || G.w.tube || G.w.rocket || G.w.launcher || G.reload >= 0 || G.mag > G.w.mag * 0.4 || !G.mags.length || ai.a.team !== 1 || ai.g.time < (ai.covT || 0)) return false; if (ai.squad.members.some((m) => m !== ai && up(m) && m.a.gun.reload >= 0)) return false; if (!ai.a.startReload()) return false; reloading(ai); return true;
}

// ---------------------------------------------------------------- ceder terreno
export function giveGround(ai, why) {
  const a = ai.a, g = ai.g, t = g.time, k = ai.know; if (!k || ai.friendly || a.team !== 1 || !up(ai) || a.mount || a.veh || a.trans || a.mort || a.busy || ai.brg || ai.rpgShot || ai.zforce || STAY[ai.state] || ai.squad.phase === 'hide' || (ai.squad.ambush && !ai.squad.engaged)) return false;
  if (t - (ai.gvT ?? -99) < 10 || (ai.gvN || 0) >= 3) return false; const d0 = dist(a.x, a.y, k.x, k.y); if (d0 > 95) return false; const low = ai.coverLow, c = ai.findCover(k, 'back', 20); if (!c || dist(c.x, c.y, a.x, a.y) < 5 || !ai.goto(c.x, c.y)) { ai.coverLow = low; return false; }
  ai.gvT = t; ai.gvN = (ai.gvN || 0) + 1; ai.squad.nBack = (ai.squad.nBack || 0) + 1; ai.state = 'reposition'; ai.stateT = 0; ai.burst = 0; ai.posBursts = 0; ai.runT = t + 1.5; ai.way = t + 11; if (ai.cRole === 'flank') ai.cRole = 'hold'; ai.voiceT = Math.min(ai.voiceT, 0.2); ai.say(why === 'hit' ? 'cover' : 'retreat', 0.7); cover(ai, 3.5, 'm'); return true;
}
// ha caído uno: los que estaban a su lado se apartan de allí
export function mateDown(g, a) { for (const h of g.hostiles) { if (h.a === a || !up(h) || h.a.team !== 1 || a.team !== 1 || dist(h.a.x, h.a.y, a.x, a.y) > 8 || !h.know || (h.squad.mv && h.squad.mv.who.includes(h))) continue; if (h.visible || RG.next() < 0.6) g.later(rnd(0.3, 0.9), () => giveGround(h, 'mate')); } }

// ---------------------------------------------------------------- colarse
// cuánto del tramo se ve desde donde está el enemigo, de 0 a 1
function seen(W, k, x0, y0, x1, y1) { const d = dist(x0, y0, x1, y1), n = clamp(Math.ceil(d / 4), 2, 7); let s = 0; for (let i = 1; i <= n; i++) { const f = i / (n + 0.5); if (W.losHard(k.x, k.y, 1.5, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 1.2)) s++; } return s / n * d; }
export function sneak(ai, x, y, k) {
  const W = ai.g.world, a = ai.a, D = dist(a.x, a.y, x, y), e0 = seen(W, k, a.x, a.y, x, y); let b = null; if (D < 70 && e0 > 3) { const nx = -(y - a.y) / (D || 1), ny = (x - a.x) / (D || 1);
    for (let i = 0; i < 12; i++) { const f = rnd(0.25, 0.75), o = rnd(5, Math.max(12, Math.min(26, D * 0.7))) * (i % 2 ? 1 : -1), n = W.nearestNav(a.x + (x - a.x) * f + nx * o, a.y + (y - a.y) * f + ny * o, 4); if (n < 0) continue; const [u, v] = W.navXY(n), l = dist(a.x, a.y, u, v) + dist(u, v, x, y); if (l > D * 1.9 + 10 || dist(u, v, k.x, k.y) < 8) continue; const s = seen(W, k, a.x, a.y, u, v) + seen(W, k, u, v, x, y) + (l - D) * 0.22; if (s < e0 - 1.5 && (!b || s < b.s)) b = { u, v, s }; } }
  if (b && ai.goto(b.u, b.v, 60000)) { const p = ai.path[ai.path.length - 1], P = W.findPath(p[0], p[1], x, y); if (P && P.length) { ai.path = ai.path.concat(P); return true; } } return ai.goto(x, y, 60000);
}
