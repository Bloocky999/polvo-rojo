# El padrón: nadie reaparece al alejarse y volver

Código: `js/war/roll.js`. Prueba: `node tests/run.mjs padron`.

Se ha hecho leyendo el código de ALiVE (github.com/ALiVEOS/ALiVE.OS, `addons/sys_profile`). Allí cada grupo tiene un perfil. Al alejarse los jugadores
se apunta la posición, el daño y el rango de cada hombre y se borran los muñecos; quien muere sale del perfil en ese momento, así que al volver aparecen
exactamente los que quedaban. Los grupos virtuales siguen moviéndose, un grupo se guarda a 1,2 veces la distancia a la que aparece, y las bajas solo se
reponen con refuerzos pagados de una reserva.

Aquí es igual, pero sin borrar a nadie: lejos, cada hombre es el mismo objeto dormido.

| Caso | Antes | Ahora |
|---|---|---|
| Sector visitado | se guardaba, pero su fuerza subía sola con el tiempo | no sube nunca |
| Guarnición nuestra | se borraba a 800 m y volvía completa | los mismos, con sus bajas |
| Columnas, compañías y camiones | se borraban y se creaban otros tantos, sanos | los mismos hombres, heridas, munición y averías |
| Compañía en un sitio tomado | ganaba un hombre por minuto | solo se repone en la base |
| Barrio de capital abandonado | aparecía una escuadra nueva | solo vuelve si queda milicia en la ciudad que lo ocupe |
| Sector que recupera la milicia | se llenaba de gente nueva | se quedan los que lo han tomado |
| Gente que manda un sector | salía de la nada | sale de ese sector, que se queda sin ella |
| Trampas y emboscadas | gente nueva que se borraba a 1300 m | salen de un sitio cercano y vuelven a pie |
| Cuerpos y restos | se quitaban a los 420 m | se conservan los 90 cuerpos y 18 vehículos más recientes |
| Guardar y cargar | se volvía a sortear la gente | se guarda a cada uno: sitio, arma, munición, salud, puesto y vehículo |

**Refuerzos.** La milicia tiene una reserva finita (110, 180 o 270 según la dificultad, `s.fp`). Cada siete minutos puede salir un camión de una base o capital
suya hacia un sitio flojo, por carretera. Nunca a uno que tenga a alguien a menos de 1600 m ni donde haya habido jugadores en los últimos 25 minutos.

Los vecinos siguen naciendo y desapareciendo dentro de sus casas, pero cuántos viven en cada una se decide una sola vez.
