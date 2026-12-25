// Lanzamientos en paracaídas: un avión cruza por encima del punto y suelta gente, vehículos o cajas, que bajan con el viento. La caída es una
// cuenta cerrada del tiempo (mismo dato, misma trayectoria), así que al invitado le basta con recibir el lanzamiento una vez. Mientras están
// en el aire no son personajes: el personaje aparece al tocar el suelo (lo pone quien pidió el lanzamiento, con la función land).
import { clamp } from '../core/util.js';
const SPEED = 78, RUN = 720, ALT = { man: 72, box: 60, veh: 95 }, FALL = { man: 5.4, box: 7, veh: 7.4 }, LIE = 420, MAXL = 24; // m/s y m; segundos que se queda la tela en el suelo como poco: solo se retira cuando no hay nadie cerca que la vea
export class Sky {
  constructor(g) { this.g = g; g.sky = this; this.planes = []; this.chutes = []; this.n = 0; }
  // dir: rumbo del avión · L: [{ kind: 'man' | 'box' | 'veh', x, y, … }] puntos donde caen · land(q, k): qué pasa al tocar el suelo
  drop(o) {
    const g = this.g, net = g.net; this.add(o, g.time); if (net && net.isHost) net.toReady({ t: 'sky', o: { x: +o.x.toFixed(1), y: +o.y.toFixed(1), dir: +o.dir.toFixed(3), L: o.L.map((q) => ({ kind: q.kind, x: +q.x.toFixed(2), y: +q.y.toFixed(2), v: q.v, h: q.h })) } }); return this.end(o);
  }
  add(o, t) {
    const c = Math.cos(o.dir), s = Math.sin(o.dir), W = this.g.wind || [0, 0]; this.planes.push({ x: o.x - c * RUN, y: o.y - s * RUN, dir: o.dir, t0: t, T: RUN * 2 / SPEED, by: 0 });
    o.L.forEach((q, i) => { const al = (q.x - o.x) * c + (q.y - o.y) * s, T = ALT[q.kind] / FALL[q.kind], id = ++this.n; this.chutes.push({ id, k: i, kind: q.kind, x1: q.x, y1: q.y, dx: -c * 7 - clamp(W[0], -4, 4) * T * 0.35, dy: -s * 7 - clamp(W[1], -4, 4) * T * 0.35, t0: t + (RUN + al) / SPEED, T, h: q.h ?? o.dir + i * 1.7, v: q.v, sd: (id * 2.399) % 6.283, x: q.x, y: q.y, z: ALT[q.kind], up: 0, st: 0, land: o.land ? () => o.land(q, i) : null }); });
  }
  end(o) { return (RUN + 40) / SPEED + Math.max(...o.L.map((q) => ALT[q.kind] / FALL[q.kind])); } // segundos hasta que cae el último
  update() {
    const t = this.g.time, A = this.g.audio; if (this.planes.length) this.planes = this.planes.filter((p) => { const u = t - p.t0; p.px = p.x + Math.cos(p.dir) * SPEED * u; p.py = p.y + Math.sin(p.dir) * SPEED * u; if (!p.by && u > p.T / 2 - 7.2) { p.by = 1; A?.flyby?.(p); } return u < p.T; });
    if (!this.chutes.length) return; for (const c of this.chutes) {
      if (c.hand) continue; /* lo lleva quien cuelga de él (arrive.js) */ const u = t - c.t0; if (u < 0) continue; if (!c.st) { c.st = 1; A?.foley?.('chute_open', c.x1 + c.dx, c.y1 + c.dy, c.kind === 'veh' ? 1.4 : 0.8); } if (c.st === 1) { const q = Math.min(1, u / c.T), k = 1 - q, sw = Math.sin(t * 1.15 + c.sd) * 0.9 * Math.min(1, k * 3); c.up = Math.min(1, u / 1.1); c.z = ALT[c.kind] * k; c.x = c.x1 + c.dx * k + Math.cos(c.sd) * sw; c.y = c.y1 + c.dy * k + Math.sin(c.sd) * sw;
        if (q >= 1) { c.st = 2; c.z = 0; c.x = c.x1; c.y = c.y1; A?.foley?.(c.kind === 'man' ? 'chute_man' : 'chute_box', c.x, c.y, c.kind === 'veh' ? 1.6 : 1); c.land?.(); } }
    }
    if ((this.tidyT || 0) < t) { this.tidyT = t + 3; const far = (c) => !this.g.humans.some((h) => h.alive && !h.gone && Math.hypot(h.x - c.x, h.y - c.y) < 110); let over = this.chutes.filter((c) => c.st === 2).length - MAXL; this.chutes = this.chutes.filter((c) => c.st < 2 || !far(c) || (t - c.t0 < c.T + LIE && !(over > 0 && over--))); }
  }
}
