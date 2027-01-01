// Escenario fijo: dibujos de los objetos, cables y marcas del suelo. En los mapas de una pieza se crea todo al empezar; en
// el territorio, trozo a trozo según se cargan, unos pocos por fotograma, y se destruye al descargarlos.
import { paintProp, TPPM } from './paint.js';
import { CAT } from '../world/props.js';
import { fbm, clamp, RNG } from '../core/util.js';
const PX = window.PIXI, BUDGET = 3; // ms por fotograma
import { CH_M } from '../world/chunks.js';
// enseres planos del suelo: se dibujan antes que los muebles
const SUELO = new Set(['alfombra', 'pasillera', 'felpudo', 'tapete', 'plastico', 'mancha', 'charco', 'rejilla', 'rayas', 'cables']);
export class Scenery {
  constructor(game) {
    this.g = game; this.chunks = new Map(); this.queue = []; this.art = new Map(); game.roofProps = {}; const c = (w, h, f) => { const q = document.createElement('canvas'); q.width = w; q.height = h; f(q.getContext('2d')); return PX.Texture.from(q); };
    game.events.on('chunk', (p) => this.add(p)); game.events.on('chunkGone', (k) => this.remove(k)); game.events.on('zprop', (p) => this.zeus(p)); game.events.on('zpropGone', (p) => this.unzeus(p));
    this.mh = PX.Texture.from((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(28, 28, 2, 32, 32, 31); gr.addColorStop(0, '#5a5650'); gr.addColorStop(1, '#2a2826'); x.fillStyle = gr; x.beginPath(); x.arc(32, 32, 30, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 2; for (let k = 8; k < 60; k += 7) { x.beginPath(); x.moveTo(k, 6); x.lineTo(k, 58); x.stroke(); } x.strokeStyle = '#1a1816'; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 29, 0, 6.3); x.stroke(); return c; })());
    this.dr = PX.Texture.from((() => { const c = document.createElement('canvas'); c.width = 64; c.height = 24; const x = c.getContext('2d'); x.fillStyle = '#3a3836'; x.fillRect(0, 0, 64, 24); x.fillStyle = '#0a0a0a'; for (let k = 4; k < 60; k += 6) x.fillRect(k, 4, 3, 16); return c; })());
  }
  // dibujo de un objeto. key: trozo al que pertenece (territorio)
  prop(p, low, high, key) {
    const R = this.g.renderer, W = this.g.world, big = key !== undefined; if (!p.def) p.def = CAT[p.type];
    // la vegetación repetida comparte textura (6 variantes por tipo) y cada instancia gira distinta; en el territorio la comparten todos los iguales
    const share = big && !p.deco ? JSON.stringify([p.type, p.v % 6, Math.round((p.scale || 1) * 5), p.w, p.d, p.color, p.col, p.crashed, p.cable]) : p.deco ? p.type + p.k + p.v : (p.type === 'palm' || p.type === 'shrub') && !p.scale ? p.type + (p.v % 6) : null; let art = share ? this.art.get(share) : null;
    if (!art) { art = paintProp(share ? Object.assign({}, p, { v: p.deco ? p.v : p.v % 6 }) : p); if (share) { art._tex = { low: art.low && PX.Texture.from(art.low), high: art.high && PX.Texture.from(art.high) }; art.n = 0; this.art.set(share, art); } } if (big) { art.n++; art.used = performance.now(); p._art = art; }
    const put = (cv, tex, to) => { const s = new PX.Sprite(tex || PX.Texture.from(cv)); s.anchor.set(0.5); s.scale.set(1 / TPPM); s.position.set(p.x, p.y); s.rotation = p.rot; to.addChild(s); R.addStatic(s, p.x, p.y, Math.hypot(s.width, s.height) / 2, key); return s; };
    if (art.low) { const s = (p.sprite = put(art.low, art._tex && art._tex.low, low)); if (p.type === 'rug' || SUELO.has(p.type) || p.deco) { low.removeChild(s); const n = low._nf || 0; low.addChildAt(s, p.deco || (SUELO.has(p.type) && p.type !== 'alfombra') ? n : 0); low._nf = n + 1; } /* alfombras y enseres, por debajo de los muebles */ }
    if (art.high) { const bid = W.bid[W.idx(p.x, p.y)]; let to = high; if (art.highRoof && bid) { to = this.g.roofProps[bid]; if (!to || to.destroyed) { to = this.g.roofProps[bid] = new PX.Container(); high.addChild(to); } } p.hsprite = put(art.high, art._tex && art._tex.high, to); } if (p.broken) this.crush(p);
  }
  // objetos que pone Zeus: van aparte de los del mapa, con su propia clave, y se quitan de uno en uno
  zeus(p) { const R = this.g.renderer; if (!R) return; if (!this.zl) { this.zl = new PX.Container(); this.zh = new PX.Container(); R.lowProps.addChild(this.zl); R.highStatic.addChild(this.zh); } this.prop(p, this.zl, this.zh, 'z' + p.id); R._cull = null; }
  unzeus(p) { const R = this.g.renderer; if (!R) return; if (p._art) p._art.n--; for (const s of [p.sprite, p.hsprite]) if (s && !s.destroyed) s.destroy(); p.sprite = p.hsprite = null; R.statics = (R.statics || []).filter((q) => q.key !== 'z' + p.id); R._cull = null; }
  crush(p) { if (p.hsprite && (p.type === 'mast' || p.type === 'foco')) { p.hsprite.rotation = 0.5; p.hsprite.alpha = p.hsprite._a1 = 0.55; p.hsprite.tint = 0x4a4640; p.hsprite.x += (p.type === 'mast' ? 1.6 : 0.5) * (p.hsprite.parent ? 1 : 0); } if (p.sprite) { p.sprite.tint = 0x555046; p.sprite.alpha = 0.6; p.sprite.scale.set(p.sprite.scale.x * 0.92); } }
  all(list) { const R = this.g.renderer, game = this.g; for (const p of list) this.prop(p, R.lowProps, R.highStatic);
    const poles = list.filter((p) => p.type === 'pole').sort((a, b) => a.x - b.x), g = new PX.Graphics(), sh = new PX.Graphics();
    for (let k = 0; k + 1 < poles.length; k++) { const a = poles[k], b = poles[k + 1]; if (b.x - a.x > 18) continue; for (const o of [-0.75, -0.25, 0.25, 0.75]) { g.lineStyle({ width: 0.025, color: 0x151515, alpha: 0.9, native: true }); g.moveTo(a.x, a.y + o); g.bezierCurveTo(a.x + 3, a.y + o + 0.35, b.x - 3, b.y + o + 0.35, b.x, b.y + o); const sd = game.sunShadow || [1, 0]; sh.lineStyle({ width: 0.03, color: 0x000000, alpha: 0.18, native: true }); sh.moveTo(a.x + sd[0] * 7, a.y + o + sd[1] * 7); sh.bezierCurveTo(a.x + 3 + sd[0] * 6.5, a.y + o + sd[1] * 6.5 + 0.35, b.x - 3 + sd[0] * 6.5, b.y + o + sd[1] * 6.5 + 0.35, b.x + sd[0] * 7, b.y + o + sd[1] * 7); } }
    R.highStatic.addChild(g); R.lowProps.addChild(sh); game.cableShadow = sh;
  }
  // lo que hay en la azotea se quita, entero, donde el operador está viendo el interior de debajo. eye: { x, y, z, r } o null (Zeus)
  veil(eye, dt) {
    const W = this.g.world, n = (this.vn = ((this.vn || 0) + 1) % 8), k = Math.min(1, dt * 9); let j = 0;
    for (const b in this.g.roofProps) { const c = this.g.roofProps[b], id = +b; if (!c || c.destroyed || c.alpha < 0.02) continue;
      for (const s of c.children) { if (!s.renderable) continue; if (!eye) s._hid = false; else if (j++ % 8 === n || s._hid === undefined) {
        s._hid = false; if (!s._sz) { const q = s.rotation, C = Math.cos(q), S = Math.sin(q), w = s.width * 0.42, h = s.height * 0.42; s._sz = []; for (const u of [0, -1, 1]) for (const v of [0, -1, 1]) s._sz.push([s.x + u * w * C - v * h * S, s.y + u * w * S + v * h * C]); }
        for (const [x, y] of s._sz) { const i = W.idx(x, y); if (i < 0 || W.bid[i] !== id || !(W.hi[i] > W.lo[i] && W.lo[i] < 0.05) || Math.hypot(x - eye.x, y - eye.y) > eye.r || !W.los(eye.x, eye.y, eye.z, x, y, eye.z)) continue; s._hid = true; break; } }
        s.alpha += ((s._hid ? 0 : s._a1 || 1) - s.alpha) * k; } }
  }
  // ---------- territorio
  show(x0, y0, x1, y1) { const T = this.g.terr; if (!T) return; const C = T.C, m = 14; for (const [k, c] of this.chunks) { const x = (k % C) * CH_M, y = ((k / C) | 0) * CH_M, on = x + CH_M + m > x0 && x - m < x1 && y + CH_M + m > y0 && y - m < y1; if (c.low.visible !== on) c.low.visible = c.high.visible = on; } }
  add(p) {
    const R = this.g.renderer; if (!R) return; const c = { low: new PX.Container(), high: new PX.Container(), todo: p.props.slice(), props: p.props, key: p.key }; R.lowProps.addChildAt(c.low, 0); R.highStatic.addChild(c.high); this.chunks.set(p.key, c); this.queue.push(c); R.setBase(p.key, () => this.marks(p.marks, true, p.key)); R.pend = true;
  }
  remove(key) {
    const R = this.g.renderer, c = this.chunks.get(key); if (!c) return; this.chunks.delete(key); this.queue = this.queue.filter((q) => q !== c); R.statics = (R.statics || []).filter((q) => q.key !== key); R._cull = null; R.drop(key);
    for (const p of c.props) { if (p._art) p._art.n--; p.sprite = p.hsprite = null; } c.low.destroy({ children: true }); c.high.destroy({ children: true });
    // texturas que nadie usa desde hace un rato
    if (this.art.size > 500) for (const [k, a] of this.art) if (a.n <= 0) { for (const t of [a._tex.low, a._tex.high]) if (t) t.destroy(true); this.art.delete(k); }
  }
  update() { const t = performance.now(); while (this.queue.length && performance.now() - t < BUDGET) { const c = this.queue[0], p = c.todo.pop(); if (!p) { this.queue.shift(); this.g.renderer._cull = null; continue; } this.prop(p, c.low, c.high, c.key); } if (this.queue.length) this.g.renderer._cull = null; }
  flush() { for (const c of this.queue) for (const p of c.todo.splice(0)) this.prop(p, c.low, c.high, c.key); this.queue.length = 0; }
  // marcas viales, manchas y tapas del suelo, con la pintura desgastada
  marks(marks, big, key) {
    const game = this.g, R = game.renderer, W = game.world, st = new PX.Container(), g = new PX.Graphics(), fx = game.fx, { mh, dr } = this; st.addChild(g);
    for (const m of marks) {
      if (m.type === 'manhole' || m.type === 'drain') { const s = new PX.Sprite(m.type === 'manhole' ? mh : dr); s.anchor.set(0.5); s.width = m.w; s.height = m.h; s.position.set(m.x, m.y); st.addChild(s); continue; }
      if (m.type === 'oil' || m.type === 'stain' || m.type === 'tire') { const s = new PX.Sprite(m.type === 'tire' ? fx.T.soft : fx.T.stain[Math.abs(Math.round(m.x * 7 + m.y * 13)) % 3]); s.anchor.set(0.5); s.width = m.w; s.height = m.h; s.rotation = m.rot; s.position.set(m.x, m.y); s.tint = m.type === 'stain' ? 0x3a2c1e : 0x0c0b0a; s.alpha = m.type === 'oil' ? 0.5 : m.type === 'tire' ? 0.16 : 0.3; st.addChild(s); continue; }
      if (m.rot && big) { const c = Math.cos(m.rot) / 2, s = Math.sin(m.rot) / 2, a = m.w, b = m.h; g.beginFill(0xe2ddd0, 0.9); g.drawPolygon([m.x - c * a + s * b, m.y - s * a - c * b, m.x + c * a + s * b, m.y + s * a - c * b, m.x + c * a - s * b, m.y + s * a + c * b, m.x - c * a - s * b, m.y - s * a + c * b]); g.endFill(); continue; }
      g.beginFill(m.type === 'bay' ? 0xd8d4c8 : 0xe2ddd0, 0.9); g.drawRect(m.x - m.w / 2, m.y - m.h / 2, m.w, m.h); g.endFill();
    }
    if (st.children.length > 1 || marks.length) R.stampDecal(st);
    // desgaste: borrado con ruido (en el territorio, una misma losa de 64 m para todos los trozos)
    const wm = big ? 64 : W.wm, hm = big ? 64 : W.hm; if (!this.wear) { const NW = Math.round(wm * 8), NH = Math.round(hm * 8), nc = document.createElement('canvas'); nc.width = NW; nc.height = NH; const nx = nc.getContext('2d'), im = nx.createImageData(NW, NH), rr = new RNG(5);
      for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) { const v = fbm(x * 0.05, y * 0.05, 4, 11) * 0.7 + rr.next() * 0.45, o = (y * NW + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = clamp((v - 0.48) * 2.2, 0, 1) * 255; } nx.putImageData(im, 0, 0); this.wear = PX.Texture.from(nc); }
    if (big && !marks.length) { st.destroy({ children: true }); return; } const er = new PX.Sprite(this.wear); er.width = wm; er.height = hm; er.blendMode = PX.BLEND_MODES.ERASE; if (big) er.position.set((key % W.C) * 64, ((key / W.C) | 0) * 64); R.stampDecal(er); st.destroy({ children: true });
  }
}
