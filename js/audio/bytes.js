// Los sonidos van en base64 dentro del código (así el juego cabe en un solo archivo), salvo en la app de Windows: allí son archivos y cada uno se pide como
// { f: archivo, o: desde, n: bytes }. Aquí se da igual uno que otro.
const F = new Map();
export const file = (f) => { let p = F.get(f); if (!p) F.set(f, (p = fetch(f).then((r) => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.arrayBuffer(); }))); return p; };
export const b64 = (s) => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };
export const bytes = async (s) => (typeof s === 'string' ? b64(s).buffer : (await file(s.f)).slice(s.o, s.o + s.n));
