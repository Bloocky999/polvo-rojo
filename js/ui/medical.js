// Menú médico: silueta con el estado de cada zona, constantes vitales y material disponible.
// Seleccionar zona + pulsar objeto (o arrastrar el objeto a la zona) aplica el tratamiento; Espacio
// aplica el más urgente. Se puede atender a un compañero que esté al lado.
import { treatPlan } from '../sim/ai.js';
import { ITEMS } from '../sim/items.js';
import { drawIcon } from './inventory.js';
import { col } from './kit.js';
const $ = (id) => document.getElementById(id);
const ZN = { head: 'Cabeza', thorax: 'Tórax', stomach: 'Abdomen', armL: 'Brazo izq.', armR: 'Brazo der.', legL: 'Pierna izq.', legR: 'Pierna der.' };
const MEDS = ['tourniquet', 'hemostatic', 'bandage', 'ifak', 'splint', 'painkiller', 'plasma', 'surgical'];
const MED_ID = { tourniquet: 'tourniquet', hemostatic: 'hemostatic', bandage: 'bandage', ifak: 'ifak', splint: 'splint', painkiller: 'painkiller', plasma: 'plasma', surgical: 'surgical' };
// silueta vista de espaldas (izquierda = izquierda)
const SHAPES = {
  head: '<ellipse cx="100" cy="38" rx="25" ry="29"/>',
  thorax: '<path d="M62 78 Q100 66 138 78 L140 150 Q100 158 60 150 Z"/>',
  stomach: '<path d="M60 154 Q100 162 140 154 L136 206 Q100 214 64 206 Z"/>',
  armL: '<path d="M56 80 L36 88 Q22 150 26 212 L44 214 Q46 160 60 112 Z"/>',
  armR: '<path d="M144 80 L164 88 Q178 150 174 212 L156 214 Q154 160 140 112 Z"/>',
  legL: '<path d="M64 212 Q82 218 98 214 L94 300 Q92 340 90 372 L68 372 Q64 300 64 212 Z"/>',
  legR: '<path d="M136 212 Q118 218 102 214 L106 300 Q108 340 110 372 L132 372 Q136 300 136 212 Z"/>',
};
const LBL = { head: [100, 18], thorax: [100, 108], stomach: [100, 182], armL: [16, 150], armR: [184, 150], legL: [62, 292], legR: [138, 292] };

export class MedicalUI {
  constructor(game) {
    this.g = game; this.open = false; this.zone = null; this.patient = null; this.dragMed = null;
    const root = (this.root = document.createElement('div')); root.id = 'medUI'; root.className = 'ui'; root.hidden = true;
    root.innerHTML = `<div class="uiW"><div class="uiHead"><span id="medPats" class="medPats"></span><span class="uiHint"><span><kbd>H</kbd></span></span></div>
      <div class="medBody">
        <div class="medFig"><svg id="medSvg" viewBox="0 0 200 380">${Object.entries(SHAPES).map(([k, s]) => s.replace('/>', ` data-z="${k}" class="mz"/>`)).join('')}</svg><div id="medLbl"></div></div>
        <div class="medInfo"><div id="medVit"></div><button class="btn pri" id="medAuto"></button><div class="medProg"><u id="medProg"></u></div><div id="medZone"></div><div class="medItems" id="medItems"></div><div id="medLog"></div></div>
      </div></div>`;
    document.body.appendChild(root);
    root.querySelectorAll('.mz').forEach((p) => p.addEventListener('click', () => { this.zone = p.dataset.z; this.render(); }));
    $('medAuto').onclick = () => this.auto();
    root.addEventListener('pointermove', (e) => { if (this.dragMed) { const gh = $('medGhost'); gh.style.left = e.clientX - 22 + 'px'; gh.style.top = e.clientY - 22 + 'px'; const z = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-z]'); root.querySelectorAll('.mz').forEach((p) => p.classList.toggle('drop', p === z)); } });
    root.addEventListener('pointerup', (e) => { if (!this.dragMed) return; const m = this.dragMed; this.dragMed = null; $('medGhost')?.remove(); root.querySelectorAll('.mz').forEach((p) => p.classList.remove('drop')); const z = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-z]'); if (z) { this.zone = z.dataset.z; this.apply(m); } });
    addEventListener('keydown', (e) => { if (this.open && e.code === 'Space') { e.preventDefault(); this.auto(); } });
    this.logLines = []; this.queue = [];
  }
  patients() { const a = this.g.player.a, L = [a]; for (const m of this.g.mates || this.g.squad) if (m.a.alive && Math.hypot(m.a.x - a.x, m.a.y - a.y) < 2.4) L.push(m.a); if (this.g.warView && this.g.warView.city) for (const o of this.g.actors) if (o.hostage && o.alive && !o.captive && Math.hypot(o.x - a.x, o.y - a.y) < 2.4) L.push(o); return L; }
  // gravedad para decidir a quién se atiende primero: caído > hemorragia grave > hemorragia > fractura o daño
  static sev(o) { const H = o.health; return !o.alive ? 0 : o.downed ? 4 : H.bleeds.some((b) => b.heavy) ? 3 : H.bleeds.length ? 2 : H.frac.size ? 1 : Object.keys(H.p).some((k) => H.p[k] < H.max[k] * 0.6) ? 0.5 : 0; }
  // el compañero cercano que más lo necesita; tú primero solo si lo tuyo es al menos igual de grave
  bestPatient() { const a = this.g.player.a, me = MedicalUI.sev(a); let best = null, bs = 0; for (const o of this.patients()) { if (o === a) continue; const s2 = MedicalUI.sev(o); if (s2 > bs) { bs = s2; best = o; } } return best && bs > me ? best : a; }
  nameOf(o) { if (o === this.g.player.a) return 'Tú'; const m = (this.g.mates || this.g.squad).find((q) => q.a === o); return m ? m.name : o.hostage ? 'El rehén' : '—'; }
  show(pref, who) { this.open = true; this.root.hidden = false; document.body.classList.add('ui-open'); this.patient = who || this.bestPatient(); const pl = treatPlan(this.patient.health, this.g.player.a.inv, { down: this.patient.downed }); this.zone = pl ? pl.part : this.zone || 'thorax'; this.pref = pref || null; this.render(); }
  hide() { this.queue.length = 0; this.chain = false; this.open = false; this.root.hidden = true; document.body.classList.remove('ui-open'); this.dragMed = null; $('medGhost')?.remove(); }
  log(t) { this.logLines.unshift(t); this.logLines.length = Math.min(this.logLines.length, 4); }
  apply(med) {
    const a = this.g.player.a, P = this.patient, z = this.zone, meds = a.inv.meds();
    if (!meds[med] || meds[med].n <= 0) { this.log(`No te quedan: ${ITEMS[MED_ID[med]].name}`); return this.render(); }
    const part = med === 'plasma' || med === 'painkiller' ? z || 'thorax' : z; const chk = P.health.canTreat(med, part);
    if (!chk.ok) { this.log(`${ITEMS[MED_ID[med]].name}: ${chk.why}`); return this.render(); }
    if (a.busy) { if (this.queue.length < 4) { this.queue.push({ med, zone: z, P }); this.log(`En cola: ${ITEMS[MED_ID[med]].short} → ${ZN[part]}`); } return this.render(); }
    a.startTreat(P, meds[med].items[0], part, (msg) => { this.log(`${this.nameOf(P)}: ${msg}`); if (P.revived && P !== a) { P.revived = false; this.log(`${this.nameOf(P)} se levanta`); } this.render(); });
    this.render();
  }
  // Espacio: trata todo lo urgente seguido (hemorragias graves, leves, fracturas…) hasta que no quede nada o se
  // acabe el material; otra pulsación lo detiene
  auto() { if (this.chain) { this.chain = false; this.log('Tratamiento detenido'); return this.render(); } this.chain = true; this.next(); }
  next() { const a = this.g.player.a; if (a.busy) return; const pl = treatPlan(this.patient.health, a.inv, { down: this.patient.downed });
    if (!pl) { if (this.chain) { this.chain = false; this.log(this.patient.health.bleeds.length ? 'Sin material para lo que queda' : 'Tratamiento completo'); this.render(); } return; }
    this.zone = pl.part; this.apply(pl.med); }
  update() {
    if (!this.open) return; const a = this.g.player.a, A = a.act;
    if (!a.busy && this.queue.length) { const q = this.queue.shift(); if (q.P === this.patient) { this.zone = q.zone; this.apply(q.med); } }
    else if (!a.busy && this.chain) this.next();
    $('medProg').style.width = A && (A.type === 'bandage' || A.type === 'aid') ? Math.round(A.t * 100) + '%' : '0%';
    this.rt = (this.rt || 0) + 1; if (this.rt % 15 === 0) this.render();
    if (this.patient !== a && (!this.patient.alive || Math.hypot(this.patient.x - a.x, this.patient.y - a.y) > 2.8)) { this.patient = a; this.render(); }
  }
  render() {
    const a = this.g.player.a, P = this.patient, H = P.health, inv = a.inv, meds = inv.meds(), plan = treatPlan(H, inv, { down: P.downed });
    // pacientes
    $('medPats').innerHTML = this.patients().map((o, i) => { const sv = MedicalUI.sev(o); return `<button data-i="${i}" class="${o === P ? 'on' : ''} sv${Math.ceil(sv)}">${this.nameOf(o)}${o.downed ? ', caído' : o.health.bleeds.some((b) => b.heavy) ? ', sangra mucho' : o.health.bleeds.length ? ', sangra' : o.health.frac.size ? ', fractura' : ''}</button>`; }).join('');
    $('medPats').querySelectorAll('button').forEach((b) => (b.onclick = () => { this.patient = this.patients()[+b.dataset.i]; const pl = treatPlan(this.patient.health, inv, { down: this.patient.downed }); if (pl) this.zone = pl.part; this.render(); }));
    // zonas
    const lbl = [];
    for (const z in ZN) {
      const el = this.root.querySelector(`[data-z="${z}"]`), f = Math.max(0, H.p[z]) / H.max[z], dead = H.destroyed(z), hb = H.heavy(z), lb = H.light(z), fr = H.frac.has(z), tq = H.tq.has(z);
      el.style.fill = dead ? '#141010' : f > 0.8 ? '#7d8479' : f > 0.45 ? col('wa') : col('no'); el.classList.toggle('sel', z === this.zone); el.classList.toggle('hb', hb); el.classList.toggle('lb', lb && !hb);
      const [x, y] = LBL[z], icons = `${hb ? '<i class="ic hb">Hemorragia grave</i>' : lb ? '<i class="ic lb">Hemorragia</i>' : ''}${fr ? '<i class="ic fr">Fractura</i>' : ''}${tq ? '<i class="ic tq">Torniquete</i>' : ''}${dead ? '<i class="ic dd">Destruida</i>' : ''}`;
      lbl.push(`<div class="zl ${z === this.zone ? 'sel' : ''}" style="left:${(x / 200) * 100}%;top:${(y / 380) * 100}%">${f < 0.995 ? `<b>${Math.round(f * 100)} %</b>` : ''}${icons}</div>`);
    }
    $('medLbl').innerHTML = lbl.join('');
    // constantes
    const bl = Math.round(H.blood), rate = H.bleedRate();
    const left = rate > 0 ? Math.max(0, Math.round((H.blood - 2700) / rate)) : 0, pain = H.painkT > 0 ? '' : H.pain > 0.6 ? 'Dolor fuerte' : H.pain > 0.25 ? 'Dolor moderado' : '';
    $('medVit').innerHTML = `<div class="vit"><b class="${bl < 3500 ? 'bad' : bl < 4200 ? 'warn' : ''}">${(bl / 1000).toFixed(1).replace('.', ',')} l</b><i><u style="width:${Math.max(0, ((bl - 2700) / 2300) * 100)}%"></u></i></div>${rate > 0 || pain || P.downed ? `<p class="vs">${[P.downed ? '<b class="bad">Caído: ciérrale las hemorragias y dale plasma</b>' : '', rate > 0 ? `<b class="${left < 120 ? 'bad' : 'warn'}">${left > 99 ? Math.round(left / 60) + ' min' : left + ' s'} hasta el colapso</b>` : '', pain].filter(Boolean).join('<br>')}</p>` : ''}`;
    // zona seleccionada
    const z = this.zone || 'thorax', st = [];
    if (H.destroyed(z)) st.push('Destruida: solo un kit quirúrgico la recupera');
    if (H.heavy(z)) st.push(/arm|leg/.test(z) ? 'Hemorragia grave: torniquete o hemostático' : 'Hemorragia grave: vendaje hemostático');
    else if (H.light(z)) st.push('Hemorragia leve: venda o IFAK');
    if (H.frac.has(z)) st.push('Fractura: férula (mientras tanto, dolor y movilidad reducida)');
    
    $('medZone').innerHTML = `<h5>${ZN[z]}</h5>${st.map((t) => `<p>${t}</p>`).join('')}`;
    $('medAuto').textContent = this.chain ? 'Parar' : 'Tratar todo'; if (plan || this.chain) $('medAuto').insertAdjacentHTML('afterbegin', '<kbd>Espacio</kbd>');
    $('medAuto').hidden = !plan && !this.chain;
    $('medLog').innerHTML = this.logLines.map((t) => `<p>${t}</p>`).join('');
    // objetos
    const host = $('medItems'); host.innerHTML = '';
    for (const m of MEDS) {
      const d = ITEMS[MED_ID[m]], n = meds[m] ? meds[m].n : 0, part = m === 'plasma' || m === 'painkiller' ? z : z, chk = H.canTreat(m, part), rec = plan && plan.med === m && plan.part === z; if (!n) continue;
      const row = document.createElement('div'); row.className = 'mi' + (n ? '' : ' none') + (chk.ok && n ? ' ok' : '') + (rec ? ' rec' : '') + (this.pref === m ? ' pref' : '');
      const c = document.createElement('canvas'); c.width = 80; c.height = 80; const x = c.getContext('2d'); x.scale(2, 2); drawIcon(x, { def: d, rot: false }, 40, 40);
      row.appendChild(c); const t = document.createElement('div'); t.innerHTML = `<b>${d.name}</b><em>${n}</em>`; row.dataset.tip = `${d.desc} ${(d.time * (a.role === 'medic' ? 0.6 : 1)).toFixed(1).replace('.', ',')} s.${!chk.ok && chk.why ? ' ' + chk.why + '.' : ''}`; row.appendChild(t);
      row.addEventListener('click', () => this.apply(m));
      row.addEventListener('pointerdown', (e) => { if (!n) return; this.dragMed = m; let gh = document.createElement('div'); gh.id = 'medGhost'; const cc = c.cloneNode(); cc.getContext('2d').drawImage(c, 0, 0); gh.appendChild(cc); document.body.appendChild(gh); gh.style.left = e.clientX - 22 + 'px'; gh.style.top = e.clientY - 22 + 'px'; });
      host.appendChild(row);
    }
    if (!host.children.length) host.innerHTML = '<p class="mu">No llevas material médico.</p>';
  }
}
