# Protocolo de red · uc-v27

Cooperativo de 2 a 4 jugadores en estrella: todos los invitados hablan solo con el anfitrión, que es la autoridad.
Código: `js/net/codec.js` (binario), `js/net/net.js` (mensajes), `js/net/state.js` (puesta al día), `js/net/transport.js` (canales).

## Versiones

`PROTO` se comprueba al entrar en la sala (`hello.p`). Si no coincide, el anfitrión responde `reject` y el invitado lee
«Tenéis versiones distintas del juego». El prefijo del nombre de la sala (`urbancombat-uc-v1-`) **no** cambia con la versión:
si cambiara, una versión vieja y una nueva no se encontrarían y el mensaje sería «no hay ninguna partida con ese código».
Hay que subir `PROTO` con cualquier cambio de este documento. Las versiones distintas no pueden jugar juntas.

## Canales

| Canal | Garantía | Uso |
|---|---|---|
| `r` | fiable y en orden, JSON | sucesos y peticiones |
| `u` | sin garantía ni orden, binario | instantáneas |

Por retransmisión (MQTT) los dos van por la misma conexión TCP. PeerJS rechaza mensajes JSON de más de 16 300 bytes: los
grandes van en trozos `part` de 12 000 caracteres (`{id, i, n, s}`) y se recomponen antes de tratarlos.

## Instantáneas (binario, big-endian)

Paquete: `[tipo u8 = 2][hora f32][n u16][n × 29 B][m u8][m × (arma fija u16, ángulo i16)]`

| Byte | Campo | Tipo |
|---|---|---|
| 0 | id | u16 |
| 2 / 6 | x / y | **i32, milímetros** (±2 147 km; antes i16 en centímetros, tope 327,67 m) |
| 10 | dirección | i16, 1e-4 rad |
| 12 / 14 | velocidad x / y | i16, cm/s |
| 16 | indicadores | u16 (…, 2048 = pasa munición) |
| 18, 19, 20 | gesto, avance, zona | u8 ×3 |
| 21 | inclinación | i8 |
| 22 | recarga (255 = no) | u8 |
| 23 | arma | u8 |
| 24 | arma fija: su número + 1 (0, ninguna) | u16 |
| 26 | bits 0-1: inclinación pedida + 1 · bits 2-3: láser (1) y linterna (2) infrarrojos encendidos · bits 4-7: calor del arma, de 0 a 15 | u8 |
| 27 | **a quién atiende** (cura o munición) | u16 |

- Cada paquete pesa ≤ 1100 bytes (37 personajes) y se entiende solo. Perder uno no estropea la instantánea entera.
- Anfitrión → invitados, 20 por segundo. Invitado → anfitrión, 30 por segundo (20 por retransmisión), solo su operador.
- Reparto: siempre los del propio bando y quien esté a menos de 130 m; el resto, una de cada 8 instantáneas. Un jugador
  caído lo recibe todo, porque observa a otro. Los invitados de un mismo retransmisor comparten envío (la unión).

## Autoridad

El invitado simula su operador (movimiento, puntería, inventario propio, salud propia). Todo lo compartido lo decide el
anfitrión, que comprueba que quien pide es dueño de ese personaje, está vivo y está al alcance (4 m).

| Mensaje | Sentido | Contenido |
|---|---|---|
| `kick` | inv → anf | puerta `i`, `k`: 1 patada, 0 probar el pomo |
| `lock` | anf → todos | golpes que le quedan a la cerradura |
| `door` | ambos | abrir o cerrar. Si no vale (lejos, cerrada con llave), el anfitrión devuelve cómo está |
| `loot` | inv → anf | caja, `seq`, operaciones `take` / `put` / `set` |
| `box` | anf → cada uno | contenido entero de una caja, `rev` y `ack` (última `seq` de ese invitado incluida) |
| `lootno` | anf → inv | lo que no ha podido coger (`no`) y lo que se le devuelve (`back`) |
| `drop` / `bound` | inv → anf / vuelta | objeto al suelo con número provisional, y su número definitivo |
| `supply` / `give` | inv → anf / anf → inv | munición que cambia de manos; lo rechazado o sobrante vuelve |
| `hp` | ambos | salud y `w` = `{w, gl, n}`: arma y cargadores que le quedan |

Cajas: `a<id>` es el cuerpo de ese personaje, `p<n>` un montón del suelo. El contenido de un cuerpo lo genera el anfitrión
una vez, al morir. Cada máquina numera sus objetos en su tramo (`jugador × 1e9`), así que un objeto conserva su número al
cambiar de manos.

## Puesta al día completa

Cada segundo el anfitrión manda `dig`: huellas de puertas y cerraduras, cristales, objetos rotos, bajas y cajas. Si no
coincide con la del invitado dos veces seguidas, este pide `sync` y recibe `state` con todo ello. Aplicarlo es idempotente
y no repite sonidos ni efectos. El anfitrión atiende como mucho una petición cada 2 s por invitado.

## Territorio por trozos

El invitado recibe solo la semilla: genera el mismo terreno en su máquina y carga la zona que tiene alrededor. El
anfitrión carga la de todos. Todo lo que viaja usa números que valen en el mapa entero, esté o no cargado el sitio:

| Cosa | Número |
|---|---|
| celda de cristal (`glass`) | `fila × ancho + columna` del mapa completo |
| puerta, objeto rompible | `(trozo o población) × 1024 + n` |
| arma fija | `(población, o 200 + trozo) × 8 + n` |

| Mensaje | Sentido | Contenido |
|---|---|---|
| `spawn` | anf → todos | un miliciano: `id`, puesto, posición, armas, papel, `z` (dormido). Los invitados no los calculan |
| `spawn` con `civ: 1` | anf → todos | un civil. Su postura (manos arriba, encogido, sentado, barriendo, con carga) viaja como la acción de cualquier otro |
| `civpin` | anf → inv | grupo armado o mina que un vecino ha señalado, para el mapa |
| `zz` | anf → todos | un miliciano sale del detalle (`z: 1`) o vuelve (`z: 0`, con su posición) |
| `state` | anf → uno | además de lo de siempre, `actors` (todos los milicianos despertados alguna vez) y solo las puertas tocadas |

Al terminar de cargar, cada invitado recibe un `state`. Un aviso sobre algo que no tiene cargado queda apuntado y se
aplica al entrar en la zona. Un miliciano fuera del terreno cargado de un invitado no se dibuja ni suena allí.

## Vehículos

Mueve cada vehículo la máquina de quien lo conduce; si no conduce nadie o conduce una IA, el anfitrión. Lo demás (piezas, puertas,
plazas, fuego, munición) lo decide siempre el anfitrión.

Movimiento, binario: `[tipo u8 = 3][hora f32][n u8][n × 23 B]` · id u16 · x, y i32 mm · rumbo i16 · vx, vy, giro i16 · dirección, gas i8 ·
régimen u8 · derrape y patinazo u4+u4 · balanceo i8. El anfitrión rechaza saltos imposibles o posiciones dentro de un muro y
devuelve el vehículo a su sitio.

| Mensaje | Sentido | Contenido |
|---|---|---|
| `veh` | anf → todos | estado entero de un vehículo cuando cambia (como mucho 10 por segundo). `fix`: además, su posición manda |
| `vb` | anf → todos | alguien empieza a subir (`d: 1`), bajar (`-1`) o cambiar de plaza (`0`) |
| `vreq` | inv → anf | pide `in`, `out`, `seat`, `door`, `eng` o `luz`; se comprueba dueño, alcance y sitio libre |
| `vhit`, `vtip`, `vram`, `vprop` | inv → anf | lo que le ha pasado al que conduce: golpe, vuelco, embestida a otro, objeto roto |
| `blunt` | anf → inv | golpe o quemadura sin herida abierta (atropello, choque, fuego) |

`dig` y `state` incluyen los vehículos.

## Guerra, operaciones y campaña

La guerra (`js/war`) solo existe en el anfitrión. Los invitados reciben lo que sabe su bando, nunca el modelo.

| Mensaje | Sentido | Contenido |
|---|---|---|
| `lobby.plan` | anf → sala | situación conocida, operación elegida, entrada, salida, reunión y vehículos (solo para verlo) |
| `start` | anf → todos | además de lo de siempre, `start` (punto de entrada) y, en campaña, `camp` y la ficha de cada jugador en `roster[].char`. Va en trozos si hace falta |
| `war` | anf → todos | cada segundo: contactos con su fiabilidad, zonas, unidades propias, objetivos, acciones posibles y lo que se puede oír |
| `opact` | inv → anf | acción con las manos terminada (carga, documentos, rehén, detener, salir, hablar con un civil o vendarlo). El anfitrión comprueba que está al lado y vivo |
| `hueco` | anf → inv | carga antiestructura: hueco en un muro, `b` = [x, y, radio]. Va también en `state` (`huecos`) y cuenta en el resumen |
| `mort` | anf → inv | morteros (sitio, orientación del tubo y de la placa, granadas, quién los sirve), quién lleva uno a cuestas y lo que le queda al de la base |
| `trip` | anf → inv | ametralladoras en trípode portátiles: sitio, altura, orientación, cintas y calor de cada una, y quién lleva una a cuestas. Se manda al recogerla, montarla y dejarla |
| `z` | anf → inv | lo que hace Zeus; `k`: `prop`/`pdel` y `emp`/`edel` (objetos y armas fijas), `vdel`/`vfix`/`vnew` (vehículo quitado, movido, reparado), `env`/`dust`/`wind`, `tasks` (objetivos y marcas), `say`, `bolt`, `rev` (un jugador vuelve); solo al interesado: `tp`, `heal`, `kill`, `sup`, `god` |
| `zping` | inv → anf | avisar a quien dirige (`by`, `x`, `y`); como mucho uno por segundo |
| `dreq` | inv → anf | agarrar para arrastrar a un aliado caído (`o`: su id) o soltarlo (`o`: 0) |
| `drag` | anf → todos | quién arrastra a quién (`L`: pares [quien tira, caído]); al cambiar y cada 2 s mientras haya alguien |
| `mreq` | inv → anf | servir (`in`), dejar (`out`), disparar (`fire`), recoger (`pack`) o montar (`set`) un mortero |
| `treq` | inv → anf | recoger (`pack`) o montar (`set`) una ametralladora en trípode |
| `aliado` | inv → anf | reclutar (`rec`), devolver a un reclutado (`fuera`) o mandar a una unidad (`u`, con `o`: seguir, ir, asaltar, libre) |
| `join` / `licen` | anf → inv | un hombre entra en el equipo o vuelve a su unidad. Quien se une tarde los recibe en `rec` con el estado completo |
| `shell` | anf → inv | granada de mortero en vuelo: salida, caída, tipo y tiempo. La explosión llega aparte, en `boom` |
| `fuego` / `rad` | inv → anf / anf → inv | pedir fuego de mortero sobre un punto (`he`, `smk`, `ill`), y lo que dice el mando por radio |
| `mine` | anf → inv | una mina cambia de estado |
| `opsup` / `optoast` | inv → anf / vuelta | pedir apoyo (`x`, `y` opcionales: dónde; si faltan, donde está quien lo pide), y la respuesta |
| `order` | inv → anf | orden al equipo: `type` (follow, regroup, hold, move, defend, suppress, clear, roe, mount, dismount, drive, convoy, route, patrol, at), `x`, `y`, `by`; opcionales `v` (vehículo) y `who` (ids de quienes la reciben). `route` y `patrol` usan la ruta de `tac`. Un tipo desconocido se ignora |
| `bag` | inv → anf | en campaña, cada 5 s: inventario y salud del invitado. Si se desconecta, se guarda lo último |
| `end.d` | anf → todos | resultado de la operación y, en campaña, sus consecuencias |

`spawn` lleva además el bando (`tm`), si es un rehén (`cap`) y su vehículo (`v`); el estado de los vehículos, si se ha alejado (`aw`).
El resultado lo aplica solo el anfitrión, una vez por operación: cada salida lleva un número y uno ya aplicado se ignora.

No hay (todavía) reconexión ni protección contra trampas: el anfitrión se fía del inventario y la salud que declara cada
jugador sobre sí mismo.

## Interfaz (fase 5)

| Mensaje | Sentido | Contenido |
| --- | --- | --- |
| `ready` | invitado → anfitrión, en la sala | `v`: 1 si está listo. El anfitrión lo reenvía a todos dentro de `lobby` (`rdy`) |
| `role` | invitado → anfitrión, en la sala | además del rol y la munición, `gun` (arma que lleva) y `kit` (inventario propio, o nulo) |
| `tac` | los dos sentidos, en partida | `mk` (marcadores, 12 como mucho) y `rt` (ruta, 60 puntos como mucho). Gana el último que llega |

Son añadidos: una versión que no los conozca los ignora.

## Torre y escotillas (uc-v6)

La lista de armas ha crecido (`grom`, `pkt`), y con ella los índices de las instantáneas: por eso cambia la versión. `veh` lleva además `hc`
(escotillas), `sk` (segundos de humo que quedan), `xt` (extintor) y `bx` (torre arrancada); en `g`, la torre manda ocho números
(`Turret.pack`). Peticiones nuevas de `vreq`: `esc` (escotilla), `humo` y `am` (munición que cuenta quien dispara). En los personajes,
la bandera 8192 es «derribado».

## Perro (uc-v8)

Un jugador con `role: 'k9'` lleva en el roster `dog: { b: raza, c: color, n: nombre }`; `describe` añade `k9` con lo mismo para los que pone Zeus. El movimiento va en las instantáneas como el de cualquiera (gestos nuevos: `bitten`, `bite`, `bitehold`, `bark`, `sniff`, `scratch`, `dogshake`). Morder, soltar, curar, acariciar y reducir se piden con `opact` e identificadores `k9bite<id>`, `k9free<id>`, `k9heal<id>`, `k9pet<id>` y `k9cuff<id>`: decide el anfitrión. Mensaje `k9` (anfitrión → todos): `k: 'pet' | 'up'`, `id`. El olfato no viaja: cada máquina lo calcula con lo que ya sabe.

## Alforjas y rastro (uc-v9)

Las alforjas son una caja más (`box`, con `k: 'dog'` e identificador `k` + el del perro). El rastro viaja en `{ t: 'k9', k: 'trail', id, L, d }`: `L`, ternas x, y (en decímetros) y si se huele; `d`, la puerta. `k: 'notrail'` lo borra. Pedirlo es la acción `k9smell` + el identificador de quien lleva la prenda (o el del perro, si va solo).

## Boca y distracción (uc-v10)

Lo que el perro lleva en la boca es una caja `k: 'mouth'` con identificador `q` + el del perro: cogerlo es sacar de un montón y meter en ella, y lo valida el anfitrión como cualquier registro. `k9give` + compañero, `k9disarm` + miliciano y `k9dec<id>_<x>_<y>` (decímetros) son acciones `opact`. `{ t: 'k9', k: 'tell', id, x }` avisa a quien lleva el perro de que ya no cuela.

## Forcejeo, razas y desarme (uc-v12)

- El invitado que lleva el perro manda cada tirón: `{ t: 'opact', id: 'k9tug<miliciano>_<0-9>', by }`. 0, a destiempo; 1-9, lo bien cogido que ha ido, medido en su pantalla. El anfitrión solo lo da por bueno si el hombre cedía o acababa de ceder (0,45 s), una vez por ocasión.
- El anfitrión lleva la cuenta y se la manda: `{ t: 'k9', k: 'duel', id: <perro>, s: 0-1, g: <agarre del arma, -1 si no hay>, z: <zona>, c: <s que va a ceder, 0 si aguanta>, n: <n.º de ocasión>, m: <s que puede sujetar>, w: 0|1 }`, en cada cambio y cada 0,2 s.
- Sin arma o con ella de nuevo: `{ t: 'k9', k: 'bare', id: <miliciano>, v: 0|1 }`; se repite cada 4 s mientras dure y va en su descripción (`ba`) para quien entra después.
- Si pierde el forcejeo: `{ t: 'k9', k: 'fling', id: <perro>, a: <rumbo>, d: <daño> }`. La máquina del perro lo hace rodar; los demás lo ven por el gesto `flung` de la lista `ACTS`.
- Si un invitado pide arrastrar a alguien que pesa demasiado para su raza, el anfitrión no lo concede y se lo dice con `{ t: 'k9', k: 'tell' }`.

## Avisos del perro (uc-v13)

- El invitado que lleva el perro manda cada ladrido: `{ t: 'opact', id: 'k9bark<0 alto | 1 bajito>_<rumbo × 100>', by }`. El anfitrión hace el ruido, señala bombas, distrae a la milicia y avisa al equipo.
- La señal, a todos: `{ t: 'k9', k: 'sig', id: <perro>, c: 'foe|mine|hurt|door|doc|gun|arm|', a: <rumbo>, q: <1 bajito>, n: <veces seguidas> }`. Cada uno la enseña si está a menos de 75 m (17 si es bajito).
- Cada vez que cae malherido, la máquina que lo lleva lo dice (`k9fall_<veces>`) y el anfitrión lo reparte: `{ t: 'k9', k: 'falls', id, n }`. A la tercera va el mensaje `death` de siempre.

## Manos y sangre (uc-v14)

- Mientras alguien recarga y no hace ningún gesto, el byte de zona lleva cómo: bit 0, de emergencia; bits 1 a 3, qué le está fallando (0, nada; 1 a 5, `sim/mags.js`). El avance del gesto es entonces el del fallo.
- Gesto nuevo al final de la lista: `magchk`, comprobar el cargador.
- El anfitrión reparte las gotas de los heridos cada 0,4 s: `{ t: 'gota', L: [[<personaje>, x, y, <tamaño>], …] }`. Cada uno las pinta y las guarda para el olfato del perro.
- Los cargadores que caen al suelo van por el botín de siempre (`drop`).

## Amigos, presencia e invitaciones

`js/net/social.js` (red) y `js/ui/friends.js` (panel). Va aparte de la partida y no cambia `PROTO`: usa los mismos servidores MQTT que la retransmisión, solo
si se tiene algún amigo, se ha copiado el enlace de amistad o se está en una sala.

- Cada instalación tiene un identificador al azar (`uc2.yo`) y su lista (`uc2.amigos`). No hay cuentas: otro navegador es otra persona.
- Canales `polvorojo/v1/s/<huella>`: un buzón por persona, para pedir amistad, y uno por pareja y sentido, para el estado. La huella y la clave AES-GCM salen de los identificadores; en el servidor propio, sin HTTPS, van sin cifrar.
- Estado: `{ s: menu|sala|juego|off, n, c, k, m, q, i }`, cada 25 s y al cambiar algo; a los 160 s sin noticias se da por desconectado. `i` lo convierte en invitación. Se publica solo a quien está en la lista: quitar a alguien basta para que deje de verte.
- Llega por hasta tres servidores a la vez: `ts` descarta repetidos y atrasados.
- Enlaces: `#sala=ABCDE` entra directo; `#amigo=<id>.<clave>.<nombre>` empareja sin preguntar. La clave cambia cada semana y la anterior vale otra más.
- `hello.fid` y `lobby.players[].fid` llevan el identificador, para poder añadir a quien está en la sala.

## Fluidez (uc-v15)

- **Hora de los paquetes**: es la de la partida más `game.lost`, lo que esa máquina no ha podido simular por un tirón. Así un atasco del que manda no
  retrasa su reloj ante los demás.
- **Reproducción** (`js/net/clock.js`): cada máquina lleva un reloj por emisor, que avanza al paso de la simulación. El colchón (50–400 ms) se mide con lo que
  tarda y se separa lo recibido en los últimos 2,5 s. Sin datos, el movimiento se prolonga 0,15 s como mucho y la diferencia se corrige sin salto.
- **Disparos de un invitado**: `fire.vt` es la hora del anfitrión que tenía en pantalla. El anfitrión comprueba esas balas contra dónde estaba cada enemigo
  entonces (`past`, hasta 0,45 s atrás).
- **Canal `u`**: sin reenvíos (`maxRetransmits: 0`). Con más de 32 KB sin salir se salta la instantánea. Por retransmisión se prueban todos los servidores a la
  vez y se usa el que antes contesta.
- **Ventana tapada o minimizada**: un Worker sigue llevando la simulación, para que la partida no se congele a los demás.
- **`state`** lleva a todos los personajes, también en los mapas de barrio: faltaban los vecinos creados mientras el invitado cargaba, y el resumen no
  coincidía nunca (se repetía el mundo entero cada 3 s).
- **`carga {id}`** (anfitrión → todos): alguien ha puesto una carga en esa instalación (`js/sim/demo.js`).

## De una partida a la siguiente

Al acabar, `Lobby.resume()` devuelve a todos a la misma sala con la conexión abierta; `clean()` y `toMenu()` (main.js) sueltan solo lo de esa partida
(`js/core/arena.js`) y no recargan la página. Al empezar la siguiente, a los invitados les arranca aunque sigan mirando el resultado.

## Por la espalda, Claymore, luz y tráfico (uc-v16)

- `{ t: 'sil', a, o, k }`: `a` empieza a reducir a `o` de la manera `k` (`kchoke`, `kknife`, `kfloor`); con `k` vacío, se le escapa. Lo valida el anfitrión.
- `{ t: 'clay', k }`: `put` (del invitado, para ponerla; del anfitrión, ya con número), `fire`, `del`, `by` (quién tiene el mando) y `give` (la recogida). Al entrar, `clay` en el estado completo. La explosión va en `boom` con `k: 'clay'` y el rumbo en `am`.
- La luz de los pueblos no lleva mensaje: si el grupo electrógeno está en la lista de objetos rotos, sus farolas están apagadas.
- Coches y controles: los coches son vehículos normales y sus ocupantes, vecinos con `sd` (la semilla de su aspecto). Los controles y quién espera van en el estado de la guerra, `ctl: { C, W, at }`.

## Operaciones de unidad (uc-v17)

- El modo viaja como `op_<id>` y la entrada elegida en `ent`. En la sala, `lobby` lleva también `diff` y `draw`: `{ id, L: [{ l: planta, p: [[x, y]] }] }`, lo dibujado sobre el plano. El arma elegida
  de cada uno va en `og` (`role`) y en `gun` de su entrada en `roster`.
- La gente, las trampas y las puertas salen de la semilla: no se mandan. Un detenido es un `spawn` con `kt` (tipo de ropa) y `look`.
- `{ t: 'dk', i, w, c, k, o, b, lk, r }`: cambios de una puerta (cuña, quién puso la carga, trampa vista, desactivada, sin blindaje, sin llave, suena la alarma). Con `z: 1`, un disparo de táser.
- `{ t: 'raid', k }`: `shout` (alguien grita «¡Policía!») y `dark` (han cortado la luz).
- El invitado pide con `opact`: `puerta:<qué>:<puerta>`, `puerta:grito`, `puerta:taser:<rumbo>` y `puerta:boom`. Lo demás (pruebas, civiles, bombas, salir) son acciones de la misión, como siempre.


## Interiores nuevos (uc-v18)

- Ningún mensaje cambia. Sube la versión porque los muebles salen de la semilla en cada máquina y con otra receta no coincidirían.

## Empezar fuera y carga a la vista (uc-v19)

- `ent` ya no cuenta en las operaciones: todos empiezan en `inicio` (opsMaps.js).
- `{ t: 'raid', k: 'esc', id, i, up }`: el anfitrión da paso a un jugador por la escala `i`; cada máquina mueve al suyo. Se pide con `opact` y `piso:<escala>:<1 sube, 0 baja>`.
- `{ t: 'carga' }`: el invitado dice cuánto lleva (`p`, 0 a 1) y el anfitrión reparte lo de todos (`L`: [[puesto, p]]).
- En la sala, cada jugador lleva `og` (el arma elegida para la operación).

## Órdenes de operación (uc-v24)

- Las órdenes dentro de un edificio van por `opact` con `id: 'cmd:' + JSON`: `{ k, tm, q, x, y, o, m, g, id }` (sim/cmd.js). El anfitrión comprueba que quien la pide lleva el mando.
- `{ t: 'dk', i, n: 1 }`: el equipo ya ha probado esa puerta y se sabe si tiene llave.
- `{ t: 'raid', k: 'ojo', L: [[x, y, armado]] }`: a quién se ha visto por debajo de la puerta o al asomarse.
- En la vista de la operación, `cm`: por equipo (oro, rojo, azul), cuántos quedan (`n`), la orden en espera (`q`), la puerta en la que están (`at`) y si tienen el alto (`h`).

## Equipo de IA a elección (uc-v25)

Con más de un jugador no hay compañeros de IA (`teamOf`, units.js). `roster[0].team`: lo que ha elegido para cada uno quien juega solo, por hueco: `[puesto, arma]` o `null` (lo
normal). Arma nueva: `fn303`. `o.pv` en el estado de la operación: índices de las pruebas que faltan (el sitio de cada una ya lo sabe cada máquina, D.evid).

## v27

- `dk` admite `tp: 'bomba' | 'alarma'`: Zeus ha puesto una trampa en esa puerta.
- `raid` `k: 'humo'` con `x, y`: bote de humo de Zeus en una operación.
- `war` de una operación: `o.px = [[i, x, y, habitación]]`, las pruebas puestas a mano, que el invitado no tiene en su reparto.
- Los objetos `patrulla` y `bearcat` llevan `pais`, la unidad de la que salen sus colores.
