# Test heuristics for the QA agent

How to test well once you're in the browser. The brief says what to test; this page is about
how to look. Use it in every mode. Nothing here overrides the guardrails.

## Things to check on every action (all modes)

These cost nothing and catch the bugs a scripted step misses. `<kit>/scripts/evidence.sh`
reports the first two for you each time you capture evidence.

- **Failed API calls.** Any API call (path containing the profile's `app.apiPathPrefix`) that
  returned 4xx or 5xx while you did the step, even if the page looked fine. Check
  `.qa-kit/known-issues.md` before calling it a finding.
- **Console errors.** New errors that appeared with your action.
- **UI and API agree.** The toast says "Saved": did the request return 2xx, and does a fresh GET
  (or a page reload) show the new value? A list says "1-10 of 116": does the API total say 116?
- **The change survives a reload.** Reload the page and look again. Unsaved state that looks
  saved is a common bug.
- **Nothing else changed.** After a write, glance at the neighbours: the other rows in the table,
  the other fields in the form, the entity's parent.

Report these under the scenario's "Also seen" line or as findings. A scenario whose expected
result was met still passes; the extra problem is a separate bug draft.

## Exploring an area (explore mode, and spare time in other modes)

Work through the ones that fit the charter. Note in the session log which you used, so the
report's Coverage section writes itself.

- **Create, read, update, delete.** Do the full life cycle of the thing under test with your own
  tagged entity. Can you delete it? What happens to things that pointed at it?
- **Boundaries and odd input.** Empty, one character, the maximum length, one over it, leading
  and trailing spaces, accents and non-Latin text, emoji, a very long word with no spaces,
  numbers where text is expected, dates at month and year ends, duplicate names. This is
  validation testing, not attack payloads (guardrail 6).
- **Order and interruption.** Do the steps in a different order. Go back mid-wizard. Reload in
  the middle. Double-click Save. Open the same entity in two tabs, change it in both.
- **States and transitions.** List the states the entity can be in (for example draft, active,
  paused, ended; `.qa-kit/app-notes.md` may list the app's real ones) and try each allowed move, then a move that shouldn't be allowed.
- **Roles.** The same page as a different role (a second `session.sh` session). What can they
  see, what can they change, and does the API refuse what the UI hides? Open the admin's URL
  directly as the lower role.
- **Lists.** Sort, filter, search, page, change the page size. Does the count match? Does a
  filter survive a reload or going back? What does an empty result look like?
- **Follow the data.** After a change, look at every place the data shows up: the list, the
  detail page, exports, reports, the audit log.
- **Slow and failing.** What does the page show while a request is in flight, and when one
  fails? (Observe the ones that happen; don't inject failures on a shared environment.)
- **Wording and consistency.** Labels, error messages and help text: are they right, and are they
  the same as elsewhere in the app?
- **Small screen.** Resize to 390 wide if the charter cares about layout.

## What "expected" means when the brief doesn't say

Don't invent an expected result. If a behaviour looks wrong but nothing states what's right:

- Compare with the same feature elsewhere in the app, the help text on the page, and the app
  source at the profile's `app.sourceRepo` if it's set and checked out.
- Record it as a finding with what you compared it against, and put the question under "Things
  to investigate" for a human. It's a bug draft only when it contradicts something written
  (the ticket, the plan, on-page text) or is plainly broken (5xx, data loss, a crash).

## The app's specifics

Everything this page can't know about the app is in the project:

- **Roles:** the profile's `auth.roles` lists the shared logins `session.sh` takes. Not every
  environment has every user: `<kit>/scripts/doctor.sh <ENV> <role> --login` tells you before you
  rely on one. `.qa-kit/app-notes.md` says what each role is for.
- **How data moves:** `.qa-kit/app-notes.md` describes the app's main flows and anything that
  happens asynchronously (imports, processing, exports, scheduled jobs). If data created before a
  rule or setting existed isn't affected by it, the notes say so; re-run the seed's `import` for
  fresh data rather than guessing.
- **Shared environments.** Other people's data is everywhere and changes under you. A count
  that moved between two looks may be someone else's work, not a bug: check against an entity
  you own.
- **Slow background work.** Exports, reprocessing and some reports often finish asynchronously.
  Wait on the thing itself (the row's status, the request), not on a fixed number of seconds, and
  give up after about two minutes with a "Needs investigation (env/data)" rather than a Fail.

## How much is enough

- **Execute / verify:** do what the brief says, plus the every-action checks above. Don't expand
  the scope; park extra ideas under "Not tested" or "Things to investigate".
- **Repro:** follow the reported steps exactly first. Only then vary one thing at a time.
- **Explore:** stop when the time box ends, even mid-thread. Unfinished leads go in the report.
