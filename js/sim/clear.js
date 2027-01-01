// Limpiar un edificio. La operación (ClearOp) reparte a la gente en equipos de dos a cuatro y lleva la cuenta de lo que está visto; cada
// equipo (Elem) trabaja una puerta: se pegan a la pared, uno abre, se asoman al ángulo, entran por parejas a las esquinas de los lados
// (nunca se quedan en la puerta), cada uno cubre su sector, revisan los ángulos muertos y, solo entonces, cantan «despejado» y siguen.
// Dos equipos nunca van a la misma habitación. El que se queda sin puertas cubre a los demás hasta que se abre otra.
import { brace } from './stun.js';
import { roomsOf, bestCell, bidAt } from './rooms.js';
import { angDiff, dist, clamp } from '../core/util.js';
const HOLD = 0.6, lerp = (a, b, t) => a + (b - a) * t;
export class ClearOp {
  constructor(g, bid, by) { this.g = g; this.bid = bid; this.by = by; this.t0 = g.time; this.team = []; this.st = new Map(); this.R = roomsOf(g, bid); this.E = null; this.held = new Set([-1]); this.end = false; this.fail = new Map(); this.n = 0; this.sayT = new Map(); this.sN = 0; }
  static make(g, x, y, by) { const b = bidAt(g.world, x, y); if (!b) return null; const o = g._clearOp; if (o && !o.end && o.bid === b && g.time - o.t0 < 0.5) return o; const C = new ClearOp(g, b, by); if (!C.R || !C.R.in.length || !C.R.doors.some((d) => d.a < 0 || d.b < 0)) return null; return (g._clearOp = C); }
  join(m) { this.team.push(m); }
  get L() { return this.team.filter((m) => m.a.alive && !m.a.downed && m.order?.op === this); }
  // ¿es una puerta de esta casa que todavía no toca abrir? (al andar no se abren solas)
  own(door) { return !this.end && this.R.doors.some((d) => d.d === door.idx && !((this.held.has(d.a) || this.known(d.a)) && (this.held.has(d.b) || this.known(d.b)))) && !(this.E || []).some((e) => e.P && e.P.D.d === door.idx && (e.ph === 'open' || e.ph === 'enter')); }
  room(i) { return this.R.rooms[i]; }
  known(i) { return i < 0 || this.st.get(i) !== undefined; }
  // ¿la lleva ya otro equipo?
  taken(i, e) { return this.E.some((q) => q !== e && q.P && q.P.to === i && q.ph !== 'pick'); }
  // la voz: lo mismo no se repite enseguida aunque lo digan dos equipos
  say(m, t, k, gap = 2.5) { if (!m || !m.a.alive) return; const n = this.g.time; if (n - (this.sayT.get(k) ?? -9) < gap) return; this.sayT.set(k, n); m.callout(t, k); }
  // de dos en dos si son cuatro y la casa da para ello; con cinco o más, dos equipos; con ocho o más, tres
  split() {
    const L = this.L.sort((p, q) => p.idx - q.idx), n = L.length, k = n >= 8 ? 3 : n >= 5 || (n === 4 && this.R.in.length >= 5) ? 2 : 1, T = Array.from({ length: k }, () => []); const rank = (m) => ({ mg: 0, gunner: 0, medic: 1, dmr: 2, dm: 2, ammo: 3 }[m.role] ?? 9); L.sort((p, q) => rank(p) - rank(q)).forEach((m, i) => T[i % k].push(m)); this.E = T.map((l, i) => new Elem(this, l, i)); if (k > 1) this.say(this.E[1].team[0], 'Nosotros vamos por el otro lado.', 'split');
  }
  tick(t) {
    if (this.end) return; if (!this.E) { if (t - this.t0 < 0.05) return; this.split(); } const L = this.L; if (!L.length) { this.end = true; return; }
    for (const e of this.E) e.tick(t); const nE = this.E.length; this.E = this.E.filter((e) => e.L.length); if (this.E.length < nE) for (const e of this.E) { e.idle = false; e.wT = 0; } if (this.E.length > 1) { const s = this.E.find((e) => e.L.length === 1 && ['pick', 'stack', 'open'].includes(e.ph)); if (s) { this.E.splice(this.E.indexOf(s), 1); const o = this.E.reduce((b, e) => (e.L.length < b.L.length ? e : b)); o.team.push(...s.L); o.idle = false; o.wT = 0; if (o.P && o.ph !== 'pick') o.guards(s.L, o.P.pos); } }
    if (this.E.every((e) => e.idle)) this.finish();
  }
  // ¿a quién se ve ahora mismo dentro o al lado de la casa? Lo que ve uno lo saben todos
  spot(t) { if (this.sT > t - 0.2) return this.sL; this.sT = t; const S = new Set(); for (const m of this.L) if (m.visible && m.tgt && m.tgt.alive && !m.tgt.downed) S.add(m.tgt); for (const o of S) this.lastSp = { x: o.x, y: o.y, t }; return (this.sL = [...S]); }
  // ---------------------------------------------------------------- lo que hace cada uno: destino, paso y hacia dónde apunta
  think(m, t) { this.tick(t); if (this.end && m.order?.op === this) m.order = { type: 'hold', x: m.a.x, y: m.a.y, dir: m.a.aim }; /* quien se levanta después de acabar no se queda colgado */ if (this.end || m.order?.op !== this) return null; const e = this.E && this.E.find((q) => q.team.includes(m)); return e ? e.think(m, t) : { x: m.a.x, y: m.a.y, sp: 0, face: m.a.aim }; }
  // al acabar, cada uno cubre una entrada desde dentro
  finish() {
    this.end = true; const g = this.g, L = this.L, W = g.world, E = this.R.doors.filter((d) => (d.a < 0) !== (d.b < 0) && this.held.has(Math.max(d.a, d.b))), left = this.R.in.filter((r) => !this.known(r.id)).length; const nc = g.civil ? g.civil.inside(this.R) : 0;
    L.forEach((m, k) => { const D = E.length ? E[k % E.length] : null; let x = m.a.x, y = m.a.y, dir = m.a.aim; if (D) { const r = this.room(Math.max(D.a, D.b)), e = D.a < 0 ? 1 : -1, nx = D.n[0] * e, ny = D.n[1] * e, s = k >= E.length ? -1 : 1, c = bestCell(W, r, (a, b) => { const u = (a - D.x) * nx + (b - D.y) * ny, v = (a - D.x) * -ny * s + (b - D.y) * nx * s; return -Math.abs(u - 2.2) - Math.abs(v - 1.3) + (W.losHard(a, b, 1.4, D.x, D.y, 1.4) ? 3 : 0) - (L.some((q, i) => i < k && q.order.x !== undefined && dist(q.order.x, q.order.y, a, b) < 1.1) ? 6 : 0); }); if (c) { [x, y] = c; dir = Math.atan2(D.y - y, D.x - x); } } m.order = { type: 'move', x, y, dir, def: 1, cx: x, cy: y }; m.cq = null; m.path = null; m.repathT = 0; });
    const m = L[0]; this.end = false; this.say(m, `Edificio despejado, ${this.n} ${this.n === 1 ? 'habitación' : 'habitaciones'}${nc ? `, ${nc} ${nc === 1 ? 'civil' : 'civiles'} dentro` : ''}${left ? `. ${left === 1 ? 'Queda una' : 'Quedan ' + left} a la que no llegamos` : ''}.`, 'house_clear', 0); this.end = true;
  }
}
// ---------------------------------------------------------------- un equipo
export class Elem {
  constructor(op, team, i) { this.op = op; this.g = op.g; this.team = team; this.i = i; this.P = null; this.ph = 'pick'; this.pt = op.g.time; this.tk = -1; this.last = -1; this.jobs = new Map(); this.idle = false; }
  get L() { return this.team.filter((m) => m.a.alive && !m.a.downed && m.order?.op === this.op); }
  get R() { return this.op.R; } get held() { return this.op.held; } get fail() { return this.op.fail; } get st() { return this.op.st; }
  room(i) { return this.op.room(i); } known(i) { return this.op.known(i); } say(m, t, k, gap) { this.op.say(m, t, k, gap); }
  set(ph) { this.ph = ph; this.pt = this.g.time; }
  // ---------------------------------------------------------------- siguiente puerta
  pick() {
    const L = this.L, op = this.op, W = this.g.world, cx = L.reduce((s, m) => s + m.a.x, 0) / L.length, cy = L.reduce((s, m) => s + m.a.y, 0) / L.length, first = !this.st.size, O = op.E.filter((e) => e !== this && e.P && e.ph !== 'pick'); let b = null;
    const add = (D, from, to) => { if (to < 0 || this.known(to) || op.taken(to, this) || this.room(to).area <= 1.2 || !this.held.has(from)) return; const f = this.fail.get(D.id + ':' + from) || 0; if (f > 1) return;
      // lejos de la puerta del otro equipo: no se estorban ni se cruzan los tiros. La primera entrada es una sola, por el mismo lado
      const o = O.reduce((m, e) => Math.min(m, dist(e.P.D.x, e.P.D.y, D.x, D.y)), 99); if (O.length && first) return; const s = dist(D.x, D.y, cx, cy) + (from < 0 && !first ? (W.indoor(cx, cy) ? 16 : 5) : 0) + (from === this.last ? -3 : 0) + f * 12 + (D.w > 2 ? 3 : 0) + (o < 3 ? 8 - o * 2 : 0); if (!b || s < b.s) b = { s, D, from, to }; };
    for (const D of this.R.doors) { add(D, D.a, D.b); add(D, D.b, D.a); } return b;
  }
  // preparar la entrada: quién va el primero, dónde se pega cada uno y a qué esquina va
  plan(q) {
    const g = this.g, W = g.world, D = q.D, e = q.to === D.b ? 1 : -1, n = [D.n[0] * e, D.n[1] * e], t = [-n[1], n[0]], L = this.L, R = this.room(q.to); const P = (this.P = { D, n, t, from: q.from, to: q.to, R, who: [], pos: [], ent: 0, hot: false, sd: 1 });
    const front = g.case ? W.nearestNav(D.x - n[0] * 0.75, D.y - n[1] * 0.75, 0.6) : -1; const out = (x, y) => { const k = W.nearestNav(x, y, 2); if (k < 0 || (front >= 0 && !W.navLine(front, k))) return null; const p = W.navXY(k); if (dist(p[0], p[1], x, y) > 0.45) return null; const r = this.R.at(p[0], p[1]); if (P.from < 0 ? r >= 0 : r !== P.from) return null; return W.losHard(p[0], p[1], 1.3, D.x - n[0] * 0.75, D.y - n[1] * 0.75, 1.3) ? p : null; };
    const line = (s) => { const L = []; for (let k = 0; k < 4; k++) { let p = null; for (const back of [0.62, 0.8, 1.05]) { const u = D.w / 2 + 0.42 + k * 0.82; p = out(D.x - n[0] * back + t[0] * u * s, D.y - n[1] * back + t[1] * u * s); if (p) break; } if (!p) break; L.push(p); } return L; };
    const A = line(1), B = line(-1); let S; const need = Math.min(4, L.length), sd = this.op.side; if (sd === 'der' && A.length) S = A; else if (sd === 'izq' && B.length) S = B; else if (sd === 'div' && A.length && B.length) S = [A[0], B[0], A[1] || B[1], B[1] || A[1]]; else if (A.length && B.length && need >= 3 && D.w < 2.2) S = [A[0], B[0], A[1] || B[1], B[1] || A[1]]; else S = A.length >= B.length ? A : B; if (S === B) P.sd = -1; P.two = S !== A && S !== B; S = S.filter(Boolean);
    for (let k = S.length; k < need; k++) { const p = out(D.x - n[0] * (1.5 + k * 0.7) + t[0] * P.sd * (D.w / 2 + 0.5), D.y - n[1] * (1.5 + k * 0.7) + t[1] * P.sd * (D.w / 2 + 0.5)) || (() => { const a = W.nearestNav(D.x - n[0] * (1.6 + k * 0.6) + t[0] * P.sd * 0.8, D.y - n[1] * (1.6 + k * 0.6) + t[1] * P.sd * 0.8, 6); return a >= 0 ? W.navXY(a) : null; })(); if (p) S.push(p); }
    if (!S.length) return false; P.pos = S;
    // el primero, quien tenga la puerta más cerca, pero antes un fusilero que la ametralladora o el médico; y se turnan
    const free = L.slice(), cost = (m) => dist(m.a.x, m.a.y, S[0][0], S[0][1]) + ((g.case ? { mg: -6, at: 2, medic: 6 } : { mg: 6, gunner: 6, medic: 5, dmr: 4, dm: 4, ammo: 3 })[m.role] || 0) + (m === this.lead ? 2 : 0) + (m.a.supp > 0.4 ? 3 : 0); free.sort((p, r) => cost(p) - cost(r)); P.who.push(free.shift()); this.lead = P.who[0]; for (let k = 1; k < S.length && free.length; k++) { let i = 0; free.forEach((m, j) => { if (dist(m.a.x, m.a.y, S[k][0], S[k][1]) < dist(free[i].a.x, free[i].a.y, S[k][0], S[k][1])) i = j; }); P.who.push(free.splice(i, 1)[0]); } P.rest = free;
    // puntos de dominio: las dos esquinas del lado de la puerta y, en una habitación grande, más adentro por cada pared
    const proj = (x, y) => [(x - D.x) * n[0] + (y - D.y) * n[1], (x - D.x) * t[0] + (y - D.y) * t[1]]; let dep = 0, lo = 0, hi = 0; for (const [x, y] of R.c) { const [u, v] = proj(x, y); dep = Math.max(dep, u); lo = Math.min(lo, v); hi = Math.max(hi, v); } P.dep = dep; const cor = (v) => [D.x + n[0] * (dep - 0.3) + t[0] * v, D.y + n[1] * (dep - 0.3) + t[1] * v]; P.fc = [cor(lo + 0.3), cor(hi - 0.3)]; P.dr = R.doors.filter((q) => q !== D && !(this.known(q.a) && this.known(q.b) && (q.a < 0 || q.b < 0 ? 0 : 1)));
    const pt = (s, d) => bestCell(W, R, (x, y) => { const [u, v] = proj(x, y), far = g.case ? 6 : 1e9, lat = s > 0 ? v / (Math.min(hi, far) || 1) : v / (Math.max(lo, -far) || -1); return (lat > 1 ? 2 - lat : lat) * 3 - Math.abs(u - d) * 1.1 - (Math.abs(v) < D.w / 2 + 0.25 ? 3 : 0); }); const near = Math.min(1.1, dep * 0.4), deep = clamp(dep * 0.55, 1.6, 5); const f = P.two ? 1 : P.sd; P.ds = [pt(-f, near), pt(f, near), pt(-f, deep), pt(f, deep)].filter(Boolean);
    P.ent = Math.min(P.who.length, L.length > 2 ? L.length - (R.area < 26 ? 1 : 0) : L.length, R.area < 4.5 ? 1 : R.area < 13 ? 2 : R.area < 26 ? 3 : 4, P.ds.length); if (L.length === 1) P.ent = 1;
    P.face = Math.atan2(n[1], n[0]); this.jobs.clear(); P.who.forEach((m, k) => { const lat = Math.sign((S[k][0] - D.x) * t[0] + (S[k][1] - D.y) * t[1]) || 1, back = k === P.who.length - 1 && k > 0; this.jobs.set(m, { x: S[k][0], y: S[k][1], sp: 2.3, face: k === 0 || (P.two && k === 1) ? Math.atan2(n[1] * 0.8 - t[1] * lat, n[0] * 0.8 - t[0] * lat) : back ? this.watch(S[k], P.face + Math.PI) : P.face, k }); }); this.guards(P.rest, S); return true;
  }
  // hacia dónde mira quien cubre la espalda: a otra puerta sin revisar si se ve desde ahí
  watch(p, def, not = this.P && this.P.D) { const W = this.g.world; let b = null; for (const D of this.R.doors) { if (D === not) continue; const un = (this.held.has(D.a) && !this.known(D.b)) || (this.held.has(D.b) && !this.known(D.a)); if (!un || !W.losHard(p[0], p[1], 1.4, D.x, D.y, 1.4)) continue; const d = dist(p[0], p[1], D.x, D.y); if (!b || d < b.d) b = { d, a: Math.atan2(D.y - p[1], D.x - p[0]) }; } return b ? b.a : def; }
  guards(L, S) { if (!this.P || !S.length) return; for (const m of L) { const s = S[S.length - 1], n = this.g.world.nearestNav(s[0] - this.P.n[0] * 1.1, s[1] - this.P.n[1] * 1.1, 4), p = n >= 0 ? this.g.world.navXY(n) : s; this.jobs.set(m, { x: p[0], y: p[1], sp: 2.3, face: this.watch(p, this.P.face + Math.PI), k: 9 }); } }
  at(m, r = HOLD) { const j = this.jobs.get(m); return !j || dist(m.a.x, m.a.y, j.x, j.y) < r; }
  contact(m) { return m.visible && m.tgt && m.tgt.alive && !m.tgt.downed; }
  // ¿cree alguien que ahí dentro hay un enemigo? (lo ha visto, lo ha oído o le ha tirado)
  hot(R, t) { return this.op.L.some((m) => m.know && t - m.know.t < 14 && this.R.at(m.know.x, m.know.y) === R.id); }
  sly(t) { return this.op.L.every((m) => m.L.primary && m.L.primary.sil && t - (m.engageT ?? -99) > 30); }
  // ---------------------------------------------------------------- paso: una vez cada décima
  // ---- granada por el hueco de la puerta
  // ¿entra? Tirada desde (x, y) y desde un palmo a cada lado, no toca nada hasta estar dentro y se queda lejos de la puerta. Devuelve dónde queda
  clean(x, y, tx, ty) { const P = this.P, X = this.g.explosives, l = Math.hypot(tx - x, ty - y) || 1, px = -(ty - y) / l, py = (tx - x) / l, deep = (q) => (q[0] - P.D.x) * P.n[0] + (q[1] - P.D.y) * P.n[1], min = Math.min(1.5, Math.max(0.9, P.dep * 0.55)); let f = null; for (const e of [0, 0.1, -0.1]) { const r = X.preview(x + px * e, y + py * e, 1.65, tx, ty); if ((r.hit && deep(r.hit) < Math.min(1.1, min)) || deep([r.x, r.y]) < min) return null; f = f || [r.x, r.y]; } return f; }
  // a qué punto de la habitación tirar desde (x, y): al fondo del rincón que no se ve, sin pasarse
  target(x, y) { const P = this.P, D = P.D; let b = null; for (const u of [clamp(P.dep * 0.5, 1.2, 3.2), 2.4, 1.8, 1.3, 3.2]) for (const w of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const tx = D.x + P.n[0] * u + P.t[0] * w, ty = D.y + P.n[1] * u + P.t[1] * w; if (!this.g.world.los(D.x + P.n[0] * 0.5, D.y + P.n[1] * 0.5, 0.9, tx, ty, 0.4) ) continue; const f = this.clean(x, y, tx, ty); if (!f) continue; const in9 = (q) => P.R.id === undefined || q === P.R.id || q < 0, v = Math.abs(u - Math.min(2.5, P.dep * 0.6)) + Math.abs(w) * 0.2 + (in9(this.op.R.at(f[0], f[1])) ? 0 : 3); if (!b || v < b.v) b = { v, tx, ty }; } return b; }
  // desde dónde: lo más pegado que se pueda al marco, para no ponerse delante del hueco
  spot(a) { const P = this.P, D = P.D, W = this.g.world; let b = null; for (const r of [0.6, 0.85, 1.15, 1.5]) for (const w of [0.75, 0.5, 0.28, 0]) for (const e of w ? [P.sd || 1, -(P.sd || 1)] : [1]) { const n = W.nearestNav(D.x - P.n[0] * r + P.t[0] * w * e, D.y - P.n[1] * r + P.t[1] * w * e, 0.3); if (n < 0) continue; const [x, y] = W.navXY(n), v = dist(x, y, a.x, a.y) * 0.5 + (0.75 - w) + Math.abs(r - 0.85) * 0.4; if ((b && v >= b.v) || !W.los(a.x, a.y, 1, x, y, 1)) continue; const q = this.target(x, y); if (q) b = { v, x, y, tx: q.tx, ty: q.ty }; } return b; }
  tick(t) {
    if (t - this.tk < 0.1) return; this.tk = t; const g = this.g, L = this.L, W = g.world; if (!L.length) { this.idle = true; return; } const dt = t - this.pt, P = this.P;
    if (P && this.ph !== 'pick' && P.who.some((m) => !L.includes(m))) { if (this.ph === 'enter' || this.ph === 'dom') { P.who = P.who.filter((m) => L.includes(m)); P.ent = Math.min(P.ent, P.who.length); if (!P.who.length) this.set('pick'); } else this.set('pick'); }
    switch (this.ph) {
      case 'pick': { const q = this.pick(); if (!q) { this.wait(t); return; } this.idle = false; if (!this.plan(q)) { this.fail.set(q.D.id + ':' + q.from, 9); return; } this.sN = (this.sN || 0) + 1; if (this.sN > 1 && this.sN % 2 === 0) this.say(this.lead, 'Siguiente.', 'next_room', 9); this.set('stack'); break; }
      case 'stack': { // pegados a la pared. En cuanto están los dos primeros, se abre: los demás llegan detrás
        if (dt > 4.5 && !P.cut) { const Y = P.who.filter((m) => this.at(m)), N = P.who.filter((m) => !this.at(m)); if (N.length && Y.length >= Math.min(2, L.length)) { P.cut = 1; P.who = Y.concat(N); P.ent = Math.min(P.ent, Y.length); } }
        const in2 = P.who.slice(0, Math.min(2, Math.max(1, P.ent))), ok = in2.every((m) => this.at(m)); if (L.some((m) => this.contact(m)) && !ok) this.pt = Math.max(this.pt, t - 6);
        if (ok) { P.rd = P.rd || t; const d = P.D.d !== null && g.doors.get(P.D.d), shut = d && !d.open; if (t - P.rd > (shut && P.who.length > 1 ? 0.45 : 0.15)) { if (P.who.length > 1) { P.who[1].a.gesture('stap'); if (shut) this.say(P.who[1], '¡Listo! Abre.', 'stack', 5); } this.set('open'); } } else { P.rd = 0; const far = in2.reduce((s, m) => { const j = this.jobs.get(m); return s + dist(m.a.x, m.a.y, j.x, j.y); }, 0); if (P.pf === undefined || far < P.pf - 0.4 || in2.some((m) => m.a.speed > 0.5) || L.some((m) => this.contact(m) || m.a.busy)) { P.pf = far; P.pt = t; } if (t - P.pt > 3) P.lim = 0; /* no avanzan: hay algo cerrado en medio */ P.t0 = P.t0 || t; if (P.lim === undefined) P.lim = 10 + Math.max(...in2.map((m) => { const j = this.jobs.get(m); return dist(m.a.x, m.a.y, j.x, j.y); })) * 1.3; if (dt > P.lim || t - P.t0 > P.lim + 10) { this.fail.set(P.D.id + ':' + P.from, (this.fail.get(P.D.id + ':' + P.from) || 0) + 1); this.set('pick'); } }
        break; }
      case 'open': { const d = P.D.d !== null && g.doors.get(P.D.d); if (d && !d.open) { if (dt > 0.2 && !d.busy && t > (P.kt || 0)) { const m = P.who[0]; if (dist(m.a.x, m.a.y, d.cx, d.cy) < 1.9) { if (!P.sb) { P.sb = 1; if (d.locked) this.say(m, '¡Cerrada! La echo abajo.', 'locked'); else if (P.from < 0) this.say(m, '¡Abro!', 'breach'); } g.doors.toggle(d, m.a, d.locked); P.kt = t + 0.85; } if (dt > 9) { this.fail.set(P.D.id + ':' + P.from, 9); this.set('pick'); } } break; }
        // con la puerta abierta, una aturdidora si alguien lleva: en la primera, en las grandes y donde se sospecha que hay alguien. Nadie se asoma hasta que estalla
        if (P.stn === undefined) { P.stn = 0; const sus = P.re || this.hot(P.R, t), m = (P.from < 0 || sus || P.R.area > 20) && P.R.area > 4 && !this.sly(t) && !this.friends(P.R) ? P.who.slice().reverse().filter((q) => q.a.inv && q.a.inv.find((i) => i.def.id === 'stun') && !q.a.busy && !q.visible).find((q) => dist(q.a.x, q.a.y, P.D.x, P.D.y) < 3.2) : null;
          const S = m && this.spot(m.a); if (S) { P.tw = Object.assign(S, { m, t }); P.stn = t + 5; } }
        // quien la tira se pone antes donde entra limpia por el hueco; los demás no se mueven de la pared
        if (P.tw) { const S = P.tw, m = S.m, a = m.a, j = this.jobs.get(m); if (!a.alive || a.downed || !j || m.visible || t - S.t > 4) { P.tw = null; P.stn = 0; } else { j.x = S.x; j.y = S.y; j.sp = 2.6; j.face = Math.atan2(S.ty - S.y, S.tx - S.x); if ((dist(a.x, a.y, S.x, S.y) > 0.25 || a.speed > 0.35) && t - S.t < 2.6) break; const q = this.clean(a.x, a.y, S.tx, S.ty) ? S : this.target(a.x, a.y); P.tw = null; P.stn = 0;
          if (q && a.throwGrenade(q.tx, q.ty, 'stun')) { a.aim = Math.atan2(q.ty - a.y, q.tx - a.x); P.stn = t + 0.43 + 1.8; P.bk = { m, x: P.pos[P.who.indexOf(m)] }; brace(g.squad.map((z) => z.a), t + 2.7); this.say(m, '¡Aturdidora dentro!', 'flash_out', 0); } else if (j && P.pos[P.who.indexOf(m)]) { [j.x, j.y] = P.pos[P.who.indexOf(m)]; } } }
        if (P.bk && P.stn - t < 1.35) { const j = this.jobs.get(P.bk.m), q = P.bk.x; P.bk = null; if (j && q) { j.x = q[0]; j.y = q[1]; } }
        if (P.stn > t) { for (const m of P.who) if (!m.a.busy) { const j = this.jobs.get(m); if (j) j.face = P.face + Math.PI; } break; }
        // el ángulo: antes de cruzar, el primero se inclina por el marco y mira la parte de la habitación que queda enfrente; el segundo hace lo mismo por el otro lado
        if (!P.pie) { P.pie = t; P.who.slice(0, P.two ? 2 : 1).forEach((m, i) => { const S = P.pos[i], lat = Math.sign((S[0] - P.D.x) * P.t[0] + (S[1] - P.D.y) * P.t[1]) || 1, w = P.D.w * 0.5 + 0.12, x = P.D.x - P.n[0] * 0.95 + P.t[0] * lat * w, y = P.D.y - P.n[1] * 0.95 + P.t[1] * lat * w, k = W.nearestNav(x, y, 2); if (k < 0) return; const [px, py] = W.navXY(k); this.jobs.set(m, { x: px, y: py, sp: 2.4, face: Math.atan2(P.D.y + P.n[1] * 1.6 - P.t[1] * lat * 1.1 - py, P.D.x + P.n[0] * 1.6 - P.t[0] * lat * 1.1 - px), k: i, pie: 1, ln: [-P.t[0] * lat, -P.t[1] * lat] }); }); break; }
        const see = P.who.slice(0, 2).some((m) => this.contact(m)); if (see) { if (!P.hot) this.say(P.who.find((m) => this.contact(m)), '¡Hay gente dentro!', 'inside'); P.hot = true; if (P.stn === 0 && !P.re && P.who.some((m) => m.a.inv && m.a.inv.find((i) => i.def.id === 'stun'))) { P.re = 1; P.stn = undefined; P.pie = 0; P.who.slice(0, 2).forEach((m, i) => { const j = this.jobs.get(m); this.jobs.set(m, { ...j, x: P.pos[i][0], y: P.pos[i][1], pie: 0, ln: null }); }); break; } } if (t - P.pie > (see ? 2.8 : P.hot ? 0.35 : P.R.area < 5 ? 0.45 : 0.75)) this.enter(t); break; }
      case 'enter': { const L2 = P.who.slice(0, P.ent); L2.forEach((m, k) => { const j = this.jobs.get(m); if (!j.go && t >= this.pt + k * 0.32) { j.go = 1; j.x = P.ds[k][0]; j.y = P.ds[k][1]; j.sp = 3.4; j.ln = null; } if (j.go && dist(m.a.x, m.a.y, j.x, j.y) < 0.7) j.sw = j.sw || t; });
        if (L2.every((m) => { const j = this.jobs.get(m); return j.sw || (j.go && t - this.pt > 3.5); })) { this.held.add(P.to); this.set('dom'); } break; }
      case 'dom': { // cada uno barre su sector; si queda un rincón que nadie ve, uno va a mirarlo mientras los demás le cubren
        if (this.op.spot(t).some((o) => this.R.at(o.x, o.y) === P.to)) { this.pt = Math.max(this.pt, t - 0.2); break; } this.civs(P.R); if (dt < (P.R.area < 6 ? 0.45 : 0.8)) break; if ((P.chk || 0) < 3 && this.dead(P)) { P.chk = (P.chk || 0) + 1; if (P.chk === 1) this.say(P.dm, 'Miro el rincón.', 'corner', 12); this.set('deep'); break; } this.done1(P); break; }
      case 'deep': { const m = P.dm; if (!m || !L.includes(m) || dt > 3.5 || (this.at(m, 0.55) && dt > 0.4)) { const j = m && this.jobs.get(m); if (j) j.sw = t; if (j && dt < 3.5 && !P.lk) { P.lk = t; break; } if (P.lk && t - P.lk < 0.35) break; P.lk = 0; this.set('dom'); this.pt = t - 0.5; } break; }
    }
  }
  // sin puerta que abrir: detrás del equipo que está entrando, cubriendo lo que falta por ver, y a la siguiente en cuanto la haya
  wait(t) {
    this.idle = true; if (t < (this.wT || 0)) return; this.wT = t + 1.2; const e = this.op.E.find((q) => q !== this && q.P && q.ph !== 'pick'); this.P = null; if (!e) return; const W = this.g.world, L = this.L, P = e.P, own = this.op.L.filter((m) => !L.includes(m)).map((m) => [m.a.x, m.a.y]), got = [];
    for (const m of L) { let c = null; const f = (x, y) => -Math.abs(dist(x, y, P.D.x, P.D.y) - 3.4) - dist(x, y, m.a.x, m.a.y) * 0.25 - own.concat(got).reduce((s, q) => s + Math.max(0, 1.4 - dist(x, y, q[0], q[1])) * 3, 0); if (P.from >= 0) c = bestCell(W, this.room(P.from), f); else { let b = -1e9; for (const s of [1, -1]) for (let k = 1; k < 8 && b < 0; k++) { const u = P.D.w / 2 + 0.42 + k * 0.82, n = W.nearestNav(P.D.x - P.n[0] * 0.8 + P.t[0] * u * s, P.D.y - P.n[1] * 0.8 + P.t[1] * u * s, 2); if (n < 0) continue; const [x, y] = W.navXY(n); if (this.R.at(x, y) >= 0 || !W.losHard(x, y, 1.3, P.D.x - P.n[0] * 0.75, P.D.y - P.n[1] * 0.75, 1.3) || [...own, ...got, ...P.pos].some((q) => dist(x, y, q[0], q[1]) < 0.75)) continue; const v = 20 - k - dist(x, y, m.a.x, m.a.y) * 0.1; if (v > b) { b = v; c = [x, y]; } } /* pegados a la misma pared, detrás de los que entran; si no hay pared, apartados de la puerta */ if (!c) for (let k = 0; k < 14; k++) { const s = (k % 2 ? 1 : -1) * (1.8 + (k >> 1) * 0.6), n = W.nearestNav(P.D.x - P.n[0] * (2.6 + (k % 3) * 0.7) + P.t[0] * s, P.D.y - P.n[1] * (2.6 + (k % 3) * 0.7) + P.t[1] * s, 3); if (n < 0) continue; const [x, y] = W.navXY(n), v = f(x, y); if (v > b) { b = v; c = [x, y]; } } }
      if (!c) c = [m.a.x, m.a.y]; got.push(c); this.jobs.set(m, { x: c[0], y: c[1], sp: 2.6, face: this.watch(c, P.from < 0 ? P.face + Math.PI : P.face, P.D), k: 9 }); }
  }
  enter(t) { const P = this.P; this.set('enter'); this.say(P.who[0], '¡Entrando!', 'entering', 7); for (const m of P.who.slice(0, P.ent)) { const j = this.jobs.get(m); j.go = 0; j.sw = 0; } P.who.slice(P.ent).forEach((m) => { const j = this.jobs.get(m), p = [j.x, j.y]; j.face = this.watch(p, P.face + Math.PI); }); }
  // rincones de la habitación que no se ven desde donde están los de dentro (detrás de un armario, al fondo de una L)
  dead(P) {
    const W = this.g.world, IN = P.who.slice(0, P.ent), eyes = IN.map((m) => [m.a.x, m.a.y]).concat(P.seen || []), step = Math.max(3, Math.round(P.R.c.length / 90)); let b = null, n = 0; for (let i = 0; i < P.R.c.length; i += step) { const [x, y] = P.R.c[i]; if (eyes.some(([a, c]) => W.losHard(a, c, 1.5, x, y, 0.45))) continue; n++; for (const m of IN) { const d = dist(m.a.x, m.a.y, x, y); if (!b || d < b.d) b = { d, m, x, y }; } } if (n < 2) return false;
    const c = bestCell(W, P.R, (x, y) => (W.losHard(x, y, 1.5, b.x, b.y, 0.45) ? 0 : -50) - dist(x, y, b.m.a.x, b.m.a.y) + Math.min(1.5, dist(x, y, b.x, b.y))); if (!c) return false; P.dm = b.m; P.lk = 0; (P.seen = P.seen || []).push(c); this.jobs.set(b.m, { x: c[0], y: c[1], sp: 2.6, face: Math.atan2(b.y - c[1], b.x - c[0]), k: 5, go: 1 }); return true;
  }
  // ¿hay alguien propio, un vecino visto o un rehén en esa habitación?
  friends(R) { return this.g.actors.some((o) => o.alive && (o.team === 0 && !o.captive ? this.R.at(o.x, o.y) === R.id : false)); }
  civs(R) { const C = this.g.civil; if (C) C.shout(this.op, R, this.P.who[0]); }
  done1(P) { this.st.set(P.to, 1); this.held.add(P.to); this.last = P.to; for (const [k, v] of this.fail) if (v < 9) this.fail.delete(k); const n = this.op.n++; this.say(P.who[0], P.R.area < 5 ? '¡Despejado!' : ['¡Habitación despejada!', '¡Despejado!', '¡Limpio!'][n % 3], 'room_clear', 1.2); this.set('pick'); }
  // cuánto hueco hay delante en esa dirección, hasta 6 m
  open1(a, ang) { const W = this.g.world, c = Math.cos(ang), s = Math.sin(ang); for (const r of [1.2, 2, 3.2, 4.6, 6]) if (!W.losHard(a.x, a.y, 1.4, a.x + c * r, a.y + s * r, 1.4)) return r === 1.2 ? 0 : r - 1; return 6; }
  // hacia dónde apunta de verdad: a un enemigo que tenga a tiro alguien del equipo; si no, a su sector, y si su sector es una pared, a la
  // puerta sin revisar que vea o al hueco más largo. Nunca con el cañón contra el muro
  look(m, j, want, t) {
    const a = m.a, W = this.g.world; if (t < (j.lt || 0) && Math.abs(angDiff(want, j.lw)) < 0.5) return j.lr === null ? want : j.lr; j.lt = t + 0.22; j.lw = want; j.lr = null;
    let b = null; for (const o of this.op.spot(t)) { const d = dist(a.x, a.y, o.x, o.y); if (d < 16 && (!b || d < b.d) && W.los(a.x, a.y, 1.45, o.x, o.y, 1.1)) b = { d, a: Math.atan2(o.y - a.y, o.x - a.x) }; } if (b) return (j.lr = b.a);
    const K = m.know; if (K && t - K.t < 5 && dist(a.x, a.y, K.x, K.y) < 14 && this.R.at(K.x, K.y) >= 0 && W.los(a.x, a.y, 1.45, K.x, K.y, 1.2)) return (j.lr = Math.atan2(K.y - a.y, K.x - a.x));
    if ((j.pie || (j.k === 0 && !j.go)) && this.ph !== 'pick') return want; if (this.open1(a, want) >= 2) return want;
    let s = -1e9; const add = (ang, v) => { const o = this.open1(a, ang); if (o < 1) return; const q = o * 0.45 + v - Math.abs(angDiff(ang, want)) * 0.9; if (q > s) { s = q; j.lr = ang; } }; for (const D of this.R.doors) { const d = dist(a.x, a.y, D.x, D.y); if (d > 0.9 && d < 9 && W.losHard(a.x, a.y, 1.4, D.x, D.y, 1.4)) { const q = Math.atan2(D.y - a.y, D.x - a.x), un = !this.known(D.a) || !this.known(D.b); const r = q; const v = un ? 4 : 1; const o = r; if (v - Math.abs(angDiff(o, want)) * 0.9 + 0.9 > s) { s = v - Math.abs(angDiff(o, want)) * 0.9 + 0.9; j.lr = o; } } } for (let k = 0; k < 12; k++) add(k * 0.5236, 0); return j.lr === null ? want : j.lr;
  }
  think(m, t) {
    const j = this.jobs.get(m); if (!j) return { x: m.a.x, y: m.a.y, sp: 0, face: m.a.aim }; const P = this.P, a = m.a, S = { pick: 'Cubriendo', stack: 'A la puerta', open: j.pie ? 'Asomándose' : 'En la puerta', enter: j.go ? 'Entrando' : 'Cubriendo', dom: j.go ? 'Cubriendo su sector' : 'Cubriendo', deep: P && m === P.dm ? 'Revisando' : 'Cubriendo' };
    let f = j.face; if (j.go && P && j.k < 4) { // al entrar: primero su esquina; después, del rincón del fondo de enfrente al de su lado, y a la puerta que falte
      const d = dist(a.x, a.y, j.x, j.y), to = (p) => Math.atan2(p[1] - a.y, p[0] - a.x), sd = (a.x - P.D.x) * P.t[0] + (a.y - P.D.y) * P.t[1] > 0 ? 1 : 0, A = to(P.fc[1 - sd]), B = to(P.fc[sd]); if (!j.sw) f = d > 1.2 ? Math.atan2(j.y - a.y, j.x - a.x) : A; else { const u = clamp((t - j.sw) / 0.8, 0, 1), D = P.dr[j.k % (P.dr.length || 1)]; f = u < 1 || !D ? A + angDiff(B, A) * (u < 1 ? u : 0.5 + Math.sin((t - j.sw) * 1.3) * 0.4) : Math.atan2(D.y - a.y, D.x - a.x); } }
    const d = dist(a.x, a.y, j.x, j.y), sly = this.sly(t); return { x: j.x, y: j.y, sp: j.go || j.pie ? j.sp : sly ? 2.1 : d > 6 ? 4.2 : d > 2 ? 3.1 : j.sp, face: this.look(m, j, f, t), st: S[this.ph] || 'Limpiando', ln: j.pie ? j.ln : null };
  }
}
