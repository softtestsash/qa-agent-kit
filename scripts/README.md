# Kit scripts

You rarely run these yourself: the `qa-run` skill and the `qa-tester` agent do. All of them act
on the project in the current directory (the folder holding `.qa-kit/profile.json`, or below it)
and read everything product-specific from that profile.

| Script            | Does                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| `host-check.js` | Read-only host hints and installed CLI inventory as JSON; does not authenticate or certify review capability |
| `doctor.sh`       | Preflight: profile, tools, logins, environment. `doctor.sh [ENV] [role…] [--login]`                    |
| `runs.sh`         | Lists runs in `qa-runs/` and any seeded data left behind. `runs.sh [--leftovers] [--json]`             |
| `run-init.js`     | Reserves a new run folder and UUID run tag; prints its relative path. `node run-init.js <slug>`     |
| `setup-files.js`  | Creates missing app notes and known issues from templates without replacing existing files          |
| `session.sh`      | Opens a logged-in playwright-cli session for an environment and role                                   |
| `login.js`        | Logs in (form / api / custom adapter) without the password on a command line; refuses forbidden envs   |
| `evidence.sh`     | One numbered screenshot + page URL + failed API calls + console errors + log entry                     |
| `seed.sh`         | Runs the project's seed adapter (create / import / teardown) with the kit's safety checks              |
| `scrub.sh`        | Runs the Node scrubber: redacts and verifies the same text-file inventory, then clears transient logs |
| `lib/profile.js`  | Loads and checks the profile. `node lib/profile.js --validate` prints `ok` or the problems             |

Safety properties every change must keep:

- Environments in `environments.forbiddenGroups` are refused by `lib/profile.js`, with no flag to
  override it.
- Credentials are read inside Node and never printed, logged or passed on a command line.
- Request headers are never saved as evidence (they carry the session cookie).
- Run output stays in `qa-runs/` and saved sessions in `.qa-kit/.auth/`; `doctor.sh` fails if
  either isn't gitignored.
- Missing environment groups, duplicate names, empty forbidden-group lists and invalid URLs fail
  validation. Import/teardown check the manifest environment and run tag before invoking adapters.
- Run folders must be direct children of `qa-runs/` without traversal or symbolic links. Run
  tags include a UUID; use `run-init.js` instead of reusing a date/slug directory.
- Scrubbing scans `.md`, `.txt`, `.json`, `.log`, `.yml` and `.yaml` files. It checks manifests
  and run-tag files for secrets without modifying their ownership data. A nonzero exit needs
  investigation; a missing/unreadable path or symbolic link can never return `clean`.

For local validation, run `npm run check` from the kit checkout. No npm install is needed.
