// El banco de sonidos, hecho de antemano: mientras se está en el menú, unos hilos aparte van sintetizando todo y al entrar en partida ya está. Antes se hacía
// en el hilo del juego durante la carga, varios segundos cada vez. Si aquí no hay hilos, o el audio va a otra frecuencia, se hace como antes.
import { buildBank, soundKeys } from './bank.js';
let R = null; // { sr, p: promesa del banco, n, total, on: a quién se le cuenta cómo va }
const hilo = () => (window.__genWorkerURL ? new Worker(window.__genWorkerURL) : new Worker(new URL('../worker/genWorker.js', import.meta.url), { type: 'module' }));
export function prepare() {
  if (R) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; let sr; try { const c = new A(); sr = c.sampleRate; c.close(); } catch (e) { return; }
  // los largos van primero, para que ninguno se quede solo al final
  const Q = soundKeys(sr).sort((a, b) => /^(gun|loop|expl|heli|plane|ir_)/.test(b) - /^(gun|loop|expl|heli|plane|ir_)/.test(a)), bank = new Map(), W = [], me = (R = { sr, n: 0, total: Q.length, on: null });
  me.p = new Promise((ok, no) => {
    const fin = (f, x) => { for (const w of W) w.terminate(); W.length = 0; f(x); };
    const sigue = (w) => { const k = Q.shift(); if (k) w.postMessage({ sound: k, sr }); };
    try { for (let i = Math.max(1, Math.min(4, (navigator.hardwareConcurrency >> 1) - 1)); i--;) { const w = hilo(); W.push(w); w.onerror = (e) => { e.preventDefault?.(); fin(no, new Error(e.message || 'sin hilo')); }; w.onmessage = (e) => { bank.set(e.data.key, e.data.L); me.n++; me.on?.(me.n / me.total); if (me.n === me.total) fin(ok, bank); else sigue(w); }; sigue(w); } } catch (e) { fin(no, e); }
  }); me.p.catch((e) => console.warn('Sonidos sin hilo aparte:', e.message));
}
export async function bankFor(sr, onProgress) {
  prepare(); if (R && R.sr === sr) { const me = R; me.on = onProgress; onProgress?.(me.n / me.total); try { const b = await me.p; me.on = null; return b; } catch (e) { /* se hace aquí */ } }
  return buildBank(sr, onProgress);
}
