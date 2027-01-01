// Milicianos que se rinden. A quien se queda solo y lo tienen encañonado, herido, aturdido o rodeado se le puede quebrar el ánimo: tira lo que
// lleva, levanta las manos y deja de pelear. No todos: hay quien no se rinde nunca, y hay quien finge. El que finge no ha soltado el arma (no hay nada
// tirado a su lado) y, si nadie lo apunta, saca una pistola. Se le detiene y registra con F, y cuenta lo que sabe; en Karzhán se le puede
// llevar a una base. Dispararle cuesta opinión en el pueblo. Decide el anfitrión; el invitado ve a la persona (cap 3 o 4) y en qué está (pr).
//   pr: 0 manos arriba · 1 detenido, sentado donde está · 2 va con vosotros
import { dist, angDiff, clamp, S as RG, srnd as rnd } from '../core/util.js';
import { Actor } from './actors.js';
import { Escorted } from './escort.js';
import { near } from './spatial.js';
const LAY = 0.56; // a esta altura del gesto el arma ya está en el suelo
const DIFF = { recluta: 1.35, veterano: 1, elite: 0.6 }, DIR = ['al este', 'al sureste', 'al sur', 'al suroeste', 'al oeste', 'al noroeste', 'al norte', 'al noreste'], SEE = 24;
const on = (o, a, k = 0.3) => Math.abs(angDiff(o.aim, Math.atan2(a.y - o.y, a.x - o.x))) < k, hurtOf = (a) => clamp((4700 - a.health.blood) / 1200, 0, 1) + (a.health.legFactor() < 0.75 ? 0.5 : 0);
// a qué distancia está, contando a quien está al otro lado del descansillo de una escalera
const far = (g, o, q) => dist(o.x, o.y, q.x + (g.floors ? g.floors.gap(o.x, o.y, q) : 0), q.y);
export function captiveLook(a, reb) { a.kit = Object.assign({}, a.kit, { pris: 1 }); void reb; }
export class Yields {
  constructor(g) { this.g = g; g.yields = this; this.L = []; this.W = []; this.t = 0; this.n = { up: 0, held: 0, home: 0, shot: 0 }; this.pre = 'pres'; g.events.on('death', (a, k) => this.fell(a, k)); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  ours() { return [...this.g.humans, ...this.g.squad.map((m) => m.a)].filter((o) => o.alive && !o.downed && !o.gone && !o.asleep && !o.ride); }
  update(dt) {
    if (!this.auth) return; const g = this.g; for (const w of this.W.slice()) this.ripen(w, dt); for (const p of this.L.slice()) this.tick(p, dt); if ((this.t -= dt) > 0) return; this.t = 0.5; if (g.zeus.free0) return; const U = this.ours(); if (!U.length) return;
    for (const h of g.hostiles.slice()) { const a = h.a; if (!a.alive || a.downed || a.asleep || a.remote || a.veh || a.trans || a.mount || a.mort || a.human || (a.act && a.act.type !== 'bitten') || (a.sp && a.sp.vip) || h.state === 'idle' || h.state === 'patrol' && !(a.stunT > g.time)) continue; const p = this.odds(h, U); if (p > 0 && !h.rind && RG.next() < p * 0.5) this.soon(h, RG.next() < (g.diff === 'elite' ? 0.2 : 0.13), rnd(0.4, 1.3)); }
  }
  // ganas de rendirse, por segundo
  odds(h, U) {
    const g = this.g, a = h.a, W = g.world; if ((a.id * 7919 + (g.seed % 9973) * 31) % 100 < 28) return 0; const N = U.filter((o) => dist(o.x, o.y, a.x, a.y) < SEE && W.los(o.x, o.y, 1.5, a.x, a.y, 1)); if (!N.some((o) => !o.k9)) return 0; // a un perro solo no se le rinde nadie
    for (const o of near(g, a.x, a.y, 30)) if (o !== a && o.team === 1 && o.alive && !o.downed && !o.asleep && dist(o.x, o.y, a.x, a.y) < (o.sp && a.sp && o.sp.sq === a.sp.sq ? 30 : 13)) return 0; // con los suyos al lado, aguanta
    const d = Math.min(...N.map((o) => dist(o.x, o.y, a.x, a.y))), aim = N.some((o) => !o.k9 && on(o, a, 0.2)), stun = a.stunT > g.time && !a.bitBy, hu = hurtOf(a); if (!aim && !stun && !a.bare9 && !a.bitBy && hu < 0.4) return 0;
    if (a.duel && !a.duel.won) return 0; // aún se cree capaz de quitarse al perro de encima
    let p = (N.length > 1 && aim ? 0.05 : 0) + (N.length > 2 ? 0.05 : 0) + (aim && d < 9 ? 0.1 : 0) + hu * 0.12 + (stun ? 0.35 : 0) + (a.bitBy ? 0.35 : 0) + (a.bare9 ? 0.35 : 0) + (h.morale < 0.4 ? 0.08 : 0) + (h.sk > 0.7 ? 0.06 : 0) + (a.supp > 0.6 ? 0.04 : 0) + (a.gun.empty ? 0.1 : 0); if (d > 14) p *= 0.4; if (g.time - (a.lastShot ?? -9) < 0.6) p *= 0.4; return p * 1.3 * (DIFF[g.diff] || 1);
  }
  // rendirse lleva su tiempo: duda con el arma ya baja, se agacha a dejarla en el suelo, se levanta con las manos en alto. Hasta que la suelta sigue siendo
  // un enemigo; si mientras duda deja de ver a nadie, se lo piensa mejor. go: quién hace el cambio (en las operaciones, sim/raid.js)
  soon(h, fake, wait, go) { if (h.rind || h.a.downed || !h.a.alive) return; if (h.a.bare9) fake = false; const w = (h.rind = { h, fake, at: this.g.time + wait, ph: 0, lost: 0, go: go || ((q, f) => this.give(q, f, LAY)) }); h.path = null; h.hold9 = 1e9; this.W.push(w); }
  ripen(w, dt) {
    const g = this.g, h = w.h, a = h.a, t = g.time, end = (k) => { this.W.splice(this.W.indexOf(w), 1); h.rind = null; h.hold9 = k ? t + 0.4 : 0; if (a.act && /^(duda|rindef?)$/.test(a.act.type)) a.act = null; }; if (!a.alive || a.gone || a.downed || !g.hostiles.includes(h)) { end(); return; } if (a.stunT > t) return;
    if (!w.ph) {
      const U = this.ours().filter((o) => dist(o.x, o.y, a.x, a.y) < SEE && g.world.los(o.x, o.y, 1.5, a.x, a.y, 1)).sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y)); w.o = U[0] || w.o; w.lost = U.length ? 0 : w.lost + dt; if (w.lost > 1.4) { end(); return; } if (!a.act && !a.busy && a.gun.reload < 0) a.startAct('duda', 3, { loop: true });
      if (t > w.at && a.gun.reload < 0) { w.ph = 1; a.act = null; a.startAct(w.fake ? 'rindef' : 'rinde', w.fake ? 1.7 : 2.6, { two: 1 }); g.audio?.speak('qaliri', g.case ? 'rend' : 'pain', a.x, a.y, a.id % 8, { woman: a.kit.lady ? 1 : 0 }); } return; }
    if (!a.act || !/^rinde/.test(a.act.type)) { w.ph = 0; w.at = t + 0.2; return; } if (a.act.t >= (w.fake ? 0.9 : LAY)) { this.W.splice(this.W.indexOf(w), 1); h.rind = null; w.go(h, w.fake); }
  }
  // tira el arma: deja de ser un enemigo y pasa a ser alguien a quien llevarse, con su ropa y en su sitio
  give(h, fake = RG.next() < (this.g.diff === 'elite' ? 0.2 : 0.13), at = 0) {
    if (h.a.bare9) fake = false; const g = this.g, o = h.a, civ = o.team === 2, reb = civ || !!(o.sp && o.sp.reb), seed = civ ? o.id : reb ? o.sp.reb : o.id, x = o.x, y = o.y, dir = o.aim, H = o.health, wpn = o.guns[0].id; if (!fake && !civ) g.loot.shed(o, at ? 0.5 : 0.8); const look = civ && o.kit; const sec = h.sec; if (!civ) g.zeus.gone(o);
    const a = new Actor(g, { team: 0, x, y, dir, guns: ['g19'], kit: o.sp && o.sp.kt ? o.sp.kt : reb ? 'rebel' : 'militia', seed: o.sp && o.sp.kt ? o.sp.look : seed, role: o.role, armor: { helmet: 0 }, mags: 0, bandages: 0 }); a.guns[0].mag = a.guns[0].chamber = 0; a.guns[0].mags = []; a.captive = true; a.hostage = 1; a.owner = 0; a.sp = { sq: 'Prisionero', tm: 0, cap: reb ? 4 : 3, reb: seed, role: o.role, pr: 0, kt: o.sp && o.sp.kt, look: o.sp && o.sp.look, hvt: o.sp && o.sp.hvt, name: o.sp && o.sp.name }; captiveLook(a); if (look) { a.kit = Object.assign({}, look, { pris: 1 }); if (o.ai) g.civil.leave(o.ai); } a.health = H; a.pr = 0; g.addActor(a); if (at && !fake && !civ) a.startAct('rinde', 2.6, { t: at }); else a.startAct('hands', 99, { loop: true });
    const p = { a, fake, sec, wpn, t: g.time, st: 0, by: null, own: null }; this.L.push(p); this.n.up++; if (!at) g.audio?.speak('qaliri', g.case ? 'rend' : 'pain', x, y, seed % 8, { woman: o.kit.lady ? 1 : 0 }); g.events.emit('yield', a); if (!((this.said ?? -99) > g.time - 6)) { this.said = g.time; const m = g.squad.filter((q) => q.a.alive && !q.a.downed && dist(q.a.x, q.a.y, x, y) < 40).sort((q, r) => dist(q.a.x, q.a.y, x, y) - dist(r.a.x, r.a.y, x, y))[0]; if (m) g.later(0.6, () => m.a.alive && m.callout('¡Se rinde! No disparéis.')); } return p;
  }
  tick(p, dt) {
    const g = this.g, a = p.a; if (a.gone || !a.alive) { this.L.splice(this.L.indexOf(p), 1); return; } if (p.st === 2) { this.lead(p, dt); return; }
    a.health.update(dt, 1); if (a.health.dead) { a.die(a.lastHitFrom ? Math.atan2(a.y - a.lastHitFrom[1], a.x - a.lastHitFrom[0]) : a.aim, a.lastBy || null); return; } a.updateAct(dt); a.move(dt, 0, 0, 10, 16); a.crouch = p.st === 1 || p.low; this.hold(p); if (!a.act) a.startAct(p.st ? 'preso' : 'hands', 99, { loop: true });
    const U = this.ours().filter((o) => dist(o.x, o.y, a.x, a.y) < 16), n = U.sort((q, r) => dist(q.x, q.y, a.x, a.y) - dist(r.x, r.y, a.x, a.y))[0]; if (p.back !== undefined && !p.st) a.aim += clamp(angDiff(p.back, a.aim), -dt * 4, dt * 4); else if (n && !p.st) a.aim += clamp(angDiff(Math.atan2(n.y - a.y, n.x - a.x), a.aim), -dt * 3, dt * 3); if (p.st) return; if (!p.low && n && dist(n.x, n.y, a.x, a.y) < 5 && g.time - p.t > 2.5 && !p.fake) p.low = 1; // de cerca, se pone de rodillas; el que finge, no
    // el que finge espera a que nadie lo apunte
    if (p.fake && p.back === undefined && g.time - p.t > 2.4) { const cov = U.some((o) => (o.k9 ? dist(o.x, o.y, a.x, a.y) < 4.5 : on(o, a, 0.34)) && g.world.los(o.x, o.y, 1.4, a.x, a.y, 1)); p.free = cov || !n || dist(n.x, n.y, a.x, a.y) > 13 ? 0 : (p.free || 0) + dt; if (p.free > 0.8) { this.turn(p, n); return; } }
    if (!n && g.time - p.t > 70 && !U.length) { const near1 = this.ours().some((o) => dist(o.x, o.y, a.x, a.y) < 60); if (!near1) this.slip(p); } // si os olvidáis de él, se marcha
  }
  // mientras lo esposan, él acompaña: de rodillas, de espaldas a quien lo hace, lleva una mano atrás y luego la otra
  hold(p) {
    const a = p.a, g = this.g; if (p.st || p.fake) return; const c = this.ours().find((o) => o.act && o.act.type === 'cuff' && Math.hypot(o.x - a.x, o.y - a.y) < 2.1 && Math.abs(angDiff(o.aim, Math.atan2(a.y - o.y, a.x - o.x))) < 0.6), A = a.act;
    if (c) { if (!A || A.type !== 'presa') { a.act = null; a.startAct('presa', 99); } a.act.t = Math.min(0.99, c.act.t); p.low = 1; if (a.lying) return; p.back = Math.atan2(a.y - c.y, a.x - c.x); p.cf = g.time; } else if (A && A.type === 'presa') { a.act = null; p.back = undefined; }
  }
  slip(p) { this.L.splice(this.L.indexOf(p), 1); this.g.zeus.gone(p.a); }
  // era mentira: saca la pistola
  turn(p, n) { const g = this.g, a = p.a, s = a.sp, x = a.x, y = a.y, dir = n ? Math.atan2(n.y - y, n.x - x) : a.aim, H = a.health; this.slip(p); const ai = g.spawnHostile({ sq: 'Falso rendido', x, y, dir, wpn: 'g19', st: 'idle', reb: s.cap === 4 && !s.kt ? s.reb : undefined, role: s.role, kt: s.kt, look: s.look, crim: s.crim, rid: s.rid, hvt: s.hvt, name: s.name, will: 1 }); if (!ai) return; ai.a.x = ai.a.px = x; ai.a.y = ai.a.py = y; ai.a.health = H; if (s.cap === 3) { ai.a.kit = Object.assign({}, a.kit, { pris: 0 }); } ai.sec = p.sec; ai.post = -1; if (n) { ai.know = { x: n.x, y: n.y, t: g.time, seen: true, conf: 1 }; ai.enterCombat?.(); if (ai.state === 'idle') ai.set('combat'); } g.audio?.speak('qaliri', 'attack', x, y, a.id % 8); }
  // lo que se puede hacer con él. Vale en cualquier máquina: sale de las personas que se ven
  acts(a) {
    const g = this.g, out = []; for (const o of g.actors) { const s = o.sp; if (!s || !(s.cap >= 3) || !o.alive || o.gone || o.asleep || o.veh || far(g, a, o) > 2.6) continue; const pr = o.pr || 0, lib = !!g.lib || !!(g.warView && g.warView.lib);
      if (pr === 0) out.push({ id: 'pres' + o.id, x: o.x, y: o.y, r: 1.9, l: g.case ? 'Esposar y registrar' : 'Detener y registrar', d: 2.4 }); else if (lib) out.push({ id: 'pres' + o.id, x: o.x, y: o.y, r: 1.7, l: pr === 1 ? 'Llevárselo' : 'Que espere aquí', d: 0.5 }); } return out;
  }
  act(id, by) {
    const g = this.g, p = this.L.find((q) => 'pres' + q.a.id === id); if (!p || !p.a.alive || !by.alive || by.downed || far(g, by, p.a) > 3.4) return ''; const a = p.a;
    if (p.st === 0) { p.st = 1; p.by = by; this.state(p); a.act = null; a.startAct('preso', 99, { loop: true }); this.n.held++; g.events.emit('held', a, by); const L = g.lib; if (L) { L.s.intel += 2; L.push = 1; } const t = this.talk(a); return `${p.fake ? 'Llevaba una pistola escondida. ' : ''}${t}${L ? '. Llevadlo a una base y contará más' : ''}`; }
    if (p.st === 1) { p.st = 2; this.state(p); a.act = null; a.fallT = 0; a.captive = false; a.crouch = false; const ai = new Escorted(g, a, { dir: a.aim, role: null }, g.fsq, g.squad.length % 4, 'Prisionero'); ai.leaderA = by; ai.roe = 'hold'; ai.freed = 1; ai.pris = 1; ai.callout = () => {}; g.ai.push(ai); p.ai = ai; return 'Va contigo'; }
    { const ai = p.ai; if (a.veh) return ''; p.st = 1; this.state(p); const k = g.ai.indexOf(ai); if (k >= 0) g.ai.splice(k, 1); const m = g.fsq && g.fsq.members ? g.fsq.members.indexOf(ai) : -1; if (m >= 0) g.fsq.members.splice(m, 1); a.ai = null; p.ai = null; a.captive = true; a.path = null; a.startAct('preso', 99, { loop: true }); return 'Se queda aquí'; }
  }
  // dónde ha visto a los suyos
  talk(a) {
    const g = this.g, G = new Map(); for (const h of g.hostiles) { const o = h.a; if (!o.alive || o.downed || o.veh && o.asleep) continue; const d = dist(o.x, o.y, a.x, a.y); if (d > 260) continue; const k = (o.sp && o.sp.sq) || '', q = G.get(k) || { n: 0, x: 0, y: 0 }; q.n++; q.x += o.x; q.y += o.y; G.set(k, q); }
    const L = [...G.values()].map((q) => ({ n: q.n, x: q.x / q.n, y: q.y / q.n })).map((q) => Object.assign(q, { d: dist(q.x, q.y, a.x, a.y) })).sort((p, q) => p.d - q.d).slice(0, 2); if (!L.length) return 'Dice que no queda nadie por aquí'; return `Dice que hay ${L.map((q) => `${q.n === 1 ? 'uno' : q.n} ${DIR[((Math.round(Math.atan2(q.y - a.y, q.x - a.x) / (Math.PI / 4)) % 8) + 8) % 8]}, a unos ${Math.max(10, Math.round(q.d / 10) * 10)} m`).join(', y ')}`;
  }
  state(p) { p.a.pr = p.a.sp.pr = p.st; if (this.g.net) this.g.net.toReady({ t: 'pris', id: p.a.id, st: p.st }); }
  apply(m) { const a = this.g.net.byId.get(m.id); if (!a) return; a.pr = m.st; if (a.sp) a.sp.pr = m.st; a.captive = m.st !== 2; }
  // va con quien se lo lleva: sube al mismo vehículo, y en una base lo recogen
  lead(p, dt) {
    const g = this.g, a = p.a, ai = p.ai; if ((p.lt = (p.lt || 0) - dt) > 0) return; p.lt = 0.7; const P = ai.lead, v = P && P.veh; if (a.downed) return;
    if (v && a.veh !== v && !a.trans && v.speed < 1.2 && dist(a.x, a.y, v.x, v.y) < 26) { if (ai.order.type !== 'mount' || ai.order.v !== v.id) ai.command('mount', v.x, v.y, null, { v: v.id }); } else if (!v && a.veh && a.veh.speed < 1 && ai.order.type !== 'dismount') ai.command('dismount'); else if (!v && !a.veh && !a.trans && ['mount', 'dismount', 'out'].includes(ai.order.type)) ai.order = { type: 'follow' };
    const f = g.lib && !a.veh && !a.trans && g.lib.fob(a.x, a.y, 30); if (f) { const L = g.lib; this.n.home++; L.s.intel += 6; L.love(1); L.say(`Prisionero entregado en ${f.n}. ${this.known(L)}`, 'ok'); this.slip(p); L.push = 1; }
  }
  // en la base habla con calma: señala un sector que aún no conocíamos
  known(L) { const C = L.cap.S || this.g.player.a, q = L.T.secs.filter((S0) => !L.mine(S0.id) && !L.s.kn.includes(S0.id)).sort((p, r) => dist(p.x, p.y, C.x, C.y) - dist(r.x, r.y, C.x, C.y))[0]; if (!q) return 'Ha dado nombres y rutas'; L.s.kn.push(q.id); return `Ha contado lo que hay en ${q.n}`; }
  fell(a, k) {
    const s = a.sp; if (!s || !(s.cap >= 3) || !this.auth) return; const g = this.g; if (!k || k.team !== 0) return; this.n.shot++; const t = 'Hemos matado a un hombre que se había rendido'; const L = g.lib; if (L) { const q = L.T.secs.reduce((b, S0) => { const d = dist(S0.x, S0.y, a.x, a.y); return L.town(S0) && d < 900 && (!b || d < b[0]) ? [d, S0] : b; }, null); if (q) L.sway(q[1].id, -0.1, 'Matamos a un prisionero'); else L.love(-3); L.alarm(2); L.say(`${t}. La gente se enterará`, 'mal'); } else if (g.mission) g.mission.say(t + '.', 'mal'); else g.hud?.toast(t);
  }
}
