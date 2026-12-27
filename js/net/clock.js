// Reloj con el que se reproduce lo que llega de otra máquina. Cada paquete trae la hora de quien lo mandó; aquí se decide qué momento de aquella partida se
// enseña ahora, siempre un poco por detrás de lo último recibido para no quedarse sin datos.
//   · El colchón se mide solo: lo justo para que el siguiente paquete llegue antes de hacer falta, con la conexión que haya. Sube deprisa y baja despacio.
//   · La hora avanza al ritmo de la simulación y las diferencias se corrigen acelerando o frenando un poco. No da saltos salvo que se haya ido medio segundo.
const WIN = 2.5, MIN = 0.05, MAX = 0.4;
export class Play {
  constructor() { this.t = null; this.off = null; this.delay = 0.1; this.L = []; this.last = -1; this.snap = false; this.ck = 0; }
  // t: hora del emisor · now: hora de aquí
  recv(t, now) {
    if (t < this.last - 5) { this.L.length = 0; this.off = this.t = null; this.last = -1; } if (t <= this.last) return; const gap = this.last < 0 ? 0.05 : t - this.last, o = t - now; this.last = t; this.L.push([now, o, gap]); while (this.L.length > 1 && now - this.L[0][0] > WIN) this.L.shift();
    let m = -1e9; for (const q of this.L) if (q[1] > m) m = q[1]; this.off = m; // el paquete que menos tardó marca la diferencia de hora
    if (now - this.ck > 0.2) { this.ck = now; const N = this.L.map((q) => m - q[1] + q[2]).sort((a, b) => a - b), need = Math.min(MAX, Math.max(MIN, N[Math.floor((N.length - 1) * 0.94)] + 0.012)); this.delay += need > this.delay ? (need - this.delay) * 0.5 : Math.max(need - this.delay, -0.004); }
  }
  // un paso de simulación
  step(dt, now) {
    this.snap = false; if (this.off === null) return; const to = now + this.off - this.delay; if (this.t === null) { this.t = to; return; } this.t += dt; const e = to - this.t;
    if (Math.abs(e) > 0.5) { this.t = to; this.snap = true; } else this.t += Math.max(-0.2, Math.min(0.35, e * 3)) * dt;
  }
}
// qué dos muestras rodean ese momento. Devuelve [antes, después, fracción]; con las dos iguales, faltan datos
const R = [null, null, 0];
export function around(B, t) {
  const n = B.length; R[2] = 0; if (t >= B[n - 1].t) R[0] = R[1] = B[n - 1]; else if (t <= B[0].t) R[0] = R[1] = B[0]; else for (let i = n - 2; i >= 0; i--) if (B[i].t <= t) { R[0] = B[i]; R[1] = B[i + 1]; R[2] = (t - B[i].t) / Math.max(1e-4, B[i + 1].t - B[i].t); break; } return R;
}
// a qué velocidad se mueve lo que se enseña entre esas dos muestras
const V = [0, 0];
export function pace(a, b) { if (a === b) { V[0] = a.vx; V[1] = a.vy; } else { const d = Math.max(1e-3, b.t - a.t); V[0] = (b.x - a.x) / d; V[1] = (b.y - a.y) / d; } return V; }
// cuánto se prolonga un movimiento sin datos nuevos: entero al principio y cada vez menos, sin frenazo
export const coast = (e) => 0.15 * (1 - Math.exp(-Math.max(0, e) / 0.15));
// al volver los datos, la diferencia entre lo que se enseñaba y lo real se reparte en un par de décimas en vez de dar un salto
export function glide(o, x, y, vx, vy, ext, snap, dt, max = 3) {
  const q = o.gl || (o.gl = { x, y, ex: 0, ey: 0, ext: false }); const jx = x - q.x - vx * dt, jy = y - q.y - vy * dt, far = Math.hypot(x - q.x, y - q.y) > max; if (far) q.ex = q.ey = 0; else if (q.ext || snap) { q.ex -= jx; q.ey -= jy; }
  // la corrección nunca va más deprisa que la propia marcha: quien se había adelantado parece aflojar el paso, no resbalar hacia atrás
  const m = Math.hypot(q.ex, q.ey); if (m > 0.002) { const c = Math.min(m * (1 - Math.exp(-dt * 10)), Math.max(Math.hypot(vx, vy) * 0.95, 0.9) * dt), k = 1 - c / m; q.ex *= k; q.ey *= k; } else q.ex = q.ey = 0; q.x = x; q.y = y; q.ext = ext; return q;
}
