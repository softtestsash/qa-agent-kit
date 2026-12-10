# Refactoring legacy tests

Read this when refactoring an existing spec or helper. Also read the references for the areas you
touch (page-objects, selectors, test-data, helpers).

## Principle

Fix forward, not all at once. A legacy file breaks several rules; fixing everything in one pass
risks breaking something that passed. Work in layers, check each one, and leave the file strictly
better than you found it.

## Order

Always this order:

1. **Audit**: list every violation against the MUST / WON'T rules.
2. **Decide scope**: which are in scope for this task.
3. **Build the page object** first.
4. **Build the factory** next.
5. **Rewrite the spec** / restructure the helper.
6. **Run it** and confirm it passes (alone, and in a different order if the framework allows).
7. **Leave TODOs** for what's out of scope.

Never start with the spec: without the page object and factory, the rewrite has nothing to call.

## 1. Audit

Classify every driver call, shared variable and hook. Typical findings:

| Pattern you see                                                     | Violation                    |
| ------------------------------------------------------------------- | ---------------------------- |
| Login in a once-per-suite hook                                      | Shared session across tests  |
| A shared helper called from one spec only                           | Single-use helper            |
| Selectors on component-library or styling classes                   | CSS selectors                |
| Fixed-time waits, especially chained after assertions or in loops   | Hard waits                   |
| One helper that sets up, fills a form, saves and asserts            | Mixed responsibility         |
| Real-looking emails and phone numbers as literals                   | Hard-coded data              |
| A home-made random-name generator                                   | Inline data generation       |
| A polling plugin (`waitUntil`) instead of a retrying assertion      | Non-standard waiting         |
| Form interactions inside a helper instead of a page object          | Missing page object          |
| A test that reads a record a previous test created                  | Inter-test dependency        |

## 2. Scope

**Always fix** (in scope for any refactor):

- once-per-suite session setup → per-test
- hard waits
- hard-coded test data
- single-use helpers (inline or delete them)

**Fix when the file is being substantially rewritten:**

- mixed-responsibility helpers (split them)
- missing page objects (create them)
- inline data generators (replace with a factory)

**Flag with a TODO when out of scope:**

- CSS selectors on third-party components with no test attribute
- commented-out legacy code (don't delete it without asking the team)

## 3. Page object

One per page the spec visits. A dialog becomes methods on the page's class, or its own class if it
is complex. Layout and rules: page-objects.md.

## 4. Factory

Replace every literal and inline generator with a factory and overrides. Rules: test-data.md.

## 5. Rewrite the spec

With those in place, the spec gets thin. What changes from a typical legacy spec:

- once-per-suite hooks → per-test hooks
- one combined test ("validation and happy path") → one test per behaviour
- driver calls → page object calls
- literals → factory / fixture data
- fixed waits → response waits or retrying assertions

### Restructuring a mixed-responsibility helper

A legacy `login()` that authenticates, visits the dashboard, waits on a table class and hides a
side panel is four helpers wearing one name. Split along responsibility:

- `login()` authenticates (through the API if possible), fails fast on a bad status, and
  confirms the session works. Nothing else.
- Navigation goes in the spec's hook or a page object's `visit()`.
- "Wait for the dashboard" becomes a retrying assertion on a meaningful element, in the page
  object.
- UI clean-up (dismissing a tour, closing a side panel) becomes its own helper if several specs
  need it, or a stub at the network/storage level so it never appears.

## Replacing a hard wait

Every hard wait was compensating for something. Find out what before replacing it:

1. Read any comment or commit message near it ("sometimes didn't type correctly").
2. Work out what the page was waiting for: a request, a re-render, an animation, an overlay
   closing.
3. Wait for **that**: the response, the element's final state, the overlay being gone.

If the root cause is a real race in the app (an element detaches and re-renders after a request),
the test-side fix is a retrying action against the state that proves readiness (for example
re-clicking "Next" until the stepper says step 2 is active), not a longer timeout. If you can't
find a root cause, leave the wait with a TODO that says what you ruled out. A documented wait is
better than a guessed fix.

## TODOs for what's out of scope

Say why the violation exists and what the fix needs. Vague TODOs get ignored.

```ts
// TODO: legacy CSS selector – the date picker has no test attribute; ask for one on <component>
// TODO: legacy hard wait – compensates for the autocomplete request; replace with a wait on GET /search
```

## Self-provisioning test data

A refactored test owns its data. It creates what it needs in its setup hook (through the API, or
the UI where there's no API) and deletes it in teardown. It never assumes a record with a
particular name exists ("Test Project", "Customer A"). Legacy suites are full of these: the
record was created by an upstream test that may have been deleted since.

When something genuinely can't be self-provisioned, treat it as an environment prerequisite and
record it (api-setup.md, last section). Try the API before deciding it can't be created.

## Skipping a test

Skipping is acceptable only when the blocker is outside the test (a missing API to seed with, an
environment prerequisite, an open app bug). A test that fails because of a test bug gets fixed.

When you skip:

1. **Give the reason inline**: what blocks it and what must happen to re-enable it. "Flaky" is not
   a reason.
2. **Register it** in the project's skipped-tests list if it has one (suggest creating one if not),
   and keep both in sync.
3. If the blocker is an environment prerequisite, record it in the environment requirements list.
4. If the blocker is an app bug, put the ticket reference in the reason.
5. **Never leave `.only`.**

## Checklist before calling a refactor done

- [ ] Session/state setup is per-test
- [ ] No fixed-time waits in the refactored files
- [ ] No hard-coded data: factories and fixtures only
- [ ] No driver calls in specs: page objects only
- [ ] Single-use helpers inlined or deleted
- [ ] Mixed helpers split
- [ ] TODOs for anything out of scope, each saying why and what's needed
- [ ] Passes alone, and in a different order
- [ ] Self-provisions its data
- [ ] Environment prerequisites recorded
- [ ] Every skip has an inline reason (and a register entry if the project keeps one)
- [ ] No stray `.only`
