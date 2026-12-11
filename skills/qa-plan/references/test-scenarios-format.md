# Writing test-scenarios.md

Concrete **test scenarios**: the step-by-step detail a test plan deliberately leaves out. Every
scenario says what has to be true before you start (pre-requisites), what data it needs, what to
do and what should happen, so a tester, or the qa-tester agent, can pick it up and run it without
guessing or asking someone first.

Publishing is handled by the qa-plan SKILL.md, only on the user's say-so. This file covers the
document itself.

## Size budget

| Depth (from `analysis.md`) | Scenarios in one document |
| -------------------------- | ------------------------- |
| Light | up to 8 |
| Standard | up to 15 |
| Deep | up to 25 |

25 is a hard ceiling. Aim for roughly 3–8 scenarios per focus area, fewer for a narrow scope. The
overall cap beats the per-area guide. If the plan would push you past it, cut P2 areas, or split
into one document per focus area (`test-scenarios-<area>.md`) and say which you did. **Never make
room by thinning pre-requisites or test data.** They're the point of this document.

## Input

The test plan produced earlier in this run (test-plan.md), plus the original sources: a ticket,
a PR or diff, a docs page, or a plain description if that's genuinely all there is.

- Tickets come from the project's tracker (profile.json `tracker.kind`): Jira through the
  Atlassian tools, GitHub through `gh issue view` / `gh pr view`, Linear through its connector.
  Acceptance criteria map almost directly to scenarios and expected results, but what carries over
  is their _meaning_, not their wording.
- A diff sharpens the steps around what actually changed, and shows what's already automated.
- With several sources, the plan sets the focus areas and priorities, the ticket supplies the
  acceptance criteria and intent, and the diff supplies what changed and what's already tested.

If a fetch fails or a tool is unavailable, carry on with what you have and record the gap under
Open questions & assumptions. **Never invent a ticket id, ticket content or plan content.**

Domain words and the names users see come from `.qa-kit/app-notes.md`. Environments, roles and
the selector attribute come from `.qa-kit/profile.json`.

## Establishing scope

- **The plan's Focus Areas are the scaffold.** Write one scenario group per focus area, with that
  area's priority. Don't work out the scope again from scratch, and don't second-guess the
  plan's priorities.
- **Only `Scenarios` and `Both` areas.** Skip the `Charter` areas, because they're exploratory
  on purpose and scripting them defeats the point. Name them in one line under Out of Scope so
  coverage can still be traced. A `Charter` area at P0 is not an oversight, so don't promote it
  back into scenarios.
- **Without a plan** (the user asked for scenarios only), work out focus areas first the way
  `test-plan-format.md` does, then write scenarios under each.
- **Already automated:** don't repeat unit-test coverage as manual steps. List those areas under
  Out of Scope as `Covered by automation: do not manually retest`. If an automated area still
  deserves one human check, write one scenario and start its title with `Smoke only:`.
- **Acceptance criteria:** each one becomes at least one scenario. A criterion with no scenario
  is a coverage gap: list it under Open questions & assumptions.

## Pre-requisites

A scenario nobody can start, because an account, flag or data state wasn't set up, is worse
than no scenario. Always use two layers:

- **Global pre-requisites:** what every scenario needs: the environment (by its name in
  profile.json), feature flags, base accounts or roles, data that must already exist. Say these
  once, at the top.
- **Per-scenario pre-requisites:** only what's _extra to or different from_ the global
  baseline, for example "the account has no existing projects" or "the role is viewer, not
  admin". If a scenario needs nothing more, write `Same as global`. Don't repeat the global list
  in each scenario.

## Translating technical input

Scenarios are read and run by testers and reviewed by the product owner, so they describe
**what a user does and what they should see**. Translate the input; don't transcribe it. Write
for someone who knows the product but not the codebase.

- **Titles:** the user-facing behaviour being checked, never the implementation. "Negative budget
  is rejected", not "`budget` validation returns 422".
- **Steps:** actions in the product, using the labels a user sees on screen (page names, button
  text, field labels), not component, route or field names from the code.
- **Expected result:** what the user observes: a message, a value on screen, a record appearing
  or disappearing, an email sent. If the only way to check is technical (an API response, a
  stored value, a log line), say first what it means and put the exact check in brackets: "The
  project isn't saved (API responds 422)".
- **Pre-requisites and test data:** technical precision belongs here. Flag names, record ids,
  account names, payload values and environment names stay exact, because the tester needs them
  to set up.

| Developer wording | As a scenario |
| ----------------- | ------------- |
| AC: `POST /projects` returns 422 if `budget` < 0 | **Title:** Negative budget is rejected · **Expected:** An error explains the budget must be zero or more, and the project isn't saved (API responds 422) |
| AC: `CustomerRepository.list` excludes `is_archived=true` | **Title:** Archived customers are hidden from the customer list · **Expected:** The archived customer isn't in the list or the customer picker |
| Diff: webhook dispatcher retries with backoff | **Title:** Events still arrive after a brief customer outage · **Expected:** Events sent while the endpoint was down arrive once it's back, with no duplicates |
| AC: `ENABLE_BULK_EXPORT` flag gates the export button | **Pre-requisites:** `ENABLE_BULK_EXPORT` on for the test account · **Title:** Bulk export available when switched on |

**API-level or backend-only scenarios:** where there's no UI, or the plan says testing runs at
API level, the steps can name the endpoint and payload. The title and expected result still say
what the outcome means for the business, with the technical check alongside.

**Don't guess.** If you can't tell what a technical acceptance criterion means for a user, don't
invent a user-facing expected result. Write the scenario close to the source wording and add an
open question ("AC3: what does the user see when the rule engine rejects an invoice?"). A
confident wrong expected result sends a tester the wrong way and lets a bug pass.

## Agent suitability

Apply the `AGENT` label per `agent-suitability.md`. In this format:

- An `AGENT` scenario's expected result **must** carry the exact technical check in brackets
  (endpoint, status, field), because that's what the agent checks against.
- If an otherwise agent-suited scenario has a step that needs the user's approval, keep the label
  and add an `**Agent note:**` line naming that step, so `qa-run` asks before launching.

## Check before you finish

- Reread every title, step and expected result. Any that contains a class, function, file,
  endpoint, table, column, status code or code-formatted identifier needs rewriting, or moving
  into pre-requisites or test data. The exceptions are the bracketed technical check and the
  steps of an API-level scenario.
- Every acceptance criterion maps to at least one scenario, or is listed as a gap.
- Every expected result is a single outcome you can check. "Works correctly" isn't one.
- Ids run `TS-1`, `TS-2`, … across the whole document, with no restarting per group, so a
  `qa-run` brief and its report can cite them without ambiguity.

## Output format

```
# Test Scenarios: [Feature/Ticket Name]

## Open questions & assumptions
**Open questions**
- Q1. {question} · *assuming:* {default used} · *affects:* TS-3, TS-7
**Assumptions**
- {non-critical assumption, one line}
{Carry over the plan's open questions that affect these scenarios, with the TS ids they affect.
In each affected scenario, end the expected result with `(assumed: Q1)`. "None" if there are none.}

## Global Pre-requisites
- Environment: {name from profile.json}
- {feature flags, base accounts and roles, data that must already exist}

{If any scenario carries the AGENT label, one line here: "`AGENT` marks scenarios particularly
suited to the qa-tester agent. It's a suggestion: the agent can run any scenario, and unlabelled
scenarios still need running." Omit it if none are labelled.}

## Out of Scope
{Only exclusions that affect running the scenarios: the plan's Out of scope, anything covered by
automation, and one line "Covered by exploratory charters: {area names}" when the plan tagged
areas `Charter`. Omit the section if nothing is excluded.}

---

## [Focus area / group name] · `P0 / P1 / P2`

**TS-1 — [Short scenario title]**
- **Pre-requisites:** {delta from global, or "Same as global"}
- **Test data:** {specific values, states or accounts; only if the scenario needs more than generic input}
- **Steps:**
  1. {Plain-English action}
  2. {Plain-English action}
- **Expected result:** {one outcome you can check. For a role or permission matrix, a small table (role → outcome); a matrix counts as one scenario}

**TS-2 — [Short scenario title]** · `AGENT`
- **Agent note:** {only if a step needs approval: name the step}
- **Pre-requisites:** ...
- **Test data:** ...
- **Steps:** ...
- **Expected result:** {user-facing outcome} ({exact technical check, e.g. API responds 422})
```

## Style rules

- Plain English, from the user's point of view. Product terms yes, code terms no, except where
  the translating rules above allow them.
- One behaviour per scenario. If the expected result needs "and also…", it's probably two
  scenarios.
- Don't pad: no restating the global pre-requisites, and no generic "verify the page loads" steps.
- Defect severity doesn't belong here. Priority is inherited from the focus area.
