# No publishing tool configured

The profile's `tracker.kind` or `docs.kind` is `none` (or a tool the kit has no file for, such
as Notion or plain markdown). You can't publish anything yourself. Instead:

1. Run `<kit>/scripts/scrub.sh <runDir>` and check it says `clean`.
2. Tell the user which files are ready to share and what each is for: `report.md` (results),
   `bugs/NN-….md` (bug drafts, ready to paste into their tracker), `ticket-comment.md` (a comment
   for the ticket), `automation-gaps.md`.
3. If they paste something somewhere and tell you where, record it in `published.md` (see
   `publishing.md`) so later runs and re-publishes know about it.

If a connector for their tool is available in this session, offer to use it, following the
rules in `publishing.md`.
