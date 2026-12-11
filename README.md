# qa-agent-kit

A Claude Code plugin for QA engineers. It gives Claude:

- **`test-authoring`**: standards for writing and refactoring UI automation (page objects,
  selector priority, no hard waits, independent tests, factories over hard-coded data), with a
  framework pack for **Cypress** or **Playwright Test**.
- **`qa-plan`**: analyses a ticket, PR or text, judges risk, decides how deep testing should go,
  and writes `test-plan.md`, `test-scenarios.md` and `exploratory-test-charters.md` that the
  browser agent can run. It asks you only the few questions that decide an expected result,
  and says what it will assume if you don't answer.
- **`qa-run`** plus the **`qa-tester`** agent: a QA engineer that tests a deployed staging
  environment in a real browser (driven by [`playwright-cli`](https://www.npmjs.com/package/@playwright/cli)),
  in one of four modes (**execute** scripted scenarios, **explore** a time-boxed charter,
  **verify** a fix, **repro** a reported bug), and brings back a report, numbered screenshots,
  network evidence, draft bugs and a list of automation gaps. Guardrails keep it off production
  and away from other people's data.
- **`setup`**: a wizard that looks at your project, asks what it can't work out, and writes the
  project profile the other skills read.

Nothing in the skills is specific to one product. Everything that is (your environments, how
login works, your roles, your tracker) lives in your project's `.qa-kit/` folder. See
[docs/profile-contract.md](docs/profile-contract.md).

The browser agent always uses `playwright-cli`, whatever your automation framework is. You can use
`qa-run` with no automation suite at all.

## Install

```text
/plugin marketplace add softtestsash/qa-agent-kit
/plugin install qa-agent-kit@qa-agent-kit
```

Then, in your project:

```text
/qa-agent-kit:setup
```

## Requirements

- Claude Code
- Node 18+
- For `qa-run`: `npx playwright-cli` (`npm i -D @playwright/cli`) and Chrome
- Optional: an Atlassian, GitHub or Linear connection, for reading tickets and (on your say-so)
  publishing results

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The one rule: product facts go in the profile, never in a
skill.

## License

MIT. See [LICENSE](LICENSE).
