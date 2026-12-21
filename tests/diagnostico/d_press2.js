module.exports = async (pg) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 2000; i++) { await pg.waitForTimeout(200); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await G((d) => { const g = window.__game, a = g.player.a; g.diff = d; window.__P = { cracks: 0, hits: 0, shots: 0, max: 0 };
    const A = g.audio, cr = A.crack.bind(A); A.crack = (...r) => { window.__P.cracks++; return cr(...r); };
    g.events.on('hit', (v, s) => { if (v === a && s && s.team === 1 && v.lastHit && v.lastHit.E < 4000) window.__P.hits++; });
    const B = g.ballistics, f = B.fire.bind(B); B.fire = (o, w, ...r) => { if (o && o.team === 1 && !w.frag) window.__P.shots++; return f(o, w, ...r); }; }, process.env.DIFF);
  // avance hacia el oeste por la avenida, con el equipo siguiendo, disparando de vez en cuando
  await pg.keyboard.down('KeyA'); 
  const tot = { cracks: 0, hits: 0, shots: 0 }, rows = [];
  for (let w = 0; w < 9; w++) {
    if (w === 4) await pg.keyboard.up('KeyA');
    await G(() => { const g = window.__game, a = g.player.a; a.aim = Math.PI; for (let k = 0; k < 3; k++) setTimeout(() => { a.gun.cd = 0; a.gun.mag = 30; a.gun.chamber = 1; a.fire(0.02, 1.1, 60); }, k * 120); });
    await waitGame(10);
    const s = await G(() => { const g = window.__game, P = window.__P, H = g.hostiles.filter((h) => h.a.alive); const r = { combate: H.filter((h) => h.state === 'combat' || h.state === 'reposition').length, disparos: P.shots, cerca: P.cracks, balazos: P.hits, x: g.player.a.x.toFixed(0) }; P.shots = P.cracks = P.hits = 0; return r; });
    rows.push(s); tot.cracks += s.cerca; tot.hits += s.balazos; tot.shots += s.disparos;
  }
  console.log(process.env.DIFF, JSON.stringify(rows.map((r) => [r.combate, r.disparos, r.cerca, r.balazos].join('/'))), 'TOTAL disparos', tot.shots, 'cerca', tot.cracks, 'balazos', tot.hits);
};
