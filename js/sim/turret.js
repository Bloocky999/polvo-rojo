// Armas de a bordo: la ametralladora montada sobre un vehículo y la torre de un blindado, con cañón, coaxial y cargador automático.
// También lo que ve cada tripulante con las escotillas cerradas, y cómo elige arma el tirador que no es una persona.
import { Emplacement } from './emplacements.js';
import { makeGun, HEAVY73 } from './weapons.js';
import { clamp, angDiff, dist } from '../core/util.js';
import { near } from './spatial.js';

// Ametralladora de un vehículo: un arma fija cuya base se mueve
export class VehicleGun extends Emplacement {
  constructor(g, v, k) { const o = v.def.guns[k]; super(g, { id: 50000 + v.id * 4 + k, kind: o.kind, x: 0, y: 0, dir: 0, arc: o.arc }); this.v = v; this.k = k; this.o = o; this.gun = makeGun(o.w); this.w = this.gun.w; this.z = o.z; this.seatD = o.seatD; this.rel = 0; this.len = o.len || (o.w === 'pkm_t' ? 0.95 : 1.3); this.sync(true); }
  get rate() { return this.o.traverse; }
  // dónde está el eje del arma en el vehículo, con el anillo en ese ángulo (sin anillo, siempre en su sitio)
  pinOf(rg) { const o = this.o, R = o.ring; return R ? [o.x + Math.cos(rg) * R.r, o.y + Math.sin(rg) * R.r] : [o.x, o.y]; }
  // dónde se pone el tirador. De pie en el anillo: acompaña al arma, pero no se sale de él
  stand(rel, rg = this.rg) { const o = this.o, [x, y] = this.pinOf(rg), r = o.ring ? rg + angDiff(rel, rg) * 0.5 : rel, e = o.side || 0; return [x - Math.cos(r) * this.seatD - Math.sin(r) * e, y - Math.sin(r) * this.seatD + Math.cos(r) * e]; }
  sync(first) { const v = this.v; if (first) this.rg = this.rv = 0; const [x, y] = v.toWorld(...this.pinOf(this.rg || 0)); this.x = x; this.y = y; const dir = v.h + this.o.dir; if (first) this.aim = dir; else this.aim += angDiff(dir, this.dir); this.dir = dir; }
  // cuánto se pasa el ángulo pedido de lo que da el arma sin mover el anillo; 0 si llega
  over(want) { const R = this.o.ring; if (!R) return 0; const d = angDiff(want, this.v.h + this.rg); return Math.abs(d) > R.lim ? d - Math.sign(d) * R.lim : 0; }
  // el anillo pesa: tarda un poco en arrancar y en pararse, y se lleva el arma consigo. turn: -1, 0, 1 (lo pone quien lo maneja en cada paso)
  spin(dt) {
    const R = this.o.ring, u = this.user; if (!R || this.spT === this.g.time) return; this.spT = this.g.time; /* en un paso se llama dos veces: como arma del vehículo y como puesto de tiro */ if (u && u.remote) { const d = angDiff(this.aim, this.v.h + this.rg); if (Math.abs(d) > R.lim) this.rg += d - Math.sign(d) * R.lim; this.rv = 0; return; }
    const w = (u && u.alive && !u.downed && this.gun.reload < 0 ? this.turn || 0 : 0) * R.w; this.turn = 0; this.rv += (w - this.rv) * Math.min(1, dt * (w ? 5 : 11)); if (Math.abs(this.rv) < 0.01) { this.rv = 0; this.grind = 0; return; } const d = this.rv * dt; this.rg = angDiff(this.rg + d, 0); this.aim += d;
    this.grind = (this.grind || 0) - Math.abs(d); if (this.grind <= 0) { this.grind = 0.42; this.g.audio?.foley('ring_turn', this.x, this.y, 0.5 + Math.abs(this.rv) * 0.3); }
  }
  free() { return false; } // no se usa andando: hay que subir y ocupar la plaza
  traverse(want, dt) {
    const R = this.o.ring; if (R) { const u = this.user, base = this.v.h + this.rg, d0 = angDiff(want, base); if (u && !u.isPlayer && Math.abs(d0) > R.lim * (this.auto ? 0.15 : 0.7)) { this.auto = 1; this.turn = clamp(d0 * 2.5, -1, 1); } else this.auto = 0; const d = angDiff(base + clamp(d0, -R.lim, R.lim), this.aim), m = this.rate * dt; this.aim += clamp(d, -m, m); return this.aim; }
    const full = this.arc[1] - this.arc[0] > 6.28, t = full ? want : this.clampAng(want), d = angDiff(t, this.aim), m = this.rate * dt; this.aim += clamp(d, -m, m); return this.aim; }
  covers(x, y) { return this.arc[1] - this.arc[0] > 6.28 || super.covers(x, y); }
  take(a) { this.user = a; a.mount = this; a.vx = a.vy = 0; a.sprint = a.crouch = false; this.g.audio?.foley('rl_m2_go', this.x, this.y, 0.7); }
  update(dt) { this.recoil = Math.max(0, this.recoil - dt * 12); this.spin(dt); if (this.user) this.user.aim = this.aim; }
}

// Torre con dos armas en el mismo mantelete. El cañón lo carga una máquina, y solo con cargas huecas: las de fragmentación las mete el
// tirador a mano. Mientras carga se puede seguir tirando con la coaxial. Lo que falla, falla: sin motor de giro se mueve a manivela,
// sin visor se apunta a ojo, y con el cañón o la coaxial rotos no disparan
const T_AUTO = 7.2, T_HAND = 9.5, T_BROKEN = 14;
export class Turret extends VehicleGun {
  constructor(g, v, k) {
    super(g, v, k); this.main = this.gun; this.coax = makeGun(this.o.coax); this.list = [this.main, this.coax]; this.sel = 0; this.am = Object.assign({}, this.o.load); this.main.ammo = this.want = 'pg15v'; this.main.chamber = 1; this.am.pg15v--; this.ld = 0; this.lay = 0; this.count();
  }
  get rate() { const h = this.v.hp.traverse; return h > 0.05 && this.v.hp.battery > 0.05 ? this.o.traverse * (0.5 + 0.5 * h) : 0.085; }
  get blurry() { return this.v.hp.sight <= 0.05; } // visor roto
  select(i) { this.sel = i; this.gun = this.list[i]; this.w = this.gun.w; this.len = i ? 0.95 : this.o.len; }
  swap() { this.select(this.sel ? 0 : 1); this.g.audio?.foley('switch', this.x, this.y, 0.7); }
  count() { this.main.mags = Array(Math.min(60, this.am[this.want] || 0)).fill(1); }
  // ¿puede tirar ahora con el arma elegida?
  ok() { const h = this.v.hp; if (this.sel) return h.pkt > 0; if (h.gun <= 0) return false; const W = this.g.world; for (const d of [this.len * 0.7, this.len]) { const i = W.idx(this.x + Math.cos(this.aim) * d, this.y + Math.sin(this.aim) * d); if (i < 0 || W.solidAt(i, this.z)) return false; } return true; }
  get muzzle() { return [this.x + Math.cos(this.aim) * this.len, this.y + Math.sin(this.aim) * this.len]; }
  // el cañón no baja de -4 grados: lo que queda pegado al casco no se puede batir
  pitch(slope) { return clamp(slope, this.o.elev[0], this.o.elev[1]); }
  setAmmo(t) { if (t === this.want || !HEAVY73[t] || (!this.am[t] && this.main.ammo !== t)) return false; this.want = t; this.ld = 0; this.count(); return true; }
  get loadTime() { return this.want === 'og15v' ? T_HAND : this.v.hp.loader > 0.05 && this.v.hp.battery > 0.05 ? T_AUTO : T_BROKEN; }
  hands() { const a = this.aim, c = Math.cos(a), s = Math.sin(a), X = this.x + s * 0.2, Y = this.y - c * 0.2; return [[X + c * 0.22 - s * 0.1, Y + s * 0.22 + c * 0.1], [X + c * 0.22 + s * 0.1, Y + s * 0.22 - c * 0.1]]; }
  update(dt) {
    const u = this.user, M = this.main, g = this.g; if (this.at === g.time) return; this.at = g.time; super.update(dt); // una sola vez por paso: la repasan los vehículos y las armas fijas
    for (const q of this.list) if (q.cd > 0 && q !== this.gun) q.cd -= dt; if (!u || !u.alive || u.downed || u.trans) return;
    if (M.chamber && M.ammo !== this.want) { this.am[M.ammo]++; M.chamber = 0; this.ld = 0; }
    if (!M.chamber) { if (!this.am[this.want]) { const o = Object.keys(this.am).find((k) => this.am[k] > 0); if (!o) return; this.want = o; this.ld = 0; }
      if (this.ld === 0) g.audio?.foley('rl_dshk_back', this.x, this.y, 0.7); const p = this.ld; this.ld += dt / this.loadTime; if (p < 0.62 && this.ld >= 0.62) g.audio?.foley('rl_dshk_lay', this.x, this.y, 0.8);
      if (this.ld >= 1) { this.ld = 0; M.chamber = 1; M.ammo = this.want; this.am[this.want]--; this.count(); g.audio?.foley('rl_dshk_shut', this.x, this.y, 1); this.tell(); } }
  }
  // un invitado que lleva la torre cuenta sus propios disparos y se lo dice al anfitrión
  tell() { const N = this.g.net; if (N && !N.isHost && this.user && this.user.isPlayer) N.toHost({ t: 'vreq', a: 'am', v: this.v.id, by: this.user.id, g: this.pack() }); }
  pack() { const C = this.coax; return [C.mag + C.chamber, C.mags.length, this.main.chamber, this.main.ammo === 'og15v' ? 1 : 0, this.want === 'og15v' ? 1 : 0, this.am.pg15v, this.am.og15v, +this.ld.toFixed(2)]; }
  unpack(m) { const C = this.coax, M = this.main; C.chamber = m[0] > 0 ? 1 : 0; C.mag = Math.max(0, m[0] - 1); C.mags = Array(clamp(m[1] | 0, 0, 20)).fill(C.w.mag); M.chamber = m[2] ? 1 : 0; M.ammo = m[3] ? 'og15v' : 'pg15v'; this.want = m[4] ? 'og15v' : 'pg15v'; this.am.pg15v = clamp(m[5] | 0, 0, 60); this.am.og15v = clamp(m[6] | 0, 0, 60); this.ld = +m[7] || 0; this.count(); }
  // ---------------- el tirador de la máquina: qué arma y qué munición para lo que tiene delante. Devuelve true si aún no debe disparar
  pick(ai, dt, tx, ty, vis) {
    const g = this.g, a = ai.a, T = ai.tgt || (ai.know && ai.know.who), d = dist(this.x, this.y, tx, ty), car = T && T.veh && dist(T.x, T.y, tx, ty) < 8 ? T.veh : null; let want = 1;
    if (car && this.v.hp.gun > 0) { want = 0; if (car.def.body.armor || car.speed > 2) this.setAmmo('pg15v'); }
    else if (d > 26 && this.v.hp.gun > 0 && g.time - (this.heT ?? -99) > 11) { let n = 0; for (const o of near(g, tx, ty, 6)) if (o.alive && o.team !== a.team && o.team !== 2) n++; const ux = Math.cos(this.aim) * 4.2, uy = Math.sin(this.aim) * 4.2, k = (d - 0.8) / d, dug = !g.world.los(this.x + ux, this.y + uy, this.z, this.x + (tx - this.x) * k, this.y + (ty - this.y) * k, 0.7); /* lo que lo tape a él, no el propio casco */ if (n >= 2 || dug) { want = 0; if (!this.main.chamber || this.main.ammo !== 'og15v') this.setAmmo('og15v'); } }
    if (want === 0 && !this.main.chamber) want = 1; if (want === 0 && !car && this.main.ammo === 'pg15v' && this.am.og15v > 0) want = 1; // todavía está cambiando de munición
    if (want === 0 && near(g, tx, ty, 11).some((o) => o.alive && (o.team === a.team || o.team === 2))) want = 1; if (want === 1 && this.v.hp.pkt <= 0) { if (!this.main.chamber) return true; want = 0; }
    if (this.sel !== want) { this.select(want); this.lay = 0; } const off = Math.abs(angDiff(Math.atan2(ty - this.y, tx - this.x), this.aim)); if (off < 0.05) this.lay += dt; else this.lay = 0; if (want === 1) return this.lay < 0.25;
    if (this.lay < 1.3 || off > 0.014) return true; this.heT = g.time; return false; // el cañón se asienta antes de tirar
  }
}

// ---------------- escotillas y visión de la tripulación
export const hatchOpen = (a) => !!(a.veh && a.veh.hatch && a.veh.hatch[a.seat]);
// ¿asoma alguna parte del cuerpo de quien va en esa plaza?
export const exposed = (a) => { const s = a.veh && a.veh.def.seats[a.seat]; return !s || !!s.open || hatchOpen(a); };
// cuánto ve un tripulante de un blindado hacia (x, y): 1 a cabeza descubierta; por los periscopios, un sector y peor; pegado al casco, nada
export function crewSees(a, x, y, d, h) {
  const v = a.veh, D = v && v.def; if (!D || !D.body.ifv || a.trans) return 1; const s = D.seats[a.seat]; if (hatchOpen(a)) return 1; const ang = Math.atan2(y - a.y, x - a.x), ez = s.eye || a.eyeZ; if ((ez - h) / Math.max(0.5, d) > 0.24) return 0;
  if (s.gun !== undefined) { const off = Math.abs(angDiff(ang, v.guns[s.gun].aim)); return v.guns[s.gun].blurry ? (off < 0.4 ? 0.35 : 0) : off < 0.3 ? 1 : off < 1.2 ? 0.4 : 0.12; }
  if (s.role === 'commander' && v.hp.optic > 0) return 0.8; return Math.abs(angDiff(ang, v.h + s.dir)) < (s.view || 1) ? 0.6 : 0;
}
