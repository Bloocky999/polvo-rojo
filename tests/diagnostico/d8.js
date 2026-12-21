module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(150); };
  await G(() => { const g = window.__game, H = g.player.a.health; H.p.legL = 25; H.bleeds.push({ part: 'legL', rate: 9, heavy: true }); H.frac.add('legL'); H.blood = 4000; const v = g.squad[0].a.health; v.p.armR = 20; v.bleeds.push({ part: 'armR', rate: 4, heavy: false }); });
  for (let k = 0; k < 10; k++) { await waitGame(2); console.log(await G(() => { const g = window.__game, H = g.player.a.health; return `t${g.time.toFixed(0)} P bleeds=${H.bleeds.map((b) => b.part + (b.heavy ? 'H' : 'L')).join(',')} frac=${[...H.frac]} tq=${[...H.tq]} blood=${H.blood | 0} | ` + g.squad.map((m) => m.name + ':' + m.role + ':' + m.status + ':' + (m.a.act ? m.a.act.type : '-') + ':b' + m.a.health.bleeds.length).join(' '); })); }
  const r = await G(() => [...document.querySelectorAll('#radio div')].map((d) => d.textContent).join(' / ')); console.log('radio', r);
};
