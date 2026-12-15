const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { project } = require('./helpers/project');

const run = 'qa-runs/fixture';
const manifestFile = `${run}/manifest.json`;
function seed(f, step, env = 'STAGING-A', mode) {
  return f.run('seed.sh', [env, run, step, ...(step === 'create' ? ['base-data'] : [])],
    { QA_TEST_ADAPTER_MODE: mode || '' });
}
function success(result) { assert.equal(result.status, 0, result.stdout + result.stderr); }
function created(t) {
  const f = project(t, { seed: true });
  success(seed(f, 'create'));
  return f;
}
function calls(f) { return fs.readFileSync(path.join(f.root, '.adapter-calls.log'), 'utf8'); }

test('seed create/import/teardown lifecycle preserves ownership and records cleanup', (t) => {
  const f = created(t);
  const tag = fs.readFileSync(path.join(f.root, run, 'run-tag.txt'), 'utf8').trim();
  assert.equal(f.read(manifestFile).runTag, tag);
  success(seed(f, 'import'));
  assert.equal(f.read(manifestFile).entities.length, 2);
  success(seed(f, 'teardown'));
  assert.equal(f.read(manifestFile).teardown.deleted.length, 2);
  assert.deepEqual(f.read(manifestFile).teardown.failed, []);
});

for (const step of ['import', 'teardown']) test(`rejects ${step} on a different environment before invoking adapter`, (t) => {
  const f = created(t);
  const before = calls(f);
  const manifest = f.read(manifestFile);
  const result = seed(f, step, 'STAGING-B');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /environment does not match/);
  assert.equal(calls(f), before);
  assert.deepEqual(f.read(manifestFile), manifest);
});

for (const step of ['create', 'import', 'teardown']) test(`refuses forbidden environment for ${step}`, (t) => {
  const f = project(t, { seed: true });
  const result = seed(f, step, 'PROD');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /forbids/);
  assert.equal(fs.existsSync(path.join(f.root, '.adapter-calls.log')), false);
});

for (const [label, mutate] of [
  ['run tag mismatch', (m) => { m.runTag = 'OTHER'; }],
  ['missing run tag', (m) => { delete m.runTag; }],
  ['missing environment', (m) => { delete m.env; }],
  ['conflicting legacy namespace', (m) => { m.namespace = 'STAGING-B'; }],
  ['missing entities', (m) => { delete m.entities; }],
  ['invalid entity', (m) => { m.entities = [null]; }],
  ['empty entity ID', (m) => { m.entities[0].id = ''; }],
]) test(`rejects ${label} before teardown`, (t) => {
  const f = created(t);
  const m = f.read(manifestFile);
  mutate(m);
  f.write(manifestFile, m);
  const before = calls(f);
  assert.equal(seed(f, 'teardown').status, 1);
  assert.equal(calls(f), before);
});

for (const mode of ['wrong-env', 'wrong-tag', 'invalid-json', 'missing-entities', 'null-manifest', 'no-manifest'])
  test(`rejects successful create with ${mode} output`, (t) => {
    const f = project(t, { seed: true });
    assert.equal(seed(f, 'create', 'STAGING-A', mode).status, 1);
  });

for (const mode of ['wrong-env', 'wrong-tag', 'invalid-json']) test(`validates manifest again after import: ${mode}`, (t) => {
  const f = created(t);
  assert.equal(seed(f, 'import', 'STAGING-A', mode).status, 1);
});

for (const mode of ['empty-teardown', 'unrecorded-teardown', 'missing-teardown', 'failed-deletion', 'wrong-env', 'wrong-tag'])
  test(`rejects unsafe teardown result: ${mode}`, (t) => {
    const f = created(t);
    assert.equal(seed(f, 'teardown', 'STAGING-A', mode).status, 1);
  });

test('does not import into an already torn-down run', (t) => {
  const f = created(t);
  success(seed(f, 'teardown'));
  const before = calls(f);
  assert.equal(seed(f, 'import').status, 1);
  assert.equal(calls(f), before);
});

test('allows retrying teardown after a recorded failed deletion', (t) => {
  const f = created(t);
  assert.equal(seed(f, 'teardown', 'STAGING-A', 'failed-deletion').status, 1);
  success(seed(f, 'teardown'));
  assert.deepEqual(f.read(manifestFile).teardown.failed, []);
});

for (const mode of ['duplicate-outcome', 'unknown-outcome']) {
  test(`reports ${mode} as unverified cleanup until teardown succeeds`, (t) => {
    const f = created(t);
    success(seed(f, 'import'));
    const result = seed(f, 'teardown', 'STAGING-A', mode);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /identify each entity exactly once/);
    const list = () => {
      const result = f.run('runs.sh', ['--leftovers', '--json']);
      success(result);
      return JSON.parse(result.stdout);
    };
    assert.deepEqual(list().map((r) => [r.run, r.data]), [['fixture', 'UNVERIFIED']]);
    success(seed(f, 'teardown'));
    assert.deepEqual(list(), []);
  });
}

test('distinguishes shared IDs by kind or ref and rejects an ambiguous ID', (t) => {
  const f = created(t);
  const m = f.read(manifestFile);
  m.entities = [
    { kind: 'widget', id: 1, ref: '/widgets/1' },
    { kind: 'gadget', id: '1', ref: '/gadgets/1' },
  ];
  m.teardown = { deleted: [{ id: 1, kind: 'widget' }, { ref: '/gadgets/1' }], failed: [] };
  f.write(manifestFile, m);
  const list = () => JSON.parse(f.run('runs.sh', ['--leftovers', '--json']).stdout);
  assert.deepEqual(list(), []);
  m.teardown.deleted[0] = { id: 1 };
  f.write(manifestFile, m);
  assert.equal(list()[0].data, 'UNVERIFIED');
});

test('propagates adapter failure and refuses create on an existing manifest', (t) => {
  const f = project(t, { seed: true });
  assert.equal(seed(f, 'create', 'STAGING-A', 'exit-error').status, 7);
  success(seed(f, 'create'));
  const before = calls(f);
  assert.equal(seed(f, 'create').status, 1);
  assert.equal(calls(f), before);
});

test('returns exit 3 when no seed adapter is configured', (t) => {
  const f = project(t);
  assert.equal(seed(f, 'create').status, 3);
});

test('preserves an existing run tag from the run initializer', (t) => {
  const f = project(t, { seed: true });
  const initialized = f.run('run-init.js', ['example']);
  success(initialized);
  const dir = initialized.stdout.trim();
  const tagFile = path.join(f.root, dir, 'run-tag.txt');
  const before = fs.readFileSync(tagFile, 'utf8');
  success(f.run('seed.sh', ['STAGING-A', dir, 'create', 'base-data']));
  assert.equal(fs.readFileSync(tagFile, 'utf8'), before);
  assert.equal(f.read(`${dir}/manifest.json`).runTag, before.trim());
});
