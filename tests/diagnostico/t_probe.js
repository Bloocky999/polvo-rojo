const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] }); const pg = await br.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route('**/pixi.min.js', (r) => r.fulfill({ path: require('./pixi.js'), contentType: 'application/javascript' }));
  await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(800);
  await pg.click('#mNav button:has-text("Multijugador")'); await pg.click('#mpProbe'); await pg.waitForTimeout(11000);
  console.log(await pg.evaluate(() => document.getElementById('mpProbeOut').textContent)); console.log(errs.join('\n') || 'NO ERRORS'); await br.close();
})();
