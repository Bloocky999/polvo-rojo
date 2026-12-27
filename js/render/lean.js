// Lo que se ve de un arma con patas cuando la vuelcan.
const PX = window.PIXI;
// de pie o volcado: t (0 a 1) es cuánto se ha tumbado hacia f. Visto desde arriba, lo que era altura pasa a ser largo hacia ese lado, y lo que era
// planta se estrecha. d: su propio giro · h: a qué altura estaba · k: cuánto se estrecha
const M9 = new PX.Matrix(); export function lean(o, x, y, d, t, f, h, k) { const c = Math.cos(f), s = Math.sin(f), q = 1 - k * t, m = M9.identity().scale(0.01, 0.01).rotate(d - f).scale(q, 1).rotate(f); m.tx = x + c * h * t; m.ty = y + s * h * t; o.transform.setFromMatrix(m); }
export const fallen = (M) => { const t = M.over ? M.tilt ?? 1 : 0; return t * t * (3 - 2 * t); };
