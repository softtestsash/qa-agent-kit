const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { project, kit } = require('./helpers/project');

test('offline reference project: validate, initialize, seed, inspect leftovers, teardown and scrub', (t) => {
  const f = project(t);
  fs.cpSync(path.join(kit, 'examples/minimal-project'), f.root, { recursive: true });
  const run = (script, args = []) => {
    const result = f.run(script, args);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return result.stdout.trim();
  };
  assert.equal(run('lib/profile.js', ['--validate']), 'ok');
  run('setup-files.js');
  const dir = run('run-init.js', ['reference']);
  run('seed.sh', ['LOCAL', dir, 'create', 'widgets']);
  run('seed.sh', ['LOCAL', dir, 'import']);
  const leftovers = JSON.parse(run('runs.sh', ['--leftovers', '--json']));
  assert.equal(leftovers.length, 1);
  assert.equal(leftovers[0].env, 'LOCAL');
  assert.equal(leftovers[0].data, 'LEFT 2');
  run('seed.sh', ['LOCAL', dir, 'teardown']);
  assert.equal(fs.existsSync(path.join(f.root, dir, 'example-data.json')), false);
  assert.equal(f.read(`${dir}/manifest.json`).teardown.deleted.length, 2);
  run('scrub.sh', [dir]);
  assert.deepEqual(JSON.parse(run('runs.sh', ['--leftovers', '--json'])), []);
  assert.deepEqual(JSON.parse(run('runs.sh', ['--json'])), []); // no brief: omitted after cleanup
});
