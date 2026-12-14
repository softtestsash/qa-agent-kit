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
# 3. Verifies the same files (including protected manifests) and fails if a scan is incomplete.
#    Manifest and run-tag files are scanned without modification; redact secrets there by hand.
#
# Screenshots and videos can't be scanned: don't capture panels that show tokens.
set -euo pipefail

KIT="$(cd "$(dirname "$0")" && pwd)"
exec node "$KIT/scrub.js" "${1:?runDir required, e.g. qa-runs/2026-12-10-checkout-explore}"
