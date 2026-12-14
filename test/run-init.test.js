const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const P = require('../scripts/lib/profile');
const { createRun } = require('../scripts/run-init');
const { resolveRunDir } = require('../scripts/lib/run-path');
const { project } = require('./helpers/project');

test('tags and run folders stay unique within the same minute', (t) => {
  const f = project(t);
  const now = new Date('2026-12-11T12:34:00Z');
  const tags = new Set(Array.from({ length: 200 }, () => P.runTag(f.profile, now)));
  assert.equal(tags.size, 200);
  for (const tag of tags) assert.match(tag, /^QA-FIXTURE-202612111234-[a-f0-9-]{36}$/);
  const first = createRun(f.root, f.profile, 'example', now);
  const second = createRun(f.root, f.profile, 'example', now);
  assert.notEqual(first, second);
  assert.notEqual(fs.readFileSync(path.join(f.root, first, 'run-tag.txt'), 'utf8'),
    fs.readFileSync(path.join(f.root, second, 'run-tag.txt'), 'utf8'));
});

test('refuses an existing run folder without overwriting its tag or evidence', (t) => {
  const f = project(t);
  const original = P.runTag;
  P.runTag = () => 'QA-FIXTURE-202612111234-fixed-suffix';
  t.after(() => { P.runTag = original; });
  const now = new Date('2026-12-11T12:34:00Z');
  const first = createRun(f.root, f.profile, 'example', now);
  f.write(`${first}/report.md`, 'keep existing evidence');
  assert.throws(() => createRun(f.root, f.profile, 'example', now), { code: 'EEXIST' });
  assert.equal(fs.readFileSync(path.join(f.root, first, 'report.md'), 'utf8'), 'keep existing evidence');
  assert.equal(fs.readFileSync(path.join(f.root, first, 'run-tag.txt'), 'utf8').trim(), P.runTag());
});

for (const slug of ['', '../other', 'Uppercase', 'two words', '-start', 'end-', 'a'.repeat(81)])
  test(`rejects invalid run slug ${JSON.stringify(slug)}`, (t) => {
    const f = project(t);
    assert.throws(() => createRun(f.root, f.profile, slug), /slug/);
  });

for (const relative of ['qa-runs/..', 'qa-runs/.', 'qa-runs/../outside', '/tmp/run', 'other/run'])
  test(`refuses unsafe output path ${relative}`, (t) => {
    const f = project(t, { seed: true });
    assert.throws(() => resolveRunDir(f.root, relative), /runDir/);
    assert.equal(f.run('seed.sh', ['STAGING-A', relative, 'create', 'base-data']).status, 1);
    assert.equal(f.run('scrub.sh', [relative]).status, 1);
  });

test('refuses symlinked run roots', (t) => {
  const f = project(t);
  fs.mkdirSync(path.join(f.root, 'outside'));
  fs.symlinkSync(path.join(f.root, 'outside'), path.join(f.root, 'qa-runs'));
  assert.throws(() => createRun(f.root, f.profile, 'example'), /symbolic links/);
  assert.deepEqual(fs.readdirSync(path.join(f.root, 'outside')), []);
});
