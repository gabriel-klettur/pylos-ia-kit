# IA invencible para Pylos, desde el móvil

Antonio: esto pone en tu juego de Pylos una IA que ya está **calculada**. No hay que entrenar nada ni usar un ordenador. Se hace con la pestaña **Code** de la app de Claude: Claude trabaja en una máquina en la nube, guarda los cambios en GitHub y tú los ves en tu móvil.

## 1. Pruébala ahora

- [Jugar contra la IA](https://gabriel-klettur.github.io/pylos-ia-kit/docs/kit-ia-invencible/ejemplo/)
- [Comprobar que funciona en tu móvil](https://gabriel-klettur.github.io/pylos-ia-kit/docs/kit-ia-invencible/comprobar.html): toca **Empezar** y espera a **TODO CORRECTO**.

## 2. Prepara las cuentas (una sola vez)

1. Crea una cuenta gratuita en [github.com](https://github.com/signup), si no la tienes.
2. Abre la app de Claude y toca **Code**. Si las pestañas solo tienen iconos, es el cuadrado con `< >`. También puedes entrar por [claude.ai/code/new](https://claude.ai/code/new).
3. Cuando te lo pida, conecta GitHub y acepta el permiso. Si no te lo pide en la app, abre [claude.ai/code](https://claude.ai/code) en el navegador del móvil.
4. Instala la [app de Claude en GitHub](https://github.com/apps/claude/installations/new) si tu repositorio es privado.

## 3. Lleva el kit a tu proyecto (una sola vez)

**Si tu juego ya está en GitHub:**

1. Toca [este enlace](https://claude.ai/code/new?model=claude-opus-5-6&q=Soy%20Antonio%20y%20trabajo%20solo%20desde%20el%20m%C3%B3vil.%20Descarga%20en%20%2Ftmp%20el%20archivo%20https%3A%2F%2Fraw.githubusercontent.com%2Fgabriel-klettur%2Fpylos-ia-kit%2Fmain%2Finstalar.sh%2C%20l%C3%A9elo%20y%2C%20si%20solo%20copia%20el%20kit%2C%20ejec%C3%BAtalo%20con%20bash%20desde%20la%20ra%C3%ADz%20de%20este%20proyecto.%20Despu%C3%A9s%20sube%20los%20cambios%20y%20crea%20un%20pull%20request.%20No%20hagas%20nada%20m%C3%A1s.). Abre Claude con el mensaje ya escrito.
2. Elige **tu repositorio** debajo del cuadro de texto y envía el mensaje.
3. Fusiona los cambios como explica el apartado 5.

<details><summary>El mensaje, por si prefieres copiarlo</summary>

```text
Soy Antonio y trabajo solo desde el móvil. Descarga en /tmp el archivo https://raw.githubusercontent.com/gabriel-klettur/pylos-ia-kit/main/instalar.sh, léelo y, si solo copia el kit, ejecútalo con bash desde la raíz de este proyecto. Después sube los cambios y crea un pull request. No hagas nada más.
```

</details>

**Si tu juego no está en GitHub** (lo tienes en un chat, en un artefacto o en un archivo):

1. Toca [crear mi repositorio](https://github.com/new?template_owner=gabriel-klettur&template_name=pylos-ia-kit). Ponle un nombre, déjalo **Public** y confirma. Ya lleva el kit dentro.
2. En la tarea 0, Claude te pedirá el código de tu juego. Pégalo o adjúntalo. Si aún no tienes juego, puedes partir del de ejemplo.

## 4. Haz las tareas

Son once, de la 0 a la 10. Hay dos formas de lanzarlas:

- **Con botones:** abre la [página de tareas](https://gabriel-klettur.github.io/pylos-ia-kit/docs/kit-ia-invencible/tareas.html), escribe tu repositorio y toca la que toque.
- **Escribiendo:** abre una conversación nueva en **Code**, elige tu repositorio y escribe `/tarea 0`. Después `/tarea 1`, y así.

Haz una tarea por conversación. Claude te hará preguntas cuando algo dependa de ti, sobre todo en las tareas 0, 2 y 3.

## 5. Después de cada tarea

1. Claude termina y te da el enlace a un **pull request**, que es la propuesta de cambios. Si no te lo da, toca **Create PR** en la conversación o pídeselo.
2. Ábrelo y toca **Merge pull request** y luego **Confirm merge**. Con eso los cambios entran en tu juego.
3. A partir de la tarea 3, espera un par de minutos y abre tu juego. Si añades `#ia` al final de la dirección, abajo aparece una línea que dice si la IA funciona.
4. Si algo va mal, toca esa línea, después **Copiar para Claude**, y pégalo en la conversación.

No empieces una tarea sin haber fusionado la anterior: Claude no vería lo que ya está hecho.

## Consejos

- El proyecto ya pide Claude Opus 5.6 con esfuerzo bajo. Si quieres asegurarte, escribe `/effort low` al empezar.
- Si una comprobación falla dos veces seguidas, escribe `/effort high` y pide que lo intente otra vez, solo en esa tarea.
- Puedes guardar el móvil mientras Claude trabaja. La conversación sigue sola.
- Estas sesiones gastan del mismo límite de uso que el resto de tu plan Pro.

## Qué significa "invencible"

- **Con cuadrados y líneas, y obligación de recuperar bolas:** no pierde nunca, empiece quien empiece.
- **Con recuperación opcional, o solo con cuadrados:** no pierde nunca si juega segunda. Si empieza, solo podría ganarle alguien que jugara decenas de turnos sin un solo error.

No es una opinión: están calculadas todas las posiciones posibles del juego. La explicación completa está en [docs/kit-ia-invencible](docs/kit-ia-invencible/README.md).
