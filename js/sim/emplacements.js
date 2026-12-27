// Emplazamientos de armas fijas (PKM en trípode, DShKM en afuste bajo): sector de tiro limitado,
// velocidad de giro finita, cinta de munición real y puesto del tirador. Lo pueden usar la IA
// y el operador (E para montar / desmontar).
import { clamp, angDiff } from '../core/util.js';
import { makeGun, coolGun } from './weapons.js';

// w: arma · n, s: nombre con y sin trípode · z: altura del cañón · len: hasta la boca · seatD: a cuánto se pone el tirador · low: se tira agachado · go: sonido al cogerla · port: se puede recoger y llevar
// dónde agarra cada mano (derecha, izquierda) y dónde está la boca, medidos desde el pivote, según el arma. Las de pala, con las dos manos detrás; la PKM y
// la M240, que llevan su culata, la derecha en la empuñadura y la izquierda encima de la culata
export const GRASP = { pkm_t: [[-0.265, 0.03], [-0.44, -0.035]], m240_t: [[-0.25, 0.03], [-0.47, -0.035]], dshk: [[-0.42, 0.045], [-0.42, -0.045]], m2: [[-0.455, 0.07], [-0.455, -0.07]] };
const TIP = { pkm_t: 0.62, m240_t: 0.615, dshk: 1.12, m2: 1.18 };
export const EMPK = {
  pkm: { w: 'pkm_t', n: 'PKM en trípode', s: 'PKM', z: 0.82, len: 0.95, seatD: 0.66, low: 1, go: 'rl_pkm_go' },
  dshk: { w: 'dshk', n: 'DShK 12,7', s: 'DShK', z: 1.05, len: 1.25, seatD: 0.62, go: 'rl_dshk_go' },
  m2t: { w: 'm2', n: 'M2 en trípode', s: 'M2', z: 0.95, len: 1.25, seatD: 0.64, low: 1, go: 'rl_m2_go', port: 1 },
  m240: { w: 'm240_t', n: 'M240B en trípode', s: 'M240B', z: 0.8, len: 0.98, seatD: 0.66, low: 1, go: 'rl_m240_go', port: 1 },
};
// cómo se le llama al dar una orden: «la M2 en trípode», «la M2 del Humvee M1025», «la torre del BMP-1»
export const gunName = (M) => { if (!M.v) return 'la ' + (EMPK[M.kind] || EMPK.pkm).n; const n = M.v.def.name.replace(/ · .*/, ''); return M.list ? `la torre del ${n}` : `la ${{ m2: 'M2', dshk: 'DShK', pkm: 'PKM' }[M.o.kind] || 'ametralladora'} del ${n}`; };
export class Emplacement {
  // o: { x, y, dir, arc: [desde, hasta] relativos a dir (rad), kind: 'pkm' | 'dshk', id }
  constructor(game, o) {
    this.g = game; this.id = o.id; this.kind = o.kind; this.x = o.x; this.y = o.y; this.dir = o.dir;
    this.arc = o.arc || [-1.0, 1.0]; this.aim = o.dir; this.user = null;
    const K = (this.K = EMPK[o.kind] || EMPK.pkm); this.gun = makeGun(K.w); this.w = this.gun.w; this.z = K.z; this.len = K.len; this.seatD = K.seatD; this.port = K.port || 0;
    this.recoil = 0; if (o.z) { this.z = o.z; this.up = 1; } // sobre un parapeto: se maneja de pie
  }
  get low() { return !!this.K.low && !this.up; } // el tirador va agachado
  get seat() { return [this.x - Math.cos(this.aim) * this.seatD, this.y - Math.sin(this.aim) * this.seatD]; }
  get seatRest() { return [this.x - Math.cos(this.dir) * this.seatD, this.y - Math.sin(this.dir) * this.seatD]; }
  // límites del sector, en absoluto
  clampAng(a) { const r = clamp(angDiff(a, this.dir), this.arc[0], this.arc[1]); return this.dir + r; }
  covers(x, y) { const r = angDiff(Math.atan2(y - this.y, x - this.x), this.dir); return r >= this.arc[0] - 0.05 && r <= this.arc[1] + 0.05; }
  free() { return !this.over && !this.k9 && (!this.user || !this.user.alive); } // volcada, o todavía rodando, no la usa nadie
  mount(actor) {
    if (!this.free() || actor.mount) return false;
    this.user = actor; actor.mount = this; actor.vx = actor.vy = 0; actor.sprint = false; actor.crouch = this.low;
    this.g.audio?.foley(this.K.go, this.x, this.y, 0.9);
    return true;
  }
  dismount() { const a = this.user; if (!a) return; a.mount = null; this.user = null; }
  // giro hacia el ángulo deseado con velocidad limitada; devuelve el ángulo resultante
  traverse(want, dt) { const t = this.clampAng(want), d = angDiff(t, this.aim), m = this.w.traverse * dt; this.aim += clamp(d, -m, m); return this.aim; }
  update(dt) {
    const u = this.user;
    if (u && (!u.alive || u.mount !== this)) { this.user = null; }
    if (this.user) { const [sx, sy] = this.seat; u.px = u.x; u.py = u.y; u.x += (sx - u.x) * Math.min(1, dt * 14); u.y += (sy - u.y) * Math.min(1, dt * 14); u.aim = this.aim; if (!u.isPlayer && !u.remote) u.crouch = this.low; }
    this.recoil = Math.max(0, this.recoil - dt * 12); if (!this.user) coolGun(this.gun, dt);
  }
  // elevación para tirar hacia un punto donde no hay nadie. Quien maneja un arma alta ve por encima de los parapetos: si entre medias, o justo
  // detrás del punto marcado, hay algo más bajo que el cañón, levanta lo justo para que la bala lo libre. Si lo marcado es el propio obstáculo,
  // tira a él. slope: la elevación sin corregir
  sight(ang, d, slope) {
    const W = this.g.world, c = Math.cos(ang), s = Math.sin(ang), top = (r) => { const i = W.idx(this.x + c * r, this.y + s * r); return i < 0 ? 99 : W.block[i] || W.top[i] > 0.3 ? W.top[i] : 0; }; let L = Math.min(d * 1.7, d + 22);
    if (top(d) > 0.3) { L = d; while (L > 0.8 && top(L) > 0.3) L -= 0.12; } let need = slope; for (let r = 0.8; r < L; r += 0.12) { const h = top(r); if (h <= 0.3 || (r < 4 && !this.v && h <= this.z + 0.4)) continue; /* los sacos de su puesto no cuentan: se tira entre ellos (ballistics.js) */ if (h > this.z - 0.06) break; need = Math.max(need, (h + 0.12 - this.z) / r); } return need;
  }
  // boca del cañón tal como está dibujado: de ahí salen el fogonazo y los gases
  get tip() { return TIP[this.w.id] || this.len; }
  // empuñaduras en el mundo (para las manos del tirador)
  hands() { const c = Math.cos(this.aim), s = Math.sin(this.aim); return (GRASP[this.w.id] || GRASP.m2).map(([u, v]) => [this.x + c * u - s * v, this.y + s * u + c * v]); }
}
