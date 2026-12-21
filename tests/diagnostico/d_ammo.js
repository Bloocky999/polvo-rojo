module.exports = async (pg) => {
  await pg.waitForTimeout(1500); const E = (f) => pg.evaluate(f);
  console.log('inicio', await E(() => { const a = window.__game.player.a; return a.gun.w.id + ' ammo ' + a.gun.ammo + ' cajas ' + a.inv.all().filter((i) => i.def.kind === 'ammo').map((i) => i.def.ammo + 'x' + i.count).join(','); }));
  await pg.keyboard.press('KeyJ'); await pg.waitForTimeout(300);
  console.log('J', await E(() => { const a = window.__game.player.a; return a.gun.prefAmmo + ' | ' + (document.querySelector('#toast,.toast')?.textContent || ''); }));
  console.log('barras', await E(() => [...document.querySelectorAll('#hud *')].filter((e) => e.getBoundingClientRect().height > 120 && e.getBoundingClientRect().width < 12).map((e) => e.className + ':' + Math.round(e.getBoundingClientRect().height)).join(' ') || 'ninguna alta'));
  await pg.screenshot({ path: '/tmp/b_ammo.png' });
};
