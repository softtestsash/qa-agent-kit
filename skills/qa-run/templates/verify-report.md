# Fix check: <ticket key> <title>

|                    |                                                                    |
| ------------------ | ------------------------------------------------------------------ |
| Verdict            | Verified \| Partially verified \| Not verified \| Fix not deployed |
| Run tag            | <prefix>-<YYYYMMDDHHmm>-<uuid>                                            |
| Environment / build | <ENV> · <app version if visible; PR / deploy the brief names>       |
| Source             | <brief path + ticket / PR>                                         |
| Started / finished | <HH:MM> / <HH:MM> (UTC)                                            |
| Roles used         | <admin, …>                                                         |
| Requested by       | <from the brief>                                                   |
| Tester             | qa-tester agent (playwright-cli <version>), reviewed by: _pending_ |

## Verdict rules

- **Verified:** every check was observed passing (UI and, where relevant, the API response).
- **Partially verified:** the checks that ran passed, but at least one fix check couldn't be
  observed (blocked, missing data, env problem). Say which.
- **Not verified:** at least one check failed, and it reproduced on a second attempt.
- **Fix not deployed:** the environment still shows the original bug and nothing suggests the fix
  is there (build, PR state, behaviour).

Each check gets the same result words as a scenario: Pass / Fail / Needs investigation
(env/data | blocked | flaky).

## Summary

| Pass | Fail | Needs investigation | Total |
| ---- | ---- | ------------------- | ----- |
| n    | n    | n                   | n     |

<2–3 sentences: is it fixed, how sure are you, and what would change your mind.>

## Checks

| ID  | Kind                                    | Check   | Result | Reason (if not Pass) | Evidence                   |
| --- | --------------------------------------- | ------- | ------ | -------------------- | -------------------------- |
| C1  | Original repro / Fix check / Regression | <title> | Pass   | <one line>           | [01](screenshots/01-….png) |

## Details

### C1: <title>: <result>

- **Expected now:** … (source: ticket / PR / decision by <who>)
- **Actual:** …
- **Steps taken:** (only if they differed from the brief)
- **Evidence:** [01](screenshots/01-….png), [network/01](network/01-….txt): `<METHOD> <path>` →
  `<status>`; key response fields: …

## New issues found

Problems that aren't the ticket's bug. Drafts are in `bugs/`. Nothing has been filed.

| #   | Title | Severity | Seen in | Draft |
| --- | ----- | -------- | ------- | ----- |

## Not checked

| Check / area | Reason |
| ------------ | ------ |

## Environment & setup issues

<Anything that slowed or skewed the run and isn't a product bug. List each approved exception used.>

## Data created / cleaned up

| Entity | Name | ID | Deleted? |
| ------ | ---- | ------ | -------- |

## Automation coverage

See `automation-gaps.md`: would an automated test have caught the original bug, and is there one now?
