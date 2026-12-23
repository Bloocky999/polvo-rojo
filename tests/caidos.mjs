// Malheridos: tendidos no disparan; si alcanzan una pared se sientan contra ella y entonces sí. Sin navegador.
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { inmortal } from './andar.mjs';
import { pista } from './vehiculos.mjs';
import { red } from './enlace.mjs';
import { SM } from '../js/world/materials.js';
const D = Math.hypot;
const muro = (g, x0, y0, x1, y1, h = 2.6) => { const W = g.world; W.rect(x0, y0, x1, y1, (i) => { W.top[i] = h; W.smat[i] = SM.CONCRETE || 1; W.block[i] = 1; W.lo[i] = W.hi[i] = 0; }); W.changed(x0, y0, x1, y1); };
const herido = (a) => { a.downed = true; a.crouch = true; a.health.blood = 3400; a.health.p.legL = 5; a.health.bleeds = []; };
export default function () {
  const R = informe('Caídos: tendidos no disparan, sentados contra una pared sí');
  for (const [quien, pared] of [['miliciano', 1], ['miliciano', 0]]) {
    const g = pista(), P = g.player.a; inmortal(P); P.x = P.px = 512; P.y = P.py = 905; if (pared) muro(g, 497, 898, 503, 898.4);
    const h = g.spawnHostile({ sq: 'H', x: 500, y: 901.6, dir: 0, wpn: 'akm', st: 'idle' }), a = h.a; inmortal(a); pasos(g, 5); herido(a); a.takeHit = () => null; h.state = 'wounded'; h.stateT = 0; h.path = null; let antes = 0, desp = 0, f0 = a.fire.bind(a); a.fire = (...q) => { const r = f0(...q); if (r) a.seated ? desp++ : antes++; return r; }; let n = 0, alt = 0; for (; n < 60 * 45; n++) { a.health.blood = 3400; pasos(g, 1); if (a.lying) alt = Math.max(alt, a.height); }
    if (pared) { R.si(a.seated && Math.abs(a.y - 898.69) < 0.12 && Math.abs(a.sit.look - Math.PI / 2) < 0.1, `${quien}: se arrastra a la pared y se sienta de espaldas a ella`, `a ${(a.y - 898.4).toFixed(2)} m del muro, mira a ${(a.sit ? a.sit.look : 0).toFixed(2)}`); R.si(antes === 0 && desp > 3, `${quien}: tendido no dispara; sentado, sí`, `${antes} y ${desp} tiros`); R.si(a.height > 0.9 && a.eyeZ > 0.8 && a.muzzleZ > 0.7, 'sentado asoma más que tendido', `${a.height} m`);
      R.si(Math.abs(Math.atan2(Math.sin(a.aim - a.sit.look), Math.cos(a.aim - a.sit.look))) < 1.25, 'solo gira de cintura'); a.downed = false; a.health.blood = 5000; a.health.p.legL = 65; h.state = 'combat'; pasos(g, 2); R.si(!a.sit && a.height > 1, 'si se recupera, se levanta'); }
    else R.si(!a.sit && antes + desp === 0, `${quien}: sin pared cerca se queda tendido y no dispara`, `${antes + desp} tiros`);
  }
  // del equipo, y arrastrarlo lo levanta de la pared
  { const g = pista(), P = g.player.a, m0 = partida({ map: 'terr' }).squad[0]; void m0; const g2 = partida({ map: 'terr' }), m = g2.squad[0], a = m.a, P2 = g2.player.a; g2.hostiles.length = 0; inmortal(P2); for (const q of g2.squad) if (q !== m) q.update = () => {}; const W = g2.world, L = [P2.x + 6, P2.y]; for (let k = 0; k < 4000; k++) { const t = k * 2.4, r = 3 + 30 * Math.sqrt(k / 4000), x = P2.x + Math.cos(t) * r, y = P2.y + Math.sin(t) * r; let ok = W.loadedAt(x - 4, y - 4) && W.loadedAt(x + 4, y + 4); if (ok) W.rect(x - 3, y - 3, x + 3, y + 3, (i) => { if (W.top[i] > 0.05) ok = false; }); if (ok && !g2.vehicles.list.some((v) => D(v.x - x, v.y - y) < 7)) { L[0] = x; L[1] = y; break; } } muro(g2, L[0] - 2, L[1] - 1.4, L[0] + 2, L[1] - 1, 1.1);
    a.x = a.px = L[0]; a.y = a.py = L[1] + 0.8; herido(a); m.state = 'wounded'; m.stateT = 0; m.path = null; for (let k = 0; k < 60 * 30 && !a.seated; k++) { a.health.blood = 3400; pasos(g2, 1); } R.si(a.seated, 'uno del equipo también, contra un murete'); P2.x = P2.px = a.x + 0.6; P2.y = P2.py = a.y + 0.9; pasos(g2, 2); const ok = g2.drag.ask(P2, a); pasos(g2, 3); R.si(ok && !a.sit && a.lying, 'si lo arrastras, deja de estar sentado'); }
  // red
  { const N = red(2); try { const [h, c] = N.G, m = h.squad[0], a = m.a, b = c.actors.find((q) => q.id === a.id); m.update = () => { a.updateSit(1 / 60); }; for (const q of N.G) inmortal(q.player.a); herido(a); a.sit = { x: a.x, y: a.y, look: 0, t: 0 }; N.pasos(260); R.si(b.sit && b.seated && Math.abs(b.height - 0.98) < 0.01, 'red: el invitado lo ve sentado'); a.sit = null; N.pasos(60); R.si(!b.sit, 'red: y cuando deja de estarlo'); R.igual(N.errores, [], 'red: sin errores'); } finally { N.fin(); } }
  return R.fin();
}
