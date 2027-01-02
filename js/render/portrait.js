// Retratos de lo que se puede poner o pedir: el mismo dibujo que sale en la partida (personajes con su arma, vehículos, objetos y construcciones
// enteras), con su sombra, sacado a un lienzo. Se hacen una vez y se guardan. Los usan los paneles de Zeus y la radio.
import { Rig, GUNS } from './rig.js';
import { bodyShadow } from './shade.js';
import { DogRig } from './dogRig.js';
import { VehicleView } from './vehicles.js';
import { TubeView } from './firesView.js';
import { EmplacementView, drawDShK } from './views.js';
import { paintProp, TPPM } from './paint.js';
import { makeKit, lookType } from '../sim/kit.js';
import { MONO } from '../sim/raid.js';
import { Vehicle } from '../sim/vehicle.js';
import { VehicleGun, Turret } from '../sim/turret.js';
import { Emplacement } from '../sim/emplacements.js';
import { UNITS, GROUPS, COMPS } from '../sim/zeusCat.js';
import { CAT } from '../world/props.js';
let CASE = null; // el caso de la partida: de él salen la ropa de los sospechosos y los colores de los coches
const PX = window.PIXI, memo = new Map(), SUN = [0.5, -0.3], TURN = -0.42;
function hull(I) { I.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), out = []; for (let k = 0; k < 2; k++) { const n = out.length; for (const p of k ? I.slice().reverse() : I) { while (out.length >= n + 2 && X(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop(); out.push(p); } out.pop(); } return out.flat(); }
// un escenario aparte, con las mismas capas que el del juego
export function stage(g) {
  const L = () => new PX.Container(), R = { lowShadow: L(), actorShadow: L(), lowProps: L(), lowTop: L(), lowActors: L(), highPart: L(), highStatic: L(), view0: null, flat: 1, addStatic() {} }, root = L(), fx = { spawn() {}, light() {}, decal() {}, dustStep() {}, T: g.fx.T }; R.lowActors.sortableChildren = true; R.actorShadow.filters = [new PX.AlphaFilter(0.42)]; root.addChild(R.lowShadow, R.lowProps, R.actorShadow, R.lowTop, R.lowActors, R.highPart, R.highStatic);
  const f = { renderer: R, sunShadow: SUN, night: false, time: 1, fx, audio: null, actors: [], humans: [], player: { a: { x: 1e6, y: 1e6, team: 0 } }, seeAll: true, zeus: null, cargo: null, world: null, emplacements: [], wind: [0, 0] }; return { root, R, f };
}
function man(S, u, x, y, dir, seed) {
  if (UNITS[u].dog) { const R = new DogRig({ b: 0, c: 0, n: '' }); for (let i = 0; i < 6; i++) R.update({ x, y, aim: dir, look: 0.35, vx: 0, vy: 0, dt: 0.3 }); S.R.lowActors.addChild(R.root); R.root.zIndex = 10; R.shadow.position.set(x, y); bodyShadow(R.shadow, R, SUN, 1); R.shadow.tint = 0; S.R.actorShadow.addChild(R.shadow); return; }
  const U = UNITS[u], civ = U.side === 2, kit = makeKit(U.u || (U.op ? lookType(U.side === 1, Object.assign({}, CASE && CASE.style === 'mono' && (U.crim || U.mono) ? MONO : {}, U.lo, U.vest ? { vest: 1 } : {})) : civ ? 'civil' : U.side ? 'militia' : 'operator'), seed, U.r || null), gun = civ ? 'm4' : U.x === 'rpg7' ? 'rpg' : U.w; if (!civ && kit.nvg) kit.nvg = 0; const R = new Rig(kit, gun); for (let i = 0; i < 4; i++) R.update({ x, y, aim: dir, vx: 0, vy: 0, crouch: false, ads: false, sprint: false, reload: -1, empty: false, recoil: 0, dt: 0.4, act: null, low: false });
  S.R.lowActors.addChild(R.root); R.root.zIndex = 10; R.shadow.position.set(x, y); bodyShadow(R.shadow, R, SUN, 1, civ ? null : GUNS[gun]); R.shadow.tint = 0; S.R.actorShadow.addChild(R.shadow);
}
function car(S, k, x, y, dir) { const v = new Vehicle(S.f, { type: k, x, y, h: dir, color: 0, id: 1 }); v.guns = v.def.guns.map((q, i) => { const M = new (q.coax ? Turret : VehicleGun)(S.f, v, i); M.sync && M.sync(true); return M; }); const w = new VehicleView(S.f, v, drawDShK); w.render(0, 1); }
function thing(S, k, x, y, rot, i = 0) {
  if (k.startsWith('e:')) { const w = new EmplacementView(S.f, new Emplacement(S.f, { id: 1, kind: k.slice(2), x, y, dir: rot })); w.render(); return; }
  if (k === 't:mort') { const M = { x, y, aim: rot, face: rot, side: 0, stock: { he: 16, smk: 4, ill: 2 }, left: 22, kick: 0, el: 1.2, dead: false, q: [], user: null, get mid() { return [x, y]; } }; const w = new TubeView(S.f, M); w.render(); return; }
  if (k === 'n:mine' || k === 'n:trap') { const s = new PX.Graphics(); s.beginFill(0, 0.35).drawCircle(0.02, 0.02, 0.17).endFill().beginFill(0x5b6242).drawCircle(0, 0, 0.16).endFill().beginFill(0x474d33).drawCircle(0, 0, 0.1).endFill().beginFill(0x2c3020).drawCircle(0, 0, 0.045).endFill(); s.position.set(x, y); S.R.lowProps.addChild(s); return; }
  const d = CAT[k]; if (!d) return; const art = paintProp({ type: k, x, y, rot, v: 3 + i, def: d, pais: CASE && CASE.unit }), put = (c, to) => { const s = new PX.Sprite(PX.Texture.from(c)); s.anchor.set(0.5); s.scale.set(1 / TPPM); s.position.set(x, y); s.rotation = rot; to.addChild(s); };
  if (d.h > 0.25) { const c = Math.cos(rot), s = Math.sin(rot), w = d.w / 2, e = (d.circle ? d.w : d.d) / 2, h = Math.min(3, d.h), P = [[-w, -e], [w, -e], [w, e], [-w, e]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]), G = new PX.Graphics(); G.beginFill(0, 0.32).drawPolygon(hull(P.concat(P.map(([a, b]) => [a + SUN[0] * h * 0.7, b + SUN[1] * h * 0.7])))).endFill(); if (!d.circle) S.R.lowShadow.addChild(G); }
  if (art.low) put(art.low, S.R.lowProps); if (art.high) put(art.high, S.R.highStatic);
}
function build(S, t, k) {
  if (t === 'unit') man(S, k, 0, 0, 0.5, k.length * 7 + k.charCodeAt(k.length - 1));
  else if (t === 'veh') car(S, k, 0, 0, TURN);
  else if (t === 'prop') thing(S, k, 0, 0, k[1] === ':' ? -0.5 : 0);
  else if (t === 'comp') COMPS[k].L.forEach(([q, x, y, r], i) => thing(S, q, x, y, r || 0, i));
  else if (t === 'group') { const G = GROUPS[k], n = G.u.length; if (G.v) { car(S, G.v, 0, 0, TURN); const m = Math.min(n, 9), c = Math.cos(TURN), s = Math.sin(TURN), y0 = G.v === 'bmp1' ? 2.6 : 2.1; for (let i = 0; i < m; i++) { const a = (i - (m - 1) / 2) * 0.95, b = y0; man(S, G.u[i], a * c - b * s, a * s + b * c, TURN + 1.05, i * 13 + 5); } } else { (G.e || []).forEach(([e], i) => thing(S, 'e:' + e, i * 2.6, -1.7, -0.5, i)); const q = n > 2 ? Math.ceil(n / 2) : n; G.u.forEach((u, i) => man(S, u, (i % q) * 1.25 + Math.floor(i / q) * 0.35, Math.floor(i / q) * 1.15, 0.55, i * 13 + 5)); } }
}
// lienzo de w × h píxeles con el retrato encajado; m: metros que abarca de ancho (para la regla)
export function portrait(g, t, k, w, h) {
  CASE = g.case || null; const key = [t, k, w, h, CASE ? CASE.unit + CASE.style : ''].join(); let c = memo.get(key); if (c) return c; const S = stage(g); try { build(S, t, k); } catch (e) { console.warn('Sin retrato de ' + k, e); } const B = S.root.getLocalBounds(), pad = Math.min(w, h) * 0.08, z = Math.min((w - pad * 2) / Math.max(0.3, B.width), (h - pad * 2) / Math.max(0.3, B.height), t === 'unit' ? 300 : 999); c = document.createElement('canvas'); c.width = w; c.height = h; c.m = w / z; c.z = z;
  if (B.width > 0) { const box = new PX.Container(), rt = PX.RenderTexture.create({ width: w, height: h, resolution: 1, multisample: 4 }); S.root.scale.set(z); S.root.position.set(w / 2 - (B.x + B.width / 2) * z, h / 2 - (B.y + B.height / 2) * z); box.addChild(S.root); const R = g.renderer.R; R.render(box, { renderTexture: rt, clear: true }); if (R.framebuffer.blit && rt.framebuffer.multisample) { try { R.framebuffer.blit(); } catch (e) {} } c.getContext('2d').drawImage(R.extract.canvas(rt), 0, 0); rt.destroy(true); box.destroy({ children: true }); }
  memo.set(key, c); if (memo.size > 260) memo.delete(memo.keys().next().value); return c;
}
// en una lista larga se hacen de uno en uno, para no parar el juego
const Q = []; let busy = 0;
export function later(f) { Q.push(f); if (busy) return; busy = 1; const go = () => { const t = performance.now(); while (Q.length && performance.now() - t < 7) Q.shift()(); if (Q.length) requestAnimationFrame(go); else busy = 0; }; requestAnimationFrame(go); }
