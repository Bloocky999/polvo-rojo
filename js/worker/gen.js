// Pide los trozos a un hilo aparte. Si el navegador no lo permite, se generan aquí, de uno en uno: el resultado es el mismo.
import { genChunk } from '../world/territory.js';
export class WorkerGen {
  constructor(seed, size, diff, kz) {
    this.T = null; this.diff = diff; this.cb = new Map(); this.ms = []; this.here = 0; this.w = null;
    try { this.w = window.__genWorkerURL ? new Worker(window.__genWorkerURL) : new Worker(new URL('./genWorker.js', import.meta.url), { type: 'module' }); this.w.onmessage = (e) => { const p = e.data, f = this.cb.get(p.key); this.ms.push(p.ms); this.cb.delete(p.key); f && f(p); }; this.w.onerror = (e) => { console.warn('Generador en hilo aparte no disponible:', e.message); e.preventDefault?.(); this.fall(); }; this.w.postMessage({ seed, size, diff, kz }); } catch (e) { this.w = null; }
  }
  fall() { this.w = null; const L = [...this.cb]; this.cb.clear(); for (const [k, f] of L) this.request(k, f); }
  request(key, cb) { if (this.w) { this.cb.set(key, cb); this.w.postMessage({ key }); } else setTimeout(() => cb(this.now(key)), 0); }
  now(key) { const t = performance.now(), p = genChunk(this.T, key, this.diff); this.ms.push(performance.now() - t); this.here++; return p; }
}
