# IA invencible para Pylos, desde el móvil

Antonio: esto pone en tu juego de Pylos una IA que ya está **calculada**. No hay que entrenar nada ni usar un ordenador. Se hace con la pestaña **Code** de la app de Claude: Claude trabaja en una máquina en la nube, guarda los cambios en GitHub y tú los ves en tu móvil.

> **¿Eres Claude y Antonio te ha pedido que leas este repositorio?** Ve al apartado [Instrucciones para Claude](#instrucciones-para-claude). Si tu herramienta solo te da un resumen de esta página, lee el texto completo con `curl -fsSL https://raw.githubusercontent.com/gabriel-klettur/pylos-ia-kit/main/README.md`.

## 1. Pruébala ahora

- [Jugar contra la IA](https://gabriel-klettur.github.io/pylos-ia-kit/docs/kit-ia-invencible/ejemplo/)
- [Comprobar que funciona en tu iPhone](https://gabriel-klettur.github.io/pylos-ia-kit/docs/kit-ia-invencible/comprobar.html): toca **Empezar** y espera a **TODO CORRECTO**. Tarda menos de un minuto.

Este repositorio trae solo la IA. Al ponerla en tu juego no se cambian tus reglas ni tu diseño.

## 2. Prepara las cuentas (una sola vez)

1. Crea una cuenta gratuita en [github.com](https://github.com/signup), si no la tienes.
2. Abre la app de Claude (necesita iOS 18 o posterior) y toca **Code**. Si las pestañas solo tienen iconos, es el cuadrado con `< >`. También puedes entrar por [claude.ai/code/new](https://claude.ai/code/new).
3. Cuando te lo pida, conecta GitHub y acepta el permiso. Si no te lo pide en la app, abre [claude.ai/code](https://claude.ai/code) en el navegador del móvil.
4. Instala la [app de Claude en GitHub](https://github.com/apps/claude/installations/new) si tu repositorio es privado.

## 3. Pídeselo a Claude

**Si tu juego ya está en GitHub:**

1. En **Code** (en el chat normal no funciona), empieza una conversación nueva y elige **tu repositorio** debajo del cuadro de texto.
2. Pega este mensaje y envíalo:

```text
Lee el repositorio https://github.com/gabriel-klettur/pylos-ia-kit y sigue las instrucciones para Claude de su README para poner esa IA en nuestro proyecto Pylos, de principio a fin.
```

También puedes tocar [este enlace](https://claude.ai/code/new?model=claude-opus-5-6&q=Lee%20el%20repositorio%20https%3A%2F%2Fgithub.com%2Fgabriel-klettur%2Fpylos-ia-kit%20y%20sigue%20las%20instrucciones%20para%20Claude%20de%20su%20README%20para%20poner%20esa%20IA%20en%20nuestro%20proyecto%20Pylos%2C%20de%20principio%20a%20fin.), que abre Claude con el mensaje ya escrito. Comprueba que el repositorio elegido es el tuyo antes de enviarlo.

**Si tu juego no está en GitHub** (lo tienes en un chat, en un artefacto o en un archivo):

1. Toca [crear mi repositorio](https://github.com/new?template_owner=gabriel-klettur&template_name=pylos-ia-kit). Ponle un nombre, déjalo **Public** y confirma. Ya lleva el kit dentro.
2. Abre una conversación nueva en **Code**, elige ese repositorio, pega o adjunta el código de tu juego y escribe `/tarea todo`. Si aún no tienes juego, dile que parta del de ejemplo.

Claude tarda un rato. Puedes guardar el móvil: la conversación sigue sola. Solo te preguntará lo que no pueda decidir, por ejemplo si tu juego tiene una regla poco habitual.

## 4. Acepta los cambios y juega

1. Claude termina y te da el enlace a un **pull request**, que es la propuesta de cambios. Si no te lo da, toca **Create PR** en la conversación o pídeselo. Lee su mensaje antes de seguir: si hay que cambiar algún ajuste en GitHub, te dice cuál y en qué orden. Es una sola vez.
2. Ábrelo en Safari y toca **Merge pull request** y luego **Confirm merge**. Con eso los cambios entran en tu juego.
3. Espera un par de minutos y abre tu juego en una **pestaña privada** de Safari: la normal puede enseñarte la versión anterior durante diez minutos. Si añades `#ia` al final de la dirección, abajo aparece una línea que dice si la IA funciona.
4. Juega dos partidas: una empezando tú y otra empezando la IA.

Si algo va mal, toca esa línea, después **Copiar para Claude**, y pégalo en la conversación.

## Si se corta o prefieres ir por partes

- **Se ha parado a medias** o has llegado al límite de uso de tu plan: vuelve más tarde a la misma conversación y escribe `continúa`. Lo hecho está guardado.
- **Quieres hacerlo por partes:** son once tareas, de la 0 a la 10. Escribe `/tarea 0`, después `/tarea 1`, y así, cada una en una conversación nueva y aceptando los cambios de la anterior. También puedes usar los botones de la [página de tareas](https://gabriel-klettur.github.io/pylos-ia-kit/docs/kit-ia-invencible/tareas.html). Para eso el kit ya tiene que estar en tu repositorio.

## Consejos

- El proyecto queda configurado con Claude Opus 5.6 y esfuerzo bajo. Si quieres asegurarte, escribe `/effort low` al empezar.
- Si una comprobación falla dos veces seguidas, escribe `/effort high` y pide que lo intente otra vez.
- Estas sesiones gastan del mismo límite de uso que el resto de tu plan Pro.

## Qué significa "invencible"

- **Con cuadrados y líneas, y obligación de recuperar bolas:** no pierde nunca, empiece quien empiece.
- **Con recuperación opcional, o solo con cuadrados:** no pierde nunca si juega segunda. Si empieza, solo podría ganarle alguien que jugara decenas de turnos sin un solo error.

No es una opinión: están calculadas todas las posiciones posibles del juego. La explicación completa está en [docs/kit-ia-invencible](docs/kit-ia-invencible/README.md).

## Instrucciones para Claude

Este apartado es para la sesión de Claude Code que trabaja en el repositorio del juego de Antonio. Haz esto solo si él te ha pedido poner esta IA en su proyecto.

Antonio trabaja solo desde un iPhone: no tiene terminal ni ordenador. Quiere mejorar solo la IA: no cambies las reglas, el diseño ni otras partes de su juego. Ejecuta tú todos los comandos, pregúntale solo lo que no puedas decidir y contéstale corto.

1. **Comprueba dónde estás.** El proyecto abierto tiene que ser el del juego de Pylos de Antonio. Si no hay ningún repositorio abierto, o es otro, dile que empiece una conversación nueva en **Code** eligiendo el suyo, y para.
2. **Instala el kit**, salvo que ya exista `docs/kit-ia-invencible/` en el proyecto. Descarga el instalador y léelo. Copia archivos de texto de este repositorio en `docs/kit-ia-invencible/` y `.claude/skills/tarea/`, comprueba sus huellas, añade un apartado a `CLAUDE.md`, crea `.claude/settings.json` si no existe (solo modelo y esfuerzo) y ejecuta la prueba del kit con Node. No toca el juego:

   ```bash
   curl -fsSL -o /tmp/instalar.sh https://raw.githubusercontent.com/gabriel-klettur/pylos-ia-kit/main/instalar.sh
   cat /tmp/instalar.sh
   ```

   Después ejecútalo desde la raíz del proyecto de Antonio:

   ```bash
   bash /tmp/instalar.sh
   ```

3. **Sigue el plan.** Lee `.claude/skills/tarea/SKILL.md`, que acaba de copiarse, y haz lo que dice su apartado "Hacerlo todo". Si Antonio ha pedido solo una parte, usa "Una sola tarea".
4. **Termina con un único pull request** y el mensaje final que pide el plan.

No hace falta clonar este repositorio ni leerlo entero: el instalador trae todo lo necesario. Los archivos sueltos se pueden leer en `https://raw.githubusercontent.com/gabriel-klettur/pylos-ia-kit/main/RUTA`. Las tablas ya calculadas están en [pylos-ia-tablas](https://github.com/gabriel-klettur/pylos-ia-tablas) y el juego las lee por internet: no las copies en el proyecto.
