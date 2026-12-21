const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [];
  for (const [w, h, tag] of [[1440, 860, 'pc'], [844, 390, 'mob']]) {
    const pg = await br.newPage({ viewport: { width: w, height: h } }); pg.on('pageerror', (e) => errs.push(tag + ' ' + e.message));
    await pg.route('**/pixi.min.js', (r) => r.fulfill({ path: require('./pixi.js'), contentType: 'application/javascript' }));
    await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(1500);
    await pg.screenshot({ path: `/tmp/nm_${tag}_home.png` });
    for (const [v, m] of [['play', 'solo'], ['play', 'coop'], ['set'], ['keys']]) { await pg.evaluate(([v, m]) => window.__menuGo(v, m), [v, m]); await pg.waitForTimeout(400); await pg.screenshot({ path: `/tmp/nm_${tag}_${v}${m ? '_' + m : ''}.png` }); }
    await pg.close();
  }
  console.log(errs.join('\n') || 'NO ERRORS'); await br.close();
})();
