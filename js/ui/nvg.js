// Visores nocturnos a elegir antes de salir. Solo cambia la imagen: todos amplifican lo mismo. c: negros, medios, blancos y centelleo;
// n: cuánto grano; v: cuánto se cierra el borde
export const NVG = {
  green: { name: 'Fósforo verde', d: 'El clásico P43. El ojo distingue muchos tonos de verde.', c: [[0.02, 0.075, 0.03], [0.34, 1, 0.42], [0.86, 1, 0.88], [0.25, 0.8, 0.35]], n: 1, v: 1 },
  white: { name: 'Fósforo blanco', d: 'P45, gris azulado. Contrastes más naturales y cansa menos la vista.', c: [[0.03, 0.04, 0.06], [0.8, 0.9, 1], [0.98, 0.99, 1], [0.66, 0.74, 0.82]], n: 0.8, v: 1 },
  amber: { name: 'Fósforo ámbar', d: 'Tono cálido, el que menos deslumbra al quitarse el visor.', c: [[0.07, 0.038, 0.01], [1, 0.66, 0.2], [1, 0.93, 0.74], [0.8, 0.52, 0.16]], n: 1, v: 1 },
  gen2: { name: 'Segunda generación', d: 'Visor antiguo: verde amarillento, con mucho grano y los bordes más cerrados.', c: [[0.04, 0.075, 0.012], [0.62, 0.92, 0.2], [0.9, 1, 0.66], [0.5, 0.75, 0.2]], n: 2.4, v: 1.12 },
};
export const nvg = (k) => NVG[k] || NVG.green;
// muestra: un patio de noche visto con ese visor
export function sample(x, W, H, k) {
  const N = nvg(k), mix = (m) => { const [a, b, c] = N.c, t = Math.pow(m, 0.92), u = Math.max(0, Math.min(1, (m - 0.78) / 0.47)), e = u * u * (3 - 2 * u); return `rgb(${[0, 1, 2].map((i) => { const q = a[i] + (b[i] - a[i]) * t; return Math.round(Math.min(1, q + (c[i] - q) * e) * 255); }).join()})`; }, R = (m, ...r) => { x.fillStyle = mix(m); x.fillRect(...r); };
  R(0.3, 0, 0, W, H); for (let i = 0; i < 60; i++) R(0.24 + ((i * 37) % 11) / 90, (i * 53) % W, (i * 29) % H, 5, 2); R(0.62, 0, 0, W * 0.34, H * 0.42); R(0.12, W * 0.34, 0, W * 0.05, H * 0.5); R(0.44, W * 0.04, H * 0.06, W * 0.26, H * 0.28);
  const G = x.createRadialGradient(W * 0.78, H * 0.3, 1, W * 0.78, H * 0.3, H * 0.6); G.addColorStop(0, mix(1.3)); G.addColorStop(0.25, mix(0.95)); G.addColorStop(1, 'transparent'); x.fillStyle = G; x.fillRect(0, 0, W, H);
  for (const [px, py] of [[0.56, 0.66], [0.66, 0.78]]) { x.fillStyle = mix(0.8); x.beginPath(); x.ellipse(px * W, py * H, H * 0.12, H * 0.09, 0.5, 0, 7); x.fill(); x.fillStyle = mix(0.98); x.beginPath(); x.arc(px * W, py * H, H * 0.05, 0, 7); x.fill(); R(0.16, px * W + H * 0.06, py * H - 1, H * 0.2, 2); }
  for (let i = 0; i < 90 * N.n; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.13)`; x.fillRect((i * 71.3) % W, (i * 43.7) % H, 1.4, 1.4); }
}
