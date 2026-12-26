// Cooperativo sin navegador: anfitrión e invitados completos (sim/ + net/) unidos por un cable de mentira con retardo y
// pérdida de instantáneas. Reloj simulado: un minuto de juego se prueba en segundos. Aquí se comprueba el territorio.
import { informe } from './comprobar.mjs';
import { pasos, mandos, SQUAD, DUSK, DT } from './headless.mjs';
import { piloto, inmortal } from './andar.mjs';
import { newGame, buildWorld, deploy, stepWorld, issueOrder } from '../js/sim/game.js';
import { NetGame } from '../js/net/net.js';
import { digest, sameDigest } from '../js/net/state.js';
import { F_GLASS } from '../js/world/grid.js';
import { Territory } from '../js/world/territory.js';
import { mkItem } from '../js/sim/items.js';
import { RNG, seedSim } from '../js/core/util.js';
export function red(n, { seed = 4242, map = 'terr', lag = 0.05, loss = 0.05, inicio, size, war, mode, entry, roster: ros } = {}) {
  const real = performance.now.bind(performance), C = { t: 0, q: [], rx: new RNG(4), bytes: 0, json: 0, errores: [] }; performance.now = () => C.t * 1000; const ce = console.error; console.error = (...a) => { C.errores.push(a.map((e) => (e && e.stack) || e).join(' ')); };
  const roster = ros || Array.from({ length: n }, (_, i) => ({ name: 'J' + (i + 1), role: ['rifle', 'medic', 'mg', 'gren'][i] })), G = [], T = [];
  const cable = (a, b) => ({ idx: b, send: (m) => { const s = JSON.stringify(m); if (a === 0) C.json += s.length; C.q.push([C.t + lag, () => { const L = T[b].links.find((l) => l.idx === a); T[b].on.msg(L, JSON.parse(s)); }]); }, sendBin: (d) => { if (a === 0) C.bytes += d.byteLength; if (C.rx.next() < loss) return; const c = d.slice(0); C.q.push([C.t + lag, () => { const L = T[b].links.find((l) => l.idx === a); T[b].on.bin(L, c); }]); } });
  for (let i = 0; i < n; i++) { const t = { on: {}, links: i ? [cable(i, 0)] : [], list() { return this.links; }, broadcast(m, ex) { for (const L of this.links) if (L !== ex) L.send(m); }, binGroups() { return this.links.map((L) => ({ links: [L], send: (b) => L.sendBin(b) })); }, destroy() {} }; T.push(t); } for (let i = 1; i < n; i++) T[0].links.push(cable(0, i));
  const hooks = { lost() {}, checkEnd() {}, loadedChanged() {}, go() {}, markAck() {}, order: (type, x, y, by, o) => issueOrder(G[0], type, x, y, by, o), end() {} };
  for (let i = 0; i < n; i++) { const g = newGame({ diff: 'veterano' }); g.mode = mode; g.entry = entry; g.net = new NetGame(g, T[i], roster, i, hooks); buildWorld(g, { map, seed, env: DUSK, size, war }); if (g.stream) { if (inicio) Object.assign(g.terr.start, inicio); g.stream.prime(g.terr.start.x, g.terr.start.y); } deploy(g, { roster, me: i, client: i > 0, squadRoles: SQUAD }); g.net.attach(); g.inp = mandos(); g.inp.wx = g.player.a.x - 9; g.inp.wy = g.player.a.y; g.running = true; inmortal(g.player.a); G.push(g); if (i) g.net.toHost({ t: 'loaded' }); }
  C.reparte = () => { for (let k = 0; k < C.q.length; k++) if (C.q[k][0] <= C.t) { const f = C.q[k][1]; C.q.splice(k--, 1); f(); } };
  C.pasos = (N, antes) => { for (let i = 0; i < N; i++) { C.t += DT; C.reparte(); antes && antes(i); for (const g of G) { stepWorld(g, DT, g.inp); g.inp.press.clear(); } } };
  C.fin = () => { performance.now = real; console.error = ce; }; C.G = G; C.pasos(30); return C;
}
const lleva = (g, x, y) => { const a = g.player.a; a.x = a.px = x; a.y = a.py = y; };
const quien = (H, g) => H.humans.find((h) => h.owner === g.net.me);
export default function () {
  const R = informe('Cooperativo en territorio, sin navegador'), T0 = new Territory(4242), pobl = T0.sites.filter((s) => s.kind === 'town').sort((a, b) => b.r[0] - a.r[0]), [este, oeste] = pobl, E = [este.r[2] - 60, este.r[1] + este.ay], O = [oeste.r[0] + 60, oeste.r[1] + oeste.ay];
  const C = red(3), [H, A, B] = C.G; try {
    const igual = (g) => sameDigest(digest(H, H.net), digest(g, g.net)), mil = (g) => g.actors.filter((a) => a.team === 1 && a.alive && !a.asleep);
    // comparación de lo que ve el invitado con lo que hay en el anfitrión, a menos de r metros de él
    const compara = (g, r = 90) => { const me = g.player.a; let n = 0, falta = 0, peor = 0; for (const a of H.actors) { if (a.team !== 1 || !a.alive || Math.hypot(a.x - me.x, a.y - me.y) > r) continue; n++; const b = g.net.byId.get(a.id); if (!b || b.asleep || b.alive !== a.alive) { falta++; continue; } peor = Math.max(peor, Math.hypot(a.x - b.x, a.y - b.y)); } return { n, falta, peor }; };
    C.pasos(120); R.si(igual(A) && igual(B), 'mismo trozo: los tres empiezan con el mismo mundo', `${H.world.slots.size}/${A.world.slots.size}/${B.world.slots.size} trozos`);
    lleva(A, ...E); C.pasos(60 * 8); { const c = compara(A); let k = 0; while (!igual(A) && k++ < 20) C.pasos(3); /* una puerta que se abre justo ahora tarda 50 ms en llegar: hasta un segundo */ R.si(c.n > 4 && !c.falta && c.peor < 1.2 && igual(A), 'un invitado se va a otra zona: el anfitrión crea a su milicia y le llega', `${c.n} milicianos a menos de 90 m, desfase máximo ${c.peor.toFixed(2)} m; puertas iguales tras ${k * 50} ms`); }
    lleva(B, ...O); C.pasos(60 * 8); { const a = compara(A), b = compara(B); R.si(a.n > 0 && b.n > 4 && !a.falta && !b.falta && Math.max(a.peor, b.peor) < 1.2, 'tres jugadores en tres zonas separadas, cada uno con sus combates', `${H.world.slots.size} trozos en el anfitrión, ${A.world.slots.size} y ${B.world.slots.size} en los invitados; ${b.n} milicianos junto al tercero, desfase ${Math.max(a.peor, b.peor).toFixed(2)} m`); }
    R.si(!H.world.loadedAt(640, 60) && !A.world.loadedAt(...O) && !B.world.loadedAt(...E), 'nadie carga lo que no necesita'); { const a = quien(H, A), b = quien(H, B); R.si(Math.hypot(a.x - A.player.a.x, a.y - A.player.a.y) < 0.2 && Math.hypot(b.x - B.player.a.x, b.y - B.player.a.y) < 0.2, 'las posiciones de los jugadores son globales y coinciden a cientos de metros'); }
    // cambios hechos por uno mientras los demás no tienen ese terreno
    const g = A, a = g.player.a, d = g.doors.list.filter((q) => !q.open && !q.locked && q.kind === 'door').sort((p, q) => Math.hypot(p.cx - a.x, p.cy - a.y) - Math.hypot(q.cx - a.x, q.cy - a.y))[0]; const n = g.world.nearestNav(d.cx + (d.o === 'h' ? 0 : 0.8), d.cy + (d.o === 'h' ? 0.8 : 0), 4); lleva(A, ...g.world.navXY(n)); C.pasos(30); g.doors.toggle(d, a); C.pasos(30); R.si(H.doors.get(d.idx).open && B.doors.log.get(d.idx)?.[0] === 1 && !B.doors.get(d.idx), 'un invitado abre una puerta: el anfitrión la abre, y al otro invitado (sin ese trozo) le queda anotado');
    let ci = -1; const W = H.world; W.rect(a.x - 40, a.y - 40, a.x + 40, a.y + 40, (i) => { if (ci < 0 && W.flag[i] & F_GLASS) ci = i; }); const gid = W.gid(ci); H.breakGlassCell(ci); const pr = [...H.refs.values()].filter((p) => Math.hypot(p.x - a.x, p.y - a.y) < 60)[0]; H.breakProp(pr.id); H.net.send({ t: 'prop', k: pr.id }); A.loot.drop(a.x + 0.5, a.y, mkItem('bandage'));
    const vict = mil(H).filter((q) => Math.hypot(q.x - a.x, q.y - a.y) < 110)[0]; vict.die(0, quien(H, A)); C.pasos(90); R.si(!(A.world.flag[A.world.fromGid(gid)] & F_GLASS) && !A.net.byId.get(vict.id).alive && A.brokenIds.has(pr.id) && igual(A) && igual(B), 'cristal, objeto, bolsa y baja: los tres mundos dicen lo mismo aunque no compartan zona', `${H.loot.list.length} bolsas`);
    lleva(B, a.x + 2, a.y); C.pasos(60 * 10); { const c = compara(B), dB = B.doors.get(d.idx); R.si(dB && dB.open && !(B.world.flag[B.world.fromGid(gid)] & F_GLASS) && !B.net.byId.get(vict.id).alive && B.loot.list.length === H.loot.list.length && !c.falta && igual(B), 'el otro invitado llega a la zona cambiada y la encuentra como está', `${c.n} milicianos vivos cerca, desfase ${c.peor.toFixed(2)} m`); }
    // los tres cruzan fronteras a la vez, en marcha normal
    const P = C.G.map((q, i) => { const p = piloto(q, q.player.a, q.inp); lleva(q, este.r[2] + 60, E[1] + i * 1.4); return p; }); C.pasos(60 * 6); P.forEach((p) => { p.lx = undefined; p.ir(este.r[0] - 40, E[1]); }); const kk = C.G.map(() => new Set()), dif = []; let salto = 0; const pp = C.G.map((q) => [q.player.a.x, q.player.a.y]);
    C.pasos(60 * 45, (i) => { P.forEach((p) => p.paso()); C.G.forEach((q, j) => { const m = q.player.a; salto = Math.max(salto, Math.hypot(m.x - pp[j][0], m.y - pp[j][1])); pp[j] = [m.x, m.y]; kk[j].add(q.world.keyAt(m.x, m.y)); }); if (i % 60 === 0) for (const q of [A, B]) { const h = quien(H, q); dif.push(Math.hypot(h.x - q.player.a.x, h.y - q.player.a.y)); } });
    R.si(kk.every((s) => s.size >= 3) && salto < 0.2 && Math.max(...dif) < 1.6 && !H.stream.wait.size, 'los tres cruzan fronteras a la vez corriendo: sin saltos', `${kk.map((s) => s.size).join(', ')} trozos pisados; desfase máximo del anfitrión ${Math.max(...dif).toFixed(2)} m (retardo de 125 ms a la carrera)`); C.pasos(180); for (let k = 0; k < 6 && !(igual(A) && igual(B)); k++) C.pasos(20); /* un aviso puede ir de camino */ R.si(igual(A) && igual(B), 'y el estado sigue siendo el mismo', `${A.net.syncs}/${B.net.syncs} puestas al día completas pedidas en ${(C.t / 60).toFixed(1)} min`);
    // un aviso perdido se recupera solo
    const o = [...B.doors.log.keys()][0]; B.doors.log.set(o, [B.doors.log.get(o)[0] ? 0 : 1, 0, -1, 1]); for (const id of [...B.net.byId.keys()].filter((i) => B.net.byId.get(i).team === 1).slice(-3)) { const m = B.net.byId.get(id); B.net.byId.delete(id); B.actors.splice(B.actors.indexOf(m), 1); } const s0 = B.net.syncs; R.si(!igual(B), 'mundo de un invitado estropeado a propósito (una puerta y tres milicianos)'); C.pasos(60 * 6); for (let k = 0; k < 6 && !igual(B); k++) C.pasos(20); /* un aviso puede ir de camino */ R.si(igual(B) && B.net.syncs === s0 + 1, 'el resumen lo detecta y una puesta al día lo arregla');
    // desconexión
    H.net.onDrop(H.net.T.list()[1], 'prueba'); C.pasos(60 * 4); R.si(!H.humans.find((h) => h.owner === 2).alive || H.humans.find((h) => h.owner === 2).gone, 'un jugador se desconecta: su zona deja de cargarse', H.world.slots.size + ' trozos');
    R.nota(`tráfico del anfitrión hacia dos invitados: ${(C.bytes / C.t / 1024).toFixed(1)} KB/s de instantáneas y ${(C.json / C.t / 1024).toFixed(1)} KB/s de mensajes`);
  } finally { C.fin(); }
  R.igual(C.errores.slice(0, 3), [], 'ningún error en los mensajes');
  return R.fin();
}
