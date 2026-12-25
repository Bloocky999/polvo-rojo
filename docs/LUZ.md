# Luz de noche

- Luna: `BAKE_FS` con `uSoft` (disco ancho, 14 muestras): sombras de borde difuso. Intensidades en `world/env.js`.
- Farolas (`render/lamps.js`, `LAMP_FS`): su luz se hornea en `rtLamp` con el terreno, mirando la altura de muros, coches y tejados, así que hacen sombra y en
  cada fotograma solo se lee. Se rehace sola cuando cambia algo (`bakeRegion`). No ocupan sitio en la lista de 16 luces que se mueven.
- Personas: bajo una farola hacen sombra (canal verde de `rtShd`, dos farolas como mucho). Ante linternas y faros tapan la luz (`uMen` en `POLAR_FS`).
- Las sombras que se mueven se desenfocan de noche (`shBlur`).
- Con visor, la farola se atenúa para que no lo queme todo.
