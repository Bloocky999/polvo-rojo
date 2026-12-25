// Tormentas de arena. Una banda de polvo que cruza el mapa: tiene un frente, que se ve venir como un muro, y una cola. Dentro se ve y se oye menos,
// para todos por igual. Lo que vale en cada punto sale solo de la posición y del tiempo, así que el anfitrión no tiene que repetirlo: manda la
// tormenta una vez y cada máquina la calcula. El polvo que pone Zeus a mano (g.dust) es otra cosa y vale en todo el mapa.
//   S: { x, y punto de referencia · dir hacia dónde avanza · v m/s · lead m que le faltan al frente para llegar a él · L m de la banda · k fuerza · t0 }
import { clamp, dist, RNG } from '../core/util.js';
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, V = 9, WALL = 20, TAIL = 220;
const DIR = ['el este', 'el sureste', 'el sur', 'el suroeste', 'el oeste', 'el noroeste', 'el norte', 'el noreste'];
export const from = (S) => DIR[((Math.round((S.dir + Math.PI) / (Math.PI / 4)) % 8) + 8) % 8];
// polvo en un punto, de 0 a 1
export function dustAt(g, x, y) { const S = g.storm && g.storm.S; if (!S) return g.dust || 0; const u = g.storm.front() - ((x - S.x) * Math.cos(S.dir) + (y - S.y) * Math.sin(S.dir)); return Math.max(g.dust || 0, S.k * ease(u / WALL) * ease((S.L - u) / TAIL)); }
export class Storm {
  constructor(g) { this.g = g; g.storm = this; this.S = null; this.R = new RNG(((g.seed || 1) ^ 0x5a17d3) >>> 0); this.w = 0; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  // cuánto ha avanzado el frente respecto al punto de referencia: negativo, aún no ha llegado
  front() { const S = this.S; return S ? (this.g.time - S.t0) * S.v - S.lead : -1e9; }
  // segundos hasta que llegue a un punto; negativo, ya está encima · Infinity si no hay
  eta(x, y) { const S = this.S; if (!S) return Infinity; return ((x - S.x) * Math.cos(S.dir) + (y - S.y) * Math.sin(S.dir) - this.front()) / S.v; }
  // ¿se puede volar a ese punto? Ni dentro, ni cuando está a punto de llegar
  flyable(x, y, s = 45) { const S = this.S; if (!S) return true; if (this.eta(x, y) > s) return true; const u = this.front() - ((x - S.x) * Math.cos(S.dir) + (y - S.y) * Math.sin(S.dir)); return u > S.L - 60; }
  // empieza sola: en las misiones, solo a veces; en Karzhán la llama la guerra cada cierto tiempo (lib.js)
  chance() { if (this.auth && !this.g.lib && this.R.next() < 0.16) this.at = this.R.range(50, 210); }
  start(o = {}) {
    if (!this.auth || this.S) return false; const g = this.g, H = g.humans.filter((h) => h.alive && !h.gone), n = H.length || 1, x = o.x ?? (H.length ? H.reduce((s, h) => s + h.x, 0) / n : g.player.a.x), y = o.y ?? (H.length ? H.reduce((s, h) => s + h.y, 0) / n : g.player.a.y), T = o.T ?? this.R.range(150, 270);
    this.set({ x: +x.toFixed(1), y: +y.toFixed(1), dir: +(o.dir ?? this.R.range(0, 6.283)).toFixed(3), v: V, lead: (o.lead ?? 75) * V, L: Math.round(T * V), k: +(o.k ?? this.R.range(0.78, 0.95)).toFixed(2), e: 0 }); this.send(); this.told = 0; return true;
  }
  set(q) { if (!q) { this.S = null; return; } this.S = Object.assign({}, q, { t0: this.g.time - (q.e || 0) }); this.g.events.emit('storm', this.S); }
  stop() { if (!this.S) return; this.S = null; this.send(); }
  pack() { const S = this.S; return S ? { x: S.x, y: S.y, dir: S.dir, v: S.v, lead: S.lead, L: S.L, k: S.k, e: +(this.g.time - S.t0).toFixed(1) } : null; }
  send() { this.g.zeus?.send({ k: 'storm', v: this.pack() }); }
  update(dt) {
    const g = this.g, S = this.S, a = g.player && g.player.a; if (this.at !== undefined && !(g.arr && g.arr.busy) && (this.at -= dt) <= 0) { this.at = undefined; this.start(); }
    // el viento que hace donde está cada uno: sopla con la tormenta y vuelve a lo que había
    if (!S && !this.w) return; const v = g.viewer || a, d = S ? dustAt(g, v.x, v.y) * (g.dust ? 0 : 1) : 0; if (!this.w) this.w0 = [g.wind[0], g.wind[1]]; this.w = d > 0.01 || S ? 1 : 0; const Z = g.zeus && g.zeus.wind, b = Z ? [Math.cos(Z[1]) * Z[0], Math.sin(Z[1]) * Z[0]] : this.w0, W = S ? 11 * d : 0; g.wind[0] = b[0] + (S ? Math.cos(S.dir) * W : 0); g.wind[1] = b[1] + (S ? Math.sin(S.dir) * W : 0); if (!S) return;
    // avisa quien la ve venir, una vez
    if (this.auth && !this.told && this.eta(a.x, a.y) < 62) { this.told = 1; const m = g.squad.find((q) => q.a.alive && !q.a.downed && !q.a.veh), t = `Viene una tormenta de arena por ${from(S)}. Un minuto.`; if (m) m.callout(t); else g.hud?.toast(t); }
    if (this.auth) { const H = g.humans.filter((h) => !h.gone); if (H.every((h) => this.front() - ((h.x - S.x) * Math.cos(S.dir) + (h.y - S.y) * Math.sin(S.dir)) > S.L + 40) || g.time - S.t0 > (S.lead + S.L) / S.v + 260) this.stop(); }
  }
}
