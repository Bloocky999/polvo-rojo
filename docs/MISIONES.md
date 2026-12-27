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

# Evacuación, rendiciones, tormentas y parte

- `sim/evac.js`, `Evac`: el helicóptero se pide desde la rueda de órdenes sobre un claro de unos 17 m. Fases: de camino, llega, posado (45 s como mucho) y se va. Usa el
  mismo vuelo que la llegada (`heliIn`, `heliSit`, `heliOut` en `arrive.js`); `g.fly` es el que esté volando. Los heridos vuelven curados; si suben todos, es la extracción.
  En Karzhán cuesta 20 de combustible y deja a todos junto a la base más cercana. No vuela con tormenta ni dentro de una capital o base enemiga.
- `sim/yield.js`, `Yields`: quién se rinde y con qué probabilidad. El prisionero es una persona nueva con la misma ropa (`cap` 3 o 4, `pr` 0 a 2). El que finge no suelta el arma.
- `sim/storm.js`, `Storm`: una banda de polvo que cruza el mapa; `dustAt(g, x, y)` vale en cualquier sitio y lo usan la vista, la IA, el sonido y el sombreador (`uSt`). En las
  misiones sale un 16 % de las veces; en Karzhán, la primera entre los 18 y los 40 minutos y después cada 45 a 75. Zeus puede traerla o pararla.
- `sim/traps.js`, `Traps`: dos trampas de carretera. Cable trampa (`m.tw`, unas tres de cada cuatro): tenso de lado a lado, lo hace saltar quien lo empuja a pie o en coche; la carga está en la cuneta y a veces hay gente emboscada. Descubierto, se corta o se pasa por encima despacio. Bomba con cable (`m.w`): enterrada, la acciona un miliciano desde lejos. Solo en Karzhán y desde Zeus.
- `sim/homeward.js`: los vehículos de llegada y de recogida dan la vuelta con `maneuver.js`; si no caben, retroceden 13 m y prueban otra vez, y como último recurso salen marcha atrás.
- `sim/diary.js` y `ui/report.js`: el parte. Cada máquina apunta lo que ve; sale al acabar, en la pausa y al dejar la Reconquista.
- Helicóptero derribado: la copiloto está en su asiento; una sola acción de 7 s (menos si ayuda el equipo) la saca.

Pruebas: `tests/evacuacion.mjs` y `tests/rendicion.mjs`.
