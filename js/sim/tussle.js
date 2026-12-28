// El forcejeo entre el perro y el miliciano al que ha enganchado. No está ganado de antemano: tira cada uno con lo suyo.
//   · Dónde muerde depende de por dónde entre: por delante y por su derecha, el brazo del arma; por su izquierda, el otro; por detrás, o si el perro es
//     pequeño, la pierna. En el brazo del arma, el propio mordisco puede hacérsela soltar en el acto, y si no, el peso del perro colgado le va abriendo la
//     mano. De la pierna se le derriba mejor; y a quien acaba en el suelo se le cae siempre, lo haya mordido donde lo haya mordido.
//   · El hombre va a tirones: aguanta con el brazo recogido (retrocede y arrastra al perro) y luego cede un momento. Tirar hacia atrás justo cuando cede lo
//     desequilibra y le afloja la mano; hacerlo mientras aguanta cansa al perro y le deja volver a apretar. Con unos cuantos buenos, el arma sale volando.
//   · Pesan la raza, lo cansado y herido que esté el perro, lo fuerte que sea el hombre, si está herido, encañonado o sorprendido, y si un compañero le ayuda.
// s (quién domina) va de 0 a 1. A 1, el hombre acaba de rodillas; a 0, se lo quita de encima de una patada. grip es lo agarrada que tiene el arma, de 1 a 0.
// Lo decide el anfitrión; si el tirón ha sido bueno lo mide quien lleva el perro, que es quien lo está viendo.
import { angDiff, clamp, dist, srnd as rnd } from '../core/util.js';
import { near } from './spatial.js';
import { wrest } from './bare.js';
const GAIN = 0.62, FLY = 5.4, HOLD = 6, SNAP = 0.42, HANG = 0.13, // SNAP: con qué facilidad la suelta al primer mordisco en ese brazo · HANG: lo que le abre la mano cada segundo el perro colgado
  HEAVY = { pkm: 1.25, m249: 1.25, rpk: 1.15, svd: 1.1, rpg7: 1.2, g19: 0.8 };
// qué coge el perro según por dónde entra
export function zoneOf(d, o) { const r = angDiff(Math.atan2(d.y - o.y, d.x - o.x), o.aim); if (!o.downed && (d.small || Math.abs(r) > 2.1)) return r >= 0 ? 'legR' : 'legL'; return r > -0.35 ? 'armR' : 'armL'; }
export const canDisarm = (o) => o.alive && !o.bare9 && !(o.sp && o.sp.vip) && !o.human && o.team === 1;
const quiet = (h) => h && (h.state === 'idle' || h.state === 'patrol');
export class Tussle {
  constructor(g, k9) { this.g = g; this.k9 = k9; }
  // antes de que el mordisco lo despierte: si estaba tranquilo o de espaldas, el perro empieza con ventaja
  start(dog, o, was) {
    const z = zoneOf(dog, o), more = { z, ph: 0, pt: rnd(0.35, 0.8), cn: 0, ce: -9, max: HOLD, grip: z[0] === 'a' && canDisarm(o) ? 1 : undefined }; if (!o.forz) o.forz = 0.6 + rnd(0, 0.34);
    if (o.downed) { o.duel = Object.assign({ dog, s: 0.7, man: 0.2, tug: 0.5, free: 0, t: 0, w: 0, won: 0, dn: 1 }, more); this.note(o, 1); return; } // malherido, apenas se defiende
    const back = Math.cos(Math.atan2(dog.y - o.y, dog.x - o.x) - o.aim) < 0.2, sp = was || back; const lead = o.role === 'leader' || (o.sp && o.sp.role === 'leader');
    o.duel = Object.assign({ dog, s: 0.55 + (was ? 0.2 : 0) + (back ? 0.08 : 0), man: o.forz + (lead ? 0.1 : 0), tug: z[0] === 'l' ? 0.7 : 0.5, free: this.g.time + (sp ? 1.1 : 0.35), t: 0, w: rnd(0, 6), won: 0 }, more); if (canDisarm(o) && rnd(0, 1) < SNAP * (z === 'armR' ? clamp(dog.br.bite, 0.4, 1.1) : 0.4) * (sp ? 1.5 : 1) / (HEAVY[o.guns[o.gi].id] || 1)) o.duel.pop = 0.22 + rnd(0, 0.25); this.note(o, 1);
  }
  // se le va el arma de las manos
  drop(o, D) { if (o.bare9 || !canDisarm(o)) return false; const g = this.g, dog = D.dog; D.grip = undefined; D.pop = 0; o.slip9 = 0; if (!wrest(g, o, dog)) return false; if (!D.won) D.s = Math.min(1, D.s + 0.12); if (o.ai) o.ai.morale = (o.ai.morale ?? 1) - 0.25; g.k9.bare(o); g.events.emit('disarm', o, dog); return true; }
  // un tirón. q: 0, a destiempo; de 1 a 9, lo bien cogido que ha ido el momento
  yank(o, dog, q) {
    const g = this.g, D = o.duel, t = g.time; if (!D || D.dog !== dog || t < (D.yN || 0)) return; D.yN = t + 0.2; const ok = q > 0 && !D.used && (D.ph || t - D.ce < 0.45);
    if (ok) { const k = q / 9, b = 0.6 + 0.5 * Math.min(1.3, dog.br.bite); D.used = 1; if (!D.won) D.s = Math.min(1, D.s + (0.07 + 0.12 * k) * b); D.max = Math.min(15, Math.max(D.max, D.t + 1.6) + 0.7); o.bitT = t + D.max - D.t; o.stunT = Math.max(o.stunT || 0, o.bitT + 0.4); D.ph = 0; D.ce = -9; D.pt = D.dn ? 0.4 : rnd(0.55, 1.1); g.audio?.foley('rl_cloth', o.x, o.y, 1.5); if (rnd(0, 1) < 0.5) g.audio?.speak('qaliri', 'pain', o.x, o.y, o.id % 8);
      if (D.grip !== undefined) { D.grip -= (0.42 + 0.4 * k) * b / ((D.z === 'armR' ? 1 : 1.35) * (HEAVY[o.guns[o.gi].id] || 1) * (0.7 + 0.5 * o.forz) * (D.dn ? 0.5 : 1)); if (D.grip <= 0) this.drop(o, D); } }
    else { if (!D.won) D.s -= 0.1; if (D.grip !== undefined) D.grip = Math.min(1, D.grip + 0.07); if (!D.ph) D.pt = Math.min(1.2, D.pt + 0.22); } // a destiempo: aprieta la mano y tarda más en ceder
    this.note(o, 1);
  }
  // lo que tiene que saber quien lleva el perro
  note(o, now) { const D = o.duel, B = D.dog.bit, g = this.g; o.slip9 = D.grip === undefined ? 0 : 1 - D.grip; const m = { s: +D.s.toFixed(2), g: D.grip === undefined ? -1 : +D.grip.toFixed(2), z: D.z, c: D.ph ? +D.pt.toFixed(2) : 0, n: D.cn, m: +D.max.toFixed(1), w: D.won }; if (B && !D.dog.remote) Tussle.take(B, m, g.time); if (D.dog.remote && (now || g.time > (D.n || 0))) { D.n = g.time + 0.2; this.send(Object.assign({ k: 'duel', id: D.dog.id }, m)); } }
  static take(B, m, t) { B.s = m.s; B.g = m.g; B.z = m.z; B.max = m.m; B.w = m.w; if (!m.c) B.cT = 0; else if (m.n !== B.cn) { B.cn = m.n; B.c0 = t; B.cT = m.c; } if (B.o) B.o.slip9 = m.g < 0 ? 0 : 1 - m.g; }
  // aguanta y cede, aguanta y cede
  beat(o, D, dt) {
    const t = this.g.time, d = D.dog; if ((D.pt -= dt) <= 0) { D.ph = D.ph ? 0 : 1; if (D.ph) { D.cn++; D.used = 0; const H = o.health, hu = 1 - clamp(H.p.thorax / 85, 0, 1) * 0.6 - clamp(H.blood / 5000, 0, 1) * 0.4; D.pt = D.dn ? 0.95 : (0.5 + 0.3 * clamp(hu, 0, 1) + 0.22 * (D.won ? 1 : D.s)) * Math.max(0.62, 1.06 - D.cn * 0.06); /* le va cogiendo el truco: cada vez cede menos rato */ if (!d.human && !d.isPlayer) { const r = rnd(0, 1); D.at = r < 0.8 ? t + D.pt * rnd(0.25, 0.7) : 0; D.aq = r < 0.72 ? 3 + ((r * 100) | 0) % 5 : 0; } } else { D.ce = t; D.pt = D.dn ? 0.5 : rnd(0.55, 1.2); } this.note(o, 1); }
    if (D.grip !== undefined) { D.grip -= HANG * d.br.bite * (D.z === 'armR' ? 1 : 0.6) / (HEAVY[o.guns[o.gi].id] || 1) * dt; if (D.grip <= 0) this.drop(o, D); } if (D.pop && (D.pop -= dt) <= 0) this.drop(o, D); if (D.at && t >= D.at) { D.at = 0; this.yank(o, d, D.aq); }
  }
  force(D) { const d = D.dog, c = d === this.g.player.a ? this.g.player : null, st = c && c.stamina !== undefined ? c.stamina : 0.8; return d.br.bite * (0.7 + 0.6 * D.tug) * (0.6 + 0.4 * Math.min(1, st * 2.5)) * (0.55 + 0.45 * clamp(d.health.legFactor(), 0, 1)) * (d.health.p.thorax < 45 ? 0.8 : 1); }
  hold(o, D) {
    const g = this.g, H = o.health; let m = D.man * (0.6 + 0.4 * clamp(H.p.armL / 60, 0, 1)) * (0.6 + 0.4 * clamp(H.p.thorax / 85, 0, 1)); if (o.stunK > 0.45) m *= 0.7; let help = null;
    for (const q of near(g, o.x, o.y, 6)) { if (!q.alive || q.downed || q === o || q === D.dog || q.veh) continue; if (q.team === 0 && !q.k9 && Math.cos(Math.atan2(o.y - q.y, o.x - q.x) - q.aim) > 0.95) m -= 0.12; else if (q.team === 1 && !q.bitBy && !(q.stunT > g.time) && dist(q.x, q.y, D.dog.x, D.dog.y) < 2.1) help = q; }
    if (help) { m += 0.3; if (!help.act && !help.mount && g.time > (help.kikT || 0)) { help.kikT = g.time + 1.3; help.aim = Math.atan2(D.dog.y - help.y, D.dog.x - help.x); help.act = { type: 'kick', t: 0, dur: 0.5 }; g.audio?.foley('gear', D.dog.x, D.dog.y, 1.1); } } return Math.max(0.15, m);
  }
  step(dt) {
    const g = this.g; for (const h of g.hostiles) {
      const o = h.a, D = o.duel; if (!D) continue; if (o.bitBy !== D.dog || !o.alive) { o.duel = null; continue; } D.t += dt; if (o.downed) this.maul(o, D, dt); this.beat(o, D, dt); if (o.duel !== D) continue; if (D.won) { this.note(o); continue; }
      const F = this.force(D), M = g.time < D.free ? 0.1 : this.hold(o, D); D.s += ((F - M) * GAIN + 0.3 * Math.sin(D.t * 4.1 + D.w) * Math.sin(D.t * 1.7 + D.w * 2)) * dt;
      if (D.s >= 1) { D.s = 1; D.won = 1; this.win(o, D); } else if (D.dn || o.downed) D.s = Math.max(0.25, D.s); else if (D.s <= 0) { this.lose(o, D); continue; } this.note(o, D.won);
    }
  }
  send(m) { this.g.net?.toReady(Object.assign({ t: 'k9' }, m)); }
  // a quien está en el suelo cada tirón le abre más la herida: si no lo suelta, acaba con él
  maul(o, D, dt) { const g = this.g, H = o.health; H.blood -= dt * (110 + 260 * this.force(D)); if (g.time > (D.bl || 0)) { D.bl = g.time + 0.7; g.fx.blood?.(o.x, o.y, 0, 0, 0.4); } }
  win(o, D) { const g = this.g, T = g.time + 4.5; o.bitT = T; o.stunT = Math.max(o.stunT || 0, T + 0.4); D.max = Math.max(D.max, D.t + 4.5); if (o.ai) o.ai.morale = (o.ai.morale ?? 1) - 0.3; this.drop(o, D); g.audio?.speak('qaliri', 'pain', o.x, o.y, o.id % 8); g.fx.dustStep(o.x, o.y, 0xc8b08a); }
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
