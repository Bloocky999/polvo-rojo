// Teatro de operaciones del menú: el territorio elegido, la situación que se conoce y la operación que se prepara.
// El anfitrión (o quien juega solo) decide; los invitados ven el mismo mapa con lo que el anfitrión les envía.
import { Territory } from '../world/territory.js';
import { War } from '../war/war.js';
import { plan } from '../war/ops.js';
import { Planner } from './warmap.js';
const VN = { humvee_gun: ['Humvee artillado', 'ametralladora M2'], humvee_cargo: ['Humvee de carga', 'seis plazas'], humvee_armor: ['Humvee blindado', 'aguanta fusilería'], technical: ['Technical', 'capturada'], truck: ['Camión', 'diez plazas'] };
const strip = (o) => ({ id: o.id, type: o.type, tn: o.tn, name: o.name, ctx: o.ctx, zone: o.zone, path: o.path, main: o.main, sec: o.sec, ins: o.ins, ext: o.ext, win: o.win, lose: o.lose, est: o.est });
export class Theatre {
  constructor(host, size) { this.size = size; this.pl = new Planner(host); this.pl.onChange = (s) => this.onChange && this.onChange(s); this.T = null; this.war = null; this.key = ''; }
  terr(seed) { if (!this.T || this.T.seed !== seed) this.T = new Territory(seed, this.size); return this.T; }
  // situación nueva, a partir de la semilla (partida suelta)
  fresh(seed, diff) { const k = 'n' + seed + diff; if (this.key === k) return; this.key = k; this.isCamp = false; this.use(War.create(this.terr(seed), { diff })); }
  camp(war, T, extra) { this.key = 'c'; this.T = T; this.isCamp = true; this.use(war, extra); }
  off() { this.key = ''; this.war = null; this.isCamp = false; }
  use(war, extra = 0) { this.war = war; this.ops = plan(war, 4, extra); this.view = war.view(); this.veh = war.vehs.filter((v) => v.pool && !v.dead && !v.away && !v.field).map((v) => ({ id: v.id, n: VN[v.type][0], t: v.hp < 0.6 ? 'averiado' : v.fuel < 0.25 ? 'poco combustible' : VN[v.type][1] })); this.sup = war.units.filter((u) => u.side === 0 && u.type !== 'gar' && war.ready(u)).map((u) => ({ id: u.id, n: u.name, c: war.able(u).length })); this.pl.lock = false; this.pl.set(this.T, this.view, this.ops, this.veh, { sup: 0 }, this.sup); }
  // lo que viaja a los invitados y lo que se usa al desplegar
  share() { const o = this.pl.op; return o && { seed: this.T.seed, v: this.view, o: strip(o), s: this.pl.sel, h: this.veh }; }
  show(m) { this.key = 'g'; this.war = null; this.terr(m.seed); this.pl.lock = true; this.view = m.v; this.pl.set(this.T, m.v, [m.o], m.h, m.s, []); }
  get start() { const o = this.pl.op, p = o && o.ins.find((q) => q.id === this.pl.sel.ins); return p ? { x: p.x, y: p.y, dir: p.dir, n: p.n } : null; }
  // guerra y operación tal y como se van a jugar (copia: el menú conserva la suya)
  deploy() { const S = this.pl.sel, w = this.war.save(); for (const v of w.vehs) if (v.pool) v.away = S.veh.includes(v.id) ? 0 : 1; return { war: w, op: JSON.parse(JSON.stringify(this.pl.op)), sel: JSON.parse(JSON.stringify(S)), start: this.start }; }
}
