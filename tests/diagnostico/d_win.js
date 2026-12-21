module.exports = async (pg) => {
  await pg.waitForTimeout(1500);
  // el operador fuera, delante de una ventana de fachada, mirando hacia ella
  const r = await pg.evaluate(() => { const g = window.__game, W = g.world, a = g.player.a;
    for (let y = 20; y < 120; y += 0.5) for (let x = 20; x < 170; x += 0.5) { const i = W.idx(x, y); if (!(W.flag[i] & 1)) continue; const b = W.bid[i]; if (!b) continue;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const ox = x + dx * 4, oy = y + dy * 4, ix = x - dx * 2, iy = y - dy * 2; const io = W.idx(ox, oy), ii = W.idx(ix, iy);
        if (W.bid[io] || W.bid[ii] !== b || !W.nav[W.navCell(ox, oy)]) continue; a.x = a.px = ox; a.y = a.py = oy; a.aim = Math.atan2(-dy, -dx); g.zoomT = 0.8; return [x.toFixed(1), y.toFixed(1)]; } } return null; });
  console.log('ventana', r); await pg.waitForTimeout(2500); await pg.screenshot({ path: '/tmp/win.png' });
};
