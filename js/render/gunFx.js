// Lo que se ve en el arma y no es metal frío: el cañón y el supresor al rojo, y los infrarrojos. Va por encima de la luz de la escena, porque
// brilla solo. El láser y la linterna infrarrojos únicamente existen para quien lleva el visor bajado.
import { hotOf } from '../sim/weapons.js';
import { GUNS } from './rig.js';
import { angDiff } from '../core/util.js';
const PX = window.PIXI, cl = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, t) => { const q = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s; return q(16) | q(8) | q(0); };
// color del acero según lo caliente que esté: rojo apagado, rojo vivo y naranja
const steel = (k) => (k < 0.5 ? mix(0x5a0c04, 0xd42a08, k * 2) : mix(0xd42a08, 0xff8a30, k * 2 - 1));
const FROM = { pkm: 0.6, m249: 0.62, m1014: 0.7, svd: 0.66, mk14: 0.76, g19: 0.8 };
export class GunFx {
  constructor(game) { this.g = game; const F = game.renderer.fx; this.hot = new PX.Graphics(); this.hot.blendMode = PX.BLEND_MODES.ADD; this.ir = new PX.Graphics(); F.addChild(this.hot, this.ir); }
  // P: quien mira · nv: cuánto tiene bajado el visor (0 a 1). Devuelve las linternas infrarrojas que hay que encender
  update(P, nv) {
    const g = this.g, H = this.hot, I = this.ir, V = g.renderer.view0, beams = []; H.clear(); I.clear(); this.haze = null; if (!V) return beams; const px = 1 / (V.ppm * Math.min(1, g.renderer.rs || 1)), dark = g.env.dark ?? (g.night ? 1 : 0), t = g.time;
    for (const a of g.actors) {
      const R = a.rig; if (!R || a.asleep || a.gone || !a.alive || (a.ride && a.ride.hide)) continue; const drawn = R.root.visible && R.root.renderable !== false;
      if (drawn && R.root.alpha > 0.05) this.glow(a, R, H, R.root.alpha, dark, nv, a === P);
      const on = nv > 0.02 ? a.irOn : 0; if (!on) continue; const L = GUNS[R.gunId] || GUNS.m4, X = a._dx ?? a.x, Y = a._dy ?? a.y;
      // la linterna va con la mirada, como la blanca: ni el balanceo de la carrera ni el propio cuerpo la tapan
      if (on & 2 && a.x > V.x0 - 60 && a.x < V.x0 + V.vw + 60 && a.y > V.y0 - 60 && a.y < V.y0 + V.vh + 60) beams.push({ ir: 1, own: a === P, beam: 1, x: a.lx + Math.cos(a.aim) * 0.5, y: a.ly + Math.sin(a.aim) * 0.5, z: a.muzzleZ, r: 48, color: [1, 1, 1], int: 0.8 * nv, spot: [Math.cos(a.aim), Math.sin(a.aim), 0.995, 0.92], prio: 4 });
      if (on & 1 && !(a.wall > 0.5)) { // sale del arma tal como está dibujada. Si quien lo lleva queda fuera de la pantalla no hay dibujo que seguir: sale de donde está, hacia donde apunta. Apuntando, manda la puntería: a 200 m, un grado son tres metros
        let p = [X + Math.cos(a.aim) * 0.6, Y + Math.sin(a.aim) * 0.6], d = a.aim; if (drawn) { const q = R.gunPoint(L.len * 0.66, -1), e = R.gunPoint(L.len * 0.66 + 20, -1); p = q; d = a.aim + angDiff(Math.atan2(e[1] - q[1], e[0] - q[0]), a.aim) * (1 - cl(R.ads || 0)); } this.laser(I, a, p, d, a.low && !a.isPlayer && !a.ads, nv, px, V, t); }
    }
    return beams;
  }
  // tramo del cañón que asoma, más vivo hacia la recámara, y el supresor. El acero empieza a verse rojo a oscuras; de día hace falta que esté mucho más
  // caliente, y con el visor se nota antes que a simple vista
  glow(a, R, H, vis, dark, nv, me) {
    const M = a.mount, gun = a.glMode ? a.primary : a.gun, h = gun.heat || 0, c = gun.sil ? gun.ch || 0 : 0; if (hotOf(gun) < 0.4) return; const day = 1 - dark, see = (k) => Math.pow(cl((k - 0.52 + 0.16 * nv - 0.05 * dark) / 0.48), 1.6) * (1 - 0.55 * day) * vis, G = GUNS[R.gunId] || GUNS.m4;
    const seg = (A, B, k0, k1, w) => { const n = 5; for (let i = 0; i < n; i++) { const k = k0 + (k1 - k0) * (i + 0.5) / n; if (k < 0.02) continue; const u = i / n, v = (i + 1) / n, col = steel(k), x = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[0] + (B[0] - A[0]) * v, A[1] + (B[1] - A[1]) * v]; for (const [ww, al] of [[w * 4.5, 0.09], [w * 2.2, 0.18], [w, 0.85]]) H.lineStyle({ width: ww, color: col, alpha: al * Math.min(1, k * 1.5) }).moveTo(x[0], x[1]).lineTo(x[2], x[3]); } H.lineStyle(0); };
    let A, B; if (M) { const m = a._mnt || [M.x, M.y, M.aim], L = M.tip || M.len || 1; A = [m[0] + Math.cos(m[2]) * L * 0.5, m[1] + Math.sin(m[2]) * L * 0.5]; B = [m[0] + Math.cos(m[2]) * L, m[1] + Math.sin(m[2]) * L]; seg(A, B, see(h), see(h) * 0.6, 0.032); }
    else { const L = G.pistol ? 40 : G.len, can = R.canAt; A = R.gunPoint(G.pistol ? 36 : L * (FROM[R.gunId] || 0.74), 0); B = R.gunPoint(L - 1, 0); if (!G.pistol || !gun.sil) seg(A, B, see(h), see(h) * 0.55, 0.02); if (c > 0.4 && can && !can.move) { const C = R.gunPoint(L + can.n - 1.5, 0); seg(R.gunPoint(L - 2, 0), C, see(c), see(c) * 0.7, 0.04); B = C; } }
    const k = Math.max(see(h), see(c)); if (k > 0.25 && dark > 0.4) this.g.fx.light(B[0], B[1], 1.3, 1.7, [1, 0.3, 0.1], 0.5 * k * dark, 0.02, 0); if (me) { const z = cl((Math.max(h, c) - 0.5) / 0.4); if (z > 0) this.haze = [A[0], A[1], B[0], B[1], z]; }
  }
  // el haz se ve entero por el polvo del aire, más vivo cerca del arma, y donde da deja un punto. Llega hasta el primer muro o la primera persona
  laser(I, a, p, d, low, nv, px, V, t) {
    const g = this.g, W = g.world, c = Math.cos(d), s = Math.sin(d), z = low ? 0.4 : a.muzzleZ || 1.35, out = Math.max(...[[V.x0, V.y0], [V.x0 + V.vw, V.y0], [V.x0, V.y0 + V.vh], [V.x0 + V.vw, V.y0 + V.vh]].map(([x, y]) => Math.hypot(x - p[0], y - p[1]))) + 1, R = low ? 2.2 : Math.min(300, out); let e = R, hit = low;
    W.trace(p[0], p[1], p[0] + c * R, p[1] + s * R, (i, t0) => { if (i < 0) { e = t0 * R; return true; } if (W.top[i] > z && W.solidAt(i, z) && W.opaqueSeg(i, z, z + 0.01)) { e = t0 * R; hit = true; return true; } return false; });
    for (const o of g.actors) { if (o === a || o.asleep || o.gone || (o.lying && o.alive) || !o.alive || o.veh) continue; const x = o.x - p[0], y = o.y - p[1], u = x * c + y * s; if (u < 0.4 || u > e || Math.abs(-x * s + y * c) > 0.24 || (o.height || 1.7) < z) continue; e = u - 0.12; hit = true; }
    if (e < 0.05) return; const n = 6, w = Math.max(1.9 * px, 0.012), f = nv * (0.9 + 0.1 * Math.sin(t * 61 + a.id * 7)); for (let i = 0; i < n; i++) { const u = e * (i / n) ** 1.4, v = e * ((i + 1) / n) ** 1.4, al = f * (0.62 / (1 + u * 0.022)); I.lineStyle({ width: w * 3, color: 0xffffff, alpha: al * 0.16 }).moveTo(p[0] + c * u, p[1] + s * u).lineTo(p[0] + c * v, p[1] + s * v); I.lineStyle({ width: w, color: 0xffffff, alpha: al }).moveTo(p[0] + c * u, p[1] + s * u).lineTo(p[0] + c * v, p[1] + s * v); }
    I.lineStyle(0); if (hit) { const x = p[0] + c * e, y = p[1] + s * e, r = Math.max(2.2 * px, 0.045); I.beginFill(0xffffff, 0.16 * f).drawCircle(x, y, r * 4).endFill().beginFill(0xffffff, 0.35 * f).drawCircle(x, y, r * 2).endFill().beginFill(0xffffff, f).drawCircle(x, y, r).endFill(); }
  }
}
