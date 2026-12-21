module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(60); };
  const mats = [[1, 'plaster'], [3, 'block'], [2, 'adobe']]; console.log('start');
  for (const [m, nm] of mats) {
    const ok = await G((m) => { const g = window.__game, W = g.world, p = g.player.a; for (const h of g.hostiles) h.update = () => {};
      for (let i = 0; i < 200000; i++) { const ci = (Math.random() * W.n) | 0, cx = (ci % W.gw + 0.5) / 8, cy = (((ci / W.gw) | 0) + 0.5) / 8; if (W.solidAt(ci, 1.2) !== m) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const px = cx + dx * 5, py = cy + dy * 5; const n = W.navCell(px, py); if (!W.nav[n] || W.indoor(px, py)) continue; let clear = true; for (let t = 0.3; t < 4.8; t += 0.1) if (W.solidAt(W.idx(cx + dx * t, cy + dy * t), 1.3)) { clear = false; break; } if (!clear) continue;
          p.x = p.px = px; p.y = p.py = py; window.__wall = [cx + dx * 0.0625, cy + dy * 0.0625]; g.zoomT = 1.75; g.renderer.cam.x = cx; g.renderer.cam.y = cy; return true; } } return false; }, m);
    console.log(nm, ok); if (!ok) continue;
    await waitGame(1.2);
    for (let k = 0; k < 5; k++) { const q = await G(() => window.__game.renderer.toScreen(window.__wall[0], window.__wall[1])); await pg.mouse.move(q[0], q[1]); await waitGame(0.3); }
    for (let k = 0; k < 4; k++) { await pg.mouse.down(); await waitGame(0.05); await pg.mouse.up(); await waitGame(0.12); }
    await G(() => { window.__game.paused = true; }); await pg.waitForTimeout(400);
    const q = await G(() => window.__game.renderer.toScreen(window.__wall[0], window.__wall[1])); console.log(nm, 'q', q.map(Math.round));
    await pg.screenshot({ path: SP + '/w_' + nm + '.png' });
    await G(() => { window.__game.paused = false; }); await waitGame(2.5); await G(() => { window.__game.paused = true; }); await pg.waitForTimeout(400); await pg.screenshot({ path: SP + '/w_' + nm + '_b.png' }); await G(() => { window.__game.paused = false; });
  }
};
