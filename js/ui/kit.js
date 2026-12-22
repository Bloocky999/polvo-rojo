// Piezas de interfaz que comparten todas las pantallas: crear elementos, iconos, pestañas, selectores, barras, ventanas,
// ayudas al pasar el ratón y preferencias de interfaz. El aspecto está en css/polvo.css; aquí no hay nada del juego.
import { store } from '../core/util.js';
export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// h('div.pnl#id', { onclick, title }, hijos…) — un texto que empieza por '<' se toma como HTML
export function h(sel, props, ...kids) {
  const m = sel.match(/^([a-z0-9]+)?(.*)$/i), e = document.createElement(m[1] || 'div'); for (const q of m[2].match(/[.#][^.#]+/g) || []) q[0] === '#' ? (e.id = q.slice(1)) : e.classList.add(q.slice(1));
  if (props && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props || {}) { const v = props[k]; if (v === undefined || v === false) continue; if (k === 'data') Object.assign(e.dataset, v); else if (k.startsWith('on')) e[k] = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); }
  return add(e, kids);
}
// añade hijos: elementos, listas, texto o HTML (si empieza por '<')
export function add(e, ...kids) { for (const k of kids.flat(4)) { if (k === null || k === undefined || k === false) continue; if (k.nodeType) e.append(k); else { const s = String(k); s[0] === '<' ? e.insertAdjacentHTML('beforeend', s) : e.append(s); } } return e; }
// ---------------------------------------------------------------- iconos (24×24, a línea)
const I = {
  camp: 'M5 21V3M5 4h13l-3 4 3 4H5', ops: 'M12 2v5M12 17v5M2 12h5M17 12h5M12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12', dep: 'M12 3v11M7 10l5 5 5-5M4 20h16', kit: 'M8 3v4l-3 3v11h14V10l-3-3V3M8 7h8M9 12h6v5H9z', ars: 'M2 9h13l2-2h5v3h-5v2h-4l-1 3H9l1-3H7l-2 6H2z', mp: 'M8 5a3 3 0 1 0 0 6a3 3 0 1 0 0-6M2 20c0-5 2-7 6-7s6 2 6 7M16 6a2.5 2.5 0 1 1 0 5M17 13c3 .4 5 2.6 5 7', log: 'M4 20V11h4v9M10 20V4h4v16M16 20v-6h4v6', set: 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2L19 19M19 5l-2.8 2.8M7.8 16.2L5 19',
  sel: 'M5 3l13 9-6 1 4 7-3 1.5-3.5-7L5 18z', route: 'M5 19a2 2 0 1 0 0-.1M19 5a2 2 0 1 0 0-.1M7 18l4-1-1-6 4-1 3-4', mark: 'M12 21s-6-6.5-6-11a6 6 0 1 1 12 0c0 4.500-6 11-6 11M12 8v4', rule: 'M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2', layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', center: 'M12 3v4M12 17v4M3 12h4M17 12h4M9 9h6v6H9z', del: 'M5 6h14M9 6V3h6v3M7 6l1 15h8l1-15', undo: 'M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-4',
  hurt: 'M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11', lung: 'M12 3v9M10 9c-4 0-6 6-6 11 4 1 6-1 6-4zM14 9c4 0 6 6 6 11-4 1-6-1-6-4z', plate: 'M6 4h12v9c0 4-3 6-6 8-3-2-6-4-6-8z', fuel: 'M5 21V4h9v17M3 21h13M7 8h5M14 10h3v7a1.500 1.500 0 0 0 3 0V9l-3-3', engine: 'M4 10h3l2-3h6v3h3l2 2v5h-3l-2 2H9l-2-2H4zM10 4h4M12 4v3', temp: 'M10 14V4h4v10a4 4 0 1 1-4 0', wheel: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6', fire: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 2-5 1 2 2 2 2 2 0-3 1-6 2-8', batt: 'M3 8h18v11H3zM6 8V5h3v3M15 8V5h3v3M6 13h4M16 11v4M14 13h4', light: 'M4 6v12c6 0 8-2 8-6s-2-6-8-6M15 8h6M15 12h6M15 16h6', hand: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M10 17V7h3a3 3 0 0 1 0 6h-3', stop: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v6M12 16v1', user: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 21c0-5 3-7 8-7s8 2 8 7', net: 'M12 20v-1M8.500 15.500a5 5 0 0 1 7 0M5.500 12a9.500 9.500 0 0 1 13 0M2.500 8.500a14 14 0 0 1 19 0',
  destruir: 'M12 3l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 4-2-4-5 2 2-5-5-2 5-2-2-5 5 2z', recon: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12M12 9.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5', info: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7M9 7h3', rescate: 'M12 4a3 3 0 1 0 0 6a3 3 0 1 0 0-6M5 21l3-9h8l3 9M9 16h6', captura: 'M5 21V3h12l-3 4 3 4H5M3 21h8', defensa: 'M12 3l8 3v6c0 5-4 7-8 9-4-2-8-4-8-9V6z', convoy: 'M2 7h12v10H2zM14 10h4l4 4v3h-8M6 17a2 2 0 1 0 .1 0M18 17a2 2 0 1 0 .1 0', ruta: 'M8 21L10 3M16 21L14 3M12 5v2M12 11v2M12 17v2', objetivo: 'M12 2v5M12 17v5M2 12h5M17 12h5M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6', extraer: 'M12 20V8M7 12l5-5 5 5M4 4h16', libre: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M15.500 8.500l-2 5-5 2 2-5z',
};
export const icon = (n, c = '') => `<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n] || I.stop}"/></svg>`;
// ---------------------------------------------------------------- componentes
export const btn = (t, onclick, c = '', o = {}) => h('button.btn' + (c ? '.' + c.split(' ').join('.') : ''), Object.assign({ onclick }, o), t);
// opciones excluyentes. L: [[valor, texto]]
export function seg(L, val, on, o = {}) { const e = h('div.seg' + (o.id ? '#' + o.id : '')), set = (v) => { for (const b of e.children) b.classList.toggle('on', b.dataset.v === String(v)); }; for (const [v, t] of L) e.append(h('button', { type: 'button', data: { v }, onclick: () => { set(v); on(v); } }, t)); e.set = set; set(val); return e; }
export function tabs(L, val, on) { const e = h('div.tabs', { role: 'tablist' }), set = (v) => { for (const b of e.children) { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-selected', b.dataset.v === v); } }; for (const [v, t, n] of L) e.append(h('button', { type: 'button', role: 'tab', data: { v }, onclick: () => { set(v); on(v); } }, t, n !== undefined ? h('small', String(n)) : null)); e.set = set; set(val); return e; }
export const pnl = (t, meta, body, c = '') => h('section.pnl' + c, h('header', t, meta ? h('small', meta) : null), h('div.pb', body));
export const bar = (v, c = '') => `<i class="bar ${c}"><u style="width:${Math.max(0, Math.min(100, v * 100)).toFixed(1)}%"></u></i>`;
export const pill = (t, c = '') => `<span class="pill ${c}">${esc(t)}</span>`;
export const kv = (L, c = '') => `<dl class="kv ${c}">${L.filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
export const canvas = (w, hh, draw, c = '') => { const e = h('canvas.gcv' + c); e.width = w * 2; e.height = hh * 2; const x = e.getContext('2d'); x.scale(2, 2); draw(x, w, hh); return e; };
// ventana con botones; devuelve una promesa con el valor del que se pulse (Esc: el último, que es cancelar)
export function modal(title, body, acts) { return new Promise((res) => { const end = (v) => { m.remove(); removeEventListener('keydown', key, true); res(v); }, key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(acts[acts.length - 1][0]); } }, m = h('div.modal', { role: 'dialog' }, h('section.pnl', h('header', title), h('div', body), h('footer', acts.map(([v, t, c]) => btn(t, () => end(v), c || 'gho'))))); addEventListener('keydown', key, true); document.body.append(m); m.querySelector('footer .btn').focus(); }); }
// ayuda: cualquier elemento con data-tip
{ let el = null; const box = h('div#tipBox', { hidden: true }); addEventListener('pointerover', (e) => { const t = e.target.closest?.('[data-tip]'); if (t === el) return; el = t; if (!box.isConnected) document.body.append(box); box.hidden = !t; if (!t) return; box.textContent = t.dataset.tip; const r = t.getBoundingClientRect(), b = box.getBoundingClientRect(); box.style.left = Math.max(6, Math.min(innerWidth - b.width - 6, r.left)) + 'px'; box.style.top = (r.bottom + b.height + 10 > innerHeight ? r.top - b.height - 6 : r.bottom + 6) + 'px'; }); }
// ---------------------------------------------------------------- preferencias de interfaz
const DEF = { scale: 1, hud: 'din', op: 1, comp: true, squad: true, orders: true, pal: 'std', con: false, mov: false, shake: 1, names: true, cross: 1 };
export const ui = Object.assign({}, DEF, store.get('ui', {})); const subs = new Set();
export const onUi = (f) => (subs.add(f), f);
export function applyUi() { const r = document.documentElement; r.style.setProperty('--ui', ui.scale); r.style.setProperty('--ho', ui.op); r.dataset.pal = ui.pal; r.dataset.con = ui.con ? 1 : 0; r.dataset.mov = ui.mov ? 1 : 0; css.clear(); for (const f of subs) f(ui); }
export function setUi(k, v) { ui[k] = v; store.set('ui', ui); applyUi(); }
// color de la hoja de estilos, para lo que se dibuja en lienzos
const css = new Map(); export const col = (n) => { let v = css.get(n); if (!v) css.set(n, (v = getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim() || '#fff')); return v; };
export const HD = "'Saira Condensed','Arial Narrow',sans-serif", BD = "'Saira Semi Condensed','Arial Narrow',sans-serif"; applyUi();
