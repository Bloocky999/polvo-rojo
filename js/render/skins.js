// Las piezas de la gente (tailor.js) como texturas, y el muñeco que se monta con ellas. Se cortan en un hilo aparte para que nadie dé un tirón al
// aparecer: mientras llega la suya, cada uno lleva la más parecida que ya esté hecha. Si no hay hilo, se hacen aquí, en los ratos muertos.
import { cloth, TN, TP } from './mold.js';
import { keyOf, cut, isUS } from './tailor.js';
export { ARM1, LEG1, LONG, HALF } from './tailor.js';
const PX = window.PIXI, PIECES = new Map(), LAST = new Map(); let spent = 0, late = 0; export const cost = () => [PIECES.size, Math.round(spent), late, WAIT.size];
// cuántas piezas han llegado: quien lleve una prestada sabe que toca volver a mirar
export let news = 0;
const slot = (k, n) => n + (isUS(k) ? 'u' : k.woman ? 'f' : 'i');
// una pieza: { t: textura, ax, ay: su origen (0 a 1), s: cm por punto }
function hang(key, sl, r) {
  const t0 = performance.now(), c = document.createElement('canvas'); c.width = r.w; c.height = r.h; c.getContext('2d').putImageData(new ImageData(r.p, r.w, r.h), 0, 0);
  const q = { t: new PX.Texture(PX.BaseTexture.from(c, { mipmap: PX.MIPMAP_MODES.ON, scaleMode: PX.SCALE_MODES.LINEAR })), ax: r.ox / r.w, ay: r.oy / r.h, s: 1 / r.px, c }; PIECES.set(key, q); LAST.set(sl, q); news++; spent += performance.now() - t0; return q;
}
// ------------------------------------------------------------------ el hilo
const WAIT = new Map(), Q = [], HOT = []; let W = null, fly = 0;
const pump = () => { while (W && fly < 2) { const j = HOT.shift() || Q.shift(); if (!j) return; if (PIECES.has(j.key)) { WAIT.delete(j.key); continue; } if (j.sent) continue; j.sent = 1; fly++; W.postMessage({ piece: j.n, k: j.k, key: j.key }); } };
function ask(k, n, key, hot) { let j = WAIT.get(key); if (!j) { WAIT.set(key, (j = { k: Object.assign({}, k), n, key, sl: slot(k, n) })); (hot ? HOT : Q).push(j); } else if (hot && !j.sent && !j.hot) HOT.push(j); if (hot) j.hot = 1; pump(); }
function shop() {
  try { W = window.__genWorkerURL ? new Worker(window.__genWorkerURL) : new Worker(new URL('../worker/genWorker.js', import.meta.url), { type: 'module' }); } catch (e) { W = null; return; }
  const got = []; let busy = 0; const put = () => { busy = 0; const r = got.shift(); if (!r) return; const j = WAIT.get(r.key); WAIT.delete(r.key); if (j && !PIECES.has(r.key)) hang(r.key, j.sl, r); if (got.length) { busy = 1; requestAnimationFrame(put); } }; // una por fotograma
  W.onmessage = (e) => { fly--; got.push(e.data); if (!busy) { busy = 1; requestAnimationFrame(put); } pump(); };
  W.onerror = (e) => { e.preventDefault?.(); console.warn('Uniformes sin hilo aparte:', e.message); W = null; const L = [...WAIT.values()]; WAIT.clear(); idle(L.map((j) => [j.k, j.n])); };
}
const make = (k, n, key) => hang(key, slot(k, n), cut(k, n, key));
// lo tumbado se queda quieto y no se vuelve a mirar: eso, si falta, se hace en el momento
const STILL = /^(lie|face|nape)/;
function piece(k, n) {
  const key = keyOf(k, n), q = PIECES.get(key); if (q) return q; if (W && !STILL.test(n)) { const p = LAST.get(slot(k, n)); if (p) { ask(k, n, key, 1); late++; return null; } } return make(k, n, key);
}
function idle(L) { const ric = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 7 }), 70)); let i = 0; const go = (d) => { do { const q = L[i++]; if (!q) return; const key = keyOf(...q); if (!PIECES.has(key)) make(...q, key); } while (d.timeRemaining() > 9); ric(go); }; ric(go); }
// todo lo que puede llegar a verse de alguien: primero de pie, luego tendido
const up9 = (k) => ['torso:1', ...(k.civ ? ['torso:0'] : []), `head:${k.head}`, ...STANDING, ...(k.thobe || k.woman ? ['skirt'] : [])], down9 = (k) => ['lie:1:1', 'lie:0:1', ...(k.civ ? ['lie:1:0', 'lie:0:0'] : []), `face:${k.head}`, `nape:${k.head}`];
// de antemano, en el menú, lo que visten los dos bandos
export function warm(kits) { shop(); const L = []; for (const f of [up9, down9]) for (const k of kits) for (const n of f(k)) L.push([k, n]); if (!W) { idle(L); return; } for (const [k, n] of L) { const key = keyOf(k, n); if (!PIECES.has(key)) ask(k, n, key); } }
// alguien acaba de aparecer: que lo suyo vaya por delante
export function fit(k) { if (W) for (const f of [up9, down9]) for (const n of f(k)) { const key = keyOf(k, n); if (!PIECES.has(key)) ask(k, n, key, 1); } }
// el vestuario de uno: recuerda sus piezas para no volver a buscar la clave en cada fotograma
export class Skin { constructor(k) { this.k = k; this.m = new Map(); this.lent = 0; } get(n) { let q = this.m.get(n); if (!q) { q = piece(this.k, n); if (q) this.m.set(n, q); else { this.lent = 1; return LAST.get(slot(this.k, n)); } } return q; } }
// lo que se ve de alguien de pie, hecho de una vez (en la carga, para que nadie dé un tirón al aparecer)
export const STANDING = ['armUp:L', 'armUp:R', 'armLo:L', 'armLo:R', 'hand:L', 'hand:R', 'thigh:L', 'thigh:R', 'shin:L', 'shin:R', 'boot:L', 'boot:R', 'hips'];
// tela de una prenda como textura que se repite, para lo que se pinta con relleno
const TT = new Map(); export function clothTex(n) { let t = TT.get(n); if (!t) { const p = cloth(n), c = document.createElement('canvas'); c.width = c.height = TN; const x = c.getContext('2d'), I = x.createImageData(TN, TN); for (let i = 0; i < TN * TN; i++) { I.data[i * 4] = p[i * 3]; I.data[i * 4 + 1] = p[i * 3 + 1]; I.data[i * 4 + 2] = p[i * 3 + 2]; I.data[i * 4 + 3] = 255; } x.putImageData(I, 0, 0); t = PX.Texture.from(c); t.baseTexture.wrapMode = PX.WRAP_MODES.REPEAT; t.cm = 1 / TP; TT.set(n, t); } return t; }
// ------------------------------------------------------------------ montar un cuerpo con esas piezas
export class Parts extends PX.Container {
  constructor() { super(); this.n = 0; this._tn = 0xffffff; }
  begin() { this.n = 0; return this; }
  // pone una pieza con su origen en (x, y); sx, sy: estirón a lo largo y a lo ancho
  put(q, x, y, r = 0, sx = 1, sy = 1, tint = 0xffffff) { let s = this.children[this.n]; if (!s) { s = new PX.Sprite(q.t); this.addChild(s); } if (s.texture !== q.t) s.texture = q.t; s.anchor.set(q.ax, q.ay); s.position.set(x, y); s.rotation = r; s.scale.set(sx * q.s, sy * q.s); s.tint = this._tn === 0xffffff ? tint : this._tn; s.alpha = 1; s.visible = true; this.n++; return s; }
  // de un punto a otro: la pieza mide L cm y se estira o se encoge a lo que haya
  seg(q, a, b, L, sy = 1, tint = 0xffffff) { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); return this.put(q, a[0], a[1], d > 0.4 ? Math.atan2(dy, dx) : this.lastR || 0, Math.max(0.24, d / L), sy, tint); }
  end() { for (let i = this.n; i < this.children.length; i++) this.children[i].visible = false; return this; }
  clear() { this.begin().end(); return this; }
  set tint(v) { this._tn = v; for (const s of this.children) s.tint = v; } get tint() { return this._tn; }
}
