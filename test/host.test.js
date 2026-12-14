const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { detect, HOSTS } = require('../scripts/lib/host');
const P = require('../scripts/lib/profile');
const { project } = require('./helpers/project');

test('installed assistants never establish active host or review readiness', () => {
  const result = detect({ env: {}, installed: ['claude', 'codex', 'copilot', 'grok'] });
  assert.equal(result.host, 'unknown');
  assert.equal(result.reviewAdapter, null);
  assert.equal(result.needsConfirmation, true);
  assert.equal(result.reviewStatus, 'unverified');
});

test('session hints select native adapters without revealing marker values', () => {
  for (const [key, host] of [['CODEX_THREAD_ID', 'codex'], ['CLAUDECODE', 'claude-code']]) {
    const result = detect({ env: { [key]: 'synthetic-private-marker' } });
    assert.equal(result.host, host);
    assert.equal(result.reviewAdapter, host);
    assert.equal(result.reviewStatus, 'unverified');
    assert.ok(!JSON.stringify(result).includes('synthetic-private-marker'));
  }
});

test('inherited conflicting hints and explicit host mismatches need resolution', () => {
  for (const options of [
    { env: { CODEX_THREAD_ID: 'a', CLAUDECODE: 'b' } },
    { env: { CODEX_THREAD_ID: 'a' }, configuredHost: 'claude-code' },
  ]) {
    const result = detect(options);
    assert.equal(result.host, 'unknown');
    assert.equal(result.conflict, true);
    assert.equal(result.needsConfirmation, true);
    assert.equal(result.reviewAdapter, null);
  }
});

test('unsupported hosts have no automatic adapter; explicit preferences do not prove capability', () => {
  for (const host of ['copilot', 'grok', 'other']) {
    assert.equal(detect({ env: {}, configuredHost: host }).reviewAdapter, null);
  }
  const result = detect({ env: {}, configuredHost: 'copilot', reviewAdapter: 'codex' });
  assert.equal(result.reviewAdapter, 'codex');
  assert.equal(result.adapterConflict, true);
  assert.equal(result.needsConfirmation, true);
  assert.equal(result.reviewStatus, 'unverified');
});

test('runtime preferences are optional for legacy profiles and strict when present', (t) => {
  const f = project(t);
  assert.equal(P.validate(f.profile, f.root).errors.length, 0);
  for (const host of HOSTS) {
    f.profile.runtime = { host, reviewAdapter: 'auto' };
    assert.equal(P.validate(f.profile, f.root).errors.length, 0);
  }
  for (const runtime of [null, [], 'codex', {}, { host: 'codex' },
    { host: 'auto', reviewAdapter: 'self' }, { host: 'invalid', reviewAdapter: 'auto' }]) {
    f.profile.runtime = runtime;
    assert.ok(P.validate(f.profile, f.root).errors.length > 0);
  }
});

test('host inventory CLI reads preferences without editing project files', (t) => {
  const f = project(t);
  f.profile.runtime = { host: 'grok', reviewAdapter: 'auto' };
  f.writeProfile();
  const file = path.join(f.root, '.qa-kit/profile.json');
  const before = fs.readFileSync(file, 'utf8');
  const result = f.run('host-check.js', [], { CLAUDECODE: '', CODEX_THREAD_ID: '' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).host, 'grok');
  assert.equal(JSON.parse(result.stdout).reviewAdapter, null);
  assert.equal(fs.readFileSync(file, 'utf8'), before);
  assert.deepEqual(fs.readdirSync(path.join(f.root, '.qa-kit')).sort(), ['adapters', 'profile.json']);
});

test('first setup works without a profile but malformed existing JSON fails', (t) => {
  const f = project(t);
  fs.unlinkSync(path.join(f.root, '.qa-kit/profile.json'));
  let result = f.run('host-check.js', [], { CLAUDECODE: '', CODEX_THREAD_ID: '' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).host, 'unknown');
  f.write('.qa-kit/profile.json', '{');
  result = f.run('host-check.js');
  assert.equal(result.status, 1);
});


test('host inventory rejects incomplete runtime preferences without exposing profile text', (t) => {
  const f = project(t);
  for (const runtime of [null, {}, { host: 'codex' }]) {
    f.profile.runtime = runtime;
    f.writeProfile();
    const result = f.run('host-check.js');
    assert.equal(result.status, 1);
  }
  f.write('.qa-kit/profile.json', '{"private":"synthetic-secret",broken');
  const result = f.run('host-check.js');
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stderr, /synthetic-secret/);
});
