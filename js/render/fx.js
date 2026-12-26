// Efectos: partículas iluminadas (humo, polvo, astillas, sangre, casquillos), emisivas
// (fogonazos, chispas, llamas), luces dinámicas efímeras y calcos permanentes en el suelo.
import { Prints } from './prints.js';
import { Casings } from './casings.js';
import { GUNS } from './rig.js';
import { RNG, rnd, clamp, lerp, TAU, angDiff } from '../core/util.js';
import { SMP } from '../world/materials.js';
import { WEAPONS } from '../sim/weapons.js';
const PX = window.PIXI;

function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x, w, h); return PX.Texture.from(c); }
function puffTex(seed) { const r = new RNG(seed); return canvasTex(128, 128, (x) => { for (let i = 0; i < 26; i++) { const cx = 64 + r.gauss() * 16, cy = 64 + r.gauss() * 16, rr = r.range(14, 34); const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } }); }
const radial = (stops) => canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 31); stops.forEach((s) => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });

// gases de costado: [fuerza, ángulo desde el cañón, parte izquierda, parte derecha]. El AK-74 y el Mk 14 llevan freno de boca; el AKM, el corte en bisel, que
// echa casi todo hacia la derecha; la jaula del M4 está cerrada por debajo y abierta a los lados
const VENT = { m4: [0.62, 1.3, 1, 1], m4gl: [0.62, 1.3, 1, 1], m249: [0.72, 1.25, 1, 1], mk14: [0.95, 1.4, 1, 1], g19: [0.22, 1.2, 1, 1], akm: [0.7, 1.05, 0.35, 1], ak74: [1, 1.5, 1, 1], rpk: [0.6, 1.2, 1, 1], svd: [0.7, 1.2, 1, 1], pkm: [0.8, 1.2, 1, 1], pkm_t: [0.8, 1.2, 1, 1], pkt: [0.6, 1.2, 1, 1], m240_t: [0.8, 1.2, 1, 1], m1014: [0.45, 1.05, 1, 1], dshk: [1.6, 1.75, 1, 1], m2: [1.15, 1.2, 1, 1] };
export class FX {
  constructor(game) {
    this.g = game; const R = game.renderer; this.R = R; this.shotQ = [];
    this.T = {
      puff: [puffTex(1), puffTex(2), puffTex(3)],
      // charco seco: borde nítido e irregular, más oscuro en el cerco, con goterones sueltos alrededor
      stain: [3, 8, 21].map((s) => canvasTex(128, 128, (x) => { const r = new RNG(s), P = []; for (let k = 0; k < 30; k++) P.push(30 + r.gauss() * 5 + Math.sin(k * 0.21 * 3 + s) * 7); for (const [q, a] of [[1, 0.55], [0.86, 0.25], [0.5, 0.2]]) { x.fillStyle = `rgba(255,255,255,${a})`; x.beginPath(); for (let k = 0; k <= 30; k++) { const d = P[k % 30] * q, t = (k / 30) * TAU; x.lineTo(64 + Math.cos(t) * d, 64 + Math.sin(t) * d); } x.fill(); } for (let k = 0; k < 16; k++) { const t = r.next() * TAU, d = r.range(34, 58); x.globalAlpha = r.range(0.3, 0.8); x.beginPath(); x.arc(64 + Math.cos(t) * d, 64 + Math.sin(t) * d, r.range(0.6, 2.6), 0, TAU); x.fill(); } })),
      soft: radial([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']]),
      spark: canvasTex(32, 8, (x) => { const g = x.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, 'rgba(255,200,120,0)'); g.addColorStop(0.7, 'rgba(255,230,170,0.9)'); g.addColorStop(1, 'rgba(255,255,230,1)'); x.fillStyle = g; x.fillRect(0, 2, 32, 4); }),
      chip: canvasTex(16, 16, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(2, 5); x.lineTo(9, 1); x.lineTo(15, 7); x.lineTo(11, 15); x.lineTo(3, 12); x.closePath(); x.fill(); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(8, 8, 7, 7); }),
      shard: canvasTex(16, 16, (x) => { x.fillStyle = 'rgba(220,240,245,0.85)'; x.beginPath(); x.moveTo(1, 14); x.lineTo(8, 1); x.lineTo(15, 12); x.closePath(); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.9)'; x.stroke(); }),
      drop: radial([[0, 'rgba(255,255,255,1)'], [0.6, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]),
      mag: canvasTex(48, 18, (x) => { x.fillStyle = '#1a1b1d'; x.fillRect(0, 2, 46, 14); x.fillStyle = '#2e3033'; x.fillRect(2, 4, 42, 4); }),
      flash: [0, 1, 2].map((s) => canvasTex(128, 64, (x) => { const r = new RNG(s + 9); x.translate(10, 32); for (let k = 0; k < 7; k++) { const a = r.range(-0.55, 0.55), L = r.range(40, 112); const g = x.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.35, 'rgba(255,190,90,0.85)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.strokeStyle = g; x.lineWidth = r.range(5, 12); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.stroke(); } const g2 = x.createRadialGradient(8, 0, 0, 8, 0, 26); g2.addColorStop(0, 'rgba(255,255,240,1)'); g2.addColorStop(1, 'rgba(255,200,100,0)'); x.fillStyle = g2; x.fillRect(-20, -32, 80, 64); })),
      flame: canvasTex(64, 96, (x) => { const g = x.createRadialGradient(32, 64, 2, 32, 56, 40); g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(0.3, 'rgba(255,190,70,0.9)'); g.addColorStop(0.7, 'rgba(230,80,20,0.5)'); g.addColorStop(1, 'rgba(120,20,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(32, 4); x.bezierCurveTo(58, 40, 60, 80, 32, 94); x.bezierCurveTo(4, 80, 6, 40, 32, 4); x.fill(); }),
      foot: canvasTex(24, 48, (x) => { x.fillStyle = 'rgba(255,255,255,1)'; x.beginPath(); x.ellipse(12, 14, 8, 12, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(12, 38, 6.5, 8, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(0,0,0,1)'; x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 6; k++) x.fillRect(4, 6 + k * 3.6, 16, 1.4); x.fillRect(5, 33, 14, 1.4); x.fillRect(5, 37, 14, 1.4); }),
      spall: canvasTex(64, 64, (x) => { x.fillStyle = '#fff'; x.beginPath(); for (let k = 0; k < 22; k++) { const a = (k / 22) * Math.PI * 2, r = (k % 2 ? 0.55 : 1) * (18 + Math.random() * 13); x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.closePath(); x.globalAlpha = 0.85; x.fill(); x.globalAlpha = 1; x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1.5; for (let k = 0; k < 5; k++) { const a = Math.random() * 6.28; x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28); x.stroke(); } }),
      hole: radial([[0, 'rgba(10,8,6,1)'], [0.3, 'rgba(22,18,14,0.95)'], [0.45, 'rgba(60,52,44,0.6)'], [0.6, 'rgba(0,0,0,0.15)'], [1, 'rgba(0,0,0,0)']]),
      splat: canvasTex(128, 128, (x) => { const r = new RNG(77); x.fillStyle = '#fff'; for (let k = 0; k < 40; k++) { const a = r.next() * TAU, d = Math.abs(r.gauss()) * 30, s = r.range(3, 12) * (1 - d / 70); x.beginPath(); x.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, Math.max(1, s), 0, TAU); x.fill(); } }),
      pool: canvasTex(128, 128, (x) => { const r = new RNG(31); x.fillStyle = '#fff'; x.beginPath(); for (let k = 0; k <= 24; k++) { const a = (k / 24) * TAU, d = 44 + r.range(-10, 14); k ? x.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d) : x.moveTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); } x.fill(); const g = x.createRadialGradient(54, 54, 0, 64, 64, 60); g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
      scorch: radial([[0, 'rgba(10,8,6,0.9)'], [0.6, 'rgba(20,16,12,0.5)'], [1, 'rgba(20,16,12,0)']]),
    };
    this.pool = []; this.live = [];
    this.lights = []; this.decalQ = []; this.dyn = []; this.emitters = []; this.drops = [];
    this.decalStage = new PX.Container();
    this.cases = new Casings(this, this.R); this.prints = new Prints(this, this.R);
  }
  // ---------------------------------------------------------- partículas
  spawn(layer, tex, o) {
    let p = this.pool.pop(); if (!p) { p = { sp: new PX.Sprite() }; p.sp.anchor.set(0.5); }
    p.sp.texture = tex; p.sp.tint = o.tint ?? 0xffffff; p.sp.blendMode = o.add ? PX.BLEND_MODES.ADD : PX.BLEND_MODES.NORMAL; p.sp.visible = true;
    Object.assign(p, { x: o.x, y: o.y, z: o.z ?? 0, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life: o.life, max: o.life, s0: o.s0 ?? 0.1, s1: o.s1 ?? o.s0 ?? 0.1, a0: o.a0 ?? 1, a1: o.a1 ?? 0, rot: o.rot ?? rnd(TAU), vr: o.vr ?? 0, drag: o.drag ?? 1, grav: o.grav ?? 0, bounce: o.bounce ?? 0, land: o.land || null, nb: 0, stretch: o.stretch || 0, layer, sx: o.sx ?? 1, sy: o.sy ?? 1, rise: o.rise || 0, wind: o.wind || 0, solid: o.solid || 0, hitW: o.hitW || null, wb: 0, cov: layer === 'low' ? 0 : -1, vehs: null });
    (layer === 'fx' ? this.R.fxPart : layer === 'high' ? this.R.highPart : this.R.lowPart).addChild(p.sp);
    this._apply(p); this.live.push(p); if (this.live.length > 900) this.kill(0); return p;
  }
  // transforma el sprite a partir del estado de la partícula (también al nacer: si no, el primer fotograma
  // se dibujaría con la escala por defecto = 1 px de textura por metro)
  _apply(p) {
    const t = 1 - p.life / p.max, s = lerp(p.s0, p.s1, t) * (1 + p.z * 0.05), sp = p.sp, tw = sp.texture.width;
    sp.position.set(p.x, p.y); sp.rotation = p.stretch ? Math.atan2(p.vy, p.vx) : p.rot;
    if (p.stretch) { const v = Math.hypot(p.vx, p.vy); sp.scale.set(Math.max(s, v * p.stretch) / tw, (s / sp.texture.height) * 2); }
    else sp.scale.set((s / tw) * p.sx, (s / tw) * p.sy);
    sp.alpha = lerp(p.a0, p.a1, t); if (p.cov) { const c = this.covered(p.x, p.y, p.z); if (c >= 0) p.cov = p.cov < 0 ? c + 1 : p.cov + (c + 1 - p.cov) * 0.25; else if (p.cov < 0) p.cov = 2; if (p.cov > 1) sp.alpha *= Math.max(0, 2 - p.cov); }
    const V = this.R.view0, m = 3 + s; sp.renderable = !V || (p.x > V.x0 - m && p.x < V.x0 + V.vw + m && p.y > V.y0 - m && p.y < V.y0 + V.vh + m);
  }
  // ¿tapa un techo este punto y quien mira no lo tiene a la vista? 1 sí, 0 no, −1 es un muro (vale lo último que se supo)
  covered(x, y, z) {
    const W = this.g.world, i = W.idx(x, y); if (i < 0 || !W.bid[i]) return 0; if (W.top[i] > 2.4) { if (z > W.top[i]) return 0; if (!W.indoor(x, y)) return -1; } // los muebles de dentro cuentan como interior
    const V = this.g.viewer || this.g.player.a, k = Math.floor(x * 2) * 65536 + Math.floor(y * 2), m = this.covM || (this.covM = new Map()), t = performance.now(), c = m.get(k); if (c && t - c[0] < 120) return c[1];
    if (m.size > 600) m.clear(); const q = W.los(V.lx ?? V.x, V.ly ?? V.y, V.eyeZ || 1.6, x, y, 1.1) ? 0 : 1; m.set(k, [t, q]); return q;
  }
  // movimiento con choque contra muros, muebles y vehículos: rebota según la cara que toca, o cae encima y resbala
  bump(p, dt) {
    const W = this.g.world, e = p.solid, n = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy) * dt / 0.09)), h = dt / n, z = p.z + 0.03, S = (x, y) => { const i = W.idx(x, y); return i >= 0 && W.solidAt(i, z); };
    if (S(p.x, p.y)) { const top = W.top[W.idx(p.x, p.y)]; if (p.grav && top < 1.5) { p.z = top + 0.01; p.vz = Math.abs(p.vz) * 0.3; const v = Math.hypot(p.vx, p.vy); if (v < 1.2) { p.vx = v > 0.05 ? p.vx / v * 1.2 : 1.2; p.vy = v > 0.05 ? p.vy / v * 1.2 : 0; } } p.x += p.vx * dt; p.y += p.vy * dt; return; }
    for (let k = 0; k < n; k++) {
      const x = p.x + p.vx * h, y = p.y + p.vy * h; let hit = false;
      if (S(x, y)) { const bx = S(x, p.y), by = S(p.x, y); if (bx || !by) p.vx *= -e; if (by || !bx) p.vy *= -e; hit = true; }
      else if (p.vehs && z < 1.5) for (const v of p.vehs) { const [lx, ly] = v.toLocal(x, y), a = v.def.L / 2 - Math.abs(lx), b = v.def.W / 2 - Math.abs(ly); if (a < 0 || b < 0) continue; const c = Math.cos(v.h), s = Math.sin(v.h); let vl = c * p.vx + s * p.vy, vt = -s * p.vx + c * p.vy; if (a < b) vl = Math.sign(lx) * Math.abs(vl) * e; else vt = Math.sign(ly) * Math.abs(vt) * e; p.vx = c * vl - s * vt; p.vy = s * vl + c * vt; hit = true; break; }
      if (hit) { p.vr *= -0.7; if (p.hitW && ++p.wb < 3) p.hitW(p); } else { p.x = x; p.y = y; }
    }
  }
  kill(i) { const p = this.live[i]; p.sp.parent && p.sp.parent.removeChild(p.sp); this.live[i] = this.live[this.live.length - 1]; this.live.pop(); this.pool.push(p); }
  update(dt, time) {
    const wind = this.g.wind || [0.6, 0.15];
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i]; p.life -= dt; if (p.life <= 0) { this.kill(i); continue; }
      const k = Math.pow(p.drag, dt); p.vx *= k; p.vy *= k;
      p.vx += wind[0] * p.wind * dt; p.vy += wind[1] * p.wind * dt; p.vz += (p.rise - p.grav) * dt;
      if (p.solid) this.bump(p, dt); else { p.x += p.vx * dt; p.y += p.vy * dt; } p.z += p.vz * dt; p.rot += p.vr * dt;
      if (p.grav && p.z <= 0) { p.z = 0; if (p.bounce > 0 && Math.abs(p.vz) > 0.6 && ++p.nb < 5) { p.vz = -p.vz * p.bounce; p.vx *= 0.55; p.vy *= 0.55; p.vr *= 0.6; if (p.land) p.land(p, false); } else { if (p.land) p.land(p, true); this.kill(i); continue; } }
      this._apply(p);
    }
    for (let i = this.lights.length - 1; i >= 0; i--) { const L = this.lights[i]; L.life -= dt; L.mul = clamp(L.life / L.max, 0, 1); if (L.life <= 0) this.lights.splice(i, 1); }
    for (let i = this.dyn.length - 1; i >= 0; i--) { const d = this.dyn[i]; if (d.update(dt)) { this.dyn.splice(i, 1); } }
    for (const e of this.emitters) e.update(dt, time);
    this.flushDecals(); this.prints.update(dt);
  }
  light(x, y, z, r, color, int, life, prio = 2) { this.lights.push({ x, y, z, r, color, int, life, max: life, prio, mul: 1 }); }
  // ---------------------------------------------------------- calcos
  decal(tex, x, y, size, rot, tint, alpha, sx = 1, blend) { this.decalQ.push({ tex, x, y, size, rot, tint, alpha, sx, blend }); }
  flushDecals() {
    if (!this.decalQ.length) return; for (const d of this.decalQ) this.R.remember(d); this.paint(this.decalQ); this.decalQ.length = 0;
  }
  paint(list) {
    const st = this.decalStage; st.removeChildren();
    for (const d of list) { const s = new PX.Sprite(d.tex); s.anchor.set(0.5); s.position.set(d.x, d.y); s.rotation = d.rot; s.tint = d.tint; s.alpha = d.alpha; const k = d.size / d.tex.width; s.scale.set(k * d.sx, k); if (d.blend) s.blendMode = d.blend; st.addChild(s); }
    this.R.stampDecal(st); for (const c of st.children.slice()) c.destroy(); st.removeChildren();
  }
  // ---------------------------------------------------------- disparos
  // sil: con supresor no hay fogonazo, solo un hilo de humo
  // a: quién dispara. Entonces no se pinta aún: espera a que el arma esté dibujada en su sitio (shots) y sale de la boca de verdad, no de la calculada
  muzzle(x, y, ang, kind, sil, a) {
    if (a) { this.shotQ.push([x, y, ang, kind, sil, a, a.mount ? a.mount.gun.id : a.gun.id]); return; } const id = this.shotId || kind;
    if (sil) { this.spawn('low', this.T.puff[(Math.random() * 3) | 0], { x, y, vx: Math.cos(ang) * 1.6, vy: Math.sin(ang) * 1.6, s0: 0.08, s1: 0.4, a0: 0.2, a1: 0, life: rnd(0.5, 1), drag: 0.02, tint: 0xd8d4cc, wind: 1.3 }); return; }
    this.vent(x, y, ang, id);
    const W = WEAPONS[kind] || WEAPONS.m4, F = W.fl || [0.8, 0.6, 1, 0], nt = this.g.night, heavy = F[0] >= 1, c = Math.cos(ang), s = Math.sin(ang), small = kind === 'g19';
    // los apagallamas del M4 o la M249 esconden parte de los fogonazos de día
    const L = F[0] * rnd(0.8, 1.2) * (nt ? 1.2 : 1), jet = (a, l, w) => { const p = this.spawn('fx', this.T.flash[(Math.random() * 3) | 0], { x: x + Math.cos(a) * l * 0.42, y: y + Math.sin(a) * l * 0.42, s0: l, s1: l * 1.12, a0: 1, a1: 0.35, life: heavy ? 0.055 : 0.042, rot: a }); p.sy = w * rnd(0.8, 1.15); this._apply(p); };
    if (nt || Math.random() < F[2]) { jet(ang, L, F[1]); if (F[3]) for (const q of [-1, 1]) jet(ang + q * 1.15, L * F[3] * rnd(0.8, 1.1), F[1]); this.spawn('fx', this.T.soft, { x, y, s0: L * 0.55, s1: L * 0.95, a0: 0.8, a1: 0, life: 0.05, tint: 0xffc070 }); } else this.spawn('fx', this.T.soft, { x, y, s0: 0.2, s1: 0.32, a0: 0.7, a1: 0, life: 0.04, tint: 0xffb060 });
    this.light(x, y, 1.35, (small ? 5 : 5.5 + L * 2.4) * (nt ? 1.4 : 1), [1.0, 0.72, 0.38], (small ? 1.6 : 1.5 + L * 1.1) * (nt ? 2.6 : 1), 0.05, 5);
    // humo: sale rápido, se frena en seco y se lo lleva el viento
    const n = heavy ? 4 : small ? 1 : 2; for (let k = 0; k < n; k++) { const v = rnd(1.5, 5) * (0.6 + L); this.spawn('low', this.T.puff[(Math.random() * 3) | 0], { x: x + c * 0.25, y: y + s * 0.25, vx: c * v + rnd(-0.35, 0.35), vy: s * v + rnd(-0.35, 0.35), s0: 0.14, s1: rnd(0.55, 0.95) * (0.7 + L * 0.7), a0: heavy ? 0.34 : 0.26, a1: 0, life: rnd(0.7, 1.7), drag: 0.02, tint: 0xd8d4cc, wind: 1.3, vr: rnd(-1, 1) }); }
    // la onda de boca de lo gordo levanta el polvo del suelo por delante
    if (heavy || kind === 'm1014') for (let k = 0; k < 2; k++) { const a = ang + rnd(-0.6, 0.6), d = rnd(0.4, 1.3); this.spawn('low', this.T.puff[(Math.random() * 3) | 0], { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, z: 0.05, vx: Math.cos(a) * rnd(0.5, 1.8), vy: Math.sin(a) * rnd(0.5, 1.8), s0: 0.25, s1: rnd(0.7, 1.3), a0: 0.2, a1: 0, life: rnd(0.6, 1.3), drag: 0.08, tint: 0xbfae90, wind: 0.7, solid: 0.1 }); }
  }
  casing(x, y, ang, gun, onLand) { this.cases.eject(x + Math.cos(ang) * 0.12, y + Math.sin(ang) * 0.12, ang, gun, onLand); }
  // loot: queda en el suelo para recogerlo, así que no se pinta dos veces
  magDrop(x, y, ang, loot) { this.spawn('low', this.T.mag, { x, y, z: 1.0, vx: Math.cos(ang) * 0.6 + rnd(-0.3, 0.3), vy: Math.sin(ang) * 0.6 + rnd(-0.3, 0.3), vz: 0.2, grav: 9.8, bounce: 0.2, s0: 0.2, life: 3, vr: rnd(-6, 6), drag: 0.4, land: (p, f) => { if (f) { if (!loot) this.decal(this.T.mag, p.x, p.y, 0.2, p.rot, 0xffffff, 1); this.g.audio?.oneShot('magdrop', p.x, p.y, 0.8); } } }); }
  smokeTrail(x, y) { if (Math.random() > 0.3) return; this.spawn('low', this.T.puff[(Math.random() * 3) | 0], { x, y, s0: 0.15, s1: 0.6, a0: 0.12, a1: 0, life: 1.2, drag: 0.3, tint: 0xcfcac2, wind: 1 }); }
  // ---------------------------------------------------------- impactos
  impact(x, y, z, style, chip, nx, ny, rico) {
    const col = chip || 0xb0a890, back = Math.atan2(ny, nx), hasN = nx || ny;
    // nube de polvo: un núcleo más oscuro (el polvo denso se sombrea a sí mismo) y el velo claro encima,
    // para que se lea también sobre superficies del mismo color
    const puff = (n, size, a, life, tint, sp = 2.2) => { const dk = darken(tint, 0.42);
      for (let k = 0; k < n; k++) { const vx = nx * rnd(0.5, sp) + rnd(-0.6, 0.6), vy = ny * rnd(0.5, sp) + rnd(-0.6, 0.6), L = life * rnd(0.7, 1.25);
        if (k < Math.ceil(n / 2)) this.spawn('low', this.T.puff[(Math.random() * 3) | 0], { x: x + rnd(-0.03, 0.03), y: y + rnd(-0.03, 0.03), z, vx: vx * 0.8, vy: vy * 0.8, s0: size * 0.3, s1: size * rnd(0.7, 1.1), a0: a * 0.7, a1: 0, life: L * 0.7, drag: 0.15, tint: dk, wind: 0.8, vr: rnd(-1.5, 1.5) });
        this.spawn('low', this.T.puff[(Math.random() * 3) | 0], { x: x + rnd(-0.03, 0.03), y: y + rnd(-0.03, 0.03), z, vx, vy, s0: size * 0.3, s1: size * rnd(0.9, 1.5), a0: a, a1: 0, life: L, drag: 0.15, tint, wind: 0.8, vr: rnd(-1.5, 1.5) }); } };
    const darken = (c, k) => (((((c >> 16) & 255) * (1 - k)) << 16) | ((((c >> 8) & 255) * (1 - k)) << 8) | ((c & 255) * (1 - k))) >>> 0;
    const bits = (n, tex, tint, sp, size, life = 0.8, cone = 1.1) => { for (let k = 0; k < n; k++) { const a = (hasN ? back : rnd(0, TAU)) + rnd(-cone, cone), v = rnd(sp * 0.3, sp); this.spawn('low', tex, { x, y, z: Math.max(0.05, z), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(0.5, 3), grav: 9.8, bounce: 0.25, s0: size * rnd(0.5, 1.3), life: life + 1.5, vr: rnd(-20, 20), tint, drag: 0.5, land: tex === this.T.chip && k % 2 === 0 ? (p, f) => { if (f) this.decal(this.T.chip, p.x, p.y, p.s0 * 1.6, p.rot, tint, 0.85); } : null }); } };
    // chorro de polvo fino que sale despedido en cono (lo que más se ve desde arriba)
    const spray = (n, tint, sp, size, a0 = 0.9) => { for (let k = 0; k < n; k++) { const a = (hasN ? back : rnd(0, TAU)) + rnd(-0.75, 0.75), v = rnd(sp * 0.35, sp); this.spawn('low', this.T.drop, { x, y, z: Math.max(0.05, z), vx: Math.cos(a) * v, vy: Math.sin(a) * v, s0: size, s1: size * 0.4, a0, a1: 0, life: rnd(0.12, 0.3), stretch: 0.012, drag: 0.02, tint }); } };
    // destello de polvo en el punto de impacto
    const flash = (tint, size, a = 0.85) => { this.spawn('low', this.T.soft, { x, y, z, s0: size * 0.5, s1: size * 1.5, a0: 0.45, a1: 0, life: 0.5, tint: darken(tint, 0.6), drag: 1 }); this.spawn('low', this.T.soft, { x, y, z, s0: size * 0.3, s1: size, a0: a, a1: 0, life: 0.3, tint, drag: 1 }); };
    const sparks = (n) => { for (let k = 0; k < n; k++) { const a = back + rnd(-1.0, 1.0), v = rnd(4, 14); this.spawn('fx', this.T.spark, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s0: 0.03, life: rnd(0.06, 0.25), stretch: 0.02, a0: 1, a1: 0, drag: 0.05 }); } this.light(x, y, Math.max(0.3, z), 3, [1, 0.8, 0.5], 2, 0.05, 1); };
    const lighten = (c, k) => { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, f = (v) => Math.min(255, Math.round(v + (255 - v) * k)); return (f(r) << 16) | (f(g) << 8) | f(b); };
    switch (style) {
      case 'metal': sparks(rico ? 12 : 7); puff(1, 0.35, 0.18, 0.6, 0x6a6a66); break;
      case 'wood': flash(0xc8a878, 0.35, 0.5); bits(9, this.T.chip, 0x9a7044, 3.2, 0.06); spray(6, 0xb89068, 5, 0.04); puff(1, 0.45, 0.25, 0.9, 0xa08a6a); break;
      case 'glass': bits(10, this.T.shard, 0xd8eef2, 3, 0.05, 1.2); break;
      case 'fabric': puff(2, 0.35, 0.3, 0.9, 0xc8c0b0); break;
      case 'foliage': bits(7, this.T.chip, 0x6a7a3a, 1.5, 0.05, 1.4); break;
      case 'sand': flash(0xd8c49a, 0.55, 0.7); puff(4, 0.8, 0.5, 1.6, 0xc8b08a); bits(14, this.T.drop, 0xb89c74, 3.5, 0.035, 0.7); spray(12, 0xd0b88c, 6, 0.05); break;
      case 'dirt': flash(0xb8a080, 0.5, 0.6); puff(4, 0.7, 0.48, 1.4, 0xa08a6a); bits(10, this.T.chip, 0x7a6a50, 3, 0.035, 0.6); spray(10, 0x9a8466, 5.5, 0.045); break;
      case 'paper': puff(1, 0.3, 0.2, 0.6, 0xd8d0c0); bits(5, this.T.chip, 0xc8b890, 2, 0.04, 1.2); break;
      case 'rubber': puff(1, 0.25, 0.25, 0.5, 0x333333); break;
      case 'plastic': bits(4, this.T.chip, col, 2, 0.03); break;
      case 'plaster': // yeso y enlucido: nube blanca muy visible
        flash(0xf2eee4, 0.55, 0.9); puff(4, 0.75, 0.6, 1.8, lighten(col, 0.45)); spray(14, 0xf4f0e6, 7, 0.05); bits(8, this.T.chip, lighten(col, 0.2), 4, 0.045); if (rico) sparks(4); break;
      case 'brick': flash(0xd89070, 0.45, 0.75); puff(3, 0.65, 0.55, 1.5, lighten(col, 0.25)); spray(12, lighten(col, 0.3), 6.5, 0.05); bits(11, this.T.chip, col, 4.5, 0.05); if (rico) sparks(5); break;
      case 'adobe': // arenisca y adobe: polvo ocre que tarda en asentarse
        flash(0xe0c89c, 0.6, 0.85); puff(5, 0.85, 0.6, 2.2, lighten(col, 0.3)); spray(14, lighten(col, 0.35), 6.5, 0.05); bits(10, this.T.chip, col, 4, 0.045); break;
      case 'concrete': default: // hormigón y bloque: fogonazo de polvo gris claro, esquirlas y, a veces, chispa
        flash(lighten(col, 0.55), 0.5, 0.9); puff(4, 0.7, 0.55, 1.6, lighten(col, 0.35)); spray(14, lighten(col, 0.5), 7.5, 0.05); bits(12, this.T.chip, col, 4.5, 0.05); if (rico || Math.random() < 0.2) sparks(rico ? 6 : 3); break;
    }
  }
  // agujero de bala: cráter oscuro con el desconchado de material fresco alrededor (algo exagerado de tamaño
  // para que se lea a la resolución del mapa de calcos, ~24 px/m)
  holeDecal(x, y, style, dx = 0, dy = 0, chip = 0xb0a890) {
    const px = x + dx * 0.035, py = y + dy * 0.035, r = rnd(TAU);
    if (style === 'sand' || style === 'dirt') { this.decal(this.T.soft, px, py, 0.22, 0, 0x5a4a34, 0.35); this.decal(this.T.hole, px, py, 0.09, r, 0x806a50, 0.6); return; }
    if (style === 'glass' || style === 'foliage' || style === 'fabric') return;
    if (style === 'metal') { this.decal(this.T.hole, px, py, 0.11, r, 0x9a9a96, 0.95); return; }
    const lt = (c, k) => { const R = (c >> 16) & 255, G = (c >> 8) & 255, B = c & 255, f = (v) => Math.min(255, Math.round(v + (255 - v) * k)); return (f(R) << 16) | (f(G) << 8) | f(B); };
    this.decal(this.T.spall, px, py, rnd(0.2, 0.3), r, lt(chip, style === 'wood' ? 0.15 : 0.4), style === 'wood' ? 0.55 : 0.8);
    // polvo y cascotes al pie del muro (se ven aunque el muro quede bajo el tejado)
    if (dx || dy) this.decal(this.T.spall, x - dx * 0.14 + rnd(-0.05, 0.05), y - dy * 0.14 + rnd(-0.05, 0.05), rnd(0.22, 0.34), rnd(TAU), lt(chip, 0.25), 0.45);
    this.decal(this.T.hole, px, py, rnd(0.11, 0.14), r, 0xffffff, 0.95);
  }
  blood(x, y, dx, dy, amount = 1) {
    for (let k = 0; k < 10 * amount; k++) { const a = Math.atan2(dy, dx) + rnd(-0.5, 0.5), v = rnd(1, 4.5); this.spawn('low', this.T.drop, { x, y, z: 1.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(-0.5, 1.5), grav: 9.8, s0: rnd(0.025, 0.05), life: 1, tint: 0x7a0a0a, land: (p, f) => { if (f) this.decal(this.T.drop, p.x, p.y, rnd(0.03, 0.07), 0, 0x5a0606, 0.9); } }); }
    this.spawn('low', this.T.puff[0], { x, y, z: 1.2, vx: dx * 1.2, vy: dy * 1.2, s0: 0.15, s1: 0.5, a0: 0.4, a1: 0, life: 0.35, tint: 0x8a1010, drag: 0.2 });
    const d = rnd(0.4, 1.3); this.decal(this.T.splat, x + dx * d, y + dy * d, rnd(0.4, 0.8) * amount, Math.atan2(dy, dx), 0x5a0808, 0.75, 1.6);
  }
  // gota de quien va herido. s: lo que sangra
  drip(x, y, s = 1) { const r = rnd(0.055, 0.085) * (0.7 + s * 0.6); this.decal(this.T.drop, x, y, r, rnd(TAU), 0x6a0b0b, 0.92, rnd(1, 1.35)); for (let k = 0, n = Math.round(s * rnd(0.6, 3)); k < n; k++) { const a = rnd(TAU), d = r * rnd(0.7, 1.7); this.decal(this.T.drop, x + Math.cos(a) * d, y + Math.sin(a) * d, r * rnd(0.22, 0.5), 0, 0x5c0909, 0.88); } if (s > 0.9 && Math.random() < 0.3) this.decal(this.T.splat, x, y, rnd(0.2, 0.3), rnd(TAU), 0x5a0808, 0.7); }
  bloodPool(x, y, size = 1.1) {
    const sp = new PX.Sprite(this.T.pool); sp.anchor.set(0.5); sp.position.set(x, y); sp.tint = 0x4a0606; sp.alpha = 0.88; sp.rotation = rnd(TAU); sp.scale.set(0.0006, 0.0005); this.R.lowProps.addChild(sp);
    let t = 0; const T = 14; this.dyn.push({ update: (dt) => { t += dt; const s = size * Math.min(1, Math.sqrt(t / T)) / 128 + 0.0005; sp.scale.set(s * 1.2, s); if (t >= T) { this.decal(this.T.pool, x, y, size, sp.rotation, 0x4a0606, 0.88, 1.2); sp.destroy(); return true; } return false; } });
    this.pools = this.pools || []; this.pools.push({ x, y, r: size * 0.5 });
  }
  // kg: lo que pesa quien pisa · a: quién · run: a la carrera. En suelo blando queda la huella; con la suela manchada, además, su rastro de sangre
  footprint(x, y, ang, side, bloody, kg = 90, a = null, run = false) {
    const W = this.g.world, i = W.idx(x, y), gm = i < 0 ? -1 : W.debris[i] ? -1 : W.gmat[i], c = Math.cos(ang), s = Math.sin(ang), hid = !!a && a.team === 1 && a._vis === false;
    if (a && a.k9) { const z = 0.06 + 0.0008 * a.br.kg, w = a.small ? 0.045 : 0.075, l = a.small ? 0.12 : 0.19; for (const [u, v] of run ? [[l * 0.7, side * w * 0.6], [l * 0.35, -side * w]] : [[l, side * w], [-l, side * w * 1.05]]) { const X = x + c * u - s * v, Y = y + s * u + c * v; this.prints.add(X, Y, ang + (Math.random() - 0.5) * 0.24, side, kg, gm, z, run, hid); if (bloody > 0.05) this.decal(this.T.drop, X, Y, 0.07, ang, 0x5c0909, 0.85 * Math.sqrt(bloody)); } return; }
    const X = x - s * 0.1 * side, Y = y + c * 0.1 * side; this.prints.add(X, Y, ang + side * 0.1, side, kg, gm, 0, run, hid); if (bloody > 0.05) this.decal(this.T.foot, X, Y, 0.135, ang + Math.PI / 2, 0x5c0909, 0.88 * Math.sqrt(bloody));
  }
  glassBreak(x0, y0, x1, y1) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = Math.max(x1 - x0, y1 - y0);
    for (let k = 0; k < 26; k++) { const a = rnd(TAU), v = rnd(0.5, 3.5); this.spawn('low', this.T.shard, { x: cx + rnd(-w / 2, w / 2) * (x1 - x0 > y1 - y0 ? 1 : 0.1), y: cy + rnd(-w / 2, w / 2) * (x1 - x0 > y1 - y0 ? 0.1 : 1), z: rnd(1.0, 2.0), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(0, 1), grav: 9.8, bounce: 0.15, s0: rnd(0.03, 0.08), life: 2, vr: rnd(-15, 15), tint: 0xd8eef2, land: (p, f) => { if (f) this.decal(this.T.shard, p.x, p.y, rnd(0.03, 0.07), p.rot, 0xd8eef2, 0.8); } }); }
  }
  dustStep(x, y, tint) { this.spawn('low', this.T.puff[(Math.random() * 3) | 0], { x, y, s0: 0.15, s1: 0.5, a0: 0.18, a1: 0, life: 0.9, drag: 0.4, tint, wind: 0.8 }); }
  // ---------------------------------------------------------- avisos de la simulación (ver sim/ports.js)
  shake(v) { const c = this.R.cam; c.shake = Math.max(c.shake, v); }
  // v en metros; en ráfaga se acumula un poco
  kick(v) { const c = this.R.cam; c.kick = Math.min(v * 1.7, v + (c.kick || 0) * 0.45); }
  // humo del cañón caliente
  // el cañón caliente humea: un hilo mientras se tira y bastante más al parar, cuando nada se lo lleva. q: segundos desde el último disparo
  // dónde está dibujada la boca del cañón, con el supresor si lo lleva, y hacia dónde apunta. d: lo que se retrocede desde ella (cm)
  tip(a, d = 0) {
    const M = a.mount; if (M) { const m = a._mnt || [M.x, M.y, M.aim], L = (M.len || 1) - d / 100; return [m[0] + Math.cos(m[2]) * L, m[1] + Math.sin(m[2]) * L, m[2]]; }
    const R = a.rig, G = R && R.gunPoint && GUNS[R.gunId]; if (!G || !R.root.visible || R.root.renderable === false) return null; const L = (G.pistol ? 41 : G.len) + (R.canAt && a.gun.sil ? R.canAt.n : 0) - d, p = R.gunPoint(L, 0), q = R.gunPoint(L - 20, 0); return [p[0], p[1], Math.atan2(p[1] - q[1], p[0] - q[0])];
  }
  // los disparos de este fotograma, con todos ya colocados (lo llama views.js)
  shots() { for (const [x, y, ang, kind, sil, a, id] of this.shotQ) { const t = this.tip(a), ok = t && Math.hypot(t[0] - x, t[1] - y) < 0.7; this.shotId = id; if (ok) this.muzzle(t[0], t[1], Math.abs(angDiff(t[2], ang)) < 0.35 ? t[2] : ang, kind, sil); else this.muzzle(x, y, ang, kind, sil); this.shotId = null; } this.shotQ.length = 0; }
  // los gases que salen de lado por el apagallamas o el freno de boca: dos chorros rasantes que se frenan en seco y se quedan flotando junto a la boca
  vent(x, y, ang, id) {
    const V = VENT[id] || VENT.m4, [k, t, l, r] = V; if (!k) return; const nt = this.g.night; for (const s of [-1, 1]) {
      const w = k * (s < 0 ? l : r); if (w < 0.08) continue; const n = w > 0.8 ? 6 : w > 0.4 ? 5 : 3, a0 = ang + s * t, V0 = (2.2 + 4.2 * w) * rnd(0.85, 1.15); // una estela seguida: lo de fuera, más rápido, más ancho y más tenue
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, a = a0 + rnd(-0.1, 0.1) * (0.5 + u), v = V0 * (0.12 + 0.88 * u); this.spawn('low', this.T.puff[(Math.random() * 3) | 0], { x: x + Math.cos(a) * 0.05 * u, y: y + Math.sin(a) * 0.05 * u, z: 1.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s0: 0.09 + 0.05 * u, s1: (0.24 + 0.3 * u) * (0.7 + w * 0.5) * rnd(0.85, 1.15), sx: 1.25, rot: a, a0: (0.34 - 0.14 * u) * (0.75 + 0.35 * w), a1: 0, life: rnd(0.35, 0.6) * (0.8 + w * 0.35), drag: 0.0006, tint: 0xd9d4ca, wind: 0.9 }); }
      if (nt || Math.random() < 0.5 * w) { const L = (0.1 + 0.22 * w) * rnd(0.8, 1.2), p = this.spawn('fx', this.T.flash[(Math.random() * 3) | 0], { x: x + Math.cos(a0) * L * 0.45, y: y + Math.sin(a0) * L * 0.45, s0: L, s1: L * 1.15, a0: 0.9, a1: 0.2, life: 0.04, rot: a0 }); p.sy = 0.6; this._apply(p); }
    }
  }
  barrelSmoke(a, heat, dt, q = 9) {
    const k = q > 0.35 && q < 7 ? 1.9 : 1; if (Math.random() >= (heat - 0.4) * dt * 15 * k) return; const T = this.tip(a, rnd(0, 22)); if (!T) return;
    this.spawn('high', this.T.puff[(Math.random() * 3) | 0], { x: T[0], y: T[1], z: 1.3, vx: rnd(-0.1, 0.1), vy: rnd(-0.1, 0.1), s0: 0.05, s1: rnd(0.3, 0.55) * (0.8 + heat * 0.5), a0: 0.1 + heat * 0.24, a1: 0, life: rnd(1, 2), drag: 0.5, wind: 1.2, tint: 0xd4d2cc, vr: rnd(-1, 1) });
  }
  // un supresor quemado revienta: llamarada de costado, chispas y trozos de tabique
  canBlow(x, y, ang, a) {
    this.muzzle(x, y, ang, 'mk14', 0, a); this.light(x, y, 1.3, 7, [1, 0.6, 0.25], 3, 0.09, 5); for (let k = 0; k < 4; k++) this.spawn('low', this.T.puff[(Math.random() * 3) | 0], { x, y, vx: rnd(-1.4, 1.4), vy: rnd(-1.4, 1.4), s0: 0.15, s1: rnd(0.6, 1), a0: 0.4, a1: 0, life: rnd(0.8, 1.7), drag: 0.05, tint: 0x8d8780, wind: 1.2 });
    for (const s of [-1, 1]) this.impact(x - Math.cos(ang) * 0.1, y - Math.sin(ang) * 0.1, 1.3, 'metal', 0x888888, Math.cos(ang + s * 1.3), Math.sin(ang + s * 1.3), true);
  }
  // salida de una granada de 40 mm o de un cohete (con su chorro trasero)
  launch(kind, ox, oy, ang) {
    if (kind === 'mort') { // salida del mortero: llamarada corta en la boca, humo que sube y polvo que salta alrededor de la placa
      const mx = ox + Math.cos(ang) * 0.42, my = oy + Math.sin(ang) * 0.42; this.spawn('fx', this.T.soft, { x: mx, y: my, s0: 0.7, s1: 1.7, a0: 1, a1: 0, life: 0.09, tint: 0xffd08a }); this.light(mx, my, 1.6, 9, [1, 0.74, 0.42], this.g.night ? 4 : 2.4, 0.1, 6);
      for (let k = 0; k < 9; k++) this.spawn('high', this.T.puff[k % 3], { x: mx, y: my, z: 1.4, vx: Math.cos(ang) * rnd(0.3, 2) + rnd(-0.6, 0.6), vy: Math.sin(ang) * rnd(0.3, 2) + rnd(-0.6, 0.6), s0: 0.3, s1: rnd(1.1, 2.2), a0: 0.42, a1: 0, life: rnd(1.2, 2.6), drag: 0.35, tint: 0xd6d2c8, wind: 1.4, vr: rnd(-1, 1) });
      for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, v = rnd(1.2, 3.4); this.spawn('low', this.T.puff[k % 3], { x: ox, y: oy, z: 0.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s0: 0.3, s1: rnd(0.8, 1.4), a0: 0.36, a1: 0, life: rnd(0.7, 1.5), drag: 0.06, tint: 0xb8a47e, wind: 0.6, solid: 0.2 }); } this.shake(0.12 * clamp(1 - Math.hypot(ox - this.g.player.a.x, oy - this.g.player.a.y) / 12, 0, 1)); return; }
    if (kind === 'smk') { // granada de humo que se abre: chispas de fósforo y el primer golpe de humo
      this.light(ox, oy, 0.8, 10, [1, 0.86, 0.6], 3.5, 0.2, 7); for (let k = 0; k < 34; k++) { const a = rnd(TAU), v = rnd(3, 11); this.spawn(k % 3 ? 'high' : 'fx', k % 3 ? this.T.puff[k % 3] : this.T.spark, k % 3 ? { x: ox, y: oy, z: 0.6, vx: Math.cos(a) * v * 0.7, vy: Math.sin(a) * v * 0.7, s0: 0.5, s1: rnd(2, 3.6), a0: 0.75, a1: 0, life: rnd(2, 4), drag: 0.06, tint: 0xe6e6e0, wind: 0.8, vr: rnd(-1, 1) } : { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s0: 0.05, life: rnd(0.4, 1), stretch: 0.02, a0: 1, a1: 0, drag: 0.1, tint: 0xfff0c8 }); } return; }
    if (kind === 'grom') { // cañón de 73 mm: lengua de fuego, anillo de humo hacia los lados y polvo levantado del suelo
      const c = Math.cos(ang), n = Math.sin(ang), p = this.spawn('fx', this.T.flash[1], { x: ox + c * 0.7, y: oy + n * 0.7, s0: 2.6, s1: 3.2, a0: 1, a1: 0, life: 0.085, rot: ang }); p.sy = 0.75; this._apply(p); this.spawn('fx', this.T.soft, { x: ox, y: oy, s0: 1.3, s1: 2.6, a0: 1, a1: 0, life: 0.1, tint: 0xffd08a }); this.light(ox + c, oy + n, 1.6, 15, [1, 0.74, 0.42], 7, 0.12, 8);
      for (let k = 0; k < 30; k++) { const sd = k % 3 === 0 ? 0 : k % 2 ? 1 : -1, a = ang + sd * rnd(0.7, 1.5) + (sd ? 0 : rnd(-0.25, 0.25)), v = sd ? rnd(1.5, 7) : rnd(4, 16); this.spawn(k % 4 ? 'low' : 'high', this.T.puff[k % 3], { x: ox, y: oy, z: 1.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.05, s0: 0.4, s1: rnd(1.3, 2.8), a0: 0.5, a1: 0, life: rnd(1, 2.6), tint: k % 4 ? 0xcabfa8 : 0x8f8a80, wind: 0.9 }); }
      for (let k = 0; k < 16; k++) { const a = rnd(TAU), v = rnd(1, 4); this.spawn('low', this.T.puff[k % 3], { x: ox + rnd(-0.6, 0.6), y: oy + rnd(-0.6, 0.6), z: 0.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s0: 0.4, s1: rnd(1.2, 2.2), a0: 0.4, a1: 0, life: rnd(1, 2.4), drag: 0.05, tint: 0xc0aa82, wind: 0.6 }); } this.shake(0.4 * clamp(1 - Math.hypot(ox - this.g.player.a.x, oy - this.g.player.a.y) / 32, 0, 1)); return; }
    if (kind === 'gl') { this.dustStep(ox + Math.cos(ang) * 0.8, oy + Math.sin(ang) * 0.8, 0x9a9488); return; }
    const bx = ox - Math.cos(ang) * 1.2, by = oy - Math.sin(ang) * 1.2;
    if (kind === 'at4' || kind === 'at4cs') { // AT4: llamarada y nube enorme por detrás; el CS suelta una niebla de agua salada, sin fuego
      const cs = kind === 'at4cs', n = cs ? 22 : 40; for (let k = 0; k < n; k++) { const a = ang + Math.PI + rnd(-0.42, 0.42), sp = rnd(4, cs ? 9 : 22); this.spawn(k % 4 ? 'low' : 'high', this.T.puff[k % 3], { x: bx, y: by, z: 1.2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.03, s0: 0.5, s1: rnd(1.8, cs ? 2.6 : 4), a0: cs ? 0.42 : 0.7, a1: 0, life: rnd(1.4, cs ? 2.2 : 4), tint: cs ? 0xe4eaee : k % 5 ? 0xb8ac94 : 0x7a7468, wind: 0.8, rise: 0.4 }); }
      for (let k = 0; k < 6; k++) this.spawn('low', this.T.puff[k % 3], { x: ox + Math.cos(ang) * 0.9, y: oy + Math.sin(ang) * 0.9, z: 1.3, vx: Math.cos(ang) * rnd(1, 5) + rnd(-1, 1), vy: Math.sin(ang) * rnd(1, 5) + rnd(-1, 1), drag: 0.08, s0: 0.3, s1: rnd(1, 1.8), a0: 0.45, a1: 0, life: rnd(0.8, 1.6), tint: 0xcfc6b2, wind: 0.8 });
      if (!cs) { const p = this.spawn('fx', this.T.flash[1], { x: bx - Math.cos(ang) * 1.3, y: by - Math.sin(ang) * 1.3, s0: 3.2, s1: 4, a0: 1, a1: 0, life: 0.09, rot: ang + Math.PI }); p.sy = 0.8; this._apply(p); this.light(bx, by, 1.2, 14, [1, 0.68, 0.36], 6, 0.14, 8); } this.light(ox, oy, 1.4, 9, [1, 0.8, 0.5], 3, 0.09, 6); this.shake(0.35 * clamp(1 - Math.hypot(ox - this.g.player.a.x, oy - this.g.player.a.y) / 25, 0, 1)); return;
    }
    // chorro trasero: polvo y humo detrás del tirador
    for (let k = 0; k < 14; k++) { const a = ang + Math.PI + rnd(-0.5, 0.5), sp = rnd(3, 11); this.spawn('low', this.T.puff[k % 3], { x: bx, y: by, z: 1.2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.04, s0: 0.4, s1: rnd(1.6, 2.8), a0: 0.6, a1: 0, life: rnd(1.4, 2.6), tint: 0xb8ac94, wind: 0.6 }); }
    this.light(ox, oy, 1.3, 10, [1, 0.7, 0.4], 3, 0.12, 6);
  }
  rocketSmoke(o) { this.spawn('high', this.T.puff[(Math.random() * 3) | 0], { x: o.x - o.vx * 0.006, y: o.y - o.vy * 0.006, z: o.z, s0: 0.15, s1: rnd(0.6, 1.1), a0: 0.45, a1: 0, life: rnd(1, 2), drag: 0.3, tint: 0xcfcac0, wind: 1.2 }); this.light(o.x, o.y, o.z, 5, [1, 0.6, 0.3], 1.5, 0.03, 3); }
  // luz, fuego, humo, cascotes y quemado de una explosión
  // el tamaño va con la carga: una 40 mm es menos que una granada de mano, y un HEDP de 84 mm, mucho más. El polvo choca con los
  // muros, así que dentro de una casa sale por puertas, ventanas y huecos
  // aturdidora: un destello blanco muy corto, chispas y una bola de humo claro
  flashbang(x, y, z) {
    this.light(x, y, Math.max(0.8, z), 26, [1, 0.98, 0.94], 20, 0.13, 10); this.light(x, y, 1, 10, [1, 0.95, 0.85], 3, 0.4, 8); this.spawn('fx', this.T.soft, { x, y, z: 0.6, s0: 3.2, s1: 6.5, a0: 1, a1: 0, life: 0.14, tint: 0xffffff });
    for (let k = 0; k < 26; k++) { const a = rnd(0, 6.28), v = rnd(6, 20); this.spawn('fx', this.T.spark, { x, y, z: 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.05, s0: 0.045, life: rnd(0.12, 0.4), stretch: 0.025, a0: 1, a1: 0, add: true, tint: 0xffffff, solid: 0.3 }); }
    for (let k = 0; k < 12; k++) { const a = rnd(0, 6.28), v = rnd(0.6, 3); this.spawn('low', this.T.puff[k % 3], { x, y, z: 0.8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.1, s0: 0.5, s1: rnd(1.6, 2.6), a0: 0.55, a1: 0, life: rnd(1.6, 3.4), tint: 0xe4e2dc, wind: 0.8, vr: rnd(-1, 1), solid: 0.3 }); } this.decal(this.T.scorch, x, y, 0.7, rnd(0, 6.28), 0x000000, 0.5);
  }
  blast(x, y, z, kind, am) {
    const fx = this, S = kind === 'rpg' ? { at4hedp: 1.75, at4heat: 1.35, at4cs: 1.4 }[am] || 1.25 : kind === 'gl' ? 0.9 : kind === 'mort' ? 1.42 : kind === 'mine' ? 1.95 : 1, N = (n) => Math.round(n * (S > 1 ? S * S * 0.85 : 1)), big = S > 1.2;
    fx.light(x, y, Math.max(0.6, z), 16 * S, [1.0, 0.72, 0.42], 7 * S, 0.16 * S, 9);
    fx.light(x, y, 1.2, 9 * S, [1.0, 0.55, 0.25], 2 * S, 0.6, 8);
    if (big) { fx.spawn('fx', fx.T.soft, { x, y, z: 0.5, s0: 2.5 * S, s1: 5.5 * S, a0: 1, a1: 0, life: 0.11, tint: 0xffe2b0 }); // destello y frente de la onda, que levanta el polvo del suelo
      for (let k = 0; k < N(22); k++) { const a = (k / N(22)) * TAU + rnd(-0.08, 0.08), v = rnd(17, 24) * S; fx.spawn('low', fx.T.puff[k % 3], { x, y, z: 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.012, s0: 0.5, s1: rnd(1.6, 2.4) * S, a0: 0.42, a1: 0, life: rnd(0.5, 0.9), tint: 0xd2c6ac, solid: 0.15 }); } }
    for (let k = 0; k < N(14); k++) { const a = rnd(0, 6.28), v = rnd(1, 6) * S; fx.spawn('fx', fx.T.flame, { x: x + rnd(-0.3, 0.3) * S, y: y + rnd(-0.3, 0.3) * S, z: 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.004, s0: rnd(0.8, 1.6) * S, s1: 0.3 * S, a0: 1, a1: 0, life: rnd(0.12, 0.3) * S, add: true, rot: a }); }
    for (let k = 0; k < N(36); k++) { const a = rnd(0, 6.28), v = rnd(12, 30) * S; fx.spawn('fx', fx.T.spark, { x, y, z: 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.05, s0: 0.05 * S, life: rnd(0.1, 0.35), stretch: 0.025, a0: 1, a1: 0, add: true, tint: 0xffd090, solid: 0.3 }); }
    const gm = this.g.world.groundAt(x, y), dust = gm === 0 || gm === 1 || gm === 12 ? 0xb8a07a : 0x8a8478;
    for (let k = 0; k < N(20); k++) { const a = rnd(0, 6.28), v = rnd(4, 11) * S; fx.spawn('low', fx.T.puff[k % 3], { x, y, z: 1.25, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.03, s0: 0.6 * S, s1: rnd(2.2, 3.6) * S, a0: 0.75, a1: 0, life: rnd(1.5, 3) * S, tint: dust, wind: 0.6, vr: rnd(-1, 1), solid: 0.35 }); }
    for (let k = 0; k < N(16); k++) fx.spawn('high', fx.T.puff[k % 3], { x: x + rnd(-1, 1) * S, y: y + rnd(-1, 1) * S, z: 1, vx: rnd(-0.8, 0.8) * S, vy: rnd(-0.8, 0.8) * S, drag: 0.6, s0: 1.2 * S, s1: rnd(4.5, 7) * (0.4 + 0.6 * S), a0: 0.7, a1: 0, life: rnd(5, 9) * (0.6 + 0.4 * S), tint: k < N(6) ? 0x2c2a27 : 0x6e675c, wind: 1.5, vr: rnd(-0.4, 0.4) });
    for (let k = 0; k < N(24); k++) { const a = rnd(0, 6.28), v = rnd(2, 9) * S; fx.spawn('low', fx.T.chip, { x, y, z: 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(2, 7), grav: 9.8, bounce: 0.2, drag: 0.4, s0: rnd(0.04, 0.1) * Math.sqrt(S), life: rnd(2, 5), a0: 1, a1: 0.9, tint: 0x6a6258, vr: rnd(-12, 12), solid: 0.35 }); }
    if (kind === 'mine' || kind === 'mort') { const Q = kind === 'mine' ? 34 : 16; for (let k = 0; k < Q; k++) { const a = rnd(TAU), v = rnd(0.5, 4) * S; fx.spawn(k % 2 ? 'high' : 'low', fx.T.puff[k % 3], { x, y, z: 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(2, 7), drag: 0.2, s0: 0.6, s1: rnd(1.6, 3.2) * S * 0.7, a0: 0.85, a1: 0, life: rnd(1, 2.6), tint: k % 3 ? 0x7c6646 : 0x4d3f2c, wind: 0.7, vr: rnd(-1, 1) }); } if (kind === 'mine') fx.decal(fx.T.hole, x, y, 3.4, rnd(TAU), 0x5a4730, 0.8); }
    fx.decal(fx.T.scorch, x, y, (kind === 'gl' ? 2.6 : 3.2) * (big ? S : 1), rnd(0, 6.28), 0x000000, 0.85);
  }
  // ---------------------------------------------------------- fuego persistente
  fire(x, y, scale = 1, key) {
    let acc = 0, accS = 0;
    this.emitters.push({ key, update: (dt, t) => {
      acc += dt * 26 * scale; accS += dt * 5 * scale;
      while (acc > 1) { acc--; this.spawn('fx', this.T.flame, { x: x + rnd(-0.6, 0.6) * scale, y: y + rnd(-0.4, 0.4) * scale, vx: rnd(-0.2, 0.2), vy: rnd(-0.2, 0.2), s0: rnd(0.35, 0.7) * scale, s1: 0.1, a0: 0.9, a1: 0, life: rnd(0.3, 0.7), rise: 0, wind: 0.6, rot: rnd(TAU), vr: rnd(-2, 2) }); }
      while (accS > 1) { accS--; this.spawn('high', this.T.puff[(Math.random() * 3) | 0], { x: x + rnd(-0.4, 0.4), y: y + rnd(-0.3, 0.3), vx: rnd(-0.2, 0.2), vy: rnd(-0.2, 0.2), s0: 0.6 * scale, s1: rnd(3, 5.5) * scale, a0: 0.55, a1: 0, life: rnd(5, 8), drag: 0.8, tint: 0x2a2724, wind: 1.6, vr: rnd(-0.4, 0.4) }); }
      if (Math.random() < dt * 4) this.spawn('fx', this.T.drop, { x: x + rnd(-0.5, 0.5), y, vx: rnd(-1, 1), vy: rnd(-1, 1), s0: 0.03, life: rnd(0.6, 1.4), tint: 0xffa040, wind: 1.5, a0: 1, a1: 0 });
    } });
  }
}
