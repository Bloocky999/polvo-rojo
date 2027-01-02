// Granada aturdidora M84: destello y estampido. No mata; ciega y ensordece a quien la ve o la tiene al lado, sea del bando que sea. Un muro la para.
// a.stunT: hasta cuándo dura · a.stunK: cuánto le ha dado (0 a 1)
import { clamp, srnd as rnd, dist, angDiff } from '../core/util.js';
export const FUSE = 1.7, OPEN = 9, ROOM = 11; // s de espoleta y m de alcance, al aire libre y bajo techo
// los del equipo saben cuándo va a estallar la suya: miran a otro lado y abren la boca (a.brace9: hasta cuándo)
export const brace = (L, t) => { for (const a of L) if (a.alive) a.brace9 = t; };
// cuánto le afecta a uno, de 0 a 1
export function stunOn(g, a, x, y, z) {
  if (!a.alive || a.god || a.ghost || (a.veh && a.veh.def.body.ifv)) return 0; const W = g.world, R = W.indoor(x, y) ? ROOM : OPEN, d = dist(a.x, a.y, x, y); if (d > R || !W.losHard(x, y, Math.max(0.35, z + 0.25), a.x, a.y, a.torsoZ)) return 0;
  const see = Math.abs(angDiff(Math.atan2(y - a.y, x - a.x), a.aim)) < 1.25 || d < 1.6 ? 1 : 0.5; return clamp((1.25 - d / R) * see * (a.nvg ? 1.25 : 1) * (a.brace9 > g.time ? 0.09 : 1), 0, 1);
}
export function stunBlast(g, x, y, z, owner, vis) {
  g.humo?.blast(x, y, 2.6); g.audio?.explosion(x, y, z, 0.62, 'stun'); g.fx.flashbang?.(x, y, z);
  for (const a of g.actors) { if (vis ? a !== g.player.a : a.remote && a.human) continue; const k = stunOn(g, a, x, y, z); if (k < 0.12) continue; a.stunT = Math.max(a.stunT || 0, g.time + 1.2 + k * (a.isPlayer ? 3.6 : 5.2)); a.stunK = k; a.supp = 1;
    if (a.isPlayer) { g.audio?.ring?.(k); g.fx.shake(0.35 * k); } else if (!vis) { if (a.act && !a.act.two) a.act = null; if (a.mount && !a.mount.v && k > 0.5) a.mount.dismount(); if (a.gun && a.gun.reload >= 0) a.gun.reload = -1; } }
}
// la IA, aturdida: no ve, no dispara, da tumbos con las manos a la cara. Devuelve true mientras le dure
export function stunned(ai, dt) {
  const a = ai.a, g = ai.g; if (!(a.stunT > g.time)) { if (a.stunK) { a.stunK = 0; if (a.act && a.act.type === 'daze') a.act = null; ai.dets && ai.dets.clear(); ai.reactT = Math.max(ai.reactT || 0, rnd(0.5, 1)); if (!ai.friendly && ai.set && !ai.fear && a.team < 2 && ai.state !== 'combat' && !a.downed) { ai.set('alert'); ai.alertT = 25; } } return false; }
  ai.visible = false; ai.tgt = null; ai.path = null; ai.burst = 0; if (a.bitBy && a.downed) { a.vx = a.vy = a.speed = 0; a.ads = a.sprint = false; return true; } if (a.bitBy) { // aguantando, retrocede y se lleva al perro; cuando cede, se le va el cuerpo hacia él. De rodillas ya no arrastra a nadie
    const D = a.duel, d = a.bitBy, l = Math.hypot(d.x - a.x, d.y - a.y) || 1, w = g.time * 3.1 + a.id, v = D && D.won ? 0 : D && D.ph ? 0.75 : -1.05, c = (d.x - a.x) / l * v, s = (d.y - a.y) / l * v; a.move(dt, c + Math.cos(w) * 0.25, s + Math.sin(w * 0.7) * 0.25, 9, 10); a.aim += Math.sin(w * 1.6) * dt * (D && D.won ? 0.3 : 0.9); a.ads = a.sprint = false; a.crouch = !!(D && D.won); return true; } if (!a.downed && !a.mount && !a.veh && !(a.act && a.act.type === 'daze')) a.act = { type: 'daze', t: 0, dur: 1.2, loop: true }; if (!a.downed && !a.mount && !a.veh) { const w = g.time * 1.7 + a.id * 2.1, v = a.gasV; if (v !== null && v !== undefined) a.move(dt, Math.cos(v + Math.sin(w) * 0.5) * 1.35, Math.sin(v + Math.sin(w) * 0.5) * 1.35, 8, 10); else a.move(dt, Math.cos(w) * 0.35, Math.sin(w * 0.8) * 0.35, 8, 10); a.aim += Math.sin(w * 1.3) * dt * 1.6; a.crouch = a.stunK > 0.55; } a.ads = a.sprint = false; return true;
}
