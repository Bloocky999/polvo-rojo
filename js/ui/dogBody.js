// La silueta del perro, en el estado físico (hud.js) y en el menú médico (body.js): una sola para todas las razas, de perfil, con el mismo lenguaje que la de persona (index.html):
// piezas planas de cortes rectos, separadas por un hueco igual y sin pies. Las zonas llevan los mismos nombres: las patas delanteras son los brazos y las
// traseras, las piernas; mira a la derecha, así que las del lado derecho son las de delante. La cola va con el vientre.
export const DOGZ = {
  legL: 'M42.4 60.2L52.4 63.4L49 73.4L41.4 84L43.6 100H34L31.4 83.6L39.4 72Z', armL: 'M77.4 68L86.6 65.4L88.6 100H79.6Z',
  stomach: 'M23.5 38.6L53.6 37.6V61.4L42 57.8L18.8 45ZM20.6 39L15.6 44L6 40.4L.4 30.8L1 19.4L7 29.4L12.6 34.8Z',
  thorax: 'M55.6 37.6L71 36.4L83.5 21.6L97.6 33.6L93 49L85.6 63.4L77 65.8L55.6 62Z',
  legR: 'M17.4 46.6L40.2 59.2L37 71L27 83L28.6 100H19L15.6 82.4L20.6 69.6L14.2 57Z', armR: 'M63.6 65.6L75.2 67.8L73.4 100H64.4Z',
  head: 'M85 19.8L87.4 3L97.4 12.6L103.6 14L108 19.8L120.6 22.4V29L115 33L102.4 35L99 31.8Z' };
export const DOG = { box: '-1 0 124 102', svg: Object.keys(DOGZ).map((k) => `<path id="b_${k}" d="${DOGZ[k]}"/>`).join('') };
// las vidas que le quedan, sobre el lomo: tres piezas como las de la silueta, y vacías las perdidas
export const pawPips = (n, max = 3) => Array.from({ length: max }, (_, i) => `<path class="pip${i < n ? '' : ' no'}" d="M${27 + i * 12} 23h9.4v6h-9.4z"/>`).join('');
