module.exports = async (pg) => {
  await pg.waitForTimeout(2000); const E = (f, ...a) => pg.evaluate(f, ...a);
  await E(() => { const g = window.__game, a = g.player.a, W = g.world;
    for (let r = 0; r < 40; r++) { const x = a.x - r, y = a.y; let ok = true; for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const c = W.idx(x + i * 0.2, y + j * 0.2); if (c < 0 || W.solidAt(c, 1.4) || W.solidAt(c, 0.5)) ok = false; } if (ok) { a.x = a.px = x; a.y = a.py = y; break; } }
    for (const m of g.squad) { m.a.x = m.a.px = a.x + 25; } g.zoomT = 3; });
  await pg.waitForTimeout(800);
  const { width: w, height: h } = pg.viewportSize(); const n = [];
  for (const [nm, dx, dy] of [['N', 0, -250], ['E', 300, 0], ['S', 0, 250], ['O', -300, 0]]) for (const k of ['KeyQ', 'KeyE']) {
    await pg.mouse.move(w / 2 + dx, h / 2 + dy); await pg.keyboard.down(k); await pg.waitForTimeout(1300);
    const r = await E(() => { const g = window.__game, a = g.player.a, rg = a.rig, v = g.view0; const p = rg.root.toGlobal({ x: 0, y: 0 }); return { lx: a.leanX.toFixed(2), ly: a.leanY.toFixed(2), pies: Math.hypot(rg.root.x - a.x, rg.root.y - a.y).toFixed(3), tronco: rg.upper.x.toFixed(0), v, ax: a.x, ay: a.y }; });
    console.log(nm, k, r.lx, r.ly, 'pies desplazados', r.pies, 'tronco cm', r.tronco);
    const vx = r.v ? (r.ax - r.v.x0) / r.v.vw * w : w / 2, vy = r.v ? (r.ay - r.v.y0) / r.v.vh * h : h / 2;
    await pg.screenshot({ path: `/tmp/ln_${nm}_${k}.png`, clip: { x: Math.max(0, Math.min(w - 320, vx - 160)), y: Math.max(0, Math.min(h - 320, vy - 160)), width: 320, height: 320 } });
    await pg.keyboard.up(k); await pg.waitForTimeout(500);
  }
  // balas contra alguien inclinado (a la derecha): por donde estaba la cabeza ya no hay nada; donde está, sí
  console.log(await E(() => { const g = window.__game, a = g.squad[0].a, o = g.player.a, B = g.ballistics, W = o.gun.w; a.x = a.px = o.x; a.y = a.py = o.y - 2; const out = [];
    const orig = B.hitActor; let got = null; B.hitActor = function (b, t, z) { if (t === a) got = (z / a.height).toFixed(2); return false; };
    for (const ln of [0, 0.42]) { a.leanX = ln; a.leanY = 0; for (const [nm, dx, z] of [['cabeza en su sitio', 0, 1.7], ['cabeza a +0,42', 0.42, 1.7], ['pecho a +0,3', 0.3, 1.3], ['piernas', 0, 0.6]]) { got = null; const b = { x: a.x + dx, y: a.y + 0.9, z, dx: 0, dy: -1, dz: 0, v: 800, E: W.E0, w: W, owner: o, dist: 5, life: 0, cracked: new Set() }; B.step(b, 0.002); out.push(`${ln ? 'inclinado' : 'recto'} ${nm}: ${got ? 'impacto ' + got : 'no'}`); } }
    B.hitActor = orig; return out.join('\n'); }));
};
