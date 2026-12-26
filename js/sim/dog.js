// El perro del equipo. Lo puede llevar un jugador (rol «Perro»), Zeus, o nadie: entonces sigue al equipo por su cuenta.
//   Dog      un personaje más (Actor), con su tamaño, sus patas y sin armas. No muere: malherido se queda en el suelo hasta que lo curan, y si nadie
//            va, al cabo de un rato vuelve por su pie junto al equipo.
//   DogCtl   cómo lo maneja un jugador: correr, olfatear (botón derecho), morder (clic), ladrar (Espacio), sentarse (C), subir a un vehículo (E).
//   DogAI    qué hace solo: sigue al que manda, avisa de las bombas que huele y se tira a por el miliciano que tenga cerca.
//   K9       lo que decide el anfitrión: a quién sujeta, curarlo y acariciarlo.
import { STEP } from '../world/materials.js';
import { Actor, Health } from './actors.js';
import { PlayerCtl } from './player.js';
import { Escorted } from './escort.js';
import { findVault, vault, vaultStep } from './vault.js';
import { near } from './spatial.js';
import { Saddle } from './saddle.js';
import { Trail } from './trail.js';
import { onWire } from './traps.js';
import { VKEYS } from './vehicles.js';
import { clamp, dist, angDiff, srnd as rnd } from '../core/util.js';
export const BREEDS = [
  { id: 'mal', n: 'Malinois' }, { id: 'gsd', n: 'Pastor alemán' }, { id: 'lab', n: 'Labrador' }, { id: 'gol', n: 'Golden' },
  { id: 'hus', n: 'Husky' }, { id: 'rot', n: 'Rottweiler', deep: 1 }, { id: 'cor', n: 'Corgi', small: 1 }, { id: 'sal', n: 'Salchicha', small: 1 }];
export const COLLARS = [['Rojo', 0xb3261e], ['Naranja', 0xd9761a], ['Arena', 0xb79a63], ['Verde', 0x4d6a34], ['Azul', 0x2c5a94], ['Negro', 0x1c1d1f]];
const NAMES = ['Rex', 'Kira', 'Thor', 'Nala', 'Zeus', 'Luna', 'Max', 'Duna'];
// aspecto que llega de fuera (menú, red): solo vale lo conocido
export function dogLook(q, k = 0) { q = q || {}; return { b: Number.isInteger(q.b) && BREEDS[q.b] ? q.b : k % BREEDS.length, c: Number.isInteger(q.c) && COLLARS[q.c] ? q.c : k % COLLARS.length, n: String(q.n || '').replace(/[<>&"]/g, '').trim().slice(0, 12) || NAMES[k % NAMES.length] }; }
export const RUN = 8.4, TROT = 4.3, HOLD = 4.2, BACK = 70; // m/s a la carrera y al trote · s que sujeta a alguien · s que tarda en volver si nadie lo cura
const PET = 2.6;

export class Dog extends Actor {
  constructor(g, o) {
    super(g, Object.assign({}, o, { team: 0, guns: ['g19'], kit: 'operator', role: 'k9', mags: 0, bandages: 0, armor: { plate: 0, helmet: 0 } })); const q = this.guns[0]; q.mag = q.chamber = 0; q.mags = [];
    this.k9 = dogLook(o.k9, this.id); this.small = !!BREEDS[this.k9.b].small; this.bagK = 1; this.pn = this.k9.n; this.unarmed = true; this.r = 0.19; this._hd = this.aim; this.petT = 0; this.downT = 0; this.sniffK = 0;
  }
  get gait() { return this.sprint ? 1.9 : this.speed > 2.6 ? 0.92 : 0.5; } // m entre apoyos: al galope caen casi juntas las cuatro patas
  get goggles() { return false; }
  get lying() { return this.downed; }
  // los ojos, algo más altos que los de un perro: a su altura real no se vería nada por encima de un parapeto
  get eyeZ() { return this.zs ? this.zs[1] - 0.1 : this.downed ? 0.3 : 1.05; }
  get muzzleZ() { return this.zs ? this.zs[1] - 0.2 : 0.5; }
  get height() { return this.zs ? this.zs[1] : this.downed ? 0.28 : this.crouch ? 0.74 : 0.66; }
  get torsoZ() { return this.zs ? this.zs[0] * 0.45 + this.zs[1] * 0.55 : this.downed ? 0.16 : 0.42; }
  // hacia dónde está puesto el cuerpo: corriendo, hacia donde va; quieto, gira cuando la cabeza ya no da más
  heading(dt) { const m = this.speed > 0.45 && !this.act?.back, to = m ? Math.atan2(this.vy, this.vx) : this.aim, d = angDiff(to, this._hd), lim = m ? 0 : 0.95; if (Math.abs(d) > lim) this._hd += clamp(d - Math.sign(d) * lim, -dt * 11, dt * 11); return this._hd; }
  // en qué parte le ha dado una bala que pasa por (x, y): de la cabeza a la cola
  partAt(x, y, k) { const u = (x - this.x) * Math.cos(this._hd) + (y - this.y) * Math.sin(this._hd); return u > 0.13 ? (k < 0.4 ? 'head' : 'thorax') : u > -0.04 ? 'thorax' : k < 0.5 ? 'stomach' : k < 0.75 ? 'legL' : 'legR'; }
  onStep() {
    const g = this.g, W = g.world, i = W.idx(this.x, this.y); if (i < 0) return; const run = this.sprint; g.audio?.paw?.(W.debris[i] ? 'glass' : STEP[W.gmat[i]], this.x, this.y, run, this.isPlayer);
    g.noise(this.x, this.y, run ? 6 : 2.5, 'step', this); this.foot = -this.foot; g.fx.footprint?.(this.x, this.y, Math.atan2(this.vy, this.vx), this.foot, this.bloody, 1); this.bloody *= 0.8;
  }
  takeHit(part, dmg, E, dx, dy, s, force) { if (this.downed) return null; return super.takeHit(part, this.remote ? dmg : dmg * 0.6, E, dx, dy, s, force); }
  blast(k, x, y, by) { if (!this.downed) super.blast(this.remote ? k : k * 0.75, x, y, by); }
  // en vez de morir, cae
  die() { if (this.alive && !this.downed && !this.remote) this.drop(); else this.health.dead = false; }
  drop() {
    const H = this.health; H.dead = false; H.cause = ''; for (const k in H.p) H.p[k] = Math.max(H.p[k], k === 'thorax' ? 18 : 10); H.blood = Math.max(2900, H.blood); H.frac.clear(); H.bleeds = [{ part: 'thorax', rate: 3, heavy: true, n: 1, age: 0 }];
    this.downed = true; this.crouch = this.sprint = false; this.act = null; this.downT = 0; this.vx = this.vy = 0; this.bit = null; this.cry('dog_whine', 1.6);
  }
  up(full) { const H = (this.health = new Health({})); this.downed = false; this.downT = 0; this.crouch = false; H.blood = full ? 5000 : 4300; if (this.ai) { this.ai.state = 'follow'; this.ai.path = null; } }
  // un sonido suyo: en red lo oyen todos
  cry(k, gn = 1) { this.g.audio?.foley(k, this.x, this.y, gn); }
  bark() { const B = BREEDS[this.k9.b]; this.cry(B.deep ? 'dog_deep' : 'dog_bark', B.small ? 1.6 : 2.4); if (!this.act || this.act.type !== 'bitehold') this.act = { type: 'bark', t: 0, dur: 0.28 }; this.g.noise(this.x, this.y, 24, 'voice', this); this.g.k9.warn(this); }
  // constantes: sin nadie que lo atienda no empeora, y al rato vuelve
  vitals(dt) {
    const g = this.g, H = this.health; if (!this.downed && (H.blood < 3200 || H.p.thorax < 12 || H.legFactor() < 0.5)) this.drop(); if (!this.downed) return; H.dead = false; H.blood = Math.max(H.blood, 2700); this.bit = null;
    if (g.drag.on(this) || g.actors.some((o) => o.act && o.act.target === this && o.act.type === 'aid')) return; this.downT += dt; if (this.downT > BACK) this.home();
  }
  // aparece detrás de quien esté más cerca, donde quepa
  home() {
    const g = this.g, W = g.world, L = [...g.humans, ...g.squad.map((m) => m.a)].filter((o) => o !== this && o.alive && !o.downed && !o.gone && !o.k9 && !o.ride && (!W.loadedAt || W.loadedAt(o.x, o.y))).sort((p, q) => dist(p.x, p.y, this.x, this.y) - dist(q.x, q.y, this.x, this.y)), o = L[0]; this.up(true); if (!o) return;
    const n = W.nearestNav(o.x - Math.cos(o.aim) * 4, o.y - Math.sin(o.aim) * 4, 4); if (n < 0) return; const [x, y] = W.navXY(n); if (dist(x, y, this.x, this.y) < 12) return; this.x = this.px = x; this.y = this.py = y; this.nb = []; if (this.isPlayer) { g.camCut = 1; g.hud?.toast(`${this.k9.n} vuelve con el equipo`); }
  }
}

// ---------------------------------------------------------------- lo lleva un jugador
export class DogCtl extends PlayerCtl {
  constructor(g, a) { super(g, a); this.sniff = 0; this.biteCD = 0; this.barkCD = 0; this.dog = 1; this.wag = 0; }
  weightFactor() { return 1; }
  update(dt, inp) {
    const a = this.a, g = this.g, K = inp.locked ? { held: () => false, pressed: () => false, mouseL: false, mouseR: false } : inp; this.door = this.emp = this.car = this.cas = this.vlt = this.drg = this.tube = null; this.actN = null; this.recOK = false; this.bandT = -1; this.spread = 0.02; a.ads = a.overT = a.blind = a.low = false; a.leanT = 0;
    a.health.update(dt, 1); if (a.health.dead) a.die(); this.biteCD -= dt; this.barkCD -= dt; for (const h of this.hitDirs) h.t -= dt; this.hitDirs = this.hitDirs.filter((h) => h.t > 0); this.decayThreats(dt); a.supp = Math.max(0, a.supp - dt * 0.5);
    const look = inp.locked ? a.aim : Math.atan2(inp.wy - a.y, inp.wx - a.x), smell = K.mouseR && !a.downed; this.sniff = clamp(this.sniff + (smell ? dt * 3.2 : -dt * 4), 0, 1); a.sniffK = this.sniff;
    if (a.ride) { a.sprint = false; if (a.ride.ev) g.evac.keys(a, inp); if (!inp.locked && g.fly) a.aim = g.fly.look !== undefined ? g.fly.look : look; this.rest1(dt); return; }
    if (a.downed) { a.sprint = false; if (!g.drag.on(a)) a.move(dt, 0, 0); a.aim += clamp(angDiff(look, a.aim), -dt * 2, dt * 2); return; }
    if (K.pressed('Space') && this.barkCD <= 0) { this.barkCD = 0.36; a.bark(); }
    if (a.act && a.act.type === 'vault') { vaultStep(a, dt); a.aim += clamp(angDiff(Math.atan2(a.act.y - a.act.y0, a.act.x - a.act.x0), a.aim), -dt * 9, dt * 9); return; }
    if (a.trans) return;
    if (a.veh) { a.sprint = a.crouch = false; a.aim = look; if (K.pressed(VKEYS.subir)) g.vehicles.leave(a); this.rest1(dt); return; }
    if (a.bit) { this.hang(dt, K); return; }
    // moverse: al trote; con Mayúsculas, a la carrera; con Control, agazapado y sin ruido
    let mx = (K.held('KeyD') ? 1 : 0) - (K.held('KeyA') ? 1 : 0), my = (K.held('KeyS') ? 1 : 0) - (K.held('KeyW') ? 1 : 0); if (!inp.locked && (inp.ax || inp.ay)) { mx = inp.ax; my = inp.ay; } const ml = Math.hypot(mx, my); if (ml) { mx /= ml; my /= ml; }
    const still = a.petT > g.time && !ml || g.actors.some((o) => o !== a && o.act && o.act.type === 'aid' && o.act.target === a); if (still) mx = my = 0;
    if (K.pressed('KeyC')) this.sitT = !this.sitT; if (ml) this.sitT = false; a.crouch = !!this.sitT; const slow = K.held('ControlLeft') || K.held('AltLeft'); a.low = slow && ml > 0;
    a.sprint = !still && ml > 0 && !slow && !smell && (K.held('ShiftLeft') || !!inp.sprint) && this.stamina > 0.05; a.walk = slow;
    if (this.lunge) { this.lunge.t -= dt; a.sprint = true; a.move(dt, Math.cos(this.lunge.a) * 9.5, Math.sin(this.lunge.a) * 9.5, 90, 40); a.aim = this.lunge.a; if (this.snap() || this.lunge.t <= 0) this.lunge = null; return; }
    const sp = (a.sprint ? RUN * a.bagK : slow ? 1.7 : TROT) * clamp(a.health.legFactor(), 0.45, 1) * (smell ? 0.7 : 1) * (0.72 + 0.28 * Math.min(1, this.stamina * 3)); a.move(dt, mx * sp, my * sp, a.sprint ? 20 : 26, 26);
    if (a.sprint && a.speed > 3) this.stamina = Math.max(0, this.stamina - dt * 0.045); else this.stamina = Math.min(1, this.stamina + dt * (a.speed < 0.3 ? 0.22 : 0.13));
    a.aim += clamp(angDiff(look, a.aim), -dt * 13, dt * 13);
    // jadea al parar después de correr, y olfatea
    this.panT = (this.panT || 0) - dt; if (this.panT <= 0 && this.stamina < 0.62 && a.speed < 5) { this.panT = 1.25; a.cry('dog_pant', 0.5 * (1.1 - this.stamina)); } if (smell) { this.snT = (this.snT || 0) - dt; if (this.snT <= 0) { this.snT = 0.75 + rnd(0, 0.5); a.cry('dog_sniff', 0.55); } } else this.snT = 0.1;
    if (smell && (!a.act || a.act.type === 'sniff')) { if (!a.act) a.act = { type: 'sniff', t: 0, dur: 1, loop: true }; } else if (a.act && a.act.type === 'sniff') a.act = null;
    // salta solo lo que se le pone delante: un muro bajo o una ventana sin cristal ni reja
    this.vT = (this.vT || 0) - dt; if (ml && this.vT <= 0 && !a.act?.two) { this.vT = 0.06; if (a.speed < sp * 0.72) { const V = findVault(g, a, Math.atan2(my, mx)); if (V && !V.no && V.glass === undefined && this.stamina > 0.04) { this.jumpT = (this.jumpT || 0) + 0.06; if (this.jumpT > 0.1 && vault(g, a, V, 0.62)) { this.jumpT = 0; this.stamina = Math.max(0, this.stamina - 0.03); this.sitT = false; return; } } else this.jumpT = 0; } }
    if (!K.mouseL) this.trigLatch = false; else if (!this.trigLatch && this.biteCD <= 0 && !a.act?.two) { this.trigLatch = true; this.biteCD = 0.7; this.sitT = false; this.lunge = { a: this.mark(look), t: 0.24 }; a.act = { type: 'bite', t: 0, dur: 0.4 }; a.cry('dog_snarl', 0.9); }
    // vehículo al lado: E sube, a una plaza que no sea la del conductor ni la del arma
    const car = g.vehicles.list.length ? g.vehicles.nearest(a) : null; if (car) { const D = car.v.def, s = car.A.seats.find((q) => q !== 0 && D.seats[q].gun === undefined && !D.seats[q].port && g.vehicles.empty(car.v, q)); this.car = Object.assign({}, car, { seat: s === undefined ? -1 : s }); if (K.pressed(VKEYS.subir)) { if (s === undefined) g.hud?.toast('Aquí no hay sitio para ti'); else if (g.vehicles.board(a, car.v, car.k, s)) { this.sitT = false; return; } } }
    const door = g.doors.nearest(a.x, a.y, 1.3); this.door = door && !door.open ? door : null; this.cloth = g.trail.ready ? carrier(g, a) : null; if (K.pressed('KeyF') && !a.act?.two) { if (this.cloth) { a.act = { type: 'sniff', t: 0, dur: 0.9, two: 1 }; a.aim = Math.atan2(this.cloth.y - a.y, this.cloth.x - a.x); a.cry('dog_sniff', 0.9); g.k9.ask('smell', this.cloth.id, a); } else if (this.door) { a.act = { type: 'scratch', t: 0, dur: 0.9, two: 1 }; a.aim = Math.atan2(door.cy - a.y, door.cx - a.x); a.cry('dog_whine', 0.9); this.scr = (this.scr || 0) + 1; g.audio?.paw?.('wood', a.x, a.y, true, true); } else { a.act = { type: 'dogshake', t: 0, dur: 0.9, two: 1 }; a.cry('dog_shake', 1.1); } }
  }
  // a por quién va el salto: el que esté más cerca de donde se mira
  mark(look) { const a = this.a; let b = null; for (const o of near(this.g, a.x, a.y, 3)) if (biteable(a, o)) { const an = Math.atan2(o.y - a.y, o.x - a.x), d = Math.abs(angDiff(an, look)) + dist(o.x, o.y, a.x, a.y) * 0.2; if (d < 1.3 && (!b || d < b.d)) b = { d, an }; } return b ? b.an : look; }
  snap() { const a = this.a, g = this.g; for (const o of near(g, a.x, a.y, 1.05)) if (biteable(a, o) && Math.abs(angDiff(Math.atan2(o.y - a.y, o.x - a.x), a.aim)) < 1.2) { a.bit = { o, t: 0 }; g.k9.ask('bite', o.id, a); return true; } return false; }
  hang(dt, K) { const a = this.a, B = a.bit; hangOn(a, dt); this.stamina = Math.min(1, this.stamina + dt * 0.05); if (a.bit && (B.t > HOLD || (B.t > 0.4 && (K.pressed('KeyE') || (K.mouseL && !this.trigLatch))))) letGo(a); if (!K.mouseL) this.trigLatch = false; else this.trigLatch = true; if (!a.bit) this.biteCD = 1; }
  // lo que puede hacer ahora mismo, para la interfaz: [tecla, texto, sitio en el mundo]
  hints() {
    const a = this.a, g = this.g; if (a.downed) return [['', 'Malherido: que te curen, o espera y volverás con el equipo']]; if (a.trans) return []; if (a.bit) return [['Clic', 'Soltar']]; if (a.veh) return g.time - (this.vehT ?? (this.vehT = g.time)) < 6 ? [['E', 'Bajar']] : []; this.vehT = undefined; const out = [];
    let b = null; for (const o of near(g, a.x, a.y, 3.2)) if (biteable(a, o) && (!b || dist(o.x, o.y, a.x, a.y) < dist(b.x, b.y, a.x, a.y))) b = o; if (b) out.push(['Clic', 'Morder', { x: b._dx ?? b.x, y: b._dy ?? b.y }]);
    if (this.cloth) out.push(['F', 'Oler el pañuelo del rehén', { x: this.cloth._dx ?? this.cloth.x, y: this.cloth._dy ?? this.cloth.y }]); else { const M = g.saddle.needy(a, 45); if (M) out.push(['', dist(M.x, M.y, a.x, a.y) < 3 ? 'Quieto: que coja' : 'Va corto de munición', { x: M._dx ?? M.x, y: M._dy ?? M.y }]); }
    if (this.car && a.speed < 5) { const [x, y] = this.car.v.toWorld(...this.car.A.out); out.push(this.car.seat < 0 ? ['', 'No hay sitio', { x, y }] : ['E', 'Subir', { x, y }]); } else if (this.door) out.push(['F', 'Rascar para que te abran', { x: this.door.cx, y: this.door.cy }]); return out;
  }
}
export const ctlFor = (g, a) => (a.k9 ? new DogCtl(g, a) : new PlayerCtl(g, a));
// quien lleva la prenda del rehén: vale cualquiera del equipo que esté al lado
const carrier = (g, a) => { let b = null; for (const o of near(g, a.x, a.y, 2)) if (o !== a && !o.k9 && o.team === 0 && o.alive && !o.captive && !o.hostage && !o.veh && !o.downed && (!b || dist(o.x, o.y, a.x, a.y) < dist(b.x, b.y, a.x, a.y))) b = o; return b; };
const biteable = (a, o) => o !== a && o.alive && o.team === 1 && !o.downed && !o.gone && !o.veh && !o.trans && !o.asleep && !(o.human && o.isPlayer) && !(o.bitT > a.g.time);
// colgado del brazo: el perro va pegado a él y tira
function hangOn(a, dt) {
  const B = a.bit, o = B.o, g = a.g; B.t += dt; if (!o.alive || o.gone || o.downed || dist(o.x, o.y, a.x, a.y) > 2.6) { letGo(a); return; } const w = o.aim + 0.95 + Math.sin(g.time * 5) * 0.16, x = o.x + Math.cos(w) * 0.94, y = o.y + Math.sin(w) * 0.94, k = Math.min(1, dt * 12), W = g.world, i = W.idx(x, y);
  a.px = a.x; a.py = a.y; if (i >= 0 && !W.block[i]) { a.x += (x - a.x) * k; a.y += (y - a.y) * k; } a.vx = a.vy = a.speed = 0; a.aim = a._hd = Math.atan2(o.y - a.y, o.x - a.x); a.sprint = a.crouch = false; if (!a.act || a.act.type !== 'bitehold') a.act = { type: 'bitehold', t: 0, dur: 0.5, loop: true, two: 1, back: 1 }; B.g = (B.g ?? 0) - dt; if (B.g <= 0) { B.g = 1.35; a.cry('dog_growl', 0.9); }
}
function letGo(a) { const B = a.bit; a.bit = null; if (a.act && a.act.type === 'bitehold') a.act = null; if (B) a.g.k9.ask('free', B.o.id, a); }

// ---------------------------------------------------------------- va solo
export class DogAI extends Escorted {
  constructor(g, a, sq, idx) { super(g, a, { dir: a.aim, role: null }, sq, idx, a.k9.n); this.canine = 1; this.biteT = 0; this.barkT = 0; this.callout = () => {}; }
  say() { return 0; }
  set(st) { if (st === 'wounded') super.set(st); }
  get canHop() { return !this.a.downed && !this.a.veh; }
  // milicianos a los que se tira: cerca de él, a la vista, y sin alejarse del equipo
  prey() { const a = this.a, g = this.g, O = this.order, on = O.type === 'hold' && O.x !== undefined, P = on ? O : this.lead; let b = null; if (g.time < this.biteT) return null; for (const h of g.hostiles) { const o = h.a, d = dist(o.x, o.y, a.x, a.y); if (d > 15 || !biteable(a, o) || o.mount || o.act?.type === 'hands' || dist(o.x, o.y, P.x, P.y) > (on ? 14 : 24) || !g.world.los(a.x, a.y, 1, o.x, o.y, 1.1)) continue; if (h.state !== 'combat' && h.state !== 'alert' && d > 6 && g.time - (P.lastShot ?? -99) > 12) continue; if (!b || d < b.d) b = { o, d }; } return b && b.o; }
  think() {
    const a = this.a, g = this.g, t = g.time; if (a.downed) { this.path = null; this.goal9 = null; this.status = 'Malherido'; return; } if (this.state === 'wounded') this.state = 'follow'; if (a.bit || a.veh || a.trans || a.act?.two) { if (a.veh || a.trans) super.think(); else this.path = null; return; } if (this.order.type === 'stay') this.order.type = 'hold';
    const o = this.prey(); if (o) { this.goal9 = o; this.mine = null; this.status = 'A por él'; if (!this.path || this.repathT <= t) { this.goto(o.x, o.y, 9000); this.repathT = t + 0.35; } return; } if (this.goal9) { this.goal9 = null; this.path = null; this.repathT = 0; }
    // huele explosivos: se planta delante y ladra
    if (!this.mine || this.mine.st > 0) { this.mine = null; if (this.order.type === 'follow') for (const m of g.mines.list) if (m.st === 0 && dist(m.x, m.y, a.x, a.y) < 11) { this.mine = m; break; } }
    if (this.mine) { const m = this.mine, d = dist(m.x, m.y, a.x, a.y); this.status = 'Huele algo'; if (d > 3.4) { if (!this.path || this.repathT <= t) { const k = Math.atan2(a.y - m.y, a.x - m.x); this.goto(m.x + Math.cos(k) * 2.9, m.y + Math.sin(k) * 2.9); this.repathT = t + 1; } } else { this.path = null; if (t > this.barkT) { this.barkT = t + 0.5; a.aim = Math.atan2(m.y - a.y, m.x - a.x); a.bark(); } } return; }
    // tras el rastro del rehén: va por delante, para a esperar si el equipo se queda atrás y se planta en la puerta
    if (this.track && g.trail.L && this.order.type !== 'hold') { const q = g.trail.step(this); this.state = 'follow'; if (q.at || q.wait) { this.path = null; this.nose = 0; this.sit9 = 1; this.status = q.at ? 'Es aquí' : 'Os espera'; if (t > this.barkT) { this.barkT = t + (q.at ? 2 : 4); const L = this.lead; if (q.wait && L) a.aim = Math.atan2(L.y - a.y, L.x - a.x); a.cry('dog_whine', 0.9); } return; }
      this.sit9 = 0; this.nose = 1; this.status = q.off ? 'Va hacia el rastro' : q.lost ? 'Busca el rastro' : 'Sigue el rastro'; if (!q.off && t > (this.snT || 0)) { this.snT = t + rnd(0.7, 1.4); a.cry('dog_sniff', 0.7); } const K = this.track; if (!this.path || !K.to || (this.repathT <= t && dist(...K.to, q.x, q.y) > 1.2)) { K.to = [q.x, q.y]; if (!this.goto(q.x, q.y, 200000)) K.i = Math.min(g.trail.L.length - 1, (K.i || 0) + 1); this.repathT = t + 0.9; } return; } this.nose = this.sit9 = 0;
    // a quien va corto de munición se la lleva en las alforjas
    if (this.order.type === 'follow' && t > (this.runN || 0)) { const M = this.runT && this.runT.alive && t < this.runE ? this.runT : g.saddle.needy(a, 38); if (!M || (this.runT && g.saddle.needy(a, 60) !== M && dist(M.x, M.y, a.x, a.y) < 2.5)) { if (this.runT) { this.runT = null; this.runN = t + 8; this.path = null; } } else { if (this.runT !== M) { this.runT = M; this.runE = t + 35; } this.state = 'follow'; this.status = 'Lleva munición'; const d = dist(M.x, M.y, a.x, a.y); if (d < 1.5) { this.path = null; if (t > this.barkT) { this.barkT = t + 5; a.cry('dog_whine', 0.7); } } else if (!this.path || this.repathT <= t) { this.goto(M.x, M.y); this.repathT = t + 0.6; } if (t > this.runE - 0.5) { this.runT = null; this.runN = t + 40; } return; } }
    // mandado por Zeus a un sitio: va corriendo y se queda allí hasta que alguien lo acaricie o lo lleve
    { const O = this.order; if (O.x !== undefined && /^(move|defend|clear|suppress)$/.test(O.type)) { this.esc = 1; this.run = true; this.hide = null; this.state = 'follow'; this.status = 'De camino'; if (dist(a.x, a.y, O.x, O.y) < 1.4) { this.path = null; this.order = { type: 'hold', x: a.x, y: a.y }; } else if (!this.path || this.repathT <= t) { if (!this.goto(O.x, O.y, 200000)) this.order = { type: 'hold', x: a.x, y: a.y }; this.repathT = t + 2.5; } return; } }
    super.think();
  }
  follow() { this.track = {}; this.path = null; this.repathT = 0; if (this.order.type === 'hold') this.order = { type: 'follow' }; }
  back() { this.order = { type: 'follow' }; this.path = null; this.repathT = 0; }
  act(dt) {
    const a = this.a, g = this.g, o = this.goal9; if (a.downed) { a.move(dt, 0, 0); return; } if (a.act && a.act.type === 'vault') { vaultStep(a, dt); return; } if (a.bit) { hangOn(a, dt); if (a.bit && a.bit.t > HOLD) { letGo(a); this.biteT = g.time + 7; } if (!a.bit) this.biteT = Math.max(this.biteT, g.time + 4); return; }
    if (a.petT > g.time) { a.move(dt, 0, 0); a.crouch = false; return; }
    if (o && biteable(a, o)) { const d = dist(o.x, o.y, a.x, a.y); a.crouch = false; if (d < 1.15) { a.bit = { o, t: 0 }; a.act = { type: 'bite', t: 0, dur: 0.3 }; a.cry('dog_snarl', 1.1); g.k9.bite(a, o); return; } a.sprint = true; if (d < 4) { this.path = null; const k = Math.atan2(o.y - a.y, o.x - a.x); a.move(dt, Math.cos(k) * RUN, Math.sin(k) * RUN, 24, 26); a.aim = k; } else { const f = this.followPath(dt, RUN); a.sprint = true; if (f !== null) a.aim += clamp(angDiff(f, a.aim), -dt * 9, dt * 9); } return; }
    if (this.mine) { const f = this.followPath(dt, TROT); a.sprint = false; a.crouch = f === null; if (f !== null) a.aim += clamp(angDiff(f, a.aim), -dt * 8, dt * 8); return; }
    if (this.track && (this.nose || this.sit9)) { if (this.sit9) { a.move(dt, 0, 0); a.sprint = false; a.crouch = true; if (a.act && a.act.type === 'sniff') a.act = null; return; } a.crouch = a.low = false; const f = this.followPath(dt, this.status === 'Busca el rastro' ? 1.9 : this.status === 'Sigue el rastro' ? 3.1 : TROT); a.sprint = a.crouch = false; if (f !== null) a.aim += clamp(angDiff(f, a.aim), -dt * 7, dt * 7); if (this.status === 'Va hacia el rastro') { if (a.act && a.act.type === 'sniff') a.act = null; } else if (!a.act) a.act = { type: 'sniff', t: 0, dur: 1, loop: true }; return; } if (a.act && a.act.type === 'sniff' && !a.act.two) a.act = null;
    if (this.runT) { a.low = false; if (this.path) a.crouch = false; const f = this.followPath(dt, RUN * 0.8 * a.bagK); a.sprint = f !== null; a.crouch = f === null; if (f !== null) a.aim += clamp(angDiff(f, a.aim), -dt * 9, dt * 9); return; }
    super.act(dt); a.low = false; if (a.veh || a.trans) return; if (this.path || a.speed > 0.3) { this.calm9 = 0; a.crouch = false; } else { this.calm9 = (this.calm9 || 0) + dt; a.crouch = this.calm9 > 2.5; }
  }
}

// ---------------------------------------------------------------- lo que decide el anfitrión
export class K9 {
  constructor(g) { this.g = g; g.k9 = this; this.pre = 'k9'; new Saddle(g); new Trail(g); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  dogs() { return this.g.actors.filter((a) => a.k9 && a.alive && !a.gone); }
  update(dt) {
    const g = this.g; g.saddle.update(dt); g.trail.update(dt); for (const a of this.dogs()) { a.heading(dt); if (!a.remote) { a.vitals(dt); if ((!a.ai || a === g.player.a) && a.act) a.updateAct(dt); } }
    if (this.auth) for (const h of g.hostiles) { const o = h.a; if (!o.bitBy) continue; if (!o.alive || o.gone || o.bitT <= g.time) { this.free(o); continue; } if (!o.act || o.act.type !== 'bitten') o.act = { type: 'bitten', t: 0, dur: 1, loop: true, two: 1 }; }
  }
  // el perro lo lleva otra máquina: se pide; si no, se hace
  ask(k, id, a) { if (!this.auth) this.g.net.toHost({ t: 'opact', id: 'k9' + k + id, by: a.id }); else this.act('k9' + k + id, a); }
  // acciones de los demás con el perro, y con quien tiene sujeto
  acts(a) {
    if (a.k9 || a.veh) return []; const g = this.g, out = [], bag = g.saddle.act(a), rel = g.trail.ready; if (bag) out.push(bag); for (const o of near(g, a.x, a.y, 2.2)) { if (!o.alive || o.gone || o.veh) continue; if (o.k9) { if (o.downed) out.push({ id: 'k9heal' + o.id, x: o.x, y: o.y, r: 1.7, l: `Curar a ${o.k9.n}`, d: 2.6 }); else if (rel && o.speed < 1.2 && !o.human && !o.isPlayer) out.push({ id: 'k9smell' + o.id, x: o.x, y: o.y, r: 1.6, l: `Dar a oler el pañuelo a ${o.k9.n}`, d: 1.1 }); else if (!bag && o.speed < 0.4 && a.speed < 0.4 && a.supp < 0.05 && !(o.petT > g.time) && !o.act?.two) out.push({ id: 'k9pet' + o.id, x: o.x, y: o.y, r: 1.25, l: `Acariciar a ${o.k9.n}`, d: 0.7 }); } else if (o.team === 1 && o.act && o.act.type === 'bitten' && !(o.sp && o.sp.vip)) out.push({ id: 'k9cuff' + o.id, x: o.x, y: o.y, r: 1.9, l: 'Reducirlo', d: 0.9 }); } return out;
  }
  act(id, by) {
    const g = this.g, m = /^k9(heal|pet|cuff|bite|free|smell)(\d+)$/.exec(id); if (!m || !by.alive || by.downed) return ''; const o = g.actors.find((q) => q.id === +m[2]); if (!o || !o.alive || o.gone) return ''; const d = dist(o.x, o.y, by.x, by.y);
    if (m[1] === 'bite') { if (by.k9 && d < 3 && biteable(by, o)) this.bite(by, o); return ''; } if (m[1] === 'free') { if (o.bitBy === by) this.free(o); return ''; } if (d > 3.2) return ''; if (m[1] === 'smell') { const dog = by.k9 ? by : o.k9 ? o : null; if (!dog || !g.trail.ready) return ''; const s = g.trail.start(dog); dog.act = dog.act || { type: 'sniff', t: 0, dur: 1, two: 1 }; return s; }
    if (m[1] === 'cuff') { if (o.team !== 1 || !o.bitBy || !o.ai) return ''; this.free(o); g.yields.give(o.ai, false); return 'Reducido: regístralo'; }
    if (!o.k9) return ''; if (m[1] === 'heal') { if (!o.downed) return ''; if (o.remote) this.g.net.toReady({ t: 'k9', k: 'up', id: o.id }); else o.up(); return `${o.k9.n} está en pie`; }
    this.pet(o); g.net?.toReady({ t: 'k9', k: 'pet', id: o.id }); return '';
  }
  pet(o) { const g = this.g; if (o.ai && o.ai.order && o.ai.order.type === 'hold') o.ai.back(); o.petT = g.time + PET; o.petN = (o.petN || 0) + 1; this.mute(() => o.cry(o.petN % 3 ? 'dog_pant' : 'dog_whine', o.petN % 3 ? 0.8 : 0.7)); }
  mute(f) { const N = this.g.net; if (!N) return f(); const m = N.mute; N.mute = 1; try { f(); } finally { N.mute = m; } }
  apply(m) { if (m.k === 'trail' || m.k === 'notrail') { this.g.trail.apply(m); return; } const o = this.g.actors.find((q) => q.id === m.id); if (!o || !o.k9) return; if (m.k === 'pet') this.pet(o); else if (m.k === 'up' && !o.remote) o.up(); }
  // agarra el brazo: no puede disparar ni moverse, se le cae la moral y, si lo tenéis encañonado, lo normal es que se rinda
  bite(dog, o) {
    const g = this.g, h = o.ai, T = g.time + HOLD; if (h && h.a !== o) return; o.bitBy = dog; o.bitT = T; o.stunT = Math.max(o.stunT || 0, T + 0.4); o.stunK = 0.3; if (o.mount) o.mount.dismount(); if (o.gun.reload >= 0) o.gun.reload = -1; o.act = { type: 'bitten', t: 0, dur: 1, loop: true, two: 1 }; o.ads = o.sprint = false; if (h) { h.path = null; h.morale = (h.morale ?? 1) - 0.4; }
    const H = o.health; H.p.armR = Math.max(6, H.p.armR - 16); H.pain = Math.min(1, H.pain + 0.4); if (!H.bleeds.some((b) => b.part === 'armR')) H.bleeds.push({ part: 'armR', rate: 1.6, heavy: false, n: 1, age: 0 }); g.fx.blood?.(o.x, o.y, 0, 0, 0.5); g.audio?.speak('qaliri', 'pain', o.x, o.y, o.id % 8); g.events.emit('bite', o, dog);
  }
  free(o) { o.bitBy = null; o.bitT = 0; if (o.act && o.act.type === 'bitten') o.act = null; o.stunT = Math.min(o.stunT || 0, this.g.time + 0.5); }
  // ladra junto a una bomba o una mina que nadie había visto: queda localizada para todos
  warn(dog) { if (!this.auth) return; for (const m of this.g.mines.list) { if (m.st !== 0) continue; const w = m.w ? onWire(m, dog.x, dog.y) : null; if (dist(m.x, m.y, dog.x, dog.y) < 5 || (w && dist(w[0], w[1], dog.x, dog.y) < 2)) { this.g.mines.found(m, dog); return; } } }
}
