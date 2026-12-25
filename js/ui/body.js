// El cuerpo del operador visto de espaldas (izquierda = izquierda), con lo que lleva puesto y lo que le pasa dibujado encima: por dónde sangra,
// qué hueso está roto, el torniquete apretado, la férula y las vendas que se le han puesto. Sobre cada zona se puede soltar material médico.
// Solo dibuja: quien decide qué se puede hacer es la salud (sim/actors.js) y la pantalla que lo usa (medical.js).
const NS = 'http://www.w3.org/2000/svg';
export const ZN = { head: 'Cabeza', thorax: 'Tórax', stomach: 'Abdomen', armL: 'Brazo izquierdo', armR: 'Brazo derecho', legL: 'Pierna izquierda', legR: 'Pierna derecha' };
const arm = 'M47 97C35 101 31 117 29 138 27 160 23 182 19 203 17 216 18 229 24 235 30 237 34 229 36 219 41 198 47 171 51 147 53 133 51 111 47 97Z', leg = 'M54 218L98 218C99 245 97 270 95 296 93 322 92 344 92 364 93 378 91 387 84 389L61 389C57 385 59 376 64 365 64 340 58 320 56 292 52 264 51 241 54 218Z';
const Z = { head: 'M88 82C89 76 89 71 88 67 80 60 77 50 78 38 79 22 88 12 100 12 112 12 121 22 122 38 123 50 120 60 112 67 111 71 111 76 112 82Z', thorax: 'M88 84L112 84C122 90 143 88 151 99L147 128C145 144 142 156 140 168L60 168C58 156 55 144 53 128L49 99C57 88 78 90 88 84Z', stomach: 'M60 171L140 171C141 186 143 200 146 215L54 215C57 200 59 186 60 171Z', armL: arm, armR: arm, legL: leg, legR: leg };
const MIR = { armR: 1, legR: 1 };
// centro, ancho y giro de cada zona: para poner encima vendas, torniquetes y gotas
const AT = { head: [100, 36, 42, 0], thorax: [100, 132, 86, 0], stomach: [100, 194, 86, 0], armL: [38, 158, 24, 13], armR: [162, 158, 24, -13], legL: [76, 280, 42, 3], legR: [124, 280, 42, -3] };
const GEAR = `<g class="gHelm"><path d="M74 42C71 20 82 7 100 7s29 13 26 35c-8 5-14 6-26 6s-18-1-26-6z" fill="#8d7f5d"/><path d="M76 33c14 6 34 6 48 0" fill="none" stroke="#5f553d" stroke-width="2"/><rect x="92" y="38" width="16" height="7" rx="1.5" fill="#4f4733"/><path d="M75 40l7 3M125 40l-7 3" stroke="#3d3829" stroke-width="2.4"/></g><g class="gVest"><path d="M72 95l12-7 5 9h22l5-9 12 7 5 65c-20 5-46 5-66 0z" fill="#85785a" fill-opacity=".86"/><path d="M70 118h60M69 128h62M68 138h64M68 148h64" stroke="#5c5239" stroke-width="2.2"/><rect x="86" y="99" width="28" height="15" rx="2" fill="#6d6248"/><path class="gCrack" d="M92 101l8 14-5 12 9 14-4 15M112 106l-7 11 9 13" fill="none" stroke="#241f14" stroke-width="2" opacity="0"/></g>`;
const DROP = 'M0-7C3-2 5 1 5 4a5 5 0 0 1-10 0C-5 1-3-2 0-7Z';
export class Body {
  // on: { pick(zona), hover(zona o null) }
  constructor(on = {}) {
    this.on = on; const e = (this.el = document.createElement('div')); e.className = 'bdy'; e.innerHTML = `<svg viewBox="0 0 200 400" aria-label="Estado del cuerpo"><g class="bz">${Object.keys(Z).map((k) => `<path data-z="${k}" d="${Z[k]}"${MIR[k] ? ' transform="matrix(-1 0 0 1 200 0)"' : ''}/>`).join('')}</g><g class="gear" pointer-events="none">${GEAR}</g><g class="mk" pointer-events="none"></g><g class="pr" pointer-events="none"></g></svg>`;
    this.z = {}; for (const p of e.querySelectorAll('[data-z]')) { this.z[p.dataset.z] = p; p.addEventListener('click', () => on.pick && on.pick(p.dataset.z)); p.addEventListener('pointerenter', () => on.hover && on.hover(p.dataset.z)); p.addEventListener('pointerleave', () => on.hover && on.hover(null)); } this.mk = e.querySelector('.mk'); this.pr = e.querySelector('.pr'); this.k = '';
  }
  // H: salud. o: { sel, want (zona que lo necesita ya), wraps (vendas puestas), prog: [zona, 0–1, material] }
  paint(H, o = {}) {
    const k = JSON.stringify([Object.values(H.p).map((v) => Math.round(v)), H.bleeds.map((b) => b.part + (b.heavy ? 1 : 0)), [...H.frac], [...H.tq], H.helmet, Math.round(H.plate / 8), H.plateClass, o.sel, o.want, o.wraps]); if (k !== this.k) {
      this.k = k; let M = ''; for (const z in Z) {
        const f = Math.max(0, H.p[z]) / H.max[z], dead = H.destroyed(z), hb = H.heavy(z), lb = H.light(z), P = this.z[z], [x, y, w, r] = AT[z], limb = /arm|leg/.test(z); P.setAttribute('class', `${dead ? 'dd' : f > 0.86 ? 'f3' : f > 0.6 ? 'f2' : f > 0.32 ? 'f1' : 'f0'}${z === o.sel ? ' sel' : ''}${z === o.want ? ' want' : ''}${hb ? ' hb' : ''}`);
        const g = (s) => `<g transform="translate(${x} ${y}) rotate(${r})">${s}</g>`, W = (o.wraps && o.wraps[z]) || 0;
        if (H.frac.has(z)) M += g(`<path d="M-5-26l7 13-8 9 9 12-6 14" fill="none" stroke="#f3e3b5" stroke-width="3"/>`); if (W & 4) M += g(`<path d="M${-w / 2 - 2}-34v64M${w / 2 + 2}-34v64" stroke="#3f7fae" stroke-width="4.5"/><path d="M${-w / 2 - 4}-22h${w + 8}M${-w / 2 - 4} 18h${w + 8}" stroke="#d9d4c5" stroke-width="5"/>`);
        if (W & 1) M += g([-9, -1, 7].map((d, i) => `<rect x="${-w / 2 - 2}" y="${d - 4}" width="${w + 4}" height="7.4" rx="2" fill="${i % 2 ? '#e9e4d6' : '#d6cfbd'}" transform="rotate(${i % 2 ? 5 : -5})"/>`).join('') + (lb ? '<ellipse cx="2" cy="0" rx="6" ry="4.5" fill="#b8382a" opacity=".85"/>' : '')); if (H.tq.has(z) && limb) M += g(`<g transform="translate(0 ${z[0] === 'a' ? -34 : -38})"><rect x="${-w / 2 - 3}" y="-4.5" width="${w + 6}" height="9" rx="2" fill="#17181a"/><rect x="-9" y="-2" width="18" height="4" rx="2" fill="#c8c4b6"/></g>`);
        if (dead) M += g('<path d="M-9-9L9 9M9-9L-9 9" stroke="#dc5a40" stroke-width="4"/>'); if (hb || (lb && !(W & 1))) M += g((hb ? [-8, 0, 8] : [0]).map((d, i) => `<path class="dr${hb ? ' q' : ''}" style="animation-delay:${i * -0.37}s" d="${DROP}" transform="translate(${d} 4)" fill="#d63a26" stroke="#2a0a06" stroke-width="1.2"/>`).join(''));
      }
      this.mk.innerHTML = M; const S = this.el.style; S.setProperty('--hl', H.helmet ? 1 : 0); S.setProperty('--vs', H.plateClass ? 1 : 0); this.el.querySelector('.gCrack').setAttribute('opacity', H.plate < 100 ? (0.3 + 0.7 * (1 - H.plate / 100)).toFixed(2) : 0);
    }
    const p = o.prog, q = p ? `${p[0]}${Math.round(p[1] * 60)}` : ''; if (q !== this.q) { this.q = q; if (!p) this.pr.innerHTML = ''; else { const [x, y, , r] = AT[p[0]], c = 2 * Math.PI * 19; this.pr.innerHTML = `<g transform="translate(${x} ${y}) rotate(-90)"><circle r="19" fill="rgba(8,9,9,.66)" stroke="rgba(255,255,255,.18)" stroke-width="4"/><circle r="19" fill="none" stroke="#cdb98c" stroke-width="4" stroke-dasharray="${c * p[1]} ${c}"/></g>`; void r; } }
  }
  // zona bajo un punto de la pantalla
  static at(x, y) { const e = document.elementFromPoint(x, y), z = e && e.closest && e.closest('[data-z]'); return z ? z.dataset.z : null; }
  // ilumina las zonas donde vale lo que se lleva en la mano. f(zona) → 0 no, 1 sí, 2 es la mejor
  aim(f, over) { for (const z in this.z) { const v = f ? f(z) : -1, c = this.z[z].classList; c.toggle('can', v > 0); c.toggle('best', v === 2); c.toggle('cant', v === 0); c.toggle('over', !!f && z === over); } this.el.classList.toggle('aim', !!f); if (!f) this.k = ''; }
}
