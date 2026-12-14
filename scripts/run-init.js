#!/usr/bin/env node
// Atomically reserve a new run directory. Never reuse a directory or overwrite its run tag.
const fs = require('fs');
const path = require('path');
const P = require('./lib/profile');
const { resolveRunDir } = require('./lib/run-path');

function createRun(root, profile, slug, now = new Date()) {
  if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80)
    throw new Error('slug must be 1–80 lowercase letters, digits or single hyphens between words');
  const tag = P.runTag(profile, now);
  const relative = `qa-runs/${now.toISOString().slice(0, 10)}-${slug}-${tag.slice(-12)}`;
  const dir = resolveRunDir(root, relative);
  fs.mkdirSync(P.runsDir(root), { recursive: true });
  // mkdir without recursive rejects an existing folder, including one created by another run.
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'run-tag.txt'), `${tag}\n`, { flag: 'wx' });
  return relative;
}

module.exports = { createRun };
if (require.main === module) {
  try {
    const { root, profile } = P.load();
    console.log(createRun(root, profile, process.argv[2]));
  } catch (err) {
    console.error(`run-init: ${err.message}`);
    process.exitCode = 1;
  }
}
