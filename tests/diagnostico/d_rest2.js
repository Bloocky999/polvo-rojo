module.exports = async (pg, errs) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 400; i++) { await pg.waitForTimeout(150); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(1);
  for (const kind of ['ventana', 'sacos']) {
    const c = await G((kind) => { const g = window.__game, a = g.player.a, pc = g.player, W = g.world; const pred = kind === 'ventana' ? (i) => (W.flag[i] & 1) && W.lo[i] > 0.9 && W.lo[i] < 1.2 : (i) => W.smat[i] === 10 || (W.top[i] > 0.95 && W.top[i] < 1.1 && W.hi[i] <= W.lo[i]);
      for (let i = 0; i < W.n; i += 5) { if (!pred(i)) continue; const cx = (i % W.gw + 0.5) / 8, cy = ((i / W.gw | 0) + 0.5) / 8; if (cx < 30 || cy < 10 || cy > 118) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const px = cx + dx * 0.55, py = cy + dy * 0.55, j = W.idx(px, py); if (j < 0 || W.block[j] || W.solidAt(j, 1.5)) continue; a.x = a.px = px; a.y = a.py = py; a.crouch = false; a.aim = Math.atan2(-dy, -dx); if (pc.findRest()) return { x: px, y: py, ang: a.aim }; } } }, kind);
    await G((c) => { const a = window.__game.player.a; a.x = a.px = c.x; a.y = a.py = c.y; a.vx = a.vy = 0; window.__hold = setInterval(() => { a.x = c.x; a.y = c.y; }, 16); }, c);
    await waitGame(1.5);
    const [sx, sy] = await G((c) => window.__game.renderer.toScreen(c.x + Math.cos(c.ang) * 8, c.y + Math.sin(c.ang) * 8), c);
    await pg.mouse.move(sx, sy); await pg.mouse.down({ button: 'right' }); await waitGame(1);
    const on = await G(() => ({ r: !!window.__game.player.rest, s: window.__game.player.spread.toFixed(4), t: document.getElementById('wStance').textContent }));
    // retroceso: disparo único en semiautomático y desviación máxima
    const rec = async () => { await G(() => { const pc = window.__game.player; pc.recoil = 0; pc.recoilV = 0; window.__maxRec = 0; window.__rt = setInterval(() => { window.__maxRec = Math.max(window.__maxRec, Math.abs(pc.recoil)); }, 8); });
      await pg.mouse.down(); await waitGame(0.12); await pg.mouse.up(); await waitGame(0.5); return G(() => { clearInterval(window.__rt); return window.__maxRec.toFixed(4); }); };
    const r1 = await rec();
    await pg.screenshot({ path: `/tmp/rest_${kind}.png` });
    await G(() => { const pc = window.__game.player; pc._fr = pc.findRest; pc.findRest = () => null; pc.rest = null; }); await waitGame(0.6);
    const off = await G(() => window.__game.player.spread.toFixed(4)); const r2 = await rec();
    await G(() => { const pc = window.__game.player; pc.findRest = pc._fr; clearInterval(window.__hold); });
    await pg.mouse.up({ button: 'right' });
    console.log(kind, '· apoyada', on.r, `· dispersión ${on.s} (sin apoyo ${off})`, `· retroceso ${r1} (sin apoyo ${r2})`, '·', on.t);
  }
};
