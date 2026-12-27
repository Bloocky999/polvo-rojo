// Lo que cada partida engancha a la página (oyentes de la ventana, relojes, observadores) y hay que soltar al acabarla, porque la página no se recarga:
// del menú se sale a otra partida con la misma conexión, los mismos sonidos y la misma gráfica. Solo apunta mientras hay partida (live); lo que pide el
// menú se queda para siempre.
const L = new Set();
export const arena = {
  live: false,
  add(off) { if (this.live) L.add(off); return off; },
  on(t, k, f, o) { t.addEventListener(k, f, o); this.add(() => t.removeEventListener(k, f, o)); },
  every(f, ms) { const i = setInterval(f, ms); this.add(() => clearInterval(i)); return i; },
  clear() { for (const f of L) try { f(); } catch (e) { console.error(e); } L.clear(); this.live = false; },
};
