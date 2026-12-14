#!/usr/bin/env node
// Read-only inventory. Never runs an assistant CLI or reads credentials.
const fs = require('fs');
const path = require('path');
const P = require('./lib/profile');
const { detect, installedPrograms, HOSTS, ADAPTERS } = require('./lib/host');

try {
  const args = process.argv.slice(2);
  if (args.length) throw new Error('Usage: node host-check.js (prints JSON; no arguments)');
  let runtime = {};
  try {
    const root = P.findRoot();
    let profile;
    try { profile = JSON.parse(fs.readFileSync(path.join(root, '.qa-kit/profile.json'), 'utf8')); }
    catch { throw new Error('profile is not readable JSON'); }
    if (!profile || typeof profile !== 'object' || Array.isArray(profile))
      throw new Error('profile must be an object');
    if (profile.runtime !== undefined) {
      runtime = profile.runtime;
      if (!runtime || typeof runtime !== 'object' || Array.isArray(runtime) ||
          !HOSTS.includes(runtime.host) || !ADAPTERS.includes(runtime.reviewAdapter))
        throw new Error('invalid runtime settings');
    }
  } catch (err) {
    // An absent profile is normal during first setup; a malformed existing one is not.
    if (!err.message.includes('no .qa-kit/profile.json')) throw err;
  }
  console.log(JSON.stringify(detect({ configuredHost: runtime.host ?? 'auto',
    reviewAdapter: runtime.reviewAdapter ?? 'auto', installed: installedPrograms() }), null, 2));
} catch (err) {
  console.error(`host-check: ${err.message}`);
  process.exitCode = 1;
}
