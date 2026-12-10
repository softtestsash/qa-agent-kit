#!/usr/bin/env bash
# Preflight for the QA agent. See doctor.js for what it checks.
#
#   doctor.sh [ENV] [role ...] [--login]
set -euo pipefail
exec node "$(cd "$(dirname "$0")" && pwd)/doctor.js" "$@"
