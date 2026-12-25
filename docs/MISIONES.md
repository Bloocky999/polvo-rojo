# Misiones de barrio (partida suelta, mapa «Barrio»)

De 1 a 4 jugadores. Pruebas en `tests/misiones.mjs` y `tests/rescate.mjs`.

| Misión | `mode` | Clase | En qué consiste |
|---|---|---|---|
| Rescate | `rescate` | `sim/rescue.js` | Un rehén en una de tres casas. Si salta la alarma, corre el reloj. |
| Captura | `captura` | `sim/tasks.js` | El jefe del barrio, vivo. Si os oye, corre a su coche y se va. Muerto vale la mitad. |
| Artificieros | `bombas` | `sim/tasks.js` | Tres artefactos en tres casas con el mismo reloj. Se desactivan siguiendo un cable (`ui/wires.js`); cortar mal quita un minuto. |
| Alijos | `alijo` | `sim/tasks.js` | Tres depósitos de munición al aire libre que hay que volar. Con el primero acude la milicia y, si tardáis, se llevan el resto. |
| Derribo | `derribo` | `sim/tasks.js` | Un helicóptero caído en el centro. Llegar antes que ellos, aguantar, sacar a los dos pilotos y volar el aparato. |
| Limpieza | `limpiar` | (sin clase) | Acabar con todos. Es la partida suelta de siempre. |

- `sim/jobs.js`: la lista. El menú, la sala y el planificador salen de ahí, así que añadir una misión es una entrada y su clase.
- `sim/jobShape.js`: `shape(g, jugadores, mode)` elige casas, guardias, patio, lugar del derribo y nidos. Sale de la semilla y es igual en todas las máquinas. `LV` son los números por dificultad.
- `sim/job.js`, clase `Job`: lo común (alarma, oleadas, documentos, cargas, vehículo de recogida, final). Solo corre en el anfitrión; lo que se ve viaja en `warView`.
- La recogida: un M998 de ocho plazas (camión si sois más de siete) entra por el borde y sale marcha atrás con todos a bordo. Si se pierde, se sale a pie por el mismo sitio.
- La milicia tiene nidos de PKM con sacos (`nests`): uno en recluta, dos en veterano, tres en élite, y uno más si sois tres o cuatro. Nunca morteros.
- Los tiempos y las oleadas están puestos a ojo y con partidas simuladas: hay que ajustarlos jugando.

## A quien hay que sacar

`sim/escort.js` (`Escorted`): sigue las huellas de quien lo lleva unos metros por detrás, se aparta si le vienen de frente o lo apuntan, con tiros corre a lo
que le tape y se agacha, y con F se le dice «Espera aquí» o «Sígueme». Prueba: `escolta`.

## Compañeros y ventanas

`sim/hop.js`: si la puerta supone un rodeo de más de 8 m (y casi el doble de camino), entran por una ventana sin reja o saltan una tapia baja. Nunca
mientras limpian una casa en fila.

## La milicia de noche

Sin visor nocturno (`darkSee` y `beamOn` en `js/sim/ai.js`, prueba `noche`):

- A oscuras distinguen a quien anda de pie a unos 11 m, a quien corre a unos 17 y a quien está agachado y quieto a unos 5. Con su linterna encendida o recién disparada el arma, menos.
- Más lejos tiene que haber luz sobre ti: una farola, una bengala, unos faros o la linterna de cualquiera de ellos, que alcanza 32 m, solo dentro del haz y con línea de visión.
- Tu linterna se ve a 82 m de cara y a 42 por detrás; el fogonazo, a 82 mientras disparas.
- Con la linterna encendida alumbran hacia donde creen que estás, por lo que han visto, oído o les han dicho, y barren a los lados.
