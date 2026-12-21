module.exports = async (pg) => {
  for (const z of [1, 0.42]) { await pg.evaluate((z) => { window.__game.zoomT = z; }, z); await pg.waitForTimeout(2500); console.log('zoom', z, JSON.stringify(await pg.evaluate(() => { const v = window.__game.renderer.view0; return { vw: +v.vw.toFixed(1), vh: +v.vh.toFixed(1), ppm: +v.ppm.toFixed(1) }; }))); }
  console.log('alcances IA', await pg.evaluate(() => { const g = window.__game, h = g.hostiles[0]; return JSON.stringify({ sight: h.sight ?? h.range ?? null, keys: Object.keys(h).filter((k) => /range|sight|dist|far|view/i.test(k)) }); }));
};
