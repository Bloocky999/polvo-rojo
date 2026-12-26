// El perro como distracción. De lejos, para la milicia es un perro más de los que andan por el pueblo: ni le disparan ni les hace sospechar oírlo andar.
//   · Si ladra cerca, los que están tranquilos miran; si insiste, el más cercano deja el puesto y va a espantarlo. Se cansa: a los 25 s vuelve a lo suyo
//     y durante un buen rato ya no hace caso.
//   · Si pasa corriendo por delante, lo siguen un momento con la mirada.
//   · Deja de colar si muerde a alguien, si se le ve con el equipo o si se acerca tanto que se le ve el arnés: entonces es un blanco más durante un rato.
// Lo decide el anfitrión.
import { clamp, dist, srnd as rnd } from '../core/util.js';
import { near } from './spatial.js';
const QUIET = { idle: 1, patrol: 1 }, SEEN = 5.5, FAR = 24, BURN = 100;
export class Decoy {
  constructor(g) { this.g = g; }
  // ¿sigue pasando por un perro callejero?
  stray(d) { return !(d.burnT > this.g.time) && !d.bit; }
  burn(d, why, T = BURN) { const was = this.stray(d) || d.bit; d.burnT = Math.max(d.burnT || 0, this.g.time + T); d.harT = 0; if (was && !(d.burnS > this.g.time)) { d.burnS = this.g.time + 20; this.g.k9.tell(d, why); } }
  // un miliciano lo tiene a la vista. true: no le parece nada raro y no hay que tratarlo como enemigo
  seen(h, d, r, lit, dt) {
    const g = this.g, t = g.time; if (h.visible && h.tgt && h.tgt !== d && dist(h.tgt.x, h.tgt.y, d.x, d.y) < 7) { this.burn(d, 'Te han visto con el equipo'); return false; }
    if (r < SEEN * (0.55 + 0.45 * d.br.dis)) { d.harT = (d.harT || 0) + dt * clamp(lit, 0.1, 1) * (r < 2.6 ? 1.1 : 0.15) * d.br.dis; d.harS = t; if (d.harT > 1) { this.burn(d, 'Te han visto el arnés'); return false; } }
    if (QUIET[h.state] && !h.lure && !h.a.act?.two && r < 17 && d.speed > 2 && t > (h.gazeN || 0)) { h.gaze = d; h.gazeT = t + rnd(2.4, 4); h.gazeN = h.gazeT + rnd(9, 15); } return true;
  }
  // hacia dónde mira quien se ha quedado mirando al perro
  look(h) { const d = h.lure ? h.lure.d : h.gazeT > this.g.time ? h.gaze : null; if (!d || !d.alive || d.gone) return null; const q = h.lure && !h.lure.see ? h.lure : d; return Math.atan2(q.y - h.a.y, q.x - h.a.x); }
  // oye algo del perro. true: ya está atendido
  heard(h, d, x, y, type) {
    if (!this.stray(d)) return false; if (type !== 'voice') return true; const g = this.g, t = g.time, a = h.a; if (!QUIET[h.state] || t < (h.dgN || 0)) return true;
    const B = (h.dgB = (h.dgB || []).filter((q) => t - q < 7)); B.push(t); if (h.lure) { if (!h.lure.see) { h.lure.x = x; h.lure.y = y; h.lure.go = 1; } return true; } h.gaze = d; h.gazeT = t + rnd(2, 3.2);
    if (B.length > 1 && !a.mount && !a.mort && !a.veh && h.role !== 'gunner' && !(d.lureBy && d.lureBy.lure && d.lureBy.a.alive) && dist(h.home.x, h.home.y, x, y) < FAR + 6 && this.first(h, x, y)) { h.stopActivity(); if (h.chatWith) h.chatWith = null; d.lureBy = h; h.lure = { d, x, y, end: t + rnd(22, 28), n: 0, at: t + rnd(0.5, 1.1), see: 0, go: 1 }; h.path = null; h.voiceT = 0; h.say('suspicious', 0.6); g.events.emit('lure', a, d); } return true;
  }
  // solo va uno: el que menos tiene que andar
  first(h, x, y) { const d = dist(h.a.x, h.a.y, x, y); for (const o of near(this.g, x, y, FAR)) { const q = o.ai; if (o === h.a || o.team !== 1 || !o.alive || o.downed || !q || !QUIET[q.state] || o.mount || o.veh || q.role === 'gunner' || !(q.dgB && q.dgB.length)) continue; if (dist(o.x, o.y, x, y) < d - 0.5) return false; } return true; }
  // va a por él, lo echa a voces y vuelve
  step(h) {
    const L = h.lure, g = this.g, t = g.time, a = h.a, d = L.d; if (!QUIET[h.state]) { h.lure = null; return false; } if (!this.stray(d) || d.gone || !d.alive || t > L.end || L.n > 3) { this.stop(h, L.n > 3 ? 45 : 60); return false; } if (t < L.at) { h.path = null; return true; }
    const r = dist(d.x, d.y, a.x, a.y), W = g.world; L.see = r < 26 && W.los(a.x, a.y, a.eyeZ, d.x, d.y, 0.5) ? 1 : 0; if (L.see) { L.x = d.x; L.y = d.y; L.lost = 0; }
    if (L.see && r < 4.4) { h.path = null; if (t > (L.shoo || 0) && !a.act) { L.shoo = t + rnd(2.2, 3.4); L.n++; a.gesture('shoo'); } return true; }
    if (dist(L.x, L.y, a.x, a.y) < 1.8 || (!h.path && !L.go)) { h.path = null; L.lost = (L.lost || 0) + 0.12; if (L.lost > 5) this.stop(h, 35); return true; }
    if (!h.path || (L.see && t > (L.re || 0))) { L.re = t + 0.7; L.go = 0; if (!h.goto(L.x, L.y)) this.stop(h, 40); } return true;
  }
  stop(h, s) { const L = h.lure; h.lure = null; h.path = null; h.dgB = []; h.dgN = this.g.time + rnd(s, s * 1.5); if (L && L.d.lureBy === h) L.d.lureBy = null; if (h.state === 'idle') h.goto(h.home.x, h.home.y); }
  update(dt) { for (const a of this.g.k9.dogs()) if (a.harT > 0 && this.g.time - (a.harS || 0) > 0.6) a.harT = Math.max(0, a.harT - dt * 0.16); }
}
