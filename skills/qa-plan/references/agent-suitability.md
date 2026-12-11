# The `AGENT` label

Scenarios and charters that are **particularly suited** to the `qa-tester` agent (run through
`/qa-agent-kit:qa-run`) carry an `AGENT` label. The agent tests a staging environment in a real
browser and checks the API behind every action.

The label is a suggestion, not a split of the work. The agent can run any scenario or charter,
and an unlabelled item still needs running by someone. The label means "this one plays to the
agent's strengths, so start there".

## Label it when the check leans on

- **UI and API together:** the API is the *only* reliable oracle (a saved value the UI doesn't
  show, a status the page hides), or the risk is the two disagreeing ("says Saved, API returned
  4xx"). A visible on-screen outcome with an incidental status code isn't enough.
- **Precise or many data states:** records built to pass or fail a rule, boundary values, several
  permutations of one check. The agent can seed these exactly if the project has a seed adapter
  (`profile.json → seed`), or create them in the UI.
- **Role or permission matrices:** the same check repeated across the roles in
  `profile.json → auth.roles`, including direct API access that the UI hides.
- **Backend-only effects:** the outcome shows only in a response, an export, a console error or
  a record's state.
- **Exact, evidenced re-checks:** defect re-tests and acceptance criteria checked to the letter,
  where a screenshot and a network capture are the evidence.
- (Charters) **Observability and state transitions:** hunting for failed calls and silent
  backend failures, or statuses moving through a workflow where each step leaves evidence.

## Don't label it when

The agent's guardrails (`${CLAUDE_PLUGIN_ROOT}/skills/qa-run/references/guardrails.md`) would
stop it, or human judgement is the point:

- It needs **changing** a feature flag, a system-wide or admin setting, or the role of an account
  the run didn't create. A flag that's already on as a pre-requisite is fine: the agent checks
  pre-requisites, it doesn't set them.
- It sends anything to a real external system, a real inbox or a real payment method.
- The result is a judgement about look, feel, usability, or accessibility with assistive
  technology.
- It needs cross-browser or device coverage, load, concurrency across many users,
  security-attack input, or production.

## Needs approval

If an otherwise suited item has a step the agent may only take with the user's sign-off (the
guardrails mark these **(approvable)**: using a token outside the browser, requesting tokens
with a password, resetting the password or changing the role of a user the run created), keep
the label and add an `**Agent note:**` line naming that step. `qa-run` then asks for approval
before it launches the agent, rather than in the middle of the run.

Logging out, revoking sessions or changing a password is fine without approval when it's done
on a run-created user. Say so in that item's pre-requisites.

## For labelled scenarios

The expected result must carry the exact technical check in brackets, for example "The refund
isn't saved (API responds 422)". That check is what the agent verifies against.

## Be selective

If you can't tell, leave the item unlabelled. Expect roughly a third to a half of scenarios to
be labelled. If nearly everything ends up labelled, the label
has stopped saying anything, so re-check each item against the lists above.
