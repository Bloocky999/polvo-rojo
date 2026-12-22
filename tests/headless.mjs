// Partida entera sin navegador: mismo código que el juego (sim/game.js), sin dibujo ni sonido.
import { createHash } from 'node:crypto';
import { newGame, buildWorld, deploy, stepWorld } from '../js/sim/game.js';
const n3 = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
export const DUSK = { sun: n3([-0.834, 0.291, 0.469]), night: false }, NIGHT = { sun: n3([0.41, 0.49, 0.766]), night: true };
export const DT = 1 / 60, SQUAD = ['mg', 'medic', 'ammo'];
export function mandos() { return { keys: new Set(), press: new Set(), mouseL: false, mouseR: false, wx: 0, wy: 0, held(k) { return this.keys.has(k); }, pressed(k) { return this.press.has(k); } }; }
export function partida({ seed = 4242, map = 'proc', diff = 'veterano', env = DUSK, role = 'rifle', net = null, roster, me = 0, client = false, size, cap, rIn, inicio, war, changes, crew } = {}) {
  const g = newGame({ diff }); g.net = net; buildWorld(g, { map, seed, env, size, cap, rIn, war, changes }); if (g.stream) { if (inicio) Object.assign(g.terr.start, inicio); g.stream.prime(g.terr.start.x, g.terr.start.y); } deploy(g, { roster: roster || [{ name: 'Tú', role }], me, client, squadRoles: SQUAD, crew });
  g.inp = mandos(); g.inp.wx = g.player.a.x - 10; g.inp.wy = g.player.a.y; g.running = true; return g;
}
export function pasos(g, n, antes) { for (let i = 0; i < n; i++) { antes && antes(i, g); stepWorld(g, DT, g.inp); g.inp.press.clear(); } return g; }
// huella del estado de la partida: posiciones, salud, munición y decisiones de todos, sin redondear
export function huella(g) {
  const h = createHash('sha256'), f = new Float64Array(8);
  for (const a of g.actors) { f.set([a.x, a.y, a.aim, a.health.blood, a.gun.mag + a.gun.chamber, a.supp, a.alive ? 1 : 0, a.health.p.thorax]); h.update(new Uint8Array(f.buffer)); }
  h.update(g.ai.map((q) => q.state).join()); h.update(g.doors.list.map((d) => (d.open ? 1 : 0) + ':' + d.ang.toFixed(6) + ':' + (d.lockHP ?? '')).join()); h.update([...g.brokenGlass].join()); h.update(g.brokenProps.join()); h.update(String(g.ballistics.list.length));
  return h.digest('hex').slice(0, 16);
}
// guion fijo del jugador: avanza hacia el oeste, dispara y da órdenes
export function guion(i, g) {
  const I = g.inp; I.keys.clear(); I.mouseL = false; const t = i / 60;
  if (t > 1 && t < 14) I.keys.add('KeyA'); if (t > 5 && t < 12) I.keys.add('ShiftLeft'); if (t > 14 && t < 18) I.keys.add('KeyW');
  I.wx = g.player.a.x - 25; I.wy = g.player.a.y + Math.sin(t) * 6; if (t > 15 && (t % 2) < 0.4) I.mouseL = true;
}
