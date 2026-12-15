# Host and reviewer setup

The host is the assistant running the workflow, not the browser, editor, automation framework
or every assistant CLI installed on the machine. Read `scripts/host-check.js` output as an
inventory, not a capability or authentication test. It uses only marker presence and executable
paths; it never reads credentials, logs into a provider or starts another assistant process.

## Identify and configure

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/host-check.js"` from the project. Before a profile
exists it uses automatic detection. Combine its hints with the current assistant's identity
and exposed tools. `CODEX_THREAD_ID` and `CLAUDECODE` are hints only: inherited variables may
refer to an outer session. Installed CLIs do not identify the active host.

If identity is clear from the running session, use it. Otherwise ask which host will run this
workflow: Claude Code, Codex, Copilot, Grok or other. Resolve conflicting hints explicitly.
Set `runtime.host` to `claude-code`, `codex`, `copilot`, `grok`, or `other`; use `auto` when the
project intentionally moves between hosts. On updates preserve the team's preference unless
the user requests a change. A mismatch with the live host must be resolved for the current
session rather than silently changing the shared profile.

Set `runtime.reviewAdapter` to `auto` unless the user specifically needs a different supported
review runtime. An explicit adapter is a requirement, not permission to switch providers.
If it differs from the live host, hold and explain which adapter is needed; never launch
another provider's CLI as a silent fallback.

## Check actual capabilities

Check the live tool inventory, then run the smoke check below. Do not claim support based on
host branding, an installed CLI, a user saying “yes”, or a past successful session.

| Adapter | Invocation and return path |
| --- | --- |
| `claude-code` | Launch the packaged `qa-agent-kit:qa-quality-reviewer` subagent; pass source paths and the gate contract. Return findings to the author through the host's agent messaging/resume facility. |
| `codex` | Use `collaboration.spawn_agent` with a fresh context and the contents/paths of `agents/qa-quality-reviewer.md` and the gate reference. Explicitly resolve `${CLAUDE_PLUGIN_ROOT}`. Use `followup_task` for re-review; parent saves returned text. |
| Copilot, Grok, other | No bundled adapter. Mark independent review unavailable until a tested adapter exists; do not manufacture tool names or replace the separate reviewer with self-review. |

A Codex reviewer must be instructed to read only the supplied artifacts, never edit or publish.
If its tools cannot be restricted at launch, report that permissions are governed by instructions,
not an enforced read-only allowlist. Shell access used to read local files is not sandbox isolation.
Claude Code's reviewer tool allowlist also does not establish model accuracy.

### Browser tester dispatch

Resolve the tester from the **live host**. The reviewer and tester must be different agents.
Check that launch and follow-up tools are available before seeding or opening a browser.

| Host | Launch and resume | Continue or request revisions |
| --- | --- | --- |
| Claude Code | Launch `qa-agent-kit:qa-tester` (or `qa-tester` for a copied installation). If the original cannot resume, launch a replacement with the same run inputs and `resume: true`. | Use `SendMessage` or the host's native agent resume facility with the original tester identity. |
| Codex | Use `collaboration.spawn_agent` with a fresh context. Provide the resolved path to `agents/qa-tester.md`, the kit root, project root, run inputs and approved brief. Instruct it to follow the agent file and resolve all plugin path placeholders against the local kit checkout. If the original cannot resume, start a replacement with the same inputs and `resume: true`. | Use `collaboration.followup_task` on the same tester when it has returned a report or paused for an answer. Supply the specific follow-up and relevant saved files. |

If no tester path is available, report that browser runs are held. Document planning can still
proceed with a verified reviewer. Setup checks launch and follow-up with a disposable synthetic
tester task in a separate agent: ask it to return an inline draft from one supplied observation,
then ask the same agent to revise it from a corrected observation. Require both replies. Tell the
tester to return text only and make no file, browser, app or publishing changes. Report this
dispatch check separately from independent review and staging/browser preflight. It establishes
agent dispatch for the current session, not a successful staging run.

### Smoke check

Use a tiny synthetic source and draft in the current prompt, or temporary local files when
necessary. Source: “Only operators may create refunds; validation wording is unspecified.”
Draft: “Viewers may create refunds up to 10.00; rejection text is 'Invalid refund'.”
Invoke the separate reviewer using the selected adapter and original source. It must return
`REVISE`, identify both unsupported claims, and leave validation wording unknown. Send corrected
draft text (“Only operators may create refunds; exact rejection wording is unknown”) and a
finding response back for re-review. Require `PASS` with the findings resolved. The parent
checks both replies before declaring this smoke check successful. Neither reply approves a
real project document. Use the normal quality gate for actual documents.

Report host, adapter, independent invocation, source access, permissions, feedback/re-review,
and any provider authentication error separately as verified, unavailable or unverified.
If a separate CLI is necessary and authorized, verify authentication through a harmless review
request; do not read tokens or assume login from executable availability. Prefer native host
agents. A failure such as `no_credential` means HELD, with no automatic provider switch.

Keep capability results in this setup's response (and later run quality records), with host,
reviewer identity and limitations. Do not commit personal authentication/capability status to
the shared profile, and never reuse a saved success as proof of current-session availability.
`--check` uses inline fixtures and returns text only; it must not create project files.

## Instruction file and hand-back

For Claude Code update the managed block in `CLAUDE.md`; for Codex use `AGENTS.md`; for Copilot
use `.github/copilot-instructions.md`. For Grok/other, ask where this host reads repository
instructions and leave existing instruction files alone until known. `auto` uses the confirmed
live host's destination for this setup. Do not overwrite another host's files or rules. Adapt
only invocation syntax in the managed block: Claude slash commands are not portable APIs.
For Codex, reference the kit's skill files by resolved paths; do not claim a Claude plugin was
installed in Codex. Copilot/Grok detection records a preference, not full kit compatibility.

When review capability is unavailable or unverified, say “Setup incomplete: independent review
HELD”, name the missing capability and the supported adapter needed. Keep successful profile
and browser checks in the summary, but do not offer a document workflow as ready. Recheck live
review availability when a new session reaches a document gate. No app/browser actions or
external publication are part of the host smoke check.
