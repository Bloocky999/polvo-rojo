// La rueda de una puerta cerrada: se mantiene F, aparecen alrededor de la hoja las cosas que se le pueden hacer con lo que llevas, se lleva el ratón a una y se
// suelta. Después, el tiempo que tarda se ve en un aro sobre la propia puerta. La cámara de varilla enseña el otro lado por debajo: la cabeza gira con el
// ratón y se sale con F, clic derecho o moviéndose.
import { beyond } from '../sim/doorkit.js';
import { angDiff, clamp } from '../core/util.js';
const I = {
  ojo: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7', mano: 'M7 13V6.5a1.5 1.5 0 0 1 3 0V11V4.5a1.5 1.5 0 0 1 3 0V11V5.5a1.5 1.5 0 0 1 3 0V12V8a1.5 1.5 0 0 1 3 0v6c0 4-2.5 7-6.5 7S8 19 6.5 17L4 12.5a1.5 1.5 0 0 1 2.5-1.5z',
  patada: 'M9 2v8l-2 4v4h3l2-3l8 3h2v-3l-7-4l-1-3V2M3 8h3M2 12h3M3 16h2', llave: 'M4 20L15 9M15 9l-2-3l3-3l5 5l-3 3zM7 17l2 2M10 14l2 2', ariete: 'M2 10h15v5H2zM17 8.5h4v8h-4zM5 10c0-3 4-3 4 0M11 10c0-3 4-3 4 0', cuna: 'M2 18L22 10v8zM7 16v2M12 14v4M17 12v6', c2: 'M3 5h11v6H3zM6 5v6M11 5v6M14 8h3c3 0 3 4 0 4h-2c-3 0-3 4 0 4h2M17 14h5v5h-5z', cables: 'M5 3v5c0 4 6 4 6 8v5M12 3v4c0 4 6 4 6 9v5M3 3h4M10 3h4M8 12l-4 3M15 11l4-3', cruz: 'M5 5l14 14M19 5L5 19',
};
const svg = (n) => `<svg viewBox="0 0 24 24"><path d="${I[n] || I.cruz}"/></svg>`;
export class DoorWheel {
  constructor(g, inp) {
    this.g = g; this.inp = inp; this.el = document.createElement('div'); this.el.id = 'dwheel'; this.el.hidden = true; document.body.append(this.el); this.lens = document.createElement('div'); this.lens.id = 'peek'; this.lens.hidden = true; this.lens.innerHTML = '<i></i><b></b>'; document.body.append(this.lens); this.job = null; this.at = null;
    g.events.on('doorwheel', (d, a) => this.open(d, a)); g.peek = null;
  }
  destroy() { this.el.remove(); this.lens.remove(); this.g.peek = null; }
  open(d, a) {
    if (this.job || this.g.peek) return; const L = this.g.dkit.options(a, d); if (!L.length) return; this.d = d; this.L = L; this.at = -1; const n = L.length, h = n * 30; this.ang = L.map((_, i) => (-90 - Math.min(150, h) + (n > 1 ? (i / (n - 1)) * 2 * Math.min(150, h) : 0)) * Math.PI / 180); if (n === 1) this.ang = [-Math.PI / 2];
    this.el.innerHTML = '<u></u>' + L.map((q, i) => `<button type="button" class="${q.no ? 'no' : ''}" style="left:${Math.cos(this.ang[i]) * 6.1}rem;top:${Math.sin(this.ang[i]) * 6.1}rem">${svg(q.i)}<span>${q.l}</span></button>`).join(''); this.el.hidden = false; document.body.classList.add('dwheel'); this.sx = this.inp.sx; this.sy = this.inp.sy; this.B = [...this.el.querySelectorAll('button')]; this.pos();
  }
  pos() { const g = this.g, d = this.d, [x, y] = g.renderer.toScreen(d.cx, d.cy); this.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; this.X = x; this.Y = y; }
  close() { this.el.hidden = true; document.body.classList.remove('dwheel'); this.el.classList.remove('run'); this.at = null; this.L = null; }
  update(dt) {
    const g = this.g, inp = this.inp, a = g.player.a; if (g.peek) { this.peeking(dt); return; } if (this.job) { this.work(dt); return; } if (!this.L) return; if (!a.alive || a.downed || this.d.open || Math.hypot(a.x - this.d.cx, a.y - this.d.cy) > 2.6 || inp.locked) { this.close(); return; }
    this.pos(); const dx = inp.sx - this.X, dy = inp.sy - this.Y, r = Math.hypot(dx, dy), rem = parseFloat(getComputedStyle(document.documentElement).fontSize); let b = -1; if (r > rem * 2.2) { const t = Math.atan2(dy, dx); let bd = 0.62; this.ang.forEach((q, i) => { const e = Math.abs(angDiff(q, t)); if (e < bd) { bd = e; b = i; } }); } if (b !== this.at) { this.at = b; this.B.forEach((q, i) => q.classList.toggle('on', i === b)); if (b >= 0) g.audio?.foley?.('switch', a.x, a.y, 0.15); }
    if (!inp.held('KeyF')) { const q = b >= 0 && this.L[b]; if (!q || q.no) { this.close(); return; } this.start(q); }
  }
  start(q) { const g = this.g, a = g.player.a, d = this.d; this.close(); this.job = { q, d, t: 0, x: a.x, y: a.y }; const G = { cam: 'search', ganzua: 'disarm', trampa: 'disarm', cuna: 'plant', quita: 'grab', c2: 'plant', quitac2: 'disarm', suave: '', ariete: 'ram' }[q.k]; if (G && !a.busy) { if (a.act) a.act = null; a.gesture(G, { dur: q.d }); } this.el.hidden = false; this.el.classList.add('run'); this.el.innerHTML = '<svg class="aro" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle class="v" cx="20" cy="20" r="17" pathLength="100"/></svg>'; this.v = this.el.querySelector('.v'); this.pos(); if (q.k === 'ariete') g.audio?.foley?.('gear', a.x, a.y, 0.8); }
  work(dt) {
    const g = this.g, j = this.job, a = g.player.a; j.t += dt; this.pos(); this.v.style.strokeDashoffset = 100 - 100 * clamp(j.t / j.q.d, 0, 1); const off = !a.alive || a.downed || j.d.open && j.q.k !== 'cam' || Math.hypot(a.x - j.x, a.y - j.y) > 0.5; if (off) { this.job = null; this.close(); if (a.act && /search|disarm|plant|grab|ram/.test(a.act.type)) a.act = null; return; } a.aim += clamp(angDiff(Math.atan2(j.d.cy - a.y, j.d.cx - a.x), a.aim), -dt * 8, dt * 8);
    if (j.t < j.q.d) return; this.job = null; this.close(); if (j.q.k === 'cam') this.peek(j.d, a); else g.dkit.ask(j.q.k, j.d, a);
  }
  // ---------------------------------------------------------------- cámara de varilla
  peek(d, a) { const [x, y] = beyond(d, a, 0.42), dir = Math.atan2(y - a.y, x - a.x), base = d.o === 'h' ? (y > d.cy ? Math.PI / 2 : -Math.PI / 2) : x > d.cx ? 0 : Math.PI, v = Object.create(a); for (const [q, z] of Object.entries({ x, y, px: x, py: y, lx: x, ly: y, aim: base, ads: false, mount: null, veh: null, ride: null, crouch: true, leanT: 0, eyeZ: 0.34, peek: 1 })) Object.defineProperty(v, q, { value: z, writable: true, configurable: true, enumerable: true }); this.g.peek = { v, d, base, t: 0, x: a.x, y: a.y }; void dir; this.lens.hidden = false; document.body.classList.add('peeking'); if (a.act) a.act = null; a.gesture('search', { dur: 60 }); this.g.camCut9 = 1; }
  peeking(dt) {
    const g = this.g, P = g.peek, a = g.player.a, inp = this.inp; P.t += dt; const mv = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((k) => inp.held(k)); if (!a.alive || a.downed || P.d.open || mv || inp.mouseR || (P.t > 0.3 && inp.pressed('KeyF')) || a.supp > 0.6) { inp.press?.delete('KeyF'); this.unpeek(); return; }
    const w = innerWidth / 2, h = innerHeight / 2, t = Math.atan2(inp.sy - h, inp.sx - w); P.v.aim += clamp(angDiff(P.base + clamp(angDiff(t, P.base), -1.25, 1.25), P.v.aim), -dt * 3.2, dt * 3.2); this.lens.style.setProperty('--a', P.v.aim + 'rad'); const T = P.d.trap; if (T && !T.known && P.t > 0.5) g.dkit.ask('visto', P.d, a);
  }
  unpeek() { const a = this.g.player.a; this.g.peek = null; this.lens.hidden = true; document.body.classList.remove('peeking'); if (a.act && a.act.type === 'search') a.act = null; }
}
