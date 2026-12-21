const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await br.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route('**/pixi.min.js', (r) => r.fulfill({ path: require('./pixi.js'), contentType: 'application/javascript' }));
  await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(800);
  for (const mode of ['nolim', 'nomax', 'full']) { await pg.evaluate((m) => (window.__mode = m), mode); const r = await pg.evaluate(async () => {
    const { Ragdoll } = await import('/js/render/rig.js');
    const out = { n: 0, asleep: 0, nan: 0, far: 0, kneeBack: 0, elbowFwd: 0, splits: 0, settleT: [], types: {} };
    for (let i = 0; i < 240; i++) {
      const parts = ['head', 'thorax', 'stomach', 'armL', 'legR'], o = { ang: Math.random() * 6.28, aim: Math.random() * 6.28, part: parts[i % 5], E: Math.random() * 4000, bleed: i % 7 === 0, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, crouch: i % 4 === 0, world: null, x: 0, y: 0 };
      const R = new Ragdoll(o); if (window.__mode === 'nolim') R.limits = () => {}; if (window.__mode === 'nomax') R.X = []; let t = 0; while (t < 9 && !R.asleep) { R.update(1 / 60, () => {}); t += 1 / 60; }
      out.n++; out.types[R.type] = (out.types[R.type] || 0) + 1; if (R.asleep) { out.asleep++; out.settleT.push(t); }
      const P = R.P; if (P.some((p) => !isFinite(p.x + p.y + p.z))) out.nan++; if (P.some((p) => Math.hypot(p.x, p.y) > 4)) out.far++;
      const n = R.normal(), nl = Math.hypot(...n), f = n.map((v) => v * R.sgn / nl), IX = (k) => ['head', 'neck', 'pelvis', 'shL', 'shR', 'elL', 'elR', 'hL', 'hR', 'hipL', 'hipR', 'knL', 'knR', 'ftL', 'ftR'].indexOf(k);
      const dot = (a, b) => (a.x - b.x) * f[0] + (a.y - b.y) * f[1] + (a.z - b.z) * f[2];
      for (const sd of ['L', 'R']) { const H = P[IX('hip' + sd)], K = P[IX('kn' + sd)], F = P[IX('ft' + sd)], S = P[IX('sh' + sd)], E = P[IX('el' + sd)], W = P[IX('h' + sd)];
        if (dot(K, { x: (H.x + F.x) / 2, y: (H.y + F.y) / 2, z: (H.z + F.z) / 2 }) < -0.04) out.kneeBack++;
        if (dot(E, { x: (S.x + W.x) / 2, y: (S.y + W.y) / 2, z: (S.z + W.z) / 2 }) > 0.1) out.elbowFwd++; }
      const kL = P[IX('knL')], kR = P[IX('knR')]; if (Math.hypot(kL.x - kR.x, kL.y - kR.y, kL.z - kR.z) > 0.66) out.splits++;
    }
    const s = out.settleT.sort((a, b) => a - b); out.settle = { med: s[s.length >> 1]?.toFixed(1), p90: s[(s.length * 0.9) | 0]?.toFixed(1) }; delete out.settleT; return out;
  });
  console.log(mode, r.asleep, JSON.stringify(r.settle)); } console.log(errs.join('\n') || 'NO ERRORS'); await br.close();
})();
