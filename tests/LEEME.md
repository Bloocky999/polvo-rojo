# Pruebas

```
npm install                # una vez: playwright, servidor de señalización, retransmisor y pixi.js locales
npx playwright install chromium
npm test                   # todo
npm run test:sim           # sin navegador
npm run test:web           # en solitario, Chromium
npm run test:coop          # dos y tres navegadores
npm run perf               # tiempos de la simulación (no comprueba nada)
```

Sale con código 1 si algo falla. Un solo archivo: `node tests/run.mjs ia`.

| Archivo | Qué comprueba |
|---|---|
| mundo | mapas idénticos a la referencia, reglas del generador, visión, rutas |
| balistica | penetración idéntica a la referencia, letalidad a varias distancias |
| medicina, botin, ia, sonido, red | cada sistema sin navegador |
| determinismo | misma semilla y mismas órdenes, mismo resultado; la simulación no toca el dibujo |
| territorio | trozos: generación, fronteras, balística, visión, sonido y rutas iguales que en una pieza, persistencia, fugas |
| enlace | cooperativo completo sin navegador: tres jugadores en zonas separadas, con retardo y pérdidas |
| webterr, coopterr | lo mismo con dibujo y con red de verdad |
| medir (suelto) | memoria y tiempos con ventanas de 3 × 3 y 5 × 5 |
| vehiculos | conducción, suelos, choques, piezas, blindaje, plazas, trozos, anomalías, IA, rendimiento |
| enlaceveh, coopveh | vehículos en red, simulada y de verdad |
| sonidoveh, webveh | síntesis del motor medida; mandos, dibujo y sonido en el navegador |
| guerra | el modelo sin personajes: órdenes, información, convoyes, refuerzos, control, guardado y coste con muchas unidades |
| frente | unidades convertidas en personajes y vehículos: patrullas, convoyes, emboscadas, bloqueos, instalaciones y operaciones |
| enlaceguerra | la guerra con dos invitados separados, sin navegador |
| campana | campaña: semillas, guardado y copias dañadas, consecuencias, logística, bajas, información y cuarenta días seguidos |
| webguerra, webcampana | planificar y jugar una operación; crear, guardar, cerrar, volver y cortar una campaña, en el navegador |
| coopguerra, coopcampana | lo mismo con dos navegadores: separados, con desconexión y volviendo a entrar |
| web | arranque, texturas de la GPU, recorte de sprites, hilo del sonido |
| coop, coop3 | red real entre navegadores |

`referencia.json` se grabó con el código anterior a la fase 0. Si un cambio altera a propósito los mapas o la balística, hay
que volver a grabarla, y decirlo.

`headless.mjs` monta una partida entera en Node; `navegador.mjs` maneja las páginas.

`diagnostico/` son guiones de mirar, no de aprobar: imprimen medidas o guardan capturas en `/tmp`. Necesitan el juego en
`http://localhost:8765` (`python3 -m http.server 8765`), y los de red además `npx peerjs --port 9000`. Se lanzan desde su
carpeta: `node t_dbg.js ./d_door.js` (en solitario) o `node t_mp.js ./dmp2.js` (dos jugadores).
