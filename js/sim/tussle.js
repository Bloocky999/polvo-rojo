// El forcejeo entre el perro y el miliciano al que ha enganchado del brazo. No está ganado de antemano: tira cada uno con lo suyo.
//   · El perro, según su raza, lo cansado y lo herido que esté. Si lo lleva un jugador, sacudir la cabeza (mover el ratón de lado a lado) da más fuerza.
//   · El hombre, según lo fuerte que sea, y menos si está herido, aturdido, encañonado de cerca o si no lo vio venir. Un compañero al lado le ayuda.
// s va de 0 a 1. Al llegar a 1 el hombre acaba de rodillas y el perro lo sujeta bastante más; al llegar a 0 se lo quita de encima de una patada: el perro
// sale despedido, se hace daño y tarda en volver a poder morder, y el miliciano queda libre y avisado. Lo decide el anfitrión.
import { clamp, dist, srnd as rnd } from '../core/util.js';
import { near } from './spatial.js';
const GAIN = 0.62, FLY = 5.4;
const quiet = (h) => h && (h.state === 'idle' || h.state === 'patrol');
export class Tussle {
  constructor(g, k9) { this.g = g; this.k9 = k9; }
  // antes de que el mordisco lo despierte: si estaba tranquilo o de espaldas, el perro empieza con ventaja
  start(dog, o, was) {
    if (o.downed) { o.duel = { dog, s: 0.7, man: 0.2, tug: dog.isPlayer || dog.human ? 0.25 : 0.5, free: 0, t: 0, w: 0, won: 0, dn: 1 }; return; } // malherido, apenas se defiende
    const back = Math.cos(Math.atan2(dog.y - o.y, dog.x - o.x) - o.aim) < 0.2, sp = was || back; if (!o.forz) o.forz = 0.6 + rnd(0, 0.34); const lead = o.role === 'leader' || (o.sp && o.sp.role === 'leader');
    o.duel = { dog, s: 0.55 + (was ? 0.2 : 0) + (back ? 0.08 : 0), man: o.forz + (lead ? 0.1 : 0), tug: dog.isPlayer || dog.human ? 0.25 : 0.5, free: this.g.time + (sp ? 1.1 : 0.35), t: 0, w: rnd(0, 6), won: 0 };
  }
  shake(o, dog, k) { if (o.duel && o.duel.dog === dog) o.duel.tug = clamp(k, 0, 1); }
  force(D) { const d = D.dog, c = d === this.g.player.a ? this.g.player : null, st = c && c.stamina !== undefined ? c.stamina : 0.8; return d.br.bite * (0.7 + 0.6 * D.tug) * (0.6 + 0.4 * Math.min(1, st * 2.5)) * (0.55 + 0.45 * clamp(d.health.legFactor(), 0, 1)) * (d.health.p.thorax < 45 ? 0.8 : 1); }
  hold(o, D) {
    const g = this.g, H = o.health; let m = D.man * (0.6 + 0.4 * clamp(H.p.armL / 60, 0, 1)) * (0.6 + 0.4 * clamp(H.p.thorax / 85, 0, 1)); if (o.stunK > 0.45) m *= 0.7; let help = null;
    for (const q of near(g, o.x, o.y, 6)) { if (!q.alive || q.downed || q === o || q === D.dog || q.veh) continue; if (q.team === 0 && !q.k9 && Math.cos(Math.atan2(o.y - q.y, o.x - q.x) - q.aim) > 0.95) m -= 0.12; else if (q.team === 1 && !q.bitBy && !(q.stunT > g.time) && dist(q.x, q.y, D.dog.x, D.dog.y) < 2.1) help = q; }
    if (help) { m += 0.3; if (!help.act && !help.mount && g.time > (help.kikT || 0)) { help.kikT = g.time + 1.3; help.aim = Math.atan2(D.dog.y - help.y, D.dog.x - help.x); help.act = { type: 'kick', t: 0, dur: 0.5 }; g.audio?.foley('gear', D.dog.x, D.dog.y, 1.1); } } return Math.max(0.15, m);
  }
  step(dt) {
    const g = this.g; for (const h of g.hostiles) {
      const o = h.a, D = o.duel; if (!D) continue; if (o.bitBy !== D.dog || !o.alive) { o.duel = null; continue; } if (o.downed) this.maul(o, D, dt); if (D.won) continue; D.t += dt;
      const F = this.force(D), M = g.time < D.free ? 0.1 : this.hold(o, D); D.s += ((F - M) * GAIN + 0.3 * Math.sin(D.t * 4.1 + D.w) * Math.sin(D.t * 1.7 + D.w * 2)) * dt;
      if (D.s >= 1) { D.s = 1; D.won = 1; this.win(o, D); } else if (D.dn || o.downed) D.s = Math.max(0.25, D.s); else if (D.s <= 0) { this.lose(o, D); continue; } D.dog.bit && (D.dog.bit.s = D.s); if (D.dog.remote && (g.time > (D.n || 0) || D.won)) { D.n = g.time + 0.15; this.send({ k: 'duel', id: D.dog.id, s: +D.s.toFixed(2), w: D.won }); }
    }
  }
  send(m) { this.g.net?.toReady(Object.assign({ t: 'k9' }, m)); }
  // a quien está en el suelo cada tirón le abre más la herida: si no lo suelta, acaba con él
  maul(o, D, dt) { const g = this.g, H = o.health; H.blood -= dt * (110 + 260 * this.force(D)); if (g.time > (D.bl || 0)) { D.bl = g.time + 0.7; g.fx.blood?.(o.x, o.y, 0, 0, 0.4); } }
  win(o, D) { const g = this.g, T = g.time + 4.5; o.bitT = T; o.stunT = Math.max(o.stunT || 0, T + 0.4); if (D.dog.bit) D.dog.bit.max = D.dog.bit.t + 4.5; if (o.ai) o.ai.morale = (o.ai.morale ?? 1) - 0.3; g.audio?.speak('qaliri', 'pain', o.x, o.y, o.id % 8); g.fx.dustStep(o.x, o.y, 0xc8b08a); }
  lose(o, D) {
    const g = this.g, d = D.dog, h = o.ai, an = Math.atan2(d.y - o.y, d.x - o.x); this.k9.free(o); o.duel = null; o.stunT = g.time + 0.25; o.stunK = 0.1; o.aim = an; o.act = { type: 'kick', t: 0, dur: 0.5 }; o.bitN = g.time + 2.5; if (h) { h.morale = Math.min(1, (h.morale ?? 1) + 0.15); h.lure = null; if (quiet(h)) { h.set('alert'); h.alertT = 25; } }
    const dmg = 7 + rnd(0, 7) + 4 * o.forz; g.audio?.foley('gear', d.x, d.y, 1.6); g.audio?.speak('qaliri', 'pain', o.x, o.y, o.id % 8); g.events.emit('thrown', d, o); if (d.remote) this.send({ k: 'fling', id: d.id, a: +an.toFixed(2), d: +dmg.toFixed(1) }); else this.fling(d, an, dmg);
  }
  // sale despedido y rueda. En la máquina de quien lleva el perro
  fling(d, an, dmg) {
    if (!d.alive || d.downed) return; const g = this.g, H = d.health; d.bit = null; d.act = { type: 'flung', t: 0, dur: 0.95, two: 1, back: 1 }; d.flg = { a: an }; d.flgT = g.time + 2.4; H.p.thorax = Math.max(0, H.p.thorax - dmg * d.br.hurt * 1.6); H.pain = Math.min(1, H.pain + 0.25); d.cry('dog_whine', 1.6);
    if (d === g.player.a) { g.fx.shake(0.4); g.player.biteCD = 2.2; g.player.stamina = Math.max(0, g.player.stamina - 0.12); g.player.lunge = null; } else if (d.ai) d.ai.biteT = g.time + rnd(6, 9);
  }
  // mientras rueda no manda en sus patas
  roll(d, dt) { const A = d.act; if (!A || A.type !== 'flung' || !d.flg) return false; const k = Math.max(0, 1 - A.t * 1.9), v = FLY * k * k; d.sprint = d.crouch = d.low = false; d.move(dt, Math.cos(d.flg.a) * v, Math.sin(d.flg.a) * v, 80, 30); if (k > 0.2 && this.g.time > (d.flgD || 0)) { d.flgD = this.g.time + 0.09; this.g.fx.dustStep(d.x, d.y, 0xc8b08a); } return true; }
}
