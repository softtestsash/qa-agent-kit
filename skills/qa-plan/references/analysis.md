# Analysis: risk, depth and gaps

Read the input as a senior QA engineer would before anyone writes a test. This step produces
three things that drive everything after it: a **risk verdict**, a **test depth**, and a list of
**gaps** (to triage in `questions.md`). Work them out before writing any document.

## 1. Understand the change

Write these four lines for yourself first. If you can't fill one, that is a gap.

- **What:** what the ticket, PR or text changes, in one line.
- **Why:** the problem it solves and who it's for.
- **Done looks like:** the observable end state. Use "Not stated" if the input doesn't give one.
- **Touches:** the product areas affected, in the product's words (from `.qa-kit/app-notes.md`).

Separate what the source says from what you infer. Prefix inferences with "Likely". Never invent
limits, names, behaviour or ticket references.

For a PR or diff, read the code, but translate it: a diff tells you what changed in the code,
and the plan has to say what changes for the people using the product. Note which changed
behaviour already has automated tests (the PR's own tests, plus a quick search of the project's
suite per `${CLAUDE_PLUGIN_ROOT}/skills/qa-run/references/automation-lookup.md`). Those areas
are candidates for "Covered by automation: do not manually retest".

## 2. Risk

Judge each factor, then give a verdict. Report only the 2–4 factors that actually drive it,
including the ones that lower risk.

| Factor | Raises risk | Lowers risk |
| ------ | ----------- | ----------- |
| **Core flows** | Touches a flow listed under "Core flows" in `app-notes.md` (money, data integrity, permissions and tenant isolation, consent and personal data, anything sent outside the product) | Copy, styling, internal tools, admin screens with no effect on data |
| **Blast radius** | Shared components, data models, queues or caches; public APIs; every customer at once | One screen, one customer, one role |
| **Change type** | Changes existing behaviour or business rules. Refactors of shared code ("no behaviour change" is a claim to test, not a fact). Migrations and backfills. Framework or dependency upgrades. Config affecting every environment. | A new, isolated feature, or a purely additive change |
| **Reversibility** | Data sent to third parties, deletes, destructive migrations, emails or charges sent, numbers that would need correcting afterwards | Behind a feature flag or per-customer opt-in, a simple rollback, a phased rollout |
| **Defect history** | Bugs in the same area recently (one or two tracker searches), or entries in `.qa-kit/known-issues.md` | Searched and nothing related found, which is a valid result |
| **Size and complexity** (PRs) | Many files or services, logic rather than mechanical change, concurrency, async jobs, retries, caching, time zones, no tests added | Small, mechanical, well tested |
| **Unknowns** | Undefined behaviour in a core flow | Not applicable |
| **External dependencies** | Third-party APIs, another team's release, environment or data set-up needed first | Not applicable |

| Verdict | When |
| ------- | ---- |
| **High** | A core flow is touched with an unmitigated High factor, or harm could be irreversible (money, data, security, consent, tenant isolation), or two or more High factors apply |
| **Medium** | A core flow is touched but the change is contained (flagged, small, well covered), or a shared non-core component is touched, or several Medium factors apply |
| **Low** | Isolated, reversible, outside the core flows, and no High factors |

Unknowns raise the verdict by at most one level. Calibrate honestly: most changes are Medium
or Low, and if everything comes out High the verdict stops meaning anything.

## 3. Depth

Depth sets how much testing the documents ask for. Choose it from the risk and the shape of the
change, then adjust:

| Depth | Default when | Plan | Scenarios | Charters |
| ----- | ------------ | ---- | --------- | -------- |
| **Light** | Risk Low | up to 5 focus areas | up to 8: acceptance criteria and one regression check around them | up to 1, 30–45 min |
| **Standard** | Risk Medium | up to 8 focus areas | up to 15: criteria, main error paths, the roles that matter | up to 3, 45–60 min |
| **Deep** | Risk High across a broad scope | up to 10 focus areas | up to 25 (then split the document): criteria, error paths, full role matrix, data permutations, regression ring | up to 6, 60–90 min |

Adjust by one level, and say why in the plan's Risk & depth line:

- **Up** for a migration, an upgrade or refactor of shared code, a recurring defect area, a
  release with no automated coverage, or a change that is hard to roll back.
- **Down** for a re-test of a single bug fix (verify mode is usually better: suggest
  `qa-run verify` instead of a plan), a change fully behind a flag that stays off, or strong
  existing automated coverage of the changed behaviour.
- **The user's word wins.** If they ask for "a quick smoke" or "full regression", use that
  depth and note the computed one beside it if it differs ("Depth: Light (asked); analysis
  suggests Standard because …").

Depth is a budget, not a target. A Deep plan with only four real focus areas has four.

**Depth applies to the risky areas, not the whole document.** A single High-risk ticket is
usually **Standard** overall, with Deep treatment (error paths, a role matrix, data permutations)
on its P0 areas only. Use Deep overall for releases, epics, migrations and upgrades, where the
breadth is real. Risk says how hard to test, and the scope says how wide.

## 4. Find the gaps

Look for what will cause a wrong expected result, a pass/fail argument or an untestable item
later. Check the ticket's comments first: a question already answered there isn't a gap.

- **Acceptance criteria:** missing, untestable ("works for large files"), or contradicting the
  comments or designs.
- **Vague words:** fast, large, all, appropriate, as expected, should, TBD. Each needs a
  measurable version.
- **Undefined behaviour:** errors, empty states, limits (size, count, rate, time), boundaries,
  what happens to existing or in-flight data.
- **Actors:** which roles can do this, and is it enforced server-side? Could one customer see
  another's data?
- **Data and integrations:** migrations, mapping, retries and idempotency, what reaches outside
  the product.
- **Environment and data:** flags, seeded data, third-party sandboxes, and which environment
  this can even be tested on (check `known-issues.md` for environment limits).
- **Domain checks:** the questions listed under "Core flows" in `app-notes.md`.

Write each gap as one line with the evidence (a short quote, or "absent"). Then triage them in
`questions.md`. Most gaps become stated assumptions, and only a few become questions.
