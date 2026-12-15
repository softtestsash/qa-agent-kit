I know - there's thousands of these - with wild dashboards, flying unicorns and glitter.
This repo is for ex-colleagues to use and contribute to if they wish to!
Drop me a message if you want to contribute.
# qa-agent-kit

A QA toolkit for Claude Code and Codex. Use it to turn a ticket into a test plan, run checks against staging, and write or improve Cypress or Playwright tests.

## What it does

- **Plan testing.** Turn a ticket, PR or spec into a risk-based test plan, step-by-step scenarios and time-boxed exploratory charters. The plan records open questions and assumptions.
- **Test in a browser.** Run scenarios, explore a feature, verify a fix or try to reproduce a bug on staging. Get a report with screenshots, relevant network evidence, draft bug reports and gaps in automation coverage.
- **Maintain automation.** Write, review and refactor Cypress or Playwright tests using the project's existing conventions, page objects, fixtures and helpers.

## From ticket to test report

```mermaid
flowchart TD
    input["Jira or Linear ticket, pull request, spec, or pasted notes"] --> plan["Draft the test plan"]
    plan --> plan_review["Independently review the plan"]
    plan_review --> scenarios["Write test scenarios"]
    scenarios --> scenario_review["Independently review the scenarios"]
    scenario_review --> execute["Run the scenarios on staging (execute mode)"]
    execute --> report_review["Independently review the results against the evidence"]
    report_review --> report["End-of-test report"]
```

The kit revises and rechecks drafts when a reviewer flags an issue. Before execution, it reviews the run brief and asks you for the go-ahead.

## QA tester modes and example prompts

To start with a plan, try “Create a test plan for Jira ticket APP-456 using the acceptance criteria and this PR. Flag anything I need to clarify before we test.”

| Mode | What it does | What you can ask |
| --- | --- | --- |
| `execute` | Runs scripted scenarios and records the outcome of each check. | “Run the scenarios from this plan on staging as a viewer. Capture evidence for any failures.” |
| `explore` | Investigates a feature or change within a time limit and reports what it covered and found. | “We’ve made some improvements to checkout in this PR. Spend 20 minutes exploring it on staging, especially what happens when a payment fails and the user retries.” |
| `verify` | Checks a deployed fix against the original bug and looks for nearby regressions. | “APP-456 has been fixed and deployed to staging. Verify the fix using the original repro steps, then check for regressions around the changed flow.” |
| `repro` | Investigates a reported issue and records the shortest steps that trigger it if it occurs. | “Support ticket SUP-123 just came in. Try to reproduce it on staging. Does the behaviour look like a bug? Show what you observed and give me the shortest repro steps if you can trigger it.” |

## Why QA still owns the call

The kit works from the requirements, product context and test data you give it. A run shows what happened in that environment with that role and data. You know when an expected result needs a conversation, when a passing check leaves a bigger risk open, and when an area needs hands-on exploration. You decide what to test next, which findings to act on and whether the evidence is enough for sign-off. The kit adds a [review step for plans and reports](references/document-quality-gate.md) to help you check them against the source material and run evidence.

## Set it up

You’ll need **Node.js 18+**. Open your assistant in the root of your **Cypress or Playwright repo** so the kit can see your existing tests and helpers. For standalone use, open it in a dedicated project folder.

### Claude Code

Install the plugin and run setup from your project:

```text
/plugin marketplace add softtestsash/qa-agent-kit
/plugin install qa-agent-kit@qa-agent-kit
/qa-agent-kit:setup
```

### Codex

Keep a local checkout of `qa-agent-kit` that Codex can read. From your project, give Codex the path to the setup instructions:

```text
Set up qa-agent-kit for this project. Read and follow /path/to/qa-agent-kit/skills/setup/SKILL.md.
```

### What setup checks

Setup detects your assistant host and automation conventions, asks when it needs clarification, and creates the project’s `.qa-kit/` folder. Give it the staging URL, login method and test roles, and review the app notes it drafts. It saves your host and reviewer preferences in the profile and updates a managed block in `CLAUDE.md` or `AGENTS.md`, preserving existing project instructions outside that block.

Setup checks that a separate reviewer can flag errors in a sample draft and approve the corrected version. It also checks that the current host can start a tester and send it a follow-up. If either capability is unavailable, the workflows that depend on it stay on hold. The live review loop passed in Codex. Claude Code plugin validation passed, and authentication remains untested. [Host and reviewer setup](skills/setup/references/host-capabilities.md).

### Recommended project setup

Existing specs and page objects show the assistant how people move through the app. Fixtures, factories and API helpers show how the team sets up test data. Point setup at any API helpers it missed. If you already have a script that creates and cleans up staging data through the API, configure it as the [seed command](docs/profile-contract.md#seed-seedcommand) so browser runs can start with their prerequisites in place.

### Standalone setup

On a host with independent review available, you can plan tests and run browser QA without an automation suite. Use the generated `.qa-kit/` folder for shared app knowledge:

- **`app-notes.md`** — what the app does, who uses it, the essential flows and expected behaviour, role permissions, and any safe test-data APIs. Link to relevant product or API docs where you have them.
- **`profile.json`** — staging environments, login and test roles, and optional test-data setup.
- **`known-issues.md`** — known bugs and staging quirks that could affect a run.

Start with the flow you want to test first. Share the project notes and configuration with the team, and keep credentials in your existing local or environment-based setup. See the [project profile reference](docs/profile-contract.md) for configuration details.

Browser runs require Google Chrome and `playwright-cli`, including in Cypress projects. Setup checks both. If the CLI is missing, install it in the project with `npm install -D @playwright/cli`. [Playwright CLI package](https://www.npmjs.com/package/@playwright/cli).

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [offline reference project](examples/minimal-project/README.md). Run `npm run check` for the offline tests and syntax checks. [MIT license](LICENSE).
