// Diario de la operación: por dónde fue cada uno, dónde cayó quién y qué se fue haciendo. Lo lleva cada máquina por su cuenta con lo que ve pasar, sin
// tocar la partida, y con él se dibuja el parte del final (ui/report.js).
//   tr: recorridos, id → { n, me, hum, P: [t, x, y, estado…] } · estado 0 a pie, 1 en vehículo, 2 caído, 3 volando
//   ev: sucesos { t, x, y, k, n } · k: baja, caido, muerto, pie, rinde, prisionero, aviso, bien, mal, mina, arena, heli
import { dist } from '../core/util.js';
const STEP = 1.5, FAR = 2.5, CAP = 5200; // s entre muestras, m que hay que moverse para apuntar otra y números por persona antes de aligerar
export class Diary {
  constructor(g) {
    this.g = g; g.diary = this; this.pre = '#'; this.tr = new Map(); this.ev = []; this.t = 0; this.st = new Map(); this.mn = undefined; const E = g.events; E.on('death', (a, k) => this.death(a, k)); E.on('spawn', (a) => { if (a.sp && a.sp.cap >= 3 && !(a.sp.pr > 0)) this.add('rinde', a.x, a.y, 'Un miliciano se rinde'); }); E.on('held', (a, by) => this.add('prisionero', a.x, a.y, `${this.name(by)} detiene a un prisionero`)); E.on('mineOff', (m) => this.add('mina', m.x, m.y, m.w ? 'Bomba de carretera inutilizada' : 'Mina desactivada')); E.on('storm', (S) => S && S.e < 2 && this.add('arena', null, null, 'Llega una tormenta de arena'));
  }
  acts() { return []; } act() { return ''; }
  get t0() { const A = this.g.arr; return A && A.busy ? this.g.time : this.start ?? (this.start = this.g.time); }
  name(a) { const g = this.g; if (!a) return ''; if (a.human) return g.net ? g.net.nameOf(a) : 'Tú'; const m = (g.mates || g.squad).find((q) => q.a === a); return m ? m.name : ''; }
  add(k, x, y, n, o) { if (this.ev.length > 700) this.ev.splice(0, 100); this.ev.push(Object.assign({ t: +(this.g.time - this.t0).toFixed(1), x: x === null ? null : +x.toFixed(1), y: y === null ? null : +y.toFixed(1), k, n }, o)); }
  ours() { const g = this.g, L = g.humans.filter((h) => !h.gone); for (const m of g.mates || g.squad) if (m.a && !L.includes(m.a) && !m.a.gone) L.push(m.a); return L; }
  person(a) { let q = this.tr.get(a.id); if (!q) this.tr.set(a.id, (q = { id: a.id, n: this.name(a) || 'Compañero', me: a === this.g.player.a, hum: !!a.human, P: [], k: 0, far: 0, down: 0, m: 0, dead: 0 })); return q; }
  death(a, k) {
    if (a.team === 1) { const mine = k && k.team === 0, n = mine ? this.name(k) : ''; if (!mine) return; const d = dist(a.x, a.y, k.x, k.y); if (n) { const q = this.person(k); q.k++; q.far = Math.max(q.far, d); } this.add('baja', a.x, a.y, n ? `${n} abate a un miliciano a ${Math.round(d)} m` : 'Baja enemiga', { by: n ? k.id : 0 }); return; }
    if (a.team === 2) { if (k && k.team === 0) this.add('mal', a.x, a.y, 'Muere un vecino por nuestro fuego'); return; } const n = this.name(a); if (n) { this.person(a).dead = 1; this.add('muerto', a.x, a.y, n === 'Tú' ? 'Mueres' : `${n} muere`, { by: a.id }); }
  }
  update(dt) {
    const g = this.g; if ((this.t -= dt) > 0) return; this.t = STEP; if (g.arr && g.arr.busy) return; const t = +(g.time - this.t0).toFixed(1);
    for (const a of this.ours()) {
      if (!a.alive) continue; const q = this.person(a), P = q.P, n = P.length, s = a.ride ? 3 : a.downed ? 2 : a.veh ? 1 : 0, o = this.st.get(a); if (o !== undefined && o !== s) { const w = q.n === 'Tú'; if (s === 2) { q.down++; this.add('caido', a.x, a.y, w ? 'Caes herido' : `${q.n} cae herido`, { by: a.id }); } else if (o === 2) this.add('pie', a.x, a.y, w ? 'Vuelves a estar en pie' : `${q.n} vuelve a estar en pie`, { by: a.id }); else if (s === 3) this.add('heli', a.x, a.y, w ? 'Subes al helicóptero' : `${q.n} sube al helicóptero`, { by: a.id }); } this.st.set(a, s);
      const d = n ? dist(P[n - 3], P[n - 2], a.x, a.y) : 1e9; if (d < FAR && P[n - 1] === s) continue; if (n && d < 400) q.m += d; P.push(t, +a.x.toFixed(1), +a.y.toFixed(1), s); if (P.length > CAP) q.P = thin(P);
    }
    // los avisos de la misión o de la campaña
    const o = g.warView && g.warView.o; if (o && o.msg && o.mn !== this.mn) { const n = this.mn === undefined ? 0 : Math.min(o.msg.length, Math.max(0, o.mn - this.mn)); this.mn = o.mn; for (const m of o.msg.slice(o.msg.length - n)) if (m.k !== 'info') this.add(m.k === 'mal' ? 'mal' : 'bien', null, null, m.t); }
  }
  get length() { let m = 0; for (const q of this.tr.values()) if (q.P.length) m = Math.max(m, q.P[q.P.length - 4]); for (const e of this.ev) m = Math.max(m, e.t); return m; }
}
// se queda con un punto de cada dos, salvo donde cambia de estado
const thin = (P) => { const L = []; for (let i = 0, k = 0; i < P.length; i += 4, k++) if (k % 2 === 0 || P[i + 3] !== P[i - 1] || i + 4 >= P.length) L.push(P[i], P[i + 1], P[i + 2], P[i + 3]); return L; };
// dónde estaba en un momento: [x, y, estado] o null si aún no había salido
export function at(q, t) { const P = q.P; if (!P.length || t < P[0]) return null; let a = 0, b = P.length / 4 - 1; while (a < b) { const m = (a + b + 1) >> 1; if (P[m * 4] <= t) a = m; else b = m - 1; } const i = a * 4, j = i + 4; if (j >= P.length || Math.hypot(P[j + 1] - P[i + 1], P[j + 2] - P[i + 2]) > 400) return [P[i + 1], P[i + 2], P[i + 3]]; const u = Math.max(0, Math.min(1, 1 - (P[j] - t) / Math.min(P[j] - P[i] || 1, 6))); return [P[i + 1] + (P[j + 1] - P[i + 1]) * u, P[i + 2] + (P[j + 2] - P[i + 2]) * u, P[i + 3]]; }
