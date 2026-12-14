const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../scripts/lib/profile');
const { project } = require('./helpers/project');

test('loads valid profiles and resolves names case-insensitively', (t) => {
  const f = project(t);
  assert.deepEqual(P.validate(f.profile, f.root), { errors: [], warnings: [] });
  assert.equal(P.load(f.root).root, f.root);
  assert.equal(P.resolveEnv(f.profile, f.root, 'staging-a').name, 'STAGING-A');
  assert.throws(() => P.resolveEnv(f.profile, f.root, 'prod'), /forbids/);
  assert.throws(() => P.resolveEnv(f.profile, f.root, 'missing'), /unknown environment/);
});

const invalidProfiles = [
  ['missing group', (p) => { delete p.environments.list[0].group; }],
  ['blank group', (p) => { p.environments.list[0].group = ' '; }],
  ['non-string group', (p) => { p.environments.list[0].group = 7; }],
  ['group with spaces', (p) => { p.environments.list[0].group = 'STAGING TEAM'; }],
  ['missing forbidden groups', (p) => { delete p.environments.forbiddenGroups; }],
  ['empty forbidden groups', (p) => { p.environments.forbiddenGroups = []; }],
  ['invalid forbidden group', (p) => { p.environments.forbiddenGroups = [null]; }],
  ['duplicate names', (p) => { p.environments.list[1].name = 'staging-a'; }],
  ['non-string name', (p) => { p.environments.list[0].name = 42; }],
  ['relative URL', (p) => { p.environments.list[0].baseUrl = '/app'; }],
  ['non-HTTP URL', (p) => { p.environments.list[0].baseUrl = 'file:///tmp/app'; }],
  ['URL credentials', (p) => { p.environments.list[0].baseUrl = 'https://user:synthetic-secret@example.test'; }],
  ['URL whitespace', (p) => { p.environments.list[0].baseUrl = ' https://example.test'; }],
  ['non-string URL', (p) => { p.environments.list[0].baseUrl = {}; }],
  ['empty environment list', (p) => { p.environments.list = []; }],
  ['null environment', (p) => { p.environments.list = [null]; }],
  ['unknown default', (p) => { p.environments.default = 'OTHER'; }],
  ['forbidden default', (p) => { p.environments.default = 'prod'; }],
  ['unsupported version', (p) => { p.schemaVersion = 2; }],
  ['missing credentials path', (p) => { p.auth.credentials.source = 'json-file'; }],
  ['invalid key pattern', (p) => { p.auth.credentials.usernameKey = 'USERNAME'; }],
  ['empty form steps', (p) => { p.auth.login = { method: 'form', form: { steps: [] } }; }],
  ['invalid form step', (p) => { p.auth.login = { method: 'form', form: { steps: [{ fill: 'password' }] } }; }],
  ['ambiguous form step', (p) => { p.auth.login = { method: 'form', form: { steps: [{ click: '#a', waitFor: '#b' }] } }; }],
  ['missing API path', (p) => { delete p.auth.login.api.path; }],
  ['missing custom adapter', (p) => { p.auth.login = { method: 'custom', custom: '.qa-kit/missing.js' }; }],
  ['invalid browser hosts', (p) => { p.browser = { stubHosts: 'example.test' }; }],
  ['invalid cookies', (p) => { p.browser = { cookies: [null] }; }],
  ['invalid roles', (p) => { p.auth.roles = 'admin'; }],
  ['invalid prefix', (p) => { p.testData.runTagPrefix = 'prefix with spaces'; }],
  ['invalid automation', (p) => { p.automation = { framework: 'other' }; }],
  ['invalid seed', (p) => { p.seed = { command: 7 }; }],
  ['invalid tracker', (p) => { p.tracker = { kind: 'other' }; }],
];
for (const [label, change] of invalidProfiles) test(`rejects ${label}`, (t) => {
  const f = project(t);
  change(f.profile);
  assert.ok(P.validate(f.profile, f.root).errors.length > 0);
  f.writeProfile();
  const result = f.run('lib/profile.js', ['--validate']);
  assert.equal(result.status, 1, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /synthetic-secret/);
});

for (const value of [null, [], 'profile', 42]) test(`rejects non-object profile ${JSON.stringify(value)}`, (t) => {
  const f = project(t);
  assert.ok(P.validate(value, f.root).errors.length > 0);
});

test('direct environment resolution also rejects unclassified environments', (t) => {
  const f = project(t);
  delete f.profile.environments.list[0].group;
  assert.equal(P.isForbidden(f.profile, f.profile.environments.list[0]), true);
  assert.throws(() => P.resolveEnv(f.profile, f.root, 'STAGING-A'), /group/);
});

test('validates external environment files as strictly as inline lists', (t) => {
  const f = project(t);
  f.profile.environments.file = '.qa-kit/environments.json';
  f.write('.qa-kit/environments.json', f.profile.environments.list);
  assert.equal(P.validate(f.profile, f.root).errors.length, 0);
  delete f.profile.environments.list[0].group;
  f.write('.qa-kit/environments.json', f.profile.environments.list);
  assert.ok(P.validate(f.profile, f.root).errors.some((e) => e.includes('group')));
  f.write('.qa-kit/environments.json', '{');
  assert.ok(P.validate(f.profile, f.root).errors.length > 0);
});

test('valid form and custom profiles remain supported', (t) => {
  const f = project(t);
  f.profile.auth.login = { method: 'form', form: { path: '/login', steps: [
    { fill: 'username', locator: '#username' }, { fill: 'password', locator: '#password' },
    { click: '#submit' }, { waitFor: '#dashboard', optional: true },
  ] } };
  assert.equal(P.validate(f.profile, f.root).errors.length, 0);
  f.write('.qa-kit/adapters/login.js', 'module.exports = async () => {};');
  f.profile.auth.login = { method: 'custom', custom: '.qa-kit/adapters/login.js' };
  assert.equal(P.validate(f.profile, f.root).errors.length, 0);
});
