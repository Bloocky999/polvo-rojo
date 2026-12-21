module.exports = async (pg) => {
  const spots = await pg.evaluate(() => { const g = window.__game, P = g.D.props; const pick = (f) => P.find(f);
    const c = pick((p) => p.type === 'container' && Math.abs(Math.sin(p.rot * 2)) > 0.2) || pick((p) => p.type === 'container');
    const b = pick((p) => p.type === 'barrel' && !p.fire); const car = pick((p) => /car_/.test(p.type) && Math.abs(Math.sin(p.rot * 2)) > 0.1) || pick((p) => /car_/.test(p.type));
    return [c, b, car].filter(Boolean).map((p) => [p.type, +p.x.toFixed(1), +p.y.toFixed(1), +p.rot.toFixed(2)]); });
  console.log(JSON.stringify(spots));
  let k = 0;
  for (const [t, x, y] of spots) {
    await pg.evaluate(([x, y]) => { const g = window.__game, a = g.player.a; a.x = a.px = x - 3.5; a.y = a.py = y + 2.5; for (const m of g.squad) { m.a.x = m.a.px = x - 5; m.a.y = m.a.py = y + 4; m.order = { type: 'hold', x: m.a.x, y: m.a.y }; } g.zoomT = 1.75; }, [x, y]);
    await pg.waitForTimeout(3500); await pg.screenshot({ path: `/tmp/halo${k++}.png` });
  }
};
