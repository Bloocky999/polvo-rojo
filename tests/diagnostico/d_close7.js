module.exports = async (pg) => {
  for (const crouch of [false, true]) {
    const r = await pg.evaluate(async (crouch) => { const g = window.__game, B = g.ballistics, a = g.player.a, out = [], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const h = g.hostiles.find((q) => q.a.alive && !q.a.mount && !q._u); h._u = 1; const e = h.a;
      Object.defineProperty(e, 'x', { get: () => a.x - 2, set() {}, configurable: true }); Object.defineProperty(e, 'y', { get: () => a.y, set() {}, configurable: true });
      for (let k = 0; k < 12 && e.alive; k++) {
        e.crouch = crouch; a.aim = Math.PI; a.gun.cd = 0; a.gun.chamber = 1; a.gun.mag = 10; a.gun.reload = -1;
        const cq = g.player.closeTarget(); const z = cq ? cq.o.aimZFrom(a) : 1.1; a.fire(0.0, z, 2); const b = B.list[B.list.length - 1]; B.step(b, 1 / 60); B.step(b, 1 / 60);
        const H = e.health; out.push(`${k + 1}: ${e.downed ? 'CAÍDO ' : ''}alto ${e.height.toFixed(2)} z ${z.toFixed(2)} · ` + Object.entries(H.p).map(([kk, v]) => kk + ' ' + Math.round(v)).join(' ') + ` · sangre ${Math.round(H.blood)} · ${e.alive ? 'vivo' : 'MUERTO ' + H.cause}`);
        await sleep(60);
      }
      return out; }, crouch);
    console.log(crouch ? '== agachado' : '== de pie'); for (const l of r) console.log(l);
  }
};
