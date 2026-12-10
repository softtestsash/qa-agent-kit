# Publishing to Confluence (results page)

Read `publishing.md` first. This file is only the Confluence mechanics, with the Atlassian
connector.

**Where.** Make the page a child of the test plan page the brief came from (the Source row in
`brief.md`). If the source wasn't a Confluence page, ask the user for a parent page or space.
Don't pick one yourself.

**How.**

1. Read the parent with `getConfluenceContent` to get its space and whether the space has
   instructions. Note its lifecycle state: if the test plan is a draft or proposal, say so at the
   top of the results page.
2. Follow any space-instruction rule in the `createConfluenceContent` tool description, and read
   the content-format guide it points to once per task.
3. Create it with `createConfluenceContent`:
   - `contentType: "page"` and `draft: true`. Always a draft: a classic page supports unpublished
     drafts. The user publishes it from Confluence after reading it.
   - `parent: { parentContentId: "<plan page id>" }`
   - `title: "QA run: <brief title> · <ENV> · <YYYY-MM-DD>"`
   - `body`: HTML built from `report.md` as `publishing.md` describes, with the notice as a
     status panel.
4. Record the page ID and URL in `published.md`, and give the user the link.

**Re-publishing** (the report changed after review): if `published.md` already has a page, update
it with `updateConfluenceContent` (keeping it a draft, using the version or snapshot token from a
fresh `getConfluenceContent`) rather than creating a second page.

**Attachments:** the connector can't upload them. Tell the user to drag the screenshots onto the
page if they want them there.
