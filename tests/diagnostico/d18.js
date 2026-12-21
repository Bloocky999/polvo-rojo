module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(100); };
  const st = () => G(() => { const a = window.__game.player.a; return JSON.stringify({ gl: !!a.glMode, gun: a.gun.id, guns: a.guns.map((q) => q.id), mode: a.primary.w.modes[a.primary.mode], name: document.getElementById('wName').textContent, cal: document.getElementById('wCal').textContent, wmode: document.getElementById('wMode').textContent }); });
  console.log('0', await st());
  for (let k = 0; k < 3; k++) { await pg.keyboard.press('KeyV'); await waitGame(0.5); console.log('V', k + 1, await st()); }
  await G(() => { const g = window.__game, a = g.player.a; g.zoomT = 0.6; window.__ex = 0; const o = g.explosives.explode.bind(g.explosives); g.explosives.explode = (...q) => { window.__ex++; return o(...q); }; });
  await pg.keyboard.press('Digit3'); await waitGame(0.5); console.log('3', await st());
  await pg.mouse.move(250, 300); await waitGame(0.6); await pg.screenshot({ path: SP + '/gl2.png' });
  await pg.mouse.down(); await waitGame(0.1); await pg.mouse.up(); await waitGame(1.5);
  console.log('disparo', await G(() => { const a = window.__game.player.a; return 'exp ' + window.__ex + ' m203 ' + (a.gun.mag + a.gun.chamber) + '+' + a.gun.mags.length; }));
  await pg.keyboard.press('KeyR'); await waitGame(3.5); console.log('recarga', await G(() => { const a = window.__game.player.a; return (a.gun.mag + a.gun.chamber) + '+' + a.gun.mags.length; }));
  await pg.keyboard.press('Digit3'); await waitGame(0.5); console.log('vuelta', await st());
  // IA granadero
  console.log('IA', await G(() => JSON.stringify(window.__game.squad.map((m) => m.role + ':' + m.a.guns.map((q) => q.id + (q.gl ? '+gl' : '')).join(',')))));
};
