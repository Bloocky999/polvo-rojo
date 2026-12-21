module.exports = async (pg) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 400; i++) { await pg.waitForTimeout(100); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(1);
  await G(() => { const g = window.__game, a = g.player.a, L = g.hostiles.filter((h) => h.a.alive && !h.a.mount).slice(0, 6);
    L.forEach((h, k) => { h.update = () => {}; h.a.x = h.a.px = a.x - 4 - (k % 3) * 2.2; h.a.y = h.a.py = a.y - 2 + Math.floor(k / 3) * 3.2; h.a.aim = k; h.a.rig.root.alpha = 1; h.a._vis = true; });
    window.__L = L.map((h) => h.a.id); g.zoomT = 1.7; });
  await waitGame(1);
  await G(() => { const g = window.__game; const parts = ['head', 'thorax', 'stomach', 'legL', 'armR', 'thorax']; window.__L.forEach((id, k) => { const a = g.actors.find((q) => q.id === id); a.takeHit(parts[k], 400, 3200, Math.cos(k * 1.3), Math.sin(k * 1.3), g.player.a); }); });
  await waitGame(0.35); await pg.screenshot({ path: '/tmp/rag_t1.png', clip: { x: 300, y: 180, width: 700, height: 500 } });
  await waitGame(9); await pg.screenshot({ path: '/tmp/rag_t2.png', clip: { x: 300, y: 180, width: 700, height: 500 } });
  console.log('dormidos', await G(() => window.__L.map((id) => window.__game.actors.find((q) => q.id === id).rig.rag?.asleep).join(',')));
};
