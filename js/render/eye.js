// El ojo del operador. De noche tarda en acostumbrarse: al principio no se ve casi nada, a los veinte segundos se distinguen bultos y al minuto,
// lo que da la luna (en la realidad es media hora). Cualquier luz fuerte lo echa a perder en un instante: un fogonazo quita un poco, la linterna
// propia lo deja a medias y una explosión lo borra. El visor también: al subirlo, el ojo viene de mirar una pantalla. De día se nota al entrar en
// una casa y al salir de ella.
import { clamp, lerp } from '../core/util.js';
export class Eye {
  constructor() { this.a = null; this.d = 1; }
  // o: { dark: 0 a 1, nv: visor (0 a 1), nvK: cuánto cansa ese visor, indoor, own: linterna encendida, x, y, lights, los(x, y) }. Devuelve por cuánto se multiplica la exposición
  update(dt, o) {
    if (this.a === null) this.a = 0.7; // se llega a la zona con la vista ya hecha a medias
    let L = o.own ? 0.42 : 0; for (const l of o.lights) { if (l.off || l.own || l.ir) continue; const d = Math.hypot(l.x - o.x, l.y - o.y); if (d > l.r) continue; let c = l.int * (l.mul ?? 1) * (1 - d / l.r) ** 2 * (l.beam ? 2 : l.kind === 'lamp' ? 0.24 : 0.55); if (l.spot) { const f = ((o.x - l.x) * l.spot[0] + (o.y - l.y) * l.spot[1]) / (d || 1); c *= f > l.spot[3] ? 2.2 : 0.12; } if (c < 0.05 || (d > 1.6 && !o.los(l.x, l.y))) continue; L += c; }
    if (o.nv > 0.5) L = 1 - o.nvK; const T = clamp(1 - L, 0, 1); this.a += (T - this.a) * (1 - Math.exp(-dt * (T < this.a ? 5.5 : 1 / 19)));
    const day = o.indoor ? 1.24 : 1; this.d += (day - this.d) * (1 - Math.exp(-dt * (day > this.d ? 0.5 : 2.2)));
    const night = lerp(lerp(0.26, 1.12, Math.pow(this.a, 1.25)), 1.9, o.nv); return lerp(this.d, night, o.dark);
  }
}
