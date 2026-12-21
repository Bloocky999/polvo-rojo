// captura del plano del menú y arranque en el mapa generado
module.exports = async (pg, errs, SP) => {
  const info = await pg.evaluate(() => { const g = window.__game; return { name: g.D.name, seed: g.D.seed, props: g.D.props.length, hostiles: g.hostiles.length, ai: g.ai.length, doors: g.doors.list.length, start: g.D.startCheck, labels: g.D.labels.length, startCheck: g.startCheck.length }; });
  console.log(JSON.stringify(info));
  await pg.waitForTimeout(4000);
  await pg.screenshot({ path: '/tmp/pg_game.png' });
  const st = await pg.evaluate(() => { const g = window.__game; return { t: g.time.toFixed(1), shots: g.stats.shots || 0, x: g.player.a.x.toFixed(1), fps: g.fps }; }); console.log(JSON.stringify(st));
};
