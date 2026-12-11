# Cypress pack

How each rule in this skill looks in Cypress. Read this when `automation.framework` is `cypress`.
Examples use `data-cy`; use the project's test attribute.

## Selectors

```ts
cy.get('[data-cy="login-submit-button"]').click();                 // 1. test attribute
cy.get('[data-cy="confirm-dialog"]').contains('button', 'Cancel'); // 2. text, scoped
cy.contains('[role="option"]', countryName).click();               // 2. role + text
```

- Scope with `.find()` from a scoped `cy.get()`, or `.within()` for several interactions in one
  container.
- Don't store `cy.get()` results in variables, and don't `cy.get(...).each(el => cy.wrap(el)…)`
  over a list that can re-render: the wrapped elements go stale. Use one retrying callback:

  ```ts
  cy.get('[data-cy="result-row"]').should(($rows) => {
    expect($rows.length).to.be.greaterThan(0);
    $rows.each((_, row) => expect(row.innerText).to.include(term));
  });
  ```

- `{ force: true }` hides real "covered" or "disabled" problems. Use it only with a comment naming
  the covering element and why it's safe.

## No hard waits

`cy.wait(<number>)` is banned. Wait for the request, or assert the state:

```ts
cy.intercept('POST', '**/api/contacts').as('createContact'); // before the action
contactPage.submit();
cy.wait('@createContact').its('response.statusCode').should('eq', 201);
```

- Register the intercept **before** the action that fires it.
- An alias matches the **next** request; if the page fires the same request twice (an initial
  load and a refresh), wait twice or match more narrowly, or you'll assert on the wrong one.
- `cy.get(sel).should('be.enabled')` before `.type()` when inputs hydrate late.
- Don't use polling plugins (`cy.waitUntil`); a retrying `.should()` does the same job natively.

## Page objects

```ts
// <pageObjectsDir>/login.page.ts
export class LoginPage {
  private readonly emailInput = '[data-cy="login-email-input"]';
  private readonly submitButton = '[data-cy="login-submit-button"]';
  private readonly errorMessage = '[data-cy="login-error-label"]';

  visit(): void {
    cy.visit('/login');
  }

  enterEmail(email: string): void {
    cy.get(this.emailInput).clear().type(email);
  }

  submit(): void {
    cy.get(this.submitButton).click();
  }

  shouldShowError(message: string): void {
    cy.get(this.errorMessage).should('be.visible').and('contain.text', message);
  }
}

export const loginPage = new LoginPage();
```

Actions return `void`; queries return the `Chainable` for the test to assert on
(`invoiceRow(name): Cypress.Chainable<JQuery<HTMLElement>>`). If the project's page objects already
chain with `return this`, match them.

## Helpers: custom commands

```ts
// <helpersDir>/auth.commands.ts
Cypress.Commands.add('login', (role: Role = 'admin') => {
  cy.session(role, () => {
    // Secrets come from cy.env() (Cypress 15.10+): it yields only the keys asked for and logs
    // names, never values. Cypress.env() was removed in Cypress 16.
    cy.env([`${role}username`, `${role}password`]).then((env) => {
      cy.request({
        method: 'POST',
        url: '/api/login',
        body: { username: env[`${role}username`], password: env[`${role}password`] },
        log: false,
      });
    });
  }, { validate: () => cy.request('/api/me').its('status').should('eq', 200) });
});

declare global {
  namespace Cypress {
    interface Chainable {
      login(role?: Role): Chainable<void>;
    }
  }
}
```

- Every command has its `Chainable` declaration, in the same file or the project's global `.d.ts`.
- Commands are registered from the support file (`cypress/support/e2e.ts` imports the commands
  folder).
- A command that is a plain function of its inputs with no Cypress chain can be an exported
  function instead.

## API setup

```ts
beforeEach(() => {
  cy.apiLogin();
  cy.apiCreateProject({ name: projectFactory.build().name }).as('project');
});

afterEach(function () {
  if (this.project) cy.apiDeleteProject((this.project as CreatedEntity).id);
});
```

- Use `function () {}` (not an arrow) for hooks that read aliases through `this`.
- `cy.request` fails on non-2xx by default, which is what you want in setup. In teardown, use
  `failOnStatusCode: false` only together with a log of what leaked.
- `cy.request` shares the browser's cookies, so after logging in as a test user you must
  `cy.clearCookies()` and log in as the setup user again before deleting.

## Tests and hooks

- `describe` / `context` / `it`; `beforeEach` / `afterEach`. Avoid `before` / `after` for state.
- Test isolation (`testIsolation: true`, the default since Cypress 12) clears the page, cookies and
  storage between tests. If the project turned it off, every test must still set up its own state.
- Fixtures: `cy.fixture<ErrorMessages>('error-messages').then((m) => …)` inside a hook, typed.

## Environment values: secrets vs public config

Since Cypress 15.10 there are two channels, and Cypress 16 removed the old `Cypress.env()`:

| Kind | Set with | Read with |
| ---- | -------- | --------- |
| Secrets (passwords, tokens, API keys) | `--env` / `-e`, `CYPRESS_*` variables, `cypress.env.json`, config `env` | `cy.env(['key', …])`, which is async, yields only the requested keys and never logs values |
| Public, non-sensitive config (feature flags, run IDs, grep options) | `--expose` / `-x`, config `expose` | `Cypress.expose('key')`, which is synchronous and readable anywhere in the browser |

Never put a secret in `expose`: it is readable in the browser. When migrating a pre-16 suite,
every `Cypress.env()` call becomes `cy.env()` for secrets or `Cypress.expose()` for public
values.

## Tags (`@cypress/grep`)

```ts
it('should create a project', { tags: ['@smoke'] }, () => { … });
```

- Run a tag: `npx cypress run --expose grepTags=@smoke,grepFilterSpecs=true`. Current
  `@cypress/grep` reads its options through `Cypress.expose()`, so they go in `--expose` (`-x`) or
  the config's `expose` block. On Cypress older than 15.10 it was `--env`; follow the project's
  scripts.
- Exclude one: `grepTags=-@regression`.
- With `grepFilterSpecs=true`, specs are filtered by static analysis that does **not** pass a
  `describe`'s tags down to its `it`s. Put filter tags on each `it`, or the spec silently drops out.
- Mocha still runs `before()` / `after()` of a suite whose tests are all excluded. A suite-level
  hook that does real work must return early when its tests are filtered out.

## Running and reading results

```bash
npx cypress run --spec <path>          # or the project's script, e.g. npm run cy:run -- --spec <path>
npx cypress open                       # interactive, to watch a failure
```

- `--spec` is intersected with `specPattern`. A spec outside the pattern gives "no spec files
  were found"; that's a path problem, not a broken spec. Pass `--config specPattern=…` for that run.
- Failure screenshots: `cypress/screenshots/<spec>/<test> (failed).png` (with
  `screenshotOnRunFailure`, the default). Video only if `video: true`.
- Read the command log in open mode to see each command, its subject and the DOM snapshot at that
  point. If a `cypress open` session is running and the project has the `cypress-tap` skill, use it
  to rerun and inspect without clicking through the GUI.
- `DEBUG=cypress:*` is for suspected Cypress problems only; it's mostly noise for app failures.

## Typecheck

Cypress compiles specs but doesn't fail the run on type errors. Run the project's typecheck
(`automation.typecheckCommand`, usually `npx tsc --noEmit -p cypress/tsconfig.json`).

## Lint

`eslint-plugin-cypress` has `no-unnecessary-waiting` (catches `cy.wait(<number>)`),
`no-assigning-return-values` and `unsafe-to-chain-command`. Fix what it flags in touched lines.
