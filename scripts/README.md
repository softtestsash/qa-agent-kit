# Kit scripts

You rarely run these yourself: the `qa-run` skill and the `qa-tester` agent do. All of them act
on the project in the current directory (the folder holding `.qa-kit/profile.json`, or below it)
and read everything product-specific from that profile.

| Script            | Does                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| `doctor.sh`       | Preflight: profile, tools, logins, environment. `doctor.sh [ENV] [role…] [--login]`                    |
| `runs.sh`         | Lists runs in `qa-runs/` and any seeded data left behind. `runs.sh [--leftovers] [--json]`             |
| `session.sh`      | Opens a logged-in playwright-cli session for an environment and role                                   |
| `login.js`        | Logs in (form / api / custom adapter) without the password on a command line; refuses forbidden envs   |
| `evidence.sh`     | One numbered screenshot + page URL + failed API calls + console errors + log entry                     |
| `seed.sh`         | Runs the project's seed adapter (create / import / teardown) with the kit's safety checks              |
| `scrub.sh`        | Redacts token-shaped text from a run folder and clears playwright-cli's transient logs                 |
| `lib/profile.js`  | Loads and checks the profile. `node lib/profile.js --validate` prints `ok` or the problems             |

Safety properties every change must keep:

- Environments in `environments.forbiddenGroups` are refused by `lib/profile.js`, with no flag to
  override it.
- Credentials are read inside Node and never printed, logged or passed on a command line.
- Request headers are never saved as evidence (they carry the session cookie).
- Run output stays in `qa-runs/` and saved sessions in `.qa-kit/.auth/`; `doctor.sh` fails if
  either isn't gitignored.
