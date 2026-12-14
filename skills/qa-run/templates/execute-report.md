# Test execution: <title>

|                    |                                                                    |
| ------------------ | ------------------------------------------------------------------ |
| Run tag            | <prefix>-<YYYYMMDDHHmm>-<uuid>                                            |
| Environment / build | <ENV> · <app version if visible>                                    |
| Source             | <brief path + upstream plan/ticket>                                |
| Started / finished | <HH:MM> / <HH:MM> (UTC)                                            |
| Requested by       | <from the brief>                                                   |
| Previous run       | <re-runs only: the earlier run folder>                             |
| Roles used         | <admin, …>                                                         |
| Tester             | qa-tester agent (playwright-cli <version>), reviewed by: _pending_ |

## Verdict rules

- **Pass:** every expected result was observed directly (UI and, where the scenario implies one,
  the API response).
- **Fail:** the feature did something different from the expected result, and it reproduced.
- **Needs investigation:** the run can't fairly blame the feature:
  - **env/data:** missing seed data, unrelated 5xx, session bounce, env down
  - **blocked:** the step needs something you can't or mustn't do (missing credential, guardrail,
    a dev action such as lowering a limit, a flag change)
  - **flaky:** failed, then passed on a retry (or the reverse); record both attempts
- Scenarios that couldn't run because an earlier one failed: **Needs investigation (blocked by Sn)**.
- Scenarios whose expected result is marked `(assumed: Qn)`: **Needs investigation (open question Qn)**, with what you saw and whether it matched the assumption.

## Summary

| Pass | Fail | Needs investigation | Total |
| ---- | ---- | ------------------- | ----- |
| n    | n    | n                   | n     |

<2–3 sentences: overall state and the most important failure.>

## Results

Evidence is a markdown link to the file, so a reviewer can click it. Re-runs add a "Last run"
column with the earlier verdict.

| ID  | Scenario | Priority | Verdict                                                          | Reason (if not Pass) | Evidence                   |
| --- | -------- | -------- | ---------------------------------------------------------------- | -------------------- | -------------------------- |
| S1  | <title>  | P0       | Pass / Fail / Needs investigation (env/data \| blocked \| flaky \| open question Qn) | <one line>           | [01](screenshots/01-….png) |

## Details

### S1: <title>: <verdict>

- **Expected:** …
- **Actual:** …
- **Steps taken:** (only if they differed from the brief)
- **Evidence:** [01](screenshots/01-….png), [network/01](network/01-….txt): `<METHOD> <path>` →
  `<status>`; key response fields: …
- **Also seen:** failed API calls or console errors during this scenario that aren't part of the
  expected result (or "none")
- **Bug draft:** `bugs/01-….md` (Fail only)

## Bugs to log

| #   | Title | Severity | Scenario | Draft |
| --- | ----- | -------- | -------- | ----- |

## Not tested

| Scenario / area | Reason |
| --------------- | ------ |

## Environment & setup issues

<Anything that slowed or skewed the run and isn't a product bug: session bounces, slow seed, known
background noise. List each approved exception used.>

## Data created / cleaned up

| Entity | Name | ID | Deleted? |
| ------ | ---- | ------ | -------- |

## Automation coverage

See `automation-gaps.md`.
