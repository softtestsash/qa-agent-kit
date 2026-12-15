# The project profile contract

The kit's skills, agent and scripts contain **no facts about any one product**. Everything that
differs between projects lives in the project that uses the kit, in a `.qa-kit/` folder that the
`setup` skill writes and that the project commits:

```
<project>/
  .qa-kit/
    profile.json        machine-readable settings: scripts read this
    app-notes.md        prose the model reads: domain words, roles, state machines, quirks
    known-issues.md     environment noise and filed bugs earlier runs hit (starts empty)
    adapters/           optional project code the kit calls (login, seed)
  CLAUDE.md             gets a managed block between <!-- qa-agent-kit:start --> / :end -->
```

Rule for contributors: if you are about to write a product name, a hostname, a role name, an
endpoint, a ticket key or a selector attribute into a skill, it belongs in the profile instead.
Write "the selector attribute from the profile (`selectors.attribute`)" and move on.

`qa-runs/` (run output) and `.qa-kit/.auth/` (saved browser sessions) must be gitignored; `setup`
adds both.

## `profile.json`

Every key is listed here. `setup` fills them; a human can edit the file afterwards and re-run
`setup` to check it. Paths are relative to the project root.

```jsonc
{
  "schemaVersion": 1,

  // Optional and backward compatible. Preferences only, never authentication/readiness.
  "runtime": {
    "host": "auto",                       // auto | claude-code | codex | copilot | grok | other
    "reviewAdapter": "auto"               // auto | claude-code | codex
  },

  "app": {
    "name": "Acme Portal",                 // used in prose: "you are testing Acme Portal"
    "sourceRepo": "../acme",               // optional: read-only app source the agent may consult
    "apiPathPrefix": "/api/"               // what counts as an API call in network evidence
  },

  // Where the app runs. Either inline here, or "file" pointing at a JSON array of the same shape.
  "environments": {
    "file": null,
    "list": [
      { "name": "STAGING-1", "group": "STAGING", "baseUrl": "https://staging-1.example.test/" },
      { "name": "PROD",      "group": "PROD",    "baseUrl": "https://app.example.com/" }
    ],
    "forbiddenGroups": ["PROD"],           // the agent and seed refuse these, no exceptions
    "default": "STAGING-1"
  },

  "auth": {
    // Where shared logins come from. Values are never printed or put on a command line.
    "credentials": {
      "source": "json-file",               // json-file | dotenv | env
      "path": "cypress.env.json",          // json-file / dotenv (dotenv defaults to ".env")
      "usernameKey": "{role}username",     // json-file: key pattern. dotenv/env: variable pattern,
      "passwordKey": "{role}password"      //   e.g. "QA_{ROLE}_USERNAME" ({ROLE} = upper-case role)
    },
    // How a browser session gets logged in.
    "login": {
      "method": "form",                    // form | api | custom
      "form": {                            // method "form": a real login page
        "path": "/login",
        "steps": [                         // filled in order; locators are Playwright selectors
          { "fill": "username", "locator": "input[name=email]" },
          { "click": "button:has-text('Next')", "optional": true },
          { "fill": "password", "locator": "input[type=password]" },
          { "click": "button[type=submit]" }
        ],
        "successUrlPattern": "/dashboard"
      },
      "api": {                             // method "api": POST credentials, keep the cookies
        "path": "/api/login",
        "body": { "username": "{username}", "password": "{password}" },
        "contentType": "json"              // json | form
      },
      "custom": ".qa-kit/adapters/login.js" // method "custom": see "Adapters" below
    },
    // Optional: how to get a run-owned (seeded) user's password. See "Adapters".
    "runUserPassword": ".qa-kit/adapters/run-user-password.js",
    "roles": ["admin"],                    // roles with a shared login; "admin" is the default
    "sharedLoginWarning": "The admin login is shared with CI: never log it out."
  },

  "browser": {
    "stubHosts": [],                       // e.g. ["**/*tours.example.com/**"]: product tours, chat widgets
    "noiseHosts": ["google-analytics.com", "googletagmanager.com"], // left out of evidence
    "localStorage": {},                    // keys to set before the app loads, e.g. dismissed tours
    "cookies": []                          // e.g. [{ "name": "cookie_consent", "value": "accepted" }];
                                           //   domain defaults to the environment's host
  },

  "testData": {
    "runTagPrefix": "QA-AGENT",            // entities are named "<prefix>-<YYYYMMDDHHmm>-<uuid> …"
    "emailPattern": "qa+{unique}@example.test" // the only email shape the agent may type
  },

  // The automation suite the project writes. Drives the test-authoring skill and the gap list.
  "automation": {
    "framework": "cypress",                // cypress | playwright | none
    "language": "typescript",
    "specGlob": "cypress/e2e/**/*.cy.ts",
    "pageObjectsDir": "cypress/support/pages",
    "helpersDir": "cypress/support/commands", // custom commands (Cypress) / fixtures (Playwright)
    "apiHelpers": "cypress/support/commands/api_commands.ts", // optional
    "factoriesDir": "cypress/factories",
    "fixturesDir": "cypress/fixtures",
    "runCommand": "npx cypress run --spec {spec}",
    "typecheckCommand": "npx tsc --noEmit -p cypress/tsconfig.json",
    "tags": ["@smoke"]
  },

  "selectors": {
    "attribute": "data-cy",                // data-cy | data-testid | data-test | null
    "uiLibrary": "Angular Material"        // free text, helps the agent read overlays etc.; may be null
  },

  // Optional. Without it the agent creates its own data through the UI.
  "seed": {
    "command": null,                       // e.g. ".qa-kit/adapters/seed.sh {env} {runDir} {step} {recipes}"
    "recipes": {}                          // name → one-line description, shown in briefs
  },

  "tracker": {
    "kind": "jira",                        // jira | github | linear | none
    "site": "acme.atlassian.net",          // jira cloudId/site; github "owner/repo"; linear team key
    "bugProject": null                     // default project for filing; null = always ask
  },

  "docs": {
    "kind": "confluence",                  // confluence | github | notion | markdown | none
    "lifecycleLabels": ["draft", "proposal", "deprecated", "superseded", "current"]
  }
}
```

## Assistant host and independent review

`runtime` is optional in schema version 1; omission uses automatic selection. When present,
both `host` and `reviewAdapter` are required and validated against the values above. Setup
uses live host identity plus `host-check.js` hints, asking only when unresolved. CLI presence
is not authentication or active-host detection. Copilot, Grok and other can be recorded as
hosts but have no bundled reviewer adapter; their document handoffs remain HELD.

Claude Code uses the packaged reviewer subagent; Codex uses the collaboration adapter and
loads the same reviewer instructions. Setup smoke-tests a rejection and corrected re-review
before claiming readiness. Explicit adapter/host mismatches require resolution, never a silent
provider switch. Save only preferences here; capability/authentication results belong to the
current session and run review records. Legacy profiles still validate but must pass the
current-session capability check before a document handoff.

Setup writes its managed instruction block to the confirmed host's destination: `CLAUDE.md`
for Claude Code, `AGENTS.md` for Codex, `.github/copilot-instructions.md` for Copilot, or a
user-confirmed location for other hosts. Preserve unrelated text and other hosts' files.
This does not install a Claude plugin into another host or claim complete host compatibility.

## Validation and safe updates

Schema version 1 now enforces the documented types. Environment names and groups, role names
and run-tag prefixes use letters, digits, dots, underscores or hyphens and start with a letter
or digit. Every environment needs a group and an absolute HTTP(S) URL without embedded
credentials or whitespace. Names must be unique ignoring case, and `forbiddenGroups` must
contain at least one group. These rules also apply to `environments.file`. Before upgrading an
older project, run `node <kit>/scripts/lib/profile.js --validate` and correct any diagnostics;
unsafe or malformed profiles that previously slipped through now fail.

Credential key patterns contain exactly one `{role}` or `{ROLE}` placeholder. Form login needs
non-empty, unambiguous steps; configured adapters must exist when used. Diagnostics identify
the setting, without echoing its value.

Setup initializes missing app notes and known issues with `setup-files.js`. Updating a profile
must preserve reviewed known issues, unrelated human notes, existing adapters and all text
outside the managed `CLAUDE.md` block.

## Adapters

An adapter is project code the kit calls through a fixed interface, so the kit never needs to know
how a product logs in or seeds data.

### Login (`auth.login.method: "custom"`)

A CommonJS module exporting one async function:

```js
// .qa-kit/adapters/login.js
module.exports = async function login({ baseUrl, username, password, role, context, page }) {
  // `context` is a Playwright BrowserContext. Log in however the app needs (API call, SSO
  // bypass, token injection). Resolve when the context holds a logged-in session.
  // Never log `password`.
};
```

The kit saves `context.storageState()` and loads it into the agent's playwright-cli session.
It then opens `baseUrl` and fails if the app lands on a login page. The module may also export
`{ login }` instead of a bare function.

Playwright is resolved from the project (`playwright`, `playwright-core` or `@playwright/test`);
`@playwright/cli` brings `playwright-core`.

### Run-owned user password (`auth.runUserPassword`)

A CommonJS module exporting `(entity) => string`, where `entity` is the manifest's `user` entity.
Use it when the seed creates users whose password can be derived (for example from their id with
a formula the seed also uses). The kit never stores a password; without this adapter,
`session.sh … --manifest` refuses.

### Seed (`seed.command`)

Any command line, run by `scripts/seed.sh` in the foreground with `bash -c` from the project
root, its output logged to `<runDir>/seed-<step>-<time>.log`. `step` is `create`, `import` or
`teardown`. The command may use the placeholders `{env}` `{baseUrl}` `{runDir}` `{step}`
`{recipes}` `{runRecipe}` `{runTag}`; if it has none, `<env> <runDir> <step> [recipes]` is
appended. The same values are exported as `QA_ENV`, `QA_BASE_URL`, `QA_RUN_DIR`, `QA_SEED_STEP`,
`QA_SEED_RECIPES`, `QA_RUN_RECIPE` and `QA_RUN_TAG`. `recipes` is a comma-separated list;
`runRecipe` is an optional per-run recipe file in the run folder (`seed.sh … --run-recipe`).

`seed.sh` refuses forbidden environments and validates `manifest.json` before `import` or
`teardown`: its environment must match the requested environment (case-insensitively), its
`runTag` must match `run-tag.txt`, and `entities` must contain objects with a `kind` and `id`.
It revalidates adapter output after every step. `teardown` must record both `deleted` and
`failed` arrays with exactly one outcome per entity across both arrays. Identify each outcome
with its `id` or `ref`. Add `kind` or use a unique `ref` when IDs are shared by different
entity types. Missing, unknown, ambiguous or duplicate outcomes and failed deletions cause a
nonzero exit. An invalid outcome record is reported as unverified cleanup. Teardown can be
retried after a failed or incomplete cleanup if the manifest still identifies the correct run.
Importing after teardown is refused. Older manifests may use `namespace` instead of `env`,
but conflicting values are refused.

Create run folders with `node <kit>/scripts/run-init.js <slug>`, which prints the reserved path
and writes a UUID-based run tag. It never overwrites an existing folder. `seed.sh create`
preserves this tag (or exclusively creates one in a manually created legacy folder). Treat tags
as opaque identifiers: do not parse the timestamp or truncate the UUID. Existing timestamp-only
tags remain usable for resuming or tearing down old runs.

`seed.sh` exits 3 when no seed command is configured. The adapter must:

- refuse a forbidden environment group itself as well (defence in depth);
- read the run tag from `<runDir>/run-tag.txt` and name every entity with it;
- on `create`, write `<runDir>/manifest.json` (store `runRecipe` in it if one was given, so
  `import` can re-run it); on `import`, add to the manifest; on `teardown`, delete everything
  listed there and record the outcome in `manifest.json → teardown`.

`manifest.json` shape:

```jsonc
{
  "runTag": "QA-AGENT-202612101530-550e8400-e29b-41d4-a716-446655440000",
  "env": "STAGING-1",
  "entities": [
    { "kind": "user", "label": "admin", "id": "123", "ref": "/api/users/123", "name": "QA-AGENT-… admin",
      "login": { "username": "…", "passwordFrom": "adapter" } }
  ],
  "notes": ["free text the agent should know about this data"],
  // Only present after teardown, with one outcome per entity (id or ref plus status).
  "teardown": { "deleted": [{ "id": "123", "status": 204 }], "failed": [] }
}
```

A `user` entity with a `login` block is a run-owned login: `session.sh … --manifest` uses it for
logout, session-revocation and password steps. The username is `login.username` (or `name`);
`passwordFrom: "adapter"` means the password comes from `auth.runUserPassword`. The kit never
stores a password.
