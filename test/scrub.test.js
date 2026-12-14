const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { redact, hasSecret } = require('../scripts/scrub');
const { project } = require('./helpers/project');

const samples = [
  'Cookie: session=SYNTHETIC_COOKIE_VALUE',
  'Set-Cookie: session=SYNTHETIC_COOKIE_VALUE; Secure',
  'Authorization: Bearer SYNTHETIC_REVIEW_TOKEN_123456',
  'x-mcp-remote-auth: Basic SYNTHETIC_REVIEW_TOKEN_123456==',
  '{"message":"Bearer SYNTHETIC_REVIEW_TOKEN_123456"}',
  '{"access_token":"SYNTHETIC_REVIEW_TOKEN_123456"}',
  'refresh_token=SYNTHETIC_REVIEW_TOKEN_123456',
  'id_token=SYNTHETIC_REVIEW_TOKEN_123456',
  'client_secret=SYNTHETIC_REVIEW_TOKEN_123456',
  'code_verifier=SYNTHETIC_REVIEW_TOKEN_123456',
  'MCP_INSPECTOR_API_TOKEN=SYNTHETIC_REVIEW_TOKEN_123456',
  'MCP_PROXY_AUTH_TOKEN=SYNTHETIC_REVIEW_TOKEN_123456',
  'https://example.test/callback?code=SYNTHETIC_REVIEW_TOKEN_123456&state=public',
  'eyJabcdefghijklm.abcdefghijklm.abcdefghijklm',
];
for (const [i, sample] of samples.entries()) test(`redacts supported secret shape ${i + 1} and is idempotent`, () => {
  assert.equal(hasSecret(sample), true);
  const cleaned = redact(sample);
  assert.notEqual(cleaned, sample);
  assert.equal(hasSecret(cleaned), false);
  assert.equal(redact(cleaned), cleaned);
});

test('preserves public bearer challenges and ordinary prose', () => {
  const publicText = 'WWW-Authenticate: Bearer resource_metadata="https://example.test/metadata"\ngrepped for cookie:\n';
  assert.equal(redact(publicText), publicText);
  assert.equal(hasSecret(publicText), false);
});

for (const ext of ['json', 'JSON', 'md', 'txt', 'log', 'yml', 'yaml']) test(`scrubs and verifies nested .${ext} evidence`, (t) => {
  const f = project(t);
  const relative = `qa-runs/fixture/network/sample.${ext}`;
  f.write(relative, '{"message":"Bearer SYNTHETIC_REVIEW_TOKEN_123456"}');
  f.write('.playwright-cli/session/console.log', 'transient output');
  const result = f.run('scrub.sh', ['qa-runs/fixture']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /scrub: clean/);
  const content = fs.readFileSync(path.join(f.root, relative), 'utf8');
  assert.doesNotMatch(content, /SYNTHETIC_REVIEW_TOKEN_123456/);
  assert.equal(JSON.parse(content).message, 'Bearer [REDACTED]');
  assert.equal(fs.existsSync(path.join(f.root, '.playwright-cli/session/console.log')), false);
  const again = f.run('scrub.sh', ['qa-runs/fixture']);
  assert.equal(again.status, 0);
  assert.match(again.stdout, /0 file\(s\) redacted/);
});

test('fails verification on secrets in protected JSON without modifying the manifest', (t) => {
  const f = project(t);
  const manifest = { env: 'STAGING-A', notes: ['Bearer SYNTHETIC_REVIEW_TOKEN_123456'] };
  f.write('qa-runs/fixture/manifest.json', manifest);
  const result = f.run('scrub.sh', ['qa-runs/fixture']);
  assert.equal(result.status, 2);
  assert.doesNotMatch(result.stdout, /scrub: clean/);
  assert.doesNotMatch(result.stderr, /SYNTHETIC_REVIEW_TOKEN_123456/);
  assert.match(result.stderr, /manifest.json/);
  assert.deepEqual(f.read('qa-runs/fixture/manifest.json'), manifest);
});

test('leaves binary media and non-secret manifests unchanged', (t) => {
  const f = project(t);
  f.write('qa-runs/fixture/manifest.json', { env: 'STAGING-A', entities: [] });
  const binary = Buffer.from([0, 1, 255, 17]);
  const file = path.join(f.root, 'qa-runs/fixture/image.png');
  fs.writeFileSync(file, binary);
  const result = f.run('scrub.sh', ['qa-runs/fixture']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(fs.readFileSync(file), binary);
  assert.deepEqual(f.read('qa-runs/fixture/manifest.json'), { env: 'STAGING-A', entities: [] });
});

test('refuses symlinked files rather than reporting incomplete output as clean', (t) => {
  const f = project(t);
  f.write('qa-runs/fixture/report.md', 'public');
  f.write('outside.json', { access_token: 'SYNTHETIC_REVIEW_TOKEN_123456' });
  fs.symlinkSync(path.join(f.root, 'outside.json'), path.join(f.root, 'qa-runs/fixture/linked.json'));
  const result = f.run('scrub.sh', ['qa-runs/fixture']);
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout, /scrub: clean/);
  assert.equal(f.read('outside.json').access_token, 'SYNTHETIC_REVIEW_TOKEN_123456');
});
