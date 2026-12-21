module.exports = async (pg, errs) => {
  const waitGame = async (s) => { const t0 = await pg.evaluate(() => window.__game.time); for (let i = 0; i < 400; i++) { await pg.waitForTimeout(250); if ((await pg.evaluate(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(4);
  await pg.mouse.move(900, 300); await pg.mouse.down(); await waitGame(1); await pg.mouse.up();
  await pg.keyboard.down('KeyW'); await waitGame(2); await pg.keyboard.up('KeyW');
  await pg.keyboard.press('KeyZ'); await waitGame(1.5);
  const r = await pg.evaluate(() => { const g = window.__game; return { t: g.time.toFixed(1), shots: g.player.shots, squad: g.squad.length, ai: g.ai.length, net: !!g.net, humans: g.humans.length, mates: g.mates, ord: g.squad.map((m) => m.order.type).join(','), x: g.player.a.x.toFixed(1) }; });
  console.log(JSON.stringify(r));
};
