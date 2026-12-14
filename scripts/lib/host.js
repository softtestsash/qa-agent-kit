// Host identity is a hint, never proof of authentication or independent-agent support.
const fs = require('fs');
const path = require('path');
const HOSTS = ['auto', 'claude-code', 'codex', 'copilot', 'grok', 'other'];
const ADAPTERS = ['auto', 'claude-code', 'codex'];

function installedPrograms(env = process.env) {
  const suffixes = process.platform === 'win32' ? ['', '.exe', '.cmd'] : [''];
  return ['claude', 'codex', 'copilot', 'grok'].filter((name) =>
    (env.PATH || '').split(path.delimiter).filter(Boolean).some((dir) => suffixes.some((suffix) => {
      try {
        const file = path.join(dir, name + suffix);
        fs.accessSync(file, fs.constants.X_OK);
        return fs.statSync(file).isFile();
      } catch { return false; }
    })));
}

function detect({ env = process.env, configuredHost = 'auto', reviewAdapter = 'auto', installed = [] } = {}) {
  if (!HOSTS.includes(configuredHost) || !ADAPTERS.includes(reviewAdapter))
    throw new Error('invalid runtime host or reviewAdapter');
  const hints = [];
  if (env.CODEX_THREAD_ID) hints.push({ host: 'codex', signal: 'CODEX_THREAD_ID present' });
  if (env.CLAUDECODE) hints.push({ host: 'claude-code', signal: 'CLAUDECODE present' });
  const observed = [...new Set(hints.map((h) => h.host))];
  const conflict = observed.length > 1 || (configuredHost !== 'auto' && observed.some((h) => h !== configuredHost));
  const host = conflict ? 'unknown' : configuredHost !== 'auto' ? configuredHost : observed[0] || 'unknown';
  const adapter = reviewAdapter === 'auto' ? (['codex', 'claude-code'].includes(host) ? host : null) : reviewAdapter;
  const adapterConflict = reviewAdapter !== 'auto' && host !== reviewAdapter;
  return {
    host, configuredHost, hints, installedPrograms: installed,
    needsConfirmation: conflict || adapterConflict || host === 'unknown',
    conflict, adapterConflict,
    reviewAdapter: adapter,
    reviewStatus: 'unverified',
    checksRequired: ['independent reviewer invocation', 'source reads', 'review-only permissions',
      'structured feedback and revision handoff', 'authentication if a separate process is used'],
  };
}

module.exports = { HOSTS, ADAPTERS, installedPrograms, detect };
