# 2. Cómo funciona la IA

Este documento explica cada pieza y por qué es así. Para construir la IA basta con seguir el [plan de trabajo](3-PLAN-DE-TRABAJO.md); esto sirve para entenderla, corregirla o modificarla. Las definiciones de casilla, posición y jugada están en [1-REGLAS-Y-MODELO.md](1-REGLAS-Y-MODELO.md).

## 2.1 Visión general

La IA tiene dos cerebros:

1. **La tabla** (`tablebase.mjs` y `player.mjs`). Conoce el resultado exacto de todas las posiciones. Es la que la hace invencible.
2. **El buscador** (`engine.mjs`). Calcula hacia delante y estima. Solo juega si no se puede leer la tabla o en los niveles fáciles.

El recorrido de una jugada:

```
tu tablero ─ toMasks ─► (me, op) ─ pedirJugada ─► worker.mjs
                                                    │
                          ¿nivel fácil? ─ sí ─► buscador o azar
                                                    │ no
                          genMoves: todas las jugadas legales
                                                    │
                          tabla: valor de la posición que deja cada una
                                                    │
                          política: la mejor jugada (2.6)
                                                    │
tu interfaz ◄─ toUiMove ◄─ {dest, src, rec} ◄───────┘
```

### Por qué no basta con un buen buscador

Muchas victorias están a 30, 50 o 70 jugadas, y un buscador ve entre 6 y 15. En una prueba con 45 posiciones difíciles pero teóricamente ganadas, el buscador del kit conservó la victoria en el 40 % con 200 ms por jugada. La tabla la conserva siempre. Afinar la evaluación mejora esa cifra, pero no la lleva al 100 %.

## 2.2 Generador de jugadas (`core.mjs`)

Trabaja con operaciones de bits sobre dos enteros, sin crear objetos. Genera unos dos millones de listas de jugadas por segundo.

- `available(occ)`: casillas vacías y con apoyo. Un cuadrado de apoyo completo se detecta con `x & (x>>1) & (x>>ancho) & (x>>ancho+1)`.
- `locked(occ)`: bolas que sostienen a otra. Las libres son `me & ~locked(me | op)`.
- `makesPattern(bolas, destino)`: comprueba solo las figuras que contienen la casilla recién ocupada.
- `genMoves(me, op, salida)`: para cada destino, si no hay figura escribe la jugada; si la hay, escribe una por cada forma de recuperar.

En las recuperaciones hay que evitar dos errores opuestos:

- **Repetir**: recuperar 8 y luego 12 da el mismo resultado que 12 y luego 8. Si las dos estaban libres desde el principio, solo se genera el orden de menor a mayor.
- **Olvidar**: tras quitar la primera hay que volver a calcular las bolas libres (regla R9).

No recortes nunca la lista de jugadas "para ir más rápido". Una IA que no ve una jugada legal no puede ser invencible.

## 2.3 Buscador de reserva (`engine.mjs`)

Es un buscador clásico. Estas son sus piezas, por si quieres modificarlo:

| Pieza | Qué hace | Detalle importante |
|---|---|---|
| Negamax con poda alfa-beta | Explora suponiendo que ambos eligen lo mejor y descarta ramas inútiles | El valor siempre se mide desde quien mueve; al bajar un nivel cambia de signo |
| Profundización iterativa | Busca a profundidad 1, 2, 3… hasta agotar el tiempo | Si una iteración se interrumpe, **se descarta entera** |
| PVS | Examina la primera jugada a fondo y las demás con una ventana mínima, repitiendo solo si sorprenden | La ventana es `(-alpha-1, -alpha)` |
| Tabla de transposición | Recuerda posiciones ya analizadas (2²⁰ entradas) | Hay que guardar `alpha` **antes** del bucle para saber si el valor es exacto o una cota |
| Orden de jugadas | Primero la jugada recordada, luego las que recuperan 2 bolas, las que recuperan 1, las que tapan una figura rival, las subidas y las que dieron buen resultado antes | Un buen orden multiplica la velocidad |
| Quietud | Al llegar al límite sigue solo con las jugadas que recuperan 2 bolas, hasta 4 niveles más | Evita evaluar en mitad de un intercambio |
| Reducción de jugadas tardías | A partir de la séptima jugada busca un nivel menos y repite si resulta buena | Nunca se aplica a jugadas que recuperan |
| Repetición | Una posición repetida en la línea actual vale 0 (empate) | |
| Victoria con distancia | Ganar vale `30000 − jugadas` | Así prefiere ganar antes y perder más tarde. Con `Infinity` esto se pierde |

La evaluación, `evaluate(me, op)`, suma desde el punto de vista de quien mueve:

- **100 puntos por cada bola de ventaja en la reserva.** Es con diferencia lo más importante: gana quien conserva una bola para la cima.
- Amenazas: casillas donde se completaría una figura. Pesan más las propias, porque se cobran ya.
- 6 puntos por cada bola libre de ventaja y 3 por cada bola de ventaja en niveles altos.
- 12 puntos fijos por tener el turno.

`think(me, op, ms)` devuelve siempre una jugada legal si existe alguna.

## 2.4 La tabla

### Qué guarda

Un byte por posición, siempre desde el punto de vista de quien mueve:

| Valor `v` | Significado |
|---|---|
| 0 | Empate: nadie puede forzar la victoria |
| impar | Quien mueve **pierde** en `v − 1` jugadas |
| par | Quien mueve **gana** en `v − 1` jugadas |

La distancia supone que el que gana va lo más rápido posible y el que pierde resiste lo máximo. Ejemplos: `v = 1`, ya ha perdido; `v = 2`, gana con su próxima jugada; `v = 47`, pierde en 46.

Las posiciones con 29 bolas no se guardan porque son triviales: solo falta la cima y gana quien mueve si le queda una bola en la reserva (`v = 2`); si no, pierde (`v = 1`).

### Cómo se numera una posición (`index.mjs`)

Hace falta una función que dé a cada posición un número de byte, sin huecos. Hay 12.507.810.089 posiciones; aprovechando las simetrías y un orden compacto se quedan en 2.102.741.049 bytes.

1. **Forma.** Se toma `occ = me | op`, es decir, qué casillas están ocupadas, sin mirar el color.
2. **Simetría.** El tablero se puede girar y reflejar de 8 maneras. Se prueban las 8 y se elige la que da el número `occ` más pequeño. Así, posiciones equivalentes comparten forma: de 141.120 formas quedan 18.457.
3. **Desplazamiento de la forma.** Las formas se ordenan por número de bolas y después por `occ`. Cada una reserva tantos bytes como maneras hay de repartir los colores con un máximo de 15 bolas por jugador.
4. **Reparto de colores.** Dentro de la forma, primero se agrupa por cuántas bolas tiene quien mueve (`j`) y luego se numera la combinación con el sistema combinatorio: `r = Σ C(p, k)`, donde `p` es la posición de cada bola propia entre las ocupadas y `k` su orden (1, 2, 3…).

```
índice = desplazamiento[forma] + inicioDelGrupo[n][j] + r
```

`pylos_solver.cpp` e `index.mjs` implementan exactamente la misma función. Si cambias una, la tabla deja de servir. Algunas formas simétricas ocupan más de un sitio con el mismo valor; es un gasto pequeño y aceptado.

### Cómo se ha calculado (`pylos_solver.cpp`)

Las cuatro tablas de Antonio ya están calculadas y publicadas. Esto explica cómo se hicieron, por si algún día hace falta otra.

Se llama **análisis retrógrado**: en vez de pensar hacia delante, se parte de los finales y se retrocede.

1. **Distancia 0.** Se marcan como perdidas las posiciones en las que quien mueve ya ha perdido: no tiene reserva o el rival ocupa la cima.
2. **Distancia impar, victorias.** Si una posición permite dejar al rival en una posición perdida, está ganada. Se recorre hacia atrás desde las derrotas nuevas.
3. **Distancia par, derrotas.** Si *todas* las jugadas dejan al rival en una posición ganada para él, está perdida.
4. Se repiten los pasos 2 y 3 hasta que una vuelta no resuelve nada nuevo.
5. **Lo que queda sin resolver es empate**: ninguno puede forzar la victoria. Se queda con valor 0.

Como se avanza de distancia en distancia, la primera vez que se resuelve una posición su distancia ya es la mejor posible.

Los pasos 2 y 3 no pueden repetirse por orden de número de bolas, como en otros juegos, porque en Pylos las bolas vuelven a la reserva y hay ciclos. Por eso se itera sobre toda la tabla.

Al terminar, el programa elige millones de posiciones al azar y comprueba que su valor se deduce del de sus jugadas. Debe imprimir `0 inconsistent`.

Medido en un Ryzen 5 5600G con 9 hilos: entre 4 y 5 minutos y 2,1 GB de memoria.

### Cómo se comprime (`pack.mjs`)

La tabla se corta en bloques de 32 KB y cada uno se comprime por separado con *deflate*. Así se puede leer un bloque sin tocar el resto. El resultado es una carpeta con:

- `part0.bin`, `part1.bin`…: los bloques, en archivos de menos de 24 MB. GitHub admite 25 MB por archivo al subirlos desde un navegador, y Cloudflare Pages tiene el mismo límite.
- `lengths.bin`: el tamaño comprimido de cada bloque, 2 bytes por bloque (128 KB en total).
- `index.json`: las **reglas** con las que se calculó, el tamaño de bloque y en qué bloque empieza cada archivo.
- `SHA256SUMS`, solo en las tablas publicadas: las huellas para comprobar que una descarga ha llegado entera.

Que las reglas viajen dentro de la tabla evita el peor error posible: jugar con una tabla de otra variante. Los programas del kit las leen de ahí y se niegan a usarla si se les piden otras.

### Cómo se lee (`tablebase.mjs`)

```js
const tb = await new Tablebase(urlTabla(REGLAS)).open();   // lee index.json y lengths.bin
const v = await tb.value(me, op);                  // 0, impar o par
```

`value` calcula el índice, averigua en qué bloque cae, pide ese trozo con la cabecera HTTP `Range`, lo descomprime y devuelve el byte. Guarda los últimos 600 bloques en memoria, unos 20 MB.

Si el servidor ignora `Range` y responde `200` en lugar de `206`, lanza un error a propósito: sin esa comprobación descargaría un archivo entero por consulta.

Los móviles pierden la red a ratos, y GitHub Pages deja de vez en cuando un archivo sin contestar mientras llena su caché. Por eso, si una descarga falla o no ha terminado en 4 segundos, se pide también a una segunda dirección y vale la primera respuesta. Si la tabla está en `USUARIO.github.io`, la segunda dirección es el mismo archivo en `raw.githubusercontent.com`; en otro sitio, se repite la misma. Nunca se espera más de 20 segundos en total. Si aun así falla, esa jugada la decide el buscador, la respuesta lleva el motivo en `error` y la siguiente jugada vuelve a intentar leer la tabla. Lo mismo ocurre si la tabla no se pudo abrir al empezar, por ejemplo porque el jugador cambió de aplicación mientras cargaba: cada jugada lo intenta otra vez.

### Dónde están las tablas (`tablas.mjs`)

Publicadas en GitHub Pages, en un repositorio aparte del juego. El móvil del jugador nunca descarga la tabla entera: pide solo los trozos de cada jugada, unos pocos megas por partida. `urlTabla(reglas)` devuelve la dirección de la tabla que corresponde a esas reglas, o `null` si no está calculada.

El juego puede estar en otro dominio. GitHub Pages permite leer desde cualquier origen, y pedir un trozo con `Range` no necesita permiso previo ni en Chrome ni en Safari. Está probado con los motores de los dos navegadores.

La primera consulta construye la lista de formas, unos 40 ms. Por eso conviene que ocurra dentro del worker.

## 2.5 Un matiz sobre el valor de una jugada

La tabla da el valor de una posición **para quien mueve en ella**. Después de tu jugada mueve el rival, así que hay que invertirlo:

| Valor de la posición que dejas | Para el rival | Para ti |
|---|---|---|
| impar | pierde | **ganas** |
| par | gana | pierdes |
| 0 | empate | empate |

## 2.6 Política del jugador perfecto (`player.mjs`)

La tabla dice cuánto vale cada jugada; la política decide cuál hacer.

1. **Si hay jugadas que ganan**, elige la de menor distancia. Es imprescindible, no un lujo: si eligiera cualquier jugada ganadora podría dar vueltas sin terminar nunca. Bajando la distancia en cada turno, la victoria llega seguro.
2. **Si no, pero hay jugadas de empate**, elige entre ellas:
   1. Evita las posiciones que ya ha dejado antes en esta partida (`seen`).
   2. De las restantes, la que deja al rival **menos respuestas correctas**. Es la forma de poner trampas: el rival tiene que acertar con pocas jugadas buenas entre muchas.
3. **Si todas pierden**, elige la de mayor distancia, para dar más ocasiones de que el rival falle.
4. Si aún hay empate, elige al azar. Eso da variedad sin perder fuerza.

`seen` es la lista de posiciones que la IA ya ha dejado, escritas como `"op,bolas"`: la máscara del rival **antes** de mover y la máscara propia **después** de mover. La guarda tu juego, así que hay que vaciarla en cada partida nueva y al deshacer jugadas.

## 2.7 El worker (`worker.mjs`) y el cliente (`cliente.mjs`)

La IA se ejecuta en un Web Worker para no congelar la interfaz. Tu juego no habla con él directamente, sino a través de `cliente.mjs`, que ofrece tres funciones: `iniciarIA`, `pedirJugada` y `cancelar`. El cliente avisa de todo lo que pasa con un evento `pylos-ia`, que escucha `panel.mjs` para enseñarlo en pantalla cuando la dirección lleva `#ia`. Estos son los mensajes que se cruzan por debajo:

| Mensaje | Contenido |
|---|---|
| Entrada `init` | `{type:'init', url, rules}` — carpeta de la tabla y, opcionalmente, las reglas del juego |
| Salida `ready` | `{type:'ready', table, rules, error}` — `table` es `false` si no se pudo abrir la tabla o es de otras reglas |
| Entrada `move` | `{type:'move', id, me, op, seen, level}` |
| Salida `move` | `{type:'move', id, dest, src, rec, balls, source, result, distance}` |

- `id` es un número que cambia en cada petición. El cliente ignora las respuestas que no coinciden con la última. Así una respuesta tardía nunca se aplica a otra partida.
- `source` vale `table`, `search` o `random`. Solo con `table` la jugada es perfecta. Mira `source` en **cada** jugada, no solo al arrancar: si la conexión falla a mitad de partida, la IA sigue jugando con `search` y la respuesta trae el motivo en `error`. En `easy`, `medium` y `hard` es normal ver `search`.
- `result` es 1 si la IA tiene la victoria asegurada, 0 si es empate y −1 si va perdiendo. `distance` es el número de jugadas que quedan contando la que acaba de hacer; en un empate es `null`. Sin tabla, los dos son `null`.
- Si no hay jugadas legales, la respuesta no tiene `dest`.
- Si el worker falla del todo, `pedirJugada` **rechaza la promesa**. Llámala siempre dentro de `try/catch`; si no, la partida se queda parada. Para volver a arrancar la IA hay que recargar la página.

Hay **un solo worker** para todo el juego, porque conserva en memoria los bloques ya leídos.

## 2.8 Niveles de dificultad (`levels.mjs`)

No hagas una IA fácil limitando la profundidad de una IA tonta: es más sencillo **mezclar**. Cada nivel usa la jugada perfecta con cierta probabilidad y, el resto de las veces, una búsqueda corta o una jugada al azar.

| Nivel | Jugada perfecta | Si no | Error al azar |
|---|---:|---|---:|
| `easy` | 0 % | búsqueda de 5 ms | 35 % |
| `medium` | 25 % | búsqueda de 40 ms | 5 % |
| `hard` | 70 % | búsqueda de 300 ms | 0 % |
| `invincible` | 100 % | — | 0 % |

En partidas de prueba el orden se cumple: `medium` ganó 38 de 40 a `easy`, `hard` 15 de 16 a `medium` e `invincible` 16 de 16 a `hard`. Contra jugadas al azar, `easy` ganó 37 de 40. Ajusta los números a tu gusto; son solo un punto de partida y no se han probado con personas.

## 2.9 Empate por repetición

Con algunas reglas, dos jugadores perfectos no terminan nunca. Tu juego necesita una regla para eso, no la IA. La habitual es declarar empate cuando la misma posición, con el mismo jugador al turno, aparece por tercera vez:

```js
// Justo después de pasar el turno: ya se han recuperado las bolas y `turno` es quien mueve ahora.
const clave = `${turno}:${tableroComoTexto()}`;
veces[clave] = (veces[clave] ?? 0) + 1;
if (veces[clave] >= 3) terminarEnEmpate();
```

`tableroComoTexto()` tiene que recorrer siempre las 30 casillas en el mismo orden. Si el tablero es un objeto o una lista de bolas, no uses `JSON.stringify` directamente: el texto dependería del orden en que se pusieron y no detectaría las repeticiones.

Comprueba antes si el jugador que recibe el turno se ha quedado sin reserva: esa derrota tiene prioridad sobre el empate. Está hecho en [ejemplo/juego.js](ejemplo/juego.js), en `#pasarTurno`.

Esta regla no estropea la invencibilidad. Cuando la IA va ganando nunca repite posición, porque la distancia baja en cada turno.

## 2.10 Errores que hay que evitar

Son errores fáciles de cometer al programar una IA de Pylos sin este kit:

1. **Empezar con jugadas al azar "para dar variedad".** Con dos bolas al azar, la IA quedaba teóricamente perdida en más del 90 % de los casos.
2. **Recortar la lista de recuperaciones** a las primeras 4 bolas. Faltaba el 22 % de las jugadas legales.
3. **Olvidar la recuperación en cadena** (regla R9), tanto en la IA como en las reglas del juego.
4. **Dar valor infinito a la victoria.** La IA no distinguía ganar en 1 jugada de ganar en 9.
5. **Repartir la búsqueda entre varios workers y comparar notas de distinta profundidad.** No son comparables.
6. **Tener dos versiones de las reglas**, una en la interfaz y otra en la IA, que no coincidían en cómo termina la partida.
7. **Usar `BigInt` para los tableros.** Es mucho más lento que un entero normal, y 30 casillas caben de sobra en 32 bits.
8. **Añadir ruido para no repetir partidas** en lugar de poner una regla de empate por repetición.
9. **Crear libros de aperturas con partidas de la propia IA.** Solo copian sus errores. Con la tabla no hacen falta.

## 2.11 Cifras de referencia

| Medida | Valor |
|---|---|
| Posiciones del juego | 12.507.810.089 |
| Tamaño de la tabla | 2.102.741.049 bytes |
| Tablas comprimidas | estándar 322 MB, opcional 298, solo cuadrados 107 y solo cuadrados opcional 106 |
| Datos leídos por partida | unos 2 MB contra jugadas al azar |
| Tiempo por jugada, servidor local | 836 ms la más lenta, con el ordenador ocupado en otros cálculos |
| Partida más larga en las pruebas | 40 jugadas |
| Buscador de reserva, 1 hilo | unos 370.000 nodos por segundo; profundidad 9 en 2 s |
| Pruebas en navegador | WebKit, el motor de Safari, en las versiones 17.4, 18.2 y la más reciente, y Edge; con tamaño de móvil y las tablas publicadas. No se ha probado en un teléfono físico: para eso está `comprobar.html` |

El solver se ha probado en Windows (MSVC) y en Linux (g++ 13), también en su modo portátil, sin instrucciones especiales del procesador. Las tres tablas de reglas infantiles son idénticas byte a byte. En Mac no se ha probado; el código está preparado para compilar allí.
