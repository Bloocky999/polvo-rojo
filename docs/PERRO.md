# El perro

Rol jugable sin armas, pensado para quien quiere jugar en la misma partida sin disparar. Se elige en Equipo, Perro (raza, color del arnés y nombre). Zeus puede poner uno en cualquier momento (Unidades, Aliados, Perro) y llevarlo.

- `js/sim/dog.js`: `Dog` (personaje), `DogCtl` (lo lleva un jugador), `DogAI` (va solo), `K9` (reglas del anfitrión).
- `js/render/dogArt.js`: pelaje y posturas. `js/render/dogRig.js`: el muñeco en la partida, a bordo y en los retratos.
- `js/ui/scent.js`: el olfato, solo en la pantalla de quien lo lleva. `js/ui/dogKit.js`: el menú. `js/ui/dogBody.js`: su silueta en el estado físico y en el menú médico, una sola para todas las razas y con las mismas piezas planas que la de persona.

**Olfato.** Cada fuente suelta un hilo fino a favor del viento, de 14 a 62 m según lo fuerte que sople; el perro lo nota si pasa a menos de 27 m. Ámbar, milicia; violeta, explosivos (y el cable); rojo, sangre. Quienes están juntos sueltan un solo hilo. En el suelo se ven huellas: las de la milicia duran 55 s. Con tormenta de arena baja hasta un 93 %.

**Oído** (`K9.ear`, `AudioEngine.keen`). Siempre activo. Le llegan más fuertes y claros los sonidos flojos y lejanos, y nota pasos, voces, puertas y cristales de la milicia a más del doble de distancia que una persona, también tras un muro, y los motores casi al doble. Un arco corto junto a él señala de dónde vienen. El que va solo se para, mira hacia allí y gruñe bajo.

**Distraer** (`js/sim/decoy.js`). Mientras no lleve al equipo al lado, la milicia lo toma por un perro del pueblo: ni le dispara ni sospecha de sus pasos. Si pasa corriendo, lo siguen con la mirada; si ladra dos veces o más, el que esté más cerca va a echarlo y tarda hasta 25 s en volver. Después no hace caso en un buen rato. Deja de colar 100 s si muerde, si lo ven con el equipo a menos de 7 m o si se le ve el arnés (enseguida a menos de 2,6 m, despacio hasta 5,5). Al que va solo se le manda desde la rueda de órdenes.

**Con la boca** (`js/sim/mouth.js`). F coge del suelo o de un cuerpo lo que más le sirva al equipo (según la raza, de 2,6 a 12 kg), lo suelta o se lo da a un compañero; un jugador se lo quita con F. Con algo en la boca no ladra, y morder lo suelta.

**Arrastrar heridos.** F agarra del chaleco a un caído y lo arrastra entre 0,65 y 0,9 m/s, según lo cerca que esté de su límite. Cuenta el peso del herido con todo lo que lleva (`kgOf`): si pasa de lo que puede su raza, no lo mueve y se le dice cuánto pesa. El que va solo lo hace por su cuenta si hay un miliciano disparándole, y lo lleva a donde no lo vean.

**Morder y forcejear** (`js/sim/tussle.js`). Dónde engancha depende de por dónde entre (`zoneOf`), y el letrero lo dice antes de saltar: por delante y por su derecha, el brazo del arma; por su izquierda, el otro; por detrás, la pierna. Los pequeños, siempre la pierna. De la pierna se le derriba mejor; el arma solo sale del brazo.

El hombre va a tirones: aguanta (retrocede y arrastra al perro) y luego cede un momento. Entonces se abre una flecha detrás del perro: hay que llevar el ratón hacia atrás de un golpe, o pulsar la tecla de moverse hacia ese lado. Un buen tirón lo desequilibra, alarga la presa y le afloja la mano; a destiempo, cansa al perro, le deja volver a apretar y tarda más en ceder. Cada vez cede menos rato. El arco de fuera dice quién domina y el de dentro, lo agarrada que tiene el arma. Si lo domina, acaba de rodillas; si pierde, el perro sale despedido de una patada y tarda unos 2 s en poder morder otra vez. Pesan raza, cansancio, heridas, sorpresa, lo fuerte que sea él, el arma (una ametralladora cuesta más) y si le ayuda un compañero o lo encañonáis.

**Sin el arma** (`js/sim/bare.js`). El arma cae a un par de metros, con su cargador puesto, y él sigue siendo un enemigo: si nadie lo encañona y la tiene cerca, va, la recoge y vuelve a pelear. Si el perro se la lleva (F) o hay gente delante, corre con los suyos o a esconderse. A un perro solo no se le rinde nadie: para eso hace falta un compañero cerca. Reducirlo con F solo se puede si está de rodillas o sin arma.

A un caído, tendido o sentado contra la pared, también se le muerde: apenas se defiende, va perdiendo sangre y con un par de tirones suelta el arma. El que va solo solo se tira a por los que aún disparan desde la pared.

**Saltar.** Corriendo, ve venir los muretes, sacos y ventanas sin cristal y los pasa de un salto sin frenarse; andando, los salta al empujar contra ellos.

**Razas** (`js/sim/breeds.js`). Una tabla con lo que corre, aguanta, carga, arrastra, huele, oye, muerde y llama la atención cada una; todo lo demás lee de ahí. En el menú se ven como barras y, al pasar por otra raza, se comparan con la elegida.

| Raza | Peso | Carrera | Arrastra hasta | Boca | Destaca en |
|---|---|---|---|---|---|
| Malinois | 29 kg | 9,2 m/s | 109 kg | 7 kg | carrera, mordida |
| Pastor alemán | 36 | 8,5 | 114 | 9 | oído, completo |
| Labrador | 32 | 8,0 | 106 | 10 | olfato, boca |
| Golden | 31 | 7,9 | 104 | 10 | boca, disimulo |
| Husky | 25 | 8,6 | 117 | 7 | fondo, arrastre |
| Rottweiler | 50 | 7,4 | 135 | 12 | fuerza, mordida, aguante |
| Corgi | 13 | 6,6 | nadie | 3,8 | oído, disimulo |
| Salchicha | 9 | 5,8 | nadie | 2,6 | olfato, disimulo |

Con su equipo de serie, un médico pesa 101 kg; un fusilero, 102; un ametrallador, 113; un antitanque, 119.

**Avisar al equipo** (`js/sim/signal.js`, `js/ui/dogSign.js`). Al ladrar señala con el morro lo que haya encontrado hacia donde mira: milicia, explosivos, un herido, la casa del rehén, documentos, armas o munición. Quien lo oye ve unas puntas que salen del perro hacia allí con un dibujo de lo que es (no la distancia); si está fuera de su pantalla, una huella en el borde. Con Espacio se oye lejos, también la milicia; con Ctrl + Espacio, bajito, a 17 m y sin que se entere nadie más. Los compañeros de la IA miran hacia donde señala y están más atentos ahí; si insiste, va con él quien haga falta (el médico, quien ande corto de munición o el más cercano) y lo sigue mientras siga avisando. El perro que va solo avisa así, bajito, cuando oye a alguien.

**Bombas.** Ni las ve ni las hace saltar. Si ladra a menos de 5 m quedan señaladas para todos.

**Malherido y muerte.** Tiene tres vidas (`FALLS`). Las dos primeras veces cae malherido y se le cura con F o con el menú médico; los compañeros de la IA también lo hacen. Cada caída lo deja peor para el resto de la partida: cojea, corre, aguanta y muerde un 13 % menos, y encaja peor. A la tercera, o si nadie lo atiende en 90 s, muere como cualquier operador: quien lo lleva pasa a observar, y en la campaña vuelve desde la base gastando reservas, otra vez entero. Sobre el lomo de la silueta se ven las vidas que le quedan en cuanto pierde una. Al caer, la milicia deja de dispararle (`K9.forget`).

**Solo.** Sigue al jugador más cercano, se planta y ladra ante las bombas, y se tira a por milicianos a menos de 15 m. Si Zeus lo manda a un sitio se queda allí hasta que lo acaricien o lo lleven.

**Alforjas** (`js/sim/saddle.js`). Una caja como la de un maletero que va con el perro: cargadores STANAG, una cinta, granadas de 40 mm, vendas y torniquetes (los perros pequeños llevan menos). Quien va corto las coge manteniendo F a su lado; desde el inventario se ve todo y se puede guardar. A un compañero de la IA le basta con tener al perro al lado y quieto. El perro que va solo busca a quien le queda un cargador o menos a 38 m y se la lleva. Se rellenan junto a la radio de una base o detrás de un vehículo propio. El peso le quita hasta un 12 % de carrera.

**Rastro del rehén** (`js/sim/trail.js`). El equipo lleva una prenda. El jugador que hace de perro la huele con F junto a un compañero; al que va solo se la da a oler cualquiera (F). El anfitrión traza por dónde lo trajeron, de la calle a la puerta, con un rodeo y cortes de 4 a 7 m, y lo manda a los demás. Se ve al olfatear, en verde azulado, y corre hacia donde se lo llevaron. El que va solo va delante y espera si el equipo se queda a más de 15 m. Al pararse un momento ante la puerta, la casa queda señalada y las otras, descartadas.

**Desarmar** (diciembre de 2026). El propio mordisco en el brazo del arma puede hacérsela soltar en el acto; si no, el peso del perro colgado le abre la mano poco a poco, los tirones cuentan más y fallar uno penaliza poco. A quien acaba en el suelo se le cae siempre. Medido con 24 intentos por caso: Malinois y Rottweiler lo desarman casi siempre en menos de 2 s, Labrador alrededor del 90 % y los pequeños entre el 13 y el 70 %, según lo sorprendido que esté. Antes, de frente, un Malinois lo lograba el 29 % de las veces y por los lados casi nunca.
