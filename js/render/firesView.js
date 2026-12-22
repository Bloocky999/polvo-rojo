// Dibujo de lo que lleva sim/fires.js y sim/mines.js: los morteros con su caja, las granadas en el aire, el humo que tapa, las bengalas,
// las minas del camino y los restos del dron. Solo lee la simulación.
import { clamp, rnd } from '../core/util.js';
import { drawShell } from './rig.js';
const PX = window.PIXI, TAU = Math.PI * 2;
const tex = (draw, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return PX.Texture.from(c); };

// mortero de 60 mm (unidades en cm, con el tubo hacia +x). Se ve en planta: cuanto más levantado, más corto parece el tubo
class TubeView {
  constructor(g, M) {
    const R = g.renderer; this.g = g; this.M = M; this.sh = new PX.Graphics(); this.box = new PX.Graphics(); this.base = new PX.Graphics(); this.gun = new PX.Graphics(); this.root = new PX.Container(); this.root.scale.set(0.01); this.shc = new PX.Container(); this.shc.scale.set(0.01); this.shc.addChild(this.sh); this.root.addChild(this.box, this.base, this.gun); R.lowShadow.addChild(this.shc); R.lowActors.addChild(this.root); this.root.zIndex = 9; this.key = '';
  }
  draw() {
    const M = this.M, b = this.base, x = this.box; b.clear(); x.clear();
    // placa base clavada en el suelo, con la tierra removida alrededor
    b.beginFill(0x3d3222, 0.35).drawEllipse(-24, 0, 27, 25).endFill(); b.beginFill(0x1c1e1a).drawPolygon([-42, -13, -34, -20, -14, -20, -6, -13, -6, 13, -14, 20, -34, 20, -42, 13]).endFill(); b.beginFill(0x4a4f41).drawPolygon([-40, -12, -33, -18, -15, -18, -8, -12, -8, 12, -15, 18, -33, 18, -40, 12]).endFill(); b.lineStyle(1.6, 0x2c2f27); for (const a of [0, 0.79, -0.79, 1.57]) b.moveTo(-24 - Math.cos(a) * 15, -Math.sin(a) * 15).lineTo(-24 + Math.cos(a) * 15, Math.sin(a) * 15); b.lineStyle(0); b.beginFill(0x17190f).drawCircle(-24, 0, 5.4).endFill();
    if (M.dead) { b.beginFill(0x0c0c0b, 0.5).drawEllipse(-10, 4, 46, 34).endFill(); return; }
    // caja de granadas abierta: asoman las que quedan
    const n = Math.min(10, M.left), L = [...Array(M.stock.he).fill('he'), ...Array(M.stock.smk).fill('smk'), ...Array(M.stock.ill).fill('ill')], st = Math.max(1, L.length / Math.max(1, n)); x.beginFill(0x2a2115).drawRoundedRect(-94, -31, 40, 62, 2).endFill().beginFill(0x7b6a45).drawRoundedRect(-92.6, -29.6, 37.2, 59.2, 1.6).endFill().beginFill(0x3a301e).drawRect(-90, -27, 32, 54).endFill(); x.lineStyle(1.2, 0x5b4d30).moveTo(-90, 0).lineTo(-58, 0).lineStyle(0); for (let k = 0; k < n; k++) drawShell(x, -74.5, -24 + k * 5.3, 0, L[Math.floor(k * st)], 1); x.beginFill(0x8a7850).drawRoundedRect(-117, -30, 21, 60, 1.6).endFill().beginFill(0x6d5e3c).drawRect(-114, -26, 15, 52).endFill();
  }
  render() {
    const M = this.M, g = this.g, k = `${M.dead ? 1 : 0}${M.left}`; if (k !== this.key) { this.key = k; this.draw(); } const el = M.dead ? 0.1 : M.el, L = 94 * Math.cos(el), z = 94 * Math.sin(el), q = this.gun, kick = M.kick * 4, sd = g.sunShadow || [0.5, -0.2], c = Math.cos(-M.aim), s = Math.sin(-M.aim);
    this.root.position.set(M.x, M.y); this.root.rotation = M.aim; this.shc.position.set(M.x, M.y); this.shc.rotation = M.aim; const gk = `${el.toFixed(3)}${kick.toFixed(1)}${M.dead}`; if (gk === this.gk) return; this.gk = gk; q.clear(); const X = (t) => -24 - kick + L * t;
    const bx = X(0.66), sp = 26; if (!M.dead) { q.lineStyle({ width: 3.4, color: 0x22241f, cap: 'round' }); for (const e of [-1, 1]) q.moveTo(bx, 0).lineTo(bx + 14, e * sp); q.lineStyle({ width: 2, color: 0x555a4c, cap: 'round' }); for (const e of [-1, 1]) q.moveTo(bx, 0).lineTo(bx + 14, e * sp); q.lineStyle(1.6, 0x34372f).moveTo(bx + 9, -sp * 0.6).lineTo(bx + 9, sp * 0.6).lineStyle(0); for (const e of [-1, 1]) q.beginFill(0x1a1b17).drawCircle(bx + 14, e * sp, 2.6).endFill(); }
    const w = 1 + z * 0.0022; q.beginFill(0x15160f).drawRoundedRect(X(0) - 4, -4.6, L + 8, 9.2, 4).endFill(); q.beginFill(0x474c3e).drawRoundedRect(X(0) - 3, -3.7, L + 6, 7.4, 3.4).endFill(); q.beginFill(0x7d8371, 0.75).drawRoundedRect(X(0), -2.6, L + 1, 1.7, 0.8).endFill(); q.beginFill(0x2b2e26).drawRect(X(0.6), -5.2, 5, 10.4).endFill();
    q.beginFill(0x1b1c18).drawRoundedRect(X(0.56), -12.5, 5.5, 8, 1.2).endFill().beginFill(0x3f7d66).drawRect(X(0.56) + 1.2, -12.2, 3, 1.4).endFill(); // visor
    if (!M.dead) { q.beginFill(0x121310).drawCircle(X(1), 0, 5.6 * w).endFill().beginFill(0x5b6150).drawCircle(X(1), 0, 4.7 * w).endFill().beginFill(0x070807).drawCircle(X(1), 0, 3.4 * w).endFill(); } else q.rotation = 0.5;
    this.sh.clear(); const S = [(sd[0] * c - sd[1] * s) * z, (sd[0] * s + sd[1] * c) * z]; this.sh.lineStyle({ width: 8, color: 0x000000, alpha: 0.34, cap: 'round' }).moveTo(-24, 0).lineTo(X(1) + S[0], S[1]).lineStyle(0).beginFill(0x000000, 0.22).drawRoundedRect(-92, -30, 42, 66, 3).endFill();
  }
  destroy() { this.root.destroy({ children: true }); this.shc.destroy({ children: true }); }
}

export class FiresView {
  constructor(g) {
    this.g = g; this.tubes = new Map(); this.shells = new Map(); this.clouds = new Map(); this.flares = new Map(); this.mines = new Map(); this.wreck = null;
    this.T = {
      // tierra removida: lo único que delata una mina antes de localizarla
      dug: tex((x) => { for (let k = 0; k < 90; k++) { const a = k * 2.4, r = 5 + (k * 7.3) % 25; x.fillStyle = k % 3 ? `rgba(58,44,28,${0.13 + (k % 5) * 0.03})` : 'rgba(178,150,108,.16)'; x.beginPath(); x.ellipse(40 + Math.cos(a) * r, 40 + Math.sin(a) * r, 3 + k % 5, 2 + k % 4, a, 0, TAU); x.fill(); } }, 80, 80),
      mine: tex((x) => { const c = 40; x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(c + 2, c + 2, 29, 0, TAU); x.fill(); const gr = x.createRadialGradient(c - 8, c - 9, 3, c, c, 29); gr.addColorStop(0, '#7b8259'); gr.addColorStop(1, '#474c33'); x.fillStyle = gr; x.beginPath(); x.arc(c, c, 28, 0, TAU); x.fill(); x.strokeStyle = '#2b2e1f'; x.lineWidth = 2; x.stroke(); x.beginPath(); x.arc(c, c, 20, 0, TAU); x.stroke(); x.fillStyle = '#5a6041'; x.beginPath(); x.arc(c, c, 10.5, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#23251a'; x.fillRect(c - 6, c - 1.3, 12, 2.6); for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + 0.2; x.fillStyle = 'rgba(30,32,20,.7)'; x.beginPath(); x.arc(c + Math.cos(a) * 24, c + Math.sin(a) * 24, 1.6, 0, TAU); x.fill(); } }, 80, 80),
      hole: tex((x) => { const gr = x.createRadialGradient(40, 40, 6, 40, 40, 36); gr.addColorStop(0, 'rgba(30,22,14,.75)'); gr.addColorStop(0.6, 'rgba(60,46,30,.45)'); gr.addColorStop(1, 'rgba(120,98,66,0)'); x.fillStyle = gr; x.fillRect(0, 0, 80, 80); }, 80, 80),
    };
  }
  render(dt) { this.doTubes(); this.doShells(); this.doClouds(dt); this.doFlares(); this.doMines(); this.doWreck(); }
  doTubes() { const F = this.g.fires; if (!F) return; for (const [M, v] of this.tubes) if (!F.tubes.includes(M)) { v.destroy(); this.tubes.delete(M); } for (const M of F.tubes) { let v = this.tubes.get(M); if (!v) this.tubes.set(M, (v = new TubeView(this.g, M))); v.render(); } }
  // en el aire solo se la ve al salir y al caer: arriba no es más que un punto
  doShells() {
    const g = this.g, R = g.renderer, sd = g.sunShadow || [0.5, -0.2]; for (const [o, v] of this.shells) if (o.gone) { v.sp.destroy(); v.sh.destroy(); this.shells.delete(o); }
    for (const o of g.fires.shells) { if (o.px === undefined) continue; let v = this.shells.get(o); if (!v) { const q = new PX.Graphics(); drawShell(q, 0, 0, 0, o.sh, 1); v = { sp: q, sh: new PX.Sprite(g.fx.T.soft) }; v.sh.anchor.set(0.5); v.sh.tint = 0; v.sh.scale.set(0.3 / g.fx.T.soft.width); R.highPart.addChild(q); R.lowShadow.addChild(v.sh); this.shells.set(o, v); } const up = o.t < o.T / 2, vz = o.v * Math.sin(o.th) - 9.81 * o.t, vh = o.v * Math.cos(o.th), fs = clamp(vh / Math.hypot(vh, vz), 0.22, 1); v.sp.position.set(o.px, o.py); v.sp.rotation = Math.atan2(o.y - o.y0, o.x - o.x0); v.sp.scale.set(0.011 * fs * (1 + o.z * 0.012), 0.011 * (1 + o.z * 0.012)); v.sp.alpha = clamp(1.2 - o.z / (up ? 45 : 70), 0, 1); v.sp.visible = v.sp.alpha > 0.02; v.sh.position.set(o.px + sd[0] * o.z, o.py + sd[1] * o.z); v.sh.alpha = 0.3 * clamp(1 - o.z / 30, 0, 1); }
  }
  doClouds(dt) {
    const g = this.g, R = g.renderer, P = g.fx.T.puff; for (const [c, v] of this.clouds) if (!g.fires.clouds.includes(c)) { for (const s of v.L) s.sp.destroy(); this.clouds.delete(c); }
    for (const c of g.fires.clouds) { let v = this.clouds.get(c); if (!v) { v = { L: [] }; for (let k = 0; k < 26; k++) { const sp = new PX.Sprite(P[k % P.length]), a = k * 2.4, r = Math.sqrt((k + 0.5) / 26) * 0.86; sp.anchor.set(0.5); sp.tint = (g.night ? [0x9a9b98, 0x8b8d8a, 0x7f8280, 0xa3a29e] : [0xe3e4df, 0xd3d5d1, 0xc3c6c3, 0xecebe5])[k % 4]; sp.rotation = rnd(TAU); R.highPart.addChild(sp); v.L.push({ sp, a, r, w: rnd(-0.16, 0.16), s: rnd(0.62, 0.95), p: rnd(TAU) }); } this.clouds.set(c, v); }
      for (const s of v.L) { s.sp.rotation += s.w * dt; const b = 1 + 0.07 * Math.sin(c.t * 0.6 + s.p), r = c.r * s.r * b, a = s.a + c.t * 0.012; s.sp.position.set(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); s.sp.scale.set(c.r * s.s * 1.25 * b / s.sp.texture.width); s.sp.alpha = 0.62 * c.d; } }
  }
  doFlares() {
    const g = this.g, R = g.renderer; for (const [f, v] of this.flares) if (!g.fires.flares.includes(f)) { v.destroy({ children: true }); this.flares.delete(f); }
    for (const f of g.fires.flares) { let v = this.flares.get(f); if (!v) { v = new PX.Container(); for (const [s, t, a] of [[3.6, 0xffc070, 0.32], [1.1, 0xffe9bc, 0.9], [0.4, 0xffffff, 1]]) { const q = new PX.Sprite(g.fx.T.soft); q.anchor.set(0.5); q.tint = t; q.alpha = a; q.scale.set(s / q.texture.width); v.addChild(q); } R.fxPart.addChild(v); this.flares.set(f, v); } const k = g.fires.glow(f), fl = 0.86 + 0.14 * Math.sin(f.t * 23 + 2 * Math.sin(f.t * 9)); v.position.set(f.x + Math.sin(f.t * 1.3) * 1.1, f.y + Math.cos(f.t * 1.1) * 0.7); v.alpha = k * fl; if (Math.random() < 0.25 * k) g.fx.spawn('high', g.fx.T.puff[(Math.random() * 3) | 0], { x: v.x, y: v.y, z: 3, vx: rnd(-0.2, 0.2), vy: rnd(-0.2, 0.2), s0: 0.3, s1: rnd(1.2, 2), a0: 0.16, a1: 0, life: rnd(2, 4), drag: 0.8, tint: 0xd8d4cc, wind: 2 }); }
  }
  // luces que entran en la composición: posición con el balanceo del paracaídas y brillo
  lamps() { const g = this.g; return g.fires.flares.map((f) => [f.x + Math.sin(f.t * 1.3) * 7, f.y + Math.cos(f.t * 1.05) * 5, f.z * 0.42, g.fires.glow(f) * (g.night ? 0.48 : 0.35) * (0.9 + 0.1 * Math.sin(f.t * 23 + 2 * Math.sin(f.t * 9)))]); }
  doMines() {
    const g = this.g, R = g.renderer, L = g.mines.list, V = R.view0; if (!L.length || !V) return; for (const m of L) { if (m.x < V.x0 - 3 || m.y < V.y0 - 3 || m.x > V.x0 + V.vw + 3 || m.y > V.y0 + V.vh + 3) continue; let v = this.mines.get(m.id); if (v && v.st === m.st) continue; if (!v) { v = { s: new PX.Container() }; R.lowProps.addChild(v.s); this.mines.set(m.id, v); } v.st = m.st; v.s.removeChildren(); v.s.position.set(m.x, m.y); v.s.rotation = (m.id * 1.7) % 6.28;
      const put = (t, w, a) => { const q = new PX.Sprite(t); q.anchor.set(0.5); q.scale.set(w / t.width); q.alpha = a; v.s.addChild(q); return q; }; if (m.st < 2) put(this.T.dug, 0.95, m.st ? 1 : 0.75); if (m.st === 1) put(this.T.mine, 0.42, 1); if (m.st === 2 && m.off) put(this.T.hole, 0.7, 0.8); }
  }
  // dron caído: ala partida, fuselaje y la zanja que abrió al caer
  doWreck() {
    const o = this.g.warView && this.g.warView.o, q = o && o.m.find((k) => k.k === 'grab' && (k.wk || (this.wreck && this.wreck.id === k.id))); if (!q || this.wreck) return; const R = this.g.renderer, c = new PX.Container(), g = new PX.Graphics(), s = new PX.Graphics(), a = (Math.round(q.x * 7 + q.y * 13) % 628) / 100; c.position.set(q.x, q.y); c.rotation = a; c.scale.set(0.01);
    s.beginFill(0x2c2216, 0.4).drawEllipse(-120, 0, 150, 26).endFill().beginFill(0x1c160e, 0.45).drawEllipse(-60, 4, 90, 15).endFill(); for (let k = 0; k < 26; k++) s.beginFill([0x6a675e, 0x8f8d84, 0x2c2c2a][k % 3], 0.9).drawPolygon([0, 0, 6, 2, 3, 6].map((v, i) => v + (i % 2 ? Math.sin(k * 5.1) * 95 : Math.cos(k * 3.3) * 160 - 40))).endFill();
    const body = 0xa9aaa2, dk = 0x6f716a; g.beginFill(0x3b3c38).drawPolygon([10, -8, 34, -150, 52, -152, 40, -6]).endFill().beginFill(body).drawPolygon([13, -10, 36, -146, 49, -148, 38, -8]).endFill(); g.beginFill(0x3b3c38).drawPolygon([2, 30, 30, 34, 78, 132, 60, 142]).endFill().beginFill(body).drawPolygon([6, 33, 28, 37, 73, 130, 61, 137]).endFill(); g.beginFill(0x2c2d2a).drawRoundedRect(-72, -14, 142, 28, 13).endFill().beginFill(body).drawRoundedRect(-69, -11.5, 136, 23, 11).endFill().beginFill(0xffffff, 0.13).drawRoundedRect(-60, -8, 116, 6, 3).endFill(); g.beginFill(dk).drawRect(-18, -11.5, 3, 23).endFill().beginFill(dk).drawRect(26, -11.5, 2.4, 23).endFill(); g.beginFill(0x16171a).drawCircle(58, 0, 8).endFill().beginFill(0x3d6b7a).drawCircle(59, -1, 4.6).endFill(); g.beginFill(0x3b3c38).drawPolygon([-66, -5, -104, -34, -112, -28, -76, 4]).endFill().beginFill(dk).drawPolygon([-68, -4, -103, -31, -108, -27, -76, 2]).endFill(); g.lineStyle(2.4, 0x26241f).moveTo(-74, -20).lineTo(-80, 22).lineStyle(0); g.beginFill(0x1d1f1c).drawRoundedRect(-8, -6, 22, 12, 2).endFill().beginFill(0xc05a2e).drawRect(8, -4, 3, 3).endFill();
    c.addChild(s, g); R.lowProps.addChild(c); this.wreck = { id: q.id, c }; for (let k = 0; k < 3; k++) this.g.fx.decal(this.g.fx.T.scorch, q.x + rnd(-0.6, 0.6), q.y + rnd(-0.6, 0.6), rnd(1.2, 2), rnd(TAU), 0, 0.5);
  }
}

