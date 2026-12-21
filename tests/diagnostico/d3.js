module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(250); };
  // granada
  await G(() => { const g = window.__game; window.__exp = []; const o = g.explosives.explode.bind(g.explosives); g.explosives.explode = (...a) => { window.__exp.push(a.slice(0, 2).map((v) => +v.toFixed(1)).concat(a[4])); return o(...a); }; });
  const scr = await G(() => { const g = window.__game, a = g.player.a; return g.renderer.toScreen(a.x - 14, a.y); });
  await pg.mouse.move(scr[0], scr[1]); await pg.keyboard.down('KeyG'); await waitGame(0.3); await pg.screenshot({ path: SP + '/g0.png' }); await pg.keyboard.up('KeyG');
  await waitGame(1.2); await pg.screenshot({ path: SP + '/g1.png' }); await waitGame(3.3); await pg.screenshot({ path: SP + '/g2.png' }); await waitGame(0.3); await pg.screenshot({ path: SP + '/g3.png' });
  console.log('grenade', await G(() => JSON.stringify({ exp: window.__exp, p: [window.__game.player.a.x.toFixed(1), window.__game.player.a.y.toFixed(1)], left: window.__game.player.a.grenadeCount })));
  await pg.keyboard.press('Digit3'); await waitGame(0.8);
  const s2 = await G(() => { const g = window.__game, a = g.player.a; return g.renderer.toScreen(a.x - 40, a.y + 1); });
  await pg.mouse.move(s2[0], s2[1]); await waitGame(0.3); await pg.mouse.down(); await waitGame(0.1); await pg.mouse.up(); await waitGame(1.5);
  console.log('gl', await G(() => { const a = window.__game.player.a; return JSON.stringify({ exp: window.__exp, gun: a.gun.id, mag: a.gun.mag + '+' + a.gun.chamber + '/' + a.gun.mags.length }); }));
  await pg.keyboard.press('KeyR'); await waitGame(3.5);
  console.log('glReload', await G(() => { const a = window.__game.player.a; return a.gun.mag + '+' + a.gun.chamber + '/' + a.gun.mags.length + ' inv40=' + a.inv.count((i) => i.def.id === 'gl40'); }));
  await pg.keyboard.press('Digit1'); await waitGame(0.8);
  // interior
  const ind = await G(() => {
    const g = window.__game, W = g.world; let best = null;
    for (let b = 1; b < W.bld.length; b++) for (const r of W.bld[b].rects) { const w = r[2] - r[0], h = r[3] - r[1]; if (w > 7 && h > 7 && w * h < 200 && r[0] > 60) { const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2; if (W.nav[W.navCell(cx, cy)] && (!best || Math.abs(w * h - 90) < Math.abs(best.a - 90))) best = { b, r, a: w * h, cx, cy }; } }
    const a = g.player.a; a.x = a.px = best.cx; a.y = a.py = best.cy;
    g.squad.forEach((m, k) => { const n = W.nearestNav(best.cx + (k - 1) * 0.9, best.cy + 1, 8); m.a.x = m.a.px = (n % W.nw + 0.5) * 0.25; m.a.y = m.a.py = (((n / W.nw) | 0) + 0.5) * 0.25; m.command('follow'); m.goal = null; m.path = null; });
    for (const h of g.hostiles) if (Math.hypot(h.a.x - a.x, h.a.y - a.y) < 40) h.a.health.dead = true;
    return best;
  });
  console.log('building', JSON.stringify(ind));
  const rep = () => G((bid) => { const g = window.__game, W = g.world, a = g.player.a; return g.squad.map((m) => (W.bid[W.idx(m.a.x, m.a.y)] === bid ? 'in' : 'OUT') + ':' + Math.hypot(m.a.x - a.x, m.a.y - a.y).toFixed(1) + ':' + m.status).join(' | ') + ' || P ' + (W.bid[W.idx(a.x, a.y)] === bid ? 'in' : 'out') + ' ' + a.x.toFixed(1) + ',' + a.y.toFixed(1); }, ind.b);
  let bad = 0;
  for (const [dir, tx, ty] of [['KeyW', 0, -1], ['KeyD', 1, 0], ['KeyS', 0, 1], ['KeyA', -1, 0], ['KeyW', 0, -1]]) {
    await pg.keyboard.down(dir);
    for (let k = 0; k < 40; k++) { await waitGame(0.1); const near = await G(([tx, ty]) => { const g = window.__game, W = g.world, a = g.player.a; return !W.nav[W.navCell(a.x + tx * 0.55, a.y + ty * 0.55)]; }, [tx, ty]); if (near) break; }
    await pg.keyboard.up(dir);
    for (let k = 0; k < 8; k++) { await waitGame(0.5); const r = await rep(); if (r.includes('P in') && r.includes('OUT')) bad++; if (k % 2 === 1) console.log(dir, r); }
  }
  await pg.screenshot({ path: SP + '/f0.png' });
  console.log('indoor violations', bad);
};
