const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const kit = path.resolve(__dirname, '../..');

function validProfile() {
  return {
    schemaVersion: 1,
    app: { name: 'Fixture app', apiPathPrefix: '/api/' },
    environments: {
      list: [
        { name: 'STAGING-A', group: 'STAGING', baseUrl: 'https://a.example.test/' },
        { name: 'STAGING-B', group: 'STAGING', baseUrl: 'https://b.example.test/' },
        { name: 'PROD', group: 'PROD', baseUrl: 'https://prod.example.test/' },
      ],
      forbiddenGroups: ['PROD'], default: 'STAGING-A',
    },
    auth: {
      credentials: { source: 'env', usernameKey: 'QA_{ROLE}_USERNAME', passwordKey: 'QA_{ROLE}_PASSWORD' },
      login: { method: 'api', api: { path: '/api/login', contentType: 'json' } },
      roles: ['admin'],
    },
    testData: { runTagPrefix: 'QA-FIXTURE', emailPattern: 'qa+{unique}@example.test' },
    automation: { framework: 'none' },
    seed: { command: null, recipes: {} },
  };
}

function project(t, { seed = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-kit-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const profile = validProfile();
  fs.mkdirSync(path.join(root, '.qa-kit/adapters'), { recursive: true });
  if (seed) {
    profile.seed.command = 'node .qa-kit/adapters/seed.cjs';
    fs.copyFileSync(path.join(kit, 'test/fixtures/seed-adapter.cjs'), path.join(root, '.qa-kit/adapters/seed.cjs'));
  }
  const writeProfile = () => fs.writeFileSync(path.join(root, '.qa-kit/profile.json'), JSON.stringify(profile));
  writeProfile();
  function write(file, value) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, typeof value === 'string' ? value : JSON.stringify(value));
  }
  function read(file) { return JSON.parse(fs.readFileSync(path.join(root, file), 'utf8')); }
  function run(script, args = [], extraEnv = {}) {
    const executable = script.endsWith('.sh') ? 'bash' : process.execPath;
    return spawnSync(executable, [path.join(kit, 'scripts', script), ...args], {
      cwd: root, encoding: 'utf8', timeout: 15000,
      env: { ...process.env, ...extraEnv },
    });
  }
  return { root, profile, writeProfile, write, read, run };
}

module.exports = { kit, project, validProfile };
