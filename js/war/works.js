// Obras de campaña de la milicia: trincheras, nidos, blindados enterrados, fosos de mortero, reductos y cortes de carretera. Se añaden al
// final de la situación inicial, con su propio azar, para que todo lo que ya existía quede igual; y a las campañas guardadas de antes
// se les añaden al cargarlas. Con ellas llega también la sección mecanizada, con un BMP-1.
import { RNG } from '../core/util.js';
import { INST } from './war.js';
export const WORKS = { trench: 'Trinchera', nest: 'Nido', dugin: 'Posición blindada', pit: 'Foso', redoubt: 'Reducto', block: 'Corte' };
export const SMALL = ['control', 'fort', 'obs', ...Object.keys(WORKS)]; // lo que no es una población ni una gran instalación
const KEEP = { recluta: 0.45, veterano: 0.62, elite: 1 };
export function fortify(w) {
  if (w.wk) return; w.wk = 1; const R0 = w.R, R = (w.R = new RNG((w.seed ^ 0x2b7e1516) >>> 0)), K = KEEP[w.diff] ?? 0.62, news = [];
  for (const p of w.T.posts) { if (!p.nu || w.insts.some((i) => i.post === p.id)) continue; const I = INST[p.kind], f = () => R.range(0.45, 0.95), c = Math.cos(p.dir), s = Math.sin(p.dir), h = { redoubt: 20, block: 20, dugin: 18 }[p.kind] || 15;
    const i = { id: w.id(), kind: p.kind, name: WORKS[p.kind] + ' ' + (p.id + 1), side: 1, x: p.x, y: p.y, r: [p.x - h, p.y - h, p.x + h, p.y + h], res: { ammo: Math.round(I.cap.ammo * f()), fuel: Math.round(I.cap.fuel * f()), med: Math.round(I.cap.med * f()), men: 0, parts: 1, build: 2 }, sec: 0, dmg: 0, gar: 0, hold: 0, cap: null, lost: 0, gone: false, post: p.id, gate: [[p.x + c * 26, p.y + s * 26]] };
    w.insts.push(i); news.push(i); const G = w.garrison(i, Math.max(p.kind === 'nest' ? 2 : p.kind === 'dugin' ? 4 : 3, Math.round(I.men * K))); if (p.kind === 'dugin') G.vehs.push(w.addVeh('bmp1', 1, i, { u: G.id, fix: 1 }).id); if (p.kind === 'redoubt') G.vehs.push(w.addVeh('technical', 1, i, { u: G.id, fix: 1 }).id);
    if (p.kind === 'pit') i.tube = { he: 26, dead: 0 }; if (R.chance(0.3)) w.intel[0].set('i' + i.id, { k: 'i' + i.id, x: i.x, y: i.y, err: 0, t: w.t - 600, src: 'Inteligencia', st: 'pos', n: Math.max(1, Math.round(G.men.length * R.range(0.6, 1.5))) }); }
  // sección mecanizada: tres de tripulación y la escuadra que va dentro
  const base = w.insts.find((i) => i.kind === 'base' && i.side === 1) || w.inst(w.hq[1]); if (base && base.side === 1) for (let k = 0; k < (w.diff === 'elite' ? 2 : 1); k++) { const u = w.raise('mec', 1, base, w.diff === 'recluta' ? 7 : w.diff === 'elite' ? 11 : 9, ['bmp1']); u.wait = R.range(60, 260); if (w.camp) w.camp.tpl[1].mec = (w.camp.tpl[1].mec || 0) + 1; }
  w.R = R0; w._links = null; return news;
}
