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
