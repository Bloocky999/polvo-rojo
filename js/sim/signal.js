// El perro avisa a los suyos. Al ladrar señala con el morro: lo que haya encontrado hacia donde mira (alguien de la milicia, explosivos, un herido, la
// casa del rehén, documentos, armas o munición) se convierte en una señal que ve todo el que lo oiga: de qué se trata y hacia dónde, no a qué distancia.
//   · Alto (Espacio) se oye lejos, también la milicia. Bajito (Ctrl + Espacio), solo quien esté a unos pasos.
//   · Los compañeros de la IA vuelven la cabeza, miran hacia donde señala y están más atentos ahí. Si insiste, va con él el que haga falta: el médico si hay
//     un herido, quien ande corto si hay munición, y si no, el más cercano. Mientras siga avisando, lo sigue.
// Lo decide el anfitrión; a los demás les llega hecho.
import { angDiff, clamp, dist } from '../core/util.js';
import { near } from './spatial.js';
import { spareAmmo, suits } from './items.js';
const LOUD = 75, SOFT = 17, KEEP = 7;
export const RANGE = (q) => (q ? SOFT : LOUD);
const SAY = { foe: (n) => `${n} marca a alguien ahí.`, mine: (n) => `${n} huele explosivos por ahí.`, hurt: (n) => `${n} ha encontrado a un herido.`, door: (n) => `${n} se planta: es ahí.`, doc: (n) => `${n} ha encontrado algo.`, gun: (n) => `${n} ha encontrado munición.`, arm: (n) => `${n} ha encontrado un arma.`, '': (n) => `¿Qué pasa, ${n}?` };
export class Signal {
  constructor(g) { this.g = g; this.L = new Map(); this.said = new Map(); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  team() { const g = this.g; return [...g.humans, ...(g.squad.length ? g.squad : g.mates || []).map((m) => m.a)].filter((o) => o && o.alive && !o.gone && !o.k9 && !o.downed); }
  // qué tiene delante el perro: lo que huele, ve u oye hacia donde mira, y lo que está a un paso aunque no mire. Vale también en la máquina de un invitado
  find(d) {
    const g = this.g, W = g.world, N = d.br ? d.br.nose : 1; let b = null; const add = (k, x, y, w, R, o) => { const r = dist(x, y, d.x, d.y); if (r > R) return; const an = Math.atan2(y - d.y, x - d.x), off = r < 1.2 ? 0 : Math.abs(angDiff(an, d.aim)); if (off > 0.75 && r > 4) return; const s = w - r * 0.06 - off * 1.4; if (!b || s > b.s) b = { s, k, x, y, an, o, r }; };
    for (const m of g.mines.list) if (m.st < 2) add('mine', m.x, m.y, 5, 12 * N);
    for (const o of near(g, d.x, d.y, 46)) { if (!o.alive || o.gone || o.asleep || o === d) continue; const r = dist(o.x, o.y, d.x, d.y); if (o.team === 1 && !o.downed && (r < 24 * N || W.los(d.x, d.y, 0.8, o.x, o.y, 1.1))) add('foe', o.x, o.y, 4.4, 46, o); else if (o.team === 0 && o.downed && !o.k9) add('hurt', o.x, o.y, 4.8, 34 * N, o); }
    const T = g.trail; if (T && T.L && T.door && T.L.length) { const p = T.L[T.L.length - 1]; add('door', p[0], p[1], 3.4, 8); } const J = g.mission && g.mission.doc; if (J && !J.s) add('doc', J.x, J.y, 3.2, 14 * N);
    const U = this.team(); for (const q of g.loot.boxes.values()) { if (q.kind !== 'pile' || dist(q.x, q.y, d.x, d.y) > 14 * N || !q.grid.items.length) continue; const am = q.grid.items.some((it) => U.some((o) => suits(it, o))); if (am) add('gun', q.x, q.y, 2.6, 14 * N); else if (q.grid.items.some((it) => it.def.gun)) add('arm', q.x, q.y, 2, 14 * N); }
    return b;
  }
  // q: 1, bajito · S: lo que señala, si ya se sabe
  fire(d, q = 0, S = null) {
    const g = this.g, t = g.time; if (!this.auth || d.downed || (d.ai && d.ai.dec)) return; S = S || this.find(d); const k = S ? S.k : '', an = S ? S.an : d.aim, P = this.L.get(d.id), n = P && t - P.t < 6 ? P.n + 1 : 1; this.show(d.id, k, an, q, n); g.net?.toReady({ t: 'k9', k: 'sig', id: d.id, c: k, a: +an.toFixed(2), q, n });
    const R = q ? SOFT : 45, M = g.squad.filter((m) => { const a = m.a; return a.alive && !a.human && !a.k9 && !a.downed && !a.veh && !a.trans && !a.captive && !m.visible && a.supp < 0.4 && dist(a.x, a.y, d.x, d.y) < R; }).sort((p, r) => dist(p.a.x, p.a.y, d.x, d.y) - dist(r.a.x, r.a.y, d.x, d.y)); if (!M.length) return;
    for (const m of M) { m.heed = { d, an, t }; if (k === 'foe' && S.o && m.dets) m.dets.set(S.o, Math.max(m.dets.get(S.o) || 0, 0.45)); }
    const key = d.id + k; if (t - (this.said.get(key) ?? -99) > (d.human || d.isPlayer ? 10 : 25) && !(k === 'mine' && S.r < 5)) { this.said.set(key, t); const m = M[0]; g.later(0.7, () => m.a.alive && !m.a.downed && m.callout?.(SAY[k](d.k9.n))); }
    if (n < 2 || !(d.human || d.isPlayer)) return; const go = M.find((m) => m.go9 && m.go9.d === d), F = M.filter((m) => m.order.type === 'follow' && !(g.lead && g.lead.a === m.a)); if (go) { go.go9.end = t + 14; go.go9.at = 0; return; }
    const m = (k === 'hurt' && F.find((q9) => q9.role === 'medic' && (!q9.canHelp || q9.canHelp(S.o)))) || (k === 'gun' && F.slice().sort((p, r) => spareAmmo(p.a) - spareAmmo(r.a))[0]) || F[0]; if (!m) return; if (k === 'hurt' && m.role === 'medic') m.medTarget = S.o; m.go9 = { d, end: t + 14, at: 0 }; m.repathT = 0;
  }
  // un compañero que acude. true: ya sabe qué hacer
  heed(ai, t) {
    const G = ai.go9; if (!G) return false; const a = ai.a, d = G.d; if (t > G.end || !d.alive || d.gone || d.downed || d.veh || ai.visible || a.supp > 0.4 || a.veh || ai.order.type !== 'follow' || (G.at && t - G.at > 6)) { ai.go9 = null; ai.path = null; ai.repathT = 0; return false; }
    ai.status = `Con ${d.k9.n}`; if (dist(a.x, a.y, d.x, d.y) > 2.4) { G.at = 0; ai.state = 'reposition'; if (!ai.path || ai.repathT <= t) { ai.goto(d.x, d.y, 60000); ai.repathT = t + 0.7; } } else { ai.path = null; ai.state = 'follow'; if (!G.at) G.at = t; } return true;
  }
  // hacia dónde mira quien le está haciendo caso: primero al perro, luego a donde señala
  gaze(ai, t) { const h = ai.heed; if (!h || t - h.t > 3.6 || !h.d.alive) return null; const a = ai.a, k = t - h.t < 0.8 ? 0 : 14; return Math.atan2(h.d.y + Math.sin(h.an) * k - a.y, h.d.x + Math.cos(h.an) * k - a.x); }
  // en la pantalla de cada uno, si lo oye
  show(id, k, an, q, n) { const g = this.g, d = g.actors.find((o) => o.id === id), a = g.player.a; if (!d || !a) return; if (d !== a && dist(d.x, d.y, a.x, a.y) > RANGE(q)) return; const P = this.L.get(id); this.L.set(id, { d, k: String(k), an, q, n: clamp(n | 0, 1, 9), t: g.time, t0: P && g.time - P.t < KEEP && P.k === k ? P.t0 : g.time, end: g.time + KEEP }); }
  update() { for (const [id, s] of this.L) if (this.g.time > s.end || s.d.gone || s.d.downed) this.L.delete(id); }
}
