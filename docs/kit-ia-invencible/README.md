# IA invencible para el Pylos de Antonio

Antonio: aquí tienes la IA completa y **ya calculada**. No hay que entrenar nada ni usar un ordenador: todo se hace desde el móvil, con la pestaña **Code** de la app de Claude.

Esta carpeta es el material de trabajo de Claude. La guía para empezar, paso a paso, está en la [portada del repositorio](https://github.com/gabriel-klettur/pylos-ia-kit#readme).

## La idea en un minuto

Una IA normal piensa unas cuantas jugadas por delante y estima quién va mejor. Puede ser fuerte, pero siempre se la puede vencer.

Pylos es lo bastante pequeño para hacer algo mejor: calcular **todas** las posiciones posibles y guardar el resultado en una tabla. Ese cálculo ya está hecho y publicado en internet. La IA solo tiene que mirar en ella qué jugada es la mejor. No es una red neuronal ni ha aprendido jugando: conoce el resultado exacto de cada posición.

```
tu juego ──► cliente.mjs ──► worker.mjs ──► tabla publicada
   ▲                             │          el móvil solo lee
   └──────── mejor jugada ◄──────┘          unos MB por partida
```

## Qué significa "invencible"

Depende de las reglas de tu juego. Está calculado, no es una opinión:

| En tu juego… | Con juego perfecto… | Tu IA… |
|---|---|---|
| cuentan cuadrados **y líneas**, y es **obligatorio** recuperar 1 o 2 bolas | empate | no pierde con ningún color |
| cuentan cuadrados y líneas, y recuperar es **opcional** (0, 1 o 2) | pierde quien empieza, en 46 jugadas | no pierde nunca si juega **segunda** |
| **solo** cuentan los cuadrados, sea obligatorio u opcional recuperar | pierde quien empieza, en 40 jugadas | no pierde nunca si juega **segunda** |

Hay una tabla para cada uno de estos casos. Si no sabes cuál es el tuyo, la tarea 1 lo averigua. Otras variantes están en el apartado 1.2 de [1-REGLAS-Y-MODELO.md](1-REGLAS-Y-MODELO.md).

En los dos últimos casos, si la IA empieza, solo la puede vencer un rival que juegue decenas de turnos sin un solo error. Si quieres una garantía total, haz que en el nivel invencible empiece siempre la persona.

En cuanto el rival comete un error decisivo, la IA lo aprovecha y gana. En las pruebas, con las reglas de la primera fila, ganó las 60 partidas contra jugadas al azar y las 24 contra un buscador.

## Qué hay en la carpeta

| Archivo | Para qué |
|---|---|
| [1-REGLAS-Y-MODELO.md](1-REGLAS-Y-MODELO.md) | Reglas exactas, variantes y cómo se representa el tablero |
| [2-COMO-FUNCIONA-LA-IA.md](2-COMO-FUNCIONA-LA-IA.md) | Explicación completa de la IA, pieza a pieza |
| [3-PLAN-DE-TRABAJO.md](3-PLAN-DE-TRABAJO.md) | **Las tareas**, en orden, cada una con su comprobación |
| `ESTADO.md` | Lo que ya está hecho y decidido. Lo crea la tarea 0 |
| `comprobar.html` | Página para probar la IA y las tablas desde el móvil |
| `tareas.html` | Botones que abren cada tarea en la app de Claude |
| [codigo/](codigo/) | Código listo para copiar, sin dependencias |
| [ejemplo/](ejemplo/) | Un juego completo con la IA conectada: para jugar y para copiar la integración |

| Código | Función |
|---|---|
| `cliente.mjs` | Lo único que llama tu interfaz: `iniciarIA`, `pedirJugada` y `cancelar` |
| `panel.mjs` | Enseña en pantalla qué hace la IA si la dirección acaba en `#ia` |
| `tablas.mjs` | Dónde está publicada la tabla de cada variante |
| `worker.mjs` | Ejecuta la IA sin bloquear la interfaz |
| `adapter.mjs` | Traduce entre tu tablero y el de la IA |
| `core.mjs` | Reglas y generador de jugadas |
| `index.mjs` | Convierte una posición en su número de byte en la tabla |
| `tablebase.mjs` | Lee la tabla por HTTP, solo los trozos necesarios |
| `player.mjs` | Elige la jugada perfecta |
| `engine.mjs` | Buscador de reserva, para cuando no hay tabla |
| `levels.mjs` | Niveles de dificultad |

Lo demás lo usa Claude en su máquina de la nube:

| Código | Función |
|---|---|
| `captura.mjs` | Abre el juego en Chrome con tamaño de móvil y hace una captura |
| `traer-tabla.sh` | Descarga una tabla para las comprobaciones |
| `plantilla-adaptador.mjs`, `compare-rules.mjs` | Detectan qué reglas usa tu juego |
| `selftest.mjs`, `verify.mjs`, `match.mjs`, `open-table.mjs`, `serve.mjs` | Comprobaciones y servidor local |
| `api.mjs` | La IA como servicio HTTP, para juegos que no están en JavaScript |
| `pylos_solver.cpp`, `pack.mjs` | Calculan y comprimen una tabla. Solo hacen falta si las reglas son otras |

## Tres avisos importantes

1. **La tabla solo vale para las reglas con las que se calculó.** Las lleva apuntadas dentro, y el código avisa si no coinciden con las de tu juego. Por eso la tarea 1, averiguar tus reglas exactas, va antes que nada.
2. **No hay que reescribir el código del kit "para adaptarlo al estilo del proyecto".** Está comprobado tal cual. Se adapta el juego por fuera, con `adapter.mjs`.
3. **El juego necesita empate por repetición.** Dos jugadores perfectos pueden repetir posiciones sin fin. Lo habitual es declarar empate a la tercera repetición.
