// nivel a la salida (tras compresor y maestro) de cada sonido, por separado, sin ambiente
module.exports = async (pg) => {
  await pg.waitForTimeout(1500);
  const res = await pg.evaluate(async () => { const A = window.__game.audio, C = A.ctx, a = window.__game.player.a; await C.resume();
    A.ambBus.gain.value = 0; A.emit = []; if (A.windG) A.windG.gain.value = 0; for (const k in A.timers) A.timers[k] = 1e9;
    const an = C.createAnalyser(); an.fftSize = 32768; A.master.connect(an); const buf = new Float32Array(an.fftSize);
    const meas = async (fn) => { await new Promise((r) => setTimeout(r, 600)); fn(); await new Promise((r) => setTimeout(r, 560)); an.getFloatTimeDomainData(buf); const w = Math.round(C.sampleRate * 0.05); let best = 0; for (let s0 = 0; s0 + w <= buf.length; s0 += w >> 2) { let e = 0; for (let i = s0; i < s0 + w; i++) e += buf[i] * buf[i]; best = Math.max(best, Math.sqrt(e / w)); } return +(20 * Math.log10(best + 1e-9)).toFixed(1); };
    const x = a.x, y = a.y, out = {};
    out['disparo propio M4'] = await meas(() => A.gunshot('m4', x, y, 1.4, true));
    out['disparo AKM a 15 m'] = await meas(() => A.gunshot('akm', x - 15, y, 1.4, false));
    out['disparo AKM a 60 m'] = await meas(() => A.gunshot('akm', x - 60, y, 1.4, false));
    for (let k = 0; k < 3; k++) out['paso propio arena andando ' + k] = await meas(() => A.step('sand', x, y, 0.62, true, false));
    out['paso propio arena andando'] = await meas(() => A.step('sand', x, y, 0.62, true, false));
    out['paso propio asfalto corriendo'] = await meas(() => A.step('asphalt', x, y, 1, true, true));
    out['paso propio baldosa andando'] = await meas(() => A.step('tile', x, y, 0.62, true, false));
    out['paso enemigo asfalto a 5 m'] = await meas(() => A.step('asphalt', x - 5, y, 0.62, false, false));
    out['paso enemigo arena a 12 m'] = await meas(() => A.step('sand', x - 12, y, 0.62, false, false));
    out['recarga (sacar cargador)'] = await meas(() => A.foley('m4_out', x, y, 1));
    out['casquillo en asfalto'] = await meas(() => A.casing(x, y, 3, false));
    return out; });
  for (const k in res) console.log(k.padEnd(30), res[k], 'dB');
};
