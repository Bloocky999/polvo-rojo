# Créditos de las siluetas

Las armas y los cargadores de `js/ui/gunArt.js` son calcos vectoriales de fotografías de Wikimedia Commons: silueta exacta, tonos reducidos a
planos y líneas de despiece. Se han quitado correas y fondos, se han plegado los bípodes y se ha enderezado el cañón.

| Dibujo | Fotografía | Autor | Licencia |
|---|---|---|---|
| M4A1 | M4A1-flattop.png | PEO Soldier, MathKnight | Dominio público |
| M4A1 + M203 | M4 Carbine with M203 Grenade Launcher (7414626424).jpg | US Air Force | Dominio público |
| AKM | AKM automatkarbin - 7,62x39mm.jpg | Armémuseum | Dominio público |
| AK-74 y su cargador | Ak74l noBG.png | Serguéi Sandálov (sAg-) | CC BY-SA 4.0 |
| RPK y su cargador | 7.62mm light machine gun RPK.png | Alizald khomeini | CC BY-SA 3.0 |
| PKM | PKM DD-ST-85-01257 (2).png | Departamento de Defensa de EE. UU. | Dominio público |
| M249 | M249 FN MINIMI DA-SC-85-11586 c1.jpg | Departamento de Defensa de EE. UU. | Dominio público |
| Mk 14 EBR | MK14, Mod 0 Enhanced Battle Rifle (7414624728) cropped.jpg | US Air Force | Dominio público |
| SVD y su cargador | Dragunovedit2.png | Cas4j, anetode | CC BY-SA 3.0 |
| M1014 | L128A1 Combat Shotgun (Benelli M4) R004D172.jpg | Steve Dock | Open Government Licence 3.0 |
| RPG-7 y PG-7V | RPG-7V detached noBG (cropped).jpg | Michal Maňas | CC BY-SA 2.5 |
| AT4 | M136 AT4 Light Anti-tank Weapon (7414625190).jpg | US Air Force | Dominio público |
| Glock 19 | Glock19 LeftSide.PNG | Usuario de Wikimedia Commons | CC BY-SA 2.5 |
| Cargador Glock | Glock 17 9mmPara 001.jpg | Spectrums | Dominio público |
| M2HB | PEO Browning M2 HB Machine Gun.jpg | PEO Soldier | Dominio público |
| M240B | PEO M240B Profile.jpg | PEO Soldier | Dominio público |
| Mortero M224 | 60mm lightweight mortar.png (Wikimedia Commons) | Autor en su ficha de Commons | Dominio público |
| DShK | 12,7-мм станковый пулемёт ДШК образца 1938 года (3-1).jpg | George Shuklin | CC BY-SA 1.0 |
| Cargadores STANAG y M14 | M1-M14-M16-magazines.JPG | M62 | CC BY-SA 3.0 |
| Caja de cinta de la M249 | M249 FN MINIMI DA-SC-85-11586 c1.jpg | Departamento de Defensa de EE. UU. | Dominio público |
| Caja de cinta de la PKM | PKP Pecheneg - 51AirborneRegiment47.jpg | Vitaly V. Kuzmin | CC BY-SA 4.0 |
| Granada de 40 mm M433 | M433E1-Exterior-Edited-Courtesy-of-AMTEC-and-PM-MAS.png | AMTEC Corp. y PM MAS | Dominio público |
| Cargador AKM | Surplus Kalashnikov Magazines bright noBG.jpg | Votesmall | CC BY-SA 4.0 |
| HK416 | HK416N.png (cañón acortado) | Dybdal | CC BY-SA 2.0 |
| G36C y su cargador | H&K G36C standard issue.jpg | vlastiti rad | CC BY-SA 3.0 |
| MP5A3 y su cargador | HK MP5 noBG.png | Dybdal, Mattes | CC BY-SA 3.0 |
| FN 303 | FN303.tif | Kevin Swenson, Joint Non-Lethal Weapons Directorate | Dominio público (obra del Gobierno de EE. UU.) |
| MP7A1 | HK MP7 Bundeswehr noBG.png | KrisfromGermany | CC BY-SA 4.0 |
| Remington 870 MCS | MCS 870 Modular Combat Shotgun (7414624938).jpg | US Air Force | Dominio público |
| Uzi | Uzi-nobg.png | John Torch II | CC0 |
| Glock 17 | Glock 17 Gen 5 Gun white bg crop.png | Tony Webster, LeoPavouk | CC BY 2.0 |
| SIG P320 | SIG-P320-RX.jpg | Picanox | CC BY-SA 4.0 |
| Pistola 2011 (Staccato) | STI EDGE with 2011 frame.jpg | Mike Cumpston | Dominio público |
| Ruger GP100 y su cargador rápido | Ruger GP100 .357 Stainless.jpg | Gordon Gartrell | CC BY-SA 2.0 |
| Táser X26 | Police issue X26 TASER-white.jpg | Junglecat | CC BY-SA 3.0 |

Los dibujos que parten de fotografías CC BY-SA se comparten con esa misma licencia.

Las armas que se ven en las manos y sobre trípode (`js/render/gunArt.js`) son dibujo propio. Las proporciones se midieron en vista superior sobre modelos 3D publicados en Sketchfab por veightyfive, TastyTony, leondp, dan741vlasov, SeveN-Models, haoliu95, Badboy17Aiden, samanthacford, Trinitite_Studio, johanpindeville, plasticv, valentin.dov78, calcman, Amapsis, ThomasBeerens y rave.Ar4ik. No se incluye ni la geometría ni las texturas de ninguno.

## Soldados, milicia y vecinos

Modelos propios (`js/render/mold.js` y `js/render/skins.js`), sin partes de otros. Se han mirado como referencia:

- La vista superior de «US Army Soldier», de AxiØm (Sketchfab), para las proporciones de casco, chaleco y hombros.
- Los tonos del OCP: patrones de color de la DLA (MIL-DTL-44436) y la tabla de Wikipedia. El dibujo del estampado es propio.
- Muestras de M81, KLMK, Flora, DCU y DPM desértico en Wikimedia Commons, y artículos del Ejército de EE. UU. de 2010 sobre el uniforme para Afganistán.

## Granadas, material médico, equipo y cartuchos

`js/ui/itemArt.js` no parte de fotografías: son modelos propios en 3D, con medidas reales, que `tools/objetos/hacer.py` reduce a los mismos tonos planos.

## Voces

Las frases son texto propio, leído por voces neuronales y guardado en `js/audio/voiceBank.js`. La entonación, las pausas y el esfuerzo de cada
situación se ajustan con Praat (`praat-parselmouth`). Se rehacen con `tools/voces/hacer.py`; los textos están en `tools/voces/textos.py`.

| Idioma | Voz | Licencia |
|---|---|---|
| Inglés | [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M) 1.0: fenrir, puck, michael, liam, echo y onyx | Apache 2.0 |
| Inglés, quejidos | Piper en_US-libritts_r-medium ([LibriTTS-R](http://www.openslr.org/141/)) | CC BY 4.0 |
| Árabe, hombres | Piper ar_JO-kareem-medium ([arabicttstrain](https://github.com/AliMokhammad/arabicttstrain/)) | la de su página; la ficha de la voz no concreta ninguna |
| Árabe, mujeres | ar_JO-SA_dii-high, de OpenVoiceOS y TigreGotico | CC BY-NC-SA 4.0: solo uso no comercial, citando y con la misma licencia |

El juego es de uso privado. Antes de distribuirlo habría que aclarar la licencia de la voz árabe de hombre y respetar la de mujer.

## Grabaciones reales (CC0, dominio público)

`js/audio/realBank.js`, cortadas y mezcladas con `tools/sonidos/hacer.py`:

- **Free Firearm Sound Library**, de Ben Jaszczak y otros (copia en github.com/buddingmonkey/FreeFirearmsSFXLibrary): manejo de un AR-15 y
  disparos con supresor de un Savage 10 en .300 Blackout y un SKS.
- **Paquetes de sonidos de Ben Burnes** (abstractionmusic.com; copia en github.com/lavenderdotpet/CC0-Public-Domain-Sounds): tapas metálicas de
  rosca, llave de acero, trinquete, linterna y telas.
- **Footsteps - Essentials, de Nox Sound** (nox-sound-design.itch.io; el autor las publica en CC0): botas andando y corriendo sobre arena, tierra,
  grava, roca, baldosa, madera y agua.
- **RPG Audio e Impact Sounds, de Kenney** (kenney.nl) y **paquetes CC0 de rubberduck** (opengameart.org), en la misma copia que los de Ben Burnes:
  ropa, cuero, cristales, puertas, portones y patadas. Las persianas son chapa suelta y ejes rodando de los paquetes de Ben Burnes.
- El eco lejano, el golpe de presión, las explosiones y los chasquidos de bala salen de los disparos de la Free Firearm Sound Library; el trueno y los cascotes, de los paquetes de rubberduck.
- **Cloth Grabbing, de j1987** (freesound.org/s/237047) y **RPG Sound Pack, de artisticdude** (opengameart.org), ambos CC0: ropa.
- **M249**: AR-15 y .30-06 de la Free Firearm Sound Library, y metal de rubberduck.
- **M240B, PKM, M2 y DShKM**: Springfield 1917, Tikka T3, Mosin Nagant y escopetas de la Free Firearm Sound Library, y metal de rubberduck.
- **Recargas** (`js/audio/handBank.js`, con `tools/sonidos/recargas.py`): manejo de AR-15, AK-47, Walther PPQ, 1911, SKS, Tikka, Mossberg, Mosin, Arisaka, PPSh, Carl Gustav M45 y
  escopetas de la Free Firearm Sound Library; cadena y herramientas de rubberduck; trinquete, bisagra y golpes de Ben Burnes; correajes, telas y metal de Kenney.

### Casquillos

Los golpes de vaina son de **FST180081** (freesound.org/s/441806 y freesound.org/s/441809), con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es).
Están recortados, afinados según el calibre y mezclados con otros sonidos.

### Perro

Todas CC0. Ladridos: «Dog Barking», de Jace (freesound.org/s/155312), «FX_Dog Barking», de davidmenke (231762), y «dogbark», de ipears1 (118072), en los recortes de ESC-50 con licencia CC0. Jadeo: «Dog Panting Loop», de qubodup (827433). Olfateo: «Sniffing Dog», de ritaclare (353107). Gemido: «dog whining», de 5ro4 (701268). Sacudida: «Dog shaking himself dry», de giddster (435368). Gruñidos: «Dog Snarl Grunt Grumble», de qubodup (opengameart.org).
