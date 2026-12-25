#!/bin/bash
# bash traer-tabla.sh NOMBRE   ->  descarga una tabla ya calculada en ~/pylos-tablas/NOMBRE, fuera del proyecto.
# NOMBRE: estandar | solo-cuadrados | opcional | solo-cuadrados-opcional
# Solo hace falta para las comprobaciones en la máquina de Claude; el juego lee la tabla publicada en internet.
# Usa raw.githubusercontent.com porque la nube de Claude lo permite; a *.github.io no puede entrar.
set -euo pipefail
nombre="${1:?escribe el nombre de la tabla: estandar, solo-cuadrados, opcional o solo-cuadrados-opcional}"
origen="${TABLAS_ORIGEN:-https://raw.githubusercontent.com/gabriel-klettur/pylos-ia-tablas/main}/$nombre"
destino="${TABLAS_DESTINO:-$HOME/pylos-tablas}/$nombre"
mkdir -p "$destino"
cd "$destino"
curl -fsSL --retry 3 -o SHA256SUMS "$origen/SHA256SUMS" || { echo "ERROR: no se puede leer la tabla '$nombre' en $origen"; exit 1; }
if ! sha256sum --quiet -c SHA256SUMS >/dev/null 2>&1; then
  echo "descargando la tabla $nombre..."
  awk '{print $2}' SHA256SUMS | tr -d '*\r' | xargs -P 4 -I{} curl -fsSL --retry 3 -o {} "$origen/{}"
  sha256sum --quiet -c SHA256SUMS
fi
echo "OK $destino ($(du -sh . | cut -f1))"
