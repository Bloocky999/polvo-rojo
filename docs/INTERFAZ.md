# Interfaz

Una hoja de estilos (`css/polvo.css`), un módulo de piezas (`js/ui/kit.js`) y un módulo por pantalla. Ninguna pantalla calcula reglas del juego: leen la simulación y le piden cosas.

## Lenguaje visual

- Todo sale de variables: fondos `--c0…--c4`, líneas `--ln…`, texto `--t1…--t3`, un acento `--ac` (arena) para selección y navegación, y `--ok`, `--wa`, `--no` solo para estados. `--own` y `--foe` son los bandos en el mapa.
- Dos letras de la misma familia que el logotipo: Saira Condensed para títulos y Saira Semi Condensed para el resto. Van incluidas; no hace falta conexión.
- Las medidas van en rem. La raíz crece con la altura de la ventana y con la escala que elija el jugador (`--ui`).
- Los lienzos piden los colores con `col('ac')`, así que la paleta alternativa y el contraste alto también les llegan.

## Piezas (`kit.js`)

`h()` crea elementos y `add()` les pone hijos; `icon`, `btn`, `seg` (opciones excluyentes), `tabs`, `pnl`, `bar`, `pill`, `kv` (ficha), `canvas`, `modal` (devuelve una promesa), ayudas con `data-tip`, y las preferencias `ui` con `setUi` y `onUi`.

## Pantallas

| Módulo | Qué lleva |
| --- | --- |
| `menu.js` | Armazón: secciones, contexto (campaña o partida suelta, solo o en red), portada, barra de despliegue |
| `tacmap.js` | Mapa táctico: terreno, símbolos, capas, zoom, rutas, marcadores y mediciones. Es el mismo en el menú y en la partida |
| `planner.js` | Operaciones, informe, entrada y salida, vehículos y apoyo |
| `equip.js` | Equipamiento y arsenal, sobre las rejillas de `sim/items.js` |
| `campaign.js` | Campaña: situación, fuerzas, logística e historial |
| `record.js` | Hoja de servicio, en `localStorage` |
| `settings.js` | Configuración, la misma en el menú y en la pausa |
| `orders.js` | Menú de órdenes, el mismo en el campo (tecla º) y en el mapa (clic). `ordersAt()` decide qué se puede mandar en un punto; todo sale por `game.giveOrder` |
| `hud.js`, `vehhud.js`, `fieldmap.js` | Partida: HUD, cuadro del vehículo según la plaza, y mapa (M) |
| `inventory.js`, `medical.js` | Inventario y atención médica |

## Cómo se decide qué se ve en partida

`HUD.fresh(nombre, valor, segundos)` devuelve si un dato ha cambiado hace poco. Con «Cuando importa», el arma, los objetivos y el equipo se atenúan o se resumen al rato de no cambiar; la silueta solo sale con heridas y la sangre solo si falta. Con «Siempre», no se aparta nada.

## Qué sabe el jugador

El mapa solo dibuja lo que da `war.view()`. En un barrio, `fieldmap.js` apunta los hostiles que se han visto (`_vis`) con su antigüedad, y las armas fijas cuando se localizan.

## Equipo propio

Se guarda por rol en `uc2.kits` con `packInv` y viaja en `roster[k].char.inv`, la misma vía que usa la campaña. El anfitrión comprueba la forma y el tamaño de lo que manda un invitado. En campaña no se aplica: allí manda lo que haya en los almacenes.

## Red

Mensajes añadidos: `ready` (sala), `gun` y `kit` dentro de `role`, y `tac` (ruta y marcadores durante la partida).
