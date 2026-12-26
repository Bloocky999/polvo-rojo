// La persona a la que hay que sacar (rehén, detenido o piloto) una vez va con el equipo. No es un soldado ni una sombra pegada al jugador:
// · en calma sigue las huellas de quien lo lleva, unos metros por detrás, así que nunca se le pone delante ni en el hueco de una puerta;
// · si hay tiros, corre a lo que le tape de quien dispara, se agacha y no sale hasta que se calma o lo dejan atrás;
// · si alguien le viene encima, se aparta; y se le puede decir que espere en un sitio (F).
// Subir a un vehículo, los cuidados y las órdenes siguen siendo los de cualquier compañero (FriendlyAI).
import { AI, FriendlyAI } from './ai.js';
import { dist, angDiff, clamp } from '../core/util.js';
import { near } from './spatial.js';
const GAP = 3.4, STEP = 0.8;
export class Escorted extends FriendlyAI {
  constructor(...a) { super(...a); this.trail = []; this.fear = 0; this.roe = 'hold'; this.freed = 1; }
  goto(x, y, n) { const W = this.g.world; W.doorCost = 10; const ok = AI.prototype.goto.call(this, x, y, n); W.doorCost = 0; return ok; }
  // quien lo lleva: el que lo soltó, o el jugador en pie más cercano
  get lead() { const L = this.leaderA; if (L && L.alive && !L.downed && !L.gone) return L; const a = this.a; return this.g.humans.filter((h) => h.alive && !h.downed && !h.gone && !h.k9).sort((p, q) => dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y))[0] || this.L; }
  hear(x, y, r, type, src) { super.hear(x, y, r, type, src); const d = dist(this.a.x, this.a.y, x, y); if (!src || src.team === this.a.team) return; if (type === 'impact' && d < 7) this.scare(1, x, y); else if (type === 'shot' && d < Math.min(r, 55)) this.scare(d < 30 ? 0.8 : 0.4, src.x, src.y); }
  onHit(res, s) { super.onHit(res, s); this.scare(1, s ? s.x : this.a.x, s ? s.y : this.a.y); }
  onNearMiss(b, d) { super.onNearMiss(b, d); this.scare(1, b.x - b.dx * 20, b.y - b.dy * 20); }
  scare(k, x, y) { this.fear = Math.max(this.fear, k); this.fearT = this.g.time; const D = (this.dan = (this.dan || []).filter((q) => this.g.time - q.t < 9 && dist(q.x, q.y, x, y) > 5)); D.push({ x, y, t: this.g.time }); if (D.length > 4) D.shift(); }
  // de dónde puede venir el peligro: lo que ha oído y los enemigos a los que tiene a la vista
  threats() { const a = this.a, g = this.g, L = (this.dan || []).filter((q) => g.time - q.t < 9).map((q) => [q.x, q.y]); for (const h of g.hostiles) { if (L.length > 6) break; const o = h.a; if (!o.alive || o.downed || o.asleep || dist(o.x, o.y, a.x, a.y) > 55) continue; if ((h.state === 'combat' || dist(o.x, o.y, a.x, a.y) < 22) && g.world.los(o.x, o.y, 1.5, a.x, a.y, 1.1)) { L.push([o.x, o.y]); this.fear = Math.max(this.fear, 0.6); this.fearT = g.time; } } return L; }
  hidden(x, y, T, z = 0.75) { let n = 0; for (const [u, v] of T) if (!this.g.world.los(u, v, 1.5, x, y, z)) n++; return T.length ? n / T.length : 1; }
  think() {
    const a = this.a, g = this.g, t = g.time, W = g.world, P = this.lead, O = this.order; if (a.downed || this.state === 'wounded' || a.busy || a.veh || a.trans || O.type === 'mount' || O.type === 'dismount' || O.type === 'out' || (P && P.veh) || this.evadeT > t) { this.hide = null; this.esc = 0; super.think(); return; } this.esc = 1;
    // las huellas de quien lo lleva
    const T = this.trail, q = T[T.length - 1]; if (!q || dist(q[0], q[1], P.x, P.y) > STEP) { T.push([P.x, P.y]); if (T.length > 60) T.shift(); }
    const D = this.threats(), dP = dist(a.x, a.y, P.x, P.y); if (t - (this.fearT ?? -9) > 2.8) this.fear = Math.max(0, this.fear - 0.35);
    if (O.type === 'hold' || O.type === 'stay') { this.status = 'Esperando'; if (this.fear > 0.3) return this.shelter(D, a.x, a.y, 7, t); this.hide = null; const d = dist(a.x, a.y, O.x, O.y); if (d > 1 && (!this.path || this.repathT <= t)) { this.goto(O.x, O.y); this.repathT = t + 2; } else if (d <= 1) this.path = null; this.state = 'hold'; return; }
    // con tiros: a cubierto, si no se está quedando atrás
    if (this.fear > 0.3 && dP < 15) return this.shelter(D, P.x, P.y, 11, t); this.hide = null; this.run = this.fear > 0.3 || dP > 9; this.state = 'follow'; this.status = this.fear > 0.3 ? 'Corriendo hacia ti' : 'Contigo';
    // aparta: alguien del equipo le viene de frente o le apunta por encima
    { let v = null; for (const o of near(g, a.x, a.y, 2.2)) if (o !== a && o.alive && o.team === 0 && !o.downed && o.speed > 0.6 && dist(o.x, o.y, a.x, a.y) < 1.7 && Math.abs(angDiff(Math.atan2(a.y - o.y, a.x - o.x), Math.atan2(o.vy, o.vx))) < 0.8) v = o; const c = Math.cos(P.aim), s = Math.sin(P.aim), al = (a.x - P.x) * c + (a.y - P.y) * s, pe = -(a.x - P.x) * s + (a.y - P.y) * c, shot = al > 0.3 && al < 20 && Math.abs(pe) < 1 && (P.ads || t - (P.lastShot ?? -9) < 3);
      if ((v || shot) && t > (this.asT || 0)) { this.asT = t + 0.8; const m = v ? Math.atan2(v.vy, v.vx) : P.aim, X = v || P, sd = (-(a.x - X.x) * Math.sin(m) + (a.y - X.y) * Math.cos(m)) >= 0 ? 1 : -1; for (const [f, l] of [[sd, 1.5], [sd, 1], [-sd, 1.6], [0, 0]]) { const x = a.x - Math.sin(m) * l * f + (f ? 0 : Math.cos(m) * 1.6), y = a.y + Math.cos(m) * l * f + (f ? 0 : Math.sin(m) * 1.6), n = W.navCell(x, y), n0 = W.nearestNav(a.x, a.y, 1); if (W.nav[n] && n0 >= 0 && W.navLine(n0, n)) { this.path = [W.navXY(n)]; this.pi = 0; this.repathT = t + 1; return; } } } }
    if (this.path && this.repathT > t) return;
    // sitio: el punto de la huella que queda a su distancia; si el que lo lleva está parado, uno al lado, pegado a una pared y fuera de la puerta
    let L = 0, x = P.x, y = P.y, k = T.length - 1; for (; k >= 0 && L < GAP; k--) { const [u, v] = T[k], l = dist(x, y, u, v), q = l > 0.01 ? Math.min(1, (GAP - L) / l) : 1; L += l; x += (u - x) * q; y += (v - y) * q; } const still = P.speed < 0.4; if (!still) this.sit = null; if (still) { const S = this.sit && dist(this.sit.x, this.sit.y, P.x, P.y) < 6.5 && this.sit.px === Math.round(P.x) && this.sit.py === Math.round(P.y) ? this.sit : (this.sit = this.nook2(x, y, P)); if (S) [x, y] = [S.x, S.y]; }
    if (dP < 2 && !still) { this.path = null; this.repathT = t + 0.3; return; } if (dP > 14) [x, y] = [P.x, P.y]; if (dist(a.x, a.y, x, y) > (still ? 0.6 : 1.1)) { const far = dP > 14; if (!this.goto(x, y, far ? 120000 : 20000) && !far) this.goto(P.x, P.y, 60000); this.repathT = t + (far ? 2.5 : still ? 1.6 : 0.5); } else { this.path = null; this.repathT = t + 0.3; }
  }
  nook2(x0, y0, P) {
    const g = this.g, W = g.world, a = this.a; let b = null; const c0 = W.nearestNav(P.x, P.y, 2), D = g.doors; for (let i = 0; i < 26; i++) { const r = 1.2 + (i % 5) * 0.75, n0 = i * 2.4, x = x0 + Math.cos(n0) * r, y = y0 + Math.sin(n0) * r, n = W.navCell(x, y); if (!W.nav[n]) continue; const d = dist(x, y, P.x, P.y); if (d < 1.7 || d > 6 || (c0 >= 0 && !W.los(P.x, P.y, 0.7, x, y, 0.7))) continue; if (D.nearest && D.nearest(x, y, 1.35)) continue; if (g.squad.some((m) => m.a.alive && dist(m.a.x, m.a.y, x, y) < 1.1)) continue;
      const fr = Math.abs(angDiff(Math.atan2(y - P.y, x - P.x), P.aim)); let w = 0; for (let k = 0; k < 8; k++) { const q = W.idx(x + Math.cos(k * 0.785) * 0.65, y + Math.sin(k * 0.785) * 0.65); if (q < 0 || W.top[q] > 0.9 && !(W.hi[q] > W.lo[q] && W.lo[q] < 0.1)) w++; } const s = (fr < 0.8 ? 5 : fr < 1.4 ? 1.5 : 0) - Math.min(w, 4) * 0.7 + dist(x, y, a.x, a.y) * 0.35 + Math.abs(d - 3) * 0.3; if (!b || s < b.s) b = { x, y, s }; }
    if (b) { b.px = Math.round(P.x); b.py = Math.round(P.y); } return b;
  }
  // a cubierto: de los sitios de alrededor, el que tape de más gente, lo más cerca posible. Se queda hasta que deja de haber tiros
  shelter(D, cx, cy, R, t) {
    const a = this.a, W = this.g.world, H = this.hide; this.state = 'follow'; this.run = true; if (H && t < H.t && this.hidden(H.x, H.y, D) > 0.6 && dist(H.x, H.y, cx, cy) < R + 3) { this.status = 'A cubierto'; if (dist(a.x, a.y, H.x, H.y) < 0.6) this.path = null; else if (!this.path && this.repathT <= t) { this.goto(H.x, H.y); this.repathT = t + 0.8; } return; }
    if (t < (this.shT || 0)) return; this.shT = t + 0.7; let b = null; const at = this.hidden(a.x, a.y, D); const C = []; for (let i = 0; i < 44; i++) { const r = i ? 0.8 + (i / 44) * 8 : 0, n0 = i * 2.39996, x = a.x + Math.cos(n0) * r, y = a.y + Math.sin(n0) * r; if (dist(x, y, cx, cy) > R) continue; const n = W.navCell(x, y); if (W.nav[n]) C.push([x, y, r]); }
    for (const [x, y, r] of C) { const h = this.hidden(x, y, D); if (h <= 0) continue; let u = 0; for (const o of this.g.squad) if (o.a.alive && dist(o.a.x, o.a.y, x, y) < 1) u = 1; const s = -h * 9 + r * 0.55 + u * 3 + dist(x, y, cx, cy) * 0.12 + (W.indoor(x, y) ? -1 : 0); if (!b || s < b.s) b = { x, y, s, h }; }
    if (b && (b.h > at + 0.05 || at < 0.99)) { this.hide = { x: b.x, y: b.y, t: t + 6 }; this.goto(b.x, b.y); this.repathT = t + 1; this.status = 'A cubierto'; } else { this.path = null; this.hide = { x: a.x, y: a.y, t: t + 1.5 }; }
  }
  act(dt) {
    const a = this.a, g = this.g, P = this.lead; if (!this.esc || a.busy || a.veh || a.trans || a.downed || this.state === 'wounded') { super.act(dt); return; }
    { const med = g.actors.find((o) => o.alive && o !== a && o.act && o.act.type === 'aid' && o.act.target === a); if (med) { a.move(dt, 0, 0, 10, 14); a.crouch = true; return; } }
    const d = dist(a.x, a.y, P.x, P.y), sp = this.run ? 4.5 : clamp((P.speed > 0.4 ? P.speed : 1.6) * (1 + clamp((d - GAP) / 4, 0, 0.8)), 1.3, 4.6), face = this.followPath(dt, sp); a.low = true; a.ads = a.blind = false;
    const quiet = this.fear > 0.3, D = quiet && this.dan && this.dan.length ? this.dan[this.dan.length - 1] : null; this.aimTurn(dt, face !== null ? face : D ? Math.atan2(a.y - D.y, a.x - D.x) : Math.atan2(P.y - a.y, P.x - a.x) + Math.sin(g.time * 0.5 + a.id) * 0.5, quiet);
    a.crouch = quiet ? face === null || dist(a.x, a.y, this.hide ? this.hide.x : a.x, this.hide ? this.hide.y : a.y) < 1.2 : face === null ? P.crouch || g.time - (this.fearT ?? -99) < 6 : P.crouch; if (a.crouch && face !== null && P.crouch && !quiet) a.sprint = false;
  }
}
