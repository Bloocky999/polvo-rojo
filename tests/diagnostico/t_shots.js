const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [w, h, tag] of [[1440, 860, 'pc'], [844, 390, 'mob']]) {
    const pg = await br.newPage({ viewport: { width: w, height: h } });
    await pg.route('**/pixi.min.js', (r) => r.fulfill({ path: require('./pixi.js'), contentType: 'application/javascript' }));
    await pg.route('**/fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
    await pg.goto('http://localhost:8765/' + (process.argv[2] || 'index.html')); await pg.waitForTimeout(800);
    for (const t of (process.argv[3] || 'op,role,team').split(',')) { await pg.evaluate((t) => { const b = document.querySelector(`#mTabs button[data-t=${t}]`); if (b) b.click(); else if (window.__menuGo) window.__menuGo(t); }, t); await pg.waitForTimeout(300); await pg.screenshot({ path: `/tmp/menu_${tag}_${t}.png` }); }
    await pg.close();
  }
  await br.close();
})();
