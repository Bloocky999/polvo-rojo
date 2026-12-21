// a quemarropa: el jugador dispara a un miliciano a 0,6–3 m desde varios ángulos y se cuentan impactos y muertes
module.exports = async (pg) => {
  const out = await pg.evaluate(async () => { const g = window.__game, a = g.player.a, res = [];
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const H = g.hostiles.filter((h) => h.a.alive).slice(0, 8);
    let k = 0;
    for (const dd of [0.6, 0.8, 1.2, 2.5]) for (const off of [0, 0.35]) {
      const h = H[k++]; if (!h) break; const e = h.a; h.think = () => {}; h.act = () => {}; h.update = () => {}; e.x = e.px = a.x + dd; e.y = e.py = a.y; e.vx = e.vy = 0;
      const hp0 = e.health.p.thorax, inp = window.__inp || null;
      // apuntar algo desviado (el cursor no está encima) y disparar 3 balas
      let hits = 0; const on = (t, sh) => { if (t === e && sh === a) hits++; }; g.events.on('hit', on);
      for (let s = 0; s < 3 && e.alive; s++) { a.aim = Math.atan2(e.y - a.y, e.x - a.x) + off; a.gun.cd = 0; a.gun.reload = -1; if (a.gun.chamber === 0) { a.gun.chamber = 1; a.gun.mag = 20; }
        const cq = g.player.closeTarget(); let sol = g.player.aimSolution(a.x + Math.cos(a.aim) * 20, a.y + Math.sin(a.aim) * 20); if (cq) { a.aim = cq.ang; sol = { z: cq.o.aimZFrom(a), d: cq.d }; }
        a.fire(0.01, sol.z, sol.d); await sleep(250); }
      g.events.off ? g.events.off('hit', on) : null;
      res.push({ d: dd, desvío: off, impactos: hits, muerto: !e.alive });
      e.x = e.px = 5; e.y = e.py = 5;
    }
    return res; });
  for (const r of out) console.log(JSON.stringify(r));
};
