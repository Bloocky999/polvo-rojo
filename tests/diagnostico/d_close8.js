// herido caído a varias distancias, en terreno despejado: cuántas balas (apuntando al cuerpo) le alcanzan
module.exports = async (pg) => {
  for (const dd of [3, 8, 14]) {
    const r = await pg.evaluate(async (dd) => { const g = window.__game, B = g.ballistics, a = g.player.a, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const h = g.hostiles.find((q) => q.a.alive && !q.a.mount && !q._u); h._u = 1; const e = h.a; let hits = 0;
      Object.defineProperty(e, 'x', { get: () => a.x - dd, set() {}, configurable: true }); Object.defineProperty(e, 'y', { get: () => a.y, set() {}, configurable: true });
      e.downed = true; e.health.p.thorax = 1e6; e.health.p.stomach = 1e6; e.health.p.head = 1e6;
      g.events.on('hit', (t, sh) => { if (t === e && sh === a) hits++; });
      let shots = 0;
      for (let k = 0; k < 20; k++) { e.downed = true; a.aim = Math.PI; a.gun.cd = 0; a.gun.chamber = 1; a.gun.mag = 10; a.gun.reload = -1;
        const sol = g.player.aimSolution(e.x, e.y); a.fire(g.player.spread, sol.z, sol.d); shots++; const b = B.list[B.list.length - 1]; for (let s = 0; s < 4; s++) if (b) B.step(b, 1 / 60); await sleep(20); }
      return `${dd} m: ${hits}/${shots} balas alcanzan al caído (alto ${e.height.toFixed(2)})`; }, dd);
    console.log(r);
  }
};
