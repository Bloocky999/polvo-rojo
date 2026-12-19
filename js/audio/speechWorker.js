// Hilo aparte para sintetizar voces sin parar el juego (la síntesis de una frase cuesta 5-40 ms).
import { synth, radioize, speaker, LINES } from './speech.js';
self.onmessage = (e) => {
  const { id, lang, sit, v, spk, radio } = e.data; const L = LINES[lang][sit], mode = L[0];
  let a = synth(lang, L[v + 1], mode === 'r' ? 'n' : mode, speaker(lang, spk), v + 1 + spk * 31); if (radio) a = radioize(a, v * 7 + spk);
  self.postMessage({ id, a }, [a.buffer]);
};
