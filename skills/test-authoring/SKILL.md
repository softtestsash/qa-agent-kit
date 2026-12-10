---
name: test-authoring
description: Standards and workflow for writing, fixing, refactoring and reviewing UI end-to-end automation (Cypress or Playwright Test) - spec files, page objects, selectors/locators, custom commands and fixtures, test data factories, API setup and teardown, and flaky-test diagnosis. Use whenever the user asks to create, add, update, fix, de-flake, refactor or migrate an e2e/UI test, page object, locator, helper or test-data factory, even if they don't name the framework ("write a test for the login page", "this spec is flaky", "clean up this legacy test").
---

# Test authoring

You write UI automation that a team will maintain for years. The rules below exist because their
absence produced suites where test 12 broke test 23, selectors broke on every restyle, and a "fix"
was another `wait(2000)`. Follow them in new code, and fix them in the lines you touch in old code.

## 0. Load the project's settings

1. Read `.qa-kit/profile.json`. You need `automation` (framework, folders, run and typecheck
   commands, tags) and `selectors` (the test attribute and the UI library). Read
   `.qa-kit/app-notes.md` for the product's vocabulary, roles and quirks.
2. If there is no profile, say so once and suggest `/qa-agent-kit:setup`. Then carry on with what
   you can see in the repo (the config file, existing specs and page objects) and say which
   values you assumed.
3. Read **exactly one** framework pack, chosen by `automation.framework`:
   - `cypress` → [frameworks/cypress.md](frameworks/cypress.md)
   - `playwright` → [frameworks/playwright.md](frameworks/playwright.md)
   - anything else: apply the rules below in that framework's idiom and say so.

In this skill, **the test attribute** means `selectors.attribute` from the profile (for example
`data-cy` or `data-testid`), and **folder** names refer to the `automation.*Dir` settings.

## 1. Rules

### MUST

| Rule                       | Requirement                                                                                                                                                       |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Page objects**           | Every page interaction goes through a page object in `automation.pageObjectsDir`. Spec files call page objects and helpers, never the raw driver.                  |
| **Test independence**      | Every test runs alone and in any order. No test relies on state another test created, changed or left behind. Set up everything a test needs in its own per-test hook. |
| **Selectors**              | The test attribute first, then a role or visible text scoped to a container. See [references/selectors.md](references/selectors.md).                              |
| **No hard waits**          | Never wait a fixed number of milliseconds. Wait for a network response or for a retrying assertion.                                                              |
| **Helpers: reuse only**    | A shared helper (custom command, fixture, helper function) is used by more than one spec or describe block. Single-use logic stays in that spec's setup hook.     |
| **Helpers: one job**       | A helper does one thing. It doesn't mix setup, navigation and assertions.                                                                                         |
| **Data from fixtures and factories** | Test data comes from static fixtures or dynamic factories. No literal emails, names, passwords, IDs or user content in spec files.                       |
| **Typed**                  | TypeScript where the project uses it. No `any`: use `unknown` and narrow it, or write an interface for fixtures, factory output and API responses.               |

### SHOULD

| Rule                         | Recommendation                                                                                                                                  |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Explore first**            | Look at the live page (or the existing page object) before writing selectors.                                                                  |
| **Follow existing patterns** | Find the closest existing page object, helper or spec and match its structure, naming and return style.                                        |
| **Describe / it shape**      | `describe('<Feature>')` → `it('should <observable behaviour>')`.                                                                               |
| **One behaviour per test**   | Each test verifies one observable outcome.                                                                                                     |
| **Avoid CSS selectors**      | Class and tag selectors only as a documented last resort.                                                                                      |
| **Assert the network**       | When an action calls the API, assert the response as well as the UI.                                                                           |
| **Factory over fixture**     | Factories for entity data in happy paths. Fixtures for static lookup data (error copy, dropdown options).                                       |
| **Create prerequisites via the API** | Create what the test needs through the API and delete it afterwards. See [references/api-setup.md](references/api-setup.md).            |

### WON'T (refuse even if asked, and explain why)

| Rule                                 | Never                                                                                                                  |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **No XPath**                         | XPath strings or XPath plugins.                                                                                        |
| **No hard waits**                    | `cy.wait(<ms>)`, `page.waitForTimeout(<ms>)`, `sleep`, or a loop that polls on a timer.                                |
| **No raw driver calls in specs**     | `cy.get/click/type`, `page.click/fill/locator` and similar directly in a spec file.                                    |
| **No inter-test dependencies**       | Reading a variable set by another test, or relying on cookies, storage, navigation or data another test left behind.  |
| **No single-use helpers**            | A shared custom command, fixture or helper that only one spec or describe block calls.                                 |
| **No mixed-responsibility helpers**  | A helper that sets up, navigates and asserts.                                                                          |
| **No hard-coded test data**          | Literal emails, names, passwords, IDs or user-generated content in spec files.                                         |
| **No `any`**                         | TypeScript's `any`.                                                                                                    |
| **No `.only` left behind**           | `it.only` / `describe.only` / `test.only` in committed code.                                                           |

Legacy code will break these rules. That's not permission to copy it. When editing a legacy file,
fix violations in the lines you touch. When you can't fix one in scope, leave
`// TODO: legacy – <what's wrong and what the fix needs>` on that line.

## 2. Workflow

Do these in order for every code task:

1. **Read the references for the job** (table below).
2. **Explore.** Look at the page (or the existing page object, or the app source if the profile
   names `app.sourceRepo`) to learn the real DOM and endpoints. Don't guess selectors.
3. **Find the closest existing pattern** in the repo: a sibling spec, page object, helper and
   factory. Match it.
4. **Write the code**, building page object and factory before the spec.
5. **Check against every WON'T rule.** Fix violations before going on.
6. **Typecheck** with `automation.typecheckCommand`, if there is one.
7. **Run the spec** with `automation.runCommand` (replace `{spec}` with the file). Read the output
   as [references/running-and-diagnosing.md](references/running-and-diagnosing.md) describes.
   **Don't report the task as done until every test in the spec passes.** If it can't pass for a
   reason outside the test (missing environment data, an app bug), say so plainly with the
   evidence; don't weaken the assertion to make it green.

## 3. Which reference to read

| Working on                                                           | Read                                                                       |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Any locator                                                          | [references/selectors.md](references/selectors.md)                         |
| A page object                                                        | [references/page-objects.md](references/page-objects.md)                   |
| A spec file (structure, independence, tags, hooks)                   | [references/standards.md](references/standards.md)                         |
| A custom command, fixture or shared helper                           | [references/helpers.md](references/helpers.md)                             |
| Fixtures or factories                                                | [references/test-data.md](references/test-data.md)                         |
| Creating prerequisites through the API, teardown, test users         | [references/api-setup.md](references/api-setup.md)                         |
| Refactoring a legacy spec or helper                                  | [references/refactor.md](references/refactor.md)                           |
| Running a spec, reading failures, diagnosing a flaky test            | [references/running-and-diagnosing.md](references/running-and-diagnosing.md) |

The framework pack has the framework's syntax for each of these. The references hold the
reasoning, and they apply to both frameworks.
