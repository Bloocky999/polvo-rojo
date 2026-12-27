// Cuadro del vehículo: la planta, con quién va en cada plaza y lo que está roto, y al lado lo justo. Quien conduce ve la velocidad y la marcha; quien
// dispara, hacia dónde mira la torreta; el pasajero, nada más. El resto solo sale cuando es un aviso.
import { $, h, add, icon, bar, col, HD } from './kit.js';
import { clamp, TAU } from '../core/util.js';
import { SM } from '../world/materials.js';
const paint = (q) => (q <= 0 ? col('no') : q < 0.45 ? col('wa') : q < 0.8 ? '#cfc58d' : 'rgba(233,231,221,.5)');
const status = (v) => (v.dead ? ['Destruido', 1] : v.over ? ['Volcado', 1] : v.fire > 0 ? ['Fuego: salid', 1] : v.startT > 0 ? ['Arrancando', 0] : !v.engine ? ['Motor parado', 0] : v.dig > 0.45 ? ['Atascado', 0] : v.temp > 0.95 ? ['Motor recalentado', 0] : v.hp.engine < 0.45 ? ['Motor averiado', 0] : null);
export class VehHud {
  constructor(g) { this.g = g; this.box = $('carBox'); this.key = ''; }
  update(a) {
    const v = a.veh, on = !!v && a.alive, B = this.box; if (B.hidden === on) B.hidden = !on; document.body.classList.toggle('driving', on && a.seat === 0); document.body.classList.toggle('inveh', on); if (!on) { this.key = ''; return; }
    const S = v.def.seats[a.seat], kind = a.seat === 0 ? 'con' : a.mount ? 'gun' : 'pas', key = v.id + kind + a.seat; if (key !== this.key) { this.key = key; this.build(v, a, S, kind); } const st = status(v), t = st ? st[0] : ''; if (this.st.textContent !== t) { this.st.textContent = t; this.st.classList.toggle('bad', !!(st && st[1])); }
    if (kind === 'con') this.driver(v); else if (kind === 'gun') this.gunner(v, a, S); else this.rider(v, a); this.plan(v, a);
  }
  build(v, a, S, kind) {
    const D = v.def, B = this.box; B.className = 'hud ' + kind; B.innerHTML = ''; this.st = h('span'); add(B, h('div.vh', this.st)); this.cv = h('canvas.vp', { width: 224, height: 336 });
    this.dl = h('div.vw'); if (kind === 'con') { this.sp = h('b'); this.gr = h('i'); this.gz = {}; for (const [k, t] of [['fuel', 'Combustible'], ['temp', 'Temperatura']]) this.gz[k] = h('div.gz', { title: t }, icon(k), h('div', bar(0))); this.lp = {}; add(B, h('div.vm', h('div', this.dl, h('div.lamps', ['engine', 'batt', 'wheel', 'hand', 'light', 'fire'].map((k) => (this.lp[k] = h('span', icon(k))))), this.gz.temp, this.gz.fuel, h('div.spd', this.sp, h('small', 'km/h'), this.gr)), this.cv)); }
    else if (kind === 'gun') { this.arc = h('canvas.arc', { width: 200, height: 200 }); add(B, h('div.vm', h('div', this.dl, this.arc), this.cv)); }
    else add(B, h('div.vm', h('div', this.dl), this.cv));
  }
  set(e, k, wa) { const u = e.querySelector('u'), b = e.firstChild; u.style.width = clamp(k, 0, 1) * 100 + '%'; b.className = 'bar' + (wa ? ' ' + wa : ''); }
  tell(L) { const t = L.filter(Boolean).map((q) => `<span>${q}</span>`).join(''); if (t !== this.tx) { this.tx = t; this.dl.innerHTML = t; } }
  driver(v) {
    const D = v.def; this.sp.textContent = Math.round(v.speed * 3.6); this.gr.textContent = v.vf < -0.4 ? 'R' : v.engine && v.speed > 0.3 ? String(v.gear) : 'N'; const f = v.fuel / D.fuel, hot = v.temp || 0; this.set(this.gz.fuel.lastChild, f, f < 0.15 || v.leak > 0 ? 'wa' : ''); this.gz.temp.hidden = hot < 0.8; this.set(this.gz.temp.lastChild, hot, hot > 0.95 ? 'no' : 'wa');
    const flat = D.comps.some((c) => c.wheel && v.hp[c.id] <= 0), L = this.lp, s = (k, c) => { L[k].className = c; L[k].hidden = !c; }; s('engine', v.hp.engine <= 0 ? 'no' : v.hp.engine < 0.45 ? 'wa' : ''); s('batt', v.hp.battery <= 0 ? 'no' : ''); s('wheel', flat ? 'no' : ''); s('hand', v.ctl.hand && v.engine ? 'on' : ''); s('light', v.lit ? 'on' : ''); s('fire', v.fire > 0 ? 'no' : ''); this.tell([v.leak > 0 && 'Pierde combustible']);
  }
  gunner(v, a, S) {
    const M = a.mount, o = M.o, c = this.arc, x = c.getContext('2d'), D = v.def, rel = ((M.aim - v.h + Math.PI) % TAU + TAU) % TAU - Math.PI, full = o.arc[1] - o.arc[0] > 6.28; x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 100, 100); x.save(); x.translate(50, 50); x.strokeStyle = 'rgba(233,231,221,.35)'; x.lineWidth = 1; x.beginPath(); x.arc(0, 0, 42, 0, TAU); x.stroke(); for (let k = 0; k < 24; k++) { const q = k * TAU / 24, r = k % 6 ? 39 : 35; x.beginPath(); x.moveTo(Math.cos(q) * 42, Math.sin(q) * 42); x.lineTo(Math.cos(q) * r, Math.sin(q) * r); x.stroke(); }
    if (!full || o.ring) { const L = o.ring ? [M.rg - o.ring.lim, M.rg + o.ring.lim] : o.arc; x.fillStyle = 'rgba(205,185,140,.2)'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 42, -Math.PI / 2 + L[0], -Math.PI / 2 + L[1]); x.fill(); } const k = 30 / D.L; x.strokeStyle = 'rgba(233,231,221,.6)'; x.strokeRect(-D.W / 2 * k, -15, D.W * k, 30); x.beginPath(); x.moveTo(-3, -12); x.lineTo(0, -15); x.lineTo(3, -12); x.stroke(); x.rotate(rel - Math.PI / 2); x.strokeStyle = col('ac'); x.lineWidth = 2; x.beginPath(); x.moveTo(3, 0); x.lineTo(41, 0); x.stroke(); if (o.shield) { x.beginPath(); x.arc(0, 0, 8, -0.8, 0.8); x.stroke(); } x.restore();
    this.tell(M.list ? [v.hp.loader <= 0.05 && 'Cargador roto: a mano', v.hp.traverse <= 0.05 && 'Giro a manivela', M.blurry && 'Visor roto', !v.hatch[a.seat] ? '' : 'Escotilla abierta'] : []);
  }
  rider(v, a) {
    const D = v.def, S = D.seats[a.seat], gl = D.panels.map((p, i) => [p, i]).filter(([p]) => p.m === SM.GLASS || p.m === SM.BGLASS), br = gl.filter(([, i]) => (v.wear[i] || 0) >= 0.95).length, f = v.fuel / D.fuel; this.tell([S.open && !v.def.body.ifv && 'Vas al descubierto', D.body.ifv && S.hatch && v.hatch[a.seat] && 'Escotilla abierta', br && `${br} ${br === 1 ? 'luna rota' : 'lunas rotas'}`, f < 0.15 && 'Poco combustible']);
  }
  // planta con el morro arriba: piezas por estado, puertas abiertas y quién ocupa cada plaza
  plan(v, a) {
    const D = v.def, x = this.cv.getContext('2d'), k = Math.min(300 / D.L, 176 / D.W); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 224, 336); x.translate(112, 168); x.scale(k, k); x.rotate(-Math.PI / 2); x.lineWidth = 2 / k; x.strokeStyle = D.body.armor ? col('own') : 'rgba(233,231,221,.6)'; x.fillStyle = 'rgba(10,11,11,.55)'; x.beginPath(); const L = D.L / 2, W = D.W / 2; x.moveTo(-L, -W); x.lineTo(L * 0.86, -W); x.lineTo(L, -W * 0.72); x.lineTo(L, W * 0.72); x.lineTo(L * 0.86, W); x.lineTo(-L, W); x.closePath(); x.fill(); x.stroke();
    for (const q of D.comps) { const b = q.box, p = v.hp[q.id]; if (q.id === 'battery' && p > 0.8) continue; x.fillStyle = paint(p); x.globalAlpha = q.wheel ? 1 : p > 0.8 ? 0.3 : 0.95; if (q.turret !== undefined) { const M = v.guns[q.turret]; if (p > 0.8) continue; x.save(); x.translate(M.o.x, M.o.y); x.rotate(M.aim - v.h); x.fillRect(b[0], b[2], b[1] - b[0], b[3] - b[2]); x.restore(); continue; } x.fillRect(b[0], b[2], b[1] - b[0], b[3] - b[2]); } x.globalAlpha = 1; for (const M of v.guns) if (M.list) { x.strokeStyle = 'rgba(233,231,221,.6)'; x.lineWidth = 2 / k; x.beginPath(); x.arc(M.o.x, M.o.y, 0.76, 0, TAU); x.stroke(); const r = M.aim - v.h; x.lineWidth = 5 / k; x.beginPath(); x.moveTo(M.o.x + Math.cos(r) * 0.76, M.o.y + Math.sin(r) * 0.76); x.lineTo(M.o.x + Math.cos(r) * 2.2, M.o.y + Math.sin(r) * 2.2); x.stroke(); }
    D.doors.forEach((d, i) => { const q = v.doors[i]; if (!q.open && !q.jam) return; const an = d.dir + (d.drop ? 0 : d.swing * q.ang * d.max); x.strokeStyle = q.jam ? col('no') : col('t1'); x.lineWidth = 4 / k; x.beginPath(); x.moveTo(...d.hinge); x.lineTo(d.hinge[0] + Math.cos(an) * d.len, d.hinge[1] + Math.sin(an) * d.len); x.stroke(); });
    D.seats.forEach((s, i) => { const o = v.seats[i], me = o === a, r = 15 / k; x.fillStyle = me ? col('ac') : o ? (o.alive ? col('own') : col('no')) : 'rgba(10,11,11,.85)'; x.strokeStyle = 'rgba(233,231,221,.7)'; x.lineWidth = 1.6 / k; x.fillRect(s.x - r, s.y - r, r * 2, r * 2); x.strokeRect(s.x - r, s.y - r, r * 2, r * 2); x.save(); x.translate(s.x, s.y); x.rotate(Math.PI / 2); x.scale(1 / k, 1 / k); x.fillStyle = o ? '#15150f' : col('t1'); x.font = `600 22px ${HD}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), 0, 1.5); x.restore(); });
  }
}
