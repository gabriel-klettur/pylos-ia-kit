# 1. Reglas y modelo

Este documento fija las reglas y la forma de representar el juego. Todo el código del kit sigue estas definiciones. Si el juego de Antonio difiere en algo, aquí está el interruptor que hay que cambiar.

## 1.1 Reglas

- **R1.** Tablero en pirámide: nivel 0 de 4×4, nivel 1 de 3×3, nivel 2 de 2×2 y nivel 3 de una casilla (la cima). Son 30 casillas.
- **R2.** Cada jugador tiene 15 bolas. Al principio están todas en su reserva.
- **R3.** En su turno, un jugador hace **una** de estas dos cosas:
  - **Colocar** una bola de su reserva en una casilla disponible.
  - **Subir** una bola propia del tablero a una casilla disponible de un nivel *superior*.
- **R4.** Una casilla está disponible si está vacía y, por encima del nivel 0, si tiene bolas en las cuatro casillas que la sostienen. El color de esas bolas da igual.
- **R5.** Una bola está **libre** si no tiene ninguna bola encima. Solo las bolas libres se pueden subir o recuperar.
- **R6.** Al subir una bola, la casilla de destino no puede apoyarse en la casilla que se abandona.
- **R7.** Si la bola recién puesta completa una **figura** de su color, el jugador recupera **1 o 2** bolas propias libres, que vuelven a su reserva. Puede recuperar la que acaba de poner. Son figuras:
  - Un cuadrado de 2×2 en cualquier nivel.
  - Una línea completa, recta y no diagonal, de 4 en el nivel 0 o de 3 en el nivel 1 (variante de expertos).
- **R8.** Aunque se completen varias figuras a la vez, se recuperan como mucho 2 bolas.
- **R9.** Las bolas se recuperan de una en una. La segunda puede ser una bola que ha quedado libre al quitar la primera.
- **R10.** Gana quien pone su bola en la cima.
- **R11.** Pierde quien tiene que mover y no tiene bolas en la reserva.

### Consecuencias útiles

- La reserva no hace falta guardarla: es siempre `15 − bolas propias en el tablero`.
- Para completar una figura, la bola nueva tiene que formar parte de ella. Una figura que ya estaba en el tablero no vuelve a dar bolas.
- Recuperar siempre es posible: la bola recién puesta está libre.
- Una bola del nivel 2 nunca puede subir a la cima, porque la cima necesita las cuatro bolas del nivel 2.
- Las bolas pueden volver a la reserva, así que una partida puede no terminar nunca. Por eso existe el resultado "empate".

## 1.2 Variantes y resultado teórico

Muchas versiones de Pylos cambian algún detalle. Cada variante tiene un interruptor en `core.mjs` (`setRules`) y otro en el solver. **Los dos deben coincidir.**

| Tu regla | `setRules({...})` | Opción del solver |
|---|---|---|
| Reglas R1-R11 tal cual | nada | nada |
| Solo cuentan los cuadrados | `lines: false` | `--no-lines` |
| Reglas infantiles, sin recuperar | `squares: false, lines: false` | `--children` |
| Recuperar es opcional: 0, 1 o 2 | `optional: true` | `--optional` |
| La segunda bola tiene que estar libre **desde el principio**; nunca vale una liberada por la primera | `second: 2` | `--second-2` |
| La segunda puede ser una liberada por la primera, **salvo** si al empezar solo había una bola libre: entonces solo se recupera una | `second: 1` | `--second-1` |
| Con la reserva vacía se puede seguir subiendo bolas | `zeroLoses: false` | `--zero-can-lift` |

Se pueden combinar, excepto `--second-1` con `--second-2`. No hace falta que decidas tú cuál es la tuya: el apartado 1.7 explica cómo detectarlo automáticamente.

`second: 1` casi siempre es un fallo de programación y no una regla elegida. Aparece al escribir algo como `restantes = Math.min(2, bolasLibres)` una sola vez, al empezar la recuperación.

Estos son los resultados calculados para el tablero vacío. Una "jugada" es un turno de un solo jugador:

| Figuras | Recuperar | Otros detalles | Resultado con juego perfecto |
|---|---|---|---|
| Cuadrados y líneas | obligatorio | reglas R1-R11 | **empate** |
| Cuadrados y líneas | obligatorio | `second: 1` | **empate** |
| Cuadrados y líneas | obligatorio | `second: 2` | **empate** |
| Cuadrados y líneas | obligatorio | `zeroLoses: false` | **empate** |
| Cuadrados y líneas | opcional | | pierde quien empieza, en 46 jugadas ★ |
| Solo cuadrados | obligatorio | | pierde quien empieza, en 40 jugadas ★ |
| Solo cuadrados | opcional | | pierde quien empieza, en 40 jugadas ★ |
| Ninguna (infantil) | — | con o sin `zeroLoses` | pierde quien empieza, en 36 jugadas ★ |

**Tablas ya calculadas y publicadas**, listas para usar:

| Reglas | Nombre de la tabla |
|---|---|
| Cuadrados y líneas, obligatorio recuperar | `estandar` |
| Solo cuadrados, obligatorio recuperar | `solo-cuadrados` |
| Cuadrados y líneas, opcional recuperar | `opcional` |
| Solo cuadrados, opcional recuperar | `solo-cuadrados-opcional` |

De las demás filas se conoce el resultado, pero habría que volver a generar la tabla: lo explica el anexo del plan.

Otras combinaciones no se han calculado; el solver te dará su resultado.

Las filas marcadas con ★ coinciden exactamente con el estudio de Sanno, Yamamoto y Hoki, ["A Strongly Solving PYLOS Under Three Rule Sets"](https://doi.org/10.1177/13896911261418683) (*ICGA Journal*, 47(4)), que resolvió el juego por su cuenta. Es la mejor garantía de que el solver es correcto.

El resultado teórico cambia con detalles pequeños. Lo que hay que comprobar primero es **si cuentan las líneas** y **si recuperar es obligatorio u opcional**.

El estudio no detalla en su resumen si recuperar es opcional. Se deduce de que la cifra de 46 solo sale así; con recuperación obligatoria el resultado es empate.

## 1.3 Numeración de las casillas

Cada casilla es un número del 0 al 29. Las filas y columnas empiezan en 0.

```
Nivel 0 (4×4)        Nivel 1 (3×3)     Nivel 2 (2×2)    Nivel 3
fila*4 + col         16 + fila*3 + col 25 + fila*2+col

 0  1  2  3          16 17 18          25 26            29
 4  5  6  7          19 20 21          27 28
 8  9 10 11          22 23 24
12 13 14 15
```

La casilla `(nivel, fila, col)` se apoya en estas cuatro del nivel inferior: `(fila, col)`, `(fila+1, col)`, `(fila, col+1)` y `(fila+1, col+1)`. Por ejemplo, la 16 se apoya en 0, 1, 4 y 5.

## 1.4 Posición: dos máscaras de 30 bits

Una posición son dos enteros:

- `me`: bolas de **quien va a mover**.
- `op`: bolas de su rival.

El bit `i` vale 1 si hay una bola en la casilla `i`. Las bolas en las casillas 0 y 16, por ejemplo, son `(1<<0) | (1<<16) = 65537`.

No hay "blancas" ni "negras": siempre se mira desde quien mueve. Después de una jugada, los papeles se intercambian:

```js
[me, op] = [op, bolasDelQueMovioDespuesDeSuJugada];
```

Confundir este intercambio es el error más fácil de cometer al integrar el kit.

## 1.5 Jugada: un entero

```
bits 0-4    casilla de destino
bits 5-9    casilla de origen + 1   (0 = se coloca desde la reserva)
bits 10-14  primera bola recuperada + 1   (0 = ninguna)
bits 15-19  segunda bola recuperada + 1   (0 = ninguna)
```

`decode(jugada)` devuelve `{dest, src, rec}`, donde `src` es `-1` si la bola sale de la reserva y `rec` es una lista de 0, 1 o 2 casillas **que hay que retirar en ese orden**.

`genMoves(me, op, salida)` escribe pares `jugada, bolasResultantes` y devuelve cuántos números ha escrito, es decir, el doble del número de jugadas. Si devuelve 0, quien mueve ha perdido.

`genMoves` no comprueba si la partida ya ha terminado. Antes de llamarlo, mira la cima: si `(op >> 29) & 1` es 1, el rival acaba de ganar.

## 1.6 Ejemplo resuelto

Mueve el jugador con bolas en 0, 1, 4, 8 y 16. El rival tiene 2, 3, 5, 6 y 7. En números: `me = 65811`, `op = 236`.

```
Nivel 0          Nivel 1
 X  X  O  O       X  .  .
 X  O  O  O       .  .  .
 X  .  .  .       .  .  .
 .  .  .  .
```

Si coloca en la casilla 12, completa la columna 0-4-8-12. Las bolas 0, 1 y 4 sostienen la 16, así que están bloqueadas. Libres hay tres: 8, 12 y 16. Las recuperaciones posibles son:

| Primera | Segunda | |
|---|---|---|
| 8 | ninguna, 12 o 16 | |
| 12 | ninguna o 16 | 12 y 8 ya está contada arriba |
| 16 | ninguna, **0, 1 o 4** | al quitar la 16 quedan libres (regla R9) |

Son 9 jugadas con destino 12. Con `second: 2` serían 6, porque 0, 1 y 4 no estaban libres al principio. Con `optional: true` serían 10, porque se añade no recuperar ninguna.

Muchas implementaciones olvidan los tres casos de la última fila.

## 1.7 Cómo averiguar qué reglas usa tu juego

No te fíes de leer el código: compáralo. `compare-rules.mjs` toma unas 20.000 posiciones, incluidos casos raros buscados a propósito, pregunta a tu juego qué jugadas son legales y **te dice qué variante es y qué opciones del solver le corresponden**.

1. Copia `KIT/codigo/plantilla-adaptador.mjs` como `KIT/mi-adaptador.mjs`. `KIT` es `docs/kit-ia-invencible`.
2. Cambia su `import` a `'./codigo/adapter.mjs'`.
3. Rellena las ocho funciones con llamadas a tu juego:

| Función | Qué devuelve |
|---|---|
| `create(me, op)` | Tu estado del juego con esas bolas y el turno de `me` |
| `owner(estado, nivel, fila, col)` | `'me'`, `'op'` o `null` |
| `lost(estado)` | Si quien mueve ya ha perdido antes de jugar |
| `placements(estado)` | Los estados que resultan de cada colocación legal |
| `lifts(estado)` | Los estados que resultan de cada subida legal |
| `canRecover(estado)` | Si quien acaba de mover aún puede recuperar |
| `canStop(estado)` | Si puede dejar de recuperar ya |
| `recoveries(estado)` | Los estados que resultan de recuperar cada bola permitida |

4. Ejecuta desde la raíz del proyecto. Suele tardar entre 10 y 20 segundos y muestra el progreso:

```bash
node KIT/codigo/compare-rules.mjs KIT/mi-adaptador.mjs
```

La línea `solver options` solo interesa si hay que calcular una tabla nueva; con las cuatro publicadas, ignórala.

Si tus reglas están en TypeScript, usa `npx tsx` en lugar de `node`. La primera vez puede descargar ese programa.

### Cómo leer el resultado

| Salida | Significado |
|---|---|
| `YOUR GAME PLAYS: {}` | Reglas estándar, R1-R11 |
| `YOUR GAME PLAYS: {"second":1}` | Esa variante; debajo están las opciones del solver |
| `NO VARIANT MATCHES` | Tu juego tiene un fallo o una regla propia. Imprime la variante más parecida y ejemplos de jugadas que faltan (`lacks`) o sobran (`adds`), escritas como `nivel fila columna` |

Para comprobar unas reglas concretas, añádelas al final: `… KIT/mi-adaptador.mjs '{"second":1}'`. Debe acabar en `different 0`.

### Consejos para rellenar la plantilla

- `'me'` es **un color fijo** durante toda la jugada. Muchos juegos cambian el turno al terminar; si usas el jugador actual en `owner`, saldrá al revés.
- En `create` hay que poner también las reservas: 15 menos las bolas del tablero.
- **Si una regla la aplica la interfaz y no el archivo de reglas, reprodúcela en el adaptador y anótalo.** Pasa a menudo con "pierde quien se queda sin reserva": si es así en tu juego, `lost` debe comprobar que la reserva sea 0. Haz lo mismo si el juego solo lo comprueba al pasar el turno, porque `create` monta la posición directamente.
- Si tu juego modifica el estado en el sitio, **copia el estado antes de probar cada acción**. Copiar es lento: descarta antes las casillas imposibles, o la comprobación tardará minutos.
- Si subir una bola necesita dos llamadas, primero elegir y luego mover, haz las dos dentro de `lifts`.

Hay dos ejemplos rellenos, según cómo sea tu juego:

- **Una clase que se modifica en el sitio** y devuelve `true` o `false`: [ejemplo/mi-adaptador.mjs](ejemplo/mi-adaptador.mjs).
- **Funciones que devuelven un estado nuevo**: el siguiente, para un juego con `state = {board, reserves, currentPlayer, phase, recovery}` en el que los colores son `L` y `D`:

```js
import {toMasks, toCoords} from './codigo/adapter.mjs';
import * as reglas from '../../src/game/rules.ts';
import {getCell, setCell} from '../../src/game/board.ts';

const CASILLAS = Array.from({length: 30}, (_, i) => toCoords(i));    // {level, row, col}
const contar = (m) => CASILLAS.filter((_, i) => (m >> i) & 1).length;
const valido = (r) => (r.error ? [] : [r.state]);

const game = {
  create(me, op) {
    let board = reglas.initialState().board;
    CASILLAS.forEach((c, i) => {
      if ((me >> i) & 1) board = setCell(board, c, 'L');
      else if ((op >> i) & 1) board = setCell(board, c, 'D');
    });
    return {...reglas.initialState(), board, currentPlayer: 'L',
            reserves: {L: 15 - contar(me), D: 15 - contar(op)}};
  },
  owner: (s, level, row, col) => ({L: 'me', D: 'op'})[getCell(s.board, {level, row, col})] ?? null,
  lost: (s) => s.reserves.L === 0,           // en ese juego lo decide la interfaz
  placements: (s) => reglas.validReserveDestinations(s.board)
      .flatMap((c) => valido(reglas.placeFromReserve(s, c))),
  lifts: (s) => CASILLAS.flatMap((origen) => {
    const elegido = reglas.selectMoveSource(s, origen);
    if (elegido.error) return [];
    return reglas.validMoveDestinations(s.board, origen)
        .flatMap((c) => valido(reglas.movePiece(elegido.state, c)));
  }),
  canRecover: (s) => s.phase === 'recover',
  canStop: (s) => s.recovery.removedSoFar >= s.recovery.minRequired,
  recoveries: (s) => reglas.recoverablePositions(s.board, 'L')
      .flatMap((c) => valido(reglas.recoverPiece(s, c)))
};
// ...y debajo, la parte 2 de la plantilla sin cambios.
```
