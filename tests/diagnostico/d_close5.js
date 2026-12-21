module.exports = async (pg) => {
  await pg.evaluate(() => { const g = window.__game, B = g.ballistics, a = g.player.a; window.__log = [];
    const gh = B.groundHit.bind(B), hs = B.hitSurface.bind(B), ha = B.hitActor.bind(B), fi = B.fire.bind(B);
    B.fire = (o, w, x, y, z, ang, sl, n) => { fi(o, w, x, y, z, ang, sl, n); if (o === a) { const b = B.list[B.list.length - 1]; b._id = window.__log.length; const e = window.__T; window.__log.push({ ang: +ang.toFixed(3), sl: +sl.toFixed(3), z: +z.toFixed(2), e: e ? [+(e.x - a.x).toFixed(2), +(e.y - a.y).toFixed(2), +e.height.toFixed(2), e.crouch ? 'c' : 's', +Math.atan2(e.y - a.y, e.x - a.x).toFixed(3)] : null, res: '?' }); } };
    B.groundHit = (b, x, y, ci) => { if (b._id !== undefined) window.__log[b._id].res = 'suelo@' + Math.hypot(x - a.x, y - a.y).toFixed(1); return gh(b, x, y, ci); };
    B.hitSurface = (b, x, y, z, m, nx, ny) => { if (b._id !== undefined && window.__log[b._id].res === '?') window.__log[b._id].res = 'muro/obj ' + m + '@' + Math.hypot(x - a.x, y - a.y).toFixed(1) + ' z' + z.toFixed(2); return hs(b, x, y, z, m, nx, ny); };
    B.hitActor = (b, t, z) => { if (b._id !== undefined && window.__log[b._id].res === '?') window.__log[b._id].res = (t === window.__T ? 'BLANCO' : 'otro') + ' z' + z.toFixed(2); return ha(b, t, z); };
  });
  for (const dd of [2, 2, 3]) {
    await pg.evaluate((dd) => { const g = window.__game, a = g.player.a; const h = g.hostiles.find((q) => q.a.alive && !q.a.mount && !q._used); h._used = 1; const e = h.a; e.x = e.px = a.x - dd; e.y = e.py = a.y; window.__T = e; a.gun.mag = 30; a.gun.chamber = 1; a.gun.reload = -1; a.gun.heat = 0; a.gun.mode = a.gun.w.modes.indexOf('AUTO'); window.__log.length = 0; }, dd);
    const pos = async () => pg.evaluate(() => { const g = window.__game, e = window.__T; const [sx, sy] = g.renderer.toScreen(e.x, e.y); return [sx, sy, e.alive]; });
    let p = await pos(); await pg.mouse.move(p[0], p[1]); await pg.mouse.down();
    for (let k = 0; k < 14; k++) { p = await pos(); if (!p[2]) break; await pg.mouse.move(p[0], p[1] - 4); await pg.waitForTimeout(100); }
    await pg.mouse.up(); await pg.waitForTimeout(300);
    const L = await pg.evaluate(() => window.__log.slice(0, 14));
    console.log('--- a', dd, 'm'); for (const l of L) console.log(JSON.stringify(l));
    await pg.evaluate(() => { const e = window.__T; if (e.alive) { e.x = e.px = 3; e.y = e.py = 3; } });
  }
};
