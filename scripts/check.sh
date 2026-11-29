#!/usr/bin/env bash
# Control script of the project.
#
#   ./scripts/check.sh                       static checks of the repository (files, Dockerfiles, Compose, secrets)
#   ./scripts/check.sh --health URL          also checks GET URL/health of a running application
#   ./scripts/check.sh --health URL --expect-version v1.0.0
#
# Exit code:  0 = everything is correct
#             1 = at least one check failed
#             2 = wrong usage
set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 2

HEALTH_URL=""
EXPECT_VERSION=""
while [ $# -gt 0 ]; do
  case "$1" in
    --health)         HEALTH_URL="${2:-}"; shift 2 ;;
    --expect-version) EXPECT_VERSION="${2:-}"; shift 2 ;;
    -h|--help)        sed -n '2,12p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1 (try --help)" >&2; exit 2 ;;
  esac
done
if [ -n "$EXPECT_VERSION" ] && [ -z "$HEALTH_URL" ]; then
  echo "--expect-version needs --health URL" >&2
  exit 2
fi

FAILURES=0
ok()   { echo "  [OK]   $1"; }
fail() { echo "  [FAIL] $1" >&2; FAILURES=$((FAILURES + 1)); }

echo "== 1. Required files"
for f in README.md .gitignore .env.example docker-compose.yml \
         backend/Dockerfile backend/.dockerignore \
         frontend/Dockerfile frontend/.dockerignore frontend/nginx.conf \
         .github/workflows/ci.yml scripts/check.sh; do
  if [ -f "$f" ]; then ok "$f"; else fail "missing file: $f"; fi
done

echo "== 2. No secret in the repository"
if grep -qxF ".env" .gitignore 2>/dev/null; then ok ".env is listed in .gitignore"; else fail ".env is not listed in .gitignore"; fi
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  if git ls-files --error-unmatch .env >/dev/null 2>&1; then fail ".env is tracked by Git"; else ok ".env is not tracked by Git"; fi
  # a password or a key written directly in a tracked file (the .env.example placeholders and the test configuration are allowed)
  LEAKS="$(git ls-files -z | xargs -0 grep -InE '(ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)' 2>/dev/null || true)"
  if [ -z "$LEAKS" ]; then ok "no token or private key found in tracked files"; else fail "possible secret in tracked files:"; echo "$LEAKS" >&2; fi
else
  echo "  [SKIP] not a Git repository: tracked-file checks skipped"
fi

echo "== 3. Dockerfiles"
for df in backend/Dockerfile frontend/Dockerfile; do
  [ -f "$df" ] || continue
  if grep -qE '^USER +[^ ]+' "$df" && ! grep -qE '^USER +(root|0)( |$)' "$df"; then
    ok "$df: runs as a non-root user"
  else
    fail "$df: no non-root USER"
  fi
  if grep -qE '^HEALTHCHECK ' "$df"; then ok "$df: has a HEALTHCHECK"; else fail "$df: no HEALTHCHECK"; fi
  # every FROM must give an explicit tag (not :latest, not missing)
  BAD_FROM="$(grep -E '^FROM ' "$df" | awk '{print $2}' | grep -vE '^[^:]+:[^: ]+$' | grep -vE '^[A-Za-z_]+$' || true)"
  LATEST="$(grep -E '^FROM .*:latest' "$df" || true)"
  if [ -z "$BAD_FROM" ] && [ -z "$LATEST" ]; then ok "$df: base images have an explicit tag"; else fail "$df: FROM without explicit tag or with :latest"; fi
done

echo "== 3b. nginx"
if [ -f frontend/nginx.conf ]; then
  # without the port in the Host header, the API refuses the login (CORS 403)
  # shellcheck disable=SC2016
  if grep -qF 'proxy_set_header Host $http_host;' frontend/nginx.conf; then
    ok "nginx forwards the Host header with its port"
  else
    fail "frontend/nginx.conf must contain: proxy_set_header Host \$http_host;"
  fi
fi

echo "== 4. Docker Compose"
if command -v python3 >/dev/null 2>&1; then
  python3 - <<'PY' || FAILURES=$((FAILURES + 1))
import json, subprocess, sys

def load():
    env = {"POSTGRES_PASSWORD": "x", "JWT_SECRET": "x"}
    try:
        import os
        out = subprocess.run(["docker", "compose", "config", "--format", "json"],
                             capture_output=True, text=True, check=True, env={**os.environ, **env})
        return json.loads(out.stdout)
    except Exception:
        pass
    try:
        import yaml
        with open("docker-compose.yml") as f:
            return yaml.safe_load(f)
    except Exception as e:
        print("  [FAIL] cannot read docker-compose.yml (need docker compose or PyYAML):", e, file=sys.stderr)
        sys.exit(1)

cfg = load()
services = cfg.get("services", {})
bad = 0
def ok(msg): print("  [OK]  ", msg)
def fail(msg):
    global bad
    bad += 1
    print("  [FAIL]", msg, file=sys.stderr)

if "db" not in services or "backend" not in services:
    fail("services 'db' and 'backend' are required")
else:
    db = services["db"]
    if db.get("ports"): fail("the database port is published (remove 'ports:' from db)")
    else: ok("the database port is not published")
    vols = db.get("volumes", [])
    named = any(isinstance(v, str) and not v.startswith(("/", ".")) or isinstance(v, dict) and v.get("type") == "volume" for v in vols)
    if named and cfg.get("volumes"): ok("the database uses a named (persistent) volume")
    else: fail("the database has no named volume")
    if db.get("healthcheck"): ok("the database has a healthcheck")
    else: fail("the database has no healthcheck")
    dep = services["backend"].get("depends_on", {})
    cond = dep.get("db", {}).get("condition") if isinstance(dep, dict) else None
    if cond == "service_healthy": ok("backend waits for the healthy database (service_healthy)")
    else: fail("backend does not wait for 'db' with condition: service_healthy")
    url = str(services["backend"].get("environment", {}))
    if "@" not in url and "//db:" in url: ok("the API reaches the database by the service name 'db'")
    else: fail("the API must use the service name 'db' (jdbc:postgresql://db:5432/...)")
    if services["backend"].get("ports"): fail("the backend port is published (only the front should be)")
    else: ok("the backend port is not published")
sys.exit(1 if bad else 0)
PY
else
  fail "python3 is required to check docker-compose.yml"
fi

if [ -n "$HEALTH_URL" ]; then
  echo "== 5. Health of the running application ($HEALTH_URL)"
  if ! BODY="$(curl -fsS --max-time 5 "${HEALTH_URL%/}/health" 2>&1)"; then
    fail "GET ${HEALTH_URL%/}/health failed: $BODY"
  else
    case "$BODY" in
      *'"status":"UP"'*) ok "status is UP  ($BODY)" ;;
      *) fail "status is not UP: $BODY" ;;
    esac
    if [ -n "$EXPECT_VERSION" ]; then
      case "$BODY" in
        *"\"version\":\"$EXPECT_VERSION\""*) ok "version is $EXPECT_VERSION" ;;
        *) fail "expected version $EXPECT_VERSION but got: $BODY" ;;
      esac
    fi
  fi
fi

echo
if [ "$FAILURES" -eq 0 ]; then
  echo "All checks passed."
  exit 0
fi
echo "$FAILURES check(s) failed." >&2
exit 1
