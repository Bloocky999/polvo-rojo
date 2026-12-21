module.exports = async (pg) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 2000; i++) { await pg.waitForTimeout(100); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(1);
  const out = await G(async () => {
    const g = window.__game, a = g.player.a, res = [];
    for (const h of g.hostiles) h.update = () => {};
    const L = g.hostiles.filter((h) => h.a.alive && !h.a.mount).slice(0, 15);
    let k = 0;
    for (const face of [0, 45, 90, 135, 180]) for (let rep = 0; rep < 3; rep++) {
      const h = L[k++], t = h.a; const x = a.x - 18, y = a.y; t.x = t.px = x; t.y = t.py = y; t.vx = t.vy = 0; t.crouch = false;
      t.aim = (face * Math.PI) / 180; // 0 = mirando al jugador (que está al este)
      g.index?.rebuild(g.actors); const parts = {}; let n = 0;
      const on = (v, s, r) => { if (v === t && r) { parts[r.part + (r.pen ? '' : '(prot)')] = (parts[r.part + (r.pen ? '' : '(prot)')] || 0) + 1; n++; } };
      g.events.on('hit', on);
      for (let s = 0; s < 120 && t.alive; s++) {
        a.aim = Math.atan2(t.y - a.y, t.x - a.x) + (Math.random() - 0.5) * 0.02; a.gun.cd = 0; a.gun.mag = 30; a.gun.chamber = 1; a.gun.heat = 0; a.gun.jam = false; a.gun.hot = false;
        a.fire(0.004, t.aimZFrom(a), 18);
        for (let st = 0; st < 6; st++) g.ballistics.update(1 / 60);
        t.health.update(0.1); if (t.alive && t.health.dead) t.die(0, a);
      }
      g.events.off ? g.events.off('hit', on) : (g.events.l && (g.events.l.hit = g.events.l.hit.filter((f) => f !== on)));
      res.push({ face, muerto: !t.alive, impactos: n, causa: t.health.cause, zonas: parts, sangre: Math.round(t.health.blood), torax: Math.round(t.health.p.thorax) });
      t.x = t.px = 5; t.y = t.py = 5;
    }
    return res;
  });
  for (const r of out) console.log(JSON.stringify(r));
};
