# Running tests and diagnosing failures

Read this when running a spec after a change, or when a test failed or is flaky. Commands and
artefact locations for each framework are in the framework pack.

## Before running

Don't run straight after writing code. Check first; a compile error is quicker to fix than a test
failure is to read:

1. The spec makes no driver calls directly (all through page objects and helpers).
2. No fixed-time waits anywhere in the new code.
3. The page object exports what the spec imports.
4. The factory and fixtures are imported and typed.
5. `automation.typecheckCommand` passes.

## Running

- Run **one spec** with `automation.runCommand`, replacing `{spec}` with its path. Never run the
  whole suite to validate a change: it's slow and the output is hard to read. Large suites only run
  sensibly split across CI jobs.
- Headless is the gate. An interactive or headed run is for diagnosing, not for calling it done.
- If the runner reports "no spec files found" for a file that exists, check whether the path is
  inside the configured spec pattern. Some runners intersect a `--spec` argument with the configured
  pattern rather than replacing it.

## Reading the output

Read the first failure fully: the error, then the stack, then which hook or test it was in.

| Error looks like                                          | Most likely cause                                         | Look at                                                               |
| --------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------- |
| Timed out waiting for an element                          | Wrong selector, or the page never loaded                  | The selector in the page object vs the live DOM; the navigation step  |
| Same, but in the setup hook                               | Login failed quietly, or navigation timed out             | The login helper; the base URL                                        |
| Element is disabled / not visible / covered               | Interacting too early, or an overlay is in the way        | Wait for the enabled/visible state; find the overlay                  |
| `Cannot read properties of undefined`                     | A factory or fixture returned the wrong shape, or never loaded | Factory interface vs page object parameter types                   |
| A response wait timed out                                 | The request never fired, or the URL pattern doesn't match | The pattern vs the real request URL in the network log                |
| Expected 2xx, got 401                                     | Credentials missing, or the session was invalidated      | The environment's credentials; another job using the same login       |
| Expected 2xx, got 403 in teardown                         | Still logged in as a lower-privilege test user            | Re-authenticate as the setup user before teardown                     |
| Setup hook failed                                         | Login, navigation or data creation broke                  | Read the hook's stack first, not the test body                        |
| Element detached / stale                                  | The element re-rendered between finding it and acting     | Re-query inside the action or retrying assertion; don't hold references |

## Reading the failure screenshot (or trace)

Check in this order:

1. **Is it the right page?** A login screen where you expected the dashboard means the session
   wasn't established: debug login first.
2. **Is the element there but wrong?** Then the assertion is wrong or the data is.
3. **Is the page mid-load?** A spinner or skeleton means the test didn't wait for the right thing.
4. **Is something covering the target?** A dialog, a side panel, a product tour, a cookie banner.
   Stub or dismiss it once in a shared place.
5. **Is the element absent?** Check the selector value against the DOM character by character.

## Beyond the screenshot

When the screenshot and output don't explain it, especially for timing problems, reproduce it
interactively (headed/UI mode, or the framework's trace viewer) and watch for:

- the page re-rendering just before the failure (a race)
- an element appearing then disappearing (an overlay briefly covering the target)
- nothing happening for several seconds (a missing or mismatched response wait)
- a field being typed into and then cleared (a re-render reset the form after typing)
- the test acting on the wrong element or page (navigation is wrong: check the setup hook)

## Flaky tests

| Symptom                                           | Likely cause                                                  | Fix                                                                          |
| ------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Fails first time, passes on retry                 | Assertion ran before the element or data was ready            | Wait for the response or the element's final state before acting             |
| Fails after another test, passes alone            | Ordering dependency                                           | Move the state into this test's setup, through the API                       |
| Element detached from the DOM                     | A list or panel re-rendered mid-action                         | Re-query inside a retrying assertion; don't store element references         |
| Typing goes missing                               | Input not ready (framework still hydrating) or reset by a re-render | Wait for enabled/attached; wait for the request that triggers the re-render |
| A click does nothing and no request fires         | Clicked a wrapper's dead space, or the panel closed first     | Click the element with the role; retry against the expected request, not panel state |
| Counts or rows differ between runs                | Shared environment data changed under the test                | Filter to the test's own uniquely named data                                 |
| Passes locally, fails only in CI                  | Shared login used by parallel jobs, slower env, or different data | Check for session invalidation and data assumptions before touching waits |

**Find the cause before you fix.** Write down what you ruled out. Retries can stay on in CI, but a
test that only passes on retry is still flaky and still needs fixing. When the cause is an app bug,
say so: report it, and leave the test failing (or skipped with the ticket) rather than coding around
it.

Look at the failures across the whole run before fixing one. Several failures with one cause (an
environment flag switched off, a shared record deleted) is one fix, not twenty.

## When a test can't be fixed now

If it's blocked on something a developer must add (a missing test attribute, an API):

1. Log the reason in the test output so the run says why.
2. Put a TODO on the selector or helper saying what's needed.
3. Don't skip it unless asked: a skipped test gives no signal. If you do skip, follow
   refactor.md's skipping rule.

## After a run

- [ ] Every test in the spec passed
- [ ] No warnings about fixed-time waits, no type errors
- [ ] Any failure: screenshot/trace examined and root cause named
- [ ] Any flake: reproduced interactively and the cause written down
- [ ] No unexplained TODOs added
