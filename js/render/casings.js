// Casquillos: uno distinto por calibre, con su vuelo según el arma, y una capa propia para los que quedan en el suelo. No van al
// mapa de calcos porque a 16 píxeles por metro no se verían. Se guardan los últimos MAX de la partida; el más viejo deja su sitio.
import { fill } from '../sim/weapons.js';
import { GM } from '../world/materials.js';
// Van a la misma escala que los cartuchos de la cinta: los del 12,7, a su tamaño; los pequeños, algo mayores, para que se distingan desde arriba
const MAX = 2400, KS = { 50: 1, 108: 1, link50: 1, 51: 1.25, 54: 1.25, 9: 1.5, 40: 1.15, tubo: 2.1 }, sizeOf = (k) => CAL[k][0] * (KS[k] || 1.25);
const BRASS = ['#ffe9a0', '#d9a441', '#7a5518'], STEEL = ['#c4c3a4', '#7d7c5e', '#3c3b2a'], COPPER = ['#f0b48a', '#a9683f', '#55301a'], GREEN = ['#a9b48e', '#66704c', '#2f3522'];
//        largo y grueso (m), colores, forma: b botella, r recto, c cartucho, g 40 mm
const CAL = { '9': [0.019, 0.010, BRASS, 'r'], '556': [0.045, 0.0096, BRASS, 'b'], '545': [0.040, 0.010, GREEN, 'b'], '39': [0.039, 0.0113, STEEL, 'b'], '51': [0.051, 0.012, BRASS, 'b'], '54': [0.054, 0.0125, COPPER, 'b'], '12': [0.066, 0.021, ['#ff7a5a', '#c22a1c', '#5c0f0a'], 'c'], '50': [0.099, 0.0205, BRASS, 'b'], '108': [0.108, 0.0217, STEEL, 'b'], '40': [0.046, 0.041, ['#f2f2ea', '#b4b5ad', '#5f605a'], 'g'], tubo: [0.55, 0.052, ['#7d8560', '#565d3e', '#2b2f1d'], 't'], link: [0.020, 0.013, ['#77797c', '#3d3f42', '#1b1c1e'], 'l'], link50: [0.036, 0.024, ['#77797c', '#3d3f42', '#1b1c1e'], 'l'] };
// calibre, hacia dónde salta respecto al cañón (rad; + es la derecha), velocidad (m/s), y si suelta eslabón de cinta
const GUN = fill({ m4: ['556', 1.85, 3], m4gl: ['556', 1.85, 3], m249: ['556', 1.6, 2.2, 1], g19: ['9', 1.9, 2.2], akm: ['39', 1.0, 4.6], rpk: ['39', 1.0, 4.4], ak74: ['545', 1.0, 4.4], pkm: ['54', -1.55, 2.6], pkm_t: ['54', -1.55, 2.6], m240_t: ['51', 1.6, 2.2, 1], svd: ['54', 1.0, 4.2], mk14: ['51', 1.2, 3.6], m1014: ['12', 1.6, 2.6], dshk: ['108', 0.1, 0.8], m2: ['50', 2.6, 0.7, 1], m203: ['40', 2.7, 0.5], at4: ['tubo', 2.2, 0.8] });
export const caseOf = (gun) => (GUN[gun] || GUN.m4)[0];
function draw(x, ox, oy, w, h, C, f) {
  x.save(); x.translate(ox, oy); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, C[1]); g.addColorStop(0.28, C[0]); g.addColorStop(0.55, C[1]); g.addColorStop(1, C[2]); x.fillStyle = g; x.beginPath();
  if (f === 'b') { x.moveTo(0, 0); x.lineTo(w * 0.72, h * 0.04); x.lineTo(w * 0.83, h * 0.24); x.lineTo(w, h * 0.24); x.lineTo(w, h * 0.76); x.lineTo(w * 0.83, h * 0.76); x.lineTo(w * 0.72, h * 0.96); x.lineTo(0, h); }
  else if (f === 'l') { x.ellipse(w * 0.35, h / 2, w * 0.35, h / 2, 0, 0, 6.283); x.rect(w * 0.45, h * 0.2, w * 0.5, h * 0.6); } else x.rect(0, 0, w, h);
  if (f === 't') { x.fill(); x.fillStyle = '#1a1b18'; x.fillRect(0, 0, w * 0.06, h); x.fillRect(w * 0.93, 0, w * 0.07, h); x.fillRect(w * 0.52, 0, w * 0.13, h); x.restore(); return; }
  x.fill(); if (f === 'l') { x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(w * 0.35, h / 2, h * 0.2, 0, 6.283); x.fill(); x.restore(); return; }
  if (f === 'c') { const b = x.createLinearGradient(0, 0, 0, h); b.addColorStop(0, BRASS[1]); b.addColorStop(0.3, BRASS[0]); b.addColorStop(1, BRASS[2]); x.fillStyle = b; x.fillRect(0, 0, w * 0.3, h); }
  // culote, ranura de extracción y boca abierta, tiznada
  x.fillStyle = 'rgba(20,14,6,.65)'; x.fillRect(w * (f === 'c' ? 0.02 : 0.05), 0, Math.max(1.5, w * 0.035), h); x.fillStyle = 'rgba(12,9,6,.75)'; const m = f === 'b' ? [0.3, 0.4] : [0.12, 0.76]; x.fillRect(w * 0.95, h * m[0], w * 0.05, h * m[1]); x.restore();
}
export class Casings {
  constructor(fx, R) {
    const PX = window.PIXI, c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); this.T = {}; let y = 4; const base = new PX.BaseTexture(c, { mipmap: PX.MIPMAP_MODES.ON, scaleMode: PX.SCALE_MODES.LINEAR });
    let X = 4, row = 0; for (const k in CAL) { const [L, D, C, f] = CAL[k], w = Math.min(238, Math.round(28 + L * 560)), h = Math.max(7, Math.round(w * D / L)); if (X + w > 250) { X = 4; y += row + 8; row = 0; } draw(x, X, y, w, h, C, f); this.T[k] = new PX.Texture(base, new PX.Rectangle(X - 1, y - 1, w + 2, h + 2)); row = Math.max(row, h); X += w + 8; } base.update();
    this.fx = fx; this.g = fx.g; this.box = new PX.ParticleContainer(MAX, { position: true, rotation: true, uvs: true, tint: true, vertices: true }, MAX, false); R.low.addChildAt(this.box, 0); this.list = []; this.i = 0;
  }
  // sale del arma: vuela, rebota y se queda. onLand(x, y, final, calibre, velocidad del golpe en m/s, en qué da: 'car', 'wall' o nada)
  eject(x, y, ang, gun, onLand) {
    const G = GUN[gun]; if (!G) return; const left = G[1] < 0; this.fly(G[0], x, y, ang + G[1] + (Math.random() - 0.5) * 0.5, G[2] * (0.75 + Math.random() * 0.5), G[2] < 1 ? 0.1 : 1.1 + Math.random() * 1.2, onLand);
    if (G[3]) this.fly(G[0] === '50' ? 'link50' : 'link', x, y, ang + (left ? -1 : 1) * (1.2 + Math.random() * 0.9), 1 + Math.random(), 0.4, onLand && ((x, y, fin, k, v, on) => { if (!fin && v > 2) onLand(x, y, fin, 'link', v, on); }));
  }
  fly(k, x, y, a, sp, vz, onLand) {
    // si el arma está pegada a un muro, nace un poco más atrás para no quedar dentro
    const W = this.g.world, L = sizeOf(k), no = (d) => { const i = W.idx(x - Math.cos(a) * d, y - Math.sin(a) * d); return i < 0 || W.solidAt(i, 1.2); }; if (no(0)) for (let d = 0.12; d < 0.9; d += 0.12) if (!no(d)) { x -= Math.cos(a) * d; y -= Math.sin(a) * d; break; }
    // cada rebote es distinto: un tubo que gira cae de culote, de boca o de lado, y según eso salta más o menos y hacia otro sitio. En tierra o arena apenas salta
    const soft = (q) => { const m = W.groundAt(q.x, q.y); return m === GM.SAND || m === GM.DIRT || m === GM.GRASS ? 1 : m === GM.GRAVEL || m === GM.RUBBLE ? 0.6 : 0; };
    const land = (q, final) => { const v = final ? 0.6 : q.vz / q.bounce, car = this.onCar(q.x, q.y); if (final) this.rest(k, q.x, q.y, q.rot, L); else { const s = car ? 0 : soft(q), t = (Math.random() - 0.5) * 2.4, c = Math.cos(t), n = Math.sin(t), vx = q.vx, w = Math.random(); q.vz *= (0.45 + w * 1.05) * (1 - 0.8 * s); q.vx = (vx * c - q.vy * n) * (1 - 0.6 * s) + (Math.random() - 0.5) * 0.7 * (1 - s); q.vy = (vx * n + q.vy * c) * (1 - 0.6 * s) + (Math.random() - 0.5) * 0.7 * (1 - s); q.vr = (Math.random() - 0.5) * 60 * (1 - 0.7 * s); } if (onLand) onLand(q.x, q.y, final, k, v, car ? 'car' : ''); };
    const p = this.fx.spawn('low', this.T[k], { x, y, z: 1.2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz, grav: 9.8, bounce: (k === '12' ? 0.18 : 0.34) + Math.random() * 0.1, s0: L, a1: 1, life: 4, vr: (Math.random() - 0.5) * 50, drag: 0.6, solid: k === '12' ? 0.3 : 0.48, hitW: onLand ? (q, car) => onLand(q.x, q.y, false, k, Math.hypot(q.vx, q.vy) * 2, car ? 'car' : 'wall') : null, land });
    const near = (this.g.vehicles ? this.g.vehicles.list : []).filter((v) => { if (Math.hypot(v.x - x, v.y - y) > 7) return false; const [lx, ly] = v.toLocal(x, y); return Math.abs(lx) > v.def.L / 2 || Math.abs(ly) > v.def.W / 2; }); if (near.length) p.vehs = near; return p;
  }
  // ¿ha caído encima de un vehículo? (el techo del Humvee, bajo la M2)
  len(k) { return sizeOf(k); }
  onCar(x, y) { for (const v of this.g.vehicles ? this.g.vehicles.list : []) if (Math.abs(v.x - x) < 5 && Math.abs(v.y - y) < 5) { const [a, b] = v.toLocal(x, y); if (Math.abs(a) < v.def.L / 2 && Math.abs(b) < v.def.W / 2) return true; } return false; }
  // ya parado
  rest(k, x, y, rot, L) {
    let s = this.list[this.i]; if (!s) { s = this.list[this.i] = new window.PIXI.Sprite(this.T[k]); s.anchor.set(0.5); this.box.addChild(s); } s.texture = this.T[k]; s.position.set(x, y); s.rotation = rot; s.scale.set(L / this.T[k].width); s.kind = k; this.i = (this.i + 1) % MAX;
  }
}
