// Una misión en un barrio, para 1 a 4 jugadores. Aquí va lo que comparten todas: la alarma, los nidos, los grupos que acuden, los operadores que
// vuelven, el vehículo que os recoge, los objetivos que se ven y el final. Cada misión (rescue.js, tasks.js) pone lo suyo. Solo existe en el
// anfitrión, que manda a los demás lo que se ve (warView, como en las operaciones). El reparto de la milicia está en jobShape.js.
//   ph 0 lo que hay que hacer · 1 volver a la avenida con quien haya que sacar · 2 el vehículo viene, se sube y se sale
import { dist, S, srnd as rnd } from '../core/util.js';
import { Actor } from './actors.js';
import { Escorted } from './escort.js';
import { lv, nests, inR } from './jobShape.js';
import { homeward, stay } from './homeward.js';
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), dirOf = (dx, dy) => ['al este', 'al sureste', 'al sur', 'al suroeste', 'al oeste', 'al noroeste', 'al norte', 'al noreste'][Math.round(((Math.atan2(dy, dx) + 6.2832) % 6.2832) / 0.7854) % 8];
export const al = (s) => s.replace(/\ba el /g, 'al ').replace(/\bde el /g, 'del ');
export class Job {
  constructor(g, players = 1, type = '') {
    this.g = g; g.mission = this; this.type = type; this.L = lv(g); this.P = g.homes; this.homes = this.P.list.map((h) => Object.assign({ s: 0, seen: new Set(), in: 0 }, h)); this.ph = 0; this.t = 0; this.tk = 0; this.msgs = []; this.late = []; this.n = 0; this.done = null; this.waves = []; this.nw = 0; this.players = players; this.tips = 0; this.charges = [];
    const st = (this.road = g.D.gate || g.D.road || g.D.start); let e = null; for (let dx = 22; dx > 6 && !e; dx -= 1.5) { const n = g.world.nearestNav(st.x - dx, st.y, 2); if (n >= 0) e = g.world.navXY(n); } this.ext = { x: e ? e[0] : st.x - 6, y: e ? e[1] : st.y, n: 'avenida del este' }; this.lost = 0; this.fuse = null;
  }
  // mientras se llega (arrive.js) no hay mensajes ni corre el tiempo: lo que se diga entonces se oye después
  get busy() { return !!(this.g.arr && this.g.arr.busy); }
  say(t, k = 'info') { if (this.busy) { this.late.push([t, k]); return; } this.msgs.push({ t, k, at: Math.round(this.t) }); if (this.msgs.length > 12) this.msgs.shift(); this.n++; this.g.events.emit('opmsg', t, k); }
  get H() { return this.g.humans.filter((h) => h.alive && !h.gone); }
  get team() { return [...this.H, ...this.g.squad.map((m) => m.a).filter((a) => a.alive)]; }
  // a quién hay que sacar: [{ a, n }]
  get carry() { return []; }
  // ya no queda nada que hacer: la espera es corta
  get brief() { return this.lost; }
  foes(x, y, r) { return this.g.hostiles.filter((h) => h.a.alive && !h.a.downed && !h.a.asleep && dist(h.a.x, h.a.y, x, y) < r); }
  sees(o, x, y, r, z = 0.7) { return dist(o.x, o.y, x, y) < r && this.g.world.los(o.x, o.y, 1.5, x, y, z); }
  // alguien a quien sacar, quieto donde está. cap 2: vecino · 1: de los nuestros
  person(x, y, o) { const g = this.g, own = !!o.own, a = new Actor(g, { team: 0, x, y, dir: o.dir ?? S.next() * 6, guns: ['g19'], kit: own ? 'operator' : 'civil', seed: o.seed, role: null, armor: { plate: own ? 1 : 0, helmet: own ? 1 : 0 }, mags: own ? 2 : 0, bandages: 0 }); if (!own) { a.guns[0].mag = a.guns[0].chamber = 0; a.guns[0].mags = []; } a.crouch = true; a.captive = true; a.hostage = 1; a.owner = 0; a.sp = { sq: o.sq || 'Rehén', tm: 0, cap: own ? 1 : 2, reb: o.seed }; g.addActor(a); return a; }
  // se une al equipo y sigue a quien lo ha soltado, con el chaleco y el casco que le dan
  take(x, by, who, own) { const g = this.g; x.captive = false; x.crouch = false; if (!own) { x.health.plateClass = 3; x.health.plate = 100; x.health.helmet = 1; } const ai = new Escorted(g, x, { dir: x.aim, role: null }, g.fsq, g.squad.length % 4, cap(who.replace(/^(el|la) /, ''))); ai.leaderA = by; ai.roe = 'hold'; ai.freed = 1; g.ai.push(ai); return ai; }
  guns() {
    const g = this.g, Z = g.zeus, W = g.world, rk = g.diff === 'recluta'; Z.free = 1; this.mgs = nests(g, this.L.mg + (this.players > 2 ? 1 : 0), this.ext); this.mgs.forEach((c, i) => { let id = null; if (c.made) { const q = Z.put('e:' + c.kind, c.x, c.y, c.dir); id = q && q.id; } else { const q = Z.compose('k_nest', c.x, c.y, c.dir); id = q && (q.find((e) => e.k === 'e') || {}).id; } if (id === null || id === undefined) return; c.id = id; const M = g.emp(id), sq = 'Nido ' + (i + 1), [x, y] = M.seatRest; g.spawnHostile({ sq, x, y, dir: c.dir, wpn: 'akm', st: 'idle', mount: id });
      if (!rk) { const n = W.nearestNav(c.x - Math.cos(c.dir) * 3 + Math.sin(c.dir) * 1.2, c.y - Math.sin(c.dir) * 3 - Math.cos(c.dir) * 1.2, 4); if (n >= 0) { const [a, b] = W.navXY(n); g.spawnHostile({ sq, x: a, y: b, dir: c.dir + 0.6, wpn: 'ak74', st: 'idle', role: 'leader' }); } } });
  }
  tip() { return ''; }
  // ---------------------------------------------------------------- cada fotograma; piensa cada medio segundo
  update(dt) {
    if (this.done) return; const wait = this.busy; if (!wait) { this.t += dt; if (this.fuse > 0) this.fuse -= dt; if (this.clk > 0) this.clk -= dt; } this.tk += dt; if (this.tk < 0.5) return; const q = this.tk; this.tk = 0; if (!this.on) { this.on = 1; this.begin(); this.sync(); return; } if (wait) return;
    if (this.late.length && (this.lateT = (this.lateT ?? 1) - q) <= 0) { this.lateT = 4.5; this.say(...this.late.shift()); }
    this.blows(q); this.think(q); if (this.done) return; if (this.ph >= 1 || this.siege) this.chase(q); const H = this.H, e = this.ext; if (this.ph === 1 && H.length && H.some((h) => dist(h.x, h.y, e.x, e.y) < 20) && this.carry.every((k) => dist(k.a.x, k.a.y, e.x, e.y) < 24)) this.call();
    if (this.ph === 2) this.lift(q); this.sync();
  }
  // la milicia se entera cuando alguien lleva un momento peleando
  heard(q) { if (this.loud) return false; this.hot = this.g.hostiles.some((h) => h.a.alive && !h.a.downed && !h.a.asleep && h.state === 'combat') ? (this.hot || 0) + q : 0; if (this.hot < 1.5) return false; this.loud = this.t; return true; }
  // hecho lo que había que hacer (o perdido): a la avenida
  back() { this.ph = 1; this.fuse = null; this.clk = undefined; if (!this.loud) this.loud = this.t; }
  // ---------------------------------------------------------------- acciones (mantener F)
  acts() { return []; }
  // a quien va con vosotros se le puede dejar en un sitio seguro y recogerlo después
  waits() { if (this.done || this.ph < 1) return []; return this.carry.filter((k) => k.a && k.a.alive && !k.a.downed && !k.a.veh && !k.a.trans && !k.a.captive && k.a.ai && k.a.ai.esc).map((k) => ({ id: 'espera' + k.a.id, x: k.a.x, y: k.a.y, r: 1.5, l: k.a.ai.order.type === 'stay' ? 'Sígueme' : 'Espera aquí', d: 0.35 })); }
  all() { return this.acts().concat(this.waits()); }
  can(id, by) { if (this.done || !by.alive || by.downed) return null; const q = this.all().find((k) => k.id === id); return !q || dist(by.x, by.y, q.x, q.y) > q.r + 1.2 ? null : q; }
  act(id, by) { if (!this.can(id, by)) return ''; if (id.startsWith('espera')) { const k = this.carry.find((q) => 'espera' + q.a.id === id), ai = k.a.ai; if (ai.order.type === 'stay') { ai.order = { type: 'follow' }; ai.trail.length = 0; } else ai.order = { type: 'stay', x: k.a.x, y: k.a.y }; ai.leaderA = by; ai.path = null; ai.repathT = 0; this.sync(); return ''; } const t = this.use(id, by) || ''; this.sync(); return t; }
  // cargas puestas: { t, x, y, by, f: qué se rompe }
  charge(x, y, by, t, f) { this.charges.push({ t, x, y, by, f }); this.g.audio?.play?.('gren_pin', x, y, { gain: 1, wet: 0.2 }); this.say(`Carga puesta: ${t} segundos. ¡Alejaos!`, 'mal'); }
  blows(q) { if (this.charges.length) this.charges = this.charges.filter((c) => { if ((c.t -= q) > 0) return true; this.boom(c.x, c.y, c.by, 4); c.f && c.f(); return false; }); }
  boom(x, y, by, n = 3) { const g = this.g; for (const [dx, dy] of [[0, 0], [0.9, 0.6], [-0.8, -0.7], [0.5, -1.2], [-1.1, 0.8]].slice(0, n)) g.explosives.explode(x + dx, y + dy, 0.6, by || null, 'rpg', undefined, 'c4'); g.noise(x, y, 400, 'shot', by || this.H[0]); g.events.emit('blast', x, y); }
  // unos papeles o un ordenador que no son lo principal, en una casa
  papers(h) { const g = this.g, L = (h.rooms || []).filter((r) => r !== h.room && (r[2] - r[0]) * (r[3] - r[1]) > 4), r = L[g.seed % Math.max(1, L.length)] || h.room || h.r, W = g.world, n = W.nearestNav((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 3); if (n < 0) return; const [x, y] = W.navXY(n), Z = g.zeus; Z.free = 1; const p = Z.put('maletin', x, y, (g.seed % 63) / 10); this.doc = { x, y, s: 0, id: p && p.id, h }; }
  docAct() { const d = this.doc; return d && !d.s && this.team.some((o) => this.sees(o, d.x, d.y, 9, 0.3)) ? [{ id: 'doc', x: d.x, y: d.y, r: 1.7, l: 'Recoger los documentos', d: 1.6 }] : []; }
  docTake() { this.doc.s = 1; if (this.doc.id) this.g.zeus.del({ k: 'p', id: this.doc.id }); this.say('Documentos recogidos. El mando los agradecerá.', 'bien'); }
  relief(t) { const g = this.g, L = g.humans.filter((h) => !h.alive && !h.gone && !h.left); if (!L.length || !g.zeus) return; g.later(6, () => { if (this.done || !this.H.length) return; const st = this.road; let n = 0; L.forEach((h, i) => { if (h.alive || h.gone) return; const p = g.zeus.spot(st.x - 1 - (i >> 1) * 1.6, st.y + (i % 2 ? 1 : -1)); if (p) { g.zeus.revive(h, p[0], p[1]); n++; } }); if (n) this.say(`${t}: ${n === 1 ? 'vuelve un operador' : `vuelven ${n} operadores`}.`, 'bien'); }); }
  // ---------------------------------------------------------------- la milicia acude, por grupos, a donde está lo que os lleváis
  get target() { const k = this.carry[0]; return k ? k.a : this.H[0] || this.ext; }
  get most() { return this.L.n + (this.ph === 2 ? 1 : 0); }
  chase(q) {
    const g = this.g, a = this.target, L = this.L; this.wT = (this.wT ?? (this.lost ? 8 : 16)) - q; const up = g.hostiles.filter((h) => h.a.alive && !h.a.downed).length;
    if (this.wT <= 0 && this.nw < this.most && up < 26) { this.wT = this.nw ? 42 : 34; if (this.wave(a)) this.nw++; else this.wT = 5; }
    for (const w of this.waves) { if (!w.G.up.length) continue; w.t -= q; if (w.t > 0) continue; w.t = 9; const to = this.ph === 2 ? this.ext : a; if (!w.G.run || dist(w.x, w.y, to.x, to.y) > 20) { w.x = to.x; w.y = to.y; w.G.order({ k: 'sad', x: to.x + rnd(-5, 5), y: to.y + rnd(-5, 5) }); } }
  }
  wave(a) {
    const g = this.g, W = g.world, Z = g.zeus; Z.free = 1; const n = this.L.wave + (this.players > 2 ? 2 : this.players > 1 ? 1 : 0), T = this.team; let b = null;
    // con la espera ya en marcha, a veces llega una camioneta con ametralladora por la avenida
    if (this.ph === 2 && !this.tech && g.diff !== 'recluta') { this.tech = 1; const G = Z.squad('c_tech', 5, this.road.y, 0); if (G) { this.waves.push({ G, x: this.ext.x, y: this.ext.y, t: 14 }); G.order({ k: 'sad', x: this.ext.x - 30, y: this.ext.y }); return true; } }
    for (let k = 0; k < 60; k++) { const u = rnd(5, k % 2 ? W.wm - 5 : W.hm - 5), e = rnd(4.2, 7), far = rnd(0, 1) < 0.5, x = k % 2 ? u : far ? W.wm - e : e, y = k % 2 ? (far ? W.hm - e : e) : u; /* entran andando por el borde del barrio */ if (x < 4 || y < 4 || x > W.wm - 4 || y > W.hm - 4 || W.indoor(x, y)) continue; const c = W.nearestNav(x, y, 3); if (c < 0) continue; const p = W.navXY(c), near = T.reduce((m, o) => Math.min(m, dist(o.x, o.y, p[0], p[1])), 1e9); if (near < 38 || dist(p[0], p[1], this.road.x, this.road.y) < 35 || W.indoor(p[0], p[1]) || T.some((o) => o.human && W.los(o.x, o.y, 1.5, p[0], p[1], 1.4))) continue; const s = Math.abs(near - 60); if (!b || s < b.s) b = { s, p }; } if (!b) return false;
    const G = Z.group(1), U = ['m_lead', 'm_akm', 'm_rpk', 'm_ak74', 'm_akm', 'm_akm', 'm_ak74']; for (let i = 0; i < n; i++) Z.unit(U[i % U.length], b.p[0] + (i % 3) * 1.3, b.p[1] + ((i / 3) | 0) * 1.3, 0, G); if (!G.ais.length) return false; this.waves.push({ G, x: a.x, y: a.y, t: 9 }); G.order({ k: 'sad', x: a.x, y: a.y }); return true;
  }
  // ---------------------------------------------------------------- el vehículo: entra por el borde del mapa solo con el conductor, espera a que suban todos y sale por donde
  // vino: da la vuelta donde quepa, retrocediendo si hace falta, y sale de frente (homeward.js)
  call() { this.ph = 2; this.wait = this.brief ? 25 : this.L.wait; this.wT = Math.min(this.wT ?? 5, 6); this.big = this.people > 7; this.say(`${this.vn} en camino, ${this.wait} segundos. ${this.brief ? 'Esperad ahí.' : 'Coged posiciones y aguantad.'}`, 'bien'); this.relief(`El ${this.vn.toLowerCase()} trae refuerzo`.replace('humvee', 'Humvee')); }
  get people() { return this.g.humans.filter((h) => !h.gone && !h.left).length + this.g.squad.filter((m) => m.a.alive).length + this.carry.length; }
  get vn() { return this.big ? 'Camión' : 'Humvee'; }
  arrive() {
    const g = this.g, V = g.vehicles, y = this.road.y, v = (this.car = V.add({ type: this.big ? 'truck' : 'humvee_cargo', x: g.world.wm + 16, y, h: Math.PI, color: 1 })); v.zeus = 1; v.edge = 1; v.fuel = v.def.fuel; v.dirty = true;
    const ai = g.zeus.unit('s_rifle', this.road.x, y, Math.PI); if (ai) { V.sit(v, 0, ai.a); ai.seat = [v, 0]; ai.a.dlv = 1; ai.a.noRec = 1; this.drv = ai; } this.carT = this.t; this.drive([[g.world.wm - 4, y], [this.road.x - 10, y], [this.ext.x - 2, y]], 9); this.say(`${this.vn} entrando por el este. ¡No le disparéis!`, 'bien');
  }
  drive(L, max) { const e = L[L.length - 1], ok = this.car.driver && this.car.driver.alive && !this.car.driver.human; if (ok) this.g.vehicles.driveTo(this.car, e[0], e[1], { L, max }); this.to = ok ? L : null; this.max = max; return ok; }
  // el conductor sigue a lo suyo aunque algo le haya parado
  push() { const v = this.car; if (this.to && !v.pilot && !(v.driver && v.driver.human)) { const L = this.to.filter((p) => p[0] < v.x - 3); this.drive(L.length ? L : this.to.slice(-1), this.max); } }
  // quién falta por subir. Un operador caído junto al vehículo lo suben los demás
  missing() { const v = this.car, L = []; for (const h of this.H) if (h.veh !== v && !(h.downed && dist(h.x, h.y, v.x, v.y) < 7)) L.push(this.g.net ? this.g.net.nameOf(h) : 'tú'); for (const k of this.carry) if (k.a.veh !== v) L.push(k.n); return L; }
  lift(q) {
    const g = this.g, V = g.vehicles, st = this.road; if (this.wait > 0) { this.wait -= q; if (this.wait > 0) return; this.wait = 0; this.arrive(); } const v = this.car, W = g.world;
    // sin vehículo se sale a pie, por el mismo sitio
    if (!v || v.dead || v.over || v.fire > 0.5) { if (!this.foot) { this.foot = 1; this.go = 0; this.say(`Hemos perdido el ${this.vn === 'Camión' ? 'camión' : 'Humvee'}. Salid a pie por el borde este.`, 'mal'); } const near = (a) => a.x > W.wm - 5 && Math.abs(a.y - st.y) < 14; if (this.H.length && this.H.every(near) && this.carry.every((k) => near(k.a))) this.end('fuera'); return; }
    if (!this.car1) { this.push(); const d = Math.abs(v.x - this.ext.x); this.haltT = v.speed < 0.6 && d < 20 && this.t - this.carT > 6 ? (this.haltT || 0) + q : 0; /* con gente en medio de la calle se queda donde pueda */ if (this.haltT > 3 || d < 12 && (!v.pilot || (v.speed < 0.4 && d < 8) || d < 3)) { v.pilot = null; this.to = null; this.car1 = this.t; this.say('Todos arriba: E junto al vehículo.', 'bien'); for (const m of [...this.carry.map((k) => k.a.ai), ...g.squad]) if (m && m.command && m.a.alive && !m.a.captive) m.command('mount', v.x, v.y, null, { v: v.id }); } return; }
    if (v.x > W.wm + 5) { this.end('fuera'); return; }
    // a quien hay que sacar, si va herido o se queda atascado al lado, lo suben a pulso; a los compañeros, si tardan
    const M = this.missing(), H = this.H, up = H.length && H.every((h) => h.veh === v || h.downed), pull = (a) => { if (a.veh === v || a.trans || !a.alive) return; const s = v.def.seats.findIndex((z, i) => i > 0 && V.empty(v, i)); if (s > 0) { if (a.act) a.act = null; V.remove(a); V.sit(v, s, a); if (a.ai) a.ai.path = null; } };
    this.upT = up ? (this.upT || 0) + q : 0; for (const { a } of this.carry) if (a.veh !== v && dist(a.x, a.y, v.x, v.y) < (up ? 14 : 5) && (a.downed || this.upT > 7)) pull(a);
    const left = g.squad.filter((m) => m.a.alive && m.a.veh !== v); if (this.upT > 14) for (const m of left) if (dist(m.a.x, m.a.y, v.x, v.y) < 30) pull(m.a);
    if (M.length || (left.length && this.upT < 16 && !this.go)) { if (this.go && !(v.driver && v.driver.human)) { this.go = 0; stay(v); this.say(`Falta ${M.join(' y ')}`, 'mal'); } return; }
    if (!this.go) { this.go = this.t; this.say('Estamos todos. ¡Nos vamos!', 'bien'); if (!(v.driver && v.driver.alive)) this.say('No hay conductor. Que alguien coja el volante y salga por el este.', 'mal'); } if (v.driver && v.driver.alive && !v.driver.human) homeward(V, v, [[(this.ext.x + st.x) / 2, st.y], [st.x, st.y], [W.wm - 4, st.y], [W.wm + 20, st.y]], q);
  }
  // ---------------------------------------------------------------- lo que se ve
  extGoal() { return { id: 'ext', k: 'ext', t: this.ph === 1 ? `Volver a la ${this.ext.n}` : this.wait > 0 ? `Aguantar hasta que llegue el ${this.vn === 'Camión' ? 'camión' : 'Humvee'}` : this.foot ? 'Salir a pie por el borde este' : !this.car1 ? 'Esperar a que pare' : this.go ? 'Salir del barrio por el este' : 'Subir todos', s: this.out ? 1 : 0, cd: this.ph === 2 && this.wait > 0 ? Math.ceil(this.wait) : undefined }; }
  extra() { const g = this.g, dead = g.humans.filter((h) => !h.alive || h.gone).length + g.squad.filter((m) => !m.a.alive).length, civ = g.civil ? g.civil.killed[0] : 0, d = this.doc; return [...(d ? [{ id: 'docs', k: 'grab', t: 'Recoger los documentos de la casa', s: d.s ? 1 : this.ph === 2 && this.go ? 2 : 0, n: 'Documentos', x: d.s || !this.docSeen ? undefined : d.x, y: d.y, at: 1 }] : []), { id: 'todos', k: 'vivos', t: 'Que vuelva todo el equipo', s: dead ? 2 : this.out ? 1 : 0 }, { id: 'civiles', k: 'vivos', t: 'Ningún vecino muerto por nuestro fuego', s: civ ? 2 : this.out ? 1 : 0 }]; }
  marks() { return []; }
  // dónde está la salida: la avenida, el vehículo cuando llega o el borde del mapa
  get at() { const v = this.car, st = this.road; return this.foot || this.go ? { x: this.g.world.wm - 3, y: st.y } : v && !v.dead && v.x < this.g.world.wm ? v : this.ext; }
  view() {
    if (this.doc && !this.doc.s && !this.docSeen && this.docAct().length) this.docSeen = 1; const r = (v) => (v === undefined || v === null ? undefined : Math.round(v * 10) / 10), f = (o) => ({ id: o.id, k: o.k, t: o.t, s: o.s, x: r(o.x), y: r(o.y), cd: o.cd, p: o.p || 0, at: o.at || 0, n: o.n });
    return { city: 1, u: [], i: [], c: [], z: [], o: { n: this.title, ty: this.type, m: this.goals().map(f), s: this.marks().concat(this.on ? this.extra() : []).map(f), e: { n: this.ext.n, x: r(this.at.x), y: r(this.at.y) }, a: this.busy ? [] : this.all().map((q) => Object.assign({}, q, { x: r(q.x), y: r(q.y) })), z: null, c: 0, path: null, rv: null, msg: this.msgs.slice(-4), mn: this.n } };
  }
  sync() { const g = this.g, v = this.view(), k = JSON.stringify(v); if (k === this.key) return; this.key = k; g.warView = v; if (g.net && g.net.isHost) g.net.sendWar(v); }
  // ---------------------------------------------------------------- final. how: 'fuera' (se ha salido) o 'caidos'. result() dice qué se ha conseguido: [estado, texto]
  end(how) {
    if (this.done) return; const g = this.g; this.left = how === 'fuera'; this.out = this.left && !this.lost; const [st, txt] = this.result(this.left), M = this.goals(), X = this.extra(), kills = g.hostiles.filter((h) => !h.a.alive).length; if (!this.out && !this.left) for (const m of M) if (!m.s) m.s = 2;
    this.done = { st, id: this.type, type: this.type, name: this.title, main: M.map((o) => [o.t, o.s]), sec: X.map((o) => [o.t, o.s]), t: Math.round(this.t), kills, civ: g.civil ? g.civil.killed[0] : 0, txt, again: 1 }; g.overT = true; this.sync(); g.events.emit('over', st === 'exito', '', this.done);
  }
  get stars() { return this.extra().filter((x) => x.s === 1).length; }
  get close() { return ['El precio ha sido alto.', 'No ha salido limpio, pero ha salido.', 'Buen trabajo.', 'Ni un fallo: así se hace.'][Math.min(3, this.stars)]; }
}
