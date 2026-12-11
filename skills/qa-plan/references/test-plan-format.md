# Writing test-plan.md

A **structured, concise test plan** for a feature, ticket, PR or release. It explains _what_ will
and won't be tested and _why it matters_, not the step-by-step scenarios: those go in
test-scenarios.md, and exploratory sessions in exploratory-charters.md. Every line should help a
tester or developer understand the shape of the testing effort.

Publishing is handled by the qa-plan SKILL.md, only on the user's say-so. This file covers the
document itself.

## Size budget

The whole plan should be readable in under 2 minutes. The number of focus areas depends on the
depth chosen in `analysis.md`:

| Depth | Focus areas |
| ----- | ----------- |
| Light | up to 5 |
| Standard | up to 8 |
| Deep | up to 10 |

If you have more than that, the scope is too broad. Cut P2 groups first. This overall budget
matters more than any limit on a single section.

## Input

Use whatever the user gave you (a feature description or user story, a ticket or epic, release
notes, a PR or diff, a docs page, an uploaded document, or a vague brief), plus the analysis
from `analysis.md`.

- **Tickets** come from the project's tracker (profile.json `tracker.kind`): Jira through the
  Atlassian tools, GitHub through `gh issue view` / `gh pr view`, Linear through its connector.
  Take the summary, description, acceptance criteria, comments (criteria often change there)
  and linked issues.
- **Docs pages:** fetch them and note each page's lifecycle state (draft, proposal, deprecated,
  current). Don't treat draft content as settled.
- **A diff:** say what changes _for the user_, not just in the code (see "Translating technical
  input"). Areas the diff shows are already covered by unit or integration tests go under Out of
  scope, as "Covered by automation".
- **UX or UI material:** use it to work out the flows and state transitions available in the UI.
- With several sources, read each one, then combine what you found.

If a fetch fails or a tool is unavailable, carry on with what you have and record the gap under
Open questions & assumptions. **Never invent a ticket id, ticket content or related ticket.** An
invented reference in a QA document is worse than a missing one.

Domain words and the product's core flows come from `.qa-kit/app-notes.md`. Use its vocabulary.

## Related tickets

If the tracker is connected, search for **up to 3** related tickets: bugs in the same area,
stories for adjacent functionality, or known issues that could affect testing. Search by
keyword, label, component or epic. For example, in Jira: `text ~ "keyword" ORDER BY updated DESC`,
`issueType = Bug AND text ~ "area" AND created >= -180d`. On GitHub:
`gh issue list --search "keyword" --state all --limit 10`. If the input refers to an earlier test
cycle, fetch it and bring its recurring defect patterns into Lessons Learned.

Include only tickets that are genuinely related and that you actually fetched or found in search
results. Fewer than 3 is fine, and so is none. If the tracker isn't connected, say so in one line
under Assumptions.

## Translating technical input

Tickets, acceptance criteria and diffs are usually written in the language of the code:
endpoints, services, tables, columns, flags, status codes. The plan's readers (testers, the
product owner, developers from other squads) need to know what changes **for the people using the
product**. Translate the input; don't transcribe it.

This is not ELI5. Write for someone who knows the product and its domain but not this codebase.
Keep the product's vocabulary (from app-notes.md) and drop the code's.

- Describe behaviour the way a user meets it: what they do, see or get.
- Name things the way the UI or the business does (a page, a setting, a report, an export), not by
  component, service, class, table or endpoint.
- Turn implementation changes into consequences. A refactor, migration or upgrade matters
  because of what could break for someone, so say who is affected and how.
- Turn status codes and errors into what the user experiences ("returns 403" → "users without
  access are blocked").

| Developer wording | In the plan |
| ----------------- | ----------- |
| `POST /projects` returns 422 when `budget` < 0 | Saving a project with a negative budget is rejected with a clear error |
| Move `InvoiceValidator` onto the shared `RuleEngine` | Invoices accepted before could now be rejected (or the reverse), so customers may be billed differently |
| Add `is_archived` column and filter it in `CustomerRepository.list` | Archived customers no longer appear in customer lists or pickers |
| Bump `react-datepicker` 4 → 7 | Date pickers across the app (scheduling, report date ranges) may look or behave differently |
| Add exponential-backoff retry to the webhook dispatcher | If a customer's endpoint is briefly down, events arrive once it recovers instead of being lost |

**Where technical detail stays.** Keep exact values wherever a tester needs them to set up or run
the testing. Just don't put them in the lines that describe behaviour or risk:

- Feature flag names, environment names and seeded records go in Test Data, Environments or
  Entry criteria, exactly as written.
- Test Approach can say "API-level" or name a service when that's genuinely how testing will run.
- Dependency Risks names the package, but its "what needs testing" part is about the user.
- "Covered by automation" describes the behaviour the tests cover, not file or class names.
- For backend-only changes, say where the effect shows up: a report, an export, an email, an
  integration. If it shows up nowhere a user can see, say plainly what system behaviour is being
  checked.

**Don't guess.** If you can't tell what a technical change means for a user, don't invent a user
story. Stay close to the source wording and add an open question ("What does a user see when the
rule engine rejects an invoice?"). A confident wrong translation is worse than an honest gap.

**Check before you finish.** Reread the Overview, every **Covers** and **Risk** line, and Edge
Cases & Risk Areas. Any line that contains a class, function, file, endpoint, table, column,
status code or code-formatted identifier (other than the priority and technique tags) needs
rewriting, or moving to the section where a tester needs it.

## Output format

These sections, in this order. Sections are unnumbered so conditional ones can be dropped
cleanly. Keep each one tight.

The document starts with the H1 `# Test Plan: [Feature/Ticket Name]`.

### Overview

One short paragraph, at most 4–5 sentences: what is being tested, why, and the key constraints.
Reference the source ticket or PR if there is one.

### Risk & depth

Write it as plain markdown (not a code block):

**Risk:** High | Medium | Low
- {driving factor, one line}
- {driving factor, one line} (2–4 factors, including any that lower risk)

**Depth:** Light | Standard | Deep · {one-line reason, naming any area that gets deeper treatment}

The rules for choosing both are in `analysis.md`. Give only the factors that actually drove the
verdict.

### Scope

- **In scope:** one or two lines stating the boundary (feature, version, components or release).
  This is not a coverage list. What gets tested is in Test Focus Areas, and repeating group names
  here is padding.
- **Out of scope:** bullets for what's explicitly excluded (common misunderstandings, adjacent
  features). Areas already covered by unit or integration tests go in a **Covered by automation:
  do not manually retest** group. This is one of the most useful things the plan can say.

### Test Approach

Two or three sentences on how testing will run overall: environments, API-level vs UI, and what
automation already covers. Name tools only if they're known and relevant.

Then one line on the technique split: roughly which areas are scripted and which are
exploratory, and why the balance falls where it does. Don't name one technique for the whole
plan, because that's decided per focus area.

### Test Focus Areas

The core of the plan. Group by functional area or user journey. Give each group a priority, and
split groups so that the priority is the same throughout a group.

Priority says **which areas must be covered before release, and in what order**. Scenarios
written against an area inherit its priority. It isn't defect severity (S1–S4 classifies defects
found while testing), so don't mix the two up.

- **P0:** must be covered before release. An unresolved failure here blocks release.
- **P1:** must be covered before release. A failure blocks unless the product owner explicitly
  accepts the risk.
- **P2:** cover if time allows. Skipping it is accepted risk by default.

Each group also gets a **technique** tag. Technique is independent of priority: a P0 area can be
exploratory, and a P2 area can be scripted.

- **`Scenarios`:** the expected result is known and precise, and the check has to be repeatable
  or evidenced. For example acceptance-criteria checks, defect re-tests, role and permission
  matrices, anything that will be automated or cited at sign-off.
- **`Charter`:** the expected result is genuinely uncertain, or the risk is the unknown unknowns.
  For example refactors, changes to shared utilities, surfaces with many combinations, data
  conditions you can't list up front.
- **`Both`:** the acceptance criterion is precise but the behaviour around it isn't, so scripted
  scenarios for the criterion and a charter around it. Keep this for genuinely high-risk areas.
  Tagging everything `Both` is the same as tagging nothing.

`Charter` is not a label for areas you didn't specify. **If every P0 area comes out `Scenarios`
and all the exploratory work sits at P2, the split is wrong.** The riskiest, least understood
areas are exactly where exploratory testing earns its place.

Format each group as two short labelled lines, with no prose paragraphs:

**[Group name]** · `P0 / P1 / P2` · `Scenarios / Charter / Both`

- **Covers:** the functionality, journeys or surfaces in this area, as a phrase or one sentence.
  Not a list of scenarios.
- **Risk:** the concrete reason for this priority: what changed, what it touches, what broke here
  before.

Don't repeat the group name in either line, and don't describe how to test anything. If the
**Risk** line ends up as a generic restatement of the priority ("critical because it's a core
journey"), the group is too broad or doesn't belong at that priority. The tags tell the
scenarios and charters files what to do with each area. Print the tag and nothing more; don't add
a legend explaining them.

### Edge Cases & Risk Areas

At most 8–10 bullets: the trickiest or riskiest things to test, such as boundary conditions,
unusual user paths, integrations that could break and known fragile areas. Don't repeat the
focus areas' **Risk** lines. This section is for specifics that cut across areas, or that sit
inside one area without defining it.

### Environments (conditional)

Include it only if the feature depends on the environment: browser- or device-dependent
behaviour, flags that differ between environments, staging vs production-like data. When you
include it, write a short list of which environments matter and why.

### Test Data (conditional)

Include it only if the feature clearly needs specific data: roles with different permissions,
values that trigger edge cases, or particular states seeded in advance. Say what's needed, not
how to create it.

### Dependency Risks (conditional)

Include it only when third-party packages, integrations or external services carry real risk.
One line each: **[Package/Service]**, what changed, the risk level (High/Med/Low), and what
specifically needs testing.

### Lessons Learned (conditional)

Include it only if the input mentions an earlier test cycle, or related tickets turned up. At
most 5 bullets: what broke before, and why it's likely to matter again.

### Entry & Exit Criteria

Always include this section, but **list only criteria specific to this feature**. Generic criteria
(build deployed, environment up, no critical bugs open, sign-off obtained) are taken as read and
must not be restated. It can be two lines.

- **Entry:** preconditions specific to the feature (a flag on in staging, a migrated data
  snapshot loaded).
- **Exit:** completion conditions beyond the standard "every P0 and P1 area run".
- **Suspension:** only if this feature has its own reasons to pause testing, beyond a broken
  build.

### Related Tickets (conditional)

Up to 3, one line each: `[KEY] Summary`, then one sentence on why it's relevant.

### Open questions & assumptions

Always the last section. Use the rules in `questions.md` to decide what counts as critical.

- **Open questions:** critical questions nobody has answered yet. Write each as
  Q1. {question} · *assuming:* {the default this plan uses until it's answered} · *affects:*
  {focus areas}.
- **Decisions:** questions the user (or someone they named) answered, as
  `Q1. {answer}: confirmed by {who}, {date}`. These are now the source of the expected results
  that depend on them.
- **Assumptions:** points that aren't critical, stated rather than asked, one line each.

If there are none, write "None".

## Style rules

- Write in plain English, from the user's point of view. Product terms yes, code terms no.
- Bullets for lists, short paragraphs for prose. Don't pad: if a section needs 2 bullets, write 2.
- No step-by-step test cases. They belong in test-scenarios.md.
- No boilerplate such as "this document describes…".
- **Bold** for group names and key terms only.
- Include the conditional sections only when they add something. When in doubt, leave them out.
- Defect severity (S1–S4) doesn't belong in a plan.
- If the user says the plan is too long, trim Test Focus Areas first, then Edge Cases. If it's
  too brief, add focus areas, staying within the depth's budget unless they ask otherwise.
