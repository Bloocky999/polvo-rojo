# Karzhán y la Reconquista

Región fija e inventada de 12,8 × 12,8 km, con su propio modo de juego. Mapa, nombres y reglas son de Avanzada.

| Archivo | Qué hace |
|---|---|
| `world/karzhanData.js` | sectores, plantas de las poblaciones, vías, ríos y relieve (256 × 256 alturas). Lo genera `bake.py`; no se toca a mano |
| `world/karzhan.js` | `Karzhan`: un `Territory` que lee esos datos. Altura, pendiente, roca, huertas y posiciones de la milicia |
| `war/lib.js` | `Lib`: la campaña. Solo piensa en el anfitrión |
| `war/capital.js` | `Capitals`: el frente y la toma de una capital por fases |
| `war/coal.js` | `Companies`: las compañías aliadas |
| `war/line.js` | quién manda en cada punto; la línea del frente |
| `ui/frontline.js` | esa línea y el territorio, en el mapa y el minimapa |
| `war/assault.js` | cómo asalta de cerca una compañía: `Storm` y el sitio desde el que empieza |
| `ui/warmap.js` | el mando, sobre el mapa (M o P): acciones al pulsar un icono, compañías que se arrastran, bandeja de la base |
| `ui/delivery.js` | los envíos por radio, dibujados en el mapa |
| `ui/libui.js` | lo que pasa fuera del mapa: avisos, traslados y resumen de una capital |

## Terreno

`height()` es una superficie cúbica sobre las alturas; `rock()` da los metros de roca en un punto: franjas que siguen las curvas de nivel donde la
pendiente pasa de 0,2, con pasos entre ellas. No hay roca junto a vías, poblaciones, posiciones ni huertas (`clear()`). La roca es sólida: tapa,
para balas y no se cruza. El río se vadea a pie, más despacio; los puentes llevan pretil.

## Reconquista

- **Frente**: una capital cada vez (`s.fr`) y los sectores que la rodean. Ahí van los ataques de la milicia y las compañías aliadas. Se cambia en el panel o entrando en otra capital.
- **Sector**: se toma cuando no queda por registrar ninguna parte, quedan como mucho un 14 % de los suyos y alguien aguanta 18 s dentro. Una base enemiga saca un blindado a los 50 s del primer tiro si no se la ha reducido.
- **Capital**: por fases, guardadas en `s.caps`. Observar (localizar las defensas, polvorín, torre, guía, artillería), cuatro barrios en cualquier orden, un imprevisto al segundo (`twist`: blindado, huida del jefe o vecinos heridos), respiro y contraataque en la plaza. Si caen todos se pierde el último barrio, no la capital. Cada jefe (`CHIEF`) defiende a su manera: minas, blindados, ametralladoras, emboscadas, mortero o tiradores.
- **Compañías** (Outlaw y Bulldog): ocho hombres cada una. Si un jugador las manda a un sitio, cogen antes los vehículos libres que tengan a menos de 95 m (`claim`), bajan a las afueras y vuelven en ellos. Lejos se calculan; a menos de 330 m son soldados. Al acabar un sitio pasan al siguiente desde allí (`on`, `choose`); con menos de cinco se quedan a rehacerse en lo tomado, y con dos o tres en pie se retiran. A los sitios fuertes van las dos juntas. Por su cuenta dejan siempre algún vehículo libre en la base. En la capital del frente toman barrios: hasta tres si no hay ningún jugador cerca; el último y la plaza son vuestros. De cerca asaltan con `war/assault.js` (punto de ruta `storm` de `sim/zeusGroup.js`): se paran a las afueras lejos de los nidos, la mitad cubre y la otra entra casa por casa por parejas, y al final buscan a quien quede.
- **Traslado**: entre bases, bases tomadas y capitales nuestras. Gasta 6 de combustible, 12 con vehículo.
- **Base avanzada**: al abrir un frente aparece una a 1 km de la capital, si no hay otra a menos de 1,9 km.
- **Cuántos sois**: la milicia baja al 60 % con un jugador, 76 % con dos y 90 % con tres (`crowd`).
- **Línea**: cada sitio tira hacia los suyos según su peso y la distancia (`W` en `line.js`). Pisar terreno sin enemigos cerca lo gana (`s.gnd`); lo que nadie pisa se olvida en unos 25 min. Dentro de nuestro terreno no salen patrullas.
- **Refuerzos**: un sector atacado los pide si hay una torre enemiga a menos de 5,2 km. Salen de otro sector suyo y tardan lo que el camino. No se anuncian.
- **Alerta** (0 a 100): sube al tomar sectores y baja sola. Decide cuántos refuerzos llegan y si la milicia ataca. Un ataque a algo nuestro se sabe cuando la columna está a menos de 1,9 km y alguien la ve; sin nadie, se resuelve al llegar, con la guarnición.
- **Material**: suministros, munición y combustible. Las fábricas llenan una caja cada 4 min; hay que llevarlas en vehículo a una base.
- **Bases**: hasta nueve, a más de 520 m del enemigo y 900 m de otra. Los caídos vuelven en la más cercana.
- **Población**: matar civiles la pone en contra; liberar y repartir ayuda, a favor. A favor da inteligencia; en contra, más alerta.
- **Encargos**: alijo, jefe, reconocimiento y convoy. Cuestan inteligencia.
- **Guardado**: una partida, del anfitrión, cada minuto y tras cada cosa importante. Va en el mismo almacén que las campañas, con el nombre
  `karzhan`: las listas la separan y se abre con `openKarz()` (`main.js`), nunca con `Campaign.load`.

Pruebas: `node tests/run.mjs karzhan` y `node tests/run.mjs capital`
- **Plaza de cada capital**: `procgen.js` reserva 46 × 34 m (`PLAZA`) junto a la avenida, sin casas ni calles que la crucen, con fuente seca, puestos y palmeras. `S.pz` es su centro, y es lo que se defiende. Los vehículos entran por la avenida (`route(…, 'wheels')`).
- **El mapa dibuja las poblaciones de verdad**: `karzhanTowns.js` guarda la planta de las 92; se rehace con `node tools/planos.mjs` si cambia `procgen.js`.
- **Terreno pisado**: lo que recorren jugadores, compañeros, compañías y camiones pasa a verse nuestro en el momento, salvo dentro de un sector enemigo o con milicia cerca, y así sigue hasta que vuelva a pasar la milicia (`lib.js`, `ground`).
- **Cómo se acercan Outlaw y Bulldog** (`drillmate.js`): bajan a 150 m, van despacio y agachados, cada uno con su ángulo, se paran a mirar en esquinas y huecos sin puerta, rodean las ametralladoras y asaltan por equipos cuando la base de fuego está puesta.

## El parque de la milicia

`js/war/pool.js`, en `s.pool`. Cada vehículo suyo está aparcado desde el principio en un pueblo, fábrica, base o capital, siempre en el mismo sitio. Todo lo que mandan (`launch`) coge uno de esos (`send`), con gente de allí, y hace el camino entero por carretera (`step`): lejos se calcula y, al alcance de la vista de algún jugador (`Lib.vis`: 215 m a pie, 270 con óptica, 300 en un arma montada), es de verdad. Lo mismo vale para las compañías y los camiones. Con jugadores al lado, son los hombres del sitio los que corren y suben (`crew`). Al terminar vuelven a casa. Si se destruyen o los cogemos, dejan de tenerlos; bases y capitales reponen uno cada 7 minutos como mucho, lejos de todos. Sin vehículos vienen a pie desde menos de 1,7 km.

El contraataque de una capital sale de los sectores de alrededor: tomarlos antes, o destruir sus vehículos, lo deja en menos.

Pruebas: `node tests/run.mjs parque`

## La milicia aprende

`js/war/wits.js`. El anfitrión apunta en `s.hab` cómo pelean los jugadores: horas de noche y de día, tiempo y bajas en vehículo, bajas con supresor, de lejos y con explosivos, y por qué lado entran. Al abrir un frente, `plan()` elige hasta dos respuestas (`TRICK`) y las guarda en la capital (`q.ans`): focos y bengalas, minas y lanzacohetes, el doble de patrullas, tiradores, gente repartida por las casas o un corte por el lado de siempre. Cuestan gente en otra parte. Se ven en el mapa, sobre la capital, con el motivo y cómo evitarlo. Los sectores pequeños copian solo la primera. Cada capital tomada deja lo aprendido a la mitad (`fade`). Hacen falta 14 bajas o 4 minutos cerca del enemigo para que cuente.

Pruebas: `node tests/run.mjs aprende`

## Gente, heridas y relevos

`js/war/crew.js`, en `s.crew`: hasta diez personas con nombre, papel y herida (`w`, de 0 a 1). A quien cae y levantan le queda una herida: aguanta menos y apunta peor. En la base se cura en unos 9 min y gasta suministros; andando, en 43. En el mapa se arrastra la cara de cada uno entre «Falcon» y «En la base».

- Un jugador que cae vuelve a los 7 s si hay alguien libre en la reserva, que queda descansando 5 min y medio. Sin nadie, a los 18 s y pagando material.
- Los pueblos que nos apoyan mandan voluntarios. Los muertos no vuelven.

## Camiones

`js/war/haul.js`, en `s.lines`: hasta tres líneas de una fábrica o sector propio a una base, trazadas arrastrando en el mapa. El camión lleva cuatro cajas y va y viene solo. Lejos se calcula; a menos de 300 m de un jugador es un vehículo con dos hombres. Cuanto más terreno enemigo cruza, más fácil es que lo paren: entonces espera en la carretera y hay unos minutos para rescatarlo.

Pruebas de las dos cosas: `node tests/run.mjs equipokz`

## Radio de la base

El aparato está fijo en cada base, en la mesa junto a la antena (`RAD` en `war/lib.js`); con F delante de él se abre el mapa con los envíos. También se
puede pedir desde el mapa en cualquier punto de la base. Se arrastra la tarjeta hasta el sitio, o se elige y se pulsa. `plan()`, en `war/relay.js`, dice si se puede entregar
ahí, por dónde vendrá y cuánto tarda; lo usan igual la pantalla y el anfitrión. `sim/sky.js` calcula las caídas. Hasta tres envíos a la vez; se
paga al pedir y se puede anular mientras no haya llegado al punto. No se entrega en un sector de la milicia.

- En paracaídas (unos 45 s): caja de munición y curas, equipo de fuego, escuadra, Humvee de carga y Humvee artillado (1 base). Hace falta un
  sitio despejado. En el aire no son personajes: aparecen al tocar el suelo, así que nadie puede dispararles mientras bajan.
- Por carretera (unos 2 min), solo Humvees: equipo de fuego en Humvee, Humvee artillado (1 base) y Humvee blindado (1 base). Al llegar bajan todos,
  también el conductor; solo se queda el tirador en su torreta. El vehículo se queda y a cualquiera se le puede reclutar, también a bordo si está
  parado. Entran por la salida del mapa con menos camino. Hasta los últimos 400 m solo se calcula su avance; desde ahí son vehículos de verdad.
- Si no hay paso, se devuelve lo pagado. Al guardar, también lo que no haya llegado.

- Quien salta se queda en el sitio recogiendo la campana (5,5 s) y deja el fardo; si le disparan, la suelta a medias. Las de las cajas y los
  vehículos quedan tendidas. La tela solo se retira a los siete minutos y sin nadie a menos de 110 m.

## Equipo y sanitarios

Falcon sale con hasta ocho (`SQUAD_MAX`, en `sim/items.js`), contando a los jugadores; reclutando por el camino llega a diez (`TEAM_MAX`). En
una base, «Operador para Falcon» cubre una baja o añade a uno nuevo; se guardan con la partida. Si no caben en el vehículo del jefe, los que
sobran suben a otro que haya al lado y van detrás (`FriendlyAI.second`).

Toda unidad de tres o más, de los dos bandos, lleva un sanitario: `War.doc` en las de la guerra, `giveMedic` (`world/milicia.js`) en los puestos y
`s_med` / `m_med` en los grupos de Zeus y la radio. `sim/medic.js` es su comportamiento: con el enemigo lejos va a por los caídos de su unidad (45 m)
o de otra (24 m), corta la hemorragia, estabiliza y levanta. El material es limitado; sin él, solo estabiliza a mano. Entre los aliados, si no hay
un médico libre cerca o tarda más de 10 s, lo intenta otro soldado, más despacio. En Falcon también.

Pruebas: `node tests/run.mjs sanitarios`

## Pueblos

Cada pueblo y cada capital tiene su opinión (`Lib.op`, de 0 a 1): una de partida, lo que ha pasado allí (`s.op`) y algo de la fama general.
Sube al vendar vecinos, echar a la milicia y repartir ayuda; baja con cada vecino muerto por nuestro fuego. Se ve en la pestaña Pueblos, en el
arco de color de cada pueblo en el mapa y en el aviso al entrar. Por debajo de 0,30 algún hombre del pueblo saca un fusil y se une a la milicia
(hasta seis por pueblo y partida); por debajo de 0,24, si el pueblo es nuestro, la milicia puede preparar un ataque. Por encima da inteligencia.

## Día y noche

`js/sim/clock.js`. Un día son 48 minutos: 34 de día (05:30 a 19:30) y 14 de noche. Empieza a las 07:00 y la hora se guarda (`lib.s.h`); a los invitados les llega en `h`. Color y fuerza de la luz cambian de continuo; el sol se mueve a saltos de unos 2° y cada salto rehace las sombras por partes (`renderer.sky`). `g.env.dark` va de 0 a 1 y la IA ve según ese valor. De noche los vecinos se recogen, la milicia enciende linternas y faros y Falcon se baja el visor.

## Experiencia de los compañeros

`js/sim/vet.js`. Una misión cumplida (sector, encargo o ataque rechazado) deja experiencia pendiente a quien estaba a menos de 900 m; se asienta al volver con vida a una base. También suman las bajas de cada uno. Rangos: nuevo, fogueado (4), curtido (10) y experto (20). Con más experiencia reaccionan antes, juntan más los tiros, les afecta menos el fuego enemigo y miran más coberturas. En la campaña va en la ficha (`xp`); en partidas sueltas, por nombre en este navegador (`vets`). De quien cae no queda nada.

## Mandar a Outlaw y a Bulldog desde la rueda
En la rueda de órdenes salen siempre, estén donde estén (van por radio): «Seguidnos», «Id ahí», «Asaltad» y «A lo vuestro» (`Companies.radio`, coal.js). Siguiendo (`k: 'seg'`), van a unos metros y toman posiciones alrededor cuando paráis; si están lejos vienen en sus vehículos, y si vais a pie y están cerca los dejan. «Id ahí» (`k: 'pt'`) es un punto cualquiera y lo aguantan hasta otra orden. «Asaltad» sobre un sitio de la milicia es la misma orden que la del mapa, así que tiene que estar en el frente; en otro punto, limpian la zona y se quedan. Su número en la rueda es `CO_ID` más su posición: el 0 significa «ninguna».

## Dejar un pueblo a oscuras

`js/sim/power.js`; quién cuelga de qué, en `feeds` y `wire` (`js/world/territory.js`). Cada pueblo tiene un grupo electrógeno en la calle y todas sus farolas cuelgan de él; una capital tiene cuatro, uno por zona. Se vuela con una
carga (F), un cohete, un mortero o varias granadas. Sin luz, la milicia ve a diez metros en vez de a cincuenta, la mitad de los guardias enciende la linterna y la opinión del pueblo baja. No se repara. No se guarda aparte: basta con que el objeto esté roto.

## Tráfico de vecinos y controles

`js/sim/traffic.js`. Hay 91 coches con dueño fijo: dos por pueblo, ocho por capital y uno por fábrica. Salen de donde están aparcados, van por carretera y vuelven; lejos se calcula, y con terreno cargado son coches de verdad que entran por el borde.
Con jugadores delante, el dueño sale de una casa andando. Un coche destruido no se repone. De noche casi no circulan. Los modelos son `coche` y `camioneta` (`vehicleDefs.js`).

Un control se monta desde el mapa (M), de pie en una carretera y con un vehículo nuestro a menos de 45 m; cuesta 15 de suministros y puede haber ocho. Los coches paran antes de la barrera: F por detrás registra, F en la ventanilla deja pasar. Con soldados y sin
jugadores al lado, registran ellos; sin nadie, pasan a los siete segundos. También paran si se les encañona en cualquier sitio. Alrededor de uno de cada diez lleva armas, cohetes o dinero a la milicia (más si en su pueblo nos odian), y de esos algunos dan la
vuelta o se saltan el control. Lo incautado va a nuestras reservas, resta fuerza al sitio adonde iba y da inteligencia, y al conductor se le puede detener. Tener a la gente parada más de 75 s baja la opinión de su pueblo.

Pruebas: `node tests/run.mjs apagon trafico`
