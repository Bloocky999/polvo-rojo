# Interfaz

Una hoja de estilos (`css/polvo.css`), un módulo de piezas (`js/ui/kit.js`) y un módulo por pantalla. Ninguna pantalla calcula reglas del juego: leen la simulación y le piden cosas.

## Lenguaje visual

- Todo sale de variables: fondos `--c0…--c4`, líneas `--ln…`, texto `--t1…--t3`, un acento `--ac` (arena) para selección y navegación, y `--ok`, `--wa`, `--no` solo para estados. `--own` y `--foe` son los bandos en el mapa.
- Dos letras de la misma familia que el logotipo: Saira Condensed para títulos y Saira Semi Condensed para el resto. Van incluidas; no hace falta conexión.
- Las medidas van en rem. La raíz crece con la altura de la ventana y con la escala que elija el jugador (`--ui`).
- Los lienzos piden los colores con `col('ac')`, así que la paleta alternativa y el contraste alto también les llegan.

- Lo que no cambia una decisión no se enseña: las explicaciones van en `data-tip`, los avisos salen solo si hay algo que mirar y los paneles miden lo que ocupa su contenido. Sobre un mapa, flotan (`.fl`, con `data-pad`) y el mapa se centra en lo que queda libre.

## Piezas (`kit.js`)

`h()` crea elementos y `add()` les pone hijos; `icon`, `btn`, `seg` (opciones excluyentes), `tabs`, `pnl`, `bar`, `pill`, `kv` (ficha), `canvas`, `modal` (devuelve una promesa), ayudas con `data-tip`, y las preferencias `ui` con `setUi` y `onUi`.

## Pantallas

| Módulo | Qué lleva |
| --- | --- |
| `menu.js` | Armazón. Tres sitios: Jugar (`ops`: mapa entero con la operación, el plan y la sala de red), Campaña y Equipo; historial y ajustes en la esquina. `dep` y `mp` son alias de `ops`; `ars`, de `kit` |
| `tacmap.js` | Mapa táctico: terreno, símbolos, capas, zoom, rutas, marcadores y mediciones. Es el mismo en el menú y en la partida |
| `planner.js` | Operaciones y su ficha: filas que enseñan lo elegido y se abren para cambiarlo. El mapa vuela a la zona |
| `guns.js` | Armas en dibujo vectorial plano, a escala, por trazados SVG |
| `bench.js` | El arma montada: cargador, supresor, empuñadura y M203 como piezas que se arrastran. La misma en el menú y en la partida; `drawBuilt()` la dibuja con sus piezas en el rótulo |
| `sala.js`, `mesa.js` | La comisaría desde la que se preparan las operaciones. Ver OPERACIONES.md |
| `equip.js` | Equipamiento y arsenal: la mesa del arma en el centro y un estante del que se arrastra a las bolsas |
| `campaign.js` | Campaña: situación, fuerzas, logística e historial |
| `record.js` | Hoja de servicio, en `localStorage` |
| `settings.js` | Configuración, la misma en el menú y en la pausa |
| `orders.js` | Menú de órdenes, el mismo en el campo (tecla º) y en el mapa (clic). `ordersAt()` decide qué se puede mandar en un punto; todo sale por `game.giveOrder` |
| `hud.js`, `vehhud.js`, `fieldmap.js` | Partida: HUD, cuadro del vehículo según la plaza, y mapa (M) |
| `inventory.js` | Una sola pantalla con el cuerpo, el arma, las bolsas y lo que se registra. Tab la abre entera; H, con lo médico resaltado |
| `body.js`, `medical.js` | El cuerpo dibujado con sus heridas, vendas y torniquetes; se suelta el material sobre la zona. Espacio hace lo más urgente |

## Cómo se decide qué se ve en partida

`HUD.fresh(nombre, valor, segundos)` devuelve si un dato ha cambiado hace poco. Con «Cuando importa», el arma, los objetivos y el equipo se atenúan o se resumen al rato de no cambiar; la silueta solo sale con heridas y la sangre solo si falta. Con «Siempre», no se aparta nada.

## Qué sabe el jugador

El mapa solo dibuja lo que da `war.view()`. En un barrio, `fieldmap.js` apunta los hostiles que se han visto (`_vis`) con su antigüedad, y las armas fijas cuando se localizan.

## Equipo propio

Se guarda por rol en `uc2.kits` con `packInv` y viaja en `roster[k].char.inv`, la misma vía que usa la campaña. El anfitrión comprueba la forma y el tamaño de lo que manda un invitado. En campaña no se aplica: allí manda lo que haya en los almacenes.

## Red

Mensajes añadidos: `ready` (sala), `gun` y `kit` dentro de `role`, y `tac` (ruta y marcadores durante la partida).

## Registrar de un cuerpo a otro

`Loot.around()` da lo que hay a 5,5 m con camino libre (cuerpos, montones y maleteros), en orden de recorrido. En el inventario, Q y E o los
botones eligen uno; `player.rum` guarda cuál y `PlayerCtl.rummage()` lleva al operador hasta él. Mientras no llega (`rumAt`) no se puede coger nada.

## Gestos

`js/sim/gestures.js` dice cuánto duran y quién los empieza; `js/render/gestures.js`, cómo se ven. Son «blandos»: disparar, apuntar, correr o
recargar los corta. Para añadir uno: entrada en `GEST`, función en `DRAW` y nombre en `ACTS` (`js/net/net.js`, siempre al final).
Aparte, sin ser gestos: encogerse bajo el fuego, respirar fuerte tras correr, cojear y la postura de malherido.

## Portada animada y sonidos de los menús

- Portada (`home()` en `js/ui/menu.js`): cuatro recuadros. Los tres primeros enseñan capturas del juego (`img/menu/karzhan|barrio|red.webp`) y el cuarto, el rol y el arma que se llevan. El rótulo es el símbolo `#marca` de `index.html`.
- `js/ui/backdrop.js`: detrás, una de dos escenas en tres dimensiones, animada en WebGL 2: bruma por distancia, viento en la hierba y las telas, lámparas, polvo a contraluz, un helicóptero o pájaros y algo de paralaje con el ratón. Cada arranque toca la otra y el botón de la esquina las cambia. Solo dibuja con la portada a la vista, espera a la gráfica y baja la resolución si va justa. Con «Reducir animaciones», una imagen fija; sin WebGL 2, la foto.
- Sala y amigos (`js/ui/friends.js`): un solo panel, `#netBox`, que `placeNet()` pone en la columna izquierda con el mapa delante o desplegado bajo el botón de la cabecera (`#netBtn`) en las demás pantallas. El botón enseña los amigos conectados o los cuatro puestos de la sala.
- `tools/escena/`: de dónde salen. `taller.py`, `entorno.py`, `vehiculos.py` (M1151 y M151A2) y `soldados.py` modelan con código en Blender (`pip install bpy`); `desierto.py` y `bosque.py` montan cada escena, `revela.py` añade la bruma y el contraste y `exporta.py` deja en `img/menu` la foto, la luz de las lámparas y el mapa (rojo, bruma; verde, cercanía; azul, cielo e hierba).
- El juego se llamaba Polvo Rojo. La base de partidas (`polvorojo`), los temas de red (`polvorojo/v1/`) y las claves `uc2.` conservan su nombre a propósito.
- `js/audio/uiSound.js`: cuatro juegos de sonidos sintetizados (`metal`, `papel`, `radio`, `madera`) con seis gestos cada uno, igualados en volumen. `data-mute` calla lo que haya dentro y `data-g` fuerza un gesto.
- `js/ui/blind.js`: prueba a ciegas, de dos en dos. En la portada la primera vez, y en Ajustes, Audio.

## Ceder el mando

`js/sim/lead.js`. Menú de órdenes (º), «Ceder el mando…», a un compañero o a otro jugador. Sin ceder (`g.lead.a = null`) ordena cualquier jugador, como siempre. Un compañero al mando elige el objetivo pendiente, usa vehículos si está a más de 280 m, espera a los rezagados, para con heridos, se cubre en contacto, rodea si no gana terreno y limpia casas; lo que necesita manos (rehenes, cargas, cables, documentos, minas) lo hace él. En las misiones de barrio (`job`) registra las casas, pregunta a algún vecino, vuelve con quien haya que sacar y sube al vehículo; en una capital va barrio a barrio. A quien hay que coger vivo, el equipo solo le tira si dispara. Mensaje de red `lead` (invitado → anfitrión, `id`), y `ld` en `team`.

## Rueda de órdenes

`js/ui/orders.js`. Primer nivel fijo de ocho: arriba lo que pide lo señalado, después suprimir, ir, fuego, «Más», alto, seguidme y la que más se use de las demás. El resto, en los siguientes niveles, de ocho en ocho. Tocar º y pulsar, o mantener, mover y soltar; 1 a 8, el sector; clic en el centro, clic derecho o Esc, atrás.

## Al acabar una partida

En red, el resultado ofrece «Volver a la sala» y, al anfitrión, repetir la misión. Nadie sale de la sala ni recarga. Quien comparte sala queda como amigo sin
pedirlo, salvo que se le hubiera quitado antes.
