<!-- qa-agent-kit:start -->
## QA kit (qa-agent-kit)

This project uses the `qa-agent-kit` plugin. Its settings are in `.qa-kit/profile.json`, and the
product facts both skills rely on are in `.qa-kit/app-notes.md`. Keep them current. Re-run
`/qa-agent-kit:setup` after changing environments, login or the automation layout.

- Writing, fixing or refactoring <framework> tests: follow the `qa-agent-kit:test-authoring`
  skill. A test is only done when `<runCommand>` passes for its spec.
- Testing a deployed environment in a browser (run scenarios, explore, verify a fix, reproduce
  a bug): use `qa-agent-kit:qa-run`. It never touches environments in the groups
  <forbiddenGroups>, and it never publishes anything without your say-so.

Project overrides to the kit's standards (each with its reason):

- <none>
<!-- qa-agent-kit:end -->
