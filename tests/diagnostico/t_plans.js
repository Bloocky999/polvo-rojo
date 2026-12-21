// hoja de planos de varias semillas (sin arrancar partida)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const br = await chromium.launch(); const pg = await br.newPage({ viewport: { width: 1300, height: 900 } });
  await pg.route('**/pixi.min.js', (r) => r.fulfill({ path: require('./pixi.js'), contentType: 'application/javascript' }));
  await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(800);
  const seeds = (process.env.SEEDS || '11,22,33,44,55,66').split(',').map(Number);
  const url = await pg.evaluate(async (seeds) => {
    const { World } = await import('/js/world/grid.js'); const { buildProcedural } = await import('/js/world/procgen.js'); const { drawPlan } = await import('/js/ui/mapview.js');
    const out = document.createElement('canvas'); out.width = 1200; out.height = Math.ceil(seeds.length / 2) * 392; const x = out.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, out.width, out.height);
    seeds.forEach((sd, i) => { const W = new World(200, 128), D = buildProcedural(W, sd), c = document.createElement('canvas'); c.width = 600; c.height = 384; drawPlan(c, W, D); x.drawImage(c, (i % 2) * 600, Math.floor(i / 2) * 392); x.fillStyle = '#fff'; x.font = '14px monospace'; x.fillText(sd + ' ' + D.name + ' · ' + D.spawns.length, (i % 2) * 600 + 6, Math.floor(i / 2) * 392 + 380); });
    return out.toDataURL('image/png');
  }, seeds);
  fs.writeFileSync('/tmp/plans.png', Buffer.from(url.split(',')[1], 'base64')); await br.close(); console.log('ok');
})();
