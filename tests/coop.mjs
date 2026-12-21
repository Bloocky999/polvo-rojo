// Cooperativo con dos navegadores: las seis correcciones, el protocolo y la puesta al día completa.
import { informe } from './comprobar.mjs';
import { servidor, sala, espera, G } from './navegador.mjs';
export default async function () {
  const R = informe('Cooperativo · dos navegadores'), srv = await servidor(), { A, B, cerrar } = await sala(srv.url);
  const mods = (p) => G(p, async () => { window.__I = await import('./js/sim/items.js'); });
  try {
    const ids = (p) => G(p, () => window.__game.actors.map((a) => [a.id, a.team, a.role, a.guns[0].id, a.x.toFixed(2), a.y.toFixed(2)].join()));
    await mods(A); await mods(B);
    // la milicia, congelada y lejos: aquí se prueba la red, no el combate
    await G(A, () => { const g = window.__game; for (const h of g.hostiles) { h.update = () => {}; if (h.a.mount) h.a.mount.dismount(); h.a.vx = h.a.vy = 0; } for (const h of [...g.humans, ...g.squad.map((m) => m.a)]) h.health.hit = () => ({ pen: false, prot: '', dmg: 0 }); });
    R.igual((await ids(A)).map((s) => s.split(',').slice(0, 3)), (await ids(B)).map((s) => s.split(',').slice(0, 3)), 'mismos personajes, números y roles en las dos máquinas');
    await espera(A, 1);

    // 1 · quieto mientras te curan
    await G(A, () => { const g = window.__game, m = g.squad[0], t = g.humans[1]; window.__u0 = m.update; m.update = () => {}; m.a.x = m.a.px = t.x - 1; m.a.y = m.a.py = t.y; m.a.vx = m.a.vy = 0; m.a.act = { type: 'aid', t: 0, dur: 1e6, target: t, part: 'armL', done() {} }; });
    await espera(B, 0.8); const p0 = await G(B, () => { const g = window.__game, a = g.player.a; return { x: a.x, y: a.y, tr: g.player.treated, tg: g.squad[0].a.act && g.squad[0].a.act.target === a }; });
    await B.keyboard.down('KeyW'); await espera(B, 1.2); await B.keyboard.up('KeyW'); let d = await G(B, (p) => Math.hypot(window.__game.player.a.x - p.x, window.__game.player.a.y - p.y), p0);
    R.si(p0.tg && p0.tr && d < 0.05, '1 · el invitado al que curan se queda quieto', `se mueve ${d.toFixed(2)} m`);
    await G(A, () => { window.__game.squad[0].a.act = null; }); await espera(B, 0.8); await B.keyboard.down('KeyS'); await espera(B, 1); await B.keyboard.up('KeyS'); d = await G(B, (p) => Math.hypot(window.__game.player.a.x - p.x, window.__game.player.a.y - p.y), p0); R.si(d > 0.8, '1 · y vuelve a moverse cuando acaban', d.toFixed(2) + ' m');
    // al revés: el invitado atiende al anfitrión
    await G(B, () => { const g = window.__game, a = g.player.a, h = g.humans[0]; a.x = a.px = h.x + 1; a.y = a.py = h.y; a.act = { type: 'aid', t: 0, dur: 8, target: h, part: 'armL', done() {} }; }); await espera(A, 0.8); R.si(await G(A, () => window.__game.player.treated), '1 · el anfitrión atendido por un invitado también queda quieto'); await G(B, () => { window.__game.player.a.act = null; });

    // 2 · municionero IA → invitado
    await G(B, () => { const a = window.__game.player.a; for (const it of a.inv.all()) if (it.def.magType === 'stanag30') it.parent.remove(it); a.syncMags(); }); await espera(A, 1);
    const st = await G(A, () => { const g = window.__game, s = g.squad[1], t = g.humans[1]; s.a.role = 'ammo'; s.a.setInventory(window.__I.buildLoadout('ammo')); s.command('follow', 0, 0, g.player.a); s.a.x = s.a.px = t.x + 2; s.a.y = s.a.py = t.y; return { corto: window.__I.lowAmmo(t), lleva: s.a.inv.count((i) => i.def.magType === 'stanag30') }; });
    let c = 0; for (let i = 0; i < 12 && !c; i++) { await espera(A, 1); c = await G(B, () => window.__game.player.a.gun.mags.length); } await espera(A, 0.6);
    const q = await G(A, () => window.__game.squad[1].a.inv.count((i) => i.def.magType === 'stanag30')); R.si(st.corto && c > 0 && st.lleva - q === c, '2 · el municionero IA abastece al invitado', `le da ${c}; al municionero le faltan ${st.lleva - q}`);
    await G(A, () => { window.__game.squad[1].a.role = 'medic'; });

    // 3 · invitado municionero → anfitrión y → IA
    for (const [que, fA] of [['al anfitrión', 'h'], ['a un compañero IA', 's']]) {
      const antes = await G(A, (k) => { const g = window.__game, a = k === 'h' ? g.humans[0] : g.squad[0].a; if (k === 's') { const m = g.squad[0]; m.update = () => {}; a.setInventory(window.__I.buildLoadout('rifle')); } for (const it of a.inv.all()) if (it.def.magType === 'stanag30') it.parent.remove(it); a.syncMags(); a.vx = a.vy = 0; g.humans[1].role = 'ammo'; return a.gun.mags.length; }, fA);
      await espera(B, 1); const lleva = await G(B, (k) => { const g = window.__game, a = g.player.a, t = k === 'h' ? g.humans[0] : g.squad[0].a; a.role = 'ammo'; a.setInventory(window.__I.buildLoadout('ammo')); a.act = null; a.x = a.px = t.x + 0.9; a.y = a.py = t.y; return a.inv.count((i) => i.def.magType === 'stanag30'); }, fA);
      await espera(B, 0.4); await B.keyboard.press('KeyK'); await espera(B, 2.6); const da = lleva - (await G(B, () => window.__game.player.a.inv.count((i) => i.def.magType === 'stanag30'))), rec = await G(A, (k) => (k === 'h' ? window.__game.humans[0] : window.__game.squad[0].a).inv.count((i) => i.def.magType === 'stanag30'), fA);
      R.si(antes === 0 && rec > 0 && rec === da, `3 · el invitado municionero pasa munición ${que}`, `entrega ${da}, llegan ${rec}`); }
    // fuera de alcance: el anfitrión lo rechaza y vuelve todo
    { const r = await G(B, () => { const g = window.__game, a = g.player.a, it = a.inv.all().filter((i) => i.def.magType === 'stanag30').slice(0, 2), n = a.inv.all().length; for (const i of it) i.parent.remove(i); a.x = a.px = a.x + 9; g.net.updateNow; window.__envio = it; return { n, m: it.length }; }); await espera(B, 0.5); await G(B, () => { const g = window.__game; g.net.sendSupply(g.player.a, g.humans[0], window.__envio); }); await espera(B, 0.8); R.igual(await G(B, () => window.__game.player.a.inv.all().length), r.n, '3 · desde lejos el anfitrión no lo acepta y la munición vuelve'); }

    // 4 · cerradura única
    const k = await G(A, () => { const g = window.__game; return g.doors.list.findIndex((d) => d.locked && d.kind === 'door' && !d.open); }), total = await G(A, (k) => window.__game.doors.lockLeft(window.__game.doors.list[k]), k);
    for (const p of [A, B]) await G(p, (k) => { const g = window.__game, d = g.doors.list[k], a = g.player.a, n = g.world.nearestNav(d.cx, d.cy + 1, 12); a.x = a.px = (n % g.world.nw + 0.5) / 4 + (g.net.isHost ? 0 : 0.6); a.y = a.py = (((n / g.world.nw) | 0) + 0.5) / 4; }, k);
    await espera(A, 0.7); const cer = (p) => G(p, (k) => { const d = window.__game.doors.list[k]; return [d.open, !!d.locked, d.lockHP ?? null]; }, k), patada = (p) => G(p, (k) => { const g = window.__game; g.player.a.act = null; g.doors.toggle(g.doors.list[k], g.player.a, true); }, k);
    for (let i = 1; i <= total; i++) { await patada(i % 2 ? B : A); await espera(A, 0.7); const a = await cer(A), b = await cer(B); R.si(JSON.stringify(a) === JSON.stringify(b) && a[0] === (i === total), `4 · patada ${i} de ${total} (${i % 2 ? 'invitado' : 'anfitrión'}): misma cerradura en las dos`, JSON.stringify(a)); }
    const k2 = await G(A, (k) => window.__game.doors.list.findIndex((d, i) => i !== k && d.locked && d.kind === 'door' && !d.open), k); await G(B, (k) => { const g = window.__game, d = g.doors.list[k]; d.locked = false; g.player.a.x = g.player.a.px = d.cx + 0.8; g.player.a.y = g.player.a.py = d.cy + 0.8; }, k2); await espera(B, 0.4); await G(B, (k) => { const g = window.__game; g.doors.toggle(g.doors.list[k], g.player.a, false); }, k2); await espera(B, 0.8);
    R.igual([await G(A, (k) => window.__game.doors.list[k].open, k2), await G(B, (k) => [window.__game.doors.list[k].open, window.__game.doors.list[k].locked], k2)], [false, [false, true]], '4 · un invitado no puede abrir sin más una puerta que el anfitrión tiene cerrada con llave');

    // 5 · objetos en el suelo
    const cajas = (p) => G(p, () => window.__game.loot.list.map((b) => [b.id, b.grid.items.map((i) => i.id + '#' + i.uid + 'x' + (i.count ?? i.uses ?? 1)).sort().join(' ')]).sort());
    await G(A, () => { const g = window.__game, a = g.player.a, it = a.inv.find((i) => i.def.id === 'bandage') || window.__I.mkItem('bandage'); if (it.parent) it.parent.remove(it); g.loot.drop(a.x, a.y, it); });
    await G(B, () => { const g = window.__game, a = g.player.a; a.x = a.px = g.humans[0].x + 0.3; a.y = a.py = g.humans[0].y; }); await espera(B, 0.8); R.igual(await cajas(B), await cajas(A), '5 · lo que suelta el anfitrión aparece igual en el invitado');
    await G(B, () => { const g = window.__game, a = g.player.a; a.x = a.px = a.x + 3; const it = a.inv.all().find((i) => i.def.magType === 'stanag30'); it.count = 17; it.parent.remove(it); g.loot.drop(a.x, a.y, it); }); await espera(B, 0.9); const cb = await cajas(B); R.igual(cb, await cajas(A), '5 · y lo que suelta el invitado, en el anfitrión (cargador con 17 balas)'); R.si(cb.length === 2 && cb.every((b) => b[0][0] === 'p'), '5 · dos montones con número del anfitrión', cb.map((b) => b.join(': ')).join(' | '));
    const cog = await G(B, () => { const g = window.__game, a = g.player.a, b = g.loot.near(a), it = b.grid.items[0]; b.grid.remove(it); const ok = a.inv.add(it); g.loot.commit(b); return ok; }); await espera(B, 0.8); R.igual([cog, await cajas(A)], [true, await cajas(B)], '5 · al recogerlo desaparece del suelo para los dos');

    // 6 · cuerpos
    const cu = await G(A, () => { const g = window.__game, h = g.hostiles.find((x) => x.a.alive).a, a = g.player.a, b = g.humans[1]; h.x = h.px = b.x; h.y = h.py = b.y + 1; h.die(0, a); return h.id; }); await espera(B, 0.9);
    const cont = (p, id) => G(p, (id) => { const b = window.__game.loot.boxes.get('a' + id); return b && b.grid.items.map((i) => i.id + '#' + i.uid + '@' + i.x + ',' + i.y).sort(); }, id); const ca = await cont(A, cu); R.si(ca && ca.length > 0, '6 · el cuerpo lleva cosas', (ca || []).length + ' objetos'); R.igual(await cont(B, cu), ca, '6 · mismo contenido en las dos máquinas');
    // los dos cogen el mismo objeto a la vez
    const uid = await G(A, (id) => window.__game.loot.boxes.get('a' + id).grid.items[0].uid, cu), coge = (p) => G(p, ([id, uid]) => { const g = window.__game, a = g.player.a, b = g.loot.boxes.get('a' + id), it = b.grid.items.find((i) => i.uid === uid); if (!it) return 'no está'; b.grid.remove(it); a.inv.pack.items.length = 0; a.inv.add(it); g.loot.commit(b); return 'cogido'; }, [cu, uid]);
    await G(A, (id) => { const g = window.__game, h = g.net.byId.get(id); g.player.a.x = g.player.a.px = h.x + 0.6; g.player.a.y = g.player.a.py = h.y; }, cu); await espera(A, 0.4); const ambos = await Promise.all([coge(A), coge(B)]); await espera(B, 1.2);
    const tiene = (p) => G(p, (uid) => window.__game.player.a.inv.all().filter((i) => i.uid === uid).length, uid), tA = await tiene(A), tB = await tiene(B); R.si(tA + tB === 1, '6 · si los dos cogen lo mismo a la vez, se lo queda uno solo', `${ambos.join(' / ')} → anfitrión ${tA}, invitado ${tB}`); R.igual(await cont(B, cu), await cont(A, cu), '6 · y el cuerpo queda igual en los dos');

    // protocolo: posiciones más allá de 327,67 m
    const lejos = await G(B, async () => { const { encode, decode } = await import('./js/net/codec.js'), s = { id: 7, x: 5123.457, y: 1999.999, aim: 1, vx: 0, vy: 0, f: 1, act: 0, at: 0, ap: 0, lean: 0, rl: -1, gc: 0, mt: 0, lt: 0, tg: 3 }; const e = decode(encode(1, [s], [])[0]).ents[0]; return [e.x, e.y, e.tg]; }); R.igual(lejos, [5123.457, 1999.999, 3], 'red · una posición a 5 km llega exacta al milímetro');
    const prec = await G(B, () => { const g = window.__game; return g.actors.filter((a) => a.remote && a.nb && a.nb.length).length; }); R.si(prec > 20, 'red · el invitado recibe a los demás en paquetes troceados', prec + ' marionetas con datos');

    // puesta al día completa: se estropea el mundo del invitado a propósito
    const antes = await G(B, () => window.__game.net.syncs);
    await G(A, () => { const g = window.__game, W = g.world, N = g.net, send = N.T.broadcast; N.T.broadcast = (m) => { if (m.t === 'dig' || m.t === 'team' || m.t === 'hp') send.call(N.T, m); }; const sb = N.sendBox; N.sendBox = () => {}; // sucesos perdidos
      let n = 0; for (let i = 0; i < W.n && n < 4; i++) if ((W.flag[i] & 3) === 3) { g.breakGlassCell(i); n++; } let p = 0; for (let k = 0; k < g.D.props.length && p < 3; k++) if (g.D.props[k].hp > 0) { g.breakProp(k); p++; } const ds = g.doors.list.filter((d) => !d.open && !d.locked).slice(0, 5); for (const d of ds) g.doors.toggle(d, null, false); const hs = g.hostiles.filter((h) => h.a.alive).slice(0, 2); for (const h of hs) h.a.die(0, null); g.loot.drop(g.player.a.x + 2, g.player.a.y, window.__I.mkItem('ifak')); N.T.broadcast = send; N.sendBox = sb; });
    let s2 = antes; for (let i = 0; i < 10 && s2 === antes; i++) { await espera(B, 1); s2 = await G(B, () => window.__game.net.syncs); } await espera(B, 1.5);
    const mundo = (p) => G(p, () => { const g = window.__game, W = g.world; let v = 0, h = 0; for (let i = 0; i < W.n; i++) { if (W.flag[i] & 2) v++; h = (Math.imul(h, 31) + W.flag[i] + W.block[i] * 7) | 0; } return { vidrio: v, celdas: h, puertas: g.doors.list.map((d) => (d.open ? 1 : 0) + '' + (d.locked ? 1 : 0)).join(''), rotos: [...g.brokenProps].sort((a, b) => a - b), muertos: g.actors.filter((a) => !a.alive).map((a) => a.id), cajas: g.loot.list.map((b) => b.id + ':' + b.rev).sort() }; }); const mA = await mundo(A), mB = await mundo(B);
    R.si(s2 > antes, 'sincronización · el invitado detecta la diferencia y pide el estado entero', `${s2 - antes} vez`); for (const c of Object.keys(mA)) R.igual(mB[c], mA[c], `sincronización · recupera: ${{ vidrio: 'cristales', celdas: 'celdas del mundo (paso, vista)', puertas: 'puertas y cerraduras', rotos: 'objetos rotos', muertos: 'bajas', cajas: 'botín' }[c]}`);
    await espera(B, 3); R.igual(await G(B, () => window.__game.net.syncs), s2, 'sincronización · después no vuelve a pedirlo');
    // versiones distintas
    const rech = await G(B, async () => { const L = await import('./js/net/lobby.js'), T = await import('./js/net/transport.js'); const out = []; const lob = Object.create(L.Lobby.prototype); lob.players = []; lob.hostMsg({ send: (m) => out.push(m) }, { t: 'hello', p: 'uc-v1' }); return [T.PROTO, out[0]]; }); R.igual(rech, ['uc-v2', { t: 'reject', why: 'Tenéis versiones distintas del juego.' }], 'red · a una versión anterior se le explica que no es compatible');
    R.igual([...A.errores, ...B.errores], [], 'sin errores en la consola');
  } finally { await cerrar(); srv.cerrar(); }
  return R.fin();
}
