// Lo que cae del cielo, visto desde arriba: la sombra del avión que cruza, las campanas de los paracaídas con quien cuelga debajo y sus
// sombras en el suelo, que se juntan con ellos al bajar. Al tocar tierra la campana se
// desinfla, se pliega y se recoge.
import { clamp } from '../core/util.js';
import { Skin, Parts, ARM1, LEG1 } from './skins.js';
import { makeKit } from '../sim/kit.js';
import { DogRig, slingArt } from './dogRig.js';
import { MAXB, SUN, AO } from './shade.js';
const PX = window.PIXI, S = Math.sin, C = Math.cos, R0 = { man: 1.95, box: 1.6, veh: 2.1 }, COL = { man: [0x7d7f5c, 0x6b6e4e], box: [0xb9b394, 0xa39d80], veh: [0x74785a, 0x62664b] }, shade = (c, f) => (Math.min(255, ((c >> 16) & 255) * f) << 16) | (Math.min(255, ((c >> 8) & 255) * f) << 8) | Math.min(255, (c & 255) * f);
// transporte de ala alta y cuatro turbohélices, en metros, con el morro hacia +x: solo se ve su sombra
function planeShape(g) { const P = [[15, 0], [14.2, 1.5], [11, 2.1], [4.6, 2.2], [3.6, 20], [0.4, 20.2], [-1.6, 2.1], [-8, 1.7], [-11.4, 1.1], [-12.4, 8], [-15.2, 8.2], [-15.6, 0]]; g.beginFill(0, 1).drawPolygon([...P, ...P.slice().reverse().map(([x, y]) => [x, -y])].flat()); for (const y of [6.4, 13]) for (const k of [-1, 1]) g.drawEllipse(5, y * k, 3, 0.95).drawEllipse(7.9, y * k, 0.25, 2.1); g.endFill(); }
class Chute {
  constructor(g, c) {
    const R = g.renderer; this.c = c; this.root = new PX.Container(); this.load = new PX.Graphics(); this.cords = new PX.Graphics(); this.top = new PX.Graphics(); this.sh = new PX.Graphics(); this.sh.blendMode = MAXB; this.root.addChild(this.load, this.cords, this.top); R.highPart.addChild(this.root); R.lowShadow.addChild(this.sh); const r = R0[c.kind], [a, b] = COL[c.kind], n = 14, G = this.top;
    // un vehículo cuelga de un racimo de tres; gajos alternos, algo hundidos entre cuerdas, con la luz del lado del sol y la chimenea en el centro
    const lob = c.kind === 'veh' ? [[2.05, 0], [-1.02, 1.78], [-1.02, -1.78]] : [[0, 0]]; this.w = c.kind === 'veh' ? 4 : r; for (const [ox, oy] of lob) { for (let i = 0; i < n; i++) { const p = i / n * 6.283, q = (i + 1) / n * 6.283, m = (p + q) / 2, lit = 1 + 0.2 * C(m - 3.6); G.beginFill(shade(i % 2 ? a : b, lit)).moveTo(ox, oy).lineTo(ox + C(p) * r, oy + S(p) * r).quadraticCurveTo(ox + C(m) * r * 0.93, oy + S(m) * r * 0.93, ox + C(q) * r, oy + S(q) * r).closePath().endFill(); } G.lineStyle(0.035, shade(b, 0.62), 0.8); for (let i = 0; i < n; i++) { const p = i / n * 6.283; G.moveTo(ox + C(p) * r * 0.06, oy + S(p) * r * 0.06).lineTo(ox + C(p) * r, oy + S(p) * r); } G.lineStyle(0).beginFill(0xffffff, 0.08).drawCircle(ox - r * 0.28, oy + r * 0.14, r * 0.5).endFill().beginFill(shade(b, 0.42)).drawCircle(ox, oy, r * 0.06).endFill(); }
    this.r = r; const L = this.load; if (c.kind === 'man') { const k = makeKit('operator', 1); const K = new Skin(k), P = new Parts(); P.scale.set(0.01); P.begin(); for (const [e, s] of [['L', -1], ['R', 1]]) { P.put(K.get('boot:' + e), 9, s * 9); P.seg(K.get('thigh:' + e), [-3, s * 7], [7, s * 9], LEG1); } P.put(K.get('hips'), 0, 0); P.put(K.get('torso:1'), 0, 0); for (const [e, s] of [['L', -1], ['R', 1]]) { P.seg(K.get('armUp:' + e), [3, s * 18], [9, s * 32], ARM1); P.seg(K.get('armLo:' + e), [9, s * 32], [7, s * 21], ARM1); P.put(K.get('hand:' + e), 7, s * 21, -s * 1.7); } P.put(K.get('head:helmet'), 2, 0); P.end(); L.addChild(P); }
    else if (c.kind === 'box') { L.beginFill(0x3f4630).drawRect(-0.62, -0.45, 1.24, 0.9).endFill().beginFill(0x565f41).drawRect(-0.57, -0.4, 1.14, 0.8).endFill().lineStyle(0.05, 0xc9b98a).moveTo(-0.25, -0.45).lineTo(-0.25, 0.45).moveTo(0.25, -0.45).lineTo(0.25, 0.45).lineStyle(0); }
    else { L.beginFill(0x4a4028).drawRect(-2.7, -1.35, 5.4, 2.7).endFill().beginFill(0x8b7a56).drawRoundedRect(-2.4, -1.05, 4.8, 2.1, 0.3).endFill().beginFill(0x6f6144).drawRect(-1.9, -0.95, 2.2, 1.9).endFill().beginFill(0x20262a).drawRect(0.4, -0.85, 0.35, 1.7).endFill(); } if (c.dog && c.dog.k9) { this.dog = new DogRig(c.dog.k9); L.addChild(this.dog.root, slingArt(new PX.Graphics())); } /* colgado del pecho */ L.rotation = c.h;
  }
  render(g) {
    const c = this.c, t = g.time, on = t >= c.t0, sd = g.sunShadow || [0.5, -0.2]; this.root.visible = this.sh.visible = on; if (!on) return; if (c.st === 2) { this.fall(g, t - c.t0 - c.T, sd); return; }
    if (this.dog) { const d = c.dog, dt = Math.min(0.05, Math.max(0, t - (this.dt0 ?? t))); this.dt0 = t; this.dog.update({ x: 0.46, y: 0, aim: 0, hd: 0, look: d.isPlayer || d.human ? clamp(Math.atan2(S(d.aim - c.h), C(d.aim - c.h)), -1.1, 1.1) : 0.4 * S(t * 0.8), vx: 0, vy: 0, dt, limp: 0 }); this.dog.root.scale.x *= 0.72; this.load.rotation = c.h; }
    const z = c.z, op = c.up, k = 1 + z * 0.009, sw = S(t * 1.15 + c.sd), ox = C(c.sd) * sw * 0.9, oy = S(c.sd) * sw * 0.9, br = 1 + 0.025 * S(t * 2.6 + c.sd); this.root.position.set(c.x, c.y); this.root.scale.set(k); this.root.alpha = clamp((t - c.t0) * 2, 0, 1);
    // arriba apenas se ve, y nunca tapa a quien juega. La campana va por encima y algo al lado de quien cuelga; mientras se abre es estrecha y larga
    const X = ox + C(c.sd + 1.2) * 1.5, Y = oy + S(c.sd + 1.2) * 1.5; this.top.position.set(X, Y); this.top.scale.set((0.25 + 0.75 * op) * br); this.top.rotation = c.sd + t * 0.05; this.air = { x: X, y: Y, rot: this.top.rotation, k: this.top.scale.x, a: 1 }; { const P = g.viewer || g.player.a, over = Math.hypot(P.x - c.x - X, P.y - c.y - Y) < this.w * k + 0.8 ? 0.45 : 1; this.top.alpha = clamp(1.05 - z / 62, 0.32, 0.92) * over; this.air.a = this.top.alpha; this.cords.alpha = this.top.alpha; } const K = this.cords; K.clear().lineStyle(0.03, 0xd9d6c4, 0.7); for (let i = 0; i < 8; i++) { const a = i * 0.785 + c.sd, r = this.w * 0.9 * (0.25 + 0.75 * op); K.moveTo(0, 0).lineTo(X + C(a) * r, Y + S(a) * r); }
    const m = Math.hypot(...sd), q = m > 1.9 ? 1.9 / m : 1, sun = 1, r = this.w * (0.25 + 0.75 * op); this.sh.clear().beginFill(SUN, 0.75 * sun * clamp(1.2 - z / 90, 0.25, 1)).drawEllipse(sd[0] * q * (z + 6) + X, sd[1] * q * (z + 6) + Y, r, r * 0.92).endFill().beginFill(SUN, 0.9 * sun * clamp(1.1 - z / 60, 0.1, 1)).drawEllipse(sd[0] * q * z, sd[1] * q * z, c.kind === 'veh' ? 2.4 : c.kind === 'box' ? 0.7 : 0.3, c.kind === 'veh' ? 1.3 : c.kind === 'box' ? 0.6 : 0.3).endFill(); this.sh.rotation = 0; this.sh.position.set(c.x, c.y);
  }
  // ---- en el suelo. Al tocar tierra la campana sigue el viento, pierde el aire por el borde de barlovento y cae plegándose. Quien ha saltado la
  // recoge: tira de ella hacia sí y la deja hecha un fardo, que se queda donde está. La de una caja o un vehículo se queda tendida
  setup(g) {
    const c = this.c, w = g.wind ? Math.atan2(g.wind[1], g.wind[0]) : c.sd, r = this.r, rnd = (k) => { const v = S(k * 127.1 + c.id * 311.7) * 43758.5453; return v - Math.floor(v); }, L = this.air || { x: 0, y: 0, rot: c.sd, k: 1, a: 0.9 }, box = c.kind !== 'man', cr = C(L.rot), sr = S(L.rot);
    this.down = 1; this.load.visible = this.cords.visible = this.top.visible = false; this.root.scale.set(1); this.root.rotation = 0; this.root.alpha = 1; this.root.position.set(c.x, c.y); this.cloth = new PX.Graphics(); this.root.addChild(this.cloth); g.renderer.lowTop.addChildAt(this.root, 0); this.a0 = L.a; this.w0 = w;
    this.lobes = (c.kind === 'veh' ? [[2.05, 0], [-1.02, 1.78], [-1.02, -1.78]] : [[0, 0]]).map(([ox, oy], q) => {
      const lw = w + (c.kind === 'veh' ? (q - 1) * 0.75 : (rnd(3) - 0.5) * 0.5), far = r * (box ? (c.kind === 'veh' ? 2.35 : 1.75) : 1.35), cx = C(lw) * far, cy = S(lw) * far, n = 28, P = [], x0 = L.x + (ox * cr - oy * sr) * L.k, y0 = L.y + (ox * sr + oy * cr) * L.k;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + L.rot, up = 0.5 - 0.5 * C(a - lw), f = 0.62 + 0.3 * rnd(i + q * 40) - (i % 2 ? 0.17 : 0), u = C(a - lw) * r * f * 1.12, v = S(a - lw) * r * f * 0.66; P.push({ x0: x0 + C(a) * r * L.k, y0: y0 + S(a) * r * L.k, x1: cx + u * C(lw) - v * S(lw), y1: cy + u * S(lw) + v * C(lw), d: (1 - up) * 0.55, b: rnd(i + 90 + q * 40), p: rnd(i + 7) * 6.283 }); }
      return { P, ax0: x0, ay0: y0, ax1: cx + C(lw) * r * 0.24 + (rnd(5 + q) - 0.5) * 0.3, ay1: cy + S(lw) * r * 0.24 + (rnd(6 + q) - 0.5) * 0.3, lw, F: Array.from({ length: 5 }, (_, k) => [Math.floor(rnd(60 + k + q * 9) * n), 0.25 + rnd(70 + k) * 0.3, 0.72 + rnd(80 + k) * 0.22]) };
    });
    this.gp = 0; this.drawT = -9;
  }
  // cuánto se ha recogido: lo marca el gesto de quien la lleva. Si le hieren a medias, se queda a medias
  gather(g) { const c = this.c; if (c.kind !== 'man' || this.gp >= 1) return; if (!this.who) { let b = 2; for (const a of g.actors) if (a.act && a.act.type === 'chute') { const d = Math.hypot(a.x - c.x, a.y - c.y); if (d < b) { b = d; this.who = a; } } } const A = this.who && this.who.alive && this.who.act; if (A && A.type === 'chute') { this.gp = Math.max(this.gp, clamp((A.t - 0.36) / 0.58, 0, 1)); this.last = this.gp; } else if (this.who && this.who.alive && this.last > 0.85) this.gp = 1; }
  fall(g, u, sd) {
    if (!this.down) this.setup(g); this.gather(g); const settled = u > 3.2, gp = this.gp, calm = settled && (gp === 0 || gp === 1 || gp === this.gq), t = g.time; if (calm && t - this.drawT < (gp === 1 ? 1e9 : 0.12) && this.gq === gp) return; this.drawT = t; this.gq = gp;
    if (u > 1.1 && !this.flat) { this.flat = 1; g.renderer.lowActors.addChild(this.root); this.root.zIndex = -1; }
    const c = this.c, G = this.cloth, K = this.sh, [ca, cb] = COL[c.kind], ease = (x) => { const q = clamp(x, 0, 1); return q * q * (3 - 2 * q); }, wx = C(this.w0), wy = S(this.w0), bx = this.who ? C(this.who.aim) * 0.5 : 0.45, by = this.who ? S(this.who.aim) * 0.5 : 0; G.clear(); G.alpha = this.a0 + (1 - this.a0) * clamp(u / 0.5, 0, 1); K.clear(); K.rotation = 0; K.scale.set(1); K.position.set(c.x, c.y); K.alpha = 1;
    if (gp >= 1) { // el fardo
      G.beginFill(shade(cb, 0.5)).drawEllipse(bx, by, 0.3, 0.23).endFill().beginFill(shade(cb, 0.86)).drawEllipse(bx - 0.01, by - 0.015, 0.275, 0.205).endFill().beginFill(shade(ca, 1.08)).drawEllipse(bx - 0.05, by - 0.05, 0.15, 0.09).endFill(); G.lineStyle(0.022, shade(cb, 0.5), 0.8).moveTo(bx - 0.2, by - 0.07).quadraticCurveTo(bx - 0.02, by - 0.02, bx + 0.05, by - 0.19).moveTo(bx - 0.12, by + 0.16).quadraticCurveTo(bx + 0.02, by + 0.02, bx + 0.21, by + 0.05).lineStyle(0.028, 0xd9d6c4, 0.9).moveTo(bx - 0.06, by - 0.2).quadraticCurveTo(bx + 0.02, by, bx - 0.05, by + 0.2).lineStyle(0);
      K.beginFill(SUN, 1).drawEllipse(bx + sd[0] * 0.13, by + sd[1] * 0.13, 0.31, 0.23).endFill().beginFill(AO, 0.5).drawEllipse(bx, by, 0.36, 0.28).endFill(); return; }
    for (const L of this.lobes) {
      const n = L.P.length, X = [], hz = 1.7 * (1 - ease(u / 1.7)), body = ease((u - 0.15) / 1.9), puff = Math.exp(-u * 1.5) * S(u * 9) * 0.12;
      const near = (x, y) => clamp(1 - Math.hypot(x - bx, y - by) / (this.r * 3), 0, 1), take = (x, y, p) => { if (!gp) return [x, y]; const q = ease(gp * 1.75 - (1 - near(x, y)) * 0.75), a = p * 3 + gp * 2; return [x + (bx + C(a) * 0.24 - x) * q, y + (by + S(a) * 0.18 - y) * q]; };
      for (const p of L.P) { const e = ease((u - p.d) / 1.7), k = 1 + puff, fl = (settled ? 0.012 : 0.05 * clamp(u, 0, 1)) * (gp ? 0.4 : 1) * S(t * (settled ? 2.2 : 7) + p.p), x = p.x0 + (p.x1 - p.x0) * e, y = p.y0 + (p.y1 - p.y0) * e; X.push(take(x * k + wx * fl - wy * fl, y * k + wy * fl + wx * fl, p.p)); }
      const A = take(L.ax0 + (L.ax1 - L.ax0) * body, L.ay0 + (L.ay1 - L.ay0) * body, 1.3), edge = (g2, dx = 0, dy = 0) => { const m = (i) => [(X[i][0] + X[(i + 1) % n][0]) / 2 + dx, (X[i][1] + X[(i + 1) % n][1]) / 2 + dy], s0 = m(n - 1); g2.moveTo(s0[0], s0[1]); for (let i = 0; i < n; i++) { const q = m(i); g2.quadraticCurveTo(X[i][0] + dx, X[i][1] + dy, q[0], q[1]); } g2.closePath(); };
      // cuerdas flojas, del arnés o de la carga al borde
      if (gp < 0.6) { G.lineStyle(0.02, 0xd9d6c4, 0.75 * (1 - gp / 0.6)); for (let i = 0; i < n; i += 4) { const q = X[i], mx = q[0] * 0.5 - q[1] * 0.12 * S(i) * body, my = q[1] * 0.5 + q[0] * 0.12 * S(i) * body; G.moveTo(0, 0).quadraticCurveTo(mx, my, q[0], q[1]); } G.lineStyle(0); }
      K.beginFill(SUN, 0.9); edge(K, sd[0] * (hz + 0.09), sd[1] * (hz + 0.09)); K.endFill(); if (hz < 0.3) { K.beginFill(AO, 0.35 * body); edge(K); K.endFill(); }
      // tela: los gajos siguen ahí, pero cada pliegue coge la luz a su manera
      G.beginFill(shade(cb, 0.66)); edge(G); G.endFill();
      for (let i = 0; i < n; i++) { const p = X[i], q = X[(i + 1) % n], a0 = i / n * 6.283, reg = 1 + 0.2 * C(a0 - 3.6), fold = 0.7 + 0.5 * L.P[i].b, col = shade((i >> 1) % 2 ? ca : cb, reg + (fold - reg) * body), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, o = X[(i + n - 1) % n], lx = (o[0] + p[0]) / 2, ly = (o[1] + p[1]) / 2; G.beginFill(col).moveTo(A[0], A[1]).lineTo(lx, ly).quadraticCurveTo(p[0], p[1], mx, my).closePath().endFill(); }
      if (body > 0.2) for (const [i, a, b] of L.F) { const p = X[i], q = X[(i + 9) % n], x0 = A[0] + (p[0] - A[0]) * b, y0 = A[1] + (p[1] - A[1]) * b, x1 = A[0] + (q[0] - A[0]) * a, y1 = A[1] + (q[1] - A[1]) * a; G.lineStyle({ width: 0.07, color: shade(cb, 0.5), alpha: 0.5 * body, cap: 'round' }).moveTo(x0, y0).quadraticCurveTo(A[0], A[1], x1, y1).lineStyle({ width: 0.035, color: shade(ca, 1.32), alpha: 0.55 * body, cap: 'round' }).moveTo(x0 - 0.045, y0 - 0.045).quadraticCurveTo(A[0] - 0.05, A[1] - 0.05, x1 - 0.045, y1 - 0.045).lineStyle(0); }
    }
  }
  destroy() { this.root.destroy({ children: true }); this.sh.destroy(); }
}
export class SkyView {
  constructor(game) { this.g = game; this.C = new Map(); this.P = new Map(); }
  render() {
    const g = this.g, K = g.sky; if (!K) return; for (const [c, v] of this.C) if (!K.chutes.includes(c)) { v.destroy(); this.C.delete(c); } for (const c of K.chutes) { let v = this.C.get(c); if (!v) this.C.set(c, (v = new Chute(g, c))); v.render(g); }
    for (const [p, s] of this.P) if (!K.planes.includes(p)) { s.destroy(); this.P.delete(p); } for (const p of K.planes) { if (p.px === undefined) continue; let s = this.P.get(p); if (!s) { s = new PX.Graphics(); planeShape(s); g.renderer.highPart.addChild(s); this.P.set(p, s); } s.position.set(p.px, p.py); s.rotation = p.dir; s.scale.set(1.12); s.alpha = g.night ? 0.12 : 0.3; }
  }
}
