// Control del operador: movimiento con inercia por postura, resistencia, balanceo del arma,
// retroceso, apuntado con mira, linterna, vendajes, puertas (abrir/patear) y arma secundaria.
import { taking } from './takedown.js';
import { clamp, lerp, noise1, angDiff, S as rg } from '../core/util.js';
import { GEST, endGesture, restless, actGesture } from './gestures.js';
import { findVault, vault, vaultStep } from './vault.js';
import { askAmmo } from './resupply.js';
import { give, take, canToss, kneels } from './care.js';
import { ITEMS, canSupply, supply, lowAmmo } from './items.js';
import { AMMO, pullOf, CAN, gripK, irBits, isPistol } from './weapons.js'; import { canCheck } from './mags.js';
import { near } from './spatial.js';
import { SM } from '../world/materials.js';
import { VKEYS } from './vehicles.js';
import { ask } from '../war/allies.js';

const DIRS = ['al este', 'al sureste', 'al sur', 'al suroeste', 'al oeste', 'al noroeste', 'al norte', 'al noreste'];
// ¿le ve quien maneja a este soldado? Para la milicia, la cuenta es la suya
const sees = (a, o) => (a.team === 1 ? !!o._visM : !!o._vis);
export class PlayerCtl {
  constructor(game, actor) {
    this.g = game; this.a = actor; this.stamina = 1; this.bandages = 4; this.bandT = -1; this.crouchT = false;
    this.recoil = 0; this.recoilV = 0; this.eHold = -1; this.shots = 0; this.hits = 0; this.kills = 0; this.dmgTaken = 0;
    this.spread = 0.03; this.hitDirs = []; this.breath = 0; this.trigLatch = false; this.rHold = -1; this.rest = null; this.restT = 0;
    actor.flashlight = false;
    this.threats = [];
    actor.onHit = (res, shooter) => { if (shooter) { const ang = Math.atan2(shooter.y - actor.y, shooter.x - actor.x); this.hitDirs.push({ ang, t: 1.6 }); this.threat(shooter, true); } this.dmgTaken += res.dmg; game.audio?.hurt(res.pen ? 1 : 0.5); };
    actor.onNearMiss = (b, d) => { if (d < 1.5) game.fx.shake(0.05); if (b.owner) this.threat(b.owner, false, d); };
  }
  // registrar: quien abre un cuerpo, un montón o un maletero va hasta él, se pone delante y trabaja con las manos. Lo elige la interfaz
  // (this.rum: { b: caja } o { own: 1 }, su propio equipo); mientras no llega no puede coger nada (this.rumAt)
  rummage(dt) {
    const a = this.a, g = this.g, R = this.rum; if (!R) { if (this.rumAt) { this.rumAt = false; endGesture(a, 'search', 'trunk', 'pouch'); } return null; }
    if (R.own || a.veh) { this.rumAt = true; if (!a.veh && a.speed < 0.4) a.gesture('pouch'); return null; }
    const b = R.b, v = b.kind === 'cargo' ? b.veh : null, [tx, ty] = v ? g.cargo.stand(v) : [b.x, b.y], [fx, fy] = v ? g.cargo.at(v) : [b.x, b.y], d = Math.hypot(tx - a.x, ty - a.y), want = v ? 0.35 : 0.72; if (v && a.act && a.act.type === 'search') a.act = null;
    if (d < want + (this.rumAt ? 0.45 : 0) || (R.t > 1.5 && d < 1.35 && a.speed < 0.15)) { this.rumAt = true; if (a.speed < 0.6 && !a.act) { if (a.gesture(v ? 'trunk' : 'search')) g.audio?.foley('gear', a.x, a.y, 0.35); } if (v && !R.open) { R.open = 1; g.cargo.open(a, v, true); } return { mx: 0, my: 0, face: Math.hypot(fx - a.x, fy - a.y) > 0.2 ? Math.atan2(fy - a.y, fx - a.x) : a.aim }; }
    this.rumAt = false; endGesture(a, 'search', 'trunk', 'pouch'); R.t = (R.t || 0) + dt; if (R.t > 7) { R.fail = 1; return null; }
    if (R.path === undefined) { const W = g.world, s = W.nearestNav(a.x, a.y, 1.4), n = W.nearestNav(tx, ty, 1.6); R.path = d < 1.4 || s < 0 || n < 0 ? null : W.findPath(...W.navXY(s), ...W.navXY(n)); R.i = 0; }
    let px = tx, py = ty; if (R.path) { while (R.i < R.path.length && Math.hypot(R.path[R.i][0] - a.x, R.path[R.i][1] - a.y) < 0.35) R.i++; if (R.i < R.path.length) [px, py] = R.path[R.i]; } const L = Math.hypot(px - a.x, py - a.y) || 1; return { mx: (px - a.x) / L, my: (py - a.y) / L, face: Math.atan2(py - a.y, px - a.x) };
  }
  // acciones de la operación (mantener F): lo que hay que tocar está en el mundo y se hace quieto y con las manos libres,
  // si no hay una puerta cerrada o un arma más a mano. P: pedir apoyo. Funciona igual en un invitado: la lista llega del anfitrión y es él quien valida
  operate(dt, inp) {
    const g = this.g, a = this.a, A = a.team === 1 ? [] : ((g.warView && g.warView.o && g.warView.o.a) || []).concat(g.mines ? g.mines.acts(a) : [], g.allies ? g.allies.acts(a) : [], g.civil ? g.civil.acts(a) : [], ...(g.field || []).map((m) => m.acts(a)), g.warView && g.warView.lib && !a.veh ? g.warView.fobs.map((f) => ({ id: 'radio', x: f.r[0], y: f.r[1], r: 1.7, l: 'Usar la radio', d: 0 })) : []); this.actN = null; if (!A.length || !a.alive || a.downed || a.trans || inp.locked) { this.actT = 0; this.recF = ''; this.opFace = undefined; if (this.opG) { endGesture(a, this.opG); this.opG = ''; } return; } let b = null; for (const q of A) { if (a.veh && (q.id !== 'salir' || a.veh.speed > 1)) continue; const X = q.x + (g.floors ? g.floors.gap(a.x, a.y, q) : 0), r = Math.hypot(X - a.x, q.y - a.y), d = r + (q.l.startsWith('Hablar') ? 9 : 0); if (r < q.r && (!b || d < b.d2)) b = Object.assign({}, q, { x: X, d2: d }); }
    if (b && b.id === 'radio') { this.actN = b; this.recOK = !this.nearerF(b); this.actT = 0; if (this.recOK && inp.pressed('KeyF')) { inp.press.delete('KeyF'); this.eHold = -1; g.events.emit('radio', b); } return; } this.recOK = !!b && !this.nearerF(b); if (this.recOK && inp.pressed('KeyF')) { this.recF = b.id; this.recT = 0; this.eHold = -1; inp.press.delete('KeyF'); }
    // F a medias: mantenida es la acción; si se suelta enseguida, vale como un toque para la puerta o el arma que haya al lado
    if (this.recF) { if (!inp.held('KeyF')) { if (this.recT < 0.25) inp.press.add('KeyF'); this.recF = ''; } else if (!b || b.id !== this.recF) this.recF = ''; else this.recT += dt; } const go = !!this.recF && this.recT > 0.15;
    { const k = b && go && !a.busy && !a.veh && !this.actCD && a.speed < 0.7 ? actGesture(b) : ''; if (this.opG && this.opG !== k) { endGesture(a, this.opG); this.opG = ''; } this.opFace = undefined; if (k) { this.opG = k; if (Math.hypot(b.x - a.x, b.y - a.y) > 0.25) this.opFace = Math.atan2(b.y - a.y, b.x - a.x); if (!a.act || a.act.soft && a.act.type !== k) { a.act = null; a.gesture(k, k === 'cuff' ? { dur: b.d, target: { x: b.x, y: b.y } } : { dur: b.d }); } } }
    this.actN = b; this.actCD = Math.max(0, (this.actCD || 0) - dt); if (b && b.now && this.recF === b.id && !a.busy && !this.actCD) { this.recF = ''; this.actCD = 0.5; if (g.net && !g.net.isHost) g.net.toHost({ t: 'opact', id: b.id, by: a.id }); else { const m = g.field.find((q) => b.id.startsWith(q.pre)), t = m && m.act(b.id, a); if (t) g.hud?.toast(t); } return; } if (b && go && !a.busy && (a.veh || a.speed < 0.7) && !this.actCD) { this.actT = (this.actT || 0) + dt; if (this.actT >= b.d) { this.actT = 0; this.actCD = 1; if (b.ui && g.puzzle) g.puzzle(b); else if (b.id.startsWith('boca')) { const t = g.mouth.take(a, +b.id.slice(4)); if (t) g.hud?.toast(t); } else if (b.id === 'bolsa') { const t = g.saddle.take(a); if (t) g.hud?.toast(t); } else if (b.id.startsWith('rec')) ask(g, { k: 'rec', id: +b.id.slice(3) }); else if (g.net && !g.net.isHost) g.net.toHost({ t: 'opact', id: b.id, by: a.id }); else if (b.id.startsWith('mina')) g.mines.disarm(b.id, a); else if (b.id.startsWith('civ')) { const t = g.civil.act(+b.id.slice(3), a); if (t) g.hud?.toast(t); } else if (g.field && g.field.some((q) => b.id.startsWith(q.pre))) { const t = g.field.find((q) => b.id.startsWith(q.pre)).act(b.id, a); if (t) g.hud?.toast(t); } else if (g.mission) { const t = g.mission.act(b.id, a); if (t) g.hud?.toast(t); } else if (g.front && g.front.ops) g.front.ops.act(b.id, a); } } else this.actT = 0; if (b && b.id.startsWith('mina') && this.actT > 0) a.crouch = true;
    if (inp.pressed('KeyP') && g.warView && g.warView.o && !g.warView.lib) { if (g.warView.city) g.hud?.toast('Aquí no hay apoyo: solo el Humvee cuando lleguéis a la avenida'); else if (g.front && g.front.ops) g.hud?.toast(g.front.ops.support(a)); else g.net?.toHost({ t: 'opsup', by: a.id }); }
  }
  // ¿apunta a un sospechoso o a un civil que aún no está asegurado?
  aimsAt(inp) {
    const g = this.g, a = this.a, A = Math.atan2(inp.wy - a.y, inp.wx - a.x), f = () => g.actors.some((o) => { if (o === a || !o.alive || o.downed || o.gone || o.asleep || o.captive || !(o.team === 1 || (o.sp && o.sp.civ && !/safe/.test(o.sp.cs || ''))) || o._vis === false) return false; const d = Math.hypot(o.x - a.x, o.y - a.y); return d < 15 && Math.abs(angDiff(A, Math.atan2(o.y - a.y, o.x - a.x))) < Math.max(0.14, 0.7 / d) && g.world.los(a.x, a.y, 1.5, o.x, o.y, 1.1); });
    return g.floors ? g.floors.with(a, f) : f();
  }
  // ¿hay algo más a mano que también se use con F? Una puerta cerrada, un arma fija o un mortero más cerca, o lo que se lleva en brazos. Una puerta
  // abierta no estorba: un toque la cierra y mantener hace la acción. Con el vehículo solo compiten reclutar y la radio
  nearerF(b) {
    const g = this.g, a = this.a, d0 = Math.hypot(b.x - a.x, b.y - a.y), quick = b.id === 'radio', d = g.doors.nearest(a.x, a.y, 1.5); if ((a.mount && !a.veh) || a.mort || (a.carry && b.id !== 'salir')) return true; if (a.veh) return false; if (d && (!d.open || quick) && Math.hypot(d.cx - a.x, d.cy - a.y) < d0) return true;
    for (const M of [this.tube, this.emp]) if (M && Math.hypot(M.x - b.x, M.y - b.y) > 0.5 && Math.hypot(M.x - a.x, M.y - a.y) - 0.4 < d0) return true; return !!((quick || b.id.startsWith('rec')) && this.car && this.car.A.door !== undefined && Math.hypot(this.car.v.x - a.x, this.car.v.y - a.y) < d0 + 0.4);
  }
  update(dt, inp) {
    const a = this.a, g = this.g, gun = a.gun, w = gun.w;
    a.health.update(dt, a.sprint && a.speed > 2 ? 1.25 : a.speed < 0.3 || a.crouch ? 0.85 : 1);
    if (a.alive && a.health.dead) a.die(this.lastHitAng ?? a.aim, null);
    if (!a.alive) { if (a.mount) a.mount.dismount(); a.move(dt, 0, 0); return; }
    // de camino (arrive.js): solo se mira alrededor y se baja o sube el visor
    if (a.ride) { this.door = this.emp = this.car = this.cas = this.vlt = null; this.actN = null; a.ads = a.sprint = false; if (inp.pressed('KeyN') && !inp.locked && a.goggles && a.toggleNvg()) this.nvK = 1; if (a.ride.ev) g.evac.keys(a, inp); if (!inp.locked && g.fly) { const v = g.fly.look; a.aim = v !== undefined ? v : Math.atan2(inp.wy - a.y, inp.wx - a.x); } a.updateGun(dt); this.quiet(dt); return; }
    // ---- en un vehículo: conducir, disparar el arma montada o, de pasajero, asomar el fusil
    this.operate(dt, inp);
    if (taking(a)) { this.door = this.emp = this.car = this.cas = this.vlt = null; this.actN = null; g.takedown.step(a, dt); a.updateGun(dt); this.quiet(dt); return; }
    if (a.act && a.act.type === 'extract') { this.door = this.emp = this.car = this.cas = null; if (inp.pressed(VKEYS.subir) && a.act.t < 0.6) a.act = null; a.updateGun(dt); this.quiet(dt); return; } // sacando a un caído: E lo deja
    if (a.act && a.act.type === 'vault') { this.door = this.emp = this.car = this.cas = this.vlt = null; vaultStep(a, dt); a.aim = a.aim + clamp(angDiff(Math.atan2(a.act.y - a.act.y0, a.act.x - a.act.x0), a.aim), -dt * 9, dt * 9); a.updateGun(dt); const s = this.stamina; this.quiet(dt); this.stamina = s; return; }
    if (inp.pressed('KeyN') && !inp.locked) { if (!a.goggles) g.hud?.toast('No llevas visor nocturno'); else if (a.toggleNvg()) this.nvK = 1; }
    if (a.mort) { g.fires.control(this, dt, inp); return; }
    if (a.trans || a.veh) { const V = g.vehicles; if (V.control(this, dt, inp)) { this.door = null; this.emp = null; this.car = null; return; } }
    // ---- arma fija montada
    if (a.mount) {
      const M = a.mount, w2 = M.w, gun2 = M.gun;
      const moving = inp.held('KeyW') || inp.held('KeyA') || inp.held('KeyS') || inp.held('KeyD') || Math.hypot(inp.ax || 0, inp.ay || 0) > 0.5;
      if (!a.veh && (inp.pressed('KeyF') || moving)) { M.dismount(); a.crouch = false; g.audio?.foley('switch', a.x, a.y, 0.6); this.eHold = -1; this.dismountT = g.time; a.updateGun(dt); return; }
      else {
        a.ads = inp.mouseR; a.sprint = false; a.move(dt, 0, 0);
        const want = Math.atan2(inp.wy - M.y, inp.wx - M.x); M.traverse(want, dt);
        this.recoilV -= this.recoil * 38 * dt; this.recoilV *= Math.exp(-dt * 13); this.recoil += this.recoilV * dt;
        a.aim = M.aim + this.recoil; this.rest1(dt);
        this.spread = (a.ads ? w2.ads : w2.hip) + gun2.bloom + a.supp * 0.006 + (a.health.armFactor() - 1) * 0.006;
        if (inp.mouseL && a.canFire()) {
          const dist2 = Math.hypot(inp.wx - M.x, inp.wy - M.y), tgtA = this.targetUnder(inp.wx, inp.wy);
          if (a.fire(this.spread, tgtA ? tgtA.aimZFrom(a) : 1.1, dist2, !tgtA)) { this.shots++; this.recoilV += (rg.next() - 0.5) * w2.kick * 30; g.fx.shake(w2.kick * 3); g.fx.kick(w2.cam); }
        }
        if (inp.pressed('KeyR')) { if (gun2.jam) a.startClear(); else if (gun2.heat > 0.3 && gun2.w.barrel) { if (a.startBarrel()) g.hud?.toast('Cambiando el cañón'); } else if (!a.startReload() && !gun2.mags.length) g.hud?.toast('Sin cintas'); }
        this.warnGun(gun2, inp);
        a.updateGun(dt); a.supp = Math.max(0, a.supp - dt * 0.33);
        for (const h of this.hitDirs) h.t -= dt; this.hitDirs = this.hitDirs.filter((h) => h.t > 0); this.decayThreats(dt);
        this.door = null; this.emp = null; return;
      }
    }
    if (g.drag.of(a)) { g.drag.control(this, dt, inp); return; } // arrastrando a un compañero
    // postura
    if (inp.pressed('KeyC')) this.crouchT = !this.crouchT;
    a.crouch = !a.veh && (inp.held('ControlLeft') || inp.held('ControlRight') || this.crouchT);
    let mx = (inp.held('KeyD') ? 1 : 0) - (inp.held('KeyA') ? 1 : 0), my = (inp.held('KeyS') ? 1 : 0) - (inp.held('KeyW') ? 1 : 0), mag = 1;
    // joystick táctil: dirección analógica; poco recorrido = caminar despacio
    if (inp.ax || inp.ay) { mx = inp.ax; my = inp.ay; mag = Math.hypot(mx, my) < 0.55 ? 0.5 : 1; }
    const ml = Math.hypot(mx, my); if (ml) { mx /= ml; my /= ml; }
    const bandaging = !!a.act && (a.act.type === 'bandage' || a.act.type === 'aid'); this.bandT = bandaging ? a.act.t : -1;
    if (inp.locked || a.veh) { mx = my = 0; } const RQ = this.rummage(dt); if (RQ) { mx = RQ.mx; my = RQ.my; mag = 0.85; } if (a.act && a.act.soft && GEST[a.act.type]?.kneel) a.crouch = true;
    // atendiendo a otro: de cara a él y sin moverse del sitio. Insistir en andar lo interrumpe
    const CR = a.act && a.act.type === 'aid' && a.act.target && !a.veh ? a.act : null; if (CR) { this.brk = ml && !inp.locked ? (this.brk || 0) + dt : 0; if (this.brk > 0.4) { a.act = null; this.brk = 0; } else { mx = my = 0; a.sprint = false; if (kneels(CR)) a.crouch = true; } }
    // manejando una ametralladora en trípode o un mortero el cuerpo mira a la pieza: solo gira la cabeza, y hasta donde da el cuello
    const wk = a.act && a.act.type === 'mortar' && a.act.x !== undefined ? a.act : null, face = wk ? Math.atan2(wk.y - a.y, wk.x - a.x) : CR && a.act ? Math.atan2(CR.target.y - a.y, CR.target.x - a.x) : a.act && a.act.type === 'take' && a.act.target && !inp.mouseR ? Math.atan2(a.act.target.y - a.y, a.act.target.x - a.x) : RQ ? RQ.face : this.opFace; a.headTo = wk && !inp.locked ? Math.atan2(inp.wy - a.y, inp.wx - a.x) : undefined;
    // si un compañero te está curando, te quedas quieto hasta que termine
    // (en red, el gesto de quien te cura llega con la persona a la que atiende: ver net/net.js)
    this.treated = g.actors.some((o) => o !== a && o.alive && !o.gone && o.act && o.act.type === 'aid' && o.act.target === a);
    if (this.treated) { mx = my = 0; a.sprint = false; const G9 = g.actors.find((o) => o !== a && o.remote && o.act && o.act.supply && o.act.target === a); if (G9 && G9.act.t > (G9.act.v ? 0.42 : 0.3) && G9.act.t < 0.6 && !(a.act && !a.act.soft) && (!a.act || a.act.type !== 'take')) take(a, G9, G9.act.kd, G9.act.v); } // en red, la mano la alarga cada uno en su máquina
    if (a.act && a.act.type === 'chute') { mx = my = 0; a.sprint = false; a.crouch = true; } // de rodillas, recogiendo la campana: hasta que no acaba, no se mueve
    // Espacio: levantar el arma por encima de la cabeza y disparar a ciegas, por encima de lo que tapa. Cansa, y más con una ametralladora
    // saltar: Espacio yendo hacia algo bajo o una ventana (parado, Espacio dispara a ciegas por encima); o F si no hay nada más que hacer con F
    this.vT = (this.vT || 0) - dt; if (this.vT <= 0) { this.vT = 0.12; const can = !inp.locked && !a.veh && !a.mount && !a.carry && !a.downed && !bandaging && !a.busy && !this.treated && !a.mort; this.vlt = can ? findVault(g, a, ml ? Math.atan2(my, mx) : a.aim) : null; }
    if (!inp.locked && !a.veh && !a.mount && !a.carry && !a.downed && !bandaging && !a.busy && !this.treated && !a.mort && ((inp.pressed('Space') && ml) || (inp.pressed('KeyF') && !g.case && !this.door && !this.emp && !this.car && !this.cas && !this.drg)) && this.jump(ml ? Math.atan2(my, mx) : a.aim)) { a.updateGun(dt); return; }
    const up = inp.held('Space') && !inp.locked && !a.veh && !a.mount && !bandaging && !a.busy && !a.carry && !a.downed && !this.treated && gun.reload < 0 && !(a.act && !a.act.soft); if (!inp.held('Space')) this.tired = false; if (up && w.rocket && inp.pressed('Space')) g.hud?.toast('El lanzacohetes no se puede disparar por encima de la cabeza');
    a.overT = up && !w.rocket && !this.tired; if (a.overT) { this.stamina = Math.max(0, this.stamina - dt * (w.barrel ? 0.1 : isPistol(gun.id) ? 0.035 : 0.06) * a.health.armFactor()); if (this.stamina <= 0.02) { this.tired = true; g.hud?.toast('Se te cansan los brazos'); } }
    a.ads = inp.mouseR && !bandaging && gun.reload < 0.95 && !a.overT;
    // Alt: caminar despacio (pisadas casi inaudibles)
    const walk = inp.held('AltLeft') || inp.held('AltRight') || !!a.carry; a.walk = walk && !a.carry && ml > 0;
    const wantSprint = !a.overT && (inp.held('ShiftLeft') || inp.sprint) && !walk && !this.treated && ml > 0 && this.stamina > 0.08 && !a.ads && !bandaging && !(a.stunT > g.time + 0.6) && !(a.gasK > 0.55);
    if (wantSprint && a.crouch && this.crouchT) this.crouchT = false;
    a.sprint = wantSprint && !a.crouch;
    // velocidad
    // inclinarse: Q siempre a la izquierda de la pantalla, E siempre a la derecha, se apunte a donde se apunte
    a.leanT = inp.locked || a.veh || a.overT ? 0 : (inp.held('KeyE') ? 1 : 0) - (inp.held('KeyQ') ? 1 : 0);
    if (a.leanT) a.sprint = false;
    // apoyo: quieto (o casi) con algo a la altura justa bajo la boca del arma (alféizar, sacos, muro bajo, capó…)
    this.restT -= dt; if (this.restT <= 0) { this.restT = 0.1; const r = inp.locked || bandaging || a.overT ? null : this.findRest(); this.overHint = this.overAbove(inp); if (r && !this.rest) g.audio?.foley('gear', a.x, a.y, 0.3); this.rest = r; }
    const bip = !!(w.barrel || gun.id === 'rpk'), restK = this.rest ? (bip ? 0.18 : 0.3) : 1;
    let sp = a.sprint ? 5.1 : a.crouch ? 1.35 : 2.55; if (a.carry) sp *= a.carry.slow || 0.72; else if (walk && !a.sprint) sp *= a.crouch ? 0.65 : 0.45; if (Math.abs(a.lean || 0) > 0.2) sp *= 0.55; if (a.ads) sp *= 0.58; if (a.overT) sp *= 0.5; if (bandaging) sp *= 0.45;
    sp *= a.health.legFactor() * (w.move || 1) * this.weightFactor() * (0.75 + 0.25 * Math.min(1, this.stamina * 2));
    a.move(dt, mx * sp * mag, my * sp * mag, (a.sprint ? 11 : 15) * this.nimble(), 19 * this.nimble());
    // parado un buen rato sin que pase nada: se estira, comprueba el arma, bebe
    if (ml || a.ads || inp.mouseL || inp.locked || a.supp > 0.02 || a.crouch) { this.calmT = 0; if (ml) endGesture(a, 'drink', 'check', 'wipe', 'stretch', 'lace', 'watch', 'roll', 'dust'); } else if ((this.calmT = (this.calmT || 0) + dt) > 16) restless(this, a, g.time, ['check', 'drink', 'wipe', 'stretch', 'watch', 'roll', 'dust'], 20);
    // resistencia y respiración
    if (a.sprint && a.speed > 2) this.stamina = Math.max(0, this.stamina - dt * 0.068 * (2 - this.weightFactor())); else if (!a.overT) this.stamina = Math.min(1, this.stamina + dt * (a.speed < 0.2 ? 0.2 : 0.11));
    this.breath = lerp(this.breath, (1 - this.stamina) * 1.1 + a.health.painEff * 0.5, dt * 2); a.brt = this.breath;
    // apuntado: balanceo, retroceso, golpes y supresión
    if (inp.locked) { a.ads = false; a.sprint = false; }
    const t = g.time, tgt = face !== undefined ? a.aim - this.recoil + clamp(angDiff(face, a.aim), -dt * 7, dt * 7) : inp.locked ? a.aim - this.recoil : Math.atan2(inp.wy - a.ly, inp.wx - a.lx);
    const stun = a.stunT > g.time ? clamp((a.stunT - g.time) / 2.5, 0, 1) : 0, swayAmp = (a.ads ? 0.0035 : 0.009) * (1 + stun * 14 + (a.gasK || 0) * 9) * (1 + this.breath * 1.8) * a.health.armFactor() * (1 + a.supp * 1.5) * (a.crouch ? 0.7 : 1) * restK;
    const sway = (noise1(t * 0.55, 3) + noise1(t * 1.7, 7) * 0.4) * swayAmp + Math.sin(t * (1.2 + this.breath * 2.2)) * swayAmp * 0.5 * this.breath;
    this.recoilV -= this.recoil * 38 * dt; this.recoilV *= Math.exp(-dt * 11); this.recoil += this.recoilV * dt;
    // un arma larga no se para en seco: girar deprisa abre la puntería un momento, más cuanto más pesa. Lo que se gira despacio no cuenta
    { const w0 = Math.min(14, Math.abs(angDiff(tgt, this.tgt0 ?? tgt)) / Math.max(1e-3, dt)); this.tgt0 = tgt; this.turn = Math.max(clamp((w0 - 2.6) / 7, 0, 1), (this.turn || 0) * Math.exp(-dt * 6.5)); }
    a.aim = tgt + sway + this.recoil; if (a.pv && a.veh) a.aim = g.vehicles.portAim(a, a.aim);
    a.supp = Math.max(0, a.supp - dt * 0.33);
    // dispersión efectiva (en radianes)
    const moveSpread = clamp(a.speed / 3.5, 0, 1.4) * (a.ads ? 0.012 : 0.03);
    this.spread = (a.ads ? w.ads : w.hip * (a.nvg && a.irOn & 1 ? 0.55 : 1)) * (a.crouch ? 0.8 : 1) * (this.rest ? 0.65 : 1) + moveSpread + this.turn * (a.ads ? 0.026 : 0.04) * (2 - (w.move || 1)) * (isPistol(gun.id) ? 0.45 : w.barrel ? 1.35 : 1) + gun.bloom + (a.health.armFactor() - 1) * 0.012 + a.supp * 0.012 + this.breath * 0.003 + (a.overK > 0.5 ? (w.barrel ? 0.075 : 0.05) * (a.crouch ? 1.15 : 1) * a.health.armFactor() : 0); // a ciegas y con los brazos estirados, la mitad se va
    // disparo
    const auto = w.modes[gun.mode] === 'AUTO';
    if (!inp.mouseL) { this.trigLatch = false; a.trgUp = true; }
    // con la escopeta, apretar el gatillo corta la carga de cartuchos si queda alguno dentro
    if (inp.mouseL && gun.tubeLoad && gun.reload >= 0 && gun.mag + gun.chamber > 0) { gun.reload = -1; gun.tubeLoad = false; }
    if (a.veh) { const r = a.veh.def.seats[a.seat].fire; if (!r) { a.ads = false; if (inp.mouseL && !inp.locked && !a.mount && g.time - (this.cabT ?? -9) > 5) { this.cabT = g.time; g.hud?.toast('Dentro del vehículo el arma va recogida'); } } else if (a.pv && inp.mouseL && !inp.locked && (w.rocket || w.launcher) && g.time - (this.cabT ?? -9) > 5) { this.cabT = g.time; g.hud?.toast('Por la tronera solo cabe un fusil o una ametralladora'); } } if (inp.mouseL && !inp.locked && !bandaging && !this.gHold && a.canFire() && (auto || !this.trigLatch)) {
      this.trigLatch = true;
      let sol = w.launcher ? { z: 0.2, d: Math.hypot(inp.wx - a.x, inp.wy - a.y) } : a.overK > 0.5 ? this.overSolution(inp.wx, inp.wy) : this.aimSolution(inp.wx, inp.wy);
      // a quemarropa (menos de 5 m) el disparo va al torso del enemigo que tienes delante, aunque el cursor no esté encima
      if (!w.launcher && !a.mount && a.overK < 0.5) { const cq = this.closeTarget(); if (cq && !(a.pv && a.veh)) { a.aim = cq.ang; sol = { z: cq.o.aimZFrom(a), d: Math.max(1, cq.d) }; } }
      if (a.fire(this.spread, sol.z, sol.d)) {
        this.shots++; this.burst = g.time - (this.shotT ?? -9) < 0.32 ? (this.burst || 0) + 1 : 0; this.shotT = g.time; this.recoilV += pullOf(w, this.burst, rg.next()) * gripK(a.gun) * w.kick * (a.ads ? 30 : 46) * (a.crouch ? 0.75 : 1) * a.health.armFactor() * (this.rest ? (bip ? 0.35 : 0.55) : 1) * (a.overK > 0.5 ? 1.7 : 1);
        g.fx.shake(w.kick * 3.4 * gripK(a.gun)); g.fx.kick(w.cam * gripK(a.gun));
      } else this.trigLatch = true;
    }
    if (inp.mouseL && a.sprint) a.sprint = false;
    // recarga, cambio de arma, modo de fuego, linterna
    // R: desencasquillar si está encasquillada; en ametralladoras, mantener R cambia el cañón caliente; si no, recargar
    const doReload = () => { this.rAt = g.time; if (a.startReload()) {} else if (w.launcher && gun.chamber) g.hud?.toast(w.rocket ? 'Ya está cargado' : 'Ya hay una granada en el tubo'); else if (gun.mag < w.mag && !(a.inv ? a.inv.bestMag(w.magType) : gun.mags.length)) g.hud?.toast(w.launcher ? 'Sin granadas de 40 mm' : 'Sin cargadores'); };
    // Un toque recarga al soltar; dos seguidos, recarga de emergencia; manteniendo, se comprueba el cargador
    if (inp.pressed('KeyR') && !bandaging) { if (gun.jam) { if (a.startClear()) g.hud?.toast('Desencasquillando'); } else if (gun.reload >= 0) { if (g.time - (this.rAt ?? -9) < 0.5) a.rushReload(); } else if ((w.barrel && gun.heat > 0.3) || canCheck(gun)) this.rHold = 0; else doReload(); }
    if (this.rHold >= 0) { this.rHold += dt; if (!inp.held('KeyR')) { this.rHold = -1; doReload(); } else if (w.barrel && gun.heat > 0.3) { if (this.rHold > 0.45) { this.rHold = -1; if (a.startBarrel()) g.hud?.toast('Cambiando el cañón'); } } else if (this.rHold > 0.28) { this.rHold = -1; a.checkMag(); } }
    this.warnGun(gun, inp);
    if (inp.pressed('Digit1') && !a.veh) a.switchGun(0); if (inp.pressed('Digit2') && !a.veh) { const k = a.guns.indexOf(a.inv?.slots.sidearm?.gun); if (k >= 0) a.switchGun(k); }
    // lanzagranadas bajo el cañón: 3 lo alterna; V recorre los modos del fusil y después el M203
    if (inp.pressed('Digit3') && !a.veh && a.tube >= 0) { const i = a.tube; if (a.gi === i) a.switchGun(0); else { a.switchGun(i); const G = a.guns[i]; g.hud?.toast(`${AMMO[G.ammo].name}. J cambia de tubo${G.ammo === 'at4cs' ? '' : '; deja 4 m libres detrás'}`); } }
    else if (inp.pressed('Digit3') && !a.veh) { if (a.primary && a.primary.gl) a.toggleGL(); else g.hud?.toast('Tu arma no lleva lanzagranadas'); }
    // J: tipo de munición para la próxima recarga (en la escopeta, para los próximos cartuchos que metas)
    if (inp.pressed('KeyO') && !inp.locked && !a.mount) { if (!CAN.has(a.gun.id)) g.hud?.toast('Esta arma no admite supresor'); else { const on = a.gun.sil; if (!on && a.gun.cw >= 1) g.hud?.toast('Ese supresor está reventado'); else if (a.startCan()) g.hud?.toast(on ? 'Quitando el supresor' : 'Poniendo el supresor'); } }
    if (inp.pressed('KeyJ') && !this.gHold && a.inv && !a.mount && a.gun.id === 'at4') { const G = a.gun, L = [...new Set([G.chamber ? G.ammo : null, ...a.inv.ammoTypes(G.w)].filter(Boolean))].sort(), nx = L[(L.indexOf(G.ammo) + 1) % L.length]; if (L.length < 2) g.hud?.toast('No llevas otro tipo de tubo'); else if (a.swapTube(nx)) g.hud?.toast(`${AMMO[nx].name}: ${{ at4heat: 'contra blindaje', at4hedp: 'estalla al otro lado de la pared', at4cs: 'abre el muro y no tiene rebufo' }[nx]}`); }
    if (inp.pressed('KeyJ') && !this.gHold && a.inv && !a.mount && !a.gun.w.launcher) { const G = a.gun, L = a.inv.ammoTypes(G.w); const cur = G.prefAmmo || G.ammo;
      if (L.length < 2) g.hud?.toast(L.length ? 'Solo llevas ' + (AMMO[L[0]]?.name || L[0]) : 'No llevas munición de recambio para esta arma');
      else { const nx = L[(L.indexOf(cur) + 1) % L.length]; G.prefAmmo = nx; g.audio?.foley('switch', a.x, a.y, 0.4); g.hud?.toast((G.w.tube ? 'Próximos cartuchos: ' : 'Próxima recarga: ') + (AMMO[nx]?.name || nx)); } }
    // K: el municionero pasa munición al compañero de al lado (primero al que va más corto); los demás la piden
    if (inp.pressed('KeyK') && (a.role !== 'ammo' || (lowAmmo(a) && !this.supplyTarget())) && g.squad.length + g.humans.length + (g.troops || []).length > 1) askAmmo(g);
    else if (inp.pressed('KeyK') && a.role === 'ammo' && !a.busy && !a.mount) { const T = this.supplyTarget();
      if (!T) g.hud?.toast('Nadie a tu lado necesita munición que lleves');
      else { const nm = g.hud?.mateName(T.o) || 'compañero'; give(g, a, T.o, () => { if (!T.o.alive || !a.alive) return; const n = supply(g, a, T.o); g.hud?.toast(n ? `Has pasado ${n} ${n > 1 ? 'cargadores o cajas' : 'cargador o caja'} a ${nm}` : `A ${nm} no le cabe nada más`); const m = !T.o.remote && g.squad.find((q) => q.a === T.o); if (n && m) g.later(0.4, () => m.a.alive && m.callout('¡Gracias, munición!')); }); } }
    if (inp.pressed('KeyV')) { const P = a.primary;
      if (a.glMode) { if (a.toggleGL(false)) P.mode = 0; }
      else if (P && P.gl && P.mode >= P.w.modes.length - 1) a.toggleGL(true);
      else if (P && P.w.modes.length > 1) { P.mode = (P.mode + 1) % P.w.modes.length; g.audio?.foley('selector', a.x, a.y, 0.8); } }
    // operaciones: P se pone o se quita la máscara antigás
    if (g.case && inp.pressed('KeyP') && !inp.locked && g.gas) { inp.press.delete('KeyP'); if (!g.gas.has(a)) g.hud?.toast('No llevas máscara'); else if (!a.busy) g.gas.put(a, !a.mask); }
    // con el visor bajado y algo infrarrojo en el raíl, L va pasando: láser, láser y linterna, nada
    if (inp.pressed('KeyL')) { if (a.nvg && irBits(a.primary) && !a.flashlight) { const k = a.cycleIr(); g.hud?.toast(['Infrarrojos apagados', 'Láser infrarrojo', 'Linterna infrarroja', 'Láser y linterna infrarrojos'][k]); } else { a.flashlight = !a.flashlight; g.audio?.foley('flashlight', a.x, a.y, 0.7); } }
    // atajos rápidos 4-7
    for (let k = 0; k < 4; k++) if (inp.pressed('Digit' + (4 + k)) && !inp.locked && !a.veh) this.useQuick(k, inp);
    // granada de mano: mantener G muestra la trayectoria, soltar la lanza
    if (inp.pressed('KeyG') && !inp.locked) { const N = this.nades(); if (N.length) { this.gHold = true; if (!N.includes(this.nade)) this.nade = N[0]; } else g.hud?.toast('Sin granadas ni minas'); }
    if (inp.pressed('Digit9') && !inp.locked && g.dkit && g.dkit.mine(a).length) { g.net && !g.net.isHost ? g.net.toHost({ t: 'opact', id: 'puerta:boom', by: a.id }) : g.dkit.act('puerta:boom', a); } else if (inp.pressed('Digit9') && !inp.locked && !g.clays.fire(a, inp.wx, inp.wy)) g.hud?.toast('No llevas el mando de ninguna Claymore');
    if (this.gHold && inp.pressed('KeyJ')) { const L = this.nades(); this.nade = L[(L.indexOf(this.nade) + 1) % L.length]; }
    if (this.gHold) { const d = Math.min(32, Math.hypot(inp.wx - a.x, inp.wy - a.y)), ang = Math.atan2(inp.wy - a.y, inp.wx - a.x); this.gAim = { x: a.x + Math.cos(ang) * d, y: a.y + Math.sin(ang) * d };
      if (inp.mouseR && inp.mouseL) { this.gHold = false; this.gAim = null; }
      else if (!inp.held('KeyG')) { this.gHold = false; if (this.nade === 'taser' || this.nade === 'pimienta') this.squirt(this.nade, inp); else if (this.nade.startsWith('clay')) g.clays.place(a, ang, this.nade === 'claywire'); else if (a.throwGrenade(this.gAim.x, this.gAim.y, a.inv ? this.nade : undefined)) { a.aim = ang; } this.gAim = null; } }
    // puertas: pulsar = abrir/cerrar, mantener = patada
    if (a.veh) { this.door = this.emp = this.car = null; a.updateGun(dt); for (const h of this.hitDirs) h.t -= dt; this.hitDirs = this.hitDirs.filter((h) => h.t > 0); this.decayThreats(dt); return; }
    // vehículo al lado: E sube por ese acceso (Mayús+E: a la plaza del arma si la hay); F abre o cierra esa puerta
    const cas = (this.cas = g.vehicles.list.length && !bandaging ? g.vehicles.casualty(a) : null); if (cas && inp.pressed(VKEYS.subir) && !inp.locked && !VKEYS.arma.some((k) => inp.held(k))) { g.vehicles.askPull(a, cas); a.updateGun(dt); return; }
    // compañero caído al lado: E lo agarra para arrastrarlo (con Mayús+E se sube al vehículo que haya junto a él)
    const drg = (this.drg = bandaging || cas ? null : g.drag.near(a)); if (drg && inp.pressed(VKEYS.subir) && !inp.locked && !VKEYS.arma.some((k) => inp.held(k))) { if (g.drag.ask(a, drg)) { a.leanT = 0; a.updateGun(dt); return; } }
    if (a.carry && g.cargo.handle(this, dt, inp)) { this.door = this.car = null; a.updateGun(dt); return; }
    const car = (this.car = g.vehicles.list.length && !bandaging ? g.vehicles.nearest(a) : null); if (car && inp.pressed(VKEYS.subir) && !inp.locked) { a.leanT = 0; if (car.seat < 0) g.hud?.toast('No hay plazas libres por este lado'); else { const gs = car.v.def.seats.findIndex((q) => q.gun !== undefined), want = VKEYS.arma.some((k) => inp.held(k)) && gs >= 0 && car.A.seats.includes(gs) && g.vehicles.empty(car.v, gs) ? gs : car.seat; g.vehicles.board(a, car.v, car.k, want); } a.updateGun(dt); return; }
    const door = g.doors.nearest(a.x, a.y, 1.5);
    this.door = door;
    if (car && inp.pressed(VKEYS.puerta) && car.A.door !== undefined && !door) { g.vehicles.askDoor(a, car.v, car.A.door); a.updateGun(dt); return; }
    // arma fija cercana libre: E para montarla (tiene prioridad sobre puertas más lejanas)
    let emp = null; for (const M of g.emplacements || []) { if (M.off || !M.free()) continue; const [sx, sy] = M.seatRest; const d = Math.min(Math.hypot(a.x - sx, a.y - sy), Math.hypot(a.x - M.x, a.y - M.y) - 0.3); if (d < 1.1 && (!emp || d < emp.d)) emp = { M, d }; }
    this.emp = emp ? emp.M : null; if (g.knock.handle(this, inp)) { a.updateGun(dt); return; } if (g.trips.handle(this, dt, inp)) { a.updateGun(dt); return; } if (g.fires.handle(this, dt, inp)) { a.updateGun(dt); return; }
    if (emp && inp.pressed('KeyF') && g.time - (this.dismountT ?? -9) > 0.4 && (!door || Math.hypot(door.cx - a.x, door.cy - a.y) > emp.d + 0.2) && gun.reload < 0 && !bandaging) { emp.M.mount(a); this.door = null; a.updateGun(dt); return; }
    // en una operación, F grita «¡Policía!» si no hay nada que tocar o si se está apuntando a alguien sin asegurar, aunque haya una puerta al lado
    if (g.case && !inp.locked && (inp.pressed('Yell') || (inp.pressed('KeyF') && (!door || this.aimsAt(inp))))) { inp.press.delete('KeyF'); inp.press.delete('Yell'); this.eHold = -1; if (g.net && !g.net.isHost) g.net.toHost({ t: 'opact', id: 'puerta:grito', by: a.id }); else g.raid?.shout(a); }
    if (inp.pressed('KeyF')) this.eHold = 0;
    if (this.eHold >= 0) {
      this.eHold += dt;
      if (g.dkit && door && !door.open && door.kind === 'door' && this.eHold > 0.28) { this.eHold = -1; g.events.emit('doorwheel', door, a); }
      else if (door && !door.open && door.kind === 'door' && this.eHold > 0.38) { g.doors.toggle(door, a, true); this.eHold = -1; g.fx.shake(0.08); }
      else if (!inp.held('KeyF')) { if (door) g.doors.toggle(door, a, false); this.eHold = -1; }
    }
    a.updateGun(dt);
    for (const h of this.hitDirs) h.t -= dt; this.hitDirs = this.hitDirs.filter((h) => h.t > 0);
    this.decayThreats(dt);
  }
  // tipos de granada de mano que lleva
  nades() { const a = this.a; if (!a.inv) return a.grenades > 0 ? ['frag'] : []; const L = ['frag', 'stun', 'cs', 'taser', 'pimienta'].filter((k) => a.inv.find((i) => i.def.id === k)); if (!a.veh && a.inv.find((i) => i.def.id === 'claymore')) L.push('claymore', 'claywire'); return L; }
  jump(ang) {
    const g = this.g, a = this.a, V = findVault(g, a, ang); if (!V) return false; if (V.no) { g.hud?.toast(V.no); return false; } if (a.health.legFactor() < 0.6) { g.hud?.toast('Con la pierna así no puedes saltar'); return false; } if (this.stamina < 0.1) { g.hud?.toast('Estás sin aliento'); return false; }
    if (!vault(g, a, V, 2 - this.weightFactor())) return false; this.stamina = Math.max(0, this.stamina - (V.win ? 0.1 : 0.07)); this.vlt = null; this.crouchT = false; return true;
  }
  // en un asiento o tras un arma fija se descansa: vuelve el aliento
  rest1(dt) { this.a.sprint = false; this.stamina = Math.min(1, this.stamina + dt * 0.2); this.breath = lerp(this.breath, (1 - this.stamina) * 1.1 + this.a.health.painEff * 0.5, dt * 2); }
  quiet(dt) { this.rest1(dt); for (const h of this.hitDirs) h.t -= dt; this.hitDirs = this.hitDirs.filter((h) => h.t > 0); this.decayThreats(dt); }
  // quién te está disparando: cada bala que te roza o te alcanza marca al tirador (aunque esté bajo techo) unos segundos
  threat(o, hit, d = 0) {
    const g = this.g, a = this.a; if (!o || o.team === a.team || o === a) return;
    let T = this.threats.find((q) => q.o === o); const fresh = !T;
    if (!T) { T = { o, x: o.x, y: o.y, t: 0, n: 0 }; this.threats.push(T); }
    T.x = o.x; T.y = o.y; T.t = 3.2; T.n++; T.hit = hit || T.hit; T.flash = 0.35;
    // el equipo canta de dónde vienen si el tirador no se ve o está dentro de un edificio
    const W = g.world, i = W.idx(o.x, o.y), inside = i >= 0 && W.bid[i] && W.hi[i] > W.lo[i];
    if (fresh && a.team === 0 && (inside || !o._vis) && g.time - (g.threatCallT ?? -9) > 6) {
      g.threatCallT = g.time; const ang = Math.atan2(o.y - a.y, o.x - a.x), k = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8, dm = Math.round(Math.hypot(o.x - a.x, o.y - a.y) / 5) * 5;
      const txt = `¡Te disparan desde ${inside ? 'el edificio ' : ''}${DIRS[k]}, a unos ${dm} metros!`;
      const m = g.squad && g.squad.find((q) => q.a.alive && !q.a.downed); if (m) g.later(0.4, () => m.a.alive && m.callout(txt)); else g.hud?.toast(txt);
    }
  }
  decayThreats(dt) { for (const T of this.threats) { T.t -= dt; T.flash = Math.max(0, (T.flash || 0) - dt); if (T.o.alive) { T.x = T.o.x; T.y = T.o.y; } } this.threats = this.threats.filter((T) => T.t > 0 && T.o.alive); }
  // lo que se dispara en el acto hacia donde se mira, sin lanzarlo: táser y espray. Vale igual con G que desde un atajo. by: lo gobierna el anfitrión
  squirt(id, inp) {
    const a = this.a, g = this.g, T = id === 'taser', A = Math.atan2(inp.wy - a.y, inp.wx - a.x), it = a.inv && a.inv.find((i) => i.def.id === id); if (!it) { g.hud?.toast(T ? 'No te quedan cartuchos de táser' : 'No te queda espray'); return; } if (T ? !g.dkit : !g.gas) { g.hud?.toast('Aquí no hay a quién'); return; } if (a.act && !a.act.soft) return;
    a.aim = A; a.gesture?.(T ? 'taser' : 'spray'); if (!g.net || g.net.isHost) { const t = T ? g.dkit.taser(a, A) : g.gas.spray(a, A); if (t) g.hud?.toast(t); return; }
    g.net.toHost({ t: 'opact', id: `${T ? 'puerta:taser' : 'gas:s'}:${A.toFixed(3)}`, by: a.id }); if (T) it.parent.remove(it); else { g.gas.jet(a, A); it.uses = (it.uses ?? 6) - 1; if (it.uses <= 0) it.parent.remove(it); }
  }
  // usa el objeto asignado a un atajo: material médico sobre la herida que más lo necesita, granada al cursor
  useQuick(k, inp) {
    const a = this.a, g = this.g, inv = a.inv, id = inv && inv.quick[k]; if (!id) { g.hud?.toast(`Atajo ${k + 4} sin asignar (en el inventario)`); return; }
    const it = inv.find((i) => i.def.id === id); if (!it) { g.hud?.toast(`No te quedan: ${ITEMS[id].name}`); return; }
    if (id === 'taser' || id === 'pimienta') { this.squirt(id, inp); return; }
    if (it.def.kind === 'grenade') { if (a.throwGrenade(inp.wx, inp.wy, id)) a.aim = Math.atan2(inp.wy - a.y, inp.wx - a.x); return; }
    if (it.def.kind === 'mine') { g.clays.place(a, Math.atan2(inp.wy - a.y, inp.wx - a.x), this.nade === 'claywire'); return; }
    if (it.def.kind !== 'med') return;
    if (a.busy) { g.hud?.toast('Ya estás con otra cosa'); return; }
    const H = a.health, med = it.def.med, PARTS = ['head', 'thorax', 'stomach', 'armL', 'armR', 'legL', 'legR'];
    const score = (p) => (H.heavy(p) ? 100 : 0) + (H.light(p) ? 50 : 0) + (H.frac.has(p) ? 20 : 0) + (1 - Math.max(0, H.p[p]) / H.max[p]) * 10;
    const ok = PARTS.filter((p) => H.canTreat(med, p).ok).sort((p, q) => score(q) - score(p));
    if (!ok.length || (score(ok[0]) <= 0 && med !== 'painkiller' && med !== 'plasma')) { g.hud?.toast(`${it.def.name}: nada que tratar`); return; }
    a.startTreat(a, it, ok[0], (msg) => g.hud?.toast(msg));
  }
  // avisos al apretar el gatillo con el arma encasquillada o el cañón al límite
  warnGun(gun, inp) { if (!inp.mouseL || inp.locked) return; const t = this.g.time; if (t - (this.gunWarnT || -9) < 2.5) return;
    if (gun.jam) { this.gunWarnT = t; this.g.hud?.toast('¡Encasquillada! R para desencasquillar'); } else if (gun.hot) { this.gunWarnT = t; this.g.hud?.toast(gun.w.barrel ? 'Cañón al rojo: mantén R para cambiarlo o espera' : 'Cañón sobrecalentado: deja que se enfríe'); } }
  // altura y distancia de tiro: en vista cenital la altura no se apunta con el ratón. Si hay alguien a la vista en la
  // línea de tiro se le dispara a la altura del pecho; si no, el tiro sale casi horizontal (a la altura del pecho de
  // quien pueda haber detrás), de modo que cualquier bala que cruce a una persona puede herirla
  // compañero a menos de 2,4 m al que se le puede pasar munición (antes el que va corto)
  supplyTarget() { const a = this.a, g = this.g; let best = null; for (const m of g.mates || g.squad) { const o = m.a; if (!o.alive || o.gone || !canSupply(a, o)) continue; const d = Math.hypot(o.x - a.x, o.y - a.y); if (d > 2.4 && !canToss(g, a, o)) continue; const sc = d - (lowAmmo(o) ? 10 : 0); if (!best || sc < best.sc) best = { o, sc, low: lowAmmo(o) }; } return best; }
  closeTarget() {
    const a = this.a, g = this.g; let best = null;
    for (const o of near(g, a.x, a.y, 5)) {
      if (o === a || !o.alive || o.team === a.team || o.gone) continue; const d = Math.hypot(o.x - a.x, o.y - a.y); if (d > 5 || (best && d >= best.d)) continue;
      const ang = Math.atan2(o.y - a.y, o.x - a.x); let df = ang - a.aim; df = Math.atan2(Math.sin(df), Math.cos(df)); if (Math.abs(df) > 0.45) continue;
      if (d > 1.2 && !g.world.los(a.x, a.y, 1.3, o.x, o.y, 1.2)) continue;
      best = { o, d, ang };
    }
    return best;
  }
  aimSolution(wx, wy) {
    const a = this.a, g = this.g, W = g.world, t = this.targetUnder(wx, wy);
    if (t) return { z: t.aimZFrom(a), d: Math.max(1, Math.hypot(t.x - a.x, t.y - a.y)) };
    const c = Math.cos(a.aim), s = Math.sin(a.aim); let best = null;
    for (const o of g.actors) {
      if (o === a || !o.alive || o.team === a.team) continue; const dx = o.x - a.x, dy = o.y - a.y, along = dx * c + dy * s; if (along < 1 || along > 300 || (best && along >= best.d)) continue;
      if (Math.abs(-dx * s + dy * c) > 0.7 + along * 0.008) continue; if (!sees(a, o)) continue;
      best = { z: o.aimZFrom(a), d: along };
    }
    return best || { z: 1.1, d: Math.max(60, Math.hypot(wx - a.x, wy - a.y)) };
  }
  // con el arma en alto no se ve a dónde se tira: el cañón baja hacia el punto del cursor, sin tocar el borde de lo que se tiene delante
  overSolution(wx, wy) {
    const a = this.a, g = this.g, W = g.world, z0 = a.muzzleZ, d = clamp(Math.hypot(wx - a.x, wy - a.y), 2.5, 120), c = Math.cos(a.aim), s = Math.sin(a.aim); let k = (1 - z0) / (d - 0.35);
    for (let t = 0.4; t < Math.min(d, 4); t += 0.06) { const i = W.idx(a.x + c * t, a.y + s * t); if (i < 0) break; const z = z0 + k * (t - 0.35), h = W.hi[i] > W.lo[i] ? W.lo[i] : W.top[i]; if (h > 0.3 && h < z0 - 0.04 && z < h + 0.1) k = Math.max(k, (h + 0.1 - z0) / Math.max(0.1, t - 0.35)); }
    if (g.vehicles.list.length) for (let n = 0; n < 12 && g.vehicles.segHit(a.x + c * 0.35, a.y + s * 0.35, z0, a.x + c * 6, a.y + s * 6, z0 + k * 5.65 - 0.08, a, 9); n++) k += 0.03;
    return { z: z0 + Math.min(k, 0.05) * (d - 0.35), d };
  }
  // ¿lo que tapa el arma se salva levantándola? 1: sí; -1: es demasiado alto. Solo cuando se intenta tirar
  overAbove(inp) {
    const a = this.a, W = this.g.world, gun = a.gun; if (inp.locked || a.veh || a.mount || a.lying || a.busy || gun.w.rocket || !(inp.mouseR || inp.mouseL || a.overT)) return 0; const c = Math.cos(a.aim), s = Math.sin(a.aim), lo = a.crouch ? 0.98 : 1.42, hi = a.overZ; for (let t = 0.3; t < 1.3; t += 0.07) { const i = W.idx(a.x + c * t, a.y + s * t); if (i < 0) return 0; const m = W.solidAt(i, lo); if (m && m !== SM.GLASS) { for (let q = t; q < t + 0.5; q += 0.07) { const j = W.idx(a.x + c * q, a.y + s * q); if (j >= 0 && W.solidAt(j, hi - 0.03)) return -1; } return 1; } } return 0;
  }
  // busca un apoyo delante, en la dirección de tiro: la boca del arma queda libre y, justo debajo (hasta medio metro),
  // hay algo sólido. De pie sirve un alféizar o los sacos terreros; agachado, un muro bajo, una barrera o una caja
  findRest() {
    const a = this.a, W = this.g.world, w = a.gun.w;
    if (!a.alive || a.mount || a.downed || a.sprint || a.speed > 0.45 || Math.abs(a.lean || 0) > 0.15 || a.busy || w.launcher || w.rocket) return null;
    const mz = a.muzzleZ, c = Math.cos(a.aim), s = Math.sin(a.aim);
    for (let d = 0.3; d <= 0.86; d += 0.08) {
      const x = a.x + c * d, y = a.y + s * d, i = W.idx(x, y); if (i < 0) return null;
      const at = W.solidAt(i, mz); if (at && at !== SM.GLASS) return null; // pared delante: nada donde apoyarse
      for (let z = mz - 0.04; z >= mz - 0.5; z -= 0.04) { const m = W.solidAt(i, z); if (m && m !== SM.GLASS) return { x, y, z, d }; }
    }
    return null;
  }
  // el peso del equipo frena: sin penalización hasta 20 kg, −1 % por kilo extra (máx. −25 %)
  weightFactor() { const kg = this.a.inv ? this.a.inv.weight() : 18; return clamp(1 - Math.max(0, kg - 20) * 0.01, 0.75, 1); }
  // arrancar y frenar también cuesta: con 18 kg, como siempre; con 45, la mitad de ágil
  nimble() { const t = this.g.time; if (!(t - (this.nbT ?? -9) < 1)) { this.nbT = t; const kg = (this.a.inv ? this.a.inv.weight() : 18) + (this.a.carry ? 14 : 0); this.nb = clamp(1.05 - Math.max(0, kg - 15) * 0.019, 0.48, 1.05); } return this.nb; }
  targetUnder(wx, wy) { for (const o of near(this.g, wx, wy, 1)) if (o !== this.a && o.alive && Math.hypot(o.x - wx, o.y - wy) < (o.downed ? 1.0 : 0.6)) return o; return null; }
}
