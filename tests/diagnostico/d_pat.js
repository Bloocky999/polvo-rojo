module.exports = async (pg) => {
  await pg.waitForTimeout(1500); const E = (f) => pg.evaluate(f);
  const q = () => E(() => { const g = window.__game; return Object.values(g.squads).filter((s) => s.name.startsWith('Patrulla')).map((s) => s.name + ':' + s.alive.map((m) => m.a.x.toFixed(0) + ',' + m.a.y.toFixed(0) + ' ' + m.state).join(' / ') + ' sep=' + (s.alive.length > 1 ? Math.hypot(s.alive[0].a.x - s.alive[1].a.x, s.alive[0].a.y - s.alive[1].a.y).toFixed(1) : '-') + ' ruta=' + s.alive[0].route.length).join('\n'); });
  console.log(await q()); await pg.waitForTimeout(20000); console.log('--- 20 s'); console.log(await q());
  await E(() => { const g = window.__game, a = g.player.a; a.x = a.px = 150; a.y = a.py = 60; });
  await pg.waitForTimeout(1500); await pg.screenshot({ path: '/tmp/roofs.png' });
};
