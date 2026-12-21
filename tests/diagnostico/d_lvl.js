// nivel de cada sonido del banco (RMS en ventana de 50 ms, dBFS) y nivel efectivo con la ganancia de juego
module.exports = async (pg) => {
  const r = await pg.evaluate(() => { const A = window.__game.audio, out = {};
    for (const [k, arr] of A.buf) { if (/^ir_|^amb|^voice|^speech|^wind/.test(k)) continue; let pk = 0, best = 0; const b = arr[0], d = b.getChannelData(0), w = Math.round(b.sampleRate * 0.05);
      for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
      for (let s = 0; s + w <= d.length; s += w >> 1) { let e = 0; for (let i = s; i < s + w; i++) e += d[i] * d[i]; best = Math.max(best, Math.sqrt(e / w)); }
      out[k] = [+(20 * Math.log10(pk + 1e-9)).toFixed(1), +(20 * Math.log10(best + 1e-9)).toFixed(1)]; }
    return out; });
  const keys = Object.keys(r).filter((k) => /^step_|^gear|^gun_akm|^gun_m4|^gund_akm|^casing|^crack|^whiz|^imp_|^ric|bandage|mag_|_out$|_in$|bolt|^door|^expl/.test(k));
  for (const k of keys) console.log(k.padEnd(16), 'pico', r[k][0], 'dB · máx 50 ms', r[k][1], 'dB');
};
