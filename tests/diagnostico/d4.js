module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(200); };
  // M203 en una dirección despejada, sin compañeros delante
  await G(() => { const g = window.__game; window.__exp = []; const o = g.explosives.explode.bind(g.explosives); g.explosives.explode = (...a) => { window.__exp.push(a.slice(0, 2).map((v) => +v.toFixed(1)).concat(a[4])); return o(...a); };
    const sg = g.explosives.stepGL.bind(g.explosives); g.explosives.stepGL = (o, dt) => { const n = g.explosives.list.length; sg(o, dt); if (g.explosives.list.length < n) window.__glEnd = { x: o.x.toFixed(1), y: o.y.toFixed(1), z: o.z.toFixed(2), flown: o.flown.toFixed(1) }; }; });
  await pg.keyboard.press('Digit3'); await waitGame(0.8);
  const tgt = await G(() => { const g = window.__game, W = g.world, a = g.player.a; let found = false; for (let px = 170; px > 60 && !found; px -= 4) for (let py = 20; py < 110 && !found; py += 4) { if (!W.nav[W.navCell(px, py)] || W.indoor(px, py)) continue; for (let k = 0; k < 36; k++) { const an = k * 0.1745; if (W.los(px, py, 1.5, px + Math.cos(an) * 20, py + Math.sin(an) * 20, 0.3) && Math.abs(Math.sin(an)) < 0.5) { a.x = a.px = px; a.y = a.py = py; found = true; break; } } }
  window.__game.renderer.cam.x = a.x; window.__game.renderer.cam.y = a.y; window.__game.zoomT = 0.45; return found; });
  await waitGame(2.5); console.log('pscr', await G(() => JSON.stringify(window.__game.renderer.toScreen(window.__game.player.a.x, window.__game.player.a.y))));
  const tgt2 = await G(() => { const g = window.__game, W = g.world, a = g.player.a; for (let k = 0; k < 72; k++) { const an = k * 0.0873, tx = a.x + Math.cos(an) * 18, ty = a.y + Math.sin(an) * 18; const sc = g.renderer.toScreen(tx, ty); if (sc[0] < 10 || sc[1] < 10 || sc[0] > 1430 || sc[1] > 850) continue; if (!W.los(a.x, a.y, 1.5, tx, ty, 0.3)) continue; if (g.squad.some((m) => { const t = ((m.a.x - a.x) * Math.cos(an) + (m.a.y - a.y) * Math.sin(an)); return t > 0 && Math.abs(-(m.a.x - a.x) * Math.sin(an) + (m.a.y - a.y) * Math.cos(an)) < 1.5; })) continue; return { s: g.renderer.toScreen(tx, ty), an }; } return null; });
  console.log('glTarget', tgt, JSON.stringify(tgt2)); const tgt_ = tgt2;
  await pg.mouse.move(tgt_.s[0], tgt_.s[1]); await waitGame(0.5); console.log('aimchk', await G((s) => { const g = window.__game, a = g.player.a, w = g.renderer.toWorld(s[0], s[1]); return JSON.stringify({ p: [a.x.toFixed(1), a.y.toFixed(1)], w: w.map((v) => v.toFixed(1)), d: Math.hypot(w[0] - a.x, w[1] - a.y).toFixed(1), aim: a.aim.toFixed(2) }); }, tgt_.s)); await pg.mouse.down(); await waitGame(0.1); await pg.mouse.up(); await waitGame(0.25); await pg.screenshot({ path: SP + '/gl0.png' }); await waitGame(1.0); await pg.screenshot({ path: SP + '/gl1.png' });
  console.log('gl', await G(() => JSON.stringify({ exp: window.__exp, end: window.__glEnd })));
  await pg.keyboard.press('Digit1'); await waitGame(0.8); if (process.env.ONLYGL) return;
  // interior cerrado
  const ind = await G(() => {
    const g = window.__game, W = g.world, out = [];
    for (let b = 1; b < W.bld.length; b++) for (const r of W.bld[b].rects) { const w = r[2] - r[0], h = r[3] - r[1]; if (w < 6 || h < 6 || w * h > 160) continue; const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2; if (!W.nav[W.navCell(cx, cy)] || W.bid[W.idx(cx, cy)] !== b) continue;
      // distancia a pared en 4 direcciones
      const dirs = []; for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { let d = 0; while (d < 10 && W.nav[W.navCell(cx + dx * d, cy + dy * d)]) d += 0.1; if (d < 10 && W.bid[W.idx(cx + dx * (d + 0.3), cy + dy * (d + 0.3))] === b) dirs.push([dx, dy, +d.toFixed(1)]); }
      if (dirs.length >= 3) out.push({ b, r, cx, cy, dirs }); }
    const best = out[0]; const a = g.player.a; a.x = a.px = best.cx; a.y = a.py = best.cy;
    for (const d of g.doors.list || g.doors.doors || []) if (d.open && d.cx > best.r[0] - 1.5 && d.cx < best.r[2] + 1.5 && d.cy > best.r[1] - 1.5 && d.cy < best.r[3] + 1.5) g.doors.toggle(d, a, false);
    g.squad.forEach((m, k) => { const n = W.nearestNav(best.cx + (k - 1) * 0.9, best.cy + 0.8, 8); m.a.x = m.a.px = (n % W.nw + 0.5) * 0.25; m.a.y = m.a.py = (((n / W.nw) | 0) + 0.5) * 0.25; m.command('follow'); });
    for (const h of g.hostiles) if (Math.hypot(h.a.x - a.x, h.a.y - a.y) < 45) { h.a.health.dead = true; h.a.die(0, null); }
    return { n: out.length, best };
  });
  console.log('building', JSON.stringify(ind));
  const b = ind.best, rep = () => G((bid) => { const g = window.__game, W = g.world, a = g.player.a; return g.squad.map((m) => (W.bid[W.idx(m.a.x, m.a.y)] === bid ? 'in' : 'OUT') + ':' + Math.hypot(m.a.x - a.x, m.a.y - a.y).toFixed(1) + ':' + m.status).join(' | ') + ' || P ' + (W.bid[W.idx(a.x, a.y)] === bid ? 'in' : 'out') + ' ' + a.x.toFixed(1) + ',' + a.y.toFixed(1); }, b.b);
  const key = { '0,-1': 'KeyW', '1,0': 'KeyD', '0,1': 'KeyS', '-1,0': 'KeyA' };
  let bad = 0, tot = 0;
  for (const [dx, dy] of b.dirs.concat(b.dirs)) {
    const k0 = key[dx + ',' + dy]; await pg.keyboard.down(k0);
    for (let k = 0; k < 60; k++) { await waitGame(0.08); if (await G(([dx, dy]) => { const g = window.__game, W = g.world, a = g.player.a; return !W.nav[W.navCell(a.x + dx * 0.5, a.y + dy * 0.5)]; }, [dx, dy])) break; }
    await pg.keyboard.up(k0);
    for (let k = 0; k < 8; k++) { await waitGame(0.5); const r = await rep(); tot++; if (r.includes('P in') && r.includes('OUT')) bad++; if (k % 3 === 2) console.log(k0, r); }
  }
  await pg.screenshot({ path: SP + '/f0.png' });
  console.log('indoor violations', bad, '/', tot);
};
