// Sonido: el campo acústico y sus atajos. (El motor de audio en sí se prueba en el navegador.)
import { informe } from './comprobar.mjs';
import { mundo, REF, H } from './mundo.mjs';
import { fieldKernel } from '../js/world/field.js';
import { FieldRunner } from '../js/audio/field.js';
import { speechDur } from '../js/audio/speech.js';
import { RNG } from '../js/core/util.js';
import { loopSound, gunDistant, FARP } from '../js/audio/bank.js';
import { farProp } from '../js/audio/war.js';
export default function () {
  const R = informe('Sonido'), [W, D] = mundo(4242), r = new RNG(2);
  { const o = {}; for (const k in REF.campo) { W.soundField(...k.split(',').map(Number)); o[k] = H(W.sDist, W.sPar); } R.igual(o, REF.campo, 'campo acústico desde tres puntos: igual que la referencia'); }
  // la función tiene que poder copiarse como texto a otro hilo: no puede depender de nada de fuera
  { const K = new Function('return ' + fieldKernel.toString())(), N = W.nw * W.nh, A = new Float32Array(N), P = new Int32Array(N); K(W.air, W.nw, W.nh, 100, 64, A, P, new Int32Array(N * 2), new Float32Array(N * 2)); W.soundField(100, 64); let d = 0; for (let i = 0; i < N; i++) if (A[i] !== W.sDist[i]) d++; R.igual(d, 0, 'la copia para el hilo da el mismo campo'); }
  { let mal = 0, n = 0; for (let k = 0; k < 200; k++) { const x = r.range(40, 160), y = r.range(10, 118), p = W.soundPath(x, y); if (!p) continue; n++; if (p.len > 95.6 && p.len < 1e8) mal++; if (p.len < Math.hypot(x - 100, y - 64) - 1.5) mal++; } R.si(mal === 0 && n > 80, 'los recorridos del sonido nunca son más cortos que la línea recta', n + ' fuentes'); }
  { const F = new FieldRunner(W, false); F.run(100, 64); R.igual([F.stale(100, 64), F.stale(100.4, 64), F.stale(101, 64)], [false, false, true], 'quieto no se recalcula; al moverse 60 cm, sí'); W.airMods.push([0, 0, 1, 1]); const lejos = F.stale(100, 64); W.airMods.push([110, 60, 111, 61]); R.igual([lejos, F.stale(100, 64)], [false, true], 'una puerta fuera del alcance (95 m) no obliga a recalcular; una cercana, sí'); }
  { const d = ['spot', 'grenade_in', 'death', 'reload'].map((s) => speechDur('qaliri', s)); R.si(d.every((v) => v > 0.2 && v < 8) && JSON.stringify(d) === JSON.stringify(['spot', 'grenade_in', 'death', 'reload'].map((s) => speechDur('qaliri', s))), 'la duración de las voces sale del texto, no del azar', d.map((v) => v.toFixed(2)).join(' / ') + ' s'); }
  // guerra: planta y columna lejana, sintetizadas aquí mismo
  { const SR = 24000, L = {}; for (const k of ['plant', 'convoy']) { const t = performance.now(), a = loopSound(k, SR, new RNG(5)), rms = Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length); let z = 0, mx = 0, j = 0; for (let i = 1; i < a.length; i++) { if (a[i] * a[i - 1] < 0) z++; mx = Math.max(mx, Math.abs(a[i])); } j = Math.abs(a[0] - a[a.length - 1]); L[k] = { rms: +rms.toFixed(3), hz: Math.round(z / 2 / (a.length / SR)), s: +(a.length / SR).toFixed(1), ms: Math.round(performance.now() - t), ok: a.every(Number.isFinite) && mx <= 1 && rms > 0.03 && j < 0.12 }; } R.si(Object.values(L).every((q) => q.ok), 'planta y columna: bucles limpios, sin salto al repetirse', JSON.stringify(L)); R.si(L.convoy.hz < 330, 'la columna es grave', `${L.convoy.hz} cruces por segundo`); }
  { // disparos lejanos: cada calibre en su sitio, más grave cuanto mayor, y de lejos más grave que a media distancia
    const SR = 24000, cen = (w, lejos) => { const [a] = gunDistant(SR, new RNG(3), FARP[w], lejos); let z = 0; const n = (0.12 * SR) | 0; for (let i = 1; i < n; i++) if (a[i] * a[i - 1] < 0) z++; return Math.round(z / 2 / 0.12); }, O = ['g19', 'm4', 'akm', 'pkm', 'dshk'], M = O.map((w) => cen(w, false)), F = O.map((w) => cen(w, true)); R.si(M[0] > M[2] && M[1] > M[3] && M[2] > M[4] && F[0] > F[2] && F[1] > F[4] && F.every((v, i) => v <= M[i] * 1.1), 'los disparos lejanos se distinguen por calibre y se apagan con la distancia', `${O.join(', ')}: ${M.join(' ')} y de lejos ${F.join(' ')}`); }
  { const P = [100, 200, 300, 400].map((d) => farProp(d, d, 520)); R.si(P.every((p, i) => !i || (p.g < P[i - 1].g && p.lp < P[i - 1].lp)) && P[3].g > 0.01 && farProp(600, 600, 520).g === 0, 'una columna a 400 m se oye, sorda y floja; a 600 m, no', P.map((p) => `${p.g.toFixed(3)}/${Math.round(p.lp)} Hz`).join(' · ')); }
  return R.fin();
}
