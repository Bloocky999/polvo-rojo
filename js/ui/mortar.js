// Panel del mortero mientras lo sirves: qué granada va, cuántas quedan y si llega al punto que señalas, en el terreno o en el mapa.
// También dibuja, sobre el terreno, dónde caerá cada granada propia y cuánto le falta.
import { h } from './kit.js';
import { SHELL, KINDS, solve, spread, RMIN, RINGS, ringsText } from '../sim/fires.js';
const TAU = Math.PI * 2;
export class MortarPanel {
  constructor(g) {
    this.g = g; document.getElementById('mortP')?.remove(); this.b = {}; this.el = h('div#mortP', { hidden: true, role: 'group', 'aria-label': 'Mortero' }, KINDS.map((k, i) => (this.b[k] = h('button', { type: 'button', data: { k }, onclick: () => { const M = g.player.a.mort; if (M) M.shell = k; this.key = ''; } }, h('b', ''), h('span', h('kbd', String(i + 1)), SHELL[k].n), h('small', '')))), (this.i = h('div.mI', h('b', ''), h('small', '')))); document.body.append(this.el); for (const t of ['mousedown', 'pointerdown']) this.el.addEventListener(t, (e) => e.stopPropagation());
  }
  update(inp) {
    const g = this.g, a = g.player.a, M = a.alive && a.mort; if (this.el.hidden === !!M) this.el.hidden = !M; if (!M) { this.key = ''; return; } const p = g.mapOpen ? g.hud.field.map.cur : [inp.wx, inp.wy], d = p ? Math.hypot(p[0] - M.x, p[1] - M.y) : 0, S = p && solve(d, M.shell), T = M.tg, act = a.act && a.act.type === 'mortar';
    const t = T || act ? (T && !T.go ? 'Apuntando' : 'Cargando') : !p ? 'Señala el blanco' : !S ? (d < RMIN ? `Demasiado cerca, mínimo ${RMIN} m` : 'Fuera de alcance') : !(M.stock[M.shell] > 0) ? 'No quedan de estas' : `${Math.round(d)} m, ${ringsText(S.c)}: tarda ${Math.round(S.T)} s`, s = T || act ? 'F lo deja' : g.mapOpen ? 'Clic: disparar ahí. F: dejarlo' : 'Clic: disparar. M: apuntar en el mapa. F: dejarlo', bad = !(T || act) && p && (!S || !(M.stock[M.shell] > 0)), key = [t, s, bad, M.shell, ...KINDS.map((k) => M.stock[k])].join(); if (key === this.key) return; this.key = key;
    for (const k of KINDS) { const b = this.b[k]; b.className = (k === M.shell ? 'on' : '') + (M.stock[k] ? '' : ' no'); b.firstChild.textContent = M.stock[k]; b.lastChild.textContent = k === 'he' ? 'metralla' : k === 'smk' ? 'tapa la vista' : 'luz, 40 s'; } this.i.className = 'mI' + (bad ? ' bad' : ''); this.i.firstChild.textContent = t; this.i.lastChild.textContent = s;
  }
  // sobre el terreno: anillo del blanco mientras apuntas y cuenta atrás de lo que está en el aire
  draw(x, R, inp) {
    const g = this.g, a = g.player.a, M = a.mort, F = g.fires, ppm = R.view0.ppm, ring = (X, Y, r, c, w = 1.6, dash) => { const [sx, sy] = R.toScreen(X, Y); x.strokeStyle = c; x.lineWidth = w; if (dash) x.setLineDash(dash); x.beginPath(); x.arc(sx, sy, Math.max(5, r * ppm), 0, TAU); x.stroke(); x.setLineDash([]); return [sx, sy]; }, txt = (t, X, Y, c) => { x.font = '600 13px "Saira Condensed", sans-serif'; x.textAlign = 'center'; x.fillStyle = c; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 3; x.fillText(t, X, Y); x.shadowBlur = 0; x.textAlign = 'left'; };
    if (M && !g.mapOpen) { const d = Math.hypot(inp.wx - M.x, inp.wy - M.y), ok = !!solve(d), T = M.tg, [cx, cy] = ring(T ? T.x : inp.wx, T ? T.y : inp.wy, spread(d) * 1.6, ok || T ? 'rgba(214,163,65,.85)' : 'rgba(220,90,64,.8)', 1.6, [6, 5]); x.beginPath(); x.moveTo(cx - 9, cy); x.lineTo(cx + 9, cy); x.moveTo(cx, cy - 9); x.lineTo(cx, cy + 9); x.stroke(); ring(M.x, M.y, RMIN, 'rgba(220,90,64,.28)', 1.2, [3, 7]);
      // hasta dónde llega cada número de anillos, cerca del cursor: al cruzar una línea cambia solo
      const S = solve(d, M.shell), an = Math.atan2(inp.wy - M.y, inp.wx - M.x), w = Math.min(0.5, 26 / Math.max(d, 1)); if (S && !T) for (let c = S.c - 1; c <= S.c; c++) { const r = RINGS[c]; if (!(r > RMIN) || Math.abs(r - d) > 60) continue; const [sx, sy] = R.toScreen(M.x, M.y); x.strokeStyle = 'rgba(214,163,65,.5)'; x.lineWidth = 1.3; x.beginPath(); x.arc(sx, sy, r * ppm, an - w, an + w); x.stroke(); const [lx, ly] = R.toScreen(M.x + Math.cos(an - w * 0.6) * r, M.y + Math.sin(an - w * 0.6) * r); txt(ringsText(c), lx, ly - 5, 'rgba(236,200,130,.85)'); } }
    for (const o of F.shells) { if (o.side || !o.tx) continue; const s = Math.max(0, o.T - o.t), [cx, cy] = ring(o.tx, o.ty, o.sh === 'he' ? 7 : 8, o.sh === 'he' ? 'rgba(220,90,64,.5)' : 'rgba(214,214,200,.45)', 1.4, [4, 6]); txt(`${s.toFixed(0)} s`, cx, cy + 4, '#ffd9c8'); }
  }
  // en el mapa: alcance mínimo, blanco y granadas en vuelo
  map() { const g = this.g, M = g.player.a.mort, F = g.fires; return { M: M ? { x: M.x, y: M.y, r: RMIN, t: M.tg, R: RINGS.map((r, c) => [r, c]).filter((q) => q[0] > RMIN && (M.shell !== 'ill' || q[1] > 2)), c: (solve(Math.hypot((g.hud.field.map.cur || [1e9, 0])[0] - M.x, (g.hud.field.map.cur || [0, 1e9])[1] - M.y), M.shell) || {}).c } : null, tubes: F ? F.tubes.filter((q) => !q.side && !q.dead).map((q) => ({ x: q.x, y: q.y, n: q.left })) : [], air: F ? F.shells.filter((o) => !o.side && o.tx).map((o) => ({ x: o.tx, y: o.ty, s: Math.max(0, o.T - o.t) })) : [], clouds: F ? F.clouds.map((c) => ({ x: c.x, y: c.y, r: c.r, d: c.d })) : [], mines: g.mines ? g.mines.known().map((m) => ({ x: m.x, y: m.y })) : [] }; }
}

