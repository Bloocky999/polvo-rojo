module.exports = async (pg) => {
  await pg.waitForTimeout(1500);
  console.log(await pg.evaluate(() => { const W = window.__game.world, a = window.__game.squad[0].a; const r = []; for (const [x, y] of [[173.8, 46.3], [173.8, 43.8], [171.3, 36.5]]) for (const e of [14000, 60000, 300000]) { const p = W.findPath(a.x, a.y, x, y, e); r.push(`${x},${y} ${e}:${p ? p.length : null}`); } return r.join('\n'); }));
};
