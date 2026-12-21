const { chromium } = require('playwright'); const SP = __dirname;
(async () => { const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1500, height: 1000 } }); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.route('**/pixi.min.js', (r) => r.fulfill({ path: require('./pixi.js'), contentType: 'application/javascript' }));
  await pg.goto('http://localhost:8765/icontest.html?s=' + (process.env.S || 46)); await pg.waitForTimeout(800); await pg.screenshot({ path: SP + '/ic.png', fullPage: true });
  console.log(errs.join('\n') || 'NO ERRORS'); await br.close(); })();
