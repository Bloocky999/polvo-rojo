// Camiones de suministro: una línea une un sector nuestro que da material con una base y va y viene sola con cuatro cajas. Lejos de los jugadores
// se calcula por la red de carreteras; al acercarse alguien es un camión de verdad con dos hombres. Cuanto más terreno enemigo cruza, más
// fácil es que lo paren: entonces se queda en la carretera con quien lo ha parado y hay unos minutos para sacarlo del apuro.
// Solo piensa en el anfitrión; se guarda en L.s.lines
import { dist, clamp, srnd as rnd } from '../core/util.js';
import { ctrl } from './line.js';
import { packCar } from './roll.js';
const PACE = 9, FAR = 90, LOADT = 25, HELP = 330; export const LINES = 3, TRUCK = [40, 0, 20], CAPA = 4;
const len = (R) => R.reduce((s, p, i) => (i ? s + dist(p[0], p[1], R[i - 1][0], R[i - 1][1]) : 0), 0);
const along = (R, d) => { for (let i = 1; i < R.length; i++) { const L = dist(R[i][0], R[i][1], R[i - 1][0], R[i - 1][1]); if (d <= L || i === R.length - 1) { const u = clamp(d / (L || 1), 0, 1); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * u, Math.atan2(R[i][1] - R[i - 1][1], R[i][0] - R[i - 1][0])]; } d -= L; } return [R[0][0], R[0][1], 0]; };
const back = (R, x, y) => { let b = [1e9, 0], s = 0; for (let i = 1; i < R.length; i++) { const L = dist(R[i][0], R[i][1], R[i - 1][0], R[i - 1][1]), n = Math.max(1, Math.ceil(L / 25)); for (let k = 0; k <= n; k++) { const u = k / n, d = dist(R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * u, x, y); if (d < b[0]) b = [d, s + L * u]; } s += L; } return b[1]; };
const KEY = 'g_haul', sum = (c) => c[0] + c[1] + c[2];
export class Hauls {
  constructor(L) { this.L = L; this.g = L.g; this.T = L.T; if (!L.s.lines) L.s.lines = []; this.X = new Map(); for (const l of L.s.lines) if (l.st === 'parado') { l.st = 'viene'; l.safe = 1; } }
  get list() { return this.L.s.lines; } x(l) { let x = this.X.get(l.id); if (!x) this.X.set(l.id, (x = {})); return x; } fob(id) { return this.L.s.fobs.find((f) => f.id === id) || null; }
  // la carretera de una línea, de la carga a la base
  way(l) { const x = this.x(l), f = this.fob(l.b), S = this.L.sec(l.a); if (!f) return null; if (x.R && x.fx === f.x) return x.R; const R = (this.T.route(S.x, S.y, f.x, f.y, 'wheels') || []).map((p) => [p[0], p[1]]); if (R.length < 2) return null; const e = R[R.length - 1]; if (dist(e[0], e[1], f.x, f.y) > 26) { const d = dist(e[0], e[1], f.x, f.y); R.push([f.x + (e[0] - f.x) / d * 24, f.y + (e[1] - f.y) / d * 24]); } x.R = R; x.fx = f.x; x.l = len(R); return R; }
  // qué parte del camino está en manos de la milicia, y por dónde lo pararían
  risk(l) { const R = this.way(l), x = this.x(l), src = this.L.src; if (!R || !src) return [0, 0]; let n = 0, r = 0, w = null; for (let d = 200; d < x.l - 200; d += 160) { const p = along(R, d), c = ctrl(src, p[0], p[1]); n++; if (c < 0.05) r++; if (!w || c < w[0]) w = [c, d]; } return [n ? r / n : 0, w ? w[1] : x.l / 2]; }
  // ---------------------------------------------------------------- pedir y quitar
  ask(m) {
    const L = this.L; if (m.k === 'x') { const l = this.list.find((q) => q.id === m.id); if (!l) return ''; if (l.st === 'parado') return 'Ahora no: lo tienen parado'; const x = this.x(l); if (x.w) this.fold(l, x); L.s.res[0] += 20; this.drop(l); return 'Camión retirado. Recuperáis 20 de suministros'; }
    const S = L.sec(m.id | 0), f = this.fob(m.to | 0) || L.s.fobs.slice().sort((a, b) => dist(a.x, a.y, S.x, S.y) - dist(b.x, b.y, S.x, S.y))[0]; if (!S || !L.mine(S.id) || !f) return ''; if (this.list.some((l) => l.a === S.id && l.b === f.id)) return 'Ya hay un camión en esa ruta'; if (this.list.length >= LINES) return `No hay más conductores: ${LINES} camiones como mucho`; if (!['fabrica', 'capital', 'base'].includes(S.t)) return `${S.n} no da material`; if (!L.can(TRUCK)) return `Falta material: cuesta ${L.pay(TRUCK)}`;
    const l = { id: L.s.nid++, a: S.id, b: f.id, st: 'carga', d: 0, t: 0, c: [0, 0, 0], n: 0 }; if (!this.way(l)) return 'Ninguna carretera une esos dos sitios'; L.take(TRUCK); this.list.push(l); L.push = 1; const r = this.risk(l)[0]; return `Camión de ${S.n} a ${f.n}${r > 0.25 ? '. Cruza terreno de la milicia: puede que lo paren' : ''}`;
  }
  drop(l) { const x9 = this.x(l); if (x9.H) this.L.roll.trim(x9.H, 0); x9.H = null; const i = this.list.indexOf(l); if (i >= 0) this.list.splice(i, 1); this.X.delete(l.id); this.L.push = 1; }
  at(l) { const x = this.x(l), R = this.way(l); if (x.v) return [x.v.x, x.v.y, x.v.h]; if (!R) return null; return along(R, clamp(l.d, 0, x.l)); }
  // ---------------------------------------------------------------- cada medio segundo
  update(dt) {
    const L = this.L; for (const l of this.list.slice()) {
      const S = L.sec(l.a), f = this.fob(l.b), x = this.x(l), R = this.way(l); if (!L.mine(S.id) || !f || !R) { L.say(`Se corta la línea de ${S.n}${f ? ` a ${f.n}` : ''}`, 'mal'); if (x.w) this.fold(l, x); this.drop(l); continue; } if (l.st === 'parado') { this.held(dt, l, x, S, f); continue; }
      if (!x.H && !x.w) x.H = L.roll.take('haul:' + l.id); if (x.w) { this.real(l, x, S, f); continue; }
      if (l.st === 'carga') { l.t += dt; const K = L.s.stock[S.id]; if (l.t < LOADT || !K || !sum(K)) continue; let r = CAPA; l.c = [0, 0, 0]; for (let i = 0; i < 3; i++) while (r > 0 && K[i] > 0) { K[i]--; l.c[i]++; r--; } l.st = 'viene'; l.t = 0; l.d = 0; const [p, d] = this.risk(l), on = L.s.gar.includes('s' + S.id) ? 0.7 : 1; l.trap = !l.safe && L.R() < clamp(0.03 + p * 0.75 + L.s.alert / 700, 0, 0.7) * on && x.l > 700 ? Math.round(d) : 0; l.safe = 0; L.push = 1; continue; }
      if (l.st === 'baja') { if (x.H) x.H.fix = 1; x.cs = null; l.t += dt; if (l.t > 18) { l.st = 'va'; l.t = 0; } continue; }
      const p = along(R, l.d); L.roll.carry(x.H, p[0], p[1]); if (L.vis(p[0], p[1]) < 0 && L.near(p[0], p[1]) > 60 && l.d > 30 && l.d < x.l - 30 && this.g.world.loadedAt(p[0], p[1])) { this.spawn(l, x, p, f, S); continue; }
      l.d += PACE * dt * (l.st === 'viene' ? 1 : -1); if (l.st === 'viene' && l.trap && l.d >= l.trap) { if (L.near(p[0], p[1]) > 260) { this.stop(l, x, p, S, f); continue; } l.trap = 0; } if (l.st === 'viene' && l.d >= x.l) this.unload(l, f); else if (l.st === 'va' && l.d <= 0) { l.d = 0; l.st = 'carga'; l.t = 0; }
    }
  }
  unload(l, f) { const L = this.L; l.d = this.x(l).l; l.c.forEach((n, i) => (L.s.res[i] += n * 50)); l.n += sum(l.c); L.say(`Llega el camión a ${f.n}: ${l.c.map((n, i) => (n ? `${n * 50} de ${['suministros', 'munición', 'combustible'][i]}` : '')).filter(Boolean).join(', ')}`, 'ok'); l.c = [0, 0, 0]; l.st = 'baja'; l.t = 0; L.push = 1; }
  // ---------------------------------------------------------------- de cerca, de verdad
  spawn(l, x, p, f, S) { const L = this.L, R = x.R, to = l.st === 'viene' ? R[R.length - 1] : R[0], o = { k: KEY, tx: to[0], ty: to[1], x: p[0], y: p[1], dir: l.st === 'viene' ? p[2] : p[2] + Math.PI, t: this.g.time, wp: 'move', keep: 1, ally: 1, H: x.H, car: x.cs, made: (w) => { x.H = null; x.G = w.G; x.v = w.G.cars[0]; if (x.v) { x.v.dlv = 1; x.v.crates = null; } for (const a of w.G.ais) a.a.dlv = 1; } }; void f; void S; x.w = o; x.t0 = this.g.time; L.waves.push(o); }
  real(l, x, S, f) {
    const L = this.L, w = x.w, v = x.v; if (!x.G) { if (w.over || this.g.time - x.t0 > 40) { w.over = 1; x.w = null; l.d += l.st === 'viene' ? 60 : -60; } return; }
    if (!v || v.dead || v.over || !x.G.up.length) { L.say(`Hemos perdido el camión de ${S.n}${sum(l.c) ? ` con ${sum(l.c)} cajas` : ''}`, 'mal'); w.over = 1; if (v) v.dlv = 0; this.drop(l); return; } const R = x.R, e = l.st === 'viene' ? R[R.length - 1] : R[0], d = dist(v.x, v.y, e[0], e[1]);
    if (d < 30 || (d < 60 && v.speed < 0.6 && !v.pilot)) { this.fold(l, x); if (l.st === 'viene') { l.d = x.l; this.unload(l, f); } else { l.d = 0; l.st = 'carga'; l.t = 0; } return; } if (L.vis(v.x, v.y) > FAR) this.fold(l, x);
  }
  fold(l, x) { const L = this.L; if (x.v) { l.d = back(x.R, x.v.x, x.v.y); x.v.dlv = 0; } if (x.w) { if (x.w.G) { x.H = L.roll.stow(x.w.G); if (x.v) { x.cs = packCar(x.v); this.g.zeus.del({ k: 'v', id: x.v.id }); } } else x.H = x.w.H || x.H; x.w.over = 1; } x.w = x.G = x.v = null; }
  // ---------------------------------------------------------------- lo han parado
  stop(l, x, p, S, f) { const L = this.L; l.st = 'parado'; l.trap = 0; l.t = HELP; l.x = Math.round(p[0]); l.y = Math.round(p[1]); x.h = p[2]; x.foe = null; L.push = 1; L.say(`Han parado el camión de ${S.n} a ${f.n}${L.where(p[0], p[1])}. Lleva ${sum(l.c)} cajas: tenéis unos ${Math.round(HELP / 60)} min`, 'mal'); }
  held(dt, l, x, S, f) {
    const L = this.L, g = this.g, Z = g.zeus, d = L.near(l.x, l.y), go = (t) => { l.st = 'viene'; l.d = back(this.way(l), l.x, l.y); l.t = 0; if (x.car) { const v = x.car; if (!v.seats.some((o) => o && o.human)) Z.del({ k: 'v', id: v.id }); } x.car = x.foe = null; L.say(t, 'ok'); L.push = 1; };
    if (!x.foe) x.foe = L.roll.take('stop:' + l.id); if (!x.foe) { l.t -= dt; if (d < 250 && g.world.loadedAt(l.x, l.y)) { const v = Z.vehicle('truck', l.x, l.y, x.h || 0), G = Z.squad(L.s.alert > 55 ? 'c_aslt' : 'c_cell', l.x + 7, l.y + 6, 0); if (G && G.order) { G.order({ k: 'defend', x: l.x, y: l.y }); x.foe = G; x.car = v; if (v) v.dlv = 1; } } else if (l.t <= 0) { const us = L.co && L.co.view().some((c) => c.men > 3 && dist(c.x, c.y, l.x, l.y) < 1100); if (us && L.R() < 0.7) { go(`Una compañía ha llegado a tiempo: el camión de ${S.n} sigue hacia ${f.n}`); return; } L.say(`El camión de ${S.n} se ha perdido con toda la carga`, 'mal'); L.alarm(2); this.drop(l); } return; }
    if (x.car && (x.car.dead || x.car.over)) { x.car.dlv = 0; L.say(`El camión de ${S.n} ha quedado destruido`, 'mal'); this.drop(l); return; } if (!x.foe.up.length) { L.s.intel += 2; L.earn(); go(`El camión de ${S.n} está a salvo y sigue hacia ${f.n}`); }
    else if (d > 900) { l.t -= dt * 2; if (l.t <= 0) { if (x.car) { x.car.dlv = 0; Z.del({ k: 'v', id: x.car.id }); } L.say(`El camión de ${S.n} se ha perdido con toda la carga`, 'mal'); this.drop(l); } }
  }
  goals() { return this.list.filter((l) => l.st === 'parado').map((l) => ({ k: 'free', t: `Salvar el camión de ${this.L.sec(l.a).n}: ${Math.max(1, Math.ceil(l.t / 60))} min`, n: 'Camión', s: 0, x: l.x, y: l.y, p: 0 })); }
  view() { return this.list.map((l) => { const p = l.st === 'parado' ? [l.x, l.y] : this.at(l) || [0, 0], x = this.x(l); return { id: l.id, a: l.a, b: l.b, st: l.st, x: Math.round(p[0]), y: Math.round(p[1]), c: sum(l.c), n: l.n, r: +this.risk(l)[0].toFixed(2), t: l.st === 'parado' ? Math.round(l.t) : 0, R: x.R ? x.R.filter((_, i) => i % 3 === 0 || i === x.R.length - 1).map((q) => [Math.round(q[0]), Math.round(q[1])]) : [] }; }); }
  pack() { return this.list.map((l) => { const x = this.x(l), d = x.v ? back(x.R, x.v.x, x.v.y) : l.d; return Object.assign({}, l, { d: Math.round(d), t: Math.round(l.t) }); }); }
}
