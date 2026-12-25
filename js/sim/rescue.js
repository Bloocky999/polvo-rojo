// Rescate en un barrio, para 1 a 4 jugadores: alguien del pueblo está retenido en una de tres casas y no se sabe en cuál. Buscarlo, soltarlo, volver
// con él a la avenida mientras acude la milicia, aguantar hasta que entre el vehículo y salir en él. shape() reparte a la milicia y es igual en todas las
// máquinas; Rescue lleva la misión y solo existe en el anfitrión, que manda a los demás lo que se ve (warView, como en las operaciones).
import { dist, clamp, S, srnd as rnd, RNG } from '../core/util.js';
import { Actor } from './actors.js';
import { FriendlyAI } from './ai.js';
const NUM = ['Uno', 'Dos', 'Tres'], HOMES = ['house', 'villa', 'apt', 'court', 'farm', 'guard', 'barracks'];
// lo que cambia con la dificultad: milicia repartida por el barrio, guardias de la casa buena y de las otras, segundos desde que salta la alarma,
// hombres por oleada y segundos de espera del Humvee
const LV = { recluta: { rest: 7, real: 3, dec: 1, fuse: 330, wave: 3, wait: 60, n: 2, mg: 1 }, veterano: { rest: 11, real: 4, dec: 2, fuse: 240, wave: 4, wait: 80, n: 3, mg: 2 }, elite: { rest: 15, real: 5, dec: 3, fuse: 180, wave: 5, wait: 100, n: 4, mg: 3 } };
const lv = (g) => LV[g.diff] || LV.veterano, cen = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], area = (r) => (r[2] - r[0]) * (r[3] - r[1]), inR = (r, x, y, m = 0) => x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), dirOf = (dx, dy) => ['al este', 'al sureste', 'al sur', 'al suroeste', 'al oeste', 'al noroeste', 'al norte', 'al noreste'][Math.round(((Math.atan2(dy, dx) + 6.2832) % 6.2832) / 0.7854) % 8];
// punto libre de una habitación, el más cercano a (x, y)
const free = (rm, x, y) => (rm.free && rm.free.length ? rm.free.reduce((b, p) => { const d = dist(p[0], p[1], x, y); return !b || d < b.d ? { d, p } : b; }, null).p : cen(rm.r));

// ---------------------------------------------------------------- reparto, igual en todas las máquinas
// elige las casas y cambia la lista de milicianos: una guardia en cada una y, por el barrio, menos gente que en una limpieza
export function shape(g, players = 1) {
  const D = g.D, W = g.world, st = D.start, L = lv(g), R = new RNG((g.seed ^ 0x51e5c0e) >>> 0 || 5), far = (p) => dist(...cen(p.r), st.x, st.y);
  const ok = (D.plans || []).filter((p) => p.bid && HOMES.includes(p.kind) && p.rooms.filter((q) => q.type !== 'patio' && q.type !== 'hall').length >= 3 && far(p) > 58), mix = (A) => { A = A.slice(); for (let i = A.length - 1; i > 0; i--) { const j = R.int(0, i); [A[i], A[j]] = [A[j], A[i]]; } return A; };
  if (ok.length < 3) return null; const C = mix(ok), pick = []; for (const gap of [42, 30, 18, 0]) { for (const p of C) if (pick.length < 3 && !pick.includes(p) && (pick.length || (far(p) > 80 && far(p) < 165) || gap < 20) && pick.every((q) => dist(...cen(q.r), ...cen(p.r)) > gap)) pick.push(p); if (pick.length === 3) break; }
  const real = pick[0], H = pick.sort((a, b) => far(a) - far(b)), spec = [], drop = new Set();
  // el cuarto del rehén: el más alejado de la puerta de la calle
  const door = (p) => { const e = p.doors.filter((d) => { const h = d.o === 'h', a = W.bid[W.idx(d.x + (h ? 0 : 0.7), d.y + (h ? 0.7 : 0))], b = W.bid[W.idx(d.x - (h ? 0 : 0.7), d.y - (h ? 0.7 : 0))]; return !a !== !b; }); return e[0] || p.doors[0] || { x: cen(p.r)[0], y: cen(p.r)[1] }; }, e = door(real);
  const RM = real.rooms.filter((q) => q.type !== 'patio' && q.type !== 'hall' && area(q.r) > 4 && (!q.free || q.free.length > 6)).sort((a, b) => dist(...cen(b.r), e.x, e.y) - dist(...cen(a.r), e.x, e.y))[0] || real.rooms[0], at = free(RM, ...cen(RM.r));
  const homes = H.map((p, i) => ({ i, n: 'Casa ' + NUM[i], real: p === real, r: p.r, rooms: p.rooms.filter((q) => q.type !== 'patio').map((q) => q.r), c: cen(p.r), bid: p.bid, door: [door(p).x, door(p).y] }));
  homes.forEach((h, i) => { const p = H[i], n = (h.real ? L.real : L.dec) + (h.real ? (players > 2 ? 2 : players > 1 ? 1 : 0) : players > 2 ? 1 : 0), posts = mix((p.posts || []).filter((q) => q.kind === 'window')), rooms = mix(p.rooms.filter((q) => q.type !== 'patio')); for (let k = 0; k < n; k++) {
    let x, y, dir = R.range(0, 6.283), crouch; if (h.real && k === 0) { const f = (RM.free || []).filter((q) => dist(q[0], q[1], at[0], at[1]) > 1.4); [x, y] = f.length ? R.pick(f) : free(RM, RM.r[0], RM.r[1]); dir = Math.atan2(e.y - y, e.x - x); } else if (posts[k] && R.chance(0.6)) { ({ x, y, dir } = posts[k]); } else { const q = rooms[k % rooms.length]; [x, y] = free(q, R.range(q.r[0], q.r[2]), R.range(q.r[1], q.r[3])); dir = Math.atan2(h.door[1] - y, h.door[0] - x); }
    spec.push({ sq: 'Guardia ' + (i + 1), x, y, dir, wpn: k === 2 && g.diff !== 'recluta' ? 'rpk' : R.chance(0.6) ? 'akm' : 'ak74', st: 'idle', role: k === 0 ? 'leader' : undefined, crouch }); } });
  // del resto, grupos enteros hasta llegar al número que toca; las patrullas, las primeras
  const by = new Map(); for (const s of D.spawns) { if (homes.some((h) => inR(h.r, s.x, s.y, 2))) { drop.add(s.sq); } const q = by.get(s.sq); q ? q.push(s) : by.set(s.sq, [s]); } const G = mix([...by.keys()].filter((k) => !drop.has(k))).sort((a, b) => (/Patrulla/.test(b) ? 1 : 0) - (/Patrulla/.test(a) ? 1 : 0)), keep = [], max = L.rest + (players - 1) * 2; let pat = 0; for (const k of G) { const q = by.get(k); if (/Patrulla/.test(k) && pat >= 2) continue; if (keep.length + q.length > max + 1) continue; if (/Patrulla/.test(k)) pat++; keep.push(...q); }
  for (const s of keep) if (s.mount !== undefined) { s.mount = undefined; s.crouch = 0; } D.spawns = keep.concat(spec); return (g.homes = { list: homes, at, room: RM.r });
}

// ---------------------------------------------------------------- ametralladoras de la milicia
// Dónde poner n nidos: cada barrio, en sitios distintos. Vale un sitio a cielo abierto que bata de lejos el camino a alguna casa o la vuelta, con sitio
// para pasar por al lado, lejos de vuestra entrada y sin vista de la zona de espera. Suma tener una pared detrás o estar en un nido que ya hay hecho
export function nests(g, n, ext) {
  const W = g.world, st = g.D.start, H = g.homes.list, R = new RNG((g.seed ^ 0x3c6ef35) >>> 0 || 9), ray = (x, y, a, max) => { let d = 0.6; for (; d < max; d += 0.35) { const i = W.idx(x + Math.cos(a) * d, y + Math.sin(a) * d); if (i < 0 || W.top[i] > 0.95) return d; } return max; };
  const clear = (x, y, r) => { let ok = x > 5 && y > 5 && x < W.wm - 5 && y < W.hm - 5; W.rect(x - r, y - r, x + r, y + r, (i) => { if (ok && (W.bid[i] || W.top[i] > 0.05 || W.flag[i] & 4 || W.gmat[i] === 3 || (W.gmat[i] === 1 && W.gvar[i] & 8) /* la calzada, libre */)) ok = false; }); return ok && !g.doors.list.some((d) => dist(d.cx, d.cy, x, y) < 3.4); };
  // el camino a cada casa, cada tres metros: es lo que hay que batir
  const way = H.map((h) => { const c = W.nearestNav(h.door[0], h.door[1], 5), p = c >= 0 ? W.findPath(st.x, st.y, ...W.navXY(c), 400000) : null, L = []; if (p) { let q = [st.x, st.y], d = 0; for (const e of p) { const l = dist(q[0], q[1], e[0], e[1]); for (let k = 3 - d; k <= l; k += 3) L.push([q[0] + (e[0] - q[0]) * k / l, q[1] + (e[1] - q[1]) * k / l, (e[0] - q[0]) / l, (e[1] - q[1]) / l]); d = (d + l) % 3; q = e; } } return L; });
  const rate = (x0, y0, dir, made) => {
    const x = made ? x0 : x0 + Math.cos(dir) * 0.75, y = made ? y0 : y0 + Math.sin(dir) * 0.75; // el arma va adelantada, contra los sacos
    if (dist(x, y, st.x, st.y) < 62 || dist(x, y, ext.x, ext.y) < 48 || W.los(x, y, 1.1, ext.x, ext.y, 1.4) || (dist(x, y, st.x, st.y) < 120 && W.los(x, y, 1.1, st.x, st.y, 1.5))) return null; const len = [-0.7, -0.35, 0, 0.35, 0.7].map((o) => ray(x, y, dir + o, 55)), mid = len[2], avg = len.reduce((p, q) => p + q, 0) / 5; if (mid < 24 || avg < 15) return null;
    if (!made && Math.max(ray(x, y, dir + 1.57, 9), ray(x, y, dir - 1.57, 9)) < 4.4) return null; let cov = 0; for (const L of way) cov = Math.max(cov, L.filter(([a, b, ux, uy]) => { const d = dist(a, b, x, y); return d > 11 && d < 55 && ((x - a) * ux + (y - b) * uy) / d > -0.25 && /* de frente o de lado, no por la espalda */ Math.abs(((Math.atan2(b - y, a - x) - dir + 9.4248) % 6.2832) - 3.1416) < 1 && W.los(x, y, 1.1, a, b, 1.2); }).length); if (cov < 3) return null;
    return Math.min(cov, 11) * 1.1 + Math.min(avg, 34) * 0.12 + (ray(x, y, dir + Math.PI, 7) < 5.5 ? 2.5 : 0) + (made ? 2 : 0) + R.range(0, 4); };
  const C = []; for (const e of g.D.emplacements || []) { const q = rate(e.x, e.y, e.dir, e); if (q) C.push({ x: e.x, y: e.y, dir: e.dir, q, kind: e.kind, made: e }); }
  for (let k = 0; k < 420; k++) { const h = R.pick(H), a = R.range(0, 6.283), d = R.range(9, 38), c = W.nearestNav(h.c[0] + Math.cos(a) * d, h.c[1] + Math.sin(a) * d, 2); if (c < 0) continue; const [x, y] = W.navXY(c); if (W.indoor(x, y) || !clear(x, y, 2.1)) continue; let b = null; const o = R.range(0, 0.39); for (let i = 0; i < 16; i++) { const q = rate(x, y, o + i * 0.3927); if (q && (!b || q > b.q)) b = { x, y, dir: o + i * 0.3927, q, kind: 'pkm' }; } if (b) C.push(b); }
  C.sort((a, b) => b.q - a.q); const L = []; for (const c of C) if (L.length < n && L.every((q) => dist(q.x, q.y, c.x, c.y) > 34)) L.push(c); return L;
}
// ---------------------------------------------------------------- la misión
export class Rescue {
  constructor(g, players = 1) {
    this.g = g; g.mission = this; this.L = lv(g); this.P = g.homes; this.homes = this.P.list.map((h) => Object.assign({ s: 0, seen: new Set(), in: 0 }, h)); this.real = this.homes.find((h) => h.real); this.ph = 0; this.t = 0; this.tk = 0; this.msgs = []; this.n = 0; this.done = null; this.waves = []; this.nw = 0; this.players = players; this.free = 0; this.tips = 0;
    const st = g.D.start; let e = null; for (let dx = 22; dx > 6 && !e; dx -= 1.5) { const n = g.world.nearestNav(st.x - dx, st.y, 2); if (n >= 0) e = g.world.navXY(n); } this.ext = { x: e ? e[0] : st.x - 6, y: e ? e[1] : st.y, n: 'avenida del este' }; this.lost = 0; this.who = null; this.fuse = null;
  }
  say(t, k = 'info') { this.msgs.push({ t, k, at: Math.round(this.t) }); if (this.msgs.length > 12) this.msgs.shift(); this.n++; this.g.events.emit('opmsg', t, k); }
  get de() { return this.who ? ('de ' + this.who).replace(/^de el /, 'del ') : ''; }
  get H() { return this.g.humans.filter((h) => h.alive && !h.gone); }
  get team() { return [...this.H, ...this.g.squad.map((m) => m.a).filter((a) => a.alive)]; }
  get guards() { const r = this.real.r; return this.g.hostiles.filter((h) => h.a.alive && !h.a.downed && !h.a.asleep && inR(r, h.a.x, h.a.y, 0.5)); }
  begin() {
    const g = this.g, [x, y] = this.P.at, seed = (g.seed % 9973) + 11, a = new Actor(g, { team: 0, x, y, dir: S.next() * 6, guns: ['g19'], kit: 'civil', seed, role: null, armor: { plate: 0, helmet: 0 }, mags: 0, bandages: 0 }); a.guns[0].mag = a.guns[0].chamber = 0; a.guns[0].mags = []; a.crouch = true; a.captive = true; a.hostage = 1; a.owner = 0; a.sp = { sq: 'Rehén', tm: 0, cap: 2, reb: seed }; this.a = a; g.addActor(a); this.guns();
    const w = !!a.kit.woman; this.w = w; this.who = w ? ['la doctora Haddad', 'la maestra Samira', 'la enfermera Nasrin'][g.seed % 3] : ['el doctor Nasser', 'el ingeniero Rahmani', 'el maestro Idris'][g.seed % 3]; this.lo = w ? 'la' : 'lo';
    this.say(`La milicia retiene a ${this.who}.`.replace('a el ', 'al ') + ` Está en una de estas tres casas y no sabemos en cuál. Los vecinos quizá sí.`); g.later(7, () => !this.done && this.say(`Si os oyen, avisarán a quien ${this.lo} vigila y tendréis poco tiempo. Id sin ruido mientras podáis.`));
  }
  // los nidos, con su tirador y, menos en recluta, alguien que le cubre
  guns() {
    const g = this.g, Z = g.zeus, W = g.world, rk = g.diff === 'recluta'; Z.free = 1; this.mgs = nests(g, this.L.mg + (this.players > 2 ? 1 : 0), this.ext); this.mgs.forEach((c, i) => { let id = null; if (c.made) { const q = Z.put('e:' + c.kind, c.x, c.y, c.dir); id = q && q.id; } else { const q = Z.compose('k_nest', c.x, c.y, c.dir); id = q && (q.find((e) => e.k === 'e') || {}).id; } if (id === null || id === undefined) return; c.id = id; const M = g.emp(id), sq = 'Nido ' + (i + 1), [x, y] = M.seatRest; g.spawnHostile({ sq, x, y, dir: c.dir, wpn: 'akm', st: 'idle', mount: id });
      if (!rk) { const n = W.nearestNav(c.x - Math.cos(c.dir) * 3 + Math.sin(c.dir) * 1.2, c.y - Math.sin(c.dir) * 3 - Math.cos(c.dir) * 1.2, 4); if (n >= 0) { const [a, b] = W.navXY(n); g.spawnHostile({ sq, x: a, y: b, dir: c.dir + 0.6, wpn: 'ak74', st: 'idle', role: 'leader' }); } } });
  }
  // lo que cuenta un vecino: descarta una casa
  tip(a) { if (this.ph || this.found || this.done) return ''; const L = this.homes.filter((h) => !h.real && !h.s); if (!L.length || this.tips >= 2) return ''; const h = L.sort((p, q) => dist(...p.c, a.x, a.y) - dist(...q.c, a.x, a.y))[0]; this.tips++; h.s = 1; this.dirty = 1; return `En la casa que queda ${dirOf(h.c[0] - a.x, h.c[1] - a.y)} solo duermen ellos, allí no tienen a nadie. (${h.n}, descartada)`; }
  // ---------------------------------------------------------------- cada fotograma; piensa cada medio segundo
  update(dt) {
    if (this.done) return; const g = this.g; this.t += dt; this.tk += dt; if (this.fuse > 0) this.fuse -= dt; if (this.tk < 0.5) return; const q = this.tk; this.tk = 0; if (!this.a) { this.begin(); this.sync(); return; }
    const a = this.a, H = this.H, T = this.team; if (!a.alive && !this.lost) { this.lost = 1; this.fuse = null; this.say(`${cap(this.who)} ha muerto. Volved a la ${this.ext.n}: ya no hay nada que hacer aquí.`, 'mal'); if (this.ph < 1) { this.ph = 1; this.freeT = this.t; } }
    if (!this.lost) { this.alarm(q); if (this.ph === 0) this.search(T); } this.care(); if (this.ph >= 1) this.chase(q); if (this.ph === 1 && H.length && H.some((h) => dist(h.x, h.y, this.ext.x, this.ext.y) < 20) && (this.lost || dist(a.x, a.y, this.ext.x, this.ext.y) < 24)) this.call();
    if (this.ph === 2) this.lift(q); this.sync();
  }
  // la milicia se entera: a partir de ahí hay prisa
  alarm(q) {
    const g = this.g; if (!this.loud) { this.hot = g.hostiles.some((h) => h.a.alive && !h.a.downed && !h.a.asleep && h.state === 'combat') ? (this.hot || 0) + q : 0; if (this.hot >= 1.5) { this.loud = this.t; if (this.ph === 0) { this.fuse = this.L.fuse + (this.players < 2 ? 30 : 0); this.say(`Nos han oído. La milicia avisa a la casa: tenéis unos ${Math.round(this.fuse / 60)} minutos.`, 'mal'); } } return; }
    if (this.ph || this.fuse === null) return; const G = this.guards; if (!G.length) { this.clr = (this.clr || 0) + q; if (this.clr > 1.5) { this.fuse = null; this.calm = 1; } return; } this.clr = 0;
    if (this.fuse <= 45 && !this.warned) { this.warned = 1; this.say('Queda menos de un minuto. ¡Entrad ya!', 'mal'); }
    if (this.fuse <= 0) { const k = G.sort((p, r) => dist(p.a.x, p.a.y, this.a.x, this.a.y) - dist(r.a.x, r.a.y, this.a.x, this.a.y))[0].a; this.fuse = null; g.audio?.gunshot(k.gun.w.snd || k.gun.id, k.x, k.y, 1.4, false); g.noise(k.x, k.y, 120, 'shot', k); this.a.health.cause = 'ejecución'; this.a.health.dead = true; this.a.die(Math.atan2(this.a.y - k.y, this.a.x - k.x), k); }
  }
  search(T) {
    const g = this.g, a = this.a; for (const h of this.homes) { if (h.s) continue; for (const o of T) if (inR(h.r, o.x, o.y)) { h.in = 1; h.rooms.forEach((r, i) => inR(r, o.x, o.y) && h.seen.add(i)); } if (!h.real && h.seen.size >= Math.ceil(h.rooms.length * 0.6) && !g.hostiles.some((q) => q.a.alive && !q.a.downed && inR(h.r, q.a.x, q.a.y))) { h.s = 1; this.say(`${h.n} registrada: aquí no está.`); } }
    if (!this.found && T.some((o) => dist(o.x, o.y, a.x, a.y) < 13 && g.world.los(o.x, o.y, 1.5, a.x, a.y, 0.7))) { this.found = this.t; for (const h of this.homes) h.s = 1; this.say(`¡${this.w ? 'Es ella' : 'Es él'}! ${cap(this.who)} está en la ${this.real.n}. Soltad${this.lo}.`, 'bien'); }
  }
  // si le dan por el camino, hay que atenderlo antes de seguir
  care() { const a = this.a; if (this.ph < 1 || this.lost) return; if (a.downed && !this.hurt) { this.hurt = 1; this.say(`¡Le han dado a ${this.who}! Hay que atender${this.lo} o arrastrar${this.lo}.`.replace('a el ', 'al '), 'mal'); } else if (!a.downed) this.hurt = 0; }
  // ---------------------------------------------------------------- acciones (mantener F)
  acts() {
    const L = [], a = this.a; if (this.done || !a) return L; if (this.ph === 0 && a.alive) L.push({ id: 'soltar', x: a.x, y: a.y, r: 1.9, l: `Soltar a ${this.who}`.replace('a el ', 'al '), d: 3 });
    return L;
  }
  act(id, by) {
    if (this.done || !by.alive || by.downed) return ''; const q = this.acts().find((k) => k.id === id); if (!q || dist(by.x, by.y, q.x, q.y) > q.r + 1.2) return '';
    const g = this.g, x = this.a; x.captive = false; x.crouch = false; x.health.plateClass = 3; x.health.plate = 100; x.health.helmet = 1; /* lleva un chaleco y un casco que le da el equipo */ const ai = new FriendlyAI(g, x, { dir: x.aim, role: null }, g.fsq, g.squad.length % 4, cap(this.who.replace(/^(el|la) /, ''))); ai.leaderA = by; ai.roe = 'hold'; ai.freed = 1; g.ai.push(ai); this.ph = 1; this.free = this.t; this.freeT = this.t; this.quiet = !this.loud; this.fuse = null; for (const h of this.homes) h.s = 1; if (!this.found) this.found = this.t;
    this.say(`${cap(this.who)} va con vosotros. Volved a la ${this.ext.n}: el Humvee saldrá en cuanto lleguéis.`, 'bien'); if (!this.loud) this.loud = this.t; g.later(6, () => !this.done && this.say('Se están moviendo por todo el barrio. Vienen a por vosotros.', 'mal')); this.relief('El segundo equipo entra por la avenida'); this.dirty = 1; return '';
  }
  // los jugadores caídos vuelven con el segundo equipo, si queda alguien en pie
  relief(t) { const g = this.g, L = g.humans.filter((h) => !h.alive && !h.gone && !h.left); if (!L.length || !g.zeus) return; g.later(6, () => { if (this.done || !this.H.length) return; const st = g.D.start; let n = 0; L.forEach((h, i) => { if (h.alive || h.gone) return; const p = g.zeus.spot(st.x - 1 - (i >> 1) * 1.6, st.y + (i % 2 ? 1 : -1)); if (p) { g.zeus.revive(h, p[0], p[1]); n++; } }); if (n) this.say(`${t}: ${n === 1 ? 'vuelve un operador' : `vuelven ${n} operadores`}.`, 'bien'); }); }
  // ---------------------------------------------------------------- la milicia acude, por grupos, a donde está el rehén
  chase(q) {
    const g = this.g, a = this.lost ? this.H[0] || this.ext : this.a, L = this.L; this.wT = (this.wT ?? (this.lost ? 8 : 16)) - q; const up = g.hostiles.filter((h) => h.a.alive && !h.a.downed).length, max = L.n + (this.ph === 2 ? 1 : 0);
    if (this.wT <= 0 && this.nw < max && up < 26) { this.wT = this.nw ? 42 : 34; if (this.wave(a)) this.nw++; else this.wT = 5; }
    for (const w of this.waves) { if (!w.G.up.length) continue; w.t -= q; if (w.t > 0) continue; w.t = 9; const to = this.ph === 2 ? this.ext : a; if (!w.G.run || dist(w.x, w.y, to.x, to.y) > 20) { w.x = to.x; w.y = to.y; w.G.order({ k: 'sad', x: to.x + rnd(-5, 5), y: to.y + rnd(-5, 5) }); } }
  }
  wave(a) {
    const g = this.g, W = g.world, Z = g.zeus; Z.free = 1; const n = this.L.wave + (this.players > 2 ? 2 : this.players > 1 ? 1 : 0), T = this.team; let b = null;
    // con la espera ya en marcha, a veces llega una camioneta con ametralladora por la avenida
    if (this.ph === 2 && !this.tech && g.diff !== 'recluta') { this.tech = 1; const G = Z.squad('c_tech', 5, g.D.start.y, 0); if (G) { this.waves.push({ G, x: this.ext.x, y: this.ext.y, t: 14 }); G.order({ k: 'sad', x: this.ext.x - 30, y: this.ext.y }); return true; } }
    for (let k = 0; k < 60; k++) { const u = rnd(5, k % 2 ? W.wm - 5 : W.hm - 5), e = rnd(4.2, 7), far = rnd(0, 1) < 0.5, x = k % 2 ? u : far ? W.wm - e : e, y = k % 2 ? (far ? W.hm - e : e) : u; /* entran andando por el borde del barrio */ if (x < 4 || y < 4 || x > W.wm - 4 || y > W.hm - 4 || W.indoor(x, y)) continue; const c = W.nearestNav(x, y, 3); if (c < 0) continue; const p = W.navXY(c), near = T.reduce((m, o) => Math.min(m, dist(o.x, o.y, p[0], p[1])), 1e9); if (near < 38 || dist(p[0], p[1], g.D.start.x, g.D.start.y) < 35 || W.indoor(p[0], p[1]) || T.some((o) => o.human && W.los(o.x, o.y, 1.5, p[0], p[1], 1.4))) continue; const s = Math.abs(near - 60); if (!b || s < b.s) b = { s, p }; } if (!b) return false;
    const G = Z.group(1), U = ['m_lead', 'm_akm', 'm_rpk', 'm_ak74', 'm_akm', 'm_akm', 'm_ak74']; for (let i = 0; i < n; i++) Z.unit(U[i % U.length], b.p[0] + (i % 3) * 1.3, b.p[1] + ((i / 3) | 0) * 1.3, 0, G); if (!G.ais.length) return false; this.waves.push({ G, x: a.x, y: a.y, t: 9 }); G.order({ k: 'sad', x: a.x, y: a.y }); return true;
  }
  // ---------------------------------------------------------------- el vehículo: entra por el borde del mapa solo con el conductor, espera a que suban todos y sale por donde
  // vino, marcha atrás: en la avenida, con coches y barreras, dar la vuelta lo atasca
  call() { this.ph = 2; this.wait = this.lost ? 25 : this.L.wait; this.wT = Math.min(this.wT ?? 5, 6); this.big = this.people > 7; this.say(`${this.vn} en camino, ${this.wait} segundos. ${this.lost ? 'Esperad ahí.' : 'Coged posiciones y aguantad.'}`, 'bien'); this.relief(`El ${this.vn.toLowerCase()} trae refuerzo`.replace('humvee', 'Humvee')); }
  get people() { return this.g.humans.filter((h) => !h.gone && !h.left).length + this.g.squad.filter((m) => m.a.alive).length + (this.lost ? 0 : 1); }
  get vn() { return this.big ? 'Camión' : 'Humvee'; }
  arrive() {
    const g = this.g, V = g.vehicles, y = g.D.start.y, v = (this.car = V.add({ type: this.big ? 'truck' : 'humvee_cargo', x: g.world.wm + 16, y, h: Math.PI, color: 1 })); v.zeus = 1; v.edge = 1; v.fuel = v.def.fuel; v.dirty = true;
    const ai = g.zeus.unit('s_rifle', g.D.start.x, y, Math.PI); if (ai) { V.sit(v, 0, ai.a); ai.seat = [v, 0]; ai.a.dlv = 1; this.drv = ai; } this.carT = this.t; this.drive([[g.world.wm - 4, y], [185, y], [this.ext.x - 2, y]], 9); this.say(`${this.vn} entrando por el este. ¡No le disparéis!`, 'bien');
  }
  drive(L, max) { const e = L[L.length - 1], ok = this.car.driver && this.car.driver.alive && !this.car.driver.human; if (ok) this.g.vehicles.driveTo(this.car, e[0], e[1], { L, max }); this.to = ok ? L : null; this.max = max; return ok; }
  // el conductor sigue a lo suyo aunque algo le haya parado
  push() { const v = this.car; if (this.to && !v.pilot && !(v.driver && v.driver.human)) { const L = this.to.filter((p) => p[0] < v.x - 3); this.drive(L.length ? L : this.to.slice(-1), this.max); } }
  // quién falta por subir: el rehén y los operadores. Un caído junto al vehículo lo suben los demás
  missing() { const v = this.car, L = []; for (const h of this.H) if (h.veh !== v && !(h.downed && dist(h.x, h.y, v.x, v.y) < 7)) L.push(this.g.net ? this.g.net.nameOf(h) : 'tú'); if (!this.lost && this.a.veh !== v) L.push(this.who); return L; }
  lift(q) {
    const g = this.g, V = g.vehicles, st = g.D.start; if (this.wait > 0) { this.wait -= q; if (this.wait > 0) return; this.wait = 0; this.arrive(); } const v = this.car, W = g.world;
    // sin vehículo se sale a pie, por el mismo sitio
    if (!v || v.dead || v.over || v.fire > 0.5) { if (!this.foot) { this.foot = 1; this.go = 0; this.say(`Hemos perdido el ${this.vn === 'Camión' ? 'camión' : 'Humvee'}. Salid a pie por el borde este.`, 'mal'); } const near = (a) => a.x > W.wm - 5 && Math.abs(a.y - st.y) < 14; if (this.H.length && this.H.every(near) && (this.lost || near(this.a))) this.end('fuera'); return; }
    if (!this.car1) { this.push(); const d = Math.abs(v.x - this.ext.x); if (d < 12 && (!v.pilot || (v.speed < 0.4 && d < 8) || d < 3)) { v.pilot = null; this.to = null; this.car1 = this.t; this.say('Todos arriba: E junto al vehículo.', 'bien'); for (const m of [this.a.ai, ...g.squad]) if (m && m.command && m.a.alive && !m.a.captive) m.command('mount', v.x, v.y, null, { v: v.id }); } return; }
    if (v.x > W.wm + 5) { this.end('fuera'); return; }
    // al rehén, si va herido o se queda atascado al lado, lo suben a pulso; a los compañeros, si tardan
    const M = this.missing(), H = this.H, up = H.length && H.every((h) => h.veh === v || h.downed), pull = (a) => { if (a.veh === v || a.trans || !a.alive) return; const s = v.def.seats.findIndex((z, i) => i > 0 && V.empty(v, i)); if (s > 0) { if (a.act) a.act = null; V.remove(a); V.sit(v, s, a); if (a.ai) a.ai.path = null; } };
    this.upT = up ? (this.upT || 0) + q : 0; if (!this.lost && this.a.veh !== v && dist(this.a.x, this.a.y, v.x, v.y) < (up ? 14 : 5) && (this.a.downed || this.upT > 7)) pull(this.a);
    const left = g.squad.filter((m) => m.a.alive && m.a.veh !== v); if (this.upT > 14) for (const m of left) if (dist(m.a.x, m.a.y, v.x, v.y) < 30) pull(m.a);
    if (M.length || (left.length && this.upT < 16 && !this.go)) { if (this.go && !(v.driver && v.driver.human)) { this.go = 0; v.rear = null; this.say(`Falta ${M.join(' y ')}`, 'mal'); } return; }
    if (!this.go) { this.go = this.t; this.say('Estamos todos. ¡Nos vamos!', 'bien'); v.rear = [W.wm + 20, st.y, 6.5]; if (!(v.driver && v.driver.alive)) this.say('No hay conductor. Que alguien coja el volante y salga por el este.', 'mal'); } else if (v.driver && !v.driver.human && !v.engine && !(v.startT > 0)) v.startEngine();
  }
  // ---------------------------------------------------------------- lo que se ve
  goals() {
    const a = this.a, who = this.who || 'el rehén', m = [{ id: 'busca', k: 'find', t: `Encontrar a ${who}`.replace('a el ', 'al ') + (this.found || this.ph ? '' : `: ${this.homes.filter((h) => !h.s).length === 1 ? 'queda una casa' : `quedan ${this.homes.filter((h) => !h.s).length} casas`}`), s: this.found || this.ph ? 1 : this.lost ? 2 : 0, cd: this.ph === 0 && !this.found && this.fuse > 0 ? Math.ceil(this.fuse) : undefined }];
    if (this.found || this.ph || this.lost) m.push({ id: 'soltar', k: 'free', t: this.free ? `Sacar de aquí a ${who}`.replace('a el ', 'al ') : `Soltar a ${who}`.replace('a el ', 'al '), s: this.lost ? 2 : this.out ? 1 : 0, x: a.x, y: a.y, cd: this.ph === 0 && this.fuse > 0 ? Math.ceil(this.fuse) : undefined }); if (this.ph) m.push({ id: 'ext', k: 'ext', t: this.ph === 1 ? `Volver a la ${this.ext.n}` : this.wait > 0 ? `Aguantar hasta que llegue el ${this.vn === 'Camión' ? 'camión' : 'Humvee'}` : this.foot ? 'Salir a pie por el borde este' : !this.car1 ? 'Esperar a que pare' : this.go ? 'Salir del barrio por el este' : 'Subir todos', s: this.out ? 1 : 0, cd: this.ph === 2 && this.wait > 0 ? Math.ceil(this.wait) : undefined }); return m;
  }
  extra() { const g = this.g, dead = g.humans.filter((h) => !h.alive || h.gone).length + g.squad.filter((m) => !m.a.alive).length, civ = g.civil ? g.civil.killed[0] : 0; return [{ id: 'calla', k: 'vivos', t: `Soltar${this.lo || 'lo'} antes de que salte la alarma`, s: this.free ? (this.quiet ? 1 : 2) : this.loud ? 2 : 0 }, { id: 'todos', k: 'vivos', t: 'Que vuelva todo el equipo', s: dead ? 2 : this.out ? 1 : 0 }, { id: 'civiles', k: 'vivos', t: 'Ningún vecino muerto por nuestro fuego', s: civ ? 2 : this.out ? 1 : 0 }]; }
  // dónde está la salida: la avenida, el vehículo cuando llega o el borde del mapa
  get at() { const v = this.car, st = this.g.D.start; return this.foot || this.go ? { x: this.g.world.wm - 3, y: st.y } : v && !v.dead && v.x < this.g.world.wm ? v : this.ext; }
  view() {
    const r = (v) => (v === undefined || v === null ? undefined : Math.round(v * 10) / 10), f = (o) => ({ id: o.id, k: o.k, t: o.t, s: o.s, x: r(o.x), y: r(o.y), cd: o.cd, p: 0, at: 0, n: o.n }), C = this.found || this.ph ? [] : this.homes.filter((h) => !h.s).map((h) => ({ id: 'casa' + h.i, k: 'casa', n: h.n, t: h.n + ' por registrar', s: 0, x: h.c[0], y: h.c[1] }));
    return { city: 1, u: [], i: [], c: [], z: [], o: { n: `Rescate ${this.de}`, ty: 'rescate', m: this.goals().map(f), s: C.concat(this.a ? this.extra() : []).map(f), e: { n: this.ext.n, x: r(this.at.x), y: r(this.at.y) }, a: this.acts().map((q) => Object.assign({}, q, { x: r(q.x), y: r(q.y) })), z: null, c: 0, path: null, rv: null, msg: this.msgs.slice(-4), mn: this.n } };
  }
  sync() { const g = this.g, v = this.view(), k = JSON.stringify(v); if (k === this.key) return; this.key = k; g.warView = v; if (g.net && g.net.isHost) g.net.sendWar(v); }
  // ---------------------------------------------------------------- final
  end(how) {
    if (this.done) return; const g = this.g; if (how === 'fuera') this.out = !this.lost; const st = this.out ? 'exito' : 'fracaso', M = this.goals(), X = this.extra(), kills = g.hostiles.filter((h) => !h.a.alive).length, W = cap(this.who || 'el rehén'); if (!this.out && how !== 'fuera') for (const m of M) if (!m.s) m.s = 2;
    const bon = X.filter((x) => x.s === 1).length, txt = this.out ? `${W} está a salvo. ${['El precio ha sido alto.', 'No ha salido limpio, pero ha salido.', 'Buen trabajo.', 'Ni un fallo: así se hace.'][bon]}` : this.lost ? `${W} no ha salido con vida. El equipo vuelve sin ${this.w ? 'ella' : 'él'}.` : `Ha caído todo el equipo. ${W} sigue en manos de la milicia.`;
    this.done = { st, id: 'rescate', type: 'rescate', name: `Rescate ${this.de || 'fallido'}`, main: M.map((o) => [o.t, o.s]), sec: X.map((o) => [o.t, o.s]), t: Math.round(this.t), kills, civ: g.civil ? g.civil.killed[0] : 0, txt, again: 1 }; g.overT = true; this.sync(); g.events.emit('over', st === 'exito', '', this.done);
  }
}
