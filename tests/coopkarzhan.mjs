// Karzhán con dos navegadores: la partida arranca para los dos, el invitado usa el mapa, y los relevos llegan a su máquina
import { informe } from './comprobar.mjs';
import { servidor, sala, espera, G } from './navegador.mjs';
export default async function () {
  const R = informe('Karzhán en cooperativo · dos navegadores'), srv = await servidor(), { A, B, cerrar } = await sala(srv.url, { map: 'karz' }); const pronto = async (p, f, a, n = 80) => { for (let i = 0; i < n; i++) { if (await G(p, f, a)) return true; await A.waitForTimeout(400); } return false; };
  try {
    await espera(A, 1); R.si(await pronto(B, () => window.__game.warView && window.__game.warView.crew && window.__game.warView.crew.L.length), 'el invitado recibe la base, el frente y la gente'); const eq = (p) => G(p, () => window.__game.warView.crew.L.map((m) => [m[1], m[2], m[3]].join()).join(' ')); R.igual(await eq(A), await eq(B), 'los dos ven a la misma gente', await eq(A));
    await G(A, () => { for (const h of window.__game.hostiles) h.update = () => {}; });
    // el invitado abre su mapa y manda a uno de la reserva con el equipo
    await B.keyboard.press('KeyM'); R.si(await pronto(B, () => !document.getElementById('mapov').hidden, null, 20), 'el invitado abre el mapa de la región'); await B.waitForTimeout(700); if (process.env.FOTOS) await B.screenshot({ path: process.env.FOTOS + '/coopkarz.png' }); await B.keyboard.press('KeyM');
    const q = await G(B, () => { const g = window.__game, m = g.warView.crew.L.find((k) => !k[3] && k[4] === 'ok'); if (!m) return ''; g.net.toHost({ t: 'lib', by: g.player.a.id, o: { a: 'crew', id: m[0], to: 'team' } }); return m[1]; }); R.si(q && await pronto(B, (n) => window.__game.squad.some((m) => m.name === n && m.a.alive), q, 60), 'suma a uno de la reserva y aparece en las dos máquinas', q); R.si(await G(A, (n) => window.__game.squad.some((m) => m.name === n), q), 'también en la del anfitrión');
    // cae el invitado, en su máquina, que es quien lo decide: vuelve en unos segundos, relevado
    await G(B, () => { const a = window.__game.player.a; a.health.dead = true; a.die(0, null); }); R.si(await pronto(A, () => !window.__game.humans[1].alive, null, 60), 'el invitado cae'); await espera(A, 9); R.si(await pronto(B, () => window.__game.player.a.alive, null, 60), 'y vuelve relevado en su máquina');
    R.si(await pronto(B, () => window.__game.warView.crew.L.some((m) => m[4] === 'fuera')), 'quien le ha relevado queda descansando'); R.igual([...A.errores, ...B.errores], [], 'sin errores en ninguna consola');
  } finally { await cerrar(); srv.cerrar(); }
  return R.fin();
}
