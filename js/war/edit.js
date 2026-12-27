// Lo que Zeus cambia de la guerra desde el mapa (ui/zeusMap.js): de quién es cada sitio, cuánta milicia y qué vehículos tiene, qué piensa la gente, los
// barrios y el polvorín de cada capital, las bases, las posiciones sueltas y el territorio pintado a mano. Cambia los mismos datos que mueve la
// partida, así que se guarda con ella; lo que ya está cargado (soldados, vehículos, objetos) se rehace al momento. Solo en el anfitrión.
import { dist, clamp } from '../core/util.js';
import { CH_M } from '../world/chunks.js';
import { ZC, ZN, paintOf, packPaint } from './line.js';
const inr = (r, m, x, y) => x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m, copy = (v) => JSON.parse(JSON.stringify(v)), KEYS = ['own', 'str', 'op', 'stock', 'caps', 'gone', 'gar', 'res', 'armd'], ONE = ['zt', 'fr', 'intel', 'alert', 'rep'];
const LOOT = { capital: [2, 1, 1], base: [1, 3, 1], fabrica: [1, 0, 1] };
export class WarEdit {
  constructor(L) { this.L = L; this.g = L.g; this.T = L.T; this.past = []; }
  done() { this.L.push = 1; this.L.save?.(); }
  // ---------------------------------------------------------------- deshacer: una foto de los datos antes de cada cambio
  snap() { const s = this.L.s, o = { fobs: s.fobs.map((f) => ({ id: f.id, x: f.x, y: f.y, a: f.a, n: f.n })), pool: this.L.pool.all.map((q) => [q.id, q.t, q.s]) }; for (const k of KEYS) o[k] = copy(s[k]); for (const k of ONE) o[k] = s[k]; return o; }
  mark() { this.past.push(this.snap()); if (this.past.length > 30) this.past.shift(); }
  undo() {
    const o = this.past.pop(), L = this.L, s = L.s, P = L.pool; if (!o) return false; const now = this.snap(), dif = (k, id) => JSON.stringify(o[k][id]) !== JSON.stringify(now[k][id]), bars = (q) => JSON.stringify(q && q.own), dep = (q) => JSON.stringify(q && [q.dep, q.depd]);
    const G0 = new Set(o.gone), G1 = new Set(now.gone), G = this.T.posts.filter((p) => G0.has(p.id) !== G1.has(p.id)), C = this.T.secs.filter((S) => !!o.own[S.id] !== !!now.own[S.id] || dif('str', S.id) || bars(o.caps[S.id]) !== bars(now.caps[S.id]) || G.some((p) => p.sec === S.id)), D = this.T.secs.filter((S) => S.t === 'capital' && dep(o.caps[S.id]) !== dep(now.caps[S.id]));
    for (const k of KEYS) s[k] = o[k]; for (const k of ONE) s[k] = o[k]; L.cap.fk = 0; for (const S of C) this.redo(S.id); for (const p of G) if (!p.sec) this.repost(p); for (const S of D) this.nodep(S.id);
    for (const f of s.fobs.slice()) if (!o.fobs.some((q) => q.id === f.id)) this.dropFob(f); for (const q of o.fobs) { const f = s.fobs.find((k) => k.id === q.id); if (!f) { const n = Object.assign({}, q); s.fobs.push(n); L.raise(n); } else if (f.x !== q.x || f.y !== q.y) this.shift(f, q.x, q.y); }
    const W = new Map(o.pool.map((q) => [q[0], q])); for (const q of P.all.slice()) { const w = W.get(q.id); if (!w) this.scrap(q); else if (q.s !== w[2]) { q.s = w[2]; delete q.x; } W.delete(q.id); } for (const [id, t, S] of W.values()) P.all.push({ id, t, s: S, o: 0 }); this.done(); return true;
  }
  // ---------------------------------------------------------------- la gente que hay de verdad en un sector (o en una parte de él, r)
  seen(x, y, m) { return this.L.humans.some((h) => { const d = dist(h.x, h.y, x, y); return d < 40 || (d < m && this.g.world.los(h.x, h.y, 1.7, x, y, 1.5)); }); }
  // quita a uno. Si el sitio pasa a ser nuestro y un jugador lo tiene delante, sale corriendo en vez de esfumarse
  bye(q, run) { const a = q.a, v = a.veh; if (!a.alive || a.gone) return; if (run && !v && !a.mount && !a.downed && !a.asleep && q.set && this.seen(a.x, a.y, 130)) { q.know = null; q.sec = 0; q.set('flee'); return; } this.g.zeus.gone(a); if (v && (v.fixed || v.type === 'technical') && !v.pool && !v.seats.some((o) => o && o.alive)) this.g.zeus.del({ k: 'v', id: v.id }); }
  out(id, r) {
    const L = this.L, M = L.men.get(id), mine = L.mine(id), A = new Set(M ? M.L : []); for (const q of this.g.hostiles) if (q.sec === id && !q.wave) A.add(q); for (const q of A) if (!r || inr(r, 3, q.a.x, q.a.y)) this.bye(q, mine);
    if (r && M) { M.L = M.L.filter((q) => q.a.alive && !q.a.gone && q.sec === id); M.n = M.L.filter((q) => q.pst < 0).length; } else L.men.delete(id); if (!r) for (const p of this.T.secs[id - 1].posts) L.posts.delete(p.id);
  }
  // trozos del mapa de un sector
  keys(S, r) { const C = this.T.C, K = new Set(); for (const q of S.sites) for (let y = q.c[1]; y < q.c[3]; y++) for (let x = q.c[0]; x < q.c[2]; x++) if (!r || inr(r, 1, (x + 0.5) * CH_M, (y + 0.5) * CH_M)) K.add(y * C + x); if (!r) for (const p of S.posts) K.add(p.key); return K; }
  // vuelve a poblar: lo que no está cargado, cuando se cargue; lo que sí, ya, menos donde lo viera aparecer un jugador
  fill(k) {
    const g = this.g, st = g.stream, L = this.L; st.done.delete(k); if (!st.open || !g.world.slots.has(k)) return; st.done.add(k); const W = st.gen.now(k).spawns.filter((q) => !this.seen(q.x, q.y, 110)); for (const n of new Set(W.map((q) => q.sq))) { const S = g.squads[n]; if (S && !S.members.some((m) => m.a.alive)) delete g.squads[n]; } L.populate(k, { spawns: W });
  }
  redo(id, r) { const S = this.L.sec(id); this.out(id, r); this.L.hold.delete(id); if (!this.L.mine(id)) for (const k of this.keys(S, r)) this.fill(k); }
  // ---------------------------------------------------------------- sectores
  side(id, to) {
    const L = this.L, s = L.s, S = L.sec(id), P = L.pool; if (!S || (to === 0) === L.mine(id)) return false; s.atk = s.atk.filter((q) => q.f || q.id !== id); if (!s.kn.includes(id)) s.kn.push(id); const cap = S.t === 'capital', q = cap && L.cap.st(id);
    if (!to) { s.own[id] = 1; if (LOOT[S.t] && !s.stock[id]) s.stock[id] = LOOT[S.t].slice(); if (cap) { q.own = [1, 1, 1, 1]; q.ph = 4; } }
    else {
      delete s.own[id]; delete s.stock[id]; s.str[id] = 1; this.ungar('s' + id); s.armd = s.armd.filter((k) => k !== id); s.gone = s.gone.filter((k) => !S.posts.some((p) => p.id === k)); if (cap) { delete s.caps[id]; L.cap.X.delete(id); Object.assign(L.cap.st(id), { dep: q.dep, depd: q.depd }); }
      if (!P.all.some((k) => k.s === id)) for (const t of P.stock(S)) this.add(t, id);
    }
    this.redo(id); L.cool.delete(id); L.push = 1; return true;
  }
  people(id, v) { this.L.s.str[id] = clamp(+v.toFixed(2), 0.05, 1.5); this.redo(id); }
  mood(id, v) { const L = this.L; L.s.op[id] = 0; const b = L.op(id); L.s.op[id] = +clamp(v - b, -0.75, 0.75).toFixed(3); L.s.why[id] = ''; }
  crate(id, i, d) { const K = this.L.s.stock[id] || (this.L.s.stock[id] = [0, 0, 0]); K[i] = clamp(K[i] + d, 0, 12); }
  // ---------------------------------------------------------------- vehículos que guarda un sector de la milicia
  cars(id, t) { return this.L.pool.all.filter((q) => q.s === id && q.t === t); }
  add(t, id) { const A = this.L.pool.all; A.push({ id: 1 + A.reduce((m, q) => Math.max(m, q.id), 0), t, s: id, o: 0 }); }
  scrap(q) { const P = this.L.pool, v = P.live.get(q.id); P.lost(q); if (v && !v.seats.some((o) => o && o.alive)) this.g.zeus.del({ k: 'v', id: v.id }); }
  car(id, t, d) { if (d > 0) { if (this.L.pool.all.filter((q) => q.s === id).length < 8) this.add(t, id); return; } const C = this.cars(id, t), q = C.find((k) => !k.o) || C[0]; if (q) this.scrap(q); }
  // ---------------------------------------------------------------- capitales
  bar(id, i, to) {
    const L = this.L, S = L.sec(id), b = L.cap.bars(S)[i]; let q = L.cap.st(id); if (!b) return false; const mine = L.mine(id); if (mine && to) { this.side(id, 1); q = L.cap.st(id); q.own = [1, 1, 1, 1]; } else if (mine || !!q.own[i] === !to) return false; q.own[i] = to ? 0 : 1; if (q.own.every((v) => v)) return this.side(id, 0);
    if (q.ph > 1) q.ph = 1; const x = L.cap.x(id); for (const k of ['p', 'bad', 'n0']) x[k][i] = 0; this.redo(id, mine ? null : b.r); L.push = 1; return true;
  }
  chief(id, v) { this.L.cap.st(id).chief = v; }
  front(id) { const L = this.L, S = L.sec(id); if (L.mine(id) || L.s.fr === id) return; L.s.fr = id; L.cap.arrive(S); }
  // el polvorín: lo que hubiera montado se recoge; al acercarse alguien se monta donde diga ahora
  nodep(id) { const x = this.L.cap.x(id), Z = this.g.zeus; for (const G of x.dg || []) for (const q of G.ais.slice()) this.bye(q); if (x.dep && Z.props.get(x.dep)) Z.del({ k: 'p', id: x.dep }); x.dep = 0; x.dg = null; }
  depot(id, x, y) { const L = this.L, S = L.sec(id), p = this.flat(x, y); if (!p) return 'Ahí no cabe: hay agua, roca o edificios'; this.nodep(id); L.cap.depot(S, L.cap.st(id)); L.cap.st(id).dep = p; return ''; }
  blow(id, up) { const q = this.L.cap.st(id), x = this.L.cap.x(id); if (up) { this.nodep(id); q.depd = 0; return; } q.depd = 1; if (x.dep && this.g.zeus.props.get(x.dep)) this.g.zeus.kill({ k: 'p', id: x.dep }); x.dep = 0; x.dg = null; }
  // sitio despejado a un paso de donde se pide
  flat(x, y) { const T = this.T; for (let k = 0; k < 60; k++) { const a = k * 2.4, r = Math.sqrt(k) * 9, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (X > 40 && Y > 40 && X < T.size - 40 && Y < T.size - 40 && T.wadiD(X, Y) > 8 && !(T.rock(X, Y) > 0) && !T.siteAt(X, Y)) return [Math.round(X), Math.round(Y)]; } return null; }
  // ---------------------------------------------------------------- bases avanzadas
  ground(x, y, not) { const L = this.L; if (L.s.fobs.some((f) => f !== not && dist(f.x, f.y, x, y) < 260)) return ['Hay otra base al lado']; const p = L.bad(x, y) ? L.site(x, y, 90) : [Math.round(x), Math.round(y)]; return p ? ['', p] : [`${L.bad(x, y)}. Prueba un poco más allá`]; }
  fob(x, y) { const [no, p] = this.ground(x, y); if (no) return no; const f = this.L.found(p[0], p[1]); return f ? '' : 'No caben más bases'; }
  unprop(f) { for (const id of f.props || []) this.g.zeus.del({ k: 'p', id }); f.props = []; }
  shift(f, x, y) { this.unprop(f); f.x = x; f.y = y; const G = this.L.gr && this.L.gr.get('f' + f.id); if (G) { this.L.roll.stow(G); this.L.roll.ground(G, x, y, 10); } this.L.raise(f); } // la guarnición se muda con la base
  move(id, x, y) { const f = this.L.s.fobs.find((q) => q.id === id), [no, p] = f ? this.ground(x, y, f) : ['']; if (no || !p) return no; this.shift(f, p[0], p[1]); return ''; }
  dropFob(f) { const s = this.L.s; this.unprop(f); this.ungar('f' + f.id); s.atk = s.atk.filter((q) => !q.f || q.id !== f.id); s.fobs.splice(s.fobs.indexOf(f), 1); }
  raze(id) { const s = this.L.s, f = s.fobs.find((q) => q.id === id); if (!f) return ''; if (s.fobs.length < 2) return 'Es la única que queda: los jugadores no tendrían dónde volver'; this.dropFob(f); return ''; }
  ungar(k) { const L = this.L, G = L.gr && L.gr.get(k); L.s.gar = L.s.gar.filter((q) => q !== k); if (G) { for (const q of G.ais.slice()) this.g.zeus.gone(q.a); L.gr.delete(k); } }
  gar(k) { if (this.L.s.gar.includes(k)) this.ungar(k); else this.L.s.gar.push(k); }
  // ---------------------------------------------------------------- posiciones: trincheras, nidos, fosos…
  post(id, on) { const s = this.L.s, p = this.T.posts.find((q) => q.id === id); if (!p || s.gone.includes(id) === !on) return false; if (on) s.gone = s.gone.filter((k) => k !== id); else s.gone.push(id); this.repost(p); this.L.push = 1; return true; }
  repost(p) { const L = this.L; for (const q of [...this.g.hostiles, ...this.g.stream.sleeping]) if (q.pst === p.id) this.bye(q); L.posts.delete(p.id); if (!L.s.gone.includes(p.id) && !(p.sec && L.mine(p.sec))) this.fill(p.key); }
  // ---------------------------------------------------------------- territorio a pincel. to: 1 nuestro, -1 de la milicia, 0 como estaba. Los sitios que toca cambian de manos
  paint(x, y, r, to) {
    const L = this.L, F = paintOf(L.s.zt).slice(), d = Math.max(r, ZC * 0.72); let n = 0; for (let j = Math.max(0, Math.floor((y - d) / ZC)); j <= Math.min(ZN - 1, Math.floor((y + d) / ZC)); j++) for (let i = Math.max(0, Math.floor((x - d) / ZC)); i <= Math.min(ZN - 1, Math.floor((x + d) / ZC)); i++) { const k = j * ZN + i; if (dist((i + 0.5) * ZC, (j + 0.5) * ZC, x, y) <= d && F[k] !== to) { F[k] = to; n++; } } if (n) { L.s.zt = packPaint(F); L.push = 1; } if (!to) return;
    for (const S of this.T.secs) { if (!inr(S.r, r, x, y)) continue; if (S.t === 'capital') L.cap.bars(S).forEach((b, i) => { if (inr(b.r, 0, x, y) || dist(b.x, b.y, x, y) < r) this.bar(S.id, i, to > 0 ? 0 : 1); }); else if (inr(S.r, 0, x, y) || dist(S.x, S.y, x, y) < r) this.side(S.id, to > 0 ? 0 : 1); }
    for (const p of this.T.posts) if (!p.sec && dist(p.x, p.y, x, y) < r) this.post(p.id, to < 0);
  }
  // la guerra sigue su curso: lo pintado cede donde un bando gana terreno de verdad
  yield(x, y, r, side) { const L = this.L, F0 = paintOf(L.s.zt); let F = null; const d = r + ZC * 0.5; for (let j = Math.max(0, Math.floor((y - d) / ZC)); j <= Math.min(ZN - 1, Math.floor((y + d) / ZC)); j++) for (let i = Math.max(0, Math.floor((x - d) / ZC)); i <= Math.min(ZN - 1, Math.floor((x + d) / ZC)); i++) { const k = j * ZN + i; if (F0[k] === -side && dist((i + 0.5) * ZC, (j + 0.5) * ZC, x, y) <= d) { F = F || F0.slice(); F[k] = 0; } } if (F) L.s.zt = packPaint(F); }
  // ---------------------------------------------------------------- que la milicia vaya a por algo nuestro. Sale de sitios suyos, por la carretera
  attack(f, id) {
    const L = this.L, s = L.s, Q = L.target({ f, id }); if (!Q || (!f && !L.mine(id))) return ''; if (s.atk.some((a) => a.id === id && !!a.f === !!f && a.st)) return 'Ya van hacia allí'; s.atk = s.atk.filter((a) => a.id !== id || !!a.f !== !!f); const a = { id, f: f ? 1 : 0, at: Math.floor(s.t) - 1, st: 0 }; s.atk.push(a); L.assaults(); const W = L.waves.filter((w) => w.atk === a); if (!W.length) return 'La milicia no tiene a nadie cerca con quien atacar'; const S = L.sec(W[0].src); return `${W.length === 1 ? 'Sale un grupo' : `Salen ${W.length} grupos`}${S ? ` de ${S.n}` : ''} hacia ${Q.n}`;
  }
}
