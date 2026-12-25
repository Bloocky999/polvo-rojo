// La guerra del territorio, sin personajes ni celdas: quién hay, dónde, con qué, qué sabe cada bando y qué decide.
// Es un modelo de datos puro (se guarda entero en JSON) que avanza con tick(dt). Todo lo que ocurre lejos de los jugadores
// ocurre aquí; lo que ocurre cerca lo simulan los personajes de verdad y front.js devuelve el resultado a estas fichas.
// Nadie sale de la nada: cada soldado, vehículo, caja de munición y litro de combustible es una cantidad que existe,
// se mueve por la red de caminos y se gasta.
import { fortify } from './works.js';
import { CALLSIGNS, renamedUnit } from '../sim/names.js';
import * as Camp from './theatre.js';
import { RNG, clamp } from '../core/util.js';
import { layMines } from './minefields.js';

export const VER = 1;
export const KEEP = { recluta: 0.3, veterano: 0.45, elite: 1 };
const MOB = { recluta: 0.55, veterano: 0.75, elite: 1 };
// efectivos a plena fuerza de cada instalación, valor estratégico y lo que cabe en sus almacenes
export const INST = {
  town: { n: 'Población', men: 46, val: 5, cap: { ammo: 60, fuel: 600, med: 20 } }, village: { n: 'Aldea', men: 11, val: 2, cap: { ammo: 20, fuel: 150, med: 8 } },
  base: { n: 'Base militar', men: 25, val: 9, cap: { ammo: 120, fuel: 2400, med: 40 } }, depot: { n: 'Depósito logístico', men: 14, val: 7, cap: { ammo: 260, fuel: 6000, med: 90 } },
  comms: { n: 'Comunicaciones', men: 13, val: 6, cap: { ammo: 24, fuel: 400, med: 8 } }, industry: { n: 'Planta industrial', men: 13, val: 4, cap: { ammo: 24, fuel: 1200, med: 8 } },
  control: { n: 'Puesto de control', men: 6, val: 3, cap: { ammo: 14, fuel: 120, med: 5 } }, fort: { n: 'Posición fortificada', men: 8, val: 4, cap: { ammo: 24, fuel: 60, med: 6 } },
  trench: { n: 'Línea de trincheras', men: 9, val: 3, cap: { ammo: 16, fuel: 20, med: 5 } }, nest: { n: 'Nido de ametralladora', men: 4, val: 2, cap: { ammo: 10, fuel: 0, med: 3 } },
  dugin: { n: 'Blindado enterrado', men: 8, val: 4, cap: { ammo: 20, fuel: 300, med: 4 } }, pit: { n: 'Foso de mortero', men: 4, val: 3, cap: { ammo: 20, fuel: 0, med: 3 } },
  redoubt: { n: 'Reducto', men: 15, val: 6, cap: { ammo: 60, fuel: 500, med: 14 } }, block: { n: 'Corte de carretera', men: 6, val: 3, cap: { ammo: 12, fuel: 40, med: 4 } },
  obs: { n: 'Puesto de observación', men: 3, val: 2, cap: { ammo: 8, fuel: 0, med: 3 } }, fob: { n: 'Base avanzada', men: 0, val: 9, cap: { ammo: 200, fuel: 4000, med: 60 } },
};
export const UNIT = {
  gar: { n: 'Guarnición', sp: 0 }, inf: { n: 'Patrulla de infantería', sp: 1.2 }, recon: { n: 'Equipo de reconocimiento', sp: 1.35 }, asalto: { n: 'Grupo de asalto', sp: 1.5 }, sec: { n: 'Unidad de seguridad', sp: 1.2 },
  apoyo: { n: 'Equipo de armas de apoyo', sp: 1.1 }, mot: { n: 'Patrulla motorizada', sp: 9 }, mec: { n: 'Sección mecanizada', sp: 7.5 }, convoy: { n: 'Convoy logístico', sp: 7.5 }, qrf: { n: 'Unidad de refuerzo', sp: 9.5 },
};
export const FOOT = 1.35, GAP = 15; // m/s a pie; distancia entre vehículos de una columna
const POW = { akm: 1, ak74: 1, rpk: 1.7, pkm: 2.4, svd: 1.6, m4: 1.2, mk14: 1.6, m249: 2.3, rpg: 1.4, dshk: 4.5, m2: 5, grom: 6 };
const VARM = { technical: ['dshk', 1], truck: [null, 0.8], humvee_cargo: [null, 1.1], humvee_gun: ['m2', 1.6], humvee_armor: ['m2', 3.2], bmp1: ['grom', 4.5] };
export const CARGO = { ammo: 40, fuel: 700, med: 14, men: 4, parts: 4, build: 4 }; // lo que lleva un camión
const FUEL_KM = 9, H = 3600, hyp = Math.hypot;

export class War {
  constructor(T, o = {}) {
    this.T = T; this.v = VER; this.seed = (o.seed ?? T.seed) >>> 0; this.diff = o.diff || 'veterano'; this.t = 0; this.nid = 1; this.R = new RNG((this.seed ^ 0x3c6ef372) >>> 0);
    this.units = []; this.insts = []; this.vehs = []; this.mail = []; this.orders = []; this.log = []; this.intel = [new Map(), new Map()]; this.hq = [0, 0]; this.acc = 0; this.cmdT = [3, 2]; this.on = {}; this.near = null;
    this.live = new Set(); // unidades que ahora mismo son personajes de verdad
  }
  static create(T, o) { const w = new War(T, o); w.setup(); layMines(w); fortify(w); return w; }
  id() { return this.nid++; }
  emit(k, ...a) { (this.on[k] || []).forEach((f) => f(...a)); }
  unit(id) { return this.units.find((u) => u.id === id) || null; } inst(id) { return this.insts.find((i) => i.id === id) || null; } veh(id) { return this.vehs.find((v) => v.id === id) || null; }
  // ================================================================ situación inicial
  setup() {
    const T = this.T, R = this.R, K = KEEP[this.diff] ?? 0.45, M = MOB[this.diff] ?? 0.75;
    const put = (kind, name, x, y, r, o = {}) => { const c = INST[kind].cap, f = () => R.range(0.35, 0.9), i = Object.assign({ id: this.id(), kind, name, side: 1, x, y, r, res: { ammo: Math.round(c.ammo * f()), fuel: Math.round(c.fuel * f()), med: Math.round(c.med * f()), men: 0, parts: 0, build: 0 }, sec: 0, dmg: 0, gar: 0, hold: 0, cap: null, lost: 0, gone: false }, o); this.insts.push(i); return i; };
    for (const s of T.sites) put(s.inst || s.kind, s.name, (s.r[0] + s.r[2]) / 2, s.r[1] + s.ay, s.r.slice(), { site: s.id, gate: this.gates(s) });
    const PN = { control: 'Control', fort: 'Fortín', obs: 'Observación' }; for (const p of T.posts) if (!p.nu) put(p.kind, PN[p.kind] + ' ' + (p.id + 1), p.x, p.y, [p.x - 24, p.y - 24, p.x + 24, p.y + 24], { post: p.id, gate: [[p.x + Math.cos(p.dir) * 26, p.y + Math.sin(p.dir) * 26]] });
    const e = T.exits.e, fob = put('fob', 'Base avanzada Falcon', e.x - 30, e.y, [e.x - 90, e.y - 40, e.x, e.y + 40], { side: 0, gate: [[e.x - 40, e.y]] }); fob.res = { ammo: 160, fuel: 3200, med: 48, men: 12, parts: 20, build: 20 };
    const by = (k) => this.insts.filter((i) => i.kind === k && i.side === 1), base = by('base')[0] || by('town').sort((a, b) => a.x - b.x)[0], depot = by('depot')[0] || base, towns = by('town').sort((a, b) => a.x - b.x); this.hq = [fob.id, base.id];
    base.res.men = Math.round(14 * M); depot.res.men = Math.round(8 * M); depot.res.parts = 14; depot.res.build = 20; for (const k of ['ammo', 'fuel', 'med']) depot.res[k] = Math.round(INST[depot.kind].cap[k] * 0.8);
    // guarniciones
    for (const i of this.insts) if (i.side === 1) { const n = Math.max(1, Math.round(INST[i.kind].men * K)); this.garrison(i, n); }
    // unidades móviles: cuelgan de una instalación concreta
    const N = (n) => Math.max(2, Math.round(n * M)), many = this.diff === 'elite' ? 1 : 0, big = Math.max(1, (T.size / 1000) ** 2 * 0.8);
    const rep = (n, f) => { for (let k = 0; k < Math.round(n * big); k++) f(k); }, any = (L) => L[R.int(0, L.length - 1)];
    rep(2 + many, (k) => this.raise('inf', 1, towns[k % towns.length] || base, N(4))); rep(1, () => this.raise('recon', 1, any(towns.concat(base)), 2)); rep(1, () => this.raise('apoyo', 1, base, N(4))); rep(1, () => this.raise('sec', 1, depot, N(4)));
    rep(1 + many, (k) => this.raise('mot', 1, k ? towns[0] || base : base, N(6), ['technical', 'technical'])); rep(1, () => this.raise('convoy', 1, depot, N(8), ['technical', 'truck', 'truck', 'technical'])); rep(1, () => this.raise('qrf', 1, base, N(11), ['truck', 'technical'])); rep(1, () => this.raise('asalto', 1, base, N(9)));
    // fuerzas propias, además de Falcon
    this.raise('mot', 0, fob, 4, ['humvee_gun']); this.raise('inf', 0, fob, 4); this.raise('recon', 0, fob, 2); this.raise('qrf', 0, fob, 7, ['humvee_gun', 'humvee_cargo']);
    for (const t of ['humvee_gun', 'humvee_cargo', 'humvee_armor']) this.vehs.push(this.newVeh(t, 0, fob, { pool: 1 }));
    // lo que ya sabe cada bando: el enemigo conoce lo suyo; los tuyos, el mapa y poco más
    for (const i of this.insts) if (i.side === 1) { const pub = ['town', 'village', 'industry'].includes(i.kind), sab = pub || i.kind === 'base' || R.chance(0.35); if (sab) this.intel[0].set('i' + i.id, { k: 'i' + i.id, x: i.x, y: i.y, err: 0, t: -600, src: 'Inteligencia', st: pub ? 'est' : 'pos', n: Math.max(1, Math.round(this.able(this.unit(i.gar)).length * R.range(0.5, 1.6))) }); }
    this.intel[1].set('i' + fob.id, { k: 'i' + fob.id, x: fob.x, y: fob.y, err: 0, t: -600, src: 'Mando', st: 'est', n: 12 }); for (const u of this.units) u.wait = u.type === 'gar' ? 0 : R.range(5, u.type === 'convoy' ? 60 : 160);
  }
  // salidas a la red de caminos: a 16 m de la población por cada vía que llega
  gates(s) { const L = []; for (const v of [s.w, s.e]) for (const e of v.adj) { if (e.v.site === s) continue; const d = hyp(e.v.x - v.x, e.v.y - v.y) || 1, k = Math.min(1, 16 / d); L.push([v.x + (e.v.x - v.x) * k, v.y + (e.v.y - v.y) * k, Math.atan2(e.v.y - v.y, e.v.x - v.x)]); } return L.length ? L : [[s.e.x + 14, s.e.y, 0]]; }
  // toda unidad de tres o más lleva sanitario: un fusilero sin otra tarea (los que mandan, los del RPG y los de apoyo siguen en lo suyo)
  doc(u) { if (u.med1 || u.men.filter((m) => m.st < 2).length < (u.side ? 3 : 2)) return u; u.med1 = 1; if (u.men.some((m) => m.r === 'medic' && m.st < 2)) return u; const L = u.men.filter((m) => m.st === 0 && !m.r && /^(m4|akm|ak74)$/.test(m.w)), m = L[L.length - 1]; if (m) m.r = 'medic'; else { const q = u.men.find((k) => k.st === 0 && !k.r); if (q) { q.r = 'medic'; q.w = u.side ? 'akm' : 'm4'; } } return u; }
  // y las de cinco o más, municionero. Se lleva la bolsa llena cada vez que la unidad vuelve a casa
  mule(u) { if (u.amm1 || u.men.filter((m) => m.st < 2).length < 5) return u; u.amm1 = 1; if (u.men.some((m) => m.r === 'ammo' && m.st < 2)) return u; const m = u.men.find((q) => q.st === 0 && !q.r && /^(m4|akm|ak74)$/.test(q.w)); if (m) m.r = 'ammo'; return u; }
  // qué hace falta cubrir con un relevo
  lack(u) { const L = u.men.filter((m) => m.st < 2); return !L.some((m) => m.r === 'leader') ? 'leader' : L.length > 1 && !L.some((m) => m.r === 'medic') ? 'medic' : undefined; }
  man(w, r) { return { id: this.id(), w, r: r || '', st: 0, hp: 1 }; } // st: 0 en pie · 1 herido · 2 muerto · 3 desaparecido
  garrison(i, n, side = i.side) { const u = { id: this.id(), side, type: 'gar', name: 'Guarnición de ' + i.name, home: i.id, men: [], vehs: [], x: i.x, y: i.y, h: 0, st: 'home', n0: n, moral: 0.9, ammo: 1, med: 2, alert: 0, wait: 0, rep: { t: 0, x: i.x, y: i.y } }; for (let k = 0; k < n; k++) u.men.push(this.man(side ? (k % 5 === 4 ? 'pkm' : k % 2 ? 'ak74' : 'akm') : k % 4 === 3 ? 'm249' : 'm4', k === 0 ? 'leader' : undefined)); this.doc(u); if (i.kind === 'control' && side) u.vehs.push(this.addVeh('technical', side, i, { u: u.id, fix: 1 }).id); this.units.push(u); i.gar = u.id; return u; }
  newVeh(type, side, i, o = {}) { return Object.assign({ id: this.id(), type, side, x: i.gate[0][0], y: i.gate[0][1], h: 0, hp: 1, fuel: 0.85, dead: false, u: 0, load: null }, o); }
  addVeh(...a) { const v = this.newVeh(...a); this.vehs.push(v); return v; }
  raise(type, side, i, n, vt = []) {
    const R = this.R, NM = side ? ['Halcones', 'Lobos', 'Zorros', 'Cuervos', 'Víboras', 'Chacales', 'Buitres', 'Escorpiones', 'Linces', 'Erizos'] : CALLSIGNS, k = this.units.filter((u) => u.side === side && u.type !== 'gar').length;
    const u = { id: this.id(), side, type, name: (type === 'convoy' ? 'Convoy ' : '') + NM[(k + (side ? this.seed : 0)) % NM.length] + (k >= NM.length ? ' ' + (1 + ((k / NM.length) | 0)) : ''), home: i.id, men: [], vehs: [], x: i.gate[0][0], y: i.gate[0][1], h: 0, st: 'home', n0: n, moral: R.range(0.8, 1), ammo: 1, med: 2, alert: 0, rep: { t: 0, x: i.x, y: i.y }, wait: 20 };
    for (let q = 0; q < n; q++) { const w = side ? (type === 'recon' ? (q ? 'ak74' : 'svd') : type === 'apoyo' ? ['pkm', 'akm', 'pkm', 'rpk'][q % 4] : q % 5 === 3 ? 'pkm' : q % 5 === 1 && n > 2 ? 'rpk' : q % 3 === 2 ? 'ak74' : 'akm') : type === 'recon' ? (q ? 'm4' : 'mk14') : q % 4 === 3 ? 'm249' : 'm4'; const m = this.man(w, q === 0 ? 'leader' : undefined); if (side && ((type === 'apoyo' && q === 1) || ((type === 'qrf' || type === 'mec') && q === (type === 'mec' ? 4 : 2)) || (type === 'asalto' && q === 2))) m.r = 'rpg'; u.men.push(m); } this.mule(this.doc(u));
    for (const t of vt) u.vehs.push(this.addVeh(t, side, i, { u: u.id }).id); this.units.push(u); return u;
  }
  // ================================================================ consultas
  able(u) { return u ? u.men.filter((m) => m.st === 0) : []; }
  alive(u) { return u ? u.men.filter((m) => m.st < 2) : []; }
  wheels(u) { return u.vehs.map((id) => this.veh(id)).filter((v) => v && !v.dead && v.hp > 0.12 && v.fuel > 0.01); }
  motor(u) { return !!u.vehs.length && this.wheels(u).length > 0 && u.type !== 'gar'; }
  // sitio para todos en los vehículos que quedan
  seats(u) { return this.wheels(u).reduce((n, v) => n + ({ technical: 5, truck: 10, humvee_cargo: 8, bmp1: 11 }[v.type] || 5), 0); }
  power(u) { let p = 0; for (const m of u.men) if (m.st === 0) p += (POW[m.w] || 1) * (m.r === 'rpg' ? 1.3 : 1) * (0.4 + 0.6 * m.hp); for (const v of this.wheels(u)) { const g = VARM[v.type]; if (g && g[0]) p += POW[g[0]] * v.hp; } return p * (u.pw || 1) * (0.35 + 0.65 * clamp(u.moral, 0, 1)) * (u.ammo > 0.02 ? 1 : 0.15); }
  speed(u) { if (!this.motor(u)) return Math.min(FOOT, (UNIT[u.type].sp || FOOT) > 3 ? FOOT : UNIT[u.type].sp || FOOT); let s = UNIT[u.type].sp || 8; for (const v of this.wheels(u)) s = Math.min(s, (v.type === 'truck' ? 7.5 : v.type === 'humvee_armor' ? 8 : v.type === 'bmp1' ? 7.5 : 10) * (v.hp < 0.5 ? 0.6 : 1)); return s; }
  instAt(x, y, m = 0) { return this.insts.find((i) => x >= i.r[0] - m && x < i.r[2] + m && y >= i.r[1] - m && y < i.r[3] + m) || null; }
  ready(u) { return !u.dead && !u.fol && u.type !== 'gar' && !u.fight && this.able(u).length >= Math.max(2, u.n0 * 0.5) && u.ammo > 0.25 && u.moral > 0.35 && ['home', 'move', 'halt'].includes(u.st) && (!u.goal || ['patrol', 'back', 'hold'].includes(u.goal.k)); }
  // ¿hay radio entre ese punto y el mando? Sin centro de comunicaciones los avisos van a mano, y tardan
  radio(side) { const hq = this.inst(this.hq[side]); if (!hq || hq.side !== side) return 0.2; if (!side) return 1; const c = this.insts.filter((i) => i.kind === 'comms'); return !c.length || c.some((i) => i.side === side && i.dmg < 1 && !(this.camp && i.res.fuel < 1)) ? 1 : 0.2; }
  delay(side) { return this.radio(side) === 1 ? this.R.range(4, 11) : this.R.range(45, 110); }
  // zonas que un bando sabe peligrosas y procura no cruzar
  danger(side, gx, gy) { const L = []; for (const e of this.intel[side].values()) if (e.k[0] !== 'i' && this.conf(e) > 0.35 && hyp(e.x - gx, e.y - gy) > 140) L.push([e.x, e.y, 90]); for (const i of this.insts) if (i.side !== side && !i.gone && this.intel[side].has('i' + i.id) && hyp(i.x - gx, i.y - gy) > 140) L.push([i.x, i.y, Math.max(80, (i.r[2] - i.r[0]) / 2 + 40)]); return L; }
  path(u, x, y) { const mode = this.motor(u) ? 'wheels' : 'foot'; return this.T.route(u.x, u.y, x, y, mode, this.danger(u.side, x, y)); }
  len(L, x, y) { let n = 0; for (const p of L) { n += hyp(p[0] - x, p[1] - y); [x, y] = p; } return n; }
  eta(u, x, y) { const L = this.path(u, x, y); return L ? this.len(L, u.x, u.y) / this.speed(u) : 1e9; }
  // ================================================================ sucesos
  event(k, x, y, txt, o = {}) { const e = Object.assign({ id: this.id(), t: Math.round(this.t), k, x: Math.round(x), y: Math.round(y), txt, side: -1, see: 0 }, o); if (this.camp) { const z = this.insts.map((i) => [hyp(i.x - x, i.y - y), i.id]).sort((a, b) => a[0] - b[0])[0]; e.z = o.i || (z ? z[1] : 0); const mine = (q) => q && q.side === 0; e.rel = e.side === 0 || e.see || (o.u || []).some((id) => mine(this.unit(id))) || mine(this.inst(o.i)) ? 'confirmado' : this.units.some((q) => mine(q) && !q.dead && this.able(q).length && hyp(q.x - x, q.y - y) < 380) ? 'comunicado' : ''; } this.log.push(e); if (this.log.length > 400) this.log.splice(0, this.log.length - 400); this.emit('event', e); return e; }
  // ================================================================ información
  // e.st: cómo se supo: 'vis' visto por quien lo cuenta · 'com' contado por otra unidad · 'est' estimado · 'pos' sin confirmar
  conf(e) { const age = this.t - e.t, tau = e.k[0] === 'i' ? 5400 : e.k[0] === 'v' ? 300 : 200; return clamp((e.st === 'vis' ? 1 : e.st === 'com' ? 0.8 : e.st === 'est' ? 0.6 : 0.4) * Math.exp(-Math.max(0, age) / tau), 0, 1); }
  // etiqueta de fiabilidad para el mapa y para decidir
  label(e) { const age = this.t - e.t; if (e.k[0] === 'i') return e.st === 'pos' ? 'posible' : e.st === 'est' ? 'estimado' : age < 900 ? 'confirmado' : 'antiguo'; if (age > 90) return 'antiguo'; return e.st === 'vis' ? (age < 6 ? 'visual' : 'confirmado') : e.st === 'com' ? 'comunicado' : e.st === 'est' ? 'estimado' : 'posible'; }
  know(side, e) { const M = this.intel[side], o = M.get(e.k); if (o && o.t > e.t) return o; if (o && this.t - o.t < 12 && o.st === 'vis' && e.st !== 'vis') return o; const q = Object.assign({}, o, e); M.set(e.k, q); this.emit('intel', side, q, !o); return q; }
  forget() { for (const M of this.intel) for (const [k, e] of M) if (k[0] !== 'i' && this.t - e.t > 900) M.delete(k); }
  // una unidad ve algo: lo sabe ella al momento y el mando cuando llega el aviso
  spot(u, e) { u.ct = { x: e.x, y: e.y, t: this.t }; u.alert = 1; const last = (u.told || (u.told = {}))[e.k] ?? -99; if (this.t - last < 20) return; u.told[e.k] = this.t; const lead = u.men.find((m) => m.r === 'leader' && m.st < 2), d = this.delay(u.side) * (lead ? 1 : 2.5), a = this.R.range(0, 6.28), er = this.R.range(4, 22); this.mail.push({ t: this.t + d, side: u.side, u: u.id, e: Object.assign({}, e, { x: e.x + Math.cos(a) * er, y: e.y + Math.sin(a) * er, err: er, st: 'com', src: u.name, t: this.t }) }); }
  asContact(o, st = 'vis') { return { k: 'u' + o.id, x: o.x, y: o.y, err: 0, t: this.t, st, n: Math.max(1, this.able(o).length), ty: o.type, mot: this.motor(o) ? 1 : 0 }; }
  // un ruido (disparos, explosión) que llega lejos: se sabe que ha pasado algo, no qué
  noise(x, y, r, side) { for (const u of this.units) { if (u.dead || u.side === side || this.live.has(u.id) || hyp(u.x - x, u.y - y) > r) continue; const c = Math.round(x / 80) + ',' + Math.round(y / 80), er = 30, a = this.R.range(0, 6.28); this.spot(u, { k: 'n' + c, x: x + Math.cos(a) * er, y: y + Math.sin(a) * er, err: er, t: this.t, st: 'pos', n: 0 }); const m = this.mail[this.mail.length - 1]; if (m && m.e.k === 'n' + c) m.e.st = 'pos'; } }
  // ================================================================ órdenes
  order(u, goal, d = this.delay(u.side)) { u.exp = this.t + d; this.orders.push({ t: this.t + d, u: u.id, goal }); }
  go(u, goal) {
    const L = this.path(u, goal.x, goal.y); if (!L) { if (this.motor(u)) return false; return false; } u.goal = goal; u.route = L; u.ri = 0; u.st = 'move'; u.wait = 0; u.gT = this.t; this.emit('order', u, goal); return true;
  }
  back(u) { u.ext = 0; let h = this.inst(u.home); if (!h || h.side !== u.side || h.gone) { h = this.insts.filter((i) => i.side === u.side && !i.gone).sort((a, b) => hyp(a.x - u.x, a.y - u.y) - hyp(b.x - u.x, b.y - u.y))[0]; if (!h) return false; u.home = h.id; } const g = h.gate.slice().sort((a, b) => hyp(a[0] - u.x, a[1] - u.y) - hyp(b[0] - u.x, b[1] - u.y))[0]; return this.go(u, { k: 'back', x: g[0], y: g[1], inst: h.id }); }
  // ================================================================ paso
  // dt: segundos. Lo que está cerca de los jugadores (near) se calcula cada 0,5 s; lo lejano, cada 2 s con el tiempo acumulado
  tick(dt) {
    this.t += dt; this.acc += dt; const far = this.acc >= 2; let adt = 0; if (far) { adt = this.acc; this.acc = 0; }
    for (let k = this.mail.length - 1; k >= 0; k--) { const m = this.mail[k]; if (this.t < m.t) continue; this.mail.splice(k, 1); this.know(m.side, m.e); this.react(m.side, m.e, this.unit(m.u)); }
    for (let k = this.orders.length - 1; k >= 0; k--) { const o = this.orders[k]; if (this.t < o.t) continue; this.orders.splice(k, 1); const u = this.unit(o.u), ok = u && !u.dead && !u.fight && this.able(u).length > 1 && this.go(u, o.goal); if (!ok && o.goal.inst) { const i = this.inst(o.goal.inst); if (i && i.help === o.u) i.help = 0; } }
    for (const u of this.units) { if (u.dead) continue; const L2 = this.near ? this.near(u.x, u.y) : false; u.lvl = this.live.has(u.id) ? 1 : L2 ? 2 : 3; if (u.lvl === 1) { this.care(u, dt); continue; } if (u.lvl === 2) this.step(u, dt); else if (far) this.step(u, adt); }
    if (far) { this.clash(adt); this.control(adt); this.forget(); if (this.camp) Camp.campaignTick(this, adt); }
    for (const s of [0, 1]) { this.cmdT[s] -= dt; if (this.cmdT[s] <= 0) { this.cmdT[s] = 5; this.command(s); } }
  }
  care(u, dt) { if (!u.fight) u.moral = Math.min(1, u.moral + dt * 0.0006); if (!u.dead && !this.alive(u).length) this.kill(u); else if (this.able(u).length && this.t - u.rep.t > 60) u.rep = { t: this.t, x: u.x, y: u.y }; }
  step(u, dt) {
    if (!this.alive(u).length) { this.kill(u); return; } if (this.t - u.rep.t > 60 && this.able(u).length) u.rep = { t: this.t, x: u.x, y: u.y }; if (u.fight && !u.broke) return; u.alert = Math.max(0, u.alert - dt / 240); u.moral = Math.min(1, u.moral + dt * 0.0006);
    if (u.st === 'move') this.advance(u, dt); else if (u.st === 'halt') { u.wait -= dt; if (u.wait <= 0) this.next(u); } else if (u.st === 'home') { u.wait -= dt; this.refit(u, dt); }
  }
  // avance por la red de caminos; el combustible se gasta de verdad y sin él se sigue a pie
  advance(u, dt) {
    const mot = this.motor(u), v = this.speed(u), h = this.instAt(u.x, u.y); let d = v * dt; if (mot) { for (const q of this.wheels(u)) q.fuel = Math.max(0, q.fuel - d / 1000 * (this.camp ? 2.2 : FUEL_KM) / 95); } if (h && h.side !== u.side && !h.gone && mot && !['asalto', 'qrf', 'recon'].includes(u.type)) d *= 0.6;
    while (d > 0 && u.route && u.ri < u.route.length) { const p = u.route[u.ri], q = hyp(p[0] - u.x, p[1] - u.y); if (q <= d) { u.x = p[0]; u.y = p[1]; d -= q; u.ri++; } else { u.h = Math.atan2(p[1] - u.y, p[0] - u.x); u.x += (p[0] - u.x) / q * d; u.y += (p[1] - u.y) / q * d; d = 0; } }
    this.trail(u); if (!u.route || u.ri >= u.route.length) this.arrive(u);
  }
  // cada vehículo, detrás del anterior y sobre el camino recorrido
  trail(u) { const W = this.wheels(u); W.forEach((v, k) => { const p = this.behind(u, k * GAP); v.x = p[0]; v.y = p[1]; v.h = p[2]; }); }
  behind(u, d) { let x = u.x, y = u.y, h = u.h, k = (u.ri || 0) - 1; const L = u.route || []; while (d > 0 && k >= 0) { const p = L[k], q = hyp(p[0] - x, p[1] - y); if (q > 0.01) h = Math.atan2(y - p[1], x - p[0]); if (q >= d) return [x + (p[0] - x) / q * d, y + (p[1] - y) / q * d, h]; d -= q; [x, y] = p; k--; } return [x - Math.cos(h) * d, y - Math.sin(h) * d, h]; }
  kill(u) { if (u.dead) return; u.dead = true; u.st = 'dead'; u.fight = 0; const i = u.type === 'gar' && this.inst(u.home); if (i && i.gar === u.id) i.gar = 0; this.event('baja', u.x, u.y, `${u.name} ha dejado de existir como unidad`, { side: u.side, u: [u.id] }); this.emit('dead', u); }
  arrive(u) {
    const g = u.goal, i = g && g.inst ? this.inst(g.inst) : null; u.route = null; u.ri = 0; if (!g) { u.st = 'halt'; u.wait = 5; return; } this.emit('arrive', u, g);
    if (g.k === 'back') { u.st = 'home'; u.goal = null; u.home = g.inst; u.wait = this.R.range(60, 200) * (this.pace || 1); return; }
    if (g.k === 'supply') { if (i && i.side === u.side) this.unload(u, i); u.st = 'halt'; u.wait = 40; return; }
    if (g.k === 'leave') { Camp.gone(this, u); return; }
    if (g.k === 'patrol') { u.st = 'halt'; u.wait = this.R.range(12, 45); const near = this.instAt(u.x, u.y, 40); if (near && near.side === u.side) near.vis = this.t; return; }
    if (g.k === 'recon') { u.st = 'halt'; u.wait = 45; return; }
    if (g.k === 'take' || g.k === 'hold' || g.k === 'help') { u.st = 'halt'; u.wait = g.k === 'help' ? 240 : g.k === 'hold' ? 400 : 120; return; }
    u.st = 'halt'; u.wait = this.R.range(40, 90); // investigar, cortar carretera
  }
  next(u) { // al terminar una parada
    const g = u.goal; if (u.ext && g && g.k === 'supply') { Camp.leaving(this, u); return; } if (g && g.k === 'recon') { const i = this.inst(g.inst); if (i) this.scout(u, i); }
    if (g && (g.k === 'invest' || g.k === 'help')) { const i = g.inst && this.inst(g.inst); if (i && i.help === u.id) i.help = 0; }
    if (g && g.k === 'take') { const i = this.inst(g.inst); if (i && i.side === u.side && !i.gar) { if (this.motor(u) && this.able(u).length > 3) this.split(u, i); else if (!this.motor(u)) { this.merge(u, i); return; } } if (i && i.help === u.id) i.help = 0; }
    if (g && g.k === 'patrol' && g.legs > 0 && u.ammo > 0.3 && this.patrol(u, g.legs - 1)) return; if (!this.back(u)) { u.st = 'halt'; u.wait = 60; }
  }
  scout(u, i) { const G = this.unit(i.gar), n = G ? this.able(G).length : 0; this.mail.push({ t: this.t + this.delay(u.side), side: u.side, u: u.id, e: { k: 'i' + i.id, x: i.x, y: i.y, err: 0, t: this.t, st: 'vis', src: u.name, n: Math.max(0, Math.round(n * this.R.range(0.8, 1.2))), res: 1 } }); for (const o of this.units) if (!o.dead && o.side !== u.side && o.type !== 'gar' && hyp(o.x - i.x, o.y - i.y) < 160) this.spot(u, this.asContact(o)); }
  // deja un destacamento de guarnición y el resto sigue
  split(u, i, n = Math.max(2, Math.min(4, Math.floor(this.able(u).length / 3)))) { const L = this.able(u).filter((m) => m.r !== 'leader' && m.r !== 'rpg' && m.r !== 'medic').slice(0, n); if (!L.length) return null; const G = { id: this.id(), side: u.side, type: 'gar', name: 'Guarnición de ' + i.name, home: i.id, men: L, vehs: [], x: i.x, y: i.y, h: 0, st: 'home', n0: L.length, moral: u.moral, ammo: u.ammo, med: 1, alert: 0, wait: 0, rep: { t: this.t, x: i.x, y: i.y } }; this.doc(G); u.men = u.men.filter((m) => !L.includes(m)); u.n0 = Math.max(2, u.n0 - L.length); this.units.push(G); i.gar = G.id; i.gone = false; i.help = 0; this.emit('split', u, G, L); this.event('ocupa', i.x, i.y, `${u.name} deja ${L.length} hombres en ${i.name}`, { side: u.side, i: i.id }); return G; }
  // una unidad se queda de guarnición
  merge(u, i) { if (i.gar) { const G = this.unit(i.gar); if (G && !G.dead) { G.men.push(...u.men); G.n0 += this.able(u).length; u.men = []; u.dead = true; u.st = 'dead'; this.emit('merge', u, G); return G; } } u.type = 'gar'; u.home = i.id; u.st = 'home'; u.goal = null; u.x = i.x; u.y = i.y; u.n0 = this.able(u).length; u.name = 'Guarnición de ' + i.name; for (const id of u.vehs) { const v = this.veh(id); if (v) v.u = 0; } u.vehs = []; i.gar = u.id; i.gone = false; this.emit('garrison', u, i); return u; }
  // en casa: munición, combustible, curas, repuestos y relevos salen del almacén de la instalación
  refit(u, dt) {
    const i = this.inst(u.home); if (!i || i.side !== u.side) { if (!this.back(u)) return; return; } const S = i.res, k = dt / H; if (u.ammo < 1 && S.ammo > 0) { const need = Math.min((1 - u.ammo) * u.n0 * 0.5, k * 60, S.ammo); S.ammo -= need; u.ammo = Math.min(1, u.ammo + need / (u.n0 * 0.5)); if (u.ammo > 0.9 && !this.live.has(u.id)) for (const m of u.men) m.am = undefined; }
    for (const id of u.vehs) { const v = this.veh(id); if (!v || v.dead) continue; if (v.fuel < 0.95 && S.fuel > 0) { const q = Math.min((0.95 - v.fuel) * 95, k * 900, S.fuel); S.fuel -= q; v.fuel += q / 95; } if (v.hp < 1 && S.parts > 0) { const q = Math.min(1 - v.hp, k * 0.5); v.hp += q; S.parts = Math.max(0, S.parts - q * 6); } }
    for (const m of u.men) if (m.st === 1) { if (S.med > 0) { m.hp += k * 0.12; m.H = null; S.med = Math.max(0, S.med - k * 0.15); if (m.hp >= 0.75) { m.st = 0; m.hp = 0.75; } } } else if (m.st === 0 && m.hp < 1) { m.hp = Math.min(1, m.hp + k * 0.05); if (m.hp > 0.9) m.H = null; }
    if (!this.live.has(u.id) && !u.men.some((m) => m.r === 'medic' && m.st < 2)) { u.med1 = 0; this.doc(u); } // si el suyo ha muerto, otro coge la mochila al volver a casa
    if (!this.live.has(u.id)) { if (!u.men.some((m) => m.r === 'ammo' && m.st < 2)) { u.amm1 = 0; this.mule(u); } if (S.ammo > 0) for (const m of u.men) if (m.bag !== undefined) m.bag = undefined; }
    if (u.type !== 'gar' && this.alive(u).length < u.n0 && S.men >= 1 && !this.live.has(u.id)) { u.repl = (u.repl || 0) + k; if (u.repl > 0.5) { u.repl = 0; S.men--; u.men = u.men.filter((m) => m.st < 2); u.men.push(this.man(u.side ? 'akm' : 'm4', this.lack(u))); } }
  }
  load(u, i) { const T = this.wheels(u).filter((v) => v.type === 'truck' || v.type === 'humvee_cargo'); let any = false; for (const v of T) { v.load = v.load || {}; for (const k in CARGO) { const q = Math.min(CARGO[k] - (v.load[k] || 0), k === 'men' ? Math.max(0, i.res.men - 2) : (this.camp ? Math.max(0, i.res[k] - (INST[i.kind].cap[k] || 0) * 0.15) : i.res[k]) * 0.5); if (q > 0) { const n = k === 'men' ? Math.floor(q) : Math.round(q); v.load[k] = (v.load[k] || 0) + n; i.res[k] -= n; any = any || n > 0; } } } return any; }
  unload(u, i) { const got = {}; const cap = INST[i.kind].cap; for (const v of this.wheels(u)) if (v.load) for (const k in v.load) { const room = k === 'men' && !this.camp ? 6 : k === 'men' || cap[k] === undefined ? Math.max(0, Camp.capOf(i, k) - i.res[k]) : Math.max(0, cap[k] - i.res[k]), q = Math.min(v.load[k], room); i.res[k] += q; v.load[k] -= q; got[k] = (got[k] || 0) + q; } const G = this.unit(i.gar); if (G && !this.live.has(G.id)) while (i.res.men >= 1 && this.able(G).length < G.n0) { i.res.men--; G.men.push(this.man(G.side ? 'akm' : 'm4', this.lack(G) === 'medic' ? 'medic' : undefined)); } const t = Object.entries(got).filter(([, q]) => q > 0).map(([k, q]) => `${Math.round(q)} ${Camp.GOODS[k]}`); if (t.length) this.event('convoy', i.x, i.y, `${u.name} descarga en ${i.name}: ${t.join(', ')}`, { side: u.side, u: [u.id], i: i.id }); i.sup = 0; this.emit('unload', u, i); }
  // ================================================================ decisiones del mando
  pick(side, x, y, types, min = 2) { let best = null; for (const u of this.units) { if (u.side !== side || !types.includes(u.type) || !this.ready(u) || u.exp > this.t || this.orders.some((o) => o.u === u.id) || this.able(u).length < min) continue; const e = this.eta(u, x, y) * (u.type === 'qrf' ? 0.7 : 1); if (e < 1500 && (!best || e < best.e)) best = { u, e }; } return best; }
  // aviso recibido: ¿quién acude? Solo alguien que exista, esté libre y pueda llegar
  react(side, e, from) {
    if (e.k[0] === 'i') return; if (from && from.broke) return; const i = this.insts.find((q) => q.side === side && e.x > q.r[0] - 70 && e.x < q.r[2] + 70 && e.y > q.r[1] - 70 && e.y < q.r[3] + 70); if (i) i.sec = this.t;
    const key = i ? i : from; if (!key || (key.help && this.unit(key.help) && !this.unit(key.help).dead) || this.t - (key.ask ?? -999) < 90) return; if (!i && e.st === 'pos' && this.R.chance(0.5)) return; key.ask = this.t;
    // no acude todo el mundo al mismo sitio: se cuenta a quien ya está allí o va de camino
    const max = side ? { recluta: 1, veterano: 2, elite: 4 }[this.diff] ?? 2 : 2, near = this.units.filter((u) => !u.dead && u.side === side && u.type !== 'gar' && u !== from && ((u.goal && u.goal.tx !== undefined && u.st !== 'home' && hyp(u.goal.tx - e.x, u.goal.ty - e.y) < 260) || (u.fight && hyp(u.x - e.x, u.y - e.y) < 200))).length + this.orders.filter((o) => o.goal.tx !== undefined && hyp(o.goal.tx - e.x, o.goal.ty - e.y) < 260 && this.unit(o.u)?.side === side).length; if (near >= max) return;
    const strong = i || (from && from.type === 'convoy'), p = this.pick(side, e.x, e.y, strong ? ['qrf', 'mec', 'asalto', 'mot'] : ['mot', 'inf', 'sec', 'qrf']); if (!p || (from && p.u === from)) { if (this.t - (key.sr ?? -9999) > 600) this.event('sinrefuerzos', e.x, e.y, `${from ? from.name : i.name} pide apoyo y no hay nadie libre`, { side }); key.sr = this.t; return; }
    key.help = p.u.id; const g = { k: strong ? 'help' : 'invest', x: i ? i.gate[0][0] : e.x, y: i ? i.gate[0][1] : e.y, inst: i ? i.id : 0, tx: e.x, ty: e.y }; if (i && i.gate[1] && hyp(i.gate[1][0] - p.u.x, i.gate[1][1] - p.u.y) < hyp(i.gate[0][0] - p.u.x, i.gate[0][1] - p.u.y)) { g.x = i.gate[1][0]; g.y = i.gate[1][1]; } this.order(p.u, g);
    this.event('refuerzo', e.x, e.y, `${p.u.name} acude en apoyo de ${i ? i.name : from.name} (${Math.round(p.e / 60 * 10) / 10} min)`, { side, u: [p.u.id], i: i ? i.id : 0 });
    // y se corta la carretera por donde puede escapar quien ataca
    if (side && strong) { const c = this.pick(side, e.x, e.y, ['sec', 'inf'], 2); if (c && c.u !== p.u) { const V = this.T.V.filter((v) => v.adj.length > 2 && hyp(v.x - e.x, v.y - e.y) > 90 && hyp(v.x - e.x, v.y - e.y) < 320); if (V.length) { const v = V[this.R.int(0, V.length - 1)]; this.order(c.u, { k: 'hold', x: v.x, y: v.y, block: 1 }); this.event('corte', v.x, v.y, `${c.u.name} corta la carretera`, { side, u: [c.u.id] }); } } }
  }
  command(side) {
    const R = this.R, U = this.units.filter((u) => u.side === side), I = this.insts.filter((i) => i.side === side), hq = this.inst(this.hq[side]);
    if (!hq || hq.side !== side) { const n = I.filter((i) => !i.gone && i.gar).sort((a, b) => INST[b.kind].val - INST[a.kind].val)[0]; if (n) { this.hq[side] = n.id; this.event('mando', n.x, n.y, `El mando se traslada a ${n.name}`, { side }); } }
    // quien no da novedades: a los dos minutos y medio se le da por perdido y se manda a mirar
    for (const u of U) if (u.dead && !u.seen && this.t - u.rep.t > 150) { u.seen = 1; if (u.type === 'gar') { const i = this.inst(u.home); if (i && i.side !== side) continue; } const p = this.pick(side, u.rep.x, u.rep.y, ['mot', 'inf', 'sec', 'recon']); this.event('perdida', u.rep.x, u.rep.y, `Se pierde el contacto con ${u.name}`, { side, u: [u.id] }); if (p) this.order(p.u, { k: 'invest', x: u.rep.x, y: u.rep.y, tx: u.rep.x, ty: u.rep.y }); }
    for (const u of U) { if (u.dead || u.st !== 'home' || u.wait > 0 || u.fight || u.exp > this.t || u.type === 'gar') continue; if (this.able(u).length < Math.max(2, u.n0 * 0.45) || u.ammo < 0.3) { u.wait = 120; continue; }
      if (u.type === 'convoy') { const d = this.inst(u.home), L = I.filter((i) => i !== d && !i.gone && i.gar && !['obs', 'nest', 'pit'].includes(i.kind)).map((i) => { const c = INST[i.kind].cap; return [i.res.ammo / Math.max(1, c.ammo) + i.res.fuel / Math.max(1, c.fuel) + i.res.med / Math.max(1, c.med) - INST[i.kind].val * 0.06 + (this.t - (i.supT ?? -9999) < (this.camp ? 3600 : 600) ? 5 : 0), i]; }).sort((a, b) => a[0] - b[0]); let sent = false; for (const [q, i] of L.slice(0, 4)) { if (q > (this.camp ? 2.3 : 2.6)) break; const g = { k: 'supply', x: i.gate[0][0], y: i.gate[0][1], inst: i.id }, P = this.path(u, g.x, g.y); if (!P || this.cut(side, P, i)) continue; if (this.load(u, d) && this.go(u, g)) { i.supT = this.t; sent = true; if (!this.camp || !side) this.event('convoy', u.x, u.y, `${u.name} sale hacia ${i.name}`, { side, u: [u.id], i: i.id }); break; } } if (!sent) u.wait = 90 * (this.pace || 1); continue; }
      if (u.type === 'inf' || u.type === 'mot' || u.type === 'mec') { if (!this.patrol(u, R.int(1, 3))) u.wait = 60; continue; }
      if (u.type === 'recon') { const E = this.insts.filter((i) => i.side !== side && !i.gone).map((i) => [hyp(i.x - u.x, i.y - u.y) + R.range(0, 400) + (this.intel[side].get('i' + i.id)?.st === 'vis' ? 600 : 0), i]).sort((a, b) => a[0] - b[0]); const i = E[0] && E[0][1]; if (i) { const a = Math.atan2(u.y - i.y, u.x - i.x), r = 60 + (i.r[2] - i.r[0]) / 2; if (!this.go(u, { k: 'recon', x: clamp(i.x + Math.cos(a) * r, 10, this.T.size - 10), y: clamp(i.y + Math.sin(a) * r, 10, this.T.size - 10), inst: i.id })) u.wait = 90; } else u.wait = 300; continue; }
      u.wait = 30; }
    // recuperar lo perdido, si hay con qué
    for (const i of this.insts) if (i.side !== side && i.kind !== 'fob' && !i.help && (i.own === side || i.gone) && this.t - (i.try ?? -999) > 240 && this.t - i.lost > 60) { i.try = this.t; const G = this.unit(i.gar), foe = this.intel[side].get('i' + i.id), n = foe && this.conf(foe) > 0.3 ? foe.n : 4, p = this.pick(side, i.gate[0][0], i.gate[0][1], i.gone && !G ? ['sec', 'asalto', 'inf'] : ['asalto', 'qrf'], 3); if (p && this.power(p.u) > n * 0.8) { i.help = p.u.id; this.order(p.u, { k: 'take', x: i.x, y: i.y, inst: i.id }); this.event('contraataque', i.x, i.y, `${p.u.name} sale a recuperar ${i.name}`, { side, u: [p.u.id], i: i.id }); } }
    // instalaciones propias vacías: alguien tiene que ocuparlas
    for (const i of I) if (!i.gar && i.kind !== 'fob' && !i.help && this.t - (i.try ?? -999) > 200) { i.try = this.t; const p = this.pick(side, i.gate[0][0], i.gate[0][1], ['sec', 'inf', 'asalto', 'qrf'], 2); if (p) { i.help = p.u.id; this.order(p.u, { k: 'take', x: i.x, y: i.y, inst: i.id }); } }
    for (const i of this.insts) if (i.help) { const u = this.unit(i.help); if (!u || u.dead || (u.st === 'home' && !this.orders.some((o) => o.u === u.id))) i.help = 0; }
  }
  // ¿pasa la ruta por una instalación del otro bando?
  cut(side, L, but, m = 12) { return this.insts.some((i) => i !== but && i.side !== side && !i.gone && L.some((p) => p[0] > i.r[0] - m && p[0] < i.r[2] + m && p[1] > i.r[1] - m && p[1] < i.r[3] + m)); }
  // siguiente tramo de una patrulla: a otra instalación o a un cruce, al azar pero nunca dos veces seguidas lo mismo
  patrol(u, legs) {
    const R = this.R, P = []; for (const i of this.insts) if (i.side === u.side && !i.gone) for (const g of i.gate) P.push([g[0], g[1], i.id]); const fob = this.camp && u.side ? this.insts.find((i) => i.kind === 'fob') : null; for (const v of this.T.V) if (v.adj.length > 2) P.push([v.x, v.y, 0]);
    const mx = this.motor(u) ? 900 : u.side ? 420 : 260, L = P.filter((p) => { const d = hyp(p[0] - u.x, p[1] - u.y); return d > 60 && d < mx && p[0] + ':' + p[1] !== u.lastP; }); for (let k = 0; k < 4 && L.length; k++) { const p = L.splice(R.int(0, L.length - 1), 1)[0], q = this.path(u, p[0], p[1]); if (!q || this.cut(u.side, q, null, 120) || (fob && q.some((r) => hyp(r[0] - fob.x, r[1] - fob.y) < 230))) continue; u.lastP = p[0] + ':' + p[1]; return this.go(u, { k: 'patrol', x: p[0], y: p[1], inst: p[2], legs }); } return false;
  }
  // ================================================================ choques lejos de los jugadores
  range(u) { return u.type === 'gar' ? 0 : this.motor(u) ? 170 : 130; }
  gap(a, b) { const i = a.type === 'gar' && this.inst(a.home), j = b.type === 'gar' && this.inst(b.home), d = (r, x, y) => hyp(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3])); return i && j ? 1e9 : i ? d(i.r, b.x, b.y) : j ? d(j.r, a.x, a.y) : hyp(a.x - b.x, a.y - b.y); }
  clash(dt) {
    const A = this.units.filter((u) => !u.dead && u.side === 0 && !this.live.has(u.id)), B = this.units.filter((u) => !u.dead && u.side === 1 && !this.live.has(u.id)), F = new Map(); for (const u of [...A, ...B]) u.was = u.fight, u.fight = 0;
    for (const a of A) for (const b of B) { const d = this.gap(a, b), R0 = a.type === 'gar' || b.type === 'gar' ? 95 : Math.max(this.range(a), this.range(b)), rc = (a.type === 'recon' && !a.was) || (b.type === 'recon' && !b.was); if (d > (a.broke || b.broke ? 95 : R0) || !this.able(a).length || !this.able(b).length) continue; /* con todos heridos ya no combate: antes gastaba al otro la munición sin fin */ const o = a.x > b.x ? 1 : 0; // vista: cuanto más cerca y más grande, antes
      const pa = (a.was || b.was ? 1 : dt * 0.05 * (1.2 - d / R0) * (rc ? 0.25 : 1)); if (!this.R.chance(Math.min(1, pa))) continue; this.spot(a, this.asContact(b)); this.spot(b, this.asContact(a)); if (rc && d > 60) continue; if (!a.was && !b.was) this.event('combate', (a.x + b.x) / 2, (a.y + b.y) / 2, `Combate entre ${a.name} y ${b.name}`, { u: [a.id, b.id] }); a.fight = b.fight = 1; F.set(a, (F.get(a) || []).concat(b)); F.set(b, (F.get(b) || []).concat(a)); }
    const hits = []; for (const [u, L] of F) { const p = this.power(u) / L.length; for (const o of L) hits.push([o, p, u]); u.ammo = Math.max(0, u.ammo - dt / 420); }
    for (const [o, p, by] of hits) { const cov = o.type === 'gar' ? 2.4 * (1 + 0.22 * (this.inst(o.home)?.fort || 0)) : o.st === 'halt' ? 1.4 : 1; let q = p * 0.0045 * dt / cov; while (q > 0) { if (this.R.chance(Math.min(1, q))) this.wound(o, by); q -= 1; } }
    for (const u of F.keys()) { if (u.dead) continue; const n = this.able(u).length; if (!this.alive(u).length) { this.kill(u); continue; } if ((n < u.n0 * 0.4 || u.moral < 0.25 || u.ammo < 0.12) && !u.broke) { u.broke = this.t; u.fight = 0; this.rout(u); } } for (const u of [...A, ...B]) { if (u.broke && this.t - u.broke > 200) u.broke = 0; delete u.was; if (!u.fight && u.st === 'move' && !u.route) this.back(u); }
  }
  wound(o, by) { const W = this.wheels(o), at = by.men.some((m) => m.st === 0 && m.r === 'rpg') || this.wheels(by).some((v) => VARM[v.type] && VARM[v.type][0]); if (W.length && this.R.chance(at ? 0.35 : 0.12)) { const v = W[this.R.int(0, W.length - 1)]; v.hp = Math.max(0, v.hp - this.R.range(0.15, 0.5) / (VARM[v.type] ? VARM[v.type][1] : 1)); if (v.hp <= 0.12) { v.dead = true; this.event('vehiculo', v.x, v.y, `${o.name} pierde un vehículo`, { side: o.side, u: [o.id] }); } return; } const L = this.able(o); if (!L.length) return; const m = L[this.R.int(0, L.length - 1)]; if (this.R.chance(0.4)) { m.st = 2; m.hp = 0; } else { m.st = 1; m.hp = this.R.range(0.15, 0.45); } o.moral -= 0.9 / Math.max(3, o.n0); }
  // la unidad se rompe: se retira con lo que le queda
  rout(u) { this.event('retirada', u.x, u.y, `${u.name} se retira`, { side: u.side, u: [u.id] }); if (u.type === 'gar') { const i = this.inst(u.home); if (i) { i.gar = 0; i.gone = true; i.own = u.side; i.lost = this.t; } u.type = 'inf'; u.name = 'Restos de ' + (i ? i.name : u.name); u.home = 0; } u.moral = Math.max(u.moral, 0.35); u.fight = 0; if (!this.back(u)) { for (const m of u.men) if (m.st < 2) m.st = 3; this.kill(u); } }
  // ================================================================ control del terreno
  // presence(i): personas en pie de cada bando dentro (las cuenta front.js si son personajes de verdad)
  inside(i) { const n = this.presence ? this.presence(i) : [0, 0]; for (const u of this.units) { if (u.dead || this.live.has(u.id)) continue; const a = this.able(u).length; if (u.type === 'gar' ? u.home === i.id : hyp(Math.max(i.r[0] - u.x, 0, u.x - i.r[2]), Math.max(i.r[1] - u.y, 0, u.y - i.r[3])) < 25 && u.goal?.k !== 'recon') n[u.side] += a; } return n; }
  control(dt) {
    for (const i of this.insts) { if (i.kind === 'fob' && !(i.fall && this.camp && this.t > 48 * H && this.units.some((u) => u.side === 1 && !u.dead && u.goal && u.goal.k === 'take' && u.goal.inst === i.id))) continue; const n = this.inside(i), foe = 1 - i.side, G = this.unit(i.gar), own = n[i.side], few = !G || own <= Math.floor(G.n0 * 0.15); i.n = n; if (n[foe] > 0 && own > 0) i.sec = this.t;
      if (n[foe] > 0 && few && n[foe] > own) { i.hold += dt; if (i.hold > 15) this.take(i, foe); } else i.hold = 0; if (!i.gar && !own && !n[foe] && !i.gone && i.kind !== 'fob') { i.gone = true; i.own = i.side; i.lost = this.t; } }
  }
  take(i, side) { const old = i.side, G = this.unit(i.gar); i.own = old; i.side = side; i.hold = 0; i.lost = this.t; i.gone = false; i.help = 0; i.gar = 0; if (G && !G.dead) { this.rout(G); i.gone = false; } this.event('control', i.x, i.y, `${i.name} cambia de manos: ahora la controla ${side ? 'la milicia' : 'tu fuerza'}`, { side, i: i.id, see: 1 }); for (const s of [0, 1]) this.know(s, { k: 'i' + i.id, x: i.x, y: i.y, err: 0, t: this.t, st: s === side ? 'vis' : 'com', src: 'Mando', n: 0 }); this.emit('control', i, old); }
  // sabotaje de lo que hace útil a la instalación
  sabotage(i, by = 0) { if (i.dmg >= 1) return; i.dmg = 1; const S = i.res; if (i.kind === 'depot' || i.kind === 'base') { S.ammo = Math.round(S.ammo * 0.15); S.fuel = Math.round(S.fuel * 0.4); } this.event('sabotaje', i.x, i.y, `${i.name}: ${i.kind === 'comms' ? 'el mástil de comunicaciones cae' : i.kind === 'industry' ? 'la planta se queda sin energía' : 'arden sus reservas'}`, { side: by, i: i.id, see: 1 }); this.emit('sabotage', i); }
  // ================================================================ guardar y cargar
  // lo que sabe el bando propio: es lo único que llega al mapa, al menú y a los invitados
  view() {
    const w = this, r1 = (v) => Math.round(v), L = []; for (const e of w.intel[0].values()) { const c = w.conf(e); if (c < 0.06 && e.k[0] !== 'i') continue; const i = e.k[0] === 'i' && w.inst(+e.k.slice(1)); if (i && i.side === 0) continue; L.push({ k: e.k, x: r1(e.x), y: r1(e.y), er: r1(e.err || 0), a: r1(w.t - e.t), l: w.label(e), n: e.n || 0, ty: i ? i.kind : e.ty || '', nm: i ? i.name : '', m: e.mot || 0, s: e.src || '' }); }
    return { ...this.situation(), t: r1(w.t), c: L, i: w.insts.filter((i) => i.side === 0 || i.own === 0).map((i) => ({ id: i.id, k: i.kind, n: i.name, s: i.side, x: r1(i.x), y: r1(i.y), g: i.gar ? w.able(w.unit(i.gar)).length : 0, th: w.t - i.sec < 60 && i.sec > 0 ? 1 : 0 })), u: w.units.filter((u) => u.side === 0 && !u.dead && u.type !== 'gar').map((u) => { const lv = w.live.has(u.id); return { id: u.id, n: u.name, ty: u.type, x: r1(lv ? u.x : u.rep.x), y: r1(lv ? u.y : u.rep.y), a: lv ? 0 : r1(w.t - u.rep.t), c: w.able(u).length, g: u.fight ? 'fight' : u.fol ? 'fol' : u.goal ? u.goal.k : u.st, f: u.fol ? 1 : undefined, v: w.motor(u) ? 1 : undefined }; }), o: null, rd: w.radio(1) };
  }
  // en campaña, además, el estado de cada zona y por dónde se abastecen las posiciones propias (se recalcula cada pocos segundos)
  situation() { if (!this.camp) return {}; const n = this.insts.reduce((s, i) => s + i.side * 7 + (i.gone ? 3 : 0) + i.dmg, 0); if (!this._sit || Math.abs(this.t - this._sit.t) > 8 || this._sit.n !== n) this._sit = { t: this.t, n, z: Camp.zones(this), ln: Camp.supplyLines(this) }; return { z: this._sit.z, ln: this._sit.ln }; }
  save() { const { v, seed, diff, t, nid, units, insts, vehs, mail, orders, log, hq, acc, cmdT, camp, mines, mood, wk } = this; return JSON.parse(JSON.stringify({ v, seed, diff, t, nid, units, insts, vehs, mail, orders, log, hq, acc, cmdT, camp, mines, mood, wk, docs: 1, rng: this.R.s, intel: this.intel.map((m) => [...m.values()]) })); }
  static load(T, d) { const w = new War(T, d); for (const k of ['v', 't', 'nid', 'units', 'insts', 'vehs', 'mail', 'orders', 'log', 'hq', 'acc', 'cmdT', 'camp', 'mines', 'mood', 'wk']) if (d[k] !== undefined) w[k] = JSON.parse(JSON.stringify(d[k])); for (const u of w.units) if (u.side === 0) u.name = renamedUnit(u.name); w.R.s = d.rng; w.intel = d.intel.map((L) => new Map(L.map((e) => [e.k, e]))); if (!w.mines) layMines(w); if (!d.docs) for (const u of w.units) if (!u.dead) w.doc(u); fortify(w); return w; }
}
