#!/usr/bin/env node
// Logs a QA-agent browser session in without the password ever appearing on a command line or
// in output, and saves a Playwright storage-state file that session.sh loads into playwright-cli.
//
//   node login.js --env <NAME> [--role admin] [--out <file>]
//     [--manifest <runDir>/manifest.json] [--via-form [--screenshot <png>]]
//
// How it logs in comes from .qa-kit/profile.json → auth.login.method:
//   form    fills the login page step by step (auth.login.form)
//   api     POSTs the credentials (auth.login.api) and keeps the cookies
//   custom  calls the project's adapter module (auth.login.custom) with a Playwright context
// --via-form forces the form method (a real UI login), if auth.login.form is configured.
//
// Credentials: the shared login for <role> from auth.credentials, or with --manifest the
// run-owned user the seed created for <role> (entity kind "user", label <role>). A run-owned
// user's password comes from the project's auth.runUserPassword adapter; the kit never stores one.
//
// Guardrail: refuses any environment in environments.forbiddenGroups. There is no override.
const fs = require('fs');
const path = require('path');
const P = require('./lib/profile');

function parseArgs(argv) {
  const args = { role: 'admin', viaForm: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--env' || a === '--ns') args.env = argv[++i];
    else if (a === '--role') args.role = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--manifest') args.manifest = argv[++i];
    else if (a === '--via-form') args.viaForm = true;
    else if (a === '--screenshot') args.screenshot = argv[++i];
    else if (a === '--help' || a === '-h') args.help = true;
  }
  return args;
}

function fail(message) {
  console.error(`login: ${message}`);
  process.exit(1);
}

function runUserCredentials(profile, root, manifestFile, role, envName) {
  const file = path.resolve(manifestFile);
  if (!fs.existsSync(file)) fail(`manifest not found: ${manifestFile}`);
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  const manifestEnv = manifest.env ?? manifest.namespace;
  if (String(manifestEnv).toUpperCase() !== envName.toUpperCase()) {
    fail(
      `manifest is for ${manifestEnv}, not ${envName}: run-owned users only exist where they were seeded`
    );
  }
  if (manifest.teardown) fail('manifest has been torn down: its users are deleted');
  const user = (manifest.entities ?? []).find((e) => e.kind === 'user' && e.label === role);
  if (!user || !user.id) {
    fail(
      `manifest has no run-owned "${role}" user. Seed one with the project's seed (seed.sh <ENV> <runDir> create <recipe>)`
    );
  }
  const username = (user.login && user.login.username) || user.name;
  const adapter = P.get(profile, 'auth.runUserPassword');
  if (!adapter)
    fail(
      'auth.runUserPassword is not set in the profile, so the kit cannot get a run-owned user\'s password. Add the adapter (see the profile contract).'
    );
  const passwordFor = require(path.join(root, adapter));
  const fn = typeof passwordFor === 'function' ? passwordFor : passwordFor.passwordFor;
  if (typeof fn !== 'function') fail(`${adapter} must export a function (entity) => password`);
  const password = fn(user);
  if (!username || !password) fail(`could not get a login for run-owned "${role}"`);
  return { username, password, source: 'run' };
}

/** Replaces {username}/{password} in every string of a body template. */
function fillTemplate(value, creds) {
  if (typeof value === 'string')
    return value.replace(/\{username\}/g, creds.username).replace(/\{password\}/g, creds.password);
  if (Array.isArray(value)) return value.map((v) => fillTemplate(v, creds));
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fillTemplate(v, creds)]));
  return value;
}

async function formLogin(page, baseUrl, form, creds) {
  await page.goto(new URL(form.path || '/', baseUrl).toString(), { waitUntil: 'domcontentloaded' });
  for (const step of form.steps) {
    try {
      if (step.fill) {
        if (!['username', 'password'].includes(step.fill))
          fail(`form step fill must be "username" or "password" (got "${step.fill}")`);
        await page.locator(step.locator).first().fill(creds[step.fill], { timeout: 15000 });
      } else if (step.click) {
        await page.locator(step.click).first().click({ timeout: step.optional ? 3000 : 15000 });
      } else if (step.waitFor) {
        await page.locator(step.waitFor).first().waitFor({ state: 'visible', timeout: 15000 });
      }
    } catch (err) {
      if (!step.optional) {
        // The error names the locator, never a value.
        fail(`form step ${JSON.stringify(step)} failed: ${err.message.split('\n')[0]}`);
      }
    }
  }
  if (form.successUrlPattern) {
    await page
      .waitForURL(new RegExp(form.successUrlPattern), { timeout: 30000 })
      .catch(() => fail(`form login did not reach ${form.successUrlPattern} (on ${page.url()})`));
  } else {
    await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.env) {
    console.log(
      'Usage: node login.js --env <NAME> [--role admin] [--out <file>] [--manifest <path>] [--via-form [--screenshot <png>]]'
    );
    process.exit(args.help ? 0 : 1);
  }

  let root;
  let profile;
  let env;
  let creds;
  try {
    ({ root, profile } = P.load());
    env = P.resolveEnv(profile, root, args.env);
    creds = args.manifest
      ? runUserCredentials(profile, root, args.manifest, args.role, env.name)
      : P.credentials(profile, root, args.role);
  } catch (err) {
    fail(err.message);
  }

  const login = profile.auth.login;
  const method = args.viaForm ? 'form' : login.method;
  if (method === 'form' && !(login.form && Array.isArray(login.form.steps)))
    fail('--via-form needs auth.login.form.steps in the profile');

  const out = path.resolve(
    args.out ??
      path.join(P.authDir(root), `${env.name}-${creds.source === 'run' ? 'run-' : ''}${args.role}.json`)
  );
  fs.mkdirSync(path.dirname(out), { recursive: true, mode: 0o700 });

  const pw = P.projectRequire(root, ['playwright', 'playwright-core', '@playwright/test']);
  if (!pw || !pw.chromium)
    fail('Playwright is not installed in this project: `npm i -D @playwright/cli` (it brings playwright-core)');
  const { chromium } = pw;
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    browser = await chromium.launch({ headless: true });
  }
  try {
    const baseUrl = env.baseUrl;
    const context = await browser.newContext({ baseURL: baseUrl });
    const browserCfg = profile.browser || {};
    const { hostname } = new URL(baseUrl);
    if (Array.isArray(browserCfg.cookies) && browserCfg.cookies.length) {
      await context.addCookies(
        browserCfg.cookies.map((c) => ({ path: '/', domain: hostname, ...c }))
      );
    }
    if (browserCfg.localStorage && Object.keys(browserCfg.localStorage).length) {
      await context.addInitScript((items) => {
        Object.entries(items).forEach(([k, v]) => {
          try {
            window.localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
          } catch {
            // storage unavailable on this page
          }
        });
      }, browserCfg.localStorage);
    }
    for (const glob of browserCfg.stubHosts || []) {
      await context.route(glob, (route) => route.fulfill({ status: 200, body: '' }));
    }

    const page = await context.newPage();
    if (method === 'form') {
      await formLogin(page, baseUrl, login.form, creds);
      if (args.screenshot) {
        fs.mkdirSync(path.dirname(path.resolve(args.screenshot)), { recursive: true });
        await page.screenshot({ path: args.screenshot });
      }
    } else if (method === 'api') {
      const api = login.api;
      const body = fillTemplate(api.body || { username: '{username}', password: '{password}' }, creds);
      const opts = { failOnStatusCode: false };
      if (api.contentType === 'form') opts.form = body;
      else opts.data = body;
      const response = await context.request.post(api.path.replace(/^\//, ''), opts);
      if (!response.ok())
        fail(`${api.path} returned HTTP ${response.status()} for role "${args.role}" on ${env.name}`);
    } else {
      const adapter = require(path.join(root, login.custom));
      const fn = typeof adapter === 'function' ? adapter : adapter.login;
      if (typeof fn !== 'function') fail(`${login.custom} must export an async login function`);
      await fn({ baseUrl, username: creds.username, password: creds.password, role: args.role, context, page });
    }

    // Confirm the session really authenticates the app, not just the login call.
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
    const loginPath = (login.form && login.form.path) || '/login';
    const landed = new URL(page.url()).pathname;
    if ((loginPath.length > 1 && landed.startsWith(loginPath)) || /\/(log-?in|sign-?in)(\b|\/|\?|$)/i.test(landed)) {
      fail(`login looked successful but the app redirected to ${page.url()}`);
    }

    await context.storageState({ path: out });
    fs.chmodSync(out, 0o600);
    console.log(
      JSON.stringify({
        ok: true,
        env: env.name,
        role: args.role,
        user: creds.source === 'run' ? creds.username : `shared (${creds.label})`,
        method,
        baseUrl,
        landedOn: page.url(),
        stateFile: out,
      })
    );
  } finally {
    await browser.close();
  }
}

main().catch((err) => fail(err.message));
