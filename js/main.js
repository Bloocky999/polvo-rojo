// Arranque, menús, bucle de juego con paso fijo (60 Hz) e integración de todos los sistemas.
import { World, F_WIN, F_GLASS } from './world/grid.js';
import { buildDistrict } from './world/district.js';
import { buildProcedural, sectorName } from './world/procgen.js';
import { drawPlan } from './ui/mapview.js';
import { removeProp } from './world/props.js';
import { SM, GM, SMP } from './world/materials.js';
import { Renderer } from './render/renderer.js';
import { paintProp, TPPM } from './render/paint.js';
import { FX } from './render/fx.js';
import { Actor } from './sim/actors.js';
import { Ballistics } from './sim/ballistics.js';
import { Doors } from './sim/doors.js';
import { PlayerCtl } from './sim/player.js';
import { AI, Squad, Command, FriendlyAI, ORDERS, resetPathBudget, clearRoute } from './sim/ai.js';
import { Emplacement } from './sim/emplacements.js';
import { AudioEngine } from './audio/engine.js';
import { HUD } from './ui/hud.js';
import { Explosives } from './sim/explosives.js';
import { buildLoadout, squadRoles, ROLES, lootOf, Grid, mkItem } from './sim/items.js';
import { InventoryUI } from './ui/inventory.js';
import { MedicalUI } from './ui/medical.js';
import { Menu } from './ui/menu.js';
import { TouchControls, touchCapable } from './ui/touch.js';
import { Lobby } from './net/lobby.js';
import { NetGame } from './net/net.js';
import { Emitter, fbm, clamp, lerp, store, dist, RNG } from './core/util.js';
const PX = window.PIXI, $ = (id) => document.getElementById(id);
const n3 = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const ENV = {
  dusk: { label: '17:40', sun: n3([-0.834, 0.291, 0.469]), sunC: [2.75, 2.15, 1.55], sky: [0.27, 0.36, 0.54], bounce: [0.42, 0.33, 0.24], cloud: 0.55, expo: 1.0, fog: 0.46, night: false },
  night: { label: '02:10', sun: n3([0.41, 0.49, 0.766]), sunC: [0.11, 0.14, 0.23], sky: [0.022, 0.03, 0.055], bounce: [0.012, 0.012, 0.014], cloud: 0.25, expo: 1.85, fog: 0.4, night: true },
};
const DT = 1 / 60;
const rnd2 = (a, b) => a + Math.random() * (b - a);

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
    if ((e.code === 'Tab' || e.code === 'KeyI') && pa?.alive) { e.preventDefault(); if (game.invUI.open) closeUI(); else { closeUI(); game.invUI.show(nearLoot()); inp.locked = true; document.body.classList.remove('playing'); inp.keys.clear(); inp.mouseL = inp.mouseR = false; } return; }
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

const game = { time: 0, timers: [], events: new Emitter(), actors: [], ai: [], hostiles: [], squad: [], emplacements: [], squads: {}, running: false, paused: false, showFps: opts.fps, stats: { hits: 0 }, wind: [0.55, 0.18] };
window.__game = game;
// acciones diferidas en tiempo de juego (se detienen con la pausa)
game.later = (d, f) => game.timers.push({ t: game.time + d, f });
game.noise = (x, y, r, type, src, b) => { for (const ai of game.ai) ai.hear(x, y, r, type, src, b); };

// plano del mapa en el menú (se genera aparte, sin tocar la partida)
let mapT = 0;
function mapPreview() {
  const box = $('optMap').closest('.mMap'), proc = opts.map !== 'bravo'; for (const b of $('optMap').querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === (proc ? 'proc' : 'bravo')); box.classList.toggle('bravo', !proc); $('mSeedIn').value = opts.seed; $('mSeedLock').checked = !!opts.seedLock;
  $('mMapBusy').hidden = false; clearTimeout(mapT);
  mapT = setTimeout(() => {
    try {
      const W = new World(200, 128), D = proc ? buildProcedural(W, opts.seed) : buildDistrict(W); if (!D.name) D.name = 'Sector Bravo';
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
  checkEnd: () => checkEnd(),
  loadedChanged: () => maybeGo(),
  go: () => startRunning(),
  propBreak: (k) => breakProp(k),
  markAck: (by, isActor) => { const sq = game.squad.filter((m) => m.a.alive && !m.a.downed); const L = sq[(Math.random() * sq.length) | 0]; if (L) game.later(0.7, () => L.a.alive && L.callout(isActor ? 'Visto, lo tenemos.' : 'Recibido, posición marcada.', 'ack_mark')); },
  order: (type, x, y, by) => { if (game.time < (by.orderCD || 0)) return; by.orderCD = game.time + 1.2; issueOrder(type, x, y, by); },
  end: (win, why) => endGame(win, why),
};

async function boot(cfg) {
  const N = game.net, client = !!N && !N.isHost;
  // dificultad: en red manda la del anfitrión, que es quien simula la milicia
  const env = ENV[cfg ? cfg.time : opts.time]; game.diff = opts.diff; game.env = env; game.night = env.night;
  game.audio = new AudioEngine(game); const audioP = game.audio.init((p, k) => prog(0.45 + p * 0.45, 'Sintetizando sonido · ' + k));
  // mapa: el sector Bravo o uno generado con la semilla (en red, la del anfitrión: el mismo plano en todas las máquinas)
  const mapK = opts.map === 'bravo' ? 'bravo' : 'proc', seed = opts.seed >>> 0; if (mapK === 'proc' && !opts.seedLock) store.set('seedUsed', seed);
  prog(0.02, mapK === 'proc' ? 'Generando ' + sectorName(seed).toLowerCase() : 'Construyendo el distrito'); await tick();
  const W = (game.world = new World(200, 128)); const D = mapK === 'proc' ? buildProcedural(W, seed) : buildDistrict(W); D.name = D.name || 'Sector Bravo'; game.D = D;
  // algunas puertas están cerradas con llave (las mismas en todas las máquinas): solo ceden a patadas
  for (const d of D.doors) { if (d.kind !== 'door' || d.startOpen) continue; const h = Math.imul((seed + 7) ^ Math.imul(d.id + 1, 2654435761), 1597334677) >>> 0; if (h % 100 < 16) d.locked = true; }
  W.computeBlock(); W.computeDust(fbm); W.pack(); W.buildNav(); W.airVersion = 1;
  prog(0.12, 'Inicializando WebGL'); await tick();
  const R = (game.renderer = new Renderer(game, opts.q)); R.setEnvironment(env);
  prog(0.18, 'Pintando objetos y vehículos'); await tick();
  game.fx = new FX(game); createProps(D.props); await tick();
  game.doors = new Doors(game, D.doors); W.leafBlock = (ax, ay, az, bx, by, bz) => !!game.doors.leafHit(ax, ay, az, bx, by, bz, null); W.computeBlock(); W.pack(); W.buildNav();
  stampMarks(D.marks);
  prog(0.32, 'Horneando luz solar y sombras'); await tick();
  R.bakeAll(); W.bakeDirty.length = 0; W.dirty = null;
  game.lights = D.lights.filter((l) => l.fire || (l.night ? env.night : false));
  for (const p of D.props) if (p.fire) game.fx.fire(p.x, p.y, p.type === 'barrel' ? 0.45 : 1);
  game.sunShadow = (() => { const s = env.sun, h = Math.hypot(s[0], s[1]); return [(-s[0] / h) * (h / s[2]), (-s[1] / h) * (h / s[2])]; })();
  game.ballistics = new Ballistics(game);
  // operadores humanos: el orden de creación (y con él los identificadores) es el mismo en todas las máquinas
  game.explosives = new Explosives(game);
  const st = D.start, roster = cfg ? cfg.roster : [{ name: 'Tú', role: opts.role, ammo: opts.ammo[opts.role] }], me = cfg ? cfg.me : 0;
  const snap = (x0, y0) => { const n = W.nearestNav(x0, y0, 8); return n >= 0 ? [(n % W.nw + 0.5) * 0.25, (((n / W.nw) | 0) + 0.5) * 0.25] : [x0, y0]; };
  const SLOTS = [[0, 0], [-2.2, 1.6], [-2.2, -1.6], [-4.0, 0.2]];
  const spot = (k) => { if (!k) return [st.x, st.y]; const o = SLOTS[k], c = Math.cos(st.dir), sn = Math.sin(st.dir); return snap(st.x + o[0] * c - o[1] * sn, st.y + o[0] * sn + o[1] * c); };
  game.humans = [];
  roster.forEach((p, k) => {
    const [x, y] = spot(k), a = new Actor(game, { team: 0, player: k === me, x, y, dir: st.dir, guns: ['m4', 'g19'], kit: 'operator', role: p.role, armor: { plate: 3, helmet: 1 } });
    a.setInventory(buildLoadout(p.role, p.ammo)); a.human = true; a.owner = k; a.remote = k !== me; a.pname = p.name;
    game.actors.push(a); game.humans.push(a); if (k === me) game.player = new PlayerCtl(game, a);
  });
  const pa = game.player.a;
  game.piles = [];
  // armas fijas
  for (const e of D.emplacements || []) game.emplacements.push(new Emplacement(game, e));
  // equipo Halcón: la IA ocupa los puestos que no llevan jugadores (en un invitado son marionetas)
  const fsq = client ? null : (game.fsq = new Squad(game, 'Halcón')); const names = ['Vega', 'Ruiz', 'Moreno']; if (!client) game.command = new Command(game);
  names.slice(0, Math.max(0, 4 - roster.length)).forEach((nm, k) => {
    const [x, y] = spot(roster.length + k);
    const role = opts.squad[k], a = new Actor(game, { team: 0, x, y, dir: st.dir, guns: ['m4'], kit: 'operator', role, armor: { plate: 3, helmet: 1 }, mags: 7, bandages: 3 });
    a.setInventory(buildLoadout(role)); a.owner = 0; a.remote = client;
    game.actors.push(a);
    if (client) game.squad.push({ a, name: nm, idx: k, status: '', roe: 'free', order: { type: 'follow' }, visible: false, tgt: null, callout() {}, command() {} });
    else { const ai = new FriendlyAI(game, a, { dir: st.dir, role }, fsq, k, nm); game.ai.push(ai); game.squad.push(ai); }
  });
  // hostiles
  // cada célula tiene un jefe (con radio): el indicado en el plano o el primer fusilero
  // efectivos según la dificultad: cada célula conserva una parte (el jefe primero, al menos uno); en Élite, todas
  // completas. Es determinista: en red sale igual en todas las máquinas con la dificultad del anfitrión
  { const keep = { recluta: 0.3, veterano: 0.45, elite: 1 }[game.diff] ?? 0.45;
    if (keep < 1) { const cells = {}; for (const s of D.spawns) (cells[s.sq] = cells[s.sq] || []).push(s); const out = [];
      for (const k in cells) { const L = cells[k], n = Math.max(1, Math.round(L.length * keep)); const ord = L.filter((s) => s.role === 'leader').concat(L.filter((s) => s.role !== 'leader')); out.push(...ord.slice(0, n)); }
      D.spawns = D.spawns.filter((s) => out.includes(s)); } }
  // patrullas móviles: pocos grupos pequeños que recorren el mapa por la calle; más en dificultades altas.
  // Deterministas (semilla y dificultad del anfitrión): en red salen iguales en todas las máquinas
  { const NP = { recluta: 2, veterano: 3, elite: 4 }[game.diff] ?? 3, SZ = game.diff === 'elite' ? [3, 3] : game.diff === 'recluta' ? [2, 2] : [2, 3];
    let h = (((typeof seed === 'number' ? seed : 1) || 1) * 2654435761 + (game.diff || '').length * 97) >>> 0; const rr = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296);
    const st0 = D.start, ok = (x, y) => { const i = W.idx(x, y); return i >= 0 && !W.bid[i] && W.nav[W.navCell(x, y)] && Math.hypot(x - st0.x, y - st0.y) > 60 && !(Math.hypot(x - st0.x, y - st0.y) < 115 && W.los(x, y, 1.5, st0.x, st0.y, 1.5)); };
    const pick = (fx, fy, r0, r1) => { for (let t = 0; t < 300; t++) { const x = fx === null ? 6 + rr() * (W.wm - 12) : fx + Math.cos(rr() * 6.283) * (r0 + rr() * (r1 - r0)), y = fx === null ? 6 + rr() * (W.hm - 12) : fy + Math.sin(rr() * 6.283) * (r0 + rr() * (r1 - r0)); if (ok(x, y)) return [x, y]; } return null; };
    const used = [];
    for (let p = 0; p < NP; p++) { let s0 = null; for (let t = 0; t < 20 && !s0; t++) { const c = pick(null); if (c && used.every((u) => Math.hypot(u[0] - c[0], u[1] - c[1]) > 40)) s0 = c; } if (!s0) continue; used.push(s0);
      const wp = [s0]; for (let k = 0; k < 4; k++) { const n = pick(wp[wp.length - 1][0], wp[wp.length - 1][1], 22, 42); if (n) wp.push(n); }
      if (wp.length < 3) continue; const route = [];
      for (let k = 0; k < wp.length; k++) { const A = wp[k], B = wp[(k + 1) % wp.length], P = W.findPath(A[0], A[1], B[0], B[1], 400000); if (!P) continue; for (const q of P) { const qx = q[0] ?? q.x, qy = q[1] ?? q.y; const L = route[route.length - 1]; if (!L || Math.hypot(L[0] - qx, L[1] - qy) > 4) route.push([qx, qy]); } }
      if (route.length < 4) continue; const n = SZ[0] + Math.floor(rr() * (SZ[1] - SZ[0] + 1)), sq = 'Patrulla ' + (p + 1);
      for (let m = 0; m < n; m++) D.spawns.push({ sq, x: route[0][0] - m * 1.3, y: route[0][1] + (m % 2 ? 0.6 : -0.6), dir: 0, wpn: rr() < 0.65 ? 'akm' : 'ak74', st: 'patrol', route, pl: m, role: m === 0 ? 'leader' : undefined }); } }
  const bySq = {}; for (const s of D.spawns) (bySq[s.sq] = bySq[s.sq] || []).push(s);
  for (const k in bySq) { const L = bySq[k]; if (!L.some((s) => s.role === 'leader')) { const c = L.find((s) => s.mount === undefined && s.wpn !== 'pkm' && s.wpn !== 'svd'); if (c) c.role = 'leader'; } }
  // armas de apoyo de la milicia: en las células de 4 o más, un fusilero pasa a RPK; en las de 5 o más, otro lleva un RPG-7
  for (const k in bySq) { const L = bySq[k].filter((s) => s.mount === undefined && !s.role && (s.wpn === 'akm' || s.wpn === 'ak74'));
    if (bySq[k].length >= 4 && L[0]) { L[0].wpn = 'rpk'; L[0].role = 'gunner'; }
    if (bySq[k].length >= 5 && L[1]) { L[1].role = 'rpg'; L[1].wpn = 'akm'; L[1].extra = 'rpg7'; } }
  for (const s of D.spawns) {
    const [x, y] = s.mount !== undefined ? [s.x, s.y] : snap(s.x, s.y);
    const a = new Actor(game, { team: 1, x, y, dir: s.dir, guns: s.extra ? [s.wpn, s.extra] : [s.wpn], kit: 'militia', role: s.role || (s.wpn === 'svd' ? 'dm' : null), armor: { helmet: 0 }, mags: s.wpn === 'pkm' ? 3 : s.wpn === 'svd' ? 4 : 4, crouch: s.crouch, bandages: s.role === 'leader' ? 3 : 2 });
    a.rig.root.alpha = 0; a.indoor = W.indoor(a.x, a.y); if (a.kit.head === 'helmet') a.health.helmet = 1;
    game.actors.push(a); a.owner = 0; a.remote = client;
    if (client) game.hostiles.push({ a, state: 'idle', squad: { name: s.sq }, say() {} });
    else { const sq = game.squads[s.sq] || (game.squads[s.sq] = new Squad(game, s.sq)); const ai = new AI(game, a, s, sq); game.ai.push(ai); game.hostiles.push(ai); }
    if (s.mount !== undefined) { const M = game.emplacements.find((m) => m.id === s.mount); if (M) { const [sx, sy] = M.seatRest; a.x = a.px = sx; a.y = a.py = sy; M.mount(a); a.aim = M.dir; } }
    a.torch = game.night && Math.random() < 0.6;
    // munición: los jefes llevan a veces perforante; las ametralladoras, una trazadora de cada cuatro (ya en el arma)
    if (s.role === 'leader' && a.guns[0].id === 'akm' && Math.random() < 0.45) a.guns[0].ammo = 'bp';
    for (const q of a.guns) if (q.w.rocket) { q.mag = 0; q.chamber = 1; q.mags = [1, 1]; }
    a.grenades = s.role === 'leader' ? 2 : s.mount === undefined && s.wpn !== 'pkm' && Math.random() < 0.35 ? 1 : 0;
  }
  // comprobación del despliegue: ningún hostil a menos de 50 m de la entrada ni con línea de visión hacia ella
  game.startCheck = game.hostiles.map((h) => ({ sq: h.squad.name, x: +h.a.x.toFixed(1), y: +h.a.y.toFixed(1), d: +dist(h.a.x, h.a.y, st.x, st.y).toFixed(1), los: W.los(h.a.x, h.a.y, 1.5, st.x, st.y, 1.5) })).filter((c) => c.d < 50 || (c.los && c.d < 110));
  if (game.startCheck.length) console.warn('Despliegue comprometido:', JSON.stringify(game.startCheck));
  // lista del panel de equipo: IA de Halcón y, en red, los demás jugadores
  if (N) game.mates = [...game.squad, ...game.humans.filter((h) => h !== pa).map((h) => ({ a: h, name: roster[h.owner].name, status: ROLES[roster[h.owner].role]?.name || 'Jugador', order: { type: 'none' }, human: true, roe: 'free' }))];
  game.hud = new HUD(game); game.player.g.hud = game.hud;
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
  game.events.on('death', (a, killer) => (client ? onDeathClient(a, killer) : onDeath(a, killer)));
  game.events.on('hit', (a, shooter) => { if (shooter === pa) game.stats.hits++; });
  if (!client) game.events.on('impact', (x, y, m, b) => propHit(x, y, b));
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
  if (!game.net || game.net.isHost) setTimeout(() => game.squad[0]?.callout(game.net ? 'Halcón listo.' : 'Halcón listo. A tus órdenes.', 'ready'), 1600);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- objetos
function createProps(list) {
  const R = game.renderer, W = game.world; game.roofProps = {};
  game.cellProp = new Int32Array(W.n).fill(-1);
  const artCache = {};
  list.forEach((p, idx) => {
    // la vegetación repetida comparte textura (6 variantes por tipo); cada instancia gira distinta
    const shareKey = (p.type === 'palm' || p.type === 'shrub') && !p.scale ? p.type + (p.v % 6) : null;
    const art = shareKey ? (artCache[shareKey] || (artCache[shareKey] = paintProp(Object.assign({}, p, { v: p.v % 6 })))) : paintProp(p);
    if (shareKey && !art._tex) art._tex = { low: art.low && PX.Texture.from(art.low), high: art.high && PX.Texture.from(art.high) };
    if (art.low) { const s = new PX.Sprite(art._tex ? art._tex.low : PX.Texture.from(art.low)); s.anchor.set(0.5); s.scale.set(1 / TPPM); s.position.set(p.x, p.y); s.rotation = p.rot; (p.type === 'rug' || p.type === 'trash' ? R.lowProps : R.lowProps).addChild(s); p.sprite = s; if (p.type === 'rug') { s.parent.removeChild(s); R.lowProps.addChildAt(s, 0); } }
    if (art.high) { const s = new PX.Sprite(art._tex ? art._tex.high : PX.Texture.from(art.high)); s.anchor.set(0.5); s.scale.set(1 / TPPM); s.position.set(p.x, p.y); s.rotation = p.rot; const bid = W.bid[W.idx(p.x, p.y)];
      if (art.highRoof && bid) { let c = game.roofProps[bid]; if (!c) { c = game.roofProps[bid] = new PX.Container(); R.highStatic.addChild(c); } c.addChild(s); } else R.highStatic.addChild(s); p.hsprite = s; }
    if (p.hp > 0) for (const i of p.cells) game.cellProp[i] = idx;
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
function propHit(x, y, b) {
  const W = game.world, i = W.idx(x + b.dx * 0.08, y + b.dy * 0.08); if (i < 0) return; const k = game.cellProp[i]; if (k < 0) return;
  const p = game.D.props[k]; if (p.hp <= 0) return; p.hp--; if (p.hp > 0) return;
  breakProp(k); game.noise(p.x, p.y, 14, 'impact', b.owner, b);
  if (game.net) game.net.T.broadcast({ t: 'prop', k });
}
function breakProp(k) {
  const W = game.world, p = game.D.props[k]; if (!p || p.broken) return; p.broken = true; p.hp = 0;
  removeProp(W, p); for (const c of p.cells) game.cellProp[c] = -1;
  const r = Math.max(p.def.w, p.def.d); W.changed(p.x - r, p.y - r, p.x + r, p.y + r);
  if (p.sprite) { p.sprite.tint = 0x555046; p.sprite.alpha = 0.6; p.sprite.scale.set(p.sprite.scale.x * 0.92); }
  game.fx.impact(p.x, p.y, 0.4, 'wood', 0x8a6440, 0, 0, false); game.fx.impact(p.x, p.y, 0.4, 'wood', 0x8a6440, 0, 0, false);
  game.audio.foley('crate_break', p.x, p.y, 1);
}
game.breakGlassCell = (ci, fromNet) => {
  const W = game.world, gw = W.gw; if (!(W.flag[ci] & F_GLASS)) return;
  if (game.net) { if (!game.net.isHost && !fromNet) return; if (game.net.isHost) game.net.T.broadcast({ t: 'glass', ci }); }
  const q = [ci], seen = new Set([ci]); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  while (q.length && seen.size < 260) { const c = q.pop(), cx = c % gw, cy = (c / gw) | 0; W.flag[c] &= ~F_GLASS; x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy);
    for (const n of [c - 1, c + 1, c - gw, c + gw]) if (n >= 0 && n < W.n && !seen.has(n) && (W.flag[n] & F_WIN) && (W.flag[n] & F_GLASS)) { seen.add(n); q.push(n); } }
  const bx0 = x0 / 8, by0 = y0 / 8, bx1 = (x1 + 1) / 8, by1 = (y1 + 1) / 8;
  W.rect(bx0 - 0.9, by0 - 0.9, bx1 + 0.9, by1 + 0.9, (i) => { if (!W.block[i]) W.debris[i] = 1; });
  W.changed(bx0, by0, bx1, by1); game.fx.glassBreak(bx0, by0, bx1, by1);
  game.audio.foley('glass_break', (bx0 + bx1) / 2, (by0 + by1) / 2, 1.2); game.noise((bx0 + bx1) / 2, (by0 + by1) / 2, 28, 'glass', null);
};
// ---------------------------------------------------------------- botín: cuerpos y objetos en el suelo
const PILE_TEX = {};
function pileSprite(x, y) {
  if (!PILE_TEX.t) { const c = document.createElement('canvas'); c.width = c.height = 48; const k = c.getContext('2d'); k.fillStyle = 'rgba(0,0,0,0.35)'; k.beginPath(); k.ellipse(25, 27, 18, 12, 0, 0, 7); k.fill(); k.fillStyle = '#5d5640'; k.beginPath(); k.ellipse(24, 24, 15, 10, 0.3, 0, 7); k.fill(); k.fillStyle = '#4a4434'; k.fillRect(14, 18, 18, 6); k.fillStyle = '#2a2a28'; k.fillRect(20, 26, 16, 5); PILE_TEX.t = PX.Texture.from(c); }
  const s = new PX.Sprite(PILE_TEX.t); s.anchor.set(0.5); s.scale.set(0.9 / 48); s.position.set(x, y); s.rotation = Math.random() * 6; game.renderer.lowProps.addChild(s); return s;
}
game.lootDrop = (x, y, it) => {
  let P = game.piles.find((p) => Math.hypot(p.x - x, p.y - y) < 1.2);
  if (!P || !P.grid.add(it)) { P = { x, y, title: 'Suelo', grid: new Grid(8, 8, 'Suelo'), spr: pileSprite(x, y) }; game.piles.push(P); P.grid.add(it); }
  game.audio?.foley('gear', x, y, 0.5); return P;
};
game.lootPileAt = (x, y) => game.piles.find((p) => Math.hypot(p.x - x, p.y - y) < 1.4 && p.grid.items.length) || null;
function nearLoot() {
  const pa = game.player.a; let best = null, bd = 1.7;
  for (const a of game.actors) { if (a === pa || a.alive || (a.remote && a.team === 0)) continue; const d = Math.hypot(a.x - pa.x, a.y - pa.y); if (d < bd) { bd = d; best = a; } }
  if (best) { if (!best.lootGrid) { best.lootGrid = best.inv ? invToGrid(best.inv) : lootOf(best); } const m = game.squad.find((q) => q.a === best); return { title: m ? 'Equipo de ' + m.name : 'Cuerpo · miliciano', grid: best.lootGrid }; }
  return game.lootPileAt(pa.x, pa.y);
}
// el equipo de un compañero caído pasa a una sola rejilla grande para registrarlo
function invToGrid(inv) { const g = new Grid(10, 10, 'Equipo'); for (const k in inv.slots) if (inv.slots[k] && k !== 'helmet' && k !== 'armor') { const it = inv.slots[k]; it.rot = false; g.add(it); } for (const gr of [inv.rig, inv.pockets]) for (const it of gr.items.slice()) { gr.remove(it); g.add(it); } return g; }
function onDeath(a, killer) {
  if (a._vis || a.rig.root.alpha > 0.5) a._seenDead = true;
  if (a === game.player.a) { a.deathT = game.time; if (!game.net) { setTimeout(() => endGame(false), 3200); return; } game.hud.toast('Has caído. Sigues la operación con tus compañeros.'); checkEnd(); return; }
  if (a.human) { game.hud.toast(`${game.net.nameOf(a)} ha caído`); const alive = game.squad.filter((q) => q.a.alive); if (alive.length) alive[0].callout(`¡${game.net.nameOf(a)} ha caído!`, 'man_down'); checkEnd(); return; }
  if (a.team === 0) { const m = game.squad.find((q) => q.a === a); const alive = game.squad.filter((q) => q.a.alive); if (m && alive.length) alive[0].callout(`¡${m.name} ha caído!`, 'man_down'); if (killer && killer.team === 1) { const k = game.hostiles.find((h) => h.a === killer); if (k) game.later(rnd2(0.6, 1.4), () => k.say('taunt', 0.7)); } else if (m) game.hud.toast(`${m.name} ha caído`); return; }
  if (killer === game.player.a) game.player.kills++;
  // grito de muerte (no en impactos a la cabeza), compañero caído y confirmación de baja del equipo
  if (!(a.lastHit && a.lastHit.part === 'head') && Math.random() < 0.75) game.audio?.speak('qaliri', 'death', a.x, a.y, a.id % 8);
  { const near = game.hostiles.filter((h) => h.a.alive && h.a !== a && !h.a.downed && dist(h.a.x, h.a.y, a.x, a.y) < 18 && game.world.los(h.a.x, h.a.y, 1.5, a.x, a.y, 0.6)); const w = near[(Math.random() * near.length) | 0]; if (w) game.later(rnd2(0.4, 1.2), () => { if (w.a.alive) { w.voiceT = 0; w.say('man_down', 0.75); } }); }
  { const sm = game.squad.find((q) => q.a === killer); if (sm && Math.random() < 0.55) game.later(rnd2(0.5, 1.2), () => sm.a.alive && sm.callout(['¡Abatido!', 'Uno menos.', 'Lo tengo.'][(Math.random() * 3) | 0], 'target_down')); }
  for (const ai of game.hostiles) if (ai.a.alive && dist(ai.a.x, ai.a.y, a.x, a.y) < 22) { ai.morale -= 0.18; if (ai.state === 'idle' || ai.state === 'patrol') { ai.set('alert'); ai.alertGoal = { x: a.x, y: a.y }; } }
  if (game.hostiles.every((x) => !x.a.alive)) setTimeout(() => finish(true), 2600);
}
// en un invitado solo se anotan las bajas propias y el aviso de compañero caído
function onDeathClient(a, killer) {
  if (a._vis || a.rig.root.alpha > 0.5) a._seenDead = true; const me = game.player.a;
  if (a === me) { a.deathT = game.time; game.hud.toast('Has caído. Sigues la operación con tus compañeros.'); return; }
  if (a.team === 1 && killer === me) game.player.kills++;
  if (a.human) game.hud.toast(`${game.net.nameOf(a)} ha caído`);
}
// anfitrión: fin de la partida para todos
function finish(win, why) { if (game.ended) return; if (game.net) game.net.T.broadcast({ t: 'end', win, why: why || '' }); endGame(win, why); }
function checkEnd() {
  if (!game.net || !game.net.isHost || game.ended) return;
  if (game.humans.every((h) => !h.alive || h.gone)) { if (!game.endT) game.endT = setTimeout(() => finish(false, 'Han caído todos los operadores.'), 3200); }
}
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
let acc = 0, last = 0, lightT = 0, visT = 0;
// a quién sigue la cámara: tu operador; en red, si has caído, a un compañero en pie (unos segundos después)
function viewActor() {
  const me = game.player.a; if (!game.net || me.alive || game.time - (me.deathT ?? game.time) < 3) return me;
  const S = game.spec; if (S && S.alive && !S.gone) return S;
  const next = game.humans.find((h) => h !== me && h.alive && !h.gone) || game.squad.map((m) => m.a).find((a) => a.alive);
  if (next && next !== S) { game.spec = next; game.hud?.toast('Observas a ' + game.net.nameOf(next)); }
  return next || me;
}
function sunVis(x, y, z) {
  const s = game.env.sun, h = Math.hypot(s[0], s[1]), dx = s[0] / h, dy = s[1] / h, tE = s[2] / h, W = game.world;
  for (let t = 0.2; t < 16; t += 0.12) { const zz = z + t * tE; if (zz > 7.5) return 1; const i = W.idx(x + dx * t, y + dy * t); if (i < 0) return 1; const m = W.solidAt(i, zz); if (m && SMP[m].opq) return 0; }
  return 1;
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
function updateMark() {
  const M = game.mark; if (!M || (game.net && !game.net.isHost)) return;
  if (M.actor) { const a = M.actor; if (!a.alive) { game.mark = null; return; }
    const seen = a._vis || game.squad.some((m) => m.a.alive && m.tgt === a && m.visible); if (seen) { M.x = a.x; M.y = a.y; M.seen = game.time; } }
  if (game.time - M.seen > 30) game.mark = null;
}
function squadOrders() {
  if (inp.pressed('Mark')) placeMark();
  updateMark();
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
  issueOrder(type, wx, wy, P);
}
// ejecuta una orden al equipo IA (en el anfitrión) y, tras un momento, el jefe de equipo acusa recibo
const ORDER_ACK = { clear: 'Entramos a limpiarlo.', follow: '¡Recibido, te seguimos!', hold: 'Mantenemos posición.', move: 'Moviendo a la posición.', suppress: '¡Fuego de supresión!', regroup: '¡Reagrupando contigo!' };
function issueOrder(type, wx, wy, by) {
  const sq = game.squad.filter((m) => m.a.alive); if (!sq.length) return; const lead = sq.find((m) => !m.a.downed) || sq[0];
  const say = (txt, sit) => { game.later(0.75, () => lead.a.alive && lead.callout(txt, sit)); };
  for (const m of sq) m.command(type, wx, wy, by);
  if (type === 'roe') say(sq[0].roe === 'free' ? 'Fuego libre.' : 'Alto el fuego, solo si nos disparan.', sq[0].roe === 'free' ? 'roe_free' : 'roe_hold'); else say(ORDER_ACK[type] || '', type === 'clear' ? 'ack_move' : 'ack_' + type);
}
function step(dt) {
  game.time += dt; resetPathBudget();
  game.touch?.update();
  const R = game.renderer, [wx, wy] = R.toWorld(inp.sx, inp.sy); inp.wx = wx; inp.wy = wy;
  // táctil: la mira viene del joystick derecho (dirección y distancia) o del último toque en el escenario
  const TA = inp.touchAim, P0 = game.player.a; if (TA) { if (TA.abs) { inp.wx = TA.x; inp.wy = TA.y; } else { inp.wx = P0.x + Math.cos(TA.ang) * TA.dist; inp.wy = P0.y + Math.sin(TA.ang) * TA.dist; } const [sx, sy] = R.toScreen(inp.wx, inp.wy); inp.sx = sx; inp.sy = sy; }
  game.player.update(dt, inp);
  game.net?.update(dt);
  squadOrders();
  for (const ai of game.ai) ai.update(dt);
  for (const k in game.squads) game.squads[k].update(dt); game.fsq?.update(dt);
  for (let i = game.timers.length - 1; i >= 0; i--) if (game.time >= game.timers[i].t) { const T = game.timers[i]; game.timers.splice(i, 1); T.f(); }
  game.ballistics.update(dt); game.explosives.update(dt); game.doors.update(dt); game.flashT = Math.max(0, (game.flashT || 0) - dt);
  for (const M of game.emplacements) M.update(dt);
  for (const a of game.actors) { a.litT = Math.max(0, a.litT - dt); a.hitDirT = Math.max(0, a.hitDirT - dt); }
  inp.press.clear();
}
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
  // visibilidad de hostiles desde los ojos del operador
  visT -= rt; if (visT <= 0) { visT = 0.05; for (const ai of game.hostiles) { const a = ai.a; const v = pa.alive && dist(a.x, a.y, pa.x, pa.y) < 62 && (W.los(pa.lx, pa.ly, pa.eyeZ, a.lx, a.ly, a.height - 0.15) || W.los(pa.lx, pa.ly, pa.eyeZ, a.x, a.y, Math.max(0.3, a.torsoZ))); a._vis = v; if (v && !a.alive) a._seenDead = true; } }
  for (const ai of game.hostiles) { const a = ai.a; const tgt = a._vis || (!a.alive && a._seenDead) ? 1 : 0; a.rig.root.alpha += (tgt - a.rig.root.alpha) * Math.min(1, rt * 9); a.rig.root.visible = a.rig.root.alpha > 0.02; }
  // luz sobre el operador (para la percepción de la IA) y sombras de personajes
  lightT -= rt; if (lightT <= 0) { lightT = 0.22; me.indoor = W.indoor(me.x, me.y); me.sunlit = game.night ? 0 : me.indoor ? 0 : sunVis(me.x, me.y, 1.2);
    let ll = 0; if (game.night) for (const L of game.lights) { const d = dist(L.x, L.y, me.x, me.y); if (d < L.r) ll += (1 - d / L.r) ** 2 * L.int * 0.8; } me.lampLight = ll;
    for (const a of game.actors) if (a !== me && Math.random() < 0.3) { a.sunlit = game.night ? 0 : sunVis(a.x, a.y, 1.0); a.indoor = W.indoor(a.x, a.y); { let l2 = 0; if (game.night) for (const L of game.lights) { const d = dist(L.x, L.y, a.x, a.y); if (d < L.r) l2 += (1 - d / L.r) ** 2 * L.int * 0.8; } a.lampLight = l2; } } }
  // efectos y personajes
  game.fx.update(rt, game.time);
  for (const a of game.actors) a.render(rt, alpha);
  for (const M of game.emplacements) M.render();
  game.explosives.render();
  // trazadoras
  const tr = R.tracers; tr.clear();
  for (const b of game.ballistics.list) { const L = b.tracer ? 3.2 : 1.1; tr.lineStyle(b.tracer ? 0.05 : 0.018, b.tracer ? 0xff7a3a : 0xffe2b0, b.tracer ? 0.95 : 0.35); tr.moveTo(b.x - b.dx * L, b.y - b.dy * L); tr.lineTo(b.x, b.y); if (b.tracer) game.fx.light(b.x, b.y, 1.2, 3, [1, 0.45, 0.2], 1.2, 0.02, 1); }
  // luces del fotograma
  const lights = game.lights.concat(game.fx.lights);
  const torch = (a, int) => lights.push({ x: a.lx + Math.cos(a.aim) * 0.5, y: a.ly + Math.sin(a.aim) * 0.5, z: a.muzzleZ, r: 22, color: [1, 0.97, 0.9], int, spot: [Math.cos(a.aim), Math.sin(a.aim), 0.985, 0.9], prio: 4 });
  for (const h of game.humans) if (h.flashlight && h.alive && !h.gone) torch(h, game.night ? 2.4 : 1.3);
  const netClient = game.net && !game.net.isHost;
  for (const ai of game.hostiles) { const on = netClient ? ai.a.alive && ai.a._torchOn : ai.a.alive && ai.a.torch && ai.state !== 'idle' && ai.state !== 'patrol'; ai.a._torchOn = on; if (on && ai.a.rig.root.alpha > 0.05) torch(ai.a, 1.7); }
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
