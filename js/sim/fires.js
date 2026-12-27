// Morteros y lo que lanzan: granadas explosivas, de humo y de iluminación. El vuelo es balístico de verdad y siempre por la rama alta (más
// de 45°). La granada lleva en la cola de cero a seis anillos de pólvora: se dejan solos los justos para llegar, así que cerca sale floja y
// cae en seis segundos, y a dos kilómetros tarda más de veinte. Por debajo de 70 m no hay tiro.
// Un mortero lo sirve un jugador, un compañero o la milicia; el de la base dispara desde lejos, a petición. El anfitrión decide dónde
// cae cada granada y qué hace; los invitados la ven volar con los mismos datos.
import { clamp, dist, angDiff, RNG } from '../core/util.js';
import { near } from './spatial.js';
const G = 9.81, CH = [32, 42, 55, 71, 92, 119, 155], SMAX = 0.92, TAU = Math.PI * 2;
export const RMIN = 70, RMAX = 2200;
export const SHELL = { he: { n: 'Explosiva', v: 'explosivas', k: 4, gap: 1.9 }, smk: { n: 'Humo', v: 'de humo', k: 3, gap: 2.2 }, ill: { n: 'Iluminación', v: 'de iluminación', k: 1, gap: 3 } };
export const KINDS = ['he', 'smk', 'ill'];
// hasta dónde llega cada carga (m), de cero a seis anillos
export const RINGS = CH.map((v) => Math.min(RMAX, SMAX * v * v / G));
// anillos (c), velocidad, elevación y tiempo de vuelo para una distancia; null si no llega o queda demasiado cerca. La de iluminación
// necesita subir para abrirse arriba: lleva tres anillos como poco
export function solve(d, sh) { if (!(d >= RMIN && d <= RMAX)) return null; for (let c = sh === 'ill' ? 3 : 0; c < CH.length; c++) { const v = CH[c], s = G * d / (v * v); if (s > SMAX) continue; const th = (Math.PI - Math.asin(s)) / 2; return { c, v, th, T: 2 * v * Math.sin(th) / G }; } return null; }
export const ringsText = (c) => (c ? `${c} ${c === 1 ? 'anillo' : 'anillos'}` : 'sin anillos');
// radio en el que suele caer (m)
export const spread = (d) => 3 + d * 0.006;
const FLARE = { z: 150, T: 42, r: 135 }, HEAR = 60, FEAR = 48;

export class Tube {
  constructor(o) { this.id = o.id; this.x = o.x; this.y = o.y; this.aim = o.aim || 0; this.face = o.face ?? this.aim; this.el = 1.15; this.side = o.side || 0; this.stock = Object.assign({ he: 0, smk: 0, ill: 0 }, o.stock); this.user = null; this.q = []; this.tg = null; this.lay = 0; this.reg = null; this.dead = false; this.inst = o.inst || 0; this.kick = 0; this.shell = 'he'; }
  // la placa se queda clavada donde se montó (face): el tubo gira sobre ella. mid: centro del tubo
  get mid() { return [this.x + (Math.cos(this.aim) - Math.cos(this.face)) * 0.3, this.y + (Math.sin(this.aim) - Math.sin(this.face)) * 0.3]; }
  // quien lo sirve va a la izquierda y algo atrás, de cara al tubo
  get seat() { const c = Math.cos(this.aim), s = Math.sin(this.aim), [x, y] = this.mid; return [x - c * 0.34 + s * 0.52, y - s * 0.34 - c * 0.52]; }
  get left() { return this.stock.he + this.stock.smk + this.stock.ill; }
}

export class Fires {
  constructor(g) { this.g = g; g.fires = this; this.tubes = []; this.shells = []; this.clouds = []; this.flares = []; this.base = null; this.miss = null; this.nid = 1; this.R = new RNG(((g.seed || 1) ^ 0x6d2b79f5) >>> 0); this.ask = null; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  get(id) { return this.tubes.find((M) => M.id === id) || null; }
  // al desplegar: el mortero de 60 mm del equipo, junto a la salida, y el de la base, que está lejos
  setup() {
    const g = this.g, st = g.D.start, T = g.terr, at = (T && this.spot(st.x, st.y, 3.5, 16, (x, y) => T.road(x, y).d > 1)) || this.spot(st.x, st.y); if (at) this.tubes.push(new Tube({ id: this.nid++, x: at[0], y: at[1], aim: st.dir, stock: { he: 12, smk: 6, ill: 4 } }));
    const fob = g.war && g.war.insts.find((i) => i.kind === 'fob'); this.base = { x: fob ? fob.x : st.x - Math.cos(st.dir) * 420, y: fob ? fob.y : st.y - Math.sin(st.dir) * 420, fob: fob ? fob.id : 0, stock: { he: 12, smk: 6, ill: 6 }, side: 0 };
    if (fob && fob.side !== 0) this.base = null; else if (fob && g.war.camp) { const n = fob.res.ammo; this.base.stock = { he: Math.min(16, 4 * Math.floor(n / 14)), smk: Math.min(9, 3 * Math.floor(n / 22)), ill: Math.min(6, Math.floor(n / 14)) }; }
    this.sync();
  }
  // sitio para un tubo: suelo firme, a cielo abierto y sin nadie ni nada encima
  spot(x, y, r0 = 3.5, r1 = 12, ok = null) {
    const g = this.g, W = g.world; for (let r = r0; r <= r1; r += 1.2) for (let k = 0; k < 14; k++) { const a = k * 2.4 + r, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (this.clear(px, py) && (!ok || ok(px, py)) && !g.vehicles.list.some((v) => dist(v.x, v.y, px, py) < v.rad + 1.3) && !g.actors.some((q) => dist(q.x, q.y, px, py) < 1.4) && W.losHard(x, y, 1.2, px, py, 0.8)) return [px, py]; } return null;
  }
  clear(x, y) { const W = this.g.world; if (!W.loadedAt(x, y)) return false; for (let k = 0; k < 9; k++) { const a = k * TAU / 8, r = k ? 0.75 : 0, i = W.idx(x + Math.cos(a) * r, y + Math.sin(a) * r); if (i < 0 || W.top[i] > 0.3 || W.hi[i] > W.lo[i] || W.block[i]) return false; } return true; }
  open(x, y) { const W = this.g.world, i = W.idx(x, y); return i >= 0 && !(W.hi[i] > W.lo[i] && W.top[i] > 2); }
  add(o) { const M = new Tube(Object.assign({ id: this.nid++ }, o)); this.tubes.push(M); this.sync(); return M; }
  // ---------------------------------------------------------------- servirlo
  nearest(a) { let b = null; for (const M of this.tubes) { if (M.dead || M.over || M.k9 || (M.user && M.user !== a)) continue; const d = dist(a.x, a.y, M.x, M.y); if (d < 1.5 && (!b || d < b.d)) b = { M, d }; } return b && b.M; }
  can(a, M) { return M && !M.dead && !M.over && !M.k9 && (!M.user || !M.user.alive || M.user === a) && a.alive && !a.downed && !a.veh && !a.trans && !a.mount && !a.carry && dist(a.x, a.y, M.x, M.y) < 2.1; }
  take(a, M) { if (!this.can(a, M)) return false; if (!this.auth) { this.g.net.toHost({ t: 'mreq', a: 'in', id: M.id, by: a.id }); return true; } M.user = a; this.sit(a, M); this.sync(); return true; }
  sit(a, M) { a.mort = M; a.vx = a.vy = 0; a.sprint = a.ads = false; a.crouch = true; if (a.gun.reload >= 0) a.gun.reload = -1; this.g.audio?.foley('gear', a.x, a.y, 0.6); }
  leave(a) { const M = a.mort; if (!M) return; a.mort = null; M.tg = null; if (a.act && a.act.type === 'mortar') a.act = null; if (M.user === a) M.user = null; if (!this.auth) { if (a === this.g.player.a) this.g.net.toHost({ t: 'mreq', a: 'out', id: M.id, by: a.id }); return; } this.sync(); }
  // recogerlo y cargar con él (21 kg más las granadas), y volver a montarlo
  tubeOf(st) { return new Tube({ id: this.nid++, stock: Object.assign({ he: 0, smk: 0, ill: 0 }, st) }); }
  pack(a, M) { if (!this.can(a, M) || a.busy) return false; if (a.mort) this.leave(a); a.startAct('mortar', 2.6, { pack: 1, x: M.x, y: M.y, done: () => { if (!this.auth) this.g.net.toHost({ t: 'mreq', a: 'pack', id: M.id, by: a.id }); else this.packed(a, M); } }); return true; }
  packed(a, M) { if (!this.can(a, M)) return false; const i = this.tubes.indexOf(M); if (i < 0) return false; this.tubes.splice(i, 1); M.user = null; M.q = []; M.tg = null; a.carry = M; this.g.audio?.foley('gear', a.x, a.y, 1); this.sync(); return true; }
  unpack(a) {
    if (!a.carry || a.busy || a.veh) return 'No se puede montar aquí'; const x = a.x + Math.cos(a.aim) * 0.8, y = a.y + Math.sin(a.aim) * 0.8; if (!this.open(x, y)) return 'El mortero necesita cielo abierto'; if (!this.clear(x, y)) return 'No hay sitio para la placa';
    a.startAct('mortar', 2.6, { pack: 1, x, y, done: () => { if (!this.auth) this.g.net.toHost({ t: 'mreq', a: 'set', x, y, aim: a.aim, by: a.id }); else this.placed(a, x, y, a.aim); } }); return '';
  }
  placed(a, x, y, aim) { const M = a.carry; if (!M || M.trip) return false; if (!this.clear(x, y)) { const p = this.spot(a.x, a.y, 0.8, 5); if (!p) return false; [x, y] = p; } M.x = x; M.y = y; M.aim = M.face = aim; M.reg = null; a.carry = null; this.tubes.push(M); this.g.audio?.foley('weapondrop', x, y, 1); this.g.noise(x, y, 14, 'impact', a); this.sync(); return true; }
  // ---------------------------------------------------------------- apuntar y disparar
  // la granada sale del que está sirviendo el tubo: primero se apunta (más cuanto más cambie) y luego se mete por la boca
  order(M, x, y, sh) { if (!M || !M.user || M.tg || (M.user.act && M.user.act.type === 'mortar')) return 'Todavía no está listo'; const d = dist(M.x, M.y, x, y), S = solve(d, sh); if (!S) return d < RMIN ? `Demasiado cerca: hacen falta ${RMIN} m` : 'Fuera de alcance'; if (!(M.stock[sh] > 0)) return `No quedan granadas ${SHELL[sh].v}`; M.tg = { x, y, sh, S }; const same = M.reg && dist(M.reg.x, M.reg.y, x, y) < 25; M.lay = same ? 0.25 : 1.1; return ''; }
  serve(M, dt) {
    const a = M.user, g = this.g; if (!a.alive || a.downed || a.mort !== M) { if (a.mort === M) a.mort = null; M.user = null; M.tg = null; this.sync(); return; }
    const [sx, sy] = M.seat; a.px = a.x; a.py = a.y; a.x += (sx - a.x) * Math.min(1, dt * 9); a.y += (sy - a.y) * Math.min(1, dt * 9); a.vx = a.vy = a.speed = 0; a.crouch = true; a.aim += angDiff(Math.atan2(M.mid[1] - a.y, M.mid[0] - a.x), a.aim) * Math.min(1, dt * 10);
    const T = M.tg; if (!T) return; const az = Math.atan2(T.y - M.y, T.x - M.x), e = angDiff(az, M.aim); M.aim += clamp(e, -dt * 0.9, dt * 0.9); M.el += clamp(T.S.th - M.el, -dt * 0.5, dt * 0.5); M.lay -= dt;
    if (!T.go) { if (Math.abs(angDiff(az, M.aim)) < 0.01 && Math.abs(T.S.th - M.el) < 0.01 && M.lay <= 0 && !a.act) { T.go = 1; a.startAct('mortar', 2.1, { x: M.x, y: M.y, sh: T.sh, ch: T.S.c }); g.audio?.foley('rl_m203_in', M.x, M.y, 0.8); } return; }
    if (!a.act || a.act.type !== 'mortar') { M.tg = null; return; } if (a.act.t >= 0.56) { M.tg = null; if (this.auth) this.launch(M, a, T.x, T.y, T.sh); else if (a === g.player.a) g.net.toHost({ t: 'mreq', a: 'fire', id: M.id, x: +T.x.toFixed(1), y: +T.y.toFixed(1), sh: T.sh, by: a.id }); }
  }
  // error de tiro: la primera va más desviada; repitiendo sobre el mismo sitio se corrige
  launch(M, by, x, y, sh) {
    const d = dist(M.x, M.y, x, y), S = solve(d, sh); if (!S || !(M.stock[sh] > 0)) return null; M.stock[sh]--; const R = this.R, ga = () => (R.next() + R.next() + R.next() - 1.5) * 1.15, s = spread(d);
    if (!M.reg || dist(M.reg.x, M.reg.y, x, y) > 25) M.reg = { x, y, n: 0, bx: ga() * s * 1.5, by: ga() * s * 1.5 }; else { M.reg.n++; M.reg.bx *= 0.4; M.reg.by *= 0.4; M.reg.x = x; M.reg.y = y; }
    const o = this.shoot({ x0: M.x, y0: M.y, x: x + M.reg.bx + ga() * s * 0.6, y: y + M.reg.by + ga() * s * 0.6, sh, by: by ? by.id : 0, side: M.side, tube: M.id || 0, tx: M.side ? 0 : +x.toFixed(1), ty: +y.toFixed(1) }); this.sync(); return o;
  }
  shoot(o) { const S = solve(Math.max(RMIN, dist(o.x0, o.y0, o.x, o.y)), o.sh) || solve(RMIN, o.sh); Object.assign(o, { n: this.nid++, T: S.T, v: S.v, th: S.th }); if (this.g.net) this.g.net.T.broadcast({ t: 'shell', o }); return this.fly(Object.assign({}, o)); }
  // también la que llega por la red
  fly(o) {
    o.t = 0; o.z = 0; this.shells.push(o); const g = this.g, M = this.get(o.tube); if (M) M.kick = 1; const d = g.player ? dist(o.x0, o.y0, g.player.a.x, g.player.a.y) : 0; if (o.far !== 1 || d < 900) g.audio?.play('mort_fire', o.x0, o.y0, { gain: 2.4 * (d > 60 ? 1 + d / 90 : 1), wet: 0.5 }); if (M) g.fx.launch('mort', ...M.mid, Math.atan2(o.y - o.y0, o.x - o.x0));
    if (this.auth) g.noise(o.x0, o.y0, o.side ? 220 : 150, 'shot', this.g.actors.find((a) => a.id === o.by) || null); return o;
  }
  pos(o) { const k = o.t / o.T; return [o.x0 + (o.x - o.x0) * k, o.y0 + (o.y - o.y0) * k, o.v * Math.sin(o.th) * o.t - G * o.t * o.t / 2]; }
  land(o, x, y, z) {
    const g = this.g, i = this.shells.indexOf(o); if (i >= 0) this.shells.splice(i, 1); o.gone = 1; if (o.sh === 'ill') return; if (o.sh === 'smk') { this.smoke(x, y, z); return; } if (!this.auth) return; const by = g.actors.find((a) => a.id === o.by) || null;
    if (!g.world.loadedAt(x, y)) { g.front && g.front.shelled(x, y, o.side); return; } g.explosives.explode(x, y, Math.max(0.08, z), by, 'mort'); this.scare(x, y); g.front && g.front.shelled(x, y, o.side); this.hitTubes(x, y);
  }
  // quien está cerca de donde ha caído una sabe que vienen más: sale de ahí y se pone a cubierto (sim/ai.js)
  scare(x, y) { for (const a of near(this.g, x, y, FEAR)) if (a.ai && a.alive && a.ai.shelled && dist(a.x, a.y, x, y) < FEAR) a.ai.shelled(x, y); }
  // la caída se oye solo si viene hacia uno: un soplido corto que a sesenta metros ya no llega
  whistle(o) {
    const g = this.g, P = g.player && g.player.a; if (P) { const d = dist(P.x, P.y, o.x, o.y); if (d < HEAR) g.audio?.play('mort_whistle', o.x, o.y, { gain: 2.4 * (1 - d / HEAR) ** 1.4, wet: 0.2, z: 5, noDelay: true }); }
    if (this.auth && o.sh === 'he') for (const a of near(g, o.x, o.y, 26)) { const d = dist(a.x, a.y, o.x, o.y); if (a.ai && a.alive && !a.mort && d < 26) { if (a.ai.brg) a.ai.shelled(o.x, o.y, true); else if (d < 14) a.ai.grenadeAlert?.({ x: o.x, y: o.y }); } }
  }
  smoke(x, y, z = 0, soft = false) { const g = this.g; this.clouds.push({ x, y, z, r: 0, R: 7.6, t: 0, T: 58, id: this.nid++ }); if (!soft) { g.audio?.play('ex_gl', x, y, { gain: 0.9, wet: 0.5, rate: 1.5 }); g.fx.launch('smk', x, y, 0); if (this.auth) g.noise(x, y, 90, 'impact', null); } this.haze(); }
  flare(x, y) { this.flares.push({ x, y, z: FLARE.z, t: 0, T: FLARE.T, id: this.nid++ }); this.g.audio?.play('mort_pop', x, y, { gain: 1.6, wet: 0.5 }); }
  // un tubo reventado por una explosión cercana
  hitTubes(x, y, r = 2.4) { for (const M of this.tubes) if (!M.dead && dist(M.x, M.y, x, y) < r) this.wreck(M); }
  wreck(M) { if (M.dead) return; M.dead = true; if (M.user) { M.user.mort = null; M.user = null; } M.q = []; M.tg = null; this.sync(); this.g.events.emit('tube', M); }
  // ---------------------------------------------------------------- humo y luz
  // tapa la vista entre dos puntos si atraviesan bastante humo. Quien está dentro solo ve lo que tiene al lado
  hides(ax, ay, bx, by) {
    const L = Math.hypot(bx - ax, by - ay); if (L < 1.8) return false; const ux = (bx - ax) / L, uy = (by - ay) / L; let q = 0; for (const c of this.clouds) { const t = (c.x - ax) * ux + (c.y - ay) * uy, h = Math.abs((c.x - ax) * uy - (c.y - ay) * ux), r = c.r * 0.86; if (h >= r) continue; const w = Math.sqrt(r * r - h * h), k = Math.max(0, Math.min(L, t + w) - Math.max(0, t - w)); q += k * c.d; if (q > 2.1) return true; } return false;
  }
  haze() { const W = this.g.world; W.haze = this.clouds.length ? (ax, ay, bx, by) => this.hides(ax, ay, bx, by) : null; }
  // cuánta luz de bengala llega a un punto (0 a 1)
  lit(x, y) { let q = 0; for (const f of this.flares) { const d = dist(f.x, f.y, x, y); if (d < FLARE.r) q += (1 - (d / FLARE.r) ** 2) * this.glow(f); } return Math.min(1, q); }
  glow(f) { return clamp(f.t / 0.6, 0, 1) * clamp((f.T - f.t) / 5, 0, 1); }
  // ---------------------------------------------------------------- petición de fuego (del jugador, desde el mapa o sobre el terreno)
  // quién dispararía: el tubo del equipo si lo está sirviendo un compañero y llega; si no, el de la base
  who(x, y, sh) { const mate = this.tubes.find((M) => !M.dead && M.side === 0 && M.user && !M.user.human && M.stock[sh] > 0 && solve(dist(M.x, M.y, x, y), sh)); if (mate) return { M: mate, n: mate.stock[sh] }; const B = this.base; return B && B.stock[sh] > 0 && solve(dist(B.x, B.y, x, y), sh) ? { B, n: B.stock[sh] } : null; }
  eta(x, y, sh) { const w = this.who(x, y, sh); if (!w) return null; const o = w.M || w.B, S = solve(dist(o.x, o.y, x, y), sh); return { n: Math.min(SHELL[sh].k, w.n), left: w.n, t: Math.round(S.T + (w.M ? 6 : 9)), base: !!w.B }; }
  request(by, x, y, sh) {
    const g = this.g, K = SHELL[sh]; if (!K) return ''; const w = this.who(x, y, sh); if (!w) { const d = this.base ? dist(this.base.x, this.base.y, x, y) : 0; return this.base && d < RMIN ? 'Demasiado cerca del mortero' : `No quedan granadas ${K.v}`; } if ((w.B && this.miss) || (w.M && w.M.q.length)) return 'El mortero está con otra petición';
    // fuego cerca de los nuestros: hay que pedirlo dos veces
    if (sh === 'he') { let c = null; for (const a of g.actors) if (a.alive && !a.gone && a.team === 0) { const d = dist(a.x, a.y, x, y); if (d < 35 && (!c || d < c.d)) c = { a, d }; } if (!c) for (const v of g.civs || []) { const d = dist(v.a.x, v.a.y, x, y); if (v.a.alive && !v.a.gone && d < 35 && (!c || d < c.d)) c = { a: v.a, d, civ: 1 }; } const q = this.ask; if (c && !(q && g.time - q.t < 8 && dist(q.x, q.y, x, y) < 15)) { this.ask = { x, y, t: g.time }; return `${c.civ ? 'Es zona habitada, hay civiles' : 'Hay gente nuestra'} a ${Math.round(c.d)} m. Pídelo otra vez para confirmar`; } this.ask = null; }
    const o = w.M || w.B, n = Math.min(K.k, w.n), T = Math.round(solve(dist(o.x, o.y, x, y), sh).T), an = Math.atan2(y - by.y, x - by.x) + Math.PI / 2, off = (k) => (sh === 'smk' ? [0, 1, -1][k % 3] * 9 : 0), L = []; for (let k = 0; k < n; k++) L.push({ x: x + Math.cos(an) * off(k), y: y + Math.sin(an) * off(k), sh });
    if (w.M) { w.M.q = L; const m = g.squad.find((q) => q.a === w.M.user); m && m.callout(`${n === 1 ? 'Una' : n} ${n === 1 ? K.v.replace(/s$/, '') : K.v}, vamos.`, 'ack_suppress'); return ''; }
    this.miss = { L, t: 5 + this.R.next() * 3, n, T, first: 1, x, y, sh, by }; if (this.base.fob && g.war.camp) { const i = g.war.inst(this.base.fob); i.res.ammo = Math.max(0, i.res.ammo - n * 1.5); } this.say(`Recibido: ${n} ${n === 1 ? K.v.replace(/s$/, '') : K.v} sobre tu posición marcada.`); return '';
  }
  say(t) { const g = this.g; g.audio?.radio(g.player.a.x, g.player.a.y); g.hud?.squadMsg('Mando', t); if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'rad', x: t }); }
  mission(dt) {
    const q = this.miss; if (!q) return; q.t -= dt; if (q.t > 0) return; const s = q.L.shift(), B = this.base; if (s) { B.id = 0; const o = this.launch(B, null, s.x, s.y, s.sh); if (o) o.far = 1; if (q.first) { q.first = 0; this.say(`En camino: ${q.T} segundos.`); } q.t = SHELL[q.sh].gap; return; } if (!q.end) { q.end = 1; q.t = q.T; return; } this.miss = null; this.say('Fuego terminado.');
  }
  // ---------------------------------------------------------------- mortero de la milicia (solo si la operación lo pone)
  // tira a donde cree que estáis: hace falta que alguien os haya visto hace poco
  hostile(M, dt) {
    const g = this.g; M.cd = (M.cd ?? 12) - dt; if (M.cd > 0) return; M.cd = 1; let K = null; for (const h of g.hostiles) { const k = h.know; if (h.a.alive && !h.a.downed && k && k.seen && g.time - k.t < 12 && (!K || k.t > K.t)) K = { x: k.x, y: k.y, t: k.t }; } if (!K && g.war) for (const e of g.war.intel[1].values()) if (e.k[0] === 'p' && g.war.t - e.t < 45 && (!K || e.t > K.t)) K = { x: e.x, y: e.y, t: e.t };
    if (!K || !solve(dist(M.x, M.y, K.x, K.y)) || !(M.stock.he > 0) || g.hostiles.some((h) => h.a.alive && dist(h.a.x, h.a.y, K.x, K.y) < 28)) return; const live = M.user && M.user.alive, G0 = g.war && g.war.unit(g.war.inst(M.inst)?.gar), far = !live && G0 && !g.war.live.has(G0.id) && g.war.able(G0).length > 1; if (!live && !far) return;
    if (!M.sal) { M.sal = 3; M.at = { x: K.x + (this.R.next() - 0.5) * 34, y: K.y + (this.R.next() - 0.5) * 34 }; M.reg = null; } if (far) { this.launch(M, null, M.at.x, M.at.y, 'he'); M.cd = 3; } else { if (M.tg || (M.user.act && M.user.act.type === 'mortar')) return; if (this.order(M, M.at.x, M.at.y, 'he')) { M.sal = 0; return; } M.cd = 2; } if (--M.sal <= 0) { M.sal = 0; M.cd = 34 + this.R.next() * 16; }
  }
  // ---------------------------------------------------------------- paso
  update(dt) {
    const g = this.g, W = g.world, w = g.wind || [0.5, 0.2]; for (const M of this.tubes) { M.kick = Math.max(0, M.kick - dt * 5); if (M.user && !M.user.remote) this.serve(M, dt); else if (M.user && this.auth && (!M.user.alive || M.user.gone)) { M.user.mort = null; M.user = null; this.sync(); } if (this.auth && M.side && !M.dead) this.hostile(M, dt); if (this.auth && M.user && !M.user.human && M.q.length && !M.tg && !(M.user.act && M.user.act.type === 'mortar')) { const s = M.q.shift(); if (this.order(M, s.x, s.y, s.sh)) M.q = []; } }
    if (this.auth) { this.mission(dt); for (const a of g.humans) if (a.carry && !a.carry.trip && !a.alive) { const p = this.spot(a.x, a.y, 0.6, 6) || [a.x, a.y], M = a.carry; a.carry = null; M.x = p[0]; M.y = p[1]; this.tubes.push(M); this.sync(); } }
    for (const o of this.shells.slice()) {
      const z0 = o.z; o.t += dt; const [x, y, z] = this.pos(o); o.px = x; o.py = y; o.z = z; const down = z < z0, left = o.T - o.t;
      if (o.sh === 'ill' && down && z < FLARE.z) { this.flare(o.x, o.y); this.land(o, x, y, z); continue; }
      if (!o.wh && left < 1.5 && o.sh !== 'ill') { o.wh = 1; this.whistle(o); }
      if (down && z < 16 && W.loadedAt(x, y)) { let hit = null; for (let k = 1; k <= 8 && !hit; k++) { const zz = z0 + (z - z0) * k / 8, i = W.idx(x, y); if (zz <= 0.05) hit = 0.05; else if (i >= 0 && W.solidAt(i, zz)) hit = zz + 0.12; } if (hit !== null) { this.land(o, x, y, hit); continue; } } if (o.t >= o.T) this.land(o, o.x, o.y, 0.08);
    }
    if (this.clouds.length) { const n = this.clouds.length; for (const c of this.clouds) { c.t += dt; c.r = c.R * (1 - Math.exp(-c.t / 2.6)) * (1 + c.t * 0.006); c.d = clamp(c.t / 1.4, 0, 1) * clamp((c.T - c.t) / 14, 0, 1); c.x += w[0] * 0.3 * dt; c.y += w[1] * 0.3 * dt; } this.clouds = this.clouds.filter((c) => c.t < c.T); if (this.clouds.length !== n) this.haze(); }
    for (const f of this.flares) { f.t += dt; f.z -= dt * 2.4; f.x += w[0] * 1.3 * dt; f.y += w[1] * 1.3 * dt; } if (this.flares.length && this.flares.some((f) => f.t >= f.T)) this.flares = this.flares.filter((f) => f.t < f.T);
  }
  // ---------------------------------------------------------------- mandos del jugador
  // de pie junto a uno: F lo usa, mantenida lo recoge. Con él a cuestas, mantener F lo monta. Devuelve true si se ocupa de la tecla
  handle(pc, dt, inp) {
    const a = pc.a, g = this.g; pc.tube = a.carry ? null : this.nearest(a); if (a.act && a.act.type === 'mortar') { a.move(dt, 0, 0); return true; } const near = pc.tube && (!pc.door || dist(pc.door.cx, pc.door.cy, a.x, a.y) > dist(pc.tube.x, pc.tube.y, a.x, a.y)), can = near || (a.carry && !a.carry.trip && !pc.door && !pc.emp); if (!can || inp.locked) { pc.tH = -1; return false; }
    if (inp.pressed('KeyF')) pc.tH = 0; if (!(pc.tH >= 0)) return false; pc.tH += dt; if (inp.held('KeyF')) { if (pc.tH > 0.55) { pc.tH = -1; if (a.carry) { const e = this.unpack(a); if (e) g.hud?.toast(e); } else this.pack(a, pc.tube); } } else { pc.tH = -1; if (!a.carry) this.take(a, pc.tube); else g.hud?.toast('Mantén F para montar el mortero'); } return true;
  }
  control(pc, dt, inp) {
    const a = pc.a, M = a.mort, g = this.g; pc.door = pc.emp = pc.car = pc.cas = null; a.updateGun(dt); pc.quiet(dt); if (inp.pressed('KeyF')) { this.leave(a); return; } for (let k = 0; k < 3; k++) if (inp.pressed('Digit' + (k + 1))) { M.shell = KINDS[k]; g.audio?.foley('selector', a.x, a.y, 0.5); } if (!inp.mouseL) pc.mLatch = false; if (inp.mouseL && !pc.mLatch && !inp.locked && !g.mapOpen) { pc.mLatch = true; this.shot(a, inp.wx, inp.wy); }
  }
  shot(a, x, y) { const M = a.mort; if (!M) return false; const e = this.order(M, x, y, M.shell); if (e) this.g.hud?.toast(e); return !e; }
  // ---------------------------------------------------------------- red
  state() { return { t: 'mort', L: this.tubes.map((M) => [M.id, +M.x.toFixed(2), +M.y.toFixed(2), +M.aim.toFixed(3), M.side, M.stock.he, M.stock.smk, M.stock.ill, M.user ? M.user.id : 0, M.dead ? 1 : 0, +M.face.toFixed(3)]), c: this.g.humans.filter((a) => a.carry && !a.carry.trip).map((a) => [a.id, a.carry.id, a.carry.stock.he, a.carry.stock.smk, a.carry.stock.ill]), b: this.base ? [Math.round(this.base.x), Math.round(this.base.y), this.base.stock] : null }; }
  sync() { const N = this.g.net; if (N && N.isHost) N.toReady(this.state()); }
  apply(m) {
    const g = this.g, id = (k) => g.net.byId.get(k) || null, me = g.player.a; const old = this.tubes; this.tubes = m.L.map((q) => { const M = old.find((o) => o.id === q[0]) || (me.carry && me.carry.id === q[0] ? me.carry : new Tube({ id: q[0] })), u = id(q[8]); if (!(M.user === me && u === me)) M.aim = q[3]; M.x = q[1]; M.y = q[2]; M.face = q[10] ?? q[3]; M.side = q[4]; M.stock = { he: q[5], smk: q[6], ill: q[7] }; M.dead = !!q[9]; if (M.user !== u) { if (M.user && M.user.mort === M) M.user.mort = null; M.user = u; if (u) { if (u === me) this.sit(u, M); else u.mort = M; } } return M; });
    for (const o of old) if (!this.tubes.includes(o) && o.user) { o.user.mort = null; o.user = null; } for (const a of g.humans) { const q = m.c.find((k) => k[0] === a.id); a.carry = q ? new Tube({ id: q[1], stock: { he: q[2], smk: q[3], ill: q[4] } }) : a.carry && a.carry.trip ? a.carry : null; } this.base = m.b ? { x: m.b[0], y: m.b[1], stock: m.b[2], side: 0 } : null;
  }
  onReq(m, a) { const M = this.get(m.id); if (m.a === 'in') { if (!this.take(a, M)) this.sync(); } else if (m.a === 'out') { if (a.mort) this.leave(a); else this.sync(); } else if (m.a === 'fire') { if (M && M.user === a && this.g.time - (M.lastF ?? -9) > 1.2) { M.lastF = this.g.time; M.aim = Math.atan2(m.y - M.y, m.x - M.x); this.launch(M, a, m.x, m.y, KINDS.includes(m.sh) ? m.sh : 'he'); } } else if (m.a === 'pack') { if (!this.packed(a, M)) this.sync(); } else if (m.a === 'set') { if (a.carry && dist(a.x, a.y, m.x, m.y) < 3) this.placed(a, m.x, m.y, m.aim); else this.sync(); } }
}
