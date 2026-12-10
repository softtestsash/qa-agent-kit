#!/usr/bin/env bash
# Lists QA-agent runs in this project. See runs.js.
#
#   runs.sh [--leftovers] [--json]
set -euo pipefail
exec node "$(cd "$(dirname "$0")" && pwd)/runs.js" "$@"
