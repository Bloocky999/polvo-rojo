// Ametralladoras en trípode que un jugador puede usar, recoger, llevar a cuestas y volver a montar: la M2 (38 kg más el trípode) y la M240B.
// Montadas son un Emplacement normal (sim/emplacements.js), así que la IA también puede servirlas; a cuestas, van en a.carry = { trip, kind, id,
// gun }, con sus cintas y su calor. Se montan en el suelo o sobre algo bajo (sacos, un murete). El anfitrión manda; los invitados piden.
import { dist } from '../core/util.js';
import { makeGun } from './weapons.js';
import { Emplacement, EMPK } from './emplacements.js';
const HOLD = 0.55, ID0 = 45000, TIME = { m2t: 4.2, m240: 2.6 }, SLOW = { m2t: 0.5, m240: 0.7 };
export class Tripods {
  constructor(g) { this.g = g; g.trips = this; this.nid = ID0; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  get list() { return this.g.emplacements.filter((M) => M.port && !M.zeus); }
  // al desplegar, una de cada junto a la salida
  setup() {
    const g = this.g, st = g.D.start, T = g.terr, used = g.fires.tubes.map((M) => [M.x, M.y]); for (const kind of ['m2t', 'm240']) { const ok = (x, y) => used.every((p) => dist(p[0], p[1], x, y) > 2.4) && (!T || T.road(x, y).d > 1), p = g.fires.spot(st.x, st.y, 3.5, 18, ok); if (p) { used.push(p); this.add({ kind, x: p[0], y: p[1], dir: st.dir }); } }
  }
  add(o) { const g = this.g, M = new Emplacement(g, { id: o.id || this.nid++, kind: o.kind, x: o.x, y: o.y, z: o.z || undefined, dir: o.dir, arc: [-1.2, 1.2] }); this.nid = Math.max(this.nid, M.id + 1); if (o.gun) { M.gun = o.gun; M.w = o.gun.w; } M.off = !g.world.loadedAt(M.x, M.y); g.emplacements.push(M); g.events.emit('emplacement', M); return M; }
  remove(M) { const g = this.g, i = g.emplacements.indexOf(M); if (M.user) M.dismount(); if (i >= 0) g.emplacements.splice(i, 1); g.events.emit('emplacementGone', M); }
  // ---------------------------------------------------------------- recoger
  can(a, M) { return !!M && M.port && M.free() && a.alive && !a.downed && !a.veh && !a.trans && !a.mount && !a.carry && !a.mort && dist(a.x, a.y, M.x, M.y) < 2.2; }
  pack(a, M) { if (!this.can(a, M) || a.busy) return false; a.startAct('mortar', TIME[M.kind], { pack: 1, trip: M.kind, x: M.x, y: M.y, done: () => { if (!this.auth) this.g.net.toHost({ t: 'treq', a: 'pack', id: M.id, by: a.id }); else this.packed(a, M); } }); return true; }
  packed(a, M) { if (!this.can(a, M) || !this.g.emplacements.includes(M)) return false; const c = { trip: 1, kind: M.kind, id: M.zeus ? this.nid++ : M.id, gun: M.gun, slow: SLOW[M.kind] }; if (M.zeus) this.g.zeus.del({ k: 'e', id: M.id }); else this.remove(M); c.gun.reload = -1; a.carry = c; this.g.audio?.foley('gear', a.x, a.y, 1); this.sync(); return true; }
  carryOf(kind, gun) { gun.reload = -1; return { trip: 1, kind, id: this.nid++, gun, slow: SLOW[kind] }; }
  // ---------------------------------------------------------------- montar
  // dónde quedaría: delante, en el suelo, o encima de algo bajo y llano. Devuelve [x, y, z] o por qué no
  place(a, X, Y) {
    if (X !== undefined) return this.fit(X, Y); const c = Math.cos(a.aim), s = Math.sin(a.aim); for (const t of [0.7, 0.6, 0.8, 0.9, 1, 1.1]) { const p = this.fit(a.x + c * t, a.y + s * t); if (p[2] > 0 && typeof p !== 'string') return p; } return this.fit(a.x + c * 0.8, a.y + s * 0.8); // si hay algo bajo delante, encima
  }
  // alturas de lo que hay alrededor de un punto: [la más baja, la más alta], o null si falta techo o no está cargado
  level(x, y, r) { const W = this.g.world; let lo = 9, hi = 0; for (let k = 0; k < 9; k++) { const t = k * Math.PI / 4, q = k ? r : 0, i = W.idx(x + Math.cos(t) * q, y + Math.sin(t) * q); if (i < 0) return null; const gap = W.hi[i] > W.lo[i], h = gap ? (W.lo[i] < 0.05 ? 0 : W.lo[i]) : W.top[i]; if ((gap ? W.hi[i] : 9) < h + 0.7) return null; lo = Math.min(lo, h); hi = Math.max(hi, h); } return [lo, hi]; }
  fit(x, y) {
    const A = this.level(x, y, 0.26); if (!A) return 'No hay altura para montarla'; if (this.g.emplacements.some((M) => !M.v && dist(M.x, M.y, x, y) < 0.9) || this.g.vehicles.list.some((v) => { const [lx, ly] = v.toLocal(x, y); return Math.abs(lx) < v.def.L / 2 + 0.2 && Math.abs(ly) < v.def.W / 2 + 0.2; })) return 'No hay sitio para el trípode'; if (A[1] < 0.28) return [x, y, 0];
    const B = this.level(x, y, 0.13); if (B && B[1] - B[0] < 0.16 && B[0] > 0.45 && A[1] < 1.2) return [x, y, +(B[1] + 0.3).toFixed(2)]; return A[1] >= 1.2 ? 'Está demasiado alto para el trípode' : 'El suelo no está llano';
  }
  unpack(a) {
    const c = a.carry; if (!c || !c.trip || a.busy || a.veh) return 'No se puede montar aquí'; const p = this.place(a); if (typeof p === 'string') return p; const dir = a.aim;
    a.startAct('mortar', TIME[c.kind], { pack: 1, trip: c.kind, x: p[0], y: p[1], done: () => { if (!this.auth) this.g.net.toHost({ t: 'treq', a: 'set', x: +p[0].toFixed(2), y: +p[1].toFixed(2), dir: +dir.toFixed(3), by: a.id }); else this.placed(a, p[0], p[1], dir); } }); return '';
  }
  placed(a, x, y, dir) { const c = a.carry; if (!c || !c.trip) return false; const p = this.place(a, x, y); if (typeof p === 'string') return false; a.carry = null; this.add({ kind: c.kind, id: c.id, x, y, z: p[2], dir, gun: c.gun }); this.g.audio?.foley('weapondrop', x, y, 1); this.g.noise(x, y, 14, 'impact', a); this.sync(); return true; }
  // ---------------------------------------------------------------- paso y mandos
  update() {
    if (!this.auth) return; const g = this.g; for (const a of g.humans) { const c = a.carry; if (!c || !c.trip || (a.alive && !a.gone)) continue; a.carry = null; let p = null; for (let k = 0; k < 24 && !p; k++) { const q = this.place(a, a.x + Math.cos(k * 2.4) * (0.5 + k * 0.12), a.y + Math.sin(k * 2.4) * (0.5 + k * 0.12)); if (typeof q !== 'string' && !q[2]) p = q; } this.add({ kind: c.kind, id: c.id, x: p ? p[0] : a.x, y: p ? p[1] : a.y, dir: a.aim, gun: c.gun }); this.sync(); }
    if (g.net) for (const M of g.emplacements) if (M.port) { const u = M.user ? M.user.id : 0; if (M._u && !u) this.sync(); M._u = u; } // al dejarla, todos saben cuántas cintas quedan
  }
  // junto a una: F la usa, mantenida la recoge. Con ella a cuestas, mantener F la monta. Devuelve true si se ocupa de la tecla
  handle(pc, dt, inp) {
    const a = pc.a, g = this.g, c = a.carry && a.carry.trip ? a.carry : null, M = !a.carry && pc.emp && pc.emp.port ? pc.emp : null; if (a.act && a.act.type === 'mortar') return false; const ok = (c && !pc.door) || (M && (!pc.door || dist(pc.door.cx, pc.door.cy, a.x, a.y) > dist(M.x, M.y, a.x, a.y))); if (!ok || inp.locked) { pc.gH = -1; return false; }
    if (inp.pressed('KeyF') && g.time - (pc.dismountT ?? -9) > 0.4) pc.gH = 0; if (!(pc.gH >= 0)) return false; pc.gH += dt; if (inp.held('KeyF')) { if (pc.gH > HOLD) { pc.gH = -1; if (c) { const e = this.unpack(a); if (e) g.hud?.toast(e); } else this.pack(a, M); } } else { pc.gH = -1; if (c) g.hud?.toast(`Mantén F para montar la ${EMPK[c.kind].s}`); else if (a.gun.reload < 0) { M.mount(a); pc.door = null; } } return true;
  }
  // ---------------------------------------------------------------- red
  state() { const G = (q) => [q.mag, q.chamber, q.mags.slice(), +q.heat.toFixed(2)], r = (v) => +v.toFixed(3); return { t: 'trip', L: this.list.map((M) => [M.id, M.kind, r(M.x), r(M.y), M.up ? M.z : 0, r(M.dir), ...G(M.gun)]), c: this.g.humans.filter((a) => a.carry && a.carry.trip).map((a) => [a.id, a.carry.id, a.carry.kind, ...G(a.carry.gun)]) }; }
  sync() { const N = this.g.net; if (N && N.isHost) N.toReady(this.state()); }
  apply(m) {
    const g = this.g, me = g.player.a, fill = (q, L) => { q.mag = L[0]; q.chamber = L[1]; q.mags = L[2].slice(); q.heat = L[3]; return q; }, ids = new Set(m.L.map((q) => q[0])); for (const M of this.list) if (!ids.has(M.id)) this.remove(M);
    for (const [id, kind, x, y, z, dir, ...G] of m.L) { let M = g.emp(id); if (M && (M.x !== x || M.y !== y || M.dir !== dir)) { this.remove(M); M = null; } if (!M) M = this.add({ id, kind, x, y, z, dir }); if (M.user !== me) fill(M.gun, G); }
    for (const a of g.humans) { const q = m.c.find((k) => k[0] === a.id); if (q) a.carry = { trip: 1, id: q[1], kind: q[2], slow: SLOW[q[2]], gun: fill(makeGun(EMPK[q[2]].w), q.slice(3)) }; else if (a.carry && a.carry.trip) a.carry = null; }
  }
  onReq(m, a) { if (m.a === 'stow' || m.a === 'load') { const C = this.g.cargo, v = this.g.vehicles.get(m.v); if (!(m.a === 'stow' ? C.stowed(a, v) : C.unstowed(a, v, m.uid))) { this.sync(); this.g.fires.sync(); } return; } if (m.a === 'pack') { if (!this.packed(a, this.g.emp(m.id))) this.sync(); } else if (m.a === 'set') { if (!(dist(a.x, a.y, m.x, m.y) < 3 && Number.isFinite(m.dir) && this.placed(a, m.x, m.y, m.dir))) this.sync(); } }
}
