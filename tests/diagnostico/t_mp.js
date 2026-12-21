// Prueba de red: anfitrión (A) e invitado (B) en dos contextos del mismo Chromium, señalización local.
const { chromium } = require('playwright');
const SP = __dirname;
const URL = 'http://localhost:8765/index.html?peerhost=127.0.0.1:9000';
async function mkPage(br, name, role, errs, tag, url) {
  const ctx = await br.newContext({ viewport: { width: 1100, height: 650 } }); const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(tag + ' PAGEERR ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 4).join(' | ')));
  pg.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || (m.type() === 'warning' && /red|PeerJS|canal/.test(t))) errs.push(tag + ' ' + m.type() + ' ' + t.slice(0, 300)); });
  await pg.route('**/pixi.min.js', (r) => r.fulfill({ path: require('./pixi.js'), contentType: 'application/javascript' }));
  await pg.route('**/fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await pg.addInitScript({ content: `localStorage.setItem('uc2.q', JSON.stringify('baja')); localStorage.setItem('uc2.role', JSON.stringify('${role}')); localStorage.setItem('uc2.mpName', JSON.stringify('${name}')); localStorage.setItem('uc2.diff', JSON.stringify('${(tag === 'B' && process.env.DIFFB) || 'veterano'}')); localStorage.setItem('uc2.map', JSON.stringify('proc')); localStorage.setItem('uc2.seed', JSON.stringify(${tag === 'B' ? 9999 : 5150})); localStorage.setItem('uc2.seedLock', 'true');` });
  await pg.goto(url || URL); await pg.waitForTimeout(400);
  await pg.evaluate(() => { document.getElementById('optFs').checked = false; window.__menuGo('play', 'coop'); });
  return pg;
}
const G = (pg, f, a) => pg.evaluate(f, a);
async function waitGame(pg, s) { const t0 = await G(pg, () => window.__game.time); for (let i = 0; i < 600; i++) { await pg.waitForTimeout(200); if ((await G(pg, () => window.__game.time)) - t0 >= s) break; } }
module.exports = { mkPage, G, waitGame, URL };
if (require.main === module) (async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  const A = await mkPage(br, 'Ana', 'rifle', errs, 'A', process.env.URLA), B = await mkPage(br, 'Beto', 'medic', errs, 'B', process.env.URLB);
  await A.click('#mpHost');
  let code = ''; for (let i = 0; i < 40 && !code; i++) { await A.waitForTimeout(250); code = await G(A, () => document.getElementById('mpCodeShow').textContent); }
  console.log('código', code, await G(A, () => document.getElementById('mpMsg').textContent));
  await B.fill('#mpCode', code); await B.click('#mpJoin');
  for (let i = 0; i < 60; i++) { await A.waitForTimeout(250); if ((await G(A, () => document.querySelectorAll('#mpList .mpRow:not(.empty)').length)) === 2) break; }
  console.log('sala A:', await G(A, () => [...document.querySelectorAll('#mpList .mpRow')].map((r) => r.textContent).join(' | ')), '· botón:', await G(A, () => document.getElementById('go').textContent));
  console.log('conexión B:', await G(B, () => window.__lobbyVia || '')); console.log('sala B:', await G(B, () => [...document.querySelectorAll('#mpList .mpRow')].map((r) => r.textContent).join(' | ')), '· botón:', await G(B, () => document.getElementById('go').textContent), '· msg:', await G(B, () => document.getElementById('mpMsg').textContent));
  await A.click('#go');
  for (let i = 0; i < 400; i++) { await A.waitForTimeout(500); const ra = await G(A, () => !!(window.__game && window.__game.running)), rb = await G(B, () => !!(window.__game && window.__game.running)); if (i % 10 === 0) console.log('carga', i, await G(A, () => document.getElementById('loadTxt').textContent), '|', await G(B, () => document.getElementById('loadTxt').textContent)); if (ra && rb) break; if (errs.some((e) => e.includes('PAGEERR'))) break; }
  const mod = require(process.argv[2] || './dmp1.js'); try { await mod(A, B, errs, br); } catch (e) { errs.push('TEST ' + e.stack); }
  console.log(errs.filter((e) => !e.includes('GL Driver')).join('\n') || 'NO ERRORS'); await br.close();
})();
