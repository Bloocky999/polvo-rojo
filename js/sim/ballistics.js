// Balística 3D: cada proyectil avanza a su velocidad real por la rejilla, pierde velocidad
// con la distancia, atraviesa materiales gastando energía (J/m), rebota en ángulos rasantes
// contra superficies duras, impacta en el suelo, hiere por zonas y genera el chasquido
// supersónico y la supresión en quien pasa cerca.
import { G } from './ranges.js';
import { SMP, GROUND_HIT, SM } from '../world/materials.js';
import { clamp, srnd as rnd, S, R, angDiff } from '../core/util.js';
import { nearSeg } from './spatial.js';

// cuerpo inclinado: [fracción del desplazamiento, radio, altura desde, altura hasta (fracción de la estatura)]
const LEAN_PARTS = [[0.7, 0.24, 0.5, 0.88], [1, 0.15, 0.84, 1]];
// quien dispara desde un vehículo no alcanza a los suyos que van en él: el arma de la torreta pasa por encima de sus cabezas
const rideOf = (a) => (a && (a.veh || (a.trans && a.trans.v))) || null;
const aboard = (b, a) => b.ride !== null && a !== b.owner && a.team === b.owner.team && rideOf(a) === b.ride;
// un arma en trípode se asienta para tirar entre los sacos de su puesto o por encima de ellos: el parapeto bajo que tiene delante no le estorba.
// A los demás, y a lo que venga de fuera, los sacos los paran igual
const NEST = 4, LOWC = new Set([SM.SANDBAG, SM.HESCO, SM.STONE]); const nestOf = (a) => { const M = a && a.mount; return M && !M.v && M.z ? [M.x, M.y, M.z + 0.4] : null; };
export class Ballistics {
  // vis: en un invitado las balas son solo visuales (no hieren ni rompen nada; eso lo decide el anfitrión)
  constructor(game) { this.g = game; this.list = []; this.vis = false; }
  fire(owner, w, x, y, z, ang, slope, n) {
    if (this.g.humo && this.g.humo.L.length && !w.frag) this.g.humo.shot(x, y, ang);
    const c = Math.cos(ang), s = Math.sin(ang), norm = Math.hypot(1, slope);
    this.list.push({ owner, w, x, y, z, px: x, py: y, dx: c / norm, dy: s / norm, dz: slope / norm, v: w.v0, E: w.E0, dist: 0, tracer: w.tracer ? n % w.tracer === 0 : false, cracked: new Set(), inSolid: 0, life: 0, ride: rideOf(owner), nest: nestOf(owner) });
  }
  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; if (!this.step(b, dt)) { L[i] = L[L.length - 1]; L.pop(); } }
  }
  step(b, dt) {
    const g = this.g, W = g.world; b.px = b.x; b.py = b.y; b.life += dt;
    const VH = g.vehicles && g.vehicles.list.length ? g.vehicles : null; let rem = b.v * dt; let guard = 0; const most = VH ? 18 : 6;
    while (rem > 1e-4 && guard++ < most) {
      const ax = b.x, ay = b.y, az = b.z, len = rem;
      const bx = ax + b.dx * len, by = ay + b.dy * len, bz = az + b.dz * len;
      // 1) personajes: impacto más cercano a lo largo del tramo
      const ex9 = b.well && b.dist < 14 ? g.floors.also(b) : null, off = (a) => (ex9 && ex9.get(a)) || 0; // quien va por la escalera en la otra copia
      let hitA = null, hitT = 2, hitZ = 0, around = this.vis ? [] : nearSeg(g, ax, ay, bx, by, b.lag ? 4.5 : 1.1); if (ex9 && !this.vis) around = around.concat([...ex9.keys()].filter((a) => !around.includes(a))); // solo quien esté junto al tramo
      if (!this.vis) for (const a of around) {
        if (!a.alive || (a === b.owner && b.dist < 2 && !b.w.frag) || (b.hitIds && b.hitIds.has(a.id)) || aboard(b, a)) continue; let at = b.lag ? g.net.past(a, b.lag) : a; if (off(a)) at = { x: at.x + off(a), y: at.y }; // bala de un invitado: el otro está donde él lo veía al disparar
        // un herido tumbado ocupa casi lo que mide una persona, no solo el ancho del tronco
        // inclinado, aquí solo quedan piernas y caderas: el tronco y la cabeza se comprueban aparte, donde están de verdad
        const rr = a.lying ? 0.55 : a.r, top = Math.abs(a.leanX || 0) + Math.abs(a.leanY || 0) > 0.1 ? a.height * 0.55 : a.height;
        const ex = bx - ax, ey = by - ay, fx = ax - at.x, fy = ay - at.y, A = ex * ex + ey * ey, B = 2 * (fx * ex + fy * ey), Cc = fx * fx + fy * fy - rr * rr;
        const disc = B * B - 4 * A * Cc; if (disc < 0 || A < 1e-9) continue;
        // a quemarropa la bala nace ya dentro del cuerpo del otro (la boca del arma queda más allá): eso es un impacto
        let t = (-B - Math.sqrt(disc)) / (2 * A); const inside = Cc <= 0; if (inside) t = 0; if (t < 0 || t > 1 || t >= hitT) continue;
        let z = az + (bz - az) * t; if (inside && b.dist < 2) z = clamp(z, 0.3, top * 0.72);
        // bala que baja con mucha inclinación (de cerca, o sobre alguien agachado o caído): por el lateral pasa por
        // encima, pero entra por arriba del cuerpo antes de salir por el otro lado
        if (z > top && bz < az) { const tc = (top - 0.01 - az) / (bz - az), t2 = (-B + Math.sqrt(disc)) / (2 * A); if (tc >= t && tc <= Math.min(1, t2) && tc < hitT) { t = tc; z = top - 0.01; } }
        if (z < 0 || z > top || (a.zs && z < a.zs[0])) continue;
        hitA = a; hitT = t; hitZ = z;
      }
      // inclinado: tronco (a medio camino) y cabeza (en el extremo), fuera de la vertical de los pies
      if (!this.vis) for (const a of around) {
        if (!a.alive || Math.abs(a.leanX || 0) + Math.abs(a.leanY || 0) <= 0.1 || (a === b.owner && b.dist < 2 && !b.w.frag) || (b.hitIds && b.hitIds.has(a.id)) || aboard(b, a)) continue; let at = b.lag ? g.net.past(a, b.lag) : a; if (off(a)) at = { x: at.x + off(a), y: at.y };
        for (const [k, rr, z0, z1] of LEAN_PARTS) { const cx = at.x + a.leanX * k, cy = at.y + a.leanY * k;
          const ex = bx - ax, ey = by - ay, fx = ax - cx, fy = ay - cy, A = ex * ex + ey * ey, B = 2 * (fx * ex + fy * ey), Cc = fx * fx + fy * fy - rr * rr;
          const disc = B * B - 4 * A * Cc; if (disc < 0 || A < 1e-9) continue;
          let t = (-B - Math.sqrt(disc)) / (2 * A); if (Cc <= 0) t = 0; if (t < 0 || t > 1 || t >= hitT) continue;
          let z = az + (bz - az) * t; if (Cc <= 0 && b.dist < 2) z = clamp(z, a.height * z0, a.height * z1);
          if (z > a.height * z1 && bz < az) { const tc = (a.height * z1 - 0.01 - az) / (bz - az), t2 = (-B + Math.sqrt(disc)) / (2 * A); if (tc >= t && tc <= Math.min(1, t2) && tc < hitT) { t = tc; z = a.height * z1 - 0.01; } }
          if (z < a.height * z0 || z > a.height * z1) continue;
          hitA = a; hitT = t; hitZ = z; }
      }
      // hoja de puerta abierta delante: es un panel fino de madera o chapa
      let dHit = g.doors ? g.doors.leafHit(ax, ay, az, bx, by, bz, b.doorIds) : null; if (dHit && hitA && dHit.t >= hitT) dHit = null;
      // panel o pieza de un vehículo
      let vHit = VH ? VH.rayHit(ax, ay, az, bx, by, bz, b, len) : null; if (vHit && ((hitA && vHit.t >= hitT) || (dHit && vHit.t >= dHit.t))) vHit = null; else if (vHit) dHit = null;
      // 2) celdas atravesadas
      let stopT = Math.min(hitA ? hitT : 1, dHit ? dHit.t : 1, vHit ? vHit.t : 1), ended = false, rico = null, enterPt = null;
      let lastI = W.idx(ax, ay);
      W.trace(ax, ay, bx, by, (ci, t0, t1) => {
        if (t0 > stopT) return true;
        if (ci < 0) { ended = true; stopT = t0; return true; }
        const tm = (t0 + Math.min(t1, stopT)) / 2, z = az + (bz - az) * tm, segLen = (Math.min(t1, stopT) - t0) * len;
        // suelo
        const zEnd = az + (bz - az) * Math.min(t1, stopT);
        if (zEnd <= 0.01 && b.dz < 0) { const tg = clamp((az - 0.01) / Math.max(1e-6, az - bz), t0, t1); this.groundHit(b, ax + (bx - ax) * tg, ay + (by - ay) * tg, ci); stopT = tg; ended = true; return true; }
        let m = W.solidAt(ci, z); if (m && b.nest && b.dist < NEST && W.top[ci] <= b.nest[2] && LOWC.has(m) && Math.hypot(W.cellX(ci) / 8 - b.nest[0], W.cellY(ci) / 8 - b.nest[1]) < NEST) m = 0;
        if (m === SM.GLASS) { if (!this.vis) this.glass(ci); b.E -= 60; lastI = ci; return false; }
        if (!m) { if (b.inSolid) { b.inSolid = 0; const ex = ax + (bx - ax) * t0, ey = ay + (by - ay) * t0; g.fx.impact(ex, ey, z, SMP[b.lastMat].fx, SMP[b.lastMat].chip, b.dx, b.dy, false); g.fx.holeDecal(ex, ey, SMP[b.lastMat].fx, -b.dx, -b.dy, SMP[b.lastMat].chip); } lastI = ci; return false; }
        const P = SMP[m];
        if (!b.inSolid) {
          const ex = ax + (bx - ax) * t0, ey = ay + (by - ay) * t0; enterPt = [ex, ey, z];
          // ¿rebote? cara cruzada según el cambio de celda
          const pcx = W.cellX(lastI), pcy = W.cellY(lastI), ccx = W.cellX(ci), ccy = W.cellY(ci);
          const nx = ccx !== pcx ? -Math.sign(b.dx) : 0, ny = ccy !== pcy && ccx === pcx ? -Math.sign(b.dy) : 0;
          const cosI = Math.abs(b.dx * nx + b.dy * ny);
          if (P.hard > 0.3 && cosI < 0.26 && S.next() < P.hard * 0.85 && (nx || ny)) { rico = { x: ex - b.dx * 0.02, y: ey - b.dy * 0.02, z, nx, ny, m }; stopT = t0; return true; }
          this.hitSurface(b, ex, ey, z, m, nx || -b.dx, ny || -b.dy);
          b.inSolid = 1; b.lastMat = m;
        }
        b.E -= P.res * segLen * (b.w.pen || 1);
        if (b.E <= 0) { stopT = t0 + (Math.min(t1, stopT) - t0) * 0.5; ended = true; return true; }
        lastI = ci; return false;
      });
      const tEnd = Math.min(stopT, 1);
      const nx = ax + (bx - ax) * tEnd, ny = ay + (by - ay) * tEnd, nz = az + (bz - az) * tEnd;
      if (!b.w.frag) this.crack(b, ax, ay, az, nx, ny, nz, ex9);
      b.dist += len * tEnd; b.x = nx; b.y = ny; b.z = nz; rem -= len * tEnd;
      if (rico) { this.ricochet(b, rico); continue; }
      if (dHit && !ended && tEnd >= dHit.t - 1e-6) { (b.doorIds || (b.doorIds = new Set())).add(dHit.id); this.hitSurface(b, dHit.x, dHit.y, dHit.z, dHit.m, dHit.nx, dHit.ny);
        b.E -= SMP[dHit.m].res * 0.12 * (b.w.pen || 1); if (b.E <= 0) return false; continue; }
      if (vHit && !ended && tEnd >= vHit.t - 1e-6) { if (!VH.bullet(b, vHit)) return false; b.x += b.dx * 0.002; b.y += b.dy * 0.002; b.z += b.dz * 0.002; continue; }
      if (hitA && !ended && tEnd >= hitT - 1e-6) { const d = off(hitA); b.x -= d; const go = this.hitActor(b, hitA, hitZ); b.x += d; if (!go) return false; continue; }
      if (ended) return false;
    }
    // caída, y deriva por el viento: poca cosa de cerca, medio metro largo a 250 m
    if (!b.w.frag) { b.dz -= G * dt / Math.max(120, b.v); if (g.wind && b.dist > 40) { b.dx += b.w.k * g.wind[0] * dt; b.dy += b.w.k * g.wind[1] * dt; } }
    b.v *= Math.exp(-b.w.k * b.v * dt); b.E = Math.min(b.E, b.w.E0 * (b.v / b.w.v0) ** 2);
    return b.E > 25 && b.dist < 1100 && b.z > -0.1;
  }
  hitSurface(b, x, y, z, m, nx, ny) {
    const g = this.g, P = SMP[m];
    const fr = b.w.frag; if (!fr || R.next() < 0.35) { g.fx.impact(x, y, z, P.fx, P.chip, nx, ny, false); g.fx.holeDecal(x, y, P.fx, b.dx, b.dy, P.chip); }
    if (fr) g.audio?.shard(P.snd, x, y, z, false); else g.audio?.impact(P.snd, x, y, z, false);
    if (!fr && !this.vis) g.noise(x, y, 7, 'impact', b.owner, b);
    if (!this.vis) g.events.emit('impact', x, y, m, b);
  }
  groundHit(b, x, y, ci) {
    const g = this.g, W = g.world, gm = W.gmat[ci], st = GROUND_HIT[gm];
    const hardG = st === 'asphalt' || st === 'concrete' || st === 'tile';
    if (hardG && Math.abs(b.dz) < 0.12 && S.next() < 0.55) { b.dz = Math.abs(b.dz) * 0.6; b.E *= 0.5; b.z = 0.02; g.fx.impact(x, y, 0.02, 'concrete', 0x999488, 0, 0, true); g.audio?.impact('ricochet', x, y, 0.1, true); return; }
    g.fx.impact(x, y, 0.02, st === 'sand' ? 'sand' : st === 'dirt' ? 'dirt' : st === 'wood' ? 'wood' : 'concrete', st === 'asphalt' ? 0x55534e : 0xa8a294, b.dx * -0.3, b.dy * -0.3, false);
    g.fx.holeDecal(x, y, st === 'sand' || st === 'dirt' ? st : 'concrete', 0, 0, st === 'asphalt' ? 0x55534e : 0xa8a294);
    if (b.w.frag) g.audio?.shard(st, x, y, 0, false); if (!b.w.frag || S.next() < 0.08) { if (!b.w.frag) g.audio?.impact(st, x, y, 0, false); g.noise(x, y, 6, 'impact', b.owner, b); }
  }
  glass(ci) { this.g.breakGlassCell(ci); }
  ricochet(b, r) {
    const g = this.g;
    if (r.nx) b.dx = -b.dx; if (r.ny) b.dy = -b.dy;
    b.dx += rnd(-0.12, 0.12); b.dy += rnd(-0.12, 0.12); b.dz += rnd(-0.05, 0.08); const n = Math.hypot(b.dx, b.dy, b.dz); b.dx /= n; b.dy /= n; b.dz /= n;
    b.E *= 0.45; b.v *= 0.7; b.x = r.x; b.y = r.y; b.z = r.z; b.inSolid = 0; b.ricos = (b.ricos || 0) + 1;
    const P = SMP[r.m]; g.fx.impact(r.x, r.y, r.z, P.fx === 'metal' ? 'metal' : P.fx, P.chip, r.nx, r.ny, true); g.fx.holeDecal(r.x, r.y, P.fx, -r.nx, -r.ny, P.chip);
    if (b.w.frag) g.audio?.shard(P.snd, r.x, r.y, r.z, true); if (!b.w.frag || S.next() < 0.1) { if (!b.w.frag) g.audio?.impact(P.snd, r.x, r.y, r.z, true); g.noise(r.x, r.y, 9, 'impact', b.owner, b); }
    if (b.ricos > 2) b.E = 0;
  }
  hitActor(b, a, z) {
    const at = b.lag ? this.g.net.past(a, b.lag) : a, bx = b.x - at.x, by = b.y - at.y;
    (b.hitIds || (b.hitIds = new Set())).add(a.id); // una bala alcanza a cada cuerpo una sola vez
    const h = a.height, rel = a.zs ? clamp((z - a.zs[0]) / (h - a.zs[0]), 0, 1) * 0.62 + 0.38 : z / h; // sentado, por encima del asiento asoman tronco y cabeza
    // zona por altura y desplazamiento lateral respecto al eje del cuerpo
    const lk = rel > 0.86 ? 1 : rel > 0.5 ? 0.7 : 0, lat = ((bx - (a.leanX || 0) * lk) * Math.sin(a.aim) - (by - (a.leanY || 0) * lk) * Math.cos(a.aim));
    let part = rel > 0.86 ? 'head' : rel > 0.6 ? 'thorax' : rel > 0.45 ? 'stomach' : (lat > 0 ? 'legR' : 'legL');
    if ((part === 'thorax' || part === 'stomach') && Math.abs(lat) > 0.17) part = lat > 0 ? 'armR' : 'armL';
    if (a.k9) part = a.partAt(a.x + bx, a.y + by, S.next()); else if (a.lying) part = S.next() < 0.5 ? 'thorax' : S.next() < 0.5 ? 'stomach' : 'legL';
    if (b.w.soft) { const g = this.g, res = { pen: false, soft: 1, part }; if (a.god || a.ghost || (a.kit.shield && a.shieldOn && Math.abs(angDiff(Math.atan2(-b.dy, -b.dx), a.aim)) < 0.95)) return false; g.events.emit('hit', a, b.owner, res, b.dx, b.dy); if (g.gas && (!g.net || g.net.isHost)) { if (!a.remote && !a.isPlayer && a.onHit) a.onHit(res, b.owner); g.gas.bean(a, part, b); } return false; } // bola de goma: el golpe y nada más
    const E = b.E, dmgK = (a.isPlayer || a.human ? 0.85 : 1), dmgOf = (e) => b.w.dmg * Math.pow(clamp(e / b.w.E0, 0, 1.2), 0.75) * dmgK;
    // de perfil, el brazo está delante del costado: la bala que lo atraviesa sigue hacia el tronco con la energía que le queda
    const side = Math.abs(b.dx * Math.cos(a.aim) + b.dy * Math.sin(a.aim)) < 0.72;
    if ((part === 'armL' || part === 'armR') && side && !a.downed) {
      const r1 = a.takeHit(part, dmgOf(E) * 0.55, E * (b.w.plate || 1), b.dx, b.dy, b.owner);
      this.g.events.emit('hit', a, b.owner, r1, b.dx, b.dy);
      if (!r1 || !r1.pen || !a.alive) return false;
      const E2 = E - 380 - b.w.E0 * 0.12; if (E2 < 120) return false;
      const torso = rel > 0.6 ? 'thorax' : 'stomach';
      const r2 = a.takeHit(torso, dmgOf(E2), E2 * (b.w.plate || 1), b.dx, b.dy, b.owner);
      this.g.events.emit('hit', a, b.owner, r2, b.dx, b.dy);
      b.E = E2; if (!r2 || !r2.pen) return false;
      b.E -= 900; b.inSolid = 0; b.x += b.dx * a.r * 2.1; b.y += b.dy * a.r * 2.1; return b.E > 60;
    }
    const res = a.takeHit(part, dmgOf(E), E * (b.w.plate || 1), b.dx, b.dy, b.owner); // la munición perforante cuenta como más energía frente a placas y cascos
    this.g.events.emit('hit', a, b.owner, res, b.dx, b.dy);
    if (!res || !res.pen) return false;
    b.E -= 900; b.inSolid = 0; b.x += b.dx * a.r * 2.1; b.y += b.dy * a.r * 2.1;
    return b.E > 60;
  }
  // chasquido supersónico / zumbido y supresión para quien está cerca de la trayectoria
  crack(b, ax, ay, az, bx, by, bz, ex9) {
    const g = this.g, ex = bx - ax, ey = by - ay, L2 = ex * ex + ey * ey; if (L2 < 1e-6) return;
    const N = nearSeg(g, ax, ay, bx, by, 7); for (const a of ex9 ? N.concat([...ex9.keys()].filter((q) => !N.includes(q))) : N) { const X = a.x + ((ex9 && ex9.get(a)) || 0);
      if (!a.alive || a === b.owner || b.cracked.has(a.id) || aboard(b, a)) continue;
      const t = clamp(((X - ax) * ex + (a.y - ay) * ey) / L2, 0, 1), cx = ax + ex * t, cy = ay + ey * t, d = Math.hypot(X - cx, a.y - cy);
      if (t <= 0 || t >= 1) continue;
      if (d < 7) {
        b.cracked.add(a.id); a.supp = Math.min(1, a.supp + (d < 1.2 ? 0.6 : d < 3 ? 0.4 : d < 5 ? 0.2 : 0.08) * (b.owner && b.owner.team === a.team ? 0.25 : 1));
        if (a.ai && a.ai.friendly && b.owner && b.owner.team !== a.team) a.ai.firedOn(b.owner);
        if (a.isPlayer) g.audio?.crack(cx, cy, d, b.v > 360, b.owner ? b.owner.x : ax, b.owner ? b.owner.y : ay, b.w, b.v);
        a.onNearMiss && a.onNearMiss(b, d);
      }
    }
  }
}
