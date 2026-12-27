// Minas contracarro en las carreteras. Las pone la guerra (war/minefields.js) en unos pocos tramos cerca de posiciones de la milicia, así
// que son las mismas toda la campaña. Hacen falta cientos de kilos para que salten: a pie se puede pasar por encima, y eso permite
// acercarse a desactivarlas. Se descubren mirando el suelo: a pie casi siempre, en marcha casi nunca. Solo decide el anfitrión.
import { clamp, dist, RNG } from '../core/util.js';
import { onWire } from './traps.js';
export const MINE = { r: 0.36, see: 13, T: 5 };
export class Mines {
  constructor(g) { this.g = g; g.mines = this; this.R = new RNG(((g.seed || 1) ^ 0x2f6e2b1) >>> 0); this.t = 0; this.extra = []; }
  // st: 0 enterrada sin descubrir · 1 localizada · 2 fuera (desactivada o reventada)
  // extra: las que pone Zeus, que no son de la guerra ni se guardan con ella
  get list() { const L = this.g.war ? this.g.war.mines || [] : this.net || []; return this.extra.length ? L.concat(this.extra) : L; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  update(dt) {
    if (!this.auth) return; const L = this.list; if (!L.length) return; const g = this.g;
    // peso de una rueda encima. La milicia sabe por dónde pasar entre las suyas
    for (const v of g.vehicles.list) { if (v.asleep || v.away || v.speed < 0.25 || v.over) continue; const d = v.driver; if (d && d.alive && d.team === 1 && !d.human) continue; for (const m of L) { if (m.st > 1 || m.w || Math.abs(m.x - v.x) > 6 || Math.abs(m.y - v.y) > 6) continue; const n = Math.max(1, Math.ceil(v.speed * dt / 0.2)); let on = null; for (const c of v.def.comps) { if (!c.wheel) continue; const [x, y] = v.toWorld(c.x, c.y); for (let k = 0; k < n && !on; k++) if (dist(x - v.vx * dt * k / n, y - v.vy * dt * k / n, m.x, m.y) < MINE.r) on = c; if (on) break; } if (on) { this.blow(m, v, on); break; } } }
    this.t -= dt; if (this.t > 0) return; this.t = 0.25; for (const m of L) if (m.st === 0) this.look(m, 0.25);
  }
  // cada par de ojos propios suma según lo cerca que esté, lo despacio que vaya y la luz que haya
  look(m, dt) {
    const g = this.g; if (!g.world.loadedAt(m.x, m.y)) return; for (const a of [...g.humans, ...g.squad.map((q) => q.a)]) { if (!a.alive || a.downed || a.gone || a.k9) continue; const v = a.veh, R = v ? 22 : MINE.see, [X, Y] = m.tw ? onWire(m, a.x, a.y) : [m.x, m.y], d = dist(a.x, a.y, X, Y); if (d > R) continue; const sp = v ? v.speed : a.speed || 0, slow = v ? (sp < 4 ? 0.9 : sp < 8 ? 0.4 : sp < 12 ? 0.16 : 0.05) * (v.driver && !v.driver.human ? 2.6 : 1) : sp > 3 ? 0.3 : a.crouch ? 1.5 : 1, luz = !g.night ? 1 : a.nvg ? 0.7 : g.fires && g.fires.lit(X, Y) > 0.3 ? 0.9 : a.flashlight || (v && v.lit) ? 0.5 : 0.16; if (!g.world.los(a.x, a.y, a.eyeZ, X, Y, m.tw ? 0.25 : 0.1)) continue; m.q = (m.q || 0) + dt * 1.5 * (1 - d / R) ** 1.3 * slow * luz; if (m.q >= 1) { this.found(m, a); return; } }
  }
  found(m, a) {
    const g = this.g; for (const o of this.list) if (o.st === 0 && o !== m && dist(o.x, o.y, m.x, m.y) < 3.2) o.q = Math.max(o.q || 0, 0.6); m.st = 1; this.send(m); g.audio?.play('mine_find', m.x, m.y, { gain: 0.5, wet: 0.1 }); const s = g.squad.find((q) => q.a === a) || g.squad.find((q) => q.a.alive && !q.a.downed); if (g.time - (this.said ?? -99) > 7) { this.said = g.time; if (s) s.callout(m.tw ? '¡Quietos! Cable trampa, de lado a lado del camino.' : m.w ? '¡Bomba en el camino! Hay un cable: seguidlo o cortadlo.' : a === s.a || !a.human ? '¡Mina en el camino! Cuidado con las ruedas.' : 'Mina localizada. Que no la pise el vehículo.', 'contact'); if (a === g.player.a || a.veh === g.player.a.veh) g.hud?.toast(m.tw ? 'Cable trampa: córtalo o pasa por encima despacio' : m.w ? 'Bomba con cable en el camino' : 'Mina en el camino'); }
  }
  blow(m, v, c) {
    const g = this.g, by = null; m.st = 2; this.send(m); this.boom(m, by); if (!v) return; const lx = c.x, D = v.def, arm = D.body.armor ? 0.42 : 1, front = lx > 0; v.harm(c.id, 3, 'mina'); for (const o of D.comps) { if (o === c) continue; const d = Math.hypot((o.x ?? 0) - c.x, (o.y ?? 0) - c.y); if (o.wheel && d < 2) v.harm(o.id, 0.6, 'mina'); } if (front) { v.harm('engine', 0.55 / (D.body.armor ? 1.4 : 1), 'mina'); v.harm('radiator', 0.8, 'mina'); v.harm('steering', 0.7, 'mina'); } else { v.harm('trans', 0.6, 'mina'); v.leak = Math.max(v.leak || 0, 0.4); }
    for (const a of v.seats.slice()) { if (!a || !a.alive) continue; const [x, y] = v.toLocal(a.x, a.y), d = Math.hypot(x - c.x, y - c.y), k = arm * clamp(1.5 / (0.7 + d), 0, 1.35); a.supp = 1; g.vehicles.hurt(a, 'legL', 58 * k, v, null, 'mina'); g.vehicles.hurt(a, 'legR', 58 * k, v, null, 'mina'); g.vehicles.hurt(a, 'stomach', 26 * k, v, null, 'mina'); g.vehicles.hurt(a, 'thorax', 24 * k, v, null, 'mina'); if (a.isPlayer) { g.flashT = 0.6; g.fx.shake(0.6); } }
    if (g.vehicles.mine(v)) { const s = c.y > 0 ? -1 : 1; v.vx *= 0.35; v.vy *= 0.35; v.w += s * 1.6; } if (v.speed > 4 && D.mass < 3200 && this.R.next() < 0.3 && !v.over) { v.over = c.y > 0 ? -1 : 1; v.stopEngine(); g.vehicles.tipped(v); } if (this.R.next() < (D.body.armor ? 0.08 : 0.22)) g.vehicles.ignite(v, 0.35); v.dirty = true;
    if (g.war) g.war.event('mina', m.x, m.y, m.w ? 'Una bomba alcanza a un vehículo' : 'Un vehículo pisa una mina', { side: 1, see: 1 });
  }
  boom(m, by) { this.g.explosives.explode(m.x, m.y, 0.12, by, 'mine'); this.g.war && this.g.war.noise(m.x, m.y, 700, 0); }
  // una explosión al lado las hace saltar por simpatía
  near(x, y, r) { if (!this.auth) return; for (const m of this.list) if (m.st < 2 && dist(m.x, m.y, x, y) < r) { m.st = 2; this.send(m); this.g.later(0.05 + this.R.next() * 0.1, () => this.boom(m, null)); } }
  // desactivar: tumbado sobre ella cinco segundos, con las manos libres
  acts(a) { const out = []; for (const m of this.list) if (m.st === 1 && !m.w && Math.abs(m.x - a.x) < 1.7 && Math.abs(m.y - a.y) < 1.7) out.push({ id: 'mina' + m.id, x: m.x, y: m.y, r: 1.3, l: 'Desactivar la mina', d: MINE.T }); return out; }
  disarm(id, a) { const m = this.list.find((q) => 'mina' + q.id === id), g = this.g; if (!m || m.st > 1 || !a.alive || dist(a.x, a.y, m.x, m.y) > 2.4) return false; m.st = 2; m.off = 1; this.send(m); g.audio?.foley('selector', m.x, m.y, 1); g.hud && a === g.player.a && g.hud.toast('Mina desactivada'); g.events.emit('mineOff', m); return true; }
  // la IA que conduce para nosotros esquiva las que ya se conocen
  block(v, x, y, h) { const L = this.list; for (const m of L) { if (m.st !== 1) continue; const [mx, my] = m.tw ? onWire(m, x, y) : [m.x, m.y]; if (Math.abs(mx - x) > 5 || Math.abs(my - y) > 5) continue; const c = Math.cos(h), s = Math.sin(h), dx = mx - x, dy = my - y, lx = dx * c + dy * s, ly = -dx * s + dy * c; if (Math.abs(lx) < v.def.L / 2 + 0.3 && Math.abs(ly) < v.def.W / 2 + 0.3) return true; } return false; }
  known() { return this.list.filter((m) => m.st === 1); }
  send(m) { const N = this.g.net; if (N && N.isHost) N.toReady({ t: 'mine', m: [m.id, m.x, m.y, m.st, m.off ? 1 : 0, m.w, m.tw] }); }
  state() { return this.list.map((m) => [m.id, m.x, m.y, m.st, m.off ? 1 : 0, m.w, m.tw]); }
  apply(q) { this.net = this.net || []; const o = this.net.find((m) => m.id === q[0]); if (o) { o.st = q[3]; o.off = q[4]; } else this.net.push({ id: q[0], x: q[1], y: q[2], st: q[3], off: q[4], w: q[5] || undefined, tw: q[6] || undefined }); }
}
