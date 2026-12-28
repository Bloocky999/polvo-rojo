// Un vehículo: cuerpo rígido en planta con motor, cambio, ruedas u orugas, piezas que se rompen y plazas. Se mueve en
// coordenadas globales y no toca la rejilla: la consulta (suelo, paredes) alrededor de su contorno. sim/vehicles.js los
// reúne: choques entre ellos, balas, ocupantes y red.
import { defOf } from './vehicleDefs.js';
import { SMP, SM } from '../world/materials.js';
import { clamp, S } from '../core/util.js';
const G = 9.81, sgn = Math.sign;
// agarre, resistencia a rodar y cuánto se entierra una rueda que patina, por tipo de suelo (orden de GM)
//                arena        tierra      grava       asfalto     adoquín     bordillo    losa        baldosa     madera      hierba      escombro    garaje      terrazo     umbral
export const SURF = [[0.46, 0.085, 1], [0.6, 0.04, 0.25], [0.56, 0.035, 0.08], [0.88, 0.014, 0], [0.78, 0.02, 0], [0.75, 0.05, 0], [0.8, 0.015, 0], [0.6, 0.015, 0], [0.5, 0.02, 0], [0.52, 0.055, 0.35], [0.48, 0.13, 0.1], [0.8, 0.015, 0], [0.62, 0.015, 0], [0.75, 0.02, 0]];
const PACKED = 17; SURF[PACKED] = [0.7, 0.022, 0.04]; // tierra apisonada de las calles
export const SNAME = ['sand', 'dirt', 'gravel', 'asphalt', 'concrete', 'concrete', 'concrete', 'tile', 'wood', 'dirt', 'gravel', 'concrete', 'tile', 'concrete']; SNAME[PACKED] = 'dirt';

export class Vehicle {
  constructor(g, o) {
    const D = (this.def = defOf(o.type)); this.g = g; this.id = o.id; this.type = o.type; this.x = this.px = o.x; this.y = this.py = o.y; this.h = this.ph = o.h || 0; this.vx = this.vy = this.w = 0; this.color = o.color ?? 0;
    this.ctl = { thr: 0, steer: 0, brake: 0, hand: 0 }; this.thr = 0; this.st = 0; this.roll = 0; this.rollV = 0; this.over = 0; // 0 en pie, ±1 volcado sobre un costado
    this.engine = 0; this.startT = 0; this.rpm = 0; this.gear = 1; this.shiftT = 0; this.slip = 0; this.skid = 0; this.dig = 0; this.surf = 3; this.temp = 0.3; this.fuel = (o.fuel ?? 0.8) * D.fuel; this.leak = 0; this.fire = 0; this.lit = 0; this.dead = false;
    this.hp = {}; for (const c of D.comps) this.hp[c.id] = 1; this.wear = D.panels.map(() => 0); this.dents = [];
    this.doors = D.doors.map(() => ({ open: false, ang: 0, jam: false, auto: 0 })); this.seats = D.seats.map(() => null); this.res = D.seats.map(() => 0);
    const [L, W] = [D.L, D.W]; this.I = D.mass * (L * L + W * W) / 12 * 1.1; this.rad = Math.hypot(L, W) / 2; this.rest = 0; this.rev = 0; this.dirty = true; this.local = true; this.asleep = false; this.accF = 0; this.outline = outline(D); if (D.body.ifv) { this.hatch = D.seats.map(() => 0); this.ext = 1; this.smk = 0; }
  }
  get cos() { return Math.cos(this.h); } get sin() { return Math.sin(this.h); }
  toWorld(x, y) { const c = Math.cos(this.h), s = Math.sin(this.h); return [this.x + c * x - s * y, this.y + s * x + c * y]; }
  toLocal(x, y) { const c = Math.cos(this.h), s = Math.sin(this.h), dx = x - this.x, dy = y - this.y; return [c * dx + s * dy, -s * dx + c * dy]; }
  velAt(x, y) { return [this.vx - this.w * (y - this.y), this.vy + this.w * (x - this.x)]; }
  get speed() { return Math.hypot(this.vx, this.vy); }
  get vf() { return this.vx * Math.cos(this.h) + this.vy * Math.sin(this.h); }
  get driver() { const a = this.seats[0]; return a && a.alive ? a : null; }
  get occupied() { return this.seats.some((a) => a && a.alive); }
  get moving() { return this.speed > 0.15 || Math.abs(this.w) > 0.05; }
  // ---------------- motor
  startEngine() { if (this.engine || this.startT > 0 || this.dead || this.over) return false; if (this.hp.battery <= 0.05) { this.g.audio?.vehicle?.shot(this, 'click'); return false; } this.startT = 0.9 + (1 - this.hp.engine) * 1.2 + (this.hp.battery < 0.5 ? 0.6 : 0); this.dirty = true; return true; }
  stopEngine() { if (this.engine) this.dirty = true; this.engine = 0; this.startT = 0; }
  power() { const h = this.hp, e = h.engine; if (!this.engine || e <= 0) return 0; let k = e > 0.75 ? 1 : 0.25 + e; if (e < 0.45 && Math.sin(this.g.time * 9.3 + this.id) > 0.55) k *= 0.15; if (this.temp > 1) k *= 0.6; return k; } // por debajo de 0,45 falla a tirones
  tick(dt) { // lo que ocurre aunque no se mueva
    const D = this.def, h = this.hp;
    if (this.startT > 0) { this.startT -= dt; if (this.startT <= 0) { if (h.engine > 0.12 && this.fuel > 0 && !(h.engine < 0.4 && S.next() < 0.4)) this.engine = 1; this.dirty = true; } }
    if (this.engine && (h.engine <= 0.05 || this.fuel <= 0 || this.over)) this.stopEngine();
    if (this.engine) this.fuel = Math.max(0, this.fuel - dt * (0.0006 + 0.012 * Math.abs(this.thr)) * D.drive.power / 1e5);
    // un radiador agujereado se vacía y el motor se calienta hasta estropearse
    const want = !this.engine ? 0.2 : 0.55 + Math.abs(this.thr) * 0.15 + (h.radiator < 0.6 ? (0.6 - h.radiator) * 1.6 : 0); this.temp += (want - this.temp) * dt * (want > this.temp ? 0.018 : 0.03); if (this.temp > 1 && this.engine) this.harm('engine', dt * 0.012 * (this.temp - 0.9) * 10);
    for (const [i, d] of this.doors.entries()) { const t = d.open ? 1 : 0; if (d.ang !== t) { const q = d.ang; d.ang = clamp(d.ang + clamp(t - d.ang, -dt * 3.2, dt * 3.2), 0, 1); if (d.ang === 0 && q > 0) this.g.audio?.vehicle?.shot(this, 'close', i); } if (d.auto > 0 && (d.auto -= dt) <= 0) { d.auto = 0; if (d.open && !d.jam) { d.open = false; this.dirty = true; } } }
  }
  // ---------------- conducción
  ground(lx, ly) { const W = this.g.world, [x, y] = this.toWorld(lx, ly), i = W.idx(x, y); return i < 0 ? 0 : W.gmat[i] === 1 && (W.gvar[i] & 127) >= 8 ? PACKED : W.gmat[i]; }
  drive(dt) {
    const D = this.def, K = D.drive, C = this.ctl, m = D.mass, c = Math.cos(this.h), s = Math.sin(this.h); let vf = this.vx * c + this.vy * s, vl = -this.vx * s + this.vy * c;
    // suelo bajo cada rueda (o tramo de oruga)
    const wh = D.comps.filter((q) => q.wheel); let mu = 0, crr = 0, sink = 0, grip = 0, pull = 0; const tk = K.kind === 'tracks';
    for (const q of wh) { const gm = this.ground(q.x, q.y), [a, b, k] = SURF[gm] || SURF[1], hp = this.hp[q.id], n = 1 / wh.length; if (q === wh[0]) this.surf = gm; const flat = hp <= 0 ? (tk ? 0 : K.flat) : 1; mu += a * n * (0.55 + 0.45 * flat); crr += (b * (tk ? 0.8 : 1) + (hp <= 0 ? 0.11 * (1 - K.flat) + 0.03 : 0)) * n; sink += k * n * (tk ? 0.25 : D.civ ? 0.12 : 1); grip += n * (hp <= 0 ? (tk ? 0 : 0.35 + 0.6 * K.flat) : 1); pull += (1 - flat) * sgn(q.y) * n; }
    if (this.over) { const f = 0.55 * G * dt, v = this.speed; if (v > 0) { const k = Math.max(0, v - f) / v; this.vx *= k; this.vy *= k; } this.w *= Math.exp(-dt * 3); this.thr = 0; this.slip = 0; this.skid = v > 0.5 ? 1 : 0; this.rpm = 0; return; }
    const alive = this.engine && !this.dead; let thr = clamp(C.thr, -1, 1), brk = clamp(C.brake, 0, 1); if (thr > 0 && vf < -0.4) { brk = Math.max(brk, thr); thr = 0; } else if (thr < 0 && vf > 0.4) { brk = Math.max(brk, -thr); thr = 0; }
    if (!alive) thr = 0; { const up = Math.abs(thr) > Math.abs(this.thr) && thr * this.thr >= 0, q = dt * (up ? (D.mass > 4500 ? 1.8 : 2.8) : 6); this.thr += clamp(thr - this.thr, -q, q); }
    // dirección: el volante gira a su velocidad y, cuanto más deprisa se va, menos deja girar
    const hs = this.hp.steering, stK = hs <= 0 ? 0 : 0.35 + 0.65 * hs, dir = clamp(C.steer, -1, 1) * stK + (Math.abs(vf) > 1 ? clamp(pull * 0.25, -0.2, 0.2) : 0) + (hs > 0 && hs < 0.5 && Math.abs(vf) > 2 ? Math.sin(this.g.time * 2.1 + this.id) * (0.5 - hs) * 0.2 : 0);
    const N = m * G, muG = mu * G, av = Math.abs(vf);
    // cambio: cada marcha llega a una velocidad; entre una y otra se corta la fuerza un momento
    const g0 = K.gears; if (this.shiftT > 0) this.shiftT -= dt; if (this.gear > g0.length) this.gear = g0.length; if (vf > g0[this.gear - 1] * 0.93 && this.gear < g0.length && this.thr > 0.1) { this.gear++; this.shiftT = 0.32; } else if (this.gear > 1 && av < g0[this.gear - 2] * 0.62) { this.gear--; this.shiftT = 0.16; }
    const lim = vf >= -0.3 && this.thr >= 0 ? K.vmax : K.vrev, fade = clamp((lim - av) / (lim * 0.12), 0, 1), pw = this.power() * (0.25 + 0.75 * (this.hp.trans > 0.5 ? 1 : this.hp.trans * 1.6)) * (this.hp.trans <= 0 ? 0 : 1) * (this.shiftT > 0 ? 0.12 : 1);
    let want = this.thr * Math.min(K.force, K.power / Math.max(av, 2.2)) * pw * fade; const maxT = mu * N * K.driven * grip * (this.dig > 0.5 ? 0.75 : 1), over = Math.abs(want) - maxT; this.slip = over > 0 ? clamp(over / (maxT + 1), 0, 1) : Math.max(0, this.slip - dt * 4); let F = clamp(want, -maxT, maxT);
    // atascarse: patinar en blando entierra las ruedas; cuanto más hondo, más cuesta salir. Con poco gas o marcha atrás se sale
    if (sink > 0.15 && av < 1.6 && Math.abs(this.thr) > 0.05) this.dig = clamp(this.dig + dt * (this.slip > 0.02 ? 0.17 * sink * this.slip * (m / 2500) ** 0.4 * (tk ? 0.2 : 1) : -0.22), 0, 1); else if (av > 1.6 || sink <= 0.15) this.dig = Math.max(0, this.dig - dt * 0.8);
    if (this.slip > 0.02 && this.dig < 0.3) this.digS = sgn(this.thr); // hacia atrás la rodada ya está hecha: cuesta mucho menos
    const hand = C.hand ? 1 : 0, roll = (crr + this.dig * (this.digS && sgn(this.thr) === -this.digS ? 0.08 : 0.42)) * N + (alive && thr === 0 ? 0.018 * N : 0) + 0.5 * 1.2 * K.cda * vf * vf, muB = mu * (tk || !hand ? 0.95 : 0.7), stop = roll + (brk > 0 ? brk * muB * N * K.brake : 0) + (hand ? muB * N * (tk ? 1 : 0.62) : 0);
    let a = F / m; vf += a * dt; const ds = Math.min(stop, muB * N * 1.05 + roll) / m * dt; if (Math.abs(vf) <= ds && Math.abs(F) <= stop) { a -= vf / dt; vf = 0; } else { a -= sgn(vf) * ds / dt; vf -= sgn(vf) * ds; }
    // agarre lateral: lo que sobra del círculo de fricción. Si no alcanza para seguir la curva, derrapa
    const longU = clamp(Math.abs(a) / (muG + 0.01), 0, 0.95), latG = muG * Math.sqrt(1 - longU * longU) * (hand && !tk ? 0.42 : 1), dl = clamp(-vl, -latG * dt, latG * dt); vl += dl; this.skid = Math.abs(vl) > 0.9 || (hand && av > 2) || (brk > 0.9 && av > 4) ? clamp(Math.abs(vl) / 4 + (hand || brk > 0.9 ? 0.4 : 0), 0, 1) : 0;
    // giro
    let wT; if (tk) { // orugas: la diferencia entre cadenas da el giro, también parado; una cadena rota deja girando sobre ella
      const l = this.hp.tL > 0 ? 1 : 0, r = this.hp.tR > 0 ? 1 : 0, act = alive ? this.power() : 0, st = clamp(C.steer, -1, 1) * stK; wT = st * K.yaw * (1 - 0.55 * clamp(av / K.vmax, 0, 1)) * act; if (!l || !r) { wT = l !== r ? (r - l) * -Math.min(0.5, Math.abs(this.thr) * 0.6) * act * sgn(this.thr || 1) : 0; vf *= Math.exp(-dt * 2.5); } vf -= sgn(vf) * Math.min(av, Math.abs(wT) * D.track * 0.35 * dt * 3); this.st = st; this.pivot = av < 0.6 && Math.abs(wT) > 0.1; if (this.pivot) this.thrP = 0.6; else this.thrP = 0;
    } else { const mx = K.steer / (1 + (av / 11) ** 1.6), t = dir * mx; this.st += clamp(t - this.st, -K.steerRate * dt, K.steerRate * dt); wT = vf * Math.tan(this.st) / D.wb; const cap = muG * 0.97 / Math.max(av, 0.5); if (Math.abs(wT) > cap) { wT = sgn(wT) * cap; this.skid = Math.max(this.skid, 0.35); } if (hand && av > 3) wT *= 1.55; }
    const wr = (tk ? 2.2 : 1.6 + latG * 0.9) * dt; this.w += clamp(wT - this.w, -wr, wr);
    this.vx = vf * c - vl * s; this.vy = vf * s + vl * c;
    // vuelco: la aceleración lateral contra la relación entre media vía y altura del centro de masa
    const ay = this.w * vf / G, ssf = D.track / 2 / D.cg[2], ex = Math.abs(ay) - ssf; this.lean = clamp(ay / ssf * 0.09 * D.cg[2], -0.16, 0.16); if (ex > 0 || Math.abs(this.roll) > 0.02 || Math.abs(this.rollV) > 0.05) { this.rollV += (ex > 0 ? sgn(ay || this.roll || 1) * ex * 7 : -this.roll * 9 - this.rollV * 3) * dt; this.roll += this.rollV * dt; if (Math.abs(this.roll) > 0.68) this.tip(sgn(this.roll)); } else this.roll = this.rollV = 0;
    // régimen
    const g1 = this.thr < 0 ? K.vrev : g0[this.gear - 1], r = K.idle + clamp(av / g1 + this.slip * 0.6 * Math.abs(this.thr) + (tk ? Math.abs(this.w) * 0.5 : 0), 0, 1.05) * (K.red - K.idle), free = K.idle + Math.abs(this.thr) * (K.red - K.idle) * 0.5; const rt = !alive ? 0 : av < 1.2 ? Math.max(r, free) : r; this.rpm += (rt - this.rpm) * Math.min(1, dt * (rt > this.rpm ? 5 : 3.5)); this.accF = a;
  }
  tip(k) { this.over = k; this.stopEngine(); this.roll = k * 1.35; this.dirty = true; this.g.vehicles.onTip(this); }
  // ---------------- piezas
  harm(id, k, why) { const h = this.hp; if (!(id in h) || k <= 0 || this.god) return; const q = h[id]; h[id] = Math.max(0, q - k); if (Math.floor(q * 12) !== Math.floor(h[id] * 12) || (q > 0 && h[id] === 0)) this.dirty = true; if (id.startsWith('fuel') && h[id] < 0.75) this.leak = Math.max(this.leak, (0.75 - h[id]) * 0.8); if (id === 'tank' && h.tank < 0.75) this.leak = Math.max(this.leak, (0.75 - h.tank) * 1.6); if (q > 0 && h[id] === 0) this.g.vehicles.onBroken(this, id, why); }
  // contorno para los choques: puntos cada 12 cm y normal hacia dentro
}
function outline(D) { const out = [], hl = D.L / 2, hw = D.W / 2, r = 0.12, add = (x0, y0, x1, y1, nx, ny) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.115); for (let i = 0; i <= n; i++) out.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, nx, ny]); }; add(hl, -hw + r, hl, hw - r, -1, 0); add(-hl, -hw + r, -hl, hw - r, 1, 0); add(-hl + r, -hw, hl - r, -hw, 0, 1); add(-hl + r, hw, hl - r, hw, 0, -1); return out; }
export { SMP, SM };
