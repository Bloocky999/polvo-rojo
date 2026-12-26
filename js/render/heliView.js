// El Black Hawk dibujado: carrocería, caja con la gente sentada en las puertas, tiradores, rotor y el polvo que levanta. Lo usan la escena del
// camino (approach.js) y la partida, donde además baja, proyecta su sombra y suelta a cada uno cuando le toca (sim/arrive.js).
import { Rig, GUNS } from './rig.js';
import { art } from './heliArt.js';
import { MAXB, SUN } from './shade.js';
import { makeKit } from '../sim/kit.js';
import { HSEAT } from '../sim/arrive.js';
import { rigFor } from './dogRig.js';
import { clamp, angDiff } from '../core/util.js';
const PX = window.PIXI, C = Math.cos, S = Math.sin, spr = (t, w, x = 0) => { const s = new PX.Sprite(t); s.anchor.set(0.5); s.scale.set(w / t.width); s.x = x; return s; };
export const gunLook = (a) => { const q = a.guns[a.gi]; return q.w.draw || q.id; };
// muñeco sentado o de pie, con lo que lleva puesto esa persona. pose: lo que cambia respecto a estar quieto con el arma recogida
export function pose(R, x, y, dir, dt, o = {}) { R.update(Object.assign({ x, y, aim: dir, vx: 0, vy: 0, crouch: false, ads: false, sprint: false, reload: -1, empty: false, recoil: 0, dt, act: null, low: false, stow: true, look: 0 }, o)); }
export class Heli {
  // L: personas que van dentro, por orden de plaza
  constructor(L, seed = 3) {
    this.root = new PX.Container(); this.body = spr(art.body(), 17, -2.4); this.roof = spr(art.roof(), 17, -2.4); this.men = new PX.Container(); this.men.sortableChildren = true; this.root.addChild(this.body, this.men, this.roof); this.hub = spr(art.hub(), 1); this.disc = spr(art.disc(), 16.8); this.rot = new PX.Container(); for (const k of [0, 1]) { const b = spr(art.spin(), 16.8); b.alpha = k ? 0.55 : 1; this.rot.addChild(b); } this.tail = new PX.Graphics(); for (const [w, a] of [[0.2, 0.16], [0.12, 0.3], [0.05, 0.5]]) this.tail.beginFill(0x15160f, a).drawEllipse(0, 0, 1.68, w).endFill(); this.tail.position.set(-10.02, 0.5); this.root.addChild(this.tail, this.disc, this.rot, this.hub);
    // los dos tiradores, asomados con su ametralladora
    this.crew = [1, -1].map((s) => { const R = new Rig(makeKit('operator', seed * 17 + s, null), 'm4'); this.men.addChild(R.root); R.root.zIndex = 2; const g = new PX.Graphics(); g.beginFill(0x17181a).drawRoundedRect(-0.32, -0.075, 0.62, 0.15, 0.03).drawRect(0.28, -0.03, 0.72, 0.06).drawRect(0.95, -0.045, 0.12, 0.09).endFill().beginFill(0x4b5236).drawRect(-0.2, 0.08, 0.26, 0.16).endFill(); this.men.addChild(g); g.zIndex = 3; return { R, g, s }; });
    this.pax = L.map((a, i) => { const R = rigFor(a, () => new Rig(a.kit, gunLook(a))), q = HSEAT[i % 8]; this.men.addChild(R.root); R.root.zIndex = 1; return { a, R, q, i, on: true }; }); this.t = seed; this.see = 0;
  }
  add(a, i) { const R = rigFor(a, () => new Rig(a.kit, gunLook(a))); this.men.addChild(R.root); R.root.zIndex = 1; this.pax.push({ a, R, q: HSEAT[i % 8], i, on: true }); }
  // inside: quien mira va dentro (el techo se quita) · look(a): hacia dónde mira cada uno, en ejes del helicóptero
  update(dt, inside, look, nv) {
    this.t += dt; this.see += ((inside ? 1 : 0) - this.see) * Math.min(1, dt * 5); this.roof.alpha = this.hub.alpha = 1 - this.see; const k = 1 - this.see * 0.45; this.disc.alpha = k; this.rot.children[0].rotation = this.t * 27; this.rot.children[1].rotation = this.t * 27 + 0.8; this.rot.alpha = k; this.men.visible = this.see > 0.02; if (!this.men.visible) return;
    for (const c of this.crew) { const w = c.s * (1.35 + 0.35 * S(this.t * 0.4 + c.s)); pose(c.R, 1.42, c.s * 0.72, w, dt, { stow: false }); c.g.position.set(1.45 + C(w) * 0.42, c.s * 0.72 + S(w) * 0.42); c.g.rotation = w; }
    for (const p of this.pax) { p.R.root.visible = p.on; if (!p.on) continue; const base = p.q[2] * 1.57, l = look ? look(p.a, base) : base, b = S(this.t * 9 + p.i * 2) * 0.004; pose(p.R, p.q[0] + b, p.q[1] + b, base, dt, { crouch: true, look: clamp(angDiff(l, base), -1.25, 1.25), nvg: nv ? nv(p.a) : p.a.nvg }); }
  }
  // cabeceo y alabeo, vistos desde arriba: la carrocería se acorta y todo lo que está más alto se desplaza (el rotor va a 3,6 m del suelo de la caja)
  tilt(pit, rol) { const x = -Math.sin(pit) * 2.6, y = Math.sin(rol) * 2.6; for (const s of [this.disc, this.rot, this.hub]) s.position.set(x, y); this.disc.scale.set(16.8 / this.disc.texture.width * C(pit * 1.4), 16.8 / this.disc.texture.height * C(rol * 1.4)); this.rot.scale.set(C(pit * 1.4), C(rol * 1.4)); this.roof.position.set(-2.4 + x * 0.55, y * 0.55); const a = C(pit * 1.6), b = C(rol * 1.6); this.body.scale.set(17 / this.body.texture.width * a, 17 / this.body.texture.width * b); this.men.scale.set(a, b); this.tail.position.set(-10.02 * a + x * 0.5, 0.5 + y * 0.3); }
  destroy() { this.root.destroy({ children: true }); }
}
export class HeliView {
  constructor(g) { this.g = g; this.h = null; this.dt = 0; }
  drop() { if (!this.h) return; this.h.destroy(); this.sh.destroy(); this.h = null; }
  render(dt, alpha) {
    const g = this.g, A = g.fly, H = A && !A.scene && A.H; if (!H || A.k !== 'helo') { this.drop(); this.px = null; return; } const R = g.renderer; if (this.h && this.H0 !== H) this.drop(); this.H0 = H; if (!this.h) { this.h = new Heli(A.k === 'helo' && A.pre ? [] : A.L); R.highPart.addChild(this.h.root); this.sh = new PX.Container(); this.cs = [0, 1, 2].map((n) => { const s = spr(art.cast(n), 21, 0); s.anchor.set(12.9 / 21 - 0.0, 0.5); s.tint = SUN; s.blendMode = MAXB; this.sh.addChild(s); return s; }); this.cr = spr(art.castRotor(), 17.6); this.cr.tint = SUN; this.cr.blendMode = MAXB; this.sh.addChild(this.cr); R.lowShadow.addChild(this.sh); this.px = [H.x, H.y, H.h]; } for (const a of A.L) if (a.ride && a.ride.i < 8 && !this.h.pax.some((p) => p.a === a)) this.h.add(a, a.ride.i);
    const V = this.h, me = g.viewer || g.player.a, k = 1 + H.z * 0.011; const u = Math.min(1, dt * 14); this.px[0] += (H.x - this.px[0]) * (H.z === 0 ? 1 : u); this.px[1] += (H.y - this.px[1]) * (H.z === 0 ? 1 : u); this.px[2] += angDiff(H.h, this.px[2]) * u; const [x, y, h] = this.px; V.root.position.set(x, y); V.root.rotation = h; V.root.scale.set(k); V.tilt(H.pit, H.rol); for (const p of V.pax) { const q = p.a.ride; p.on = !!q && !!q.hide && !(q.ev && q.i !== p.i); }
    const near = !!me.ride || Math.hypot(me.x - x, me.y - y) < 5; V.update(dt, near, (a, base) => (a.isPlayer || a.human ? a.aim - h : base + 0.3 * S(g.time * 0.5 + a.id))); V.rot.alpha = V.disc.alpha = near ? 0.5 : 0.9;
    const sd = g.sunShadow || [0.5, -0.2], m = Math.hypot(...sd), q = m > 1.4 ? 1.4 / m : 1, ox = sd[0] * q * (H.z + 1.4), oy = sd[1] * q * (H.z + 1.4), z = H.z, dk = g.night ? 0.8 : 1;
    // nítida posado, y cuanto más alto, más grande, más clara y más borrosa. La del rotor cae más lejos, porque está más arriba
    this.sh.position.set(x + ox, y + oy); this.sh.rotation = h; const w = [clamp(1 - z / 5, 0, 1), clamp(Math.min(z / 4, 1 - (z - 12) / 14), 0, 1), clamp((z - 9) / 14, 0, 1)]; this.cs.forEach((s, i) => { s.alpha = w[i] * [0.95, 0.85, 0.55][i] * dk; s.visible = s.alpha > 0.01; s.scale.set(21 / s.texture.width * (1 + z * 0.004)); }); const c = C(-h), n = S(-h), rx = sd[0] * q * 2.4, ry = sd[1] * q * 2.4; this.cr.position.set(rx * c - ry * n, rx * n + ry * c); this.cr.rotation = V.t * 27; this.cr.alpha = dk * clamp(1 - z / 60, 0.35, 1);
    this.wash(dt, x, y, H); if (H.z < 14 && me.ride) g.fx.shake(0.05 * (1 - H.z / 14));
  }
  // el chorro del rotor contra el suelo: un anillo de polvo que sale hacia fuera y, de cerca, casi no deja ver
  wash(dt, x, y, H) {
    const g = this.g, k = g.fly ? g.fly.dust : 0; if (k <= 0.02) return; this.dt += dt * 120 * k; const T = g.fx.T.puff; while (this.dt > 1) { this.dt--; const a = Math.random() * 6.283, r = 3.5 + Math.random() * 6.5, X = x + C(a) * r, Y = y + S(a) * r, i = g.world.idx(X, Y); if (i < 0 || g.world.top[i] > 1.2) continue; const m = g.world.gmat[i], loose = m === 0 || m === 1 || m === 2 || m === 9 ? 1 : 0.45, v = 6 + Math.random() * 8, w = 1.6; g.fx.spawn('high', T[(Math.random() * 3) | 0], { x: X, y: Y, vx: C(a) * v - S(a) * w, vy: S(a) * v + C(a) * w, s0: 2.4 + Math.random() * 1.6, s1: 6.5 + Math.random() * 5, a0: (0.22 * k + 0.04) * loose, a1: 0, life: 1.3 + Math.random() * 1.4, drag: 1.1, tint: loose > 0.5 ? 0xc9b088 : 0xaaa294, vr: Math.random() - 0.5 }); }
  }
}
