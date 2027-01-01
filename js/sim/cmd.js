// Mandar al equipo en las operaciones, con las mismas órdenes que Ready or Not: lo que se ofrece depende de lo que se señala (una puerta, un vano, una persona o
// el suelo) y se da a todos (oro), al rojo o al azul. Cualquiera puede dejarse en espera y soltarse a la señal, para entrar por dos puertas a la vez.
// Todo lo decide el anfitrión; un invitado lo pide por 'opact' ('cmd:' y la orden). La entrada en la habitación es la de clear.js.
//   orden: { k: qué, tm: equipo, q: 1 en espera, d: puerta, x, y: dónde, o: variante, m: método, g: granada, id: persona }
// También lleva el paso de quien sigue al jefe: por donde él ha pasado, detrás y sin tapar puertas.
import { brace } from './stun.js';
import { ClearOp, Elem } from './clear.js';
import { roomsOf, bestCell, bidAt } from './rooms.js';
import { toolOf } from './doorkit.js';
import { near } from './spatial.js';
import { dist, angDiff, clamp, S as RG } from '../core/util.js';
export const TEAMS = { oro: 'Todos', rojo: 'Rojo', azul: 'Azul' };
export const teamOf = (g, m) => (g.squad.indexOf(m) < Math.ceil(g.squad.length / 2) ? 'rojo' : 'azul');
export const membersOf = (g, tm) => g.squad.filter((m) => m.a.alive && !m.a.downed && (tm === 'oro' || teamOf(g, m) === tm));
const NAME = { stack: 'A la puerta', clear: 'Abrir y despejar', open: 'Abrir', close: 'Cerrar', mirror: 'Mirar por debajo', scan: 'Asomarse', trap: 'Desactivar la trampa', wedge: 'Cuña', pick: 'Forzar la cerradura', cover: 'Cubrir', move: 'Ir ahí', fall: 'Seguirte', halt: 'Alto', search: 'Registrar', deploy: 'Granada', cuff: 'Esposar', taser: 'Táser', pepper: 'Espray', bean: 'Bola de goma', hit: 'Reducir' }, HOW = { patada: 'Patada', escopeta: 'Escopeta', c2: 'C2', ariete: 'Ariete', lider: 'Tú abres' };
export const orderName = (c) => (c.k === 'clear' ? (HOW[c.m] || (c.open ? 'Entrar' : 'Abrir')) + (c.g === 'stun' ? ', aturdidora y despejar' : c.g === 'cs' ? ', gas y despejar' : c.g === 'lider' ? ', tu granada y despejar' : ' y despejar') : NAME[c.k] || '');
// quién lleva algo: herramienta (ram, c2, wedge) u objeto (stun, cs, taser, pimienta), la escopeta o la de bolas de goma
export const carrier = (L, what) => L.find((m) => (what === 'escopeta' ? m.a.guns && m.a.guns.some((q) => q.w.pellets && q.ammo !== 'bean') : what === 'goma' ? m.a.guns && m.a.guns.some((q) => q.ammo === 'bean') : ['stun', 'taser', 'cs', 'pimienta'].includes(what) ? m.a.inv && m.a.inv.find((i) => i.def.id === what) : m.a.inv && toolOf(m.a, what)));
// la puerta o el vano que hay en un punto, con las dos habitaciones que une
export function passAt(g, x, y, r = 0.95) {
  const W = g.world, d = g.doors.nearest(x, y, r), leaf = d && d.kind === 'door' ? d : null; let b = null; for (let k = 1; k < W.bld.length; k++) { const B = W.bld[k]; if (!B || !B.rects.some((q) => x > q[0] - 2 && x < q[2] + 2 && y > q[1] - 2 && y < q[3] + 2)) continue; const R = roomsOf(g, k); if (!R) continue; for (const D of R.doors) { if (leaf ? D.d !== leaf.idx : D.d !== null) continue; const e = dist(D.x, D.y, x, y); if (e < (leaf ? 3 : D.w / 2 + 0.45) && (!b || e < b.e)) b = { e, D, R, bid: k, leaf }; } } return b;
}
// a quién se señala, si se le ve
export function manAt(g, x, y) { let b = null; for (const o of near(g, x, y, 1.2)) { const crim = o.sp && o.sp.crim, civ = o.sp && o.sp.civ; if (!o.alive || o.gone || o.human || !(crim || civ || (o.sp && o.sp.cap >= 3))) continue; if (o.team === 1 && !o._vis && !o.downed) continue; const d = dist(o.x, o.y, x, y); if (d < 0.8 && (!b || d < b.d)) b = { o, d }; } return b && b.o; }
// ---------------------------------------------------------------- trabajos sueltos
class Job {
  constructor(g, L) { this.g = g; this.team = L.slice(); this.end = false; this.t0 = g.time; this.jobs = new Map(); for (const m of L) this.take(m); }
  take(m) { m.order = { type: 'clear', op: this, t0: this.g.time }; m.cq = null; m.path = null; m.repathT = 0; m.post = null; m.hop = null; if (m.a.act && m.a.act.soft) m.a.act = null; }
  own() { return false; } get L() { return this.team.filter((m) => m.a.alive && !m.a.downed && m.order && m.order.op === this); }
  think(m, t) { this.tick && this.tick(t); return this.end || !m.order || m.order.op !== this ? null : this.jobs.get(m) || { x: m.a.x, y: m.a.y, sp: 0, face: m.a.aim, st: 'Cubriendo' }; }
  free(m, dir = m.a.aim) { m.order = { type: 'hold', x: m.a.x, y: m.a.y, dir }; m.cq = null; m.path = null; m.repathT = 0; }
  stop() { if (this.end) return; for (const m of this.L) this.free(m, (this.jobs.get(m) || {}).face); this.end = true; }
}
// ir a un sitio y quedarse, mirando cada uno a lo suyo
class PostOp extends Job {
  constructor(g, L, S, st, keep) { super(g, L); this.keep = keep; L.forEach((m, i) => { const s = S[i] || S[S.length - 1] || [m.a.x, m.a.y, m.a.aim]; this.jobs.set(m, { x: s[0], y: s[1], sp: 3, face: s[2], st }); }); }
  tick() { if (this.keep) return; for (const m of this.L) { const j = this.jobs.get(m); if (dist(m.a.x, m.a.y, j.x, j.y) < 0.5 || this.g.time - this.t0 > 40) this.free(m, j.face); } }
}
// una cosa que hace uno solo: se acerca a (x, y), la hace y vuelve a lo que estaba
export class OneOp extends Job {
  constructor(g, m, q) { const prev = m.order && m.order.op ? { type: 'hold', x: m.a.x, y: m.a.y, dir: m.a.aim } : m.order; super(g, [m]); this.m = m; this.q = q; this.prev = prev; this.w = 0; this.lt = g.time; }
  tick(t) {
    const g = this.g, m = this.m, a = m.a, q = this.q, dt = t - this.lt; this.lt = t; if (this.end || m.order.op !== this) return; if (!q.ok() || t - this.t0 > (q.max || 16) || a.stunT > t) { this.back(); return; } const o = q.o, d = dist(a.x, a.y, o.x, o.y), see = g.world.los(a.x, a.y, 1.4, o.x, o.y, 0.9), at = d < q.r && see && (!q.can || q.can(a));
    if (at) { if (!this.in) { this.in = 1; q.start && q.start(a); } this.jobs.set(m, { x: a.x, y: a.y, sp: 0, face: Math.atan2(o.y - a.y, o.x - a.x), st: q.st }); if (q.g && !a.act) a.gesture(q.g, { dur: q.d, target: o }); this.w += dt; if (this.w >= q.d) { if (a.act && a.act.soft) a.act = null; q.go(a); this.back(); } return; }
    if (this.nt > t) return; this.nt = t + 0.5; const u = Math.min(q.r * 0.7, 1), an = Math.atan2(a.y - o.y, a.x - o.x); let p = null; for (const e of [0, 0.7, -0.7, 1.5, -1.5, 2.4, -2.4, 3.1]) { const n = g.world.nearestNav(o.x + Math.cos(an + e) * u, o.y + Math.sin(an + e) * u, 0.45); if (n < 0) continue; const c = g.world.navXY(n); if (g.world.los(c[0], c[1], 1.4, o.x, o.y, 0.9)) { p = c; break; } } p = p || [o.x, o.y]; this.jobs.set(m, { x: p[0], y: p[1], sp: 3, face: Math.atan2(o.y - a.y, o.x - a.x), st: q.st });
  }
  back() { const m = this.m; this.end = true; m.job9 = null; if (m.a.act && m.a.act.soft && !['hands', 'cower'].includes(m.a.act.type)) m.a.act = null; m.order = this.prev && !this.prev.op ? this.prev : { type: 'hold', x: m.a.x, y: m.a.y, dir: m.a.aim }; if (m.order.type === 'hold') { m.order.x = m.a.x; m.order.y = m.a.y; } m.cq = null; m.path = null; m.repathT = 0; }
}
// registrar: mirar todos los rincones, esposar a quien se haya entregado o esté en el suelo, asegurar a los civiles y recoger las pruebas
class SearchOp extends Job {
  constructor(g, L, R, set) { super(g, L); this.R = R; this.set = set; this.pts = []; this.n = { p: 0, e: 0 }; this.cl = new Map(); for (const i of set) { const q = R.rooms[i], got = []; for (const [x, y] of q.c) { if (!g.world.nav[g.world.navCell(x, y)] || got.some((p) => dist(p.x, p.y, x, y) < 1.7)) continue; const p = { x, y, s: 0 }; got.push(p); this.pts.push(p); } } }
  in(x, y) { return this.set.has(this.R.at(x, y)); }
  tick(t) {
    if (t - (this.tk || 0) < 0.12) return; const dt = t - (this.tk || t); this.tk = t; const g = this.g, W = g.world, L = this.L; if (!L.length) { this.end = true; return; } for (const p of this.pts) if (!p.s && L.some((m) => dist(m.a.x, m.a.y, p.x, p.y) < 4 && W.los(m.a.x, m.a.y, 1.5, p.x, p.y, 0.4))) p.s = 1;
    const T = g.raid ? g.raid.tasks().filter((q) => this.in(q.o.x, q.o.y) && L.some((m) => dist(m.a.x, m.a.y, q.o.x, q.o.y) < 9 && W.los(m.a.x, m.a.y, 1.5, q.o.x, q.o.y, 0.5))) : []; let busy = 0;
    for (const m of L) { const a = m.a; let c = this.cl.get(m); if (c && (c.q ? !c.q.ok() || t - c.t > 15 : c.p.s || t - c.t > 9)) { if (c.p) c.p.s = 1; c = null; this.cl.delete(m); }
      if (!c || c.p) { const used = new Set([...this.cl.values()].filter((q) => q.q).map((q) => q.q.o)), q = T.filter((z) => !used.has(z.o)).sort((p, r) => dist(p.o.x, p.o.y, a.x, a.y) - dist(r.o.x, r.o.y, a.x, a.y))[0]; if (q) this.cl.set(m, (c = { q, t, w: 0 })); }
      if (!c) { const used = new Set([...this.cl.values()].map((q) => q.p)), p = this.pts.filter((z) => !z.s && !used.has(z)).sort((p, r) => dist(p.x, p.y, a.x, a.y) - dist(r.x, r.y, a.x, a.y))[0]; if (p) this.cl.set(m, (c = { p, t })); }
      if (!c) { this.jobs.set(m, { x: a.x, y: a.y, sp: 0, face: (this.jobs.get(m) || { face: a.aim }).face, st: 'Cubriendo' }); continue; } busy++;
      const o = c.q ? c.q.o : c.p, d = dist(a.x, a.y, o.x, o.y), face = Math.atan2(o.y - a.y, o.x - a.x); if (c.q && d < (c.q.g === 'cuff' ? 1.15 : 1.5)) { this.jobs.set(m, { x: a.x, y: a.y, sp: 0, face, st: c.q.st }); if (!a.act) a.gesture(c.q.g, { dur: c.q.d, target: o }); c.w += dt; if (c.w > c.q.d) { if (a.act && a.act.soft) a.act = null; c.q.go(a); if (c.q.k === 'ev') this.n.e++; else this.n.p++; this.cl.delete(m); } continue; }
      let x = o.x, y = o.y; if (c.q) { const n = W.nearestNav(o.x - Math.cos(face) * 0.75, o.y - Math.sin(face) * 0.75, 0.6); if (n >= 0) [x, y] = W.navXY(n); } this.jobs.set(m, { x, y, sp: 2.5, face, st: 'Registrando' }); }
    if (!busy) { const m = L[0], n = this.n; this.end = true; for (const q of L) this.free(q); m.callout(`Registrado${n.p || n.e ? ': ' + [n.p ? `${n.p} ${n.p === 1 ? 'asegurado' : 'asegurados'}` : '', n.e ? `${n.e} ${n.e === 1 ? 'prueba' : 'pruebas'}` : ''].filter(Boolean).join(' y ') : ', nada más'}.`, 'room_clear'); }
  }
}
// ---------------------------------------------------------------- una puerta
class DoorOp extends ClearOp {
  constructor(g, P, L, from, to, by, side) {
    super(g, P.bid, by); this.P0 = P; this.D = P.D; this.from = from; this.to = to; this.side = side; this.team = L.slice(); this.held = new Set([-1, from]); this.Q = []; this.door = true; if (to < 0) this.yard = this.outside(); this.E = [new DoorElem(this, this.team, 0)]; for (const m of L) Job.prototype.take.call(this, m);
  }
  outside() { const g = this.g, W = g.world, D = this.D, e = D.a < 0 ? -1 : 1, n = [D.n[0] * e, D.n[1] * e], c = []; for (let u = 0.6; u < 4; u += 0.4) for (let v = -2.4; v <= 2.4; v += 0.4) { const x = D.x + n[0] * u - n[1] * v, y = D.y + n[1] * u + n[0] * v; if (W.nav[W.navCell(x, y)] && W.los(D.x + n[0] * 0.5, D.y + n[1] * 0.5, 0.7, x, y, 0.7)) c.push([x, y]); } if (!c.length) c.push([D.x + n[0], D.y + n[1]]); return { id: -1, c, area: 14, cx: c[0][0], cy: c[0][1], doors: [D] }; }
  room(i) { return i < 0 ? this.yard : this.R.rooms[i]; } known(i) { return i === this.to ? !!this.in : i < 0 || i === this.from || this.st.get(i) !== undefined; } taken() { return false; }
  own(d) { return !this.end && d.idx === this.D.d && !this.E.some((e) => e.ph === 'enter' || e.ph === 'dom' || e.ph === 'deep'); }
  tick(t) { if (this.end) return; if (!this.L.length) { this.end = true; return; } this.E[0].tick(t); }
  get leaf() { return this.D.d === null ? null : this.g.doors.get(this.D.d); }
  get shut() { const d = this.leaf; return !!d && !d.open; }
  // ya dentro: cada uno se queda con su sector; los que faltaban entran
  finish() { this.end = true; const W = this.g.world, E = this.E[0], R = this.room(this.to), P = E.P || this.lastP, took = []; for (const m of this.L) { let x = m.a.x, y = m.a.y, f = m.a.aim; if (this.in && this.R.at(x, y) !== this.to && R.area / 2.4 > took.length + 1) { const c = bestCell(W, R, (u, v) => -Math.abs(dist(u, v, this.D.x, this.D.y) - 1.9) - took.reduce((s, q) => s + Math.max(0, 1.1 - dist(u, v, q[0], q[1])) * 4, 0) - (W.losHard(u, v, 1.4, this.D.x, this.D.y, 1.4) ? 0 : 3) - (this.g.cmd.gate(u, v) ? 5 : 0)); if (c) { [x, y] = c; f = Math.atan2(this.D.y - y, this.D.x - x); } } took.push([x, y]); m.order = { type: 'hold', x, y, dir: E.watch([x, y], f, this.D) }; m.cq = null; m.path = null; m.repathT = 0; if (this.ret) { const o = m.order, back = (n) => this.g.later(1.8, () => { if (m.a.alive && m.order.op && n < 8) back(n + 1); else if (m.a.alive && (m.order === o || m.order.prev9 === o)) { m.command('follow', 0, 0, m.leaderA); m.fw = null; } }); back(0); } } void P; }
  quit(t, s) { const m = this.L[0]; this.Q.length = 0; if (m && t) m.callout(t, s); }
}
const GOOD = { mirror: 2.6, trap: 3.4, wedge: 1.1, pick: 5, open: 0.9, close: 0.5 }, GES = { mirror: 'search', trap: 'disarm', wedge: 'plant', pick: 'disarm', open: '', close: '' };
class DoorElem extends Elem {
  pick() { const o = this.op; return o.in || o.dead ? null : { s: 0, D: o.D, from: o.from, to: o.to }; }
  wait() { this.op.finish(); }
  done1(P) { this.op.in = 1; this.op.lastP = P; super.done1(P); }
  set(ph) { super.set(ph); if (ph === 'pick') this.gone = 0; }
  // los que están en su sitio junto a la puerta
  there() { return this.P.who.filter((m) => this.at(m, 0.7)); }
  tick(t) {
    if (!['stack', 'wait', 'do', 'blow', 'gren'].includes(this.ph)) { super.tick(t); return; } if (t - this.tk < 0.1) return; this.tk = t; const op = this.op, g = this.g, L = this.L, P = this.P, K = g.dkit, d = op.leaf, dt = t - this.pt; if (!L.length) return; if (P.who.some((m) => !L.includes(m))) { this.run = null; this.set('pick'); return; }
    switch (this.ph) {
      case 'stack': { const Y = this.there(), all = Y.length === P.who.length; if (all || (Y.length >= Math.min(2, P.who.length) && dt > 4) || (Y.length && dt > 9)) { if (!all) P.who = Y.concat(P.who.filter((m) => !Y.includes(m))); P.ent = Math.min(P.ent, L.length); this.set('wait'); this.test(t); } else if (dt > 26) { op.quit('No llegamos a esa puerta.'); op.dead = 1; this.set('pick'); } break; }
      case 'wait': { if (t < (this.hT || 0)) break; if (!this.there().length) { this.set('stack'); break; } const A = op.Q[0]; if (!A) break; op.Q.shift(); this.start(A, t); break; }
      case 'do': { const R = this.run; if (!R) { this.set('wait'); break; } const a = R.m.a; if (R.x !== undefined && dist(a.x, a.y, R.x, R.y) > 0.5 && t - R.t0 < 4) { R.t1 = t; break; } if (R.g && !a.act) a.gesture(R.g, { dur: R.d }); if (t - (R.t1 || R.t0) < R.d) break; if (a.act && a.act.soft) a.act = null; this.run = null; this.set('wait'); R.done(a); break; }
      case 'blow': { // con la carga puesta, todos se apartan de la hoja
        const far = L.every((m) => dist(m.a.x, m.a.y, P.D.x, P.D.y) > 2); if (!far && dt < 3.2) break; this.say(P.who[0], '¡Carga!', 'breach', 0); K.blow(this.cm.a); this.home(); this.boom(t, 0.35); break; }
      case 'gren': { const A = this.A, K9 = A.g === 'cs' ? 'cs' : 'stun'; if (K9 === 'cs' && !this.msk) { this.msk = t + 1.6; this.say(P.who[0], '¡Máscaras!', 'ready', 0); } if (K9 === 'cs' && !this.thr) for (const m of g.squad) if (m.a.alive && !m.a.human && !m.a.remote && !m.a.mask && g.gas.has(m.a)) g.gas.put(m.a, 1); if (K9 === 'cs' && t < this.msk) break; if (A.g === 'lider') { const inn = g.humans.some((h) => h.alive && op.R.at(h.x, h.y) === op.to), q = g.explosives.list.some((o) => o.kind === 'stun' && o.owner && o.owner.human && dist(o.x, o.y, P.D.x, P.D.y) < 9); if (q) this.nk = 1; if (inn || (this.nk && !q)) this.go(); break; }
        if (!this.thr) { if (this.friends(P.R)) { this.say(P.who[0], K9 === 'cs' ? 'Hay gente nuestra dentro, sin gas.' : 'Hay gente nuestra dentro, sin aturdidora.', 'ready', 0); this.go(); break; } const m = L.filter((q) => carrier([q], K9) && !q.a.busy).sort((p, q) => dist(p.a.x, p.a.y, P.D.x, P.D.y) - dist(q.a.x, q.a.y, P.D.x, P.D.y))[0]; if (!m) { this.go(); break; } const a = m.a, j = this.jobs.get(m);
          // primero se coloca donde la granada entra limpia por el hueco; si desde ninguna parte entra, no la tira
          if (!this.sp9) { this.sp9 = this.spot(a) || { no: 1 }; this.sp9.t = t; } const S = this.sp9; if (S.no) { this.say(m, K9 === 'cs' ? 'Desde aquí rebota. Sin gas.' : 'Desde aquí rebota. Sin aturdidora.', 'ready', 0); this.go(); break; } j.x = S.x; j.y = S.y; j.sp = 2.6; j.face = Math.atan2(S.ty - S.y, S.tx - S.x);
          if ((dist(a.x, a.y, S.x, S.y) > 0.25 || a.speed > 0.35) && t - S.t < 2.6) break; const q = this.clean(a.x, a.y, S.tx, S.ty) ? S : this.target(a.x, a.y); if (!q) { S.n = (S.n || 0) + 1; if (S.n > 3) { this.go(); break; } this.sp9 = null; break; }
          if (a.throwGrenade(q.tx, q.ty, K9)) { a.aim = Math.atan2(q.ty - a.y, q.tx - a.x); S.x = j.x = a.x; S.y = j.y = a.y; if (K9 === 'cs') { this.thr = t + 7; this.say(m, '¡Gas dentro!', 'flash_out', 0); } else { this.thr = t + 2.25; brace(g.squad.map((z) => z.a), t + 2.7); this.say(m, '¡Aturdidora dentro!', 'flash_out', 0); } } else if (dt > 6) this.go(); break; }
        if (t < this.thr - 1.5) break; this.home(); for (const m of P.who) { const j = this.jobs.get(m); if (j) j.face = P.face + Math.PI; } if (t >= this.thr) this.go(); break; }
    }
  }
  // cada uno a su sitio de la pared
  home() { const P = this.P; P.who.forEach((m, k) => { const j = this.jobs.get(m), s = P.pos[k]; if (j && s) { j.x = s[0]; j.y = s[1]; j.face = P.face; } }); }
  go() { const P = this.P; this.thr = 0; this.msk = 0; this.sp9 = null; this.nk = 0; this.home(); P.stn = 0; P.re = 1; P.pie = 0; this.set('open'); }
  boom(t, w) { this.hT = 0; this.nk = 0; this.msk = 0; this.thr = 0; this.sp9 = null; if (this.A.g) this.set('gren'); else { this.set('gren'); this.A = Object.assign({}, this.A, { g: '' }); this.go(); } void t; void w; }
  // al llegar: el primero prueba el picaporte y busca cables
  test(t) {
    const op = this.op, d = op.leaf, m = this.P.who[0], K = this.g.dkit; if (this.told) return; this.told = 1; if (!op.shut) { this.say(m, 'En posición.', 'stack', 0); return; } this.hT = t + 0.75; m.a.gesture('trylock', { dur: 0.7 });
    if (d.trap && !d.trap.known && !d.trap.off) { K.set(d, { k: 1, n: 1 }); this.say(m, '¡Cuidado, la puerta tiene una trampa!', 'locked', 0); } else { K.set(d, { n: 1 }); this.say(m, d.locked ? 'Cerrada con llave.' : 'En posición. Está abierta.', d.locked ? 'locked' : 'stack', 0); }
  }
  work(m, k, done, at) { const P = this.P; this.run = { m, g: GES[k] ?? k, d: GOOD[k] ?? 1, t0: this.g.time, done }; if (at) { this.run.x = P.D.x - P.n[0] * at; this.run.y = P.D.y - P.n[1] * at; const j = this.jobs.get(m); j.x = this.run.x; j.y = this.run.y; j.face = P.face; } this.set('do'); }
  start(A, t) {
    const op = this.op, g = this.g, K = g.dkit, d = op.leaf, P = this.P, lead = P.who[0], id = d && d.idx, trap = op.shut && d.trap && d.trap.known && !d.trap.off; this.A = A;
    switch (A.k) {
      case 'mirror': if (!op.shut) return; this.work(lead, 'mirror', () => { if (d.trap && !d.trap.known && !d.trap.off) K.set(d, { k: 1 }); g.cmd.report(this, lead, 0.35); this.home(); }, 0.75); return;
      case 'trap': if (trap) this.work(lead, 'trap', (a) => { K.act(`puerta:trampa:${id}`, a); this.say(lead, 'Trampa desactivada.', 'ready', 0); this.home(); }, 0.8); return;
      case 'wedge': if (!op.shut) return; if (d.wedge) this.work(lead, 'wedge', () => { K.set(d, { w: 0 }); this.say(lead, 'Cuña fuera.', 'ready', 0); this.home(); }, 0.8); else { const m = carrier(this.L, 'wedge'); if (m && !d.locked) this.work(m, 'wedge', (a) => { K.act(`puerta:cuna:${id}`, a); this.say(m, 'Atrancada.', 'ready', 0); this.home(); }, 0.8); else this.say(lead, d.locked ? 'Ya está cerrada con llave.' : 'No nos quedan cuñas.', 'ready', 0); } return;
      case 'pick': if (op.shut && d.locked) { if (d.strong) { this.say(lead, 'Blindada: la ganzúa no entra.', 'locked', 0); return; } this.work(lead, 'pick', (a) => { K.act(`puerta:ganzua:${id}`, a); this.say(lead, 'Cerradura abierta.', 'ready', 0); this.home(); }, 0.75); } return;
      case 'open': if (!op.shut) return; if (trap) { this.say(lead, 'Tiene una trampa. Primero hay que quitarla.', 'locked', 0); return; } if (d.locked) { this.say(lead, 'Cerrada con llave.', 'locked', 0); return; } this.work(lead, 'open', (a) => { if (d.wedge) K.set(d, { w: 0 }); K.act(`puerta:suave:${id}`, a); this.home(); }, 0.8); return;
      case 'close': if (d && d.open) this.work(lead, 'close', (a) => { if (d.open) g.doors.toggle(d, a, false); this.home(); }, 0.9); return;
      case 'scan': this.scan(A.o, t); return;
      case 'clear': break; default: return;
    }
    if (!op.shut) { this.boom(t, 0); return; } if (trap && A.ret) { this.work(lead, 'trap', (a) => { K.act(`puerta:trampa:${id}`, a); this.home(); op.Q.unshift(A); }, 0.8); return; } if (trap && A.m !== 'lider') { this.say(lead, 'Tiene una trampa. Primero hay que quitarla.', 'locked', 0); return; } const L = this.L, no = (s) => this.say(lead, s, 'locked', 0), W1 = (m, ges, dur, done, at) => { this.work(m, ges, done, at); this.run.g = ges; this.run.d = dur; };
    switch (A.m) {
      case 'patada': if (d.strong && d.locked) return no('Blindada: a patadas no cae.'); { const hit = (n) => W1(lead, '', n ? 0.75 : 0.3, (a) => { if (!op.shut) { this.boom(this.g.time, 0); return; } if (d.wedge) K.set(d, { w: 0 }); if (n === 0) this.say(lead, '¡A por ella!', 'breach', 0); g.doors.toggle(d, a, true); if (d.open) this.boom(this.g.time, 0); else if (n < 5) hit(n + 1); }, 0.75); hit(0); } return;
      case 'escopeta': { const m = carrier(L, 'escopeta'); if (!m) return no('Nadie lleva escopeta.'); if (d.strong) return no('Blindada: los cartuchos no le hacen nada.'); const gi = m.a.guns.findIndex((q) => q.w.pellets && q.ammo !== 'bean'); if (m.a.gi !== gi) m.a.switchGun(gi); const shot = (n) => W1(m, '', 0.7, (a) => { a.aim = Math.atan2(P.D.y - a.y, P.D.x - a.x); const G = a.gun, w = a.wall; a.wall = 0; G.cd = 0; const ok = G.reload < 0 && a.fire(0.01, 0.75, 1); a.wall = w; if (!ok) { if (G.mag + G.chamber === 0) a.startReload(); if (n < 8) { shot(n + 1); return; } } if (d.wedge) K.set(d, { w: 0 }); d.locked = false; delete d.lockHP; g.doors.touch(d); K.tell(d, { lk: 0 }); K.crash(d, a); this.say(m, '¡Abierta!', 'breach', 0); this.boom(this.g.time, 0); }, 0.95); shot(0); return; }
      case 'ariete': { const m = carrier(L, 'ram'); if (!m) return no('Nadie lleva el ariete.'); if (d.strong && d.locked) return no('Blindada: el ariete rebota.'); W1(m, 'ram', 0.95, (a) => { this.say(m, '¡Ariete!', 'breach', 0); K.act(`puerta:ariete:${id}`, a); this.boom(this.g.time, 0); }, 0.85); return; }
      case 'c2': { const m = carrier(L, 'c2'); if (!m) return no('Nadie lleva C2.'); W1(m, 'plant', 2.6, (a) => { K.act(`puerta:c2:${id}`, a); if (!d.charge) { no('No hay manera de ponerla.'); return; } this.cm = m; this.say(m, 'Carga puesta. Apartaos.', 'ready', 0); this.apart(); this.set('blow'); }, 0.75); return; }
      case 'lider': this.say(lead, 'Cuando abras, entramos.', 'ready', 0); this.run = { m: lead, g: '', d: 1e9, t0: this.g.time, done() {} }; this.set('lider'); return;
      default: if (d.locked) { if (A.ret && !d.strong) { this.start(Object.assign({}, A, { m: 'patada' }), t); return; } return no('Cerrada con llave. Hay que forzarla.'); } W1(lead, '', 0.25, (a) => { if (d.wedge) K.set(d, { w: 0 }); this.say(lead, '¡Abro!', 'breach', 0); g.doors.toggle(d, a, false); this.boom(this.g.time, 0); }, 0.85);
    }
  }
  apart() { const P = this.P, W = this.g.world; P.who.concat(P.rest || []).forEach((m, k) => { const j = this.jobs.get(m), s = P.pos[k] || P.pos[P.pos.length - 1]; if (!j) return; const lat = Math.sign((s[0] - P.D.x) * P.t[0] + (s[1] - P.D.y) * P.t[1]) || 1; let b = null; for (const u of [3.2, 2.7, 2.3]) for (const v of [0.7, 1.4, 2.2]) for (const e of [lat, -lat]) { const n = W.nearestNav(P.D.x - P.n[0] * v + P.t[0] * u * e, P.D.y - P.n[1] * v + P.t[1] * u * e, 0.5); if (n < 0) continue; const c = W.navXY(n); if (!W.los(m.a.x, m.a.y, 1, c[0], c[1], 1) || [...this.jobs.values()].some((q) => q !== j && dist(q.x, q.y, c[0], c[1]) < 0.7)) continue; const w = dist(c[0], c[1], m.a.x, m.a.y) - u; if (!b || w < b.w) b = { w, c }; } if (b) { j.x = b.c[0]; j.y = b.c[1]; } else { j.x = P.D.x - P.n[0] * 3; j.y = P.D.y - P.n[1] * 3; } j.face = P.face + Math.PI; j.sp = 3.4; }); }
  // asomarse por una puerta abierta: cruzando rápido, abriendo el ángulo despacio o con un vistazo desde el marco
  scan(o, t) {
    const P = this.P, op = this.op; if (op.shut) { this.say(P.who[0], 'Está cerrada.', 'ready', 0); return; } const m = P.who[0], S = o === 'rapido' ? [[-1, 1], [1, 1]] : o === 'vistazo' ? [[P.sd * 0.55, 0.8]] : [[-1, 1.25], [-0.6, 1.5], [0, 1.6], [0.6, 1.5], [1, 1.25]], W = this.g.world; if (P.sd > 0 && o !== 'vistazo') S.reverse(); if (P.sd < 0 && o !== 'vistazo') void 0; const pts = S.map(([u, r]) => { const n = W.nearestNav(P.D.x - P.n[0] * r + P.t[0] * u * 1.05, P.D.y - P.n[1] * r + P.t[1] * u * 1.05, 0.6); return n >= 0 ? W.navXY(n) : null; }).filter(Boolean); let i = 0; const seen = new Set();
    const step = () => { const p = pts[i++]; if (!p) { this.g.cmd.report(this, m, 1.5, seen); this.home(); return; } const j = this.jobs.get(m); j.x = p[0]; j.y = p[1]; j.sp = o === 'rapido' ? 3.6 : 1.9; j.face = Math.atan2(P.D.y + P.n[1] * 1.2 - p[1], P.D.x + P.n[0] * 1.2 - p[0]); this.run = { m, g: '', d: o === 'rapido' ? 0.05 : o === 'vistazo' ? 0.7 : 0.45, t0: this.g.time, x: p[0], y: p[1], done: (a) => { for (const q of this.g.cmd.seen(this, a.x, a.y, 1.5)) seen.add(q); step(); } }; this.set('do'); }; step(); void t;
  }
  think(m, t) { if (this.ph === 'lider') { if (!this.op.shut) { this.run = null; this.boom(t, 0); } else if (this.op.Q.length) { this.run = null; this.set('wait'); } } const q = super.think(m, t); if (['stack', 'wait', 'do', 'blow', 'gren', 'lider'].includes(this.ph)) { q.st = { stack: 'A la puerta', wait: 'En la puerta', do: this.run && this.run.m === m ? { mirror: 'Mirando por debajo', trap: 'Quitando la trampa', pick: 'Forzando la cerradura', wedge: 'Con la cuña', scan: 'Asomándose' }[this.A && this.A.k] || 'Abriendo' : 'En la puerta', blow: 'Apartándose', gren: 'En la puerta', lider: 'Espera a que abras' }[this.ph]; const j = this.jobs.get(m); if (j && this.run && this.run.m === m) q.face = j.face; } return q; }
}
// ---------------------------------------------------------------- el mando
export class Cmd {
  constructor(g) { this.g = g; g.cmd = this; this.pre = 'cmd'; this.Q = {}; this.T = new Map(); this.tk = 0; this.says = 0; g.events.on('floor', (a, d, lv, dy) => { const q = this.T.get(a); if (q && dy !== undefined) q.L.length = 0; }); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  acts() { return []; }
  // desde cualquier máquina
  ask(c, by) { const g = this.g; if (this.auth) return this.act('cmd:' + JSON.stringify(c), by); g.net.toHost({ t: 'opact', id: 'cmd:' + JSON.stringify(c), by: by.id }); return ''; }
  act(id, by) {
    const g = this.g; let c; try { c = JSON.parse(id.slice(4)); } catch (e) { return ''; } if (!c || typeof c.k !== 'string' || !by.alive || by.downed || by.k9 || !g.lead.can(by)) return ''; if (!TEAMS[c.tm]) c.tm = 'oro'; for (const k of ['x', 'y']) if (c[k] !== undefined && !Number.isFinite(c[k])) return '';
    if (c.k === 'go' || c.k === 'drop') { const K = c.tm === 'oro' ? ['oro', 'rojo', 'azul'] : [c.tm]; let n = 0; for (const k of K) { const q = this.Q[k]; if (!q) continue; delete this.Q[k]; n++; if (c.k === 'go') this.run(q, by); } return n ? '' : 'No hay ninguna orden esperando'; }
    const L = membersOf(g, c.tm); if (!L.length) return 'No queda nadie en pie en ese equipo'; for (const m of L) m.leaderA = by;
    if (c.q) { const k = Object.assign({}, c); delete k.q; if (c.tm === 'oro') this.Q = { oro: k }; else { delete this.Q.oro; this.Q[c.tm] = k; } if (c.k === 'clear' || c.k === 'open') { const J = this.onDoor(L, c); if (!J) this.run({ k: 'stack', tm: c.tm, x: c.x, y: c.y }, by, 1); } this.back(L, 'A tu señal.', 'ready'); return ''; }
    if (c.tm === 'oro') this.Q = {}; else delete this.Q[c.tm]; return this.run(c, by) || '';
  }
  back(L, t, s, w = 0.45) { const m = L[0]; this.g.later(w, () => m.a.alive && m.callout(t, s)); }
  // ¿están ya esos pegados a esa puerta?
  onDoor(L, c) { const P = passAt(this.g, c.x, c.y), J = L[0].order && L[0].order.op; return P && J && J.door && !J.end && J.D.x === P.D.x && J.D.y === P.D.y && !J.in && L.every((m) => m.order.op === J) && J.L.length === L.length ? J : null; }
  run(c, by, quiet) {
    const g = this.g, L = membersOf(g, c.tm), W = g.world; if (!L.length) return ''; const say = (t, s) => { if (!quiet) this.back(L, t, s); };
    if (['stack', 'clear', 'open', 'close', 'mirror', 'scan', 'trap', 'wedge', 'pick'].includes(c.k)) {
      const P = passAt(g, c.x, c.y); if (!P) return 'Señala una puerta'; let J = this.onDoor(L, c); if (J && c.k === 'stack' && (!c.o || c.o === 'auto' || J.side === c.o)) return ''; if (J && c.k === 'stack') J = null;
      if (!J) { const D = P.D, ref = by && dist(by.x, by.y, D.x, D.y) < 9 && g.floors.at(by.x, by.y) === g.floors.at(D.x, D.y) ? by : L[0].a; let e = (ref.x - D.x) * D.n[0] + (ref.y - D.y) * D.n[1] >= 0 ? 1 : -1; const r = P.R.at(ref.x, ref.y); if (r === D.a && D.a >= 0) e = -1; else if (r === D.b && D.b >= 0) e = 1; const from = e > 0 ? D.b : D.a, to = e > 0 ? D.a : D.b; J = new DoorOp(g, P, L, from, to, by, c.o && c.k === 'stack' ? { izq: 'izq', der: 'der', div: 'div' }[c.o] : undefined); }
      J.ret = !!c.ret; if (c.k !== 'stack') J.Q.push(c); say(c.k === 'stack' ? 'A la puerta.' : 'Recibido.', 'ack_move'); return '';
    }
    switch (c.k) {
      case 'fall': for (const m of L) { m.form = c.o; m.command('follow', by.x, by.y, by); m.fw = null; } say('Contigo.', 'ack_follow'); return '';
      case 'halt': for (const m of L) { m.was = m.order && !m.order.op ? m.order : null; m.order = { type: 'hold', x: m.a.x, y: m.a.y, dir: m.a.aim, halt: 1 }; m.cq = null; m.path = null; m.post = null; } say('Alto.', 'ack_hold'); return '';
      case 'resume': for (const m of L) { m.order = m.was && m.was.type === 'hold' ? Object.assign({}, m.was, { halt: 0 }) : { type: 'follow' }; m.was = null; m.path = null; } say('Seguimos.', 'ack_move'); return '';
      case 'move': { const S = this.spots(c.x, c.y, L.length, by); if (!S.length) return 'Ahí no se puede llegar'; new PostOp(g, this.sort(L, S), S, 'Moviéndose'); say('Vamos.', 'ack_move'); return ''; }
      case 'cover': { const S = [], J = []; for (const m of L) { let p = [m.a.x, m.a.y]; if (!W.los(p[0], p[1], 1.5, c.x, c.y, 1) || this.gate(...p)) { let b = null; for (let i = 0; i < 40; i++) { const an = i * 2.4, r = 0.7 + i * 0.13, n = W.nearestNav(m.a.x + Math.cos(an) * r, m.a.y + Math.sin(an) * r, 0.4); if (n < 0) continue; const q = W.navXY(n); if (!W.los(q[0], q[1], 1.5, c.x, c.y, 1) || !W.los(m.a.x, m.a.y, 1, q[0], q[1], 1) || this.gate(...q) || S.some((z) => dist(z[0], z[1], q[0], q[1]) < 0.9)) continue; const w = dist(q[0], q[1], m.a.x, m.a.y); if (!b || w < b.w) b = { w, q }; } if (b) p = b.q; } S.push([p[0], p[1], Math.atan2(c.y - p[1], c.x - p[0])]); J.push(m); } new PostOp(g, J, S, 'Cubriendo', 1); say('Cubierto.', 'ack_hold'); return ''; }
      case 'search': { const Q = this.area(c.x, c.y, c.o === 'sala'); if (!Q) return 'Señala una habitación'; new SearchOp(g, L, Q.R, Q.set); say('Registramos.', 'ack_move'); return ''; }
      case 'deploy': { const G9 = c.g === 'cs' ? 'cs' : 'stun', m = L.filter((q) => carrier([q], G9)).sort((p, q) => dist(p.a.x, p.a.y, c.x, c.y) - dist(q.a.x, q.a.y, c.x, c.y))[0]; if (!m) return G9 === 'cs' ? 'No les queda gas' : 'No les quedan aturdidoras'; const o = { x: c.x, y: c.y }; new OneOp(g, m, { o, r: 11, d: 0.9, st: G9 === 'cs' ? 'Gas' : 'Aturdidora', ok: () => true, can: (a) => !!a.act || g.explosives.lands(a, o.x, o.y, 'stun', 1.2), start: (a) => { if (G9 === 'stun') brace(g.squad.map((z) => z.a), g.time + 2.8); a.throwGrenade(o.x, o.y, G9); m.callout(G9 === 'cs' ? '¡Gas!' : '¡Aturdidora!', 'flash_out'); }, go: () => {} }); return ''; }
      case 'sala': return this.sala(c, by);
    }
    const o = g.actors.find((q) => q.id === c.id); if (!o || !o.alive) return ''; const by1 = (f) => L.filter((m) => !f || carrier([m], f)).sort((p, q) => dist(p.a.x, p.a.y, o.x, o.y) - dist(q.a.x, q.a.y, o.x, o.y))[0];
    switch (c.k) {
      case 'cuff': { const q = g.raid && g.raid.tasks().find((z) => z.o === o); if (!q) return 'Todavía no se ha entregado'; new OneOp(g, by1(), { o, r: 1.5, d: q.d, g: q.g, st: q.st, ok: q.ok, go: q.go }); say('Voy a por él.', 'ack_move'); return ''; }
      case 'taser': { const m = by1('taser'); if (!m) return 'Nadie lleva táser'; if (o.team !== 1) return 'Ya no opone resistencia'; new OneOp(g, m, { o, r: 4.8, d: 0.35, st: 'Táser', max: 12, ok: () => o.alive && o.team === 1 && !o.downed, go: (a) => { a.aim = Math.atan2(o.y - a.y, o.x - a.x); m.callout('¡Táser!', 'breach'); g.dkit.taser(a, a.aim); } }); return ''; }
      case 'pepper': { const m = by1('pimienta'); if (!m) return 'No les queda espray'; if (o.team !== 1) return 'Ya no opone resistencia'; new OneOp(g, m, { o, r: 2.4, d: 0.3, st: 'Espray', max: 12, ok: () => o.alive && o.team === 1 && !o.downed, go: (a) => { a.aim = Math.atan2(o.y - a.y, o.x - a.x); a.gesture?.('spray'); g.gas.spray(a, a.aim); } }); return ''; }
      case 'bean': { const m = by1('goma'); if (!m) return 'Nadie lleva bolas de goma'; if (o.team !== 1) return 'Ya no opone resistencia'; let n = 0; const J = { o, r: 9, d: 0.45, st: 'Bola de goma', max: 12, ok: () => o.alive && o.team === 1 && !o.downed, go: (a) => { const gi = a.guns.findIndex((q) => q.ammo === 'bean'); if (a.gi !== gi) a.switchGun(gi); a.aim = Math.atan2(o.y - a.y, o.x - a.x); const w = a.wall; a.wall = 0; a.gun.cd = 0; if (!a.gun.chamber && !a.gun.mag) a.startReload(); else if (a.fire(0.008, o.crouch ? 0.75 : 1.15, dist(a.x, a.y, o.x, o.y)) && !n++) m.callout('¡Bola de goma!', 'breach'); a.wall = w; } }; new OneOp(g, m, J); return ''; }
      case 'hit': { const m = by1(); if (o.team !== 1) return 'Ya no opone resistencia'; new OneOp(g, m, { o, r: 1.15, d: 0.3, st: 'Reduciendo', max: 10, ok: () => o.alive && o.team === 1 && !o.downed, start: (a) => a.startAct('kick', 0.5), go: (a) => { o.stunT = Math.max(o.stunT || 0, g.time + 2.6); o.stunK = 0.6; o.supp = 1; g.audio?.foley?.('kick', o.x, o.y, 0.6); g.raid && g.later(0.7, () => o.alive && o.ai && g.hostiles.includes(o.ai) && g.raid.press(o, a, 1)); } }); return ''; }
      case 'turn': case 'here': case 'me': case 'stay': case 'exit': return g.raid ? g.raid.tell1(c, o, by) : '';
    } return '';
  }
  // U: la habitación que se señala. Si es otra, por su puerta; si es donde ya estáis, se registra
  sala(c, by) {
    const g = this.g, L = membersOf(g, c.tm), P = passAt(g, c.x, c.y, 0.9); if (P) return this.run({ k: 'clear', tm: c.tm, x: P.D.x, y: P.D.y, m: P.leaf && !P.leaf.open && P.leaf.locked && P.leaf.kn ? 'patada' : 'abrir', ret: 1 }, by); const b = bidAt(g.world, c.x, c.y), R = b && roomsOf(g, b), to = R ? R.at(c.x, c.y) : -1; if (to < 0) return 'Señala una habitación o su puerta'; const here = R.at(by.x, by.y); if (here === to) return this.run({ k: 'search', tm: c.tm, x: c.x, y: c.y, o: 'sala' }, by);
    const D = R.rooms[to].doors.map((D) => ({ D, w: dist(D.x, D.y, by.x, by.y) + (D.a === here || D.b === here ? 0 : 8) })).sort((p, q) => p.w - q.w)[0]; void L; if (!D) return 'No veo por dónde entrar'; const d = D.D.d === null ? null : g.doors.get(D.D.d); return this.run({ k: 'clear', tm: c.tm, x: D.D.x, y: D.D.y, m: d && !d.open && d.locked && d.kn ? 'patada' : 'abrir', ret: 1 }, by);
  }
  // habitaciones que se registran: la señalada y las que dan a ella sin una puerta cerrada en medio
  area(x, y, one) { const g = this.g, b = bidAt(g.world, x, y), R = b && roomsOf(g, b), r = R ? R.at(x, y) : -1; if (r < 0) return null; const set = new Set([r]), Q = one ? [] : [r]; while (Q.length && set.size < 9) { const q = R.rooms[Q.shift()]; for (const D of q.doors) { const o = D.a === q.id ? D.b : D.a, d = D.d === null ? null : g.doors.get(D.d); if (o < 0 || set.has(o) || (d && !d.open) || dist(D.x, D.y, x, y) > 16) continue; set.add(o); Q.push(o); } } return { R, set }; }
  sort(L, S) { const F = L.slice(), out = []; for (const s of S) { if (!F.length) break; let i = 0; F.forEach((m, k) => { if (dist(m.a.x, m.a.y, s[0], s[1]) < dist(F[i].a.x, F[i].a.y, s[0], s[1])) i = k; }); out.push(F.splice(i, 1)[0]); } return out.concat(F); }
  // sitios alrededor de un punto, a la vista de él, sin tapar puertas y cada uno mirando a una
  spots(x, y, n, by) {
    const g = this.g, W = g.world, c = W.nearestNav(x, y, 1.5); if (c < 0) return []; const [cx, cy] = W.navXY(c), C = []; for (let i = 0; i < 60 && C.length < n; i++) { const an = i * 2.4, r = i ? 0.5 + i * 0.075 : 0, k = W.nearestNav(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 0.35); if (k < 0 || (i < 45 && !W.navLine(c, k))) continue; const p = W.navXY(k); if (!W.los(cx, cy, 0.7, p[0], p[1], 0.7) || C.some((q) => dist(q[0], q[1], p[0], p[1]) < 0.95) || (i < 45 && this.gate(...p))) continue; C.push(p); } if (!C.length) C.push([cx, cy]); const b = bidAt(W, cx, cy), R = b && roomsOf(g, b), q = R && R.rooms[R.at(cx, cy)], out = by ? Math.atan2(cy - by.y, cx - by.x) : 0;
    const Ds = q ? q.doors.filter((D) => W.losHard(cx, cy, 1.4, D.x, D.y, 1.4) || D.d !== null) : []; return C.map((p, i) => { const D = Ds.length ? Ds[i % Ds.length] : null; return [p[0], p[1], D ? Math.atan2(D.y - p[1], D.x - p[0]) : out + [0, 0.8, -0.8, Math.PI][i % 4]]; });
  }
  // ¿ese sitio tapa una puerta o un vano?
  gate(x, y, k = 0) { const g = this.g, W = g.world, b = bidAt(W, x, y); let L = []; if (b) { const R = roomsOf(g, b); if (R) L = R.doors; } else for (let i = 1; i < W.bld.length; i++) { const B = W.bld[i]; if (B && B.rects.some((q) => x > q[0] - 2 && x < q[2] + 2 && y > q[1] - 2 && y < q[3] + 2)) { const R = roomsOf(g, i); if (R) L = L.concat(R.doors); } } for (const D of L) { if (D.d === null && D.w > 2.6) continue; const u = Math.abs((x - D.x) * D.n[0] + (y - D.y) * D.n[1]), v = Math.abs((x - D.x) * D.n[1] + (y - D.y) * D.n[0]); if (u < 1.15 + k && v < D.w / 2 + 0.35) return D; } return null; }
  // ---------------------------------------------------------------- lo que se ve al otro lado
  seen(e, x, y, z) { const g = this.g, W = g.world, out = []; for (const o of near(g, x, y, 12)) { if (!o.alive || (o.team === 0 && !o.captive && !(o.sp && o.sp.civ)) || o.human || e.op.R.at(o.x, o.y) !== e.op.to) continue; if (W.los(x, y, z, o.x, o.y, 0.5)) out.push(o); } return out; }
  report(e, m, z, got) {
    const g = this.g, P = e.P, L = got ? [...got] : this.seen(e, P.D.x + P.n[0] * 0.45, P.D.y + P.n[1] * 0.45, z), arm = L.filter((o) => o.team === 1 && !o.downed && !o.bare9).length, n = L.length, N = (k) => ['nadie', 'uno', 'dos', 'tres', 'cuatro', 'cinco'][k] || k, d = e.op.leaf, trap = d && !d.open && d.trap && d.trap.known && !d.trap.off;
    e.say(m, `${n ? `Veo a ${N(n)}${arm ? (arm === n ? (n === 1 ? ', armado' : ', armados') : `, ${N(arm)} con arma`) : ', sin armas'}.` : 'No se ve a nadie.'}${trap ? ' La puerta tiene una trampa.' : ''}`, n ? 'contact' : 'ready', 0); const S = L.map((o) => [+o.x.toFixed(1), +o.y.toFixed(1), o.team === 1 && !o.downed && !o.bare9 ? 1 : 0]); this.spot(S); if (g.net && g.net.isHost && S.length) g.net.T.broadcast({ t: 'raid', k: 'ojo', L: S });
  }
  spot(S) { const t = this.g.time; this.eyes = (this.eyes || []).filter((q) => q.t > t).concat(S.map(([x, y, a]) => ({ x, y, a, t: t + 7 }))); }
  // ---------------------------------------------------------------- seguir al jefe
  update(dt) {
    if (!this.auth || (this.tk -= dt) > 0) return; this.tk = 0.1; const g = this.g, S = new Set(g.squad.filter((m) => m.a.alive && m.order && m.order.type === 'follow').map((m) => m.L)); for (const P of S) { let q = this.T.get(P); if (!q) this.T.set(P, (q = { L: [], still: 0, vx: 0, vy: 0 })); const e = q.L[q.L.length - 1]; if (!e || dist(e.x, e.y, P.x, P.y) > 0.35) { q.L.push({ x: P.x, y: P.y }); if (q.L.length > 90) q.L.shift(); } q.still = P.speed < 0.45 ? q.still + 0.1 : 0; }
    for (const P of this.T.keys()) if (!S.has(P)) this.T.delete(P);
  }
  // el punto del rastro que queda a s metros del jefe andando
  behind(P, s) { const q = this.T.get(P); let x = P.x, y = P.y; if (!q) return [x, y, 0]; for (let i = q.L.length - 1; i >= 0; i--) { const p = q.L[i], d = dist(x, y, p.x, p.y); if (d > 5) { x = p.x; y = p.y; continue; } if (d >= s) { const k = s / (d || 1); return [x + (p.x - x) * k, y + (p.y - y) * k, 0]; } s -= d; x = p.x; y = p.y; } return [x, y, s]; }
  // quién va delante de quién: por lo que le falta a cada uno para llegar al jefe
  line(P) { const t = this.g.time, q = this.T.get(P); if (!q) return []; if (q.lt > t - 0.8 && q.O && q.O.every((m) => m.a.alive && !m.a.downed && m.order.type === 'follow')) return q.O; q.lt = t; const pos = (m) => { let b = 0, bd = 1e9; q.L.forEach((p, i) => { const d = dist(p.x, p.y, m.a.x, m.a.y); if (d < bd - 0.05) { bd = d; b = i; } }); return -b + bd * 2; }; const L = this.g.squad.filter((m) => m.a.alive && !m.a.downed && m.order && m.order.type === 'follow' && m.L === P), old = q.O || []; return (q.O = L.map((m) => ({ m, v: pos(m) + (old.indexOf(m) + 1 || 5) * 0.8 + (m.role === 'medic' ? 1 : 0) })).sort((p, r) => p.v - r.v).map((z) => z.m)); }
  room(x, y) { const b = bidAt(this.g.world, x, y), R = b && roomsOf(this.g, b); return R ? [b, R.at(x, y)] : [0, -1]; }
  follow(m, t, eng) {
    const g = this.g, W = g.world, a = m.a, P = m.L, q = this.T.get(P), O = this.line(P), k = O.includes(m) ? O.indexOf(m) : O.length, v = P.speed || 0, d = dist(a.x, a.y, P.x, P.y), F = m.fw || (m.fw = {}); m.coverOK = false; if (m.order.fast && d < 3) m.order = { type: 'follow' };
    const go = (x, y, st, tol = 0.35) => { const e = dist(a.x, a.y, x, y); m.slotD = e; if (e <= tol) { m.path = null; m.state = eng ? 'combat' : 'follow'; m.status = st; return true; } m.state = d > 7 ? 'reposition' : 'follow'; m.status = d > 7 ? 'Alcanzándote' : st; const p = m.path && m.path[m.path.length - 1]; if (!p || dist(p[0], p[1], x, y) > 0.45 || (m.repathT || 0) <= t) { m.goto(x, y); m.repathT = t + (d > 7 ? 1 : 0.55); } return false; };
    // le estorba: viene hacia él, o lo tiene delante del cañón o de la puerta que va a cruzar
    if (d < 3.1 && g.floors.at(a.x, a.y) === g.floors.at(P.x, P.y)) { const mv = v > 0.5, ux = mv ? P.vx / v : Math.cos(P.aim), uy = mv ? P.vy / v : Math.sin(P.aim), rx = a.x - P.x, ry = a.y - P.y, al = rx * ux + ry * uy, pe = -rx * uy + ry * ux; if (al > 0.05 && Math.abs(pe) < 0.72 && al < (mv ? 2.8 : 1.5) && (!F.y || t > F.y.t)) { let b = null; for (let i = 0; i < 26; i++) { const an = i * 2.4, r = 0.6 + i * 0.1, n = W.nearestNav(a.x + Math.cos(an) * r, a.y + Math.sin(an) * r, 0.3); if (n < 0) continue; const [x, y] = W.navXY(n), X = x - P.x, Y = y - P.y, A = X * ux + Y * uy, E = Math.abs(-X * uy + Y * ux); if ((A > -0.3 && E < 0.78) || !W.los(a.x, a.y, 0.7, x, y, 0.7)) continue; const w = dist(x, y, a.x, a.y) + (A > 0 ? 0.5 : 0) + (this.gate(x, y) ? 1.5 : 0) + (near(g, x, y, 0.6).some((o) => o !== a && o.alive && dist(o.x, o.y, x, y) < 0.55) ? 2 : 0); if (!b || w < b.w) b = { w, x, y }; } if (!b && mv) { const n = W.nearestNav(a.x + ux * 1.6, a.y + uy * 1.6, 0.8); if (n >= 0) { const [x, y] = W.navXY(n); b = { x, y }; } } F.y = b ? { x: b.x, y: b.y, t: t + 1.1 } : { no: 1, t: t + 0.4 }; F.s = null; } }
    if (F.y && !F.y.no && t < F.y.t) { m.post = null; m.slotD = 3; go(F.y.x, F.y.y, 'Te deja paso', 0.2); m.slotD = 3; return; }
    const still = q && q.still > 0.7, [hb] = this.room(P.x, P.y); if (F.s && (dist(P.x, P.y, F.s.px, F.s.py) > 1.7 || t - F.s.t > 25)) F.s = null;
    if (!still && !F.s) { m.post = null; const s = 1.2 + k * 0.9 - Math.min(0.5, v * 0.16); let [x, y] = this.behind(P, s); const f = m.form, w = [[0, 0.6], [0, -0.6], [0.95, 0.6], [0.95, -0.6]][k % 4]; // en campo abierto, la formación; por pasillos y puertas, siempre en fila
      if (f && f !== 'fila') { const mv = v > 0.5 ? Math.atan2(P.vy, P.vx) : P.aim, o = f === 'doble' ? [-1.15 - w[0], w[1]] : f === 'rombo' ? [[1.4, 0], [0, 1.3], [0, -1.3], [-1.5, 0]][k % 4] : [[-0.9, 0.95], [-0.9, -0.95], [-1.8, 1.9], [-1.8, -1.9]][k % 4], c = Math.cos(mv), z = Math.sin(mv), X = P.x + o[0] * c - o[1] * z, Y = P.y + o[0] * z + o[1] * c, n = W.navCell(X, Y); if (W.nav[n] && W.los(P.x, P.y, 0.7, X, Y, 0.7) && !this.gate(X, Y) && !this.gate(P.x, P.y)) { x = X; y = Y; } }
      if (d < s * 0.8 && d > 0.9 && v < 0.5) { m.path = null; m.state = 'follow'; m.status = 'Siguiendo'; m.slotD = 0; return; } const n = W.nearestNav(x, y, 0.8); if (n >= 0) [x, y] = W.navXY(n); go(x, y, 'Siguiendo', v > 0.5 ? 0.3 : 0.6); return; }
    if (!F.s) F.s = this.settle(m, P, k, O, hb, t); const S = F.s; m.post = { x: S.x, y: S.y, dir: S.dir, ok: 0, low: false, px: P.x, py: P.y, bid: hb }; if (go(S.x, S.y, 'Cubriendo', 0.3)) m.post.ok = 1;
  }
  // el jefe se ha parado: a un lado, detrás de él, donde él ya ha estado, sin taparle la vista ni ninguna puerta
  settle(m, P, k, O, hb, t) {
    const g = this.g, W = g.world, a = m.a, [bx, by] = this.behind(P, 1.2 + k * 0.8), R = hb && roomsOf(g, hb), pr = R ? R.at(P.x, P.y) : -1, others = O.filter((o) => o !== m).map((o) => (o.fw && o.fw.s ? [o.fw.s.x, o.fw.s.y] : [o.a.x, o.a.y])), been = new Set(), pc = W.nearestNav(P.x, P.y, 1), bc = W.nearestNav(bx, by, 1); if (R) { been.add(pr); for (const q of (this.T.get(P) || { L: [] }).L) been.add(R.at(q.x, q.y)); } let b = null;
    for (let i = 0; i < 90; i++) { const an = i * 2.4, r = i * 0.048, c = i % 2 ? [P.x, P.y] : [bx, by], n = W.nearestNav(c[0] + Math.cos(an) * r, c[1] + Math.sin(an) * r, 0.3); if (n < 0) continue; const [x, y] = W.navXY(n), d = dist(x, y, P.x, P.y), f = Math.abs(angDiff(Math.atan2(y - P.y, x - P.x), P.aim)); if (R) { const z = R.at(x, y); if (!been.has(z)) continue; } else if (bidAt(W, x, y)) continue; if (!W.los(P.x, P.y, 1, x, y, 1) && !W.los(bx, by, 1, x, y, 1)) continue;
      let q = (W.navLine(pc, n) || W.navLine(bc, n) ? 0 : -3) - Math.abs(d - (1.3 + k * 0.45)) * 0.9 - dist(x, y, a.x, a.y) * 0.22; if (d < 0.85) q -= 5; if (f < 1.1) q -= 5 - f * 2; else if (f < 1.6) q -= 0.8; if (this.gate(x, y)) q -= 14; for (const [u, w] of others) { const e = dist(x, y, u, w); if (e < 0.95) q -= (0.95 - e) * 9; } if (!W.los(x, y, 1.2, x + 0.6, y, 1.2) || !W.los(x, y, 1.2, x - 0.6, y, 1.2) || !W.los(x, y, 1.2, x, y + 0.6, 1.2) || !W.los(x, y, 1.2, x, y - 0.6, 1.2)) q += 0.7; if (!b || q > b.q) b = { q, x, y }; }
    if (!b) b = { x: a.x, y: a.y }; let dir = Math.atan2(b.y - P.y, b.x - P.x); if (R && pr >= 0) { const rr = R.at(b.x, b.y), Ds = ((R.rooms[rr] || {}).doors || []).filter((D) => W.losHard(b.x, b.y, 1.4, D.x, D.y, 1.4)).sort((p, q) => Math.abs(angDiff(Math.atan2(q.y - b.y, q.x - b.x), P.aim)) - Math.abs(angDiff(Math.atan2(p.y - b.y, p.x - b.x), P.aim))); if (Ds.length) { const D = Ds[k % Ds.length]; dir = Math.atan2(D.y - b.y, D.x - b.x); } } return { x: b.x, y: b.y, dir, px: P.x, py: P.y, t };
  }
  // ¿está en su misma habitación, o en la del jefe?
  same(m, o) { const r = this.room(o.x, o.y), e = (p) => { const q = this.room(p.x, p.y); return q[0] === r[0] && q[1] === r[1]; }; return e(m.a) || (r[1] >= 0 && e(m.L)); }
  // ¿vale ese sitio para ponerse a cubierto siguiendo al jefe? Donde alguien del equipo ya ha estado
  ok(x, y, m) { const r = this.room(x, y), P = m.L; return [[P.x, P.y], [m.a.x, m.a.y]].some((p) => { const q = this.room(...p); return q[0] === r[0] && q[1] === r[1]; }) && !this.gate(x, y); }
  // lo que enseña el menú: qué hace cada equipo y qué tiene en espera
  view() { const g = this.g, o = {}; for (const k of ['oro', 'rojo', 'azul']) { const L = membersOf(g, k), q = this.Q[k], J = L[0] && L[0].order && L[0].order.op; o[k] = { n: L.length, q: q ? orderName(q) : undefined, at: k !== 'oro' && J && J.door && !J.in ? [+J.D.x.toFixed(1), +J.D.y.toFixed(1)] : undefined, h: L.length && L.every((m) => m.order && m.order.halt) ? 1 : undefined }; } return o; }
}
void RG;
