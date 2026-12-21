// plano del menú + vistas de interiores
const fs = require('fs');
module.exports = async (pg, errs, SP) => {
  const url = await pg.evaluate(() => document.getElementById('mMapCv').toDataURL('image/png'));
  fs.writeFileSync('/tmp/pg_plan.png', Buffer.from(url.split(',')[1], 'base64'));
  const spots = await pg.evaluate(() => { const g = window.__game, P = g.D.plans.filter((p) => p.rooms.length >= 4 && p.kind); return P.slice(0, 40).filter((_, i) => i % 7 === 0).map((p) => [(p.r[0] + p.r[2]) / 2, (p.r[1] + p.r[3]) / 2, p.kind]); });
  console.log(JSON.stringify(spots));
  for (let k = 0; k < Math.min(3, spots.length); k++) {
    const [x, y] = spots[k];
    await pg.evaluate(([x, y]) => { const g = window.__game, a = g.player.a, rm = g.D.plans.find((p) => x > p.r[0] && x < p.r[2] && y > p.r[1] && y < p.r[3]).rooms.find((r) => r.free && r.free.length); const f = rm.free[(rm.free.length / 2) | 0]; a.x = a.px = f[0]; a.y = a.py = f[1]; for (const m of g.squad) { m.a.x = m.a.px = f[0]; m.a.y = m.a.py = f[1]; } g.zoomT = 0.62; }, [x, y]);
    await pg.waitForTimeout(3500); await pg.screenshot({ path: `/tmp/pg_in${k}.png` });
  }
};
