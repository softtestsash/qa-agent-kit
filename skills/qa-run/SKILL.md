---
name: qa-run
description: Have the qa-tester agent carry out a QA task against a staging environment of the project's app in a real browser (playwright-cli) and bring back evidence. Four kinds of task - execute test scenarios, explore an exploratory charter, verify a fix against its ticket or PR, or reproduce a reported bug. Use when the user says "run these scenarios / this charter / this test plan on <env>", "is <ticket> fixed on <env>?", "can you reproduce <bug>?", "re-run the failures from <run>", or asks what QA runs exist or left data behind. Accepts a ticket (Jira, GitHub, Linear), a docs page, a PR, a local markdown file, or scenarios/charters produced earlier in the session. Produces a local qa-runs/ folder with a report, numbered screenshots, draft bugs and an automation gap list. On the user's explicit say-so it can then publish the results to the project's docs tool and tracker.
argument-hint: <execute|explore|verify|repro|rerun|status> <source: ticket | docs URL | PR | path | run folder | "session"> --env <ENV>
---

# /qa-agent-kit:qa-run

You orchestrate the run; the `qa-tester` agent does the testing. The person who asked is a QA
engineer who will review the result, so your job is to turn their request into a brief the agent
can't misread, and to hand back something they can check quickly.

**Paths.** The kit's scripts are in `${CLAUDE_PLUGIN_ROOT}/scripts/`; this skill's references and
templates are in `${CLAUDE_SKILL_DIR}/`. Where a reference file writes `<kit>`, it means
`${CLAUDE_PLUGIN_ROOT}`. Run every command from the project root (the folder holding
`.qa-kit/profile.json`).

**The project.** Everything about the app under test comes from the project, never from this
skill: `.qa-kit/profile.json` (environments, which groups are forbidden, roles, login, tracker,
docs tool, automation framework), `.qa-kit/app-notes.md` (domain words, roles, quirks) and
`.qa-kit/known-issues.md` (noise and filed bugs). Read the profile and app notes before building a
brief. If there is no profile, stop and offer the `setup` skill.

## Document quality gates

Read `${CLAUDE_PLUGIN_ROOT}/references/document-quality-gate.md`. You are the reporting agent;
`qa-tester` authors run documents, and a separate reviewer through the gate's host adapter reviews
against sources and evidence. Feed findings back to the author, re-review revisions, then
validate and record approval before the next document or handoff. Imported plans, scenarios
and charters need current approval before use; missing review records are not implicit approval.

## 1. Work out what's being asked

People won't use the argument syntax. Infer the task from what they say:

| They say                                                                     | Mode      | Source                                                       |
| ---------------------------------------------------------------------------- | --------- | ------------------------------------------------------------ |
| "run these scenarios / this test plan", scripted steps with expected results | `execute` | the scenarios                                                |
| "explore…", "poke around…", a charter, "what could go wrong with…"           | `explore` | the charter                                                  |
| "is X fixed?", "verify / retest this ticket / PR", "check the fix"           | `verify`  | the bug ticket and/or the PR                                 |
| "can you reproduce…", "does this happen on…", a bug report                   | `repro`   | the bug report                                               |
| "re-run the failures", "run it again on the new build"                       | `rerun`   | an earlier run folder (section 7)                            |
| "what runs do we have", "did anything get left behind"                       | `status`  | none: run `"${CLAUDE_PLUGIN_ROOT}/scripts/runs.sh"` (add `--leftovers`) and show it |

- **source:** a ticket (read it with the connector for `tracker.kind`: Atlassian tools for Jira,
  `gh issue view` for GitHub, the Linear connector if there is one), a docs page, a PR
  (`gh pr view <n> --repo <repo>` for the description, state and linked ticket), a local file,
  scenarios/charters already in this conversation, or a `qa-plans/<…>/` folder from
  `/qa-agent-kit:qa-plan` (`test-scenarios.md` for execute, `exploratory-test-charters.md` for
  explore). With a plan folder, put the plan folder path in the brief's Source row too.
- **environment:** `--env` or named in the request. It must be in the profile's environments and
  not in a forbidden group (`environments.forbiddenGroups`). If it's forbidden, refuse; there is
  no override. If none was named and the profile has `environments.default`, propose that one.
  One environment per run: "on STAGING-1 and STAGING-2" is two runs with two briefs.
- If the user has only a ticket and no scenarios or charter, don't write test steps yourself for
  `execute`: offer to write them first with `/qa-agent-kit:qa-plan`, or run it as `verify` /
  `repro` if the ticket is a bug.
- Ask only for what you can't infer: the environment if there's no default, and the mode if the
  request fits two.

### The `AGENT` label

Scenarios and charters may carry an `AGENT` label (`` `AGENT` `` in markdown, a chip or label in
a docs tool). It means the author thinks the item is **particularly suited** to the agent: UI and
API checked together, precise seeded data, role matrices, backend-only effects. It's a
suggestion of suitability, not a split of the work. The agent can run any item.

- Run what the user asked for. "Run these scenarios" means all of them. Never drop an unlabelled
  item because it isn't labelled.
- When the user asks for "the agent ones", select the labelled items. List the unlabelled ones by
  ID in the brief's "Run-specific constraints" as "not selected for this run: report under Not
  tested", so the report shows they still need running.
- If the source mixes labelled and unlabelled items and the user didn't say which, run them all,
  and give the split in the brief summary ("8 scenarios, 5 marked AGENT").
- An `Agent note:` line names a step that needs a guardrail approval. Ask the user about that
  step when you build the brief (section 3). The note flags the question. It is not the approval.

## 2. Preflight

Read the browser tester dispatch instructions in
`${CLAUDE_PLUGIN_ROOT}/skills/setup/references/host-capabilities.md`. Verify the live host's
launch and follow-up capabilities before preparing a run. If they are unverified in this
session, run the synthetic dispatch check. Report a hold before seeding if it cannot pass.

```bash
"${CLAUDE_PLUGIN_ROOT}/scripts/doctor.sh" <ENV> <each role the task needs>
```

It checks the profile, the tools, that each role has a shared login, and that the environment is
known, not forbidden and answering. If it fails, show the user the failing lines and stop: a run
that starts without its login wastes twenty minutes. Add `--login` when the task depends on a
non-default role, to find out now whether that user exists on this environment.

## 3. Build the brief

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/run-init.js" <slug>`. Use the returned path as
   `runDir` throughout the run. It reserves a fresh `qa-runs/<date>-<slug>-<unique>/` folder
   and writes a unique `run-tag.txt`. Never use `mkdir -p` to reuse a prior run's folder.
   (`qa-runs/` is gitignored; doctor checks.)
2. Fetch the source content. For a docs page, note its lifecycle state (one of the profile's
   `docs.lifecycleLabels`, e.g. draft / proposal / deprecated / current). If the plan is not
   current, say so in the brief. For `verify`, read the ticket, its comments and the PR: the
   expected behaviour often changes in review. Record where each expectation comes from.
3. Write `brief.md` from `${CLAUDE_SKILL_DIR}/templates/brief.md`, keeping the one section that
   matches the mode. Fill "Requested by" with the user (`git config user.name` if they haven't
   said). Keep the source's wording for steps and expected results; don't invent expected
   results. If any step logs out, revokes sessions or tokens, or changes a password, it must run
   as a run-owned user: the seed must create one (section 4) and the brief says which steps use
   it. Never brief the agent to log out a shared login (it logs out everyone using it, CI
   included). If a step needs something a guardrail marks **(approvable)**, such as using a token
   outside the browser, getting tokens with a password, or resetting a run-owned user's password
   or changing its role, ask the user about that exact step. Write their yes into the brief's
   "Approved exceptions", naming the step, the user or token, and the date. Never fill that
   section in without asking.
   - `verify`: list the checks as C1 (original repro), C2… (what the fix claims), then regression
     checks around the change. If the ticket has no repro steps, say so under open questions.
   - `repro`: quote the report. Don't tidy its steps; the agent needs to see what the reporter
     actually did. Default time box: 20 minutes.
4. Check `.qa-kit/known-issues.md` for the environment. If an entry makes part of the task
   impossible there (an "Env limit"), tell the user now and suggest another environment.
5. If the source contains several charters, ask which one(s) to run. One charter per agent. List
   them with their `AGENT` labels so the user can see the suggested ones.
6. Put anything the agent would need and the source doesn't say (role, precondition, expected
   result) under the brief's "Open questions". From a `qa-plan` folder, copy every open question
   that affects the selected items, with its ID and the default the document assumed, and keep
   the `(assumed: Qn)` markers on expected results. The agent records what it sees for those and
   reports them as "Needs investigation (open question Qn)" rather than Pass or Fail. Keep the
   source's item IDs (TS-4 stays TS-4, not S4), so results trace back to the plan. Questions
   the plan's Decisions answered are not open. They are the source of that expected result, so
   cite them.
7. Complete the brief's quality gate against the source documents, profile and guardrails.
   On REVISE, correct the brief and have the separate reviewer recheck it. Only your recorded
   approval permits seeding or launch; a HELD brief stops those steps. Then show the user the
   brief once: the path, a 5-line summary, the open questions, and the data it
   will create. Get a go-ahead before launching. Ask everything in this one message.

## 4. Seed (if the brief needs data)

Seeding is the project's code: `seed.command` in the profile, with the recipes it offers listed
under `seed.recipes`. The kit wraps it so every project gets the same safety checks and the same
`manifest.json` (see `${CLAUDE_SKILL_DIR}/templates/seed-adapter.example.md`).

- If the profile has no seed command, skip this section: the agent creates its own run-tagged
  data through the UI. Say so in the brief. Logout and password steps then can't run (there's no
  run-owned user); mark them blocked in the brief, or ask the user to add a seed adapter.
- Use the project's general recipes (`seed.recipes`) by name. For feature-specific data, write a
  per-run recipe file in the run folder (the adapter's documentation, or the example, says what
  shape) and pass it with `--run-recipe`. It stays in the gitignored run folder with the evidence.
  Suggest promoting it into the project's committed recipes only when a second, unrelated run
  needs the same data.

Run it in the foreground (it may take a few minutes):

```bash
"${CLAUDE_PLUGIN_ROOT}/scripts/seed.sh" <ENV> qa-runs/<date>-<slug> create <recipe[,recipe…]> [--run-recipe qa-runs/<date>-<slug>/<file>]
```

This writes `run-tag.txt` and `manifest.json` (entities, IDs, usage notes) into the run dir.
Recipes run in the order listed. If it fails, show the user the tail of `seed-create-*.log` and
stop.

## 5. Launch the agent

Confirm the brief and its dependencies still match their approved hashes. If approvals,
answers or seed details changed the brief, review it again before launch.

Launch a tester through the live host's dispatch path from preflight. Pass these inputs:

```
mode: <execute|explore|verify|repro>
runDir: qa-runs/<date>-<slug>
env: <ENV>
manifest: <path or none>
```

Remind it to keep long commands (seed, teardown) in the foreground: it gets no background
notifications.

- **Several runs** (two environments, three charters): one agent each, each with its own run
  folder, seed and session names. Run them one after another unless the user asks for them side
  by side. Side by side is fine for runs that only use their own seeded data; never for runs
  that share the same entities.
- **If the agent stops early** (it ran out of room, or errored) and there's no report: don't
  start over. Use the host's replacement path with the same input plus `resume: true`. It reads
  `session-log.md`, keeps the results already settled and carries on. Tell the user the run was
  resumed.

## 6. Review and hand back

If the agent reports a step as **blocked: needs approval**, show the user exactly what it wants
to do. If they approve, add the approval to the brief's "Approved exceptions", re-review the changed
brief and record fresh reporting-agent approval before using the host's follow-up path
("the user approved: <the entry>; updated brief quality approval: <path>"). The agent remains
paused if that gate holds. A new agent would start the run over.
If they say no, leave the step under "Not tested".

When the agent returns:

1. Save the returned `=== FILE: report.md ===` text exactly as written to `runDir/report.md`.
   The tester returns the main report first and waits for review before authoring dependent
   documents. If it is missing, ask the tester through the same host's follow-up path.
2. Gate `report.md` with the separate reviewer through the resolved host adapter. Give it the original
   sources, approved brief, session log, evidence index and actual screenshots/network files.
   It checks every Fail, bug and Verified/Reproduced verdict, two or three sampled Passes,
   coverage of brief IDs, verdict totals and RESULT lines. Save the review; feed every blocking
   finding back through the host's follow-up path for a revised report and finding responses.
   Re-review revisions, then independently check the final review and corrections before
   recording reporting-agent approval. Do not merely warn about unsupported claims and release
   the report. Hold the handoff if the gate cannot pass.

   After report approval, ask the tester for `automation-gaps.md`, each `bugs/NN-<slug>.md`,
   and `ticket-comment.md` where applicable, based on that approved report. Save each returned
   file and complete its own gate before hand-back or publishing. Independent companion
   documents may be drafted together, but each gets a separate review and approval. If a
   companion exposes a report error, revise and reapprove the report and affected companions.

   Run the scrub after saving drafts/revisions and quality records:

   ```bash
   "${CLAUDE_PLUGIN_ROOT}/scripts/scrub.sh" <runDir>
   ```

   If it exits non-zero, redact the listed files before proceeding. Redaction that changes a
   reviewed document invalidates its hash: re-review the redacted bytes before approval.
   Complete cleanup even when the quality gate holds a document.

3. If the run seeded data, check this run with `runs.sh --leftovers --json`. If cleanup is
   outstanding or unverified, run `seed.sh <ENV> <runDir> teardown` unless the user wants to keep
   the data. Recheck cleanup after the attempt and report any remaining or unverified data.
4. Give the user, in this order: the verdict (or counts) in one line; the top findings; bug
   drafts with severities and any possible duplicates the agent found; what needs a human
   (blocked steps, open questions, leftover data); the separate review outcome, your approval
   and quality-record paths (or unresolved blockers); and where to look: `runDir/report.md`, and
   `runDir/evidence.md` for the screenshots in order.
5. Offer the next steps, each only on the user's say-so:
   - publish the results to the project's docs tool (section 8)
   - if the source was a ticket, comment the verdict on it (section 8)
   - file the bug drafts in the tracker (section 8)
   - re-run the failed or blocked items later (section 7)
   - write an end-of-test report from one or more runs (with a report skill if one is installed)
   - turn gap-list items into automated tests (with the `test-authoring` skill, following the
     project's CLAUDE.md)
   - add what the run learned to `.qa-kit/known-issues.md` (noise it hit, an env limit, a bug
     now filed), following `${CLAUDE_SKILL_DIR}/references/known-issues-format.md`. Show the user
     the exact rows; it's a committed file the whole team's runs read.

## 7. Re-running an earlier run

"Re-run the failures from `<run>`", "run it again now the fix is deployed":

1. Read the earlier run's `brief.md` and `report.md`.
2. Create a new run folder with `run-init.js` (same slug plus `-rerun`). Use the returned path.
   Never write into the old one or copy its `run-tag.txt`.
3. Copy the brief. Keep only the items the user wants repeated: by default every item that
   wasn't Pass (Fail and Needs investigation). Fill the "Previous run" row with the old folder and
   each kept item's old verdict. Update "Build under test".
4. Complete the copied brief's quality gate and confirm current dependency approvals before
   seeding or launch. Seed again if the old run seeded: the old data has been torn down.
5. Launch as usual. Ask the agent to add a "Last run" column to its results table.
6. In the hand-back, lead with what changed: "S3 Fail → Pass, S5 still blocked".

## 8. Publish (only when the user asks)

Follow `${CLAUDE_SKILL_DIR}/references/publishing/publishing.md`, then the file in that folder
for each of the project's tools: `<tracker.kind>.md` for tickets and bugs (`jira.md`,
`github.md`, `linear.md`) and `<docs.kind>.md` for the results page (`confluence.md`,
`github.md`). A kind with no file of its own (`none`, `notion`, `markdown`) uses `none.md`. In
short:

- Check current quality approval for each document and its dependencies before sending. A
  held or changed document cannot be published; re-review any changed publication text.
- You publish, never the agent. Only items the user names ("publish the report", "file bugs 2
  and 3"). Approving one item doesn't approve the rest.
- Run `"${CLAUDE_PLUGIN_ROOT}/scripts/scrub.sh" <runDir>` first, then read what you're sending.
  Never send `manifest.json`, `.qa-kit/.auth/` or raw network files.
- **Results:** a draft (unpublished) page where the tool supports drafts, with a "Draft:
  unreviewed agent output" notice at the top. If you don't know where it goes, ask.
- **Ticket comment:** show the user the exact text first: comments are live as soon as they're
  posted. Never transition or edit the ticket.
- **Bugs:** one per approved draft, in the project the user names (`tracker.bugProject` if set,
  otherwise ask). Then mark the draft `FILED as <KEY>`.
- Record every publish in `runDir/published.md`. Use it to update the existing page and to skip
  filed bugs, so you don't create duplicates.
