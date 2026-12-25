#!/bin/bash
# instalar.sh - copia el kit de la IA de Pylos en el proyecto actual. Ejecutar desde la raíz del repositorio.
# Solo descarga archivos de texto de este repositorio público. No toca el juego ni borra nada:
#   docs/kit-ia-invencible/       el kit (si ya existe, actualiza sus archivos; no toca ESTADO.md ni mi-adaptador.mjs)
#   .claude/skills/tarea/         el comando /tarea
#   .claude/settings.json         modelo y esfuerzo, solo si no existe
#   CLAUDE.md                     añade un apartado al final, una sola vez
# Al final ejecuta la prueba del kit con Node (codigo/selftest.mjs), que solo calcula y escribe el resultado.
set -euo pipefail
origen="${KIT_ORIGEN:-https://raw.githubusercontent.com/gabriel-klettur/pylos-ia-kit/main}"
[ -e .git ] || { echo "ERROR: ejecútalo desde la raíz de un repositorio de Git"; exit 1; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl -fsSL --retry 3 -o "$tmp/LISTA.txt" "$origen/LISTA.txt"
# LISTA.txt es la salida de sha256sum: huella y ruta. Se descarga todo antes de copiar nada.
(cd "$tmp" && awk '{print $2}' LISTA.txt | xargs -P 8 -I{} curl -fsSL --retry 3 --create-dirs -o {} "$origen/{}" && sha256sum --quiet -c LISTA.txt)
mkdir -p docs .claude/skills
cp -R "$tmp/docs/kit-ia-invencible" docs/
cp -R "$tmp/.claude/skills/tarea" .claude/skills/
if [ -e .claude/settings.json ]; then
  echo "AVISO: ya hay .claude/settings.json y no se ha tocado. Para esfuerzo bajo, añade \"effortLevel\": \"low\""
else
  cp "$tmp/.claude/settings.json" .claude/settings.json
fi
if ! grep -qs 'kit-ia-pylos:inicio' CLAUDE.md; then
  [ -s CLAUDE.md ] && printf '\n' >> CLAUDE.md
  cat "$tmp/CLAUDE.md" >> CLAUDE.md
fi
if command -v node >/dev/null; then
  echo "Prueba del kit: $(node docs/kit-ia-invencible/codigo/selftest.mjs | tail -n 1)"
else
  echo "AVISO: falta Node.js 22; sin él no se pueden hacer las comprobaciones"
fi
echo "KIT INSTALADO. El plan se sigue con la skill .claude/skills/tarea/SKILL.md: todo seguido o tarea a tarea"
