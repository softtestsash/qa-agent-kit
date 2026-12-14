# Offline reference project

This profile and seed adapter demonstrate the script lifecycle without an application, browser,
credentials or network access. The login configuration is illustrative; no server is provided
at the configured URL. Browser login and agent-generated plans/reports need a real test app.

Copy this folder to a temporary location before trying it. From the copy, set `QA_KIT_DIR` to
the absolute path of your qa-agent-kit checkout, then run:

```bash
node "$QA_KIT_DIR/scripts/lib/profile.js" --validate
node "$QA_KIT_DIR/scripts/setup-files.js"
RUN_DIR="$(node "$QA_KIT_DIR/scripts/run-init.js" example)"
bash "$QA_KIT_DIR/scripts/seed.sh" LOCAL "$RUN_DIR" create widgets
bash "$QA_KIT_DIR/scripts/seed.sh" LOCAL "$RUN_DIR" import
bash "$QA_KIT_DIR/scripts/runs.sh" --leftovers
bash "$QA_KIT_DIR/scripts/seed.sh" LOCAL "$RUN_DIR" teardown
bash "$QA_KIT_DIR/scripts/scrub.sh" "$RUN_DIR"
bash "$QA_KIT_DIR/scripts/runs.sh" --json
```

Inspect `$RUN_DIR/manifest.json` and its teardown record. Repeating `setup-files.js` preserves
your notes. Each `run-init.js example` creates a different folder and run tag. Trying seed
operations against `PROD` fails before the adapter executes.

`test/workflow.test.js` runs this lifecycle against a temporary copy in CI. The remaining
tests use fault-injecting adapters to exercise failures without touching a real environment.
