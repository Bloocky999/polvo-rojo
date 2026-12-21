// vista cenital de un cruce calle-avenida
module.exports = async (pg) => {
  const c = await pg.evaluate(() => { const g = window.__game, W = g.world, D = g.D; let best = null; for (let x = 20; x < 170; x += 0.5) { const i = W.idx(x, (D.start.y - 0.6) - 9); if (W.gmat[i] === 3 && !best) best = x; } return { x: best, y: D.start.y - 0.6 }; });
  console.log(JSON.stringify(c));
  await pg.evaluate(({ x, y }) => { const g = window.__game, a = g.player.a; a.x = a.px = x + 3; a.y = a.py = y - 2; for (const m of g.squad) { m.a.x = m.a.px = x + 4; m.a.y = m.a.py = y; } g.zoomT = 0.55; }, c);
  await pg.waitForTimeout(3500); await pg.screenshot({ path: '/tmp/cross.png' });
};
