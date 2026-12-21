const { G, waitGame } = require('./t_mp.js');
module.exports = async (A, B, errs) => {
  await waitGame(A, 1.5);
  console.log('LOG A', JSON.stringify(await G(A, () => window.__netLog)), 'size', await G(A, () => window.__game.net.byId.size));
  console.log('LOG B', JSON.stringify(await G(B, () => window.__netLog)));
};
