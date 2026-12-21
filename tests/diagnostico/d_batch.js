// lote: puertas cerradas con llave, quieto al ser tratado, munición (J), municionero (K y IA), orden de limpiar
module.exports = async (pg, errs, SP) => {
  await pg.waitForTimeout(2000);
  const E = (f, ...a) => pg.evaluate(f, ...a);
  console.log('puertas', await E(() => { const g = window.__game, L = g.doors.list || g.doors.doors || g.D.doors; const all = g.D.doors.filter((d) => d.kind === 'door'); const lk = all.filter((d) => d.locked); return JSON.stringify({ n: all.length, locked: lk.length }); }));
  console.log('patada', await E(() => { const g = window.__game, a = g.player.a, d = g.D.doors.find((d) => d.locked); if (!d) return 'sin puertas'; const r = []; g.doors.toggle(d, a, false); r.push('abrir:' + !!d.open + '/' + d.locked); for (let k = 0; k < 4 && d.locked; k++) { a.act = null; g.doors.toggle(d, a, true); r.push('patada' + k + ':' + d.locked + '/' + d.lockHP); } return r.join(' '); }));
  // quieto mientras le tratan
  await E(() => { const g = window.__game, a = g.player.a, m = g.squad[0].a; a.act = null; m.x = m.px = a.x - 1; m.y = m.py = a.y; m.act = { type: 'aid', t: 0, dur: 4, target: a, done: () => {} }; window.__p0 = [a.x, a.y]; });
  await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1200); await pg.keyboard.up('KeyW');
  console.log('tratado, se mueve', await E(() => { const a = window.__game.player.a; return Math.hypot(a.x - window.__p0[0], a.y - window.__p0[1]).toFixed(3); }));
  await E(() => { window.__game.squad[0].a.act = null; });
  // K: el municionero (jugador) pasa munición a un compañero sin cargadores
  const r1 = await E(() => { const g = window.__game, a = g.player.a, m = g.squad[1].a; m.x = m.px = a.x + 1.2; m.y = m.py = a.y; g.squad[1].order = { type: 'hold', x: m.x, y: m.y }; const w = m.gun.w; for (const it of m.inv.all()) if (it.def.magType === w.magType) it.parent.remove(it); m.syncMags(); return m.gun.w.id + ' mags ' + m.gun.mags.length; });
  await pg.waitForTimeout(300); await pg.keyboard.press('KeyK'); await pg.waitForTimeout(2600);
  console.log('K', r1, '->', await E(() => window.__game.squad[1].a.gun.mags.length));
  await pg.screenshot({ path: '/tmp/b_k.png' });
  // municionero IA: el jugador se queda sin cargadores; el compañero 2 pasa a municionero
  await E(async () => { const g = window.__game, a = g.player.a, I = await import('./js/sim/items.js'); const s = g.squad[2]; s.a.role = 'ammo'; s.a.setInventory(I.buildLoadout('ammo')); s.order = { type: 'follow' }; s.a.x = s.a.px = a.x + 6; s.a.y = s.a.py = a.y + 2;
    a.role = 'rifle'; const w = a.gun.w; for (const it of a.inv.all()) if (it.def.magType === w.magType) it.parent.remove(it); a.syncMags(); window.__m0 = a.gun.mags.length; });
  await pg.waitForTimeout(9000);
  console.log('IA municionero', await E(() => { const g = window.__game; return JSON.stringify({ antes: window.__m0, ahora: g.player.a.gun.mags.length, st: g.squad[2].status }); }));
  // limpiar: edificio más cercano al jugador
  const cl = await E(async () => { const g = window.__game, W = g.world, a = g.player.a, A = await import('./js/sim/ai.js'); let best = null;
    for (let r = 4; r < 60 && !best; r += 2) for (let k = 0; k < 24 && !best; k++) { const x = a.x + Math.cos(k / 24 * 6.283) * r, y = a.y + Math.sin(k / 24 * 6.283) * r, R = A.clearRoute(g, x, y, a.x, a.y); if (R && R.pts.length > 3) best = { x, y, n: R.pts.length }; }
    if (!best) return 'sin edificio'; for (const m of g.squad) { m.a.alive = true; m.command('clear', best.x, best.y, a); } window.__cl = best; return JSON.stringify(best); });
  console.log('limpiar', cl);
  for (let k = 0; k < 6; k++) { await pg.waitForTimeout(6000); console.log(' ', await E(() => window.__game.squad.map((m) => m.order.type + ':' + (m.order.i ?? '') + '/' + (m.order.pts?.length ?? '') + ' ' + m.status).join(' | '))); }
  await pg.screenshot({ path: '/tmp/b_clear.png' });
};
