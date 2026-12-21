module.exports = async (pg) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 2000; i++) { await pg.waitForTimeout(200); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(1);
  await G(() => { const g = window.__game, W = g.world, a = g.player.a; const n = W.nearestNav(112, 60, 20); const x = (n % W.nw + 0.5) * 0.25, y = (((n / W.nw) | 0) + 0.5) * 0.25;
    a.x = a.px = x; a.y = a.py = y; g.player.crouchT = true; for (const m of g.squad) { m.a.x = m.a.px = x + 1.5; m.a.y = m.a.py = y + 1; }
    window.__P = { cracks: 0, hits: 0, shotsAt: 0, win: [] }; const A = g.audio, cr = A.crack.bind(A); A.crack = (...r) => { window.__P.cracks++; return cr(...r); };
    g.events.on('hit', (v, s) => { if (v === a) window.__P.hits++; });
    const B = g.ballistics, f = B.fire.bind(B); B.fire = (owner, w, ...r) => { if (owner && owner.team === 1 && !w.frag) window.__P.shotsAt++; return f(owner, w, ...r); };
    // el jugador dispara de vez en cuando hacia el oeste para delatarse
    window.__shoot = setInterval(() => { if (!g.running) return; a.aim = Math.PI + (Math.random() - 0.5); for (let k = 0; k < 3; k++) setTimeout(() => { a.gun.cd = 0; a.gun.mag = 30; a.gun.chamber = 1; a.fire(0.02, 1.1, 60); }, k * 120); }, 9000);
    return [x.toFixed(1), y.toFixed(1)]; });
  for (let w = 0; w < 8; w++) {
    await waitGame(10);
    const s = await G(() => { const g = window.__game, a = g.player.a, H = g.hostiles.filter((h) => h.a.alive); const P = window.__P;
      const r = { t: g.time.toFixed(0), combate: H.filter((h) => h.state === 'combat' || h.state === 'reposition').length, cerca40: H.filter((h) => Math.hypot(h.a.x - a.x, h.a.y - a.y) < 40).length, alerta: H.filter((h) => h.state === 'alert' || h.state === 'reinforce').length, disparosMilicia: P.shotsAt, pasanCerca: P.cracks, impactos: P.hits, vivos: H.length };
      P.shotsAt = 0; P.cracks = 0; P.hits = 0; return r; });
    console.log(JSON.stringify(s));
  }
};
