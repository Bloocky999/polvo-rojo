// Cuerpo a cuerpo, y solo de una manera: por la espalda y a quien no sabe que estás ahí. Con F, a un paso de un centinela tranquilo que mire a otro lado.
//   · mataleón (kchoke): un brazo le rodea el cuello y el otro cierra. Es el más silencioso y el más lento; te lo llevas unos pasos hacia atrás mientras tanto
//   · cuchillo (kknife): la mano a la boca y la hoja al cuello. Rápido, por si hay otro cerca que esté a punto de volverse; deja sangre
//   · derribo (kfloor): lo coge del cuello de la chaqueta, le hunde la corva, se va al suelo con él y lo ahoga ahí. Suena algo más
// Cuál toca sale de la situación: con otro de los suyos cerca, el cuchillo; si está agachado o sentado, se le tumba; si no, uno u otro. A quien ya está
// alerta, te está mirando o pelea no se le puede hacer. Si te dan o te apartas a medias, se suelta y sabe quién eres.
// Lo decide el anfitrión. El cuerpo se queda donde cae, y quien lo encuentre da la alarma como con cualquier otro.
import { dist, angDiff, clamp } from '../core/util.js';
import { near } from './spatial.js';
export const HOW = { kchoke: { d: 3.4, v: 'kheld', r: 4, gap: 0.47, l: 'Mataleón' }, kknife: { d: 1.8, v: 'kstab', r: 5, gap: 0.44, l: 'Cuchillo por la espalda' }, kfloor: { d: 2.9, v: 'kdrop', r: 8, gap: 0.5, l: 'Derribarlo y ahogarlo' } };
const CALM = { idle: 1, patrol: 1, suspicious: 1, investigate: 1 }, R = 1.45;
export const taking = (a) => !!(a.act && HOW[a.act.type]);
export class Takedown {
  constructor(g) { this.g = g; g.takedown = this; this.pre = 'sil'; this.L = []; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  // ¿se le puede coger por detrás? El invitado no sabe en qué piensa: se fía de lo que ve, y el anfitrión tiene la última palabra
  ok(a, o) {
    const g = this.g; if (!o || o === a || o.team !== 1 || !o.alive || o.downed || o.human || o.gone || o.asleep || o.veh || o.trans || o.mount || o.mort || o.k9 || o.bitBy || o.silBy || (o.sp && (o.sp.vip || o.sp.cap)) || o.stunT > g.time) return false;
    if (dist(a.x, a.y, o.x, o.y) > R || Math.abs(angDiff(Math.atan2(a.y - o.y, a.x - o.x), o.aim)) < 1.85) return false; const h = o.ai;
    if (this.auth ? !h || !CALM[h.state] || h.visible : o.ads || o.speed > 2.4 || g.time - (o.lastShot ?? -99) < 6) return false; return g.world.los(a.x, a.y, 1.2, o.x, o.y, 1.2);
  }
  how(a, o) {
    if (o.sit || o.crouch) return o.id % 2 ? 'kfloor' : 'kknife'; for (const q of near(this.g, o.x, o.y, 11)) if (q !== o && q.team === 1 && q.alive && !q.downed && !q.asleep && dist(q.x, q.y, o.x, o.y) < 11) return 'kknife'; return o.id % 3 === 2 ? 'kfloor' : 'kchoke';
  }
  acts(a) {
    if (a.k9 || a.veh || a.carry || a.busy || a.team !== 0) return []; let b = null, d = R; for (const o of near(this.g, a.x, a.y, 2)) { const e = dist(o.x, o.y, a.x, a.y); if (e < d && this.ok(a, o)) { b = o; d = e; } }
    return b ? [{ id: 'sil' + b.id, x: b.x, y: b.y, r: R, l: HOW[this.how(a, b)].l, d: 0, now: 1 }] : [];
  }
  act(id, by) {
    const g = this.g, o = g.actors.find((q) => q.id === +id.slice(3)); if (!this.auth || !by.alive || by.downed || by.k9 || by.veh || this.L.some((K) => K.a === by)) return ''; if (!this.ok(by, o)) return o && o.alive && !o.silBy ? 'Se ha dado cuenta' : '';
    const k = this.how(by, o); this.begin(by, o, k); g.net?.toReady({ t: 'sil', a: by.id, o: o.id, k }); return '';
  }
  // en la máquina de cada uno: quien ataca se coloca detrás y ya no se mueve hasta acabar
  begin(a, o, k) {
    const g = this.g, H = HOW[k]; if (!a.remote) { a.act = null; if (a.gun.reload >= 0) a.gun.reload = -1; a.ads = a.sprint = false; a.act = { type: k, t: 0, dur: H.d, two: 1, o }; if (g.player && a === g.player.a) { g.player.gHold = false; g.player.gAim = null; } }
    o.silBy = a; o.hush = 1; if (this.auth) { const h = o.ai; h.path = null; h.visible = false; o.act = { type: H.v, t: 0, dur: H.d + 0.4, two: 1 }; if (o.gun.reload >= 0) o.gun.reload = -1; o.ads = o.sprint = false; if (o.sit) { o.sit = null; } this.L.push({ a, o, k, t: 0, lost: 0, aim: o.aim }); }
    g.audio?.foley('rl_cloth', o.x, o.y, 1.1); g.audio?.foley('gear', o.x, o.y, 0.8);
  }
  // quien ataca, en su máquina: se pega a él, y con el mataleón y el derribo tira hacia atrás
  step(a, dt) {
    const A = a.act, o = A.o, H = HOW[A.type]; a.ads = a.sprint = false; a.leanT = 0; if (!o || o.gone) { a.act = null; return; } const aim = o.alive ? o.aim : A.aim ?? a.aim; A.aim = aim; a.aim += angDiff(aim, a.aim) * Math.min(1, dt * 14);
    const t = A.t, back = A.type === 'kchoke' ? (t > 0.16 && t < 0.8 ? 0.42 : 0) : A.type === 'kfloor' ? (t > 0.1 && t < 0.34 ? 0.9 : 0) : 0, x = o.x - Math.cos(aim) * H.gap, y = o.y - Math.sin(aim) * H.gap; let vx = -Math.cos(aim) * back, vy = -Math.sin(aim) * back; if (o.alive) { vx += clamp((x - a.x) * 7, -2.2, 2.2); vy += clamp((y - a.y) * 7, -2.2, 2.2); }
    a.crouch = A.type === 'kfloor' ? t > 0.26 : t > 0.88; a.move(dt, vx, vy, 14, 16); this.beat(a, A);
  }
  // lo que suena, en la máquina de quien lo hace; los demás lo oyen por su cuenta al ver el gesto
  beat(a, A) { const g = this.g, o = A.o, t = A.t, C = { kchoke: [[0.2, 'rl_cloth', 0.8], [0.42, 'gear', 0.5], [0.62, 'rl_cloth', 0.6], [0.86, 'bodyfall', 0.35]], kknife: [[0.24, 'rl_cloth', 0.9], [0.62, 'gear', 0.5]], kfloor: [[0.16, 'gear', 1.1], [0.3, 'bodyfall', 0.7], [0.5, 'rl_cloth', 0.8], [0.72, 'rl_cloth', 0.6]] }[A.type]; A.n = A.n || 0; if (C[A.n] && t >= C[A.n][0]) { g.audio?.foley(C[A.n][1], o.x, o.y, C[A.n][2]); A.n++; } if (A.type === 'kknife' && !A.cut && t > 0.34) { A.cut = 1; this.cut(o); } }
  cut(o) { const g = this.g, s = o.aim + 1.2; g.audio?.impact('flesh', o.x, o.y, 1.4, false); g.fx.blood?.(o.x, o.y, Math.cos(s), Math.sin(s), 1.1); }
  // la víctima, en el anfitrión: no piensa ni se mueve sola
  held(ai, dt) {
    const a = ai.a, by = a.silBy; if (!by) return false; a.vx = a.vy = 0; a.ads = a.sprint = false; ai.visible = false; ai.path = null; a.updateAct(dt); const K = this.L.find((q) => q.o === a); if (!K) { a.silBy = null; return false; }
    const H = HOW[K.k], dx = by.x + Math.cos(K.aim) * H.gap - a.x, dy = by.y + Math.sin(K.aim) * H.gap - a.y; if (K.k !== 'kknife') a.move(dt, clamp(dx * 9, -2.4, 2.4), clamp(dy * 9, -2.4, 2.4), 16, 18); a.aim = K.aim; a.crouch = K.k === 'kfloor' && K.t > 0.26; return true;
  }
  update(dt) {
    for (const K of this.L.slice()) {
      const { a, o } = K, g = this.g, H = HOW[K.k]; K.t += dt / H.d; if (!o.alive || o.gone) { this.end(K); continue; }
      K.lost = a.remote ? (K.t * H.d > 0.7 && !(a.act && HOW[a.act.type]) ? K.lost + dt : 0) : taking(a) ? 0 : 9; if (!a.alive || a.downed || a.gone || (K.lost > 0.35 && K.t < 0.9)) { this.free(K); continue; }
      if (g.time > (K.nz || 0)) { K.nz = g.time + 0.8; g.noise(o.x, o.y, H.r, 'step', a); } if (K.k === 'kknife' && a.remote && !K.cut && K.t > 0.34) { K.cut = 1; this.cut(o); }
      if (K.t >= (K.k === 'kknife' ? 0.72 : 0.9)) { const H2 = o.health; H2.cause = K.k === 'kknife' ? 'degollado' : 'asfixia'; o.lastHit = { part: K.k === 'kknife' ? 'head' : 'thorax', E: 0, dx: 0, dy: 0, pen: K.k === 'kknife' }; o.hush = 1; o.vx = o.vy = 0; H2.dead = true; this.end(K); o.die(K.aim + (K.k === 'kknife' ? 0.6 : Math.PI), a); g.events.emit('takedown', a, o, K.k); }
    }
  }
  end(K) { this.L.splice(this.L.indexOf(K), 1); K.o.silBy = null; if (K.o.act && K.o.act.type === HOW[K.k].v) K.o.act = null; }
  // se le escapa: sabe quién ha sido
  free(K) { const g = this.g, o = K.o, h = o.ai; this.end(K); o.hush = 0; o.stunT = g.time + 0.7; o.stunK = 0.2; if (h) { h.know = { x: K.a.x, y: K.a.y, t: g.time, seen: true, conf: 1 }; h.set('combat'); h.voiceT = 0; h.say?.('alert', 1); } g.net?.toReady({ t: 'sil', a: K.a.id, o: o.id, k: '' }); }
  apply(m) { const g = this.g, a = g.net.byId.get(m.a), o = g.net.byId.get(m.o); if (!a || !o) return; if (!m.k) { o.silBy = null; o.hush = 0; if (taking(a) && !a.remote) a.act = null; return; } this.begin(a, o, m.k); }
}
