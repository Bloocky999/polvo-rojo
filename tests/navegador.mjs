// El juego de verdad en Chromium: sirve la carpeta, arranca la señalización local y maneja las páginas.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { busca } from './comprobar.mjs';
export const RAIZ = process.env.RAIZ || join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPO = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
export const G = (pg, f, a) => pg.evaluate(f, a);
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];

export async function servidor(raiz = RAIZ) {
  const s = http.createServer(async (q, r) => { try { const p = normalize(decodeURIComponent(q.url.split('?')[0])); const b = await readFile(join(raiz, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': TIPO[extname(p)] || 'text/html' }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); return { url: `http://localhost:${s.address().port}/index.html`, cerrar: () => s.close() };
}
export async function senal(puerto = 9107) {
  const bin = busca('peer/dist/bin/peerjs.js'), p = spawn(process.execPath, [bin, '--port', puerto, '--path', '/', '-H', '127.0.0.1'], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${puerto}/`); break; } catch (e) { await new Promise((r) => setTimeout(r, 100)); } } return { host: '127.0.0.1:' + puerto, cerrar: () => p.kill() };
}
export async function navegador() { const { chromium } = createRequire(import.meta.url)(busca('playwright')); return chromium.launch({ args: GL }); }
// errores que no son del juego: servidores públicos de retransmisión inalcanzables desde la máquina de pruebas, avisos del controlador gráfico
const AJENO = /GL Driver|WebSocket connection to 'wss:|ERR_TUNNEL|ERR_NAME_NOT_RESOLVED|ERR_INTERNET/;
export async function pagina(br, url, ajustes = {}, etiqueta = '') {
  const pg = await (await br.newContext({ viewport: { width: 1100, height: 650 } })).newPage(), pixi = busca('pixi.js/dist/pixi.min.js'); pg.errores = [];
  pg.on('pageerror', (e) => pg.errores.push(etiqueta + ' ' + (e.stack || e.message).split('\n').slice(0, 4).join(' | '))); pg.on('console', (m) => { if (m.type() === 'error' && !AJENO.test(m.text())) pg.errores.push(etiqueta + ' ' + m.text().slice(0, 300)); });
  await pg.route('**/pixi.min.js', (r) => r.fulfill({ path: pixi, contentType: 'text/javascript' }));
  const A = Object.assign({ q: 'baja', map: 'proc', seed: 4242, seedLock: true, diff: 'veterano', role: 'rifle', arch: true, ent: 'no' }, ajustes);
  await pg.addInitScript((o) => { for (const k in o) localStorage.setItem('uc2.' + k, JSON.stringify(o[k])); }, A);
  await pg.goto(url); await pg.waitForFunction(() => window.__menuGo); await G(pg, () => { document.getElementById('optFs').checked = false; }); return pg;
}
export async function enMarcha(...pgs) { for (const pg of pgs) await pg.waitForFunction(() => window.__game && window.__game.running, null, { timeout: 240000, polling: 300 }); }
export async function solo(pg) { await G(pg, () => window.__menuGo('play', 'solo')); await pg.waitForTimeout(200); await pg.click('#go'); await enMarcha(pg); }
// espera segundos de juego, no de reloj: sin tarjeta gráfica la partida va más lenta
export async function espera(pg, s) { const t = await G(pg, () => window.__game.time); await pg.waitForFunction((q) => window.__game.time >= q || window.__game.ended, t + s, { timeout: 240000, polling: 50 }); }
// servidor de retransmisión MQTT local, como los públicos que usa el juego cuando no hay conexión directa
export async function retransmisor(puerto = 9108) {
  const req = createRequire(import.meta.url), aedes = req(busca('aedes'))(), { WebSocketServer, createWebSocketStream } = req(busca('ws')), srv = http.createServer(), wss = new WebSocketServer({ server: srv, handleProtocols: () => 'mqtt' });
  wss.on('connection', (w, r) => { const st = createWebSocketStream(w); st.on('error', () => {}); aedes.handle(st, r); }); aedes.on('clientError', () => {}); await new Promise((ok) => srv.listen(puerto, '127.0.0.1', ok)); return { url: `ws://127.0.0.1:${puerto}`, cerrar: () => { for (const c of wss.clients) c.terminate(); aedes.close(); srv.close(); } };
}
// invitados: [{ relay: true si entra por el retransmisor, ...ajustes }]
export async function salaDe(url, anfitrion, invitados, salir = true) {
  const S = await senal(), M = invitados.some((q) => q.relay) ? await retransmisor() : null, dir = url + '?peerhost=' + S.host + (M ? '&relay=' + M.url : ''), brs = [], P = [];
  const abre = async (aj, tag, mas = '') => { const br = await navegador(); brs.push(br); const p = await pagina(br, dir + mas, aj, tag); await G(p, () => window.__menuGo('play', 'coop')); P.push(p); return p; };
  const A = await abre(Object.assign({ seed: 5150, mpName: 'Ana' }, anfitrion), 'A'); await A.click('#mpHost'); await A.waitForFunction(() => document.getElementById('mpCodeShow').textContent.length === 5, null, { timeout: 60000 }); const cod = await G(A, () => document.getElementById('mpCodeShow').textContent);
  let n = 1; for (const q of invitados) { const { relay, ...aj } = q, p = await abre(Object.assign({ seed: 9999 }, aj), String.fromCharCode(65 + n), relay ? '&forcerelay=1' : ''); await p.fill('#mpCode', cod); await p.click('#mpJoin'); n++; await A.waitForFunction((k) => document.querySelectorAll('#mpList .mpRow:not(.empty)').length === k, n, { timeout: 60000 }); }
  if (salir) { await A.click('#go'); await enMarcha(...P); } return { P, cerrar: async () => { for (const b of brs) await b.close(); S.cerrar(); M?.cerrar(); } };
}
export async function sala(url, ajustesA = {}, ajustesB = {}) { const { P: [A, B], cerrar } = await salaDe(url, ajustesA, [Object.assign({ role: 'medic', mpName: 'Beto' }, ajustesB)]); return { A, B, cerrar }; }
