const { G, waitGame } = require('./t_mp.js');
module.exports = async (A, B, errs) => {
  const ids = (pg) => G(pg, () => window.__game.actors.map((a) => [a.id, a.team, a.human ? 'H' : '', a.remote ? 'r' : '', a.x.toFixed(1), a.y.toFixed(1)].join(':')));
  const ia = await ids(A), ib = await ids(B);
  console.log('actores A', ia.length, 'B', ib.length, 'mismos ids/equipos:', JSON.stringify(ia.map((s) => s.split(':').slice(0, 3))) === JSON.stringify(ib.map((s) => s.split(':').slice(0, 3))));
  console.log('A:', ia.slice(0, 5).join(' '), '\nB:', ib.slice(0, 5).join(' '));
  await waitGame(A, 1.5);
  // B camina hacia el norte 2 s
  const pos = async () => ({ bLocal: await G(B, () => { const a = window.__game.player.a; return [a.x.toFixed(2), a.y.toFixed(2)]; }), bOnA: await G(A, () => { const a = window.__game.humans[1]; return [a.x.toFixed(2), a.y.toFixed(2)]; }), aLocal: await G(A, () => { const a = window.__game.player.a; return [a.x.toFixed(2), a.y.toFixed(2)]; }), aOnB: await G(B, () => { const a = window.__game.humans[0]; return [a.x.toFixed(2), a.y.toFixed(2)]; }) });
  console.log('antes', JSON.stringify(await pos()));
  await B.keyboard.down('KeyW'); await A.keyboard.down('KeyA'); await waitGame(B, 2); await B.keyboard.up('KeyW'); await A.keyboard.up('KeyA'); await waitGame(B, 0.6);
  console.log('después', JSON.stringify(await pos()));
  console.log('A estado', JSON.stringify(await G(A, () => { const g = window.__game, N = g.net, h = g.humans[1]; return { size: N.byId.size, same: N.byId.get(h.id) === h, nb: (h.nb || []).length, off: N.off, t: g.time.toFixed(2), last: h.nb && h.nb.length ? h.nb[h.nb.length - 1].t : null }; })));
  // B dispara 1 s; A cuenta los disparos que le llegan
  await G(A, () => { const N = window.__game.net, f = N.remoteFire.bind(N); N.fires = 0; N.remoteFire = (a, m) => { N.fires++; return f(a, m); }; });
  await G(B, () => { const N = window.__game.net, f = N.remoteFire.bind(N); N.fires = 0; N.remoteFire = (a, m) => { N.fires++; return f(a, m); }; });
  await B.mouse.move(700, 200); await B.mouse.down(); await waitGame(B, 1); await B.mouse.up(); await waitGame(B, 0.5);
  console.log('disparos B:', await G(B, () => window.__game.player.shots), '· recibidos en A:', await G(A, () => window.__game.net.fires), '· balas en A ahora', await G(A, () => window.__game.ballistics.list.length));
  await A.mouse.move(500, 200); await A.mouse.down(); await waitGame(A, 0.7); await A.mouse.up(); await waitGame(A, 0.5);
  console.log('disparos A:', await G(A, () => window.__game.player.shots), '· recibidos en B:', await G(B, () => window.__game.net.fires));
  console.log('rtt', await G(A, () => window.__game.net.T.list().map((L) => Math.round(L.rtt))), await G(B, () => window.__game.net.T.list().map((L) => Math.round(L.rtt))));
};
