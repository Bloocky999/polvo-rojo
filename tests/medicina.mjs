// Medicina: hemorragias, tratamientos, y curar a otro (que se queda quieto).
import { informe } from './comprobar.mjs';
import { partida, pasos, DT } from './headless.mjs';
import { Health, applyTreat } from '../js/sim/actors.js';
import { buildLoadout, mkItem } from '../js/sim/items.js';
export default function () {
  const R = informe('Medicina'), h = (b) => { const H = new Health({}); H.bleeds = b; return H; }, bl = (part, rate, heavy) => ({ part, rate, heavy, n: 1, age: 0 });
  { const H = h([bl('armL', 4, false)]); R.igual([H.canTreat('bandage', 'armL').ok, H.treat('bandage', 'armL'), H.bleeds.length], [true, 'Hemorragia leve cerrada', 0], 'venda: cierra una hemorragia leve'); }
  { const H = h([bl('legL', 12, true)]); H.treat('bandage', 'legL'); const g1 = H.bleeds[0].heavy; H.treat('bandage', 'legL'); R.igual([g1, H.bleeds[0].heavy], [true, false], 'venda sobre una grave: la primera frena, la segunda la deja en leve'); }
  { const H = h([bl('legL', 12, true), bl('thorax', 3, false)]); R.igual([H.canTreat('tourniquet', 'thorax').ok, H.treat('tourniquet', 'legL') && H.bleeds.map((b) => b.part)], [false, ['thorax']], 'torniquete: solo en extremidades y corta toda la hemorragia'); }
  { const H = h([]); H.p.legR = -5; R.igual([H.canTreat('ifak', 'legR').ok, H.canTreat('surgical', 'legR').ok], [false, true], 'extremidad destruida: hace falta cirugía'); H.treat('surgical', 'legR'); R.si(H.p.legR > 0 && H.max.legR < 65, 'cirugía: recuperada con menos máximo'); }
  { const H = h([bl('stomach', 14, true)]); let t = 0; while (!H.dead && t < 1200) { H.update(DT); t += DT; } R.si(H.dead && H.cause === 'hemorragia' && t > 120 && t < 400, 'una hemorragia grave sin tratar mata en minutos, no al instante', Math.round(t) + ' s'); const L = h([bl('armR', 3, false)]); for (let i = 0; i < 60 * 400; i++) L.update(DT); R.si(!L.dead && !L.bleeds.length, 'una leve se cierra sola'); }
  { const o = { health: h([]), downed: true }; o.health.blood = 3400; applyTreat(o, 'plasma', 'thorax'); R.si(!o.downed && o.health.blood === 4000, 'plasma: pone en pie a un caído'); }
  // el médico del equipo atiende al jugador, y el jugador no puede andar mientras
  { const g = partida({ seed: 4242 }), a = g.player.a; for (const q of g.hostiles) q.update = () => {}; pasos(g, 60); a.health.bleeds.push(bl('armL', 10, true)); const s = pasos(g, 1) && { x: a.x, y: a.y }; let tr = 0, mov = 0, t = 0; for (; t < 60 * 40 && a.health.bleeds.some((b) => b.heavy); t++) { const x = a.x; g.inp.keys.clear(); if (g.player.treated) { tr++; g.inp.keys.add('KeyS'); } pasos(g, 1); if (tr > 30 && g.player.treated) mov += Math.abs(a.y - s.y) > 0.02 ? 1 : 0; }
    R.si(!a.health.bleeds.some((b) => b.heavy) && tr > 30, 'el médico IA acude y corta la hemorragia grave del jugador', (t / 60).toFixed(1) + ' s'); R.igual(mov, 0, 'mientras te curan no te mueves aunque pulses'); }
  { const g = partida({ seed: 4242, role: 'medic' }), a = g.player.a, m = g.squad[0]; for (const q of g.hostiles) q.update = () => {}; m.a.health.bleeds.push(bl('legL', 12, true)); m.a.x = m.a.px = a.x + 1; m.a.y = m.a.py = a.y; const it = a.inv.find((i) => i.def.med === 'tourniquet') || (a.inv.add(mkItem('tourniquet')), a.inv.find((i) => i.def.med === 'tourniquet')), u = a.inv.count((i) => i.def.med === 'tourniquet'); const ok = a.startTreat(m.a, it, 'legL'); pasos(g, 5); const x = m.a.x; pasos(g, 60 * 5); R.si(ok && !m.a.health.bleeds.length && a.inv.count((i) => i.def.med === 'tourniquet') === u - 1, 'el jugador trata a un compañero IA y gasta el objeto'); }
  return R.fin();
}
