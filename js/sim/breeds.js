// Las razas del perro y en qué es mejor cada una. Todo lo que el perro hace sale de aquí: lo que corre, lo que carga, a quién puede arrastrar, lo que
// huele y oye, lo que muerde y lo que aguanta, y cuánto tarda la milicia en fijarse en que no es un perro del pueblo.
//   kg    lo que pesa · run a la carrera (m/s) · trot al trote · st fondo (1, normal) · bag alforjas [ancho, alto] · mouth lo que levanta con la boca (kg)
//   pull  hasta cuánto puede arrastrar (kg, el herido con todo lo que lleva); 0, a nadie · nose y ear, olfato y oído (1, normal)
//   bite  fuerza en el forcejeo · hurt cuánto daño le hace lo que le hace daño · dis cuánto llama la atención de cerca
export const BREEDS = [
  { id: 'mal', n: 'Malinois', kg: 29, run: 9.2, trot: 4.5, st: 1.2, bag: [5, 4], mouth: 7, pull: 109, nose: 1.05, ear: 1.15, bite: 1, hurt: 0.62, dis: 1.25, q: 'Rápido y con buena mordida' },
  { id: 'gsd', n: 'Pastor alemán', kg: 36, run: 8.5, trot: 4.3, st: 1, bag: [6, 4], mouth: 9, pull: 114, nose: 1.1, ear: 1.15, bite: 0.92, hurt: 0.57, dis: 1.25, q: 'Vale para todo, y oye muy bien' },
  { id: 'lab', n: 'Labrador', kg: 32, run: 8, trot: 4.2, st: 1.05, bag: [6, 4], mouth: 10, pull: 106, nose: 1.2, ear: 1, bite: 0.6, hurt: 0.6, dis: 0.9, q: 'Gran olfato, y trae lo que haga falta' },
  { id: 'gol', n: 'Golden', kg: 31, run: 7.9, trot: 4.2, st: 1, bag: [6, 4], mouth: 10, pull: 104, nose: 1.12, ear: 0.95, bite: 0.5, hurt: 0.62, dis: 0.75, q: 'Trae de todo y no levanta sospechas' },
  { id: 'hus', n: 'Husky', kg: 25, run: 8.6, trot: 4.6, st: 1.8, bag: [6, 5], mouth: 7, pull: 117, nose: 0.85, ear: 1.1, bite: 0.7, hurt: 0.6, dis: 1, q: 'Hecho para tirar: no se cansa' },
  { id: 'rot', n: 'Rottweiler', kg: 50, run: 7.4, trot: 3.9, st: 0.7, bag: [7, 5], mouth: 12, pull: 135, nose: 0.95, ear: 0.9, bite: 1.25, hurt: 0.45, dis: 1.1, deep: 1, q: 'Arrastra a cualquiera, pero se cansa pronto' },
  { id: 'cor', n: 'Corgi', kg: 13, run: 6.6, trot: 3.8, st: 0.95, bag: [4, 3], mouth: 3.8, pull: 0, nose: 0.95, ear: 1.15, bite: 0.32, hurt: 0.72, dis: 0.5, small: 1, q: 'Pequeño y con el oído fino: pasa por perro de la calle' },
  { id: 'sal', n: 'Salchicha', kg: 9, run: 5.8, trot: 3.4, st: 0.75, bag: [3, 3], mouth: 2.6, pull: 0, nose: 1.3, ear: 0.9, bite: 0.22, hurt: 0.78, dis: 0.4, small: 1, q: 'El mejor olfato del equipo, a ras de suelo' }];
export const BODY = 80; // kg de una persona sin nada encima
// lo que pesa alguien con todo lo que lleva, para quien tenga que tirar de él
export function kgOf(o) { if (o.k9) return BREEDS[o.k9.b].kg + 2; return BODY + (o.inv ? o.inv.weight() : o.captive || o.hostage || o.team !== 0 ? 3 : 20) + (o.carry ? 14 : 0); }
// a qué velocidad lo arrastra (m/s): cuanto más cerca de su límite, más despacio
export const haul = (br, kg) => (br.pull ? Math.max(0.5, Math.min(1.25, 1.6 - 0.95 * (kg / br.pull))) : 0.4);
