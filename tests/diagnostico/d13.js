module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(150); };
  await G(() => { const g = window.__game, A = g.audio; window.__sp = []; const o = A.speak.bind(A); A.speak = (lang, sit, x, y, spk, op) => { const t = performance.now(); const d = o(lang, sit, x, y, spk, op); window.__sp.push([lang, sit, +(performance.now() - t).toFixed(1), +d.toFixed(2)]); return d; }; });
  // órdenes al equipo
  for (const k of ['KeyX', 'KeyZ', 'KeyT', 'KeyT']) { await pg.keyboard.press(k); await waitGame(1.2); }
  // teletransportar al operador cerca de una célula para provocar combate
  await G(() => { const g = window.__game, W = g.world, p = g.player.a; const h = g.hostiles.find((q) => !q.a.mount && q.a.x < 150 && q.a.x > 100); const n = W.nearestNav(h.a.x + 16, h.a.y, 6); p.x = p.px = (n % W.nw + 0.5) * 0.25; p.y = p.py = (((n / W.nw) | 0) + 0.5) * 0.25; for (const m of g.squad) { m.a.x = m.a.px = p.x + 1; m.a.y = m.a.py = p.y + 1; } g.noise(p.x, p.y, 80, 'shot', p); });
  await waitGame(14);
  // un hostil cae: grito de muerte y compañeros
  await G(() => { const g = window.__game; const h = g.hostiles.filter((q) => q.a.alive).sort((a, b) => Math.hypot(a.a.x - g.player.a.x, a.a.y - g.player.a.y) - Math.hypot(b.a.x - g.player.a.x, b.a.y - g.player.a.y))[0]; h.a.takeHit('thorax', 999, 3000, 1, 0, g.squad[0].a); });
  await waitGame(4);
  const r = await G(() => { const c = {}; for (const [l, s, ms] of window.__sp) { const k = l + ':' + s; c[k] = (c[k] || 0) + 1; } const ms = window.__sp.map((q) => q[2]); return JSON.stringify({ n: window.__sp.length, byKind: c, maxMs: Math.max(...ms), avgMs: (ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(1), radio: [...document.querySelectorAll('#radio div')].map((d) => d.textContent) }); });
  console.log(r);
};
