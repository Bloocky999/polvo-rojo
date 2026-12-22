// npm test → todo · node tests/run.mjs sim|web|coop → una parte. Sale con 1 si algo falla.
import { existsSync } from 'node:fs';
const PARTES = { sim: ['mundo', 'balistica', 'medicina', 'botin', 'red', 'ia', 'sonido', 'territorio', 'enlace', 'vehiculos', 'enlaceveh', 'sonidoveh', 'determinismo'], web: ['web', 'webterr', 'webveh'], coop: ['coop', 'coop3', 'coopterr', 'coopveh'], navegador: ['webterr', 'webveh'], dos: ['coopterr', 'coopveh'] };
const pide = process.argv.slice(2), lista = pide.length ? pide.flatMap((p) => PARTES[p] || [p]) : Object.values(PARTES).flat(); let mal = 0, ok = 0;
for (const n of lista) { const f = new URL(`./${n}.mjs`, import.meta.url); if (!existsSync(f)) { console.error('No existe la prueba ' + n); mal++; continue; } try { const R = await (await import(f)).default(); mal += R.mal; ok += R.ok; } catch (e) { console.error('  ✗ la prueba «' + n + '» se ha interrumpido:', e.stack); mal++; } }
console.log(`\n${mal ? '✗ ' + mal + ' comprobaciones fallan' : '✓ todo bien'} · ${ok} correctas`); process.exit(mal ? 1 : 0);
