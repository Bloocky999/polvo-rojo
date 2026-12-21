module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(150); };
  await G(() => { const g = window.__game, H = g.player.a.health; H.hit = Object.getPrototypeOf(H).hit.bind(H); for (const z of ['legL', 'legL', 'armR', 'stomach', 'armL']) H.hit(z, 5, 1800); window.__b0 = JSON.stringify(H.bleeds.map((b) => b.part + (b.heavy ? 'H' : 'L') + b.rate.toFixed(1) + 'x' + b.n)); for (const h of g.hostiles) h.update = () => {}; });
  console.log('heridas', await G(() => window.__b0), await G(() => document.getElementById('prompt').textContent));
  await pg.keyboard.press('KeyH'); await waitGame(0.3); await pg.keyboard.press('Space');
  for (let k = 0; k < 8; k++) { await waitGame(3); console.log(await G(() => { const g = window.__game, H = g.player.a.health; return `t${g.time.toFixed(0)} ${H.bleeds.map((b) => b.part + (b.heavy ? 'H' : 'L') + b.rate.toFixed(1)).join(',')} sangre ${H.blood | 0} · ${g.medUI.logLines[0] || ''} · chain ${g.medUI.chain}`; })); if (!(await G(() => window.__game.medUI.chain))) break; }
  await pg.screenshot({ path: SP + '/h2.png' });
};
