// Ciclo de día y noche de Karzhán. La hora la lleva el anfitrión y se guarda con la partida (lib.s.h); a los invitados les llega con el
// estado y entre medias la adelantan solos. De día el tiempo pasa más despacio que de noche: un día entero son 48 minutos, 14 de ellos de noche.
// El color y la fuerza de la luz cambian de continuo; la dirección, a saltos de un par de grados, porque cada salto rehace las sombras.
import { S } from '../core/util.js';
import { ENV } from '../world/env.js';
export const DAY_MIN = 34, NIGHT_MIN = 14, H0 = 7;
const UP = 5.5, DOWN = 19.5, rate = (h) => (h >= UP && h < DOWN ? (DOWN - UP) / (DAY_MIN * 60) : (24 - DOWN + UP) / (NIGHT_MIN * 60));
const N = ENV.night, A = ENV.dawn, M = ENV.noon, T = ENV.dusk, Z = [0, 0, 0], L = (a, b, k) => a + (b - a) * k, L3 = (a, b, k) => a.map((v, i) => L(v, b[i], k)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// hora, sol o luna, cielo, rebote, nubes, exposición, lo que no se ve
const K = [[0, N.sunC, N.sky, N.bounce, N.cloud, N.expo, N.fog], [4.7, N.sunC, N.sky, N.bounce, N.cloud, N.expo, N.fog], [5.4, Z, [0.05, 0.065, 0.12], [0.028, 0.027, 0.032], 0.3, 1.5, 0.41], [5.75, Z, [0.1, 0.12, 0.2], [0.06, 0.054, 0.06], 0.4, 1.4, 0.43], [6.2, [1.25, 0.62, 0.32], [0.19, 0.22, 0.34], [0.2, 0.15, 0.13], 0.55, 1.22, 0.45], [7.4, A.sunC, A.sky, A.bounce, A.cloud, A.expo, A.fog], [10, [2.65, 2.35, 1.95], [0.31, 0.41, 0.58], [0.44, 0.37, 0.3], 0.45, 0.92, 0.48], [12.5, M.sunC, M.sky, M.bounce, M.cloud, M.expo, M.fog], [15, [2.75, 2.45, 2.0], [0.31, 0.41, 0.59], [0.45, 0.37, 0.29], 0.45, 0.92, 0.49], [17.2, T.sunC, T.sky, T.bounce, T.cloud, T.expo, T.fog], [18.5, [1.9, 0.92, 0.42], [0.21, 0.23, 0.35], [0.26, 0.18, 0.14], 0.55, 1.16, 0.45], [19.05, Z, [0.1, 0.115, 0.2], [0.06, 0.052, 0.06], 0.45, 1.4, 0.43], [19.4, Z, [0.05, 0.065, 0.12], [0.028, 0.027, 0.032], 0.35, 1.5, 0.41], [20.2, N.sunC, N.sky, N.bounce, N.cloud, N.expo, N.fog], [24, N.sunC, N.sky, N.bounce, N.cloud, N.expo, N.fog]];
export const hhmm = (h, st = 10) => { const m = Math.floor((((h % 24) + 24) % 24) * 60 / st) * st; return `${String((m / 60) | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
// de este a oeste pasando por el sur, bajo al salir y al ponerse
export function sunAt(h) { if (h < 5.58 || h > 19.22) return N.sun; const az = (-16.2 + (h - 6.67) / 11 * 177) * Math.PI / 180, el = clamp(63 * Math.sin(Math.PI * clamp((h - 5.7) / 13.4, 0, 1)), 8, 70) * Math.PI / 180; return [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)]; }
export function envAt(h) { h = ((h % 24) + 24) % 24; let i = 1; while (i < K.length - 1 && K[i][0] < h) i++; const a = K[i - 1], b = K[i], k = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), dark = clamp(h < 12 ? (6.1 - h) / 0.9 : (h - 18.6) / 0.9, 0, 1); return { h, label: hhmm(h), sun: sunAt(h), sunC: L3(a[1], b[1], k), sky: L3(a[2], b[2], k), bounce: L3(a[3], b[3], k), cloud: L(a[4], b[4], k), expo: L(a[5], b[5], k), fog: L(a[6], b[6], k), dark, night: dark > 0.55 }; }
export class DayClock {
  constructor(g, h) { this.g = g; g.clock = this; this.h = h ?? H0; this.t = 0; this.t2 = 0; g.env = envAt(this.h); g.night = g.env.night; this.sun = g.env.sun; if (!this.auth) g.events.on('war', (v) => v.h !== undefined && this.sync(v.h)); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  // cambiar la hora de golpe (Zeus) o ponerse en la del anfitrión
  set(h) { this.h = ((h % 24) + 24) % 24; this.t = 0; this.step(true); }
  sync(h) { const d = Math.abs(((h - this.h + 36) % 24) - 12); if (d > 0.04) { if (d > 0.5) this.set(h); else this.h = h; } }
  update(dt) {
    this.h = (this.h + dt * rate(this.h)) % 24; const s = this.g.lib && this.g.lib.s; if (s && this.auth) s.h = +this.h.toFixed(4); this.t -= dt; if (this.t <= 0) { this.t = 0.25; this.step(); } this.t2 -= dt; if (this.t2 > 0 || !this.auth) return; this.t2 = 2;
    // de noche, quien conduce para la milicia lleva las luces puestas
    for (const v of this.g.vehicles.list) { const d = v.seats[0]; if (v.asleep || v.dead || !d || !d.alive || d.team !== 1 || d.human || v.hp.battery <= 0) continue; const on = this.g.night && v.engine ? 1 : 0; if ((v.lit ? 1 : 0) !== on) { v.lit = on; v.dirty = true; } }
  }
  step(jump) {
    const g = this.g, E = envAt(this.h), s = E.sun, c = s[0] * this.sun[0] + s[1] * this.sun[1] + s[2] * this.sun[2], move = jump || c < 0.99925; if (move) this.sun = s; const real = s; E.sun = this.sun; E.real = real; g.env = E; if (E.night !== g.night) this.flip(E.night); g.events.emit('sky', E, move, jump);
  }
  flip(n) { const g = this.g; g.night = n; if (g.stream) g.stream.lights(); if (g.civil) g.civil.out = !n; if (this.auth) for (const h of g.hostiles) h.a.torch = n && (h.a.torch || S.next() < 0.6); }
}
