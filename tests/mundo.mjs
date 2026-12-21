// Mundo: mapas idénticos a los de referencia (grabados antes de la fase 0), reglas del generador, visión y rutas.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { informe } from './comprobar.mjs';
import { World } from '../js/world/grid.js';
import { buildProcedural } from '../js/world/procgen.js';
import { buildDistrict } from '../js/world/district.js';
import { RNG } from '../js/core/util.js';
export const REF = JSON.parse(readFileSync(new URL('./referencia.json', import.meta.url)));
export const H = (...a) => { const h = createHash('sha256'); for (const x of a) h.update(ArrayBuffer.isView(x) ? new Uint8Array(x.buffer, x.byteOffset, x.byteLength) : JSON.stringify(x)); return h.digest('hex').slice(0, 16); };
export const mundo = (s) => { const W = new World(200, 128), D = s === 'bravo' ? buildDistrict(W) : buildProcedural(W, +s); W.computeBlock(); W.pack(); W.buildNav(); return [W, D]; };
const largo = (sx, sy, p) => { let L = 0, x = sx, y = sy; for (const q of p) { L += Math.hypot(q[0] - x, q[1] - y); [x, y] = q; } return L; };
export default function () {
  const R = informe('Mundo, generador, visión y rutas');
  for (const s of Object.keys(REF.mapas)) { const [W, D] = mundo(s); R.igual({ celdas: H(W.top, W.lo, W.hi, W.smat, W.lmat, W.flag, W.gmat, W.bid, W.block), nav: H(W.nav, W.air), tex: H(W.texHgt), contenido: H(D.props.map((p) => [p.type, +p.x.toFixed(4), +p.y.toFixed(4)]), D.doors.map((d) => d.rect), D.spawns.map((q) => [q.sq, +q.x.toFixed(4), +q.y.toFixed(4), q.wpn])), props: D.props.length, puertas: D.doors.length, enemigos: D.spawns.length }, REF.mapas[s], `mapa ${s}: igual que la referencia`); }
  // reglas del generador
  const mal = []; for (let k = 0; k < 16; k++) { const seed = 1000 + k * 7919, [W, D] = mundo(seed), nw = W.nw, vis = new Uint8Array(W.nav.length), q = [W.nearestNav(D.start.x, D.start.y, 8)]; vis[q[0]] = 1; while (q.length) { const c = q.pop(); for (const d of [1, -1, nw, -nw]) if (W.nav[c + d] && !vis[c + d]) { vis[c + d] = 1; q.push(c + d); } }
    const cruza = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; let tapan = 0, sinAcceso = 0; for (const r of D.dbg.rooms) for (const f of r.furn) for (const z of r.keep) if (cruza(f, z)) tapan++;
    for (const p of D.plans) for (const m of p.rooms) { if (!m.free) continue; let ok = false; for (let y = m.r[1] + 0.25; y < m.r[3] - 0.2 && !ok; y += 0.25) for (let x = m.r[0] + 0.25; x < m.r[2] - 0.2 && !ok; x += 0.25) ok = !!vis[W.navCell(x, y)]; if (!ok) sinAcceso++; }
    const aislados = D.spawns.filter((p) => p.mount === undefined && !vis[W.nearestNav(p.x, p.y, 8)]).length; if (tapan || sinAcceso || aislados) mal.push({ seed, tapan, sinAcceso, aislados }); }
  R.igual(mal, [], 'generador, 16 semillas: ningún mueble tapa puertas o ventanas, toda habitación y todo hostil son alcanzables');
  // visión y transmisión del sonido
  { const [W] = mundo(4242), r = new RNG(1); let bits = '', tr = []; for (let i = 0; i < 6000; i++) { const x = r.range(1, 199), y = r.range(1, 127), a = r.range(0, 6.283), d = r.range(1, 90), z = r.range(0.3, 1.7), z2 = r.range(0.3, 1.7), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; bits += W.los(x, y, z, X, Y, z2) ? 1 : 0; if (i % 10 === 0) { const t = W.transmission(x, y, X, Y); tr.push([+t.tr.toFixed(6), t.walls]); } }
    R.igual({ n: 6000, libres: [...bits].filter((b) => b === '1').length, hash: H(bits) }, REF.vision, 'visión: 6000 líneas iguales que la referencia'); R.igual({ hash: H(tr) }, REF.transmision, 'transmisión del sonido por muros: igual que la referencia'); }
  // rutas: contra una búsqueda exhaustiva sencilla (alcanzable o no) y pasos válidos
  for (const s of [4242, 77]) { const [W] = mundo(s), r = new RNG(3), nw = W.nw, zona = new Int32Array(W.nav.length); let z = 0; for (let i = 0; i < zona.length; i++) { if (!W.nav[i] || zona[i]) continue; const q = [i]; zona[i] = ++z; while (q.length) { const c = q.pop(); for (const d of [1, -1, nw, -nw]) if (W.nav[c + d] && !zona[c + d]) { zona[c + d] = z; q.push(c + d); } } }
    let err = 0, malos = 0, n = 0, largos = 0; for (let i = 0; i < 300; i++) { const a = [r.range(2, 198), r.range(2, 126)], b = [r.range(2, 198), r.range(2, 126)], sa = W.nearestNav(...a, 6), sb = W.nearestNav(...b, 10); if (sa < 0 || sb < 0) continue; const p = W.findPath(...a, ...b, 14000); if (!!p !== (zona[sa] === zona[sb])) err++; if (!p) continue; n++; let c = sa; for (const q of p) { const m = W.navCell(...q); if (!W.nav[m] || !W.navLine(c, m)) malos++; c = m; } if (largo(...a, p) > 3 * Math.hypot(b[0] - a[0], b[1] - a[1]) + 40) largos++; }
    R.si(err === 0 && malos === 0 && largos === 0, `rutas, mapa ${s}: encuentra camino siempre que existe, y todos los tramos son transitables`, `${n} rutas`);
    // tras un cambio local el plano grueso se pone al día
    const x = 60 + r.next() * 60, y = 64; let t = null; for (let k = 0; k < W.nav.length && !t; k++) if (zona[k] && W.nav[k] && zona[k] === zona[W.nearestNav(x, y, 10)]) t = k; const p0 = [(t % nw + 0.5) / 4, (((t / nw) | 0) + 0.5) / 4]; W.solid(p0[0] + 0.75, 0, p0[0] + 1.25, 128, 3, 1, 0); W.computeBlock(); W.buildNav(p0[0], 0, p0[0] + 2, 128); R.si(W.findPath(p0[0] - 0.5, p0[1], 190, 64, 14000) === null, `rutas, mapa ${s}: un muro nuevo de lado a lado corta el paso`); }
  return R.fin();
}
