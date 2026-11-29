#!/usr/bin/env bash
# Compila o site em modo SPA (sem servidor) e copia o resultado para mobile/www,
# para ficar DENTRO do APK. Sai com erro se qualquer etapa falhar.
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"

command -v bun > /dev/null 2>&1 || npm install -g bun
( cd "$ROOT" && bun install && MESA_APK=1 bun run build )

SHELL_FILE="$(find "$ROOT/dist" "$ROOT/.output" -name _shell.html -not -path '*/node_modules/*' 2> /dev/null | head -1 || true)"
[ -n "$SHELL_FILE" ] || { echo "Não encontrei o _shell.html depois do build (modo SPA)."; exit 1; }
SITE_DIR="$(dirname "$SHELL_FILE")"
[ -f "$SITE_DIR/ficha.html" ] || { echo "A ficha (ficha.html) não veio junto no build."; exit 1; }

rm -rf www
mkdir www
cp -a "$SITE_DIR"/. www/
cp www/_shell.html www/index.html
echo "Site copiado de $SITE_DIR para mobile/www"
