// Carga y descarga del territorio alrededor de los jugadores. Cada jugador arrastra su propia zona de detalle; las que se
// solapan comparten trozos y las que no, no se conocen entre sí. Fuera de ellas:
//  · el terreno no está vacío: no se ve a través, no se pisa y una bala termina ahí (World.at() da -1);
//  · los personajes duermen: conservan todo su estado, y los que iban de camino siguen avanzando por la red de caminos;
//  · lo que se ha cambiado (puertas, cristales, objetos rotos, botín) queda apuntado y se repone al volver.
// El anfitrión carga la zona de todos y es quien crea a la milicia; un invitado carga solo la suya, con la misma semilla.
import { dark } from './power.js';
import { Actor } from './actors.js';
import { AI, Squad, alone } from './ai.js';
import { Emplacement } from './emplacements.js';
import { CH_M } from '../world/chunks.js';
import { sat } from './vehicles.js';
import { ahead } from './ranges.js';
import { genChunk } from '../world/territory.js';
import { thin, arm } from '../world/milicia.js';
import { S, RNG, srnd } from '../core/util.js';

// Alcances que tiene que cubrir la zona cargada en cualquier dirección: a pie se ve a 125 m y el sonido se propaga 95 m. Quien mira más
// lejos (visor, lanzacohetes, arma montada) tiene además cargado lo que hay hacia donde apunta (ranges.js).
export const R_IN = 128, R_OUT = 160, R_CAM = 88;
export class SyncGen { constructor(T, diff) { this.T = T; this.diff = diff; this.ms = []; } request(key, cb) { cb(this.now(key)); } now(key) { const t = performance.now(), p = genChunk(this.T, key, this.diff); this.ms.push(performance.now() - t); return p; } }

export class Stream {
  constructor(g, T, W, gen, o = {}) {
    this.g = g; this.T = T; this.W = W; this.gen = gen; this.rIn = o.rIn || R_IN; this.rOut = o.rOut || (this.rIn + R_OUT - R_IN); this.t = 0; this.wait = new Map(); this.ready = []; this.data = new Map(); this.done = new Set(); this.sleeping = []; this.open = false;
    this.glass = new Map(); this.kept = []; this.n = { in: 0, out: 0, ms: [], msOut: [], peak: 0 };
    for (const e of ['zprop', 'zpropGone', 'propBroken']) g.events.on(e, (p) => { if (p && p.type === 'foco' && this.open !== null) this.lights(); });
  }
  get auth() { return !this.g.net || this.g.net.isHost; }
  // puntos que necesitan detalle: los jugadores (en un invitado, solo él) y lo que enseña la cámara de esta máquina
  focus() {
    const g = this.g, L = []; for (const a of g.humans) if (!a.gone && a.alive && (this.auth || a === g.player.a)) { L.push([a.x, a.y, this.rIn]); ahead(g, a, L); } { const Z = g.zeus; if (this.auth && Z && Z.eye) L.push([Z.eye.x, Z.eye.y, this.rIn]); if (this.auth && Z && Z.body) L.push([Z.body.a2.x, Z.body.a2.y, this.rIn]); } // y alrededor de la cámara de Zeus y de quien esté llevando
    const v = g.viewer || (g.player && g.player.a); if (v && (!v.alive || v !== g.player.a || !this.auth)) L.push([v.x, v.y, this.rIn]); const f = g.player && g.player.a.field; if (f) L.push([(f[0] + f[2]) / 2, (f[1] + f[3]) / 2, R_CAM]); if (g.extraFocus) L.push(...g.extraFocus());
    // los compañeros que cumplen una orden lejos: su entorno es tan real como el del jugador
    if (this.auth) for (const m of g.squad) if (m.a.alive && m.friendly && alone(m) && L.every((q) => q[2] < R_CAM || Math.hypot(q[0] - m.a.x, q[1] - m.a.y) > q[2] - 60)) L.push([m.a.x, m.a.y, R_CAM]); return L;
  }
  near(L, extra) { const C = this.W.C, out = new Map(); for (const [x, y, r0] of L) { const r = r0 + extra, x0 = Math.max(0, Math.floor((x - r) / CH_M)), x1 = Math.min(C - 1, Math.floor((x + r) / CH_M)), y0 = Math.max(0, Math.floor((y - r) / CH_M)), y1 = Math.min(C - 1, Math.floor((y + r) / CH_M)); for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { const d = Math.hypot(Math.max(X * CH_M - x, 0, x - (X + 1) * CH_M), Math.max(Y * CH_M - y, 0, y - (Y + 1) * CH_M)); if (d <= r) { const k = Y * C + X, q = out.get(k); if (q === undefined || d < q) out.set(k, d); } } } return out; }
  // carga inmediata alrededor de un punto (arranque, o emergencia)
  prime(x, y, r = this.rIn) { for (const [k] of [...this.near([[x, y, r]], 0)].sort((a, b) => a[1] - b[1])) if (!this.W.slots.has(k)) this.install(this.gen.now(k)); }
  async primeAsync(x, y, step) { const L = [...this.near([[x, y, this.rIn]], 0)].sort((a, b) => a[1] - b[1]).filter(([k]) => !this.W.slots.has(k)); let n = 0; await Promise.all(L.map(([k]) => new Promise((ok) => this.gen.request(k, (p) => { this.install(p); step && step(++n / L.length); ok(); })))); }
  update(dt) {
    if (this.ready.length && (!this.g.frameN || this.fN !== this.g.frameN)) { this.fN = this.g.frameN; this.install(this.ready.shift()); return; } // como mucho un trozo por fotograma, aunque en él quepan varios pasos
    this.t -= dt; if (this.t > 0) return; this.t = 0.2; const L = this.focus(), want = this.near(L, 0), keep = this.near(L, this.rOut - this.rIn), W = this.W;
    for (const k of [...W.slots.keys()]) if (!keep.has(k)) { this.uninstall(k); break; }
    const miss = [...want].filter(([k]) => !W.slots.has(k) && !this.wait.has(k)).sort((a, b) => a[1] - b[1]);
    // si la generación no da abasto y alguien está a punto de pisar terreno sin cargar, se espera a tenerlo
    for (const [k, d] of want) if (d < 8 && !W.slots.has(k)) { this.wait.delete(k); this.install(this.gen.now(k)); }
    for (const [k] of miss.slice(0, 4)) if (!W.slots.has(k)) { this.wait.set(k, 1); this.gen.request(k, (p) => { if (this.wait.delete(k)) this.ready.push(p); }); }
    this.wake(); this.park();
  }
  install(p) {
    const W = this.W, g = this.g; if (W.slots.has(p.key)) return; const t0 = performance.now(); W.install(p);
    // reponer lo que se cambió la última vez
    for (const r of p.refs) { const q = g.refs.get(r.id); if (!q) g.refs.set(r.id, Object.assign(r, { n: 1 })); else q.n++; if (g.brokenIds.has(r.id)) g.clearProp(g.refs.get(r.id)); }
    for (const q of p.props) { const r = g.refs.get(q.id); if (r) r.view = q; q.broken = g.brokenIds.has(q.id); }
    for (const d of p.doors) g.doors.attach(d); const C = W.C, X = p.key % C, Y = (p.key / C) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const c of this.glass.get((Y + dy) * C + X + dx) || []) g.shatter(c);
    for (const b of g.breaches) if (b[0] > X * CH_M - 2 && b[0] < (X + 1) * CH_M + 2 && b[1] > Y * CH_M - 2 && b[1] < (Y + 1) * CH_M + 2) g.openBreach(b);
    W.buildNavEdge(p.key); for (const e of p.emplacements) if (!g.emp(e.id)) { const M = new Emplacement(g, e); M.key = p.key; g.emplacements.push(M); g.events.emit('emplacement', M); }
    this.data.set(p.key, { lights: p.lights, doors: p.doors.map((d) => d.id), refs: p.refs.map((r) => r.id), spawns: p.spawns }); this.lights(); g.events.emit('chunk', p, W); if (this.kept) this.kept.push({ key: p.key, emitters: p.emitters, props: p.props }); // hasta que haya sonido
    if (this.open) this.populate(p.key); this.n.in++; this.n.ms.push(performance.now() - t0); this.n.peak = Math.max(this.n.peak, W.slots.size);
  }
  uninstall(k) {
    const g = this.g, W = this.W, D = this.data.get(k), t0 = performance.now(); if (!D) return; this.data.delete(k); g.events.emit('chunkGone', k, W);
    for (const id of D.doors) g.doors.detach(id); for (const id of D.refs) { const r = g.refs.get(id); if (r && --r.n === 0) { if (r.hp0 !== undefined) g.propHp.set(id, r.hp); g.refs.delete(id); } }
    W.uninstall(k); this.lights(); for (const a of g.actors.slice()) if (a.ai && !a.human && !W.loadedAt(a.x, a.y)) this.sleep(a.ai); for (const M of g.emplacements) M.off = !W.loadedAt(M.x, M.y); this.n.out++; this.n.msOut.push(performance.now() - t0);
  }
  lights() { const L = []; for (const D of this.data.values()) for (const l of D.lights) if (l.fire || (l.night && this.g.night && !dark(this.g, l))) L.push(l); if (this.g.night && this.g.zeus) for (const p of this.g.zeus.props.values()) if (p.type === 'foco' && !p.broken && this.W.loadedAt(p.x, p.y)) L.push({ x: p.x + Math.cos(p.rot) * 0.4, y: p.y + Math.sin(p.rot) * 0.4, z: 4.2, r: 25, color: [0.86, 0.93, 1], int: 1.75, night: 1, kind: 'foco' }); this.g.lights = L; for (const M of this.g.emplacements) M.off = !this.W.loadedAt(M.x, M.y); }
  // ---------- milicia
  // a partir de aquí cada trozo nuevo trae a los suyos (la primera vez que se carga)
  begin() { this.open = true; this.W.coarse(); // el plano grueso de rutas, durante la carga y no en la primera búsqueda
    for (const k of [...this.W.slots.keys()].sort((a, b) => a - b)) this.populate(k); if (this.auth) { if (this.g.lib) this.g.lib.begin(); else { if (this.g.front) this.g.front.begin(); else this.patrols(); this.motorPool(); } } }
  populate(k) { if (!this.auth || this.done.has(k)) return; this.done.add(k); const D = this.data.get(k); if (this.g.lib) { this.g.lib.populate(k, D); return; } if (this.g.front) { this.g.front.populate(k, D.spawns); D.spawns = null; return; } for (const s of D.spawns) this.g.spawnHostile(s); D.spawns = null; const P = this.T.posts.find((p) => p.key === k); if (P && P.kind === 'control') this.crew(P); }
  // camioneta armada del puesto de control: un tirador arriba, y parada
  crew(P) { const g = this.g, c = Math.cos(P.dir), s = Math.sin(P.dir), v = this.park1('technical', [[14, 5.6], [-14, 5.6], [14, -5.6], [18, 6.5], [-18, -6.5]].map(([u, w]) => [P.x + u * c - w * s, P.y + u * s + w * c]), P.dir); if (!v) return; const ai = g.spawnHostile(arm([{ sq: 'Control ' + (P.id + 1), x: v.x, y: v.y, dir: v.h, wpn: 'akm', st: 'idle', role: 'gunner' }])[0]); g.vehicles.sit(v, 2, ai.a); }
  // deja un vehículo en el primer sitio donde quepa y, si se pide, con tantos metros libres por delante para salir
  park1(type, L, h, salida = 0) { const V = this.g.vehicles; for (const [x, y, k] of L) { const a = k ?? h, v = V.add({ type, x, y, h: a }), c = Math.cos(a), s = Math.sin(a); let ok = this.W.loadedAt(x, y) && !V.list.some((u) => u !== v && Math.hypot(u.x - x, u.y - y) < 4.4); for (let e = 0; ok && e <= salida; e += 0.5) if (V.probe(v, x + c * e, y + s * e, a).n || V.list.some((u) => u !== v && sat(Object.assign(Object.create(Object.getPrototypeOf(v)), v, { x: x + c * e, y: y + s * e }), u))) ok = false; if (ok) return v; V.drop(v); } return null; }
  // vehículos propios junto a la salida, en batería y de cara a la carretera: ninguno le corta el paso a otro
  motorPool() { const S0 = this.g.D.start, T = this.T, P = []; for (let u = 9; u < 70; u += 1) for (const k of [1, -1]) { const x0 = S0.x + Math.cos(S0.dir) * u, y0 = S0.y + Math.sin(S0.dir) * u, seg = T.road(x0, y0).seg; if (!seg) continue; const t = ((x0 - seg.ax) * (seg.bx - seg.ax) + (y0 - seg.ay) * (seg.by - seg.ay)) / seg.L ** 2, nx = -(seg.by - seg.ay) / seg.L * k, ny = (seg.bx - seg.ax) / seg.L * k, cx = seg.ax + (seg.bx - seg.ax) * t, cy = seg.ay + (seg.by - seg.ay) * t; P.push([cx + nx * 7.4, cy + ny * 7.4, Math.atan2(-ny, -nx)]); } const F = this.g.front; for (const [type, rec] of F ? F.pool() : ['humvee_gun', 'humvee_cargo', 'humvee_armor'].map((t) => [t])) { const v = this.park1(type, P, 0, 8); if (v && rec) F.bind(rec, v); } }
  // patrullas que recorren los caminos entre poblaciones. Nacen dormidas y entran en detalle cuando alguien se acerca
  patrols() {
    const g = this.g, T = this.T, n = Math.round(({ recluta: 2, veterano: 3, elite: 5 }[g.diff] ?? 3) * Math.max(1, (T.size / 1000) ** 2 * 0.8)), R = new RNG((T.seed ^ 0x77aa) >>> 0), P = T.sites; if (P.length < 2) return;
    for (let p = 0; p < n; p++) { const A = R.pick(P), O = P.filter((s) => s !== A).sort((a, b) => Math.hypot(a.r[0] - A.r[0], a.r[1] - A.r[1]) - Math.hypot(b.r[0] - A.r[0], b.r[1] - A.r[1])), B = O[Math.min(O.length - 1, R.int(0, 2))], r = T.route(A.e.x, A.e.y, B.w.x, B.w.y, 'wheels'); if (!r || r.length < 4) continue;
      const route = r.concat(r.slice(1, -1).reverse()), i0 = R.int(0, route.length - 1), sq = 'Patrulla ' + (p + 1), m = g.diff === 'elite' ? 3 : R.int(2, 3), L = []; for (let k = 0; k < m; k++) L.push({ sq, x: route[i0][0] - k * 1.3, y: route[i0][1] + (k % 2 ? 0.6 : -0.6), dir: 0, wpn: R.chance(0.65) ? 'akm' : 'ak74', st: 'patrol', route, pl: k, role: k === 0 ? 'leader' : undefined });
      for (const s of arm(L)) { const ai = g.spawnHostile(s, true); ai.ri = (i0 + 1) % route.length; } }
  }
  left() { let n = 0; for (const s of this.T.sites) for (let y = s.c[1]; y < s.c[3]; y++) for (let x = s.c[0]; x < s.c[2]; x++) if (!this.done.has(y * this.W.C + x)) n++; for (const p of this.T.posts) if (!this.done.has(p.key)) n++; return n; }
  // ---------- dormir y despertar
  sleep(ai) { const g = this.g, a = ai.a, i = g.actors.indexOf(a); if (i < 0) return; g.actors.splice(i, 1); const j = g.ai.indexOf(ai); if (j >= 0) g.ai.splice(j, 1); if (a.mount && !a.veh) { ai.wasOn = a.mount.id; a.mount.dismount(); } a.asleep = true; a._vis = false; a.vx = a.vy = 0; ai.path = null; ai.tgt = null; ai.visible = false; ai.slept = g.time; this.sleeping.push(ai); g.events.emit('sleep', a); }
  rouse(ai) {
    const g = this.g, a = ai.a, W = this.W, n = a.veh ? -1 : W.nearestNav(a.x, a.y, 24); if (n >= 0) { const [x, y] = W.navXY(n); if (Math.hypot(x - a.x, y - a.y) > 0.3 || !W.nav[W.navCell(a.x, a.y)]) { a.x = x; a.y = y; } } a.px = a.x; a.py = a.y; a.asleep = false;
    this.sleeping.splice(this.sleeping.indexOf(ai), 1); g.actors.push(a); if (a.alive) g.ai.push(ai); if (ai.wasOn !== undefined) { const M = g.emp(ai.wasOn); if (M && a.alive && M.free()) M.mount(a); ai.wasOn = undefined; }
    // lo que pasaba hace un buen rato ya no pasa
    if (a.alive && g.time - ai.slept > 40 && !ai.friendly && !ai.civ) { a.supp = 0; ai.squad.engaged = false; if (ai.state !== 'wounded') ai.set(ai.route ? 'patrol' : 'idle'); ai.know = null; }
    if (a.announced) g.events.emit('wake', a); else { a.announced = true; g.events.emit('spawn', a); }
  }
  wake() { if (!this.auth) return; for (const ai of this.sleeping.slice()) { const a = ai.a; if (ai.cmd || ai.held) continue; if (a.alive && !a.veh) this.travel(ai); if (this.W.loadedAt(a.x, a.y)) this.rouse(ai); } }
  // avance de un dormido: sin celdas, a paso constante por la red de caminos (0,2 s cada vez)
  travel(ai) {
    const a = ai.a, g = this.g; let v = 0, L = null; if (ai.friendly) { const O = ai.order; if (O.type === 'hold') return; const P = O.type === 'move' ? O : O.type === 'route' ? { x: O.pts[O.i][0], y: O.pts[O.i][1] } : ai.L || g.player.a; if (!ai.far || ai.fi >= ai.far.length || Math.hypot(P.x - ai.farX, P.y - ai.farY) > 25) { ai.far = this.T.route(a.x, a.y, P.x, P.y); ai.fi = 0; ai.farX = P.x; ai.farY = P.y; } L = ai.far; v = 3; }
    else if (ai.state === 'patrol' && ai.route) { if (ai.sp.pl > 0) { const M = ai.squad.members.find((m) => m.sp.pl === 0 && m.a.alive && m.a.asleep); if (M) { a.x = M.a.x - 1.3 * ai.sp.pl; a.y = M.a.y + (ai.sp.pl % 2 ? 0.6 : -0.6); ai.ri = M.ri; return; } } v = 1.15; }
    if (!v) return; let d = v * 0.2; while (d > 0) { const p = L ? L[ai.fi] : ai.route[ai.ri]; if (!p) return; const q = Math.hypot(p[0] - a.x, p[1] - a.y); if (q <= d) { a.x = p[0]; a.y = p[1]; d -= q; if (L) { if (++ai.fi >= L.length) return; } else ai.ri = (ai.ri + 1) % ai.route.length; if (q < 1e-6 && !L && ai.route.length < 2) return; } else { a.x += (p[0] - a.x) / q * d; a.y += (p[1] - a.y) / q * d; a.aim = Math.atan2(p[1] - a.y, p[0] - a.x); d = 0; } }
  }
  // quien camina hacia terreno sin cargar, lejos de todos, sale del detalle
  park() {
    if (!this.auth) return; const g = this.g, W = this.W; for (const ai of g.ai.slice()) { const a = ai.a; if (!W.loadedAt(a.x, a.y)) { this.sleep(ai); continue; } if (a.veh || ai.cmd || ai.friendly || !a.alive || ai.state !== 'patrol' || !ai.route || a._vis) continue; const L = ai.sp.pl > 0 ? ai.squad.members.find((m) => m.sp.pl === 0 && m.a.alive) : null, p = ai.route[ai.ri]; if ((L ? L.a.asleep : p && !W.loadedAt(p[0], p[1])) && g.humans.every((h) => !h.alive || Math.hypot(h.x - a.x, h.y - a.y) > 90)) this.sleep(ai); }
  }
}
export { thin, arm };
