// Puertas, portones y persianas metálicas con bisagra, giro y efecto físico real: cerradas bloquean paso, vista, luz y
// sonido; al abrirse se actualiza el mundo. Solo datos: render/views.js las dibuja.
// Autoridad: en red, las cerraduras (cerrada, golpes que aguanta) solo las cambia el anfitrión. Un invitado que fuerza
// una puerta lo pide; abrir y cerrar una puerta sin llave se ve al momento y el anfitrión lo confirma o lo deshace.
import { F_CLOSED } from '../world/grid.js';
import { SM } from '../world/materials.js';
import { clamp } from '../core/util.js';
import { near } from './spatial.js';

const CELL = 4, SLIM = 0.02, NAV = 0.28; // media hoja de grosor; margen con el que las rutas rodean una hoja abierta
const turn = (d, ang) => d.base + d.swing * ang * (d.kind === 'gate' ? 1.65 : 1.6);
// distancia de un punto a la hoja con ese giro; deja en P el punto más cercano
const P = [0, 0], gap = (d, ang, x, y) => { const r = turn(d, ang), c = Math.cos(r), s = Math.sin(r), t = clamp((x - d.hinge[0]) * c + (y - d.hinge[1]) * s, 0, d.w); P[0] = d.hinge[0] + c * t; P[1] = d.hinge[1] + s * t; return Math.hypot(x - P[0], y - P[1]); };
export class Doors {
  constructor(game, list) {
    this.g = game; this.list = []; this.byId = new Map(); this.cells = new Map(); this.maxW = 0; this.moving = new Set(); this.L = [];
    this.log = new Map(); // cómo está cada puerta que se ha tocado alguna vez: [abierta, cerrada con llave, golpes, giro]
    list.forEach((d, i) => { d.idx = i; this.put(d); });
  }
  get(idx) { return this.byId.get(idx); }
  put(d) {
      const game = this.g; this.list.push(d); this.byId.set(d.idx, d); d.base = d.o === 'h' ? 0 : Math.PI / 2; d.locked0 = !!d.locked;
      d.cx = (d.rect[0] + d.rect[2]) / 2; d.cy = (d.rect[1] + d.rect[3]) / 2;
      d.speed = d.kind === 'shutter' ? 0.8 : d.kind === 'gate' ? 1.4 : 2.6;
      if (d.startOpen) { d.open = true; d.ang = d.target = 1; this.applyWorld(d, true); }
      d._phys = d.ang > 0.25; if (d._phys) { this.setLeaf(d); this.stamp(d); }
      const k = d.gk = Math.floor(d.cx / CELL) * 4096 + Math.floor(d.cy / CELL); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(d); this.maxW = Math.max(this.maxW, d.w);
  }
  // territorio por trozos: una puerta entra con el primer trozo que la toca y sale con el último, y vuelve como se dejó
  attach(d) {
    const o = this.byId.get(d.id); if (o) { o.n++; if (o._phys) { this.applyWorld(o, true); this.unstamp(o); this.stamp(o); } return; } d.idx = d.id; d.n = 1; const s = this.log.get(d.id); if (s) { d.startOpen = !!s[0]; d.swing = s[3]; } this.put(d); if (s) { d.locked0 = d.locked0; d.locked = !!s[1]; if (s[2] >= 0) d.lockHP = s[2]; d.open = !!s[0]; } this.g.events.emit('door', d);
  }
  detach(id) { const d = this.byId.get(id); if (!d || --d.n > 0) return; this.unstamp(d); this.byId.delete(id); this.list.splice(this.list.indexOf(d), 1); this.moving.delete(d); const c = this.cells.get(d.gk); c.splice(c.indexOf(d), 1); if (!c.length) this.cells.delete(d.gk); if (d.leaf) { this.L.splice(this.L.indexOf(d.leaf), 1); d.leaf = null; } this.g.events.emit('doorGone', d); }
  touch(d) { this.log.set(d.idx, [d.open ? 1 : 0, d.locked ? 1 : 0, d.lockHP ?? -1, d.swing]); }
  // estado recibido de fuera (puesta al día), esté o no cargada
  restore(idx, [open, locked, hp, sw]) { const d = this.byId.get(idx); this.log.set(idx, [open, locked, hp, sw]); if (!d) return; if (d.open !== !!open) this.setState(d, !!open, sw, false, null, true); d.locked = !!locked; if (hp >= 0) d.lockHP = hp; else delete d.lockHP; this.touch(d); }
  // hojas abiertas (o entreabiertas) como paneles: cubren de balas, tapan la vista y no se pueden atravesar
  leaves() { return this.L; }
  setLeaf(d) {
    if (d.kind === 'shutter') return; let l = d.leaf;
    if (!d._phys) { if (l) { this.L.splice(this.L.indexOf(l), 1); d.leaf = null; } return; }
    if (!l) { l = d.leaf = { d, h: d.kind === 'gate' ? 2.2 : 2.05 }; let k = this.L.length; while (k > 0 && this.L[k - 1].d.idx > d.idx) k--; this.L.splice(k, 0, l); }
    const r = turn(d, d.ang);
    l.hx = d.hinge[0]; l.hy = d.hinge[1]; l.ex = l.hx + Math.cos(r) * d.w; l.ey = l.hy + Math.sin(r) * d.w;
    l.x0 = Math.min(l.hx, l.ex); l.x1 = Math.max(l.hx, l.ex); l.y0 = Math.min(l.hy, l.ey); l.y1 = Math.max(l.hy, l.ey);
  }
  // ---------------------------------------------------------------- la hoja es sólida
  // desde Actor.collide: a pie no se atraviesa una hoja abierta. Se apunta cuál ha estorbado, para que la IA la aparte
  blockActor(a) {
    const r = a.r + SLIM; for (const l of this.L) { if (a.x < l.x0 - r || a.x > l.x1 + r || a.y < l.y0 - r || a.y > l.y1 + r || l.d.by === a) continue; const n = gap(l.d, l.d.ang, a.x, a.y); if (n >= r || n < 1e-5) continue; a.x += (a.x - P[0]) / n * (r - n); a.y += (a.y - P[1]) / n * (r - n); a.leafD = l.d; a.leafT = this.g.time; }
  }
  // cuánto de la hoja, con ese giro, queda dentro de un vehículo
  inCar(d, ang) { let n = 0; const r = turn(d, ang), c = Math.cos(r), s = Math.sin(r); for (const v of this.g.vehicles?.list || []) { if (v.asleep || Math.hypot(v.x - d.hinge[0], v.y - d.hinge[1]) > v.rad + d.w) continue; for (let t = 0.15; t <= d.w; t += 0.15) { const [x, y] = v.toLocal(d.hinge[0] + c * t, d.hinge[1] + s * t); if (Math.abs(x) < v.def.L / 2 && Math.abs(y) < v.def.W / 2) n++; } } return n; }
  // ¿hay alguien, o un vehículo, en el hueco del marco?
  inFrame(d) {
    const [x0, y0, x1, y1] = d.rect; for (const o of near(this.g, d.cx, d.cy, d.w / 2 + 0.8)) if (o.alive && !o.veh && !o.trans && Math.hypot(o.x - clamp(o.x, x0, x1), o.y - clamp(o.y, y0, y1)) < o.r) return true;
    for (const v of this.g.vehicles?.list || []) { if (v.asleep || Math.hypot(v.x - d.cx, v.y - d.cy) > v.rad + d.w) continue; for (let k = 0; k <= 8; k++) { const [x, y] = v.toLocal(x0 + (x1 - x0) * k / 8, y0 + (y1 - y0) * k / 8); if (Math.abs(x) < v.def.L / 2 && Math.abs(y) < v.def.W / 2) return true; } } return false;
  }
  // ¿puede girar de a0 a a1? Al cerrar, se queda apoyada en quien esté en medio y sigue cuando se aparta; nunca se cierra con alguien
  // en el marco (antes, la pared que aparecía lo echaba a otro sitio). Al abrir, empuja a quien tenga detrás, y si no cabe, se para
  free(d, a0, a1) {
    const g = this.g, shut = a1 < a0; if (d.kind === 'shutter') return !shut || !this.inFrame(d); if (shut && a1 <= 0.25 && a0 > 0.25 && this.inFrame(d)) return false; if (this.inCar(d, a1) > this.inCar(d, a0)) return false;
    let L = null; for (const o of near(g, d.hinge[0], d.hinge[1], d.w + 0.8)) { if (!o.alive || o.veh || o.trans || o === d.by) continue; const n = gap(d, a1, o.x, o.y); if (n >= o.r + SLIM - 0.005 || n >= gap(d, a0, o.x, o.y) - 1e-6) continue; if (shut) return false; if (!o.downed) (L || (L = [])).push(o); } if (!L) return true;
    const ph = d._phys; d.ang = a1; d._phys = true; this.setLeaf(d); for (const o of L) if (!o.remote) o.collide(true); const ok = L.every((o) => gap(d, a1, o.x, o.y) > o.r * 0.6); d._phys = ph; d.ang = a0; if (!ok || !ph) this.setLeaf(d); return ok;
  }
  // las rutas prefieren rodear una hoja abierta (W.leafN); si no hay otro paso, van hacia ella y la apartan (AI.followPath)
  stamp(d) {
    if (d.kind === 'shutter' || d.nv) return; const W = this.g.world; if (!W.nav) return; const N = W.leafN || (W.leafN = new Uint8Array(W.nav.length)), l = d.leaf, L = []; if (!l) return;
    for (let y = Math.floor((l.y0 - NAV) * 4); y <= (l.y1 + NAV) * 4; y++) for (let x = Math.floor((l.x0 - NAV) * 4); x <= (l.x1 + NAV) * 4; x++) { const n = W.nat(x, y); if (n >= 0 && gap(d, d.ang, (x + 0.5) / 4, (y + 0.5) / 4) < NAV) { N[n]++; L.push(n); } } d.nv = L;
  }
  unstamp(d) { if (!d.nv) return; const N = this.g.world.leafN; for (const n of d.nv) N[n]--; d.nv = null; }
  // primer panel que corta el tramo a-b (por debajo de su altura); null si ninguno
  leafHit(ax, ay, az, bx, by, bz, skip) {
    let best = null; const rx = bx - ax, ry = by - ay, mx0 = Math.min(ax, bx), mx1 = Math.max(ax, bx), my0 = Math.min(ay, by), my1 = Math.max(ay, by);
    for (const l of this.L) { if (l.x1 < mx0 || l.x0 > mx1 || l.y1 < my0 || l.y0 > my1 || (skip && skip.has(l.d.id))) continue;
      const sx = l.ex - l.hx, sy = l.ey - l.hy, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-9) continue;
      const qx = l.hx - ax, qy = l.hy - ay, t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den; if (t < 0 || t > 1 || u < 0 || u > 1 || (best && t >= best.t)) continue;
      const z = az + (bz - az) * t; if (z <= 0 || z > l.h) continue; const n = Math.hypot(sx, sy); let nx = -sy / n, ny = sx / n; if (nx * rx + ny * ry > 0) { nx = -nx; ny = -ny; }
      best = { t, x: ax + rx * t, y: ay + ry * t, z, m: l.d.mat, id: l.d.id, nx, ny }; }
    return best; }
  // la más cercana, mirando solo las celdas a su alcance (antes se recorrían todas las del mapa)
  nearest(x, y, maxD = 1.6) {
    const r = maxD + this.maxW * 0.3, x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL); let best = null, bd = maxD;
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const c = this.cells.get(cx * 4096 + cy); if (!c) continue;
      for (const d of c) { const dd = Math.hypot(d.cx - x, d.cy - y) - d.w * 0.3; if (dd < bd || (dd === bd && best && d.idx < best.idx)) { bd = dd; best = d; } } }
    return best;
  }
  toggle(d, by, kick = false) {
    if (d.busy) return; const g = this.g, N = g.net, client = !!N && !N.isHost, me = !!(by && by.isPlayer);
    // cerrada con llave: la milicia la abre (tiene las llaves); el resto solo puede tirarla abajo a patadas
    if (!d.open && d.locked) {
      if (by && by.team && !kick) d.locked = false;
      else if (!kick) {
        if (by && by.startAct && !by.busy && (!by.act || by.act.soft)) by.startAct('trylock', 0.7); g.audio?.foley('dryfire', d.cx, d.cy, 0.9); g.noise(d.cx, d.cy, 6, 'door', by); if (me) g.hud?.toast('Cerrada con llave · mantén F para darle una patada');
        if (client) N.toHost({ t: 'kick', i: d.idx, by: by.id, k: 0 }); return;
      } else if (client) { // la patada se ve y se oye ya; lo que le hace a la cerradura lo dice el anfitrión
        if (by && by.startAct && !by.busy) by.startAct('kick', 0.5); g.audio?.foley('kick', d.cx, d.cy, 1); if (me) g.fx.shake(0.1);
        N.toHost({ t: 'kick', i: d.idx, by: by.id, k: 1 }); return;
      } else {
        d.lockHP = this.lockLeft(d) - 1; this.touch(d);
        if (d.lockHP > 0) { if (by && by.startAct && !by.busy) by.startAct('kick', 0.5); g.audio?.foley('kick', d.cx, d.cy, 1); g.noise(d.cx, d.cy, 28, 'door', by); if (me) { g.fx.shake(0.1); g.hud?.toast('La puerta aguanta'); } N?.send({ t: 'lock', i: d.idx, hp: d.lockHP, by: by ? by.id : 0 }); return; }
        d.locked = false;
      }
    }
    const open = !d.open; let sw = d.swing;
    if (open && d.kind !== 'shutter' && by) { // abrir hacia el lado contrario a quien empuja
      const nx = d.o === 'h' ? 0 : 1, ny = d.o === 'h' ? 1 : 0, side = (by.x - d.cx) * nx + (by.y - d.cy) * ny;
      // la hoja horizontal gira hacia +y con giro positivo; la vertical (bisagra arriba) hacia -x
      sw = d.o === 'h' ? (side > 0 ? -1 : 1) : (side > 0 ? 1 : -1);
    }
    if (by && by.startAct && !by.busy) by.startAct(kick ? 'kick' : 'door', kick ? 0.5 : 0.45);
    this.setState(d, open, sw, kick, by);
    if (N) N.send({ t: 'door', i: d.idx, open, sw: d.swing, kick: !!kick, by: by ? by.id : 0 });
  }
  // golpes que le quedan a la cerradura: 2 la madera, 3 la chapa
  lockLeft(d) { return d.lockHP ?? (d.mat === SM.DOOR_METAL ? 3 : 2); }
  // estado aplicado (local o recibido por red): giro, sonido y ruido para la IA. quiet: puesta al día sin efectos
  setState(d, open, sw, kick, by, quiet) {
    if (open) { d.locked = false; delete d.lockHP; }
    if (d.open === open) return; d.open = open; if (sw !== undefined) d.swing = sw; this.touch(d); d.target = open ? 1 : 0; d.kick = !!kick && open; d.by = null; this.unstamp(d); this.moving.add(d);
    if (quiet) { d.kick = false; d.ang = d.target; return; }
    const A = this.g.audio, k = d.kind === 'shutter' ? 'shutter' : d.kind === 'gate' ? 'gate' : d.mat === SM.DOOR_METAL ? 'mdoor' : 'door';
    A?.foley(kick ? (k === 'door' ? 'kick' : 'mkick') : d.open ? k + '_open' : k + '_close', d.cx, d.cy, 1);
    this.g.noise(d.cx, d.cy, kick ? 28 : d.kind === 'shutter' ? 22 : 10, 'door', by);
  }
  applyWorld(d, open) {
    const W = this.g.world;
    W.rect(d.rect[0], d.rect[1], d.rect[2], d.rect[3], (i) => { if (open) W.flag[i] &= ~F_CLOSED; else W.flag[i] |= F_CLOSED; });
    W.changed(d.rect[0], d.rect[1], d.rect[2], d.rect[3]);
  }
  update(dt) { // solo las que se están moviendo
    if (!this.moving.size) return;
    for (const d of [...this.moving].sort((a, b) => a.idx - b.idx)) {
      const sp = d.kick ? 9 : d.speed, prev = d.ang, next = prev + clamp(d.target - prev, -dt * sp, dt * sp);
      if (next !== prev && !this.free(d, prev, next)) { d.kick = false; continue; } d.ang = next;
      if (d.kick && d.ang >= 1) { d.kick = false; d.ang = 0.92; }
      const openPhys = d.ang > 0.25;
      if (openPhys !== d._phys) { d._phys = openPhys; this.applyWorld(d, openPhys); if (!openPhys && prev > d.ang) this.g.audio?.foley(d.kind === 'shutter' ? 'shutter_end' : d.kind === 'gate' ? 'gate_end' : d.mat === SM.DOOR_METAL ? 'mlatch' : 'latch', d.cx, d.cy, 0.9); }
      this.setLeaf(d);
      if (d.ang === d.target && !d.kick) { this.moving.delete(d); d.by = null; if (d.open) this.stamp(d); }
    }
  }
}
