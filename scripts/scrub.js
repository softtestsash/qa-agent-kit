#!/usr/bin/env node
// One file inventory and one rule set for both redaction and verification.
const fs = require('fs');
const path = require('path');
const P = require('./lib/profile');
const { resolveRunDir } = require('./lib/run-path');

const rules = [
  [/((?:^|\s|")(?:set-)?cookie"?\s*[:=]\s*"?)(?=[A-Za-z0-9_.%-]+=)[^\r\n"]+/gim, '$1[REDACTED]'],
  [/((?:authorization|x-mcp-remote-auth)"?\s*[:=]\s*"?(?:bearer|basic)\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[REDACTED]'],
  [/\b((?:bearer|basic)\s+)(?!resource_metadata=)([A-Za-z0-9._~+/-]{8,}={0,2})(?![A-Za-z0-9._~+/=-])/gi, '$1[REDACTED]'],
  [/("?(?:access_token|refresh_token|id_token|client_secret|code_verifier)"?\s*[:=]\s*"?)[A-Za-z0-9._~+/=-]{8,}/gi, '$1[REDACTED]'],
  [/((?:MCP_INSPECTOR_API_TOKEN|MCP_PROXY_AUTH_TOKEN)=)[A-Za-z0-9._~-]+/g, '$1[REDACTED]'],
  [/([?&]code=)[A-Za-z0-9._~%-]{8,}/g, '$1[REDACTED]'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, '[REDACTED_JWT]'],
];
const extensions = new Set(['.md', '.txt', '.json', '.log', '.yml', '.yaml']);
const protectedFiles = new Set(['manifest.json', 'run-tag.txt']);

function filesUnder(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error('refusing symbolic link in run output or transient logs');
    if (entry.isDirectory()) files.push(...filesUnder(file));
    else if (entry.isFile()) files.push(file);
  }
  return files;
}

function redact(text) {
  for (const [pattern, replacement] of rules) text = text.replace(pattern, replacement);
  return text;
}

function hasSecret(text) {
  return rules.some(([pattern]) => { pattern.lastIndex = 0; return pattern.test(text); });
}

function scrub(root, relative) {
  const dir = resolveRunDir(root, relative);
  // Inventory first: a traversal error cannot be mistaken for a clean result.
  const files = filesUnder(dir).filter((file) => extensions.has(path.extname(file).toLowerCase()));
  const transient = path.join(root, '.playwright-cli');
  let transientFiles = [];
  if (fs.existsSync(transient)) {
    if (fs.lstatSync(transient).isSymbolicLink()) throw new Error('refusing symbolic link at .playwright-cli');
    transientFiles = filesUnder(transient);
  }
  let changed = 0;
  for (const file of files) {
    if (protectedFiles.has(path.basename(file))) continue;
    const before = fs.readFileSync(file, 'utf8');
    const after = redact(before);
    if (after !== before) {
      fs.writeFileSync(file, after);
      changed += 1;
    }
  }
  const remaining = files.filter((file) => hasSecret(fs.readFileSync(file, 'utf8')));
  for (const file of transientFiles) fs.unlinkSync(file);
  return { changed, removed: transientFiles.length, remaining };
}

module.exports = { scrub, redact, hasSecret };
if (require.main === module) {
  try {
    const result = scrub(P.findRoot(), process.argv[2]?.replace(/\/$/, ''));
    console.log(`scrub: ${result.changed} file(s) redacted, ${result.removed} transient file(s) removed`);
    if (result.remaining.length) {
      console.error('scrub: token-shaped text still present; check these files by hand:');
      result.remaining.forEach((file) => console.error(file));
      process.exitCode = 2;
    } else console.log('scrub: clean');
  } catch (err) {
    console.error(`scrub: ${err.message}`);
    process.exitCode = 1;
  }
}
