// En solitario, en el navegador: arranca, dibuja, y las optimizaciones de dibujo y sonido dan lo mismo que calcularlo todo.
import { informe } from './comprobar.mjs';
import { servidor, navegador, pagina, solo, espera, G } from './navegador.mjs';
export default async function () {
  const R = informe('Navegador · en solitario'), srv = await servidor(), br = await navegador();
  try {
    for (const [map, seed, time] of [['proc', 4242, 'dusk'], ['bravo', 1, 'night']]) {
      const pg = await pagina(br, srv.url, { map, seed, time, role: 'gren' }), que = map === 'bravo' ? 'sector Bravo, de noche' : 'mapa generado, tarde'; await solo(pg); await espera(pg, 2);
      await G(pg, () => { const g = window.__game; for (const a of [g.player.a, ...g.squad.map((m) => m.a)]) a.health.hit = () => ({ pen: false, prot: '', part: 'thorax', dmg: 0 }); });
      const x0 = await G(pg, () => window.__game.player.a.x); await pg.mouse.move(300, 300); await pg.keyboard.down('KeyA'); await espera(pg, 2); await pg.keyboard.up('KeyA'); await pg.mouse.down(); await espera(pg, 0.8); await pg.mouse.up(); await pg.keyboard.press('KeyZ'); await espera(pg, 1);
      const s = await G(pg, () => { const g = window.__game; return { x: g.player.a.x, tiros: g.player.shots, ordenes: g.squad.map((m) => m.order.type).join() }; }); R.si(x0 - s.x > 2 && s.tiros > 3 && s.ordenes === 'follow,follow,follow', que + ' · andar, disparar y dar órdenes', JSON.stringify(s));
      // la GPU tiene exactamente lo mismo que la simulación tras abrir puertas y romper cristales
      await G(pg, () => { const g = window.__game, W = g.world; for (const d of g.doors.list.slice(0, 6)) g.doors.toggle(d, null, true); let n = 0; for (let i = 0; i < W.n && n < 4; i++) if ((W.flag[i] & 3) === 3) { g.breakGlassCell(i); n++; } }); await espera(pg, 1.5);
      const gpu = await G(pg, () => { const R = window.__game.renderer, W = window.__game.world, gl = R.R.gl, out = []; for (const [t, d] of [[R.texHgt, W.texHgt], [R.texMat, W.texMat]]) { const f = gl.createFramebuffer(), b = new Uint8Array(d.length); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.baseTexture._glTextures[R.R.CONTEXT_UID].texture, 0); gl.readPixels(0, 0, W.gw, W.gh, gl.RGBA, gl.UNSIGNED_BYTE, b); let m = 0; for (let i = 0; i < d.length; i++) if (b[i] !== d[i]) m++; out.push(m); gl.deleteFramebuffer(f); } R.R.framebuffer.reset(); return { distintos: out, up: R.up, total: W.texHgt.length * 2 }; });
      R.igual(gpu.distintos, [0, 0], que + ' · texturas del mundo idénticas en la GPU'); R.si(gpu.up.enteras === 0 && gpu.up.bytes < 1e6, que + ' · solo se sube lo cambiado', `${(gpu.up.bytes / 1024).toFixed(0)} KB en todos los cambios (entera: ${(gpu.total / 1048576).toFixed(1)} MB cada vez)`);
      // recorte: la imagen es la misma dibujando todos los objetos o solo los de la pantalla
      const im = await G(pg, () => { const g = window.__game, R = g.renderer; g.paused = true; const foto = () => { R.R.render(R.low, { renderTexture: R.rtLow, clear: true }); const a = R.R.extract.pixels(R.rtLow); R.R.render(R.high, { renderTexture: R.rtHigh, clear: true }); const b = R.R.extract.pixels(R.rtHigh); return [a, b]; }; const A = foto(), n = R.nDrawn; const er = R.statics.map((q) => q.s.renderable); for (const q of R.statics) q.s.renderable = true; const ac = g.actors.map((a) => a.rig.root.renderable); const B = foto(); R.statics.forEach((q, i) => (q.s.renderable = er[i])); g.paused = false; let d = 0; for (const k of [0, 1]) for (let i = 0; i < A[k].length; i++) if (Math.abs(A[k][i] - B[k][i]) > 1) d++; return { d, n, total: R.statics.length, act: ac.filter(Boolean).length + '/' + ac.length }; });
      R.si(im.d === 0 && im.n < im.total / 2, que + ' · recorte de sprites: la misma imagen (±1 de 255, redondeo del dibujado)', `se dibujan ${im.n} de ${im.total} objetos y ${im.act} personajes`);
      // campo acústico: el hilo aparte da lo mismo que el cálculo directo
      const ac = await G(pg, async () => { const g = window.__game, W = g.world, F = g.audio.field; g.paused = true; for (let i = 0; i < 100 && F.busy; i++) await new Promise((r) => setTimeout(r, 50)); const D = W.sDist.slice(), o = W.sfOrigin; W.soundField(o[0], o[1]); let d = 0; for (let i = 0; i < D.length; i++) if (D[i] !== W.sDist[i]) d++; g.paused = false; return { hilo: !!F.w, n: F.n, d }; });
      R.si(ac.d === 0 && ac.hilo && ac.n.hilo > 0, que + ' · campo acústico en un hilo aparte, idéntico', JSON.stringify(ac.n));
      R.igual(pg.errores, [], que + ' · sin errores en la consola'); await pg.context().close();
    }
    // sin permiso para crear hilos (página muy restringida): se calcula en el principal y sigue sonando
    { const pg = await pagina(br, srv.url, {}); await pg.addInitScript(() => { window.Worker = class { constructor() { throw new Error('no permitido'); } }; }); await pg.reload(); await pg.waitForFunction(() => window.__menuGo); await G(pg, () => { document.getElementById('optFs').checked = false; }); await solo(pg); await pg.keyboard.down('KeyA'); await espera(pg, 2); await pg.keyboard.up('KeyA'); const n = await G(pg, () => window.__game.audio.field.n); R.si(n.hilo === 0 && n.aqui > 1, 'sin hilos disponibles · el campo acústico se calcula en el principal', JSON.stringify(n)); R.igual(pg.errores, [], 'sin hilos disponibles · sin errores'); }
  } finally { await br.close(); srv.cerrar(); }
  return R.fin();
}
