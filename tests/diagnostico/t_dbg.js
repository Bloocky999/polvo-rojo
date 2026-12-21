const { chromium } = require('playwright');
const SP = __dirname;
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await br.newPage({ viewport: { width: 1440, height: 860 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 4).join(' | '))); pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'log') errs.push(m.type() + ' ' + m.text().slice(0, 300)); });
  await pg.route('**/pixi.min.js', (r) => r.fulfill({ path: require('./pixi.js'), contentType: 'application/javascript' }));
  await pg.route('**/fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await pg.addInitScript({ content: `localStorage.setItem('uc2.map', JSON.stringify('${process.env.MAP || 'proc'}')); localStorage.setItem('uc2.seed', JSON.stringify(${process.env.SEED || 4242})); localStorage.setItem('uc2.seedLock', 'true'); localStorage.setItem('uc2.q', JSON.stringify('${process.env.Q || 'baja'}')); localStorage.setItem('uc2.role', JSON.stringify('${process.env.ROLE || 'gren'}')); localStorage.setItem('uc2.diff', JSON.stringify('${process.env.DIFF || 'veterano'}')); ${Object.entries(JSON.parse(process.env.LS || '{}')).map(([k, v]) => `localStorage.setItem('uc2.${k}', ${JSON.stringify(JSON.stringify(v))});`).join('')}` });
  await pg.goto(process.env.URL || 'http://localhost:8765/index.html'); await pg.waitForTimeout(500);
  await pg.evaluate(() => { document.getElementById('optFs').checked = false; window.__menuGo('play', 'solo'); }); await pg.waitForTimeout(300); await pg.click('#go');
  for (let i = 0; i < 600; i++) { if (i % 20 === 0) console.log('wait', i, await pg.evaluate(() => document.getElementById('loadTxt')?.textContent)); if (await pg.evaluate(() => window.__game && window.__game.running)) break; await pg.waitForTimeout(500); if (errs.some((e) => e.startsWith('PAGEERR'))) break; }
  await pg.evaluate(() => { const g = window.__game; g.player.a.health.hit = () => ({ pen: false, prot: '', dmg: 0 }); for (const m of g.squad) m.a.health.hit = () => ({ pen: false, prot: '', dmg: 0 }); });
  const mod = require(process.argv[2]); await mod(pg, errs, SP);
  console.log(errs.filter((e) => !e.includes('GL Driver')).join('\n') || 'NO ERRORS'); await br.close();
})();
