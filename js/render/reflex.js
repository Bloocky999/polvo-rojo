// Lo que hace un cuerpo al que acaban de dar, antes de quedarse quieto. La idea es la de los muñecos «con músculos» (Euphoria y similares): en vez de
// soltar los huesos, o de poner una animación grabada, el cuerpo sigue teniendo reflejos durante un rato y cada uno tira de él a la vez:
//   equilibrio: es un péndulo del revés. Con la velocidad del centro de masas se sabe dónde habría que pisar para pararlo (el punto de captura); si cae
//               fuera de los pies, da un paso hacia allí con el que va rezagado. Mientras aguanten las piernas y no se le acaben los pasos, se tambalea
//   brazos: se los lleva a la herida, los abre y bracea si pierde el equilibrio, busca la pared si la tiene al lado y los pone por delante al caer
//   tronco: se encoge si es en el vientre, gira si es en un brazo, y la cabeza se aparta del golpe contra el suelo
//   en el suelo: se retuerce, dobla las piernas y se agarra la herida, cada vez con menos fuerza
// Todo son fuerzas sobre los quince puntos del cuerpo (Ragdoll, en rig.js), que siguen pesando, chocando con el suelo y las paredes y tirando unos de
// otros: por eso no hay dos caídas iguales. Las piernas se apagan antes que los brazos, y un tiro en la cabeza lo apaga todo en el acto.
const C = Math.cos, S = Math.sin, H = Math.hypot, R = Math.random, cl = (v, a, b) => (v < a ? a : v > b ? b : v), rr = (a, b) => a + (b - a) * R(), ez = (t) => t * t * (3 - 2 * t);
const HEAD = 0, NECK = 1, PEL = 2, SHL = 3, SHR = 4, ELL = 5, HL = 7, HR = 8, HIL = 9, KNL = 11, KNR = 12, FL = 13;
const W = [0.08, 0.2, 0.25, 0.05, 0.05, 0.03, 0.03, 0.015, 0.015, 0.07, 0.07, 0.05, 0.05, 0.02, 0.02], UP = [HEAD, NECK, PEL, SHL, SHR, 9, 10], TOP = [HEAD, NECK, SHL, SHR], LIMB = [5, 6, 7, 8, 11, 12, 13, 14], ALL = Array.from({ length: 15 }, (_, i) => i);
// Cómo queda tendido un cuerpo sin fuerza. En grados desde la línea del costado hacia fuera: [muslo, pierna, rodilla en alto] y [brazo, antebrazo, codo en alto],
// de un lado y del otro. Cada postura vale también en espejo. up: boca arriba · dn: boca abajo · Se elige la más parecida a como venía cayendo
const LAY = {
  up: [[[9, 5, 0], [16, 22, 0], [34, 48, 0], [66, 96, 0]], [[34, -24, 0.12], [7, 5, 0], [58, 118, 0], [24, -38, 0.1]], [[18, 25, 0], [12, 8, 0], [112, 148, 0], [44, 58, 0]], [[14, -6, 0.42], [11, 15, 0], [78, 88, 0], [28, 18, 0]], [[5, -4, 0], [13, 9, 0], [92, 52, 0], [38, 66, 0]], [[27, 4, 0.08], [22, 34, 0], [30, 22, 0], [124, 172, 0]], [[30, -14, 0.2], [-8, -34, 0.1], [70, 112, 0], [40, 6, 0.08]]],
  dn: [[[58, -6, 0], [6, 9, 0], [104, 164, 0], [20, 27, 0]], [[8, 12, 0], [15, 20, 0], [138, 172, 0], [98, 156, 0]], [[11, 19, 0], [25, -4, 0], [24, 14, 0], [32, 44, 0]], [[36, 2, 0], [10, 15, 0], [118, 186, 0], [64, 8, 0]], [[7, 11, 0], [44, 10, 0], [26, -40, 0], [112, 150, 0]], [[13, 6, 0], [9, 14, 0], [146, 128, 0], [34, 20, 0]]],
};
const RAD = Math.PI / 180;
const ramp = (t, a, b) => (t <= a ? 1 : t >= b ? 0 : 1 - (t - a) / (b - a));
export class Reflex {
  // B: el cuerpo · o: cómo ha muerto { ang, part, E, bleed, boom, vx, vy, crouch }
  constructor(B, o) {
    this.B = B; this.t = 0; this.mode = 'up'; this.steps = 0; this.wy = 0; this.phase = R() * 6; this.d = [C(o.ang), S(o.ang)]; this.part = o.part || 'thorax'; this.feet = [0, 1].map((i) => { const p = B.P[FL + i]; return { x: p.x, y: p.y, z: p.r, sw: null, on: 1 }; }); this.lw = [1, 1]; this.bend = 0; this.hold = 1; this.life = 0; this.wallT = 0;
    const E = o.E || 0, part = this.part, r = R(), run = H(o.vx || 0, o.vy || 0), big = cl(E / 3000, 0, 1.4); let push = 0.45 + big * 0.95 + R() * 0.35, k;
    // hasta cuándo aguantan, en segundos: [empiezan a fallar, ya no pueden] las piernas, el tronco y los brazos; pasos que da como mucho; y lo que tarda en apagarse en el suelo
    if (o.soft) { k = { l: [0, 0.3], t: [0.2, 0.75], a: [0, 0.35], n: 0, life: 0 }; push = 0.1; this.hold = 0; }
    else if (o.boom || run > 4.2) { k = { l: [0, 0.05], t: [0.05, 0.5], a: [0.5, 1.4], n: 0, life: rr(0, 1.4) }; push = o.boom ? 1.6 + big * 2 : 0.4; this.toss(o.boom ? 1.2 + big * 2.2 : 0.8 + run * 0.18); }
    else if (part === 'head') { if (r < 0.8) { k = { l: [0, 0.06], t: [0, 0.16], a: [0, 0.05], n: 0, life: 0 }; push *= 0.55; } else { k = { l: [0.35, 0.7], t: [0.5, 0.9], a: [0.2, 0.6], n: 0, life: 0 }; this.stiff = 1; push *= 0.9; } this.hold = 0; } // de cada cinco, uno cae tieso como una tabla
    else if (o.bleed) { k = { l: [rr(0.4, 0.9), rr(1.2, 1.9)], t: [rr(1.1, 1.6), rr(2, 2.7)], a: [1.6, 3], n: 3, life: rr(1, 3) }; push = 0.18; this.bend = 0.2; }
    else if (part === 'stomach') { k = { l: [rr(0.35, 0.9), rr(1, 1.8)], t: [rr(1, 1.6), rr(1.9, 2.6)], a: [2.4, 4], n: 4, life: rr(2.5, 5.5) }; this.bend = rr(0.35, 0.6); push *= 0.85; }
    else if (part[0] === 'a') { k = { l: [rr(0.4, 1), rr(1, 1.9)], t: [rr(0.7, 1.3), rr(1.4, 2.2)], a: [1.6, 3.2], n: 5, life: rr(1.5, 4) }; this.wy = (R() < 0.5 ? -1 : 1) * rr(1.6, 3.6); }
    else if (part[0] === 'l') { k = { l: [rr(0.6, 1.1), rr(1.1, 1.9)], t: [rr(0.9, 1.4), rr(1.6, 2.4)], a: [2, 3.6], n: 3, life: rr(2, 5) }; const s = part === 'legR' ? 1 : 0; this.lame = s; this.lw[s] = 0.22; push *= 0.6; }
    else if (r < 0.2) { k = { l: [0.02, 0.22], t: [0.25, 0.6], a: [0.2, 0.7], n: 1, life: rr(0, 1.5) }; } // al corazón o a la columna: se le van las piernas
    else { const q = cl(1.15 - big * 0.45, 0.4, 1.2); k = { l: [rr(0.35, 1) * q, rr(1, 2) * q], t: [rr(0.7, 1.4) * q, rr(1.3, 2.3) * q], a: [rr(0.9, 1.8), rr(2, 3.4)], n: 2 + (R() * 5 | 0), life: rr(0.8, 4) }; this.wy = rr(-1.3, 1.3); this.bend = rr(0, 0.25); }
    if (o.crouch) { k.n = Math.min(k.n, 2); k.l[0] *= 0.6; k.l[1] *= 0.7; } this.k = k; this.low = o.crouch ? 0.6 : 1;
    // qué mano va a la herida: la más cercana; las dos si es en el vientre. Hay quien no llega a llevársela
    this.hand = part === 'stomach' ? 3 : part === 'armL' ? 2 : part === 'armR' ? 1 : R() < 0.5 ? 1 : 2; if (part === 'thorax' && R() < 0.3) this.hand = 3; if (R() < 0.12) this.hand = 0; this.tR = rr(0.1, 0.35);
    for (const i of TOP) this.kick(i, this.d[0] * push, this.d[1] * push); for (const i of [PEL, 9, 10]) this.kick(i, this.d[0] * push * 0.6, this.d[1] * push * 0.6); if (part === 'head') this.kick(HEAD, this.d[0] * 2.2, this.d[1] * 2.2);
    this.hz = this.low === 1 ? 0.94 : 0.58;
  }
  kick(i, vx, vy, vz = 0) { const p = this.B.P[i]; p.px -= vx / 120; p.py -= vy / 120; p.pz -= vz / 120; }
  // por los aires: sube y da vueltas
  toss(up) { this.mode = 'fall'; this.air = 1; this.fT = 0; const a = R() * 6.28; for (let i = 0; i < 15; i++) this.kick(i, rr(-0.5, 0.5), rr(-0.5, 0.5), up * rr(0.75, 1.25)); for (const i of TOP) this.kick(i, C(a) * 0.9, S(a) * 0.9, 0.4); this.wy = rr(-5, 5); }
  get str() { const t = this.t, k = this.k; return [ramp(t, ...k.l), ramp(t, ...k.t), ramp(t, ...k.a)]; }
  com() { const P = this.B.P; let x = 0, y = 0, z = 0, u = 0, v = 0; for (let i = 0; i < 15; i++) { const p = P[i], w = W[i]; x += p.x * w; y += p.y * w; z += p.z * w; u += (p.x - p.px) * w; v += (p.y - p.py) * w; } return [x, y, z, u * 120, v * 120]; }
  // lleva un punto hacia un sitio, sin meterle energía de más
  pull(i, x, y, z, k, soft = 0.85) { const p = this.B.P[i], a = (x - p.x) * k, b = (y - p.y) * k, c = (z - p.z) * k; p.x += a; p.y += b; p.z += c; p.px += a * soft; p.py += b * soft; p.pz += c * soft; }
  block(x, y) { const w = this.B.W; if (!w) return false; const i = w.idx(this.B.ox + x, this.B.oy + y); return i >= 0 && w.block[i] && w.top[i] > 0.7; }
  // dónde tiene la herida
  wound() { const P = this.B.P, n = this.front(), m = (a, b, t, o) => [P[a].x + (P[b].x - P[a].x) * t + n[0] * o, P[a].y + (P[b].y - P[a].y) * t + n[1] * o, P[a].z + (P[b].z - P[a].z) * t + n[2] * o], p = this.part; return p === 'stomach' ? m(PEL, NECK, 0.32, 0.13) : p === 'head' ? m(NECK, HEAD, 1, 0.1) : p === 'armL' ? m(SHL, ELL, 0.7, 0) : p === 'armR' ? m(SHR, ELL + 1, 0.7, 0) : p === 'legL' ? m(HIL, KNL, 0.45, 0.05) : p === 'legR' ? m(10, KNR, 0.45, 0.05) : m(PEL, NECK, 0.74, 0.13); }
  // ejes del tronco: hacia la cabeza, hacia el costado izquierdo y hacia delante
  axes() { const P = this.B.P, n = P[NECK], p = P[PEL], a = P[SHL], b = P[SHR], F = this.front(); let U = [n.x - p.x, n.y - p.y, n.z - p.z], l = H(...U) || 1; U = U.map((v) => v / l); let Z = [a.x - b.x, a.y - b.y, a.z - b.z]; const d = Z[0] * U[0] + Z[1] * U[1] + Z[2] * U[2]; Z = Z.map((v, i) => v - d * U[i]); l = H(...Z) || 1; return [U, Z.map((v) => v / l), F]; }
  // adónde irían codo y mano, o rodilla y pie, del lado s con esa postura
  limb(A, s, q, arm, flex = 0) {
    const P = this.B.P, [U, Z, F] = A, o = P[(arm ? SHL : HIL) + s], sg = s ? -1 : 1, l1 = arm ? 0.31 : 0.44, l2 = arm ? 0.29 : 0.44, dir = (a, up) => { const c = Math.sqrt(1 - up * up), i = -C(a * RAD) * c, j = sg * S(a * RAD) * c; return [0, 1, 2].map((k) => U[k] * i + Z[k] * j + F[k] * up); };
    const up = cl(q[2] + flex, 0, 0.94), a = dir(q[0], up), b = dir(q[1], arm ? 0 : -up * 0.92); const x = o.x + a[0] * l1, y = o.y + a[1] * l1, z = o.z + a[2] * l1; return [x, y, z, x + b[0] * l2, y + b[1] * l2, z + b[2] * l2];
  }
  where(L) { return L.map((i) => [this.B.P[i].x, this.B.P[i].y]); }
  // acción y reacción: lo que se han movido los puntos L desde o9 lo pagan los puntos T al revés, en sitio y en giro. Sin esto, el cuerpo se empujaría a sí
  // mismo y daría vueltas en el suelo
  react(o9, L, T) {
    const P = this.B.P, n = T.length; let X = 0, Y = 0, M = 0, cx = 0, cy = 0, I = 0; for (const i of T) { cx += P[i].x / n; cy += P[i].y / n; } L.forEach((i, j) => { const p = P[i], a = p.x - o9[j][0], b = p.y - o9[j][1]; X += a; Y += b; M += (p.x - cx) * b - (p.y - cy) * a; }); for (const i of T) I += (P[i].x - cx) ** 2 + (P[i].y - cy) ** 2 + 0.01; const w = cl(-M / I, -0.02, 0.02); X /= -n; Y /= -n;
    for (const i of T) { const p = P[i], a = X - (p.y - cy) * w, b = Y + (p.x - cx) * w; p.x += a; p.y += b; p.px += a * 0.9; p.py += b * 0.9; }
  }
  // la postura más cercana a la que lleva (con algo de azar), y con sus propios ángulos
  choose(side) {
    const P = this.B.P, A = this.axes(); let best = 1e9, pick = null; for (const p of LAY[side]) for (const m of [0, 1]) { const q = m ? [p[1], p[0], p[3], p[2]] : p; let c = R() * 0.5; for (let i = 0; i < 4; i++) { const arm = i > 1, s = i & 1, L = this.limb(A, s, q[i], arm), k = P[(arm ? ELL : KNL) + s], e = P[(arm ? HL : FL) + s]; c += (k.x - L[0]) ** 2 + (k.y - L[1]) ** 2 + ((e.x - L[3]) ** 2 + (e.y - L[4]) ** 2) * (arm ? 0.6 : 1); } if (c < best) { best = c; pick = q; } }
    this.side = side; this.pose = pick.map((q) => [q[0] + rr(-6, 6), q[1] + rr(-8, 8), q[2] * rr(0.7, 1.1)]);
  }
  // lleva las extremidades hacia esa postura, sin fuerza: como caen por su peso. kl, ka: cuánto a las piernas y a los brazos · fl: rodillas dobladas hacia delante
  ease9(kl, ka, fl = 0, skip = 0, bend = null) {
    const A = this.axes(), P = this.B.P, o9 = this.where(LIMB); for (let i = 0; i < 4; i++) { const arm = i > 1, s = i & 1, k = arm ? ka : kl; if (k < 0.001 || (arm && skip & (s + 1))) continue; let q = this.pose[i]; if (bend && !arm) q = [q[0] + bend[s] * 26, q[1] - bend[s] * 34, q[2]]; const L = this.limb(A, s, q, arm, arm ? 0 : fl), m = P[(arm ? ELL : KNL) + s], e = P[(arm ? HL : FL) + s]; this.pull((arm ? ELL : KNL) + s, L[0], L[1], Math.max(m.r, L[2]), k, 0.9); if (arm || !this.feet[s].on) this.pull((arm ? HL : FL) + s, L[3], L[4], Math.max(e.r, L[5]), k * 0.9, 0.9); }
    this.react(o9, LIMB, UP);
  }
  front() { const n = this.B.normal(), l = (this.B.sgn || 1) / (H(...n) || 1); return [n[0] * l, n[1] * l, n[2] * l]; }
  // ---------------------------------------------------------------- un instante (1/120 s)
  step(h) {
    this.t += h; const B = this.B, P = B.P, [sl, st, sa] = this.str; B.fa += this.wy * h; this.wy *= Math.exp(-h * 2.4); this.phase += h * 9; if (this.mode === 'up') this.stand(h, sl, st, sa); else if (this.mode === 'fall') this.fall(h, sl, st, sa); else this.lie(h); if (this.hold && (sa < 0.45 || (this.mode !== 'up' && this.fT > 0.12) || this.t > this.drop9)) { this.hold = 0; B.ev && B.ev('drop'); }
  }
  // cuánto manda la postura sobre el tronco. lean: hacia dónde se inclina (m por cada metro de altura)
  torso(k, lx, ly) { const B = this.B, P = B.P, pe = P[PEL], c = C(B.fa), s = S(B.fa), rp = B.restPelvis; for (const i of [HEAD, NECK, SHL, SHR, 9, 10]) { const r = B.rest[i], x = r[0] - rp[0], y = r[1] - rp[1], z = r[2] - rp[2], q = z > 0 ? z : 0, dn = 1 - 0.32 * Math.min(1, lx * lx + ly * ly); this.pull(i, pe.x + x * c - y * s + lx * q, pe.y + x * s + y * c + ly * q, pe.z + z * dn, k * (i > 8 ? 0.3 : 0.2)); } }
  arms(h, sa, e, dir, v) {
    if (sa < 0.03) return; const B = this.B, P = B.P, fx = C(B.fa), fy = S(B.fa), wd = this.t > this.tR && this.hand ? this.wound() : null; const off = cl(e * 5 + (H(v[0], v[1]) - 0.5) * 0.7, 0, 1);
    for (const s of [0, 1]) { const sg = s ? 1 : -1, m = B.mir * sg, sh = P[SHL + s], hd = HL + s; let k = 0.05 * sa;
      if (wd && this.hand & (s + 1) && !(off > 0.8 && this.hand !== 3)) { this.pull(hd, wd[0], wd[1], wd[2], 0.13 * sa); continue; }
      if (this.touch && this.touch.s === s) { this.pull(hd, this.touch.x, this.touch.y, 1.15 * (P[PEL].z / 0.95), 0.16 * sa); continue; }
      // braceo: los brazos se abren y dan vueltas, al contrario de hacia donde se va
      const a = this.phase + s * 2.1, ox = -fy * m, oy = fx * m; this.pull(hd, sh.x + ox * (0.12 + 0.22 * off) - dir[0] * 0.18 * off + fx * (0.18 + C(a) * 0.14 * off), sh.y + oy * (0.12 + 0.22 * off) - dir[1] * 0.18 * off + fy * (0.18 + C(a) * 0.14 * off), sh.z - 0.4 + 0.3 * off + S(a) * 0.16 * off, k + 0.05 * off * sa); }
  }
  // de pie: mantener el centro de masas sobre los pies, o llevar los pies debajo de él
  stand(h, sl, st, sa) {
    const B = this.B, P = B.P, [cx, cy, cz, vx, vy] = this.com(), F = this.feet, w0 = Math.sqrt(9.8 / Math.max(0.45, cz)), px = cx + vx / w0, py = cy + vy / w0, sw = F.find((f) => f.sw), A = sw ? (sw === F[0] ? F[1] : F[0]) : F[0], Z = sw ? A : F[1];
    // el punto del apoyo más cercano a donde debería estar el peso
    const ex = Z.x - A.x, ey = Z.y - A.y, l2 = ex * ex + ey * ey, u = l2 > 1e-6 ? cl(((px - A.x) * ex + (py - A.y) * ey) / l2, 0, 1) : 0, nx = A.x + ex * u, ny = A.y + ey * u, dx = px - nx, dy = py - ny, e = H(dx, dy), dir = e > 1e-4 ? [dx / e, dy / e] : [0, 0], m = Math.min(e, 0.1 * sl), kx = nx + dir[0] * m, ky = ny + dir[1] * m;
    const ax = cl(w0 * w0 * (cx - kx), -7, 7) - vx * 1.1 * sl, ay = cl(w0 * w0 * (cy - ky), -7, 7) - vy * 1.1 * sl; for (const i of UP) { const p = P[i]; p.px -= ax * h * h; p.py -= ay * h * h; }
    // las piernas aguantan el peso: menos si están tocadas o si el paso es largo
    const lift = sl * (sw ? 0.94 : 1) * (this.lame !== undefined && (!sw || sw !== F[this.lame]) ? 0.86 : 1), reach = H(cx - (A.x + Z.x) / 2, cy - (A.y + Z.y) / 2), zt = this.hz * (0.7 + 0.3 * lift) - reach * 0.16, pe = P[PEL], dz = (zt - pe.z) * Math.min(1, lift * 1.6) * 0.35; pe.z += dz; pe.pz += dz * 0.88;
    const fx = C(B.fa), fy = S(B.fa), bd = this.bend * Math.min(1, this.t * 4); this.torso(st, fx * bd + dir[0] * -0.12 * Math.min(1, e * 6) + this.d[0] * 0.1, fy * bd + dir[1] * -0.12 * Math.min(1, e * 6) + this.d[1] * 0.1);
    // rodillas hacia delante, y el pie que está en el aire
    for (const s of [0, 1]) { const f = F[s], ft = P[FL + s], hp = P[HIL + s]; if (f.sw) { const q = f.sw; q.t += h / q.T; const g = ez(Math.min(1, q.t)); f.x = q.x0 + (q.x1 - q.x0) * g; f.y = q.y0 + (q.y1 - q.y0) * g; f.z = 0.06 + S(Math.min(1, q.t) * 3.14) * q.up; if (q.t >= 1) { f.sw = null; f.z = 0; this.steps++; B.ev && B.ev('step', f.x, f.y); for (const i of UP) { const p = P[i]; p.px += (p.x - p.px) * 0.22; p.py += (p.y - p.py) * 0.22; } } } this.pull(KNL + s, (hp.x + ft.x) / 2 + fx * 0.09, (hp.y + ft.y) / 2 + fy * 0.09, (hp.z + ft.z) / 2, 0.12 * sl); }
    // ¿una pared al alcance, hacia donde va? Se apoya en ella
    if ((this.wallT -= h) <= 0) { this.wallT = 0.08; this.touch = null; const sp = H(vx, vy); if (sp > 0.25 || e > 0.08) { const q = sp > 0.25 ? [vx / sp, vy / sp] : dir; for (let r = 0.2; r < 0.75; r += 0.09) if (this.block(cx + q[0] * r, cy + q[1] * r)) { const sd = -q[0] * -fy * B.mir - q[1] * fx * B.mir > 0 ? 0 : 1; this.touch = { x: cx + q[0] * (r - 0.09), y: cy + q[1] * (r - 0.09), s: sd, r }; break; } } }
    this.arms(h, sa, Math.max(0, e - 0.06), dir, [vx, vy]);
    // ¿hay que dar un paso?
    if (!sw && e > 0.095 && this.steps < this.k.n && sl > 0.3 && !(this.touch && this.touch.r < 0.4)) {
      const p0 = (F[0].x - cx) * dir[0] + (F[0].y - cy) * dir[1], p1 = (F[1].x - cx) * dir[0] + (F[1].y - cy) * dir[1]; let s = Math.abs(p0 - p1) < 0.05 ? (R() < 0.5 ? 0 : 1) : p0 < p1 ? 0 : 1; if (this.lame !== undefined && R() < 0.75) s = this.lame; const T = rr(0.17, 0.25), f = F[s], o = F[1 - s], sg = (s ? 1 : -1) * B.mir; let x = px + vx * T * 0.45 + dir[0] * rr(0.02, 0.12) - fy * sg * 0.1, y = py + vy * T * 0.45 + dir[1] * rr(0.02, 0.12) + fx * sg * 0.1; const l = H(x - o.x, y - o.y) || 1; const L9 = 0.8 + 0.12 * Math.min(3, H(vx, vy)); if (l > L9) { x = o.x + (x - o.x) / l * L9; y = o.y + (y - o.y) / l * L9; } if (l < 0.17) { x += -fy * sg * 0.14; y += fx * sg * 0.14; } for (let q = 0; q < 6 && this.block(x, y); q++) { x += (f.x - x) * 0.3; y += (f.y - y) * 0.3; }
      f.sw = { x0: f.x, y0: f.y, x1: x, y1: y, t: 0, T, up: rr(0.05, 0.12) };
    }
    // se acabó: sin fuerza en las piernas, demasiado inclinado o sin más pasos que dar
    if (H(cx, cy) > 1.6) this.k.n = Math.min(this.k.n, this.steps); const lean = H(cx - nx, cy - ny); if (sl < 0.3 || lean > 0.46 + 0.1 * Math.min(4, H(vx, vy)) || (e > 0.3 && !sw && (this.steps >= this.k.n || sl <= 0.3)) || this.t > 6) this.drop(vx, vy, dir, e, sl);
  }
  drop(vx, vy, dir, e, sl) {
    this.mode = 'fall'; this.fT = 0; const v = H(vx, vy); this.dir = v > 0.35 ? [vx / v, vy / v] : e > 0.05 ? dir : [C(this.B.fa + rr(-0.8, 0.8)), S(this.B.fa + rr(-0.8, 0.8))]; for (const f of this.feet) f.sw = null;
    if (v < 0.75 && !this.stiff) { this.knees = rr(0.15, 0.55); const fx = C(this.B.fa), fy = S(this.B.fa); for (const s of [0, 1]) this.kick(KNL + s, fx * rr(0.5, 1), fy * rr(0.5, 1), -0.4); } // sin apenas inercia, se le doblan las rodillas y se queda un instante de rodillas
    this.st0 = this.str[1]; this.sl0 = sl; this.aimFall();
  }
  // hacia dónde se va decide si acaba boca arriba o boca abajo; si se va de lado, se vuelve un poco hacia uno de los dos
  aimFall() { const f = this.B.fa, D = this.dir, d = D[0] * C(f) + D[1] * S(f), dn = d > 0.25 || (d > -0.25 && R() < 0.55); this.choose(dn ? 'dn' : 'up'); this.fto = Math.atan2(D[1], D[0]) + (dn ? 0 : Math.PI); }
  // cayendo: las manos por delante, la cabeza a salvo y los pies que resbalan
  fall(h, sl, st, sa) {
    this.fT += h; const B = this.B, P = B.P, t = this.fT, ne = P[NECK], pe = P[PEL], hd = P[HEAD], v = [(ne.x - ne.px) * 120, (ne.y - ne.py) * 120], sp = H(v[0], v[1]); let D = this.dir || (this.dir = sp > 0.2 ? [v[0] / sp, v[1] / sp] : this.d); { const lx = ne.x - pe.x, ly = ne.y - pe.y, l = H(lx, ly); if (l > 0.16) D = this.dir = [lx / l, ly / l]; }
    if (!this.pose) this.aimFall(); { let q = this.fto - B.fa; q = Math.atan2(S(q), C(q)); B.fa += cl(q, -h * 2.6, h * 2.6); }
    // los pies aguantan en el sitio mientras el cuerpo vence por encima: se cae alrededor de ellos, no se encoge
    if (this.air || t > 0.75 || pe.z < 0.3) for (const f of this.feet) f.on = 0;
    const kn = this.knees ? ramp(t, this.knees, this.knees + 0.25) : 0, tr = this.stiff ? ramp(t, 0.35, 0.8) : Math.max(kn * Math.max(st, 0.6), st * 0.5 * ramp(t, 0.05, 0.6)); const fx = C(B.fa), fy = S(B.fa), bd = this.bend * 0.8; if (tr > 0.02) this.torso(tr, kn ? fx * bd : D[0] * 0.5 * t, kn ? fy * bd : D[1] * 0.5 * t);
    // las piernas siguen la línea del cuerpo. Al ceder, las rodillas salen hacia delante y luego se estiran
    { const low = cl((1.15 - ne.z) / 0.8, 0, 1), fl = this.stiff ? 0 : this.knees ? 0.8 * (kn > 0 ? Math.min(1, t * 5) : ramp(t, this.knees + 0.1, this.knees + 0.6)) : 0.35 * ramp(t, 0.1, 0.55); this.ease9(this.stiff ? 0.05 : 0.03 + 0.025 * low, 0.022 * low + (sa < 0.12 ? 0.012 : 0), fl, sa > 0.12 && !this.stiff ? 3 : 0); }
    if (this.knees && kn < 1 && !this.tip9) { this.tip9 = 1; const a = Math.atan2(fy, fx) + rr(-0.7, 0.7); this.dir = R() < 0.7 ? [C(a), S(a)] : this.d; this.aimFall(); for (const i of TOP) this.kick(i, this.dir[0] * rr(0.8, 1.4), this.dir[1] * rr(0.8, 1.4)); }
    if (this.stiff) for (const i of [HL, HR]) this.pull(i, pe.x + (P[i].x - pe.x) * 0.9, pe.y + (P[i].y - pe.y) * 0.9, pe.z, 0.05);
    // consciente: pone las manos donde va a dar, y mete la cabeza
    if (sa > 0.12 && !this.stiff) { const c = Math.max(0.05, 1 - ne.z / 1.5), wd = this.hand && this.part !== 'thorax' ? this.wound() : null; for (const s of [0, 1]) { const sg = (s ? 1 : -1) * B.mir; if (wd && this.hand & (s + 1) && (kn > 0 || R() < 0.5)) { this.pull(HL + s, wd[0], wd[1], wd[2], 0.1 * sa); continue; } if (kn > 0.5) continue; const x = ne.x + D[0] * 0.42 - D[1] * 0.24 * sg, y = ne.y + D[1] * 0.42 + D[0] * 0.24 * sg; this.pull(HL + s, x, y, Math.max(0.05, ne.z - 0.6), (0.05 + c * 0.1) * sa); } this.pull(HEAD, hd.x - D[0] * 0.07, hd.y - D[1] * 0.07, hd.z + 0.03, 0.07 * sa); }
    if ((ne.z < 0.34 && pe.z < 0.34 && t > 0.25) || (t > 1.7 && ne.z < 0.7)) { this.mode = 'down'; this.lT = 0; this.life = this.k.life; this.settle9(); for (const f of this.feet) f.on = 0; } else if (t > 3.5) { this.mode = 'down'; this.lT = 0; this.life = 0; this.settle9(); for (const f of this.feet) f.on = 0; }
  }
  // ya en el suelo: si ha quedado del otro lado, otra postura
  settle9() { const s = this.front()[2] > 0 ? 'up' : 'dn'; if (!this.pose || s !== this.side) this.choose(s); this.rA = rr(0.5, 1); this.leg = R() < 0.5 ? 0 : 1; this.om = rr(1.4, 2.6); this.roll = (R() < 0.5 ? -1 : 1) * rr(0.3, 1); }
  // en el suelo: mientras le queda algo se retuerce —encoge una pierna y la estira, se aprieta la herida, la cabeza va de un lado a otro—, y al irse
  // apagando cada miembro cae donde le toca por su peso
  lie(h) {
    this.lT += h; const o9 = this.where(ALL), t = this.lT, a = this.life > 0 ? ramp(t, this.life * 0.35, this.life) : 0, B = this.B, P = B.P, g = a * Math.min(1, t * 2), n = this.front()[2]; if (t < 0.5 && (n > 0 ? 'up' : 'dn') !== this.side && Math.abs(n) > 0.4) this.choose(n > 0 ? 'up' : 'dn');
    const fall = Math.min(1, t * 4), w = [0, 1].map((s) => g * this.rA * (0.5 - 0.5 * C(t * this.om * (s === this.leg ? 1 : 0.8) + (s === this.leg ? 0 : 1.2)))); this.ease9(0.026 * fall, (0.016 + 0.014 * (1 - a)) * fall, 0, g > 0.15 ? this.hand : 0, w);
    // el tronco se asienta plano y la cabeza se ladea
    if (t < 1.4) for (const i of [SHL, SHR, 9, 10]) this.pull(i, P[i].x, P[i].y, P[i].r + 0.01, 0.03 * fall); const nx = -(P[NECK].y - P[PEL].y), ny = P[NECK].x - P[PEL].x, q = S(t * this.om * 2) * g; { const e = (this.roll > 0 ? 0.16 : -0.16) + q * 0.16, ux = (P[NECK].x - P[PEL].x) * 0.42, uy = (P[NECK].y - P[PEL].y) * 0.42; this.pull(HEAD, P[NECK].x + ux + nx * e, P[NECK].y + uy + ny * e, P[HEAD].r, 0.03 * fall); }
    if (g > 0.15 && this.hand) { const wd = this.wound(); for (const s of [0, 1]) if (this.hand & (s + 1)) this.pull(HL + s, wd[0] + q * 0.03, wd[1], Math.max(0.06, wd[2] + 0.02), 0.05 * g); }
    this.react(o9, ALL, ALL); if (a <= 0 && t > 1.1 + this.life) this.out = 1;
  }
  // un pie plantado no se mueve: es de donde tira todo lo demás
  pin() { const P = this.B.P; for (const s of [0, 1]) { const f = this.feet[s]; if (!f.on) continue; const p = P[FL + s]; p.x = p.px = f.x; p.y = p.py = f.y; p.z = p.pz = f.sw ? f.z : p.r; } }
  // ¿ya puede quedarse quieto para siempre?
  get done() { return this.out === 1; }
  // cuánto está de pie (0 a 1), para el dibujo
  get tall() { return this.mode === 'up' ? 1 : 0; }
}
