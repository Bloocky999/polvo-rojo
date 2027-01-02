// Vistas: el dibujo de lo que la simulación solo guarda como datos. Cada personaje, puerta, arma fija y proyectil existe
// sin nada de esto; aquí se crea su muñeco o su sprite cuando aparece y se coloca en cada fotograma mirando su estado.
// La dependencia va en un solo sentido: las vistas leen la simulación, la simulación no sabe que existen.
import { freeSide } from '../sim/bare.js';
import { irBits } from '../sim/weapons.js';
import { beltLeft } from '../sim/mags.js';
import { drawM2 } from './vehicleArt.js';
import { paintGun, gunTex } from './gunArt.js';
import { hatchOpen } from '../sim/turret.js';
import { lerp, rnd, clamp, angDiff } from '../core/util.js';
import { GM } from '../world/materials.js';
import { Rig, droppedGun, GUNS, LIE } from './rig.js';
import { bodyShadow, volShadow, MAXB } from './shade.js';
import { paintDoor, TPPM } from './paint.js';
import { VehicleView, poseOf } from './vehicles.js';
import { FiresView, muzzleAt } from './firesView.js';
import { GasView } from './gasView.js';
import { HumoView } from './humoView.js';
import { SkyView } from './skyView.js';
import { HeliView } from './heliView.js';
import { StormFx } from './stormFx.js';
import { boarding } from './boarding.js';
import { backed } from '../sim/spots.js';
import { DogView, drawItem } from './dogRig.js';
import { fit } from './skins.js';
import { lean, fallen } from './lean.js';
const PX = window.PIXI;
// manos en el volante: giran con la dirección
const wheelHands = (v, Q) => { const s = v.def.seats[0], a = v.st * 1.6, X = s.x + 0.38; return [-1, 1].map((k) => (Q.at || ((p, q) => v.toWorld(p, q)))(X - Math.sin(a) * k * 0.05, s.y + Math.cos(a) * k * 0.17)); };
import { BeltParts, BELT, beltId, reloadPose2, mountedHands } from './reload.js';
const gunLook = (a) => { const q = a.guns[a.gi]; return q.w.draw || q.id; }; // el arma que lleva encima (no la fija que esté usando)

export class ActorView {
  constructor(game, a) {
    this.g = game; this.a = a; const R = game.renderer; fit(a.kit); this.rig = new Rig(a.kit, gunLook(a));
    R.lowActors.addChild(this.rig.root); this.rig.shadow.blendMode = MAXB; R.actorShadow.addChild(this.rig.shadow);
    this.shN = a.id & 1; if (a.team) this.rig.root.alpha = 0; // los hostiles aparecen solo cuando se les ve
  }
  // muerte: el cuerpo cae (ragdoll), el arma sale despedida y se forma el charco
  fall() {
    const g = this.g, a = this.a, R = this.rig, F = a.fall; if (a.veh || this.fallen) return; // en un vehículo, el cuerpo se queda en su asiento hasta que lo saquen
    this.fallen = true; if (R.root.alpha > 0.5) a._seenDead = true; R.root.position.set(a.x, a.y); R.setGun(gunLook(a));
    R.onRagEvent = (ev, rag, X, Y) => {
      const [bx, by] = R.bodyCenter(); if (ev === 'drop') { this.letGo && this.letGo(); return; } if (ev === 'step') { const x = a.x + X * LIE, y = a.y + Y * LIE; g.fx.dustStep(x, y, 0xc8b08a); g.fx.decal(g.fx.T.soft, x + rnd(-0.15, 0.15), y + rnd(-0.15, 0.15), rnd(0.07, 0.16), rnd(0, 6), 0x4a0c08, 0.5, 1); return; } // trastabillando, va goteando
      if (ev === 'chest') { g.audio?.foley('bodyfall', bx, by, 1); const gm = g.world.groundAt(bx, by); if (gm === GM.SAND || gm === GM.DIRT || gm === GM.RUBBLE) for (let k = 0; k < 3; k++) g.fx.dustStep(bx + rnd(-0.4, 0.4), by + rnd(-0.4, 0.4), 0xc8b08a); }
      else if (ev === 'pelvis' && rag.type === 'kneel') g.audio?.foley('bodyfall', bx, by, 0.45);
      else if (ev === 'settle') this.pool();
    };
    R.die(Object.assign({ world: g.world, x: a.x, y: a.y }, F));
    if (a.unarmed) return; // el arma sale despedida de las manos
    const dg = droppedGun(gunLook(a)), ha = a.aim, fallAng = F.ang; dg.position.set(a.x + Math.cos(ha) * 0.35, a.y + Math.sin(ha) * 0.35); dg.rotation = ha + rnd(-0.6, 0.6); g.renderer.lowProps.addChild(dg);
    const sf = F.soft ? 0.16 : 1, loose = () => { const v = [(Math.cos(fallAng) * rnd(0.6, 1.8) + rnd(-0.6, 0.6)) * sf, (Math.sin(fallAng) * rnd(0.6, 1.8) + rnd(-0.6, 0.6)) * sf], vr = rnd(-7, 7) * sf;
    g.fx.dyn.push({ t: 0, update(dt) { this.t += dt; const k = Math.max(0, 1 - this.t * 2.2); dg.x += v[0] * dt * k; dg.y += v[1] * dt * k; dg.rotation += vr * dt * k; return this.t > 0.6; } });
    setTimeout(() => g.audio?.foley('weapondrop', dg.x, dg.y, F.soft ? 0.18 : 0.8), 220); };
    // la sigue agarrando mientras le queden fuerzas; al caer, se le escapa
    if (R.rag.brain && R.rag.brain.hold) { this.gunIn = dg; dg.zIndex = 0.5; g.renderer.lowActors.addChild(dg); this.letGo = () => { this.letGo = this.gunIn = null; if (dg.destroyed) return; dg.visible = true; dg.alpha = 1; g.renderer.lowProps.addChild(dg); loose(); }; } else loose();
  }
  // el charco sale de debajo de la herida, cuando ya está en el suelo
  pool() { if (this._pool || (this.a.hush && this.a.fall && this.a.fall.part === 'thorax')) return; this._pool = true; const R = this.rig, w = R.rag.brain ? R.rag.brain.wound() : null, [bx, by] = w ? [R.root.x + w[0] * LIE, R.root.y + w[1] * LIE] : R.bodyCenter(); this.g.fx.bloodPool(bx, by, rnd(0.9, 1.5)); }
  // a bordo: hacia dónde mira el cuerpo y si lleva el arma recogida. En su asiento el tronco sigue al vehículo y solo gira la
  // cabeza; en la caja, al aire libre, se vuelve y encara el arma mientras apunta o dispara
  aboard(dt, Q) {
    const a = this.a, v = a.veh || (a.trans && a.trans.v); if (a.pull && a.pull.ang !== undefined && a.pull.t > 0.36) { this.st = ''; this.face = (this.face ?? a.pull.ang) + angDiff(a.pull.ang, this.face ?? a.pull.ang) * Math.min(1, dt * 9); return { on: true, stow: true, look: 0, face: this.face }; }
    if (v && a.veh && (!a.alive || a.downed)) { this.st = ''; this.face = (Q ? Q.h : v.h) + v.def.seats[a.seat].dir; return { on: true, stow: true, look: 0, face: this.face }; } // caído en su asiento
    if (!v || !a.alive) { if (this.st) { this.st = ''; this.turn = a.alive ? angDiff(this.face ?? a.aim, a.aim) : 0; } if (this.turn) { this.turn *= Math.exp(-dt * 9); if (Math.abs(this.turn) < 0.01) this.turn = 0; } this.face = a.aim + (this.turn || 0); return { on: false, stow: false, look: a.headTo !== undefined && a.act && a.act.type === 'mortar' ? clamp(angDiff(a.headTo, this.face), -1.1, 1.1) : 0, face: this.face }; } // recién bajado, el tronco acaba de girar hacia donde mira
    const BP = boarding(a, v, Q), T = a.trans, s = v.def.seats[T ? (T.d < 0 ? T.seat0 : T.s) : a.seat], t = this.g.time; if (a.ads || a.gun.recoil > 0.3) this.upT = t;
    const port = !T && !!s.port && !!a.pv, up = port ? a.portK > 0.02 : !T && !a.mount && !!s.fire && t - (this.upT ?? -9) < 1.2, base = (Q ? Q.h : v.h) + s.dir, to = BP ? BP.face : a.mount && Q ? Q.aim(a.mount) : port ? base + clamp(angDiff(a.aim, base), -0.7, 0.7) * 0.14 * a.portK : a.mount || up ? a.aim : base, st = `${v.id} ${T ? 't' + T.d : a.seat} ${up}`;
    if (st !== this.st) { this.st = st; this.turn = angDiff(this.face ?? a.aim, to); } this.turn *= Math.exp(-dt * 8); this.face = to + this.turn;
    return { on: true, stow: !up, bp: BP, face: this.face, port, look: port ? clamp(angDiff(a.aim, this.face), -1.1, 1.1) * 0.85 * a.portK : BP || a.mount || to === a.aim ? 0 : clamp(angDiff(a.aim, this.face), -1.1, 1.1) };
  }
  // alguien a quien no se ve puede delatarse por su sombra: si la punta asoma por la esquina o por la puerta a un suelo que sí se ve, se dibuja
  // (el sombreador la recorta a lo que el operador tiene a la vista). De 0 a 1
  tell(a, x, y, dt) {
    const g = this.g, V = g.viewer && !g.viewer.gone ? g.viewer : g.player && g.player.a; if (!a.team || !a.alive || a._vis || !V || !V.alive || V.team === a.team || a.veh || a.ride) { this.tk = Math.max(0, (this.tk || 0) - dt * 4); return a._vis ? 0 : this.tk; }
    if ((this.tkT = (this.tkT || 0) - dt) <= 0) { this.tkT = 0.1; const W = g.world, L = [], h = a.crouch ? 1.15 : 1.75, sd = g.sunShadow || [0.5, -0.2], cerca = Math.hypot(x - V.x, y - V.y) < 45; this.tl = new Set(); // solo la luz que le da de verdad, y solo el trozo de sombra que no queda detrás de una pared
      if (cerca) { if ((g.env ? g.env.dark ?? (g.night ? 1 : 0) : 0) < 0.9 && !W.roofed(x, y)) L.push([...sd, null]); const R = g.renderer.lamps; if (R && R.on) for (const l of R.list) { const d = Math.hypot(l.x - x, l.y - y); if (d < 15 && d > 0.2 && W.losHard(x, y, 1.5, l.x, l.y, 1.9)) L.push([(x - l.x) / (l.z - 1), (y - l.y) / (l.z - 1), l]); } }
      this.tw = 0; for (const s of L) { const m = Math.hypot(s[0], s[1]), q = m > 1.9 ? 1.9 / m : 1; if ([0.55, 0.8, 1].some((k) => { const u = x + s[0] * q * h * k, v = y + s[1] * q * h * k; return W.losHard(x, y, 0.6, u, v, 0.1) && W.losHard(V.lx, V.ly, V.eyeZ, u, v, 0.05); })) { this.tw = 1; this.tl.add(s[2]); } } }
    this.tk = (this.tk || 0) + ((this.tw || 0) - (this.tk || 0)) * Math.min(1, dt * 10); return this.tk;
  }
  // fuera de la pantalla (con 4 m de margen) no se dibuja ni se anima; un cuerpo cayendo sí se sigue calculando
  render(dt, alpha, V) {
    const a = this.a, off = V && (a.x < V.x0 - 4 || a.x > V.x0 + V.vw + 4 || a.y < V.y0 - 4 || a.y > V.y0 + V.vh + 4); this.rig.root.renderable = this.rig.shadow.renderable = !off;
    if (off) { this.rig.root.visible = this.rig.shadow.visible = false; for (const s of this.lampSh || []) s.visible = false; this.away = 1; this.offT = a.alive ? 1 : (this.offT || 0) + dt; if (a.alive || this.offT > 6) return; } else if (this.away) { this.away = 0; this.rig.root.visible = this.rig.root.alpha > 0.02; }
    if (a.ride && a.ride.hide) { this.rig.root.visible = this.rig.shadow.visible = false; for (const s of this.lampSh || []) s.visible = false; this.hid = 1; return; } if (this.hid) { this.hid = 0; this.rig.root.visible = true; } // de camino: lo dibuja lo que le lleva
    if (a.team === 0 && a.alive) this.rig.wear(a.health.helmet, a.health.plateClass); const look = gunLook(a); if (look !== this.rig.gunId) this.rig.setGun(look); { const q = a.primary, fix = a.act && /^cano/.test(a.act.type); this.rig.setSil(q && (q.sil || fix) && !a.mount && GUNS[look], q ? q.cw : 0); this.rig.setIr(!a.mount && GUNS[look] && q ? irBits(q) : 0); }
    let x = lerp(a.px, a.x, alpha), y = lerp(a.py, a.y, alpha); const gun = a.gun, car = a.veh || (a.trans && a.trans.v), Q = car && !car.asleep ? poseOf(this.g, car, alpha) : null, B = this.aboard(dt, Q);
    // a bordo se dibuja sujeto al vehículo, con la misma posición y el mismo giro que la carrocería en este fotograma
    if (Q) { const T = a.trans, S = car.def.seats[T ? 0 : a.seat];
      if (T) { if (T.pos) [x, y] = Q.at(lerp(T.pos0[0], T.pos[0], alpha), lerp(T.pos0[1], T.pos[1], alpha)); }
      else if (a.pull) { x = lerp(a.px, a.x, alpha); y = lerp(a.py, a.y, alpha); } else if (S.gun !== undefined) { [x, y] = Q.stand(car.guns[S.gun]); x += Q.ox; y += Q.oy; } else if (S.port && a.pv && a.portK > 0) { /* cañón en la tronera: el cuerpo sigue de cara a la pared y solo se ladea lo justo para seguir la culata */ const k = a.portK * a.portK * (3 - 2 * a.portK), r = clamp(angDiff(a.aim, Q.h + S.dir), -0.7, 0.7), e = Math.sign(S.y); [x, y] = Q.at(S.x + e * Math.sin(r) * 0.33 * k, S.y + e * 0.05 * k); this.pivot = [...Q.at(S.port[0], S.port[1]), k]; } else { [x, y] = Q.at(S.x, S.y); if (S.open) { x += Q.ox; y += Q.oy; } } }
    a._dx = x; a._dy = y; // dónde queda dibujado: los rótulos de la interfaz van con él
    let hold = null; if (a.alive && !a.trans) { if (a.mount && Q) { const M = a.mount, t = Q.aim(M) - M.aim, c = Math.cos(t), s = Math.sin(t), [gx, gy] = Q.pin(M); a._mnt = [gx + Q.ox, gy + Q.oy, Q.aim(M)]; hold = M.hands().map(([X, Y]) => [gx + Q.ox + c * (X - M.x) - s * (Y - M.y), gy + Q.oy + s * (X - M.x) + c * (Y - M.y)]); } else if (a.mount) { hold = a.mount.hands(); a._mnt = null; } else if (a.veh && a.seat === 0) hold = wheelHands(car, Q || car); }
    // recargando un arma montada, las manos dejan las empuñaduras y trabajan sobre ella
    if (hold && a.mount && a.mount.gun.reload >= 0) { const M = a.mount; let X = M.x, Y = M.y, t = M.aim; if (Q) { const [gx, gy] = Q.pin(M); X = gx + Q.ox; Y = gy + Q.oy; t = Q.aim(M); } hold = mountedHands(M, X, Y, t).reverse(); }
    { const i = a.tube, own = i >= 0; if (own || a.kit.tubes) this.rig.tubes(Math.max(0, (own ? a.tubes : a.remote ? 3 : 0) - (own && a.gi === i && a.guns[i].chamber ? 1 : 0))); }
    { const M = a.mort, A = a.act && a.act.type === 'mortar' ? a.act : null; this.work = M ? muzzleAt(M) : A ? [A.x ?? a.x + Math.cos(a.aim) * 0.6, A.y ?? a.y + Math.sin(a.aim) * 0.6] : null; this.rig.load(a.carry ? a.carry.kind || 'mort' : 0); }
    if (a.downed && a.alive && a.speed > 0.1 && !a.veh && a.health.bleeds && a.health.bleeds.length) { this.smear = (this.smear || 0) + a.speed * dt; if (this.smear > 0.22) { this.smear = 0; const fx = this.g.fx; fx.decal(fx.T.soft, x + rnd(-0.06, 0.06), y + rnd(-0.06, 0.06), 0.3, Math.atan2(a.vy, a.vx), 0x4a0c08, 0.34, 1.8); } } // el rastro de quien se arrastra sangrando
    const DP = a.act && a.act.type === 'drag' ? this.g.drag.of(a) : null, BV = B.bp && B.bp.lift < 0.4 && a.trans.pos0 ? [(a.trans.pos[0] - a.trans.pos0[0]) * 60, (a.trans.pos[1] - a.trans.pos0[1]) * 60] : null, bh = Q ? Q.h : 0; if (BV) { const c = Math.cos(bh), s = Math.sin(bh); [BV[0], BV[1]] = [BV[0] * c - BV[1] * s, BV[0] * s + BV[1] * c]; }
    if (a.act && a.act.type === 'smoke' && a.speed < 0.1) { if (this.bkA !== a.act || (this.bkT = (this.bkT || 0) - dt) <= 0) { this.bkA = a.act; this.bkT = 0.6; this.bk = backed(this.g, a) ? 1 : 0; } const c = (a.act.cyc || 0) % 1; if (c > 0.48 && c < 0.6 && this.rig.root.renderable !== false && Math.random() < 0.5) this.g.fx.smokeTrail(a.x + Math.cos(a.aim) * 0.32, a.y + Math.sin(a.aim) * 0.32); } else { this.bk = 0; this.bkA = null; }
    // a quién atiende o le pasa munición: dónde tiene la herida ahora mismo; y a quien atienden, por quién
    let aid = null; { const A = a.act, T = A && (A.type === 'aid' || A.type === 'take') ? A.target : null; if (T) { const tx = T._dx ?? T.x, ty = T._dy ?? T.y, d = Math.hypot(tx - x, ty - y) || 1, p = [tx - (tx - x) / d * 0.36, ty - (ty - y) / d * 0.36]; aid = Object.assign(!A.supply && A.type === 'aid' && T.rig && T.rig.wound ? T.rig.wound(A.part || 'thorax', [x, y]) : { w: [tx, ty], q: a.aim, arm: [tx, ty], hand: p, head: [tx, ty], lie: 1 }, { p }); if (A.type === 'aid' && !A.supply) T._care = { act: { type: 'cared', part: A.part || 'thorax', med: A.med || 'bandage', t: A.t }, from: [x, y], t: this.g.time }; } }
    const care = a._care && this.g.time - a._care.t < 0.12 && a.alive ? a._care : null; if (care && this.careA && this.careA.med === care.act.med && this.careA.part === care.act.part) { this.careA.t = care.act.t; care.act = this.careA; } else this.careA = care ? care.act : null;
    this.rig.update({ aid, care, fs: freeSide(a), pr: a.pr, fed: a.fed || 0, left: beltLeft(gun, a.remote), slip: a.slip9 || 0, supp: a.supp, down: a.alive && a.lying && !a.sit && !a.veh && !a.trans, sit: a.alive ? a.sit : null, dragged: !!(a.ai && a.ai.dragged) || !!this.g.drag.on(a), dragAt: DP ? [DP.o._dx ?? DP.o.x, DP.o._dy ?? DP.o.y] : null, board: B.bp || null, back: this.bk || 0, limp: B.on && !B.bp ? 0 : limpOf(a), nvg: a.nvg, work: this.work, crate: a.mort && a.mort.crate, act: a.act, low: a.low && !a.ads, blind: a.blind, over: a.overK > 0 && gun.reload < 0 ? a.overK : 0, hurt: a.downed && a.lastHit ? a.lastHit.part : null, mountHands: hold, mountLean: hold && a.mount && gun.reload > 0.03 && gun.reload < 0.93 ? 1 : 0, slump: a.pull ? 0 : a.veh && !a.alive ? 1 : a.veh && a.downed ? 0.6 : 0, gone: !a.alive, pulled: a.pull && a.pull.t > 0.36 ? Math.min(1, (a.pull.t - 0.36) * 8) : 0, sideS: a.id % 2 ? 1 : -1, wound: (a.fall && a.fall.part) || (a.lastHit && a.lastHit.part) || 'thorax', spent: gun.id === 'rpg7' && !gun.chamber, stow: B.stow, look: B.look, port: B.port && a.portK > 0 && this.pivot ? { p: this.pivot, k: this.pivot[2], aim: a.aim } : null, x, y, leanX: a.leanX || 0, leanY: a.leanY || 0, gl: !!a.glMode, aim: B.face, vx: BV ? BV[0] : B.on ? 0 : a.vx, vy: BV ? BV[1] : B.on ? 0 : a.vy, crouch: B.bp ? B.bp.C > 0.5 : a.crouch || a.downed || !!(a.veh && !a.mount), ads: a.ads && !B.stow, sprint: a.sprint && a.speed > 2.5, stp: a.strd && !B.on && a.speed > 0.3 ? { l: a.strd, u: clamp(a.stepD / a.strd, 0, 1), f: a.foot } : null, reload: gun.reload, fast: gun.fast, fum: gun.reload >= 0 ? gun.fum : null, wall: a.wall, tuck: a.tuck, empty: gun.empty, recoil: gun.recoil, dead: !a.alive && !a.veh, dt });
    if (this.g.floors && this.g.floors.eyeA) { const F = this.g.floors, E = F.eyeA, z = F.rel(a, E), on = F.drawn(a, E) ? 1 : 0, R9 = this.rig.root; this.zk = this.zk === undefined || this.fl0 !== F.at(E.x, 0).lv ? z : this.zk + (z - this.zk) * Math.min(1, dt * 12); this.fl0 = F.at(E.x, 0).lv; this.cutA = this.cutA === undefined ? on : this.cutA + clamp(on - this.cutA, -dt * 6, dt * 6); if (this.zk && a.alive) R9.scale.set(R9.scale.x * (1 + 0.15 * clamp(this.zk, -1, 1))); if (this.cutA < 1) { R9.renderable = R9.renderable && this.cutA > 0.02; if (a.team === 0 || !a.alive) R9.alpha = this.cutA; } else if (R9.alpha < 1 && a.team === 0 && this.was9 < 1) R9.alpha = 1; this.was9 = this.cutA; } // por la escalera, quien va más abajo se ve algo más pequeño, y quien queda por encima del corte o debajo del tramo que se ve, no se dibuja
    if (!this._pool && this.fallen && this.rig.rag && (this.rig.rag.brain ? this.rig.rag.brain.lT > 0.7 : this.rig.rag.t > 1.5)) this.pool();
    if (this.gunIn) { const P = this.rig.rag.P, k = GUNS[gunLook(a)], h = P[8], o = Math.hypot(P[7].x - h.x, P[7].y - h.y, P[7].z - h.z) < 0.5 ? P[7] : h, e = P[6], D = this.gunIn; let t = o === h ? Math.atan2(h.y - e.y, h.x - e.x) : Math.atan2(o.y - h.y, o.x - h.x); this.gA = (this.gA ?? a.aim) + angDiff(t, this.gA ?? a.aim) * Math.min(1, dt * 7); t = this.gA; const f = ((k.len || 20) / 2 - (k.grip ? k.grip[0] : 5)) / 100; D.position.set(x + h.x * LIE + Math.cos(t) * f, y + h.y * LIE + Math.sin(t) * f); D.rotation = t; D.visible = this.rig.root.visible; D.alpha = this.rig.root.alpha; }
    const VQ = a.veh || (a.trans && a.trans.v), up = VQ && (a.veh ? a.veh.def.seats[a.seat].open || hatchOpen(a) : a.trans.z > 0.7); this.rig.root.zIndex = VQ ? (up ? (a.mount && a.mount.list ? 28 : 24) : 12) : a.alive ? 10 + (aid && a.act.type === 'aid' ? Math.max(y, a.act.target.y) + 0.3 : y) * 0.001 : 0; this.rig.root.renderable = this.rig.root.renderable && !(a.veh && a.veh.over && !(a.pull && a.pull.t > 0.36));
    const sh = this.rig.shadow; a._bc = a.alive ? null : this.rig.bodyCenter(); const tell = this.tell(a, x, y, dt), shA = Math.max(this.rig.root.visible ? this.rig.root.alpha : 0, tell); sh.visible = !a.veh && !(a.trans && a.trans.v) && shA > 0.05; sh.alpha = shA;
    // un cuerpo que ya no se mueve conserva la suya
    if (sh.visible) { const R = this.rig, sun = 1, sd = this.g.sunShadow || [0.5, -0.2], key = R.rag && R.rag.asleep ? 'q' + Math.round(sd[0] * 20) + ',' + Math.round(sd[1] * 20) : ''; sh.position.set(x, y); if (key ? key !== this.shK : !this.shK9 || ++this.shN > (this.g.actors.length > 14 && a !== this.g.viewer ? 1 : 0)) { this.shN = 0; this.shK9 = 1; bodyShadow(sh, R, this.g.sunShadow || [0.5, -0.2], sun, a.unarmed || R.k.civ ? null : GUNS[R.gunId] || null, this.g.night ? 2.4 : 1); } this.shK = key; }
    if (this.g.renderer.lamps && (this.lampSh || this.g.night)) this.g.renderer.lamps.shade(this, x, y, a.unarmed || this.rig.k.civ || this.rig.k.pris ? null : GUNS[this.rig.gunId] || null, sh.visible);
  }
}

const tex = (draw, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return PX.Texture.from(c); };
// de qué pierna cojea: -1 izquierda, 1 derecha, 0 ninguna (o las dos)
function limpOf(a) { const H = a.health; if (!H || !H.p || H.painkT > 0) return 0; const bad = (k) => (H.frac.has(k) || H.p[k] < H.max[k] * 0.45 ? 1 : 0); return bad('legR') - bad('legL'); }
const SUN0 = [0.5, -0.2], PROJ_K = { stun: 0.13 / 30, cs: 0.13 / 30, gl: 0.11 / 34, rpg: 0.95 / 48, frag: 0.085 / 32 };

const drawPKMt = (g) => paintGun(g.clear(), 'pkm_t');
export function drawDShK(g) { paintGun(g.clear(), 'dshk'); }
const drawM240 = (g) => paintGun(g.clear(), 'm240');
const drawTripod = (g, kind) => paintGun(g.clear(), 'tri_' + ({ dshk: 'dshk', m2t: 'm2', m240: 'm240' }[kind] || 'pkm'));
// patas para la sombra: [x, y] de cada zapata y altura a la que se juntan, en metros
const LEGS = { dshk: [[[-0.66, -0.48], [-0.66, 0.48], [0.72, 0]], 0.92, 0.026], m2t: [[[-0.79, -0.45], [-0.79, 0.45], [0.48, 0]], 0.32, 0.023], m240: [[[-0.66, -0.37], [-0.66, 0.37], [0.41, 0]], 0.28, 0.018], pkm: [[[-0.58, -0.29], [-0.58, 0.29], [0.56, 0]], 0.3, 0.017] }, BACK = { dshk: 0.45, m2t: 0.45, m240: 0.61, pkm: 0.56 };

export class EmplacementView {
  constructor(game, M) {
    const R = game.renderer; this.M = M;
    this.sh = new PX.Graphics(); this.sh.blendMode = MAXB; this.sh.position.set(M.x, M.y); R.actorShadow?.addChild(this.sh); this.sk = ''; this.base = new PX.Graphics(); drawTripod(this.base, M.kind); this.base.scale.set(0.01); this.base.position.set(M.x, M.y); this.base.rotation = M.dir;
    R.lowProps.addChild(this.base);
    this.body = new PX.Container(); this.gfx = new PX.Graphics(); ({ dshk: drawDShK, m2t: drawM2, m240: drawM240 }[M.kind] || drawPKMt)(this.gfx); this.parts = new BeltParts(beltId(M)); this.body.addChild(this.parts.under, this.gfx, this.parts.root);
    this.body.scale.set(0.01); this.body.position.set(M.x, M.y); this.body.zIndex = 5; R.lowActors.addChild(this.body);
  }
  // sombra de las patas, del arma y de la caja, según el sol
  shade(sd) {
    const M = this.M, T9 = fallen(M), k = `${M.aim.toFixed(2)} ${M.dir.toFixed(2)} ${T9.toFixed(2)} ${sd[0].toFixed(2)} ${sd[1].toFixed(2)}`; if (k === this.sk) return; this.sk = k; const [L, h, r] = LEGS[M.kind] || LEGS.pkm, c = Math.cos(M.dir), s = Math.sin(M.dir), u = Math.cos(M.aim), v = Math.sin(M.aim), z = M.z * (1 - T9 * 0.82), B = BELT[beltId(M)], V = [], fc = Math.cos(M.fall || 0) * T9 * M.z * 0.8, fs = Math.sin(M.fall || 0) * T9 * M.z * 0.8, P = (x, y, q, R) => [u * x - v * y + fc, v * x + u * y + fs, Math.max(0.05, q), R], bx = (B.box[0] + B.box[2] / 2) / 100;
    for (const [x, y] of L) V.push([[fc * 0.6, fs * 0.6, Math.max(0.05, Math.min(h, z - 0.1)), r * 1.2], [c * x - s * y, s * x + c * y, 0.01 + T9 * 0.2, r]]); V.push([[0, 0, h * 0.8 * (1 - T9), 0.05], [fc, fs, z, 0.05]], [P(-(BACK[M.kind] || 0.5), 0, z, 0.022), P(0.1, 0, z, 0.036)], [P(0.1, 0, z, 0.026), P(M.tip, 0, z, 0.014)], [P(bx, 0, z - 0.08, 0.05), P(bx, (B.side * B.box[1]) / 100 + B.side * 0.06, z - 0.08, 0.05)], [P(bx, (B.side * B.box[1]) / 100 + B.side * 0.05, z - 0.08, 0.06), P(bx, (B.side * (B.box[1] + B.box[3])) / 100 - B.side * 0.05, z - 0.08, 0.06)]); this.sh.clear(); volShadow(this.sh, V, sd, 1, 1);
  }
  render(dt = 0.016, sd = null) {
    if (sd) this.shade(sd); this.parts.feed(this.M.fed || 0, beltLeft(this.M.gun, this.M.user && this.M.user.remote), dt); const M = this.M, k = M.recoil, t = M.gun.reload; if (t >= 0 || this.busy) { this.parts.pose(t >= 0 ? reloadPose2(beltId(M), Math.min(1, t)) : null); this.busy = t >= 0; }
    if (this.was) { this.body.scale.set(0.01); this.body.skew.set(0, 0); } this.body.rotation = M.aim + (Math.random() - 0.5) * k * 0.015;
    this.body.position.set(M.x - Math.cos(M.aim) * k * 0.02, M.y - Math.sin(M.aim) * k * 0.02);
    const T = fallen(M), p = `${M.x.toFixed(3)} ${M.y.toFixed(3)} ${M.dir.toFixed(3)} ${T.toFixed(3)} ${M.ruin || 0}`; if (p !== this.pk) { this.pk = p; this.sk = ''; this.sh.position.set(M.x, M.y); lean(this.base, M.x, M.y, M.dir, T, M.fall || 0, 0.12, 0.55); this.base.tint = M.ruin ? 0x7a766c : 0xffffff; this.gfx.tint = this.base.tint; this.was = T; } if (T > 0) lean(this.body, M.x, M.y, M.aim + T * (M.spin || 0.6) * 0.55, T, M.fall || 0, M.z * 0.8, 0.22);
  }
}

class DoorView {
  constructor(game, d) {
    this.d = d;
    const tex = PX.Texture.from(paintDoor(d.kind, d.mat, d.w)); const sp = new PX.Sprite(tex);
    sp.scale.set(1 / TPPM); 
    if (d.kind === 'shutter') { sp.anchor.set(0, 0.5); sp.position.set(d.hinge[0], d.hinge[1]); sp.rotation = d.base; }
    else { sp.anchor.set(0.04 / (d.w + 0.08), 0.5); sp.position.set(d.hinge[0], d.hinge[1]); sp.rotation = d.base; }
    this.sp = sp; game.renderer.lowTop.addChild(sp);
    this.render(true);
  }
  render(force) {
    const d = this.d, sp = this.sp; if (!force && d.ang === this.ang) return; this.ang = d.ang;
    if (d.kind === 'shutter') { sp.scale.x = (1 / TPPM) * (1 - d.ang * 0.96); sp.alpha = 1 - d.ang * 0.5; }
    else sp.rotation = d.base + d.swing * d.ang * (d.kind === 'gate' ? 1.65 : 1.6);
  }
}

export class Views {
  constructor(game) {
    this.g = game; this.actors = []; this.doors = []; this.emps = []; this.proj = new Map(); this.piles = new Map();
    this.T = {
      stun: tex((x) => { const gr = x.createLinearGradient(0, 10, 0, 22); gr.addColorStop(0, '#9aa09a'); gr.addColorStop(1, '#3a3e3c'); x.fillStyle = gr; x.fillRect(5, 10, 20, 12); x.fillStyle = '#15171a'; for (const q of [8, 13, 18]) x.fillRect(q, 12, 2.4, 8); x.fillStyle = '#b8b8ae'; x.fillRect(25, 12, 5, 8); }, 32, 32),
      cs: tex((x) => { const gr = x.createLinearGradient(0, 10, 0, 22); gr.addColorStop(0, '#9fa39c'); gr.addColorStop(1, '#4c504c'); x.fillStyle = gr; x.fillRect(3, 10, 23, 12); x.fillStyle = '#3f6fa0'; x.fillRect(9, 10, 5, 12); x.fillStyle = '#b8b8ae'; x.fillRect(26, 12, 4, 8); }, 32, 32),
      frag: tex((x) => { const gr = x.createRadialGradient(13, 13, 2, 16, 16, 15); gr.addColorStop(0, '#7d8560'); gr.addColorStop(1, '#2e3322'); x.fillStyle = gr; x.beginPath(); x.arc(16, 16, 13, 0, 6.3); x.fill(); x.fillStyle = '#9a9a8c'; x.fillRect(22, 10, 8, 4); }, 32, 32),
      at4: tex((x) => { x.fillStyle = '#2c2e26'; x.fillRect(4, 10, 22, 4); x.fillStyle = '#5a5f42'; x.beginPath(); x.moveTo(24, 6); x.lineTo(38, 6); x.lineTo(47, 12); x.lineTo(38, 18); x.lineTo(24, 18); x.fill(); x.fillStyle = '#c9a03c'; x.fillRect(28, 6, 3, 12); x.fillStyle = '#1c1c1a'; x.fillRect(0, 5, 5, 2); x.fillRect(0, 17, 5, 2); x.fillRect(0, 11, 5, 2); }, 48, 24),
      rpg: tex((x) => { x.fillStyle = '#4a5236'; x.fillRect(0, 9, 26, 6); x.fillStyle = '#3a3f2a'; x.beginPath(); x.moveTo(26, 4); x.lineTo(40, 9); x.lineTo(46, 12); x.lineTo(40, 15); x.lineTo(26, 20); x.fill(); x.fillStyle = '#2a2a2a'; x.fillRect(0, 6, 4, 12); }, 48, 24),
      gl: tex((x) => { x.fillStyle = '#c9a24a'; x.fillRect(0, 6, 20, 12); x.fillStyle = '#4a4e3a'; x.beginPath(); x.ellipse(22, 12, 10, 6, 0, 0, 6.3); x.fill(); }, 34, 24),
    };
    game.events.on('spawn', (a) => this.addActor(a)); game.events.on('back', (a) => { this.actors = this.actors.filter((v) => v.a !== a); this.addActor(a); }); game.events.on('emplacementGone', (M) => { const i = this.emps.findIndex((v) => v.M === M); if (i >= 0) { this.emps[i].base.destroy(); this.emps[i].sh.destroy(); this.emps[i].body.destroy({ children: true }); this.emps.splice(i, 1); } }); game.events.on('door', (d) => this.addDoors([d])); game.events.on('emplacement', (M) => this.addEmplacement(M));
    game.events.on('doorGone', (d) => { const i = this.doors.findIndex((v) => v.d === d); if (i >= 0) { this.doors[i].sp.destroy(); this.doors.splice(i, 1); } });
    // dormido: su muñeco se esconde y no se anima; al despertar vuelve donde esté
    game.events.on('sleep', (a) => { if (a.rig) a.rig.root.visible = a.rig.shadow.visible = false; });
    game.events.on('wake', (a) => { if (!a.rig) return; a.rig.root.visible = a.rig.shadow.visible = true; if (a.team && a.alive) a.rig.root.alpha = 0; else if (!a.team) a.rig.root.alpha = 1; });
    this.fires = new FiresView(game); this.gas = new GasView(game); this.humo = new HumoView(game); this.sky = new SkyView(game); this.heli = new HeliView(game); this.storm = new StormFx(game); this.cars = []; game.events.on('vehicle', (v) => this.cars.push(new VehicleView(game, v, drawDShK))); game.events.on('vehicleGone', (v) => { const i = this.cars.findIndex((q) => q.v === v); if (i >= 0) { this.cars[i].destroy(); this.cars.splice(i, 1); } });
    game.events.on('flinch', (a, ang, pen) => a.rig && a.rig.hit(ang, a.aim, pen, a.lastHit && a.lastHit.part));
    game.events.on('fall', (a) => a.view && a.view.fall());
    game.events.on('box', (b) => this.pile(b));
    game.events.on('boxChanged', (b) => { if (b && b.kind === 'pile') this.pileLook(b); });
    game.events.on('boxGone', (b) => { const s = this.piles.get(b); if (s) { s.destroy(); this.piles.delete(b); } });
    game.events.on('leave', (a) => { if (!a.rig) return; a.rig.root.visible = false; a.rig.shadow.visible = false; a.rig.root.renderable = false; });
  }
  // a.rig queda a mano de la interfaz (transparencia al verlo o perderlo de vista); la simulación no lo usa
  addActor(a) { if (a.view) return; a.view = a.k9 ? new DogView(this.g, a) : new ActorView(this.g, a); a.rig = a.view.rig; this.actors.push(a.view); }
  addDoors(list) { for (const d of list) this.doors.push(new DoorView(this.g, d)); }
  lamps(out) { for (const c of this.cars) c.lamps(out); }
  flares() { return this.fires.lamps(); }
  addEmplacement(M) { this.emps.push(new EmplacementView(this.g, M)); }
  render(dt, alpha) {
    const V = this.g.renderer.view0; for (const v of this.actors) if (!v.a.gone && !v.a.asleep) v.render(dt, alpha, V);
    for (const c of this.cars) c.render(dt, alpha);
    // puertas y armas fijas: solo las que entran en pantalla (en una ciudad hay cientos de puertas cargadas)
    const inn = (x, y, m) => !V || (x > V.x0 - m && x < V.x0 + V.vw + m && y > V.y0 - m && y < V.y0 + V.vh + m);
    for (const v of this.doors) { const h = v.d.hinge, on = inn(h[0], h[1], v.d.w + 1); if (v.sp.visible !== on) v.sp.visible = on; if (on) v.render(); }
    for (const v of this.emps) { const on = inn(v.M.x, v.M.y, 4); if (v.body.visible !== on) v.body.visible = v.base.visible = on; if (v.sh.visible !== on) v.sh.visible = on; if (on) v.render(dt, this.g.sunShadow || SUN0); }
    this.renderProjectiles(); this.fires.render(dt); this.gas.render(dt); this.humo.render(); this.sky.render(); this.storm.render(dt); this.heli.render(dt, alpha); this.g.fx.shots();
  }
  // montones de objetos en el suelo
  // hasta tres cosas sueltas se ven como lo que son; más, un montón. Vacío, nada
  pileLook(b) {
    const s = this.piles.get(b); if (!s) return; const L = b.grid ? b.grid.items : [], n = L.length, sig = n > 3 ? '+' : L.map((i) => i.def.id).join(); if (sig === s.sig) return; s.sig = sig; s.visible = n > 0; s.texture = n > 3 ? this.T.pile : PX.Texture.EMPTY; for (const c of s.removeChildren()) c.destroy();
    if (n && n < 4) L.forEach((it, i) => { const G = new PX.Graphics(), a = s.r0 + i * 2.1; drawItem(G, it.def); G.scale.set(48 / 90); G.position.set(n > 1 ? Math.cos(a) * 11 : 0, n > 1 ? Math.sin(a) * 11 : 0); G.rotation = a * 1.7; s.addChild(G); });
  }
  pile(b) {
    if (b.kind !== 'pile') return;
    if (!this.T.pile) this.T.pile = tex((k) => { k.fillStyle = 'rgba(0,0,0,0.35)'; k.beginPath(); k.ellipse(25, 27, 18, 12, 0, 0, 7); k.fill(); k.fillStyle = '#5d5640'; k.beginPath(); k.ellipse(24, 24, 15, 10, 0.3, 0, 7); k.fill(); k.fillStyle = '#4a4434'; k.fillRect(14, 18, 18, 6); k.fillStyle = '#2a2a28'; k.fillRect(20, 26, 16, 5); }, 48, 48);
    const s = new PX.Sprite(this.T.pile); s.anchor.set(0.5); s.scale.set(0.9 / 48); s.position.set(b.x, b.y); s.rotation = rnd(0, 6); this.g.renderer.lowProps.addChild(s); this.piles.set(b, s); s.r0 = s.rotation; this.pileLook(b);
  }
  renderProjectiles() {
    const g = this.g, R = g.renderer, sd = g.sunShadow || [0.5, -0.2], soft = g.fx.T.soft;
    for (const [o, v] of this.proj) if (o.gone) { v.sp.destroy(); v.sh.destroy(); this.proj.delete(o); }
    for (const o of g.explosives.list) {
      let v = this.proj.get(o);
      if (!v) { v = { sp: new PX.Sprite(this.T[o.kind] || this.T.frag), sh: new PX.Sprite(soft) }; v.sp.anchor.set(0.5); v.sh.anchor.set(0.5); v.sh.tint = 0x000000; v.sh.scale.set(0.12 / soft.width); R.lowTop.addChild(v.sp); R.lowShadow.addChild(v.sh); this.proj.set(o, v); }
      const flat = o.kind === 'gl' || o.kind === 'rpg', pg = o.kind === 'rpg' && (!o.am || o.am === 'pg7v'); if (pg && !v.pg) { v.pg = 1; v.sp.texture = gunTex('rocket_fly').tex; } if (o.am && o.am !== 'pg7v' && v.sp.texture !== this.T.at4) v.sp.texture = this.T.at4;
      // va en la capa de los objetos, bajo los techos; solo pasa por encima de uno si de verdad vuela más alto
      { const W = g.world, i = W.idx(o.x, o.y), L = i >= 0 && W.bid[i] && o.z > W.top[i] ? R.highPart : R.lowTop; if (v.sp.parent !== L) L.addChild(v.sp); }
      v.sp.position.set(o.x, o.y); v.sp.rotation = flat ? Math.atan2(o.vy, o.vx) : o.t * 9; v.sp.scale.set((pg ? 0.01 / 9 : PROJ_K[o.kind] || PROJ_K.frag) * (1 + o.z * 0.08));
      v.sh.position.set(o.x + sd[0] * o.z, o.y + sd[1] * o.z); v.sh.alpha = 0.35 / (1 + o.z * 0.3);
    }
  }
}
