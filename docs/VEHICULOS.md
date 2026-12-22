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
