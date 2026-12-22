// Puente entre una partida y la campaña: cómo entra el equipo guardado y qué se recoge al terminar. Solo en el anfitrión.
import { packInv, unpackInv } from '../sim/items.js';
import { TARGET } from '../world/territory.js';
// cambios del terreno: puertas tocadas, cristales, objetos rotos y dañados. Los cuerpos y el botín del suelo no se guardan
export function worldSave(g, old) {
  const hp = new Map(g.propHp); for (const [id, r] of g.refs) if (r.hp0 !== undefined && !g.brokenIds.has(id)) hp.set(id, r.hp); const tg = Object.assign({}, old && old.tg);
  for (const i of g.war.insts) { const T = TARGET[i.kind]; if (!T) continue; const L = (g.front.felled || []).filter((p) => p.type === T && p.x > i.r[0] && p.x < i.r[2] && p.y > i.r[1] && p.y < i.r[3]).map((p) => p.id); if (L.length) tg[i.id] = [...new Set((tg[i.id] || []).concat(L))]; }
  return { d: [...g.doors.log], g: [...g.brokenGlass], p: [...g.brokenIds], h: [...hp].map(([k, v]) => [k, Math.round(v)]), b: g.breaches.slice(), tg };
}
// antes de cargar ningún trozo: al instalarse, cada uno repone lo suyo
export function worldLoad(g, d) {
  if (!d) return; for (const b of d.b || []) g.breaches.push(b); for (const [k, v] of d.d) g.doors.log.set(k, v); for (const k of d.p) if (!g.brokenIds.has(k)) { g.brokenIds.add(k); g.brokenProps.push(k); } for (const [k, v] of d.h) g.propHp.set(k, v);
  const W = g.world; for (const c of d.g) { if (g.brokenGlass.has(c)) continue; g.brokenGlass.add(c); const k = (Math.floor(c / W.gw) >> 9) * W.C + ((c % W.gw) >> 9), L = g.stream.glass.get(k); L ? L.push(c) : g.stream.glass.set(k, [c]); }
}
// una instalación reparada vuelve a tener lo suyo en pie
export function repaired(d, inst) { if (!d || !d.tg || !d.tg[inst]) return; const L = new Set(d.tg[inst]); d.p = d.p.filter((k) => !L.has(k)); d.h = d.h.filter(([k]) => !L.has(k)); delete d.tg[inst]; }
// personaje ↔ ficha del equipo
export const wear = (a, m) => { if (!m) return; a.cid = m.id; if (m.inv) a.setInventory(unpackInv(m.inv)); if (m.H) { Object.assign(a.health.p, m.H.p); a.health.blood = m.H.b; if (m.H.pl !== undefined) a.health.plate = m.H.pl; } };
export const healthOf = (a) => { const H = a.health, p = {}; for (const k in H.p) p[k] = +Math.max(0, Math.min(H.p[k], H.max[k])).toFixed(1); return { p, b: Math.round(H.blood), pl: Math.round(H.plate) }; };
export function bringBack(g, done) {
  const ops = g.front.ops; g.front.flush(); const w = g.war; for (const u of w.units) { if (u.wait > 1e6) u.wait = 60; delete u.hold; delete u.fol; delete u.sent; delete u.opGo; delete u.route0; } const o = ops && ops.op.main[0];
  const crew = [...g.humans, ...g.squad.map((m) => m.a)].filter((a) => a.cid).map((a) => { const bag = a.bag; return { id: a.cid, dead: !a.alive, down: !!a.downed && a.alive, H: !a.alive ? null : a.remote && bag && bag.H ? bag.H : healthOf(a), inv: !a.alive ? null : a.remote ? (bag && bag.inv) || null : a.inv ? packInv(a.inv) : null, kills: a.kc || 0 }; });
  // reclutados sobre el terreno: los que vuelven en pie o heridos; quien no quepa en el equipo se queda en su unidad
  const rec = g.squad.filter((m) => m.a.rec && m.a.alive).map((m) => ({ name: m.name, role: m.a.role, u: m.a.rec.u, un: m.a.rec.un, m: m.a.rec.m, H: healthOf(m.a), inv: m.a.inv ? packInv(m.a.inv) : null, kills: m.a.kc || 0 }));
  return { rec, war: w.save(), world: worldSave(g, g.worldOld), crew, ext: ops ? { x: ops.ext.x, y: ops.ext.y } : null, done: Object.assign({}, done, { inst: o ? o.inst : 0 }) };
}
