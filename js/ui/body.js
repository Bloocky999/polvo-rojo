// El cuerpo de quien se cura, en silueta y de frente como en un espejo (izquierda = izquierda), con el casco y el portaplacas solo si los lleva, y lo que le pasa encima: por dónde sangra,
// qué hueso está roto, el torniquete apretado, la férula y las vendas que se le han puesto. Sobre cada zona se puede soltar material médico.
// Solo dibuja: quien decide qué se puede hacer es la salud (sim/actors.js) y la pantalla que lo usa (medical.js).
import { ZONE, VEST, HELM } from './bodyArt.js';
import { DOG, DOGZ } from './dogBody.js';
export const ZN = { head: 'Cabeza', thorax: 'Tórax', stomach: 'Abdomen', armL: 'Brazo izquierdo', armR: 'Brazo derecho', legL: 'Pierna izquierda', legR: 'Pierna derecha' };
const ZD = Object.assign({}, ZN, { thorax: 'Pecho', stomach: 'Vientre', armL: 'Pata delantera izquierda', armR: 'Pata delantera derecha', legL: 'Pata trasera izquierda', legR: 'Pata trasera derecha' });
export const znOf = (o) => (o && o.k9 ? ZD : ZN);
// centro, ancho y giro de cada zona: para poner encima vendas, torniquetes y gotas
const AT = { head: [100, 34, 36, 0], thorax: [100, 106, 72, 0], stomach: [100, 174, 63, 0], armL: [38.5, 136, 21, 14], armR: [161.5, 136, 21, -14], legL: [77.5, 262, 28, 3], legR: [122.5, 262, 28, -3] };
// lo mismo en el perro; su dibujo es más pequeño, así que lo que va encima se pinta a escala DK
const DK = 0.36, ATD = { head: [106, 25, 50, 12], thorax: [75, 51, 72, 0], stomach: [39, 48.5, 60, 0], armL: [82.6, 82, 26, -4], armR: [69.2, 82, 28, 2], legL: [43.4, 78, 28, 26], legR: [27, 68, 44, 24] };
// balazos parados por la placa
const HIT = [[88, 101], [112, 114], [104, 99], [92, 113.4]].map(([x, y], i) => `<path class="gH" transform="translate(${x} ${y}) rotate(${i * 70})" d="M-3.4-.6L-1.2-1.6-.4-3.6.9-1.7 3.3-1.5 1.7.3 2.6 2.8.3 1.7-1.6 3.2-1.5 1z"/>`).join('');
const DROP = 'M0-7C3-2 5 1 5 4a5 5 0 0 1-10 0C-5 1-3-2 0-7Z';
export class Body {
  // on: { pick(zona), hover(zona o null) }
  constructor(on = {}) {
    this.on = on; const e = (this.el = document.createElement('div')); e.className = 'bdy'; e.innerHTML = `<svg viewBox="0 0 200 400" aria-label="Estado del cuerpo"><g class="bz">${Object.keys(ZONE).map((k) => `<path data-z="${k}" d="${ZONE[k]}"/>`).join('')}</g><g class="gear gVest" pointer-events="none"><path fill-rule="evenodd" d="${VEST}"/>${HIT}</g><g class="gear gHelm" pointer-events="none"><path d="${HELM}"/></g><g class="mk" pointer-events="none"></g><g class="pr" pointer-events="none"></g></svg>`; this.vs = e.querySelector('.gVest'); this.hl = e.querySelector('.gHelm');
    this.sv = e.querySelector('svg'); this.bz = e.querySelector('.bz'); this.bind(); this.mk = e.querySelector('.mk'); this.pr = e.querySelector('.pr'); this.k = '';
  }
  bind() { const on = this.on; this.z = {}; for (const p of this.bz.querySelectorAll('[data-z]')) { this.z[p.dataset.z] = p; p.addEventListener('click', () => on.pick && on.pick(p.dataset.z)); p.addEventListener('pointerenter', () => on.hover && on.hover(p.dataset.z)); p.addEventListener('pointerleave', () => on.hover && on.hover(null)); } }
  // de quién es el cuerpo: persona o perro
  kind(dog) { dog = !!dog; if (dog === !!this.dog) return; this.dog = dog; const Z = dog ? DOGZ : ZONE; this.sv.setAttribute('viewBox', dog ? DOG.box : '0 0 200 400'); this.el.classList.toggle('k9', dog); this.bz.innerHTML = Object.keys(Z).map((k) => `<path data-z="${k}" d="${Z[k]}"/>`).join(''); this.bind(); this.k = this.q = ''; this.pr.innerHTML = ''; }
  // casco y portaplacas, solo si los lleva
  gear(H) {
    this.hl.style.display = H.helmet && !this.dog ? '' : 'none'; this.vs.style.display = H.plateClass && !this.dog ? '' : 'none'; const n = H.plateClass ? Math.min(4, Math.ceil((100 - H.plate) / 24)) : 0; [...this.vs.querySelectorAll('.gH')].forEach((q, i) => (q.style.display = i < n ? '' : 'none'));
  }
  // H: salud. o: { sel, want (zona que lo necesita ya), wraps (vendas puestas), prog: [zona, 0–1, material] }
  paint(H, o = {}) {
    const A9 = this.dog ? ATD : AT, sc = this.dog ? ` scale(${DK})` : '';
    const k = JSON.stringify([Object.values(H.p).map((v) => Math.round(v)), H.bleeds.map((b) => b.part + (b.heavy ? 1 : 0)), [...H.frac], [...H.tq], H.helmet, Math.round(H.plate / 8), H.plateClass, o.sel, o.want, o.wraps]); if (k !== this.k) {
      this.k = k; this.gear(H); let M = ''; for (const z in ZONE) {
        const f = Math.max(0, H.p[z]) / H.max[z], dead = H.destroyed(z), hb = H.heavy(z), lb = H.light(z), P = this.z[z], [x, y, w, r] = A9[z], limb = /arm|leg/.test(z); P.setAttribute('class', `${dead ? 'dd' : f > 0.86 ? 'f3' : f > 0.6 ? 'f2' : f > 0.32 ? 'f1' : 'f0'}${z === o.sel ? ' sel' : ''}${z === o.want ? ' want' : ''}${hb ? ' hb' : ''}`);
        const g = (s) => `<g transform="translate(${x} ${y}) rotate(${r})${sc}">${s}</g>`, W = (o.wraps && o.wraps[z]) || 0;
        if (H.frac.has(z)) M += g(`<path d="M-5-26l7 13-8 9 9 12-6 14" fill="none" stroke="#f3e3b5" stroke-width="3"/>`); if (W & 4) M += g(`<path d="M${-w / 2 - 2}-34v64M${w / 2 + 2}-34v64" stroke="#3f7fae" stroke-width="4.5"/><path d="M${-w / 2 - 4}-22h${w + 8}M${-w / 2 - 4} 18h${w + 8}" stroke="#d9d4c5" stroke-width="5"/>`);
        if (W & 1) M += g([-9, -1, 7].map((d, i) => `<rect x="${-w / 2 - 2}" y="${d - 4}" width="${w + 4}" height="7.4" rx="2" fill="${i % 2 ? '#e9e4d6' : '#d6cfbd'}" transform="rotate(${i % 2 ? 5 : -5})"/>`).join('') + (lb ? '<ellipse cx="2" cy="0" rx="6" ry="4.5" fill="#b8382a" opacity=".85"/>' : '')); if (H.tq.has(z) && limb) M += g(`<g transform="translate(0 ${z[0] === 'a' ? -34 : -38})"><rect x="${-w / 2 - 3}" y="-4.5" width="${w + 6}" height="9" rx="2" fill="#17181a"/><rect x="-9" y="-2" width="18" height="4" rx="2" fill="#c8c4b6"/></g>`);
        if (dead) M += g('<path d="M-9-9L9 9M9-9L-9 9" stroke="#dc5a40" stroke-width="4"/>'); if (hb || (lb && !(W & 1))) M += g((hb ? [-8, 0, 8] : [0]).map((d, i) => `<path class="dr${hb ? ' q' : ''}" style="animation-delay:${i * -0.37}s" d="${DROP}" transform="translate(${d} 4)" fill="#d63a26" stroke="#2a0a06" stroke-width="1.2"/>`).join(''));
      }
      this.mk.innerHTML = M;
    }
    const p = o.prog, q = p ? `${p[0]}${Math.round(p[1] * 60)}` : ''; if (q !== this.q) { this.q = q; if (!p) this.pr.innerHTML = ''; else { const [x, y, , r] = A9[p[0]], c = 2 * Math.PI * 19; this.pr.innerHTML = `<g transform="translate(${x} ${y}) rotate(-90)${sc}"><circle r="19" fill="rgba(8,9,9,.66)" stroke="rgba(255,255,255,.18)" stroke-width="4"/><circle r="19" fill="none" stroke="#cdb98c" stroke-width="4" stroke-dasharray="${c * p[1]} ${c}"/></g>`; void r; } }
  }
  // zona bajo un punto de la pantalla
  static at(x, y) { const e = document.elementFromPoint(x, y), z = e && e.closest && e.closest('[data-z]'); return z ? z.dataset.z : null; }
  // ilumina las zonas donde vale lo que se lleva en la mano. f(zona) → 0 no, 1 sí, 2 es la mejor
  aim(f, over) { for (const z in this.z) { const v = f ? f(z) : -1, c = this.z[z].classList; c.toggle('can', v > 0); c.toggle('best', v === 2); c.toggle('cant', v === 0); c.toggle('over', !!f && z === over); } this.el.classList.toggle('aim', !!f); if (!f) this.k = ''; }
}
