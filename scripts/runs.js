#!/usr/bin/env node
// Lists the QA-agent runs on this machine: what each one was, how it ended, and whether it
// left data on an environment.
//
//   runs.sh                 every run, newest first
//   runs.sh --leftovers     only runs with data still on an environment
//   runs.sh --json          the same, as JSON
//
// Run it from the project (the folder holding .qa-kit/profile.json, or below it).
//
// Reads only local files in qa-runs/ (brief, report, review records, manifest, publication log).
// "Data" is one of:
//   none        the run seeded nothing
//   cleaned     teardown ran and deleted everything
//   LEFT n      n seeded entities are still there (no teardown yet)
//   FAILED n    teardown ran but n deletes failed
//   UNVERIFIED  the manifest or cleanup record could not be validated
// A run can also leave things the seed doesn't know about (the report's "Data created /
// cleaned up" table lists them); this script only knows the manifest.
const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');

const P = require('./lib/profile');
const { inspectCleanup } = require('./lib/manifest');

let ROOT;
try {
  ROOT = P.findRoot();
} catch (err) {
  console.error(`runs: ${err.message}`);
  process.exit(1);
}
const RUNS = P.runsDir(ROOT);
const args = process.argv.slice(2);
const onlyLeftovers = args.includes('--leftovers');
const asJson = args.includes('--json');

function read(file, encoding = 'utf8') {
  try {
    return fs.readFileSync(file, encoding);
  } catch {
    return null;
  }
}

/** Value of a `| Key | value |` row in a markdown table. */
function tableValue(markdown, key) {
  if (!markdown) return '';
  const row = markdown
    .split('\n')
    .find((line) => new RegExp(`^\\|\\s*${key}\\s*\\|`, 'i').test(line));
  return row ? row.split('|')[2].trim() : '';
}

/** Lines of the `## <heading>` section, up to the next `## ` heading. */
function sectionLines(markdown, heading) {
  const lines = markdown.split('\n');
  const start = lines.findIndex((line) =>
    new RegExp(`^##\\s+${heading}`, 'i').test(line)
  );
  if (start === -1) return [];
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^##\s/.test(line));
  return end === -1 ? rest : rest.slice(0, end);
}

function tableRows(lines) {
  return lines
    .filter((line) => line.trim().startsWith('|'))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim())
    )
    .filter((cells) => !cells.every((c) => /^:?-+:?$/.test(c)));
}

/**
 * One-line result. Reports with a counts table under "## Summary" (execute, verify, repro)
 * give "Pass 3 · Fail 1"; explore reports give "Findings 13 · Bugs 6".
 */
function resultLine(report) {
  if (!report) return '';
  const [head, values] = tableRows(sectionLines(report, 'Summary'));
  if (head && values) {
    return head
      .map((h, i) => `${h} ${values[i] ?? '?'}`)
      .filter((s) => !/^Total /i.test(s))
      .join(' · ');
  }
  const count = (heading) =>
    Math.max(tableRows(sectionLines(report, heading)).length - 1, 0);
  const findings = count('Findings');
  const bugs = count('Bugs to log');
  return findings + bugs > 0 ? `Findings ${findings} · Bugs ${bugs}` : '';
}

function short(text, max) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function reportApproved(dir, reportBytes) {
  const quality = path.join(dir, 'quality', 'report');
  let attempts;
  try {
    attempts = fs.readdirSync(quality, { withFileTypes: true });
  } catch {
    return false;
  }
  const latest = attempts
    .filter((entry) => entry.isDirectory() && /^attempt-[1-9]\d*$/.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => Number(b.slice(8)) - Number(a.slice(8)))[0];
  if (!latest) return false;
  const record = read(path.join(quality, latest, 'approval.md'));
  if (!record || !/^Status: APPROVED\s*$/m.test(record)) return false;
  const hash = createHash('sha256').update(reportBytes).digest('hex');
  return record.match(/^SHA-256: ([0-9a-f]{64})\s*$/m)?.[1] === hash;
}

function describe(name) {
  const dir = path.join(RUNS, name);
  const brief = read(path.join(dir, 'brief.md'));
  const reportBytes = read(path.join(dir, 'report.md'), null);
  const report = reportBytes?.toString('utf8');
  const published = read(path.join(dir, 'published.md'));
  const { env, data, leftover } = inspectCleanup(dir);

  let state = 'no brief';
  if (report)
    state = reportApproved(dir, reportBytes) ? 'reviewed' : 'to review';
  else if (brief)
    state = fs.existsSync(path.join(dir, 'session-log.md'))
      ? 'unfinished'
      : 'briefed';

  return {
    run: name,
    mode: short(tableValue(brief, 'Mode'), 12),
    env: short(
      env ||
        tableValue(brief, 'Environment') ||
        tableValue(brief, 'Namespace'),
      40
    ),
    tag: (read(path.join(dir, 'run-tag.txt')) || '').trim(),
    state,
    result: short(resultLine(report), 60),
    data,
    leftover,
    published: published
      ? String(
          published.split('\n').filter((l) => /^\|\s*\d{4}-/.test(l)).length
        )
      : '',
  };
}

if (!fs.existsSync(RUNS)) {
  console.log('No qa-runs/ folder yet: nothing has been run on this machine.');
  process.exit(0);
}
const runs = fs
  .readdirSync(RUNS, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
  .map((d) => describe(d.name))
  .filter((r) => r.state !== 'no brief' || r.leftover)
  .filter((r) => !onlyLeftovers || r.leftover)
  .sort((a, b) => b.run.localeCompare(a.run));

if (asJson) {
  console.log(JSON.stringify(runs, null, 2));
  process.exit(0);
}
if (runs.length === 0) {
  console.log(
    onlyLeftovers
      ? 'No run has seeded data left behind.'
      : 'No runs found in qa-runs/.'
  );
  process.exit(0);
}

const columns = [
  ['run', 'Run'],
  ['mode', 'Mode'],
  ['env', 'Env'],
  ['state', 'State'],
  ['result', 'Result'],
  ['data', 'Data'],
  ['published', 'Published'],
];
const widths = columns.map(([key, title]) =>
  Math.max(title.length, ...runs.map((r) => String(r[key]).length))
);
const line = (cells) =>
  cells
    .map((c, i) => String(c).padEnd(widths[i]))
    .join('  ')
    .trimEnd();
console.log(line(columns.map(([, title]) => title)));
console.log(line(widths.map((w) => '-'.repeat(w))));
runs.forEach((r) => console.log(line(columns.map(([key]) => r[key]))));

const left = runs.filter((r) => r.leftover);
if (left.length > 0) {
  console.log('\nSeeded data remains or cleanup is unverified. To retry cleanup:');
  left.forEach((r) =>
    console.log(
      `  "${path.join(__dirname, 'seed.sh')}" ${r.env || '<ENV>'} qa-runs/${r.run} teardown`
    )
  );
}
