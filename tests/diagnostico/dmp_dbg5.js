const { G, waitGame } = require('./t_mp.js');
module.exports = async (A, B, errs) => {
  A.on('console', (m) => { if (/red:/.test(m.text())) console.log('A consola:', m.text()); });
  const q = () => G(A, () => { const g = window.__game, N = g.net; return { size: N.byId.size, raw: !!N.raw, run: g.running, t: g.time.toFixed(2), actors: g.actors.length, owner2: N.byId.get(2)?.owner, rem2: N.byId.get(2)?.remote }; });
  console.log('q0', JSON.stringify(await q()));
  await waitGame(A, 1.5); console.log('q1', JSON.stringify(await q()));
  await B.keyboard.down('KeyW'); await A.keyboard.down('KeyA'); await waitGame(B, 2); await B.keyboard.up('KeyW'); await A.keyboard.up('KeyA'); await waitGame(B, 0.6);
  console.log('q2', JSON.stringify(await q()), 'nb', await G(A, () => (window.__game.humans[1].nb || []).length));
};
