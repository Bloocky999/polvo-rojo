// Arranque, menús, mandos y bucle de fotogramas. La partida en sí (mundo, reglas, IA, balística) está en sim/game.js y
// no depende de nada de aquí: este archivo le da pasos fijos de 60 Hz, la dibuja y la hace sonar.
import { nvg } from './ui/nvg.js';
import { GunFx } from './render/gunFx.js';
import { World } from './world/grid.js';
import { buildDistrict } from './world/district.js';
import { sectorName } from './world/procgen.js';
import { buildBarrio, OUT_W, OUT_H } from './world/outskirts.js';
import { terrBase } from './ui/tacmap.js';
import { Karzhan } from './world/karzhan.js';
import { team as kzTeam } from './war/crew.js';
import { preview as libPreview } from './war/lib.js';
import { LibUI } from './ui/libui.js';
import { Saves, openStore } from './core/saves.js';
import { Equip } from './ui/equip.js';
import { Settings } from './ui/settings.js';
import { Report, openReport } from './ui/report.js';
import { addRecord } from './ui/record.js';
import { ui, modal, seg as segEl, add, h, icon } from './ui/kit.js';
import { Theatre } from './ui/theatre.js';
import { Ops } from './war/ops.js';
import { CampaignUI } from './ui/campaign.js';
import { bringBack } from './war/return.js';
import { Pace } from './core/pace.js';
import { Renderer, preheat } from './render/renderer.js';
import { Scenery } from './render/scenery.js';
import { WorkerGen } from './worker/gen.js';
import { FX } from './render/fx.js';
import { Views } from './render/views.js';
import { SIGNAL, idleHands } from './sim/gestures.js';
import { MODES, JOBS, modeOf, missionOf } from './sim/jobs.js';
import { caseOf } from './sim/cases.js';
import { entries, pickEntry } from './world/entries.js';
import { Approach } from './render/approach.js';
import { Wires } from './ui/wires.js';
import { newGame, buildWorld, deploy, stepWorld, issueOrder, checkEnd, clearRoute, MAP_W, MAP_H, sight, hidden } from './sim/game.js';
import { prepare } from './audio/ahead.js';
import { AudioEngine } from './audio/engine.js';
import { ENV } from './world/env.js';
import { envAt, H0 } from './sim/clock.js';
import { Eye } from './render/eye.js';
import { setVet, gain, rankIx, rankOf } from './sim/vet.js';
import { ZeusUI } from './ui/zeus.js';
import { OrderMenu } from './ui/orders.js';
import { HUD } from './ui/hud.js';
import { squadRoles, ROLES, SQUAD_MAX } from './sim/items.js';
import { dogLook } from './sim/dog.js';
import { InventoryUI } from './ui/inventory.js';
import { MedicalUI } from './ui/medical.js';
import { Menu, sayVoice } from './ui/menu.js';
import { hookUi, bindVol } from './audio/uiSound.js';
import { TouchControls, touchCapable } from './ui/touch.js';
import { warm } from './render/skins.js';
import { wardrobe } from './sim/kit.js';
import { arena } from './core/arena.js';
import { Mesa, raidReport } from './ui/mesa.js';
import { DoorWheel } from './ui/doorwheel.js';
import { CmdMenu } from './ui/ronmenu.js';
import { DoorFx } from './render/doorFx.js';
import { StairsView } from './render/stairsView.js';
import { Lobby } from './net/lobby.js';
import { Friends } from './ui/friends.js';
import { NetGame } from './net/net.js';
import { clamp, lerp, store } from './core/util.js';
const PX = window.PIXI, $ = (id) => document.getElementById(id);
const DT = 1 / 60, TERR_SIZE = 1024;

// ---------------------------------------------------------------- entrada
// mapa: una pulsación, un cambio. Con M mantenida el teclado repite la tecla, y algunos sistemas lo hacen soltándola y pulsándola
let mHeld = false, mUp = -1e9;
const GAME_KEYS = new Set(['KeyO', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyE', 'KeyF', 'KeyH', 'KeyV', 'KeyC', 'KeyM', 'KeyZ', 'KeyX', 'KeyG', 'KeyQ', 'KeyB', 'KeyT', 'KeyN', 'KeyL', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit1', 'Digit2', 'Digit3', 'KeyY', 'KeyI', 'KeyJ', 'KeyK', 'KeyU', 'KeyP', 'Digit8', 'Digit9', 'Backquote', 'IntlBackslash', 'ShiftLeft', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'Space', 'Tab']);
const inp = { keys: new Set(), press: new Set(), mouseL: false, mouseR: false, sx: innerWidth / 2, sy: innerHeight / 2, wx: 0, wy: 0, held(k) { return this.keys.has(k); }, pressed(k) { return this.press.has(k); } };
const zeus = new ZeusUI(inp); // se engancha a la partida al empezar
const uiOpen = () => (game.invUI && game.invUI.open) || (game.medUI && game.medUI.open) || game.wires.open;
// mapa abierto: el ratón es del mapa; se puede seguir andando, pero no se apunta ni se dispara
function openMap(v) { game.orderMenu?.hide(); game.mapOpen = v; inp.mouseL = inp.mouseR = false; game.hud.showMap(v); }
function closeUI() { game.orderMenu?.hide(); game.wires.hide(); game.invUI?.open && game.invUI.hide(); game.medUI?.open && game.medUI.hide(); inp.locked = false; document.body.classList.toggle('playing', game.running && !game.paused); }
addEventListener('keydown', (e) => {
  if (GAME_KEYS.has(e.code) && game.running && !(e.target.matches && e.target.matches('input:not([type=range]):not([type=checkbox]),textarea'))) e.preventDefault(); if (zeus.on && game.running && !game.menuOpen && !game.paused) return; // el teclado es de Zeus (ui/zeus.js)
  // con un menú abierto (inventario o médico) el juego sigue en tiempo real, pero el operador no se mueve
  if (game.running && !game.ended && !game.paused && !e.repeat) {
    if (game.menuOpen) { if (e.code === 'Escape') togglePause(false); return; }
    const pa = game.player?.a;
    if ((e.code === 'Tab' || e.code === 'KeyI' || e.code === 'KeyH') && pa && !pa.inv) return; // dentro de un miliciano no hay mochila que abrir
    if ((e.code === 'Tab' || e.code === 'KeyI') && pa?.alive) { e.preventDefault(); if (game.invUI.open) closeUI(); else { closeUI(); game.invUI.show(game.loot.near(game.player.a)); inp.locked = true; document.body.classList.remove('playing'); inp.keys.clear(); inp.mouseL = inp.mouseR = false; } return; }
    if (e.code === 'KeyH' && pa?.alive) { if (game.medUI.open) closeUI(); else { closeUI(); game.medUI.show(); inp.locked = true; document.body.classList.remove('playing'); inp.keys.clear(); inp.mouseL = inp.mouseR = false; } return; }
    if (e.code === 'KeyP' && pa && game.warView && game.warView.lib) { e.preventDefault(); if (game.mapOpen) openMap(false); else game.openLib(); return; }
    if (e.code === 'Escape' && uiOpen()) { closeUI(); return; }
    if (e.code === 'Escape' && game.mapOpen) { openMap(false); return; }
  }
  // fuera de la partida, o escribiendo en un campo, las teclas no son órdenes: antes quedaban en la cola y se ejecutaban al aparecer
  // (el nombre de una campaña con una «n» mandaba al equipo abrir fuego de supresión)
  if (inp.locked || !game.running || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return;
  if (!e.repeat) inp.press.add(e.code); inp.keys.add(e.code); if (e.code === 'Escape' && !e.repeat) togglePause(); if (e.code === 'KeyM' && !e.repeat && !mHeld && e.timeStamp - mUp > 70 && game.running) openMap(!game.mapOpen); if (e.code === 'KeyM') mHeld = true; });
addEventListener('keyup', (e) => { inp.keys.delete(e.code); if (e.code === 'KeyM') { mHeld = false; mUp = e.timeStamp; } if ((e.code === 'AltLeft' || e.code === 'AltRight') && game.running) e.preventDefault(); });

// ---- protección contra cierres accidentales (Ctrl = agacharse, así que Ctrl+W/S/R/T/N/Q/D salen solos al moverse)
// 1) bloqueamos los atajos del navegador que la página puede interceptar (Firefox respeta casi todos);
// 2) en pantalla completa pedimos el bloqueo de teclado (Chrome/Edge): ahí Ctrl+W llega al juego y no cierra nada;
// 3) fuera de pantalla completa el navegador no deja anular Ctrl+W: pedimos confirmación antes de salir de la página.
// (abajo, LOCKED). Solo se anula la acción del navegador: la tecla sigue llegando al juego, p. ej. W con Ctrl pulsado para moverse agachado
// zoom de la página (Ctrl + rueda, Ctrl + / − / 0, pellizco en el trackpad): desactivado; la rueda es el zoom del juego
addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }, { passive: false, capture: true });
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && /^(Equal|Minus|Digit0|NumpadAdd|NumpadSubtract|Numpad0)$/.test(e.code)) e.preventDefault(); }, { capture: true });
for (const t of ['gesturestart', 'gesturechange']) addEventListener(t, (e) => e.preventDefault(), { passive: false });
addEventListener('beforeunload', (e) => { if (game.running && !game.ended && !game.leaving) { e.preventDefault(); e.returnValue = ''; return ''; } });
function leave() { game.leaving = true; location.reload(); }
// Del sistema, durante la partida pasan Alt+Tab y la tecla de Windows, sola o con otra. En pantalla completa, Chrome y Edge retienen las teclas de
// esta lista (y, con Ctrl, el menú de inicio y el administrador de tareas). Alt y Windows se quedan fuera a propósito: si se retienen, el sistema no
// las ve. Con Windows pulsada se sueltan también las demás, para que valgan sus combinaciones (Windows+D, Windows+Mayús+S…), y se retienen al volver.
// Lo demás que se hace con Alt (Alt+F4, Alt+Espacio, Alt+flechas) lo anula el juego. Ctrl+Alt+Supr y Windows+L no los puede retener ninguna web
const LOCKED = ['ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'Escape', 'Tab', 'Space', 'Enter', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ContextMenu', 'CapsLock', 'Backquote', 'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Backslash', 'Semicolon', 'Quote', 'Comma', 'Period', 'Slash', 'IntlBackslash', 'BrowserBack', 'BrowserForward', 'BrowserRefresh', 'BrowserHome', 'BrowserSearch', ...Array.from({ length: 26 }, (_, i) => 'Key' + String.fromCharCode(65 + i)), ...Array.from({ length: 10 }, (_, i) => 'Digit' + i), ...Array.from({ length: 10 }, (_, i) => 'Numpad' + i), ...Array.from({ length: 24 }, (_, i) => 'F' + (i + 1))];
const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') && !/^(range|checkbox)$/.test(e.target.type || '');
addEventListener('keydown', (e) => { if (!game.running || game.ended || (e.altKey && e.code === 'Tab')) return; if (/^Meta/.test(e.code) || e.metaKey) { try { navigator.keyboard?.unlock(); } catch (q) {} if (!zeus.on) e.stopPropagation(); return; } if (e.altKey || /^(F\d+|ContextMenu|Browser\w+)$/.test(e.code) || (e.ctrlKey && !(typing(e) && /^Key[ACVXZ]$/.test(e.code)))) e.preventDefault(); }, { capture: true });
const holdKeys = async () => { try { if (document.fullscreenElement && navigator.keyboard && navigator.keyboard.lock) await navigator.keyboard.lock(LOCKED); } catch (e) { console.warn('Bloqueo de teclado no disponible:', e.message); } };
addEventListener('keyup', (e) => { if (/^Meta/.test(e.code) && game.running) holdKeys(); }); addEventListener('focus', () => { if (game.running) holdKeys(); });
async function enterLock() {
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { console.warn('Pantalla completa no disponible:', e.message); }
  try { if (touchCapable() && screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) { /* algunos navegadores no permiten fijar la orientación */ }
  await holdKeys();
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { try { navigator.keyboard?.unlock(); } catch (e) {} if (game.running && !game.ended && !game.paused) togglePause(true); } });
addEventListener('blur', () => { mHeld = false; inp.keys.clear(); inp.mouseL = inp.mouseR = false; });
addEventListener('mousemove', (e) => { if (game.mapOpen && game.running) return; inp.sx = e.clientX; inp.sy = e.clientY; });
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') inp.touchAim = null; });
addEventListener('mousedown', (e) => { game.audio?.resume(); if (inp.locked || (game.mapOpen && game.running)) return; if (e.button === 0) inp.mouseL = true; if (e.button === 2) inp.mouseR = true; if (e.button === 1) { e.preventDefault(); inp.press.add('Mark'); } });
addEventListener('mouseup', (e) => { if (e.button === 0) inp.mouseL = false; if (e.button === 2) inp.mouseR = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
// agachado se lleva Ctrl pulsado, y corriendo Mayús, que convierte la rueda en desplazamiento de lado: el zoom vale igual
// lo que se puede alejar y acercar la cámara con la rueda. Dentro de un edificio, de cerca
const zooms = (g) => (g.case ? [0.95, 3.4] : [g.terr ? 0.34 : 0.42, 1.75]);
addEventListener('wheel', (e) => { const d = e.deltaY || e.deltaX; if (d && game.running && !inp.locked && !game.mapOpen && (!e.ctrlKey || inp.held('ControlLeft') || inp.held('ControlRight'))) game.zoomT = clamp((game.zoomT || 1) * (d > 0 ? 0.9 : 1.11), ...zooms(game)); }, { passive: true });

// ---------------------------------------------------------------- opciones y menús
const opts = { diff: store.get('diff', 'veterano'), time: store.get('time', 'dusk'), q: store.get('q', touchCapable() ? 'baja' : 'alta'), vol: store.get('vol', { master: 0.85, sfx: 1, amb: 0.8 }), fps: store.get('fps', false), lim: [0, 30, 60, 120].includes(store.get('lim', 0)) ? store.get('lim', 0) : 0, role: store.get('role', 'rifle'), squad: store.get('squad', null) };
opts.nvg = store.get('nvg', 'green'); opts.ammo = store.get('ammo', {}); if (!opts.ammo || typeof opts.ammo !== 'object') opts.ammo = {};
if (!ROLES[opts.role] || opts.role === 'leader') opts.role = 'rifle'; opts.dog = dogLook(store.get('dog', { b: 0, c: 0, n: 'Rex' })); if (!Array.isArray(opts.squad) || !opts.squad.length || opts.squad.length >= SQUAD_MAX || opts.squad.some((r) => !ROLES[r])) opts.squad = squadRoles(opts.role);
function seg(id, key, cb) { const el = $(id); for (const b of el.querySelectorAll('button')) { b.classList.toggle('on', b.dataset.v === opts[key]); b.onclick = () => { opts[key] = b.dataset.v; store.set(key, opts[key]); for (const c of el.querySelectorAll('button')) c.classList.toggle('on', c === b); cb && cb(opts[key]); }; } }
// mapa: generado (nueva semilla en cada partida, salvo que se pida repetir) o el sector Bravo
// Bravo y Territorio están archivados: siguen en el código y se juegan igual, pero solo salen en la lista si se piden en Ajustes, Interfaz
opts.arch = store.get('arch', false); const looseMap = (v) => (v === 'karz' || v === 'proc' || (opts.arch && ['terr', 'bravo'].includes(v)) ? v : 'proc');
opts.map = looseMap(store.get('map', 'proc')); opts.mode = modeOf(store.get('mode', 'rescate')); opts.ent = store.get('ent', 'helo'); opts.seedLock = store.get('seedLock', false); opts.seed = store.get('seed', 0) >>> 0;
if (!opts.seed || (!opts.seedLock && opts.seed === store.get('seedUsed', -1) >>> 0)) { opts.seed = (Math.random() * 1e9) >>> 0 || 1; store.set('seed', opts.seed); }
bindVol(() => opts.vol); hookUi((e) => !e.closest('[data-mute]') && !!e.closest('#scrStart,#scrPause,#scrEnd,.modal'));
for (const [k, q] of Object.entries(MODES)) if (!q.op) $('optMode').append(h('button', { type: 'button', data: { v: k, tip: q.s } }, icon(q.i), h('span', q.n))); $('optMap').hidden = !opts.arch;
const menu = new Menu(opts); seg('optTime', 'time', () => { menu.summary(); lobby?.roleChanged(); }); seg('optDiff', 'diff', () => { if (opts.map === 'terr') mapPreview(); menu.summary(); }); seg('optMap', 'map', () => { mapPreview(); lobby?.roleChanged(); }); seg('optMode', 'mode', () => { mapPreview(); lobby?.roleChanged(); });
const pace = (window.__pace = new Pace()); pace.lim = opts.lim;
const setOpts = { opts, limit: (v) => { pace.lim = v; }, volumes: (v) => game.audio?.setVolumes(v), quality: (v) => game.renderer?.setQuality(v), fps: (v) => { game.showFps = v; }, voice: sayVoice, arch: (v) => { opts.arch = v; store.set('arch', v); $('optMap').hidden = !v; if (!v && opts.map !== looseMap(opts.map)) $('optMap').querySelector('[data-v=proc]').click(); } }; new Settings($('setBox'), Object.assign({ main: 1 }, setOpts)); new Settings($('setBox2'), setOpts);
$('resume').onclick = () => { if (game.fsWanted) enterLock(); togglePause(false); }; $('again').onclick = () => toMenu();
// reiniciar y abandonar salen de la partida: se pregunta antes, porque lo que no se haya guardado se pierde
$('restart').onclick = async () => { if (await modal('Reiniciar', 'Empiezas otra vez en el mismo mapa, a la misma hora y con el mismo equipo. Lo que llevas de partida se pierde.', [[1, 'Reiniciar'], [0, 'Seguir jugando']])) { again(); } };
$('pzRep').onclick = () => openReport(game);
$('quit').onclick = async () => { const N = game.net; if (game.lib && !N) { if (await modal('Dejarlo por hoy', 'La Reconquista queda guardada. Antes de volver al menú verás el parte de la jornada.', [[1, 'Ver el parte y salir'], [0, 'Seguir jugando']])) { game.lib.save?.(); togglePause(false); endGame(true, 'jornada'); } return; } if (await modal('Abandonar la operación', N ? (N.isHost ? 'Eres el anfitrión: la partida termina para todos y volvéis juntos a la sala.' : 'Sales de la partida y de la sala; los demás siguen.') : menu.camp ? 'La campaña quedará como estaba justo después de salir: la operación no cuenta como hecha.' : 'Se pierde lo que llevas de partida.', [[1, 'Abandonar', 'bad'], [0, 'Seguir jugando']])) {
  if (N && N.isHost) { const why = 'El anfitrión ha terminado la partida.'; game.lib?.save?.(); N.send({ t: 'end', win: false, why }); togglePause(false); endGame(false, why); return; } if (N) lobby.leave(); toMenu(); } };
const prog = (p, t) => { $('mProgBox').hidden = false; $('prog').style.width = Math.round(p * 100) + '%'; $('loadTxt').textContent = t; const m = window.__mesa; if (m && m.on) { m.load(p, t); game.net?.carga?.(p); } };
// deja que se pinte lo que se acaba de escribir antes de seguir con lo pesado (con la ventana tapada no se pinta nada: no se espera)
const tick = (n = 1) => new Promise((ok) => { let d = 0; const f = () => { if (!d) { d = 1; ok(); } }, q = (k) => requestAnimationFrame(() => (k > 1 ? q(k - 1) : setTimeout(f, 0))); q(n); setTimeout(f, document.hidden ? 0 : 150 * n); });

const game = newGame({ showFps: opts.fps });
{ const H0 = {}; for (const k in game.events.h) H0[k] = game.events.h[k].length; game.h0 = H0; } window.__game = game; game.wires = new Wires(game);
// desactivar un artefacto: se abre de cerca y, cortado el cable, se avisa a quien lleva la misión
game.puzzle = (q) => { closeUI(); const a = game.player.a; lockUI(); idleHands(a) && a.startAct?.('disarm', 60, { soft: 1 }); game.wires.show(q, (ok) => { closeUI(); if (a.act && a.act.type === 'disarm') a.act = null; const id = q.id + (ok ? '' : '!'); if (game.net && !game.net.isHost) game.net.toHost({ t: 'opact', id, by: a.id }); else game.mission?.act(id, a); }); };

// planificación de la operación (mapa «Territorio»)
const theatre = (window.__theatre = new Theatre(TERR_SIZE)); menu.map = theatre.pl.map; menu.onSlot = (v) => { theatre.pl.free = v === 'camp'; }; theatre.pl.onSelect = (q) => campUI.show(q); let planT = 0; theatre.onChange = () => { menu.summary?.(); clearTimeout(planT); planT = setTimeout(() => lobby?.roleChanged(), 250); };
// campaña: usa la misma planificación, con la guerra guardada en lugar de una nueva
const campUI = (window.__camp = new CampaignUI({ opts, theatre, size: TERR_SIZE, change: () => { menu.summary?.(); updateGo(lobby); lobby?.roleChanged(); } }));
// plano del mapa en el menú (se genera aparte, sin tocar la partida)
let mapT = 0;
// Reconquista de Karzhán: una sola partida guardada, que lleva el anfitrión. Se guarda sola cada minuto y tras cada cosa importante
const KZ = window.__kz = { T: null, st: null, on: false, sv: null, get terr() { return this.T || (this.T = new Karzhan()); }, async open() { if (!this.sv) { this.sv = new Saves(await openStore(), 1); try { const r = await this.sv.load('karzhan'); this.st = r.data; this.on = true; } catch (e) { this.st = null; } } return this.st; }, async save(d) { try { await (this.sv || (await this.open(), this.sv)).save('karzhan', d, { at: Date.now(), name: 'Karzhán', own: Object.keys(d.own).length, txt: `${Object.keys(d.own).length} de 50 sectores, ${Math.round(d.t / 60)} min` }); this.st = d; } catch (e) { console.warn('No se ha podido guardar Karzhán:', e.message); game.hud?.toast('No se ha podido guardar la partida'); } }, get war() { return this.on && this.st ? JSON.parse(JSON.stringify(this.st)) : null; }, get start() { const S = this.on && this.st, f = S && (S.fobs.find((q) => q.id === S.at) || S.fobs[0]); return f ? { x: f.x + 3, y: f.y + 1, dir: 0, n: f.n } : null; } };
// abrir la partida guardada de Karzhán desde la portada o desde la lista de campañas
function openKarz() { KZ.on = true; if (menu.camp) { campUI.c && campUI.close(); menu.setCamp(false); } if (opts.map !== 'karz') { store.set('loose', opts.map); $('optMap').querySelector('[data-v=karz]').click(); } menu.view('ops'); }
function kzPreview() {
  theatre.off(); const T = KZ.terr, S = KZ.st, B = Object.assign({}, terrBase(T), { V: libPreview(T, KZ.on ? S : null) }); theatre.pl.lock = lobby?.state === 'client'; theatre.pl.setRegion(T, B, 'karz', { name: 'Karzhán', zones: '6 capitales, 17 pueblos, 9 fábricas y pozos, 9 bases y 9 torres de radio', guns: T.posts.length, brief: 'La milicia tiene una región de 12,8 × 12,8 km y la guerra se decide en seis capitales, de una en una. El enemigo aprende de cómo peleáis, los heridos tardan en volver y todo se maneja desde el mapa. Se guarda sola.' });
  if (lobby?.state !== 'client') { const D = $('depL'), own = S ? Object.keys(S.own).length : 0; D.prepend(add(document.createElement('div'), S ? segEl([['1', 'Continuar'], ['0', 'Empezar de nuevo']], KZ.on ? '1' : '0', (v) => { KZ.on = v === '1'; menu.summary(); B.V = libPreview(T, KZ.on ? S : null); theatre.pl.map && theatre.pl.map.paint(); }) : null, `<div class="pr1"><span>Partida guardada</span><b>${S ? `${own} de 50 sectores, ${Math.round(S.t / 60)} min` : 'ninguna'}</b></div>`)); campUI.rows().then((L) => { const n = L.filter((p) => !p.kz).length; if (n && opts.map === 'karz' && !menu.camp && !$('oldWars')) add($('depL'), h('button.lnk#oldWars', { type: 'button', onclick: () => menu.old() }, n === 1 ? 'Una guerra anterior guardada' : `${n} guerras anteriores guardadas`)); }); }
}
function mapPreview() {
  const isK = opts.map === 'karz', proc = opts.map !== 'bravo' && !isK, isT = opts.map === 'terr'; for (const b of $('optMap').querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === opts.map); $('optTime').parentNode.hidden = isK; $('rMode').hidden = opts.map !== 'proc'; for (const b of $('optMode').querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === opts.mode); $('mSeedIn').value = opts.seed; $('mSeedLock').checked = !!opts.seedLock; $('mSeedRow').hidden = $('mSeedLockRow').hidden = !proc; if (menu.camp && lobby?.state !== 'client') return; $('planSec').hidden = !isT; $('cityInfo').hidden = isT; menu.lit(); clearTimeout(mapT);
  mapT = setTimeout(() => {
    try {
      if (isK) { KZ.open().then(() => { if (opts.map === 'karz') { kzPreview(); menu.team(); menu.summary(); } }); }
      else if (isT) { if (lobby?.state === 'client') return; theatre.fresh(opts.seed, opts.diff); theatre.pl.lock = false; theatre.pl.render(); }
      else {
        const W = proc ? new World(OUT_W, OUT_H) : new World(MAP_W, MAP_H), D = proc ? buildBarrio(W, opts.seed) : buildDistrict(W); if (!D.name) D.name = 'Sector Bravo'; const J = proc ? MODES[opts.mode] : null, E = proc ? entries(W, D) : null, Z = (proc ? [...new Set(D.zones)].map((z) => z.toLowerCase()) : ['viviendas', 'mercado', 'tiendas', 'zona industrial', 'gasolinera', 'complejo', 'palmeral', 'wadi', 'depósito']).join(', ').replace(/^./, (c) => c.toUpperCase());
        theatre.off(); theatre.pl.lock = lobby?.state === 'client'; theatre.pl.setCity(W, D, (proc ? 'p' : 'b') + opts.seed, { name: D.name, zones: Z, guns: D.emplacements.length, goal: J && [], ents: E, ent: E && pickEntry(E, opts.ent).id, onEnt: (id) => { opts.ent = id; store.set('ent', id); lobby?.roleChanged(); }, brief: J ? J.brief : 'Una milicia armada controla el sector: viviendas con patio, la calle del mercado, la zona industrial y la gasolinera. Al sur, el cauce seco del wadi separa el barrio del depósito de combustible.' });
      }
    } catch (e) { console.error(e); $('cityInfo').textContent = 'No se pudo generar: ' + e.message; }
    menu.team(); menu.summary(); if (menu.cur === 'home') menu.home();
  }, 60);
}
$('mReroll').onclick = () => { opts.seed = (Math.random() * 1e9) >>> 0 || 1; store.set('seed', opts.seed); mapPreview(); lobby?.roleChanged(); };
$('mSeedIn').onchange = () => { const v = parseInt($('mSeedIn').value.replace(/\D/g, ''), 10); if (v > 0) { opts.seed = v >>> 0; store.set('seed', opts.seed); } mapPreview(); lobby?.roleChanged(); };
$('mSeedLock').onchange = () => { opts.seedLock = $('mSeedLock').checked; store.set('seedLock', opts.seedLock); };
// equipamiento, portada y comprobaciones: cada pantalla recibe de aquí lo que necesita
const equip = (menu.equip = new Equip({ opts, camp: () => (menu.camp && campUI.c) || null, changed: () => { menu.summary(); lobby?.roleChanged(); } })); equip.onRole = (k) => menu.setRole(k); equip.onCampKit = (m, inv) => campUI.kit(m, inv); equip.onCampRole = (k) => { const m = campUI.c && campUI.c.me; if (m) { campUI.role(m, k); equip.render(); } };
Object.assign(menu, { vets: () => (opts.map === 'karz' ? (KZ.on && KZ.st && KZ.st.vet) || {} : store.get('vets', {})), next: () => theatre.pl.op, name: () => ($('mpName').value || '').trim() || 'Operador', campaign: () => campUI.c, campName: () => campUI.c && campUI.c.name, myRole: () => { const m = menu.camp && campUI.c && campUI.c.me; return ROLES[m ? m.role : opts.role].name; }, listCamps: () => campUI.rows(), karz: () => openKarz(), toLoose: () => { if (opts.map === 'karz') { const v = store.get('loose', 'proc'); $('optMap').querySelector(`[data-v=${['terr', 'proc', 'bravo'].includes(looseMap(v)) ? looseMap(v) : 'proc'}]`).click(); } }, crew: () => { const S = opts.map === 'karz' && !menu.camp && KZ.on && KZ.st, V = (S && S.vet) || {}; return S && S.crew ? S.crew.L.slice().sort((a, b) => b.t - a.t).map((m) => Object.assign({ xp: V[m.n] || 0 }, m)) : null; }, openCamp: async (id) => { if (await campUI.load(id)) { menu.setCamp(true); menu.view('camp'); } else menu.go('camp'); }, plan: () => { const o = theatre.pl.op; return o ? o.name : theatre.pl.city ? theatre.pl.city.name : ''; } });
campUI.karz = () => openKarz(); campUI.mount = () => { if (menu.cur === 'camp') menu.view('camp'); }; campUI.goOps = () => menu.view('ops'); document.querySelector('.dockCtx').onclick = () => menu.go('ops'); campUI.repad = () => { if (menu.cur === 'camp') menu.map.paint(); }; $('pzZeus').onclick = () => { togglePause(false); if (!zeus.on) zeus.open(); }; $('pzSet').onclick = () => { const v = $('setBox2').hidden; $('setBox2').hidden = !v; $('pzSet').classList.toggle('on', v); };
menu.checks = () => {
  const c = menu.camp && campUI.c, pl = theatre.pl, o = pl.op, S = pl.sel, inv = equip.inv(), kg = inv.weight(), L = []; if (menu.camp) { const no = campUI.can(); L.push(['Campaña', no || campUI.c.name, no ? 'no' : '']); } L.push(['Operación', o ? o.name : pl.city ? MODES[opts.mode].n : 'Sin elegir', o || pl.city ? '' : 'no']);
  if (o) { const n = (id) => (o.ins.concat(o.ext).find((p) => p.id === id) || {}).n || '—'; L.push(['Entrada', n(S.ins)], ['Extracción', n(S.ext)], ['Vehículos', S.veh && S.veh.length ? String(S.veh.length) : 'A pie', S.veh && S.veh.length ? '' : 'wa']); if (o.main.some((q) => q.k === 'demo')) L.push(['Cargas de demolición', 'Incluidas']); if (S.sup && !S.rv) L.push(['Apoyo', 'Falta el punto de reunión', 'wa']); }
  const w = inv.slots.primary && inv.slots.primary.gun.w, mg = w ? (w.tube ? inv.shellCount('12g') : inv.mags(w.magType).length) : 0, m = inv.meds(); if (opts.role === 'k9' && !menu.camp) L.push(['Perro', opts.dog.n]); else L.push(['Munición de recambio', `${mg} ${w && w.tube ? 'cartuchos' : 'cargadores'}`, mg < 2 ? 'wa' : ''], ['Material médico', `${Object.values(m).reduce((q, x) => q + x.n, 0)} usos`, m.bandage || m.ifak ? '' : 'wa'], ['Peso', `${kg.toFixed(1).replace('.', ',')} kg`, kg > 40 ? 'wa' : '']);
  if (c && c.ready.length) { const { L: A, rest } = campUI.crew([{ name: '', role: 'rifle' }]), Q = [...A, ...rest].filter(Boolean); L.push(['Equipo', `${Q.length} de ${c.team.filter((m) => m.st !== 'baja').length}`, Q.length < 4 ? 'wa' : '']); $('depCrew').innerHTML = `<div class="pr1"><span>Salen</span><b>${Q.map((q) => q.name).join(', ')}</b></div>`; }
  if (lobby?.state === 'host') { const P = lobby.players, k = P.filter((p) => p.rdy).length; L.push(['Jugadores listos', `${k} de ${P.length}`, k < P.length ? 'wa' : '']); } return L;
};
requestAnimationFrame(() => { const again = store.get('again', null), back = store.get('campOpen', ''); store.set('again', null); if (again && again.map && !back) { opts.map = again.map; opts.seed = again.seed >>> 0 || opts.seed; } menu.start(); if (back) menu.setCamp(true); else mapPreview(); menu.view(back ? 'camp' : again ? 'dep' : menu.cur); });

// ---- multijugador: sala de espera en la pestaña «Multijugador»
const lobby = new Lobby(opts, (cfg, T) => startNet(cfg, T), updateGo); lobby.myKit = () => { const c = equip.char(opts.role); return c ? { char: c, gun: equip.own().slots.primary.def.gun } : null; }; lobby.plan = () => (menu.camp || opts.map === 'terr' ? theatre.war && theatre.share() : null); lobby.mapAt = () => (menu.camp ? 'terr' : opts.map); lobby.startAt = () => (menu.camp || opts.map === 'terr' ? theatre.start : opts.map === 'karz' ? KZ.start : null);
const friends = (menu.friends = new Friends({ lobby, menu, game, what: () => (menu.camp ? 'Campaña' : opts.map === 'karz' ? 'Karzhán' : menu.plan() || 'Partida suelta') }));
lobby.mates = (n) => (opts.map === 'karz' && !menu.camp ? kzTeam(KZ.war, n) : undefined);
lobby.equip = async (roster) => { if (!menu.camp || caseOf(opts.mode)) return null; const no = campUI.can(); if (no) throw new Error(no.toLowerCase()); const P = theatre.deploy(), d = await campUI.depart(P, roster); lobby.held = P; return { roster: d.roster, seed: campUI.c.seed, time: d.night ? 'night' : 'dusk', camp: { n: d.n, crew: d.crew, clock: d.clock, name: campUI.c.name } }; };
menu.campText = () => (campUI.c ? (campUI.can() || (() => { const { L, rest } = campUI.crew([{ name: '', role: 'rifle' }]), o = theatre.pl.op; return `${o ? o.name + '. ' : ''}Sales con ${rest.map((m) => m.name).join(', ').replace(/, ([^,]*)$/, ' y $1') || 'nadie más'}${L[0] && !L[0].me ? `, llevando a ${L[0].name}` : ''}, ${campUI.c.night ? 'de noche' : 'de día'}.`; })()) : 'Elige una de las guerras guardadas.');
menu.onCamp = (v) => { if (v) { $('planSec').hidden = !campUI.c; $('cityInfo').hidden = true; if (!campUI.c) $('opList').innerHTML = $('plan').innerHTML = $('depL').innerHTML = ''; campUI.open().then(() => { if (menu.camp && campUI.c && !theatre.isCamp) campUI.use(true); updateGo(lobby); }); } else { if (theatre.isCamp) theatre.off(); mapPreview(); } updateGo(lobby); };
menu.onRole = () => lobby.roleChanged();
// el invitado ve el mapa que ha elegido el anfitrión
lobby.onHost = (m) => { setTimeout(() => mesa.sync(m), 0); if (caseOf(m.mode)) { opts.map = 'proc'; opts.mode = m.mode; opts.ent = String(m.ent || ''); opts.seed = m.seed >>> 0; if (m.diff) opts.diff = m.diff; menu.summary(); return; } const mp = ['bravo', 'terr', 'karz'].includes(m.map) ? m.map : 'proc', sd = m.seed >>> 0, md = modeOf(m.mode, 'limpiar'), en = String(m.ent || 'helo'); if (mp !== opts.map || sd !== opts.seed || md !== opts.mode || en !== opts.ent || (mp !== 'terr' && !theatre.pl.city)) { opts.map = mp; opts.seed = sd; opts.mode = md; opts.ent = en; mapPreview(); } if (m.plan && mp === 'terr') { theatre.show(m.plan); } }; $('mpName').addEventListener('change', () => { lobby.nameChanged(); menu.summary(); menu.friends.S.touch(); });
function updateGo(L) {
  const b = $('go'); document.body.classList.toggle('mpClient', L.state === 'client'); menu.lobbyState = L.state; menu.setRoomOpen(L.state !== 'idle'); window.__mesa?.crew(); menu.summary(); menu.friends?.changed(); if (game.booting) return;
  if (menu.camp && L.state !== 'client') { const no = campUI.can(); if (no) { b.disabled = true; b.textContent = campUI.c ? 'No se puede salir' : 'Sin campaña'; return; } }
  if (L.state === 'host') { b.disabled = false; b.textContent = `Desplegar con ${L.players.length} jugador${L.players.length > 1 ? 'es' : ''}`; }
  else if (L.state === 'client') { b.disabled = true; b.textContent = 'Esperando al anfitrión…'; }
  else { b.disabled = false; b.textContent = 'Desplegar'; }
}
menu.onMode = () => updateGo(lobby);
// operaciones de unidad: su mesa. Al cerrarla sin haber entrado se vuelve a la misión suelta de antes
let loose9 = caseOf(opts.mode) ? 'rescate' : opts.mode;
const mesa = (window.__mesa = new Mesa({ opts, lobby: () => lobby, go: () => despliega(), role: (k) => menu.setRole(k), change: () => { menu.summary(); lobby?.roleChanged(); }, net: (C) => menu.placeNet(C), volver: () => leave(), close: () => { if (lobby.state !== 'client' && caseOf(opts.mode)) { opts.mode = loose9; store.set('mode', loose9); mapPreview(); lobby?.roleChanged(); } } }));
menu.mesa = () => { if (menu.camp) menu.setCamp(false); if (!caseOf(opts.mode)) loose9 = opts.mode; if (lobby.state === 'client' && !caseOf(opts.mode)) return; mesa.show(caseOf(opts.mode)?.id); };
lobby.draw = () => (caseOf(opts.mode) ? mesa.dr : undefined); lobby.opGun = () => (caseOf(opts.mode) ? opts.opGun || undefined : undefined); { const q = store.get('opEquipo', []); opts.opTeam = Array.isArray(q) ? q.slice(0, 4) : []; } lobby.opTeam = () => (caseOf(opts.mode) && opts.opTeam.some(Boolean) ? opts.opTeam : undefined); if (caseOf(opts.mode)) { opts.mode = loose9; }
// mientras carga, la hoja de preparación se queda abierta
function lockMenu() { $('netBtn').disabled = true; menu.soc = false; $('invites').innerHTML = ''; if (['home', 'set', 'log', 'ars'].includes(menu.cur)) menu.view('dep'); menu.locked = true; document.body.classList.add('booting'); document.querySelectorAll('#mNav button, .logo').forEach((b) => (b.disabled = true)); }
// devuelve false si no se ha podido ni empezar: quien lo pida (la mesa de operaciones) lo dice, en vez de quedarse sin hacer nada
async function despliega() {
  if (game.booting || game.running) return false;
  if (lobby.state === 'host') return lobby.start();
  if (lobby.state === 'client') return false;
  if ($('optFs')?.checked !== false) { game.fsWanted = true; enterLock(); }
  $('go').disabled = true; $('go').textContent = 'Preparando…'; game.booting = true;
  try { lockMenu(); let cfg = null; if (menu.camp && !caseOf(opts.mode)) { const P = theatre.deploy(), d = await campUI.depart(P, [{ name: 'Tú', role: opts.role }]); lobby.held = P; cfg = { roster: d.roster, me: 0, time: d.night ? 'night' : 'dusk', map: 'terr', seed: campUI.c.seed, solo: 1, camp: { n: d.n, crew: d.crew, clock: d.clock, name: campUI.c.name } }; opts.time0 = opts.time; } await boot(cfg); } catch (e) { console.error(e); prog(1, 'Error: ' + e.message); $('go').disabled = false; $('go').textContent = 'Reintentar'; game.booting = false; }
}
$('go').onclick = () => despliega();
async function startNet(cfg, T) {
  // una partida en red se arranca una sola vez (un segundo arranque dejaría la conexión en manos de una capa de red sin personajes)
  if (game.ended) toMenu({ same: 1 }); // el anfitrión empieza otra mientras aquí aún se miraba el resultado de la anterior
  if (game.net) { console.warn('red: arranque duplicado ignorado'); return; }
  if ($('optFs')?.checked !== false) { game.fsWanted = true; enterLock(); }
  game.booting = true; $('go').disabled = true; $('go').textContent = 'Preparando…'; document.body.classList.add('netGame'); lockMenu();
  $('restart').hidden = true;
  opts.time = cfg.time; if (cfg.diff) opts.diff = cfg.diff; opts.map = ['proc', 'terr', 'karz'].includes(cfg.map) ? cfg.map : 'bravo'; opts.seed = (cfg.seed >>> 0) || 1; opts.mode = modeOf(cfg.mode, 'limpiar'); opts.ent = String(cfg.ent || 'pie'); if (Array.isArray(cfg.squad) && cfg.squad.length && cfg.squad.length < SQUAD_MAX) opts.squad = cfg.squad;
  game.net = new NetGame(game, T, cfg.roster, cfg.me, NET_HOOKS); game.net.camp = !!cfg.camp; if (caseOf(opts.mode) && !mesa.on) mesa.show(caseOf(opts.mode).id);
  try { await boot(cfg); } catch (e) { console.error(e); prog(1, 'Error: ' + e.message); }
}
// lo que la capa de red necesita de aquí
const NET_HOOKS = {
  lost: (why) => { if (game.ended) return; if (!game.running) { if (mesa.on) { mesa.load(1, ''); mesa.falla(why); } prog(1, why); $('go').textContent = 'Volver'; $('go').disabled = false; $('go').onclick = leave; return; } endGame(false, why); },
  checkEnd: () => checkEnd(game),
  loadedChanged: () => maybeGo(),
  carga: (L) => mesa.de(L),
  go: () => { if (game.selfReady) startRunning(); }, // si aún está cargando, el anfitrión lo repite cuando avise de que ha terminado
  markAck: (by, isActor) => { const sq = game.squad.filter((m) => m.a.alive && !m.a.downed); const L = sq[(Math.random() * sq.length) | 0]; if (L) game.later(0.7, () => L.a.alive && L.callout(isActor ? 'Visto, lo tenemos.' : 'Recibido, posición marcada.', 'ack_mark')); },
  order: (type, x, y, by, o) => { if (!game.lead.can(by) || game.time < (by.orderCD || 0)) return; by.orderCD = game.time + 1.2; issueOrder(game, type, x, y, by, o); },
  end: (win, why, done) => endGame(win, why, done),
};

setTimeout(() => { warm(wardrobe()); prepare(); }, 1200); setTimeout(() => preheat(() => !game.booting && !game.running), 2500); // la ropa de todos se va dibujando mientras se está en el menú
let SND = null, own = null; // sonidos ya hechos de la partida anterior, y lo que había en la página antes de empezar esta
async function boot(cfg) {
  arena.live = true; own = new Set(document.body.children); if (!SND) store.set('again', null);
  const N = game.net, client = !!N && !N.isHost;
  // dificultad: en red manda la del anfitrión, que es quien simula la milicia
  const camp = cfg && cfg.camp, kzT = !camp && opts.map === 'karz'; let env = Object.assign({}, ENV[cfg ? cfg.time : opts.time]); if (camp && camp.clock) { const [hh, mm] = String(camp.clock).split(':').map(Number); if (Number.isFinite(hh)) env = Object.assign(envAt(hh + (mm || 0) / 60), { label: camp.clock }); } // en campaña, la luz de la hora a la que se sale game.diff = camp && !client ? campUI.c.w.diff : opts.diff;
  game.audio = new AudioEngine(game); let oye = 0; const audioP = game.audio.init((p) => oye && prog(0.45 + p * 0.45, 'Preparando el sonido'), SND); // se cuenta solo cuando ya es lo único que falta: así la barra no va y viene
  // mapa: el sector Bravo o uno generado con la semilla (en red, la del anfitrión: el mismo plano en todas las máquinas)
  const mapK = camp ? 'terr' : ['bravo', 'terr', 'karz'].includes(opts.map) ? opts.map : 'proc', kz = mapK === 'karz', terr = mapK === 'terr' || kz, seed = (camp ? cfg.seed : opts.seed) >>> 0; if (mapK === 'proc' && !opts.seedLock) store.set('seedUsed', seed);
  if (kz && !client) await KZ.open(); if (kzT) env = envAt((KZ.on && !client && KZ.st && KZ.st.h) || H0); const PL = terr && !kz && !client ? (camp ? lobby.held : theatre.deploy()) : null, start = kz ? (client ? cfg.start : KZ.start) : terr ? (PL ? PL.start : cfg.start) : null;
  prog(0.02, mapK === 'proc' ? 'Generando ' + sectorName(seed).toLowerCase() : kz ? 'Trazando Karzhán' : terr ? 'Trazando el territorio' : 'Construyendo el distrito'); await tick(3);
  game.mode = mapK === 'proc' && missionOf(opts.mode) ? opts.mode : ''; if (caseOf(game.mode)) { const c = caseOf(game.mode); env = Object.assign(envAt(c.h), { label: c.clock }); } game.entry = mapK === 'proc' && opts.ent !== 'no' ? opts.ent : ''; /* 'no': sin llegada, ya en el sitio (pruebas) */ game.drawn = true; const gen = (game.gen = terr ? new WorkerGen(seed, TERR_SIZE, game.diff, kz) : null), W = buildWorld(game, { map: mapK, seed, env, size: TERR_SIZE, gen, cap: kz ? 64 : 34, war: kz ? (client ? null : KZ.war) : PL && PL.war, start, changes: camp && !client ? campUI.c.world : null }), D = game.D; if (gen) gen.T = game.terr;
  prog(0.12, 'Inicializando WebGL'); await tick();
  const R = (game.renderer = new Renderer(game, opts.q)); R.pace = pace; pace.gpu = 0; R.setEnvironment(env); R.prepare();
  prog(0.18, 'Pintando objetos y vehículos'); await tick();
  game.fx = new FX(game); game.gunFx = new GunFx(game); game.views = new Views(game); game.scenery = new Scenery(game); if (!terr) { game.scenery.all(D.props); game.views.addDoors(game.doors.list); } await tick();
  if (!terr) game.scenery.marks(D.marks);
  await R.compiled((ms) => new Promise((r) => setTimeout(r, ms)), (a, n) => prog(0.2 + 0.1 * a / n, `Preparando los efectos de la gráfica, ${a} de ${n}`));
  prog(0.32, 'Horneando luz solar y sombras'); await tick();
  if (game.case) { R.cam.x = D.start.x; R.cam.y = D.start.y; }
  if (terr) { // la zona de salida, entera, antes de empezar
    R.cam.x = D.start.x - 6; R.cam.y = D.start.y; await game.stream.primeAsync(D.start.x, D.start.y, (p) => prog(0.2 + p * 0.2, 'Preparando el terreno')); game.scenery.flush(); R.setEnvironment(env); R.slide(16);
  } else { R.bakeAll(); W.bakeDirty.length = 0; } W.dirty = null; while (W.bakeDirty.length) { const r = W.bakeDirty.shift(); R.bakeRegion(r[0], r[1], r[2], r[3]); }
  for (const p of D.props) if (p.fire) game.fx.fire(p.x, p.y, p.type === 'barrel' ? 0.45 : 1);
  game.sunShadow = (() => { const s = env.sun, h = Math.hypot(s[0], s[1]); return [(-s[0] / h) * (h / s[2]), (-s[1] / h) * (h / s[2])]; })();
  const roster = cfg ? cfg.roster : [{ name: 'Tú', gun: game.case ? opts.opGun : undefined, team: game.case ? opts.opTeam : undefined, role: opts.role, ammo: opts.ammo[opts.role], char: equip.char(opts.role), dog: opts.role === 'k9' ? opts.dog : undefined }], me = cfg ? cfg.me : 0;
  deploy(game, { roster, me, client, squadRoles: opts.squad, crew: camp ? camp.crew : kz ? (cfg && cfg.mates !== undefined ? cfg.mates : kzTeam(KZ.war, roster.length)) : null, vets: camp || kz ? null : store.get('vets', {}) }); const pa = game.player.a; if (PL) { const O = new Ops(game, PL.op, PL.sel); if (camp && !client) O.relief = (a) => { const b = game.war.insts.find((i) => i.kind === 'fob'); return b && a.cid ? campUI.c.relieve(a.cid, a.kc, a.role, b) : null; }; }
  if (kz && !client) game.lib.slow(0); if (!terr) for (const M of game.emplacements) game.views.addEmplacement(M);
  if (game.startCheck.length) console.warn('Despliegue comprometido:', JSON.stringify(game.startCheck));
  { const S = theatre.pl.sel; game.tac = { mk: JSON.parse(JSON.stringify(S.mk || [])), rt: JSON.parse(JSON.stringify(S.rt || [])) }; } // ruta y marcadores del plan
  game.dwheel?.destroy(); game.dwheel = null; if (game.dkit) { game.dwheel = new DoorWheel(game, inp); game.doorFx = new DoorFx(game); } game.stairs = game.floors ? new StairsView(game) : null;
  game.hud = new HUD(game); game.orderMenu?.destroy(); game.orderMenu = game.case ? new CmdMenu(game) : new OrderMenu(game); ayuda(game.case);
  game.invUI = new InventoryUI(game); game.medUI = new MedicalUI(game); if (kz) { game.libUI = new LibUI(game); game.events.on('radio', () => game.openRadio()); if (game.lib) { game.lib.save = () => KZ.save(game.lib.pack()); arena.every(() => { if (game.running && !game.ended && !game.paused) game.lib.save(); }, 60000); arena.on(window, 'pagehide', () => { if (game.running && !game.ended) game.lib.save(); }); } } zeus.attach(game, { close: closeUI, map: openMap, pause: togglePause });
  game.events.on('bolt', (x, y) => { const R = Math.random, zig = (x0, y0, x1, y1, n, s) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, e = i && i < n ? s : 0; return [x0 + (x1 - x0) * t + (R() - 0.5) * e, y0 + (y1 - y0) * t + (R() - 0.5) * e * 0.5]; }), M = zig(x + (R() - 0.5) * 8, y - 17, x, y, 11, 2.2); (game.bolts || (game.bolts = [])).push({ x, y, t: 0, L: [{ w: 1, p: M }, ...[3, 5, 8].map((i) => ({ w: 0.5, p: zig(...M[i], M[i][0] + (R() - 0.5) * 9, M[i][1] + 3 + R() * 3, 5, 1.4) }))] }); });
  // el reloj de Karzhán: la luz cambia sola; las sombras del suelo y las de la gente siguen al sol
  if (game.clock) { let lab = ''; const sky = (E, move, jump) => { R.sky(E, move, jump); const s = E.real || E.sun, h = Math.hypot(s[0], s[1]) || 1; game.sunShadow = [(-s[0] / h) * (h / s[2]), (-s[1] / h) * (h / s[2])]; if (E.label !== lab) { lab = E.label; $('objK').textContent = `${D.name}, ${lab}`; } }; game.events.on('sky', sky); sky(game.env, true); }
  if (game.floors) { const F = game.fx, FL9 = game.floors, V = () => viewActor(); /* lo que pasa medio piso más arriba o más abajo se ve donde está quien lo hace */ for (const k of ['muzzle', 'flashbang', 'blast', 'impact']) { const f = F[k].bind(F); F[k] = (x, y, ...r) => f(FL9.eye(x, y, V()), y, ...r); } for (const k of ['blood', 'drip', 'bloodPool']) { const f = F[k].bind(F); F[k] = (x, y, ...r) => { f(x, y, ...r); const e = FL9.eye(x, y, V()); if (e !== x) f(e, y, ...r); }; } }
  game.events.on('floor', (a, d, lv, dy) => { if (a !== viewActor() && a !== game.player.a) return; R.cam.x += d; game.far = null; game.flo9 = 1; inp.wx += d; inp.wy += dy || 0; if (R.view0) { R.view0.x0 += d; R.view0.y0 += dy || 0; } /* el puntero también cambia de piso: si no, la cámara da un tirón */ xfade.go(d, dy || 0, dy === undefined ? 0.45 : 0.6); if (dy !== undefined) R.cam.y += dy; });
  game.events.on('dark', () => { R.lamps.cut = 1; game.lights = game.lights.filter((l) => !l.on || l.kind === 'lamp' && l.out); game.night = true; R.rebake(); });
  game.events.on('env', (E) => { game.renderer.setEnvironment(E); game.renderer.rebake(); const s = E.sun, h = Math.hypot(s[0], s[1]) || 1; game.sunShadow = [(-s[0] / h) * (h / s[2]), (-s[1] / h) * (h / s[2])]; $('objK').textContent = `${D.name}, ${E.label}`; });
  if (touchCapable() && !game.touch) { { const antes = new Set(document.body.children); game.touch = new TouchControls(game, inp); for (const e of document.body.children) if (!antes.has(e)) own.add(e); } game.zoomT = Math.min(game.zoomT || 1, game.case ? 1.2 : 0.8); }
  const tree = (p) => p.type === 'palm' || p.type === 'olive' || p.type === 'shrub'; game.trees = D.props.filter(tree);
  oye = 1; await audioP; prog(0.95, 'Colocando fuentes de sonido'); game.audio.setVolumes(opts.vol);
  for (const e of D.emitters) game.audio.addEmitter(e.key, e.x, e.y, e.gain);
  if (terr) { // lo que suena, lo que arde y los árboles entran y salen con su trozo
    const on = (p) => { for (const e of p.emitters) if (e.key !== 'generator' || !p.props.some((q) => q.type === 'genset' && q.broken && Math.hypot(q.x - e.x, q.y - e.y) < 1)) game.audio.addEmitter(e.key, e.x, e.y, e.gain, p.key); for (const q of p.props) if (tree(q)) game.trees.push(Object.assign({ key: p.key }, { type: q.type, x: q.x, y: q.y })); for (const q of p.props) if (q.fire) game.fx.fire(q.x, q.y, q.type === 'barrel' ? 0.45 : 1, p.key); };
    for (const p of game.stream.kept) on(p); game.stream.kept = null; game.events.on('chunk', on); game.events.on('chunkGone', (k) => { game.audio.dropEmitters(k); game.trees = game.trees.filter((t) => t.key !== k); game.fx.emitters = game.fx.emitters.filter((e) => e.key !== k); }); }
  // voces: se generan en segundo plano las frases que más se oyen (equipo por radio, órdenes, gritos de combate)
  { const L = []; for (const k of ['ready', 'ack_follow', 'ack_hold', 'ack_move', 'ack_suppress', 'ack_regroup', 'roe_free', 'roe_hold']) L.push(['varan', k, 1, true]);
    for (const k of ['order_follow', 'order_hold', 'order_move', 'order_suppress', 'order_regroup', 'order_roe_free', 'order_roe_hold']) L.push(['varan', k, 0, true]);
    for (let s = 1; s <= 3; s++) for (const k of ['contact', 'reload', 'hit', 'plate', 'grenade_in', 'target_down', 'man_down', 'downed']) L.push(['varan', k, s, true]);
    for (let s = 0; s < 8; s++) for (const k of ['spot', 'underfire', 'attack', 'pain', 'death', 'grenade_in', 'man_down', 'chat']) L.push(['qaliri', k, s, false]);
    game.audio.prewarm(L); }
  game.events.on('over', async (win, why, done) => { if (game.ended || game.closing) return; if (camp && !client && done) { game.closing = true; game.running = false; try { const out = await campUI.finish(bringBack(game, done)); if (out) { done.fx = out.fx; done.saved = out.saved; } } catch (e) { console.error(e); done.fx = ['No se ha podido guardar el resultado: ' + e.message]; } } N?.send({ t: 'end', win, why: why || '', d: done }); endGame(win, why, done); });
  if (N) N.attach();
  R.cam.x = pa.x - 6; R.cam.y = pa.y; R.cam.zoom = game.zoomT = game.case ? (touchCapable() ? 1.2 : 1.5) : 1;
  $('objK').textContent = `${D.name}, ${env.label}`;
  prog(0.98, 'Preparando la gráfica'); await tick(); await R.warm({ time: 0, flares: [], nv: [0, 1, 0, 4.5], nvg: nvg(opts.nvg), lights: [], eye: { x: pa.lx, y: pa.ly, z: 1.6, r: 66 }, post: { fx: [0, 0, 0, 0], fx2: [0, 0, 0, 0], grain: 0.03 } }, (ms) => new Promise((r) => setTimeout(r, ms)));
  prog(1, 'Listo'); await tick();
  if (!N) { startRunning(); return; }
  // en red: todos empiezan a la vez cuando han terminado de cargar
  if (client) { game.selfReady = true; prog(1, 'Esperando a los demás'); N.toHost({ t: 'loaded' }); }
  else { game.hostReady = true; game.waitT = setTimeout(() => maybeGo(true), 180000); maybeGo(); }
}
function maybeGo(force) {
  // el anfitrión solo arranca cuando él mismo ha terminado de cargar (red enganchada, sonido, emisores)
  const N = game.net; if (!N || !N.isHost || game.running || game.ended || !game.player || !game.hostReady) return;
  const need = N.T.list().map((L) => L.idx), ready = need.filter((i) => N.loaded.has(i)).length;
  if (ready < need.length && !force) { prog(1, `Esperando a que carguen los demás (${ready} de ${need.length})`); return; }
  clearTimeout(game.waitT); N.T.broadcast({ t: 'go' }); startRunning();
}
function startRunning() {
  if (game.running || game.ended) return;
  mesa.fin(); $('scrStart').hidden = true; menu.bd?.drop(); game.hud.show(true); inp.press.clear(); inp.keys.clear(); inp.mouseL = inp.mouseR = false; document.activeElement?.blur?.(); game.running = true; game.booting = false; menu.friends.S.touch(); game.storm.chance();
  const at = game.case ? game.D.ent.n : game.terr ? (game.D.start.n || 'La carretera del este') : 'Extremo este de la avenida', A = game.arr, ready = () => { if (!game.net || game.net.isHost) game.later(1.6, () => game.squad[0]?.callout(game.case ? 'Equipo en posición. Cuando quieras.' : game.net ? 'Falcon listo.' : 'Falcon listo. A tus órdenes.', 'ready')); };
  if (A) { document.body.classList.add('arriving'); const J = MODES[opts.mode]; game.apr = new Approach(game, { title: J.n, place: `${game.D.name}, ${game.env.label || (game.night ? 'de noche' : 'al atardecer')}`, lines: J.ini, nv: nvg(opts.nvg).c[1] }); game.events.on('landed', (q) => { if (q !== A) return; document.body.classList.remove('arriving'); inp.press.clear(); game.hud.toast(A.k === 'hum' ? 'Entrando en el barrio' : `Al ${A.e.n.split('al ')[1] || 'este'} del barrio`.replace(/^Al este del barrio$/, 'Extremo este de la avenida')); }); game.events.on('arrived', ready); } else { game.hud.toast(at + (game.net ? `, ${game.humans.length} jugadores` : '')); ready(); }
  if (game.night && game.player.a.goggles) game.later(4, () => { if (!game.player.a.nvg) game.hud.toast('N baja el visor nocturno'); });
  if (game.net) game.net.T.grace = performance.now() + 120000; last = acc = 0; if (game.net) keepAlive(); raf = requestAnimationFrame(frame);
}
// quien cierra la pestaña se despide, y los demás no esperan a darle por perdido
addEventListener('pagehide', () => { if (game.net && !game.ended) game.net.T.destroy(); else if (lobby.active) lobby.T?.destroy(); });

// objeto roto: queda aplastado y oscuro
game.events.on('propBroken', (p) => { game.scenery?.crush(p); if (p && p.type === 'genset') game.audio?.stopAt?.('generator', p.x, p.y); }); game.events.on('power', () => game.renderer && game.renderer.rebake());
// la interfaz de inventario se repinta si cambia (por otro jugador) lo que está mirando
game.events.on('boxChanged', (b) => game.invUI?.boxChanged(b));
function endGame(win, why, done) {
  if (game.ended) return; game.ended = true; game.running = false; game.audio?.hush(); game.apr?.destroy(); game.apr = null; document.body.classList.remove('arriving'); game.hud.show(false); closeUI(); if (game.mapOpen) openMap(false); $('scrPause').hidden = true;
  const pc = game.player; let t = game.time | 0;
  $('endT').textContent = win ? 'Sector despejado' : game.net ? (why && /conexión|anfitrión/.test(why) ? 'Partida interrumpida' : 'Equipo caído') : 'Operador caído';
  $('endS').textContent = win ? 'Todos los hostiles del ' + (game.D?.name || 'Sector Bravo').toLowerCase() + ' han sido neutralizados.' : why ? why : 'Causa: ' + (pc.a.health.cause || 'heridas') + '.';
  $('endOps').innerHTML = ''; $('again').textContent = 'Volver al menú'; if (why === 'jornada') { const V = game.warView || {}; $('endT').textContent = 'Fin de la jornada'; $('endS').textContent = `La Reconquista queda guardada. ${V.own || 0} ${V.own === 1 ? 'sector nuestro' : 'sectores nuestros'}, ${V.nc || 0} de 6 capitales.`; }
  game.rep?.destroy(); game.rep = game.diary.tr.size && game.diary.length > 5 ? new Report(game) : null; $('endRep').hidden = !game.rep && !(done && done.raid); if (done && done.raid) $('endRep').replaceChildren(raidReport(done)); else if (game.rep) $('endRep').replaceChildren(game.rep.el);
  if (done) { const F = { exito: ['Operación cumplida', 'El equipo cumple los objetivos.'], parcial: ['Resultado parcial', 'Parte de los objetivos se ha cumplido.'], fracaso: ['Operación fallida', 'No se ha cumplido el objetivo.'], fin: ['Equipo extraído', 'El equipo sale del territorio.'] }[done.st]; $('endT').textContent = done.again ? (done.st === 'exito' ? 'Misión cumplida' : done.st === 'parcial' ? 'Misión a medias' : 'Misión fallida') : F[0]; if (done.again && (!game.net || game.net.isHost)) { $('againQ').hidden = false; $('againQ').onclick = again; $('again').classList.remove('pri'); } $('endS').textContent = done.txt ? done.txt : `${done.name}. ${F[1]}${game.humans.every((h) => !h.alive || h.gone) ? ' Han caído todos los operadores.' : ''}`; $('endOps').innerHTML = [...done.main, ...done.sec].map(([q, k]) => `<p class="${k === 1 ? 'ok' : k === 2 ? 'no' : ''}">${k === 1 ? 'Cumplido' : k === 2 ? 'Fallido' : 'Sin cumplir'}: ${q}</p>`).join(''); }
  const acc = pc.shots ? Math.round((game.stats.hits / pc.shots) * 100) : 0;
  $('endStats').innerHTML = [['Tiempo', `${((t = done ? done.t : t) / 60) | 0}:${String(t % 60).padStart(2, '0')}`], ['Disparos', pc.shots], ['Impactos', game.stats.hits], ['Precisión', acc + ' %'], ['Hostiles neutralizados', done ? done.kills : `${game.hostiles.filter((x) => !x.a.alive).length} / ${game.hostiles.length}`], ['Equipo', `${(game.mates || game.squad).filter((x) => x.a.alive).length + (pc.a.alive ? 1 : 0)} / ${(game.mates || game.squad).length + 1} en pie`], ['Bajas propias', pc.kills], ...(game.civil && (done ? done.civ : game.civil.killed[0]) ? [['Civiles muertos por nuestro fuego', done ? done.civ : game.civil.killed[0]]] : []), ['Daño recibido', Math.round(pc.dmgTaken)], ['Sangre', Math.max(0, Math.round(pc.a.health.blood)) + ' ml'], ['Material médico usado', pc.a.medUsed || 0]].map(([k, v]) => `<span>${k}</span><span>${v}</span>`).join('');
  if (done && done.fx) { $('endOps').insertAdjacentHTML('beforeend', `<h4>Consecuencias</h4>${done.fx.map((q) => `<p>${q}</p>`).join('')}`); $('again').textContent = 'Volver a la campaña'; if (done.saved === false) $('endOps').insertAdjacentHTML('beforeend', '<p class="no">El navegador no ha dejado guardar la campaña.</p>'); }
  // partidas sueltas: los compañeros que vuelven ganan experiencia; de quien cae no queda nada
  if (!menu.camp && !game.lib && !(game.net && !game.net.isHost) && game.time > 90 && !/conexión|anfitrión/.test(why || '')) { const V = store.get('vets', {}), up = [], st = done ? done.st : win ? 'exito' : 'fracaso'; for (const m of game.squad) { if (m.a.rec || m.human) continue; if (!m.a.alive) { delete V[m.name]; continue; } const r = rankIx(m.xp); setVet(m, (m.xp || 0) + gain(st, m.a.kc)); V[m.name] = m.xp; if (rankIx(m.xp) > r) up.push(`${m.name} ya es ${rankOf(m.xp)}`); } store.set('vets', V); $('endOps').innerHTML += up.map((q) => `<p class="ok">${q}</p>`).join(''); }
  if (!/conexión|anfitrión/.test(why || '')) { const MT = game.mates || game.squad; addRecord({ at: Date.now(), n: why === 'jornada' ? 'Reconquista de Karzhán' : done ? done.name : `Limpieza de ${game.D.name}`, m: game.net ? 'En red' : '', r: why === 'jornada' ? 'fin' : done ? done.st : win ? 'limpio' : 'caido', role: pc.a.role, t, k: pc.kills, sh: pc.shots, hi: game.stats.hits, dead: pc.a.alive ? 0 : 1, eq: `${MT.filter((x) => x.a.alive).length + (pc.a.alive ? 1 : 0)} de ${MT.length + 1}` }); }
  // en red, la conexión sigue: desde ya se está otra vez en la sala, aunque aún se mire el resultado
  if (game.net) { const sala = lobby.resume(); $('again').textContent = sala ? 'Volver a la sala' : 'Volver al menú'; if (!sala) $('againQ').hidden = true; }
  $('scrEnd').hidden = false; document.body.classList.remove('playing'); if (game.rep) requestAnimationFrame(() => { game.rep.fit(); game.rep.toggle(true); });
}
// ---- de la partida al menú, sin recargar la página. Se suelta lo de ese mapa y se conserva lo que cuesta hacer (sonidos, efectos de la gráfica, dibujos) y
// la conexión con los demás. Si algo falla, se recarga, como se hacía antes. Las guerras de la campaña antigua también recargan
const BODY = new Set(['touch', 'camp', 'karz', 'mpClient']);
function clean() {
  const g = game, A = g.audio, touch = g.touch; cancelAnimationFrame(raf); raf = 0; clearTimeout(g.waitT); g.running = false; if (g.invUI) closeUI(); if (zeus.on) zeus.close(); g.running = g.ended = g.booting = g.paused = false;
  g.apr?.destroy(); g.rep?.destroy(); g.orderMenu?.destroy(); g.wires.hide(); g.eyeA = null; g.dwheel?.destroy(); g.dwheel = null; arena.clear(); if (g.gen && g.gen.w) g.gen.w.terminate(); g.renderer?.free(); SND = (A.close && A.close()) || SND;
  for (const e of [...document.body.children]) if (own && !own.has(e)) e.remove(); for (const id of ['mapSlot', 'radio', 'prompt', 'quick', 'sqRows']) document.getElementById(id)?.replaceChildren(); for (const e of [...$('mapov').children]) if (!['mapSlot', 'mapInfo'].includes(e.id)) e.remove(); $('mapov').className = ''; $('mapov').hidden = true; $('mapInfo').hidden = false; $('toast').style.opacity = 0; for (const c of [...document.body.classList]) if (!BODY.has(c)) document.body.classList.remove(c);
  for (const k in g) if (!(k in KEEP)) delete g[k]; newGame({ showFps: opts.fps }, g); Object.assign(g, KEEP); g.touch = touch; for (const k in EVS) for (const f of EVS[k]) g.events.on(k, f); inp.locked = false; inp.press.clear(); inp.keys.clear(); inp.mouseL = inp.mouseR = false; inp.touchAim = null; acc = last = 0;
}
function toMenu(o = {}) {
  if (menu.camp) { leave(); return false; } try { clean(); } catch (e) { console.error('al volver al menú', e); leave(); return false; }
  $('scrEnd').hidden = $('scrPause').hidden = true; $('scrStart').hidden = false; $('mProgBox').hidden = true; $('restart').hidden = false; $('setBox2').hidden = true; $('againQ').hidden = true; $('again').classList.add('pri'); menu.locked = false; $('netBtn').disabled = false; document.querySelectorAll('#mNav button, .logo').forEach((b) => (b.disabled = false)); try { navigator.keyboard?.unlock(); } catch (e) { /* no lo tiene */ }
  // en red el invitado llevaba los ajustes del anfitrión; fuera de la sala vuelven los suyos, y el barrio cambia si no se pidió repetirlo
  if (lobby.state !== 'client') { opts.diff = store.get('diff', 'veterano'); opts.time = store.get('time', 'dusk'); } const sq = store.get('squad', null); opts.squad = Array.isArray(sq) && sq.length && sq.length < SQUAD_MAX && !sq.some((r) => !ROLES[r]) ? sq : squadRoles(opts.role); if (!o.same && lobby.state !== 'client' && opts.map === 'proc' && !opts.seedLock) { opts.seed = (Math.random() * 1e9) >>> 0 || 1; store.set('seed', opts.seed); }
  menu.view('ops', lobby.active ? 'coop' : 'solo'); menu.team(); if (lobby.state !== 'started') mapPreview(); updateGo(lobby); if (lobby.state === 'host') lobby.sendLobby(); menu.bd?.back(); friends.pending(1200); if (caseOf(opts.mode) && !o.same) mesa.show(caseOf(opts.mode).id); return true;
}
// la misma misión otra vez, sin pasar por el menú. En red la empieza el anfitrión y a los demás les arranca sola
function again() { const map = opts.map, seed = opts.seed; if (menu.camp) { store.set('again', { map, seed }); leave(); return; } if (!toMenu({ same: 1 })) return; opts.map = map; opts.seed = seed; setTimeout(() => { if (lobby.state === 'client') return; if (lobby.state === 'host') lobby.start(); else $('go').click(); }, 160); }
// botón «atrás» de la app Android: pausa en lugar de salir
window.__back = () => { if (uiOpen()) closeUI(); else togglePause(); };
function togglePause(v) {
  if (!game.running || game.ended || document.querySelector('.modal')) return; game.orderMenu?.hide(); zeus.pausing(v); $('pzZeus').hidden = !zeus.host || zeus.on; if (uiOpen()) closeUI(); if (game.mapOpen) openMap(false);
  if (game.net) { game.menuOpen = v === undefined ? !game.menuOpen : v; $('scrPause').hidden = !game.menuOpen; inp.locked = game.menuOpen; inp.keys.clear(); inp.mouseL = inp.mouseR = false; document.body.classList.toggle('playing', !game.menuOpen);
    $('pauseInfo').textContent = `La partida sigue en marcha. ${game.humans.filter((h) => h.alive && !h.gone).length}/${game.humans.length} jugadores en pie`; return; }
  game.paused = v === undefined ? !game.paused : v;
  $('scrPause').hidden = !game.paused; document.body.classList.toggle('playing', !game.paused);
  const a = game.player.a, H = game.hostiles, WV = game.warView && game.warView.o; $('pauseInfo').textContent = `${WV ? WV.n : `${H.filter((x) => !x.a.alive).length} de ${H.length} hostiles neutralizados`}. ${ROLES[a.role]?.name || ''}, ${Math.round(a.health.blood)} ml de sangre.`;
  if (game.audio.ctx) game.paused ? game.audio.ctx.suspend() : game.audio.ctx.resume();
  inp.mouseL = inp.mouseR = false;
}

// ---------------------------------------------------------------- bucle
let acc = 0, last = 0, raf = 0, loadMs = 16;
// a quién sigue la cámara: tu operador; en red, si has caído, a un compañero en pie (unos segundos después)
function viewActor() { if (game.peek) return game.peek.v;
  const me = game.player.a; if (game.zeus && game.zeus.body) return me; if (!game.net || me.alive || game.time - (me.deathT ?? game.time) < 3) return me;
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
// la tira de teclas de abajo: en un edificio, las órdenes son otras
let HINT = ''; function ayuda(op) { const e = $('orders'); if (!HINT) HINT = e.innerHTML; e.innerHTML = op ? [...(game.squad.length ? [['º', 'Órdenes'], ['Z', 'La que toca'], ['U', 'Limpiar habitación'], ['B', 'Conmigo'], ['X', 'Alto'], ['Y', 'Equipo'], ['T', 'A la señal']] : []), ['F', '¡Policía!']].map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join('') + '<span class="sep"></span>' + [['Tab', 'Inventario'], ['H', 'Médico'], ['G', 'Granada'], ['M', 'Mapa']].map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join('') : HINT; }
function squadOrders() {
  if (zeus.on || game.zeus.body) return; // ni desde Zeus ni desde el cuerpo de otro se manda al equipo
  if (game.case) { if (game.player.a.alive && !game.player.a.k9 && !inp.locked) game.orderMenu.keys(inp); return; }
  if (inp.pressed('Mark')) placeMark();
  const sq = game.squad.filter((m) => m.a.alive); if ((!sq.length && !(game.net && game.lead.options(game.player.a).length)) || !game.player.a.alive) return;
  const P = game.player.a, H = game.hud;
  // menú de órdenes sobre lo que se apunta
  if (inp.pressed('Backquote') || inp.pressed('IntlBackslash')) { if (game.orderMenu.open) game.orderMenu.hide(); else if (!game.mapOpen) { const x = inp.wx, y = inp.wy, v = game.vehicles.list.find((q) => !q.asleep && !q.away && Math.hypot(q.x - x, q.y - y) < q.rad); game.orderMenu.show(inp.sx, inp.sy, x, y, v, null, 0, 1); } return; }
  let type = null; for (const k in ORDER_KEYS) if (inp.pressed(k)) { type = ORDER_KEYS[k]; break; } if (!type) return;
  let x = inp.wx, y = inp.wy; if (type === 'clear' && !clearRoute(game, x, y, P.x, P.y)) { H.toast('Apunta a un edificio para que el equipo lo limpie'); return; }
  // la supresión va sobre la marca si la hay
  if (type === 'suppress' && game.mark) { x = game.mark.x; y = game.mark.y; } H.showOrders(); giveOrder(type, x, y);
}
const ORDER_KEYS = { KeyZ: 'follow', KeyX: 'hold', KeyY: 'move', Digit8: 'suppress', KeyB: 'regroup', KeyT: 'roe', KeyU: 'clear' };
const ORDER_VOICE = { clear: 'move', mortar: 'move', gun: 'move', at: 'suppress', mount: 'move', drive: 'move', route: 'move', patrol: 'move', dismount: 'hold', defend: 'hold', convoy: 'follow' };
// una orden al equipo, venga de una tecla, del menú o del mapa. o: { v: vehículo, who: a quiénes, map: desde el mapa }. Devuelve si ha salido
function giveOrder(type, wx, wy, o = {}) {
  const sq = game.squad.filter((m) => m.a.alive && (!o.who || o.who.includes(m.a.id))), P = game.player.a, H = game.hud; if (!sq.length || !P.alive) return false;
  if (!game.lead.can(P)) { H.toast(`Manda ${game.lead.name()}${game.lead.npc ? '. Para recuperar el mando, menú de órdenes (º)' : ''}`); return false; }
  // sin ráfagas de órdenes: una cada 1,5 s (el equipo necesita oír y acusar la anterior)
  if (game.time < (game.orderCD || 0)) { if (game.time - (game.orderWarnT ?? -9) > 1) { game.orderWarnT = game.time; H.toast('Espera a que el equipo acuse la orden anterior'); } return false; }
  game.orderCD = game.time + 1.5;
  // la orden del operador por radio (la ROE pasa a la contraria de la actual)
  game.audio?.speak('varan', type === 'roe' ? (sq[0].roe === 'free' ? 'order_roe_hold' : 'order_roe_free') : 'order_' + (ORDER_VOICE[type] || type), P.x, P.y, 0, { headset: true, gain: 0.8 });
  P.gesture(SIGNAL[type] || 'smove'); if (!o.map && ['move', 'suppress', 'clear', 'defend', 'drive', 'mortar', 'gun'].includes(type)) H.orderMark(wx, wy, type);
  if (game.net && !game.net.isHost) game.net.toHost({ t: 'order', type, x: +wx.toFixed(2), y: +wy.toFixed(2), by: P.id, v: o.v, who: o.who }); else issueOrder(game, type, wx, wy, P, o);
  return true;
}
game.giveOrder = giveOrder;
// pedir el helicóptero de evacuación a un sitio: lo puede pedir cualquiera, sin que haga falta mandar el equipo
game.askEvac = (x, y) => { const P = game.player.a, N = game.net, no = N && !N.isHost ? '' : game.evac.no(P, x, y); if (no) { game.hud.toast(no); return; } if (idleHands(P)) P.startAct('radio', 2.4, { soft: 1 }); game.hud.orderMark(x, y, 'move'); if (N && !N.isHost) N.toHost({ t: 'evac', by: P.id, x: +x.toFixed(1), y: +y.toFixed(1) }); else { const t = game.evac.call(P, x, y); if (t) game.hud.toast(t); } };
// un corte de escena: la pantalla se va a negro un instante
game.events.on('cut', () => { game.camCut = 1; const e = document.createElement('div'); e.style.cssText = 'position:fixed;inset:0;background:#000;z-index:60;pointer-events:none;transition:opacity 1.1s'; document.body.append(e); setTimeout(() => { e.style.opacity = 0; }, 350); setTimeout(() => e.remove(), 1600); });
// ceder el mando del equipo, o tomarlo
game.askLead = (id) => { const by = game.player.a; if (!by.alive) return; if (game.net && !game.net.isHost) { game.net.toHost({ t: 'lead', by: by.id, id }); return; } const e = game.lead.req(id, by); if (e) game.hud.toast(e); };
// fuego de mortero sobre un punto: explosivas, humo o iluminación
game.askFire = (x, y, sh) => { const F = game.fires; if (!game.player.a.alive) return; if (idleHands(game.player.a)) game.player.a.startAct('radio', 2.4, { soft: 1 }); if (game.net && !game.net.isHost) { game.net.toHost({ t: 'fuego', by: game.player.a.id, x: Math.round(x), y: Math.round(y), sh }); return; } const e = F.request(game.player.a, x, y, sh); if (e) game.hud.toast(e); };
game.mapShut = () => openMap(false); game.openLib = () => { closeUI(); openMap(true); };
const lockUI = () => { inp.locked = true; document.body.classList.remove('playing'); inp.keys.clear(); inp.mouseL = inp.mouseR = false; };
game.openRadio = () => { closeUI(); game.hud.field.cat = 'air'; openMap(true); };
game.askLib = (o) => { const a = game.player.a; if (game.lib) { const t = game.lib.req(a, o); if (t) game.hud.toast(t); } else game.net?.toHost({ t: 'lib', by: a.id, o }); };
game.askSupport = (x, y) => { const F = game.front; if (idleHands(game.player.a)) game.player.a.startAct('radio', 2.4, { soft: 1 }); if (F && F.ops) game.hud.toast(F.ops.support(game.player.a, x, y)); else game.net?.toHost({ t: 'opsup', by: game.player.a.id, x: Math.round(x), y: Math.round(y) }); };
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
// el tiempo que pasa, en pasos de simulación. Lo que no da tiempo a simular se apunta en `lost`: el reloj que ven los demás no se retrasa con un tirón de aquí
function advance(now) {
  const dtMs = (game.dtMs = last ? now - last : 16); last = now; const dt = Math.min(0.1, dtMs / 1000); game.lost = (game.lost || 0) + dtMs / 1000 - dt;
  // cuánto le cuesta a este ordenador: con los fotogramas por encima de 24 o 40 ms, los personajes piensan a turnos (game.js, minds)
  loadMs += (Math.min(120, Math.max(0, dtMs - Math.max(0, pace.period - 16.7))) - loadMs) * 0.06; /* dibujar menos veces a propósito no es ir lento */ const Q = game.load | 0; game.load = document.hidden ? 0 : loadMs > 40 ? 2 : loadMs > 24 ? Math.max(1, Q && loadMs > 32 ? Q : 1) : Q && loadMs > 18.5 ? 1 : 0;
  if (!game.paused && !game.ended && !zeus.frozen) { acc += dt; let n = 0; while (acc >= DT && n < 5) { step(DT); acc -= DT; n++; } if (n >= 5) { game.lost += acc; acc = 0; } } else game.lost += dt; return dt;
}
// en red, con la ventana tapada o minimizada, el navegador deja de dibujar y la partida se congelaba para todos: un reloj aparte la sigue llevando
function keepAlive() {
  const f = () => { if (document.hidden && game.running && !game.ended && game.net) advance(performance.now()); }; try { const u = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'])), w = new Worker(u); w.onmessage = f; w.onerror = () => arena.every(f, 33); arena.add(() => { w.terminate(); URL.revokeObjectURL(u); }); } catch (e) { arena.every(f, 33); }
}
// de un piso a otro la cámara no salta, pero lo que rodea a la escalera es otro sitio: lo último que se vio se queda encima, pegado al suelo, y se deshace
const xfade = {
  A: null, B: null, t: 0, d: 1, s: null, w: null,
  mk() { const c = document.createElement('canvas'); c.className = 'xfade'; return c; },
  go(dx, dy, d) { if (!this.s || !this.B || performance.now() - this.s.at > 250) return; [this.A, this.B] = [this.B, this.A || this.mk()]; this.w = { x: this.s.x + dx, y: this.s.y + dy, ppm: this.s.ppm }; this.s = null; this.t = this.d = d; this.B.remove(); game.renderer.view.after(this.A); this.A.style.opacity = 1; },
  frame(R, pa, FL, dt) {
    if (this.t > 0 && this.w) { this.t -= dt; const k = clamp(this.t / this.d, 0, 1), v = R.view0, [sx, sy] = R.toScreen(this.w.x, this.w.y); this.A.style.opacity = (k * k * (3 - 2 * k)).toFixed(3); this.A.style.transform = `translate(${(sx - innerWidth / 2).toFixed(1)}px,${(sy - innerHeight / 2).toFixed(1)}px) scale(${(v.ppm / this.w.ppm).toFixed(4)})`; if (this.t <= 0) { this.A.remove(); this.w = null; } }
    const by = (p) => Math.hypot(p[0] - pa.x, p[1] - pa.y) < 2.6; if (!FL.well(pa.x, pa.y, 0.4) && !FL.E.some((s) => by(s.a) || by(s.b))) { this.s = null; return; } const c = this.B || (this.B = this.mk()), V = R.view; if (c.width !== V.width || c.height !== V.height) { c.width = V.width; c.height = V.height; } c.getContext('2d').drawImage(V, 0, 0); const [x, y] = R.toWorld(innerWidth / 2, innerHeight / 2); this.s = { x, y, ppm: R.view0.ppm, at: performance.now() };
  },
};
function frame(now) {
  if (!game.running && !game.ended) return; raf = requestAnimationFrame(frame);
  if (!pace.due(now, { paused: game.paused && !zeus.on, away: !document.hasFocus() })) return;
  game.frameN = (game.frameN || 0) + 1; const dt = advance(now);
  const R = game.renderer, W = game.world, pc = game.player, me = pc.a, pa = viewActor();
  const alpha = clamp(acc / DT, 0, 1), rt = game.paused ? 0 : dt;
  // de camino: mientras dura la escena no hace falta dibujar la partida
  if (game.apr) { const A = game.arr; if (game.apr.render(rt, inp)) { game.audio.update(rt, { listener: { x: me.x, y: me.y }, indoor: false, night: game.night, trees: [], player: { breath: 0, heart: 0 } }); R.adaptive(16); game.camCut = 1; return; } if (A.over && A.t > A.S + 4) { game.apr.destroy(); game.apr = null; } }
  if (game.wires.open && !game.wires.update(rt)) closeUI();
  const Z = zeus.on; // Zeus mira desde arriba: cámara propia y sin niebla de visión
  // cámara
  // la cámara se adelanta hacia donde apuntas; apuntando (clic derecho) mucho más, en proporción a lo que abarca la
  // pantalla: con la vista más abierta se llega a ver a unos 70 m, lo mismo que alcanza el fuego enemigo
  const scoped = pa.ads && pa.gun.w.scope, cam = R.cam, vv = R.view0 || { vw: 30, vh: 17 }, big = Math.max(vv.vw, vv.vh);
  let ox, oy;
  if (pa.ads || pa.mount) {
    // apuntando: el cursor en el borde de la pantalla lleva la cámara a su alcance máximo en ese eje (suave cerca del centro)
    // En el territorio, además, mantener el cursor hacia el borde va llevando la vista más lejos, hasta donde alcance lo que lleva al hombro, y ahí
    // se queda: así se puede volver al centro de la pantalla y apuntar fino a 250 m
    const T = game.terr, S = sight(game, pa), base = pa.mount ? (T ? Math.max(40, big * 0.95) : Math.max(36, big * 1.15)) : pa.gun.w.rocket ? Math.max(T ? 34 : 48, big * (T ? 0.95 : 1.2)) : scoped ? Math.max(30, big * 1.1) : Math.max(13, big * 0.92) * (T ? 1.1 : 1), top = T ? Math.max(18, S - big * 0.45) : 1e9; // la pantalla no se va más allá de lo que se ve
    const TA = inp.touchAim, stick = T && TA && !TA.abs, nx = stick ? Math.cos(TA.ang) * Math.min(1, TA.dist / 43) : clamp((inp.sx - innerWidth / 2) / (innerWidth / 2), -1, 1), ny = stick ? Math.sin(TA.ang) * Math.min(1, TA.dist / 43) : clamp((inp.sy - innerHeight / 2) / (innerHeight / 2), -1, 1), cv = (n) => Math.sign(n) * Math.pow(Math.abs(n), 1.35);
    ox = cv(nx) * Math.min(base, top) * (vv.vw / big); oy = cv(ny) * Math.min(base, top) * (vv.vh / big) * 1.7;
    if (T) { const F = game.far || (game.far = [0, 0]), z = game.touch ? 0.9 : 0.6, n = stick ? Math.hypot(nx, ny) : Math.max(Math.abs(nx), Math.abs(ny)), p = clamp((n - z) / (0.97 - z), 0, 1), l = Math.hypot(nx, ny) || 1, v = p * p * (30 + S * 0.55) * rt; if (!inp.locked) { F[0] += nx / l * v; F[1] += ny / l * v; } const m = Math.hypot(ox + F[0], oy + F[1]); if (m > top) { const q = top / m, X = (ox + F[0]) * q, Y = (oy + F[1]) * q; F[0] = X - ox; F[1] = Y - oy; } ox += F[0]; oy += F[1]; }
  } else { game.far = null; ox = (inp.wx - pa.x) * 0.26; oy = (inp.wy - pa.y) * 0.26; const ol = Math.hypot(ox, oy); if (ol > 9) { ox *= 9 / ol; oy *= 9 / ol; } }
  // en un vehículo la cámara va por delante según la velocidad y se aleja un poco
  const veh = pa.veh, vz = (veh ? 1 / (1 + clamp(veh.speed / 26, 0, 1) * 0.42 + (pa.mount ? 0.5  : 0.16)) : pa.mount ? 0.8 : 1) * (game.terr ? 0.84 : 1); if (veh && !pa.mount && !pa.ads) { const lx = Math.min(12, vv.vw * 0.24), ly = Math.min(9, vv.vh * 0.22); ox = clamp(ox * 0.7 + clamp(veh.vx * 0.62, -lx, lx), -vv.vw * 0.34, vv.vw * 0.34); oy = clamp(oy * 0.7 + clamp(veh.vy * 0.62, -ly, ly), -vv.vh * 0.32, vv.vh * 0.32); } // sin que el vehículo se salga de la pantalla, por cerca que esté la vista
  const rz = pa.ride && !zeus.on ? 1 / (1 + Math.max(0, pa.ride.z) * (game.fly && game.fly.k === 'par' ? 0.0095 : 0.017)) * (game.fly && game.fly.k === 'helo' ? 0.86 : 1) : 1; if (pa.ride) { ox *= 0.6; oy *= 0.6; } if (game.camCut) { game.camCut = 0; cam.x = pa.x; cam.y = pa.y; cam.zoom = rz * vz; }
  const k = Math.min(1, rt * (veh ? 7 + veh.speed * 0.12 : 6)); if (Z) zeus.camera(dt, cam); else cam.x += (lerp(pa.px, pa.x, alpha) + ox - cam.x) * k, cam.y += (lerp(pa.py, pa.y, alpha) + oy - cam.y) * k, cam.zoom += ((game.zoomT || 1) * (scoped || (pa.ads && pa.gun.w.rocket && !pa.mount) ? 0.8 : 1) * vz * rz - cam.zoom) * Math.min(1, rt * 5);
  if (!(pa.ride && game.fly && game.fly.k !== 'hum')) { const v = R.view0 || { vw: 30, vh: 17 }; cam.x = clamp(cam.x, Math.min(W.wm / 2, v.vw / 2 - 5), Math.max(W.wm / 2, W.wm - v.vw / 2 + 5)); cam.y = clamp(cam.y, Math.min(W.hm / 2, v.vh / 2 - 5), Math.max(W.hm / 2, W.hm - v.vh / 2 + 5)); }
  if (cam.shake > ui.shake * 1.2) cam.shake = ui.shake * 1.2; cam.shake *= Math.exp(-rt * 9); const kick = cam.kick || 0, kk = kick * ui.shake; cam.kx = -Math.cos(pa.aim) * kk; cam.ky = -Math.sin(pa.aim) * kk; cam.kick = kick * Math.exp(-rt * 15);
  // techos: se ocultan en el edificio donde está el operador
  if (game.stream) game.scenery.update();
  const FL = game.floors, FV = FL && FL.at(pa.x, pa.y), FI = FL && (W.bid[W.idx(pa.x, pa.y)] > 0); if (FL) R.flo = FV.r; for (let b = 1; b < W.bld.length; b++) { const B = W.bld[b]; if (!B) continue; const inside = FL && B.fl !== undefined ? FI && B.fl === FV.lv || (Z && zeus.inner) : Z ? zeus.inner : !(pa.ride && pa.ride.z > 3) && B.rects.some((r) => pa.x > r[0] + 0.05 && pa.x < r[2] - 0.05 && pa.y > r[1] + 0.05 && pa.y < r[3] - 0.05); B.alpha += ((inside ? 0 : 1) - B.alpha) * (game.flo9 ? 1 : Math.min(1, rt * 7)); const c = game.roofProps[b]; if (c && !c.destroyed) c.alpha = B.alpha; }
  game.scenery.veil(Z ? null : { x: pa.lx, y: pa.ly, z: pa.alive ? pa.eyeZ : 0.5, r: game.eyeR || 66 }, game.flo9 ? 1 : rt);
  // los hostiles aparecen y desaparecen poco a poco según se les vea (a._vis lo calcula la simulación)
  for (const ai of hidden(game)) { const a = ai.a; if (!a.rig || a.asleep) continue; const tgt = Z || a._vis || (!a.alive && a._seenDead) ? 1 : 0; a.rig.root.alpha += (tgt - a.rig.root.alpha) * (game.flo9 ? 1 : Math.min(1, rt * 9)); a.rig.root.visible = a.rig.root.alpha > 0.02; }
  // con el control de un miliciano, a quien hay que descubrir es a los nuestros
  if (pa.team === 1 || game._foeV) { game._foeV = pa.team === 1; for (const a of game.actors) if (a.team === 0 && a.rig) { if (!game._foeV && a.rig.root.alpha < 0.995) game._foeV = true; const t = Z || pa.team !== 1 || a._visM || !a.alive ? 1 : 0; a.rig.root.alpha += (t - a.rig.root.alpha) * Math.min(1, rt * 9); } }
  // efectos y personajes
  game.fx.update(rt, game.time);
  game.dwheel?.update(rt); if (game.dkit) game.doorFx.render(); if (FL) { const sx = Math.abs(pa.x - pa.px) < 2 ? lerp(pa.px, pa.x, alpha) : pa.x, sy = Math.abs(pa.y - pa.py) < 2 ? lerp(pa.py, pa.y, alpha) : pa.y; game.stairs.render(pa, sx, sy); FL.eyeA = pa; } const up9 = FL && FL.lift(pa, 1); game.views.render(rt, alpha); if (up9) FL.drop();
  // trazadoras
  const tr = R.tracers; tr.clear();
  for (const b of game.ballistics.list) { if (game.fx.covered(b.x, b.y, b.z) > 0) continue; const L = b.tracer ? 3.2 : 1.1, X = FL && b.well ? FL.eye(b.x, b.y, pa) : b.x; tr.lineStyle(b.tracer ? 0.05 : 0.018, b.tracer ? 0xff7a3a : 0xffe2b0, b.tracer ? 0.95 : 0.35); tr.moveTo(X - b.dx * L, b.y - b.dy * L); tr.lineTo(X, b.y); if (b.tracer) game.fx.light(X, b.y, 1.2, 3, [1, 0.45, 0.2], 1.2, 0.02, 1); }
  // rayos de Zeus: una línea quebrada que parpadea y se apaga
  if (game.bolts) { game.bolts = game.bolts.filter((b) => (b.t += rt) < 0.45); for (const b of game.bolts) { const k = b.t < 0.06 || (b.t > 0.12 && b.t < 0.2) ? 1 : 1 - b.t / 0.45; for (const [w, c, a] of [[0.55, 0x7f9cff, 0.22], [0.2, 0xb9ccff, 0.6], [0.07, 0xffffff, 1]]) for (const L of b.L) { tr.lineStyle(w * L.w, c, a * k); L.p.forEach((q, i) => (i ? tr.lineTo(...q) : tr.moveTo(...q))); } game.fx.light(b.x, b.y, 3, 30, [0.7, 0.8, 1], 7 * k, 0.03, 5); } }
  // luces del fotograma
  const lights = game.lights.concat(game.fx.lights); game.views.lamps(lights);
  for (const l of game.gunFx.update(Z ? null : pa, Z ? (zeus.nv ? 1 : 0) : game.nvK || 0)) lights.push(l);
  const torch = (a, int) => lights.push({ own: a === pa, beam: 1, x: a.lx + Math.cos(a.aim) * 0.5, y: a.ly + Math.sin(a.aim) * 0.5, z: a.muzzleZ, r: 34, color: [1, 0.96, 0.88], int, spot: [Math.cos(a.aim), Math.sin(a.aim), 0.992, 0.87], prio: 4 });
  for (const h of game.humans) if (h.flashlight && h.alive && !h.gone) torch(h, game.night ? 0.95 : 0.6);
  for (const h of game.hostiles) if (h.a._torchOn && !h.a.asleep && h.a.rig && Math.hypot(h.a.x - pa.x, h.a.y - pa.y) < 60) /* se vea o no quien la lleva: el haz asoma por la esquina antes que él */ torch(h.a, 0.75);
  // post
  const H = me.health, hitF = pc.hitDirs.length ? Math.max(...pc.hitDirs.map((h) => h.t)) / 1.6 : 0;
  const stunV = me.stunT > game.time ? clamp((me.stunT - game.time) / 3, 0, 1) * Math.min(1, 0.35 + me.stunK) : 0; // aturdido: todo blanco, y la vista vuelve poco a poco
  const post = { fx: [clamp(me.supp, 0, 1), clamp(H.painEff, 0, 1), Math.max(clamp((4200 - H.blood) / 1400, 0, 1), pc.dog ? pc.sniff * 0.85 : 0), Math.max(hitF, clamp(game.flashT || 0, 0, 1))], fx2: [0, clamp(me.supp * 0.6 + (H.blood < 3500 ? 0.5 : 0) + (game.flashT || 0) * 0.6 + stunV * 0.8, 0, 1), stunV > 0.75 ? 1 : stunV * stunV * 1.7, 0], grain: game.night ? 0.05 : 0.026 };
  // gas: la vista se nubla y se va el color. Con la máscara, nada de eso, pero se oye uno respirar y el visor recorta los lados
  { const k = me.alive ? me.gasK || 0 : 0; if (k > 0.02) { post.fx2[1] = Math.max(post.fx2[1], Math.min(1, k * 1.15)); post.fx2[2] = Math.max(post.fx2[2], k * (0.2 + 0.1 * Math.sin(game.time * 2.3))); post.fx[1] = Math.max(post.fx[1], k * 0.5); } document.body.classList.toggle('masc', !!(pa.mask && pa.alive && !Z)); game.audio.maskBreath?.(!!(me.mask && me.alive && !game.paused)); }
  if (!me.alive) post.fx = pa === me ? [0.4, 0, 1, 0] : [0, 0, 0.25, 0];
  if (!me.alive && pa !== me) post.fx2 = [0, 0, 0, 0]; if (Z) { post.fx = [0, 0, 0, 0]; post.fx2 = [0, 0, 0, 0]; }
  // la vista se adapta: a pleno sol en campo abierto la arena deslumbra mucho más que una calle con sombra
  if ((game.terr || game.zeus.env === 'noon') && (game.clock ? game.env.dark < 1 : !game.night)) { game.adT = (game.adT || 0) - rt; if (game.adT <= 0) { game.adT = 0.25; let b = 0, n = 0; for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) { const q = W.idx(cam.x + i * 4.5, cam.y + j * 4.5); if (q < 0) continue; n++; const m = W.gmat[q]; b += W.bid[q] ? 0.15 : W.top[q] > 1 ? 0.3 : m === 0 ? 1 : m === 1 || m === 9 || m === 2 ? 0.85 : 0.35; } game.adG = 1 - 0.5 * clamp(((n ? b / n : 0.5) - 0.42) / 0.45, 0, 1); } game.adE = (game.adE ?? game.adG) + (game.adG - (game.adE ?? game.adG)) * Math.min(1, rt * 1.6); game.adX = game.adE + (1 - game.adE) * (game.env.dark || 0); } else game.adX = 1;
  // visor nocturno: tarda un instante en encenderse; de día solo se ve un resplandor
  { const w = Z ? (zeus.nv ? 1 : 0) : pa.alive && pa.nvg ? 1 : 0; game.nvK = (game.nvK || 0) + (w - (game.nvK || 0)) * Math.min(1, rt * (w ? 7 : 12)); if (Math.abs(game.nvK - w) < 0.01) game.nvK = w; }
  // el ojo: adaptación a la oscuridad y al deslumbramiento
  { const dk = game.env.dark ?? (game.night ? 1 : 0), eye = game.eyeA || (game.eyeA = new Eye()), k = eye.update(rt, { dark: dk, nv: game.nvK, nvK: { amber: 0.55, white: 0.38 }[opts.nvg] || 0.3, indoor: W.indoor(pa.x, pa.y), own: pa.flashlight, x: pa.lx, y: pa.ly, lights, los: (x, y) => W.los(pa.lx, pa.ly, 1.5, x, y, 1.4) }); R.compShader.uniforms.uExpo = game.env.expo * game.adX * (Z ? (dk > 0.5 ? 1.7 : 0.82) : pa.alive ? k : lerp(1, 0.8, dk)); }
  const cuenta = R.timing();
  R.frame({ haze: game.gunFx.haze, time: game.time, flares: game.views.flares(), nv: [game.nvK, Math.cos(pa.aim), Math.sin(pa.aim), game.night ? 3.6 : 4.5], nvg: nvg(opts.nvg), lights, eye: Z || (pa.ride && pa.ride.z > 3) ? { x: cam.x, y: cam.y, z: 6, r: 150, all: 1 } : { x: pa.lx, y: pa.ly, z: pa.alive ? (pa.mount ? pa.mount.z + 0.35 : pa.eyeZ) : 0.5, r: (game.eyeR = lerp(game.eyeR || 66, sight(game, pa) + 4, Math.min(1, rt * 3))) }, post }); cuenta && cuenta();
  game.flo9 = 0; if (FL) xfade.frame(R, pa, FL, dt);
  R.adaptive(game.dtMs);
  game.audio.update(rt, { listener: Z ? { x: cam.x, y: cam.y } : { x: pa.x, y: pa.y }, indoor: !Z && W.indoor(pa.x, pa.y), night: game.night, trees: game.trees, player: me.alive ? { breath: pc.breath, heart: clamp((4300 - H.blood) / 1500, 0, 1) + (H.pain > 0.6 ? 0.3 : 0) } : { breath: 0, heart: 0 } });
  if (!game.paused) { game.hud.update(rt, inp); game.medUI.update(); game.invUI.update(); game.libUI?.update(); }
  if (game.mapOpen) game.hud.showMap(true); zeus.frame(dt);
}
// lo que no es de una partida sino del programa: lo que main.js ha colgado de `game` y lo que escucha de ella. Se repone al empezar otra (clean)
const EVS = {}; for (const k in game.events.h) { const L = game.events.h[k].slice(game.h0[k] || 0); if (L.length) EVS[k] = L; }
const KEEP = {}; for (const k of ['wires', 'puzzle', 'onInput', 'giveOrder', 'askEvac', 'askLead', 'askFire', 'mapShut', 'openLib', 'openRadio', 'askLib', 'askSupport']) KEEP[k] = game[k];
