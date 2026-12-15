// Validate adapter output before trusting its entity ownership or cleanup status.
const fs = require('fs');
const path = require('path');
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const identifier = (value) => (typeof value === 'string' && value.trim()) ||
  (typeof value === 'number' && Number.isFinite(value));

function validateManifest(manifest, env, runTag, { active = false, teardown = false, retryTeardown = false } = {}) {
  if (!object(manifest)) throw new Error('manifest must be an object');
  // namespace is supported for older manifests, but conflicting declarations are never safe.
  const names = [manifest.env, manifest.namespace].filter((v) => v !== undefined);
  if (typeof env !== 'string' || !env.trim() || !names.length ||
    names.some((name) => typeof name !== 'string' || name.toUpperCase() !== env.toUpperCase()))
    throw new Error('manifest environment does not match the requested environment');
  if (!runTag || manifest.runTag !== runTag)
    throw new Error('manifest runTag does not match run-tag.txt');
  if (!Array.isArray(manifest.entities) || !manifest.entities.every((e) => object(e) &&
    typeof e.kind === 'string' && e.kind.trim() && identifier(e.id)))
    throw new Error('manifest.entities must be an array of entities with kind and id');
  if (active && manifest.teardown != null) throw new Error('manifest has already been torn down; create a new run');
  if (teardown || (!retryTeardown && manifest.teardown != null)) {
    const record = manifest.teardown;
    if (!object(record) || !Array.isArray(record.deleted) || !Array.isArray(record.failed))
      throw new Error('manifest.teardown must contain deleted and failed arrays');
    const outcomes = [...record.deleted, ...record.failed];
    if (outcomes.length !== manifest.entities.length)
      throw new Error('manifest.teardown must record an outcome for every entity');
    const matched = new Set();
    for (const outcome of outcomes) {
      const hasId = object(outcome) && identifier(outcome.id);
      const hasRef = object(outcome) && typeof outcome.ref === 'string' && outcome.ref.trim();
      if (!hasId && !hasRef) throw new Error('teardown outcome must identify an entity by id or ref');
      const matches = manifest.entities.filter((e) =>
        (!hasId || String(e.id) === String(outcome.id)) && (!hasRef || e.ref === outcome.ref) &&
        (outcome.kind === undefined || e.kind === outcome.kind));
      if (matches.length !== 1 || matched.has(matches[0]))
        throw new Error('teardown outcomes must identify each entity exactly once');
      matched.add(matches[0]);
    }
  }
  return manifest;
}

function readManifest(file, env, runTag, options) {
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { throw new Error('manifest must be readable JSON'); }
  return validateManifest(manifest, env, runTag, options);
}

function inspectCleanup(runDir) {
  let env = '';
  const file = path.join(runDir, 'manifest.json');
  try {
    let bytes;
    try { bytes = fs.readFileSync(file, 'utf8'); }
    catch (err) {
      if (err.code === 'ENOENT') return { env, data: 'none', leftover: false };
      throw err;
    }
    const manifest = JSON.parse(bytes);
    const recordedEnv = manifest?.env ?? manifest?.namespace;
    if (typeof recordedEnv === 'string') env = recordedEnv;
    const tag = fs.readFileSync(path.join(runDir, 'run-tag.txt'), 'utf8').trim();
    validateManifest(manifest, env, tag);
    if (manifest.entities.length === 0) return { env, data: 'none', leftover: false };
    if (!manifest.teardown) return { env, data: `LEFT ${manifest.entities.length}`, leftover: true };
    const failed = manifest.teardown.failed.length;
    return failed ? { env, data: `FAILED ${failed}`, leftover: true } : { env, data: 'cleaned', leftover: false };
  } catch {
    return { env, data: 'UNVERIFIED', leftover: true };
  }
}

module.exports = { readManifest, inspectCleanup };

if (require.main === module) {
  const [file, env, tagFile, phase] = process.argv.slice(2);
  try {
    if (!file || !env || !tagFile || !['active', 'teardown', 'before-teardown'].includes(phase))
      throw new Error('usage: manifest.js <file> <env> <tagFile> <active|teardown|before-teardown>');
    const tag = fs.readFileSync(tagFile, 'utf8').trim();
    if (!tag) throw new Error('run-tag.txt must not be empty');
    const manifest = readManifest(file, env, tag, {
      active: phase === 'active', teardown: phase === 'teardown', retryTeardown: phase === 'before-teardown',
    });
    if (phase === 'teardown' && manifest.teardown.failed.length) throw new Error('manifest records failed deletions');
  } catch (err) {
    console.error(`seed: ${err.message}`);
    process.exitCode = 1;
  }
}
