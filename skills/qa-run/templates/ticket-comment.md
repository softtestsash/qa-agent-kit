<!--
Template for a comment on the ticket a run was about: a fix check (verify mode) or a bug
reproduction (repro mode). Fill it from report.md only. Keep it short: a developer should get the
verdict in 5 seconds and the detail in 30. Delete any section that has nothing in it. Never
@mention anyone. Use the first line that matches the mode and delete the other.

Fix-check verdicts (verify):
  Verified           every fix check was observed passing (UI and API where relevant)
  Partially verified the checks that ran passed, but at least one fix check couldn't be observed
  Not verified       at least one fix check failed and reproduced
  Fix not deployed   the env still shows the original bug, and nothing suggests the fix is there

Reproduction verdicts (repro):
  Reproduced                         happened every time, in at least 2 attempts
  Reproduced intermittently (n of m) happened in some attempts
  Not reproduced                     reported steps followed at least 3 times, never happened
  Blocked                            the steps couldn't be followed
-->

**QA check: <Verified | Partially verified | Not verified | Fix not deployed>** on <ENV>,
<YYYY-MM-DD>

**QA reproduction: <Reproduced | Reproduced intermittently (n of m) | Not reproduced | Blocked>**
on <ENV>, <YYYY-MM-DD>, as <role>

Build: <what was tested, e.g. "app#409 (open; behaviour shows it is deployed on STAGING-1)">.
Expected behaviour: <verify only. Where it came from, e.g. "the PR's, confirmed by <reviewer>; the
ticket's proposal is out of date">.

<!-- verify -->

| Check                  | Result                                |
| ---------------------- | ------------------------------------- |
| <the ticket's repro>   | ✅ / ❌ / ⚠️ not observed: <one line> |
| <each other fix check> | …                                     |
| <regression check>     | …                                     |

<!-- repro -->

**Shortest steps that trigger it:**

1. …

**Actual:** <what happens, with the API status if there is one>. **Expected:** <…>.

**Where it happens:** <roles / data / routes checked, one line each: same bug / no bug>.

**Differs from the ticket:** <one line each>. Leave this out if nothing differs.

<!-- both -->

**Not checked:** <one line each, with the reason>.

**New issues found:** <title> (<severity>, <ticket key or "draft, not filed">). Or "None".

**Left on <ENV>:** <anything the run created and couldn't delete>. Leave this out if nothing was left.

<Full report: <docs link>> or <Full report kept locally in the QA run folder; ask <reviewer>
for it.>

_Check by the qa-tester agent, reviewed by <reviewer>._
