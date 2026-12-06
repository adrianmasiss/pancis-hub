#!/usr/bin/env bash
# Respaldo de Pancis Hub: base completa (pg_dump) + archivos de Storage,
# empaquetado y CIFRADO (AES-256, clave en RESPALDO_CLAVE). Lo corre el
# workflow semanal (.github/workflows/respaldo-semanal.yml); cómo restaurar
# en docs/respaldo.md.
#
#   SUPABASE_DB_URL=… SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… \
#   RESPALDO_CLAVE=… scripts/respaldo/respaldo.sh <carpeta de salida>
#
# PG_DUMP permite usar otro pg_dump (en pruebas locales, el del contenedor).
set -euo pipefail

SALIDA="${1:?carpeta de salida}"
: "${SUPABASE_DB_URL:?}" "${SUPABASE_URL:?}" "${SUPABASE_SERVICE_ROLE_KEY:?}" "${RESPALDO_CLAVE:?}"
PG_DUMP="${PG_DUMP:-pg_dump}"
FECHA="$(date -u +%Y-%m-%d)"
TRABAJO="$(mktemp -d)"
trap 'rm -rf "$TRABAJO"' EXIT
mkdir -p "$TRABAJO/pancis-respaldo-$FECHA" "$SALIDA"
DIR="$TRABAJO/pancis-respaldo-$FECHA"

# Datos y estructura de lo que es nuestro: public (la app), auth (cuentas y
# passkeys) y storage (metadatos de los archivos). Formato custom: se
# restaura con pg_restore, tabla por tabla si hace falta.
$PG_DUMP "$SUPABASE_DB_URL" \
  --format=custom --no-owner --no-privileges \
  --schema=public --schema=auth --schema=storage \
  --file="$DIR/base.dump"

node "$(dirname "$0")/fotos.mjs" "$DIR/storage"

# Un resumen legible para saber qué hay dentro sin descifrar todo.
{
  echo "Respaldo de Pancis Hub · $FECHA (UTC)"
  echo "base.dump: $(du -h "$DIR/base.dump" | cut -f1)"
  echo "storage: $(find "$DIR/storage" -type f | wc -l | tr -d ' ') archivos"
} > "$DIR/LEEME.txt"

tar -C "$TRABAJO" -czf "$TRABAJO/respaldo.tar.gz" "pancis-respaldo-$FECHA"
openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt \
  -in "$TRABAJO/respaldo.tar.gz" \
  -out "$SALIDA/pancis-respaldo-$FECHA.tar.gz.enc" \
  -pass env:RESPALDO_CLAVE
cat "$DIR/LEEME.txt"
echo "cifrado: $SALIDA/pancis-respaldo-$FECHA.tar.gz.enc ($(du -h "$SALIDA/pancis-respaldo-$FECHA.tar.gz.enc" | cut -f1))"
