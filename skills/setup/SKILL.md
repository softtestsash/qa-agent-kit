---
name: setup
description: Set up or update qa-agent-kit for the current project. It identifies the assistant host and checks independent-review capabilities, detects the automation framework (Cypress, Playwright or none), selector conventions, folder layout, credentials file and connected trackers, asks only what it can't detect (environments and which are production, how login works, roles, tracker), then writes .qa-kit/profile.json, .qa-kit/app-notes.md, .qa-kit/known-issues.md and a managed host instruction block, and runs the preflight. Use when the user says "set up the QA kit", "configure qa-agent-kit", "onboard this repo", runs it for the first time, or when another kit skill reports a missing or outdated profile.
argument-hint: "[--check]"
---

# /qa-agent-kit:setup

You tailor the kit to this project. Everything project-specific goes into files in the project.
You never edit the kit's own skills. The contract you're filling in is
`${CLAUDE_PLUGIN_ROOT}/docs/profile-contract.md`. Read it in full before you start.

Read `${CLAUDE_SKILL_DIR}/references/host-capabilities.md` for host detection, reviewer adapter
selection, the independent-review smoke check and host-specific instruction destinations.

With `--check`, don't write anything. Validate the existing profile, run the preflight (step 6)
and report what's missing or stale.

## 1. What's already there

- `.qa-kit/profile.json` exists: this is an **update**. Load it. Every answer you already have is
  the default, so only ask about what changed, what's new in the contract (`schemaVersion`), or
  what the user wants to change. Show a diff of `profile.json` before you write it.
- The project has its own `.claude/skills/`, `.claude/agents/`, `CLAUDE.md`, `AGENTS.md` or
  `.github/copilot-instructions.md` with QA rules: read them. Product facts in them (environment names, roles, quirks, endpoints) are prefill for
  `app-notes.md` and the profile. Rules that clash with the kit's standards go into the CLAUDE.md
  block for the current host as project overrides. Ask before you remove or move anything the project already has.

## 2. Detect (don't ask what the repo can tell you)

Use read-only commands. Record each finding together with its evidence, for example "framework:
cypress (package.json devDependencies cypress ^16.4.0, cypress.config.ts)".

| Profile key | How to find it |
| --- | --- |
| `runtime.host` / `runtime.reviewAdapter` | Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/host-check.js"`; combine hints with live host identity/tools. Installed CLIs alone prove neither host identity nor readiness. Follow `references/host-capabilities.md`. |
| `automation.framework` | `package.json` deps: `cypress` and/or `@playwright/test`. Config files `cypress.config.*` / `playwright.config.*`. Neither present: `none`. Both present: ask which one new tests go in. |
| `automation.language` | `tsconfig*.json`, spec file extensions |
| `automation.specGlob` | Cypress `specPattern` in its config. Playwright `testDir` + `testMatch`. Otherwise the defaults. |
| `pageObjectsDir`, `helpersDir`, `factoriesDir`, `fixturesDir`, `apiHelpers` | `find` for `pages/`, `page-objects/`, `support/commands/`, `fixtures/`, `factories/`, files that define `api*` helpers. Use null when there's none. |
| `runCommand`, `typecheckCommand` | `package.json` scripts. Prefer the project's own script (`npm run cy:run -- --spec {spec}`) over a bare `npx` command. |
| `tags` | grep specs for `@smoke`-style tags (Cypress `{ tags: … }`, Playwright `{ tag: … }` or tags in titles) |
| `selectors.attribute` | Count each candidate across the specs, page objects and app source if it's checked out: `grep -rhoE 'data-(cy\|testid\|test\|qa)=' \| sort \| uniq -c`. Propose the most used one. |
| `selectors.uiLibrary` | Front-end deps if the app source is reachable (Angular Material, MUI, Ant, Chakra…), else ask |
| `auth.credentials` (`json-file`, `dotenv` or `env`) | `cypress.env.json`, `.env*`, `playwright/.auth`, `process.env.X` in login helpers. Read **key names only**, never print values. Infer the key pattern and the roles from them (`adminusername` / `viewerusername` → `{role}username`, roles admin, viewer). |
| `environments` | Existing env registries (`config/*.json` with baseUrls), `baseUrl` in the framework config, CI workflow matrices. Use the existing file via `environments.file` when its shape fits, or when it fits after a small mapping you describe to the user. |
| `auth.login` | The framework's login helper (`cy.login`, a Playwright `globalSetup` / `storageState` setup). An API POST to a login endpoint → `api`. Filling a login page → `form`. Copy the locators. SSO, MFA or tokens → `custom`. |
| `browser.stubHosts` / `localStorage` / `cookies` | `cy.intercept` / `page.route` calls in global support files that stub third-party hosts. `localStorage.setItem` or `cy.setCookie` / `context.addCookies` in global hooks that dismiss tours, consent banners or sidebars. |
| `testData.emailPattern` | grep factories for an email helper (`testEmail()`, `@example.`, simulator domains) |
| `tracker` / `docs` | Which MCP tools are connected (Atlassian, Linear, Notion), `gh auth status`, `git remote -v`. Ticket keys in branch names and commits (`git log --oneline -50`). |
| `app.sourceRepo` | Sibling folders of the repo that look like the app (`ls ..`). Ask before you use one. |

## 3. Ask what's left

Use AskUserQuestion, at most two rounds of up to four questions. Put what you detected in each
question so the user can just confirm it ("I found 7 environments in `config/envs.json`; the
group `PROD` looks like production. Correct?"). What's usually left:

1. **App name**, and a two-line description of what it does and who uses it.
2. **Which environments are production**, or otherwise off-limits. This decides
   `forbiddenGroups`. Never guess it. If the user can't say, forbid every environment you aren't
   sure about.
3. **Login**, if detection didn't settle it, and which roles have shared logins.
4. **Is a shared login also used by CI or other people?** If yes, `sharedLoginWarning` says so,
   and logout or password steps must use run-owned users from a seed.
5. **Test emails:** which address shape is safe to type (a mail-simulator domain, a catch-all
   test domain). Never default to a real-looking domain.
6. **Tracker and docs:** where bugs get filed and where test plans live, and the default bug
   project (or "always ask").
7. **Seeding:** do they have, or want, a command that creates test data through the API? If not,
   the agent creates its data in the UI, which is fine to start with.

8. **Assistant host**, only if the live session and detection cannot settle it: Claude Code,
   Codex, Copilot, Grok or other. Explain any unsupported reviewer adapter before proceeding.

Don't ask about anything the defaults in the contract already cover well.

## 4. Write the project files

Show the user a summary of what you're about to write, then write:

1. `.qa-kit/profile.json`: the full profile, with every key from the contract present (null when
   not used). Validate it by running `node "${CLAUDE_PLUGIN_ROOT}/scripts/lib/profile.js" --validate`
   from the project root.
2. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/setup-files.js"` after writing the profile. It creates
   `app-notes.md` and `known-issues.md` from the templates only when absent, using exclusive file
   creation. It preserves existing files byte-for-byte. Never recreate or empty either file on
   an update. For `.qa-kit/app-notes.md`, fill in what you
   learned (domain words, core flows, roles, entities and states, API details and UI quirks).
   On an update, edit only sections affected by the requested change, preserving all other
   content and human notes. Leave unanswered template prompts for the team to finish.
3. `.qa-kit/known-issues.md`: preserve all existing entries on updates. The initialization
   script creates the empty template only for a new project. Runs add rows after review.
4. `.qa-kit/adapters/login.js`, only when `auth.login.method` is `custom`: copy
   `${CLAUDE_SKILL_DIR}/templates/login.custom.example.js` and fill in the steps with the user.
   Don't write a credential into it. Preserve any existing login adapter; edit it only when
   the requested configuration change needs it, never by copying over it with the template.
5. `.qa-kit/adapters/run-user-password.js`, only when the project has a seed that creates
   run-owned users whose password can be derived (`auth.runUserPassword`, see the contract).
   Preserve an existing password adapter as well. Without it, steps that log out or change
   a password stay blocked, which is safe.
6. The host's instruction block: choose the destination per `references/host-capabilities.md`
   (`CLAUDE.md`, `AGENTS.md`, or `.github/copilot-instructions.md`). Insert or replace only
   `<!-- qa-agent-kit:start -->` through `<!-- qa-agent-kit:end -->`, using
   `${CLAUDE_SKILL_DIR}/templates/claude-md-block.md` as the content template. Resolve skill
   paths and adapt invocation syntax for that host. Preserve everything outside the markers
   and all other hosts' files. For an unknown destination, ask before creating one.
7. `.gitignore`: add `qa-runs/`, `qa-plans/`, `.qa-kit/.auth/` and `.playwright-cli/` if they're missing.

## 5. Install what the agent needs

Check, and offer the commands. Don't run installs without a yes:

- `npx playwright-cli --version`. If it's missing: `npm i -D @playwright/cli`.
- Google Chrome installed and available to Playwright.
- For `form` and `custom` login: `playwright` importable from the project (it comes with
  `@playwright/cli`).

## 6. Preflight

First run the independent-review smoke check in `references/host-capabilities.md`. Report the
live host, selected adapter, separate reviewer identity, permissions and both review outcomes.
On unavailable/unverified capability, hold document handoffs and report setup incomplete;
browser preflight can still diagnose independent issues. Never silently switch providers.
Run the separate browser tester dispatch check in that reference before reporting browser QA
ready. A failed dispatch check holds browser runs even if the reviewer and browser checks pass.

```bash
"${CLAUDE_PLUGIN_ROOT}/scripts/doctor.sh" <default env> <each role> --login
```

Show the user the result. A `FAIL` on `--login` usually means the login locators or the
credential key pattern are wrong. Fix the profile and run it again. Don't hand back a setup that
can't log in without saying so plainly.

## 7. Hand back

Tell the user, briefly:

- what was detected and what they answered (one line each);
- the files written, and that `.qa-kit/` should be committed so the whole team shares it;
- the browser preflight, tester dispatch and independent review results, including limitations;
- only when ready, what to try first: "write a test for X" (test-authoring) and "explore <area> on <env>"
  (qa-run);
- the sections of `app-notes.md` that still need a human. The agent tests better the more of it is
  filled in.
