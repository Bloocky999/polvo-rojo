module.exports = async (pg) => {
  const r = await pg.evaluate(() => { const g = window.__game, B = g.ballistics, a = g.player.a, out = [];
    const h = g.hostiles.find((q) => q.a.alive && !q.a.mount), e = h.a; e.x = e.px = a.x - 2; e.y = e.py = a.y; e.crouch = true;
    out.push({ e: [e.x - a.x, e.y - a.y, e.r, e.height, e.alive, e.gone, g.actors.includes(e)] });
    a.aim = Math.PI; a.gun.cd = 0; a.gun.chamber = 1; a.gun.mag = 10; a.gun.reload = -1;
    const n0 = B.list.length; a.fire(0.0, 0.8, 2); const b = B.list[B.list.length - 1];
    out.push({ b: [b.x - a.x, b.y - a.y, b.z, b.dx, b.dy, b.dz, b.v, b.dist, b.owner === a] });
    // un paso de 1/60 s
    const ok = B.step(b, 1 / 60); out.push({ tras: [b.x - a.x, b.y - a.y, b.z, ok, b.hitIds ? [...b.hitIds] : null, e.alive] });
    return out; });
  console.log(JSON.stringify(r));
  const r2 = await pg.evaluate(() => { const g = window.__game, B = g.ballistics; return B.step.toString().slice(0, 900); });
  console.log(r2);
};
