// Convoyes de la milicia: los vehículos están en su depósito desde que se planea la operación, y van de verdad de un sitio a otro. Y llevar a un
// miliciano desde Zeus como al propio operador. Sin navegador.
import v8 from 'node:v8';
import vm from 'node:vm';
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { inmortal } from './andar.mjs';
import { opera, sigue } from './frente.mjs';
v8.setFlagsFromString('--expose_gc'); const gc = vm.runInNewContext('gc'), D = Math.hypot, solo = (u) => u.side === 1 && u.type === 'convoy';
const autos = (X, u) => u.vehs.map((id) => X.g.front.cars.get(id)).filter((v) => v && !v.away && !v.asleep);
export default function () {
  const R = informe('Convoyes en su sitio, y control de un miliciano desde Zeus');
  { const X = opera('convoy', {}, solo), o = X.op.main[0], u = X.w.unit(o.u), A = X.w.inst(u.home), B = X.w.inst(o.inst), [ax, ay] = A.gate[0], [bx, by] = B.gate[0]; X.va(ax, ay + 18, 4); const L = autos(X, u), n = u.vehs.length; R.si(L.length === n && L.every((v) => D(v.x - ax, v.y - ay) < 130), 'a los 4 s de empezar, plantado delante del depósito, los vehículos ya están allí', `${L.length} de ${n}, a ${L.map((v) => D(v.x - ax, v.y - ay).toFixed(0)).join(', ')} m de la entrada`);
    X.va = (x, y, s, hasta) => { for (let k = 0; k < s; k++) { pasos(X.g, 60, () => sigue(X.g, x, y, 1)); if (hasta && hasta()) return true; } return !hasta; }; /* a partir de aquí, un observador al que no disparan */ const p0 = L.map((v) => [v.x, v.y]); X.va(ax, ay + 18, 30); R.si(L.every((v, k) => D(v.x - p0[k][0], v.y - p0[k][1]) < 1), 'y esperan allí, parados, hasta su hora'); u.opGo = 1; let salen = 0, mx = 0, dt = 0; const antes = new Map(L.map((v) => [v, [v.x, v.y]])); X.va(ax, ay + 18, 90, () => { for (const v of L) { const q = antes.get(v), d = D(v.x - q[0], v.y - q[1]); mx = Math.max(mx, d); antes.set(v, [v.x, v.y]); } salen = L.filter((v, k) => D(v.x - p0[k][0], v.y - p0[k][1]) > 25).length; dt += 1; return salen === n; }); R.si(salen === n && mx < 25, 'a su hora arrancan y se van rodando, sin saltos', `${salen} de ${n} en marcha a los ${dt} s`);
    X.va(20, 980, 400, () => o.s || D(u.x - bx, u.y - by) < 110); const cerca = D(u.x - bx, u.y - by); X.va(bx, by + 30, 60, () => o.s); R.si(o.s === 2, 'si nadie lo para, llega a su destino', `estaba a ${cerca.toFixed(0)} m`); }
  gc();
  { const X = opera('convoy', {}, solo), u = X.w.unit(X.op.main[0].u), [ax, ay] = X.w.inst(u.home).gate[0], Z = X.g.zeus; Z.use(); X.va(20, 980, 3); const lejos = autos(X, u).length; Z.on = true; Z.eye = { x: ax, y: ay }; X.va(20, 980, 8); const L = autos(X, u); R.si(!lejos && L.length === u.vehs.length, 'mirando el depósito desde la cámara de Zeus también están, aunque el operador ande lejos', `${L.length} de ${u.vehs.length}`); }
  gc();
  { const g = partida({ map: 'terr' }), Z = g.zeus, P = g.player.a; Z.use(); inmortal(P); g.ai.length = 0; g.hostiles.length = 0; const p = Z.spot(P.x, P.y + 8), q = Z.unit('m_akm', p[0], p[1]), a = q.a; a.low = true; a.blind = true; a.leanT = 1; const tot = a.gun.mag + a.gun.chamber + a.gun.mags.reduce((s, v) => s + v, 0), e = Z.possess(a); pasos(g, 2); R.si(e === '' && !a.low && !a.blind && !a.leanT, 'al llevar a un miliciano, el arma no se queda baja ni a ciegas'); const t2 = a.gun.mag + a.gun.chamber + a.gun.mags.reduce((s, v) => s + v, 0); R.si(a.inv && t2 === tot && a.inv.find((i) => i.def.kind === 'med') && a.grenadeCount > 0, 'y tiene inventario, con sus mismas balas', `${tot} → ${t2}`);
    a.gun.mag = 3; pasos(g, 1); g.inp.press.add('KeyR'); pasos(g, 1); pasos(g, 300); R.si(a.gun.mag >= 29, 'recarga con sus cargadores', `${a.gun.mag}`); const foe = P; foe.ghost = false; Z.shield = false; const an = Math.atan2(foe.y - a.y, foe.x - a.x); g.inp.wx = foe.x; g.inp.wy = foe.y; pasos(g, 40); const s = g.player.aimSolution ? g.player.aimSolution(a.x + Math.cos(an) * 60, a.y + Math.sin(an) * 60) : null; R.si(foe._visM && (!s || s.d < 30), 'apunta a la altura de quien tiene delante, como tu operador', s ? `${s.d.toFixed(0)} m` : ''); Z.release(); pasos(g, 30); R.si(g.player.a === P && g.ai.includes(q), 'y al soltarlo vuelve a su IA'); }
  return R.fin();
}
