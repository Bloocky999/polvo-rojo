// Farolas. Su luz no se mueve, así que se calcula una sola vez con el terreno (bakeRegion la hornea junto a la de la luna): cada punto mira cada
// farola que tiene cerca por encima de muros, coches y tejados, y lo que la tapa hace sombra, más borrosa cuanto más lejos. En cada fotograma
// solo queda leerla. Aquí van también el brillo de la lámpara y la sombra que hacen las personas bajo ella.
import { dark } from '../sim/power.js';
import { bodyShadow, MAXB } from './shade.js';
import { LAMP_FS, BAKE_VS } from './shaders.js';
const PX = window.PIXI, H = Math.hypot; export const REACH = 19, LAMP = 0x00ff00;
// l.on: las luces de dentro de un edificio de operación, encendidas a cualquier hora. Alcanzan menos y no se les dibuja el farol
export const isLamp = (l) => !!l.on || (l.kind === 'lamp' && !!l.night);
const reach = (l) => (l.kind === 'lamp' ? REACH : l.far || 11);
// luz que da una farola en el suelo, a esa distancia
export const lampE = (l, d) => { const z = l.z, D = z * z + d * d, w = Math.max(0, 1 - (d / reach(l)) ** 4); return l.int * (z * z / D) * (z / Math.sqrt(D)) * w * w; };
export class Lamps {
  constructor(R, common, cfg, rt) {
    this.R = R; this.g = R.g; this.rt = rt; this.on = 0; this.list = []; this.sh = PX.Shader.from(BAKE_VS, cfg(LAMP_FS), Object.assign({ uLm: new Float32Array(32 * 4), uLc: new Float32Array(32 * 4), uNLm: 0, uQ: 2 }, common));
    this.glow = new PX.Container(); this.glow.visible = false; R.fx.addChildAt(this.glow, 0); this.spr = new Map();
  }
  // todas las del mapa (en el territorio, las de los trozos cargados), sea de noche o no
  all() { const g = this.g; if (g.stream) { const L = []; for (const D of g.stream.data.values()) for (const l of D.lights) if (isLamp(l) && !dark(g, l)) L.push(l); return L; } return ((g.D && g.D.lights) || []).filter(isLamp); }
  // las que alcanzan esta zona, en metros
  feed(x0, y0, x1, y1) { const u = this.sh.uniforms, near = (l) => Math.hypot(Math.max(x0 - l.x, 0, l.x - x1), Math.max(y0 - l.y, 0, l.y - y1)), L = this.g.case ? (this.cut ? [] : this.all().map((l) => [near(l), l]).filter((q) => q[0] < reach(q[1])).sort((p, q) => p[0] - p[1].int - q[0] + q[1].int).map((q) => q[1]).slice(0, 32)) : this.all().filter((l) => l.x > x0 - REACH && l.x < x1 + REACH && l.y > y0 - REACH && l.y < y1 + REACH).slice(0, 24); L.forEach((l, i) => { const c = l.color || [1, 1, 1], s = c[0] + c[1] + c[2] || 1; u.uLm.set([l.x, l.y, l.z, l.int], i * 4); u.uLc.set([c[0] / s, c[2] / s, reach(l), l.kind === 'lamp' ? 0 : 1], i * 4); }); u.uNLm = L.length; u.uQ = this.R.q.bake; return L.length; }
  update(view, night) {
    if (this.g.case) night = !this.cut; // con el cuadro cortado no queda ni una
    this.on = night ? 1 : 0; this.glow.visible = !!night; this.list = night ? this.g.lights.filter(isLamp).filter((l) => l.x > view.x0 - REACH && l.x < view.x0 + view.vw + REACH && l.y > view.y0 - REACH && l.y < view.y0 + view.vh + REACH) : []; if (!night) return; const T = this.g.fx.T, see = new Set(this.list);
    for (const [l, s] of this.spr) if (!see.has(l)) { s.destroy({ children: true }); this.spr.delete(l); }
    for (const l of this.list) if (!this.spr.has(l) && l.kind === 'lamp') { const c = new PX.Container(); c.position.set(l.x, l.y); for (const [t, w, a] of [[T.soft, 5.2, 0.05], [T.soft, 1.5, 0.3], [T.drop, 0.34, 1]]) { const s = new PX.Sprite(t); s.anchor.set(0.5); s.width = s.height = w; s.alpha = a; s.tint = w < 1 ? 0xffe2b0 : 0xffa850; s.blendMode = PX.BLEND_MODES.ADD; c.addChild(s); } this.glow.addChild(c); this.spr.set(l, c); }
  }
  // sombras de una persona bajo las farolas de cerca: dos como mucho, y cada una quita solo la luz de la suya
  shade(V, x, y, gun, vis) {
    let L = []; if (vis && this.on) { let sum = 0; for (const l of this.list) { const d = H(l.x - x, l.y - y); if (d > 15 || d < 0.2 || (V.tk > 0.02 && V.rig.root.alpha < 0.05 && V.tl && !V.tl.has(l))) continue; const e = lampE(l, d); sum += e; L.push([e, l]); } L.sort((a, b) => b[0] - a[0]); L = L.slice(0, 2).map(([e, l]) => [e / sum, l]).filter((q) => q[0] > 0.12); }
    const G = V.lampSh || (V.lampSh = []); for (let i = 0; i < Math.max(G.length, L.length); i++) { let s = G[i]; const q = L[i]; if (!q) { s.visible = false; continue; } if (!s) { s = G[i] = new PX.Graphics(); s.blendMode = MAXB; this.R.lampShadow.addChild(s); } const l = q[1], k = 1 / (l.z - 1); s.visible = true; s.position.set(x, y); s.alpha = Math.min(1, q[0] * 0.92) * Math.max(V.rig.root.alpha, V.tk || 0); bodyShadow(s, V.rig, [(x - l.x) * k, (y - l.y) * k], 1, gun, 1.7, LAMP); }
  }
  drop(V) { for (const s of V.lampSh || []) if (!s.destroyed) s.destroy(); V.lampSh = null; }
}
