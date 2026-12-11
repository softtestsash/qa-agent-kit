# Questions: ask only what's critical, and make each one worth answering

The user is a busy QA engineer. A list of twelve questions gets skimmed and ignored, while three
sharp ones get answered. Your job is to find the few answers that change the testing, and to make
it easy and obviously worthwhile to give them.

## Triage every gap

| Class | Test | What you do |
| ----- | ---- | ----------- |
| **Critical: ask** | You have no safe default (the likely answer is uncertain, or a wrong guess would pass a bug in a core flow), **and** any of these is true: (a) it decides the **expected result** of a P0 or P1 item, so a wrong guess would pass a bug or fail correct behaviour; (b) it decides whether something is **testable at all** (environment, flag, data, access); (c) a wrong guess could cause **irreversible harm** during testing (real customers, money, messages sent, other people's data); (d) it changes the **scope or depth** by a level. | Ask it now (below). |
| **Assume: state it** | The default is near-certain, or a wrong guess costs little (a P2 item, wording, a likely-standard behaviour), even when the item is P0. | Write it under **Assumptions** in the document, with the default. Don't ask. |
| **Drop** | It doesn't change a test, a priority or an expected result. | Leave it out entirely. |

Rules:

- **At most five questions per round**, and two rounds in total: one after the plan, one after
  the scenarios and charters for anything new and critical. If more than five are critical, ask
  the five with the largest consequence, and carry the rest as open questions in the documents.
- Never ask something the input, its comments, `app-notes.md` or the codebase already answers.
  Look first.
- A question nobody on the user's side can answer (it's for Product or Dev) is still worth
  raising, but frame it as "worth getting from <owner> before testing starts", and carry it
  forward as an open question rather than waiting on it.

## Make each question persuasive

For each critical question, give the user four things, briefly:

1. **The question**, closed or specific enough to answer in one reply.
2. **Why it matters:** what it blocks or decides, naming the items (`P0 "Refund limits"`, TS-4,
   TS-5).
3. **What I'll assume if you don't answer**, and **what that assumption risks** if it's wrong.
   This is the persuasive part. Be concrete: "I'll assume refunds over the original amount are
   rejected. If they're actually allowed, TS-5 will report a bug that isn't one, and the real
   overpayment risk goes untested."
4. **A likely answer to confirm**, when you have one, so the user can answer with a single word.

Then give the total cost of leaving them open, in one line: "Unanswered, 10 of 18 scenarios
will come back from qa-run as Needs investigation rather than Pass or Fail." Count it from the
`(assumed: Qn)` markers once the scenarios exist, and estimate it at round 1. This line is the
strongest reason to answer, so always include it.

Use AskUserQuestion when the answers fall into 2–4 clear options, with your likely answer as the
first option marked "(Recommended)" and the consequence in the option description. Use a short
numbered list in chat for open-ended questions. Either way, ask everything in one message and
don't block on it: say what you'll do if they'd rather carry on ("Reply with answers, or say
'go' and I'll continue on these assumptions").

Example (in chat):

> **3 questions before I write the scenarios.** Each one decides an expected result, and without
> an answer I'll have to guess:
>
> 1. **Can a partial refund be issued twice on the same order?** This decides TS-4 and TS-5 (P0
>    Refund limits). *If you don't answer:* I'll assume yes, up to the order total. If it's
>    actually one refund per order, a double-refund bug would pass as expected behaviour.
>    *Likely:* yes, up to the total. Confirm?
> 2. …

## After the answers

- **Answered:** update the plan and documents, and record the answer and who gave it under
  "Decisions" in the plan's Open questions & assumptions section (`Q1: one refund per order:
  confirmed by <user>, <date>`). An answer is now the source of an expected result, so cite it.
- **Unanswered:** keep the question under **Open questions** in every document it affects, with
  the default you used and the item IDs. Mark the affected expected results `(assumed: Q1)`.
  The `qa-tester` agent treats those as unknowns: it records what it sees and doesn't pick a
  verdict on the assumption alone.
- **"Go" without answers:** carry on, and say once at the end which items rest on assumptions.
  Don't ask the same questions again unless something new makes them more urgent.
