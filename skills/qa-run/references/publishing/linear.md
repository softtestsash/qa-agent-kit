# Publishing to Linear (bugs and comments)

Read `publishing.md` first. Use the Linear connector if one is connected; tool names vary by
connector, so look for "create issue", "search issues" and "create comment" tools. If there is no
Linear connector, say so and fall back to `none.md`.

- **Bugs:** search for duplicates in the team the user names (or `tracker.bugProject`), show the
  user what you found, then create the issue with the draft as its description. Record the
  identifier (e.g. `ENG-123`) as its key.
- **Comment:** show the user the exact text and the issue first; post it as a comment on that
  issue; record the comment ID. Re-publishing edits the same comment if the connector allows it,
  otherwise ask the user before adding a second one.
- Never change the issue's state, assignee, labels or priority.
