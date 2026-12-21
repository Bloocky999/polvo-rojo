module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(150); };
  // explosión: captura en el fotograma en que estalla
  await G(() => { const g = window.__game; const o = g.explosives.explode.bind(g.explosives); g.explosives.explode = (...a) => { window.__boom = g.time; return o(...a); }; });
  const scr = await G(() => { const g = window.__game, a = g.player.a; return g.renderer.toScreen(a.x - 11, a.y - 1); });
  await pg.mouse.move(scr[0], scr[1]); await pg.keyboard.down('KeyG'); await waitGame(0.2); await pg.keyboard.up('KeyG');
  while (!(await G(() => window.__boom))) await pg.waitForTimeout(60);
  await pg.screenshot({ path: SP + '/x0.png' }); await waitGame(0.25); await pg.screenshot({ path: SP + '/x1.png' }); await waitGame(1.5); await pg.screenshot({ path: SP + '/x2.png' });
  // botín: matar a un hostil, llevar al operador a su lado y registrar el cuerpo
  const info = await G(() => { const g = window.__game, W = g.world; const h = g.hostiles.find((q) => !q.a.mount && q.a.guns[0].id === 'akm') || g.hostiles.find((q) => !q.a.mount); h.a.takeHit('head', 999, 3000, 1, 0, g.player.a); const a = g.player.a; const n = W.nearestNav(h.a.x + 0.8, h.a.y, 8); a.x = a.px = (n % W.nw + 0.5) * 0.25; a.y = a.py = (((n / W.nw) | 0) + 0.5) * 0.25; for (const q of g.hostiles) if (Math.hypot(q.a.x - a.x, q.a.y - a.y) < 50) q.a.health.hit = () => ({ pen: false, prot: '', dmg: 0 }); return h.a.guns[0].id; });
  await waitGame(1.0); await pg.keyboard.press('Tab'); await waitGame(0.2);
  console.log('loot', info, await G(() => { const u = window.__game.invUI; return JSON.stringify({ title: u.loot && u.loot.title, items: u.loot && u.loot.grid.items.map((i) => i.def.id + (i.count !== undefined ? ':' + i.count : '')) }); }));
  await pg.screenshot({ path: SP + '/l0.png' });
  // doble clic en el primer cargador del cuerpo: pasa al inventario
  const mag = await G(() => { const e = [...document.querySelectorAll('#invLoot .item')].find((x) => x._it.def.kind === 'mag'); if (!e) return null; const r = e.getBoundingClientRect(); window.__m = e._it; return [r.left + 8, r.top + 8]; });
  if (mag) { await pg.mouse.dblclick(mag[0], mag[1]); await waitGame(0.1); console.log('dbl', await G(() => window.__m.parent && window.__m.parent.name)); }
  // arrastrar el AKM del cuerpo a la ranura del arma principal (intercambio con el M4)
  const gun = await G(() => { const e = [...document.querySelectorAll('#invLoot .item')].find((x) => x._it.def.kind === 'weapon'); if (!e) return null; const r = e.getBoundingClientRect(); const s = document.querySelector('.slot[data-slot="primary"]').getBoundingClientRect(); return [r.left + 10, r.top + 10, s.left + 40, s.top + 30]; });
  if (gun) { await pg.mouse.move(gun[0], gun[1]); await pg.mouse.down(); await pg.mouse.move(gun[2], gun[3], { steps: 10 }); await pg.mouse.up(); await waitGame(0.1);
    console.log('swap', await G(() => { const a = window.__game.player.a, u = window.__game.invUI; return JSON.stringify({ guns: a.guns.map((q) => q.id + ':' + q.mag + '+' + q.chamber + '/' + q.mags.length), loot: u.loot.grid.items.map((i) => i.def.id) }); })); }
  // girar un objeto dentro del portaplacas: arrastrar un cargador a un hueco libre de la mochila con R
  const mv = await G(() => { const u = window.__game.invUI, inv = window.__game.player.a.inv, it = inv.rig.items.find((i) => i.def.kind === 'mag'); const pk = inv.pack; let spot = null; for (let y = 0; y < pk.h && !spot; y++) for (let x = 0; x < pk.w && !spot; x++) if (pk.fits(it, x, y, !it.rot)) spot = [x, y]; const e = [...document.querySelectorAll('#invRig .item')].find((q) => q._it === it), r = e.getBoundingClientRect(), gr = document.querySelector('#invPack .grid').getBoundingClientRect(); window.__r = it; return { s: [r.left + 10, r.top + 10], d: [gr.left + spot[0] * 46 + 10, gr.top + spot[1] * 46 + 10], spot, rot0: it.rot }; });
  await pg.mouse.move(mv.s[0], mv.s[1]); await pg.mouse.down(); await pg.mouse.move(mv.s[0] + 30, mv.s[1] + 30, { steps: 3 }); await pg.keyboard.press('KeyR'); await pg.mouse.move(mv.d[0], mv.d[1], { steps: 8 }); await pg.screenshot({ path: SP + '/l1.png' }); await pg.mouse.up();
  console.log('rotmove', JSON.stringify(mv), await G(() => { const it = window.__r, inv = window.__game.player.a.inv; return JSON.stringify({ inPack: it.parent === inv.pack, rot: it.rot, x: it.x, y: it.y }); }));
  await pg.screenshot({ path: SP + '/l2.png' });
  // menú contextual
  const it3 = await G(() => { const e = document.querySelector('#invRig .item'); const r = e.getBoundingClientRect(); return [r.left + 10, r.top + 10]; });
  await pg.mouse.click(it3[0], it3[1], { button: 'right' }); await waitGame(0.05); await pg.screenshot({ path: SP + '/l3.png' });
  console.log('menu', await G(() => [...document.querySelectorAll('#invMenu button')].map((b) => b.textContent).join('|')));
  await pg.keyboard.press('Escape'); await waitGame(0.3);
  // recarga con el AKM recogido
  await pg.keyboard.press('Digit1'); await waitGame(0.6); await pg.keyboard.press('KeyR'); await waitGame(3.2);
  console.log('akReload', await G(() => { const a = window.__game.player.a; return a.gun.id + ' ' + a.gun.mag + '+' + a.gun.chamber + '/' + JSON.stringify(a.gun.mags); }));
  await pg.screenshot({ path: SP + '/l4.png' });
};
