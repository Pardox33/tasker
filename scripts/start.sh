#!/usr/bin/env bash
# Starts the whole application in ONE command: ./scripts/start.sh
# Creates the .env file (with random secrets) the first time, builds the images and starts the containers.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

if [ ! -f .env ]; then
  echo "Creating .env with random secrets..."
  PASSWORD="$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)"
  SECRET="$(head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 48)"
  sed -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=${PASSWORD}/" \
      -e "s/^JWT_SECRET=.*/JWT_SECRET=${SECRET}/" .env.example > .env
fi

docker compose up --build -d

PORT="$(grep -E '^FRONT_PORT=' .env | cut -d= -f2)"
PORT="${PORT:-8081}"
echo "Waiting for the application..."
for _ in $(seq 1 60); do
  if bash ./scripts/check.sh --health "http://localhost:${PORT}" >/dev/null 2>&1; then
    echo "Ready: http://localhost:${PORT}"
    curl -s "http://localhost:${PORT}/health"; echo
    exit 0
  fi
  sleep 3
done
echo "The application did not become healthy in 3 minutes. See: docker compose logs" >&2
exit 1
