// Operaciones de mina, mortero, vehículos aparcados, emboscada, dron y escolta, de principio a fin y sin navegador.
import v8 from 'node:v8';
import vm from 'node:vm';
import { informe } from './comprobar.mjs';
import { pasos } from './headless.mjs';
import { opera, escena, sigue } from './frente.mjs';
import { Ops, plan } from '../js/war/ops.js';
v8.setFlagsFromString('--expose_gc'); const gc = vm.runInNewContext('gc'); // cada partida son decenas de MB
export default function () {
  const R = informe('Operaciones nuevas');
  { const X = opera('minas'), o = X.op.main[0], L = X.w.mines.filter((m) => m.c === o.c); for (const m of L) { X.va(m.x + 0.8, m.y, 14, () => m.st > 0); const q = X.g.mines.acts(X.g.P)[0]; if (!q) continue; X.g.inp.keys.add('KeyF'), X.g.inp.press.add('KeyF'); X.va(m.x + 0.8, m.y, 8, () => m.st === 2); X.g.inp.keys.clear(); } X.va(L[0].x, L[0].y + 6, 2); R.si(o.s === 1 && L.every((m) => m.off), 'minas: buscadas a pie y desactivadas una a una, la carretera queda limpia', `${L.length} minas`); }
  gc();
  { const X = opera('mortero', {}, (u) => u.type === 'gar'), o = X.op.main[0], i = X.w.inst(o.inst), M = X.g.fires.get(o.m); X.va(i.gate[0][0], i.gate[0][1], 6); let serv = 0, n = 0; const f0 = M.stock.he, a = Math.atan2(i.gate[0][1] - M.y, i.gate[0][0] - M.x), px = M.x + Math.cos(a) * 92, py = M.y + Math.sin(a) * 92; X.va(px, py, 110, () => { if (M.user) serv = 1; n = f0 - M.stock.he; return n >= 3; }); R.si(o.at && serv && n >= 3, 'mortero: un miliciano lo sirve y tira sobre quien han visto', `${n} granadas`); X.limpia(); X.va(M.x + 0.9, M.y + 0.5, 3); const q = X.O(); R.si(q && q.l === 'Inutilizar el mortero', 'y de cerca se puede inutilizar'); X.haz(q); X.va(M.x, M.y + 4, 2); R.si(M.dead && o.s === 1, 'inutilizado, el objetivo se cumple'); }
  gc();
  { const X = opera('parque', {}, (u) => u.side === 1 && u.type !== 'gar'), o = X.op.main[0], i = X.w.inst(o.inst); const u = X.w.units.find((q) => q.vehs.includes(o.v[0])); X.va(u.x, u.y + 9, 5); X.limpia(); let k = 0; for (; k < 6 && !o.s; k++) { const c = o.v.map((id) => X.g.front.cars.get(id)).find((v) => v && X.g.front.runs(v)); X.va(c.x, c.y + c.rad + 0.5, 1); const q = X.S.acts().find((a) => a.id !== 'salir'); if (!q) { X.va(u.x + k * 6, u.y + 6, 3); continue; } X.g.inp.keys.add('KeyF'), X.g.inp.press.add('KeyF'); X.va(c.x, c.y + c.rad + 0.5, 7, () => (X.S.fuses || []).length > 0); X.g.inp.keys.clear(); X.va(q.x, q.y - 30, 18, () => !(X.S.fuses || []).length); X.va(q.x, q.y - 30, 2); } R.si(o.s === 1 && o.bad >= o.need, 'parque: las cargas dejan inservibles los vehículos aparcados', `${o.bad} de ${o.v.length} en ${i.name}`); }
  gc();
  { const X = opera('caza', {}, (u) => u.side === 1 && u.type !== 'gar'), o = X.op.main[0], u = X.w.unit(o.u); const st0 = u.st; X.va(20, 980, 160); const anda = u.st === 'move' && u.route; for (const m of u.men) { const ai = X.g.front.men.get(m.id); if (ai) ai.a.alive = false; m.st = 2; } X.va(20, 980, 4); R.si(st0 === 'home' && anda && o.s === 1, 'caza: la patrulla espera, sale por su ruta y, eliminada, se cumple', u.name); }
  gc();
  { const X = opera('dron', { seed: 77 }), o = X.op.main[0]; X.va(o.x, o.y + 1, 3); const q = X.O(); X.haz(q); const h = o.held; const d = X.sale(); R.si(q && q.l === 'Sacar la memoria' && h && d && d.st === 'exito', 'dron: se saca la memoria y se gana al salir con ella'); const Y = opera('dron', { seed: 77 }, (u) => u.side === 1 && u.type === 'inf'), p = Y.op.main[0], e = Y.w.units.find((u) => u.type === 'inf'); e.x = p.x; e.y = p.y; e.st = 'halt'; e.wait = 1e9; e.route = null; Y.va(20, 980, 85, () => p.s); R.si(p.s === 2, 'y si la milicia llega antes y nadie la echa, se la lleva'); }
  gc();
  { const X = opera('escolta', { f: () => true }, (u) => u.side === 0); R.si(X === null, 'escolta: no se propone sin una posición propia a la que ir'); const g = escena({}, (u) => u.side === 0), w = g.war, i = w.insts.find((q) => q.kind === 'control' && w.T.route(1000, 512, q.gate[0][0], q.gate[0][1], 'wheels')); for (const q of w.insts) if (q.kind !== 'fob') { if (q !== i) q.gone = true; const G = w.unit(q.gar); if (G) w.kill(G); } i.side = 0; let op = null; for (let k = 0; k < 40 && !op; k++) op = plan(w, 8, k).find((q) => q.type === 'escolta'); let ok = 0; if (op) { new Ops(g, op); for (let k = 0; k < 900 && !op.main[0].s; k++) pasos(g, 60, () => sigue(g, 20, 980, 0)); ok = op.main[0].s; } R.si(op && ok === 1, 'con una, el convoy sale solo y llega', op && op.ctx.slice(0, 70)); }
  return R.fin();
}
