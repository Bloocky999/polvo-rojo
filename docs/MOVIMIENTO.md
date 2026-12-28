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

## Manos y cañón (`js/sim/mags.js`, `js/render/handwork.js`)

- **A ojo.** Con «Balas del arma: a ojo» no hay número. Mantener R saca el cargador a medias y dice por dónde va, en siete marcas (`rough`). Con el arma vacía sí se sabe. En el inventario, los cargadores van con las mismas marcas; «Comprobar munición» los cuenta.
- **R** recarga al soltar. **R R** es de emergencia: un 30 % más rápida, y el cargador puesto cae al suelo con lo que le quede, como botín. Interrumpida, el arma se queda con la bala de la recámara.
- **Fallos** (`clumsy`, `planSlip`). La probabilidad sale de la supresión, el aliento, los brazos heridos, el dolor, ir deprisa, estar aturdido y la oscuridad; de emergencia es mayor. En calma es cero y nunca pasa del 60 %. Cinco: se cae el cargador, no entra, no engancha, se escapa el cerrojo, el portacargadores no lo suelta. La recarga se congela en ese instante, juega su animación y sigue. También le pasa a la milicia y al equipo, menos cuanto más veteranos.
- **Contra la pared** (`updateWall`, `outOf`). Cada arma asoma lo suyo desde el centro del cuerpo: pistola 0,46 m, M4 0,84, PKM 1,14, y 15 cm más con supresor. Los primeros 13 cm se absorben encogiéndola; más, sube el cañón y no se dispara. El cristal no cuenta. La IA que se queda sin sitio da un paso atrás.
- **Inercia.** Girar a más de 2,6 rad/s abre la puntería, según el peso del arma, y se pasa en un cuarto de segundo. Arrancar y frenar depende de la carga (`nimble`): con 45 kg, la mitad que con 15.

La mano izquierda trabaja siempre por la izquierda y por debajo del arma (`armsL`, una capa bajo el arma mientras recarga). Las cajas de cinta cuelgan a la izquierda, menos la de la PKM, que alimenta por la derecha.

**Fogonazo y gases** (`render/fx.js`). El disparo se pinta después de colocar a los personajes (`shots`) y sale de la boca dibujada (`tip`), también con supresor o en un arma montada. `vent` echa los gases a los lados según el apagallamas o el freno de boca de cada arma (`VENT`); con supresor no hay.

## Rastro de sangre (`js/sim/spoor.js`)

Quien sangra gotea: cada medio metro con una hemorragia grave, cada dos y pico con una leve. Las gotas sirven de rastro dos minutos y medio y la milicia sigue las de menos de cien segundos, hacia las más nuevas, con un tope de tramos. Vendarse lo corta. El perro las huele. Las huellas de quien pisa un charco duran el doble de pasos.

## Por la espalda

`js/sim/takedown.js`; los gestos, en `js/render/gestures.js` (`kchoke`, `kknife`, `kfloor` y los tres de quien lo sufre). A menos de 1,45 m, por detrás y solo a quien está tranquilo, con F. Mataleón (3,4 s, casi mudo), cuchillo (1,8 s, si hay otro a menos de
11 m) y derribo (2,9 s, el único posible con el cuchillo si está agachado o sentado). El cuerpo cae sin grito y solo da la alarma quien lo esté mirando. Si te sueltas o te dan antes de acabar, se te echa encima.

## Claymore

`js/sim/claymore.js`. Se elige con J mientras se mantiene G y se clava mirando a donde se apunta: con mando (9, hasta 30 m) o con cable trampa. 420 bolas en 60 grados; de frente mata a 12 m y hiere a más de 20, y por detrás es peligrosa a menos de 3 m. La llevan el
fusilero y el municionero, y hay en Humvees, camiones y arsenal. Con el cable no distingue: también lo hacen saltar un vecino o tú si corres.

Pruebas: `node tests/run.mjs sigilo claymore`
