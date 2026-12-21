module.exports = async (pg) => {
  const G = (f) => pg.evaluate(f);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 400; i++) { await pg.waitForTimeout(150); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(1);
  const dist = async (keys) => { const p0 = await G(() => [window.__game.player.a.x, window.__game.player.a.y]); for (const k of keys) await pg.keyboard.down(k); await waitGame(2); for (const k of keys.slice().reverse()) await pg.keyboard.up(k); await waitGame(0.5); const p1 = await G(() => [window.__game.player.a.x, window.__game.player.a.y]); return Math.hypot(p1[0] - p0[0], p1[1] - p0[1]).toFixed(2); };
  await G(() => { const A = window.__game.audio, st = A.step.bind(A); window.__steps = []; A.step = (s, x, y, loud, p, sp) => { window.__steps.push(+loud.toFixed(2)); return st(s, x, y, loud, p, sp); }; });
  console.log('2 s andando:', await dist(['KeyA']), 'm · pasos', await G(() => JSON.stringify([...new Set(window.__steps)])));
  await G(() => (window.__steps = []));
  console.log('2 s con Alt:', await dist(['AltLeft', 'KeyD']), 'm · pasos', await G(() => JSON.stringify([...new Set(window.__steps)])));
  await G(() => (window.__steps = []));
  console.log('2 s agachado + Alt:', await dist(['ControlLeft', 'AltLeft', 'KeyA']), 'm');
};
