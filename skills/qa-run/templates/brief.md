# Brief: <title>

|                  |                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------- |
| Mode             | execute \| explore \| verify \| repro                                                                           |
| Environment      | <one name from .qa-kit/profile.json → environments, e.g. STAGING-1. One environment per run> |
| Source           | <ticket key / docs URL / PR / local file / skill output> (lifecycle state of each doc: current / draft / …) |
| Requested by     | <the person who asked for the run: they review the report>                                                      |
| Build under test | <version, PR or deploy the run is about, or "whatever is deployed">                                             |
| Time box         | <explore: e.g. 45 min of testing. repro: e.g. 20 min. execute / verify: none>                                   |
| Roles needed     | <admin, …: shared logins from the profile's auth.roles, or run-owned users from the seed; logout steps need a run-owned user> |
| Seed manifest    | <path, or "none: agent creates its own run-tagged data via the UI"> |
| Previous run     | <re-runs only: the earlier run folder, and which of its items this run repeats>                                 |

## Context

<2–5 lines: what the feature is, what changed, links to the epic/plan/help articles.>

## Preconditions (verified by a human or the seed)

The agent checks each of these first and stops the affected items if one doesn't hold.

- <e.g. the Reports feature is switched on for STAGING-1 (Reports item visible in the main nav)>

<!-- Keep ONE of the four sections below and delete the others. -->

## Scenarios (execute)

### S1: <title> · P0

- **Pre-requisites:** …
- **Test data:** …
- **Steps:** 1. … 2. …
- **Expected:** …

## Mission (explore)

**Explore** <target area>
**with** <resources/techniques/data>
**to discover** <information sought: risks, questions>

Areas / heuristics to cover:

- …

Out of scope:

- …

## Fix to verify (verify)

- **Ticket / PR:** <key and title; PR link and state (open / merged / deployed where)>
- **Original problem:** <the bug's steps and what went wrong, in the ticket's words>
- **Expected now:** <the fixed behaviour, and where that expectation comes from: the ticket, the
  PR, or a decision someone made>

Checks (keep the source's wording):

- C1 · Original repro: <steps> → <expected now>
- C2 · Fix check: <each acceptance criterion or behaviour the fix claims>
- C3 · Regression: <nearby behaviour that must still work>

## Bug to reproduce (repro)

- **Report:** <ticket key / Slack message / description, quoted>
- **Reported on:** <environment, role, date, build if known>
- **Reported steps:** 1. … 2. …
- **Reported result / expected result:** …
- **Find out as well:** <e.g. which roles it affects, whether it happens on a second environment
  (a separate run), the smallest set of steps that triggers it>

## Run-specific constraints

<Anything stricter than the standard guardrails, e.g. "don't trigger any outgoing email at all".>

## Open questions

<Things the source doesn't say and the user hasn't answered. The agent treats each as unknown:
it records what it sees and does not pick an expected result itself. "None" if there are none.>

- None

## Approved exceptions

<Only for guardrail rules marked (approvable), and only what the user approved, word for word. Leave
"None" if there are none. One entry per step, naming the step, the run-owned user or token, and the
date, e.g. "S2: reset the run-owned admin's password via Admin > Users > Edit, then refresh its pre-reset
token, 2026-12-10":>

- None

<!-- example:
- 2026-12-10, approved by <user>: in area 6, send the access token from this run's own OAuth
  connect to `POST /api/things` after revoking it (expect 401). Pipe it via stdin as guardrails.md
  describes; record the status only.
-->
