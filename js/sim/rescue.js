// Rescate en un barrio: alguien del pueblo está retenido en una de tres casas y no se sabe en cuál. Buscarlo, soltarlo, volver con él a la avenida
// mientras acude la milicia, aguantar hasta que entre el vehículo y salir en él. Lo que tiene en común con las demás misiones está en job.js.
import { dist } from '../core/util.js';
import { Job, cap, al, dirOf } from './job.js';
import { inR } from './jobShape.js';
export class Rescue extends Job {
  get de() { return this.who ? al('de ' + this.who) : ''; }
  get title() { return `Rescate ${this.de || 'fallido'}`; }
  get carry() { return this.lost || !this.a ? [] : [{ a: this.a, n: this.who }]; }
  get target() { return this.lost ? this.H[0] || this.ext : this.a; }
  get guards() { const r = this.homes.find((h) => h.real).r; return this.g.hostiles.filter((h) => h.a.alive && !h.a.downed && !h.a.asleep && inR(r, h.a.x, h.a.y, 0.5)); }
  begin() {
    const g = this.g, [x, y] = this.P.at, a = (this.a = this.person(x, y, { seed: (g.seed % 9973) + 11 })); this.real = this.homes.find((h) => h.real); this.guns();
    const w = !!a.kit.woman; this.w = w; this.who = w ? ['la doctora Haddad', 'la maestra Samira', 'la enfermera Nasrin'][g.seed % 3] : ['el doctor Nasser', 'el ingeniero Rahmani', 'el maestro Idris'][g.seed % 3]; this.lo = w ? 'la' : 'lo';
    this.say(al(`La milicia retiene a ${this.who}.`) + ' Está en una de estas tres casas y no sabemos en cuál. Los vecinos quizá sí.'); g.later(7, () => !this.done && this.say(`Si os oyen, avisarán a quien ${this.lo} vigila y tendréis poco tiempo. Id sin ruido mientras podáis.`));
  }
  // lo que cuenta un vecino: descarta una casa
  tip(a) { if (this.ph || this.found || this.done) return ''; const L = this.homes.filter((h) => !h.real && !h.s); if (!L.length || this.tips >= 2) return ''; const h = L.sort((p, q) => dist(...p.c, a.x, a.y) - dist(...q.c, a.x, a.y))[0]; this.tips++; h.s = 1; this.dirty = 1; return `En la casa que queda ${dirOf(h.c[0] - a.x, h.c[1] - a.y)} solo duermen ellos, allí no tienen a nadie. (${h.n}, descartada)`; }
  think(q) {
    const a = this.a, T = this.team; if (!a.alive && !this.lost) { this.lost = 1; this.fuse = null; this.say(`${cap(this.who)} ha muerto. Volved a la ${this.ext.n}: ya no hay nada que hacer aquí.`, 'mal'); if (this.ph < 1) { this.ph = 1; this.freeT = this.t; } }
    if (!this.lost) { this.alarm(q); if (this.ph === 0) this.search(T); } this.care();
  }
  // la milicia se entera: a partir de ahí hay prisa
  alarm(q) {
    const g = this.g; if (!this.loud) { if (this.heard(q)) { if (this.ph === 0) { this.fuse = this.L.fuse + (this.players < 2 ? 30 : 0); this.say(`Nos han oído. La milicia avisa a la casa: tenéis unos ${Math.round(this.fuse / 60)} minutos.`, 'mal'); } } return; }
    if (this.ph || this.fuse === null) return; const G = this.guards; if (!G.length) { this.clr = (this.clr || 0) + q; if (this.clr > 1.5) { this.fuse = null; this.calm = 1; } return; } this.clr = 0;
    if (this.fuse <= 45 && !this.warned) { this.warned = 1; this.say('Queda menos de un minuto. ¡Entrad ya!', 'mal'); }
    if (this.fuse <= 0) { const k = G.sort((p, r) => dist(p.a.x, p.a.y, this.a.x, this.a.y) - dist(r.a.x, r.a.y, this.a.x, this.a.y))[0].a; this.fuse = null; g.audio?.gunshot(k.gun.w.snd || k.gun.id, k.x, k.y, 1.4, false); g.noise(k.x, k.y, 120, 'shot', k); this.a.health.cause = 'ejecución'; this.a.health.dead = true; this.a.die(Math.atan2(this.a.y - k.y, this.a.x - k.x), k); }
  }
  search(T) {
    const g = this.g, a = this.a; for (const h of this.homes) { if (h.s) continue; for (const o of T) if (inR(h.r, o.x, o.y)) { h.in = 1; h.rooms.forEach((r, i) => inR(r, o.x, o.y) && h.seen.add(i)); } if (!h.real && h.seen.size >= Math.ceil(h.rooms.length * 0.6) && !g.hostiles.some((q) => q.a.alive && !q.a.downed && inR(h.r, q.a.x, q.a.y))) { h.s = 1; this.say(`${h.n} registrada: aquí no está.`); } }
    if (!this.found && T.some((o) => dist(o.x, o.y, a.x, a.y) < 13 && g.world.los(o.x, o.y, 1.5, a.x, a.y, 0.7))) { this.found = this.t; for (const h of this.homes) h.s = 1; this.say(`¡${this.w ? 'Es ella' : 'Es él'}! ${cap(this.who)} está en la ${this.real.n}. Soltad${this.lo}.`, 'bien'); }
  }
  // si le dan por el camino, hay que atenderlo antes de seguir
  care() { const a = this.a; if (this.ph < 1 || this.lost) return; if (a.downed && !this.hurt) { this.hurt = 1; this.say(al(`¡Le han dado a ${this.who}! Hay que atender${this.lo} o arrastrar${this.lo}.`), 'mal'); } else if (!a.downed) this.hurt = 0; }
  // ---------------------------------------------------------------- acciones (mantener F)
  acts() { const a = this.a; return !this.done && a && this.ph === 0 && a.alive ? [{ id: 'soltar', x: a.x, y: a.y, r: 1.9, l: al(`Soltar a ${this.who}`), d: 3 }] : []; }
  use(id, by) {
    const g = this.g; this.take(this.a, by, this.who); this.quiet = !this.loud; this.back(); this.free = this.t; this.freeT = this.t; for (const h of this.homes) h.s = 1; if (!this.found) this.found = this.t;
    this.say(`${cap(this.who)} va con vosotros. Volved a la ${this.ext.n}: el Humvee saldrá en cuanto lleguéis.`, 'bien'); g.later(6, () => !this.done && this.say('Se están moviendo por todo el barrio. Vienen a por vosotros.', 'mal')); this.relief('El segundo equipo entra por la avenida'); this.dirty = 1;
  }
  // ---------------------------------------------------------------- lo que se ve
  goals() {
    const a = this.a, who = this.who || 'el rehén', m = [{ id: 'busca', k: 'find', t: al(`Encontrar a ${who}`) + (this.found || this.ph ? '' : `: ${this.homes.filter((h) => !h.s).length === 1 ? 'queda una casa' : `quedan ${this.homes.filter((h) => !h.s).length} casas`}`), s: this.found || this.ph ? 1 : this.lost ? 2 : 0, cd: this.ph === 0 && !this.found && this.fuse > 0 ? Math.ceil(this.fuse) : undefined }];
    if (this.found || this.ph || this.lost) m.push({ id: 'soltar', k: 'free', t: this.free ? al(`Sacar de aquí a ${who}`) : al(`Soltar a ${who}`), s: this.lost ? 2 : this.out ? 1 : 0, x: a.x, y: a.y, cd: this.ph === 0 && this.fuse > 0 ? Math.ceil(this.fuse) : undefined }); if (this.ph) m.push(this.extGoal()); return m;
  }
  marks() { return this.found || this.ph ? [] : this.homes.filter((h) => !h.s).map((h) => ({ id: 'casa' + h.i, k: 'casa', n: h.n, t: h.n + ' por registrar', s: 0, x: h.c[0], y: h.c[1] })); }
  extra() { return this.a ? [{ id: 'calla', k: 'vivos', t: `Soltar${this.lo || 'lo'} antes de que salte la alarma`, s: this.free ? (this.quiet ? 1 : 2) : this.loud ? 2 : 0 }, ...super.extra()] : []; }
  result(left) { const W = cap(this.who || 'el rehén'); return this.out ? ['exito', `${W} está a salvo. ${this.close}`] : ['fracaso', this.lost ? `${W} no ha salido con vida. El equipo vuelve sin ${this.w ? 'ella' : 'él'}.` : `Ha caído todo el equipo. ${W} sigue en manos de la milicia.`]; }
}
