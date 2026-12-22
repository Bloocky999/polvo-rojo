// Calcula el campo acústico en un hilo aparte, para que caminar no cueste tirones de 17-40 ms en el hilo del juego.
// Si el navegador no deja crear el hilo (o deja de responder), se calcula aquí como antes: suena igual.
import { fieldKernel, FIELD_R } from '../world/field.js';
const SRC = `const K = ${fieldKernel.toString()}; let air, nw, nh, hp, hf;
onmessage = (e) => { const m = e.data; if (m.air) { air = m.air; nw = m.nw; nh = m.nh; if (!hp || hp.length !== nw * nh * 2) { hp = new Int32Array(nw * nh * 2); hf = new Float32Array(nw * nh * 2); } }
  const D = m.D || new Float32Array(nw * nh), P = m.P || new Int32Array(nw * nh); K(air, nw, nh, m.x, m.y, D, P, hp, hf); postMessage({ D, P, x: m.x, y: m.y }, [D.buffer, P.buffer]); };`;
export class FieldRunner {
  constructor(W, usaHilo = true) {
    this.W = W; this.busy = false; this.win = null; this.spare = null; this.n = { hilo: 0, aqui: 0, evitados: 0 }; this.w = null;
    if (usaHilo) try { const u = URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' })); this.w = new Worker(u); URL.revokeObjectURL(u); this.w.onmessage = (e) => this.got(e.data); this.w.onerror = (e) => { e.preventDefault?.(); this.drop('no disponible'); }; } catch (e) { this.w = null; }
  }
  drop(why) { if (!this.w) return; console.info('Campo acústico en el hilo principal: hilo ' + why); this.w.terminate(); this.w = null; this.busy = false; }
  got(m) { const W = this.W; this.busy = false; this.n.hilo++; this.spare = W.sDist ? { D: W.sDist, P: W.sPar } : null; W.sDist = m.D; W.sPar = m.P; W.sWin = this.win; W.sfOrigin = [m.x + this.win.x0 / 4, m.y + this.win.y0 / 4]; W._sh = W._shf = null; } // las pilas de trabajo del cálculo directo ya no hacen falta (6,5 MB)
  // ¿hace falta recalcular? Si el oyente se ha movido, o si ha cambiado el aire en algún sitio que le llegue
  stale(x, y) { const W = this.W, o = this.asked; if (!o || Math.hypot(x - o.x, y - o.y) > 0.6) return true; if (o.v === W.airMods.length) return false;
    for (let i = o.v; i < W.airMods.length; i++) { const r = W.airMods[i], dx = Math.max(r[0] - o.x, 0, o.x - r[2]), dy = Math.max(r[1] - o.y, 0, o.y - r[3]); if (dx * dx + dy * dy < FIELD_R * FIELD_R) return true; }
    o.v = W.airMods.length; this.n.evitados++; return false; }
  run(x, y) {
    const W = this.W, now = performance.now(); if (this.busy) { if (now - this.t0 < 3000) return; this.drop('sin respuesta'); }
    this.asked = { x, y, v: W.airMods.length };
    if (!this.w || !W.sDist) { W.soundField(x, y); this.n.aqui++; return; } // el primero, aquí: hace falta ya
    const m = { x, y }, tr = []; const q = this.win, V = q && q.v === W.airMods.length && W.sameWindow(q, x, y) ? q : W.airWindow(x, y, true); if (V !== q) { m.air = V.air; m.nw = V.nw; m.nh = V.nh; tr.push(V.air.buffer); this.win = { nw: V.nw, nh: V.nh, x0: V.x0, y0: V.y0, v: V.v }; } m.x -= V.x0 / 4; m.y -= V.y0 / 4;
    if (this.spare) { m.D = this.spare.D; m.P = this.spare.P; tr.push(m.D.buffer, m.P.buffer); this.spare = null; }
    this.busy = true; this.t0 = now; this.w.postMessage(m, tr);
  }
}
