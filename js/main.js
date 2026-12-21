// Arranque, menús, mandos y bucle de fotogramas. La partida en sí (mundo, reglas, IA, balística) está en sim/game.js y
// no depende de nada de aquí: este archivo le da pasos fijos de 60 Hz, la dibuja y la hace sonar.
import { World } from './world/grid.js';
import { buildDistrict } from './world/district.js';
import { buildProcedural, sectorName } from './world/procgen.js';
import { drawPlan } from './ui/mapview.js';
import { Renderer } from './render/renderer.js';
import { paintProp, TPPM } from './render/paint.js';
import { FX } from './render/fx.js';
import { Views } from './render/views.js';
import { newGame, buildWorld, deploy, stepWorld, issueOrder, checkEnd, clearRoute, MAP_W, MAP_H } from './sim/game.js';
import { AudioEngine } from './audio/engine.js';
import { HUD } from './ui/hud.js';
import { squadRoles, ROLES } from './sim/items.js';
import { InventoryUI } from './ui/inventory.js';
import { MedicalUI } from './ui/medical.js';
import { Menu } from './ui/menu.js';
import { TouchControls, touchCapable } from './ui/touch.js';
import { Lobby } from './net/lobby.js';
import { NetGame } from './net/net.js';
import { fbm, clamp, store, RNG } from './core/util.js';
const PX = window.PIXI, $ = (id) => document.getElementById(id);
const n3 = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const ENV = {
  dusk: { label: '17:40', sun: n3([-0.834, 0.291, 0.469]), sunC: [2.75, 2.15, 1.55], sky: [0.27, 0.36, 0.54], bounce: [0.42, 0.33, 0.24], cloud: 0.55, expo: 1.0, fog: 0.46, night: false },
  night: { label: '02:10', sun: n3([0.41, 0.49, 0.766]), sunC: [0.11, 0.14, 0.23], sky: [0.022, 0.03, 0.055], bounce: [0.012, 0.012, 0.014], cloud: 0.25, expo: 1.85, fog: 0.4, night: true },
};
const DT = 1 / 60;

// ---------------------------------------------------------------- entrada
const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyE', 'KeyF', 'KeyH', 'KeyV', 'KeyC', 'KeyM', 'KeyZ', 'KeyX', 'KeyG', 'KeyQ', 'KeyB', 'KeyT', 'KeyN', 'KeyL', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit1', 'Digit2', 'Digit3', 'KeyY', 'KeyI', 'KeyJ', 'KeyK', 'KeyU', 'ShiftLeft', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'Space', 'Tab']);
const inp = { keys: new Set(), press: new Set(), mouseL: false, mouseR: false, sx: innerWidth / 2, sy: innerHeight / 2, wx: 0, wy: 0, held(k) { return this.keys.has(k); }, pressed(k) { return this.press.has(k); } };
const uiOpen = () => (game.invUI && game.invUI.open) || (game.medUI && game.medUI.open);
function closeUI() { game.invUI?.open && game.invUI.hide(); game.medUI?.open && game.medUI.hide(); inp.locked = false; document.body.classList.toggle('playing', game.running && !game.paused); }
addEventListener('keydown', (e) => {
  if (GAME_KEYS.has(e.code) && game.running) e.preventDefault();
  // con un menú abierto (inventario o médico) el juego sigue en tiempo real, pero el operador no se mueve
  if (game.running && !game.ended && !game.paused && !e.repeat) {
    if (game.menuOpen) { if (e.code === 'Escape') togglePause(false); return; }
    const pa = game.player?.a;
    if ((e.code === 'Tab' || e.code === 'KeyI') && pa?.alive) { e.preventDefault(); if (game.invUI.open) closeUI(); else { closeUI(); game.invUI.show(game.loot.near(game.player.a)); inp.locked = true; document.body.classList.remove('playing'); inp.keys.clear(); inp.mouseL = inp.mouseR = false; } return; }
    if (e.code === 'KeyH' && pa?.alive) { if (game.medUI.open) closeUI(); else { closeUI(); game.medUI.show(); inp.locked = true; document.body.classList.remove('playing'); inp.keys.clear(); inp.mouseL = inp.mouseR = false; } return; }
    if (e.code === 'Escape' && uiOpen()) { closeUI(); return; }
  }
  if (inp.locked) return;
  if (!e.repeat) inp.press.add(e.code); inp.keys.add(e.code); if (e.code === 'Escape' && !e.repeat) togglePause(); if (e.code === 'KeyM' && game.running) { game.mapOpen = !game.mapOpen; game.hud.showMap(game.mapOpen); } });
addEventListener('keyup', (e) => { inp.keys.delete(e.code); if ((e.code === 'AltLeft' || e.code === 'AltRight') && game.running) e.preventDefault(); });
// Alt + tecla (atrás, barra de menús…) no debe hacer nada en el navegador durante la partida
addEventListener('keydown', (e) => { if (e.altKey && game.running && !game.ended) e.preventDefault(); }, { capture: true });
// ---- protección contra cierres accidentales (Ctrl = agacharse, así que Ctrl+W/S/R/T/N/Q/D salen solos al moverse)
// 1) bloqueamos los atajos del navegador que la página puede interceptar (Firefox respeta casi todos);
// 2) en pantalla completa pedimos el bloqueo de teclado (Chrome/Edge): ahí Ctrl+W llega al juego y no cierra nada;
// 3) fuera de pantalla completa el navegador no deja anular Ctrl+W: pedimos confirmación antes de salir de la página.
const BROWSER_COMBOS = new Set(['KeyL', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'KeyW', 'KeyS', 'KeyR', 'KeyT', 'KeyN', 'KeyQ', 'KeyD', 'KeyF', 'KeyH', 'KeyE', 'KeyP', 'KeyA', 'KeyC', 'KeyV', 'KeyM', 'Digit1', 'Digit2', 'Tab']);
// (solo se anula la acción del navegador: la tecla sigue llegando al juego, p. ej. W con Ctrl pulsado para moverse agachado)
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && BROWSER_COMBOS.has(e.code) && game.running && !game.ended) e.preventDefault(); }, { capture: true });
// zoom de la página (Ctrl + rueda, Ctrl + / − / 0, pellizco en el trackpad): desactivado; la rueda es el zoom del juego
addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }, { passive: false, capture: true });
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && /^(Equal|Minus|Digit0|NumpadAdd|NumpadSubtract|Numpad0)$/.test(e.code)) e.preventDefault(); }, { capture: true });
for (const t of ['gesturestart', 'gesturechange']) addEventListener(t, (e) => e.preventDefault(), { passive: false });
addEventListener('beforeunload', (e) => { if (game.running && !game.ended && !game.leaving) { e.preventDefault(); e.returnValue = ''; return ''; } });
function leave() { game.leaving = true; location.reload(); }
async function enterLock() {
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { console.warn('Pantalla completa no disponible:', e.message); }
  try { if (touchCapable() && screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) { /* algunos navegadores no permiten fijar la orientación */ }
  try { if (document.fullscreenElement && navigator.keyboard && navigator.keyboard.lock) await navigator.keyboard.lock(); } catch (e) { console.warn('Bloqueo de teclado no disponible:', e.message); }
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { try { navigator.keyboard?.unlock(); } catch (e) {} if (game.running && !game.ended && !game.paused) togglePause(true); } });
addEventListener('blur', () => { inp.keys.clear(); inp.mouseL = inp.mouseR = false; });
addEventListener('mousemove', (e) => { inp.sx = e.clientX; inp.sy = e.clientY; });
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') inp.touchAim = null; });
addEventListener('mousedown', (e) => { game.audio?.resume(); if (inp.locked) return; if (e.button === 0) inp.mouseL = true; if (e.button === 2) inp.mouseR = true; if (e.button === 1) { e.preventDefault(); inp.press.add('Mark'); } });
addEventListener('mouseup', (e) => { if (e.button === 0) inp.mouseL = false; if (e.button === 2) inp.mouseR = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('wheel', (e) => { if (game.running && !inp.locked && !e.ctrlKey) game.zoomT = clamp((game.zoomT || 1) * (e.deltaY > 0 ? 0.9 : 1.11), 0.42, 1.75); }, { passive: true });

// ---------------------------------------------------------------- opciones y menús
const opts = { diff: store.get('diff', 'veterano'), time: store.get('time', 'dusk'), q: store.get('q', touchCapable() ? 'baja' : 'alta'), vol: store.get('vol', { master: 0.85, sfx: 1, amb: 0.8 }), fps: store.get('fps', false), role: store.get('role', 'rifle'), squad: store.get('squad', null) };
opts.ammo = store.get('ammo', {}); if (!opts.ammo || typeof opts.ammo !== 'object') opts.ammo = {};
if (!ROLES[opts.role]) opts.role = 'rifle'; if (!Array.isArray(opts.squad) || opts.squad.length !== 3 || opts.squad.some((r) => !ROLES[r])) opts.squad = squadRoles(opts.role);
function seg(id, key, cb) { const el = $(id); for (const b of el.querySelectorAll('button')) { b.classList.toggle('on', b.dataset.v === opts[key]); b.onclick = () => { opts[key] = b.dataset.v; store.set(key, opts[key]); for (const c of el.querySelectorAll('button')) c.classList.toggle('on', c === b); cb && cb(opts[key]); }; } }
// mapa: generado (nueva semilla en cada partida, salvo que se pida repetir) o el sector Bravo
opts.map = store.get('map', 'proc'); opts.seedLock = store.get('seedLock', false); opts.seed = store.get('seed', 0) >>> 0;
if (!opts.seed || (!opts.seedLock && opts.seed === store.get('seedUsed', -1) >>> 0)) { opts.seed = (Math.random() * 1e9) >>> 0 || 1; store.set('seed', opts.seed); }
const menu = new Menu(opts); seg('optTime', 'time', () => { menu.paint(); lobby?.roleChanged(); }); seg('optQ', 'q'); seg('optDiff', 'diff'); seg('optMap', 'map', () => { mapPreview(); lobby?.roleChanged(); }); seg('optQ2', 'q', (v) => game.renderer?.setQuality(v));
for (const [id, k] of [['vMaster', 'master'], ['vSfx', 'sfx'], ['vAmb', 'amb']]) { const el = $(id); el.value = opts.vol[k]; el.oninput = () => { opts.vol[k] = +el.value; store.set('vol', opts.vol); game.audio?.setVolumes(opts.vol); }; }
$('optFps').checked = opts.fps; $('optFps').onchange = () => { opts.fps = $('optFps').checked; store.set('fps', opts.fps); game.showFps = opts.fps; };
$('resume').onclick = () => { if (game.fsWanted) enterLock(); togglePause(false); }; $('restart').onclick = leave; $('again').onclick = leave;
const prog = (p, t) => { $('mProgBox').hidden = false; $('prog').style.width = Math.round(p * 100) + '%'; $('loadTxt').textContent = t; };
const tick = () => new Promise((r) => setTimeout(r, 0));

const game = newGame({ showFps: opts.fps });
window.__game = game;

// plano del mapa en el menú (se genera aparte, sin tocar la partida)
let mapT = 0;
function mapPreview() {
  const box = $('optMap').closest('.mMap'), proc = opts.map !== 'bravo'; for (const b of $('optMap').querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === (proc ? 'proc' : 'bravo')); box.classList.toggle('bravo', !proc); $('mSeedIn').value = opts.seed; $('mSeedLock').checked = !!opts.seedLock;
  $('mMapBusy').hidden = false; clearTimeout(mapT);
  mapT = setTimeout(() => {
    try {
      const W = new World(MAP_W, MAP_H), D = proc ? buildProcedural(W, opts.seed) : buildDistrict(W); if (!D.name) D.name = 'Sector Bravo';
      drawPlan($('mMapCv'), W, D);
      const zones = proc ? [...new Set(D.zones)].map((z) => z.toLowerCase()) : ['viviendas', 'mercado', 'tiendas', 'zona industrial', 'gasolinera', 'puesto de control', 'obra', 'complejo', 'palmeral', 'wadi', 'depósito'];
      $('mMapName').textContent = D.name; $('mMapZones').textContent = zones.length ? zones.join(', ').replace(/^./, (c) => c.toUpperCase()) + '.' : '';
      $('mBriefMap').textContent = proc ? `Una milicia armada controla el ${D.name.toLowerCase()}, un barrio que no has pisado nunca: ${zones.join(', ')}. ${D.emplacements.length > 1 ? 'Ametralladoras en trípode defienden sus posiciones' : 'Una ametralladora en trípode defiende su posición principal'}. El plano del menú es todo lo que sabes; dónde están y cuántos son, lo descubrirás dentro.` : 'Una milicia armada controla el sector Bravo: viviendas con patio, la calle del mercado, la fila de tiendas, la zona industrial y la gasolinera. Varias PKM en trípode y una DShK de 12,7 mm defienden sus posiciones; al sur, el cauce seco del wadi separa el barrio del depósito de combustible.';
    } catch (e) { console.error(e); $('mMapName').textContent = 'No se pudo generar el plano: ' + e.message; }
    $('mMapBusy').hidden = true; menu.summary?.();
  }, 60);
}
$('mReroll').onclick = () => { opts.seed = (Math.random() * 1e9) >>> 0 || 1; store.set('seed', opts.seed); mapPreview(); lobby?.roleChanged(); };
$('mSeedIn').onchange = () => { const v = parseInt($('mSeedIn').value.replace(/\D/g, ''), 10); if (v > 0) { opts.seed = v >>> 0; store.set('seed', opts.seed); } mapPreview(); lobby?.roleChanged(); };
$('mSeedLock').onchange = () => { opts.seedLock = $('mSeedLock').checked; store.set('seedLock', opts.seedLock); };
requestAnimationFrame(() => mapPreview());

// ---- multijugador: sala de espera en la pestaña «Multijugador»
const lobby = new Lobby(opts, (cfg, T) => startNet(cfg, T), updateGo);
menu.onRole = () => lobby.roleChanged();
// el invitado ve el mapa que ha elegido el anfitrión
lobby.onHost = (m) => { const mp = m.map === 'bravo' ? 'bravo' : 'proc', sd = m.seed >>> 0; if (mp !== opts.map || sd !== opts.seed) { opts.map = mp; opts.seed = sd; mapPreview(); } }; $('mpName').addEventListener('change', () => lobby.nameChanged());
function updateGo(L) {
  const b = $('go'); document.body.classList.toggle('mpClient', L.state === 'client'); menu.setRoomOpen(L.state !== 'idle'); menu.lobbyState = L.state; menu.summary(); if (game.booting) return;
  if (L.state === 'host') { b.disabled = false; b.textContent = `Desplegar con ${L.players.length} jugador${L.players.length > 1 ? 'es' : ''}`; }
  else if (L.state === 'client') { b.disabled = true; b.textContent = 'Esperando al anfitrión…'; }
  else if (menu.mode === 'coop') { b.disabled = true; b.textContent = 'Crea o únete a una partida'; }
  else { b.disabled = false; b.textContent = 'Desplegar'; }
}
menu.onMode = () => updateGo(lobby);
// mientras carga, la hoja de preparación se queda abierta
function lockMenu() { menu.view('play'); menu.locked = true; document.querySelectorAll('.mSheet .mBack, #mMode button').forEach((b) => (b.disabled = true)); }
$('go').onclick = async () => {
  if (lobby.state === 'host') { lobby.start(); return; }
  if (lobby.state === 'client') return;
  if ($('optFs')?.checked !== false) { game.fsWanted = true; enterLock(); }
  $('go').disabled = true; $('go').textContent = 'Preparando…'; game.booting = true; lockMenu();
  try { await boot(null); } catch (e) { console.error(e); prog(1, 'Error: ' + e.message); $('go').disabled = false; $('go').textContent = 'Reintentar'; game.booting = false; }
};
async function startNet(cfg, T) {
  // una partida en red se arranca una sola vez (un segundo arranque dejaría la conexión en manos de una capa de red sin personajes)
  if (game.net) { console.warn('red: arranque duplicado ignorado'); return; }
  if ($('optFs')?.checked !== false) { game.fsWanted = true; enterLock(); }
  game.booting = true; $('go').disabled = true; $('go').textContent = 'Preparando…'; document.body.classList.add('netGame'); lockMenu();
  $('resume').textContent = 'Volver a la partida'; $('restart').textContent = 'Abandonar la partida';
  opts.time = cfg.time; if (cfg.diff) opts.diff = cfg.diff; opts.map = cfg.map === 'proc' ? 'proc' : 'bravo'; opts.seed = (cfg.seed >>> 0) || 1; if (Array.isArray(cfg.squad) && cfg.squad.length === 3) opts.squad = cfg.squad;
  game.net = new NetGame(game, T, cfg.roster, cfg.me, NET_HOOKS);
  try { await boot(cfg); } catch (e) { console.error(e); prog(1, 'Error: ' + e.message); }
}
// lo que la capa de red necesita de aquí
const NET_HOOKS = {
  lost: (why) => { if (game.ended) return; if (!game.running) { prog(1, why); $('go').textContent = 'Volver'; $('go').disabled = false; $('go').onclick = leave; return; } endGame(false, why); },
  checkEnd: () => checkEnd(game),
  loadedChanged: () => maybeGo(),
  go: () => startRunning(),
  markAck: (by, isActor) => { const sq = game.squad.filter((m) => m.a.alive && !m.a.downed); const L = sq[(Math.random() * sq.length) | 0]; if (L) game.later(0.7, () => L.a.alive && L.callout(isActor ? 'Visto, lo tenemos.' : 'Recibido, posición marcada.', 'ack_mark')); },
  order: (type, x, y, by) => { if (game.time < (by.orderCD || 0)) return; by.orderCD = game.time + 1.2; issueOrder(game, type, x, y, by); },
  end: (win, why) => endGame(win, why),
};

async function boot(cfg) {
  const N = game.net, client = !!N && !N.isHost;
  // dificultad: en red manda la del anfitrión, que es quien simula la milicia
  const env = ENV[cfg ? cfg.time : opts.time]; game.diff = opts.diff;
  game.audio = new AudioEngine(game); const audioP = game.audio.init((p, k) => prog(0.45 + p * 0.45, 'Sintetizando sonido · ' + k));
  // mapa: el sector Bravo o uno generado con la semilla (en red, la del anfitrión: el mismo plano en todas las máquinas)
  const mapK = opts.map === 'bravo' ? 'bravo' : 'proc', seed = opts.seed >>> 0; if (mapK === 'proc' && !opts.seedLock) store.set('seedUsed', seed);
  prog(0.02, mapK === 'proc' ? 'Generando ' + sectorName(seed).toLowerCase() : 'Construyendo el distrito'); await tick();
  const W = buildWorld(game, { map: mapK, seed, env }), D = game.D;
  prog(0.12, 'Inicializando WebGL'); await tick();
  const R = (game.renderer = new Renderer(game, opts.q)); R.setEnvironment(env);
  prog(0.18, 'Pintando objetos y vehículos'); await tick();
  game.fx = new FX(game); game.views = new Views(game); createProps(D.props); game.views.addDoors(game.doors.list); await tick();
  stampMarks(D.marks);
  prog(0.32, 'Horneando luz solar y sombras'); await tick();
  R.bakeAll(); W.bakeDirty.length = 0; W.dirty = null;
  for (const p of D.props) if (p.fire) game.fx.fire(p.x, p.y, p.type === 'barrel' ? 0.45 : 1);
  game.sunShadow = (() => { const s = env.sun, h = Math.hypot(s[0], s[1]); return [(-s[0] / h) * (h / s[2]), (-s[1] / h) * (h / s[2])]; })();
  const roster = cfg ? cfg.roster : [{ name: 'Tú', role: opts.role, ammo: opts.ammo[opts.role] }], me = cfg ? cfg.me : 0;
  deploy(game, { roster, me, client, squadRoles: opts.squad }); const pa = game.player.a;
  for (const M of game.emplacements) game.views.addEmplacement(M);
  if (game.startCheck.length) console.warn('Despliegue comprometido:', JSON.stringify(game.startCheck));
  game.hud = new HUD(game);
  game.invUI = new InventoryUI(game); game.medUI = new MedicalUI(game);
  if (touchCapable() && !game.touch) { game.touch = new TouchControls(game, inp); game.zoomT = Math.min(game.zoomT || 1, 0.8); }
  game.trees = D.props.filter((p) => p.type === 'palm' || p.type === 'olive' || p.type === 'shrub');
  await audioP; prog(0.95, 'Colocando fuentes de sonido'); game.audio.setVolumes(opts.vol);
  for (const e of D.emitters) game.audio.addEmitter(e.key, e.x, e.y, e.gain);
  // voces: se generan en segundo plano las frases que más se oyen (equipo por radio, órdenes, gritos de combate)
  { const L = []; for (const k of ['ready', 'ack_follow', 'ack_hold', 'ack_move', 'ack_suppress', 'ack_regroup', 'roe_free', 'roe_hold']) L.push(['varan', k, 1, true]);
    for (const k of ['order_follow', 'order_hold', 'order_move', 'order_suppress', 'order_regroup', 'order_roe_free', 'order_roe_hold']) L.push(['varan', k, 0, true]);
    for (let s = 1; s <= 3; s++) for (const k of ['contact', 'reload', 'hit', 'plate', 'grenade_in', 'target_down', 'man_down', 'downed']) L.push(['varan', k, s, true]);
    for (let s = 0; s < 8; s++) for (const k of ['spot', 'underfire', 'attack', 'pain', 'death', 'grenade_in', 'man_down', 'chat']) L.push(['qaliri', k, s, false]);
    game.audio.prewarm(L); }
  game.events.on('over', (win, why) => { if (game.ended) return; N?.send({ t: 'end', win, why: why || '' }); endGame(win, why); });
  if (N) N.attach();
  R.cam.x = pa.x - 6; R.cam.y = pa.y; R.cam.zoom = 1; game.zoomT = 1;
  $('objK').textContent = D.name + ' · ' + env.label;
  prog(1, 'Listo'); await tick();
  if (!N) { startRunning(); return; }
  // en red: todos empiezan a la vez cuando han terminado de cargar
  if (client) { prog(1, 'Esperando al anfitrión…'); N.toHost({ t: 'loaded' }); }
  else { game.hostReady = true; game.waitT = setTimeout(() => maybeGo(true), 90000); maybeGo(); }
}
function maybeGo(force) {
  // el anfitrión solo arranca cuando él mismo ha terminado de cargar (red enganchada, sonido, emisores)
  const N = game.net; if (!N || !N.isHost || game.running || game.ended || !game.player || !game.hostReady) return;
  const need = N.T.list().map((L) => L.idx), ready = need.filter((i) => N.loaded.has(i)).length;
  if (ready < need.length && !force) { prog(1, `Esperando a que carguen los demás (${ready}/${need.length})…`); return; }
  clearTimeout(game.waitT); N.T.broadcast({ t: 'go' }); startRunning();
}
function startRunning() {
  if (game.running || game.ended) return;
  $('scrStart').hidden = true; game.hud.show(true); game.running = true; game.booting = false;
  game.hud.toast(game.net ? `Despliegue en el extremo este · ${game.humans.length} jugadores` : 'Despliegue en el extremo este de la avenida');
  if (!game.net || game.net.isHost) game.later(1.6, () => game.squad[0]?.callout(game.net ? 'Halcón listo.' : 'Halcón listo. A tus órdenes.', 'ready'));
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- objetos
function createProps(list) {
  const R = game.renderer, W = game.world; game.roofProps = {};
  const artCache = {};
  list.forEach((p) => {
    // la vegetación repetida comparte textura (6 variantes por tipo); cada instancia gira distinta
    const shareKey = (p.type === 'palm' || p.type === 'shrub') && !p.scale ? p.type + (p.v % 6) : null;
    const art = shareKey ? (artCache[shareKey] || (artCache[shareKey] = paintProp(Object.assign({}, p, { v: p.v % 6 })))) : paintProp(p);
    if (shareKey && !art._tex) art._tex = { low: art.low && PX.Texture.from(art.low), high: art.high && PX.Texture.from(art.high) };
    if (art.low) { const s = new PX.Sprite(art._tex ? art._tex.low : PX.Texture.from(art.low)); s.anchor.set(0.5); s.scale.set(1 / TPPM); s.position.set(p.x, p.y); s.rotation = p.rot; (p.type === 'rug' || p.type === 'trash' ? R.lowProps : R.lowProps).addChild(s); p.sprite = s; R.addStatic(s, p.x, p.y, Math.hypot(s.width, s.height) / 2); if (p.type === 'rug') { s.parent.removeChild(s); R.lowProps.addChildAt(s, 0); } }
    if (art.high) { const s = new PX.Sprite(art._tex ? art._tex.high : PX.Texture.from(art.high)); s.anchor.set(0.5); s.scale.set(1 / TPPM); s.position.set(p.x, p.y); s.rotation = p.rot; const bid = W.bid[W.idx(p.x, p.y)];
      if (art.highRoof && bid) { let c = game.roofProps[bid]; if (!c) { c = game.roofProps[bid] = new PX.Container(); R.highStatic.addChild(c); } c.addChild(s); } else R.highStatic.addChild(s); p.hsprite = s; R.addStatic(s, p.x, p.y, Math.hypot(s.width, s.height) / 2); }
    // cables entre postes eléctricos
  });
  const poles = list.filter((p) => p.type === 'pole').sort((a, b) => a.x - b.x), g = new PX.Graphics(), sh = new PX.Graphics();
  for (let k = 0; k + 1 < poles.length; k++) { const a = poles[k], b = poles[k + 1]; if (b.x - a.x > 18) continue; for (const o of [-0.75, -0.25, 0.25, 0.75]) { g.lineStyle({ width: 0.025, color: 0x151515, alpha: 0.9, native: true }); g.moveTo(a.x, a.y + o); g.bezierCurveTo(a.x + 3, a.y + o + 0.35, b.x - 3, b.y + o + 0.35, b.x, b.y + o); const sd = game.sunShadow || [1, 0]; sh.lineStyle({ width: 0.03, color: 0x000000, alpha: 0.18, native: true }); sh.moveTo(a.x + sd[0] * 7, a.y + o + sd[1] * 7); sh.bezierCurveTo(a.x + 3 + sd[0] * 6.5, a.y + o + sd[1] * 6.5 + 0.35, b.x - 3 + sd[0] * 6.5, b.y + o + sd[1] * 6.5 + 0.35, b.x + sd[0] * 7, b.y + o + sd[1] * 7); } }
  R.highStatic.addChild(g); R.lowProps.addChild(sh); game.cableShadow = sh;
}
function stampMarks(marks) {
  const R = game.renderer, st = new PX.Container(), g = new PX.Graphics(); st.addChild(g); const fx = game.fx;
  const mh = PX.Texture.from((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(28, 28, 2, 32, 32, 31); gr.addColorStop(0, '#5a5650'); gr.addColorStop(1, '#2a2826'); x.fillStyle = gr; x.beginPath(); x.arc(32, 32, 30, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 2; for (let k = 8; k < 60; k += 7) { x.beginPath(); x.moveTo(k, 6); x.lineTo(k, 58); x.stroke(); } x.strokeStyle = '#1a1816'; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 29, 0, 6.3); x.stroke(); return c; })());
  const dr = PX.Texture.from((() => { const c = document.createElement('canvas'); c.width = 64; c.height = 24; const x = c.getContext('2d'); x.fillStyle = '#3a3836'; x.fillRect(0, 0, 64, 24); x.fillStyle = '#0a0a0a'; for (let k = 4; k < 60; k += 6) x.fillRect(k, 4, 3, 16); return c; })());
  for (const m of marks) {
    if (m.type === 'manhole' || m.type === 'drain') { const s = new PX.Sprite(m.type === 'manhole' ? mh : dr); s.anchor.set(0.5); s.width = m.w; s.height = m.h; s.position.set(m.x, m.y); st.addChild(s); continue; }
    if (m.type === 'oil' || m.type === 'stain' || m.type === 'tire') { const s = new PX.Sprite(fx.T.soft); s.anchor.set(0.5); s.width = m.w; s.height = m.h; s.rotation = m.rot; s.position.set(m.x, m.y); s.tint = m.type === 'stain' ? 0x3a2c1e : 0x0c0b0a; s.alpha = m.type === 'oil' ? 0.45 : m.type === 'tire' ? 0.22 : 0.25; st.addChild(s); continue; }
    g.beginFill(m.type === 'bay' ? 0xd8d4c8 : 0xe2ddd0, 0.9); g.drawRect(m.x - m.w / 2, m.y - m.h / 2, m.w, m.h); g.endFill();
  }
  R.stampDecal(st);
  // desgaste de la pintura: borrado con ruido
  const NW = Math.round(game.world.wm * 8), NH = Math.round(game.world.hm * 8); const nc = document.createElement('canvas'); nc.width = NW; nc.height = NH; const nx = nc.getContext('2d'), im = nx.createImageData(NW, NH), rr = new RNG(5);
  for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) { const v = fbm(x * 0.05, y * 0.05, 4, 11) * 0.7 + rr.next() * 0.45, o = (y * NW + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = clamp((v - 0.48) * 2.2, 0, 1) * 255; }
  nx.putImageData(im, 0, 0); const er = new PX.Sprite(PX.Texture.from(nc)); er.width = game.world.wm; er.height = game.world.hm; er.blendMode = PX.BLEND_MODES.ERASE;
  R.stampDecal(er);
}
// objeto roto: queda aplastado y oscuro
game.events.on('propBroken', (p) => { if (p.sprite) { p.sprite.tint = 0x555046; p.sprite.alpha = 0.6; p.sprite.scale.set(p.sprite.scale.x * 0.92); } });
// la interfaz de inventario se repinta si cambia (por otro jugador) lo que está mirando
game.events.on('boxChanged', (b) => game.invUI?.boxChanged(b));
function endGame(win, why) {
  if (game.ended) return; game.ended = true; game.running = false; game.hud.show(false); closeUI(); $('scrPause').hidden = true;
  const pc = game.player, t = game.time | 0;
  $('endT').textContent = win ? 'SECTOR DESPEJADO' : game.net ? (why && /conexión|anfitrión/.test(why) ? 'PARTIDA INTERRUMPIDA' : 'EQUIPO CAÍDO') : 'OPERADOR CAÍDO';
  $('endS').textContent = win ? 'Todos los hostiles del ' + (game.D?.name || 'Sector Bravo').toLowerCase() + ' han sido neutralizados.' : why ? why : 'Causa: ' + (pc.a.health.cause || 'heridas') + '.';
  const acc = pc.shots ? Math.round((game.stats.hits / pc.shots) * 100) : 0;
  $('endStats').innerHTML = [['Tiempo', `${(t / 60) | 0}:${String(t % 60).padStart(2, '0')}`], ['Disparos', pc.shots], ['Impactos', game.stats.hits], ['Precisión', acc + ' %'], ['Hostiles neutralizados', `${game.hostiles.filter((x) => !x.a.alive).length} / ${game.hostiles.length}`], ['Equipo', `${(game.mates || game.squad).filter((x) => x.a.alive).length + (pc.a.alive ? 1 : 0)} / ${(game.mates || game.squad).length + 1} en pie`], ['Bajas propias', pc.kills], ['Daño recibido', Math.round(pc.dmgTaken)], ['Sangre', Math.max(0, Math.round(pc.a.health.blood)) + ' ml'], ['Material médico usado', pc.a.medUsed || 0]].map(([k, v]) => `<span>${k}</span><span>${v}</span>`).join('');
  $('scrEnd').hidden = false; document.body.classList.remove('playing');
}
// botón «atrás» de la app Android: pausa en lugar de salir
window.__back = () => { if (uiOpen()) closeUI(); else togglePause(); };
function togglePause(v) {
  if (!game.running || game.ended) return; if (uiOpen()) closeUI();
  if (game.net) { game.menuOpen = v === undefined ? !game.menuOpen : v; $('scrPause').hidden = !game.menuOpen; inp.locked = game.menuOpen; inp.keys.clear(); inp.mouseL = inp.mouseR = false; document.body.classList.toggle('playing', !game.menuOpen);
    $('pauseInfo').textContent = `Partida en red: el mundo sigue en marcha · ${game.hostiles.filter((x) => x.a.alive).length} hostiles activos · ${game.humans.filter((h) => h.alive && !h.gone).length}/${game.humans.length} jugadores en pie`; return; }
  game.paused = v === undefined ? !game.paused : v;
  $('scrPause').hidden = !game.paused; document.body.classList.toggle('playing', !game.paused);
  const a = game.player.a; $('pauseInfo').textContent = `${game.hostiles.filter((x) => x.a.alive).length} hostiles activos · sangre ${Math.round(a.health.blood)} ml · ${ROLES[opts.role].name}`;
  for (const b of $('optQ2').querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === game.renderer.qName);
  if (game.audio.ctx) game.paused ? game.audio.ctx.suspend() : game.audio.ctx.resume();
  inp.mouseL = inp.mouseR = false;
}

// ---------------------------------------------------------------- bucle
let acc = 0, last = 0;
// a quién sigue la cámara: tu operador; en red, si has caído, a un compañero en pie (unos segundos después)
function viewActor() {
  const me = game.player.a; if (!game.net || me.alive || game.time - (me.deathT ?? game.time) < 3) return me;
  const S = game.spec; if (S && S.alive && !S.gone) return S;
  const next = game.humans.find((h) => h !== me && h.alive && !h.gone) || game.squad.map((m) => m.a).find((a) => a.alive);
  if (next && next !== S) { game.spec = next; game.hud?.toast('Observas a ' + game.net.nameOf(next)); }
  return next || me;
}
// ---- marcas: clic central sobre un hostil visible lo marca para el equipo; si no, marca la posición
function placeMark() {
  const P = game.player.a; if (!P.alive) return; if (game.time < (game.markCD || 0)) return; game.markCD = game.time + 1; let best = null, bd = 1.3;
  for (const h of game.hostiles) { const a = h.a; if (!a.alive || !a._vis) continue; const d = Math.hypot(a.x - inp.wx, a.y - inp.wy); if (d < bd) { bd = d; best = a; } }
  game.mark = best ? { actor: best, x: best.x, y: best.y, t: game.time, seen: game.time } : { actor: null, x: inp.wx, y: inp.wy, t: game.time, seen: game.time };
  game.audio?.speak('varan', 'order_mark', P.x, P.y, 0, { headset: true, gain: 0.8 });
  if (game.net && !game.net.isHost) { game.mark.net = true; game.net.toHost({ t: 'mark', id: best ? best.id : 0, x: +game.mark.x.toFixed(1), y: +game.mark.y.toFixed(1), by: P.id }); game.hud.toast(best ? 'Hostil marcado' : 'Posición marcada'); return; }
  const sq = game.squad.filter((m) => m.a.alive && !m.a.downed); const L = sq[(Math.random() * sq.length) | 0];
  if (L) game.later(0.7, () => L.a.alive && L.callout(best ? 'Visto, lo tenemos.' : 'Recibido, posición marcada.', 'ack_mark'));
  game.hud.toast(best ? 'Hostil marcado' : 'Posición marcada');
}
function squadOrders() {
  if (inp.pressed('Mark')) placeMark();
  const sq = game.squad.filter((m) => m.a.alive); if (!sq.length || !game.player.a.alive) return;
  const P = game.player.a, H = game.hud;
  let order = null;
  if (inp.pressed('KeyZ')) order = ['follow', '¡Recibido, te seguimos!'];
  else if (inp.pressed('KeyX')) order = ['hold', 'Mantenemos posición.'];
  else if (inp.pressed('KeyY')) order = ['move', 'Moviendo a la posición.'];
  else if (inp.pressed('KeyN')) order = ['suppress', '¡Fuego de supresión!'];
  else if (inp.pressed('KeyB')) order = ['regroup', '¡Reagrupando contigo!'];
  else if (inp.pressed('KeyT')) order = ['roe', ''];
  else if (inp.pressed('KeyU')) { const R0 = clearRoute(game, inp.wx, inp.wy, P.x, P.y); if (!R0) { H.toast('Apunta a un edificio para que el equipo lo limpie'); return; } order = ['clear', 'Limpiando el edificio.']; }
  if (!order) return;
  H.showOrders();
  // sin ráfagas de órdenes: una cada 1,5 s (el equipo necesita oír y acusar la anterior)
  if (game.time < (game.orderCD || 0)) { if (game.time - (game.orderWarnT ?? -9) > 1) { game.orderWarnT = game.time; H.toast('Espera a que el equipo acuse la orden anterior'); } return; }
  game.orderCD = game.time + 1.5;
  const [type] = order; let wx = inp.wx, wy = inp.wy;
  // la supresión va sobre la marca si la hay
  if (type === 'suppress' && game.mark) { wx = game.mark.x; wy = game.mark.y; }
  // la orden del operador por radio (la ROE pasa a la contraria de la actual)
  const ordSit = type === 'clear' ? 'order_move' : type === 'roe' ? (sq[0].roe === 'free' ? 'order_roe_hold' : 'order_roe_free') : 'order_' + type;
  game.audio?.speak('varan', ordSit, P.x, P.y, 0, { headset: true, gain: 0.8 });
  if (type === 'move' || type === 'suppress' || type === 'clear') H.orderMark(wx, wy, type);
  if (game.net && !game.net.isHost) { game.net.toHost({ t: 'order', type, x: +wx.toFixed(2), y: +wy.toFixed(2), by: P.id }); return; }
  issueOrder(game, type, wx, wy, P);
}
function step(dt) {
  game.touch?.update();
  const R = game.renderer, [wx, wy] = R.toWorld(inp.sx, inp.sy); inp.wx = wx; inp.wy = wy;
  // táctil: la mira viene del joystick derecho (dirección y distancia) o del último toque en el escenario
  const TA = inp.touchAim, P0 = game.player.a; if (TA) { if (TA.abs) { inp.wx = TA.x; inp.wy = TA.y; } else { inp.wx = P0.x + Math.cos(TA.ang) * TA.dist; inp.wy = P0.y + Math.sin(TA.ang) * TA.dist; } const [sx, sy] = R.toScreen(inp.wx, inp.wy); inp.sx = sx; inp.sy = sy; }
  // lo que la simulación sabe de la cámara, como un mando más: a quién sigue y qué terreno abarca
  const v = R.view0; game.viewer = viewActor(); game.player.a.field = v ? [v.x0, v.y0, v.x0 + v.vw, v.y0 + v.vh] : null;
  stepWorld(game, dt, inp); inp.press.clear();
}
game.onInput = squadOrders;
function frame(now) {
  if (!game.running && !game.ended) return; requestAnimationFrame(frame);
  const dtMs = last ? now - last : 16; last = now; const dt = Math.min(0.1, dtMs / 1000);
  const R = game.renderer, W = game.world, pc = game.player, me = pc.a, pa = viewActor();
  if (!game.paused && !game.ended) { acc += dt; let n = 0; while (acc >= DT && n < 5) { step(DT); acc -= DT; n++; } if (n >= 5) acc = 0; }
  const alpha = clamp(acc / DT, 0, 1), rt = game.paused ? 0 : dt;
  // cámara
  // la cámara se adelanta hacia donde apuntas; apuntando (clic derecho) mucho más, en proporción a lo que abarca la
  // pantalla: con la vista más abierta se llega a ver a unos 70 m, lo mismo que alcanza el fuego enemigo
  const scoped = pa.ads && pa.gun.w.scope, cam = R.cam, vv = R.view0 || { vw: 30, vh: 17 }, big = Math.max(vv.vw, vv.vh);
  let ox, oy;
  if (pa.ads || pa.mount) {
    // apuntando: el cursor en el borde de la pantalla lleva la cámara a su alcance máximo en ese eje (suave cerca del centro)
    const reach = pa.mount ? Math.max(18, big * 0.7) : scoped ? Math.max(30, big * 1.1) : Math.max(13, big * 0.8);
    const nx = clamp((inp.sx - innerWidth / 2) / (innerWidth / 2), -1, 1), ny = clamp((inp.sy - innerHeight / 2) / (innerHeight / 2), -1, 1), cv = (n) => Math.sign(n) * Math.pow(Math.abs(n), 1.35);
    ox = cv(nx) * reach * (vv.vw / big); oy = cv(ny) * reach * (vv.vh / big) * 1.7;
  } else { ox = (inp.wx - pa.x) * 0.26; oy = (inp.wy - pa.y) * 0.26; const ol = Math.hypot(ox, oy); if (ol > 9) { ox *= 9 / ol; oy *= 9 / ol; } }
  const k = Math.min(1, rt * 6); cam.x += (pa.x + ox - cam.x) * k; cam.y += (pa.y + oy - cam.y) * k; cam.zoom += ((game.zoomT || 1) * (scoped ? 0.8 : 1) - cam.zoom) * Math.min(1, rt * 5);
  { const v = R.view0 || { vw: 30, vh: 17 }; cam.x = clamp(cam.x, Math.min(W.wm / 2, v.vw / 2 - 5), Math.max(W.wm / 2, W.wm - v.vw / 2 + 5)); cam.y = clamp(cam.y, Math.min(W.hm / 2, v.vh / 2 - 5), Math.max(W.hm / 2, W.hm - v.vh / 2 + 5)); }
  cam.shake *= Math.exp(-rt * 9); const kk = cam.kick || 0; cam.kx = -Math.cos(pa.aim) * kk * 0.2; cam.ky = -Math.sin(pa.aim) * kk * 0.2; cam.kick = kk * Math.exp(-rt * 18);
  // techos: se ocultan en el edificio donde está el operador
  for (let b = 1; b < W.bld.length; b++) { const B = W.bld[b]; const inside = B.rects.some((r) => pa.x > r[0] + 0.05 && pa.x < r[2] - 0.05 && pa.y > r[1] + 0.05 && pa.y < r[3] - 0.05); B.alpha += ((inside ? 0 : 1) - B.alpha) * Math.min(1, rt * 7); const c = game.roofProps[b]; if (c) c.alpha = B.alpha; }
  // los hostiles aparecen y desaparecen poco a poco según se les vea (a._vis lo calcula la simulación)
  for (const ai of game.hostiles) { const a = ai.a; const tgt = a._vis || (!a.alive && a._seenDead) ? 1 : 0; a.rig.root.alpha += (tgt - a.rig.root.alpha) * Math.min(1, rt * 9); a.rig.root.visible = a.rig.root.alpha > 0.02; }
  // efectos y personajes
  game.fx.update(rt, game.time);
  game.views.render(rt, alpha);
  // trazadoras
  const tr = R.tracers; tr.clear();
  for (const b of game.ballistics.list) { const L = b.tracer ? 3.2 : 1.1; tr.lineStyle(b.tracer ? 0.05 : 0.018, b.tracer ? 0xff7a3a : 0xffe2b0, b.tracer ? 0.95 : 0.35); tr.moveTo(b.x - b.dx * L, b.y - b.dy * L); tr.lineTo(b.x, b.y); if (b.tracer) game.fx.light(b.x, b.y, 1.2, 3, [1, 0.45, 0.2], 1.2, 0.02, 1); }
  // luces del fotograma
  const lights = game.lights.concat(game.fx.lights);
  const torch = (a, int) => lights.push({ x: a.lx + Math.cos(a.aim) * 0.5, y: a.ly + Math.sin(a.aim) * 0.5, z: a.muzzleZ, r: 22, color: [1, 0.97, 0.9], int, spot: [Math.cos(a.aim), Math.sin(a.aim), 0.985, 0.9], prio: 4 });
  for (const h of game.humans) if (h.flashlight && h.alive && !h.gone) torch(h, game.night ? 2.4 : 1.3);
  for (const h of game.hostiles) if (h.a._torchOn && h.a.rig.root.alpha > 0.05) torch(h.a, 1.7);
  // post
  const H = me.health, hitF = pc.hitDirs.length ? Math.max(...pc.hitDirs.map((h) => h.t)) / 1.6 : 0;
  const post = { fx: [clamp(me.supp, 0, 1), clamp(H.painEff, 0, 1), clamp((4200 - H.blood) / 1400, 0, 1), Math.max(hitF, clamp(game.flashT || 0, 0, 1))], fx2: [0, clamp(me.supp * 0.6 + (H.blood < 3500 ? 0.5 : 0) + (game.flashT || 0) * 0.6, 0, 1), 0, 0], grain: game.night ? 0.045 : 0.026 };
  if (!me.alive) post.fx = pa === me ? [0.4, 0, 1, 0] : [0, 0, 0.25, 0];
  if (!me.alive && pa !== me) post.fx2 = [0, 0, 0, 0];
  R.frame({ time: game.time, lights, eye: { x: pa.lx, y: pa.ly, z: pa.alive ? (pa.mount ? pa.mount.z + 0.35 : pa.eyeZ) : 0.5, r: 66 }, post });
  R.adaptive(dtMs);
  game.audio.update(rt, { listener: { x: pa.x, y: pa.y }, indoor: W.indoor(pa.x, pa.y), night: game.night, trees: game.trees, player: me.alive ? { breath: pc.breath, heart: clamp((4300 - H.blood) / 1500, 0, 1) + (H.pain > 0.6 ? 0.3 : 0) } : { breath: 0, heart: 0 } });
  if (!game.paused) { game.hud.update(rt, inp); game.medUI.update(); }
  if (game.mapOpen) game.hud.showMap(true);
}
