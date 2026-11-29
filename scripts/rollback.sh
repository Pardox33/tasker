#!/usr/bin/env bash
# Goes back to the previous version: ./scripts/rollback.sh
# or to a chosen one:                ./scripts/rollback.sh v1.0.0
# It deploys an image that is already published: nothing is rebuilt, the database volume is kept.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

TARGET="${1:-$(cat .deploy/previous 2>/dev/null || true)}"
if [ -z "$TARGET" ]; then
  echo "No previous version known. Give one: ./scripts/rollback.sh vX.Y.Z" >&2
  exit 2
fi

echo "== Rollback to ${TARGET} (current: $(cat .deploy/current 2>/dev/null || echo unknown))"
exec bash ./scripts/deploy.sh "$TARGET"
