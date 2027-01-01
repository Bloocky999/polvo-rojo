// Volar instalaciones en Karzhán (polvorines, antenas, grupos electrógenos): colocar una carga con F, o un cohete, un mortero o varias granadas al lado.
// Las operaciones y las misiones de barrio traen sus propias cargas; aquí va todo lo demás, los alijos de los encargos incluidos.
import { PW } from './power.js';
import { CAT } from '../world/props.js';
import { dist, srnd as rnd } from '../core/util.js';
const T = 14, HURT = { rpg: 900, mine: 900, mort: 500, gl: 220, frag: 130 }, NAME = { ammo_dump: 'La munición', mast: 'La antena', genset: 'El grupo electrógeno' };
export class Demo {
  constructor(g) { this.g = g; g.demo = this; this.pre = 'demo'; this.L = []; this.N = []; this.nt = 0; }
  get auth() { return !this.g.net || this.g.net.isHost; }
  get on() { const V = this.g.warView; return !!(this.g.lib || (V && V.lib)); }
  each(f) { const g = this.g; for (const p of g.cellProp ? g.D.props : g.refs.values()) if (p && !p.broken && p.hp > 0 && CAT[p.type] && CAT[p.type].demo && !g.brokenIds.has(this.id(p))) f(p); }
  id(p) { return this.g.cellProp ? p.k ?? this.g.D.props.indexOf(p) : p.id; }
  // lo que ya es nuestro no se vuela
  ours(p) { const g = this.g, V = g.warView; if (!V || !V.lib) return false; if ((V.fobs || []).some((f) => dist(f.x, f.y, p.x, p.y) < 30)) return true; const S = g.terr && g.terr.secAt && g.terr.secAt(p.x, p.y, 8), q = S && (V.i || []).find((k) => k.id === S.id); return !!q && q.s === 0; }
  acts(a) {
    if (!this.on || a.veh || a.k9) return []; const g = this.g; if (g.time > this.nt || g.time < this.nt - 1) { this.nt = g.time + 0.4; this.N = []; this.each((p) => { if (Math.abs(p.x - a.x) < 9 && Math.abs(p.y - a.y) < 9 && !this.ours(p)) this.N.push(p); }); }
    return this.N.filter((p) => !p.broken && !g.brokenIds.has(p.id) && !this.L.some((c) => c.id === p.id)).map((p) => ({ id: 'demo' + p.id, x: p.x, y: p.y, r: 3.4, l: 'Colocar la carga', d: 3.4 }));
  }
  act(id, by) {
    const g = this.g, p = g.prop(+id.slice(4)); if (!this.auth || !this.on || !p || p.broken || !by.alive || by.downed || dist(p.x, p.y, by.x, by.y) > 4.6 || this.L.some((c) => c.id === p.id) || this.ours(p)) return '';
    const c = { id: p.id, t: g.time + T, x: p.x, y: p.y, by }; this.L.push(c); g.net?.send({ t: 'mecha', id: c.id }); g.audio?.play?.('gren_pin', p.x, p.y, { gain: 1, wet: 0.2 }); g.lib?.say(`Carga puesta: ${T} segundos. ¡Alejaos!`, 'mal'); return '';
  }
  apply(m) { this.L.push({ id: m.id, t: this.g.time + T, net: 1 }); }
  update() {
    const g = this.g; for (const c of this.L.slice()) { if (g.time < c.t) continue; this.L.splice(this.L.indexOf(c), 1); if (c.net) continue; for (const [dx, dy] of [[0, 0], [0.9, 0.4]]) g.explosives.explode(c.x + dx, c.y + dy, 0.6, c.by, 'rpg', undefined, 'c4'); const p = g.prop(c.id); if (p && !p.broken) this.burst(p, c.by); }
  }
  // una explosión cerca. La distancia se mide al borde del objeto, no al centro
  blast(x, y, kind, by) {
    if (!this.auth) return; const h = HURT[kind]; if (!h) return; const hit = []; this.each((p) => { if (Math.abs(p.x - x) > 7 || Math.abs(p.y - y) > 7) return; const C = CAT[p.type], c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), dx = x - p.x, dy = y - p.y, u = Math.max(0, Math.abs(dx * c + dy * s) - C.w / 2), v = Math.max(0, Math.abs(dy * c - dx * s) - C.d / 2), d = Math.hypot(u, v); if (d < 2.6) hit.push([p, h * (d < 0.9 ? 1 : 1 - (d - 0.9) / 2.2)]); });
    for (const [p, n] of hit) { if (p.hp0 === undefined) p.hp0 = p.hp; p.hp -= n; if (p.hp <= 0) this.burst(p, by); }
  }
  // revienta: y si es munición, sigue estallando un rato
  burst(p, by) {
    const g = this.g, k = this.id(p); if (p.broken || g.brokenIds.has(k)) return; g.breakProp(k); g.net?.send({ t: 'prop', k }); g.noise(p.x, p.y, 400, 'shot', by); if (NAME[p.type] && this.on && !(g.night && this.id(p) >= PW)) g.hud?.toast?.(`${NAME[p.type]} ha volado`);
    if (p.type === 'ammo_dump') for (let i = 0; i < 4; i++) g.later(0.25 + i * 0.45 + rnd(0, 0.3), () => g.explosives.explode(p.x + rnd(-1.5, 1.5), p.y + rnd(-1.2, 1.2), 0.5, by, i % 2 ? 'gl' : 'rpg', undefined, i % 2 ? undefined : 'cook'));
  }
}
