# Spec standards

Read this when creating or editing a spec file (`automation.specGlob`). Syntax is in the framework
pack.

## Files

```
<spec folder>/<feature>/<scenario>.<cy|spec>.ts

auth/login
auth/password-reset
billing/create-invoice
settings/user-profile
```

One file per feature scenario. Don't pile a whole feature into one large file.

## Structure

```text
describe('Login')
  describe('Happy path')
    per-test hook: build user (factory), create it (API), visit the login page
    it('should redirect to the dashboard on successful login')
  describe('Validation')
    per-test hook: visit the login page
    it('should show an error for an invalid email format')
    it('should show an error for wrong credentials')
```

- **Outer describe = feature** (`'Login'`, `'Invoices'`).
- **Inner describe = scenario group** (`'Happy path'`, `'Validation'`, `'Error states'`,
  `'Permissions'`).
- **No driver calls at describe level.** Everything runs inside hooks or tests.
- **Titles start with "should"** and describe an observable outcome.
- **One behaviour per test.**

## Test independence: the most important rule

Order-dependent suites are where most flakiness comes from. A failure in test 12 that breaks test
23 is the symptom; the cause is always one of these:

1. **Shared mutable variables.** Test A sets `createdId`; test B reads it. If A fails or B runs
   alone, B breaks. Fix: B creates its own entity.
2. **Session bleed.** A test assumes it's still logged in from the previous one. Fix: every test
   that needs a session gets one in its per-test hook (cached sessions are fine; implicit
   leftovers aren't).
3. **Data consumed across tests.** Test 2 edits the record test 1 created. Fix: test 2 creates
   its own through the API.
4. **Navigation bleed.** A test assumes the previous test left it on some page. Fix: each test (or
   its hook) navigates to where it starts.

**The diagnostic question:** "If this test ran first, alone, in a fresh browser against an
environment that doesn't contain the other tests' data, would it pass?" If not, it breaks the rule.

## Hooks

- Use **per-test** hooks (`beforeEach`), not once-per-suite hooks (`before`/`beforeAll`), for
  anything a test depends on. A once-per-suite hook creates exactly the shared state this rule is
  about. The narrow exception is expensive, read-only setup that no test changes; document it.
- Order in a setup hook: clear or isolate browser state (if the framework doesn't already), create
  data through the API, then navigate to the shared starting point.
- Teardown deletes what setup created, in reverse order (see api-setup.md).
- Once-per-suite hooks run even when tag filtering excludes every test in the suite in some
  runners. If one does real work (seeding, cleanup), make it check whether its tests will run.

## Tags

Use the project's tags (`automation.tags` in the profile). Common ones:

- `@smoke`: the post-deploy subset. One main-path test per important feature, as one role. Add a
  test to smoke only if it's the main path for a feature smoke doesn't already cover.
- `@regression` (or similar): expensive tests kept out of every-push runs and run nightly. Not a
  general "slow" escape hatch.
- a tag for tests that depend on an external third-party service, so an outage on their side
  can't fail a deploy check. Never combine it with `@smoke`.

Put tags on the individual test when the runner filters specs statically; some filters don't pass a
describe's tags down to its tests, and the spec silently drops out of the tagged run. The framework
pack says how each runner behaves.

## Network assertions

When a test triggers an API call, assert the response as well as the UI. A "Saved" toast can sit
on top of a 400. Set up the wait **before** the action that fires the request.

## Never in a spec

- raw driver calls (selectors, clicks, typing): use page objects
- fixed-time waits
- XPath
- literal test data
- variables shared between tests
- relying on where a previous test navigated

## Skipping

Skip only when the blocker is outside the test (missing environment prerequisite, an open app
bug). A test that fails because the test is wrong gets fixed. Every skip has an inline reason that
says what must happen to re-enable it (refactor.md has the full rule). Never commit `.only`.

## Legacy specs with ordering dependencies

1. Identify the state the test relies on from an earlier test.
2. Move that setup into its own per-test hook, using an API helper.
3. Fix the tests you're touching; not the whole file unless asked.

Leave `// TODO: legacy – ordering dependency, relies on "<test title>"` where you can't fix it in
scope.
