// El padrón de Karzhán. Cada hombre, de un bando o del otro, existe una sola vez: cerca es un soldado de verdad y lejos es ese mismo soldado dormido, con
// sus heridas, su munición y su sitio. Nada se borra al alejarse ni se vuelve a crear al acercarse, igual que los perfiles de ALiVE en Arma 3:
//   · un grupo que sale del detalle se guarda entero (stow) y vuelve entero (bring); mientras tanto se mueve como un punto en el mapa (carry)
//   · quien cae, cae para siempre; a quien se saca de un sitio para mandarlo a otro (draft) deja de estar en el primero
//   · los refuerzos no salen de la nada: son gente que llega por carretera, y la reserva se acaba (supply)
//   · al guardar la partida se apunta a cada uno (pack) y al cargarla vuelven los mismos (load)
// Solo piensa en el anfitrión.
import { dist, clamp, srnd as rnd } from '../core/util.js';
import { GROUPS, SEATS } from '../sim/zeusCat.js';
import { healthOf } from './return.js';
const FULL = { capital: 60, base: 24, fabrica: 13, pueblo: 13, torre: 5 }, KEEP = 0.45, RESERVE = { recluta: 110, veterano: 180, elite: 270 }, EVERY = 420, FARP = 1600, QUIET = 1500, r1 = (v) => +v.toFixed(1), r2 = (v) => +v.toFixed(2);
// cómo ha quedado un vehículo: averías, chapa, combustible, munición y carga
export const packCar = (v) => ({ hp: v.def.comps.map((c) => r2(v.hp[c.id] ?? 1)), w: v.wear.map(r2), d: v.dents.slice(-8), h: (v.holes || []).slice(-30).map((q) => q.map((k) => (typeof k === 'number' ? r2(k) : k))), f: r1(v.fuel), lk: r2(v.leak || 0), g: v.guns.map((M) => [M.gun.mag, M.gun.chamber, M.gun.mags.slice()]), c: v.crates || undefined });
export function dressCar(v, d) { if (!v || !d) return v; v.def.comps.forEach((c, i) => { if (d.hp[i] !== undefined) v.hp[c.id] = d.hp[i]; }); v.wear = d.w.slice(); v.dents = d.d.slice(); v.holes = d.h.slice(); v.fuel = d.f; v.leak = d.lk; (d.g || []).forEach((q, i) => { const G = v.guns[i] && v.guns[i].gun; if (G) { G.mag = q[0]; G.chamber = q[1]; G.mags = q[2].slice(); } }); if (d.c) v.crates = d.c; v.dirty = true; return v; }
export class Roll {
  constructor(L) { this.L = L; this.g = L.g; this.T = L.T; this.t = EVERY; this.seen = new Map(); this.tags = new Map(); if (L.s.fp === undefined) L.s.fp = RESERVE[L.g.diff] ?? 180; }
  // ---------------------------------------------------------------- un grupo entra y sale del detalle
  // gente nueva, dormida: solo la que se compra, la que llega de fuera (con cargo a la reserva) o la de un sitio que nadie había pisado
  muster(K, n, x, y, dir = 0, side = 1, name) { const Z = this.g.zeus, G = Z.group(side, name); for (let i = 0; i < n; i++) Z.unit(K[i % K.length], x, y, dir, G, true); return G; }
  kinds(k) { return (GROUPS[k] || GROUPS.c_squad).u; }
  // se apartan todos los que están en pie. Los caídos se quedan donde cayeron
  stow(G) {
    const g = this.g, Z = g.zeus, st = g.stream; for (const q of G.ais.slice()) { const a = q.a; if (a.human) continue; if (!a.alive || a.downed) { if (a.veh || a.trans) { const v = a.veh || a.trans.v; g.vehicles.remove(a); if (v) { a.x = a.px = v.x - Math.sin(v.h) * 2.2; a.y = a.py = v.y + Math.cos(v.h) * 2.2; } } a.alive ? Z.adopt([q]) : Z.detach(q); continue; }
      if (a.veh || a.trans) g.vehicles.remove(a); if (a.mount) a.mount.dismount(); if (a.mort) g.fires.leave(a); if (!a.asleep) st.sleep(q); q.held = 1; q.seat = null; q.route = null; q.path = null; q.out = 0; q.wasOn = undefined; q.goMount = null; }
    G.wps = []; G.i = 0; G.run = 0; G.held = 1; G.due = null; return G;
  }
  carry(G, x, y) { if (G && G.held) for (const q of G.ais) if (q.held) { q.a.x = q.a.px = x; q.a.y = q.a.py = y; } }
  // vuelven, en fila detrás del primero o ya montados. V: sus vehículos
  bring(G, x, y, dir = 0, V = []) {
    const g = this.g, Z = g.zeus, st = g.stream, c = Math.cos(dir), s = Math.sin(dir), L = G.up; G.held = 0; G.due = null; L.forEach((q, i) => { const a = q.a, b = ((i + 1) >> 1) * 1.5, d = (i % 2 ? 1 : -1) * ((i + 1) >> 1) * 1.1, p = Z.spot(x - c * b - s * d, y - s * b + c * d) || [x, y]; q.held = 0; a.x = a.px = p[0]; a.y = a.py = p[1]; a.aim = dir; a.vx = a.vy = 0; q.home = { x: p[0], y: p[1], dir }; q.lookAng = dir; if (a.asleep) st.rouse(q); if (G.fix) { Z.fresh(a); Z.supply(a); } }); G.fix = 0;
    const S = V.flatMap((v) => (SEATS[v.type] || v.def.seats.map((_, i) => i)).map((k, i) => [i === 0 ? 0 : v.def.seats[k].gun !== undefined ? 1 : 2, v, k])).sort((a, b) => a[0] - b[0]); L.forEach((q, i) => { if (!S[i]) return; g.vehicles.sit(S[i][1], S[i][2], q.a); q.seat = [S[i][1], S[i][2]]; S[i][1].dirty = true; }); return G;
  }
  // se quedan en un sitio, dormidos y repartidos; quien llegue los encontrará allí
  ground(G, x, y, r = 8) { G.held = 0; G.up.forEach((q, i) => { const a = q.a, an = i * 2.4 + G.id, d = 1.5 + r * Math.sqrt(i / 8); q.held = 0; if (!a.asleep) return; a.x = a.px = x + Math.cos(an) * d; a.y = a.py = y + Math.sin(an) * d; a.aim = an; q.home = { x: a.x, y: a.y, dir: an }; q.lookAng = an; }); G.due = { k: 'defend', x, y, r: Math.max(8, r) }; return G; }
  // las bajas de un combate que se calcula: caen los últimos, el jefe el que más aguanta
  trim(G, n) { if (!G) return; const L = G.up; while (L.length > Math.max(0, n)) this.g.zeus.gone(L.pop().a); }
  // ---------------------------------------------------------------- de qué sitio es cada uno
  frac(S) { let n = 0; for (const s of S.sites) n += (s.c[2] - s.c[0]) * (s.c[3] - s.c[1]); return n ? clamp(this.L.unseen(S) / n, 0, 1) : this.L.unseen(S) ? 1 : 0; }
  // lo que le queda a un sector respecto a lo que tenía (1 = entero): los que se han visto, uno a uno; lo que nadie ha pisado, a ojo
  now(S) { return this.L.alive(S.id, S.t === 'torre').length + this.rest(S); } rest(S) { return (FULL[S.t] || 8) * this.frac(S) * Math.min(1, this.L.s.str[S.id] ?? 1); }
  full(S) { const M = this.L.men.get(S.id); return Math.max(1, (FULL[S.t] || 8) * this.frac(S) + (M ? (S.t === 'torre' ? M.L.length : M.n) : 0)); }
  pow(id) { const S = this.L.sec(id); return S ? clamp(this.now(S) / this.full(S), 0, 1.4) : 0; }
  // saca hasta n hombres de un sector para mandarlos a otra parte. Siempre se queda algo menos de la mitad. null si no hay a quién mandar
  draft(S, n) {
    const L = this.L, s = L.s, out = Math.min(n, Math.floor(this.now(S) - this.full(S) * KEEP)); if (out < 2) return null; const A = L.alive(S.id, true).filter((q) => q.a.asleep && !q.held && !q.a.veh && q.wasOn === undefined && !q.a.captive).slice(0, out); let k = out - A.length; const R = this.rest(S); k = Math.min(k, Math.floor(R)); if (A.length + k < 2) return null;
    let G = null; if (A.length) { G = this.g.zeus.adopt(A); const M = L.men.get(S.id); if (M) M.L = M.L.filter((q) => !A.includes(q)); for (const q of A) { const P = L.posts.get(q.pst); if (P) L.posts.set(q.pst, P.filter((o) => o !== q)); q.pst = -1; } }
    if (k > 0) { s.str[S.id] = Math.max(0, +((s.str[S.id] ?? 1) * (1 - k / R)).toFixed(3)); const K = this.kinds(A.length + k > 5 ? 'c_squad' : 'c_cell'); if (!G) G = this.muster(K, k, S.x, S.y); else for (let i = 0; i < k; i++) this.g.zeus.unit(K[(i + A.length) % K.length], S.x, S.y, 0, G, true); } for (const q of G.ais) { q.sec = 0; q.pst = -1; } return this.stow(G);
  }
  // el sector suyo más cercano
  close(x, y, not, max = 1e9) { const L = this.L; return this.T.secs.filter((q) => q.t !== 'torre' && q.id !== not && !L.mine(q.id)).map((q) => [dist(q.x, q.y, x, y), q]).filter((p) => p[0] < max).sort((a, b) => a[0] - b[0]).map((p) => p[1])[0] || null; }
  // pasan a ser de un sector: se quedan allí, donde no haya nadie mirando
  settle(S, G) { const L = this.L; if (!G || !G.up.length) return; const P = L.pool.spots(S).filter((p) => L.near(p[0], p[1]) > 120), p = P.length ? P[(G.id * 7) % P.length] : [S.x, S.y]; this.ground(G, p[0], p[1], 9); this.join(S, G.up); }
  join(S, Q) { const L = this.L, M = L.men.get(S.id) || { L: [], n: 0 }; for (const q of Q) { q.wave = 0; q.sec = S.id; q.pst = -1; if (!M.L.includes(q)) M.L.push(q); } L.men.set(S.id, M); M.n = Math.max(M.n, L.alive(S.id).length); }
  // se van a pie al sitio suyo más cercano
  retreat(Q, x, y, not) { const L = this.L, S = this.close(x, y, not); Q = Q.filter((q) => q.a.alive && !q.a.downed && !q.a.captive); if (!Q.length) return; for (const M of L.men.values()) M.L = M.L.filter((q) => !Q.includes(q)); const G = this.g.zeus.adopt(Q); if (!G) return; this.stow(G); this.carry(G, x, y); if (!S) { this.ground(G, x, y); return; } const w = L.pool.trip({ k: G.up.length > 4 ? 'c_squad' : 'c_cell', q: 0, src: S.id, tx: S.x, ty: S.y, men: G.up.length, col: 1, back: 1, wp: 'move', t: this.g.time, H: G }, [x, y], 'pie'); if (w) L.pool.out(w); else this.settle(S, G); }
  // los que montan una emboscada salen de un sitio cercano. Devuelve cuántos pueden venir
  lend(x, y, n) { const S = this.close(x, y, 0, 4500), G = S && this.draft(S, Math.max(2, n)); if (!G) return 0; const k = Math.min(n, G.up.length); this.settle(S, G); const M = this.L.men.get(S.id); for (const q of G.up.slice(-k)) { M.L = M.L.filter((o) => o !== q); this.g.zeus.gone(q.a); } return k; }
  // ---------------------------------------------------------------- la reserva: refuerzos que llegan de fuera de la región a sus bases y de ahí salen en camión
  // a los sitios flojos. Nunca a uno en el que haya habido alguien hace poco, ni cerca de nadie; y cuando se acaba, se acabó
  supply(dt) {
    const L = this.L, s = L.s; for (const S of this.T.secs) if (L.near(S.x, S.y) < 700) this.seen.set(S.id, s.t); if ((this.t -= dt) > 0) return; this.t = EVERY; if (s.fp < 4 || L.waves.some((w) => w.rein && !w.over && !w.back)) return;
    const calm = (S) => !L.mine(S.id) && L.near(S.x, S.y) > FARP && s.t - (this.seen.get(S.id) ?? -1e9) > QUIET, to = this.T.secs.filter((S) => S.t !== 'torre' && calm(S) && this.pow(S.id) < 0.55).sort((a, b) => this.pow(a.id) - this.pow(b.id))[0]; if (!to) return;
    const w = L.pool.send('c_truck', to.x, to.y, { sec: to.id, not: to.id, rein: 1, wp: 'move', men: Math.min(8, s.fp), only: (S) => ['base', 'capital'].includes(S.t) && calm(S) }); if (w) s.fp -= w.men;
  }
  // ---------------------------------------------------------------- guardar a cada uno
  pack() {
    const g = this.g, L = this.L, out = { n: {}, done: [...g.stream.done], q: [], m: [], v: [], e: [] }, Q = new Map(), V = new Map(), tag = new Map(), skip = new Set(g.squad); for (const [id, M] of L.men) out.n[id] = M.n; for (const [k, G] of L.gr || []) tag.set(G, 'gar:' + k); if (L.co) for (const c of L.s.co) { const G = L.co.G.get(c) || c.H; if (G) tag.set(G, 'co:' + c.n); } for (const l of L.haul.list) { const x = L.haul.x(l); if (x.G || x.H) tag.set(x.G || x.H, 'haul:' + l.id); if (x.foe) tag.set(x.foe, 'stop:' + l.id); } for (const o of L.relay.list) if (o.G) for (const q of o.G.ais) skip.add(q); /* lo que aún no ha llegado se devuelve en material */
    const from = new Map(); for (const w of L.waves) { const G = w.G || w.H; if (!G || w.ally) continue; if (w.tag) tag.set(G, w.tag); else from.set(G, w.sec && !L.mine(w.sec) && w.back ? w.sec : w.src || 0); }
    for (const v of g.vehicles.list) { if (v.dead || v.over || v.pool || v.co || v.dlv || !v.seats.some((a) => a && a.alive && a.team === 1 && !a.captive)) continue; V.set(v, out.v.length); out.v.push([v.type, r1(v.x), r1(v.y), r2(v.h), v.fixed ? 1 : 0, packCar(v)]); }
    const E = new Map([...g.zeus.emps.values()].map((e) => [e.id, e])), eo = new Set(); for (const q of [...g.hostiles, ...(g.troops || [])]) {
      const a = q.a; if (!a.alive || a.gone || a.human || a.remote || a.captive || a.hostage || a.k9 || a.team > 1 || skip.has(q)) continue; const G = q.zg || null, k = G || (q.squad && q.squad.name) || '?', sp = a.sp || q.sp || {}; let i = Q.get(k); if (i === undefined) { i = out.q.length; Q.set(k, i); const w = G && G.wp; out.q.push(Object.assign({ n: G ? G.name : k, s: a.team }, G ? { z: 1, t: tag.get(G) || G.tag, w: from.get(G), h: w && w.k === 'defend' ? [r1(w.x), r1(w.y), w.r] : G.due ? [r1(G.due.x), r1(G.due.y), G.due.r] : undefined } : { r: q.route && q.route.length ? q.route.map((p) => [r1(p[0]), r1(p[1])]) : undefined })); }
      const M = a.mount && !a.veh ? a.mount.id : q.wasOn, m = { q: i, k: a.zk, w: a.guns.map((G2) => G2.id), r: sp.role, x: r1(a.x), y: r1(a.y), d: r2(a.aim), s: q.sec || 0, p: q.pst ?? -1, l: sp.reb ?? sp.look ?? a.id, b: sp.reb ? 1 : undefined, H: healthOf(a), dn: a.downed ? 1 : undefined, a: a.guns.map((G2) => [G2.mag, G2.chamber, G2.mags.slice(), G2.ammo]), gr: a.grenades || undefined, pl: sp.pl, i: q.ri, sk: q.skill, v: a.veh && V.has(a.veh) ? [V.get(a.veh), a.seat] : undefined, e: M, hv: q.hvt };
      if (M !== undefined && E.has(M) && !eo.has(M)) { eo.add(M); const e = E.get(M); out.e.push([e.id, e.kind, e.x, e.y, e.dir]); } out.m.push(m); }
    return out;
  }
  load(d) {
    if (!d) return; const g = this.g, L = this.L, Z = g.zeus, em = new Map(), V = d.v.map(([t, x, y, h, fx, c]) => { const v = g.vehicles.add({ type: t, x, y, h, color: 1 }); v.zeus = 1; if (fx) { v.fixed = 1; v.rest = 2; } return dressCar(v, c); }), Q = d.q.map((q) => (q.z ? Object.assign(Z.group(q.s, q.n.replace(/-\d+$/, '')), { tag: q.t, rec: q }) : null)); for (const [id, k, x, y, dir] of d.e) { const e = Z.put('e:' + k, x, y, dir); if (e) em.set(id, e.id); }
    for (const m of d.m) {
      const q = d.q[m.q], G = Q[m.q]; let ai = null; if (m.k && G) ai = Z.unit(m.k, m.x, m.y, m.d, G, true, m.l); else { const sp = { sq: G ? G.name : q.n, x: m.x, y: m.y, dir: m.d, wpn: m.w[0], extra: m.w[1], role: m.r, st: q.r ? 'patrol' : 'idle', route: q.r, pl: m.pl, look: m.l, reb: m.b ? m.l : undefined }; if (q.s) ai = g.spawnHostile(sp, true); else ai = Z.unit('s_rifle', m.x, m.y, m.d, G || Z.group(0), true, m.l); if (ai && G && q.s) G.add(ai); } if (!ai) continue; const a = ai.a;
      Object.assign(a.health.p, m.H.p); a.health.blood = m.H.b; if (m.H.pl !== undefined) a.health.plate = m.H.pl; if (m.dn) a.downed = true; m.a.forEach((n, i) => { const w = a.guns[i]; if (w) { w.mag = n[0]; w.chamber = n[1]; w.mags = n[2].slice(); if (n[3]) w.ammo = n[3]; } }); a.grenades = m.gr || 0; if (m.sk) ai.skill = m.sk; if (m.i !== undefined && ai.route) ai.ri = m.i % ai.route.length; ai.sec = m.s; ai.pst = m.p; ai.home = { x: m.x, y: m.y, dir: m.d }; ai.lookAng = m.d; ai.hvt = m.hv; if (m.e !== undefined) ai.wasOn = em.get(m.e) ?? m.e; if (m.v && V[m.v[0]]) g.vehicles.sit(V[m.v[0]], m.v[1], a);
      if (m.s && !(q.w && G)) { const M = L.men.get(m.s) || { L: [], n: 0 }; M.L.push(ai); L.men.set(m.s, M); } if (m.p >= 0) L.posts.set(m.p, (L.posts.get(m.p) || []).concat(ai));
    }
    for (const id in d.n) { const M = L.men.get(+id) || { L: [], n: 0 }; M.n = d.n[id]; L.men.set(+id, M); }
    for (const G of Q) { if (!G || !G.ais.length) continue; const q = G.rec, t = G.tag; G.rec = null; if (q.h) G.due = { k: 'defend', x: q.h[0], y: q.h[1], r: q.h[2] }; if (t) this.tags.set(t, G); if (t && t.startsWith('gar:')) { L.gr = L.gr || new Map(); L.gr.set(t.slice(4), G); } else if (t && t.startsWith('co:')) { const c = L.s.co.find((o) => o.n === t.slice(3)); if (c) { this.stow(G); c.H = G; c.men = Math.max(c.men, 0); } } else if (t && /^(haul|conv):/.test(t)) this.stow(G); else if (q.w) { const S = L.sec(q.w), T = S && !L.mine(S.id) ? S : this.close(G.up[0] ? G.up[0].a.x : 0, G.up[0] ? G.up[0].a.y : 0); if (T) { this.stow(G); this.settle(T, G); } } else if (!G.due && !G.held) G.due = { k: 'defend', x: G.ais[0].a.x, y: G.ais[0].a.y, r: 9 }; }
  }
  // un grupo guardado con nombre; solo se entrega una vez
  take(t) { const G = this.tags.get(t) || null; this.tags.delete(t); return G && G.up.length ? G : null; }
}
