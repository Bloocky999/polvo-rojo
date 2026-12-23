# Karzhán y la Reconquista

Región fija e inventada de 12,8 × 12,8 km, con su propio modo de juego. Mapa, nombres y reglas son de Polvo Rojo.

| Archivo | Qué hace |
|---|---|
| `world/karzhanData.js` | sectores, plantas de las poblaciones, vías, ríos y relieve (256 × 256 alturas). Lo genera `bake.py`; no se toca a mano |
| `world/karzhan.js` | `Karzhan`: un `Territory` que lee esos datos. Altura, pendiente, roca, huertas y posiciones de la milicia |
| `war/lib.js` | `Lib`: la campaña. Solo piensa en el anfitrión |
| `ui/libui.js` | el panel de mando (P) |

## Terreno

`height()` es una superficie cúbica sobre las alturas; `rock()` da los metros de roca en un punto: franjas que siguen las curvas de nivel donde la
pendiente pasa de 0,2, con pasos entre ellas. No hay roca junto a vías, poblaciones, posiciones ni huertas (`clear()`). La roca es sólida: tapa,
para balas y no se cruza. El río se vadea a pie, más despacio; los puentes llevan pretil.

## Reconquista

- **Sector**: se toma cuando no queda por registrar ninguna parte, quedan como mucho un 14 % de los suyos y alguien aguanta 18 s dentro.
- **Refuerzos**: un sector atacado los pide si hay una torre enemiga a menos de 5,2 km; tardan 55 s más 1 s por cada 30 m. Vienen por carretera desde fuera de la vista.
- **Alerta** (0 a 100): sube al tomar sectores y baja sola. Decide cuántos refuerzos llegan y si la milicia ataca. Los ataques avisan; sin nadie, se resuelven con la guarnición.
- **Material**: suministros, munición y combustible. Las fábricas llenan una caja cada 4 min; hay que llevarlas en vehículo a una base.
- **Bases**: hasta seis, a más de 520 m del enemigo y 900 m de otra. Los caídos vuelven en la más cercana.
- **Población**: matar civiles la pone en contra; liberar y repartir ayuda, a favor. A favor da inteligencia; en contra, más alerta.
- **Encargos**: alijo, jefe, reconocimiento y convoy. Cuestan inteligencia.
- **Guardado**: una partida, del anfitrión, cada minuto y tras cada cosa importante.

Pruebas: `node tests/run.mjs karzhan`
