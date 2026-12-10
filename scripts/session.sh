#!/usr/bin/env bash
# Opens a logged-in playwright-cli browser session for the QA agent.
#
#   session.sh <ENV> <SESSION> [ROLE] [--headed] [--manifest <file>] [--via-form]
#
# Run it from the project (any folder at or below the one holding .qa-kit/profile.json).
# - ENV is an environment name from the profile. Forbidden groups (production) are refused.
# - --manifest <runDir>/manifest.json logs in as the run-owned user the seed created for ROLE,
#   instead of the shared login. Required for any step that logs out: logging a shared login
#   out also logs out everyone else using it (CI included).
# - --via-form logs in through the real login form (auth.login.form) instead of the profile's
#   default method.
# - Logs in via login.js (password never on a command line) and loads the saved storage state.
# - Stubs browser.stubHosts (product tours, chat widgets) with an empty 200 so they never cover
#   the page.
# - Prints the environment's baseUrl on the last line.
#
# Afterwards drive the browser with: npx playwright-cli -s=<SESSION> <command>
set -euo pipefail

ENV_NAME="${1:?environment required (a name from .qa-kit/profile.json)}"
SESSION="${2:?session name required, e.g. checkout-explore}"
ROLE="admin"
HEADED=""
LOGIN_EXTRA=()
shift 2
while [[ $# -gt 0 ]]; do
  case "$1" in
    --headed) HEADED="--headed" ;;
    --via-form) LOGIN_EXTRA+=(--via-form) ;;
    --manifest) LOGIN_EXTRA+=(--manifest "${2:?--manifest needs a path}"); shift ;;
    *) ROLE="$1" ;;
  esac
  shift
done

KIT="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(node "$KIT/lib/profile.js" root)"
cd "$ROOT"

LOGIN_JSON="$(node "$KIT/login.js" --env "$ENV_NAME" --role "$ROLE" ${LOGIN_EXTRA[@]+"${LOGIN_EXTRA[@]}"})"
field() { node -e 'const o=JSON.parse(process.argv[1]);process.stdout.write(String(o[process.argv[2]]))' "$LOGIN_JSON" "$1"; }
STATE_FILE="$(field stateFile)"
BASE_URL="$(field baseUrl)"
ENV_RESOLVED="$(field env)"
LOGIN_USER="$(field user)"

PW="npx playwright-cli -s=$SESSION"
$PW open --browser=chrome $HEADED >/dev/null
$PW state-load "$STATE_FILE" >/dev/null
while IFS= read -r glob; do
  [[ -n "$glob" ]] && $PW route "$glob" --status=200 --body='' >/dev/null
done < <(node -e 'const v=JSON.parse(process.argv[1]||"[]");v.forEach(g=>console.log(g))' "$(node "$KIT/lib/profile.js" get browser.stubHosts 2>/dev/null || echo '[]')")
$PW goto "$BASE_URL" >/dev/null

echo "session=$SESSION env=$ENV_RESOLVED role=$ROLE user=$LOGIN_USER"
echo "$BASE_URL"
