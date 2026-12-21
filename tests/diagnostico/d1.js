module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  await G(() => { const g = window.__game, H = g.player.a.health; H.p.legL = 20; H.bleeds.push({ part: 'legL', rate: 14, heavy: true }); H.p.armR = 30; H.bleeds.push({ part: 'armR', rate: 3, heavy: false }); H.frac.add('armR'); H.blood = 3900; });
  await pg.keyboard.press('KeyH'); await pg.waitForTimeout(300);
  for (let k = 0; k < 4; k++) {
    await pg.keyboard.press('Space');
    for (let j = 0; j < 4; j++) { await pg.waitForTimeout(1500); console.log(k, j, await G(() => { const g = window.__game, a = g.player.a; return JSON.stringify({ t: g.time.toFixed(1), act: a.act && { type: a.act.type, t: a.act.t.toFixed(2), dur: a.act.dur }, focus: document.activeElement?.id || document.activeElement?.tagName, paused: g.paused, log: g.medUI.logLines[0] }); })); }
  }
};
