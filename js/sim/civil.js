// Civiles: gente que vive en las casas de los pueblos. De día hacen su vida (están en casa, salen a la puerta, van a ver a un vecino o al
// puesto, charlan en corro) y de noche casi todos duermen. No combaten y no son del bando de nadie.
//   miedo: un tiro lejano hace que recojan y vuelvan a casa; uno cercano, que corran al sitio cerrado más a mano; si las balas les pasan
//     rozando, se tiran al suelo hasta que afloja. Dentro se meten en la habitación más resguardada. No salen hasta que lleva un buen rato en calma, y
//     primero se asoma uno a la puerta
//   soldados: si les apuntan levantan las manos; si entran en su casa se quedan quietos y agachados con las manos a la vista
//   trato: cada pueblo tiene una opinión de nosotros. Con buen trato cuentan lo que han visto (gente armada, minas); con malo callan o avisan a la milicia
// El anfitrión los simula; en un invitado son marionetas como las demás.
import { AI, Squad, pathsLeft } from './ai.js';
import { Actor } from './actors.js';
import { roomsOf, bestCell, bidAt } from './rooms.js';
import { clamp, dist, angDiff, srnd as rnd, S as RG, RNG } from '../core/util.js';
import { near } from './spatial.js';
import { backSpot } from './spots.js';
const NEARH = 92, FAR = 138, MAX = 22, MIL = /Cuartel|Guardia|Garita|Nave|Forjado|Marquesina/;
const MALE = ['Yusuf', 'Karim', 'Tarek', 'Hassan', 'Idris', 'Samir', 'Nabil', 'Omar', 'Farid', 'Jalal', 'Rashid', 'Anwar', 'Salim', 'Bilal'], FEMALE = ['Amina', 'Layla', 'Samira', 'Nadia', 'Yasmin', 'Huda', 'Rania', 'Salma', 'Farah', 'Zahra', 'Dalia', 'Mariam', 'Leila', 'Noor'];
const DIR = ['al este', 'al sureste', 'al sur', 'al suroeste', 'al oeste', 'al noroeste', 'al norte', 'al noreste'], dirOf = (dx, dy) => DIR[((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8];
export const civName = (a) => (a.kit.woman ? FEMALE : MALE)[(a.id * 7) % 14];

export class CivilAI extends AI {
  constructor(g, a, h, sq) { super(g, a, { dir: a.aim, st: 'idle', wpn: '' }, sq); this.h = h; this.civ = true; this.fear = 0; this.bad = -999; this.pinT = -9; this.todo = null; this.role = 'civil'; this.brave = rnd(0.7, 1.35); this.state = 'life'; this.calm = rnd(45, 95); this.gazeT = 0; }
  get P() { return null; }
  set(st) { if (this.state === st) return; this.state = st; this.stateT = 0; this.path = null; if (st !== 'life') { this.todo = null; const A = this.a.act; if (A) this.a.act = null; } }
  receive() {} enterCombat() {} grenadeAlert() { this.scare(1, null, true); } shelled(x, y) { this.scare(1, { x, y }); } onNearMiss(b, d) { this.scare(d < 3 ? 1 : 0.8, b.owner, d < 3.5); }
  onHit(res, by) { this.scare(1, by, true); this.a.health.bleeds.length && this.cry('pain'); }
  cry(k) { const t = this.g.time; if (t - (this.cryT ?? -9) < 3.5) return; this.cryT = t; this.g.audio?.speak('qaliri', k, this.a.x, this.a.y, (this.a.id * 3) % 8); }
  // un susto. f: cuánto (0 a 1) · o: de dónde viene · pin: las balas le pasan al lado
  scare(f, o, pin) { const a = this.a, t = this.g.time; if (!a.alive) return; f = clamp(f / this.brave, 0, 1); this.bad = t; if (o && Number.isFinite(o.x)) this.src = { x: o.x, y: o.y, t }; if (pin) this.pinT = t; if (f > this.fear) this.fear = f; if (a.downed) return; const inn = a.indoor;
    if (pin && !inn) { if (this.state !== 'down') { this.set('down'); this.cry('flee'); } this.downT = t + rnd(1.4, 3.6); return; }
    if (this.state === 'down') return; if (f >= 0.4) { if (this.state !== 'hide' && this.state !== 'flee') { this.set(inn ? 'hide' : 'flee'); this.spot = null; if (RG.next() < 0.5) this.cry('flee'); } else if (this.state === 'hide' && this.light && f > 0.6) { this.light = 0; this.spot = null; this.path = null; } } else if (this.state === 'life' || this.state === 'peek') { if (inn) { this.set('hide'); this.light = 1; this.spot = null; } else this.set('home'); } }
  hear(x, y, r, type, src) { const a = this.a; if (!a.alive || r < 40 || (type !== 'shot' && type !== 'impact')) return; const d = dist(a.x, a.y, x, y); if (d > r * 1.05) return; this.scare(clamp(1.12 - d / 105, 0.12, 1) * (r > 200 ? 1.15 : 1), { x, y }); }
  // ---------------------------------------------------------------- cada paso
  update(dt) {
    const a = this.a, g = this.g; if (!a.alive) return; a.health.update(dt, a.speed > 2 ? 1.2 : 0.9); if (a.health.dead) { a.die(a.lastHitFrom ? Math.atan2(a.y - a.lastHitFrom[1], a.x - a.lastHitFrom[0]) : a.aim, a.lastBy || null); return; }
    if (!a.downed && (a.health.blood < 3500 || a.health.legFactor() < 0.6 || a.health.p.thorax < 24)) { a.downed = true; a.crouch = true; this.state = 'hurt'; this.path = null; a.act = null; } else if (a.downed && this.state === 'hurt' && a.health.blood > 3500 && !a.health.bleeds.some((b) => b.heavy) && a.health.legFactor() > 0.5 && a.health.p.thorax > 20) a.downed = false; if (this.state === 'hurt' && !a.downed) { this.state = 'hide'; this.spot = null; }
    this.stateT += dt; this.fear = Math.max(0, this.fear - dt * 0.012); a.supp = 0; a.updateAct(dt); this.thinkT -= dt; if (this.thinkT <= 0) { this.thinkT = rnd(0.18, 0.26); this.think(); } if (a.downed) { a.move(dt, 0, 0); if (RG.next() < dt * 0.12) this.cry('pain'); return; } this.act(dt);
  }
  run() { return this.state === 'flee' || (this.state === 'aside' && this.fast); }
  act(dt) {
    const a = this.a, st = this.state, W = this.g.world; if (st === 'down' || st === 'hands') { a.sprint = false; a.move(dt, 0, 0, 10, 16); if (this.look !== undefined) this.aimTurn(dt, this.look, true); a.crouch = st === 'down' || !!this.low; return; }
    const sp = st === 'flee' ? 4.3 : st === 'aside' ? (this.fast ? 4 : 1.7) : st === 'home' ? 2.2 : st === 'hide' ? 2.6 : st === 'peek' ? 0.9 : this.todo && this.todo.sp ? this.todo.sp : 1.15, had = this.path, T = this.todo, sx = T && T.x !== undefined ? T.x - a.x : 0, sy = sx || T && T.y !== undefined ? T.y - a.y : 0, sd = Math.hypot(sx, sy), fit = st === 'life' && !had && T && (T.near || T.mate) && sd > 0.06 && sd < 0.9, f = fit ? (a.sprint = false, a.move(dt, sx / sd * Math.min(0.6, sd * 4), sy / sd * Math.min(0.6, sd * 4), 8, 12), null) : this.followPath(dt, sp * (a.kit.old ? 0.75 : 1)); a.crouch = !this.path && st === 'hide' && !this.light;
    if (f !== null) this.aimTurn(dt, f, true); else if (this.look !== undefined) this.aimTurn(dt, this.look, false);
    // cierra la puerta de su casa al pasar
    if (had && this.back && !this.back.busy && dist(a.x, a.y, this.back.cx, this.back.cy) > 1.1) { const d = this.back; this.back = null; if (d.open && !near(this.g, d.cx, d.cy, 2.2).some((o) => o !== a && o.alive && dist(o.x, o.y, d.cx, d.cy) < 2.2)) this.g.doors.toggle(d, a); } const d = this.g.doors.nearest(a.x, a.y, 0.7); if (d && d.open && d.kind === 'door' && had && st !== 'flee') this.back = d;
  }
  go(x, y) { return pathsLeft() > 1 && this.goto(x, y, 30000); }
  // ---------------------------------------------------------------- decidir
  think() {
    const a = this.a, g = this.g, t = g.time, C = g.civil; if (a.downed) return; if (this.soldiers(t)) return; if (this.traffic(t)) return; const quiet = t - this.bad > this.calm;
    switch (this.state) {
      case 'life': this.live(t); break;
      case 'aside': if (!this.path || this.stateT > 4) this.set('life'); break;
      case 'down': if (!a.act) a.startAct('cower', 99, { loop: true }); this.look = this.src ? Math.atan2(a.y - this.src.y, a.x - this.src.x) : a.aim; if (t > this.downT && t - this.pinT > 1.2) { a.act = null; this.set(a.indoor ? 'hide' : 'flee'); this.spot = null; } break;
      case 'hands': if (t > this.handT) { a.act = null; this.low = 0; this.set(this.fear > 0.3 ? (a.indoor ? 'hide' : 'home') : 'life'); } break;
      case 'home': { const D = this.h.door; if (a.indoor && bidAt(g.world, a.x, a.y) === this.h.bid) { this.set('hide'); this.light = 1; this.spot = null; break; } if (!this.path) { const c = this.h.cell(); if (!this.go(c[0], c[1]) && this.stateT > 8) this.set('flee'); } break; }
      case 'flee': if (!a.act && !a.indoor) a.startAct('runcover', 99, { loop: true }); if (a.indoor && this.stateT > 0.4) { this.set('hide'); this.light = 0; this.spot = null; break; } if (!this.path && pathsLeft() > 1) { const p = this.shelter(); if (!p || !this.go(p[0], p[1])) { if (this.stateT > 6) { this.set('down'); this.downT = t + 4; } } } break;
      case 'hide': { if (!this.spot && pathsLeft() > 1) { this.spot = this.safeCell(); if (this.spot && dist(a.x, a.y, this.spot[0], this.spot[1]) > 0.6) this.go(this.spot[0], this.spot[1]); } if (!this.path && !this.light && !a.act) a.startAct('cower', 99, { loop: true }); if (this.light && !this.path && a.act && a.act.type === 'cower') a.act = null; this.look = this.spot ? this.spot[2] : a.aim; if (!a.indoor && this.stateT > 6) { this.set('flee'); break; }
        if (quiet && this.stateT > 10) { const o = this.h.L.find((q) => q !== this && q.state === 'peek'); a.act = null; this.fear = 0; if (o) { this.bad = t - this.calm + 12; break; } this.set(C.out && bidAt(g.world, a.x, a.y) === this.h.bid && this.h.door ? 'peek' : 'life'); } break; }
      case 'peek': { const D = this.h.door; if (!D) { this.set('life'); break; } const n = [D.n[0] * D.e, D.n[1] * D.e]; if (!this.path && this.stateT < 1) { if (!this.go(D.x + n[0] * 0.7, D.y + n[1] * 0.7)) this.set('life'); } else if (!this.path) { const d = D.d !== null && g.doors.get(D.d); if (d && !d.open && !d.busy) g.doors.toggle(d, a); this.look = Math.atan2(-n[1], -n[0]) + Math.sin(t * 0.9) * 0.9; if (this.stateT > 9) { for (const q of this.h.L) if (q.state === 'hide') q.bad = Math.min(q.bad, t - q.calm - 1); this.set('life'); } } break; }
    }
  }
  // gente armada cerca: que le apunten, que entren en su casa o solo que pasen
  soldiers(t) {
    const a = this.a, g = this.g, W = g.world; if (this.state === 'down' || this.state === 'flee') return false; let h = null, inn = null, pass = null; for (const o of near(g, a.x, a.y, 17)) { if (o.team > 1 || !o.alive || o.downed || o.captive || o.veh) continue; const d = dist(o.x, o.y, a.x, a.y); if (d > 17 || !W.los(o.x, o.y, 1.5, a.x, a.y, a.crouch ? 0.8 : 1.3)) continue; const off = Math.abs(angDiff(Math.atan2(a.y - o.y, a.x - o.x), o.aim)); if (off < 0.05 + 0.5 / Math.max(2, d) && !o.sprint && !o.low && (o.ads || d < 6)) { if (!h || d < h.d) h = { o, d }; } if (a.indoor && d < 7 && o.indoor && !(o.team === 1 && o.low) && o !== this.used) inn = o; if (d < 9 && (!pass || d < pass.d)) pass = { o, d }; }
    if (h) { this.aimT = (this.aimT || 0) + 0.22; } else this.aimT = Math.max(0, (this.aimT || 0) - 0.22); const who = this.aimT > 0.35 && h ? h.o : inn; if (who) { if (this.state !== 'hands') { this.set('hands'); if (who.team === 0 && RG.next() < 0.6) this.cry('pain'); } this.low = inn && !(h && h.d < 3 && this.low === 0) ? 1 : this.low || 0; if (!a.act || a.act.type !== 'hands') a.startAct('hands', 99, { loop: true }); this.look = Math.atan2(who.y - a.y, who.x - a.x); this.handT = t + rnd(2.5, 5); if (inn && who === inn) { this.innT = this.innT || t; if (t - this.innT > 16) { this.used = inn; this.innT = 0; } } return true; } this.innT = 0; // al rato, si no pasa nada, se acostumbran a que esté ahí
    if (this.state === 'hands') return false; if (pass && this.state === 'life') { this.gaze = pass.o; this.gazeT = t + 2; if (pass.o.team === 0) g.civil.met(this, pass.o, t); } return false;
  }
  // un vehículo que viene hacia él: se aparta
  traffic(t) {
    const a = this.a, g = this.g; if (a.indoor || this.state === 'aside' || !g.vehicles.list.length) return false; for (const v of g.vehicles.list) { if (v.asleep || v.speed < 1.8) continue; const dx = a.x - v.x, dy = a.y - v.y, d = Math.hypot(dx, dy); if (d > 7 + v.speed * 2.2) continue; const c = v.vx / v.speed, s = v.vy / v.speed, al = dx * c + dy * s, la = -dx * s + dy * c; if (al < 0 || Math.abs(la) > 2.6) continue; const sd = la >= 0 ? 1 : -1; for (const [k, r] of [[sd, 3.6], [-sd, 3.6], [sd, 2.4]]) { const n = g.world.nearestNav(a.x - s * k * r, a.y + c * k * r, 3); if (n < 0) continue; const [x, y] = g.world.navXY(n); if (Math.abs(-(x - v.x) * s + (y - v.y) * c) < 1.9 || !this.goto(x, y)) continue; const p = this.path; this.set('aside'); this.path = p; this.fast = al / v.speed < 2.5; return true; } } return false;
  }
  // a dónde correr: su casa si está cerca; si no, la puerta más próxima que no obligue a ir hacia los tiros
  shelter() { const a = this.a, C = this.g.civil, S = this.src; let b = null; for (const h of C.houses.values()) { if (!h.door || !h.on) continue; const d = dist(a.x, a.y, h.door.x, h.door.y); if (d > 70) continue; let s = d + (h === this.h ? -12 : 0); if (S) { const aw = Math.abs(angDiff(Math.atan2(h.door.y - a.y, h.door.x - a.x), Math.atan2(a.y - S.y, a.x - S.x))); s += (aw > 2 ? 22 : aw > 1.3 ? 8 : 0) * clamp(d / 14, 0, 1); if (dist(S.x, S.y, h.door.x, h.door.y) < 12) s += 25; } if (!b || s < b.s) b = { s, h }; } return b ? b.h.cell() : null; }
  // el rincón más resguardado: sin línea a la calle, lejos de las puertas de fuera y sin encimarse
  safeCell() {
    const a = this.a, g = this.g, W = g.world, b = bidAt(W, a.x, a.y), R = b && roomsOf(g, b); if (!R || !R.in.length) return null; const ext = R.doors.filter((d) => d.a < 0 || d.b < 0), here = R.at(a.x, a.y); let best = null; for (let k = 0; k < 26; k++) { const r = R.in[RG.int(0, R.in.length - 1)], c = r.c[RG.int(0, r.c.length - 1)]; if (!W.nav[W.navCell(c[0], c[1])]) continue; let ex = 0; for (let q = 0; q < 8; q++) { const an = q * 0.785, x = c[0] + Math.cos(an) * 11, y = c[1] + Math.sin(an) * 11; if (W.losHard(c[0], c[1], 1, x, y, 1.2)) ex++; } let s = -ex * 1.4 + (r.id === here ? 0.8 : 0) - dist(a.x, a.y, c[0], c[1]) * 0.05; for (const d of ext) s -= Math.max(0, 3 - dist(c[0], c[1], d.x, d.y)) * 0.8; for (const o of near(g, c[0], c[1], 3)) if (o !== a && o.alive) { const d = dist(o.x, o.y, c[0], c[1]); if (d < 0.7) s -= 5; else if (o.team === 2 && d < 2.5) s += 0.7; } if (!best || s > best.s) { const E = ext[0]; best = { s, c: [c[0], c[1], E ? Math.atan2(c[1] - E.y, c[0] - E.x) + 3.14 : 0] }; } } return best && best.c;
  }
  // ---------------------------------------------------------------- la vida de todos los días
  live(t) {
    const a = this.a, T = this.todo; if (this.gazeT > t && this.gaze && !this.path) this.look = Math.atan2(this.gaze.y - a.y, this.gaze.x - a.x);
    if (T) { if (this.path) return; if (!T.at) { if (T.x !== undefined && dist(a.x, a.y, T.x, T.y) > 1) { if ((T.try = (T.try || 0) + 1) > 6 || (!this.go(T.x, T.y) && T.try > 5)) this.todo = null; return; } T.at = t; T.end = t + T.dur; if (T.act) a.startAct(T.act, 99, { loop: false, cycle: T.cyc || 3 }); if (T.look !== undefined) this.look = T.look; }
      if (T.mate) { const m = T.mate; if (m.state !== 'life' || !m.a.alive || (m.todo && m.todo.mate !== this)) { this.end(); return; } if (dist(a.x, a.y, m.a.x, m.a.y) < 2.4) { this.look = Math.atan2(m.a.y - a.y, m.a.x - a.x); if (m.todo && m.todo.at && (this.sayT ?? 0) < t) { this.sayT = t + rnd(3.5, 8); m.sayT = Math.max(m.sayT ?? 0, t + rnd(1.6, 3)); this.g.audio?.speak('qaliri', 'chat', a.x, a.y, (a.id * 3) % 8); } } else if (t - T.at > 12) { this.end(); return; } } else if (T.turn && RG.next() < 0.08) this.look = (T.look ?? a.aim) + rnd(-0.9, 0.9);
      if (t > T.end) this.end(); return; }
    // un vecino muerto cerca, y ya no se oye nada: va a su lado
    if (!this.grief) { const q = this.g.civil.graves.find((q) => q.n < 2 && t - q.t > 20 && t - q.t < 900 && dist(q.x, q.y, a.x, a.y) < 34); if (q && !this.path) { this.grief = 1; q.n++; const an = q.n * 2.6 + a.id, n = this.g.world.nearestNav(q.x + Math.cos(an) * 0.8, q.y + Math.sin(an) * 0.8, 3); if (n >= 0) { const [x, y] = this.g.world.navXY(n); if (a.act) a.act = null; this.todo = { x, y, dur: rnd(28, 55), act: 'mourn', look: Math.atan2(q.y - y, q.x - x), sp: 2.2 }; return; } } }
    if ((this.nextT ?? 0) > t) return; this.nextT = t + rnd(0.6, 2.5); this.todo = this.g.civil.plan(this, t);
  }
  end() { this.todo = null; this.a.act = null; this.nextT = this.g.time + rnd(1, 6); }
}

class House {
  constructor(C, bid, R, k) { this.C = C; this.bid = bid; this.k = k; this.L = []; this.on = true; this.R = R; const E = R.doors.filter((d) => (d.a < 0) !== (d.b < 0) && d.w < 2.2), D = E.sort((p, q) => R.rooms[Math.max(q.a, q.b)].area - R.rooms[Math.max(p.a, p.b)].area)[0]; this.door = D ? Object.assign({}, D, { e: D.a < 0 ? 1 : -1 }) : null; const r = new RNG((C.g.seed ^ Math.imul(k, 2654435761)) >>> 0), A = R.in.reduce((s, q) => s + q.area, 0); this.n = r.chance(0.24) ? 0 : A < 26 ? r.int(1, 2) : A < 60 ? r.int(1, 3) : r.int(2, 4); this.x = (R.x0 + R.x1) / 2; this.y = (R.y0 + R.y1) / 2; this.dead = 0; }
  cell() { const L = this.R.in, W = this.C.g.world; for (let k = 0; k < 20; k++) { const r = L[RG.int(0, L.length - 1)], c = r.c[RG.int(0, r.c.length - 1)]; if (W.nav[W.navCell(c[0], c[1])]) return c; } return [this.x, this.y]; }
  front(r = 1.6, s = 0) { const D = this.door; return [D.x - D.n[0] * D.e * r - D.n[1] * s, D.y - D.n[1] * D.e * r + D.n[0] * s]; }
}
// quién vive dónde, cuándo entran en detalle, qué opina cada pueblo y qué se cuenta
export class Civil {
  constructor(g) { this.g = g; g.civil = this; g.civs = []; this.houses = new Map(); this.memo = new Map(); this.t = 0; this.killed = [0, 0]; this.sq = new Squad(g, 'Civiles'); this.mood0 = new Map(); this.told = new Set(); this.graves = []; this.tipT = -99; this.out = !g.night; this.sites = g.terr ? g.terr.sites.filter((s) => !s.inst && (s.kind === 'town' || s.kind === 'village')) : null; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  siteAt(x, y) { if (!this.sites) return { id: 0 }; return this.sites.find((s) => x > s.r[0] && x < s.r[2] && y > s.r[1] && y < s.r[3]) || null; }
  // opinión que tiene de nosotros un pueblo (0 mala, 1 buena). En campaña se guarda con la guerra
  moods() { const w = this.g.war; return w ? w.mood || (w.mood = {}) : this.loc || (this.loc = {}); }
  mood(id) { const M = this.moods(); if (M[id] === undefined) { const r = new RNG((this.g.seed ^ Math.imul(id + 3, 40503)) >>> 0); M[id] = +r.range(0.4, 0.68).toFixed(2); } return M[id]; }
  shift(id, k) { const M = this.moods(); M[id] = +clamp(this.mood(id) + k, 0, 1).toFixed(3); }
  // ---------------------------------------------------------------- entrar y salir de detalle
  update(dt) {
    if (!this.auth || this.off) return; this.t -= dt; if (this.t > 0) return; this.t = 0.7; const g = this.g, W = g.world, H = g.humans.filter((h) => h.alive && !h.gone); if (!H.length) return; const dh = (x, y) => H.reduce((d, h) => Math.min(d, dist(h.x, h.y, x, y)), 1e9), first = !this.begun; this.begun = 1;
    for (const c of g.civs.slice()) { const a = c.a; if (c.zeus && a.alive) continue; if (a.alive ? dh(a.x, a.y) > FAR && !a._vis : dh(a.x, a.y) > FAR + 12) this.leave(c); }
    if ((this.scan = (this.scan || 0) - 1) < 0 || first) { this.scan = 3; this.look(dh); }
    let n = g.civs.reduce((s, c) => s + (c.a.alive ? 1 : 0), 0), did = 0; const L = [...this.houses.values()].filter((h) => h.on && !h.in && h.n - h.dead > 0).map((h) => [dh(h.x, h.y), h]).filter((q) => q[0] < NEARH && (first || q[0] > 14)).sort((p, q) => p[0] - q[0]); for (const [, h] of L) { if (n >= MAX || (!first && did > 1)) break; const k = Math.min(h.n - h.dead, MAX - n); if (this.enter(h, k, H, first)) { n += k; did++; } }
    if (first || (this.out && g.night)) this.out = !g.night;
  }
  look(dh) {
    const g = this.g, W = g.world, seen = new Set(); for (let b = 1; b < W.bld.length; b++) { const B = W.bld[b]; if (!B || !B.rects.length || MIL.test(B.name || '')) continue; const r = B.rects[0], k = Math.round(r[0] * 8) * 8192 + Math.round(r[1] * 8); if (dh(r[0], r[1]) > FAR) continue; seen.add(k); let h = this.houses.get(k); if (h) { h.on = true; h.bid = b; continue; } if (!this.siteAt(r[0], r[1])) continue; const R = roomsOf(g, b); if (!R || !R.in.length || !R.doors.some((d) => d.a < 0 || d.b < 0) || R.in.reduce((s, q) => s + q.area, 0) < 9) continue; h = new House(this, b, R, k); if (!h.door) continue;
      // donde se ha metido la milicia casi nunca queda nadie
      const inB = (o) => B.rects.some((q) => o.x > q[0] && o.x < q[2] && o.y > q[1] && o.y < q[3]); if (g.hostiles.some((q) => q.a.alive && inB(q.a)) && RG.next() < 0.8) h.n = 0; if (g.D.start && dist(h.x, h.y, g.D.start.x, g.D.start.y) < 16) h.n = 0; const m = this.memo.get(k); if (m) h.dead = m; this.houses.set(k, h); }
    for (const [k, h] of this.houses) if (!seen.has(k)) { h.on = false; if (!h.in) { if (h.dead) this.memo.set(k, h.dead); this.houses.delete(k); } }
  }
  enter(h, n, H, first) {
    const g = this.g, W = g.world, see = (x, y) => H.some((q) => dist(q.x, q.y, x, y) < 100 && W.losHard(q.x, q.y, 1.6, x, y, 1.2)), P = []; for (let k = 0; k < n; k++) { let p = null; for (let i = 0; i < 6 && !p; i++) { const c = h.cell(); if (first || !see(c[0], c[1])) p = c; } if (!p) return false; P.push(p); } h.in = 1;
    for (const [x, y] of P) { const a = this.make({ x, y, dir: rnd(-3, 3) }), c = new CivilAI(g, a, h, this.sq); h.L.push(c); g.civs.push(c); g.addActor(a); g.ai.push(c); } this.sq.members.length = 0; return true;
  }
  make(s) { const g = this.g, a = new Actor(g, { id: s.id, team: 2, x: s.x, y: s.y, dir: s.dir, guns: ['g19'], kit: 'civil', armor: { plate: 0, helmet: 0 }, mags: 0, bandages: 0 }); a.guns[0].mag = a.guns[0].chamber = 0; a.unarmed = true; a.low = false; a.owner = 0; a.sp = { sq: 'Civiles', civ: 1 }; a.indoor = g.world.indoor(a.x, a.y); return a; }
  // un vecino puesto por Zeus: vive en la casa más cercana o, si no hay ninguna a mano, ronda por donde está
  spawn(x, y, dir = 0) {
    const g = this.g, W = g.world; let h = null, d = 60; for (const q of this.houses.values()) { const e = dist(q.x, q.y, x, y); if (q.on && e < d) { d = e; h = q; } } if (!h) { const cell = () => { for (let k = 0; k < 12; k++) { const n = W.nearestNav(x + rnd(-9, 9), y + rnd(-9, 9), 4); if (n >= 0) return W.navXY(n); } return [x, y]; }; h = { x, y, bid: -1, n: 0, dead: 0, L: [], on: true, in: 1, door: null, cell, front: cell }; }
    const a = this.make({ x, y, dir }), c = new CivilAI(g, a, h, this.sq); c.zeus = 1; h.L.push(c); g.civs.push(c); g.addActor(a); g.ai.push(c); this.sq.members.length = 0; return c;
  }
  // marioneta de un invitado
  puppet(s) { const g = this.g, a = this.make(s); a.remote = true; g.addActor(a); g.civs.push({ a, state: '', say() {} }); return null; }
  leave(c) { const g = this.g, a = c.a, h = c.h; for (const L of [g.civs, g.ai, h ? h.L : [], g.stream ? g.stream.sleeping : []]) { const i = L.indexOf(c); if (i >= 0) L.splice(i, 1); } const i = g.actors.indexOf(a); if (i >= 0) g.actors.splice(i, 1); if (h && !h.L.length) h.in = 0; a.alive = false; a.gone = true; g.events.emit('leave', a); if (g.net) g.net.T.broadcast({ t: 'gone', id: a.id, q: 1 }); }
  inside(R) { return this.g.civs.filter((c) => c.a.alive && R.at(c.a.x, c.a.y) >= 0).length; }
  // el equipo, al entrar en una habitación con gente: «al suelo»
  shout(op, R, m) { let n = 0; for (const c of this.g.civs) { const a = c.a; if (!a.alive || a.downed || op.R.at(a.x, a.y) !== R.id) continue; if (!c.told || this.g.time - c.told > 20) { c.told = this.g.time; n++; } c.set('hands'); c.low = 1; c.handT = this.g.time + 14; if (!a.act || a.act.type !== 'hands') a.startAct('hands', 99, { loop: true }); } if (n && m) m.a.gesture('sdown'); if (n && m) m.callout(n > 1 ? '¡Civiles! ¡Al suelo, quietos!' : '¡Civil! ¡Al suelo, quieto!'); }
  // ---------------------------------------------------------------- qué hace cada uno cuando no pasa nada
  plan(c, t) {
    const g = this.g, a = c.a, W = g.world, h = c.h, day = this.out, inn = a.indoor, hour = t / 60, outN = g.civs.filter((q) => q.a.alive && !q.a.indoor).length, room = outN < Math.max(3, g.civs.length * 0.6), home = () => { const q = h.cell(), r = RG.next(); return { x: q[0], y: q[1], dur: rnd(14, 50), act: r < 0.2 ? 'tea' : r < 0.45 ? 'sit' : r < 0.6 ? 'carry' : undefined, turn: 1, sp: 0.95 }; };
    const smoke = (x, y, o) => { const S = backSpot(g, a, x, y, 4); return Object.assign(o, { act: 'smoke' }, S ? { x: S.x, y: S.y, look: S.look, turn: 0, near: 1 } : { x, y }); }; // quien fuma se arrima a la fachada, a un poste o a un coche
    if (!day) return RG.next() < 0.93 || !h.door ? Object.assign(home(), { act: 'sit', dur: rnd(60, 160) }) : a.kit.woman ? { x: h.front()[0], y: h.front()[1], dur: rnd(15, 40), cyc: 5, turn: 1 } : smoke(h.front()[0], h.front()[1], { dur: rnd(15, 40), cyc: 5, turn: 1 }); if (!h.door || !room) return home();
    const r = RG.next(), F = h.front(1.5, rnd(-0.9, 0.9)), out = Math.atan2(-h.door.n[1] * h.door.e, -h.door.n[0] * h.door.e);
    if (r < 0.2) return home(); if (r >= 0.27 && r < 0.34 && !a.kit.woman) return smoke(F[0], F[1], { dur: rnd(18, 60), cyc: 5.5, look: out, turn: 1 }); if (r < 0.34) return { x: F[0], y: F[1], dur: rnd(18, 60), act: r < 0.27 ? (a.id % 3 ? 'tea' : 'sit') : undefined, cyc: 5.5, look: out, turn: 1 }; if (r < 0.44) return { x: F[0], y: F[1], dur: rnd(20, 45), act: 'sweep', cyc: 1.6, look: out + rnd(-0.6, 0.6) };
    // corro: con alguien que también esté sin prisa
    if (r < 0.68) { const m = g.civs.filter((q) => q !== c && q.a.alive && !q.a.downed && q.state === 'life' && !(q.todo && q.todo.mate) && dist(q.a.x, q.a.y, a.x, a.y) < 38).sort((p, q) => (p.a.indoor ? 15 : 0) + dist(p.a.x, p.a.y, a.x, a.y) - (q.a.indoor ? 15 : 0) - dist(q.a.x, q.a.y, a.x, a.y))[0]; if (m) { const p = m.a.indoor ? m.h.door && m.h.front(1.7) : [m.a.x, m.a.y]; if (p) { const an = Math.atan2(a.y - p[1], a.x - p[0]), nv = (x, y) => { const c = W.navCell(x, y); return c >= 0 && !!W.nav[c]; }, k0 = [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3.1].find((k) => nv(p[0] + Math.cos(an + k) * 0.92, p[1] + Math.sin(an + k) * 0.92)), n0 = W.nearestNav(p[0] + 0.9, p[1] + 0.2, 5), q = k0 !== undefined ? [p[0] + Math.cos(an + k0) * 0.92, p[1] + Math.sin(an + k0) * 0.92] : n0 >= 0 ? W.navXY(n0) : p, dur = rnd(22, 60); m.end(); m.todo = { x: p[0], y: p[1], dur, act: 'chat', cyc: 2.6, mate: c }; return { x: q[0], y: q[1], dur, act: 'chat', cyc: 2.2, mate: m }; } } }
    // un recado: a casa de un vecino, a un puesto o a dar una vuelta por la calle
    const V = [...this.houses.values()].filter((q) => q !== h && q.on && q.door && dist(q.x, q.y, a.x, a.y) < 62), S = g.refs ? [...g.refs.values()].map((q) => q.view || q).filter((q) => q.type === 'stall' && q.x !== undefined && dist(q.x, q.y, a.x, a.y) < 60) : (g.D.props || []).filter((q) => q.type === 'stall' && dist(q.x, q.y, a.x, a.y) < 60); let p = null, act; if (S.length && r < 0.8) { const q = S[RG.int(0, S.length - 1)]; p = [q.x + rnd(-1.6, 1.6), q.y + rnd(1.2, 1.9) * (RG.next() < 0.5 ? 1 : -1)]; act = 'carry'; } else if (V.length) { const q = V[RG.int(0, V.length - 1)]; p = q.front(1.7, rnd(-0.8, 0.8)); act = RG.next() < 0.4 ? 'carry' : undefined; } if (!p) return home(); const n = W.nearestNav(p[0], p[1], 6); if (n < 0) return home(); const [x, y] = W.navXY(n); return { x, y, dur: rnd(8, 26), act, turn: 1, sp: rnd(1.05, 1.35) };
  }
  // ---------------------------------------------------------------- trato con los soldados
  // se cruza con el equipo: si el pueblo nos tiene mala idea, puede ir con el cuento
  met(c, o, t) { const s = this.siteAt(c.a.x, c.a.y), id = s ? s.id : 0; if (t - this.tipT < 95 || this.mood(id) > 0.36 || c.tip || RG.next() > 0.12) return; c.tip = 1; this.tipT = t; const g = this.g, x = o.x, y = o.y; g.later(rnd(9, 20), () => { if (!c.a.alive || c.a.downed || c.state !== 'life') return; c.todo = null; c.path = null; c.a.startAct('phone', 5); this.warn(x, y); }); }
  warn(x, y) { const g = this.g; if (g.war) { const u = g.war.units.filter((q) => q.side === 1 && !q.dead).sort((p, q) => dist(p.x, p.y, x, y) - dist(q.x, q.y, x, y))[0]; if (u && dist(u.x, u.y, x, y) < 420) g.war.spot(u, { k: 'p' + g.player.a.id, x, y, err: 18, t: g.war.t, st: 'com', n: 4, ty: 'halcon', mot: 0 }); } let k = 0; for (const h of g.hostiles) { const d = dist(h.a.x, h.a.y, x, y); if (!h.a.alive || h.a.asleep || h.a.downed || d > 95 || d < 20 || k > 5) continue; const an = rnd(0, 6.283), e = rnd(6, 16); k++; h.receive({ x: x + Math.cos(an) * e, y: y + Math.sin(an) * e, t: g.time, seen: false, conf: 0.3 }, null); } }
  // al alcance de la mano (también en un invitado): vendarle o hablar con él
  acts(a) { let b = null; for (const c of this.g.civs) { const o = c.a; if (!o.alive || o.gone || o.asleep || o.veh) continue; const r = dist(o.x, o.y, a.x, a.y), d = r - (o.downed || o.health.bleeds.length ? 3 : 0); if (r < 2 && (!b || d < b.d)) b = { o, d }; } if (!b || a.veh) return []; const o = b.o, hurt = o.downed || o.health.bleeds.length > 0; if (hurt) return [{ id: 'civ' + o.id, x: o.x, y: o.y, r: 2, l: `Vendar a ${civName(o)}`, d: 2.6 }]; if (o.act && o.act.type === 'cower') return []; return [{ id: 'civ' + o.id, x: o.x, y: o.y, r: 2, l: `Hablar con ${civName(o)}`, d: 0.6 }]; }
  act(id, by) { const g = this.g, c = g.civs.find((q) => q.a.id === id); if (!c || !c.a.alive || !by.alive || dist(c.a.x, c.a.y, by.x, by.y) > 3.2) return ''; const a = c.a; if (a.downed || a.health.bleeds.length) return this.heal(c, by); return this.talk(c, by); }
  heal(c, by) { const a = c.a, H = a.health; H.bleeds.length = 0; H.blood = Math.max(H.blood, 3900); for (const k in H.p) H.p[k] = Math.max(H.p[k], H.max[k] * 0.4); if (H.frac.clear) H.frac.clear(); const s = this.siteAt(a.x, a.y); this.shift(s ? s.id : 0, 0.1); this.g.audio?.foley('bandage', a.x, a.y, 1); c.fear = 0.2; return `${civName(a)} saldrá adelante. En el pueblo se sabrá.`; }
  // cuenta algo que no sepamos, si se fía y si ha visto algo. Cada uno habla una vez
  talk(c, by) {
    const g = this.g, a = c.a, t = g.time, s = this.siteAt(a.x, a.y), id = s ? s.id : 0, m = this.mood(id), nm = civName(a), S = (x) => `${nm}: «${x}»`; c.look = Math.atan2(by.y - a.y, by.x - a.x); if (c.state === 'life') { c.todo = { at: t, end: t + 5, dur: 5, look: c.look }; c.path = null; a.startAct('chat', 5, { cycle: 2 }); } g.audio?.speak('qaliri', 'chat', a.x, a.y, (a.id * 3) % 8);
    if (g.hostiles.some((h) => h.a.alive && !h.a.asleep && dist(h.a.x, h.a.y, a.x, a.y) < 14 && g.world.los(h.a.x, h.a.y, 1.5, a.x, a.y, 1.4))) return S('Aquí no. Nos están mirando.'); if (c.asked) return S(['Ya os he dicho lo que sé.', 'No sé nada más.', 'Tened cuidado.'][a.id % 3]); c.asked = 1; if (c.fear > 0.5) return S('Por favor, no nos hagáis daño.'); if (m < 0.3) return S(['No quiero problemas. Marchaos.', 'Desde que llegasteis solo hay muertos.', 'No he visto nada.'][a.id % 3]); this.shift(id, 0.008); if (RG.next() > 0.35 + m * 0.75) return S(['Por aquí no ha pasado nadie hoy.', 'Llevo todo el día en casa.', 'Preguntad en otra puerta.'][a.id % 3]);
    // minas cerca que no conocemos
    const mine = g.mines && g.mines.list.filter((q) => q.st === 0 && dist(q.x, q.y, a.x, a.y) < 170).sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y))[0]; if (mine && RG.next() < 0.6) { let n = 0; for (const q of g.mines.list) if (q.st === 0 && dist(q.x, q.y, mine.x, mine.y) < 26) { q.st = 1; g.mines.send(q); n++; } c.look = Math.atan2(mine.y - a.y, mine.x - a.x); if (c.todo) c.todo.look = c.look; a.act = null; a.startAct('point', 2.6); return S(`No vayáis por la carretera, ${dirOf(mine.x - a.x, mine.y - a.y)}. Han enterrado algo ahí.`) + ` ${n > 1 ? n + ' minas marcadas' : 'Mina marcada'} en el mapa.`; }
    const show = (x, y) => { c.look = Math.atan2(y - a.y, x - a.x); if (c.todo) c.todo.look = c.look; a.act = null; a.startAct('point', 2.6); };
    const G = new Map(); for (const h of g.hostiles) { if (!h.a.alive || h.a.downed) continue; const d = dist(h.a.x, h.a.y, a.x, a.y); if (d > 150 || d < 8) continue; const k = h.squad ? h.squad.name : 'x'; if (this.told.has(k)) continue; const q = G.get(k) || { k, n: 0, x: 0, y: 0, u: h.wu }; q.n++; q.x += h.a.x; q.y += h.a.y; G.set(k, q); } const L = [...G.values()].map((q) => Object.assign(q, { x: q.x / q.n, y: q.y / q.n })).sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y)), q = L[0]; if (!q) return S('Se marcharon esta mañana. No sé adónde.'); this.told.add(q.k); const x = q.x + rnd(-6, 6), y = q.y + rnd(-6, 6), d = Math.round(dist(x, y, a.x, a.y) / 10) * 10, in2 = g.world.loadedAt(q.x, q.y) && g.hostiles.some((h) => h.squad && h.squad.name === q.k && h.a.indoor);
    if (g.war && q.u && q.u.type !== 'gar') g.war.know(0, { k: 'u' + q.u.id, x, y, err: 14, t: g.war.t, st: 'com', src: nm, n: q.n, ty: q.u.type, mot: 0 }); this.pin(x, y, q.n); show(q.x, q.y); return S(`Hay ${q.n === 1 ? 'un hombre armado' : `${q.n} hombres armados`}${in2 ? ' en una casa' : ''} ${dirOf(x - a.x, y - a.y)}, a unos ${Math.max(10, d)} metros.`);
  }
  pin(x, y, n) { const p = [Math.round(x), Math.round(y), n, Math.round(this.g.time)]; (this.pins = this.pins || []).push(p); if (this.g.net && this.g.net.isHost) this.g.net.T.broadcast({ t: 'civpin', p }); }
  // ---------------------------------------------------------------- un civil muerto
  onDeath(a, killer) {
    const g = this.g, c = g.civs.find((q) => q.a === a), h = c && c.h, s = this.siteAt(a.x, a.y), id = s ? s.id : 0, ours = !!killer && killer.team === 0, i = g.ai.indexOf(c); if (i >= 0) g.ai.splice(i, 1); if (h) h.dead++; this.graves.push({ x: a.x, y: a.y, t: g.time, n: 0 }); for (const q of g.civs) if (q.a.alive && dist(q.a.x, q.a.y, a.x, a.y) < 30) q.scare?.(1, killer || a); if (killer && killer.team < 2) this.killed[killer.team]++; this.shift(id, ours ? -0.22 : killer && killer.team === 1 ? 0.08 : 0);
    if (ours) { const who = killer === g.player.a ? 'Has matado a un civil' : 'Un civil ha muerto por nuestro fuego'; g.hud?.toast(who); if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'optoast', x: 'Un civil ha muerto por nuestro fuego' }); const m = g.squad.find((q) => q.a.alive && !q.a.downed && dist(q.a.x, q.a.y, a.x, a.y) < 45); if (m) g.later(0.9, () => m.a.alive && m.callout('¡Alto! ¡Era un civil!')); if (g.war) g.war.event('civil', a.x, a.y, `Muere un civil${s && s.name ? ' en ' + s.name : ''} por fuego propio`, { side: 0 }); }
  }
}
