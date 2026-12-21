module.exports = async (pg, errs, SP) => {
  const G = (f, a) => pg.evaluate(f, a);
  console.log(await G(() => { const g = window.__game, W = g.world, a = g.player.a; const b = W.bid[W.idx(74, 57.75)]; return JSON.stringify({ bid: b, nb: W.bld.length, r7: W.bld[7].rects, ind: W.indoor(74, 57.75) }); }));
  await pg.keyboard.press('Tab'); await pg.waitForTimeout(400);
  const src = await G(() => { const e = [...document.querySelectorAll('#invRig .item')].find((x) => x._it.def.kind === 'mag'); const r = e.getBoundingClientRect(); window.__it = e._it; return { x: r.left + 10, y: r.top + 10 }; });
  const dst = await G(() => { const g = document.querySelector('#invPack .grid'), r = g.getBoundingClientRect(); return { x: r.right - 30, y: r.bottom - 60, r: [r.left, r.top, r.right, r.bottom] }; });
  console.log(JSON.stringify(src), JSON.stringify(dst));
  await pg.mouse.move(src.x, src.y); await pg.mouse.down();
  console.log('drag?', await G(() => !!window.__game.invUI.drag));
  await pg.mouse.move(dst.x, dst.y, { steps: 8 });
  console.log('tgt', await G((d) => { const u = window.__game.invUI, el = document.elementFromPoint(d.x, d.y); const T = u.drag && u.target({ clientX: d.x, clientY: d.y }); return JSON.stringify({ el: el && el.className, T: T && { x: T.x, y: T.y, ok: T.ok, w: T.w, h: T.h, slot: T.slot } }); }, dst));
  await pg.keyboard.press('KeyR');
  console.log('tgtR', await G((d) => { const u = window.__game.invUI; const T = u.drag && u.target({ clientX: d.x, clientY: d.y }); return JSON.stringify(T && { x: T.x, y: T.y, ok: T.ok, w: T.w, h: T.h, rot: u.drag.rot }); }, dst));
  await pg.mouse.move(dst.x - 2, dst.y - 2); await pg.mouse.up(); await pg.waitForTimeout(200);
  console.log('after', await G(() => { const it = window.__it, g = window.__game; return JSON.stringify({ inPack: it.parent === g.player.a.inv.pack, rot: it.rot, x: it.x, y: it.y }); }));
  await pg.screenshot({ path: SP + '/i2.png' });
};
