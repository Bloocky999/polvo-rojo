// Lo que está montado en el suelo y no pertenece a nadie: ametralladoras en trípode y morteros. Un vehículo que se los lleva por delante los
// empuja, los hace girar y, si el golpe es fuerte, los vuelca. Cada uno es un cuerpo rígido con su peso y sus tres patas: el choque se resuelve en la
// pata (o en la columna) que toca la chapa, así que dado de refilón gira y dado de lleno sale despedido. Luego se arrastra hasta pararse, porque las
// zapatas se clavan, y no atraviesa muros. El que lo estaba usando lo suelta. Volcado no sirve hasta que alguien lo endereza (F); si le pasa por
// encima algo muy pesado queda inservible. El anfitrión manda.
import { clamp, dist, srnd as rnd } from '../core/util.js';
import { SM } from '../world/materials.js';
// kg con su trípode · patas en metros respecto al pivote · altura del centro de gravedad · a qué velocidad (m/s) de golpe vuelca
const BODY = {
  pkm: { m: 17, F: [[-0.58, -0.29], [-0.58, 0.29], [0.56, 0]], h: 0.55, tip: 2.3 }, m240: { m: 21, F: [[-0.66, -0.37], [-0.66, 0.37], [0.41, 0]], h: 0.55, tip: 2.5 },
  m2t: { m: 58, F: [[-0.79, -0.45], [-0.79, 0.45], [0.48, 0]], h: 0.6, tip: 3.4 }, dshk: { m: 157, F: [[-0.66, -0.48], [-0.66, 0.48], [0.72, 0]], h: 0.75, tip: 3.9 },
  mort: { m: 21, F: [[-0.3, 0], [0.55, -0.34], [0.55, 0.34]], h: 0.4, tip: 2.2 } };
const DIG = 6.4, CRUSH = 6000; // frenada de las zapatas en la tierra (m/s²) · a partir de qué peso el vehículo aplasta
const body = (M) => BODY[M.stock ? 'mort' : M.kind] || BODY.pkm, dirOf = (M) => (M.stock ? M.face : M.dir);
export class Knock {
  constructor(g) { this.g = g; g.knock = this; this.live = new Set(); this.sT = 0; g.events.on('emplacementGone', (M) => this.live.delete(M)); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  list() { return this.g.emplacements.filter((M) => !M.v && !M.off && !(M.up && !M.over)).concat(this.g.fires.tubes); } // lo que está sobre un parapeto no lo toca un parachoques
  key(M) { return (M.stock ? 'm' : 'e') + M.id; }
  find(k) { const id = +k.slice(1); return k[0] === 'm' ? this.g.fires.get(id) : this.g.emp(id); }
  // ---------------------------------------------------------------- cada paso
  update(dt) {
    const g = this.g; if (!this.auth) { this.glide(dt); return; } const V = g.vehicles.list.filter((v) => !v.asleep && !v.away && (v.speed > 0.05 || Math.abs(v.w) > 0.02));
    if (V.length) for (const M of this.list()) for (const v of V) if (Math.abs(M.x - v.x) < v.rad + 1.2 && Math.abs(M.y - v.y) < v.rad + 1.2) this.touch(v, M);
    let moved = false; for (const M of this.live) { this.slide(M, dt); moved = true; if (!M.k9) this.rest(M); } if (moved && g.net && (this.sT -= dt) <= 0) { this.sT = 0.08; this.send([...this.live]); }
  }
  // la pata más metida en el vehículo: [x, y, nx, ny, hondo]
  deep(v, M) {
    const D = v.def, d = dirOf(M), c = Math.cos(d), s = Math.sin(d), F = M.over ? [[0, 0]] : [[0, 0], ...body(M).F]; let b = null; for (const [u, w] of F) { const x = M.x + c * u - s * w, y = M.y + s * u + c * w, [lx, ly] = v.toLocal(x, y), r = M.over ? 0.18 : 0.05, ex = D.L / 2 + r - Math.abs(lx), ey = D.W / 2 + r - Math.abs(ly); if (ex <= 0 || ey <= 0) continue; const e = Math.min(ex, ey); if (b && e <= b[4]) continue; const cv = Math.cos(v.h), sv = Math.sin(v.h), nx = ex < ey ? Math.sign(lx) || 1 : 0, ny = ex < ey ? 0 : Math.sign(ly) || 1; b = [x, y, cv * nx - sv * ny, sv * nx + cv * ny, e]; } return b;
  }
  touch(v, M) {
    const g = this.g, B = body(M), q = this.deep(v, M); if (!q) return; const [px, py, nx, ny, e] = q, [ux, uy] = v.velAt(px, py), K = M.k9 || { vx: 0, vy: 0, w: 0 }, rx = px - M.x, ry = py - M.y, I = B.m * 0.34, vn = (ux - (K.vx - K.w * ry)) * nx + (uy - (K.vy + K.w * rx)) * ny;
    // ya volcado: a cierta velocidad le pasa por encima en vez de empujarlo
    if (M.over && v.speed > 2.2) { if (g.time - (M.rT ?? -9) > 0.7) { M.rT = g.time; v.jolt = 1; g.audio?.vehicle?.shot(v, 'body', 0, 3); g.fx?.impact?.(M.x, M.y, 0.2, 'metal', 0x8a8a84, -nx, -ny, false); if (v.def.mass > CRUSH && !M.ruin) this.wreck(M); this.go(M, K); K.w += rnd(-2.4, 2.4); K.vx += ux * 0.18; K.vy += uy * 0.18; } return; }
    if (M.user) this.shake(M, v, ux, uy, vn); const free = this.fits(M, M.x + nx * e, M.y + ny * e, dirOf(M));
    if (vn > 0.03) {
      const rn = rx * ny - ry * nx, J = (1.12 * vn) / (1 / B.m + rn * rn / I + 1 / v.def.mass), tx = -ny, ty = nx, vt = (ux - (K.vx - K.w * ry)) * tx + (uy - (K.vy + K.w * rx)) * ty, rt = rx * ty - ry * tx, Jt = clamp(vt / (1 / B.m + rt * rt / I), -0.45 * J, 0.45 * J), jx = J * nx + Jt * tx, jy = J * ny + Jt * ty;
      this.go(M, K); K.vx += jx / B.m; K.vy += jy / B.m; K.w = clamp(K.w + (rx * jy - ry * jx) / I, -9, 9); if (v.local) g.vehicles.push(v, -jx, -jy, px, py);
      if (vn > 1.1 && g.time - (M.cT ?? -9) > 0.35) { M.cT = g.time; g.audio?.vehicle?.crash(v, px, py, clamp(vn * 0.5, 0.8, 4), SM.VEHICLE); g.noise(px, py, clamp(10 + vn * 4, 10, 45), 'impact', v.driver); if (vn > 2.5) g.fx?.impact?.(px, py, 0.6, 'metal', 0x8a8a84, nx, ny, false); if (B.m > 100 && vn > 4 && v.dents.length < 14) { const [lx, ly] = v.toLocal(px, py); v.dents.push([+lx.toFixed(2), +ly.toFixed(2), 0.2]); v.dirty = true; } }
      if (!M.over && vn > B.tip * (1 + 0.25 * (Math.abs(rn) > 0.3 ? 1 : 0))) this.tip(M, Math.atan2(K.vy, K.vx), vn);
    }
    if (free) { M.x += nx * e; M.y += ny * e; this.go(M, K); } else if (!M.over) this.tip(M, Math.atan2(ny, nx), 3); // contra una pared: se tumba y pasa por encima
  }
  go(M, K) { M.k9 = K; M.hit9 = 1; if (!this.live.has(M)) { this.live.add(M); this.sT = 0; } }
  shake(M, v, ux, uy, vn) {
    const g = this.g, a = M.user; if (M.stock) g.fires.leave(a); else M.dismount(); if (!a || !a.alive || vn < 1.5) return; a.supp = 1; if (!a.remote) { a.vx += ux * 0.5; a.vy += uy * 0.5; } if (vn > 3.2) a.fallT = Math.max(a.fallT || 0, g.time + 0.9 + Math.min(1.4, vn * 0.12));
  }
  tip(M, ang, vn) { M.over = 1; M.fall = ang; M.tilt = M.tilt || 0; M.spin = clamp(vn * 0.12, 0.2, 1) * (rnd(-1, 1) < 0 ? -1 : 1); this.go(M, M.k9 || { vx: 0, vy: 0, w: 0 }); M.k9.vt = 2.2 + vn * 0.35; if (M.gun && M.gun.reload >= 0) M.gun.reload = -1; if (M.up) { M.up = 0; } }
  wreck(M) { M.ruin = 1; if (M.stock) { M.dead = true; } this.g.fx?.impact?.(M.x, M.y, 0.3, 'metal', 0x8a8a84, 0, -1, false); }
  // ¿cabe ahí? Las patas no se meten en un muro ni en un mueble
  fits(M, x, y, d) { const W = this.g.world, c = Math.cos(d), s = Math.sin(d); for (const [u, w] of [[0, 0], ...(M.over ? [] : body(M).F)]) { const i = W.idx(x + c * u * 0.85 - s * w * 0.85, y + s * u * 0.85 + c * w * 0.85); if (i < 0 || W.block[i] || (W.top[i] > 0.4 && !(W.hi[i] > W.lo[i]))) return false; } return true; }
  slide(M, dt) {
    const K = M.k9; if (!K) { this.live.delete(M); return; } const g = this.g, v = Math.hypot(K.vx, K.vy), B = body(M); if (M.over && M.tilt < 1) { const was = M.tilt; K.vt = (K.vt || 2) + dt * 9; M.tilt = Math.min(1, M.tilt + K.vt * dt); if (M.tilt >= 1 && was < 1) { g.audio?.foley('weapondrop', M.x, M.y, 1.2); for (let k = 0; k < 4; k++) g.fx?.dustStep?.(M.x + rnd(-0.4, 0.4), M.y + rnd(-0.4, 0.4), 0xc8b08a); K.w += M.spin * 2.5; } }
    if (v > 0.02) { let nx = M.x + K.vx * dt, ny = M.y + K.vy * dt; const d = dirOf(M); if (!this.fits(M, nx, M.y, d)) { if (!M.over && Math.abs(K.vx) > B.tip) this.tip(M, Math.atan2(K.vy, -K.vx), Math.abs(K.vx)); K.vx *= -0.22; K.w += rnd(-1.5, 1.5); nx = M.x; } if (!this.fits(M, nx, ny, d)) { if (!M.over && Math.abs(K.vy) > B.tip) this.tip(M, Math.atan2(-K.vy, K.vx), Math.abs(K.vy)); K.vy *= -0.22; K.w += rnd(-1.5, 1.5); ny = M.y; } M.x = nx; M.y = ny; if (v > 1 && (M.dT = (M.dT || 0) - dt) <= 0) { M.dT = 0.07; g.fx?.dustStep?.(M.x + rnd(-0.3, 0.3), M.y + rnd(-0.3, 0.3), 0xc8b08a); } }
    this.turn(M, K.w * dt); const f = Math.max(0, 1 - DIG * (M.over ? 0.75 : 1) * dt / Math.max(v, 1e-3)); K.vx *= f; K.vy *= f; const wa = Math.abs(K.w); K.w *= Math.max(0, 1 - (M.over ? 7 : 10) * dt / Math.max(wa, 1e-3)); if (v < 0.03 && wa < 0.05 && (!M.over || M.tilt >= 1)) M.k9 = null;
  }
  turn(M, d) { if (!d) return; if (M.stock) M.face += d; else M.dir += d; M.aim += d; }
  // ya está quieto: todos con las mismas cifras
  rest(M) { this.live.delete(M); for (const k of M.stock ? ['x', 'y', 'face', 'aim'] : ['x', 'y', 'dir', 'aim']) M[k] = +M[k].toFixed(3); if (M.def0) Object.assign(M.def0, { x: M.x, y: M.y, dir: M.dir }); if (M.stock) { M.reg = null; this.g.fires.sync(); } else if (M.port) this.g.trips.sync(); this.send([M]); this.g.events.emit('knocked', M); }
  // ---------------------------------------------------------------- enderezarlo
  can(a, M) { return !!M && !!M.over && !M.ruin && !M.k9 && a.alive && !a.downed && !a.veh && !a.trans && !a.mount && !a.carry && !a.mort && dist(a.x, a.y, M.x, M.y) < 1.9; }
  near(a) { let b = null; for (const M of this.list()) if (this.can(a, M)) { const d = dist(a.x, a.y, M.x, M.y); if (!b || d < b.d) b = { M, d }; } return b && b.M; }
  lift(a, M) { if (!this.can(a, M) || a.busy) return false; a.startAct('mortar', body(M).m > 40 ? 2.4 : 1.5, { pack: 1, right: 1, trip: M.stock ? undefined : M.kind, x: M.x, y: M.y, done: () => { if (this.auth) this.righted(M, a); else this.g.net.toHost({ t: 'kreq', k: this.key(M), by: a.id }); } }); return true; }
  righted(M, a) { if (!M || !M.over || M.ruin) return false; let p = [M.x, M.y]; if (!this.fits(Object.assign(Object.create(M), { over: 0 }), M.x, M.y, dirOf(M))) for (let k = 1; k < 14; k++) { const x = M.x + Math.cos(k * 2.4) * k * 0.1, y = M.y + Math.sin(k * 2.4) * k * 0.1; if (this.fits(Object.assign(Object.create(M), { over: 0 }), x, y, dirOf(M))) { p = [x, y]; break; } } [M.x, M.y] = p; M.over = 0; M.tilt = 0; this.g.audio?.foley('gear', M.x, M.y, 1); if (a) this.g.noise(M.x, M.y, 10, 'impact', a); this.rest(M); return true; }
  // F junto a uno volcado. true: se ocupa de la tecla
  handle(pc, inp) { const a = pc.a, M = (pc.fell = a.act && a.act.type === 'mortar' ? null : this.near(a)); if (!M || inp.locked || !inp.pressed('KeyF')) return false; this.lift(a, M); return true; }
  // ---------------------------------------------------------------- red
  pack(M) { const r = (v) => +v.toFixed(3); return [this.key(M), r(M.x), r(M.y), r(dirOf(M)), r(M.aim), M.over ? 1 : 0, r(M.fall || 0), M.ruin ? 1 : 0, M.k9 ? 1 : 0]; }
  send(L) { const N = this.g.net; for (const M of L) M.hit9 = 1; if (N && N.isHost) N.toReady({ t: 'knock', L: L.map((M) => this.pack(M)) }); } // hit9: ya no está donde se montó
  state() { return this.g.emplacements.concat(this.g.fires.tubes).filter((M) => M.hit9).map((M) => this.pack(M)); }
  apply(L, now) { for (const [k, x, y, d, aim, over, fall, ruin, mv] of L) { const M = this.find(k); if (!M) continue; if (over && !M.over) { M.tilt = now || !mv ? 1 : 0; } if (!over) M.tilt = 0; M.over = over; M.fall = fall; M.ruin = ruin; if (M.stock && ruin) M.dead = true; if (M.user && (over || mv)) { if (M.stock) M.user.mort = null; else M.user.mount = null; M.user = null; } const to = [x, y, d, aim]; if (now || !mv) { M.to9 = null; M.x = x; M.y = y; if (M.stock) M.face = d; else M.dir = d; M.aim = aim; } else { M.to9 = to; } this.live.add(M); } }
  glide(dt) { for (const M of this.live) { if (M.over && M.tilt < 1) M.tilt = Math.min(1, M.tilt + dt * 3.4); const T = M.to9; if (!T) { if (!M.over || M.tilt >= 1) this.live.delete(M); continue; } const k = Math.min(1, dt * 14); M.x += (T[0] - M.x) * k; M.y += (T[1] - M.y) * k; if (M.stock) M.face += (T[2] - M.face) * k; else M.dir += (T[2] - M.dir) * k; M.aim += (T[3] - M.aim) * k; } }
}
