// Panel de amigos y sala: el mismo en todas las pantallas. Arriba, la sala (quién está y los huecos); debajo, los amigos, con lo que está haciendo cada uno
// y un solo botón que hace lo que toca: invitarle o entrar donde está. Si no hay sala, invitar la abre. Las invitaciones que llegan salen arriba, en una tarjeta.
import { $, h, add, icon, modal } from './kit.js';
import { store } from '../core/util.js';
import { Social, lee, linkSala, okId } from '../net/social.js';
import { uiPlay } from '../audio/uiSound.js';
export const copia = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* a mano */ } a.remove(); return ok; } };
// en el móvil, el menú de compartir del sistema; en el resto, al portapapeles
const da = async (t, title) => { if (matchMedia('(pointer:coarse)').matches && navigator.share) { try { await navigator.share({ title, url: t }); return 'share'; } catch (e) { if (e.name === 'AbortError') return 'share'; } } return (await copia(t)) ? 'copy' : ''; };
export class Friends {
  constructor(o) {
    this.o = o; this.lobby = o.lobby; this.menu = o.menu; this.sent = new Map(); this.cards = $('invites'); this.tit = document.title;
    this.S = window.__social = new Social({ name: () => this.lobby.name, state: () => this.state(), change: () => this.later(), invite: (v) => this.invited(v), ask: () => this.askCards(), friend: (f) => { this.say(`${f.n} y tú ya sois amigos`); this.askCards(); } }); this.lobby.fid = this.S.id;
    this.lobby.friends = this; $('mpCopy').onclick = () => this.share(); $('mpCode').oninput = (e) => { const v = e.target.value, q = lee(v); if (q && (q.amigo || /sala=/.test(v))) { e.target.value = q.sala || ''; this.take(q); } else if (!/[/:#]/.test(v)) e.target.value = v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5); };
    $('mpMine').onclick = async () => { const L = this.S.link(); if (!L) { this.lobby.msg('En un servidor propio abierto como localhost no hay enlace que dar.', true); return; } const r = await da(L, 'Avanzada'); if (r === 'copy') this.lobby.msg('Enlace copiado. Quien lo abra queda como amigo tuyo.'); else if (!r) this.lobby.msg('Cópialo a mano: ' + L); };
    addEventListener('hashchange', () => this.fromUrl()); setTimeout(() => this.fromUrl(), 0); this.pending(9000); this.paint();
  }
  // la invitación que llegó jugando sale al volver al menú, si esa sala sigue abierta
  pending(ms) { const v = store.get('invita', null); store.set('invita', null); if (v && Date.now() - v.at < 9e5) setTimeout(() => this.S.on.get(v.id)?.c === v.c && this.invited(v), ms); this.askCards(); }
  // ---------------------------------------------------------------- qué ven de mí
  state() { const L = this.lobby, g = this.o.game; if (g.running || g.booting) return { s: 'juego', k: g.humans?.length || 1, m: this.o.what() }; if (L.active && L.T?.code) return { s: 'sala', c: L.T.code, k: L.players.length || 1, m: this.o.what() }; return { s: 'menu' }; }
  changed() { const L = this.lobby; if (L.active) { this.S.start(); for (const p of L.players) if (p.idx !== L.me) this.S.meet(p.fid, p.name); } this.S.touch(); this.paint(); }
  // la partida sale con esta gente: al volver al menú se la puede reunir de un clic
  group(ids) { store.set('grupo', { at: Date.now(), ids: ids.filter((q) => okId(q) && q !== this.S.id) }); }
  say(t) { this.lobby.msg(t); if (this.o.game.running) this.o.game.hud?.toast(t); else uiPlay('set'); }
  // ---------------------------------------------------------------- enlaces
  async share() { const c = this.lobby.T?.code; if (!c) return; const L = linkSala(c), r = await da(L || c, 'Avanzada'); this.lobby.msg(r === 'copy' ? (L ? 'Enlace copiado. Quien lo abra entra directo en la sala.' : 'Código copiado') : r ? '' : 'Cópialo a mano: ' + (L || c)); }
  fromUrl() { const q = lee(location.hash) || lee(location.search); if (!q || !/(sala|amigo)=/.test(location.hash + location.search)) return; history.replaceState(null, '', location.pathname + location.search.replace(/[?&](sala|amigo)=[^&]*/g, '').replace(/^&/, '?')); this.take(q, true); }
  async take(q, url) {
    if (this.o.game.running || this.o.game.booting) return; if (q.amigo) { this.menu.social(true); if (q.amigo === this.S.id) { this.lobby.msg('Ese enlace es el tuyo: pásaselo a los demás.'); return; } const had = this.S.get(q.amigo); if (this.S.add(q.amigo, q.n, q.k)) this.lobby.msg(had ? `${q.n} ya está en tu lista.` : `${q.n} añadido. En cuanto esté conectado podréis invitaros.`); else this.lobby.msg('Aquí no se pueden guardar amigos.', true); return; }
    // primera vez que se juega: antes de entrar, cómo te llamas
    if (url && store.get('mpName', null) === null) { const i = h('input.inp', { value: '', maxLength: 14, placeholder: 'Tu nombre', autocomplete: 'off', spellcheck: false }); setTimeout(() => i.focus(), 60); i.onkeydown = (e) => { if (e.key === 'Enter') i.closest('.modal').querySelector('footer .btn').click(); }; if (!(await modal('Te han invitado a una sala', i, [[1, 'Entrar'], [0, 'Ahora no']]))) return; $('mpName').value = i.value.trim() || 'Operador'; $('mpName').oninput(); }
    this.enter(q.sala);
  }
  async enter(code) { const L = this.lobby; if (L.active) { if (L.T?.code === code) return; L.leave(); } this.menu.view('ops', 'coop'); $('mpCode').value = code; await L.join(); }
  // invitar: sin sala se abre una; si ya se está en la de otro, se invita a esa
  async invite(ids) { const L = this.lobby; if (!L.active) { await L.host(); if (!L.active) return; } for (const id of ids) { this.S.invite(id); this.sent.set(id, Date.now()); } this.paint(); setTimeout(() => this.paint(), 20500); }
  // ---------------------------------------------------------------- tarjetas
  invited(v) {
    const L = this.lobby, g = this.o.game; if (L.T?.code === v.c) return; if (g.running || g.booting) { store.set('invita', v); g.hud?.toast(`${v.n} te invita a su sala`); return; } const id = 'i' + v.id; this.cards.querySelector(`[data-i=${id}]`)?.remove();
    const end = () => { e.remove(); this.title(); }, e = h('div.invC', { data: { i: id }, role: 'alertdialog' }, h('span.av', v.n[0].toUpperCase()), h('div', h('b', `${v.n} te invita`), h('small', `${v.m ? v.m + ', ' : ''}${v.k} de 4`)), h('button.btn.pri', { type: 'button', onclick: () => { end(); this.enter(v.c); } }, 'Entrar'), h('button.invX', { type: 'button', ariaLabel: 'Ahora no', onclick: end }, icon('cerrar'))); add(this.cards, e); uiPlay('go'); this.title(); setTimeout(end, 90000);
  }
  askCards() { if (this.o.game.running) return; for (const e of this.cards.querySelectorAll('[data-a]')) e.remove(); for (const a of this.S.asks) add(this.cards, h('div.invC', { data: { a: a.id } }, h('span.av', a.n[0].toUpperCase()), h('div', h('b', a.n), h('small', 'quiere ser tu amigo')), h('button.btn.pri', { type: 'button', onclick: () => { this.S.accept(a); this.askCards(); } }, 'Aceptar'), h('button.invX', { type: 'button', ariaLabel: 'No aceptar', onclick: () => { this.S.refuse(a); this.askCards(); } }, icon('cerrar')))); this.title(); }
  title() { const n = this.cards.children.length; document.title = n && !this.o.game.running ? `(${n}) ${this.tit}` : this.tit; }
  // ---------------------------------------------------------------- dibujo
  later() { clearTimeout(this.pt); this.pt = setTimeout(() => this.paint(), 60); }
  paint() {
    if (this.o.game.running) return; const S = this.S, L = this.lobby, act = L.active, inn = new Set(act ? L.players.map((p) => p.fid) : []), B = $('netBtn'), on = S.L.filter((f) => S.on.has(f.id)); B.innerHTML = ''; B.classList.toggle('live', act);
    // botón de la cabecera: con sala, los cuatro puestos; sin ella, cuántos amigos hay conectados
    if (act) for (let k = 0; k < 4; k++) { const p = L.players[k]; add(B, h('span.av' + (p ? (p.idx === 0 || p.rdy ? '.ok' : '') : '.no'), { data: { tip: p ? p.name : 'Hueco libre' } }, p ? p.name[0].toUpperCase() : icon('plus'))); } else add(B, icon('mp'), on.length ? h('em', String(on.length)) : null); B.ariaLabel = act ? `Sala, ${L.players.length} de 4` : `Amigos, ${on.length} conectados`; B.dataset.tip = act ? 'Sala y amigos' : 'Amigos y partida en red'; if (act) delete B.dataset.tip;
    const nt = document.querySelector('#hmGo [data-k=net] small'); if (nt) nt.textContent = act ? `Sala abierta, ${L.players.length} de 4` : on.length ? `${on.length} ${on.length > 1 ? 'amigos conectados' : 'amigo conectado'}` : 'De 2 a 4 jugadores';
    const F = $('frList'), G = store.get('grupo', null); F.innerHTML = ''; if (!S.ok) { add(F, h('p.mNote', 'Este navegador no deja guardar amigos. El código de la sala funciona igual.')); return; }
    const grp = !act && G && Date.now() - G.at < 432e5 ? G.ids.filter((id) => S.on.get(id) && S.on.get(id).s !== 'juego') : []; if (grp.length) add(F, h('button.btn.pri', { type: 'button', onclick: () => this.invite(grp) }, 'Reunir al último grupo'));
    const rank = (f) => { const p = S.on.get(f.id); return p ? (p.s === 'sala' ? 0 : p.s === 'menu' ? 1 : 2) : f.st === 'pend' ? 3 : 4; }; for (const f of S.L.filter((q) => !inn.has(q.id)).sort((a, b) => rank(a) - rank(b) || a.n.localeCompare(b.n))) {
      const p = S.on.get(f.id), full = p && p.k >= 4, sent = Date.now() - (this.sent.get(f.id) || 0) < 20000, t = !p ? (f.st === 'pend' ? 'Sin respuesta todavía' : 'Desconectado') : p.s === 'sala' ? `En una sala${p.m ? ', ' + p.m : ''}, ${p.k} de 4` : p.s === 'juego' ? `Jugando${p.m ? ', ' + p.m : ''}` : 'En el menú';
      const b = !p ? null : p.s === 'sala' && p.c && !full && !(act && L.players.length > 1) ? h('button.btn.sm.pri', { type: 'button', onclick: () => this.enter(p.c) }, 'Entrar') : act && L.players.length >= 4 ? null : h('button.btn.sm', { type: 'button', disabled: sent, onclick: () => this.invite([f.id]) }, sent ? 'Invitado' : 'Invitar');
      add(F, h('div.fr' + (p ? '.on' : ''), f.st === 'pend' && !p ? { data: { tip: 'Su enlace lo hizo otro navegador o el archivo de PC, o tiene el juego cerrado. Invítale con el enlace de la sala y se arregla solo' } } : null, h('span.av' + (p ? (p.s === 'juego' ? '.wa' : '.ok') : ''), f.n[0].toUpperCase()), h('div', h('b', f.n), h('small', t)), b, h('button.frX', { type: 'button', ariaLabel: 'Quitar a ' + f.n, data: { tip: 'Quitar de amigos' }, onclick: async () => { if (await modal('Quitar de amigos', `${f.n} dejará de verte conectado y tú a él.`, [[1, 'Quitar', 'bad'], [0, 'Cancelar']])) S.remove(f.id); } }, icon('del'))));
    }
    const R = S.seen.filter((q) => !S.get(q.id)); if (R.length) { add(F, h('div.sh', 'Añadir como amigo')); for (const q of R.slice(0, 4)) add(F, h('div.fr.on', h('span.av', q.n[0].toUpperCase()), h('div', h('b', q.n)), h('button.btn.sm', { type: 'button', onclick: () => { S.add(q.id, q.n); this.lobby.msg(`Petición enviada a ${q.n}.`); } }, 'Añadir'))); }
    if (!S.L.length && !R.length) add(F, h('p.mNote', 'Pasa tu enlace a quien juegue contigo. Os veréis conectados y os invitaréis con un clic.')); else if (S.up && !S.conns.length) add(F, h('p.mNote', 'Conectando con la lista de amigos…'));
  }
}
