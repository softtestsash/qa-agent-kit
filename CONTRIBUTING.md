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
claude plugin validate . --strict
```

Or add it as a local marketplace (`/plugin marketplace add /path/to/qa-agent-kit`). Edits then
apply at the next `/reload-plugins` with no version bump.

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
