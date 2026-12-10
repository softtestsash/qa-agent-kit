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
    "runTagPrefix": "QA-AGENT",            // entities are named "<prefix>-<YYYYMMDDHHmm> …"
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

`seed.sh` refuses forbidden environments, writes `run-tag.txt` on `create`, and afterwards checks
that `create`/`import` left a `manifest.json` and that `teardown` recorded `manifest.teardown`.
It exits 3 when no seed command is configured. The adapter must:

- refuse a forbidden environment group itself as well (defence in depth);
- read the run tag from `<runDir>/run-tag.txt` and name every entity with it;
- on `create`, write `<runDir>/manifest.json` (store `runRecipe` in it if one was given, so
  `import` can re-run it); on `import`, add to the manifest; on `teardown`, delete everything
  listed there and record the outcome in `manifest.json → teardown`.

`manifest.json` shape:

```jsonc
{
  "runTag": "QA-AGENT-202612101530",
  "env": "STAGING-1",
  "entities": [
    { "kind": "user", "label": "admin", "id": "123", "ref": "/api/users/123", "name": "QA-AGENT-… admin",
      "login": { "username": "…", "passwordFrom": "adapter" } }
  ],
  "notes": ["free text the agent should know about this data"],
  "teardown": { "deleted": [], "failed": [] }
}
```

A `user` entity with a `login` block is a run-owned login: `session.sh … --manifest` uses it for
logout, session-revocation and password steps. The username is `login.username` (or `name`);
`passwordFrom: "adapter"` means the password comes from `auth.runUserPassword`. The kit never
stores a password.
