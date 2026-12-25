const { G, waitGame } = require('./t_mp.js');
module.exports = async (A, B, errs, br) => {
  const log = (...a) => console.log(...a);
  await waitGame(A, 1);
  // 1) daño a B decidido en A (el anfitrión): un hostil le acierta en el brazo
  await G(A, () => { const g = window.__game, b = g.humans[1], h = g.hostiles[0].a; b.takeHit('armL', 22, 900, 1, 0, h); });
  await waitGame(B, 1.2);
  log('1 daño B (local):', await G(B, () => { const H = window.__game.player.a.health; return JSON.stringify({ armL: Math.round(H.p.armL), bleeds: H.bleeds.map((b) => b.part + (b.heavy ? '!' : '')), hitDirs: window.__game.player.hitDirs.length }); }),
    '· espejo en A:', await G(A, () => { const H = window.__game.humans[1].health; return JSON.stringify({ armL: Math.round(H.p.armL), bleeds: H.bleeds.map((b) => b.part) }); }));
  // 2) A (al lado) le venda el brazo a B
  await G(A, () => { const g = window.__game, me = g.player.a, b = g.humans[1]; me.x = me.px = b.x + 0.8; me.y = me.py = b.y; });
  await waitGame(A, 0.3);
  log('2 trato:', await G(A, () => { const g = window.__game, me = g.player.a, b = g.humans[1]; const it = me.inv.find((i) => i.def.med === 'bandage' || i.def.med === 'hemostatic' || i.def.med === 'tourniquet'); return it ? it.def.id + ' ' + me.startTreat(b, it, 'armL', (m) => (window.__tm = m)) : 'sin material'; }));
  await waitGame(A, 6);
  log('   resultado en A:', await G(A, () => window.__tm), '· sangrados en B:', await G(B, () => JSON.stringify(window.__game.player.a.health.bleeds.map((b) => b.part))), '· aviso B:', await G(B, () => document.getElementById('toast')?.textContent || ''));
  // 3) B mata a un hostil colocado delante (IA congelada en el anfitrión)
  const tgtId = await G(A, () => { const g = window.__game, b = g.humans[1], h = g.hostiles.find((x) => x.a.alive && !x.a.mount); h.update = () => {}; h.a.x = h.a.px = b.x; h.a.y = h.a.py = b.y - 6; h.a.vx = h.a.vy = 0; h.a.crouch = false; return h.a.id; });
  await waitGame(B, 1);
  const scr = await G(B, (id) => { const g = window.__game, a = g.actors.find((q) => q.id === id); return g.renderer.toScreen(a.x, a.y - 0.05); }, tgtId);
  log('3 blanco', tgtId, 'pantalla B', scr.map(Math.round), 'visible en B:', await G(B, (id) => window.__game.actors.find((q) => q.id === id)._vis, tgtId));
  await B.mouse.move(scr[0], scr[1]); await waitGame(B, 0.4); await B.mouse.down(); await waitGame(B, 1.6); await B.mouse.up(); await waitGame(B, 1.5);
  log('   en A vivo:', await G(A, (id) => window.__game.actors.find((q) => q.id === id).alive, tgtId), '· en B vivo:', await G(B, (id) => window.__game.actors.find((q) => q.id === id).alive, tgtId), '· B impactos', await G(B, () => window.__game.stats.hits), 'bajas', await G(B, () => window.__game.player.kills), 'disparos', await G(B, () => window.__game.player.shots));
  // 4) puertas: B abre una, A cierra otra
  const di = await G(B, () => { const g = window.__game, me = g.player.a; let bi = 0, bd = 1e9; g.doors.list.forEach((d, i) => { const dd = Math.hypot(d.cx - me.x, d.cy - me.y); if (dd < bd && !d.open) { bd = dd; bi = i; } }); g.doors.toggle(g.doors.list[bi], me); return bi; });
  await waitGame(A, 0.8); log('4 puerta', di, 'B abierta:', await G(B, (i) => window.__game.doors.list[i].open, di), '· A abierta:', await G(A, (i) => window.__game.doors.list[i].open, di));
  await G(A, (i) => { const g = window.__game; g.doors.toggle(g.doors.list[i], g.player.a); }, di); await waitGame(B, 0.8);
  log('   A la cierra → B:', await G(B, (i) => window.__game.doors.list[i].open, di));
  // 5) granada de B
  await G(B, () => { const N = window.__game.net, f = N.g.explosives.remoteBoom.bind(N.g.explosives); window.__booms = 0; N.g.explosives.remoteBoom = (m, o) => { window.__booms++; window.__boomHadProj = !!o; return f(m, o); }; });
  log('5 granada:', await G(B, () => { const g = window.__game, me = g.player.a; return me.throwGrenade(me.x, me.y - 14); }));
  await waitGame(B, 1.3); log('   proyectiles B', await G(B, () => window.__game.explosives.list.map((o) => o.kind + ':' + (o.nid || 'c' + o.cid)).join(',')), '· A', await G(A, () => window.__game.explosives.list.map((o) => o.kind + ':' + o.nid).join(',')));
  await waitGame(B, 5); log('   explosiones recibidas en B', await G(B, () => window.__booms), 'con su proyectil', await G(B, () => window.__boomHadProj), '· quedan B', await G(B, () => window.__game.explosives.list.length), 'A', await G(A, () => window.__game.explosives.list.length));
  // 6) órdenes y marca desde B
  await B.keyboard.press('KeyX'); await waitGame(A, 1.2);
  log('6 orden X de B → equipo IA en A:', await G(A, () => window.__game.squad.map((m) => m.order.type + (m.leaderA ? '/' + m.leaderA.pname : '')).join(',')), '· en B:', await G(B, () => window.__game.squad.map((m) => m.order.type).join(',')));
  await B.keyboard.press('KeyZ'); await waitGame(A, 1.2); log('   orden Z:', await G(A, () => window.__game.squad.map((m) => m.order.type + '/' + (m.leaderA ? m.leaderA.pname : '-')).join(',')));
  await B.mouse.click(500, 250, { button: 'middle' }); await waitGame(A, 1.2); log('   marca en A:', await G(A, () => JSON.stringify(window.__game.mark && { x: window.__game.mark.x.toFixed(1), y: window.__game.mark.y.toFixed(1) })), '· en B:', await G(B, () => JSON.stringify(window.__game.mark && { x: window.__game.mark.x.toFixed(1), net: window.__game.mark.net })));
  // 7) equipo IA visto por B (marioneta) frente al anfitrión
  log('7 IA Falcon A vs B:', await G(A, () => window.__game.squad.map((m) => m.a.x.toFixed(1) + ',' + m.a.y.toFixed(1)).join(' ')), '|', await G(B, () => window.__game.squad.map((m) => m.a.x.toFixed(1) + ',' + m.a.y.toFixed(1)).join(' ')), '· estado B:', await G(B, () => window.__game.squad.map((m) => m.status).join(' / ')));
  // 8) muerte de B (tiro a la cabeza decidido en A) y espectador
  await G(A, () => { const g = window.__game, b = g.humans[1], h = g.hostiles.find((x) => x.a.alive).a; b.takeHit('head', 200, 5000, 0, 1, h); });
  await waitGame(B, 4);
  log('8 B vivo (B):', await G(B, () => window.__game.player.a.alive), '· (A):', await G(A, () => window.__game.humans[1].alive), '· cámara B sigue a:', await G(B, () => { const g = window.__game; return g.spec ? g.net.nameOf(g.spec) : 'propio'; }), '· partida A sigue:', await G(A, () => window.__game.running && !window.__game.ended));
  // 9) B se desconecta
  await B.context().close(); await waitGame(A, 6);
  for (let i = 0; i < 20; i++) { if (await G(A, () => !!window.__game.humans[1].gone)) break; await waitGame(A, 1); }
  log('9 tras cerrar B: gone', await G(A, () => !!window.__game.humans[1].gone), '· enlaces', await G(A, () => window.__game.net.T.list().length), '· partida sigue', await G(A, () => window.__game.running));
};
