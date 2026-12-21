// Pipeline de render sobre PixiJS/WebGL2. Pasadas por fotograma:
// capas de sprites (baja / alta / emisiva) → mapas de sombra polares (ojos + luces)
// → composición con materiales e iluminación → brillo → desenfoque → post-proceso.
import { VS, BAKE_VS, BAKE_FS, POLAR_FS, COMP_FS, BRIGHT_FS, POST_FS } from './shaders.js';
import { clamp, lerp, noise1 } from '../core/util.js';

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

export class Renderer {
  constructor(game, quality = 'alta') {
    this.g = game; const W = game.world;
    this.app = new PX.Application({ width: innerWidth, height: innerHeight, antialias: false, autoDensity: true, resolution: 1, backgroundColor: 0x000000, powerPreference: 'high-performance', autoStart: false, hello: false });
    this.app.ticker.stop();
    this.R = this.app.renderer; this.view = this.app.view;
    document.getElementById('stage').appendChild(this.view);
    // capas de sprites en metros
    this.low = new PX.Container(); this.high = new PX.Container(); this.fx = new PX.Container();
    this.lowProps = new PX.Container(); this.lowShadow = new PX.Container(); this.lowActors = new PX.Container(); this.lowPart = new PX.Container(); this.lowTop = new PX.Container();
    this.lowActors.sortableChildren = true;
    this.low.addChild(this.lowProps, this.lowShadow, this.lowActors, this.lowPart, this.lowTop);
    this.highStatic = new PX.Container(); this.highPart = new PX.Container(); this.high.addChild(this.highStatic, this.highPart);
    this.fxPart = new PX.Container(); this.tracers = new PX.Graphics(); this.fx.addChild(this.tracers, this.fxPart);
    // texturas del mundo
    this.texHgt = dataTex(W.texHgt, W.gw, W.gh); this.texMat = dataTex(W.texMat, W.gw, W.gh);
    this.bldArr = new Uint8Array(256 * 4); this.texBld = dataTex(this.bldArr, 256, 1);
    this.bs = (QUALITY[quality] || QUALITY.alta).bs; this.rtLight = rt(W.gw * this.bs, W.gh * this.bs, true);
    this.decalPPM = Math.min(24, Math.floor(4096 / Math.max(W.wm, W.hm))); this.rtDecal = rt(W.wm * this.decalPPM, W.hm * this.decalPPM, true);
    this.polarRows = 17; this.rtPolar = rt(1024, this.polarRows, false);
    const common = { uHgt: this.texHgt, uGS: [W.gw, W.gh] };
    this.bakeShader = PX.Shader.from(BAKE_VS, BAKE_FS, Object.assign({ uSun: [0, 0, 1], uQ: 2 }, common));
    this.polarShader = PX.Shader.from(VS, POLAR_FS, Object.assign({ uOrg: new Float32Array(24 * 4), uRows: this.polarRows, uAng: 1024 }, common));
    this.polarMesh = quad(1024, this.polarRows, this.polarShader);
    this.compShader = PX.Shader.from(VS, COMP_FS, Object.assign({
      uMat: this.texMat, uBld: this.texBld, uLight: this.rtLight, uDecal: this.rtDecal, uPolar: this.rtPolar,
      uLow: PX.Texture.EMPTY, uHigh: PX.Texture.EMPTY, uFx: PX.Texture.EMPTY,
      uCam: [0, 0, 1, 1], uRes: [1, 1], uT: 0, uSun: [0, 0, 1], uSunC: [1, 1, 1], uSkyC: [0.3, 0.4, 0.6], uBnc: [0.3, 0.25, 0.2], uCloud: 0, uExpo: 1, uFogDark: 0.3, uNight: 0,
      uEye: [0, 0, 1.55, 60], uNL: 0, uLP: new Float32Array(64), uLC: new Float32Array(64), uLD: new Float32Array(64), uQ: 2,
    }, common));
    this.brightShader = PX.Shader.from(VS, BRIGHT_FS, { uSrc: PX.Texture.EMPTY, uTh: 0.8 });
    this.postShader = PX.Shader.from(VS, POST_FS, { uLit: PX.Texture.EMPTY, uBloom: PX.Texture.EMPTY, uFX: [0, 0, 0, 0], uFX2: [0, 0, 0, 0], uRes: [1, 1], uT: 0, uNight: 0, uGrain: 0.03 });
    this.blur = new PX.BlurFilter(10, 4); this.blur.padding = 0;
    this.cam = { x: 50, y: 40, zoom: 1, shake: 0, kx: 0, ky: 0 };
    this.bldRoofHidden = []; this.frameMs = 16; this.adapt = 1;
    this.setQuality(quality);
    addEventListener('resize', () => this.resize());
  }
  setQuality(q) { this.q = QUALITY[q] || QUALITY.alta; this.qName = q; this.compShader.uniforms.uQ = this.q.bake; this.resize(); }
  resize() {
    const sw = innerWidth, sh = innerHeight; this.R.resize(sw, sh); this.sw = sw; this.sh = sh;
    let rs = this.q.rs * this.adapt; if (sw * rs > this.q.max) rs = this.q.max / sw;
    this.rs = rs; const iw = Math.round(sw * rs), ih = Math.round(sh * rs); this.iw = iw; this.ih = ih;
    for (const k of ['rtLow', 'rtHigh', 'rtFx', 'rtLit', 'rtB1', 'rtB2']) if (this[k]) this[k].destroy(true);
    this.rtLow = rt(iw, ih); this.rtHigh = rt(iw, ih); this.rtFx = rt(iw, ih); this.rtLit = rt(iw, ih);
    const bw = Math.max(64, Math.round(iw * this.q.bloom)), bh = Math.max(64, Math.round(ih * this.q.bloom));
    this.rtB1 = rt(bw, bh); this.rtB2 = rt(bw, bh);
    this.compMesh = quad(iw, ih, this.compShader); this.brightMesh = quad(bw, bh, this.brightShader); this.postMesh = quad(sw, sh, this.postShader);
    this.bloomSprite = new PX.Sprite(this.rtB1); this.bloomSprite.filters = [this.blur]; this.blur.resolution = 1;
    this.postStage = new PX.Container(); this.postStage.addChild(this.postMesh);
  }
  // ------------------------------------------------ iluminación del escenario
  setEnvironment(env) {
    this.env = env; const u = this.compShader.uniforms;
    u.uSun = env.sun; u.uSunC = env.sunC; u.uSkyC = env.sky; u.uBnc = env.bounce; u.uCloud = env.cloud; u.uExpo = env.expo; u.uFogDark = env.fog; u.uNight = env.night ? 1 : 0;
    this.postShader.uniforms.uNight = env.night ? 1 : 0;
    this.bakeShader.uniforms.uSun = env.sun;
  }
  bakeRegion(x0, y0, x1, y1) {
    const W = this.g.world;
    x0 = clamp(Math.floor(x0 * 8), 0, W.gw); x1 = clamp(Math.ceil(x1 * 8), 0, W.gw); y0 = clamp(Math.floor(y0 * 8), 0, W.gh); y1 = clamp(Math.ceil(y1 * 8), 0, W.gh);
    if (x1 <= x0 || y1 <= y0) return;
    const bs = this.bs, m = quad((x1 - x0) * bs, (y1 - y0) * bs, this.bakeShader, [x0 / 8, y0 / 8, x1 / 8, y0 / 8, x1 / 8, y1 / 8, x0 / 8, y1 / 8]);
    m.position.set(x0 * bs, y0 * bs);
    this.R.render(m, { renderTexture: this.rtLight, clear: false });
    m.geometry.destroy(); m.destroy();
  }
  bakeAll(q) {
    const W = this.g.world; this.bakeShader.uniforms.uQ = q ?? this.q.bake;
    // por franjas para no bloquear la GPU de golpe
    const strips = 24 * this.bs;
    for (let s = 0; s < strips; s++) this.bakeRegion(0, (W.hm * s) / strips, W.wm, (W.hm * (s + 1)) / strips);
    this.bakeShader.uniforms.uQ = this.q.bake;
  }
  stampDecal(obj) { this.R.render(obj, { renderTexture: this.rtDecal, clear: false, transform: new PX.Matrix(this.decalPPM, 0, 0, this.decalPPM, 0, 0) }); }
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
  addStatic(s, x, y, r) { (this.statics || (this.statics = [])).push({ s, x, y, r }); }
  cull(x0, y0, x1, y1) {
    const c = this._cull; if (c && Math.abs(c[0] - x0) < 1 && Math.abs(c[1] - y0) < 1 && Math.abs(c[2] - x1) < 1 && Math.abs(c[3] - y1) < 1 && this._culN === (this.statics || []).length) return; this._cull = [x0, y0, x1, y1]; this._culN = (this.statics || []).length;
    let n = 0; for (const q of this.statics || []) { const v = q.x + q.r > x0 - 1.5 && q.x - q.r < x1 + 1.5 && q.y + q.r > y0 - 1.5 && q.y - q.r < y1 + 1.5; q.s.renderable = v; if (v) n++; } this.nDrawn = n;
  }
  syncWorld() {
    const W = this.g.world;
    if (W.dirty) { this.upload(this.texHgt.baseTexture, W.texHgt, W.dirty); this.upload(this.texMat.baseTexture, W.texMat, W.dirty); W.dirty = null; }
    if (W.bakeDirty.length) {
      let n = 0; while (W.bakeDirty.length && n < 2) { const r = W.bakeDirty.shift(); this.bakeRegion(r[0], r[1], r[2], r[3]); n++; }
    }
    const A = this.bldArr; for (let b = 1; b < W.bld.length && b < 256; b++) { const B = W.bld[b]; A[b * 4] = Math.round(clamp(B.alpha, 0, 1) * 255); A[b * 4 + 1] = B.roof; A[b * 4 + 2] = B.tint; A[b * 4 + 3] = 255; }
    this.texBld.baseTexture.update();
  }
  pickLights(list, cx, cy, viewR) {
    const sel = [];
    for (const L of list) {
      if (L.off) continue; const d = Math.hypot(L.x - cx, L.y - cy); if (d > viewR + L.r) continue;
      L._s = (L.prio || 0) * 100 + L.int * L.r / (1 + d * 0.05); sel.push(L);
    }
    sel.sort((a, b) => b._s - a._s); return sel.slice(0, 16);
  }
  frame(st) {
    const g = this.g, R = this.R, cam = this.cam, t = st.time;
    const ppm = (this.sw / 27) * cam.zoom, ppmA = ppm * this.rs;
    const vw = this.sw / ppm, vh = this.sh / ppm;
    const sx = cam.shake > 0 ? (noise1(t * 37, 1) * cam.shake) : 0, sy = cam.shake > 0 ? (noise1(t * 41, 2) * cam.shake) : 0;
    const x0 = cam.x - vw / 2 + sx + cam.kx, y0 = cam.y - vh / 2 + sy + cam.ky;
    this.view0 = { x0, y0, vw, vh, ppm }; this.cull(x0, y0, x0 + vw, y0 + vh);
    for (const L of [this.low, this.high, this.fx]) { L.scale.set(ppmA); L.position.set(-x0 * ppmA, -y0 * ppmA); }
    this.syncWorld();
    R.render(this.low, { renderTexture: this.rtLow, clear: true });
    R.render(this.high, { renderTexture: this.rtHigh, clear: true });
    R.render(this.fx, { renderTexture: this.rtFx, clear: true });
    // luces
    const lights = this.pickLights(st.lights, cam.x, cam.y, Math.hypot(vw, vh) / 2 + 2);
    const u = this.compShader.uniforms, LP = u.uLP, LC = u.uLC, LD = u.uLD, org = this.polarShader.uniforms.uOrg;
    LP.fill(0); LC.fill(0); LD.fill(0); org.fill(0);
    const eye = st.eye; org[0] = eye.x; org[1] = eye.y; org[2] = eye.z; org[3] = eye.r;
    lights.forEach((L, i) => {
      const fl = L.fire ? 0.72 + 0.28 * noise1(t * 9 + i * 7, 3) * noise1(t * 3.1 + i, 4) * 1.4 : 1;
      LP.set([L.x, L.y, L.z, L.r], i * 4); LC.set([L.color[0], L.color[1], L.color[2], L.int * fl * (L.mul ?? 1)], i * 4);
      if (L.spot) LD.set([L.spot[0], L.spot[1], L.spot[2] ?? 0.95, L.spot[3] ?? 0.8], i * 4);
      org.set([L.x, L.y, L.z, L.r], (i + 1) * 4);
    });
    u.uNL = lights.length;
    R.render(this.polarMesh, { renderTexture: this.rtPolar, clear: true });
    // composición
    u.uLow = this.rtLow; u.uHigh = this.rtHigh; u.uFx = this.rtFx;
    u.uCam = [x0, y0, vw, vh]; u.uRes = [this.iw, this.ih]; u.uT = t; u.uEye = [eye.x, eye.y, eye.z, eye.r];
    R.render(this.compMesh, { renderTexture: this.rtLit, clear: false });
    // bloom
    this.brightShader.uniforms.uSrc = this.rtLit; R.render(this.brightMesh, { renderTexture: this.rtB1, clear: false });
    R.render(this.bloomSprite, { renderTexture: this.rtB2, clear: true });
    // post
    const p = this.postShader.uniforms; p.uLit = this.rtLit; p.uBloom = this.rtB2; p.uRes = [this.sw, this.sh]; p.uT = t;
    p.uFX = st.post.fx; p.uFX2 = st.post.fx2; p.uGrain = st.post.grain ?? 0.028;
    R.render(this.postStage, { clear: true });
  }
  // conversiones pantalla ↔ mundo (píxeles CSS)
  toWorld(px, py) { const v = this.view0; if (!v) return [0, 0]; return [v.x0 + px / v.ppm, v.y0 + py / v.ppm]; }
  toScreen(wx, wy) { const v = this.view0; if (!v) return [0, 0]; return [(wx - v.x0) * v.ppm, (wy - v.y0) * v.ppm]; }
  adaptive(dtMs) {
    this.frameMs = lerp(this.frameMs, dtMs, 0.05);
    this._adT = (this._adT || 0) + dtMs;
    if (this._adT > 2500) { this._adT = 0;
      if (this.frameMs > 24 && this.adapt > 0.55) { this.adapt = Math.max(0.55, this.adapt - 0.12); this.resize(); }
      else if (this.frameMs < 13 && this.adapt < 1) { this.adapt = Math.min(1, this.adapt + 0.08); this.resize(); } }
  }
}
