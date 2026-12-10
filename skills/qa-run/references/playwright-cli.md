# Driving the app with playwright-cli

The full command reference ships with the package:
`node_modules/playwright-core/lib/tools/skills/playwright-cli/SKILL.md` (plus `references/`).
This page covers driving a web app for a QA run and collecting evidence. `<kit>` is the kit
folder your instructions give you; facts about this particular app are in `.qa-kit/app-notes.md`
and `.qa-kit/profile.json`.

All commands use a named session: `npx playwright-cli -s=<slug> <command>`. In the examples below,
`PW` stands for that prefix.

## Start / stop

```bash
<kit>/scripts/session.sh STAGING-1 checkout          # admin (the default role)
<kit>/scripts/session.sh STAGING-1 checkout-ro viewer  # second session as another role
<kit>/scripts/session.sh STAGING-1 s4-logout admin --manifest $RUN/manifest.json  # run-owned user from the seed
<kit>/scripts/session.sh STAGING-1 s4-form admin --manifest $RUN/manifest.json --via-form  # real form login
PW close
```

Log out only in a `--manifest` (run-owned) session. Logging out a shared login can revoke the
sessions of everyone using it, CI included (guardrail 4).

Sessions are isolated (cookies, storage), so you can run an admin and a non-admin side by side,
which is useful for permission checks. A headless session closes itself after an hour of
inactivity. If a command says the browser is not open, run `session.sh` again.

## Finding and using elements

```bash
PW snapshot --filename=$RUN/snap.yml   # full accessibility tree with refs (e12, e53, …)
PW find "/add item/i"                  # search the current snapshot; cheaper than reading it all
PW click e53
PW fill e60 "QA-AGENT-202612101000 Discount rule"
PW select e71 "Active"
PW eval "el => el.getAttribute('data-testid')" e53   # read attributes not in the snapshot
```

- Refs change after every page update. Take a fresh snapshot or `find` before clicking.
- Full snapshots of a real app can be large. Save them to a file (`--filename`) and search the file
  with `PW find` or `grep` rather than printing them, or you'll run out of room to think before
  the run is over.
- Prefer the snapshot over screenshots for deciding what to do. Screenshots are for evidence.
- Note the test-selector attribute (the profile's `selectors.attribute`, e.g. `data-testid`) on
  elements you use; `automation-gaps.md` needs them.
- Component libraries (the profile's `selectors.uiLibrary` names the app's) often render
  dropdowns and menus in an overlay outside the element you clicked. Click the control, then
  snapshot again to find the option. Toasts/snackbars disappear after a few seconds, so
  screenshot straight after the action that triggers them.

## Evidence

Use the evidence helper for every check and every anomaly. One command takes the screenshot,
numbers it, records the page URL, lists the API calls that failed and the console errors, and
writes the time-stamped line in `session-log.md` and the entry in `evidence.md` for you:

```bash
<kit>/scripts/evidence.sh <slug> $RUN rule-saved --label S2 --note "rule saved, toast shown"
<kit>/scripts/evidence.sh <slug> $RUN rejected-order --label S3 --note "no rejection reason" --body 276
<kit>/scripts/evidence.sh <slug> $RUN errors-modal --ref e140      # one element
<kit>/scripts/evidence.sh <slug> $RUN rule-list --full-page
```

- First argument is the session name, second the run folder, third a short name for the file.
- `--label` is the scenario, check or attempt it belongs to (S2, C1, attempt 3).
- `--body <n>` saves the response body of request `n` (the number from `PW requests`) into the
  same `network/NN-<slug>.txt`. Repeat it for several requests.
- It prints the number it used and any failed API calls and console errors, so read its output:
  that is your "did anything else go wrong" check for the step.

The raw commands still work when you need them (for example to look before deciding):

```bash
PW requests --filter "/api/"                 # numbered list of API requests since page load
PW response-body 276                         # look at one response in the terminal
PW console error                             # console errors only
```

## Video of a bug

For a bug you can reproduce, record the clean reproduction once you know the steps. A developer
gets more from 20 seconds of video than from six screenshots.

```bash
mkdir -p $RUN/video
PW video-start $RUN/video/01-<slug>.webm
PW video-chapter "1. Open the rule" --duration=800
# … the steps, at normal pace, nothing else …
PW video-stop
```

- Only the reproduction, from a known starting page. Not the whole session.
- Same rule as screenshots: nothing on screen that shows a token or a password.
- Video needs Playwright's ffmpeg. If `video-start` says it's missing, skip the video, say so
  under "Environment & setup issues" and carry on. Don't install anything.

## What not to save

**Don't save `PW request <n>` output.** It prints the full request headers, including the
session `cookie`, which would put a live login token into the run folder. Save the method, URL
and status from `PW requests` together with `PW response-body`. If you really need a request's
headers or body, look at them in the terminal and write only the relevant non-secret lines into
the evidence file, replacing any `cookie`, `authorization` or token value with `[REDACTED]`.
After `PW close`, run `<kit>/scripts/scrub.sh $RUN`. It redacts token-shaped text in the run
folder and deletes playwright-cli's transient logs (see "Secrets on disk").

`PW requests` is noisy. Ignore the third-party hosts the profile lists under
`browser.noiseHosts` (analytics, monitoring, chat widgets) and `browser.stubHosts` (stubbed on
purpose). Filter with `PW requests --filter "<app.apiPathPrefix>"`. `evidence.sh` leaves the
noise out already.

Background noise that earlier runs saw on each environment is listed in
`.qa-kit/known-issues.md`. Check it before reporting a failed call as a finding.

## Secrets on disk

- **Never open a URL that carries a token** (`?token=`, `?code=`, `?access_token=`, an API
  token in a query string). Chrome's console log records the page URL, and playwright-cli saves
  that log under `.playwright-cli/`. The URL also ends up in your command history. If a tool or
  page needs one, stop and report it; don't go looking for one.
- Don't screenshot panels that show access or refresh tokens (auth/debug panels, devtools). The scrub can't read images.
- Finish with `<kit>/scripts/scrub.sh $RUN`. If it exits non-zero, look at the files it names
  and redact by hand.

## Useful app facts

Read `.qa-kit/app-notes.md` for the app's routes, API style and anything else that helps you
find your way. Two things hold for most apps:

- If the session is cookie-based, `PW run-code` fetches made from the page are authenticated, so
  you can check the state behind the UI with a read-only call:

  ```bash
  PW run-code "async page => page.evaluate(() => fetch('<app.apiPathPrefix>things?name=QA-AGENT').then(r => r.json()))"
  ```

  If the app sends a token header instead, reading it to call the API yourself is "using a token
  outside the browser" (guardrail 4, approvable): use the UI and the network log instead.
- Use this for read-only checks. Don't use it to get around the guardrails. Writes through the
  API follow the same "your own data only" rule.
