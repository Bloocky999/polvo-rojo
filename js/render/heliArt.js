// Aeronaves vistas desde arriba, pintadas en lienzo y en metros, con el morro hacia +x: el Black Hawk (entero, con la cabina a la vista y sus restos
// en el suelo) y el transporte de cuatro turbohélices abierto por arriba. No depende de nada más del dibujo.
const PX = window.PIXI, S = Math.sin, C = Math.cos;
export const APPM = 52; // píxeles por metro
export function cv(w, h, f, k = APPM) { const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const x = c.getContext('2d'); x.scale(k, k); x.translate(w / 2, h / 2); f(x); return c; }
const rnd = (s) => { let q = s >>> 0 || 7; return () => ((q = Math.imul(q ^ (q >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296); };
const poly = (x, P) => { x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
const both = (P) => P.concat(P.slice().reverse().map(([a, b]) => [a, -b]));
const line = (x, P, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
const rect = (x, a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
// luz desde arriba a la izquierda, igual que el resto de vehículos
const skin = (x, w, a, b, c) => { const g = x.createLinearGradient(0, -w, 0, w); g.addColorStop(0, a); g.addColorStop(0.42, b); g.addColorStop(1, c); return g; };
function grime(x, P, n, seed, cols, a) { const r = rnd(seed); x.save(); poly(x, P); x.clip(); const X = P.map((p) => p[0]), Y = P.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); for (let i = 0; i < n; i++) { x.globalAlpha = a * r(); x.fillStyle = cols[(r() * cols.length) | 0]; const q = r() < 0.75; x.beginPath(); x.ellipse(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), q ? 0.01 + r() * 0.03 : 0.08 + r() * 0.35, q ? 0.01 + r() * 0.02 : 0.05 + r() * 0.12, 0, 0, 6.3); x.fill(); } x.restore(); x.globalAlpha = 1; }
const HULL = [[4.78, 0.0], [4.7, 0.3], [4.42, 0.62], [3.9, 0.9], [3.0, 1.1], [1.95, 1.18], [-1.9, 1.18], [-2.6, 1.06], [-3.4, 0.8], [-4.3, 0.5], [-9.2, 0.27], [-9.9, 0.13]];
const OD = ['#5b604b', '#474c3b', '#2c3025'];
// ---------------------------------------------------------------- Black Hawk. o: { roof: con el techo puesto, wreck: sin cola y chamuscado, tail: solo la cola }
export function blackHawk(x, o = {}) {
  const H = both(o.wreck ? [...HULL.slice(0, 9), [-3.7, 0.62], [-3.5, 0.3]] : HULL);
  if (!o.wreck) { // estabilizador, rueda de cola y rotor de cola, visto de canto
    x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 6; x.shadowOffsetY = 3; poly(x, both([[-8.7, 0], [-8.72, 2.05], [-8.95, 2.19], [-9.75, 2.19], [-9.92, 1.95], [-9.95, 0]])); x.fillStyle = skin(x, 2.2, '#565b47', '#454a39', '#2f3327'); x.fill(); x.restore(); line(x, [[-9.45, -2.1], [-9.45, 2.1]], 'rgba(0,0,0,.45)', 0.025); for (const y of [-1.4, -0.7, 0.7, 1.4]) line(x, [[-8.75, y], [-9.9, y]], 'rgba(0,0,0,.22)', 0.018);
  }
  for (const s of [-1, 1]) { line(x, [[2.05, s * 1.0], [1.55, s * 1.42]], '#23261e', 0.13); line(x, [[1.0, s * 1.05], [1.55, s * 1.4]], '#1c1f18', 0.08); rect(x, 1.22, s * 1.44 - 0.13, 0.66, 0.26, 0.09, '#141412'); rect(x, 1.4, s * 1.44 - 0.09, 0.3, 0.18, 0.05, '#2d2d29'); }
  x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 8; x.shadowOffsetX = 2; x.shadowOffsetY = 4; poly(x, H); x.fillStyle = skin(x, 1.2, ...OD); x.fill(); x.restore(); line(x, [...H, H[0]], 'rgba(10,11,8,.75)', 0.03);
  // chapas del morro y de la cola
  for (const a of [2.95, -2.05, -3.4]) line(x, [[a, -1.05], [a, 1.05]], 'rgba(0,0,0,.28)', 0.018);
  if (!o.wreck) { for (const a of [-4.6, -5.8, -7.0, -8.2]) line(x, [[a, -0.46], [a, 0.46]], 'rgba(0,0,0,.3)', 0.018); rect(x, -9.1, -0.09, 6.2, 0.18, 0.05, '#555a47'); line(x, [[-9.1, 0.1], [-2.9, 0.1]], 'rgba(0,0,0,.4)', 0.02); poly(x, both([[-8.5, 0], [-8.75, 0.13], [-10.05, 0.1], [-10.2, 0]])); x.fillStyle = '#50553f'; x.fill(); line(x, [[-8.6, -0.1], [-10.1, -0.08]], 'rgba(255,255,240,.18)', 0.02); rect(x, -9.98, 0.12, 0.26, 0.34, 0.05, '#23261d'); x.save(); x.fillStyle = 'rgba(12,13,10,.75)'; x.font = '600 0.3px sans-serif'; x.textAlign = 'center'; x.fillText('417', -6.3, -0.16); x.restore(); }
  // cristales de la cabina de vuelo: dos parabrisas, dos ventanas de techo y las laterales
  for (const s of [-1, 1]) { const W = [[3.02, s * 0.1], [4.12, s * 0.08], [4.0, s * 0.62], [3.05, s * 0.86]]; poly(x, W); const g = x.createLinearGradient(3, -s * 0.2, 4.1, s * 0.9); g.addColorStop(0, '#10171a'); g.addColorStop(0.55, '#223138'); g.addColorStop(1, '#0b1012'); x.fillStyle = g; x.fill(); line(x, [...W, W[0]], '#23271d', 0.045); poly(x, [[3.35, s * 0.18], [3.62, s * 0.16], [3.44, s * 0.68], [3.2, s * 0.72]]); x.fillStyle = 'rgba(190,214,220,.16)'; x.fill(); poly(x, [[2.85, s * 0.98], [1.98, s * 1.1], [1.98, s * 1.17], [2.95, s * 1.08], [3.75, s * 0.9], [3.7, s * 0.82]]); x.fillStyle = '#131a1c'; x.fill(); rect(x, 2.3, s > 0 ? 0.2 : -0.74, 0.5, 0.54, 0.05, '#26382f'); rect(x, 2.36, s > 0 ? 0.26 : -0.68, 0.16, 0.42, 0.03, 'rgba(200,225,205,.14)'); }
  rect(x, 4.25, -0.32, 0.4, 0.64, 0.1, '#1e211a'); line(x, [[4.7, 0.12], [5.35, 0.12]], '#15170f', 0.03); // sensores y sonda
  if (o.roof || o.wreck) cowl(x, o); else cabin(x);
  if (o.wreck) { grime(x, H, 260, 5, ['#0b0a08', '#1a1510', '#5a3b22', '#0b0a08'], 0.75); for (const [a, b, r] of [[-2.6, 0.2, 1.3], [0.4, -0.5, 0.9]]) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, o.burnt ? 'rgba(4,4,3,.96)' : 'rgba(6,5,4,.85)'); g.addColorStop(1, 'rgba(6,5,4,0)'); x.fillStyle = g; x.save(); poly(x, H); x.clip(); x.fillRect(a - r, b - r, r * 2, r * 2); x.restore(); } if (o.burnt) { x.save(); poly(x, H); x.clip(); x.fillStyle = 'rgba(12,10,8,.72)'; x.fillRect(-6, -2, 12, 4); x.restore(); } for (const s of [-1, 1]) line(x, [[3.2, s * 0.3], [3.5, s * 0.55], [3.4, s * 0.7], [3.9, s * 0.4]], 'rgba(215,228,230,.5)', 0.018); line(x, [[-3.5, -0.5], [-3.85, -0.25], [-3.6, 0.0], [-3.9, 0.3], [-3.6, 0.55]], '#8a8d86', 0.05); }
  else grime(x, H, 420, 3, ['#23261c', '#8a8468', '#1b1d15', '#a39a78'], 0.28);
}
// la caja de la tropa con el techo quitado: suelo, asientos y los huecos de las puertas correderas, abiertas del todo
function cabin(x) {
  rect(x, -1.78, -1.08, 3.72, 2.16, 0.06, '#1a1c18'); const g = x.createLinearGradient(0, -1, 0, 1); g.addColorStop(0, '#4c4d47'); g.addColorStop(1, '#3a3b36'); rect(x, -1.72, -1.02, 3.6, 2.04, 0.04, g); for (let a = -1.5; a < 1.8; a += 0.42) line(x, [[a, -1], [a, 1]], 'rgba(0,0,0,.22)', 0.014); for (let a = -1.4; a < 1.8; a += 0.7) for (const b of [-0.72, 0, 0.72]) { x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.arc(a, b, 0.035, 0, 6.3); x.fill(); }
  for (const s of [-1, 1]) { x.clearRect(-1.16, s > 0 ? 1.1 : -1.22, 2.1, 0.12); rect(x, -1.16, s > 0 ? 1.0 : -1.12, 2.1, 0.12, 0.02, '#2b2c27'); line(x, [[-1.16, s * 1.02], [0.94, s * 1.02]], '#c9a93a', 0.02); rect(x, -2.95, s > 0 ? 1.13 : -1.24, 1.72, 0.11, 0.03, '#3c4132'); rect(x, 1.02, s > 0 ? 1.0 : -1.16, 0.86, 0.16, 0.03, '#33382a'); }
  for (const [a, b] of [[-1.55, -0.62], [-1.55, 0], [-1.55, 0.62], [0.25, 0.28], [-0.55, -0.28]]) { rect(x, a - 0.22, b - 0.22, 0.46, 0.44, 0.05, '#23251f'); rect(x, a - 0.18, b - 0.18, 0.38, 0.36, 0.04, '#6b6a4d'); line(x, [[a - 0.16, b - 0.05], [a + 0.18, b - 0.05]], 'rgba(0,0,0,.35)', 0.02); line(x, [[a - 0.16, b + 0.07], [a + 0.18, b + 0.07]], 'rgba(0,0,0,.35)', 0.02); }
  for (const s of [-1, 1]) { rect(x, 1.6, s * 0.55 - 0.13, 0.3, 0.26, 0.02, '#3f4a2c'); rect(x, 1.64, s * 0.55 - 0.03, 0.22, 0.05, 0.01, '#c9b04a'); }
}
// techo: carenado del rotor en el centro, los dos motores a los lados con su toma y su escape
export function cowl(x, o = {}) {
  poly(x, both([[1.98, 1.17], [-2.05, 1.17], [-2.7, 1.0], [-2.7, 0]])); x.fillStyle = skin(x, 1.2, ...OD); x.fill(); for (const a of [1.2, 0.2, -0.9]) line(x, [[a, -1.15], [a, 1.15]], 'rgba(0,0,0,.24)', 0.016);
  x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 5; x.shadowOffsetY = 3; for (const s of [-1, 1]) { poly(x, [[0.95, s * 0.42], [0.95, s * 0.98], [-1.7, s * 1.02], [-2.75, s * 1.12], [-3.0, s * 0.86], [-2.6, s * 0.5]]); x.fillStyle = skin(x, 1.2, '#5e634d', '#4a4f3d', '#30342a'); x.fill(); } poly(x, both([[1.55, 0], [1.35, 0.3], [0.6, 0.46], [-2.1, 0.42], [-3.2, 0.2], [-3.4, 0]])); x.fillStyle = skin(x, 0.5, '#62674f', '#4e5340', '#363a2d'); x.fill(); x.restore();
  for (const s of [-1, 1]) { x.fillStyle = '#0a0b08'; x.beginPath(); x.ellipse(0.96, s * 0.7, 0.09, 0.24, 0, 0, 6.3); x.fill(); poly(x, [[-2.6, s * 1.08], [-3.0, s * 0.86], [-2.86, s * 0.66], [-2.5, s * 0.7]]); x.fillStyle = '#12100c'; x.fill(); for (const a of [0.4, -0.3, -1.0]) line(x, [[a, s * 0.46], [a, s * 0.98]], 'rgba(0,0,0,.3)', 0.015); rect(x, -0.1, s * 0.72 - 0.1, 0.5, 0.2, 0.03, 'rgba(0,0,0,.25)'); }
  if (!o.wreck) hub(x);
}
function hub(x) { x.fillStyle = '#181914'; x.beginPath(); x.arc(0, 0, 0.42, 0, 6.3); x.fill(); x.fillStyle = '#3b3d33'; x.beginPath(); x.arc(0, 0, 0.27, 0, 6.3); x.fill(); x.fillStyle = '#6d6f60'; x.beginPath(); x.arc(-0.05, -0.06, 0.12, 0, 6.3); x.fill(); }
export function tailWreck(x) { x.save(); x.beginPath(); x.rect(-12, -3, 8.1, 6); x.clip(); blackHawk(x, { roof: 1 }); x.restore(); line(x, [[-3.95, -0.52], [-4.2, -0.2], [-3.95, 0.05], [-4.25, 0.3], [-4.0, 0.52]], '#8a8d86', 0.05); const g = x.createRadialGradient(-4.2, 0, 0, -4.2, 0, 2.2); g.addColorStop(0, 'rgba(6,5,4,.85)'); g.addColorStop(1, 'rgba(6,5,4,0)'); x.fillStyle = g; x.fillRect(-6.4, -0.5, 2.6, 1); }
export function blade(x, broken) { poly(x, broken ? [[-3.6, -0.26], [2.3, -0.26], [2.6, 0.02], [2.9, -0.1], [3.1, 0.2], [2.4, 0.26], [-3.6, 0.26]] : [[0.95, -0.26], [7.6, -0.26], [8.18, -0.1], [8.18, 0.18], [7.75, 0.27], [0.95, 0.27]]); x.fillStyle = '#24261f'; x.fill(); line(x, broken ? [[-3.6, -0.24], [2.3, -0.24]] : [[0.95, -0.24], [7.6, -0.24]], '#5a5c4c', 0.05); if (!broken) rect(x, 7.55, -0.25, 0.22, 0.5, 0.01, '#a08d3a'); }
// ---------------------------------------------------------------- transporte (40 m de envergadura) con la bodega a la vista y la rampa bajada
export function transport(x) {
  const G = ['#6a7074', '#53585c', '#373b3e'], fu = both([[13.6, 0], [13.3, 0.9], [12.2, 1.75], [10.2, 2.12], [-7.2, 2.15], [-10.6, 1.75], [-15.8, 0.55], [-16.4, 0]]);
  x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 10; x.shadowOffsetX = 5; x.shadowOffsetY = 9;
  for (const s of [-1, 1]) { poly(x, [[3.9, s * 2], [3.0, s * 20], [2.3, s * 20.4], [0.4, s * 20.3], [-0.6, s * 12], [-1.4, s * 2]]); x.fillStyle = s < 0 ? '#5d6367' : '#4d5256'; x.fill(); poly(x, [[-13.2, s * 0.4], [-13.9, s * 7.6], [-14.4, s * 8], [-15.8, s * 7.9], [-16.3, s * 0.4]]); x.fillStyle = s < 0 ? '#5d6367' : '#4d5256'; x.fill(); }
  poly(x, fu); x.fillStyle = skin(x, 2.2, ...G); x.fill(); x.restore();
  for (const s of [-1, 1]) { line(x, [[0.6, s * 2.4], [0.9, s * 19.8]], 'rgba(0,0,0,.4)', 0.05); for (const y of [4, 7.4, 12.4, 16]) line(x, [[3.6 - y * 0.03, s * y], [-0.9 + y * 0.05, s * y]], 'rgba(0,0,0,.22)', 0.04); for (const y of [5.1, 10.1]) { poly(x, [[6.7, s * y - 0.28], [6.2, s * y - 0.52], [1.6, s * y - 0.62], [0.2, s * y - 0.2], [0.2, s * y + 0.2], [1.6, s * y + 0.62], [6.2, s * y + 0.52], [6.7, s * y + 0.28]]); x.fillStyle = '#596064'; x.fill(); line(x, [[6.1, s * y - 0.45], [1.8, s * y - 0.55]], 'rgba(255,255,255,.16)', 0.06); rect(x, 1.0, s * y + 0.2, 1.4, 0.3, 0.1, '#15120e'); } }
  poly(x, both([[10.4, 0], [10.5, 1.1], [11.4, 1.15], [12.5, 0.55], [12.7, 0]])); x.fillStyle = '#12181b'; x.fill(); for (const b of [-0.5, 0, 0.5]) line(x, [[10.4, b], [12.6, b * 0.7]], '#53585c', 0.09); // cabina de vuelo
  // bodega: suelo con rodillos, asientos de red a los lados, luces y rampa
  rect(x, -7.6, -1.72, 15.2, 3.44, 0.08, '#15171a'); rect(x, -7.6, -1.56, 15.0, 3.12, 0.04, '#5b5f5e'); for (const b of [-0.95, -0.32, 0.32, 0.95]) { rect(x, -7.6, b - 0.07, 15, 0.14, 0.02, '#3d4142'); for (let a = -7.4; a < 7.3; a += 0.42) { x.fillStyle = '#7d8283'; x.fillRect(a, b - 0.05, 0.16, 0.1); } } for (let a = -7; a < 7.4; a += 1.5) line(x, [[a, -1.55], [a, 1.55]], 'rgba(0,0,0,.3)', 0.03);
  for (const s of [-1, 1]) for (let a = -5.6; a < 6.8; a += 0.56) { rect(x, a, s > 0 ? 1.2 : -1.56, 0.5, 0.36, 0.05, '#7d2c22'); line(x, [[a + 0.06, s * 1.38], [a + 0.44, s * 1.38]], 'rgba(0,0,0,.4)', 0.03); }
  x.clearRect(-10.5, -1.5, 2.95, 3); const g = x.createLinearGradient(-7.6, 0, -10.2, 0); g.addColorStop(0, '#565a59'); g.addColorStop(1, '#35393a'); poly(x, both([[-7.55, 1.5], [-9.9, 1.44], [-9.9, 0]])); x.fillStyle = g; x.fill(); for (let a = -7.9; a > -9.8; a -= 0.3) line(x, [[a, -1.4], [a, 1.4]], 'rgba(0,0,0,.35)', 0.05); line(x, [[-9.86, -1.42], [-9.86, 1.42]], '#d8b13c', 0.09);
  rect(x, 9.0, -0.55, 0.9, 1.1, 0.05, '#2b2f31'); grime(x, fu, 200, 9, ['#2b2e30', '#8f9496'], 0.2);
}
const T = new Map(); const tex = (k, f) => { let t = T.get(k); if (!t || t.destroyed) T.set(k, (t = PX.Texture.from(f()))); return t; };
export const art = {
  body: () => tex('body', () => cv(17, 5.2, (x) => { x.translate(2.4, 0); blackHawk(x); })), roof: () => tex('roof', () => cv(17, 5.2, (x) => { x.translate(2.4, 0); cowl(x); })), hub: () => tex('hub', () => cv(1, 1, hub)), blade: () => tex('blade', () => cv(17, 1, (x) => blade(x), 32)), plane: () => tex('plane', () => cv(36, 42, transport, 34)),
  disc: () => tex('disc', () => cv(16.8, 16.8, (x) => { const g = x.createRadialGradient(0, 0, 0.6, 0, 0, 8.2); g.addColorStop(0, 'rgba(16,17,13,.05)'); g.addColorStop(0.3, 'rgba(16,17,13,.2)'); g.addColorStop(0.93, 'rgba(16,17,13,.16)'); g.addColorStop(0.955, 'rgba(160,141,58,.11)'); g.addColorStop(0.985, 'rgba(160,141,58,.09)'); g.addColorStop(1, 'rgba(16,17,13,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 8.2, 0, 6.3); x.fill(); }, 30)),
  prop: () => tex('prop', () => cv(0.7, 4.3, (x) => { const g = x.createLinearGradient(0, -2.05, 0, 2.05); g.addColorStop(0, 'rgba(20,20,20,0)'); g.addColorStop(0.12, 'rgba(20,20,20,.55)'); g.addColorStop(0.5, 'rgba(20,20,20,.25)'); g.addColorStop(0.88, 'rgba(20,20,20,.55)'); g.addColorStop(1, 'rgba(20,20,20,0)'); x.fillStyle = g; x.fillRect(-0.13, -2.05, 0.26, 4.1); }, 34)),
};
// silueta para la sombra
export const SHAPE = both(HULL).flat();
