// Tirones y descuadres en red, sin navegador. Uno corre a 5 m/s en una máquina que se atasca cada pocos segundos, por una conexión con retardo variable y
// pérdidas; se mide cómo se ve en la otra. Después, un invitado con retraso dispara a alguien que corre: tiene que dar donde él lo ve.
import { informe } from './comprobar.mjs';
import { Play, around, pace, coast, glide } from '../js/net/clock.js';
import { RNG } from '../js/core/util.js';
import { red } from './enlace.mjs';
import { pasos } from './headless.mjs';
const DT = 1 / 60;
// q: { lag, jit, loss, atasco (s cada 4 s) } · viejo: colchón fijo de 75 ms y hora de la partida, como era antes
function mide(q, viejo) {
  const r = new RNG(7), Q = [], B = [], P = new Play(), a = {}; let g = 0, lost = 0, snap = 0, stuck = 0, off, px = null, mal = 0, quieto = 0, n = 0, peor = 0; const X = (t) => t * 5;
  for (let t = 0; t < 60; t += DT) {
    if (Math.floor(t / 4) !== Math.floor((t - DT) / 4)) stuck = q.atasco; if (stuck > 0) { stuck -= DT; lost += DT; } else { g += DT; snap -= DT; if (snap <= 0) { snap = 0.05; if (r.next() >= q.loss) Q.push([t + q.lag + r.next() ** 3 * q.jit, { t: viejo ? g : g + lost, x: X(g), y: 0, vx: 5, vy: 0 }]); } }
    for (let i = 0; i < Q.length; i++) if (Q[i][0] <= t) { const s = Q.splice(i--, 1)[0][1]; if (viejo) { const o = s.t - t; off = off === undefined || o > off ? o : off + (o - off) * 0.02; } else P.recv(s.t, t); if (!B.length || s.t > B[B.length - 1].t) B.push(s); if (B.length > 12) B.shift(); }
    P.step(DT, t); if (!B.length) continue; const rt = viejo ? t + off - 0.075 : P.t, [s0, s1, k] = around(B, rt), ext = s0 === s1; let x = ext ? s1.x + 5 * (viejo ? Math.max(0, Math.min(0.25, rt - s1.t)) : coast(rt - s1.t)) : s0.x + (s1.x - s0.x) * k; if (!viejo) x += glide(a, x, 0, pace(s0, s1)[0], 0, ext && rt > s1.t, P.snap, DT).ex;
    if (px !== null && t > 3) { const d = x - px; n++; if (d < -0.06 || d > 0.25) { mal++; peor = Math.max(peor, Math.abs(d)); } else if (d < 0.01) quieto++; } px = x;
  }
  return { mal, quieto: +(quieto * DT).toFixed(1), peor: +peor.toFixed(2), col: Math.round(P.delay * 1000) };
}
export default function () {
  const R = informe('Tirones y descuadres en red');
  for (const [n, q] of [['fibra, sin atascos', { lag: 0.02, jit: 0.015, loss: 0, atasco: 0 }], ['fibra, y el anfitrión se atasca un cuarto de segundo cada cuatro', { lag: 0.03, jit: 0.03, loss: 0.01, atasco: 0.25 }], ['wifi floja: hasta 120 ms de variación y 5 % de pérdidas', { lag: 0.05, jit: 0.12, loss: 0.05, atasco: 0.1 }], ['por servidor de retransmisión', { lag: 0.09, jit: 0.2, loss: 0, atasco: 0.15 }]]) { const v = mide(q, true), w = mide(q); R.si(w.mal <= 3 && w.mal <= v.mal && w.quieto <= v.quieto + 0.01 + q.atasco * 16, `${n}`, `saltos de más de 6 cm por minuto ${v.mal} → ${w.mal} (el peor, ${v.peor} → ${w.peor} m) · parado ${v.quieto} → ${w.quieto} s · colchón ${w.col} ms`); }
  // el mundo entero se manda al entrar y solo si algo se descuadra: hacerlo a cada rato es un tirón cada vez
  for (const o of [{ map: 'proc' }, { map: 'proc', mode: 'rescate', seed: 777 }]) { const C = red(2, Object.assign({ lag: 0.06, loss: 0.02 }, o)); try { C.pasos(60 * 45); const [H, A] = C.G; R.si(A.net.syncs <= 2 && H.civs.length === A.civs.length, `${o.mode || 'barrio'}: el invitado tiene a todo el mundo y no hay que repetirle la partida`, `${A.net.syncs} veces en 45 s, ${A.civs.length} vecinos`); } finally { C.fin(); } }
  // la carga del invitado en Karzhán
  { const C = red(2, { map: 'karz', lag: 0.06, loss: 0 }), [H, A] = C.G; try { const me = A.player.a, p = H.zeus.spot(me.x + 60, me.y + 60), q = H.zeus.put('ammo_dump', p[0], p[1], 0); C.pasos(180); const va = (d) => { me.x = me.px = p[0]; me.y = me.py = p[1] + d; }; va(1.9); C.pasos(60); const o = A.demo.acts(me)[0]; if (o) A.net.toHost({ t: 'opact', id: o.id, by: me.id }); C.pasos(30); const dos = A.demo.acts(me).length; va(-45); C.pasos(60 * 16); R.si(o && !dos && H.brokenIds.has(q.id) && A.brokenIds.has(q.id), 'un invitado coloca la carga en un polvorín de Karzhán y vuela para los dos', o ? o.l : 'no se ofrece'); } finally { C.fin(); } }
  // disparar a quien corre, con 120 ms de retardo por trayecto
  const C = red(2, { map: 'karz', lag: 0.12, loss: 0 }), [H, A] = C.G; try {
    const me = A.player.a, yo = H.humans.find((h) => h.owner === 1); let ok = 0, sin = 0; const N = 12, prueba = (comp) => {
      let hits = 0; for (let k = 0; k < N; k++) {
        const x0 = me.x + 26, y0 = me.y - 6, ai = H.spawnHostile({ sq: 'blanco', x: x0, y: y0, dir: 0, wpn: 'akm', st: 'idle' }), a = ai.a; ai.act = () => {}; ai.update = () => {}; a.health.p.thorax = a.health.max.thorax = 1e4; const h0 = H.events; let d = 0; const f = (q, s) => { if (q === a && s === yo) d++; }; h0.on('hit', f); let y = y0; const mueve = () => { y += 4.5 * DT; a.px = a.x; a.py = a.y; a.x = x0; a.y = y; a.vx = 0; a.vy = 4.5; };
        C.pasos(50, mueve); const b = A.net.byId.get(a.id); const ox = me.x + 1, oy = b.y, m = { w: 'm4', am: 'm855', ox, oy: b.y + 4.5 * (25 / 900), z: 1.2, mx: ox, my: oy, a: 0, p: [[0, 0, 1]], mf: 1, mt: -1, snd: 'm4' }; if (comp) A.net.localFire(me, m); else A.net.send(Object.assign({ t: 'fire', o: me.id }, m)); C.pasos(40, mueve); if (d) hits++; H.zeus.gone(a); C.pasos(4);
      } return hits; };
    ok = prueba(true); sin = prueba(false); R.si(ok >= N - 1 && sin <= 2, 'un invitado con retraso apunta a alguien que corre: le da donde lo ve', `${ok} de ${N}; sin compensar, ${sin}`);
  } finally { C.fin(); } R.igual(C.errores.slice(0, 3), [], 'sin errores'); void pasos; return R.fin();
}
