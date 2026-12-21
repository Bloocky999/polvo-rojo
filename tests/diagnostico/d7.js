module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(100); };
  await G(() => { const g = window.__game; const o = g.explosives.explode.bind(g.explosives); g.explosives.explode = (...a) => { window.__boom = [g.time, a[0], a[1]]; return o(...a); }; });
  const scr = await G(() => { const g = window.__game, a = g.player.a; return g.renderer.toScreen(a.x - 11, a.y - 1); });
  await pg.mouse.move(scr[0], scr[1]); await pg.keyboard.down('KeyG'); await waitGame(0.2); await pg.keyboard.up('KeyG');
  while (!(await G(() => window.__boom))) await pg.waitForTimeout(40);
  await pg.screenshot({ path: SP + '/x0.png' }); await waitGame(0.3); await pg.screenshot({ path: SP + '/x1.png' }); await waitGame(2); await pg.screenshot({ path: SP + '/x2.png' });
  console.log(await G(() => JSON.stringify({ boom: window.__boom, scr: window.__game.renderer.toScreen(window.__boom[1], window.__boom[2]) })));
};
