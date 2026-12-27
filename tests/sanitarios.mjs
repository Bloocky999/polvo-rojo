// Sanitarios en las demás unidades, tamaño del equipo y partidas guardadas de Karzhán
import { team } from '../js/war/crew.js';
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { Territory } from '../js/world/territory.js';
import { Campaign, CREW_MAX } from '../js/war/campaign.js';
import { War } from '../js/war/war.js';
import { GROUPS, UNITS } from '../js/sim/zeusCat.js';
import { RADIO } from '../js/war/relay.js';
import { SQUAD_MAX, buildLoadout } from '../js/sim/items.js';
import { memoryStore, Saves } from '../js/core/saves.js';
import { inmortal } from './andar.mjs';
export default async function () {
  const R = informe('Sanitarios, tamaño del equipo y guardado de Karzhán'), vivos = (u) => u.men.filter((m) => m.st < 2), med = (L) => L.some((m) => m.r === 'medic');
  const T = new Territory(4242, 1024), c = Campaign.create(T, { diff: 'veterano' });
  { const U = c.w.units.filter((u) => !u.dead && u.side === 0 && vivos(u).length > 2), M = c.w.units.filter((u) => !u.dead && u.side === 1 && vivos(u).length > 2); R.si(U.length && U.every((u) => med(u.men)), 'campaña: cada unidad propia tiene médico', `${U.length} unidades`); R.si(M.every((u) => med(u.men)), 'y cada una de la milicia, sanitario', `${M.length} unidades` + M.filter((u) => !med(u.men)).map((u) => `; ${u.type} ${u.st} ${u.men.map((m) => m.w + (m.r || '') + m.st)}`)); }
  { const d = c.w.save(); for (const u of d.units) { delete u.med1; delete d.docs; for (const m of u.men) if (m.r === 'medic') delete m.r; } const w = War.load(T, d); R.si(w.units.filter((u) => !u.dead && u.side === 0 && vivos(u).length > 2).every((u) => med(u.men)), 'una campaña guardada antes también los recibe'); }
  { const G = Object.entries(GROUPS).filter(([, q]) => q.side < 2 && q.u.length > 2), A = Object.values(RADIO).flat().filter((q) => q[5] && q[5].men); R.si(G.every(([, q]) => q.u.some((k) => UNITS[k].r === 'medic')) && A.length && A.every((q) => q[5].men.includes('s_med')), 'todos los grupos de Karzhán, Zeus y la radio llevan uno', `${G.length} grupos, ${A.length} lanzamientos`); }
  // salen todos
  { const crew = c.ready.slice(1), cur = c.depart({ op: { id: 'x', name: 'x', type: 'x' } }, c.ready), g = partida({ map: 'terr', size: 1024, war: c.w.save(), roster: [{ name: 'Tú', role: 'rifle' }], crew }); R.si(c.ready.length === 6 && g.squad.length === 5, 'campaña: salen los seis del equipo, no cuatro', `${g.squad.length + 1} de ${c.ready.length}`); void cur; R.si(CREW_MAX === 10 && SQUAD_MAX === 8, 'el límite sube: 8 salen a la vez y 10 en plantilla'); const D = g.squad.map((m) => m.a), s = D.every((a, i) => D.every((b, k) => i === k || Math.hypot(a.x - b.x, a.y - b.y) > 0.6)); pasos(g, 60); R.si(s && g.squad.every((m) => m.a.alive), 'cada uno en su sitio al empezar'); }
  // el sanitario cura y levanta, en los dos bandos
  const g = partida({ map: 'karz' }); inmortal(g.player.a); pasos(g, 30); const P = g.player.a; for (const h of g.hostiles.slice()) g.zeus.gone(h.a); for (const m of g.squad.slice()) { m.a.x = m.a.px = P.x - 60; m.order = { type: 'hold', x: P.x - 60, y: P.y, dir: 0 }; }
  const tumba = (a) => { a.health.blood = 3400; a.health.bleeds.push({ part: 'legL', rate: 12, heavy: true }); a.health.p.thorax = 18; };
  for (const [k, n] of [['g_squad', 'la escuadra'], ['c_squad', 'el pelotón de la milicia']]) {
    for (const q of (g.troops || []).slice()) g.zeus.gone(q.a); const G = g.zeus.squad(k, P.x + 70, P.y - 40, 0); if (!G) { R.si(false, 'sale ' + n); continue; } pasos(g, 40); const M = G.ais.find((q) => q.role === 'medic'), V = G.ais.find((q) => q.role !== 'medic' && q.role !== 'leader'); tumba(V.a); pasos(g, 6); const caido = V.a.downed; let s = 0; while (s < 60 && (V.a.downed || V.a.health.bleeds.length) && V.a.alive) { pasos(g, 30); s += 0.5; }
    R.si(M && caido && V.a.alive && !V.a.downed && !V.a.health.bleeds.length, `el sanitario levanta a un caído (${n})`, `${s} s`);
  }
  // sin médico: otro aliado levanta al caído
  { for (const q of g.hostiles.concat(g.troops || [])) g.zeus.gone(q.a); const G = g.zeus.squad('g_fire', P.x + 70, P.y - 40, 0); pasos(g, 20); for (const q of G.ais.slice()) if (q.role === 'medic') g.zeus.gone(q.a); const V = G.ais.find((q) => q.role !== 'leader'); tumba(V.a); let s = 0; while (s < 90 && (V.a.downed || !s) && V.a.alive) { pasos(g, 30); s += 0.5; } R.si(V.a.alive && !V.a.downed, 'sin médico, otro soldado aliado levanta al caído', `${s} s`);
    const H = g.squad.slice(), [A, B] = H.filter((m) => m.role !== 'medic'), md = H.find((m) => m.role === 'medic'); for (const [i, m] of [[0, A], [1, B]]) { m.a.x = m.a.px = P.x - 6 - i * 4; m.a.y = m.a.py = P.y; m.order = { type: 'hold', x: m.a.x, y: P.y, dir: 0 }; } if (md) { md.a.health.dead = true; md.a.die(0, null); } tumba(A.a); s = 0; while (s < 90 && (A.a.downed || !s) && A.a.alive) { pasos(g, 30); s += 0.5; } R.si(A.a.alive && !A.a.downed, 'y en Falcon, con el médico muerto, lo hace un compañero', `${s} s`); }
  // dos médicos: con un herido va uno; con dos, uno a cada uno
  for (const dos of [0, 1]) { const h = partida({ seed: 4242 }), Q = h.player.a; inmortal(Q); for (const x of h.hostiles) x.a.alive = false; pasos(h, 60); const M = h.squad.find((m) => m.role === 'medic'), N = h.squad.find((m) => m !== M), o = h.squad.find((m) => m !== M && m !== N).a; N.role = N.a.role = 'medic'; N.a.setInventory(buildLoadout('medic')); tumba(o); if (dos) tumba(Q); let juntos = 0, t = 0; const quien = new Set(); for (; t < 3600 && (t < 30 || o.downed || (dos && Q.downed)); t++) { pasos(h, 1); if (M.medTarget && M.medTarget === N.medTarget && M.path && N.path) juntos++; for (const m of [M, N]) if (m.a.act && m.a.act.type === 'aid') quien.add(m.name); }
    R.si(!o.downed && juntos < 3 && quien.size === (dos ? 2 : 1), dos ? 'dos médicos y dos heridos: uno a cada uno' : 'dos médicos y un herido: solo va uno', `${(t / 60).toFixed(1)} s, ${[...quien].join(' y ')}`); }
  // Falcon en Reconquista: hasta ocho, y se guardan
  { const L = g.lib, f = L.s.fobs[0]; P.x = P.px = f.x + 1; P.y = P.py = f.y - 1; L.s.res = [900, 900, 900]; let n = 0, t = ''; for (let k = 0; k < 9; k++) { t = L.req(P, { a: 'buy', k: 'mate' }); if (/se une|listo/.test(t)) n++; } pasos(g, 60); R.si(g.squad.length === 7 && /No cabe/.test(t), 'Reconquista: Falcon crece hasta ocho', `${g.squad.length + 1}; después: ${t}`);
    const d = JSON.parse(JSON.stringify(L.pack())), g2 = partida({ map: 'karz', war: d, crew: team(d, 1) }); pasos(g2, 30); R.si(g2.squad.length === 7 && new Set(g2.squad.map((m) => m.name)).size === 7, 'y al continuar siguen todos', g2.squad.map((m) => m.name).join(', '));
    const v = JSON.parse(JSON.stringify(d)); for (const k of ['op', 'why', 'mates', 'nsq', 'offers', 'at']) delete v[k]; let e = ''; try { const g3 = partida({ map: 'karz', war: v }); pasos(g3, 60); } catch (q) { e = q.message; } R.si(!e, 'una partida guardada por una versión anterior también abre', e);
    const S = new Saves(memoryStore(), 1); await S.save('karzhan', d, { at: 1 }); let m = ''; try { Campaign.load(T, (await S.load('karzhan')).data); } catch (q) { m = q.message; } R.si(m === 'no es una campaña', 'y si algo intenta abrirla como campaña, se dice claro', m); }
  { const g4 = partida({ map: 'karz' }), Q = g4.player.a, L = g4.lib, f = L.s.fobs[0]; Q.x = Q.px = f.x + 2; Q.y = Q.py = f.y; for (const m of g4.squad) m.a.x = m.a.px = f.x + 1; L.s.res = [900, 900, 900]; for (let k = 0; k < 4; k++) L.req(Q, { a: 'buy', k: 'mate' }); pasos(g4, 120); g4.vehicles.sit(g4.vehicles.list.find((v) => v.type === 'humvee_gun'), 0, Q); let s = 0; while (s < 40 && !g4.squad.every((m) => m.a.veh)) { pasos(g4, 60); s++; } R.si(g4.squad.every((m) => m.a.veh), 'si no caben en tu Humvee, el resto sube a otro y te sigue', `${s} s, ${new Set(g4.squad.map((m) => m.a.veh)).size} vehículos`); }
  return R.fin();
}
