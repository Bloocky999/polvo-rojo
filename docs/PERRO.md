# El perro

Rol jugable sin armas, pensado para quien quiere jugar en la misma partida sin disparar. Se elige en Equipo, Perro (raza, color del arnés y nombre). Zeus puede poner uno en cualquier momento (Unidades, Aliados, Perro) y llevarlo.

- `js/sim/dog.js`: `Dog` (personaje), `DogCtl` (lo lleva un jugador), `DogAI` (va solo), `K9` (reglas del anfitrión).
- `js/render/dogArt.js`: pelaje y posturas. `js/render/dogRig.js`: el muñeco en la partida, a bordo y en los retratos.
- `js/ui/scent.js`: el olfato, solo en la pantalla de quien lo lleva. `js/ui/dogKit.js`: el menú.

**Olfato.** Cada fuente suelta una estela a favor del viento, de 14 a 62 m según lo fuerte que sople; el perro la nota si pasa a menos de 27 m de ella. Ámbar, milicia; violeta, explosivos (y el cable); rojo, sangre. Los pasos de la milicia quedan 55 s. Con tormenta de arena baja hasta un 93 %.

**Morder.** Sujeta 4,2 s: el miliciano no dispara, pierde moral y es más fácil que se rinda. Un compañero puede reducirlo (F) mientras tanto.

**Bombas.** Ni las ve ni las hace saltar. Si ladra a menos de 5 m quedan señaladas para todos.

**Malherido.** No muere. Se le cura con F o con el menú médico; si nadie va, a los 70 s vuelve junto al equipo.

**Solo.** Sigue al jugador más cercano, se planta y ladra ante las bombas, y se tira a por milicianos a menos de 15 m. Si Zeus lo manda a un sitio se queda allí hasta que lo acaricien o lo lleven.

**Alforjas** (`js/sim/saddle.js`). Una caja como la de un maletero que va con el perro: cargadores STANAG, una cinta, granadas de 40 mm, vendas y torniquetes (los perros pequeños llevan menos). Quien va corto las coge manteniendo F a su lado; desde el inventario se ve todo y se puede guardar. A un compañero de la IA le basta con tener al perro al lado y quieto. El perro que va solo busca a quien le queda un cargador o menos a 38 m y se la lleva. Se rellenan junto a la radio de una base o detrás de un vehículo propio. El peso le quita hasta un 12 % de carrera.

**Rastro del rehén** (`js/sim/trail.js`). El equipo lleva una prenda. El jugador que hace de perro la huele con F junto a un compañero; al que va solo se la da a oler cualquiera (F). El anfitrión traza por dónde lo trajeron, de la calle a la puerta, con un rodeo y cortes de 4 a 7 m, y lo manda a los demás. Se ve al olfatear, en verde azulado, y corre hacia donde se lo llevaron. El que va solo va delante y espera si el equipo se queda a más de 15 m. Al pararse un momento ante la puerta, la casa queda señalada y las otras, descartadas.
