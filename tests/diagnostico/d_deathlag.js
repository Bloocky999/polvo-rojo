module.exports = async (pg) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 400; i++) { await pg.waitForTimeout(100); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(2);
  // marcos largos
  await G(() => { window.__fr = []; let last = performance.now(); const f = (t) => { window.__fr.push(t - last); last = t; if (window.__fr.length < 2000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const cdp = await pg.context().newCDPSession(pg); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
  await waitGame(0.6);
  await G(() => { const g = window.__game, a = g.player.a; delete a.health.hit; a.takeHit('head', 300, 4000, 1, 0, g.hostiles[0].a); window.__deathT = performance.now(); });
  await waitGame(1.5);
  const { profile } = await cdp.send('Profiler.stop');
  const fr = await G(() => { const d = window.__fr; return { n: d.length, max: Math.max(...d).toFixed(0), top: d.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([v, i]) => v.toFixed(0) + '@' + i).join(' '), median: d.slice().sort((a, b) => a - b)[d.length >> 1].toFixed(0) }; });
  console.log('marcos', JSON.stringify(fr));
  // tiempo propio por función
  const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n])); const dt = profile.timeDeltas; 
  profile.samples.forEach((id, i) => { const n = byId.get(id), k = n.callFrame.functionName + ' ' + n.callFrame.url.split('/').pop() + ':' + n.callFrame.lineNumber; self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000); });
  console.log([...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => v.toFixed(0) + 'ms ' + k).join('\n'));
};
