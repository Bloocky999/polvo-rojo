// El rastro de sangre. Quien va herido gotea según lo que sangre: con una hemorragia grave, una gota cada medio metro; con un rasguño, cada dos y pico.
// Se seca y deja de decir nada a los dos minutos y medio, aunque la mancha siga ahí. Lo sigue quien lo ve: tú, los tuyos no; la milicia que pasa por encima
// o que te busca; y el perro, por el olor. Vendarse lo corta. Lo calcula quien manda en la partida; a los demás les llega cada gota.
import { clamp, dist, srnd as rnd, angDiff } from '../core/util.js';
export const DRY = 150; // s
const CAP = 160, CALM = { idle: 1, patrol: 1 }, LOOK = { idle: 1, patrol: 1, suspicious: 1, investigate: 1, alert: 1 };
export class Spoor {
  constructor(g) { this.g = g; g.spoor = this; this.T = new Map(); this.S = new Map(); this.out = []; this.sendT = 0; this.k = 0; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  acts() { return []; }
  add(id, x, y, s, t = this.g.time) { let L = this.T.get(id); if (!L) this.T.set(id, (L = [])); const q = L[L.length - 1]; if (q && dist(q[0], q[1], x, y) < 0.35) q[2] = t; else { L.push([x, y, t, s]); if (L.length > CAP) L.shift(); } this.g.fx.drip(x, y, s); }
  update(dt) {
    const g = this.g; if ((this.k -= dt) <= 0) { this.k = 4; for (const [id, L] of this.T) { while (L.length && g.time - L[0][2] > DRY) L.shift(); if (!L.length) this.T.delete(id); } }
    if (!this.auth) return;
    for (const a of g.actors) {
      const B = a.health && a.health.bleeds; if (!B || !B.length || !a.alive || a.veh || a.trans || a.ride || a.asleep || a.gone || a.downed) continue;
      let r = 0; for (const b of B) r += b.rate; if (r < 1) continue; let q = this.S.get(a.id); if (!q) this.S.set(a.id, (q = { x: a.x, y: a.y, d: rnd(0, 0.5), t: 1 }));
      const m = dist(a.x, a.y, q.x, q.y); q.x = a.x; q.y = a.y; if (m > 5) continue; q.d -= m; q.t -= dt; if (q.d > 0 && q.t > 0) continue;
      q.d = clamp(6.5 / r, 0.45, 2.4) * rnd(0.75, 1.3); q.t = clamp(9 / r, 0.7, 3.5); const s = clamp(0.35 + r / 14, 0.4, 1.2), x = a.x + rnd(-0.13, 0.13), y = a.y + rnd(-0.13, 0.13); this.add(a.id, x, y, s); if (g.net) this.out.push([a.id, +x.toFixed(2), +y.toFixed(2), +s.toFixed(1)]);
    }
    if (this.out.length && (this.sendT -= dt) <= 0) { this.sendT = 0.4; g.net.send({ t: 'gota', L: this.out }); this.out = []; }
  }
  apply(m) { if (Array.isArray(m.L)) for (const [id, x, y, s] of m.L.slice(0, 200)) if ([x, y, s].every(Number.isFinite)) this.add(id, x, y, s); }
  // un miliciano que no te ve y da con gotas frescas las sigue hacia donde van las más nuevas. Tranquilo, primero se extraña; buscando, va derecho
  follow(ai) {
    const a = ai.a, g = this.g, t = g.time; if (!this.T.size || ai.friendly || ai.civ || a.team !== 1 || !LOOK[ai.state] || a.mount || a.veh || a.downed || ai.visible || ai.mg || ai.cmd || t < (ai.spN || 0)) return false; ai.spN = t + 0.5;
    if (ai.state === 'investigate' && ai.stim && ai.stim.type === 'blood' && ai.path) return false;
    const see = g.night && !a.nvg && !a.flashlight ? 2.8 : 5.5; let best = null, bd = see;
    for (const [id, L] of this.T) { const o = g.actors.find((q) => q.id === id); if (!o || o.team !== 0) continue; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (t - q[2] > 100 || q[2] <= (ai.spT || 0)) break; const d = dist(a.x, a.y, q[0], q[1]); if (d < bd && (d < 1.6 || Math.abs(angDiff(Math.atan2(q[1] - a.y, q[0] - a.x), a.aim)) < 1.25) && g.world.losHard(a.x, a.y, 1.5, q[0], q[1], 0.2)) { bd = d; best = { L, i }; } } }
    if (!best) return false; const { L, i } = best; let j = i, s = 0; while (j + 1 < L.length && s < 9) { s += dist(L[j][0], L[j][1], L[j + 1][0], L[j + 1][1]); j++; } const q = L[j]; if (ai.post && ai.home && dist(q[0], q[1], ai.home.x, ai.home.y) > 40) return false;
    if (t - (ai.spS ?? -99) > 60) { ai.spS = t; ai.spK = 0; } if (++ai.spK > 16) { ai.spN = t + 45; return false; } // al final lo deja
    ai.stim = { x: q[0], y: q[1], t, type: 'blood' }; if (CALM[ai.state]) { ai.spT = L[Math.max(0, i - 1)][2]; ai.set('suspicious'); ai.lookAng = Math.atan2(q[1] - a.y, q[0] - a.x); return true; }
    ai.spT = q[2]; ai.set('investigate'); ai.goto(q[0], q[1]); return true;
  }
}
