# 3. Plan de trabajo desde el móvil

Once tareas cortas, de la 0 a la 10, en orden. Cada una tiene un objetivo, unos pasos y una comprobación con la salida que debe dar.

Se pueden hacer de dos formas, siempre desde la pestaña **Code** de la app de Claude:

- **Todo seguido**, con `/tarea todo`. Claude encadena las tareas y crea un solo pull request al final. Es lo normal.
- **De una en una**, con `/tarea 3` o el número que toque, una por conversación. Sirve para repetir una parte o si algo se complica.

Claude trabaja en una máquina en la nube, sube los cambios a GitHub y Antonio los ve en su móvil cuando los fusiona.

## Normas

Estas normas son para Claude y valen en todas las tareas:

1. Antonio es el dueño del proyecto. Las reglas del juego, lo que se publica y lo que se borra lo decide él: pregúntale.
2. **Antonio solo tiene un iPhone.** No puede ejecutar comandos, abrir `localhost` ni ver la consola del navegador. Todos los comandos los ejecutas tú. Solo ve el juego en su dirección pública, después de fusionar los cambios.
3. Contesta corto: el resultado primero, sin tablas anchas ni bloques largos de código. Haz las preguntas de una en una, con opciones numeradas. Escribe los enlaces completos para que pueda tocarlos.
4. **Toca solo la IA**, que es lo que Antonio quiere mejorar. No cambies las reglas, el diseño, los textos ni otras partes del juego. Añade únicamente lo que la IA necesita: su conexión, el selector de quién empieza y el de nivel, el aviso cuando juega sin tabla y el empate por repetición. Usa para ellos el estilo que ya tiene el juego. Si ves otra cosa mejorable, dila en una frase y no la toques. Si es una tarea suelta, no empieces la siguiente.
5. No modifiques los archivos del kit. Cópialos tal cual. Si crees que uno tiene un fallo, demuéstralo con una comprobación que falle y pregunta antes de tocarlo.
6. No conviertas el kit a TypeScript ni a otro estilo. Si el proyecto usa TypeScript, importa los `.mjs` directamente (`allowJs: true`) o añade un archivo de tipos aparte.
7. No recortes la lista de jugadas ni añadas azar para "dar variedad".
8. Una tarea está terminada cuando su comprobación da una de las salidas esperadas. Di siempre qué ha salido de verdad. Si no coincide, dilo; no la des por buena. Si solo falta algo que Antonio tiene que mirar en su móvil, apúntala como `3 (falta que Antonio confirme …)`: **no bloquea la siguiente**, que empieza preguntándoselo.
9. No subas tablas a Git. Los archivos `.bin` se descargan fuera del proyecto, con `traer-tabla.sh`.
10. Si Antonio ya ha contestado algo en "Decisiones de Antonio" de `ESTADO.md`, no se lo vuelvas a preguntar. Lo apuntado como `supuesto` no es una respuesta. Si puedes terminar la tarea sin su respuesta, termínala, haz una sola pregunta al final y apunta la respuesta cuando llegue. Espera solo cuando la tarea dependa de ella.
11. `KIT/ejemplo/` es un juego completo con la IA conectada. Úsalo como modelo en las tareas 1 y 6-9, sin copiar sus reglas.

### Antonio usa un iPhone

La app de Claude exige iOS 18, así que su Safari es la versión 18 o una posterior. La IA, el panel y las tablas ya están probados con ese motor. Lo que tú añadas al juego, no: `captura.mjs` usa Chrome. Por eso:

- Usa botones y listas normales (`<button>`, `<select>`). En iPhone, un `<div>` o `<span>` sin `cursor: pointer` puede no responder al toque.
- Pon letra de 16 píxeles o más en `<select>` e `<input>`. Con menos, Safari amplía la página al tocarlos.
- No dependas de pasar el ratón por encima, del doble clic ni de arrastrar.
- No uses funciones recientes de JavaScript o CSS sin comprobar que Safari 18 las tiene.
- No fijes nada al borde inferior sin `env(safe-area-inset-bottom)`: ahí está la barra de inicio del iPhone.

Cuando le mandes a mirar algo:

- Safari puede enseñar la versión anterior hasta diez minutos después de publicar. Dile que abra el juego en una **pestaña privada** si no ve los cambios.
- Los ajustes de GitHub Pages no están en la app de GitHub. Si el enlace se le abre en esa app, tiene que copiarlo y pegarlo en Safari.

### Al empezar cada tarea

1. Lee `KIT/ESTADO.md`. Si la tarea anterior no figura, avisa a Antonio: quizá falta fusionar su pull request.
2. Trabaja sobre la última versión de la rama principal.

### Al terminar cada tarea

1. Actualiza `KIT/ESTADO.md` con las decisiones, los comandos usados y el número de tarea.
2. Haz commit, sube la rama y crea el pull request. No lo fusiones si Antonio no te lo pide.
3. Escribe a Antonio, en menos de diez líneas: qué has hecho, qué ha salido en la comprobación, el enlace al pull request y qué tiene que mirar en el móvil al fusionarlo. Si no hay nada que mirar, díselo.

En los comandos, `KIT` es `docs/kit-ia-invencible`. Se ejecutan desde la raíz del proyecto.

### Si haces todo seguido

En este modo, este apartado manda sobre las demás normas y sobre lo que diga cada tarea.

1. Usa una sola rama. Después de **cada** tarea, ejecuta su comprobación, actualiza `ESTADO.md`, haz commit y sube la rama: si la conversación se corta, no se pierde nada. Crea el pull request una sola vez, al final.
2. Una comprobación que falla se arregla antes de seguir. Si no lo consigues en dos intentos, para y cuéntaselo a Antonio.
3. **Para y pregunta solo en estos casos:**
   - No hay ningún juego de Pylos en el repositorio.
   - El juego no tiene 15 bolas por jugador y una base de 4×4 (tarea 1).
   - Las reglas detectadas no tienen tabla, o sale `NO VARIANT MATCHES` (tarea 2).
4. En lo demás, elige tú y apúntalo en "Decisiones de Antonio" como `supuesto`:
   - Reglas: las que ya tiene el juego, si hay tabla para ellas. No las cambies.
   - La persona empieza y puede elegir jugar segunda. Si había modo para dos personas, se conserva.
   - Los cuatro niveles, con Fácil, Medio, Difícil e Invencible, y este último por defecto.
   - La IA antigua se desconecta, pero **no se borra** hasta que Antonio lo confirme.
   - Publicación: si el juego no está publicado, prepáralo para GitHub Pages. Si el repositorio es privado, no pares: prepáralo igual y pon como primer paso del mensaje final que elija entre hacerlo público o conectar Vercel, Netlify o Cloudflare Pages.
5. Lo que se mira en el móvil lo hace Antonio después de fusionar, con el mensaje final. No hace falta que abra `comprobar.html` (tarea 5): el panel de su propio juego ya lo prueba.
6. Mensaje final, en menos de quince líneas: qué funciona ya y qué ha salido en las comprobaciones; el enlace al pull request; lo que tiene que tocar él, en orden; y lo que has supuesto, para que diga si quiere cambiar algo. El orden es:
   - Si el juego **no se compila**: fusionar y después activar GitHub Pages, si hace falta.
   - Si **se compila**: primero elegir **GitHub Actions** en los ajustes de Pages y después fusionar.
   - En los dos casos, al final: abrir el juego con `#ia` y jugar dos partidas, una empezando cada uno.

   Escribe los enlaces completos. Si con sus reglas pierde quien empieza (apartado 1.2 de `1-REGLAS-Y-MODELO.md`), dilo en una frase: cuando empieza la IA, el panel puede decir que perdería ante un rival perfecto, y es normal.

### Ver el juego desde la nube

Claude no puede enseñar a Antonio una página sin publicar, pero sí puede verla él mismo. Este comando la abre en Chrome con tamaño de móvil, hace una captura y escribe el panel de la IA y los errores:

```bash
node KIT/codigo/captura.mjs index.html /tmp/captura.png --tablas ~/pylos-tablas/NOMBRE
```

- En vez de `index.html` puede ir cualquier ruta del proyecto o la URL del servidor de desarrollo, por ejemplo `http://127.0.0.1:5173/`.
- `--tablas` es la carpeta de la tabla. Hace falta porque la nube no puede entrar en `github.io`, donde está publicada. El móvil de Antonio sí puede. **La máquina puede ser nueva en cada conversación:** si la carpeta no existe, ejecuta antes `bash KIT/codigo/traer-tabla.sh NOMBRE`. El nombre está en `ESTADO.md` a partir de la tarea 5.
- `--js "código"` ejecuta algo en la página antes de la captura. Admite `await`, y el valor de la última línea se escribe en la salida. Para algo largo, guárdalo en un archivo y usa `--js "$(cat /tmp/prueba.js)"`. Por ejemplo, tocar una casilla y esperar la respuesta de la IA:

  ```js
  document.querySelector('#casilla-0-1-1').click();
  await new Promise((listo) => addEventListener('pylos-ia', listo, {once: true}));
  document.querySelector('#estado').textContent
  ```

Después abre la captura con la herramienta de lectura y mírala.

## Resumen

| # | Tarea | Qué hace Antonio |
|---|---|---|
| 0 | Reconocer el proyecto | Contestar preguntas |
| 1 | Averiguar las reglas exactas | — |
| 2 | Decidir y corregir las reglas | Decidir |
| 3 | Publicar el juego | Tocar un ajuste en GitHub |
| 4 | Copiar el código de la IA | — |
| 5 | Elegir y comprobar la tabla | Abrir la página de comprobación |
| 6 | Conectar la IA | Mirar el panel en el móvil |
| 7 | Que la IA juegue | Jugar dos partidas |
| 8 | Empate por repetición | — |
| 9 | Niveles de dificultad | Probar los niveles |
| 10 | Comprobación final | Repasar la lista |

---

## Tarea 0. Reconocer el proyecto

**Objetivo:** saber cómo es el juego antes de tocar nada.

1. Si en el repositorio no hay ningún juego de Pylos, para y pregunta a Antonio:
   1. ¿Tienes el código en otro sitio? Que lo pegue o lo adjunte en el chat y lo guardas en el proyecto.
   2. ¿Empezamos desde el juego de ejemplo del kit? Copia `KIT/ejemplo/` a la raíz y corrige las rutas de `import`.
2. Si el juego **no** está hecho en JavaScript o TypeScript, lee antes el apartado "Si tu juego no está en JavaScript", al final de este documento.
3. Busca y anota la ruta de los archivos que contienen: el estado del juego, la función que coloca una bola, la que sube una bola, la que recupera bolas, la que decide el fin de la partida y la IA actual, si existe.
4. Crea `KIT/ESTADO.md` con esta plantilla rellena. Pregunta a Antonio las decisiones que ya pueda tomar:

   ```markdown
   # Estado
   Escribe "no hay" en lo que no exista.

   - Tareas hechas: 0
   - Tecnología (lenguaje, framework, empaquetador):
   - Archivo del estado y forma del tablero:
   - Archivo de reglas:
   - Dónde se decide el fin de la partida:
   - Cómo se representa la reserva:
   - IA actual (archivo y cómo se llama):
   - Carpeta de la IA nueva (tarea 4):
   - Reglas detectadas (tarea 1):
   - Reglas definitivas (tarea 2):
   - Dirección pública del juego (tarea 3):
   - Nombre de la tabla (tarea 5):
   - Dudas para Antonio:

   ## Decisiones de Antonio
   - ¿Son correctas las reglas detectadas? (tarea 2):
   - ¿Quién empieza y con qué color juega la persona? (tarea 7):
   - Si el juego era para dos personas, ¿se conserva ese modo? (tarea 7):
   - Dónde se publica el juego (tarea 3):
   - Niveles que se muestran y nivel por defecto (tarea 9):
   - ¿Se borra la IA antigua? (tarea 9):
   ```

**Comprobación:**

```bash
node KIT/codigo/selftest.mjs
```

La última línea es `ALL OK`.

---

## Tarea 1. Averiguar las reglas exactas

**Objetivo:** saber qué variante juega tu versión. La tabla depende de esto.

1. Comprueba que hay 15 bolas por jugador y una base de 4×4. **Si no, para: el kit no sirve sin cambios.**
2. Busca dónde se decide el fin de la partida, **también en la interfaz**, no solo en el archivo de reglas. Anota qué pasa cuando le toca mover a quien no tiene reserva.
3. Crea `KIT/mi-adaptador.mjs` siguiendo el apartado 1.7 de `1-REGLAS-Y-MODELO.md`, que incluye un ejemplo relleno. Llama a las funciones del juego. La única excepción son las reglas que aplica la interfaz: esas reprodúcelas en el adaptador y anótalo en `ESTADO.md`.

**Comprobación** (con `npx tsx` en lugar de `node` si las reglas están en TypeScript):

```bash
node KIT/codigo/compare-rules.mjs KIT/mi-adaptador.mjs
```

La tarea está terminada en cualquiera de estos dos casos:

- Sale `YOUR GAME PLAYS: …`. Copia en `ESTADO.md` esa línea.
- Sale `NO VARIANT MATCHES` y has comprobado, con los ejemplos que imprime, que el adaptador es correcto y la diferencia está en el juego. Copia los ejemplos en `ESTADO.md`.

Si sale `fill in …`, falta rellenar esa función. No bajes el número de posiciones: con pocas, dos variantes distintas parecen iguales.

---

## Tarea 2. Decidir y corregir las reglas

**Objetivo:** fijar las reglas definitivas **antes** de elegir la tabla. Si cambian después, hará falta otra.

1. Explica a Antonio el resultado de la tarea 1 en palabras normales. Si no son las reglas estándar, **pregúntale** si son las que quiere y espera su respuesta. No lo decidas tú. En concreto:

   | Resultado de la tarea 1 | Qué preguntar |
   |---|---|
   | `{}` | Nada. Son las reglas estándar: díselo y sigue |
   | contiene `"lines":false` | ¿Es a propósito que las líneas no cuenten? |
   | contiene `"optional":true` | ¿Es a propósito que se pueda no recuperar? Cambia quién gana en teoría |
   | contiene `"second":1` | Casi seguro es un fallo. Proponer corregirlo |
   | contiene `"second":2` | ¿Es a propósito que la segunda bola no pueda ser una recién liberada? |
   | contiene `"zeroLoses":false` | ¿Es a propósito que se pueda seguir sin reserva? |
   | `NO VARIANT MATCHES` | Contar los ejemplos y preguntar qué debe pasar en cada uno |

   Hay cuatro tablas ya calculadas: las reglas estándar, solo cuadrados, y esas mismas dos con recuperación opcional. Si las reglas de Antonio son otras, **dile que elegir una de esas cuatro evita tener que calcular una tabla nueva**, que desde el móvil es lo más incómodo de todo el plan.

   Si Antonio quiere conservar una regla que no es ninguna variante del kit, para: habría que modificar `core.mjs` y el solver a la vez, y eso queda fuera de este plan.

2. Si hay que corregir, cambia solo el archivo de reglas, con el cambio más pequeño posible.
3. Deja el fin de la partida en un único sitio, usado por la interfaz y por la IA. Si estaba solo en la interfaz, muévelo al archivo de reglas y actualiza el adaptador.

**Comprobación:** repite el comando de la tarea 1. Debe salir `YOUR GAME PLAYS:` con las reglas acordadas. Las pruebas que ya tuviera el proyecto deben seguir pasando. Apunta en `ESTADO.md` las reglas definitivas.

En el resto del plan, **"tus reglas"** es el texto entre llaves que ha salido aquí.

---

## Tarea 3. Publicar el juego

**Objetivo:** que Antonio tenga una dirección para abrir el juego en su móvil y ver cada cambio.

Si el juego ya está publicado y se actualiza solo al fusionar cambios, anota la dirección en `ESTADO.md` y pasa a la comprobación. Si no, usa GitHub Pages, que es gratis con repositorios **públicos**. Si el repositorio es privado, pregunta a Antonio qué prefiere: hacerlo público, o conectar el repositorio desde la web de Vercel, Netlify o Cloudflare Pages.

**Si el juego funciona sin compilar** (HTML y JavaScript directos):

1. Crea un archivo vacío `.nojekyll` en la raíz y comprueba que `index.html` está también en la raíz.
2. Pide a Antonio que fusione el pull request y que haga esto una sola vez en el navegador del móvil:
   1. Abrir `https://github.com/USUARIO/REPOSITORIO/settings/pages`.
   2. En **Source**, elegir **Deploy from a branch**.
   3. En **Branch**, elegir la rama principal y la carpeta **/ (root)**. Tocar **Save**.

**Si hay que compilarlo** (Vite, React y similares):

1. Haz que las rutas sean relativas. En Vite, `base: './'`.
2. Crea `.github/workflows/pages.yml`. Cambia `dist` si la compilación deja los archivos en otra carpeta:

   ```yaml
   name: Publicar
   on:
     push:
       branches: [main]
   permissions:
     contents: read
     pages: write
     id-token: write
   jobs:
     publicar:
       runs-on: ubuntu-latest
       environment:
         name: github-pages
       steps:
         - uses: actions/checkout@v7
         - uses: actions/setup-node@v7
           with:
             node-version: 22
         - run: npm ci && npm run build
         - uses: actions/upload-pages-artifact@v5
           with:
             path: dist
         - uses: actions/deploy-pages@v5
   ```

3. Pide a Antonio que, **antes de fusionar**, abra `https://github.com/USUARIO/REPOSITORIO/settings/pages` y elija **GitHub Actions** en **Source**.
4. Si GitHub rechaza la subida porque la app no tiene permiso para crear *workflows*, da a Antonio el enlace `https://github.com/USUARIO/REPOSITORIO/new/main?filename=.github/workflows/pages.yml` y el contenido, para que lo pegue él.

Escribe los enlaces con el usuario y el repositorio reales. La dirección será `https://USUARIO.github.io/REPOSITORIO/` y tarda uno o dos minutos en actualizarse después de cada fusión.

**Comprobación:** `captura.mjs` abre el juego sin errores, y Antonio confirma que lo ve en su móvil. Apunta la dirección en `ESTADO.md`.

---

## Tarea 4. Copiar el código

**Objetivo:** tener la IA dentro del proyecto.

1. Copia de `KIT/codigo/` a la carpeta de código, por ejemplo `src/ia-perfecta/`, estos once archivos sin cambiarlos: `cliente.mjs`, `worker.mjs`, `panel.mjs`, `tablas.mjs`, `adapter.mjs`, `core.mjs`, `index.mjs`, `tablebase.mjs`, `player.mjs`, `engine.mjs` y `levels.mjs`.
2. Deben quedar juntos en la misma carpeta: se importan entre sí con `./`.
3. No borres todavía la IA antigua.

**Comprobación:** el proyecto se sigue compilando (`npm run build` o equivalente) o, si no se compila, `captura.mjs` lo abre con `errores: 0`. Además, este comando no muestra ninguna diferencia:

```bash
for f in src/ia-perfecta/*.mjs; do cmp "$f" "KIT/codigo/$(basename "$f")"; done
```

---

## Tarea 5. Elegir y comprobar la tabla

**Objetivo:** saber qué tabla corresponde a tus reglas y comprobar que funciona. Las tablas ya están calculadas y publicadas: no hay que subir nada.

| Tus reglas (tarea 2) | NOMBRE |
|---|---|
| `{}` | `estandar` |
| `{"lines":false}` | `solo-cuadrados` |
| `{"optional":true}` | `opcional` |
| `{"lines":false,"optional":true}` | `solo-cuadrados-opcional` |
| Cualquier otra | No está calculada. Lee el **anexo** del final |

1. Descarga la tabla en la máquina de la nube, fuera del proyecto:

   ```bash
   bash KIT/codigo/traer-tabla.sh NOMBRE
   ```

   Debe acabar en `OK` y la carpeta. Pesa entre 100 y 325 MB. Si otro día la máquina es nueva, repite este comando.

2. Compruébala. Los tres comandos pueden ir a la vez:

   ```bash
   node KIT/codigo/selftest.mjs ~/pylos-tablas/NOMBRE
   node KIT/codigo/verify.mjs ~/pylos-tablas/NOMBRE
   node KIT/codigo/match.mjs ~/pylos-tablas/NOMBRE 10 search
   ```

3. Pide a Antonio que abra en el móvil <https://gabriel-klettur.github.io/pylos-ia-kit/docs/kit-ia-invencible/comprobar.html> y toque **Empezar**. Eso prueba las tablas publicadas con su teléfono y su conexión.

**Comprobación:**

- `selftest` termina en `ALL OK`. Si la tabla no es la estándar, avisa de que usa otras reglas; es normal.
- `verify` dice `inconsistent 0`. Con las tablas que no son `estandar` acaba en `first player LOSES in …`: es el resultado teórico correcto, no un fallo.
- `match` muestra `"loss":0` en `first` y en `second`.
- En el móvil de Antonio sale **TODO CORRECTO**. Si no, que toque **Copiar resultado** y lo pegue en el chat.

Apunta el nombre de la tabla en `ESTADO.md`.

---

## Tarea 6. Conectar la IA

**Objetivo:** que el juego abra la tabla y el panel lo confirme en el móvil.

1. Arranca la IA una sola vez, al cargar el juego:

   ```js
   import './ia-perfecta/panel.mjs';   // antes que nada: enseña el estado de la IA si la dirección acaba en #ia
   import { iniciarIA, pedirJugada, cancelar } from './ia-perfecta/cliente.mjs';
   import { urlTabla } from './ia-perfecta/tablas.mjs';

   const REGLAS = {};                  // tus reglas, las de ESTADO.md

   iniciarIA(urlTabla(REGLAS), REGLAS);
   ```

   No hace falta esperar a que termine para pintar el juego: `pedirJugada` ya espera por su cuenta.

2. Pide jugadas con `await pedirJugada(me, op, { seen, level })`, siempre dentro de `try/catch`. Devuelve la respuesta descrita en el apartado 2.7 de `2-COMO-FUNCIONA-LA-IA.md`, o `null` si se llamó a `cancelar()` antes de que llegara.

Pon siempre `REGLAS`. Si algún día cambian las reglas del juego y no la tabla, la IA lo detectará en vez de jugar mal.

`panel.mjs` es la consola de Antonio. Con `#ia` al final de la dirección aparece una línea abajo del todo. Al tocarla se ve el estado de la tabla, la última jugada, los errores y un botón para copiarlo todo y pegárselo a Claude. Sin `#ia` no se ve nada.

**Comprobación:** en la nube, con la tabla de la tarea 5:

```bash
node KIT/codigo/captura.mjs index.html /tmp/captura.png --tablas ~/pylos-tablas/NOMBRE
```

El panel debe decir `Tabla abierta: la IA juega perfecto`, con `errores: 0`. Al fusionar, Antonio abre su dirección con `#ia` al final y ve lo mismo.

---

## Tarea 7. Que la IA juegue

**Objetivo:** jugar una partida completa contra la IA.

1. Convierte el tablero con `toMasks(getCell, turno)`, de `adapter.mjs`. `getCell(nivel, fila, col)` debe devolver el dueño de la bola o `null`, y `turno` es el jugador al que le toca, es decir, la IA.
2. Pide la jugada con `pedirJugada(me, op, { seen })`.
3. Si la respuesta es `null`, se canceló: no hagas nada. Si no tiene `dest`, la IA no puede mover y ha perdido. Si la promesa falla, avisa al jugador de que recargue la página.
4. Traduce con `toUiMove(respuesta)`, que devuelve `{kind, src, dest, recover}` en coordenadas.
5. Aplica la jugada con **las mismas funciones de reglas que usa el jugador humano**: colocar o subir, y después retirar las bolas de `recover` **en ese orden**.
6. Si retira solo una bola y tu juego espera una segunda, cierra la fase de recuperación automáticamente. Es un fallo habitual: la partida se queda bloqueada.
7. Guarda lo que deja la IA: `seen.push(op + ',' + respuesta.balls)`, con el `op` del paso 1, de antes de mover. Vacíalo en cada partida nueva.
8. Llama a `cancelar()` al empezar partida nueva, al deshacer y al salir de la pantalla.
9. Si hay botón de deshacer, tiene que volver a **la última vez que le tocaba a la persona**: quita su jugada y la respuesta de la IA, y deja `seen` como estaba entonces. Si no hay ninguna, no hace nada. Un "deshacer" de un solo paso dejaría el turno en la IA y la partida parada.
10. Bloquea el tablero mientras la IA piensa.
11. Añade un selector para que la persona elija si empieza o juega segunda. Si el juego era para dos personas, pregunta a Antonio si quiere conservar ese modo.
12. Deja fija esta comprobación después de aplicar cada jugada de la IA. En el `catch`, escribe el error con `console.error`: así también sale en el panel:

    ```js
    const real = toMasks(getCell, IA).me;
    if (real !== respuesta.balls) throw new Error(`tablero ${real}, esperado ${respuesta.balls}`);
    ```

Todo esto está hecho en `KIT/ejemplo/ui.js` y `KIT/ejemplo/jugada-ia.js`. La única excepción es la respuesta sin `dest`: en el ejemplo no puede darse, porque sus reglas ya terminan la partida cuando alguien se queda sin reserva.

**Comprobación:** con `captura.mjs --js` pulsa casillas hasta que la IA responda varias veces. `errores: 0`, el panel solo cuenta jugadas `table` y la captura muestra el tablero bien. Después de fusionar, Antonio juega dos partidas en el móvil con `#ia`, una empezando él y otra empezando la IA, y le deja formar al menos un cuadrado. Si algo falla, que toque la línea de abajo y después **Copiar para Claude**.

---

## Tarea 8. Empate por repetición

**Objetivo:** que ninguna partida sea infinita.

1. Cada vez que pase el turno, con las bolas ya recuperadas, cuenta cuántas veces ha aparecido la posición con el mismo jugador al turno. El código está en el apartado 2.9 de `2-COMO-FUNCIONA-LA-IA.md`.
2. A la tercera, termina la partida en empate y muéstralo.
3. Reinicia el contador en cada partida nueva y descuenta al deshacer.

**Comprobación:** una prueba automática que repita una misma posición tres veces y espere empate. Con jugadas reales es muy laborioso: basta con que la prueba deshaga a mano la jugada en el tablero, en la reserva y en el turno, y la repita.

---

## Tarea 9. Niveles de dificultad

**Objetivo:** que el jugador pueda elegir.

1. Añade un selector con `easy`, `medium`, `hard` e `invincible`, con los nombres que quiera Antonio. Los controles que añadas deben medir al menos 44 píxeles de alto. No cambies los que ya había.
2. Pasa el nivel elegido a `pedirJugada(..., { level })`. El cambio puede aplicarse en la siguiente jugada; no hace falta empezar otra partida.
3. Si con tus reglas pierde quien empieza (apartado 1.2 de `1-REGLAS-Y-MODELO.md`), pregunta a Antonio si en el nivel invencible debe empezar siempre la persona.
4. Si en alguna jugada del nivel invencible `source` no es `table`, avisa al jugador de que la IA juega sin conexión y puede fallar.
5. Borra la IA antigua y todo lo que solo usaba ella: libros de aperturas, opciones avanzadas, azar en la apertura. Enseña antes la lista de archivos a Antonio y espera su confirmación.

**Comprobación:** el juego se compila o se abre sin errores y la IA responde en los cuatro niveles. Haz **una captura por nivel**, porque el panel suma las jugadas de todos desde que se abrió la página. En `invincible` todas deben ser `table`; en los demás es normal ver `search` y `random`.

---

## Tarea 10. Comprobación final

Ejecuta todo seguido, poniendo el nombre de tu tabla en lugar de `NOMBRE` y tus reglas en lugar de `'{}'`, y resume la salida en `ESTADO.md`:

```bash
bash KIT/codigo/traer-tabla.sh NOMBRE
node KIT/codigo/compare-rules.mjs KIT/mi-adaptador.mjs '{}'
node KIT/codigo/verify.mjs ~/pylos-tablas/NOMBRE
node KIT/codigo/match.mjs ~/pylos-tablas/NOMBRE 20 random
node KIT/codigo/match.mjs ~/pylos-tablas/NOMBRE 12 search
```

| Resultado | Esperado |
|---|---|
| `compare-rules` | `different 0` |
| `verify` | `inconsistent 0` |
| `match` | `"loss":0` jugando primero y segundo |

Si con tus reglas pierde quien empieza (apartado 1.2), una derrota de la IA jugando **primera** sería teóricamente posible contra un rival perfecto. Jugando segunda no puede ocurrir.

Lista para Antonio, en el móvil y con `#ia` en la dirección. Pregúntale los puntos de uno en uno:

- [ ] Una partida completa empezando la IA y otra empezando él.
- [ ] Partida nueva mientras la IA piensa: no aparece ninguna jugada antigua.
- [ ] Si hay botón de deshacer: usarlo, también mientras la IA piensa: vuelve a tocarle a él y la partida sigue.
- [ ] Con el modo avión activado a mitad de partida: la IA sigue jugando, y el juego y la línea de abajo avisan de que no es invencible.
- [ ] La pantalla no se congela mientras la IA piensa y los botones se pulsan bien con el dedo.

---

## Opcional. Tener tu propia copia de las tablas

El juego lee las tablas publicadas en `gabriel-klettur.github.io`. Si Antonio no quiere depender de esa cuenta, puede copiarlas a la suya sin descargar nada:

1. En el navegador del móvil, abrir <https://github.com/gabriel-klettur/pylos-ia-tablas/fork> y tocar **Create fork**.
2. En el repositorio nuevo, abrir **Settings → Pages** y elegir la rama `main` y la carpeta **/ (root)**, como en la tarea 3.
3. Pedir a Claude que cambie `SITIO` en `tablas.mjs`, el del juego y el del kit, por `https://USUARIO.github.io/pylos-ia-tablas`. Es la única línea del kit que se puede tocar.

Para probarla: `…/comprobar.html?sitio=https://USUARIO.github.io/pylos-ia-tablas`.

---

## Si tu juego no está en JavaScript

El kit necesita un navegador o Node.js. Para Unity, Godot, Python y demás hay dos caminos:

- **Usar el kit como servicio.** `node KIT/codigo/api.mjs CARPETA_DE_LA_TABLA 8790` contesta por HTTP a `GET /move?me=65811&op=236` y a `GET /results?me=…&op=…`. Necesita un servidor propio donde ejecutarlo, y no tiene ninguna protección: no lo abras a internet tal cual.
- **Traducir el código.** Traduce `core.mjs`, `index.mjs`, `tablebase.mjs` y `player.mjs`, unas 360 líneas, **en ese orden**. No pases al siguiente hasta que el anterior dé los mismos resultados que las listas de `selftest.mjs`. Usa enteros sin signo de 32 bits para las máscaras y de 64 para el índice.

---

## Anexo. Si tus reglas no tienen tabla

Las cuatro tablas publicadas cubren los casos normales. Si aun así Antonio quiere otras reglas, la salida más cómoda es **pedírsela a quien le pasó este kit**, enviándole la línea `YOUR GAME PLAYS: …` de la tarea 2. En un ordenador son unos minutos de cálculo, y después se publica en un repositorio aparte: el de las cuatro tablas ya roza el límite de 1 GB de GitHub Pages.

También se puede calcular en la máquina de la nube, que tiene compilador y memoria de sobra. **Este camino no se ha probado de principio a fin**: el cálculo sí, pero no la subida de una tabla de cientos de megas desde la nube.

1. Compila y prueba con las reglas infantiles, cuyo resultado se conoce:

   ```bash
   mkdir -p ~/solver && cp KIT/codigo/pylos_solver.cpp ~/solver && cd ~/solver
   g++ -O3 -march=native -std=c++20 -pthread pylos_solver.cpp -o pylos_solver
   ./pylos_solver prueba.bin --children
   ```

   Tarda entre 2 y 4 minutos: pide un tiempo límite mayor que el normal para esta orden. Debe imprimir `INITIAL POSITION: side to move LOSES, distance 36 plies`. Si no, no sigas. Borra después `prueba.bin`.

2. Calcula la tuya **en segundo plano**, con las opciones anotadas en la tarea 1. Con 4 núcleos puede tardar unos 10 minutos:

   ```bash
   nohup ./pylos_solver mia.bin --second-2 > mia.log 2>&1 &
   ```

   Al terminar, `mia.log` contiene `SELF CHECK: … 0 inconsistent` y `saved mia.bin`. El archivo mide exactamente **2.102.741.049 bytes**.

3. Comprueba y comprime, desde la raíz del proyecto y con **tus reglas**, que quedan escritas dentro de la tabla:

   ```bash
   node KIT/codigo/verify.mjs ~/solver/mia.bin '{"second":2}'
   node KIT/codigo/pack.mjs ~/solver/mia.bin ~/pylos-tablas/mia '{"second":2}'
   ```

   `verify` debe decir `inconsistent 0`. `pack` termina con `packed 64171 blocks …`.

4. Publícala en un repositorio aparte, nunca en el del juego, y pasa su dirección completa a `iniciarIA` en lugar de `urlTabla(REGLAS)`.

---

## Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| Antonio no ve los cambios en el móvil | Falta fusionar el pull request, o la publicación aún no ha terminado | Fusionar, esperar dos minutos y abrir el juego en una pestaña privada de Safari: la normal puede guardar la versión anterior hasta diez minutos |
| No hay pestaña Code en la app | App antigua u otra cuenta | Actualizar la app y entrar con la cuenta de Claude Pro |
| `CONNECT tunnel failed, response 403` en la nube | Esa página no está permitida desde la nube | Usa `traer-tabla.sh` y `--tablas` en lugar de la URL de `github.io` |
| La IA pierde partidas en el nivel invencible | El panel cuenta jugadas `search` jugando solo en ese nivel: no lee la tabla | Mira el motivo en el panel |
| | Los papeles están al revés | `me` es siempre quien va a mover (apartado 1.4) |
| `the table was solved with other rules` | La tabla no es la de tus reglas | Revisa `REGLAS` y la tarea 5 |
| `the server must support HTTP Range (got 200)` | Ese alojamiento no admite peticiones parciales | Usa las tablas publicadas en GitHub Pages |
| La partida se queda parada tras recuperar una bola | La interfaz espera la segunda | Tarea 7, paso 6 |
| La IA quiere retirar una bola "bloqueada" | Se retiran en el orden equivocado | Respeta el orden de `recover` |
| El worker no arranca | Los `.mjs` no están juntos o la página se abrió como archivo | Tareas 3 y 4 |
| La partida da vueltas sin fin | Falta la regla de repetición | Tarea 8 |
