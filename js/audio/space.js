// De dónde viene cada sonido. Dos maneras, que se cambian en Ajustes (también en plena partida):
//   · Normal: de un oído a otro. Vale para altavoces y para cualquier casco, pero no distingue delante de detrás.
//   · Auriculares, sonido 3D (HRTF): el navegador imita lo que la cabeza y las orejas le hacen al sonido según llegue. Arriba en la pantalla suena delante;
//     abajo, detrás; y lo que vuela, por encima. Como esas orejas no son las de nadie, se ayuda al oído: detrás se apagan los agudos y delante se aclaran.
// Los sonidos sueltos salen por la dirección más parecida de un anillo de 36, que se reparte entre todos: cuesta lo mismo suenen tres o suenen setenta.
// Los que duran (motores, fuego, rotor) llevan la suya y la van moviendo.
import { clamp } from '../core/util.js';
const S = Math.sin, C0 = Math.cos, PI = Math.PI, H = Math.hypot, MID = Math.SQRT1_2;
export const LEVEL = 0.92; // para que suene igual de fuerte que en normal
// P → hacia dónde y cuánto. az: 0 arriba de la pantalla (delante), + a la derecha · el: por encima · k: 0, dentro de la cabeza; 1, fuera del todo
export function aim(P) { const dx = P.dx ?? 0, dy = P.dy ?? 0, r = H(dx, dy), z = P.up || 0; return { az: Math.atan2(dx, -dy), el: z > 0.5 ? Math.atan2(z, r) : 0, k: clamp((H(r, z) - 0.5) / 2.2, 0, 1) * (P.sk ?? 1) }; }
const rear = (az, el) => Math.max(0, -C0(az)) * C0(el), front = (az, el) => Math.max(0, C0(az)) * C0(el);
// una dirección: filtro de ayuda y HRTF
function ear(C, az, el) {
  const i = C.createGain(), sh = C.createBiquadFilter(), pk = C.createBiquadFilter(), p = C.createPanner(); i.channelCount = 1; i.channelCountMode = 'explicit'; sh.type = 'highshelf'; sh.frequency.value = 3000; pk.type = 'peaking'; pk.frequency.value = 3800; pk.Q.value = 0.7; p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.rolloffFactor = 0; i.connect(sh); sh.connect(pk); pk.connect(p); const q = { i, sh, pk, p }; turn(q, az, el); return q;
}
function turn(q, az, el, t, tc) { const x = S(az) * C0(el), y = S(el), z = -C0(az) * C0(el), set = (a, v) => (tc ? a.setTargetAtTime(v, t, tc) : (a.value = v)); set(q.p.positionX, x); set(q.p.positionY, y); set(q.p.positionZ, z); set(q.sh.gain, -8 * rear(az, el)); set(q.pk.gain, 2.5 * front(az, el) - 1.5 * rear(az, el)); set(q.i.gain, LEVEL * (1 - 0.12 * rear(az, el))); }
export class Space {
  constructor(e) { this.e = e; this.C = e.ctx; this.ring = new Map(); this.n = 0; this.warm = ear(this.C, 0, 0); /* el navegador carga las direcciones al crear la primera: que no sea a mitad de un tiroteo */ }
  get on() { return !!this.e.vol.hr; }
  // la dirección del anillo que toca, hacia un destino (efectos, ambiente…)
  at(dest, az, el) { let M = this.ring.get(dest); if (!M) this.ring.set(dest, (M = new Map())); const e = el > 1.1 ? 2 : el > 0.4 ? 1 : 0, n = e === 2 ? 1 : e ? 12 : 36, i = ((Math.round(az / (2 * PI) * n) % n) + n) % n, k = e * 100 + i; let q = M.get(k); if (!q) { q = ear(this.C, i / n * 2 * PI, [0, 0.78, 1.4][e]); q.p.connect(dest); M.set(k, q); } return q.i; }
  // un sonido suelto. src: lo que suena, ya filtrado y sin colocar · nodes: donde apuntar lo que haya que soltar al acabar. false: que lo coloque el de siempre
  put(src, dest, P, nodes, ch = 1) {
    if (!this.on || P.dx === undefined) return false; const A = aim(P), a = S(A.k * PI / 2) * (ch > 1 ? Math.SQRT2 : 1), b = C0(A.k * PI / 2) * (ch > 1 ? 1 : MID); if (a > 0.02) { const g = this.C.createGain(); g.gain.value = a; src.connect(g); g.connect(this.at(dest, A.az, A.el)); nodes.push(g); } if (b > 0.02) { const g = this.C.createGain(); g.gain.value = b; src.connect(g); g.connect(dest); nodes.push(g); } this.n++; return true;
  }
  spot(dest) { return new Spot(this, dest); }
}
// el sitio de un sonido que dura: se mueve y cambia de una manera a otra sin cortarse
export class Spot {
  constructor(sp, dest) { const C = (this.C = sp.C); this.sp = sp; this.dest = dest; this.in = C.createGain(); this.pn = C.createStereoPanner(); this.in.connect(this.pn); this.pn.connect(dest); this.q = null; }
  mode() {
    const on = this.sp.on; if (on === !!this.q) return; const C = this.C; this.in.disconnect(); if (!on) { for (const n of [this.q.i, this.q.sh, this.q.pk, this.q.p, this.a, this.b]) n.disconnect(); this.q = null; this.in.connect(this.pn); return; }
    this.q = ear(C, 0, 0); this.a = C.createGain(); this.b = C.createGain(); this.a.gain.value = 0; this.b.gain.value = MID; this.in.connect(this.a); this.a.connect(this.q.i); this.q.p.connect(this.dest); this.in.connect(this.b); this.b.connect(this.dest);
  }
  set(P, t, tc = 0.1) { this.mode(); if (!this.q) { this.pn.pan.setTargetAtTime(clamp(P.pan || 0, -1, 1), t, tc); return; } const A = aim(P); turn(this.q, A.az, A.el, t, tc); this.a.gain.setTargetAtTime(S(A.k * PI / 2), t, tc); this.b.gain.setTargetAtTime(C0(A.k * PI / 2) * MID, t, tc); }
  get pan() { return this.pn.pan; }
  disconnect() { for (const n of [this.in, this.pn, this.a, this.b, ...(this.q ? [this.q.i, this.q.sh, this.q.pk, this.q.p] : [])]) if (n) n.disconnect(); }
}
