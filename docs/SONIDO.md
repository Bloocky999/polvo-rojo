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

Los sonidos sueltos comparten un anillo de 36 direcciones por destino (`Space.put`), así que el coste no crece con el número de voces. Los bucles llevan su sitio propio (`Spot`), que cambia de una manera a otra sin cortarse. La prueba de Ajustes está en `js/ui/earTest.js`.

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
