#!/usr/bin/env bash
# Fails if the kit mentions a product it has been used on.
#
# The terms live OUTSIDE the repo, so the list itself doesn't leak them: one extended regex per
# line in .leak-terms (gitignored) and/or the QA_KIT_LEAK_TERMS environment variable (CI secret).
# Each contributor adds their own product's names, hostnames, ticket prefixes and people.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TERMS=()
[[ -f "$ROOT/.leak-terms" ]] && while IFS= read -r t; do [[ -n "$t" && "$t" != \#* ]] && TERMS+=("$t"); done < "$ROOT/.leak-terms"
[[ -n "${QA_KIT_LEAK_TERMS:-}" ]] && TERMS+=("$QA_KIT_LEAK_TERMS")
if [[ ${#TERMS[@]} -eq 0 ]]; then
  echo "check-leaks: no terms configured (.leak-terms or QA_KIT_LEAK_TERMS); nothing checked" >&2
  exit 2
fi
PATTERN="$(IFS='|'; echo "${TERMS[*]}")"
if grep -rniE "$PATTERN" "$ROOT" --exclude-dir=.git --exclude=.leak-terms; then
  echo "check-leaks: product-specific terms found (above). Move them into a project profile." >&2
  exit 1
fi
echo "check-leaks: clean"
