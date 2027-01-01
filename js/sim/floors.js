// Pisos. Cada planta de un edificio de operación está en su trozo de mapa (world/interior.js) y la escalera, construida igual en todas. Aquí se pasa de
// una a otra: al cruzar la mitad del descansillo, la persona cambia de copia sin moverse del sitio. Lo demás se cose alrededor de eso:
//   · rutas: un camino de una planta a otra es un tramo hasta el descansillo, el cruce y otro tramo desde ahí (W.findPath)
//   · ruido: los pasos y los tiros de arriba se oyen abajo, apagados y en su sitio, porque las plantas se corresponden metro a metro
//   · balas: un disparo que cruza el descansillo sigue en la otra copia
//   · ver y que te vean: quien va por la escalera medio piso por encima o por debajo está a la vez en las dos copias. Lo que se ve es a lo que se
//     puede dar, gritar o aturdir, y al revés: gap() es la única regla y vale en los dos sentidos
//   · dibujo: a quien va por la escalera, medio piso por encima o por debajo, se le ve donde está de verdad y no desaparece al cruzar
import { wellUV, wellXY } from '../world/interior.js';
import { dist } from '../core/util.js';
export const LAND = 1.5, CUT = 0.5; // CUT: a media planta por encima de los ojos se corta lo que se ve de la escalera
// por dónde se corta visto desde la altura h. En el descansillo de abajo, sin holgura: allí la otra copia ya no enseña nada de ese tramo
export const slack = (h) => Math.min(1, Math.max(0, (h + 0.5) * 6)), cutAt = (h) => CUT + 0.09 * slack(h);
const HY = 0.06, MOUTH = 1.2; // MOUTH: lo que se cuenta de la planta delante de la escalera
export class Floors {
  constructor(g) {
    this.g = g; g.floors = this; this.pre = 'piso'; const O = g.D.op, W = g.world; this.F = O.floors; this.S = O.stairs; this.moved = []; this.mark = []; this.E = O.escalas || []; this.Q = []; // Q: compañeros que esperan turno al pie de una escala
    this.by = new Map(); for (const s of this.S) this.by.set(s.i + ':' + s.lv, s); const base = W.findPath.bind(W); W.findPath = (sx, sy, tx, ty) => this.route(base, sx, sy, tx, ty);
    const noise = g.noise; g.noise = (x, y, r, type, src, b) => { noise(x, y, r, type, src, b); const f = this.at(x, y); if (!f || r < 7) return; for (const q of this.F) { const n = Math.abs(q.lv - f.lv); if (!n) continue; const k = r * (n === 1 ? 0.34 : 0.14); if (k > 2.5) noise(x - f.dx + q.dx, y, k, type, src, b); } };
    const boom = g.explosives.explode.bind(g.explosives); g.explosives.explode = (x, y, ...r) => this.with({ x, y }, () => boom(x, y, ...r));
    const fire = g.ballistics.fire.bind(g.ballistics); g.ballistics.fire = (o, w, x, y, z, ang, sl, n) => { const d = this.through(x, y, ang), L = g.ballistics.list, k = L.length; fire(o, w, x + d, y, z, ang, sl, n); const q = o && !w.frag ? o : { x, y }, f = this.near(q.x, q.y); if (f) for (let i = k; i < L.length; i++) L[i].well = { x: q.x, y: q.y, d, f: this.at(q.x, 0) }; };
  }
  at(x, y) { for (const f of this.F) if (x >= f.r[0] - 1 && x < f.r[2] + 1) return f; void y; return this.F.find((f) => f.g0); }
  lv(a) { return this.at(a.x, a.y).lv; }
  well(x, y, pad = 0) { for (const s of this.S) if (x > s.r[0] - pad && x < s.r[2] + pad && y > s.r[1] - pad && y < s.r[3] + pad) return s; return null; }
  // ---------------------------------------------------------------- cruzar
  update() {
    if (this.Q.length) this.tail();
    for (const a of this.g.actors) { if (a.remote || !a.alive || a.gone) continue; const s = this.well(a.x, a.y); if (!s) { if (a._wv) a._wv = 0; continue; } const [u, v] = wellUV(s, a.x, a.y); if (u < s.U - LAND - 0.25) { a._wv = 0; continue; } if (!a._wv) { a._wv = v >= 0 ? 1 : -1; continue; }
      const up = a._wv > 0 && v < -HY, dn = a._wv < 0 && v > HY; if (!up && !dn) continue; a._wv = v >= 0 ? 1 : -1; const to = this.by.get(s.i + ':' + (s.lv + (up ? 1 : -1))); if (to) this.shift(a, s, to); }
  }
  shift(a, s, to) {
    const d = to.dx - s.dx, g = this.g, from = this.at(a.x, a.y); a.x += d; a.px += d; const ai = a.ai; if (ai) { if (ai.path) { while (ai.pi < ai.path.length && this.at(ai.path[ai.pi][0], 0) === from) ai.pi++; if (ai.pi >= ai.path.length) ai.path = null; } ai.stuckT = 0; if (ai.trail) ai.trail.length = 0; if (ai.sit) ai.sit = null; } for (const m of g.ai) if (m.trail && m.trail.length && m.lead === a) m.trail.length = 0;
    const D = g.drag && g.drag.of && g.drag.of(a), o = D && (D.o || D.a || D.cas); if (o && o !== a && !o.remote && Math.abs(o.x - a.x) > 5) { o.x += d; o.px += d; } g.events.emit('floor', a, d, to.lv);
  }
  // ---------------------------------------------------------------- caminos de una planta a otra
  route(base, sx, sy, tx, ty) {
    const A = this.at(sx, sy), B = this.at(tx, ty); if (A === B) return base(sx, sy, tx, ty); const up = B.lv > A.lv ? 1 : -1, W = new Set(this.S.map((s) => s.i)); let best = null;
    for (const i of W) { const s = this.by.get(i + ':' + A.lv), e = this.by.get(i + ':' + B.lv); if (!s || !e) continue; let ok = true; for (let l = A.lv; l !== B.lv; l += up) if (!this.by.get(i + ':' + l)) ok = false; if (!ok) continue; const p = wellXY(s, 0.7, 0), q = wellXY(e, 0.7, 0), c = dist(sx, sy, ...p) + dist(tx, ty, ...q); if (!best || c < best.c) best = { c, i }; } if (!best) return null;
    const out = []; let x = sx, y = sy; for (let l = A.lv; l !== B.lv; l += up) { const s = this.by.get(best.i + ':' + l), n = this.by.get(best.i + ':' + (l + up)), m = s.U - LAND / 2, a = wellXY(s, m, up * 0.72), b = wellXY(s, m, -up * 0.55), c = wellXY(n, m, -up * 0.72); if (dist(x, y, ...a) > 0.5) { const p = base(x, y, ...a); if (!p) return null; out.push(...p); } out.push(b); [x, y] = c; } const p = base(x, y, tx, ty); if (!p) return null; out.push(...p); return out;
  }
  // distancia andando aproximada entre dos personas, contando escaleras
  far(a, b) { const A = this.at(a.x, a.y), B = this.at(b.x, b.y); return A === B ? dist(a.x, a.y, b.x, b.y) : dist(a.x - A.dx, a.y, b.x - B.dx, b.y) + 14 * Math.abs(A.lv - B.lv); }
  // ---------------------------------------------------------------- lo que pasa de una copia a otra
  // un disparo desde la escalera que cruza el descansillo sin dar en nadie antes: sale ya en la otra copia, que hasta ahí es idéntica
  through(x, y, ang) {
    const s = this.well(x, y); if (!s) return 0; const [u, v] = wellUV(s, x, y), [u1, v1] = wellUV(s, x + Math.cos(ang), y + Math.sin(ang)), dv = v1 - v, side = v >= 0 ? 1 : -1; if (dv * side >= -1e-3) return 0; const t = -v / dv, uc = u + (u1 - u) * t; if (uc < s.U - LAND || uc > s.U) return 0; const to = this.by.get(s.i + ':' + (s.lv + side)); if (!to) return 0;
    for (const o of this.g.actors) { if (!o.alive || Math.abs(o.x - x) > 6 || Math.abs(o.y - y) > 6) continue; const dx = o.x - x, dy = o.y - y, al = dx * Math.cos(ang) + dy * Math.sin(ang); if (al > 0.3 && al < t && Math.abs(dy * Math.cos(ang) - dx * Math.sin(ang)) < 0.35) return 0; } return to.dx - s.dx;
  }
  // qué altura tiene lo que ve, en el punto (u, v) de la escalera s, alguien que está a la altura h. En cada lado hay un tramo encima de otro: se ve el más alto que
  // no le quede por encima de la cabeza, y ese tapa al de abajo
  shown(s, u, v, h) { if (u < LAND) return 0; const e = v >= 0 ? 1 : -1, d = e * 0.5 * Math.min(1, (u - LAND) / (s.U - LAND * 2)), up = (e > 0 ? 0 : 1) + d; return s.up && (up <= h + cutAt(h) - 0.03 * slack(h) || !s.dn) ? up : up - 1; }
  // ¿se ven por el hueco dos que van por la misma escalera en copias contiguas? Vale igual en los dos sentidos: si lo ves, te ve y se os puede dar.
  // (x, y): desde dónde se mira; o: el otro; one: solo importa si lo ve quien mira (para dibujar a los nuestros). Devuelve lo que hay que correr al otro para ponerlo
  // donde se le ve, o 0
  gap(x, y, o, one) {
    for (const s of this.S) { const r = s.r; if (x < r[0] - MOUTH || x > r[2] + MOUTH || y < r[1] - MOUTH || y > r[3] + MOUTH) continue; const [u, v] = wellUV(s, x, y); if (u < -MOUTH || u > s.U || Math.abs(v) > 1.55) continue; const h = this.zof(s, u, v);
      for (const k of [1, -1]) { const q = this.by.get(s.i + ':' + (s.lv + k)); if (!q) continue; const [u2, v2] = wellUV(q, o.x, o.y); if (u2 < LAND || u2 > s.U || Math.abs(v2) > 1.55) continue; const z = this.zof(q, u2, v2); if (Math.abs(this.shown(s, u2, v2, h) - (z + k)) < 0.1 && (one || (u >= LAND && Math.abs(this.shown(q, u, v, z) - (h - k)) < 0.1))) return s.dx - q.dx; } }
    return 0;
  }
  zof(s, u, v) { return (v >= 0 ? 0.5 : -0.5) * Math.min(1, Math.max(0, (u - LAND) / (s.U - LAND * 2))); }
  // en la misma copia, ¿lo ve, o está en el tramo de debajo del que se le enseña? V y o, donde están
  sees(V, o) { const q = this.near(o.x, o.y); if (!q || o._fl) return true; const p = this.near(V.x, V.y); if (p !== q) return this.shown2(q, o, 0); return this.shown2(q, o, this.high(V)) && this.shown2(p, V, this.high(o)); }
  shown2(s, o, h) { const [u, v] = wellUV(s, o.x, o.y); if (u < LAND || u > s.U || Math.abs(v) > 1.55) return true; return Math.abs(this.shown(s, u, v, h) - this.zof(s, u, v)) < 0.1; }
  // altura de alguien respecto a la planta de su copia, en plantas: de -0,5 (descansillo de abajo) a 0,5 (el de arriba)
  high(a) { const s = this.near(a.x, a.y); if (!s) return 0; const [u, v] = wellUV(s, a.x, a.y), p = Math.min(1, Math.max(0, (u - LAND) / (s.U - LAND * 2))); return Math.abs(v) > 1.6 ? 0 : (v >= 0 ? 0.5 : -0.5) * p; }
  // cuánto más arriba o más abajo que quien mira está alguien a quien ve por la escalera (ya puesto en su copia con lift)
  rel(a, V) { if (a === V || (!this.near(a.x, a.y) && !this.near(V.x, V.y)) || this.at(a.x, 0) !== this.at(V.x, 0)) return 0; return (a._fl || 0) + this.high(a) - this.high(V); }
  // ¿lo enseña la cámara? Los nuestros que han pasado al tramo que se corta, o al de debajo, no se dibujan encima de otra cosa
  drawn(a, V) { const q = this.near(a.x, a.y); if (!q || a === V || this.at(a.x, 0) !== this.at(V.x, 0)) return true; const [u, v] = wellUV(q, a.x, a.y); if (u < LAND || u > q.U || Math.abs(v) > 1.55) return true; return Math.abs(this.shown(q, u, v, this.high(V)) - (this.zof(q, u, v) + (a._fl || 0))) < 0.1; }
  // pone a los demás donde los ve (x, y) y, con drop(), los deja otra vez en su sitio. Se pueden anidar. Devuelve si hay que soltar
  lift(me, one) {
    if (!me || !this.near(me.x, me.y)) return false; const M = this.moved, n = M.length; for (const o of this.g.actors) { if (o === me || o.gone || !this.near(o.x, o.y)) continue; const d = this.gap(me.x, me.y, o, one); if (d) { o._fl = this.at(o.x, 0).lv - this.at(me.x, 0).lv; o.x += d; o.px += d; M.push(o, d); } } this.mark.push(n); return true;
  }
  near(x, y) { for (const s of this.S) { const r = s.r; if (x > r[0] - MOUTH && x < r[2] + MOUTH && y > r[1] - MOUTH && y < r[3] + MOUTH) return s; } return null; }
  drop() { const M = this.moved, n = this.mark.pop() ?? 0; while (M.length > n) { const d = M.pop(), o = M.pop(); o.x -= d; o.px -= d; o._fl = 0; } }
  // hace algo contando a la gente de la escalera donde se la ve desde (x, y)
  with(p, f) { const k = this.lift(p); try { return f(); } finally { if (k) this.drop(); } }
  // a quién puede dar una bala además de a los de su copia: a todo el que veía por la escalera quien la disparó. Map de persona a lo que hay que correrla
  also(b) {
    const W = b.well; let M = null; for (const o of this.g.actors) { if (!o.alive || o === b.owner || !this.near(o.x, o.y)) continue; if (this.at(o.x, 0) === W.f && !this.sees(W, o)) { (M || (M = new Map())).set(o, 1e4); continue; } /* en el tramo de debajo: no le da */ let d = this.gap(W.x, W.y, o); if (!d && !W.d) continue; if (!d && this.at(o.x, 0) !== W.f) continue; d += W.d; if (!d) continue; (M || (M = new Map())).set(o, d); } return M;
  }
  // un punto de la otra copia, donde lo ve la cámara: lo usan la sangre y los fogonazos
  eye(x, y, V) { if (!V || !this.near(x, y)) return x; let vx = V.x; const M = this.moved; for (let i = 0; i < M.length; i += 2) if (M[i] === V) vx -= M[i + 1]; return x + this.gap(vx, V.y, { x, y }, 1); }
  // dónde se oye algo de otra planta: [x, y, cuánto llega, agudos]. null si es la misma
  ear(x, y, lx, ly) { const A = this.at(x, y), B = this.at(lx, ly); if (A === B) return null; const n = Math.abs(A.lv - B.lv), s = this.well(x, y), t = this.well(lx, ly), same = s && t && s.i === t.i && n === 1; return [x - A.dx + B.dx, y, same ? 0.75 : n === 1 ? 0.3 : 0.1, same ? 9000 : n === 1 ? 520 : 260]; }
  // ---------------------------------------------------------------- escalas de fuera: del suelo a un balcón o al tejado, y al revés
  acts(a) { if (a.veh || a.carry) return []; const out = []; for (const s of this.E) for (const up of [1, 0]) { const p = up ? s.a : s.b; if (Math.abs(p[0] - a.x) < 2 && Math.abs(p[1] - a.y) < 2) out.push({ id: `piso:${s.i}:${up}`, x: p[0], y: p[1], r: 1.5, l: up ? `Subir: ${s.n.toLowerCase()}` : 'Bajar a la calle', d: 1.4 }); } return out; }
  act(id, by) {
    const [, i, up] = String(id).split(':').map(Number), s = this.E[i], g = this.g; if (!s || !by.alive || by.downed) return ''; const p = up ? s.a : s.b; if (dist(p[0], p[1], by.x, by.y) > 2.6) return '';
    if (by.remote) { if (g.net && g.net.isHost) g.net.T.broadcast({ t: 'raid', k: 'esc', id: by.id, i, up }); } else this.climb(by, s, up);
    // los compañeros que van con él suben detrás, uno a uno
    let n = 0; for (const m of g.squad) { const o = m.a; if (!m.command || o.remote || !o.alive || o.downed || m.order.type !== 'follow' || m.L !== by || this.lv(o) !== this.lv({ x: p[0], y: p[1] }) || dist(o.x, o.y, p[0], p[1]) > 24) continue; this.Q.push({ m, s, up, at: g.time + 1.3 * ++n, end: g.time + 14 }); const q = this.Q[this.Q.length - 1]; q.o = m.order = { type: 'move', x: p[0], y: p[1], dir: up ? s.da : s.db }; m.path = null; m.repathT = 0; } return '';
  }
  climb(a, s, up, k = 0) {
    const g = this.g, W = g.world, [x, y] = up ? s.b : s.a, n0 = W.nearestNav(x, y, 1.5), [bx, by] = n0 >= 0 ? W.navXY(n0) : [x, y], d = up ? s.db : s.da + Math.PI, C = []; // sin saltar la baranda: solo sitios a la vista a ras de suelo
    if (k) for (const r of [0.8, 1.6, 2.4]) for (const q of [0, 0.9, -0.9, 1.6, -1.6]) { const n = W.nearestNav(bx + Math.cos(d + q) * r, by + Math.sin(d + q) * r, 0.5); if (n < 0) continue; const [u, v] = W.navXY(n); if ((up && s.box ? u > s.box[0] && u < s.box[2] && v > s.box[1] && v < s.box[3] : W.los(bx, by, 0.6, u, v, 0.6)) && !g.actors.some((o) => o.alive && dist(o.x, o.y, u, v) < 0.55)) C.push([u, v]); }
    const [tx, ty] = C[0] || [bx, by], dx = tx - a.x, dy = ty - a.y; g.audio?.foley?.('gear', a.x, a.y, 0.8); a.x = a.px = tx; a.y = a.py = ty; a.vx = a.vy = 0; a.aim = up ? s.db : s.da + Math.PI; a._wv = 0; const ai = a.ai; if (ai) { ai.path = null; ai.stuckT = 0; if (ai.trail) ai.trail.length = 0; } for (const m of g.ai) if (m.trail && m.trail.length && m.lead === a) m.trail.length = 0; g.noise(tx, ty, 6, 'step', a); g.events.emit('floor', a, dx, this.lv(a), dy);
  }
  tail() { const g = this.g, t = g.time; for (let i = this.Q.length - 1; i >= 0; i--) { const q = this.Q[i], o = q.m.a; if (!o.alive || o.downed || (q.m.order !== q.o && q.m.order.type !== 'hold')) { this.Q.splice(i, 1); continue; } const p = q.up ? q.s.a : q.s.b; if (t < q.at || (dist(o.x, o.y, p[0], p[1]) > 2.4 && t < q.end)) continue; this.Q.splice(i, 1); this.climb(o, q.s, q.up, i + 1); q.m.order = { type: 'follow' }; q.m.path = null; q.m.repathT = 0; } }
}
