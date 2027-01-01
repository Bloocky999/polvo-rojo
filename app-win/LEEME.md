# App de Windows

Ventana en Rust (WebView2) con los archivos del juego en el disco y actualizaciones firmadas al abrir.

- `src/main.rs`: la ventana. `src/nucleo.rs`: versiones, firma y descargas. `src/puente.js`: lo que la app le da al juego. `src/arranque.html`: la espera mientras se actualiza.
- `juego.mjs`: prepara la carpeta `app/` del repositorio (lista firmada `version.json` y cada archivo con su huella por nombre). Se ejecuta en cada subida del juego.
- La clave privada de la firma no está en el repositorio. Sin ella no se pueden mandar actualizaciones a las apps ya instaladas.
- Para cambiar el programa: sube `PROGRAMA` en `src/nucleo.rs`. GitHub compila, prueba y deja el instalador; después el `.exe` nuevo se añade a la lista con `juego.mjs`.
- Pruebas: `tests/actualizar.rs` (núcleo) y `prueba/prueba.mjs` (la app instalada, en Windows).
