# Document quality gate

Read this before producing or consuming a QA document. The reporting agent is the parent
running `qa-plan` or `qa-run`; it owns handoffs and the final decision. The author writes and
revises. A separate `qa-agent-kit:qa-quality-reviewer` subagent reviews; the author must never
review its own document. In a copied installation, use plain `qa-quality-reviewer`.

## Host adapter and live availability

Before invoking the reviewer, read
`${CLAUDE_PLUGIN_ROOT}/skills/setup/references/host-capabilities.md`. Resolve `runtime.host`
and `runtime.reviewAdapter` against the live host. Older profiles without `runtime` use
`auto`; this does not waive the live capability check. Use Claude Code's packaged subagent
or Codex's collaboration adapter as specified there. Confirm the independent review tool is
available in this session. If not yet verified here, run the inline smoke check before the
first real review. Missing authentication, unsupported adapters or unresolved host conflicts
mean HELD. Do not self-review or silently switch providers. Record the actual host/adapter and
permission limitations with each review; a shared profile is never proof of readiness.

## Where to gate

| Document | Must be approved before |
| --- | --- |
| `test-plan.md` | Writing scenarios or charters, or handing back a plan-only request |
| `test-scenarios*.md` | Writing charters that use them, briefing a run, or hand-back |
| `exploratory-test-charters.md` | Briefing an explore run or hand-back |
| `brief.md` | Showing the launch brief, seeding, or launching the tester |
| `report.md` | Writing dependent bug drafts, gap lists or ticket comments, or hand-back |
| `bugs/*.md`, `automation-gaps.md`, `ticket-comment.md` | Hand-back or publishing that document |

Gate each document separately, including `--only` outputs. A requested document with no
upstream plan still needs review against its original sources. Imported, resumed or legacy
QA documents with no current approval go through this gate before use. Source tickets and
external specifications are evidence, not documents the kit must approve. Logs, screenshots,
seed manifests and quality records are supporting artifacts, not recursive review targets.

## Review, revise, verify, approve

1. Save the draft locally (the parent saves returned text when the author cannot write it).
   Keep review artifacts in `<output-folder>/quality/<document-key>/attempt-<N>/`; use a path-derived key
   such as `bugs-01-refund` so documents never share records. Use `report` for `report.md`.
   Start attempt numbering at 1 and increment it for every new attempt. Freeze the draft during review.
   Record its SHA-256, and the paths/revisions of upstream documents and source snapshots used.
   Hash local files, including source snapshots and relevant project configuration, with
   `shasum -a 256 <path>`. Capture external source excerpts read-only in
   the quality folder, with URL/key, revision or retrieval time and lifecycle state; omit
   credentials and private data unrelated to the task. Missing access is a limitation, never
   permission to invent evidence.
2. Invoke the separate reviewer through the resolved host adapter with:

   ```text
   document: <path>
   documentSha256: <hash>
   round: <1..3>
   sources: <original source paths/snapshots, URLs/keys and their authority/lifecycle>
   upstream: <approved document paths, hashes and approval records, or none>
   evidence: <brief, session-log.md, evidence.md and relevant screenshots/network files, or none>
   automationSources: <repository lookup paths/revisions for gap lists, or none>
   previousReview: <previous review and author responses, or none>
   ```

   Give it the original evidence, not just the author's summary. The reviewer returns the
   review format below; the parent saves it as `round-N-review.md`. Do not allow the reviewer
   to edit the draft or perform browser actions, seed, clean up, publish or contact anyone.
3. On `REVISE`, send every finding to the original author. For browser reports this is the
   `qa-tester`: use the live host's tester follow-up path, or resume a replacement with the
   saved evidence if necessary. A replacement revising a report works from saved evidence only.
   It revises the write-up and returns a response per finding: ID, change, location and source,
   or a reasoned disagreement with evidence. Save this as `round-N-response.md`, save the new
   draft, then invoke the separate reviewer again on its new hash. Disagreement is not closure;
   the reviewer must resolve it against the evidence. Never invent observations or rerun the
   browser merely to make a report pass. New testing needs the existing run guardrails.
4. On `PASS`, the reporting agent reads the latest review, author responses and final document.
   Verify that the reviewed hash still matches, every blocking finding is resolved, source
   references support the corrections and upstream approvals are current. If any check fails,
   hold the handoff and return the discrepancy for another review. Only then write
   `approval.md` with `APPROVED`, document path/hash, source/upstream revisions, reviewer
   identity, review round/path, reporting-agent identity, UTC time, accepted limitations and
   the next permitted step. Include these plain-text fields on separate lines so `runs.sh` can
   verify the report status against the exact file bytes:

   ```text
   Status: APPROVED
   Document: <path>
   SHA-256: <64 lowercase hex characters>
   ```

   Reviewer `PASS` alone does not release a document.
5. At most three review rounds per document per attempt. If round 3 does not pass, a reviewer
   is unavailable, required evidence is inaccessible, or the reporting agent cannot validate
   the result, record `Status: HELD` with unresolved finding IDs and the missing input. Show the user
   the draft and precise blocker as unapproved; do not consume it downstream or publish it.
   Continue only independent work. Resume with fresh evidence or corrected input; retain the
   previous review history rather than silently resetting it.

Before each handoff or publish, compare the document and dependency hashes with the approval.
Any edit (including a user answer, redaction or publication text change) invalidates that
approval. Re-review the changed document and any dependent documents before using them again.
If a source changes, revalidate its affected documents and their downstream approvals. Record
that a former approval is superseded; do not overwrite the review history. A new attempt gets
its own subfolder. Do not claim an unattended hard runtime lock: these gates are instructions
executed by the workflow orchestrator, not a script that controls the harness.

## Reviewer output

```text
Document: <path>
SHA-256: <reviewed bytes>
Round: <N>
Reviewer: <separate agent identity>
Verdict: PASS | REVISE | HELD

Sources checked: <specific paths, revisions, sections, URLs/keys>
Checks: <truthfulness, accuracy, unsupported claims, contradictions, coverage,
         consistency, executability/safety, evidence/verdicts; mark N/A with reason>
Findings:
| ID | Severity | Location / claim | Source / evidence | Required correction |
| ... | blocking or advisory | ... | ... | ... |
Previous findings: <each ID: resolved with evidence, or still open>
Limitations: <unavailable sources, unresolved product questions, untested behaviour>
```

Use stable finding IDs across rounds. `PASS` requires no blocking findings and enough source
access to check material claims. An explicitly labelled unknown is acceptable when it remains
unknown downstream; list its impact under Limitations. `HELD` means evidence needed to judge
material claims is missing; `REVISE` means the draft has a correctable defect. No numeric score
or confidence percentage substitutes for checking sources. Advisory style suggestions do not
block progress. A pass is a bounded review of the named sources, never proof of truth.
