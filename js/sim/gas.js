// Lo que reduce sin matar, además de la aturdidora y el táser: gas CS, máscaras, espray de pimienta y bolas de goma. Solo en las operaciones.
//   El gas se reparte como el humo (humo.js): llena la habitación, lo paran las paredes y las puertas cerradas y, si alguien abre una, sale por ahí. Quien
//   lo respira sin máscara (a.gasK, de 0 a 1) llora, tose, no puede pelear y busca por dónde salir.
//   Cada máquina extiende su nube igual; a la gente la gobierna el anfitrión y cada jugador nota la suya en su máquina.
//   a.mask: la lleva puesta · a.gasT: hasta cuándo le escuece
import { dist, angDiff, clamp, srnd as rnd, S as RG } from '../core/util.js';
import { near } from './spatial.js';
export const CS_FUSE = 1.6, SPRAY = 3.4, LIFE = 42, AREA = 90; // s de espoleta · m del espray · s que dura la nube · m² que llena
export class Gas {
  constructor(g) { this.g = g; g.gas = this; this.pre = 'gas'; this.L = []; this.sprays = []; this.n = 1; this.tk = 0; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  acts() { return []; }
  // ---------------------------------------------------------------- el bote
  pop(x, y, z, owner, id) {
    const g = this.g, c = { id: id || this.n++, x, y, t: 0, T: LIFE, by: owner ? owner.id : 0 }; this.n = Math.max(this.n, c.id + 1); this.L.push(c); g.humo.add('cs', x, y, AREA, 8); g.audio?.play('siseo', x, y, { gain: 0.9, wet: 0.3, rate: 1.25 });
    if (this.auth) { g.noise(x, y, 16, 'impact', owner); this.masks(); } return c;
  }
  // cuánto hay en un sitio, de 0 a 1
  at(x, y) { return clamp(this.g.humo.at(x, y, 'cs') * 1.5, 0, 1); }
  // hacia dónde hay menos: lo que busca quien se ahoga. Mira a un paso y más allá, sin atravesar paredes
  out(x, y) { const W = this.g.world; let b = null; for (let a = 0; a < 6.28; a += 0.785) { const c = Math.cos(a), s = Math.sin(a), u = x + c * 0.9, v = y + s * 0.9; if (!W.nav[W.navCell(u, v)]) continue; let f = this.at(u, v); const X = x + c * 2.6, Y = y + s * 2.6; f += W.losHard(x, y, 1.2, X, Y, 1.2) ? this.at(X, Y) * 1.5 : 1.6; f += RG.next() * 0.12; if (!b || f < b.f) b = { f, a }; } return b ? b.a : null; }
  // ---------------------------------------------------------------- máscaras
  has(a) { return !!(a.inv && a.inv.find((i) => i.def.id === 'mascara')); }
  put(a, on) { if (!a.alive || a.downed || !!a.mask === !!on || a.k9) return false; if (a.act && !a.act.soft) return false; const g = this.g; a.act = { type: 'mask', t: 0, dur: on ? 1.05 : 0.7, on, mid: () => { this.setMask(a, on); this.tell(a); } }; g.audio?.foley('cloth', a.x, a.y, 0.9); return true; }
  setMask(a, on) { a.mask = on ? 1 : 0; this.g.audio?.foley('gear', a.x, a.y, 0.6); }
  tell(a) { const N = this.g.net; if (!N) return; if (N.isHost) N.T.broadcast({ t: 'gas', k: 'm', id: a.id, on: a.mask }); else N.toHost({ t: 'opact', id: 'gas:m:' + a.mask, by: a.id }); }
  // los compañeros se la ponen en cuanto hay gas, y se la quitan cuando se va
  masks(wait = 0.3) { for (const m of this.g.squad) if (m.a.alive && !m.a.mask && !m.a.human && !m.a.remote && this.has(m.a)) this.g.later(wait + RG.next() * 0.5, () => this.L.length && !m.a.mask && this.put(m.a, 1)); }
  // ---------------------------------------------------------------- espray: un chorro corto a la cara
  spray(by, ang) {
    const g = this.g, it = by.inv && by.inv.find((i) => i.def.id === 'pimienta'); if (!it && !by.remote) return 'El espray está vacío'; if (it) { it.uses = (it.uses ?? 6) - 1; if (it.uses <= 0) it.parent.remove(it); } this.jet(by, ang); if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'gas', k: 's', id: by.id, a: +ang.toFixed(2) }); g.noise(by.x, by.y, 7, 'door', by); let n = 0;
    for (const o of near(g, by.x, by.y, SPRAY)) { if (o === by || !o.alive || o.k9 || (o.team === 0 && !o.captive && !(o.sp && o.sp.civ))) continue; const d = dist(o.x, o.y, by.x, by.y); if (d > SPRAY || Math.abs(angDiff(Math.atan2(o.y - by.y, o.x - by.x), ang)) > 0.3 + 0.12 / Math.max(0.4, d) || !g.world.los(by.x, by.y, 1.5, o.x, o.y, 1.5)) continue; n++; if (o.mask) continue; o.pepT = g.time; o.gasK = 1; o.gasT = g.time + 7; this.choke(o, 7, by); } return n ? '' : 'No le ha dado a nadie';
  }
  jet(a, ang) { this.sprays.push({ a, ang, t: 0 }); this.g.audio?.play('spray', a.x, a.y, { gain: 1, wet: 0.2 }); }
  // ---------------------------------------------------------------- bola de goma: un golpe que dobla a cualquiera. De cerca y a la cabeza puede matar; los compañeros de IA apuntan bajo y no
  bean(a, part, b) {
    const g = this.g, by = b.owner, d = by ? dist(a.x, a.y, by.x, by.y) : 9, plate = a.health.plateClass && (part === 'thorax' || part === 'stomach'); g.audio?.impact(plate ? 'plate' : 'flesh', a.x, a.y, 1.1, false); a.supp = 1; a.beanT = g.time; g.events.emit('flinch', a, Math.atan2(b.dy, b.dx), false); a.vx += b.dx * 2.1; a.vy += b.dy * 2.1; if (a.remote && a.human) { g.net?.isHost && g.net.T.broadcast({ t: 'gas', k: 'b', id: a.id }); return; }
    if (part === 'head') { const casco = a.health.helmet; if (!casco && d < 5 && !(by && by.ai) && RG.next() < (b.w?.air ? 0.1 : 0.3)) { a.health.cause = 'bola de goma en la cabeza, a quemarropa'; a.die(Math.atan2(b.dy, b.dx), by); return; } } const k = (b.w?.blow || 1) * (part === 'head' ? 1.5 : plate ? 0.5 : part === 'armL' || part === 'armR' || part === 'legL' || part === 'legR' ? 0.8 : 1.15); a.health.pain = Math.min(1, (a.health.pain || 0) + 0.45 * k);
    if (a.act && !a.act.two && !a.isPlayer) a.act = null; a.stunT = Math.max(a.stunT || 0, g.time + 2.1 * k); a.stunK = Math.max(a.stunK || 0, 0.6 * k); g.audio?.speak?.('qaliri', 'pain', a.x, a.y, a.id % 8, { woman: a.kit.lady ? 1 : 0 }); if (a.ai && by) { a.ai.reactT = Math.max(a.ai.reactT || 0, 1); this.ask(a, by, 0.7); if (a.ai.op && a.ai.scare) a.ai.scare(1); }
  }
  // tras el golpe o con los ojos ardiendo, piensa si merece la pena seguir
  ask(a, by, w) { const g = this.g; if (!g.raid || !this.auth) return; g.later(w + rnd(0, 0.5), () => a.alive && !a.downed && a.ai && g.hostiles.includes(a.ai) && g.raid.press(a, by, 3)); }
  choke(a, s, by) { const g = this.g; if (a.isPlayer) return; if (!this.auth) return; a.stunT = Math.max(a.stunT || 0, g.time + s); a.stunK = Math.max(a.stunK || 0, 0.5); a.supp = 1; if (by) this.ask(a, by, 0.9); }
  cough(a) { if (g9(a) > this.g.time) return; a.cofT = this.g.time + rnd(1.5, 3.4); this.g.audio?.play(a.kit && (a.kit.lady || a.kit.woman) ? 'tos_m' : 'tos_h', a.x, a.y, { gain: a.isPlayer ? 0.5 : 0.85, wet: 0.35, rate: 0.94 + (a.id * 37 % 13) / 100 }); }
  // ---------------------------------------------------------------- cada fotograma
  update(dt) {
    const g = this.g; for (const s of this.sprays) s.t += dt; if (this.sprays.length) this.sprays = this.sprays.filter((s) => s.t < 0.9); if (!this.L.length && !this.any) return;
    for (const c of this.L) { c.t += dt; if (c.t < 15 && (c.hs = (c.hs ?? 0.9) - dt) <= 0) { c.hs = 0.75; g.audio?.play('siseo', c.x, c.y, { gain: 0.55 * (1 - c.t / 17), wet: 0.3, rate: 1 + c.t * 0.01 }); } } this.L = this.L.filter((c) => c.t < c.T);
    if ((this.tk += dt) < 0.2) return; const q = this.tk; this.tk = 0; this.any = 0; if (this.auth) this.masks(0.1);
    for (const a of g.actors) { if (!a.alive || a.god || a.ghost || a.k9 || a.veh) continue; const d = a.mask ? 0 : this.at(a.x, a.y), k0 = a.gasK || 0; if (!d && !k0) continue; this.any = 1; a.gasK = clamp(d > 0.12 ? k0 + q * (0.5 + d * 0.9) : k0 - q * (a.gasT > g.time ? 0 : 0.11), 0, 1); if (a.gasK > 0.3) this.cough(a); else if (!a.gasK) a.gasV = null;
      if (a.isPlayer || a.human || a.remote || !this.auth) continue; a.gasV = a.gasK > 0.2 && d > 0.1 ? this.out(a.x, a.y) : null; if (a.gasK > 0.38) { this.choke(a, 1.1); if (a.team === 1 && g.raid && !((a.askT || 0) > g.time)) { a.askT = g.time + 2.4; const by = g.raid.team.filter((z) => !z.downed && dist(z.x, z.y, a.x, a.y) < 16).sort((p, r) => dist(p.x, p.y, a.x, a.y) - dist(r.x, r.y, a.x, a.y))[0]; if (by) this.ask(a, by, 0.2); } } }
    if (!this.L.length && this.auth) for (const m of g.squad) if (m.a.mask && !m.a.human && !m.a.remote && !m.a.busy && !m.a.act) this.put(m.a, 0);
  }
  // ---------------------------------------------------------------- red
  act(id, by) { const [, k, v] = id.split(':'); if (k === 'm') { by.mask = +v ? 1 : 0; this.tell(by); return ''; } if (k === 's') return this.spray(by, +v); return ''; }
  onNet(m) { const a = this.g.actors.find((o) => o.id === m.id); if (!a) return; if (m.k === 'm') { if (a !== this.g.player.a) a.mask = m.on; } else if (m.k === 's') { if (a !== this.g.player.a) this.jet(a, m.a); } else if (m.k === 'b' && a.isPlayer) { a.stunT = this.g.time + 1.6; a.stunK = 0.3; a.health.pain = Math.min(1, (a.health.pain || 0) + 0.4); this.g.fx.shake(0.3); } }
  pack() { return this.L.length ? this.L.map((c) => [c.id, +c.x.toFixed(2), +c.y.toFixed(2), +c.t.toFixed(1)]) : undefined; }
  load(L) { for (const [id, x, y, t] of L || []) if (!this.L.some((c) => c.id === id || dist(c.x, c.y, x, y) < 0.8)) { const c = this.pop(x, y, 0.1, null, id); c.t = t; } }
}
const g9 = (a) => a.cofT || 0;
