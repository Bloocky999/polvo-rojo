// Cartel de lo que se va a colocar: retrato a escala con su regla, qué lleva y para qué sirve. Se abre al pasar por una fila de Zeus.
import { h, add, icon, canvas, col } from './kit.js';
import { portrait, later } from '../render/portrait.js';
import { UNITS, GROUPS, VEHS, PROPS, COMPS, TOOLS, catalog } from '../sim/zeusCat.js';
import { BAG } from '../sim/resupply.js';
import { WEAPONS, AMMO } from '../sim/weapons.js';
import { VEHICLES as DEFS } from '../sim/vehicleDefs.js';
import { EMPK } from '../sim/emplacements.js';
import { CAT } from '../world/props.js';
import { SMP as MAT } from '../world/materials.js';
import { drawGunIcon } from './icons.js';
const PN = Object.fromEntries(PROPS.flatMap(([, L]) => L)), GUN = { rpg7: 'rpg' }, wn = (id) => (WEAPONS[GUN[id] || id] || WEAPONS[id] || {}).name || id.toUpperCase(), num = (v, d = 1) => v.toFixed(d).replace('.', ',').replace(/,0$/, '');
export const nameOf = (t, k) => ({ unit: UNITS, group: GROUPS, comp: COMPS, tool: TOOLS }[t]?.[k]?.n || VEHS[k] || PN[k] || k);
// miniatura para una fila: se dibuja cuando se ve
export function thumb(g, t, k, w = 46, hh = 30) { const c = h('canvas.zTh'); c.width = w * 2; c.height = hh * 2; c.style.width = w + 'px'; c.style.height = hh + 'px'; const o = new IntersectionObserver((E) => { if (!E.some((e) => e.isIntersecting)) return; o.disconnect(); later(() => { if (c.isConnected) c.getContext('2d').drawImage(portrait(g, t, k, w * 2, hh * 2), 0, 0); }); }); o.observe(c); return c; }
const tally = (L) => { const m = new Map(); for (const k of L) m.set(k, (m.get(k) || 0) + 1); return [...m]; };
// qué hay que saber de ello: [[dato, valor]]
function facts(t, k) {
  if (t === 'unit') { const U = UNITS[k]; if (U.dog) return [['Solo', 'Sigue al equipo, avisa de las bombas y muerde'], ['Llevándolo', 'Clic derecho huele, clic muerde, Espacio ladra']]; if (U.by) return [['Lleva', 'Nada'], ['Está', U.tied ? (U.hurt ? 'Atado y herido' : 'Atado: hay que soltarlo') : 'Suelto: se esconde o sale corriendo'], ['Cuenta', 'Como un civil más que asegurar']]; if (U.crim) return [['Arma', wn(U.w)], ['Chaleco', U.vest ? 'Sí' : 'No'], ['Si le gritáis', U.will < 0.2 ? 'Se entrega casi seguro' : U.will < 0.5 ? 'Lo normal es que ceda' : U.will < 0.72 ? 'Depende de cómo lo pilléis' : 'Casi nunca se rinde']]; if (U.u) return [['Arma', wn(U.w)], U.am ? ['Munición', 'Saquitos de goma'] : null, ['Papel', U.d]]; if (U.side === 2) return [['Lleva', 'Nada'], ['Hace', 'Vida de pueblo, y huye de los tiros']]; return [['Arma', wn(U.w)], U.am ? ['Munición', AMMO[U.am].name] : null, U.x ? ['Además', U.x === 'at4' ? `Un tubo ${AMMO[U.xa || 'at4heat'].name}` : 'RPG-7 con dos cohetes'] : null, U.r === 'ammo' ? ['Reparte', `${BAG} cargadores o cintas`] : null, U.gr ? ['Granadas', String(U.gr)] : null, U.lamp ? ['De noche', 'Hace la ronda con la linterna encendida'] : null, ['Papel', { leader: 'Manda a su grupo', gunner: 'Fuego de apoyo', dm: 'Tiro de precisión', ammo: 'Reabastece a los suyos', rpg: U.xa ? 'Contra gente a cubierto' : 'Contra vehículos' }[U.r] || (U.w === 'm1014' ? 'Entrar en casas' : 'Fusilero')]]; }
  if (t === 'veh') { const D = DEFS[k]; return [['Plazas', String(D.seats.length)], ['Armas', D.guns.length ? D.guns.map((q) => (q.coax ? 'Cañón de 73 mm y PKT' : wn(q.w))).join(', ') : 'Ninguna'], ['Protección', D.body.ifv ? 'Blindado, para la M2 de frente' : D.body.armor ? 'Blindado contra fusil' : 'Chapa: no para balas'], ['Peso', `${num(D.mass / 1000)} t`]]; }
  if (t === 'group') { const G = GROUPS[k]; return [G.v ? ['Vehículo', VEHS[G.v]] : null, ...tally((G.e || []).map((q) => q[0])).map(([q, n]) => [`${n} ×`, EMPK[q].n]), ...tally(G.u).map(([u, n]) => [`${n} ×`, UNITS[u].n])]; }
  if (t === 'comp') return tally(COMPS[k].L.map((q) => q[0])).map(([q, n]) => [`${n} ×`, PN[q] || (EMPK[q.slice(2)] || {}).n || q]);
  if (t === 'tool') return [TOOLS[k].r ? ['Alcance', `${num(TOOLS[k].r)} m alrededor`] : null];
  if (k.startsWith('e:')) { const E = EMPK[k.slice(2)]; return [['Uso', 'F para servirla'], ['Gira', '63° a cada lado'], ['Se recoge', E.port ? 'Sí, manteniendo F' : 'No']]; } if (k === 't:mort') return [['Granadas', '16 explosivas, 8 de humo, 6 de luz'], ['Uso', 'F, y apuntar en el mapa']]; if (k === 'n:trap') return [['Salta cuando', 'La hace saltar quien espera'], ['Se evita', 'Cortando el cable o con él fuera']]; if (k === 'n:mine') return [['Salta con', 'Vehículos'], ['Se ve', 'Solo si alguien la localiza']];
  if (k.startsWith('ev_')) return [['Cuenta', 'Como una prueba más del caso'], ['Se recoge', 'Con F']]; if (k === 'bomba') return [['Reloj', 'El del caso; si no hay, cinco minutos'], ['Se desactiva', 'Cortando el cable, con F']];
  const d = CAT[k], m = MAT[d.mat]; return [['Mide', `${num(d.w)} × ${num(d.circle ? d.w : d.d)} m, ${num(d.h)} de alto`], ['Cubre', d.h >= 1.6 ? 'De pie' : d.h >= 0.7 ? 'Agachado' : 'No cubre'], m && m.res ? ['Balas de fusil', m.res * Math.min(d.w, d.circle ? d.w : d.d) > 2100 ? 'Las para' : 'Lo atraviesan'] : null];
}
export class Preview {
  constructor(g) { this.g = g; this.el = h('aside#zPrev', { hidden: true }); document.getElementById('zPrev')?.remove(); document.body.append(this.el); }
  hide() { this.el.hidden = true; this.key = ''; }
  show(t, k, row, side) {
    const key = t + k, E = this.el; if (key !== this.key) { this.key = key; const W = 300, H = 188, F = facts(t, k).filter(Boolean), sd = t === 'unit' ? UNITS[k].side : t === 'group' ? GROUPS[k].side : t === 'veh' ? side : -1; E.textContent = ''; const guns = t === 'unit' && UNITS[k].side < 2 && !UNITS[k].dog ? [UNITS[k].w, UNITS[k].x && (GUN[UNITS[k].x] || UNITS[k].x)].filter(Boolean) : [];
      const pic = t === 'tool' ? this.tool(k, W, H) : canvas(W, H, (x) => { const p = portrait(this.g, t, k, W * 2, H * 2), m = p.z / 2; ground(x, W, H, m); x.drawImage(p, 0, 0, W, H); rule(x, W, H, m); });
      add(E, h('div.pvPic', pic), h('header', h('b', (t === 'veh' && catalog(this.g).vehs[k]) || nameOf(t, k)), sd >= 0 ? h('span.s' + sd, catalog(this.g).sides[sd]) : null), t === 'tool' ? h('p', TOOLS[k].s) : null, guns.length ? h('div.pvG', guns.map((id) => canvas(guns.length > 1 ? 128 : 190, 40, (x) => drawGunIcon(x, id, guns.length > 1 ? 128 : 190, 40, 0.01, (guns.length > 1 ? 128 : 190) / 1060)))) : null, h('dl', F.map(([a, b]) => [h('dt', a), h('dd', b)])));
    }
    E.hidden = false; const r = row.getBoundingClientRect(), H = E.offsetHeight, y = Math.max(56, Math.min(innerHeight - H - 10, r.top + r.height / 2 - H / 2)); E.style.top = y + 'px'; E.style.right = innerWidth - r.left + 10 + 'px'; E.style.setProperty('--at', r.top + r.height / 2 - y + 'px');
  }
  tool(k, W, H) { const T = TOOLS[k]; return h('div.pvT', { style: `width:${W}px;height:${H}px` }, h('i'), h('i'), h('i'), icon(T.i)); }
}
// arena con cuadrícula de un metro, y la regla
export function ground(x, W, H, m) { const g = x.createRadialGradient(W * 0.42, H * 0.4, 10, W / 2, H / 2, W * 0.7); g.addColorStop(0, '#d9b670'); g.addColorStop(1, '#a98446'); x.fillStyle = g; x.fillRect(0, 0, W, H); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? 'rgba(70,45,15,.16)' : 'rgba(255,240,200,.16)'; x.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r()); } if (m > 9) { x.strokeStyle = 'rgba(60,40,15,.16)'; x.lineWidth = 1; x.beginPath(); for (let a = W / 2 % m; a < W; a += m) { x.moveTo(a, 0); x.lineTo(a, H); } for (let b = H / 2 % m; b < H; b += m) { x.moveTo(0, b); x.lineTo(W, b); } x.stroke(); } }
function rule(x, W, H, m) { const v = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20].find((q) => q * m > 34) || 20, w = v * m; x.strokeStyle = 'rgba(20,16,8,.85)'; x.lineWidth = 2; x.beginPath(); x.moveTo(12, H - 16); x.lineTo(12, H - 11); x.lineTo(12 + w, H - 11); x.lineTo(12 + w, H - 16); x.stroke(); x.fillStyle = 'rgba(20,16,8,.9)'; x.font = "600 12px 'Saira Semi Condensed',sans-serif"; x.fillText(v < 1 ? `${v * 100} cm` : `${v} m`, 16, H - 17); void col; }
