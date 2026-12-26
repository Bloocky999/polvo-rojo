// Prueba del sonido 3D en Ajustes: uno mismo visto desde arriba y unos pasos que dan la vuelta alrededor. Se pueden coger y llevar a donde se quiera.
// Suena como esté puesta la opción en ese momento, para poder comparar sin parar la prueba.
import { h } from './kit.js';
import { Space } from '../audio/space.js';
import { realBank } from '../audio/realBank.js';
let X = null; // contexto propio: en el menú principal todavía no existe el de la partida
async function sound(vol) { if (!X) { const C = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); X = { C, buf: realBank(C, ['step_gravel']).then((m) => m.get('step_gravel')) }; } if (X.C.state !== 'running') X.C.resume(); X.L = await X.buf; X.e = { ctx: X.C, vol }; return X; }
const TURN = 9, R = 44, SVG = `<svg viewBox="-60 -60 120 120" aria-hidden="true"><circle class="o" r="${R}"/><path class="hd" d="M-5-13.5 0-19 5-13.5M-13.6-4c-4-1-5 1.5-5 4s1 5 5 4M13.6-4c4-1 5 1.5 5 4s-1 5-5 4"/><ellipse class="hd f" rx="13.6" ry="15"/><path class="hd" d="M-13-3C-9-19 9-19 13-3"/><g class="d"><circle class="w" r="9"/><circle class="p" r="4.5"/></g></svg>`;
export function earTest(vol) {
  const b = h('button.ear', { type: 'button', data: { mute: 1 }, 'aria-label': 'Prueba: unos pasos dan la vuelta a tu alrededor', 'aria-pressed': 'false' }), cap = h('span.earC', 'Probar'); b.innerHTML = SVG; const d = b.querySelector('.d'), w = b.querySelector('.w'); let on = 0, az = -0.9, last = 0, next = 0, n = 0, grab = false, moved = false, A = null, spot = null;
  const draw = () => d.setAttribute('transform', `translate(${(Math.sin(az) * R).toFixed(2)} ${(-Math.cos(az) * R).toFixed(2)})`), P = () => ({ pan: Math.sin(az) * 0.85, dx: Math.sin(az) * 8, dy: -Math.cos(az) * 8 });
  const say = () => { const c = Math.cos(az), s = Math.sin(az); cap.textContent = !on ? 'Probar' : c > 0.8 ? 'Delante' : c < -0.8 ? 'Detrás' : (c > 0.38 ? 'Delante, ' : c < -0.38 ? 'Detrás, ' : '') + (s > 0 ? 'derecha' : 'izquierda'); if (!on || c <= -0.38 || c >= 0.38) return; cap.textContent = s > 0 ? 'Derecha' : 'Izquierda'; };
  const stop = () => { if (!on) return; on = 0; b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); say(); if (spot) { const q = spot; spot = null; setTimeout(() => q.disconnect(), 700); } if (X) setTimeout(() => { if (!document.querySelector('.ear.on')) X.C.suspend(); }, 800); };
  const loop = (t) => {
    if (!on) return; if (!b.isConnected || !b.offsetParent) { stop(); return; } const dt = Math.min(0.1, (t - last) / 1000); last = t; if (!grab) az += dt / TURN * 6.2832; draw(); say();
    const C = A.C, now = C.currentTime; spot.set(P(), now, 0.03); if (now >= next) { next = now + 0.46; const s = C.createBufferSource(), g = C.createGain(); s.buffer = A.L[n++ % A.L.length]; s.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = 0.9 * vol.master; s.connect(g); g.connect(spot.in); s.start(); s.onended = () => { s.disconnect(); g.disconnect(); }; w.style.animation = 'none'; w.getBoundingClientRect(); w.style.animation = ''; }
    requestAnimationFrame(loop);
  };
  const start = async () => { if (on) return; on = 1; b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); for (const o of document.querySelectorAll('.ear.on')) if (o !== b) o.dispatchEvent(new Event('halt')); A = await sound(vol); if (!on) return; spot = new Space(A.e).spot(A.C.destination); spot.set(P(), A.C.currentTime, 0.001); next = A.C.currentTime + 0.05; last = performance.now(); requestAnimationFrame(loop); };
  const to = (e) => { const r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) > r.width * 0.16) az = Math.atan2(x, -y); draw(); };
  b.addEventListener('halt', stop);
  b.onpointerdown = (e) => { const r = b.getBoundingClientRect(); moved = false; if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.24) return; grab = moved = true; b.setPointerCapture(e.pointerId); to(e); start(); };
  b.onpointermove = (e) => { if (grab) to(e); }; b.onpointerup = b.onpointercancel = () => { grab = false; };
  b.onclick = () => { if (moved) { moved = false; return; } on ? stop() : start(); };
  draw(); return h('div.earT', b, cap);
}
