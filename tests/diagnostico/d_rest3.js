module.exports = async (pg) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 400; i++) { await pg.waitForTimeout(150); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(1);
  const c = await G(() => { const g = window.__game, a = g.player.a, pc = g.player, W = g.world; const pred = (i) => (W.flag[i] & 1) && W.lo[i] > 0.9 && W.lo[i] < 1.2;
    for (let i = 0; i < W.n; i += 5) { if (!pred(i)) continue; const cx = (i % W.gw + 0.5) / 8, cy = ((i / W.gw | 0) + 0.5) / 8; if (cx < 30 || cy < 10 || cy > 118) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const px = cx + dx * 0.55, py = cy + dy * 0.55, j = W.idx(px, py); if (j < 0 || W.block[j] || W.solidAt(j, 1.5)) continue; a.x = a.px = px; a.y = a.py = py; a.crouch = false; a.aim = Math.atan2(-dy, -dx); if (pc.findRest()) return { x: px, y: py, ang: a.aim }; } } });
  await G((c) => { const a = window.__game.player.a; a.x = a.px = c.x; a.y = a.py = c.y; a.vx = a.vy = 0; }, c); await waitGame(1.5);
  const [sx, sy] = await G((c) => window.__game.renderer.toScreen(c.x + Math.cos(c.ang) * 8, c.y + Math.sin(c.ang) * 8), c);
  await pg.mouse.move(sx, sy); await pg.mouse.down({ button: 'right' }); await waitGame(1);
  console.log(JSON.stringify(c), await G((c) => { const g = window.__game, a = g.player.a, W = g.world; const mz = a.muzzleZ, cc = Math.cos(a.aim), s = Math.sin(a.aim); const L = [];
    for (let d = 0.3; d <= 0.86; d += 0.08) { const i = W.idx(a.x + cc * d, a.y + s * d); L.push([d.toFixed(2), W.solidAt(i, mz), W.lo[i].toFixed(2), W.hi[i].toFixed(2), W.top[i].toFixed(2), W.flag[i]].join(':')); }
    return JSON.stringify({ pos: [a.x.toFixed(2), a.y.toFixed(2)], aim: a.aim.toFixed(2), want: c.ang.toFixed(2), speed: a.speed.toFixed(2), lean: a.lean, busy: a.busy, ads: a.ads, mz, cells: L }); }, c));
};
