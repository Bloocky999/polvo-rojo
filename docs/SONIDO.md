# Sonido, salas y oído

## Reverberación orgánica (`js/audio/room.js`, `js/world/room.js`)

`survey(W, x, y)` mide el sitio con 24 rayos a la altura del oído: distancia a cada pared, material, techo, muebles y huecos (una puerta o una ventana abiertas cuentan como salida). De ahí salen superficie, volumen y lo que tarda en apagarse el sonido en tres bandas (fórmula de Eyring con coeficientes de absorción de tablas). Se guarda por metro cuadrado y `airVersion`.

- **Salas.** `irKernel` calcula en un hilo aparte la respuesta de cada sitio: el rebote de cada pared medida, el vaivén entre dos enfrentadas, las resonancias de los cuartos pequeños y una cola cada vez más densa. Hay seis convolvers y se reutiliza la sala más parecida (`unlike`). Un ruido suena a la vez en la sala donde nace (sale por la puerta, con su lado y su filtro) y en la del que escucha.
- **Primeros rebotes** (`early`): disparos ajenos y explosiones, hasta cuatro paredes, cada una con su retraso y su lado.
- **Eco lejano** (`horizon`, `distant`): fachadas entre 20 y 170 m y, en Karzhán, laderas hasta 1 km. Lo difumina `ir_far`, la cola grabada de un disparo real en el campo.
- **Golpe de presión** (`thump`): graves de explosiones y calibres grandes, por los huecos y a través de los muros. Es un disparo de SKS grabado de cerca, sin agudos y estirado.

Las salas son calculadas, no grabadas: no hay grabaciones libres de estos cuartos. Grabados son el eco lejano y el golpe de presión.

Opciones > Sonido > Reverberación elige entre «Orgánica» y «Por salas» (la anterior, seis respuestas fijas) también en plena partida (`vol.org`). `node tests/run.mjs reverb` las compara; con `VER=1` imprime los niveles.

## De dónde viene cada sonido (`js/audio/space.js`)

`prop()` devuelve, además de volumen y filtro, hacia dónde queda el sonido en metros (`dx`, `dy`, y `up` si está en alto). Con eso hay dos maneras de colocarlo, `vol.hr` en Opciones > Sonido > «Auriculares: sonido 3D», que se cambian en plena partida:

- **Normal:** `StereoPanner`, de un oído a otro. No distingue delante de detrás.
- **3D:** `PannerNode` HRTF. Arriba en la pantalla es delante; abajo, detrás. Lo que suena detrás pierde hasta 8 dB de agudos y un poco de volumen, y lo de delante se aclara, porque con la HRTF genérica del navegador mucha gente confunde los dos. A menos de unos 2 m el sonido se va metiendo en el centro: los propios pasos, el arma y la radio no salen de la cabeza.

Los sonidos sueltos comparten un anillo de 24 direcciones por destino (`Space.put`), así que el coste no crece con el número de voces. Los bucles llevan su sitio propio (`Spot`), que cambia de una manera a otra sin cortarse. La prueba de Ajustes está en `js/ui/earTest.js`.

## Mezcla (`js/audio/mixer.js`)

En los tiroteos grandes el sonido se rompía sobre todo por exceso de voces: el hilo de audio no llegaba a tiempo. El limitador del navegador, además, rozaba el máximo y deformaba los graves un 1 %.

- **Voces (`Voices`).** Como mucho 48 sonidos sueltos a la vez y 4 colas del mismo arma desde el mismo sitio. Si no cabe otro, se apaga en 30 ms el que menos se oye en ese momento (nivel por lo que se ha gastado de la cola); si el nuevo es el más flojo, no suena. Las frases habladas pesan el triple y no se gastan. Con 12 armas y explosiones se pasaba de 384 voces a la vez.
- **Limitador (`limiter`).** En el hilo de audio: ve venir el pico 5 ms antes, baja en línea recta y suelta en 240 ms. Techo en 0,93. Sin AudioWorklet queda el compresor del navegador con tiempos lentos.

`node tests/run.mjs mezcla` lo comprueba.

## Oído de la milicia (`AI.hear`)

- `leak(W, x, y)` recorre el aire desde el ruido hasta 20 m. Si la pared lo tapa pero hay un hueco, se oye por él y parece venir de ahí: `stim` y `know` apuntan a la puerta.
- `deafDose` y `deafen`: un disparo bajo techo ensordece según calibre, volumen del cuarto, distancia y supresor. Sordo, un miliciano no oye pasos, puertas ni voces; se recupera en medio minuto como mucho. Al jugador le pasa lo mismo en `AudioEngine.deafBy`.
- `loadNoise`: el peso multiplica el ruido de las pisadas entre 0,85 y 1,75 (16 kg = 1); con carga se oye además el correaje.

## Puertas y persianas

Grabaciones CC0 montadas en `tools/sonidos/hacer.py`: `*_open` y `*_close` duran lo que gira la hoja y `latch`, `mlatch`, `gate_end` y `shutter_end` suenan al llegar. `kick` es para madera y `mkick` para chapa.

## Explosiones, metralla y balas que pasan (`js/audio/boom.js`)

- Muestras en `boomBank.js`, montadas por `tools/sonidos/explosiones.py`. No hay grabaciones de explosivos: se parte de disparos reales de escopeta (0,0022 kg de pólvora) y se estiran con la raíz cúbica de la carga (Hopkinson-Cranz), con la onda de Friedlander, la bola de fuego y la caída de tierra encima.
- Van por su propia vía (`engine.blast`), sin el compresor general, con un tope suave. Mientras suenan, `yieldTo` baja el resto hasta 13 dB y lo deja volver. Referencia: un cohete a 25 m queda unos 7 dB por encima de un tiro de M4 a 10 m, y dura más. El lanzamiento del AT4 y del RPG usa la misma vía.
- **M240B, PKM, M2 y DShKM** (mismo generador): cada una sale de su cartucho, grabado junto al tirador. La M240B y el Mk 14, de .30-06; la PKM y el SVD, de un Mosin en 7,62×54R; las del 12,7, de esas mismas tomas estiradas 1,6 veces, que es lo que da la raíz cúbica de cinco veces más pólvora. Tienen toma de cerca, a media distancia y de lejos (`gun_`, `gunm_`, `gund_`) y maquinaria aparte (`mech_`). `SAME` y `REALK`, en `engine.js`, dicen quién comparte estampido y cuánto se compensa.
- **M249** (mismo generador): tomas reales de un AR-15 de la Free Firearm Sound Library, estiradas y con cuerpo de un .30-06, y aparte la maquinaria: cerrojo del AR-15 y eslabones de metal que caen (`mech_m249`). Con supresor comparte la toma del M4, más grave, y conserva la maquinaria.
- Tipos: 40 mm, granada de mano, carga hueca, mortero y alto explosivo, mina y demolición, combustible, blindado que revienta, aturdidora y rayo. Cada uno tiene toma de cerca, toma de lejos, golpe grave y cascotes según el suelo.
- La metralla pasa y pega antes que el estampido: vuela a entre 550 y 1000 m/s. `shard` limita a 9 golpes por cuarto de segundo y a 28 m.
- Chasquidos: ondas en N reales, sacadas de tomas hechas lejos y por delante del tirador (5,56, 7,62×39 y .30-06). 5,45, 12,7, 9 mm y 12/70 salen de estirar esas. El volumen baja con la distancia elevada a 3/4 y el tono con la raíz quinta. El sonido sale del punto de la trayectoria que toca según la velocidad (cono de Mach).
- `ring(a, wait)`: el oído se cierra 0,22 s después del estampido, para que se oiga entero.

## Recargas, casquillos y anillo de la torreta (`js/audio/handBank.js`)

- Lo monta `tools/sonidos/recargas.py` con manejo real de armas. Cada gesto (`rl_<arma>_<gesto>`) tiene de dos a cuatro tomas; cuándo suena cada uno está en `js/sim/reloadCues.js`. Se igualan por lo que suena, no por el pico, y vienen 8 dB por debajo (`HAND_G`).
- Casquillos: los golpes son de una vaina de 5,56 mm real. Sus tres notas (9,6, 12,8 y 14,9 kHz) se llevan a cada calibre por tamaño: 0,8 veces en 7,62×51 y 0,48 en 12,7. Las de acero lacado (5,45, 7,62×39, 7,62×54R y 12,7×108) apenas cantan. El cartucho de escopeta suena a plástico y la vaina de 40 mm a aluminio.
- Suelo: duro, madera, grava, tierra o arena, y chapa si cae sobre un vehículo. El volumen sale de la velocidad del golpe. Cada rebote cambia de altura y de dirección (`Casings.fly`) y, al parar, la vaina repiquetea (`cas_*_f`) y a veces rueda.
- `ring_turn`: trinquete y bisagra al girar el anillo de la M2 del Humvee.

## Gatillo en vacío
`dry_<arma>` y `dry_<arma>_2` (handBank.js), de tomas de disparar sin cartucho de la Free Firearm Sound Library (CC0): AR-15 para el M4, Walther PPQ para la Glock, AK-47 para el AKM, el AK-74 y el RPK, SKS para el SVD, 1911 para la Mk 14, escopetas para la M1014 y el M203, Carl Gustav M45 y PPSh para las de cinta (más lentas cuanto más grande es el arma), Mosin para el RPG. La primera es el martillo o el cerrojo que cae; la segunda, el gatillo suelto. Las que se quedan abiertas al acabar solo hacen la segunda, y suenan al engancharse (`lock_<arma>`). Un clic por cada vez que se aprieta.

## Que no se corte

La mezcla va en un hilo propio del navegador. Se corta si ese hilo no llega a tiempo, así que lleva preparados 50 ms (antes 25). `AudioEngine.watch()` mira cada
segundo si ha habido cortes (`playbackStats`): si los hay, baja las voces (48 → 38 → 28 → 22) y los primeros rebotes, y la partida siguiente empieza con 20 ms más de
margen, hasta 100 (`uc2.snd`). Con el juego ahogado (`g.load`) también se aligera. Hay cuatro salas de reverberación a la vez (cada una cuesta cerca de un 3 % de un núcleo).

## Disparos y explosiones según la distancia (`far.js`)

- **Filtro**: absorción del aire de ISO 9613-1 (24 °C, 30 % de humedad). Corte de 3 dB: 7,2 kHz a 25 m, 3,4 kHz a 100, 1,7 kHz a 300 y 0,6 kHz a 900.
- **Volumen** (`fall`): forma medida en un SA80 (Applied Acoustics 109, 2016: 144 dB a 8 m, 128 a 32, 119 a 100, 100 a 300), comprimida para que quepa en un altavoz.
- **Tomas** (`mix`): la de cerca manda hasta unos 300 m y las de lejos entran por debajo, igualadas de volumen (`even`). Antes la de cerca desaparecía a los 100 m y la
  sustituía otra apagada: por eso sonaba distante a media distancia, y a 300 m más fuerte que a 200.
- **Explosiones**: misma ley con más alcance según la carga. Llevan realce por encima de 650 Hz (`shelf`): eran casi todo graves de menos de 120 Hz, que muchos cascos y
  altavoces no dan. Apartan el resto del sonido hasta 17 dB.
- `tests/distancia.mjs` graba la salida real del motor a diez distancias y mide sonoridad y espectro.

## Gas y máscara

`audio/gasBank.js`, hecho con `tools/sonidos/gas.py`. Son grabaciones CC0: once toses de freesound.org tomadas de ESC-50 (solo los clips con licencia CC0), el siseo y el espray de «100 CC0 SFX 2» de rubberduck, y una respiración de movethemoon filtrada como dentro de una máscara.
- `aire_fn303`: disparo del FN 303. Golpes de aire comprimido de las mismas tomas del siseo (100 CC0 SFX 2), cortados en seco, con el chasquido metálico de la válvula. No usa estampido ni chasquido de bala.
- En las operaciones no hay ambiente de guerra (combates, explosiones y helicóptero lejanos). Quedan el viento, los grillos, los pájaros y algún perro.
