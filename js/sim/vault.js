// Saltar por encima de algo bajo (muro, sacos, jersey, macetero) o colarse por una ventana sin reja. Solo mira la rejilla del mundo, así que vale
// para cualquier mapa y para lo que se construya o se rompa durante la partida.
import { F_WIN, F_GLASS, F_DOOR } from '../world/grid.js';
const LOW = [0.3, 1.3], SILL = 1.15, GAP = 0.8, DEEP = 1.2, REACH = 0.62; // m: alturas que se saltan, alféizar más alto, hueco que hace falta, fondo y a qué distancia hay que estar
// qué hay en un punto: 0 libre · alto en m que hay que salvar · -1 no se pasa
function what(W, x, y, r) { const i = W.idx(x, y); if (i < 0) return -1; if (!W.block[i]) return 0; const f = W.flag[i]; if (f & F_DOOR) return -1; if (f & F_WIN) { if (r.nw || W.lo[i] > SILL || W.hi[i] - W.lo[i] < GAP) return -1; r.win = i; if (f & F_GLASS) r.glass = i; return Math.max(0.3, W.lo[i]); } if (W.hi[i] > W.lo[i]) return -1; return W.top[i] >= LOW[0] && W.top[i] <= LOW[1] ? W.top[i] : W.top[i] < LOW[0] ? 0.3 : -1; }
export const barred = (g, x, y) => { const hit = (p) => p && !p.broken && /^reja/.test(p.k || p.type) && Math.hypot(p.x - x, p.y - y) < 0.95; if (g.D.props && g.D.props.some(hit)) return true; for (const r of g.refs.values()) if (hit(r.view || r)) return true; return false; };
// reach, deep: a qué distancia y cuánto fondo; el perro, corriendo, lo ve venir y lo pasa de un salto
export function findVault(g, a, ang, reach = REACH, deep = DEEP) {
  const W = g.world, c = Math.cos(ang), s = Math.sin(ang), R = { h: 0, nw: !!g.case }; let s0 = -1, s1 = -1; for (let d = 0.1; d < reach + deep + 0.3; d += 0.06) { const h = what(W, a.x + c * d, a.y + s * d, R); if (h < 0) return null; if (h > 0) { if (s0 < 0) { if (d > reach) return null; s0 = d; } s1 = d; R.h = Math.max(R.h, h); } else if (s0 >= 0 && d - s1 > 0.3) break; } if (s0 < 0 || s1 - s0 > deep) return null;
  for (const o of [0.2, -0.2]) for (let d = s0; d <= s1; d += 0.06) if (what(W, a.x + c * d - s * o, a.y + s * d + c * o, R) < 0) return null;
  // dónde se cae: el primer sitio con hueco para el cuerpo
  for (let d = s1 + 0.32; d < s1 + 0.9; d += 0.08) { const x = a.x + c * d, y = a.y + s * d; let ok = true; W.rect(x - a.r, y - a.r, x + a.r, y + a.r, (i) => { if (W.block[i] && Math.hypot((W.cellX(i) + 0.5) / 8 - x, (W.cellY(i) + 0.5) / 8 - y) < a.r + 0.03) ok = false; }); if (!ok || x < 1 || y < 1 || x > W.wm - 1 || y > W.hm - 1 || (W.loadedAt && !W.loadedAt(x, y))) continue;
    if (g.vehicles.list.some((v) => { if (v.asleep || Math.hypot(v.x - x, v.y - y) > v.rad + 0.5) return false; const [u, w] = v.toLocal(x, y); return Math.abs(u) < v.def.L / 2 + 0.25 && Math.abs(w) < v.def.W / 2 + 0.25; })) return null;
    const mx = a.x + c * (s0 + s1) / 2, my = a.y + s * (s0 + s1) / 2; if (R.win !== undefined && barred(g, mx, my)) return { no: 'Tiene reja' }; return { x, y, h: R.h, win: R.win !== undefined, glass: R.glass, ang, d, s0 }; }
  return null;
}
export function vault(g, a, V, k = 1) {
  if (a.busy || a.downed || a.gun.reload >= 0 && a.act) return false; const x0 = a.x, y0 = a.y, dur = (V.win ? 1.05 : 0.62) * k * (0.75 + V.h * 0.35); if (V.glass !== undefined) g.breakGlassCell?.(V.glass);
  a.vx = a.vy = 0; a.sprint = a.ads = false; a.leanT = 0; a.act = { type: 'vault', two: 1, t: 0, dur, x0, y0, x: V.x, y: V.y, h: V.h, win: V.win, done: () => { a.x = a.px = V.x; a.y = a.py = V.y; if (!a.k9) g.audio?.foley('gear', a.x, a.y, 0.9); g.noise(a.x, a.y, V.win ? 12 : 9, 'step', a); } };
  if (!a.k9) g.audio?.foley('gear', a.x, a.y, 0.7); return true;
}
// el recorrido: se apoya, pasa por encima y cae al otro lado
export function vaultStep(a, dt) { const A = a.act, t = Math.min(1, A.t), k = A.run ? t : t < 0.22 ? t / 0.22 * 0.12 : 0.12 + 0.88 * (1 - Math.pow(1 - (t - 0.22) / 0.78, 1.7)); a.px = a.x; a.py = a.y; a.x = A.x0 + (A.x - A.x0) * k; a.y = A.y0 + (A.y - A.y0) * k; a.vx = (a.x - a.px) / Math.max(dt, 1e-3); a.vy = (a.y - a.py) / Math.max(dt, 1e-3); a.speed = Math.hypot(a.vx, a.vy); }
// en el anfitrión: el invitado que cruza una ventana con cristal lo rompe también para todos
export function guests(g) { const W = g.world; for (const h of g.humans) { if (!h.remote || !h.act || h.act.type !== 'vault' || g.time < (h.vgT || 0)) continue; h.vgT = g.time + 1; W.rect(h.x - 0.9, h.y - 0.9, h.x + 0.9, h.y + 0.9, (i) => { if (h.vgT > 0 && W.flag[i] & F_GLASS && W.flag[i] & F_WIN) { h.vgT = g.time + 1; g.breakGlassCell?.(i); } }); } }
