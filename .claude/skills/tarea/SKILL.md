---
name: tarea
description: Hace una tarea del plan que pone la IA invencible en el Pylos de Antonio. Úsala cuando escriba "/tarea N", "haz la tarea N" o "siguiente tarea".
argument-hint: "[número de 0 a 10]"
---

Tarea pedida: $ARGUMENTS

1. Lee `docs/kit-ia-invencible/ESTADO.md`. Si no existe, lo hecho hasta ahora es nada y la tarea que toca es la 0.
2. Si no se ha pedido un número, haz la primera que no figure en "Tareas hechas".
3. Si falta alguna anterior, no sigas: di cuál falta y recuerda que quizá solo hay que fusionar su pull request. Una tarea apuntada con "falta que Antonio confirme…" no bloquea: pregúntaselo y sigue.
4. Lee las normas y tu tarea, sin cargar el plan entero. Sustituye `N` por el número:

   ```bash
   P=docs/kit-ia-invencible/3-PLAN-DE-TRABAJO.md
   sed -n '/^## Normas/,/^## Resumen/p' $P
   awk -v t='^## Tarea N\\.' '$0 ~ t {v=1; print; next} /^## / {v=0} v' $P
   ```

5. Lee solo los documentos y apartados que cite la tarea.
6. Haz esa tarea y nada más. Ejecuta su comprobación y compárala con la salida esperada.
7. Actualiza `ESTADO.md`, haz commit, sube la rama y crea el pull request.
8. Contesta a Antonio en menos de diez líneas:
   - Qué has hecho y qué ha salido en la comprobación, sin adornarlo.
   - El enlace completo al pull request.
   - Qué tiene que mirar en el móvil después de fusionarlo, o que no hay nada que mirar.
   - Cuál es la tarea siguiente.
