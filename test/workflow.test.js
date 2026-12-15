const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');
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

test('run status requires a matching approval from the latest report attempt', (t) => {
  const f = project(t);
  const dir = 'qa-runs/review-example';
  const report = '# Report\r\n\r\nNo issues observed.\r\n';
  const status = () => {
    const result = f.run('runs.sh', ['--json']);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout)[0].state;
  };
  const hash = createHash('sha256').update(report).digest('hex');
  const approval = `Status: APPROVED\nDocument: ${dir}/report.md\nSHA-256: ${hash}\n`;
  f.write(`${dir}/report.md`, report);
  assert.equal(status(), 'to review');
  f.write(`${dir}/quality/report/attempt-9/approval.md`, approval);
  assert.equal(status(), 'reviewed');
  f.write(`${dir}/report.md`, 'Changed report\n');
  assert.equal(status(), 'to review');
  f.write(`${dir}/report.md`, report);
  f.write(`${dir}/quality/report/attempt-10/round-1-review.md`, 'Verdict: REVISE\n');
  assert.equal(status(), 'to review');
  f.write(`${dir}/quality/report/attempt-10/approval.md`, approval.replace('APPROVED', 'HELD'));
  assert.equal(status(), 'to review');
});
