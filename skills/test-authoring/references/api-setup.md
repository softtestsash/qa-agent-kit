# Creating prerequisites through the API

Read this when a test needs an entity to exist before it starts, or when you write or use API
setup and teardown helpers.

## The convention

If a test needs an entity (a user, a project, an invoice), **create it through the API in the
per-test setup hook and delete it in the teardown hook.** Don't assume it already exists on the
environment. Hard-coded IDs and "DO NOT TOUCH" records cause flaky tests when shared environment
data drifts, gets reseeded or is deleted by someone else.

## Find the project's API helpers first

Before writing a new request, list what exists:

1. Open `automation.apiHelpers` from the profile (and the rest of `automation.helpersDir`).
2. List the create/delete pairs, their input types and what they return.
3. Reuse them. Write a new one only for an entity no helper covers, following the same naming
   (`apiCreate<Entity>` / `apiDelete<Entity>`, or the project's equivalent) and the same return
   shape.

If the project has no API helpers yet, the first one you write sets the pattern: keep it small
and typed.

## Return shape

Every create helper returns the same small shape, so teardown and chaining look the same
everywhere:

```ts
interface CreatedEntity {
  id: number | string;   // what the app uses in URLs
  ref?: string;          // the API's canonical reference, if it has one (e.g. a resource path)
}
```

Use whatever the API needs for follow-up calls (some APIs want a resource path or IRI rather than
a bare ID, and reject the wrong one with a validation error, not a 404).

## Setup and teardown pattern

- Log in **through the API** for setup (no page visit, no UI flakiness), with a login that has
  permission to create the entities.
- Chain creates in dependency order (parent first).
- Save each created entity where teardown can find it (an alias, a fixture value, a local array).
- Tear down in **reverse order** (LIFO), each delete guarded so a setup that failed halfway
  doesn't make teardown throw on `undefined`. If a teardown dies partway, the most dependent
  things are already gone.
- If the test switched to a lower-privilege user, **re-authenticate as the setup user before
  teardown**, or the deletes return 403.
- Decide what a failed delete means. On a shared environment a leaked row is a problem for the
  next run; on a disposable one it may not matter. Don't silently swallow it: log what leaked.

## Discovering what the API really wants

An API often rejects payloads the UI never sends. When you write a create helper:

- Copy the payload the UI sends (network tab) rather than reading field names off the form.
- Defaults that only worked after trial and error (an enum's case, a field that must be explicit
  because null causes a 500, a field the API accepts on update but not on create) go in a comment
  on the helper. They are the most valuable lines in the file.
- **Reference data IDs differ per environment.** Resolve lookup values (types, countries,
  currencies) by name at runtime, not by numeric ID.
- Verify the helper: create, then GET it back, then delete, before building tests on it.

## Test users and roles

- Create a user per test (or per suite with a unique name) through the API when the role is what
  you're testing. Shared role logins collide when tests run in parallel.
- Newly created users are often not usable straight away (activation, forced password change,
  expired-password state). Put that dance in one helper (`activateAndLoginAs(user)`) and document
  what it does and does not do (for example: authenticates but visits nothing).
- **Assert the role** in the test when the test's assertions would also pass for an admin;
  otherwise switching login can silently weaken the test.
- Check before declaring a user type "can't be created by API". Try it; teams carry stale beliefs
  about this for months.

## When something genuinely can't be self-provisioned

Some prerequisites can't come from the API: a login that only an operator can create, an
environment feature flag, data only a long background job produces. Treat it as an **environment
prerequisite**:

1. Prefer discovering it at runtime (look it up by type or name) over a fixed ID.
2. Record it in the project's list of environment requirements (create one at the repo root if
   there isn't one): what's needed, which tests need it, how to provide it. When you make a
   formerly-required record self-provisioned, move it to a "no longer required" section.
3. If it's missing on the target environment, skip the affected test with a reason that points
   at that list (see refactor.md, "Skipping a test").

## Network assertions in API-driven tests

The create/delete helpers check their own status codes. The test still asserts the behaviour it's
about, through the UI and the response the UI triggered.
