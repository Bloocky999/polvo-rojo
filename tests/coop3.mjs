// Tres navegadores: anfitrión, un invitado directo y otro por retransmisión. Movimiento, disparos, reparto por distancia,
// tráfico, final de partida y desconexión.
import { informe } from './comprobar.mjs';
import { servidor, salaDe, espera, G } from './navegador.mjs';
export default async function () {
  const R = informe('Cooperativo · tres navegadores, uno por retransmisión'), srv = await servidor(), { P: [A, B, C], cerrar } = await salaDe(srv.url, { diff: 'elite' }, [{ role: 'mg', mpName: 'Beto' }, { role: 'gren', mpName: 'Carla', relay: true }]);
  try {
    R.igual(await G(A, () => window.__game.net.T.list().map((L) => !!L.relay)), [false, true], 'uno entra directo y otro por el retransmisor');
    await G(A, () => { const g = window.__game; for (const h of g.hostiles) h.update = () => {}; for (const a of [...g.humans, ...g.squad.map((m) => m.a)]) a.health.hit = () => ({ pen: false, prot: '', part: 'thorax', dmg: 0 }); });
    const y = () => Promise.all([A, B, C].map((p) => G(p, () => window.__game.humans[1].y))); const y0 = await y(); await B.keyboard.down('KeyW'); await espera(B, 1.5); await B.keyboard.up('KeyW'); await espera(C, 1.2); await espera(A, 0.5); const y1 = await y();
    R.si(y0[1] - y1[1] > 2 && Math.max(...y1) - Math.min(...y1) < 0.02, 'el movimiento de un invitado llega igual a los otros dos', y1.map((v) => v.toFixed(3)).join(' / '));
    // disparos de un invitado, vistos por el otro
    await G(C, () => { const N = window.__game.net, f = N.remoteFire.bind(N); N.fires = 0; N.remoteFire = (a, m) => { if (a.id === 2) N.fires++; return f(a, m); }; }); await B.mouse.move(600, 150); await B.mouse.down(); await espera(B, 0.8); await B.mouse.up(); await espera(C, 1); const ti = [await G(B, () => window.__game.player.shots), await G(C, () => window.__game.net.fires)]; R.si(ti[0] > 3 && ti[0] === ti[1], 'los disparos de uno llegan todos al otro', ti.join(' → '));
    // reparto por distancia: se cuentan las muestras recibidas de cada personaje durante 4 s
    const lejos = await G(A, () => { const g = window.__game, H = g.hostiles.filter((h) => !h.a.mount); H[0].a.x = H[0].a.px = 8; H[1].a.x = H[1].a.px = g.humans[1].x - 40; H[1].a.y = H[1].a.py = g.humans[1].y; g.net.stats.tx = 0; window.__t0 = g.time; return [H[0].a.id, H[1].a.id]; }); await espera(A, 0.5);
    for (const p of [B, C]) await G(p, () => { const N = window.__game.net, f = N.ingest.bind(N); window.__m = {}; N.ingest = (a, t, s) => { window.__m[a.id] = (window.__m[a.id] || 0) + 1; return f(a, t, s); }; }); await G(A, () => { window.__game.net.stats.tx = 0; window.__t0 = window.__game.time; }); await espera(A, 4);
    const tr = await G(A, () => ({ kb: window.__game.net.stats.tx / 1024 / (window.__game.time - window.__t0), n: window.__game.actors.length })); for (const [n, p] of [['directo', B], ['retransmisión', C]]) { const m = await G(p, (ids) => ids.map((i) => window.__m[i] || 0), lejos); R.si(m[1] > 40 && m[0] >= 4 && m[0] < m[1] / 4, `${n}: el que está lejos llega con menos frecuencia, el cercano con toda`, `${m[0]} frente a ${m[1]} muestras`); }
    R.nota(`tráfico de instantáneas: ${tr.kb.toFixed(1)} KB por segundo de juego para los dos invitados, con ${tr.n} personajes`);
    const xs = await Promise.all([A, B, C].map((p) => G(p, (id) => window.__game.net.byId.get(id).x.toFixed(2), lejos[0]))); R.igual(xs, [xs[0], xs[0], xs[0]], 'y aun así todos acaban viendo al lejano en su sitio');
    // un invitado se va; los demás siguen
    await B.context().close(); await A.waitForFunction(() => window.__game.humans[1].gone, null, { timeout: 60000 }); await espera(C, 2); R.si(await G(C, () => window.__game.net.byId.get(2).gone && window.__game.running), 'si uno se va, los demás siguen y lo ven irse'); R.igual(await G(C, () => window.__game.net.syncs), 0, 'sin necesidad de puesta al día completa');
    await G(A, () => { const g = window.__game; for (const h of g.hostiles) if (h.a.alive) h.a.die(0, g.player.a); }); for (const p of [A, C]) await p.waitForFunction(() => window.__game.ended, null, { timeout: 90000 }); R.igual([await G(A, () => document.getElementById('endT').textContent), await G(C, () => document.getElementById('endT').textContent)], ['SECTOR DESPEJADO', 'SECTOR DESPEJADO'], 'final de partida para todos');
    R.igual([...A.errores, ...C.errores], [], 'sin errores en la consola');
  } finally { await cerrar(); srv.cerrar(); }
  return R.fin();
}
