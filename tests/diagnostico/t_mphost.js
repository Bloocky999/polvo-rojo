const { chromium } = require('playwright'); const { mkPage, G } = require('./t_mp.js');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const errs = []; const A = await mkPage(br, 'Ana', 'rifle', errs, 'A');
  await A.click('#mpHost'); for (let i = 0; i < 40; i++) { await A.waitForTimeout(250); if (await G(A, () => document.getElementById('mpCodeShow').textContent)) break; }
  await A.click('#go');
  for (let i = 0; i < 200; i++) { await A.waitForTimeout(500); if (await G(A, () => !!(window.__game && window.__game.running))) break; if (i % 10 === 0) console.log(i, await G(A, () => document.getElementById('loadTxt').textContent)); if (errs.length) break; }
  console.log('running', await G(A, () => !!window.__game.running), await G(A, () => document.getElementById('loadTxt').textContent));
  await A.waitForTimeout(3000);
  console.log(await G(A, () => { const g = window.__game; return JSON.stringify({ t: g.time.toFixed(1), humans: g.humans.length, squad: g.squad.length, mates: g.mates.length, actors: g.actors.length }); }));
  console.log(errs.join('\n') || 'NO ERRORS'); await br.close();
})();
