# Publishing to GitHub (issues, comments, results)

Read `publishing.md` first. This file is only the GitHub mechanics, with the `gh` CLI. The repo
is the profile's `tracker.site` (`owner/repo`). Pass every body with `--body-file` from a file
you wrote and read, never inline on the command line.

## Bugs

1. Search for duplicates: `gh issue list --repo <repo> --state all --search "<words>"` (two or
   three searches: error text, endpoint, feature words). Show the user what you found.
2. Create: `gh issue create --repo <repo> --title "<title>" --body-file <runDir>/bugs/NN-….md`
   (add `--label bug` if the repo has that label). Record the issue number as its key.
3. Mark the draft `FILED as #<n>` and record it, as `publishing.md` says.

## Comment on the issue or PR the run checked

1. Show the user the exact text and the issue/PR number first.
2. `gh issue comment <n> --repo <repo> --body-file <runDir>/ticket-comment.md` (or
   `gh pr comment`). Record the comment URL it prints in `published.md`.
3. Re-publishing: `gh issue comment <n> --edit-last --body-file …` if your comment is the last
   one; otherwise edit it through `gh api` with the comment ID from `published.md`.
4. Never close, label, assign or edit the issue or PR, and no @mentions.

## Results (when `docs.kind` is `github`)

GitHub has no draft pages. Ask the user which they want:

- a comment on the PR or issue the run was about (the full report, under the draft notice), or
- a markdown file committed on a branch (e.g. `qa-reports/<date>-<slug>.md`) for them to open a
  PR from; don't open the PR yourself unless they ask.

**Attachments:** `gh` can't upload images to issues. Tell the user which screenshots to drag in.
