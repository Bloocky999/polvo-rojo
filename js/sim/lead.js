// Quién manda en el equipo. Mientras nadie ha cedido el mando (a = null), cualquier jugador da órdenes y el equipo sigue a quien las da.
// Al cederlo, solo manda uno: otro jugador, o un compañero de la IA, que entonces dirige de verdad: elige adónde ir según los objetivos
// de la partida, marca el paso, espera a los rezagados, para si hay contacto o heridos, manda limpiar casas y usa los vehículos. Lo que
// solo puede hacer un jugador (poner una carga, recoger documentos) se lo pide. Solo decide el anfitrión; a los invitados les llega.
import { issueOrder, carOK } from './game.js';
import { clearRoute } from './ai.js';
import { dist } from '../core/util.js';
import { nm } from '../war/ops.js';
const D = Math.hypot, box = (r, x, y) => D(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
export class Lead {
  constructor(g) { this.g = g; g.lead = this; this.a = null; this.txt = ''; this.at = null; this.t = 0; this.pace = 2.6; this.clear(); }
  clear() { this.goal = null; this.seen = new Set(); this.ph = ''; this.txt = ''; this.at = null; this.car = 0; this.noCar = 0; this.lastC = -99; this.fight = 0; this.push = -99; this.askT = -99; this.waitT = -99; this.hurtT = 0; this.swp = 0; this.downT = 0; this.by = null; this.tries = 0; this.bestD = 1e9; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  get npc() { return this.a ? this.g.squad.find((m) => m.a === this.a) || null : null; }
  get humans() { return this.g.humans.filter((h) => h.alive && !h.gone); }
  name(a = this.a) { const g = this.g; if (!a) return ''; const m = g.squad.find((q) => q.a === a); return m ? m.name : a === g.player.a && !g.net ? 'Tú' : (g.net ? g.net.nameOf(a) : a.pname) || 'Operador'; }
  // ¿puede dar órdenes al equipo?
  can(a) { return !this.a || this.a === a; }
  // a quién se le puede ceder
  options(by) { const g = this.g, ok = (a) => a !== by && a !== this.a && a.alive && !a.downed && !a.gone; return [...this.g.humans.filter(ok).map((a) => ({ id: a.id, n: this.name(a), h: 1 })), ...g.squad.filter((m) => ok(m.a)).map((m) => ({ id: m.a.id, n: m.name, role: m.a.role }))]; }
  // ceder el mando a id, o tomarlo (id = el propio). Devuelve por qué no, o ''
  req(id, by) {
    const g = this.g, c = this.a, to = g.humans.find((h) => h.id === id) || (g.squad.find((m) => m.a.id === id) || {}).a; if (!by || !by.alive || !g.humans.includes(by)) return ''; if (!to || !to.alive || to.gone || to.downed) return 'Ahora no puede tomar el mando';
    if (c && c !== by && g.humans.includes(c) && c.alive && !c.gone && !c.downed) return `Manda ${this.name()}: solo él puede ceder el mando`; if (to === c) return '';
    this.set(to === by && g.humans.length < 2 ? null : to, by); return '';
  }
  set(a, by, quiet) {
    const g = this.g, was = this.npc; this.a = a; this.clear(); const m = this.npc, L = a || by || this.humans[0] || g.player.a; for (const q of g.squad) if (q.a.alive && q !== m && q.command) { q.command('follow', L.x, L.y, L); q.leaderA = L; } if (was && was !== m && was.order) was.order = { type: 'follow' };
    if (m) { this.pickT = g.time + 2.5; m.order = { type: 'hold', x: m.a.x, y: m.a.y, dir: m.a.aim }; g.later(0.6, () => m.a.alive && this.a === m.a && m.callout('Tomo el mando. Seguidme.', 'ack_follow')); } else if (!quiet) this.tell(a && g.net ? `${this.name(a)} tiene el mando.` : 'Vuelves a tener el mando.'); if (g.net) g.net.sendTeam();
  }
  tell(t) { this.g.allies.say({ name: 'Falcon' }, t); }
  // ---------------------------------------------------------------- red
  pack() { return this.a ? [this.a.id, this.txt, this.at ? Math.round(this.at[0]) : null, this.at ? Math.round(this.at[1]) : 0] : 0; }
  apply(q) { const b = q ? this.g.net.byId.get(q[0]) || null : null; this.a = b; this.txt = b ? String(q[1] || '') : ''; this.at = b && q[2] !== null ? [q[2], q[3]] : null; }
  // ---------------------------------------------------------------- cada paso, en el anfitrión
  update(dt) {
    if (!this.auth || !this.a) return; this.t -= dt; if (this.t > 0) return; this.t = 0.4; const g = this.g, a = this.a, m = this.npc, t = g.time;
    // cae el jefe: el mando vuelve a los jugadores
    const lost = !a.alive || a.gone || (!m && !g.humans.includes(a)); this.downT = a.downed ? this.downT || t : 0; if (lost || (this.downT && t - this.downT > 5)) { const n = this.name(a); this.set(null, null, 1); this.tell(`${n} ${lost && a.gone ? 'se ha ido' : 'ha caído'}. ${g.net ? 'El mando vuelve a los jugadores.' : 'Recuperas el mando.'}`); return; }
    if (m && !a.downed) this.think(m, t);
  }
  say(m, t, k = 'ack_move') { m.callout(t, k); }
  // ---------------------------------------------------------------- adónde
  pick(m) {
    const g = this.g, a = m.a, F = g.front, O = F && F.ops, near = (L) => L.reduce((b, q) => { const d = dist(q.x, q.y, a.x, a.y); return !b || d < b.d ? { q, d } : b; }, null);
    if (O) { const w = g.war, o = O.op.main.find((q) => !q.s); if (o) { const i = o.inst && w.inst(o.inst), u = (o.k === 'kill' || o.k === 'convoy') && w.unit(o.u); return { id: o.id, k: o.k, n: o.t.replace(/^./, (c) => c.toLowerCase()), x: u && !i ? u.x : o.x || (i && i.x), y: u && !i ? u.y : o.y || (i && i.y), r: i ? i.r : null, o, pl: i ? nm(i) : 'el objetivo' }; }
      if (O.op.main.length) return { id: 'ext', k: 'ext', n: `la extracción, ${O.ext.n}`, x: O.ext.x, y: O.ext.y, r: null }; const e = near(w.insts.filter((i) => i.side === 1 && !i.gone && !this.seen.has('i' + i.id))); if (e) return { id: 'i' + e.q.id, k: 'take', n: e.q.name || e.q.n || 'la posición enemiga', x: e.q.x, y: e.q.y, r: e.q.r }; return null; }
    if (g.lib) { const s = g.lib.s, q = s.tasks.filter((k) => k.x !== undefined && !this.seen.has('t' + k.id))[0]; if (q) return { id: 't' + q.id, k: q.k === 'scout' ? 'scan' : 'take', n: `el encargo de ${q.w || 'la zona'}`, x: q.x, y: q.y, r: null }; const e = near(g.terr.secs.filter((S) => !s.own[S.id] && !this.seen.has('s' + S.id))); return e && { id: 's' + e.q.id, k: 'take', n: e.q.n, x: e.q.x, y: e.q.y, r: e.q.r, sec: e.q.id }; }
    const e = near(g.hostiles.filter((h) => h.a.alive && !h.a.downed && !h.a.asleep).map((h) => h.a)); if (!e) return null; const b = this.houses([e.q.x - 1, e.q.y - 1, e.q.x + 1, e.q.y + 1], a, true)[0]; return { id: 'h' + Math.round(e.q.x / 24) + ',' + Math.round(e.q.y / 24), k: 'hunt', n: b ? 'el siguiente edificio' : 'la siguiente posición', x: e.q.x, y: e.q.y, r: null, who: e.q };
  }
  over(G) { const g = this.g; if (G.o) return !!G.o.s; if (G.sec) return !!g.lib.s.own[G.sec]; if (G.who) return !G.who.alive || G.who.downed; if (G.id[0] === 't' && g.lib) return !g.lib.s.tasks.some((q) => 't' + q.id === G.id); if (G.id[0] === 'i' && g.war) { const i = g.war.inst(+G.id.slice(1)); return !i || i.side !== 1 || i.gone; } return false; }
  // casas cargadas dentro de un recuadro, sin limpiar todavía, por cercanía
  houses(r, a, all) { const W = this.g.world, L = []; W.bld.forEach((B, id) => { if (!B || !B.rects || !B.rects.length || (!all && this.seen.has('b' + B.rects[0].map(Math.round)))) return; const q = B.rects[0], x = (q[0] + q[2]) / 2, y = (q[1] + q[3]) / 2; if (x < r[0] - 4 || y < r[1] - 4 || x > r[2] + 4 || y > r[3] + 4) return; L.push({ id, B, x, y, d: dist(x, y, a.x, a.y) }); }); return L.sort((p, q) => p.d - q.d); }
  // ---------------------------------------------------------------- moverse
  hold(m, st) { if (m.order.type !== 'hold' && !m.order.def) { m.order = { type: 'hold', x: m.a.x, y: m.a.y, dir: m.a.aim }; m.path = null; } if (st) this.txt = st; }
  walk(m, x, y, stop = 1.5) {
    const g = this.g, a = m.a, t = g.time, d = dist(a.x, a.y, x, y); if (d < stop) { this.hold(m); return true; } this.pace = t < this.push ? 4.4 : d > 120 ? 3.4 : 2.6;
    // no deja a nadie atrás
    const late = this.humans.filter((h) => !h.downed && dist(h.x, h.y, a.x, a.y) < 400).reduce((b, h) => Math.max(b, dist(h.x, h.y, a.x, a.y)), 0), slow = g.squad.some((q) => q !== m && q.a.alive && !q.a.downed && q.order.type === 'follow' && dist(q.a.x, q.a.y, a.x, a.y) > 40);
    if (late > (this.wait ? 16 : 38) || slow) { if (!this.wait) { this.wait = 1; if (late > 38 && t - this.waitT > 25) { this.waitT = t; this.say(m, 'Alto. Te esperamos.', 'ack_hold'); } } this.hold(m, 'Esperando al equipo'); return false; } this.wait = 0;
    const O = m.order; if (O.type !== 'move' || O.def || dist(O.x, O.y, x, y) > 5) { m.order = { type: 'move', x, y, far: g.world.loadedAt(x, y) ? 0 : 1, dir: Math.atan2(y - a.y, x - a.x) }; m.path = null; m.repathT = 0; } return false;
  }
  follow() { const m = this.npc, a = this.a; for (const q of this.g.squad) if (q !== m && q.a.alive && !['follow', 'suppress'].includes(q.order.type)) { q.command('follow', a.x, a.y, a); } }
  // ---------------------------------------------------------------- en vehículo
  // uno propio, cerca y con sitio para todos; si ya lo conduce un jugador, se sube con él y le dice adónde
  ride(m, G, D0) {
    const g = this.g, a = m.a, t = g.time, V = g.vehicles, team = g.squad.filter((q) => q.a.alive && !q.a.downed), H = this.humans; let v = this.car && V.get(this.car);
    if (!this.car) {
      if (!g.terr || D0 < 280 || t < this.noCar) return false; const need = team.length + H.filter((h) => dist(h.x, h.y, a.x, a.y) < 60).length, seats = (q) => q.def.seats.filter((s, i) => V.empty(q, i) || (q.seats[i] && q.seats[i].alive)).length; v = V.list.filter((q) => !q.asleep && !q.fixed && q.fuel > 1 && q.hp.engine > 0.2 && carOK(g, q) && dist(q.x, q.y, a.x, a.y) < (D0 > 600 ? 380 : 70) && seats(q) >= need).sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y))[0];
      if (!v) { this.noCar = t + 20; return false; } const R = g.terr.route(v.x, v.y, G.x, G.y, 'wheels'); if (!R || R.length < 2) { this.noCar = t + 90; return false; } const off = 110 + (G.r ? (G.r[2] - G.r[0]) / 2 : 0); while (R.length > 1 && D(R[R.length - 1][0] - G.x, R[R.length - 1][1] - G.y) < off) R.pop(); const e = R[R.length - 1]; if (dist(e[0], e[1], v.x, v.y) < 120) { this.noCar = t + 90; return false; }
      this.car = v.id; this.carT = t; this.drop = e; this.dr = !!(v.driver && v.driver.alive && v.driver.human); if (this.dr) { issueOrder(g, 'mount', v.x, v.y, a, { v: v.id }); this.say(m, `Al vehículo. Conduce tú hacia ${G.pl || G.n}.`); } else { issueOrder(g, 'drive', e[0], e[1], a, { v: v.id }); this.say(m, `Todos al ${v.def.name.replace(/ · .*/, '')}. Vamos en vehículo.`); }
    }
    const all = (k) => team.every((q) => k(q)), bad = !v || v.dead || v.over || v.fire > 0.2, d = v ? dist(v.x, v.y, G.x, G.y) : 0; this.at = this.dr ? this.drop : [G.x, G.y]; this.txt = team.some((q) => q.a.veh !== v) ? 'Al vehículo' : this.dr ? 'Conduce al punto marcado' : `En vehículo hacia ${G.pl || G.n}`;
    const near = v && dist(v.x, v.y, this.drop[0], this.drop[1]) < 45, idle = v && v.speed < 1, stuck = !this.dr && t - this.carT > 8 && idle && all((q) => q.order.type !== 'drive'), hot = idle && t - this.lastC < 1 && t - this.carT > 25;
    if (bad || ((near || stuck || hot) && idle) || t - this.carT > 420) { this.car = 0; this.noCar = t + (near ? 60 : 100); issueOrder(g, 'dismount', a.x, a.y, a); this.outT = t; this.say(m, d < 260 ? 'Abajo. Seguimos a pie.' : 'Fuera del vehículo. Seguimos a pie.', 'ack_hold'); } return true;
  }
  // ¿hay que esperar a un jugador antes de arrancar? Lo pregunta quien va al volante
  boarding(v) { return !!this.npc && this.car === v.id && this.humans.some((h) => !h.downed && h.veh !== v && dist(h.x, h.y, v.x, v.y) < 60); }
  // dos empujones sin ganar terreno: se rompe el contacto y se rodea por el lado que quede más a cubierto y con menos enemigo conocido
  flank(m, G, t) {
    const g = this.g, a = m.a, F = this.foe, W = g.world; this.tries = 0; this.bestD = 1e9; if (!F) return false; const an = Math.atan2(F.y - a.y, F.x - a.x), K = g.squad.filter((q) => q.know).map((q) => q.know); let b = null;
    for (const s of [1, -1]) for (const [u, v] of [[0.2, 1], [-0.3, 1], [0.6, 1]]) for (const r of [90, 60]) { const e = an + Math.atan2(v * s, u), n = W.nearestNav(a.x + Math.cos(e) * r, a.y + Math.sin(e) * r, 8); if (n < 0) continue; const [x, y] = W.navXY(n); if (!W.loadedAt(x, y)) continue; const k = (W.los(F.x, F.y, 1.5, x, y, 1.2) ? 40 : 0) + K.filter((q) => dist(q.x, q.y, x, y) < 45).length * 25 + dist(x, y, G.x, G.y) * 0.3 - r * 0.2; if (!b || k < b.k) b = { k, x, y, s }; }
    if (!b) return false; this.by = [b.x, b.y]; this.push = t + 40; this.follow(); this.say(m, `Por aquí no pasamos. Rodeamos por la ${b.s > 0 ? 'derecha' : 'izquierda'}, seguidme.`, 'ack_move'); return true;
  }
  // ---------------------------------------------------------------- decidir
  think(m, t) {
    const g = this.g, a = m.a, team = g.squad.filter((q) => q.a.alive && !q.a.downed), foe = team.map((q) => (q.visible && q.tgt && q.tgt.alive ? q.tgt : null)).filter(Boolean)[0]; if (foe) { this.lastC = t; this.foe = foe; } if (m.order.type === 'follow') this.hold(m);
    if (a.trans || team.some((q) => q.a.trans)) { if (!this.car) return; } let G = this.goal; if (G && this.over(G)) { this.seen.add(G.id); this.goal = G = null; this.swp = 0; m.order = { type: 'hold', x: a.x, y: a.y, dir: a.aim }; m.path = null; this.follow(); }
    if (!G) { if (t < (this.pickT || 0)) return; this.pickT = t + 2; G = this.goal = this.pick(m); if (!G) { this.at = null; this.hold(m, 'Nada pendiente'); if (!this.idle) { this.idle = 1; this.say(m, 'Despejado. Aquí hemos terminado.', 'ack_hold'); } return; } this.idle = 0; this.swp = 0; this.swpN = 0; if (G.k !== 'hunt' || t - (this.hN || -99) > 40) { this.hN = t; this.say(m, `Vamos a ${G.n}.`.replace(/^Vamos a (el )/, 'Vamos al ').replace(/^Vamos a (tomar|destruir|observar|recuperar|liberar|defender|detener|capturar|llegar|acabar|inutilizar|limpiar|silenciar|que)/i, (s, w) => (w === 'que' ? 'Hay que conseguir que' : 'Toca ' + w))); } this.follow(); }
    this.at = G.k === 'hunt' ? null : [G.x, G.y]; const d = G.r ? box(G.r, a.x, a.y) : dist(a.x, a.y, G.x, G.y);
    if (this.car || a.veh || d > 280) { if (this.ride(m, G, d)) return; if (a.veh) { if (t - (this.outT || -99) > 6) { this.outT = t; issueOrder(g, 'dismount', a.x, a.y, a); } return; } } if (team.some((q) => q.a.veh)) return; if (this.outT) { this.outT = 0; this.follow(); }
    // heridos: nadie se mueve hasta que estén atendidos, con un límite
    const hurt = [...g.squad.map((q) => q.a), ...this.humans].find((o) => o.alive && o.downed && dist(o.x, o.y, a.x, a.y) < 90); if (hurt) { if (!this.hurtT) { this.hurtT = t; if (!g.humans.includes(hurt)) this.say(m, 'Tenemos un herido. Alto, cubridle.', 'ack_hold'); } if (t - this.hurtT < 60) { if (m.order.type === 'move' && !m.order.def) this.hold(m); this.txt = 'Alto, hay un herido'; return; } } else this.hurtT = 0;
    if (team.some((q) => q.order.type === 'clear')) { this.txt = 'Limpiando el edificio'; if (t - this.clT < 150) return; this.follow(); this.hold(m); }
    // contacto: a cubierto y fuego; si se alarga, uno suprime y el resto gana terreno
    if (t - this.lastC < 4 && t > this.push) {
      if (!this.fight) { this.fight = t; m.order = { type: 'move', def: 1, x: a.x, y: a.y, cx: a.x, cy: a.y, dir: Math.atan2(this.foe.y - a.y, this.foe.x - a.x) }; m.guard(); m.path = null; m.repathT = 0; this.say(m, 'Contacto. A cubierto y fuego.', 'contact'); }
      this.txt = 'En contacto'; if (t - this.fight > 20) { this.fight = 0; this.push = t + 9; if (d < this.bestD - 15) { this.bestD = d; this.tries = 0; } else this.tries++; if (this.tries >= 2 && this.flank(m, G, t)) return; const L = team.filter((q) => q !== m && q.order.type === 'follow'), s = L.find((q) => q.role === 'mg') || (L.length > 1 ? L[L.length - 1] : null); if (s && this.foe) { s.command('suppress', this.foe.x, this.foe.y, a); this.say(m, `${s.name}, suprime. Los demás, conmigo.`, 'ack_move'); } } return;
    }
    if (this.by) { const [bx, by] = this.by; this.txt = 'Rodeando al enemigo'; if (t > this.push || this.walk(m, bx, by, 6)) { this.by = null; this.push = t; } return; }
    if (this.fight && t - this.lastC >= 4) { this.fight = 0; this.follow(); }
    // lo que solo puede hacer un jugador
    const A = g.front && g.front.ops ? g.front.ops.acts().find((q) => dist(q.x, q.y, G.x, G.y) < 90 && dist(q.x, q.y, a.x, a.y) < 120) : null; if (A && G.k !== 'ext') { this.at = [A.x, A.y]; if (this.walk(m, A.x, A.y, 4.5)) { this.txt = `Te toca: ${A.l.toLowerCase()}`; if (t - this.askT > 40) { this.askT = t; this.say(m, `Es aquí. ${A.l}, te cubrimos.`, 'ack_hold'); } } return; }
    const go = (n) => { if (!this.wait) this.txt = n; };
    if (G.k === 'ext') { go(`Hacia ${G.n}`); if (this.walk(m, G.x, G.y, 6)) this.txt = 'En la extracción'; return; }
    if (G.k === 'scan') { const s = g.world.loadedAt(G.x, G.y) && dist(a.x, a.y, G.x, G.y) < 110 && g.world.los(a.x, a.y, 1.6, G.x, G.y, 2); go('Acercándose a observar'); if (s || d < 25) { this.hold(m, 'Observando'); if (!this.swpN) { this.swpN = 1; this.say(m, 'Desde aquí los vemos. Quietos y en silencio.', 'ack_hold'); } if (G.id[0] === 't' && t - (this.swp || (this.swp = t)) > 40) { this.seen.add(G.id); this.goal = null; } } else this.walk(m, G.x, G.y, 20); return; }
    if (d > (G.r ? 6 : 12)) { go(G.k === 'hunt' ? 'Avanzando' : `Hacia ${G.pl || G.n}`); this.walk(m, G.x, G.y, G.r ? 3 : 8); return; }
    // en el sitio: casa por casa; luego, vueltas por fuera hasta que se dé por tomado
    const H = this.houses(G.r || [G.x - 14, G.y - 14, G.x + 14, G.y + 14], a).find((q) => q.d < 160 && clearRoute(g, q.x, q.y, a.x, a.y));
    if (H) { this.txt = 'Al siguiente edificio'; this.follow(); const key = 'b' + H.B.rects[0].map(Math.round), q = H.B.rects[0]; if (box(q, a.x, a.y) < 14 || t - (this.hT || t) > 45) { this.hT = 0; this.seen.add(key); this.clT = t; issueOrder(g, 'clear', H.x, H.y, a); } else { this.hT = this.hT || t; const n = g.world.nearestNav(q[0] - 2 > a.x ? q[0] - 2.5 : q[2] + 2 < a.x ? q[2] + 2.5 : H.x, q[1] - 2 > a.y ? q[1] - 2.5 : q[3] + 2 < a.y ? q[3] + 2.5 : H.y, 8), p = n >= 0 ? g.world.navXY(n) : [H.x, H.y]; this.walk(m, p[0], p[1], 2); } return; }
    if (G.k === 'hunt') { this.txt = 'Avanzando'; if (this.walk(m, G.who.x, G.who.y, 3)) this.goal = null; return; }
    if (!this.swp) { this.swp = 1; this.swpT = t; this.say(m, 'Edificios revisados. Aseguramos la posición.', 'ack_hold'); } const r = G.r || [G.x - 18, G.y - 18, G.x + 18, G.y + 18], P = [[(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], [r[0] + 6, r[1] + 6], [r[2] - 6, r[1] + 6], [r[2] - 6, r[3] - 6], [r[0] + 6, r[3] - 6]][(this.swp - 1) % 5], n = g.world.nearestNav(P[0], P[1], 12); go('Asegurando la posición');
    if (n < 0 || this.walk(m, ...g.world.navXY(n), 3) || t - this.swpT > 60) { if (n < 0 || t - (this.stT || (this.stT = t)) > 5) { this.swp++; this.stT = 0; this.swpT = t; if (this.swp % 10 === 0) { for (const k of [...this.seen]) if (k[0] === 'b') this.seen.delete(k); if (!G.o && !G.sec) { this.seen.add(G.id); this.goal = null; } } } }
  }
}
