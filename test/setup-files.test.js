const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { initializeNotes } = require('../scripts/setup-files');
const { project } = require('./helpers/project');

test('initializes missing project notes from templates', (t) => {
  const f = project(t);
  assert.deepEqual(initializeNotes(f.root), [
    { file: '.qa-kit/app-notes.md', created: true },
    { file: '.qa-kit/known-issues.md', created: true },
  ]);
  assert.match(fs.readFileSync(path.join(f.root, '.qa-kit/app-notes.md'), 'utf8'), /Core flows/);
  assert.ok(fs.readFileSync(path.join(f.root, '.qa-kit/known-issues.md'), 'utf8').length > 0);
});

test('repeat setup preserves human notes, known issues, adapters and CLAUDE.md byte-for-byte', (t) => {
  const f = project(t);
  const contents = {
    '.qa-kit/app-notes.md': '# Human notes\r\nKeep these quirks.\r\n',
    '.qa-kit/known-issues.md': '# Known issues\n| BUG-1 | existing issue |\n',
    '.qa-kit/adapters/login.js': 'module.exports = async () => { /* customized */ };\n',
    '.qa-kit/adapters/run-user-password.js': 'module.exports = () => "synthetic";\n',
    'CLAUDE.md': '# Existing team rules\n',
  };
  for (const [file, content] of Object.entries(contents)) f.write(file, content);
  for (let i = 0; i < 2; i++) {
    const result = f.run('setup-files.js');
    assert.equal(result.status, 0, result.stderr);
    assert.ok(JSON.parse(result.stdout).every((item) => item.created === false));
    for (const [file, content] of Object.entries(contents))
      assert.equal(fs.readFileSync(path.join(f.root, file), 'utf8'), content);
  }
});

test('creates only the missing file during a partial setup', (t) => {
  const f = project(t);
  f.write('.qa-kit/known-issues.md', 'preserve reviewed issues');
  assert.deepEqual(initializeNotes(f.root).map((v) => v.created), [true, false]);
  assert.equal(fs.readFileSync(path.join(f.root, '.qa-kit/known-issues.md'), 'utf8'), 'preserve reviewed issues');
});
