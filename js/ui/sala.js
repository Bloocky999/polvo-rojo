// La sala de la unidad: la habitación que se ve al entrar en Operaciones. La imagen sale de tools/escena/comisaria.py (una por unidad) y con ella un mapa de
// qué hay en cada punto, así que se señala el objeto de verdad, no un recuadro. Encima se pinta lo que cambia: las fotos del tablero, el plano de la pizarra,
// el expediente abierto y el nombre de cada uno del equipo. Pinchar en algo acerca la vista.
import { h } from './kit.js';
import { img } from './backdrop.js';
const IDS = ['', 'casos', 'plan', 'puerta', 'taquilla', 'caso', 'llamada', 'equipo', 'equipo', 'equipo', 'equipo'], cargada = new Map();
// dónde queda cada cosa en la imagen, de 0 a 1 (lo escribe comisaria.py)
export const PUNTOS = {casos: [[0.1827, 0.2724], [0.3805, 0.2724], [0.3818, 0.4791], [0.1859, 0.4791]], plan: [[0.411, 0.2724], [0.6164, 0.2724], [0.6152, 0.4791], [0.4119, 0.4791]], exp: [[[0.4073, 0.7431], [0.4762, 0.7401], [0.4798, 0.7624], [0.4063, 0.7658]], [[0.4881, 0.7396], [0.5557, 0.7367], [0.5644, 0.7585], [0.4925, 0.7618]]], cabezas: [[0.2684, 0.4277], [0.3871, 0.4241], [0.6287, 0.4241], [0.7596, 0.4283]], puerta: [0.7385, 0.4882], telefono: [0.6602, 0.7312], luz: [0.6772, 0.7306], taquilla: [0.0931, 0.5148], mesa: [0.5051, 0.7439]};
// a dónde se acerca la vista: centro y aumento
const CERCA = { casos: [0.283, 0.376, 3.2], plan: [0.514, 0.376, 3.2], puerta: [0.738, 0.5, 1.9], taquilla: [0.1, 0.53, 2], caso: [0.48, 0.75, 3], llamada: [0.66, 0.73, 3], equipo: [0.5, 0.5, 1.5] };
const ROT = { casos: ['Casos', 0.2827, 0.222], plan: ['El plano', 0.5135, 0.222], taquilla: ['Tu taquilla', 0.095, 0.35], caso: ['El expediente', 0.48, 0.79], llamada: ['La llamada', 0.685, 0.79], puerta: ['Entrar', 0.7385, 0.365] };
const pic = (n) => { let p = cargada.get(n); if (!p) cargada.set(n, (p = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = img(n); }))); return p; };
// matriz que lleva un rectángulo de w×h a cuatro puntos (esquinas desde arriba a la izquierda, en el sentido del reloj)
function cuatro(w, H, q) {
  const A = [], B = [], S = [[0, 0], [w, 0], [w, H], [0, H]]; for (let i = 0; i < 4; i++) { const [x, y] = S[i], [u, v] = q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(u, v); }
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]]; for (let r = 0; r < 8; r++) { if (r === c) continue; const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; B[r] -= f * B[c]; } }
  const [a, b, c, d, e, f, g, i] = B.map((v, k) => v / A[k][k]); return `matrix3d(${a},${d},0,${g},${b},${e},0,${i},0,0,1,0,${c},${f},0,1)`;
}
const AN = 1920, AL = 1080;
export class Sala {
  // ir(k): se ha pinchado en algo
  constructor(ir) {
    this.ir = ir; this.el = h('div.sala'); this.cam = h('div.scam'); this.foto = h('img.sfoto', { alt: '', draggable: 'false' }); this.foto2 = h('img.sfoto.s2', { alt: '', draggable: 'false' }); this.luz = h('canvas.sluz', { width: 960, height: 540 }); this.tel = h('i.stel'); this.vivo = h('div.svivo'); this.gen = h('div.sgen'); this.cam.append(this.foto, this.foto2, this.vivo, this.luz, this.tel, this.gen); this.el.append(this.cam, h('div.svel'));
    for (const k in ROT) { const [t, x, y] = ROT[k], b = h('button.srot', { type: 'button', data: { k }, style: `left:${x * 100}%;top:${y * 100}%`, onclick: (e) => { e.stopPropagation(); this.ir(k); }, onpointerenter: () => this.enciende(k), onfocus: () => this.enciende(k), onblur: () => this.enciende('') }, t); this.cam.append(b); }
    this.cv = {}; for (const [k, w, H, q] of [['casos', 1000, 588, PUNTOS.casos], ['plan', 1000, 556, PUNTOS.plan], ['e1', 400, 284, PUNTOS.exp[0]], ['e2', 400, 284, PUNTOS.exp[1]]]) { const c = h('canvas.q' + k, { width: w, height: H }); c.style.transform = cuatro(w, H, q.map(([x, y]) => [x * AN, y * AL])); this.cv[k] = c; this.vivo.append(c); }
    this.el.addEventListener('pointermove', (e) => { const k = this.que(e); if (k !== this.k) this.enciende(k); this.mece(e); }); this.el.addEventListener('pointerleave', () => this.enciende('')); this.el.addEventListener('click', (e) => { const k = this.que(e); if (k) this.ir(k); });
    const mide = () => this.cam.offsetWidth && this.vivo.style.setProperty('transform', `scale(${this.cam.offsetWidth / AN})`); new ResizeObserver(mide).observe(this.cam);
    this.tel.style.left = PUNTOS.luz[0] * 100 + '%'; this.tel.style.top = PUNTOS.luz[1] * 100 + '%'; this.Z = new Map(); pic('sala-zonas').then((i) => { if (!i) return; const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); this.map = x.getImageData(0, 0, c.width, c.height); });
  }
  // qué objeto hay debajo del puntero
  que(e) { if (this.cerca || !this.map || e.target.closest?.('button')) return e.target.dataset?.k || ''; const r = this.cam.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * this.map.width), y = Math.floor((e.clientY - r.top) / r.height * this.map.height); if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return ''; return IDS[Math.round(this.map.data[(y * this.map.width + x) * 4] / 20)] || ''; }
  // la cámara acompaña un poco al puntero
  mece(e) { if (this.cerca) return; this.cam.style.setProperty('--mx', ((0.5 - e.clientX / innerWidth) * 1.1).toFixed(3) + '%'); this.cam.style.setProperty('--my', ((0.5 - e.clientY / innerHeight) * 0.8).toFixed(3) + '%'); }
  async unidad(u) { if (this.u === u) return; this.u = u; this.Z.clear(); const i = await pic('sala-' + u); if (this.u !== u || !i) return; if (this.foto.src) { this.foto2.src = this.foto.src; this.foto2.classList.add('va'); requestAnimationFrame(() => requestAnimationFrame(() => this.foto2.classList.remove('va'))); } this.foto.src = i.src; this.fi = i; this.enciende(this.k || ''); }
  // ilumina justo la silueta del objeto
  enciende(k) {
    this.k = k; this.el.classList.toggle('sobre', !!k); for (const b of this.cam.querySelectorAll('.srot')) b.classList.toggle('on', b.dataset.k === k); const x = this.luz.getContext('2d'); if (!k || !this.map || !this.fi) { this.luz.classList.remove('on'); return; }
    let c = this.Z.get(k); if (!c) { const M = this.map, a = document.createElement('canvas'); a.width = M.width; a.height = M.height; const y = a.getContext('2d'), I = y.createImageData(M.width, M.height); for (let i = 0; i < M.width * M.height; i++) { I.data[i * 4] = I.data[i * 4 + 1] = I.data[i * 4 + 2] = 255; I.data[i * 4 + 3] = IDS[Math.round(M.data[i * 4] / 20)] === k ? 255 : 0; } y.putImageData(I, 0, 0); c = document.createElement('canvas'); c.width = 960; c.height = 540; const z = c.getContext('2d'); z.filter = 'blur(1.6px)'; z.drawImage(a, 0, 0, 960, 540); z.filter = 'brightness(1.5)'; z.globalCompositeOperation = 'source-in'; z.drawImage(this.fi, 0, 0, 960, 540); this.Z.set(k, c); }
    x.clearRect(0, 0, 960, 540); x.drawImage(c, 0, 0); this.luz.classList.add('on');
  }
  // acercarse a algo o volver a la sala
  mira(k) { this.cerca = k; this.el.classList.toggle('cerca', !!k); this.el.dataset.k = k || ''; this.enciende(''); const [x, y, s] = CERCA[k] || [0.5, 0.5, 1]; this.cam.style.setProperty('--ox', x * 100 + '%'); this.cam.style.setProperty('--oy', y * 100 + '%'); this.cam.style.setProperty('--z', s); this.cam.style.setProperty('--tx', k ? (0.5 - x) * 100 * 0.6 + '%' : '0%'); this.cam.style.setProperty('--ty', k ? (0.5 - y) * 100 * 0.6 + '%' : '0%'); }
  // los nombres, sobre cada uno: [{ n, p: puesto, hu: es persona, ok, pr: lo que lleva cargado }]
  gente(L) { this.gen.replaceChildren(...L.slice(0, 4).map((q, i) => { const [x, y] = PUNTOS.cabezas[i]; return h(q.on ? 'button' : 'div', { type: q.on ? 'button' : undefined, 'aria-label': q.on ? `Equipo de ${q.n}` : undefined, onclick: q.on ? (e) => { e.stopPropagation(); q.on(); } : undefined, class: 'sn' + (q.on ? ' ia' : '') + (q.hu ? ' hu' : '') + (q.ok ? ' ok' : ''), style: `left:${x * 100}%;top:${y * 100 + 14.5}%` }, h('b', q.n), h('small', q.p), q.pr === undefined ? null : h('i', { style: `--p:${Math.round(q.pr * 100)}%` })); })); }
}
