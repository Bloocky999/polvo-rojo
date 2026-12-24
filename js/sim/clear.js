// Limpiar un edificio como un equipo: se pegan a la pared junto a la puerta, uno abre, se asoman al ángulo, entran por parejas a las
// esquinas de los lados (nunca se quedan en la puerta), cada uno cubre su sector, revisan los ángulos muertos y, solo entonces, cantan
// «despejado» y pasan a la siguiente. Quien no entra vigila las puertas que faltan y la espalda. Todo el equipo comparte una limpieza.
import { roomsOf, bestCell, bidAt } from './rooms.js';
import { angDiff, dist, clamp } from '../core/util.js';
const HOLD = 0.55, lerp = (a, b, t) => a + (b - a) * t;
export class ClearOp {
  constructor(g, bid, by) { this.g = g; this.bid = bid; this.by = by; this.t0 = g.time; this.team = []; this.st = new Map(); this.R = roomsOf(g, bid); this.P = null; this.ph = 'pick'; this.pt = g.time; this.tk = -1; this.n = 0; this.last = -1; this.jobs = new Map(); this.held = new Set([-1]); this.end = false; this.foes = 0; this.fail = new Map(); }
  static make(g, x, y, by) { const b = bidAt(g.world, x, y); if (!b) return null; const o = g._clearOp; if (o && !o.end && o.bid === b && g.time - o.t0 < 0.5) return o; const C = new ClearOp(g, b, by); if (!C.R || !C.R.in.length || !C.R.doors.some((d) => d.a < 0 || d.b < 0)) return null; return (g._clearOp = C); }
  join(m) { this.team.push(m); }
  get L() { return this.team.filter((m) => m.a.alive && !m.a.downed && m.order.op === this); }
  // ¿es una puerta de esta casa que todavía no toca abrir? (al andar no se abren solas)
  own(door) { return !this.end && this.R.doors.some((d) => d.d === door.idx) && !(this.P && this.P.D.d === door.idx && (this.ph === 'open' || this.ph === 'enter')); }
  room(i) { return this.R.rooms[i]; }
  known(i) { return i < 0 || this.st.get(i) !== undefined; }
  say(m, t, k) { if (m && m.a.alive) m.callout(t, k); }
  set(ph) { this.ph = ph; this.pt = this.g.time; }
  // ---------------------------------------------------------------- siguiente puerta
  pick() {
    const L = this.L, cx = L.reduce((s, m) => s + m.a.x, 0) / L.length, cy = L.reduce((s, m) => s + m.a.y, 0) / L.length, first = !this.st.size; let b = null;
    const add = (D, from, to) => { if (to < 0 || this.known(to) || this.room(to).area <= 1.2 || !this.held.has(from)) return; const f = this.fail.get(D.id + ':' + from) || 0; if (f > 1) return; const s = dist(D.x, D.y, cx, cy) + (from < 0 && !first ? 14 : 0) + (from === this.last ? -3 : 0) + f * 12 + (D.w > 2 ? 3 : 0); if (!b || s < b.s) b = { s, D, from, to }; };
    for (const D of this.R.doors) { add(D, D.a, D.b); add(D, D.b, D.a); } return b;
  }
  // preparar la entrada: quién va el primero, dónde se pega cada uno y a qué esquina va
  plan(q) {
    const g = this.g, W = g.world, D = q.D, e = q.to === D.b ? 1 : -1, n = [D.n[0] * e, D.n[1] * e], t = [-n[1], n[0]], L = this.L, R = this.room(q.to); const P = (this.P = { D, n, t, from: q.from, to: q.to, R, who: [], pos: [], ent: 0, hot: false, sd: 1 });
    const out = (x, y) => { const k = W.nearestNav(x, y, 2); if (k < 0) return null; const p = W.navXY(k); if (dist(p[0], p[1], x, y) > 0.45) return null; const r = this.R.at(p[0], p[1]); if (P.from < 0 ? r >= 0 : r !== P.from) return null; return W.losHard(p[0], p[1], 1.3, D.x - n[0] * 0.75, D.y - n[1] * 0.75, 1.3) ? p : null; };
    const line = (s) => { const L = []; for (let k = 0; k < 4; k++) { let p = null; for (const back of [0.62, 0.8, 1.05]) { const u = D.w / 2 + 0.42 + k * 0.82; p = out(D.x - n[0] * back + t[0] * u * s, D.y - n[1] * back + t[1] * u * s); if (p) break; } if (!p) break; L.push(p); } return L; };
    const A = line(1), B = line(-1); let S; const need = Math.min(4, L.length); if (A.length && B.length && need >= 3 && D.w < 2.2) S = [A[0], B[0], A[1] || B[1], B[1] || A[1]]; else S = A.length >= B.length ? A : B; if (S === B) P.sd = -1; P.two = S !== A && S !== B; S = S.filter(Boolean);
    for (let k = S.length; k < need; k++) { const p = out(D.x - n[0] * (1.5 + k * 0.7) + t[0] * P.sd * (D.w / 2 + 0.5), D.y - n[1] * (1.5 + k * 0.7) + t[1] * P.sd * (D.w / 2 + 0.5)) || (() => { const a = W.nearestNav(D.x - n[0] * (1.6 + k * 0.6) + t[0] * P.sd * 0.8, D.y - n[1] * (1.6 + k * 0.6) + t[1] * P.sd * 0.8, 6); return a >= 0 ? W.navXY(a) : null; })(); if (p) S.push(p); }
    if (!S.length) return false; P.pos = S;
    // el primero, quien tenga la puerta más cerca, pero antes un fusilero que la ametralladora o el médico; y se turnan
    const free = L.slice(), cost = (m) => dist(m.a.x, m.a.y, S[0][0], S[0][1]) + ({ mg: 6, medic: 5, dmr: 4, ammo: 3 }[m.role] || 0) + (m === this.lead ? 2 : 0) + (m.a.supp > 0.4 ? 3 : 0); free.sort((p, r) => cost(p) - cost(r)); P.who.push(free.shift()); this.lead = P.who[0]; for (let k = 1; k < S.length && free.length; k++) { let i = 0; free.forEach((m, j) => { if (dist(m.a.x, m.a.y, S[k][0], S[k][1]) < dist(free[i].a.x, free[i].a.y, S[k][0], S[k][1])) i = j; }); P.who.push(free.splice(i, 1)[0]); } P.rest = free;
    // puntos de dominio: las dos esquinas del lado de la puerta y, en una habitación grande, más adentro por cada pared
    const proj = (x, y) => [(x - D.x) * n[0] + (y - D.y) * n[1], (x - D.x) * t[0] + (y - D.y) * t[1]]; let dep = 0, lo = 0, hi = 0; for (const [x, y] of R.c) { const [u, v] = proj(x, y); dep = Math.max(dep, u); lo = Math.min(lo, v); hi = Math.max(hi, v); } P.dep = dep;
    const pt = (s, d) => bestCell(W, R, (x, y) => { const [u, v] = proj(x, y), lat = s > 0 ? v / (hi || 1) : v / (lo || -1); return lat * 3 - Math.abs(u - d) * 1.1 - (Math.abs(v) < D.w / 2 + 0.25 ? 3 : 0); }); const near = Math.min(1.1, dep * 0.4), deep = clamp(dep * 0.55, 1.6, 5); const f = P.two ? 1 : P.sd; P.ds = [pt(-f, near), pt(f, near), pt(-f, deep), pt(f, deep)].filter(Boolean);
    P.ent = Math.min(P.who.length, L.length > 2 ? L.length - (R.area < 26 ? 1 : 0) : L.length, R.area < 4.5 ? 1 : R.area < 13 ? 2 : R.area < 26 ? 3 : 4, P.ds.length); if (L.length === 1) P.ent = 1;
    P.face = Math.atan2(n[1], n[0]); this.jobs.clear(); P.who.forEach((m, k) => { const lat = Math.sign((S[k][0] - D.x) * t[0] + (S[k][1] - D.y) * t[1]) || 1, back = k === P.who.length - 1 && k > 0; this.jobs.set(m, { x: S[k][0], y: S[k][1], sp: 2.3, face: k === 0 || (P.two && k === 1) ? Math.atan2(n[1] * 0.8 - t[1] * lat, n[0] * 0.8 - t[0] * lat) : back ? this.watch(S[k], P.face + Math.PI) : P.face, k }); }); this.guards(P.rest, S); return true;
  }
  // hacia dónde mira quien cubre la espalda: a otra puerta sin revisar si se ve desde ahí
  watch(p, def) { const W = this.g.world; let b = null; for (const D of this.R.doors) { if (D === this.P.D) continue; const un = (this.held.has(D.a) && !this.known(D.b)) || (this.held.has(D.b) && !this.known(D.a)); if (!un || !W.losHard(p[0], p[1], 1.4, D.x, D.y, 1.4)) continue; const d = dist(p[0], p[1], D.x, D.y); if (!b || d < b.d) b = { d, a: Math.atan2(D.y - p[1], D.x - p[0]) }; } return b ? b.a : def; }
  guards(L, S) { for (const m of L) { const s = S[S.length - 1], n = this.g.world.nearestNav(s[0] - this.P.n[0] * 1.1, s[1] - this.P.n[1] * 1.1, 4), p = n >= 0 ? this.g.world.navXY(n) : s; this.jobs.set(m, { x: p[0], y: p[1], sp: 2.3, face: this.watch(p, this.P.face + Math.PI), k: 9 }); } }
  at(m, r = HOLD) { const j = this.jobs.get(m); return !j || dist(m.a.x, m.a.y, j.x, j.y) < r; }
  contact(m) { return m.visible && m.tgt && m.tgt.alive && !m.tgt.downed; }
  // ---------------------------------------------------------------- paso: una vez cada décima, lo llama el primero que piense
  tick(t) {
    if (this.end || t - this.tk < 0.1) return; this.tk = t; const g = this.g, L = this.L, W = g.world; if (!L.length) { this.end = true; return; } const dt = t - this.pt, P = this.P;
    if (P && P.who.some((m) => !L.includes(m)) && this.ph !== 'pick') { if (this.ph === 'enter' || this.ph === 'dom') { P.who = P.who.filter((m) => L.includes(m)); P.ent = Math.min(P.ent, P.who.length); if (!P.who.length) this.set('pick'); } else this.set('pick'); }
    switch (this.ph) {
      case 'pick': { const q = this.pick(); if (!q) { this.finish(); return; } if (!this.plan(q)) { this.fail.set(q.D.id + ':' + q.from, 9); return; } this.set('stack'); break; }
      case 'stack': { // pegados a la pared. Nadie abre hasta que el segundo le toca el hombro al primero
        // si alguno no puede llegar (se ha quedado al otro lado de una puerta con llave), a los pocos segundos entran los que estén
        if (dt > 8 && !P.cut) { const Y = P.who.filter((m) => this.at(m)), N = P.who.filter((m) => !this.at(m)); if (N.length && Y.length >= Math.min(2, L.length)) { P.cut = 1; P.who = Y.concat(N); P.ent = Math.min(P.ent, Y.length); } } const in2 = P.who.slice(0, Math.max(1, P.ent)), ok = in2.every((m) => this.at(m)); if (this.L.some((m) => this.contact(m)) && !ok) { this.pt = Math.max(this.pt, t - 8); }
        if (ok) { P.rd = P.rd || t; if (t - P.rd > (P.who.length > 1 ? 0.7 : 0.3)) { const d = P.D.d !== null && g.doors.get(P.D.d); if (!P.said) { P.said = 1; if (P.who.length > 1) P.who[1].a.gesture('stap'); if (P.who.length > 1) this.say(P.who[Math.min(1, P.who.length - 1)], d && !d.open ? '¡Listo! Abre.' : '¡Listo!', 'ack_move'); } this.set('open'); } } else { P.rd = 0; if (dt > 16) { this.fail.set(P.D.id + ':' + P.from, (this.fail.get(P.D.id + ':' + P.from) || 0) + 1); this.set('pick'); } }
        break; }
      case 'open': { const d = P.D.d !== null && g.doors.get(P.D.d); if (d && !d.open) { if (dt > 0.35 && !d.busy && t > (P.kt || 0)) { const m = P.two ? P.who[0] : P.who[0]; if (dist(m.a.x, m.a.y, d.cx, d.cy) < 1.9) { g.doors.toggle(d, m.a, d.locked); P.kt = t + 0.85; } if (dt > 12) { this.fail.set(P.D.id + ':' + P.from, 9); this.set('pick'); } } break; }
        // con la puerta abierta, una aturdidora dentro si alguien lleva; nadie se asoma hasta que estalla
        if (P.stn === undefined) { P.stn = 0; const L1 = P.who.slice().reverse().filter((m) => m.a.inv && m.a.inv.find((i) => i.def.id === 'stun') && !m.a.busy && !m.visible), m = L1.find((q) => dist(q.a.x, q.a.y, P.D.x, P.D.y) < 3.2); const sly = m && m.L.primary && m.L.primary.sil && !L.some((q) => t - (q.engageT ?? -99) < 30); /* entrando en silencio, no */ if (m && !sly && P.R.area > 6 && !this.friends(P.R)) { const u = clamp(P.dep * 0.45, 1.4, 3.2), x = P.D.x + P.n[0] * u, y = P.D.y + P.n[1] * u; if (m.a.throwGrenade(x, y, 'stun')) { m.a.aim = Math.atan2(y - m.a.y, x - m.a.x); P.stn = t + 0.43 + 1.95; this.say(m, '¡Aturdidora dentro!', 'grenade_out'); } } }
        if (P.stn > t) { for (const m of P.who) if (!m.a.busy) { const j = this.jobs.get(m); if (j) j.face = P.face + Math.PI; } break; }
        // el ángulo: antes de cruzar, el primero mira desde fuera la parte de la habitación que queda enfrente
        if (!P.pie) { P.pie = t; const lat = Math.sign((P.pos[0][0] - P.D.x) * P.t[0] + (P.pos[0][1] - P.D.y) * P.t[1]) || 1, x = P.D.x - P.n[0] * 1.25 + P.t[0] * lat * P.D.w * 0.55, y = P.D.y - P.n[1] * 1.25 + P.t[1] * lat * P.D.w * 0.55, k = W.nearestNav(x, y, 2); if (k >= 0) { const [px, py] = W.navXY(k); this.jobs.set(P.who[0], { x: px, y: py, sp: 1.7, face: Math.atan2(P.D.y + P.n[1] * 1.2 - P.t[1] * lat * 1.4 - py, P.D.x + P.n[0] * 1.2 - P.t[0] * lat * 1.4 - px), k: 0, pie: 1 }); } break; }
        const see = P.who.slice(0, 2).some((m) => this.contact(m)); if (see) P.hot = true; if (t - P.pie > (see ? 3.5 : P.hot ? 0.5 : 1.15)) this.enter(t); break; }
      case 'enter': { const L2 = P.who.slice(0, P.ent); L2.forEach((m, k) => { const j = this.jobs.get(m); if (!j.go && t >= this.pt + k * 0.5) { j.go = 1; j.x = P.ds[k][0]; j.y = P.ds[k][1]; j.sp = 2.9; } if (j.go && dist(m.a.x, m.a.y, j.x, j.y) < 0.6) j.sw = j.sw || t; });
        if (L2.every((m) => { const j = this.jobs.get(m); return j.sw || (j.go && t - this.pt > 5); })) { this.held.add(P.to); this.set('dom'); } break; }
      case 'dom': { // cada uno barre su sector; si queda un rincón que nadie ve, uno va a mirarlo mientras los demás le cubren
        if (L.some((m) => this.contact(m))) { this.pt = Math.max(this.pt, t - 0.4); break; } this.civs(P.R); if (dt < 1.3) break; if ((P.chk || 0) < 3 && this.dead(P)) { P.chk = (P.chk || 0) + 1; this.set('deep'); break; } this.done1(P); break; }
      case 'deep': { const m = P.dm; if (!m || !L.includes(m) || dt > 5 || (this.at(m, 0.5) && dt > 0.8)) { const j = m && this.jobs.get(m); if (j) j.sw = t; if (j && dt < 5 && !P.lk) { P.lk = t; break; } if (P.lk && t - P.lk < 0.6) break; P.lk = 0; this.set('dom'); this.pt = t - 0.9; } break; }
    }
  }
  enter(t) { const P = this.P; this.set('enter'); for (const m of P.who.slice(0, P.ent)) { const j = this.jobs.get(m); j.go = 0; j.sw = 0; } P.who.slice(P.ent).forEach((m) => { const j = this.jobs.get(m), p = [j.x, j.y]; j.face = this.watch(p, P.face + Math.PI); }); }
  // rincones de la habitación que no se ven desde donde están los de dentro (detrás de un armario, al fondo de una L)
  dead(P) {
    const W = this.g.world, IN = P.who.slice(0, P.ent), eyes = IN.map((m) => [m.a.x, m.a.y]).concat(P.seen || []), step = Math.max(3, Math.round(P.R.c.length / 90)); let b = null, n = 0; for (let i = 0; i < P.R.c.length; i += step) { const [x, y] = P.R.c[i]; if (eyes.some(([a, c]) => W.losHard(a, c, 1.5, x, y, 0.45))) continue; n++; for (const m of IN) { const d = dist(m.a.x, m.a.y, x, y); if (!b || d < b.d) b = { d, m, x, y }; } } if (n < 2) return false;
    const c = bestCell(W, P.R, (x, y) => (W.losHard(x, y, 1.5, b.x, b.y, 0.45) ? 0 : -50) - dist(x, y, b.m.a.x, b.m.a.y) + Math.min(1.5, dist(x, y, b.x, b.y))); if (!c) return false; P.dm = b.m; P.lk = 0; (P.seen = P.seen || []).push(c); this.jobs.set(b.m, { x: c[0], y: c[1], sp: 1.7, face: Math.atan2(b.y - c[1], b.x - c[0]), k: 5, go: 1 }); return true;
  }
  // ¿hay alguien propio, un vecino visto o un rehén en esa habitación?
  friends(R) { return this.g.actors.some((o) => o.alive && (o.team === 0 && !o.captive ? this.R.at(o.x, o.y) === R.id : false)); }
  civs(R) { const C = this.g.civil; if (C) C.shout(this, R, this.P.who[0]); }
  done1(P) { this.st.set(P.to, 1); this.held.add(P.to); this.last = P.to; this.n++; this.say(P.who[0], P.R.area < 5 ? '¡Despejado!' : ['¡Habitación despejada!', '¡Despejado!', '¡Limpio!'][this.n % 3], 'target_down'); this.set('pick'); }
  // al acabar, cada uno cubre una entrada desde dentro
  finish() {
    this.end = true; const g = this.g, L = this.L, W = g.world, E = this.R.doors.filter((d) => (d.a < 0) !== (d.b < 0) && this.held.has(Math.max(d.a, d.b))), left = this.R.in.filter((r) => !this.known(r.id)).length; const nc = g.civil ? g.civil.inside(this.R) : 0;
    L.forEach((m, k) => { const D = E.length ? E[k % E.length] : null; let x = m.a.x, y = m.a.y, dir = m.a.aim; if (D) { const r = this.room(Math.max(D.a, D.b)), e = D.a < 0 ? 1 : -1, nx = D.n[0] * e, ny = D.n[1] * e, s = k >= E.length ? -1 : 1, c = bestCell(W, r, (a, b) => { const u = (a - D.x) * nx + (b - D.y) * ny, v = (a - D.x) * -ny * s + (b - D.y) * nx * s; return -Math.abs(u - 2.2) - Math.abs(v - 1.3) + (W.losHard(a, b, 1.4, D.x, D.y, 1.4) ? 3 : 0) - (L.some((q, i) => i < k && q.order.x !== undefined && dist(q.order.x, q.order.y, a, b) < 1.1) ? 6 : 0); }); if (c) { [x, y] = c; dir = Math.atan2(D.y - y, D.x - x); } } m.order = { type: 'move', x, y, dir, def: 1, cx: x, cy: y }; m.cq = null; m.path = null; m.repathT = 0; });
    const m = this.lead && this.lead.a.alive ? this.lead : L[0]; this.say(m, `Edificio despejado, ${this.n} ${this.n === 1 ? 'habitación' : 'habitaciones'}${nc ? `, ${nc} ${nc === 1 ? 'civil' : 'civiles'} dentro` : ''}${left ? `. ${left === 1 ? 'Queda una' : 'Quedan ' + left} a la que no llegamos` : ''}.`);
  }
  // ---------------------------------------------------------------- lo que hace cada uno: destino, paso y hacia dónde apunta
  think(m, t) {
    this.tick(t); if (this.end || m.order.op !== this) return null; const j = this.jobs.get(m); if (!j) return { x: m.a.x, y: m.a.y, sp: 0, face: m.a.aim }; const P = this.P, S = { stack: 'A la puerta', open: 'En la puerta', enter: j.go ? 'Entrando' : 'Cubriendo', dom: j.go ? 'Cubriendo su sector' : 'Cubriendo', deep: m === P.dm ? 'Revisando' : 'Cubriendo' };
    let f = j.face; if (j.go && P && j.k < 4) { // al entrar: primero su esquina, después barre hacia el centro y el fondo
      const c = Math.atan2(P.R.cy - m.a.y, P.R.cx - m.a.x), far = Math.atan2(P.D.y + P.n[1] * P.dep - m.a.y, P.D.x + P.n[0] * P.dep - m.a.x); if (!j.sw) f = dist(m.a.x, m.a.y, j.x, j.y) > 0.5 ? Math.atan2(j.y - m.a.y, j.x - m.a.x) : c; else { const u = clamp((t - j.sw) / 1.1, 0, 1), mid = c + angDiff(far, c) * 0.4; f = mid + angDiff(c, mid) * lerp(1, 0, u) + Math.sin((t - j.sw) * 1.6) * 0.45; } }
    return { x: j.x, y: j.y, sp: j.sp, face: f, st: S[this.ph] || 'Limpiando' };
  }
}
