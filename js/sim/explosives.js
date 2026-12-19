// Explosivos: granada de mano M67 (arco, rebotes contra muros y suelo, espoleta de 4 s) y granada
// de 40 mm del M203 (trayectoria balística, se arma a los 14 m; antes, no explota). La explosión
// lanza metralla real por el sistema balístico (los muros, las placas y los cascos la detienen),
// aplica onda expansiva con línea de visión, rompe cristales, revienta puertas y deja humo y quemado.
import { clamp, rnd, dist } from '../core/util.js';
import { F_WIN, F_GLASS } from '../world/grid.js';
const PX = window.PIXI, G = 9.81;

// fragmento de metralla: muy rápido y con mucho arrastre (pierde ~55 % de velocidad en 15 m)
export const FRAG_W = { id: 'frag', name: 'Metralla', v0: 1250, E0: 300, k: 0.053, dmg: 32, frag: 1, steel: true, loud: 0 };

function tex(draw, w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return PX.Texture.from(c); }

export class Explosives {
  constructor(g) {
    this.g = g; this.list = [];
    this.T = {
      frag: tex((x) => { const gr = x.createRadialGradient(13, 13, 2, 16, 16, 15); gr.addColorStop(0, '#7d8560'); gr.addColorStop(1, '#2e3322'); x.fillStyle = gr; x.beginPath(); x.arc(16, 16, 13, 0, 6.3); x.fill(); x.fillStyle = '#9a9a8c'; x.fillRect(22, 10, 8, 4); }, 32, 32),
      rpg: tex((x) => { x.fillStyle = '#4a5236'; x.fillRect(0, 9, 26, 6); x.fillStyle = '#3a3f2a'; x.beginPath(); x.moveTo(26, 4); x.lineTo(40, 9); x.lineTo(46, 12); x.lineTo(40, 15); x.lineTo(26, 20); x.fill(); x.fillStyle = '#2a2a2a'; x.fillRect(0, 6, 4, 12); }, 48, 24),
      gl: tex((x) => { x.fillStyle = '#c9a24a'; x.fillRect(0, 6, 20, 12); x.fillStyle = '#4a4e3a'; x.beginPath(); x.ellipse(22, 12, 10, 6, 0, 0, 6.3); x.fill(); }, 34, 24),
    };
  }
  // ------------------------------------------------ lanzamientos
  throwGrenade(owner, tx, ty) {
    const a = owner, d = clamp(dist(a.x, a.y, tx, ty), 2, 32), ang = Math.atan2(ty - a.y, tx - a.x);
    const z0 = a.crouch ? 1.15 : 1.65, T = 0.42 + d / 17, vh = d / T, vz = (0.5 * G * T * T - z0) / T;
    this.add({ kind: 'frag', x: a.x + Math.cos(ang) * 0.35, y: a.y + Math.sin(ang) * 0.35, z: z0, vx: Math.cos(ang) * vh, vy: Math.sin(ang) * vh, vz, fuse: 3.9 + rnd(0, 0.5), owner });
    this.g.noise(a.x, a.y, 10, 'step', a);
  }
  launch(owner, ang, distT, z0) {
    // 40 mm: 76 m/s; elevación justa para caer a la distancia apuntada (tiro tenso, rama baja)
    const v = 76, d = clamp(distT, 5, 350), dz = 0.15 - z0, v2 = v * v, disc = v2 * v2 - G * (G * d * d + 2 * dz * v2);
    // rama baja de la parábola que pasa por el punto apuntado (a ras de suelo, desde la altura del arma)
    const el = disc > 0 ? Math.atan((v2 - Math.sqrt(disc)) / (G * d)) : Math.PI / 4;
    const vh = v * Math.cos(el), vz = v * Math.sin(el);
    const o = this.add({ kind: 'gl', x: owner.x + Math.cos(ang) * 0.7, y: owner.y + Math.sin(ang) * 0.7, z: z0, vx: Math.cos(ang) * vh, vy: Math.sin(ang) * vh, vz, owner, flown: 0 });
    this.launchFx(o, true);
  }
  // fogonazo, sonido y ruido del disparo de un proyectil (también para los que llegan por red)
  launchFx(o, auth) {
    const g = this.g, owner = o.owner, ang = Math.atan2(o.vy, o.vx), ox = o.x - Math.cos(ang) * (o.kind === 'rpg' ? 0.8 : 0.7), oy = o.y - Math.sin(ang) * (o.kind === 'rpg' ? 0.8 : 0.7);
    if (o.kind === 'gl') {
      g.audio?.play('gl_launch', ox, oy, { gain: owner && owner.isPlayer ? 1.1 : 1.6, wet: 0.4 });
      g.fx.dustStep(ox + Math.cos(ang) * 0.8, oy + Math.sin(ang) * 0.8, 0x9a9488);
      if (auth) g.noise(ox, oy, 45, 'shot', owner);
    } else if (o.kind === 'rpg') {
      const bx = ox - Math.cos(ang) * 1.2, by = oy - Math.sin(ang) * 1.2;
      g.audio?.play('gl_launch', ox, oy, { gain: 2.6, wet: 0.6, rate: 0.55 }); g.audio?.play('expl_far', ox, oy, { gain: 0.9, wet: 0.5, rate: 1.4 });
      // chorro trasero: polvo y humo detrás del tirador
      for (let k = 0; k < 14; k++) { const a = ang + Math.PI + rnd(-0.5, 0.5), sp = rnd(3, 11); g.fx.spawn('low', g.fx.T.puff[k % 3], { x: bx, y: by, z: 1.2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.04, s0: 0.4, s1: rnd(1.6, 2.8), a0: 0.6, a1: 0, life: rnd(1.4, 2.6), tint: 0xb8ac94, wind: 0.6 }); }
      g.fx.light(ox, oy, 1.3, 10, [1, 0.7, 0.4], 3, 0.12, 6);
      if (auth) { g.noise(ox, oy, 160, 'shot', owner);
        // los compañeros del objetivo que lo ven avisan
        if (owner && owner.team === 1 && g.squad.some((m) => m.callout)) { const sq = g.squad.filter((m) => m.a.alive && dist(m.a.x, m.a.y, ox, oy) < 140 && g.world.los(m.a.x, m.a.y, 1.5, ox, oy, 1.4)); if (sq[0]) sq[0].callout('¡RPG!', 'rpg_in'); } }
    }
  }
  // RPG-7: cohete de 115 m/s casi recto (el motor compensa buena parte de la caída), chorro trasero
  rocket(owner, ang, distT, z0, aimZ = 1.0) {
    const v = 115, d = clamp(distT, 6, 600), t = d / v, gEff = G * 0.3, vz = (aimZ - z0 + 0.5 * gEff * t * t) / t;
    const o = this.add({ kind: 'rpg', x: owner.x + Math.cos(ang) * 0.8, y: owner.y + Math.sin(ang) * 0.8, z: z0, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, vz, owner, flown: 0 });
    this.launchFx(o, true);
  }
  add(o, extra, fromNet) {
    const R = this.g.renderer; o.sp = new PX.Sprite(o.kind === 'gl' ? this.T.gl : o.kind === 'rpg' ? this.T.rpg : this.T.frag); o.sp.anchor.set(0.5); const s = o.kind === 'gl' ? 0.11 / 34 : o.kind === 'rpg' ? 0.95 / 48 : 0.085 / 32; o.sp.scale.set(s);
    o.sh = new PX.Sprite(this.g.fx.T.soft); o.sh.anchor.set(0.5); o.sh.tint = 0x000000; o.sh.alpha = 0.35; o.sh.scale.set(0.12 / this.g.fx.T.soft.width);
    R.fxPart.addChild(o.sp); R.lowShadow.addChild(o.sh); o.t = 0; o.warned = new Set(); this.list.push(o);
    // en red: el anfitrión anuncia cada proyectil; el invitado ve el suyo al instante y pide el de verdad
    const N = this.g.net; if (N && !fromNet) { if (N.isHost) N.announceProjectile(o, extra); else N.localProjectile(o); }
    return o;
  }
  remove(o) { o.sp.parent?.removeChild(o.sp); o.sh.parent?.removeChild(o.sh); const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1); }
  // ------------------------------------------------ física
  update(dt) {
    const W = this.g.world;
    for (const o of this.list.slice()) {
      o.t += dt;
      if (o.kind === 'gl' || o.kind === 'rpg') { this.stepGL(o, dt); continue; }
      // granada de mano: subpasos con rebote contra lo que haya a su altura
      const sub = 3, h = dt / sub;
      for (let s = 0; s < sub; s++) {
        o.vz -= G * h; const nx = o.x + o.vx * h, ny = o.y + o.vy * h, nz = o.z + o.vz * h;
        const solid = (x, y, z) => { const i = W.idx(x, y); return i < 0 || !!W.solidAt(i, Math.max(0.05, z)); };
        let hit = false;
        if (solid(nx, o.y, nz)) { o.vx = -o.vx * 0.35; o.vy *= 0.7; hit = true; } else o.x = nx;
        if (solid(o.x, ny, nz)) { o.vy = -o.vy * 0.35; o.vx *= 0.7; hit = true; } else o.y = ny;
        const gz = 0.04; if (nz <= gz) { if (o.vz < -1.2) { hit = true; } o.z = gz; o.vz = Math.abs(o.vz) > 1.2 ? -o.vz * 0.28 : 0; const f = Math.exp(-h * (o.vz === 0 ? 4.5 : 18)); o.vx *= f; o.vy *= f; } else o.z = nz;
        if (hit && Math.hypot(o.vx, o.vy, o.vz) > 1.4 && o.t - (o.lastB || 0) > 0.08) { o.lastB = o.t; this.g.audio?.play('gren_bounce', o.x, o.y, { gain: 0.7, wet: 0.3, z: o.z }); this.g.noise(o.x, o.y, 9, 'impact', null); }
      }
      o.fuse -= dt; if (o.fuse <= 0) { if (o.vis) { if (o.fuse < -3) this.remove(o); continue; } this.remove(o); this.explode(o.x, o.y, Math.max(0.1, o.z), o.owner, 'frag', o.nid); }
    }
    this.warn();
  }
  stepGL(o, dt) {
    const W = this.g.world, x0 = o.x, y0 = o.y, z0 = o.z;
    o.vz -= G * (o.kind === 'rpg' ? 0.3 : 1) * dt; if (o.kind === 'rpg') { this.g.fx.spawn('high', this.g.fx.T.puff[(Math.random() * 3) | 0], { x: o.x - o.vx * 0.006, y: o.y - o.vy * 0.006, z: o.z, s0: 0.15, s1: rnd(0.6, 1.1), a0: 0.45, a1: 0, life: rnd(1, 2), drag: 0.3, tint: 0xcfcac0, wind: 1.2 }); this.g.fx.light(o.x, o.y, o.z, 5, [1, 0.6, 0.3], 1.5, 0.03, 3); if (o.flown > 900) { this.remove(o); this.explode(o.x, o.y, o.z, o.owner, 'rpg'); return; } }
    const x1 = x0 + o.vx * dt, y1 = y0 + o.vy * dt, z1 = z0 + o.vz * dt; o.flown += Math.hypot(x1 - x0, y1 - y0);
    // impacto contra muros/objetos a su altura, contra personajes o contra el suelo
    let hit = null;
    W.trace(x0, y0, x1, y1, (i, t0, t1) => { if (i < 0) { hit = { t: t0, out: true }; return true; } const z = z0 + (z1 - z0) * t0; if (z <= 0.02) { hit = { t: t0 }; return true; } if (W.solidAt(i, z)) { hit = { t: Math.max(0, t0 - 0.02) }; return true; } return false; });
    if (!hit) for (const a of this.g.actors) { if (!a.alive || a === o.owner) continue; const d = dist(a.x, a.y, x1, y1), z = z1; if (d < 0.4 && z < a.height) { hit = { t: 1, actor: a }; break; } }
    if (!hit && z1 <= 0.02) hit = { t: clamp(z0 / Math.max(1e-4, z0 - z1), 0, 1) };
    if (!hit) { o.x = x1; o.y = y1; o.z = z1; if (Math.random() < 0.3) this.g.fx.smokeTrail?.(o.x, o.y); return; }
    const hx = x0 + (x1 - x0) * hit.t, hy = y0 + (y1 - y0) * hit.t, hz = Math.max(0.05, z0 + (z1 - z0) * hit.t);
    this.remove(o); if (hit.out || o.vis) return; // el visual de un invitado espera la explosión del anfitrión
    if (o.flown < (o.kind === 'rpg' ? 5 : 14)) { // sin armar: golpe y queda en el suelo
      this.g.audio?.impact('metal', hx, hy, hz, false); if (hit.actor) hit.actor.takeHit('thorax', 25, 600, o.vx / 76, o.vy / 76, o.owner);
      if (this.g.net?.isHost) this.g.net.T.broadcast({ t: 'dud', nid: o.nid, x: +hx.toFixed(2), y: +hy.toFixed(2) }); return;
    }
    const vv = Math.hypot(o.vx, o.vy) || 1; this.explode(hx - (o.vx / vv) * 0.15, hy - (o.vy / vv) * 0.15, hz, o.owner, o.kind, o.nid);
  }
  // aviso de granada: la IA corre y el jugador ve el indicador
  warn() {
    const g = this.g;
    for (const o of this.list) {
      if (o.kind !== 'frag' || o.t < 0.5) continue;
      for (const ai of g.ai) { const a = ai.a; if (!a.alive || a.downed || a.mount || o.warned.has(a)) continue; const d = dist(a.x, a.y, o.x, o.y);
        if (d < 7 && g.world.los(a.x, a.y, a.eyeZ, o.x, o.y, 0.2)) { o.warned.add(a); ai.grenadeAlert?.(o); } }
    }
  }
  // ------------------------------------------------ explosión
  // explosión que llega del anfitrión: se quita el proyectil visual y se reproducen los efectos
  remoteBoom(m, o) { if (o) this.remove(o); this.blastFx(m.x, m.y, m.z, this.g.net.byId.get(m.o) || null, m.k, true); }
  explode(x, y, z, owner, kind, nid) {
    const g = this.g, W = g.world, big = kind === 'gl' ? 0.85 : kind === 'rpg' ? 1.3 : 1;
    if (g.net?.isHost) g.net.T.broadcast({ t: 'boom', nid, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), k: kind, o: owner ? owner.id : 0 });
    this.blastFx(x, y, z, owner, kind, false);
    g.noise(x, y, 320, 'shot', owner);
    // onda expansiva (con línea de visión)
    for (const a of g.actors) {
      if (!a.alive) continue; const d = Math.hypot(a.x - x, a.y - y, (a.torsoZ - z) * 0.6); if (d > 6) continue;
      if (!W.los(x, y, Math.max(0.3, z + 0.2), a.x, a.y, a.torsoZ)) { if (d < 2.2) a.supp = 1; continue; }
      const k = clamp(1 - d / (kind === 'rpg' ? 5.2 : 4.2), 0, 1) ** 2 * big; a.supp = 1;
      if (k > 0) a.blast(k, x, y, owner);
      if (a.isPlayer) { g.renderer.cam.shake = Math.max(g.renderer.cam.shake, 0.4 * (1 - d / 6)); g.flashT = Math.max(g.flashT || 0, 0.5 * (1 - d / 6)); }
    }
    // cristales y puertas
    for (let yy = -5; yy <= 5; yy += 0.5) for (let xx = -5; xx <= 5; xx += 0.5) { if (xx * xx + yy * yy > 25) continue; const ci = W.idx(x + xx, y + yy); if (ci >= 0 && (W.flag[ci] & F_WIN) && (W.flag[ci] & F_GLASS) && W.los(x, y, Math.max(z, 0.5), x + xx, y + yy, 1.4)) g.breakGlassCell?.(ci); }
    for (const d of g.doors.list) if (!d.open && d.kind === 'door' && dist(d.cx, d.cy, x, y) < 3) g.doors.toggle(d, null, true);
  }
  // sonido, metralla, luz, fuego, humo, cascotes y quemado; en un invitado (vis), sacudida y destello del jugador local
  blastFx(x, y, z, owner, kind, vis) {
    const g = this.g, W = g.world, fx = g.fx, big = kind === 'gl' ? 0.85 : kind === 'rpg' ? 1.3 : 1;
    g.audio?.explosion(x, y, z, big);
    const n = kind === 'gl' ? 120 : kind === 'rpg' ? 150 : 160;
    for (let k = 0; k < n; k++) { const ang = rnd(0, Math.PI * 2), slope = rnd(-0.18, 0.5) + (z > 0.6 ? rnd(-0.4, 0) : 0); g.ballistics.fire(owner, FRAG_W, x, y, Math.max(0.15, z), ang, slope, k); }
    const P = g.player?.a;
    if (P) { const dp = dist(P.x, P.y, x, y); g.renderer.cam.shake = Math.max(g.renderer.cam.shake, clamp(0.5 - dp / 60, 0, 0.5));
      if (vis && P.alive && dp < 6 && W.los(x, y, Math.max(0.3, z + 0.2), P.x, P.y, P.torsoZ)) { P.supp = 1; g.renderer.cam.shake = Math.max(g.renderer.cam.shake, 0.4 * (1 - dp / 6)); g.flashT = Math.max(g.flashT || 0, 0.5 * (1 - dp / 6)); } }
    fx.light(x, y, Math.max(0.6, z), 16, [1.0, 0.72, 0.42], 7, 0.16, 9);
    fx.light(x, y, 1.2, 9, [1.0, 0.55, 0.25], 2, 0.6, 8);
    for (let k = 0; k < 14; k++) { const a = rnd(0, 6.28), v = rnd(1, 6); fx.spawn('fx', fx.T.flame, { x: x + rnd(-0.3, 0.3), y: y + rnd(-0.3, 0.3), vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.004, s0: rnd(0.8, 1.6), s1: 0.3, a0: 1, a1: 0, life: rnd(0.12, 0.3), add: true, rot: a }); }
    for (let k = 0; k < 36; k++) { const a = rnd(0, 6.28), v = rnd(12, 30); fx.spawn('fx', fx.T.spark, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.05, s0: 0.05, life: rnd(0.1, 0.35), stretch: 0.025, a0: 1, a1: 0, add: true, tint: 0xffd090 }); }
    const gm = W.groundAt(x, y), dust = gm === 0 || gm === 1 || gm === 12 ? 0xb8a07a : 0x8a8478;
    for (let k = 0; k < 20; k++) { const a = rnd(0, 6.28), v = rnd(4, 11); fx.spawn('low', fx.T.puff[k % 3], { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.03, s0: 0.6, s1: rnd(2.2, 3.6), a0: 0.75, a1: 0, life: rnd(1.5, 3), tint: dust, wind: 0.6, vr: rnd(-1, 1) }); }
    for (let k = 0; k < 16; k++) fx.spawn('high', fx.T.puff[k % 3], { x: x + rnd(-1, 1), y: y + rnd(-1, 1), vx: rnd(-0.8, 0.8), vy: rnd(-0.8, 0.8), drag: 0.6, s0: 1.2, s1: rnd(4.5, 7), a0: 0.7, a1: 0, life: rnd(5, 9), tint: k < 6 ? 0x2c2a27 : 0x6e675c, wind: 1.5, vr: rnd(-0.4, 0.4) });
    for (let k = 0; k < 24; k++) { const a = rnd(0, 6.28), v = rnd(2, 9); fx.spawn('low', fx.T.chip, { x, y, z: 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(2, 7), grav: 9.8, bounce: 0.2, drag: 0.4, s0: rnd(0.04, 0.1), life: rnd(2, 5), a0: 1, a1: 0.9, tint: 0x6a6258, vr: rnd(-12, 12) }); }
    fx.decal(fx.T.scorch, x, y, kind === 'gl' ? 2.6 : 3.2, rnd(0, 6.28), 0x000000, 0.85);
  }
  render() {
    const sd = this.g.sunShadow || [0.5, -0.2];
    for (const o of this.list) { const s = 1 + o.z * 0.08; o.sp.position.set(o.x, o.y); o.sp.rotation = o.kind === 'gl' || o.kind === 'rpg' ? Math.atan2(o.vy, o.vx) : o.t * 9; o.sp.scale.set((o.kind === 'gl' ? 0.11 / 34 : o.kind === 'rpg' ? 0.95 / 48 : 0.085 / 32) * s); o.sh.position.set(o.x + sd[0] * o.z, o.y + sd[1] * o.z); o.sh.alpha = 0.35 / (1 + o.z * 0.3); }
  }
}
