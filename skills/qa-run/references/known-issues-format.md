# The project's known-issues file

Each project keeps `.qa-kit/known-issues.md`, committed, read by every run. It lists what earlier
runs already saw, so the same noise isn't reported run after run. The `setup` skill creates it
empty. This page says what goes in it and how to read it.

**Status of the file:** notes from QA-agent runs, each with the date it was last seen. It is not
a spec and not a bug tracker. An entry older than about a month may be out of date: if what you
see no longer matches it, say so in the report's "Environment & setup issues" so a human can
update or remove the entry. The agent never edits the file during a run; the orchestrator
proposes rows after a run and a human approves them.

## Kinds of entry

- **Noise:** not a finding. Mention it once under "Environment & setup issues" if it got in your
  way.
- **Known bug (filed):** not a new bug draft. If it affects a scenario, give the ticket key as the
  reason and link it under Related.
- **Env limit:** the environment can't do this (a feature switched off, a missing integration).
  Mark the affected items "Needs investigation (blocked)" and say what a human would have to
  change.

## Format

One section for issues on any environment, then one per environment name from the profile:

```markdown
# Known issues and environment noise

## Any environment

| What you see                                             | Kind  | Last seen  | Notes                                               |
| -------------------------------------------------------- | ----- | ---------- | --------------------------------------------------- |
| Suddenly back on the login page while using shared admin | Noise | 2026-12-01 | Shared with CI; a session clash. Log in again once. |

## STAGING-1

| What you see                                    | Kind              | Last seen  | Notes                         |
| ----------------------------------------------- | ----------------- | ---------- | ----------------------------- |
| `GET /api/reports/summary` → 400 on page load   | Noise             | 2026-12-01 | A finding only if testing it. |
| `DELETE /api/rules/{id}` → 500 after a rule ran | Known bug (filed) | 2026-12-03 | ABC-123.                      |
```

Write "What you see" the way it shows up in evidence (method, path, status, or the visible
symptom) so it can be matched with a quick search.
