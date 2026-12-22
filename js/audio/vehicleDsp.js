// Sonido continuo de un vehículo, sintetizado muestra a muestra a partir de ruido filtrado. No hay ondas puras ni
// grabaciones: cada explosión de cada cilindro es una ráfaga de ruido que excita el bloque, el escape y la chapa.
// La función no usa nada de fuera (se copia como texto al hilo de audio, y las pruebas la ejecutan en Node).
export function vehicleDSP(sr, K) {
  const rnd = () => Math.random() * 2 - 1, TP = Math.PI * 2, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  // filtro de estado variable: grave, banda y agudo a la vez, con frecuencia que se puede mover en cada bloque
  const svf = (f, q) => { const s = { lo: 0, bd: 0, hi: 0, f: 0, q: 1 / q, set(h, k) { s.f = 2 * Math.sin(Math.PI * cl(h, 20, sr * 0.16) / sr); if (k) s.q = 1 / k; return s; }, p(x) { s.lo += s.f * s.bd; s.hi = x - s.lo - s.q * s.bd; s.bd += s.f * s.hi; return s.bd; } }; return s.set(f); };
  const sz = K.size || 1, P = { rpm: 0, load: 0, v: 0, hum: 0, grit: 0, soft: 0, rough: 0, skid: 0, slip: 0, dmg: 0, on: 0, crank: 0, flat: 0, brake: 0, scrape: 0 }, T = Object.assign({}, P);
  const N = K.cyl || 4, fire = Array.from({ length: N }, (_, i) => 0.82 + 0.36 * ((i * 7 + 3) % N) / N); // cada cilindro suena un poco distinto
  let ph = 0, cyl = 0, e1 = 0, e2 = 0, e3 = 0, amp = 1, pk = 0, tq = 0, wob = 0, wt = 0, br = 0, lpn = 0, wheel = 0, thump = 0, rat = 0, link = 0, le = 0, sq = 0, sqt = 0, grn = 0, grq = 0, cr = 0, crp = 0, turbo = 0, dcx = 0, dcy = 0, jit = 1;
  const block = svf(95 / sz, 1.6), block2 = svf(210 / sz, 2.2), clat = svf(1700 / sz, 2.4), clat2 = svf(3100 / sz, 3.2), mech = svf(1100, 0.8), exh = svf(130 / sz, 1.3), exh2 = svf(420 / sz, 1.1), trans = svf(500, 9), trans2 = svf(900, 7), turb = svf(3000, 14), roll = svf(500, 0.7), roll2 = svf(1800, 0.7), gr = svf(2600, 1.4), sk1 = svf(780, 16), sk2 = svf(1130, 20), sk3 = svf(1640, 18), scrub = svf(900, 0.8), r1 = svf(640, 18), r2 = svf(1480, 24), r3 = svf(2650, 20), t1 = svf(330 / sz, 9), t2 = svf(870 / sz, 12), t3 = svf(1950 / sz, 14), bk = svf(2500, 24), scr = svf(1250, 5), scr2 = svf(2900, 7), cab = svf(70, 2);
  // tubo de escape: línea de retardo con pérdidas; su longitud da la resonancia
  const LEN = Math.max(64, Math.round(sr * (0.0095 * sz + 0.004))), pipe = new Float32Array(LEN); let pi = 0, plp = 0;
  const set = (q) => { for (const k in q) if (k in T) T[k] = q[k]; };
  function run(out) {
    const n = out.length, a = 1 - Math.exp(-n / (sr * 0.05)); for (const k in P) P[k] += (T[k] - P[k]) * a; const { rpm, load, v, on, dmg } = P, rk = rpm / 3000;
    // variación lenta: ningún motor gira perfectamente redondo
    wt -= n / sr; if (wt <= 0) { wt = 0.08 + Math.random() * 0.3; wob = rnd() * (0.012 + 0.03 * dmg + 0.035 * Math.max(0, 1 - rk * 2.2)); } const fps = Math.max(0, rpm * (1 + wob)) / 60 * N / 2, dec1 = Math.exp(-1 / (sr * (0.012 * sz))), dec2 = Math.exp(-1 / (sr * 0.0028)), dec3 = Math.exp(-1 / (sr * (0.006 + 0.008 / (1 + rk))));
    turbo += (cl(load * rk * 1.5, 0, 1.4) - turbo) * 0.02; mech.set(700 + rpm * 0.45); trans.set(160 + v * 46); trans2.set(310 + v * 88); turb.set(1800 + turbo * 3800); clat.set((1500 + load * 700) / sz); roll.set(180 + v * 26 + P.hum * 260); roll2.set(900 + v * 60); exh2.set((330 + rpm * 0.09 + load * 160) / sz); sqt -= n / sr; if (sqt <= 0) { sqt = 0.03 + Math.random() * 0.12; sq = 0.65 + Math.random() * 0.6; const b = 0.94 + Math.random() * 0.13; sk1.set(780 * b); sk2.set(1130 * b * (0.97 + Math.random() * 0.06)); sk3.set(1640 * b); }
    const wrate = v / 2.4, lrate = v / 0.152, crank = P.crank > 0.3 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const w = rnd(); let y = 0; lpn += (w - lpn) * 0.12; br = (br + 0.02 * w) / 1.02;
      if (on > 0.02 || rpm > 60) {
        ph += fps * jit / sr; if (ph >= 1) { ph -= 1; jit = 1 + rnd() * (0.035 + 0.12 / (1 + rk * 3)); cyl = (cyl + 1) % N; const miss = Math.random() < dmg * 0.45 ? 0.12 : 1; amp = fire[cyl] * (0.9 + Math.random() * 0.2) * miss; e1 = amp; e2 = amp * (K.diesel ? 1 : 0.4) * (0.75 + 0.5 * Math.random()); e3 = amp; pk = amp; }
        e1 *= dec1; e2 *= dec2; e3 *= dec3; const L = 0.35 + 0.65 * load, press = e1 * (0.55 + 0.45 * lpn * 4) - pk * 0.1; pk *= 0.9992;
        const b1 = block.p(press * 0.9 + w * e1 * 0.5), b2 = block2.p(w * e1 + press * 0.4), c1 = clat.p(w * e2), c2 = clat2.p(w * e2 * 0.8), m = mech.p(w) * (0.25 + 0.75 * e3) * (0.06 + 0.12 * rk);
        // escape: pulsos por el tubo, con rebote
        const px = e1 * (0.9 + 1.1 * lpn * 3) * L, back = pipe[pi]; plp += (back - plp) * 0.34; pipe[pi] = px + plp * -0.55; if (++pi >= LEN) pi = 0; const ex = exh.p(back + w * e1 * 0.25 * L) * 1.1 + exh2.p(back * 0.7 + w * e3 * 0.35 * L) * 0.55;
        y += on * ((b1 * 0.95 + b2 * 0.45) * (0.5 + 0.5 * L) + (c1 * 0.5 + c2 * 0.22) * (0.55 + 0.45 * L) * (1.15 - 0.4 * cl(rk, 0, 1)) + m + ex * (K.exhaust || 1) * 0.85); if (K.turbo) y += turb.p(w) * turbo * turbo * 0.05 * on; }
      if (crank) { crp += (8.5 - 2 * Math.random()) / sr; if (crp >= 1) { crp -= 1; cr = 1; } cr *= 1 - 5 / sr; y += clat.p(w * (0.3 + 0.7 * cr)) * 0.22 + block.p(w * cr) * 0.5 + trans2.p(w) * 0.08; }
      // transmisión: engranajes bajo carga
      tq += (load * (0.2 + v * 0.03) - tq) * 0.0004; if (v > 0.3) { y += (trans.p(w) * 0.045 + trans2.p(w) * 0.028) * cl(v * 0.12, 0, 1.4) * (0.35 + tq * 1.4 + dmg * 0.6);
        // rodadura: banda ancha según el suelo, y granos sueltos que saltan contra los bajos
        const rv = cl(v / 14, 0, 2.2), rl = Math.pow(rv, 1.25); roll.p(w * 0.5 + br * 2.4); y += (roll.lo * (0.16 + 0.42 * P.hum) + roll2.p(w) * (0.008 + 0.05 * P.soft + 0.012 * P.hum)) * rl; if (Math.random() < P.grit * v * 26 / sr) grq = 0.3 + Math.random() * 0.9; grn += (grq - grn) * 0.5; grq *= 0.965; y += gr.p(w * grn) * 0.34 * cl(rv, 0, 1.2);
        wheel += wrate / sr; if (wheel >= 1) { wheel -= 1; if (P.flat > 0.05) thump = P.flat; } if (thump > 0.001) { thump *= 1 - 26 / sr; y += block2.p(w * thump) * 0.9 + br * thump * 1.6; }
        // chapa, herramientas y puertas que vibran con los baches
        if (Math.random() < (P.rough * v * 2.6 * (K.rattle || 0.4) + dmg * 1.5) / sr * 3) rat = 0.25 + Math.random() * 0.75; if (rat > 0.001) { rat *= 1 - 95 / sr; const x = w * rat; y += (r1.p(x) * 0.12 + r2.p(x) * 0.09 + r3.p(x) * 0.06); if (rat > 0.4) y += br * rat * 1.2; }
        if (K.tracks) { link += lrate * (0.94 + 0.12 * Math.random()) / sr; if (link >= 1) { link -= 1; le = 0.5 + Math.random() * 0.7; } le *= 1 - 60 / sr; const x = w * le; y += (t1.p(x) * 0.34 + t2.p(x) * 0.26 + t3.p(x) * 0.16) * cl(0.35 + v * 0.09, 0, 1.3) + sk3.p(w) * 0.02 * sq * cl(v * 0.2, 0, 1); } }
      // derrape: chirrido de goma en duro, arrastre sordo en blando
      const s = Math.max(P.skid, P.slip * 0.8); if (s > 0.02) { const hard = P.hum; y += (sk1.p(w) * 0.16 + sk2.p(w) * 0.12 + sk3.p(w) * 0.05) * s * hard * sq * (0.7 + 0.3 * lpn * 6) + scrub.p(w) * s * (0.16 + 0.3 * (1 - hard)); }
      if (P.brake > 0.05 && v > 0.4) y += bk.p(w) * 0.05 * P.brake * sq * cl(1.6 - v * 0.14, 0, 1) + scrub.p(w) * 0.03 * P.brake; if (P.scrape > 0.02) y += (scr.p(w * (0.6 + 0.4 * Math.abs(lpn * 5))) * 0.3 + scr2.p(w) * 0.16) * P.scrape * sq;
      dcy = y - dcx + 0.995 * dcy; dcx = y; out[i] = Math.tanh(dcy * 0.9); }
  }
  return { set, run };
}
