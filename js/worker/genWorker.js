// Hilo que genera los trozos del territorio. Recibe { seed, size, diff } una vez y luego { key }; devuelve el trozo listo.
import { Territory, genChunk, transferables } from '../world/territory.js';
import { Karzhan } from '../world/karzhan.js';
let T = null, diff = 'veterano';
onmessage = (e) => { const m = e.data; if (m.seed !== undefined) { T = m.kz ? new Karzhan() : new Territory(m.seed, m.size); diff = m.diff; return; } const t = performance.now(), p = genChunk(T, m.key, diff); p.ms = performance.now() - t; postMessage(p, transferables(p)); };
