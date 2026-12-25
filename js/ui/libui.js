// Karzhán fuera del mapa: el aviso al entrar en un pueblo, el fundido de los traslados y cómo ha ido al liberar una capital. El mando es el mapa
// (warmap.js).
import { h } from './kit.js';
const D = Math.hypot, view = (v) => (v >= 68 ? 'Nos apoyan' : v >= 54 ? 'Confían en nosotros' : v >= 40 ? 'Desconfían' : v >= 28 ? 'Nos rechazan' : 'Nos odian');
export class LibUI {
  constructor(g) { this.g = g; }
  here(V, a) { return this.g.terr.secAt(a.x, a.y, 70); }
  update() { this.enter(); this.jump(); this.card(); }
  // al entrar en un pueblo se dice cómo se llevan con nosotros
  enter() { const g = this.g, V = g.warView, a = g.player.a; if ((this.et = (this.et || 0) + 1) % 60 || !V || !V.lib || !a.alive) return; const S = g.terr.secAt(a.x, a.y, 20), id = S ? S.id : 0; if (id === this.inS) return; this.inS = id; const q = id && V.i.find((k) => k.id === id); if (q && q.op !== undefined) g.hud?.toast(`${q.n}. Los vecinos: ${view(q.op).toLowerCase()}`); }
  // un salto de sitio (traslado, vuelta a la base) pasa por negro
  jump() { const a = this.g.player.a, p = this.pos; if (p && D(a.x - p[0], a.y - p[1]) > 120 && a.alive) { const V = this.g.warView, f = V && V.lib && V.fobs.find((q) => D(q.x - a.x, q.y - a.y) < 60), S = !f && this.here(V, a), e = this.fade || document.body.appendChild((this.fade = h('div#lbFade'))); e.textContent = f ? f.n : S ? S.n : ''; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); } if (p) { p[0] = a.x; p[1] = a.y; } else this.pos = [a.x, a.y]; }
  // al liberar una capital: cómo ha ido
  card() {
    const V = this.g.warView, q = V && V.fin; if (!V || !V.lib) return; if (this.finK === undefined) this.finK = q ? q.k : 0; if (!q) return; if (this.finK === q.k) return; this.finK = q.k; const TW = { blindado: ['Destruisteis el blindado', 'El blindado os lo puso difícil'], huida: ['El jefe no llegó a escapar', 'El jefe escapó'], heridos: ['Salvasteis a los vecinos heridos', 'No llegasteis a los vecinos heridos'] }[q.tw], C = V.fr, L = [`${Math.max(1, Math.round(q.t / 60))} min en el frente`, q.kia ? `${q.kia} ${q.kia === 1 ? 'caída' : 'caídas'} de jugadores` : 'Ningún jugador caído', q.dep ? 'Polvorín destruido antes de entrar' : null, TW ? TW[q.twr === 1 ? 0 : 1] : null, q.tries ? `Perdisteis ${q.tries} ${q.tries === 1 ? 'barrio' : 'barrios'} por el camino` : null].filter(Boolean), e = h('div#lbCard', h('b', `${q.n} es libre`), h('ul', L.map((t) => h('li', t))), C && C.id !== q.id ? h('p', `Siguiente: ${C.n}`) : null); document.getElementById('lbCard')?.remove(); document.body.append(e); setTimeout(() => e.classList.add('out'), 13000); setTimeout(() => e.remove(), 14000);
  }
}
