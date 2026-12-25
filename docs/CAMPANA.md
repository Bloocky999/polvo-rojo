# Guerras anteriores

Desde diciembre de 2026 la campaña del juego es Karzhán (`docs/KARZHAN.md`), que se ha quedado con las heridas, los relevos y los suministros de esta. Ya no se crean guerras nuevas de este tipo desde el menú; las guardadas se abren desde Campaña, «guerras anteriores». `Campaign.create()` sigue ahí para las pruebas.

Una guerra (`docs/GUERRA.md`) que sigue entre operación y operación, con un equipo que se cansa, se hiere y muere.

| Archivo | Qué hace |
|---|---|
| `war/campaign.js` | `Campaign`: dueño del estado que se guarda. Reloj, equipo, salida y vuelta de una operación, consecuencias, historial |
| `war/theatre.js` | lo que pasa en horas: consumo, columnas de suministros, obras, unidades nuevas, ofensivas, zonas y rutas |
| `war/return.js` | puente con la partida: qué entra (fichas, cambios del terreno) y qué se recoge al terminar |
| `core/saves.js` | guardado en dos copias, con suma de comprobación, versiones y migraciones |
| `ui/campaign.js` | la pantalla. El mapa y la operación son los de la planificación |

## Qué se guarda

Un solo objeto JSON (`Campaign.save()`), sin nada del dibujo: la guerra entera (`War.save()`), el equipo (salud por zonas, inventario
con sus cargadores, rol, estado), las fichas de los invitados por nombre, el terreno cambiado (puertas, cristales, objetos rotos o
dañados), resultados, historial y la semilla del azar. Cargarlo y seguir da exactamente lo mismo que no haberlo cerrado.

Los números son estables: cada hombre, vehículo, unidad, instalación y acontecimiento tiene el suyo para siempre.

## Guardar sin romper nada

Dos huecos por campaña (`id.a`, `id.b`). Se escribe siempre en el más antiguo, con versión, número de orden, longitud y suma; después se
vuelve a leer y se comprueba. Si se corta a mitad, el otro sigue entero. Al cargar se usa el más reciente que esté bien y se avisa si ha
habido que recurrir al anterior. Los guardados van en cola. `MIG[n]` convierte de la versión `n` a la `n + 1`. Se guarda en IndexedDB; si no
hay, en localStorage, y si tampoco, en memoria (y se dice). Una huella del mapa (`sig`) evita cargar posiciones de un terreno distinto.

Se guarda al crear, al esperar, al cambiar el equipo, al salir y al volver. Si se cierra el juego en plena operación, se vuelve al momento
de salir.

## Una operación

`depart()` numera la salida, repone el equipo desde los almacenes y anota cómo estaba todo. La partida juega con una **copia** de la guerra.
`bringBack()` recoge el resultado y `finish(n, …)` lo aplica si ese número sigue pendiente; la segunda vez no hace nada. Las consecuencias
que se enseñan salen de comparar el antes y el después, no de una tabla de premios.

## Zonas

Cada instalación es una zona, unida a las vecinas si hay camino directo. Su estado sale de las fuerzas y de lo que se sabe: propia, enemiga,
en disputa, sin guarnición, amenazada o sin reconocer. Cambia de manos cuando cae la guarnición y alguien se queda, nunca por terminar una
misión.

## Logística

Las instalaciones gastan combustible cada hora y las unidades, munición, combustible, botiquines y hombres al rehacerse. A la milicia le llega
una columna de fuera cada 7 a 11 h por la carretera del oeste, que cruza el mapa hasta el depósito; de ahí reparte su convoy. Si la carretera
está cortada, no llega. Sin combustible no hay radio ni vehículos, y tras un día sin nada una guarnición pequeña se marcha. A la base propia
le entra por el este. Las obras (reparar, fortificar) gastan material y horas. Las unidades deshechas solo se rehacen con hombres del almacén y
vehículos que existan.

## Límites

- La base avanzada y su guarnición no tienen edificios: es el borde este del mapa.
- Las defensas mejoradas de una posición cuentan en los combates lejanos; en detalle todavía no añaden sacos ni puestos.
- No se guardan los cuerpos ni el botín del suelo.
- La luz es la de la hora a la que se sale (`envAt`), y no cambia durante la operación.
- En cooperativo no se puede entrar con la operación empezada; sí en la siguiente, con el mismo nombre y el mismo personaje.
- Si caen todos los jugadores, la operación no termina: a los 8 s entran otros hombres por el punto de entrada más cercano a la zona que no
  tenga enemigos a 110 m (`Ops.relieve`, `Campaign.relieve`). Salen primero los del equipo que se quedaron en la base y después la reserva de
  la base, uno por jugador. Cada caído es una baja. Solo termina cuando no queda nadie que mandar. Si cae uno y otro sigue en pie, espera.
