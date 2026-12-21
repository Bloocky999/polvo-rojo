// Balística: penetración bala por bala como la referencia, letalidad a media distancia y nadie inmortal a quemarropa.
import { informe } from './comprobar.mjs';
import { REF, H, mundo } from './mundo.mjs';
import { Ballistics } from '../js/sim/ballistics.js';
import { WEAPONS, ammoW } from '../js/sim/weapons.js';
import { RNG, S } from '../js/core/util.js';
import { partida, DT } from './headless.mjs';
export default function () {
  const R = informe('Balística');
  { const [W] = mundo(4242), mr = Math.random, sn = S.next; Math.random = S.next = () => 0.999; const nop = () => {}, fx = new Proxy({}, { get: () => nop });
    const g = { world: W, actors: [], fx, audio: null, noise: nop, events: { emit: nop }, doors: null, emplacements: [], later: nop, breakGlassCell: nop }, res = {};
    for (const [w, am] of [['m4', 'm855'], ['m4', 'm995'], ['akm', 'ps'], ['pkm', 'lps'], ['g19', 'fmj9'], ['mk14', 'm993'], ['m1014', 'slug'], ['dshk', null]]) { const B = new Ballistics(g), q = new RNG(7), ends = []; for (let i = 0; i < 250; i++) { B.list.length = 0; const x = q.range(5, 195), y = q.range(5, 123), a = q.range(0, 6.283); B.fire({ id: 1, team: 0, x, y, health: {} }, am ? ammoW(WEAPONS[w], am) : WEAPONS[w], x, y, 1.4, a, 0, 1); const b = B.list[0]; for (let k = 0; k < 240 && B.list.length; k++) B.update(1 / 60); ends.push([+b.x.toFixed(3), +b.y.toFixed(3), Math.round(b.E)]); } res[w + '/' + am] = { hash: H(ends), alcance: +(ends.reduce((s, e) => s + e[2], 0) / 250).toFixed(1) }; }
    Math.random = mr; S.next = sn; for (const k in REF.penetracion) R.igual(res[k], REF.penetracion[k], `penetración ${k}: 250 balas contra muros reales, igual que la referencia`); }
  for (const [d, max] of [[0.7, 6], [3, 6], [18, 12]]) { const g = partida({ seed: 4242 }), a = g.player.a; let peor = 0, vivos = 0; const L = g.hostiles.filter((h) => !h.a.mount).slice(0, 10);
    L.forEach((h, i) => { const t = h.a; for (const o of g.actors) if (o !== a && o !== t && o.alive) { o.x = 5; o.y = 5; } t.x = t.px = a.x - d; t.y = t.py = a.y; t.crouch = false; t.aim = (i * Math.PI) / 5; g.index.rebuild(g.actors); let n = 0; const off = g.events.on('hit', (v) => { if (v === t) n++; });
      for (let s = 0; s < 60 && t.alive; s++) { a.aim = Math.PI + (S.next() - 0.5) * 0.02; a.gun.cd = 0; a.gun.mag = 30; a.gun.chamber = 1; a.gun.heat = 0; a.gun.jam = a.gun.hot = false; a.sprint = false; a.fire(0.004, t.aimZFrom(a), Math.max(1, d)); for (let k = 0; k < 6; k++) g.ballistics.update(DT); t.health.update(0.1); if (t.alive && t.health.dead) t.die(0, a); }
      off(); if (t.alive) vivos++; peor = Math.max(peor, n); t.x = 5; t.y = 5; });
    R.si(vivos === 0 && peor <= max, `a ${d} m, mirando en 10 direcciones: caen todos`, `como mucho ${peor} impactos`); }
  return R.fin();
}
