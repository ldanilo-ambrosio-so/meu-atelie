#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
if command -v xdg-open >/dev/null; then
  exec xdg-open "$PWD/index.html"
elif command -v open >/dev/null; then
  exec open "$PWD/index.html"
else
  echo "Abra este arquivo no seu navegador: $PWD/index.html"
fi
