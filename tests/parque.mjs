// El parque móvil de la milicia: sus vehículos están aparcados en sus sitios, y todo lo que mandan sale de ahí y hace el camino. Sin navegador.
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { inmortal } from './andar.mjs';
const D = Math.hypot;
export default function () {
  const R = informe('Karzhán: los vehículos de la milicia'), nueva = (o = {}) => { const g = partida(Object.assign({ map: 'karz' }, o)), P = g.player.a; inmortal(P); for (const m of g.squad) inmortal(m.a); return g; };
  const g = nueva(), L = g.lib, P = g.player.a, O = L.pool, lleva = (x, y) => { P.x = P.px = x; P.y = P.py = y; g.stream.prime(x, y); pasos(g, 45); }, foe = () => g.vehicles.list.filter((v) => v.pool);
  R.si(O.all.length > 45 && O.all.every((q) => !L.mine(q.s)), 'cada vehículo suyo tiene un sitio desde el principio', `${O.all.length} en ${new Set(O.all.map((q) => q.s)).size} sectores`);
  // una base de cerca: aparcados, y al volver siguen donde estaban
  const S = L.sec(37), par = () => foe().filter((v) => D(v.x - S.x, v.y - S.y) < 120); lleva(S.x, S.r[1] - 60); lleva(S.x, S.r[3] + 60); const A = par().map((v) => [v.type, Math.round(v.x), Math.round(v.y)]).sort(); R.si(A.length >= 2, 'en una base se ven aparcados', JSON.stringify(A)); lleva(300, 9000); pasos(g, 300); R.si(!par().length, 'lejos no gastan nada'); lleva(S.x, S.r[1] - 60); lleva(S.x, S.r[3] + 60); R.igual(par().map((v) => [v.type, Math.round(v.x), Math.round(v.y)]).sort(), A, 'y al volver siguen en el mismo sitio');
  // si se destruye, ya no lo tienen
  { const v = par()[0], n = O.all.length; v.dead = 1; pasos(g, 60); R.si(O.all.length === n - 1, 'el que se destruye, no vuelve'); }
  // refuerzos: salen de otro sector y hacen todo el camino
  lleva(300, 9000); const T = L.sec(8), w = L.launch('c_tech', T.x, T.y, { sec: 8, not: 8 }), src = L.sec(w.src), q = O.get(w.q); R.si(w && w.q && src.id !== 8 && q.o, 'los refuerzos salen de otro sector suyo', `${src.n}, a ${Math.round(D(src.x - T.x, src.y - T.y))} m, un ${q.t}`); let salto = 0, x = w.x, y = w.y; const d0 = D(w.x - src.x, w.y - src.y); for (let k = 0; k < 20; k++) { pasos(g, 30); salto = Math.max(salto, D(w.x - x, w.y - y)); x = w.x; y = w.y; } R.si(d0 < 150 && salto < 12, 'desde donde estaba aparcado, sin saltos', `sale a ${Math.round(d0)} m del centro; ${salto.toFixed(1)} m por medio segundo como mucho`);
  { const r = w.R, e = r[Math.floor(r.length * 0.6)]; let n = 0; w.d = Math.max(w.d, w.l * 0.6 - 420); lleva(e[0] + 25, e[1] + 25); let visto = 0; for (let k = 0; k < 90 && !w.G; k++) { pasos(g, 30); n++; } visto = w.G ? L.near(w.x, w.y) : 0; const v = O.car(w); R.si(w.G && v && v.driver && visto > 100, 'cerca de alguien es un vehículo de verdad que ya venía', w.G && `aparece a ${Math.round(visto)} m, con ${w.G.up.length} a bordo`); const vx = v ? v.x : 0, vy = v ? v.y : 0; pasos(g, 60 * 6); R.si(v && D(v.x - vx, v.y - vy) > 30, 'y sigue su camino', v && `${Math.round(D(v.x - vx, v.y - vy))} m en 6 s`); }
  R.si(!L.s.msg.some((m) => /motor|refuerzos|blindado|technical/i.test(m.t)), 'sin avisos de lo que hace el enemigo', L.s.msg.map((m) => m.t).join(' | ').slice(0, 200));
  // con jugadores delante: los hombres de allí se suben al que tienen aparcado
  { const h = nueva(), M = h.lib, U = h.player.a, C = M.sec(37); const ir = (x, y) => { U.x = U.px = x; U.y = U.py = y; h.stream.prime(x, y); pasos(h, 45); }; ir(C.x, C.r[1] - 70); ir(C.x, C.r[3] + 70); for (const m of M.alive(37, true)) { m.a.health.hit = () => ({ pen: false, prot: '', dmg: 0 }); m.know = null; m.perceive = () => {}; } const n0 = h.actors.length, k0 = h.vehicles.list.length, W = M.launch('c_tech', U.x, U.y, { from: 37 }); R.si(W && W.G && h.actors.length === n0 && h.vehicles.list.length === k0, 'en una base con jugadores al lado nadie aparece: suben los de allí', W && `${W.G.up.length} hombres, ${W.k}`); if (W && W.G) { let sube = 0; const v = M.pool.car(W); for (let k = 0; k < 60 && sube < 2; k++) { pasos(h, 60); sube = W.G.up.filter((m) => m.a.veh === v).length; } R.si(sube >= 2, 'y se montan en el vehículo aparcado', `${sube} a bordo`); }
    for (const q2 of M.pool.all.slice()) if (q2.s === 37) M.pool.lost(q2); for (const m of M.alive(37, true)) m.visible = true; R.si(!M.launch('c_tech', U.x, U.y, { from: 37 }), 'sin vehículos ni gente, no sale nada'); }
  // se guarda
  { const d = JSON.parse(JSON.stringify(L.pack())), h = nueva({ war: d }); pasos(h, 30); R.si(d.pool.length === O.all.length && h.lib.pool.all.length === d.pool.length && h.lib.pool.all.every((k) => !k.o) && !d.veh.some((k) => k[0] === 'bmp1'), 'el parque se guarda con la partida', `${(JSON.stringify(d).length / 1024).toFixed(1)} KB`); }
  return R.fin();
}
