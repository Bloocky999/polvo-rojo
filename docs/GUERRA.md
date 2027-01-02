# Guerra: unidades, instalaciones y operaciones

El territorio tiene una guerra en marcha. Solo existe en el anfitrión (o en quien juega solo); los invitados reciben lo que
sabe su bando. No usa azar del navegador ni reloj: con la misma semilla y los mismos pasos sale lo mismo.

| Archivo | Qué hace |
|---|---|
| `war/war.js` | `War`: el modelo. Instalaciones, unidades, vehículos, recursos, información, órdenes y combates lejanos. Se guarda y se carga entero (`save`, `load`) |
| `war/front.js` | `Front`: convierte unidades cercanas en personajes y vehículos de verdad y al revés. `Cmd`: la unidad en detalle manda a sus hombres |
| `war/minefields.js` | dónde mina la milicia las carreteras; `fields()`, los tramos que aún tienen minas |
| `war/ops.js` | `plan()`: propone operaciones según la situación. `Ops`: la que está en marcha |
| `ui/tacmap.js`, `ui/planner.js`, `ui/theatre.js` | mapa de situación y planificación |
| `audio/war.js` | lo que se oye sin verse |

## Unidades

`{ id, side, type, name, home, men[], vehs[], x, y, h, st, goal, route, moral, ammo, med, alert, fight, rep }`. Tipos: guarnición,
patrulla a pie, reconocimiento, asalto, seguridad, armas de apoyo, patrulla motorizada, convoy y refuerzo. Cada hombre es una
ficha (`id`, arma, puesto, estado, vida) y cada vehículo también (combustible, daño, carga). Nada se crea por estar el
jugador: los refuerzos son unidades que ya existían en otro sitio y tardan lo que tarda el camino.

## Tres niveles

1. **Detalle** (a menos de 128 m de un jugador; se deja a más de 150 m y si nadie la ve): personajes con su IA, vehículos físicos.
2. **Cercano** (hasta 420 m): avanza por la red de caminos cada medio segundo.
3. **Lejano**: igual, cada dos segundos.

Al cambiar de nivel se conservan posición, ruta, heridas, munición, combustible, daños de cada pieza, composición, objetivo e
información. Los combates sin jugadores cerca se resuelven por potencia de fuego, moral y cobertura, con bajas en fichas concretas.

## Motorizada

Embarca por las puertas (cada uno a su plaza: conductor, tirador, jefe), forma columna con separación, sigue la red de caminos,
frena en pasos estrechos y rodea lo que sabe que es peligroso. Si la atacan, los tiradores contestan, el resto se baja, y según
fuerza y moral asalta, aguanta o se retira. Si un vehículo queda inútil, su gente sigue a pie o en otro.

## Información

Cada bando tiene un mapa de contactos: `vis` (visto), `com` (comunicado), `est` (estimado) y `pos` (rumor), con hora, error en metros
y fuente. La confianza baja con el tiempo. Un aviso tarda de 4 a 11 s con radio y de 45 a 110 s sin ella: tirar el mástil del
centro de comunicaciones es exactamente eso. Los planos y horarios de una guarnición enseñan posiciones estimadas.

## Instalaciones

Base, depósito, comunicaciones, planta, aldea, población, control, fortín y observación, más la base avanzada propia. Tienen reservas
(munición, combustible, material médico, hombres), guarnición y un punto débil si lo hay: depósito de munición, mástil o grupo
electrógeno. Cambian de manos si la guarnición cae y el otro bando se queda dentro 15 s.

## Operaciones

Dieciséis tipos y patrulla libre; el menú ofrece ocho a la vez, según la situación. Un objetivo es algo del mundo (`demo`, `scan`, `grab`, `free`, `take`, `hold`, `convoy`, `supply`, `hvt`,
`join`, `bring`, `kill`, `cars`, `sweep`, `tube`), y se cumple cuando le pasa algo a eso, lo haga quien lo haga. Las acciones con las manos se hacen manteniendo **O**;
**P** pide una unidad de apoyo. El resultado puede ser éxito, parcial o fracaso.

## Minas

Contracarro (TM-62M), en unos pocos tramos cerca de lo que la milicia protege: tres en Recluta, cinco en Veterano y siete en Élite. Viven en
`war.mines` (`{ id, c, x, y, st }`: 0 enterrada, 1 localizada, 2 fuera), se guardan con la guerra y no vuelven. `sim/mines.js` las hace saltar bajo la
rueda de un vehículo que se esté simulando; a pie no saltan y a las unidades que solo son una ficha no les afectan. La milicia conoce las suyas.

## Morteros

`sim/fires.js`. El tiro es balístico, siempre por encima de 45° y desde 70 m. Hay uno de 60 mm junto a la salida (se sirve, se recoge y se monta en otro
sitio), y otro en la base que tira a petición. En campaña, lo que puede tirar la base sale de su munición. La primera granada va más desviada; repetir
sobre el mismo punto corrige. El humo (`sim/humo.js`, ver LUZ.md) corta la vista de todos (`World.haze`) y no para balas ni metralla (`losHard`); la bengala ilumina 40 s.

Cada granada sale con los anillos de pólvora justos para llegar (de cero a seis, automático; la de iluminación, tres como poco): de 6 s de vuelo a 80 m a unos 27 s a 2 km. El mapa dibuja hasta dónde llega cada número de anillos. La placa y la caja se quedan donde se montó el mortero (`Tube.face`); solo giran el tubo y el bípode. La caída se oye a menos de 60 m del punto. Cuando cae una explosiva a menos de 48 m, los hombres de otras unidades y la milicia dejan lo que hacen, corren a cubierto (mejor bajo techo, y separados) y se quedan agachados hasta unos veinte segundos después de la última (`AI.shelled`, `AI.barrage`). Una unidad sin detalle que estaba parada se mueve 80 m.

## Aliados

`js/war/allies.js`. Solo decide el anfitrión; un invitado pide y él valida.

- **Reclutar.** Junto a un soldado de otra unidad, mantener F 1,4 s; o, a menos de 16 m, pedirlo desde el menú de órdenes (º). Deja de estar en su unidad (que pierde a ese hombre de verdad) y pasa a Falcon como uno más: panel, órdenes, vehículos, morteros. No viene si su unidad está en combate, si es el jefe, si va en un vehículo o si en su unidad quedarían menos de dos. El equipo llega a seis contando jugadores. Desde el menú de órdenes, con él solo elegido, se le puede devolver. En campaña, quien vuelve vivo se queda en el equipo si hay sitio (siete); si no, sigue en su unidad.
- **Mandar a una unidad.** El menú de órdenes (º, o el mapa) tiene una segunda fila con las unidades propias cercanas: «Seguidnos», «Id a este punto y mantenedlo», «Asaltad este punto» y, si ya os siguen, «Volved a lo vuestro». En el mapa se elige pulsando la unidad, esté donde esté. Como mucho siguen dos a la vez. Una guarnición no se mueve, y la unidad que forma parte de la operación tampoco cambia de tarea.
- **Cómo siguen.** A pie van detrás a unos metros. Motorizadas avanzan a saltos: con el jugador a pie esperan y le alcanzan; con el jugador en vehículo van en columna. Mientras siguen (`u.fol`) nadie más las reclama. Si se hunden, se retiran como siempre. `fol` no se guarda.

## Agacharse a cubierto

`js/sim/duck.js`, común a milicia, compañías y compañeros. Con algo delante que tape agachado (murete, coche…), bajan cuando pasan balas cerca y al recargar, y al rato asoman.

## Milicia

`js/sim/cell.js` decide por la célula; `js/sim/ai.js` por cada hombre. `js/world/milicia.js` junta a los hombres sueltos en células de hasta cinco (todos en 36 m) y les da RPK desde tres y PKM desde cuatro.

- **Fuego de supresión.** PKM y RPK baten el último sitio donde se vio al enemigo aunque ya no lo vean, hasta 16 s, mientras otros se mueven. Los fusileros solo lo hacen si la célula lo pide.
- **En grupo.** La base de fuego necesita tener línea de tiro; con ella puesta, otros van por un camino que el enemigo no ve (`sq.mv`: ir, colocarse, asaltar). Los refuerzos llegan por el lado contrario. Cuánto hueco dejan depende de la dificultad (`GAP`).
- **Avisos.** `js/sim/drill.js`. Quien ve moverse al enemigo dice hacia dónde va (`go_left`, `go_right`, `go_in`, `go_back`); a los demás les llega un segundo después y con error, y el jefe lo pasa por radio a las células de al lado.
- **Cubrirse.** Quien recarga avisa y otro dispara mientras. A quien le dan se va a otra posición más atrás. Si cae uno, solo van a por él cuando el enemigo no lo ve y quedan otros dos peleando, o tras 12 s de calma.
- **Guerrilla.** Si pierden al menos cuatro de cada diez, si tras una baja el enemigo ya son tantos como ellos o si llevan 24 s sin poder asomarse, uno cubre y el resto se retira a un punto de reunión. Allí esperan: emboscan si les siguen y, si no, vuelven a hostigar desde otro ángulo. Quien oye combate cerca puede montar una emboscada en el camino en lugar de acudir de frente. El tirador cambia de sitio tras dos disparos.

## Limpiar un edificio

`js/sim/rooms.js` saca las habitaciones y los pasos de las celdas del mundo (sirve para cualquier edificio). `js/sim/clear.js` reparte a la gente en equipos (`Elem`): uno hasta tres, dos con cinco o más (o cuatro en una casa grande), tres con ocho. Cada uno lleva su puerta y nunca van a la misma habitación. Cada equipo: elegir puerta, apilarse a los lados, abrir (patada si está cerrada con llave), aturdidora si es la primera, es grande o se sospecha que hay alguien, inclinarse por el marco para mirar el ángulo, entrar por parejas a las esquinas, repartirse sectores, revisar los ángulos muertos y pasar a la siguiente. Nadie apunta a una pared: si su sector lo es, mira a la puerta sin revisar o al hueco más largo, y si alguien del equipo ve a un enemigo, los que lo tengan a tiro apuntan ahí. Los que no caben cubren el pasillo o la entrada. Al acabar cubren los accesos y dan el parte. A los civiles les mandan tirarse o levantar las manos, y no les disparan. En combate, en una esquina, los compañeros también se inclinan para tirar y se vuelven a esconder (`corner`, en `ai.js`).

Si cae un jugador, los que iban con él se quedan donde están a cubierto (`stay`, en `game.js`) hasta que alguien los llame; con otro jugador a menos de 90 m, siguen con ese.

## Civiles

`js/sim/civil.js`. Todos adultos. Como mucho 22 a la vez, en casas a menos de 92 m de algún jugador; se quitan a 138 m. Solo los simula el anfitrión.

- **Vida.** Cada casa tiene su gente y su plan: tareas dentro, recados, barrer, sentarse a la puerta, corrillos. De noche se quedan en casa.
- **Miedo.** Un tiro cerca los manda a la casa más próxima que no obligue a cruzar el fuego; si las balas les pasan al lado, al suelo. No salen hasta que lleva un rato en calma. Si se les apunta, levantan las manos.
- **Trato.** Con O se habla con ellos o se les venda. Según la opinión del pueblo (`war.mood`, por lugar, se guarda en la campaña) señalan minas y grupos armados, callan o avisan a la milicia. Matar a uno baja esa opinión en todo el pueblo y en campaña la milicia gana hombres.
- Los vehículos con conductor propio frenan ante ellos y el fuego de apoyo pide confirmación si hay vecinos cerca.

## Sonido

`Front.sounds()` da lo que se podría oír cerca de algún jugador: columnas en marcha (hasta 520 m), combates (950 m), sirenas (430 m) y
plantas. `audio/war.js` lo sintetiza con su dirección, filtrado por la distancia y con un tope de voces. En guerra no suena el
tiroteo de fondo inventado de los otros mapas.

## Obras de campaña y sección mecanizada

`war/works.js` añade, al final de la situación inicial y con azar propio, una instalación por cada posición nueva del territorio: trinchera,
nido, posición blindada (un BMP-1 enterrado), foso de mortero, reducto y corte de carretera. Las campañas guardadas de antes las reciben al
cargarlas (`w.wk` marca que ya están). También crea la unidad `mec`: un BMP-1 con su escuadra. En contacto desmonta la escuadra y la
tripulación se queda (`keeps`), da el frente a la amenaza, avanza detrás de los suyos y, si le alcanza algo que perfora, echa humo y retrocede.
El BMP-1 perdido no se repone solo. Pruebas: `tests/obras.mjs`, `tests/bmp.mjs`.
