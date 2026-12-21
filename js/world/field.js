// Campo acústico: distancia por el aire desde el oyente a cada casilla de 25 cm (hasta 95 m), con el camino de vuelta.
// La función no usa nada de fuera a propósito: el mismo código corre aquí y, copiado como texto, en un hilo aparte.
export const FIELD_R = 95;
export function fieldKernel(air, nw, nh, lx, ly, D, P, hp, hf) {
  D.fill(1e9); const cl = (v, a, b) => (v < a ? a : v > b ? b : v), s = cl(Math.floor(ly * 4), 0, nh - 1) * nw + cl(Math.floor(lx * 4), 0, nw - 1); let hs = 0;
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1], DC = [0.25, 0.25, 0.25, 0.25, 0.3536, 0.3536, 0.3536, 0.3536];
  const push = (n, f) => { let k = hs++; while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hp[k] = hp[p]; hf[k] = hf[p]; k = p; } hp[k] = n; hf[k] = f; };
  D[s] = 0; P[s] = -1; push(s, 0);
  while (hs > 0) {
    const c = hp[0], ln = hp[--hs], lf = hf[hs]; { let k = 0; for (;;) { let q = 2 * k + 1; if (q >= hs) break; if (q + 1 < hs && hf[q + 1] < hf[q]) q++; if (hf[q] >= lf) break; hp[k] = hp[q]; hf[k] = hf[q]; k = q; } hp[k] = ln; hf[k] = lf; }
    const dc = D[c]; if (dc > 95) break;
    const cx = c % nw, cy = (c / nw) | 0;
    for (let k = 0; k < 8; k++) {
      const x = cx + DX[k], y = cy + DY[k]; if (x < 0 || y < 0 || x >= nw || y >= nh) continue;
      const n = y * nw + x; if (!air[n] && n !== s) continue;
      if (k >= 4 && (!air[cy * nw + x] || !air[y * nw + cx])) continue;
      const nd = dc + DC[k]; if (nd < D[n]) { D[n] = nd; P[n] = c; push(n, nd); }
    }
  }
}
