# Bug reproduction: <ticket key or short title>

|                   |                                                                               |
| ----------------- | ----------------------------------------------------------------------------- |
| Verdict           | Reproduced \| Reproduced intermittently (n of m) \| Not reproduced \| Blocked |
| Run tag           | <prefix>-<YYYYMMDDHHmm>-<uuid>                                                       |
| Environment / build | <ENV> · <app version if visible>                                               |
| Source            | <brief path + ticket / report>                                                |
| Time box / actual | <20 min> / <actual>                                                           |
| Roles used        | <admin, …>                                                                    |
| Requested by      | <from the brief>                                                              |
| Tester            | qa-tester agent (playwright-cli <version>), reviewed by: _pending_            |

## Verdict rules

- **Reproduced:** the reported result happened, every time, in at least 2 attempts.
- **Reproduced intermittently:** it happened in some attempts. Give n of m (m ≥ 5) and anything
  that seems to make it more or less likely.
- **Not reproduced:** the reported steps were followed as written, at least 3 times, and the
  reported result never happened. Say what happened instead, and what differs between this run
  and the report (environment, role, data, build).
- **Blocked:** the steps couldn't be followed (missing data or login, guardrail, env down).

"Not reproduced" is not "fixed" and not "invalid". Don't say either.

## Summary

| Attempts | Bug seen | Bug not seen |
| -------- | -------- | ------------ |
| n        | n        | n            |

<2–3 sentences: does it happen, under what conditions, and how bad is it for a user.>

## Shortest steps that trigger it

Leave this section out if the bug was not reproduced.

1. Log in as <role>
2. …

- **Expected:** …
- **Actual:** …
- **Evidence:** [01](screenshots/01-….png), [network/01](network/01-….txt): `<METHOD> <path>` →
  `<status>`; key response fields: …; video: [video/01-repro.webm](video/01-repro.webm) (if recorded)

## Attempts

| #   | What was varied (role, data, order, timing) | Bug seen? | Evidence                   |
| --- | ------------------------------------------- | --------- | -------------------------- |
| 1   | As reported                                 | Yes / No  | [01](screenshots/01-….png) |

## Scope

What you learned about where the bug does and doesn't happen. Only what you observed.

| Condition                   | Result                          |
| --------------------------- | ------------------------------- |
| <other role / data / route> | Same bug / No bug / Not checked |

## Differences from the report

<Anything in the ticket that didn't match what you saw: steps that needed changing, a different
error text, a different severity than the ticket suggests.>

## Suspected cause (hypothesis)

<Only if the API response or the app source points at one. Label it as a hypothesis. Leave out if
you have nothing concrete.>

## Other issues found

| #   | Title | Severity | Draft |
| --- | ----- | -------- | ----- |

## Environment & setup issues

<Anything that slowed or skewed the run and isn't a product bug.>

## Data created / cleaned up

| Entity | Name | ID | Deleted? |
| ------ | ---- | ------ | -------- |

## Automation coverage

See `automation-gaps.md`.
