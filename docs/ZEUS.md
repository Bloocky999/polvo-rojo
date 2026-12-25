# Zeus: dirigir la partida

Quien juega solo o es el anfitrión puede crear, mover, editar y borrar lo que quiera con la partida en marcha. Se abre y se cierra **manteniendo 0** (o desde la pausa). A un invitado, el 0 le sirve para avisar: quien dirige ve el aviso y con Espacio va hasta él.

## Piezas

| Archivo | Qué hace |
|---|---|
| `js/sim/zeus.js` | Todo lo que cambia la partida: crear, mover, borrar, destruir, curar, reaparición, herramientas, escenario, objetivos y control directo. Sin interfaz. |
| `js/sim/zeusGroup.js` | Un grupo y sus puntos de ruta. Dice a dónde ir y con qué ánimo; ver, disparar y cubrirse sigue siendo de `sim/ai.js`. |
| `js/sim/zeusCat.js` | Catálogo: unidades, grupos, vehículos, objetos, construcciones, herramientas y límites. |
| `js/ui/zeus.js`, `js/ui/zeusPanels.js` | Cámara, ratón y teclado; paneles. |
| `js/ui/zeusMap.js` | El mapa grande (M): ir a un sitio, buscarlo y cambiarlo. |
| `js/war/edit.js` | Lo que el mapa cambia de la guerra de Karzhán, y deshacer. |
| `js/world/env.js` | Las cuatro horas del día. |

## Puntos de ruta

Mover, mover a la fuerza (sin pararse a combatir), mover con calma, buscar y destruir (75 s), defender, ocupar edificio. Al señalar algo salen solos: atacar (un enemigo), subir (un vehículo) y servir el arma (un arma fija). Clic derecho sustituye, Ctrl añade y Alt pone en ciclo. Falcon no usa puntos de ruta: recibe la orden suya que más se parece.

## Reglas

- Desde que se abre Zeus la partida no acaba sola, salvo que se marque en Escenario.
- Mientras se dirige, o se lleva a otro soldado, nadie ve ni hiere al operador del anfitrión (se puede quitar).
- Límites: 90 personas, 14 vehículos, 200 objetos y 40 sistemas (armas fijas, morteros, minas, objetivos y marcas). Se pueden quitar.
- Lo creado con Zeus no pertenece a ninguna unidad de la guerra y **no se guarda en la campaña**. Lo que se cambia en el mapa grande (de quién es cada sitio, milicia, vehículos, barrios, polvorines, bases, posiciones, material y territorio pintado) es la propia guerra y **sí se guarda**.
- El territorio pintado (`s.zt`, casillas de 200 m) manda sobre el calculado hasta que un bando gana de verdad ese terreno.
- No se puede borrar a un jugador, ni un arma fija que ya venía en el mapa. A un vecino no se le puede llevar.
- El polvo recorta de verdad lo que se ve: hasta un 74 %, a los jugadores y a la IA.

## Pruebas

`node tests/run.mjs zeus`: 45 comprobaciones sin navegador (mapa de territorio, ciudad y un invitado por red).

## Municioneros

`js/sim/resupply.js`, prueba `municion`. El municionero de Falcon da cargadores de verdad de su mochila; los de las demás unidades (Zeus, guerra y milicia) llevan 16 cargadores o cintas contados y dan del tipo que use el otro, también al que sirve un arma en trípode. Van solos a quien se queda con uno o ninguno, y dejan de ir si tienen al enemigo encima. Se les pide con **K** o desde la rueda de órdenes; si no hay municionero, va un compañero al que le sobren del mismo tipo. En la guerra, las unidades de cinco o más llevan uno y rellena la bolsa en su base.
