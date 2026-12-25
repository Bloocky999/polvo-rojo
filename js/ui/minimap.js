// Minimapa de la esquina: un disco que se deshace por el borde, sin marco. El norte siempre arriba, como en el juego. Abarca más o menos según el
// tamaño del mapa, si vas a pie o en un vehículo (y a qué velocidad), si apuntas lejos o si estás bajo techo, y pasa de una escala a otra despacio.
// Enseña lo que ya sabes: terreno, los tuyos, vehículos propios, enemigos que se han visto y objetivos (los que quedan fuera, en el borde).
import { landLight } from './tacmap.js';
import { MiniFront } from './frontline.js';
import { col as C, ui } from './kit.js';
import { GM } from '../world/materials.js';
const TAU = Math.PI * 2, CELL = 64, PX_M = 2, OLD = 14; // m por casilla, px por metro en ellas, y s que se recuerda a un enemigo
const FL = { [GM.ASPHALT]: [118, 115, 104], [GM.PAVER]: [116, 111, 96], [GM.CURB]: [126, 121, 106], [GM.SLAB]: [112, 108, 95], [GM.GRASS]: [78, 88, 58], [GM.DIRT]: [92, 86, 68], [GM.GRAVEL]: [98, 93, 79], [GM.RUBBLE]: [100, 92, 76], [GM.WATER]: [70, 104, 118] }, SAND = [84, 79, 62];
export class MiniMap {
  constructor(g) { this.g = g; this.el = document.getElementById('mini'); this.cv = this.el.querySelector('canvas'); this.x = this.cv.getContext('2d'); this.lb = this.el.querySelector('span'); this.r = 0; this.t = 0; this.tiles = new Map(); }
  // radio que se quiere abarcar, en metros
  want(a) {
    const g = this.g, T = g.terr, lim = T ? (T.kz ? 420 : 300) : Math.max(g.world.wm, g.world.hm) * 0.62, foot = T ? (T.kz ? 95 : 80) : Math.max(38, Math.min(62, g.world.wm * 0.26)); if (a.veh) return Math.min(lim, foot * 1.7 + (a.veh.speed || 0) * (T ? 13 : 5));
    if (a.indoor && !g.mapOpen) return Math.min(26, foot * 0.55); return Math.min(lim, foot * (a.ads && a.w && (a.w.scope || a.w.rocket) ? 1.7 : a.sprint ? 1.2 : 1));
  }
  // Más allá del límite sigue el mismo suelo que hay en el borde (y las calles que salen), sin casas: se copia de la celda del límite.
  // casilla del territorio pintada desde las celdas cargadas. Se repinta de vez en cuando por si han abierto un hueco o puesto algo
  tile(i, j) {
    const W = this.g.world, k = i * 4096 + j, t = this.g.time; let q = this.tiles.get(k); if (q && t - q.t < 25) return q.c; if (this.made > 0) return q ? q.c : null; const x0 = i * CELL, y0 = j * CELL, E = 0.75, cx = (v) => Math.max(E, Math.min(W.wm - E, v)), cy = (v) => Math.max(E, Math.min(W.hm - E, v)); if (W.loadedAt && (!W.loadedAt(cx(x0 + 4), cy(y0 + 4)) || !W.loadedAt(cx(x0 + CELL - 4), cy(y0 + CELL - 4)))) return q ? q.c : null; this.made++;
    const n = CELL * PX_M, c = q ? q.c : document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), p = im.data; for (let v = 0, o = 0; v < n; v++) for (let u = 0; u < n; u++, o += 4) { const X = x0 + (u + 0.5) / PX_M, Y = y0 + (v + 0.5) / PX_M, out = X < 0 || Y < 0 || X >= W.wm || Y >= W.hm, m = W.idx(out ? cx(X) : X, out ? cy(Y) : Y); if (m < 0) { p[o] = SAND[0]; p[o + 1] = SAND[1]; p[o + 2] = SAND[2]; p[o + 3] = 255; continue; } if (out) { const s = W.bid[m] || W.top[m] > 0.4 ? SAND : W.gmat[m] === GM.DIRT && (W.gvar[m] & 127) >= 8 ? [148, 136, 106] : FL[W.gmat[m]] || SAND; p[o] = s[0]; p[o + 1] = s[1]; p[o + 2] = s[2]; p[o + 3] = 255; continue; } const top = W.top[m], gap = W.hi[m] > W.lo[m], f = W.flag[m]; let s = W.gmat[m] === GM.DIRT && (W.gvar[m] & 127) >= 8 ? [148, 136, 106] : FL[W.gmat[m]] || SAND; if (W.bid[m]) s = [168, 160, 138]; if (f & 4) s = [226, 198, 140]; else if (!gap && top > 2) s = [38, 38, 32]; else if ((gap ? W.lo[m] : top) > 0.4) s = [s[0] * 0.62, s[1] * 0.62, s[2] * 0.62]; p[o] = s[0]; p[o + 1] = s[1]; p[o + 2] = s[2]; p[o + 3] = 255; }
    x.putImageData(im, 0, 0); if (!q) { this.tiles.set(k, (q = { c })); if (this.tiles.size > 90) this.tiles.delete(this.tiles.keys().next().value); } q.t = t; return c;
  }
  update(dt, a) {
    const g = this.g, on = ui.mini !== 'no' && a.alive && !g.mapOpen && !document.body.classList.contains('touch'); if (this.el.hidden === on) this.el.hidden = !on; if (!on) return; const w = this.want(a); this.r = this.r ? this.r * Math.pow(w / this.r, 1 - Math.exp(-dt * (w > this.r ? 1.5 : 0.8))) : w;
    if ((this.t -= dt) > 0) return; this.t = a.veh ? 0.05 : 0.08; this.made = 0; this.draw(a);
  }
  draw(a) {
    const g = this.g, S = 208, x = this.x, R = S / 2, D = Math.min(2, window.devicePixelRatio || 1); if (this.cv.width !== S * D) this.cv.width = this.cv.height = S * D; const cx = a.veh ? a.veh.x : a.x, cy = a.veh ? a.veh.y : a.y, s = (R - 7) / this.r, X = (v) => (v - cx) * s, Y = (v) => (v - cy) * s, t = g.time;
    x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, S, S); x.translate(R, R); x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip(); x.fillStyle = g.terr ? 'rgb(92,86,68)' : `rgb(${SAND})`; x.fillRect(-R, -R, S, S); x.imageSmoothingQuality = 'high'; const W = g.world;
    { const B = g.terr, r = R / s; if (B) landLight(x, B, s, cx, cy, R); if (!B || this.r < 190) { const i0 = Math.floor((cx - r) / CELL), i1 = Math.floor((cx + r) / CELL), j0 = Math.floor((cy - r) / CELL), j1 = Math.floor((cy + r) / CELL); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = this.tile(i, j); if (c) x.drawImage(c, X(i * CELL), Y(j * CELL), CELL * s + 0.6, CELL * s + 0.6); } } x.globalAlpha = 1; }
    // el límite del mapa: línea roja discontinua que corre despacio
    { const l = X(0), u = Y(0), e = X(W.wm), d = Y(W.hm); if (l > -R || u > -R || e < R || d < R) { const P = (a, b, c, z) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, z); x.stroke(); }, F = 3 * R, l1 = Math.max(l, -F), e1 = Math.min(e, F), u1 = Math.max(u, -F), d1 = Math.min(d, F); x.setLineDash([7, 5]); x.lineWidth = 1.6; x.strokeStyle = 'rgba(226,64,48,.62)'; x.lineDashOffset = -((t * 5) % 12); if (u > -R) P(l1, u, e1, u); if (e < R) P(e, u1, e, d1); if (d < R) P(e1, d, l1, d); if (l > -R) P(l, d1, l, u1); x.setLineDash([]); x.lineDashOffset = 0; } }
    // Karzhán: la línea del frente, si pasa cerca
    if (g.warView && g.warView.lib && ui.mini !== 'no') { const F = (this.fl = this.fl || new MiniFront(g.terr)); F.update(g.warView, cx, cy, this.r); F.draw(x, s, cx, cy); }
    // hacia dónde miras
    { const an = a.aim, F = x.createRadialGradient(0, 0, 4, 0, 0, R * 0.8); F.addColorStop(0, 'rgba(240,236,220,.26)'); F.addColorStop(1, 'rgba(240,236,220,0)'); x.fillStyle = F; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R * 0.8, an - 0.52, an + 0.52); x.fill(); }
    const T = g.tac; if (T && T.rt && T.rt.length > 1) { x.strokeStyle = C('ac'); x.lineWidth = 1.8; x.setLineDash([5, 3]); x.beginPath(); T.rt.forEach((p, i) => (i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1])))); x.stroke(); x.setLineDash([]); }
    // un símbolo con contorno oscuro
    const ink = (f, w = 1.4) => { x.strokeStyle = 'rgba(10,11,10,.9)'; x.lineWidth = w; x.stroke(); x.fillStyle = f; x.fill(); }, tri = (px, py, an, r, f) => { x.save(); x.translate(px, py); x.rotate(an); x.beginPath(); x.moveTo(r, 0); x.lineTo(-r * 0.75, r * 0.72); x.lineTo(-r * 0.38, 0); x.lineTo(-r * 0.75, -r * 0.72); x.closePath(); ink(f, 1.8); x.restore(); }, dot = (px, py, r, f) => { x.beginPath(); x.arc(px, py, r, 0, TAU); ink(f); }, inR = (px, py, m = 5) => px * px + py * py < (R - m) * (R - m), OWN = C('own'), T1 = C('t1');
    for (const v of g.vehicles.list) { if (v.asleep || v.away || v.dead) continue; const crew = v.seats.filter((o) => o && o.alive), foe = crew.some((o) => o.team === 1); if (foe || (!crew.length && Math.hypot(v.x - cx, v.y - cy) > 60 && !v._vis)) continue; const px = X(v.x), py = Y(v.y); if (!inR(px, py)) continue; const L = Math.max(4.6, v.def.L * s * 0.5); x.save(); x.translate(px, py); x.rotate(v.h); x.beginPath(); x.rect(-L, -L * 0.45, L * 2, L * 0.9); ink(crew.length ? OWN : 'rgba(205,200,184,.85)', 1.6); x.restore(); }
    for (const q of g.troops || []) { const o = q.a; if (!o.alive || o.asleep || o.captive || o.veh) continue; const px = X(o.x), py = Y(o.y); if (inR(px, py)) dot(px, py, 2.2, OWN); }
    for (const h of g.hostiles) if (h.a._vis && h.a.alive) { const m = this.mem || (this.mem = new Map()), q = m.get(h.a) || {}; q.x = h.a.x; q.y = h.a.y; q.t = t; m.set(h.a, q); }
    for (const [o, q] of this.mem || []) { const age = t - q.t; if (age > OLD || !o.alive) { this.mem.delete(o); continue; } const px = X(q.x), py = Y(q.y); if (!inR(px, py)) continue; x.globalAlpha = Math.max(0.25, 1 - age / OLD); x.save(); x.translate(px, py); x.rotate(Math.PI / 4); x.beginPath(); x.rect(-2.7, -2.7, 5.4, 5.4); ink(C('foe') || '#dc5a40'); x.restore(); x.globalAlpha = 1; }
    for (const m of g.mates || g.squad) { const o = m.a; if (!o.alive || o === a || o.gone || (o.veh && o.veh === a.veh)) continue; let px = X(o.x), py = Y(o.y); const far = !inR(px, py, 7); if (far) { const d = Math.hypot(px, py), k = (R - 9) / d; px *= k; py *= k; x.globalAlpha = 0.6; } if (o.downed) { x.beginPath(); x.arc(px, py, 4.2, 0, TAU); ink(C('no')); x.fillStyle = '#fff'; x.fillRect(px - 2.4, py - 0.7, 4.8, 1.4); x.fillRect(px - 0.7, py - 2.4, 1.4, 4.8); } else if (far) dot(px, py, 2.4, m.human ? T1 : OWN); else tri(px, py, o.aim, 4.6, m.human ? '#e9dcae' : OWN); x.globalAlpha = 1; }
    x.restore();
    // objetivos: dentro, un cuadro; fuera, pegados al borde
    for (const q of this.goals || []) { let px = X(q.x), py = Y(q.y); const d = Math.hypot(px, py), out = d > R - 9; if (out) { const k = (R - 6) / d; px *= k; py *= k; } const r = q.small ? 3.4 : 4.4; if (out) { tri(px, py, Math.atan2(py, px), r + 1.4, q.col); } else { x.beginPath(); x.moveTo(px, py - r - 1); x.lineTo(px + r + 1, py); x.lineTo(px, py + r + 1); x.lineTo(px - r - 1, py); x.closePath(); ink(q.col, 1.8); if (q.t && this.r < 130 && q.t.length < 16) { x.font = "600 10.5px 'Saira Condensed',sans-serif"; x.textAlign = 'center'; x.lineWidth = 3; x.strokeStyle = 'rgba(10,11,10,.8)'; x.strokeText(q.t, px, py - r - 4); x.fillStyle = q.col; x.fillText(q.t, px, py - r - 4); } } }
    if (g.mark) { const px = X(g.mark.x), py = Y(g.mark.y); if (inR(px, py)) { x.strokeStyle = C('no'); x.lineWidth = 1.8; x.beginPath(); x.arc(px, py, 5.5, 0, TAU); x.stroke(); } }
    tri(0, 0, a.veh ? a.veh.h : a.aim, 6.4, '#fff'); x.font = "600 11px 'Saira Condensed',sans-serif"; x.textAlign = 'center'; x.fillStyle = 'rgba(240,238,226,.85)'; x.shadowColor = '#000'; x.shadowBlur = 3; x.fillText('N', 0, -R + 13); x.shadowBlur = 0;
    // regla: un tramo redondo que ocupa más o menos un tercio
    { const L = [10, 20, 25, 50, 100, 200, 250, 500].reduce((b, v) => (Math.abs(v * s - 46) < Math.abs(b * s - 46) ? v : b), 10); if (this.sc !== L || Math.abs((this.sw || 0) - L * s) > 1) { this.sc = L; this.sw = L * s; this.lb.textContent = `${L} m`; this.lb.style.setProperty('--w', `${(L * s).toFixed(0)}px`); } }
  }
}
