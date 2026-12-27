# Territorio por trozos

> Mapa archivado: no sale en el menú salvo que se active en Ajustes, Interfaz, «Mapas archivados». La base por trozos la sigue usando Karzhán.

Mapas de 1 × 1 km (y hasta 4 × 4 km) sin tener en memoria toda la rejilla. El juego es el mismo: balística, visión, rutas,
colisiones y sonido son los de `world/grid.js`. Lo único que cambia es dónde está guardada cada celda.

## Piezas

| Archivo | Qué hace |
|---|---|
| `world/grid.js` | la rejilla. Todo acceso a celdas pasa por `at` / `nat` / `bat`; en un mapa de una pieza son una suma |
| `world/chunks.js` | `ChunkWorld`: el mismo `World` repartido en trozos de 64 × 64 m (512 × 512 celdas) dentro de tablas comunes con huecos reutilizables |
| `world/territory.js` | `Territory`: poblaciones, carreteras, cauces y campos de todo el mapa (~22 KB por km²). `genChunk`: las celdas de un trozo |
| `sim/stream.js` | qué trozos hacen falta, cargar, descargar, reponer cambios, dormir y despertar personajes |
| `sim/doors.js` | puertas por trozos, con registro de las que se han tocado |
| `worker/gen.js`, `worker/genWorker.js` | generación en otro hilo (con alternativa en el principal) |
| `render/scenery.js`, `render/renderer.js` | dibujos por trozo y ventana de texturas de 256 × 256 m |

## Coordenadas

- Posiciones: metros globales, siempre. Nada se recoloca al cruzar una frontera.
- Celda en memoria: `hueco × 262144 + fila × 512 + columna`. Vale mientras el trozo esté cargado.
- Celda del mapa (`gid`): `fila × ancho + columna`. Es lo que se guarda y lo que viaja por la red.
- Un trozo sin cargar **no es terreno vacío**: `at()` da −1 y eso corta la vista, para a quien camina y acaba con la bala.

## Tamaño de la zona cargada

Alcances reales del juego: la IA ve a 120 m de día, el sonido se propaga 95 m, la milicia dispara a un jugador a 72 m como
mucho y la cámara enseña hasta 82 m. Una ventana de 3 × 3 trozos solo garantiza 64 m, así que no llega. Se carga todo lo
que toca un círculo de 128 m (5 × 5 menos las esquinas) y se descarga a los 160 m, para no cargar y descargar al pasear por
una frontera. Cada jugador lleva su círculo; las zonas que se solapan comparten trozos.

## Generación

Cada trozo depende solo de la semilla y de su sitio. Lo que cruza fronteras (vías, muros, objetos) lo dibuja cada trozo por su
cuenta desde la misma descripción, y los de una población se cortan de la población entera, que se genera una vez.

## Navegación en dos niveles

- Territorial: `Territory.route(ax, ay, bx, by, 'foot' | 'wheels')` sobre el grafo de carreteras y caminos (`V`, `adj`, `cls`).
  Con `'wheels'` no sale de las vías.
- Táctica: la rejilla de 25 cm, solo sobre lo cargado. La IA (`AI.leg`) parte los viajes de más de 75 m en etapas de unos 50 m.

## Lo que queda fuera de detalle

Los personajes duermen con todo su estado. Las patrullas y los compañeros que van de camino siguen avanzando por la red de
caminos. Puertas, cristales, objetos rotos, bolsas, cuerpos y calcos quedan apuntados y se reponen al volver.

## Pruebas y medidas

`node tests/run.mjs territorio enlace webterr coopterr` · `node --expose-gc tests/medir.mjs`

## Posiciones de la milicia

`placePosts` y `placeWar` ponen las de siempre; `placeForts` añade después las nuevas (`nu: 1`) con otro generador, así que las primeras no se
mueven. `mapSig` no cuenta las nuevas: las campañas guardadas siguen valiendo. Los planos están en `works()` y las armas fijas en `GUNS`; `z`
es la altura del arma sobre el parapeto. Los parapetos (`berm`) miden 1,12 m: de pie se tira por encima, agachado se está a cubierto. El juego no
tiene suelo por debajo de cero, así que una trinchera es un pasillo entre dos parapetos.

## Contra los tirones
- El plano grueso de rutas de cada trozo (`label`, en `chunks.js`) lo calcula el hilo generador; al instalar solo se rehace el borde.
- En Karzhán se reservan 64 huecos desde el principio: ampliar las tablas a mitad de partida costaba más de una décima.
- Como mucho se instala un trozo por fotograma dibujado.
- La ropa se corta en otro ejemplar del mismo hilo (`tailor.js`); mientras llega, cada uno lleva la más parecida que ya esté hecha.

## Batallas grandes y mando local

- **Rutas**: antes de buscar se comprueba si el origen o el destino están en un recinto cerrado (`grid.flood`, `shut`). Recorrer la ciudad entera para nada costaba 75 ms.
  `Zeus.spot` no coloca a nadie en un sitio así, y quien se quede encerrado sale cuando nadie lo ve (`AI.unpen`).
- **Pensar a turnos** (`game.js`, `minds`): a quien está lejos y nadie ve se le actualiza una de cada dos o tres veces. Con fotogramas de más de 24 o 40 ms (`g.load`), a todos.
- **`js/war/staff.js`**: reparte la defensa de un sector (`Staff.defend`), los asaltos por saltos (`Take`, punto de ruta `take`) y los sitios de los vehículos armados (`gunCar`).
- En la Reconquista el puesto fijo de cada miliciano es `ai.pst`; `ai.post` es su puesto de combate (sim/cell.js). Se llamaban igual y por eso los alertados no se movían.
