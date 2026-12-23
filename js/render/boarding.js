// Subir y bajar de un vehículo, visto desde arriba. Según por dónde se entre (puerta, puerta blindada, portón, costado de la caja, compuerta de un
// blindado o su techo) el cuerpo mira, se agacha, se estira y se agarra de una forma distinta; con prisa sale encogido y sin miramientos, y malherido
// baja de espaldas, agarrado con lo que puede. El camino y los tiempos los pone sim/vehicles.js (trans); aquí solo se dice cómo se ve.
//   face: hacia dónde mira el tronco · C: agachado 0–1 · lean: cuánto se echa hacia delante (cm) · L, R: puntos del mundo donde agarra cada mano, con su
//   fuerza wl, wr · step: zancada larga (0–1) · lift: altura
const ss = (a, b, t) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a || 1e-6))); return q * q * (3 - 2 * q); }, win = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t)), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), turn = (a, b, t) => a + wrap(b - a) * t;
export function boarding(a, v, Q) {
  const T = a.trans; if (!T || T.d === 0) return null; const D = v.def, A = D.access[T.k], t = Math.max(0, Math.min(1, T.t)), on = T.d > 0, k = T.how, S = D.seats[on ? T.s : T.seat0], h = Q ? Q.h : v.h, W = (p) => (Q ? Q.at(p[0], p[1]) : v.toWorld(p[0], p[1]));
  const O = on ? A.out : T.out || A.out, I = A.via, l = Math.hypot(I[0] - A.out[0], I[1] - A.out[1]) || 1, u = [(I[0] - A.out[0]) / l, (I[1] - A.out[1]) / l], r = [-u[1], u[0]], inn = h + Math.atan2(u[1], u[0]), seat = h + S.dir, rush = !!(T.f & 1), hurt = !!(T.f & 2), E = [I[0] - u[0] * l * 0.45, I[1] - u[1] * l * 0.45], edge = (s, d = 0) => [E[0] + r[0] * s + u[0] * d, E[1] + r[1] * s + u[1] * d];
  const o = { k, on, face: inn, C: 0, lean: 0, L: null, R: null, wl: 0, wr: 0, step: 0, lift: T.z || 0, wound: hurt && a.lastHit && /thorax|stomach|arm/.test(a.lastHit.part) ? a.lastHit.part : '' };
  const grab = (L, wl, R, wr) => { if (L) { o.L = W(L); o.wl = wl; } if (R) { o.R = W(R); o.wr = wr; } };
  if (k === 'door' || k === 'heavy') {
    const H = D.doors[A.door], ang = H.dir + H.swing * v.doors[A.door].ang * H.max, tip = [H.hinge[0] + Math.cos(ang) * H.len * 0.86, H.hinge[1] + Math.sin(ang) * H.len * 0.86], post = [H.hinge[0] - 0.06, H.hinge[1]], back = edge((r[0] * (H.hinge[0] - O[0]) + r[1] * (H.hinge[1] - O[1]) > 0 ? -1 : 1) * 0.3, 0.1), right = r[0] * (H.hinge[0] - O[0]) + r[1] * (H.hinge[1] - O[1]) > 0;
    if (on) { // abre tirando, mete la pierna, se agacha bajo el marco y se deja caer en el asiento girando hacia delante
      o.face = turn(inn, seat, ss(0.44, 0.86, t)); o.C = ss(0.36, 0.52, t); o.lean = 10 * win(t, 0.36, 0.52, 0.8, 1) - (k === 'heavy' ? 11 : 3) * win(t, 0.12, 0.22, 0.3, 0.38); o.step = ss(0.38, 0.68, t);
      const F = mix(tip, post, ss(0.36, 0.48, t)), wf = win(t, 0.06, 0.15, 0.78, 0.92), wb = k === 'heavy' ? win(t, 0.06, 0.15, 0.32, 0.4) : 0, B = wb > 0.01 && t < 0.4 ? tip : back, wB = t < 0.4 ? wb : win(t, 0.42, 0.54, 0.76, 0.9); if (right) grab(B, wB, F, wf); else grab(F, wf, B, wB);
    } else { // empuja la puerta (la blindada, con el hombro), saca una pierna, se impulsa en el marco y se incorpora
      const out = inn + Math.PI; o.face = turn(seat, out, ss(0.06, hurt ? 0.6 : 0.42, t)); o.C = rush ? 1 : 1 - ss(0.68, 0.94, t); o.lean = (k === 'heavy' ? 14 : 5) * win(t, 0.02, 0.1, 0.17, 0.28) + 9 * win(t, 0.28, 0.42, 0.62, 0.8); o.step = ss(0.2, 0.56, t);
      const F = mix(tip, post, ss(0.24, 0.36, t)), wf = win(t, 0, 0.07, 0.62, 0.76), wB = hurt ? win(t, 0.2, 0.34, 0.72, 0.86) : win(t, 0.24, 0.36, 0.52, 0.64); if (right) grab(F, wf, back, wB); else grab(back, wB, F, wf); // de cara a la calle, las manos se cambian de lado
    }
  } else if (k === 'rear') { // compuerta de un blindado: agachado, con una mano en cada jamba
    const dr = D.doors[A.door], s = r[0] * (dr.hinge[0] - O[0]) + r[1] * (dr.hinge[1] - O[1]) > 0 ? 1 : -1;
    if (on) { o.face = turn(inn, seat, ss(0.78, 1, t)); o.C = ss(0.26, 0.38, t); o.lean = 15 * win(t, 0.3, 0.44, 0.66, 0.9); o.step = ss(0.38, 0.66, t); const w = win(t, 0.22, 0.34, 0.5, 0.64); grab(edge(-0.36), w, edge(0.36), w); }
    else { const out = inn + Math.PI; o.face = turn(seat, out, ss(0, 0.2, t)); o.C = rush ? 1 : 1 - ss(0.76, 0.96, t); o.lean = 13 * win(t, 0.06, 0.2, 0.6, 0.84); o.step = ss(0.4, 0.72, t); const w = win(t, 0.12, 0.26, 0.46, 0.6), p = win(t, 0, 0.06, 0.14, 0.22); grab(edge(0.36), Math.max(w, s > 0 ? p : 0), edge(-0.36), Math.max(w, s < 0 ? p : 0)); }
  } else { // portón, costado y techo: se trepa a pulso y se baja de un salto, o de espaldas y despacio si va herido o está alto
    const gap = k === 'gate' ? 0.4 : 0.3, back = hurt || (!rush && a.id % 3 === 0 && (S.z > 0.9 || k === 'roof')), rim = (s) => [S.x + r[0] * s * 0.3, S.y + r[1] * s * 0.3];
    if (on) {
      o.face = turn(inn, seat, ss(0.74, 0.97, t)); o.C = 0.2 + 0.8 * win(t, 0.24, 0.32, 0.36, 0.44) + 0.9 * ss(0.5, 0.64, t); o.lean = 17 * win(t, 0.26, 0.38, 0.56, 0.74); o.step = Math.min(1, ss(0.42, 0.72, t));
      const w = win(t, 0.18, 0.3, 0.62, 0.74); if (k === 'roof' && t > 0.7) { const q = win(t, 0.72, 0.8, 0.95, 1); grab(rim(-1), q, rim(1), q); o.C = 0; o.lean = 3; } else grab(edge(-gap), w, edge(gap), w);
    } else if (back) { o.face = turn(seat, inn, ss(0.16, 0.34, t)); o.C = 1 - 0.8 * ss(0.72, 0.9, t); o.lean = 13 * win(t, 0.16, 0.34, 0.66, 0.86); o.step = 0.5 * ss(0.3, 0.8, t); const w = win(t, 0.12, 0.26, 0.76, 0.9); grab(edge(-gap), w, edge(gap), w); }
    else { // de cara: se agacha al borde, apoya una mano, salta y absorbe la caída con las piernas
      const out = inn + Math.PI, air = win(t, 0.46, 0.56, 0.74, 0.84); o.face = turn(seat, out, ss(k === 'roof' ? 0.18 : 0, k === 'roof' ? 0.38 : 0.24, t)); o.C = Math.max(1 - ss(0.42, 0.54, t), win(t, 0.78, 0.86, rush ? 2 : 0.9, rush ? 3 : 1)); o.lean = 9 * win(t, 0.16, 0.3, 0.44, 0.56) + 6 * win(t, 0.8, 0.87, 0.92, 1); o.step = ss(0.4, 0.8, t); o.air = air;
      const w = win(t, 0.1, 0.24, 0.5, 0.6); grab(a.id % 2 ? edge(gap) : null, w, a.id % 2 ? null : edge(-gap), w);
    }
    if (!on && k === 'roof' && t < 0.2) { const q = win(t, 0, 0.05, 0.13, 0.2); o.face = seat; o.C = 0; o.lean = 0; grab(rim(-1), q, rim(1), q); } // primero asoma por la escotilla, apoyado en el borde
  }
  return o;
}
