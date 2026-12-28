// Mina Claymore M18A1: 680 g de C4 detrás de setecientas bolas de acero de 3,2 mm que salen en un abanico de 60 grados. A 50 m el dibujo mide unos dos
// metros de alto y sigue siendo mortal; por detrás, el retroceso es peligroso a dos o tres metros. Se planta mirando a donde apuntas (G, como las granadas):
//   · con el mando (w: 0): el cable da para 30 m. Quien la ha puesto lo lleva en la mano y la hace saltar con el 9. Si se aleja más, el mando se queda en el
//     suelo junto a la mina, y se puede volver a coger
//   · con cable trampa (w: 1): un hilo cruzado delante. Lo hace saltar quien lo empuje, sea quien sea; andando despacio y sabiendo que está, se pasa por encima
// Las dos se recogen con F. Decide el anfitrión; en Karzhán se quedan donde están y se guardan con la partida.
import { dist, angDiff, srnd as rnd } from '../core/util.js';
import { mkItem } from './items.js';
export const FAN = Math.PI / 6, WIRE = 30, CLAY_W = { id: 'bola', name: 'Bolas de Claymore', v0: 1190, E0: 210, k: 0.027, dmg: 29, frag: 1, steel: true, loud: 0 };
const T = 2.6, AHEAD = 2.8, r2 = (v) => +v.toFixed(2);
export const inFan = (m, x, y, r = 30) => { const d = dist(m.x, m.y, x, y); return d < r && Math.abs(angDiff(Math.atan2(y - m.y, x - m.x), m.a)) < FAN; };
export class Claymore {
  constructor(g) { this.g = g; g.clays = this; this.pre = 'clay'; this.L = []; this.n = 0; this.at = new Map(); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  get(id) { return this.L.find((m) => m.id === id); }
  held(a) { return this.L.filter((m) => m.by === a.id && !m.w); }
  // dónde iría si la plantara ahora: a un paso, en el suelo libre
  spot(a, ang) { const W = this.g.world; for (const r of [0.75, 0.6, 0.45]) { const x = a.x + Math.cos(ang) * r, y = a.y + Math.sin(ang) * r, i = W.idx(x, y); if (i >= 0 && !W.block[i] && W.top[i] < 0.25) return { x, y, a: ang }; } return null; }
  // el hilo: cruza de lado a lado, hasta la pared o tres metros a cada lado
  string(x, y, ang) { const W = this.g.world; let u = AHEAD; for (; u > 0.6; u -= 0.3) { const i = W.idx(x + Math.cos(ang) * u, y + Math.sin(ang) * u); if (i >= 0 && !W.block[i] && W.los(x, y, 0.4, x + Math.cos(ang) * u, y + Math.sin(ang) * u, 0.4)) break; } const cx = x + Math.cos(ang) * u, cy = y + Math.sin(ang) * u, nx = -Math.sin(ang), ny = Math.cos(ang), [p, q] = this.g.traps.span(cx, cy, nx, ny, 3); return [cx + nx * p, cy + ny * p, cx - nx * q, cy - ny * q].map(r2); }
  // en la máquina de quien la pone
  place(a, ang, w) {
    const g = this.g; if (!a.alive || a.busy || a.downed || a.veh || a.trans || a.mount || a.carry) return false; const it = a.inv && a.inv.find((i) => i.def.id === 'claymore'), p = this.spot(a, ang); if (!it) return false; if (!p) { if (a === g.player.a) g.hud?.toast('Ahí no se puede clavar'); return false; }
    if (a.gun.reload >= 0) a.gun.reload = -1; a.aim = ang; a.act = null; a.startAct('plant', T, { two: 1, done: () => { if (!a.alive || !a.inv.find((i) => i === it)) return; a.inv.consume(it); const m = { x: r2(p.x), y: r2(p.y), a: +ang.toFixed(3), w: w ? 1 : 0, by: a.id }; if (this.auth) this.put(m); else g.net.toHost({ t: 'clay', k: 'put', m }); if (a === g.player.a) g.hud?.toast(w ? 'Cable tendido delante: no lo pises' : 'Puesta. Con el 9 salta, hasta 30 m'); } }); g.audio?.foley('gear', a.x, a.y, 0.8); return true;
  }
  put(m) { m.id = ++this.n; if (m.w) m.s = this.string(m.x, m.y, m.a); this.L.push(m); this.g.audio?.foley('selector', m.x, m.y, 0.8); this.tell({ k: 'put', m }); this.save(); return m; }
  tell(m) { const N = this.g.net; if (N && N.isHost) N.toReady(Object.assign({ t: 'clay' }, m)); }
  save() { const L = this.g.lib; if (L && L.s) L.s.clay = this.pack(); }
  pack() { return this.L.map((m) => [m.id, m.x, m.y, m.a, m.w, m.w ? 0 : m.by, m.s || 0]); }
  load(A) { this.L = (A || []).map((q) => ({ id: q[0], x: q[1], y: q[2], a: q[3], w: q[4], by: q[5], s: q[6] || undefined })); this.n = Math.max(this.n, 0, ...this.L.map((m) => m.id)); }
  // el 9: salta la que esté más cerca de donde miras
  fire(a, x, y) { const L = this.held(a); if (!L.length || a.downed || a.busy) return false; const m = L.sort((p, q) => dist(p.x + Math.cos(p.a) * 5, p.y + Math.sin(p.a) * 5, x, y) - dist(q.x + Math.cos(q.a) * 5, q.y + Math.sin(q.a) * 5, x, y))[0]; this.g.audio?.foley('selector', a.x, a.y, 1.4); if (this.auth) this.boom(m, a); else this.g.net.toHost({ t: 'clay', k: 'fire', id: m.id }); return true; }
  boom(m, by) { const i = this.L.indexOf(m), g = this.g; if (i < 0) return; this.L.splice(i, 1); this.at.delete(m.id); this.tell({ k: 'del', id: m.id }); this.save(); g.explosives.explode(m.x + Math.cos(m.a) * 0.06, m.y + Math.sin(m.a) * 0.06, 0.22, by || g.actors.find((a) => a.id === m.by) || null, 'clay', undefined, m.a); g.war && g.war.noise(m.x, m.y, 700, 0); }
  // red: lo que pide un invitado, y lo que cuenta el anfitrión
  onNet(m, from) {
    const g = this.g; if (this.auth) { if (m.k === 'put') { const a = g.net.byId.get(m.m.by); if (a && a.owner === from && dist(a.x, a.y, m.m.x, m.m.y) < 4) this.put({ x: m.m.x, y: m.m.y, a: m.m.a, w: m.m.w ? 1 : 0, by: a.id }); } else if (m.k === 'fire') { const q = this.get(m.id), a = q && g.net.byId.get(q.by); if (a && a.owner === from && a.alive) this.boom(q, a); } return; }
    if (m.k === 'put') { if (!this.get(m.m.id)) this.L.push(m.m); } else if (m.k === 'del') this.L = this.L.filter((q) => q.id !== m.id); else if (m.k === 'by') { const q = this.get(m.id); if (q) q.by = m.by; } else if (m.k === 'give') { const a = g.player.a; const it = mkItem('claymore'); if (a.inv && !a.inv.add(it)) g.loot.drop(a.x, a.y, it); }
  }
  // quién ha cruzado el hilo: se compara el lado en que estaba con el lado en que está
  tug(m, dt) {
    const g = this.g; if (m.f !== undefined) { if ((m.f -= dt) <= 0) this.boom(m); return; } const [ax, ay, bx, by] = m.s, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, M = this.at.get(m.id) || this.at.set(m.id, new Map()).get(m.id), cx = (ax + bx) / 2, cy = (ay + by) / 2; let hit = false;
    const pass = (k, x, y, r) => { const s = (x - ax) * uy - (y - ay) * ux, u = (x - ax) * ux + (y - ay) * uy, o = M.get(k); if (Math.abs(s) > 3) { M.delete(k); return false; } M.set(k, s); return u > -r && u < l + r && (Math.abs(s) < r || (o !== undefined && o * s < 0)); };
    for (const a of g.actors) { if (!a.alive || a.downed || a.gone || a.asleep || a.veh || a.ride || a.k9 || Math.abs(a.x - cx) > l + 4 || Math.abs(a.y - cy) > l + 4) continue; if (!pass('a' + a.id, a.x, a.y, 0.12) || (a.speed || 0) < 0.15) continue; if (a.team === 0 && ((a.speed || 0) < 1.75 || !a.human)) continue; hit = true; }
    for (const v of g.vehicles.list) { if (v.asleep || v.away || v.speed < 0.3 || Math.abs(v.x - cx) > l + 6 || Math.abs(v.y - cy) > l + 6) continue; for (const [i, X, Y] of [[0, 1, -1], [1, 1, 1], [2, -1, -1], [3, -1, 1]]) { const [x, y] = v.toWorld(X * v.def.L / 2, Y * (v.def.W / 2 - 0.1)); if (pass('v' + v.id + i, x, y, 0.05)) hit = true; } }
    if (hit) m.f = rnd(0.02, 0.06);
  }
  update(dt) {
    if (!this.auth) return; const g = this.g; if (g.lib && !this.ld) { this.ld = 1; if (g.lib.s.clay && !this.L.length) this.load(g.lib.s.clay); }
    for (const m of this.L.slice()) { if (m.w) { this.tug(m, dt); continue; } if (!m.by) continue; const a = g.actors.find((q) => q.id === m.by); if (!a || a.gone || !a.alive || dist(a.x, a.y, m.x, m.y) > WIRE + 1) { m.by = 0; this.tell({ k: 'by', id: m.id, by: 0 }); this.save(); if (a && a.alive) { if (a === g.player.a) g.hud?.toast('El cable no da más: el mando se queda junto a la mina'); else if (a.human) g.net?.link(a.owner)?.send({ t: 'optoast', x: 'El cable no da más: el mando se queda junto a la mina' }); } } }
  }
  // una explosión pegada la tumba o la hace saltar
  near(x, y, r) { if (!this.auth) return; for (const m of this.L.slice()) if (dist(m.x, m.y, x, y) < r) this.g.later(0.04 + rnd(0, 0.08), () => this.boom(m)); }
  acts(a) { if (a.veh || a.k9 || a.carry) return []; const out = []; for (const m of this.L) { if (Math.abs(m.x - a.x) > 1.6 || Math.abs(m.y - a.y) > 1.6) continue; const free = !m.w && !m.by; out.push({ id: 'clay' + (free ? 'm' : 'r') + m.id, x: m.x, y: m.y, r: 1.4, l: free ? 'Coger el mando de la Claymore' : 'Recoger la Claymore', d: free ? 0.5 : m.w ? 2.2 : 1.5 }); if (free) out.push({ id: 'clayr' + m.id, x: m.x - Math.cos(m.a) * 0.01, y: m.y, r: 0.55, l: 'Recoger la Claymore', d: 1.5 }); } return out; }
  act(id, by) {
    const g = this.g, m = this.get(+id.slice(5)); if (!m || !by.alive || by.downed || dist(m.x, m.y, by.x, by.y) > 2.6) return ''; if (id[4] === 'm') { m.by = by.id; this.tell({ k: 'by', id: m.id, by: by.id }); this.save(); return 'Tienes el mando: con el 9 salta'; }
    this.L.splice(this.L.indexOf(m), 1); this.tell({ k: 'del', id: m.id }); this.save(); if (by.remote) g.net.link(by.owner)?.send({ t: 'clay', k: 'give' }); else { const it = mkItem('claymore'); if (!(by.inv && by.inv.add(it))) g.loot.drop(by.x, by.y, it); } return 'Recogida';
  }
}
