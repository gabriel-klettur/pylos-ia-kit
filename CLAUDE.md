<!-- kit-ia-pylos:inicio -->
## IA de Pylos

Este proyecto añade una IA invencible a un juego de Pylos. El dueño es Antonio. El material está en `docs/kit-ia-invencible/`, que en los documentos se llama `KIT`.

**Antonio trabaja solo desde un iPhone**, con la app de Claude:

- No tiene terminal ni ordenador. No le pidas que ejecute comandos, abra `localhost` ni mire la consola del navegador. Hazlo tú.
- Contéstale en español y corto: primero el resultado, en menos de diez líneas (salvo el mensaje final de `/tarea todo`), sin tablas anchas ni bloques largos de código.
- Hazle las preguntas de una en una, con opciones numeradas para que responda con un número.
- Escribe los enlaces completos, para que pueda tocarlos.
- Solo ve el juego en su dirección pública, después de fusionar el pull request. Añade `#ia` al final para enseñarle el panel de la IA.

**Forma de trabajar:**

- **Toca solo la IA**: es lo que Antonio quiere mejorar. No cambies las reglas, el diseño ni otras partes del juego si no lo pide.
- Lo que añadas a la página tiene que funcionar en Safari de iPhone. Los detalles están en el plan, apartado "Antonio usa un iPhone".
- Si escribe `/tarea todo`, `/tarea N`, "hazlo todo" o "haz la tarea N", usa la skill `tarea`. El plan está en `docs/kit-ia-invencible/3-PLAN-DE-TRABAJO.md` y lo ya hecho en `docs/kit-ia-invencible/ESTADO.md`.
- No modifiques los archivos del kit ni subas tablas (`*.bin`) a Git.
- Para ver el juego usa `node docs/kit-ia-invencible/codigo/captura.mjs`. Desde la nube no se puede entrar en `github.io`; las tablas se descargan con `docs/kit-ia-invencible/codigo/traer-tabla.sh`.
<!-- kit-ia-pylos:fin -->
