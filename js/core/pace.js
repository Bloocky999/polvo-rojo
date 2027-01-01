// El ritmo de dibujo. El juego no es lo único que usa la tarjeta gráfica: un vídeo en otra ventana del navegador comparte la misma, y si aquí se
// llena del todo, el vídeo se congela. Se mide lo que tarda la gráfica en cada fotograma y se deja siempre una parte libre: primero dibujando la mitad
// (o un tercio) de las veces en pantallas rápidas, sin bajar de unos 60, y si no basta, con menos resolución (renderer.js). En pausa y sin la
// ventana delante se dibuja lo justo. La simulación no cambia: los pasos que tocan se dan igual en el fotograma siguiente.
export const FULL = 0.85, FREE = 0.6, IDLE = 10, AWAY = 30;
export class Pace {
  constructor() { this.lim = 0; this.raf = 16.7; this.gpu = 0; this.div = 1; this.n = 0; this.next = 0; this.prev = 0; this.seen = []; this.t = 0; }
  // lo que tendría que pasar entre dos fotogramas dibujados, en ms
  get period() { return Math.max(this.idle ? 1000 / this.idle : 0, this.lim ? 1000 / this.lim : 0, this.raf * (this.lim ? 1 : this.div)); }
  // parte del tiempo que la gráfica está ocupada (0 si no se puede medir)
  get load() { return this.gpu / this.period; }
  cost(ms) { this.gpu = this.gpu ? this.gpu + (ms - this.gpu) * 0.15 : ms; }
  // se llama en cada refresco de la pantalla. ¿toca dibujar? o: { paused, away }
  due(now, o = {}) {
    const d = now - this.prev; this.prev = now; if (d > 2 && d < 60) { this.seen.push(d); if (this.seen.length >= 90) { this.raf = this.seen.sort((a, b) => a - b)[30]; this.seen.length = 0; } } // el refresco de la pantalla, sin contar los tirones
    this.idle = o.paused ? IDLE : o.away ? AWAY : 0; this.n++;
    if (!this.idle && !this.lim) { this.next = now; return this.n % this.div === 0; }
    const P = this.period; if (now < this.next - 1.5) return false; this.next = Math.max(this.next + P, now - P); if (this.next < now) this.next += P; return true;
  }
  // cada par de segundos: ¿sobra o falta gráfica? Solo cambia cuántas veces se dibuja; devuelve cuánto hay que tocar la resolución: -1, 0 o 1
  review() {
    if (!this.gpu || this.idle) return 0; const L = this.load, hz = 1000 / this.raf; if (L > FULL) { if (!this.lim && hz / (this.div + 1) >= 57) { this.div++; return 0; } return -1; }
    if (L < FREE) { if (this.res < 1) return 1; if (!this.lim && this.div > 1 && this.gpu / (this.raf * (this.div - 1)) < FREE) this.div--; } return 0;
  }
}
