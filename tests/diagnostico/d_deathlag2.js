module.exports = async (pg) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 400; i++) { await pg.waitForTimeout(100); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(2);
  // tiempo de JS por paso de simulación (sin GPU): se envuelven las actualizaciones de IA y balística
  await G(() => { const g = window.__game; window.__st = []; const P = g.player, up = P.update.bind(P); P.update = (dt, inp) => { const t0 = performance.now(); up(dt, inp); window.__cur = t0; };
    const bu = g.ballistics.update.bind(g.ballistics); g.ballistics.update = (dt) => { bu(dt); if (window.__cur) window.__st.push(+(performance.now() - window.__cur).toFixed(2)); }; });
  await waitGame(1); const before = await G(() => window.__st.splice(0));
  const tDie = await G(() => { const g = window.__game, a = g.player.a; delete a.health.hit; const t0 = performance.now(); a.takeHit('head', 300, 4000, 1, 0, g.hostiles[0].a); return (performance.now() - t0).toFixed(1); });
  await waitGame(2.5); const after = await G(() => window.__st.splice(0));
  const st = (L) => { const s = L.slice().sort((a, b) => a - b); return `n=${L.length} mediana=${s[s.length >> 1]} máx=${s[s.length - 1]}`; };
  console.log('muerte (llamada):', tDie, 'ms · pasos antes:', st(before), '· después:', st(after));
  await waitGame(1.5); console.log('pantalla final:', await G(() => !document.getElementById('scrEnd').hidden));
};
