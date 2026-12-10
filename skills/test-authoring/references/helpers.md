# Shared helpers

Read this when creating or editing anything in `automation.helpersDir`: Cypress custom commands,
Playwright fixtures, or shared helper functions. Syntax is in the framework pack.

Helpers are the workflow layer: above page objects, below specs. They are **not** a place to park
single-use logic, and **not** a do-everything function that sets up, navigates and asserts.

## Anti-pattern 1: the single-use helper

A helper that only one spec or one describe block calls doesn't belong in the shared folder. Put
it in that spec's per-test setup hook, or as a local function in the spec file.

**Rule: if you can't name two different spec files that call it, it isn't a shared helper.**

When you're writing the first caller of something that's obviously going to be shared (logging
in as a given role, creating a standard entity through the API), it's fine to make it shared as
long as you also point at the second caller, or make the second one call it in the same change.

## Anti-pattern 2: the mixed-responsibility helper

A helper that sets up AND navigates AND asserts fails in a way you can't read: which part broke?
Split it.

```text
✗ setupAndVerifyDashboard(user)   logs in, visits, asserts the banner
✓ login(user)                     authenticates, confirms the session works, returns
  dashboardPage.visit()           navigation, in the spec's hook
  dashboardPage.shouldShowBanner() assertion, in the test
```

A helper may check that **its own job** succeeded (login confirms it's no longer on the login
page; an API create checks the status code). That's a precondition check, not a test assertion.

## When to make a helper

Make one when:

- the sequence appears in two or more spec files
- it's setup or teardown reused across suites (log in, create an entity through the API, delete it)
- it crosses several pages

Don't when:

- only one spec or describe block calls it
- it wraps a single page object method (call the page object)
- it mixes setup, navigation and assertions

## Organisation and naming

- One file per area: `auth`, `navigation`, `api` (often split further per entity once it grows).
- Names are verbs that say exactly what happens: `login(credentials)`, `logout()`,
  `createUser(data)`, `deleteUser(id)`, `navigateToSettings()`.
- Never vague names: `setup()`, `prepare()`, `helper()`, `doLogin()`.
- Every helper is typed: Cypress commands need a declaration on `Cypress.Chainable`; Playwright
  fixtures need their type in `test.extend<…>()`.

## Making login robust

Login is the most shared helper, so its failure modes hit every spec:

- **Fail fast.** If the login request returns 4xx/5xx, fail there with that status, not three
  steps later with "element not found".
- **Don't swallow a failed re-authentication.** A helper that "logs in again if the session
  expired" must check the second attempt succeeded. Silently continuing produces 401s/403s in
  teardown that look like permission bugs.
- **Shared accounts collide.** When parallel CI jobs share one login and the app allows one
  session per account, a job can be logged out mid-test. Symptoms: random bounces to the login
  page, 401 on "current user" calls. The real fix is one account per worker; a test-side retry
  only hides it. Note it in the run's findings.
- **Cache the session** where the framework supports it (Cypress `cy.session`, Playwright
  `storageState` from a setup project), keyed by role.

## Checklist for a new helper

- [ ] Called from at least two spec files? If not, keep it local.
- [ ] Does exactly one thing?
- [ ] Typed (declaration or fixture type)?
- [ ] No fixed-time waits?
- [ ] No hard-coded test data?
