// Las demás misiones de barrio, sobre lo común de job.js: capturar a un cabecilla que intentará marcharse, desactivar tres artefactos con el
// tiempo corriendo, volar tres alijos y sacar a la tripulación de un helicóptero derribado con la milicia encima.
import { dist, clamp, angDiff } from '../core/util.js';
import { entries } from '../world/entries.js';
import { Job, cap, al } from './job.js';
import { inR } from './jobShape.js';
const mark = (h, t) => ({ id: 'casa' + h.i, k: 'casa', n: h.n, t, s: 0, x: h.c[0], y: h.c[1] });

// ================================================================ captura
// Está en una casa conocida, con su escolta. Si oye tiros, al rato sale corriendo hacia un vehículo que le espera al final de una calle y se va.
// Se rinde si le pilláis solo y encañonado, si está aturdido con alguien encima o si cae herido. Muerto vale menos: hay que registrarlo.
const FLEE = { recluta: 50, veterano: 32, elite: 20 };
export class Capture extends Job {
  get title() { return `Captura de ${this.who || 'un cabecilla'}`; }
  get carry() { return this.held && this.a.alive ? [{ a: this.a, n: this.who }] : []; }
  get brief() { return this.lost && !this.reg; }
  begin() {
    const g = this.g; this.who = ['Abu Nadir', 'Tarik Zaman', 'Yusuf Darwish', 'Karim Sayid'][g.seed % 4]; this.h = this.homes[0]; this.v = g.hostiles.find((q) => q.a.sp && q.a.sp.vip) || null; if (this.v) { this.a = this.v.a; this.a.vip = 1; this.v.sp = this.a.sp; } else this.lost = 1; this.guns(); this.papers(this.h); this.ride0();
    this.say(`${this.who} manda en este barrio. Está ahora mismo en la casa marcada, con su escolta. Lo queremos vivo.`); g.later(7, () => !this.done && this.say('Si oye disparos, intentará marcharse: tiene un coche en alguna salida. Cerradle el paso antes de entrar, o entrad sin que os oigan.'));
  }
  // el vehículo que le espera: donde una calle sale del barrio, lejos de por donde habéis entrado
  ride0() { const g = this.g, L = (g.D.ents || (g.D.ents = entries(g.world, g.D))).filter((e) => e.k === 'hum' && e.id !== 'hum_e'), st = g.D.start, c = this.h.c, e = L.map((q) => ({ q, s: dist(q.x, q.y, st.x, st.y) * 0.6 - Math.abs(dist(q.x, q.y, ...c) - 60) })).filter((k) => dist(k.q.x, k.q.y, st.x, st.y) > 40).sort((a, b) => b.s - a.s)[0]; if (!e) return; this.exit = e.q; const Z = g.zeus; Z.free = 1; const v = Z.vehicle('technical', e.q.x, e.q.y, e.q.dir + Math.PI); if (!v) return; v.edge = 1; this.car0 = v; const G = Z.group(1, 'Conductor'), ai = Z.unit('m_ak74', e.q.x + 2, e.q.y + 2, 0, G); if (ai) { g.vehicles.sit(v, 0, ai.a); ai.seat = [v, 0]; this.drv0 = ai; } }
  think(q) {
    const g = this.g, W = g.world, a = this.a, v = this.v; if (this.ph >= 1) { if (this.held && !a.alive && !this.lost) { this.lost = 1; this.held = 0; this.say(`${this.who} ha muerto por el camino.`, 'mal'); } return; } if (!a) { this.back(); return; }
    if (!this.found && this.team.some((o) => this.sees(o, a.x, a.y, 34, 1.2)) && a._vis !== false) { this.found = this.t; this.say(`Ese es ${this.who}. No lo matéis.`, 'bien'); }
    if (!a.alive) { if (!this.dead) { this.dead = 1; this.lost = 1; this.say(`${this.who} ha muerto. Vivo valía más: registrad el cuerpo y volved.`, 'mal'); } return; }
    if (this.heard(q)) { this.fl = FLEE[g.diff] || 32; this.say('Nos han oído. Si va a marcharse, será ahora.', 'mal'); }
    if (this.fl > 0) { this.fl -= q; if (this.fl <= 0) this.flee(); } if (this.run) this.away(q); this.corner(q);
  }
  // sale con quien tenga más cerca
  flee() { const g = this.g, Z = g.zeus, v = this.v; if (this.run || !this.a.alive || this.a.downed) return; this.run = this.t; const L = this.foes(this.a.x, this.a.y, 14).filter((h) => h !== v && !h.a.veh && !h.a.mount).slice(0, 2); this.G = Z.adopt([v, ...L]); this.go2 = this.car0 && !this.car0.dead ? [this.car0.x, this.car0.y] : this.exit ? [this.exit.x, this.exit.y] : [6, this.a.y]; if (this.G) this.G.order({ k: 'force', x: this.go2[0], y: this.go2[1] }); }
  away(q) {
    const g = this.g, a = this.a, V = g.vehicles, v = this.car0, W = g.world; if (this.in0) { const out = a.x < -4 || a.y < -4 || a.x > W.wm + 4 || a.y > W.hm + 4; if (out) { this.escape(); return; } if (a.veh !== v) { this.in0 = 0; this.go2 = null; } else if (v.dead || v.over || !(v.driver && v.driver.alive)) { V.leave(a); this.in0 = 0; this.go2 = null; this.car0 = null; } else if (!v.pilot && v.speed < 0.5) this.drive0(); return; }
    if (a.veh || a.trans || a.downed) return; if (v && !v.dead && !v.over && v.driver && v.driver.alive && dist(a.x, a.y, v.x, v.y) < 3.6) { V.sit(v, 1, a); this.v.seat = [v, 1]; this.in0 = 1; this.drive0(); return; }
    if (!v || v.dead || !(v.driver && v.driver.alive)) { const e = this.exit; if (e && (!this.go2 || this.go2[2] !== 1)) { this.go2 = [clamp(e.from[0], 3, W.wm - 3), clamp(e.from[1], 3, W.hm - 3), 1]; if (this.G) this.G.order({ k: 'force', x: this.go2[0], y: this.go2[1] }); } if (a.x < 5 || a.y < 5 || a.x > W.wm - 5 || a.y > W.hm - 5) { this.escape(); return; } }
    this.rT = (this.rT || 0) - q; if (this.rT <= 0 && this.G && this.go2) { this.rT = 5; if (!this.G.run || dist(this.G.wp ? this.G.wp.x : 0, this.G.wp ? this.G.wp.y : 0, this.go2[0], this.go2[1]) > 1) this.G.order({ k: 'force', x: this.go2[0], y: this.go2[1] }); }
  }
  drive0() { const e = this.exit, f = e.from, v = this.car0; this.g.vehicles.driveTo(v, f[0] - Math.cos(e.dir) * 6, f[1] - Math.sin(e.dir) * 6, { L: [[v.x, v.y], f, [f[0] - Math.cos(e.dir) * 6, f[1] - Math.sin(e.dir) * 6]], max: 11 }); }
  escape() { const g = this.g, v = this.car0; this.gone = 1; this.lost = 1; if (this.in0 && v) { const L = v.seats.filter((o) => o && !o.human); g.zeus.del({ k: 'v', id: v.id }); for (const o of L) if (!o.gone) g.zeus.gone(o); } else g.zeus.gone(this.a); this.say(`${this.who} ha salido del barrio. Lo hemos perdido. Volved a la ${this.ext.n}.`, 'mal'); this.back(); }
  // acorralado: solo, con un arma encima, o aturdido
  corner(q) {
    const g = this.g, a = this.a; if (this.yield || a.veh || a.trans) return; if (a.downed) { this.give(); return; } const near = this.team.filter((o) => !o.downed && this.sees(o, a.x, a.y, 9, 1.2)); if (!near.length) { this.cT = 0; return; }
    const stun = a.stunT > g.time, pals = g.hostiles.some((h) => h !== this.v && h.a.alive && !h.a.downed && dist(h.a.x, h.a.y, a.x, a.y) < 9 && g.world.los(h.a.x, h.a.y, 1.4, a.x, a.y, 1.4)), aim = near.some((o) => Math.abs(angDiff(o.aim, Math.atan2(a.y - o.y, a.x - o.x))) < 0.3 && dist(o.x, o.y, a.x, a.y) < 7.5); this.cT = stun ? 9 : !pals && aim ? (this.cT || 0) + q : 0; if (this.cT >= 1) this.give();
  }
  // tira el arma: deja de ser un enemigo y pasa a ser alguien a quien llevarse, con la misma ropa y en el mismo sitio
  give() { const g = this.g, o = this.a, x = o.x, y = o.y, d = o.aim; this.yield = this.t; this.run = 0; this.fl = 0; if (o.mount) o.mount.dismount(); g.zeus.gone(o); const c = g.world.nearestNav(x, y, 3), p = c >= 0 ? g.world.navXY(c) : [x, y]; this.a = this.person(p[0], p[1], { seed: o.sp.reb, dir: d, sq: 'Detenido' }); this.v = null; this.say(`${this.who} se rinde. Esposadlo.`, 'bien'); }
  acts() { const a = this.a, L = this.docAct(); if (this.ph === 0 && a) { if (this.yield && a.alive) L.push({ id: 'detener', x: a.x, y: a.y, r: 1.9, l: `Detener a ${this.who}`, d: 2.4 }); if (this.dead && !this.reg) L.push({ id: 'registrar', x: a._bc ? a._bc[0] : a.x, y: a._bc ? a._bc[1] : a.y, r: 1.9, l: 'Registrar el cuerpo', d: 2.6 }); } return L; }
  use(id, by) {
    const g = this.g; if (id === 'doc') { this.docTake(); return; } if (id === 'registrar') { this.reg = 1; this.say(`Llevaba un teléfono y papeles. Algo es algo: volved a la ${this.ext.n}.`, 'bien'); this.back(); return; }
    this.held = 1; this.take(this.a, by, this.who); this.quiet = !this.loud; this.back(); this.say(`${this.who}, detenido. Volved con él a la ${this.ext.n}.`, 'bien'); g.later(6, () => !this.done && this.say('Vienen a recuperarlo.', 'mal')); this.relief('El segundo equipo entra por la avenida');
  }
  goals() { const a = this.a, m = [{ id: 'coge', k: 'hvt', n: this.who, t: this.dead ? 'Registrar el cuerpo' : this.yield && !this.held ? `Detener a ${this.who}` : this.held ? `Llevarse a ${this.who}` : `Capturar vivo a ${this.who || 'el cabecilla'}`, s: this.reg ? 1 : this.gone || (this.lost && !this.dead) ? 2 : this.out && this.held ? 1 : 0, x: a && !this.gone && (this.yield || this.dead || (this.found && a._vis)) ? a.x : undefined, y: a ? a.y : undefined }]; if (this.ph) m.push(this.extGoal()); return m; }
  marks() { return this.ph || this.yield || this.dead ? [] : [mark(this.h, 'La casa donde está')]; }
  extra() { return this.on ? [{ id: 'calla', k: 'vivos', t: 'Cogerlo antes de que salte la alarma', s: this.held || (this.lost && this.quiet) ? (this.quiet ? 1 : 2) : this.loud ? 2 : 0 }, ...super.extra()] : []; }
  end(how) { if (how === 'fuera' && this.reg) { this.lost = 0; this.half = 1; } super.end(how); }
  result() { return this.out && this.held ? ['exito', `${this.who} hablará. ${this.close}`] : this.out && this.half ? ['parcial', `${this.who} ha muerto, pero volvéis con su teléfono. ${this.close}`] : ['fracaso', this.gone ? `${this.who} se ha escapado. Volverá.` : this.left ? `${this.who} ha muerto y volvéis con las manos vacías.` : `Ha caído todo el equipo. ${this.who} sigue libre.`]; }
}

// ================================================================ bombas
// Tres artefactos con reloj en tres casas. El cable bueno se busca con la vista (ui/wires.js); cortar mal quita un minuto a todos
const CLK = { recluta: 780, veterano: 600, elite: 480 };
export class Bombs extends Job {
  get title() { return 'Tres artefactos'; }
  get brief() { return true; }
  get left3() { return this.b.filter((b) => !b.s).length; }
  begin() { const g = this.g, Z = g.zeus; Z.free = 1; this.b = this.homes.map((h, i) => { const [x, y] = h.at, p = Z.put('bomba', x, y, ((g.seed >> i) % 63) / 10); return { i, x, y, s: 0, h, id: p && p.id }; }); this.clk = CLK[g.diff] || 600; this.guns(); this.say('Hay tres artefactos montados en tres casas, con el mismo reloj. Id a cortarlos antes de que llegue a cero.'); g.later(7, () => !this.done && this.say('En cada uno, seguid con la vista el cable que sale del reloj y cortad ese. Si os equivocáis, el reloj corre más.')); }
  think(q) {
    if (this.ph >= 1) return; const T = this.team; for (const b of this.b) if (!b.s && !b.seen && T.some((o) => this.sees(o, b.x, b.y, 8, 0.4))) { b.seen = 1; this.say(`Artefacto a la vista en la ${b.h.n}.`, 'bien'); }
    if (this.heard(q)) { const m = this.L.fuse + 90; if (this.clk > m) { this.clk = m; this.say(`Nos han oído y han adelantado el reloj: ${Math.round(m / 60)} minutos.`, 'mal'); } else this.say('Nos han oído.', 'mal'); }
    if (this.clk <= 60 && !this.warned) { this.warned = 1; this.say('Queda un minuto. Si no llegáis, apartaos de las casas.', 'mal'); }
    if (this.clk <= 0) { for (const b of this.b) if (!b.s) { b.s = 2; if (b.id) this.g.zeus.del({ k: 'p', id: b.id }); this.boom(b.x, b.y, null, 5); } const n = this.b.filter((b) => b.s === 1).length; this.lost = n ? 0 : 1; this.say(n ? `Ha estallado lo que quedaba. Volved a la ${this.ext.n}.` : 'Han estallado los tres. Volved.', 'mal'); this.back(); }
  }
  acts() { return this.ph ? [] : this.b.filter((b) => !b.s && b.seen).map((b) => ({ id: 'bomba' + b.i, x: b.x, y: b.y, r: 1.8, l: 'Desactivar', d: 0.5, ui: 'cables', sd: this.g.seed % 9973 + b.i * 31 + (b.bad || 0) * 7 })); }
  // «!»: cable equivocado
  act(id, by) { const bad = id.endsWith('!'); if (bad) id = id.slice(0, -1); if (!this.can(id, by)) return ''; const b = this.b[+id.slice(5)]; if (bad) { b.bad = (b.bad || 0) + 1; this.clk = Math.max(5, this.clk - 60); this.g.audio?.play?.('gren_pin', b.x, b.y, { gain: 1, wet: 0.2 }); this.say('Ese no era. Un minuto menos.', 'mal'); this.sync(); return ''; }
    b.s = 1; if (b.id) { const Z = this.g.zeus; Z.del({ k: 'p', id: b.id }); Z.free = 1; Z.put('bomba_no', b.x, b.y, 0.4); } const n = this.left3; if (n) this.say(`Artefacto desactivado. ${n === 1 ? 'Queda uno' : `Quedan ${n}`}.`, 'bien'); else { this.clk0 = Math.round(this.clk); this.say(`Los tres desactivados. Volved a la ${this.ext.n}.`, 'bien'); this.back(); this.relief('El segundo equipo entra por la avenida'); } this.sync(); return ''; }
  goals() { const m = [{ id: 'cortar', k: 'demo', t: !this.b ? 'Desactivar los tres artefactos' : this.left3 ? `Desactivar los artefactos: ${this.b.filter((b) => b.s === 1).length} de 3` : this.b.every((b) => b.s === 1) ? 'Los tres, desactivados' : `Desactivados: ${this.b.filter((b) => b.s === 1).length} de 3`, s: !this.b || this.left3 ? 0 : this.b.every((b) => b.s === 1) ? 1 : 2, cd: this.ph === 0 && this.clk > 0 ? Math.ceil(this.clk) : undefined }]; if (this.ph) m.push(this.extGoal()); return m; }
  marks() { return !this.b || this.ph ? [] : this.b.filter((b) => !b.s).map((b) => (b.seen ? { id: 'b' + b.i, k: 'casa', n: 'Artefacto', t: `Artefacto en la ${b.h.n}`, s: 0, x: b.x, y: b.y } : mark(b.h, `Artefacto en la ${b.h.n}`))); }
  extra() { return this.on ? [{ id: 'limpio', k: 'vivos', t: 'No cortar ningún cable equivocado', s: this.b.some((b) => b.bad) ? 2 : this.ph && this.b.every((b) => b.s === 1) ? 1 : 0 }, ...super.extra()] : []; }
  result() { const n = this.b.filter((b) => b.s === 1).length; return this.out && n === 3 ? ['exito', `Mañana habrá mercado. ${this.close}`] : this.out && n ? ['parcial', `Se han desactivado ${n} de 3. Lo que ha estallado se ha llevado media calle.`] : ['fracaso', this.left ? 'Los tres artefactos han estallado.' : 'Ha caído todo el equipo y los artefactos siguen corriendo.']; }
}

// ================================================================ alijos
// Tres montones de munición junto a tres casas: carga, veinte segundos y a correr. Con el primero se entera todo el mundo; al rato se llevan el resto
export class Caches extends Job {
  get title() { return 'Tres alijos'; }
  get brief() { return true; }
  begin() { const g = this.g, Z = g.zeus; Z.free = 1; this.c = this.homes.map((h, i) => { const p = Z.put('ammo_dump', h.at[0], h.at[1], 0); return { i, x: h.at[0], y: h.at[1], s: 0, h, id: p && p.id }; }); this.papers(this.homes[g.seed % 3]); this.guns(); this.siege = 0; this.say('La milicia guarda munición en tres sitios del barrio, al aire libre, cada uno junto a una casa con gente. Voladlos.'); g.later(7, () => !this.done && this.say('En cuanto estalle el primero lo sabrán todos, y tardarán pocos minutos en llevarse lo que quede. Pensad el orden.')); }
  get rest() { return this.c.filter((c) => !c.s); }
  think(q) {
    if (this.ph >= 1) return; const g = this.g, Z = g.zeus; for (const c of this.rest) if (!c.on && c.id && !Z.props.has(c.id)) this.blown(c); // también vale un cohete
    if (this.heard(q) && !this.fuse) { this.fuse = this.L.fuse + 60; this.say(`Nos han oído. En ${Math.round(this.fuse / 60)} minutos se habrán llevado lo que quede.`, 'mal'); }
    const L = this.rest.filter((c) => !c.on); if (this.fuse > 0 && L.length && !L.some((c) => this.foes(c.x, c.y, 30).length)) this.fuse += q; /* sin nadie allí, nadie se lo lleva */ if (this.fuse <= 45 && this.fuse > 0 && !this.warned) { this.warned = 1; this.say('Queda menos de un minuto.', 'mal'); }
    if (this.fuse !== null && this.fuse <= 0 && L.length) { for (const c of L) { c.s = 2; if (c.id) Z.del({ k: 'p', id: c.id }); } this.say('Se han llevado lo que quedaba.', 'mal'); this.fuse = null; } if (!this.rest.length) this.over3();
  }
  blown(c) { if (c.s) return; c.s = 1; if (c.id && this.g.zeus.props.has(c.id)) this.g.zeus.del({ k: 'p', id: c.id }); if (!this.loud) this.loud = this.t; if (!this.fuse && this.rest.length) this.fuse = this.L.fuse + 60; const n = this.rest.length; if (n) this.say(`Alijo destruido. ${n === 1 ? 'Queda uno' : `Quedan ${n}`}.`, 'bien'); this.siege = 1; }
  over3() { const n = this.c.filter((c) => c.s === 1).length; this.lost = n ? 0 : 1; this.say(n === 3 ? `Los tres alijos, destruidos. Volved a la ${this.ext.n}.` : `Volved a la ${this.ext.n}.`, n === 3 ? 'bien' : 'mal'); this.back(); this.relief('El segundo equipo entra por la avenida'); }
  get target() { return this.H[0] || this.ext; }
  acts() { return this.docAct().concat(this.ph ? [] : this.rest.filter((c) => !c.on).map((c) => ({ id: 'carga' + c.i, x: c.x, y: c.y, r: 3.2, l: 'Colocar la carga', d: 3.4 }))); }
  use(id, by) { if (id === 'doc') { this.docTake(); return; } const c = this.c[+id.slice(5)]; c.on = 1; this.charge(c.x, c.y, by, 20, () => this.blown(c)); }
  goals() { const k = this.c ? this.c.filter((c) => c.s === 1).length : 0, m = [{ id: 'volar', k: 'demo', t: `Volar los alijos: ${k} de 3`, s: !this.c || this.rest.length ? 0 : k === 3 ? 1 : 2, cd: this.ph === 0 && this.fuse > 0 ? Math.ceil(this.fuse) : undefined }]; if (this.ph) m.push(this.extGoal()); return m; }
  marks() { return !this.c || this.ph ? [] : this.rest.map((c) => ({ id: 'c' + c.i, k: 'casa', n: c.on ? 'Carga puesta' : 'Alijo', t: 'Alijo', s: 0, x: c.x, y: c.y })); }
  result() { const n = this.c.filter((c) => c.s === 1).length; return this.out && n === 3 ? ['exito', `Pasarán semanas sin munición. ${this.close}`] : this.out && n ? ['parcial', `${n === 1 ? 'Un alijo destruido' : 'Dos alijos destruidos'}. El resto ha cambiado de sitio.`] : ['fracaso', this.left ? 'Se lo han llevado todo antes de que llegarais.' : 'Ha caído todo el equipo. Los alijos siguen allí.']; }
}

// ================================================================ helicóptero derribado
// Llegar antes que ellos, aguantar mientras se saca al copiloto, curar al piloto, volar lo que queda del aparato y volver con los dos
const REACH = { recluta: 320, veterano: 250, elite: 200 };
const PULL = 1.5;
export class Crash extends Job {
  get title() { return 'Helicóptero derribado'; }
  get carry() { return [this.p1, this.p2].filter((p) => p && p.a.alive && !p.gone); }
  begin() {
    const g = this.g, Z = g.zeus, S = this.P.site; this.S = S; Z.free = 1; const c = Math.cos(S.a), s = Math.sin(S.a), q = Z.put('uh60', S.x + c * 0.6, S.y + s * 0.6, S.a); this.hid = q && q.id; Z.put('uh60_cola', S.x - c * 6.6 + s * 0.5, S.y - s * 6.6 - c * 0.5, S.a + 0.14);
    for (const [ox, l, r] of [[2.5, 5.2, 0.8], [-3.2, -4.6, 2.3], [6.8, -2.9, -0.5]]) Z.put('uh60_pala', S.x + c * ox - s * l, S.y + s * ox + c * l, S.a + r); this.p1 = { n: 'el piloto Reyes', a: this.person(...S.p[0], { own: 1, seed: 41 + (g.seed % 50), dir: S.a, sq: 'Tripulación' }) }; /* la copiloto sigue en su asiento, dentro de la cabina: hay que ir a su puerta y soltarla */ const seat = [S.x + c * 3.2 + s * 0.5, S.y + s * 3.2 - c * 0.5]; this.p2 = { n: 'la copiloto Hale', a: this.person(...seat, { own: 1, seed: 171 + (g.seed % 50), dir: S.a, sq: 'Tripulación' }), w: 0, seat, door: [S.x + c * 3 + s * 1.35, S.y + s * 3 - c * 1.35] };
    this.clk = REACH[g.diff] || 250; this.guns(); this.say('Han derribado un Black Hawk en el centro del barrio. Los dos pilotos están vivos y la milicia va hacia allí. Llegad antes.'); g.later(7, () => !this.done && this.say('El piloto está herido y la copiloto, atrapada. Haced un perímetro, sacadlos y no dejéis nada útil en el aparato.'));
  }
  // fuera de la cabina: quien la saca tira de ella desde el asiento hasta el suelo, al lado de la puerta
  update(dt) {
    const p = this.p2; if (p && p.out > 0 && !this.done) {
      const o = p.a, S = this.S; p.out -= dt; const k = clamp(1 - p.out / PULL, 0, 1), e = k * k * (3 - 2 * k), [x0, y0] = p.seat, [x1, y1] = p.to; o.px = o.x; o.py = o.y; o.x = x0 + (x1 - x0) * e; o.y = y0 + (y1 - y0) * e; o.vx = (o.x - o.px) / dt; o.vy = (o.y - o.py) / dt; o.speed = Math.hypot(o.vx, o.vy); o.aim += angDiff(Math.atan2(y1 - y0, x1 - x0), o.aim) * Math.min(1, dt * 5);
      if (p.out <= 0) { p.out = 0; o.vx = o.vy = o.speed = 0; p.ok = 1; if (o.alive) { this.take(o, p.by, p.n, 1); this.say('La copiloto está fuera. Va con vosotros.', 'bien'); } this.sync(); }
    } super.update(dt);
  }
  get target() { return this.ph ? (this.carry[0] || { a: this.H[0] || this.ext }).a : { x: this.S.x, y: this.S.y }; }
  get most() { return this.L.n + 2; }
  get brief() { return this.lost; }
  think(q) {
    const g = this.g, S = this.S; for (const p of [this.p1, this.p2]) if (!p.a.alive && !p.gone) { p.gone = 1; this.say(`${cap(p.n)} ha muerto.`, 'mal'); if (this.p1.gone && this.p2.gone && !this.lost) { this.lost = 1; if (!this.ph) { this.say(`Volved a la ${this.ext.n}.`, 'mal'); this.back(); } } }
    if (this.ph >= 1) return; this.heard(q);
    if (!this.here) { if (this.H.some((o) => dist(o.x, o.y, S.x, S.y) < 12)) { this.here = this.t; this.clk = undefined; this.siege = 1; this.wT = 12; this.say('Estáis en el helicóptero. Perímetro: van a venir.', 'bien'); } else if (this.clk <= 0) { this.lost = 1; for (const p of [this.p1, this.p2]) if (!p.gone) { p.gone = 1; g.zeus.gone(p.a); } this.say(`La milicia ha llegado antes y se los ha llevado. Volved a la ${this.ext.n}.`, 'mal'); this.back(); } else if (this.clk <= 60 && !this.warned) { this.warned = 1; this.say('Queda un minuto. Están entrando en la calle del helicóptero.', 'mal'); } return; }
    // los compañeros echan una mano con los hierros si tienen un respiro
    const w = this.p2; if (!w.gone && w.w < 1) { const n = g.squad.filter((m) => m.a.alive && !m.a.downed && dist(m.a.x, m.a.y, w.a.x, w.a.y) < 6 && m.state !== 'combat').length; w.w = Math.min(0.75, w.w + Math.min(2, n) * 0.006 * q); } if ((this.p1.ok || this.p1.gone) && (this.p2.ok || this.p2.gone) && this.blew) { this.say(`No queda nada. A la ${this.ext.n} con ellos.`, 'bien'); this.back(); this.relief('El segundo equipo entra por la avenida'); }
  }
  acts() { if (this.ph || !this.here) return []; const L = [], a = this.p1, b = this.p2; if (!a.ok && !a.gone) L.push({ id: 'curar', x: a.a.x, y: a.a.y, r: 1.8, l: 'Vendar al piloto', d: 4 }); if (!b.ok && !b.gone && !b.out) L.push({ id: 'sacar', x: b.door[0], y: b.door[1], r: 1.7, l: 'Sacar a la copiloto', d: Math.max(1.5, Math.round(70 * (1 - b.w)) / 10) }); if (!this.setC && (a.ok || a.gone) && (b.ok || b.gone)) L.push({ id: 'carga', x: this.S.x + Math.cos(this.S.a) * 1.6, y: this.S.y + Math.sin(this.S.a) * 1.6, r: 3.4, l: 'Colocar la carga', d: 3.4 }); return L; }
  use(id, by) {
    if (id === 'curar') { this.p1.ok = 1; this.take(this.p1.a, by, this.p1.n, 1); this.say('El piloto puede andar. Va con vosotros.', 'bien'); } else if (id === 'sacar') { const p = this.p2, W = this.g.world, n = W.nearestNav(...this.S.p[1], 3); p.w = 1; p.by = by; p.to = n >= 0 ? W.navXY(n) : this.S.p[1]; p.out = PULL; this.g.audio?.foley?.('rl_cloth', p.a.x, p.a.y, 2); }
    else { this.setC = 1; this.charge(this.S.x, this.S.y, by, 25, () => { this.blew = 1; const g = this.g; if (this.hid) { g.zeus.del({ k: 'p', id: this.hid }); const S = this.S; g.zeus.put('uh60_quemado', S.x + Math.cos(S.a) * 0.6, S.y + Math.sin(S.a) * 0.6, S.a); } }); }
  }
  goals() {
    const S = this.S, m = [], a = this.p1, b = this.p2; if (!S) return [{ id: 'llegar', k: 'take', t: 'Llegar al helicóptero', s: 0 }]; m.push({ id: 'llegar', k: 'take', n: 'Helicóptero', t: 'Llegar al helicóptero antes que la milicia', s: this.here ? 1 : this.lost ? 2 : 0, x: this.here ? undefined : S.x, y: S.y, cd: !this.here && this.clk > 0 ? Math.ceil(this.clk) : undefined });
    if (this.here) { m.push({ id: 'curar', k: 'free', n: 'Piloto', t: 'Curar al piloto', s: a.ok ? 1 : a.gone ? 2 : 0, x: a.ok || a.gone ? undefined : a.a.x, y: a.a.y, at: 1 }, { id: 'sacar', k: 'free', n: 'Copiloto', t: 'Sacar a la copiloto', s: b.ok ? 1 : b.gone ? 2 : 0, x: b.ok || b.gone ? undefined : b.door[0], y: b.door[1], at: 1 }); if ((a.ok || a.gone) && (b.ok || b.gone)) m.push({ id: 'carga', k: 'demo', n: 'Helicóptero', t: 'Volar el aparato', s: this.blew ? 1 : 0, x: this.setC ? undefined : S.x, y: S.y }); } if (this.ph) m.push(this.extGoal()); return m;
  }
  result() { const n = this.carry.length; return this.out && n === 2 ? ['exito', `Los dos pilotos vuelven a casa. ${this.close}`] : this.out && n ? ['parcial', `Vuelve ${this.carry[0].n}. El otro no ha salido con vida.`] : ['fracaso', this.left ? 'Los pilotos no han vuelto.' : 'Ha caído todo el equipo en el helicóptero.']; }
}
