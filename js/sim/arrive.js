// La llegada: una escena corta (va por dentro del vehículo, la dibuja render/approach.js) y después la parte que ya es partida: el helicóptero
// que baja hasta el suelo, el Humvee que entra por la calle o la caída en paracaídas, que se dirige. Nadie aparece de la nada en su sitio.
// Todas las máquinas llevan la misma cuenta (t) y con ella salen iguales el helicóptero, la altura de cada paracaídas y quién baja cuándo; el
// anfitrión corrige el reloj de los demás. Cada jugador mueve su propio paracaídas; el Humvee y la IA son cosa del anfitrión.
import { clamp, dist, angDiff, srnd as rnd } from '../core/util.js';
import { gesture } from './gestures.js';
import { homeward } from './homeward.js';
import { SEATS } from './zeusCat.js';
export const SCENE = { pie: 11, hum: 13.5, helo: 14.5, par: 13.5 }; // segundos de escena
// plazas del Black Hawk: [x, y, hacia dónde mira]. Los seis primeros van sentados en el borde de las puertas, con las piernas fuera
export const HSEAT = [[0.62, 1.0, 1], [0.62, -1.0, -1], [-0.1, 1.0, 1], [-0.1, -1.0, -1], [-0.82, 1.0, 1], [-0.82, -1.0, -1], [0.25, 0.28, 1], [-0.55, -0.28, -1]];
export const FLY = 12.5, HOVER = 0.84, FAR = 165; // s desde que se ve el helicóptero hasta que toca tierra · en qué parte de ese tiempo queda en estacionario sobre el punto · m de aproximación
const FALL = 5.3, TOP = 112, OPEN = 1.6, GAP = 0.6; // m/s, m, s hasta que se abre, s entre un salto y el siguiente
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// ---- vuelo del Black Hawk, igual para la llegada y para la evacuación (evac.js). e: { x, y, dir } del sitio donde se posa
// dónde está a cada fracción del vuelo: [x, y, z]. sw: por qué lado viene la curva
export function heliPath(e, u, sw) { const c = Math.cos(e.dir), s = Math.sin(e.dir), k = clamp(1 - u / HOVER, 0, 1), d = FAR * k * k, w = sw * 78 * k * k * k * (1.6 - 0.6 * k), z = u < HOVER ? 3.4 + 34 * Math.pow(k, 1.25) : 3.4 * (1 - ease((u - HOVER) / (1 - HOVER))); return [e.x - c * d - s * w, e.y - s * d + c * w, z]; }
export const heliNew = (e) => ({ x: 0, y: 0, z: 40, h: e.dir, pit: 0, rol: 0, v: 0, n: 0 });
// llega en curva desde lejos, frena con el morro alto, se queda un momento en el aire y baja despacio los últimos metros
export function heliIn(H, e, T, dt, sw) {
  const u = clamp(T / FLY, 0, 1), P = heliPath(e, u, sw), Q = heliPath(e, Math.max(0, u - 0.01), sw), N = heliPath(e, Math.min(1, u + 0.01), sw), vx = (N[0] - Q[0]) / 0.02 / FLY, vy = (N[1] - Q[1]) / 0.02 / FLY, v = Math.hypot(vx, vy), fly = clamp((v - 2.5) / 6, 0, 1), course = v > 0.5 ? Math.atan2(vy, vx) : e.dir, h0 = H.h, hov = u > HOVER ? 1 : 0;
  const want = e.dir + angDiff(course, e.dir) * ease(fly) + (1 - fly) * 0.035 * Math.sin(T * 1.3) * (u < 0.985 ? 1 : 0); H.h = T < 0.1 || !H.on ? want : h0 + clamp(angDiff(want, h0), -dt * 1.1, dt * 1.1); H.on = 1; const turn = angDiff(H.h, h0) / dt, sway = (1 - fly) * (1 - ease((u - 0.95) / 0.05));
  H.x = P[0] + 0.16 * sway * Math.sin(T * 1.7); H.y = P[1] + 0.16 * sway * Math.sin(T * 1.23 + 1); H.z = P[2]; H.v = v; const pit = u < 0.12 ? -0.04 + 0.16 * (u / 0.12) : hov ? 0.05 * (1 - (u - HOVER) / (1 - HOVER)) : 0.12 + 0.13 * ease((u - 0.5) / 0.22) * (1 - ease((u - 0.76) / 0.08)); H.pit += (pit - H.pit) * Math.min(1, dt * 3); H.rol += (clamp(turn * v * 0.02, -0.3, 0.3) + 0.02 * sway * Math.sin(T * 1.9) - H.rol) * Math.min(1, dt * 3);
}
// posado. q: segundos desde que tocó tierra
export function heliSit(H, e, q, dt) { const b = Math.exp(-q * 5); H.x = e.x; H.y = e.y; H.z = 0; H.h = e.dir + angDiff(H.h, e.dir) * Math.exp(-dt * 6); H.v = 0; H.pit = 0.03 * b * Math.cos(q * 14); H.rol = 0; }
// despega recto, gira sobre sí mismo hacia el campo mientras sube, baja el morro y se va. q: segundos desde que levanta
export function heliOut(H, q, dt, sw) { if (H.h0 === undefined) { H.h0 = H.h; H.tn = -sw; } const tu = ease((q - 1.1) / 4.2), h1 = H.h; H.h = H.h0 + H.tn * 2.5 * tu; H.v = Math.min(36, H.v + dt * 6 * ease((q - 2.2) / 2)); H.z = 2.6 * ease(q / 1.6) + 1.15 * Math.max(0, q - 1.8) ** 1.7; H.z = Math.min(55, H.z); const turn = angDiff(H.h, h1) / dt; H.pit += (-0.2 * ease((q - 1.8) / 1.6) * (1 - 0.6 * ease((q - 6) / 3)) - H.pit) * Math.min(1, dt * 3); H.rol += (clamp(turn * (4 + H.v) * 0.022, -0.36, 0.36) - H.rol) * Math.min(1, dt * 3); H.x += Math.cos(H.h) * H.v * dt; H.y += Math.sin(H.h) * H.v * dt; }
export class Arrival {
  constructor(g, e) {
    this.g = g; g.arr = this; this.e = e; this.k = e.k; this.t = 0; this.S = SCENE[e.k]; this.L = [...g.humans, ...g.squad.map((m) => m.a)]; this.skips = new Set(); this.over = false; this.said = {}; this.syncT = 1; this.H = null; this.dust = 0;
    this.L.forEach((a, i) => { a.ride = { i, z: 0, st: 0, hide: 1 }; a.ghost = true; });
    // en paracaídas el perro no salta solo: va en un arnés, sujeto al pecho de un operador (un jugador si lo hay)
    if (this.k === 'par') for (const d of this.L) { if (!d.k9) continue; const free = (o) => !o.k9 && !o.ride.dog, o = g.humans.find((q) => q.ride && free(q)) || this.L.find(free); if (o) { o.ride.dog = d; d.ride.car = o; } } if (this.k === 'hum') this.load(); if (this.k === 'par') this.L.forEach((a, i) => { const r = i ? 5 + (i % 3) * 2.2 : 0, q = i * 2.4; a.ride.off = [Math.cos(q) * r, Math.sin(q) * r]; a.ride.vx = a.ride.vy = 0; });
  }
  get host() { return !this.g.net || this.g.net.isHost; } get scene() { return this.t < this.S; } get T() { return this.t - this.S; }
  // mientras no se ha llegado, ni mensajes de la misión ni interfaz
  get busy() { return !this.over; }
  mine() { return this.g.player.a.ride || null; }
  // la voz suena en cada máquina por su cuenta: todas llevan el mismo reloj
  voice(k, x, y, headset = true) { if (this.said[k]) return; this.said[k] = 1; const g = this.g, f = g.net && g.net.raw ? g.net.raw.speak : (...a) => g.audio?.speak?.(...a); f('varan', k, x ?? g.player.a.x, y ?? g.player.a.y, 0, { headset, gain: 1.1 }); }
  // ---------------------------------------------------------------- saltarse la escena: solo, al momento; en red, cuando lo piden todos
  skip(a) { if (!this.scene || this.t > this.S - 0.7) return; const g = this.g; if (!this.host) { this.asked = 1; g.net.toHost({ t: 'arr', by: a.id }); return; } this.skips.add(a); const L = g.humans.filter((h) => h.alive && !h.gone); if (L.every((h) => this.skips.has(h))) { this.t = this.S - 0.7; this.send(); } else this.share = 1; }
  send() { const g = this.g; if (g.net && g.net.isHost) g.net.toReady({ t: 'arr', T: +this.t.toFixed(2), n: this.skips.size, o: this.over ? 1 : 0 }); }
  apply(m) { if (Number.isFinite(m.T)) { const d = m.T - this.t; this.t += Math.abs(d) > 0.45 ? d : d * 0.2; } this.asks = m.n || 0; }
  // ---------------------------------------------------------------- cada paso
  update(dt) {
    const g = this.g; if (this.gone) return; this.t += dt; if (this.host && (this.syncT -= dt) <= 0) { this.syncT = this.share ? 0.1 : 1; this.share = 0; this.send(); }
    if (this.scene) { const c = this.cue(); if (c) this.voice(c); if (this.k !== 'hum') for (const a of this.L) if (a.ride) { a.vx = a.vy = a.speed = 0; a.px = a.x; a.py = a.y; } return; }
    if (!this.in) { this.in = 1; this.enter(); } this[this.k](this.T, dt); if (!this.over && this.done()) this.finish();
  }
  // qué se oye y en qué momento
  cue() { const t = this.t, C = { helo: [[1, 'base_go'], [this.S - 5.4, 'air_short']], hum: [[1, 'base_go'], [this.S - 5, 'ride_in']], par: [[0.8, 'base_go'], [this.S - 7.4, 'jump_in'], [this.S - 2.6, 'jump_go']], pie: [[1.2, 'base_go']] }[this.k]; for (const [s, k] of C) if (t >= s && t < s + 0.6 && !this.said[k]) return k; return ''; }
  enter() { if (this.k === 'pie') return; for (const a of this.L) if (a.ride) a.ride.st = 1; }
  done() { return this.L.every((a) => !a.ride || !a.alive || a.gone) && (this.k !== 'hum' || this.stop); }
  finish() { const g = this.g; this.over = true; this.overT = g.time; if (this.host) this.send(); g.events.emit('arrived', this); }
  // alguien pone el pie en el suelo: vuelve a ser dueño de sí mismo
  free(a, x, y, face) {
    const g = this.g, W = g.world, R = a.ride; if (!R) return; a.ride = null; if (!a.remote || !g.net) { const n = W.nearestNav(x, y, 8); if (n >= 0) [x, y] = W.navXY(n); a.x = a.px = x; a.y = a.py = y; a.vx = a.vy = 0; if (face !== undefined) a.aim = face; } a.zs = null; a.indoor = W.indoor(a.x, a.y);
    if (a.ai) { a.ai.path = null; a.ai.home = { x, y, dir: a.aim }; } g.later(1.2, () => { if (!a.ride) a.ghost = false; }); if (a === g.player.a) { this.me = g.time; g.events.emit('landed', this); }
  }
  noise(r, dt) { if (!this.host || (this.nT = (this.nT || 0) - dt) > 0) return; this.nT = 1.6; const a = this.g.humans[0]; this.g.noise(this.H ? this.H.x : a.x, this.H ? this.H.y : a.y, r, 'engine', a); }
  // ---------------------------------------------------------------- a pie: la escena termina donde empieza la partida
  pie() { for (const a of this.L) if (a.ride && !a.ride.ev) this.free(a, a.x, a.y, this.e.dir); }
  // ---------------------------------------------------------------- Black Hawk
  // baja de fuera del mapa en una curva suave, se posa, bajan de dos en dos, y se va girando hacia el campo
  helo(T, dt) {
    const e = this.e, W = this.g.world, H = this.H || (this.H = heliNew(e)), nOut = Math.ceil(this.L.length / 2), off = FLY + 0.9 + nOut * 0.6 + 2.4, sw = Math.abs(Math.sin(e.dir)) > 0.5 ? (e.x > W.wm / 2 ? 1 : -1) * Math.sign(Math.sin(e.dir)) : (e.y > W.hm / 2 ? -1 : 1) * Math.sign(Math.cos(e.dir));
    if (T < FLY) heliIn(H, e, T, dt, sw); else if (T < off) { heliSit(H, e, T - FLY, dt); if (!H.dn) { H.dn = 1; this.voice('air_go', e.x, e.y, true); this.g.audio?.foley?.('bodyfall', e.x, e.y, 1.4); } } else { if (!H.up) { H.up = 1; H.t0 = T; this.voice('air_off'); } const q = T - H.t0; heliOut(H, q, dt, sw); if (q > 15) { this.gone = 1; this.H = null; this.dust = 0; return; } }
    this.dust = H.z < 16 ? Math.pow(1 - H.z / 16, 1.4) : 0; if (T > FLY * 0.35 && T < off + 5) this.noise(125, dt);
    const hc = Math.cos(H.h), hs = Math.sin(H.h); for (const a of this.L) { const R = a.ride; if (!R || R.ev) continue; const S = HSEAT[R.i % 8], q = (T - FLY - 0.55 - 0.6 * (R.i >> 1)) / 0.6, out = clamp(q, 0, 1), lx = S[0] + 0.5 * ease(out), ly = S[1] + S[2] * (2.5 + (R.i >> 1) * 0.5) * ease(out); R.z = H.z; R.hide = q < 0.18 ? 1 : 0; R.q = q; const x = H.x + hc * lx - hs * ly, y = H.y + hs * lx + hc * ly;
      if (q >= 1) { this.free(a, x, y, H.h + S[2] * 1.35); continue; } a.vx = q > 0.15 ? (x - a.x) / dt : 0; a.vy = q > 0.15 ? (y - a.y) / dt : 0; a.px = q > 0 ? a.x : x; a.py = q > 0 ? a.y : y; a.x = x; a.y = y; a.speed = Math.hypot(a.vx, a.vy); a.crouch = q > 0.2; if (!a.isPlayer && !a.human) a.aim = H.h + S[2] * 1.57; }
  }
  // ---------------------------------------------------------------- Humvee: un vehículo de verdad, con su conductor, que entra por la calle
  load() {
    const g = this.g, e = this.e, V = g.vehicles, n = this.L.length, type = n > 7 ? 'truck' : 'humvee_cargo', v = (this.car = V.add({ type, x: e.from[0], y: e.from[1], h: e.dir, color: 1 })); v.edge = 1; v.zeus = 1; v.fuel = v.def.fuel; v.dirty = true;
    const Q = type === 'truck' ? [5, 9, 4, 8, 3, 7, 2, 6, 1] : [4, 7, 3, 6, 2, 5, 1]; for (const a of this.L) { const i = a.k9 ? Q.findIndex((q) => v.def.seats[q].gun === undefined) : 0, s = Q.splice(Math.max(0, i), 1)[0]; V.sit(v, s, a); if (a.ai) a.ai.seat = [v, s]; } // el perro, nunca a la ametralladora
    if (this.host) { const ai = g.zeus.unit('s_rifle', e.x, e.y, e.dir); if (ai) { V.sit(v, 0, ai.a); ai.seat = [v, 0]; ai.a.dlv = 1; ai.a.noRec = 1; ai.a.ghost = true; this.drv = ai; } }
  }
  hum(T, dt) {
    const g = this.g, V = g.vehicles, v = this.car, e = this.e; for (const a of this.L) if (a.ride && !a.ride.ev) { a.ride = null; a.ghost = false; if (a === g.player.a) { this.me = g.time; g.events.emit('landed', this); } } if (this.drv) this.drv.a.ghost = false; if (!this.host) { if (!this.stop && T > 2 && (v.speed < 0.3 && dist(v.x, v.y, e.x, e.y) < 6 || T > 14)) this.stop = 1; if (this.stop && T > 40) this.gone = 1; return; }
    const d = dist(v.x, v.y, e.x, e.y), lost = v.dead || v.over || !(v.driver && v.driver.alive); if (!this.go) { this.go = 1; V.driveTo(v, e.x, e.y, { L: [e.from, [e.x, e.y]], max: 9 }); v.vx = Math.cos(e.dir) * 8.5; v.vy = Math.sin(e.dir) * 8.5; v.gear = 2; /* ya venía rodando */ }
    if (!this.stop) { if (!v.pilot && d > 3 && !lost && T > 1 && v.speed < 0.3) { this.try = (this.try || 0) + dt; if (this.try > 1) { this.try = 0; this.n = (this.n || 0) + 1; V.driveTo(v, e.x, e.y, { L: [[v.x, v.y], [e.x, e.y]], max: 7 }); } } if (d < 2.6 || (d < 9 && !v.pilot && v.speed < 0.4) || lost || (this.n || 0) > 3) { this.stop = T; v.pilot = null; this.voice('driver'); for (const m of g.squad) if (m.command && m.a.alive && !m.human) m.command('dismount'); this.send(); } return; }
    // vacío, da la vuelta y se va por donde ha venido; si alguien se queda dentro, espera
    const left = v.seats.some((a, i) => a && i > 0 && a.alive); if (left || lost || T - this.stop < 2.5) { if (lost || T - this.stop > 90) this.gone = 1; return; } if (!this.back) { this.back = T; this.hw = 0; for (const m of g.squad) if (m.command && !m.human && m.a.alive && ['out', 'hold'].includes(m.order.type)) m.order = { type: 'follow' }; } if ((this.hw += dt) >= 0.25) { const c = Math.cos(e.dir), s = Math.sin(e.dir); homeward(V, v, [[(e.x + e.from[0]) / 2, (e.y + e.from[1]) / 2], [e.from[0] + c * 2, e.from[1] + s * 2], [e.from[0] - c * 14, e.from[1] - s * 14]], this.hw); this.hw = 0; }
    const W = g.world; if (v.x < -9 || v.y < -9 || v.x > W.wm + 9 || v.y > W.hm + 9) { const D = v.driver; g.zeus.del({ k: 'v', id: v.id }); if (D && !D.gone) g.zeus.gone(D); this.gone = 1; } else if (T - this.back > 130) { v.rear = v.pilot = null; this.gone = 1; }
  }
  // ---------------------------------------------------------------- paracaídas: cada uno el suyo, con WASD; la IA sigue al primero que ha saltado
  ground(x, y) { const S = this.g.D.survey, X = Math.floor(x), Y = Math.floor(y); if (!S || X < 1 || Y < 1 || X >= S.w - 1 || Y >= S.h - 1) return false; const i = Y * S.w + X; return S.reach[i] && S.H[i] >= 1; }
  // colgado: va donde vaya quien lo lleva y solo mueve la cabeza. En tierra se le suelta y se pone a su lado
  slung(d, R) {
    const o = R.car, g = this.g; if (o.ride && !o.gone && o.alive) { d.px = d.x; d.py = d.y; d.x = o.x; d.y = o.y; d.vx = o.vx; d.vy = o.vy; R.z = o.ride.z; R.on = o.ride.on; d.ghost = true; if (o.ride.c && !d.isPlayer) d.aim = o.ride.c.h; return; }
    const h = o.aim; this.free(d, o.x + Math.cos(h) * 0.9, o.y + Math.sin(h) * 0.9); if (!d.remote) { d.act = { type: 'dogshake', t: 0, dur: 0.9, two: 1 }; d.cry('dog_shake', 1); } if (d.isPlayer && g.fx) g.fx.shake?.(0.2);
  }
  spot(x, y) { if (this.ground(x, y)) return null; for (let r = 1; r < 40; r += 1) for (let k = 0, n = Math.ceil(r * 5); k < n; k++) { const a = k / n * 6.283, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (this.ground(X, Y)) return [X, Y]; } return null; }
  par(T, dt) {
    const g = this.g, W = g.world, e = this.e, lead = g.humans.find((h) => h.alive && !h.gone && !(h.ride && h.ride.car) && !h.k9) || this.L.find((q) => !q.k9) || this.L[0], K = g.sky, inp = this.inp; for (const a of this.L) {
      const R = a.ride; if (!R || R.ev) continue; if (R.car) { this.slung(a, R); continue; } const q = T - R.i * GAP; if (!R.on) { R.on = 1; if (!a.remote) { const b = e.dir; a.x = a.px = clamp(e.x - Math.cos(b) * 34 + R.off[0], 4, W.wm - 4); a.y = a.py = clamp(e.y - Math.sin(b) * 34 + R.off[1], 4, W.hm - 4); R.vx = Math.cos(b) * 5; R.vy = Math.sin(b) * 5; } R.c = { id: ++K.n, k: R.i, kind: 'man', a, hand: 1, t0: g.time - Math.min(0, q), T: 99, h: e.dir, sd: (R.i * 2.399 + 0.7) % 6.283, x: a.x, y: a.y, x1: a.x, y1: a.y, dx: 0, dy: 0, z: TOP, up: 0, st: 1, dog: R.dog }; K.chutes.push(R.c); }
      const c = R.c; if (q < 0) { R.z = TOP; c.t0 = g.time - q; c.x = a.x; c.y = a.y; if (!a.remote) { a.px = a.x; a.py = a.y; } continue; } const fast = q < OPEN ? q / OPEN : 1; R.z = TOP - (q < OPEN ? 13 * q - (13 - FALL) * q * q / (2 * OPEN) : (13 + FALL) / 2 * OPEN + FALL * (q - OPEN)); if (!R.op && q > 0.7) { R.op = 1; g.audio?.foley?.('chute_open', a.x, a.y, a.isPlayer ? 1.2 : 0.7); } c.up = clamp((q - 0.6) / 1.1, 0, 1); c.z = Math.max(0, R.z);
      if (!a.remote) { // se maneja la campana: tarda en responder y siempre avanza algo hacia donde mira
        let wx = 0, wy = 0; if (a.isPlayer && inp && !a.ai) { if (!inp.locked) { wx = (inp.held('KeyD') ? 1 : 0) - (inp.held('KeyA') ? 1 : 0) + (inp.ax || 0); wy = (inp.held('KeyS') ? 1 : 0) - (inp.held('KeyW') ? 1 : 0) + (inp.ay || 0); } const l = Math.hypot(wx, wy); if (l > 1) { wx /= l; wy /= l; } else if (!l) { const D = dist(e.x, e.y, a.x, a.y), k = D > 5 ? 0.55 : D * 0.1; wx = (e.x - a.x) / (D || 1) * k; wy = (e.y - a.y) / (D || 1) * k; } /* sin tocar nada, hacia el centro de la zona */ } else if (a === lead) { const D = dist(e.x, e.y, a.x, a.y), k = D > 5 ? 0.55 : D * 0.1; wx = (e.x - a.x) / (D || 1) * k; wy = (e.y - a.y) / (D || 1) * k; } else { const Q = lead.ride, tx = lead.x + R.off[0] + (Q ? Q.vx * 1.5 : 0), ty = lead.y + R.off[1] + (Q ? Q.vy * 1.5 : 0), D = dist(tx, ty, a.x, a.y); if (D > 0.6) { const k = Math.min(1, D / 6); wx = (tx - a.x) / D * k; wy = (ty - a.y) / D * k; } }
        // cerca del suelo, la campana se va sola hacia un sitio donde se pueda poner el pie
        if (R.z < 26) { if ((R.gT = (R.gT || 0) - dt) <= 0) { R.gT = 0.25; R.to = this.spot(a.x + R.vx * 0.6, a.y + R.vy * 0.6); } if (R.to) { const D = dist(R.to[0], R.to[1], a.x, a.y) || 1, m = clamp(1.25 - R.z / 26, 0.25, 1), k = Math.min(1, D / 2); wx = wx * (1 - m) + (R.to[0] - a.x) / D * k * m; wy = wy * (1 - m) + (R.to[1] - a.y) / D * k * m; } }
        const V = 6.4 * fast, w = g.wind || [0, 0], f = Math.min(1, dt * 1.5); R.vx += (wx * V + w[0] * 0.5 - R.vx) * f; R.vy += (wy * V + w[1] * 0.5 - R.vy) * f; a.px = a.x; a.py = a.y; a.x = clamp(a.x + R.vx * dt, 3, W.wm - 3); a.y = clamp(a.y + R.vy * dt, 3, W.hm - 3); a.vx = R.vx; a.vy = R.vy; a.speed = Math.hypot(R.vx, R.vy); if (!a.isPlayer) a.aim += clamp(angDiff(Math.atan2(R.vy, R.vx), a.aim), -dt * 2, dt * 2); }
      c.x = a.x; c.y = a.y; if (!a.remote) c.h = c.h + angDiff(Math.atan2(R.vy, R.vx), c.h) * Math.min(1, dt * 2); a.ghost = true;
      if (R.z <= 0) { let x = a.x, y = a.y; const p = a.remote ? null : this.spot(x, y); if (p) [x, y] = p; c.st = 2; c.z = 0; c.T = g.time - c.t0; c.hand = 0; this.free(a, x, y); c.x = a.x; c.y = a.y; g.audio?.foley?.('chute_man', c.x, c.y, 1); if (!a.remote) { a.act = null; if (!a.k9) gesture(a, 'chute', { soft: 0 }); /* recoger la campana no se deja a medias */ a.crouch = true; } if (a.isPlayer && g.fx) g.fx.shake?.(0.25); }
    }
    if (this.over && T > 60) this.gone = 1;
  }
}
