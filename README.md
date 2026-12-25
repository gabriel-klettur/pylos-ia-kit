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

## 3. Pídeselo a Claude

**Si tu juego ya está en GitHub:**

1. Toca [este enlace](https://claude.ai/code/new?model=claude-opus-5-6&q=Soy%20Antonio%20y%20trabajo%20solo%20desde%20el%20m%C3%B3vil.%20Pon%20la%20IA%20invencible%20en%20mi%20Pylos%2C%20de%20principio%20a%20fin.%201%29%20Descarga%20en%20%2Ftmp%20el%20archivo%20https%3A%2F%2Fraw.githubusercontent.com%2Fgabriel-klettur%2Fpylos-ia-kit%2Fmain%2Finstalar.sh%2C%20l%C3%A9elo%20y%2C%20si%20solo%20copia%20el%20kit%2C%20ejec%C3%BAtalo%20con%20bash%20desde%20la%20ra%C3%ADz%20de%20este%20proyecto.%202%29%20Lee%20.claude%2Fskills%2Ftarea%2FSKILL.md%20y%20sigue%20su%20apartado%20%22Hacerlo%20todo%22.%20Preg%C3%BAntame%20solo%20lo%20que%20no%20puedas%20decidir%20y%20crea%20un%20%C3%BAnico%20pull%20request%20al%20final.). Abre Claude con el mensaje ya escrito.
2. Elige **tu repositorio** debajo del cuadro de texto y envía el mensaje.

El mensaje, por si prefieres copiarlo en una conversación nueva de **Code** (en el chat normal no funciona):

```text
Soy Antonio y trabajo solo desde el móvil. Pon la IA invencible en mi Pylos, de principio a fin. 1) Descarga en /tmp el archivo https://raw.githubusercontent.com/gabriel-klettur/pylos-ia-kit/main/instalar.sh, léelo y, si solo copia el kit, ejecútalo con bash desde la raíz de este proyecto. 2) Lee .claude/skills/tarea/SKILL.md y sigue su apartado "Hacerlo todo". Pregúntame solo lo que no puedas decidir y crea un único pull request al final.
```

**Si tu juego no está en GitHub** (lo tienes en un chat, en un artefacto o en un archivo):

1. Toca [crear mi repositorio](https://github.com/new?template_owner=gabriel-klettur&template_name=pylos-ia-kit). Ponle un nombre, déjalo **Public** y confirma. Ya lleva el kit dentro.
2. Abre una conversación nueva en **Code**, elige ese repositorio, pega o adjunta el código de tu juego y escribe `/tarea todo`. Si aún no tienes juego, dile que parta del de ejemplo.

Claude tarda un rato. Puedes guardar el móvil: la conversación sigue sola. Solo te preguntará lo que no pueda decidir, por ejemplo si tu juego tiene una regla poco habitual.

## 4. Acepta los cambios y juega

1. Claude termina y te da el enlace a un **pull request**, que es la propuesta de cambios. Si no te lo da, toca **Create PR** en la conversación o pídeselo.
2. Ábrelo y toca **Merge pull request** y luego **Confirm merge**. Con eso los cambios entran en tu juego.
3. Si tu juego no estaba publicado, Claude te dirá qué ajuste tocar en GitHub. Es una sola vez.
4. Espera un par de minutos y abre tu juego. Si añades `#ia` al final de la dirección, abajo aparece una línea que dice si la IA funciona.
5. Juega dos partidas: una empezando tú y otra empezando la IA.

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
