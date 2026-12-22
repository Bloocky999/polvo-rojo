// Guardado seguro. Cada partida tiene dos huecos y se escribe siempre en el más antiguo: si algo se corta a mitad, el otro sigue
// entero. Cada hueco lleva versión, número de orden y suma de comprobación, y tras escribir se vuelve a leer y se comprueba.
// Usa IndexedDB; si no hay (ventana privada, página incrustada), localStorage; y si tampoco, memoria, y lo dice.
const DB = 'polvorojo', ST = 'partidas';
export const FORMAT = 1;
export const crc = (s) => { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul((b << 5) | (b >>> 27), 5) + c + 0xe6546b64 | 0; } return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0'); };
export function memoryStore(m = new Map()) { return { name: 'memoria', m, async get(k) { return m.get(k) ?? null; }, async set(k, v) { m.set(k, v); }, async del(k) { m.delete(k); }, async keys() { return [...m.keys()]; } }; }
function idb() { return new Promise((ok, no) => { let r; try { r = indexedDB.open(DB, 1); } catch (e) { no(e); return; } r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('bloqueada')); r.onsuccess = () => { const d = r.result, run = (mode, f) => new Promise((a, b) => { const t = d.transaction(ST, mode), q = f(t.objectStore(ST)); t.oncomplete = () => a(q.result ?? null); t.onerror = t.onabort = () => b(t.error || new Error('cancelada')); }); ok({ name: 'navegador', get: (k) => run('readonly', (s) => s.get(k)), set: (k, v) => run('readwrite', (s) => s.put(v, k)), del: (k) => run('readwrite', (s) => s.delete(k)), keys: () => run('readonly', (s) => s.getAllKeys()) }); }; }); }
function local() { const P = 'uc2.camp.', L = localStorage; L.setItem(P + 'x', '1'); L.removeItem(P + 'x'); return { name: 'navegador (espacio reducido)', async get(k) { return L.getItem(P + k); }, async set(k, v) { L.setItem(P + k, v); }, async del(k) { L.removeItem(P + k); }, async keys() { return Object.keys(L).filter((k) => k.startsWith(P)).map((k) => k.slice(P.length)); } }; }
export async function openStore() { try { const s = await idb(); await s.keys(); return s; } catch (e) { console.warn('IndexedDB no disponible:', e && e.message); } try { return local(); } catch (e) { console.warn('localStorage no disponible:', e && e.message); } return memoryStore(); }

// migraciones: MIG[n] pasa unos datos de la versión n a la n + 1. ver: versión que entiende el juego
export class Saves {
  constructor(store, ver, MIG = {}) { this.s = store; this.ver = ver; this.MIG = MIG; this.q = Promise.resolve(); this.seq = {}; }
  // los guardados van de uno en uno: dos a la vez podrían pisar los dos huecos
  save(id, data, meta) { const body = JSON.stringify(data); return (this.q = this.q.catch(() => {}).then(() => this.write(id, body, meta))); }
  async write(id, body, meta) {
    const A = await this.slot(id, 'a'), B = await this.slot(id, 'b'), seq = Math.max(A.ok ? A.h.seq : 0, B.ok ? B.h.seq : 0) + 1, to = !A.ok ? 'a' : !B.ok ? 'b' : A.h.seq < B.h.seq ? 'a' : 'b', head = JSON.stringify({ f: FORMAT, v: this.ver, seq, n: body.length, crc: crc(body), meta }), txt = head + '\n' + body;
    await this.s.set(id + '.' + to, txt); const C = await this.slot(id, to); if (!C.ok || C.h.seq !== seq) throw new Error('lo escrito no coincide con lo que se guardó'); return { seq, slot: to, bytes: txt.length };
  }
  async slot(id, k) { let t = null; try { t = await this.s.get(id + '.' + k); } catch (e) { return { ok: false, why: 'no se puede leer' }; } if (t === null || t === undefined) return { ok: false, why: 'vacío', none: true }; try { const i = t.indexOf('\n'), h = JSON.parse(t.slice(0, i)), body = t.slice(i + 1); if (h.f > FORMAT) return { ok: false, why: 'es de una versión más nueva del juego' }; if (body.length !== h.n) return { ok: false, why: 'se quedó a medias' }; if (crc(body) !== h.crc) return { ok: false, why: 'tiene datos alterados' }; return { ok: true, h, body }; } catch (e) { return { ok: false, why: 'no se puede leer' }; } }
  // lo último que esté entero. note: qué ha habido que hacer para recuperarlo
  async load(id) {
    const L = [await this.slot(id, 'a'), await this.slot(id, 'b')], G = L.filter((q) => q.ok).sort((a, b) => b.h.seq - a.h.seq), bad = L.filter((q) => !q.ok && !q.none); if (!G.length) throw new Error(bad.length ? `La partida guardada ${bad[0].why} y no hay copia anterior` : 'No existe esa partida');
    for (const g of G) { let d = JSON.parse(g.body), v = g.h.v; if (v > this.ver) throw new Error('Esta partida es de una versión más nueva del juego'); try { while (v < this.ver) { if (!this.MIG[v]) throw new Error(`No se puede convertir de la versión ${v}`); d = this.MIG[v](d); v++; } } catch (e) { if (g === G[G.length - 1]) throw e; continue; } return { data: d, meta: g.h.meta, seq: g.h.seq, note: bad.length ? `La copia más reciente ${bad[0].why}. Se ha cargado la anterior.` : g.h.v < this.ver ? 'Partida de una versión anterior, convertida.' : '' }; }
  }
  async list() { const ids = [...new Set((await this.s.keys()).filter((k) => /\.[ab]$/.test(k)).map((k) => k.slice(0, -2)))], out = []; for (const id of ids) { const L = [await this.slot(id, 'a'), await this.slot(id, 'b')].filter((q) => q.ok).sort((a, b) => b.h.seq - a.h.seq); out.push(L.length ? { id, ok: true, meta: L[0].h.meta, seq: L[0].h.seq, v: L[0].h.v } : { id, ok: false, meta: {} }); } return out.sort((a, b) => (b.meta.at || 0) - (a.meta.at || 0)); }
  async remove(id) { await this.q.catch(() => {}); await this.s.del(id + '.a'); await this.s.del(id + '.b'); }
}
