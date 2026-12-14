# Changelog

## Unreleased

- Detect assistant-host hints during setup, validate optional host/reviewer preferences and
  smoke-test independent review. Route reviews through Claude Code or Codex; hold unsupported
  hosts and unavailable authentication without silently switching providers. Preserve host
  instruction files and keep capability results out of the shared profile.

- Add an independent document-quality reviewer and review/revision/reporting-agent approval
  gates between planning outputs, run briefs, reports and companion documents. Keep review
  history, bind approvals to document/dependency revisions, and hold unresolved handoffs.

## 0.2.1

- Validate environment groups, HTTP(S) URLs, unique names and profile field types before a run.
- Bind seed import/teardown to the manifest environment and run tag; validate adapter output.
- Verify JSON and YAML evidence for secrets as well as Markdown/logs, including protected
  manifests, and fail on incomplete scans. Scrubbing now uses Node rather than Perl.
- Preserve existing project knowledge on setup updates with an exclusive file initializer.
- Add UUID run tags, an atomic run-folder initializer and checks against output path traversal.
- Add offline regression tests, a minimal reference project, and Linux/macOS CI with plugin
  validation. The plugin scripts and test suite require no npm dependencies.

## 0.2.0

- New `qa-plan` skill: risk and depth analysis, then test-plan.md, test-scenarios.md and exploratory-test-charters.md, with critical-only questions and `(assumed: Qn)` markers that qa-run carries into the agent's verdicts.

## 0.1.0

- First version: setup wizard, test-authoring (Cypress, Playwright), qa-run + qa-tester agent.
