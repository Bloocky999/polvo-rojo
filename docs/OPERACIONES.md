# Operaciones de unidad

De 1 a 4 jugadores. Siete casos que van de menos a más, tres del SWAT de Los Ángeles, dos de los GEO y dos del GSG 9. Se eligen en la portada,
«Operaciones». Prueba: `tests/unidades.mjs`.

| Orden | Caso | Sitio | Forma | Riesgo |
|---|---|---|---|---|
| 1 | Turno de noche | Gasolinera, Los Ángeles | Tienda y taller sueltos, marquesina y cruce de dos calles | 1 |
| 2 | Sin vacantes | Motel, Los Ángeles | Dos alas de dos pisos con galería, alrededor del aparcamiento y la piscina | 2 |
| 3 | Hora extra | Casa de empeños, Los Ángeles | Local estrecho y hondo entre medianeras, con sótano | 3 |
| 4 | Marea baja | Villa, Marbella | Cuatro crujías alrededor de un patio con arcos, terraza y túnel | 4 |
| 5 | Habitación 412 | Hotel, Berlín | Esquina en L con dos pasillos y patio de carga | 4 |
| 6 | Agua fría | Carguero, Kiel | Cubierta con contenedores, castillo a popa, puente y bodega | 4 |
| 7 | Última ventanilla | Banco, Madrid | Patio de operaciones en el centro y su hueco en la planta de arriba | 5 |

El primero no tiene trampas ni datos falsos (`honest`), son dos o tres con pistola y casi siempre se rinden. De ahí en adelante suben la gente, las armas, el aguante, las trampas y los plazos.
Las zonas al aire libre de una planta (porches, galerías, terrazas, la cubierta) son habitaciones de tipo `aire` con `open: 1`: sin paredes ni techo, con sus barandas en `rail`.
En las plantas de arriba, donde no hay habitación se ve el suelo de la de abajo.

| Carpeta | `mode` | Unidad | Sitio | Encargo |
|---|---|---|---|---|
| Sin vacantes | `op_motel` | SWAT | Motel, Los Ángeles | Redada en un laboratorio con huéspedes alrededor. Los disolventes arden. |
| Hora extra | `op_joyeria` | SWAT | Casa de empeños, Los Ángeles | Atracadores encerrados con empleados y clientes. |
| Agua fría | `op_buque` | GSG 9 | Buque en la bahía de Kiel | Dos cargas a bordo con reloj. |
| Habitación 412 | `op_hotel` | GSG 9 | Hotel, Berlín | Una fiscal retenida. Desde la alarma hay un plazo. |
| Marea baja | `op_villa` | GEO | Villa, Marbella | Coger vivo a un narco que tiene un túnel. |
| Última ventanilla | `op_banco` | GEO | Banco, Madrid | Rehenes vestidos como los atracadores y una bomba en la cámara. |

## Dónde está cada cosa

- `sim/cases.js`: la carpeta (informe, llamada, fichas, lo que se cree saber), quién hay, dónde puede estar y las reglas. `sim/units.js`: las tres unidades, sus
  puestos, equipos y nombres.
- `world/opsMaps.js`: los planos. `world/interior.js` los levanta y `world/furnish.js` amuebla cada habitación dejando sitio para andar.
- `sim/raid.js`: `cast()` reparte a la gente, las pruebas, las bombas y las trampas desde la semilla (igual en todas las máquinas) y `Raid` lleva la misión.
- `sim/doorkit.js` y `ui/doorwheel.js`: las puertas. `ui/sala.js` y `ui/mesa.js`: la comisaría y el parte final.

## Por dónde se entra

Se empieza siempre fuera (`inicio`), sin estar delante de ninguna puerta, y el acceso se elige andando. Los que se conocen (`ents`) salen en la maqueta del menú y, mientras se
está en la calle, en el borde de la pantalla y el minimapa. A los de arriba (azotea, terraza, escalera de incendios, puente) se sube por una escala: F mantenida en su pie.
Los compañeros que van contigo suben detrás, de uno en uno; los que tienen orden de quedarse, no (`Floors.act`, sim/floors.js).

## La sala de la comisaría

No hay menú: se está en la sala de la unidad (`ui/sala.js`) y cada cosa se abre pinchándola. El corcho lleva los casos, de menos a más; la pizarra, el plano del edificio;
la mesa, el expediente y la llamada; la taquilla, el puesto, el arma y lo que va en la mochila; los cuatro de espaldas son el equipo y los amigos; el portón es la entrada.
`ui/mesa.js` pinta lo que se abre en cada sitio. Mientras carga, la cámara se acerca al portón y enseña la barra y lo que lleva cada jugador.

La foto de cada unidad se hace con `tools/escena/comisaria.py` (Blender). El mismo guion saca los puntos de la pantalla donde van el corcho, la pizarra y los papeles, y una
máscara con las zonas que se pueden pinchar; `exporta.py` lo pasa a `img/menu/sala-*.webp`. Si se mueve la cámara hay que copiar los puntos nuevos a `PUNTOS` (sala.js).

## Plantas y escaleras

Cada planta es un trozo de mapa aparte, puesto al lado de los demás, y la escalera se construye igual en todos, en el mismo sitio. A mitad del descansillo se pasa
de una copia a otra sin que se note (`sim/floors.js`): la cámara salta lo mismo que la persona. Las rutas, los ruidos, los disparos y a quién se ve se cosen alrededor.

## Muebles y luz

- `world/furnish.js` tiene una receta por tipo de sala y la adapta al edificio y al nombre de la sala (un laboratorio no es un taller de relojero). Primero los muebles, luego lo
  colgado de la pared y al final lo que hay por el suelo, que no estorba el paso. Si no se puede ir de una puerta a otra o queda poco sitio, quita muebles.
- Los dibujos están en `render/paintIn.js` y `render/paintHome.js`; sus medidas, en `world/props.js`.
- `LUZ` (interior.js) dice qué muebles alumbran: lámparas, teles, pantallas, acuarios, la chimenea, las barras. Cada luz lleva su color, que se hornea con ella
  (`LAMP_FS`), y además rebota en las paredes. Una sala apagada nunca queda negra del todo.
- La cámara tiene su propio margen en este modo: de 0,95 a 3,4, y empieza en 1,5 (`zooms`, main.js).

## Sospechosos y reglas

- F grita «¡Policía!» cuando no hay nada que tocar o cuando se apunta a alguien sin asegurar, como en Ready or Not (también los compañeros). Que obedezcan depende de lo que aguante cada uno, la sorpresa, cuántos le apuntan, si está herido o aturdido y si tiene
  a los suyos al lado. Algunos fingen.
- Solo es legítimo disparar a quien amenaza. Disparar a otro, o a quien se ha rendido, baja la nota.
- Los compañeros no disparan a quien no es una amenaza, y esposan y aseguran a quien tengan cerca.
- Nota: detenidos (30), objetivos (40), pruebas (15) y civiles asegurados (15), menos los fallos. S exige que no muera ningún sospechoso.

## Menos letal (`sim/gas.js`)

Lo lleva todo el equipo: máscara (P) y un espray de seis usos. El puesto «Menos letal» sale con la escopeta de bolas de goma, gas y táser; el asaltante, el brechero y el jefe, con un bote de gas.

- **Gas CS**: el bote extiende una nube por el suelo libre, celda a celda de medio metro, hasta 90 m². Las paredes y las puertas cerradas lo paran; al abrir una, sigue. Dura 42 s. Sin máscara se tose, se llora, no se puede pelear y se busca la salida, rehenes incluidos. Los compañeros se la ponen solos.
- **Espray**: un chorro de 3,4 m. Ciega 7 s, no lo para el chaleco y sí una máscara.
- **Bolas de goma** (`AMMO.bean`): un golpe que dobla y no hiere. A menos de 5 m y a la cabeza, sin casco, mata tres de cada diez veces. No abre cerraduras.
- **FN 303** (`w_fn303`): rifle de aire comprimido, 15 bolas seguidas y casi sin ruido. Cada golpe duele menos que el de la escopeta. Lo puede llevar cualquier puesto.
- Los compañeros de IA apuntan bajo: su goma nunca mata. Mientras alguien está doblado no le vuelven a tirar.
- Todo ello pesa en la decisión de rendirse (`raid.press`). Órdenes nuevas: «Gas y despejar», lanzar gas, espray y bola de goma.
- Red: `gas` con `k`: `m` máscara, `s` espray, `b` golpe de goma; el bote viaja como una granada más y cada máquina extiende su nube (`sim/humo.js`, LUZ.md).

## Puertas

Mantener F en una cerrada abre la rueda: cámara por debajo, abrir despacio, patada, ganzúa, ariete (brechero), cuña, carga C2 (9 la vuela) y desactivar la trampa si se
ha visto con la cámara. Las blindadas solo ceden con C2.

## De dónde salen las unidades

- SWAT (LAPD): cascos Team Wendy EXFIL negros ([Police Magazine](https://www.policemag.com)), HK416 y pistolas Staccato 2011, aprobadas en 2020
  ([LAPD](https://www.lapdonline.org)).
- GSG 9: MP7, HK416 y Glock 17 ([The Firearm Blog](https://www.thefirearmblog.com)).
- GEO: SIG P320 ([Ministerio del Interior](https://www.interior.gob.es)), G36 ([Defensa.com](https://www.defensa.com)).

Las personas, los sitios concretos y los casos son inventados.

## Mandar al equipo

Las órdenes son las de Ready or Not. El árbol (qué hay en cada número) se ha sacado de las teclas que pulsa Tacspeak, un programa de órdenes por voz para ese juego
(github.com/jwebmeister/tacspeak, grammar/_readyornot.py), y de la guía de Steam sobre la IA. Aquí solo sale lo que el equipo lleva de verdad: no hay gas, granadas de bolas,
bastones de luz ni armas de pimienta, así que esas órdenes no existen.

- `ui/ronmenu.js`: la lista. Cambia con lo que se señala (puerta cerrada, abierta o con trampa, vano, persona, suelo). Rueda: todos, rojo o azul. Mayús: en espera. T: a la señal.
- `sim/cmd.js`: lo que hace cada orden. `DoorOp` usa la entrada de `clear.js` con su propia preparación (lado, prueba del picaporte, método, aturdidora); `SearchOp` registra; `OneOp`
  es una cosa que hace uno y vuelve a lo suyo.
- Seguir al jefe (`Cmd.follow`): en fila por donde él ha pasado. Al parar, cada uno se queda detrás y a un lado, solo en habitaciones donde él ya ha estado, nunca en una puerta, y
  se aparta si va hacia él.
- U limpia la habitación señalada y el equipo vuelve solo.

## Sospechosos

Cada uno tiene su aguante (`will`). Al ver a la policía: se rinde, duda un momento, corre a otra habitación o pelea (`Raid.nerve`). Con el equipo encima, herido, solo o sin munición,
aguanta menos. Malherido, lo normal es que suelte el arma y se quede en el suelo (`Raid.drop`): rematarlo cuenta como disparo no autorizado. El equipo esposa por su cuenta a quien se rinde
o está en el suelo (`Raid.mates`), salvo con «Alto». Nadie entra ni sale por ventanas en este modo.

## De un piso a otro

Cámara, puntero y vista pasan a la otra copia a la vez, y lo último que se vio se deshace sobre lo nuevo (`xfade`, main.js).

## Rendirse, caer y esposar

- Rendirse lleva unos tres o cuatro segundos: duda con el arma ya baja, se agacha a dejarla en el suelo y se levanta con las manos en alto (`sim/yield.js`, `soon` y `ripen`). Hasta que la suelta sigue siendo un enemigo, y si deja de ver al equipo se lo piensa mejor. Quien finge no deja nada en el suelo: se la echa a la espalda.
- El sospechoso malherido se queda donde cae, aparta el arma con la mano libre al cabo de uno a tres segundos y no se venda ni atiende a los suyos.
- Esposar son dos animaciones a la vez: quien esposa (`cuff`) y el detenido (`presa`), que avanza con el mismo reloj. Después queda `preso`, con los grilletes a la vista; al malherido se le da la vuelta y se le esposa tendido.
- Escaleras: `floors.gap()` decide a quién se ve medio piso más arriba o más abajo, y vale igual para dibujar, disparar, gritar, aturdir y para lo que ve la IA.
- Granadas de los compañeros: antes de tirar se simula la trayectoria (`explosives.preview`), se busca desde dónde entra limpia por el hueco y, si no entra, no se tira. El equipo aparta la vista de las suyas (`brace9`).
- Dibujo de la escalera (`render/stairsView.js`): los peldaños están clavados en su sitio; solo se mueve lo vertical (contrahuellas, paredes del hueco, pasamanos). Se corta a media planta por encima de los ojos (`CUT`) y debajo aparece el tramo que haya. `floors.shown` decide qué tramo se ve en cada punto, y es la misma cuenta para dibujar, disparar, ver y para la IA.

## El equipo de IA

Solo acompaña a quien juega solo. Con amigos no hay (`teamOf`, sim/units.js), y con dos jugadores hay algún sospechoso menos. En la taquilla se cambia el puesto y el arma de cada
compañero, o los de todos a la vez con «Equipo sin letales». Se guarda en `opEquipo`.

## Pistas de las pruebas

Nunca se señala el sitio. Hay tres ayudas, cada una más cerca:

1. Con el edificio controlado, el objetivo dice en qué plantas queda algo (`raid.donde`).
2. Tras unos segundos dentro de una habitación donde queda alguna, un aviso lo dice y el mapa la marca con una lupa (`Pisadas`, ui/pisos.js).
3. A menos de 5 m y a la vista, la prueba da un destello cada dos segundos largos (hud.js).

## A quién se ve

`hidden()` (sim/game.js) es la lista de quienes solo se dibujan si se les ve: hostiles, vecinos y los civiles de la operación (`g.bys`). Quien falte en ella sale invisible, con la
sombra puesta. La sombra que delata a alguien tras una esquina (`tell`, render/views.js) solo cuenta la luz que le da de verdad y el trozo que no queda tras una pared.
