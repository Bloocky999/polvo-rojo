// La gente de Falcon en Karzhán: quién va con los jugadores y quién espera en la base. Cada uno tiene nombre, experiencia y heridas que duran.
//   heridas    a quien cae y lo levantan le queda una herida: aguanta menos y apunta peor hasta que descansa. En la enfermería de una base se
//              cura en minutos y gasta suministros; andando con el equipo, muy despacio
//   relevos    los que esperan en la base ocupan el sitio de los heridos cuando se quiera, y son quienes relevan a un jugador que cae: con uno
//              libre se vuelve enseguida y gratis; sin nadie, se tarda más y cuesta material
//   gente      los pueblos que nos apoyan mandan voluntarios. Los muertos no vuelven
// Solo piensa en el anfitrión; se guarda en L.s.crew. La experiencia sigue en L.s.vet, por su nombre
import { dist, clamp } from '../core/util.js';
import { setVet, rankIx } from '../sim/vet.js';
import { SQUAD_MAX } from '../sim/items.js';
import { POOL } from '../sim/names.js';
export const CREW = 10, BED = 560, WALK = 2600, REST = 330; // gente en total · segundos para curar del todo: en cama y andando · descanso de quien ha relevado
const WANT = ['medic', 'mg', 'gren', 'dmr', 'assault', 'rifle'];
// los que salen al empezar una partida guardada, para que todas las máquinas los creen igual: [{ name, role, xp }]
export const team = (st, humans) => (st && st.crew && st.crew.L ? st.crew.L.filter((m) => m.t).slice(0, Math.max(0, SQUAD_MAX - humans)).map((m) => ({ name: m.n, role: m.r, xp: (st.vet || {})[m.n] || 0 })) : null);
export class Crew {
  constructor(L) { this.L = L; this.g = L.g; this.seen = new Map(); }
  get c() { return this.L.s.crew; } get all() { return this.c ? this.c.L : []; }
  by(n) { return this.all.find((m) => m.n === n) || null; } ai(m) { return this.g.squad.find((q) => q.name === m.n && q.a.alive) || null; }
  // la primera vez, quien haya salido y dos en la reserva
  begin() {
    const s = this.L.s, nu = !s.crew; if (nu) s.crew = { L: [], id: 1, dead: [], vol: 0 }; for (const q of this.g.squad) if (q.a.alive && !q.a.rec) { let m = this.by(q.name); if (!m) m = this.add(q.name, q.a.role, 1); m.t = 1; m.st = 'ok'; } for (const m of this.all) if (m.t && !this.ai(m)) { m.t = 0; m.st = m.w > 0.12 ? 'cama' : 'ok'; } if (nu) { this.hire(); this.hire(); } this.track();
  }
  add(n, r, t = 0) { const m = { id: this.c.id++, n, r, t, st: 'ok', w: 0, q: 0, k: 0 }; this.c.L.push(m); return m; }
  // uno más en la reserva. Trae el papel que falte
  hire() { if (!this.c || this.all.length >= CREW) return null; const used = new Set([...this.all.map((m) => m.n), ...this.c.dead.map((d) => d[0]), ...this.g.squad.map((q) => q.name)]), n = POOL.find((q) => !used.has(q)) || POOL.find((q) => !this.by(q)); if (!n) return null; const have = this.all.map((m) => m.r); return this.add(n, WANT.find((r) => !have.includes(r)) || WANT[this.all.length % WANT.length], 0); }
  free() { return this.all.filter((m) => !m.t && m.st === 'ok'); }
  // ---------------------------------------------------------------- cada medio segundo: heridas de los que van con el equipo
  track() {
    if (!this.c) return; for (const q of this.g.squad) { if (!q.a.alive || q.a.rec) continue; let m = this.by(q.name); if (!m) { if (!q.a.enl) continue; m = this.add(q.name, q.a.role, 1); } m.t = 1; if (m.r !== q.a.role) m.r = q.a.role; const H = q.a.health, down = q.a.downed; if (down && !this.seen.get(q)) { m.w = clamp(Math.max(m.w + 0.3, 0.6), 0, 1); this.L.push = 1; } this.seen.set(q, down ? 1 : 0); if (!down) for (const p in H.p) if (H.p[p] <= 0 && m.w < 0.4) { m.w = 0.4; this.L.push = 1; } this.limit(q, m); }
  }
  // lo que le quita la herida: un tercio de lo que aguanta y algo de puntería
  limit(q, m) { if (q.skill0 !== undefined || m.w) { setVet(q, q.xp || 0); if (m.w > 0.05) q.skill *= 1 - 0.3 * m.w; } if (m.w <= 0.05 || q.a.downed) return; const H = q.a.health; for (const p in H.p) { const top = H.max[p] * (1 - 0.38 * m.w); if (H.p[p] > top) H.p[p] = top; } }
  // ---------------------------------------------------------------- cada cinco segundos
  slow(dt) {
    const L = this.L, s = L.s; if (!this.c) return; for (const m of this.all) {
      if (m.w > 0 && m.t) m.w = Math.max(0, m.w - dt / WALK); if (m.t) continue;
      if (m.st === 'cama') { const med = s.res[0] >= 1; if (med) s.res[0] = Math.max(0, s.res[0] - dt * 0.022); m.w = Math.max(0, m.w - dt / BED * (med ? 1 : 0.35)); if (m.w < 0.02) { m.w = 0; m.st = 'ok'; L.push = 1; L.say(`${m.n} está recuperado y espera en la base`, 'ok'); } }
      else if (m.st === 'fuera') { m.q -= dt; if (m.q <= 0) { m.q = 0; m.st = 'ok'; L.push = 1; } }
    }
    // voluntarios: cuanta más gente nos apoya, antes llegan
    if (this.all.length < CREW) { let v = 0; for (const q of L.T.secs) if (L.town(q) && L.mine(q.id) && L.op(q.id) >= 0.55) v += q.t === 'capital' ? 2 : 1; this.c.vol += dt * v; if (this.c.vol > 2600) { this.c.vol = 0; const m = this.hire(); if (m) { L.push = 1; L.say(`${m.n} llega voluntario de los pueblos que nos apoyan. Espera en la base`, 'ok'); } } }
    // de vuelta con heridos: se recuerda una vez que ahí los pueden curar
    for (const m of this.all) { const q = m.t && m.w >= 0.35 && this.ai(m); if (!q || !L.fob(q.a.x, q.a.y, 45)) { if (m.t) m.told = m.w >= 0.35 ? m.told : 0; continue; } if (!m.told) { m.told = 1; L.say(`${m.n} está herido. Déjalo en la enfermería desde el mapa y llévate a otro`, 'info'); } }
  }
  // ---------------------------------------------------------------- cambios. Devuelve lo que hay que decir
  // to: 'team' (que venga) o 'base' (que se quede). f: la base donde está quien lo pide
  move(by, id, to, f) {
    const L = this.L, g = this.g, m = this.all.find((q) => q.id === id); if (!m) return ''; if (!f) return 'Los cambios se hacen en una base'; if (to === 'team') { if (m.t) return ''; if (m.st === 'fuera') return `${m.n} acaba de volver de un relevo y descansa`; if (g.squad.filter((q) => q.a.alive).length + g.humans.length >= SQUAD_MAX) return `Falcon está al completo: ${SQUAD_MAX} como mucho`; const p = g.zeus.spot(f.x + 3, f.y - 2); if (!p) return 'No hay sitio'; m.t = 1; m.st = 'ok'; const dead = g.squad.find((q) => !q.a.alive); if (dead) this.out(dead); L.enlist(m.n, m.r, p); const q = this.ai(m); if (q) this.limit(q, m); L.push = 1; return `${m.n} se une a vosotros${m.w > 0.3 ? ', aunque sigue herido' : ''}`; }
    const q = this.ai(m); if (!m.t || !q) return ''; if (q.a.downed) return `Primero hay que levantar a ${m.n}`; if (q.a.veh) return `${m.n} tiene que bajarse del vehículo`; if (dist(q.a.x, q.a.y, f.x, f.y) > 90) return `${m.n} no está en la base`; m.w = clamp(m.w + this.worn(q.a), 0, 1); m.t = 0; m.st = m.w > 0.12 ? 'cama' : 'ok'; m.told = 0; this.out(q); g.zeus.gone(q.a); L.push = 1; L.save?.(); return m.st === 'cama' ? `${m.n} se queda en la enfermería, unos ${this.mins(m)} min` : `${m.n} se queda en la base`;
  }
  // daño que traía sin contar la herida
  worn(a) { const H = a.health; let v = 0; for (const p in H.p) v = Math.max(v, 1 - Math.max(0, H.p[p]) / H.max[p]); return v > 0.42 ? (v - 0.38) * 0.6 : 0; }
  mins(m) { return m.st === 'fuera' ? Math.max(1, Math.ceil(m.q / 60)) : Math.max(1, Math.ceil(m.w * BED / (this.L.s.res[0] >= 1 ? 1 : 0.35) / 60)); }
  out(q) { const g = this.g; for (const L of [g.squad, g.ai, g.mates || [], g.fsq.members]) { const i = L.indexOf(q); if (i >= 0) L.splice(i, 1); } if (g.net) g.net.toReady({ t: 'licen', id: q.a.id }); this.seen.delete(q); }
  // ha muerto uno del equipo
  lost(q) { const m = this.by(q.name); if (!m || !this.c) return; this.c.L.splice(this.c.L.indexOf(m), 1); this.c.dead.push([m.n, this.L.where(q.a.x, q.a.y).replace(/^[, ]+/, '')]); if (this.c.dead.length > 30) this.c.dead.shift(); this.L.push = 1; const n = this.free().length; this.L.say(`${m.n} ha muerto${n ? `. ${n === 1 ? 'Queda uno' : `Quedan ${n}`} en la reserva` : '. No queda nadie en la reserva'}`, 'mal'); }
  // cae un jugador: ¿hay quien lo releve? Devuelve { t: segundos, n: nombre o '' }
  relief() { const m = this.c && this.free().sort((a, b) => rankIx(this.L.s.vet[b.n]) - rankIx(this.L.s.vet[a.n]))[0]; if (!m) return { t: 18, n: '' }; m.st = 'fuera'; m.q = REST; this.L.push = 1; return { t: 7, n: m.n }; }
  view() { return this.c ? { L: this.all.map((m) => { const q = m.t && this.ai(m); return [m.id, m.n, m.r, m.t, m.st, +m.w.toFixed(2), rankIx(this.L.s.vet[m.n]), m.t ? 0 : this.mins(m), q ? (q.a.downed ? 2 : 1) : 0]; }), dead: this.c.dead.slice(-8), max: SQUAD_MAX - this.g.humans.filter((h) => !h.gone).length } : null; }
}
