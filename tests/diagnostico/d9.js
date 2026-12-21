module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(100); };
  const spots = await G(() => { const g = window.__game, P = g.D.props; const car = P.find((p) => /car|sedan|pickup|van|bus/.test(p.type) && p.type !== 'car_wreck' && p.x > 130), palm = P.find((p) => p.type === 'palm' && p.x > 150); return { car: car && [car.x, car.y, car.type], palm: palm && [palm.x, palm.y] }; });
  console.log(JSON.stringify(spots));
  for (const [nm, s] of [['car', spots.car], ['palm', spots.palm]]) {
    await G((s) => { const g = window.__game, a = g.player.a; a.x = a.px = s[0] + 3; a.y = a.py = s[1] + 3; g.zoomT = 1.2; g.renderer.cam.x = s[0]; g.renderer.cam.y = s[1]; }, s);
    await pg.mouse.move(720, 430); await waitGame(1.5);
    const sc = await G((s) => window.__game.renderer.toScreen(s[0], s[1]), s);
    await pg.screenshot({ path: SP + '/z_' + nm + '.png', clip: { x: Math.max(0, sc[0] - 300), y: Math.max(0, sc[1] - 220), width: 600, height: 440 } });
  }
};
