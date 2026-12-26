// Cómo oye la milicia: por la puerta de la que sale el ruido y no por la pared, sorda un rato si han disparado en su cuarto, y más a quien va cargado.
import { informe } from './comprobar.mjs';
import { DUSK, pasos, mandos } from './headless.mjs';
import { newGame, buildWorld, deploy } from '../js/sim/game.js';
import { roomsOf } from '../js/sim/rooms.js';
import { leak, survey, deafDose, deafen, deafNow } from '../js/world/room.js';
import { loadNoise } from '../js/sim/actors.js';
export default function () {
  const R = informe('Oído'), g = newGame({ diff: 'veterano' }); g.mode = 'limpiar'; buildWorld(g, { map: 'proc', seed: 77, env: DUSK }); deploy(g, { roster: [{ name: 'J', role: 'rifle' }], me: 0, squadRoles: [] }); const W = g.world, P = g.player.a; g.inp = mandos(); g.overT = true; for (const h of g.hostiles.slice()) g.zeus.gone(h.a);
  // dos habitaciones con una puerta entre medias
  let q = null, D = null, A = null, B = null; for (let b = 1; b < W.bld.length && !D; b++) { q = W.bld[b] && roomsOf(g, b); if (!q) continue; for (const d of q.doors) { if (d.a < 0 || d.b < 0) continue; const a = q.in.find((r) => r.id === d.a), c = q.in.find((r) => r.id === d.b); if (a && c && W.transmission(a.cx, a.cy, c.cx, c.cy).tr < 0.4) { D = d; A = a; B = c; break; } } }
  R.si(D, 'hay dos habitaciones con una puerta entre medias'); const near = g.doors.list.filter((d) => D.d === d || Math.hypot(d.cx - (D.cx ?? D.x), d.cy - (D.cy ?? D.y)) < 1.2)[0]; if (near && !near.open) { near.locked = false; g.doors.setState(near, true, near.swing, false, null, true); pasos(g, 10); }
  const h = g.spawnHostile({ sq: 'X', x: A.cx, y: A.cy, dir: 0, wpn: 'akm', st: 'idle' }), dx = near ? near.cx : D.cx, dy = near ? near.cy : D.cy; let N = [B.cx, B.cy]; for (const [u, v] of [[0, 2.5], [0, -2.5], [2, 2], [-2, 2], [2, -2], [-2, -2], [1.5, 0], [0, 1.5]]) if (!W.losHard(h.a.x, h.a.y, 1.5, B.cx + u, B.cy + v, 1.5) && W.losHard(B.cx, B.cy, 1.5, B.cx + u, B.cy + v, 1.5)) { N = [B.cx + u, B.cy + v]; break; } /* fuera de la línea de la puerta */ h.set('idle'); h.stim = null; h.hear(...N, 16, 'step', P);
  const w = leak(W, ...N).to(h.a.x, h.a.y); R.si(w && Math.hypot(w.x - dx, w.y - dy) < 1.6, 'el ruido de la otra habitación sale por la puerta', w && `a ${Math.hypot(w.x - dx, w.y - dy).toFixed(1)} m del hueco`); R.si(h.stim && Math.hypot(h.stim.x - dx, h.stim.y - dy) < 2.2, 'y el miliciano mira hacia la puerta', h.stim && `a ${Math.hypot(h.stim.x - dx, h.stim.y - dy).toFixed(1)} m`);
  // sordera
  const S = survey(W, A.cx, A.cy), k = deafDose(W, A.cx, A.cy, 'akm', 0, 1), ks = deafDose(W, A.cx, A.cy, 'akm', 1, 1), kp = deafDose(W, A.cx, A.cy, 'g19', 0, 1); R.si(S.roof && S.rt[1] > 0.2 && S.rt[1] < 3, 'el cuarto mide lo que mide', `${S.area.toFixed(0)} m², ${S.rt[1].toFixed(2)} s de reverberación`); R.si(k > kp && kp > ks, 'ensordece más un fusil que una pistola, y casi nada con supresor', [k, kp, ks].map((v) => v.toFixed(3)).join(' / '));
  for (let i = 0; i < 12; i++) deafen(h.a, k * 1.5, g.time); const v = deafNow(h.a, g.time); R.si(v > 0.5, 'medio cargador en un cuarto le deja sordo', v.toFixed(2)); h.set('idle'); h.stim = null; h.hear(A.cx + 3, A.cy, 7, 'step', P); R.si(!h.stim, 'no oye unos pasos a tres metros'); R.si(deafNow(h.a, g.time + 30) === 0, 'y se le pasa');
  // carga
  const n0 = loadNoise(P, g.time), w0 = P.inv.weight; P.inv.weight = () => 44; const n1 = loadNoise(P, g.time + 2); P.inv.weight = () => 9; const n2 = loadNoise(P, g.time + 4); P.inv.weight = w0; R.si(n1 > 1.6 && n2 < 0.95 && n0 >= n2, 'cuanto más peso, más se le oye', [n2, n0, n1].map((v) => v.toFixed(2)).join(' · '));
  return R.fin();
}
