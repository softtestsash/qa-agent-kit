# Page objects

Read this when creating or editing anything in `automation.pageObjectsDir`. The class shape in
each framework is in the framework pack; this page is the contract.

## Purpose

A page object is a class that holds:

- every selector for one page or component, defined once
- every interaction a user can perform there
- the assertions about that page, as `should…` / `expect…` methods

Spec files don't touch the driver. They call page objects and helpers. That's what lets a
selector change in one place instead of forty.

## Files

```
<pageObjectsDir>/<page-name>.page.ts

login.page.ts
dashboard.page.ts
invoice-list.page.ts
create-user-dialog.page.ts   ← a dialog complex enough for its own class
```

One file per page or major area. Group by feature folder once there are more than a handful.

## Class layout

Keep the same order in every class, so anyone can find things:

1. **Selectors**: `private readonly` fields (Cypress: strings; Playwright: `Locator`s built in the
   constructor from `page`).
2. **Navigation**: `visit()` / `goto()`, and menu navigation.
3. **Actions**: one user action per method: `enterEmail`, `submit`, `selectRole`.
4. **Assertions**: prefixed `should…` (Cypress) or `expect…` (Playwright), e.g.
   `shouldShowError(message)`.

Export the class and, in Cypress, a singleton instance (`export const loginPage = new LoginPage()`).
In Playwright a page object needs a `page`, so construct it per test (a fixture is the clean way;
see the Playwright pack).

## Method rules

| Rule                            | Detail                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **One action per method**       | `enterEmail()` enters the email. It doesn't submit or assert.                                            |
| **Return style**                | Actions return `void` (`Promise<void>` in Playwright). Queries return a `Locator` (Playwright) or `Chainable` (Cypress) for the test to assert on, e.g. `invoiceRow(name)`. An action that lands on a different page may return that page's object (`login()` → `DashboardPage`); allowed, not required. No fluent `return this`. If the project's existing page objects do something else, match them. |
| **Assertions live here**        | `should…` / `expect…` methods belong in the page object, not inline in specs.                           |
| **No data generation**          | Page objects never call Faker or import factories. Data comes in as parameters.                         |
| **No test logic**               | No `describe`, `it`/`test` or hooks in a page object.                                                    |
| **Wait inside the action**      | If clicking Save fires a request the next step depends on, the action waits for that response before returning. The spec shouldn't have to know. |

## Assertions that can't lie

- A **negative** assertion ("the Reports menu is absent") passes on a half-rendered page. Gate it
  on something that proves the page finished loading for the right user first (a role badge, a
  heading, the list's response), then assert absence.
- Assert **toasts and snackbars** straight after the action that triggers them; they disappear.
  Better still, assert the response or the resulting row, which doesn't time out (a toast can
  report success for a request that failed).
- A method named for a check must check it. If `shouldShowSavedRow(name)` only checks that *a*
  row exists, rename it or make it check the name.

## Shared base class

Global chrome (header, user menu, role badge, toasts, a side panel that may cover content) belongs
in a `BasePage` the others extend, so "dismiss the side panel" or "assert the role badge" exists
once.

## Page object or helper?

| Page object                         | Helper (custom command / fixture / function)                |
| ----------------------------------- | ----------------------------------------------------------- |
| One page or component               | A flow across several pages, used by several specs           |
| Raw element actions and assertions  | A sequence of page object calls                              |
| Anything specific to one screen     | Setup and teardown: log in, seed data through the API        |

If two or more page object calls in sequence appear in more than one spec, that sequence is a
helper. See helpers.md.

## Legacy code

When you touch a legacy spec with inline driver calls:

1. Move the selectors and actions you're working on into the right page object (create it if
   needed).
2. Make the spec call the page object.
3. Don't refactor the whole file unless asked.

Leave `// TODO: legacy – extract to page object` on lines you can't fix in scope.
