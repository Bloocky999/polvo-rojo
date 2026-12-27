# AVANZADA

Juego táctico de infantería urbana en vista cenital y en tiempo real, para jugar en solitario o en cooperativo de 2 a 4 jugadores. Se inspira en Door Kickers 2, Ready or Not y Arma. Antes se llamaba Polvo Rojo: la dirección web y las partidas guardadas siguen siendo las mismas.

**▶ Jugar en el navegador:** https://bloocky999.github.io/polvo-rojo/

## Descargas

| | |
|---|---|
| PC sin conexión | [Avanzada-PC.html](descargas/Avanzada-PC.html). Es un solo archivo: descárgalo y ábrelo con doble clic en Chrome o Edge. |

## Qué hay

- Una **campaña** que sigue entre operación y operación: control del territorio, suministros por carretera, unidades que se mueven y se desgastan, y un equipo con heridas, equipo y bajas permanentes. Se guarda sola.
- Un territorio de 1 × 1 km con diez tipos de operación, planificación sobre el mapa, patrullas motorizadas, convoyes, instalaciones y refuerzos que existen antes de llegar.
- Vehículos con conducción, plazas, blindaje por paneles y averías: tres Humvee, la Technical y un camión.
- Barrios de 200 × 128 m, uno hecho a mano y otros generados, con interiores, puertas, cristales y materiales que la bala atraviesa o no según su energía.
- Balística con penetración, rebotes y metralla.
- Salud por zonas, con hemorragias, fracturas y un menú médico.
- Equipo propio por rol, preparado sobre las mismas rejillas que en la partida, y un arsenal con los datos reales de cada arma.
- Mapa táctico interactivo: rutas, marcadores y mediciones que pasan del plan a la partida y se comparten en cooperativo.
- Inventario en rejilla, cargadores reales, tipos de munición, sobrecalentamiento y M203.
- Una milicia con IA de células (jefe con radio, emboscadas, fuego a ciegas, granadas, RPG y ametralladoras fijas) y el equipo Halcón a tus órdenes.
- Sonido procedural y voces sintéticas en dos lenguas inventadas.
- Controles táctiles en el móvil.

## Multijugador

En la portada, «En red» abre la sala y la lista de amigos. La primera vez se pasa un enlace: el de la sala mete directamente a quien lo abre, y el de amigo os deja en la lista del otro. Después se ve quién está conectado y basta un clic para invitar o entrar. No hay cuentas: la lista se guarda en cada navegador. El anfitrión simula la milicia y el daño; cada jugador mueve su propio operador sin retraso. La conexión va directa entre navegadores (WebRTC con PeerJS), así que hace falta internet. Pueden jugar juntos el navegador (también en el móvil) y la versión de PC.

## Controles (teclado y ratón)

WASD mover · Shift correr · Ctrl/C agacharse · ratón apuntar y disparar · clic derecho mira · R recargar · 1/2 armas · 3 AT4 o M203 · V M203 · G granada · Tab inventario · H médico · Q/E asomarse · F puertas y armas fijas · 4–7 atajos · clic central marcar · Z X Y N B U T órdenes · º todas las órdenes sobre lo que se apunta (conducir, defender, patrullar…), también con un clic en el mapa · E vehículos · O acciones de la operación · P pedir apoyo · L linterna · M mapa · Esc pausa.

## Técnica

HTML5 con PixiJS 7 (WebGL y GLSL), Web Audio con DSP procedural y módulos ES sin paso de compilación: `index.html` arranca `js/main.js`.

La simulación (`js/sim`, `js/world`) no depende del dibujo ni del navegador: `js/sim/game.js` monta una partida entera en Node, y con la misma semilla y las mismas órdenes da el mismo resultado. Cómo funciona cada parte: [territorio](docs/TERRITORIO.md), [vehículos](docs/VEHICULOS.md), [guerra](docs/GUERRA.md), [campaña](docs/CAMPANA.md) y [Zeus](docs/ZEUS.md). El protocolo del cooperativo está en [docs/PROTOCOLO.md](docs/PROTOCOLO.md) y las pruebas en [tests/LEEME.md](tests/LEEME.md) (`npm install && npm test`).
