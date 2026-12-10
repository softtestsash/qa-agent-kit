#!/usr/bin/env bash
# Captures one numbered piece of evidence for a QA-agent run, in a single command.
#
#   evidence.sh <SESSION> <runDir> <slug> [--note "what this shows"]
#       [--label S3] [--ref e140] [--full-page] [--body <request n>]...
#
# What it does:
# 1. Picks the next number NN (continuing from what is already in screenshots/ and network/).
# 2. Saves a screenshot to <runDir>/screenshots/NN-<slug>.png (--ref: one element,
#    --full-page: the whole scrollable page).
# 3. Reads the page URL and title, the API calls that failed (4xx/5xx) since the page loaded
#    (requests whose path contains app.apiPathPrefix from the profile), any other failed
#    requests, and the console errors. If there are any, or if --body is given, writes them to
#    <runDir>/network/NN-<slug>.txt. --body <n> adds the response body of request n
#    (the number from `playwright-cli requests`). Never saves request headers (they carry the
#    session cookie).
# 4. Appends a time-stamped line (UTC) to <runDir>/session-log.md and an entry with the
#    screenshot embedded to <runDir>/evidence.md, so a reviewer can scroll the run in order.
#
# The time, URL and file names come from this script, not from whoever calls it, so the
# evidence trail is the same shape in every run. Third-party noise (the profile's
# browser.noiseHosts and stubHosts) is left out of the failed-call and console lists.
#
# Run it from the project; <runDir> is relative to the project root and must be under qa-runs/.
set -euo pipefail

usage() {
  sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//' >&2
  exit 1
}

[[ $# -ge 3 ]] || usage
SESSION="$1"
RUN_DIR="${2%/}"
RAW_SLUG="$3"
shift 3

NOTE=""
LABEL=""
REF=""
FULL_PAGE=""
BODIES=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --note) NOTE="${2:?--note needs text}"; shift ;;
    --label) LABEL="${2:?--label needs a value, e.g. S3}"; shift ;;
    --ref) REF="${2:?--ref needs an element ref, e.g. e140}"; shift ;;
    --full-page) FULL_PAGE="--full-page" ;;
    --body) BODIES+=("${2:?--body needs a request number}"); shift ;;
    *) echo "evidence: unknown option \"$1\"" >&2; usage ;;
  esac
  shift
done

KIT="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(node "$KIT/lib/profile.js" root)"
cd "$ROOT"
[[ -d "$RUN_DIR" ]] || { echo "evidence: no such run dir: $RUN_DIR" >&2; exit 1; }
[[ "$RUN_DIR" == qa-runs/* ]] || { echo "evidence: run dir must be under qa-runs/ (got $RUN_DIR)" >&2; exit 1; }

SLUG="$(printf '%s' "$RAW_SLUG" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+|-+$//g' | cut -c1-60)"
[[ -n "$SLUG" ]] || { echo "evidence: slug is empty after cleaning" >&2; exit 1; }
for n in ${BODIES[@]+"${BODIES[@]}"}; do
  [[ "$n" =~ ^[0-9]+$ ]] || { echo "evidence: --body needs a request number, got \"$n\"" >&2; exit 1; }
done

mkdir -p "$RUN_DIR/screenshots" "$RUN_DIR/network"

# Next number: one more than the highest NN- prefix already used in either folder.
LAST="$( { find "$RUN_DIR/screenshots" "$RUN_DIR/network" -maxdepth 1 -type f 2>/dev/null || true; } \
  | sed -nE 's#.*/0*([0-9]+)-[^/]*$#\1#p' | sort -n | tail -1)"
NN="$(printf '%02d' $(( ${LAST:-0} + 1 )))"

pw() { npx playwright-cli -s="$SESSION" "$@"; }
unquote() { sed -E 's/^"(.*)"$/\1/'; }

SHOT="$RUN_DIR/screenshots/$NN-$SLUG.png"
SHOT_ARGS=()
[[ -n "$REF" ]] && SHOT_ARGS+=("$REF")
[[ -n "$FULL_PAGE" ]] && SHOT_ARGS+=("$FULL_PAGE")
if ! pw screenshot ${SHOT_ARGS[@]+"${SHOT_ARGS[@]}"} --filename="$SHOT" >/dev/null 2>&1 || [[ ! -s "$SHOT" ]]; then
  echo "evidence: screenshot failed. Is session \"$SESSION\" open? (session.sh)" >&2
  exit 1
fi

URL="$(pw --raw eval "location.href" 2>/dev/null | unquote || true)"
TITLE="$(pw --raw eval "document.title" 2>/dev/null | unquote || true)"

NOISE="$(node "$KIT/lib/profile.js" noise-regex)"
API_PREFIX="$(node "$KIT/lib/profile.js" get app.apiPathPrefix 2>/dev/null || echo '/api/')"
ALL_FAILED="$(pw --raw requests 2>/dev/null | grep -E '=> \[[45][0-9]{2}\]' | grep -Ev "$NOISE" || true)"
FAILED="$(printf '%s\n' "$ALL_FAILED" | grep -F -- "$API_PREFIX" || true)"
OTHER_FAILED="$(printf '%s\n' "$ALL_FAILED" | grep -vF -- "$API_PREFIX" | grep -v '^$' || true)"
CONSOLE="$(pw --raw console error 2>/dev/null | grep -E '^\[ERROR\]' | grep -Ev "$NOISE" || true)"
count_lines() { if [[ -z "$1" ]]; then echo 0; else printf '%s\n' "$1" | wc -l | tr -d ' '; fi; }
FAILED_N="$(count_lines "$FAILED")"
CONSOLE_N="$(count_lines "$CONSOLE")"
OTHER_N="$(count_lines "$OTHER_FAILED")"

NOW="$(date -u +%H:%M)"
NET=""
if [[ "$FAILED_N" -gt 0 || "$OTHER_N" -gt 0 || "$CONSOLE_N" -gt 0 || ${#BODIES[@]} -gt 0 ]]; then
  NET="$RUN_DIR/network/$NN-$SLUG.txt"
  {
    echo "# $NN $SLUG · $NOW UTC"
    echo "Page: $URL"
    echo
    echo "## API calls that failed since the page loaded ($FAILED_N)"
    echo "${FAILED:-none}"
    echo
    echo "## Other failed requests ($OTHER_N)"
    echo "${OTHER_FAILED:-none}"
    echo
    echo "## Console errors ($CONSOLE_N)"
    echo "${CONSOLE:-none}"
    for n in ${BODIES[@]+"${BODIES[@]}"}; do
      echo
      echo "## Response body of request $n"
      pw --raw requests --all 2>/dev/null | grep -E "^$n\. " || true
      pw --raw response-body "$n" 2>/dev/null || echo "(no response body for request $n)"
    done
  } > "$NET"
fi

HEAD="${LABEL:+$LABEL · }${NOTE:-$SLUG}"
SUFFIX=""
[[ "$FAILED_N" -gt 0 ]] && SUFFIX+=" · $FAILED_N failed API call(s)"
[[ "$OTHER_N" -gt 0 ]] && SUFFIX+=" · $OTHER_N other failed request(s)"
[[ "$CONSOLE_N" -gt 0 ]] && SUFFIX+=" · $CONSOLE_N console error(s)"

printf '%s [%s] %s · %s · screenshots/%s%s%s\n' \
  "$NOW" "$NN" "$HEAD" "$URL" "$(basename "$SHOT")" \
  "${NET:+ · network/$(basename "$NET")}" "$SUFFIX" >> "$RUN_DIR/session-log.md"

if [[ ! -e "$RUN_DIR/evidence.md" ]]; then
  {
    echo "# Evidence, in the order it was captured"
    echo
    echo "Written by the kit's \`evidence.sh\`. Times are UTC. Open this in a markdown preview"
    echo "to scroll the run with its screenshots."
  } > "$RUN_DIR/evidence.md"
fi
{
  echo
  echo "## $NN · $NOW · $HEAD"
  echo
  echo "- Page: $URL${TITLE:+ ($TITLE)}"
  [[ -n "$NET" ]] && echo "- Network and console: [network/$(basename "$NET")](network/$(basename "$NET"))$SUFFIX"
  echo
  echo "![$NN $SLUG](screenshots/$(basename "$SHOT"))"
} >> "$RUN_DIR/evidence.md"

echo "evidence $NN: screenshots/$(basename "$SHOT")${NET:+ + network/$(basename "$NET")}"
echo "page: $URL"
[[ "$FAILED_N" -gt 0 ]] && { echo "failed API calls since page load ($FAILED_N):"; printf '%s\n' "$FAILED" | head -10; }
[[ "$OTHER_N" -gt 0 ]] && { echo "other failed requests ($OTHER_N):"; printf '%s\n' "$OTHER_FAILED" | head -5; }
[[ "$CONSOLE_N" -gt 0 ]] && { echo "console errors ($CONSOLE_N):"; printf '%s\n' "$CONSOLE" | head -10; }
exit 0
