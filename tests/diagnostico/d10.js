module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  const waitGame = async (s) => { const t0 = await G(() => window.__game.time); while ((await G(() => window.__game.time)) - t0 < s) await pg.waitForTimeout(100); };
  // 1) cobertura baja a distancia: tirador de un emplazamiento tras sacos, disparos sintéticos desde 15 y 60 m
  const cover = await G(() => {
    const g = window.__game, W = g.world, out = {}; const M = g.emplacements[0], T = M.user || g.hostiles.find((h) => h.a.mount)?.a; if (!T) return 'no gunner';
    T.health.hit = (...a) => ({ pen: false, prot: '', dmg: 0 }); const S = window.SM_SAND = 0;
    const tally = { bag: 0, hitT: 0, other: 0 }; g.events.on('impact', (x, y, m) => { if (window.__cnt) { if (m === 10 || m === 11) tally.bag++; else tally.other++; } }); // SM.SANDBAG / HESCO ids comprobados abajo
    g.events.on('hit', (a) => { if (window.__cnt && a === T) tally.hitT++; });
    const p = g.player.a; p.health.hit = () => ({ pen: false, prot: '', dmg: 0 });
    for (const D of [15, 60]) {
      // buscar un punto a distancia D con visión a la cabeza del tirador
      let pos = null; for (let k = 0; k < 72 && !pos; k++) { const an = M.dir + (k % 2 ? 1 : -1) * Math.floor(k / 2) * 0.05; const x = T.x + Math.cos(an) * D, y = T.y + Math.sin(an) * D; const n = W.nearestNav(x, y, 2); if (n < 0) continue; const px = (n % W.nw + 0.5) * 0.25, py = (((n / W.nw) | 0) + 0.5) * 0.25; if (W.los(px, py, 1.45, T.x, T.y, T.height - 0.1)) pos = [px, py]; }
      if (!pos) { out[D] = 'sin posición'; continue; }
      p.x = p.px = pos[0]; p.y = p.py = pos[1]; p.crouch = false; tally.bag = tally.hitT = tally.other = 0; window.__cnt = 1;
      for (let i = 0; i < 200; i++) { p.aim = Math.atan2(T.y - p.y, T.x - p.x); const gun = p.gun; gun.chamber = 1; gun.mag = 30; gun.cd = 0; gun.heat = 0; gun.jam = false; gun.hot = false; p.fire(0.006, T.aimZFrom(p), Math.hypot(T.x - p.x, T.y - p.y)); for (let s = 0; s < 8; s++) g.ballistics.update(1 / 60); }
      window.__cnt = 0; out[D] = { ...tally, tz: T.aimZFrom(p).toFixed(2) };
    }
    return out;
  });
  console.log('cover', JSON.stringify(cover), await G(() => JSON.stringify({ sand: window.__SMids })));
};
