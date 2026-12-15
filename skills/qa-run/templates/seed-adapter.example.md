# Seed adapters: how a project gives the agent its own data

The kit doesn't know how your app stores data, so seeding is your project's code. The profile's
`seed.command` names it; the kit's `seed.sh` wraps it (refuses production, writes the run tag,
logs the output, checks the manifest). The full contract is in the kit's
`docs/profile-contract.md` → "Seed". In short, your command:

- gets the environment, run folder, step (`create` | `import` | `teardown`) and recipe list, as
  placeholders in the command or as `QA_ENV`, `QA_BASE_URL`, `QA_RUN_DIR`, `QA_SEED_STEP`,
  `QA_SEED_RECIPES`, `QA_RUN_RECIPE` and `QA_RUN_TAG`;
- refuses production itself as well (defence in depth);
- names every entity it creates with `QA_RUN_TAG`;
- on `create`, writes `$QA_RUN_DIR/manifest.json`; on `import`, adds to it; on `teardown`,
  deletes everything listed and records `teardown: { deleted: [...], failed: [...] }`.

Recipes are names your adapter understands: general building blocks committed in the project
(listed under `seed.recipes` in the profile, so briefs can name them), plus an optional per-run
recipe file in the gitignored run folder (`seed.sh … --run-recipe <runDir>/<file>`) for one-off,
feature-specific data. Promote a run recipe into the committed ones only when a second, unrelated
run needs the same data.

## Example 1: reuse the Cypress suite's API helpers

If the project already creates data through the API in Cypress (`cy.request` or custom
`cy.api*` commands), the cheapest seed is a Cypress spec that runs a recipe and writes the
manifest:

```jsonc
// .qa-kit/profile.json
"seed": {
  "command": "npx cypress run --spec cypress/seeds/agent-seed.cy.ts --config baseUrl={baseUrl},video=false --env QA_ENV={env},QA_RUN_DIR={runDir},QA_RUN_TAG={runTag},QA_SEED_STEP={step},QA_SEED_RECIPES={recipes},QA_RUN_RECIPE={runRecipe}",
  "recipes": {
    "base-data": "An account with one of each core entity, linked, no activity",
    "run-admin": "A disposable admin user for logout and password steps"
  }
}
```

```ts
// cypress/seeds/agent-seed.cy.ts (sketch)
const step = Cypress.env('QA_SEED_STEP');
const runDir = Cypress.env('QA_RUN_DIR');
const tag = Cypress.env('QA_RUN_TAG');
const manifestPath = `${runDir}/manifest.json`;

it(`seed ${step}`, () => {
  if (step === 'teardown') {
    cy.readFile(manifestPath).then((m) => {
      const deleted = [];
      const failed = [];
      // delete in reverse creation order, so children go before parents
      [...m.entities].reverse().forEach((e) =>
        cy.request({ method: 'DELETE', url: e.ref, failOnStatusCode: false }).then((r) =>
          (r.status < 300 || r.status === 404 ? deleted : failed).push({ ref: e.ref, status: r.status })
        )
      );
      cy.then(() => cy.writeFile(manifestPath, { ...m, teardown: { deleted, failed } }));
    });
    return;
  }
  const manifest = { runTag: tag, env: Cypress.env('QA_ENV'), entities: [], notes: [] };
  // run each recipe in QA_SEED_RECIPES order; each pushes { kind, label, id, ref, name } entries
  cy.request('POST', '/api/things', { name: `${tag} base thing` }).then((r) =>
    manifest.entities.push({ kind: 'thing', id: r.body.id, ref: `/api/things/${r.body.id}`, name: `${tag} base thing` })
  );
  cy.then(() => cy.writeFile(manifestPath, manifest));
});
```

Cypress only compiles specs under its own folders, so a per-run recipe file in `qa-runs/` has to
be copied under `cypress/` (gitignored) before the run; do that in a small wrapper script that
your `seed.command` calls.

## Example 2: a plain script against the API

No automation suite, or you'd rather not boot a test runner: any script works.

```jsonc
"seed": { "command": "node .qa-kit/adapters/seed.js", "recipes": { "base-data": "…" } }
```

```js
// .qa-kit/adapters/seed.js (sketch): reads QA_* from the environment
const fs = require('fs');
const { QA_BASE_URL, QA_RUN_DIR, QA_SEED_STEP, QA_SEED_RECIPES, QA_RUN_TAG } = process.env;
const file = `${QA_RUN_DIR}/manifest.json`;
// log in with the admin credentials the same way the kit's profile does (never print them),
// then create / extend / delete, writing the manifest as described above.
```

## Run-owned users

For logout, session-revocation or password scenarios the seed creates a disposable user and lists
it as an entity of kind `user`, with `label` set to the role the agent will ask for and a
`login: { username, passwordFrom: "adapter" }` block. The kit gets its password from the
profile's `auth.runUserPassword` module (`(entity) => password`), so no password is ever written
to disk: derive it from the entity (e.g. a fixed prefix plus its id) the same way the seed set it.
