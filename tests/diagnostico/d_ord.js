module.exports = async (pg) => {
  const G = (f) => pg.evaluate(f);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 400; i++) { await pg.waitForTimeout(80); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(1);
  await G(() => { const A = window.__game.audio, sp = A.speak.bind(A); window.__ord = 0; A.speak = (l, s, ...r) => { if (/^order_/.test(s)) window.__ord++; return sp(l, s, ...r); }; });
  for (let i = 0; i < 6; i++) { await pg.keyboard.press(i % 2 ? 'KeyX' : 'KeyZ'); await waitGame(0.15); }
  console.log('6 órdenes seguidas → emitidas:', await G(() => window.__ord), '· aviso:', await G(() => document.getElementById('toast')?.textContent));
  await waitGame(1.6); await pg.keyboard.press('KeyX'); await waitGame(0.3); console.log('tras esperar 1,5 s → emitidas:', await G(() => window.__ord), '· orden actual', await G(() => window.__game.squad[0].order.type));
};
