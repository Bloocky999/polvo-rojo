// Vehículos que se llevan por delante ametralladoras en trípode y morteros.
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { dist, angDiff } from '../js/core/util.js';
import { pista } from './vehiculos.mjs';
export default function () {
  const R = informe('Golpes a armas en trípode'); const caso = (kind, v0, lat = 0, type = 'humvee_cargo', user = 0) => {
    const g = pista(), P = g.player.a; for (const h of g.hostiles) h.update = () => {}; g.fires.tubes.length = 0; const v = g.vehicles.add({ type, x: 480, y: 900, h: 0 }), X = 480 + v.def.L / 2 + 3, M = kind === 'mort' ? g.fires.add({ x: X, y: 900 + lat, aim: 0.4, stock: { he: 5 } }) : g.trips.add({ kind, x: X, y: 900 + lat, dir: 0.4 }); let a = null; if (user) { a = P; a.x = a.px = M.x - 0.6; a.y = a.py = M.y; M.mount(a); } const d0 = M.stock ? M.face : M.dir, x0 = M.x, y0 = M.y; v.startEngine(); v.engine = 1; let peak = 0, vmin = 99; v.vx = v0; for (let k = 0; k < 60 * 4; k++) { if (k < (v0 < 2 ? 200 : 50)) { v.vx = Math.max(v.vx, v0 * 0.98); } else { v.ctl.brake = 1; } pasos(g, 1); if (M.k9) peak = Math.max(peak, Math.hypot(M.k9.vx, M.k9.vy)); vmin = Math.min(vmin, v.speed); } return { g, v, M, a, d: dist(M.x, M.y, x0, y0), giro: Math.abs(angDiff(M.stock ? M.face : M.dir, d0)), peak, over: !!M.over, dentro: (() => { const [lx, ly] = v.toLocal(M.x, M.y); return Math.abs(lx) < v.def.L / 2 && Math.abs(ly) < v.def.W / 2; })() }; };
  { const q = caso('m2t', 1.2); R.si(q.d > 0.2 && !q.over, 'a paso de hombre la empuja sin volcarla', `${q.d.toFixed(2)} m, giro ${(q.giro * 57.3).toFixed(0)}°`); }
  { const q = caso('m2t', 8), w = caso('m240', 8), z = caso('dshk', 8); R.si(q.over && w.over && w.peak > z.peak, 'a 30 km/h sale despedida y se vuelca; la ligera, más deprisa que la pesada', `M240 ${w.peak.toFixed(1)} m/s, M2 ${q.peak.toFixed(1)}, DShK ${z.peak.toFixed(1)}; ${w.d.toFixed(1)} / ${q.d.toFixed(1)} / ${z.d.toFixed(1)} m`); R.si(!q.M.free(), 'y volcada no la puede usar nadie');
    const P = q.g.player.a; P.x = P.px = q.M.x + 1; P.y = P.py = q.M.y; q.v.x -= 6; const ok = q.g.knock.lift(P, q.M); pasos(q.g, 170); R.si(ok && !q.M.over && q.M.free(), 'se endereza y vuelve a servir'); }
  { const c = caso('m2t', 5, 0), l = caso('m2t', 5, 1.15); R.si(l.giro > c.giro, 'de refilón gira más que de frente', `${(l.giro * 57.3).toFixed(0)}° frente a ${(c.giro * 57.3).toFixed(0)}°`); }
  { const q = caso('m2t', 6, 0, 'humvee_cargo', 1); R.si(!q.M.user && !q.a.mount, 'quien la manejaba la suelta'); }
  { const q = caso('mort', 6); R.si(q.over && q.d > 0.5, 'y al mortero le pasa lo mismo', `${q.d.toFixed(1)} m`); }
  { const q = caso('m240', 7, 0, 'bmp1'); R.si(q.over, 'un blindado también', q.M.ruin ? 'inservible' : ''); }
  return R.fin();
}
