// Irse por donde se ha venido, como lo haría un conductor: da la vuelta con las marchas que haga falta (sim/maneuver.js) y sale de frente. Si ahí
// no cabe, retrocede un trecho hacia la salida hasta que haya más sitio y lo vuelve a intentar. Si no hay manera, sale marcha atrás.
// Se llama cada poco con el tiempo que ha pasado. L: puntos hasta la salida, el último fuera del mapa · max: m/s una vez dada la vuelta
import { angDiff, dist } from '../core/util.js';
const TRIES = 4, BACK = 13;
export function homeward(V, v, L, q, max = 10) {
  const T = v.hw || (v.hw = { ph: 0, t: 0, n: 0, still: 0 }), e = L[L.length - 1], off = (p) => Math.abs(angDiff(Math.atan2(p[1] - v.y, p[0] - v.x), v.h)), ahead = () => L.filter((p) => dist(p[0], p[1], v.x, v.y) > 7 && dist(p[0], p[1], ...e) <= dist(v.x, v.y, ...e) + 1); T.t += q; if (!v.engine) { if (!(v.startT > 0)) v.startEngine(); return; }
  const go = () => { const R = ahead(); v.rear = null; V.driveTo(v, e[0], e[1], { L: R.length ? R : [e], max }); T.ph = off(R[0] || e) < 1 ? 3 : 1; T.t = T.still = 0; }, rear = () => { v.pilot = null; const d = dist(v.x, v.y, ...e) || 1, a = ahead()[0] || e, l = dist(v.x, v.y, ...a) || d; T.ph = 2; T.t = 0; T.from = [v.x, v.y]; v.rear = [v.x + (a[0] - v.x) / l * (BACK + 12), v.y + (a[1] - v.y) / l * (BACK + 12), 3.4]; };
  if (T.ph === 0) { go(); return; }
  const P = v.pilot; if (T.ph === 1) { // dando la vuelta
    if (off((ahead()[0]) || e) < 0.9 && !(P && (P.man || P.job))) { T.ph = 3; T.still = 0; return; } T.still = P && (P.man || P.job) ? 0 : T.still + q; if (T.still > 1.6 || T.t > 50 || !P) { T.n++; if (T.n >= TRIES) { T.ph = 9; v.pilot = null; v.rear = [...e, 6.5]; } else rear(); } return; }
  if (T.ph === 2) { const d = dist(v.x, v.y, ...T.from); T.still = v.speed < 0.25 && T.t > 2 ? T.still + q : 0; if (d > BACK || T.t > 12 || T.still > 3) go(); return; }
  if (T.ph === 3) { if (!P) { V.driveTo(v, e[0], e[1], { L: ahead().length ? ahead() : [e], max }); return; } T.still = v.speed < 0.4 ? T.still + q : 0; if (T.still > 9) { T.still = 0; if (off(e) > 1.2) rear(); else { v.pilot = null; go(); } } }
}
// se queda: hay que esperar a alguien
export function stay(v) { v.hw = null; v.rear = null; v.pilot = null; }
