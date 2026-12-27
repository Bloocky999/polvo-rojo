// El enemigo que aprende. Se apunta cómo pelean los jugadores (de noche, en vehículo, en silencio, de lejos, con explosivos, siempre por el
// mismo lado) y la siguiente capital les espera preparada contra eso: como mucho dos cosas a la vez, a la vista en el mapa y con su manera de
// evitarlas. Prepararse les cuesta gente en otra parte, así que cambiar de costumbre sale a cuenta. Los sectores menores solo copian la primera.
// Los datos pesan menos con el tiempo: a cada capital tomada valen la mitad. Solo piensa en el anfitrión; se guarda en L.s.hab y en cada capital
import { dist, clamp, srnd as rnd } from '../core/util.js';
const LADO = ['norte', 'este', 'sur', 'oeste'], MIN = 14;
// costumbre: [qué preparan, por qué, cómo se evita]
export const TRICK = {
  luces: ['Focos y bengalas', 'Soléis atacar de noche', 'Entrad de día o apagad los focos a tiros'],
  minas: ['Minas y lanzacohetes en los accesos', 'Soléis ir en vehículo', 'Entrad a pie, lejos de las carreteras'],
  patrullas: ['El doble de patrullas', 'Soléis entrar en silencio', 'Dejadlas pasar o haced ruido por otro lado'],
  tiradores: ['Tiradores en las afueras', 'Soléis disparar de lejos', 'Acercaos por los edificios y tapaos con humo'],
  dispersos: ['Gente repartida dentro de las casas', 'Soléis tirar de explosivos', 'La artillería les hace menos: tocará entrar'],
  tapon: ['Un corte con ametralladora', 'Soléis entrar siempre por el mismo lado', 'Por el lado contrario hay menos gente'],
};
const at = (S, x, y) => { const dx = (x - S.x) / Math.max(1, S.r[2] - S.r[0]), dy = (y - S.y) / Math.max(1, S.r[3] - S.r[1]); return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0; };
const out = (S, x, y) => Math.max(S.r[0] - x, x - S.r[2], S.r[1] - y, y - S.r[3], 0);
export class Wits {
  constructor(L) { this.L = L; this.g = L.g; const s = L.s; s.hab = Object.assign({ n: 0, d: 0, v: 0, w: 0, k: 0, kv: 0, ks: 0, kl: 0, kx: 0, side: [0, 0, 0, 0] }, s.hab || {}); this.inn = new Set(); this.small = new Map(); }
  get h() { return this.L.s.hab; }
  // ---------------------------------------------------------------- mirar
  update(dt) {
    const L = this.L, h = this.h, g = this.g, dark = (g.env && g.env.dark) || 0, H = L.humans; for (const S of L.T.secs) { if (S.t === 'torre') continue; const d = Math.min(...H.map((o) => out(S, o.x, o.y)), 1e9); if (d > 700) { this.inn.delete(S.id); continue; } if (L.mine(S.id) || d > 300) continue;
      if (d < 420 && !this.small.has(S.id) && S.t !== 'capital') this.lesson(S); if (d > 260) continue; const n = H.filter((o) => out(S, o.x, o.y) < 260); for (const o of n) { if (dark > 0.55) h.n += dt; else h.d += dt; if (o.veh) h.v += dt; else h.w += dt; }
      if (!this.inn.has(S.id)) { const o = n.find((q) => !q.downed && out(S, q.x, q.y) < 1); if (o) { this.inn.add(S.id); const from = this.from && this.from.get(o); h.side[from !== undefined ? from : at(S, o.x, o.y)] += S.t === 'capital' ? 1.5 : 1; } } }
    // por qué lado llega cada uno: donde estaba cuando cruzó los 120 m
    const M = this.from || (this.from = new Map()); for (const o of H) { let b = null; for (const S of L.T.secs) { const d = out(S, o.x, o.y); if (d < 200 && (!b || d < b[0])) b = [d, S]; } if (!b) M.delete(o); else if (b[0] > 110) M.set(o, at(b[1], o.x, o.y)); }
  }
  // un miliciano muerto por los nuestros: con qué y desde dónde
  kill(a, by) { const h = this.h, d = by ? dist(a.x, a.y, by.x, by.y) : 0; h.k++; if (a.lastHit && a.lastHit.boom) h.kx++; else if (by && by.veh) h.kv++; else if (by && by.shotQ) h.ks++; if (by && d > 105 && !(a.lastHit && a.lastHit.boom)) h.kl++; }
  shell() { this.h.kx += 2; this.h.k += 1; }
  // costumbres, de más a menos clara. 1 es «casi siempre»
  rank() {
    const h = this.h, L = [], add = (k, v, min) => v >= min && L.push([+v.toFixed(2), k]); if (h.k < MIN && h.n + h.d < 240) return L; const t = Math.max(1, h.n + h.d), k = Math.max(1, h.k), sd = h.side.reduce((a, b) => a + b, 0), m = Math.max(...h.side);
    add('luces', h.n / t, 0.5); if (h.k >= MIN) { add('minas', Math.max(h.kv / k * 1.6, h.v / Math.max(1, h.v + h.w)), 0.4); add('patrullas', h.ks / k * 1.4, 0.45); add('tiradores', h.kl / k * 1.5, 0.45); add('dispersos', h.kx / k * 1.7, 0.42); } if (sd >= 3) add('tapon', m / sd, 0.6); return L.sort((p, q) => q[0] - p[0]);
  }
  // al abrir un frente deciden con qué esperar. Se dice una vez
  plan(S, q) {
    if (q.ans || q.ph) return; const L = this.L, R = this.rank(), h = this.h; if (h.k < MIN && h.n + h.d < 240) return; q.ans = R.slice(0, 2).map((r) => r[1]); if (q.ans.includes('tapon')) q.anl = h.side.indexOf(Math.max(...h.side)); L.push = 1;
    if (q.ans.length) L.say(`En ${S.n} se han fijado en cómo peleáis. Os esperan con ${q.ans.map((k) => this.what(k, q).toLowerCase()).join(' y ')}`, 'mal');
  }
  what(k, q) { return k === 'tapon' ? `${TRICK.tapon[0]} al ${LADO[q.anl | 0]}` : TRICK[k][0]; }
  view(q) { return (q.ans || []).map((k) => [k, this.what(k, q), k === 'tapon' ? `Soléis entrar por el ${LADO[q.anl | 0]}` : TRICK[k][1], TRICK[k][2]]); }
  // cuánta gente deja sin cubrir lo que han preparado: k, barrio
  weight(S, q, b) { if (!q.ans || !q.ans.length) return 1; let w = 1 - 0.07 * q.ans.length; if (q.ans.includes('tapon') && b) { const k = q.anl | 0, dx = (b.x - S.x) / (S.r[2] - S.r[0]), dy = (b.y - S.y) / (S.r[3] - S.r[1]); if ([dy, -dx, -dy, dx][k] > 0.08) w *= 0.68; } return w; }
  // ---------------------------------------------------------------- prepararse
  // H: { V(a, b): puntos de la red a esa distancia de la ciudad, def(grupo, x, y, r), later(x, y, f), B: barrios }
  dress(S, q, x, H) {
    const g = this.g, Z = g.zeus, T = this.L.T, free = (v, m) => !S.posts.some((p) => dist(p.x, p.y, v.x, v.y) < m), k = new Set(q.ans || []); if (!k.size) return;
    if (k.has('luces')) { H.B.forEach((b, i) => { if (!q.own[i]) { this.lamp(H, b.x, b.y); } }); let n = 0; for (const v of H.V(4, 60)) { if (n >= 3) break; if (!free(v, 20)) continue; this.lamp(H, v.x, v.y); n++; } x.ill = { t: 0 }; }
    if (k.has('minas')) { let n = 0; const P = []; for (const v of H.V(35, 300)) { if (n >= 8) break; if (!free(v, 26) || P.some((p) => dist(p.x, p.y, v.x, v.y) < 40)) continue; Z.put('n:mine', v.x + rnd(-1.5, 1.5), v.y + rnd(-1.5, 1.5)); P.push(v); n++; } const e = H.V(10, 90).find((v) => free(v, 18)); if (e) H.def('c_at', e.x + 9, e.y + 8); }
    if (k.has('patrullas')) { const c = [S.x, S.y], rx = (S.r[2] - S.r[0]) / 2 + 26, ry = (S.r[3] - S.r[1]) / 2 + 26, P = [0.8, 2.4, 3.9, 5.5].map((a) => [c[0] + Math.cos(a) * rx * 1.2, c[1] + Math.sin(a) * ry * 1.2]); for (const o of [0, 2]) this.round(H, P.slice(o).concat(P.slice(0, o)), S); if (H.B[1]) this.round(H, H.B.map((b) => [b.x, b.y]), S); }
    if (k.has('tiradores')) for (const a of [1.6, 3.9]) H.def('c_snipe', S.x + Math.cos(a) * ((S.r[2] - S.r[0]) / 2 + 60), S.y + Math.sin(a) * ((S.r[3] - S.r[1]) / 2 + 60));
    if (k.has('dispersos')) { x.disp = 1; H.B.forEach((b, i) => { if (!q.own[i] && i % 2 === 0) H.later(b.x, b.y, (old) => { if (old) return; const G = Z.squad('c_cell', b.x, b.y, 0); if (G && G.order) { G.order({ k: 'house', x: b.x, y: b.y }); for (const a of G.ais) a.sec = S.id; } }); }); }
    if (k.has('tapon')) { const v = H.V(12, 170).find((o) => at(S, o.x, o.y) === (q.anl | 0) && free(o, 30)); if (v) H.later(v.x, v.y, (old) => { const R = T.V[v.id] || v, n = v.adj && v.adj.length ? (T.V[v.adj[0]] || v.adj[0]) : null, dir = n && Number.isFinite(n.x) ? Math.atan2(n.y - v.y, n.x - v.x) : Math.atan2(v.y - S.y, v.x - S.x), o = Math.atan2(v.y - S.y, v.x - S.x), a = Math.cos(dir - o) < 0 ? dir + Math.PI : dir; void R; Z.compose('k_check', v.x, v.y, a); if (old) return; const G = Z.squad('c_mg', v.x - Math.cos(a) * 5, v.y - Math.sin(a) * 5, a); if (G && G.order) { G.order({ k: 'defend', x: v.x - Math.cos(a) * 5, y: v.y - Math.sin(a) * 5, dir: a }); for (const q2 of G.ais) q2.sec = S.id; } }); }
  }
  lamp(H, x, y) { H.later(x, y, () => { const Z = this.g.zeus; for (let i = 0; i < 14; i++) { const p = Z.spot(x + rnd(-7, 7), y + rnd(-7, 7)); if (!p || this.g.world.indoor(p[0], p[1]) || this.L.T.road(p[0], p[1]).d < 2.6) continue; Z.put('foco', p[0], p[1], rnd(0, 6.28)); return; } }); }
  round(H, P, S) { H.later(P[0][0], P[0][1], (old) => { if (old) return; const Z = this.g.zeus, p = Z.spot(P[0][0], P[0][1]), G = p && Z.squad('c_patrol', p[0], p[1], 0); if (!G || !G.order) return; for (const a of G.ais) a.sec = S.id; P.slice(1).concat([P[0]]).forEach((o, i) => { const n = Z.spot(o[0], o[1]); if (n) G.order({ k: 'calm', x: n[0], y: n[1] }, i > 0); }); G.loop(true); }); }
  // de noche, con bengalas: si pelean a oscuras, alguien tira una sobre donde cree que estáis
  sky(S, x) { const g = this.g, I = x.ill; if (!I || g.time < I.t || !(((g.env && g.env.dark) || 0) > 0.5)) return; const h = g.hostiles.find((q) => q.a.alive && !q.a.downed && q.sec === S.id && ['combat', 'reposition', 'alert'].includes(q.state) && q.know && g.time - q.know.t < 12); if (!h) { I.t = g.time + 3; return; } I.t = g.time + rnd(48, 75); const a = Math.atan2(S.y - h.know.y, S.x - h.know.x); g.fires.shoot({ x0: S.x + Math.cos(a) * 160, y0: S.y + Math.sin(a) * 160, x: h.know.x + rnd(-14, 14), y: h.know.y + rnd(-14, 14), sh: 'ill', by: 0, side: 1, tube: 0, far: 1 }); }
  // un pueblo o una base copia lo que ha funcionado contra vosotros en otra parte: una sola cosa y en pequeño
  lesson(S) {
    const R = this.rank().filter((r) => r[1] !== 'dispersos' && r[1] !== 'tapon'); const les = this.L.s.les || (this.L.s.les = []); this.small.set(S.id, ''); if (les.includes(S.id) || !R.length || this.L.R() > 0.55) return; les.push(S.id); const k = R[0][1], T = this.L.T, g = this.g, Z = g.zeus, V = (a, b) => T.V.filter((v) => { const d = out(S, v.x, v.y); return d >= a && d < b && v.adj.length > 1 && this.L.near(v.x, v.y) > 70; }), L = V(0, 220); if (!L.length) return; this.small.set(S.id, k); const go = (v, f) => (this.todo = this.todo || []).push([v.x, v.y, f]), H = { later: (X, Y, f) => go({ x: X, y: Y }, f) };
    if (k === 'luces') for (const v of L.slice(0, 2)) this.lamp(H, v.x, v.y); if (k === 'minas') for (const v of L.filter((_, i) => i % 3 === 0).slice(0, 3)) Z.put('n:mine', v.x + rnd(-1.5, 1.5), v.y + rnd(-1.5, 1.5)); if (k === 'patrullas') this.round(H, [L[0], L[(L.length / 2) | 0], L[L.length - 1]].map((v) => [v.x, v.y]), S); if (k === 'tiradores') { const v = L[L.length - 1]; go(v, () => { const G = Z.squad('c_snipe', v.x + 8, v.y + 8, 0); if (G && G.order) G.order({ k: 'defend', x: v.x + 8, y: v.y + 8 }); }); }
  }
  due() { if (!this.todo || !this.todo.length) return; this.todo = this.todo.filter(([x, y, f]) => { const d = this.L.near(x, y); if (!this.g.world.loadedAt(x, y) || d < 62) return d >= 30; f(); return false; }); }
  // capital tomada: lo de antes pesa la mitad
  fade() { const h = this.h; for (const k in h) h[k] = Array.isArray(h[k]) ? h[k].map((v) => +(v / 2).toFixed(2)) : +(h[k] / 2).toFixed(2); }
}
