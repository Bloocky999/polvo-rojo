// Cortar el cable bueno: el artefacto de cerca, con el reloj a la izquierda y los cables enredados hasta la regleta. El que sale del reloj se
// sigue con la vista y se corta pulsándolo a la derecha, donde ya están ordenados. La partida sigue alrededor: moverse o que te den lo cierra.
import { RNG } from '../core/util.js';
import { h } from './kit.js';
const W = 560, H = 250, N = 5, COL = ['#b5382c', '#b5382c', '#2c2d2b', '#2c2d2b', '#c79a2e', '#3f6e96'];
export class Wires {
  constructor(g) { this.g = g; this.open = false; }
  // q: la acción del artefacto (con su semilla) · done(bien)
  show(q, done) {
    this.hide(); const r = new RNG((q.sd * 7919 + 13) >>> 0 || 3), mix = (A) => { for (let i = A.length - 1; i > 0; i--) { const j = r.int(0, i); [A[i], A[j]] = [A[j], A[i]]; } return A; }; const to = mix([0, 1, 2, 3, 4]), col = mix(COL.slice()).slice(0, N), Y = (i) => 48 + i * 39; this.good = r.int(0, N - 1); col[this.good] = col[(this.good + 1 + r.int(0, 2)) % N]; // siempre hay otro del mismo color
    this.L = to.map((k, i) => { const m = [[190, r.range(28, H - 28)], [285, r.range(28, H - 28)], [372, r.range(28, H - 28)]], P = [[118, Y(i)], [150, Y(i)], ...m, [432, Y(k)], [512, Y(k)]]; return { i, k, c: col[i], P, D: spline(P), cut: 0 }; });
    this.cv = h('canvas.wrC', { width: W * 2, height: H * 2 }); this.el = h('div.wires', this.cv, h('p', 'Sigue el cable que sale del reloj y córtalo a la derecha')); document.body.append(this.el); this.open = true; this.done = done; this.q = q; this.t = 0; this.hot = -1; this.at0 = [this.g.player.a.x, this.g.player.a.y];
    const at = (e) => { const b = this.cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; }; this.cv.onpointermove = (e) => { const [x, y] = at(e); this.hot = x > 420 ? this.L.findIndex((w) => !w.cut && Math.abs(Y(w.k) - y) < 16) : -1; this.cv.style.cursor = this.hot >= 0 ? 'pointer' : 'default'; };
    this.cv.onpointerdown = (e) => { e.preventDefault(); this.cv.onpointermove(e); if (this.hot < 0 || this.end) return; const w = this.L[this.hot], ok = w.i === this.good; w.cut = 1; this.end = ok ? 1 : 2; this.g.audio?.play?.('selector', this.g.player.a.x, this.g.player.a.y, { gain: 0.6, wet: 0.05, rate: 1.5 }); setTimeout(() => { const f = this.done; this.hide(); f && f(ok); }, ok ? 650 : 480); }; this.end = 0; this.paint();
  }
  hide() { if (this.el) this.el.remove(); this.el = null; this.open = false; this.end = 0; this.done = null; }
  // cada fotograma. Devuelve false si ya no se puede seguir
  update(dt) { if (!this.open) return true; this.t += dt; const a = this.g.player.a; if (!a.alive || a.downed || Math.hypot(a.x - this.at0[0], a.y - this.at0[1]) > 0.9) return false; this.paint(); return true; }
  paint() {
    const x = this.cv.getContext('2d'), g = this.g, o = g.warView && g.warView.o, m = o && o.m.find((q) => q.cd !== undefined), cd = m ? m.cd : 0; x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, W, H);
    x.fillStyle = '#2a2621'; rr(x, 0, 0, W, H, 4); x.fill(); const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,240,210,.07)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    // proyectil debajo, para que se vea sobre qué se trabaja
    { const q = x.createLinearGradient(0, 70, 0, 190); q.addColorStop(0, '#6f7650'); q.addColorStop(0.5, '#555c3b'); q.addColorStop(1, '#2b2f1e'); x.fillStyle = q; rr(x, 96, 74, 370, 108, 40); x.fill(); x.fillStyle = 'rgba(200,176,74,.55)'; x.fillRect(150, 74, 9, 108); x.fillStyle = '#b08a3a'; x.fillRect(408, 74, 12, 108); }
    x.fillStyle = '#d3cbb2'; rr(x, 14, 24, 92, 200, 5); x.fill(); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(102, 26, 4, 196); x.fillStyle = '#1a0706'; rr(x, 23, 34, 72, 34, 3); x.fill(); x.fillStyle = cd < 60 && Math.sin(this.t * 9) > 0.3 ? '#7a1c12' : '#ff4a2e'; x.font = '600 25px "Saira Semi Condensed", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${Math.floor(cd / 60)}:${String(cd % 60).padStart(2, '0')}`, 59, 52); x.font = '500 11px "Saira Semi Condensed", sans-serif';
    const Y = (i) => 48 + i * 39; // el reloj lleva su cable marcado; los demás salen de la batería
    for (let i = 0; i < N; i++) { const clock = i === this.good, y = Y(i); if (clock) { x.strokeStyle = '#ff4a2e'; x.lineWidth = 2; x.beginPath(); x.moveTo(59, 68); if (y > 74) { x.lineTo(59, y); x.lineTo(108, y); } else { x.moveTo(95, 51); x.lineTo(108, y); } x.stroke(); } x.fillStyle = clock ? '#ff4a2e' : '#3b372f'; x.beginPath(); x.arc(112, y, 6, 0, 7); x.fill(); x.fillStyle = '#8d8672'; x.beginPath(); x.arc(112, y, 2.4, 0, 7); x.fill(); }
    x.fillStyle = '#161513'; rr(x, 498, 24, 48, 200, 4); x.fill(); for (const w of this.L) { const y = Y(w.k); x.fillStyle = '#8b8574'; x.beginPath(); x.arc(520, y, 6, 0, 7); x.fill(); x.fillStyle = '#2b2924'; x.fillRect(515, y - 1, 10, 2); }
    for (const w of this.L) { const hot = this.L.indexOf(w) === this.hot && !this.end; for (const [c, k, dx] of [['rgba(0,0,0,.4)', 7, 2.5], [w.c, 5.6, 0], ['rgba(255,255,255,.2)', 1.4, -1.2]]) { x.save(); x.translate(0, dx); if (w.cut) { x.beginPath(); x.rect(0, -9, 452, H + 20); x.rect(466, -9, 200, H + 20); x.clip(); } x.strokeStyle = c; x.lineWidth = k + (hot && k === 5.6 ? 1.6 : 0); x.lineCap = 'round'; x.stroke(w.D); x.restore(); } if (hot) { x.strokeStyle = '#f0ead6'; x.lineWidth = 1.5; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(459, Y(w.k) - 13); x.lineTo(459, Y(w.k) + 13); x.stroke(); x.setLineDash([]); } if (w.cut) { x.fillStyle = '#c98a55'; x.beginPath(); x.arc(451, Y(w.k), 2.6, 0, 7); x.arc(467, Y(w.k), 2.6, 0, 7); x.fill(); } }
    if (this.end) { x.fillStyle = this.end === 1 ? 'rgba(74,120,62,.28)' : 'rgba(190,50,30,.3)'; x.fillRect(0, 0, W, H); }
  }
}
const rr = (x, a, b, w, hh, r) => { x.beginPath(); x.roundRect(a, b, w, hh, r); };
function spline(P) { const D = new Path2D(); D.moveTo(...P[0]); for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], k = 0.17; D.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]); } return D; }
