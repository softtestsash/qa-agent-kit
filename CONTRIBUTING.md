# Contributing

## The one rule

**Product facts go in the project's profile, never in the kit.** Before you commit, ask yourself
whether the line would still be true for a team testing a completely different product. If not,
it belongs in `.qa-kit/profile.json` (a setting) or `.qa-kit/app-notes.md` (prose). If no profile
key fits it, propose one in `docs/profile-contract.md` in the same PR, bump `schemaVersion` if
the change breaks existing profiles, and teach `setup` to detect it or ask for it.

`scripts/check-leaks.sh` greps for the names of products the kit has been used on. The term list is kept
out of the repo (`.leak-terms`, gitignored, or a CI secret) so the list itself leaks nothing. Add
your own product's names, hosts, ticket prefixes and people before your first PR.

## Working on the kit

```bash
git clone <this repo> && cd qa-agent-kit
claude --plugin-dir .            # in a project that has .qa-kit/; /reload-plugins after edits
npm run check                   # offline; built-in Node test runner, no npm install needed
npm run validate:plugin         # validates both manifests; requires Claude Code
```

Or add it as a local marketplace (`/plugin marketplace add /path/to/qa-agent-kit`). Edits then
apply at the next `/reload-plugins` with no version bump.

Tests create disposable projects under the OS temporary directory and remove them afterward.
Fault-injecting adapters only write local fixture data; tests never need staging credentials.
The offline reference project is also tested as a complete script lifecycle. Browser sessions,
model decisions and tracker publishing are outside these offline tests.

CI covers Node 18/20/22/24 on Linux and Node 24 on macOS. A separate job validates both manifests
with pinned Claude Code 2.1.301. Add a regression test whenever a script or safety rule changes;
keep the skill instructions, profile contract and scripts in agreement.

## What makes a good change

- **It came from a real run.** Say in the PR what went wrong (or right) and on what kind of app,
  without naming the product. Lessons that taught us something are the most valuable thing in
  this repo, such as "a forced click on a reset button can close the panel without firing a
  request".
- **It keeps the guardrails at least as strict.** A PR that loosens `guardrails.md` needs a
  second reviewer and a clear reason.
- **Skills stay readable.** Plain, direct sentences. Write rules as rules and keep examples
  short. If a reference file grows past about 400 lines, split it.
- **Scripts never print a credential**, never put one on a command line, and refuse forbidden
  environments. `node --check` and `bash -n` must pass.

## Releasing

Bump `version` in `.claude-plugin/plugin.json`. Installed copies only update when it changes.
Add a line to `CHANGELOG.md`.
