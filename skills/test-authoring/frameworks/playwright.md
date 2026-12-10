# Playwright Test pack

How each rule in this skill looks in Playwright Test (`@playwright/test`). Read this when
`automation.framework` is `playwright`. Examples use `data-testid`, Playwright's default for
`getByTestId`.

## Selectors

```ts
page.getByTestId('login-submit-button');                                   // 1. test attribute
page.getByTestId('confirm-dialog').getByRole('button', { name: 'Cancel' }); // 2. role, scoped
page.getByRole('option', { name: countryName });                           // 2. role + name
```

- If the project's attribute isn't `data-testid`, set it once in config:
  `use: { testIdAttribute: 'data-cy' }`. Then `getByTestId` works with the project's attribute.
- Locators are lazy and re-resolve on every action, so there are no stale references as long as
  you keep the `Locator`, not an `ElementHandle`. Don't use `page.$` / `$$` / `elementHandle`.
- Chain from a container locator to scope (`card.getByRole(…)`), or use `.filter({ hasText })`.
- Strict mode: an action on a locator that matches several elements throws. Scope it; don't
  reach for `.first()` unless "the first" is genuinely what the test means.
- `{ force: true }` skips actionability checks and hides real problems. Comment it if you use it.

## No hard waits

`page.waitForTimeout(<ms>)` is banned (the docs say it's for debugging only). Use web-first
assertions and response waits:

```ts
const created = page.waitForResponse(
  (r) => r.url().includes('/api/contacts') && r.request().method() === 'POST'
); // start waiting BEFORE the action
await contactPage.submit();
expect((await created).status()).toBe(201);
await expect(contactPage.successToast).toBeVisible();
```

- Web-first assertions retry: `await expect(locator).toBeVisible()`, `toHaveText`, `toHaveCount`,
  `toBeEnabled`. A plain `expect(await locator.textContent())` does **not** retry.
- For a value that settles over time: `await expect.poll(() => api.getStatus(id)).toBe('done')`
  or `await expect(async () => { … }).toPass()`; both retry with backoff, not a fixed sleep.
- Don't use `waitForLoadState('networkidle')` as a readiness signal; wait for the specific
  response or element.

## Page objects

```ts
// <pageObjectsDir>/login.page.ts
import { type Page, type Locator, expect } from '@playwright/test';

export class LoginPage {
  private readonly emailInput: Locator;
  private readonly submitButton: Locator;
  private readonly errorMessage: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByTestId('login-email-input');
    this.submitButton = page.getByTestId('login-submit-button');
    this.errorMessage = page.getByTestId('login-error-label');
  }

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  async enterEmail(email: string): Promise<void> {
    await this.emailInput.fill(email);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  async expectError(message: string): Promise<void> {
    await expect(this.errorMessage).toContainText(message);
  }
}
```

Actions are `async` and return `Promise<void>`. Queries are plain methods that return a `Locator`
for the spec to assert on (`invoiceRow(name: string): Locator`), so web-first `expect` retries
them. An action that navigates may return the next page's object (`async login(): Promise<DashboardPage>`).
Every async call is awaited. A missing `await` is the most common
Playwright bug; enable `@typescript-eslint/no-floating-promises`.

## Helpers: fixtures

Provide page objects, logged-in states and API-created data through `test.extend`, so specs
receive them ready-made and teardown runs automatically:

```ts
// <helpersDir>/fixtures.ts
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/login.page';

type Fixtures = { loginPage: LoginPage; project: CreatedEntity };

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  project: async ({ request }, use) => {
    const project = await createProject(request, projectFactory.build()); // setup
    await use(project);
    await deleteProject(request, project.id);                             // teardown, always runs
  },
});
export { expect } from '@playwright/test';
```

- Specs import `test` and `expect` from the fixtures file, not from `@playwright/test`.
- Fixtures are per-test by default; `{ scope: 'worker' }` only for expensive read-only setup.
- The reuse-only and single-responsibility rules apply to fixtures and helper functions exactly as
  they do to Cypress commands.

## Sessions

Log in once per role in a setup project and reuse the saved state:

```ts
// playwright.config.ts (excerpt)
projects: [
  { name: 'setup', testMatch: /auth\.setup\.ts/ },
  { name: 'chromium', use: { storageState: '.auth/admin.json' }, dependencies: ['setup'] },
],
```

Override per file or describe with `test.use({ storageState: '.auth/viewer.json' })`. Keep `.auth/`
gitignored. A parallel run where every worker shares one account can be logged out by the app's
single-session rule; give each worker its own account if you see random 401s.

## API setup

- The `request` fixture is an `APIRequestContext` with the config's `baseURL`; it has its own
  cookie jar, separate from the page's.
- `page.request` shares the browser context's cookies: use it when the API call must act as the
  logged-in UI user.
- `request.post(...)` doesn't throw on 4xx/5xx. Check `expect(res.ok()).toBeTruthy()` (or the exact
  status) in setup helpers so a failed create fails loudly where it happened.

## Tests and hooks

- `test.describe` / `test`; `test.beforeEach` / `test.afterEach`. Prefer fixtures to hooks for
  setup that needs teardown.
- Each test gets a fresh browser context by default; that's your isolation. Don't use
  `test.describe.configure({ mode: 'serial' })` to make dependent tests pass.
- `test.step('…', async () => …)` groups actions in the report and trace without splitting tests.
- Fixtures (JSON): `import messages from '../fixtures/error-messages.json'` with
  `resolveJsonModule`, typed through an interface.

## Tags

```ts
test('should create a project', { tag: ['@smoke'] }, async ({ page }) => { … });
test.describe('Billing', { tag: '@regression' }, () => { … });
```

- Run: `npx playwright test --grep @smoke`; exclude: `--grep-invert @regression`.
- Describe-level tags apply to the tests inside, and filtering is not static, so a suite's
  `beforeAll` doesn't run when all its tests are filtered out.

## Running and reading results

```bash
npx playwright test path/to/file.spec.ts            # or the project's runCommand
npx playwright test path/to/file.spec.ts:42         # one test by line
npx playwright test --project=chromium --retries=0 --workers=1   # deterministic diagnosis
npx playwright test --repeat-each=10 file.spec.ts   # hunt a flake
npx playwright test --ui                            # interactive
npx playwright show-report                          # HTML report
npx playwright show-trace test-results/<test>/trace.zip
```

- Artefacts go to `test-results/<test>/` (screenshots, videos, traces, depending on the `use`
  settings). `trace: 'on-first-retry'` or `'retain-on-failure'` gives you a trace for failures.
- The trace is the best diagnosis tool: it has the DOM snapshot before and after every action, the
  network log and the console. Read it before changing any wait.
- Error messages name the locator and what it resolved to ("resolved to 3 elements" means strict
  mode, "element is not enabled" means actionability).

## Typecheck

Playwright transpiles TypeScript without type-checking. Run `automation.typecheckCommand` (usually
`npx tsc --noEmit`).

## Lint

`eslint-plugin-playwright` has `no-wait-for-timeout`, `no-force-option`, `no-element-handle`,
`prefer-web-first-assertions`, `missing-playwright-await` and `no-focused-test`. Fix what it flags
in touched lines.
