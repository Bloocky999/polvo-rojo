module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(80); };
  // 1) disparar con el cursor a mitad de camino (no sobre el enemigo)
  const s1 = await G(() => {
    const g = window.__game, W = g.world, p = g.player.a;
    for (const h of g.hostiles) { if (h.a.mount) continue; for (let k = 0; k < 24; k++) { const an = k * 0.2618, D = 24; const n = W.nearestNav(h.a.x + Math.cos(an) * D, h.a.y + Math.sin(an) * D, 2); if (n < 0) continue; const px = (n % W.nw + 0.5) * 0.25, py = (((n / W.nw) | 0) + 0.5) * 0.25;
      if (!W.los(px, py, 1.58, h.a.x, h.a.y, 1.3) || W.indoor(px, py)) continue; p.x = p.px = px; p.y = p.py = py; window.__T = h.a; h.a.health.hit = () => ({ pen: false, prot: '', dmg: 0 }); h.a.x = h.a.px; h.a.y = h.a.py; h.frozen = true; h.update = () => {};
        g.renderer.cam.x = px; g.renderer.cam.y = py; window.__hitsT = 0; g.events.on('hit', (a) => { if (a === h.a) window.__hitsT++; }); return { p: [px, py], t: [h.a.x, h.a.y] }; } }
    return null; });
  console.log('setup', JSON.stringify(s1));
  await waitGame(1.2);
  const aimPt = await G(() => { const g = window.__game, p = g.player.a, T = window.__T; const x = p.x + (T.x - p.x) * 0.35, y = p.y + (T.y - p.y) * 0.35; return g.renderer.toScreen(x, y); });
  await pg.mouse.move(aimPt[0], aimPt[1]); await waitGame(0.6);
  for (let k = 0; k < 6; k++) { const q = await G(() => { const g = window.__game, p = g.player.a, T = window.__T; const x = p.x + (T.x - p.x) * 0.35, y = p.y + (T.y - p.y) * 0.35; return g.renderer.toScreen(x, y); }); await pg.mouse.move(q[0], q[1]); await waitGame(0.5); }
  console.log('aimdbg', await G(() => { const g = window.__game, p = g.player.a, T = window.__T; return JSON.stringify({ aim: p.aim.toFixed(3), toT: Math.atan2(T.y - p.y, T.x - p.x).toFixed(3), sol: g.player.aimSolution(0, 0), spread: g.player.spread.toFixed(3) }); }));
  await pg.mouse.down(); await waitGame(1.2); await pg.mouse.up(); await waitGame(0.4);
  console.log('offAim', await G(() => JSON.stringify({ hits: window.__hitsT, shots: window.__game.player.shots, vis: window.__T._vis })));
  await pg.screenshot({ path: SP + '/s1.png' });
  if (process.env.ONLY1) return;
  // 2) sobrecalentamiento
  await G(() => { const a = window.__game.player.a; a.gun.heat = 0.9; a.gun.mag = 30; a.gun.mags = [30, 30, 30]; });
  await pg.mouse.down(); await waitGame(2.5); await pg.screenshot({ path: SP + '/s2.png' }); await pg.mouse.up();
  console.log('heat', await G(() => { const g = window.__game, gun = g.player.a.gun; return JSON.stringify({ heat: gun.heat.toFixed(2), hot: gun.hot, jam: gun.jam, state: document.getElementById('wState').textContent, toast: document.getElementById('toast').textContent }); }));
  await waitGame(1.0); console.log('cool', await G(() => window.__game.player.a.gun.heat.toFixed(3)));
  await pg.keyboard.press('KeyR'); await waitGame(2.0); console.log('afterR', await G(() => { const gun = window.__game.player.a.gun; return JSON.stringify({ jam: gun.jam, hot: gun.hot, act: window.__game.player.a.act?.type }); }));
};
