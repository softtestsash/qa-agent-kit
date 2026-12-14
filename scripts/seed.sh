#!/usr/bin/env bash
# Seed / extend / tear down run-owned data for a QA-agent run, through the project's seed adapter.
#
#   seed.sh <ENV> <runDir> create <recipe[,recipe…]> [--run-recipe <runDir>/seed.<ext>]
#   seed.sh <ENV> <runDir> import      add more data (re-runs the run's own recipe)
#   seed.sh <ENV> <runDir> teardown    delete everything in the manifest
#
# The kit doesn't know how your app stores data: it calls seed.command from .qa-kit/profile.json
# (see "Seed" in the kit's docs/profile-contract.md). This wrapper:
# - refuses environments in a forbidden group (production), before the adapter runs;
# - creates <runDir>/run-tag.txt on `create` (prefix testData.runTagPrefix, UTC timestamp);
# - validates manifest ownership before import/teardown and validates every adapter result;
# - runs the adapter in the FOREGROUND and logs its output to <runDir>/seed-<step>-<time>.log.
#
# The command can use the placeholders {env} {baseUrl} {runDir} {step} {recipes} {runRecipe}
# {runTag}; with none, the arguments <env> <runDir> <step> [recipes] are appended. The same
# values are exported as QA_ENV, QA_BASE_URL, QA_RUN_DIR, QA_SEED_STEP, QA_SEED_RECIPES,
# QA_RUN_RECIPE and QA_RUN_TAG.
#
# Exit 3: the project has no seed adapter (the agent creates its data through the UI instead).
set -euo pipefail

ENV_ARG="${1:?environment required}"
RUN_DIR="${2:?runDir required, e.g. qa-runs/2026-12-10-checkout-explore}"
STEP="${3:?step required: create | import | teardown}"
shift 3
RECIPES=""
RUN_RECIPE=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --run-recipe|--spec) RUN_RECIPE="${2:?--run-recipe needs a path}"; shift ;;
    *) RECIPES="$1" ;;
  esac
  shift
done

KIT="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(node "$KIT/lib/profile.js" root)"
cd "$ROOT"
RUN_DIR="${RUN_DIR%/}"

case "$STEP" in create|import|teardown) ;; *) echo "seed: step must be create, import or teardown" >&2; exit 1 ;; esac
node "$KIT/lib/run-path.js" "$RUN_DIR"
[[ -z "$RECIPES" || "$RECIPES" =~ ^[A-Za-z0-9_.,-]+$ ]] || { echo "seed: recipe names may only use letters, digits, . _ - and commas" >&2; exit 1; }
[[ -z "$RUN_RECIPE" || "$RUN_RECIPE" =~ ^[A-Za-z0-9_./-]+$ ]] || { echo "seed: --run-recipe path has unexpected characters" >&2; exit 1; }

# Refuses forbidden groups (production) and unknown environments.
ENV_LINE="$(node "$KIT/lib/profile.js" env "$ENV_ARG")"
read -r ENV_NAME ENV_GROUP BASE_URL <<< "$ENV_LINE"
[[ -n "${BASE_URL:-}" ]] || exit 1

COMMAND="$(node "$KIT/lib/profile.js" get seed.command 2>/dev/null || true)"
if [[ -z "$COMMAND" ]]; then
  echo "seed: this project has no seed adapter (seed.command in .qa-kit/profile.json is empty)." >&2
  echo "seed: the agent creates its own run-tagged data through the UI instead. To add one, see the seed contract." >&2
  exit 3
fi

mkdir -p "$RUN_DIR"
TAG_FILE="$RUN_DIR/run-tag.txt"
MANIFEST="$RUN_DIR/manifest.json"
case "$STEP" in
  create)
    [[ ! -e "$MANIFEST" ]] || { echo "seed: $MANIFEST already exists; use import or teardown" >&2; exit 1; }
    [[ -n "$RECIPES" ]] || { echo "seed: create needs a recipe list, e.g. base-data,run-admin" >&2; exit 1; }
    if [[ -n "$RUN_RECIPE" ]]; then
      [[ -f "$RUN_RECIPE" ]] || { echo "seed: --run-recipe file not found: $RUN_RECIPE" >&2; exit 1; }
    fi
    # run-init.js normally writes this. For older/manual run folders, create it exclusively.
    if [[ ! -e "$TAG_FILE" ]]; then
      (set -o noclobber; node "$KIT/lib/profile.js" run-tag > "$TAG_FILE")
    fi ;;
  import|teardown)
    [[ -e "$MANIFEST" ]] || { echo "seed: no manifest in $RUN_DIR; run create first" >&2; exit 1; }
    PHASE="active"
    [[ "$STEP" == teardown ]] && PHASE="before-teardown"
    node "$KIT/lib/manifest.js" "$MANIFEST" "$ENV_NAME" "$TAG_FILE" "$PHASE"
    if [[ -z "$RUN_RECIPE" ]]; then
      RUN_RECIPE="$(node -e 'const m=require(require("path").resolve(process.argv[1]));process.stdout.write(m.runRecipe||m.seedSpec||"")' "$MANIFEST")"
    fi ;;
esac
[[ -s "$TAG_FILE" ]] || { echo "seed: no run tag in $TAG_FILE" >&2; exit 1; }
TAG="$(tr -d '[:space:]' < "$TAG_FILE")"

if [[ "$COMMAND" == *"{"* ]]; then
  CMD="${COMMAND//\{env\}/$ENV_NAME}"
  CMD="${CMD//\{baseUrl\}/$BASE_URL}"
  CMD="${CMD//\{runDir\}/$RUN_DIR}"
  CMD="${CMD//\{step\}/$STEP}"
  CMD="${CMD//\{recipes\}/$RECIPES}"
  CMD="${CMD//\{runRecipe\}/$RUN_RECIPE}"
  CMD="${CMD//\{runTag\}/$TAG}"
else
  CMD="$COMMAND $ENV_NAME $RUN_DIR $STEP $RECIPES"
fi

LOG="$RUN_DIR/seed-$STEP-$(date -u +%H%M%S).log"
echo "seed: $STEP on $ENV_NAME ($BASE_URL) tag=$TAG recipes=${RECIPES:-from manifest} → log $LOG"

set +e
QA_ENV="$ENV_NAME" QA_BASE_URL="$BASE_URL" QA_RUN_DIR="$RUN_DIR" QA_SEED_STEP="$STEP" \
  QA_SEED_RECIPES="$RECIPES" QA_RUN_RECIPE="$RUN_RECIPE" QA_RUN_TAG="$TAG" \
  bash -c "$CMD" > "$LOG" 2>&1
CODE=$?
set -e

tail -15 "$LOG" || true
if [[ $CODE -ne 0 ]]; then
  echo "seed: $STEP FAILED (exit $CODE). Full output: $LOG" >&2
  exit $CODE
fi
case "$STEP" in
  create|import)
    node "$KIT/lib/manifest.js" "$MANIFEST" "$ENV_NAME" "$TAG_FILE" active ;;
  teardown)
    node "$KIT/lib/manifest.js" "$MANIFEST" "$ENV_NAME" "$TAG_FILE" teardown ;;
esac
echo "seed: $STEP ok. Manifest: $MANIFEST"
