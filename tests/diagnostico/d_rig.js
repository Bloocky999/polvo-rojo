module.exports = async (pg) => {
  await pg.waitForTimeout(500);
  const data = await pg.evaluate(async () => {
    const PX = window.PIXI, { Rig, makeKit } = await import('./js/render/rig.js'); const g = window.__game, kit = g.player.a.rig.k, gun = g.player.a.rig.gunId;
    const R = new PX.Renderer({ width: 1600, height: 1000, backgroundColor: 0xb09058, antialias: true }), st = new PX.Container();
    const cell = (cx, cy, aim, ln, o = {}) => { const r = new Rig(kit, gun); r.legAng = o.leg ?? aim; const u = { act: null, x: 0, y: 0, aim, vx: 0, vy: 0, crouch: !!o.crouch, ads: !!o.ads, sprint: false, reload: -1, empty: false, recoil: 0, dead: false, dt: 0.016 };
      const back = Math.max(0, -Math.cos(aim) * Math.sign(ln)); for (let i = 0; i < 40; i++) { if (o.leg !== undefined && i) r.legAng = o.leg; r.update({ ...u, leanX: ln * 0.42 * (1 - 0.35 * back * back), leanY: 0 }); } const w = new PX.Container(); w.addChild(r.root); w.scale.set(135); w.position.set(cx, cy); st.addChild(w); };
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; cell(100 + i * 200, 125, a, 0); cell(100 + i * 200, 375, a, 1); cell(100 + i * 200, 625, a, -1); cell(100 + i * 200, 875, a + 0.7, 1, { leg: a, ads: i % 2 }); }
    R.render(st); return R.view.toDataURL('image/png'); });
  require('fs').writeFileSync('/tmp/rig.png', Buffer.from(data.split(',')[1], 'base64'));
};
