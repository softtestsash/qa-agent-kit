# Exploratory session: <charter title>

|                   |                                                                          |
| ----------------- | ------------------------------------------------------------------------ |
| Run tag           | <prefix>-<YYYYMMDDHHmm>-<uuid>                                                  |
| Environment / build | <ENV> · <app version if visible (footer, /api/version, response headers)> |
| Charter source    | <brief path + upstream ticket/page>                                      |
| Time box / actual | <45 min> / <actual, split ~% setup · testing · investigating bugs>       |
| Roles used        | <admin, …>                                                               |
| Requested by      | <from the brief>                                                         |
| Tester            | qa-tester agent (playwright-cli <version>)                               |

## Summary

<3–5 sentences: what you explored, the most important thing you learned, and your overall
confidence in the area (High / Medium / Low, with one line on why).>

## Findings

Observations that answer the charter's mission, good or bad. Each with evidence.

| #   | Finding                      | Evidence                                                   | Severity                   |
| --- | ---------------------------- | ---------------------------------------------------------- | -------------------------- |
| F1  | <what you observed, factual> | [03](screenshots/03-….png), [network/03](network/03-….txt) | Info / Low / Medium / High |

## Bugs to log

Drafts are in `bugs/`. Nothing has been filed.

| #   | Title         | Severity                               | Repro                       | Draft                   |
| --- | ------------- | -------------------------------------- | --------------------------- | ----------------------- |
| B1  | <short title> | <Blocker/Critical/Major/Minor/Trivial> | Always / Intermittent (n/m) | [bugs/01](bugs/01-….md) |

## Things to investigate

Leads you couldn't finish, questions for devs/product, ambiguous behaviour that might be by design.

- [ ] <question or lead>: <why it matters> (<who could answer: dev / product / QA>)

## Coverage

**Explored:**

- <area / heuristic>: <what you did>

**Not explored (and why):**

- <area>: <time / blocked by guardrail X / missing data>

## Environment & setup issues

<Anything that slowed or skewed the session and isn't a product bug: session bounces, slow seed,
background console noise, missing data.>

## Data created / cleaned up

| Entity | Name | ID | Deleted? |
| ------ | ---- | ------ | -------- |

## Session notes

See `session-log.md` for the time-stamped log and `evidence.md` for the screenshots in order.

## Automation coverage

See `automation-gaps.md`.
