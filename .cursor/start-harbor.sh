#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

PORT="${HARBOR_PORT:-43317}"

# Skip if already listening
if curl -sf --max-time 2 "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
  echo "Harbor already healthy on :${PORT}"
  exec sleep infinity
fi

# Prefer production start after build; fall back to build then start
if [[ ! -d .next ]]; then
  npm run build
fi

exec npm run start
