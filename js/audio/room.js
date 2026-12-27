// Reverberación orgánica: cada sonido rebota en las paredes que hay de verdad (js/world/room.js las mide), no en una sala de catálogo.
//  · Salas: la respuesta de cada sitio se calcula con sus medidas, sus materiales, su techo y sus huecos, en un hilo aparte. Suenan a la vez la sala
//    donde nace el ruido (llega por la puerta o la ventana, con su filtro y su lado) y la del que escucha.
//  · Primeros rebotes: en un disparo o una explosión, cada pared cercana devuelve el suyo desde su sitio y con el retraso de su recorrido.
//  · Eco lejano: fachadas a más de 20 m y, en Karzhán, las laderas del relieve. Se difumina con la cola grabada de un disparo real en el campo (CC0).
//  · Golpe de presión: lo muy grave de una explosión o un calibre grande, que entra por pasillos y huecos y casi no lo paran los muros.
import { survey, unlike, RAYS } from '../world/room.js';
import { clamp, rnd } from '../core/util.js';
const C0 = 343, SLOTS = 4; // cada sala que suena cuesta un 3 % de un núcleo en el hilo del sonido
// respuesta de un sitio. Sin nada de fuera: el mismo código corre aquí y, copiado como texto, en un hilo aparte
export function irKernel(p, sr) {
  let s = p.seed | 0; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const c = 343, rt = p.rt, T = Math.min(2.2, Math.max(rt[0], rt[1], p.roof ? 0 : 0.3) * 1.05 + 0.08), n = (T * sr) | 0, L = new Float32Array(n), R = new Float32Array(n), out = [L, R];
  // cola: rebotes cada vez más seguidos (4πc³t²/V por segundo) hasta fundirse. Los graves llegan iguales a los dos oídos
  const t0 = Math.max(0.002, 2.4 * p.V / p.Q / c), kl = 1 - Math.exp(-6.2832 * 320 / sr), km = 1 - Math.exp(-6.2832 * 2600 / sr), dl = 6.9 / rt[0], dm = 6.9 / rt[1], dh = 6.9 / rt[2]; let a0 = 0, b0 = 0, b1 = 0, el = 1, em = 1, eh = 1;
  const gl = Math.exp(-dl / sr), gm = Math.exp(-dm / sr), gh = Math.exp(-dh / sr), D0 = 12.566 * c * c * c / p.V / sr; let le = 0;
  for (let i = (t0 * sr) | 0, i1 = i; i < n; i++) {
    const t = i / sr, q = Math.min(0.5, Math.max(0.004, D0 * t * t)), am = 1 / Math.sqrt(q), up = Math.min(1, (i - i1 + 1) / (0.004 * sr)), x = rnd() < q ? (rnd() < 0.5 ? -am : am) * up : 0, y = rnd() < q ? (rnd() < 0.5 ? -am : am) * up : 0; if (!((i - i1) % 32)) { const u = (i - i1) / sr; el = Math.exp(-dl * u); em = Math.exp(-dm * u); eh = Math.exp(-dh * u); } else { el *= gl; em *= gm; eh *= gh; }
    a0 += ((x + y) * 0.7 - a0) * kl; b0 += (x - b0) * km; b1 += (y - b1) * km; const lo = a0 * el * 1.5, l = lo + (b0 - a0 * 0.7) * em + (x - b0) * eh * 0.8, r = lo + (b1 - a0 * 0.7) * em + (y - b1) * eh * 0.8; L[i] = l; R[i] = r; le += l * l + r * r;
  }
  // cuartos pequeños: las frecuencias que caben justas entre dos paredes se quedan sonando
  const md = p.roof ? Math.min(0.35, 9 / p.V) : 0; if (md > 0.03) { const mo = []; for (const w of p.dim) for (const k of [1, 2]) { const f = c * k / (2 * w); if (f > 28 && f < 190) mo.push([6.2832 * f / sr, (0.7 + rnd() * 0.6) / k, rnd() * 6.28]); } const A = Math.sqrt(le / Math.max(1, rt[0] * sr * 0.15)) * Math.sqrt(md) * 0.55; for (const [w, g, f] of mo) for (let i = (t0 * sr) | 0; i < n; i++) { const v = Math.sin(w * i + f) * g * A * Math.exp(-dl * 0.8 * i / sr); L[i] += v; R[i] += v; } }
  // cada pared medida devuelve su rebote: un puñado de golpes muy juntos, porque ninguna es lisa. Los blandos devuelven menos y más apagado
  const eb = [new Float32Array(n), new Float32Array(n)], ed = [new Float32Array(n), new Float32Array(n)]; let ee = 0; const tap = (d, px, am, ah, k) => { const g = Math.sqrt(1 - am) / (2 * d + 1.5) * k, hf = Math.min(1, (1 - ah) * Math.exp(-d / 60)), gL = Math.sqrt((1 - px * 0.75) / 2), gR = Math.sqrt((1 + px * 0.75) / 2), sm = 0.0006 + d * 0.0001, N = 9; for (let j = 0; j < N; j++) { const t = 2 * d / c + rnd() * sm * (j ? 1 + j * 0.25 : 0), i = (t * sr) | 0, w = g * (j ? 0.45 : 1) * (rnd() < (j ? 0.5 : 0.92) ? 1 : -1); if (i >= n - 20) continue; const e = [(i + Math.max(0, px) * 0.0003 * sr) | 0, (i + Math.max(0, -px) * 0.0003 * sr) | 0]; eb[0][e[0]] += w * gL * hf; eb[1][e[1]] += w * gR * hf; ed[0][e[0]] += w * gL * (1 - hf); ed[1][e[1]] += w * gR * (1 - hf); } };
  for (let k = 0; k < p.d.length; k++) if (p.am[k] < 1) { const an = (k + 0.5) / p.d.length * 6.2832, px = Math.cos(an); tap(p.d[k], px, p.am[k], p.ah[k], 1); const o = (k + (p.d.length >> 1)) % p.d.length; if (p.am[o] < 1) for (let j = 1; j <= 5; j++) tap(p.d[k] + j * (p.d[k] + p.d[o]), px, 1 - (1 - p.am[k]) * Math.pow((1 - p.am[k]) * (1 - p.am[o]), j), 1 - (1 - p.ah[k]) * Math.pow((1 - p.ah[k]) * (1 - p.ah[o]), j), 0.55); } // y va y viene entre dos paredes enfrentadas
  if (p.roof) { tap(Math.max(0.4, p.dim[2] - 1.5), 0, 0.06, 0.1, 1.2); tap(1.5, 0, 0.1, 0.2, 0.8); }
  for (let q = 0; q < 2; q++) { const kd = 1 - Math.exp(-6.2832 * 1300 / sr), A = eb[q], B = ed[q]; let y = 0; for (let i = 0; i < n; i++) { y += (B[i] - y) * kd; A[i] += y * 2.2; ee += A[i] * A[i]; } }
  // reparto entre rebotes sueltos y cola: al aire libre casi todo son rebotes; en una sala viva, cola
  const we = p.roof ? 0.38 : 0.72, kE = ee > 0 ? Math.sqrt(we / ee * 2) : 0, kL = le > 0 ? Math.sqrt((ee > 0 ? 1 - we : 1) / le * 2) : 0, hp = Math.exp(-6.2832 * 38 / sr); for (let q = 0; q < 2; q++) { const A = out[q], B = eb[q]; let px = 0, py = 0; for (let i = 0; i < n; i++) { const v = A[i] * kL + B[i] * kE; py = hp * (py + v - px); px = v; A[i] = py; } for (let i = 0, f = (0.03 * sr) | 0; i < f; i++) A[n - 1 - i] *= i / f; }
  return out;
}
const SRC = `const K = ${irKernel.toString()}; onmessage = (e) => { const m = e.data, o = K(m.p, m.sr); postMessage({ id: m.id, k: m.k, o }, [o[0].buffer, o[1].buffer]); };`;
export function irParams(S) { const x = S.d[0] + S.d[RAYS >> 1], y = S.d[RAYS >> 2] + S.d[(RAYS * 3) >> 2]; let per = 0; for (const d of S.d) per += d * 0.314; return { rt: S.rt, V: S.V, Q: per * S.h + 2 * S.area, d: S.d, am: S.abs.map((a) => (a ? a[1] : 1)), ah: S.abs.map((a) => (a ? a[2] : 1)), roof: S.roof ? 1 : 0, dim: [x, y, S.h], seed: Math.round(S.x * 7 + S.y * 131) }; }
export class RoomSound {
  constructor(e, comp) {
    this.e = e; const C = (this.C = e.ctx); this.out = C.createGain(); this.out.gain.value = 1.1; this.out.connect(comp); this.S = []; this.n = { ir: 0, eco: 0, reb: 0 }; this.refl = new Map(); this.live = 0;
    for (let i = 0; i < SLOTS; i++) { const cv = C.createConvolver(), inp = C.createGain(); cv.normalize = false; inp.connect(cv); cv.connect(this.out); this.S.push({ i, cv, inp, sv: null, busy: 0, k: 0 }); }
    try { const u = URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' })); this.w = new Worker(u); URL.revokeObjectURL(u); this.w.onmessage = (m) => this.got(m.data); this.w.onerror = (x) => { x.preventDefault?.(); this.w.terminate(); this.w = null; for (const s of this.S) if (s.want) { this.got({ id: s.i, k: s.k, o: irKernel(irParams(s.want), C.sampleRate) }); } }; } catch (x) { this.w = null; }
    // los bucles (motores, generadores, fuego) suenan en la sala del que escucha
    this.loop = C.createGain(); this.lg = null;
    // red del eco lejano: cuatro paredes o laderas, cada una con su retraso, su lado y lo que se come el aire
    this.echo = C.createGain(); this.far = C.createConvolver(); this.far.normalize = false; const b = e.buf.get('ir_far'); if (b) this.far.buffer = b[0]; const fo = (this.fo = C.createGain()); fo.gain.value = 1; this.far.connect(fo); fo.connect(this.out); this.taps = [0, 1, 2, 3].map(() => { const d = C.createDelay(4), g = C.createGain(), f = C.createBiquadFilter(), p = e.space.spot(this.far); f.type = 'lowpass'; f.Q.value = 0.4; g.gain.value = 0; this.echo.connect(d); d.connect(g); g.connect(f); f.connect(p.in); return { d, g, f, p }; }); this.eT = 0; this.sent = -9; this.has = false;
  }
  got(m) { const s = this.S[m.id]; if (m.k !== s.k) return; const b = this.C.createBuffer(2, m.o[0].length, this.C.sampleRate); b.copyToChannel(m.o[0], 0); b.copyToChannel(m.o[1], 1); s.cv.buffer = b; s.sv = s.want; s.want = null; s.T = b.duration; this.n.ir++; }
  // la sala ya calculada que más se parece; si ninguna vale, se encarga (tarda milisegundos) y mientras suena la más parecida
  slot(sv, own) {
    const t = this.C.currentTime; let b = null, bd = 1e9, w = null, wd = 1e9; for (const s of this.S) { if (s.sv) { const d = unlike(s.sv, sv); if (d < bd) { bd = d; b = s; } } if (s.want) { const d = unlike(s.want, sv); if (d < wd) { wd = d; w = s; } } }
    const lim = own ? 0.24 : 0.34; if (bd > lim && wd > lim) { let v = null; for (const s of this.S) if (s !== this.cur && !s.want && s.busy < t && (!v || s.busy < v.busy)) v = s; if (v && t - (own ? this.ownT ?? -9 : this.anyT ?? -9) > (own ? 0.8 : 0.45)) { this.anyT = t; if (own) this.ownT = t; /* cambiar la sala de un convolucionador ocupa el hilo del juego unos milisegundos: no más de dos por segundo */ v.want = sv; v.k++; v.sv = null; if (this.w) this.w.postMessage({ id: v.i, k: v.k, sr: this.C.sampleRate, p: irParams(sv) }); else this.got({ id: v.i, k: v.k, o: irKernel(irParams(sv), this.C.sampleRate) }); if (v.sv) return v; if (v === b) { b = null; bd = 1e9; for (const s of this.S) if (s.sv) { const d = unlike(s.sv, sv); if (d < bd) { bd = d; b = s; } } } } }
    return bd < 8 || (b && sv.roof === b.sv.roof) ? b : null;
  }
  update(dt) {
    const e = this.e, L = e.lis, W = e.g.world; if (!L || !W) return; this.uT = (this.uT || 0) - dt; if (this.uT > 0) return; this.uT = 0.12; const sv = (this.here = survey(W, L.x, L.y)), s = this.slot(sv, true), t = this.C.currentTime;
    if (s && s !== this.cur) { this.cur = s; const g = this.C.createGain(), o = this.lg; g.gain.value = 0; g.gain.linearRampToValueAtTime(1, t + 0.4); this.loop.connect(g); g.connect(s.inp); if (o) { o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(o.gain.value, t); o.gain.linearRampToValueAtTime(0, t + 0.4); setTimeout(() => { this.loop.disconnect(o); o.disconnect(); }, 600); } this.lg = g; } if (this.cur) this.cur.busy = t + 1.5;
    if ((this.eT -= 0.12) <= 0 && t - this.sent > 2.5) { this.eT = 1.2; this.horizon(L, W, sv, t); }
  }
  // lo que devuelve el eco alrededor: fachadas enteras entre 20 y 170 m y laderas empinadas hasta 1 km
  horizon(L, W, sv, t) {
    this.fo.gain.setTargetAtTime(sv.roof ? 0.12 + 0.5 * sv.open : 1, t, 0.3); if (sv.roof) return; const F = []; for (let k = 0; k < 16; k++) { const an = (k + 0.5) / 16 * 6.2832, ux = Math.cos(an), uy = Math.sin(an); let d = 0, th = 0; W.trace(L.x, L.y, L.x + ux * 170, L.y + uy * 170, (i, q) => { if (i < 0) return true; if (W.top[i] > 2.4 && W.solidAt(i, 2)) { d = q * 170; return true; } return false; }); if (d > 20) F.push([d, ux, 0.8 / (1 + d / 26), 5200 / (1 + d / 60), an]); }
    const T = e2(this.e.g); if (T) { const h0 = T.height(L.x, L.y); for (let k = 0; k < 14; k++) { const an = k / 14 * 6.2832, ux = Math.cos(an), uy = Math.sin(an); let b = 0, bd = 0; for (let d = 140; d <= 980; d += 70) { const x = L.x + ux * d, y = L.y + uy * d; if (x < 60 || y < 60 || x > T.size - 60 || y > T.size - 60) break; const G = T.grad(x, y), face = G[0] * ux + G[1] * uy, up = T.height(x, y) - h0, q = up > 14 && face > 0.12 ? Math.min(1, face * 2.2) * Math.min(1, up / 60) / (1 + d / 260) : 0; if (q > b) { b = q; bd = d; } } if (b > 0.05) F.push([bd, ux, b * 0.62, 1500 / (1 + bd / 900), an]); } }
    F.sort((a, b) => b[2] - a[2]); const out = []; for (const f of F) { if (out.length === 4) break; if (out.some((o) => Math.abs(o[0] - f[0]) < 9 || (Math.abs(Math.atan2(Math.sin(o[4] - f[4]), Math.cos(o[4] - f[4]))) < 0.5 && Math.abs(o[0] - f[0]) < 90))) continue; out.push(f); }
    this.has = out.length > 0; this.map = out; this.taps.forEach((p, i) => { const f = out[i]; if (!f) { p.g.gain.setTargetAtTime(0, t, 0.05); return; } p.d.delayTime.setValueAtTime(Math.min(3.95, 2 * f[0] / C0), t); p.g.gain.setValueAtTime(f[2], t); p.f.frequency.setValueAtTime(f[3], t); p.p.set({ pan: clamp(f[1], -0.9, 0.9), dx: Math.cos(f[4]) * f[0], dy: Math.sin(f[4]) * f[0] }, t, 0.01); }); this.n.eco = out.length;
  }
  // lo que sale de un sonido hacia las salas. f: última pieza seca antes del reparto, ya con su nivel (g·P.g) y su filtro
  send(f, pn, nodes, x, y, o, P, g) {
    const here = this.here; if (!here || !this.cur) return; const W = this.e.g.world, wf = Math.pow(Math.min(1.2, (o.wet ?? 0.25) / 0.6), 0.6), K = (S) => (S.roof ? 0.95 : 2) * Math.min(1.25, Math.pow(0.6 / S.rc, 0.75)), lv = g * P.g; if (lv <= 0) return; const to = (s, v, n) => { const q = v / lv; if (v < 0.0012 || !s) return; const a = this.C.createGain(); a.gain.value = Math.min(40, q); n.connect(a); a.connect(s.inp); nodes.push(a); s.busy = Math.max(s.busy, this.C.currentTime + (P.delay || 0) + 1 + (s.T || 1)); };
    if (P.d > 170 || (lv < 0.012 + 0.012 * (this.e.thin | 0) && P.d > 4)) { /* lejos o casi inaudible: no merece medir su sala */ to(this.cur, g * P.g * 0.25 * wf, f); return; }
    const src = P.d < 1.2 ? here : survey(W, x, y), same = P.d < 1.2 || (src.roof === here.roof && P.tr > 0.6 && (!src.roof || Math.abs(Math.log(src.area / here.area)) < 0.9)), n = P.g / 1.5;
    if (same) { to(this.cur, g * wf * K(here) * 1.4 * Math.pow(n, here.roof ? 0.25 : 0.6), f); }
    else { to(this.slot(src), g * wf * K(src) * 1.1 * Math.pow(P.g, 0.7) * Math.sqrt(P.tr), pn); to(this.cur, g * wf * K(here) * 0.7 * P.g, pn); }
    if (o.loud && this.live < [12, 6, 3, 0][this.e.thin | 0]) this.early(nodes, x, y, o, P, g, src);
  }
  // primeros rebotes de un ruido fuerte que no es propio: por cada pared, el punto que da el camino más corto fuente-pared-oído, si se ve desde aquí
  early(nodes, x, y, o, P, g, src) {
    if (P.d < 2.5 || P.d > 75) return; const L = this.e.lis, W = this.e.g.world, k = ((x * 0.7) | 0) + ',' + ((y * 0.7) | 0) + ',' + (L.x | 0) + ',' + (L.y | 0) + ',' + W.airVersion; let R = this.refl.get(k);
    if (!R) {
      const A = []; for (const Q of [src, this.here]) for (let i = 0; i < RAYS; i++) { if (!Q.m[i] || Q.d[i] > 40) continue; const h = Q.hit[i], hx = h[0] + (Q.x - h[0]) / Q.d[i] * 0.3, hy = h[1] + (Q.y - h[1]) / Q.d[i] * 0.3, a = Math.hypot(hx - x, hy - y), b = Math.hypot(hx - L.x, hy - L.y); A.push([a + b, hx, hy, Q.abs[i], Q === src ? 1 : 0]); }
      A.sort((a, b) => a[0] - b[0]); R = []; for (const q of A) { if (R.length === 4) break; const de = (q[0] - P.d) / C0; if (de < 0.0015 || de > 0.25 || R.some((r) => Math.abs(r.at - de) < 0.004 || Math.hypot(r.x - q[1], r.y - q[2]) < 2.5)) continue; if (!W.losHard(q[1], q[2], 1.6, L.x, L.y, 1.6) || (!q[4] && !W.losHard(q[1], q[2], 1.6, x, y, 1.6))) continue; const px = Math.hypot(q[1] - L.x, q[2] - L.y); R.push({ at: de, x: q[1], y: q[2], g: 2.6 / (q[0] + 1.2) * Math.sqrt(1 - q[3][1]) * 0.62, lp: 16000 * (1 - q[3][2]) / (1 + q[0] / 55), pan: clamp((q[1] - L.x) / Math.max(2.5, px), -1, 1) * 0.9 }); }
      if (this.refl.size > 60) this.refl.clear(); this.refl.set(k, R);
    }
    const s = nodes[0]; for (const r of R) { const v = Math.min(1.3, r.g) * g; if (v < 0.01) continue; const d = this.C.createDelay(0.5), a = this.C.createGain(), f = this.C.createBiquadFilter(), N = [d, a, f]; d.delayTime.value = r.at; a.gain.value = v; f.type = 'lowpass'; f.frequency.value = Math.max(400, r.lp); f.Q.value = 0.4; s.connect(d); d.connect(a); a.connect(f); const dest = o.bus || this.e.sfx; if (!this.e.space.put(f, dest, { dx: r.x - this.e.lis.x, dy: r.y - this.e.lis.y }, N, s.buffer.numberOfChannels)) { const p = this.C.createStereoPanner(); p.pan.value = r.pan; f.connect(p); p.connect(dest); N.push(p); } this.n.reb++; this.live++; setTimeout(() => { this.live--; for (const q of N) q.disconnect(); }, ((P.delay || 0) + 0.4 + s.buffer.duration) * 1000 + 400); }
  }
  // el estampido se va hasta las fachadas y las laderas y vuelve. v: volumen al salir
  distant(key, x, y, P, v, rate = 1) { if (!this.has || !this.far.buffer || P.d > 420 || v < 0.03) return; const W = this.e.g.world, S = survey(W, x, y), k = v * (S.roof ? 0.25 + 0.5 * S.open : 1) / (1 + P.d / 130), b = this.e.pick(key); if (!b || k < 0.02) return; const s = this.C.createBufferSource(), g = this.C.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = k; s.connect(g); g.connect(this.echo); s.start(this.C.currentTime + Math.min(1, P.delay || 0)); this.sent = this.C.currentTime; s.onended = () => g.disconnect(); }
  // golpe de presión: los muros paran poco los graves y un pasillo o un cuarto los concentran. k: tamaño
  thump(x, y, P, k) {
    const here = this.here; if (!here || P.d > 140) return; const sp = P.tr < 0.7 ? this.e.g.world.soundPath(x, y) : null, len = sp ? Math.max(P.d, sp.len) : P.d, dir = this.e.g.world.transmission(x, y, this.e.lis.x, this.e.lis.y, 1.2).tr, open = sp ? 1 / (1 + (sp.len - P.d) * 0.05) : dir > 0.5 ? 1 : 0, wall = Math.pow(dir, 0.32), box = here.roof ? 1 + 0.9 * clamp(1 - Math.log(here.V / 30) / 3, 0, 1) : 0.55;
    const v = k * Math.max(open, wall) * box * 3.4 / Math.pow(len + 3, 0.95); if (v < 0.02) return; this.e.play('thump', x, y, { pr: { g: 1, lp: 150, pan: P.pan * 0.4, dx: P.dx, dy: P.dy, sk: 0.4, d: 0.5, delay: P.delay, tr: 1 }, gain: Math.min(1.6, v), wet: 0.35, rate: rnd(0.9, 1.05) }); this.last = v;
  }
}
const e2 = (g) => (g.terr && g.terr.kz ? g.terr : null);
