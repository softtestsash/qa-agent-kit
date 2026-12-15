# Publishing a QA run

This is for you, the orchestrator running `/qa-run`, never for the `qa-tester` agent: guardrail 5
forbids the agent from touching a tracker or a docs tool. Publish only after the user has read the
run summary and said yes to a specific item ("publish the report", "file bugs 2 and 3"). Approval
for one item doesn't cover the others, and approval in one run doesn't carry to the next.

This page has the rules for every tool. Then follow the file for the project's tools (the profile's
`tracker.kind` and `docs.kind`): `jira.md`, `confluence.md`, `github.md`, `linear.md`, or
`none.md` for a kind with no file of its own.

Every publish goes into `runDir/published.md` (see the end of this page). That file is how a
second publish updates the same page or skips a bug that's already filed, instead of creating
duplicates.

## Before anything leaves the machine

1. **Secrets.** Run `<kit>/scripts/scrub.sh <runDir>` and don't publish until it says `clean`.
   Then read the exact text you're about to send. The scrub only catches known token shapes, so
   also look for passwords, client IDs in full, internal IPs and customer data. Never publish
   `manifest.json` (it holds user IDs, and a run-owned password may be derivable from one),
   `.qa-kit/.auth/`, or a raw `network/*.txt` file. Quote only the method, path, status and the
   relevant response fields.
2. **Review state.** Confirm the current quality approval for the report and its dependencies.
   Keep the approved report text unchanged. The user's publication approval is a separate step.
3. **Leftovers.** If `manifest.json` → `teardown.failed` isn't empty, or the report lists data the
   agent couldn't delete, that section stays in the published report. It's the part someone has to
   act on.

## What each item contains

- **Results page:** a notice at the top: "Draft: unreviewed output from the qa-tester agent (run
  `<runDir>`, tag `<run tag>`). Not authoritative until a QA engineer signs it off." Then
  `report.md` in full, keeping its structure and wording (don't summarise it again). The report
  links its evidence as relative paths (`screenshots/01-….png`); where those links won't work,
  turn each into plain text with the file name. Add one line per bug draft with its severity and
  its key if filed, otherwise "draft, not filed"; the table from `automation-gaps.md`; and the
  evidence file names each verdict relies on, saying they're in the local run folder.
- **Ticket comment:** when the run's source was a ticket (verify or repro mode, usually). In those
  modes the agent's `ticket-comment.md` is the starting draft; otherwise fill
  `templates/ticket-comment.md` from `report.md` only. Pick the verdict by the template's rules.
  If the agent couldn't observe a fix check, the verdict is at best "Partially verified". A bug
  that didn't reproduce is "Not reproduced", never "fixed" or "can't reproduce, closing". If the
  expected behaviour came from somewhere other than the ticket, say so. List new issues with their
  key if filed, otherwise "draft, not filed". Don't paste bug drafts into the comment.
  **Show the user the exact comment text and the ticket, and post only after they say yes to that
  text:** a comment is visible and notifies watchers as soon as it's posted. Re-publishing (a bug
  got filed afterwards) edits the same comment rather than adding a second one.
- **Bugs:** one per draft the user approves, in the project they name (the profile's
  `tracker.bugProject` if set; otherwise ask, and never default to the epic's project). If a bug
  skill is installed (e.g. `create-bug-ticket`), use it with the draft: it handles the duplicate
  check and format. If it finds a likely duplicate, stop and show the user; don't file. Keep the
  draft's severity and reproducibility in the description; leave priority unset unless the user
  gives one. Afterwards change the draft's first heading to
  `# FILED as <KEY> (<YYYY-MM-DD>): <title>` (leave the rest), add the key to `published.md`, and
  update the results page's Bugs line if there is one. Skip any draft whose heading already says
  `FILED as`.

**Never** change the ticket itself: no status transition, assignee, labels or fields, and no
@mentions, even if the verdict is "Verified". Moving the ticket on is the team's call.

**Screenshots:** most connectors can't upload attachments. Unless the tool's file says otherwise,
tell the user which screenshots and videos to attach by hand.

## `published.md`

Append one row per action. Never rewrite earlier rows.

```markdown
# Published from this run

| When (UTC)       | What              | Where                         | Approved by | Notes           |
| ---------------- | ----------------- | ----------------------------- | ----------- | --------------- |
| 2026-12-10 15:02 | Results page      | <tool> <page id> · <url>      | <user>      | child of <id>   |
| 2026-12-10 15:10 | bugs/02-….md      | <KEY>                         | <user>      | dup check: none |
| 2026-12-10 15:30 | Results page (v2) | updated <page id>             | <user>      | bug keys added  |
| 2026-12-10 15:40 | Ticket comment    | <KEY> comment <comment id>    | <user>      | verdict: …      |
```
