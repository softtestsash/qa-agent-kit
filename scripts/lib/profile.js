#!/usr/bin/env node
// Shared loader for the project profile (.qa-kit/profile.json). Every kit script uses it, so
// the rules that keep the agent safe (forbidden environments, credentials never printed) live in
// one place. See docs/profile-contract.md in the kit for the shape.
//
// The scripts live in the plugin, but they always act on the PROJECT: the folder at or above
// the current directory that contains .qa-kit/profile.json.
//
// CLI (for the bash scripts):
//   node profile.js --validate           "ok", or the list of problems; exit 0 / 1
//   node profile.js root                 project root
//   node profile.js get <dotted.path>    one value (JSON for objects, plain for strings)
//   node profile.js env <name>           "<NAME> <GROUP> <baseUrl>", refuses forbidden groups
//   node profile.js noise-regex          ERE matching third-party hosts to leave out of evidence
//   node profile.js run-tag              a fresh run tag, e.g. QA-AGENT-202612101530 (UTC)
const fs = require('fs');
const path = require('path');

const PROFILE_REL = path.join('.qa-kit', 'profile.json');

const DEFAULT_NOISE = [
  'google-analytics.com',
  'googletagmanager.com',
  'googleapis.com',
  'doubleclick.net',
  'nr-data.net',
  'sentry.io',
  'intercom',
  'hotjar',
  'segment.io',
  'datadoghq',
];

class ProfileError extends Error {}

function fail(message) {
  throw new ProfileError(message);
}

/** Walks up from `start` to the folder that has .qa-kit/profile.json. */
function findRoot(start = process.cwd()) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, PROFILE_REL))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) {
      fail(
        'no .qa-kit/profile.json in this folder or any parent. Run the setup skill (/qa-agent-kit:setup) in the project first.'
      );
    }
    dir = parent;
  }
}

function readJson(file, what) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    fail(`${what} (${file}) is not readable JSON: ${err.message}`);
  }
}

function get(obj, dotted) {
  return dotted
    .split('.')
    .reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/** Loads and checks the profile. Returns { root, profile }. */
function load(start) {
  const root = findRoot(start);
  const profile = readJson(path.join(root, PROFILE_REL), 'the profile');
  const { errors: problems } = validate(profile, root);
  if (problems.length > 0) {
    fail(
      `.qa-kit/profile.json has problems:\n  - ${problems.join('\n  - ')}\nFix them, or re-run the setup skill.`
    );
  }
  return { root, profile };
}

/** Checks the profile. Returns { errors, warnings }; never includes a credential value. */
function validate(p, root) {
  const problems = [];
  const warnings = [];
  const oneOf = (dotted, allowed, required) => {
    const v = get(p, dotted);
    if (v === undefined || v === null) {
      if (required) problems.push(`${dotted} is missing (one of ${allowed.join(', ')})`);
    } else if (!allowed.includes(v)) {
      problems.push(`${dotted} is "${v}"; expected one of ${allowed.join(', ')}`);
    }
  };
  if (p.schemaVersion !== 1)
    problems.push(`schemaVersion must be 1 (got ${p.schemaVersion})`);
  if (!get(p, 'app.name')) problems.push('app.name is missing');

  const envs = get(p, 'environments');
  if (!envs) problems.push('environments is missing');
  else {
    if (!envs.file && !Array.isArray(envs.list))
      problems.push('environments needs "file" or a "list"');
    if (!Array.isArray(envs.forbiddenGroups))
      problems.push('environments.forbiddenGroups must be a list, e.g. ["PROD"]');
    else if (envs.forbiddenGroups.length === 0)
      warnings.push(
        'environments.forbiddenGroups is empty: nothing stops the agent running against production. Name your production group(s).'
      );
    if (envs.file && !fs.existsSync(path.join(root, envs.file)))
      problems.push(`environments.file not found: ${envs.file}`);
  }

  const source = get(p, 'auth.credentials.source');
  if (!['json-file', 'env', 'dotenv'].includes(source))
    problems.push('auth.credentials.source must be json-file, dotenv or env');
  if (!get(p, 'auth.credentials.usernameKey') || !get(p, 'auth.credentials.passwordKey'))
    problems.push('auth.credentials.usernameKey and passwordKey are required');
  const method = get(p, 'auth.login.method');
  if (!['form', 'api', 'custom'].includes(method))
    problems.push('auth.login.method must be form, api or custom');
  if (method === 'form' && !Array.isArray(get(p, 'auth.login.form.steps')))
    problems.push('auth.login.form.steps is required for method "form"');
  if (method === 'api' && !get(p, 'auth.login.api.path'))
    problems.push('auth.login.api.path is required for method "api"');
  if (method === 'custom') {
    const c = get(p, 'auth.login.custom');
    if (!c) problems.push('auth.login.custom (path to the adapter) is required');
    else if (!fs.existsSync(path.join(root, c)))
      problems.push(`login adapter not found: ${c}`);
  }
  const rup = get(p, 'auth.runUserPassword');
  if (rup && !fs.existsSync(path.join(root, rup)))
    problems.push(`auth.runUserPassword adapter not found: ${rup}`);

  // The default environment must exist and must not be forbidden.
  if (envs && (envs.file || Array.isArray(envs.list)) && problems.length === 0) {
    try {
      const list = environments(p, root);
      list.forEach((e, i) => {
        if (!e.name || !e.baseUrl) problems.push(`environment #${i + 1} needs a name and a baseUrl`);
      });
      if (envs.default) {
        const d = list.find((e) => String(e.name).toUpperCase() === String(envs.default).toUpperCase());
        if (!d) problems.push(`environments.default "${envs.default}" is not in the environment list`);
        else if (Array.isArray(envs.forbiddenGroups) && isForbidden(p, d))
          problems.push(`environments.default "${d.name}" is in forbidden group ${d.group}`);
      }
    } catch (err) {
      problems.push(err.message);
    }
  }

  oneOf('automation.framework', ['cypress', 'playwright', 'none'], false);
  oneOf('tracker.kind', ['jira', 'github', 'linear', 'none'], false);
  oneOf('docs.kind', ['confluence', 'github', 'notion', 'markdown', 'none'], false);
  const seedCmd = get(p, 'seed.command');
  if (seedCmd) {
    const first = String(seedCmd).trim().split(/\s+/)[0];
    if ((first.startsWith('.') || first.includes('/')) && !fs.existsSync(path.join(root, first)))
      problems.push(`seed.command points at ${first}, which does not exist`);
  }
  return { errors: problems, warnings };
}

/** Every environment, from the inline list or the file. */
function environments(profile, root) {
  const envs = profile.environments;
  const list = envs.file
    ? readJson(path.join(root, envs.file), 'environments.file')
    : envs.list;
  if (!Array.isArray(list)) fail('environments must be a JSON array of { name, group, baseUrl }');
  return list;
}

function isForbidden(profile, env) {
  const groups = (profile.environments.forbiddenGroups || []).map((g) => String(g).toUpperCase());
  return groups.includes(String(env.group || '').toUpperCase());
}

/**
 * Finds an environment by name (case-insensitive). Refuses a forbidden group: there is no
 * option to allow it, on purpose.
 */
function resolveEnv(profile, root, name) {
  if (!name) fail('an environment name is required');
  const list = environments(profile, root);
  const env = list.find((e) => String(e.name).toUpperCase() === String(name).toUpperCase());
  if (!env) {
    const known = list
      .filter((e) => !isForbidden(profile, e))
      .map((e) => e.name)
      .join(', ');
    fail(`unknown environment "${name}". Known non-production environments: ${known || 'none'}`);
  }
  if (isForbidden(profile, env)) {
    fail(
      `"${env.name}" is in the ${env.group} group, which the profile forbids: the QA agent never runs there.`
    );
  }
  if (!env.baseUrl) fail(`environment "${env.name}" has no baseUrl`);
  const baseUrl = env.baseUrl.endsWith('/') ? env.baseUrl : `${env.baseUrl}/`;
  return { name: env.name, group: env.group, baseUrl };
}

function keyFor(pattern, role) {
  return pattern.replace(/\{role\}/g, role).replace(/\{ROLE\}/g, role.toUpperCase());
}

function parseDotenv(text) {
  const out = {};
  text.split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_.-]*)\s*=\s*(.*)\s*$/);
    if (!m) return;
    let v = m[2];
    if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
    out[m[1]] = v;
  });
  return out;
}

/** The key/value store credentials come from. Never printed. */
function credentialStore(profile, root) {
  const c = profile.auth.credentials;
  if (c.source === 'env') return { store: process.env, label: 'environment variables' };
  const file = path.join(root, c.path || (c.source === 'dotenv' ? '.env' : ''));
  if (!c.path && c.source === 'json-file') fail('auth.credentials.path is required for json-file');
  if (!fs.existsSync(file))
    fail(`${path.relative(root, file)} not found: ask a teammate for it (never commit it)`);
  const text = fs.readFileSync(file, 'utf8');
  if (c.source === 'dotenv') return { store: parseDotenv(text), label: path.relative(root, file) };
  try {
    return { store: JSON.parse(text), label: path.relative(root, file) };
  } catch (err) {
    fail(`${path.relative(root, file)} is not valid JSON: ${err.message}`);
  }
}

/** Username + password for a shared role. Throws (without values) when either is missing. */
function credentials(profile, root, role) {
  const c = profile.auth.credentials;
  const { store, label } = credentialStore(profile, root);
  const uKey = keyFor(c.usernameKey, role);
  const pKey = keyFor(c.passwordKey, role);
  const username = store[uKey];
  const password = store[pKey];
  if (!username || !password)
    fail(`no ${uKey} / ${pKey} in ${label}: ask the user, never guess.`);
  return { username, password, source: 'shared', label };
}

/** Roles that have both a username and a password in the store. */
function availableRoles(profile, root) {
  const c = profile.auth.credentials;
  const { store, label } = credentialStore(profile, root);
  const toRegex = (pattern) =>
    new RegExp(
      `^${pattern
        .split(/(\{role\}|\{ROLE\})/)
        .map((part) =>
          part === '{role}' || part === '{ROLE}'
            ? '(.+)'
            : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        )
        .join('')}$`
    );
  const re = toRegex(c.usernameKey);
  const upper = c.usernameKey.includes('{ROLE}');
  const found = new Set();
  Object.keys(store).forEach((k) => {
    const m = k.match(re);
    if (!m) return;
    const role = upper ? m[1].toLowerCase() : m[1];
    if (store[k] && store[keyFor(c.passwordKey, role)]) found.add(role);
  });
  return { roles: [...found].sort(), label };
}

function runsDir(root) {
  return path.join(root, 'qa-runs');
}

function authDir(root) {
  return path.join(root, '.qa-kit', '.auth');
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** ERE for hosts to leave out of evidence: noiseHosts plus the hosts of stubHosts globs. */
function noiseRegex(profile) {
  const browser = profile.browser || {};
  const noise = Array.isArray(browser.noiseHosts) ? browser.noiseHosts : DEFAULT_NOISE;
  const stubbed = (browser.stubHosts || [])
    .map((g) => g.replace(/^\*\*\/\*?/, '').replace(/\/\*\*$/, '').replace(/\*/g, ''))
    .filter(Boolean);
  const all = [...new Set([...noise, ...stubbed])].filter(Boolean);
  return all.length ? all.map(escapeRe).join('|') : 'a^';
}

function runTag(profile) {
  const prefix = get(profile, 'testData.runTagPrefix') || 'QA-AGENT';
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${prefix}-${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(
    d.getUTCHours()
  )}${pad(d.getUTCMinutes())}`;
}

/** require() that resolves from the project, so the kit uses the project's Playwright. */
function projectRequire(root, ids) {
  const { createRequire } = require('module');
  const req = createRequire(path.join(root, 'package.json'));
  for (const id of ids) {
    try {
      return req(id);
    } catch {
      // try the next one
    }
  }
  return null;
}

module.exports = {
  ProfileError,
  findRoot,
  load,
  validate,
  get,
  environments,
  isForbidden,
  resolveEnv,
  credentials,
  availableRoles,
  runsDir,
  authDir,
  noiseRegex,
  runTag,
  projectRequire,
};

if (require.main === module) {
  const [cmd, arg] = process.argv.slice(2);
  try {
    if (cmd === '--validate' || cmd === 'validate') {
      const root = findRoot();
      const profile = readJson(path.join(root, PROFILE_REL), 'the profile');
      const { errors, warnings } = validate(profile, root);
      warnings.forEach((w) => console.log(`warn: ${w}`));
      errors.forEach((e) => console.log(`error: ${e}`));
      console.log(errors.length === 0 ? 'ok' : `${errors.length} problem(s) in .qa-kit/profile.json`);
      process.exit(errors.length === 0 ? 0 : 1);
    } else if (cmd === 'root') {
      process.stdout.write(findRoot());
    } else {
      const { root, profile } = load();
      if (cmd === 'get') {
        const v = get(profile, arg || '');
        if (v === undefined || v === null) process.exit(3);
        process.stdout.write(typeof v === 'string' ? v : JSON.stringify(v));
      } else if (cmd === 'env') {
        const e = resolveEnv(profile, root, arg);
        process.stdout.write(`${e.name} ${e.group} ${e.baseUrl}`);
      } else if (cmd === 'noise-regex') {
        process.stdout.write(noiseRegex(profile));
      } else if (cmd === 'run-tag') {
        process.stdout.write(runTag(profile));
      } else {
        console.error('usage: profile.js root | get <path> | env <name> | noise-regex | run-tag');
        process.exit(1);
      }
    }
  } catch (err) {
    console.error(`profile: ${err.message}`);
    process.exit(1);
  }
}
