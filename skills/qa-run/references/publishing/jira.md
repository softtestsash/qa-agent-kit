# Publishing to Jira (bugs and ticket comments)

Read `publishing.md` first. This file is only the Jira mechanics, with the Atlassian connector.
The site is the profile's `tracker.site`.

## Bugs

1. Project: the one the user names, or `tracker.bugProject`. If neither, ask.
2. With a bug skill installed, run it with the draft path, the project and any related tickets
   from the draft's Related row. Without one, search for duplicates first
   (`searchJiraIssuesUsingJql`, two or three searches on the error text, endpoint and feature
   words), show the user what you found, then create the issue (`createJiraIssue`, issue type
   Bug) with the draft as the description.
3. Then mark the draft `FILED as <KEY>` and record it, as `publishing.md` says.

## Comment on the ticket the run checked

1. Draft it as `publishing.md` says and show the user the exact text and the key.
2. Post it with `addOrEditJiraIssueComment` (`cloudId: <tracker.site>`, `issueIdOrKey`,
   `commentBody` in markdown). Record the returned comment ID in `published.md`.
3. Re-publishing: pass that `commentId` and the full new body, rather than adding a second
   comment.
4. Never transition, assign, label or edit the ticket, and no @mentions.

**Screenshots:** the connector may offer an attachment upload (find it with the Atlassian
`discover` tool). Until it has been tried in your project, name the key screenshots in the
comment and tell the user to attach them by hand.
