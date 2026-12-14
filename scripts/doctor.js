#!/usr/bin/env node
// Preflight for the QA agent: checks this machine, the project profile and an environment are
// ready for a run, so a missing login or a dead environment is found before the agent starts,
// not halfway through.
//
//   doctor.sh [ENV] [role ...] [--login]
//
// Run it from the project. Without an environment it checks the machine, the profile and which
// roles have a login. With one it also checks the environment is known, not forbidden and
// answering. Roles listed after it must have a login. --login really logs each role in (the
// same way session.sh does) and throws the saved session away.
//
// Prints one line per check: ok / warn / FAIL. Exits 1 if anything FAILed. Never prints a
// username or a password.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const P = require('./lib/profile');
const { detect, installedPrograms } = require('./lib/host');

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: doctor.sh [ENV] [role ...] [--login]');
  process.exit(0);
}
const doLogin = args.includes('--login');
const positional = args.filter((a) => !a.startsWith('--'));
const envArg = positional[0];
const roles = positional.slice(1);

let failed = 0;
let warned = 0;
const ok = (msg) => console.log(`  ok    ${msg}`);
function warn(msg) {
  warned += 1;
  console.log(`  warn  ${msg}`);
}
function fail(msg) {
  failed += 1;
  console.log(`  FAIL  ${msg}`);
}
const section = (title) => console.log(`\n${title}`);

let ROOT = null;
let profile = null;

function run(cmd, cmdArgs) {
  try {
    return execFileSync(cmd, cmdArgs, {
      cwd: ROOT || process.cwd(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

function checkProfile() {
  section('Project profile (.qa-kit/profile.json)');
  try {
    ROOT = P.findRoot();
  } catch (err) {
    fail(err.message);
    return false;
  }
  ok(`project root ${ROOT}`);
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(path.join(ROOT, '.qa-kit', 'profile.json'), 'utf8'));
  } catch (err) {
    fail(`profile is not valid JSON: ${err.message}`);
    return false;
  }
  const { errors, warnings } = P.validate(raw, ROOT);
  warnings.forEach(warn);
  errors.forEach(fail);
  if (errors.length) return false;
  profile = raw;
  ok(
    `${profile.app.name} · login ${profile.auth.login.method} · automation ${P.get(profile, 'automation.framework') || 'none'} · tracker ${P.get(profile, 'tracker.kind') || 'none'}`
  );
  if (fs.existsSync(path.join(ROOT, '.qa-kit', 'app-notes.md'))) ok('.qa-kit/app-notes.md found');
  else warn('.qa-kit/app-notes.md not found: the agent will know nothing about the app beyond the profile');
  if (fs.existsSync(path.join(ROOT, '.qa-kit', 'known-issues.md'))) ok('.qa-kit/known-issues.md found');
  else warn('.qa-kit/known-issues.md not found: create it (it can start empty)');
  if (P.get(profile, 'seed.command')) ok('seed adapter configured');
  else ok('no seed adapter: the agent creates its own data through the UI');
  return true;
}

function checkHost() {
  section('Assistant host and independent review');
  const result = detect({ configuredHost: profile?.runtime?.host ?? 'auto',
    reviewAdapter: profile?.runtime?.reviewAdapter ?? 'auto', installed: installedPrograms() });
  console.log(`  info  host ${result.host} · reviewer adapter ${result.reviewAdapter || 'unavailable'}`);
  if (result.needsConfirmation) warn('host identity is unresolved: confirm the current host during setup');
  warn('independent review is unverified by doctor: run the setup smoke check in the live host; document handoffs remain held until verified');
}

function checkMachine() {
  section('This machine');
  const major = Number(process.versions.node.split('.')[0]);
  if (major >= 18) ok(`node ${process.versions.node}`);
  else fail(`node ${process.versions.node}: needs 18 or newer`);

  const version = run('npx', ['--no-install', 'playwright-cli', '--version']);
  if (version) ok(`playwright-cli ${version.split('\n').pop()}`);
  else fail('playwright-cli is not installed in this project: `npm i -D @playwright/cli`');

  if (ROOT) {
    const pw = P.projectRequire(ROOT, ['playwright', 'playwright-core', '@playwright/test']);
    if (pw && pw.chromium) ok('Playwright library resolves from the project (used by login.js)');
    else fail('no playwright / playwright-core in the project: `npm i -D @playwright/cli` brings it');
  }

  const chromePaths = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    path.join(os.homedir(), 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ];
  if (chromePaths.some((p) => fs.existsSync(p))) ok('Google Chrome found');
  else fail('Google Chrome not found: session.sh opens the browser with --browser=chrome. Install Chrome.');

  const cache =
    process.env.PLAYWRIGHT_BROWSERS_PATH ||
    (process.platform === 'darwin'
      ? path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright')
      : path.join(os.homedir(), '.cache', 'ms-playwright'));
  let ffmpegDir = 'ffmpeg';
  try {
    const { createRequire } = require('module');
    const req = createRequire(path.join(ROOT || process.cwd(), 'package.json'));
    const browsersJson = path.join(path.dirname(req.resolve('playwright-core/package.json')), 'browsers.json');
    const entry = JSON.parse(fs.readFileSync(browsersJson, 'utf8')).browsers.find((b) => b.name === 'ffmpeg');
    if (entry) ffmpegDir = `ffmpeg-${entry.revision}`;
  } catch {
    // Fall through with the loose name: the check below then reports "not found".
  }
  if (fs.existsSync(path.join(cache, ffmpegDir))) ok(`${ffmpegDir} found (bug-repro videos can be recorded)`);
  else warn(`${ffmpegDir} not found: bug-repro videos are skipped. Optional: \`npx playwright install ffmpeg\``);

  if (ROOT) {
    [
      ['qa-runs/x', 'qa-runs/'],
      ['.qa-kit/.auth/x', '.qa-kit/.auth/'],
    ].forEach(([probe, label]) => {
      const res = spawnSync('git', ['check-ignore', '-q', probe], { cwd: ROOT });
      if (res.status === 0) ok(`${label} is gitignored`);
      else if (res.status === 128) warn(`not a git repository: make sure ${label} is never committed`);
      else fail(`${label} is NOT gitignored: run output or saved sessions could be committed`);
    });
  }
}

function checkLogins() {
  section('Logins');
  let available = [];
  try {
    const found = P.availableRoles(profile, ROOT);
    available = found.roles;
    if (available.length === 0) fail(`no role has both a username and a password in ${found.label}`);
    else ok(`roles with a login in ${found.label}: ${available.join(', ')}`);
  } catch (err) {
    fail(err.message);
    return [];
  }
  roles.forEach((role) => {
    if (available.includes(role)) ok(`role "${role}" has a login`);
    else fail(`role "${role}" has no shared login: the brief can't use it (or seed a run-owned user)`);
  });
  return available;
}

async function checkEnv() {
  section(`Environment ${envArg}`);
  let env;
  try {
    env = P.resolveEnv(profile, ROOT, envArg);
  } catch (err) {
    fail(err.message);
    return null;
  }
  ok(`${env.name} is in group ${env.group} (${env.baseUrl})`);
  try {
    const started = Date.now();
    const res = await fetch(env.baseUrl, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    const ms = Date.now() - started;
    if (res.status >= 500) fail(`${env.baseUrl} answered HTTP ${res.status}: the environment looks down`);
    else ok(`${env.baseUrl} answered HTTP ${res.status} in ${ms} ms`);
  } catch (err) {
    fail(`${env.baseUrl} did not answer: ${err.message}. VPN off, or the environment is down?`);
    return null;
  }
  return env;
}

function checkLogin(env, role) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-doctor-'));
  const out = path.join(dir, 'state.json');
  const res = spawnSync(
    'node',
    [path.join(__dirname, 'login.js'), '--env', env.name, '--role', role, '--out', out],
    { cwd: ROOT, encoding: 'utf8' }
  );
  fs.rmSync(dir, { recursive: true, force: true });
  if (res.status === 0) ok(`"${role}" logs in on ${env.name}`);
  else fail(`"${role}" could not log in on ${env.name}: ${(res.stderr || '').trim().split('\n').pop()}`);
}

function checkLeftovers() {
  const runsDir = P.runsDir(ROOT);
  if (!fs.existsSync(runsDir)) return;
  const open = fs
    .readdirSync(runsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .filter((d) => {
      const file = path.join(runsDir, d.name, 'manifest.json');
      if (!fs.existsSync(file)) return false;
      try {
        const m = JSON.parse(fs.readFileSync(file, 'utf8'));
        return (m.entities ?? []).length > 0 && (!m.teardown || (m.teardown.failed ?? []).length > 0);
      } catch {
        return false;
      }
    })
    .map((d) => d.name);
  section('Earlier runs');
  if (open.length === 0) ok('no earlier run has seeded data left behind');
  else
    warn(
      `${open.length} earlier run(s) still have seeded data on an environment: ${open.join(', ')}. See runs.sh --leftovers`
    );
}

async function main() {
  const profileOk = checkProfile();
  if (profileOk) checkHost();
  checkMachine();
  if (profileOk) {
    const available = checkLogins();
    if (envArg) {
      const env = await checkEnv();
      if (env && doLogin) {
        const toTry = roles.length > 0 ? roles : ['admin'];
        toTry.filter((r) => available.includes(r)).forEach((r) => checkLogin(env, r));
      }
    } else if (doLogin) {
      warn('--login needs an environment: nothing was logged in');
    }
    checkLeftovers();
  }
  console.log(`\n${failed === 0 ? 'Ready' : 'Not ready'}: ${failed} failed, ${warned} warning(s).`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(`doctor: ${err.message}`);
  process.exit(1);
});
