// Puertos de presentación: lo único que la simulación sabe del dibujo, el sonido y la interfaz es que puede avisarles.
// Con estas versiones vacías una partida entera corre sin navegador (pruebas, medidas). En el juego, game.fx es
// render/fx.js, game.audio es audio/engine.js y game.hud es ui/hud.js. Ningún aviso devuelve nada que cambie la partida,
// salvo speak(), cuya duración sale del texto y es la misma en los dos casos.
import { speechDur } from '../audio/speech.js';
const nop = () => {};
export const FX_EVENTS = ['muzzle', 'casing', 'magDrop', 'impact', 'holeDecal', 'blood', 'bloodPool', 'footprint', 'drip', 'dustStep', 'glassBreak', 'smokeTrail', 'light', 'decal', 'barrelSmoke', 'canBlow', 'launch', 'rocketSmoke', 'blast', 'shake', 'kick', 'fire'];
export class NullFX { constructor() { for (const k of FX_EVENTS) this[k] = nop; } }
export class NullAudio {
  constructor() { for (const k of ['foley', 'play', 'impact', 'shard', 'crack', 'gunshot', 'explosion', 'step', 'casing', 'radio', 'hurt', 'ring', 'oneShot', 'voice', 'resume', 'prewarm', 'addEmitter', 'setVolumes', 'update']) this[k] = nop; }
  speak(lang, sit) { return speechDur(lang, sit); }
}
