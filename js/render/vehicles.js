// Dibujo de los vehículos: capas de carrocería, ruedas que giran y se orientan, puertas con bisagra, techo que se aclara
// cuando vas dentro, torreta, daños visibles, polvo, humo, rodadas y luces. Solo lee la simulación.
import { BeltParts, beltId, reloadPose2 } from './reload.js';
import { artOf, wheelTex, sideTex, doorTex, drawM2, drawShield, PAINT } from './vehicleArt.js';
import { TPPM } from './paint.js';
import { Skin, paintMarks } from './vehicleMarks.js';
import { SM, GM } from '../world/materials.js';
import { lerp, clamp, rnd, angDiff } from '../core/util.js';
const PX = window.PIXI, K = 1 / TPPM, TEX = new Map();
const cached = (k, f) => { let t = TEX.get(k); if (!t || t.destroyed) TEX.set(k, (t = f())); return t; };
const sprite = (cv, ax = 0.5, ay = 0.5) => { const s = new PX.Sprite(cv instanceof PX.Texture ? cv : PX.Texture.from(cv)); s.anchor.set(ax, ay); s.scale.set(K); return s; };
// dónde y cómo se dibuja un vehículo en este fotograma, entre dos pasos de la simulación. Lo usan él y quienes van dentro: si cada
// uno se interpolara por su cuenta, los ocupantes temblarían respecto a la carrocería
export function poseOf(g, v, alpha) {
  let dh = v.h - v.ph; if (Math.abs(dh) > Math.PI) dh -= Math.sign(dh) * Math.PI * 2; const x = lerp(v.px, v.x, alpha), y = lerp(v.py, v.y, alpha), h = v.ph + dh * alpha, c = Math.cos(h), s = Math.sin(h), lean = v.over ? 0 : v.roll + (v.lean || 0), jig = v.engine ? Math.sin(g.time * (30 + v.rpm * 0.02) + v.id) * 0.0025 * (1 + (1 - v.hp.engine) * 3) : 0, k = lean * v.def.H * 0.4 + jig;
  return { x, y, h, lean, ox: -s * k, oy: c * k, dh: h - v.h, aim: (M) => { const b = M.aim1 ?? M.aim, a = M.aim0 ?? b; return a + angDiff(b, a) * alpha; }, at: (a, b) => [x + c * a - s * b, y + s * a + c * b] };
}
export class VehicleView {
  constructor(game, v, drawDShK) {
    const R = game.renderer, D = v.def, col = PAINT[D.id] ? PAINT[D.id][v.color % PAINT[D.id].length] : D.body.col, A = cached('a' + D.id + col, () => { const a = artOf(D, col); return { base: PX.Texture.from(a.base), roof: PX.Texture.from(a.roof), rx: a.rx, cb: a.base, cr: a.roof }; }); this.g = game; this.v = v; this.col = col; this.D = D;
    this.low = new PX.Container(); this.low.zIndex = 4; this.top = new PX.Container(); this.top.zIndex = 20; R.lowActors.addChild(this.low, this.top); this.parts = [];
    this.sh = new PX.Graphics(); R.lowShadow.addChild(this.sh);
    this.wheels = D.comps.filter((c) => c.wheel && !c.track).map((c) => { const s = sprite(cached('w' + c.r + c.w, () => PX.Texture.from(wheelTex(c.r, c.w, D.id !== 'technical')))); s.position.set(c.x, c.y); this.low.addChild(s); return { s, c, front: c.x > 0 }; });
    this.base = sprite(A.base); this.low.addChild(this.base);
    this.doors = D.doors.map((d, i) => { if (d.drop) { const g = new PX.Graphics(); g.beginFill(0x4a4434).drawRect(-0.55, 0, 0.55, d.len).endFill(); g.lineStyle({ width: 0.03, color: 0x1c1a15, alpha: 0.6 }).drawRect(-0.55, 0, 0.55, d.len); g.position.set(d.hinge[0], d.hinge[1]); this.low.addChildAt(g, 0); return { g, d }; } const s = sprite(cached('d' + D.id + col + d.len + (d.soft ? 's' : ''), () => PX.Texture.from(doorTex(D, d, col))), 0.04 / (d.len + 0.08), 0.5); s.position.set(d.hinge[0], d.hinge[1]); this.top.addChild(s); return { s, d }; });
    this.roof = sprite(A.roof); this.roof.x = A.rx; this.top.addChild(this.roof); this.skin = { base: new Skin(this.base, A.cb), roof: new Skin(this.roof, A.cr, A.rx), doors: this.doors.map((q) => (q.s ? new Skin(q.s, q.s.texture.baseTexture.resource.source) : null)) };
    this.guns = v.guns.map((M) => { const c = new PX.Container(), gun = new PX.Graphics(); (M.kind === 'dshk' ? drawDShK : drawM2)(gun); const bp = new BeltParts(beltId(M)); c.addChild(gun, bp.root); c.scale.set(0.01); c.zIndex = 26; R.lowActors.addChild(c); let sh = null; if (M.o.shield) { sh = new PX.Graphics(); drawShield(sh); sh.scale.set(0.01); sh.zIndex = 27; R.lowActors.addChild(sh); } return { M, c, sh, bp }; });
    this.brk = new PX.Graphics(); for (const s of [-1, 1]) this.brk.beginFill(0xff2a18, 1).drawRoundedRect(-D.L / 2 - 0.01, s * D.W * 0.4 - 0.08, 0.05, 0.16, 0.02).endFill(); this.low.addChild(this.brk); this.key = ''; this.trail = 0; this.puff = 0; this.dust = 0; this.alpha = 1; this.seen = false;
  }
  destroy() { for (const q of [this.low, this.top, this.sh, ...this.guns.flatMap((G) => [G.c, G.sh].filter(Boolean))]) q.destroy({ children: true }); for (const s of [this.skin.base, this.skin.roof, ...this.skin.doors]) s && s.destroy(); this.side && this.side.destroy(); }
  // los daños van pintados en la propia chapa (vehicleMarks.js); aquí, además, el tono del metal quemado y las ruedas reventadas
  repaint() {
    const v = this.v; paintMarks(this.skin, v);
    const tint = v.dead ? 0x3b3733 : v.fire > 0.4 ? 0x8a8078 : 0xffffff; this.base.tint = this.roof.tint = tint; for (const d of this.doors) if (d.s) d.s.tint = tint; this.wheels.forEach((w) => { const f = v.hp[w.c.id] <= 0; w.s.scale.set(K * (f ? 1.06 : 1), K * (f ? 1.22 : 1)); w.s.tint = v.dead ? 0x2a2724 : 0xffffff; });
  }
  render(dt, alpha) {
    const g = this.g, v = this.v, D = this.D, R = g.renderer, V0 = R.view0; if (v.asleep) { this.show(false); return; } const Q = poseOf(g, v, alpha), { x, y, h, lean, ox, oy } = Q, m = v.rad + 4;
    const off = V0 && (x < V0.x0 - m || x > V0.x0 + V0.vw + m || y < V0.y0 - m || y > V0.y0 + V0.vh + m), me = g.viewer || g.player.a, own = v.seats.includes(me) || (me.trans && me.trans.v === v);
    // los del enemigo, solo si se ven; los parados que ya se han visto siguen ahí
    if (own || !v.seats.some((a) => a && a.alive && a.team !== me.team) || v._vis) { if (v._vis || own) this.seen = true; this.alpha += (1 - this.alpha) * Math.min(1, dt * 9); } else if (!(this.seen && v.rest > 0.3)) { this.alpha += (0 - this.alpha) * Math.min(1, dt * 7); if (v.moving) this.seen = false; }
    this.show(!off && this.alpha > 0.02); if (off) { this.effects(dt, x, y, h, true); return; }
    const k = v.doors.map((d) => (d.jam ? 1 : 0)).join('') + v.dents.length + '|' + (v.hn || (v.holes ? v.holes.length : 0)) + '|' + v.wear.map((q) => Math.round(q * 6)).join('') + v.dead + (v.fire > 0.4) + Object.values(v.hp).map((q) => (q <= 0 ? 1 : 0)).join(''); this.repT = (this.repT || 0) - dt; if (k !== this.key && this.repT <= 0) { this.key = k; this.repT = 0.07; this.repaint(); }
    for (const q of [this.low, this.top]) { q.position.set(x, y); q.rotation = h; q.alpha = this.alpha; } this.top.position.set(x + ox, y + oy); this.base.position.set(0, lean * 0.12); this.base.scale.y = K * (1 - Math.abs(lean) * 0.25);
    const over = !!v.over; if (over && !this.side) { this.side = sprite(sideTex(D, this.col)); this.low.addChild(this.side); } if (this.side) { this.side.visible = over; this.side.scale.y = K * -v.over; this.side.tint = v.dead ? 0x3b3733 : 0xffffff; } this.base.visible = !over; this.top.visible = this.top.visible && !over; for (const w of this.wheels) { w.s.visible = !over; if (w.front) w.s.rotation = v.st; }
    const inside = own && !over; const want = inside ? 0.16 : 1; this.roof.alpha += (want - this.roof.alpha) * Math.min(1, dt * 8);
    this.doors.forEach((q, i) => { const d = v.doors[i], a = d.ang; if (q.g) { q.g.scale.x = 0.05 + a * 0.95; q.g.visible = a > 0.03; } else { q.s.rotation = q.d.dir + q.d.swing * a * q.d.max; q.s.visible = !over; } });
    const sd = g.sunShadow || [0.5, -0.2], H = over ? D.W * 0.7 : D.H; this.shadow(x, y, h, sd[0] * H, sd[1] * H); this.sh.alpha = (g.night ? 0.22 : 0.36) * this.alpha; this.brk.alpha = v.driver && (v.ctl.brake > 0.2 || v.ctl.hand || v.accF < -2.2) && v.hp.battery > 0 && !v.dead ? 0.95 : 0.12;
    for (const G of this.guns) { const M = G.M, rt = M.gun.reload; if (rt >= 0 || G.busy) { G.bp.pose(rt >= 0 ? reloadPose2(beltId(M), Math.min(1, rt)) : null); G.busy = rt >= 0; } const rec = M.recoil, a = Q.aim(M); const [gx, gy] = Q.at(M.o.x, M.o.y); G.c.position.set(gx + ox - Math.cos(a) * rec * 0.03, gy + oy - Math.sin(a) * rec * 0.03); G.c.rotation = a + (rec ? (Math.random() - 0.5) * rec * 0.012 : 0); G.c.alpha = this.alpha; G.c.visible = this.low.visible && !over; if (G.sh) { G.sh.position.set(gx + ox, gy + oy); G.sh.rotation = a; G.sh.alpha = this.alpha; G.sh.visible = G.c.visible; } }
    this.effects(dt, x, y, h, false);
  }
  // sombra: la planta barrida en la dirección del sol, más corta en el morro y la caja, que son más bajos
  shadow(x, y, h, sx, sy) { const k = [x, y, h].map((q) => Math.round(q * 200)).join(); if (k === this.shK) return; this.shK = k; const D = this.D, g = this.sh, c = Math.cos(h), s = Math.sin(h); g.clear(); g.beginFill(0x000000, 1); const P = []; for (const [a, b, w, f] of [[-D.L / 2, D.L / 2, D.W / 2 - 0.04, 0.55], D.body.truck ? [0.85, 2.15, D.W / 2 - 0.06, 0.95] : [D.id === 'technical' ? -0.55 : -1.3, 0.85, D.W / 2 - 0.12, 0.9]]) for (const [lx, ly] of [[a, -w], [b, -w], [b, w], [a, w]]) { const X = x + c * lx - s * ly, Y = y + s * lx + c * ly; P.push([X, Y], [X + sx * f, Y + sy * f]); } P.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const half = (L) => { const o = []; for (const p of L) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; g.drawPolygon(half(P).concat(half(P.slice().reverse())).flat()); g.endFill(); }
  show(on) { this.low.visible = this.top.visible = this.sh.visible = on; for (const G of this.guns) { G.c.visible = on; if (G.sh) G.sh.visible = on; } }
  effects(dt, x, y, h, off) {
    const v = this.v, g = this.g, fx = g.fx, D = this.D, sp = v.speed, W = g.world; if (!dt) return; const soft = fx.T.puff, sf = v.surf, loose = sf === GM.SAND || sf === GM.DIRT || sf === GM.GRASS || sf === GM.GRAVEL, at = (a, b) => v.toWorld(a, b);
    if (!off) { // humo del escape y del motor averiado
      this.puff -= dt; if (this.puff <= 0 && (v.engine || v.startT > 0) && !v.over) { this.puff = 0.16 - 0.1 * Math.abs(v.thr); const [X, Y] = at(-D.L / 2 - 0.05, -D.W * 0.32), dark = D.drive.diesel && Math.abs(v.thr) > 0.6 ? 0x4a4743 : 0x9a958c; fx.spawn('low', soft[(Math.random() * 3) | 0], { x: X, y: Y, vx: v.vx * 0.3 - Math.cos(h) * 0.7, vy: v.vy * 0.3 - Math.sin(h) * 0.7, s0: 0.14, s1: rnd(0.6, 1.1), a0: 0.12 + 0.2 * Math.abs(v.thr), a1: 0, life: rnd(0.6, 1.2), drag: 1.4, tint: dark, wind: 0.8 }); }
      const hurt = v.fire > 0 ? 1 : v.temp > 0.95 ? 0.7 : v.hp.engine < 0.45 && v.engine ? 0.5 : 0; this.smk = (this.smk || 0) + dt * hurt * (v.fire > 0 ? 9 : 5); while (this.smk > 1) { this.smk--; const [X, Y] = at(rnd(0.9, 1.9), rnd(-0.4, 0.4)); fx.spawn('high', soft[(Math.random() * 3) | 0], { x: X, y: Y, vx: v.vx * 0.25 + rnd(-0.2, 0.2), vy: v.vy * 0.25 + rnd(-0.2, 0.2), s0: 0.4, s1: rnd(1.8, 3.6), a0: v.fire > 0 ? 0.55 : 0.28, a1: 0, life: rnd(2.5, 5), drag: 0.8, tint: v.fire > 0 ? 0x24211f : v.temp > 0.95 ? 0xd8d6d0 : 0x55514b, wind: 1.6 }); }
      if (v.fire > 0) { this.fl = (this.fl || 0) + dt * 40 * v.fire; while (this.fl > 1) { this.fl--; const [X, Y] = at(rnd(0.6, 2.1) - (v.fire > 0.6 ? rnd(0, 2.6) : 0), rnd(-0.7, 0.7)); fx.spawn('fx', fx.T.flame, { x: X, y: Y, vx: v.vx * 0.5 + rnd(-0.3, 0.3), vy: v.vy * 0.5 + rnd(-0.3, 0.3), s0: rnd(0.4, 0.9), s1: 0.1, a0: 0.9, a1: 0, life: rnd(0.25, 0.6), wind: 0.7, rot: rnd(0, 6.28), vr: rnd(-2, 2) }); } fx.light(x + Math.cos(h) * 1.2, y + Math.sin(h) * 1.2, 1.6, 6 + 5 * v.fire, [1, 0.55, 0.2], 1.5 * v.fire * rnd(0.8, 1.1), 0.03, 2); }
      this.dust += dt * (loose ? sp * 1.5 : sp * 0.12) + dt * v.slip * 10; while (this.dust > 1) { this.dust--; const [X, Y] = at(-D.L * 0.36, (Math.random() < 0.5 ? -1 : 1) * D.W * 0.42); fx.spawn('high', soft[(Math.random() * 3) | 0], { x: X, y: Y, vx: -v.vx * 0.05 + rnd(-0.3, 0.3), vy: -v.vy * 0.05 + rnd(-0.3, 0.3), s0: 0.35, s1: rnd(1.2, 2.6), a0: loose ? 0.26 : 0.08, a1: 0, life: rnd(1, 2.2), drag: 1, tint: 0xc8b08a, wind: 1.2 }); } }
    // rodadas en blando y goma en el asfalto
    this.trail += sp * dt; const mark = loose || v.skid > 0.3; if (mark && this.trail > (loose ? 0.42 : 0.3) && !v.over && this.alpha > 0.5) { this.trail = 0; const a = Math.atan2(v.vy, v.vx); for (const s of [-1, 1]) { const [X, Y] = at(-D.L * 0.33, s * D.track / 2); fx.decal(fx.T.soft, X, Y, loose ? 0.34 : 0.26, a, loose ? 0x4a3a26 : 0x0b0a09, loose ? 0.22 : 0.3 * v.skid, 2.1); } } else if (!mark) this.trail = 0;
    if (v.leak > 0 && v.fuel > 0 && Math.random() < dt * 4) { const [X, Y] = at(-1.2, 0.4); fx.decal(fx.T.soft, X + rnd(-0.1, 0.1), Y + rnd(-0.1, 0.1), rnd(0.2, 0.5), 0, 0x15110a, 0.3); }
  }
  // focos encendidos (de noche se notan; de día, casi nada)
  lamps(out) { const v = this.v; if (!v.lit || v.hp.battery <= 0 || v.dead || v.asleep || this.alpha < 0.3) return; const h = v.h, c = Math.cos(h), s = Math.sin(h); for (const [lx, ly] of this.D.lights) { const [x, y] = v.toWorld(lx + 0.1, ly); out.push({ x, y, z: 0.85, r: 34, color: [1, 0.93, 0.8], int: this.g.night ? 2.1 : 0.7, spot: [c, s, 0.965, 0.8], prio: 3 }); } }
}
