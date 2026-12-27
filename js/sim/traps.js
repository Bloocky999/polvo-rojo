// Bombas trampa en la carretera: una carga enterrada, un cable hasta un sitio con buena vista y un miliciano esperando a que paséis. No salta al
// pisarla: la hace saltar él, así que tiene que veros, y a un vehículo rápido se le puede escapar por poco. Se nota la tierra removida, y de
// cerca el cable, que se puede cortar en cualquier punto. Sin él, o sin quien lo sujeta, no explota. La bomba es una mina más (mines.js) con
// cable: m.w = [x, y].
// Cable trampa (m.tw): cruza la carretera de lado a lado, tenso, a un palmo del suelo, y la carga está en la cuneta, junto a uno de los piquetes. Aquí no hay
// que esperar a nadie: quien lo empuja con el pie o con el coche tira del seguro. Se ve mejor que el otro, pero yendo deprisa no. Una vez descubierto se
// puede cortar, rodear o pasar por encima andando despacio (Alt) o agachado. En Karzhán salen en carreteras que no son nuestras, por delante de quien viaja; Zeus puede ponerlas donde quiera.
import { dist, clamp, S as RG, srnd as rnd } from '../core/util.js';
const ID = 96000, MAX = 2, LATE = { recluta: 0.42, veterano: 0.26, elite: 0.14 };
export const onWire = (m, x, y) => { const [tx, ty] = m.w, dx = tx - m.x, dy = ty - m.y, u = clamp(((x - m.x) * dx + (y - m.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return [m.x + dx * u, m.y + dy * u]; };
export class Traps {
  constructor(g) { this.g = g; g.traps = this; this.L = []; this.pre = 'cable'; this.t = 0; this.pt = 40; this.n = 0; this.last = -1e9; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  // terreno que hace falta cargar antes de que llegue nadie, para colocar al que espera
  focus() { return this.L.filter((T) => !T.m && !T.over && this.g.lib && this.g.lib.near(T.x, T.y) < 330).map((T) => [T.x, T.y, 82]); }
  // busca quién ve el sitio desde fuera de la carretera, a cubierto si puede
  spot(x, y, far = 120) {
    const g = this.g, W = g.world, H = g.humans.filter((h) => h.alive && !h.gone); let b = null; for (let k = 0; k < 90; k++) { const a = k * 2.4, r = 38 + (k % 9) * 4.5, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (!W.loadedAt(X, Y)) continue; const c = W.nearestNav(X, Y, 2); if (c < 0) continue; const p = W.navXY(c); if (g.terr && g.terr.road(p[0], p[1]).d < 9) continue; if (!W.los(p[0], p[1], 1.05, x, y, 0.9) || H.some((h) => dist(h.x, h.y, p[0], p[1]) < far)) continue; let cov = 0; const d = Math.atan2(y - p[1], x - p[0]); for (const s of [-0.5, 0, 0.5]) for (const e of [0.7, 1.2]) { const i = W.idx(p[0] + Math.cos(d + s) * e, p[1] + Math.sin(d + s) * e); if (i >= 0 && W.top[i] > 0.35 && W.top[i] < 1.1) cov++; } const q = cov * 2 - Math.abs(r - 52) * 0.06 + RG.next(); if (!b || q > b.q) b = { q, p }; }
    return b && b.p;
  }
  // la coloca: carga, cable y gente
  lay(x, y, tx, ty, max = 9) {
    const g = this.g, m = { id: ID + ++this.n, x: +x.toFixed(2), y: +y.toFixed(2), st: 0, w: [+tx.toFixed(2), +ty.toFixed(2)] }; g.mines.extra.push(m); g.mines.send(m); const dir = Math.atan2(y - ty, x - tx), sq = 'Emboscada ' + this.n, T = { m, x, y, tx, ty, men: [], t: 0 };
    const n = Math.min(max, g.diff === 'recluta' ? 1 : g.diff === 'elite' ? 3 : 2); for (let i = 0; i < n; i++) { const c = i ? g.world.nearestNav(tx + rnd(-7, 7), ty + rnd(-7, 7), 4) : -1, p = c >= 0 ? g.world.navXY(c) : [tx, ty], ai = g.spawnHostile({ sq, x: p[0], y: p[1], dir, wpn: i === 1 ? 'rpk' : 'akm', st: 'idle', crouch: 1, role: i ? undefined : 'leader' }); if (!ai) continue; ai.sec = 0; ai.post = -1; T.men.push(ai); } T.man = T.men[0]; if (!T.man) { m.st = 2; g.mines.send(m); return null; } this.L.push(T); return T;
  }
  // de lado a lado: desde el centro, hasta dónde llega cada extremo sin chocar con nada
  span(x, y, nx, ny, max) { const W = this.g.world, go = (s) => { let r = 0; for (let q = 0.25; q <= max; q += 0.25) { const i = W.idx(x + nx * q * s, y + ny * q * s); if (i < 0 || W.block[i] || W.top[i] > 0.3) break; r = q; } return r; }; return [go(1), go(-1)]; }
  // Zeus, o donde no hay carretera: cruza por lo más estrecho
  across(x, y) { const R = this.g.terr && this.g.terr.road ? this.g.terr.road(x, y) : null; if (R && R.seg && R.d < 1.5) { const s = R.seg, dx = s.bx - s.ax, dy = s.by - s.ay, l = Math.hypot(dx, dy) || 1, u = ((x - s.ax) * dx + (y - s.ay) * dy) / (l * l); return { x: s.ax + dx * u, y: s.ay + dy * u, nx: -dy / l, ny: dx / l, hw: s.hw + 0.7 }; } let b = null; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 8, nx = Math.cos(a), ny = Math.sin(a), [p, q] = this.span(x, y, nx, ny, 5); if (p + q > 1.4 && (!b || p + q < b.s - 0.3)) b = { x, y, nx, ny, hw: 5, s: p + q }; } return b; }
  // men: gente escondida para rematar; puede no haber nadie
  string(x, y, nx, ny, hw, men = 0) {
    const g = this.g, [p, q] = this.span(x, y, nx, ny, hw); if (p + q < 1.2) return null; const s = RG.next() < 0.5 ? 1 : -1, a = s > 0 ? p : q, b = s > 0 ? q : p, m = { id: ID + ++this.n, x: +(x + nx * s * a).toFixed(2), y: +(y + ny * s * a).toFixed(2), st: 0, w: [+(x - nx * s * b).toFixed(2), +(y - ny * s * b).toFixed(2)], tw: 1 }; g.mines.extra.push(m); g.mines.send(m); const T = { m, x, y, men: [], t: 0, tw: 1, at: new Map() }; this.L.push(T);
    if (men) { const c = this.spot(x, y); if (c) for (let i = 0; i < men; i++) { const n = i ? g.world.nearestNav(c[0] + rnd(-6, 6), c[1] + rnd(-6, 6), 4) : -1, z = n >= 0 ? g.world.navXY(n) : c, ai = g.spawnHostile({ sq: 'Emboscada ' + this.n, x: z[0], y: z[1], dir: Math.atan2(y - c[1], x - c[0]), wpn: i === 1 ? 'rpk' : 'akm', st: 'idle', crouch: 1, role: i ? undefined : 'leader' }); if (ai) { ai.sec = 0; ai.post = -1; T.men.push(ai); } } } return T;
  }
  // ¿alguien ha tirado del cable? Se compara de qué lado estaba y de qué lado está. La milicia sabe dónde lo ha puesto, y el perro pasa por debajo
  tug(T, dt) {
    const g = this.g, m = T.m; if (m.st > 1) return; if (T.fire !== undefined) { if ((T.fire -= dt) <= 0) this.blow(T); return; }
    const [bx, by] = m.w, dx = bx - m.x, dy = by - m.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, side = (x, y) => (x - m.x) * uy - (y - m.y) * ux, along = (x, y) => (x - m.x) * ux + (y - m.y) * uy; let hit = null;
    const pass = (k, x, y, r) => { const s = side(x, y), u = along(x, y), o = T.at.get(k); if (Math.abs(s) > 4) { T.at.delete(k); return false; } T.at.set(k, s); return u > -r && u < l + r && (Math.abs(s) < r || (o !== undefined && o * s < 0)); };
    for (const v of g.vehicles.list) { if (v.asleep || v.away || Math.abs(v.x - T.x) > l + 9 || Math.abs(v.y - T.y) > l + 9) continue; const D = v.def, d = v.driver, own = d && d.alive && d.team === 1 && !d.human; for (const [i, X, Y] of [[0, D.L / 2, -D.W / 2 + 0.1], [1, D.L / 2, D.W / 2 - 0.1], [2, -D.L / 2, -D.W / 2 + 0.1], [3, -D.L / 2, D.W / 2 - 0.1]]) { const [x, y] = v.toWorld(X, Y); if (pass('v' + v.id + i, x, y, 0.05) && !own && v.speed > 0.2) hit = v.driver || true; } }
    if (!hit) for (const a of g.actors) { if (!a.alive || a.downed || a.gone || a.asleep || a.veh || a.ride || a.k9 || (a.team === 1 && !a.human) || Math.abs(a.x - T.x) > l + 5 || Math.abs(a.y - T.y) > l + 5) continue; if (!pass('a' + a.id, a.x, a.y, 0.12) || (a.speed || 0) < 0.15) continue; const up = a.act && a.act.type === 'vault'; if (up || (m.st === 1 && ((a.speed || 0) < 1.75 || (!a.human && !a.isPlayer && a.team === 0)))) continue; hit = a; } // sabiendo que está, y despacio, se pasa por encima
    if (hit) { T.fire = rnd(0.03, 0.09); g.audio?.play('mine_find', T.x, T.y, { gain: 0.35, wet: 0.05 }); }
  }
  update(dt) {
    if (!this.auth) return; for (const T of this.L.slice()) if (T.m) (T.tw ? this.tug(T, dt) : this.watch(T, dt)); if ((this.t -= dt) > 0) return; this.t = 1; const g = this.g, L = g.lib; for (const T of this.L.slice()) this.keep(T); if (L && !L.over && (this.pt -= 1) <= 0) { this.pt = 12; this.plan(); }
  }
  keep(T) {
    const g = this.g, L = g.lib, W = g.world, near = L ? L.near(T.x, T.y) : 0, end = () => { T.over = 1; this.L.splice(this.L.indexOf(T), 1); };
    if (!T.m) { if (near > 1500 || near < 100) { end(); return; } if (near < 330 && W.loadedAt(T.x, T.y) && W.loadedAt(T.x + 60, T.y) && W.loadedAt(T.x - 60, T.y) && W.loadedAt(T.x, T.y + 60) && W.loadedAt(T.x, T.y - 60)) { this.L.splice(this.L.indexOf(T), 1); /* con una compañía aliada al lado nadie se pone a cavar */ if (T.str) { const o = T.str, n0 = RG.next() < 0.5 ? (g.diff === 'elite' ? 3 : 2) : 0, n = n0 && L ? L.roll.lend(T.x, T.y, n0) : n0; if (this.string(T.x, T.y, o[0], o[1], o[2], n)) this.last = L.s.t; return; } const p = !(g.troops || []).some((q) => q.a.alive && !q.a.asleep && dist(q.a.x, q.a.y, T.x, T.y) < 160) && this.spot(T.x, T.y); const k = p ? (L ? L.roll.lend(T.x, T.y, g.diff === 'recluta' ? 1 : g.diff === 'elite' ? 3 : 2) : 9) : 0; /* los que la montan salen de un sitio de cerca */ if (k) { this.lay(T.x, T.y, p[0], p[1], k); this.last = L.s.t; } } return; }
    if (T.m.st > 1) { end(); return; } if (L && near > 1300) { L.roll.retreat(T.men.filter((q) => !q.a.gone && q.a.asleep), T.x, T.y); /* recogen y se vuelven andando */ T.m.st = 2; g.mines.send(T.m); g.mines.extra.splice(g.mines.extra.indexOf(T.m), 1); end(); }
  }
  // el que sujeta el mando
  ready(T) { const g = this.g, q = T.man, a = q && q.a; return !!a && a.alive && !a.gone && !a.downed && !a.asleep && !(a.stunT > g.time) && q.state !== 'flee' && dist(a.x, a.y, T.tx, T.ty) < 8 && g.world.los(a.x, a.y, Math.max(1, a.eyeZ), T.x, T.y, 0.9); }
  watch(T, dt) {
    const g = this.g, m = T.m; if (m.st > 1) return; if (T.fire !== undefined) { if ((T.fire -= dt) <= 0) this.blow(T); return; } if ((T.t -= dt) > 0) return; T.t = 0.1; let hit = false;
    for (const v of g.vehicles.list) { if (v.asleep || v.away || Math.abs(v.x - m.x) > 16 || Math.abs(v.y - m.y) > 16 || !v.seats.some((o) => o && o.alive && o.team === 0)) continue; const x = v.x + v.vx * 0.3, y = v.y + v.vy * 0.3; if (dist(x, y, m.x, m.y) < 2.6) hit = true; }
    if (!hit) { const P = g.humans.concat(g.squad.map((q) => q.a)).filter((o) => o.alive && !o.downed && !o.gone && !o.veh && !o.k9 && dist(o.x, o.y, m.x, m.y) < 2.4); if (P.length && m.st === 0) { T.foot = (T.foot || 0) + 0.1; if (P.length > 1 || T.foot > 0.5) hit = true; } else T.foot = 0; }
    if (hit && this.ready(T)) T.fire = rnd(0.02, LATE[g.diff] || 0.26);
  }
  blow(T) {
    const g = this.g, m = T.m; T.fire = undefined; if (m.st > 1) return; let b = null; for (const v of g.vehicles.list) { if (v.asleep || v.away) continue; for (const c of v.def.comps) if (c.wheel) { const [x, y] = v.toWorld(c.x, c.y), d = dist(x, y, m.x, m.y); if (d < (T.tw ? 3.3 : 2.3) && (!b || d < b.d)) b = { d, v, c }; } }
    if (b) g.mines.blow(m, b.v, b.c); else { m.st = 2; g.mines.send(m); g.mines.boom(m, T.man && T.man.a); } for (const q of T.men) if (q.a.alive && !q.a.downed) { const h = g.humans.filter((o) => o.alive && !o.gone).sort((p, r) => dist(p.x, p.y, m.x, m.y) - dist(r.x, r.y, m.x, m.y))[0]; if (h) q.know = { x: h.x + rnd(-3, 3), y: h.y + rnd(-3, 3), t: g.time, seen: true, conf: 0.9 }; q.set('combat'); }
  }
  acts(a) { if (a.veh) return []; const out = []; for (const m of this.g.mines.list) { if (!m.w || m.st > 1) continue; const [x, y] = onWire(m, a.x, a.y), d = dist(x, y, a.x, a.y); if (d < 1.6 && (m.st === 1 || (a.speed || 0) < 2.6)) out.push({ id: 'cable' + m.id, x, y, r: 1.5, l: m.tw ? 'Cortar el cable trampa' : 'Cortar el cable', d: m.tw ? 2.2 : 1.4 }); } return out; }
  act(id, by) { const g = this.g, m = g.mines.list.find((q) => q.w && 'cable' + q.id === id); if (!m || m.st > 1 || !by.alive || by.downed) return ''; const [x, y] = onWire(m, by.x, by.y); if (dist(x, y, by.x, by.y) > 2.8) return ''; m.st = 2; m.off = 1; g.mines.send(m); g.audio?.foley('selector', x, y, 1.2); g.events.emit('mineOff', m); return 'Cable cortado: la bomba ya no puede estallar'; }
  // Karzhán: por delante de quien va por carretera en terreno que no es nuestro
  plan() {
    const g = this.g, L = g.lib, T = L.T; if (this.L.length >= MAX || L.s.t - this.last < 420 / (0.7 + L.s.alert / 60)) return; const H = L.humans.filter((h) => !L.fob(h.x, h.y, 350)); if (!H.length || RG.next() > 0.3) return; const h = H[(RG.next() * H.length) | 0], v = h.veh, go = v && v.speed > 2 ? Math.atan2(v.vy, v.vx) : L.cap.S ? Math.atan2(L.cap.S.y - h.y, L.cap.S.x - h.x) : rnd(0, 6.283);
    for (let k = 0; k < 40; k++) { const a = go + rnd(-0.7, 0.7), r = rnd(330, 640), X = h.x + Math.cos(a) * r, Y = h.y + Math.sin(a) * r, q = T.road(X, Y); if (!q.seg || q.d > 45) continue; const s = q.seg, dx = s.bx - s.ax, dy = s.by - s.ay, l = Math.hypot(dx, dy) || 1, u = clamp(((X - s.ax) * dx + (Y - s.ay) * dy) / (l * l), 0.1, 0.9), o = rnd(-0.35, 0.35) * Math.max(1, s.hw), x = s.ax + dx * u - dy / l * o, y = s.ay + dy * u + dx / l * o; if (L.owned(x, y) || T.siteAt(x, y) || T.secAt(x, y, 60) || L.fob(x, y, 500) || L.near(x, y) < 250 || this.L.some((z) => dist(z.x, z.y, x, y) < 400) || T.wadiD(x, y) < 6) continue; { const str = RG.next() < 0.72 ? [-dy / l, dx / l, s.hw + 0.7] : null; this.L.push(str ? { x: s.ax + dx * u, y: s.ay + dy * u, m: null, men: [], str } : { x, y, m: null, men: [] }); } return; }
  }
}
