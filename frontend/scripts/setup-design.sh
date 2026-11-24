#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../../pipeline"
if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm ci --no-audit --no-fund
fi
npm run build
