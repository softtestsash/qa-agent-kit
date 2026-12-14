const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { kit } = require('./helpers/project');

function markdownFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (['.git', 'node_modules', 'qa-runs', 'qa-plans'].includes(entry.name)) return [];
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? markdownFiles(file) : entry.name.endsWith('.md') ? [file] : [];
  });
}

test('plugin, marketplace, package version and changelog agree', () => {
  const plugin = require('../.claude-plugin/plugin.json');
  const marketplace = require('../.claude-plugin/marketplace.json');
  const pkg = require('../package.json');
  assert.equal(plugin.name, pkg.name);
  assert.equal(plugin.version, pkg.version);
  assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
  assert.equal(marketplace.plugins[0].name, plugin.name);
  assert.equal(marketplace.plugins[0].source, './');
  assert.ok(fs.readFileSync(path.join(kit, 'CHANGELOG.md'), 'utf8').includes(`## ${plugin.version}`));
});

test('local markdown links and explicit plugin/skill resource paths resolve', () => {
  let checked = 0;
  for (const file of markdownFiles(kit)) {
    const text = fs.readFileSync(file, 'utf8');
    const relative = path.relative(kit, file);
    for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1].split('#')[0];
      if (!target.endsWith('.md') || /[:<>…]/.test(target)) continue;
      assert.ok(fs.existsSync(path.resolve(path.dirname(file), target)), `${relative}: missing ${target}`);
      checked += 1;
    }
    for (const match of text.matchAll(/\$\{CLAUDE_(PLUGIN_ROOT|SKILL_DIR)\}\/([\w./-]+\.(?:md|js|sh))/g)) {
      const skillMatch = relative.match(/^skills\/([^/]+)\//);
      const base = match[1] === 'PLUGIN_ROOT' ? kit : path.join(kit, 'skills', skillMatch?.[1] || '');
      assert.ok(fs.existsSync(path.join(base, match[2])), `${relative}: missing ${match[0]}`);
      checked += 1;
    }
  }
  assert.ok(checked > 30, 'resource checks must examine actual references');
});

test('skills and every packaged agent have required metadata', () => {
  for (const name of ['setup', 'qa-plan', 'qa-run', 'test-authoring']) {
    const file = fs.readFileSync(path.join(kit, 'skills', name, 'SKILL.md'), 'utf8');
    assert.ok(file.startsWith('---\n'));
    const frontmatter = file.split('---')[1];
    assert.ok(frontmatter.includes(`name: ${name}\n`));
    assert.match(frontmatter, /\ndescription: .+/);
  }
  for (const entry of fs.readdirSync(path.join(kit, 'agents'))) {
    if (!entry.endsWith('.md')) continue;
    const agent = fs.readFileSync(path.join(kit, 'agents', entry), 'utf8');
    assert.ok(agent.startsWith('---\n'), `${entry}: missing frontmatter`);
    const frontmatter = agent.split('---')[1];
    assert.ok(frontmatter.includes(`name: ${path.basename(entry, '.md')}\n`));
    assert.match(frontmatter, /\ndescription: .+/);
    assert.match(frontmatter, /\ntools: .+/);
  }
});
