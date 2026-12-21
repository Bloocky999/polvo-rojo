const { G, waitGame } = require('./t_mp.js');
module.exports = async (A, B, errs) => {
  console.log('A links', await G(A, () => window.__game.net.T.list().map((L) => ({ idx: L.idx, relay: !!L.relay, open: L.open, st: L.state }))));
  console.log('A humans', await G(A, () => window.__game.humans.map((h) => [h.id, h.owner, h.remote])));
  await G(A, () => { const N = window.__game.net; N._bins = 0; N._msgs = []; const ob = N.onBin.bind(N), om = N.onMsg.bind(N); N.onBin = (L, b) => { N._bins++; N._lidx = L.idx; return ob(L, b); }; N.T.on.bin = (L, b) => N.onBin(L, b); N.T.on.msg = (L, m) => { N._msgs.push(m.t + '@' + L.idx); return om(L, m); }; });
  await G(B, () => { const N = window.__game.net; N._tx = 0; const L = N.T.list()[0]; const sb = L.sendBin.bind(L); L.sendBin = (b) => { N._tx++; N._ret = sb(b); return N._ret; }; });
  await waitGame(A, 2);
  console.log('A recibe bin', await G(A, () => [window.__game.net._bins, window.__game.net._lidx, window.__game.net._msgs.slice(0, 8)]), 'B envía bin', await G(B, () => [window.__game.net._tx, String(window.__game.net._ret)]));
  console.log('B link', await G(B, () => window.__game.net.T.list().map((L) => ({ idx: L.idx, relay: !!L.relay, ch: L.u ? L.u.readyState : '-', r: L.r ? L.r.readyState : '-' }))));
};
