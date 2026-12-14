#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const root = path.join(__dirname, '..');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (['.git', 'node_modules', 'qa-runs', 'qa-plans', '.playwright-cli', '.auth'].includes(e.name)) return [];
    const file = path.join(dir, e.name);
    return e.isDirectory() ? walk(file) : e.isFile() ? [file] : [];
  });
}

let checked = 0;
for (const file of walk(root)) {
  const ext = path.extname(file);
  const cmd = ['.js', '.cjs'].includes(ext) ? process.execPath : ext === '.sh' ? 'bash' : null;
  if (!cmd) continue;
  const result = spawnSync(cmd, [cmd === 'bash' ? '-n' : '--check', file], { encoding: 'utf8' });
  if (result.error || result.status !== 0) {
    console.error(result.error?.message || result.stderr);
    process.exit(1);
  }
  checked += 1;
}
console.log(`Syntax passed for ${checked} JavaScript and Bash files.`);
