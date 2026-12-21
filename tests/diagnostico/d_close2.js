module.exports = async (pg) => {
  const out = await pg.evaluate(async () => { const g = window.__game, a = g.player.a, res = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const h = g.hostiles.find((q) => q.a.alive), e = h.a; h.think = () => {}; h.act = () => {}; h.update = () => {};
    for (const dd of [0.6, 1.2, 2.5]) { e.x = e.px = a.x + dd; e.y = e.py = a.y; await sleep(120);
      a.aim = 0; a.gun.cd = 0; a.gun.chamber = 1; a.gun.mag = 20; const n0 = g.ballistics.list.length; a.fire(0.0, 1.2, dd);
      const b = g.ballistics.list[g.ballistics.list.length - 1];
      res.push({ dd, ex: +(e.x - a.x).toFixed(2), r: e.r, h: e.height, lx: +(a.lx - a.x).toFixed(2), ly: +(a.ly - a.y).toFixed(2), bx: b ? +(b.x - a.x).toFixed(2) : null, bz: b ? +b.z.toFixed(2) : null, nueva: g.ballistics.list.length - n0, alive: e.alive, vis: g.ballistics.vis, hp: Math.round(e.health.p.thorax) });
      await sleep(300); res[res.length - 1].hpTras = Math.round(e.health.p.thorax); res[res.length - 1].vivo = e.alive; }
    return res; });
  for (const r of out) console.log(JSON.stringify(r));
};
