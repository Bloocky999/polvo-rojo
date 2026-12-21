module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(100); };
  await G(() => { const g = window.__game, W = g.world, p = g.player.a; for (const q of g.hostiles) q.update = () => {}; p.health.hit = () => ({ pen: false, prot: '', dmg: 0 });
    for (const h of g.hostiles) { if (h.a.mount || h.a.indoor || h.a.x < 50 || h.a.x > 170 || h.a.y < 25 || h.a.y > 100) continue; for (let k = 0; k < 16; k++) { const an = k * 0.39, n = W.nearestNav(h.a.x + Math.cos(an) * 12, h.a.y + Math.sin(an) * 12, 2); if (n < 0) continue; const x = (n % W.nw + 0.5) * 0.25, y = (((n / W.nw) | 0) + 0.5) * 0.25; if (!W.indoor(x, y) && W.los(x, y, 1.6, h.a.x, h.a.y, 1.4)) { p.x = p.px = x; p.y = p.py = y; window.__H = h.a; g.renderer.cam.x = x; g.renderer.cam.y = y; g.zoomT = 0.5; return; } } } });
  await waitGame(1.5);
  for (let k = 0; k < 10; k++) { const q = await G(() => window.__game.renderer.toScreen(window.__H.x, window.__H.y)); await pg.mouse.move(q[0], q[1]); await waitGame(0.4); if (k > 6) console.log('it', k, q.map(Math.round), await G((q) => window.__game.renderer.toWorld(q[0], q[1]).map((v) => v.toFixed(1)).join(','), q)); }
  console.log('vis', await G(() => window.__H._vis));
  await pg.mouse.down({ button: 'middle' }); await pg.mouse.up({ button: 'middle' }); await waitGame(1.0);
  console.log('marca', await G(() => { const g = window.__game; return JSON.stringify({ mark: g.mark && [!!g.mark.actor, g.mark.x.toFixed(1), g.mark.y.toFixed(1)], H: [window.__H.x.toFixed(1), window.__H.y.toFixed(1)], toast: document.getElementById('toast').textContent, prio: g.squad.map((m) => m.tgt === window.__H) }); }));
  await pg.screenshot({ path: SP + '/q5.png' });
};
