// El perro en la partida: coge las piezas de dogArt.js, las monta en sprites y pasa del estado que da la simulación (velocidad, hacia dónde mira, qué
// está haciendo) a una postura que cambia con suavidad. Tiene la misma cara que Rig para quien solo quiere colocarlo (helicóptero, retratos).
import { parts, pose, TEX } from './dogArt.js';
import { angDiff, clamp, lerp, rnd } from '../core/util.js';
import { bodyShadow, MAXB } from './shade.js';
import { poseOf } from './vehicles.js';
const PX = window.PIXI, T = new Map();
const tx = (c) => { let t = T.get(c); if (!t) { t = PX.Texture.from(c, { mipmap: PX.MIPMAP_MODES.ON }); T.set(c, t); } return t; };
// un objeto visto desde arriba, en cm: en la boca del perro o suelto en el suelo
export function drawItem(G, def) { const id = def.id; const w = def.gun, ak = /ak|pk|svd|rpk|rpg/.test(id);
      if (w) { const L = /g19/.test(id) ? 19 : /m249|pkm|svd|mk14|rpk|rpg|at4/.test(id) ? 104 : 86; if (L < 30) G.beginFill(0x17181a).drawRoundedRect(-9, -1.6, 19, 3.2, 1).endFill(); else { G.beginFill(0x000000, 0.25).drawRoundedRect(-L / 2 + 1, -0.6, L, 4.6, 1.5).endFill(); G.beginFill(0x1d1e20).drawRect(-L / 2 + 20, -1.1, L - 20, 2.2).drawRoundedRect(-L * 0.16, -2.4, L * 0.3, 4.8, 1).endFill(); G.beginFill(ak ? 0x6b4526 : 0x26282a).drawRoundedRect(-L / 2, -2.2, L * 0.27, 4.4, 1.6).drawRoundedRect(L * 0.14, -2.3, L * 0.18, 4.6, 1.2).endFill(); } }
      else if (def.kind === 'mag') { const big = def.w > 1; G.beginFill(big ? 0x4c4f3a : ak ? 0x3b3a38 : 0x4a4c4e).drawRoundedRect(big ? -9 : -9.5, big ? -6 : -3, big ? 18 : 19, big ? 12 : 6, 1.4).endFill(); G.lineStyle(0.5, 0x000000, 0.4); for (const k of [-4, 0, 4]) G.moveTo(k, big ? -5 : -2.6).lineTo(k, big ? 5 : 2.6); G.lineStyle(0); }
      else if (def.med) { G.beginFill(def.w * def.h > 1 ? 0x59614a : 0xd9d6cb).drawRoundedRect(-6, -3.6, 12, 7.2, 2).endFill(); G.beginFill(0x9c2f26).drawRect(-0.8, -2.4, 1.6, 4.8).drawRect(-2.4, -0.8, 4.8, 1.6).endFill(); } else G.beginFill(0x4d5639).drawRoundedRect(-5, -4, 10, 8, 3.4).endFill(); }
export class DogRig {
  constructor(k9) { this.dog = k9; this.P = parts(k9); this.root = new PX.Container(); this.root.scale.set(0.01); this.shadow = new PX.Graphics(); this.sp = []; this.k = { civ: 1 }; this.s = { t: k9.b * 1.7, ph: 0, go: 0, run: 0, bend: 0, look: 0, sit: 0, low: 0, down: 0, side: 1, sniff: 0, open: 0, reach: 0, pull: 0, shake: 0, scr: 0, wag: 0.25, wagS: 6, pant: 0, jump: 0, earB: 0 }; this.hd = null; this.V = []; this.upper = this.root; this.gun = { visible: false }; this.gunId = ''; this.fl = 0; }
  // lo que lleva atravesado en la boca
  carry(def, Q) {
    const id = def ? def.id : ''; if (id !== this.itId) { this.itId = id; const G = this.it || (this.it = new PX.Graphics()); G.clear(); this.root.addChild(G); if (def) { drawItem(G, def); } }
    if (!this.it) return; const h = def && Q.D.find((q) => q[0] === 'open' || q[0] === 'head'); this.it.visible = !!h; if (!h) return; const r = 12.6 * h[4]; this.it.position.set(h[1] + Math.cos(h[3]) * r, h[2] + Math.sin(h[3]) * r); this.it.rotation = h[3] + Math.PI / 2; }
  hit() { this.fl = 1; } wear() {} setGun() {} setSil() {} setIr() {} tubes() {} load() {} die() {} bodyCenter() { return [this.root.x, this.root.y]; }
  // o: { x, y, aim, hd, look, vx, vy, crouch, low, down, act, dt, pet, tired, z }
  update(o) {
    const s = this.s, dt = o.dt, k = (q) => 1 - Math.exp(-dt * q), v = Math.hypot(o.vx || 0, o.vy || 0), hd = o.hd ?? o.aim, A = o.act && o.act.type, t = o.act ? o.act.t : 0; if (this.hd === null) this.hd = hd; const d0 = angDiff(hd, this.hd); this.hd += d0 * k(16); s.t += dt; const look = o.look !== undefined && o.hd === undefined ? o.look : angDiff(o.aim, this.hd);
    const run = v > 5.6 ? 1 : 0, go = v > 0.25 ? 1 : 0; s.run += (run - s.run) * k(7); s.go += (go - s.go) * k(11); s.ph += dt * (s.run > 0.5 ? 6.2832 * v / 2.45 : 6.2832 * v / 1.5) * (go ? 1 : 0); s.bend += (clamp(d0 / Math.max(dt, 0.004) * 0.16, -1, 1) - s.bend) * k(6); s.look += (look * (o.down ? 0.25 : 1) - s.look) * k(14);
    const e = (n, to, q) => { s[n] += (to - s[n]) * k(q); }; e('sit', o.crouch && !go ? 1 : 0, 6); e('low', o.low ? 1 : A === 'drag' ? 0.7 : 0, 7); e('down', o.down ? 1 : 0, 5); e('sniff', A === 'sniff' ? 1 : 0, 9); e('reach', A === 'bite' ? 1 : A === 'bitehold' ? 0.5 : 0, 16); e('pull', A === 'bitehold' ? 1 : A === 'drag' ? 0.75 : 0, 9); e('shake', A === 'dogshake' && t < 0.85 ? 1 : 0, 14); s.scr = A === 'scratch' ? 1 : 0; s.jump = A === 'vault' ? Math.sin(Math.min(1, t) * 3.14) : 0; s.open = o.item || A === 'drag' ? 0.5 : A === 'bark' ? (t < 0.6 ? 1 : 0) : A === 'bite' ? (t < 0.75 ? 1 : 0) : A === 'bitehold' ? 1 : 0;
    if (A === 'bitehold') { s.look = Math.sin(s.t * 13) * 0.22; } else if (A === 'drag') s.look = Math.sin(s.t * 5) * 0.1; const pet = o.pet; e('wag', o.down ? 0 : pet ? 1.5 : A === 'bitehold' ? 0.15 : s.sit > 0.5 ? 0.7 : run ? 0.12 : 0.38, 4); s.wagS = pet ? 17 : s.sit > 0.5 ? 9 : 7; s.pant = !o.down && (o.tired || pet || (s.sit > 0.6 && Math.sin(s.t * 0.31 + 1) > 0.2)) && A !== 'sniff' && A !== 'drag' && !o.item ? 1 : 0; e('earB', run || A === 'bite' || A === 'bitehold' || pet ? 1 : 0, 6); this.fl = Math.max(0, this.fl - dt * 5);
    const Q = pose(this.dog, s), z = Q.z * (1 + s.jump * 0.16 + (o.z || 0)), R = this.root; for (let i = 0; i < Math.max(Q.D.length, this.sp.length); i++) { let p = this.sp[i]; const q = Q.D[i]; if (!q) { p.visible = false; continue; } if (!p) { p = this.sp[i] = new PX.Sprite(); p.anchor.set(0.5); R.addChild(p); } const g = tx(this.P[q[0]]); if (p.texture !== g) p.texture = g; p.visible = true; p.position.set(q[1], q[2]); p.rotation = q[3]; p.scale.set(q[4] / TEX, q[5] / TEX); p.tint = this.fl > 0.3 ? 0xffc4b8 : 0xffffff; }
    this.carry(o.item, Q); R.position.set(o.x, o.y); R.rotation = this.hd; R.scale.set(0.01 * z); const c = Math.cos(this.hd) * 0.01 * z, n = Math.sin(this.hd) * 0.01 * z, m = 0.01 * Q.z, j = s.jump * 0.5; this.V = Q.V.map((L) => L.map(([x, y, h, r]) => [x * c - y * n, x * n + y * c, h * m + j, r * m]));
  }
}
// lo que hace falta de un personaje para colocarlo en una escena: el suyo si es un perro
export const rigFor = (a, make) => (a.k9 ? new DogRig(a.k9) : make());
export class DogView {
  constructor(g, a) { this.g = g; this.a = a; const R = g.renderer; this.rig = new DogRig(a.k9); this.rig.shadow.blendMode = MAXB; R.lowActors.addChild(this.rig.root); R.actorShadow.addChild(this.rig.shadow); }
  fall() {}
  render(dt, alpha, V) {
    const a = this.a, g = this.g, R = this.rig, off = V && (a.x < V.x0 - 4 || a.x > V.x0 + V.vw + 4 || a.y < V.y0 - 4 || a.y > V.y0 + V.vh + 4), hide = off || (a.ride && a.ride.hide) || a.gone; R.root.visible = R.shadow.visible = !hide; for (const s of hide ? this.lampSh || [] : []) s.visible = false; if (hide) return;
    let x = lerp(a.px, a.x, alpha), y = lerp(a.py, a.y, alpha), hd = a._hd, look, z = 0; const car = a.veh || (a.trans && a.trans.v), Q = car && !car.asleep ? poseOf(g, car, alpha) : null; let sit = a.crouch, top = 10 + y * 0.001;
    if (Q) { // a bordo: sentado; en una plaza junto a la ventanilla, con la cabeza fuera
      const T = a.trans, q = car.def.seats[T ? T.s ?? 0 : a.seat]; sit = true; if (T) { if (T.pos) [x, y] = Q.at(lerp(T.pos0[0], T.pos[0], alpha), lerp(T.pos0[1], T.pos[1], alpha)); top = 24; } else { const s = Math.sign(q.y) || 1, W = car.def.W / 2, win = !q.open && Math.abs(q.y) > 0.25; hd = Q.h + (win ? s * 1.05 : q.dir); [x, y] = Q.at(q.x + (win ? -0.08 : 0), win ? s * (W - 0.02) : q.y); this.wind = win ? car.speed || 0 : 0; top = q.open ? 24 : 12; if (win) { const w = clamp(angDiff(a.aim, hd), -0.9, 0.9); look = w * 0.7; } } }
    a._dx = x; a._dy = y; if (a.downed && a.speed > 0.1 && !a.veh && Math.random() < dt * 5) g.fx.decal(g.fx.T.soft, x, y, 0.2, Math.atan2(a.vy, a.vx), 0x4a0c08, 0.3, 1.6);
    if (a.act && a.act.type === 'dogshake' && Math.random() < dt * 24) g.fx.dustStep(x + rnd(-0.4, 0.4), y + rnd(-0.4, 0.4), 0xc8b08a);
    R.update({ x, y, aim: look !== undefined ? hd + look : a.aim, hd, vx: Q ? 0 : a.vx, vy: Q ? 0 : a.vy, crouch: sit, low: a.low, down: a.downed, act: a.act, dt, pet: a.petT > g.time, item: a.held9 ? a.held9.def : null, tired: (this.tired = a.speed > 6 ? Math.min(6, (this.tired || 0) + dt) : Math.max(0, (this.tired || 0) - dt * 0.6)) > 1.6, z });
    R.root.zIndex = top; R.root.renderable = !(a.veh && a.veh.over); const sh = R.shadow; sh.visible = !Q && R.root.alpha > 0.05; sh.alpha = R.root.alpha; if (sh.visible) { sh.position.set(x, y); bodyShadow(sh, R, g.sunShadow || [0.5, -0.2], 1, null, g.night ? 2.4 : 1); } if (g.renderer.lamps && (this.lampSh || g.night)) g.renderer.lamps.shade(this, x, y, null, sh.visible);
  }
}
