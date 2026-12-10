# Automation lookup: existing coverage, endpoints and selectors

The project's automated UI tests are a map of the app: which endpoints exist, what payloads they
take, which selectors are stable, and what is already covered. Use them twice:

1. **Before testing:** learn the area's real endpoint names and selectors.
2. **After testing:** map every scenario/finding to existing coverage for `automation-gaps.md`.

Where things are comes from the profile's `automation` section. If `automation.framework` is
`none`, skip step 1, mark everything **Missing** in the gap list, and propose tests in plain
language (what to assert, on which page, with which data) instead of file paths.

## Where to look

| What                          | Profile key                     | Cypress (typical)                                  | Playwright Test (typical)                      |
| ----------------------------- | ------------------------------- | -------------------------------------------------- | ---------------------------------------------- |
| Specs (what is covered)       | `automation.specGlob`           | `cypress/e2e/**/*.cy.ts`                           | `tests/**/*.spec.ts`                           |
| Page objects (selectors)      | `automation.pageObjectsDir`     | `cypress/support/pages/`                           | `tests/pages/` or `pages/`                     |
| Shared helpers                | `automation.helpersDir`         | `cypress/support/commands/` (custom commands)      | `tests/fixtures/` (test fixtures)              |
| API helpers (endpoints)       | `automation.apiHelpers`         | `cy.api*` commands, `cy.request` calls             | `request.post(...)` helpers, API fixtures      |
| Data builders                 | `automation.factoriesDir`       | `cypress/factories/`                               | `tests/factories/` or `test-data/`             |
| Static data                   | `automation.fixturesDir`        | `cypress/fixtures/`                                | `tests/data/`                                  |
| Tags                          | `automation.tags`               | `@smoke` etc. on `it` blocks                       | `@smoke` in titles or `tag:` options           |

Use the profile's paths; the typical ones are only what to expect.

## How to search

Search by the API path and by the UI words, not just the feature name. Code rarely uses
marketing names: a feature sold as "Shield" may live in code as `fraud-rules`.

```bash
grep -rnE "<api path fragment>|<code word>" <specGlob root> --include='*.ts'
grep -rln "<app.apiPathPrefix><resource>" <helpersDir>
grep -rn "<selectors.attribute>=\"<word>" <pageObjectsDir>
```

Your network capture (`PW requests | grep <app.apiPathPrefix>`) gives you the exact paths to
search for.

## Classifying coverage (for automation-gaps.md)

For each scenario or finding:

- **Covered:** an existing test asserts this behaviour. Cite `file:line`.
- **Partial:** a test touches the flow but doesn't assert this outcome, or only through the UI
  when the risk is in the API (or the other way round). Cite it and say what's missing.
- **Missing:** nothing exercises it.

For Partial and Missing, propose:

- the spec path, following the project's existing layout
- the page object to reuse or create
- API helpers to reuse, or new ones needed (named to match the existing pattern)
- selectors you saw during the run (the profile's `selectors.attribute`). Flag elements with
  **no** test attribute, because those need a front-end change before a stable test can be written.
- test data: the factory or fixture to use; emails follow `testData.emailPattern`
- priority: P0 (blocks release / data integrity / compliance), P1 (core flow), P2 (edge/UX)

Don't write test code. The gap list goes to a human, who can turn it into tests with the
`test-authoring` skill, following the project's CLAUDE.md.
