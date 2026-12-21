module.exports = async (pg) => {
  await pg.waitForTimeout(2000); const E = (f) => pg.evaluate(f);
  console.log(await E(async () => { const g = window.__game, a = g.player.a, A = await import('./js/sim/ai.js'); let best = null;
    for (let r = 4; r < 60 && !best; r += 2) for (let k = 0; k < 24 && !best; k++) { const x = a.x + Math.cos(k / 24 * 6.283) * r, y = a.y + Math.sin(k / 24 * 6.283) * r, R = A.clearRoute(g, x, y, a.x, a.y); if (R && R.pts.length > 3) best = { x, y, R }; }
    for (const m of g.squad) m.command('clear', best.x, best.y, a); return 'p ' + a.x.toFixed(1) + ',' + a.y.toFixed(1) + ' pts ' + best.R.pts.slice(0, 6).map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '); }));
  for (let k = 0; k < 8; k++) { await pg.waitForTimeout(2500); console.log(await E(() => { const g = window.__game, m = g.squad[0], O = m.order, p = O.pts?.[O.i]; return `${m.a.x.toFixed(1)},${m.a.y.toFixed(1)} i${O.i} tgt ${p?.map((v) => v.toFixed(1))} path ${m.path ? m.path.length : null} st ${m.state} ${m.status} spd ${m.a.speed?.toFixed(2)}`; })); }
};
