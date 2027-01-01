// Lo que la app le da al juego. Se ejecuta antes que él en cada carga.
(() => {
  if (window.top !== window || window.__app) return; const di = (m) => window.ipc.postMessage(m); let full = {full};
  // pantalla completa: la de la ventana. El juego la pide como en la web y no nota la diferencia, pero aquí Escape no saca de ella
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => (full ? document.documentElement : null) });
  Element.prototype.requestFullscreen = async function () { if (!full) di('pantalla:1'); }; document.exitFullscreen = async () => { if (full) di('pantalla:0'); };
  addEventListener('keydown', (e) => { if (e.code === 'F11' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); di('pantalla'); } }, { capture: true });
  // versión nueva ya bajada: se estrena sola al volver al menú (el juego recarga la página); si ya se está en él, un aviso pequeño para hacerlo ahora
  let hay = false, caja = null; const jugando = () => { const g = window.__game; return !!(g && g.running && !g.ended); };
  const pinta = () => { if (!hay || caja || location.pathname !== '/' || jugando() || !document.body) return;
    caja = document.createElement('button'); caja.type = 'button'; caja.innerHTML = '<b>Hay una versión nueva</b><span>Actualizar</span>'; caja.style.cssText = 'position:fixed;left:50%;top:1.1rem;transform:translateX(-50%);z-index:99999;display:flex;gap:.9rem;align-items:center;padding:.55rem .6rem .55rem .95rem;border:1px solid rgba(214,220,206,.24);border-radius:3px;background:#181b19f2;color:#e9e7dd;font:500 .9rem "Saira Semi Condensed",sans-serif;cursor:pointer;box-shadow:0 6px 24px #0009'; caja.lastChild.style.cssText = 'padding:.25rem .7rem;border-radius:2px;background:#cdb98c;color:#15150f;font-weight:600'; caja.firstChild.style.fontWeight = '500'; caja.onclick = () => location.reload(); document.body.append(caja); };
  setInterval(() => { if (caja && jugando()) { caja.remove(); caja = null; } else pinta(); }, 1000);
  window.__app = { v: {v}, pantalla(k) { if (k === full) return; full = k; document.dispatchEvent(new Event('fullscreenchange')); }, nueva() { hay = true; pinta(); } };
})();
