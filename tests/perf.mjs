// Tiempo por paso de la simulación (presupuesto a 60 por segundo: 16,7 ms, a repartir con el dibujo). No aprueba ni suspende.
import { partida, DT } from './headless.mjs';
import { stepWorld } from '../js/sim/game.js';
import { AI, Squad } from '../js/sim/ai.js';
import { Actor } from '../js/sim/actors.js';
import { RNG } from '../js/core/util.js';
const g = partida({ seed: 4242, diff: 'elite' }), W = g.world, r = new RNG(12345); g.player.a.health.hit = () => ({ pen: false, prot: '', part: 'thorax', dmg: 0 });
const mas = (n) => { let sq; for (let i = 0; i < n; i++) { if (i % 4 === 0) sq = g.squads['x' + g.ai.length + i] = new Squad(g, 'x' + i); let x, y; do { x = r.range(5, 165); y = r.range(4, 124); } while (!W.nav[W.navCell(x, y)]); const a = new Actor(g, { team: 1, x, y, dir: 0, guns: ['akm'], kit: 'militia', armor: {}, mags: 9 }), ai = new AI(g, a, { dir: 0, wpn: 'akm', st: 'idle' }, sq); g.addActor(a); g.ai.push(ai); g.hostiles.push(ai); } };
const mide = (que, combate) => { const T = []; for (let i = 0; i < 480; i++) { if (combate && i % 60 === 0) for (const h of g.hostiles) if (h.a.alive) { h.know = { x: g.player.a.x, y: g.player.a.y, vx: 0, vy: 0, t: g.time, seen: true, conf: 1 }; h.squad.engaged = true; if (h.state !== 'combat' && h.state !== 'reposition') h.enterCombat(); } const t = performance.now(); stepWorld(g, DT, g.inp); T.push(performance.now() - t); } T.sort((a, b) => a - b); console.log(`${String(g.actors.filter((a) => a.alive).length).padStart(4)} personajes · ${que.padEnd(8)} medio ${(T.reduce((a, b) => a + b) / T.length).toFixed(2)} ms · p95 ${T[Math.floor(T.length * 0.95)].toFixed(2)} · máx ${T.at(-1).toFixed(1)}`); };
for (const n of [0, 60, 120]) { mas(n); mide('calma', false); mide('combate', true); }
