// La luz de los pueblos de Karzhán. No hay red eléctrica: las farolas de cada pueblo cuelgan de su grupo electrógeno, que está en la calle, zumba y se
// puede volar (demo.js: carga con F, cohete, mortero o varias granadas). Una capital tiene varios y cada uno alimenta su parte. Dónde están lo decide el
// generador del mapa (world/territory.js, feeds): cada farola lleva apuntado el número de su grupo en l.pw. Aquí no se guarda nada más: si ese objeto está
// roto, no hay luz; así vale igual para lo guardado, para la red y para el trozo que se vuelve a cargar.
//   · a oscuras, sin linterna ni visor, la milicia ve a diez metros en vez de a cincuenta (ai.js, darkSee), y vosotros también
//   · los que estaban de guardia encienden la linterna: se les ve venir, pero alumbran
//   · a los vecinos no les hace ninguna gracia
import { dist, S as RG } from '../core/util.js';
export const PW = 700000000;
export const dark = (g, l) => !!l.pw && g.brokenIds.has(l.pw);
export class Power {
  constructor(g) { this.g = g; g.power = this; this.pre = 'luz#'; g.events.on('propBroken', (p) => { if (p && p.type === 'genset' && (p.gid || p.id) >= PW) this.out(p); }); }
  get auth() { return !this.g.net || this.g.net.isHost; }
  sec(id) { const T = this.g.terr, k = id - PW; if (!T || !T.secs) return null; if (k < 100000) return T.secs.find((S) => S.id === k) || null; const s = T.sites[Math.floor((k - 100000) / 16) - 1]; return (s && s.sec && T.secs[s.sec - 1]) || null; }
  out(p) {
    const g = this.g; if (!g.stream || !g.running) return; const id = p.gid || p.id, S = this.sec(id), n = [...g.stream.data.values()].some((D) => D.lights.some((l) => l.pw === id)); g.stream.lights(); if (!n) return; g.events.emit('power', id, p.x, p.y);
    if (g.night) { g.audio?.play('mine_find', p.x, p.y, { gain: 0.8, wet: 0.4, rate: 0.4 }); g.hud?.toast?.(S ? (S.t === 'capital' ? `Un barrio de ${S.n} se queda a oscuras` : `${S.n} se queda a oscuras`) : 'Se va la luz'); } if (!this.auth) return;
    if (g.night) for (const h of g.hostiles) { const a = h.a; if (!a.alive || a.asleep || a.veh || a.mount || dist(a.x, a.y, p.x, p.y) > 190 || RG.next() > 0.5) continue; g.later(1.5 + RG.next() * 5, () => { if (a.alive && !a.gone) a.torch = a.watch = true; }); }
    if (S && g.lib && (S.t === 'pueblo' || S.t === 'capital')) g.lib.sway(S.id, S.t === 'capital' ? -0.03 : -0.08, 'Se han quedado sin luz por nuestra culpa');
  }
  acts() { return []; } act() { return ''; } update() {}
}
