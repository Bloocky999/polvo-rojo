# Llegadas

Cómo se entra en el barrio. Se elige pulsando el icono en el plano de la preparación; en cooperativo decide el anfitrión.
Pruebas en `tests/llegadas.mjs`.

- `world/entries.js`: `entries(W, D)` busca en cada barrio los sitios que valen (a pie, Humvee por los bordes con calle, Black Hawk en claros, paracaídas en zonas abiertas) y comprueba que desde ellos se llega a todo. Sale de la semilla.
- `sim/arrive.js`, clase `Arrival`: un solo reloj para todos. Primero la escena (`SCENE`, de 11 a 14,5 s) y después la llegada, que ya pasa dentro del mapa y con física: el Humvee conduce, el helicóptero baja y se posa, y cada uno dirige su paracaídas.
- Todas dejan fuera del barrio: el mapa de «Barrio» son 280 × 208 m, con el barrio (200 × 128) en medio y 40 m de campo alrededor (`world/outskirts.js`:
  pistas, huertos con tapias, restos y claros reservados para aterrizar). Quien viene a pie empieza en el borde este; la recogida es en el control viejo (`D.gate`).
- El Black Hawk (`path` y `helo`): 12,5 s de aproximación en curva desde 165 m, frenada con el morro alto, estacionario a 3,4 m y toma; al irse sube, gira y
  baja el morro. `Heli.tilt` enseña cabeceo y alabeo; la sombra pasa de nítida a difusa con la altura.
- Recogiendo el paracaídas no se puede andar. A quien conduce (llegada y recogida) no se le recluta (`noRec`).
- La escena se salta con Espacio. En cooperativo, cuando lo piden todos. La llegada no se salta.
- La misión no empieza a contar hasta que estáis en el suelo.
- `render/approach.js`: la escena. Son los personajes de la partida con su equipo, de día o de noche y con el visor si lo llevan puesto. `render/heliArt.js` y `heliView.js`: el UH-60 y el C-130. `audio/air.js`: rotor, hélices y viento, sintetizados.
- Ruido: el helicóptero pone en guardia a la gente de alrededor; el paracaídas y a pie, casi a nadie.
- Voces: `air_*`, `jump_*`, `ride_*` y `base_go` en `audio/speech.js`, hechas con `tools/voces`.

# Mapas archivados

Bravo y Territorio no se han borrado: su código, sus pruebas y sus partidas guardadas siguen ahí. Solo dejan de salir en el menú.
Para verlos: Ajustes, Interfaz, «Mapas archivados». Si un anfitrión los tiene activados, los invitados entran igual.

## El perro en paracaídas

Va en un arnés sujeto al pecho de un operador (un jugador si lo hay): `ride.car` en el perro y `ride.dog` en quien lo lleva. No tiene campana propia ni la maneja; mira alrededor. Se le ve enganchado en el avión, al saltar y bajo la campana, y al tomar tierra se le suelta al lado (`Arrival.slung`).
