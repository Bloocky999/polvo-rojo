// Controles táctiles (móvil, apaisado):
//  · Joystick izquierdo flotante: moverse (empujarlo hasta el borde = correr).
//  · Joystick derecho flotante: apuntar; llevarlo al borde dispara. La mira se queda donde la dejas.
//  · Tocar el escenario fija la mira en ese punto; doble toque marca enemigo o posición.
//  · Botones: disparar, mira, recargar, agacharse, granada (mantener = arco, soltar = lanzar), asomarse,
//    arma 1/2, M203, acción contextual (puertas, armas fijas, registrar), atajos 4-7, equipo, mapa,
//    inventario, médico, pausa, zoom.
// Casi todo se traduce a las mismas teclas que usa el teclado (eventos sintéticos), así la lógica es una sola.
const isTouch = () => matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
export function touchCapable() { return isTouch(); }

export class TouchControls {
  constructor(game, inp) {
    this.g = game; this.inp = inp; this.sticks = {}; this.held = new Set(); this.adsOn = false; this.fireBtn = false;
    document.body.classList.add('touch');
    const root = (this.root = document.createElement('div')); root.id = 'touchUI';
    root.innerHTML = `
      <div class="tz" id="tzL"></div><div class="tz" id="tzR"></div>
      <div class="stick" id="stL"><i></i></div><div class="stick" id="stR"><i></i></div>
      <button class="tb big" data-act="fire">Fuego</button>
      <button class="tb" data-act="ads">Mira</button>
      <button class="tb" data-key="KeyR">Recarga</button>
      <button class="tb" data-key="KeyC" data-toggle="crouch">Agachar</button>
      <button class="tb" data-hold="KeyG">Granada</button>
      <button class="tb sm" data-act="weapon">1/2</button>
      <button class="tb sm" data-key="Digit3" id="tbGL">M203</button>
      <button class="tb lean" data-hold="KeyQ">◀ Asomar</button>
      <button class="tb lean" data-hold="KeyE">Asomar ▶</button>
      <button class="tb lean" data-hold="Space">Por encima</button>
      <div class="ttop">
        <button class="tb tt" data-act="orders">Equipo</button>
        <button class="tb tt" data-key="KeyM">Mapa</button>
        <button class="tb tt" data-key="Tab">Inv.</button>
        <button class="tb tt" data-key="KeyH">Méd.</button>
        <button class="tb tt" data-key="KeyL">Luz</button>
        <button class="tb tt" data-key="KeyN">Visor</button>
        <button class="tb tt" data-act="zoomOut">−</button><button class="tb tt" data-act="zoomIn">+</button>
        <button class="tb tt" data-key="Escape">❚❚</button>
      </div>
      <div class="tord" id="tOrd" hidden>
        ${this.g.case ? '<button class="tb" data-key="KeyB">Conmigo</button><button class="tb" data-key="KeyU">Limpiar habitación</button><button class="tb" data-key="KeyZ">La que toca</button><button class="tb" data-key="KeyX">Alto</button><button class="tb" data-key="KeyY">Equipo</button><button class="tb" data-key="KeyT">A la señal</button><button class="tb" data-act="more">Órdenes</button><button class="tb" data-key="Yell">¡Policía!</button>' : `<button class="tb" data-key="KeyZ">Seguidme</button><button class="tb" data-key="KeyX">Mantened</button><button class="tb" data-key="KeyY">Id a la mira</button>
        <button class="tb" data-key="Digit8">Suprimid</button><button class="tb" data-key="KeyP">Máscara</button><button class="tb" data-key="KeyB">Reagrupad</button><button class="tb" data-key="KeyT">Fuego libre/alto</button><button class="tb" data-act="mark">Marcar mira</button><button class="tb" data-act="more">Más órdenes</button><button class="tb" data-key="KeyP">Pedir apoyo</button>`}
      </div>
      <div id="rotMsg"><b>Gira el móvil</b><span>Se juega en horizontal</span></div>`;
    document.body.appendChild(root);
    const $ = (s) => root.querySelector(s);
    this.stL = $('#stL'); this.stR = $('#stR');
    // ---- joysticks flotantes
    for (const [zid, side] of [['#tzL', 'L'], ['#tzR', 'R']]) {
      const z = $(zid);
      z.addEventListener('pointerdown', (e) => { e.preventDefault(); this.wake(); if (this.sticks[side]) return; z.setPointerCapture(e.pointerId); this.sticks[side] = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; this.drawStick(side); });
      z.addEventListener('pointermove', (e) => { const S = this.sticks[side]; if (!S || S.id !== e.pointerId) return; e.preventDefault(); S.x = e.clientX; S.y = e.clientY; this.drawStick(side); });
      const end = (e) => { const S = this.sticks[side]; if (!S || S.id !== e.pointerId) return; this.sticks[side] = null; this.drawStick(side); if (side === 'R') this.aimFire = false; };
      z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
    }
    // ---- botones
    root.querySelectorAll('.tb').forEach((b) => {
      const down = (e) => { e.preventDefault(); e.stopPropagation(); this.wake(); b.classList.add('on');
        const k = b.dataset.key, h = b.dataset.hold, a = b.dataset.act;
        if (k) { this.tap(k); if (k !== 'Escape' && k !== 'KeyM' && k !== 'Tab' && k !== 'KeyH' && b.closest('#tOrd')) $('#tOrd').hidden = true; }
        if (h) { this.keyDown(h); this.held.add(h); }
        if (a === 'fire') this.fireBtn = true;
        if (a === 'ads') { this.adsOn = !this.adsOn; b.classList.toggle('lit', this.adsOn); }
        if (a === 'weapon') { const P = this.g.player?.a; this.tap(P && P.gi === 0 ? 'Digit2' : 'Digit1'); }
        if (a === 'orders') $('#tOrd').hidden = !$('#tOrd').hidden;
        if (a === 'more') { this.inp.press.add('Backquote'); $('#tOrd').hidden = true; }
        if (a === 'mark') { this.inp.press.add('Mark'); $('#tOrd').hidden = true; }
        if (a === 'zoomIn') this.g.zoomT = Math.min(this.g.case ? 3.4 : 1.75, (this.g.zoomT || 1) * 1.18);
        if (a === 'zoomOut') this.g.zoomT = Math.max(this.g.case ? 0.95 : this.g.terr ? 0.34 : 0.42, (this.g.zoomT || 1) / 1.18);
        if (b.dataset.toggle === 'crouch') setTimeout(() => b.classList.toggle('lit', !!this.g.player?.crouchT), 60);
      };
      const up = (e) => { b.classList.remove('on'); const h = b.dataset.hold; if (h && this.held.has(h)) { this.keyUp(h); this.held.delete(h); } if (b.dataset.act === 'fire') this.fireBtn = false; };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    // ---- tocar el escenario: fijar la mira; doble toque: marcar
    const cv = document.querySelector('canvas#game') || document.body;
    addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || !this.g.running || this.g.paused || e.target.closest('#touchUI .tb, #touchUI .tz, .ui, .screen, #quick, #prompt')) return;
      const R = this.g.renderer; if (!R) return; this.wake(); const [wx, wy] = R.toWorld(e.clientX, e.clientY);
      this.inp.touchAim = { abs: true, x: wx, y: wy }; const now = performance.now();
      if (this.lastTap && now - this.lastTap.t < 320 && Math.hypot(e.clientX - this.lastTap.x, e.clientY - this.lastTap.y) < 40) { this.inp.press.add('Mark'); this.lastTap = null; } else this.lastTap = { t: now, x: e.clientX, y: e.clientY };
    }, { passive: true });
    // ---- atajos 4-7 (la barra del HUD se vuelve tocable) y acción contextual (el aviso del centro)
    document.getElementById('quick').addEventListener('pointerdown', (e) => { const qb = e.target.closest('.qb'); if (!qb) return; e.preventDefault(); e.stopPropagation(); const k = [...qb.parentNode.children].indexOf(qb); this.tap('Digit' + (4 + k)); });
    const pr = document.getElementById('prompt');
    pr.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const t = (pr.querySelector('kbd')?.textContent || '') + ' ', P = this.g.player.a; if (/mantén F /.test(t)) { this.keyDown('KeyF'); this.held.add('KeyF'); } else if (P.veh || /^E /.test(t)) this.tap('KeyE'); else if (/F $/.test(t) || /^F /.test(t)) { this.keyDown('KeyF'); this.held.add('KeyF'); } else if (/^Tab /.test(t)) this.tap('Tab'); else if (/^H /.test(t)) this.tap('KeyH'); });
    const prUp = () => { if (this.held.has('KeyF')) { this.keyUp('KeyF'); this.held.delete('KeyF'); } }; pr.addEventListener('pointerup', prUp); pr.addEventListener('pointercancel', prUp);
    // las interfaces (inventario, médico) necesitan botón de cerrar y de girar en táctil
    // (se activan al levantar el dedo solo si el toque empezó en ellos: así el «click» fantasma del botón
    // que abrió el menú no los dispara)
    const btn = (head, txt, fn, instant) => { const c = document.createElement('button'); c.className = 'tclose'; c.textContent = txt; let armed = false;
      c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); armed = true; if (instant) fn(); });
      c.addEventListener('pointerup', (e) => { if (armed && !instant) fn(); armed = false; }); c.addEventListener('pointercancel', () => (armed = false)); head.appendChild(c); };
    for (const id of ['invUI']) { const el = document.getElementById(id); if (!el) continue; const head = el.querySelector('.uiHead');
      btn(head, 'Cerrar', () => this.tap(id === 'invUI' ? 'Tab' : 'KeyH'));
      if (id === 'invUI') btn(head, 'Girar', () => this.tap('KeyR'), true);
      if (id === 'medUI') btn(head, 'Tratar todo', () => this.tap('Space')); }
  }
  wake() { this.g.audio?.resume(); }
  keyDown(code) { dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true })); }
  keyUp(code) { dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true })); }
  tap(code) { this.keyDown(code); setTimeout(() => this.keyUp(code), 70); }
  drawStick(side) {
    const S = this.sticks[side], el = side === 'L' ? this.stL : this.stR;
    if (!S) { el.style.display = 'none'; return; }
    const R = 58, dx = S.x - S.x0, dy = S.y - S.y0, l = Math.hypot(dx, dy), k = l > R ? R / l : 1;
    el.style.display = 'block'; el.style.left = S.x0 + 'px'; el.style.top = S.y0 + 'px';
    el.firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`; el.classList.toggle('hot', side === 'R' && l > R * 0.9); el.classList.toggle('run', side === 'L' && l > R * 0.92);
  }
  // cada paso: vuelca los sticks y botones al estado de entrada del juego
  update() {
    const inp = this.inp, g = this.g, P = g.player?.a; if (!P) return;
    const L = this.sticks.L, R = this.sticks.R, RAD = 58;
    if (L && !inp.locked) { const dx = L.x - L.x0, dy = L.y - L.y0, l = Math.hypot(dx, dy); const m = Math.min(1, l / RAD); inp.ax = l > 6 ? (dx / l) * m : 0; inp.ay = l > 6 ? (dy / l) * m : 0; inp.sprint = l > RAD * 0.92; }
    else { inp.ax = inp.ay = 0; inp.sprint = false; }
    if (R && !inp.locked) { const dx = R.x - R.x0, dy = R.y - R.y0, l = Math.hypot(dx, dy), m = Math.min(1, l / RAD);
      if (l > 8) inp.touchAim = { abs: false, ang: Math.atan2(dy, dx), dist: 3 + m * m * (this.adsOn ? 40 : 24) }; this.aimFire = l > RAD * 0.9; }
    inp.mouseL = !inp.locked && (this.fireBtn || !!this.aimFire);
    inp.mouseR = !inp.locked && this.adsOn;
    const gl = document.getElementById('tbGL'); if (gl) gl.style.display = P.primary && P.primary.gl ? '' : 'none';
  }
}
