module.exports = async (pg, errs) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); for (let i = 0; i < 400; i++) { await pg.waitForTimeout(150); if ((await G(() => window.__game.time)) - t0 >= s) break; } };
  await waitGame(1);
  // 1) agachado con Ctrl y moverse
  const y0 = await G(() => window.__game.player.a.y);
  await pg.keyboard.down('ControlLeft'); await waitGame(0.3); await pg.keyboard.down('KeyW'); await waitGame(1.5); await pg.keyboard.up('KeyW'); await pg.keyboard.up('ControlLeft');
  const y1 = await G(() => window.__game.player.a.y);
  console.log('Ctrl+W agachado: avance', (y0 - y1).toFixed(2), 'm');
  await pg.keyboard.press('KeyC'); await pg.keyboard.down('KeyA'); await waitGame(1.2); await pg.keyboard.up('KeyA');
  console.log('C + A: agachado', await G(() => window.__game.player.a.crouch), 'x', (await G(() => window.__game.player.a.x)).toFixed(2));
  await pg.keyboard.press('KeyC');
  // 2) Ctrl + rueda: el navegador no hace zoom
  console.log('Ctrl+rueda anulada:', await G(() => { const e = new WheelEvent('wheel', { deltaY: 100, ctrlKey: true, cancelable: true, bubbles: true }); document.body.dispatchEvent(e); return e.defaultPrevented; }), '· Ctrl+= anulado:', await G(() => { const e = new KeyboardEvent('keydown', { code: 'Equal', key: '=', ctrlKey: true, cancelable: true, bubbles: true }); document.body.dispatchEvent(e); return e.defaultPrevented; }));
  // 3) apoyo: buscar celdas con alféizar (ventana) y con sacos, colocar al jugador delante y mirar
  const res = await G(() => {
    const g = window.__game, W = g.world, a = g.player.a, pc = g.player, out = {};
    const tryAt = (label, pred, crouch) => {
      for (let i = 0; i < W.n; i += 7) { if (!pred(i)) continue; const cx = (i % W.gw + 0.5) / 8, cy = ((i / W.gw | 0) + 0.5) / 8;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const px = cx + dx * 0.55, py = cy + dy * 0.55, j = W.idx(px, py); if (j < 0 || W.block[j] || W.solidAt(j, 1.5)) continue;
          a.x = a.px = px; a.y = a.py = py; a.vx = a.vy = 0; a.speed = 0; a.crouch = crouch; a.aim = Math.atan2(-dy, -dx); const r = pc.findRest(); if (r) return out[label] = { pos: [px.toFixed(1), py.toFixed(1)], z: r.z.toFixed(2), d: r.d.toFixed(2) }; } }
      out[label] = null; };
    tryAt('ventana_de_pie', (i) => (W.flag[i] & 1) && W.lo[i] > 0.9 && W.lo[i] < 1.2, false);
    tryAt('sacos_de_pie', (i) => W.smat[i] === 0 ? false : (W.top[i] > 0.95 && W.top[i] < 1.1 && W.hi[i] <= W.lo[i]), false);
    tryAt('muro_bajo_agachado', (i) => W.top[i] > 0.5 && W.top[i] < 0.9 && W.hi[i] <= W.lo[i], true);
    a.crouch = false; a.x = a.px = 120; a.y = a.py = 60; out.campo_abierto = pc.findRest(); return out; });
  console.log('apoyos:', JSON.stringify(res));
  // 4) efecto: dispersión y retroceso con y sin apoyo, en la ventana
  const cmp = await G(() => { const g = window.__game, a = g.player.a, pc = g.player, W = g.world;
    for (let i = 0; i < W.n; i += 7) { if (!((W.flag[i] & 1) && W.lo[i] > 0.9 && W.lo[i] < 1.2)) continue; const cx = (i % W.gw + 0.5) / 8, cy = ((i / W.gw | 0) + 0.5) / 8;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const px = cx + dx * 0.55, py = cy + dy * 0.55, j = W.idx(px, py); if (j < 0 || W.block[j] || W.solidAt(j, 1.5)) continue; a.x = a.px = px; a.y = a.py = py; a.crouch = false; a.aim = Math.atan2(-dy, -dx); if (pc.findRest()) return { x: px, y: py, ang: a.aim }; } } });
  if (cmp) { await G((c) => { const g = window.__game, a = g.player.a; a.x = a.px = c.x; a.y = a.py = c.y; a.vx = a.vy = 0; window.__aim = c; }, cmp);
    const [sx, sy] = await G((c) => window.__game.renderer.toScreen(c.x + Math.cos(c.ang) * 8, c.y + Math.sin(c.ang) * 8), cmp);
    await pg.mouse.move(sx, sy); await pg.mouse.down({ button: 'right' }); await waitGame(0.8);
    console.log('en la ventana, con mira: apoyada', !!(await G(() => window.__game.player.rest)), '· dispersión', (await G(() => window.__game.player.spread)).toFixed(4), '· texto', await G(() => document.getElementById('wStance').textContent));
    await G(() => { window.__game.player.findRest = () => null; window.__game.player.rest = null; }); await waitGame(0.5);
    console.log('misma posición sin apoyo: dispersión', (await G(() => window.__game.player.spread)).toFixed(4));
    await pg.mouse.up({ button: 'right' }); }
};
