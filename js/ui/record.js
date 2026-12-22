// Hoja de servicio: lo que ha pasado en cada partida terminada en este equipo. Se apunta al acabar y no afecta a nada del juego.
import { $, h, add, esc, pill } from './kit.js';
import { ROLES } from '../sim/items.js';
import { store } from '../core/util.js';
const K = 'historial', get = () => { const L = store.get(K, []); return Array.isArray(L) ? L : []; };
export const RES = { exito: ['Cumplida', 'ok'], parcial: ['Parcial', 'wa'], fracaso: ['Fallida', 'no'], fin: ['Extraídos', ''], limpio: ['Sector despejado', 'ok'], caido: ['Caído', 'no'] };
export const addRecord = (e) => store.set(K, [e, ...get()].slice(0, 80)); export const last = () => get()[0];
const mmss = (t) => `${(t / 60) | 0}:${String((t | 0) % 60).padStart(2, '0')}`;
export function paintRecord() {
  const L = get(), S = $('logS'), T = $('logL'), a = (k) => L.reduce((s, e) => s + (e[k] || 0), 0); S.innerHTML = T.innerHTML = '';
  const sh = a('sh'), hi = a('hi'), ok = L.filter((e) => ['exito', 'limpio'].includes(e.r)).length; add(S, h('div.big', [[L.length, 'Partidas'], [ok, 'Cumplidas'], [a('k'), 'Bajas propias'], [L.filter((e) => e.dead).length, 'Veces caído'], [sh ? Math.round(hi / sh * 100) + ' %' : '—', 'Precisión'], [mmss(a('t')), 'Tiempo en el terreno']].map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')));
  if (!L.length) { add(T, h('p.mu', 'Aquí quedará cada partida que termines.')); return; }
  add(T, h('table.tbl', '<tr><th>Fecha</th><th>Operación</th><th>Rol</th><th>Resultado</th><th>Tiempo</th><th>Bajas</th><th>Precisión</th><th>Equipo en pie</th></tr>' + L.map((e) => { const [t, c] = RES[e.r] || RES.fin; return `<tr><td>${new Date(e.at).toLocaleDateString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td><b>${esc(e.n)}</b>${e.m ? `<div class="mu">${esc(e.m)}</div>` : ''}</td><td>${ROLES[e.role] ? ROLES[e.role].name : ''}</td><td>${pill(t, c)}</td><td>${mmss(e.t)}</td><td>${e.k}</td><td>${e.sh ? Math.round(e.hi / e.sh * 100) + ' %' : '—'}</td><td>${esc(e.eq || '')}</td></tr>`; }).join('')), h('button.btn.sm.bad', { type: 'button', style: 'margin-top:var(--s4)', onclick: (e) => { const b = e.target; if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Pulsa otra vez para borrar todo'; return; } store.set(K, []); paintRecord(); } }, 'Borrar la hoja'));
}
