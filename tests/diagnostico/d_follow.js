module.exports = async (pg) => {
  const G = (f) => pg.evaluate(f);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 2000; i++) { await pg.waitForTimeout(100); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(2);
  const sample = async (label, keys, secs) => {
    await G(() => { window.__sp = []; window.__si = setInterval(() => { const g = window.__game; window.__sp.push([g.player.a.speed, ...g.squad.map((m) => m.a.speed)]); }, 100); });
    for (const k of keys) await pg.keyboard.down(k); await waitGame(secs); for (const k of keys.slice().reverse()) await pg.keyboard.up(k);
    const r = await G(() => { clearInterval(window.__si); const S = window.__sp.slice(8); const avg = (i) => S.reduce((s, r) => s + r[i], 0) / S.length; const g = window.__game, P = g.player.a;
      return { jugador: avg(0).toFixed(2), equipo: [1, 2, 3].map((i) => avg(i).toFixed(2)).join('/'), distancia: g.squad.map((m) => Math.hypot(m.a.x - P.x, m.a.y - P.y).toFixed(1)).join('/'), agachados: g.squad.filter((m) => m.a.crouch).length }; });
    console.log(label, JSON.stringify(r)); await waitGame(1.5);
  };
  await sample('andar     ', ['KeyA'], 4);
  await sample('Alt lento ', ['AltLeft', 'KeyA'], 5);
  await sample('agachado  ', ['ControlLeft', 'KeyA'], 5);
  await sample('correr    ', ['ShiftLeft', 'KeyA'], 3);
  // línea de tiro: el jugador apunta hacia un compañero y dispara
  const r = await G(() => { const g = window.__game, P = g.player.a, m = g.squad[0]; const ang = Math.atan2(m.a.y - P.y, m.a.x - P.x); window.__ang = ang; return ang.toFixed(2); });
  await G(() => { const g = window.__game, P = g.player.a; window.__hold = setInterval(() => { P.aim = window.__ang; P.ads = true; P.lastShot = g.time; }, 30); });
  await waitGame(3);
  console.log('línea de tiro: compañero fuera de ella', await G(() => { clearInterval(window.__hold); const g = window.__game, P = g.player.a, c = Math.cos(window.__ang), s = Math.sin(window.__ang); return g.squad.map((m) => { const rx = m.a.x - P.x, ry = m.a.y - P.y, al = rx * c + ry * s, pp = -rx * s + ry * c; return al > 0.4 && Math.abs(pp) < 1.1 ? 'EN LÍNEA' : 'fuera(' + pp.toFixed(1) + ')'; }).join(' '); }));
};
