// La milicia de noche: a oscuras casi no ve, y con linterna ve lo que alumbra.
import { informe } from './comprobar.mjs';
import { partida, pasos, NIGHT } from './headless.mjs';
import { beamOn } from '../js/sim/ai.js';
const D = Math.hypot;
export default function () {
  const R = informe('Milicia de noche');
  const monta = (env) => { const g = partida({ seed: 77, env }), P = g.player.a, W = g.world; for (const m of g.squad) { m.a.ghost = true; m.roe = 'hold'; } for (const h of g.hostiles.slice(1)) { h.a.health.dead = true; h.a.die(0, null); } g.lights = []; const h = g.hostiles[0]; P.god = 1;
    // un pasillo recto y despejado de 60 m en el mapa
    let L = null; for (let k = 0; k < 9000 && !L; k++) { const x = 15 + (k * 7.31) % (W.wm - 90), y = 5 + (k * 3.77) % (W.hm - 10); let ok = true; for (let d = 0; d <= 60 && ok; d += 1) if (W.indoor(x + d, y) || W.top[W.idx(x + d, y)] > 0.1 || W.top[W.idx(x + d, y + 0.4)] > 0.1) ok = false; if (ok && W.los(x, y, 1.6, x + 60, y, 0.7)) L = [x, y]; } return { g, P, h, L }; };
  const E = monta(NIGHT), { g, P, h, L } = E; R.si(g.night && !!L, 'hay un tramo recto y despejado donde probar', L && L.map((v) => v.toFixed(0)).join());
  // cuánto tarda en verte a d metros (99: no te ve en 12 s)
  const ve = (d, o = {}, Q = E) => { const { g, P, h, L } = Q; Object.assign(h, { state: 'alert', stateT: 0, alertT: 99, alertGoal: null, defend: null, know: null, stim: null, tgt: null, visible: false, path: null, morale: 1 }); h.dets.clear(); h.a.torch = false; let t = 0; for (; t < 720; t++) { h.path = null; h.a.x = h.a.px = L[0]; h.a.y = h.a.py = L[1]; h.a.vx = h.a.vy = 0; h.a.aim = o.off || 0; P.x = P.px = L[0] + d; P.y = P.py = L[1]; P.crouch = !!o.agachado; g.inp.crouch = !!o.agachado; P.flashlight = !!o.luz; P.aim = o.cara ? Math.PI : 0; if (o.tira && t % 6 === 0) { P.litT = 0.15; P.lastShot = g.time; } h.a._torchOn = !!o.linterna; h.a.torch = !!o.linterna; P.beamL = o.linterna ? beamOn(g, P) : 0; h.state = 'alert'; h.know = null; h.perceive(1 / 60); g.time += 1 / 60; if (P.litT > 0) P.litT -= 1 / 60; if (h.visible) break; } return t < 720 ? t / 60 : 99; };
  const o6 = ve(6), o14 = ve(14), o25 = ve(25), a9 = ve(9, { agachado: 1 }), l14 = ve(14, { linterna: 1 }), l25 = ve(25, { linterna: 1 }), l25f = ve(25, { linterna: 1, off: 0.7 }), l40 = ve(40, { linterna: 1 }), s40 = ve(40, { luz: 1, cara: 1 }), f40 = ve(40, { tira: 1 }), T = (v) => (v > 90 ? 'no' : v.toFixed(1) + ' s');
  R.si(o6 < 6, 'a oscuras te ve si estás cerca', `6 m: ${T(o6)}`); R.si(o14 > 90 && o25 > 90 && a9 > 90, 'más lejos no, ni a 9 m si estás agachado y quieto', `14 m: ${T(o14)}, 25 m: ${T(o25)}, 9 m agachado: ${T(a9)}`);
  R.si(l14 < 4 && l25 < 9 && l14 < l25, 'con la linterna te ve si te da el haz, y tarda más cuanto más lejos', `14 m: ${T(l14)}, 25 m: ${T(l25)}`); R.si(l25f > 90 && l40 > 90, 'si el haz no te da, o no llega, no', `de lado: ${T(l25f)}, 40 m: ${T(l40)}`);
  R.si(s40 < 12, 'tu linterna encendida te delata de lejos', `40 m: ${T(s40)}`); R.si(f40 < 12, 'y los fogonazos también', `40 m: ${T(f40)}`);
  { const N = monta(undefined), d30 = ve(30, {}, N); R.si(!N.g.night && d30 < 12, 'de día sigue viendo como antes', `30 m: ${T(d30)}`); }
  // apunta la linterna hacia donde cree que estás
  { h.a.torch = true; Object.assign(h, { state: 'alert', stateT: 1, alertT: 99, path: null }); h.dets.clear(); P.x = P.px = L[0] + 50; P.y = P.py = L[1] + 3; P.flashlight = false; P.litT = 0; P.lastShot = -99; h.a.aim = 2.5; h.home = { x: L[0], y: L[1], dir: 2.5 }; let mx = 0, vis = 0, sw = [9, -9]; for (let k = 0; k < 60 * 12; k++) { h.path = null; h.a.x = L[0]; h.a.y = L[1]; h.state = 'alert'; h.stateT = 2; h.alertGoal = null; h.know = { x: L[0] + 24, y: L[1] + 1, vx: 0, vy: 0, t: g.time, seen: false, conf: 0.4 }; pasos(g, 1); if (k > 180) { const q = Math.atan2(Math.sin(h.a.aim), Math.cos(h.a.aim)); mx = Math.max(mx, Math.abs(q)); sw = [Math.min(sw[0], q), Math.max(sw[1], q)]; vis += h.a._torchOn ? 1 : 0; } } R.si(vis > 400 && mx < 1.1 && sw[1] - sw[0] > 0.3, 'con linterna, alumbra hacia donde cree que estás y barre a los lados', `de ${(sw[0] * 57.3).toFixed(0)}° a ${(sw[1] * 57.3).toFixed(0)}°`); }
  return R.fin();
}
