// npm test → todo · node tests/run.mjs sim|web|coop → una parte. Sale con 1 si algo falla.
import { existsSync } from 'node:fs';
import v8 from 'node:v8';
import vm from 'node:vm';
v8.setFlagsFromString('--expose_gc'); const limpia = vm.runInNewContext('gc'); // cada mundo son decenas de MB fuera del montón: hay que pedir que se suelten
const PARTES = { sim: ['mundo', 'disparo', 'rescate', 'noche', 'balistica', 'medicina', 'botin', 'municion', 'entrada', 'red', 'ia', 'milicia', 'civiles', 'maletero', 'sonido', 'territorio', 'enlace', 'guerra', 'frente', 'operaciones', 'enlaceguerra', 'campana', 'obras', 'vehiculos', 'bmp', 'ordenes', 'antitanque', 'fuegos', 'aliados', 'mando', 'reloj', 'enlaceveh', 'zeus', 'puertas', 'ciegas', 'tripodes', 'caidos', 'convoy', 'lejos', 'karzhan', 'capital', 'aprende', 'equipokz', 'sanitarios', 'sonidoveh', 'determinismo'], web: ['web', 'webui', 'webterr', 'webveh', 'webguerra', 'webcampana'], coop: ['coopui', 'coop', 'coop3', 'coopterr', 'coopveh', 'coopfuegos', 'coopaliados', 'coopzeus', 'coopciviles', 'coopmaletero', 'coopguerra', 'coopcampana', 'coopkarzhan'], navegador: ['webterr', 'webveh'], dos: ['coopterr', 'coopveh'] };
const pide = process.argv.slice(2), lista = pide.length ? pide.flatMap((p) => PARTES[p] || [p]) : Object.values(PARTES).flat(); let mal = 0, ok = 0;
for (const n of lista) { const f = new URL(`./${n}.mjs`, import.meta.url); if (!existsSync(f)) { console.error('No existe la prueba ' + n); mal++; continue; } try { limpia(); const R = await (await import(f)).default(); mal += R.mal; ok += R.ok; } catch (e) { console.error('  ✗ la prueba «' + n + '» se ha interrumpido:', e.stack); mal++; } }
console.log(`\n${mal ? '✗ ' + mal + ' comprobaciones fallan' : '✓ todo bien'} · ${ok} correctas`); process.exit(mal ? 1 : 0);
