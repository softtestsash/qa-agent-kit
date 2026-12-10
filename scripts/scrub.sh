#!/usr/bin/env bash
# Removes secrets a QA-agent run may have left on disk. Run it after `playwright-cli close`.
#
#   scrub.sh <runDir>      (run from the project; runDir relative to the project root)
#
# 1. Redacts, in place, anything token-shaped in the run folder's evidence (session-log.md,
#    network/, bugs/, report files): session cookies, Authorization / x-mcp-remote-auth
#    headers, OAuth access/refresh/id tokens and codes, Inspector API tokens.
# 2. Deletes playwright-cli's transient output in .playwright-cli/ (console logs and page
#    snapshots). Chrome's console log records page URLs, so a URL that carried a token ends up
#    there. The evidence the run needs is in the run folder, not here.
# 3. Prints what it changed and exits non-zero if anything token-shaped is still left.
#
# Screenshots and videos can't be scanned: don't capture panels that show tokens.
set -euo pipefail

RUN_DIR="${1:?runDir required, e.g. qa-runs/2026-12-10-checkout-explore}"
KIT="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(node "$KIT/lib/profile.js" root)"
cd "$ROOT"
RUN_DIR="${RUN_DIR%/}"
[[ -d "$RUN_DIR" ]] || { echo "scrub: no such run dir: $RUN_DIR" >&2; exit 1; }

# One regex per secret shape. Each keeps the name and replaces the value. Values must look like
# the secret (a cookie is name=value), so prose such as "grepped for cookie:" is left alone.
PERL_REDACT='
  s/((?:^|\s|")(?:set-)?cookie"?\s*[:=]\s*"?)(?=[A-Za-z0-9_.%-]+=)[^\n"]+/$1\[REDACTED]/gi;
  s/((?:authorization|x-mcp-remote-auth)"?\s*[:=]\s*"?(?:bearer|basic)\s+)[A-Za-z0-9._~+\/=-]+/$1\[REDACTED]/gi;
  s/("?(?:access_token|refresh_token|id_token|client_secret|code_verifier)"?\s*[:=]\s*"?)[A-Za-z0-9._~+\/=-]{8,}/$1\[REDACTED]/gi;
  s/((?:MCP_INSPECTOR_API_TOKEN|MCP_PROXY_AUTH_TOKEN)=)[A-Za-z0-9._~-]+/$1\[REDACTED]/g;
  s/([?&]code=)[A-Za-z0-9._~%-]{8,}/$1\[REDACTED]/g;
  s/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/[REDACTED_JWT]/g;
'
# Matches what is still unredacted after the pass above (used for the final check).
# "Bearer resource_metadata=…" (a WWW-Authenticate challenge) is public, hence the [^=] after it.
LEFT_RE='((set-)?cookie"?[[:space:]]*[:=][[:space:]]*"?[A-Za-z0-9_.%-]+=|(bearer|basic)[[:space:]]+[A-Za-z0-9._~+/-]{8,}([^=A-Za-z0-9._~+/-]|$)|(access_token|refresh_token|id_token|client_secret)"?[[:space:]]*[:=][[:space:]]*"?[A-Za-z0-9._~+/=-]{8,}|(MCP_INSPECTOR_API_TOKEN|MCP_PROXY_AUTH_TOKEN)=[A-Za-z0-9]|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.)'

changed=0
while IFS= read -r -d '' f; do
  before="$(shasum "$f")"
  perl -0pi -e "$PERL_REDACT" "$f"
  if [[ "$(shasum "$f")" != "$before" ]]; then
    echo "scrub: redacted $f"
    changed=$((changed + 1))
  fi
done < <(find "$RUN_DIR" -type f \( -name '*.md' -o -name '*.txt' -o -name '*.json' -o -name '*.log' -o -name '*.yml' \) \
  ! -name 'manifest.json' ! -name 'run-tag.txt' -print0)

removed=0
if [[ -d .playwright-cli ]]; then
  removed="$(find .playwright-cli -type f | wc -l | tr -d ' ')"
  find .playwright-cli -type f -delete
fi
echo "scrub: $changed file(s) redacted in $RUN_DIR, $removed transient file(s) removed from .playwright-cli/"

if left="$(grep -rlEi "$LEFT_RE" "$RUN_DIR" --include='*.md' --include='*.txt' --include='*.log' --include='*.yml' 2>/dev/null)" && [[ -n "$left" ]]; then
  echo "scrub: token-shaped text still present, check by hand:" >&2
  echo "$left" >&2
  exit 2
fi
echo "scrub: clean"
