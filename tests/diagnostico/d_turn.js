module.exports = async (pg) => {
  await pg.waitForTimeout(500);
  const r = await pg.evaluate(async () => {
    const PX = window.PIXI, { Rig } = await import('./js/render/rig.js'); const g = window.__game, P = g.player.a, proto = Object.getPrototypeOf(P);
    const R = new PX.Renderer({ width: 1600, height: 800, backgroundColor: 0xb09058, antialias: true }), st = new PX.Container();
    // un solo muñeco simulado de verdad: se inclina con E y gira una vuelta entera en 2 s; un fotograma cada 1/8 s
    const f = { alive: true, leanT: 1, aim: -Math.PI / 2, x: P.x, y: P.y, g: { world: { idx: () => 0, solidAt: () => 0 } } }; const rig = new Rig(P.rig.k, P.rig.gunId); rig.legAng = f.aim; let maxJ = 0, prev = null, n = 0;
    for (let i = 0; i < 128; i++) { const dt = 1 / 60; if (i > 7) f.aim += Math.PI * 2 / 120; proto.updateLean.call(f, dt); rig.update({ act: null, x: 0, y: 0, aim: f.aim, vx: 0, vy: 0, crouch: false, ads: false, sprint: false, reload: -1, recoil: 0, dead: false, dt, leanX: f.leanX, leanY: 0 });
      const h = rig.head.toGlobal ? [rig.upper.x, rig.upper.y] : 0; if (prev && i > 25) maxJ = Math.max(maxJ, Math.hypot(h[0] - prev[0], h[1] - prev[1])); prev = h;
      if (i % 8 === 0) { const rt = PX.RenderTexture.create({ width: 200, height: 400 }); const w = new PX.Container(); w.addChild(rig.root); w.scale.set(150); w.position.set(95, 200); R.render(w, { renderTexture: rt }); const s = new PX.Sprite(rt); s.position.set((n % 8) * 200, Math.floor(n / 8) * 400); st.addChild(s); n++; } }
    R.render(st); return [R.view.toDataURL('image/png'), maxJ]; });
  console.log('salto máximo del tronco por fotograma, cm:', r[1].toFixed(2)); require('fs').writeFileSync('/tmp/turn.png', Buffer.from(r[0].split(',')[1], 'base64'));
};
