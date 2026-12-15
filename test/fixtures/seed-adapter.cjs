// Offline adapter: records invocations and edits local JSON only. Never contacts an app.
const fs = require('fs');
const path = require('path');
const { QA_ENV: env, QA_RUN_DIR: dir, QA_RUN_TAG: runTag, QA_SEED_STEP: step } = process.env;
const mode = process.env.QA_TEST_ADAPTER_MODE;
fs.appendFileSync('.adapter-calls.log', `${step} ${env}\n`);
if (mode === 'exit-error') process.exit(7);
const file = path.join(dir, 'manifest.json');
let manifest = step === 'create' ? { env, runTag, entities: [], notes: [] }
  : JSON.parse(fs.readFileSync(file, 'utf8'));
if (step === 'teardown') {
  manifest.teardown = { deleted: manifest.entities.map((e) => ({ id: e.id })), failed: [] };
  if (mode === 'failed-deletion') {
    const failed = manifest.teardown.deleted.pop();
    manifest.teardown.failed.push({ ...failed, status: 500 });
  }
  if (mode === 'empty-teardown') manifest.teardown = {};
  if (mode === 'unrecorded-teardown') manifest.teardown = { deleted: [], failed: [] };
  if (mode === 'missing-teardown') delete manifest.teardown;
  if (mode === 'duplicate-outcome') manifest.teardown.deleted[1] = manifest.teardown.deleted[0];
  if (mode === 'unknown-outcome') manifest.teardown.deleted[0] = { id: 'unknown' };
} else manifest.entities.push({ kind: 'widget', id: String(manifest.entities.length + 1), name: `${runTag} widget` });
if (mode === 'wrong-env') manifest.env = 'STAGING-B';
if (mode === 'wrong-tag') manifest.runTag = 'OTHER-RUN';
if (mode === 'missing-entities') delete manifest.entities;
if (mode === 'null-manifest') manifest = null;
if (mode !== 'no-manifest') fs.writeFileSync(file, mode === 'invalid-json' ? '{' : JSON.stringify(manifest));
