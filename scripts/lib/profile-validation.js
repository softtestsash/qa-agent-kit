// Structural checks for schemaVersion 1. Keep credential values out of diagnostics.
const fs = require('fs');
const path = require('path');
const { HOSTS, ADAPTERS } = require('./host');

const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v) => typeof v === 'string' && v.trim().length > 0;
const identifier = (v) => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(v);

function environmentErrors(list) {
  if (!Array.isArray(list) || list.length === 0) return ['environments must be a non-empty JSON array'];
  const errors = [];
  const names = new Set();
  list.forEach((env, i) => {
    const label = `environment #${i + 1}`;
    if (!object(env)) { errors.push(`${label} must be an object`); return; }
    if (!identifier(env.name)) errors.push(`${label} needs a name using letters, digits, . _ or -`);
    else {
      const name = env.name.toUpperCase();
      if (names.has(name)) errors.push(`${label} has a duplicate name (case-insensitive)`);
      names.add(name);
    }
    if (!identifier(env.group)) errors.push(`${label} needs a group using letters, digits, . _ or -`);
    try {
      if (!text(env.baseUrl) || /\s/.test(env.baseUrl)) throw new Error();
      const url = new URL(env.baseUrl);
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password)
        throw new Error();
    } catch {
      errors.push(`${label} needs an absolute HTTP(S) baseUrl without credentials or whitespace`);
    }
  });
  return errors;
}

function forbiddenGroupErrors(groups) {
  return Array.isArray(groups) && groups.length > 0 && groups.every(identifier)
    ? [] : ['environments.forbiddenGroups must be a non-empty list of group names'];
}

function validate(p, root) {
  const errors = [];
  if (!object(p)) return { errors: ['profile must be an object'], warnings: [] };
  const get = (key) => key.split('.').reduce((v, k) => object(v) ? v[k] : undefined, p);
  const check = (key, predicate, required = false) => {
    const value = get(key);
    if (value == null && !required) return;
    if (!predicate(value)) errors.push(`${key} is missing or has an invalid type or value`);
  };
  const listOfText = (v) => Array.isArray(v) && v.every(text);
  const strings = (v) => object(v) && Object.values(v).every(text);
  const exists = (key, required = false) => {
    check(key, text, required);
    const value = get(key);
    if (text(value) && !fs.existsSync(path.resolve(root, value))) errors.push(`${key} file not found`);
  };

  if (p.schemaVersion !== 1) errors.push('schemaVersion must be 1');
  for (const key of ['app', 'environments', 'auth', 'auth.credentials', 'auth.login']) check(key, object, true);
  for (const key of ['browser', 'testData', 'automation', 'selectors', 'seed', 'tracker', 'docs']) check(key, object);
  if (p.runtime !== undefined) {
    check('runtime', object, true);
    check('runtime.host', (v) => HOSTS.includes(v), true);
    check('runtime.reviewAdapter', (v) => ADAPTERS.includes(v), true);
  }
  check('app.name', text, true);
  check('app.sourceRepo', text);
  check('app.apiPathPrefix', text);

  const envs = p.environments;
  if (object(envs)) {
    check('environments.file', text);
    errors.push(...forbiddenGroupErrors(envs.forbiddenGroups));
    let list = envs.list;
    if (text(envs.file)) {
      try { list = JSON.parse(fs.readFileSync(path.resolve(root, envs.file), 'utf8')); }
      catch { errors.push('environments.file must point to a readable JSON array'); list = undefined; }
    }
    const listErrors = environmentErrors(list);
    errors.push(...listErrors);
    check('environments.default', identifier);
    if (listErrors.length === 0 && envs.default != null) {
      const match = list.find((e) => e.name.toUpperCase() === String(envs.default).toUpperCase());
      if (!match) errors.push('environments.default is not in the environment list');
      else if (Array.isArray(envs.forbiddenGroups) && envs.forbiddenGroups.some((g) =>
        typeof g === 'string' && g.toUpperCase() === match.group.toUpperCase()))
        errors.push('environments.default is in a forbidden group');
    }
  }

  check('auth.credentials.source', (v) => ['json-file', 'dotenv', 'env'].includes(v), true);
  check('auth.credentials.path', text, get('auth.credentials.source') === 'json-file');
  for (const key of ['usernameKey', 'passwordKey']) {
    check(`auth.credentials.${key}`, (v) => text(v) &&
      (v.match(/\{role\}|\{ROLE\}/g) || []).length === 1, true);
  }
  check('auth.login.method', (v) => ['form', 'api', 'custom'].includes(v), true);
  const method = get('auth.login.method');
  for (const key of ['form', 'api']) check(`auth.login.${key}`, object, method === key);
  const form = get('auth.login.form');
  if (object(form)) {
    check('auth.login.form.path', text);
    check('auth.login.form.successUrlPattern', (v) => {
      if (!text(v)) return false;
      try { new RegExp(v); return true; } catch { return false; }
    });
    check('auth.login.form.steps', (steps) => Array.isArray(steps) && steps.length > 0 && steps.every((s) =>
      object(s) && ['fill', 'click', 'waitFor'].filter((k) => s[k] !== undefined).length === 1 &&
      (s.fill !== undefined ? ['username', 'password'].includes(s.fill) && text(s.locator)
        : text(s.click ?? s.waitFor)) && (s.optional === undefined || typeof s.optional === 'boolean')), true);
  }
  const api = get('auth.login.api');
  if (object(api)) {
    check('auth.login.api.path', text, method === 'api');
    check('auth.login.api.body', object);
    check('auth.login.api.contentType', (v) => ['json', 'form'].includes(v));
  }
  if (method === 'custom') exists('auth.login.custom', true);
  else check('auth.login.custom', text);
  exists('auth.runUserPassword');
  check('auth.roles', (v) => listOfText(v) && v.length > 0 && v.every(identifier));
  check('auth.sharedLoginWarning', text);
  for (const key of ['stubHosts', 'noiseHosts']) check(`browser.${key}`, listOfText);
  check('browser.localStorage', object);
  check('browser.cookies', (v) => Array.isArray(v) && v.every((c) =>
    object(c) && text(c.name) && typeof c.value === 'string'));
  check('testData.runTagPrefix', identifier);
  check('testData.emailPattern', text);
  check('automation.framework', (v) => ['cypress', 'playwright', 'none'].includes(v));
  for (const key of ['language', 'specGlob', 'pageObjectsDir', 'helpersDir', 'apiHelpers', 'factoriesDir',
    'fixturesDir', 'runCommand', 'typecheckCommand']) check(`automation.${key}`, text);
  check('automation.tags', listOfText);
  check('selectors.attribute', text);
  check('selectors.uiLibrary', text);
  check('seed.command', text);
  const command = get('seed.command');
  if (text(command)) {
    const first = command.trim().split(/\s+/)[0];
    if ((first.startsWith('.') || first.includes('/')) && !fs.existsSync(path.resolve(root, first)))
      errors.push('seed.command executable not found');
  }
  check('seed.recipes', strings);
  check('tracker.kind', (v) => ['jira', 'github', 'linear', 'none'].includes(v));
  for (const key of ['site', 'bugProject']) check(`tracker.${key}`, text);
  check('docs.kind', (v) => ['confluence', 'github', 'notion', 'markdown', 'none'].includes(v));
  check('docs.lifecycleLabels', listOfText);
  return { errors, warnings: [] };
}

module.exports = { validate, environmentErrors, forbiddenGroupErrors };
