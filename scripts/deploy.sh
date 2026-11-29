#!/usr/bin/env bash
# Puts a PUBLISHED version in service: ./scripts/deploy.sh v1.0.0
# The images are pulled from the registry. They are NEVER rebuilt here.
#
# Needs REGISTRY (for example ghcr.io/pardox33, in lower case) in .env or in the environment.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

VERSION_TO_DEPLOY="${1:-}"
if [ -z "$VERSION_TO_DEPLOY" ]; then
  echo "Usage: ./scripts/deploy.sh vX.Y.Z" >&2
  exit 2
fi

# shellcheck disable=SC1091
if [ -f .env ]; then set -a; . ./.env; set +a; fi
if [ -z "${REGISTRY:-}" ] || [ "${REGISTRY}" = "local" ]; then
  echo "REGISTRY is not set (for example REGISTRY=ghcr.io/pardox33 in the .env file)." >&2
  exit 2
fi
PORT="${FRONT_PORT:-8081}"

mkdir -p .deploy
CURRENT="$(cat .deploy/current 2>/dev/null || true)"

echo "== Deploying ${VERSION_TO_DEPLOY} (current: ${CURRENT:-none})"
export VERSION="$VERSION_TO_DEPLOY"
docker compose pull backend frontend          # download the published images
docker compose up -d --no-build               # --no-build: nothing is rebuilt

echo "== Health check"
for _ in $(seq 1 60); do
  if bash ./scripts/check.sh --health "http://localhost:${PORT}" --expect-version "$VERSION_TO_DEPLOY" >/dev/null 2>&1; then
    # remember the version that was running before, to be able to go back
    if [ -n "$CURRENT" ] && [ "$CURRENT" != "$VERSION_TO_DEPLOY" ]; then echo "$CURRENT" > .deploy/previous; fi
    echo "$VERSION_TO_DEPLOY" > .deploy/current
    echo "$(date -u +%FT%TZ) $VERSION_TO_DEPLOY" >> .deploy/history
    echo "Version ${VERSION_TO_DEPLOY} is in service: http://localhost:${PORT}"
    curl -s "http://localhost:${PORT}/health"; echo
    exit 0
  fi
  sleep 3
done

echo "Version ${VERSION_TO_DEPLOY} is NOT healthy. Go back with: ./scripts/rollback.sh" >&2
exit 1
