// A complete offline adapter. All data is local; this script makes no network requests.
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');

const { QA_ENV: env, QA_RUN_DIR: dir, QA_RUN_TAG: runTag, QA_SEED_STEP: step } = process.env;
const profile = JSON.parse(fs.readFileSync('.qa-kit/profile.json', 'utf8'));
const target = profile.environments.list.find((e) => e.name === env);
if (!target || profile.environments.forbiddenGroups.some((g) => g.toUpperCase() === target.group.toUpperCase()))
  throw new Error('unknown or forbidden environment');
if (!dir || !runTag || !['create', 'import', 'teardown'].includes(step)) throw new Error('missing seed inputs');

const file = path.join(dir, 'manifest.json');
const dataFile = path.join(dir, 'example-data.json');
const manifest = step === 'create' ? { env, runTag, entities: [], notes: ['Offline example only'] }
  : JSON.parse(fs.readFileSync(file, 'utf8'));
if (manifest.env !== env || manifest.runTag !== runTag) throw new Error('manifest ownership mismatch');

if (step === 'teardown') {
  fs.rmSync(dataFile, { force: true });
  manifest.teardown = { deleted: manifest.entities.map((e) => ({ id: e.id })), failed: [] };
} else {
  if (manifest.teardown) throw new Error('run is already torn down');
  manifest.entities.push({ kind: 'widget', id: randomUUID(), name: `${runTag} example widget` });
  fs.writeFileSync(dataFile, JSON.stringify(manifest.entities, null, 2));
}
fs.writeFileSync(file, JSON.stringify(manifest, null, 2));
