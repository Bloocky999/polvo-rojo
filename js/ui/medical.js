// Curas. No es una pantalla aparte: es la columna del cuerpo en el inventario (Tab la enseña; H la abre con quien más lo necesita delante). El
// material se arrastra de donde se lleve hasta la zona herida y se ve puesto: la venda, el torniquete, la férula. Doble clic en un objeto lo
// pone donde más falta haga y Espacio trata todo lo urgente seguido. Se puede atender a cualquiera que esté al lado.
import { arena } from '../core/arena.js';
import { treatPlan } from '../sim/ai.js';
import { ITEMS } from '../sim/items.js';
import { Body, ZN, znOf } from './body.js';
import { h } from './kit.js';
const PART = Object.keys(ZN), WR = { bandage: 1, hemostatic: 1, ifak: 1, splint: 4 };
export class MedicalUI {
  constructor(game) {
    this.g = game; this.zone = null; this.patient = null; this.queue = []; this.hov = null; this.body = new Body({ pick: (z) => { this.zone = z; this.paint(); }, hover: (z) => { this.hov = z; this.paint(); } });
    this.pats = h('div.medPats'); this.vit = h('div.medVit'); this.say = h('p.medSay'); this.go = h('button.btn.pri.medGo', { type: 'button', onclick: () => this.auto() }); this.el = h('div.medCol', this.pats, this.body.el, this.say, this.vit, this.go); this.k = '';
    arena.on(window, 'keydown', (e) => { if (this.host && this.host.open && e.code === 'Space') { e.preventDefault(); this.auto(); } });
  }
  get host() { return this.g.invUI; } get open() { return !!(this.host && this.host.open && this.host.med); }
  patients() { const a = this.g.player.a, L = [a]; for (const m of this.g.mates || this.g.squad) if (m.a.alive && Math.hypot(m.a.x - a.x, m.a.y - a.y) < 2.4) L.push(m.a); if (this.g.warView && this.g.warView.city) for (const o of this.g.actors) if (o.hostage && o.alive && !o.captive && Math.hypot(o.x - a.x, o.y - a.y) < 2.4) L.push(o); return L; }
  // gravedad para decidir a quién se atiende primero: caído > hemorragia grave > hemorragia > fractura o daño
  static sev(o) { const H = o.health; return !o.alive ? 0 : o.downed ? 4 : H.bleeds.some((b) => b.heavy) ? 3 : H.bleeds.length ? 2 : H.frac.size ? 1 : Object.keys(H.p).some((k) => H.p[k] < H.max[k] * 0.6) ? 0.5 : 0; }
  // el compañero cercano que más lo necesita; tú primero solo si lo tuyo es al menos igual de grave
  bestPatient() { const a = this.g.player.a, me = MedicalUI.sev(a); let best = null, bs = 0; for (const o of this.patients()) { if (o === a) continue; const s2 = MedicalUI.sev(o); if (s2 > bs) { bs = s2; best = o; } } return best && bs > me ? best : a; }
  nameOf(o) { if (o === this.g.player.a) return 'Tú'; const m = (this.g.mates || this.g.squad).find((q) => q.a === o); return m ? m.name : o.hostage ? 'El rehén' : '—'; }
  plan() { const P = this.patient; return P ? treatPlan(P.health, this.g.player.a.inv, { down: P.downed }) : null; }
  // ---------------------------------------------------------------- abrir y cerrar (lo hace el inventario)
  show(pref, who) { this.host.show(null, { med: 1, who }); void pref; }
  hide() { if (this.host.open) this.host.hide(); }
  begin(who) { this.patient = who || this.bestPatient(); const p = this.plan(); this.zone = p ? p.part : null; this.note = ''; this.k = ''; this.paint(); }
  end() { this.queue.length = 0; this.chain = false; this.body.aim(null); }
  swap(o) { this.patient = o; this.queue.length = 0; const p = this.plan(); this.zone = p ? p.part : null; this.note = ''; this.k = ''; this.paint(); }
  // ---------------------------------------------------------------- poner algo
  // 0 no vale, 1 vale, 2 es lo que más falta hace
  fits(med, z) { const p = this.plan(); return p && p.med === med && p.part === z ? 2 : this.patient.health.canTreat(med, z).ok ? 1 : 0; }
  // dónde pondría un objeto quien sabe: lo urgente primero
  best(med) { const H = this.patient.health, p = this.plan(); if (p && p.med === med) return p.part; const s = (z) => (H.heavy(z) ? 8 : 0) + (H.light(z) ? 4 : 0) + (H.frac.has(z) ? 2 : 0) + 1 - Math.max(0, H.p[z]) / H.max[z]; return PART.filter((z) => H.canTreat(med, z).ok).sort((a, b) => s(b) - s(a))[0] || null; }
  why(med, z) { return this.patient.health.canTreat(med, z).why || ''; }
  // it: el objeto que se ha soltado, si lo hay
  apply(med, z, it) {
    const a = this.g.player.a, P = this.patient, meds = a.inv.meds(), M = meds[med]; if (!M || M.n <= 0) { this.tell(`No te queda: ${ITEMS[med] ? ITEMS[med].name.toLowerCase() : med}`); return; } const part = z || this.best(med) || 'thorax', c = P.health.canTreat(med, part); if (!c.ok) { this.tell(c.why); return; }
    if (a.busy) { if (this.queue.length < 4) { this.queue.push({ med, z: part, P, it }); this.tell(`Después: ${ITEMS[med].short.toLowerCase()} en ${znOf(P)[part].toLowerCase()}`); } return; }
    this.zone = part; this.now = { part, med, P }; const use = it && M.items.includes(it) ? it : M.items[0]; a.startTreat(P, use, part, (msg) => {  this.now = null; this.tell(`${this.nameOf(P)}: ${msg}`); if (P.revived && P !== a) { P.revived = false; this.tell(`${this.nameOf(P)} se levanta`); } this.k = ''; this.host.render(); }); this.k = ''; this.host.render();
  }
  tell(t) { this.note = t ? t.replace(/^./, (c) => c.toUpperCase()) : ''; this.noteT = performance.now() + 4200; this.k = ''; this.paint(); }
  // Espacio: trata todo lo urgente seguido hasta que no quede nada o se acabe el material; otra pulsación lo detiene
  auto() { if (this.chain) { this.chain = false; this.tell('Tratamiento detenido'); return; } this.chain = true; this.next(); }
  next() { const a = this.g.player.a; if (a.busy) return; const p = this.plan(); if (!p) { if (this.chain) { this.chain = false; this.tell(this.patient.health.bleeds.length ? 'Sin material para lo que queda' : 'Nada más que tratar'); } return; } this.apply(p.med, p.part); }
  // ---------------------------------------------------------------- cada fotograma
  update() {
    if (!this.host || !this.host.open || !this.patient) return; const a = this.g.player.a, P = this.patient; if (P !== a && (!P.alive || Math.hypot(P.x - a.x, P.y - a.y) > 2.8)) { this.swap(a); return; } if (!a.busy && this.queue.length) { const q = this.queue.shift(); if (q.P === P) this.apply(q.med, q.z, q.it); } else if (!a.busy && this.chain) this.next(); if (!a.act && this.now) this.now = null; this.paint();
  }
  // lo que le pasa a una zona, dicho en una línea
  tip(z) {
    const H = this.patient.health, limb = /arm|leg/.test(z), L = []; if (H.destroyed(z)) L.push(limb ? 'destruida: hace falta cirugía' : 'destrozado'); if (H.heavy(z)) L.push(limb ? 'sangra mucho: torniquete o hemostático' : 'sangra mucho: vendaje hemostático'); else if (H.light(z)) L.push('sangra: venda o botiquín'); if (H.frac.has(z)) L.push('fractura: férula'); const f = Math.max(0, H.p[z]) / H.max[z]; if (!L.length) L.push(f > 0.95 ? 'sin heridas' : `al ${Math.round(f * 100)} %`); return `${znOf(this.patient)[z]}: ${L.join('; ')}`;
  }
  paint() {
    if (!this.patient) return; const a = this.g.player.a, P = this.patient, H = P.health, A = a.act, plan = this.plan(), L = this.patients(), wr = P._wr; if (wr) for (const z in wr) if (H.p[z] >= H.max[z] * 0.99 && !H.light(z) && !H.frac.has(z)) delete wr[z];
    this.body.kind(P.k9); this.body.paint(H, { sel: this.host.drag ? null : this.hov || this.zone, want: plan && !A ? plan.part : null, wraps: wr, prog: this.now && A && (A.type === 'bandage' || A.type === 'aid') ? [this.now.part, Math.min(1, A.t)] : null });
    const rate = H.bleedRate(), left = rate > 0 ? Math.max(0, Math.round((H.blood - 2700) / rate)) : 0, pain = H.painkT > 0 ? '' : H.pain > 0.6 ? 'dolor fuerte' : H.pain > 0.25 ? 'dolor' : '', txt = performance.now() < (this.noteT || 0) ? this.note : this.hov || this.zone ? this.tip(this.hov || this.zone) : P.downed ? 'Caído: ciérrale las heridas y dale plasma' : '';
    const k = JSON.stringify([L.map((o) => [o.id, MedicalUI.sev(o)]), P.id, Math.round(H.blood / 50), left > 99 ? Math.round(left / 60) + 'm' : left, pain, txt, !!plan, this.chain, P.downed]); if (k === this.k) return; this.k = k;
    this.pats.replaceChildren(...(L.length > 1 ? L.map((o) => h('button.sv' + Math.ceil(MedicalUI.sev(o)) + (o === P ? '.on' : ''), { type: 'button', onclick: () => this.swap(o) }, this.nameOf(o))) : [])); this.pats.hidden = L.length < 2; this.say.textContent = txt;
    this.vit.innerHTML = `<div class="vit${H.blood < 3500 ? ' bad' : H.blood < 4200 ? ' warn' : ''}"><b>${(H.blood / 1000).toFixed(1).replace('.', ',')} l</b><i><u style="width:${Math.max(0, (H.blood - 2700) / 23)}%"></u></i></div>${rate > 0 || pain ? `<p>${[rate > 0 ? `<b class="${left < 120 ? 'bad' : 'warn'}">${left > 99 ? Math.round(left / 60) + ' min' : left + ' s'} para el colapso</b>` : '', pain].filter(Boolean).join(', ')}</p>` : ''}`;
    this.go.hidden = !plan && !this.chain; if (!this.go.hidden) this.go.innerHTML = `<kbd>Espacio</kbd>${this.chain ? 'Parar' : 'Tratar todo'}`;
  }
}
