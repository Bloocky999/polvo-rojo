// El rastro del rehén. Un compañero lleva una prenda suya: el perro la huele y a partir de ahí distingue por dónde lo trajeron, desde la calle por la que
// entraron hasta la puerta de la casa. El rastro tiene cortes (donde lo subieron a un coche, donde ha pasado gente) y hay que volver a encontrarlo.
// Lo calcula el anfitrión; a los demás les llega hecho. Si va solo, el perro lo sigue esperando al equipo; al llegar se planta y la casa queda señalada.
import { clamp, dist, RNG } from '../core/util.js';
import { dirOf } from './job.js';
const H = Math.hypot;
export class Trail {
  constructor(g) { this.g = g; this.L = null; this.t = 0; g.trail = this; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  // a quién se busca: un rehén al que aún no han soltado
  target() { const g = this.g; if (this.done) return null; for (const a of g.actors) if (a.captive && a.alive && !a.asleep && a.sp && a.sp.sq === 'Rehén' && !(g.mission && g.mission.a === a && (g.mission.found || g.mission.ph > 0))) return a; return null; }
  // ¿se le puede dar a oler?
  get ready() { return !this.L && !!this.target(); }
  start(dog) {
    const T = this.target(), g = this.g, W = g.world; if (!T) return ''; const L = this.trace(T); if (!L) return `${dog.k9.n} no saca nada en claro`; this.set(L.P, L.door, dog.id); g.net?.toReady({ t: 'k9', k: 'trail', id: dog.id, L: L.P.map((p) => [Math.round(p[0] * 10), Math.round(p[1] * 10), p[2]]).flat(), d: L.door.map((v) => +v.toFixed(1)) });
    if (dog.ai && dog.ai.canine) dog.ai.follow(); return dog.ai && dog.ai.canine ? `${dog.k9.n} coge el rastro: seguidlo` : `${dog.k9.n} reconoce el olor`;
  }
  set(P, door, by) { this.L = P; this.door = door; this.by = by; this.done = 0; this.stand = 0; const a = this.g.player.a; if (a.k9) { const [i, d] = this.nearest(a.x, a.y), p = P[i]; this.g.hud?.toast(d < 12 ? 'Tienes el rastro: huele y síguelo' : `El rastro pasa ${dirOf(p[0] - a.x, p[1] - a.y)}, a unos ${Math.round(d / 5) * 5} m`); } }
  nearest(x, y, from = 0) { let b = from, bd = 1e9; for (let i = from; i < this.L.length; i++) { const p = this.L[i], d = H(p[0] - x, p[1] - y); if (d < bd - 0.01) { bd = d; b = i; } } return [b, bd]; }
  // de la calle por la que entraron a la casa, dando un rodeo. Puntos cada metro: [x, y, 1 si se huele]
  trace(T) {
    const g = this.g, W = g.world, R = new RNG(((g.seed >>> 0) ^ Math.imul(T.id + 5, 2654435761)) >>> 0), J = g.mission, go = (x, y, r = 6) => { const n = W.nearestNav(x, y, r); return n < 0 ? null : W.navXY(n); }, E = go(T.x, T.y, 3); if (!E) return null; let P = null;
    const S0 = J && J.road && dist(J.road.x, J.road.y, T.x, T.y) < 260 ? [J.road.x, J.road.y] : null;
    for (let k = 0; k < 14 && !P; k++) { const an = R.range(0, 6.283), far = R.range(70, 110), S = S0 && k < 4 ? go(...S0, 8) : go(T.x + Math.cos(an) * far, T.y + Math.sin(an) * far); if (!S || W.roofed(...S)) continue; const mx = (S[0] + E[0]) / 2, my = (S[1] + E[1]) / 2, D = dist(...S, ...E) || 1, o = (R.next() < 0.5 ? -1 : 1) * R.range(10, 22), M = k < 9 ? go(mx - (E[1] - S[1]) / D * o, my + (E[0] - S[0]) / D * o, 5) : null; const a = M && !W.roofed(...M) ? W.findPath(...S, ...M) : null, b = a ? W.findPath(...M, ...E) : W.findPath(...S, ...E); if (b && b.length) P = [S, ...(a || []), ...b]; }
    if (!P) return null; const Q = [P[0].slice(0, 2)]; let q = P[0]; for (const p of P.slice(1)) { const d = dist(...q, ...p), n = Math.floor(d); for (let i = 1; i <= n; i++) Q.push([q[0] + (p[0] - q[0]) * i / d, q[1] + (p[1] - q[1]) * i / d]); q = p; }
    // la puerta: donde el camino entra por última vez bajo techo
    let k = Q.length - 1; while (k > 1 && W.roofed(...Q[k])) k--; const door = Q[k].slice(); let cut = R.range(18, 30), run = 0; for (let i = 0; i < Q.length; i++) { if (run > 0) { run--; Q[i][2] = 0; } else { Q[i][2] = 1; if (--cut <= 0 && i > 8 && i < k - 14) { run = R.int(4, 7); cut = R.range(24, 38); } } } return { P: Q.slice(0, Math.min(Q.length, k + 7)), door };
  }
  update(dt) {
    if (!this.L || !this.auth || (this.t += dt) < 0.25) return; const q = this.t; this.t = 0; const g = this.g, T = this.target(); if (!T) { this.end(); return; }
    // quieto ante la puerta un momento: es ahí
    const D = g.actors.find((a) => a.k9 && a.alive && !a.downed && !a.gone && a.speed < 0.9 && dist(a.x, a.y, ...this.door) < 2.6 && (a.isPlayer || a.human || a.id === this.by)); this.stand = D ? this.stand + q : 0; if (this.stand > 1.2) this.mark(D);
  }
  mark(dog) {
    const g = this.g, J = g.mission; dog.bark?.(); if (J && J.real && J.homes) { for (const h of J.homes) if (h !== J.real) h.s = h.s || 1; J.dirty = 1; J.sniffed = 1; J.say(`${dog.k9.n} se planta ante la ${J.real.n}. Está ahí dentro.`, 'bien'); J.sync?.(); } else { const t = `${dog.k9.n} se planta ante la puerta: está ahí dentro.`; g.hud?.squadMsg?.(dog.k9.n, t); if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'rad', n: dog.k9.n, x: t }); } this.end();
  }
  end() { this.L = null; this.done = 1; for (const a of this.g.ai) if (a.canine) a.track = null; this.g.net?.toReady({ t: 'k9', k: 'notrail', id: 0 }); }
  apply(m) { if (m.k === 'notrail') { this.L = null; this.done = 1; return; } const P = []; for (let i = 0; i < m.L.length; i += 3) P.push([m.L[i] / 10, m.L[i + 1] / 10, m.L[i + 2]]); this.set(P, m.d, m.id); }
  // por dónde va quien lo sigue (el propio perro): adelanta por el rastro mientras el equipo no se quede atrás
  step(ai) {
    const a = ai.a, L = this.L, g = this.g; if (!L) return null; if (ai.track.i === undefined) { const [i] = this.nearest(a.x, a.y); ai.track.i = i; } const K = ai.track; while (K.i < L.length - 1 && H(L[K.i][0] - a.x, L[K.i][1] - a.y) < 1.6) K.i++; const men = [...g.humans, ...g.squad.map((m) => m.a)].filter((o) => o !== a && !o.k9 && o.alive && !o.downed && !o.gone), far = men.length ? Math.min(...men.map((o) => dist(o.x, o.y, a.x, a.y))) : 0;
    if (dist(a.x, a.y, ...this.door) < 1.7) return { at: 1 }; if (far > (K.wait ? 7 : 15)) { K.wait = 1; return { wait: 1 }; } K.wait = 0; let i = Math.min(L.length - 1, K.i + 3); if (H(L[K.i][0] - a.x, L[K.i][1] - a.y) > 7) return { x: L[K.i][0], y: L[K.i][1], off: 1 }; const di = this.nearest(...this.door)[0]; if (K.i >= di - 2) return { x: this.door[0], y: this.door[1] }; i = clamp(i, 0, di); return { x: L[i][0], y: L[i][1], lost: !L[K.i][2] };
  }
}
