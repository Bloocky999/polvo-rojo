# Soldados, milicia y vecinos

## Época

Ejército de EE. UU. en Afganistán, 2010-2014: es donde encajan el M4A1 con PEQ, el Mk 14 EBR, la M240B, el visor de dos tubos y el Humvee blindado. Todo va en OCP (uniforme, funda del casco, portaplacas y mochilas). Bajo el chaleco se lleva la camisa de combate, de torso liso y mangas estampadas.

## Cómo se dibujan

- `js/render/mold.js`: taller de relieves. Se amontonan cápsulas, bultos, placas y cintas con su altura y su material, y `bake` calcula pendientes, huecos y cantos con luz cenital. `CLOTH` tiene las telas: `ocp`, `m81`, `klmk`, `flora`, `dcu`, `ddpm`, `ttsko` y los pañuelos. `SAT` y `LUM` bajan los tonos porque el revelado de la partida aclara y satura.
- `js/render/skins.js`: las piezas (`torso`, `head`, `armUp`, `armLo`, `hand`, `thigh`, `shin`, `boot`, `hips`, `skirt`, `nvg`, `load`, y para el suelo `lie`, `face` y `nape`). `DEP` dice de qué campos depende cada una: dos que coinciden comparten textura. `warm` las dibuja en los ratos muertos del menú.
- `js/render/rig.js` las coloca. `Parts.seg` estira una pieza de una articulación a otra.
- Caídos: boca arriba se ven el pecho y la cara; muertos boca abajo, la espalda y la nuca; reptando, la coronilla.

## Qué lleva cada uno (`js/sim/kit.js`)

- `makeKit('operator', semilla, rol)`: cuatro cascos (velcro, gafas, baliza o arpillera), cinco tonos de piel y equipo por rol.
- `dress`: la milicia mezcla camisa larga y chaleco de la zona, excedentes de otros ejércitos y ropa de calle, con pechera china, portacargadores, canana o chaleco. Hay 48 aspectos. Usa un sorteo propio para no mover el de la simulación, que solo mira si lleva casco.

## Curar y pasar munición
- `sim/care.js`: qué se hace, cuánto dura, cuándo suena (grabaciones de telas, bolsas y cierres) y quién se queda con cada herido. `render/care.js`: cómo se ve.
- Cada material tiene su película para uno mismo y para otro, y cambia según la zona: venda, torniquete, gasa hemostática, IFAK, férula, analgésicos, plasma, cirugía, estabilizar sin material y ayudar a levantarse. Las manos trabajan en el sitio real del cuerpo del otro (`Rig.wound`).
- Al que curan se le nota: ofrece el brazo o la pierna, se encoge cuando duele y tiende la mano para levantarse.
- Munición: en mano (cargadores, caja de cinta, cartuchos, 40 mm o cohete, según el arma de quien la recibe) o lanzada, si son cargadores, hay entre 1,7 y 5,5 m, línea libre y el otro está quieto. Quien la recibe la coge y se la guarda.
- Un herido lo atiende uno solo: `claim`, `wins` y `mine`. Manda quien ya está curando, luego el médico y luego el que está claramente más cerca. Quien deja de ir 3,5 s, porque le disparan, lo suelta.

## Cómo caen (`js/render/reflex.js`)
Quien muere no se queda sin huesos de golpe ni reproduce una animación: durante un rato conserva reflejos, como los muñecos con músculos de Euphoria. Son fuerzas sobre los quince puntos del cuerpo (`Ragdoll`, en `rig.js`).
- **Equilibrio**: péndulo invertido con punto de captura. Si el sitio donde habría que pisar para frenarse queda fuera de los pies, da un paso con el que va rezagado. Aguanta mientras tenga fuerza en las piernas y pasos por dar.
- **Brazos**: a la herida, a bracear, a la pared si la tiene al lado o por delante al caer. El arma sigue en la mano hasta que se le escapa.
- **Según dónde le den**: la cabeza lo apaga en el acto (uno de cada cinco cae rígido); el vientre lo encoge; un brazo lo hace girar; una pierna le falla a ese lado; una explosión lo lanza.
- **En el suelo**: se retuerce cada vez con menos fuerza y se para. Quieto del todo, deja de calcularse.
Posturas: brazos y piernas siguen siempre una postura anatómica (`LAY`, ángulos respecto al costado; vale en espejo). Al vencerse se elige la más cercana a la que lleva (`choose`) y los miembros van hacia ella como caen por su peso (`ease9`); lo que se mueven lo paga el tronco al revés (`react`), así que nadie gira solo en el suelo. Malherido, se retuerce alrededor de esa misma postura. Quien muere a media caída sigue desde donde iba. Ningún punto pasa de 8 m/s.

Caras de frente: `js/render/faces.js`. Volumen suave de cabeza (`Mold.shell`) y rasgos pintados encima (`ink`, `wash`, `fill`), con proporciones por tercios. El borde del ACH va a un centímetro largo de las cejas.

Es solo dibujo: cada máquina ve su propia caída y el botín está donde murió.

## Heridos (`js/sim/shaken.js`)
`ai.sk` mide lo tocado que está un miliciano. Sube con cada impacto y baja despacio. Por encima de 0,55 deja de pelear unos segundos: se tapa por donde no le vean, se venda y, como mucho, dispara a ciegas. Entre coberturas, cruzar un claro a la vista pesa mucho más que antes.
