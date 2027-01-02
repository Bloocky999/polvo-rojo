// Explosivos: granada de mano M67 (arco, rebotes contra muros y suelo, espoleta de 4 s) y granada
// de 40 mm del M203 (trayectoria balística, se arma a los 14 m; antes, no explota). La explosión
// lanza metralla real por el sistema balístico (los muros, las placas y los cascos la detienen),
// aplica onda expansiva con línea de visión, rompe cristales, revienta puertas y deja humo y quemado.
import { clamp, srnd as rnd, dist } from '../core/util.js';
import { F_WIN, F_GLASS } from '../world/grid.js';
import { stunBlast, FUSE } from './stun.js';
import { exposed } from './turret.js';
import { FAN, CLAY_W } from './claymore.js';
const G = 9.81;

// fragmento de metralla: muy rápido y con mucho arrastre (pierde ~55 % de velocidad en 15 m)
export const FRAG_W = { id: 'frag', name: 'Metralla', v0: 1250, E0: 300, k: 0.053, dmg: 32, frag: 1, steel: true, loud: 0 };

// Lo que hace cada cohete. v: m/s · g: cuánto cae · arm: metros hasta armarse · jet: mm de acero que perfora · big y R: fuerza y
// radio de la onda · n: metralla · back: rebufo peligroso · delay: atraviesa la pared y estalla detrás · hole: abre un hueco de ese radio
export const ROCK = {
  pg7v: { v: 115, g: 0.3, arm: 5, jet: 260, big: 1.3, R: 5.2, n: 150, motor: 1 },
  at4heat: { v: 285, g: 1, arm: 12, jet: 420, big: 1.35, R: 5.6, n: 110, back: 1, at4: 1 },
  at4hedp: { v: 285, g: 1, arm: 12, jet: 150, big: 1.95, R: 7, n: 440, steel: 1, back: 1, delay: 1, at4: 1 },
  // 73 mm del BMP-1: la PG-15V sale a 400 m/s y perfora unos 300 mm; la OG-15V, más lenta, es alto explosivo con metralla (unos 730 g de trotilo)
  pg15v: { v: 400, g: 0.6, arm: 6, jet: 300, big: 1.3, R: 5.3, n: 130, motor: 1, gun: 1 },
  og15v: { v: 290, g: 1, arm: 6, jet: 14, big: 1.7, R: 6.8, n: 420, steel: 1, gun: 1 },
  // sin cohete: carga de demolición y munición de un blindado que revienta. Hacen lo mismo que la PG-7V; cambia cómo suenan
  c4: { v: 115, g: 0.3, arm: 5, jet: 260, big: 1.3, R: 5.2, n: 150 }, cook: { v: 115, g: 0.3, arm: 5, jet: 260, big: 1.3, R: 5.2, n: 150 },
  at4cs: { v: 215, g: 1, arm: 12, jet: 8, big: 1.35, R: 5.6, n: 90, hole: 0.8, at4: 1 },
};
// Escala de la onda: raíz cúbica de la carga. Referencia, la M67 (180 g de Comp. B, radio letal 5 m). El HEAT lleva 440 g de octol; del
// HEDP 502 no hay cifra pública: se le suponen unos 700 g, y además cuerpo de acero que da metralla
const FRAG84 = Object.assign({}, FRAG_W, { E0: 620, dmg: 58, k: 0.043 });
export const rock = (am) => ROCK[am] || ROCK.pg7v;
const power = (kind, am) => (kind === 'gl' ? 1.25 : kind === 'rpg' ? rock(am).big : kind === 'mort' ? 1.65 : kind === 'mine' ? 2.6 : kind === 'clay' ? 1.3 : kind === 'c2' ? 0.8 : kind === 'trampa' ? 0.62 : 1);
// granada de mortero de 60 mm (M720): cuerpo de acero que se parte en trozos grandes; mina TM-62M: siete kilos y medio de trotilo y casi nada de metralla
export const FRAG60 = Object.assign({}, FRAG_W, { E0: 540, dmg: 54, k: 0.044 });
// hasta dónde revienta cristales la onda, en metros. Van mucho más lejos que las heridas
const PANE = { frag: 7, gl: 8.5, mort: 13, mine: 15, clay: 9 };
const REACH = { gl: 5.8, mort: 7, mine: 7.6, clay: 3.4, c2: 1.7, trampa: 2.9 }, NFRAG = { gl: 240, mort: 320, mine: 70, c2: 0, trampa: 60 };

// 40 mm: fragmentos prefabricados, más y con más pegada que los de una carga hueca
export const FRAG40 = Object.assign({}, FRAG_W, { E0: 420, dmg: 46, k: 0.047 });
export class Explosives {
  constructor(g) {
    this.g = g; this.list = []; // cada proyectil es solo datos; render/views.js lo dibuja
  }
  // ------------------------------------------------ lanzamientos
  throwGrenade(owner, tx, ty, kind = 'frag') {
    const a = owner, o = this.arc(a.x, a.y, a.crouch ? 1.15 : 1.65, tx, ty);
    this.add({ kind, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, fuse: kind === 'stun' || kind === 'cs' ? Math.max(FUSE, o.T + 0.35) : 3.9 + rnd(0, 0.5), owner });
    this.g.noise(a.x, a.y, 10, 'step', a);
  }
  // cómo sale de la mano: fuerza y ángulo para que caiga en (tx, ty)
  arc(x, y, z0, tx, ty) { const d = clamp(dist(x, y, tx, ty), 2, 32), ang = Math.atan2(ty - y, tx - x), T = 0.42 + d / 17, vh = d / T; return { x: x + Math.cos(ang) * 0.35, y: y + Math.sin(ang) * 0.35, z: z0, vx: Math.cos(ang) * vh, vy: Math.sin(ang) * vh, vz: (0.5 * G * T * T - z0) / T, T }; }
  // la misma trayectoria, antes de tirarla: dónde queda y dónde pega contra la primera pared (hit). Con esto la IA no tira contra un marco
  preview(x, y, z0, tx, ty, kind = 'stun') { const o = this.arc(x, y, z0, tx, ty), h = 1 / 90, n = (kind === 'stun' || kind === 'cs' ? Math.max(FUSE, o.T + 0.35) : 3) / h; let hit = null; for (let i = 0; i < n; i++) { const q = this.hop(o, h); if (q === 1 && !hit) hit = [o.x, o.y]; if (o.vz === 0 && Math.abs(o.vx) + Math.abs(o.vy) < 0.05) break; } return { x: o.x, y: o.y, hit }; }
  // ¿cae cerca de donde se quiere, tirada desde donde está?
  lands(a, tx, ty, kind, r = 1.5) { const p = this.preview(a.x, a.y, a.crouch ? 1.15 : 1.65, tx, ty, kind); return dist(p.x, p.y, tx, ty) < r; }
  // un paso de una granada de mano. 1: ha pegado en algo; 2: ha botado en el suelo
  hop(o, h) {
    const W = this.g.world, solid = (x, y, z) => { const i = W.idx(x, y); return i < 0 || !!W.solidAt(i, Math.max(0.05, z)); }; o.vz -= G * h; const nx = o.x + o.vx * h, ny = o.y + o.vy * h, nz = o.z + o.vz * h; let hit = 0;
    if (solid(nx, o.y, nz)) { o.vx = -o.vx * 0.35; o.vy *= 0.7; hit = 1; } else o.x = nx;
    if (solid(o.x, ny, nz)) { o.vy = -o.vy * 0.35; o.vx *= 0.7; hit = 1; } else o.y = ny;
    const gz = 0.04; if (nz <= gz) { if (o.vz < -1.2 && !hit) hit = 2; o.z = gz; o.vz = Math.abs(o.vz) > 1.2 ? -o.vz * 0.28 : 0; const f = Math.exp(-h * (o.vz === 0 ? 4.5 : 18)); o.vx *= f; o.vy *= f; } else o.z = nz; return hit;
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
      g.fx.launch('gl', ox, oy, ang);
      if (auth) g.noise(ox, oy, 45, 'shot', owner);
    } else if (o.kind === 'rpg' && rock(o.am).at4) {
      const R = rock(o.am); g.audio?.play('ex_heat', ox, oy, { gain: owner && owner.isPlayer ? 4.5 : 9, blast: 1, wet: 0.7, rate: R.back ? 1.25 : 1.6 }); g.audio?.play('gl_launch', ox, oy, { gain: 2.2, wet: 0.5, rate: 0.7 }); g.audio?.play('gund_dshk', ox, oy, { gain: 2.2, wet: 0.3, rate: 1.25 });
      g.fx.launch(R.back ? 'at4' : 'at4cs', ox, oy, ang); g.later(0.8, () => g.fx.casing(ox, oy, ang, 'at4', (x, y, fin) => fin && g.audio?.foley('weapondrop', x, y, 1)));
      if (auth) { g.noise(ox, oy, 230, 'shot', owner); if (R.back) this.backblast(owner, ox, oy, ang); }
    } else if (o.kind === 'rpg' && rock(o.am).gun) { // cañonazo: golpe seco de baja presión, fogonazo largo y polvo
      const mx = o.x, my = o.y; g.audio?.play('ex_mort', mx, my, { gain: 10, blast: 1, wet: 0.7, rate: 1.2 }); g.audio?.play('gund_dshk', mx, my, { gain: 3, wet: 0.4, rate: 0.62 }); g.audio?.play('gl_launch', mx, my, { gain: 2, wet: 0.5, rate: 0.5 }); g.fx.launch('grom', mx, my, ang);
      if (auth) { g.noise(mx, my, 300, 'shot', owner); if (owner && owner.veh) owner.veh.gunShot = g.time; }
    } else if (o.kind === 'rpg') {
      g.audio?.play('gl_launch', ox, oy, { gain: 2.6, wet: 0.6, rate: 0.55 }); g.audio?.play('ex_gl', ox, oy, { gain: owner && owner.isPlayer ? 3 : 6, blast: 1, wet: 0.5, rate: 1.15 });
      g.fx.launch('rpg', ox, oy, ang);
      if (auth) { g.noise(ox, oy, 160, 'shot', owner);
        // los compañeros del objetivo que lo ven avisan
        if (owner && owner.team === 1 && g.squad.some((m) => m.callout)) { const sq = g.squad.filter((m) => m.a.alive && dist(m.a.x, m.a.y, ox, oy) < 140 && g.world.los(m.a.x, m.a.y, 1.5, ox, oy, 1.4)); if (sq[0]) sq[0].callout('¡RPG!', 'rpg_in'); } }
    }
  }
  // zona de rebufo: quién está en el cono de detrás (hasta r metros), y a cuánto queda una pared
  behind(a, ang, r = 8) { const W = this.g.world, L = []; for (const o of this.g.actors) { if (o === a || !o.alive || (o.veh && o.veh === a.veh)) continue; const d = dist(o.x, o.y, a.x, a.y); if (d > r || Math.abs(((Math.atan2(o.y - a.y, o.x - a.x) - ang - Math.PI + 15.708) % 6.2832) - 3.1416) > 0.6) continue; if (d < 1 || W.losHard(a.x, a.y, 1.2, o.x, o.y, 1.1)) L.push([o, d]); } return L; }
  wallBehind(a, ang, r = 4) { const W = this.g.world, c = Math.cos(ang), s = Math.sin(ang); for (let d = 0.5; d < r; d += 0.12) { const i = W.idx(a.x - c * d, a.y - s * d); if (i < 0 || W.solidAt(i, 1.2)) return d; } return 99; }
  // fuego por detrás del tubo: quema y derriba a quien esté ahí, y si hay una pared cerca, vuelve contra el que dispara
  backblast(a, ox, oy, ang) {
    if (!a) return; const g = this.g; for (const [o, d] of this.behind(a, ang, 9)) { const k = clamp(1 - d / 9, 0, 1) * 0.9; o.supp = 1; if (k > 0.08) o.blast(k, a.x, a.y, a); } const w = this.wallBehind(a, ang), room = g.world.indoor(a.x, a.y) ? 0.14 : 0, k = room + clamp(1 - w / 4, 0, 1) * 0.42; if (k > 0.05) { a.supp = 1; a.blast(k, a.x - Math.cos(ang) * Math.min(w, 2), a.y - Math.sin(ang) * Math.min(w, 2), a); if (a.isPlayer) g.hud?.toast('El rebufo ha rebotado contra ti: deja 4 m libres detrás'); }
  }
  // cohete casi recto. am: qué lleva (ROCK)
  // from: boca de un cañón de vehículo, [x, y]
  rocket(owner, ang, distT, z0, aimZ = 1.0, am = 'pg7v', from = null) {
    const K = rock(am), v = K.v, d = clamp(distT, 6, 600), t = d / v, gEff = G * K.g, vz = (aimZ - z0 + 0.5 * gEff * t * t) / t;
    const o = this.add({ kind: 'rpg', x: from ? from[0] : owner.x + Math.cos(ang) * 0.8, y: from ? from[1] : owner.y + Math.sin(ang) * 0.8, z: z0, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, vz, owner, flown: 0, am });
    this.launchFx(o, true);
  }
  add(o, extra, fromNet) {
    o.t = 0; o.warned = new Set(); this.list.push(o);
    // en red: el anfitrión anuncia cada proyectil; el invitado ve el suyo al instante y pide el de verdad
    const N = this.g.net; if (N && !fromNet) { if (N.isHost) N.announceProjectile(o, extra); else N.localProjectile(o); }
    return o;
  }
  remove(o) { const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1); o.gone = true; }
  // ------------------------------------------------ física
  update(dt) {
    const W = this.g.world;
    for (const o of this.list.slice()) {
      o.t += dt;
      if (o.kind === 'gl' || o.kind === 'rpg') { this.stepGL(o, dt); continue; }
      // granada de mano: subpasos con rebote contra lo que haya a su altura
      const sub = 3, h = dt / sub;
      for (let s = 0; s < sub; s++) {
        const hit = this.hop(o, h);
        if (hit && Math.hypot(o.vx, o.vy, o.vz) > 1.4 && o.t - (o.lastB || 0) > 0.08) { o.lastB = o.t; this.g.audio?.play('gren_bounce', o.x, o.y, { gain: 0.7, wet: 0.3, z: o.z }); this.g.noise(o.x, o.y, 9, 'impact', null); }
      }
      o.fuse -= dt; if (o.fuse <= 0) { if (o.vis) { if (o.fuse < -3) this.remove(o); continue; } this.remove(o); this.explode(o.x, o.y, Math.max(0.1, o.z), o.owner, o.kind, o.nid); }
    }
    this.warn();
  }
  stepGL(o, dt) {
    const W = this.g.world, x0 = o.x, y0 = o.y, z0 = o.z;
    const K = o.kind === 'rpg' ? rock(o.am) : null; o.vz -= G * (K ? K.g : 1) * dt; if (K) { if (K.motor || o.flown < 40) this.g.fx.rocketSmoke(o); if (o.flown > 900) { this.remove(o); this.explode(o.x, o.y, o.z, o.owner, 'rpg', undefined, o.am); return; } }
    const x1 = x0 + o.vx * dt, y1 = y0 + o.vy * dt, z1 = z0 + o.vz * dt; o.flown += Math.hypot(x1 - x0, y1 - y0);
    // impacto contra muros/objetos a su altura, contra personajes o contra el suelo
    let hit = null;
    W.trace(x0, y0, x1, y1, (i, t0, t1) => { if (i < 0) { hit = { t: t0, out: true }; return true; } const z = z0 + (z1 - z0) * t0; if (z <= 0.02) { hit = { t: t0 }; return true; } if (W.solidAt(i, z)) { hit = { t: Math.max(0, t0 - 0.02) }; return true; } return false; });
    { const V = this.g.vehicles, q = V.list.length ? V.segHit(x0, y0, z0, x1, y1, z1, o.owner, o.flown) : null; if (q && (!hit || q.t < hit.t)) hit = { t: Math.max(0, q.t - 0.01), veh: q }; }
    if (!hit) for (const a of this.g.actors) { if (!a.alive || a === o.owner || a.veh) continue; const d = dist(a.x, a.y, x1, y1), z = z1; if (d < 0.4 && z < a.height) { hit = { t: 1, actor: a }; break; } }
    if (!hit && z1 <= 0.02) hit = { t: clamp(z0 / Math.max(1e-4, z0 - z1), 0, 1) };
    if (!hit) { o.x = x1; o.y = y1; o.z = z1; this.g.fx.smokeTrail(o.x, o.y); return; }
    const hx = x0 + (x1 - x0) * hit.t, hy = y0 + (y1 - y0) * hit.t, hz = Math.max(0.05, z0 + (z1 - z0) * hit.t);
    this.remove(o); if (hit.out || o.vis) return; // el visual de un invitado espera la explosión del anfitrión
    if (o.flown < (K ? K.arm : 14)) { // sin armar: golpe y queda en el suelo
      this.g.audio?.impact('metal', hx, hy, hz, false); if (hit.actor) hit.actor.takeHit('thorax', 25, 600, o.vx / 76, o.vy / 76, o.owner);
      if (this.g.net?.isHost) this.g.net.T.broadcast({ t: 'dud', nid: o.nid, x: +hx.toFixed(2), y: +hy.toFixed(2) }); return;
    }
    if (hit.veh) this.g.vehicles.jet(hit.veh, o.vx, o.vy, o.vz, K ? K.jet : 65, o.owner);
    const vv = Math.hypot(o.vx, o.vy) || 1, ux = o.vx / vv, uy = o.vy / vv;
    if (K && (K.delay || K.hole) && !hit.veh && !hit.actor && hz > 0.1) { // pared: al otro lado, si no es más gruesa de lo que puede
      let e = 0.05; const W1 = this.g.world, max = K.hole ? 0.9 : 0.65; for (; e < max; e += 0.06) { const i = W1.idx(hx + ux * e, hy + uy * e); if (i < 0) break; if (e > 0.1 && !W1.solidAt(i, hz)) break; } if (K.hole) this.g.breach(hx + ux * Math.min(e, 0.6) / 2, hy + uy * Math.min(e, 0.6) / 2, K.hole); if (e < max) { const i = W1.idx(hx + ux * (e + 0.7), hy + uy * (e + 0.7)), q = i >= 0 && !W1.solidAt(i, hz) ? e + 0.7 : e + 0.1; this.explode(hx + ux * q, hy + uy * q, Math.max(0.5, hz), o.owner, o.kind, o.nid, o.am); return; } }
    // por una ventana: revienta el paño y estalla ya dentro de la habitación, que es donde hace daño
    if (!hit.veh && !hit.actor) { const i = W.idx(hx + ux * 0.1, hy + uy * 0.1); if (i >= 0 && W.flag[i] & F_WIN) { if (W.flag[i] & F_GLASS) this.g.breakGlassCell?.(i); for (let e = 0.3; e < 0.95; e += 0.1) { const q = W.idx(hx + ux * e, hy + uy * e); if (q < 0) break; if (W.flag[q] & F_WIN || W.solidAt(q, hz)) continue; this.explode(hx + ux * (e + 0.1), hy + uy * (e + 0.1), hz, o.owner, o.kind, o.nid, o.am); return; } } }
    this.explode(hx - (o.vx / vv) * 0.15, hy - (o.vy / vv) * 0.15, hz, o.owner, o.kind, o.nid, o.am);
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
  remoteBoom(m, o) { if (o) this.remove(o); if (m.k === 'cs') { this.g.gas?.pop(m.x, m.y, m.z, null, m.id9); return; } if (m.k === 'stun') { stunBlast(this.g, m.x, m.y, m.z, null, true); return; } this.blastFx(m.x, m.y, m.z, this.g.net.byId.get(m.o) || null, m.k, true, m.am); }
  explode(x, y, z, owner, kind, nid, am) {
    if (kind === 'cs') { const g = this.g, c = g.gas && g.gas.pop(x, y, z, owner); if (g.net?.isHost) g.net.T.broadcast({ t: 'boom', nid, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), k: kind, o: owner ? owner.id : 0, id9: c ? c.id : 0 }); return; }
    if (kind === 'stun') { const g = this.g; if (g.net?.isHost) g.net.T.broadcast({ t: 'boom', nid, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), k: kind, o: owner ? owner.id : 0 }); stunBlast(g, x, y, z, owner); g.noise(x, y, 110, 'shot', owner); this.panes(x, y, z, 2.6); return; }
    const g = this.g, W = g.world, shut = kind === 'rpg' && W.indoor(x, y), big = power(kind, am), RR = (kind === 'rpg' ? rock(am).R : REACH[kind] || 4.2) * (shut ? 1.3 : 1); // dentro de una habitación la onda rebota y se refuerza
    if (g.net?.isHost) g.net.T.broadcast({ t: 'boom', nid, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), k: kind, am, o: owner ? owner.id : 0 });
    this.blastFx(x, y, z, owner, kind, false, am);
    g.noise(x, y, 320, 'shot', owner);
    // onda expansiva (con línea de visión)
    for (const a of g.actors) {
      if (!a.alive) continue; const d = Math.hypot(a.x - x, a.y - y, (a.torsoZ - z) * 0.6), far = Math.max(6, RR); if (d > far) continue;
      if (!W.losHard(x, y, Math.max(0.3, z + 0.2), a.x, a.y, a.torsoZ)) { if (d < 2.2) a.supp = 1; continue; }
      const k = clamp(1 - d / RR, 0, 1) ** 2 * big * (shut && W.indoor(a.x, a.y) ? 1.35 : 1); a.supp = 1;
      if (k > 0) a.blast(a.veh && a.veh.def.body.ifv && !exposed(a) ? k * 0.05 : k, x, y, owner); // tras la coraza cerrada llega el ruido, no la onda
      if (a.isPlayer) { g.fx.shake(0.4 * (1 - d / far)); g.flashT = Math.max(g.flashT || 0, 0.5 * (1 - d / far)); }
    }
    g.demo?.blast(x, y, kind, owner); this.g.vehicles.blast(x, y, z, big, owner); g.mines?.near(x, y, kind === 'mine' ? 2.6 : 0.5 + big * 0.7); g.clays?.near(x, y, 0.4 + big * 0.55); if (kind !== 'mort') g.fires?.hitTubes(x, y, 0.9 + big * 0.6);
    // cristales y puertas
    this.panes(x, y, z, kind === 'rpg' ? RR + 6 : PANE[kind] || 7);
    for (const d of g.doors.list) if (!d.open && d.kind === 'door' && dist(d.cx, d.cy, x, y) < (kind === 'rpg' ? RR * 0.6 : 3)) g.doors.toggle(d, null, true);
  }
  // rompe todos los paños de cristal que la onda alcanza sin un muro por medio. Se miran todas las celdas: una ventana solo tiene dos de grosor
  panes(x, y, z, r) {
    const g = this.g, W = g.world, L = []; W.rect(x - r, y - r, x + r, y + r, (i) => { if (W.flag[i] & F_GLASS && W.flag[i] & F_WIN) { const cx = (W.cellX(i) + 0.5) / 8, cy = (W.cellY(i) + 0.5) / 8, d = dist(cx, cy, x, y); if (d < r) L.push([d, i, cx, cy]); } });
    L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); for (const [d, i, cx, cy] of L) if (W.flag[i] & F_GLASS && (d < 0.7 || W.losHard(x, y, Math.max(z, 0.5), cx, cy, 1.5))) g.breakGlassCell?.(i);
  }
  // sonido, metralla, luz, fuego, humo, cascotes y quemado; en un invitado (vis), sacudida y destello del jugador local
  blastFx(x, y, z, owner, kind, vis, am) {
    const g = this.g, W = g.world, big = power(kind, am);
    if (g.humo) { g.humo.blast(x, y, Math.min(6.5, 2.6 + big * 1.6)); if (z < 2.5) g.humo.dust(x, y, Math.min(34, 7 + big * 9)); }
    g.audio?.explosion(x, y, z, big, kind, am);
    // Claymore: las bolas salen todas hacia delante, y hacia atrás unos trozos de plástico
    if (kind === 'clay') { for (let k = 0; k < 420; k++) g.ballistics.fire(owner, CLAY_W, x, y, 0.22, am + rnd(-FAN, FAN), rnd(-0.004, 0.036), k); for (let k = 0; k < 14; k++) g.ballistics.fire(owner, FRAG_W, x, y, 0.2, am + Math.PI + rnd(-1.4, 1.4), rnd(0, 0.7), k); }
    const n = kind === 'clay' ? 0 : kind === 'rpg' ? rock(am).n : NFRAG[kind] || 160;
    for (let k = 0; k < n; k++) { const ang = rnd(0, Math.PI * 2), slope = rnd(-0.18, 0.5) + (z > 0.6 ? rnd(-0.4, 0) : 0); g.ballistics.fire(owner, kind === 'gl' ? FRAG40 : kind === 'mort' ? FRAG60 : kind === 'rpg' && rock(am).steel ? FRAG84 : FRAG_W, x, y, Math.max(0.15, z), ang, slope, k); }
    const P = g.player?.a;
    if (P) { const dp = dist(P.x, P.y, x, y); g.fx.shake(clamp(0.5 - dp / (60 * big), 0, 0.5) * Math.min(1.6, big));
      if (vis && P.alive && dp < 6 && W.losHard(x, y, Math.max(0.3, z + 0.2), P.x, P.y, P.torsoZ)) { P.supp = 1; g.fx.shake(0.4 * (1 - dp / 6)); g.flashT = Math.max(g.flashT || 0, 0.5 * (1 - dp / 6)); } }
    g.fx.blast(x, y, z, kind, am);
  }
}
