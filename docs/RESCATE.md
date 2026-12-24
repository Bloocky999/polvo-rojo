# Rescate (partida suelta, mapa «Barrio»)

Misión de 1 a 4 jugadores. `js/sim/rescue.js`; pruebas en `tests/rescate.mjs`.

- `shape(g, jugadores)`: elige tres casas y reparte a la milicia. Sale de la semilla y es igual en todas las máquinas.
- `Rescue`: solo en el anfitrión. Fases: 0 buscar, 1 volver con el rehén, 2 aguantar, subir y salir. Lo que se ve viaja en `warView` con `city: 1`.
- Alarma: alguien de la milicia en combate segundo y medio. Empieza la cuenta atrás; se para si no queda nadie vigilando al rehén.
- Al soltarlo acuden grupos cada 34 a 42 s, y vuelven los jugadores caídos.
- Tiempos, guardias y oleadas por dificultad: tabla `LV`.
- Los números están puestos a ojo y con partidas simuladas: hay que ajustarlos jugando.
- El vehículo (M998 de ocho plazas; un camión si sois más de siete) entra por el borde este con `edge: 1`, solo con el conductor. Con operadores y rehén a bordo sale marcha atrás, y la misión acaba al cruzar el borde. Si se pierde, se sale a pie por el mismo sitio.
- En esta misión no hay mortero ni ametralladoras fijas.
