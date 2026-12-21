const { chromium } = require('playwright'); const { mkPage, G } = require('./t_mp.js');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const errs = []; const A = await mkPage(br, 'Ana', 'rifle', errs, 'A'), B = await mkPage(br, 'Beto', 'medic', errs, 'B');
  await A.click('#mpHost'); let code = ''; for (let i = 0; i < 40 && !code; i++) { await A.waitForTimeout(250); code = await G(A, () => document.getElementById('mpCodeShow').textContent); }
  await B.fill('#mpCode', code); await B.click('#mpJoin'); for (let i = 0; i < 60; i++) { await A.waitForTimeout(250); if ((await G(A, () => document.querySelectorAll('#mpList .mpRow:not(.empty)').length)) === 2) break; }
  await A.waitForTimeout(500); await A.screenshot({ path: '/tmp/room_A.png' }); await B.evaluate(() => document.querySelector('.mBody').scrollTop = 420); await B.waitForTimeout(200); await B.screenshot({ path: '/tmp/room_B.png' });
  console.log(errs.join('\n') || 'NO ERRORS'); await br.close();
})();
