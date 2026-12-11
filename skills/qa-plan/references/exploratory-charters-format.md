# Writing exploratory-charters.md

Focused **exploratory test charters**: time-boxed sessions, each with a clear mission, realistic
risk areas and concrete angles to explore, with little overlap between sessions. A human tester
or the qa-tester agent (`qa-run explore`) runs one charter per session.

Publishing is handled by the qa-plan SKILL.md, only on the user's say-so. This file covers the
document itself.

## Size budget by depth

| Depth (from `analysis.md`) | Charters | Time box each |
| -------------------------- | -------- | ------------- |
| Light | up to 1 | 30–45 min |
| Standard | up to 3 | 45–60 min |
| Deep | up to 6 | 60–90 min |

Fewer, better sessions beat many shallow ones. Each charter should take a couple of minutes to
read and be genuinely doable in its time box. A Light plan with no `Charter` or `Both` areas
gets no charters: say so in one line rather than inventing a session.

## Input

The test plan from this run (test-plan.md), the test scenarios if they exist yet, and the
original sources: a ticket or epic, release notes, an upgrade description, an incident or bug
cluster, a diff, or a brief.

- Tickets come from the project's tracker (profile.json `tracker.kind`): Jira through the
  Atlassian tools, GitHub through `gh issue view` / `gh pr view`, Linear through its connector.
- **From a plan:** build charters from the `Charter` and `Both` areas only. Each charter takes
  the priority of the area it covers, and P0 areas come first. A `Charter` area is exploratory
  by design whatever its priority, so P0 exploratory areas lead. In Input Scope, name the areas
  you left to scripted scenarios.
- **From the scenarios:** treat them as coverage that's already planned. Build charters around
  what they _don't_ pin down: ambiguous behaviour, combinations they don't list, areas whose
  pre-requisites suggest they're fragile. Don't just restate the scenarios as a charter.
- **From a diff:** charter the changed surfaces and what they connect to, and keep areas that
  automated tests already cover out of the sessions.

If a fetch fails or a tool is unavailable, carry on and record the gap under Open questions &
assumptions. **Never invent a ticket id or ticket content.** Domain words, core flows and roles
come from `.qa-kit/app-notes.md`.

## Decomposition

Split by whichever axis separates the risks most cleanly:

- **Feature area:** checkout, reporting, dashboard, authentication, notifications, search,
  admin settings.
- **Workflow:** sign-up, order placement, refunds, approvals, imports.
- **Risk type:** UI regressions, state management, permissions, validation, performance,
  accessibility, data integrity, concurrency, responsive layout.
- **Technical boundary:** API integrations, third-party providers, auth and sessions,
  websockets, background jobs, caching, SSR and hydration.
- **User persona:** the roles in app-notes.md, guests, mobile users.

Every charter has a distinct mission and its own risk surface, doesn't overlap much with the
others, and is realistic for its time box. Avoid "test everything" charters and duplicate
sessions.

## Input-type intelligence

- **Ticket:** the workflows it affects, regression risks nearby, integrations it touches, past
  bug patterns.
- **Epic:** charters by workflow cluster, component group, technical risk or integration
  boundary.
- **Release notes:** what changed, risky dependencies, migration concerns, regressions in the
  areas that changed.
- **Upgrade or migration:** regressions, compatibility, rendering, state management,
  performance, integration failures.
- **Incident or bug cluster:** gaps in the reproduction, resilience, regressions nearby,
  monitoring, recovery from failure.
- **Diff:** the changed surfaces and their blast radius. Say which neighbouring areas automated
  tests already cover.

## Related tickets

If the tracker is connected, search for open bugs, recent regressions, recently fixed defects and
linked tickets in the affected areas. Attach **at most 4 per charter**, and only the most
relevant. Don't put the same tickets on every charter unless they really apply to each. **Cite
only tickets you fetched or that appeared in search results.** If nothing useful turns up, leave
out "From the tracker".

## Risk libraries

Use these when the scope matches. Write risks a senior QA would recognise, not a generic
checklist.

- **Front-end framework major upgrade** (e.g. Angular, React, Vue): change detection and
  reactivity, new template or control-flow syntax, form validation timing, component and module
  migration, lifecycle and ref timing, SSR and hydration mismatches, animations, dependency
  injection and providers, style encapsulation and leakage, third-party component libraries,
  routing and lazy loading.
- **Data-heavy UI:** sorting and filtering inconsistencies, pagination state, query parameters
  that should survive navigation, stale cached data, exports that don't match the screen,
  virtual scrolling and render timing.
- **Real-time and websockets:** delayed updates, duplicate events, lost subscriptions,
  reconnection, race conditions, cross-tab sync.
- **Forms and workflows:** dirty and touched state, validation timing, unsaved-change handling,
  interrupted workflows, several tabs, drafts not saved.
- **Permissions and auth:** session expiry, wrong role visibility, cached permissions leaking,
  API access the UI hides, redirect loops.

## Heuristics

Each one has its own job. Name a heuristic in a charter only when it genuinely sharpens the
session.

- **RCRCRC: a coverage check while you decompose.** Recent changes, Core functions, Risky areas,
  Configuration variations, Repaired bugs, Chronic problem areas. After drafting the set, check
  it against these six. If nothing covers "repaired" (do old fixes still hold?) or "chronic" (the
  areas that always break), you've probably missed a session.
- **SFDPOT: generates angles within a charter.** Structure, Function, Data, Platform,
  Operations, Time. It turns a broad mission into concrete angles: "Data: zero, one, many,
  boundary values, malformed input", "Time: slow networks, timeouts, scheduled jobs, month-end".
- **HICCUPPS: oracles for spotting problems.** Behaviour is suspect if it's inconsistent with
  History, Image, Comparable products, Claims, User expectations, the Product itself, Purpose, or
  Standards. Give testers these in charters where "correct" isn't written down anywhere.

When a heuristic drives an angle, name it: `SFDPOT, Data: boundary and malformed input on the
import form`.

## Quality and variety

Before you write the output, merge overlapping charters, remove duplicated risks, and make sure
each session has its own purpose and can really be done. Mix the styles: workflow exploration,
destructive testing, interruption, state transitions, data variation, usability, observability,
integration probing, concurrency, responsive layout. The charters shouldn't all have the same
shape.

## Agent suitability

Apply the `AGENT` label per `agent-suitability.md`. If an agent-suited charter needs a step that
requires the user's approval, keep the label and add an `**Agent note:**` line naming the step,
so `qa-run` asks before launching.

## Output format

```
# Exploratory Test Charters: [Scope name]

## Coverage Summary

### Input Scope
{How you read the request, which plan areas became charters and which were left to scenarios,
and any source that couldn't be fetched}

### Proposed Session Breakdown
1. {Session name} · {P0/P1/P2} · {time box}
2. …

### Primary Risk Themes
- {Risk theme}

### Open questions & assumptions
**Open questions**
- Q1. {question} · *assuming:* {default used} · *affects:* Charter 2
**Assumptions**
- {non-critical assumption, one line}
{Carry over the plan's open questions that affect these charters. "None" if there are none.}

{If any charter carries the AGENT label, one line: "`AGENT` marks charters particularly suited
to the qa-tester agent. It's a suggestion: the agent can run any charter, and unlabelled charters
still need a session." Omit it if none are labelled.}

---

## Charter 1 — {Short descriptive name} · `AGENT` {only if agent-suited}

**Area:** {features or components}
**Priority:** {P0/P1/P2, inherited from the plan}
**Time box:** {from the depth table}
**Agent note:** {only if an AGENT charter needs an approval step: name it}

### Mission
**Explore** {target area} **with** {resources, techniques, data} **to discover** {the information sought}

### Change Context
{Why this session matters}

### Risks & Specifics to Explore

#### From the tracker
{Omit if there are no relevant tickets}
- [KEY] … — why it matters for this session

#### Additional Risk Areas
- {Specific exploratory risk}

### Suggested Exploration Angles
- {Exploration style, optionally with a heuristic lens}

### Out of Scope
{Only if it can be worked out}

### Notes & Findings

| # | Area | Observation | Severity | Follow-up? |
|---|------|-------------|----------|------------|
| 1 |      |             |          |            |
| 2 |      |             |          |            |
| 3 |      |             |          |            |

### Session Wrap-up
- **Bugs logged:**
- **Areas covered:**
- **Blocked by:**
- **Suggested next session:**
```

Notes & Findings and Session Wrap-up are left blank on purpose: the tester fills them in during
the session. When the agent runs the charter, its report takes their place. Severity uses the
team's S1–S4 scale. Don't include a severity table in the document, and never write a placeholder
or `TODO` line.

## Style rules

- Risks should read like a senior QA's instincts, not generic testing advice.
- Keep missions focused and realistic. Don't repeat the same risk across charters.
- Specific and actionable beats broad coverage.
- Leave out empty sections, apart from the deliberately blank Notes & Findings and Session
  Wrap-up.
