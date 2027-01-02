// Actor: cuerpo físico, salud por zonas con protección balística y hemorragias,
// manejo del arma (cargadores reales, recámara, recarga táctica o en vacío) y pisadas.
import { deafDose, deafen } from '../world/room.js';
import { holdover } from './ranges.js';
import { angDiff, clamp, srnd as rnd, S as RNGG } from '../core/util.js';
import { WEAPONS, makeGun, coolGun, ammoW, CAN, GRIP, RAIL, gripK, loudOf, quiet, hotOf, canShot, irBits, CANT, isPistol } from './weapons.js';
const FIXING = /^(clear|barrel|canon|canoff)$/; // con el arma a medio montar
import { planSlip, slipCues, canRush, canCheck, rough, RUSH, outOf, wallGap, dryKey, lockKey } from './mags.js';
import { mkItem, MAGITEM } from './items.js';
import { makeKit } from './kit.js';
import { gesture, drop } from './gestures.js';
import { care, careCues, settle } from './care.js';
import { playCues, boltKeys } from './reloadCues.js';
import { near } from './spatial.js';
import { kgOf } from './breeds.js';
import { STEP, GM, SM } from '../world/materials.js';

const PARTS = { head: 35, thorax: 85, stomach: 70, armL: 60, armR: 60, legL: 65, legR: 65 };
// ruido de la carga, de 0,85 a 1,75. Pesar el equipo cuesta, así que se mira una vez por segundo
export function loadNoise(a, t) { if (!a.inv || !a.human) return 1; if (!(t - (a.knT ?? -9) < 1)) { a.knT = t; const kg = a.inv.weight() + (a.carry ? 14 : 0); a.kn = kg < 16 ? 0.85 + 0.15 * clamp((kg - 8) / 8, 0, 1) : 1 + 0.75 * clamp((kg - 16) / 29, 0, 1); } return a.kn; }
export class Health {
  constructor(o = {}) {
    this.p = {}; for (const k in PARTS) this.p[k] = PARTS[k] * (o.hp || 1);
    this.max = Object.assign({}, this.p); this.blood = 5000; this.bleeds = []; this.pain = 0; this.dead = false; this.cause = '';
    this.plate = o.plate ? 100 : 0; this.helmet = o.helmet || 0; this.plateClass = o.plate || 0;
    this.frac = new Set(); this.tq = new Set(); this.painkT = 0;
  }
  get painEff() { return this.painkT > 0 ? 0 : this.pain; }
  heavy(part) { return this.bleeds.some((b) => b.part === part && b.heavy); }
  light(part) { return this.bleeds.some((b) => b.part === part && !b.heavy); }
  destroyed(part) { return this.p[part] <= 0; }
  // ¿se puede aplicar este tratamiento a esta zona? { ok, why }
  canTreat(med, part) {
    const limb = /arm|leg/.test(part), hb = this.heavy(part), lb = this.light(part), anyB = hb || lb;
    switch (med) {
      case 'bandage': return lb ? { ok: true } : hb ? { ok: true, why: 'Frena una hemorragia grave a la mitad (dos vendas la dejan en leve)' } : { ok: false, why: 'Sin hemorragia en esta zona' };
      case 'tourniquet': return !limb ? { ok: false, why: 'Solo en brazos o piernas' } : anyB ? { ok: true } : { ok: false, why: 'Sin hemorragia en esta zona' };
      case 'hemostatic': return anyB ? { ok: true } : { ok: false, why: 'Sin hemorragia en esta zona' };
      case 'splint': return !limb ? { ok: false, why: 'Solo en brazos o piernas' } : this.frac.has(part) ? { ok: true } : { ok: false, why: 'No hay fractura' };
      case 'painkiller': return { ok: true };
      case 'ifak': return lb || this.p[part] < this.max[part] ? (this.destroyed(part) ? { ok: false, why: 'Zona destruida: hace falta cirugía' } : { ok: true }) : { ok: false, why: 'Zona sin daños' };
      case 'surgical': return limb && this.destroyed(part) ? { ok: true } : { ok: false, why: limb ? 'La extremidad no está destruida' : 'Solo en extremidades destruidas' };
      case 'field': return this.p[part] < this.max[part] || this.blood < 3900 ? { ok: true } : { ok: false, why: 'No lo necesita' }; // cura de campaña del médico, sin material
      case 'plasma': return this.blood < 4900 ? { ok: true } : { ok: false, why: 'Volumen sanguíneo completo' };
    }
    return { ok: false, why: '' };
  }
  // aplica un tratamiento; devuelve una frase de resultado
  treat(med, part) {
    const i = (pred) => this.bleeds.findIndex(pred);
    switch (med) {
      case 'bandage': { const k = i((b) => b.part === part && !b.heavy); if (k >= 0) { this.bleeds.splice(k, 1); return 'Hemorragia leve cerrada'; } const h = this.bleeds.find((b) => b.part === part && b.heavy); if (h) { h.rate *= 0.55; if (h.rate < 6) { h.heavy = false; return 'Vendaje compresivo: la hemorragia grave queda en leve'; } return 'Vendaje compresivo: frena la hemorragia, pero sigue siendo grave'; } return ''; }
      case 'tourniquet': { this.bleeds = this.bleeds.filter((b) => b.part !== part); this.tq.add(part); return 'Torniquete puesto: hemorragia cortada'; }
      case 'hemostatic': { let k = i((b) => b.part === part && b.heavy); if (k < 0) k = i((b) => b.part === part); if (k >= 0) this.bleeds.splice(k, 1); return 'Hemorragia cerrada con hemostático'; }
      case 'splint': this.frac.delete(part); return 'Fractura inmovilizada';
      case 'painkiller': this.painkT = 180; return 'Analgésicos: sin dolor durante 3 min';
      case 'ifak': { const k = i((b) => b.part === part && !b.heavy); if (k >= 0) this.bleeds.splice(k, 1); this.p[part] = Math.min(this.max[part], this.p[part] + 20); return 'Zona tratada (+20)'; }
      case 'surgical': this.max[part] *= 0.75; this.p[part] = Math.max(1, this.max[part] * 0.3); return 'Extremidad recuperada';
      case 'field': this.p[part] = Math.min(this.max[part], Math.max(0, this.p[part]) + 18); if (this.blood < 3900) this.blood += 220; return 'Herida estabilizada';
      case 'plasma': this.blood = Math.min(5000, this.blood + 600); return '+600 ml de sangre';
    }
    return '';
  }
  // devuelve { pen, blunt, part, dmg }
  // force: { pen, prot } cuando el resultado lo decide otro (el anfitrión en red)
  hit(part, dmg, E, force) {
    let pen = true, prot = '';
    if (force) { pen = force.pen; prot = force.prot || ''; if (prot === 'plate') this.plate = Math.max(0, this.plate - E / 45); }
    else {
    if (part === 'thorax' && this.plate > 0 && E < 3300) { pen = false; prot = 'plate'; this.plate -= E / 45; }
    if (part === 'head' && this.helmet) { if (E < 750) { pen = false; prot = 'helmet'; } else if (E < 1600 && RNGG.next() < 0.3) { pen = false; prot = 'helmet'; } }
    }
    let d = pen ? dmg : dmg * 0.09;
    // una extremidad ya destrozada no absorbe más: la mitad del daño pasa al tronco (conmoción, hemorragia interna)
    if (/arm|leg/.test(part) && this.p[part] <= 0 && pen) { this.p.thorax -= d * 0.3; this.p.stomach -= d * 0.2; }
    this.p[part] -= d; this.pain = Math.min(1, this.pain + (pen ? 0.45 : 0.3));
    if (pen) {
      // probabilidad de lesión vascular grave según la zona; la energía del impacto también cuenta
      const heavy = ((part === 'thorax' || part === 'stomach') ? 0.45 : part.startsWith('leg') ? 0.3 : 0.18) * (E > 2500 ? 1.2 : 1), hv = RNGG.next() < heavy, rate = hv ? rnd(8, 14) : rnd(2.2, 5);
      // varios orificios en la misma zona son una sola herida que se trata de una vez (más caudal, no más vendas)
      const ex = this.bleeds.find((b) => b.part === part);
      if (ex) { ex.rate = Math.max(ex.rate, rate) + Math.min(ex.rate, rate) * 0.4; ex.heavy = ex.heavy || hv; ex.n = (ex.n || 1) + 1; ex.age = 0; } else this.bleeds.push({ part, rate, heavy: hv, n: 1, age: 0 });
      if (/arm|leg/.test(part) && RNGG.next() < (E > 1200 ? 0.4 : 0.18)) this.frac.add(part); }
    if (this.p.head <= 0) { this.dead = true; this.cause = 'cabeza'; }
    if (this.p.thorax <= 0) { this.dead = true; this.cause = 'tórax'; }
    return { pen, prot, part, dmg: d };
  }
  // act: multiplicador por actividad (correr bombea más sangre; quieto o agachado, menos)
  update(dt, act = 1) {
    // coagulación: las hemorragias leves se cierran solas en un par de minutos; las graves apenas ceden
    for (let k = this.bleeds.length - 1; k >= 0; k--) { const b = this.bleeds[k]; b.age = (b.age || 0) + dt; b.rate *= Math.exp(-dt / (b.heavy ? 1200 : 120)); if (!b.heavy && b.rate < 0.6) this.bleeds.splice(k, 1); }
    // al bajar el volumen baja la presión y con ella el caudal de la herida
    const press = clamp((this.blood - 1500) / 3500, 0.65, 1);
    let r = 0; for (const b of this.bleeds) r += b.rate; this.blood -= r * dt * press * act;
    // sin hemorragia, el cuerpo recupera algo de volumen (paso de líquido de los tejidos), hasta cierto punto
    if (!this.bleeds.length && this.blood < 4400) this.blood += 0.5 * dt;
    this.pain = Math.max(0, this.pain - dt * 0.12); this.painkT -= dt;
    if (this.frac.size && this.painkT <= 0) this.pain = Math.max(this.pain, 0.35);
    for (const k of ['armL', 'armR', 'legL', 'legR', 'stomach']) this.p[k] = Math.max(-20, this.p[k]);
    if (this.blood < 2700 && !this.dead) { this.dead = true; this.cause = 'hemorragia'; }
  }
  bleedRate() { return this.bleeds.reduce((s, b) => s + b.rate, 0) * clamp((this.blood - 1500) / 3500, 0.65, 1); }
  bandage() { if (!this.bleeds.length) return false; this.bleeds.sort((a, b) => b.rate - a.rate); const b = this.bleeds[0]; if (b.heavy && b.rate > 9) { b.rate *= 0.45; b.heavy = false; } else this.bleeds.shift(); this.pain = Math.max(0, this.pain - 0.15); return true; }
  legFactor() { const l = (clamp(this.p.legL / this.max.legL, 0, 1) + clamp(this.p.legR / this.max.legR, 0, 1)) / 2; let f = 0.55 + 0.45 * l; for (const k of ['legL', 'legR']) if (this.frac.has(k) && this.painkT <= 0) f *= 0.72; return f; }
  armFactor() { const a = (clamp(this.p.armL / this.max.armL, 0, 1) + clamp(this.p.armR / this.max.armR, 0, 1)) / 2; let f = 1 + (1 - a) * 1.8; for (const k of ['armL', 'armR']) if (this.frac.has(k)) f += this.painkT > 0 ? 0.35 : 0.9; return f; }
}

// ¿puede tenerse en pie? Algo más exigente que lo que hace caer (sangre 3500, piernas 0,66, pecho 22), para que no vuelva a caer al momento
export const canStand = (H) => H.blood > 3650 && !H.bleeds.some((b) => b.heavy) && H.legFactor() > 0.68 && H.p.thorax > 26;
// aplica un tratamiento a quien lo recibe (en su máquina) y lo levanta si ya puede tenerse en pie
// _wr: qué se ve puesto en cada zona (1 venda, 4 férula). Solo es dibujo
const WRAP = { bandage: 1, hemostatic: 1, ifak: 1, splint: 4 };
export function applyTreat(target, med, part) {
  if (WRAP[med]) { const W = target._wr || (target._wr = {}); W[part] = (W[part] || 0) | WRAP[med]; }
  const msg = target.health.treat(med, part);
  if (target.downed && canStand(target.health)) { target.downed = false; target.revived = true; }
  return msg;
}
// metros entre dos pisadas que suenan. El dibujo de las piernas (render/rig.js) va con esto, no al revés
export const strideOf = (a) => (a.crouch ? 0.55 : a.sprint ? 0.95 : a.speed < 1.3 ? 0.6 : 0.72);
// lo que de verdad se lanza: el táser y el espray también van en la bolsa de las granadas, pero no
const tirable = (i) => i.def.kind === 'grenade' && i.def.id !== 'taser' && i.def.id !== 'pimienta';
export class Actor {
  constructor(game, o) {
    this.g = game; this.id = o.id || (game.nextId = (game.nextId || 0) + 1); // por partida, no por página: los mismos números en todas las máquinas
     this.team = o.team; this.isPlayer = !!o.player;
    this.x = o.x; this.y = o.y; this.px = o.x; this.py = o.y; this.vx = 0; this.vy = 0; this.r = 0.27;
    this.aim = o.dir || 0; this.aimP = this.aim; this.crouch = !!o.crouch; this.sprint = false; this.ads = false; this.alive = true; this.downed = false;
    this.health = new Health(o.armor || {});
    this.guns = (o.guns || ['akm']).map((id) => makeGun(id, o.mags)); this.gi = 0;
    this.kit = makeKit(o.kit || 'militia', o.seed ?? this.id, o.role); this.role = o.role || null;
    this.grenades = o.grenades || 0; this.act = null; this.bandages = o.bandages ?? 2; this.indoor = false; this.low = false; this.blind = false; this.overT = false; this.overK = 0; this.dragged = null;
    this.stepD = 0; this.foot = 1; this.bloody = 0; this.lastShot = -99; this.supp = 0; this.wall = 0; this.tuck = 0; this.litT = 0; this.flashlight = false;
    this.speed = 0; this.recoilV = 0; this.hitDirT = 0; this.sunlit = 1; this._sunT = 0;
  }
  // el lanzagranadas bajo el cañón va unido al fusil: «gun» es el M203 mientras se usa (modo GL)
  get gun() { if (this.mount) return this.mount.gun; const p = this.guns[this.gi]; return this.glMode && p && p.gl ? p.gl : p; }
  get primary() { return this.guns[this.gi]; }
  // pasar la mano al gatillo del M203 o volver al del fusil: sin cambiar de arma
  toggleGL(on = !this.glMode) {
    const p = this.guns[this.gi]; if (!p || !p.gl || on === !!this.glMode) return false;
    if (this.gun.reload >= 0 || this.busy || (this.act && (this.act.type === 'switch' || this.act.type === 'glswap'))) return false;
    this.g.audio?.foley('selector', this.x, this.y, 0.9);
    this.act = { type: 'glswap', t: 0, dur: 0.3, mid: () => { this.glMode = on; this.gun.cd = Math.max(this.gun.cd, 0.12); } };
    return true;
  }
  get w() { return this.gun.w; }
  // en un vehículo (zs: altura del asiento y de la coronilla) las alturas salen de la plaza
  // en el suelo: malherido, o derribado hace un momento
  get lying() { return (this.downed && !(this.sit && this.sit.t > 0.6)) || this.g.time < (this.fallT || 0); }
  // un malherido que ha llegado hasta una pared se sienta contra ella: sit = { x, y, look, t (0..1) }. Sentado del todo puede disparar; tendido, no
  get seated() { return !!this.sit && this.sit.t >= 1; }
  updateSit(dt) {
    const S = this.sit; if (!S) return; if (!this.alive || !this.downed || this.veh || this.trans || this.pull || (this.ai && this.ai.dragged) || (this.g.drag && this.g.drag.on(this))) { this.sit = null; return; }
    if (S.t === 0) this.g.audio?.foley('rl_cloth', this.x, this.y, 1.2); S.t = Math.min(1, S.t + dt / 2.6); if (!S.net) { const k = Math.min(1, dt * 3); this.vx = this.vy = this.speed = 0; this.px = this.x; this.py = this.y; this.x += (S.x - this.x) * k; this.y += (S.y - this.y) * k; const d = angDiff(this.aim, S.look); if (Math.abs(d) > 1.2) this.aim -= Math.sign(d) * Math.min(Math.abs(d) - 1.2, dt * 4); }
  }
  get eyeZ() { return this.zs ? this.zs[1] - 0.13 : this.sit && this.sit.t > 0.6 ? 0.86 : this.lying ? 0.35 : this.crouch ? 1.02 : 1.58; }
  get muzzleZ() { return this.zs ? this.zs[1] - 0.27 : this.sit && this.sit.t > 0.6 ? 0.74 : this.lying ? 0.3 : this.overK > 0.5 ? this.overZ : this.blind ? 1.22 : this.crouch ? 0.98 : 1.42; }
  // arma en alto (disparo a ciegas): los brazos estirados por encima de la cabeza. Bajo un techo, hasta donde deje
  get overZ() { const z = this.crouch ? 1.62 : 2.35, W = this.g.world, i = W.idx(this.x, this.y); return i >= 0 && W.hi[i] > W.lo[i] && W.lo[i] < 0.5 && W.top[i] > W.hi[i] ? Math.min(z, W.hi[i] - 0.12) : z; }
  updateOver(dt) { const t = this.overT && this.alive && !this.mount && !this.veh && !this.trans && !this.lying ? 1 : 0; if (this.overK !== t) { if (t && this.overK === 0) this.g.audio?.foley('gear', this.x, this.y, 0.5); this.overK = clamp(this.overK + clamp(t - this.overK, -dt * 4.5, dt * 3.4), 0, 1); } }
  get height() { return this.zs ? this.zs[1] : this.alive && this.sit && this.sit.t > 0.6 ? 0.98 : !this.alive || this.lying ? 0.35 : this.crouch ? 1.18 : 1.8; }
  // altura a la que apunta un tirador situado en (sx,sy,sz): el pecho si se ve; si no, la parte que asoma
  // (la cabeza tras un parapeto bajo). Se cachea un momento por tirador
  aimZFrom(s) {
    const g = this.g, c = this._az || (this._az = new Map()), e = c.get(s); if (e && g.time - e.t < 0.3 && e.h === this.height) return e.z;
    const W = g.world, ez = s.eyeZ || 1.5; let z = this.torsoZ;
    if (!W.los(s.x, s.y, ez, this.x, this.y, z)) { const hz = this.height - 0.12; if (W.los(s.x, s.y, ez, this.x, this.y, hz)) z = hz; }
    c.set(s, { t: g.time, z, h: this.height }); return z;
  }
  // inclinarse: los pies no se mueven y de cintura para arriba el cuerpo va DE COSTADO, en perpendicular a donde se mira (ojos, arma,
  // cabeza y tronco; sin atravesar muros). Mirando hacia arriba o hacia abajo, E es la derecha de la pantalla y Q la izquierda; mirando a un
  // lado, la derecha y la izquierda del propio operador. El lado se decide al empezar a inclinarse y no cambia hasta soltar
  // desde dónde mira y dispara: su cabeza, o la tronera si va en una (pv, en el mundo; lo pone el vehículo)
  get lx() { return this.pv && this.veh ? this.pv[0] : this.x + (this.leanX || 0); }
  get ly() { return this.pv && this.veh ? this.pv[1] : this.y + (this.leanY || 0); }
  updateLean(dt) {
    const tgt = this.alive && !this.mount && !this.veh && !this.trans && !this.downed && !this.sprint ? this.leanT || 0 : 0;
    // muelle amortiguado: arranca y frena con suavidad, como un cuerpo con peso
    let L = this.lean || 0, V = this.leanV || 0; const n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n; for (let i = 0; i < n; i++) { V += ((tgt - L) * 170 - V * 25) * h; L += V * h; } this.lean = L; this.leanV = V;
    if (tgt && (tgt !== this.leanK || !this.leanS)) { this.leanK = tgt; this.leanS = Math.abs(Math.sin(this.aim)) > 0.7 ? (Math.sin(this.aim) < 0 ? 1 : -1) : 1; }
    if (Math.abs(L) < 0.01 && !tgt) { this.leanK = this.leanS = 0; this.lean = this.leanV = this.leanX = this.leanY = 0; return; }
    const sg = Math.sign(L) * (this.leanS || 1), ux = -Math.sin(this.aim) * sg, uy = Math.cos(this.aim) * sg, W = this.g.world, want = Math.min(1, Math.abs(L)) * 0.42, z = this.crouch ? 0.95 : 1.4;
    let lim = want; for (let s = 0.05; s <= want + 0.14; s += 0.05) { const i = W.idx(this.x + ux * s, this.y + uy * s); if (i < 0 || W.solidAt(i, z)) { lim = Math.max(0, s - 0.16); break; } }
    { const l = this.g.doors && this.g.doors.leafHit(this.x, this.y, z, this.x + ux * (want + 0.14), this.y + uy * (want + 0.14), z); if (l) lim = Math.min(lim, Math.max(0, l.t * (want + 0.14) - 0.16)); }
    const q = Math.min(want, lim); this.leanX = ux * q; this.leanY = uy * q;
  }
  get torsoZ() { return this.zs ? this.zs[0] * 0.45 + this.zs[1] * 0.55 : this.sit && this.sit.t > 0.6 ? 0.52 : this.downed ? 0.25 : this.crouch ? 0.78 : 1.28; }
  // ---------------- movimiento con inercia y colisión con la rejilla
  move(dt, tvx, tvy, acc = 14, dec = 18) {
    if (this.veh || this.trans) return; if (this.mount) { this.speed = 0; this.vx = this.vy = 0; return; }
    this.px = this.x; this.py = this.y; if (!this.downed && this.g.time < (this.fallT || 0)) { tvx = tvy = 0; dec = 6; this.sprint = this.ads = false; } // derribado: resbala y tarda en levantarse
    if (tvx || tvy) { const W0 = this.g.world, c = this.g.terr && this.g.terr.kz ? W0.idx(this.x, this.y) : -1; if (c >= 0 && W0.gmat[c] === 16) { const k = W0.gvar[c] > 40 ? 0.58 : 0.78; tvx *= k; tvy *= k; } } // vadeando
    const ax = tvx - this.vx, ay = tvy - this.vy, al = Math.hypot(ax, ay), maxA = ((tvx || tvy) ? acc : dec) * dt;
    if (al > maxA) { this.vx += (ax / al) * maxA; this.vy += (ay / al) * maxA; } else { this.vx = tvx; this.vy = tvy; }
    if (!this.vx && !this.vy && !this.isPlayer && this.g.stream && (this.stl = (this.stl | 0) + 1) & 7) { this.speed = 0; return; } // quieto: basta mirar de vez en cuando si algo le empuja
    const sub = Math.max(1, Math.ceil(Math.hypot(this.vx, this.vy) * dt / 0.07)); for (let s = 0; s < sub; s++) { this.x += (this.vx * dt) / sub; this.y += (this.vy * dt) / sub; this.collide(); }
    this.speed = Math.hypot(this.x - this.px, this.y - this.py) / dt;
    const W = this.g.world; this.x = clamp(this.x, 0.4, W.wm - 0.4); this.y = clamp(this.y, 0.4, W.hm - 0.4);
    // pisadas
    if (this.speed > 0.3) { this.stepD += this.speed * dt; const stride = (this.strd = this.k9 ? this.gait : strideOf(this)); if (this.stepD > stride) { this.stepD = 0; this.onStep(); } }
  }
  collide(noVeh) {
    if (!noVeh && this.g.vehicles.list.length) this.g.vehicles.blockActor(this); if (this.g.doors && this.g.doors.L.length) this.g.doors.blockActor(this);
    const W = this.g.world, r = this.r, inv = 8;
    for (let it = 0; it < 2; it++) { let hit = false;
      const x0 = Math.floor((this.x - r) * inv), x1 = Math.floor((this.x + r) * inv), y0 = Math.floor((this.y - r) * inv), y1 = Math.floor((this.y + r) * inv);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const q = W.at(cx, cy); if (q < 0 ? W.inMap(cx, cy) : W.block[q]) {} else continue; // sin cargar: no se pisa
        const bx = clamp(this.x, cx / inv, (cx + 1) / inv), by = clamp(this.y, cy / inv, (cy + 1) / inv);
        let dx = this.x - bx, dy = this.y - by, d = Math.hypot(dx, dy);
        if (d < r) { hit = true; if (d < 1e-5) { dx = this.x - (cx + 0.5) / inv; dy = this.y - (cy + 0.5) / inv; d = Math.hypot(dx, dy) || 1; } const push = r - d; this.x += (dx / d) * push; this.y += (dy / d) * push; }
      } if (!hit) break;
    }
    // separación entre personajes
    for (const o of near(this.g, this.x, this.y, 0.5)) { if (o === this || !o.alive || o.veh || o.trans) continue; const dx = this.x - o.x, dy = this.y - o.y, d = Math.hypot(dx, dy); if (d < 0.5 && d > 1e-4) { const ours = this.g.case && o.team === 0 && this.team === 0 && !o.captive, R0 = ours && (this.human || o.human) ? 0.3 : 0.5; if (d > R0) continue; const p = (R0 - d) * 0.5; this.x += (dx / d) * p; this.y += (dy / d) * p; } }
  }
  onStep() {
    const g = this.g, W = g.world, i = W.idx(this.x, this.y); if (i < 0) return;
    const gm = W.gmat[i]; let surf = STEP[gm]; if (W.debris[i]) surf = 'glass';
    // paso lento (caminando con cuidado): casi tan silencioso como agachado
    const slow = !this.sprint && this.speed < 1.3, loud = this.crouch ? (slow ? 0.22 : 0.32) : this.sprint ? 1 : slow ? 0.34 : 0.62;
    // cuanto más se carga, más pesa la pisada y más suena el equipo: ligero se pisa con menos ruido; con 45 kg, casi el doble
    const kn = loadNoise(this, g.time); g.audio?.step(surf, this.x, this.y, Math.min(1.25, loud * (0.55 + 0.45 * kn)), this.isPlayer, this.sprint, kn);
    g.noise(this.x, this.y, (this.crouch ? (slow ? 2 : 3) : this.sprint ? 16 : slow ? 3.5 : 7) * kn, 'step', this);
    // la huella apunta hacia donde mira la cadera, que no siempre es hacia donde anda (de lado, de espaldas)
    this.foot = -this.foot; const mv = Math.atan2(this.vy, this.vx), rv = Math.abs(angDiff(mv, this.aim)) > 1.9, ang = this.aim + clamp(angDiff(rv ? mv + Math.PI : mv, this.aim), -0.85, 0.85); g.fx.footprint(this.x, this.y, ang, this.foot, this.bloody, kgOf(this), this, this.sprint); if (this.sprint && gm === GM.SAND) g.fx.dustStep(this.x, this.y, 0xc8b08a);
    this.bloody *= 0.9;
    if (g.fx.pools) for (const p of g.fx.pools) if ((p.x - this.x) ** 2 + (p.y - this.y) ** 2 < p.r * p.r) this.bloody = 1;
  }
  // ---------------- arma
  // ---------------- acciones animadas (vendar, cambiar de arma, abrir puertas...)
  startAct(type, dur, o = {}) { if (this.act && (this.act.type === 'bandage' || this.act.type === 'aid') && type !== 'bandage' && type !== 'aid') return false; this.act = Object.assign({ type, t: 0, dur }, o); return true; }
  gesture(type, o) { return gesture(this, type, o); }
  updateAct(dt) {
    if (this.act && this.act.soft) drop(this); const A = this.act; if (!A) return;
    const t9 = A.t; A.t += dt / A.dur; if (A.care) { careCues(this.g, this, A, t9 || -1, A.t); settle(this, dt); if (A.hook && A.t >= A.hook[0]) { const h = A.hook[1]; A.hook = null; h(); } } else if (A.type === 'cuff' && A.target) settle(this, dt); if (A.cycle) A.cyc = (A.cyc || 0) + dt / A.cycle;
    while (A.cues && A.cues.length && A.t >= A.cues[0][0]) { const [, k, v] = A.cues.shift(); this.g.audio?.foley(k, this.x, this.y, v); }
    if (A.mid && A.t >= 0.5) { const f = A.mid; A.mid = null; f(); }
    if (A.t >= 1) { if (A.loop) { A.t = 0; return; } this.act = null; A.done && A.done(); }
  }
  get busy() { return !!this.act && (this.act.type === 'bandage' || this.act.type === 'aid' || this.act.type === 'switch' || this.act.type === 'extract' || this.act.type === 'mortar' || this.act.two); }
  // visor nocturno: va en el soporte del casco. Bajarlo o subirlo lleva una mano y algo más de medio segundo
  get goggles() { return this.team === 0 && !this.captive && this.kit.head === 'helmet' && !!this.kit.headset && !!this.health.helmet; }
  toggleNvg(on = !this.nvg) { if (!this.goggles || !this.alive || this.downed || on === !!this.nvg || (this.act && !this.act.soft) || this.gun.reload >= 0) return false; this.g.audio?.foley('selector', this.x, this.y, 0.5); this.act = { type: 'nvg', t: 0, dur: 0.75, on, mid: () => { this.nvg = on; this.g.audio?.foley(on ? 'nvg_on' : 'nvg_off', this.x, this.y, 0.9); } }; return true; }
  // vendaje propio o de un compañero tendido; tapona la hemorragia más grave
  startBandage(target = this) {
    if (this.g.case && this.sp && this.sp.crim) return false; // un sospechoso herido no se venda
    if (!this.alive || !target.alive || !target.health.bleeds.length || this.bandages <= 0 || this.busy) return false;
    const worst = target.health.bleeds.slice().sort((p, q) => q.rate - p.rate)[0], self = target === this;
    if (this.gun.reload >= 0) this.gun.reload = -1;
    this.act = { type: self ? 'bandage' : 'aid', t: 0, dur: self ? 3.4 : 4.2, part: worst.part, target, ...care(this, 'bandage'),
      done: () => { if (target.alive && this.alive) { this.bandages--; target.health.bandage(); this.onBandaged && this.onBandaged(target); } } };
    return true;
  }
  // tratar una zona (propia o de un compañero) con un objeto del inventario
  startTreat(target, item, part, onDone) {
    if (!this.alive || !target.alive || this.busy || !item || (item.uses !== undefined && item.uses <= 0)) return false;
    const chk = target.health.canTreat(item.def.med, part); if (!chk.ok) return false;
    if (this.gun.reload >= 0) this.gun.reload = -1; const self = target === this, k = this.role === 'medic' ? 0.6 : 1;
    this.act = { type: self ? 'bandage' : 'aid', t: 0, dur: item.def.time * k * (self ? 1 : 1.15), part, target, ...care(this, item.def.med),
      done: () => { if (!target.alive || !this.alive) return; const msg = applyTreat(target, item.def.med, part); this.medUsed = (this.medUsed || 0) + 1; if (this.inv) this.inv.consume(item); else if (item.uses !== undefined) item.uses--;
        // en red, quien recibe la cura está en otra máquina: se le envía (aquí se ve al momento en su espejo)
        if (target.remote) this.g.net?.sendTreat(target, item.def.med, part, this);
        onDone && onDone(msg); } };
    return true;
  }
  // granada de mano: sacar la anilla, echar el brazo atrás y soltar a mitad del gesto
  // id: 'frag' o 'stun'; sin decirlo, la que haya
  throwGrenade(tx, ty, id) {
    if (!this.alive || this.busy || this.downed || this.mount || this.trans || (this.veh && (this.pv || !this.g.vehicles.canFire(this)))) return false;
    let it = null; if (this.inv) { it = this.inv.find((i) => (id ? i.def.id === id : tirable(i))); if (!it || !tirable(it)) return false; } else if (!(this.grenades > 0)) return false;
    if (this.gun.reload >= 0) this.gun.reload = -1;
    this.g.audio?.play('gren_pin', this.x, this.y, { gain: 0.7, wet: 0.2 });
    this.act = { type: this.crouch && Math.hypot(tx - this.x, ty - this.y) < 12 ? 'throwlow' : 'throw', t: 0, dur: 0.85, mid: () => { if (!this.alive) return; if (it) this.inv.consume(it); else this.grenades--; this.g.explosives.throwGrenade(this, tx, ty, it && (it.def.id === 'stun' || it.def.id === 'cs') ? it.def.id : 'frag'); } };
    return true;
  }
  // onda expansiva: daño repartido por todo el cuerpo, más fracturas y hemorragias cerca
  blast(k, sx, sy, owner) {
    if (!this.alive || this.god || this.ghost) return; if (this.remote) { if (this.g.net?.isHost) this.g.net.remoteBlast(this, k, sx, sy, owner); return; } const H = this.health, dx = this.x - sx, dy = this.y - sy, d = Math.hypot(dx, dy) || 1;
    const T = { head: 30, thorax: 75, stomach: 60, armL: 40, armR: 40, legL: 55, legR: 55 };
    for (const p in T) H.p[p] -= T[p] * k * (this.downed ? 0.7 : 1);
    if (k > 0.25) { const pt = RNGG.next() < 0.5 ? 'stomach' : RNGG.next() < 0.5 ? 'legL' : 'legR', rate = 5 + 10 * k, ex = H.bleeds.find((b) => b.part === pt); if (ex) { ex.rate = Math.max(ex.rate, rate) + Math.min(ex.rate, rate) * 0.4; ex.heavy = ex.heavy || k > 0.45; } else H.bleeds.push({ part: pt, rate, heavy: k > 0.45, n: 1, age: 0 }); if (RNGG.next() < k) H.frac.add(RNGG.next() < 0.5 ? 'legL' : 'legR'); }
    H.pain = Math.min(1, H.pain + k); this.supp = 1;
    this.lastHit = { boom: 1, part: 'thorax', E: 3000 * k, dx: dx / d, dy: dy / d, pen: true }; this.lastHitFrom = [sx, sy];
    if (H.p.head <= 0 || H.p.thorax <= 0) { H.dead = true; H.cause = 'explosión'; }
    if (this.act) this.act = null;
    this.onHit && this.onHit({ pen: true, prot: '', part: 'thorax', dmg: 60 * k }, owner);
    if (H.dead) this.die(Math.atan2(dy, dx), owner);
  }
  switchGun(i) {
    if (i === this.gi || i >= this.guns.length || this.gun.reload >= 0 || this.busy) return; this.glMode = false;
    this.g.audio?.foley('switch', this.x, this.y, 0.8); this.gun.cd = 0.6;
    const same = (this.guns[i].w.draw || this.guns[i].id) === (this.gun.w.draw || this.gun.id);
    this.act = { type: 'switch', t: 0, dur: same ? 0.3 : 0.55, mid: () => { this.gi = i; this.gun.cd = 0.3; } };
  }
  // ---------------- inventario: armas desde las ranuras, cargadores reales
  setInventory(inv) { this.inv = inv; this.gunsFromInv(); this.syncMags(); }
  gunsFromInv() {
    const S = this.inv.slots, list = [];
    if (S.primary) { list.push(S.primary.gun); }
    if (S.sidearm) list.push(S.sidearm.gun);
    if (S.launcher) list.push(S.launcher.gun);
    if (S.primary && S.primary.def.gun === 'm4gl') { S.primary.gl = S.primary.gl || makeGun('m203', 1); S.primary.gun.gl = S.primary.gl; }
    if (!S.primary || !S.primary.gun.gl) this.glMode = false;
    const cur = this.guns && this.guns[this.gi]; this.guns = list.length ? list : [makeGun('g19', 1)];
    this.gi = Math.max(0, this.guns.indexOf(cur));
    this.health.helmet = S.helmet ? 1 : 0; this.health.plateClass = S.armor ? 3 : 0; if (!S.armor) this.health.plate = 0; else if (!this.health.plate && !this._plateGone) this.health.plate = 100;
  }
  // tubos AT4: índice del arma, cuántos quedan, y cambiar el que va listo por otro de los que lleva
  get tube() { return this.guns.findIndex((q) => q.id === 'at4'); }
  get tubes() { const i = this.tube; return i < 0 ? 0 : this.guns[i].chamber + this.guns[i].mags.length; }
  swapTube(type) {
    const G = this.guns[this.tube]; if (!G || !this.inv || G.reload >= 0 || G.ammo === type && G.chamber) return !!G && G.ammo === type && !!G.chamber; const it = this.inv.all().find((q) => q.def.magType === 'at4' && q.ammo === type); if (!it) return false; const p = it.parent, x = it.x, y = it.y, r = it.rot; p.remove(it); if (G.chamber) { const o = mkItem('at4t', { ammo: G.ammo }); p.place(o, x, y, r) || this.inv.add(o); } G.ammo = type; G.chamber = 1; G.mag = 0; G.cd = 1.1; this.g.audio?.foley('switch', this.x, this.y, 0.9); this.syncMags(); return true;
  }
  // el tubo gastado se tira; si queda otro, se prepara; si no, vuelve al fusil
  tubeSpent() {
    const g = this.g; g.later(0.7, () => { const i = this.tube; if (i < 0 || !this.alive || this.guns[i].chamber) return; this.syncMags(); if (this.guns[i].mags.length) { if (this.gi === i) this.startReload(); return; } const gi = this.gi === i; if (this.inv && this.inv.slots.launcher) { this.inv.slots.launcher = null; const P = this.guns[0]; if (gi) this.act = null; this.gunsFromInv(); this.syncMags(); if (gi) { this.gi = Math.max(0, this.guns.indexOf(P)); this.gun.cd = 0.6; g.audio?.foley('switch', this.x, this.y, 0.8); } } else if (gi) this.switchGun(0); if (this.isPlayer) g.hud?.toast('No quedan tubos AT4'); });
  }
  syncMags() { if (!this.inv) return; for (const gun of this.guns.concat(this.guns.filter((q) => q.gl).map((q) => q.gl))) { if (gun.w.tube) { const n = this.inv.shellCount('12g'); gun.mags = n ? [n] : []; } else if (gun.w.magType) gun.mags = this.inv.mags(gun.w.magType); } }
  get grenadeCount() { return this.inv ? this.inv.count(tirable) : this.grenades || 0; }
  // fast: de emergencia. El cargador puesto se tira al suelo, con lo que le quede, y se gana casi un tercio del tiempo
  startReload(fast = false) { if (this.downed && !this.seated) return false;
    const gun = this.gun; if (this.inv && !gun.w.mounted) this.syncMags();
    if (gun.reload >= 0 || !gun.mags.length || this.busy) return false;
    // escopeta de tubo: cartucho a cartucho hasta llenar (disparar interrumpe la carga)
    if (gun.w.tube) { if (gun.mag + gun.chamber >= gun.w.mag + 1) return false; gun.empty = gun.chamber === 0; gun.reload = 0; gun.reloadDur = gun.w.shellT * (gun.empty ? 1.6 : 1); gun._stage = 9; gun.tubeLoad = true; gun.fast = 0; gun.fum = null; gun.plan = planSlip(this); return true; }
    // un tubo, una granada (o un cohete): con ella dentro no cabe otra. Solo se cambia si se ha elegido otra a mano en el inventario
    if (gun.w.launcher && gun.chamber + gun.mag > 0 && !(gun.id === 'm203' && this.inv && this.inv.nextMag && this.inv.nextMag.parent && this.inv.nextMag.def.magType === gun.w.magType && this.inv.nextMag.ammo !== gun.ammo)) return false;
    if (gun.w.auto || gun.mag >= gun.w.mag) return false; // el cañón de una torre lo carga su máquina
    gun.empty = gun.chamber === 0; gun.reload = 0; gun.fast = fast && canRush(gun) ? 1 : 0; gun.fum = null; gun.reloadDur = (gun.empty ? gun.w.empty : gun.w.tac) * (gun.fast ? RUSH : 1); gun._stage = 0; gun.plan = planSlip(this); gun.seen = null; if (this.act && this.act.type === 'magchk') this.act = null; if (gun.id === 'm203' && gun.empty) this.g.fx.casing(this.x, this.y, this.aim, 'm203', null); // la vaina de 40 mm sale al abrir
    return true;
  }
  // ya recargando, se decide que no hay tiempo: lo que tenga en la mano, al suelo
  rushReload() { const gun = this.gun; if (gun.reload < 0 || gun.reload > 0.3 || gun.fast || gun.fum || gun.tubeLoad || !canRush(gun)) return false; gun.fast = 1; gun.reloadDur *= RUSH; gun.plan = planSlip(this); if (gun.plan && gun.plan.at <= gun.reload) gun.plan = null; if (gun._stage === 1 && !gun.empty) this.shedMag(); return true; }
  shedMag() {
    const gun = this.gun, c = Math.cos(this.aim), s = Math.sin(this.aim), x = this.x + c * 0.4 + s * 0.1, y = this.y + s * 0.4 - c * 0.1, own = !!this.inv && gun.mag > 0; this.g.fx.magDrop(this.x + c * 0.3, this.y + s * 0.3, this.aim, own);
    if (own) this.g.later(0.45, ((it) => () => this.g.loot.drop(x, y, it))(mkItem(gun.magDef || MAGITEM[gun.w.magType], { count: gun.mag, ammo: gun.ammo }))); gun.mag = 0;
  }
  // sacar el cargador a medias, sopesarlo y volver a meterlo: se sabe más o menos por dónde va, no cuántas quedan
  checkMag() {
    const gun = this.gun; if (!canCheck(gun) || gun.reload >= 0 || gun.jam || this.busy || this.mount || this.downed || (this.act && !this.act.soft)) return false; const s = { m4gl: 'm4' }[gun.id] || gun.id, belt = gun.w.barrel, tube = gun.w.tube;
    if (gun.id === 'm203') { this.act = { type: 'magchk', t: 0, dur: 1.35, soft: 1, cues: [[0.06, 'rl_m203_open', 0.9], [0.72, 'rl_m203_shut', 0.9]], mid: () => { gun.seen = { k: rough(gun.chamber + gun.mag, 1), t: this.g.time }; } }; return true; } // solo abrir el tubo, mirar y cerrarlo
    this.act = { type: 'magchk', t: 0, dur: belt ? 1.5 : tube ? 1.3 : 1.55, soft: 1, cues: belt ? [[0.12, 'cloth', 0.4], [0.35, 'gear', 0.4], [0.75, 'gear', 0.25]] : tube ? [[0.2, 'cloth', 0.35], [0.45, 'clip_on', 0.35]] : [[0.05, 'cloth', 0.35], [0.24, `rl_${s}_out`, 0.7], [0.78, `rl_${s}_in`, 0.8]], mid: () => { gun.seen = { k: rough(gun.mag, gun.w.mag), t: this.g.time }; } }; return true;
  }
  // falla algo con las manos: el resto de la recarga espera. A veces falla dos veces
  slip(dt) {
    const gun = this.gun, F = gun.fum, u0 = F.u; F.u += dt / F.d; const lost = slipCues(this.g, this, gun, F.k, u0, F.u);
    if (lost && !gun.tubeLoad) { if (this.inv) { const it = this.inv.bestMag(gun.w.magType, gun.prefAmmo || gun.ammo); if (it && gun.mags.length > 1) { const c = Math.cos(this.aim), s = Math.sin(this.aim), x = this.x + c * 0.42 + s * 0.2, y = this.y + s * 0.42 - c * 0.2; it.parent.remove(it); this.g.later(0.4, () => this.g.loot.drop(x, y, it)); this.syncMags(); } } else if (gun.mags.length > 1) gun.mags.pop(); }
    if (F.u < 1) return; if (F.n < 1 && F.k !== 1 && planSlip(this, 0.55)) { F.u = 0; F.n++; return; } gun.fum = null;
  }
  // el cañón topa con algo: primero se encoge el arma contra el hombro y, si no basta, se levanta. Así no se dispara
  updateWall(dt) {
    const gun = this.gun, off = !this.alive || this.unarmed || this.k9 || this.mount || this.veh || this.trans || this.ride || this.carry || this.mort || this.lying || this.sit || this.overT || this.overK > 0 || (this.low && !this.ads) || this.speed > 4; let up = 0, tk = 0;
    if (!off) { const R = outOf(gun); if ((this.wlT = (this.wlT || 0) - dt) <= 0) { this.wlT = 0.06; this.wlD = wallGap(this.g.world, this.lx, this.ly, this.aim, this.muzzleZ, R, SM.GLASS); } const o = R - (this.wlD ?? 9), slack = isPistol(gun.id) ? 0.17 : 0.13; tk = clamp(o / slack, 0, 1); up = o > (this.wallUp ? slack * 0.55 : slack) ? 1 : 0; }
    this.wallUp = up; this.wall = clamp(this.wall + clamp(up - this.wall, -dt * 4.5, dt * 6), 0, 1); this.tuck += clamp(tk - this.tuck, -dt * 7, dt * 7);
  }
  updateGun(dt) {
    if (this.nvg && !this.goggles && !this.remote) this.nvg = false; // sin casco no hay dónde llevar el visor
    this.updateAct(dt); this.updateLean(dt); this.updateOver(dt); this.updateWall(dt);
    for (const q of this.guns) { coolGun(q, dt); if (q.gl) coolGun(q.gl, dt); } if (this.mount) coolGun(this.mount.gun, dt);
    { const G = this.gun, h = hotOf(G), q = this.g.time - this.lastShot; if (h > 0.45 && this.alive) { this.g.fx.barrelSmoke(this, h, dt, q); if (h > 0.5 && q > 1.4 && RNGG.next() < dt * h * 1.5) this.g.audio?.foley('hot_tick', this.x, this.y, 0.25 + h * 0.35); } } // humea y, al enfriarse, el metal chasca
    const gun = this.gun, w = gun.w; gun.cd -= dt; gun.bloom = Math.max(0, gun.bloom - dt * 0.05 - gun.bloom * dt * 3); gun.recoil = Math.max(0, gun.recoil - dt * 9);
    if (gun.reload >= 0 && gun.fum) this.slip(dt);
    else if (gun.reload >= 0) {
      const t0 = gun.reload; gun.reload += dt / gun.reloadDur; if (gun.plan && gun.reload >= gun.plan.at) { gun.reload = gun.plan.at; gun.fum = { k: gun.plan.k, d: gun.plan.d, u: 0, n: 0 }; gun.plan = null; } const t = gun.reload; playCues(this.g.audio, gun, t0, t, this.x, this.y);
      if (gun._stage === 0 && t > 0.12) { gun._stage = 1; if (gun.fast && !gun.empty) this.shedMag(); else if (gun.w.magType && !gun.w.launcher && !gun.w.rocket && (gun.empty || this.isPlayer === false) && !gun.w.mounted) this.g.fx.magDrop(this.x + Math.cos(this.aim) * 0.3, this.y + Math.sin(this.aim) * 0.3, this.aim); }
      if (gun.tubeLoad) { if (t >= 1) { gun.reload = -1; const box = this.inv && this.inv.shells('12g', gun.prefAmmo || gun.ammo);
          if (box) { const first = gun.mag + gun.chamber === 0; this.inv.consume(box, 1); const bt = box.ammo || box.def.ammo; if (first || gun.chamber === 0) { gun.chamber = 1; gun.ammo = bt; } else gun.mag++; if (first) gun.ammo = bt; }
          this.syncMags(); if (box && gun.mag + gun.chamber < gun.w.mag + 1 && gun.mags.length) { gun.empty = false; gun.reload = 0; gun.reloadDur = gun.w.shellT; gun.plan = planSlip(this); } else gun.tubeLoad = false; }
      } else if (t >= 1) {
        gun.reload = -1;
        if (this.inv && !gun.w.mounted) {
          // saca el mejor cargador del chaleco/bolsillos (o de la mochila) y guarda el viejo en su hueco
          const it = this.inv.bestMag(gun.w.magType, gun.prefAmmo || gun.ammo);
          if (it) { const parent = it.parent, px = it.x, py = it.y, pr = it.rot; parent.remove(it); const nm = it.count;
            if (!gun.empty && gun.mag > 0 && !gun.w.launcher) { const old = mkItem(gun.magDef || MAGITEM[gun.w.magType], { count: gun.mag, ammo: gun.ammo }); if (!parent.place(old, px, py, pr)) this.inv.add(old); }
            if (gun.w.launcher && gun.chamber && !gun.empty) { this.inv.add(mkItem(gun.magDef || MAGITEM[gun.w.magType], { count: 1, ammo: gun.ammo })); gun.chamber = 0; } // la que había, de vuelta al chaleco
            gun.mag = nm; gun.magDef = it.def.id; if (it.ammo) gun.ammo = it.ammo; if (gun.chamber === 0 && gun.mag > 0) { gun.mag--; gun.chamber = 1; } }
          this.syncMags();
        } else {
          let best = 0; for (let k = 1; k < gun.mags.length; k++) if (gun.mags[k] > gun.mags[best]) best = k;
          const nm = gun.mags.splice(best, 1)[0]; if (!gun.empty && gun.mag > 0 && !gun.w.launcher) gun.mags.push(gun.mag);
          gun.mag = nm; if (gun.chamber === 0 && gun.mag > 0) { gun.mag--; gun.chamber = 1; }
        }
      }
    }
  }
  canFire() { const gun = this.gun; if (this.stagT > this.g.time) return false; if ((this.veh || this.trans) && (!this.veh || !this.g.vehicles.canFire(this))) return false; return this.alive && !this.lying && (this.overK === 0 || this.overK > 0.85) && gun.reload < 0 && gun.cd <= 0 && this.wall < 0.35 && !this.sprint && !(this.act && (FIXING.test(this.act.type) || this.act.type === 'glswap')); }
  // encasquillamiento: tirar del cerrojo, sacar el cartucho atascado y volver a alimentar
  startClear() {
    const gun = this.gun; if (!gun.jam || (this.act && FIXING.test(this.act.type)) || this.busy) return false;
    if (gun.reload >= 0) gun.reload = -1; const [bk, go] = boltKeys(gun);
    this.g.audio?.foley(bk, this.x, this.y, 0.9);
    this.act = { type: 'clear', t: 0, dur: (gun.w.barrel ? 2.4 : 1.5) * (this.isPlayer ? 1 : 1.2), mid: () => this.g.audio?.foley(go, this.x, this.y, 0.9),
      done: () => { gun.jam = false; gun.chamber = 0; if (gun.mag > 0) { gun.mag--; gun.chamber = 1; } this.g.fx.casing(this.x, this.y, this.aim, gun.id, null); } };
    return true;
  }
  // poner o quitar el supresor: el arma se recoge contra el cuerpo, la mano izquierda lo saca de la bolsa y lo enrosca en la boca del cañón. Quitarlo
  // es lo mismo al revés. Uno reventado se puede quitar, pero no volver a poner
  startCan() {
    const gun = this.gun, on = gun.sil ? 0 : 1; if (!CAN.has(gun.id) || (on && gun.cw >= 1) || this.busy || this.mount || this.downed || (this.act && !this.act.soft)) return false; if (gun.reload >= 0) gun.reload = -1;
    const T = CANT, d = (T.s1 - T.s0) / 3, turns = [0, 1, 2].map((k) => [T.s0 + d * k, 'can_turn', 0.8]), cues = on ? [[0.1, 'gear', 0.5], [T.at - 0.01, 'can_tap', 0.8], ...turns, [T.s1, 'can_lock', 1]] : [[1 - T.end, 'can_lock', 0.8], ...turns.map(([, k, v], i) => [1 - T.s1 + d * i, k, v]), [1 - T.s0, 'can_off', 0.8], [0.88, 'gear', 0.45]];
    this.act = { type: on ? 'canon' : 'canoff', t: 0, dur: (isPistol(gun.id) ? 2.3 : gun.id === 'mk14' ? 2.95 : 2.75) * (on ? 1 : 0.92), cues, done: () => { gun.sil = on; } }; return true;
  }
  // montar o quitar la empuñadura (grip), el láser (las) o la linterna infrarroja (ilu), con las manos y sin prisa
  startFit(p) {
    const gun = this.gun, on = gun[p] ? 0 : 1; if (!(p === 'grip' ? GRIP : RAIL).has(gun.id) || this.busy || this.mount || this.downed || (this.act && !this.act.soft)) return false; if (gun.reload >= 0) gun.reload = -1;
    this.act = { type: 'barrel', n: on ? 'Montando' : 'Desmontando', t: 0, dur: 2.2, cues: on ? [[0.1, 'gear', 0.5], [0.45, 'can_turn', 0.6], [0.85, 'clip_on', 0.9]] : [[0.1, 'clip_off', 0.9], [0.4, 'can_turn', 0.6], [0.8, 'gear', 0.5]], done: () => { gun[p] = on; } }; return true;
  }
  // láser y linterna infrarrojos encendidos ahora mismo (1 láser, 2 linterna, 3 los dos)
  get irOn() { return this.ir && this.alive && !this.downed && !this.mount && !this.veh && !this.trans && !this.ride ? this.ir & (this.remote ? 3 : irBits(this.primary)) : 0; }
  cycleIr() { const b = irBits(this.primary), L = [0, 1, 3, 2].filter((v) => v === 0 || (v & b) === v).filter((v) => v !== 2 || !(b & 1)), k = L.indexOf(this.ir || 0); this.ir = L[(k + 1) % L.length]; this.g.audio?.foley('ir_click', this.x, this.y, 0.7); return this.ir; }
  // cambio de cañón (ametralladoras de cinta): el de repuesto entra frío
  startBarrel() {
    const gun = this.gun; if (!gun.w.barrel || gun.w.mounted && !this.mount || gun.heat < 0.3 || this.busy || (this.act && FIXING.test(this.act.type))) return false;
    if (gun.reload >= 0) gun.reload = -1; this.g.audio?.foley('switch', this.x, this.y, 0.9);
    this.act = { type: 'barrel', t: 0, dur: 5.2, mid: () => this.g.audio?.foley('rl_pkm_on', this.x, this.y, 0.8), done: () => { gun.heat = 0.08; gun.hot = false; gun.jam = false; } };
    return true;
  }
  // dispara una bala; spread en radianes; aimZ = altura objetivo; aimDist = distancia al punto apuntado
  // free: apunta a un sitio, no a alguien
  fire(spread, aimZ, aimDist, free = false) {
    const gun = this.gun, w = gun.w, g = this.g; if ((this.downed && !this.seated) || this.stagT > g.time) return false; if ((this.veh || this.trans) && !(this.veh && g.vehicles.canFire(this))) return false;
    if (this.wall > 0.35 && !this.mount && !this.veh) return false;
    if (gun.jam || gun.hot) { if (gun.cd <= 0) { gun.dry = 1; g.audio?.foley(dryKey(gun), this.x, this.y, 0.8); gun.cd = 0.35; } if (!this.isPlayer) { if (gun.jam) this.startClear(); else if (w.barrel && gun.heat > 0.85) this.startBarrel(); } return false; }
    if (this.act && this.act.soft) this.act = null; // disparar está por delante de cualquier gesto
    if (gun.chamber === 0 && this.isPlayer && !this.trgUp && (gun.dry || lockKey(gun))) return false; // sin soltar el gatillo no hay otro chasquido
    if (gun.chamber === 0) { this.trgUp = false; g.audio?.foley(dryKey(gun), this.x, this.y, 0.9); gun.cd = 0.25; return false; } gun.dry = 0;
    gun.chamber = 0; if (gun.mag > 0) { gun.mag--; gun.chamber = 1; }
    gun.cd = 60 / w.rpm;
    // calor del cañón: más dispersión en caliente, riesgo de encasquillamiento y, al límite, el arma deja de disparar
    gun.heat = Math.min(1, (gun.heat || 0) + w.heat * (gun.sil ? 1.3 : 1)); const sil = quiet(gun), burst = gun.sil && canShot(gun); spread *= (1 + Math.max(0, gun.heat - 0.4) * 1.5) * (gun.sil && gun.cw >= 1 ? 1.7 : 1);
    if (gun.heat >= 1 && !w.mounted) gun.hot = true;
    if (gun.heat > 0.65 && RNGG.next() < (gun.heat - 0.65) * (w.barrel ? 0.025 : 0.05)) gun.jam = true;
    // error de altura del tirador: crece con la distancia, así que a lo lejos parte de las balas pegan en la cobertura baja
    if (!w.launcher) aimZ += RNGG.gauss() * (0.05 + Math.min(aimDist, 150) * 0.0042) * (this.mount ? 0.45 : this.ads ? 0.8 : 1);
    if (w.rocket) { // RPG-7: cohete casi recto, con chorro trasero
      const a0 = this.aim + RNGG.gauss() * spread * 0.6; const T = this.mount && this.mount.muzzle ? this.mount : null; if (T) { const q = Math.max(6, aimDist - T.len), k = T.pitch(free ? T.sight(a0, aimDist, (aimZ - T.z) / q) : (aimZ - T.z) / q); g.explosives.rocket(this, a0, q, T.z, T.z + k * q, gun.ammo, T.muzzle); T.recoil = 1; T.tell(); if (this.isPlayer) g.fx.shake(0.25); } else g.explosives.rocket(this, a0, aimDist, this.muzzleZ + 0.1, aimZ, gun.ammo);
      gun.recoil = 1; this.lastShot = g.time; if (gun.id === 'at4') this.tubeSpent(); return true;
    }
    if (w.launcher) { // M203: la granada sale hacia el punto apuntado con arco
      const a0 = this.aim + RNGG.gauss() * spread * 0.6; g.explosives.launch(this, a0, aimDist * (1 + RNGG.gauss() * 0.04), this.muzzleZ);
      g.fx.dustStep(this.x + Math.cos(this.aim) * 0.9, this.y + Math.sin(this.aim) * 0.9, 0xb0aca4); gun.recoil = 1; this.lastShot = g.time; return true;
    }
    const a = this.aim + (RNGG.gauss() * 0.75) * spread, M = this.mount;
    const mz = M ? M.z : this.muzzleZ, L = M ? M.len : this.pv && this.veh ? 0.15 : (gun.id === 'pkm' ? 1.2 : isPistol(gun.id) ? 0.45 : 0.9) + (gun.sil ? 0.16 : 0);
    const ox = M ? M.x : this.lx, oy = M ? M.y : this.ly;
    const mx = ox + Math.cos(this.aim) * L, my = oy + Math.sin(this.aim) * L;
    // inclinación hacia el punto apuntado; de cerca puede ser mucha (un agachado a un metro está muy por debajo del arma)
    let slope = clamp((aimZ - mz) / Math.max(aimDist - 0.35, 0.3), aimDist < 4 ? -1.6 : -0.3, aimDist < 4 ? 0.6 : 0.2) + RNGG.gauss() * spread * 0.35;
    if (M && free) slope = M.sight(a, aimDist, slope);
    slope += holdover(w, aimDist); if (M && M.pitch) slope = M.pitch(slope);
    const wb = ammoW(w, gun.ammo), np = wb.pellets || 1; gun._n = (gun._n || 0) + 1; const pel = [], bx = ox + Math.cos(this.aim) * (M ? 0.5 : 0.35), by = oy + Math.sin(this.aim) * (M ? 0.5 : 0.35);
    for (let k = 0; k < np; k++) { const pa = np > 1 ? a + RNGG.gauss() * (w.choke || 0.04) : a, ps = np > 1 ? slope + RNGG.gauss() * (w.choke || 0.04) * 0.5 : slope, n = np > 1 ? 1 + k : gun._n;
      g.ballistics.fire(this, wb, bx, by, mz, pa, ps, n); pel.push([+pa.toFixed(5), +ps.toFixed(5), n]); }
    const heavy = w.snd === 'dshk' || w.snd === 'm2', mf = heavy ? 'pkm' : gun.id === 'pkm_t' || gun.id === 'm240_t' || gun.id === 'pkt' ? 'pkm' : gun.id;
    g.fx.muzzle(mx, my, this.aim, mf, sil, this);
    if (g.net) g.net.localFire(this, { w: gun.id, am: gun.ammo, ox: +bx.toFixed(3), oy: +by.toFixed(3), z: +mz.toFixed(3), mx: +mx.toFixed(2), my: +my.toFixed(2), a: +this.aim.toFixed(4), p: pel, mf, mf2: M && heavy ? 'pkm' : 0, mt: M ? M.id : -1, st: !!w.steel, snd: w.snd || gun.id, sl: sil || undefined });
    if (M) { if (!M.list || M.sel === 0) M.recoil = 1; /* con la coaxial, el cañón no retrocede */ if (heavy) { g.fx.muzzle(mx, my, this.aim, 'pkm', 0, this); if (this.isPlayer) g.fx.shake(0.06); } }
    if (!w.launcher && !w.rocket && !w.air && gun.id !== 'pkt') g.fx.casing(ox, oy, this.aim, gun.id, (x, y, ...q) => g.audio?.casing(x, y, g.world.groundAt(x, y), ...q));
    g.audio?.gunshot(w.snd || gun.id, mx, my, mz, this.isPlayer, sil);
    g.noise(mx, my, loudOf(gun), 'shot', this);
    // un disparo bajo techo ensordece a los que están en la misma habitación (los oídos del jugador, en el motor de sonido). La milicia no lleva protección
    if ((!g.net || g.net.isHost) && g.world.roofed(this.x, this.y)) for (const o of near(g, this.x, this.y, 9)) if (o.ai && o.alive && g.world.transmission(mx, my, o.x, o.y).tr > 0.5) deafen(o, deafDose(g.world, this.x, this.y, w.snd || gun.id, sil, Math.hypot(o.x - this.x, o.y - this.y)) * (o.team === 1 ? 1.5 : 0.7), g.time);
    gun.bloom += w.bloom * gripK(gun); gun.recoil = 1; this.lastShot = g.time; this.litT = sil ? 0 : 0.15; this.shotQ = sil;
    if (gun.chamber === 0 && gun.mag === 0 && lockKey(gun)) g.audio?.foley(lockKey(gun), this.x, this.y, 0.7);
    if (burst) { g.audio?.foley('can_blow', mx, my, 2.4); g.fx.canBlow(mx, my, this.aim, this); if (this.isPlayer) { g.fx.shake(0.12); g.hud?.toast('El supresor ha reventado: ya no calla y desvía las balas. O para quitarlo'); } }
    return true;
  }
  // ---------------- daño
  get shieldOn() { return !this.downed && !this.sprint && !this.veh && this.gun.reload < 0 && (!this.act || this.act.soft); }
  takeHit(part, dmg, E, dx, dy, shooter, force) {
    if (!this.alive || this.god || this.ghost) return null; // protegido por Zeus
// escudo balístico: cubre de las rodillas a la cabeza lo que llega de frente, mientras no se corra, se recargue o se tengan las manos en otra cosa
    if (this.kit.shield && E > 0 && this.shieldOn && Math.abs(angDiff(Math.atan2(-dy, -dx), this.aim)) < 0.95) { this.supp = Math.min(1, this.supp + 0.1); this.shHit = this.g.time; this.g.audio?.impact?.('metal', this.x + Math.cos(this.aim) * 0.4, this.y + Math.sin(this.aim) * 0.4, 1.2); return null; }
    const res = this.health.hit(part, dmg, E, force);
    const g = this.g;
    if (res.pen && this.act && this.act.type !== 'switch') this.act = null; // un impacto interrumpe vendajes y gestos
    if (res.prot === 'plate') { g.audio?.impact('plate', this.x, this.y, 1.2, false); g.fx.impact(this.x - dx * 0.2, this.y - dy * 0.2, 1.2, 'metal', 0x888888, -dx, -dy, false); }
    else if (res.prot === 'helmet') { g.audio?.impact('helmet', this.x, this.y, 1.7, false); g.fx.impact(this.x - dx * 0.15, this.y - dy * 0.15, 1.7, 'metal', 0x888888, -dx, -dy, true); }
    else { g.fx.blood(this.x, this.y, dx, dy, part === 'head' ? 1.3 : 1); g.audio?.impact('flesh', this.x, this.y, 1.2, false); }
    g.events.emit('flinch', this, Math.atan2(dy, dx), res.pen); this.hitDirT = 1;
    // el golpe lo descoloca: da un paso hacia donde lo empuja la bala y durante un momento no puede disparar. Al jugador no se le quita el arma
    if (!this.isPlayer && !this.remote && !this.mount && !this.veh && !this.downed) { const k = (res.pen ? 1.25 : 0.8) * (this.crouch ? 0.5 : 1); this.vx += dx * k; this.vy += dy * k; this.stagT = g.time + (res.pen ? 0.55 : 0.28); }
    this.lastHitFrom = shooter ? [shooter.x, shooter.y] : null; this.lastHit = { part, E, dx, dy, pen: res.pen };
    if (this.remote) { this.health.dead = false; if (g.net?.isHost) g.net.remoteHit(this, part, dmg, E, dx, dy, shooter, res); return res; }
    if (this.health.dead) this.die(Math.atan2(dy, dx), shooter);
    this.onHit && this.onHit(res, shooter);
    // le han dado a un jugador: los suyos saben al momento de dónde viene
    if (this.human && shooter && shooter.team !== this.team) for (const m of g.squad) if (m.firedOn && m.a.alive && !m.a.downed && Math.hypot(m.a.x - this.x, m.a.y - this.y) < 70) m.firedOn(shooter);
    return res;
  }
  die(fallAng, killer) {
    if (!this.alive) return; this.alive = false; const wasDowned = this.downed; this.downed = false; const g = this.g;
    if (this.mount) this.mount.dismount();
    const lh = this.lastHit, bleed = !lh || this.health.cause === 'hemorragia';
    // cómo cae el cuerpo (ragdoll, arma que sale despedida, charco) es cosa del dibujo: aquí solo se dice cómo ha muerto
    this.fall = { ang: fallAng, aim: this.aim, part: lh ? lh.part : 'thorax', E: lh ? lh.E : 0, boom: lh && lh.boom ? 1 : 0, bleed: bleed && !(lh && lh.boom), vx: this.vx, vy: this.vy, crouch: this.crouch || wasDowned, soft: this.hush ? 1 : 0 };
    this.vx = this.vy = 0;
    g.events.emit('fall', this);
    g.events.emit('death', this, killer, fallAng);
  }
}
