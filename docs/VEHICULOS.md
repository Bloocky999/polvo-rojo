# Vehículos

## Piezas

| Archivo | Qué hace |
|---|---|
| `sim/vehicleDefs.js` | cada vehículo como datos: medidas, masa, motor, marchas, puertas, plazas, accesos, paneles, piezas y armas |
| `sim/vehicle.js` | `Vehicle`: motor, cambio, agarre, dirección (ruedas u orugas), atasco, vuelco, estado de las piezas |
| `sim/vehicles.js` | `Vehicles`: choques, personas, balas y cargas huecas, plazas y puertas, fuego, IA, mandos y estado para la red |
| `audio/vehicleDsp.js`, `audio/vehicle.js` | síntesis continua en el hilo de audio, y golpes, puertas y roturas |
| `render/vehicleArt.js`, `render/vehicles.js` | pintura por capas y dibujo |

Ejes propios: x hacia delante, y a la derecha, z arriba. Un vehículo no ocupa celdas: consulta la rejilla alrededor de su
contorno. Solo cuando lleva más de un segundo parado se marca en la rejilla **de rutas**, para que la IA lo rodee.

## Conducción

Fuerza = lo que da el motor en esa marcha, con tope en el agarre de las ruedas motrices. El suelo (`SURF`) da agarre,
resistencia y cuánto se entierra una rueda que patina. El giro sale de la dirección y la distancia entre ejes, y no puede
pedir más fuerza lateral que el agarre: si la pide, derrapa. Las orugas giran por diferencia entre cadenas, también paradas.
Vuelca si la aceleración lateral supera media vía entre la altura del centro de masa, o si tropieza de costado.

## Blindaje

Cada panel tiene material, grosor (mm), inclinación y sitio; los de una puerta giran con ella y los de la torreta, con el arma.
Una bala gasta `resistencia × grosor / coseno × factor de calibre × desgaste del cartucho`, o rebota si llega muy de lado. Con lo
que le quede sigue: piezas, ocupantes y el panel del otro lado. Los impactos repetidos ablandan el panel. `RHA`, `PLATE`, `ALU` y
`BGLASS` son metal o cristal macizo; el resto de materiales describe volúmenes huecos de la rejilla.

## Ocupantes

Subir, bajar y cambiar de plaza son movimientos que se ven, por el acceso que toca (`access`: punto exterior, umbral y plazas
a las que da). Dentro de la cabina el arma propia va recogida contra el pecho y no se puede usar; en una caja abierta (`fire` en la
plaza) sí. Los disparos hechos desde un vehículo no alcanzan a los del mismo bando que van en él. Un acceso no vale si la puerta está atascada o no hay sitio para abrirla o para ponerse de pie fuera.

La forma de subir y bajar depende del acceso (`how()`: puerta, puerta blindada, portón, costado, compuerta o techo de un blindado) y de cómo va la
persona (`pace()`): bajo el fuego o con el vehículo ardiendo tarda un 28 % menos y sale encogida; malherida, un 35 % más, y baja de espaldas agarrada
al borde. El recorrido y los tiempos están en `trans()`; la postura, en `render/boarding.js`. Por el techo del BMP-1 la escotilla se abre para pasar y se cierra detrás.

## Añadir uno nuevo

Una entrada en `VEHICLES` y su pintura en `artOf`. `track_rig` es un bastidor de orugas solo para pruebas.

## Pruebas

`node tests/run.mjs vehiculos enlaceveh sonidoveh webveh coopveh`. Con `WAV=/carpeta`, `sonidoveh` guarda los sonidos en archivos.

## Maletero

`js/sim/cargo.js`; el tamaño está en `trunk` de cada definición: M998 10×14, camión 12×18, technical 10×9, M1025 10×8, M1114 8×6 casillas.
Es una caja más de `js/sim/loot.js` (`id` = `v` + número del vehículo, `kind: 'cargo'`), así que en red manda el anfitrión y se valida igual.
Se crea cuando alguien se acerca a 16 m, con un contenido propio de ese vehículo. En campaña se guarda en `rec.cargo`: lo que se deja, sigue ahí.
Se abre por detrás, parado y sin enemigos a bordo; a bordo llegan quienes van detrás. Si el vehículo arde, se pierde.
Un compañero con un cargador o menos se sirve solo si hay un vehículo propio con lo suyo a menos de 26 m (`trunkThink`).
La carga de las cajas abiertas se ve; en los modelos cerrados, solo con el portón levantado.

## Atropellos

El daño lo hace la velocidad con la que **viene el vehículo** hacia la persona (`Vehicles.people`). Correr contra uno parado solo te frena. Por
debajo de unos 9 km/h empuja; a 20 tira al suelo; a 30 rompe piernas; a 45 deja malherido; a 60 mata casi siempre. Quien está en el suelo
puede acabar bajo una rueda o una cadena (`crush`), y entonces cuenta el peso.

## BMP-1

Datos en `sim/vehicleDefs.js` (`bmp1`), torre en `sim/turret.js`, dibujo en `render/bmpArt.js`, conducta en combate en `war/mech.js`.

- **Coraza** (mm e inclinación): frontal 19/57°, glacis 7/80°, costados 16-18, puertas 16, torre 23/19/13. Un fusil no pasa; una .50 pasa el
  costado de cerca y no el frente; un AT4 o un RPG-7 pasan por cualquier lado.
- **Tripulación**: conductor, jefe y tirador, más ocho fusileros con su tronera. Desde esas plazas
  se mira y se dispara por la tronera (`port`): meter el cañón lleva 0,6 s, no gira más de 35 grados a cada lado y no caben lanzadores ni
  granadas de mano (`Vehicles.port`, `portAim`). Vale igual para la IA. El tronco sigue de cara a la pared: gira el arma, no él. Con la escotilla cerrada se ve por periscopios
  (`crewSees`): un sector, peor, y nada pegado al casco. Con la escotilla abierta se ve todo y se asoma medio cuerpo, que se puede herir. La
  IA abre en calma y cierra en cuanto hay tiros. Si cae el conductor o el tirador, a los cinco segundos otro ocupa su sitio.
- **Armas**: cañón 2A28 de 73 mm (PG-15V de carga hueca con cargador automático, 7,2 s; OG-15V de fragmentación a mano, 9,5 s) y PKT coaxial.
  Elevación de −4° a +33°, giro a 20°/s. El misil Malyutka está dibujado en su raíl, **pero no se dispara**: su alcance mínimo real, unos 500 m,
  es mayor que cualquier distancia de combate del juego.
- **Averías**: cañón, coaxial, visor, motor de giro (queda la manivela), cargador (queda cargar a mano, 14 s), óptica del jefe, cadenas,
  transmisión, radiador, batería, depósito central y dos depósitos en las puertas. Un extintor automático de un solo uso. Si un chorro
  toca la munición, a veces revienta y la torre salta.
- **Humo**: gasóleo en el escape, siete segundos de cortina, con el motor en marcha.
- **Teclas**: V cambia de arma, J de proyectil, C abre o cierra tu escotilla, G echa humo (conductor).

## Faros

Un haz por faro que llega a 90 m (`BEAM`): en el sombreador es una luz de potencia negativa, que apenas pierde con la distancia. De noche alumbran de
verdad (`Vehicles.beam`): a quien pillan delante se le ve antes, y quien va con ellos puestos también se delata.

## Mandar a uno solo a una ametralladora

En el menú de órdenes (º, o clic en el mapa) sale «Que uno use…» con el arma fija o la de vehículo señalada y con las dos libres más cercanas, a menos de 90 m. Va el más cercano de los que reciben la orden, o el que se elija arriba; los demás siguen con lo suyo. Orden `gun`, con `v` = id del arma (`g.emp(id)`; las de vehículo son 50000 + id × 4 + k).

- Se queda en el arma hasta recibir otra orden. «Mantened» no le saca de un trípode.
- En un trípode, si un enemigo se le acerca a menos de 22 m por donde el arma no gira, la suelta, se defiende con la suya y vuelve a los 9 s.
- Si el arma se pierde o la ocupa otro, lo dice y vuelve a seguir al jefe.

## Cohetes contra vehículos (`Vehicles.gut`)

Un cohete de carga hueca (PG-7V, AT4, PG-15V) en un vehículo sin coraza revienta dentro: hiere o mata a quien esté cerca de donde da, rompe
motor y mandos y suele dejarlo inservible. En pruebas, un impacto deja fuera de combate más del 80 % de los Humvee y las camionetas. El camión
aguanta algo mejor por tamaño. En el BMP-1, si perfora, las esquirlas alcanzan a todo el compartimento y la munición salta en la mitad de los
casos. La granada de 40 mm también hiere a los de dentro, pero no destruye el vehículo de un tiro.

Las calles de los barrios y los caminos son de tierra apisonada (`GM.DIRT` con la variante `TRACK` + ángulo, en `materials.js`): agarran menos
que el asfalto y más que la tierra suelta. En Karzhán solo la carretera principal conserva asfalto, viejo y comido por el polvo.

## Llevarse por delante un trípode (`js/sim/knock.js`)
Ametralladoras en trípode y morteros son cuerpos rígidos con su peso y tres apoyos. El choque se resuelve en el apoyo que toca la chapa: de lleno salen despedidos, de refilón giran. Por encima de cierta velocidad vuelcan y hay que enderezarlos (F); un vehículo de más de 6 t los deja inservibles al pasar por encima. Manda el anfitrión (`knock`, `kreq`). La IA los rodea si puede.

## Salir de sitios estrechos
Antes de arrancar, `narrow()` comprueba si la ruta pasa en los primeros 40 m por donde el vehículo no cabe. Si es así, `detour()` busca la salida buena en una rejilla de 1 m.
