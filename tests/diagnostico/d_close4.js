// combate real a corta distancia: IA activa, el jugador sigue al enemigo con el cursor y dispara en automático
module.exports = async (pg) => {
  const used = [];
  for (const dd of [1, 2, 3, 6, 10, 1, 2, 3]) {
    const id = await pg.evaluate(({ dd, used }) => { const g = window.__game, a = g.player.a;
      const h = g.hostiles.find((q) => q.a.alive && !q.a.mount && !used.includes(q.a.id)); if (!h) return null; const e = h.a;
      e.x = e.px = a.x - dd; e.y = e.py = a.y; a.gun.mag = 30; a.gun.chamber = 1; a.gun.reload = -1; a.gun.heat = 0; a.gun.mode = a.gun.w.modes.indexOf('AUTO');
      window.__t = { e, shots0: g.player.shots, hits: [], t0: g.time }; if (!window.__hk) { window.__hk = 1; g.events.on('hit', (t, sh, r) => { if (window.__t && t === window.__t.e && sh === a) window.__t.hits.push(r ? r.part + (r.pen ? '' : '·') : '-'); }); }
      return e.id; }, { dd, used });
    if (!id) break; used.push(id);
    await pg.waitForTimeout(150);
    const pos = async () => pg.evaluate(() => { const g = window.__game, e = window.__t.e; const [sx, sy] = g.renderer.toScreen(e.x, e.y); return [sx, sy, e.alive, e.downed, +e.height.toFixed(2), +Math.hypot(e.x - g.player.a.x, e.y - g.player.a.y).toFixed(1)]; });
    let p = await pos(); await pg.mouse.move(p[0], p[1]); await pg.mouse.down();
    const track = [];
    for (let k = 0; k < 30; k++) { p = await pos(); track.push(p[5]); if (!p[2]) break; await pg.mouse.move(p[0], p[1] - 4); await pg.waitForTimeout(100); }
    await pg.mouse.up();
    const r = await pg.evaluate(() => { const g = window.__game, T = window.__t; return { disparos: g.player.shots - T.shots0, impactos: T.hits, muerto: !T.e.alive, caido: !!T.e.downed, t: +(g.time - T.t0).toFixed(1) }; });
    console.log(`a ${dd} m: ${JSON.stringify(r)} · distancias ${track.slice(0, 6).join(',')}`);
    await pg.evaluate(() => { const e = window.__t.e; if (e.alive) { e.x = e.px = 3; e.y = e.py = 3; } window.__t = null; });
    await pg.waitForTimeout(400);
  }
};
