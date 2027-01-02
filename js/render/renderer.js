// Pipeline de render sobre PixiJS/WebGL2. Pasadas por fotograma:
// capas de sprites (baja / alta / emisiva) → mapas de sombra polares (ojos + luces)
// → composición con materiales e iluminación → brillo → desenfoque → post-proceso.
import { arena } from '../core/arena.js';
import { Pace } from '../core/pace.js';
import { VS, BAKE_VS, BAKE_FS, POLAR_FS, COMP_FS, BRIGHT_FS, POST_FS, LAMP_FS, VOL_VS, VOL_FS } from './shaders.js';
import { clamp, lerp, noise1 } from '../core/util.js';
import { MAXB, land } from './shade.js';
import { Lamps, isLamp } from './lamps.js';

// el lienzo y su contexto son siempre los mismos: así los efectos ya compilados y los dibujos ya subidos valen para la partida siguiente
let APP = null; const MADE = new Set(), PEND = []; // efectos encargados, y los que aún se están compilando
const app = () => APP || (APP = new PX.Application({ width: innerWidth, height: innerHeight, antialias: false, autoDensity: true, resolution: 1, backgroundColor: 0x000000, powerPreference: 'high-performance', autoStart: false, hello: false }));
const CH = (s) => s.replace('#version 300 es', '#version 300 es\n#define CHUNKED');
const PX = window.PIXI;
export const QUALITY = {
  baja: { rs: 0.7, max: 1366, bake: 0, bloom: 0.25, bs: 1 },
  media: { rs: 0.9, max: 1920, bake: 1, bloom: 0.25, bs: 1 },
  alta: { rs: 1.0, max: 2560, bake: 1, bloom: 0.5, bs: 2 },
  ultra: { rs: Math.min(1.5, window.devicePixelRatio || 1), max: 3200, bake: 2, bloom: 0.5, bs: 2 },
};

function quad(w, h, shader, uv) {
  const g = new PX.Geometry().addAttribute('aVertexPosition', [0, 0, w, 0, w, h, 0, h], 2).addAttribute('aUv', uv || [0, 0, 1, 0, 1, 1, 0, 1], 2).addIndex([0, 1, 2, 0, 2, 3]);
  const m = new PX.Mesh(g, shader); m.blendMode = PX.BLEND_MODES.NONE; return m;
}
const dataTex = (arr, w, h, linear = false) => PX.Texture.fromBuffer(arr, w, h, { format: PX.FORMATS.RGBA, type: PX.TYPES.UNSIGNED_BYTE, scaleMode: linear ? PX.SCALE_MODES.LINEAR : PX.SCALE_MODES.NEAREST, mipmap: PX.MIPMAP_MODES.OFF, alphaMode: PX.ALPHA_MODES.NPM });
const rt = (w, h, linear = true) => PX.RenderTexture.create({ width: Math.max(1, w | 0), height: Math.max(1, h | 0), resolution: 1, scaleMode: linear ? PX.SCALE_MODES.LINEAR : PX.SCALE_MODES.NEAREST });

// metros de terreno que caben a lo ancho con el zoom normal
// encarga un efecto a la gráfica sin esperarlo; lo ya encargado no se repite
function order(gl, g) { if (MADE.has(g.fragmentSrc)) return null; const mk = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; }, p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, g.vertexSrc)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, g.fragmentSrc)); gl.linkProgram(p); MADE.add(g.fragmentSrc); PEND.push(p); return p; }
const pending = (gl, x) => { for (let i = PEND.length; i--;) if (gl.getProgramParameter(PEND[i], x.COMPLETION_STATUS_KHR)) PEND.splice(i, 1); return PEND.length; };
// en el menú, con calma y de uno en uno: así al entrar en partida ya están. go(): si se puede seguir (al empezar a cargar se deja, y lo que falte lo encarga prepare)
export async function preheat(go) {
  try {
    const gl = app().renderer.gl, x = gl.getExtension('KHR_parallel_shader_compile'); if (!x) return; const L = [[BAKE_VS, BAKE_FS], [BAKE_VS, LAMP_FS], [VS, COMP_FS], [VS, POLAR_FS]];
    for (const [v, f] of [...L, [VS, POST_FS], [VS, BRIGHT_FS], [VOL_VS, VOL_FS], ...L.map(([v, f]) => [v, CH(f)])]) { if (!go()) return; order(gl, PX.Program.from(v, f)); gl.flush(); while (pending(gl, x) && go()) await new Promise((r) => setTimeout(r, 80)); await new Promise((r) => setTimeout(r, 120)); }
  } catch (e) { console.warn('efectos en el menú:', e.message); }
}
export const SPAN = 23.5;
export class Renderer {
  constructor(game, quality = 'alta') {
    this.g = game; const W = game.world, big = (this.big = !!W.chunked), gw = big ? 2048 : W.gw, gh = big ? 2048 : W.gh, wm = gw / 8, hm = gh / 8, cfg = (s) => (big ? CH(s) : s); this.tw = gw; this.th = gh;
    this.app = app();
    this.app.ticker.stop();
    this.R = this.app.renderer; this.view = this.app.view;
    document.getElementById('stage').appendChild(this.view);
    // capas de sprites en metros
    this.low = new PX.Container(); this.high = new PX.Container(); this.fx = new PX.Container();
    this.lowProps = new PX.Container(); this.lowShadow = new PX.Container(); this.lowActors = new PX.Container(); this.lowPart = new PX.Container(); this.lowTop = new PX.Container();
    this.lowActors.sortableChildren = true;
    this.actorShadow = new PX.Container(); this.lowShadow.addChild(this.actorShadow); this.lampShadow = new PX.Container();
    { const gl = this.R.gl; this.R.state.blendModes[MAXB] = gl.MAX ? [gl.ONE, gl.ONE, gl.ONE, gl.ONE, gl.MAX, gl.MAX] : [gl.ONE, gl.ONE_MINUS_SRC_ALPHA]; }
    this.low.addChild(this.lowProps); this.act = new PX.Container(); this.act.addChild(this.lowActors, this.lowPart, this.lowTop); // tres lienzos: objetos, sombras que se mueven y personajes
    this.highStatic = new PX.Container(); this.highPart = new PX.Container(); this.high.addChild(this.highStatic, this.highPart);
    this.vol = new PX.Container(); this.volOn = false; this.fxPart = new PX.Container(); this.tracers = new PX.Graphics(); this.fx.addChild(this.tracers, this.fxPart);
    // texturas del mundo
    this.texHgt = dataTex(W.texHgt || new Uint8Array(gw * gh * 4), gw, gh); this.texMat = dataTex(W.texMat || new Uint8Array(gw * gh * 4), gw, gh);
    this.bldArr = new Uint8Array(256 * 4); this.texBld = dataTex(this.bldArr, 256, 1);
    this.bs = (QUALITY[quality] || QUALITY.alta).bs; if (big && this.bs > 1 && this.R.gl.getParameter(this.R.gl.MAX_TEXTURE_SIZE) < gw * this.bs) this.bs = 1; this.rtLight = rt(gw * this.bs, gh * this.bs, true);
    this.decalPPM = Math.min(24, Math.floor((big ? 4096 : 4800) / Math.max(wm, hm))); this.rtDecal = rt(wm * this.decalPPM, hm * this.decalPPM, true); if (big) for (const t of [this.rtLight, this.rtDecal]) t.baseTexture.wrapMode = PX.WRAP_MODES.REPEAT;
    this.polarRows = 17; this.rtPolar = rt(1024, this.polarRows, false);
    this.win = new Float32Array(big ? [0, 0, 0, 0] : [0, 0, wm, hm]); const common = { uHgt: this.texHgt, uGS: [gw, gh], uWin: this.win };
    // territorio: qué trozo hay en cada una de las 4 × 4 casillas de la ventana, y las marcas que hay que reponer al volver
    this.cells = big ? new Array(16).fill(null) : null; this.marks = new Map(); this.stage = null;
    this.bakeShader = PX.Shader.from(BAKE_VS, cfg(BAKE_FS), Object.assign({ uSun: [0, 0, 1], uQ: 2, uTx: 0.125 / this.bs, uSoft: 0 }, common));
    this.rtLamp = rt(gw, gh, false); if (big) this.rtLamp.baseTexture.wrapMode = PX.WRAP_MODES.REPEAT; this.lamps = new Lamps(this, common, cfg, this.rtLamp);
    this.polarShader = PX.Shader.from(VS, cfg(POLAR_FS), Object.assign({ uLeaf: new Float32Array(32 * 4), uLeafH: new Float32Array(32), uNLf: 0, uMen: new Float32Array(24 * 4), uNMen: 0, uOrg: new Float32Array(24 * 4), uRows: this.polarRows, uAng: 1024, uNear: (this.texNear = dataTex((this.nearA = new Uint8Array(4096).fill(255)), 1024, 1)), uNearOn: 0 }, common));
    this.polarMesh = quad(1024, this.polarRows, this.polarShader);
    this.compShader = PX.Shader.from(VS, cfg(COMP_FS), Object.assign({
      uMat: this.texMat, uBld: this.texBld, uLight: this.rtLight, uDecal: this.rtDecal, uPolar: this.rtPolar, uLamp: this.rtLamp, uLampK: 0, uLampC: this.g.case ? [0.96, 0.92, 0.86] : [1, 0.67, 0.34], uOp: 0,
      uLow: PX.Texture.EMPTY, uAct: PX.Texture.EMPTY, uShd: PX.Texture.EMPTY, uSd: [0.5, -0.2], uHigh: PX.Texture.EMPTY, uFx: PX.Texture.EMPTY, uVol: PX.Texture.EMPTY, uVolK: 0,
      uCam: [0, 0, 1, 1], uRes: [1, 1], uT: 0, uSun: [0, 0, 1], uSunC: [1, 1, 1], uSkyC: [0.3, 0.4, 0.6], uBnc: [0.3, 0.25, 0.2], uCloud: 0, uExpo: 1, uFogDark: 0.3, uNight: 0,
      uEye: [0, 0, 1.55, 60], uFlo: [0, 0, 0, 0], uAll: 0, uDust: 0, uSt: new Float32Array(4), uStL: 0, uFar: 0, uNL: 0, uLP: new Float32Array(64), uLC: new Float32Array(64), uLD: new Float32Array(64), uFl: new Float32Array(12), uNV: new Float32Array(4), uQ: 2,
    }, common));
    this.brightShader = PX.Shader.from(VS, BRIGHT_FS, { uSrc: PX.Texture.EMPTY, uTh: 0.8 });
    this.postShader = PX.Shader.from(VS, POST_FS, { uLit: PX.Texture.EMPTY, uBloom: PX.Texture.EMPTY, uFX: [0, 0, 0, 0], uFX2: [0, 0, 0, 0], uRes: [1, 1], uT: 0, uNight: 0, uGrain: 0.03, uNV: 0, uNVC: new Float32Array(12), uNVN: [1, 1], uHz: [0, 0, 0, 0], uHzK: 0, uHzR: 1 });
    this.blur = new PX.BlurFilter(10, 4); this.blur.padding = 0; this.shBlur = new PX.BlurFilter(3, 3); this.shBlur.padding = 0;
    this.cam = { x: 50, y: 40, zoom: 1, shake: 0, kx: 0, ky: 0 };
    this.bldRoofHidden = []; this.frameMs = 16; this.adapt = 1; this.pace = new Pace(); // lo cambia main.js por el suyo
    this.setQuality(quality);
    arena.on(window, 'resize', () => this.resize());
  }
  setQuality(q) { this.q = QUALITY[q] || QUALITY.alta; this.qName = q; this.compShader.uniforms.uQ = this.q.bake; this.resize(); }
  resize() {
    const sw = innerWidth, sh = innerHeight; this.R.resize(sw, sh); this.sw = sw; this.sh = sh;
    let rs = this.q.rs * this.adapt; if (sw * rs > this.q.max) rs = this.q.max / sw;
    this.rs = rs; const iw = Math.round(sw * rs), ih = Math.round(sh * rs); this.iw = iw; this.ih = ih;
    for (const k of ['rtVol', 'rtLow', 'rtAct', 'rtShd', 'rtShN', 'rtHigh', 'rtFx', 'rtLit', 'rtB1', 'rtB2']) if (this[k]) this[k].destroy(true);
    this.shK = this.qName === 'baja' ? 0.5 : Math.min(1.8, Math.max(1, sw / iw)); /* las sombras, a la resolución de la pantalla aunque lo demás baje: su silueta es fina */ this.rtAct = PX.RenderTexture.create({ width: iw, height: ih, resolution: 1, multisample: this.qName === 'baja' ? 2 : 4 }); /* bordes suavizados: a unos 50 px por metro, sin esto un soldado sale a cuadros */ this.rtShd = rt(Math.ceil(iw * this.shK), Math.ceil(ih * this.shK)); this.rtShN = rt(Math.ceil(iw * this.shK), Math.ceil(ih * this.shK)); this.shSprite = new PX.Sprite(this.rtShd); this.shSprite.filters = [this.shBlur]; this.rtLow = rt(iw, ih); this.rtHigh = rt(iw, ih); this.rtFx = rt(iw, ih); this.rtLit = rt(iw, ih);
    { const k = this.qName === 'baja' ? 0.35 : 0.5; this.volR = k; this.rtVol = rt(Math.ceil(iw * k), Math.ceil(ih * k)); } // el humo es blando: a media resolución no se nota
    const bw = Math.max(64, Math.round(iw * this.q.bloom)), bh = Math.max(64, Math.round(ih * this.q.bloom));
    this.rtB1 = rt(bw, bh); this.rtB2 = rt(bw, bh);
    this.compMesh = quad(iw, ih, this.compShader); this.brightMesh = quad(bw, bh, this.brightShader); this.postMesh = quad(sw, sh, this.postShader);
    this.bloomSprite = new PX.Sprite(this.rtB1); this.bloomSprite.filters = [this.blur]; this.blur.resolution = 1;
    this.postStage = new PX.Container(); this.postStage.addChild(this.postMesh);
  }
  // Los efectos los compila la gráfica, y en algunos ordenadores tarda muchos segundos. Se le encargan todos a la vez nada más empezar a cargar, sin
  // esperar (KHR_parallel_shader_compile); al final de la carga se comprueba que ha terminado y se pinta un fotograma, para que el primero de la
  // partida no pare el juego (ni la conexión)
  prepare() { const gl = this.R.gl; this.par = gl.getExtension('KHR_parallel_shader_compile'); if (this.par) for (const s of [this.bakeShader, this.lamps.sh, this.compShader, this.polarShader, this.postShader, this.brightShader]) order(gl, s.program); if (this.par) order(gl, PX.Program.from(VOL_VS, VOL_FS)); gl.flush(); }
  // se espera a que estén compilados antes de usar ninguno: usarlo a medias para el juego entero, pantalla incluida, hasta que acaba. on(hechos, total)
  async compiled(tick, on) { const gl = this.R.gl, t0 = performance.now(), n = PEND.length; if (this.par) for (let k; (k = pending(gl, this.par)) && performance.now() - t0 < 120000;) { on && on(n - k, n); await tick(60); } }
  async warm(st, tick) {
    await this.compiled(tick); const gl = this.R.gl, t0 = performance.now();
    // y lo que quede en cola (hornear las sombras del terreno es mucho): se espera sin parar el juego
    const idle = async () => { if (!gl.fenceSync) return; const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); while (performance.now() - t0 < 150000 && gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) await tick(60); gl.deleteSync(s); };
    await idle(); try { this.frame(st); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); } catch (e) { console.warn('primer fotograma', e); }
  }
  // ------------------------------------------------ iluminación del escenario
  setEnvironment(env) {
    this.env = env; const u = this.compShader.uniforms;
    u.uSun = env.sun; u.uSunC = env.sunC; u.uSkyC = env.sky; u.uBnc = env.bounce; u.uCloud = env.cloud; u.uExpo = env.expo; u.uFogDark = env.fog; u.uNight = this.postShader.uniforms.uNight = env.dark ?? (env.night ? 1 : 0);
    this.bakeShader.uniforms.uSun = env.sun; this.bakeShader.uniforms.uSoft = (env.dark ?? (env.night ? 1 : 0)) > 0.5 ? 0.15 : 0;
  }
  // el cielo de un reloj que corre: color e intensidad al momento. move: el sol se ha movido lo bastante y se rehacen las sombras, un poco por
  // fotograma y empezando por lo que se ve, sin volver a subir el terreno. Hasta terminar no se empieza otra vez
  sky(env, move, jump) {
    this.env = env; const u = this.compShader.uniforms; u.uSunC = env.sunC; u.uSkyC = env.sky; u.uBnc = env.bounce; u.uCloud = env.cloud; u.uExpo = env.expo; u.uFogDark = env.fog; u.uNight = this.postShader.uniforms.uNight = env.dark; if (move) this.turn = env.sun; if (jump) this.soft = null; if (!this.turn || (this.soft && this.soft.length)) return;
    this.bakeShader.uniforms.uSoft = env.dark > 0.5 ? 0.15 : 0; u.uSun = this.bakeShader.uniforms.uSun = this.turn; this.turn = null; const L = (this.soft = []), w = this.win, c = this.cam; if (!this.big) { this.rebake(); return; } for (let y = w[1]; y < w[3]; y += 16) for (let x = w[0]; x < w[2]; x += 32) L.push([x, y, x + 32, y + 16]); const d = (q) => Math.hypot(q[0] + 16 - c.x, q[1] + 8 - c.y); L.sort((a, b) => d(b) - d(a));
  }
  bakeRegion(x0, y0, x1, y1) {
    const w = this.win; x0 = clamp(Math.floor(x0 * 8), w[0] * 8, w[2] * 8); x1 = clamp(Math.ceil(x1 * 8), w[0] * 8, w[2] * 8); y0 = clamp(Math.floor(y0 * 8), w[1] * 8, w[3] * 8); y1 = clamp(Math.ceil(y1 * 8), w[1] * 8, w[3] * 8);
    if (x1 <= x0 || y1 <= y0) return; if (this.g.case && (x1 - x0 > 72 || y1 - y0 > 72)) { const wd = x1 - x0 > y1 - y0, m = wd ? (x0 + x1) >> 1 : (y0 + y1) >> 1; this.bakeRegion(x0 / 8, y0 / 8, (wd ? m : x1) / 8, (wd ? y1 : m) / 8); this.bakeRegion((wd ? m : x0) / 8, (wd ? y0 : m) / 8, x1 / 8, y1 / 8); return; }
    if (this.big) { const X = (Math.floor(x0 / 2048) + 1) * 2048, Y = (Math.floor(y0 / 2048) + 1) * 2048; if (x1 > X) { this.bakeRegion(x0 / 8, y0 / 8, X / 8, y1 / 8); this.bakeRegion(X / 8, y0 / 8, x1 / 8, y1 / 8); return; } if (y1 > Y) { this.bakeRegion(x0 / 8, y0 / 8, x1 / 8, Y / 8); this.bakeRegion(x0 / 8, Y / 8, x1 / 8, y1 / 8); return; } }
    const bs = this.bs, m = quad((x1 - x0) * bs, (y1 - y0) * bs, this.bakeShader, [x0 / 8, y0 / 8, x1 / 8, y0 / 8, x1 / 8, y1 / 8, x0 / 8, y1 / 8]);
    m.position.set((this.big ? x0 % 2048 : x0) * bs, (this.big ? y0 % 2048 : y0) * bs);
    this.R.render(m, { renderTexture: this.rtLight, clear: false });
    m.geometry.destroy(); m.destroy();
    this.lamps.feed(x0 / 8, y0 / 8, x1 / 8, y1 / 8); const q = quad(x1 - x0, y1 - y0, this.lamps.sh, [x0 / 8, y0 / 8, x1 / 8, y0 / 8, x1 / 8, y1 / 8, x0 / 8, y1 / 8]); q.position.set(this.big ? x0 % 2048 : x0, this.big ? y0 % 2048 : y0); this.R.render(q, { renderTexture: this.rtLamp, clear: false }); q.geometry.destroy(); q.destroy();
  }
  // el sol ha cambiado de sitio: se vuelven a hornear las sombras, por partes y empezando por lo que se está viendo
  rebake() { const W = this.g.world; if (this.big) { for (const c of this.cells || []) if (c) c.full = false; this.pend = true; return; } const L = [], c = this.cam; for (let y = 0; y < W.hm; y += 16) for (let x = 0; x < W.wm; x += 16) L.push([x, y, Math.min(W.wm, x + 16), Math.min(W.hm, y + 16)]); L.sort((a, b) => Math.hypot(a[0] + 8 - c.x, a[1] + 8 - c.y) - Math.hypot(b[0] + 8 - c.x, b[1] + 8 - c.y)); W.bakeDirty.push(...L); }
  bakeAll(q) {
    const W = this.g.world; this.bakeShader.uniforms.uQ = q ?? this.q.bake;
    // por franjas para no bloquear la GPU de golpe
    const strips = 24 * this.bs;
    for (let s = 0; s < strips; s++) this.bakeRegion(0, (W.hm * s) / strips, W.wm, (W.hm * (s + 1)) / strips);
    this.bakeShader.uniforms.uQ = this.q.bake;
  }
  // calcos pintados en el suelo. En el territorio la textura da la vuelta: lo que cae cerca de un borde se pinta también al otro lado
  stampDecal(obj) {
    const p = this.decalPPM, draw = (ox, oy) => this.R.render(obj, { renderTexture: this.rtDecal, clear: false, transform: new PX.Matrix(p, 0, 0, p, -ox * p, -oy * p) }); if (!this.big) { draw(0, 0); return; }
    const b = obj.getLocalBounds(), T = 256; for (let j = Math.floor((b.y + obj.y) / T); j <= Math.floor((b.y + obj.y + b.height) / T); j++) for (let i = Math.floor((b.x + obj.x) / T); i <= Math.floor((b.x + obj.x + b.width) / T); i++) draw(i * T, j * T);
  }
  // ---- ventana de texturas del territorio: 4 × 4 trozos alrededor de la cámara; cada uno va siempre a la misma casilla
  slide(budget) {
    const W = this.g.world, C = W.C, bx = Math.round(this.cam.x / 64) - 2, by = Math.round(this.cam.y / 64) - 2, x0 = clamp(bx, 0, Math.max(0, C - 4)), y0 = clamp(by, 0, Math.max(0, C - 4)), w = this.win; const moved = w[0] !== x0 * 64 || w[1] !== y0 * 64 || !w[2]; w[0] = x0 * 64; w[1] = y0 * 64; w[2] = Math.min(W.wm, x0 * 64 + 256); w[3] = Math.min(W.hm, y0 * 64 + 256); if (!moved && !this.pend) return;
    this.pend = false; const L = []; for (let Y = y0; Y < Math.min(C, y0 + 4); Y++) for (let X = x0; X < Math.min(C, x0 + 4); X++) { const k = Y * C + X, s = (Y & 3) * 4 + (X & 3), c = this.cells[s]; if (c && c.key === k && c.full) continue; if (!W.slots.has(k)) { this.pend = true; if (!c || c.key !== k) { this.cells[s] = { key: k, full: false }; this.blank(X, Y); } continue; } L.push([Math.hypot(X * 64 + 32 - this.cam.x, Y * 64 + 32 - this.cam.y), X, Y, k, s]); }
    L.sort((a, b) => a[0] - b[0]); for (const [, X, Y, k, s] of L) { if (budget-- <= 0) { this.pend = true; break; } this.cells[s] = { key: k, full: true }; this.chunkUp(X, Y); this.floor(X, Y, k); this.nUp = (this.nUp || 0) + 1;
      // luz del trozo y de la franja de los vecinos a la que puede dar sombra
      for (let q = 0; q < 4; q++) W.bakeDirty.push([X * 64, Y * 64 + q * 16, X * 64 + 64, Y * 64 + q * 16 + 16]); W.bakeDirty.push([X * 64 - 14, Y * 64 - 14, X * 64 + 78, Y * 64], [X * 64 - 14, Y * 64 + 64, X * 64 + 78, Y * 64 + 78], [X * 64 - 14, Y * 64, X * 64, Y * 64 + 64], [X * 64 + 64, Y * 64, X * 64 + 78, Y * 64 + 64]); }
  }
  // La ventana de texturas son 256 m alrededor de la cámara: mirando lejos, el operador queda fuera y la niebla no sabría qué tapa a su lado. Ese
  // tramo, desde sus ojos hasta entrar en la ventana, se recorre aquí, solo hacia la ventana y solo si se ha movido o cada poco
  nearFog(eye, t) {
    const w = this.win, u = this.polarShader.uniforms, W = this.g.world, m = 1; if (!this.big || eye.all || (eye.x > w[0] + m && eye.x < w[2] - m && eye.y > w[1] + m && eye.y < w[3] - m)) { u.uNearOn = 0; this.nf = null; return; }
    u.uNearOn = 1; const N = this.nf; if (N && t - N.t < 0.25 && t >= N.t && Math.abs(N.x - eye.x) + Math.abs(N.y - eye.y) < 0.06 && Math.abs(N.z - eye.z) < 0.03 && N.w === w[0] + w[1] * 9999) return; this.nf = { t, x: eye.x, y: eye.y, z: eye.z, w: w[0] + w[1] * 9999 }; const A = this.nearA.fill(255), z = eye.z;
    for (let k = 0; k < 1024; k++) { const a = (k + 0.5) / 1024 * 6.2831853, c = Math.cos(a), s = Math.sin(a), tx0 = c > 0 ? (w[0] - eye.x) / c : c < 0 ? (w[2] - eye.x) / c : -1e9, tx1 = c > 0 ? (w[2] - eye.x) / c : (w[0] - eye.x) / c, ty0 = s > 0 ? (w[1] - eye.y) / s : s < 0 ? (w[3] - eye.y) / s : -1e9, ty1 = s > 0 ? (w[3] - eye.y) / s : (w[1] - eye.y) / s, tin = Math.max(tx0, ty0), out = Math.min(tx1, ty1); if (tin >= out || out < 0 || tin > eye.r) continue;
      let last = -2; for (let d = 0.14; d < tin; d += 0.12) { const i = W.idx(eye.x + c * d, eye.y + s * d); if (i === last) continue; last = i; if (i >= 0 && W.opaqueSeg(i, z, z)) { const v = Math.round(d / 512 * 65535); A[k * 4] = v >> 8; A[k * 4 + 1] = v & 255; break; } } }
    this.texNear.baseTexture.update();
  }
  drop(key) { if (!this.cells) return; for (const c of this.cells) if (c && c.key === key) { c.full = false; this.pend = true; } } // se recargará desde el mundo cuando vuelva
  sub(bt, x, y, w, h, data) { const R = this.R, gl = R.gl; R.texture.bind(bt, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data); }
  buf(n) { if (!this.stage || this.stage[0].length < n) this.stage = [new Uint8Array(n), new Uint8Array(n)]; return this.stage; }
  chunkUp(X, Y) { const W = this.g.world, [H, M] = this.buf(512 * 512 * 4), i0 = W.at(X * 512, Y * 512); W.texels(i0, 512 * 512, H, M); this.sub(this.texHgt.baseTexture, (X & 3) * 512, (Y & 3) * 512, 512, 512, H); this.sub(this.texMat.baseTexture, (X & 3) * 512, (Y & 3) * 512, 512, 512, M); }
  blank(X, Y) { const [H] = this.buf(512 * 512 * 4); H.fill(0, 0, 512 * 512 * 4); for (const t of [this.texHgt, this.texMat]) this.sub(t.baseTexture, (X & 3) * 512, (Y & 3) * 512, 512, 512, H); }
  // cambio local (puerta, cristal, objeto roto)
  patch(r) { const W = this.g.world, x0 = Math.floor(r[0] * 8) - 1, y0 = Math.floor(r[1] * 8) - 1, x1 = Math.ceil(r[2] * 8) + 1, y1 = Math.ceil(r[3] * 8) + 1; for (let Y = y0 >> 9; Y <= (y1 - 1) >> 9; Y++) for (let X = x0 >> 9; X <= (x1 - 1) >> 9; X++) { const c = this.cells[(Y & 3) * 4 + (X & 3)]; if (!c || !c.full || c.key !== Y * W.C + X) continue; const a = Math.max(x0, X * 512), b = Math.min(x1, X * 512 + 512), d = Math.max(y0, Y * 512), e = Math.min(y1, Y * 512 + 512), w = b - a, h = e - d, [H, M] = this.buf(w * h * 4); if (W.at(a, d) < 0) continue; for (let y = 0; y < h; y++) { const i = W.at(a, d + y); for (let x = 0; x < w; x++) W.texel(i + x, H, M, (y * w + x) * 4); } this.sub(this.texHgt.baseTexture, a & 2047, d & 2047, w, h, H); this.sub(this.texMat.baseTexture, a & 2047, d & 2047, w, h, M); } }
  // suelo de un trozo recién puesto: se borra lo que hubiera en su casilla y se vuelven a pintar sus marcas
  floor(X, Y, key) { const g = (this._er = this._er || new PX.Graphics()); g.clear(); g.beginFill(0xffffff, 1); g.drawRect(0, 0, 64, 64); g.endFill(); g.blendMode = PX.BLEND_MODES.ERASE; const p = this.decalPPM; this.R.render(g, { renderTexture: this.rtDecal, clear: false, transform: new PX.Matrix(p, 0, 0, p, (X & 3) * 64 * p, (Y & 3) * 64 * p) }); const L = this.marks.get(key); if (!L) return; L.base && L.base(); if (L.dec.length) this.g.fx.paint(L.dec); }
  setBase(key, f) { const L = this.marks.get(key); if (L) L.base = f; else this.marks.set(key, { base: f, dec: [] }); }
  // manchas, agujeros y sangre: se guardan las últimas 300 de cada trozo para reponerlas al volver
  remember(d) { if (!this.big) return; const k = this.g.world.keyAt(d.x, d.y); let L = this.marks.get(k); if (!L) this.marks.set(k, (L = { base: null, dec: [] })); L.dec.push(d); if (L.dec.length > 300) L.dec.shift(); }
  // ------------------------------------------------ fotograma
  // sube solo los rectángulos cambiados (una puerta son ~3 KB, no los 13 MB de las dos texturas). Si la textura aún no
  // está en la GPU, o el navegador solo tiene WebGL 1, se sube entera
  upload(bt, data, rects) {
    const R = this.R, gl = R.gl, W = this.g.world, T = bt._glTextures[R.CONTEXT_UID]; this.up = this.up || { bytes: 0, enteras: 0 };
    if (!T || T.dirtyId !== bt.dirtyId || R.context.webGLVersion !== 2 || rects.length > 64) { bt.update(); this.up.enteras++; this.up.bytes += data.length; return; }
    R.texture.bind(bt, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W.gw);
    for (const r of rects) { const x0 = clamp(Math.floor(r[0] * 8) - 1, 0, W.gw), y0 = clamp(Math.floor(r[1] * 8) - 1, 0, W.gh), x1 = clamp(Math.ceil(r[2] * 8) + 1, 0, W.gw), y1 = clamp(Math.ceil(r[3] * 8) + 1, 0, W.gh); if (x1 <= x0 || y1 <= y0) continue;
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0); gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0, y1 - y0, gl.RGBA, gl.UNSIGNED_BYTE, data); this.up.bytes += (x1 - x0) * (y1 - y0) * 4; }
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
  }
  // sprites fijos (objetos, copas, sombras): solo se dibujan los que tocan la pantalla. r: alcance del dibujo desde su centro
  addStatic(s, x, y, r, key) { (this.statics || (this.statics = [])).push({ s, x, y, r, key }); }
  cull(x0, y0, x1, y1) {
    // los trozos de mapa que no tocan la pantalla se saltan enteros, con todo lo que llevan dentro
    if (this.g.scenery && this.g.scenery.chunks) this.g.scenery.show(x0, y0, x1, y1);
    const c = this._cull; if (c && Math.abs(c[0] - x0) < 1 && Math.abs(c[1] - y0) < 1 && Math.abs(c[2] - x1) < 1 && Math.abs(c[3] - y1) < 1 && this._culN === (this.statics || []).length) return; this._cull = [x0, y0, x1, y1]; this._culN = (this.statics || []).length;
    let n = 0; for (const q of this.statics || []) { const v = q.x + q.r > x0 - 1.5 && q.x - q.r < x1 + 1.5 && q.y + q.r > y0 - 1.5 && q.y - q.r < y1 + 1.5; q.s.renderable = v; if (v) n++; } this.nDrawn = n;
  }
  syncWorld() {
    const W = this.g.world; if (this.big) { this.slide(1); if (W.dirty) { for (const r of W.dirty) this.patch(r); W.dirty = null; } }
    if (W.dirty) { this.upload(this.texHgt.baseTexture, W.texHgt, W.dirty); this.upload(this.texMat.baseTexture, W.texMat, W.dirty); W.dirty = null; }
    if (!W.bakeDirty.length && this.soft && this.soft.length) for (let k = 0; k < 2 && this.soft.length; k++) this.bakeRegion(...this.soft.pop());
    if (W.bakeDirty.length) {
      let n = 0; const m = this.big && W.bakeDirty.length < 24 ? 1 : 2; while (W.bakeDirty.length && n < m) { const r = W.bakeDirty.shift(); this.bakeRegion(r[0], r[1], r[2], r[3]); n++; }
    }
    const A = this.bldArr; for (let b = 1; b < W.bld.length && b < 256; b++) { const B = W.bld[b]; if (!B) continue; A[b * 4] = Math.round(clamp(B.alpha, 0, 1) * 255); A[b * 4 + 1] = B.roof; A[b * 4 + 2] = B.tint; A[b * 4 + 3] = 255; }
    this.texBld.baseTexture.update();
  }
  pickLights(list, cx, cy, viewR) {
    const sel = [];
    for (const L of list) {
      if (L.off || isLamp(L)) continue; /* las farolas van horneadas */ const d = Math.hypot(L.x - cx, L.y - cy); if (d > viewR + L.r) continue;
      L._s = (L.prio || 0) * 100 + L.int * L.r / (1 + d * 0.05) * (L.beam ? 4 : 1); sel.push(L);
    }
    sel.sort((a, b) => b._s - a._s); return sel.slice(0, 16);
  }
  frame(st) {
    const g = this.g, R = this.R, cam = this.cam, t = st.time;
    const ppm = (this.sw / SPAN) * cam.zoom, ppmA = ppm * this.rs;
    const vw = this.sw / ppm, vh = this.sh / ppm;
    const sx = cam.shake > 0 ? (noise1(t * 37, 1) * cam.shake) : 0, sy = cam.shake > 0 ? (noise1(t * 41, 2) * cam.shake) : 0;
    const x0 = cam.x - vw / 2 + sx + cam.kx, y0 = cam.y - vh / 2 + sy + cam.ky;
    this.view0 = { x0, y0, vw, vh, ppm }; this.cull(x0, y0, x0 + vw, y0 + vh);
    for (const L of [this.low, this.act, this.high, this.fx]) { L.scale.set(ppmA); L.position.set(-x0 * ppmA, -y0 * ppmA); } { const p = ppmA * this.shK; this.lowShadow.scale.set(p); this.lowShadow.position.set(-x0 * p, -y0 * p); }
    this.lamps.update(this.view0, g.night); this.syncWorld(); this.actorShadow.visible = this.actorShadow.children.some((c) => c.visible && c.renderable);
    R.render(this.low, { renderTexture: this.rtLow, clear: true }); R.render(this.act, { renderTexture: this.rtAct, clear: true, blit: true }); R.render(this.lowShadow, { renderTexture: this.rtShd, clear: true });
    // de noche las sombras son difusas; la de una farola va encima, con su propio borde
    const dark = this.compShader.uniforms.uNight > 0.5; let shd = this.rtShd; if (dark) { shd = this.rtShN; this.shBlur.blur = Math.max(1, 0.055 * ppmA * this.shK); R.render(this.shSprite, { renderTexture: shd, clear: true }); this.lampShadow.scale.copyFrom(this.lowShadow.scale); this.lampShadow.position.copyFrom(this.lowShadow.position); if (this.lamps.list.length) R.render(this.lampShadow, { renderTexture: shd, clear: false }); }
    R.render(this.high, { renderTexture: this.rtHigh, clear: true });
    R.render(this.fx, { renderTexture: this.rtFx, clear: true }); if (this.volOn) { const p = ppmA * this.volR; this.vol.scale.set(p); this.vol.position.set(-x0 * p, -y0 * p); R.render(this.vol, { renderTexture: this.rtVol, clear: true }); }
    // luces
    const lights = this.pickLights(st.lights, cam.x, cam.y, Math.hypot(vw, vh) / 2 + 2);
    const u = this.compShader.uniforms, LP = u.uLP, LC = u.uLC, LD = u.uLD, org = this.polarShader.uniforms.uOrg;
    LP.fill(0); LC.fill(0); LD.fill(0); org.fill(0);
    const eye = st.eye; org[0] = eye.x; org[1] = eye.y; org[2] = eye.z; org[3] = eye.r;
    lights.forEach((L, i) => {
      const fl = L.fire ? 0.72 + 0.28 * noise1(t * 9 + i * 7, 3) * noise1(t * 3.1 + i, 4) * 1.4 : 1;
      LP.set([L.x, L.y, L.z, L.r], i * 4); LC.set([L.color[0], L.color[1], L.color[2], L.int * fl * (L.mul ?? 1) * (L.beam ? -1 : 1)], i * 4);
      if (L.spot) LD.set([L.spot[0], L.spot[1], L.spot[2] ?? 0.95, L.spot[3] ?? 0.8], i * 4);
      org.set([L.x, L.y, L.z, L.r], (i + 1) * 4);
    });
    u.uNL = lights.length; u.uFl.fill(0); (st.flares || []).slice(0, 3).forEach((q, i) => u.uFl.set(q, i * 4)); u.uNV.set(st.nv || [0, 1, 0, 1]);
    { const pu = this.polarShader.uniforms, q = (l) => Math.hypot(l.hx - eye.x, l.hy - eye.y); let L = (g.doors ? g.doors.leaves() : []).concat(g.vehicles && g.vehicles.list.length ? [...g.vehicles.blinds(), ...(eye.all ? [] : g.vehicles.bulks(eye, g.viewer || g.player.a))] : []).filter((l) => q(l) < Math.max(70, eye.r)); if (L.length > 32) L = L.sort((a, b) => Math.min(q(a), Math.hypot(a.hx - cam.x, a.hy - cam.y)) - Math.min(q(b), Math.hypot(b.hx - cam.x, b.hy - cam.y))).slice(0, 32); this.nearFog(eye, t); L.forEach((l, i) => { pu.uLeaf.set([l.hx, l.hy, l.ex, l.ey], i * 4); pu.uLeafH[i] = l.h; }); pu.uNLf = L.length; const M = lights.some((l) => l.z < 2) ? g.actors.filter((a) => !a.asleep && !a.gone && !(a.ride && a.ride.hide) && !a.veh && a.alive && !a.lying && Math.hypot(a.x - cam.x, a.y - cam.y) < 34).slice(0, 24) : []; M.forEach((a, i) => pu.uMen.set([a._dx ?? a.x, a._dy ?? a.y, 0.2, a.crouch ? 1.2 : 1.75], i * 4)); pu.uNMen = M.length; }
    R.render(this.polarMesh, { renderTexture: this.rtPolar, clear: true });
    // composición
    u.uLow = this.rtLow; u.uAct = this.rtAct; u.uShd = shd; { const s = g.sunShadow || [0.5, -0.2], m = Math.hypot(s[0], s[1]) || 1, q = Math.min(1, 1.9 / m); u.uSd = [s[0] * q, s[1] * q]; land.w = g.world; } u.uLampK = this.lamps.on * (g.case ? (g.env.dark ?? (g.night ? 1 : 0)) > 0.5 ? 0.98 : 0.4 : 0.62) * (1 - 0.74 * ((st.nv && st.nv[0]) || 0)); /* el visor corta la luz fuerte */ u.uHigh = this.rtHigh; u.uFx = this.rtFx; u.uVolK = this.volOn ? 1 : 0; if (this.volOn) u.uVol = this.rtVol; if (g.case) { const dk = g.env.dark ?? (g.night ? 1 : 0); u.uOp = this.lamps.cut ? 0.008 + 0.05 * (1 - dk) : dk > 0.5 ? 0.056 : 0.1; if (g.peek) { u.uOp *= 1.7; u.uExpo *= 1.55; } } else u.uOp = 0;
    u.uCam = [x0, y0, vw, vh]; u.uRes = [this.iw, this.ih]; u.uT = t; u.uEye = [eye.x, eye.y, eye.z, eye.r]; u.uAll = eye.all ? 1 : 0; u.uFlo = this.flo || [0, 0, 0, 0]; { const me = g.player && g.player.a, on = me && me.ride && g.fly && !g.fly.scene ? 1 : 0; this.farK = (this.farK || 0) + (on - (this.farK || 0)) * 0.05; if (on && !this.farOn) this.farK = 1; this.farOn = on; u.uFar = this.farK; } { const S = g.storm && g.storm.S; if (S) { const c = Math.cos(S.dir), s = Math.sin(S.dir); u.uSt = [c, s, g.storm.front() + S.x * c + S.y * s, S.k]; u.uStL = S.L; } else u.uSt = [0, 0, 0, 0]; } u.uDust = Math.max(g.dust || 0, g.fly && !g.fly.scene ? g.fly.dust * 0.42 : 0);
    R.render(this.compMesh, { renderTexture: this.rtLit, clear: false });
    // bloom
    this.brightShader.uniforms.uSrc = this.rtLit; R.render(this.brightMesh, { renderTexture: this.rtB1, clear: false });
    R.render(this.bloomSprite, { renderTexture: this.rtB2, clear: true });
    // post
    const p = this.postShader.uniforms; p.uLit = this.rtLit; p.uBloom = this.rtB2; p.uRes = [this.sw, this.sh]; p.uT = t;
    p.uFX = st.post.fx; p.uFX2 = st.post.fx2; p.uGrain = st.post.grain ?? 0.028; p.uNV = st.nv ? st.nv[0] : 0; if (st.nvg && st.nvg !== this.nvg) { this.nvg = st.nvg; p.uNVC.set(st.nvg.c.flat()); p.uNVN = [st.nvg.n, st.nvg.v]; }
    { const h = st.haze; p.uHzK = h ? h[4] : 0; if (h) { p.uHz = [(h[0] - x0) / vw, (h[1] - y0) / vh, (h[2] - x0) / vw, (h[3] - y0) / vh]; p.uHzR = 0.13 * ppm; } }
    R.render(this.postStage, { clear: true });
  }
  // se acabó la partida: se suelta lo de este mapa y se conservan el contexto, los efectos y los dibujos de personajes, armas y objetos
  free() {
    const gone = new Set(); for (const k of ['rtLight', 'rtDecal', 'rtPolar', 'rtLamp', 'rtLow', 'rtAct', 'rtShd', 'rtShN', 'rtHigh', 'rtFx', 'rtLit', 'rtB1', 'rtB2', 'texHgt', 'texMat', 'texBld', 'texNear']) if (this[k] && !gone.has(this[k])) { gone.add(this[k]); this[k].destroy(true); }
    for (const k of ['low', 'act', 'lowShadow', 'high', 'fx', 'lampShadow', 'polarMesh', 'compMesh', 'brightMesh', 'postStage', 'bloomSprite', 'shSprite', '_er']) { const c = this[k]; if (c && c.destroy && !c.destroyed) c.destroy({ children: true }); } this.statics = null; land.w = null; this.g = null;
  }
  // conversiones pantalla ↔ mundo (píxeles CSS)
  toWorld(px, py) { const v = this.view0; if (!v) return [0, 0]; return [v.x0 + px / v.ppm, v.y0 + py / v.ppm]; }
  toScreen(wx, wy) { const v = this.view0; if (!v) return [0, 0]; return [(wx - v.x0) * v.ppm, (wy - v.y0) * v.ppm]; }
  adaptive(dtMs) {
    this.frameMs = lerp(this.frameMs, dtMs, 0.05); this.timed();
    this._adT = (this._adT || 0) + dtMs; if (this._adT < 2500) return; this._adT = 0; const P = this.pace; if (P.idle) return; P.res = this.adapt; const q = P.review(), old = this.adapt;
    if (this.frameMs > Math.max(24, P.period * 1.35)) this.adapt = Math.max(0.55, old - 0.12); // no llega
    else if (q < 0) this.adapt = Math.max(Math.min(old, 0.7), old - 0.1); // llega, pero sin dejar nada libre
    else if (q > 0 || (!P.gpu && this.frameMs < 13)) this.adapt = Math.min(1, old + 0.08);
    if (this.adapt !== old) this.resize();
  }
  // cuánto tarda la gráfica en un fotograma, medido por ella misma en uno de cada ocho. Sin la extensión no se sabe, y manda solo frameMs
  timing() { const gl = this.R.gl, x = this.tx === undefined ? (this.tx = gl.getExtension('EXT_disjoint_timer_query_webgl2')) : this.tx; if (!x || this.tq || (this.tn = (this.tn || 0) + 1) % 8) return null; const q = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, q); return () => { gl.endQuery(x.TIME_ELAPSED_EXT); this.tq = q; }; }
  timed() { const gl = this.R.gl, q = this.tq; if (!q || !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return; const bad = gl.getParameter(this.tx.GPU_DISJOINT_EXT), ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); this.tq = null; if (!bad && ms > 0 && ms < 500) this.pace.cost(ms); }
}
