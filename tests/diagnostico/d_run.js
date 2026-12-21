module.exports = async (pg) => {
  await pg.waitForTimeout(500);
  const d = await pg.evaluate(async () => {
    const PX = window.PIXI, { Rig } = await import('./js/render/rig.js'); const P = window.__game.player.a;
    const R = new PX.Renderer({ width: 1600, height: 600, backgroundColor: 0xb09058, antialias: true }), st = new PX.Container(); let worst = 0;
    for (let i = 0; i < 16; i++) { const rig = new Rig(P.rig.k, P.rig.gunId), aim = (i % 8) * Math.PI / 4, mv = i < 8 ? aim : 0; rig.legAng = mv;
      for (let q = 0; q < 70 + i * 3; q++) { rig.update({ act: null, x: 0, y: 0, aim, vx: Math.cos(mv) * 5, vy: Math.sin(mv) * 5, crouch: false, ads: false, sprint: true, reload: -1, recoil: 0, dead: false, dt: 1 / 60 }); if (q > 55) { let e = rig.upper.rotation + rig.head.rotation - aim; e = Math.atan2(Math.sin(e), Math.cos(e)); worst = Math.max(worst, Math.abs(e)); } }
      const w = new PX.Container(); w.addChild(rig.root); w.scale.set(135); w.position.set(100 + (i % 8) * 200, i < 8 ? 150 : 450); st.addChild(w); const l = new PX.Graphics(); l.lineStyle(2, 0xff2020, 0.7).moveTo(w.x, w.y).lineTo(w.x + Math.cos(aim) * 130, w.y + Math.sin(aim) * 130); st.addChild(l); }
    R.render(st); return [R.view.toDataURL('image/png'), worst * 57.3]; });
  console.log('desvío máximo de la cabeza respecto al ratón, grados:', d[1].toFixed(2)); require('fs').writeFileSync('/tmp/run.png', Buffer.from(d[0].split(',')[1], 'base64'));
};
