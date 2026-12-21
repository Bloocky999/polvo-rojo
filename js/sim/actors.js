// Actor: cuerpo físico, salud por zonas con protección balística y hemorragias,
// manejo del arma (cargadores reales, recámara, recarga táctica o en vacío) y pisadas.
import { clamp, lerp, angDiff, rnd, R as RNGG } from '../core/util.js';
import { WEAPONS, makeGun, coolGun, ammoW } from './weapons.js';
import { mkItem, MAGITEM } from './items.js';
import { Rig, makeKit, droppedGun } from '../render/rig.js';
import { STEP, GM } from '../world/materials.js';

const PARTS = { head: 35, thorax: 85, stomach: 70, armL: 60, armR: 60, legL: 65, legR: 65 };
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
    if (part === 'head' && this.helmet) { if (E < 750) { pen = false; prot = 'helmet'; } else if (E < 1600 && Math.random() < 0.3) { pen = false; prot = 'helmet'; } }
    }
    let d = pen ? dmg : dmg * 0.09;
    // una extremidad ya destrozada no absorbe más: la mitad del daño pasa al tronco (conmoción, hemorragia interna)
    if (/arm|leg/.test(part) && this.p[part] <= 0 && pen) { this.p.thorax -= d * 0.3; this.p.stomach -= d * 0.2; }
    this.p[part] -= d; this.pain = Math.min(1, this.pain + (pen ? 0.45 : 0.3));
    if (pen) {
      // probabilidad de lesión vascular grave según la zona; la energía del impacto también cuenta
      const heavy = ((part === 'thorax' || part === 'stomach') ? 0.45 : part.startsWith('leg') ? 0.3 : 0.18) * (E > 2500 ? 1.2 : 1), hv = Math.random() < heavy, rate = hv ? rnd(8, 14) : rnd(2.2, 5);
      // varios orificios en la misma zona son una sola herida que se trata de una vez (más caudal, no más vendas)
      const ex = this.bleeds.find((b) => b.part === part);
      if (ex) { ex.rate = Math.max(ex.rate, rate) + Math.min(ex.rate, rate) * 0.4; ex.heavy = ex.heavy || hv; ex.n = (ex.n || 1) + 1; ex.age = 0; } else this.bleeds.push({ part, rate, heavy: hv, n: 1, age: 0 });
      if (/arm|leg/.test(part) && Math.random() < (E > 1200 ? 0.4 : 0.18)) this.frac.add(part); }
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

// aplica un tratamiento a quien lo recibe (en su máquina) y lo levanta si ya puede tenerse en pie
export function applyTreat(target, med, part) {
  const msg = target.health.treat(med, part);
  if (target.downed && target.health.blood > 3700 && !target.health.bleeds.some((b) => b.heavy) && target.health.legFactor() > 0.5 && target.health.p.thorax > 20) { target.downed = false; target.revived = true; }
  return msg;
}
let NEXT_ID = 1;
export class Actor {
  constructor(game, o) {
    this.g = game; this.id = NEXT_ID++; this.team = o.team; this.isPlayer = !!o.player;
    this.x = o.x; this.y = o.y; this.px = o.x; this.py = o.y; this.vx = 0; this.vy = 0; this.r = 0.27;
    this.aim = o.dir || 0; this.aimP = this.aim; this.crouch = !!o.crouch; this.sprint = false; this.ads = false; this.alive = true; this.downed = false;
    this.health = new Health(o.armor || {});
    this.guns = (o.guns || ['akm']).map((id) => makeGun(id, o.mags)); this.gi = 0;
    this.kit = makeKit(o.kit || 'militia', this.id, o.role); this.role = o.role || null;
    this.grenades = o.grenades || 0; this.act = null; this.bandages = o.bandages ?? 2; this.indoor = false; this.low = false; this.blind = false; this.dragged = null;
    this.rig = new Rig(this.kit, this.gun.w.draw || this.gun.id);
    const R = game.renderer; R.lowActors.addChild(this.rig.root); R.lowShadow.addChild(this.rig.shadow);
    this.rig.shadow.scale.set(0.0085, 0.0068);
    this.stepD = 0; this.foot = 1; this.bloody = 0; this.lastShot = -99; this.supp = 0; this.litT = 0; this.flashlight = false;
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
  get eyeZ() { return this.downed ? 0.35 : this.crouch ? 1.02 : 1.58; }
  get muzzleZ() { return this.downed ? 0.3 : this.blind ? 1.22 : this.crouch ? 0.98 : 1.42; }
  get height() { return !this.alive || this.downed ? 0.35 : this.crouch ? 1.18 : 1.8; }
  // altura a la que apunta un tirador situado en (sx,sy,sz): el pecho si se ve; si no, la parte que asoma
  // (la cabeza tras un parapeto bajo). Se cachea un momento por tirador
  aimZFrom(s) {
    const g = this.g, c = this._az || (this._az = new Map()), e = c.get(s); if (e && g.time - e.t < 0.3 && e.h === this.height) return e.z;
    const W = g.world, ez = s.eyeZ || 1.5; let z = this.torsoZ;
    if (!W.los(s.x, s.y, ez, this.x, this.y, z)) { const hz = this.height - 0.12; if (W.los(s.x, s.y, ez, this.x, this.y, hz)) z = hz; }
    c.set(s, { t: g.time, z, h: this.height }); return z;
  }
  // inclinarse: los pies no se mueven; de cintura para arriba el cuerpo va a la izquierda o derecha DE LA PANTALLA,
  // se mire a donde se mire (ojos, arma, cabeza y tronco; sin atravesar muros)
  get lx() { return this.x + (this.leanX || 0); }
  get ly() { return this.y + (this.leanY || 0); }
  updateLean(dt) {
    const tgt = this.alive && !this.mount && !this.downed && !this.sprint ? this.leanT || 0 : 0;
    // muelle amortiguado: arranca y frena con suavidad, como un cuerpo con peso
    let L = this.lean || 0, V = this.leanV || 0; const n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n; for (let i = 0; i < n; i++) { V += ((tgt - L) * 170 - V * 25) * h; L += V * h; } this.lean = L; this.leanV = V;
    if (Math.abs(L) < 0.01 && !tgt) { this.lean = this.leanV = this.leanX = this.leanY = 0; return; }
    // hacia atrás (de espaldas al lado al que se inclina) la espalda da menos de sí que de costado o de frente
    const sg = Math.sign(L), back = Math.max(0, -Math.cos(this.aim) * sg), W = this.g.world, want = Math.min(1, Math.abs(L)) * 0.42 * (1 - 0.35 * back * back), z = this.crouch ? 0.95 : 1.4;
    let lim = want; for (let s = 0.05; s <= want + 0.14; s += 0.05) { const i = W.idx(this.x + sg * s, this.y); if (i < 0 || W.solidAt(i, z)) { lim = Math.max(0, s - 0.16); break; } }
    this.leanX = sg * Math.min(want, lim); this.leanY = 0;
  }
  get torsoZ() { return this.downed ? 0.25 : this.crouch ? 0.78 : 1.28; }
  // ---------------- movimiento con inercia y colisión con la rejilla
  move(dt, tvx, tvy, acc = 14, dec = 18) {
    if (this.mount) { this.speed = 0; this.vx = this.vy = 0; return; }
    this.px = this.x; this.py = this.y;
    const ax = tvx - this.vx, ay = tvy - this.vy, al = Math.hypot(ax, ay), maxA = ((tvx || tvy) ? acc : dec) * dt;
    if (al > maxA) { this.vx += (ax / al) * maxA; this.vy += (ay / al) * maxA; } else { this.vx = tvx; this.vy = tvy; }
    const sub = 2; for (let s = 0; s < sub; s++) { this.x += (this.vx * dt) / sub; this.y += (this.vy * dt) / sub; this.collide(); }
    this.speed = Math.hypot(this.x - this.px, this.y - this.py) / dt;
    const W = this.g.world; this.x = clamp(this.x, 0.4, W.wm - 0.4); this.y = clamp(this.y, 0.4, W.hm - 0.4);
    // pisadas
    if (this.speed > 0.3) { this.stepD += this.speed * dt; const stride = this.crouch ? 0.55 : this.sprint ? 0.95 : this.speed < 1.3 ? 0.6 : 0.72; if (this.stepD > stride) { this.stepD = 0; this.onStep(); } }
  }
  collide() {
    const W = this.g.world, r = this.r, inv = 8;
    for (let it = 0; it < 2; it++) {
      const x0 = Math.floor((this.x - r) * inv), x1 = Math.floor((this.x + r) * inv), y0 = Math.floor((this.y - r) * inv), y1 = Math.floor((this.y + r) * inv);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        if (cx < 0 || cy < 0 || cx >= W.gw || cy >= W.gh) continue; if (!W.block[cy * W.gw + cx]) continue;
        const bx = clamp(this.x, cx / inv, (cx + 1) / inv), by = clamp(this.y, cy / inv, (cy + 1) / inv);
        let dx = this.x - bx, dy = this.y - by, d = Math.hypot(dx, dy);
        if (d < r) { if (d < 1e-5) { dx = this.x - (cx + 0.5) / inv; dy = this.y - (cy + 0.5) / inv; d = Math.hypot(dx, dy) || 1; } const push = r - d; this.x += (dx / d) * push; this.y += (dy / d) * push; }
      }
    }
    // separación entre personajes
    for (const o of this.g.actors) { if (o === this || !o.alive) continue; const dx = this.x - o.x, dy = this.y - o.y, d = Math.hypot(dx, dy); if (d < 0.5 && d > 1e-4) { const p = (0.5 - d) * 0.5; this.x += (dx / d) * p; this.y += (dy / d) * p; } }
  }
  onStep() {
    const g = this.g, W = g.world, i = W.idx(this.x, this.y); if (i < 0) return;
    const gm = W.gmat[i]; let surf = STEP[gm]; if (W.debris[i]) surf = 'glass';
    // paso lento (caminando con cuidado): casi tan silencioso como agachado
    const slow = !this.sprint && this.speed < 1.3, loud = this.crouch ? (slow ? 0.22 : 0.32) : this.sprint ? 1 : slow ? 0.34 : 0.62;
    g.audio?.step(surf, this.x, this.y, loud, this.isPlayer, this.sprint);
    g.noise(this.x, this.y, this.crouch ? (slow ? 2 : 3) : this.sprint ? 16 : slow ? 3.5 : 7, 'step', this);
    this.foot = -this.foot; const ang = Math.atan2(this.vy, this.vx);
    if (gm === GM.SAND || gm === GM.DIRT || gm === GM.GRASS) { g.fx.footprint(this.x, this.y, ang, this.foot, this.bloody); if (this.sprint && gm === GM.SAND) g.fx.dustStep(this.x, this.y, 0xc8b08a); }
    else if (this.bloody > 0.05) g.fx.footprint(this.x, this.y, ang, this.foot, this.bloody);
    this.bloody *= 0.8;
    if (g.fx.pools) for (const p of g.fx.pools) if ((p.x - this.x) ** 2 + (p.y - this.y) ** 2 < p.r * p.r) this.bloody = 1;
  }
  // ---------------- arma
  // ---------------- acciones animadas (vendar, cambiar de arma, abrir puertas...)
  startAct(type, dur, o = {}) { if (this.act && (this.act.type === 'bandage' || this.act.type === 'aid') && type !== 'bandage' && type !== 'aid') return false; this.act = Object.assign({ type, t: 0, dur }, o); return true; }
  updateAct(dt) {
    const A = this.act; if (!A) return;
    A.t += dt / A.dur; if (A.cycle) A.cyc = (A.cyc || 0) + dt / A.cycle;
    if (A.mid && A.t >= 0.5) { const f = A.mid; A.mid = null; f(); }
    if (A.t >= 1) { if (A.loop) { A.t = 0; return; } this.act = null; A.done && A.done(); }
  }
  get busy() { return !!this.act && (this.act.type === 'bandage' || this.act.type === 'aid' || this.act.type === 'switch'); }
  // vendaje propio o de un compañero tendido; tapona la hemorragia más grave
  startBandage(target = this) {
    if (!this.alive || !target.alive || !target.health.bleeds.length || this.bandages <= 0 || this.busy) return false;
    const worst = target.health.bleeds.slice().sort((p, q) => q.rate - p.rate)[0], self = target === this;
    if (this.gun.reload >= 0) this.gun.reload = -1;
    this.g.audio?.foley('bandage', this.x, this.y, self ? 1 : 0.9);
    this.act = { type: self ? 'bandage' : 'aid', t: 0, dur: self ? 3.4 : 4.2, part: worst.part, target,
      mid: () => this.g.audio?.foley('bandage', this.x, this.y, 0.6),
      done: () => { if (target.alive && this.alive) { this.bandages--; target.health.bandage(); this.onBandaged && this.onBandaged(target); } } };
    return true;
  }
  // tratar una zona (propia o de un compañero) con un objeto del inventario
  startTreat(target, item, part, onDone) {
    if (!this.alive || !target.alive || this.busy || !item || (item.uses !== undefined && item.uses <= 0)) return false;
    const chk = target.health.canTreat(item.def.med, part); if (!chk.ok) return false;
    if (this.gun.reload >= 0) this.gun.reload = -1; const self = target === this, k = this.role === 'medic' ? 0.6 : 1;
    this.g.audio?.foley('bandage', this.x, this.y, 0.9);
    this.act = { type: self ? 'bandage' : 'aid', t: 0, dur: item.def.time * k * (self ? 1 : 1.15), part, target, med: item.def.med,
      mid: () => item.def.time > 3 && this.g.audio?.foley('bandage', this.x, this.y, 0.6),
      done: () => { if (!target.alive || !this.alive) return; const msg = applyTreat(target, item.def.med, part); this.medUsed = (this.medUsed || 0) + 1; if (this.inv) this.inv.consume(item); else if (item.uses !== undefined) item.uses--;
        // en red, quien recibe la cura está en otra máquina: se le envía (aquí se ve al momento en su espejo)
        if (target.remote) this.g.net?.sendTreat(target, item.def.med, part, this);
        onDone && onDone(msg); } };
    return true;
  }
  // granada de mano: sacar la anilla, echar el brazo atrás y soltar a mitad del gesto
  throwGrenade(tx, ty) {
    if (!this.alive || this.busy || this.downed || this.mount) return false;
    let it = null; if (this.inv) { it = this.inv.find((i) => i.def.kind === 'grenade'); if (!it) return false; } else if (!(this.grenades > 0)) return false;
    if (this.gun.reload >= 0) this.gun.reload = -1;
    this.g.audio?.play('gren_pin', this.x, this.y, { gain: 0.7, wet: 0.2 });
    this.act = { type: 'throw', t: 0, dur: 0.85, mid: () => { if (!this.alive) return; if (it) this.inv.consume(it); else this.grenades--; this.g.explosives.throwGrenade(this, tx, ty); } };
    return true;
  }
  // onda expansiva: daño repartido por todo el cuerpo, más fracturas y hemorragias cerca
  blast(k, sx, sy, owner) {
    if (!this.alive) return; if (this.remote) { if (this.g.net?.isHost) this.g.net.remoteBlast(this, k, sx, sy, owner); return; } const H = this.health, dx = this.x - sx, dy = this.y - sy, d = Math.hypot(dx, dy) || 1;
    const T = { head: 30, thorax: 75, stomach: 60, armL: 40, armR: 40, legL: 55, legR: 55 };
    for (const p in T) H.p[p] -= T[p] * k * (this.downed ? 0.7 : 1);
    if (k > 0.25) { const pt = Math.random() < 0.5 ? 'stomach' : Math.random() < 0.5 ? 'legL' : 'legR', rate = 5 + 10 * k, ex = H.bleeds.find((b) => b.part === pt); if (ex) { ex.rate = Math.max(ex.rate, rate) + Math.min(ex.rate, rate) * 0.4; ex.heavy = ex.heavy || k > 0.45; } else H.bleeds.push({ part: pt, rate, heavy: k > 0.45, n: 1, age: 0 }); if (Math.random() < k) H.frac.add(Math.random() < 0.5 ? 'legL' : 'legR'); }
    H.pain = Math.min(1, H.pain + k); this.supp = 1;
    this.lastHit = { part: 'thorax', E: 3000 * k, dx: dx / d, dy: dy / d, pen: true }; this.lastHitFrom = [sx, sy];
    if (H.p.head <= 0 || H.p.thorax <= 0) { H.dead = true; H.cause = 'explosión'; }
    if (this.act) this.act = null;
    this.onHit && this.onHit({ pen: true, prot: '', part: 'thorax', dmg: 60 * k }, owner);
    if (H.dead) this.die(Math.atan2(dy, dx), owner);
  }
  switchGun(i) {
    if (i === this.gi || i >= this.guns.length || this.gun.reload >= 0 || this.busy) return; this.glMode = false;
    this.g.audio?.foley('switch', this.x, this.y, 0.8); this.gun.cd = 0.6;
    const same = (this.guns[i].w.draw || this.guns[i].id) === (this.gun.w.draw || this.gun.id);
    this.act = { type: 'switch', t: 0, dur: same ? 0.3 : 0.55, mid: () => { this.gi = i; this.gun.cd = 0.3; this.rig.setGun(this.gun.w.draw || this.gun.id); } };
  }
  // ---------------- inventario: armas desde las ranuras, cargadores reales
  setInventory(inv) { this.inv = inv; this.gunsFromInv(); this.syncMags(); }
  gunsFromInv() {
    const S = this.inv.slots, list = [];
    if (S.primary) { list.push(S.primary.gun); }
    if (S.sidearm) list.push(S.sidearm.gun);
    if (S.primary && S.primary.def.gun === 'm4gl') { S.primary.gl = S.primary.gl || makeGun('m203', 1); S.primary.gun.gl = S.primary.gl; }
    if (!S.primary || !S.primary.gun.gl) this.glMode = false;
    const cur = this.guns && this.guns[this.gi]; this.guns = list.length ? list : [makeGun('g19', 1)];
    this.gi = Math.max(0, this.guns.indexOf(cur)); if (this.rig) this.rig.setGun(this.gun.w.draw || this.gun.id);
    this.health.helmet = S.helmet ? 1 : 0; if (!S.armor) this.health.plate = 0; else if (!this.health.plate && !this._plateGone) this.health.plate = 100;
  }
  syncMags() { if (!this.inv) return; for (const gun of this.guns.concat(this.guns.filter((q) => q.gl).map((q) => q.gl))) { if (gun.w.tube) { const n = this.inv.shellCount('12g'); gun.mags = n ? [n] : []; } else if (gun.w.magType) gun.mags = this.inv.mags(gun.w.magType); } }
  get grenadeCount() { return this.inv ? this.inv.count((it) => it.def.kind === 'grenade') : this.grenades || 0; }
  startReload() {
    const gun = this.gun; if (this.inv && !gun.w.mounted) this.syncMags();
    if (gun.reload >= 0 || !gun.mags.length || this.busy) return false;
    // escopeta de tubo: cartucho a cartucho hasta llenar (disparar interrumpe la carga)
    if (gun.w.tube) { if (gun.mag + gun.chamber >= gun.w.mag + 1) return false; gun.empty = gun.chamber === 0; gun.reload = 0; gun.reloadDur = gun.w.shellT * (gun.empty ? 1.6 : 1); gun._stage = 9; gun.tubeLoad = true; return true; }
    if (gun.mag >= gun.w.mag) return false;
    gun.empty = gun.chamber === 0; gun.reload = 0; gun.reloadDur = gun.empty ? gun.w.empty : gun.w.tac; gun._stage = 0;
    return true;
  }
  updateGun(dt) {
    this.updateAct(dt); this.updateLean(dt);
    for (const q of this.guns) { coolGun(q, dt); if (q.gl) coolGun(q.gl, dt); } if (this.mount) coolGun(this.mount.gun, dt);
    { const hg = this.gun; if (hg.heat > 0.5 && this.alive && Math.random() < (hg.heat - 0.45) * dt * 9) { const M = this.mount, L = M ? M.len : 0.85, ox = M ? M.x : this.x, oy = M ? M.y : this.y;
      this.g.fx.spawn('high', this.g.fx.T.puff[(Math.random() * 3) | 0], { x: ox + Math.cos(this.aim) * L * rnd(0.65, 1), y: oy + Math.sin(this.aim) * L * rnd(0.65, 1), z: 1.3, vx: rnd(-0.1, 0.1), vy: rnd(-0.1, 0.1), s0: 0.05, s1: rnd(0.3, 0.55), a0: 0.12 + hg.heat * 0.22, a1: 0, life: rnd(1, 1.8), drag: 0.5, wind: 1.2, tint: 0xd4d2cc, vr: rnd(-1, 1) }); } }
    const gun = this.gun, w = gun.w; gun.cd -= dt; gun.bloom = Math.max(0, gun.bloom - dt * 0.05 - gun.bloom * dt * 3); gun.recoil = Math.max(0, gun.recoil - dt * 9);
    if (gun.reload >= 0) {
      gun.reload += dt / gun.reloadDur; const t = gun.reload, A = this.g.audio, fam = gun.id === 'g19' ? 'g19' : gun.id === 'm4' ? 'm4' : (gun.id === 'pkm' || gun.w.mounted) ? 'pkm' : 'ak';
      if (gun._stage === 0 && t > 0.12) { gun._stage = 1; A?.foley(fam + '_out', this.x, this.y, 1); if ((gun.empty || this.isPlayer === false) && !gun.w.mounted) this.g.fx.magDrop(this.x + Math.cos(this.aim) * 0.3, this.y + Math.sin(this.aim) * 0.3, this.aim); }
      if (gun._stage === 1 && t > 0.6) { gun._stage = 2; A?.foley(fam + '_in', this.x, this.y, 1); }
      if (gun._stage === 2 && gun.empty && t > 0.86) { gun._stage = 3; A?.foley(fam + '_bolt', this.x, this.y, 1); }
      if (gun.tubeLoad) { if (t >= 1) { gun.reload = -1; const box = this.inv && this.inv.shells('12g', gun.prefAmmo || gun.ammo);
          if (box) { const first = gun.mag + gun.chamber === 0; this.inv.consume(box, 1); const bt = box.ammo || box.def.ammo; if (first || gun.chamber === 0) { gun.chamber = 1; gun.ammo = bt; } else gun.mag++; if (first) gun.ammo = bt; A?.foley('g19_in', this.x, this.y, 0.9); if (gun.empty) A?.foley('m4_bolt', this.x, this.y, 0.8); }
          this.syncMags(); if (box && gun.mag + gun.chamber < gun.w.mag + 1 && gun.mags.length) { gun.empty = false; gun.reload = 0; gun.reloadDur = gun.w.shellT; } else gun.tubeLoad = false; }
      } else if (t >= 1) {
        gun.reload = -1;
        if (this.inv && !gun.w.mounted) {
          // saca el mejor cargador del chaleco/bolsillos (o de la mochila) y guarda el viejo en su hueco
          const it = this.inv.bestMag(gun.w.magType, gun.prefAmmo || gun.ammo);
          if (it) { const parent = it.parent, px = it.x, py = it.y, pr = it.rot; parent.remove(it); const nm = it.count;
            if (!gun.empty && gun.mag > 0 && !gun.w.launcher) { const old = mkItem(gun.magDef || MAGITEM[gun.w.magType], { count: gun.mag, ammo: gun.ammo }); if (!parent.place(old, px, py, pr)) this.inv.add(old); }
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
  canFire() { const gun = this.gun; return this.alive && !this.downed && gun.reload < 0 && gun.cd <= 0 && !this.sprint && !(this.act && (this.act.type === 'clear' || this.act.type === 'barrel' || this.act.type === 'glswap')); }
  // encasquillamiento: tirar del cerrojo, sacar el cartucho atascado y volver a alimentar
  startClear() {
    const gun = this.gun; if (!gun.jam || (this.act && (this.act.type === 'clear' || this.act.type === 'barrel')) || this.busy) return false;
    if (gun.reload >= 0) gun.reload = -1; const fam = gun.id === 'g19' ? 'g19' : gun.id === 'm4' || gun.id === 'm4gl' || gun.id === 'm249' || gun.id === 'mk14' ? 'm4' : gun.w.mounted || gun.id === 'pkm' ? 'pkm' : 'ak';
    this.g.audio?.foley(fam + '_bolt', this.x, this.y, 0.9);
    this.act = { type: 'clear', t: 0, dur: (gun.w.barrel ? 2.4 : 1.5) * (this.isPlayer ? 1 : 1.2), mid: () => this.g.audio?.foley(fam + '_bolt', this.x, this.y, 0.8),
      done: () => { gun.jam = false; gun.chamber = 0; if (gun.mag > 0) { gun.mag--; gun.chamber = 1; } this.g.fx.casing(this.x, this.y, this.aim, gun.w.steel, null); } };
    return true;
  }
  // cambio de cañón (ametralladoras de cinta): el de repuesto entra frío
  startBarrel() {
    const gun = this.gun; if (!gun.w.barrel || gun.w.mounted && !this.mount || gun.heat < 0.3 || this.busy || (this.act && (this.act.type === 'clear' || this.act.type === 'barrel'))) return false;
    if (gun.reload >= 0) gun.reload = -1; this.g.audio?.foley('switch', this.x, this.y, 0.9);
    this.act = { type: 'barrel', t: 0, dur: 5.2, mid: () => this.g.audio?.foley('pkm_in', this.x, this.y, 0.8), done: () => { gun.heat = 0.08; gun.hot = false; gun.jam = false; } };
    return true;
  }
  // dispara una bala; spread en radianes; aimZ = altura objetivo; aimDist = distancia al punto apuntado
  fire(spread, aimZ, aimDist) {
    const gun = this.gun, w = gun.w, g = this.g;
    if (gun.jam || gun.hot) { if (gun.cd <= 0) { g.audio?.foley('dryfire', this.x, this.y, 0.7); gun.cd = 0.35; } if (!this.isPlayer) { if (gun.jam) this.startClear(); else if (w.barrel && gun.heat > 0.85) this.startBarrel(); } return false; }
    if (gun.chamber === 0) { g.audio?.foley('dryfire', this.x, this.y, 0.8); gun.cd = 0.25; return false; }
    gun.chamber = 0; if (gun.mag > 0) { gun.mag--; gun.chamber = 1; }
    gun.cd = 60 / w.rpm;
    // calor del cañón: más dispersión en caliente, riesgo de encasquillamiento y, al límite, el arma deja de disparar
    gun.heat = Math.min(1, (gun.heat || 0) + w.heat); spread *= 1 + Math.max(0, gun.heat - 0.4) * 1.5;
    if (gun.heat >= 1 && !w.mounted) gun.hot = true;
    if (gun.heat > 0.65 && Math.random() < (gun.heat - 0.65) * (w.barrel ? 0.025 : 0.05)) gun.jam = true;
    // error de altura del tirador: crece con la distancia, así que a lo lejos parte de las balas pegan en la cobertura baja
    if (!w.launcher) aimZ += RNGG.gauss() * (0.05 + Math.min(aimDist, 150) * 0.0042) * (this.mount ? 0.45 : this.ads ? 0.8 : 1);
    if (w.rocket) { // RPG-7: cohete casi recto, con chorro trasero
      const a0 = this.aim + RNGG.gauss() * spread * 0.6; g.explosives.rocket(this, a0, aimDist, this.muzzleZ + 0.1, aimZ);
      gun.recoil = 1; this.lastShot = g.time; return true;
    }
    if (w.launcher) { // M203: la granada sale hacia el punto apuntado con arco
      const a0 = this.aim + RNGG.gauss() * spread * 0.6; g.explosives.launch(this, a0, aimDist * (1 + RNGG.gauss() * 0.04), this.muzzleZ);
      g.fx.dustStep(this.x + Math.cos(this.aim) * 0.9, this.y + Math.sin(this.aim) * 0.9, 0xb0aca4); gun.recoil = 1; this.lastShot = g.time; return true;
    }
    const a = this.aim + (RNGG.gauss() * 0.75) * spread, M = this.mount;
    const mz = M ? M.z : this.muzzleZ, L = M ? M.len : gun.id === 'pkm' ? 1.2 : gun.id === 'g19' ? 0.45 : 0.9;
    const ox = M ? M.x : this.lx, oy = M ? M.y : this.ly;
    const mx = ox + Math.cos(this.aim) * L, my = oy + Math.sin(this.aim) * L;
    // inclinación hacia el punto apuntado; de cerca puede ser mucha (un agachado a un metro está muy por debajo del arma)
    let slope = clamp((aimZ - mz) / Math.max(aimDist - 0.35, 0.3), aimDist < 4 ? -1.6 : -0.3, aimDist < 4 ? 0.6 : 0.2) + RNGG.gauss() * spread * 0.35;
    const wb = ammoW(w, gun.ammo), np = wb.pellets || 1; gun._n = (gun._n || 0) + 1; const pel = [], bx = ox + Math.cos(this.aim) * (M ? 0.5 : 0.35), by = oy + Math.sin(this.aim) * (M ? 0.5 : 0.35);
    for (let k = 0; k < np; k++) { const pa = np > 1 ? a + RNGG.gauss() * (w.choke || 0.04) : a, ps = np > 1 ? slope + RNGG.gauss() * (w.choke || 0.04) * 0.5 : slope, n = np > 1 ? 1 + k : gun._n;
      g.ballistics.fire(this, wb, bx, by, mz, pa, ps, n); pel.push([+pa.toFixed(5), +ps.toFixed(5), n]); }
    const mf = w.snd === 'dshk' ? 'pkm' : gun.id === 'pkm_t' ? 'pkm' : gun.id;
    g.fx.muzzle(mx, my, this.aim, mf);
    if (g.net) g.net.localFire(this, { w: gun.id, am: gun.ammo, ox: +bx.toFixed(3), oy: +by.toFixed(3), z: +mz.toFixed(3), mx: +mx.toFixed(2), my: +my.toFixed(2), a: +this.aim.toFixed(4), p: pel, mf, mf2: M && w.snd === 'dshk' ? 'pkm' : 0, mt: M ? g.emplacements.indexOf(M) : -1, st: !!w.steel, snd: w.snd || gun.id });
    if (M) { M.recoil = 1; if (w.snd === 'dshk') { g.fx.muzzle(mx, my, this.aim, 'pkm'); g.renderer.cam.shake = Math.max(g.renderer.cam.shake, this.isPlayer ? 0.06 : 0); } }
    g.fx.casing(ox, oy, this.aim, w.steel, (x, y, final) => g.audio?.casing(x, y, g.world.groundAt(x, y), final));
    g.audio?.gunshot(w.snd || gun.id, mx, my, mz, this.isPlayer);
    g.noise(mx, my, w.loud, 'shot', this);
    gun.bloom += w.bloom; gun.recoil = 1; this.lastShot = g.time; this.litT = 0.15;
    if (gun.chamber === 0 && gun.mag === 0) g.audio?.foley('lastround', this.x, this.y, 0.6);
    return true;
  }
  // ---------------- daño
  takeHit(part, dmg, E, dx, dy, shooter, force) {
    if (!this.alive) return null;
    const res = this.health.hit(part, dmg, E, force);
    const g = this.g;
    if (res.pen && this.act && this.act.type !== 'switch') this.act = null; // un impacto interrumpe vendajes y gestos
    if (res.prot === 'plate') { g.audio?.impact('plate', this.x, this.y, 1.2, false); g.fx.impact(this.x - dx * 0.2, this.y - dy * 0.2, 1.2, 'metal', 0x888888, -dx, -dy, false); }
    else if (res.prot === 'helmet') { g.audio?.impact('helmet', this.x, this.y, 1.7, false); g.fx.impact(this.x - dx * 0.15, this.y - dy * 0.15, 1.7, 'metal', 0x888888, -dx, -dy, true); }
    else { g.fx.blood(this.x, this.y, dx, dy, part === 'head' ? 1.3 : 1); g.audio?.impact('flesh', this.x, this.y, 1.2, false); }
    this.rig.hit(Math.atan2(dy, dx)); this.hitDirT = 1;
    this.lastHitFrom = shooter ? [shooter.x, shooter.y] : null; this.lastHit = { part, E, dx, dy, pen: res.pen };
    if (this.remote) { this.health.dead = false; if (g.net?.isHost) g.net.remoteHit(this, part, dmg, E, dx, dy, shooter, res); return res; }
    if (this.health.dead) this.die(Math.atan2(dy, dx), shooter);
    this.onHit && this.onHit(res, shooter);
    return res;
  }
  die(fallAng, killer) {
    if (!this.alive) return; this.alive = false; const wasDowned = this.downed; this.downed = false; const g = this.g;
    if (this.mount) this.mount.dismount();
    const lh = this.lastHit, bleed = !lh || this.health.cause === 'hemorragia';
    const R = this.rig; R.root.position.set(this.x, this.y);
    R.onRagEvent = (ev, rag) => {
      const [bx, by] = R.bodyCenter();
      if (ev === 'chest') { g.audio?.foley('bodyfall', bx, by, 1); const gm = g.world.groundAt(bx, by); if (gm === GM.SAND || gm === GM.DIRT || gm === GM.RUBBLE) for (let k = 0; k < 3; k++) g.fx.dustStep(bx + rnd(-0.4, 0.4), by + rnd(-0.4, 0.4), 0xc8b08a); }
      else if (ev === 'pelvis' && rag.type === 'kneel') g.audio?.foley('bodyfall', bx, by, 0.45);
      else if (ev === 'settle' && !this._pool) { this._pool = true; g.fx.bloodPool(bx, by, rnd(0.9, 1.5)); }
    };
    R.die({ ang: fallAng, aim: this.aim, part: lh ? lh.part : 'thorax', E: lh ? lh.E : 0, bleed, vx: this.vx, vy: this.vy, crouch: this.crouch || wasDowned, world: g.world, x: this.x, y: this.y });
    this.vx = this.vy = 0;
    // el arma sale despedida de las manos
    const dg = droppedGun(this.gun.w.draw || this.gun.id), ha = this.aim; dg.position.set(this.x + Math.cos(ha) * 0.35, this.y + Math.sin(ha) * 0.35); dg.rotation = this.aim + rnd(-0.6, 0.6); g.renderer.lowProps.addChild(dg);
    const v = [Math.cos(fallAng) * rnd(0.6, 1.8) + rnd(-0.6, 0.6), Math.sin(fallAng) * rnd(0.6, 1.8) + rnd(-0.6, 0.6)], vr = rnd(-7, 7);
    g.fx.dyn.push({ t: 0, update(dt) { this.t += dt; const k = Math.max(0, 1 - this.t * 2.2); dg.x += v[0] * dt * k; dg.y += v[1] * dt * k; dg.rotation += vr * dt * k; return this.t > 0.6; } });
    setTimeout(() => g.audio?.foley('weapondrop', dg.x, dg.y, 0.8), 220);
    // red de seguridad: si el ragdoll no llega a reposar, el charco aparece igualmente
    setTimeout(() => { if (!this._pool) { this._pool = true; const [bx, by] = R.bodyCenter(); g.fx.bloodPool(bx, by, rnd(0.9, 1.5)); } }, 5000);
    g.events.emit('death', this, killer, fallAng);
  }
  render(dt, alpha) {
    const x = lerp(this.px, this.x, alpha), y = lerp(this.py, this.y, alpha);
    const gun = this.gun;
    this.rig.update({ act: this.act, low: this.low && !this.ads, blind: this.blind, hurt: this.downed && this.lastHit ? this.lastHit.part : null, mountHands: this.mount && this.alive ? this.mount.hands() : null, x, y, leanX: this.leanX || 0, leanY: this.leanY || 0, gl: !!this.glMode, aim: this.aim, vx: this.vx, vy: this.vy, crouch: this.crouch || this.downed, ads: this.ads, sprint: this.sprint && this.speed > 2.5, reload: gun.reload, empty: gun.empty, recoil: gun.recoil, dead: !this.alive, dt });
    this.rig.root.zIndex = this.alive ? 10 + y * 0.001 : 0;
    const sd = this.g.sunShadow || [0.5, -0.2]; const sh = this.rig.shadow; const h = this.alive ? this.height : 0.25;
    const bc = this.alive ? null : this.rig.bodyCenter(); sh.position.set((bc ? bc[0] : x) + sd[0] * h * 0.45, (bc ? bc[1] : y) + sd[1] * h * 0.45); if (bc) sh.scale.set(0.012, 0.009); sh.alpha = (this.alive ? 0.5 : 0.25) * this.sunlit + 0.12; sh.visible = this.rig.root.visible && this.rig.root.alpha > 0.05;
    sh.alpha *= this.rig.root.alpha;
  }
}
