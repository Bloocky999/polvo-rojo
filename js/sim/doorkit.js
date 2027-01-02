// Puertas de las operaciones: mirar por debajo con la cámara de varilla, abrir despacio, patada, ganzúa, ariete, carga C2, cuñas y trampas. Lo que se le hace
// a una puerta tarda y se hace quieto; el anfitrión decide y lo cuenta ('dk'). Las puertas ganan aquí unos campos:
//   wedge: atrancada con cuña · charge: { by } carga puesta · trap: { k: 'bomba' o 'alarma', known, off } · strong: blindada, solo la abre el C2
// También el táser, que se dispara como una granada (G), y el grito de «¡Policía!» de un invitado.
import { dist, angDiff, srnd as rnd, S as RG } from '../core/util.js';
import { near } from './spatial.js';
import { stunBlast } from './stun.js';
import { TASER } from './raid.js';
const R = 1.75, side = (d, a) => (d.o === 'h' ? (a.y < d.cy ? 1 : -1) : a.x < d.cx ? 1 : -1);
// el punto al otro lado de la puerta, a k metros
export const beyond = (d, a, k) => { const s = side(d, a); return d.o === 'h' ? [d.cx, d.cy + s * k] : [d.cx + s * k, d.cy]; };
export const toolOf = (a, t) => a.inv && a.inv.find((i) => i.def.tool === t);
export class DoorKit {
  constructor(g) {
    this.g = g; g.dkit = this; this.pre = 'puerta'; this.fx = []; const D = g.doors, kit = this;
    for (const q of g.D.armed || []) { const d = D.byId.get(q.id) || D.list.find((z) => z.id === q.id); if (d) d.trap = { k: q.k, known: 0, off: 0 }; }
    // quien intenta pasar por una puerta atrancada se queda al otro lado; los de dentro acaban por echarla abajo
    const tog = D.toggle.bind(D); D.toggle = (d, by, kick) => { if (d.busy || d.charge && by && by.team === 1) return; if (!d.open && d.wedge) { if (by && by.team) { if (g.time - (d.wT ?? -9) > 2.2) { d.wT = g.time; d.wedge += 0.25; g.audio?.foley('kick', d.cx, d.cy, 0.7); g.noise(d.cx, d.cy, 14, 'door', by); if (d.wedge > 2.2) kit.set(d, { w: 0 }); } return; } if (by && by.isPlayer) g.hud?.toast('Está atrancada con una cuña'); return; }
      if (!d.open && d.strong && d.locked && kick && !(by && by.team)) { if (by && by.startAct && !by.busy) by.startAct('kick', 0.5); g.audio?.foley('mkick', d.cx, d.cy, 1); g.noise(d.cx, d.cy, 28, 'door', by); if (by && by.isPlayer) g.hud?.toast('Blindada: ni a patadas ni con ariete. Hace falta una carga'); return; } tog(d, by, kick); };
    const set = D.setState.bind(D); D.setState = (d, open, sw, kick, by, quiet) => { const was = d.open; if (kit.soft === d) { const n = g.noise; g.noise = () => {}; try { set(d, open, sw, kick, by, quiet); } finally { g.noise = n; } } else set(d, open, sw, kick, by, quiet); if (open && !was && !quiet && kit.auth) kit.sprung(d, by); };
  }
  get auth() { return !this.g.net || this.g.net.isHost; }
  acts() { return []; } update() { if (this.fx.length) this.fx = this.fx.filter((f) => f.t > this.g.time); }
  // ---------------------------------------------------------------- qué se le puede hacer a esta puerta
  options(a, d) {
    const L = [], has = (t) => !!toolOf(a, t), T = d.trap && d.trap.known && !d.trap.off; if (d.open) return L; if (d.charge) return [{ k: 'quitac2', l: 'Retirar la carga', d: 2, i: 'cruz' }]; L.push({ k: 'cam', l: 'Mirar por debajo', d: 0.5, i: 'ojo' }); if (T) L.push({ k: 'trampa', l: d.trap.k === 'bomba' ? 'Desactivar la trampa' : 'Cortar la alarma', d: 3.4, i: 'cables' });
    if (d.wedge) L.push({ k: 'quita', l: 'Quitar la cuña', d: 0.9, i: 'cuna' }); else { if (!d.locked) L.push({ k: 'suave', l: 'Abrir despacio', d: 0.9, i: 'mano' }); else if (!d.strong) L.push({ k: 'ganzua', l: 'Forzar con ganzúa', d: d.mat && this.metal(d) ? 7 : 5, i: 'llave' }); if (!d.strong || !d.locked) L.push({ k: 'patada', l: 'Patada', d: 0.05, i: 'patada' }); if (has('ram')) L.push({ k: 'ariete', l: 'Ariete', d: 0.95, i: 'ariete', no: d.strong && d.locked }); if (has('wedge') && !d.locked) L.push({ k: 'cuna', l: 'Atrancar con cuña', d: 1.1, i: 'cuna' }); } if (has('c2')) L.push({ k: 'c2', l: 'Poner carga C2', d: 2.6, i: 'c2' }); return L;
  }
  metal(d) { return this.g.doors.lockLeft({ mat: d.mat }) > 2; }
  // lo pide un jugador de esta máquina, ya con el gesto hecho
  ask(k, d, a) { const id = `puerta:${k}:${d.idx}`; if (this.auth) { const t = this.act(id, a); if (t) this.g.hud?.toast(t); } else this.g.net.toHost({ t: 'opact', id, by: a.id }); }
  act(id, by) {
    const g = this.g, [, k, i, x] = id.split(':'); if (!by || !by.alive || by.downed) return ''; if (k === 'grito') return g.raid ? g.raid.shout(by) : ''; if (k === 'taser') return this.taser(by, +i); if (k === 'boom') return this.blow(by); void x;
    const d = g.doors.get(+i); if (!d || dist(by.x, by.y, d.cx, d.cy) > R + 1.1) return ''; const take = (t) => { const it = toolOf(by, t); if (!it) return by.remote; it.parent.remove(it); return true; };
    if (k === 'visto') { if (d.trap && !d.trap.known) this.set(d, { k: 1 }); return ''; } if (d.open) return '';
    switch (k) {
      case 'suave': { if (d.locked || d.wedge) return 'No cede'; this.soft = d; g.doors.toggle(d, by, false); this.soft = null; g.noise(d.cx, d.cy, 2.5, 'door', by); return ''; }
      case 'patada': if (d.locked) g.doors.toggle(d, by, true); else if (!d.wedge) g.doors.toggle(d, by, true); return '';
      case 'ganzua': if (d.strong) return ''; d.locked = false; delete d.lockHP; g.doors.touch(d); g.audio?.foley('latch', d.cx, d.cy, 0.5); g.noise(d.cx, d.cy, 3, 'door', by); this.tell(d, { lk: 0 }); return 'Cerradura abierta';
      case 'ariete': { if (d.strong && d.locked) return 'Blindada: el ariete rebota'; d.wedge = 0; d.locked = false; const [x, y] = beyond(d, by, 1); this.crash(d, by); this.jolt(x, y, 2, 1.1, by); g.noise(d.cx, d.cy, 42, 'door', by); return ''; }
      case 'cuna': if (d.wedge || !take('wedge')) return ''; this.set(d, { w: 1 }); g.audio?.foley('cloth', d.cx, d.cy, 0.5); return 'Atrancada';
      case 'quita': { this.set(d, { w: 0 }); if (by.inv && !by.remote) { const it = g.mkItem && g.mkItem('cuna'); it && by.inv.add(it); } return ''; }
      case 'c2': if (d.charge || !take('c2')) return ''; this.set(d, { c: by.id }); g.audio?.foley('cloth', d.cx, d.cy, 0.7); return 'Carga puesta: aléjate y pulsa 9';
      case 'quitac2': this.set(d, { c: 0 }); return '';
      case 'trampa': if (d.trap) { this.set(d, { o: 1 }); g.raid && g.raid.S.traps++; } return 'Trampa desactivada';
    } return '';
  }
  // abre de golpe y se lleva la puerta por delante
  crash(d, by) { const g = this.g, D = g.doors, sw = d.o === 'h' ? (by && by.y > d.cy ? -1 : 1) : by && by.x > d.cx ? 1 : -1; D.setState(d, true, sw, true, by); if (g.net && g.net.isHost) g.net.send({ t: 'door', i: d.idx, open: true, sw: d.swing, kick: true, by: by ? by.id : 0 }); }
  // a quien está justo detrás lo deja sin reaccionar un momento
  jolt(x, y, r, s, by) { const g = this.g; for (const o of near(g, x, y, r)) if (o !== by && o.alive && o.team && dist(o.x, o.y, x, y) < r) { o.supp = 1; if (o.ai) o.ai.reactT = Math.max(o.ai.reactT || 0, s); if (r > 1.5 && RG.next() < 0.5) o.stunT = Math.max(o.stunT || 0, g.time + s); } }
  mine(a) { return this.g.doors.list.filter((d) => d.charge && d.charge.by === a.id); }
  blow(by) {
    const g = this.g, L = this.mine(by); for (const d of L) { const s = by.x === undefined ? 1 : side(d, by), v = d.o === 'h' ? [0, s] : [s, 0]; this.set(d, { c: 0, w: 0, b: 1 }); d.strong = false; d.locked = false; const x = d.cx + v[0] * 1.3, y = d.cy + v[1] * 1.3; this.crash(d, by); g.explosives.explode(d.cx + v[0] * 0.35, d.cy + v[1] * 0.35, 1, by, 'c2'); stunBlast(g, x, y, 1, by); g.noise(d.cx, d.cy, 260, 'shot', by); } return L.length ? '' : 'No hay ninguna carga puesta';
  }
  // ---------------------------------------------------------------- trampas
  sprung(d, by) { const t = d.trap, g = this.g; if (!t || t.off || by && by.team === 1 && !by.captive) return; this.set(d, { o: 1 }); if (t.k === 'bomba') { const s = by ? side(d, by) : 1; g.explosives.explode(d.cx + (d.o === 'h' ? 0.3 : s * 0.5), d.cy + (d.o === 'h' ? s * 0.5 : 0.3), 0.5, null, 'trampa'); g.raid?.say('¡La puerta tenía una trampa!', 'mal'); } else { this.ring(d); if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'dk', i: d.idx, r: 1 }); g.noise(d.cx, d.cy, 60, 'shot', by); g.raid?.alarm('La puerta tenía una alarma.'); } }
  ring(d) { this.g.audio?.buzzer?.(d.cx, d.cy); }
  // ---------------------------------------------------------------- táser: un disparo por cartucho
  taser(by, ang) {
    const g = this.g, it = by.inv && by.inv.find((i) => i.def.id === 'taser'); if (!it && !by.remote) return 'No te quedan cartuchos'; if (it) it.parent.remove(it); let b = null, bd = TASER; for (const o of near(g, by.x, by.y, TASER)) { if (o === by || !o.alive || o.team === 0 && !o.captive) continue; const d = dist(o.x, o.y, by.x, by.y), e = Math.abs(angDiff(Math.atan2(o.y - by.y, o.x - by.x), ang)); if (d < bd && e < 0.1 + 0.28 / Math.max(0.6, d) && g.world.los(by.x, by.y, 1.4, o.x, o.y, 1.1)) { b = o; bd = d; } }
    const ok = b && !(b.health.plateClass && RG.next() < 0.5), x = b ? b.x : by.x + Math.cos(ang) * 6, y = b ? b.y : by.y + Math.sin(ang) * 6; this.zap(by.id, x, y, b ? b.id : 0); if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'dk', z: 1, a: by.id, x: +x.toFixed(2), y: +y.toFixed(2), b: b ? b.id : 0 }); g.noise(by.x, by.y, 16, 'door', by); if (!b) return 'Has fallado'; if (!ok) { b.ai && b.ai.hear?.(by.x, by.y, 60, 'shot', by); return 'El chaleco ha parado los dardos'; }
    b.stunT = Math.max(b.stunT || 0, g.time + 5); b.tasT = g.time; b.supp = 1; g.audio?.speak('qaliri', 'pain', b.x, b.y, b.id % 8, { woman: b.kit.lady ? 1 : 0 }); if (b.ai) { b.ai.reactT = 2; if (b.team === 1 && g.raid) g.later(rnd(0.9, 1.6), () => b.alive && g.hostiles.includes(b.ai) && g.raid.press(b, by, 2)); else if (b.ai.op) g.later(5, () => b.alive && b.ai.set && b.ai.state !== 'safe' && b.ai.set('comply')); } return '';
  }
  zap(id, x, y, b) { this.fx.push({ id, x, y, b, t: this.g.time + 5 }); const a = this.g.actors.find((o) => o.id === id); this.g.audio?.zap?.(x, y); if (a) this.g.fx.light?.(a.x, a.y, 1.2, 3, [0.6, 0.8, 1], 1.4, 0.05, 1); }
  // ---------------------------------------------------------------- estado, aquí y en las demás máquinas
  set(d, q) { this.apply(d, q); this.tell(d, q); } tell(d, q) { const N = this.g.net; if (N && N.isHost) N.T.broadcast(Object.assign({ t: 'dk', i: d.idx }, q)); }
  apply(d, q) { if (q.tp) d.trap = { k: q.tp, known: 0, off: 0 }; if (q.w !== undefined) d.wedge = q.w; if (q.c !== undefined) d.charge = q.c ? { by: q.c } : null; if (q.k && d.trap) d.trap.known = 1; if (q.o && d.trap) { d.trap.off = 1; d.trap.known = 1; } if (q.b) d.strong = false; if (q.n) d.kn = 1; if (q.lk === 0) { d.locked = false; delete d.lockHP; } this.g.events.emit('doorkit', d, q); }
  onNet(m) { if (m.z) { this.zap(m.a, m.x, m.y, m.b); return; } const d = this.g.doors.get(m.i); if (!d) return; if (m.r) { this.ring(d); return; } this.apply(d, m); }
}
