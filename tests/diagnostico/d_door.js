module.exports = async (pg) => {
  await pg.waitForTimeout(1500); const E = (f, ...a) => pg.evaluate(f, ...a);
  // sentido de apertura: para una puerta de cada orientación, el jugador a cada lado
  const res = [];
  for (const o of ['h', 'v']) for (const s of [1, -1]) {
    await E(([o, s]) => { const g = window.__game, a = g.player.a, d = g.D.doors.find((d) => d.kind === 'door' && d.o === o && !d.open && !d.locked && d.id % 7 === (s > 0 ? 1 : 2)); window.__d = d; d.locked = false;
      const nx = o === 'h' ? 0 : 1, ny = o === 'h' ? 1 : 0; a.x = a.px = d.cx + nx * s * 0.9; a.y = a.py = d.cy + ny * s * 0.9; a.act = null; g.doors.toggle(d, a); }, [o, s]);
    await pg.waitForTimeout(900);
    res.push(await E(([o, s]) => { const g = window.__game, a = g.player.a, d = window.__d, l = g.doors.leaves().find((l) => l.d === d); if (!l) return o + s + ':sin hoja'; const mx = (l.hx + l.ex) / 2 - d.cx, my = (l.hy + l.ey) / 2 - d.cy; const side = o === 'h' ? my : mx; return o + (s > 0 ? '+' : '-') + ':' + (Math.sign(side) === -s ? 'se aleja' : 'HACIA EL JUGADOR'); }, [o, s]));
  }
  console.log(res.join(' '));
  // cobertura: tras la última hoja abierta, línea de vista y balas
  console.log(await E(() => { const g = window.__game, d = window.__d, l = g.doors.leaves().find((l) => l.d === d), mx = (l.hx + l.ex) / 2, my = (l.hy + l.ey) / 2, nx = -(l.ey - l.hy) / d.w, ny = (l.ex - l.hx) / d.w;
    const A = [mx + nx * 3, my + ny * 3], B = [mx - nx * 0.6, my - ny * 0.6]; const los = g.world.los(A[0], A[1], 1.5, B[0], B[1], 1.2); const h = g.doors.leafHit(A[0], A[1], 1.2, B[0], B[1], 1.2, null); return 'vista a través de la hoja: ' + los + ' · impacto en hoja: ' + (h ? 'sí (' + h.m + ')' : 'no'); }));
  await E(() => { const g = window.__game, a = g.player.a; a.x = a.px = 120; a.y = a.py = 30; g.zoomT = 0.55; for (const d of g.D.doors) if (Math.hypot(d.cx - 120, d.cy - 40) < 40 && d.id % 2 === 0 && !d.open) { d.locked = false; g.doors.setState(d, true, 1); }
    const W = g.world; for (let y = 30; y < 60; y += 0.125) for (let x = 100; x < 145; x += 0.125) { const i = W.idx(x, y); if ((W.flag[i] & 2) && (Math.floor(x) % 3 === 0)) g.ballistics.glass ? g.ballistics.glass(i) : 0; } });
  await pg.waitForTimeout(2500); await pg.screenshot({ path: '/tmp/doors.png' });
};
