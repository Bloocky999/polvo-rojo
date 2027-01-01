// Hilo que genera los trozos del territorio y, en otros ejemplares, corta la ropa de la gente ({ piece, k, key }) y hace los sonidos del banco ({ sound, sr }). Para el territorio recibe { seed, size, diff } una vez y luego { key }; devuelve el trozo listo.
import { Territory, genChunk, transferables } from '../world/territory.js';
import { Karzhan } from '../world/karzhan.js';
import { cut } from '../render/tailor.js';
import { makeSound } from '../audio/bank.js';
let T = null, diff = 'veterano';
onmessage = (e) => { const m = e.data; if (m.sound) { const L = makeSound(m.sr, m.sound); postMessage({ key: m.sound, L }, L.flat().map((a) => a.buffer)); return; } if (m.piece) { const r = cut(m.k, m.piece, m.key); r.key = m.key; postMessage(r, [r.p.buffer]); return; } if (m.seed !== undefined) { T = m.kz ? new Karzhan() : new Territory(m.seed, m.size); diff = m.diff; return; } const t = performance.now(), p = genChunk(T, m.key, diff); p.ms = performance.now() - t; postMessage(p, transferables(p)); };
