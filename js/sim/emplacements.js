// Emplazamientos de armas fijas (PKM en trípode, DShKM en afuste bajo): sector de tiro limitado,
// velocidad de giro finita, cinta de munición real y puesto del tirador. Lo pueden usar la IA
// y el operador (E para montar / desmontar).
import { clamp, angDiff } from '../core/util.js';
import { makeGun, coolGun } from './weapons.js';
const PX = window.PIXI;

function drawPKMt(g) {
  g.clear();
  // cajón, tapa de alimentación, cañón con apagallamas, asa, bípode recogido, caja de cinta a la izquierda
  g.lineStyle(2.2, 0x26241f).moveTo(-26, -3).lineTo(-8, -2).moveTo(-26, 3).lineTo(-8, 2).lineStyle(0);
  g.beginFill(0x2a2b2c).drawRoundedRect(-30, -4, 6, 8, 1.5).endFill();
  g.beginFill(0x232425).drawRoundedRect(-8, -3.8, 42, 7.6, 1.2).endFill(); g.beginFill(0x35373a).drawRect(4, -4.4, 12, 1.4).endFill();
  g.beginFill(0x171717).drawRect(34, -1.3, 54, 2.6).endFill(); for (let x = 36; x < 54; x += 2.3) g.beginFill(0x2c2c2c).drawRect(x, -1.7, 1, 3.4).endFill();
  g.beginFill(0x0b0b0b).drawRoundedRect(86, -1.9, 7.5, 3.8, 0.8).endFill();
  g.lineStyle(1.6, 0x2a2a2a).moveTo(18, -4).quadraticCurveTo(24, -9, 30, -4).lineStyle(0);
  g.beginFill(0x3d452f).drawRoundedRect(2, 4.4, 16, 12, 1.5).endFill(); g.beginFill(0x4a5438).drawRect(3.5, 6, 13, 2).endFill();
  g.lineStyle(1.3, 0xb08d3c, 0.95); for (let k = 0; k < 6; k++) { g.moveTo(5 + k * 2, 4.4).lineTo(6 + k * 2, 1); } g.lineStyle(0);
  // asas de pala del afuste
  g.lineStyle(2.4, 0x1e1e1e).moveTo(-30, -5).lineTo(-36, -9).moveTo(-30, 5).lineTo(-36, 9).lineStyle(0);
}
function drawDShK(g) {
  g.clear();
  // escudo, cajón largo, radiador del cañón, freno de boca, mira de anillo, caja de 50
  g.beginFill(0x1f2220).drawRoundedRect(-24, -5.5, 48, 11, 2).endFill(); g.beginFill(0x2c302d).drawRect(-20, -6.2, 30, 1.6).endFill();
  g.beginFill(0x181a19).drawRect(24, -2.2, 92, 4.4).endFill(); for (let x = 26; x < 62; x += 3.2) g.beginFill(0x2a2d2b).drawRect(x, -3.2, 1.6, 6.4).endFill();
  g.beginFill(0x0c0c0c).drawRoundedRect(112, -3.6, 11, 7.2, 1.2).endFill(); g.beginFill(0x2a2a2a).drawRect(114, -4.2, 2, 8.4).endFill();
  g.lineStyle(1.2, 0x3a3a38).drawCircle(70, 0, 6).lineStyle(0);
  g.beginFill(0x3d452f).drawRoundedRect(-6, 5.8, 20, 13, 2).endFill(); g.beginFill(0x4c5638).drawRect(-4, 7.5, 16, 2).endFill();
  g.lineStyle(1.6, 0xb59440, 0.95); for (let k = 0; k < 6; k++) g.moveTo(-3 + k * 3, 5.8).lineTo(-2 + k * 3, 2); g.lineStyle(0);
  g.lineStyle(3, 0x1a1a1a).moveTo(-24, -5).lineTo(-32, -10).moveTo(-24, 5).lineTo(-32, 10).lineStyle(0);
  g.beginFill(0x111).drawCircle(-32, -10, 2.4).drawCircle(-32, 10, 2.4).endFill();
  // escudo blindado transversal
  g.beginFill(0x3a3f36).drawRoundedRect(14, -26, 5, 52, 1.5).endFill(); g.beginFill(0x4a5044).drawRect(15, -25, 2, 50).endFill();
  g.beginFill(0x111).drawRect(14, -2.5, 5, 5).endFill();
}
function drawTripod(g, kind) {
  g.clear(); const L = kind === 'dshk' ? 70 : 58, col = 0x2b2a26;
  g.lineStyle(kind === 'dshk' ? 4 : 3, col); for (const a of [Math.PI * 0.62, -Math.PI * 0.62, 0]) g.moveTo(0, 0).lineTo(Math.cos(a) * L * (a === 0 ? 0.8 : 1), Math.sin(a) * L * (a === 0 ? 0.8 : 1));
  g.lineStyle(0); g.beginFill(0x1c1c1a).drawCircle(0, 0, kind === 'dshk' ? 7 : 5).endFill();
  if (kind === 'dshk') { g.beginFill(0x2f2e2a).drawCircle(-56, 0, 9).endFill(); g.beginFill(0x3c3b36).drawCircle(-56, 0, 6).endFill(); } // asiento del tirador
}

export class Emplacement {
  // o: { x, y, dir, arc: [desde, hasta] relativos a dir (rad), kind: 'pkm' | 'dshk', id }
  constructor(game, o) {
    this.g = game; this.id = o.id; this.kind = o.kind; this.x = o.x; this.y = o.y; this.dir = o.dir;
    this.arc = o.arc || [-1.0, 1.0]; this.aim = o.dir; this.user = null;
    this.gun = makeGun(o.kind === 'dshk' ? 'dshk' : 'pkm_t'); this.w = this.gun.w;
    this.z = o.kind === 'dshk' ? 1.05 : 0.82; this.len = o.kind === 'dshk' ? 1.25 : 0.95;
    this.seatD = o.kind === 'dshk' ? 0.62 : 0.66;
    const R = game.renderer;
    this.base = new PX.Graphics(); drawTripod(this.base, this.kind); this.base.scale.set(0.01); this.base.position.set(this.x, this.y); this.base.rotation = this.dir;
    R.lowProps.addChild(this.base);
    this.body = new PX.Container(); this.gfx = new PX.Graphics(); (this.kind === 'dshk' ? drawDShK : drawPKMt)(this.gfx); this.body.addChild(this.gfx);
    this.body.scale.set(0.01); this.body.position.set(this.x, this.y); this.body.zIndex = 30; R.lowActors.addChild(this.body);
    this.recoil = 0;
  }
  get seat() { return [this.x - Math.cos(this.aim) * this.seatD, this.y - Math.sin(this.aim) * this.seatD]; }
  get seatRest() { return [this.x - Math.cos(this.dir) * this.seatD, this.y - Math.sin(this.dir) * this.seatD]; }
  // límites del sector, en absoluto
  clampAng(a) { const r = clamp(angDiff(a, this.dir), this.arc[0], this.arc[1]); return this.dir + r; }
  covers(x, y) { const r = angDiff(Math.atan2(y - this.y, x - this.x), this.dir); return r >= this.arc[0] - 0.05 && r <= this.arc[1] + 0.05; }
  free() { return !this.user || !this.user.alive; }
  mount(actor) {
    if (!this.free() || actor.mount) return false;
    this.user = actor; actor.mount = this; actor.vx = actor.vy = 0; actor.sprint = false; actor.crouch = this.kind !== 'dshk';
    this.g.audio?.foley(this.kind === 'dshk' ? 'pkm_bolt' : 'pkm_in', this.x, this.y, 0.9);
    return true;
  }
  dismount() { const a = this.user; if (!a) return; a.mount = null; this.user = null; }
  // giro hacia el ángulo deseado con velocidad limitada; devuelve el ángulo resultante
  traverse(want, dt) { const t = this.clampAng(want), d = angDiff(t, this.aim), m = this.w.traverse * dt; this.aim += clamp(d, -m, m); return this.aim; }
  update(dt) {
    const u = this.user;
    if (u && (!u.alive || u.mount !== this)) { this.user = null; }
    if (this.user) { const [sx, sy] = this.seat; u.px = u.x; u.py = u.y; u.x += (sx - u.x) * Math.min(1, dt * 14); u.y += (sy - u.y) * Math.min(1, dt * 14); u.aim = this.aim; }
    this.recoil = Math.max(0, this.recoil - dt * 12); if (!this.user) coolGun(this.gun, dt);
  }
  render() {
    const k = this.recoil;
    this.body.rotation = this.aim + (Math.random() - 0.5) * k * 0.015;
    this.body.position.set(this.x - Math.cos(this.aim) * k * 0.02, this.y - Math.sin(this.aim) * k * 0.02);
  }
  // empuñaduras en el mundo (para las manos del tirador)
  hands() { const a = this.aim, c = Math.cos(a), s = Math.sin(a), back = this.kind === 'dshk' ? 0.32 : 0.34, sp = this.kind === 'dshk' ? 0.1 : 0.07;
    return [[this.x - c * back - s * sp, this.y - s * back + c * sp], [this.x - c * back + s * sp, this.y - s * back - c * sp]]; }
}
