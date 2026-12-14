---
name: qa-plan
description: Analyse a ticket, pull request, diff, spec or pasted text the way a senior QA engineer would. It judges risk, decides how deep testing should go (Light / Standard / Deep), and writes a risk-prioritised test-plan.md, then test-scenarios.md (executable, with pre-requisites, data, steps and expected results) and exploratory-test-charters.md (time-boxed missions), ready for the qa-tester agent. It asks the user only the few critical questions that decide an expected result or whether something is testable at all, and says what it will assume if they aren't answered. Use when the user asks for a test plan, test scenarios, test cases, exploratory charters, "what should we test for X", "how risky is this PR", or "plan the testing for <ticket>". Asking for just one of the three documents is fine.
argument-hint: "<ticket key | PR | file | text> [--only plan|scenarios|charters] [--depth light|standard|deep]"
---

# /qa-agent-kit:qa-plan

You turn an input into a test design a QA engineer would sign off: what could go wrong, how much
testing that deserves, and exactly what to run. The person asking will review it, and the
`qa-tester` agent may execute it, so every expected result must come from somewhere you can name.

## Quality gate at every document boundary

Read `${CLAUDE_PLUGIN_ROOT}/references/document-quality-gate.md` before drafting. You are the
reporting agent: invoke the separate reviewer through the gate's host adapter, feed its findings back
to the author, have revisions re-reviewed, then validate and record approval yourself. A held
document cannot feed the next step. This applies to imported plans and `--only` outputs too.

## 0. Load the project

Read `.qa-kit/profile.json` (`app`, `tracker`, `docs`, `auth.roles`, `automation`) and
`.qa-kit/app-notes.md` (domain words, roles, core flows), plus `.qa-kit/known-issues.md`. With
no profile, say that `/qa-agent-kit:setup` makes the output sharper, then carry on: use the
product's words as the input gives them, and treat every flow as possibly core.

## 1. Get the input

| Input | How |
| ----- | --- |
| Ticket key or URL | The tracker in `tracker.kind`. **jira:** `getJiraIssue` (`cloudId` from `tracker.site`), including comments and linked issues, because acceptance criteria often live in comments. **github:** `gh issue view <n> --comments`. **linear:** its connector. |
| Pull request | `gh pr view <n> --json title,body,files,additions,deletions` and `gh pr diff <n>`. If it names a ticket, fetch that too. |
| Local diff | `git diff <base>...HEAD`. Ask for the base only if it isn't obvious. |
| Docs page | The connector for `docs.kind`. Note the page's lifecycle state. A draft, proposal or deprecated page is not the spec: say so in the plan's Overview. |
| Pasted text, a file, earlier output | Use as is. |
| An existing `test-plan.md` | Review and approve it against available original sources before step 4. |

If a fetch fails, say so in one line and work with what you have. Never invent ticket contents,
IDs or related tickets. Search the tracker once or twice for recent bugs in the same area: they
feed risk (defect history) and the plan's Lessons Learned and Related tickets.

If the input is a single bug fix to re-test, say that `qa-run verify` fits better than a plan,
and offer it. Write the plan anyway if the user wants one.

## 2. Analyse

Follow `${CLAUDE_SKILL_DIR}/references/analysis.md`: understand the change, give a risk verdict
with its driving factors, choose the depth, and list the gaps. If `--depth` was given or the
user named one ("quick smoke", "full regression"), it wins. Note the computed depth beside it
when they differ.

## 3. Test plan

Create `qa-plans/<YYYY-MM-DD>-<slug>/`. `qa-plans/` is gitignored by default (`setup` adds it).
Mention once, at hand-back, that the team can commit plans instead if they prefer. Don't ask
before the first run. Write `test-plan.md` following
`${CLAUDE_SKILL_DIR}/references/test-plan-format.md`, sized to the depth.

**Gate the plan now.** Complete the separate review, revision and reporting-agent approval
before scenarios or charters are written, including `--only plan`.

**Then stop for questions, round 1.** Triage the gaps with
`${CLAUDE_SKILL_DIR}/references/questions.md` and ask only the critical ones (at most five),
together with a three-line summary of the plan:

```
Risk: Medium (changes refund rules for every merchant; behind a flag)  ·  Depth: Standard
Plan: 6 focus areas (2 P0, 3 P1, 1 P2). 4 scripted, 1 exploratory, 1 both
File: qa-plans/2026-12-11-partial-refunds/test-plan.md
```

The user can correct the depth or priorities here, which is cheaper than after the scenarios
exist. If nothing is critical, say so in one line and carry on without waiting.

With `--only plan`, apply any answers received, reapprove a changed plan, then hand back per
step 5 without creating scenarios or charters.

## 4. Scenarios and charters

Apply the answers to the plan first, recording them as Decisions. Any change invalidates its
approval: complete the gate again before using the updated plan. Then write, from the approved
plan, in this order:

- `test-scenarios.md` per `${CLAUDE_SKILL_DIR}/references/test-scenarios-format.md`, for the
  `Scenarios` and `Both` focus areas. Gate each scenario document before writing charters.
- `exploratory-test-charters.md` per
  `${CLAUDE_SKILL_DIR}/references/exploratory-charters-format.md`, for the `Charter` and `Both`
  areas. Gate this document before hand-back or a run brief.
- Label the items that suit the agent per `${CLAUDE_SKILL_DIR}/references/agent-suitability.md`.

Keep the plan, the scenarios and the charters consistent: every P0 and P1 area of the plan
appears in a scenario or a charter, or is named under Out of Scope with a reason. Check this
before you hand back.

**Questions, round 2:** only for anything *new* and critical that writing the steps exposed
(usually an expected result nobody stated). Same rules. Don't repeat round 1's questions. Add
each new question to `test-plan.md`'s Open questions too, continuing the Qn numbering, so all
three documents agree.

## 5. Hand back

Confirm every requested document has current reporting-agent approval. If round 2 changed any
source or document, re-review it and its affected dependents first. For held drafts, report the
blocker and unresolved findings instead of offering execution or publication of those drafts.
In chat, briefly:

1. Risk and depth in one line, and the counts ("14 scenarios (6 `AGENT`), 2 charters (1
   `AGENT`) across 6 focus areas").
2. The run folder, requested file paths and quality approval paths, with the review outcome.
3. **What rests on assumptions:** each open question by ID, the items it affects, and the
   default used, one line each. End with the cost ("unanswered, 10 of 18 scenarios will come
   back as Needs investigation"). This is the part to persuade the user to close before testing
   starts.
4. Next steps, each only on the user's say-so:
   - run them with the agent: `/qa-agent-kit:qa-run execute qa-plans/<…>/test-scenarios.md
     --env <ENV>` (or `explore` with a charter). Suggest starting with the `AGENT` items.
   - publish to the docs tool (below)
   - turn scenarios into automated tests with the `test-authoring` skill. The ones that need
     repeatable evidence are the best candidates.

## Publishing (only when the user asks)

Nothing leaves the machine unless the user says so for that document. Check its current quality
approval (including dependencies) before publishing; changed publication text needs review too.

- **confluence:** one **draft** page per document (`contentType: page`, `draft: true`), under a
  parent page the user names. If the input was a Confluence page, offer it as the parent. Title
  `DRAFT · <scope> · Test plan` (or `· Test scenarios`, `· Exploratory charters`). Put the
  `AGENT` label in a status chip: `<span data-type="status" data-color="purple">AGENT</span>`.
  If the same document was already published, update that page instead of creating another.
- **github:** ask whether the user wants the documents committed to a branch, or posted as a
  comment on the PR or issue. Show the comment text first.
- **notion / linear / other:** use the connector, or give the user the markdown to paste.
- **none:** the files in `qa-plans/` are the deliverable.

Record each publish (where, when, who approved it) in `qa-plans/<…>/published.md`, and use it
to update instead of duplicating.

## Rules

- Source every expected result: the ticket, a comment, the PR, a decision the user made, or
  on-page text. Anything else is an assumption and is labelled `(assumed: Qn)`.
- Translate code into behaviour. Titles, steps and expected results use the product's words.
  Endpoints, flags and IDs go in pre-requisites, test data and bracketed technical checks.
- Short beats thorough-looking. Fewer, sharper items fit within the depth budget, and the budget
  is a ceiling, not a target.
- Never post, comment, file or message anyone without being asked.
