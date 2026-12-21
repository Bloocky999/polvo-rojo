module.exports = async (pg) => {
  const info = await pg.evaluate(() => { const g = window.__game, W = g.world, a = g.player.a;
    // miliciano dentro de un edificio con línea de tiro hacia fuera por su ventana
    for (const h of g.hostiles) { const b = h.a, i = W.idx(b.x, b.y); if (!(W.bid[i] && W.hi[i] > W.lo[i])) continue;
      for (const dd of [14, 18, 22]) { const x = b.x + Math.cos(b.dir ?? b.aim) * dd, y = b.y + Math.sin(b.dir ?? b.aim) * dd, j = W.idx(x, y); if (j < 0 || W.bid[j] || W.top[j] > 0.2) continue;
        if (!W.los(b.x, b.y, 1.5, x, y, 1.5)) continue; a.x = a.px = x; a.y = a.py = y; for (const m of g.squad) { m.a.x = m.a.px = x + 1.5; m.a.y = m.a.py = y + 1; m.order = { type: 'hold', x: m.a.x, y: m.a.y }; m.roe = 'hold'; } return { hx: b.x.toFixed(1), hy: b.y.toFixed(1), px: x.toFixed(1), py: y.toFixed(1), d: dd }; } }
    return null; });
  console.log('escena', JSON.stringify(info)); if (!info) return;
  await pg.waitForTimeout(9000);
  console.log('amenazas', await pg.evaluate(() => JSON.stringify(window.__game.player.threats.map((T) => ({ d: Math.round(Math.hypot(T.x - window.__game.player.a.x, T.y - window.__game.player.a.y)), n: T.n, hit: !!T.hit })))), 'radio', await pg.evaluate(() => [...document.querySelectorAll('#radio div')].map((e) => e.textContent).join(' | ')));
  await pg.screenshot({ path: '/tmp/threat.png' });
  // cámara apuntando con el cursor en el borde (vista más abierta)
  await pg.evaluate(() => { const g = window.__game; g.zoomT = 0.42; for (const h of g.hostiles) h.a.alive = h.a.alive; });
  await pg.mouse.move(1430, 450); await pg.mouse.down({ button: 'right' }); await pg.waitForTimeout(3500);
  console.log('cámara', await pg.evaluate(() => { const g = window.__game, c = g.renderer.cam, a = g.player.a, v = g.renderer.view0; return JSON.stringify({ off: +(c.x - a.x).toFixed(1), alcance_dcha: +(v.x0 + v.vw - a.x).toFixed(1), ads: a.ads }); }));
  await pg.mouse.move(720, 5); await pg.waitForTimeout(3000);
  console.log('cámara arriba', await pg.evaluate(() => { const g = window.__game, c = g.renderer.cam, a = g.player.a, v = g.renderer.view0; return JSON.stringify({ off: +(c.y - a.y).toFixed(1), alcance_arriba: +(a.y - v.y0).toFixed(1) }); }));
  await pg.mouse.up({ button: 'right' });
};
