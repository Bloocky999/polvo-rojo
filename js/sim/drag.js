// Arrastrar a un aliado malherido: se le agarra del chaleco y se tira de él andando hacia atrás. El cuerpo va como atado con una cuerda corta:
// sigue a quien tira, roza las paredes y, si se engancha, frena al que lo lleva. Con las manos ocupadas no se dispara: apuntar, disparar o
// recargar lo suelta. Lo decide y lo mueve el anfitrión; un invitado pide cogerlo o soltarlo y recibe la lista de quién lleva a quién.
import { clamp, angDiff, dist } from '../core/util.js';
import { near } from './spatial.js';
import { VKEYS } from './vehicles.js';
import { kgOf } from './breeds.js';
const REACH = 1.35, HOLD = 0.84, MIN = 0.62, SLACK = 0.34, MAX = 2.6;
export class Drag {
  constructor(g) { this.g = g; this.L = []; this.t = 0; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  of(a) { return this.L.find((p) => p.a === a) || null; }
  on(o) { return this.L.find((p) => p.o === o) || null; }
  // un perro solo puede con quien le permita su raza, contando lo que el herido lleva encima
  lifts(a, o) { return !a.k9 || kgOf(o) <= a.br.pull; }
  can(a, o, r = REACH) { return this.might(a, o, r) && this.lifts(a, o); }
  // el caído de al lado que le viene grande
  heavy(a) { if (!a.k9 || a.busy || this.of(a)) return null; for (const o of near(this.g, a.x, a.y, REACH)) if (this.might(a, o, REACH) && !this.lifts(a, o)) return o; return null; }
  might(a, o, r) { return !!(o && o !== a && o.team === a.team && o.alive && o.downed && !o.veh && !o.trans && !o.pull && !o.asleep && !this.on(o) && !(o.ai && o.ai.dragged) && a.alive && !a.downed && !a.veh && !a.trans && !a.mount && !a.mort && !a.carry && dist(a.x, a.y, o.x, o.y) < r); }
  // el caído más a mano
  near(a) { let b = null, bd = 9; if (a.busy || this.of(a)) return null; for (const o of near(this.g, a.x, a.y, REACH)) { if (!this.can(a, o)) continue; const d = dist(a.x, a.y, o.x, o.y); if (d < bd) { bd = d; b = o; } } return b; }
  ask(a, o) { if (!this.can(a, o) || a.busy) return false; if (!this.auth) { this.g.net.toHost({ t: 'dreq', by: a.id, o: o.id }); return true; } return this.take(a, o); }
  take(a, o) { if (this.of(a) || !this.can(a, o, a.remote ? REACH + 0.7 : REACH)) return false; this.L.push(this.hold(a, o)); this.sync(); return true; }
  hold(a, o) {
    if (o.ai && this.auth) { o.ai.dragged = a; o.ai.path = null; } if (o.act) o.act = null; if (!a.remote) { if (a.gun.reload >= 0) a.gun.reload = -1; a.ads = a.sprint = false; a.leanT = 0; a.glMode = false; a.act = { type: 'drag', t: 0, dur: 99, loop: true, two: 1, back: 1 }; }
    this.g.audio?.foley('rl_cloth', o.x, o.y, 1.6); return { a, o, m: 0 };
  }
  free(p) { const { a, o } = p; if (o.ai && o.ai.dragged === a) o.ai.dragged = null; o.vx = o.vy = 0; o.speed = 0; if (!a.remote && a.act && a.act.type === 'drag') a.act = null; if (o.alive) this.g.audio?.foley('gear', o.x, o.y, 0.6); }
  drop(a) { const p = this.of(a); if (!p) return; if (!this.auth) { this.g.net.toHost({ t: 'dreq', by: a.id, o: 0 }); this.L.splice(this.L.indexOf(p), 1); this.free(p); this.out = this.g.time; return; } this.L.splice(this.L.indexOf(p), 1); this.free(p); this.sync(); }
  update(dt) {
    for (const p of this.L.slice()) {
      const { a, o } = p; const bad = !a.alive || a.gone || a.downed || a.veh || a.trans || a.mount || !o.alive || !o.downed || o.veh || o.pull || o.gone || (!a.remote && !(a.act && a.act.type === 'drag')) || dist(a.x, a.y, o.x, o.y) > MAX;
      if (bad) { if (this.auth || !a.remote) this.drop(a); continue; }
      if (this.auth) this.tow(p, dt); if (!a.remote) this.tie(a, o, this.auth ? SLACK : SLACK + 0.4);
      p.m += o.speed * dt; if (p.m > 0.75) { p.m = 0; this.g.audio?.foley('rl_cloth', o.x, o.y, 1.1); if (this.auth) this.g.noise(o.x, o.y, 6, 'step', a); }
    }
    if (this.auth && this.L.length && this.g.net && (this.t -= dt) <= 0) this.sync();
  }
  tow(p, dt) {
    const { a, o } = p, dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy) || 1, want = clamp(d, MIN, HOLD), q = d + (want - d) * Math.min(1, dt * 10); o.px = o.x; o.py = o.y; o.x = a.x + dx / d * q; o.y = a.y + dy / d * q; o.collide();
    o.vx = (o.x - o.px) / dt; o.vy = (o.y - o.py) / dt; o.speed = Math.hypot(o.vx, o.vy); if (o.speed < 0.04) o.speed = o.vx = o.vy = 0;
  }
  // si el cuerpo se queda enganchado, quien tira tampoco avanza
  tie(a, o, k) { const dx = a.x - o.x, dy = a.y - o.y, d = Math.hypot(dx, dy), m = HOLD + k; if (d > m) { a.x = o.x + dx / d * m; a.y = o.y + dy / d * m; a.collide(); } }
  // el jugador que lo lleva: despacio, encorvado y de espaldas; puede mirar a los lados sin soltarlo
  control(pc, dt, inp) {
    const g = this.g, a = pc.a, p = this.of(a), o = p.o, no = inp.locked; pc.emp = pc.car = pc.cas = pc.drg = pc.rest = null; pc.door = no ? null : g.doors.nearest(a.x, a.y, 1.5);
    if (!no && (inp.pressed(VKEYS.subir) || inp.mouseL || inp.mouseR || inp.pressed('KeyR') || inp.pressed('KeyG'))) { this.drop(a); if (inp.mouseL) pc.trigLatch = true; a.updateGun(dt); return; }
    if (!no && inp.pressed('KeyF') && pc.door) g.doors.toggle(pc.door, a, false);
    let mx = (inp.held('KeyD') ? 1 : 0) - (inp.held('KeyA') ? 1 : 0), my = (inp.held('KeyS') ? 1 : 0) - (inp.held('KeyW') ? 1 : 0); if (inp.ax || inp.ay) { mx = inp.ax; my = inp.ay; } const ml = Math.hypot(mx, my); if (ml) { mx /= ml; my /= ml; }
    if (no || g.actors.some((q) => q !== a && q.alive && q.act && q.act.type === 'aid' && q.act.target === o)) mx = my = 0; // si lo están curando, no se le mueve
    const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, in0 = mx * ux + my * uy; if (in0 > 0 && d < 0.75) { mx -= ux * in0; my -= uy * in0; } // hacia él no se puede: está en medio
    pc.stamina = clamp(pc.stamina + dt * (ml ? -0.03 : 0.06), 0, 1); const sp = (in0 > 0.3 ? 0.6 : 1.05) * a.health.legFactor() * pc.weightFactor() * (0.65 + 0.35 * Math.min(1, pc.stamina * 3)); a.crouch = true; a.sprint = a.ads = false; a.leanT = 0; a.updateLean?.(dt); a.move(dt, mx * sp, my * sp, 6, 12);
    const to = Math.atan2(dy, dx), look = no ? 0 : clamp(angDiff(Math.atan2(inp.wy - a.y, inp.wx - a.x), to), -0.85, 0.85), t = to + look; a.aim += clamp(angDiff(t, a.aim), -dt * 5, dt * 5);
    pc.breath += ((1 - pc.stamina) * 1.1 + a.health.painEff * 0.5 - pc.breath) * dt * 2; a.supp = Math.max(0, a.supp - dt * 0.33); a.updateGun(dt); for (const h of pc.hitDirs) h.t -= dt; pc.hitDirs = pc.hitDirs.filter((h) => h.t > 0); pc.decayThreats(dt);
  }
  // ---- red
  sync() { this.t = 2; if (this.g.net && this.auth) this.g.net.send({ t: 'drag', L: this.L.map((p) => [p.a.id, p.o.id]) }); }
  onReq(a, id) { if (!id) { if (this.of(a)) this.drop(a); return; } const o = this.g.net.byId.get(id); if (!this.take(a, o)) { if (o && a.k9 && !this.lifts(a, o)) this.g.k9.tell(a, `Pesa demasiado para ti: ${Math.round(kgOf(o))} kg`); this.sync(); } }
  apply(L) {
    const W = L.map(([a, o]) => [this.g.net.byId.get(a), this.g.net.byId.get(o)]).filter(([a, o]) => a && o); for (const p of this.L.slice()) if (!W.some(([a, o]) => a === p.a && o === p.o)) { this.L.splice(this.L.indexOf(p), 1); this.free(p); }
    for (const [a, o] of W) if (!this.of(a) && !(a === this.g.player.a && this.g.time - (this.out ?? -9) < 0.6)) this.L.push(this.hold(a, o));
  }
}
