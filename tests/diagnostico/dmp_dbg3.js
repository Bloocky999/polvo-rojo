const { G, waitGame } = require('./t_mp.js');
module.exports = async (A, B, errs) => {
  await G(A, () => { const N = window.__game.net, ob = N.onBin.bind(N); N._log = []; N.T.on.bin = (L, b) => { try { const g = window.__game; const r = { idx: L.idx, len: b.byteLength || b.length, ents: null }; try { const mod = N.__dec; } catch (e) {} N._log.push(r); if (N._log.length > 400) N._log.shift(); return ob(L, b); } catch (e) { N._err = String(e); } }; const ing = N.ingest.bind(N); N._ing = 0; N.ingest = (a, t, s) => { N._ing++; return ing(a, t, s); }; });
  await waitGame(A, 1.5);
  console.log('ingest', await G(A, () => [window.__game.net._ing, window.__game.net._log.length, JSON.stringify(window.__game.net._log.slice(-3)), window.__game.net._err]));
  const st = () => G(A, () => { const N = window.__game.net, a = window.__game.humans[1]; return { off: N.off, nb: (a.nb || []).slice(-2).map((s) => [s.t.toFixed(2), s.y.toFixed(2)]), y: a.y.toFixed(2), gt: window.__game.time.toFixed(2), vis: document.visibilityState }; });
  const stB = () => G(B, () => ({ gt: window.__game.time.toFixed(2), y: window.__game.player.a.y.toFixed(2), vis: document.visibilityState }));
  await B.keyboard.down('KeyW'); await A.keyboard.down('KeyA'); await waitGame(B, 2); await B.keyboard.up('KeyW'); await A.keyboard.up('KeyA'); await waitGame(B, 0.6);
  console.log('A', JSON.stringify(await st()), 'B', JSON.stringify(await stB()));
  await waitGame(A, 1);
  console.log('A+1', JSON.stringify(await st()), 'B', JSON.stringify(await stB()));
};
