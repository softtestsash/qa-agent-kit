// Validate adapter output before trusting its entity ownership or cleanup status.
const fs = require('fs');
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function readManifest(file, env, runTag, { active = false, teardown = false } = {}) {
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { throw new Error('manifest must be readable JSON'); }
  if (!object(manifest)) throw new Error('manifest must be an object');
  // namespace is supported for older manifests, but conflicting declarations are never safe.
  const names = [manifest.env, manifest.namespace].filter((v) => v !== undefined);
  if (!names.length || names.some((name) => typeof name !== 'string' || name.toUpperCase() !== env.toUpperCase()))
    throw new Error('manifest environment does not match the requested environment');
  if (typeof manifest.runTag !== 'string' || manifest.runTag !== runTag)
    throw new Error('manifest runTag does not match run-tag.txt');
  if (!Array.isArray(manifest.entities) || !manifest.entities.every((e) => object(e) &&
    typeof e.kind === 'string' && e.kind.trim() &&
    ((typeof e.id === 'string' && e.id.trim()) || (typeof e.id === 'number' && Number.isFinite(e.id)))))
    throw new Error('manifest.entities must be an array of entities with kind and id');
  if (active && manifest.teardown != null) throw new Error('manifest has already been torn down; create a new run');
  if (teardown || manifest.teardown != null) {
    const record = manifest.teardown;
    if (!object(record) || !Array.isArray(record.deleted) || !Array.isArray(record.failed))
      throw new Error('manifest.teardown must contain deleted and failed arrays');
    if (record.deleted.length + record.failed.length !== manifest.entities.length)
      throw new Error('manifest.teardown must record an outcome for every entity');
  }
  return manifest;
}

module.exports = { readManifest };

if (require.main === module) {
  const [file, env, tagFile, phase] = process.argv.slice(2);
  try {
    if (!file || !env || !tagFile || !['active', 'teardown', 'before-teardown'].includes(phase))
      throw new Error('usage: manifest.js <file> <env> <tagFile> <active|teardown|before-teardown>');
    const tag = fs.readFileSync(tagFile, 'utf8').trim();
    if (!tag) throw new Error('run-tag.txt must not be empty');
    const manifest = readManifest(file, env, tag, { active: phase === 'active', teardown: phase === 'teardown' });
    if (phase === 'teardown' && manifest.teardown.failed.length) throw new Error('manifest records failed deletions');
  } catch (err) {
    console.error(`seed: ${err.message}`);
    process.exitCode = 1;
  }
}
