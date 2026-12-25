# From practice to evidence

Start with the [research register](register.md). Each entry tracks one technique and links to a source worth following. The stage belongs to the technique, never to the person. Use the [source review](sources.md) and [audit coverage](coverage.md) for historical context.

## Make a decision

| Stage | What earns it | What to do next |
|---|---|---|
| Discovered | A dated source and a concrete question | Read the primary material and check applicability |
| Documented | An original explanation and a test that could disprove the idea | Identify a baseline and an acceptance check |
| Implemented | A usable local artifact and a way to exercise it | Compare outcomes on a fixed fixture |
| Validated | Reproducible evidence of a stated result with limits | Recheck after a relevant change and retire claims that no longer hold |

A candidate can fail. Record a negative result and keep the last defensible stage. When the candidate is a whole tool, add it to [tried and not adopted](not-adopted.md). A working demo cannot show that a model performs better. A published benchmark cannot establish local benefit.

## Run a review

From the toolkit checkout, run `npm run research` for the backlog, `npm run research -- documented` for experiments or `npm run research -- due` for follow-ups. Use `npm run research -- find skills` to search. These commands read local records only.

1. Pick the earliest due question related to a real failure. Check the source for changes and competing evidence. Record the review date and set the next review based on risk. Revisit immediately when the underlying tool changes.
2. Describe the problem independently. Avoid copying code, prompts, internal tickets or transcripts. Create an original fixture and decide what would justify rejecting the idea.
3. Hold the task, environment and evaluation criteria fixed. Change one thing. Include a negative control. For model comparisons, use repeated trials in fresh sessions and the [evaluation runner](../evals/README.md).
4. Record the outcome, limitations, reproducible check, revision and next decision. If evidence stops applying, lower the stage and preserve the earlier result in Git history. Use a separate record if the claim changes.
5. For a new entry, run `npm run research -- template` and append the Markdown to the register. One heading per technique. Update the stage as evidence arrives. Run `npm run guide` and `node --test test/research.test.mjs test/content.test.mjs`.

## Worked example

Run `node research/routing-check.mjs` to compare two grading rules against the same four observations. One checks the answer alone. The other checks both the outcome and observed behavior. See [the recorded result](register.md#check-actions-as-well-as-answers) for exactly what this establishes.
