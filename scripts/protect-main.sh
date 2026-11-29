#!/usr/bin/env bash
# BONUS "protection de main": a pull request whose checks are red cannot be merged.
# Needs the GitHub CLI (gh), logged in (gh auth login), and admin rights on the repository.
#   ./scripts/protect-main.sh OWNER/REPO
# (On a free account, branch protection works on PUBLIC repositories only.)
set -euo pipefail

REPO="${1:-}"
if [ -z "$REPO" ]; then echo "Usage: ./scripts/protect-main.sh OWNER/REPO" >&2; exit 2; fi

gh api -X PUT "repos/${REPO}/branches/main/protection" --input - <<'JSON'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["check", "test-backend (17)", "test-backend (21)", "test-frontend (22)", "test-frontend (24)", "build-images"]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": null,
  "restrictions": null
}
JSON
echo "main is protected: the checks must be green before a merge."
