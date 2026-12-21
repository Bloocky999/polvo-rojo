module.exports = async (pg) => {
  const out = await pg.evaluate(async () => { const g = window.__game, a = g.player.a, res = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const used = new Set(); let hits = [], tgt = null; g.events.on('hit', (t, sh, r) => { if (t === tgt && sh === a) hits.push(r ? r.part : '-'); });
    for (const crouch of [false, true]) for (const dd of [0.6, 1.0, 1.3, 2.0, 4.0]) for (const off of [0, 0.35]) {
      const h = g.hostiles.find((q) => q.a.alive && !q.a.mount && !used.has(q)); if (!h) break; used.add(h); const e = h.a; tgt = e; hits = []; Object.defineProperty(e, 'crouch', { get: () => crouch, set() {}, configurable: true }); Object.defineProperty(e, 'x', { get: () => a.x + dd, set() {}, configurable: true }); Object.defineProperty(e, 'y', { get: () => a.y, set() {}, configurable: true });
      for (let s = 0; s < 3 && e.alive; s++) {
        e.vx = e.vy = 0;
        a.aim = off; a.gun.cd = 0; a.gun.reload = -1; a.gun.chamber = 1; a.gun.mag = 20;
        let sol = g.player.aimSolution(a.x + Math.cos(off) * 20, a.y + Math.sin(off) * 20); const cq = g.player.closeTarget(); if (cq) { a.aim = cq.ang; sol = { z: cq.o.aimZFrom(a), d: Math.max(1, cq.d) }; }
        const n0 = g.ballistics.list.length; a.fire(0.01, sol.z, sol.d); const b = g.ballistics.list[g.ballistics.list.length - 1]; window.__dbgB = b ? { bx: +(b.x - a.x).toFixed(2), z: +b.z.toFixed(2), dz: +b.dz.toFixed(3), ex: +(e.x - a.x).toFixed(2), ey: +(e.y - a.y).toFixed(2), r: e.r, hgt: +e.height.toFixed(2), cq: !!cq, solz: +sol.z.toFixed(2) } : null; await sleep(220);
      }
      res.push(`${JSON.stringify(window.__dbgB || null)} ${crouch ? 'agachado' : 'de pie  '} a ${dd} m, cursor desviado ${off} rad: impactos [${hits.join(', ')}] · ${e.alive ? 'vivo' : 'abatido'}`);
      delete e.x; delete e.y; delete e.crouch; e.x = 5; e.y = 5; e.crouch = false;
    }
    return res; });
  for (const r of out) console.log(r);
};
