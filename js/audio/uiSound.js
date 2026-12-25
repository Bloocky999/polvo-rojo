// Sonidos de los menús: cuatro juegos sintetizados, a elegir en Ajustes, también a ciegas. Cada juego tiene los mismos seis gestos:
// pasar por encima, pulsar, volver, cambiar una opción, no se puede y salir a la partida. Todo se genera la primera vez que hace falta.
// Va por su propio contexto porque el del juego no existe hasta que se despliega. El navegador no deja sonar nada antes del primer clic.
import { white, pink, filt, env, add, f32, modal, sweep, norm, fade, sat, grain } from './dsp.js';
import { RNG, store } from '../core/util.js';
import { realBank } from './realBank.js';
export const UI_SETS = [['metal', 'Mecanismo', 'Selector, cerrojo y chapa'], ['papel', 'Mapa', 'Papel, lápiz y cartón'], ['radio', 'Radio', 'Portadora, tonos cortos y pulsador'], ['madera', 'Madera', 'Golpes secos y graves']];
const SR = 44100, len = (s) => f32((s * SR) | 0), cut = (a, g = 1) => { norm(a, 0.9 * g); return fade(a, SR, 0.0004, 0.012); };
const tick = (r, f, q, tau, dur = 0.05) => { const a = white((dur * SR) | 0, r); filt(a, 'bp', f, q, SR); return env(a, SR, 0.0002, tau); };
const seq = (dur, L) => { const a = len(dur); for (const [b, t, g] of L) add(a, b, t * SR, g); return a; };
const ring = (r, dur, M) => modal((dur * SR) | 0, SR, M.map(([f, d, a]) => ({ f: f * r.range(0.985, 1.015), d, a })), r);
const rub = (r, dur, f, q, wob) => { const a = pink((dur * SR) | 0, r), n = a.length; filt(a, 'bp', f, q, SR); let w = 0; for (let i = 0; i < n; i++) { if (i % 90 === 0) w = 1 - wob + wob * r.next(); a[i] *= Math.sin(Math.PI * i / n) ** 1.4 * w; } return norm(a, 1); };
const tone = (f, dur, h = 0.25) => { const n = (dur * SR) | 0, a = f32(n); for (let i = 0; i < n; i++) { const t = i / SR, e = Math.min(1, i / 90) * Math.min(1, (n - i) / 260); a[i] = (Math.sin(6.28318 * f * t) + h * Math.sin(6.28318 * f * 2 * t)) * e; } return a; };
const MAKE = {
  metal: {
    over: (r) => cut(seq(0.05, [[tick(r, 5200, 2.2, 0.0022), 0, 1], [ring(r, 0.04, [[6900, 0.004, 0.3]]), 0, 0.5]]), 0.3),
    click: (r) => cut(seq(0.16, [[tick(r, 3300, 1.6, 0.004), 0, 1], [ring(r, 0.1, [[2350, 0.012, 0.6], [4180, 0.008, 0.5], [7300, 0.005, 0.25]]), 0, 0.8], [tick(r, 1500, 1.4, 0.007), 0.034, 0.8], [ring(r, 0.09, [[1720, 0.016, 0.5], [3650, 0.01, 0.4]]), 0.034, 0.7]]), 0.8),
    back: (r) => cut(seq(0.17, [[tick(r, 1900, 1.4, 0.006), 0, 0.9], [ring(r, 0.1, [[1380, 0.014, 0.6], [2900, 0.008, 0.3]]), 0, 0.7], [tick(r, 900, 1.2, 0.01), 0.05, 0.8]]), 0.7),
    set: (r) => cut(seq(0.09, [[tick(r, 4100, 2, 0.003), 0, 1], [ring(r, 0.06, [[3150, 0.007, 0.5], [5400, 0.005, 0.3]]), 0.001, 0.7]]), 0.6),
    no: (r) => cut(seq(0.2, [[tick(r, 700, 1.1, 0.012), 0, 1], [tick(r, 620, 1.1, 0.014), 0.075, 0.9], [ring(r, 0.15, [[410, 0.03, 0.4]]), 0, 0.5]]), 0.65),
    go: (r) => cut(seq(0.62, [[rub(r, 0.16, 2600, 1.2, 0.5), 0, 0.35], [tick(r, 2100, 1.3, 0.008), 0.15, 1], [ring(r, 0.2, [[1240, 0.03, 0.6], [2760, 0.02, 0.5], [5100, 0.01, 0.3]]), 0.15, 0.8], [rub(r, 0.08, 3400, 1.2, 0.4), 0.27, 0.3], [tick(r, 1300, 1, 0.012), 0.34, 1.3], [ring(r, 0.28, [[880, 0.05, 0.8], [1960, 0.035, 0.6], [3900, 0.018, 0.4]]), 0.34, 1], [filt(tick(r, 160, 0.8, 0.03, 0.15), 'lp', 400, 0.7, SR), 0.34, 2.2]]), 0.95),
  },
  papel: {
    over: (r) => cut(rub(r, 0.055, 5600, 0.9, 0.7), 0.24),
    click: (r) => cut(seq(0.17, [[tick(r, 2300, 0.9, 0.006), 0, 0.9], [filt(tick(r, 420, 0.8, 0.012, 0.09), 'lp', 1200, 0.7, SR), 0, 1.6], [rub(r, 0.11, 4300, 0.7, 0.8), 0.018, 0.38]]), 0.75),
    back: (r) => cut(seq(0.24, [[rub(r, 0.2, 3300, 0.6, 0.85), 0, 0.8], [filt(tick(r, 330, 0.8, 0.012, 0.08), 'lp', 900, 0.7, SR), 0.13, 0.9]]), 0.6),
    set: (r) => { const a = len(0.1); for (let k = 0; k < 9; k++) add(a, grain(SR, r, 0.008, r.range(3500, 6200), 1.4, r.range(0.4, 1)), (0.004 + k * 0.008 + r.next() * 0.003) * SR); return cut(a, 0.45); },
    no: (r) => cut(seq(0.22, [[filt(tick(r, 260, 0.8, 0.02, 0.12), 'lp', 700, 0.7, SR), 0, 1.4], [filt(tick(r, 230, 0.8, 0.02, 0.12), 'lp', 700, 0.7, SR), 0.09, 1.3], [rub(r, 0.12, 2500, 0.8, 0.8), 0, 0.2]]), 0.65),
    go: (r) => cut(seq(0.7, [[rub(r, 0.34, 3000, 0.5, 0.9), 0, 0.8], [rub(r, 0.2, 5200, 0.7, 0.9), 0.12, 0.5], [filt(tick(r, 190, 0.7, 0.045, 0.25), 'lp', 650, 0.7, SR), 0.4, 2.6], [tick(r, 1700, 0.8, 0.014), 0.4, 0.8], [rub(r, 0.16, 3900, 0.6, 0.9), 0.42, 0.25]]), 0.95),
  },
  radio: {
    over: (r) => cut(seq(0.04, [[tone(1650, 0.022, 0.1), 0, 1], [tick(r, 3000, 1, 0.003), 0, 0.3]]), 0.14),
    click: (r) => cut(seq(0.15, [[tick(r, 2400, 1.2, 0.004), 0, 0.9], [tone(1180, 0.05), 0.012, 0.5], [filt(env(white((0.09 * SR) | 0, r), SR, 0.002, 0.022), 'bp', 1900, 0.8, SR), 0.05, 0.5]]), 0.55),
    back: (r) => cut(seq(0.16, [[tone(980, 0.045), 0, 0.5], [tone(735, 0.055), 0.05, 0.5], [filt(env(white((0.06 * SR) | 0, r), SR, 0.002, 0.014), 'bp', 1700, 0.8, SR), 0.1, 0.35]]), 0.5),
    set: (r) => cut(seq(0.06, [[tone(1480, 0.03), 0, 0.6], [tick(r, 2600, 1.2, 0.003), 0, 0.5]]), 0.4),
    no: (r) => { const a = seq(0.24, [[tone(415, 0.085, 0.6), 0, 0.8], [tone(415, 0.085, 0.6), 0.115, 0.8]]); return cut(filt(sat(a, 1.6), 'lp', 2600, 0.7, SR), 0.45); },
    go: (r) => { const h = filt(filt(white((0.62 * SR) | 0, r), 'bp', 1750, 0.7, SR), 'hp', 380, 0.7, SR); for (let i = 0; i < h.length; i++) { const t = i / SR; h[i] *= (t < 0.05 ? 1.1 : 0.16) * Math.min(1, i / 60) + (t > 0.5 ? 1.2 * Math.exp(-(t - 0.5) / 0.03) : 0); } return cut(sat(seq(0.72, [[tick(r, 2200, 1.2, 0.005), 0, 0.8], [h, 0.01, 0.9], [tone(1180, 0.08), 0.09, 0.4], [tone(1180, 0.08), 0.2, 0.4], [tone(1575, 0.17), 0.31, 0.45]]), 1.3), 0.7); },
  },
  madera: {
    over: (r) => cut(ring(r, 0.06, [[1150, 0.008, 0.7], [2380, 0.004, 0.3]]), 0.26),
    click: (r) => cut(seq(0.16, [[ring(r, 0.15, [[430, 0.024, 1], [905, 0.015, 0.6], [1710, 0.007, 0.3]]), 0, 1], [tick(r, 2600, 0.9, 0.0025), 0, 0.35]]), 0.8),
    back: (r) => cut(seq(0.18, [[ring(r, 0.17, [[290, 0.03, 1], [640, 0.018, 0.5]]), 0, 1], [tick(r, 1500, 0.9, 0.003), 0, 0.3]]), 0.75),
    set: (r) => cut(ring(r, 0.09, [[760, 0.013, 0.9], [1590, 0.007, 0.4]]), 0.55),
    no: (r) => cut(seq(0.26, [[ring(r, 0.14, [[185, 0.03, 1], [390, 0.016, 0.4]]), 0, 1], [ring(r, 0.14, [[175, 0.03, 1], [370, 0.016, 0.4]]), 0.095, 0.9]]), 0.8),
    go: (r) => cut(seq(0.75, [[ring(r, 0.2, [[430, 0.024, 1], [905, 0.015, 0.5]]), 0, 0.6], [ring(r, 0.2, [[540, 0.024, 1], [1130, 0.015, 0.5]]), 0.12, 0.7], [ring(r, 0.5, [[96, 0.12, 1.4], [215, 0.07, 0.9], [470, 0.03, 0.5]]), 0.25, 1.3], [sweep((0.3 * SR) | 0, SR, 78, 46, 0.12, 0.9), 0.25, 1]]), 0.95),
  },
};
export const GESTOS = ['over', 'click', 'back', 'set', 'no', 'go'], LEVEL = { over: 0.014, click: 0.07, back: 0.062, set: 0.045, no: 0.06, go: 0.1 };
// los cuatro juegos suenan igual de fuertes: si no, a ciegas ganaría siempre el más alto. Se mide el tramo de 25 ms más sonoro, con menos peso
// para los graves, que se oyen menos
const loud = (a) => { const b = filt(a.slice(), 'hp', 380, 0.6, SR), w = (0.025 * SR) | 0; let s = 0, m = 0; for (let i = 0; i < b.length; i++) { s += b[i] * b[i]; if (i >= w) s -= b[i - w] * b[i - w]; m = Math.max(m, s); } return Math.sqrt(m / w); };
export const cook = (set, k, seed = 1) => { const a = MAKE[set][k](new RNG((seed * 7919 + k.length * 31 + set.length) >>> 0)); let g = LEVEL[k] / (loud(a) || 1), p = 0; for (const v of a) p = Math.max(p, Math.abs(v)); g = Math.min(g, 0.95 / p); for (let i = 0; i < a.length; i++) a[i] *= g; return a; };
let C = null, out = null, vol = null; const buf = new Map(), last = {};
const level = () => { const v = (vol && vol()) || {}; return (v.master ?? 0.85) * (v.ui ?? 0.7); };
export const uiSet = () => store.get('uiSnd', 'papel'), setUiSet = (v) => store.set('uiSnd', v), bindVol = (f) => { vol = f; };
// arranca con el primer gesto de la persona
export function wake() { if (!C) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A({ latencyHint: 'interactive' }); out = C.createGain(); out.connect(C.destination); } if (C.state !== 'running') C.resume?.(); }
export function uiPlay(k, set = uiSet()) {
  if (!C || C.state === 'closed' || !MAKE[set] || (C.state !== 'running' && k === 'over')) return; const t = performance.now(); if (t - (last[k] || -99) < (k === 'over' ? 45 : k === 'set' ? 40 : 20)) return; last[k] = t; const g = level(); if (g < 0.005) return;
  const key = set + k; let L = buf.get(key); if (!L) { L = [1, 2, 3].map((s) => { const a = cook(set, k, s), b = C.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); return b; }); buf.set(key, L); } out.gain.value = g; const s = C.createBufferSource(); s.buffer = L[(Math.random() * L.length) | 0]; s.playbackRate.value = 0.98 + Math.random() * 0.04; s.connect(out); s.start();
}
// los botones de los menús, sin tocar cada uno: se escucha en el documento y se mira qué se ha pulsado
export function hookUi(where) {
  const hit = (e) => { const b = e.target.closest?.('button,select,summary,a,label.chk,[role=option],[role=button],input[type=range]'); return b && where(b) ? b : null; }; let on = null;
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
  document.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const b = hit(e); if (b === on) return; on = b; if (b && !b.disabled && !b.matches('input')) uiPlay('over', b.closest('[data-snd]')?.dataset.snd); });
  document.addEventListener('pointerdown', (e) => { const b = hit(e); if (b && b.disabled) uiPlay('no'); }, true);
  document.addEventListener('click', (e) => { const b = hit(e); if (!b || b.disabled || b.matches('input,select,label.chk')) return; const s = b.closest('[data-snd]')?.dataset.snd; uiPlay(b.dataset.g || (b.id === 'go' ? 'go' : b.closest('.seg,.tabs') || b.matches('summary') ? 'set' : /^(Volver|Cancelar|Cerrar|Salir|Ahora no)/.test(b.textContent) || b.matches('.logo') ? 'back' : 'click'), s); }, true);
  document.addEventListener('change', (e) => { if (where(e.target) && e.target.matches('input[type=checkbox],select')) uiPlay('set'); }, true);
  let n = 0; document.addEventListener('input', (e) => { if (e.target.matches('input[type=range]') && where(e.target) && ++n % 3 === 0) uiPlay('over'); }, true);
}
// montar y desmontar piezas en el selector de equipo: las mismas grabaciones que en la partida, con los tiempos de la mesa de montaje (1,25 s)
const FIT = { can_on: [[0.34, 'can_tap'], [0.45, 'can_turn', 0], [0.66, 'can_turn', 1], [0.87, 'can_turn', 2], [1.07, 'can_lock']], can_off: [[0.04, 'can_lock'], [0.17, 'can_turn', 3], [0.38, 'can_turn', 2], [0.59, 'can_turn', 0], [0.8, 'can_off']], clip_on: [[0, 'clip_on']], clip_off: [[0, 'clip_off']] }; let real = null;
export async function fitSound(k) { wake(); if (!C) return; const g = level(); if (g < 0.005) return; const B = await (real || (real = realBank(C, ['can_tap', 'can_turn', 'can_lock', 'can_off', 'clip_on', 'clip_off']))), t = C.currentTime + 0.01, v = C.createGain(); v.gain.value = g * 0.55; v.connect(C.destination); for (const [at, n, i] of FIT[k]) { const L = B.get(n), s = C.createBufferSource(); s.buffer = L[i ?? (Math.random() * L.length) | 0]; s.connect(v); s.start(t + at); } }
