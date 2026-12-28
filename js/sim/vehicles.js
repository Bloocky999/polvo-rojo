// Todos los vehículos de la partida: choques con el mundo, entre sí y con las personas, balas y cargas huecas contra sus
// paneles y piezas, plazas y accesos, puestos de tiro, fuego, y lo que la IA necesita saber de ellos.
// Autoridad en red: mueve el vehículo la máquina de quien lo conduce (el anfitrión, si nadie o una IA). Todo lo demás
// (daños, puertas, plazas, fuego, si alguien puede subir) lo decide el anfitrión. Ver docs/PROTOCOLO.md
import { plan as planMan, follow } from './maneuver.js';
import { Vehicle, SNAME } from './vehicle.js';
import { defOf } from './vehicleDefs.js';
import { VehicleGun, Turret, hatchOpen } from './turret.js';
import { HEAVY73 } from './weapons.js';
import { SMP, SM } from '../world/materials.js';
import { near } from './spatial.js';
import { clamp, angDiff, dist, S, srnd as rnd } from '../core/util.js';
const CALF = [['5.45', 0.95], ['5.56', 1], ['9×19', 1.6], ['7.62×39', 1.3], ['7.62×5', 1.35], ['12.7', 3.5], ['12/70', 3]]; // un calibre mayor reparte la energía en más acero
const tankish = (c) => c.id === 'tank' || !!c.fuel; // depósitos, también los de las puertas
const calF = (w) => { if (w._cf) return w._cf; let f = 1; for (const [k, v] of CALF) if (w.cal && w.cal.startsWith(k)) f = v; try { w._cf = f; } catch (e) { /* tabla congelada */ } return f; };
// teclas de a bordo, en un solo sitio para poder reasignarlas
export const VKEYS = { adelante: 'KeyW', atras: 'KeyS', izquierda: 'KeyA', derecha: 'KeyD', freno: 'Space', subir: 'KeyE', puerta: 'KeyF', motor: 'KeyR', luces: 'KeyL', plaza: 'Digit', arma: ['ShiftLeft', 'ShiftRight'], escotilla: 'KeyC', humo: 'KeyG', otra: 'KeyV', municion: 'KeyJ' };
const av2 = (v) => Math.abs(v.vf);
const D0 = (v) => v.def.body;
const g0 = (V, v) => V.g.time - (v.smkL ?? -99) < 25; // el generador de humo necesita un respiro entre cortinas
export const BEAM = 90; // m que alcanzan los faros
const REACH = 1.5, sgn = Math.sign, G = 9.81;

export class Vehicles {
  constructor(g) { this.g = g; this.list = []; this.byId = new Map(); this.next = 1; this.bumpT = new Map(); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  add(o) { const v = new Vehicle(this.g, Object.assign({}, o, { id: o.id || this.next })); this.next = Math.max(this.next, v.id + 1); v.guns = v.def.guns.map((q, k) => { const M = new (q.coax ? Turret : VehicleGun)(this.g, v, k); this.g.emplacements.push(M); return M; }); this.list.push(v); this.byId.set(v.id, v); this.g.events.emit('vehicle', v); return v; }
  drop(v) { this.list.splice(this.list.indexOf(v), 1); this.byId.delete(v.id); for (const M of v.guns) this.g.emplacements.splice(this.g.emplacements.indexOf(M), 1); this.g.events.emit('vehicleGone', v); }
  get(id) { return this.byId.get(id); }
  // ¿la simula esta máquina?
  mine(v) { const d = v.seats[0]; return this.g.net ? (d && d.human && d.alive ? d === this.g.player.a : this.g.net.isHost) : true; }
  // ================================================================ paso
  update(dt) {
    const g = this.g, W = g.world; if (!this.list.length) return;
    for (const v of this.list) {
      v.px = v.x; v.py = v.y; v.ph = v.h; const z = !!v.away || !W.loadedAt(v.x, v.y); if (z !== v.asleep) { v.asleep = z; if (z) this.unstamp(v); for (const M of v.guns) M.off = z; g.events.emit('vehicleSleep', v); } if (z && !v.seats.some((a) => a && a.alive && !a.asleep)) continue;
      const was = v.local; v.local = this.mine(v); if (was !== v.local) v.nb = []; this.trans(v, dt); v.tick(dt);
      if (v.local) { this.input(v, dt); if (v.moving || v.thr || v.ctl.thr || Math.abs(v.ctl.steer) > 0.01 || v.roll) { v.drive(dt); this.advance(v, dt); } else { v.drive(dt); v.vx = v.vy = v.w = 0; } } else { g.net?.moveVehicle?.(v, dt); v.lean = clamp(v.w * v.vf / G / (v.def.track / 2 / v.def.cg[2]) * 0.09 * v.def.cg[2], -0.16, 0.16); }
      if (v.moving) v.rest = 0; else v.rest += dt; if (v.rest > 1.2 && !v.stamp && this.auth) this.stamp(v); else if (v.rest === 0 && v.stamp) this.unstamp(v);
    }
    this.pairs(dt); for (const v of this.list) if (!v.asleep) { this.people(v, dt); this.seat(v, dt); if (v.def.body.ifv) this.crew(v, dt); this.burn(v, dt); this.sound(v, dt); }
    for (const v of this.list) for (const M of v.guns) { M.aim0 = M.aim1 ?? M.aim; M.aim1 = M.aim; if (M.o.ring) { M.rg0 = M.rg1 ?? M.rg; M.rg1 = M.rg; } } // las dos últimas punterías, para dibujar entre medias
  }
  // mandos: del jugador (control()), de una IA (pilot) o freno puesto
  input(v, dt) {
    const d = v.driver, C = v.ctl; if (!d || d.downed || d.trans) { C.thr = C.steer = 0; C.brake = v.speed < 4 && !d ? 0.6 : 0.12; C.hand = v.speed < 0.6 ? 1 : 0; v.pilot = null; return; }
    if (d.isPlayer) return; if (v.rear && v.engine) { // marcha atrás y recto hasta un punto [x, y, m/s]: frena si hay gente nuestra detrás
      const [tx, ty, max] = v.rear, e = angDiff(Math.atan2(ty - v.y, tx - v.x), v.h + Math.PI), c = v.cos, s = v.sin, bx = v.x - c * (v.def.L / 2 + 1.4), by = v.y - s * (v.def.L / 2 + 1.4), stop = near(this.g, bx, by, 1.5).some((a) => a.alive && a.veh !== v && a.team === d.team && dist(a.x, a.y, bx, by) < 1.6); C.hand = 0; C.brake = stop ? 1 : 0; C.thr = stop || v.vf < -max ? 0 : -0.75; C.steer = clamp(-e * 2.6 - v.st * 0.3, -1, 1); return; }
    if (v.pilot) this.steerTo(v, dt); else { C.thr = C.steer = 0; C.brake = 0.5; C.hand = 0; if (v.backT > 0) { v.backT -= dt; v.pilot = null; if (this.backOk(v)) { C.brake = 0; C.thr = -0.75; } } else if (v.turnTo !== undefined && v.def.drive.kind === 'tracks' && v.engine) { const e = angDiff(v.turnTo, v.h); if (Math.abs(e) > 0.09) { C.brake = 0; C.steer = clamp(e * 2.2, -1, 1); } } }
  }
  // marcha atrás a ciegas: solo si detrás hay sitio
  backOk(v) { this._nb = this.list.filter((u) => u !== v && !u.asleep && dist(u.x, u.y, v.x, v.y) < 14); this._mn = false; const c = v.cos, s = v.sin; for (const e of [0.3, 1.2, 2.2]) if (!this.fits(v, v.x - c * e, v.y - s * e, v.h, 0.1, true)) return false; const bx = v.x - c * (v.def.L / 2 + 1.5), by = v.y - s * (v.def.L / 2 + 1.5); return !near(this.g, bx, by, 1.6).some((a) => a.alive && a.veh !== v && dist(a.x, a.y, bx, by) < 1.7 && a.team === (v.driver ? v.driver.team : 1)); }
  // ================================================================ choques con el mundo
  // celdas sólidas a la altura del vehículo que pisa su contorno en esa postura
  probe(v, x, y, h, smash) {
    const W = this.g.world, c = Math.cos(h), s = Math.sin(h), D = v.def, out = { n: 0, x: 0, y: 0, nx: 0, ny: 0, m: 0 }; let last = -9;
    for (const q of v.outline) { const X = x + c * q[0] - s * q[1], Y = y + s * q[0] + c * q[1], cx = Math.floor(X * 8), cy = Math.floor(Y * 8), i = W.at(cx, cy); if (i === last) continue; last = i;
      if (i < 0) { if (v.edge) continue; /* el de la extracción entra y sale por el borde del mapa */ out.n++; out.x += X; out.y += Y; out.nx += c * q[2] - s * q[3]; out.ny += s * q[2] + c * q[3]; out.edge = 1; continue; } if (!this.solid(W, i, D)) continue;
      if (smash) { const k = this.g.propAt(i), p = k >= 0 && this.g.prop(k); if (p && p.hp > 0) { (out.break || (out.break = new Set())).add(k); continue; } }
      out.n++; out.x += X; out.y += Y; out.m = W.smat[i] || out.m; let nx = 0, ny = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const j = W.at(cx + a, cy + b); if (j >= 0 && !this.solid(W, j, D)) { nx += a; ny += b; } }
      const l = Math.hypot(nx, ny); if (l > 0.5) { out.nx += nx / l; out.ny += ny / l; } else { out.nx += c * q[2] - s * q[3]; out.ny += s * q[2] + c * q[3]; } }
    // hojas de puerta y de portón abiertas: también son sólidas
    const DL = this.g.doors ? this.g.doors.L : []; for (const l of DL) { if (Math.hypot(l.hx - x, l.hy - y) > v.rad + l.d.w) continue; let nx = l.hy - l.ey, ny = l.ex - l.hx; const k = Math.hypot(nx, ny); nx /= k; ny /= k; if ((x - l.hx) * nx + (y - l.hy) * ny < 0) { nx = -nx; ny = -ny; } for (let t = 0.1; t <= 1; t += 0.15) { const X = l.hx + (l.ex - l.hx) * t, Y = l.hy + (l.ey - l.hy) * t, lx = (X - x) * c + (Y - y) * s, ly = (Y - y) * c - (X - x) * s; if (Math.abs(lx) < D.L / 2 && Math.abs(ly) < D.W / 2) { out.n++; out.x += X; out.y += Y; out.nx += nx; out.ny += ny; out.m = l.d.mat; } } }
    return out;
  }
  // ¿le estorba esa celda? Lo más bajo que sus bajos pasa por debajo; un dintel o una losa por debajo de su techo, no
  solid(W, i, D) { if (W.block[i]) return W.top[i] > D.clear; if (!(W.hi[i] > W.lo[i]) || W.top[i] <= W.hi[i] + 0.02 || W.hi[i] >= D.H - 0.05) return false; const m = SMP[W.smat[i]]; return !!m && !!m.block; }
  advance(v, dt) {
    const n = clamp(Math.ceil((v.speed + Math.abs(v.w) * v.rad) * dt / 0.09), 1, 8), h = dt / n, m = v.def.mass; v.hitWall = false;
    for (let k = 0; k < n; k++) {
      const nx = v.x + v.vx * h, ny = v.y + v.vy * h, nh = v.h + v.w * h, q = this.probe(v, nx, ny, nh, v.speed > 2.4 || v.wasIn);
      if (q.break) for (const id of q.break) this.smash(v, id);
      if (q.n) { const cur = this.probe(v, v.x, v.y, v.h); v.wasIn = cur.n > 0; if (q.n >= Math.max(1, cur.n)) {
        const l = Math.hypot(q.nx, q.ny) || 1, ax = q.nx / l, ay = q.ny / l, px = q.x / q.n, py = q.y / q.n; const dv = this.bounce(v, px, py, ax, ay, 0.1, 0.35); v.hitWall = true; if (dv > 1.2) this.crash(v, px, py, ax, ay, dv, q.edge ? 0 : q.m);
        // despegarse un poco de la pared, para poder seguir rozándola
        for (const e of [0.012, 0.03]) { const t = this.probe(v, v.x + ax * e, v.y + ay * e, v.h); if (t.n <= cur.n) { v.x += ax * e; v.y += ay * e; break; } } continue; } } else v.wasIn = false;
      v.x = nx; v.y = ny; v.h = nh;
    }
    const W = this.g.world; const o = v.edge ? 25 : -1; v.x = clamp(v.x, -o, W.wm + o); v.y = clamp(v.y, -o, W.hm + o);
  }
  // choque con algo que no se mueve: devuelve el cambio de velocidad en el punto
  bounce(v, px, py, nx, ny, e, f) {
    const rx = px - v.x, ry = py - v.y, m = v.def.mass, [ux, uy] = v.velAt(px, py), vn = ux * nx + uy * ny; if (vn >= 0) return 0; const rn = rx * ny - ry * nx, j = -(1 + e) * vn / (1 / m + rn * rn / v.I); this.push(v, j * nx, j * ny, px, py);
    const tx = -ny, ty = nx, vt = ux * tx + uy * ty, rt = rx * ty - ry * tx, jt = clamp(-vt / (1 / m + rt * rt / v.I), -f * j, f * j); this.push(v, jt * tx, jt * ty, px, py); return j / m;
  }
  push(v, jx, jy, px, py) { const m = v.def.mass; v.vx += jx / m; v.vy += jy / m; v.w += ((px - v.x) * jy - (py - v.y) * jx) / v.I; v.rest = 0; }
  smash(v, id) { const g = this.g, p = g.prop(id); if (!p || g.brokenIds.has(id)) return; g.breakProp(id); v.vx *= 0.97; v.vy *= 0.97; if (this.auth) { g.net?.send({ t: 'prop', k: id }); g.noise(p.x, p.y, 25, 'impact', v.driver); } else g.net.toHost({ t: 'vprop', v: v.id, k: id }); }
  // lo que un golpe de dv m/s le hace al vehículo y a quien va dentro. Lo decide el anfitrión
  crash(v, px, py, nx, ny, dv, mat) {
    const g = this.g; g.audio?.vehicle?.crash(v, px, py, dv, mat); if (dv > 2) g.fx.impact(px, py, 0.7, 'metal', 0x8a8a84, nx, ny, false); if (v.seats.includes(g.player?.a)) g.fx.shake(clamp(dv * 0.05, 0, 0.6));
    { const ly = v.toLocal(px, py)[1]; if (dv > 4 && Math.abs(ly) > v.def.W / 2 - 0.3 && mat !== SM.VEHICLE) v.rollV += sgn(ly) * (dv - 4) * 0.75 * v.def.cg[2]; } // tropezar de costado
    if (!this.auth) { if (dv > 2) g.net.toHost({ t: 'vhit', v: v.id, x: +px.toFixed(2), y: +py.toFixed(2), nx: +nx.toFixed(2), ny: +ny.toFixed(2), dv: +dv.toFixed(2) }); return; }
    this.damageHit(v, px, py, dv); g.noise(px, py, clamp(12 + dv * 6, 12, 80), 'impact', v.driver);
  }
  damageHit(v, px, py, dv) {
    const [lx, ly] = v.toLocal(px, py), D = v.def, soft = 1 / Math.sqrt(D.mass / 2150); if (dv > 2.2) { v.dents.push([+clamp(lx, -D.L / 2, D.L / 2).toFixed(2), +clamp(ly, -D.W / 2, D.W / 2).toFixed(2), +clamp(dv * 0.09, 0.15, 0.8).toFixed(2)]); if (v.dents.length > 14) v.dents.shift(); v.dirty = true; }
    if (dv > 3.5) for (const c of D.comps) { const b = c.box, d = Math.hypot(Math.max(b[0] - lx, 0, lx - b[1]), Math.max(b[2] - ly, 0, ly - b[3])); if (d < 0.75) v.harm(c.id, (dv - 3.5) * 0.045 * (1 - d) * soft * (c.id === 'radiator' ? 2.2 : c.wheel ? 0.8 : 1), 'golpe'); }
    if (dv > 5) { D.panels.forEach((p, i) => { if ((p.m === SM.GLASS) && !v.wear[i] && dv > 6.5) { v.wear[i] = 1; v.dirty = true; } }); D.doors.forEach((d, i) => { const [hx, hy] = d.hinge; if (Math.hypot(hx - lx, hy - ly) < 1.1 && S.next() < (dv - 5) * 0.09) { v.doors[i].jam = true; v.dirty = true; } });
      for (const a of v.seats) if (a && a.alive) this.jolt(a, v, dv, lx, ly); if (dv > 9 && S.next() < 0.5) v.stopEngine(); }
  }
  jolt(a, v, dv, lx, ly) { const s = v.def.seats[a.seat], open = s && s.open, k = (dv - 5) * (open ? 3.2 : 2) * (0.8 + S.next() * 0.4); if (k <= 0) return; a.supp = 1; this.hurt(a, S.next() < 0.5 ? 'thorax' : 'stomach', k * 1.4, v); this.hurt(a, S.next() < 0.5 ? 'legL' : 'legR', k * 1.2, v); if (dv > 11) this.hurt(a, 'head', (dv - 11) * 2.4, v); }
  // daño sin herida abierta: golpes y quemaduras
  hurt(a, part, dmg, v, by, cause = 'golpe') { if (!a.alive || dmg <= 0 || a.god || a.ghost) return; const g = this.g; if (a.remote && a.human) { g.net.link(a.owner)?.send({ t: 'blunt', part, dmg: +dmg.toFixed(1), c: cause, s: by ? by.id : 0 }); return; } const H = a.health; H.p[part] -= dmg; H.pain = Math.min(1, H.pain + dmg * 0.012); if (/leg|arm/.test(part) && dmg > 22 && S.next() < dmg / 70) H.frac.add(part); a.lastHit = { part, E: 600, dx: Math.cos(v ? v.h : 0), dy: Math.sin(v ? v.h : 0), pen: false }; if (H.p.head <= 0 || H.p.thorax <= 0) { H.dead = true; H.cause = cause === 'fuego' ? 'quemaduras' : cause === 'atropello' ? 'atropello' : 'atropello o choque'; } a.onHit && a.onHit({ pen: false, prot: '', part, dmg }, by || null); if (H.dead) a.die(v ? v.h : 0, by || null); }
  onTip(v) { const g = this.g; g.audio?.vehicle?.crash(v, v.x, v.y, 7, SM.STONE); if (!this.auth) { g.net.toHost({ t: 'vtip', v: v.id, k: v.over }); return; } this.tipped(v); }
  tipped(v) { v.dirty = true; v.dents.push([0, v.over * v.def.W / 2, 0.8]); for (const a of v.seats) if (a && a.alive) { this.hurt(a, 'thorax', rnd(8, 22), v); this.hurt(a, 'armL', rnd(8, 25), v); } v.harm('radiator', 0.3); v.def.panels.forEach((p, i) => { if (p.m === SM.GLASS && S.next() < 0.7) v.wear[i] = 1; }); }
  onBroken(v, id) { const g = this.g, [x, y] = v.toWorld((v.def.comps.find((c) => c.id === id) || { box: [0, 0, 0, 0] }).box[0], 0); g.audio?.vehicle?.shot(v, id[0] === 'w' ? 'tire' : 'break'); g.events.emit('vehicleBroken', v, id); if (id === 'engine' || id === 'battery') g.fx.dustStep(x, y, 0x3a3a38); }
  // ================================================================ entre vehículos
  pairs() {
    const L = this.list; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.asleep || b.asleep || (!a.moving && !b.moving)) continue; if (dist(a.x, a.y, b.x, b.y) > a.rad + b.rad) continue; const c = sat(a, b); if (!c) continue;
      const am = a.local, bm = b.local; if (!am && !bm) continue; const ma = a.def.mass, mb = b.def.mass, fa = am ? (bm ? mb / (ma + mb) : 1) : 0, fb = bm ? (am ? ma / (ma + mb) : 1) : 0;
      const ta = this.probe(a, a.x + c.nx * c.d * fa, a.y + c.ny * c.d * fa, a.h), tb = this.probe(b, b.x - c.nx * c.d * fb, b.y - c.ny * c.d * fb, b.h); if (!ta.n) { a.x += c.nx * c.d * fa; a.y += c.ny * c.d * fa; } if (!tb.n) { b.x -= c.nx * c.d * fb; b.y -= c.ny * c.d * fb; }
      const [ax, ay] = a.velAt(c.x, c.y), [bx, by] = b.velAt(c.x, c.y), vn = (ax - bx) * c.nx + (ay - by) * c.ny; if (vn >= 0) continue; const ra = (c.x - a.x) * c.ny - (c.y - a.y) * c.nx, rb = (c.x - b.x) * c.ny - (c.y - b.y) * c.nx, J = -1.15 * vn / (1 / ma + 1 / mb + ra * ra / a.I + rb * rb / b.I), tx = -c.ny, ty = c.nx, vt = (ax - bx) * tx + (ay - by) * ty, Jt = clamp(-vt * ma * mb / (ma + mb) * 0.5, -0.3 * J, 0.3 * J), jx = J * c.nx + Jt * tx, jy = J * c.ny + Jt * ty;
      if (am) this.push(a, jx, jy, c.x, c.y); if (bm) this.push(b, -jx, -jy, c.x, c.y); else if (!this.auth) this.g.net.toHost({ t: 'vram', v: b.id, by: a.id, jx: Math.round(-jx), jy: Math.round(-jy), x: +c.x.toFixed(2), y: +c.y.toFixed(2) });
      const da = J / ma, db = J / mb; if (Math.max(da, db) > 0.8) { if (am) this.crash(a, c.x, c.y, c.nx, c.ny, da, SM.VEHICLE); else if (this.auth && bm) this.damageHit(a, c.x, c.y, da); if (bm) this.crash(b, c.x, c.y, -c.nx, -c.ny, db, SM.VEHICLE); } }
  }
  // ================================================================ con las personas
  // saca a alguien del volumen del vehículo por el lado más cercano. Devuelve [nx, ny, x, y] si lo tocaba
  eject(v, a) {
    if (a.lying && v.speed > 0.2) return null; const D = v.def, [lx, ly] = v.toLocal(a.x, a.y), hl = D.L / 2 + a.r, hw = D.W / 2 + a.r; if (Math.abs(lx) >= hl || Math.abs(ly) >= hw) return null; const ex = hl - Math.abs(lx), ey = hw - Math.abs(ly); if (a.lying && Math.min(ex, ey) > 0.6) return null; const c = Math.cos(v.h), s = Math.sin(v.h); let nx = 0, ny = 0, d; if (ex < ey) { nx = sgn(lx) || 1; d = ex; } else { ny = sgn(ly) || 1; d = ey; }
    const X = c * nx - s * ny, Y = s * nx + c * ny; a.x += X * d; a.y += Y * d; return [X, Y];
  }
  blockActor(a) { // desde Actor.collide: a pie no se atraviesa un vehículo ni una puerta suya abierta
    for (const v of this.list) { if (v.asleep || Math.abs(a.x - v.x) > v.rad + 1.5 || Math.abs(a.y - v.y) > v.rad + 1.5) continue; this.eject(v, a);
      for (let i = 0; i < v.doors.length; i++) { const l = this.leaf(v, i); if (!l) continue; const ex = l[2] - l[0], ey = l[3] - l[1], t = clamp(((a.x - l[0]) * ex + (a.y - l[1]) * ey) / (ex * ex + ey * ey), 0, 1), qx = l[0] + ex * t, qy = l[1] + ey * t, dx = a.x - qx, dy = a.y - qy, d = Math.hypot(dx, dy), r = a.r + 0.04; if (d < r && d > 1e-4) { a.x += dx / d * (r - d); a.y += dy / d * (r - d); } } }
  }
  // Lo que hace daño es el vehículo que viene, no la persona que va: contra uno parado, por mucho que se corra, solo se choca y se para.
  // A paso de hombre empuja; a 20 km/h tira al suelo y deja magullado; a 30 rompe piernas; a 40 deja muy malherido; a 50 casi siempre mata.
  // Quien queda en el suelo ya no se aparta solo: el vehículo le pasa por encima, y si le pilla una rueda o una cadena, cuenta el peso
  people(v, dt) {
    const g = this.g, D = v.def; for (const a of near(g, v.x, v.y, v.rad + 0.8)) { if (!a.alive || a.veh || a.trans) continue; if (a.remote && !this.auth) continue; if (a.lying) { this.crush(v, a); continue; } const x0 = a.x, y0 = a.y, n = this.eject(v, a); if (!n) continue; if (a.remote) { a.x = x0; a.y = y0; } else a.collide(true);
      const [ux, uy] = v.velAt(a.x, a.y), come = ux * n[0] + uy * n[1], run = (a.vx || 0) * n[0] + (a.vy || 0) * n[1], rel = come - (come > 1.5 ? Math.max(-1.5, run) : Math.max(0, run)); if (!a.remote && run < 0 && come < 1.6) { a.vx -= n[0] * run; a.vy -= n[1] * run; } if (come < 1.6 || rel < 1.6) continue;
      const T = this.bumpT.get(a.id) ?? -9; if (!a.remote) { a.vx += n[0] * rel * 0.85; a.vy += n[1] * rel * 0.85; } if (g.time - T < 0.6) continue; this.bumpT.set(a.id, g.time); g.audio?.vehicle?.shot(v, 'body', 0, rel); const k = 1 - 80 / (D.mass + 80) * 0.6; if (v.local) { v.vx *= k; v.vy *= k; } if (!this.auth || rel < 2.6) continue;
      // un frontal alto y plano (camión, blindado) pega en el tronco; un capó bajo, en las piernas
      const by = v.driver, tall = D.mass > 6000 ? 1 : 0, q = (rel - 2) ** 2 * (0.88 + S.next() * 0.24), leg = S.next() < 0.5 ? 'legL' : 'legR'; a.supp = 1; if (rel > 4.4) { a.fallT = g.time + 1.1 + Math.min(2.2, rel * 0.16) + S.next() * 0.5; a.act = null; if (a.gun.reload >= 0) a.gun.reload = -1; } if (rel > 5) { g.fx.blood(a.x, a.y, n[0], n[1], 1); if (v.dents.length < 14 && rel > 7 && D.mass < 6000) { const [lx, ly] = v.toLocal(a.x, a.y); v.dents.push([clamp(lx, -D.L / 2, D.L / 2), clamp(ly, -D.W / 2, D.W / 2), 0.25]); v.dirty = true; } }
      this.hurt(a, leg, q * (tall ? 1.1 : 1.5), v, by, 'atropello'); this.hurt(a, 'stomach', q * (tall ? 0.85 : 0.5), v, by, 'atropello'); this.hurt(a, 'thorax', q * (tall ? 0.95 : 0.7), v, by, 'atropello'); if (rel > 7) this.hurt(a, 'head', (rel - 7) ** 2 * 0.8 * (0.5 + S.next()), v, by, 'atropello'); if (rel > 9 && a.alive && a.health.bleeds.length < 4) a.health.bleeds.push({ part: 'stomach', rate: 6 + rel * 0.6, heavy: rel > 11, n: 1, age: 0 }); this.ranOver(v, a, by, rel); }
    for (const a of g.actors) { if (a.alive || a.gone || a.veh || v.speed < 0.6 || Math.abs(a.x - v.x) > v.rad || Math.abs(a.y - v.y) > v.rad) continue; const T = this.bumpT.get(a.id) ?? -9; if (g.time - T < 0.7 || !this.under(v, a)) continue; this.bumpT.set(a.id, g.time); g.audio?.vehicle?.shot(v, 'body', 0, 1.6); g.fx.blood(a.x, a.y, Math.cos(v.h), Math.sin(v.h), 1); v.jolt = 1; } // un cuerpo: el golpe seco bajo la rueda
  }
  // ¿le pasa una rueda o una cadena por encima?
  under(v, a) { const [lx, ly] = v.toLocal(a.x, a.y); return v.def.comps.some((c) => c.wheel && Math.abs(lx - (c.track ? (c.box[0] + c.box[1]) / 2 : c.x)) < (c.track ? (c.box[1] - c.box[0]) / 2 : c.r + 0.15) && Math.abs(ly - c.y) < c.w / 2 + 0.28); }
  crush(v, a) { const g = this.g; if (v.speed < 0.35) return; const T = this.bumpT.get(a.id) ?? -9; if (g.time - T < 0.4 || !this.under(v, a)) return; this.bumpT.set(a.id, g.time); g.audio?.vehicle?.shot(v, 'body', 0, 4); v.jolt = 1; g.fx.blood(a.x, a.y, Math.cos(v.h), Math.sin(v.h), 1); if (!this.auth) return; const m = Math.min(3.4, v.def.mass / 2600), by = v.driver, r = S.next(), p = r < 0.4 ? 'thorax' : r < 0.6 ? 'stomach' : r < 0.8 ? 'legL' : 'legR'; this.hurt(a, p, 42 * m, v, by, 'atropello'); this.hurt(a, p === 'thorax' ? 'stomach' : 'thorax', 14 * m, v, by, 'atropello'); a.fallT = Math.max(a.fallT || 0, g.time + 2.5); this.ranOver(v, a, by, 5); }
  ranOver(v, a, by, rel) { const g = this.g; if (by && by.isPlayer && a.team === 0 && a !== by && g.time - (this.sorryT ?? -9) > 4) { this.sorryT = g.time; g.hud?.toast('Has atropellado a uno de los tuyos'); } if (a.ai && a.alive && by && by.team !== a.team) a.ai.hear?.(v.x, v.y, 30, 'shot', by); g.events.emit('ranOver', a, v, by, rel); }
  // ================================================================ puertas
  // hoja abierta (o entreabierta), en el mundo: [x0, y0, x1, y1]; null si está cerrada o es un portón que cae
  leaf(v, i) { const d = v.doors[i], D = v.def.doors[i]; if (D.drop || d.ang < 0.12) return null; const a = D.dir + D.swing * d.ang * D.max, [x0, y0] = D.hinge, p = v.toWorld(x0, y0), q = v.toWorld(x0 + Math.cos(a) * D.len, y0 + Math.sin(a) * D.len); return [p[0], p[1], q[0], q[1]]; }
  toggleDoor(v, i, by, open = !v.doors[i].open) { const d = v.doors[i], g = this.g; if (d.jam || d.open === open) return false; if (open && this.doorBlocked(v, i)) { if (by && by.isPlayer) g.hud?.toast('No hay sitio para abrir la puerta'); return false; } d.open = open; d.auto = 0; v.dirty = true; g.audio?.vehicle?.shot(v, open ? 'open' : 'pull', i); g.noise(v.x, v.y, 9, 'door', by); return true; }
  doorBlocked(v, i) { const D = v.def.doors[i], W = this.g.world; if (D.drop) return false; const a = D.dir + D.swing * D.max * 0.7; for (const k of [0.6, 0.95]) { const [x, y] = v.toWorld(D.hinge[0] + Math.cos(a) * D.len * k, D.hinge[1] + Math.sin(a) * D.len * k), j = W.idx(x, y); if (j < 0 || (W.block[j] && W.top[j] > 0.8)) return true; } return false; }
  // ================================================================ subir, bajar y cambiar de plaza
  // acceso libre más cercano a pie. seat: plaza preferida
  accessNear(a, v, seat) { const D = v.def; let best = null; D.access.forEach((A, k) => { const [x, y] = v.toWorld(...A.out), d = dist(a.x, a.y, x, y), j = A.door !== undefined && v.doors[A.door].jam && !v.doors[A.door].open; if (d > REACH || j) return; const s = seat !== undefined ? (A.seats.includes(seat) && this.empty(v, seat) ? seat : -1) : A.seats.find((q) => this.empty(v, q)) ?? -1; if (!best || d < best.d) best = { v, k, d, seat: s, A }; }); return best; }
  nearest(a) { let best = null; for (const v of this.list) { if (v.asleep || Math.abs(v.x - a.x) > v.rad + 2 || Math.abs(v.y - a.y) > v.rad + 2) continue; const q = this.accessNear(a, v); if (q && (!best || q.d < best.d)) best = q; } return best; }
  empty(v, s) { const a = v.seats[s]; return !v.res[s] && (!a || (!a.alive && !a.pull)); }
  // cómo llegar a pie a una plaza concreta: el acceso libre más corto. { k, x, y } o null
  approach(a, v, s) { let b = null; v.def.access.forEach((A, k) => { if (!A.seats.includes(s) || (A.door !== undefined && v.doors[A.door].jam && !v.doors[A.door].open)) return; const p = this.spot(v, k); if (!p) return; const d = dist(a.x, a.y, p[0], p[1]) + (A.climb ? 1.5 : 0) + A.seats.indexOf(s) * 0.3; if (!b || d < b.d) b = { k, d, x: p[0], y: p[1] }; }); return b; }
  can(a, v, k, s) { return a.alive && !a.downed && !a.veh && !a.trans && !a.mount && !v.dead && v.def.access[k] && v.def.access[k].seats.includes(s) && this.empty(v, s) && v.speed < 1.5 && !(v.over) && dist(a.x, a.y, ...v.toWorld(...v.def.access[k].out)) < REACH + 0.6; }
  // punto exterior de un acceso, si se puede poner alguien de pie ahí
  spot(v, k) { const W = this.g.world, A = v.def.access[k]; for (const e of [0, 0.35, -0.35, 0.7, -0.7]) { const o = A.out, side = Math.abs(o[1]) > Math.abs(o[0]) * 0.5, [x, y] = v.toWorld(o[0] + (side ? e : 0), o[1] + (side ? 0 : e)); let ok = W.loadedAt(x, y); for (const [dx, dy] of [[0, 0], [0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]]) { const i = W.idx(x + dx, y + dy); if (i < 0 || W.block[i]) ok = false; } if (ok && !this.list.some((u) => u !== v && !u.asleep && inside(u, x, y, 0.25))) return [x, y]; } return null; }
  // peticiones: en un invitado van al anfitrión; devuelven false si no puede ser
  board(a, v, k, s) { if (!this.can(a, v, k, s)) return false; { const c = v.seats[s]; if (c && !c.alive) return c.pull ? false : this.askPull(a, { v, k, s, o: c }); } if (!this.auth) { this.g.net.toHost({ t: 'vreq', a: 'in', v: v.id, k, s, by: a.id }); return true; } return this.begin(a, { v: v.id, k, s, d: 1 }); }
  leave(a, k) {
    const v = a.veh; if (!v || a.trans) return false; const g = this.g, me = a.isPlayer; if (v.speed > 6) { if (me) g.hud?.toast('Demasiado rápido para saltar'); return false; }
    const D = v.def, L = D.access.map((A, i) => i).filter((i) => D.access[i].seats.includes(a.seat) || (D.seats[a.seat].to || []).some((q) => D.access[i].seats[0] === q)).sort((p, q) => D.access[p].seats.indexOf(a.seat) - D.access[q].seats.indexOf(a.seat) || 0); const pref = L.filter((i) => D.access[i].seats[0] === a.seat).concat(L.filter((i) => D.access[i].seats[0] !== a.seat)); if (k !== undefined) pref.unshift(k);
    for (const i of pref) { const A = D.access[i], dr = A.door !== undefined && v.doors[A.door]; if (dr && dr.jam && !dr.open) continue; if (dr && !dr.open && this.doorBlocked(v, A.door)) continue; const p = this.spot(v, i); if (!p) continue; if (!this.auth) { g.net.toHost({ t: 'vreq', a: 'out', v: v.id, k: i, by: a.id }); return true; } return this.begin(a, { v: v.id, k: i, s: a.seat, d: -1, p }); }
    if (me) g.hud?.toast('Salida bloqueada: ninguna puerta tiene sitio'); return false;
  }
  shift(a, s) { const v = a.veh; if (!v || a.trans || s === a.seat || !v.def.seats[s] || !this.empty(v, s) || a.downed) return false; if (!v.def.seats[a.seat].to.includes(s)) { if (a.isPlayer) this.g.hud?.toast('No se llega a esa plaza desde aquí: hay que bajar'); return false; } if (!this.auth) { this.g.net.toHost({ t: 'vreq', a: 'seat', v: v.id, s, by: a.id }); return true; } return this.begin(a, { v: v.id, k: 0, s, d: 0 }); }
  // de qué manera se entra por un acceso: por una puerta normal o blindada, por el portón, trepando por el costado, por la compuerta de un blindado o por su techo
  how(D, A) { return !A ? '' : A.climb ? (D.body.ifv ? 'roof' : 'side') : D.doors[A.door].drop ? 'gate' : D.body.ifv ? 'rear' : D.doors[A.door].heavy ? 'heavy' : 'door'; }
  // cuánto tarda y cómo va: con prisa (bajo el fuego, o el vehículo ardiendo o perdido), o malherido
  pace(a, v, A, d) { const H = a.health, hurt = H.legFactor() < 0.9 || H.armFactor() > 1.35, hurry = a.supp > 0.35 || v.fire > 0.15 || v.dead; return { u: ({ door: 1.35, heavy: 1.75, gate: 1.6, side: 1.7, rear: 1.45, roof: 2 }[this.how(v.def, A)] || 1.3) * (d < 0 ? 0.88 : 1) * (hurry ? 0.72 : 1) * (hurt ? 1.35 : 1), f: (hurry ? 1 : 0) | (hurt ? 2 : 0) }; }
  // empieza el movimiento (en todas las máquinas a la vez que en el anfitrión)
  begin(a, m) {
    const v = this.get(m.v), g = this.g, D = v.def, S1 = D.seats[m.s]; if (m.d >= 0) { const c = v.seats[m.s]; if (c && !c.alive) this.dump(v, m.s); }
    const A = D.access[m.k]; if (m.d !== 0 && (this.auth || !m.u)) Object.assign(m, this.pace(a, v, A, m.d)); if (this.auth) g.net?.send(Object.assign({ t: 'vb', a: a.id }, m)); if (a.mount) a.mount.dismount(); a.act = null; if (a.gun.reload >= 0) a.gun.reload = -1; a.glMode = false; a.ads = a.sprint = false;
    if (m.d >= 0) v.res[m.s] = a.id; if (m.d <= 0 && a.seat === 0 && a.veh === v) v.pilot = null; v.rest = 0; a.trans = { v, k: m.k, s: m.s, d: m.d, t: 0, from: v.toLocal(a.x, a.y), z0: m.d > 0 ? 0 : D.seats[a.seat].z, dur: m.d === 0 ? 1.0 : m.u, f: m.f || 0, how: m.d === 0 ? '' : this.how(D, A), out: m.p ? v.toLocal(...m.p) : A && A.out, seat0: a.seat };
    { const q = m.d < 0 ? a.seat : m.s; if (a.trans.how === 'roof' && v.hatch && D.seats[q].hatch && !v.hatch[q]) { v.hatch[q] = 1; a.trans.lid = q; g.audio?.play('veh_open_h', a.x, a.y, { gain: 0.45, wet: 0.3, rate: 1.2 }); } } // la escotilla se abre para pasar y se cierra detrás
    if (m.d !== 0 && A.door !== undefined) { const d = v.doors[A.door]; if (!d.open) { d.open = true; d.auto = a.trans.dur + 0.55; g.audio?.vehicle?.shot(v, 'open', A.door); } else if (d.auto) d.auto = a.trans.dur + 0.55; } else if (m.d !== 0) g.audio?.foley('gear', a.x, a.y, 0.8); v.dirty = true; return true;
  }
  trans(v, dt) { // avance de quienes están subiendo, bajando o cambiándose
    for (const a of this.g.actors) { const T = a.trans; if (!T || T.v !== v) continue; const D = v.def, A = D.access[T.k], dr = T.d !== 0 && A.door !== undefined ? v.doors[A.door] : null; if (!a.alive) { this.cut(a); continue; }
      if (T.d > 0 && v.speed > 2.5) { this.cut(a); continue; } if (dr && dr.ang < 0.55 && T.t > (T.d > 0 ? 0.3 : 0.15)) { if (dr.jam && !dr.open) this.cut(a); continue; } const t0 = T.t; T.t += dt / T.dur; const q = clamp(T.t, 0, 1); let x, y, z;
      if (T.d === 0) { const s = this.seatAt(v, T.s), e = q * q * (3 - 2 * q); x = T.from[0] + (s.x - T.from[0]) * e; y = T.from[1] + (s.y - T.from[1]) * e; z = T.z0 + (s.z - T.z0) * e; }
      else { const s = this.seatAt(v, T.d > 0 ? T.s : T.seat0), I = T.d > 0, up = { side: Math.max(s.z, 0.85) + 0.15, roof: 1.4, gate: s.z * 0.95 }[T.how] ?? s.z * 0.6, pts = I ? [T.from, A.out, A.out, A.via, [s.x, s.y]] : [T.from, T.from, A.via, T.out, T.out], zs = I ? [0, 0, 0, up, s.z] : [T.z0, T.how === 'roof' ? 1.35 : T.z0, up, 0, 0], ks = I ? [0, 0.24, 0.36, 0.7, 1] : [0, 0.16, 0.5, 0.86, 1]; let i = 0; while (i < 3 && q > ks[i + 1]) i++; const w = clamp((q - ks[i]) / (ks[i + 1] - ks[i]), 0, 1), f = T.how === 'side' || T.how === 'gate' || T.how === 'roof' ? w * w * (3 - 2 * w) : w; // al trepar, cada tramo arranca y frena
        { const m = I ? 0.4 : 0.86; if (t0 < m && T.t >= m && T.how !== 'door' && T.how !== 'heavy') { const g = this.g; if (I) g.audio?.foley('rl_cloth', a.x, a.y, 1.8); else { g.audio?.foley('gear', a.x, a.y, T.f & 2 ? 0.6 : 1.1); if (this.auth) g.noise(a.x, a.y, T.f & 2 ? 4 : 8, 'step', a); } } } x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f; y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f; z = zs[i] + (zs[i + 1] - zs[i]) * f; }
      T.pos0 = T.pos || [x, y]; T.pos = [x, y]; T.z = z; const [X, Y] = v.toWorld(x, y), dx = X - a.x, dy = Y - a.y; a.px = a.x; a.py = a.y; a.x = X; a.y = Y; a.zs = [z, z + 1.35]; a.vx = v.vx + 0.01; a.vy = v.vy; a.speed = Math.hypot(dx, dy) / dt; if (Math.hypot(dx, dy) > 0.004 && !a.isPlayer) a.aim = Math.atan2(dy, dx);
      if (T.t >= 1) this.finish(a); }
  }
  finish(a) {
    const T = a.trans, v = T.v; a.trans = null; this.lid(T); if (T.d <= 0 && a.veh) { v.seats[T.seat0] = null; } if (T.d >= 0) { v.res[T.s] = 0; this.sit(v, T.s, a); }
    else { a.veh = null; a.seat = -1; a.zs = null; a.vx = v.vx; a.vy = v.vy; a.collide(true); if (this.auth && v.speed > 2) { const k = (v.speed - 1.6) * 6; this.hurt(a, 'legL', k, v); this.hurt(a, 'legR', k * 0.8, v); } }
    v.dirty = true;
  }
  sit(v, s, a) { v.seats[s] = a; a.veh = v; a.seat = s; if (a.human) v.by = a.id; const q = v.def.seats[s]; this.level(v, a); a.crouch = false; a.sprint = false; if (q.gun !== undefined) v.guns[q.gun].take(a); this.place(v, a); v.dirty = true; if (s === 0 && a.isPlayer) this.g.hud?.vehicleIn?.(v); }
  lid(T) { if (T.lid !== undefined && T.v.hatch) { T.v.hatch[T.lid] = 0; T.v.dirty = true; } }
  cut(a) { const T = a.trans, v = T.v; a.trans = null; this.lid(T); if (T.d >= 0) v.res[T.s] = 0; if (a.veh) { this.level(v, a); if (v.def.seats[a.seat].gun !== undefined && a.alive) v.guns[v.def.seats[a.seat].gun].take(a); } else { a.zs = null; if (a.alive) a.collide(true); } v.dirty = true; }
  // ================================================================ sacar a un caído (herido grave o muerto) de su plaza
  // el que está más a mano: primero los vivos. { v, k, s, o }; k = -1 si está volcado (se saca por arriba, por cualquier lado)
  casualty(a) {
    if (!a.alive || a.downed || a.veh || a.trans || a.mount) return null; let b = null; for (const v of this.list) { if (v.asleep || v.speed > 1 || v.fire > 0.75 || Math.abs(v.x - a.x) > v.rad + 2 || Math.abs(v.y - a.y) > v.rad + 2) continue; const D = v.def;
      v.seats.forEach((o, s) => { if (!o || (o.alive && !o.downed) || o.pull || o.trans) return; let k = -1, d = 1e9; if (v.over) { const [lx, ly] = v.toLocal(a.x, a.y); d = Math.hypot(Math.max(0, Math.abs(lx) - D.L / 2), Math.max(0, Math.abs(ly) - D.H / 2)); if (d > REACH) return; } else { D.access.forEach((A, i) => { const j = A.door !== undefined && v.doors[A.door].jam && !v.doors[A.door].open; if (j || !(A.seats.includes(s) || (D.seats[s].to || []).some((q) => A.seats.includes(q)))) return; const q = dist(a.x, a.y, ...v.toWorld(...A.out)) + (A.seats.includes(s) ? 0 : 0.4); if (q < d) { d = q; k = i; } }); if (d > REACH + 0.4) return; }
        const q = d + (o.alive ? 0 : 5) + (o.team === a.team ? 0 : 1); if (!b || q < b.q) b = { v, k, s, o, q }; }); } return b; }
  askPull(a, C) { if (!C || a.busy || (a.act && a.act.type === 'extract')) return false; if (!this.auth) { this.g.net.toHost({ t: 'vreq', a: 'pull', v: C.v.id, k: C.k, s: C.s, by: a.id }); return true; } return this.beginPull(a, { v: C.v.id, k: C.k, s: C.s }); }
  // t: 0 a 0,2 abre y se mete; hasta 0,36 lo agarra; después tira de él hacia fuera, de espaldas, y lo tiende
  beginPull(a, m) {
    const v = this.get(m.v), o = v && v.seats[m.s], g = this.g; if (!o || o.pull || (o.alive && !o.downed) || !a.alive || a.downed) return false; const D = v.def, S1 = this.seatAt(v, m.s), A = D.access[m.k]; let L;
    if (A) { const [ox, oy] = A.out, [ix, iy] = A.via, l = Math.hypot(ox - ix, oy - iy) || 1, ux = (ox - ix) / l, uy = (oy - iy) / l; L = { a0: [ox, oy], u: [ux, uy], p: [[S1.x, S1.y], [ix, iy], [ox + ux * 0.25, oy + uy * 0.25]] }; } else { const [lx, ly] = v.toLocal(a.x, a.y), e = sgn(ly) || 1, X = clamp(lx, -D.L / 2 + 0.6, D.L / 2 - 0.6), w = D.H / 2; L = { a0: [X, e * (w + 0.35)], u: [0, e], p: [[clamp(S1.x, -D.L / 2 + 0.5, D.L / 2 - 0.5), 0], [X, e * w * 0.6], [X, e * (w + 0.7)]] }; }
    if (this.auth) g.net?.send({ t: 'vp', a: a.id, v: v.id, k: m.k, s: m.s }); if (a.gun.reload >= 0) a.gun.reload = -1; a.ads = a.sprint = false; a.leanT = 0; a.path = null; const heavy = A && A.door !== undefined && D.doors[A.door].heavy, dur = 3.1 + (heavy ? 0.4 : 0) + (v.over ? 0.7 : 0);
    if (o.mount) o.mount.dismount(); a.act = { type: 'extract', t: 0, dur: 99, loop: true, target: o }; o.pull = { v, s: m.s, k: m.k, by: a, t: 0, dur, L, from: v.toLocal(a.x, a.y) }; v.rest = 0; v.dirty = true; if (A && A.door !== undefined) { const d = v.doors[A.door]; if (!d.open) { d.open = true; g.audio?.vehicle?.shot(v, 'open', A.door); } d.auto = 0; } g.audio?.foley('gear', a.x, a.y, 0.9); g.noise(v.x, v.y, 8, 'door', a); return true;
  }
  pulls(v, dt) {
    for (const o of v.seats) { const P = o && o.pull; if (!P) continue; const g = this.g, a = P.by, A = v.def.access[P.k], dr = A && A.door !== undefined ? v.doors[A.door] : null; if (!a.alive || a.downed || a.veh || v.speed > 2 || !a.act || a.act.type !== 'extract') { if (P.t > 0.62) this.pullEnd(v, o); else { o.pull = null; o.zs = [v.def.seats[P.s].z, v.def.seats[P.s].top]; if (a.act && a.act.type === 'extract') a.act = null; } continue; }
      if (dr && dr.ang < 0.55 && P.t > 0.16) { if (dr.jam && !dr.open) a.act = null; continue; } const t0 = P.t; P.t += dt / P.dur; const t = Math.min(1, P.t), L = P.L, ss = (q) => q * q * (3 - 2 * q), e0 = ss(clamp(t / 0.2, 0, 1)), e = ss(clamp((t - 0.36) / 0.64, 0, 1)), tug = Math.sin(e * 21) * 0.035 * (e > 0 && e < 1 ? 1 : 0); a.act.t = t;
      if (t0 < 0.3 && t >= 0.3) g.audio?.foley('rl_cloth', a.x, a.y, 2.2); if (t0 < 0.55 && t >= 0.55) g.audio?.foley('gear', a.x, a.y, 1); if (t0 < 0.8 && t >= 0.8) g.audio?.foley('bodyfall', a.x, a.y, 0.35);
      const back = 0.95 * e + tug, ax = P.from[0] + (L.a0[0] - P.from[0]) * e0 + L.u[0] * back, ay = P.from[1] + (L.a0[1] - P.from[1]) * e0 + L.u[1] * back, [AX, AY] = v.toWorld(ax, ay); a.px = a.x; a.py = a.y; a.x = AX; a.y = AY; a.vx = (a.x - a.px) / dt * 0.6; a.vy = (a.y - a.py) / dt * 0.6; a.speed = Math.hypot(a.vx, a.vy); a.crouch = t > 0.12;
      const u = e * (L.p.length - 1), i = Math.min(L.p.length - 2, u | 0), f = u - i, ox = L.p[i][0] + (L.p[i + 1][0] - L.p[i][0]) * f, oy = L.p[i][1] + (L.p[i + 1][1] - L.p[i][1]) * f, [X, Y] = v.toWorld(ox, oy), z = v.def.seats[P.s].z * (1 - e); o.px = o.x; o.py = o.y; o.x = X; o.y = Y; o.zs = [z, z + 1.3 - e * 0.75]; P.e = e; const [hx, hy] = v.toWorld(ax - L.u[0] * 0.1, ay - L.u[1] * 0.1); P.ang = Math.atan2(hy - Y, hx - X); a.aim = Math.atan2(Y - a.y, X - a.x); if (!o.alive) g.loot.move?.(o);
      if (t >= 1) this.pullEnd(v, o); }
  }
  pullEnd(v, o) { const P = o.pull, a = P.by, g = this.g; o.pull = null; v.seats[P.s] = null; o.veh = null; o.seat = -1; o.zs = null; o.vx = o.vy = 0; o.aim = P.ang ?? o.aim; v.dirty = true; if (a.act && a.act.type === 'extract') a.act = null; if (a.alive) { a.vx = a.vy = 0; a.collide(true); } if (o.alive) o.collide(true); else { if (o.fall) { o.fall.lying = 1; o.fall.aim = P.ang ?? o.aim; } g.loot.move?.(o); g.events.emit('fall', o); } g.audio?.foley('bodyfall', o.x, o.y, 0.6); }
  // un cuerpo que ocupa una plaza se saca por el acceso más cercano
  dump(v, s) { const a = v.seats[s]; if (!a) return; v.seats[s] = null; a.veh = null; a.seat = -1; a.zs = null; const L = v.def.access.map((A, i) => i).sort((p, q) => +!v.def.access[p].seats.includes(s) - +!v.def.access[q].seats.includes(s)); for (const k of L) { const p = this.spot(v, k); if (p) { a.x = a.px = p[0]; a.y = a.py = p[1]; break; } } this.g.loot.move?.(a); this.g.events.emit('fall', a); }
  remove(a) { a.pull = null; if (a.trans) this.cut(a); const v = a.veh; if (!v) return; if (a.mount) a.mount.dismount(); v.seats[a.seat] = null; a.veh = null; a.seat = -1; a.zs = null; v.dirty = true; }
  // sitio de una plaza en ejes del vehículo; la del artillero gira con su arma
  seatAt(v, i) { const s = v.def.seats[i], M = s.gun !== undefined ? v.guns[s.gun] : null; if (!M) return s; const [x, y] = M.stand(M.aim - v.h); return { x, y, z: s.z }; }
  // altura a la que va cada uno: con la escotilla abierta, de pie en el asiento y con medio cuerpo fuera
  level(v, a) { const q = v.def.seats[a.seat], k = hatchOpen(a) ? 0.52 : 0; a.zs = [q.z + k, q.top + k]; }
  setHatch(v, s, open, by) { const q = v.def.seats[s]; if (!q || !q.hatch || !v.hatch || !!v.hatch[s] === !!open || v.over) return false; if (!this.auth) { this.g.net.toHost({ t: 'vreq', a: 'esc', v: v.id, k: s, o: open ? 1 : 0, by: by ? by.id : 0 }); return true; } v.hatch[s] = open ? 1 : 0; v.dirty = true; const a = v.seats[s], [x, y] = v.toWorld(q.x, q.y); if (a && !a.trans) this.level(v, a); this.g.audio?.play(open ? 'veh_open_h' : 'veh_close_h', x, y, { gain: 0.5, wet: 0.3, rate: 1.2 }); if (this.auth) this.g.noise(x, y, 14, 'door', by); return true; }
  place(v, a) { const { x, y } = this.seatAt(v, a.seat), [X, Y] = v.toWorld(x, y); a.px = a.x; a.py = a.y; a.x = X; a.y = Y; a.vx = v.vx; a.vy = v.vy; a.speed = 0; const P = v.def.seats[a.seat].port; a.pv = null; if (!P) a.portK = 0; else if (!a.trans && a.alive && !a.downed) { const q = this.portAim(a, a.aim), t = 0.19 / Math.max(0.5, Math.abs(Math.sin(q - v.h))), o = v.toWorld(P[0], P[1]); a.pv = [o[0] + Math.cos(q) * t, o[1] + Math.sin(q) * t]; } } // pv: la boca, ya fuera de la chapa, en la línea del cañón
  // la tronera: meter el cañón lleva algo más de medio segundo; si no se usa en cuatro, se saca. Mientras está metido, el arma no pasa de su sector
  port(a, dt) { if (!a.pv) { a.portK = 0; return; } const t = this.g.time; if (a.ads || a.gun.recoil > 0.3) a.portT = t; const on = t - (a.portT ?? -9) < 4 && a.gun.reload < 0 ? 1 : 0; a.portK = clamp((a.portK || 0) + (on ? dt : -dt) / 0.6, 0, 1); a.aim = this.portAim(a, a.aim); }
  portAim(a, ang, m = 0) { const s = a.veh.def.seats[a.seat], c = (s.fire[0] + s.fire[1]) / 2, h = (s.fire[1] - s.fire[0]) / 2 + m; return a.veh.h + c + clamp(angDiff(ang, a.veh.h + c), -h, h); }
  seat(v, dt) {
    this.pulls(v, dt);
    for (const M of v.guns) { M.sync(); M.update(dt); if (M.user && (!M.user.alive || M.user.mount !== M)) M.user = null; }
    v.seats.forEach((a, i) => { if (!a) return; if (a.gone) { v.seats[i] = null; return; } if (!a.trans && !a.pull) { this.place(v, a); if (v.def.seats[i].port) this.port(a, dt); } if (a.alive && !a.isPlayer && a.seat === 0) a.aim = v.h + v.st * 0.6; else if (!a.alive) this.g.loot.move?.(a); });
  }
  // ¿puede disparar desde su plaza hacia donde apunta?
  canFire(a) { const s = a.veh.def.seats[a.seat]; if (a.trans) return false; if (a.mount) return a.mount.ok ? a.mount.ok() : true; if (!s || !s.fire) return false; if (s.port) { const w = a.gun.w; if (!a.pv || w.rocket || w.launcher) return false; a.portT = this.g.time; return a.portK >= 1 && Math.abs(angDiff(a.aim, this.portAim(a, a.aim))) < 0.02; } const r = angDiff(a.aim, a.veh.h); return r >= s.fire[0] && r <= s.fire[1] || (r + 6.283 >= s.fire[0] && r + 6.283 <= s.fire[1]) || (r - 6.283 >= s.fire[0] && r - 6.283 <= s.fire[1]); }
  // ================================================================ balas
  // primer panel o pieza que corta el tramo; b.vs recuerda lo que ya ha atravesado
  rayHit(ax, ay, az, bx, by, bz, b, len) {
    let best = null; for (const v of this.list) { if (v.asleep) continue; const ex = bx - ax, ey = by - ay, L2 = ex * ex + ey * ey, t = L2 > 0 ? clamp(((v.x - ax) * ex + (v.y - ay) * ey) / L2, 0, 1) : 0; if (Math.hypot(ax + ex * t - v.x, ay + ey * t - v.y) > v.rad + 1.2) continue;
      const own = b.owner && (b.owner.veh === v || (b.owner.trans && b.owner.trans.v === v)), t0 = own ? (3.4 - b.dist) / Math.max(len, 1e-6) : 0; if (t0 >= 1) continue; const q = this.cast(v, ax, ay, az, bx, by, bz, t0, b.vs, !own); if (q && (!best || q.t < best.t)) best = q; }
    return best;
  }
  // lo que pasa rasante por encima del casco de un vehículo alto (def.tall) da en su costado. Si roza la torre, o hay alguien asomado, primero
  // cuenta lo que de verdad hay ahí, y lo que no dé en nada se para en el lado contrario
  over(v, x0, y0, z0, dx, dy, dz, t0, skip) {
    const T = v.def.tall; let lo = -1e9, hi = 1e9, f = 0, e = 0; const S = [[x0, dx, T[0], T[1]], [y0, dy, T[2], T[3]]]; for (let k = 0; k < 2; k++) { const [p, d, a, b] = S[k]; if (Math.abs(d) < 1e-9) { if (p < a || p > b) return null; continue; } const m = (a - p) / d, n = (b - p) / d; if (Math.min(m, n) > lo) { lo = Math.min(m, n); f = k * 2 + (m < n ? 0 : 1); } if (Math.max(m, n) < hi) { hi = Math.max(m, n); e = k * 2 + (m < n ? 1 : 0); } } if (lo >= hi) return null;
    const M = v.guns[0], c = M ? M.o : null, l = Math.hypot(dx, dy), soft = (c && Math.abs((c.x - x0) * dy - (c.y - y0) * dx) / l < 0.85) || (v.hatch && Object.values(v.hatch).some(Boolean)) || this.g.actors.some((a) => a.trans && a.trans.v === v), t = soft ? hi : lo, k = soft ? e : f, z = z0 + dz * t; if (t < t0 || t > 1 || z >= T[4] || (!soft && z < (k === 1 ? 1.3 : 1.44))) return null;
    const i = v.def.panels.findIndex((p) => p.name === ['marco trasero izquierdo', 'glacis', 'costado superior izquierdo', 'costado superior derecho'][k]); if (i < 0 || (skip && skip.has(v.id * 256 + i))) return null; const C = v.cos, N = v.sin, n = k < 2 ? [-Math.sign(dx), 0] : [0, -Math.sign(dy)]; return { t, i, n: [C * n[0] - N * n[1], N * n[0] + C * n[1], 0] };
  }
  cast(v, ax, ay, az, bx, by, bz, t0, skip, tall) {
    const c = Math.cos(v.h), s = Math.sin(v.h), L = (x, y) => { const dx = x - v.x, dy = y - v.y; return [c * dx + s * dy, -s * dx + c * dy]; }, [x0, y0] = L(ax, ay), [x1, y1] = L(bx, by), dx = x1 - x0, dy = y1 - y0, dz = bz - az, D = v.def; let best = null;
    const add = (t, o) => { if (t < t0 || t > 1 || (best && t >= best.t)) return; best = Object.assign({ t, v, x: ax + (bx - ax) * t, y: ay + (by - ay) * t, z: az + dz * t }, o); };
    for (let i = 0; i < D.panels.length; i++) { const p = D.panels[i]; if (skip && skip.has(v.id * 256 + i)) continue;
      if (p.flat) { if (Math.abs(dz) < 1e-9) continue; const t = (p.z - az) / dz; if (t < t0 || t > 1) continue; const x = x0 + dx * t, y = y0 + dy * t; if (x < p.x0 || x > p.x1 || y < p.y0 || y > p.y1 || (p.hole && Math.hypot(x - p.hole[0], y - p.hole[1]) < p.hole[2])) continue; add(t, { i, p, n: [0, 0, dz > 0 ? -1 : 1] }); continue; }
      let [px, py] = p.a, [qx, qy] = p.b, z1 = p.z1; if (p.door !== undefined && v.doors[p.door].ang > 0.05) { const E = D.doors[p.door], k = v.doors[p.door].ang; if (E.drop) { if (k > 0.5) continue; } else { const r = E.swing * k * E.max, C = Math.cos(r), N = Math.sin(r), [hx, hy] = E.hinge, R = (x, y) => [hx + C * (x - hx) - N * (y - hy), hy + N * (x - hx) + C * (y - hy)]; [px, py] = R(px, py); [qx, qy] = R(qx, qy); } }
      if (p.turret !== undefined) { const M = v.guns[p.turret], r = M.o.ring ? M.rg : M.aim - v.h, C = Math.cos(r), N = Math.sin(r), R = (x, y) => [M.o.x + C * x - N * y, M.o.y + N * x + C * y]; [px, py] = R(px, py); [qx, qy] = R(qx, qy); }
      const sx = qx - px, sy = qy - py, den = dx * sy - dy * sx; if (Math.abs(den) < 1e-9) continue; const ux = px - x0, uy = py - y0, t = (ux * sy - uy * sx) / den, u = (ux * dy - uy * dx) / den; if (t < t0 || t > 1 || u < 0 || u > 1) continue; const z = az + dz * t; if (z < p.z0 || z > z1) continue; const l = Math.hypot(sx, sy); let nx = -sy / l, ny = sx / l; if (nx * dx + ny * dy > 0) { nx = -nx; ny = -ny; } const sl = (p.slope || 0) * Math.PI / 180; add(t, { i, p, n: [(c * nx - s * ny) * Math.cos(sl), (s * nx + c * ny) * Math.cos(sl), Math.sin(sl)] }); }
    for (let i = 0; i < D.comps.length; i++) { const q = D.comps[i]; if (skip && skip.has(v.id * 256 + 128 + i)) continue; if (q.door !== undefined && v.doors[q.door].ang > 0.3) continue; const B = q.box; let lo = 0, hi = 1, ok = true, X0 = x0, Y0 = y0, DX = dx, DY = dy; if (q.turret !== undefined) { const M = v.guns[q.turret], r = M.aim - v.h, C = Math.cos(r), N = Math.sin(r), px = x0 - M.o.x, py = y0 - M.o.y; X0 = C * px + N * py; Y0 = C * py - N * px; DX = C * dx + N * dy; DY = C * dy - N * dx; } for (const [o, d, a, b] of [[X0, DX, B[0], B[1]], [Y0, DY, B[2], B[3]], [az, dz, B[4], B[5]]]) { if (Math.abs(d) < 1e-9) { if (o < a || o > b) ok = false; continue; } let p = (a - o) / d, r = (b - o) / d; if (p > r) [p, r] = [r, p]; lo = Math.max(lo, p); hi = Math.min(hi, r); } if (!ok || lo > hi || hi < t0) continue; add(Math.max(lo, t0), { i, c: q, through: (hi - lo) * Math.hypot(bx - ax, by - ay, dz) }); }
    if (tall && D.tall && !v.over) { const o = this.over(v, x0, y0, az, dx, dy, dz, t0, skip); if (o) add(o.t, { i: o.i, p: D.panels[o.i], n: o.n }); } return best;
  }
  // resuelve el impacto de una bala. 0: se detiene, 1: sigue, 2: rebota (ya reorientada)
  bullet(b, h) {
    const v = h.v, g = this.g, vis = g.ballistics.vis; (b.vs || (b.vs = new Set())).add(v.id * 256 + (h.c ? 128 : 0) + h.i); v.rest = Math.min(v.rest, 1);
    if (h.c) { const dep = Math.min(b.E, h.c.res * h.through * (b.w.pen || 1)); if (!vis) { v.harm(h.c.id, dep / h.c.hp, 'bala'); if (tankish(h.c) && v.fuel > 1 && (b.tracer || b.w.ammo === 'b32') && S.next() < 0.3) this.ignite(v, 0.25); else if (h.c.id === 'engine' && v.hp.engine < 0.35 && S.next() < 0.08) this.ignite(v, 0.15); } b.E -= dep; if (!b.w.frag && h.c.id[0] !== 'w') g.audio?.impact('metal', h.x, h.y, h.z, false); return b.E > 25 ? 1 : 0; }
    const p = h.p, P = SMP[p.m], n = h.n, cosI = Math.abs(b.dx * n[0] + b.dy * n[1] + b.dz * n[2]), t = (b.p1 = b.p1 || p.name, p.t / 1000), glass = p.m === SM.GLASS;
    if (glass) { if (v.wear[h.i] >= 1) return 1; if (!vis) { v.wear[h.i] = 1; v.dirty = true; } g.audio?.vehicle?.shot(v, 'glass', 0, 1, h.x, h.y); g.fx.impact(h.x, h.y, h.z, 'glass', P.chip, n[0], n[1], false); b.E -= 40; return b.E > 25 ? 1 : 0; }
    const wear = v.wear[h.i] || 0, need = P.res * t / Math.max(0.24, cosI) * calF(b.w) * (b.w.pen || 1) * (1 - 0.6 * wear);
    if (P.hard > 0.3 && b.E < need * 1.6 && cosI < 0.42 && S.next() < P.hard * (1 - cosI)) { this.mark(b, h, P, true); const d = 2 * (b.dx * n[0] + b.dy * n[1] + b.dz * n[2]); b.dx -= d * n[0]; b.dy -= d * n[1]; b.dz -= d * n[2]; b.dx += rnd(-0.08, 0.08); b.dy += rnd(-0.08, 0.08); const l = Math.hypot(b.dx, b.dy, b.dz); b.dx /= l; b.dy /= l; b.dz /= l; b.E *= 0.45; b.v *= 0.7; b.ricos = (b.ricos || 0) + 1; return b.ricos > 2 ? 0 : 2; }
    this.mark(b, h, P, false); if (!vis && t > 0.002) v.wear[h.i] = clamp(wear + b.E / (P.res * t * calF(b.w) * 60 + 1), 0, 1); b.E -= need; b.lastPanel = p.name; if (b.E <= 25) return 0; b.thru = (b.thru || 0) + 1; return 1;
  }
  // señal en la chapa: dónde, en qué panel y si fue un rebote. hn cuenta todas, aunque solo se guarden las últimas
  pock(h, rico) { const v = h.v, [lx, ly] = v.toLocal(h.x, h.y); (v.holes || (v.holes = [])).push(rico ? [lx, ly, h.i, 1] : [lx, ly, h.i]); v.hn = (v.hn || 0) + 1; if (v.holes.length > 80) v.holes.shift(); }
  mark(b, h, P, rico) { const g = this.g, fr = b.w.frag; if (!fr || S.next() < 0.3) { g.fx.impact(h.x, h.y, h.z, P.fx, P.chip, h.n[0], h.n[1], rico); if (!fr || S.next() < 0.12) g.audio?.impact(P.snd, h.x, h.y, h.z, rico); } if (!fr && !g.ballistics.vis) { g.noise(h.x, h.y, 9, 'impact', b.owner, b); g.events.emit('vehicleHit', h.v, h, b); this.pock(h, rico); } else if (!fr) { this.pock(h, rico); } }
  // proyectil lento (cohete, 40 mm) contra un vehículo
  segHit(x0, y0, z0, x1, y1, z1, owner, flown) { let best = null; for (const v of this.list) { if (v.asleep || dist(v.x, v.y, x0, y0) > v.rad + 8 || (owner && owner.veh === v && flown < 4)) continue; const q = this.cast(v, x0, y0, z0, x1, y1, z1, 0, null, !(owner && (owner.veh === v || (owner.trans && owner.trans.v === v)))); if (q && (!best || q.t < best.t)) best = q; } return best; }
  // carga hueca: un chorro que atraviesa acero hasta agotarse y daña lo que encuentra en línea
  jet(h, dx, dy, dz, mm, owner) {
    const v = h.v; v.jetT = this.g.time; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; let left = mm, tk = 0, am = 0, x = h.x, y = h.y, z = h.z, skip = new Set(), pen = false, d0 = 0; const X = x + dx * 7, Y = y + dy * 7, Z = z + dz * 7; for (let k = 0; k < 24 && left > 0; k++) { const q = this.cast(v, x - dx * 0.01, y - dy * 0.01, z - dz * 0.01, X, Y, Z, 0, skip); if (!q) break; skip.add(v.id * 256 + (q.c ? 128 : 0) + q.i); if (q.c) { v.harm(q.c.id, clamp(left / 90, 0.3, 1.4) * (q.c.hp > 8000 ? 0.7 : 1), 'carga hueca'); left -= 25; if (tankish(q.c)) tk = 1; if (q.c.id === 'ammo') am = 1; } else { const P = SMP[q.p.m], c = Math.abs(dx * q.n[0] + dy * q.n[1] + dz * q.n[2]); left -= q.p.t * P.res / 230000 / Math.max(0.24, c); v.wear[q.i] = 1; if (left > 0) pen = true; } d0 = q.t; }
    if (this.auth && !v.god) this.gut(v, h, dx, dy, mm, left, pen, tk, am, owner); v.dirty = true; return pen;
  }
  // lo que hace dentro una carga hueca. En un blindado, si perfora: esquirlas y sobrepresión en un compartimento cerrado, y munición a los
  // lados de la tripulación. En los demás, la carga entera revienta contra una chapa de un milímetro (o el blindaje ligero del M1114): alcanza a
  // todos los que estén cerca de donde da. mm mide la carga: un cohete pasa de 150, la granada de 40 mm se queda en 65
  gut(v, h, dx, dy, mm, left, pen, tk, am, owner) {
    const ifv = !!D0(v).ifv, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, big = mm >= 120, q = clamp(mm / 260, 0, 1.15); if (ifv ? !pen : mm < 40) return;
    const deep = ifv ? 6 : 2.6, far = (x, y) => { const e = clamp((x - h.x) * ux + (y - h.y) * uy, 0, deep); return Math.hypot(h.x + ux * e - x, h.y + uy * e - y); }, S1 = () => S.next();
    if (big || !ifv) for (const c of v.def.comps) { if (c.wheel || c.turret !== undefined || c.id === 'ammo') continue; const [x, y] = v.toWorld((c.box[0] + c.box[1]) / 2, (c.box[2] + c.box[3]) / 2), e = far(x, y); v.harm(c.id, ifv ? 0.5 - e * 0.35 : q * (1.7 - e * 0.8), 'carga hueca'); }
    const f = ifv ? clamp(left / 220, 0.12, 1) : q; for (const a of v.seats.slice()) { if (!a || !a.alive || a.god) continue; const d = far(a.x, a.y); if (d < 0.42 && left > 0) { this.hurt(a, 'thorax', 60 + left * 0.5, v, owner, 'carga hueca'); if (!a.alive) continue; } const k = f * (ifv ? 1.6 - d * 0.42 : 1.6 - d * 0.74) * (0.75 + S1() * 0.5); if (k > 0.05) a.blast(k, h.x, h.y, owner); }
    if (tk && v.fuel > 1) this.ignite(v, big ? 0.9 : 0.5); else if (v.fuel > 1 && S1() < (big ? 0.5 : 0.12)) this.ignite(v, 0.35);
    // la munición del BMP va suelta alrededor de la torre: si el chorro la toca, casi siempre salta; si pasa cerca, a veces
    if (ifv) { const c = v.def.comps.find((o) => o.id === 'ammo'), near = c && far(...v.toWorld((c.box[0] + c.box[1]) / 2, (c.box[2] + c.box[3]) / 2)) < 1.1; if (S1() < (am ? 0.85 : near ? 0.35 : 0) * (big ? 1 : 0.35)) this.g.later(0.1 + S1() * 1.4, () => this.cookoff(v, owner)); }
    if (big && !v.dead && (v.hp.engine <= 0 || S1() < (ifv ? 0.6 : 0.8 * q))) { v.dead = true; v.hp.engine = 0; v.stopEngine(); }
  }
  blast(x, y, z, big, owner) { // onda cerca de vehículos: ruedas, cristales, y un empujón
    for (const v of this.list) { if (v.asleep) continue; const [lx, ly] = v.toLocal(x, y), D = v.def, d = Math.hypot(Math.max(Math.abs(lx) - D.L / 2, 0), Math.max(Math.abs(ly) - D.W / 2, 0)); if (d > 4.5) continue; const k = clamp(1 - d / 4.5, 0, 1) * big; for (const c of D.comps) if (c.wheel) { const e = c.track ? Math.hypot(clamp(lx, c.box[0], c.box[1]) - lx, c.y - ly) : Math.hypot(c.x - lx, c.y - ly); if (e < 1.7) v.harm(c.id, c.track ? (1.7 - e) * 0.3 * big : (1.7 - e) * 0.75 * big * 1500 / (c.hp + 400), 'explosión'); } if (k > 0.3) D.panels.forEach((p, i) => { if (p.m === SM.GLASS) v.wear[i] = 1; }); if (d < 0.4) { v.harm('radiator', 0.35 * big); v.harm('steering', 0.15 * big); } if (v.local) { const r = Math.hypot(v.x - x, v.y - y) || 1, j = 2600 * k; this.push(v, (v.x - x) / r * j, (v.y - y) / r * j, x, y); } v.dirty = true; }
  }
  // ================================================================ sistemas de un blindado de infantería
  crew(v, dt) {
    const g = this.g; if (v.smk > 0) { v.smk -= dt; v.smkT = (v.smkT || 0) - dt; if (v.smkT <= 0) { v.smkT = 1.5; const [x, y] = v.toWorld(v.def.exh[0], v.def.exh[1] + 0.8); g.fires?.smoke(x, y, 0, true); } if (v.smk <= 0) v.dirty = true; }
    if (!this.auth) return; if (v.fire > 0.12 && v.ext > 0 && !v.dead && v.hp.battery > 0.05) { v.extT = (v.extT || 0) + dt; if (v.extT > 2.2) { v.ext = 0; v.extT = 0; v.fire = Math.max(0, v.fire - 0.7); v.dirty = true; g.audio?.play('veh_brake_air', v.x, v.y, { gain: 1.1, wet: 0.3 }); const p = g.player.a; if (p.veh === v) g.hud?.toast(v.fire ? 'El extintor no basta: sigue ardiendo' : 'Extintor automático: fuego apagado'); } } else v.extT = 0;
    // la tripulación que no es una persona abre escotillas en calma y las cierra en cuanto hay tiros
    v.hatT = (v.hatT ?? S.next() * 2) - dt; if (v.hatT > 0) return; v.hatT = 0.5; const L = v.seats.filter((a) => a && a.alive && a.ai && !a.human), hot = v.fire > 0 || L.some((a) => a.supp > 0.08 || a.ai.visible || (a.ai.know && g.time - a.ai.know.t < 25) || (a.ai.squad && a.ai.squad.engaged && g.time - (a.ai.lastSeen ?? -99) < 25)); if (hot) v.hotT = g.time;
    v.def.seats.forEach((q, i) => { if (!q.hatch) return; const a = v.seats[i]; if (!a) { return; } if (a.trans || !a.alive || a.human || !a.ai || a.isPlayer) return; const want = q.gun === undefined && g.time - (v.hotT ?? -99) > 22; if (!!v.hatch[i] !== want && (want ? S.next() < 0.15 : S.next() < 0.7)) this.setHatch(v, i, want, a); });
  }
  // humo de cortina: gasóleo inyectado en el escape. Hace falta el motor en marcha y gasta combustible
  smokeOn(v) { if (!v.def.body.ifv || !v.engine || v.smk > 0 || v.fuel < 12 || g0(this, v)) return false; v.smk = 7; v.smkT = 0; v.smkL = this.g.time; v.fuel -= 9; v.dirty = true; return true; }
  // revienta la munición: la torre salta y no queda nadie
  cookoff(v, by) { if (v.blown || v.god || !this.auth) return; v.blown = 1; v.fire = 1; v.dead = true; v.stopEngine(); const a = S.next() * 6.283; v.toss = [+(Math.cos(a) * 2.1).toFixed(2), +(Math.sin(a) * 2.1).toFixed(2), +(S.next() * 6).toFixed(2)]; for (const id of ['engine', 'battery', 'gun', 'pkt', 'loader', 'traverse', 'sight', 'optic', 'ammo']) if (id in v.hp) v.hp[id] = 0; for (const o of v.seats.slice()) if (o && o.alive) this.hurt(o, 'thorax', 400, v, by, 'explosión'); v.dirty = true; this.g.explosives.explode(v.x, v.y, 0.9, by, 'rpg', undefined, 'cook'); }
  // ================================================================ fuego
  ignite(v, k) { if (v.dead || v.god || !this.auth) return; if (!v.fire) { this.g.audio?.vehicle?.shot(v, 'ignite'); v.dirty = true; } v.fire = Math.max(v.fire, k); }
  burn(v, dt) {
    const g = this.g; if (v.leak > 0 && v.fuel > 0) { v.fuel = Math.max(0, v.fuel - v.leak * dt * 0.9); if (this.auth && !v.fire && v.engine && v.hp.engine < 0.6 && S.next() < dt * 0.004) this.ignite(v, 0.2); } if (!v.fire) return;
    if (this.auth) { const feed = v.fuel > 0.5 ? 0.02 + v.leak * 0.05 : -0.05; v.fire = clamp(v.fire + feed * dt, 0, 1); v.fuel = Math.max(0, v.fuel - v.fire * dt * 0.35); if (v.fire <= 0) { v.fire = 0; v.dirty = true; return; }
      for (const id of ['engine', 'battery', 'steering', 'wFL', 'wFR', 'wRL', 'wRR']) if (id in v.hp) v.harm(id, v.fire * dt * (id[0] === 'w' ? 0.018 : 0.032), 'fuego'); v.fireT = (v.fireT || 0) - dt; if (v.fireT <= 0) { v.fireT = 0.6; if (v.fire > 0.3) for (const a of v.seats) if (a && a.alive) { this.hurt(a, 'thorax', 3.2 * v.fire, v, null, 'fuego'); this.hurt(a, S.next() < 0.5 ? 'legL' : 'armR', 4 * v.fire, v, null, 'fuego'); } }
      if (v.fire > 0.85 && !v.blown) { v.cook = (v.cook || 0) + dt; if (v.cook > 9 && D0(v).ifv) this.cookoff(v, null); else if (v.cook > 9 && v.fuel > 8) { v.cook = -99; v.fuel *= 0.2; for (const a of v.seats) if (a && a.alive) this.hurt(a, 'thorax', 90, v, null, 'fuego'); g.explosives.explode(v.x, v.y, 0.7, null, 'gl', undefined, 'fuel'); } }
      if (!v.dead && v.hp.engine <= 0 && v.hp.battery <= 0) { v.dead = true; v.stopEngine(); v.dirty = true; } }
  }
  // ================================================================ ruido, navegación y cobertura para la IA
  sound(v, dt) { if (!this.auth || !v.engine) return; v.noiseT = (v.noiseT || 0) - dt; if (v.noiseT > 0) return; v.noiseT = 0.7; const K = v.def.drive, q = (v.rpm - K.idle) / (K.red - K.idle), src = v.driver || v.seats.find((a) => a && a.alive); if (src) this.g.noise(v.x, v.y, (26 + 60 * clamp(q, 0, 1)) * (v.def.sound.size || 1), 'engine', src); }
  // parado de verdad: la rejilla de rutas (solo esa) lo rodea; al moverse se restaura
  stamp(v) { const W = this.g.world, L = [], r = v.rad + 0.6, x0 = Math.floor((v.x - r) * 4), x1 = Math.ceil((v.x + r) * 4), y0 = Math.floor((v.y - r) * 4), y1 = Math.ceil((v.y + r) * 4); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const n = W.nat(x, y); if (n < 0 || !W.nav[n] || !inside(v, (x + 0.5) / 4, (y + 0.5) / 4, 0.28)) continue; W.nav[n] = 0; L.push(x, y); } v.stamp = L; v.stampR = [x0, y0, x1, y1]; (W._cq || (W._cq = [])).push([x0, y0, x1, y1]); }
  unstamp(v) { const L = v.stamp; if (!L) return; v.stamp = null; const W = this.g.world; for (let k = 0; k < L.length; k += 2) { const n = W.nat(L[k], L[k + 1]); if (n >= 0 && W.walk[n]) W.nav[n] = 1; } (W._cq || (W._cq = [])).push(v.stampR); }
  // puertas sin ventanilla (las traseras del BMP) abiertas: tapan la vista de quien está de pie, hasta la altura `blind`. Las demás dejan ver
  // el casco, para la niebla de visión: lo que llega más alto que los ojos tapa. De pie se ve por encima de un Humvee; agachado, no. Solo
  // cuentan los lados por los que la mirada sale, para que el vehículo se vea entero
  bulks(eye, a) {
    const L = []; for (const v of this.list) { const T = v.over ? null : v.def.tall; if (v.asleep || a.veh === v || (a.trans && a.trans.v === v)) continue; let B = null, h = 0; if (T) { B = T; h = T[4]; } else for (const o of v.def.opq) if (o[4] > eye.z) { B = B ? [Math.min(B[0], o[0]), Math.max(B[1], o[1]), Math.min(B[2], o[2]), Math.max(B[3], o[3])] : o; h = Math.max(h, o[4]); } if (!B || eye.z >= h) continue;
      const [x, y] = v.toLocal(eye.x, eye.y); if (x > B[0] && x < B[1] && y > B[2] && y < B[3]) continue; const q = [[B[0], B[2]], [B[1], B[2]], [B[1], B[3]], [B[0], B[3]]].map((p) => v.toWorld(...p)), near = [y < B[2], x > B[1], y > B[3], x < B[0]]; for (let k = 0; k < 4; k++) { if (near[k]) continue; const n = q[(k + 1) & 3]; L.push({ hx: q[k][0], hy: q[k][1], ex: n[0], ey: n[1], h: 100 + h }); } } return L;
  }
  blinds() { const L = []; for (const v of this.list) { if (v.asleep) continue; v.def.doors.forEach((D, i) => { if (!D.blind) return; const l = this.leaf(v, i); if (l) L.push({ hx: l[0], hy: l[1], ex: l[2], ey: l[3], h: D.blind }); }); } return L; }
  blocks(ax, ay, az, bx, by, bz) {
    for (const l of this.blinds()) { const rx = bx - ax, ry = by - ay, sx = l.ex - l.hx, sy = l.ey - l.hy, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-9) continue; const qx = l.hx - ax, qy = l.hy - ay, t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && az + (bz - az) * t < l.h) return true; } // ¿tapa la vista? La chapa hasta la altura de las ventanillas
    for (const v of this.list) { if (v.asleep) continue; const ex = bx - ax, ey = by - ay, L2 = ex * ex + ey * ey, t = L2 > 0 ? clamp(((v.x - ax) * ex + (v.y - ay) * ey) / L2, 0, 1) : 0; if (Math.hypot(ax + ex * t - v.x, ay + ey * t - v.y) > v.rad) continue; const [x0, y0] = v.toLocal(ax, ay), [x1, y1] = v.toLocal(bx, by), dx = x1 - x0, dy = y1 - y0;
      const T = v.over ? null : v.def.tall, dn = (x, y) => x > T[0] && x < T[1] && y > T[2] && y < T[3]; // para quien va dentro, o para verlo a él, cuentan las medidas de cada parte
      for (const o of T && !dn(x0, y0) && !dn(x1, y1) ? [T] : v.def.opq) { let lo = 0, hi = 1, ok = true; for (const [p, d, a, b] of [[x0, dx, o[0], o[1]], [y0, dy, o[2], o[3]]]) { if (Math.abs(d) < 1e-9) { if (p < a || p > b) ok = false; continue; } let m = (a - p) / d, n = (b - p) / d; if (m > n) [m, n] = [n, m]; lo = Math.max(lo, m); hi = Math.min(hi, n); } if (!ok || lo >= hi) continue; if (Math.min(az + (bz - az) * lo, az + (bz - az) * hi) < o[4]) return true; } }
    return false;
  }
  // puntos a cubierto de alguien detrás de un vehículo parado: mejor tras el motor o las ruedas
  covers(x, y, tx, ty, r) { const out = []; for (const v of this.list) { if (v.asleep || v.speed > 0.3 || v.fire > 0.2 || dist(v.x, v.y, x, y) > r + v.rad) continue; const D = v.def; for (const lx of [D.L * 0.36, 0, -D.L * 0.36]) for (const s of [-1, 1]) out.push([...v.toWorld(lx, s * (D.W / 2 + 0.5)), lx > 0]); for (const s of [-1, 1]) out.push([...v.toWorld(s * (D.L / 2 + 0.5), 0), s > 0]); } return out.filter((p) => dist(p[0], p[1], x, y) <= r && dist(p[0], p[1], tx, ty) > 5); }
  // ================================================================ mandos del jugador
  // devuelve true si ya ha hecho todo lo del paso (conductor y artillero); los pasajeros siguen con su fusil
  control(pc, dt, inp) {
    const a = pc.a, v = a.veh, g = this.g, K = inp.locked ? { held: () => false, pressed: () => false } : inp; if (a.trans) { a.updateGun(dt); return true; }
    if (K.pressed(VKEYS.subir)) { this.leave(a); a.updateGun(dt); return true; } for (let i = 0; i < v.seats.length && i < 9; i++) if (K.pressed(VKEYS.plaza + (i + 1))) { if (i !== a.seat && !this.shift(a, i) && !this.empty(v, i)) g.hud?.toast('Esa plaza está ocupada'); break; }
    if (a.isPlayer && v.def.seats[a.seat].hatch && K.pressed(VKEYS.escotilla)) { inp.press?.delete(VKEYS.escotilla); this.setHatch(v, a.seat, !v.hatch[a.seat], a); } if (a.seat === 0 && v.def.body.ifv && K.pressed(VKEYS.humo)) this.askSmoke(a, v);
    if (a.mount && a.mount.list) { const M = a.mount; if (K.pressed(VKEYS.otra)) M.swap(); if (K.pressed(VKEYS.municion)) { const t = M.want === 'pg15v' ? 'og15v' : 'pg15v'; g.hud?.toast(M.setAmmo(t) ? 'Siguiente: ' + HEAVY73[t].full : 'No quedan de ese tipo'); M.tell(); } }
    if (a.mount && a.mount.o && a.mount.o.ring) a.mount.turn = clamp((K.held(VKEYS.derecha) ? 1 : 0) - (K.held(VKEYS.izquierda) ? 1 : 0) + (inp.ax || 0), -1, 1);
    if (K.pressed(VKEYS.puerta)) { const A = v.def.access.find((q) => q.seats[0] === a.seat && q.door !== undefined); if (A) this.askDoor(a, v, A.door); }
    if (a.seat === 0) {
      const C = v.ctl, st = (K.held(VKEYS.derecha) ? 1 : 0) - (K.held(VKEYS.izquierda) ? 1 : 0) + (inp.ax || 0), th = (K.held(VKEYS.adelante) ? 1 : 0) - (K.held(VKEYS.atras) ? 1 : 0) - (inp.ay || 0); if (K.pressed(VKEYS.motor)) this.askEngine(a, v, !v.engine && !(v.startT > 0)); if (K.pressed(VKEYS.luces)) this.askLights(a, v);
      if (th && !v.engine && v.startT <= 0 && g.time - (v.tryT ?? -9) > 1.6) { v.tryT = g.time; if (v.dead || v.over) { g.hud?.toast(v.over ? 'El vehículo está volcado' : 'El vehículo está destruido'); } else if (v.hp.engine <= 0.12) g.hud?.toast('El motor no responde'); else if (v.fuel <= 0) g.hud?.toast('Sin combustible'); else if (v.hp.battery <= 0.05) g.hud?.toast('Sin batería: no arranca'); else this.askEngine(a, v, true); }
      C.thr = a.downed ? 0 : clamp(th, -1, 1); C.steer = a.downed ? 0 : clamp(st, -1, 1); C.brake = 0; C.hand = K.held(VKEYS.freno) ? 1 : 0; const r = clamp(angDiff(Math.atan2(inp.wy - a.y, inp.wx - a.x), v.h), -1.3, 1.3); a.aim = v.h + r; a.ads = false; if (v.dig > 0.6 && Math.abs(th) && g.time - (this.digT ?? -9) > 6) { this.digT = g.time; g.hud?.toast('Atascado en la arena: prueba marcha atrás con poco gas'); }
      a.updateGun(dt); a.supp = Math.max(0, a.supp - dt * 0.33); pc.quiet(dt); return true;
    }
    return false;
  }
  askSmoke(a, v) { if (!this.auth) { this.g.net.toHost({ t: 'vreq', a: 'humo', v: v.id, by: a.id }); return; } if (!this.smokeOn(v) && a.isPlayer) this.g.hud?.toast(v.engine ? 'El generador de humo aún no está listo' : 'El humo necesita el motor en marcha'); }
  askDoor(a, v, i) { if (this.auth) this.toggleDoor(v, i, a); else this.g.net.toHost({ t: 'vreq', a: 'door', v: v.id, k: i, by: a.id }); }
  askEngine(a, v, on) { if (this.auth) on ? v.startEngine() : v.stopEngine(); else { this.g.net.toHost({ t: 'vreq', a: 'eng', v: v.id, k: on ? 1 : 0, by: a.id }); if (on) { v.startEngine(); } else v.stopEngine(); } }
  // cuánta luz de faros le da a alguien (0 a 1): dentro del haz, a la vista y a menos de BEAM metros. Quien va en un vehículo con los faros puestos también se delata
  beam(a) {
    let l = 0; for (const v of this.list) { if (!v.lit || v.asleep || v.dead || v.hp.battery <= 0) continue; if (a.veh === v) { l = Math.max(l, 0.7); continue; } const dx = a.x - v.x, dy = a.y - v.y, d = Math.hypot(dx, dy); if (d > BEAM || d < 1) continue; const k = (dx * v.cos + dy * v.sin) / d; if (k < 0.84) continue; const q = clamp((k - 0.84) / 0.1, 0, 1) * Math.pow(1 - d / BEAM, 0.7), f = v.def.L / 2 + 0.3; if (q > l && this.g.world.los(v.x + v.cos * f, v.y + v.sin * f, 0.95, a.x, a.y, 1)) l = q; }
    return l;
  }
  askLights(a, v) { if (v.hp.battery <= 0) return; this.g.audio?.foley('flashlight', a.x, a.y, 0.6); if (this.auth) { v.lit = v.lit ? 0 : 1; v.dirty = true; } else this.g.net.toHost({ t: 'vreq', a: 'luz', v: v.id, by: a.id }); }
  // ================================================================ conducir solo, por la red de caminos (compañeros IA)
  // L: ruta ya calculada · max: velocidad tope (m/s) · after: vehículo al que sigue, a cierta distancia
  // la ruta empieza en un nudo de la red, que puede quedar a la espalda: se entra en ella por el punto más cercano al que se llegue en línea recta
  // sin tropezar con nada, en vez de volver atrás a buscar el principio
  join(v, L) {
    const W = this.g.world, C = []; let run = 0; for (let k = 1; k < L.length && run < 150; k++) { const [ax, ay] = L[k - 1], [bx, by] = L[k], l = dist(ax, ay, bx, by) || 1e-6, n = Math.max(1, Math.ceil(l / 6)); for (let i = k === 1 ? 0 : 1; i <= n; i++) { const u = i / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u; const d = dist(x, y, v.x, v.y); C.push([d - (run + l * u) * 0.35 + (d > 4 ? Math.abs(angDiff(Math.atan2(y - v.y, x - v.x), v.h)) * 7 : 0), k, x, y]); } run += l; }
    for (const [, k, x, y] of C.sort((a, b) => a[0] - b[0]).slice(0, 14)) { const d = dist(x, y, v.x, v.y); if (d < 3) return [[x, y], ...L.slice(k)]; const c = (x - v.x) / d, s = (y - v.y) / d, hw = v.def.W / 2 + 0.5; let ok = true; for (let e = v.def.L * 0.7; ok && e < d; e += 0.8) for (const o of [-hw, 0, hw]) { const i = W.idx(v.x + c * e - s * o, v.y + s * e + c * o); if (i < 0 || this.solid(W, i, v.def)) { ok = false; break; } } if (ok) return [[x, y], ...L.slice(k)]; }
    return L;
  }
  driveTo(v, x, y, o = {}) { const g = this.g; let R = o.L || (g.terr ? g.terr.route(v.x, v.y, x, y, 'wheels') : null); if (!R || !R.length) return false; if (!o.whole) R = this.join(v, R); /* whole: quien llama lleva su propia cuenta de por dónde va */ v.pilot = { L: R, i: 0, back: 0, stuck: 0, x, y, max: o.max || 15, after: o.after || null, jams: 0 }; if (this.narrow(v)) this.detour(v); if (!v.engine) v.startEngine(); return true; }
  // antes de arrancar: ¿la ruta pasa, en los primeros 40 m, por donde el vehículo no cabe? (un hueco entre cestones, una esquina)
  narrow(v) {
    this.guns9(v, 44); const W = this.g.world, L = v.pilot.L, hw = v.def.W / 2 + 0.35; let px = v.x, py = v.y; for (const [x, y] of L) { const d = dist(px, py, x, y), c = (x - px) / (d || 1), s = (y - py) / (d || 1); for (let e = 0; e < d; e += 0.5) { const X = px + c * e, Y = py + s * e, q = dist(X, Y, v.x, v.y); if (q > 40) return false; if (q < v.def.L * 0.6) continue; for (const o of [-hw, -hw / 2, 0, hw / 2, hw]) { const i = W.idx(X - s * o, Y + c * o); if ((i >= 0 && this.solid(W, i, v.def)) || this._em.some((M) => dist(M.x, M.y, X - s * o, Y + c * o) < 0.8)) return true; } } px = x; py = y; } return false;
  }
  // ametralladoras y morteros montados cerca: quien conduce los rodea si puede; atascado, los aparta de un golpe
  guns9(v, r) { this._em = this.g.knock && !(v.pilot && v.pilot.jams > 0.4) ? this.g.knock.list().filter((M) => !M.hit9 && !M.k9 && !M.over && Math.abs(M.x - v.x) < r && Math.abs(M.y - v.y) < r && dist(M.x, M.y, v.x, v.y) > 1.6) : []; }
  // ¿cabe el morro (o la zaga) del vehículo en esa postura? m: holgura a los lados. Cuentan muros, trastos, otros vehículos y gente propia
  fits(v, x, y, h, m, back) {
    const W = this.g.world, D = v.def, c = Math.cos(h), s = Math.sin(h), hw = D.W / 2 + m, e = (back ? -1 : 1) * (D.L / 2 + 0.25); if (this._mn && this.g.mines.block(v, x, y, h)) return false; const e2 = e - Math.sign(e) * 0.5; /* dos filas: los pasos son de un metro y algo más corto se colaría entre medias */ for (const [l, o] of [[e, -hw], [e, -hw / 2], [e, 0], [e, hw / 2], [e, hw], [e2, -hw], [e2, -hw / 2], [e2, 0], [e2, hw / 2], [e2, hw], [e * 0.45, -hw], [e * 0.45, hw]]) { const X = x + c * l - s * o, Y = y + s * l + c * o, i = W.idx(X, Y); if (i < 0 ? !v.edge : this.solid(W, i, D)) return false; for (const u of this._nb) if (inside(u, X, Y, 0.25)) return false; for (const M of this._em) if (Math.abs(M.x - X) < 0.6 && Math.abs(M.y - Y) < 0.6) return false; } return true;
  }
  // tantea varios giros de volante, recorre cada uno sobre el terreno y se queda con el que más avanza hacia el punto sin tocar nada
  probeArcs(v, tx, ty, want, dir) {
    this._mn = this.g.mines && this.g.mines.list.some((m) => m.st === 1 && Math.abs(m.x - v.x) < 26 && Math.abs(m.y - v.y) < 26) && !(v.driver && v.driver.team); this._nb = this.list.filter((u) => u !== v && !u.asleep && !u.away && dist(u.x, u.y, v.x, v.y) < 24 && !(v.pilot.after === u && u.speed > 1)); this.guns9(v, 24); const K = v.def.drive, mx = Math.tan(K.steer ? K.steer / (1 + (Math.abs(v.vf) / 11) ** 1.6) : 0.5) / v.def.wb, N = dir < 0 ? 5 : Math.round(clamp(7 + Math.abs(v.vf) * 1.3, 8, 20)), dT = dist(v.x, v.y, tx, ty), h0 = Math.atan2(ty - v.y, tx - v.x); let b = null;
    for (const s of dir < 0 ? [-1, 1, 0] : [want, 0, -0.15, 0.15, -0.35, 0.35, -0.6, 0.6, -1, 1]) { let x = v.x, y = v.y, h = v.h, n = 0, tight = 0, near = 1e9; for (; n < N; n++) { if (!n && dir > 0 && !this.fits(v, x + Math.cos(h) * 0.35, y + Math.sin(h) * 0.35, h, 0)) break; /* lo que tiene ya pegado al morro */ x += Math.cos(h) * dir; y += Math.sin(h) * dir; h += s * mx * dir * (n ? 1 : 0.5); if (!this.fits(v, x, y, h, 0.12, dir < 0)) break; if (dir > 0 && n < 9 && !tight && !this.fits(v, x, y, h, 0.55)) tight = 1; near = Math.min(near, dist(x, y, tx, ty)); if (near < 1.5) { n = N; break; } }
      const end = dir < 0 ? Math.abs(angDiff(h0, h)) * 1.6 : Math.min(near, dist(x, y, tx, ty)) / Math.max(5, dT) * 3 + Math.abs(angDiff(Math.atan2(ty - y, tx - x), h)) * (near < 2 ? 0 : 0.7), q = n / N * 5 - end - tight * 0.7 - Math.abs(s - want) * 0.35 - Math.abs(s - (v.pilot.st ?? want)) * 0.3 - (n < 3 ? 4 : 0); if (!b || q > b.q) b = { q, s, n, N }; } return b;
  }
  // paso tapado del todo: rodeo por una rejilla de 1 m alrededor del vehículo, hasta retomar la ruta más allá. Mete los puntos en la ruta
  detour(v) {
    this.guns9(v, 44); const P = v.pilot, W = this.g.world, N = 88, x0 = Math.floor(v.x) - N / 2, y0 = Math.floor(v.y) - N / 2, R = Math.ceil(v.def.W / 2 + 0.55), B = new Uint8Array(N * N), O = new Uint8Array(N * N), at = (x, y) => (Math.floor(y) - y0) * N + Math.floor(x) - x0, cars = this.list.filter((u) => u !== v && !u.asleep && !u.away && u.speed < 1 && dist(u.x, u.y, v.x, v.y) < N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let b = 0; for (const [a, c] of [[0.17, 0.17], [0.5, 0.5], [0.83, 0.17], [0.17, 0.83], [0.83, 0.83]]) { const k = W.idx(x0 + i + a, y0 + j + c); if (k < 0 || this.solid(W, k, v.def)) { b = 1; break; } } if (!b) for (const u of cars) if (inside(u, x0 + i + 0.5, y0 + j + 0.5, 0.4)) b = 1; if (!b && this._mn) for (const m of this.g.mines.list) if (m.st === 1 && Math.abs(m.x - x0 - i - 0.5) < 0.9 && Math.abs(m.y - y0 - j - 0.5) < 0.9) b = 1; B[j * N + i] = b; }
    for (const M of this._em) { const i = Math.floor(M.x) - x0, j = Math.floor(M.y) - y0; if (i >= 0 && j >= 0 && i < N && j < N) B[j * N + i] = 1; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (B[j * N + i]) for (let q = -R; q <= R; q++) for (let p = -R; p <= R; p++) if (p * p + q * q <= R * R + 1 && i + p >= 0 && j + q >= 0 && i + p < N && j + q < N) O[(j + q) * N + i + p] = 1;
    let g = -1, gi = P.L.length - 1; const s = at(v.x, v.y); for (let k = P.i; k < P.L.length; k++) { const [x, y] = P.L[k], d = dist(x, y, v.x, v.y); if (Math.abs(x - v.x) > N / 2 - 3 || Math.abs(y - v.y) > N / 2 - 3) break; if (O[at(x, y)]) continue; if (d > 8) { g = at(x, y); gi = k; if (d > 26) break; } } if (g < 0) return false;
    // cerca de un muro se puede pasar, pero cuesta: por el centro de la salida se maniobra mejor
    const T = new Uint8Array(N * N); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (O[k - 1] || O[k + 1] || O[k - N] || O[k + N]) T[k] = 1; }
    const D = new Float32Array(N * N).fill(1e9), F = new Int32Array(N * N).fill(-1), gx = g % N, gy = (g / N) | 0, sx = s % N, sy = (s / N) | 0, H = [], K = [], done = new Uint8Array(N * N); let n = 0; D[s] = 0; // salir de donde está, aunque esté pegado al muro, no cuenta como choque
    const push = (f, c) => { let k = H.length; H.push(f); K.push(c); while (k > 0) { const p = (k - 1) >> 1; if (H[p] <= f) break; H[k] = H[p]; K[k] = K[p]; k = p; } H[k] = f; K[k] = c; }, pop = () => { const r = K[0], f = H.pop(), c = K.pop(), m = H.length; if (m) { let k = 0; for (;;) { let q = 2 * k + 1; if (q >= m) break; if (q + 1 < m && H[q + 1] < H[q]) q++; if (H[q] >= f) break; H[k] = H[q]; K[k] = K[q]; k = q; } H[k] = f; K[k] = c; } return r; };
    push(0, s); while (H.length && n < N * N) { const c = pop(); if (done[c]) continue; done[c] = 1; n++; if (c === g) break; const cx = c % N, cy = (c / N) | 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { if (!p && !q) continue; const i = cx + p, j = cy + q; if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) continue; const k = j * N + i; if (B[k] || (O[k] && Math.hypot(i - sx, j - sy) > 5)) continue; const d = D[c] + (p && q ? 1.414 : 1) * (O[k] ? 3 : T[k] ? 1.6 : 1); if (d < D[k] - 1e-4) { D[k] = d; F[k] = c; push(d + Math.hypot(i - gx, j - gy), k); } } }
    if (F[g] < 0) return false; const L = []; for (let c = g; c !== s && c >= 0; c = F[c]) L.push([x0 + c % N + 0.5, y0 + ((c / N) | 0) + 0.5]); L.reverse(); const M = L.filter((p, k) => k % 3 === 2 || k === L.length - 1); P.L = [...P.L.slice(0, P.i), ...M, ...P.L.slice(gi + 1)]; P.det = P.i + M.length; return true;
  }
  steerTo(v, dt) {
    const P = v.pilot, C = v.ctl, vf = v.vf; C.hand = 0; C.brake = 0; if (!v.engine) { C.thr = C.steer = 0; if (v.startT <= 0) v.startEngine(); return; }
    if (P.job) { const M = P.job(320); v.ctl.thr = 0; v.ctl.brake = 1; if (M === undefined) return; P.job = null; if (M) { P.man = M; P.back = 0; } }
    if (P.man) { if (follow(this, v, dt)) return; } else if (!P.after || P.go || !P.i) { // de espaldas a la ruta, o sin salida: maniobra pensada
      const t = this.g.time; if (t >= (P.manN || 0) && v.speed < 2.5 && v.def.drive.kind !== 'tracks' && !(P.back > 0)) { const k = P.L[Math.min(P.i, P.L.length - 1)], n = P.L[Math.min(P.L.length - 1, P.i + (dist(k[0], k[1], v.x, v.y) < 4 ? 1 : 0))], beh = Math.abs(angDiff(Math.atan2(n[1] - v.y, n[0] - v.x), v.h)) > 1.15 && dist(n[0], n[1], v.x, v.y) > 3; if ((beh && (!P.after || P.go || dist(P.after.x, P.after.y, v.x, v.y) > 26)) || P.need) { P.need = 0; P.manN = t + 3; P.job = planMan(this, v); if (P.job) return; } } }
    if (P.i >= P.L.length) P.i = P.L.length - 1;
    const look = P.i < (P.det || 0) ? 5 : P.nar > 0 ? 5.5 : clamp(5 + Math.abs(vf) * 0.75, 6, 16); while (P.i < P.L.length - 1 && dist(P.L[P.i][0], P.L[P.i][1], v.x, v.y) < look) P.i++;
    // punto a perseguir, sobre el tramo, a la distancia de anticipación
    const q = P.L[P.i], p = P.L[Math.max(0, P.i - 1)], end = P.i === P.L.length - 1, d = dist(q[0], q[1], v.x, v.y); let tx = q[0], ty = q[1]; if (!end && d > look) { const sx = q[0] - p[0], sy = q[1] - p[1], l2 = sx * sx + sy * sy; if (l2 > 1) { const t = clamp(((v.x - p[0]) * sx + (v.y - p[1]) * sy) / l2 + look / Math.sqrt(l2), 0, 1); tx = p[0] + sx * t; ty = p[1] + sy * t; } }
    if (end && d < 5) { C.thr = 0; C.brake = 1; C.steer = 0; if (v.speed < 0.4) { v.pilot = null; } return; } if (P.back > 0) { P.back -= dt; P.bT = (P.bT || 0) - dt; if (P.bT <= 0) { P.bT = 0.15; const b = this.probeArcs(v, tx, ty, 0, -1); P.bs = b.s; if (b.n < 1) { P.back = 0; C.brake = 1; } } C.thr = v.vf < -2.6 ? 0 : -0.6; C.steer = P.bs || 0; return; }
    const an = angDiff(Math.atan2(ty - v.y, tx - v.x), v.h), nx = P.L[Math.min(P.L.length - 1, P.i + 1)], turn = Math.abs(angDiff(Math.atan2(nx[1] - q[1], nx[0] - q[0]), Math.atan2(q[1] - v.y, q[0] - v.x))); C.steer = clamp(an * 2.2 - v.st * 0.4, -1, 1); let want = clamp(15 - Math.abs(an) * 16 - turn * 9, 3.2, 15); if (end) want = Math.min(want, 2 + d * 0.45); want = Math.min(want, P.max); if (P.after && !P.go) { const u = P.after, q = u.pilot, n = q && q.L[Math.min(q.L.length - 1, q.i + 1)]; if (!q || u.away || (dist(u.x, u.y, v.x, v.y) > 11 && (!n || Math.abs(angDiff(Math.atan2(n[1] - u.y, n[0] - u.x), u.h)) < 0.9))) P.go = 1; else want = 0; } if (P.after && !P.after.away) { const u = P.after, gp = dist(u.x, u.y, v.x, v.y) - (u.def.L + v.def.L) / 2; want = Math.min(want, Math.max(0, u.speed + (gp - 9) * 0.45)); if (gp < 5) want = 0; } if (P.tail && !P.tail.away && !P.tail.dead && P.tail.pilot) { const gp = dist(P.tail.x, P.tail.y, v.x, v.y); if (gp > 38) want = Math.min(want, gp > 75 ? 0 : 4); }
    // obstáculos: diez veces por segundo elige por dónde pasar; el volante sigue esa elección y la velocidad, lo que haya libre delante
    P.aT = (P.aT || 0) - dt; if (P.aT <= 0) { P.aT = 0.1; const b = this.probeArcs(v, tx, ty, C.steer, 1); P.st = b.s; P.clr = b.n; P.of = b.N; P.dodge = Math.abs(b.s - C.steer) > 0.12; if (b.n < 2 && v.speed < 1.2) { P.blk = (P.blk || 0) + 0.1; if (P.blk > 0.4) { P.blk = 0; P.back = P.dn ? 2.2 : 1.6; P.bT = 0; P.jams += 0.5; if (this.g.time >= (P.manN || 0)) { P.manN = this.g.time + 3; P.job = planMan(this, v); if (P.job) return; } if ((P.dn = (P.dn || 0) + 1) < 7) this.detour(v); } } else P.blk = 0; }
    if (P.st !== undefined) { if (P.dodge) C.steer = clamp(P.st - v.st * 0.15, -1, 1); if (P.clr < P.of) want = Math.min(want, Math.sqrt(2 * 2.6 * Math.max(0.05, P.clr - 1.6)) + 0.4); if (P.dodge) want = Math.min(want, 7); if (P.i < (P.det || 0)) want = Math.min(want, 4.5); else if (P.det) { P.det = 0; P.dn = 0; P.jams = Math.max(0, P.jams - 1); } }
    // algo delante: frenar, y si no se quita, buscar hueco marcha atrás
    const c = Math.cos(v.h), s = Math.sin(v.h), W = this.g.world, hw = v.def.W / 2 + 0.15; let free = 1; for (let e = 1; e <= 6; e++) { const D = v.def.L / 2 + e * (0.6 + Math.abs(vf) * 0.22), bend = v.st * 0.12 * e; let hit = false; for (const o of [-hw, 0, hw]) { const x = v.x + Math.cos(v.h + bend) * D - s * o, y = v.y + Math.sin(v.h + bend) * D + c * o; for (const a of near(this.g, x, y, 0.9)) if (a.alive && a.veh !== v && (a.team === v.seats[0].team || a.team === 2 || v.seats[0].team === 2) && dist(a.x, a.y, x, y) < 0.9) hit = true; for (const u of this.list) if (u !== v && u.speed > 0.6 && inside(u, x, y, 0.2)) hit = true; } if (hit) { free = (e - 1) / 6; break; } }
    // paso estrecho delante (barreras, muros a los lados): despacio y siguiendo la vía de cerca
    { let nar = false; for (const e of [2, 5, 8, 11]) { const D = v.def.L / 2 + e; for (const o of [-hw - 0.9, hw + 0.9]) { const i = W.idx(v.x + c * D - s * o, v.y + s * D + c * o); if (i >= 0 && this.solid(W, i, v.def)) nar = true; } } P.nar = nar ? 1.2 : Math.max(0, (P.nar || 0) - dt); if (P.nar > 0) want = Math.min(want, 4.2); }
    if (v.def.drive.kind === 'tracks' && Math.abs(an) > 0.75 && av2(v) < 2.5 && !P.dodge) { C.thr = 0; C.brake = 0; C.steer = sgn(an); P.stuck = 0; return; } // las cadenas giran sobre el sitio
    want *= 0.15 + 0.85 * free; if (want < 0.3) { C.thr = 0; C.brake = 0.8; P.stuck = 0; return; } if (vf < want - 0.3) C.thr = clamp((want - vf) * 0.35, 0.12, 1); else C.thr = 0; if (vf > want + 1) C.brake = clamp((vf - want) * 0.25, 0, 1); if (v.speed < 0.35 && C.thr > 0) { P.stuck += dt; if (P.stuck > 1.6) { P.stuck = 0; P.back = 1.7; P.side = sgn(an) || 1; P.jams++; P.need = 1; P.manN = Math.min(P.manN || 0, this.g.time); } } else P.stuck = Math.max(0, P.stuck - dt * 0.5);
  }
  // ================================================================ estado para la red y las puestas al día
  state(v) { const r = (q) => +q.toFixed(2); return { eg: v.edge, aw: v.away ? 1 : undefined, id: v.id, ty: v.type, c: v.color, x: r(v.x), y: r(v.y), h: +v.h.toFixed(3), hp: v.def.comps.map((c) => r(v.hp[c.id])), w: v.wear.map((q) => Math.round(q * 20)).join(), d: v.doors.map((d) => (d.open ? 1 : 0) + (d.jam ? 2 : 0)), s: v.seats.map((a) => (a ? a.id : 0)), e: v.engine ? 1 : v.startT > 0 ? 2 : 0, f: r(v.fuel), lk: r(v.leak), fi: r(v.fire), l: v.lit, o: v.over, x2: v.dead ? 1 : 0, dn: v.dents, g: v.guns.map((M) => (M.pack ? M.pack() : M.o.ring ? [M.gun.mag + M.gun.chamber, M.gun.mags.length, r(M.rg)] : [M.gun.mag + M.gun.chamber, M.gun.mags.length])), r: v.rev, hc: v.hatch ? v.hatch.join('') : undefined, bx: v.blown ? v.toss : undefined, sk: v.smk > 0 ? +v.smk.toFixed(1) : undefined, xt: v.ext }; }
  apply(m) {
    let v = this.get(m.id); const g = this.g; if (!v) { v = this.add({ id: m.id, type: m.ty, x: m.x, y: m.y, h: m.h, color: m.c }); v.nb = []; } else if (!this.mine(v) && (!v.nb || !v.nb.length || m.fix)) { v.x = m.x; v.y = m.y; v.h = m.h; } if (m.fix) { v.x = m.x; v.y = m.y; v.h = m.h; v.vx = v.vy = v.w = 0; }
    if (!!m.aw !== !!v.away) { v.away = !!m.aw; if (!v.away) { v.nb = []; v.x = v.px = m.x; v.y = v.py = m.y; v.h = v.ph = m.h; } }
    v.def.comps.forEach((c, i) => { const q = v.hp[c.id]; v.hp[c.id] = m.hp[i]; if (q > 0 && m.hp[i] === 0) this.onBroken(v, c.id); }); v.wear = m.w ? m.w.split(',').map((q) => q / 20) : []; m.d.forEach((q, i) => { const d = v.doors[i], o = !!(q & 1); d.jam = !!(q & 2); if (d.open !== o) { d.open = o; d.auto = 0; g.audio?.vehicle?.shot(v, o ? 'open' : 'pull', i); } });
    if (m.e === 1) { v.engine = 1; v.startT = 0; } else if (m.e === 2) { if (!v.engine && v.startT <= 0) v.startT = 1.2; } else { v.engine = 0; v.startT = 0; } if (Math.abs(v.fuel - m.f) > 1) v.fuel = m.f; v.leak = m.lk; if (m.fi > 0 && !v.fire) g.audio?.vehicle?.shot(v, 'ignite'); v.fire = m.fi; v.lit = m.l; v.over = m.o; if (m.o) v.roll = m.o * 1.35; else if (Math.abs(v.roll) > 0.8) v.roll = 0; v.dead = !!m.x2; v.dents = m.dn; v.rev = m.r; v.edge = m.eg;
    if (v.hatch && m.hc) [...m.hc].forEach((q, i) => { if (v.hatch[i] !== +q) { v.hatch[i] = +q; const a = v.seats[i]; if (a && !a.trans) this.level(v, a); } }); if (m.bx) { v.blown = 1; v.toss = m.bx; } if (m.sk && !(v.smk > 0)) { v.smk = m.sk; v.smkT = 0; } if (m.xt !== undefined) v.ext = m.xt;
    m.g.forEach(([n, k, rg], i) => { const G1 = v.guns[i].gun; if (v.guns[i].user && !v.guns[i].user.remote) return; if (rg !== undefined && v.guns[i].o.ring) v.guns[i].rg = rg; if (v.guns[i].unpack) { v.guns[i].unpack(m.g[i]); return; } G1.chamber = n > 0 ? 1 : 0; G1.mag = Math.max(0, n - 1); G1.mags = Array(k).fill(G1.w.mag); });
    m.s.forEach((id, i) => { const a = v.seats[i]; if (a && a.id !== id && !a.trans) { const o = g.net.byId.get(id); v.seats[i] = null; if (a.veh === v && a.seat === i) { if (a.mount) a.mount.dismount(); a.veh = null; a.seat = -1; a.zs = null; } if (!o) return; } if (id && (!v.seats[i] || v.seats[i].id !== id)) { const o = g.net.byId.get(id); if (o && !o.trans && !o.gone) { if (o.veh && o.veh.seats[o.seat] === o) o.veh.seats[o.seat] = null; if (o.mount) o.mount.dismount(); this.sit(v, i, o); } } }); v.dirty = false;
  }
}
const inside = (v, x, y, m = 0) => { const [lx, ly] = v.toLocal(x, y); return Math.abs(lx) < v.def.L / 2 + m && Math.abs(ly) < v.def.W / 2 + m; };
export { inside };
// solape de dos rectángulos girados: normal (de b hacia a), profundidad y punto de contacto
export function sat(a, b) {
  const A = corners(a), B = corners(b); let d = 1e9, nx = 0, ny = 0; for (const h of [a.h, a.h + Math.PI / 2, b.h, b.h + Math.PI / 2]) { const c = Math.cos(h), s = Math.sin(h); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const q = p[0] * c + p[1] * s; a0 = Math.min(a0, q); a1 = Math.max(a1, q); } for (const p of B) { const q = p[0] * c + p[1] * s; b0 = Math.min(b0, q); b1 = Math.max(b1, q); } const o = Math.min(a1 - b0, b1 - a0); if (o <= 0) return null; if (o < d) { d = o; const k = a0 + a1 > b0 + b1 ? 1 : -1; nx = c * k; ny = s * k; } }
  let x = 0, y = 0, n = 0; for (const p of A) if (inside(b, p[0], p[1], 0.03)) { x += p[0]; y += p[1]; n++; } for (const p of B) if (inside(a, p[0], p[1], 0.03)) { x += p[0]; y += p[1]; n++; } if (!n) { x = (a.x + b.x) / 2; y = (a.y + b.y) / 2; n = 1; } return { nx, ny, d, x: x / n, y: y / n };
}
const corners = (v) => { const l = v.def.L / 2, w = v.def.W / 2; return [v.toWorld(l, w), v.toWorld(l, -w), v.toWorld(-l, w), v.toWorld(-l, -w)]; };
export { SNAME, defOf, VehicleGun, Turret };
