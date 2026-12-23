// La radio de la Reconquista: lo que se pide al mando desde cualquier sitio y cómo llega. En paracaídas: un avión pasa por encima y lo suelta
// (sim/sky.js). Por carretera: el vehículo entra por el borde del mapa, viene por la red de caminos, deja a la gente y se vuelve por donde ha
// venido. Lejos de todos se calcula solo su avance; al acercarse es un vehículo de verdad, con su conductor. Solo piensa en el anfitrión.
import { dist, clamp, srnd as rnd } from '../core/util.js';
import { gesture } from '../sim/gestures.js';
const FIRE = ['s_lead', 's_mg', 's_gren', 's_rifle'], EIGHT = ['s_lead', 's_mg', 's_gren', 's_rifle', 's_rifle', 's_mg', 's_dm', 's_rifle'];
// [clave, nombre, coste, bases tomadas que hacen falta, qué es, cómo llega]
export const RADIO = {
  air: [['a_box', 'Caja de munición y curas', [0, 20, 10], 0, 'Repone y cura a doce personas al acercarse', { box: 1 }], ['a_fire', 'Equipo de fuego', [45, 25, 10], 0, 'Cuatro soldados. Con F os siguen', { men: FIRE }], ['a_squad', 'Escuadra', [85, 45, 15], 0, 'Ocho soldados. Con F os siguen', { men: EIGHT }], ['a_cargo', 'Humvee de carga', [45, 0, 40], 0, 'Lleva 4 cajas y levanta bases', { veh: 'humvee_cargo' }], ['a_gun', 'Humvee artillado', [75, 40, 45], 1, 'Pide haber tomado 1 base', { veh: 'humvee_gun' }]],
  road: [['r_fire', 'Equipo de fuego en Humvee', [35, 25, 10], 0, 'Se bajan cuatro y el Humvee se vuelve', { grp: 'g_lift' }], ['r_squad', 'Escuadra en camión', [65, 45, 15], 0, 'Se bajan ocho y el camión se vuelve', { grp: 'g_truck' }], ['r_tech', 'Technical con dotación', [65, 40, 20], 0, 'Se queda con vosotros', { grp: 'g_tech', stay: 1 }], ['r_hmg', 'Humvee artillado con dotación', [105, 60, 30], 1, 'Se queda. Pide haber tomado 1 base', { grp: 'g_hmg', stay: 1 }], ['r_bmp', 'BMP-1 con dotación', [230, 140, 85], 3, 'Se queda. Pide haber tomado 3 bases', { grp: 'g_bmp', stay: 1 }]],
};
const CRUISE = 32, NEAR = 400, MAXO = 3;
const len = (R) => R.reduce((s, p, i) => (i ? s + dist(p[0], p[1], R[i - 1][0], R[i - 1][1]) : 0), 0);
const along = (R, d) => { for (let i = 1; i < R.length; i++) { const L = dist(R[i][0], R[i][1], R[i - 1][0], R[i - 1][1]); if (d <= L || i === R.length - 1) { const u = clamp(d / (L || 1), 0, 1); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * u, Math.atan2(R[i][1] - R[i - 1][1], R[i][0] - R[i - 1][0]), i]; } d -= L; } return [R[0][0], R[0][1], 0, 1]; };
export class Relay {
  constructor(L) { this.L = L; this.g = L.g; this.list = []; this.boxes = []; this.n = 0; }
  it(k) { return [...RADIO.air, ...RADIO.road].find((q) => q[0] === k); }
  voice(a, sit, at = 0, head = 1) { const g = this.g; g.later(at, () => a.alive && g.audio?.speak('varan', sit, a.x, a.y, head ? (a.id * 3) % 4 : 4, { headset: !!head })); }
  // sitio despejado para que caiga algo: suelo transitable alrededor, sin techo
  open(x, y, r) { const W = this.g.world; if (!W.loadedAt(x, y) || W.indoor(x, y)) return false; for (let k = 0; k < 9; k++) { const X = x + (k ? Math.cos(k * 0.785) * r : 0), Y = y + (k ? Math.sin(k * 0.785) * r : 0), c = W.navCell(X, Y); if (c < 0 || !W.nav[c] || W.indoor(X, Y)) return false; } return !this.g.vehicles.list.some((v) => !v.away && dist(v.x, v.y, x, y) < r + 3); }
  find(x, y, r, used, gap) { for (let k = 0; k < 90; k++) { const a = k * 2.4, d = Math.sqrt(k) * 2.6, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (this.open(X, Y, r) && !used.some((q) => dist(q.x, q.y, X, Y) < gap)) return { x: X, y: Y }; } return null; }
  // ---------------------------------------------------------------- pedir. Devuelve lo que contesta el mando
  ask(by, m) {
    const L = this.L, g = this.g, it = this.it(m.k); if (!it) return ''; const S = it[5], air = m.k[0] === 'a', say = air ? 'ask_drop' : 'ask_road', no = (t) => { this.voice(by, 'base_no', 2.6); return t; }; if (g.time < (this.wait || 0)) return 'Espera a que conteste el mando'; this.wait = g.time + 4; if (!by.veh) by.startAct('radio', 3.2); this.voice(by, say, 0.2, 0);
    if (L.bases() < it[3]) return no(it[4]); if (this.list.length >= MAXO) return no('Ya hay tres envíos en camino'); if (!L.can(it[2])) return no(`Falta material: cuesta ${L.pay(it[2])}`); let x = +m.x, y = +m.y; if (!Number.isFinite(x) || dist(x, y, by.x, by.y) > 130) { x = by.x; y = by.y; } const o = { id: ++this.n, k: m.k, n: it[1], S, c: it[2], x, y, by: by.id, t0: g.time }, bad = air ? this.air(o) : this.road(o); if (bad) return no(bad);
    L.take(it[2]); this.list.push(o); this.voice(by, air ? 'base_air' : 'base_road', 3.4); L.push = 1; return `${it[1]}: ${air ? 'llega en paracaídas' : 'viene por carretera'} en ${o.eta < 75 ? `${Math.round(o.eta / 5) * 5} s` : `unos ${Math.round(o.eta / 60)} min`}`;
  }
  air(o) {
    const g = this.g, S = o.S, dir = rnd(0, 6.283), c = Math.cos(dir), s = Math.sin(dir), P = [], add = (kind, r, gap, e) => { const i = P.length, n = S.men ? S.men.length : 1, al = (i - (n - 1) / 2) * 6.5, sd = i % 2 ? 3 : -3, p = this.find(o.x + c * al - s * sd, o.y + s * al + c * sd, r, P, gap); if (p) P.push(Object.assign(p, { kind }, e)); return p; };
    if (S.men) { for (const u of S.men) if (!add('man', 0.6, 2.4, { u })) return 'No hay sitio despejado para saltar ahí'; } else if (S.veh) { if (!add('veh', 3.2, 6, { v: S.veh })) return 'No hay sitio despejado para lanzar un vehículo'; } else if (!add('box', 1.1, 2, {})) return 'No hay sitio despejado para la caja';
    o.st = 'espera'; o.go = g.time + 22; o.P = P; o.dir = dir; o.eta = 22 + 24; return '';
  }
  road(o) {
    const T = this.L.T, rd = T.road(o.x, o.y); if (rd.d > 220) return 'No hay ninguna carretera cerca'; const s = rd.seg, dx = s.bx - s.ax, dy = s.by - s.ay, u = clamp(((o.x - s.ax) * dx + (o.y - s.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = s.ax + dx * u, py = s.ay + dy * u; let b = null;
    for (const k in T.exits) { const e = T.exits[k], R = T.route(e.x, e.y, px, py, 'wheels'); if (!R || R.length < 2) continue; R.push([px, py]); const l = len(R); if (!b || l < b.l) b = { l, R, k }; } if (!b) return 'Ningún camino llega hasta ahí';
    o.R = b.R; o.l = b.l; o.d = 0; o.x = px; o.y = py; o.v = Math.max(CRUISE, (b.l - NEAR) / 130); o.st = 'camino'; o.eta = Math.max(0, b.l - NEAR) / o.v + Math.min(b.l, NEAR) / 9; return '';
  }
  // ---------------------------------------------------------------- cada medio segundo
  update(dt) {
    const g = this.g, L = this.L; for (const o of this.list.slice()) { if (o.st === 'espera' && g.time >= o.go) this.fly(o); else if (o.R) this.drive(o, dt); if (o.over) { this.list.splice(this.list.indexOf(o), 1); L.push = 1; } }
    for (const b of this.boxes.slice()) { for (const a of g.actors) { if (a.team || !a.alive || a.veh || dist(a.x, a.y, b.x, b.y) > 3.2 || g.time - (b.seen.get(a) ?? -999) < 150) continue; b.seen.set(a, g.time); g.zeus.heal({ k: 'a', id: a.id }); g.zeus.supply(a); if (!a.act && !a.busy) gesture(a, 'pouch', { loop: false, dur: 2.4 }); if (a === g.player.a) g.hud?.toast('Munición y curas de la caja'); if (--b.n <= 0) break; } if (b.n <= 0) { g.zeus.del({ k: 'p', id: b.id }); this.boxes.splice(this.boxes.indexOf(b), 1); } }
  }
  fly(o) {
    const g = this.g, L = this.L; o.st = 'aire'; const G = o.S.men ? g.zeus.group(0) : null; let left = o.P.length; const T = g.sky.drop({ x: o.x, y: o.y, dir: o.dir, L: o.P, land: (q) => {
      left--; if (q.kind === 'man') { const ai = g.zeus.unit(q.u, q.x, q.y, rnd(0, 6.283), G); if (ai) { ai.a.crouch = true; gesture(ai.a, 'chute'); } if (!left) g.later(4, () => { G.order({ k: 'defend', x: o.x, y: o.y }); const l = G.lead; if (l) this.voice(l.a, 'landed', 0, 0); }); }
      else if (q.kind === 'veh') { let v = null; for (const [dx, dy] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [7, 5], [-7, -5]]) if ((v = g.zeus.vehicle(q.v, q.x + dx, q.y + dy, q.h ?? o.dir))) break; if (!v) { L.s.res = L.s.res.map((r, i) => r + o.c[i]); L.say('El vehículo no ha podido caer ahí. Se devuelve el material', 'mal'); } }
      else { const p = g.zeus.put('ammo', q.x, q.y, rnd(0, 3)); if (p) this.boxes.push({ id: p.id, x: q.x, y: q.y, n: 12, seen: new Map() }); }
      if (!left) { o.over = 1; L.say(o.S.men ? `${o.n}: en tierra. Acércate y mantén F para que os sigan` : `${o.n}: en tierra`, 'ok'); }
    } }); o.eta = T; o.t0 = g.time; L.alarm(1.5); for (const h of g.hostiles) if (h.a.alive && !h.a.asleep && !h.a.downed && h.state === 'idle' && dist(h.a.x, h.a.y, o.x, o.y) < 260 && h.set) h.set('suspicious');
  }
  drive(o, dt) {
    const g = this.g, L = this.L, w = o.w, Z = g.zeus; if (!w) { o.d += o.v * dt; const p = along(o.R, o.d); o.at = p; if (o.l - o.d > NEAR && L.near(p[0], p[1]) > NEAR) return; if (L.near(p[0], p[1]) < 170 && o.d > 40 && o.d < o.l - 60 && L.near(p[0], p[1]) > 60) return; o.w = { k: o.S.grp, tx: o.x, ty: o.y, x: p[0], y: p[1], dir: p[2], t: g.time, wp: 'move', keep: 1, ally: 1, made: (q) => { o.G = q.G; o.car = q.G.cars[0]; o.car.dlv = 1; o.st = 'llega'; for (const a of q.G.ais) a.a.dlv = 1; } }; L.waves.push(o.w); return; }
    if (!o.G) { if (w.over) this.fail(o); return; } const v = o.car, G = o.G; o.at = [v.x, v.y]; const lost = v.dead || v.over || !L.waves.includes(w);
    if (o.st === 'llega') { if (lost || !G.up.length) { this.fail(o); return; } if (g.time - w.t1 > 260 || (dist(v.x, v.y, o.x, o.y) < 24 && v.speed < 1 && !v.pilot)) { if (dist(v.x, v.y, o.x, o.y) > 160) { L.say(`${o.n}: no ha podido llegar hasta aquí y espera en la carretera`, 'mal'); }
      if (o.S.stay) { w.over = 1; v.dlv = 0; o.over = 1; G.order({ k: 'defend', x: v.x, y: v.y }); L.say(`${o.n}: ha llegado`, 'ok'); if (G.lead) this.voice(G.lead.a, 'landed', 0.3, 0); return; }
      const drv = G.ais.find((q) => q.a === v.driver), men = G.ais.filter((q) => q !== drv && q.a.alive); if (!drv) { w.over = 1; o.over = 1; G.order({ k: 'out' }); return; } const M = Z.adopt(men); o.M = M; if (M) { M.order({ k: 'out' }); const n = L.g.zeus.spot(o.x + Math.cos(v.h + 1.57) * 9, o.y + Math.sin(v.h + 1.57) * 9) || [o.x, o.y]; M.order({ k: 'defend', x: n[0], y: n[1] }, true); } this.voice(drv.a, 'driver', 0.2, 0); o.st = 'baja'; o.bt = g.time; } return; }
    if (o.st === 'baja') { const in0 = o.M ? o.M.up.filter((q) => q.a.veh === v || (q.a.trans && q.a.trans.v === v)).length : 0; if ((in0 && g.time - o.bt < 25) || (g.time - o.bt < 3)) return; if (!o.told) { o.told = 1; L.say(`${o.n}: aquí los tenéis. Mantén F junto a uno para que os sigan`, 'ok'); if (o.M && o.M.lead) this.voice(o.M.lead.a, 'landed', 1, 0); } const B = o.R.slice().reverse(); w.tx = B[B.length - 1][0]; w.ty = B[B.length - 1][1]; G.order({ k: 'move', x: w.tx, y: w.ty }); o.st = 'vuelve'; o.bt = g.time; return; }
    // de vuelta: cuando ya no lo ve nadie, o ha salido por el borde, desaparece
    if (o.st === 'vuelve') { const out = Math.min(v.x, v.y, L.T.size - v.x, L.T.size - v.y) < 14; if (lost || !G.up.length) { w.over = 1; o.over = 1; v.dlv = 0; return; } if (L.near(v.x, v.y) > 330 || (out && L.near(v.x, v.y) > 45) || g.time - o.bt > 420) { L.drop(w); w.over = 1; o.over = 1; } }
  }
  fail(o) { o.over = 1; if (o.w) o.w.over = 1; if (o.car) o.car.dlv = 0; if (o.G) { this.L.say(`Hemos perdido el envío: ${o.n.toLowerCase()}`, 'mal'); } else { this.L.s.res = this.L.s.res.map((r, i) => r + o.c[i]); this.L.say(`${o.n}: el vehículo no encuentra paso. Se devuelve el material`, 'mal'); } }
  // para la interfaz: [nombre, qué hace, segundos, avance 0–1, x, y]
  view() { const t = this.g.time, N = { espera: 'El avión está en camino', aire: 'Saltando', camino: 'En carretera', llega: 'Llegando', baja: 'Bajando del vehículo', vuelve: 'El vehículo se vuelve' }; return this.list.map((o) => { const e = o.st === 'espera' ? o.go - t + 24 : o.st === 'aire' ? o.eta - (t - o.t0) : o.st === 'camino' ? Math.max(0, o.l - NEAR - o.d) / o.v + 45 : o.st === 'llega' ? dist(o.at[0], o.at[1], o.x, o.y) / 9 : 0, a = o.at || [o.x, o.y]; return [o.n, N[o.st], Math.max(0, Math.round(e)), o.R ? +clamp(o.st === 'vuelve' || o.st === 'baja' ? 1 : o.d / o.l, 0, 1).toFixed(2) : +clamp((t - (o.go - 22)) / 46, 0, 1).toFixed(2), Math.round(a[0]), Math.round(a[1])]; }); }
  // lo pagado que aún no ha llegado se devuelve al guardar
  owed() { const r = [0, 0, 0]; for (const o of this.list) if (o.st !== 'baja' && o.st !== 'vuelve') o.c.forEach((v, i) => (r[i] += v)); return r; }
}
