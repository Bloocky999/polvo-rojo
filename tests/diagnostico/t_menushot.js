const { chromium } = require('playwright');
(async () => { const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1440, height: 900 } });
  await pg.route('**/pixi.min.js', (r) => r.fulfill({ path: require('./pixi.js'), contentType: 'application/javascript' }));
  await pg.addInitScript({ content: "localStorage.setItem('uc2.seed', '31337'); localStorage.setItem('uc2.map', JSON.stringify('proc'));" });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(1200); await pg.evaluate(() => window.__menuGo('play', 'solo')); await pg.waitForTimeout(2500);
  await pg.evaluate(() => document.getElementById('mMapCv').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(400);
  await pg.screenshot({ path: '/tmp/menu_map.png' }); console.log(errs.length ? errs : 'sin errores'); await br.close(); })();
