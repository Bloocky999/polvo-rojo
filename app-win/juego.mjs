// Prepara los archivos del juego para la app y los firma: node juego.mjs <carpeta de salida> <clave privada.pem> [exe]
// Deja version.json (la lista: ruta → huella y tamaño), version.sig (su firma ed25519) y f/<huella> (cada archivo con su huella por nombre: nunca se pisa uno con otro).
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { createRequire } from 'node:module';
const [, , OUT, KEY, EXE] = process.argv, SRC = '/home/claude/work/uc2', req = createRequire('/home/claude/work/app/nm/package.json'), esbuild = req('esbuild');
const files = new Map(), put = (p, d) => files.set(p, Buffer.isBuffer(d) ? d : Buffer.from(d)), rd = (p) => fs.readFileSync(p);
// los cinco bancos de sonido salen del código: se quedan como archivos .bin y el código solo guarda desde dónde y cuánto (js/audio/bytes.js)
const BANKS = /audio\/(voiceBank|unitVoices|boomBank|handBank|realBank)\.js$/;
const plugin = { name: 'sonidos', setup(b) { b.onLoad({ filter: BANKS }, async ({ path: p }) => {
  const n = p.match(BANKS)[1], m = await import(p); let src = fs.readFileSync(p, 'utf8');
  if (m.DATA) { put(`snd/${n}.bin`, Buffer.from(m.DATA, 'base64')); return { contents: `export const VOICES = ${JSON.stringify(m.VOICES)};\nexport const FILE = 'snd/${n}.bin';`, loader: 'js' }; }
  const parts = []; let at = 0; src = src.replace(/'([A-Za-z0-9+/=]{400,})'/g, (_, s) => { const d = Buffer.from(s, 'base64'), o = at; parts.push(d); at += d.length; return `{ f: 'snd/${n}.bin', o: ${o}, n: ${d.length} }`; }); put(`snd/${n}.bin`, Buffer.concat(parts)); return { contents: src, loader: 'js', resolveDir: path.dirname(p) }; }); } };
const opt = { bundle: true, format: 'iife', target: 'es2022', write: false, minifyWhitespace: true, minifySyntax: true, charset: 'utf8', legalComments: 'none', logLevel: 'warning' };
const js = async (e, o = {}) => Buffer.from((await esbuild.build({ ...opt, entryPoints: [SRC + '/' + e], ...o })).outputFiles[0].contents);
const game = await js('js/main.js', { plugins: [plugin] }), gen = await js('js/worker/genWorker.js'); put('juego.js', game); put('trozos.js', `window.__genWorkerURL=URL.createObjectURL(new Blob([${JSON.stringify(gen.toString()).replace(/\u2028|\u2029/g, '')}],{type:'text/javascript'}));`);
put('pixi.js', rd('/home/claude/work/pixi/package/dist/pixi.min.js')); put('juego.css', rd(SRC + '/css/polvo.css'));
for (const d of ['img', 'fonts', 'vendor']) for (const f of fs.readdirSync(SRC + '/' + d, { recursive: true })) { const p = `${SRC}/${d}/${f}`; if (fs.statSync(p).isFile()) put(`${d}/${f.split(path.sep).join('/')}`, rd(p)); }
let h = fs.readFileSync(SRC + '/index.html', 'utf8'); const sw = (a, b) => { if (h.split(a).length !== 2) throw new Error('index.html ha cambiado: ' + a); h = h.replace(a, b); };
sw('css/polvo.css', 'juego.css'); sw('<script src="https://cdnjs.cloudflare.com/ajax/libs/pixi.js/7.3.2/pixi.min.js"></script>', '<script src="pixi.js"></script>'); sw('<script type="module" src="js/main.js"></script>', '<script src="trozos.js"></script>\n<script src="juego.js"></script>'); put('index.html', h);
const sha = (d) => crypto.createHash('sha256').update(d).digest('hex'), F = {}; fs.rmSync(OUT + '/f', { recursive: true, force: true }); fs.mkdirSync(OUT + '/f', { recursive: true });
for (const [p, d] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) { const s = sha(d); F[p] = [s, d.length]; fs.writeFileSync(`${OUT}/f/${s}`, d); }
const V = { v: Math.floor(Date.now() / 1000), files: F }; if (EXE && fs.existsSync(EXE)) { const d = rd(EXE), s = sha(d); V.exe = { v: JSON.parse(rd(path.dirname(EXE) + '/exe.json')).v, sha: s, n: d.length }; fs.writeFileSync(`${OUT}/f/${s}`, d); }
const T = Buffer.from(JSON.stringify(V)); fs.writeFileSync(OUT + '/version.json', T); fs.writeFileSync(OUT + '/version.sig', crypto.sign(null, T, crypto.createPrivateKey(rd(KEY))).toString('base64'));
console.log('app', V.v, files.size, 'archivos', (([...files.values()].reduce((a, d) => a + d.length, 0)) / 1e6).toFixed(1), 'MB · juego.js', (game.length / 1e6).toFixed(2), 'MB', V.exe ? '· exe ' + V.exe.v : '');
