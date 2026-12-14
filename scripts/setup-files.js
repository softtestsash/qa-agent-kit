#!/usr/bin/env node
// Initialize shared project knowledge without replacing anything a team already wrote.
const fs = require('fs');
const path = require('path');
const P = require('./lib/profile');

function initializeNotes(root) {
  fs.mkdirSync(path.join(root, '.qa-kit'), { recursive: true });
  return ['app-notes.md', 'known-issues.md'].map((name) => {
    const target = path.join(root, '.qa-kit', name);
    const template = path.join(__dirname, '..', 'skills', 'setup', 'templates', name);
    try {
      fs.writeFileSync(target, fs.readFileSync(template), { flag: 'wx' });
      return { file: `.qa-kit/${name}`, created: true };
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
      return { file: `.qa-kit/${name}`, created: false };
    }
  });
}

module.exports = { initializeNotes };
if (require.main === module) {
  try { console.log(JSON.stringify(initializeNotes(P.findRoot()))); }
  catch (err) { console.error(`setup-files: ${err.message}`); process.exitCode = 1; }
}
