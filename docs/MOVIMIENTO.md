# Minimapa, saltos, supresores, aturdidoras, escuadra y conductores

**Minimapa** (`js/ui/minimap.js`): escala según el mapa, a pie o en vehículo, y velocidad. Tamaño o apagado en Ajustes (`ui.mini`). Los objetivos salen en la brújula, en el minimapa y, si están fuera de la pantalla, en su borde (`goalList` en `js/ui/hud.js`).

**Saltar** (`js/sim/vault.js`): Espacio andando hacia un muro bajo o una ventana, o F si no hay otra acción. Las ventanas con reja no se pueden cruzar.

**Supresores** (`CAN` en `js/sim/weapons.js`): M4A1, M4 con lanzagranadas, Mk 14 y Glock 19. Se ponen en el equipo o con O en partida. La escuadra copia lo que lleve su jefe.

**Aturdidoras** (`js/sim/stun.js`): con G pulsada, J cambia el tipo. Afectan a cualquiera, también a los tuyos.

**Escuadra** (`js/sim/post.js`): `STAY` (9 m) es lo que puede moverse el jefe sin que cambien de puesto; `OUT` (13 m), lo lejos que se colocan. No abren puertas para colocarse. El rehén liberado sí va pegado.

**Conductores** (`js/sim/maneuver.js`): de espaldas a la ruta, o sin salida, buscan una maniobra con varias marchas comprobando el contorno del vehículo. La búsqueda se reparte entre pasos. Si rozan, la vuelven a pensar. Los de cadenas giran sobre el sitio.

**Equipo antes de la partida** (`js/ui/equip.js`): arrastrar entre rejillas, R gira, doble clic o clic derecho quita. Vale para todos los modos.

## Pasos que suenan y piernas

Manda el sonido: `strideOf` (`js/sim/actors.js`) dice cuántos metros hay entre dos pisadas y `render/rig.js` mueve las piernas con esa zancada y las ajusta para que el pie toque el suelo cuando suena, también al correr cojeando.
