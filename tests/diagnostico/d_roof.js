module.exports = async (pg) => {
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { const g = window.__game, a = g.player.a; a.x = a.px = 120; a.y = a.py = 30; g.zoomT = 0.5; });
  await pg.waitForTimeout(2500); await pg.screenshot({ path: '/tmp/roofs.png' });
};
