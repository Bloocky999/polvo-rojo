// HUD nuevo, compañero herido al lado, menú médico e inventario
module.exports = async (pg, errs, SP) => {
  await pg.waitForTimeout(2500);
  await pg.evaluate(() => { const g = window.__game, a = g.player.a, m = g.squad[0].a, m2 = g.squad[1].a;
    m.x = m.px = a.x - 1.2; m.y = m.py = a.y + 0.6; m.health.bleeds.push({ part: 'armL', rate: 14, heavy: true, n: 1, age: 0 }); m.health.p.armL *= 0.4; m.health.blood = 4100;
    m2.health.bleeds.push({ part: 'legR', rate: 3, heavy: false, n: 1, age: 0 }); a.health.p.legL *= 0.7; g.squad[0].order = { type: 'hold', x: m.x, y: m.y }; });
  await pg.waitForTimeout(1500); await pg.screenshot({ path: '/tmp/ui_hud.png' });
  await pg.keyboard.press('KeyH'); await pg.waitForTimeout(800); await pg.screenshot({ path: '/tmp/ui_med.png' });
  console.log('paciente', await pg.evaluate(() => window.__game.medUI.nameOf(window.__game.medUI.patient)));
  await pg.keyboard.press('Space'); await pg.waitForTimeout(6000);
  console.log('tras tratar', await pg.evaluate(() => { const m = window.__game.squad[0].a; return JSON.stringify({ bleeds: m.health.bleeds.length, x: m.x.toFixed(2), log: window.__game.medUI.logLines }); }));
  await pg.screenshot({ path: '/tmp/ui_med2.png' });
  await pg.keyboard.press('KeyH'); await pg.waitForTimeout(400); await pg.keyboard.press('Tab'); await pg.waitForTimeout(800); await pg.screenshot({ path: '/tmp/ui_inv.png' }); await pg.keyboard.press('Tab');
  // compañero caído fuera de pantalla
  await pg.evaluate(() => { const g = window.__game, m = g.squad[2].a; m.x = m.px = g.player.a.x - 30; m.y = m.py = g.player.a.y - 4; m.downed = true; g.squad[2].order = { type: 'hold', x: m.x, y: m.y }; });
  await pg.waitForTimeout(1200); await pg.screenshot({ path: '/tmp/ui_off.png' });
};
