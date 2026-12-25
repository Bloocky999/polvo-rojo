// Lo que Zeus cambia desde el mapa grande de Karzhán: sectores, barrios, polvorines, bases, posiciones y territorio pintado. Sin navegador.
import { informe } from './comprobar.mjs';
import { partida, pasos } from './headless.mjs';
import { inmortal } from './andar.mjs';
import { ctrl, sources, paintOf, packPaint, ZN } from '../js/war/line.js';
const D = Math.hypot;
export default function () {
  const R = informe('Zeus: cambiar la guerra desde el mapa'), g = partida({ map: 'karz' }), L = g.lib, E = L.edit, Z = g.zeus, T = g.terr, s = L.s; inmortal(g.player.a); for (const m of g.squad) inmortal(m.a); Z.use(); Z.on = true; const ojo = (x, y, n = 240) => { Z.eye = { x, y }; g.stream.prime(x, y, 128); pasos(g, n); }, foe = (S) => g.hostiles.filter((h) => h.a.alive && h.sec === S.id && !h.wave).length, at = (x, y) => ctrl(sources(L.view(), T), x, y);
  { const F = new Int8Array(ZN * ZN); F[0] = 1; F[70] = -1; F[4095] = 1; const G = paintOf(packPaint(F)); R.si(F.every((v, i) => v === G[i]) && packPaint(new Int8Array(ZN * ZN)) === '', 'lo pintado se guarda y se lee igual'); }
  const S = L.sec(8); ojo(S.x, S.y); const n0 = foe(S); R.si(n0 > 3, `la cámara de Zeus ve a la milicia de ${S.n}`, `${n0}`); R.si([...L.pool.live.values()].some((v) => D(v.x - S.x, v.y - S.y) < 260) || !L.pool.all.some((q) => q.s === S.id), 'y sus vehículos aparcados');
  E.mark(); const col0 = s.mn; E.side(S.id, 0); E.done(); pasos(g, 60); R.si(L.mine(S.id) && foe(S) === 0 && at(S.x, S.y) > 0, 'un pueblo pasa a ser nuestro y su milicia desaparece', `${foe(S)}`); R.si(s.mn === col0, 'sin avisos en pantalla');
  E.side(S.id, 1); pasos(g, 60); const n1 = foe(S); R.si(!L.mine(S.id) && n1 > 3, 'y al devolverlo vuelve a tener gente', `${n1}`); E.people(S.id, 0.1); pasos(g, 30); const n2 = foe(S); E.people(S.id, 1.5); pasos(g, 30); const n3 = foe(S); R.si(n2 < n1 && n3 > n2, 'pocos o muchos', `${n2} / ${n3}`); E.mood(S.id, 0.9); R.si(Math.abs(L.op(S.id) - 0.9) < 0.02, 'la opinión del pueblo');
  { const k = E.cars(S.id, 'bmp1').length; E.car(S.id, 'bmp1', 1); const a = E.cars(S.id, 'bmp1').length; E.car(S.id, 'bmp1', -1); R.si(a === k + 1 && E.cars(S.id, 'bmp1').length === k, 'se le ponen y quitan vehículos'); }
  R.si(E.undo() && !L.mine(S.id) && (s.str[S.id] ?? 1) <= 1, 'deshacer lo deja como estaba');
  // capital: un barrio, el polvorín, y entera
  const C = T.secs.find((q) => q.t === 'capital' && q.id !== s.fr), q = () => L.cap.st(C.id); L.cap.depot(C, q()); { const B = L.cap.bars(C)[1]; ojo(B.x, B.y); const dentro = () => L.cap.foes(B.r, 0).length, a = dentro(); E.bar(C.id, 1, 0); pasos(g, 30); R.si(q().own[1] === 1 && a > 0 && dentro() === 0 && foe(C) > 0, 'un barrio cambia de manos y el resto no', `${a} → ${dentro()}, quedan ${foe(C)}`); }
  { const p = q().dep.slice(), no = E.depot(C.id, p[0] + 420, p[1] + 60); ojo(...q().dep, 300); const P = g.zeus.props.get(L.cap.x(C.id).dep); R.si(!no && P && D(P.x - p[0] - 420, P.y - p[1] - 60) < 160, 'el polvorín se cambia de sitio y está allí', no || `${P ? Math.round(D(P.x - p[0], P.y - p[1])) : '-'} m`); E.blow(C.id, 0); pasos(g, 30); R.si(q().depd === 1, 'se vuela'); E.blow(C.id, 1); pasos(g, 90); R.si(!q().depd && L.cap.x(C.id).dep, 'y se repone'); }
  E.side(C.id, 0); R.si(L.mine(C.id) && !L.over, 'una capital entera'); E.bar(C.id, 2, 1); R.si(!L.mine(C.id) && q().own.join('') === '1101', 'y se le devuelve solo un barrio a la milicia');
  // bases
  { const f = s.fobs[0], n = s.fobs.length, v = T.V.filter((k) => !T.secAt(k.x, k.y, 300) && D(k.x - f.x, k.y - f.y) > 900 && !E.ground(k.x, k.y)[0])[5], e = E.fob(v.x, v.y), b = s.fobs[s.fobs.length - 1]; R.si(!e && s.fobs.length === n + 1 && b.props.length > 50, 'base nueva', e || b.n); const x0 = b.x, w = T.V.filter((k) => D(k.x - b.x, k.y - b.y) > 700 && !T.secAt(k.x, k.y, 300) && !E.ground(k.x, k.y, b)[0])[9]; E.move(b.id, w.x, w.y); R.si(D(b.x - w.x, b.y - w.y) < 120 && b.x !== x0 && b.props.every((i) => { const P = Z.props.get(i); return P && D(P.x - b.x, P.y - b.y) < 40; }), 'se traslada con todo'); E.raze(b.id); R.si(s.fobs.length === n && E.raze(s.fobs[0].id) !== '' || n > 1, 'se quita, menos la última'); }
  // posiciones y pincel
  { const p = T.posts.find((k) => !k.sec && !s.gone.includes(k.id)); E.post(p.id, false); const a = s.gone.includes(p.id); E.post(p.id, true); R.si(a && !s.gone.includes(p.id), 'una posición se quita y se repone'); }
  { const Q = T.secs.find((k) => k.t === 'pueblo' && !L.mine(k.id) && D(k.x - S.x, k.y - S.y) > 3000); E.mark(); E.paint(Q.x, Q.y, 500, 1); const a = L.mine(Q.id), b = at(Q.x + 350, Q.y); E.paint(Q.x, Q.y, 500, -1); R.si(a && b > 0.5 && !L.mine(Q.id) && at(Q.x + 350, Q.y) < -0.5, 'pintar cambia el terreno y lo que hay en él'); E.paint(Q.x, Q.y, 500, 1); E.yield(Q.x, Q.y, 600, -1); R.si(!paintOf(s.zt).some((v) => v > 0), 'lo pintado cede si la milicia lo gana'); E.undo(); R.si(!s.zt && !L.mine(Q.id), 'y se deshace'); }
  // que ataquen algo nuestro
  { const f = s.fobs[0], t = E.attack(1, f.id), W = L.waves.filter((w) => w.atk); R.si(W.length ? W.every((w) => w.src) : /no tiene/.test(t), 'un ataque sale de sitios suyos', t); }
  { E.paint(6000, 6000, 700, 1); const h = partida({ map: 'karz', war: JSON.parse(JSON.stringify(L.pack())) }); R.si(h.lib.s.zt === s.zt && Object.keys(h.lib.s.own).length === Object.keys(s.own).length, 'se guarda con la campaña', `${s.zt.length} letras`); }
  return R.fin();
}
