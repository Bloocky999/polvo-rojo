const { G, waitGame } = require('./t_mp.js');
module.exports = async (A, B, errs) => {
  await waitGame(A, 1.0);
  console.log('A', await G(A, () => { const g = window.__game, N = g.net, a = g.humans[1], b = N.byId.get(a.id); return { raw: !!N.raw, vis: g.ballistics.vis, same: a === b, bremote: b && b.remote, bowner: b && b.owner, ids: [...N.byId.keys()].length, actors: g.actors.length, inActors: g.actors.includes(b) }; }));
  console.log('B', await G(B, () => { const g = window.__game; return { me: g.player.a.id, same: g.net.byId.get(g.player.a.id) === g.player.a }; }));
};
