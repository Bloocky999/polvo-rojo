// El blindado de una sección mecanizada en combate: la tripulación se queda dentro cuando los demás desmontan, da la cara (el frente es lo
// más grueso), apoya con el cañón, avanza despacio detrás de los suyos y, si le alcanza un arma contracarro, echa humo y retrocede.
import { angDiff, dist } from '../core/util.js';
const ifv = (v) => !!v.def.body.ifv;
// ¿esa plaza no se abandona al desmontar? Las de quien dispara y, en un blindado, las de toda la tripulación
export const keeps = (v, s) => v.def.seats[s].gun !== undefined || (ifv(v) && s <= 1);
export const tracksOk = (v) => !v.def.comps.some((c) => c.track && v.hp[c.id] <= 0);
export function support(g, v, o = {}) { // o: { hot: último contacto, go: hacia dónde empujan los de a pie, men: quienes van a pie }
  if (!ifv(v) || v.dead || v.over) return; const V = g.vehicles, t = g.time; crewUp(g, v, t); const d = v.driver; if (!d || d.human) return; if (!v.engine && v.startT <= 0 && !v.fixed) v.startEngine(); const S = v.sup || (v.sup = { t: 0 });
  // le han dado con algo que perfora: humo y atrás, sin enseñar el costado
  if (v.jetT !== undefined && t - v.jetT < 1 && S.jt !== v.jetT) { S.jt = v.jetT; V.smokeOn(v); if (!v.fixed && tracksOk(v)) { S.back = t + 5.5; v.pilot = null; } }
  if (S.back > t) { v.backT = 0.4; v.turnTo = undefined; return; } const h = o.hot; if (h && h.at !== undefined && t - h.at > 40) return; if (v.fixed) return;
  if (h && !v.pilot) { const a = Math.atan2(h.y - v.y, h.x - v.x); v.turnTo = Math.abs(angDiff(a, v.h)) > 0.3 || (v.turnTo !== undefined && Math.abs(angDiff(a, v.h)) > 0.1) ? a : undefined; }
  if (o.go && t > S.t) { S.t = t + 2.5; const D = dist(v.x, v.y, o.go.x, o.go.y), lead = (o.men || []).reduce((m, a) => Math.min(m, dist(a.x, a.y, o.go.x, o.go.y)), 1e9); if (D > 48 && lead < D - 9) { v.turnTo = undefined; V.driveTo(v, o.go.x, o.go.y, { max: 3 }); } else if (v.pilot) v.pilot = null; }
}
// a los pocos segundos otro ocupa el puesto de quien cae: primero el volante (el jefe), luego la torre (un fusilero de los de dentro)
function crewUp(g, v, t) {
  const V = g.vehicles; for (const [s, from] of [[2, [3, 7, 4, 8]], [0, [1]]]) { const a = v.seats[s]; if (a && a.alive && !a.downed) { if (v.gapT) v.gapT[s] = 0; continue; } const T = v.gapT || (v.gapT = {}); if (!T[s]) { T[s] = t; continue; } if (t - T[s] < 5) continue;
    const k = from.find((q) => { const o = v.seats[q]; return o && o.alive && !o.downed && !o.human && !o.trans; }); if (k === undefined) continue; T[s] = 0; const o = v.seats[k]; if (a) { v.seats[s] = null; if (a.mount) a.mount.dismount(); } v.seats[k] = null; if (a) { v.seats[k] = a; a.seat = k; V.level(v, a); } v.seats[s] = null; V.sit(v, s, o); if (o.ai) o.ai.seat = null; }
}
