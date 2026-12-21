const { G, waitGame } = require('./t_mp.js');
module.exports = async (A, B, errs) => {
  const log = (...a) => console.log(...a);
  await waitGame(A, 1);
  log('sala oculta en juego:', await G(B, () => getComputedStyle(document.getElementById('mpIdle')).display));
  // 1) B abate a un hostil que le da la cara
  const tgt = await G(A, () => { const g = window.__game, b = g.humans[1], h = g.hostiles.find((x) => x.a.alive && !x.a.mount); h.update = () => {}; h.a.x = h.a.px = b.x; h.a.y = h.a.py = b.y - 7; h.a.vx = h.a.vy = 0; h.a.aim = Math.PI / 2; return h.a.id; });
  await waitGame(B, 1); const scr = await G(B, (id) => { const g = window.__game, a = g.actors.find((q) => q.id === id); return g.renderer.toScreen(a.x, a.y); }, tgt);
  await B.mouse.move(scr[0], scr[1]); await waitGame(B, 0.4); await B.mouse.down(); await waitGame(B, 1.5); await B.mouse.up(); await waitGame(B, 1.5);
  log('1 hostil', tgt, 'vivo A', await G(A, (id) => window.__game.actors.find((q) => q.id === id).alive, tgt), 'vivo B', await G(B, (id) => window.__game.actors.find((q) => q.id === id).alive, tgt), '· B impactos', await G(B, () => window.__game.stats.hits), 'bajas', await G(B, () => window.__game.player.kills), '· causa en A:', await G(A, (id) => window.__game.actors.find((q) => q.id === id).health.cause, tgt));
  // 2) explosión junto a B en el anfitrión: la onda se aplica en B
  const before = await G(B, () => Math.round(Object.values(window.__game.player.a.health.p).reduce((s, v) => s + v, 0)));
  await G(A, () => { const g = window.__game, b = g.humans[1]; g.explosives.explode(b.x + 1.6, b.y, 0.3, g.hostiles[3].a, 'frag', 0); });
  await waitGame(B, 1.2);
  log('2 onda: salud total B', before, '→', await G(B, () => Math.round(Object.values(window.__game.player.a.health.p).reduce((s, v) => s + v, 0))), '· sangrados', await G(B, () => JSON.stringify(window.__game.player.a.health.bleeds.map((b) => b.part))), '· B vivo', await G(B, () => window.__game.player.a.alive), '· destello', await G(B, () => (window.__game.flashT || 0).toFixed(2)));
  // 3) B (médico) cura a un miembro IA herido en el anfitrión
  const vid = await G(A, () => { const g = window.__game, v = g.squad[0]; v.update = () => {}; const b = g.humans[1]; v.a.x = v.a.px = b.x + 0.9; v.a.y = v.a.py = b.y; v.a.takeHit('legL', 20, 900, 1, 0, g.hostiles[2].a); v.a.health.bleeds = [{ part: 'legL', rate: 3, heavy: false, n: 1, age: 0 }]; return v.a.id; });
  await waitGame(B, 1.5);
  log('3 espejo de', vid, 'en B:', await G(B, (id) => JSON.stringify(window.__game.actors.find((q) => q.id === id).health.bleeds.map((b) => b.part)), vid));
  log('   B trata:', await G(B, (id) => { const g = window.__game, me = g.player.a, v = g.actors.find((q) => q.id === id), it = me.inv.find((i) => i.def.med === 'bandage'); window.__tm = null; return it ? me.startTreat(v, it, 'legL', (m) => (window.__tm = m)) : 'sin venda'; }, vid));
  await waitGame(B, 4.5);
  log('   resultado B:', await G(B, () => window.__tm), '· sangrados en A:', await G(A, (id) => JSON.stringify(window.__game.actors.find((q) => q.id === id).health.bleeds.map((b) => b.part)), vid));
  // 4) B monta una ametralladora fija libre y dispara
  const mi = await G(A, () => { const g = window.__game; for (const h of g.hostiles) if (h.a.mount) { h.update = () => {}; h.a.mount.dismount(); } return 0; });
  await waitGame(A, 0.5);
  await G(B, () => { const g = window.__game, me = g.player.a, M = g.emplacements[0]; const [sx, sy] = M.seatRest; me.x = me.px = sx; me.y = me.py = sy; });
  await waitGame(B, 0.4); await B.keyboard.press('KeyF'); await waitGame(B, 0.8);
  log('4 B montado:', await G(B, () => !!window.__game.player.a.mount), '· en A la marioneta:', await G(A, () => { const M = window.__game.emplacements[0]; return M.user ? M.user.pname || M.user.id : 'libre'; }));
  await B.mouse.move(300, 300); await waitGame(B, 0.8); const aimB = await G(B, () => window.__game.emplacements[0].aim.toFixed(2)), aimA = await G(A, () => window.__game.emplacements[0].aim.toFixed(2));
  await G(A, () => { const N = window.__game.net, f = N.remoteFire.bind(N); N.fires = 0; N.lastMt = null; N.remoteFire = (a, m) => { N.fires++; N.lastMt = m.mt; return f(a, m); }; });
  await B.mouse.down(); await waitGame(B, 0.8); await B.mouse.up(); await waitGame(A, 0.5);
  log('   ángulo arma B', aimB, '· A', aimA, '· ráfagas en A', await G(A, () => window.__game.net.fires), 'arma', await G(A, () => window.__game.net.lastMt));
  await B.keyboard.press('KeyF'); await waitGame(B, 0.6); log('   desmontado en A:', await G(A, () => !window.__game.emplacements[0].user));
  log('5 errores de red en consola:', errs.length);
};
