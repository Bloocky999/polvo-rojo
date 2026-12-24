// Repartir munición y pedirla: municionero del equipo, compañeros a los que les sobra, municioneros de otras unidades y cooperativo.
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { red } from './enlace.mjs';
import { inmortal } from './andar.mjs';
import { buildLoadout, spareAmmo, lowAmmo } from '../js/sim/items.js';
import { requestAmmo, askAmmo, BAG } from '../js/sim/resupply.js';
import { issueOrder } from '../js/sim/game.js';
const D = Math.hypot;
const pon = (g, a, x, y) => { const p = g.world.navXY(g.world.nearestNav(x, y, 8)); a.x = a.px = p[0]; a.y = a.py = p[1]; a.vx = a.vy = 0; };
const vacia = (a, n = 0) => { let k = 0; for (const it of a.inv.all()) if (it.def.magType === a.primary.w.magType && k++ >= n) it.parent.remove(it); a.syncMags(); };
const sinMun = (g) => { for (const m of g.squad) if (m.a.role === 'ammo') { m.a.role = m.role = 'rifle'; m.a.setInventory(buildLoadout('rifle')); } };
const paz = (g) => { for (const h of g.hostiles) h.a.alive = false; g.actors = g.actors.filter((a) => a.team === 0); g.ai = g.ai.filter((q) => q.a.team === 0); };
export default function () {
  const R = informe('Munición: repartirla y pedirla');
  // un compañero cualquiera al que le sobra
  { const g = partida({ seed: 77 }), P = g.player.a; inmortal(P); paz(g); sinMun(g); pasos(g, 30); vacia(P); const antes = g.squad.map((m) => [m, spareAmmo(m.a)]); R.si(lowAmmo(P), 'te quedas sin cargadores'); g.inp.press.add('KeyK'); pasos(g, 1); const w = g.squad.find((m) => m.supT === P); R.si(!!w, 'K la pide, y uno del equipo acude', w && w.name); let k = 0; for (; k < 60 * 30 && !spareAmmo(P); k++) pasos(g, 1); const n = spareAmmo(P), q = antes.find(([m]) => m === w); R.si(n > 0 && n <= 2 && spareAmmo(w.a) === q[1] - n && spareAmmo(w.a) >= 3, 'te da lo que le sobra y se queda con bastante', `${n} cargadores en ${(k / 60).toFixed(0)} s, a él le quedan ${spareAmmo(w.a)}`); pasos(g, 120); R.si(!w.supT, 'y vuelve a lo suyo');
    for (const m of g.squad) vacia(m.a, 1); vacia(P); R.si(requestAmmo(g, P) === null, 'si a nadie le sobra, no va nadie'); }
  // el municionero del equipo, para ti y para otro
  { const g = partida({ seed: 4242, crew: undefined }), P = g.player.a, m = g.squad[0], o = g.squad[1]; inmortal(P); paz(g); sinMun(g); m.a.role = m.role = 'ammo'; m.a.setInventory(buildLoadout('ammo')); pasos(g, 30); vacia(P, 3); issueOrder(g, 'ammo', 0, 0, P); R.si(m.supT === P, 'con municionero va él, aunque no vayas corto del todo'); const n0 = spareAmmo(P); for (let k = 0; k < 60 * 30 && spareAmmo(P) === n0; k++) pasos(g, 1); R.si(spareAmmo(P) === n0 + 3, 'y trae tres cargadores', `${n0} → ${spareAmmo(P)}`); pasos(g, 60); const n1 = spareAmmo(o.a); issueOrder(g, 'ammo', 0, 0, P, { v: o.a.id }); R.si(m.supT === o.a, 'también se le manda llevarla a un compañero'); for (let k = 0; k < 60 * 30 && spareAmmo(o.a) === n1; k++) pasos(g, 1); R.si(spareAmmo(o.a) > n1, 'y se la lleva', `${n1} → ${spareAmmo(o.a)}`); }
  // otras unidades: aliados y milicia, creados con Zeus
  for (const [u, s, l] of [['s_ammo', 's_rifle', 'aliado'], ['m_ammo', 'm_rpk', 'de la milicia']]) { const g = partida({ seed: 77 }), P = g.player.a, Z = g.zeus; P.ghost = true; for (const m of g.squad) { m.a.ghost = true; m.roe = 'hold'; } paz(g); sinMun(g); Z.use(); pasos(g, 5); const st = g.D.start, G = Z.group(u[0] === 'm' ? 1 : 0), a = Z.unit(u, st.x - 14, st.y, 0, G), b = Z.unit(s, st.x - 4, st.y, 0, G); b.a.guns[0].mags = []; let k = 0; for (; k < 60 * 40 && !b.a.guns[0].mags.length; k++) pasos(g, 1); R.si(b.a.guns[0].mags.length === 3 && a.a.ammoBag === BAG - 3, `el municionero ${l} lleva cargadores a uno de los suyos`, `${(k / 60).toFixed(0)} s, le quedan ${a.a.ammoBag}`); pasos(g, 90); R.si(!a.supT && a.state !== 'assist', 'y vuelve a su estado', a.state);
    if (u === 's_ammo') { for (const m of g.squad) vacia(m.a, 1); vacia(P); pon(g, P, a.a.x + 12, a.a.y); g.askAT = -99; askAmmo(g); R.si(a.supT === P, 'a él también se le puede pedir'); for (let j = 0; j < 60 * 30 && !spareAmmo(P); j++) pasos(g, 1); R.si(spareAmmo(P) === 3 && P.inv.all().some((i) => i.def.magType === 'stanag30'), 'y te da cargadores de tu arma', `${spareAmmo(P)}`); g.time = Math.max(g.time, 20); const e = Z.squad('g_base', st.x - 10, st.y, Math.PI); const M = g.emp(e.kit[0].id); M.gun.mags = []; for (let j = 0; j < 60 * 40 && !M.gun.mags.length; j++) pasos(g, 1); R.si(M.gun.mags.length > 0, 'en la base de fuego, lleva cintas al que sirve la ametralladora', `${M.gun.mags.length} cajas`); } }
  // cooperativo: el invitado pide y le llega
  { const C = red(2, { map: 'proc', seed: 77 }), [H, A] = C.G; try { for (const g of [H, A]) inmortal(g.player.a); paz(H); sinMun(H); C.pasos(60); vacia(A.player.a); C.pasos(60); A.askAT = -99; askAmmo(A); C.pasos(10); const w = H.squad.find((m) => m.supT && m.supT.owner === 1); R.si(!!w, 'red: el invitado la pide y acude uno del equipo', w && w.name); for (let k = 0; k < 40 && !spareAmmo(A.player.a); k++) C.pasos(60); R.si(spareAmmo(A.player.a) > 0, 'red: y le llega', `${spareAmmo(A.player.a)} cargadores`); R.si(!C.errores?.length, 'red: sin errores', (C.errores || []).join()); } finally { C.fin?.(); } }
  return R.fin();
}
