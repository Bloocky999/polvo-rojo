// Mínimo para comprobar cosas y llevar la cuenta
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
export function informe(titulo) {
  const R = { titulo, ok: 0, mal: 0, t0: performance.now() }; console.log('\n■ ' + titulo);
  R.si = (cond, texto, detalle = '') => { cond ? R.ok++ : R.mal++; console.log(`  ${cond ? '✓' : '✗ FALLA'} ${texto}${detalle !== '' ? ' · ' + detalle : ''}`); return !!cond; };
  R.igual = (a, b, texto) => R.si(JSON.stringify(a) === JSON.stringify(b), texto, JSON.stringify(a) === JSON.stringify(b) ? '' : `esperado ${JSON.stringify(b)}, sale ${JSON.stringify(a)}`.slice(0, 400));
  R.nota = (t) => console.log('    ' + t);
  R.fin = () => { console.log(`  ${R.mal ? 'CON FALLOS' : 'bien'}: ${R.ok} de ${R.ok + R.mal} · ${((performance.now() - R.t0) / 1000).toFixed(1)} s`); return R; };
  return R;
}
// archivo de un paquete de npm, esté o no entre los que el paquete declara como públicos (también con NODE_PATH)
export function busca(ruta) {
  const [paq, ...resto] = ruta.split('/'); let d; try { d = dirname(createRequire(import.meta.url).resolve(paq)); } catch (e) { throw new Error(`Falta «${paq}»: ejecuta npm install`); }
  while (!(existsSync(join(d, 'package.json')) && JSON.parse(readFileSync(join(d, 'package.json'))).name === paq)) { const s = dirname(d); if (s === d) throw new Error('No encuentro ' + ruta); d = s; }
  return resto.length ? join(d, ...resto) : createRequire(import.meta.url).resolve(paq);
}
