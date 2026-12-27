// Lo que le hace la distancia a un disparo y a una explosión.
//   · El aire se come los agudos poco a poco y sin saltos: absorción de ISO 9613-1 con el aire seco y templado de la zona. A 100 m un tiro sigue teniendo casi
//     todo su chasquido; a 300 m se ha apagado lo de arriba de 2–3 kHz; a un kilómetro queda un golpe sordo.
//   · El volumen baja siempre, nunca vuelve a subir. En la realidad son unos 8 dB cada vez que se dobla la distancia hasta 30 m y unos 11 de ahí a 300 m (SA80,
//     Applied Acoustics 109, 2016: 144 dB a 8 m, 128 a 32 m, 119 a 100 m, 100 a 300 m). Ningún altavoz puede dar eso, así que se comprime, como hacen
//     los cascos con protección que lleva el operador: el orden y la forma se mantienen, el recorrido es más corto.
//   · Es el mismo tiro oído de más lejos, no otro sonido: la toma de cerca manda hasta unos 300 m y las de lejos, que traen la cola del campo, entran
//     por debajo muy despacio.
const T0 = 293.15, T01 = 273.16;
// dB por metro
export function absorb(f, C = 24, hum = 30) { const T = C + 273.15, r = T / T0, ps = Math.pow(10, -6.8346 * Math.pow(T01 / T, 1.261) + 4.6151), h = hum * ps, fo = 24 + 4.04e4 * h * (0.02 + h) / (0.391 + h), fn = Math.pow(r, -0.5) * (9 + 280 * h * Math.exp(-4.170 * (Math.pow(r, -1 / 3) - 1))); return 8.686 * f * f * (1.84e-11 * Math.sqrt(r) + Math.pow(r, -2.5) * (0.01275 * Math.exp(-2239.1 / T) / (fo + f * f / fo) + 0.1068 * Math.exp(-3352 / T) / (fn + f * f / fn))); }
// frecuencia a la que el aire (y, de lejos, el suelo) ya ha quitado 3 dB: el corte del filtro
const TAB = []; for (let i = 0; i <= 120; i++) { const d = Math.pow(10, i / 120 * 3.5); let lo = 60, hi = 20000; if (absorb(hi) * d < 3) lo = hi; else for (let k = 0; k < 26; k++) { const m = Math.sqrt(lo * hi); absorb(m) * d < 3 ? (lo = m) : (hi = m); } TAB.push(lo); }
export function cut(d) { const u = Math.max(0, Math.min(119.99, Math.log10(Math.max(1, d)) / 3.5 * 120)), i = u | 0; return TAB[i] + (TAB[i + 1] - TAB[i]) * (u - i); }
// volumen, 1 al lado. r: metros a los que empieza a notarse
export const fall = (d, r = 6, k = 2.7) => Math.pow(10, -(k * Math.log2(1 + d / r) + 0.007 * d) / 20);
// cuánto pone cada toma (cerca, a media distancia, lejos). s: tamaño, 1 un fusil. La suma de energías es siempre 1
export function mix(d, s = 1) { const n = 1 / (1 + (d / (320 * s)) ** 2), f = (d / (1000 * s)) ** 2 / (1 + (d / (1000 * s)) ** 2), m = Math.max(0, 1 - n - f); return [Math.sqrt(n), Math.sqrt(m), Math.sqrt(f)]; }
// energía de una toma en sus 0,2 s más fuertes, sin lo que ningún altavoz da: para que al pasar de una a otra no salte el volumen
export function power(b) { const d = b.getChannelData ? b.getChannelData(0) : b, sr = b.sampleRate || 48000, w = Math.min(d.length, (0.2 * sr) | 0), k = 1 - Math.exp(-6.2832 * 90 / sr); let lp = 0, e = 0, mx = 0; const q = new Float32Array(d.length); for (let i = 0; i < d.length; i++) { lp += (d[i] - lp) * k; const v = d[i] - lp; q[i] = v * v; e += q[i]; if (i >= w) e -= q[i - w]; if (e > mx) mx = e; } return Math.sqrt(mx / w) || 1e-6; }
