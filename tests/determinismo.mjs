// La simulación corre sin dibujo y, con la misma semilla y las mismas órdenes, da el mismo resultado.
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { informe } from './comprobar.mjs';
import { partida, pasos, huella, guion, NIGHT } from './headless.mjs';
const CASOS = [{ seed: 4242 }, { map: 'bravo', seed: 1, diff: 'elite' }, { seed: 77, role: 'gren', env: NIGHT, diff: 'recluta' }];
const corre = (o, n = 2400, toca) => { const g = partida(o); toca && toca(g); const H = []; for (let i = 0; i < n; i += 600) { pasos(g, 600, (k) => guion(i + k, g)); H.push(huella(g)); } H.g = g; return H; };
if (process.argv[2] === 'hijo') { console.log(JSON.stringify(CASOS.map((c) => [...corre(c)]))); process.exit(0); }
export default function () {
  const R = informe('Simulación sin dibujo y repetible'), js = fileURLToPath(new URL('../js/', import.meta.url));
  // nada de sim/, world/ o net/state.js puede nombrar PIXI, el DOM o render/
  { const mal = []; for (const d of ['sim', 'world']) for (const f of readdirSync(js + d)) { const s = readFileSync(js + d + '/' + f, 'utf8').replace(/\/\/.*$/gm, ''); if (/\bPIXI\b|\bdocument\.|\bwindow\.|from '[^']*(render|ui)\//.test(s) || /\.view0|\.rig\.(?!add|weight|items|w\b|h\b)/.test(s)) mal.push(d + '/' + f); if (/Math\.random|\bR\.next\(|setTimeout/.test(s) && d === 'sim') { const L = s.split('\n').filter((l) => /Math\.random|setTimeout/.test(l)); if (L.length) mal.push(d + '/' + f + ': ' + L[0].trim().slice(0, 80)); } } R.igual(mal, [], 'sim/ y world/ no usan PIXI, DOM, cámara, reloj ni azar sin semilla'); }
  R.igual(typeof globalThis.window, 'undefined', 'no hay navegador en esta prueba');
  const A = CASOS.map((c) => corre(c)); A.forEach((h, i) => { const g = h.g; R.si(g.actors.every((a) => !a.view && !a.rig) && g.ai.length > 10, `partida ${i + 1}: 40 s con ${g.actors.length} personajes sin un solo sprite`, `${g.actors.filter((a) => a.lastShot > 0).length} han disparado, ${g.actors.filter((a) => !a.alive).length} bajas`); });
  R.igual(CASOS.map((c) => [...corre(c)]), A.map((h) => [...h]), 'repetidas en este proceso: idénticas paso a paso');
  R.igual(JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url), 'hijo'], { maxBuffer: 1e7 }).toString()), A.map((h) => [...h]), 'y en otro proceso');
  R.si(corre({ seed: 4243 }, 600)[0] !== A[0][0], 'con otra semilla sale otra cosa');
  R.igual([...corre(CASOS[1], 2400, (g) => Object.defineProperty(g, 'index', { get: () => null, set() {} }))], [...A[1]], 'los índices espaciales no cambian el resultado (72 personajes, con y sin ellos)');
  return R.fin();
}
