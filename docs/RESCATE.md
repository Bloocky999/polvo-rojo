# Rescate (partida suelta, mapa «Barrio»)

Misión de 1 a 4 jugadores. `js/sim/rescue.js`; pruebas en `tests/rescate.mjs`.

- `shape(g, jugadores)`: elige tres casas y reparte a la milicia. Sale de la semilla y es igual en todas las máquinas.
- `Rescue`: solo en el anfitrión. Fases: 0 buscar, 1 volver con el rehén, 2 aguantar, subir y salir. Lo que se ve viaja en `warView` con `city: 1`.
- Alarma: alguien de la milicia en combate segundo y medio. Empieza la cuenta atrás; se para si no queda nadie vigilando al rehén.
- Al soltarlo acuden grupos cada 34 a 42 s, y vuelven los jugadores caídos.
- Tiempos, guardias y oleadas por dificultad: tabla `LV`.
- Los números están puestos a ojo y con partidas simuladas: hay que ajustarlos jugando.
- El vehículo (M998 de ocho plazas; un camión si sois más de siete) entra por el borde este con `edge: 1`, solo con el conductor. Con operadores y rehén a bordo sale marcha atrás, y la misión acaba al cruzar el borde. Si se pierde, se sale a pie por el mismo sitio.
- En esta misión no tenéis mortero ni ametralladoras fijas en la salida.
- La milicia sí tiene nidos de PKM con sacos: uno en recluta, dos en veterano y tres en élite, y uno más si sois tres o cuatro (`nests` en `js/sim/rescue.js`). El sitio cambia con la semilla. Se eligen a cielo abierto, fuera de la calzada, batiendo de frente o de lado el camino a alguna casa, separados entre sí y sin vista de la zona de espera. Nunca hay morteros.

## La milicia de noche

Sin visor nocturno (`darkSee` y `beamOn` en `js/sim/ai.js`, prueba `noche`):

- A oscuras distinguen a quien anda de pie a unos 11 m, a quien corre a unos 17 y a quien está agachado y quieto a unos 5. Con su linterna encendida o recién disparada el arma, menos.
- Más lejos tiene que haber luz sobre ti: una farola, una bengala, unos faros o la linterna de cualquiera de ellos, que alcanza 32 m, solo dentro del haz y con línea de visión.
- Tu linterna se ve a 82 m de cara y a 42 por detrás; el fogonazo, a 82 mientras disparas.
- Con la linterna encendida alumbran hacia donde creen que estás, por lo que han visto, oído o les han dicho, y barren a los lados.
