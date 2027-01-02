# Luz de noche

- Luna: `BAKE_FS` con `uSoft` (disco ancho, 14 muestras): sombras de borde difuso. Intensidades en `world/env.js`.
- Farolas (`render/lamps.js`, `LAMP_FS`): su luz se hornea en `rtLamp` con el terreno, mirando la altura de muros, coches y tejados, así que hacen sombra y en
  cada fotograma solo se lee. Se rehace sola cuando cambia algo (`bakeRegion`). No ocupan sitio en la lista de 16 luces que se mueven.
- Personas: bajo una farola hacen sombra (canal verde de `rtShd`, dos farolas como mucho). Ante linternas y faros tapan la luz (`uMen` en `POLAR_FS`).
- Las sombras que se mueven se desenfocan de noche (`shBlur`).
- Con visor, la farola se atenúa para que no lo queme todo.

## Sombras que delatan

La sombra de un enemigo al que aún no se ve se dibuja si la punta cae en suelo a la vista (`ActorView.tell`): del sol de día y de las farolas de noche. El compositor la recorta con la misma máscara de visión, así que solo aparece el trozo que asoma por la esquina. El haz de una linterna enemiga también se ve antes que quien la lleva.

## Sombra de cada personaje

`js/render/shade.js`. El cuerpo se describe con volúmenes 3D y cada uno se proyecta con el sol. En las personas: casco, auriculares y visor, pañuelo o gorro, chaleco, mochila, tubos, antena, las dos piernas en su punto de la zancada y el arma pieza a pieza. En el perro (`pose()` en `dogArt.js`): patas con codo, cola, orejas y hocico de su raza, alforjas y lo que lleve en la boca. El contorno se saca por dirección de apoyo (18 direcciones), sin ordenar puntos. La capa de sombras va a la resolución de la pantalla aunque baje la del resto.

## Pisadas

`js/render/prints.js`. Suela o pata como relieve, iluminado con el sol del momento, sobre arena, tierra y, apenas, hierba. Se marcan algo más cuanto más pesa quien pisa. Duran unos 9 minutos (mucho menos con tormenta de arena) y se guardan 2.200. Las de un miliciano que no se ve no aparecen hasta que ese suelo queda a la vista.

Sobre algo a la altura h (murete, cajón, roca) solo cae lo que sobresale: `shOn` lee la sombra del suelo desplazada `uSd × h` y descarta lo que no llegue a h, que va en el canal verde de `rtShd` de día (`TALL`). De noche ese canal es de las farolas y encima de los obstáculos no se dibuja sombra de personas.

## Humo en volumen

`sim/humo.js` reparte el humo, el gas CS y el polvo de las explosiones en celdas de medio metro, quince veces por segundo:

- Donde hay mucho empuja y donde hay poco se para. Cada cuánto llena lo dice su masa, en metros cuadrados: en un cuarto cerrado se espesa y por una puerta abierta se sale.
- Lo paran paredes, puertas y cristales. Pasa por encima de los muebles. Fuera lo lleva el viento, rodeando las casas.
- Lo arrastra quien corre y los vehículos (`drag`), una bala abre un hilo (`shot`) y una explosión un hueco (`blast`).
- La vista a través del humo (`fires.hides`) suma lo que hay de verdad en la línea, así que por un hueco se ve, y la IA también. El gas y el polvo no tapan la vista.
- Cada máquina calcula el suyo. Por la red solo viaja dónde cae.

`render/humoView.js` lo sube a la gráfica y `VOL_FS` lo dibuja por capas, de arriba abajo, con sombra propia, a media resolución. Número de capas: 2, 3, 5 o 7 según la calidad.
La luz la pone la composición (`COMP_FS`): sol con las sombras de los edificios, cielo, farolas y lámparas, y linternas, faros y fogonazos (`volLights`). Lo que está a
menos de dos metros del jugador se distingue siempre.
