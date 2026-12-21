const { G, waitGame } = require('./t_mp.js');
module.exports = async (A, B, errs) => {
  await waitGame(A, 1);
  const st = () => G(A, () => { const N = window.__game.net, a = window.__game.humans[1]; return { off: N.off, nb: (a.nb || []).slice(-3).map((s) => [s.t.toFixed(2), s.x.toFixed(2), s.y.toFixed(2)]), x: a.x.toFixed(2), y: a.y.toFixed(2), alive: a.alive, remote: a.remote, gone: a.gone, perf: (performance.now() / 1000).toFixed(2), gt: window.__game.time.toFixed(2) }; });
  console.log('A1', JSON.stringify(await st()));
  console.log('B', await G(B, () => [window.__game.time.toFixed(2), (performance.now() / 1000).toFixed(2)]));
  await B.keyboard.down('KeyW'); await waitGame(B, 1.5); await B.keyboard.up('KeyW'); await waitGame(B, 0.5);
  console.log('A2', JSON.stringify(await st()));
};
