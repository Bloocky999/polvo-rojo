// Puertas, portones y persianas metálicas con bisagra, animación de giro y efecto físico real:
// cerradas bloquean paso, vista, luz y sonido; al abrirse se actualiza el mundo y la luz horneada.
import { F_CLOSED } from '../world/grid.js';
import { SM } from '../world/materials.js';
import { paintDoor, TPPM } from '../render/paint.js';
import { clamp } from '../core/util.js';
const PX = window.PIXI;

export class Doors {
  constructor(game, list) {
    this.g = game; this.list = list;
    for (const d of list) {
      const tex = PX.Texture.from(paintDoor(d.kind, d.mat, d.w)); const sp = new PX.Sprite(tex);
      sp.scale.set(1 / TPPM); d.base = d.o === 'h' ? 0 : Math.PI / 2;
      if (d.kind === 'shutter') { sp.anchor.set(0, 0.5); sp.position.set(d.hinge[0], d.hinge[1]); sp.rotation = d.base; }
      else { sp.anchor.set(0.04 / (d.w + 0.08), 0.5); sp.position.set(d.hinge[0], d.hinge[1]); sp.rotation = d.base; }
      d.sp = sp; game.renderer.lowTop.addChild(sp);
      d.cells = []; game.world.rect(d.rect[0], d.rect[1], d.rect[2], d.rect[3], (i) => d.cells.push(i));
      d.cx = (d.rect[0] + d.rect[2]) / 2; d.cy = (d.rect[1] + d.rect[3]) / 2;
      d.speed = d.kind === 'shutter' ? 0.8 : d.kind === 'gate' ? 1.4 : 2.6;
      if (d.startOpen) { d.open = true; d.ang = d.target = 1; this.applyWorld(d, true); }
      d._phys = d.ang > 0.25;
    }
  }
  // hojas abiertas (o entreabiertas) como paneles: cubren de balas y de la vista. Se recalculan cada fotograma
  leaves() { if (this._lf === this.g.time) return this._L; this._lf = this.g.time; const L = (this._L = []);
    for (const d of this.list) { if (d.kind === 'shutter' || !d._phys) continue; const r = d.base + d.swing * d.ang * (d.kind === 'gate' ? 1.65 : 1.6), hx = d.hinge[0], hy = d.hinge[1], ex = hx + Math.cos(r) * d.w, ey = hy + Math.sin(r) * d.w;
      L.push({ d, hx, hy, ex, ey, x0: Math.min(hx, ex), x1: Math.max(hx, ex), y0: Math.min(hy, ey), y1: Math.max(hy, ey), h: d.kind === 'gate' ? 2.2 : 2.05 }); } return L; }
  // primer panel que corta el tramo a-b (por debajo de su altura); null si ninguno
  leafHit(ax, ay, az, bx, by, bz, skip) {
    let best = null; const rx = bx - ax, ry = by - ay, mx0 = Math.min(ax, bx), mx1 = Math.max(ax, bx), my0 = Math.min(ay, by), my1 = Math.max(ay, by);
    for (const l of this.leaves()) { if (l.x1 < mx0 || l.x0 > mx1 || l.y1 < my0 || l.y0 > my1 || (skip && skip.has(l.d.id))) continue;
      const sx = l.ex - l.hx, sy = l.ey - l.hy, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-9) continue;
      const qx = l.hx - ax, qy = l.hy - ay, t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den; if (t < 0 || t > 1 || u < 0 || u > 1 || (best && t >= best.t)) continue;
      const z = az + (bz - az) * t; if (z <= 0 || z > l.h) continue; const n = Math.hypot(sx, sy); let nx = -sy / n, ny = sx / n; if (nx * rx + ny * ry > 0) { nx = -nx; ny = -ny; }
      best = { t, x: ax + rx * t, y: ay + ry * t, z, m: l.d.mat, id: l.d.id, nx, ny }; }
    return best; }
  nearest(x, y, maxD = 1.6, facing) {
    let best = null, bd = maxD;
    for (const d of this.list) { const dd = Math.hypot(d.cx - x, d.cy - y) - d.w * 0.3; if (dd < bd) { bd = dd; best = d; } }
    return best;
  }
  toggle(d, by, kick = false) {
    if (d.busy) return;
    // cerrada con llave: la milicia la abre (tiene las llaves); el resto solo puede tirarla abajo a patadas
    if (!d.open && d.locked) {
      if (by && by.team === 1 && !kick) d.locked = false;
      else if (!kick) { if (by && by.startAct && !by.busy) by.startAct('door', 0.3); this.g.audio?.foley('dryfire', d.cx, d.cy, 0.9); this.g.noise(d.cx, d.cy, 6, 'door', by); if (by && by.isPlayer) this.g.hud?.toast('Cerrada con llave · mantén F para darle una patada'); return; }
      else { d.lockHP = (d.lockHP ?? (d.mat === SM.DOOR_METAL ? 3 : 2)) - 1;
        if (d.lockHP > 0) { if (by && by.startAct && !by.busy) by.startAct('kick', 0.5); this.g.audio?.foley('kick', d.cx, d.cy, 1); this.g.noise(d.cx, d.cy, 28, 'door', by); if (by && by.isPlayer) { this.g.renderer.cam.shake = 0.1; this.g.hud?.toast('La puerta aguanta'); } return; }
        d.locked = false; }
    }
    const open = !d.open; let sw = d.swing;
    if (open && d.kind !== 'shutter' && by) { // abrir hacia el lado contrario a quien empuja
      const nx = d.o === 'h' ? 0 : 1, ny = d.o === 'h' ? 1 : 0, side = (by.x - d.cx) * nx + (by.y - d.cy) * ny;
      // la hoja horizontal gira hacia +y con giro positivo; la vertical (bisagra arriba) hacia -x
      sw = d.o === 'h' ? (side > 0 ? -1 : 1) : (side > 0 ? 1 : -1);
    }
    if (by && by.startAct && !by.busy) by.startAct(kick ? 'kick' : 'door', kick ? 0.5 : 0.45);
    this.setState(d, open, sw, kick, by);
    if (this.g.net) this.g.net.send({ t: 'door', i: this.list.indexOf(d), open, sw: d.swing, kick: !!kick, by: by ? by.id : 0 });
  }
  // estado aplicado (local o recibido por red): giro, sonido y ruido para la IA
  setState(d, open, sw, kick, by) {
    if (open) d.locked = false;
    if (d.open === open) return; d.open = open; d.target = open ? 1 : 0; d.kick = !!kick && open; if (sw !== undefined) d.swing = sw;
    const A = this.g.audio, k = d.kind === 'shutter' ? 'shutter' : d.kind === 'gate' ? 'gate' : d.mat === SM.DOOR_METAL ? 'mdoor' : 'door';
    A?.foley(kick ? 'kick' : d.open ? k + '_open' : k + '_close', d.cx, d.cy, 1);
    this.g.noise(d.cx, d.cy, kick ? 28 : d.kind === 'shutter' ? 22 : 10, 'door', by);
  }
  applyWorld(d, open) {
    const W = this.g.world;
    for (const i of d.cells) { if (open) W.flag[i] &= ~F_CLOSED; else W.flag[i] |= F_CLOSED; }
    W.changed(d.rect[0], d.rect[1], d.rect[2], d.rect[3]);
  }
  update(dt) {
    for (const d of this.list) {
      const sp = d.kick ? 9 : d.speed; const prev = d.ang;
      d.ang += clamp(d.target - d.ang, -dt * sp, dt * sp);
      if (d.kick && d.ang >= 1) { d.kick = false; d.ang = 0.92; }
      const openPhys = d.ang > 0.25;
      if (openPhys !== d._phys) { d._phys = openPhys; this.applyWorld(d, openPhys); if (!openPhys && prev > d.ang) this.g.audio?.foley(d.kind === 'shutter' ? 'shutter_end' : 'latch', d.cx, d.cy, 0.9); }
      if (d.kind === 'shutter') { d.sp.scale.x = (1 / TPPM) * (1 - d.ang * 0.96); d.sp.alpha = 1 - d.ang * 0.5; }
      else d.sp.rotation = d.base + d.swing * d.ang * (d.kind === 'gate' ? 1.65 : 1.6);
    }
  }
}
