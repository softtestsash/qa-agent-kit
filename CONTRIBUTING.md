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

From the kit checkout, run the shared checks with Node.js 18 or later:

```bash
npm run check
```

The checks use Node's built-in test runner and disposable local fixtures. They run offline
without an npm install or staging credentials. CI runs them on Linux and macOS and validates
the Claude Code manifests in a separate job. Live browser sessions, agent review and tracker
publishing are outside these checks.

### Claude Code

From the project you're testing, start `claude --plugin-dir /path/to/qa-agent-kit` and run
`/qa-agent-kit:setup`. You can also add the checkout as a local marketplace with
`/plugin marketplace add /path/to/qa-agent-kit`. Use `/reload-plugins` after local edits. Run
`npm run validate:plugin` from the kit checkout to validate both manifests.

### Codex

Open Codex in the project you're testing. Ask it to read and follow `skills/setup/SKILL.md`
from the local kit checkout, using the full path. For an already configured project, point
Codex to the skill you're changing in that checkout.

### Host integration changes

Claude Code and Codex have paths for independent review and browser tester dispatch. Setup
can record Copilot, Grok or another host as a preference. Those hosts need a tested adapter
before workflows that depend on independent review or a browser tester can proceed.

When changing a host integration, run the relevant smoke checks in that host and report what
passed and what remains unverified. The review check exercises feedback and re-review with a
separate agent. The tester check exercises launch and follow-up with a synthetic task. Both
are separate from a live staging run. [Host capability checks](skills/setup/references/host-capabilities.md).

Add a regression test whenever a script or safety rule changes, and keep the skill
instructions, profile contract and scripts in agreement.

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

Bump `version` in `.claude-plugin/plugin.json` and `package.json`, and update `CHANGELOG.md`.
Claude Code plugin installs pick up the versioned release. Codex contributors use the revision
in their local checkout.
