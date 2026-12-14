const fs = require('fs');
const path = require('path');

function resolveRunDir(root, relative) {
  if (typeof relative !== 'string' || !/^qa-runs\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(relative))
    throw new Error('runDir must be qa-runs/<name>, without traversal');
  for (const part of ['qa-runs', relative]) {
    const target = path.join(root, part);
    try {
      if (fs.lstatSync(target).isSymbolicLink()) throw new Error('runDir must not use symbolic links');
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }
  return path.join(root, relative);
}

module.exports = { resolveRunDir };
if (require.main === module) {
  try { resolveRunDir(require('./profile').findRoot(), process.argv[2]); }
  catch (err) { console.error(`runDir: ${err.message}`); process.exitCode = 1; }
}
