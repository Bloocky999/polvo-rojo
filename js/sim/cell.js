// Táctica de una célula, por encima de cada hombre: quién fija y quién se mueve, cuándo rodear, cuándo romper el contacto y volver a
// aparecer por otro lado, y dónde esperar escondidos. Se decide dos veces por segundo con lo que la célula sabe, nunca con lo que no ha
// visto. La usan la milicia y la tropa propia que no es Falcon; la guerrilla (golpear y desaparecer) es solo de la milicia.
//   fuego y movimiento: las ametralladoras (PKM, RPK) clavan al enemigo con ráfagas largas sobre donde lo vieron, y solo entonces rodean dos
//   maniobra (sq.mv): los que rodean van por donde no se les ve (sneak) mientras la base tira; al llegar tiran de costado, y si el enemigo
//   sigue clavado se le echan encima de uno en uno, cubriéndose. Si él se mueve de allí, se deja y se vuelve a empezar
//   romper el contacto: con bajas, en inferioridad o contra un blindado, uno cubre y el resto se va por donde no se les ve
//   hostigar: al rato vuelven dos o tres por otro ángulo, tiran un poco y desaparecen
//   esperar: si oyen el combate y no lo ven, no van corriendo: se apostan mirando a por donde vendrá el enemigo
import { angDiff, dist, clamp, srnd as rnd, S as RG } from '../core/util.js';
import { cover, sneak } from './drill.js';
const GAP = { recluta: 26, veterano: 15, elite: 9 };
const CALM = { idle: 1, patrol: 1, suspicious: 1, investigate: 1 }, BUSY = { wounded: 1, flee: 1, assist: 1, withdraw: 1 };
const free = (m) => m.a.alive && !m.a.downed && !m.a.asleep && !m.a.mount && !m.a.veh && !m.a.trans && !m.a.mort && !m.brg && !BUSY[m.state] && !m.rpgShot && !(m.hideT && m.g.time < m.hideT);
const mobile = (sq) => sq.members.some((m) => m.cmd || m.sp.st === 'patrol' || m.sp.route);
// lo último y mejor que sabe la célula del enemigo
function contact(sq, t) { let k = null; for (const m of sq.members) { const q = m.know; if (!m.a.alive || !q || t - q.t > 40) continue; if (!k || q.t + (q.seen ? 3 : 0) > k.t + (k.seen ? 3 : 0)) k = q; } return k; }
function known(sq) { const s = new Set(); for (const m of sq.members) if (m.a.alive) for (const [T, d] of m.dets) if (d > 0.5 && T.alive && !T.downed) s.add(T); return s; }

export function cellThink(sq) {
  const g = sq.g, t = g.time, al = sq.members.filter((m) => m.a.alive && !m.a.downed && !m.a.asleep); if (!al.length) return; const k = contact(sq, t), militia = al[0].a.team === 1;
  if (sq.phase === 'hide') { hiding(sq, al, k, t); return; } if (!sq.engaged || !k) { sq.fight0 = 0; if (k && militia) stakeOut(sq, al, k, t); return; }
  if (!sq.fight0 || t - k.t > 25) { sq.fight0 = t; sq.n1 = al.length; }
  const L = al.filter(free); if (!L.length) return;
  // ---- base de fuego: las armas pesadas; si no hay y son bastantes, el que mejor tiro tenga
  const heavy = L.filter((m) => m.heavyW), V = sq.mv, W = g.world, tiro = (m) => m.visible || W.los(m.a.x, m.a.y, 1.45, m.a.x + (k.x - m.a.x) * 0.92, m.a.y + (k.y - m.a.y) * 0.92, 1.2); let base = heavy; if (!base.length && L.length >= 3) { const q = L.filter((m) => m.role !== 'dm' && !m.path && !(V && V.who.includes(m))).sort((p, r) => (r.visible ? 1 : 0) - (p.visible ? 1 : 0) || (r.sup || 0) - (p.sup || 0) || dist(p.a.x, p.a.y, k.x, k.y) - dist(r.a.x, r.a.y, k.x, k.y)); const b = q.slice(0, 3).find(tiro) || q[0]; base = b ? [b] : []; } sq.base = base; for (const m of al) { m.sup = base.includes(m) ? 1 : 0; m.supL = m.sup ? tiro(m) : false; if (m.supL || m.path) m.noL = t; }
  // quien tiene que fijar y no ve el sitio busca desde dónde tirarle
  for (const m of base) if (militia && !m.supL && !m.path && !m.a.busy && m.a.gun.reload < 0 && t - (m.noL ?? t) > 2.5 && t - k.t < 15) { m.noL = t + 4; const d = dist(m.a.x, m.a.y, k.x, k.y), c = flankSpot(m, k, Math.atan2(m.a.y - k.y, m.a.x - k.x), Math.max(14, d * 0.7), Math.max(22, d * 1.1), []); if (c && m.goto(c.x, c.y)) { if (m.state === 'alert') { const p = m.path; m.know = m.know || { x: k.x, y: k.y, t: k.t, seen: false, conf: 0.4 }; m.enterCombat(); m.path = p; } m.state = 'reposition'; m.stateT = 0; m.coverLow = c.low; m.way = t + 9; } }
  const pinned = base.some((m) => t - (m.supT ?? -99) < 2.5 || t - m.a.lastShot < 1.5), S = known(sq), arm = [...S].some((T) => T.veh && T.veh.def.body.armor), at = al.some((m) => m.role === 'rpg' && m.a.guns.some((q) => q.w.rocket && q.mag + q.chamber + q.mags.length > 0));
  // ---- con el enemigo localizado, nadie espera a pecho descubierto donde él le ve
  if (militia && t - k.t < 10) for (const m of L) if (m.state === 'alert' && !m.path && !m.visible && t - (m.exT ?? -99) > 4 && dist(m.a.x, m.a.y, k.x, k.y) < 80 && W.losHard(k.x, k.y, 1.5, m.a.x, m.a.y, 0.8)) { m.exT = t; const c = m.findCover(k, 'hold', 12); if (c && dist(c.x, c.y, m.a.x, m.a.y) > 1 && m.goto(c.x, c.y)) { const p = m.path; m.know = m.know || { x: k.x, y: k.y, t: k.t, seen: false, conf: 0.4 }; m.enterCombat(); m.path = p; m.state = 'reposition'; m.coverLow = c.low; } }
  // ---- quien oye el combate de los suyos desde donde no lo ve se acerca a un sitio con tiro, de uno en uno y la ametralladora primero
  if (t - k.t < 10 && t - (sq.joinT ?? -99) > 5) { const m = al.filter((q) => free(q) && q.state === 'alert' && !q.path && !q.visible && !q.post && dist(q.a.x, q.a.y, k.x, k.y) < 85).sort((p, q) => (q.heavyW ? 1 : 0) - (p.heavyW ? 1 : 0))[0]; if (m) { sq.joinT = t; const D = dist(m.a.x, m.a.y, k.x, k.y), c = flankSpot(m, k, Math.atan2(m.a.y - k.y, m.a.x - k.x), Math.max(12, Math.min(26, D * 0.5)), clamp(D, 24, 55), []); if (c && m.goto(c.x, c.y, 60000)) { const p = m.path; m.know = m.know && t - m.know.t < 10 ? m.know : { x: k.x, y: k.y, t: k.t, seen: false, conf: 0.4 }; m.set('combat'); m.path = p; m.state = 'reposition'; m.cRole = m.heavyW ? 'base' : 'hold'; m.coverLow = c.low; m.way = t + 14; } } }
  // ---- les tiran de más lejos de lo que ellos alcanzan: según lo que tengan delante, contestan las armas largas mientras el resto se tapa,
  // acortan distancia a saltos de cobertura, o se van
  if (militia && g.terr && far(sq, al, L, k, t, { arm, at, base })) return;
  // ---- romper el contacto
  const lost = sq.n1 - al.length, long = t - sq.fight0, supp = L.reduce((s, m) => s + m.a.supp, 0) / L.length, out = S.size > L.length + 1;
  if (militia && (sq.brk || 0) < 3 && t - (sq.brkT ?? -99) > 45 && long > 6 && ((lost >= Math.max(1, Math.ceil(sq.n1 * 0.4)) && S.size * 2 >= al.length) || (lost && S.size >= al.length) || (arm && !at && long > 8) || (out && long > 12) || (long > 75 && S.size * 2 >= al.length) || (supp > 0.6 && long > 24 && !sq.mv) || (mobile(sq) && long > 38 + (sq.n1 * 7) % 20))) { breakOff(sq, al, L, k, t); return; }
  // ---- rodear: solo con el enemigo clavado, y dos juntos por el mismo lado
  if (!sq.stillK || dist(sq.stillK.x, sq.stillK.y, k.x, k.y) > 7) sq.stillK = { x: k.x, y: k.y, t };
  if (V) { push(sq, al, L, k, t, S); return; }
  const men = L.filter((m) => !base.includes(m) && m.role !== 'dm' && (m.role !== 'leader' || L.length < 4) && !m.mg && t > (m.runT || 0) + 2 && t > (m.covT || 0) && m.a.supp < 0.68 && m.a.gun.reload < 0 && dist(m.a.x, m.a.y, k.x, k.y) > 9);
  if (t - k.t < 20 && t - sq.stillK.t > (g.diff === 'recluta' ? 6 : 3) && base.length && (pinned || t - sq.stillK.t > 11) && t - (sq.flankT ?? -99) > (GAP[g.diff] || 15) && men.length && L.length >= (heavy.length ? 2 : 3) && !arm) flank(sq, men, base, k, t);
}
// sitio desde el que se tira de costado, al que se llega sin cruzar por delante
function flankSpot(m, k, ang, r0, r1, list) {
  const W = m.g.world, a = m.a; let b = null; for (let i = 0; i < 26; i++) {
    const an = ang + rnd(-0.45, 0.45), r = rnd(r0, r1), n = W.nearestNav(k.x + Math.cos(an) * r, k.y + Math.sin(an) * r, 4); if (n < 0) continue; const [x, y] = W.navXY(n), d0 = dist(a.x, a.y, x, y); if (d0 < 6 || d0 > 75 || list.some((q) => dist(q[0], q[1], x, y) < 3)) continue;
    if (!W.losHard(x, y, 1.5, k.x, k.y, 1.3)) continue; let ex = 0; for (const f of [0.25, 0.5, 0.75]) if (W.losHard(k.x, k.y, 1.5, a.x + (x - a.x) * f, a.y + (y - a.y) * f, 1.2)) ex++;
    const low = !W.losHard(k.x, k.y, 1.5, x, y, 0.75), s = (low ? 3 : 0) + (W.indoor(x, y) ? 1 : 0) - ex * 2.4 - d0 * 0.05; if (!b || s > b.s) b = { x, y, s, low }; } return b;
}
const FAR = 100;
function far(sq, al, L, k, t, o) {
  const cx = al.reduce((q, m) => q + m.a.x, 0) / al.length, cy = al.reduce((q, m) => q + m.a.y, 0) / al.length, D = dist(cx, cy, k.x, k.y); if (D < FAR) { sq.far0 = 0; return false; } if (!sq.far0 || t - (sq.farK || 0) > 30) sq.far0 = t; sq.farK = t;
  const g = sq.g, long = al.filter((m) => m.reach >= D - 6), W = k.who, big = !!(o.arm || (W && W.mount && W.mount.w && W.mount.w.loud >= 260)), lost = sq.n1 - al.length, supp = al.reduce((s, m) => s + m.a.supp, 0) / al.length, el = t - sq.far0, need = g.diff === 'elite' ? 3 : g.diff === 'recluta' ? 6 : 4, keep = !mobile(sq);
  // cada uno que no llega, tapado del todo: no asoma para nada
  for (const m of L) if (!long.includes(m) && !m.path && !m.coverLow && t - (m.farC ?? -99) > 6) { m.farC = t; const c = m.findCover(k, 'hold', 14); if (c && dist(c.x, c.y, m.a.x, m.a.y) > 1.2 && m.goto(c.x, c.y)) { m.state = 'reposition'; m.stateT = 0; } }
  const plan = big && !o.at ? 'ir' : lost && !long.length ? 'ir' : supp > 0.55 && el > 10 ? 'ir' : keep || al.length < need || al.length < sq.n1 * 0.7 || (big && D > 150) ? 'aguantar' : 'acercarse'; sq.farPlan = plan;
  if (plan === 'ir' && !keep && el > 4 && (sq.brk || 0) < 3 && t - (sq.brkT ?? -99) > 40) { breakOff(sq, al, L, k, t); return true; }
  if (plan === 'acercarse' && t - k.t < 30 && el > 5 && t - (sq.farT ?? -99) > 5) { sq.farT = t; advance(sq, L.filter((m) => !m.path && m.a.supp < 0.45 && !(long.includes(m) && (m.visible || o.base.includes(m)))), k); } return true;
}
// un salto adelante para dos: 15–38 m más cerca, acabando donde desde allí no se les vea agachados y cruzando lo menos posible al descubierto
function advance(sq, men, k) {
  const W = sq.g.world, P = []; let n = 0; for (const m of men.sort((p, q) => dist(q.a.x, q.a.y, k.x, k.y) - dist(p.a.x, p.a.y, k.x, k.y))) { if (n >= 2) break; const a = m.a, d0 = dist(a.x, a.y, k.x, k.y), a0 = Math.atan2(k.y - a.y, k.x - a.x); let b = null;
    for (let i = 0; i < 24; i++) { const an = a0 + rnd(-0.95, 0.95), r = rnd(14, 38), q = W.nearestNav(a.x + Math.cos(an) * r, a.y + Math.sin(an) * r, 4); if (q < 0) continue; const [x, y] = W.navXY(q), d1 = dist(x, y, k.x, k.y); if (d1 > d0 - 7 || P.some((p) => dist(p[0], p[1], x, y) < 3)) continue; if (W.losHard(k.x, k.y, 1.5, x, y, 0.8)) continue; let ex = 0; for (const f of [0.3, 0.6]) if (W.losHard(k.x, k.y, 1.5, a.x + (x - a.x) * f, a.y + (y - a.y) * f, 1.2)) ex++; const s = (d0 - d1) * 0.06 - ex * 1.5; if (!b || s > b.s) b = { x, y, s }; }
    if (b && m.goto(b.x, b.y, 60000)) { P.push([b.x, b.y]); m.state = 'reposition'; m.stateT = 0; m.coverLow = true; m.way = sq.g.time + 14; n++; } } if (n) { sq.supUntil = sq.g.time + 6; const l = sq.leader && sq.leader.a.alive ? sq.leader : men[0]; l.say('move', 0.8); } return n;
}
function flank(sq, men, base, k, t) {
  const B = base[0].a, back = Math.atan2(B.y - k.y, B.x - k.x), n = clamp(Math.floor((men.length + 1) / 2), 1, 3), near = men.sort((p, q) => dist(p.a.x, p.a.y, k.x, k.y) - dist(q.a.x, q.a.y, k.x, k.y)).slice(0, n), h = near[0].a, sd = Math.sign(angDiff(Math.atan2(h.y - k.y, h.x - k.x), back)) || (RG.next() < 0.5 ? 1 : -1), D = dist(h.x, h.y, k.x, k.y); let best = null; sq.flankT = t;
  for (const s of [sd, -sd]) { const P = [], C = []; let q = s === sd ? 1.5 : 0; for (const m of near) { const c = flankSpot(m, k, back + s * 1.5, clamp(D * 0.42, 8, 24), clamp(D * 0.85, 14, 42), P); if (!c) continue; P.push([c.x, c.y]); C.push([m, c]); q += c.s + 3; } if (C.length && (!best || q > best.q)) best = { q, C }; }
  if (!best) return; const who = []; for (const [m, c] of best.C) { if (!sneak(m, c.x, c.y, k)) continue; if (!m.know || t - m.know.t > 5) m.know = { x: k.x, y: k.y, t: k.t, seen: false, conf: 0.5 }; m.cRole = 'flank'; m.coverLow = c.low; m.post = null; m.state = 'reposition'; m.stateT = 0; m.way = t + 28; m.goal = [c.x, c.y]; who.push(m); }
  if (!who.length) return; sq.mv = { who, st: 'go', t0: t, t, x: k.x, y: k.y, n: 0 }; sq.nFl = (sq.nFl || 0) + 1; sq.supUntil = t + 6; const l = sq.leader && sq.leader.a.alive ? sq.leader : who[0]; l.voiceT = Math.min(l.voiceT, 0); l.say('flank', 1); if (!l.visible) l.a.gesture('smove');
}
// la maniobra en marcha
function push(sq, al, L, k, t, S) {
  const g = sq.g, V = sq.mv, W = V.who.filter((m) => L.includes(m) && m.cRole === 'flank'), end = () => { for (const m of V.who) if (m.cRole === 'flank') m.cRole = 'hold'; sq.mv = null; sq.flankT = t; };
  if (!W.length || t - V.t0 > 55 || t - k.t > 25 || dist(k.x, k.y, V.x, V.y) > (V.st === 'go' ? 16 : 12)) { end(); return; }
  if (V.st === 'go') { sq.supUntil = Math.max(sq.supUntil || 0, t + 1.2); for (const m of W) if (!m.path && dist(m.a.x, m.a.y, ...m.goal) > 5 && t - (m.goT ?? -9) > 2) { m.goT = t; if (sneak(m, m.goal[0], m.goal[1], k)) { m.state = 'reposition'; m.stateT = 0; } } if (!W.every((m) => !m.path) && t - V.t0 < 28) return; if (!W.some((m) => dist(m.a.x, m.a.y, ...m.goal) < 8)) { end(); return; } V.st = 'set'; V.t = t; V.hold = rnd(3.5, 6.5); W[0].voiceT = Math.min(W[0].voiceT, 0); W[0].say('flank_set', 0.9); for (const m of W) { m.repoT = Math.max(m.repoT, V.hold + 1); if (!m.visible) { m.know = { x: k.x, y: k.y, t: k.t, seen: false, conf: 0.5 }; m.covT = t + 3; } } return; }
  // de costado y sin que conteste: se le echan encima, uno cada vez y el otro cubriendo
  if (V.st === 'set') { if (t - V.t < V.hold) return; if (g.diff === 'recluta' || S.size > al.length || W.some((m) => m.a.supp > 0.45)) { end(); return; } V.st = 'rush'; V.t = -99; }
  if (W.some((m) => m.path)) return; if (V.n >= W.length * 2 || t - V.t < 1.5) { if (V.n >= W.length * 2) end(); return; } const m = W[V.n % W.length], d = dist(m.a.x, m.a.y, k.x, k.y); V.n++; if (d < 10 || m.a.supp > 0.4 || m.a.gun.reload >= 0) return;
  const c = flankSpot(m, k, Math.atan2(m.a.y - k.y, m.a.x - k.x), Math.max(7, d * 0.45), Math.max(9, d * 0.72), W.filter((q) => q !== m).map((q) => [q.a.x, q.a.y])); if (!c || !m.goto(c.x, c.y)) return; m.state = 'reposition'; m.stateT = 0; m.coverLow = c.low; m.way = t + 10; V.t = t; if (V.n === 1) { m.voiceT = 0; m.say('attack', 1); } if (!cover(m, 4, 'm')) sq.supUntil = t + 4;
}
// los refuerzos no llegan por detrás de los que ya pelean: entran por otro lado, a unos 70–90°
export function pincer(m, k, x, y) {
  const c = m.squad.qrfFor; if (!c) return [x, y]; const L = c.members.filter((q) => q.a.alive && !q.a.downed); if (!L.length) return [x, y]; const a0 = Math.atan2(L.reduce((s, q) => s + q.a.y, 0) / L.length - k.y, L.reduce((s, q) => s + q.a.x, 0) / L.length - k.x), r = dist(x, y, k.x, k.y), an = Math.atan2(y - k.y, x - k.x), d = angDiff(an, a0); if (Math.abs(d) > 0.9) return [x, y];
  const W = m.g.world, sd = m.squad.qrfS || (m.squad.qrfS = Math.sign(d) || 1); for (const s of [sd, -sd]) { const q = a0 + s * 1.4, n = W.nearestNav(k.x + Math.cos(q) * r, k.y + Math.sin(q) * r, 6); if (n >= 0) return W.navXY(n); } return [x, y];
}
// media célula caída, o el jefe: los que quedan se van juntos y se esconden
export function retreat(sq) { const t = sq.g.time, al = sq.members.filter((m) => m.a.alive && !m.a.downed && !m.a.asleep), k = contact(sq, t), L = al.filter(free); if (!k || !L.length || al[0].a.team !== 1) return false; if (sq.phase !== 'hide') breakOff(sq, al, L, k, t); return true; }
// se van por parejas: uno cubre unos segundos, los demás desaparecen, y luego se va él
function breakOff(sq, al, L, k, t) {
  const g = sq.g, cov = L.find((m) => m.heavyW) || L.slice().sort((p, q) => dist(q.a.x, q.a.y, k.x, k.y) - dist(p.a.x, p.a.y, k.x, k.y))[0], rest = L.filter((m) => m !== cov); sq.brk = (sq.brk || 0) + 1; sq.brkT = t; sq.mv = null; sq.supUntil = t + 6; sq.phase = 'hide'; sq.hideT = t; sq.lastK = { x: k.x, y: k.y, t: k.t }; sq.ambush = false; const s = sq.leader && sq.leader.a.alive && !sq.leader.a.downed ? sq.leader : cov; s.voiceT = 0; s.say('retreat', 1); if (!s.visible) s.a.gesture('srally');
  // punto de reunión: a cubierto de la vista, lejos y hacia los suyos
  const cx = al.reduce((q, m) => q + m.a.x, 0) / al.length, cy = al.reduce((q, m) => q + m.a.y, 0) / al.length, W = g.world, aw = Math.atan2(cy - k.y, cx - k.x), hx = cov.home.x - cx, hy = cov.home.y - cy, keep = !mobile(sq); let b = null;
  for (let i = 0; i < 40; i++) { const an = aw + rnd(-1.1, 1.1), r = keep ? rnd(12, 28) : rnd(28, 62), n = W.nearestNav(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 6); if (n < 0) continue; const [x, y] = W.navXY(n); if (W.losHard(k.x, k.y, 1.5, x, y, 1.2)) continue; const q = (W.indoor(x, y) ? 2.5 : 0) - Math.abs(angDiff(an, aw)) + (keep ? -dist(x, y, cov.home.x, cov.home.y) * 0.05 : (hx * Math.cos(an) + hy * Math.sin(an)) * 0.01); if (!b || q > b.q) b = { x, y, q }; }
  sq.rally = b || { x: cx + Math.cos(aw) * 30, y: cy + Math.sin(aw) * 30 }; const go = (m, i) => { if (!free(m)) return; const n = W.nearestNav(sq.rally.x + Math.cos(i * 2.4) * (2 + i * 0.7), sq.rally.y + Math.sin(i * 2.4) * (2 + i * 0.7), 6), p = n >= 0 ? W.navXY(n) : [sq.rally.x, sq.rally.y]; m.set('withdraw'); m.burst = 0; m.goto(p[0], p[1], 60000); m.home = { x: p[0], y: p[1], dir: Math.atan2(k.y - p[1], k.x - p[0]) }; m.morale = Math.max(m.morale, 0.55); };
  rest.forEach((m, i) => g.later(0.3 + i * rnd(0.3, 0.8), () => go(m, i + 1))); g.later(rnd(4.5, 7), () => go(cov, 0)); for (const m of al) if (m.a.downed) m.rescuer = null;
}
// escondidos: se apuestan hacia por donde vendrían a buscarles; si nadie viene, vuelven a hostigar por otro lado
function hiding(sq, al, k, t) {
  const g = sq.g, el = t - sq.hideT, L = al.filter(free), K = k && t - k.t < 12 ? k : sq.lastK; if (k && k.seen && t - k.t < 1.5 && el > 9 && L.some((m) => m.visible)) { sq.phase = ''; sq.fight0 = t; sq.n1 = al.length; sq.engaged = true; return; }
  if (el > 9 && !sq.lay) { sq.lay = 1; sq.engaged = false; lay(sq, L, K, t); } if (sq.way0 && t - sq.way0 > 28) { sq.phase = ''; sq.way0 = 0; return; }
  if (!sq.way0 && el > 26 + (sq.brk || 1) * 6 && L.length >= 2 && !L.some((m) => m.visible)) { sq.lay = 0; if (!mobile(sq) || (sq.brk || 0) > 2) { sq.phase = ''; sq.engaged = false; sq.ambush = false; return; } harass(sq, L, K, t); }
}
function harass(sq, L, k, t) {
  const cx = sq.rally.x, cy = sq.rally.y, a0 = Math.atan2(cy - k.y, cx - k.x), sd = RG.next() < 0.5 ? 1 : -1, who = L.filter((m) => m.role !== 'leader').slice(0, 3), P = []; let n = 0; sq.ambush = false; for (const s of [sd, -sd]) { for (const m of who.length ? who : L) { const c = flankSpot(m, k, a0 + s * 1.15, 26, 52, P); if (!c || !m.goto(c.x, c.y, 60000)) continue; P.push([c.x, c.y]); if (!m.know) m.know = { x: k.x, y: k.y, t, seen: false, conf: 0.3 }; const p = m.path; m.set('combat'); m.path = p; m.state = 'reposition'; m.stateT = 0; m.cRole = m.heavyW ? 'base' : 'flank'; m.coverLow = c.low; m.way = t + 18; n++; } if (n) break; } sq.way0 = t; sq.fight0 = t; sq.n1 = L.length; if (!n) { sq.phase = ''; sq.engaged = false; }
}
// con el combate cerca pero sin verlo: cada uno a un sitio tapado desde el que se domina el camino por el que vendrán
function stakeOut(sq, al, k, t) { if (sq.layT && t - sq.layT < 40) return; if (t - k.t > 15 || !al.some((m) => m.state === 'alert')) return; const L = al.filter((m) => free(m) && m.state === 'alert' && !m.cmd), c = L[0]; if (L.length < 2 || !c || dist(c.a.x, c.a.y, k.x, k.y) < 22 || dist(c.a.x, c.a.y, k.x, k.y) > 130) return; lay(sq, L, k, t); }
function lay(sq, L, k, t) {
  if (!L.length || !k) return; const g = sq.g, W = g.world, cx = L.reduce((q, m) => q + m.a.x, 0) / L.length, cy = L.reduce((q, m) => q + m.a.y, 0) / L.length, D = dist(cx, cy, k.x, k.y); if (D < 6) return; sq.layT = t;
  // el sitio donde caerán: en el camino de ellos hacia aquí, a unos 18–22 m
  const R = g.terr || D < 90 ? W.findPath(k.x, k.y, cx, cy, 30000) : null; let kx = cx + (k.x - cx) / D * Math.min(20, D * 0.6), ky = cy + (k.y - cy) / D * Math.min(20, D * 0.6); if (R && R.length) for (const [x, y] of R) if (dist(x, y, cx, cy) < 21) { kx = x; ky = y; break; } sq.kill = { x: kx, y: ky }; const P = [];
  for (const m of L) { let b = null; for (let i = 0; i < 34; i++) { const an = rnd(0, 6.283), r = rnd(1.5, 15), n = W.nearestNav(m.a.x + Math.cos(an) * r, m.a.y + Math.sin(an) * r, 3); if (n < 0) continue; const [x, y] = W.navXY(n), dk = dist(x, y, kx, ky); if (dk < 7 || dk > 38 || P.some((q) => dist(q[0], q[1], x, y) < 3.5)) continue; const s = (W.losHard(x, y, 1.5, kx, ky, 1.2) ? 3 : 0) + (W.losHard(kx, ky, 1.5, x, y, 0.75) ? 0 : 2.5) + (W.indoor(x, y) ? 1.6 : 0) + (W.losHard(k.x, k.y, 1.5, x, y, 1.4) ? -1.5 : 0) - r * 0.05; if (!b || s > b.s) b = { x, y, s, low: !W.losHard(kx, ky, 1.5, x, y, 0.75) }; }
    if (!b) continue; P.push([b.x, b.y]); m.post = { x: b.x, y: b.y, t: t + rnd(70, 110) }; m.set('alert'); m.alertT = rnd(60, 95); m.alertGoal = null; m.defend = { x: kx, y: ky }; m.stateT = 1.1; m.coverLow = b.low; m.goto(b.x, b.y); }
  if (P.length) { sq.ambush = true; sq.ambushT = t; sq.engaged = false; const l = sq.leader && sq.leader.a.alive ? sq.leader : L[0]; l.say('ambush_wait', 0.8); }
}
export { contact };
